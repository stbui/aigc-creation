import { useState } from 'react';

import { AssetLibraryModal, MobileUploadModal } from './components';
import {
  useToolDraft,
  useAuth,
  useCapabilityRuntime,
  useCreditCost,
  useMultiFusionAssets,
  useMultiFusionPrompt,
  useMultiFusionTask,
} from './hooks';
import { compactCreditLabelOf, multiFusionCreditCost, resolutionOptions } from './utils';
import { MultiFusionAnalysisCard } from './AnalysisCard';
import { MultiFusionEditorHeader } from './EditorHeader';
import { MultiFusionParameterCard } from './ParameterCard';
import { MultiFusionResultPanel } from './ResultPanel';
import { MultiFusionSceneGateway } from './SceneGateway';
import { MultiFusionSubmitBar } from './SubmitBar';
import { MultiFusionUploadCard } from './UploadCard';

/**
 * 多图融合 —— 两步流（场景网关 → 工作区）。
 *
 * 依据 docs/multi-image-fusion-spec.md (2026-10-17 设计师产出, 唯一依据):
 *   §2  区块地图 (两步流, 无路由变化)          → 本文件 DOM 结构
 *   §4.1 线上实拍实测文案 (逐字照录)             → SCENE_GROUPS / 各处文案
 *   §7  逐项差异清单 S-1~S-17 / D-1~D-96        → 实施范围
 *
 * 2026-11-21 组件层重构: 原 `multi-image-fusion-*` 控件皮肤（1902 行页面 CSS）
 * 全部换成 shadcn 组合件与 C 端语义组件（`TextAction` / `ImageDropzone`）。
 * 2026-11-30 页面样式表删除: 剩下的一百多行外壳几何（视口高度、两列骨架、
 * 控制列滚动）改为下方 Tailwind 类串；舞台棋盘格随组件走到
 * `MultiFusionResultStage`。页面不在任何地方再引入 `.css`。
 *
 * 命名隔离: 本页只使用 `multi-image-fusion-*` 命名空间, 不复用也不改名 `pk-*`
 * (pk-* 同时服务 ProductKit 等页面, 改动会外溢)。
 *
 * 诚实披露 (§11 无证据清单, 禁止编造):
 *   - 15 张场景卡的 WebP 预览图 URL 线上实拍无证据 → 保留同图标占位, 未复刻
 *   - 搭配图槽内文案线上实拍无证据 → 只渲染图标 + aria-label, 未编造文案
 *   - 比例项数/顺序、画质选项列表线上实拍无证据 → 沿用本地既有列表, 未按猜测调整
 *   - `.multi-image-fusion-step` / `-description*` / `-scene-state` 线上实拍当前流程不渲染
 *     → 本页不加入这些元素 (spec §4.2)
 *
 * 本文件只做编排：两步流切换、场景与输出参数、价签换算，以及把三个页面级
 * hook（图位 / 描述 / 任务）接给展示组件。图位、描述与任务状态分别见
 * `useMultiFusionAssets` / `useMultiFusionPrompt` / `useMultiFusionTask`。
 */

/**
 * 页面根：抵消 `.app-content` 的 24/24/32 内边距，按「视口减顶栏」定高。
 *
 * 断点用 `max-[901px]:`（= `width < 901px`，即 ≤900 的闭区间写法）：
 * 内联 `max-[900px]:` 编译成 `width < 900px`，与外壳 900 断点差 1px
 * （见 docs/design/standards/responsive-layout.md §1.2）。
 */
const PAGE_ROOT = [
  'box-border h-[calc(100vh_-_var(--workspace-topbar-height))] w-full min-h-0',
  'm-0 p-[var(--space-16)] text-[color:var(--text-body)]',
  'max-[901px]:mx-0 max-[901px]:mt-0 max-[901px]:mb-0 max-[901px]:h-auto max-[901px]:w-full',
  'max-[901px]:min-h-[calc(100vh_-_var(--workspace-topbar-height))]',
].join(' ');

/**
 * 两步流的滚动归属不同：
 *   场景网关（无标题行）滚动交给页面自身，滚动条槽位固定，避免进入工作区时抖动；
 *   工作区固定视口，滚动只在控制列内。
 * 滚动轴逐条写全：`overflow-hidden` 与 `overflow-y-auto` 混用时工具类顺序不保证。
 */
