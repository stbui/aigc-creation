/**
 * 媒体卡片悬浮操作按钮的共享皮肤。
 * 作品卡与素材卡必须共用这一套，避免同一类查看 / 下载 / 删除操作在不同页面
 * 呈现成两套按钮语言。
 */
export const MEDIA_ACTION =
  'pointer-events-auto inline-flex h-[26px] cursor-pointer items-center gap-[5px] rounded-[var(--radius-pill)] border border-[var(--media-action-border)] bg-[var(--media-action-light-bg)] px-[9px] text-xs whitespace-nowrap text-[color:var(--text-body)] no-underline shadow-[var(--shadow-1)] backdrop-blur-sm hover:bg-[var(--media-action-light-hover)] hover:text-[color:var(--brand)] focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand)]';

export const MEDIA_ACTION_DANGER = 'hover:text-[color:var(--danger-text)]!';
