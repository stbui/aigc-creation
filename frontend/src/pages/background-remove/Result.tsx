import {
  ToolResultPane,
  type ToolAsset,
  type ToolResult,
} from './components';
import { CAPABILITY } from './constants';
import { BackgroundRemoveIntro } from './Intro';
import { BackgroundResultPane } from './ResultPane';
import { BackgroundSourcePreview } from './SourcePreview';

interface BackgroundRemoveResultProps {
  result: ToolResult | null;
  results: ToolResult[];
  images: ToolAsset[];
  /** 本次提交时的原图快照；没有快照时仍走三态结果面板 */
  sourceUrl: string;
  submitting: boolean;
  selectedColor: string;
  customColor: string;
  customAlpha: number;
  outputRatio: string;
  /** 结果标签：预设色中文名，或自定义色 HEX + 不透明度 */
  resultTag: string;
  onPreview: (url: string) => void;
  onRegenerate: () => void;
}

/**
 * 一键抠图结果区：成功且有原图快照时进入换底色编辑器，其余情况交给
 * 共享三态结果面板。
 *
 * 纯展示组件：只根据传入的结果、原图快照与背景色决定渲染哪一面，
 * 不取数、不提交、不读全局上下文。
 */
export function BackgroundRemoveResult({
  result,
  results,
  images,
  sourceUrl,
  submitting,
  selectedColor,
  customColor,
  customAlpha,
  outputRatio,
  resultTag,
  onPreview,
  onRegenerate,
}: BackgroundRemoveResultProps) {
  if (result?.status === 'succeeded' && result.url && sourceUrl) {
    return (
      <BackgroundResultPane
        resultUrl={result.url}
        originalUrl={sourceUrl}
        selectedColor={selectedColor}
        customColor={customColor}
        customAlpha={customAlpha}
        outputRatio={outputRatio}
      />
    );
  }

  return (
    <ToolResultPane
      title="一键抠图"
      desc="上传图片后，自动去除图片背景"
      emptyDesc="上传图片后，抠除背景的结果将在此处展示"
      capability={CAPABILITY}
      submitting={submitting}
      results={results}
      images={images}
      resultTag={resultTag}
      sourcePane={
        images[0] ? (
          <div className="flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-transparent">
            <BackgroundSourcePreview key={images[0].url} image={images[0]} />
          </div>
        ) : (
          <BackgroundRemoveIntro />
        )
      }
      onPreview={onPreview}
      onRegenerate={onRegenerate}
    />
  );
}
