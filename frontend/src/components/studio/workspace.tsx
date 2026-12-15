import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';

import {
  Alert,
  AlertDescription,
  AlertTitle,
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  TextAction,
} from '../../ui';
import { OutputTabsPane, type OutputTab } from '../OutputTabsPane';
import { SplitPanel } from '../SplitPanel';
import { ToolEmptyState } from '../ToolEmptyState';
import { STUDIO_BACK_LABEL, STUDIO_BACK_TO, STUDIO_PENDING_NOTICE } from './constants';
import { StudioForm, StudioPendingNotice, StudioSubmitBar } from './form';
import type { StudioSection, StudioValue, StudioValues } from './types';
import './workspace.css';

export interface StudioWorkspaceProps {
  title: string;
  help?: string;
  sections: StudioSection[];
  values: StudioValues;
  onChange: (name: string, value: StudioValue) => void;
  addFiles: (name: string, files: File[], max: number) => string[];
  removeImage: (name: string, id: string) => void;
  /** 分区内追加的自定义内容（如组合预览），键为分区 id */
  extras?: Record<string, ReactNode>;
  /** 表单未完成或张数计算的提示行 */
  hint?: string;
  count: string;
  unitCredits: number;
  submitDisabled?: boolean;
  /** 已点击生成：在表单下方说明后端未接入 */
  submitted?: boolean;
  onSubmit: () => void;
  onReset: () => void;
}

/**
 * 003-009 七页共用工作台骨架 —— 与 endorsement-image 同一套 SplitPanel 结构：
 * 左栏滚动表单 + 底部提交区，右栏「功能示例 / 创作结果」页签。
 *
 * 与基准的差异只在两处：左栏顶部保留「返回图片创作 / 新建任务」操作行
 * （endorsement-image 没有这两个交互），右栏示例页头承接原页面的标题与说明。
 *
 * 后端未接入：结果页签只有空态，示例页签只放结构占位；不建任务、不扣积分。
 */
export function StudioWorkspace({
  title,
  help,
  sections,
  values,
  onChange,
  addFiles,
  removeImage,
  extras,
  hint,
  count,
  unitCredits,
  submitDisabled = false,
  submitted = false,
  onSubmit,
  onReset,
}: StudioWorkspaceProps) {
  const [tab, setTab] = useState<OutputTab>('demo');

  return (
    <SplitPanel
      title={title}
      className="studio-workspace"
      pane={
        <aside className="flex h-full min-h-0 w-full min-w-0 flex-col gap-[var(--space-10)] max-[900px]:h-auto">
          <div className="flex shrink-0 items-center justify-between gap-3">
            <Link
              to={STUDIO_BACK_TO}
              className="text-xs text-[var(--alp-text-7)] no-underline hover:text-brand"
            >
              ← {STUDIO_BACK_LABEL}
            </Link>
            <TextAction onClick={onReset}>新建任务</TextAction>
          </div>
          <div className="relative flex min-h-0 flex-1 flex-col gap-[var(--space-10)] overflow-y-auto pr-1 max-[900px]:overflow-visible">
            <StudioPendingNotice />
            <StudioForm
              sections={sections}
              values={values}
              onChange={onChange}
              addFiles={addFiles}
              removeImage={removeImage}
              extras={extras}
            />
            {submitted ? (
              <p role="status" className="m-0 text-xs text-[color:var(--text-desc)]">
                {STUDIO_PENDING_NOTICE}，本次未创建任务、未扣积分。
              </p>
            ) : null}
          </div>
          <StudioSubmitBar
            hint={hint}
            count={count}
            unitCredits={unitCredits}
            disabled={submitDisabled}
            onSubmit={onSubmit}
          />
        </aside>
      }
    >
      <OutputTabsPane
        value={tab}
        onChange={setTab}
        generationCount={0}
        demo={<StudioExamplePanel title={title} help={help} sections={sections} />}
        results={<ToolEmptyState title="效果图预览" desc="后端能力尚未接入，提交后不会产生生成结果。" />}
      />
    </SplitPanel>
  );
}

/**
 * 右栏「功能示例」：沿用 endorsement-image 的示例页头结构（标签 + 标题 + 说明），
 * 主体只放结构占位，避免伪造生成结果。
 */
function StudioExamplePanel({
  title,
  help,
  sections,
}: {
  title: string;
  help?: string;
  sections: StudioSection[];
}) {
  return (
    <div className="flex min-h-full flex-col gap-4 rounded-[var(--radius-panel)] bg-card p-4">
      <header>
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <Badge variant="secondary">功能示例</Badge>
          <span className="text-xs text-muted-foreground">后端能力尚未接入</span>
        </div>
        <h2 className="m-0 text-base leading-6 font-bold text-foreground">{title}</h2>
        {help ? (
          <p className="mt-1.5 mb-0 max-w-2xl text-xs leading-5 text-muted-foreground">{help}</p>
        ) : null}
      </header>

      <Card>
        <CardHeader className="gap-1">
          <CardTitle className="text-sm">示例效果</CardTitle>
          <p className="m-0 text-xs leading-5 text-muted-foreground">
            正式示例图待补充，当前仅展示结构占位。
          </p>
        </CardHeader>
        <CardContent className="p-3 pt-0">
          <div className="flex min-h-[220px] items-center justify-center rounded-lg border border-dashed border-border bg-muted/30 p-4 text-center text-xs leading-5 text-muted-foreground">
            示例占位 · 接入真实示例后替换
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="gap-1">
          <CardTitle className="text-sm">可配置项</CardTitle>
          <p className="m-0 text-xs leading-5 text-muted-foreground">本页表单分区，提交前可逐项调整。</p>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          {sections.map((section) => (
            <span
              key={section.id}
              className="rounded-full border border-border bg-muted/30 px-3 py-1 text-xs text-muted-foreground"
            >
              {section.title}
            </span>
          ))}
        </CardContent>
      </Card>

      <Alert>
        <AlertTitle>使用边界</AlertTitle>
        <AlertDescription>
          当前为界面预览，提交不会创建任务，也不会扣除积分。
        </AlertDescription>
      </Alert>
    </div>
  );
}
