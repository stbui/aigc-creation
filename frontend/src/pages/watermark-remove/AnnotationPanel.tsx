import { ToolCard, type ToolAsset, type WatermarkMaskRegion } from './components';
import { AnnotationRow } from './AnnotationRow';

interface AnnotationPanelProps {
  regions: WatermarkMaskRegion[];
  sourceImage: ToolAsset | null;
  onRemove: (id: number) => void;
}

/**
 * 水印标记面板：按画布上的有效区域逐条展示裁切预览。
 *
 * 无区域时保留一条占位行，提示用户先在画布上框选。
 */
export function AnnotationPanel({
  regions,
  sourceImage,
  onRemove,
}: AnnotationPanelProps) {
  return (
    <ToolCard
      title={
        <>
          <i className="mr-2 text-sm font-bold not-italic text-[color:var(--danger-ref)]">*</i>
          水印标记
        </>
      }
    >
      {(regions.length > 0 ? regions : [null]).map((region, index) => (
        <AnnotationRow
          key={region?.id ?? 'pending'}
          region={region}
          index={index}
          sourceImage={sourceImage}
          onRemove={onRemove}
        />
      ))}
    </ToolCard>
  );
}
