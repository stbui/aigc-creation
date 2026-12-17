import { useMemo, useState } from 'react';
import { Plus, Search } from 'lucide-react';

import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  Input,
  cn,
} from './components';
import type { SubjectPreset } from './constants';

interface SubjectGalleryDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  subjects: readonly SubjectPreset[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onCreate: () => void;
}

const GALLERY_TABS = ['全部', '我的主体', '人物角色', '风格视觉', '场景光影', '材质细节'] as const;
type GalleryTab = (typeof GALLERY_TABS)[number];

const TYPE_TO_TAB: Record<string, GalleryTab> = {
  角色: '人物角色',
  风格: '风格视觉',
  场景: '场景光影',
  细节: '材质细节',
  我的主体: '我的主体',
};

/** 主体与预置参考库（点击「全部」打开）。 */
export function SubjectGalleryDialog({
  open,
  onOpenChange,
  subjects,
  selectedId,
  onSelect,
  onCreate,
}: SubjectGalleryDialogProps) {
  const [tab, setTab] = useState<GalleryTab>('全部');
  const [query, setQuery] = useState('');

  const list = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return subjects.filter((subject) => {
      if (tab !== '全部' && TYPE_TO_TAB[subject.type] !== tab) return false;
      if (!keyword) return true;
      return (
        subject.name.toLowerCase().includes(keyword) ||
        subject.desc.toLowerCase().includes(keyword) ||
        subject.type.toLowerCase().includes(keyword)
      );
    });
  }, [subjects, tab, query]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="grid max-h-[88vh] w-[min(980px,calc(100vw-32px))] max-w-none grid-rows-[auto_auto_minmax(0,1fr)] gap-0 overflow-hidden p-0 sm:max-w-[980px]">
        <div className="flex items-center justify-between gap-3 px-5 pt-4">
          <div className="flex items-center gap-2">
            <DialogTitle className="text-base font-bold text-[color:var(--wb-text)]">
              主体与预置参考库
            </DialogTitle>
            <span className="rounded-full bg-[var(--surface)] px-1.5 py-0.5 text-[11px] font-semibold text-[color:var(--text-body)] tabular-nums">
              {subjects.length}
            </span>
          </div>
          <DialogDescription className="sr-only">
            选择角色、风格、场景或细节主体作为参考
          </DialogDescription>
          <Button
            type="button"
            size="sm"
            className="mr-8 h-8 gap-1 rounded-full text-xs"
            onClick={onCreate}
          >
            <Plus size={13} aria-hidden />
            创建主体
          </Button>
        </div>

        <div className="grid gap-2.5 px-5 pt-3">
          <div className="flex items-center gap-2 rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--surface)] px-3">
            <Search size={15} className="shrink-0 text-[color:var(--text-muted)]" aria-hidden />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="搜索角色主体、风格、场景名称..."
              aria-label="搜索主体"
              className="h-9 border-0 bg-transparent px-0 text-xs shadow-none focus-visible:ring-0"
            />
          </div>
          <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="主体分类">
            {GALLERY_TABS.map((item) => {
              const active = tab === item;
              return (
                <button
                  key={item}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  className={cn(
                    'cursor-pointer rounded-full border px-3 py-1 text-xs transition-colors',
                    active
                      ? 'border-[var(--brand)] bg-[var(--brand-bg)] font-semibold text-[color:var(--brand-hover)]'
                      : 'border-[var(--border)] bg-[var(--card-bg)] text-[color:var(--text-body)] hover:border-[var(--border-hover)]',
                  )}
                  onClick={() => setTab(item)}
                >
                  {item}
                </button>
              );
            })}
          </div>
        </div>

        <div className="min-h-0 overflow-y-auto px-5 pt-3 pb-5">
          {list.length === 0 ? (
            <div className="grid min-h-[220px] place-items-center rounded-[var(--radius-card)] border border-dashed border-[var(--border)] text-xs text-[color:var(--text-desc)]">
              {tab === '我的主体' ? '暂无我的主体，点击「创建主体」新建' : '没有匹配的主体'}
            </div>
          ) : (
            <div className="grid grid-cols-4 gap-3 max-[900px]:grid-cols-2">
              {list.map((subject) => (
                <button
                  key={subject.id}
                  type="button"
                  aria-pressed={selectedId === subject.id}
                  className={cn(
                    'grid cursor-pointer gap-1.5 rounded-[var(--radius-card)] border bg-[var(--card-bg)] p-2 text-left transition-colors',
                    selectedId === subject.id
                      ? 'border-[var(--brand)] ring-1 ring-[var(--brand-light)]'
                      : 'border-[var(--border-soft)] hover:border-[var(--border-hover)]',
                  )}
                  onClick={() => {
                    onSelect(subject.id);
                    onOpenChange(false);
                  }}
                >
                  <div className="relative aspect-[4/3] overflow-hidden rounded-[var(--radius-control)] bg-[var(--surface-soft)]">
                    <img
                      src={subject.cover}
                      alt={subject.name}
                      className="size-full object-cover"
                      loading="lazy"
                    />
                    <span className="absolute top-1.5 left-1.5 rounded-[var(--radius-tag)] bg-[var(--media-overlay-bg)] px-1.5 py-0.5 text-[10px] leading-3 text-[color:var(--on-brand)]">
                      {subject.type}
                    </span>
                  </div>
                  <strong className="truncate text-xs leading-4 font-semibold text-[color:var(--wb-text)]">
                    {subject.name}
                  </strong>
                  <p className="m-0 line-clamp-2 text-[11px] leading-4 text-[color:var(--text-desc)]">
                    {subject.desc}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
