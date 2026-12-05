import type { ReactNode } from 'react';
import { Activity, CircleCheck, ImagePlus } from 'lucide-react';
import {
  EnhanceIllustration,
  ExpandIllustration,
  ImageTranslateIllustration,
  LocalRedrawIllustration,
  RemoveWatermarkIllustration,
  ToolEmptyIllustration,
} from './illustrations';
import type { ComponentType } from 'react';
import { StateSkeleton } from './StateViews';
import { STATE_SKELETON_BLOCK_IN_GENERATING } from './stateViewsClasses';

/**
 * 结果栏空态 —— 工具页通用能力。
 *
 * 2026-10-19 抽取。此前 ToolShell 与 5 个自建页各写一遍
 * 「插画 + 标题 + 描述 (+ 流程步骤 / 来源披露)」。
 *
 * 只抽空态，**结果栏本体不抽**：各页的结果网格结构是逐页对齐线上实拍的，
 * 强行统一会破坏复刻。
 *
 * 2026-10-20: 插画改从 `illustrations.tsx` 取，解掉与 ToolShell 的循环依赖
 * （此前此处 import ToolShell，而 ToolShell 又 import 本文件）。
 */
/**
 * 各修图工具的专属空态插画 (能力 id → 组件)。
 *
 * 未命中时回落 ToolEmptyIllustration —— 通用图仍然是兜底, 新工具页接入时
 * 不必强制先画插画, 但画了就能让空态自己说明「这是哪个工具」。
 */
const CAPABILITY_ILLUSTRATIONS: Record<string, ComponentType> = {
  remove_watermark: RemoveWatermarkIllustration,
  image_translate: ImageTranslateIllustration,
  expand: ExpandIllustration,
  enhance: EnhanceIllustration,
  local_redraw: LocalRedrawIllustration,
};

export function ToolEmptyState({
  title,
  desc,
  children,
  capability,
}: {
  title: string;
  desc?: string;
  children?: ReactNode;
  /** 能力 id: 命中专属插画映射时替换通用占位图 */
  capability?: string;
}) {
  const Illustration = (capability && CAPABILITY_ILLUSTRATIONS[capability]) || ToolEmptyIllustration;
  return (
    <div
      data-slot="tool-empty-state"
      className="flex flex-1 items-center justify-center rounded-[var(--radius-panel)] bg-card"
    >
      <div
        data-slot="tool-empty-state-content"
        className="flex min-h-[260px] w-[360px] max-w-full flex-col items-center justify-center gap-2 px-4 text-center"
      >
        <Illustration />
        <h3 className="m-0 text-sm leading-[22px] font-bold text-[color:var(--wb-text)]">
          {title}
        </h3>
        {desc && <p className="m-0 text-xs leading-5 text-[color:var(--text-desc)]">{desc}</p>}
        {children}
      </div>
    </div>
  );
}

/** 流程步骤条（配置参数 → 提交生成 → 查看结果），线上实拍结果栏空态的固定三步 */
export function ToolWorkflowSteps() {
  return (
    <div className="hidden justify-center gap-[18px] text-xs [@media(max-width:900px)]:flex [@media(max-width:900px)]:pt-3 [@media(max-width:900px)]:text-[color:var(--tool-text-3)]">
      <span className="flex items-center gap-[5px]">
        <CircleCheck size={14} /> 配置参数
      </span>
      <span className="flex items-center gap-[5px]">
        <Activity size={14} /> 提交生成
      </span>
      <span className="flex items-center gap-[5px]">
        <ImagePlus size={14} /> 查看结果
      </span>
    </div>
  );
}

/**
 * 结果栏「生成中」态 —— 2026-10-20 新增。
 *
 * 为什么必须有: 生成任务提交后, 各页都会先 `setResult(null)` 清空旧结果,
 * 于是结果栏在生成期间整块退回**空态插画**, 文案还写着
 * 「提交任务后，生成结果将在此处展示」—— 用户明明已点了生成, 却看到
 * "你还没提交"。慢模型(数秒到数十秒)下尤其刺眼, 用户会以为按钮没生效
 * 而重复点击。这属于**欺骗性 UI**, 不是单纯的观感问题。
 *
 * 本组件给出骨架占位 + 明确的进行中提示, 让"已提交 → 出图"这条链路
 * 在视觉上连续。5 个自建工具页 + ToolShell 共用同一实现。
 */
export function ToolGeneratingState({ tip = '正在生成，请稍候…' }: { tip?: string }) {
  return (
    <div
      data-testid="tool-result-generating"
      className="flex flex-1 flex-col gap-3 rounded-[var(--radius-panel)] bg-card p-4"
    >
      <StateSkeleton variant="block" count={1} className={STATE_SKELETON_BLOCK_IN_GENERATING} />
      <p className="m-0 text-center text-xs leading-5 text-[color:var(--text-desc)]">{tip}</p>
    </div>
  );
}
