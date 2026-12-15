import { useEffect, useState, type ReactNode } from 'react';

import {
  SkuHistoryContent,
  SkuResultPanel,
  ToolShell,
  type SkuRegion,
  type ToolAsset,
  type ToolSettings,
} from './components';
import { ProductSkuExamplePanel } from './ExamplePanel';
import { MAX_REGIONS, type SkuBatchResult } from './constants';
import { SKU_PAGE_CLASSES } from './pageClasses';
import { ProductSkuWorkspaceTabs, type SkuWorkspaceTab } from './WorkspaceTabs';
import { useCreditCost } from './hooks';
import type { SkuBatchGroup } from './utils';

interface ProductSkuWorkspaceProps {
  template: ToolAsset | null;
  regions: SkuRegion[];
  itemCount: number;
  settingsSeed: number;
  defaultRatio: string;
  defaultResolution: string;
  validationMessage: string | null;
  submitting: boolean;
  formValid: boolean;
  onSubmit: (inputs: ToolAsset[], settings: ToolSettings) => Promise<void>;
  batchItems: SkuBatchResult[];
  galleryLoading: boolean;
  galleryError: string | null;
  failedNotice: string | null;
  activeResultId: string | null;
  onActiveResultChange: (id: string | null) => void;
  onRefresh: () => void;
  onRetryFailed: (itemId?: string) => void;
  onDownloadAll: () => void;
  historyGroups: SkuBatchGroup[];
  onOpenHistory: (group: SkuBatchGroup) => void;
  onRestoreHistory: (group: SkuBatchGroup) => void;
  onDownloadHistory: (group: SkuBatchGroup) => void;
  /** 画布是否处于框选编辑态 */
  editorOpen: boolean;
  onEditRegions: () => void;
  onRegionsChange: (regions: SkuRegion[]) => void;
  children: ReactNode;
}

/**
 * SKU 页的 ToolShell 编排：左表单 / 右「功能示例 / 创作画布 / 创作结果」工作区。
 *
 * 批次状态仍在 `page.tsx`，这里只把面板拼起来，避免页面文件继续膨胀。
 */
export function ProductSkuWorkspace({
  template,
  regions,
  itemCount,
  settingsSeed,
  defaultRatio,
  defaultResolution,
  validationMessage,
  submitting,
  formValid,
  onSubmit,
  batchItems,
  galleryLoading,
  galleryError,
  failedNotice,
  activeResultId,
  onActiveResultChange,
  onRefresh,
  onRetryFailed,
  onDownloadAll,
  historyGroups,
  onOpenHistory,
  onRestoreHistory,
  onDownloadHistory,
  editorOpen,
  onEditRegions,
  onRegionsChange,
  children,
}: ProductSkuWorkspaceProps) {
  const [tab, setTab] = useState<SkuWorkspaceTab>('example');

  /* 框选入口在左栏模板卡与画布上都有，任一处进入编辑都要把画布页签切到前面 */
  useEffect(() => {
    if (editorOpen) setTab('canvas');
  }, [editorOpen]);

  /* 新批次或历史批次落到画布上时，同一位置切回「创作画布」 */
  const batchKey = batchItems.map((item) => item.id).join('|');
  useEffect(() => {
    if (batchKey) setTab('canvas');
  }, [batchKey]);

  const openHistory = (group: SkuBatchGroup) => {
    setTab('canvas');
    onOpenHistory(group);
  };

  /*
   * 每个 SKU 各建一条任务、各扣一份单价 —— 按钮上按数量折算总价，
   * 单价取 `GET /capabilities` 的运行时生效价，与建单扣费同源。
   */
  const skuCount = Math.max(itemCount, 1);
  const unitCreditCost = useCreditCost('sku_image');
  const creditLabel =
    unitCreditCost == null
      ? undefined
      : unitCreditCost > 0
        ? `本次消耗 ${unitCreditCost * skuCount} 积分`
        : '免费';

  return (
    <ToolShell
      key={`sku-${settingsSeed}`}
      capability="sku_image"
      pageClass={SKU_PAGE_CLASSES}
      title="商品SKU图"
      desc="一张图，批量套出版式完全一致的整组 SKU 图。"
      upload={null}
      settings={{ ratio: true, resolution: true, defaultRatio, defaultResolution }}
      submitLabel={`生成SKU图 × ${skuCount}`}
      creditLabel={creditLabel}
      emptyDesc="上传模板图、框选变体区域并编辑 SKU 清单后，批量结果会显示在这里"
      hint={validationMessage ?? undefined}
      formValid={formValid}
      submitting={submitting}
      result={null}
      onSubmit={onSubmit}
      resultPane={
        <ProductSkuWorkspaceTabs
          tab={tab}
          onTabChange={setTab}
          historyCount={historyGroups.length}
          example={<ProductSkuExamplePanel />}
          canvas={
            <SkuResultPanel
              items={batchItems}
              source={template ? { url: template.url, label: template.name, regions } : null}
              error={galleryError}
              notice={failedNotice}
              activeId={activeResultId}
              onActiveChange={onActiveResultChange}
              onDownloadAll={onDownloadAll}
              onRetryFailed={onRetryFailed}
              retrying={submitting}
              editing={editorOpen}
              onEditRegions={onEditRegions}
              onRegionsChange={onRegionsChange}
              maxRegions={MAX_REGIONS}
            />
          }
          history={
            <SkuHistoryContent
              items={historyGroups}
              loading={galleryLoading}
              error={galleryError}
              activeId={activeResultId}
              onOpen={openHistory}
              onRestore={onRestoreHistory}
              onDownload={onDownloadHistory}
              onRetry={onRefresh}
            />
          }
        />
      }
    >
      {children}
    </ToolShell>
  );
}
