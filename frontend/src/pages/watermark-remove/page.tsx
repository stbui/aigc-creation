import { Plus } from 'lucide-react';

import { AssetLibraryModal } from '../../components/AssetLibraryModal';
import { ImageLightbox } from '../../components/ImageLightbox';
import { MobileUploadModal } from '../../components/MobileUploadModal';
import { SplitPanel } from '../../components/SplitPanel';
import { ToolResultPane } from '../../components/ToolResultPane';
import {
  CANVAS_TOOL_DROPZONE,
  type UploadSpec,
} from './components';
import { useWatermarkRemove } from './hooks';
import { LeftInputPane } from './LeftInputPane';
import { HistoryPane } from './HistoryPane';
import { Intro } from './Intro';
import { Stage } from './Stage';

/**
 * 去除水印 —— 对齐线上实拍 watermark-remove 的上传态交互。
 *
 * 仅有抓手 / 对比（未出结果时禁用）/ 框选；默认框选。
 * 可见标注是 DOM（.mask-layer > .mask-mark），提交时才生成透明遮罩 PNG。
 *
 * 板块拆分见 `docs/design/standards/frontend-module-conventions.md`：画布舞台 `Stage`
 * （工具栏 `Toolbar` / 底部操作条 `CanvasFooter`）、水印标记面板 `AnnotationPanel`
 * （逐条 `AnnotationRow`）、上传预览 `UploadPreview` 与空态 `Intro`；
 * 遮罩会话、键盘操作与提交链路由 `useWatermarkRemove` 持有，本文件只做页面编排。
 */

const UPLOAD_SPEC: UploadSpec = {
  title: '上传图片',
  required: true,
  max: 1,
  hint: '点击、拖拽或粘贴图片上传，最多 1 张',
  promptIcon: <Plus size={22} />,
  dropzoneClassName: CANVAS_TOOL_DROPZONE,
};

export function WatermarkRemovePage() {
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
    painter,
    tool,
    setTool,
    zoom,
    pan,
    setPan,
    painted,
    canUndo,
    canRedo,
    regions,
    sourceImage,
    sourceUrl,
    lightboxUrl,
    setLightboxUrl,
    lightboxItems,
    lightboxIndex,
    ratio,
    resolution,
    settingsOpen,
    setSettingsOpen,
    onModelQuoteChange,
    onQuoteFingerprintChange,
    onModelChange,
    handleMaskState,
    removeRegion,
    zoomIn,
    zoomOut,
    blocked,
    unavailableReason,
    submitting,
    result,
    results,
    canSubmit,
    creditLabel,
    submitCurrent,
    startReannotation,
  } = useWatermarkRemove(UPLOAD_SPEC);

  return (
    <SplitPanel
      title="去除水印"
      className="min-[901px]:max-[1200px]:grid-cols-[var(--split-pane-width)_minmax(0,1fr)]!"
      trailing={<HistoryPane refreshKey={result?.url} reuseTask={reuseHistoryTask} />}
      pane={
        <LeftInputPane
          upload={UPLOAD_SPEC}
          images={images}
          uploading={uploading}
          allowedAccept={allowedAccept}
          sourceImage={sourceImage}
          regions={regions}
          onRemoveRegion={removeRegion}
          onFiles={(files) => void uploadFiles(files)}
          onOpenLibrary={library.openLibrary}
          onOpenMobile={() => setMobileOpen(true)}
          onRemove={removeImage}
          onPreview={(image) => setLightboxUrl(image.url)}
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
          onModelQuoteChange={onModelQuoteChange}
          onQuoteFingerprintChange={onQuoteFingerprintChange}
          onModelChange={onModelChange}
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
            <button type="button" onClick={startReannotation}>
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
          if (!image) return <Intro />;
          return (
            <Stage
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
