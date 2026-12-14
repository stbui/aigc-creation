import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { assetSrc, generateApi, newIdempotencyKey, resolveModelKey } from './api';
import { SelectionSummary, StateError, StateSkeleton, type LightboxItem } from './components';
import {
  useSelection,
  notifyCreditsChanged,
  useApp,
  useAuth,
  useCapabilities,
  useDocumentMeta,
  useGenerateError,
  usePollAbort,
  useLightboxIndex,
} from './hooks';
import { PAGE_SIZE } from './constants';
import {
  downloadAsset,
  downloadBatch,
  downloadUrlsAsZip,
  outputExtension,
  resolveDownloadUrl,
  runtimeOf,
  taskErrorText,
  taskModality,
  toolPath,
  triggerDownload,
  waitForTask,
  worksZipFilename,
} from './utils';
import { useWorksFilters, type WorksTab } from './useFilters';
import { useWorksTasks } from './useTasks';
import { WorksHeader } from './Header';
import { WorksToolbar } from './Toolbar';
import { WorksSelectionBar } from './SelectionBar';
import { WorksCountBar } from './CountBar';
import { WorksGrid } from './Grid';
import { WorksLoadMore } from './LoadMore';
import { WorksGuestState } from './GuestState';
import { WorksEmptyState } from './EmptyState';
import { WS_PAGE } from './classes';
import type { Task } from '../../types/api';

/**
 * 我的作品。
 *
 * 页面只保留编排与写操作（下载 / 删除 / 重试）；取数与分页在
 * `useTasks.ts`，筛选状态与可见列表在 `useFilters.ts`，
 * 页头 / 工具栏 / 批量条 / 计数行 / 网格 / 空态各自一个展示组件。
 * 分层约定见 `docs/design/standards/frontend-module-conventions.md`。
 *
 * 卡片: 方形画布 + contain (产出比例不一, 统一裁切会切掉商品主体),
 * 能力名与时间放在白底脚注里, 不再压深色渐变在图片上。
 *
 * 诚实差异:
 *   - 「视频作品」页签按**产出模态**真实过滤（图生视频落地的产物），
 *     没有视频作品时说明视频来自哪项能力，不再弹「未接入视频」的假提示
 *   - 浮层内「重绘」工具列本地真实可跳转的工具页；未实现的项不出现
 *   - 所属任务筛选按**任务 ID / 能力名**检索本地真实任务（线上实拍为云端任务 ID）
 */
