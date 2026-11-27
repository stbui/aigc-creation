import type { ReactNode } from 'react';
import { XIcon } from 'lucide-react';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle } from '../components/ui/dialog';
import {
  OVERLAY_BACKDROP,
  OVERLAY_CLOSE,
  OVERLAY_DESC,
  OVERLAY_FOOTER,
  OVERLAY_HEADER,
  OVERLAY_SURFACE,
  OVERLAY_TITLE,
} from './overlayClasses';

export const MODAL_WIDTH = { sm: 520, md: 720, lg: 960, xl: 1200 } as const;
export type ModalSize = keyof typeof MODAL_WIDTH;

export function ModalDialog({
  open,
  onOpenChange,
  title,
  description,
  size = 'md',
  width,
  footer,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  size?: ModalSize;
  width?: number;
  footer?: ReactNode;
  children: ReactNode;
}) {
  const resolvedWidth = width ?? MODAL_WIDTH[size];
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        overlayClassName={OVERLAY_BACKDROP}
        data-testid="admin-modal"
        style={{ maxWidth: resolvedWidth }}
        className={`radar-pop-enter max-h-[calc(100dvh-48px)] w-[calc(100%-2rem)] rounded-[12px] border border-radar-ink-200 ${OVERLAY_SURFACE}`}
      >
        <div className={`${OVERLAY_HEADER} px-5 py-3.5`}>
          <div className="min-w-0">
            <DialogTitle className={OVERLAY_TITLE}>{title}</DialogTitle>
            {description && <DialogDescription className={OVERLAY_DESC}>{description}</DialogDescription>}
          </div>
          <DialogClose aria-label="关闭" className={OVERLAY_CLOSE}>
            <XIcon className="size-4" aria-hidden />
          </DialogClose>
        </div>
        <div
          data-testid="admin-modal-body"
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4"
        >
          {children}
        </div>
        {footer && <div className={OVERLAY_FOOTER}>{footer}</div>}
      </DialogContent>
    </Dialog>
  );
}
