import { Columns2, Hand, Square } from 'lucide-react';

import { cn } from '../../ui';
import type { WatermarkMaskTool } from './components';
import { RD_TOOL_ACTIVE, RD_TOOL_BTN, RD_TOOL_DIVIDER } from '../../components/redrawClasses';

interface ToolbarProps {
  tool: WatermarkMaskTool;
  onToolChange: (tool: WatermarkMaskTool) => void;
}

const TOOLBAR =
  'mt-3 inline-flex max-w-full items-center gap-1 rounded-lg border border-border bg-card p-1 shadow-[var(--shadow-2)]';

const TOOL_BTN = cn(RD_TOOL_BTN, 'h-9 justify-center px-2! focus-visible:outline-brand');

/** 画布工具栏：抓手 / 对比（未出结果时禁用）/ 框选。 */
export function Toolbar({ tool, onToolChange }: ToolbarProps) {
  return (
    <div className={TOOLBAR} role="toolbar" aria-label="水印标注工具" data-testid="redraw-toolbar">
      <button
        type="button"
        className={cn(TOOL_BTN, tool === 'hand' && RD_TOOL_ACTIVE)}
        aria-pressed={tool === 'hand'}
        title="抓手 (H)"
        onClick={() => onToolChange('hand')}
      >
        <Hand size={13} />
        抓手
      </button>
      <button type="button" className={TOOL_BTN} title="对比" disabled aria-pressed={false}>
        <Columns2 size={13} />
        对比
      </button>
      <span aria-hidden="true" className={RD_TOOL_DIVIDER} />
      <button
        type="button"
        className={cn(TOOL_BTN, tool === 'rect' && RD_TOOL_ACTIVE)}
        aria-pressed={tool === 'rect'}
        title="框选 (R)"
        onClick={() => onToolChange('rect')}
      >
        <Square size={13} />
        框选
      </button>
    </div>
  );
}
