/**
 * MobileUploadModal（手机上传二维码弹窗）的类串 —— 原 `./MobileUploadModal.css`
 * 转为 Tailwind。
 *
 * 2026-11-30 去手写 CSS：组件不再有样式表。数值全部抄自线上实拍样式表
 * index-glaqVozH.css（2026-10-20 取证）：modal 宽 min(440px, 100vw-40px)、
 * 圆角 20、阴影 0 24px 80px；close 32×32 圆形；qr-box 250×250 圆角 14。
 */

export const MUM_ROOT = 'relative text-center';

/** 直接挂在 shadcn `DialogContent` 上；窄屏宽度由 sm:max-w 收口 */
export const MUM_MODAL =
  'gap-0 overflow-visible rounded-[20px] p-0! shadow-[0_24px_80px_rgb(28_22_59/0.2392)] sm:max-w-[min(440px,calc(100vw_-_40px))]';

export const MUM_CLOSE =
  'absolute top-[14px] right-[14px] grid size-8 cursor-pointer place-items-center rounded-full border-0 bg-[var(--mum-surface)] p-0 text-[color:var(--mum-text-2)] hover:bg-[var(--surface-1)]';

export const MUM_TITLE =
  'mt-2.5 mb-2 text-xl leading-7 font-bold text-[color:var(--mum-text-1)]';

export const MUM_DESC =
  'mx-auto mb-[18px] text-[13px] leading-[1.65] text-[color:var(--text-7)]';

export const MUM_QR_BOX =
  'mx-auto grid size-[250px] place-items-center rounded-[14px] border border-[var(--mum-border)] bg-[var(--mum-surface-brand-2)] [&_img]:block [&_img]:size-[240px]';

export const MUM_QR_STATE = 'flex items-center gap-2 text-[13px] text-[color:var(--text-7)]';

export const MUM_QR_STATE_ERROR =
  'max-w-[210px] text-center leading-normal text-[color:var(--mum-text-danger)]';

export const MUM_WAITING =
  'mt-[14px] flex items-center justify-center gap-[7px] text-[13px] text-[color:var(--mum-text-brand)]';

export const MUM_REFRESH =
  'mt-[14px] inline-flex cursor-pointer items-center gap-[5px] rounded-[var(--radius-control)] border-0 bg-[var(--surface-brand-2)] px-[14px] py-2 font-[inherit] text-[13px] text-[color:var(--card-bg)] hover:bg-[var(--mum-surface-brand-1)]';

export const MUM_EXPIRY = 'mt-3 block text-xs text-[color:var(--mum-text-3)]';
