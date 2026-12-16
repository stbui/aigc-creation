import { SectionCard } from './components';
import {
  VT_RESULT_HEADER,
  VT_RESULT_PANE,
  VT_RESULT_TITLE,
  VT_SUMMARY,
  VT_SUMMARY_LABEL,
  VT_SUMMARY_VALUE,
} from './classes';
import type { VirtualTryonController } from './hooks';

interface ResultPaneProps {
  controller: VirtualTryonController;
}

/**
 * 右栏：只读当前配置摘要。
 */
export function ResultPane({ controller }: ResultPaneProps) {
  const { summary } = controller;

  return (
    <section className={VT_RESULT_PANE} data-testid="virtual-tryon-result-pane">
      <div className={VT_RESULT_HEADER}>
        <h2 className={VT_RESULT_TITLE}>本次配置</h2>
      </div>

      <SectionCard title="参数摘要">
        <dl className={VT_SUMMARY} data-testid="virtual-tryon-summary">
          {summary.map((item) => (
            <div key={item.label} className="contents">
              <dt className={VT_SUMMARY_LABEL}>{item.label}</dt>
              <dd className={VT_SUMMARY_VALUE}>{item.value}</dd>
            </div>
          ))}
        </dl>
      </SectionCard>
    </section>
  );
}

