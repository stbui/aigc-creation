import {
  Clock,
  Crown,
  Gauge,
  Gem,
  Gift,
  Search,
  Sparkles,
  Unlock,
  Zap,
} from 'lucide-react';

import { Input, cn } from './components';
import {
  MODEL_LIST,
  MODEL_TIERS,
  TIER_ORDER,
  type ModelListItem,
  type TierKey,
} from './constants';

interface ModelPanelProps {
  tierKey: TierKey;
  onTierSelect: (key: TierKey) => void;
  search: string;
  onSearch: (value: string) => void;
  onSelectModel: (item: ModelListItem) => void;
  onClose: () => void;
  selectedModelName: string | null;
}

const TIER_ICONS: Record<TierKey, typeof Zap> = {
  fast: Zap,
  balanced: Gauge,
  extreme: Gem,
};

const BENEFITS = [
  { label: '会员专享积分', icon: Crown },
  { label: '最高省 90%', icon: Sparkles },
  { label: '优先队列', icon: Clock },
  { label: '解锁高清模型', icon: Unlock },
] as const;

/**
 * 展开的模型选择面板（参考页模型卡下拉）。
 * 会员头 + 4 权益胶囊 + 绿色折扣条 + 搜索框 + 档位列表 + 模型卡片列表。
 */
