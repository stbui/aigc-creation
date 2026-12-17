import { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { Button, cn, Popover, PopoverContent, PopoverTrigger } from '../ui';
import { CapabilityIcon } from './SideRail';
import type { NavCategory, NavCategoryId } from './studioNav';
import { AH_TOPNAV, AH_TOPNAV_DROPDOWN, AH_TOPNAV_ITEM, AH_TOPNAV_ITEM_ROW } from './appHeaderClasses';

export interface CategoryNavProps {
  categories: NavCategory[];
  activeCategory: NavCategoryId;
  onSelectCategory: (id: NavCategoryId) => void;
}

export function CategoryNav({ categories, activeCategory, onSelectCategory }: CategoryNavProps) {
  const { pathname } = useLocation();
  const [preview, setPreview] = useState<NavCategoryId | null>(null);
  const closeTimer = useRef<number | undefined>(undefined);
  const panel = useRef<HTMLDivElement>(null);
  const keyboard = useRef(false);

  const cancelClose = () => window.clearTimeout(closeTimer.current);
  useEffect(() => {
    setPreview(null);
    return () => window.clearTimeout(closeTimer.current);
  }, [pathname]);

  // 浮层挂在 portal，留出从分类移入浮层的时间。
  function scheduleClose() {
    cancelClose();
    closeTimer.current = window.setTimeout(() => {
      if (!panel.current?.contains(document.activeElement)) setPreview(null);
    }, 160);
  }

  function select(id: NavCategoryId) {
    cancelClose();
    setPreview(null);
    onSelectCategory(id);
  }

  return (
    <nav className={AH_TOPNAV} data-testid="app-topnav" aria-label="创作分类">
      {categories.map(({ id, label, items }) => (
        <Popover
          key={id}
          open={preview === id}
          onOpenChange={(open) => {
            if (!open) setPreview((current) => current === id ? null : current);
          }}
        >
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className={AH_TOPNAV_ITEM}
              aria-pressed={activeCategory === id}
              onMouseEnter={() => {
                cancelClose();
                keyboard.current = false;
                setPreview(id);
              }}
              onMouseLeave={scheduleClose}
              onClick={(event) => {
                event.preventDefault();
                select(id);
              }}
              onKeyDown={(event) => {
                if (event.key !== 'ArrowDown') return;
                event.preventDefault();
                cancelClose();
                keyboard.current = true;
                if (preview === id) panel.current?.querySelector('a')?.focus();
                else setPreview(id);
              }}
            >
              {label}
              <ChevronDown data-icon="inline-end" aria-hidden="true" />
            </Button>
          </PopoverTrigger>
          <PopoverContent
            ref={panel}
            aria-label={label}
            align="start"
            sideOffset={10}
            collisionPadding={12}
            className={cn(AH_TOPNAV_DROPDOWN, items.length > 10 && 'grid-cols-2')}
            onMouseEnter={cancelClose}
            onMouseLeave={scheduleClose}
            onOpenAutoFocus={(event) => {
              event.preventDefault();
              if (keyboard.current) panel.current?.querySelector('a')?.focus();
            }}
            onCloseAutoFocus={(event) => {
              if (!keyboard.current) event.preventDefault();
            }}
          >
            {items.length === 0 && (
              <span className="px-3 py-2 text-sm text-[color:var(--text-muted)]">暂无可用工具</span>
            )}
            {items.map(({ id: itemId, label: name, to, icon: Icon }) => (
              <Link
                key={to}
                className={AH_TOPNAV_ITEM_ROW}
                to={to}
                aria-current={pathname === to ? 'page' : undefined}
                onClick={() => select(id)}
              >
                {Icon ? <Icon size={18} /> : <CapabilityIcon id={itemId} size={18} />}
                {name}
              </Link>
            ))}
          </PopoverContent>
        </Popover>
      ))}
    </nav>
  );
}
