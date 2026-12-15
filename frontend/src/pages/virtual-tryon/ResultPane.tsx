import { SectionCard } from './components';
import {
  VT_NOTICE,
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
 * 右栏：只读配置摘要 + 能力未接入说明。
 *
 * 后端没有 `virtual_tryon` 能力，也没有结果 / 历史接口，因此这里不摆放
 * 结果卡、示例视频或「生成中」骨架 —— 那些都会让用户误以为提交后能出图。
 * 能力接入后，结果区再从 `ToolResultPane` / 结果画廊接入。
 */
export function ResultPane({ controller }: ResultPaneProps) {
  const { capability, summary } = controller;

  return (
    <section className={VT_RESULT_PANE} data-testid="virtual-tryon-result-pane">
      <div className={VT_RESULT_HEADER}>
        <h2 className={VT_RESULT_TITLE}>本次配置</h2>
      </div>

      {capability.missing && (
        <p className={VT_NOTICE} role="status">
          万物上身生成能力尚未接入：当前可填写并校验参数，但暂不能提交、计费或出图。接入后这里会展示生成结果与历史记录。
        </p>
      )}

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

      <SectionCard title="暂缓能力">
        <ul className="m-0 grid list-none gap-1.5 p-0 text-xs leading-[18px] text-[color:var(--text-desc)]">
          <li>提交生成与积分扣费：待后端注册能力并冻结计费口径。</li>
          <li>生成结果、失败退款与历史记录：待结果接口与幂等契约就绪。</li>
          <li>参数默认值与张数区间：待能力参数表确认，页面暂按 1–4 张。</li>
        </ul>
      </SectionCard>
    </section>
  );
}

