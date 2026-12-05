import { Link } from 'react-router-dom';
import { useUploadLimits } from '../../context/UploadLimitsContext';

/**
 * 顶部条：品牌 + 返回首页。
 *
 * 视觉全部来自 Tailwind 语义类与 `tokens.css` 令牌，本页不再有独占样式表。
 * 边框与次要文字用 `border-border` / `text-muted-foreground`。
 */
export function SitemapTopbar() {
  const { brand } = useUploadLimits();
  return (
    <header className="flex h-16 items-center justify-between border-b border-border px-6">
      <Link
        to="/"
        className="inline-flex items-center gap-2 text-base font-bold text-foreground no-underline"
      >
        {/* 品牌标记: 货觉AI「觉眼」logo (2026-10-19, 见 docs/brand/brand-basics.md) */}
        <img src={brand.logoUrl ?? '/brand/huojue-mark.svg'} alt={brand.name} className="block size-6 shrink-0" />
        <span>
          {brand.name}
        </span>
      </Link>
      <div className="flex items-center gap-4">
        <span className="text-xs text-muted-foreground">本页即站点索引，无需 XML</span>
        <Link to="/" className="text-[13px] text-foreground no-underline hover:text-brand">
          返回首页 ↗
        </Link>
      </div>
    </header>
  );
}
