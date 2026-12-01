import { ToolImageDropzone } from './ToolImageDropzone';
import type { UploadedImage } from '../hooks/useImageUpload';

export interface ProductImageFieldProps {
  images: UploadedImage[];
  /** 当前模型能力合同允许的图片数（已与页面上限取较小值） */
  max: number;
  uploading: boolean;
  onFiles: (files: FileList | File[]) => void;
  onRemove: (id: string) => void;
  onOpenLibrary: () => void;
  onOpenMobile: () => void;
  /** 已选素材超过模型上限时的可读原因 */
  limitError?: string | null;
  title?: string;
  noun?: string;
}

/** 商品图上传位：上传区 + 模型上限提示 */
export function ProductImageField({
  images,
  max,
  uploading,
  onFiles,
  onRemove,
  onOpenLibrary,
  onOpenMobile,
  limitError,
  title = '上传商品图',
  noun = '商品图片',
}: ProductImageFieldProps) {
  return (
    <>
      <ToolImageDropzone
        title={title}
        images={images}
        max={max}
        uploading={uploading}
        onFiles={onFiles}
        onRemove={onRemove}
        onOpenLibrary={onOpenLibrary}
        onOpenMobile={onOpenMobile}
        noun={noun}
      />
      {limitError && (
        <p className="pk-image-limit-error u-font-12" role="alert">
          {limitError}
        </p>
      )}
    </>
  );
}
