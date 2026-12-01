/** 未上传原图时的画布占位：演示视频 + 一句话说明。 */
export function LocalRedrawIntro() {
  return (
    <div
      className="flex-none w-[min(100%,720px)] m-auto flex flex-col items-center justify-center min-h-0 gap-8 p-6 text-center bg-transparent rounded-[var(--radius-panel)]"
      data-testid="redraw-intro"
    >
      <video
        className="block w-[480px] max-w-full flex-none h-[480px] bg-[var(--surface-2)] object-cover"
        data-testid="redraw-intro-video"
        src="/static/mp4/local-redraw.mp4"
        poster="/static/mp4/local-redraw-poster.jpg"
        autoPlay
        loop
        muted
        playsInline
        aria-label="局部重绘演示"
      />
      <div className="flex flex-col items-center gap-2 max-w-[620px]">
        <strong className="m-0 text-sm leading-6 font-bold text-[color:var(--text-strong)]">
          局部重绘
        </strong>
        <p className="m-0 max-w-[692px] text-xs leading-5 text-[color:var(--text-desc)]!">
          只想修改局部？圈出来写描述就行，适合去掉瑕疵、更换图案、修改画面中的元素
        </p>
      </div>
    </div>
  );
}
