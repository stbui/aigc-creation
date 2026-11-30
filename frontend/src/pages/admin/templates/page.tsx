import { useEffect, useMemo, useState } from 'react';
import { Plus } from 'lucide-react';

import {
  ActionButton,
  AdminPage,
  ConfirmDialog,
  EmptyState,
  ListError,
  PageSkeleton,
  RefreshButton,
} from './components';
import { useAdmin } from './hooks';
import {
  EMPTY_CATEGORY,
  EMPTY_GROUP,
  EMPTY_ITEM,
  toCategoryDraft,
  toGroupDraft,
  toItemDraft,
} from './constants';
import { CategoryFormDrawer, GroupFormDrawer, ItemFormDrawer } from './forms';
import { CategorySidebar } from './CategorySidebar';
import { TemplateWorkspace, type StatusFilter } from './TemplateWorkspace';
import { TemplatePreviewDialog } from './TemplatePreviewDialog';
import { useList } from './useList';
import { useTemplateCatalog } from './useTemplateCatalog';
import type { AdminTemplateCategory } from './types';

/**
 * 写真模板管理（`/admin/templates`）。
 *
 * 两栏工作台：
 *   左侧分类目录（一级分类 + 选中分类下的二级分类）
 *   右侧模板工作区（搜索 / 状态筛选 / 卡片网格 / 预览）
 *
 * 三级结构：一级分类（主题）→ 二级分类（来源文章 / 风格）→ 模板（图 + 提示词 + 标签）。
 * 一级/二级分类删除会级联删除下级内容，确认弹窗列出影响面；模板删除不可恢复。
 *
 * 目录取数在 `useList`；三级实体的保存 / 复制 / 删除与抽屉开关态集中在
 * `useTemplateCatalog` 领域 hook（级联删除是领域动作，不套 CRUD 名）；本文件只
 * 保留选中态（categoryId / groupId / 搜索 / 筛选）、选中回落副作用与视图编排。
 */
