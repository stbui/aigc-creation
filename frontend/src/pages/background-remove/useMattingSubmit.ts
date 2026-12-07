/**
 * 一键抠图的写操作：提交参数拼装与 `run`。
 *
 * 只有这一处做任务提交，页面其他部分只读状态。依赖由组合器注入，本模块
 * 不读全局上下文，便于单独测试与复用。
 */
import type { ToolAsset } from './components';
import { normalizeHexColor } from './utils';

interface SubmitNotice {
  warning: (text: string) => void;
  error: (text: string) => void;
}

interface MattingSubmitOptions {
  images: ToolAsset[];
  uploading: boolean;
  /** 背景色表单是否合法（自定义色需要有效 HEX） */
  formValid: boolean;
  selectedColor: string;
  customColor: string;
  customColorValid: boolean;
  customAlpha: number;
  ratio: string;
  resolution: string;
  blocked: boolean;
  unavailableReason: string | null;
  submitting: boolean;
  run: (images: ToolAsset[], params: Record<string, unknown>) => Promise<void>;
  notice: SubmitNotice;
  /** 提交时记录实际输入与原图快照，供结果编辑器对比 */
  setSourceUrl: (url: string) => void;
  setOutputRatio: (ratio: string) => void;
}

export function useMattingSubmit({
  images,
  uploading,
  formValid,
  selectedColor,
  customColor,
  customColorValid,
  customAlpha,
  ratio,
  resolution,
  blocked,
  unavailableReason,
  submitting,
  run,
  notice,
  setSourceUrl,
  setOutputRatio,
}: MattingSubmitOptions) {
  /** 有图且背景色表单合法才可提交；能力不可用时由按钮与 `submit` 分别拦截。 */
  const canSubmit = formValid && images.length >= 1 && !uploading;

  const submit = async () => {
    if (!canSubmit || submitting) return;
    // 能力不可提交 (未接通道 / 已下线): 不发这次注定 42204 的请求
    if (blocked) {
      notice.warning(unavailableReason || '该创作工具当前不可提交');
      return;
    }
    if (selectedColor === 'custom' && !customColorValid) {
      notice.error('请输入有效的 HEX 背景色（如 #5546D8）');
      return;
    }
    setSourceUrl(images[0]?.url ?? '');
    setOutputRatio(ratio);
    await run(images, {
      selectedColor,
      customColor: normalizeHexColor(customColor) ?? '',
      customAlpha,
      ratio,
      resolution,
    });
  };

  return { canSubmit, submit };
}
