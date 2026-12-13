import { useEffect } from 'react';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '../ui';
import type { LucideIcon } from 'lucide-react';
import { IC_ICON_GAP, IC_ITEM, IC_ITEM_DANGER, IC_MENU, IC_SEP } from './imageContextMenuClasses';

/**
 * 图片右键菜单 (2026-10-22)。
 *
 * 用途: 在生成图上点右键, 直接「查看大图 / 用作参考图 / 复制地址 / 下载 / 删除」,
 * 不用先点开大图再一个个找按钮。目前只接在自由创作页 (用户明确先只做这一处),
 * 因此不放进全局 App, 由下拉菜单挂载到 body 上。
 *
 * 三条实现约束:
 *   1. **portal 到 body**: 结果网格是 `overflow-y: auto` 的滚动容器,
 *      菜单留在原位置会被裁切; portal 之后也不会被 `.pk-workspace` 的高度限制。
 *   2. **坐标夹进视口**: 右边缘/下边缘右键时菜单会自动往回收, 而不是溢出屏幕。
 *   3. **键盘可用**: ↑/↓ 移动, Enter 执行, Esc 关闭; 点空白 / 滚动 / 缩放窗口也关闭
 *      —— 菜单浮在固定位置, 页面一动它就不该还停在那儿。
 *
 * 不做「右键菜单里再嵌子菜单」: 这组动作是线性的, 嵌套只会让点击路径变长。
 */
export interface ImageMenuItem {
  key: string;
  label: string;
  icon?: LucideIcon;
  /** 破坏性动作 (删除): 文字标红, 与其它项之间画分隔线 */
  danger?: boolean;
  /** 在该项上方画一条分隔线 */
  divider?: boolean;
  onSelect: () => void;
}

interface ImageContextMenuProps {
  /** 右键位置 (视口坐标, 即 clientX / clientY) */
  x: number;
  y: number;
  items: ImageMenuItem[];
  onClose: () => void;
}

export function ImageContextMenu({ x, y, items, onClose }: ImageContextMenuProps) {
  useEffect(() => {
    window.addEventListener('scroll', onClose, true);
    window.addEventListener('resize', onClose);
    return () => {
      window.removeEventListener('scroll', onClose, true);
      window.removeEventListener('resize', onClose);
    };
  }, [onClose]);
  return (
    <DropdownMenu
      open
      modal={false}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DropdownMenuTrigger asChild>
        <span
          aria-hidden="true"
          tabIndex={-1}
          className="pointer-events-none fixed size-0"
          style={{ left: x, top: y }}
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        loop
        align="start"
        collisionPadding={8}
        sideOffset={0}
        className={IC_MENU}
        data-testid="image-context-menu"
        aria-label="图片操作"
        aria-labelledby={undefined}
        onContextMenu={(event) => event.preventDefault()}
        onKeyDown={(event) => event.stopPropagation()}
      >
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <DropdownMenuGroup key={item.key}>
              {item.divider && <DropdownMenuSeparator className={IC_SEP} />}
              <DropdownMenuItem
                data-testid="image-context-item"
                className={item.danger ? `${IC_ITEM} ${IC_ITEM_DANGER}` : IC_ITEM}
                onSelect={item.onSelect}
              >
                {Icon ? <Icon size={15} /> : <span className={IC_ICON_GAP} />}
                <span>{item.label}</span>
              </DropdownMenuItem>
            </DropdownMenuGroup>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
