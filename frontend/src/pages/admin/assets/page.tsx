import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BatchDeleteDialog, ConfirmDialog, AdminPage, SegmentedTabs, StaleError } from './components';
import { adminAssetsApi } from './api';
import { useAdmin, useSelectionPrune, useToast } from './hooks';
import { GRID_PAGE_SIZE, TABLE_PAGE_SIZE, type AssetDeleteTarget, type AssetRow } from './constants';
import { FiltersView } from './FiltersView';
import { ListView } from './ListView';
import { AssetPreview } from './AssetPreview';
import { ProjectsPanel } from './ProjectsPanel';
import { useList } from './useList';
import type { AssetStatus } from './types';

/**
 * 素材管理 (B-22~B-26)。
 *
 * ## 两种视图解决两个问题
 *
 * 缩略图网格用来「扫图」—— 一页 60 张，看得快；表格用来「查属性」—— 尺寸、
 * 格式、存储后端、所属用户都在列上，一页 20 行。切换视图同时改页码与页大小，
 * 否则从网格第 4 页切到表格会落在越界页上显示空表。
 *
 * ## 批量动作结果用 toast 汇总
 *
 * 素材可能在这几秒内被用户删掉或被别的运营下架 —— 只回一个总数时，少处理的
 * 几条会被「已处理 N 条」掩盖。批量接口仍回逐条结果，页面用 toast 报成功 /
 * 失败条数，不再弹一次结果框；失败行可回列表按状态筛选处理。
 *
 * ## 删除必须二次确认
 *
 * 删除会同步移除对象存储文件且不可恢复。确认弹窗统一只展示通用删除提示；「下架」
 * 仍是即时动作，可恢复。
 *
 * ## 生成信息由产出任务反查
 *
 * 素材表只存结果，提示词 / 模型 / 比例 / 画质都在产出它的任务参数快照里。
 * 列表接口一次性反查后下发 `generation`：网格与表格展示「模型 · 比例 · 画质」，
 * 大图预览固定两栏 —— 左侧看图、右侧看提示词与全部信息，原始上传显示占位说明。
 *
 * ## 模块划分
 *
 * 取数与筛选在 `useList`；筛选条、网格 / 表格列表各自成板块视图（`FiltersView` /
 * `ListView`），大图预览、统计卡、删除确认各自独立成组件；本文件只保留视图切换、
 * 勾选、写操作（下架 / 恢复是状态机领域动作）与布局编排。
 */
