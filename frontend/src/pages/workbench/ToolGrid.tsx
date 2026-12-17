import { Link } from 'react-router-dom';
import { CapabilityIcon } from './components';
import {
  WB_TOOL_CARD,
  WB_TOOL_COPY,
  WB_TOOL_DESC,
  WB_TOOL_GRID,
  WB_TOOL_GROUP,
  WB_TOOL_GROUP_DESC,
  WB_TOOL_GROUP_HEAD,
  WB_TOOL_GROUP_LABEL,
  WB_TOOL_ICON,
  WB_TOOL_SECTION,
  WB_TOOL_THUMB,
  WB_TOOL_TITLE,
  WB_TOOL_TITLE_EM,
  WB_TOOL_VISUAL_EMPTY,
} from './classes';
import type { ToolEntry, ToolSection } from './utils';

/**
 * 工作台全站工具目录（图文列表）。
 *
 * 能力来自后端清单的全部可见项，源工具来自前端配置，按分组排列；
 * 运营下线的能力不出现在目录里，无可用线路的标「暂不可用」且不可提交。
 */
export interface WorkbenchToolGridProps {
  sections: ToolSection[];
}

export function WorkbenchToolGrid({ sections }: WorkbenchToolGridProps) {
  return (
    <section className={WB_TOOL_SECTION} aria-label="创作工具" data-testid="workbench-tool-directory">
      {sections.map((section) => (
        <div key={section.id} className={WB_TOOL_GROUP} data-testid="workbench-tool-group">
          <div className={WB_TOOL_GROUP_HEAD}>
            <h2 className={WB_TOOL_GROUP_LABEL}>{section.label}</h2>
            {section.desc && <span className={WB_TOOL_GROUP_DESC}>{section.desc}</span>}
          </div>
          <div className={WB_TOOL_GRID} data-testid="workbench-tool-grid">
            {section.entries.map((entry) => (
              <ToolCard key={entry.key} entry={entry} />
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}

function ToolCard({ entry }: { entry: ToolEntry }) {
  const Glyph = entry.icon;
  const thumbEmpty = !entry.image && !entry.capabilityId;
  const body = (
    <>
      <span className={`${WB_TOOL_THUMB}${thumbEmpty ? ` ${WB_TOOL_VISUAL_EMPTY}` : ''}`}>
        {entry.image ? (
          <img src={entry.image} alt={`${entry.name}示例`} loading="lazy" />
        ) : Glyph ? (
          <Glyph size={26} aria-hidden />
        ) : entry.capabilityId ? (
          <CapabilityIcon id={entry.capabilityId} size={26} />
        ) : null}
      </span>
      <span className={WB_TOOL_COPY}>
        <span className={WB_TOOL_TITLE}>
          <span className={WB_TOOL_ICON}>
            {entry.iconSrc ? (
              <img src={entry.iconSrc} alt="" aria-hidden />
            ) : Glyph ? (
              <Glyph size={18} aria-hidden />
            ) : entry.capabilityId ? (
              <CapabilityIcon id={entry.capabilityId} size={18} />
            ) : null}
          </span>
          <strong data-testid="workbench-tool-title">{entry.name}</strong>
          {entry.badges.map((badge) => (
            <em className={WB_TOOL_TITLE_EM} key={badge}>
              {badge}
            </em>
          ))}
        </span>
        <span className={WB_TOOL_DESC} title={entry.summary}>
          {entry.summary}
        </span>
      </span>
    </>
  );

  return entry.disabled ? (
    <button
      type="button"
      className={WB_TOOL_CARD}
      disabled
      title={entry.title}
      data-testid="workbench-tool-card"
    >
      {body}
    </button>
  ) : (
    <Link
      className={WB_TOOL_CARD}
      to={entry.to}
      title={entry.title}
      data-testid="workbench-tool-card"
    >
      {body}
    </Link>
  );
}
