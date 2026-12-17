import { Fragment, lazy, Suspense, useEffect, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import { useAuth, useLoginModalState } from '../../context/AuthContext';
import { myMarketingApi } from '../../lib/api';
import type { PopupCampaign } from '../../types/api';
import { Dialog, DialogClose, DialogContent, DialogTitle } from '../../ui';
import './campaign.css';

const Packages = lazy(async () => ({ default: (await import('../packages')).PackagesPage }));

export function StudioPricingDialog({ open, onOpenChange }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { loginOpen } = useLoginModalState();
  const opener = useRef<HTMLElement | null>(null);
  const visible = open && !loginOpen;
  useLayoutEffect(() => {
    if (!visible) return;
    const { body } = document;
    const previous = body.dataset.marketingPricingDialog;
    body.dataset.marketingPricingDialog = 'open';
    return () => {
      if (previous === undefined) delete body.dataset.marketingPricingDialog;
      else body.dataset.marketingPricingDialog = previous;
    };
  }, [visible]);
  // 商城内的访客购买会唤起全站登录层，两个对话框不能同时锁定焦点。
  return (
    <Dialog open={visible} onOpenChange={onOpenChange}>
      <DialogContent
        className="designPricing_panel"
        overlayClassName="designPricing_backdrop"
        showCloseButton={false}
        aria-describedby={undefined}
        onOpenAutoFocus={() => {
          if (!opener.current?.isConnected && document.activeElement instanceof HTMLElement) {
            opener.current = document.activeElement;
          }
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          if (open) return;
          if (opener.current?.isConnected) opener.current.focus();
          opener.current = null;
        }}
      >
        <DialogTitle className="sr-only">升级 / 充值</DialogTitle>
        <DialogClose className="designPricing_close" aria-label="关闭">×</DialogClose>
        <div className="designPricing_scroll">
          <Suspense fallback={<div className="designPricing_loading" aria-live="polite"><span /></div>}>
            <Packages />
          </Suspense>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function StudioCampaign({ onPricing }: { onPricing: () => void }) {
  const { token } = useAuth();
  const { authEpoch } = useLoginModalState();
  return <CampaignStrip key={token ? `member:${authEpoch}` : 'guest'} onPricing={onPricing} />;
}

function CampaignStrip({ onPricing }: { onPricing: () => void }) {
  const bar = useRef<HTMLElement>(null);
  const [campaign, setCampaign] = useState<PopupCampaign | null>(null);
  const [remaining, setRemaining] = useState(0);
  useEffect(() => {
    let current = true;
    let timer: number | undefined;
    let deadline = 0;
    const tick = () => {
      if (document.hidden) return;
      const left = deadline - Date.now();
      setRemaining(left);
      if (left <= 0) window.clearInterval(timer);
    };
    // 只校准一次服务端时差；回到标签页时立刻补齐后台经过的时间。
    myMarketingApi.popup().then((value) => {
      if (!current || !value) return;
      const duration = Date.parse(value.endAt) - Date.parse(value.serverNow);
      if (!Number.isFinite(duration) || duration <= 0) return;
      deadline = Date.now() + duration;
      setCampaign(value);
      setRemaining(duration);
      timer = window.setInterval(tick, 1000);
      document.addEventListener('visibilitychange', tick);
    }).catch(() => { /* 无活动时不占用画板高度。 */ });
    return () => {
      current = false;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, []);

  const visible = !!campaign && remaining > 0;
  useLayoutEffect(() => {
    const node = bar.current;
    if (!visible || !node) return;
    const { body, documentElement: root } = document;
    const property = '--global-marketing-countdown-height';
    const previous = root.style.getPropertyValue(property);
    const hadBanner = body.classList.contains('has-global-marketing-countdown');
    const measure = () => root.style.setProperty(property, `${node.offsetHeight}px`);
    body.classList.add('has-global-marketing-countdown');
    measure();
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null;
    observer?.observe(node);
    window.addEventListener('resize', measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', measure);
      if (previous) root.style.setProperty(property, previous);
      else root.style.removeProperty(property);
      if (!hadBanner) body.classList.remove('has-global-marketing-countdown');
    };
  }, [visible]);

  if (!campaign || !visible) return null;
  const seconds = Math.floor(remaining / 1000);
  const pad = (value: number) => String(Math.floor(value)).padStart(2, '0');
  const groups = [[pad((seconds / 3600) % 24), '时'], [pad((seconds / 60) % 60), '分'], [pad(seconds % 60), '秒']];
  if (seconds >= 86400) groups.unshift([pad(seconds / 86400), '天']);
  const href = campaign.ctaUrl;
  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    if (!['/packages', '/pricing'].includes(href.split(/[?#]/)[0])) return;
    event.preventDefault();
    onPricing();
  };
  return (
    <aside ref={bar} role="status" aria-live="polite" className="designCampaign">
      {href && <Link className="designCampaign_hit" to={href} aria-label={campaign.ctaText || campaign.title} onClick={handleClick} />}
      <div className="designCampaign_inner">
        <span className="designCampaign_eyebrow">限时优惠</span>
        <time dateTime={campaign.endAt} aria-label={groups.map(([value, unit]) => value + unit).join(' ')}>
          {groups.map(([value, unit], index) => (
            <Fragment key={unit}>
              {index > 0 && <span className="designCampaign_colon" aria-hidden="true">:</span>}
              <span className="designCampaign_group">
                {value.split('').map((digit, position) => <span key={position}>{digit}</span>)}
              </span>
            </Fragment>
          ))}
        </time>
        <div className="designCampaign_copy">
          <strong>{campaign.title}</strong>
          {campaign.body && <span>{campaign.body}</span>}
        </div>
        {href && <Link className="designCampaign_action" to={href} onClick={handleClick}>{campaign.ctaText || '查看'}</Link>}
      </div>
    </aside>
  );
}
