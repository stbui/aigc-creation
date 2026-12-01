import { memo } from 'react';
import { Checkbox, SectionCard } from '../../ui';
import { MAX_SECTIONS, SECTION_MODULES } from './constants';

/**
 * 商品详情图「包含模块」卡片 —— 16 项多选。
 *
 * 选项清单、顺序、默认勾选与上限都在 `./constants` (页面与任务参数的共同事实源);
 * 本组件只负责渲染与把勾选回调交给调用方。
 */

interface SectionPickerProps {
  /** 已选模块 key, 顺序无意义 */
  selected: string[];
  /** 勾选 / 取消勾选; 上限判定与顺序归一化由调用方负责 (它持有状态) */
  onToggle: (value: string) => void;
}

/**
 * 模块多选卡片。
 *
 * `memo` 是必要的: 左栏的输入框每次按键都会重渲染整个页面, 而 16 个选项的
 * 选中态只随 `selected` 变化 —— 商品名称敲一个字不该连带重算整张选项表。
 */
function SectionPickerBase({ selected, onToggle }: SectionPickerProps) {
  const atLimit = selected.length >= MAX_SECTIONS;
  return (
    <SectionCard
      title="包含模块（多选）"
      extra={
        <span className="text-[color:var(--danger-ref)]">
          已选 {selected.length}/{MAX_SECTIONS}
        </span>
      }
    >
      <div className="grid grid-cols-2 gap-4">
        {SECTION_MODULES.map((m) => {
          const checked = selected.includes(m.value);
          // 已选满时未选项置灰并给 hover 说明, 已选项仍可取消
          const locked = atLimit && !checked;
          return (
            <label
              key={m.value}
              className="flex min-h-[66px] cursor-pointer items-start gap-[var(--space-8)] rounded-[var(--radius-control)] bg-[var(--surface)] py-[var(--space-8)] pl-[var(--space-16)] pr-[var(--space-8)] hover:bg-[var(--border)]"
              title={locked ? `最多选择 ${MAX_SECTIONS} 个模块` : undefined}
            >
              <Checkbox
                className="mt-[var(--space-4)] h-[14px]! w-[14px]! shrink-0 cursor-pointer align-middle accent-[var(--brand)] [&_svg]:h-3 [&_svg]:w-3"
                checked={checked}
                disabled={locked}
                aria-label={m.label}
                onCheckedChange={() => onToggle(m.value)}
              />
              <span className="flex min-w-0 flex-col">
                <strong className="text-sm font-normal leading-[22px] text-[color:var(--wb-text)]">{m.label}</strong>
                <small className="text-xs leading-5 text-[color:var(--text-desc)]">{m.desc}</small>
              </span>
            </label>
          );
        })}
      </div>
    </SectionCard>
  );
}

export const SectionPicker = memo(SectionPickerBase);
