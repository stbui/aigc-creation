import { useState } from 'react';
import { adminTemplateCatalogApi } from './api';
import { useToast } from './hooks';
import { buildCategoryPayload, buildGroupPayload, buildItemPayload } from './utils';
import type {
  AdminTemplateCategory,
  AdminTemplateGroup,
  AdminTemplateItem,
} from './types';

type DeleteTarget =
  | { kind: 'category'; id: string; name: string; impact: string[] }
  | { kind: 'group'; id: string; name: string; impact: string[] }
  | { kind: 'item'; id: string; name: string; impact: string[] };

type DrawerState<Entity> =
  | { mode: 'create' | 'edit'; target?: Entity }
  | null;

/**
 * 写真模板的写操作编排（领域动作，不套 CRUD 名）。
 *
 * 三级结构（一级分类 → 二级分类 → 模板）各有一套保存与级联删除，校验都集中在
 * `buildXxxPayload`。把这三套保存、复制、删除集中到一个领域 hook，页面层只保留
 * 选中态（categoryId / groupId / 搜索 / 筛选）与三个抽屉的开关态 —— 写操作的
 * toast、收尾、刷新不该散在页面里。
 *
 * 选中态由页面持有并通过 `deps` 注入：删除当前选中分类 / 分组后需要回落，新建
 * 分类 / 分组后需要自动选中，这些回写都走页面传入的 setter，hook 不复制一份选中
 * 状态（避免两份真相）。成功后由本 hook `reload`。
 */
export function useTemplateCatalog({
  reload,
  selectedCategoryId,
  selectedGroupId,
  groupById,
  setSelectedCategoryId,
  setSelectedGroupId,
}: {
  reload: (opts?: { silent?: boolean }) => Promise<void>;
  selectedCategoryId: string | null;
  selectedGroupId: string | null;
  groupById: Map<string, AdminTemplateGroup>;
  setSelectedCategoryId: (id: string | null) => void;
  setSelectedGroupId: (id: string | null) => void;
}) {
  const toast = useToast();
  const [saving, setSaving] = useState(false);

  const [categoryDrawer, setCategoryDrawer] = useState<DrawerState<AdminTemplateCategory>>(null);
  const [groupDrawer, setGroupDrawer] = useState<DrawerState<AdminTemplateGroup>>(null);
  const [itemDrawer, setItemDrawer] = useState<
    (DrawerState<AdminTemplateItem> & { groupId?: string | null }) | null
  >(null);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [previewItem, setPreviewItem] = useState<AdminTemplateItem | null>(null);

  const saveCategory = async (draft: Parameters<typeof buildCategoryPayload>[0]) => {
    const payload = buildCategoryPayload(draft);
    if (!payload.ok) {
      toast.error(payload.error ?? '请检查表单');
      return;
    }
    setSaving(true);
    try {
      if (categoryDrawer?.target) {
        await adminTemplateCatalogApi.updateCategory(categoryDrawer.target.id, payload.value!);
        toast.success('一级分类已更新');
      } else {
        const created = await adminTemplateCatalogApi.createCategory(payload.value!);
        toast.success('一级分类已创建');
        // 新建一级分类后自动选中它，右侧立即切到该分类视图
        setSelectedCategoryId(created.id);
        setSelectedGroupId(null);
      }
      await reload();
      setCategoryDrawer(null);
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : '保存失败');
    } finally {
      setSaving(false);
    }
  };

  const saveGroup = async (draft: Parameters<typeof buildGroupPayload>[0]) => {
    const categoryIdForCreate = selectedCategoryId;
    if (!categoryIdForCreate) {
      // 进入「新建二级分类」抽屉前页面已保证有选中分类；这里兜底提示
      toast.error('请先选择或创建一个一级分类');
      return;
    }
    const payload = buildGroupPayload(draft);
    if (!payload.ok) {
      toast.error(payload.error ?? '请检查表单');
      return;
    }
    setSaving(true);
    try {
      if (groupDrawer?.target) {
        await adminTemplateCatalogApi.updateGroup(groupDrawer.target.id, payload.value!);
        toast.success('二级分类已更新');
      } else {
        const created = await adminTemplateCatalogApi.createGroup({
          categoryId: categoryIdForCreate,
          ...payload.value!,
        });
        toast.success('二级分类已创建');
        setSelectedCategoryId(categoryIdForCreate);
        setSelectedGroupId(created.id);
      }
      await reload();
      setGroupDrawer(null);
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : '保存失败');
    } finally {
      setSaving(false);
    }
  };

  const saveItem = async (
    draft: Parameters<typeof buildItemPayload>[0],
    groupId: string,
  ) => {
    const group = groupById.get(groupId);
    if (!group) {
      toast.error('模板所属分组不存在，请刷新后重试');
      return;
    }
    const payload = buildItemPayload(draft);
    if (!payload.ok) {
      toast.error(payload.error ?? '请检查表单');
      return;
    }
    setSaving(true);
    try {
      if (itemDrawer?.target) {
        await adminTemplateCatalogApi.updateItem(itemDrawer.target.id, payload.value!);
        toast.success('模板已更新');
      } else {
        await adminTemplateCatalogApi.createItem({
          groupId: group.id,
          ...payload.value!,
        });
        toast.success('模板已创建');
      }
      await reload();
      setItemDrawer(null);
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : '保存失败');
    } finally {
      setSaving(false);
    }
  };

  /**
   * 复制模板：同分组内新建一条副本，提示词 / 图片 / 标签 / 排序全部沿用。
   * 副本默认停用 —— 直接上架会在 C 端出现两张完全相同的模板。
   */
  const copyItem = async (item: AdminTemplateItem) => {
    const suffix = '（副本）';
    const base = item.name.endsWith(suffix) ? item.name : `${item.name}${suffix}`;
    const name = base.length <= 40 ? base : `${base.slice(0, 40 - suffix.length)}${suffix}`;
    setSaving(true);
    try {
      await adminTemplateCatalogApi.createItem({
        groupId: item.groupId,
        name,
        prompt: item.prompt,
        imageUrl: item.imageUrl,
        tags: item.tags,
        sortOrder: item.sortOrder,
        enabled: false,
      });
      toast.success(`已复制「${item.name}」`, '副本为停用状态，确认内容后再启用。');
      await reload();
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : '复制失败');
    } finally {
      setSaving(false);
    }
  };

  /** 删除后回写：被删的是当前选中分类 / 分组 / 预览项时，把选中态回落 */
  const runDelete = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      if (deleteTarget.kind === 'category') {
        await adminTemplateCatalogApi.removeCategory(deleteTarget.id);
        if (deleteTarget.id === selectedCategoryId) {
          setSelectedCategoryId(null);
          setSelectedGroupId(null);
        }
      } else if (deleteTarget.kind === 'group') {
        await adminTemplateCatalogApi.removeGroup(deleteTarget.id);
        if (deleteTarget.id === selectedGroupId) setSelectedGroupId(null);
      } else {
        await adminTemplateCatalogApi.removeItem(deleteTarget.id);
        if (previewItem?.id === deleteTarget.id) setPreviewItem(null);
      }
      toast.success(`已删除「${deleteTarget.name}」`);
      setDeleteTarget(null);
      await reload();
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : '删除失败');
    } finally {
      setSaving(false);
    }
  };

  return {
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
  };
}
