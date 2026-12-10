import { useMemo, useState } from 'react';
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

import { BIZ_CARDS, CASE_GROUPS, TOOL_ENTRIES, type LandingPackageTab } from './constants';
import { useAuth, useCapabilities, useDocumentMeta, useLandingCatalog } from './hooks';
import { isCapabilityVisible } from './utils';
import { LandingHeader } from './Header';
import { LandingCases } from './Cases';
import { LandingCta } from './Cta';
import { LandingFeatures } from './Features';
import { LandingFlow } from './Flow';
import { LandingFooter } from './Footer';
import { LandingHero } from './Hero';
import { LandingPackages } from './Packages';
import { LandingScenes } from './Scenes';
import { LandingTools } from './Tools';
import './style.css';
import { consumePendingLandingTarget } from './ProtectedLink';

/**
 * 营销首页。
 *
 * 结构：深色首屏与能力胶片 → 核心场景 → 修图工具 → 三步流程 → 案例墙
 * → 套餐与积分 → 产品特性 → 底部行动区。商业数据仍全部走后端接口，
 * 页面只负责视觉编排与能力可见性过滤。
 *
 * 与线上实拍的关系: 版面不再是逐像素复刻, 但商业内容 (套餐价目 / 案例图 / 客户 logo)
 * 仍来自 `frontend/public/landing/` 自托管资源; 价目、能力清单、活动一律读后端接口,
 * 页面不写死任何价格或能力数量。品牌标识保留本项目自有名称（货觉）。
 *
 * 板块拆分见 `docs/design/standards/frontend-module-conventions.md`：`LandingHero` / `LandingScenes` /
 * `LandingTools` / `LandingFlow` / `LandingCases` / `LandingPackages`（三个页签分别
 * `LandingPlanGrid` / `LandingAddonGrid` / `LandingCampaignGrid`）/ `LandingFeatures` /
 * `LandingCta` / `LandingFooter`；价目与活动取数落 `hooks.ts` 的 `useLandingCatalog`，
 * 可见能力过滤与页签状态仍留在本文件。
 */
export function LandingPage() {
  const navigate = useNavigate();
  const { token } = useAuth();
  useDocumentMeta(
    '个人视觉创作工具',
    '从一张商品图开始，逐步完成主图、详情页与营销视觉创作。',
  );
  const { data: capabilityData } = useCapabilities();
  const [pkgTab, setPkgTab] = useState<LandingPackageTab>('sub');
  const { campaigns, addons, addonsState, plans, plansState } = useLandingCatalog();

  // 登录弹窗成功后，继续执行点击首页入口时保存的目标；目标由模块状态保存，
  // 不依赖下拉菜单或移动抽屉中的链接实例继续存活。
  useEffect(() => {
    if (!token) return;
    const target = consumePendingLandingTarget();
    if (target) navigate(target);
  }, [navigate, token]);

  /**
   * 首页入口同样跟随能力运行时状态。
   *
   * 能力清单未到达（或请求失败）时保留全部入口：首页是公开首屏，不能因为
   * 一次清单抖动就整块消失。清单到达后再把运营下线的能力隐藏。
   */
  const visibleCapabilityIds = useMemo(() => {
    if (!capabilityData) return null;
    return new Set(capabilityData.items.filter(isCapabilityVisible).map((item) => item.id));
  }, [capabilityData]);
  const bizCards = visibleCapabilityIds
    ? BIZ_CARDS.filter((card) => visibleCapabilityIds.has(card.capability))
    : BIZ_CARDS;
  const toolEntries = visibleCapabilityIds
    ? TOOL_ENTRIES.filter((entry) => visibleCapabilityIds.has(entry.capability))
    : TOOL_ENTRIES;
  /** 首屏文案里的能力数: 取运行时可见能力; 清单未到达时按 CAPABILITY_PLUGINS 声明数兜底 */
  const totalCapabilities = visibleCapabilityIds?.size ?? 17;

  // 案例分组与商品卡、工具入口同口径：运营下线的能力整组不再展示。
  const caseGroups = useMemo(
    () =>
      visibleCapabilityIds
        ? CASE_GROUPS.filter((group) => visibleCapabilityIds.has(group.capability))
        : CASE_GROUPS,
    [visibleCapabilityIds],
  );

  /** 能力清单已到达时，CTA 也必须跟随时运行时可见性，不能指向已下线工具 */
  const canUse = (capability: string) =>
    !visibleCapabilityIds || visibleCapabilityIds.has(capability);

  const primaryTo = bizCards[0]?.to ?? '/workbench';

  return (
    <div className="landing-page" data-route-stage>
      <LandingHeader />

      <LandingHero totalCapabilities={totalCapabilities} primaryTo={primaryTo} />

      <div className="landing-marquee" aria-hidden="true">
        <div className="landing-marquee-track">
          {['商品主图', '详情长图', '风格参考', '局部重绘', '一键抠图', '产品精修', '智能扩图', '商品换色'].map((item) => (
            <span key={item}>{item}</span>
          ))}
        </div>
      </div>

      <LandingScenes cards={bizCards} />

      <LandingTools entries={toolEntries} />

      <LandingFlow />

      {/* 优秀案例: 7 个分类平铺长式, 不切页签 */}
      {caseGroups.length > 0 && <LandingCases groups={caseGroups} />}

      <LandingPackages
        tab={pkgTab}
        onTabChange={setPkgTab}
        campaigns={campaigns}
        addons={addons}
        addonsState={addonsState}
        plans={plans}
        plansState={plansState}
      />

      <LandingFeatures canUse={canUse} />

      <LandingCta primaryTo={primaryTo} />

      <LandingFooter canUse={canUse} />
    </div>
  );
}
