import { useMemo, useState, type ReactNode } from 'react';

import { useCapabilityRuntime, useCreditLabel } from '../hooks';
import { useAuth } from '../context/AuthContext';
import { useToolUploadSlots } from '../hooks/useToolUploadSlots';
import { useApp } from '../ui';
import { AssetLibraryModal } from './AssetLibraryModal';
import { ImageLightbox } from './ImageLightbox';
import { MobileUploadModal } from './MobileUploadModal';
import { ToolResultPane } from './ToolResultPane';
import { ToolWorkspacePane } from './ToolWorkspacePane';
import type { Props, ToolAsset, ToolResult, ToolTrailingControl } from './toolShellTypes';
import type { PublicModelGroup } from '../lib/models';

export interface ToolWorkspaceOptions extends Props {
  /**
   * 是否要求模型实时报价确认后才允许提交。
   *
   * 去水印页按所选模型计费，报价未就绪时不能建单；一键抠图等固定价能力
   * 保持原提交条件（上传完成 + 表单合法），不因目录请求失败被误锁。
   */
  requireModelQuote?: boolean;
}

export interface ToolWorkspaceState {
  /** SplitPanel 根类名（含 pk-workspace 与页面差异） */
  className: string;
  /** 左栏 DOM：上传卡 + 业务卡 + 提交区 */
  pane: ReactNode;
  /** 弹窗 / 灯箱等覆盖层 */
  overlays: ReactNode;
  /** 右栏 DOM：结果面板或通用三态 */
  resultPane: ReactNode;
}

/**
 * 修图系工具页的共享布局状态 —— 返回可直接交给 `SplitPanel` 的 DOM 节点。
 *
 * 上传位、素材库 / 手机上传、灯箱、设置与提交、结果三态都收在这里；页面只
 * 声明 `SplitPanel` 骨架，并把业务卡与提交参数注入。
 */
