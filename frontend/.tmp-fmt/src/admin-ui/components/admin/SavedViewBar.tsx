import { CircleAlert, Plus, X } from 'lucide-react';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog';
import { Input } from '../ui/input';
import { RadioGroup, RadioGroupItem } from '../ui/radio-group';
import { cn } from '../../lib/cn';
import { useSavedViewBar } from './saved-view-state';
import type { AdminViewFilters } from '../../../lib/admin-saved-views';

/**
 * 保存视图条：shadcn 原生组合（RadioGroup / Badge / Button / Dialog / Input）。
 *
 * 视图互斥单选，语义上就是 radio：`RadioGroupItem` 视觉隐藏，由外层
 * `Badge` 承担选中/未选中样式，箭头键即可在视图间切换。
 * 数据与交互逻辑由 `useSavedViewBar`（见 `saved-view-state`）提供，
 * 这里只负责展示。保留 `admin-saved-views` / `admin-saved-view-draft`
 * 两个 testid，便于页面级测试定位。
 */
export function SavedViewBar({
  pageKey,
  appliedFilters,
  draftFilters,
  onApply,
  onApplyDraft,
  className,
  viewCounts,
}: {
  pageKey: string;
  /** 已生效、正在决定列表结果的筛选；活动视图与保存都以它为准。 */
  appliedFilters: AdminViewFilters;
  /** 输入框中的草稿；仅用于提示“修改尚未查询”，不参与活动态或保存。 */
  draftFilters?: AdminViewFilters;
  onApply: (filters: AdminViewFilters) => void;
  onApplyDraft?: () => void;
  className?: string;
  viewCounts?: Record<string, number | undefined>;
}) {
  const {
    items,
    apply,
    hasUnappliedChanges,
    canSave,
    saveOpen,
    openSave,
    closeSave,
    name,
    setName,
    save,
    remove,
  } = useSavedViewBar({ pageKey, appliedFilters, draftFilters, onApply });

  const activeId = items.find(({ active }) => active)?.view.id;

  return (
    <div
      className={cn('flex flex-wrap items-center gap-x-1.5 gap-y-1 py-1.5', className)}
      data-testid="admin-saved-views"
    >
      <RadioGroup
        value={activeId ?? ''}
        onValueChange={(id) => {
          const item = items.find(({ view }) => view.id === id);
          if (item) apply(item.view);
        }}
        className="flex flex-wrap items-center gap-1.5"
      >
        {items.map(({ view, active }) => (
          <div
            key={view.id}
            className={cn(
              'relative inline-flex items-center rounded-[8px] transition-[color,box-shadow]',
              'focus-within:ring-[3px] focus-within:ring-ring/50',
            )}
          >
            <RadioGroupItem
              id={`admin-view-${view.id}`}
              value={view.id}
              className="sr-only"
              aria-label={view.name}
            />
            <label htmlFor={`admin-view-${view.id}`} className="cursor-pointer">
              <Badge
                variant={active ? 'default' : 'outline'}
                className={cn(
                  'gap-1 px-2 py-1 text-[13px] font-normal',
                  active
                    ? 'border-primary'
                    : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
                )}
              >
                {view.name}
                {viewCounts?.[view.id] !== undefined && (
                  <span className="tabular-nums text-[12px] opacity-75">{viewCounts[view.id]}</span>
                )}
              </Badge>
            </label>
            {!view.builtin && (
              <button
                type="button"
                aria-label={`删除视图 ${view.name}`}
                className="-ml-6 mr-0.5 rounded-full p-0.5 transition-colors hover:bg-destructive/10 hover:text-destructive focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"
                onClick={() => remove(view.id)}
              >
                <X className="size-3" aria-hidden />
              </button>
            )}
          </div>
        ))}
      </RadioGroup>
      {hasUnappliedChanges && (
        <Badge
          variant="outline"
          role="status"
          data-testid="admin-saved-view-draft"
          className="gap-1 border-warn-border bg-warn-soft px-2 py-1 text-[13px] font-normal text-warn-text"
        >
          <CircleAlert className="size-3.5" aria-hidden />
          筛选有未应用修改
          {onApplyDraft && (
            <button
              type="button"
              className="cursor-pointer font-semibold text-primary underline underline-offset-2 transition-colors hover:text-primary/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              onClick={onApplyDraft}
            >
              应用筛选
            </button>
          )}
        </Badge>
      )}
      <Button variant="ghost" size="sm" disabled={!canSave} onClick={openSave}>
        <Plus aria-hidden />
        保存当前筛选
      </Button>

      <Dialog
        open={saveOpen}
        onOpenChange={(open) => {
          if (!open) closeSave();
        }}
      >
        <DialogContent showCloseButton={false} className="max-w-[420px]">
          <DialogHeader>
            <DialogTitle>保存当前筛选为视图</DialogTitle>
            <DialogDescription>
              只保存已应用的筛选；视图保存在本机浏览器，不改变其他同事看到的内容。
            </DialogDescription>
          </DialogHeader>
          <Input
            aria-label="视图名称"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="例如：今天的退款单"
            maxLength={30}
            autoFocus
          />
          <DialogFooter>
            <Button variant="outline" onClick={closeSave}>
              取消
            </Button>
            <Button disabled={!name.trim()} onClick={save}>
              保存
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
