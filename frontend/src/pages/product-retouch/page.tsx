import { Plus } from 'lucide-react';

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
  type UploadSpec,
} from './components';
import { CAPABILITY, SOURCE_LABEL } from './constants';
import { useProductRetouch } from './hooks';
import { ProductRetouchLeft } from './Left';

const UPLOAD_SPEC: UploadSpec = {
  title: '上传图片',
  required: true,
  max: 1,
  hint: '点击、拖拽或粘贴图片上传，最多 1 张',
  promptIcon: <Plus size={22} />,
};

const PAGE_CLASS = [
  'pk-workspace pk-workspace-trailing product-retouch-page',
  PRODUCT_TOOL_PAGE,
].join(' ');

/**
 * 产品精修。
 *
 * 左栏提供上传、精修模式、补充要求和提交；右栏展示原图、任务结果与历史记录。
 * `enhance` 只走真实图像模型，提交参数由 `retouchPayload` 统一生成。
 */
export function ProductRetouchPage() {
  const retouch = useProductRetouch(UPLOAD_SPEC);
  const { slots, history } = retouch;

  return (
    <SplitPanel
      title="产品精修"
      className={
        history.collapsed ? `${PAGE_CLASS} pk-workspace-trailing-collapsed` : PAGE_CLASS
      }
      pane={<ProductRetouchLeft controller={retouch} upload={UPLOAD_SPEC} />}
      trailing={
        <ToolTrailingContext.Provider value={history}>
          <ToolHistoryPane
            capability={CAPABILITY}
            refreshKey={retouch.result?.url}
            emptyText="暂无精修记录"
          />
        </ToolTrailingContext.Provider>
      }
      overlays={
        <>
          {retouch.previewUrl && (
            <ImageLightbox
              items={[{ id: retouch.previewUrl, url: retouch.previewUrl }]}
              index={0}
              onIndexChange={() => undefined}
              onClose={() => retouch.setPreviewUrl(null)}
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
        title="产品精修"
        desc="商品图去瑕疵，提高清晰度"
        emptyDesc="上传图片并选择精修模式后，结果将在此处展示"
        emptyVideo="/static/mp4/04_cpjx.mp4"
        capability={CAPABILITY}
        submitting={retouch.submitting}
        results={retouch.results}
        images={slots.images}
        resultTag={retouch.resultTag}
        resultCompare={retouch.resultCompare}
        sourcePane={productSourcePane(SOURCE_LABEL)}
        onPreview={retouch.setPreviewUrl}
        onRegenerate={() => void retouch.submit()}
      />
    </SplitPanel>
  );
}
