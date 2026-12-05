import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Plus } from 'lucide-react';

import { AssetLibraryModal } from '../../components/AssetLibraryModal';
import { ImageLightbox } from '../../components/ImageLightbox';
import { MobileUploadModal } from '../../components/MobileUploadModal';
import { SplitPanel } from '../../components/SplitPanel';
import { ToolResultPane } from '../../components/ToolResultPane';
import type { ToolResult, UploadSpec } from '../../components/toolShellTypes';
import { useCapabilityRuntime, useCreditLabel } from '../../hooks';
import { useAuth } from '../../context/AuthContext';
import { useToolUploadSlots } from '../../hooks/useToolUploadSlots';
import { ZOOM_DEFAULT, ZOOM_STEP } from './constants';
import {
  CANVAS_PAGE_BASE,
  CANVAS_PAGE_MOBILE,
  CANVAS_TOOL_DROPZONE,
  ToolHistoryPane,
  type ToolAsset,
  type WatermarkMaskHandle,
  type WatermarkMaskRegion,
  type WatermarkMaskTool,
} from './components';
import { useApp, useCreditCost, useProject, useToolTask } from './hooks';
import { assetsApi } from './api';
import { clampZoom } from './utils';
import { LeftInputPane } from './LeftInputPane';
import { WatermarkRemoveAnnotationPanel } from './WatermarkRemoveAnnotationPanel';
import { WatermarkRemoveIntro } from './WatermarkRemoveIntro';
import { WatermarkRemoveStage } from './WatermarkRemoveStage';
import { WatermarkRemoveUploadPreview } from './WatermarkRemoveUploadPreview';

/**
 * 去除水印 —— 对齐线上实拍 watermark-remove 的上传态交互。
 *
 * 仅有抓手 / 对比（未出结果时禁用）/ 框选；默认框选。
 * 可见标注是 DOM（.mask-layer > .mask-mark），提交时才生成透明遮罩 PNG。
 *
 * 板块拆分见 `docs/design/standards/frontend-module-conventions.md`：画布舞台 `WatermarkRemoveStage`
 * （工具栏 `WatermarkRemoveToolbar` / 底部操作条 `WatermarkRemoveCanvasFooter`）、
 * 水印标记面板 `WatermarkRemoveAnnotationPanel`（逐条 `WatermarkRemoveAnnotationRow`）、
 * 上传预览 `WatermarkRemoveUploadPreview` 与空态 `WatermarkRemoveIntro`；
 * 遮罩 / 提交 / 删除等写操作仍留在本文件。
 */

const PAGE_COLUMNS =
  'grid-cols-[390px_minmax(0,1fr)]! max-[1367px]:grid-cols-[minmax(340px,420px)_minmax(0,1fr)]!';
const PAGE_CLASS = `watermark-removal-page local-redraw-page ${CANVAS_PAGE_BASE} ${PAGE_COLUMNS} ${CANVAS_PAGE_MOBILE}`;
const UPLOAD_SPEC: UploadSpec = {
  title: '上传图片',
  required: true,
  max: 1,
  hint: '点击、拖拽或粘贴图片上传，最多 1 张',
  promptIcon: <Plus size={22} />,
  dropzoneClassName: CANVAS_TOOL_DROPZONE,
};

