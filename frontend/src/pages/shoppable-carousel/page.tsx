import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import {
  CAPABILITY_ID,
  DEFAULT_COUNT,
  DEFAULT_LANGUAGE,
  DEFAULT_MARKET,
  DEFAULT_PLATFORM,
  MAX_IMAGES,
} from './constants';
import { AssetLibraryModal, MobileUploadModal, type OutputTab } from './components';
import { ShoppableCarouselConfig } from './Config';
import { ShoppableCarouselFooter } from './Footer';
import { ShoppableCarouselShowcase } from './Showcase';
import {
  useToolDraft,
  notifyCreditsChanged,
  useAuth,
  useCapabilityRuntime,
  useCreditCost,
  useGenerateError,
  useImageUpload,
  useProject,
  useResultGallery,
  useShoppableCarouselTemplates,
  type GalleryItem,
} from './hooks';
import { generateApi, newIdempotencyKey, promptToolsApi, resolveModelKey } from './api';
import { clampCount, isUncertainSubmitError } from './utils';
import { SectionCard, useApp } from '../../ui';
import { SC_INPUT_PANE, SC_WORKSPACE, SC_FORM_SCROLL, SC_TAB_PANEL } from './classes';
import type { ShoppableCarouselTemplate } from '../../types/api';

/**
 * AI 带货图文工作台
 *
 * 外框与商品主图 / 商品详情 / 写真模板统一：432px 左栏、白卡配置 + 独立提交卡，
 * 右栏是「创作灵感 / 创作结果」两个页签（与写真模板页同构）：灵感页 = 分类 tab
 * + 模板网格，结果页 = 完整批次结果列表；底部「最近生成」历史条已删除。
 *
 * 生成链路与站内其它能力同源：一次提交由后端 `outputPlan` 拆成 N 个任务，
 * 每张各计一次价、共享 batchId；页面只负责收集输入与展示。
 *
 * 板块拆分见 `docs/design/standards/frontend-module-conventions.md`：左栏配置 `ShoppableCarouselConfig`
 * 与底栏 `ShoppableCarouselFooter`（张数步进 `ShoppableCarouselStepper`），右栏
 * `ShoppableCarouselShowcase`（页签外壳 `OutputTabsPane` + 模板网格 `TemplateGrid`
 * + 批次列表 `ShoppableCarouselResultList`）；模板取数落 `hooks.ts` 的
 * `useShoppableCarouselTemplates`，提交 / 删除 / 文案生成等写操作仍留在本文件。
 */
