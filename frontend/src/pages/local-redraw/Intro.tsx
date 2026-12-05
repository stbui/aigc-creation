import { CanvasToolIntro } from '../../components/CanvasToolIntro';

/** 未上传原图时的画布占位：演示视频 + 一句话说明。结构与去水印页同源，仅文案不同。 */
export function LocalRedrawIntro() {
  return (
    <CanvasToolIntro
      videoSrc="/static/mp4/local-redraw.mp4"
      videoPoster="/static/mp4/local-redraw-poster.jpg"
      videoLabel="局部重绘演示"
      title="局部重绘"
      desc="只想修改局部？圈出来写描述就行，适合去掉瑕疵、更换图案、修改画面中的元素"
    />
  );
}
