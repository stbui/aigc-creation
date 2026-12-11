import { useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';

import { TOOL_ENTRIES } from './constants';
import { useAuth, useCapabilities, useDocumentMeta } from './hooks';
import { isCapabilityVisible, toolPath } from './utils';
import { LandingHero } from './Hero';
import './style.css';
import { consumePendingLandingTarget } from './ProtectedLink';

/**
 * 单屏营销首页：页面不再纵向滚动，所有核心入口收进一个工作台式首屏。
 * 能力入口仍按运行时状态过滤，登录后的待跳转目标也继续保留。
 */
export function LandingPage() {
  const navigate = useNavigate();
  const { token } = useAuth();
  useDocumentMeta(
    '货觉AI · 商品视觉闯关计划',
    '载入一件商品，逐关完成主图、场景图、详情页与营销视觉创作。',
  );
  const { data: capabilityData } = useCapabilities();

  useEffect(() => {
    if (!token) return;
    const target = consumePendingLandingTarget();
    if (target) navigate(target);
  }, [navigate, token]);

  const visibleCapabilityIds = useMemo(() => {
    if (!capabilityData) return null;
    return new Set(capabilityData.items.filter(isCapabilityVisible).map((item) => item.id));
  }, [capabilityData]);
  const toolEntries = visibleCapabilityIds
    ? TOOL_ENTRIES.filter((entry) => visibleCapabilityIds.has(entry.capability))
    : TOOL_ENTRIES;
  const questTarget = (id: string, fallback: string) => {
    if (!capabilityData) return fallback;
    const item = capabilityData.items.find((candidate) => candidate.id === id);
    return item && isCapabilityVisible(item) ? toolPath(item.id) : '/workbench';
  };
  const questTargets = {
    clean: questTarget('enhance', '/product-retouch'),
    scene: questTarget('main_image', '/product-kit'),
    detail: questTarget('detail_image', '/product-detail'),
    publish: questTarget('image_to_video', '/image-to-video'),
  };

  return (
    <div className="landing-page" data-route-stage>
      <LandingHero
        toolEntries={toolEntries}
        questTargets={questTargets}
      />
    </div>
  );
}
