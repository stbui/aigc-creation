import { useMemo, useState } from 'react';

import { BIZ_CARDS, CASE_GROUPS, TOOL_ENTRIES, type LandingPackageTab } from './constants';
import { useCapabilities, useDocumentMeta, useLandingCatalog } from './hooks';
import { isCapabilityVisible } from './utils';
import { LandingHeader } from './LandingHeader';
import { LandingCases } from './LandingCases';
import { LandingCta } from './LandingCta';
import { LandingFeatures } from './LandingFeatures';
import { LandingFlow } from './LandingFlow';
import { LandingFooter } from './LandingFooter';
import { LandingHero } from './LandingHero';
import { LandingPackages } from './LandingPackages';
import { LandingScenes } from './LandingScenes';
import { LandingTools } from './LandingTools';
import './style.css';

/**
 * 营销首页。
 *
 * 结构：深色首屏与能力胶片 → 核心场景 → 修图工具 → 三步流程 → 案例墙
 * → 套餐与积分 → 产品特性 → 底部行动区。商业数据仍全部走后端接口，
 * 页面只负责视觉编排与能力可见性过滤。
 *
 * 与线上实拍的关系: 版面不再是逐像素复刻, 但商业内容 (套餐价目 / 案例图 / 客户 logo)
 * 仍来自 `frontend/public/landing/` 自托管资源; 价目、能力清单、活动一律读后端接口,
 * 页面不写死任何价格或能力数量。品牌标识保留本项目自有 (货觉AI)。
 *
 * 板块拆分见 `docs/design/standards/frontend-module-conventions.md`：`LandingHero` / `LandingScenes` /
 * `LandingTools` / `LandingFlow` / `LandingCases` / `LandingPackages`（三个页签分别
 * `LandingPlanGrid` / `LandingAddonGrid` / `LandingCampaignGrid`）/ `LandingFeatures` /
 * `LandingCta` / `LandingFooter`；价目与活动取数落 `hooks.ts` 的 `useLandingCatalog`，
 * 可见能力过滤与页签状态仍留在本文件。
 */
export function LandingPage() {
  useDocumentMeta(
    '货觉AI · 电商视觉创作平台',
    '上传商品图，生成能上架的图。商品主图、详情页、营销视觉，一站生成。',
  );
  const { data: capabilityData } = useCapabilities();
  const [pkgTab, setPkgTab] = useState<LandingPackageTab>('sub');
  const { campaigns, addons, addonsState, plans, plansState } = useLandingCatalog();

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
    <div className="landing-page -mx-6 -mt-6 -mb-8 box-border w-auto max-[900px]:-mx-4 max-[900px]:-mt-4 max-[900px]:-mb-6 max-[640px]:-mx-3 max-[640px]:-mt-[14px] max-[640px]:-mb-5 max-[480px]:-mx-2.5 max-[480px]:-mt-3 max-[480px]:-mb-4" data-route-stage>
      <LandingHeader />

      <LandingHero totalCapabilities={totalCapabilities} primaryTo={primaryTo} />

      <div className="landing-marquee" aria-hidden="true">
        <div className="landing-marquee-track">
          {['商品主图', '详情长图', '爆款复刻', '局部重绘', '一键抠图', '产品精修', '智能扩图', '商品换色'].map((item) => (
            <span key={item}>{item}</span>
          ))}
          {['商品主图', '详情长图', '爆款复刻', '局部重绘', '一键抠图', '产品精修', '智能扩图', '商品换色'].map((item) => (
            <span key={`repeat-${item}`}>{item}</span>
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
