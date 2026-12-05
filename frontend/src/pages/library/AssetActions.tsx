import { Download, Ellipsis, Eye, Sparkles, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { MEDIA_ACTION, MEDIA_ACTION_DANGER } from '../../components/mediaActionClasses';

import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from './components';

/**
 * 素材卡 hover / 键盘聚焦 / 触屏时的底部操作区。
 *
 * 与右键菜单（`LibraryAssetMenu`）同源，但不完全等价：这里「查看」始终打开
 * 原图地址，而「查看大图」需要素材参与大图查看器（视频不参与）。
 */
export interface LibraryAssetActionsProps {
  canReuse: boolean;
  /** 删除按钮的无障碍文案（生成图会连带删除作品记录） */
  deleteLabel: string;
  onOpenOriginal: () => void;
  onDownload: () => void;
  /** 「再来一张」的目标工具页；有可复用能力时传入 */
  reuseTo?: string;
  onRemove: () => void;
}

export function LibraryAssetActions({
  canReuse,
  deleteLabel,
  onOpenOriginal,
  onDownload,
  reuseTo,
  onRemove,
}: LibraryAssetActionsProps) {
  return (
    <>
      <div className="pointer-events-none absolute inset-0 z-[4] hidden items-end justify-end gap-1.5 p-2 opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:hover)]:flex">
        <Button
          variant="ghost"
          size="sm"
          className={MEDIA_ACTION}
          aria-label="查看原图地址"
          title="查看原图（新标签页打开原图）"
          onClick={onOpenOriginal}
        >
          <Eye className="size-3 shrink-0" data-icon="inline-start" aria-hidden="true" />
          <span>查看</span>
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className={MEDIA_ACTION}
          aria-label="下载素材"
          title="下载素材"
          onClick={onDownload}
        >
          <Download className="size-3 shrink-0" data-icon="inline-start" aria-hidden="true" />
          <span>下载</span>
        </Button>
        {canReuse && reuseTo && (
          <Button asChild variant="ghost" size="sm" className={MEDIA_ACTION}>
            <Link to={reuseTo}>
              <Sparkles className="size-3 shrink-0" data-icon="inline-start" aria-hidden="true" />
              <span>再来一张</span>
            </Link>
          </Button>
        )}
        <Button
          variant="ghost"
          size="sm"
          className={`${MEDIA_ACTION} ${MEDIA_ACTION_DANGER} flex-none px-2`}
          aria-label={deleteLabel}
          title="删除素材"
          onClick={onRemove}
        >
          <Trash2 className="size-3" aria-hidden="true" />
        </Button>
      </div>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="absolute top-2.5 right-2.5 z-[4] size-8 rounded-full border border-[var(--media-action-border)] bg-[var(--media-action-bg)] text-card shadow-[var(--shadow-1)] backdrop-blur-sm hover:bg-[var(--media-action-hover)] [@media(hover:hover)]:hidden"
            aria-label="更多素材操作"
            title="更多操作"
          >
            <Ellipsis data-icon="inline-start" aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" sideOffset={6}>
          <DropdownMenuGroup>
            <DropdownMenuItem onSelect={onOpenOriginal}>
              <Eye data-icon="inline-start" aria-hidden="true" />
              查看
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={onDownload}>
              <Download data-icon="inline-start" aria-hidden="true" />
              下载
            </DropdownMenuItem>
            {canReuse && reuseTo && (
              <DropdownMenuItem asChild>
                <Link to={reuseTo}>
                  <Sparkles data-icon="inline-start" aria-hidden="true" />
                  再来一张
                </Link>
              </DropdownMenuItem>
            )}
            <DropdownMenuItem onSelect={onRemove} className="text-[color:var(--danger-text)]">
              <Trash2 data-icon="inline-start" aria-hidden="true" />
              {deleteLabel}
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