export function ModelPanel({
  tierKey,
  onTierSelect,
  search,
  onSearch,
  onSelectModel,
  onClose,
  selectedModelName,
}: ModelPanelProps) {
  const keyword = search.trim().toLowerCase();
  const models = keyword
    ? MODEL_LIST.filter((model) =>
        `${model.name} ${model.speed ?? ''} ${(model.badges ?? []).join(' ')} ${model.resolutions}`
          .toLowerCase()
          .includes(keyword),
      )
    : MODEL_LIST;

  return (
    <>
      <div
        className="fixed inset-0 z-30 cursor-default"
        aria-hidden
        onClick={onClose}
      />
      <div
        className="absolute top-full right-0 left-0 z-40 mt-2 max-h-[520px] overflow-y-auto rounded-[16px] border border-[var(--border-soft)] bg-[var(--card-bg)] p-4 shadow-[var(--shadow-3)]"
        role="listbox"
        aria-label="模型选择"
      >
        <div className="flex items-center justify-between gap-2">
          <strong className="flex items-center gap-1.5 text-[13px] leading-5 font-bold text-[color:var(--wb-text)]">
            <Sparkles size={14} className="text-[color:var(--brand)]" aria-hidden />
            开通会员，生成更划算
          </strong>
          <span className="text-[11px] leading-4 text-[color:var(--text-desc)]">
            会员使用模型可享专属积分价
          </span>
        </div>

        <div className="mt-2.5 grid grid-cols-4 gap-1.5">
          {BENEFITS.map(({ label, icon: Icon }) => (
            <span
              key={label}
              className="inline-flex h-7 items-center justify-center gap-1 rounded-[8px] bg-[var(--surface)] px-1 text-[11px] leading-4 whitespace-nowrap text-[color:var(--text-body)]"
            >
              <Icon size={11} aria-hidden />
              {label}
            </span>
          ))}
        </div>

        <div className="mt-2.5 flex h-8 items-center gap-1.5 rounded-[9px] bg-[var(--warn-bg)] px-2.5 text-[11px] leading-4 font-medium text-[color:var(--warn-text)]">
          <Gift size={13} aria-hidden />
          开通会员享受低峰折扣折上折
        </div>

        <div className="mt-2.5 flex items-center gap-2 rounded-[10px] border border-[var(--border-soft)] bg-[var(--card-bg)] px-2.5">
          <Search size={14} className="shrink-0 text-[color:var(--text-muted)]" aria-hidden />
          <Input
            value={search}
            onChange={(event) => onSearch(event.target.value)}
            placeholder="搜索模型..."
            aria-label="搜索模型"
            className="h-9 border-0 bg-transparent px-0 text-xs shadow-none focus-visible:ring-0"
          />
        </div>

        <div className="mt-3 grid gap-0.5" role="radiogroup" aria-label="模型档位">
          {TIER_ORDER.map((key) => {
            const tier = MODEL_TIERS[key];
            const active = key === tierKey;
            const Icon = TIER_ICONS[key];
            return (
              <button
                key={key}
                type="button"
                role="radio"
                aria-checked={active}
                className={cn(
                  'flex h-9 w-full cursor-pointer items-center justify-between gap-2 rounded-[8px] border-0 bg-transparent px-1 text-left text-[13px] transition-colors hover:bg-[var(--surface)]',
                  active
                    ? 'font-semibold text-[color:var(--wb-text)]'
                    : 'font-medium text-[color:var(--text-desc)]',
                )}
                onClick={() => onTierSelect(key)}
              >
                <span className="inline-flex items-center gap-2">
                  <Icon size={15} aria-hidden />
                  {tier.label}
                </span>
                <span className="text-xs font-normal text-[color:var(--text-desc)] tabular-nums">
                  {tier.listPrice} 积分
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-1.5 grid gap-1.5" role="listbox" aria-label="模型列表">
          {models.map((model) => {
            const selected = selectedModelName === model.name;
            return (
              <button
                key={model.name}
                type="button"
                className={cn(
                  'flex w-full cursor-pointer items-center gap-2 rounded-[10px] border px-2.5 py-2 text-left transition-colors',
                  selected
                    ? 'border-[var(--brand)] bg-[var(--brand-bg)]'
                    : 'border-transparent bg-[var(--surface-soft)] hover:bg-[var(--surface)]',
                )}
                onClick={() => onSelectModel(model)}
              >
                <span
                  className="grid size-7 shrink-0 place-items-center rounded-full bg-[linear-gradient(135deg,var(--brand),var(--brand-light)_55%,var(--accent-amber))] text-[color:var(--on-brand)]"
                  aria-hidden
                >
                  <Sparkles size={13} />
                </span>
                <span className="grid min-w-0 flex-1 gap-0.5">
                  <span className="flex min-w-0 items-center gap-1.5">
                    <strong className="truncate text-xs leading-4 font-semibold text-[color:var(--wb-text)]">
                      {model.name}
                    </strong>
                    {(model.badges ?? []).map((badge) => (
                      <span
                        key={badge}
                        className="shrink-0 rounded-[5px] bg-[var(--brand-bg)] px-1 py-px text-[10px] leading-3 font-medium text-[color:var(--brand-hover)]"
                      >
                        {badge}
                      </span>
                    ))}
                    {model.speed && (
                      <span className="shrink-0 rounded-[5px] bg-[var(--brand-bg)] px-1 py-px text-[10px] leading-3 font-medium text-[color:var(--brand-hover)]">
                        {model.speed}
                      </span>
                    )}
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-1.5">
                  {model.memberSave && (
                    <span className="inline-flex h-6 items-center rounded-[6px] bg-[var(--warn-bg)] px-2 text-[10px] leading-3 font-semibold whitespace-nowrap text-[color:var(--warn-text)]">
                      {model.memberSave}
                    </span>
                  )}
                  {model.pricing && (
                    <span className="text-[10px] leading-3 whitespace-nowrap text-[color:var(--text-desc)]">
                      {model.pricing}
                    </span>
                  )}
                </span>
                <span className="grid shrink-0 justify-items-end text-[10px] leading-3 text-[color:var(--text-desc)] tabular-nums">
                  <span className="whitespace-nowrap">{model.resolutions}</span>
                  <span className="whitespace-nowrap">
                    {model.durations} · {model.eta}
                  </span>
                </span>
              </button>
            );
          })}
          {models.length === 0 && (
            <p className="m-0 py-4 text-center text-xs text-[color:var(--text-desc)]">没有匹配的模型</p>
          )}
        </div>
      </div>
    </>
  );
}
