import type { CSSProperties } from 'react';
import {
  WK_ACTION,
  WK_ACTION_DANGER,
  WK_CAPTION,
  WK_CAPTION_NAME,
  WK_CAPTION_TIME,
  WK_CARD,
  WK_CARD_SELECTED,
  WK_CHECK,
  WK_CHECK_INPUT,
  WK_CHECK_SPAN,
  WK_MEDIA,
  WK_MEDIA_VIDEO,
  WK_PLACEHOLDER_VIDEO,
} from './classes';
import { Check } from 'lucide-react';

import { assetSrc, assetThumbSrc } from './api';
import { ResultMedia, WorkImage } from './components';
import { capabilityById, capabilityName, formatCreatedAt, taskModality, toolPath } from './utils';
import { WorkCardActionBar } from './CardActionBar';
import { WorkCardPlaceholder } from './CardPlaceholder';
import { isPresignedUrl } from './utils';
import type { Task } from '../../types/api';

/**
 * 我的作品 · 单张作品卡。
 *
 * 媒体形态：已出图的图片点开大图查看器，视频给原生播放器（不能被 `<button>`
 * 包住）；无产出任务显示占位卡，可删除 / 失败可重试。卡片只负责展示与转发
 * 事件，删除确认、下载、重试都留在页面。
 */
export interface WorkCardProps {
  task: Task;
  style?: CSSProperties;
  selected: boolean;
  /** 首屏前两张：不懒加载 */
  priority?: boolean;
  /** 在大图查看器里的下标；-1 = 视频 / 无产出，不参与翻页 */
  lightboxIndex: number;
  retrying: boolean;
  onToggleSelect: (id: string) => void;
  onPreview: (index: number) => void;
  onRetry: (task: Task) => void;
  onDownload: (task: Task) => void;
  onRemove: (id: string) => void;
}

export function WorkCard({
  task,
  style,
  selected,
  priority,
  lightboxIndex,
  retrying,
  onToggleSelect,
  onPreview,
  onRetry,
  onDownload,
  onRemove,
}: WorkCardProps) {
  const capability = capabilityById(task.capability);
  const fullUrl = task.outputAsset ? assetSrc(task.outputAsset) : undefined;
  const isVideo = taskModality(task) === 'video';
  // 网格只显示缩略图；点开查看器 / 下载仍走完整地址 (lightboxItems / downloadSelected)
  const src = isVideo ? fullUrl : (assetThumbSrc(task.outputAsset, 640, true) ?? fullUrl);
  const hasOutput = Boolean(src);
  const canPreview = hasOutput && lightboxIndex >= 0;
  /** 图片卡按产出自然比例展示，与素材库一致；缺尺寸时回落到方形 */
  const coverRatio =
    task.outputAsset?.width && task.outputAsset?.height
      ? `${task.outputAsset.width} / ${task.outputAsset.height}`
      : undefined;

  return (
    <article
      style={style}
      className={selected ? WK_CARD_SELECTED : WK_CARD}
      data-testid="work-card"
    >
      <div className={`${WK_MEDIA}${isVideo ? ` ${WK_MEDIA_VIDEO}` : ''}`}>
        {src ? (
          isVideo ? (
            <ResultMedia
              url={src}
              assetId={task.outputAsset?.id}
              modality="video"
              // 视频没有容器元数据可写, 显式标识只能由播放器侧补 (图片已烙进像素)
              aigc={task.outputAsset?.aigc}
              alt={capabilityName(task.capability)}
            />
          ) : (
            <WorkImage
              src={src}
              assetId={task.outputAsset?.id}
              cloud={isPresignedUrl(src)}
              alt={capabilityName(task.capability)}
              ratio={coverRatio}
              priority={priority}
              onOpen={() => {
                if (canPreview) onPreview(lightboxIndex);
              }}
            />
          )
        ) : (
          <WorkCardPlaceholder
            task={task}
            capability={capability}
            video={isVideo}
            retrying={retrying}
            onRetry={() => onRetry(task)}
          />
        )}

        <WorkCardActionBar
          canReuse={hasOutput}
          reuseTo={hasOutput ? toolPath(task.capability) : undefined}
          canPreview={canPreview}
          canDownload={hasOutput}
          video={isVideo}
          onPreview={() => onPreview(lightboxIndex)}
          onDownload={() => onDownload(task)}
          onRemove={() => onRemove(task.id)}
        />
      </div>

      {/* 没有产出的生成中任务不能勾选: 下载的是文件, 不能把「任务」当成作品选中 */}
      {hasOutput && (
        <label className={WK_CHECK} onClick={(event) => event.stopPropagation()}>
          <input
            type="checkbox"
            className={WK_CHECK_INPUT}
            checked={selected}
            onChange={() => onToggleSelect(task.id)}
          />
          <span className={WK_CHECK_SPAN}>{selected && <Check size={11} />}</span>
        </label>
      )}

      <div className={WK_CAPTION}>
        <span className={WK_CAPTION_NAME}>{capabilityName(task.capability)}</span>
        <small className={WK_CAPTION_TIME}>{formatCreatedAt(task.createdAt)}</small>
      </div>
    </article>
  );
}
