import { useContext, useRef, useState } from 'react';
import { ChevronUp, Download, History, ImageOff, RefreshCw } from 'lucide-react';
import { assetSrc, assetThumbSrc } from '../lib/api';
import { mediaExtension } from '../domain/media';
import { useToolHistory, type ToolHistoryTask } from '../hooks/useToolHistory';
import { ImageLightbox } from './ImageLightbox';
import { ToolTrailingContext } from './toolShellTypes';
import { StateError } from './StateViews';
import { useApp, Sheet, SheetContent, SheetHeader, SheetTitle, Spinner } from '../ui';
import {
  HP_FLOAT_TOGGLE,
  HP_FLOAT_TOGGLE_BASE,
  HP_HISTORY_CARD,
  HP_HISTORY_CARD_IMG,
  HP_HISTORY_CARD_SPAN,
  HP_HISTORY_COLLAPSE,
  HP_HISTORY_DOWNLOAD,
  HP_HISTORY_EMPTY,
  HP_HISTORY_GRID,
  HP_HISTORY_HEAD,
  HP_HISTORY_HEAD_ACTIONS,
  HP_HISTORY_HEAD_H2,
  HP_HISTORY_LOADING,
  HP_HISTORY_MISSING,
  HP_HISTORY_PANE,
  HP_HISTORY_SCROLL,
  HP_META_ACTIONS,
  HP_META_ACTIONS_BTN,
  HP_META_ACTION_DISABLED,
  HP_PREVIEW,
  HP_PREVIEW_IMG,
  HP_PREVIEW_WRAP,
} from './historyPaneClasses';

/**
 * 修图工具的通用历史侧栏。
 *
 * 线上实拍各修图页右侧都有结果历史；这里统一按能力过滤真实任务，刷新键
 * 通常是当前结果 URL：新任务完成时页面拿到的 result 变化，历史随即重新
 * 拉取。加载中、失败与空列表分开显示，避免把网络失败误报成「暂无记录」。
 *
 * 卡片外观与商品 SKU 图历史栏一致：方形缩略图、右上角悬停显形的操作，
 * 不再在图片下方占用一行日期 / 积分文字。动作本身保持修图页语义：
 *   - 预览：打开共享 ImageLightbox（缩放/翻页/下载/失败重载）；
 *   - 再次使用：把当时的产出复制回当前项目并放入上传位，供继续改图；
 *   - 下载：直接下载历史原图。
 *
 * 线上实拍另有「反馈」入口，但依赖其私有反馈接口；本站没有对应契约，
 * 因此不做一个点了没反应的假按钮。
 */

/**
 * 历史卡列表本体。局部重绘仍使用自己的三栏折叠结构，但历史卡交互必须
 * 与其他修图页同源，故单独导出，避免再复制一份预览/复用/下载逻辑。
 */
