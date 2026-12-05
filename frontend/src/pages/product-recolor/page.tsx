import { InputPane } from './InputPane';
import { Overlays } from './Overlays';
import { PRODUCT_TOOL_PAGE, SplitPanel, ToolHistoryPane, ToolResultPane, ToolTrailingContext, productSourcePane } from './components';
import { CAPABILITY, SOURCE_LABEL, TITLE } from './constants';
import { useRecolor } from './hooks';

const PAGE_CLASS = [
  'pk-workspace pk-workspace-trailing product-retouch-page',
  PRODUCT_TOOL_PAGE,
  'max-[900px]:[&&_[data-slot=tool-result-pane]]:min-h-[360px]!',
].join(' ');

export function ProductRecolorPage() {
  const { input, output, slots, history, result, previewUrl, setPreviewUrl } = useRecolor();

  return (
    <SplitPanel
      title={TITLE}
      className={history.collapsed ? `${PAGE_CLASS} pk-workspace-trailing-collapsed` : PAGE_CLASS}
      pane={<InputPane input={input} slots={slots} onPreview={setPreviewUrl} />}
      trailing={
        <ToolTrailingContext.Provider value={history}>
          <ToolHistoryPane capability={CAPABILITY} refreshKey={result?.url} emptyText="暂无换色记录" />
        </ToolTrailingContext.Provider>
      }
      overlays={<Overlays slots={slots} previewUrl={previewUrl} onClosePreview={() => setPreviewUrl(null)} />}
    >
      <ToolResultPane
        {...output}
        title={TITLE}
        desc="一键生成商品多色效果，快速制作全SKU展示图"
        emptyDesc="上传图片并选择商品颜色后，结果将在此处展示"
        emptyVideo="/static/mp4/07_sphs.mp4"
        capability={CAPABILITY}
        resultView="product-card"
        resultBadge="换色后"
        sourcePane={productSourcePane(SOURCE_LABEL)}
      />
    </SplitPanel>
  );
}
