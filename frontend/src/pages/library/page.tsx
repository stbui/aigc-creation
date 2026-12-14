import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  SelectionSummary,
  ImageLightbox,
  MobileUploadModal,
  modalityOfFormat,
  type LightboxItem,
} from './components';
import { LibraryMoveAssetsDialog } from './MoveAssetsDialog';
import { LibraryProjectManagerDialog } from './ProjectManagerDialog';
import { assetsApi, assetSrc, projectsApi } from './api';
import {
  useSelection,
  useApp,
  useAuth,
  useCapabilities,
  useDocumentMeta,
  useImageUploadArea,
  useLightboxIndex,
  useProject,
} from './hooks';
import {
  DEFAULT_ASSET_KIND,
  PAGE_SIZE,
  type AssetDatePreset,
  type GroupBy,
  type AssetKind,
} from './constants';
import { useUploadLimits } from '../../context/UploadLimitsContext';
import {
  buildDownloadName,
  buildEmptyStateCopy,
  capabilityName,
  datePresetRange,
  downloadAsset as downloadAssetFile,
  downloadBatch,
  downloadUrlsAsZip,
  libraryZipFilename,
  resolveDownloadUrl,
  triggerDownload,
} from './utils';
import { useLibraryAssets } from './useAssets';
import { useLibraryProjects } from './useProjects';
import { useLibraryGroups } from './useGroups';
import { useInfiniteScroll } from './useInfiniteScroll';
import { LibraryToolbar } from './Toolbar';
import { LibraryGroupPanel } from './GroupPanel';
import { LibraryBatchBar } from './BatchBar';
import { LibraryGrid } from './Grid';
import { LibraryLoadingState } from './LoadingState';
import { LibraryErrorState } from './ErrorState';
import { LibraryEmptyState } from './EmptyState';
import { ImageUploadInput } from './components';
import type { Asset, MobileUploadAsset } from '../../types/api';

/**
 * 素材库。
 *
 * 页面只保留编排与写操作（上传 / 删除 / 下载 / 移动）；取数在
 * `useAssets.ts` / `useProjects.ts`，分组状态与可见集合在
 * `useGroups.ts`，滚动加载在 `useInfiniteScroll.ts`，
 * 页头 / 分组面板 / 批量条 / 状态视图 / 网格各自一个展示组件。
 * 分层约定见 `docs/design/standards/frontend-module-conventions.md`。
 */
