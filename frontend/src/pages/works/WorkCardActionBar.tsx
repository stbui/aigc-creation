import { Download, Eye, Sparkles, Trash2 } from 'lucide-react';

import { WorkCardAction } from './WorkCardAction';
import {
  WK_HOVER_ACTIONS,
  WK_HOVER_ACTIONS_PLACEHOLDER,
  WK_HOVER_ACTIONS_VIDEO,
  WK_HOVER_BOTTOM,
  WK_HOVER_BOTTOM_VIDEO,
  WK_HOVER_TOP,
} from './worksClasses';

/**
 * 作品卡 hover / 聚焦浮层：顶部「再来一张」，底部查看 / 下载 / 删除。
 *
 * 无产出的任务只能删除 —— 不显示一个实际不会下载任何文件的「下载」。
 */
export interface WorkCardActionBarProps {
  canReuse: boolean;
  /** 「再来一张」的目标工具页；有产出能力时必传 */
  reuseTo?: string;
  canPreview: boolean;
  canDownload: boolean;
  onPreview: () => void;
  onDownload: () => void;
  onRemove: () => void;
  /** 视频卡：操作收到顶部一行，避免压住原生播放控件 */
  video?: boolean;
}

export function WorkCardActionBar({
  canReuse,
  reuseTo,
  canPreview,
  canDownload,
  onPreview,
  onDownload,
  onRemove,
  video,
}: WorkCardActionBarProps) {
  const actionsClass = [
    WK_HOVER_ACTIONS,
    video ? WK_HOVER_ACTIONS_VIDEO : '',
    canDownload ? '' : WK_HOVER_ACTIONS_PLACEHOLDER,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <span className={actionsClass}>
      {canReuse && reuseTo && (
        <span className={WK_HOVER_TOP}>
          <WorkCardAction to={reuseTo}>
            <Sparkles size={12} data-icon="inline-start" aria-hidden="true" /> 再来一张
          </WorkCardAction>
        </span>
      )}
      <span className={`${WK_HOVER_BOTTOM}${video ? ` ${WK_HOVER_BOTTOM_VIDEO}` : ''}`}>
        {canPreview && (
          <WorkCardAction onActivate={onPreview}>
            <Eye size={12} data-icon="inline-start" aria-hidden="true" /> 查看
          </WorkCardAction>
        )}
        {canDownload && (
          <WorkCardAction onActivate={onDownload}>
            <Download size={12} data-icon="inline-start" aria-hidden="true" /> 下载
          </WorkCardAction>
        )}
        <WorkCardAction danger onActivate={onRemove}>
          <Trash2 size={12} data-icon="inline-start" aria-hidden="true" /> 删除
        </WorkCardAction>
      </span>
    </span>
  );
}