const GATEWAY_ROOT = `${PAGE_ROOT} overflow-x-hidden overflow-y-auto [scrollbar-gutter:stable] max-[901px]:overflow-x-hidden max-[901px]:overflow-y-visible max-[901px]:px-[var(--space-12)] max-[901px]:pb-[var(--space-24)]`;
const WORKSPACE_ROOT = `${PAGE_ROOT} overflow-x-hidden overflow-y-hidden max-[901px]:overflow-visible max-[901px]:px-[var(--space-10)] max-[901px]:pt-[var(--space-12)] max-[901px]:pb-[var(--space-24)]`;

/**
 * 工作区两列：控制列 360-432px + 结果列；高度扣掉标题行（38px + 12px 外边距）。
 * 901-1200px（小笔记本档）控制列压到 216px；≤900 退回单列文档流。
 */
const LAYOUT = [
  'grid h-[calc(100%-50px)] min-h-0 grid-cols-[minmax(360px,432px)_minmax(0,1fr)]',
  'items-stretch gap-[var(--space-16)]',
  'min-[901px]:max-[1201px]:grid-cols-[216px_minmax(0,1fr)]',
  'max-[901px]:h-auto max-[901px]:min-h-0 max-[901px]:grid-cols-1 max-[901px]:gap-2.5',
].join(' ');

