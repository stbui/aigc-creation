import { VARIANT_COUNTS } from './constants';
import {
  FieldLegend,
  FieldSet,
  SectionCard,
  ToggleGroup,
  ToggleGroupItem,
} from './components';

/**
 * 输出参数卡 —— 当前只有「变体张数」一项。
 *
 * 张数直接进任务参数 `variantCount`；价格随张数变化，故按选项表渲染，
 * 选中态由页面持有的值决定。
 *
 * 2026-11-21 手写 `role="radiogroup"` + `selected` 类改为 shadcn
 * `FieldSet` + `FieldLegend` + `ToggleGroup`（`type="single"` 输出 radiogroup /
 * radio / aria-checked，方向键组内移动，分组由 fieldset 承载）。
 */
export function MultiFusionParameterCard({
  variantCount,
  onVariantCountChange,
}: {
  variantCount: string;
  onVariantCountChange: (value: string) => void;
}) {
  return (
    <SectionCard title="输出参数">
      <FieldSet className="gap-2">
        <FieldLegend variant="label" className="mb-0 text-xs font-bold text-[color:var(--wb-text)]">
          变体张数
        </FieldLegend>
        <ToggleGroup
          type="single"
          value={variantCount}
          onValueChange={(next) => next && onVariantCountChange(next)}
          aria-label="变体张数"
          variant="outline"
          size="sm"
          spacing={1.75}
          className="grid w-full grid-cols-4"
        >
          {VARIANT_COUNTS.map((value) => (
            <ToggleGroupItem
              key={value}
              value={value}
              className="h-8.5 min-w-0 rounded-md border-[var(--border)] bg-[var(--card-bg)] text-xs font-medium text-[color:var(--text-desc)] data-[state=on]:border-transparent data-[state=on]:bg-[var(--brand-bg)] data-[state=on]:text-[color:var(--brand)]"
            >
              {value} 张
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </FieldSet>
    </SectionCard>
  );
}
