import { CheckCircle2, CircleDashed, XCircle } from 'lucide-react';
import { ToneBadge } from './components';
import type { ReadinessStep, StorageBackendRow } from './types';
import { cn, readinessSteps, vendorLabel } from './utils';

function StepIcon({ state }: { state: ReadinessStep['state'] }) {
  if (state === 'done') return <CheckCircle2 className="size-4 text-success-text" aria-hidden />;
  if (state === 'failed') return <XCircle className="size-4 text-destructive" aria-hidden />;
  return <CircleDashed className="size-4 text-ink-300" aria-hidden />;
}

const STEP_STATE: Record<ReadinessStep['state'], { label: string; className: string }> = {
  done: { label: '已完成', className: 'text-success-text' },
  failed: { label: '未通过', className: 'text-destructive' },
  pending: { label: '待处理', className: 'text-ink-faint' },
};

/**
 * 云端启用路径的内容区（配置参考 → 云端启用）。
 *
 * 把状态接口的四个事实翻译成可执行步骤；外层由参考页签承载，不再自带面板。
 */
export function StorageReadinessContent({ row }: { row: StorageBackendRow | undefined }) {
  if (!row) {
    return <p className="text-[12px] leading-5 text-muted-foreground">云对象存储尚未出现在状态接口中，刷新后重试。</p>;
  }

  const steps = readinessSteps(row);
  const done = steps.filter((step) => step.state === 'done').length;
  const vendor = vendorLabel(row.config.values);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[12px] leading-4 text-muted-foreground">
          四步完成后，新上传才会写入云端；历史素材不受影响。
        </p>
        <div className="flex items-center gap-2">
          {vendor && <ToneBadge tone="neutral">{vendor}</ToneBadge>}
          <ToneBadge tone={done === steps.length ? 'success' : 'brand'}>
            {done} / {steps.length}
          </ToneBadge>
        </div>
      </div>

      <ol className="mt-3 flex flex-col">
        {steps.map((step, index) => {
          const state = STEP_STATE[step.state];
          return (
            <li
              key={step.key}
              data-testid="admin-storage-readiness-step"
              data-state={step.state}
              className={cn('flex gap-3', index < steps.length - 1 && 'pb-2.5')}
            >
              <span className="mt-0.5 shrink-0">
                <StepIcon state={step.state} />
              </span>
              <div
                className={cn(
                  'min-w-0 flex-1',
                  index < steps.length - 1 && 'border-b border-border-row pb-2.5',
                )}
              >
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-[13px] leading-5 font-medium text-foreground">
                    {index + 1}. {step.title}
                  </span>
                  <span className={cn('shrink-0 text-[12px] font-medium', state.className)}>
                    {state.label}
                  </span>
                </div>
                <p className="mt-0.5 text-[12px] leading-4 text-muted-foreground">{step.desc}</p>
              </div>
            </li>
          );
        })}
      </ol>

      <p className="mt-2.5 border-t border-border-row pt-2.5 text-[12px] leading-4 text-muted-foreground">
        云端配置缺失时系统会拒绝写入，不会静默回退本地盘。
      </p>
    </div>
  );
}
