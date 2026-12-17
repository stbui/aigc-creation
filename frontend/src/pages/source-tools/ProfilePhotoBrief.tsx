import { useRef, useState } from 'react';
import { Maximize2, Trash2, X } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '~/ui';
import { PRO_EXTRA_MAX_LENGTH, PRO_EXTRA_PLACEHOLDER } from './pro-styles';

export function ProfilePhotoBrief({
  value,
  onChange,
  placeholder = PRO_EXTRA_PLACEHOLDER,
  maxLength = PRO_EXTRA_MAX_LENGTH,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  maxLength?: number;
}) {
  const [zoomOpen, setZoomOpen] = useState(false);
  const zoomTextareaRef = useRef<HTMLTextAreaElement>(null);

  return (
    <div className="profile-card">
      <div className="profile-card-head">
        <h3 className="profile-section-title">补充要求<span className="profile-section-optional">（非必填）</span></h3>
      </div>
      <div className="profile-brief-panel">
        <textarea
          className="profile-brief-textarea"
          aria-label="补充要求"
          maxLength={maxLength}
          placeholder={placeholder}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
        <div className="profile-brief-foot">
          <button type="button" className="profile-brief-zoom" onClick={() => setZoomOpen(true)}>
            <Maximize2 aria-hidden="true" />
            放大编辑
          </button>
          <div className="profile-brief-meta">
            <span className="profile-brief-count">{value.length}/{maxLength}</span>
            <button
              type="button"
              className="profile-brief-clear"
              aria-label="清空补充要求"
              disabled={value.length === 0}
              onClick={() => onChange('')}
            >
              <Trash2 aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      <Dialog open={zoomOpen} onOpenChange={setZoomOpen}>
        <DialogContent
          showCloseButton={false}
          className="profile-zoom-dialog flex flex-col gap-0 p-0 sm:max-w-none"
          overlayClassName="profile-zoom-overlay"
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            zoomTextareaRef.current?.focus();
          }}
        >
          <DialogHeader className="profile-zoom-head">
            <DialogTitle className="profile-zoom-title">补充要求</DialogTitle>
            <DialogDescription className="sr-only">放大编辑补充要求</DialogDescription>
            <button
              type="button"
              className="profile-zoom-close"
              aria-label="关闭放大编辑"
              onClick={() => setZoomOpen(false)}
            >
              <X aria-hidden="true" />
            </button>
          </DialogHeader>
          <textarea
            ref={zoomTextareaRef}
            className="profile-zoom-textarea"
            aria-label="补充要求（放大编辑）"
            maxLength={maxLength}
            placeholder={placeholder}
            value={value}
            onChange={(event) => onChange(event.target.value)}
          />
          <div className="profile-zoom-foot">
            <span className="profile-zoom-count">{value.length}/{maxLength}</span>
            <div className="profile-zoom-actions">
              <button
                type="button"
                className="profile-zoom-clear"
                disabled={value.length === 0}
                onClick={() => onChange('')}
              >
                清空
              </button>
              <button type="button" className="profile-zoom-done" onClick={() => setZoomOpen(false)}>
                完成
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
