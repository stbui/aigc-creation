import { CLONE_DEGREES, type CloneDegree } from './constants';
import { SectionCard, ToggleGroup, ToggleGroupItem } from './components';
import {
  VC_DEGREE_DESC,
  VC_DEGREE_DOT,
  VC_DEGREE_OPTION,
  VC_DEGREE_OPTIONS,
  VC_DEGREE_TITLE,
} from './viralCloneClasses';

/**
 * 复刻程度两档（独立配置卡，默认高度复刻）。
 *
 * 卡片外壳与标题行走 `SectionCard`；选项皮肤收在 `./viralCloneClasses` 的
 * Tailwind 类常量，JSX 只引用语义名 —— 与相邻页面的分组标题、圆角、
 * 16px 列间距才对得上。
 */
export function DegreeCard({
  degree,
  onDegreeChange,
}: {
  degree: CloneDegree;
  onDegreeChange: (value: CloneDegree) => void;
}) {
  return (
    <SectionCard title="复刻程度">
      <ToggleGroup
        type="single"
        value={degree}
        onValueChange={(value) => {
          if (value) onDegreeChange(value as CloneDegree);
        }}
        aria-label="复刻程度"
        className={VC_DEGREE_OPTIONS}
      >
        {CLONE_DEGREES.map((d) => (
          <ToggleGroupItem key={d.value} value={d.value} className={`group ${VC_DEGREE_OPTION}`}>
            <span className={VC_DEGREE_TITLE}>
              <span className={VC_DEGREE_DOT} aria-hidden />
              {d.label}
            </span>
            <span className={VC_DEGREE_DESC}>{d.desc}</span>
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </SectionCard>
  );
}