const CONTROL_COLUMN = [
  'flex h-full min-h-0 flex-col gap-2.5 overflow-y-auto [scrollbar-gutter:stable]',
  'min-[901px]:max-[1201px]:w-[216px] min-[901px]:max-[1201px]:max-w-[216px]',
  'max-[901px]:h-auto max-[901px]:max-h-none max-[901px]:w-full max-[901px]:max-w-none',
  'max-[901px]:overflow-visible',
].join(' ');
export function MultiFusionPage() {
  // 基础价读后端下发的 creditCost，再按画质倍率计算本次真实扣费。
  const baseCreditCost = useCreditCost('multi_fusion');
  const { blocked: capabilityBlocked, reason: capabilityReason } =
    useCapabilityRuntime('multi_fusion');
  const { token } = useAuth();

  const [step, setStep] = useState<'gateway' | 'workspace'>('gateway');
  const [
    { scene, variantCount, ratio, resolution },
    {
      scene: setScene,
      variantCount: setVariantCount,
      ratio: setRatio,
      resolution: setResolution,
    },
  ] = useToolDraft(() => ({
    scene: 'print_pattern',
    variantCount: '4',
    ratio: '1:1',
    resolution: '1k',
  }));
  const [settingsOpen, setSettingsOpen] = useState(false);

  const {
    subject,
    accents,
    uploading,
    totalCount,
    uploadTo,
    removeSubject,
    removeAccent,
    openLibraryFor,
    openMobile,
    library,
    libraryMaxSelectable,
    mobile,
  } = useMultiFusionAssets();
  const prompt = useMultiFusionPrompt({ subject });
  /**
   * 能力不可用只对已登录用户做硬拦截 —— 访客点击仍应走登录弹窗，
   * 而不是先被一句「能力不可用」挡在门外。
   */
  const blockedReason =
    token && capabilityBlocked ? capabilityReason || '该功能当前不可提交' : null;
  const task = useMultiFusionTask({
    subject,
    accents,
    scene,
    variantCount,
    ratio,
    resolution,
    prompt: prompt.value,
    blockedReason,
  });

  const resolutionMultiplier =
    resolutionOptions('multi_fusion').find((option) => option.value === resolution)?.multiplier ??
    1;
  const currentCreditCost =
    baseCreditCost === null
      ? null
      : multiFusionCreditCost(baseCreditCost, variantCount, resolutionMultiplier);
  const compactCreditLabel = compactCreditLabelOf(currentCreditCost);
  const capabilityBlockedForUser = Boolean(token) && capabilityBlocked;
  const submitDisabled =
    !subject ||
    accents.length === 0 ||
    task.submitting ||
    Boolean(task.timedOutTaskId) ||
    capabilityBlockedForUser;
  const canRegenerate =
    !task.submitting &&
    !capabilityBlockedForUser &&
    Boolean(subject && accents.length > 0) &&
    (task.results.length > 0 ||
      task.lastFailure?.kind === 'generation' ||
      task.lastFailure?.kind === 'submit');

  // ── 状态 1: 场景网关 (无 header / 无返回键, 见 §2) ──
  if (step === 'gateway') {
    return (
      <div data-tool-workspace className={GATEWAY_ROOT}>
        <h1 className="sr-only">多图融合</h1>
        <MultiFusionSceneGateway
          onSelect={(value) => {
            setScene(value);
            setStep('workspace');
          }}
        />
      </div>
    );
  }

  // ── 状态 2: 工作区 ──
  const [ratioW, ratioH] = ratio.split(':').map(Number);
  const resultRatio = task.requestedRatio ?? ratio;
  const [resultRatioW, resultRatioH] = resultRatio.split(':').map(Number);
  // 舞台宽度按所选比例反推（视口高度扣掉顶栏与结果面板上下留白），
  // 空态与成功态都用它；原先由 CSS 变量 `--fusion-ratio-*` 参与 calc()，现在直接在 JS 里算。
  const stageWidth = `min(100%, calc((100vh - var(--workspace-topbar-height) - 280px) * ${ratioW} / ${ratioH}))`;

  return (
    <div data-tool-workspace className={WORKSPACE_ROOT}>
      <MultiFusionEditorHeader scene={scene} onBack={() => setStep('gateway')} />

      <div className={LAYOUT}>
        <section className={CONTROL_COLUMN}>
          {/* ── 卡片 1/4: 上传图片 ── */}
          <MultiFusionUploadCard
            subject={subject}
            accents={accents}
            uploading={uploading}
            totalCount={totalCount}
            onUploadFiles={(target, files) => void uploadTo(files, target)}
            onRemoveSubject={removeSubject}
            onRemoveAccent={removeAccent}
            onOpenLibrary={openLibraryFor}
            onOpenMobile={openMobile}
          />

          {/* ── 卡片 2/4: AI 分析 (S-7: 独立成卡) ── */}
          <MultiFusionAnalysisCard
            analyzing={prompt.analyzing}
            message={prompt.message}
            descriptionOpen={prompt.open}
            prompt={prompt.value}
            onAnalyze={() => void prompt.analyze()}
            onPromptChange={prompt.setValue}
            onToggleDescription={prompt.toggle}
          />

          {/* ── 卡片 3/4: 输出参数 ── */}
          <MultiFusionParameterCard
            variantCount={variantCount}
            onVariantCountChange={setVariantCount}
          />

          {/* ── 卡片 4/4: 提交区 (S-15: sticky 白底容器) ── */}
          <MultiFusionSubmitBar
            submitting={task.submitting}
            disabled={submitDisabled}
            blockedReason={blockedReason}
            creditLabel={compactCreditLabel}
            settingsOpen={settingsOpen}
            ratio={ratio}
            resolution={resolution}
            onToggleSettings={() => setSettingsOpen((v) => !v)}
            onRatioChange={setRatio}
            onResolutionChange={setResolution}
            onSubmit={() => void task.submit()}
          />
        </section>

        {/* ── 结果面板 ── */}
        <MultiFusionResultPanel
          submitting={task.submitting}
          results={task.results}
          activeResult={task.activeResult}
          activeResultIndex={task.activeResultIndex}
          lastFailure={task.lastFailure?.result ?? null}
          failureKind={task.lastFailure?.kind ?? null}
          requestedCount={task.requestedVariantCount}
          ratio={resultRatio}
          ratioWidth={resultRatioW}
          ratioHeight={resultRatioH}
          canRegenerate={canRegenerate}
          onRetryPoll={task.timedOutTaskId ? () => void task.retryPoll() : undefined}
          onRegenerate={() => void task.submit()}
          onDownload={task.download}
          onSelectResult={task.selectResult}
          stageWidth={stageWidth}
        />
      </div>

      {/* 手机上传: 主体位与搭配位共用同一次扫码流程 */}
      <MobileUploadModal
        open={mobile.open}
        onReceived={mobile.addAssets}
        onCancel={mobile.closeMobile}
      />

      {/* 素材库选择弹窗 (主体位 1 张 / 搭配位上限 5 张) */}
      <AssetLibraryModal
        open={library.open}
        loading={library.loading}
        items={library.items}
        error={library.error}
        onRetry={library.openLibrary}
        onCancel={library.closeLibrary}
        onPick={library.pick}
        maxSelectable={libraryMaxSelectable}
      />
    </div>
  );
}
