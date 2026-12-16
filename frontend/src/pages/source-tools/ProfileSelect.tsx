import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
} from '~/ui';

export interface ProfileSelectOption {
  value: string;
  label: string;
  badge?: string;
}

/**
 * 表单内的小型下拉选择：走 `~/ui` 的 shadcn Select（Radix），
 * 弹层经 Portal 挂到 body，不会被左栏滚动容器裁掉，并自带方向键 / Home / End / 回车 / Esc 与回焦。
 */
export function ProfileSelect({
  label,
  value,
  options,
  onChange,
  className,
}: {
  label: string;
  value: string;
  options: ReadonlyArray<ProfileSelectOption>;
  onChange: (value: string) => void;
  className?: string;
}) {
  const selected = options.find((option) => option.value === value) ?? options[0];

  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label={label} className={`profile-select-trigger ${className ?? ''}`}>
        <span className="profile-select-value">
          <span>{selected?.label}</span>
          {selected?.badge && <em className="profile-select-badge">{selected.badge}</em>}
        </span>
      </SelectTrigger>
      <SelectContent
        position="popper"
        side="bottom"
        align="end"
        sideOffset={4}
        className="profile-select-menu"
      >
        <SelectGroup>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value} className="profile-select-option">
              <span className="profile-select-option-label">
                {option.label}
                {option.badge && <em className="profile-select-badge">{option.badge}</em>}
              </span>
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}