export function ShoppableCarouselPage() {
  const { message, modal } = useApp();
  const reportError = useGenerateError();
  const { ensureProject } = useProject();
  const { token } = useAuth();

  // ── 模板清单（来自后端，前端不存副本） ──
  const {
    templates,
    categories,
    countRange,
    loading: templatesLoading,
    error: templatesError,
    reload: reloadTemplates,
  } = useShoppableCarouselTemplates();
  const [
    {
      categoryId, selectedTemplateId, platform, market, language, ratio, resolution,
      sellingPoints, mode, count, noText, socialCaption,
    },
    {
      categoryId: setCategoryId,
      selectedTemplateId: setSelectedTemplateId,
      platform: setPlatform,
      market: setMarket,
      language: setLanguage,
      ratio: setRatio,
      resolution: setResolution,
      sellingPoints: setSellingPoints,
      mode: setMode,
      count: setCount,
      noText: setNoText,
      socialCaption: setSocialCaption,
    },
  ] = useToolDraft(() => ({
    categoryId: '',
    selectedTemplateId: null as string | null,
    platform: DEFAULT_PLATFORM,
    market: DEFAULT_MARKET,
    language: DEFAULT_LANGUAGE,
    ratio: '3:4',
    resolution: '1k',
    sellingPoints: '',
    mode: 'ai' as 'ai' | 'template',
    count: DEFAULT_COUNT,
    noText: false,
    socialCaption: true,
  }));

  // ── 上传 ──
  const { images, uploading, uploadFiles, removeImage, library, mobile } = useImageUpload({
    max: MAX_IMAGES,
  });
  const {
    open: libraryOpen,
    loading: libraryLoading,
    items: libraryItems,
    error: libraryError,
    openLibrary,
    closeLibrary,
    pick,
  } = library;

  // ── 表单状态 ──
  const [settingsOpen, setSettingsOpen] = useState(false);
  /** 右栏页签：首访落在「创作灵感」（模板是必需输入），提交后切到「创作结果」 */
  const [rightTab, setRightTab] = useState<OutputTab>('demo');
  const [analyzing, setAnalyzing] = useState(false);

  // ── 任务状态 ──
  const [submitting, setSubmitting] = useState(false);
  const [modelQuoteCredits, setModelQuoteCredits] = useState<number | null>(null);

  /**
   * 最近一次「结果未确认」的提交。
   *
   * 一次提交只发一个请求；网络中断或 5xx 时服务端可能已建单。
   * 用户重试必须复用同一幂等键，让后端返回既有任务而不是再扣一次钱。
   * 成功拿到响应后清空。
   */
  const pendingSubmitRef = useRef<{ fingerprint: string; idempotencyKey: string } | null>(null);

  // ── 右侧结果栏 ──
  const gallery = useResultGallery({
    capability: CAPABILITY_ID,
    token,
    includeFailed: true,
  });
  const generating = useMemo(
    () => submitting || gallery.items.some((item) => item.status === 'queued' || item.status === 'running'),
    [submitting, gallery.items],
  );

  // ── 能力运行时（不可用时禁用提交并给出原因） ──
  const { blocked, reason } = useCapabilityRuntime(CAPABILITY_ID);

  // ── 价签：按本次要出几张算总价 ──
  const unitCreditCost = useCreditCost(CAPABILITY_ID);
  const creditLabel = useMemo(() => {
    const unit = modelQuoteCredits ?? unitCreditCost;
    if (unit == null) return null;
    if (unit === 0) return '免费';
    const total = unit * Math.max(count, 1);
    return modelQuoteCredits == null
      ? `本次消耗 ${total} 积分`
      : `本次约 ${total} 积分（按所选模型）`;
  }, [unitCreditCost, modelQuoteCredits, count]);

  /** 张数收敛到服务端区间（首屏未拿到模板清单时用本地兜底值） */
  const onCountChange = useCallback(
    (value: number) => {
      setCount(clampCount(value, countRange.min, countRange.max));
    },
    [countRange],
  );

  // 服务端区间与本地默认不一致时，把当前张数收进新区间
  useEffect(() => {
    setCount((prev) => clampCount(prev, countRange.min, countRange.max));
  }, [countRange]);

  const selectedTemplate = useMemo(
    () => templates.find((template) => template.id === selectedTemplateId) ?? null,
    [templates, selectedTemplateId],
  );

  /**
   * 模板生成模式必须先选模板 —— 与后端 `validateCapabilityParams`
   * 的同一道校验对齐（服务端也会拒，这里提前给出提示）。
   */
  const formValid =
    images.length > 0 &&
    (mode === 'ai' || Boolean(selectedTemplateId)) &&
    count >= countRange.min &&
    count <= countRange.max;

  /**
   * 选模板 = 切到模板生成模式。
   *
   * 线上实拍实测：点模板卡的「选用」后，生成模式自动切到「模板生成」。
   */
  const selectTemplate = useCallback((template: ShoppableCarouselTemplate) => {
    setSelectedTemplateId(template.id);
    setMode('template');
  }, []);

  /**
   * 「换一个」：随机换一个模板，并同步右侧选中态。
   *
   * 线上实拍实拍：点「换一个」后，左栏回显与右栏选中卡同时换成另一个模板，
   * 分类保持在「全部模板」不动。
   */
  const shuffleTemplate = useCallback(() => {
    const pool = templates.filter((template) => template.id !== selectedTemplateId);
    if (pool.length === 0) return;
    const next = pool[Math.floor(Math.random() * pool.length)];
    setSelectedTemplateId(next.id);
    setMode('template');
  }, [templates, selectedTemplateId]);

  /**
   * AI 帮写：**基于图片**生成卖点文案（图文互转），不是润色已有文本。
   *
   * 线上实拍实拍：空图时点「AI 帮写」提示「请先上传至少一张图片」——
   * 说明它读的是图片内容。故走 `promptToolsApi.imageToPrompt`，
   * 与商品主图页的「AI 分析」同源。
   *
   * 失败语义: 文本通道没配时后端返回 502，如实把原因抛给用户；
   * 绝不退回「按已有文案编一段」—— 那会让用户以为模型看过图。
   */
  const runAiWrite = async () => {
    if (images.length === 0) {
      message.warning('请先上传至少一张图片');
      return;
    }
    const first = images[0];
    if (!first?.id) {
      message.warning('首张图缺少素材 id，请重新上传后再试');
      return;
    }
    setAnalyzing(true);
    try {
      const { text } = await promptToolsApi.imageToPrompt(first.id);
      const content = text?.trim();
      if (!content) {
        message.warning('这次没有生成可用内容，请重试');
        return;
      }
      // 已填过内容时不静默覆盖, 先问一句
      if (sellingPoints.trim()) {
        modal.confirm({
          title: '替换商品卖点？',
          content: 'AI 帮写会覆盖当前已填写的卖点与生成要求。',
          okText: '替换',
          cancelText: '取消',
          onOk: () => setSellingPoints(content),
        });
        return;
      }
      setSellingPoints(content);
      message.success('已按商品图生成卖点文案，可继续编辑');
    } catch (error) {
      message.error((error as Error).message || '文案生成暂时不可用，请稍后再试');
    } finally {
      setAnalyzing(false);
    }
  };

  // ── 生成 ──
  const submit = async () => {
    if (!formValid || generating) return;
    setSubmitting(true);
    // 占位卡在结果区，提交即切页签，避免用户留在灵感页看不到进度
    setRightTab('results');
    let batchStarted = false;

    try {
      const projectId = await ensureProject();
      const modelKey = await resolveModelKey(CAPABILITY_ID);
      const shotCount = clampCount(count, countRange.min, countRange.max);

      const baseParams = {
        templateId: mode === 'template' ? (selectedTemplateId ?? '') : '',
        sellingPoints: sellingPoints.trim(),
        platform,
        market,
        language,
        ratio,
        size: resolution,
        count: shotCount,
        mode,
        noText,
        socialCaption,
      };
      const inputAssetIds = images.map((image) => image.id);

      /*
       * 幂等键按「本次输入指纹」复用：结果未确认时用户重试会拿到同一个 key，
       * 服务端返回已创建的任务而不是再扣一次钱。
       */
      const fingerprint = JSON.stringify({
        capability: CAPABILITY_ID,
        projectId,
        modelKey,
        inputAssetIds,
        baseParams,
      });
      const previous =
        pendingSubmitRef.current?.fingerprint === fingerprint ? pendingSubmitRef.current : null;
      const idempotencyKey = previous?.idempotencyKey ?? newIdempotencyKey();
      pendingSubmitRef.current = { fingerprint, idempotencyKey };
      batchStarted = true;

      /*
       * 只建一个任务：后端能力声明了 `outputPlan`（按张数展开），
       * 准入层会拆成 N 个子任务并各自计费。若前端再按张数建 N 次，
       * 就会变成 N × N 个任务（资损）。
       */
      await generateApi.start({
        projectId,
        capability: CAPABILITY_ID,
        modelKey,
        inputAssetIds,
        idempotencyKey,
        params: baseParams,
      });

      await gallery.reload();
      pendingSubmitRef.current = null;
      message.success(`已提交 ${shotCount} 张带货图文，生成完成后自动更新`);
    } catch (error) {
      reportError(error);
      if (batchStarted) {
        await gallery.reload();
        /*
         * 4xx 是扣费前拦截，提示用户改输入即可；只有网络中断 / 5xx
         * 才可能「已经建单但没拿到响应」，此时重试会复用幂等键。
         */
        if (isUncertainSubmitError(error)) {
          message.warning('这次生成的结果还在确认中，请先查看生成记录。重新提交不会重复扣除积分。');
        }
      }
    } finally {
      setSubmitting(false);
      notifyCreditsChanged();
    }
  };

  /**
   * 删除一次生成 —— 服务端把一次提交拆成「父任务 + 子任务」，
   * 删除父任务会级联删掉整批（`generate.service.ts` 的 `removeTask`）。
   * 因此只删 `batchIndex === 1` 的父任务，不再逐张删除 —— 逐张删时
   * 父任务已把整批删掉，后续子任务 DELETE 全部 403，页面会误报
   * 「已删除 1 张，其余删除失败」。
   *
   * 早期「逐张建单」的残批没有父子关系，父任务删除后再逐张兜底。
   */
  const deleteRow = useCallback(
    (items: GalleryItem[]) => {
      if (items.length === 0) return;
      const parent = items.find((item) => Number(item.params?.batchIndex) === 1) ?? items[0];
      modal.confirm({
        title: `删除这次生成的 ${items.length} 张图？`,
        content: '生成图片与本地文件会一并删除，且无法恢复。',
        okText: '删除',
        danger: true,
        cancelText: '取消',
        onOk: async () => {
          try {
            await generateApi.remove(parent.id);
          } catch (error) {
            message.error((error as Error).message || '删除失败，请刷新后重试');
            await gallery.reload();
            return;
          }
          // 有父子关系时后端已级联删完整批；没有时再逐张兜底
          const hasChildren = items.some((item) => item.parentTaskId === parent.id);
          if (!hasChildren) {
            await Promise.allSettled(
              items
                .filter((item) => item.id !== parent.id)
                .map((item) => generateApi.remove(item.id)),
            );
          }
          for (const item of items) gallery.removeItem(item.id);
          message.success('已删除这次生成的全部图片');
        },
      });
    },
    [modal, message, gallery.removeItem, gallery.reload],
  );

  /*
   * 登录墙只在**通道可用**时挂。
   *
   * 通道不可用时挂 guestLabel 会让按钮写成「登录后生成带货图文」——
   * 登录也解决不了没有模型线路的问题, 那是在骗用户。
   * 此时保持真实文案, 由 hint 原样给出 runtime 的原因。
   */
  const guestLabel = blocked ? undefined : '登录后生成带货图文';
  const hint = blocked
    ? (reason ?? undefined)
    : mode === 'template' && !selectedTemplateId
      ? '请先在右侧选择一个模板'
      : undefined;

  return (
    <>
      <h1 className="sr-only">带货图文</h1>
      <div data-tool-workspace className={SC_WORKSPACE}>
        {/* ── 左: 配置栏 ── */}
        <aside className={SC_INPUT_PANE}>
          <div className={SC_FORM_SCROLL}>
            <SectionCard>
              <ShoppableCarouselConfig
                images={images}
                uploading={uploading}
                onFiles={(files) => void uploadFiles(files)}
                onRemove={removeImage}
                onOpenLibrary={openLibrary}
                onOpenMobile={mobile.openMobile}
                platform={platform}
                onPlatformChange={setPlatform}
                market={market}
                onMarketChange={setMarket}
                language={language}
                onLanguageChange={setLanguage}
                ratio={ratio}
                onRatioChange={setRatio}
                sellingPoints={sellingPoints}
                onSellingPointsChange={setSellingPoints}
                analyzing={analyzing}
                onAnalyze={() => void runAiWrite()}
                mode={mode}
                onModeChange={setMode}
                selectedTemplate={selectedTemplate}
                onShuffleTemplate={shuffleTemplate}
                noText={noText}
                onNoTextChange={setNoText}
                socialCaption={socialCaption}
                onSocialCaptionChange={setSocialCaption}
              />
            </SectionCard>
          </div>

          <ShoppableCarouselFooter
            count={count}
            min={countRange.min}
            max={countRange.max}
            onCountChange={onCountChange}
            settingsOpen={settingsOpen}
            onToggleSettings={() => setSettingsOpen((open) => !open)}
            ratio={ratio}
            onRatioChange={setRatio}
            resolution={resolution}
            onResolutionChange={setResolution}
            onModelQuoteChange={setModelQuoteCredits}
            generating={generating}
            submitDisabled={!formValid || blocked}
            guestLabel={guestLabel}
            creditLabel={creditLabel}
            hint={hint}
            onSubmit={() => void submit()}
          />
        </aside>

        {/* ── 右: 创作灵感 / 创作结果 两个页签 ── */}
        <ShoppableCarouselShowcase
          activeTab={rightTab}
          onTabChange={setRightTab}
          categories={categories}
          categoryId={categoryId}
          onCategoryChange={setCategoryId}
          templates={templates}
          selectedTemplateId={selectedTemplateId}
          onSelectTemplate={selectTemplate}
          templatesError={templatesError}
          templatesLoading={templatesLoading}
          galleryItems={gallery.items}
          galleryLoading={gallery.loading}
          galleryError={gallery.error}
          onDeleteRow={deleteRow}
          emptyDesc={
            token
              ? '提交任务后，这次生成的带货图文会按批次陈列在这里'
              : '登录后，你在这个页面生成过的图文都会显示在这里'
          }
        />
      </div>

      {/* 素材库选择弹窗（真实数据） */}
      <AssetLibraryModal
        open={libraryOpen}
        loading={libraryLoading}
        items={libraryItems}
        error={libraryError}
        onRetry={openLibrary}
        onCancel={closeLibrary}
        onPick={pick}
        maxSelectable={MAX_IMAGES}
      />

      {/* 手机上传弹窗（二维码方案） */}
      <MobileUploadModal open={mobile.open} onReceived={mobile.addAssets} onCancel={mobile.closeMobile} />
    </>
  );
}
