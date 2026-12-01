import { useEffect, useId, useRef } from 'react';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import { useGuestPromoOffer } from './hooks';
import {
  GP_ART,
  GP_ART_IMG,
  GP_BENEFITS,
  GP_CLAIM,
  GP_CLOSE,
  GP_COUNTDOWN,
  GP_DIALOG,
  GP_NOTE,
  GP_OVERLAY,
  GP_TITLE,
} from './guestPromoDialogClasses';

const FALLBACK_CTA_URL = '/background-remove';

/**
 * 游客首访营销弹层。
 *
 * 停留 6 秒且无操作时出现，开始操作即取消本次弹出；数据口径取自弹窗位活动：
 * 有 DB 活动取 `/marketing/popup`，无活动展示静态真实权益且不显示倒计时。
 * 弹出条件、活动数据与关闭持久化由 `useGuestPromoOffer` 托管。
 */
export function GuestPromoDialog() {
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLElement>(null);
  const { open, campaign, parts, dismiss } = useGuestPromoOffer();

  useEffect(() => {
    if (!open) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        dismiss();
        return;
      }
      if (event.key !== 'Tab' || !dialogRef.current) return;

      const focusable = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((element) => element.getClientRects().length > 0);
      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || !dialogRef.current.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    };
  }, [dismiss, open]);

  if (!open) return null;

  const target = campaign?.ctaUrl;
  const ctaTarget = target?.startsWith('/') && !target.startsWith('//') ? target : FALLBACK_CTA_URL;

  return (
    <div
      className={GP_OVERLAY} data-testid="guest-promo-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) dismiss();
      }}
    >
      <section
        ref={dialogRef}
        className={GP_DIALOG} data-testid="guest-promo-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <button
          ref={closeRef}
          type="button"
          className={GP_CLOSE} data-testid="guest-promo-close"
          aria-label="关闭新人福利"
          onClick={dismiss}
        >
          <X size={15} strokeWidth={2.2} />
        </button>

        <div className={GP_ART}>
          <img src="/guest-promo/alertbg.webp" alt="" aria-hidden="true" />

          <h2 id={titleId} className={GP_TITLE} data-testid="guest-promo-title" title={campaign?.title}>
            {campaign?.title ?? '新用户创作礼'}
          </h2>

          {campaign && parts ? (
            <div className={GP_COUNTDOWN} aria-label="活动剩余时间" data-testid="guest-promo-countdown">
              {parts.days > 0 && <em className="guest-promo-days">{parts.days}天</em>}
              <span>{parts.hours}</span>
              <b>:</b>
              <span>{parts.minutes}</span>
              <b>:</b>
              <span>{parts.seconds}</span>
              <em>后活动结束</em>
            </div>
          ) : (
            <p className={GP_NOTE} data-testid="guest-promo-note">真实权益 · 登录即用</p>
          )}

          <ul className={GP_BENEFITS} aria-label="新人权益" data-testid="guest-promo-benefits">
            <li>一键抠图免费</li>
            <li>一键去水印免费</li>
            <li>作品云端保存</li>
            <li>素材统一管理</li>
          </ul>

          {/* 领权益是站内跳转：用链接语义；先 dismiss 再跳，避免弹层盖住落地页 */}
          <Link to={ctaTarget} className={GP_CLAIM} data-testid="guest-promo-claim" onClick={dismiss}>
            {campaign?.ctaText ?? '免费体验'}
          </Link>
        </div>
      </section>
    </div>
  );
}
