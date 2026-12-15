import { useToolDraft } from '../../hooks/useToolDraft';
import { useCallback, useMemo, useState } from 'react';

import {
  MAX_SKU_NAME,
  MAX_SKUS,
  type SkuItem,
} from './constants';
import type { SkuRegion, ToolAsset } from './components';
import { assetsApi, toToolAsset } from './api';
import { assetIdForUrl } from '../../domain/media';
import { useProject } from '../../hooks/useProject';
import { useUploadLimits } from '../../context/UploadLimitsContext';
import { useGenerateError } from '../../hooks/useGenerateError';
import {
  cloneSkuItem,
  createSkuItem,
  patchSkuVariant,
  syncVariants,
  type RestoredSkuDraft,
} from './utils';
import { useApp } from '../../ui';

interface UseSkuDraftOptions {
  /** 模板图变化时清空上一批结果 */
  onResetBatch: () => void;
}

/**
 * SKU 草稿状态：模板图 / 变体区域 / SKU 清单及全部编辑动作。
 *
 * 页面只保留「选素材 / 提交 / 历史恢复」这些跨模块编排；清单增删、名称与
 * 区域说明更新、参考图上传、校验汇总都收口在这里，避免 `page.tsx` 继续膨胀。
 */
export function useSkuDraft({ onResetBatch }: UseSkuDraftOptions) {
  const { message } = useApp();
  const { allowedLabel, isSupportedImageFile, validateImageFile } = useUploadLimits();
  const { ensureProject } = useProject();
  const reportError = useGenerateError();

  const [
    { template, regions, items, defaultRatio, defaultResolution },
    {
      template: setTemplate,
      regions: setRegions,
      items: setItems,
      defaultRatio: setDefaultRatio,
      defaultResolution: setDefaultResolution,
    },
  ] = useToolDraft(() => ({
    template: null as ToolAsset | null,
    regions: [] as SkuRegion[],
    items: [createSkuItem([])],
    defaultRatio: '1:1',
    defaultResolution: '1k',
  }));
  const [uploading, setUploading] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [referenceBusy, setReferenceBusy] = useState<string | null>(null);
  const [settingsSeed, setSettingsSeed] = useState(0);

  const applyTemplate = useCallback((next: ToolAsset) => {
    setTemplate(next);
    setRegions([]);
    setItems([createSkuItem([])]);
    onResetBatch();
    setEditorOpen(true);
  }, [onResetBatch]);

  const uploadTemplate = useCallback(async (files: FileList | File[]) => {
    const file = Array.from(files).find(isSupportedImageFile);
    if (!file) {
      message.warning(`请选择图片文件（${allowedLabel}）`);
      return;
    }
    const error = await validateImageFile(file);
    if (error) {
      message.error(error);
      return;
    }
    setUploading(true);
    try {
      const projectId = await ensureProject();
      const asset = await assetsApi.upload(file, projectId);
      applyTemplate(toToolAsset(asset, file.name));
      message.success('模板图已上传，请框选变体区域');
    } catch (error) {
      reportError(error);
    } finally {
      setUploading(false);
    }
  }, [allowedLabel, applyTemplate, ensureProject, isSupportedImageFile, message, reportError, validateImageFile]);

  const setVariantReference = useCallback((itemKey: number, regionId: string, reference: ToolAsset | undefined) => {
    setItems((current) => patchSkuVariant(current, itemKey, regionId, { reference }));
  }, []);

  const uploadReferenceFile = useCallback(async (
    file: File | undefined,
    itemKey: number,
    regionId: string,
  ) => {
    if (!file) return;
    if (!isSupportedImageFile(file)) {
      message.warning(`请选择图片文件（${allowedLabel}）`);
      return;
    }
    const error = await validateImageFile(file);
    if (error) {
      message.error(error);
      return;
    }
    const busyKey = `${itemKey}:${regionId}`;
    setReferenceBusy(busyKey);
    try {
      const projectId = await ensureProject();
      const asset = await assetsApi.upload(file, projectId);
      setVariantReference(itemKey, regionId, toToolAsset(asset, file.name));
      message.success('参考图已上传');
    } catch (error) {
      reportError(error);
    } finally {
      setReferenceBusy((current) => (current === busyKey ? null : current));
    }
  }, [allowedLabel, ensureProject, isSupportedImageFile, message, reportError, setVariantReference, validateImageFile]);

  /** 画布内框选即时回写：区域变化后重排每行变体，保留仍然存在的区域内容 */
  const updateRegions = useCallback((next: SkuRegion[]) => {
    setRegions(next);
    setItems((current) => syncVariants(current.length > 0 ? current : [createSkuItem(next)], next));
  }, []);

  const closeEditor = useCallback(() => setEditorOpen(false), []);

  const updateItemName = useCallback((key: number, name: string) => {
    setItems((current) => current.map((item) => (item.key === key ? { ...item, name } : item)));
  }, []);

  const updateInstruction = useCallback((itemKey: number, regionId: string, instruction: string) => {
    setItems((current) => patchSkuVariant(current, itemKey, regionId, { instruction }));
  }, []);

  const addSku = useCallback(() => {
    if (items.length >= MAX_SKUS) {
      message.warning(`最多添加 ${MAX_SKUS} 个 SKU`);
      return;
    }
    const source = items[items.length - 1] ?? createSkuItem(regions);
    setItems((current) => [...current, cloneSkuItem(source, `SKU ${current.length + 1}`)]);
  }, [items, message, regions]);

  const removeSku = useCallback((key: number) => {
    setItems((current) => (current.length <= 1 ? current : current.filter((item) => item.key !== key)));
  }, []);

  /** 与其它行重名的规范化名称（小写），供清单做即时提示 */
  const duplicateNames = useMemo(() => {
    const seen = new Set<string>();
    const duplicates = new Set<string>();
    for (const item of items) {
      const name = item.name.trim().toLowerCase();
      if (!name) continue;
      if (seen.has(name)) duplicates.add(name);
      else seen.add(name);
    }
    return duplicates;
  }, [items]);

  const validationMessage = useMemo(() => {
    if (items.length === 0) return '请至少添加 1 个 SKU';
    for (const [index, item] of items.entries()) {
      const name = item.name.trim();
      if (!name) return `请填写 SKU ${index + 1} 的名称`;
      if (name.length > MAX_SKU_NAME) return `SKU ${index + 1} 名称不能超过 ${MAX_SKU_NAME} 个字符`;
      if (duplicateNames.has(name.toLowerCase())) return `SKU 名称「${name}」重复`;
      for (const [regionIndex, region] of regions.entries()) {
        const variant = item.variants[region.id];
        if (!variant?.instruction.trim() && !variant?.reference) {
          return `请为 SKU ${index + 1} 的区域 ${regionIndex + 1} 填写说明或上传参考图`;
        }
      }
    }
    return null;
  }, [items, duplicateNames, regions]);

  /** 历史提交恢复：整体替换草稿并强制重建 ToolShell 的设置初值 */
  const applyDraft = useCallback((draft: RestoredSkuDraft) => {
    setTemplate(draft.template);
    setRegions(draft.regions);
    setItems(draft.items.length > 0 ? draft.items : [createSkuItem(draft.regions)]);
    setDefaultRatio(draft.defaultRatio);
    setDefaultResolution(draft.defaultResolution);
    setSettingsSeed((value) => value + 1);
  }, []);

  return {
    template,
    uploading,
    regions,
    items,
    editorOpen,
    previewUrl,
    referenceBusy,
    settingsSeed,
    defaultRatio,
    defaultResolution,
    applyTemplate,
    uploadTemplate,
    setVariantReference,
    uploadReferenceFile,
    updateRegions,
    closeEditor,
    updateItemName,
    updateInstruction,
    addSku,
    removeSku,
    duplicateNames,
    validationMessage,
    applyDraft,
    setPreviewUrl,
    /**
     * 预览地址对应的素材 id：签名过期时查看器凭它换新地址。
     *
     * 预览来自模板图或 SKU 变体参考图，两者都是带 id 的 `ToolAsset`；
     * 查不到时（理论上不会发生）回落地址本身。
     */
    previewAssetId: assetIdForUrl(previewUrl, [
      template,
      ...items.flatMap((item) => Object.values(item.variants).map((variant) => variant.reference)),
    ]),
    setEditorOpen,
  };
}
