import type { AnnotationDraft, RegionBounds } from './constants';
import { ANNOTATION_CARD, ANNOTATION_LABEL, ANNOTATION_TEXTAREA } from './constants';
import {
  RD_PROMPT,
  RD_PROMPT_DOT_PENDING,
  RD_PROMPT_LABEL,
  ToolCard,
} from './components';
import { LocalRedrawAnnotationItem } from './AnnotationItem';

interface LocalRedrawAnnotationPanelProps {
  regions: RegionBounds[];
  drafts: Record<number, AnnotationDraft>;
  /** 已填写描述的区域数；与 regions 一起显示进度 */
  filledCount: number;
  /** 参考图上传期间禁止删除 */
  uploadBusy: boolean;
  referenceUploading: Set<number>;
  /** 允许上传的图片类型；透传给单条标注卡 */
  accept: string;
  onRemove: (id: number) => void;
  onDraftChange: (id: number, patch: Partial<AnnotationDraft>) => void;
  onUploadReference: (id: number, file: File | undefined) => void;
}

/**
 * 重绘描述面板：按画布上的有效区域逐条填写描述与参考图。
 *
 * 区域来自画布回调（`regions`），本组件不自行增删；删除意图回传 controller，
 * 由 controller 通知画布按稳定 id 移除区域。
 */
export function LocalRedrawAnnotationPanel({
  regions,
  drafts,
  filledCount,
  uploadBusy,
  referenceUploading,
  accept,
  onRemove,
  onDraftChange,
  onUploadReference,
}: LocalRedrawAnnotationPanelProps) {
  return (
    <ToolCard
      title={
        <>
          <i className="pk-required-mark u-font-14">*</i>重绘描述
        </>
      }
      actions={
        <span className="text-xs text-[color:var(--text-body)]">
          {filledCount}/{regions.length}
        </span>
      }
    >
      {regions.length === 0 ? (
        <div className={`${RD_PROMPT} ${ANNOTATION_CARD} group`} data-testid="redraw-prompt">
          <label className={RD_PROMPT_LABEL}>
            <i className={RD_PROMPT_DOT_PENDING} />
            标注1
          </label>
          <textarea
            className={ANNOTATION_TEXTAREA}
            rows={2}
            value=""
            disabled
            aria-label="标注1重绘描述"
            placeholder="圈选区域后，在这里输入要修改的内容"
          />
        </div>
      ) : (
        regions.map((region, index) => (
          <LocalRedrawAnnotationItem
            key={region.id}
            region={region}
            index={index}
            draft={drafts[region.id]}
            removeDisabled={uploadBusy}
            uploading={referenceUploading.has(region.id)}
            accept={accept}
            onRemove={onRemove}
            onDraftChange={onDraftChange}
            onUploadReference={onUploadReference}
          />
        ))
      )}
    </ToolCard>
  );
}
