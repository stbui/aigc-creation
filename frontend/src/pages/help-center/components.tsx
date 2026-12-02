import type { ReactNode } from 'react';
import { ArrowRight, Search, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button, Card, CardContent, Input } from '../../ui';

export function HelpSearch({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <div className="relative mx-auto w-full max-w-[620px]">
      <Search
        className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-[color:var(--text-muted)]"
        aria-hidden
      />
      <Input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="搜索问题，例如：积分、上传、登录"
        aria-label="搜索帮助内容"
        className="h-12 rounded-[var(--radius-pill)] border-border bg-card pl-12 pr-5 text-sm shadow-[var(--shadow-2)]"
      />
    </div>
  );
}

export function HelpCategoryCard({
  icon: Icon,
  label,
  description,
  active,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  description: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`group flex min-h-[116px] flex-col items-start gap-3 rounded-[var(--radius-card)] border p-4 text-left transition-[border-color,box-shadow,transform] hover:-translate-y-0.5 hover:shadow-[var(--shadow-card)] ${
        active
          ? 'border-[var(--brand)] bg-brand-bg shadow-[var(--shadow-brand-1)]'
          : 'border-border bg-card'
      }`}
    >
      <span
        className={`flex size-9 items-center justify-center rounded-[var(--radius-control)] ${
          active ? 'bg-brand text-[color:var(--on-brand)]' : 'bg-surface text-brand'
        }`}
      >
        <Icon className="size-[18px]" aria-hidden />
      </span>
      <span>
        <span className="block text-sm font-semibold text-[color:var(--text-strong)]">{label}</span>
        <span className="mt-1 block text-xs leading-5 text-[color:var(--text-muted)]">{description}</span>
      </span>
    </button>
  );
}

export function HelpFaqItem({ question, answer }: { question: string; answer: string }) {
  return (
    <details className="group border-b border-border last:border-b-0">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-sm font-semibold text-[color:var(--text-strong)] marker:hidden [&::-webkit-details-marker]:hidden">
        <span>{question}</span>
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-surface text-muted-foreground transition-transform group-open:rotate-90">
          <ArrowRight className="size-4" aria-hidden />
        </span>
      </summary>
      <p className="pb-4 pr-10 text-sm leading-7 text-[color:var(--text-body)]">{answer}</p>
    </details>
  );
}

export function HelpContactCard({ children }: { children: ReactNode }) {
  return (
    <Card className="border-brand/15 bg-brand-bg/60 shadow-none">
      <CardContent className="flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
        <div className="min-w-0">{children}</div>
        <Button asChild variant="default" className="shrink-0">
          <Link to="/tickets?type=consultation&compose=1">提交问题</Link>
        </Button>
      </CardContent>
    </Card>
  );
}
