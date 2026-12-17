import { ChevronRight, Info, Sparkles, Upload } from 'lucide-react';

import { useApp } from './hooks';
import { LocalUpload, useLocalUploads, type ModeWorkbenchProps } from './modeShared';

export function DepthMode({ onHistoryClick }: ModeWorkbenchProps) {
  const { message } = useApp();
  const videoUpload = useLocalUploads('video/mp4,video/quicktime,video/webm,video/*', 'video');

  return (
    <section className="flex h-full min-h-0 min-w-0 flex-col gap-3 overflow-y-auto pr-1 max-[900px]:h-auto max-[900px]:overflow-visible" aria-label="深度视频工作台">
      <div className="rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card-bg)] p-3.5 shadow-[var(--shadow-card)]">
        <div className="flex items-start gap-2.5">
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[var(--brand-bg)] text-[color:var(--brand)]" aria-hidden>
            <Sparkles size={16} />
          </span>
          <div className="grid gap-1">
            <div className="flex items-center gap-2">
              <strong className="text-[13px] leading-5 font-bold text-[color:var(--wb-text)]">黑白深度视频</strong>
              <span className="rounded-[var(--radius-tag)] bg-[var(--brand-bg)] px-1.5 py-0.5 text-[10px] leading-3 font-semibold text-[color:var(--brand-hover)]">深度提取</span>
            </div>
            <p className="m-0 text-[11px] leading-4 text-[color:var(--text-desc)]">
              智能提取视频空间深度信息并合成黑白灰度深度视频，支持一键引用至视频生成
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--card-bg)] p-3.5 shadow-[var(--shadow-card)]">
        <LocalUpload
          label="上传原始视频"
          sub="支持 MP4 / MOV / WebM · 自动提取标准灰度深度视频"
          accept="video/mp4,video/quicktime,video/webm,video/*"
          files={videoUpload.files}
          onFiles={videoUpload.addFiles}
          onRemove={videoUpload.remove}
          icon={<Upload size={20} className="text-[color:var(--text-muted)]" aria-hidden />}
        />
        <div className="mt-2 flex justify-center">
          <button type="button" className="cursor-pointer border-0 bg-transparent text-xs text-[color:var(--text-desc)] hover:text-[color:var(--brand)]" onClick={onHistoryClick}>
            历史创作
          </button>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2 text-[11px] text-[color:var(--text-body)]">
          {[
            ['1', '选择原视频'],
            ['2', '确认积分报价'],
            ['3', '生成黑白深度'],
          ].map(([num, label], index) => (
            <span key={num} className="inline-flex items-center gap-1.5">
              <span className="grid size-4 place-items-center rounded-full bg-[var(--surface)] text-[10px] font-semibold text-[color:var(--text-desc)]">{num}</span>
              {label}
              {index < 2 && <ChevronRight size={12} className="text-[color:var(--text-muted)]" aria-hidden />}
            </span>
          ))}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-4">
          <div className="grid gap-1">
            <strong className="text-xs font-semibold text-[color:var(--wb-text)]">逐帧精准深度提取</strong>
            <p className="m-0 text-[11px] leading-4 text-[color:var(--text-desc)]">
              按原视频时长智能测算积分，确认报价后再生成，扣费透明清晰。
            </p>
          </div>
          <div className="grid gap-1">
            <strong className="text-xs font-semibold text-[color:var(--wb-text)]">8-bit 黑白灰度深度视频</strong>
            <p className="m-0 text-[11px] leading-4 text-[color:var(--text-desc)]">
              输出标准深度通道 MP4，可一键带入多图参考控制构图动态。
            </p>
          </div>
        </div>

        <p className="m-0 mt-5 text-[11px] leading-4 text-[color:var(--text-desc)]">
          首次点击按原视频时长精确报价，再次点击扣费并输出黑白灰度深度视频，可直接带入“视频生成 / 多图参考”作为动作骨架与构图控制。
        </p>

        <p className="m-0 mt-2 flex items-center gap-1 text-[11px] leading-4 text-[color:var(--text-desc)]">
          <Info size={12} aria-hidden />
          内容由AI生成，请遵守平台规范合理使用
        </p>

        <div className="mt-2.5 flex items-center gap-2">
          <span className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-medium text-[color:var(--text-body)]">
            黑白深度图 · MP4
          </span>
          <button
            type="button"
            className="ml-auto inline-flex h-9 cursor-pointer items-center justify-center rounded-full border-0 bg-[var(--wb-text)] px-5 text-xs font-bold text-[color:var(--card-bg)]"
            onClick={() => {
              if (videoUpload.files.length === 0) {
                message.warning('请先上传原始视频');
                return;
              }
              message.success('已获取积分报价（静态演示）');
            }}
          >
            获取报价
          </button>
        </div>
      </div>
    </section>
  );
}