export function AdminTemplatesPage() {
  const { can } = useAdmin();
  const writable = can('template.write');

  const { data, categories, loading, error, reload } = useList();

  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [groupId, setGroupId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [tagFilter, setTagFilter] = useState<string | null>(null);

  const groupById = useMemo(
    () =>
      new Map(
        categories.flatMap((category) => category.groups.map((group) => [group.id, group] as const)),
      ),
    [categories],
  );

  const catalog = useTemplateCatalog({
    reload,
    selectedCategoryId: categoryId,
    selectedGroupId: groupId,
    groupById,
    setSelectedCategoryId: setCategoryId,
    setSelectedGroupId: setGroupId,
  });
  const {
    saving,
    categoryDrawer,
    setCategoryDrawer,
    groupDrawer,
    setGroupDrawer,
    itemDrawer,
    setItemDrawer,
    deleteTarget,
    setDeleteTarget,
    previewItem,
    setPreviewItem,
    saveCategory,
    saveGroup,
    saveItem,
    copyItem,
    runDelete,
  } = catalog;

  const selectedCategory =
    categories.find((category) => category.id === categoryId) ?? null;
  const selectedGroup =
    selectedCategory?.groups.find((group) => group.id === groupId) ?? null;

  // 选中的分类/分组被删除后自动回落到上一级，避免右侧停留在不存在的实体上。
  // 删除的回写在 useTemplateCatalog 里已经把 categoryId/groupId 置空，这里只兜底
  // 「分类还在但其下分组被删」的交叉情况。
  useEffect(() => {
    if (categoryId && !categories.some((category) => category.id === categoryId)) {
      setCategoryId(null);
      setGroupId(null);
    }
  }, [categories, categoryId]);

  useEffect(() => {
    if (!categoryId) {
      if (groupId) setGroupId(null);
      return;
    }
    const category = categories.find((item) => item.id === categoryId);
    if (!category) return;
    if (groupId && !category.groups.some((group) => group.id === groupId)) {
      setGroupId(null);
    }
  }, [categories, categoryId, groupId]);

  const totalItems = useMemo(
    () =>
      categories.reduce(
        (sum, category) =>
          sum + category.groups.reduce((groupSum, group) => groupSum + group.itemCount, 0),
        0,
      ),
    [categories],
  );

  const groupNameById = useMemo(
    () =>
      new Map(
        categories.flatMap((category) =>
          category.groups.map((group) => [group.id, group.name] as const),
        ),
      ),
    [categories],
  );

  /** 模板编辑可能发生在「全部模板 / 一级分类」视图：此时 selectedGroup 为空，
   *  必须按条目自身的 groupId 找回所属分组，否则编辑抽屉会被条件渲染吞掉。 */
  const groupByIdForItem = groupById;

  /** 创建模板时的分组下拉：跨一级分类展开，标签带上分类名避免同名分组混淆。 */
  const groupOptions = useMemo(
    () =>
      categories.flatMap((category) =>
        category.groups.map((group) => ({
          value: group.id,
          label: `${category.name} / ${group.name}`,
        })),
      ),
    [categories],
  );

  const itemDrawerGroup = itemDrawer?.target
    ? (groupByIdForItem.get(itemDrawer.target.groupId) ?? null)
    : itemDrawer?.groupId
      ? (groupByIdForItem.get(itemDrawer.groupId) ?? null)
      : selectedGroup;

  const formItems = useMemo(() => {
    if (selectedGroup) return selectedGroup.items;
    if (selectedCategory) return selectedCategory.groups.flatMap((group) => group.items);
    return categories.flatMap((category) =>
      category.groups.flatMap((group) => group.items),
    );
  }, [categories, selectedCategory, selectedGroup]);

  const filteredItems = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return formItems.filter((item) => {
      if (statusFilter === 'enabled' && !item.enabled) return false;
      if (statusFilter === 'disabled' && item.enabled) return false;
      if (tagFilter && !item.tags.includes(tagFilter)) return false;
      if (!keyword) return true;
      return [item.name, item.prompt, ...item.tags].some((value) =>
        value.toLowerCase().includes(keyword),
      );
    });
  }, [formItems, search, statusFilter, tagFilter]);

  const panelTitle = selectedGroup
    ? `${selectedCategory?.name ?? ''} / ${selectedGroup.name}`
    : selectedCategory
      ? selectedCategory.name
      : '全部模板';

  const emptyText = useMemo(() => {
    if (search.trim() || statusFilter !== 'all' || tagFilter) {
      return { title: '没有匹配的模板', desc: '换一个关键词、清除标签筛选，或把状态筛选切回「全部」。' };
    }
    if (selectedGroup) {
      return { title: '该分组下还没有模板', desc: '点击右上角「新建模板」添加图片、提示词与标签。' };
    }
    if (selectedCategory) {
      return {
        title: '该分类下还没有模板',
        desc: '先在左侧创建二级分类，再在二级分类下新建模板。',
      };
    }
    return { title: '还没有模板分类', desc: '点击左侧「新建」开始搭建目录。' };
  }, [search, statusFilter, tagFilter, selectedCategory, selectedGroup]);

  const categoryInitial = useMemo(
    () => (categoryDrawer?.target ? toCategoryDraft(categoryDrawer.target) : EMPTY_CATEGORY),
    [categoryDrawer],
  );
  const groupInitial = useMemo(
    () => (groupDrawer?.target ? toGroupDraft(groupDrawer.target) : EMPTY_GROUP),
    [groupDrawer],
  );
  const itemInitial = useMemo(
    () => (itemDrawer?.target ? toItemDraft(itemDrawer.target) : EMPTY_ITEM),
    [itemDrawer],
  );

  /** 页头「新建模板」入口：不要求先在左侧选中二级分类。
   *  没有任何二级分类时无法落库，直接提示去建目录，避免打开一个空抽屉。 */
  const openCreateItem = () => {
    if (groupOptions.length === 0) {
      // 校验失败提示由抽屉 / hook 处理；这里只是不开空抽屉
      setItemDrawer({ mode: 'create', groupId: selectedGroup?.id ?? null });
      return;
    }
    setItemDrawer({ mode: 'create', groupId: selectedGroup?.id ?? null });
  };

  /** 点击卡片上的分组名：定位到左侧目录的对应二级分类。 */
  const selectGroupById = (nextGroupId: string) => {
    const category = categories.find((item) =>
      item.groups.some((group) => group.id === nextGroupId),
    );
    if (!category) return;
    setCategoryId(category.id);
    setGroupId(nextGroupId);
    setTagFilter(null);
  };

  const requestDeleteCategory = (category: AdminTemplateCategory) => {
    const itemCount = category.groups.reduce((sum, group) => sum + group.itemCount, 0);
    setDeleteTarget({
      kind: 'category',
      id: category.id,
      name: category.name,
      impact: [
        `将删除 ${category.groups.length} 个二级分类`,
        `将删除 ${itemCount} 套模板（不可恢复）`,
      ],
    });
  };

  const requestDeleteGroup = (group: { id: string; name: string; itemCount: number }) => {
    setDeleteTarget({
      kind: 'group',
      id: group.id,
      name: group.name,
      impact: [`将删除该分组下的 ${group.itemCount} 套模板（不可恢复）`],
    });
  };

  const requestDeleteItem = (item: { id: string; name: string }) => {
    setDeleteTarget({
      kind: 'item',
      id: item.id,
      name: item.name,
      impact: ['删除后模板与提示词不可恢复；C 端将不再展示'],
    });
  };

  if (loading && !data) {
    return (
      <PageSkeleton
        title="写真模板"
        description="维护 C 端 /template 的模板目录：一级分类、二级分类与模板条目。"
        cards={6}
      />
    );
  }
  if (error && !data) {
    return <ListError error={error} onRetry={() => void reload()} />;
  }
  if (!data) return <EmptyState title="还没有模板目录" />;

  return (
    <AdminPage
      title="写真模板"
      actions={
        <>
          {writable && (
            <ActionButton icon={Plus} onClick={openCreateItem}>
              新建模板
            </ActionButton>
          )}
          <RefreshButton onRefresh={() => void reload()} loading={loading} />
        </>
      }
    >

      <div className="grid grid-cols-[300px_minmax(0,1fr)] items-start gap-4">
        <CategorySidebar
          categories={categories}
          categoryId={categoryId}
          groupId={groupId}
          totalItems={totalItems}
          writable={writable}
          onSelectAll={() => {
            setCategoryId(null);
            setGroupId(null);
            setTagFilter(null);
          }}
          onSelectCategory={(nextCategoryId) => {
            setCategoryId(nextCategoryId);
            setGroupId(null);
            setTagFilter(null);
          }}
          onSelectGroup={(nextCategoryId, nextGroupId) => {
            setCategoryId(nextCategoryId);
            setGroupId(nextGroupId);
            setTagFilter(null);
          }}
          onCreateCategory={() => setCategoryDrawer({ mode: 'create' })}
          onEditCategory={(category) =>
            setCategoryDrawer({ mode: 'edit', target: category })
          }
          onDeleteCategory={requestDeleteCategory}
          onCreateGroup={() => setGroupDrawer({ mode: 'create' })}
          onEditGroup={(group) => setGroupDrawer({ mode: 'edit', target: group })}
          onDeleteGroup={requestDeleteGroup}
        />

        <TemplateWorkspace
          title={panelTitle}
          items={filteredItems}
          groupNameById={groupNameById}
          search={search}
          statusFilter={statusFilter}
          emptyTitle={emptyText.title}
          emptyDesc={emptyText.desc}
          writable={writable}
          canCreateGroup={Boolean(selectedCategory && !selectedGroup)}
          canCreateItem={Boolean(selectedGroup)}
          showGroupName={!selectedGroup}
          scopeKey={`${categoryId ?? 'all'}:${groupId ?? 'all'}`}
          onSearchChange={setSearch}
          onStatusChange={setStatusFilter}
          tagFilter={tagFilter}
          onTagFilter={setTagFilter}
          onClearFilters={() => {
            setSearch('');
            setStatusFilter('all');
            setTagFilter(null);
          }}
          onCreateGroup={() => setGroupDrawer({ mode: 'create' })}
          onCreateItem={() =>
            setItemDrawer({ mode: 'create', groupId: selectedGroup?.id ?? null })
          }
          onPreview={setPreviewItem}
          onEdit={(item) => setItemDrawer({ mode: 'edit', target: item })}
          onCopy={(item) => void copyItem(item)}
          onDelete={requestDeleteItem}
          onGroupClick={selectGroupById}
        />
      </div>

      {categoryDrawer && (
        <CategoryFormDrawer
          mode={categoryDrawer.mode}
          initial={categoryInitial}
          saving={saving}
          onClose={() => setCategoryDrawer(null)}
          onSubmit={(draft) => void saveCategory(draft)}
        />
      )}
      {groupDrawer && selectedCategory && (
        <GroupFormDrawer
          mode={groupDrawer.mode}
          categoryName={selectedCategory.name}
          initial={groupInitial}
          saving={saving}
          onClose={() => setGroupDrawer(null)}
          onSubmit={(draft) => void saveGroup(draft)}
        />
      )}
      {itemDrawer && (itemDrawer.target || groupOptions.length > 0) && (
        <ItemFormDrawer
          mode={itemDrawer.mode}
          groupName={itemDrawerGroup?.name ?? ''}
          groups={groupOptions}
          initialGroupId={
            itemDrawer.target?.groupId ?? itemDrawer.groupId ?? selectedGroup?.id ?? null
          }
          initial={itemInitial}
          saving={saving}
          onClose={() => setItemDrawer(null)}
          onSubmit={(draft, groupId) => void saveItem(draft, groupId)}
        />
      )}

      <TemplatePreviewDialog item={previewItem} onClose={() => setPreviewItem(null)} />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={deleteTarget ? `删除「${deleteTarget.name}」？` : '确认删除'}
        description="删除后不可恢复；C 端会立即不再展示相关内容。"
        impact={deleteTarget?.impact}
        danger
        confirmText="删除"
        loading={saving}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void runDelete()}
      />
    </AdminPage>
  );
}
