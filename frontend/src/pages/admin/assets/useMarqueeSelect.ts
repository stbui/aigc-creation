import { useCallback, useEffect, useRef, useState } from 'react';

/** 指针移动超过这个距离才视为框选，否则仍按「点击看大图」处理 */
const MARQUEE_THRESHOLD = 4;

/** 框选结束后短暂屏蔽点击，避免松手时顺带打开最后一张大图 */
const MARQUEE_CLICK_GUARD_MS = 150;

/** 选择集比较键的分隔符：素材 id 不含逗号，拼接比较即可抑制重复回调 */
const SEPARATOR = ',';

interface MarqueeRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface UseMarqueeSelectOptions {
  /** 关掉后指针事件不再生成选择（无批量权限时页面传 false） */
  enabled: boolean;
  /** 当前选择；按住 Ctrl / Cmd / Shift 拖拽时作为累加基准 */
  selected: string[];
  /** 框选结果实时写入 */
  onSelectMany: (ids: string[]) => void;
}

/**
 * 网格框选：在容器上按下并拖动，框到的卡片即成为选中项。
 *
 * 默认**替换**当前选择（和文件管理器一致，框出去就取消选中）；按住
 * Ctrl / Cmd / Shift 拖拽则在已有选择上**累加**。事件挂在 window 上，
 * 指针移出网格甚至移出窗口再松手也能正确收尾。
 *
 * `selected` 与 `onSelectMany` 经 ref 实时读取，`onPointerDown` 引用稳定；
 * 指针移动频率远高于渲染帧率，按 rAF 合并绘制，避免整屏卡片每个 move 都
 * 重渲染。卸载时补调一次收尾，避免拖动中切走页面留下悬挂的 window 监听。
 */
export function useMarqueeSelect({ enabled, selected, onSelectMany }: UseMarqueeSelectOptions) {
  const gridRef = useRef<HTMLUListElement>(null);
  const [marquee, setMarquee] = useState<MarqueeRect | null>(null);
  /** 框选刚结束的时刻；点击侧用它挡住松手补发的 click */
  const endedAtRef = useRef(0);
  const selectedRef = useRef(selected);
  selectedRef.current = selected;
  const onSelectManyRef = useRef(onSelectMany);
  onSelectManyRef.current = onSelectMany;
  /** 当前拖拽会话的收尾函数；卸载时调用一次兜底 */
  const finishRef = useRef<(() => void) | null>(null);

  useEffect(() => () => finishRef.current?.(), []);

  const handlePointerDown = useCallback(
    (event: React.PointerEvent<HTMLUListElement>) => {
      if (!enabled || event.button !== 0) return;
      // 复选框有自己的交互，不参与框选
      if ((event.target as HTMLElement).closest('[data-marquee-ignore]')) return;
      const grid = gridRef.current;
      if (!grid) return;

      const startX = event.clientX;
      const startY = event.clientY;
      const additive = event.ctrlKey || event.metaKey || event.shiftKey;
      const base = additive ? [...selectedRef.current] : [];
      /** 选择集没变就不重复回调；非累加时首次绘制顺带清空旧选择 */
      let lastKey: string | null = null;
      let moved = false;
      let frame = 0;
      let pending: PointerEvent | null = null;

      const paint = () => {
        frame = 0;
        if (!pending) return;
        const moveEvent = pending;

        const gridRect = grid.getBoundingClientRect();
        setMarquee({
          left: Math.min(startX, moveEvent.clientX) - gridRect.left,
          top: Math.min(startY, moveEvent.clientY) - gridRect.top,
          width: Math.abs(moveEvent.clientX - startX),
          height: Math.abs(moveEvent.clientY - startY),
        });

        const hitLeft = Math.min(startX, moveEvent.clientX);
        const hitRight = Math.max(startX, moveEvent.clientX);
        const hitTop = Math.min(startY, moveEvent.clientY);
        const hitBottom = Math.max(startY, moveEvent.clientY);

        const hits: string[] = [];
        grid.querySelectorAll<HTMLElement>('[data-asset-id]').forEach((cell) => {
          const id = cell.dataset.assetId;
          if (!id) return;
          const rect = cell.getBoundingClientRect();
          // 与框选矩形有交集即选中（部分压到也算），和文件管理器的习惯一致
          if (
            rect.left < hitRight &&
            rect.right > hitLeft &&
            rect.top < hitBottom &&
            rect.bottom > hitTop
          ) {
            hits.push(id);
          }
        });

        const next = additive ? Array.from(new Set([...base, ...hits])) : hits;
        const key = next.join(SEPARATOR);
        if (key !== lastKey) {
          lastKey = key;
          onSelectManyRef.current(next);
        }
      };

      const handleMove = (moveEvent: PointerEvent) => {
        if (
          !moved &&
          Math.hypot(moveEvent.clientX - startX, moveEvent.clientY - startY) < MARQUEE_THRESHOLD
        ) {
          return;
        }
        moved = true;
        pending = moveEvent;
        if (!frame) frame = window.requestAnimationFrame(paint);
      };

      const finish = () => {
        window.removeEventListener('pointermove', handleMove);
        window.removeEventListener('pointerup', finish);
        window.removeEventListener('pointercancel', finish);
        finishRef.current = null;
        if (frame) {
          window.cancelAnimationFrame(frame);
          frame = 0;
          // 松手前最后一帧可能还没画：补算一次，避免漏选最后划过的卡片
          paint();
        }
        setMarquee(null);
        if (moved) endedAtRef.current = Date.now();
      };

      finishRef.current = finish;
      window.addEventListener('pointermove', handleMove);
      window.addEventListener('pointerup', finish);
      window.addEventListener('pointercancel', finish);
    },
    [enabled],
  );

  /** 点击侧的框选守卫：松手后短窗口内不响应「看大图」 */
  const shouldSuppressClick = useCallback(
    () => Date.now() - endedAtRef.current < MARQUEE_CLICK_GUARD_MS,
    [],
  );

  return { gridRef, marquee, onPointerDown: handlePointerDown, shouldSuppressClick };
}
