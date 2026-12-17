import { useEffect, useLayoutEffect, useRef, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';

interface StudioPopoverProps {
  anchor: RefObject<HTMLButtonElement | null>;
  id: string;
  label: string;
  role: 'menu' | 'listbox' | 'dialog';
  placement?: 'bottom-start' | 'bottom-end' | 'top-end';
  width?: number;
  gap?: number;
  padding?: number;
  onClose: (escape: boolean) => void;
  children: ReactNode;
}

// 三种面板共用原页的贴边与翻向规则；下拉列表保持焦点在触发器上。
export function StudioPopover({
  anchor, id, label, role, placement = 'bottom-start', width, gap = 8, padding, onClose, children,
}: StudioPopoverProps) {
  const panel = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const button = anchor.current;
    const element = panel.current;
    if (!button || !element) return;
    let frame = 0;
    let remaining = 0;
    let retries = 0;
    let lastRect = '';
    // 抽屉过渡只改变触发器位置时不会触发 ResizeObserver，继续跟随若干帧。
    const schedule = (frames = 0) => {
      remaining = Math.max(remaining, frames);
      if (!frame) frame = window.requestAnimationFrame(position);
    };
    const position = () => {
      frame = 0;
      const rect = button.getBoundingClientRect();
      if (!rect.width && !rect.height && !rect.left && !rect.top && !rect.right && !rect.bottom) {
        element.hidden = true;
        if (retries++ < 10) schedule();
        return;
      }
      element.hidden = false;
      retries = 0;
      const rectKey = [rect.left, rect.top, rect.width, rect.height].map(Math.round).join(',');
      if (rectKey !== lastRect) {
        lastRect = rectKey;
        remaining = Math.max(remaining, 8);
      }
      const inset = 12;
      const maxWidth = Math.max(120, window.innerWidth - 2 * inset);
      const bottom = Math.max(inset, window.innerHeight - inset);
      const panelWidth = Math.min(width ?? Math.max(138, Math.round(rect.width)), maxWidth);
      element.style.minWidth = element.style.width = `${panelWidth}px`;
      element.style.maxWidth = `${maxWidth}px`;
      const border = Math.max(0, element.offsetHeight - element.clientHeight);
      const desiredHeight = Math.max(element.offsetHeight, element.scrollHeight + border);
      const above = Math.max(0, rect.top - gap - inset);
      const below = Math.max(0, bottom - rect.bottom - gap);
      let topSide = placement === 'top-end';
      const space = topSide ? above : below;
      const opposite = topSide ? below : above;
      if (desiredHeight > space && (desiredHeight <= opposite || (space < 220 && opposite > space))) {
        topSide = !topSide;
      }
      const available = topSide ? above : below;
      const maxHeight = available >= 96 ? Math.floor(available) : Math.max(96, bottom - inset);
      const height = Math.min(element.offsetHeight || desiredHeight, maxHeight);
      const left = placement === 'bottom-start' ? rect.left : rect.right - panelWidth;
      const top = topSide ? rect.top - gap - height : rect.bottom + gap;
      element.style.maxHeight = `${maxHeight}px`;
      element.style.setProperty('--app-dropdown-max-height', `${maxHeight}px`);
      element.style.left = `${Math.round(Math.max(inset, Math.min(left, window.innerWidth - inset - panelWidth)))}px`;
      element.style.top = `${Math.round(Math.max(inset, Math.min(top, bottom - height)))}px`;
      if (remaining > 0) {
        remaining -= 1;
        schedule();
      }
    };
    const reposition = (event: Event) => {
      if (event.type === 'scroll' && event.target instanceof Node && element.contains(event.target)) return;
      schedule(8);
    };
    position();
    schedule(16);
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => schedule(8));
    observer?.observe(button);
    observer?.observe(element);
    window.addEventListener('resize', reposition);
    window.addEventListener('scroll', reposition, true);
    return () => {
      window.cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener('resize', reposition);
      window.removeEventListener('scroll', reposition, true);
    };
  }, [anchor, gap, placement, width]);

  useEffect(() => {
    const outside = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!panel.current?.contains(target) && !anchor.current?.contains(target)) onClose(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose(true);
    };
    window.addEventListener('pointerdown', outside, true);
    window.addEventListener('keydown', escape);
    return () => {
      window.removeEventListener('pointerdown', outside, true);
      window.removeEventListener('keydown', escape);
    };
  }, [anchor, onClose]);

  return createPortal(
    <div
      ref={panel}
      id={id}
      role={role}
      aria-label={label}
      className="design-control-surface designStudio_portalMenu"
      style={{ padding, overscrollBehavior: role === 'dialog' ? undefined : 'contain' }}
      onClick={(event) => event.stopPropagation()}
      onMouseDown={role === 'listbox' ? (event) => event.preventDefault() : undefined}
    >
      {children}
    </div>,
    document.body,
  );
}