export function AdminAssetsPage() {
  const toast = useToast();
  const { can } = useAdmin();

  const [searchParams, setSearchParams] = useSearchParams();
  const canReadProjects = can('project.read');
  const initialSection: 'assets' | 'projects' =
    searchParams.get('tab') === 'projects' && canReadProjects ? 'projects' : 'assets';
  const [section, setSection] = useState<'assets' | 'projects'>(initialSection);

  const [selected, setSelected] = useState<string[]>([]);
  const clearSelection = useCallback(() => setSelected([]), []);
  const list = useList({ onQueryChange: clearSelection });
  const { view, data, loading, error, reload, resetFilters, setPage } = list;

  const [busy, setBusy] = useState(false);
  const [statusBusyId, setStatusBusyId] = useState<string | null>(null);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AssetDeleteTarget | null>(null);
  const items = data?.items ?? [];

  useEffect(() => {
    if (section !== 'projects' || canReadProjects) return;
    setSection('assets');
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current);
        next.delete('tab');
        return next;
      },
      { replace: true },
    );
  }, [canReadProjects, section, setSearchParams]);

  const changeSection = (next: string) => {
    if (next !== 'assets' && next !== 'projects') return;
    if (next === 'projects' && !canReadProjects) return;
    setSection(next);
    setSearchParams(
      (current) => {
        const params = new URLSearchParams(current);
        if (next === 'projects') params.set('tab', 'projects');
        else params.delete('tab');
        return params;
      },
      { replace: true },
    );
  };

  /*
   * 翻页、换筛选、切网格/表格后，上一屏勾选的素材已不在屏幕上；裁剪到当前
   * 可见集合，避免批量隐藏/删除作用到看不见的行。
   */
  const visibleAssetIds = useMemo(() => items.map((item) => item.id), [items]);
  useSelectionPrune(setSelected, visibleAssetIds);

  const previewIndex = previewId ? items.findIndex((a) => a.id === previewId) : -1;

  const selectable = can('asset.hide') || can('asset.delete');
  const page = data?.page ?? 1;
  const total = data?.total ?? 0;
  const pageSize = data?.pageSize ?? (view === 'grid' ? GRID_PAGE_SIZE : TABLE_PAGE_SIZE);
  const allPageSelected = items.length > 0 && items.every((item) => selected.includes(item.id));
  const somePageSelected = items.some((item) => selected.includes(item.id)) && !allPageSelected;

  const handleViewChange = (next: 'grid' | 'table') => {
    if (next === view) return;
    setSelected([]);
    setPreviewId(null);
    list.changeView(next);
  };

  const toggleSelected = (id: string, checked: boolean) => {
    setSelected((current) =>
      checked
        ? current.includes(id)
          ? current
          : [...current, id]
        : current.filter((item) => item !== id),
    );
  };

  const toggleSelectPage = (checked: boolean) => {
    setSelected(checked ? items.map((item) => item.id) : []);
  };

  const changePage = (next: number, nextSize?: number) => {
    setSelected([]);
    setPage(next, nextSize);
  };

  const toggleStatus = useCallback(
    async (row: AssetRow, next: AssetStatus) => {
      if (statusBusyId) return;
      setStatusBusyId(row.id);
      try {
        await adminAssetsApi.setStatus(row.id, next);
        toast.success(next === 'hidden' ? '已下架，用户端不再展示' : '已恢复上架');
        reload();
      } catch (e) {
        toast.error(e instanceof Error ? e.message : '操作失败');
      } finally {
        setStatusBusyId(null);
      }
    },
    [reload, statusBusyId, toast],
  );

  /**
   * 批量动作走 `/admin/assets/batch`（逐条结果）而不是旧的 `batch-status`（只回 count）。
   * 删除先进确认；下架 / 恢复可逆，保持即时执行。
   */
  const runBatch = async (action: 'hide' | 'show' | 'delete') => {
    if (selected.length === 0) return;
    if (action === 'delete') {
      setDeleteTarget({ kind: 'batch', count: selected.length });
      return;
    }
    setBusy(true);
    try {
      const summary = await adminAssetsApi.batch(selected, action);
      const verb = action === 'hide' ? '下架' : '恢复';
      if (summary.failed > 0) {
        toast.warning(`批量${verb}完成：成功 ${summary.succeeded} 张，失败 ${summary.failed} 张`);
      } else {
        toast.success(`批量${verb}完成：成功 ${summary.succeeded} 张`);
      }
      setSelected([]);
      reload();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : '批量操作失败');
    } finally {
      setBusy(false);
    }
  };

  const requestDelete = useCallback((row: AssetRow) => {
    setPreviewId(null);
    setDeleteTarget({ kind: 'single', row });
  }, []);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      if (deleteTarget.kind === 'single') {
        const res = await adminAssetsApi.remove(deleteTarget.row.id);
        toast.success(`已删除，连带清理 ${res.removedTasks} 条任务记录`);
        reload();
      } else {
        const summary = await adminAssetsApi.batch(selected, 'delete');
        if (summary.failed > 0) {
          toast.warning(`批量删除完成：成功 ${summary.succeeded} 张，失败 ${summary.failed} 张`);
        } else {
          toast.success(`批量删除完成：成功 ${summary.succeeded} 张`);
        }
        setSelected([]);
        reload();
      }
      setDeleteTarget(null);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : '删除失败');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminPage title="素材管理">
      {canReadProjects && (
        <SegmentedTabs
          value={section}
          onChange={changeSection}
          ariaLabel="素材管理与项目分类"
          className="mb-4"
          options={[
            { value: 'assets', label: '素材' },
            { value: 'projects', label: '项目分类' },
          ]}
        />
      )}

      {section === 'projects' ? (
        <ProjectsPanel onDataChanged={reload} />
      ) : (
        <>
          {/* 刷新失败但手上还有上一次的数据：只挂提示，不把整个列表藏起来 */}
          {error && data && <StaleError error={error} onRetry={reload} />}

          <FiltersView
            keyword={list.keyword}
            kind={list.kind}
            status={list.status}
            backend={list.backend}
            capability={list.capability}
            email={list.email}
            from={list.from}
            to={list.to}
            capabilityOptions={list.capabilityOptions}
            appliedChips={list.appliedChips}
            onKeywordChange={list.setKeyword}
            onKindChange={list.setKind}
            onStatusChange={list.setStatus}
            onBackendChange={list.setBackend}
            onCapabilityChange={list.setCapability}
            onEmailChange={list.setEmail}
            onRangeChange={list.setRange}
            onApply={list.applyFilters}
            onReset={resetFilters}
          />

          <ListView
            items={items}
            loading={loading}
            error={error}
            view={view}
            page={page}
            pageSize={pageSize}
            total={total}
            selected={selected}
            selectable={selectable}
            statusBusyId={statusBusyId}
            hasFilter={list.appliedChips.length > 0}
            allPageSelected={allPageSelected}
            somePageSelected={somePageSelected}
            busy={busy}
            canHide={can('asset.hide')}
            canDelete={can('asset.delete')}
            onRetry={reload}
            onResetFilters={resetFilters}
            onToggleSelected={toggleSelected}
            onSelectedChange={setSelected}
            onToggleSelectPage={toggleSelectPage}
            onClearSelection={clearSelection}
            onBatchHide={() => void runBatch('hide')}
            onBatchShow={() => void runBatch('show')}
            onBatchDelete={() => void runBatch('delete')}
            onViewChange={handleViewChange}
            onPreview={setPreviewId}
            onToggleStatus={(row, next) => void toggleStatus(row, next)}
            onDelete={requestDelete}
            onPageChange={changePage}
          />

          {previewIndex >= 0 && (
            <AssetPreview
              assets={items}
              index={previewIndex}
              statusBusyId={statusBusyId}
              canHide={can('asset.hide')}
              canDelete={can('asset.delete')}
              onIndexChange={(nextIndex) => setPreviewId(items[nextIndex]?.id ?? null)}
              onClose={() => setPreviewId(null)}
              onToggleStatus={(row, next) => void toggleStatus(row, next)}
              onDelete={requestDelete}
            />
          )}

          {deleteTarget && (
            deleteTarget.kind === 'batch' ? (
              <BatchDeleteDialog
                open
                count={deleteTarget.count}
                loading={busy}
                onCancel={() => setDeleteTarget(null)}
                onConfirm={() => void confirmDelete()}
              />
            ) : (
              <ConfirmDialog
                open
                title="删除"
                description="删除后无法恢复。"
                danger
                confirmText="删除"
                loading={busy}
                onCancel={() => setDeleteTarget(null)}
                onConfirm={() => void confirmDelete()}
              />
            )
          )}
        </>
      )}
    </AdminPage>
  );
}
