import { Check } from 'lucide-react';

import { WorksFilterMenu } from './WorksFilterMenu';
import {
  WS_BUSINESS_ALL,
  WS_BUSINESS_ALL_SELECTED,
  WS_BUSINESS_POPOVER,
  WS_CHECKBOX,
  WS_CHECKBOX_ON,
  WS_OPTION_CHIP,
  WS_OPTION_CHIPS,
  WS_OPTION_CHIP_SELECTED,
  WS_OPTION_GROUP,
  WS_OPTION_GROUP_TITLE,
} from './worksClasses';
import type { WorksCapabilityGroup } from './useWorksFilters';

/** 业务类型筛选：按能力分组多选，选中后立即生效 */
export interface WorksCapabilityFilterProps {
  open: boolean;
  selected: string[];
  groups: WorksCapabilityGroup[];
  onToggleOpen: () => void;
  onClear: () => void;
  onToggle: (capabilityId: string) => void;
}

export function WorksCapabilityFilter({
  open,
  selected,
  groups,
  onToggleOpen,
  onClear,
  onToggle,
}: WorksCapabilityFilterProps) {
  const allSelected = selected.length === 0;
  return (
    <WorksFilterMenu
      label="业务类型"
      active={selected.length > 0}
      open={open}
      onToggle={onToggleOpen}
      title="业务类型"
      hint="可多选 · 选择后立即生效"
      popoverClassName={WS_BUSINESS_POPOVER}
      popoverTestId="works-business-popover"
      badge={selected.length}
    >
      <button
        type="button"
        className={`${WS_BUSINESS_ALL}${allSelected ? ` ${WS_BUSINESS_ALL_SELECTED}` : ''}`}
        onClick={onClear}
      >
        <span className={`${WS_CHECKBOX}${allSelected ? ` ${WS_CHECKBOX_ON}` : ''}`}>
          {allSelected && <Check size={11} />}
        </span>
        全部
      </button>
      {groups.map((group) => (
        <div key={group.name} className={WS_OPTION_GROUP}>
          <span className={WS_OPTION_GROUP_TITLE}>{group.name}</span>
          <div className={WS_OPTION_CHIPS}>
            {group.items.map((item) => (
              <button
                key={item.id}
                type="button"
                className={
                  selected.includes(item.id) ? WS_OPTION_CHIP_SELECTED : WS_OPTION_CHIP
                }
                onClick={() => onToggle(item.id)}
              >
                {item.name}
              </button>
            ))}
          </div>
        </div>
      ))}
    </WorksFilterMenu>
  );
}
