import { Plus } from 'lucide-react';

import { AssetLibraryModal } from '../../components/AssetLibraryModal';
import { ImageLightbox } from '../../components/ImageLightbox';
import { MobileUploadModal } from '../../components/MobileUploadModal';
import { SplitPanel } from '../../components/SplitPanel';
import {
  CANVAS_TOOL_DROPZONE,
  ToolResultPane,
  type UploadSpec,
} from './components';
import { useWatermarkRemove } from './hooks';
import { LeftInputPane } from './LeftInputPane';
import { Intro } from './Intro';
import { Stage } from './Stage';
import { WatermarkRemoveWorkspaceTabs } from './WorkspaceTabs';

/**
 * 去除水印 —— 对齐线上实拍 watermark-remove 的上传态交互。
 *
 * 仅有抓手 / 对比（未出结果时禁用）/ 框选；默认框选。
 * 可见标注是 DOM（.mask-layer > .mask-mark），提交时才生成透明遮罩 PNG。
 *
 * 板块拆分见 `docs/design/standards/frontend-module-conventions.md`：画布舞台 `Stage`
 * （工具栏 `Toolbar` / 底部操作条 `CanvasFooter`）、水印标记面板 `AnnotationPanel`
 * （逐条 `AnnotationRow`）、上传预览 `UploadPreview` 与空态 `Intro`；
 * 遮罩、报价、上传与任务分别由单一职责 hook 维护，本文件只做页面编排。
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
  const { mask, upload, pricing, task, lightbox, history } = useWatermarkRemove(UPLOAD_SPEC);

  return (
    <SplitPanel
      title="去除水印"
      className="min-[901px]:max-[1200px]:grid-cols-[var(--split-pane-width)_minmax(0,1fr)]!"
      pane={
        <LeftInputPane
          upload={UPLOAD_SPEC}
          images={upload.images}
          uploading={upload.uploading}
          allowedAccept={upload.allowedAccept}
          sourceImage={upload.sourceImage}
          regions={mask.regions}
          onRemoveRegion={mask.onRemoveRegion}
          onFiles={(files) => void upload.uploadFiles(files)}
          onOpenLibrary={upload.library.openLibrary}
          onOpenMobile={() => upload.setMobileOpen(true)}
          onRemove={upload.removeImage}
          onPreview={(image) => lightbox.setUrl(image.url)}
          blocked={task.blocked}
          unavailableReason={task.unavailableReason}
          submitting={task.submitting}
          canSubmit={task.canSubmit}
          submitLabel="开始去除"
          creditLabel={pricing.creditLabel}
          capability="remove_watermark"
          requiredInputs={['mask']}
          settings={{}}
          settingsOpen={pricing.settingsOpen}
          onToggleSettings={pricing.toggleSettings}
          ratio={pricing.ratio}
          onRatioChange={pricing.setRatio}
          resolution={pricing.resolution}
          onResolutionChange={pricing.setResolution}
          quoteOptions={pricing.quoteOptions}
          onModelQuoteChange={pricing.onModelQuoteChange}
          onQuoteFingerprintChange={pricing.onQuoteFingerprintChange}
          onModelChange={pricing.onModelChange}
          onSubmit={() => void task.submitCurrent()}
        />
      }
      overlays={
        <>
          {lightbox.index >= 0 && (
            <ImageLightbox
              items={lightbox.items}
              index={lightbox.index}
              onIndexChange={(index) => lightbox.setUrl(lightbox.items[index]?.url ?? null)}
              onClose={() => lightbox.setUrl(null)}
            />
          )}
          <AssetLibraryModal
            open={upload.library.open}
            loading={upload.library.loading}
            items={upload.library.items}
            error={upload.library.error}
            onRetry={upload.library.openLibrary}
            onCancel={upload.library.closeLibrary}
            onPick={upload.pickFromLibrary}
            maxSelectable={1}
          />
          <MobileUploadModal
            open={upload.mobileOpen}
            onReceived={upload.addMobileAssets}
            onCancel={() => upload.setMobileOpen(false)}
          />
        </>
      }
    >
      <WatermarkRemoveWorkspaceTabs
        history={history}
        reuseTask={upload.reuseHistoryTask}
        canvas={
          <ToolResultPane
            title="去除水印"
            desc="框选、圈选或涂抹水印区域，即可去除图片中的水印"
            emptyDesc="上传图片并标注水印区域后，处理结果将在此处展示"
            capability="remove_watermark"
            submitting={task.submitting}
            results={task.results}
            images={upload.images}
            resultView="canvas"
            resultTag="手动遮罩"
            resultActions={
              task.result ? (
                <button type="button" onClick={task.startReannotation}>
                  重新标注
                </button>
              ) : null
            }
            resultCompare={
              task.result?.status === 'succeeded' && task.result.url && task.sourceUrl
                ? {
                    beforeUrl: task.sourceUrl,
                    beforeLabel: '参考图片',
                    afterLabel: '去水印结果',
                  }
                : undefined
            }
            sourcePane={(currentImages) => {
              const image = currentImages[0];
              if (!image) return <Intro />;
              return (
                <Stage
                  image={image}
                  tool={mask.tool}
                  zoom={mask.zoom}
                  pan={mask.pan}
                  submitting={task.submitting}
                  painted={mask.painted}
                  canUndo={mask.canUndo}
                  canRedo={mask.canRedo}
                  painter={mask.painter}
                  onToolChange={mask.setTool}
                  onPanChange={mask.setPan}
                  onState={mask.onState}
                  onZoomIn={mask.onZoomIn}
                  onZoomOut={mask.onZoomOut}
                />
              );
            }}
            keepSourceWhileSubmitting
            onPreview={lightbox.setUrl}
            onRegenerate={() => void task.submitCurrent()}
          />
        }
      />
    </SplitPanel>
  );
}
