import { StateError } from './components';

/** 「没连上」不是「没素材」：加载失败只渲染失败态，不落空态分支 */
export interface LibraryErrorStateProps {
  onRetry: () => void;
}

export function LibraryErrorState({ onRetry }: LibraryErrorStateProps) {
  return (
    <StateError
      title="素材加载失败"
      desc="暂时无法获取素材列表，请重试。"
      onRetry={onRetry}
    />
  );
}
