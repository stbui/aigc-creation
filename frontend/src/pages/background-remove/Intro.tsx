import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from './components';

/**
 * 未上传原图时的画布占位：演示视频 + 一句话说明。
 *
 * 2026-11-30 页面样式表删除：空态改用 shadcn `Empty` 组合件，
 * 480px 的演示视频放进 `EmptyMedia`（无边框、无底色），标题 / 描述走
 * `EmptyTitle` / `EmptyDescription`。视频仍是真实演示素材，不伪造抠图结果。
 */
export function BackgroundRemoveIntro() {
  return (
    <Empty className="size-full gap-0 border-0 p-0" aria-label="一键抠图介绍">
      <EmptyMedia className="mb-0 size-auto bg-transparent">
        <video
          className="block aspect-square w-[480px] max-w-full bg-[var(--surface-2)] object-cover"
          src="/static/mp4/background-remove.mp4"
          poster="/static/mp4/background-remove-poster.jpg"
          autoPlay
          loop
          muted
          playsInline
          aria-label="一键抠图演示"
        />
      </EmptyMedia>
      <EmptyHeader className="mt-8 gap-2">
        <EmptyTitle className="text-sm leading-5 font-bold text-[color:var(--wb-text)]">
          一键抠图
        </EmptyTitle>
        <EmptyDescription className="text-xs leading-[16.5px] text-[color:var(--text-desc)]">
          上传图片后，自动去除图片背景
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}