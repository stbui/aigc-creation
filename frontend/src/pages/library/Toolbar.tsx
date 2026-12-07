import { RefreshCw, Smartphone, Upload } from 'lucide-react';

import {
  Button,
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectGroup,
  SelectItem,
} from './components';
import {
  ASSET_DATE_OPTIONS,
  ASSET_KIND_OPTIONS,
  type AssetDatePreset,
  type AssetKind,
} from './constants';
import { STATE_SPINNER_SMALL_ALL } from '../../components/stateViewsClasses';

/**
 * 素材库页头与筛选工具条。
 *
 * 来源 / 日期 / 创作工具三个筛选器 + 刷新 / 手机上传 / 上传素材三个动作。
 * 日期与作品页同档位（全部 / 今天 / 昨天 / 近 7 天 / 自定义），下推到后端
 * `from` / `to`；自定义态额外给出两个日期输入框。
 * 访客只看到标题，动作区整体隐藏（登录入口由空态卡承担）。
 */

export interface LibraryCapabilityOption {
  id: string;
  name: string;
}

export interface LibraryToolbarProps {
  loggedIn: boolean;
  assetKind: AssetKind;
  capability: string;
  datePreset: AssetDatePreset;
  dateRange: [string, string];
  capabilityOptions: LibraryCapabilityOption[];
  uploading: boolean;
  onAssetKindChange: (assetKind: AssetKind) => void;
  onCapabilityChange: (capability: string) => void;
  onDatePresetChange: (preset: AssetDatePreset) => void;
  onDateRangeChange: (range: [string, string]) => void;
  onRefresh: () => void;
  onMobileUpload: () => void;
  onUpload: () => void;
}

const DATE_INPUT_CLASS =
  'h-8 min-w-0 rounded-lg border border-border bg-card px-2 text-xs text-foreground outline-none focus:border-brand focus:ring-1 focus:ring-brand';

export function LibraryToolbar({
  loggedIn,
  assetKind,
  capability,
  datePreset,
  dateRange,
  capabilityOptions,
  uploading,
  onAssetKindChange,
  onCapabilityChange,
  onDatePresetChange,
  onDateRangeChange,
  onRefresh,
  onMobileUpload,
  onUpload,
}: LibraryToolbarProps) {
  return (
    <header className="mb-[22px] flex items-end justify-between gap-6 max-[640px]:mb-[17px] max-[640px]:flex-col max-[640px]:items-stretch max-[640px]:gap-3">
      <div>
        <h1 className="m-0 text-[28px] leading-10 font-bold text-foreground max-[640px]:text-2xl max-[640px]:leading-[34px]">
          素材库
        </h1>
      </div>
      {loggedIn && (
        <div className="flex flex-wrap items-center gap-2.5">
          <Select
            value={assetKind}
            onValueChange={(next) => onAssetKindChange(next as AssetKind)}
          >
            <SelectTrigger
              aria-label={'来源筛选'}
              className="gap-1.5 px-[11px] text-muted-foreground hover:border-brand hover:bg-brand-bg hover:text-brand-hover"
            >
              <SelectValue placeholder={'请选择'} />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {ASSET_KIND_OPTIONS.map((option) => (
                  <SelectItem key={String(option.value)} value={String(option.value)}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          <Select
            value={capability}
            onValueChange={(next) => onCapabilityChange(String(next))}
          >
            <SelectTrigger
              aria-label={'创作工具筛选'}
            >
              <SelectValue placeholder={'请选择'} />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {[
                  { value: 'all', label: '全部创作工具' },
                  ...capabilityOptions.map((item) => ({ value: item.id, label: item.name })),
                ].map((option) => (
                  <SelectItem key={String(option.value)} value={String(option.value)}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          <Select
            value={datePreset === 'custom' ? 'custom' : datePreset}
            onValueChange={(next) => onDatePresetChange(next as AssetDatePreset)}
          >
            <SelectTrigger aria-label="日期筛选">
              <SelectValue placeholder={'请选择'} />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {ASSET_DATE_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
                <SelectItem value="custom">自定义</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
          {datePreset === 'custom' && (
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <input
                type="date"
                aria-label="开始日期"
                className={DATE_INPUT_CLASS}
                value={dateRange[0]}
                onChange={(event) => onDateRangeChange([event.target.value, dateRange[1]])}
              />
              <span>至</span>
              <input
                type="date"
                aria-label="结束日期"
                className={DATE_INPUT_CLASS}
                value={dateRange[1]}
                onChange={(event) => onDateRangeChange([dateRange[0], event.target.value])}
              />
            </div>
          )}
          <Button onClick={onRefresh}>
            {<RefreshCw className="size-3.5" />}
            刷新
          </Button>
          <Button onClick={onMobileUpload}>
            {<Smartphone className="size-3.5" />}
            手机上传
          </Button>
          <Button disabled={uploading} variant="default" onClick={onUpload}>
            {uploading && <span className={STATE_SPINNER_SMALL_ALL} aria-hidden />}
            上传素材
          </Button>
        </div>
      )}
    </header>
  );
}
