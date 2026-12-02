import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { AdminPageRoot, PageHeader } from './blocks';

export { TabsContent };

export function AdminPage({
  title,
  description,
  actions,
  tabs,
  className,
  hideHeader = false,
  children,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  tabs?: ReactNode;
  className?: string;
  hideHeader?: boolean;
  children: ReactNode;
}) {
  // 页面起手式的节奏由本组件持有：页头自带 pb-4，页签区与内容同为 16px ——
  // 三段等距，页面不必再自己调 margin。
  return (
    <AdminPageRoot className={className}>
      {!hideHeader && <PageHeader title={title} description={description} actions={actions} />}
      {tabs && <div className="mb-4">{tabs}</div>}
      {children}
    </AdminPageRoot>
  );
}

export function AdminTabs({
  value,
  onValueChange,
  items,
  ariaLabel,
  className,
  children,
}: {
  value: string;
  onValueChange: (value: string) => void;
  items: ReadonlyArray<{ value: string; label: ReactNode }>;
  ariaLabel?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Tabs value={value} onValueChange={onValueChange} className={cn('gap-3', className)}>
      <TabsList
        aria-label={ariaLabel}
        className="h-9 w-fit gap-1 rounded-[8px] border border-border bg-card p-1"
      >
        {items.map((item) => (
          <TabsTrigger
            key={item.value}
            value={item.value}
            className="h-7 rounded-[6px] px-3 text-[13px] font-medium text-ink-soft data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
          >
            {item.label}
          </TabsTrigger>
        ))}
      </TabsList>
      {children}
    </Tabs>
  );
}
