import { lazy, Suspense, useEffect, useState, type ComponentType } from 'react';
import { useDocumentMeta } from '../../hooks/useDocumentMeta';
import { useDesignTheme } from './useDesignTheme';
import { DesignSkeleton } from './DesignSkeleton';
import { StudioCampaign, StudioPricingDialog } from './StudioCampaign';
import type { StudioProps } from './page';

export const preloadDesign = () => import('./page');

function createStudio() {
  // 仅捕获分包加载失败；编辑器运行期异常仍由应用的 ErrorBoundary 处理。
  return lazy<ComponentType<StudioProps & { retry: () => void }>>(async () => {
    try {
      const { DesignStudioPage } = await preloadDesign();
      return { default: DesignStudioPage };
    } catch {
      return { default: DesignLoadError };
    }
  });
}

function DesignLoadError({ retry }: { retry: () => void }) {
  return (
    <div role="alert" className="designLoading_error">
      <span>平面设计加载失败，请检查网络后重试。</span>
      <button type="button" onClick={retry}>重新加载</button>
    </div>
  );
}

export function DesignPage() {
  useDocumentMeta(
    '在线平面设计与 AI 海报工作台 - AI Fantas - 智能电商设计工具',
    '支持模板套用、多图层自由编辑、AI 抠图、AI 改图、AI 消除、AI 变清晰、AI 改字、一键图文分层与 PSD 导出。',
  );
  const { theme, toggleAppTheme } = useDesignTheme();
  const [Studio, setStudio] = useState(createStudio);
  const [pricingOpen, setPricingOpen] = useState(false);
  const openPricing = () => setPricingOpen(true);
  useEffect(() => {
    const timers = new Map<Element, number>();
    const clear = (target: Element) => {
      window.clearTimeout(timers.get(target));
      timers.delete(target);
      target.removeAttribute('data-app-scrolling');
    };
    const onScroll = ({ target }: Event) => {
      if (!(target instanceof Element) || !target.closest('.design-control-surface, .designGuide_dialog')) return;
      window.clearTimeout(timers.get(target));
      target.setAttribute('data-app-scrolling', 'true');
      timers.set(target, window.setTimeout(() => clear(target), 850));
    };
    window.addEventListener('scroll', onScroll, { capture: true, passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll, true);
      for (const target of timers.keys()) clear(target);
    };
  }, []);
  return (
    <>
      <StudioCampaign onPricing={openPricing} />
      <Suspense fallback={<DesignSkeleton />}>
        <Studio theme={theme} toggleAppTheme={toggleAppTheme} onPricing={openPricing} retry={() => setStudio(createStudio)} />
      </Suspense>
      <StudioPricingDialog open={pricingOpen} onOpenChange={setPricingOpen} />
    </>
  );
}
