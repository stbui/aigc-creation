import { useMemo } from 'react';
import type { CapabilityDef, CapabilityGroup } from '../../types/api';
import { SOURCE_TOOL_GROUPS } from './constants';
import { buildToolSections } from './utils';
import { useAuth, useCredits, useOverview } from './hooks';
import { WorkbenchToolGrid } from './ToolGrid';
import { WorkbenchAccountPanel } from './AccountPanel';
import { WorkbenchRecentPanel } from './RecentPanel';
import { WorkbenchDashboard } from './Dashboard';
import {
  WB_BANNER,
  WB_CONTENT,
  WB_DATA_LAYOUT,
  WB_HERO_SUB,
  WB_HERO_TEXT,
  WB_HERO_TITLE,
} from './classes';

/**
 * 工作台: 视觉与信息结构对齐线上实拍 (线上实拍/workbench)。
 *
 * 版面数值来自线上实拍 computed styles 实拍 (2026-10-17 于 1280x577 视口重拍校正,
 * 2026-10-19 于 1280x800 复验一致):
 *   内容宽 = 视口 − 侧栏 − 48 全宽无上限 (线上实拍同构, 2026-10-19 取消 1142 上限),
 *   hero 212 高 radius 16 padding 0 100px, 标题 32px/500 #000 lh20, 副标题 17px/400 #667085 lh31
 *   (文案块总高 75 = 20 + margin 24 + 31)
 *   工具目录按分组排列（能力组 + 源工具组），组内两列图文列表, 900 以下单列;
 *   条目左侧缩略图, 右侧图标 + 标题 + 描述
 *   数据区 .wb-data-layout: 2:1 双面板 + 通栏, 白底 padding 24 高 268, margin-top 16,
 *   圆角 12 (账号/创作数据) 与 16 (最近任务) — 线上实拍两面板圆角本身不一致, 按实拍保留
 *
 * 资源与差异:
 *   - hero 使用线上实拍 bannerbg.png 的本地副本; 12 张卡片示例图与菜单图标同样本地化,
 *     运行时不请求线上实拍资源
 *   - 线上实拍工作台固定 12 张电商生图/修图卡; AI 视频保留在侧栏与工具页
 *   - 线上实拍主区是内部滚动容器 (.workspace-route-content), 本地用 window 滚动
 *   - 2026-10-19: 侧栏改为自动塌缩 (2026-10-28 精确定点为 ≤1366px / ≥1367px) 的
 *     线上实拍 100px 垂直轨 (原写死 176px),
 *     hero padding 同步回归线上实拍字面值 100px (原 84px 是按 ~100px 侧栏的补偿值,
 *     在 176px 侧栏下反而偏 16px); 轨态标题 x=208 / 横排态 x=300, 与线上实拍
 *     1280/1440 实测一致; 卡片宽随容器浮动, 1280 下 178 与线上实拍相同
 *
 * 工具目录 = 后端能力清单的全部可见项 + 前端 source-tools 配置，按分组的
 * 图文列表呈现；不再受 workbenchIds 精选限制。downline 能力不出现在目录里。
 *
 * 分层（见 `docs/design/standards/frontend-module-conventions.md`）:
 * 统计请求由 useOverview 管理，工具网格 / 账号面板 / 最近任务 / 数据看板各自成组件，
 * 常量、接口、hook、纯函数分别走 `constants` / `api` / `hooks` / `utils`。
 */
export function WorkbenchPage({
  items,
  groups,
}: {
  items: CapabilityDef[];
  groups: CapabilityGroup[];
}) {
  const { token, email, openLogin } = useAuth();
  const { balance } = useCredits();
  const { store, load } = useOverview(token);

  const sections = useMemo(
    () => buildToolSections(items, groups, SOURCE_TOOL_GROUPS),
    [items, groups],
  );

  return (
    <div className={WB_CONTENT} data-testid="workbench-content">
      <section className={WB_BANNER} aria-label="工作台引导">
        <div className={WB_HERO_TEXT}>
          <h1 className={WB_HERO_TITLE}>把电商运营，组织成一条工作流</h1>
          <p className={WB_HERO_SUB}>继续你的商品内容创作，查看账号状态、任务进度和创作数据。</p>
        </div>
      </section>

      <WorkbenchToolGrid sections={sections} />

      {/* 数据区: 上排 2:1 双面板 (账号 / 最近任务), 下排通栏数据面板
          数值全部来自线上实拍样式产物 `.wb-*` (2026-10-17 提取):
          wb-data-layout      minmax(0,2fr) minmax(300px,1fr) gap16 margin 16 0
          wb-panel            #fff radius12 min-width 0
          wb-recent           radius16 (线上实拍自身圆角不一致, 按实拍保留)
          wb-account/recent/dashboard  padding 24 (窄屏 16)
          wb-panel-title      flex space-between center gap12; 按钮 12px #667085 inline-flex gap3
          wb-account-metrics  grid 1fr 1fr 1.35fr gap16; 块 #F2F4F7 radius8 padding 20 24
          wb-account th/td    th #4E5564 bg #F2F4F7 padding 9 12 fw500 / td border-bottom #EFF0F4 padding 9 12
          wb-flow-type        inline-block radius4 padding 2 7 11px/15px
          wb-jobs-list        flex column gap24 margin-top24
          wb-job              thumb 80x80 radius8 #F2F3F7 / copy flex1 / status flex 0 0 80px 14px
          wb-jobs-empty       #98A0AF center padding 100px 0 13px
          wb-dashboard-stats  repeat(6,minmax(0,1fr)) gap16 margin-top24; 块 #F2F4F7 radius8 padding24
          wb-dashboard-head   flex space-between center gap12; 首列 span = chip border #E5E7EF radius14 padding 7 12
          wb-chart-title      margin 24 0 12 font13
          wb-trend-chart      width 100% height 210 */}
      <section className={WB_DATA_LAYOUT} aria-label="账号和作品数据">
        <WorkbenchAccountPanel
          token={token}
          email={email}
          store={store}
          balance={balance}
          groups={groups}
          onRetry={load}
          onOpenLogin={openLogin}
        />
        <WorkbenchRecentPanel
          token={token}
          store={store}
          onRetry={load}
          onOpenLogin={openLogin}
        />
      </section>

      <WorkbenchDashboard
        token={token}
        store={store}
        onRetry={load}
        onOpenLogin={openLogin}
      />
    </div>
  );
}
