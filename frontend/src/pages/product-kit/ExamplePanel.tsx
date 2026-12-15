import { memo } from 'react';

import { ToolExampleCard, ToolExamplePanel, ToolExampleSource } from './components';

const FEATURES = '/landing/feat';

/** 三步流程: 对应商品主图的真实使用路径与左侧配置 */
const FLOW_STEPS = [
  { title: '上传商品原图', desc: '锁定商品外形、颜色、材质与可见配件' },
  { title: '选择主图用途', desc: '按白底陈列、场景代入、卖点表达配置套图' },
  { title: '生成一套主图', desc: '每张图承担一种用途，商品主体始终保持一致' },
];

/** 素材卡里的参数行: 与左侧「生成设置 / 商品描述 / 自定义配置」对应 */
const SOURCE_FACTS = [
  { label: '商品特点', value: '棕色滴管精华液，山茶花 + 人参精华，30ml 便携装' },
  { label: '使用场景', value: '日常护肤，适合浴室、梳妆台等生活化环境' },
  { label: '主图用途', value: '白底图 1 张 / 场景图 1 张 / 卖点图 1 张' },
  { label: '生成设置', value: '平台 淘宝 · 比例 1:1 · 画质 1K' },
];

/**
 * 与输入同款的主图套图: 每张图对应左侧「自定义配置」的一种用途。
 *
 * 不取商品详情页的模块长图 —— 详情图带长文排版, 放在主图页会让访客误判
 * 本能力也产详情页。素材取自官方「商品主图示例」, 与左侧原图同一商品。
 */
const SUITE_IMAGES = [
  { file: 'main_01.png', label: '白底图 · 商品陈列', alt: '白底主图：棕色滴管精华液完整展示' },
  { file: 'main_03.png', label: '场景图 · 使用代入', alt: '场景主图：精华液置于自然生活场景' },
  { file: 'main_02.png', label: '卖点图 · 成分特点', alt: '卖点主图：山茶花与人参精华' },
];

/**
 * 商品主图页右侧「功能示例」面板。
 *
 * 首访时结果区为空, 用一组真实素材说明「商品图 + 卖点 → 整套主图」的链路。
 * 输入与输出示例均取自 public/landing, 不画示意图, 也不读取用户数据。
 */
function ExamplePanelImpl() {
  return (
    <ToolExamplePanel
      title="一件商品，配齐主图所需的三种表达"
      description="从商品原图出发，分别生成干净陈列、生活场景与卖点说明，让特点、用途和配套主图一次配齐。"
      steps={FLOW_STEPS}
      note="示例素材用于展示主图配置与用途，实际出图以模型输出为准。"
    >
      <ToolExampleCard step={1} title="商品原图 & 主图配置" tag="素材输入">
        <ToolExampleSource
          src={`${FEATURES}/main_01.png`}
          alt="示例商品图：棕色滴管精华液白底原图"
          caption="商品原图"
          facts={SOURCE_FACTS}
        />
      </ToolExampleCard>

      <ToolExampleCard step={2} title="同一商品的主图用途" tag="按用途出图">
        <div className="grid grid-cols-3 gap-[var(--space-8)] max-[640px]:grid-cols-1">
          {SUITE_IMAGES.map((image) => (
            <figure key={image.file} className="m-0 grid gap-[var(--space-4)]">
              <img
                src={`${FEATURES}/${image.file}`}
                alt={image.alt}
                loading="lazy"
                className="block aspect-square w-full rounded-[var(--radius-control)] bg-[var(--surface)] object-cover"
              />
              <figcaption className="text-center text-xs leading-[1.4] text-muted-foreground">
                {image.label}
              </figcaption>
            </figure>
          ))}
        </div>
      </ToolExampleCard>
    </ToolExamplePanel>
  );
}

export const ExamplePanel = memo(ExamplePanelImpl);