export function useToolWorkspace(options: ToolWorkspaceOptions): ToolWorkspaceState {
  const autoCreditLabel = useCreditLabel(options.capability);
  const { blocked: capabilityBlocked, reason: unavailableReason } = useCapabilityRuntime(
    options.capability,
  );
  const { token } = useAuth();
  /*
   * 只拦已登录用户的提交。访客点击仍要走登录弹窗（上传/提交接口的
   * 401 → auth:required 契约）；把按钮对访客一起置灰，会让他在登录前
   * 连「为什么不能用」的入口都点不到。
   */
  const blocked = Boolean(token) && capabilityBlocked;
  const {
    capability,
    pageClass,
    title,
    desc,
    upload,
    requiredInputs = [],
    settings,
    submitLabel,
    creditLabel,
    hint,
    emptyDesc,
    children,
    renderUploadPreview,
    replaceUpload = false,
    onImagesChange,
    formValid,
    submitting,
    result,
    resultTag,
    onSubmit,
    onSettingsChange,
    resultActions,
    resultCompare,
    resultView = 'default',
    generatingAspect,
    resultBadge,
    onHistoryReuse,
    resultPane,
    sourcePane,
    keepSourceWhileSubmitting = false,
    emptyVideo,
    trailingPane,
    requireModelQuote = false,
  } = options;

  const { message } = useApp();

  const {
    allowedAccept,
    images,
    uploading,
    mobileOpen,
    setMobileOpen,
    library,
    pickFromLibrary,
    uploadFiles,
    removeImage,
    addMobileAssets,
    reuseHistoryTask,
  } = useToolUploadSlots({ upload, replaceUpload, onImagesChange, onHistoryReuse });

  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [trailingCollapsed, setTrailingCollapsed] = useState(false);
  const [ratio, setRatio] = useState(settings?.defaultRatio ?? 'original');
  const [resolution, setResolution] = useState(settings?.defaultResolution ?? '1k');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [modelQuote, setModelQuote] = useState<number | null>(null);
  const [quoteFingerprint, setQuoteFingerprint] = useState<string | null>(null);
  const [selectedModelId, setSelectedModelId] = useState('');
  const [selectedModelAvailable, setSelectedModelAvailable] = useState(false);

  /** 必填图片位是否已满足；各页无需重复判断，避免出现“空图也能提交”。 */
  const uploadSatisfied = !upload?.required || images.length >= 1;
  /** 上传中同样阻止提交，防止遮罩/参数基于半完成素材生成。 */
  const currentQuoteFingerprint = `${capability}:${selectedModelId}:${JSON.stringify({ ratio, resolution })}`;
  const quoteReady =
    !requireModelQuote ||
    (modelQuote !== null &&
      selectedModelAvailable &&
      quoteFingerprint === currentQuoteFingerprint);
  const canSubmit = formValid && uploadSatisfied && !uploading && quoteReady;
  const effectiveCreditLabel =
    requireModelQuote && modelQuote !== null
      ? modelQuote === 0
        ? '免费'
        : `本次约 ${modelQuote} 积分（按所选模型）`
      : creditLabel ?? autoCreditLabel ?? undefined;

  const submit = async () => {
    if (!canSubmit || submitting) return;
    // 能力不可提交 (未接通道 / 已下线): 不发这次注定 42204 的请求
    if (blocked) {
      message.warning(unavailableReason || '该创作工具当前不可提交');
      return;
    }
    await onSubmit(images, { ratio, resolution });
  };

  /** 结果归一化：单条 / 多条 / 空 都收成数组，供三态判断与灯箱共用。 */
  const results = useMemo<ToolResult[]>(
    () => (result === null ? [] : Array.isArray(result) ? result : [result]),
    [result],
  );

  /** 灯箱只收「已成功且是图片」的产出，视频与失败态不参与左右切换。 */
  const lightboxItems = useMemo(
    () =>
      results
        .filter((item) => item.status === 'succeeded' && item.url && item.modality !== 'video')
        .map((item) => ({
          id: item.url!,
          url: item.url!,
          width: item.width,
          height: item.height,
        })),
    [results],
  );
  const lightboxIndex = lightboxUrl ? lightboxItems.findIndex((item) => item.url === lightboxUrl) : -1;

  /**
   * 附加栏控制值。
   *
   * 稳定引用：`trailingPane` 是页面传进来的节点，`ToolHistoryPane` 消费这个
   * context；每次上传进度变化都新建 value 会让整条历史列表跟着重渲。
   */
  const trailingControl = useMemo<ToolTrailingControl | null>(
    () =>
      trailingPane
        ? {
            collapsed: trailingCollapsed,
            toggle: () => setTrailingCollapsed((value) => !value),
            reuseTask: reuseHistoryTask,
          }
        : null,
    [reuseHistoryTask, trailingCollapsed, trailingPane],
  );

  /*
   * 用函数形态读取图片位时，业务卡需要与当前上传图同批渲染；普通节点则原样透传。
   */
  const businessPanel = typeof children === 'function' ? children(images) : children;

  return {
    className: pageClass ? `pk-workspace ${pageClass}` : 'pk-workspace',
    pane: (
      <ToolWorkspacePane
        upload={upload}
        images={images}
        uploading={uploading}
        allowedAccept={allowedAccept}
        renderUploadPreview={renderUploadPreview}
        onFiles={(files: FileList | File[]) => void uploadFiles(files)}
        onOpenLibrary={library.openLibrary}
        onOpenMobile={() => setMobileOpen(true)}
        onRemove={removeImage}
        onPreview={(image: ToolAsset) => setLightboxUrl(image.url)}
        businessPanel={businessPanel}
        history={trailingPane}
        trailingControl={trailingControl}
        blocked={blocked}
        unavailableReason={unavailableReason}
        submitting={submitting}
        canSubmit={canSubmit}
        submitLabel={submitLabel}
        creditLabel={effectiveCreditLabel}
        hint={hint}
        capability={capability}
        requiredInputs={requiredInputs}
        settings={settings}
        settingsOpen={settingsOpen}
        onToggleSettings={() => setSettingsOpen((value) => !value)}
        ratio={ratio}
        onRatioChange={(next: string) => {
          setRatio(next);
          onSettingsChange?.({ ratio: next, resolution });
        }}
        resolution={resolution}
        onResolutionChange={(next: string) => {
          setResolution(next);
          onSettingsChange?.({ ratio, resolution: next });
        }}
        onModelQuoteChange={requireModelQuote ? setModelQuote : undefined}
        onQuoteFingerprintChange={requireModelQuote ? setQuoteFingerprint : undefined}
        onModelChange={
          requireModelQuote
            ? (model: PublicModelGroup | null) => {
                setSelectedModelId(model?.id ?? '');
                setSelectedModelAvailable(Boolean(model?.available));
              }
            : undefined
        }
        onSubmit={() => void submit()}
      />
    ),
    overlays: (
      <>
        {lightboxIndex >= 0 && (
          <ImageLightbox
            items={lightboxItems}
            index={lightboxIndex}
            onIndexChange={(index) => setLightboxUrl(lightboxItems[index]?.url ?? null)}
            onClose={() => setLightboxUrl(null)}
          />
        )}
        <AssetLibraryModal
          open={library.open}
          loading={library.loading}
          items={library.items}
          error={library.error}
          onRetry={library.openLibrary}
          onCancel={library.closeLibrary}
          onPick={pickFromLibrary}
          maxSelectable={
            upload
              ? replaceUpload && upload.max === 1 && images.length > 0
                ? 1
                : Math.max(upload.max - images.length, 0)
              : undefined
          }
        />
        <MobileUploadModal
          open={mobileOpen}
          onReceived={addMobileAssets}
          onCancel={() => setMobileOpen(false)}
        />
      </>
    ),
    resultPane:
      resultPane ?? (
        <ToolResultPane
          title={title}
          desc={desc}
          emptyDesc={emptyDesc}
          capability={capability}
          submitting={submitting}
          results={results}
          images={images}
          resultView={resultView}
          generatingAspect={generatingAspect}
          resultTag={resultTag}
          resultBadge={resultBadge}
          resultActions={resultActions}
          resultCompare={resultCompare}
          sourcePane={sourcePane}
          keepSourceWhileSubmitting={keepSourceWhileSubmitting}
          emptyVideo={emptyVideo}
          onPreview={setLightboxUrl}
          onRegenerate={() => void submit()}
        />
      ),
  };
}
