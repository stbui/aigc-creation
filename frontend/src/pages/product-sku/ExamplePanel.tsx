import { memo } from 'react';

import { ToolExampleCard, ToolExamplePanel, ToolExampleSource } from './components';

const CASE = '/workbench';

const FLOW_STEPS = [
  { title: '上传同款模板图', desc: '选一张构图稳定、商品主体完整的成品图作为 SKU 模板' },
  { title: '框选需要变化的区域', desc: '框出颜色、容量、包装等会随 SKU 改变的局部，最多 3 个区域' },
  { title: '填写 SKU 名称与变化内容', desc: '例如“樱粉色 / 雾紫色”，每个 SKU 独立生成一张统一版式图片' },
];

const SOURCE_FACTS = [
  { label: '模板图', value: '手机壳正面悬浮图，角度、光线和背景保持不变' },
  { label: '框选区域', value: '商品主体及颜色区域；不改变构图、镜头和商品比例' },
  { label: 'SKU 清单', value: '樱粉色、雾紫色等同款不同颜色规格' },
];

const VARIANTS = [
  { position: 'left', alt: 'SKU 模板示例：樱粉色手机壳', label: '模板图 · 樱粉色' },
  { position: 'right', alt: 'SKU 结果示例：雾紫色手机壳', label: 'SKU 2 · 雾紫色' },
] as const;

function VariantPair() {
  return (
    <div className="grid grid-cols-2 gap-[var(--space-8)] max-[640px]:grid-cols-1">
      {VARIANTS.map((variant) => (
        <figure key={variant.position} className="m-0 min-w-0">
          <div
            role="img"
            aria-label={variant.alt}
            className="aspect-square rounded-[var(--radius-control)] bg-cover bg-no-repeat"
            style={{
              backgroundImage: `url(${CASE}/sphs.webp)`,
              backgroundSize: '200% 100%',
              backgroundPosition: variant.position === 'left' ? 'left center' : 'right center',
            }}
          />
          <figcaption className="mt-1.5 text-center text-xs leading-5 text-muted-foreground">
            {variant.label}
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

/**
 * SKU 页的功能示例：用同款商品的颜色变体讲清「模板图 + 框选区域 + SKU 清单」的关系。
 * 示例只用于说明能力，不会写入用户草稿、素材库或真实生成请求。
 */
function ExamplePanelBase() {
  return (
    <ToolExamplePanel
      title="同一套构图，批量生成不同 SKU"
      description="适合颜色、容量、包装、口味等同款变体。只替换框选区域，商品角度、背景和版式保持统一。"
      steps={FLOW_STEPS}
      note="示例素材仅用于说明 SKU 模板与变体的关系，实际结果以你上传的模板图和填写的 SKU 内容为准。"
    >
      <ToolExampleCard step={1} title="模板图与 SKU 清单" tag="输入规则">
        <ToolExampleSource
          src={`${CASE}/sphs.webp`}
          alt="SKU 模板与变体示例：樱粉色手机壳变为雾紫色"
          caption="模板图 → SKU 变体"
          facts={SOURCE_FACTS}
        />
      </ToolExampleCard>

      <ToolExampleCard step={2} title="同模板不同 SKU" tag="变体结果">
        <VariantPair />
      </ToolExampleCard>
    </ToolExamplePanel>
  );
}

export const ProductSkuExamplePanel = memo(ExamplePanelBase);
