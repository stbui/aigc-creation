import { useState, type ReactNode } from 'react';

import { Badge, Card, CardContent, CardHeader, CardTitle } from '../../ui';
import { OutputTabsPane, type OutputTab } from '../OutputTabsPane';
import { SplitPanel } from '../SplitPanel';
import { ToolEmptyState } from '../ToolEmptyState';
import { StudioForm, StudioSubmitBar } from './form';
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
  onSubmit?: () => void;
}

/**
 * 003-009 七页共用工作台骨架：左栏滚动表单与提交区，右栏示例 / 结果页签。
 * 示例页只展示结构，不伪造生成结果。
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
  onSubmit = () => undefined,
}: StudioWorkspaceProps) {
  const [tab, setTab] = useState<OutputTab>('demo');

  return (
    <SplitPanel
      title={title}
      className="studio-workspace"
      pane={
        <aside className="flex h-full min-h-0 w-full min-w-0 flex-col gap-[var(--space-10)] max-[900px]:h-auto">
          <div className="relative flex min-h-0 flex-1 flex-col gap-[var(--space-10)] overflow-y-auto pr-1 max-[900px]:overflow-visible">
            <StudioForm
              sections={sections}
              values={values}
              onChange={onChange}
              addFiles={addFiles}
              removeImage={removeImage}
              extras={extras}
            />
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
        results={<ToolEmptyState title="效果图预览" desc="暂无生成结果。" />}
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
            本页可配置内容一览。
          </p>
        </CardHeader>
        <CardContent className="p-3 pt-0">
          <div className="flex min-h-[220px] items-center justify-center rounded-lg border border-dashed border-border bg-muted/30 p-4 text-center text-xs leading-5 text-muted-foreground">
            示例区域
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
    </div>
  );
}
