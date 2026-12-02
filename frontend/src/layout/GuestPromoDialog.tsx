import { useEffect, useId, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, Sparkles, X } from 'lucide-react';
import { useGuestPromoOffer } from './hooks';
import {
  GP_ART,
  GP_BENEFITS,
  GP_BENEFIT_ICON,
  GP_CLAIM,
  GP_CLOSE,
  GP_COUNTDOWN,
  GP_DIALOG,
  GP_NOTE,
  GP_OVERLAY,
  GP_OFFER,
  GP_OFFER_LABEL,
  GP_SUBTITLE,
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
          <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[var(--radius-panel)] bg-[var(--card-bg)] shadow-[var(--shadow-3)]">
            <div className="absolute inset-x-0 top-0 h-[48%] bg-[linear-gradient(135deg,var(--surface-brand-1)_0%,var(--brand)_47%,var(--brand-gradient-end)_100%)]" />
            <div className="absolute -top-[18%] -right-[8%] size-[46%] rounded-full border border-[color-mix(in_srgb,var(--on-brand)_25%,transparent)] bg-[color-mix(in_srgb,var(--on-brand)_10%,transparent)]" />
            <div className="absolute top-[8%] -right-[2%] size-[28%] rounded-full border border-[color-mix(in_srgb,var(--on-brand)_18%,transparent)]" />
            <div className="absolute top-[41%] right-[8%] left-[8%] h-px bg-[var(--border)]" />
          </div>

          <div className="relative flex h-full flex-col px-[8%] pt-[8%] pb-[7%]">
            <div className="flex items-center justify-between gap-4 text-[color:var(--on-brand)]">
              <div className="flex items-center gap-2 text-xs font-semibold tracking-[0.12em]">
                <span className="inline-flex size-7 items-center justify-center rounded-[var(--radius-control)] bg-[color-mix(in_srgb,var(--on-brand)_18%,transparent)]">
                  <Sparkles size={15} strokeWidth={2.2} />
                </span>
                新客专享福利
              </div>
              <span className="rounded-[var(--radius-pill)] border border-[color-mix(in_srgb,var(--on-brand)_35%,transparent)] bg-[color-mix(in_srgb,var(--on-brand)_12%,transparent)] px-3 py-1 text-xs font-medium">
                首单可用
              </span>
            </div>

            <div className="mt-auto mb-auto max-w-[76%] text-[color:var(--on-brand)]">
              <p className={GP_OFFER_LABEL}>WELCOME OFFER</p>
              <h2 id={titleId} className={GP_TITLE} data-testid="guest-promo-title" title={campaign?.title}>
                {campaign?.title ?? '新用户创作礼'}
              </h2>
              <p className={GP_OFFER}>{campaign?.body ?? '登录即可解锁新人专属创作权益'}</p>
            </div>

            {campaign && parts ? (
              <div className={GP_COUNTDOWN} aria-label="活动剩余时间" data-testid="guest-promo-countdown">
                <span className="mr-1 text-xs font-medium text-[color:var(--on-brand)]">距结束</span>
                {parts.days > 0 && <em className="guest-promo-days">{parts.days}天</em>}
                <span>{parts.hours}</span>
                <b>:</b>
                <span>{parts.minutes}</span>
                <b>:</b>
                <span>{parts.seconds}</span>
              </div>
            ) : (
              <p className={GP_NOTE} data-testid="guest-promo-note">真实权益 · 登录即用</p>
            )}

            <p className={GP_SUBTITLE}>登录后即可解锁创作工具与云端空间</p>
            <ul className={GP_BENEFITS} aria-label="新人权益" data-testid="guest-promo-benefits">
              {['一键抠图免费', '一键去水印免费', '作品云端保存', '素材统一管理'].map((benefit) => (
                <li key={benefit}>
                  <span className={GP_BENEFIT_ICON} aria-hidden="true"><Check size={13} strokeWidth={2.6} /></span>
                  {benefit}
                </li>
              ))}
            </ul>

            {/* 领权益是站内跳转：用链接语义；先 dismiss 再跳，避免弹层盖住落地页 */}
            <Link to={ctaTarget} className={GP_CLAIM} data-testid="guest-promo-claim" onClick={dismiss}>
              {campaign?.ctaText ?? '免费体验'}
              <ArrowRight size={17} strokeWidth={2.2} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
