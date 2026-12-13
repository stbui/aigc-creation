import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical } from 'lucide-react';
import { type ReactNode } from 'react';
import { cn } from '../../lib/cn';

/**
 * 可排序列表 —— 后台把「本地顺序」交给 dnd-kit 的唯二入口
 * （供应商顺序、渠道内商品顺序、收款通道顺序）。
 *
 * 拖拽只从把手开始：列表行里通常还有选择按钮与上下移按钮，整行可拖会把点击
 * 拖成移动。把手同时是键盘入口（Tab 聚焦、空格拿起、方向键移动）。
 *
 * 落位后只上报「把 id 移到第几位」，由页面调用既有纯函数改本地数组；组件不持有
 * 顺序，也不发请求。
 */
export function SortableList({
  ids,
  onMove,
  ariaLabel,
  className,
  children,
}: {
  ids: string[];
  onMove: (id: string, targetIndex: number) => void;
  ariaLabel?: string;
  className?: string;
  children: ReactNode;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const target = ids.indexOf(String(over.id));
    if (target < 0) return;
    onMove(String(active.id), target);
  };

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <div role="list" aria-label={ariaLabel} className={className}>
          {children}
        </div>
      </SortableContext>
    </DndContext>
  );
}

/** `SortableList` 的行。序号由本组件统一渲染，行内其余内容由调用方提供。 */
export function SortableRow({
  id,
  index,
  handleLabel,
  disabled,
  current,
  className,
  children,
}: {
  id: string;
  index: number;
  handleLabel: string;
  disabled?: boolean;
  /** 行内按钮正在展示右侧编辑区时置 true，供读屏识别当前项。 */
  current?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id, disabled });

  return (
    <div
      ref={setNodeRef}
      role="listitem"
      aria-current={current ? 'true' : undefined}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn(
        'flex items-center gap-2.5 rounded-lg border bg-card px-3',
        isDragging && 'relative z-10 opacity-70 shadow-card',
        className,
      )}
    >
      <button
        ref={setActivatorNodeRef}
        type="button"
        aria-label={handleLabel}
        disabled={disabled}
        className="shrink-0 cursor-grab rounded text-muted-foreground outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-default"
        {...attributes}
        {...listeners}
      >
        <GripVertical aria-hidden size={14} />
      </button>
      <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{index + 1}</span>
      {children}
    </div>
  );
}
