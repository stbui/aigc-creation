import { CanvasToolIntro } from '../../components/CanvasToolIntro';

/** 未上传原图时的画布占位：演示视频 + 一句话说明。结构与局部重绘同源，仅文案不同。 */
export function Intro() {
  return (
    <CanvasToolIntro
      ariaLabel="去除水印介绍"
      videoSrc="/static/mp4/03_qcsy.mp4"
      videoPoster="/static/mp4/03_qcsy-poster.jpg"
      videoClassName="aspect-square h-auto w-[min(100%,480px,52svh)] rounded-xl border border-border object-contain shadow-card"
      videoLabel="去除水印演示"
      title="去除水印"
      desc="框选、圈选或涂抹水印区域，即可去除图片中的水印"
    />
  );
}
