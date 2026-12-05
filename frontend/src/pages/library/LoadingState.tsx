import { StateSkeleton } from './components';

/** 骨架屏占住素材网格的形状，并跟随素材网格的响应式列数，内容到达时零位移。 */
export function LibraryLoadingState() {
  return (
    <StateSkeleton
      variant="card"
      count={10}
      columns={5}
      loadingLabel="正在加载素材…"
      className="max-[900px]:grid-cols-3! max-[640px]:grid-cols-2! max-[480px]:grid-cols-1!"
    />
  );
}
