import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  FileText,
  ImagePlus,
  Maximize2,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import { toAbsoluteUrl } from '../lib/api';
import { downloadAsset } from '../lib/download';
import { buildDownloadName } from '../domain/media';
import { ImageLightbox } from './ImageLightbox';
import { assetThumbUrl } from '../lib/api';
import { ImageContextMenu, type ImageMenuItem } from './ImageContextMenu';
import { ToolEmptyState } from './ToolEmptyState';
import type { GalleryItem } from '../hooks/useResultGallery';
import { useApp, Spinner } from '../ui';
import {
  FC_GALLERY_BASE,
  FC_GALLERY_COLS,
  FC_GALLERY_NARROW,
  FC_GRID_SIZE,
  FC_GRID_SIZE_BTN,
  FC_GRID_SIZE_BTN_ACTIVE,
  FC_GRID_SIZE_LABEL,
  FC_PAGER_BTN,
  FC_PAGER_STATUS,
  FC_PROMPT_VIEW,
  FC_RESULT_ACTIONS,
  FC_RESULT_ITEM,
  FC_RESULT_ITEM_CAPTION,
  FC_RESULT_ITEM_ERROR,
  FC_RESULT_ITEM_FAILED,
  FC_RESULT_ITEM_IMG,
  FC_RESULT_ITEM_IMG_LOADED,
  FC_RESULT_ITEM_LOADING,
  FC_RESULT_ITEM_LOADING_TIP,
  FC_RESULT_ITEM_MASK,
  FC_RESULT_ITEM_PENDING,
  FC_RESULT_ITEM_PROMPT,
  FC_RESULT_ITEM_PROMPT_TEXT,
  FC_RESULT_LOADING,
  FC_RESULT_PAGER,
} from './resultListClasses';
import { cn } from '../ui/lib/cn';

/**
 * 结果栏「全部生成图」网格。
 *
 * 自由创作页与商品主图 / 详情 / 爆款复刻页共用这套交互 —— 网格 + 每行张数 +
 * 缩略图点击看大图 + 右键菜单 + 生成中占位, 不再各页复制一份。
 *
 * 组件只负责**展示与本地交互** (列数偏好、大图、右键菜单):
 *   - 数据由调用方经 useResultGallery 提供, 这里不碰接口;
 *   - 「删除」与「额外动作」都由调用方接管 —— 删除要连带素材/参考图位,
 *     各页的连带关系不同, 组件不该猜。
 *
 * 展示口径两页一致: 缩略图方形裁切 (出图比例不一, 方形网格最整齐),
 * 点开看**原始比例**, 新图由调用方 prepend 插到首位。
 */

/** 每行张数 (用户要求"一行显示图片数量可调") */
const GRID_COL_OPTIONS = [3, 4, 5, 6] as const;
const DEFAULT_GRID_COLS = 4;
/**
 * 分页：每页固定 24 张。
 *
 * 与「每行张数」解耦 —— 换列只改变一屏能看几张，不改变每页的数据量。
 * 历史图再多也只翻页，不会把几十张图压成一条条横带。
 */
const PAGE_SIZE = 24;
/**
 * 首屏优先加载的缩略图张数。
 *
 * 网格默认 4 列, 一屏通常能看到 4~12 张; 超过这个数量的图仍然懒加载。
 * 全部 eager 会和首屏竞争带宽 (2K 原图一张就是几 MB), 反而更慢。
 */
const PRIORITY_THUMBS = 8;
/**
 * 列数偏好按**本机**记在 localStorage (不进后端)。
 * 两页共用同一个 key: 这是「我习惯每行看几张」的视口偏好, 不是某一页的设置。
 */
const GRID_COLS_STORAGE_KEY = 'fc.resultCols';

function readGridCols(): number {
  try {
    const saved = Number(window.localStorage.getItem(GRID_COLS_STORAGE_KEY));
    if ((GRID_COL_OPTIONS as readonly number[]).includes(saved)) return saved;
  } catch {
    // 私密窗口 / 存储被禁用: 用默认值, 不影响页面渲染
  }
  return DEFAULT_GRID_COLS;
}

/**
 * 结果网格中的一张图卡。
 *
 * 图片解码完成前保持与「生成中占位」**完全一致的 shimmer 底**, 加载完成后再淡入 ——
 * 否则占位撤下的瞬间会先露出一块空白底色, 图片随后突然跳出, 形成一次闪白。
 *
 * 失败后可以原地重试: 签名 URL 过期 (410) 或后端重启导致一次请求失败时,
 * 点「重试」即可; 重试用 key 变化强制浏览器重新发请求 (同一个 src 直接
 * setState 不会重试)。
 */