export function LibraryPage() {
  useDocumentMeta('素材库 · 货觉AI', '管理上传图片与生成图片，支持分组、下载与删除。');
  const { message } = useApp();
  const { accept, allowedLabel, isSupportedImageFile, validateImageFile } = useUploadLimits();
  const { token, openLogin } = useAuth();
  const { ensureProject } = useProject();
  const { data: caps } = useCapabilities();

  const [assetKind, setAssetKind] = useState<AssetKind>(DEFAULT_ASSET_KIND);
  const [capability, setCapability] = useState('all');
  /** 日期筛选与作品页同档位；`from` / `to` 由 `datePresetRange` 下推到后端 */
  const [datePreset, setDatePreset] = useState<AssetDatePreset>('all');
  const [dateRange, setDateRange] = useState<[string, string]>(['', '']);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const selection = useSelection();
  const [uploading, setUploading] = useState(false);
  /** 手机扫码上传弹窗；素材由后端直落素材库，接收后只需刷新列表 */
  const [mobileOpen, setMobileOpen] = useState(false);
  const [projectManagerOpen, setProjectManagerOpen] = useState(false);
  const [moveDialogOpen, setMoveDialogOpen] = useState(false);

  const dateQuery = useMemo(() => datePresetRange(datePreset, dateRange), [datePreset, dateRange]);

  /*
   * 首屏数据到达后把可见条数收敛回第一页：换筛选 / 刷新后不应沿用上一轮的
   * 滚动深度，否则会一次性铺开几百张卡片。
   */
  const resetVisible = useCallback(() => setVisibleCount(PAGE_SIZE), []);
  const { items, setItems, loading, error, load } = useLibraryAssets({
    assetKind,
    capability,
    from: dateQuery.from,
    to: dateQuery.to,
    onLoaded: resetVisible,
  });
  const { projects, refreshProjects } = useLibraryProjects();
  const {
    groupBy,
    setGroupBy,
    groupKey,
    setGroupKey,
    projectIdParam,
    setProjectParam,
    selectProjectGroup,
    groups,
    activeGroup,
    selectedProjectId,
    activeProject,
    moveTargetProjects,
    shown,
  } = useLibraryGroups({ items, projects });

  /*
   * 切换维度/能力/分组后清空勾选：批量下载只应作用于当前可见集合，
   * 否则用户会把屏幕上看不到、无法核对的素材一起下载。
   */
  useEffect(() => {
    selection.clear();
  }, [assetKind, capability, datePreset, dateRange, groupBy, groupKey]);

  /*
   * 切换分组依据时一并处理副作用：能力只存在于生成结果上，默认来源是
   * 「本地上传」，留在该来源下按能力分组只会剩一个「未关联能力」；切到按能力
   * 时同步放开来源与能力筛选，否则用户看不到任何能力分组。
   */
  const handleGroupByChange = (next: GroupBy) => {
    if (next === 'capability') {
      setAssetKind('all');
      setCapability('all');
    }
    setGroupBy(next);
    setGroupKey(next === 'project' ? projectIdParam : null);
    if (next !== 'project') setProjectParam(null);
  };

  /** 分组面板点选：项目分组同步 URL，其余只改本地选中键 */
  const handleSelectGroup = (key: string | null) => {
    if (groupBy === 'project') selectProjectGroup(key);
    else setGroupKey(key);
  };

  /*
   * 滚动加载（无限滚动）。数据已全量在 items 里，这里只是按视口续加可见条数，
   * 不再发请求。哨兵距视口 400px 即预触发，体感无缝；触底后 guard 自动停手。
   */
  const sentinelRef = useInfiniteScroll(() => {
    setVisibleCount((count) => (count < shown.length ? count + PAGE_SIZE : count));
  });

  const hasActiveFilters =
    assetKind !== DEFAULT_ASSET_KIND ||
    capability !== 'all' ||
    datePreset !== 'all' ||
    activeGroup !== null;
  const emptyState = buildEmptyStateCopy({
    loggedIn: Boolean(token),
    activeProjectName: activeProject?.name ?? null,
    hasFilters: hasActiveFilters,
  });
  /** 「清除筛选」是次要动作；上传 / 登录才是主行动 */
  const emptyActionIsPrimary = !(hasActiveFilters && token && !activeProject);

  /** 与作品页同源：查看器只收录当前筛选/分组下的图片，支持左右键连续翻看。 */
  const lightboxItems = useMemo<LightboxItem[]>(
    () =>
      shown
        .filter((asset) => modalityOfFormat(asset.format) !== 'video')
        .flatMap((asset) => {
          const url = assetSrc(asset);
          if (!url) return [];
          return [{
            id: asset.id,
            assetId: asset.id,
            url,
            alt: `${capabilityName(asset.capability)} 素材`,
            width: asset.width ?? null,
            height: asset.height ?? null,
            createdAt: asset.createdAt,
            meta: [
              asset.kind === 'generated' ? '生成图片' : '上传图片',
              asset.sourceTitle?.trim() || null,
              asset.capability ? capabilityName(asset.capability) : null,
            ].filter((value): value is string => Boolean(value)),
          }];
        }),
    [shown],
  );

  // id→查看器下标：卡片渲染时 O(1) 取值；下标越界时收敛到最近一张，列表为空则关闭。
  const {
    index: previewIndex,
    setIndex: setPreviewIndex,
    indexById: lightboxIndexById,
  } = useLightboxIndex(lightboxItems);

  /*
   * 上传前先自检。此前素材库只按 MIME 过滤, 于是把任意文件改名为 .png 就能
   * "上传成功" —— 卡片是破图、尺寸显示 —×—、体积 12288KB, 还提示
   * 「已上传 1 张素材」。坏图随后会进入生成链路, 而且运营不知道该信哪里的限制。
   *
   * 三道检查: 类型 / 体积 / **能否真正解码**(决定它是不是一张图片)。
   * 体积上限与工具页共用同一个常量, 不再各写一套。
   */
  const uploadFiles = async (files: FileList | File[]) => {
    const picked = Array.from(files);
    const list = picked.filter(isSupportedImageFile);
    if (list.length === 0) {
      message.warning(`请选择图片文件（${allowedLabel}）`);
      return;
    }
    if (list.length < picked.length) {
      message.warning(`已忽略 ${picked.length - list.length} 个非图片文件`);
    }
    for (const file of list) {
      const error = await validateImageFile(file);
      if (error) {
        message.error(error);
        return;
      }
    }
    const undecodable: string[] = [];
    for (const file of list) {
      try {
        const bitmap = await createImageBitmap(file);
        bitmap.close();
      } catch {
        undecodable.push(file.name);
      }
    }
    if (undecodable.length > 0) {
      message.error(`这些文件不是有效图片：${undecodable.join('、')}`);
      return;
    }
    setUploading(true);
    try {
      const targetProjectId = selectedProjectId ?? (await ensureProject());
      for (const file of list) await assetsApi.upload(file, targetProjectId);
      message.success(`已上传 ${list.length} 张素材`);
      await Promise.all([refreshProjects(), load()]);
    } catch (caught) {
      message.error((caught as Error).message || '上传失败');
    } finally {
      setUploading(false);
    }
  };

  /** 素材库上传入口与工具页共用同一套隐藏 input / value 清空逻辑。 */
  const uploadPicker = useImageUploadArea({
    disabled: uploading,
    room: true,
    filled: false,
    renderPreviewProvided: false,
    onFiles: (files) => void uploadFiles(files),
  });

  /**
   * 手机端传回图片 → 刷新素材列表。
   *
   * 与工具页回填参考图位不同，手机上传在这里**就走素材库主路径**：
   * 后端接收时已按 owner / project 落库，刷新即可看到，不需要前端再上传一次。
   */
  const receiveFromMobile = async (assets: MobileUploadAsset[]) => {
    setMobileOpen(false);
    message.success(`已从手机接收 ${assets.length} 张素材`);
    await Promise.all([refreshProjects(), load()]);
  };

  const removeAsset = async (id: string) => {
    try {
      const result = await assetsApi.remove(id);
      setItems((prev) => prev.filter((asset) => asset.id !== id));
      selection.remove(id);
      message.success(result.removedTasks > 0 ? '已删除素材及其作品记录' : '已删除素材');
      await refreshProjects();
    } catch (caught) {
      message.error((caught as Error).message || '删除失败');
    }
  };

  /**
   * 单张素材下载。
   *
   * 图片走 `downloadAsset()` 并带 `assetId`：签名 URL 有有效期，页面停留较久后
   * 渲染期抓到的地址已 403，它会重新取一次签名再下。
   * 视频走 `resolveDownloadUrl()` + 直链，避免把整段视频读进内存。
   */
  const downloadAsset = async (asset: Asset) => {
    const url = assetSrc(asset);
    if (!url) return;
    // 文件名统一由 domain/media 拼：后端 format 是 mime，旧本地拼会得到 asset-x.image/png
    const filename = buildDownloadName({ prefix: 'asset', id: asset.id, format: asset.format });
    try {
      if (modalityOfFormat(asset.format) === 'video') {
        triggerDownload(await resolveDownloadUrl(url, asset.id), filename);
        return;
      }
      await downloadAssetFile(url, filename, asset.id);
    } catch {
      /*
       * 云端存储（S3 / MinIO）的签名地址不带 CORS 头时 blob 拉取会失败，
       * 此时退回改造前的直链下载，不把原本能下的一次点击变成报错。
       */
      triggerDownload(url, filename);
    }
  };

  /**
   * 批量下载已选素材：图片打成一个 ZIP，视频逐条直链下载。
   *
   * 图片：逐张串行会被浏览器当成连续弹窗拦截，且用户要在一堆「另存为」里点 N 次。
   * `downloadUrlsAsZip` 会先逐条 `resolveDownloadUrl` 验签、过期按 `assetId`
   * 换签再拉，单张失败不中断整包，因此「N 张里有 M 张失败」能按真实结果播报。
   * 打包本身抛错（例如云端未开放 CORS）时回退到 `downloadBatch` 逐张下载 ——
   * 明确提示已改为逐张，不静默吞掉失败。
   *
   * 视频不进 ZIP：`downloadUrlsAsZip` 会把每个条目整段 `arrayBuffer()` 读进内存，
   * 多条 2K 视频就是数百 MB；视频改走 `downloadBatch` 的 `direct` 模式，交给
   * 浏览器流式下载，与单张下载一致。
   */
  const downloadSelected = async () => {
    const selected = selection.read();
    const list = items.filter((asset) => selected.has(asset.id));
    if (list.length === 0) {
      message.warning('请选择要下载的素材');
      return;
    }
    const ready = list.flatMap((asset, index) => {
      const url = assetSrc(asset);
      if (!url) return [];
      const filename = buildDownloadName({ prefix: 'asset', id: asset.id, format: asset.format });
      return [
        {
          url,
          assetId: asset.id,
          /** 视频单独直链，不进 ZIP；图片沿用打包链路 */
          isVideo: modalityOfFormat(asset.format) === 'video',
          /** 单条下载用的文件名（视频直链用这个名字） */
          filename,
          /*
           * 包内条目加两位序号：`buildDownloadName` 只取素材 id 末 6 位，
           * 同名尾号会在同一个 ZIP 里重名覆盖，序号保证每一条都落得下。
           */
          name: `${String(index + 1).padStart(2, '0')}-${filename}`,
        },
      ];
    });
    if (ready.length === 0) {
      /* 选中项都没有可用地址：保留空态语义，不当作「下载了 0 张」 */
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
          libraryZipFilename(),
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
          message.success(`已打包下载 ${result.packed} 张素材`);
          return;
        }
        message.warning(
          `已打包 ${result.packed} 张，${result.failedNames.length} 张失败`,
          result.failedNames.join('、'),
        );
        return;
      }
      if (result.packed === 0) {
        message.error(
          `打包下载失败，已改为逐张下载，但仍全部失败（共 ${images.length} 张），请刷新页面后重试`,
        );
        return;
      }
      message.warning('打包下载失败，已改为逐张下载');
      if (result.failedNames.length > 0) {
        message.warning(
          `已下载 ${result.packed} 张素材，${result.failedNames.length} 张失败`,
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
          `打包下载失败，已改为逐张下载：已下载 ${imageResult.packed} 张图片，${videoOutcome.ok} 个视频已开始单独下载`,
        );
      } else {
        message.success(
          `已打包 ${imageResult.packed} 张图片，${videoOutcome.ok} 个视频已开始单独下载`,
        );
      }
      return;
    }

    if (imageResult.failedNames.length === 0) {
      message.success(
        imageResult.fallback
          ? `打包下载失败，已改为逐张下载：已下载 ${imageResult.packed} 张图片`
          : `已打包 ${imageResult.packed} 张图片`,
      );
    } else if (imageResult.packed === 0) {
      message.error(`图片下载失败（共 ${images.length} 张），请刷新页面后重试`);
    } else {
      message.warning(
        `${imageResult.fallback ? '打包下载失败，已改为逐张下载：已下载' : '已打包'} ${imageResult.packed} 张图片，${imageResult.failedNames.length} 张失败`,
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

  const handleEmptyAction = () => {
    if (!token) {
      openLogin();
      return;
    }
    if (activeProject) {
      uploadPicker.open();
      return;
    }
    if (hasActiveFilters) {
      setAssetKind(DEFAULT_ASSET_KIND);
      setCapability('all');
      setDatePreset('all');
      setDateRange(['', '']);
      setGroupKey(null);
      setProjectParam(null);
      return;
    }
    uploadPicker.open();
  };

  return (
    <div className="asset-library-page flex min-h-[calc(100vh-var(--workspace-topbar-height))] flex-col px-6 pt-6 pb-14 text-foreground max-[900px]:px-4 max-[900px]:pt-4 max-[900px]:pb-6 max-[640px]:px-3 max-[640px]:pt-[14px] max-[640px]:pb-5 max-[480px]:px-[10px] max-[480px]:pt-3 max-[480px]:pb-4">
      <div className="w-full">
        <LibraryToolbar
          loggedIn={Boolean(token)}
          assetKind={assetKind}
          capability={capability}
          datePreset={datePreset}
          dateRange={dateRange}
          capabilityOptions={caps?.items ?? []}
          uploading={uploading}
          onAssetKindChange={setAssetKind}
          onCapabilityChange={setCapability}
          onDatePresetChange={setDatePreset}
          onDateRangeChange={setDateRange}
          onRefresh={() => void load()}
          onMobileUpload={() => setMobileOpen(true)}
          onUpload={uploadPicker.open}
        />

        {/* 分组面板: 客户端按项目 / 能力 / 日期真实聚合, 点选分组即筛选 */}
        {token && (
          <LibraryGroupPanel
            groupBy={groupBy}
            groups={groups}
            activeGroup={activeGroup}
            totalCount={items.length}
            onGroupByChange={handleGroupByChange}
            onSelectGroup={handleSelectGroup}
            onOpenProjectManager={() => {
              setGroupBy('project');
              setProjectManagerOpen(true);
            }}
          />
        )}

        {/* 批量操作条（选中后出现） */}
        <SelectionSummary selection={selection}>
          {(count) => count > 0 && (
            <LibraryBatchBar
              count={count}
              onDownload={downloadSelected}
              onMove={() => setMoveDialogOpen(true)}
              onClear={selection.clear}
            />
          )}
        </SelectionSummary>

        <ImageUploadInput
          inputRef={uploadPicker.inputRef}
          accept={accept}
          multiple
          disabled={uploading}
          onChange={uploadPicker.onInputChange}
        />

        {loading ? (
          <LibraryLoadingState />
        ) : error ? (
          /* 「没连上」不是「没素材」 */
          <LibraryErrorState onRetry={() => void load()} />
        ) : shown.length === 0 ? (
          <LibraryEmptyState
            copy={emptyState}
            primary={emptyActionIsPrimary}
            onAction={handleEmptyAction}
          />
        ) : (
          <LibraryGrid
            assets={shown}
            visibleCount={visibleCount}
            selection={selection}
            lightboxIndexById={lightboxIndexById}
            onLoadMore={() => setVisibleCount((count) => count + PAGE_SIZE)}
            onToggle={selection.toggle}
            onPreview={setPreviewIndex}
            onDownload={downloadAsset}
            onRemove={(id) => void removeAsset(id)}
          />
        )}

        {/* 无限滚动哨兵常驻：进入视口即自动加载更多（见 useInfiniteScroll） */}
        <div ref={sentinelRef} className="h-px w-full" aria-hidden="true" />

        {previewIndex !== null && lightboxItems[previewIndex] && (
          <ImageLightbox
            items={lightboxItems}
            index={previewIndex}
            onIndexChange={setPreviewIndex}
            onClose={() => setPreviewIndex(null)}
            ariaLabel="素材预览"
          />
        )}

        {/* 手机上传弹窗 (二维码方案): 手机扫码选图/拍照, 电脑端接收后刷新列表 */}
        <MobileUploadModal
          open={mobileOpen}
          projectId={selectedProjectId}
          onReceived={(assets) => void receiveFromMobile(assets)}
          onCancel={() => setMobileOpen(false)}
        />

        <LibraryProjectManagerDialog
          open={projectManagerOpen}
          projects={projects}
          currentProjectId={selectedProjectId}
          onClose={() => setProjectManagerOpen(false)}
          onSelect={(id) => selectProjectGroup(id)}
          onCreate={async (name) => {
            await projectsApi.create(name);
            await refreshProjects();
          }}
          onRename={async (id, name) => {
            await projectsApi.update(id, name);
            await refreshProjects();
          }}
          onDelete={async (project, moveAssetsTo) => {
            await projectsApi.remove(project.id, moveAssetsTo);
            if (project.id === selectedProjectId) {
              setGroupKey(null);
              setProjectParam(null);
            }
            await Promise.all([refreshProjects(), load()]);
          }}
        />

        <SelectionSummary selection={selection}>
          {(count) => (
            <LibraryMoveAssetsDialog
              open={moveDialogOpen}
              count={count}
              projects={moveTargetProjects}
              onCancel={() => setMoveDialogOpen(false)}
              onConfirm={async (projectId) => {
                const result = await assetsApi.move([...selection.read()], projectId);
                message.success(`已移动 ${result.moved} 个素材`);
                setMoveDialogOpen(false);
                selection.clear();
                await Promise.all([refreshProjects(), load()]);
              }}
            />
          )}
        </SelectionSummary>
      </div>
    </div>
  );
}
