import {
  AssetLibraryModal,
  ImageLightbox,
  MobileUploadModal,
  PRODUCT_TOOL_PAGE,
  SplitPanel,
  ToolHistoryPane,
  ToolResultPane,
  ToolTrailingContext,
  productSourcePane,
} from './components';
import { CAPABILITY, SOURCE_LABEL, TITLE } from './constants';
import { useRotateAngle } from './hooks';
import { RotateAngleLeft } from './Left';

const PAGE_CLASS = [
  'pk-workspace pk-workspace-trailing product-retouch-page rotate-angle-page',
  PRODUCT_TOOL_PAGE,
  '[&_[data-slot=section-card]:first-child]:min-h-[226px]!',
  'max-[901px]:[&_[data-slot=section-card]:first-child]:p-4!',
  'max-[901px]:[&_.source-row]:gap-6!',
  'max-[901px]:[&_[data-slot=tool-result-pane]]:h-auto!',
  'max-[901px]:[&_[data-slot=tool-result-pane]]:min-h-[360px]!',
  'max-[901px]:[&_[data-slot=tool-result-pane]]:flex-none!',
].join(' ');

/**
 * 旋转角度。
 *
 * 左栏组合上传、模式预览、角度滑杆与提交；右栏展示原图、任务结果和历史记录。
 * 提交参数仍由图内拖拽、方向键和滑杆共享的同一份角度状态生成。
 */
export function RotateAnglePage() {
  const rotate = useRotateAngle();
  const { slots, history } = rotate;

  return (
    <SplitPanel
      title={TITLE}
      className={
        history.collapsed ? `${PAGE_CLASS} pk-workspace-trailing-collapsed` : PAGE_CLASS
      }
      pane={<RotateAngleLeft controller={rotate} />}
      trailing={
        <ToolTrailingContext.Provider value={history}>
          <ToolHistoryPane
            capability={CAPABILITY}
            refreshKey={rotate.result?.url}
            emptyText="暂无旋转记录"
          />
        </ToolTrailingContext.Provider>
      }
      overlays={
        <>
          <AssetLibraryModal
            open={slots.library.open}
            loading={slots.library.loading}
            items={slots.library.items}
            error={slots.library.error}
            onRetry={slots.library.openLibrary}
            onCancel={slots.library.closeLibrary}
            onPick={slots.pickFromLibrary}
            maxSelectable={1}
          />
          <MobileUploadModal
            open={slots.mobileOpen}
            onReceived={slots.addMobileAssets}
            onCancel={() => slots.setMobileOpen(false)}
          />
          {rotate.previewUrl && (
            <ImageLightbox
              items={[{ id: rotate.previewUrl, url: rotate.previewUrl }]}
              index={0}
              onIndexChange={() => undefined}
              onClose={() => rotate.setPreviewUrl(null)}
            />
          )}
        </>
      }
    >
      <ToolResultPane
        title={TITLE}
        desc="视角平滑旋转，细节立体呈现"
        emptyDesc="上传图片并调整角度后，结果将在此处展示"
        emptyVideo="/static/mp4/07_xzjd.mp4"
        capability={CAPABILITY}
        submitting={rotate.submitting}
        results={rotate.results}
        images={slots.images}
        resultTag={rotate.resultTag}
        resultCompare={rotate.resultCompare}
        sourcePane={productSourcePane(SOURCE_LABEL)}
        onPreview={rotate.setPreviewUrl}
        onRegenerate={() => void rotate.submit()}
      />
    </SplitPanel>
  );
}