export function ToolHistoryGrid({
  tasks,
  loading,
  error,
  emptyText,
  onRetry,
}: {
  tasks: ToolHistoryTask[];
  loading: boolean;
  error: string | null;
  emptyText: string;
  onRetry: () => void;
}) {
  const { message } = useApp();
  const trailing = useContext(ToolTrailingContext);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [reusingId, setReusingId] = useState<string | null>(null);
  /** state 更新到下一次渲染前仍可能是 null；ref 负责拦住同一帧的连点。 */
  const reusingRef = useRef(false);
  const previewItems = tasks
    .map((task) => ({
      id: task.id,
      // 历史产出的素材 id 用于签名过期后换新地址
      assetId: task.outputAsset?.id ?? task.id,
      url: assetSrc(task.outputAsset) ?? '',
      width: task.outputAsset?.width,
      height: task.outputAsset?.height,
      createdAt: task.createdAt,
    }))
    .filter((item) => item.url);
  const previewIndex = previewUrl ? previewItems.findIndex((item) => item.url === previewUrl) : -1;

  const reuse = async (task: ToolHistoryTask) => {
    if (!trailing?.reuseTask || reusingRef.current) return;
    reusingRef.current = true;
    setReusingId(task.id);
    try {
      const accepted = await trailing.reuseTask(task);
      if (!accepted) message.warning('当前页面无法复用这条历史结果');
    } catch (e) {
      message.error((e as Error).message || '历史结果复用失败，请重试');
    } finally {
      reusingRef.current = false;
      setReusingId(null);
    }
  };

  return (
    <>
      <div className={HP_HISTORY_SCROLL}>
        {loading ? (
          <div className={HP_HISTORY_LOADING} aria-live="polite">
            <Spinner className="size-4" />
            <span>加载中…</span>
          </div>
        ) : error ? (
          <StateError
            compact
            title="历史记录加载失败"
            desc="已有任务不会受影响，可稍后重试。"
            onRetry={onRetry}
          />
        ) : tasks.length === 0 ? (
          <div className={HP_HISTORY_EMPTY}>{emptyText}</div>
        ) : (
          <div className={HP_HISTORY_GRID}>
            {tasks.map((task) => {
              const fullSrc = assetSrc(task.outputAsset) ?? '';
              // 卡片只显示缩略图; 预览器 / 复用下载仍用完整地址
              const src = assetThumbSrc(task.outputAsset, 480) ?? fullSrc;
              const busy = reusingId === task.id;
              /*
               * 扩展名统一走 `domain/media.mediaExtension`：旧实现用
               * `split('/').pop()` 从 mime 里抠 —— 对 `image/png` 恰好得到
               * `png`，但 `image/jpeg` 会得到 `jpeg`、`image/svg+xml` 会得到
               * `svg+xml`，下载名因此各页不一致。
               */
              const extension = mediaExtension(task.outputAsset?.format);
              return (
                <article key={task.id} className={HP_HISTORY_CARD}>
                  <div className={HP_PREVIEW_WRAP}>
                    {fullSrc ? (
                      <button
                        type="button"
                        className={HP_PREVIEW}
                        aria-label="预览历史结果"
                        title="查看大图"
                        onClick={() => setPreviewUrl(fullSrc)}
                      >
                        <img src={src} alt="历史生成结果" loading="lazy" className={HP_PREVIEW_IMG} />
                      </button>
                    ) : (
                      <div className={HP_HISTORY_MISSING}>
                        <ImageOff size={18} />
                      </div>
                    )}
                    {fullSrc && (
                      <div className={HP_META_ACTIONS}>
                        {trailing?.reuseTask && (
                          <button
                            type="button"
                            className={`${HP_META_ACTIONS_BTN} ${busy ? HP_META_ACTION_DISABLED : ''} ${busy ? 'is-busy' : ''}`}
                            disabled={Boolean(reusingId)}
                            aria-label="重新生成"
                            title="重新生成"
                            onClick={() => void reuse(task)}
                          >
                            <RefreshCw size={13} />
                          </button>
                        )}
                        <a
                          className={HP_HISTORY_DOWNLOAD}
                          href={fullSrc}
                          download={`history-${task.id.slice(-6)}.${extension}`}
                          target="_blank"
                          rel="noreferrer"
                          aria-label="下载"
                          title="下载"
                        >
                          <Download size={13} />
                        </a>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {previewIndex >= 0 && (
        <ImageLightbox
          items={previewItems}
          index={previewIndex}
          onIndexChange={(index) => setPreviewUrl(previewItems[index]?.url ?? null)}
          onClose={() => setPreviewUrl(null)}
        />
      )}
    </>
  );
}
export function ToolHistoryPane({
  capability,
  refreshKey,
  title = '历史记录',
  emptyText = '暂无记录',
  collapsible = true,
}: {
  capability: string;
  refreshKey?: unknown;
  title?: string;
  emptyText?: string;
  /** 右侧常驻历史栏可隐藏收起控件，避免留下无处展开的折叠态。 */
  collapsible?: boolean;
}) {
  const { tasks, loading, error, retry } = useToolHistory(capability, refreshKey);
  const trailing = useContext(ToolTrailingContext);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const content = (
    <ToolHistoryGrid
      tasks={tasks}
      loading={loading}
      error={error}
      emptyText={emptyText}
      onRetry={retry}
    />
  );

  return (
    <>
      {!trailing?.collapsed && (
        <aside className={HP_HISTORY_PANE} aria-label={title} data-slot="tool-history-pane">
          <div className={HP_HISTORY_HEAD}>
            <h2 className={HP_HISTORY_HEAD_H2}>
              <History size={15} />
              {title}
            </h2>
            <div className={HP_HISTORY_HEAD_ACTIONS}>
              {trailing && collapsible && (
                <button
                  type="button"
                  className={HP_HISTORY_COLLAPSE}
                  aria-label="收起历史记录"
                  title="收起历史记录"
                  onClick={trailing.toggle}
                >
                  <ChevronUp size={16} />
                </button>
              )}
            </div>
          </div>
          {content}
        </aside>
      )}

      {!drawerOpen && (
        <button
          type="button"
          className={`${HP_FLOAT_TOGGLE_BASE} ${HP_FLOAT_TOGGLE}`}
          aria-label="展开历史记录"
          title="展开历史记录"
          onClick={() => {
            // 窄屏没有常驻右栏（CSS 已隐藏），浮动按钮改为打开抽屉。
            if (window.matchMedia('(max-width: 1200px)').matches) setDrawerOpen(true);
            else trailing?.toggle();
          }}
        >
          <History size={18} />
        </button>
      )}

      <Sheet open={drawerOpen} onOpenChange={(next) => !next && setDrawerOpen(false)}>
        <SheetContent side="right" className="w-80">
          <SheetHeader>
            <SheetTitle>{title}</SheetTitle>
          </SheetHeader>
          <div className="min-h-0 flex-1 overflow-y-auto p-3">
            {content}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