export function WatermarkRemovePage() {
  const { message } = useApp();
  const { ensureProject } = useProject();
  const { token } = useAuth();
  const { blocked: capabilityBlocked, reason: unavailableReason } =
    useCapabilityRuntime('remove_watermark');
  const autoCreditLabel = useCreditLabel('remove_watermark');
  const creditCost = useCreditCost('remove_watermark');
  const { submitting, result, setResult, run, invalidate } = useToolTask({
    capability: 'remove_watermark',
    successMessage: '处理结果已生成',
  });

  const painter = useRef<WatermarkMaskHandle | null>(null);
  const maskBlobRef = useRef<Blob | null>(null);
  const maskAssetIdRef = useRef<string | null>(null);
  const maskSourceIdRef = useRef<string | null>(null);
  const lastSourceIdRef = useRef<string | null>(null);

  const [tool, setTool] = useState<WatermarkMaskTool>('rect');
  const [zoom, setZoom] = useState(ZOOM_DEFAULT);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [painted, setPainted] = useState(false);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const [regions, setRegions] = useState<WatermarkMaskRegion[]>([]);
  const [preparing, setPreparing] = useState(false);
  const [sourceImage, setSourceImage] = useState<ToolAsset | null>(null);
  const [sourceUrl, setSourceUrl] = useState('');
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [historyCollapsed, setHistoryCollapsed] = useState(false);
  const [ratio] = useState('original');
  const [resolution] = useState('1k');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [modelQuote, setModelQuote] = useState<number | null>(null);
  const [quoteFingerprint, setQuoteFingerprint] = useState<string | null>(null);
  const [selectedModelId, setSelectedModelId] = useState('');
  const [selectedModelAvailable, setSelectedModelAvailable] = useState(false);

  const resetMaskSession = useCallback(() => {
    maskBlobRef.current = null;
    maskAssetIdRef.current = null;
    maskSourceIdRef.current = null;
    setPainted(false);
    setCanUndo(false);
    setCanRedo(false);
    setRegions([]);
    setZoom(ZOOM_DEFAULT);
    setPan({ x: 0, y: 0 });
    setTool('rect');
  }, []);

  const handleImagesChange = useCallback(
    (images: ToolAsset[]) => {
      const next = images[0] ?? null;
      setSourceImage(next);
      if (lastSourceIdRef.current === (next?.id ?? null)) return;
      lastSourceIdRef.current = next?.id ?? null;
      resetMaskSession();
      setSourceUrl('');
      setResult(null);
      invalidate();
    },
    [invalidate, resetMaskSession, setResult],
  );

  const handleHistoryReuse = useCallback(() => {
    painter.current?.clear();
    resetMaskSession();
    setSourceUrl('');
    setResult(null);
  }, [resetMaskSession, setResult]);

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
  } = useToolUploadSlots({
    upload: UPLOAD_SPEC,
    replaceUpload: true,
    onImagesChange: handleImagesChange,
    onHistoryReuse: handleHistoryReuse,
  });

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      )
        return;

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
        event.preventDefault();
        if (event.shiftKey) painter.current?.redo();
        else painter.current?.undo();
        return;
      }
      if (event.key === '+' || event.key === '=') {
        setZoom((value) => clampZoom(value, ZOOM_STEP));
        return;
      }
      if (event.key === '-') {
        setZoom((value) => clampZoom(value, -ZOOM_STEP));
        return;
      }
      if (event.key.toLowerCase() === 'h') setTool('hand');
      if (event.key.toLowerCase() === 'r') setTool('rect');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleMaskState = useCallback(
    (
      hasPaint: boolean,
      undoable: boolean,
      redoable: boolean,
      nextRegions: WatermarkMaskRegion[],
    ) => {
      setPainted(hasPaint);
      setCanUndo(undoable);
      setCanRedo(redoable);
      setRegions(nextRegions);
    },
    [],
  );

  const submit = async (inputs: ToolAsset[]) => {
    setSourceUrl(inputs[0]?.url ?? '');
    let maskAssetId: string | undefined;
    try {
      setPreparing(true);
      const sourceId = inputs[0]?.id ?? null;
      if (maskSourceIdRef.current !== sourceId) {
        maskBlobRef.current = null;
        maskAssetIdRef.current = null;
        maskSourceIdRef.current = sourceId;
      }
      const freshBlob = await painter.current?.toBlob();
      const blob = freshBlob ?? maskBlobRef.current;
      if (!blob) {
        message.warning('请先在图片上框出水印区域');
        return;
      }
      if (freshBlob) {
        maskBlobRef.current = freshBlob;
        maskAssetIdRef.current = null;
      }
      if (!maskAssetIdRef.current) {
        const projectId = await ensureProject();
        const asset = await assetsApi.upload(
          new File([blob], `watermark-mask-${Date.now()}.png`, { type: 'image/png' }),
          projectId,
        );
        maskAssetIdRef.current = asset.id;
      }
      maskAssetId = maskAssetIdRef.current;
    } catch (error) {
      message.error((error as Error).message || '遮罩上传失败，请重试');
      return;
    } finally {
      setPreparing(false);
    }

    /*
     * 不提交 mode：能力定义只声明 auto / region，误传 manual 会被
     * validateCapabilityParams 在扣费前判 40001。专用页的「手动标注」语义
     * 已由 detectionMode=MANUAL + maskAssetId 表达，不需要第三个枚举值。
     */
    await run(inputs, {
      detectionMode: 'MANUAL',
      ...(maskAssetId ? { maskAssetId } : {}),
      outputFormat: 'PNG',
    });
  };

  const results = useMemo<ToolResult[]>(
    () => (result === null ? [] : Array.isArray(result) ? result : [result]),
    [result],
  );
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
  const lightboxIndex = lightboxUrl
    ? lightboxItems.findIndex((item) => item.url === lightboxUrl)
    : -1;

  const blocked = Boolean(token) && capabilityBlocked;
  const currentQuoteFingerprint = `${selectedModelId}:${JSON.stringify({ ratio, resolution })}`;
  const quoteReady =
    modelQuote !== null &&
    selectedModelAvailable &&
    quoteFingerprint === currentQuoteFingerprint;
  const canSubmit =
    painted && !preparing && images.length > 0 && !uploading && quoteReady && !blocked;
  const creditLabel =
    modelQuote === null
      ? creditCost === 0
        ? '限时免费'
        : autoCreditLabel ?? undefined
      : modelQuote === 0
        ? '免费'
        : `本次约 ${modelQuote} 积分（按所选模型）`;

  const submitCurrent = async () => {
    if (!canSubmit || submitting) return;
    if (blocked) {
      message.warning(unavailableReason || '该创作工具当前不可提交');
      return;
    }
    await submit(images);
  };

  const startReannotation = () => {
    painter.current?.clear();
    resetMaskSession();
    setResult(null);
  };

  const zoomIn = () => setZoom((value) => clampZoom(value, ZOOM_STEP));
  const zoomOut = () => setZoom((value) => clampZoom(value, -ZOOM_STEP));
  const trailingControl = useMemo(
    () => ({
      collapsed: historyCollapsed,
      toggle: () => setHistoryCollapsed((value) => !value),
      reuseTask: reuseHistoryTask,
    }),
    [historyCollapsed, reuseHistoryTask],
  );

  return (
    <SplitPanel
      title="去除水印"
      pane={
        <LeftInputPane
          upload={UPLOAD_SPEC}
          images={images}
          uploading={uploading}
          allowedAccept={allowedAccept}
          renderUploadPreview={(uploads, controls) => {
            const image = uploads[0];
            if (!image) return null;
            return (
              <WatermarkRemoveUploadPreview
                image={image}
                uploading={controls.uploading}
                onPreview={() => controls.preview(image)}
                onRemove={() => controls.remove(image.id)}
                onOpen={controls.open}
              />
            );
          }}
          onFiles={(files) => void uploadFiles(files)}
          onOpenLibrary={library.openLibrary}
          onOpenMobile={() => setMobileOpen(true)}
          onRemove={removeImage}
          onPreview={(image) => setLightboxUrl(image.url)}
          businessPanel={
            images.length > 0 ? (
              <WatermarkRemoveAnnotationPanel
                regions={regions}
                sourceImage={sourceImage}
                onRemove={(id) => painter.current?.remove(id)}
              />
            ) : null
          }
          history={
            <ToolHistoryPane
              capability="remove_watermark"
              refreshKey={result?.url}
              emptyText="暂无去水印记录"
            />
          }
          trailingControl={trailingControl}
          blocked={blocked}
          unavailableReason={unavailableReason}
          submitting={submitting}
          canSubmit={canSubmit}
          submitLabel="开始去除"
          creditLabel={creditLabel}
          capability="remove_watermark"
          requiredInputs={['mask']}
          settings={{}}
          settingsOpen={settingsOpen}
          onToggleSettings={() => setSettingsOpen((value) => !value)}
          ratio={ratio}
          onRatioChange={() => undefined}
          resolution={resolution}
          onResolutionChange={() => undefined}
          onModelQuoteChange={setModelQuote}
          onQuoteFingerprintChange={setQuoteFingerprint}
          onModelChange={(model) => {
            setSelectedModelId(model?.id ?? '');
            setSelectedModelAvailable(Boolean(model?.available));
          }}
          onSubmit={() => void submitCurrent()}
        />
      }
      overlays={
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
            maxSelectable={1}
          />
          <MobileUploadModal
            open={mobileOpen}
            onReceived={addMobileAssets}
            onCancel={() => setMobileOpen(false)}
          />
        </>
      }
    >
      <ToolResultPane
        title="去除水印"
        desc="框选、圈选或涂抹水印区域，即可去除图片中的水印"
        emptyDesc="上传图片并标注水印区域后，处理结果将在此处展示"
        capability="remove_watermark"
        submitting={submitting}
        results={results}
        images={images}
        resultView="canvas"
        resultTag="手动遮罩"
        resultActions={
          result ? (
            <button type="button" className="tool-result-action" onClick={startReannotation}>
              重新标注
            </button>
          ) : null
        }
        resultCompare={
          result?.status === 'succeeded' && result.url && sourceUrl
            ? { beforeUrl: sourceUrl, beforeLabel: '参考图片', afterLabel: '去水印结果' }
            : undefined
        }
        sourcePane={(currentImages) => {
          const image = currentImages[0];
          if (!image) return <WatermarkRemoveIntro />;
          return (
            <WatermarkRemoveStage
              image={image}
              tool={tool}
              zoom={zoom}
              pan={pan}
              submitting={submitting}
              painted={painted}
              canUndo={canUndo}
              canRedo={canRedo}
              painter={painter}
              onToolChange={setTool}
              onPanChange={setPan}
              onState={handleMaskState}
              onZoomIn={zoomIn}
              onZoomOut={zoomOut}
            />
          );
        }}
        keepSourceWhileSubmitting
        onPreview={setLightboxUrl}
        onRegenerate={() => void submitCurrent()}
      />
    </SplitPanel>
  );
}