function GalleryThumb({
  item,
  onOpen,
  onContextMenu,
  priority,
}: {
  item: GalleryItem;
  onOpen: () => void;
  /** 右键: 由调用方决定打开哪个菜单; 这里只负责接管系统菜单 */
  onContextMenu: (e: ReactMouseEvent) => void;
  /** 首屏前几张: 不做懒加载, 让用户一进来就能看到图, 而不是等到滚动才请求 */
  priority?: boolean;
}) {
  /*
   * 加载状态**按 URL 派生**, 而不是只存布尔值:
   * 刷新列表后同一张图会带着新的签名 URL 回来, 组件按 id 复用;
   * 若沿用上一张的布尔状态, 新 URL 会以「已加载」的样子出现一帧空白,
   * 或者把上一张的「失败」一直挂在新的 URL 上 (重试也没用)。
   */
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const loaded = loadedUrl === item.url;
  const failed = failedUrl === item.url;
  /** 失败后自增, 作为 key 让浏览器丢弃旧请求重新拉一次 */
  const [retryNonce, setRetryNonce] = useState(0);
  const imgRef = useRef<HTMLImageElement>(null);

  /*
   * 缓存兜底: 图片已在缓存里时 load 可能早于监听, 会一直停在 shimmer 占位。
   * 每次换图/重试后查一次 complete 直接落定。
   */
  useEffect(() => {
    const img = imgRef.current;
    if (!img) return;
    if (img.complete && img.naturalWidth > 0) setLoadedUrl(item.url);
  }, [item.url, retryNonce]);

  const retry = () => {
    setFailedUrl(null);
    setLoadedUrl(null);
    setRetryNonce((n) => n + 1);
  };

  return (
    <button
      type="button"
      className={cn(
        'group/item',
        FC_RESULT_ITEM,
        !loaded && !failed && FC_RESULT_ITEM_PENDING,
        failed && FC_RESULT_ITEM_FAILED,
      )}
      data-testid="fc-result-item"
      data-state={failed ? 'failed' : loaded ? 'loaded' : 'pending'}
      title={
        failed
          ? '图片加载失败，点击重试'
          : item.prompt
            ? '点击查看大图与提示词，右键更多操作'
            : '点击查看大图，右键更多操作'
      }
      aria-label={
        failed
          ? '图片加载失败，点击重试'
          : item.caption
            ? `查看${item.caption}大图`
            : item.prompt
              ? '查看生成图片大图与提示词'
              : '查看生成图片大图'
      }
      onClick={failed ? retry : onOpen}
      onContextMenu={(e) => {
        e.preventDefault();
        onContextMenu(e);
      }}
    >
      <img
        ref={imgRef}
        key={retryNonce}
        className={cn(FC_RESULT_ITEM_IMG, loaded && FC_RESULT_ITEM_IMG_LOADED)}
        src={assetThumbUrl(item.url, 640) ?? item.url}
        alt={item.caption ? `${item.caption}生成图片` : '生成图片'}
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : 'auto'}
        decoding="async"
        onLoad={() => setLoadedUrl(item.url)}
        onError={() => setFailedUrl(item.url)}
      />
      {item.caption && <span className={FC_RESULT_ITEM_CAPTION}>{item.caption}</span>}
      {item.prompt && (
        <span className={FC_RESULT_ITEM_PROMPT} title="含生成提示词" data-testid="fc-result-item-prompt">
          <FileText size={12} />
          <span className={FC_RESULT_ITEM_PROMPT_TEXT} data-testid="fc-result-item-prompt-text">提示词</span>
        </span>
      )}
      {failed && (
        <span className={FC_RESULT_ITEM_ERROR}>
          <X size={18} />
          <span>加载失败，点击重试</span>
        </span>
      )}
      {!failed && (
        <span className={FC_RESULT_ITEM_MASK}>
          <Maximize2 size={16} />
        </span>
      )}
    </button>
  );
}

export interface ResultGalleryPaneProps {
  /** 标题文字 (如「全部生成图片」/「生成结果」) */
  title: string;
  items: GalleryItem[];
  loading: boolean;
  /** 加载失败信息; 非空时保留已有列表并提示, 不清空成空态 */
  error?: string | null;
  /** 标题下方的提示行 (最近一次失败原因等), 由页面决定是否出现 */
  notice?: ReactNode;
  /** 生成中占位: 每项一张虚线卡, 文案取 label (如「白底图」) */
  pending?: Array<{ key: string; label?: string }>;
  /** 空态 */
  emptyTitle: string;
  emptyDesc?: string;
  emptyChildren?: ReactNode;
  /** 未登录 (无数据源) 时是否仍渲染空态插画 */
  onRefresh: () => void;
  /** 删除一张 —— 接口调用与连带清理由页面负责 */
  onDelete: (item: GalleryItem) => void;
  /** 追加的右键动作 (如「用作参考图」) */
  extraActions?: (item: GalleryItem) => ImageMenuItem[];
  /** 下载文件名前缀, 仅影响另存的文件名 */
  downloadNamePrefix?: string;
}

