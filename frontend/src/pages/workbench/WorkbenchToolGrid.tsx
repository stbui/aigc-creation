import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import type { CapabilityDef } from '../../types/api';
import { WORKBENCH_ART } from './constants';
import { runtimeOf, toolPath } from './utils';
import { CapabilityIcon } from './components';
import {
  WB_TOOL_CARD,
  WB_TOOL_COPY,
  WB_TOOL_DESC,
  WB_TOOL_GRID,
  WB_TOOL_ICON,
  WB_TOOL_SECTION,
  WB_TOOL_TITLE,
  WB_TOOL_TITLE_EM,
  WB_TOOL_VISUAL,
  WB_TOOL_VISUAL_EMPTY,
} from './workbenchClasses';

/**
 * 工作台工具网格。
 *
 * 卡片全部来自后端下发的 `workbenchIds` + 能力注册表，前端不硬编码任何能力；
 * 运营下线的能力保留位置但不可点，运行时无可用线路的标「暂不可用」。
 */
export interface WorkbenchToolGridProps {
  cards: CapabilityDef[];
}

export function WorkbenchToolGrid({ cards }: WorkbenchToolGridProps) {
  return (
    <section className={WB_TOOL_SECTION} aria-label="创作工具">
      <div className={WB_TOOL_GRID} data-testid="workbench-tool-grid">
        {cards.map((c) => {
          const art = WORKBENCH_ART[c.id];
          // 运行时结论：运营下线的能力不可点，占位只在「确实走占位」时才标
          const rt = runtimeOf(c);
          const closed = c.mode === 'planned' || rt.effective === 'disabled';
          const unavailable = rt.effective === 'unavailable';
          const title =
            rt.effective === 'disabled'
              ? rt.reason || '该创作工具已下线'
              : unavailable
                ? rt.reason || '该创作工具暂时不可用'
                : undefined;
          const className = WB_TOOL_CARD;
          const body = (
            <>
              <div className={`${WB_TOOL_VISUAL}${art ? '' : ` ${WB_TOOL_VISUAL_EMPTY}`}`}>
                {art ? (
                  <img src={art.image} alt={`${c.name}示例`} loading="lazy" />
                ) : (
                  <CapabilityIcon id={c.id} size={26} />
                )}
              </div>
              <span
                className={WB_TOOL_ICON}
                style={art ? ({ '--wb-tool-icon': `url(${art.icon})` } as CSSProperties) : undefined}
              >
                {art ? <img src={art.icon} alt="" aria-hidden /> : <CapabilityIcon id={c.id} size={22} />}
              </span>
              <div className={WB_TOOL_COPY}>
                <div className={WB_TOOL_TITLE}>
                  <strong data-testid="workbench-tool-title">{c.name}</strong>
                  {c.badge && <em className={WB_TOOL_TITLE_EM}>{c.badge}</em>}
                  {c.mode === 'planned' && <em className={WB_TOOL_TITLE_EM}>规划中</em>}
                  {c.mode !== 'planned' && rt.effective === 'disabled' && (
                    <em className={WB_TOOL_TITLE_EM}>已下线</em>
                  )}
                  {c.mode !== 'planned' && rt.effective === 'unavailable' && (
                    <em className={WB_TOOL_TITLE_EM}>暂不可用</em>
                  )}
                </div>
                {/* 卡片固定高 108px, 描述单行省略; 原句走原生 tooltip 兜底 */}
                <span className={WB_TOOL_DESC} title={c.summary}>
                  {c.summary}
                </span>
              </div>
            </>
          );
          // 不可用的能力没有目标路由, 保留原生按钮的 disabled 语义。
          return closed ? (
            <button key={c.id} type="button" className={className} disabled title={title} data-testid="workbench-tool-card">
              {body}
            </button>
          ) : (
            <Link key={c.id} className={className} to={toolPath(c.id)} title={title} data-testid="workbench-tool-card">
              {body}
            </Link>
          );
        })}
      </div>
    </section>
  );
}
