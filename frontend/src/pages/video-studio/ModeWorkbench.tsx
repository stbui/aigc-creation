import { ActionMode } from './ActionMode';
import { CloneMode } from './CloneMode';
import { DepthMode } from './DepthMode';
import { DigitalHumanMode } from './DigitalHumanMode';
import { ImageMode } from './ImageMode';
import type { ModeWorkbenchProps } from './modeShared';

/** 各模式页签的工作台（静态交互）。 */
export function ModeWorkbench(props: ModeWorkbenchProps) {
  switch (props.tab) {
    case '图片生成':
      return <ImageMode {...props} />;
    case '视频复刻':
      return <CloneMode {...props} />;
    case '动作控制':
      return <ActionMode {...props} />;
    case '数字人':
      return <DigitalHumanMode {...props} />;
    case '深度视频':
      return <DepthMode {...props} />;
    default:
      return null;
  }
}
