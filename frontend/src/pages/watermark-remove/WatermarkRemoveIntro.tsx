/** 未上传原图时的画布占位：演示视频 + 一句话说明。 */
export function WatermarkRemoveIntro() {
  return (
    <div
      className="flex-none w-[min(100%,720px)] m-auto flex flex-col items-center justify-center min-h-0 gap-8 p-6 text-center bg-transparent rounded-[var(--radius-panel)]"
      aria-label="去除水印介绍"
      data-testid="redraw-intro"
    >
      <video
        className="block w-[480px] max-w-full flex-none h-[480px] bg-[var(--surface-2)] object-cover"
        data-testid="redraw-intro-video"
        src="/static/mp4/03_qcsy.mp4"
        poster="/static/mp4/03_qcsy-poster.jpg"
        autoPlay
        loop
        muted
        playsInline
        aria-label="去除水印演示"
      />
      <div className="flex flex-col items-center gap-2 max-w-[620px]">
        <strong className="m-0 text-sm leading-6 font-bold text-[color:var(--text-strong)]">
          去除水印
        </strong>
        <p className="m-0 max-w-[692px] text-xs leading-5 text-[color:var(--text-desc)]!">
          框选、圈选或涂抹水印区域，即可去除图片中的水印
        </p>
      </div>
    </div>
  );
}