export function WorksPage() {
  useDocumentMeta('我的作品 · 货觉AI', '查看与管理你生成的全部作品。');
  const { message, modal } = useApp();
  const navigate = useNavigate();
  const { token, openLogin } = useAuth();
  const { data: caps } = useCapabilities();
  const reportError = useGenerateError();
  const retrySignal = usePollAbort();

  const [tab, setTab] = useState<WorksTab>('image');
  const selection = useSelection();
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  /** 正在重试的任务 id：按钮显示进度，避免连点重复建单。 */
  const [retryingId, setRetryingId] = useState<string | null>(null);
  /** 重试建单的幂等键：同一次重试的网络抖动复用，拿到 taskId 后清空 */
  const pendingRetryRef = useRef<{ fingerprint: string; key: string } | null>(null);

  /*
   * 首屏（刷新）后可见条数收敛回第一页；「加载更多」成功时向前推进一页。
   * 两个回调必须保持引用稳定，否则取数 hook 会反复重建 `load`。
   */
  const resetVisible = useCallback(() => setVisibleCount(PAGE_SIZE), []);
  const showNextPage = useCallback(() => setVisibleCount((count) => count + PAGE_SIZE), []);
  const {
    tasks,
    totalTasks,
    loading,
    loadingMore,
    error,
    load,
    loadMore,
    addPendingTask,
    dropTask,
  } = useWorksTasks({ onLoaded: resetVisible, onPageLoaded: showNextPage });

  const downloadable = useMemo(
    () => new Set(tasks.filter((task) => task.outputAsset).map((task) => task.id)),
    [tasks],
  );
  const filters = useWorksFilters({ tasks, caps, tab });
  const { matchingTasks, activeFilterCount } = filters;
  const visibleTasks = matchingTasks.slice(0, visibleCount);

  const lightboxItems = useMemo<LightboxItem[]>(
    () =>
      matchingTasks
        .filter((task) => task.outputAsset && taskModality(task) !== 'video')
        .map((task) => ({
          id: task.id,
          // 签名地址过期时查看器要凭 assetId 换新签名，不能只带任务 id
          assetId: task.outputAsset?.id ?? task.id,
          url: assetSrc(task.outputAsset)!,
          width: task.outputAsset?.width ?? null,
          height: task.outputAsset?.height ?? null,
          createdAt: task.createdAt,
        })),
    [matchingTasks],
  );
  /*
   * 大图查看器的列表取**当前页签下所有已出图的图片作品**, 与网格同源: 在大图里
   * 按 ←/→ 翻的是用户此刻在页面上看到的那一组；下标越界时收敛到最近一张。
   */
  const {
    index: previewIndex,
    setIndex: setPreviewIndex,
    indexById: lightboxIndexById,
  } = useLightboxIndex(lightboxItems);
  /** 已加载页里真实出图的作品数：筛选生效时计数行用它，避免拿 total 冒充筛选结果 */
  const loadedWorksCount = useMemo(
    () => matchingTasks.filter((task) => task.outputAsset).length,
    [matchingTasks],
  );
  /**
   * 删除作品。产出图与磁盘文件会一并删除且不可恢复，故必须二次确认 ——
   * hover 浮层里「下载」与「删除」相邻，误点一次就永久丢掉产出。
   */
  const removeTask = (id: string) => {
    modal.confirm({
      title: '删除这个作品？',
      content: '生成图片和本地文件会一并删除，且无法恢复。',
      okText: '删除',
      danger: true,
      cancelText: '取消',
      onOk: async () => {
        try {
          await generateApi.remove(id);
          dropTask(id);
          selection.remove(id);
          message.success('已删除作品及其生成图片');
        } catch (caught) {
          message.error((caught as Error).message || '删除失败');
        }
      },
    });
  };

  /**
   * 单张作品下载。
   *
   * 必须用 `assetSrc()` 的完整地址，不能用网格里的 640px 缩略图；
   * 鼠标与键盘走同一个函数，避免键盘回车变成“新标签预览”。
   *
   * 图片走 `downloadAsset()`：签名 URL 有有效期，页面停留较久后渲染期抓到的
   * 地址已 403，带 `assetId` 时它会重新取一次签名再下。
   * 视频走 `resolveDownloadUrl()` + 直链：视频文件大，先 HEAD 验地址，失效就
   * 换新签名，再交给浏览器流式下载，不把整个文件读进内存。
   */
  const downloadTask = async (task: Task) => {
    const fullUrl = task.outputAsset ? assetSrc(task.outputAsset) : undefined;
    if (!fullUrl) {
      message.warning('该作品没有可下载的产出');
      return;
    }
    const extension = outputExtension(task);
    const filename = `${task.capability}-${task.id.slice(-6)}.${extension}`;
    const assetId = task.outputAsset?.id;
    try {
      if (taskModality(task) === 'video') {
        triggerDownload(await resolveDownloadUrl(fullUrl, assetId), filename);
        return;
      }
      await downloadAsset(fullUrl, filename, assetId);
    } catch {
      /*
       * 云端存储（S3 / MinIO）的签名地址不带 CORS 头时 blob 拉取会失败，
       * 此时退回改造前的直链下载，不把原本能下的一次点击变成报错。
       */
      triggerDownload(fullUrl, filename);
    }
  };

  /**
   * 失败任务重试（PRD F-20）。
   *
   * 直接用原任务的 capability / inputAssetIds / params 新建一次任务，
   * 而不是让用户回到工具页重新填一遍。失败任务在创建时扣过费、失败时已退款，
   * 因此这是一次**新的扣费**，确认框必须写明本次消耗。
   *
   * 输入素材被删除、能力已下线、或能力此刻没有可用通道时不做无意义提交：
   * 先告诉用户原因，再引导回对应工具页重新准备素材。
   */
  const retryTask = (task: Task) => {
    const capability = caps?.items.find((item) => item.id === task.capability);
    if (!capability) {
          message.warning('功能列表尚未加载完成，请稍后再试');
      return;
    }
    const runtime = runtimeOf(capability);
    if (runtime.effective === 'disabled' || runtime.effective === 'unavailable') {
      message.warning(runtime.reason || '该功能当前不可提交，请稍后再试');
      return;
    }
    const inputs = task.inputAssetIds ?? [];
    if ((capability.inputs ?? 0) > 0 && inputs.length < (capability.inputs ?? 0)) {
      message.warning('原任务的输入素材已不存在，请回到工具页重新上传');
      navigate(toolPath(capability.id));
      return;
    }

    // 多图产出按张计费: 原任务参数里带着 batchSize（当初勾了几个模块），
    // 重试会还原整批，合计价必须乘上去，否则提示的金额比实际扣的少
    const shots = Math.max(1, Number(task.params?.batchSize) || 1);
    const totalCost = capability.creditCost * shots;
    const costText = totalCost > 0 ? `本次将消耗 ${totalCost} 积分` : '本次免费';
    modal.confirm({
      title: `重新生成「${capability.name}」？`,
      content: `将沿用原任务的输入图与参数新建一次生成。${costText}；原失败任务已退回的积分不受影响。`,
      okText: '重新生成',
      cancelText: '取消',
      onOk: async () => {
        setRetryingId(task.id);
        try {
          // 沿用原任务的模型：同一提示词换模型往往出完全不同的图，
          // 用户点的是「重新生成」而不是「换个模型试」。
          const modelKey = task.modelKey || (await resolveModelKey(task.capability));
          const payload = {
            projectId: task.projectId,
            capability: task.capability,
            modelKey,
            inputAssetIds: inputs,
            params: task.params ?? {},
          };
          const fingerprint = JSON.stringify(payload);
          const idempotencyKey =
            pendingRetryRef.current?.fingerprint === fingerprint
              ? pendingRetryRef.current.key
              : newIdempotencyKey();
          pendingRetryRef.current = { fingerprint, key: idempotencyKey };
          const { taskId } = await generateApi.start({ ...payload, idempotencyKey });
          pendingRetryRef.current = null;
          // 先插一张进行中的卡，用户立刻能看到重试已被受理。
          addPendingTask({
            id: taskId,
            projectId: task.projectId,
            capability: task.capability,
            status: 'queued',
            modelKey,
            inputAssetIds: inputs,
            params: task.params ?? {},
            createdAt: new Date().toISOString(),
          });
          const outcome = await waitForTask(taskId, { signal: retrySignal });
          if (outcome.ok && outcome.task.status === 'succeeded') {
            message.success('重试完成，作品已更新');
          } else if (outcome.ok) {
            message.error(`重试失败：${taskErrorText(outcome.task.errorCode)}`);
          }
          await load();
        } catch (caught) {
          reportError(caught);
          await load();
        } finally {
          setRetryingId(null);
          notifyCreditsChanged();
        }
      },
    });
  };

  /**
   * 批量下载已选作品：图片打成一个 ZIP，视频逐条直链下载。
   *
   * 图片：逐张串行会被浏览器当成连续弹窗拦截，用户要在一堆「另存为」里点 N 次。
   * 每条都带 `assetId`：`downloadUrlsAsZip` 先 `resolveDownloadUrl` 验签、
   * 过期按素材 id 换签再拉，单张失败不中断整包。打包本身抛错时回退到
   * `downloadBatch` 逐张下载，并明确提示已改为逐张，不静默吞掉失败。
   *
   * 视频不进 ZIP：`downloadUrlsAsZip` 会把每个条目整段 `arrayBuffer()` 读进内存，
   * 多选十几条 2K 视频可能数百 MB；视频改走 `downloadBatch` 的 `direct` 模式，
   * 由浏览器流式下载，与单张下载一致。
   */
  const downloadSelected = async () => {
    const selected = selection.read();
    const list = tasks.filter((task) => selected.has(task.id) && task.outputAsset);
    if (list.length === 0) {
      message.warning('请选择已生成成功的作品');
      return;
    }
    const ready = list.flatMap((task, index) => {
      const url = assetSrc(task.outputAsset);
      if (!url) return [];
      /** 单条下载用的文件名（视频直链用这个名字） */
      const filename = `${task.capability}-${task.id.slice(-6)}.${outputExtension(task)}`;
      return [
        {
          url,
          assetId: task.outputAsset?.id,
          /** 视频单独直链，不进 ZIP；图片沿用打包链路 */
          isVideo: taskModality(task) === 'video',
          filename,
          /* 包内条目加两位序号，避免任务 id 尾 6 位相同导致 ZIP 内重名覆盖 */
          name: `${String(index + 1).padStart(2, '0')}-${filename}`,
        },
      ];
    });
    if (ready.length === 0) {
      /* 选中项没有可用输出地址：保留空态语义，不播报「下载了 0 个」 */
      message.warning('没有可下载的文件');
      return;
    }

    const images = ready.filter((item) => !item.isVideo);
    const videos = ready.filter((item) => item.isVideo);
    /* 视频不进 ZIP：每条 direct，交给浏览器流式下载，不读进内存 */
    const videoItems = videos.map((item) => ({
      url: item.url,
      assetId: item.assetId,
      filename: item.filename,
      mode: 'direct' as const,
    }));

    /**
     * 图片打包；抛错时回退逐张（图片不带 `direct`，与改造前一致）。
     * `fallback` 用于区分文案：是「已打包」还是「打包失败，已改为逐张」。
     */
    const packImages = async () => {
      try {
        const outcome = await downloadUrlsAsZip(
          worksZipFilename(),
          images.map((item) => ({ name: item.name, url: item.url, assetId: item.assetId })),
        );
        return {
          packed: outcome.packed,
          failedNames: outcome.failed.map((item) => item.name),
          fallback: false,
        };
      } catch {
        const outcome = await downloadBatch(
          images.map((item) => ({ url: item.url, assetId: item.assetId, filename: item.name })),
        );
        return {
          packed: outcome.ok,
          failedNames: outcome.failed.map((item) => item.filename),
          fallback: true,
        };
      }
    };

    /* 只选视频：不打 ZIP，逐条直链；文案按真实成功 / 失败计数 */
    if (images.length === 0) {
      const outcome = await downloadBatch(videoItems);
      if (outcome.ok === 0) {
        message.error(`视频下载失败（共 ${videos.length} 个），请刷新页面后重试`);
        return;
      }
      if (outcome.failed.length === 0) {
        message.success(`已开始下载 ${outcome.ok} 个视频`);
        return;
      }
      message.warning(
        `已开始下载 ${outcome.ok} 个视频，${outcome.failed.length} 个失败`,
        outcome.failed.map((item) => item.filename).join('、'),
      );
      return;
    }

    /* 只选图片：保持原有打包行为与文案，不额外多弹一条提示 */
    if (videos.length === 0) {
      const result = await packImages();
      if (!result.fallback) {
        if (result.failedNames.length === 0) {
          message.success(`已打包下载 ${result.packed} 个作品`);
          return;
        }
        message.warning(
          `已打包 ${result.packed} 个，${result.failedNames.length} 个失败`,
          result.failedNames.join('、'),
        );
        return;
      }
      if (result.packed === 0) {
        message.error(
          `打包下载失败，已改为逐张下载，但仍全部失败（共 ${images.length} 个），请刷新页面后重试`,
        );
        return;
      }
      message.warning('打包下载失败，已改为逐张下载');
      if (result.failedNames.length > 0) {
        message.warning(
          `已下载 ${result.packed} 个文件，${result.failedNames.length} 个失败`,
          result.failedNames.join('、'),
        );
      }
      return;
    }

    /* 图片 + 视频：一个只含图片的 ZIP，视频逐条直链；两类结果都如实播报 */
    const imageResult = await packImages();
    const videoOutcome = await downloadBatch(videoItems);

    if (imageResult.failedNames.length === 0 && videoOutcome.failed.length === 0) {
      if (imageResult.fallback) {
        message.warning(
          `打包下载失败，已改为逐张下载：已下载 ${imageResult.packed} 个图片作品，${videoOutcome.ok} 个视频已开始单独下载`,
        );
      } else {
        message.success(
          `已打包 ${imageResult.packed} 个图片作品，${videoOutcome.ok} 个视频已开始单独下载`,
        );
      }
      return;
    }

    if (imageResult.failedNames.length === 0) {
      message.success(
        imageResult.fallback
          ? `打包下载失败，已改为逐张下载：已下载 ${imageResult.packed} 个图片作品`
          : `已打包 ${imageResult.packed} 个图片作品`,
      );
    } else if (imageResult.packed === 0) {
      message.error(`图片下载失败（共 ${images.length} 个），请刷新页面后重试`);
    } else {
      message.warning(
        `${imageResult.fallback ? '打包下载失败，已改为逐张下载：已下载' : '已打包'} ${imageResult.packed} 个图片作品，${imageResult.failedNames.length} 个失败`,
        imageResult.failedNames.join('、'),
      );
    }

    if (videoOutcome.failed.length === 0) {
      message.success(`已开始下载 ${videoOutcome.ok} 个视频`);
    } else if (videoOutcome.ok === 0) {
      message.error(`视频下载失败（共 ${videos.length} 个），请刷新页面后重试`);
    } else {
      message.warning(
        `已开始下载 ${videoOutcome.ok} 个视频，${videoOutcome.failed.length} 个失败`,
        videoOutcome.failed.map((item) => item.filename).join('、'),
      );
    }
  };

  /**
   * 切页签要清掉业务类型筛选: 两个页签的能力集合不相交, 留着上一页的选择
   * 只会得到「没有符合条件」的空网格, 而用户刚点的只是一个页签。
   */
  const switchTab = (next: WorksTab) => {
    setTab(next);
    filters.setSelectedCapabilities([]);
    // 勾选状态跟着视图走：否则切到视频页后“下载所选”仍会带上图片
    selection.clear();
    setVisibleCount(PAGE_SIZE);
  };

  /*
   * 任一筛选条件变化都清空勾选。批量下载/删除必须只作用于当前可见集合，
   * 否则用户会下载到屏幕上看不到、无法核对的条目。
   */
  useEffect(() => {
    selection.clear();
  }, [
    tab,
    filters.selectedCapabilities,
    filters.selectedStatuses,
    filters.selectedTaskIds,
    filters.datePreset,
    filters.customRange,
  ]);

  return (
    <div className={WS_PAGE} data-testid="works-page">
      <WorksHeader
        loading={loading}
        canRefresh={Boolean(token)}
        tab={tab}
        onRefresh={() => void load()}
        onSwitchTab={switchTab}
      />

      <SelectionSummary selection={selection} downloadable={downloadable}>
        {(count, downloadableCount) => {
          return (
            <>
              <WorksToolbar
                filters={filters}
                selectedCount={count}
                downloadableCount={downloadableCount}
                onDownloadSelected={downloadSelected}
              />
              {count > 0 && (
                <WorksSelectionBar
                  selectedCount={count}
                  downloadableCount={downloadableCount}
                  onDownload={downloadSelected}
                  onClear={selection.clear}
                />
              )}
            </>
          );
        }}
      </SelectionSummary>

      <WorksCountBar
        total={totalTasks}
        loadedTaskCount={tasks.length}
        loadedWorksCount={loadedWorksCount}
        pendingCount={matchingTasks.filter((task) => !task.outputAsset).length}
        video={tab === 'video'}
        filtered={activeFilterCount > 0}
      />

      {loading ? (
        /* 骨架屏占住卡片网格的形状 —— 内容到达时零位移 */
        <StateSkeleton
          variant="card"
          count={12}
          columns={6}
          loadingLabel="正在加载作品…"
          className="max-[900px]:grid-cols-3! max-[640px]:grid-cols-2! max-[480px]:grid-cols-1!"
        />
      ) : error ? (
        /* 失败态与空态必须分开: 「没连上」不是「没有作品」 */
        <StateError
          title="作品列表加载失败"
          desc="暂时无法获取你的作品列表，请重试。"
          onRetry={() => void load()}
        />
      ) : !token ? (
        /* 作品与账号绑定: 访客看到「还没有作品」会误以为产出丢了, 直接给登录入口 */
        <WorksGuestState onLogin={openLogin} />
      ) : visibleTasks.length === 0 ? (
        <WorksEmptyState tab={tab} activeFilterCount={activeFilterCount} />
      ) : (
        <>
          <WorksGrid
            tasks={visibleTasks}
            lightboxItems={lightboxItems}
            lightboxIndexById={lightboxIndexById}
            previewIndex={previewIndex}
            retryingId={retryingId}
            selection={selection}
            onToggleSelect={selection.toggle}
            onPreview={setPreviewIndex}
            onRetry={retryTask}
            onDownload={downloadTask}
            onRemove={removeTask}
          />

          {(visibleCount < matchingTasks.length || tasks.length < totalTasks) && (
            <WorksLoadMore
              loading={loadingMore}
              remaining={
                Math.max(0, matchingTasks.length - visibleCount) +
                Math.max(0, totalTasks - tasks.length)
              }
              onClick={() => {
                if (visibleCount < matchingTasks.length) {
                  setVisibleCount((count) => count + PAGE_SIZE);
                } else {
                  void loadMore();
                }
              }}
            />
          )}
        </>
      )}
    </div>
  );
}