export function ResultGalleryPane({
  title,
  items,
  loading,
  error,
  notice,
  pending = [],
  emptyTitle,
  emptyDesc,
  emptyChildren,
  onRefresh,
  onDelete,
  extraActions,
  downloadNamePrefix = 'generated',
}: ResultGalleryPaneProps) {
  const { message, modal } = useApp();
  const [cols, setCols] = useState<number>(readGridCols);
  /** 当前页码（1 起）；页大小随列数变化，页码在渲染时夹回有效范围 */
  const [page, setPage] = useState(1);
  /*
   * 大图预览与右键菜单都按**素材/任务 id** 保存，而不是索引。
   *
   * 轮询 reload 或新图 prepend 会改变数组顺序；若保存的是下标，菜单/预览会
   * 悄悄指向另一张图，用户点“删除/下载/用作参考图”就可能操作错对象。
   */
  const [previewId, setPreviewId] = useState<string | null>(null);
  /** 右键菜单的锚点与目标图 id */
  const [menu, setMenu] = useState<{ itemId: string; x: number; y: number } | null>(null);
  /**
   * 已完成 (有 url) 的项。生成中的任务也会出现在 items 里 (离开页面再回来时
   * 由服务端状态回填), 它们没有 url, 只能渲染成占位卡, 也不能进大图查看器。
   */
  const readyItems = useMemo(() => items.filter((item) => Boolean(item.url)), [items]);
  const activeCount = items.length - readyItems.length;
  const previewIndex = previewId
    ? readyItems.findIndex((item) => item.id === previewId)
    : -1;
  /**
   * 分页切片。页码用 `currentPage`（夹回范围内）而不是原始 state：
   * 删图让页数变少的那一帧也不会渲染出空白页。
   */
  const pageCount = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pageStart = (currentPage - 1) * PAGE_SIZE;
  const pageItems = items.slice(pageStart, pageStart + PAGE_SIZE);
  /** 首位图变化 = 有新图插到最前（提交 / 轮询回填），回到第一页展示最新结果 */
  const firstItemId = items[0]?.id;
  const prevFirstItemIdRef = useRef<string | undefined>(firstItemId);

  const changeCols = useCallback((next: number) => {
    setCols(next);
    try {
      window.localStorage.setItem(GRID_COLS_STORAGE_KEY, String(next));
    } catch {
      // 存不了只影响"下次打开还记得", 本次切换照常生效
    }
  }, []);

  // 列表变化时按 id 重新定位；目标被删除后自动关闭，而不是指向下一张
  useEffect(() => {
    if (menu && !items.some((item) => item.id === menu.itemId)) setMenu(null);
    if (previewId && !readyItems.some((item) => item.id === previewId)) setPreviewId(null);
  }, [items, readyItems, menu, previewId]);

  // 删图后页数变少：把页码夹回范围内，不停在空白页
  useEffect(() => {
    if (page > pageCount) setPage(pageCount);
  }, [page, pageCount]);

  // 首位换人 = 有新图插到最前（提交后的 prepend / 服务端回填）：回到第一页
  useEffect(() => {
    if (firstItemId !== prevFirstItemIdRef.current) setPage(1);
    prevFirstItemIdRef.current = firstItemId;
  }, [firstItemId]);

  // 生成中的占位卡只排在首页；提交瞬间把视图拉回首屏
  useEffect(() => {
    if (pending.length > 0) setPage(1);
  }, [pending.length]);

  const openMenu = useCallback((x: number, y: number, itemId: string) => {
    setMenu({ itemId, x, y });
  }, []);

  const copyImageUrl = async (item: GalleryItem) => {
    // 复制绝对地址: 站内的相对路径 (/uploads/...) 贴到别处打不开
    const url = toAbsoluteUrl(item.url) || item.url;
    try {
      await navigator.clipboard.writeText(url);
      message.success('图片地址已复制');
    } catch {
      // 非安全上下文 (局域网 http) 或用户拒绝授权时 clipboard 会失败
      message.warning(`复制失败，请手动复制：${url}`);
    }
  };

  const showPrompt = (item: GalleryItem) => {
    if (!item.prompt) return;
    modal.info({
      title: '生成提示词',
      width: 560,
      okText: '关闭',
      content: <div className={FC_PROMPT_VIEW}>{item.prompt}</div>,
    });
  };

  const copyPrompt = async (item: GalleryItem) => {
    if (!item.prompt) return;
    try {
      await navigator.clipboard.writeText(item.prompt);
      message.success('提示词已复制');
    } catch {
      message.warning('复制失败，请使用「查看提示词」手动复制');
    }
  };

  const downloadImage = async (item: GalleryItem) => {
    /*
     * 扩展名跟真实格式走: 厂商返回的链接常常没有后缀, 猜后缀会把 PNG 存成 .jpg。
     * 文件名统一由 `domain/media.buildDownloadName` 拼 —— 后端 `format` 是 mime，
     * 旧内联拼法会产出 `generated-1a2b3c.image/png`。
     * `assetId` 仍原样传给 `downloadAsset`：签名过期时由它刷新地址重试。
     */
    await downloadAsset(
      item.url,
      buildDownloadName({
        prefix: downloadNamePrefix,
        id: item.id,
        format: item.format,
        fallbackExtension: 'png',
      }),
      item.assetId,
    );
  };

  const isEmpty = items.length === 0 && pending.length === 0;
  const showLoading = loading && isEmpty;
  const showEmpty = !loading && isEmpty;

  /*
   * 提示行 (加载失败 / 最近一次失败的变体数) 在**两个分支都要出现**:
   * 首次就全失败时网格是空的, 若只挂在网格分支里, 用户看到的是那句
   * 「提交任务后，生成结果将在此处展示」—— 明明刚提交过。
   * 分支内渲染以沿用各自的容器 (白卡片 / 空态卡), 不做跨分支浮层。
   */
  const noticeNode =
    !showLoading && (error || notice) ? (
      <>
        {error && <p className="tool-submit-notice tool-submit-notice-error">历史生成图片加载失败：{error}</p>}
        {notice}
      </>
    ) : null;

  return (
    <section className="pk-result-pane">
      {showLoading ? (
        <div className={FC_RESULT_LOADING}>
          <Spinner />
        </div>
      ) : showEmpty ? (
        <ToolEmptyState title={emptyTitle} desc={emptyDesc}>
          {emptyChildren}
          {noticeNode && <div className="pk-result-notice pk-result-notice-standalone">{noticeNode}</div>}
        </ToolEmptyState>
      ) : (
        <div className="pk-result-body">
          <div className="pk-result-toolbar">
            <div className="pk-result-title">
              {title}
              {readyItems.length > 0 && <span className="pk-result-count">{readyItems.length} 张</span>}
            </div>
            <div className={FC_RESULT_ACTIONS}>
              {/* 每行张数: 3~6 可选, 选择记在本机 —— 出图比例不一时用户可以自己决定看几张 */}
              <div className={FC_GRID_SIZE} role="group" aria-label="每行显示图片数量">
                <span className={FC_GRID_SIZE_LABEL}>每行</span>
                {GRID_COL_OPTIONS.map((n) => (
                  <button
                    key={n}
                    type="button"
                    className={cn(FC_GRID_SIZE_BTN, cols === n && FC_GRID_SIZE_BTN_ACTIVE)}
                    aria-pressed={cols === n}
                    title={`每行显示 ${n} 张`}
                    onClick={() => changeCols(n)}
                  >
                    {n}
                  </button>
                ))}
              </div>
              <button type="button" className="pk-result-regen" disabled={loading} onClick={onRefresh}>
                <RefreshCw size={13} />
                {loading ? '刷新中' : '刷新'}
              </button>
            </div>
          </div>
          {noticeNode}
          <div className={cn(FC_GALLERY_BASE, FC_GALLERY_COLS[cols] ?? FC_GALLERY_COLS[4], FC_GALLERY_NARROW)}>
            {/* 生成中占位: 提交后立刻出现在网格首位, 与真实图同尺寸,
                出图后由调用方 prepend 的新图顶替 —— 不让「已提交 → 出图」之间出现空窗。
                占位卡只属于首页: 翻到历史页时不该再看到「正在生成」。 */}
            {pending.length > 0 && activeCount === 0 && currentPage === 1 && pending.map((p) => (
              <div
                key={p.key}
                className={cn(FC_RESULT_ITEM, FC_RESULT_ITEM_LOADING)}
                role="status"
                aria-label={p.label ? `正在生成${p.label}` : '正在生成'}
              >
                <ImagePlus size={22} />
                <span className={FC_RESULT_ITEM_LOADING_TIP}>{p.label ? `正在生成${p.label}…` : '正在生成…'}</span>
              </div>
            ))}
            {pageItems.map((item, i) =>
              item.url ? (
                <GalleryThumb
                  key={item.id}
                  item={item}
                  priority={i < PRIORITY_THUMBS}
                  onOpen={() => setPreviewId(item.id)}
                  onContextMenu={(e) => openMenu(e.clientX, e.clientY, item.id)}
                />
              ) : (
                <div
                  key={item.id}
                  className={cn(FC_RESULT_ITEM, FC_RESULT_ITEM_LOADING)}
                  role="status"
                  aria-label={item.caption ? `正在生成${item.caption}` : '正在生成'}
                >
                  <ImagePlus size={22} />
                  <span className={FC_RESULT_ITEM_LOADING_TIP}>
                    {item.caption ? `正在生成${item.caption}…` : '正在生成…'}
                  </span>
                </div>
              ),
            )}
          </div>
          {/* 历史图分页：每页 24 张，与「每行张数」无关。
              只有一页时整条不渲染，避免给空列表或单页列表加无意义的翻页条。 */}
          {pageCount > 1 && (
            <nav className={FC_RESULT_PAGER} aria-label="生成图片分页">
              <button
                type="button"
                className={FC_PAGER_BTN}
                disabled={currentPage <= 1}
                onClick={() => setPage(currentPage - 1)}
              >
                <ChevronLeft size={13} aria-hidden />
                上一页
              </button>
              <span className={FC_PAGER_STATUS} aria-live="polite">
                第 {currentPage} / {pageCount} 页
              </span>
              <button
                type="button"
                className={FC_PAGER_BTN}
                disabled={currentPage >= pageCount}
                onClick={() => setPage(currentPage + 1)}
              >
                下一页
                <ChevronRight size={13} aria-hidden />
              </button>
            </nav>
          )}
        </div>
      )}

      {/* 生成图大图查看器 (点缩略图打开; 整屏、可缩放、可翻页) */}
      {previewIndex >= 0 && readyItems[previewIndex] && (
        <ImageLightbox
          items={readyItems.map((item) => ({
            id: item.id,
            assetId: item.assetId ?? item.id,
            url: item.url,
            width: item.width,
            height: item.height,
            createdAt: item.createdAt,
            prompt: item.prompt,
          }))}
          index={previewIndex}
          onIndexChange={(next) => setPreviewId(readyItems[next]?.id ?? null)}
          onClose={() => setPreviewId(null)}
          onItemContextMenu={(pos, i) => {
            const target = readyItems[i];
            if (target) openMenu(pos.x, pos.y, target.id);
          }}
        />
      )}

      {/* 结果图右键菜单 (缩略图与查看器共用同一套动作) */}
      {menu && items.some((item) => item.id === menu.itemId) && (
        <ImageContextMenu
          x={menu.x}
          y={menu.y}
          onClose={() => setMenu(null)}
          items={buildMenuItems()}
        />
      )}
    </section>
  );

  function buildMenuItems(): ImageMenuItem[] {
    if (!menu) return [];
    const item = items.find((entry) => entry.id === menu.itemId);
    if (!item) return [];
    const extras = extraActions?.(item) ?? [];
    return [
      {
        key: 'view',
        label: '查看大图',
        icon: Maximize2,
        onSelect: () => {
          if (item.url) setPreviewId(item.id);
        },
      },
      ...(item.prompt
        ? [
            {
              key: 'prompt',
              label: '查看提示词',
              icon: FileText,
              onSelect: () => showPrompt(item),
            },
            {
              key: 'copy-prompt',
              label: '复制提示词',
              icon: Copy,
              onSelect: () => void copyPrompt(item),
            },
          ]
        : []),
      ...extras,
      {
        key: 'open',
        label: '在新标签页打开',
        icon: ExternalLink,
        onSelect: () => {
          const url = toAbsoluteUrl(item.url) || item.url;
          window.open(url, '_blank', 'noopener');
        },
      },
      {
        key: 'copy',
        label: '复制图片地址',
        icon: Copy,
        onSelect: () => void copyImageUrl(item),
      },
      {
        key: 'download',
        label: '下载图片',
        icon: Download,
        onSelect: () => void downloadImage(item),
      },
      {
        key: 'delete',
        label: '删除这张作品',
        icon: Trash2,
        danger: true,
        divider: true,
        onSelect: () => onDelete(item),
      },
    ];
  }
}
