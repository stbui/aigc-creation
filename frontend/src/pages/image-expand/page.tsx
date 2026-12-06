import {
  AssetLibraryModal,
  ExpandLayoutPreview,
  ImageLightbox,
  MobileUploadModal,
  PRODUCT_TOOL_PAGE,
  SplitPanel,
  ToolHistoryPane,
  ToolResultPane,
  ToolTrailingContext,
  type UploadSpec,
} from './components';
import { CAPABILITY } from './constants';
import { useImageExpand } from './hooks';
import { ImageExpandLeft } from './Left';

const UPLOAD_SPEC: UploadSpec = {
  title: '上传图片',
  required: true,
  max: 1,
  hint: '点击、拖拽或粘贴图片上传，最多 1 张',
};

const PAGE_CLASS = [
  'pk-workspace pk-workspace-trailing product-retouch-page smart-expand-page',
  PRODUCT_TOOL_PAGE,
].join(' ');

/**
 * 智能扩图。
 *
 * 左栏只设置占比、位置与高级参数；placement 在提交前由原图尺寸和目标画幅计算，
 * 右栏展示扩图布局预览、生成结果与历史记录。
 */
export function ImageExpandPage() {
  const expand = useImageExpand(UPLOAD_SPEC);
  const { slots, history } = expand;

  return (
    <SplitPanel
      title="智能扩图"
      className={
        history.collapsed
          ? `${PAGE_CLASS} pk-workspace-trailing-collapsed`
          : PAGE_CLASS
      }
      pane={<ImageExpandLeft controller={expand} upload={UPLOAD_SPEC} />}
      trailing={
        <ToolTrailingContext.Provider value={history}>
          <ToolHistoryPane
            capability={CAPABILITY}
            refreshKey={expand.result?.url}
            emptyText="暂无扩图记录"
          />
        </ToolTrailingContext.Provider>
      }
      overlays={
        <>
          {expand.previewUrl && (
            <ImageLightbox
              items={[{ id: expand.previewUrl, url: expand.previewUrl }]}
              index={0}
              onIndexChange={() => undefined}
              onClose={() => expand.setPreviewUrl(null)}
            />
          )}
          <AssetLibraryModal
            open={slots.library.open}
            loading={slots.library.loading}
            items={slots.library.items}
            error={slots.library.error}
            onRetry={slots.library.openLibrary}
            onCancel={slots.library.closeLibrary}
            onPick={slots.pickFromLibrary}
            maxSelectable={UPLOAD_SPEC.max}
          />
          <MobileUploadModal
            open={slots.mobileOpen}
            onReceived={slots.addMobileAssets}
            onCancel={() => slots.setMobileOpen(false)}
          />
        </>
      }
    >
      <ToolResultPane
        title="智能扩图"
        desc="智能扩展画面尺寸，快速适配不同平台展示需求"
        emptyDesc="上传图片后，扩展构图的结果将在此处展示"
        emptyVideo="/static/mp4/06_znkt.mp4"
        capability={CAPABILITY}
        submitting={expand.submitting}
        results={expand.results}
        images={slots.images}
        resultView="product-card"
        resultTag={expand.resultTag}
        sourcePane={(images) => {
          const sourceImage = images[0];
          if (!sourceImage) return null;
          return (
            <div className="relative flex size-full min-h-0 flex-col items-center justify-center">
              <ExpandLayoutPreview
                sourceUrl={sourceImage.url}
                ratio={expand.previewRatio}
                occupy={expand.effectiveOccupy}
                position={expand.position}
              />
            </div>
          );
        }}
        onPreview={expand.setPreviewUrl}
        onRegenerate={() => void expand.submit()}
      />
    </SplitPanel>
  );
}
