import { useUploadLimits } from '../../context/UploadLimitsContext';

/** 页脚：版权说明。 */
export function SitemapFooter() {
  const { brand } = useUploadLimits();
  return (
    <footer className="mt-auto flex items-center justify-between border-t border-border p-6 text-xs text-muted-foreground">
      <span>© 2026 {brand.name}</span>
    </footer>
  );
}
