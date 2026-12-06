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
import { useImageTranslate } from './hooks';
import { ImageTranslateLeft } from './Left';

const UPLOAD_SPEC: UploadSpec = {
  title: '上传图片',
  required: true,
  max: 1,
  hint: '点击、拖拽或粘贴图片上传，最多 1 张',
};

const pageClass = (historyCollapsed: boolean) =>
  [
    PRODUCT_TOOL_PAGE,
    'max-[1200px]:[&_[data-slot=tool-history-pane]]:hidden!',
    historyCollapsed &&
      'pk-workspace-trailing-collapsed min-[901px]:max-[1366px]:[&.pk-workspace-trailing-collapsed]:grid-cols-[216px_minmax(0,1fr)]!',
  ]
    .filter(Boolean)
    .join(' ');

/** 图片翻译：左栏填写语言与保护策略，右栏展示原图、翻译结果和历史记录。 */
export function ImageTranslatePage() {
  const translate = useImageTranslate(UPLOAD_SPEC);
  const { slots, history } = translate;

  return (
    <SplitPanel
      title="图片翻译"
      className={pageClass(history.collapsed)}
      pane={<ImageTranslateLeft controller={translate} upload={UPLOAD_SPEC} />}
      trailing={
        <ToolTrailingContext.Provider value={history}>
          <ToolHistoryPane
            capability={CAPABILITY}
            refreshKey={translate.result?.url}
            emptyText="暂无翻译记录"
          />
        </ToolTrailingContext.Provider>
      }
      overlays={
        <>
          {translate.preview && (
            <ImageLightbox
              items={[translate.preview]}
              index={0}
              onIndexChange={() => undefined}
              onClose={() => translate.setPreviewUrl(null)}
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
        title="图片翻译"
        desc="智能翻译图片文字，保留原版式快速本地化"
        emptyDesc="上传图片后，翻译结果将在此处展示"
        emptyVideo="/static/mp4/05_tpfy.mp4"
        capability={CAPABILITY}
        submitting={translate.submitting}
        results={translate.results}
        images={slots.images}
        sourcePane={productSourcePane(SOURCE_LABEL)}
        resultTag={translate.resultTag}
        resultCompare={translate.resultCompare}
        onPreview={translate.setPreviewUrl}
        onRegenerate={() => void translate.submit()}
      />
    </SplitPanel>
  );
}
