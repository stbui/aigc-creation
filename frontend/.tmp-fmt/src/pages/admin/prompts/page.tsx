import { useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus } from 'lucide-react';

import { adminPromptsApi } from './api';
import {
  AdminPage,
  ActionButton,
  ConfirmDialog,
  Notice,
  Panel,
  StaleError,
} from './components';
import { useAdmin, useToast } from './hooks';
import { DEFAULT_SORT } from './constants';
import { CreateView } from './CreateView';
import { EditView } from './EditView';
import { FiltersView } from './FiltersView';
import { ListView } from './ListView';
import { usePromptColumns } from './PromptColumns';
import { useCreate } from './useCreate';
import { useDelete } from './useDelete';
import { usePromptForm, buildPromptPayload } from './usePromptForm';
import { useList } from './useList';
import { usePromptStatus } from './usePromptStatus';
import { useUpdate } from './useUpdate';
import { useWriteLock } from './useWriteLock';

/**
 * 提示词管理（`/admin/prompts`）。
 *
 * 可复用的提示词资产库：标题 / 分类 / 模态 / 正文 / 反向提示词 / 标签。C 端页面
 * 暂未接入，本页是唯一入口；删除为物理删除，没有引用保护。
 *
 * ## 模块划分
 *
 * 取数与筛选在 `useList`，表单草稿在 `usePromptForm`，四条写路径共用一把互斥
 * 锁（`useWriteLock` 注入 `useCreate` / `useUpdate` / `usePromptStatus` /
 * `useDelete`）；列表 / 筛选 / 新建 / 编辑各自成板块视图。本文件只做编排、
 * 校验分发。
 */
export function AdminPromptsPage() {
  const toast = useToast();
  const { can } = useAdmin();
  const readable = can('prompt.read');
  const writable = can('prompt.write');

  const [searchParams] = useSearchParams();

  const list = useList();
  const { busy, run } = useWriteLock();
  const create = useCreate(run);
  const update = useUpdate(run);
  const status = usePromptStatus(run);
  const del = useDelete(run);
  const form = usePromptForm();

  const columns = usePromptColumns({
    writable,
    busy,
    onEdit: form.openEdit,
    onToggle: (row) => void status.toggle(row),
    onDelete: del.requestDelete,
  });

  /**
   * 命令面板「新建提示词」带 ?create=1 进入：只打开表单，不自动保存。
   * 消费后置位 ref，避免地址栏参数仍在时每次渲染都重开表单。
   */
  const createIntentApplied = useRef(false);
  useEffect(() => {
    if (searchParams.get('create') !== '1' || createIntentApplied.current) return;
    createIntentApplied.current = true;
    form.openCreate();
  }, [searchParams, form.openCreate]);

  /** 表单校验集中在 `buildPromptPayload`：首条错误文案塞进抽屉表单错误态，不落请求。 */
  const submit = async () => {
    const payload = buildPromptPayload(form.draft);
    if (!payload.ok) {
      form.setFormError(payload.error);
      return;
    }
    const ok = form.editing
      ? await update.update(form.editing.id, payload.body)
      : await create.create(payload.body);
    if (ok) form.close();
  };

  /*
   * 列表 GET 要求 prompt.read；没有它的账号连列表都拉不到，
   * 不能渲染一个写着「仅可查看」却 403 的表格。
   */
  if (!readable) {
    return (
      <AdminPage title="提示词管理" description="可复用的提示词资产库。">
        <Panel title="提示词列表">
          <Notice tone="warn" className="mb-0">
            当前账号没有 prompt.read 权限，无法查看提示词库。如需访问，请联系管理员调整角色权限。
          </Notice>
        </Panel>
      </AdminPage>
    );
  }

  return (
    <AdminPage
      title="提示词管理"
      description="可复用的提示词资产库；按分类、模态与标签归类，供后续 C 端与工具侧引用。"
      actions={
        <ActionButton
          variant="default"
          size="sm"
          icon={Plus}
          disabled={!writable}
          onClick={form.openCreate}
        >
          新建提示词
        </ActionButton>
      }
    >
      <FiltersView
        keyword={list.keyword}
        onKeywordChange={list.setKeyword}
        category={list.category}
        onCategoryChange={list.setCategory}
        categories={list.categories}
        modality={list.modality}
        onModalityChange={list.setModality}
        enabled={list.enabled}
        onEnabledChange={list.setEnabled}
        appliedChips={list.appliedChips}
        onApply={list.applyFilters}
        onReset={list.resetFilters}
      />

      {/* 刷新失败但手上还有上一次的数据：只挂提示，不把整个列表藏起来 */}
      {list.error && list.rows.length > 0 && (
        <StaleError error={list.error} onRetry={() => void list.reload()} />
      )}

      <ListView
        columns={columns}
        rows={list.rows}
        loading={list.loading}
        error={list.error}
        total={list.data?.total ?? 0}
        page={list.data?.page ?? 1}
        pageSize={list.data?.pageSize ?? 20}
        sort={list.appliedSort}
        onSortChange={(sort) => void list.setQuery({ sort: sort ?? DEFAULT_SORT })}
        writable={writable}
        busy={busy}
        hasFilter={list.hasFilter}
        onEdit={form.openEdit}
        onToggle={(row) => void status.toggle(row)}
        onDelete={del.requestDelete}
        onPageChange={list.setPage}
        onRetry={() => void list.reload()}
        onResetFilters={list.resetFilters}
        onCreate={form.openCreate}
      />

      <CreateView
        open={form.open && form.editing === null}
        draft={form.draft}
        formError={form.formError}
        isDirty={form.isDirty}
        busy={busy}
        categories={list.categories}
        onPatch={form.patch}
        onClose={form.close}
        onSubmit={() => void submit()}
      />

      <EditView
        open={form.open && form.editing !== null}
        editing={form.editing}
        draft={form.draft}
        formError={form.formError}
        isDirty={form.isDirty}
        busy={busy}
        categories={list.categories}
        onPatch={form.patch}
        onClose={form.close}
        onSubmit={() => void submit()}
      />

      <ConfirmDialog
        open={del.target !== null}
        title="删除"
        description="删除后无法恢复。"
        danger
        confirmText="删除"
        loading={busy}
        onCancel={del.cancel}
        onConfirm={() => void del.remove()}
      />
    </AdminPage>
  );
}
