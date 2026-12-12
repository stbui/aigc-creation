import { useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';

import { TOOL_ENTRIES } from './constants';
import { useAuth, useCapabilities, useDocumentMeta } from './hooks';
import { isCapabilityVisible } from './utils';
import { LandingHero } from './Hero';
import './style.css';
import { consumePendingLandingTarget } from './ProtectedLink';

/**
 * 单屏世界入口「万象工坊 · 云上画境」：页面不再纵向滚动，
 * 所有去处收进一幅云上画境。各条法门仍按当前境况显隐，
 * 入境后的去向也继续保留。仅设计桌面端。
 */
export function LandingPage() {
  const navigate = useNavigate();
  const { token } = useAuth();
  useDocumentMeta('万象工坊 · 云上画境', '写下一句想象，让画面从云上落到眼前。');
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
  return (
    <div className="landing-page" data-route-stage>
      <LandingHero toolEntries={toolEntries} />
    </div>
  );
}
