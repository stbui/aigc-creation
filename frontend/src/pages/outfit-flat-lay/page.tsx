import { useCallback, useMemo, useRef, useState } from 'react';

import { useApp } from '../../ui';
import {
  AssetLibraryModal,
  MobileUploadModal,
  SplitPanel,
  ToolBatchOutputPane,
} from './components';
import { ExamplePanel } from './ExamplePanel';
import { OutfitFlatLayLeft } from './LeftInputPane';
import {
  BACKGROUND_OPTIONS,
  CAPABILITY,
  COMPLETION_OPTIONS,
  DISPLAY_OPTIONS,
  LIGHTING_OPTIONS,
  MAX_IMAGES,
  ORIENTATION_OPTIONS,
  OUTPUT_OPTIONS,
  PRESERVE_OPTIONS,
  PRESENTATION_OPTIONS,
} from './constants';
import {
  generateApi,
  newIdempotencyKey,
  resolveModelKey,
  ensureAssetsInProject,
} from './api';
import {
  hasActiveGalleryItems,
  notifyCreditsChanged,
  useAuth,
  useCapabilityRuntime,
  useCreditCost,
  useGenerateError,
  useImageUpload,
  useModelQuoteCreditLabel,
  useProject,
  useResultGallery,
  useRightTab,
} from './hooks';
import { captionOf, countGenerations, labelOf, selectedItemsParam } from './utils';

const DEFAULT_PRESERVE = PRESERVE_OPTIONS.map((option) => String(option.value));

export function OutfitFlatLayPage() {
  const { message, modal } = useApp();
  const { token } = useAuth();
  const { ensureProject } = useProject();
  const reportError = useGenerateError();
  const { blocked, reason } = useCapabilityRuntime(CAPABILITY);
  const upload = useImageUpload({ max: MAX_IMAGES, noun: '穿搭图' });
  const { images } = upload;
  const gallery = useResultGallery({
    capability: CAPABILITY,
    token,
    captionOf,
    includeFailed: true,
  });
  const { rightTab, pick: pickRightTab, showResults } = useRightTab(
    gallery.items.length,
    gallery.loading,
  );
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [displayMethod, setDisplayMethod] = useState(String(DISPLAY_OPTIONS[0].value));
  const [orientation, setOrientation] = useState(String(ORIENTATION_OPTIONS[0].value));
  const [presentation, setPresentation] = useState(String(PRESENTATION_OPTIONS[0].value));
  const [lighting, setLighting] = useState(String(LIGHTING_OPTIONS[0].value));
  const [outputMode, setOutputMode] = useState(String(OUTPUT_OPTIONS[0].value));
  const [completion, setCompletion] = useState(String(COMPLETION_OPTIONS[1].value));
  const [background, setBackground] = useState(String(BACKGROUND_OPTIONS[0].value));
  const [preserve, setPreserve] = useState(DEFAULT_PRESERVE);
  const [description, setDescription] = useState('');
  const [caption, setCaption] = useState('');
  const [ratio, setRatio] = useState('1:1');
  const [resolution, setResolution] = useState('1k');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const pendingRef = useRef<{ fingerprint: string; key: string } | null>(null);

  const galleryRunning = useMemo(() => hasActiveGalleryItems(gallery.items), [gallery.items]);
  const effectiveSelectedItems = selectedItems.length > 0 ? selectedItems : ['custom'];
  const outputCount = outputMode === 'board' ? 1 : outputMode === 'both' ? effectiveSelectedItems.length + 1 : effectiveSelectedItems.length;
  const { label: creditLabel, onModelQuoteChange } = useModelQuoteCreditLabel({
    capability: CAPABILITY,
    count: Math.max(outputCount, 1),
  });
  const fallbackCreditCost = useCreditCost(CAPABILITY);
  const effectiveCreditLabel = creditLabel ?? (fallbackCreditCost == null ? undefined : fallbackCreditCost * Math.max(outputCount, 1) > 0 ? `本次消耗 ${fallbackCreditCost * Math.max(outputCount, 1)} 积分` : '免费');
  const formValid =
    images.length > 0 &&
    !upload.uploading &&
    outputCount > 0;
  const generating = submitting || galleryRunning;
  const submitDisabled = !formValid || generating || (Boolean(token) && blocked);

  const handleToggleItem = useCallback((value: string, checked: boolean) => {
    setSelectedItems((current) => {
      if (checked) return current.includes(value) ? current : [...current, value];
      return current.filter((item) => item !== value);
    });
  }, []);
  const handleTogglePreserve = useCallback((value: string, checked: boolean) => {
    setPreserve((current) => (checked ? [...current, value] : current.filter((item) => item !== value)));
  }, []);

  const deleteRow = useCallback(
    (itemsToDelete: typeof gallery.items) => {
      const parent = itemsToDelete.find((item) => Number(item.params?.batchIndex) === 1) ?? itemsToDelete[0];
      if (!parent) return;
      modal.confirm({
        title: `删除这次生成的 ${itemsToDelete.length} 张图？`,
        content: '生成图片与本地文件会一并删除，且无法恢复。',
        okText: '删除',
        cancelText: '取消',
        danger: true,
        onOk: async () => {
          await generateApi.remove(parent.id);
          itemsToDelete.forEach((item) => gallery.removeItem(item.id));
          message.success('已删除这次生成的全部图片');
        },
      });
    },
    [gallery, message, modal],
  );

  const submit = useCallback(async () => {
    if (!formValid || generating) return;
    if (token && blocked) {
      message.warning(reason || '该功能当前不可提交');
      return;
    }
    setSubmitting(true);
    showResults();
    let started = false;
    try {
      const projectId = await ensureProject();
      const prepared = await ensureAssetsInProject(images, projectId, {
        onPrepared: (originalId, next) => upload.replaceImage(originalId, next),
      });
      const modelKey = await resolveModelKey(CAPABILITY);
      const params = {
        selectedItems: selectedItemsParam(effectiveSelectedItems),
        customItem: '',
        displayMethod,
        orientation,
        presentation,
        lighting,
        outputMode,
        completion,
        background,
        preserve: JSON.stringify(preserve),
        description: description.trim(),
        caption: caption.trim(),
        ratio,
        size: resolution,
      };
      const fingerprint = JSON.stringify({
        capability: CAPABILITY,
        projectId,
        modelKey,
        inputAssetIds: prepared.map((image) => image.id),
        params,
      });
      const key = pendingRef.current?.fingerprint === fingerprint ? pendingRef.current.key : newIdempotencyKey();
      pendingRef.current = { fingerprint, key };
      started = true;
      const response = await generateApi.start({
        projectId,
        capability: CAPABILITY,
        modelKey,
        inputAssetIds: prepared.map((image) => image.id),
        idempotencyKey: key,
        params,
      });
      await gallery.reload();
      pendingRef.current = null;
      const count = response.batchSize ?? outputCount;
      if (response.idempotentHit) {
        message.info(`已复用本次提交，未重复扣费（${count} 张图）`);
      } else {
        message.success(response.creditCost ? `已提交 ${count} 张图，本次扣除 ${response.creditCost} 积分` : `已提交 ${count} 张图（本次免费）`);
      }
    } catch (error) {
      reportError(error);
      if (started) {
        try {
          await gallery.reload();
        } catch {
          // 结果列表稍后会由轮询补上。
        }
        message.warning('任务可能已提交，请查看创作结果；重新提交不会重复扣费');
      }
    } finally {
      setSubmitting(false);
      notifyCreditsChanged();
    }
  }, [
    blocked,
    caption,
    completion,
    description,
    displayMethod,
    effectiveSelectedItems,
    ensureProject,
    formValid,
    generating,
    gallery,
    images,
    lighting,
    message,
    outputCount,
    orientation,
    outputMode,
    preserve,
    presentation,
    reason,
    reportError,
    selectedItems,
    showResults,
    token,
    ratio,
    resolution,
  ]);

  return (
    <SplitPanel
      title="实拍转平铺"
      className="outfit-flat-lay-page"
      pane={
        <OutfitFlatLayLeft
          images={images}
          uploadMax={MAX_IMAGES}
          uploading={upload.uploading}
          onFiles={upload.uploadFiles}
          onRemove={upload.removeImage}
          onOpenLibrary={upload.library.openLibrary}
          onOpenMobile={upload.mobile.openMobile}
          selectedItems={selectedItems}
          onToggleItem={handleToggleItem}
          displayMethod={displayMethod}
          onDisplayMethodChange={setDisplayMethod}
          orientation={orientation}
          onOrientationChange={setOrientation}
          presentation={presentation}
          onPresentationChange={setPresentation}
          lighting={lighting}
          onLightingChange={setLighting}
          outputMode={outputMode}
          onOutputModeChange={setOutputMode}
          completion={completion}
          onCompletionChange={setCompletion}
          background={background}
          onBackgroundChange={setBackground}
          preserve={preserve}
          onTogglePreserve={handleTogglePreserve}
          description={description}
          onDescriptionChange={setDescription}
          caption={caption}
          onCaptionChange={setCaption}
          ratio={ratio}
          onRatioChange={setRatio}
          resolution={resolution}
          onResolutionChange={setResolution}
          settingsOpen={settingsOpen}
          onToggleSettings={() => setSettingsOpen((value) => !value)}
          submitting={submitting}
          submitDisabled={submitDisabled}
          submitHint={Boolean(token) && blocked ? reason : undefined}
          creditLabel={effectiveCreditLabel}
          onModelQuoteChange={onModelQuoteChange}
          onSubmit={() => void submit()}
        />
      }
      overlays={
        <>
          <AssetLibraryModal
            open={upload.library.open}
            loading={upload.library.loading}
            items={upload.library.items}
            error={upload.library.error}
            onRetry={upload.library.openLibrary}
            onCancel={upload.library.closeLibrary}
            onPick={upload.library.pick}
            maxSelectable={Math.max(MAX_IMAGES - images.length, 0)}
          />
          <MobileUploadModal
            open={upload.mobile.open}
            onReceived={upload.mobile.addAssets}
            onCancel={upload.mobile.closeMobile}
          />
        </>
      }
    >
      <ToolBatchOutputPane
        rightTab={rightTab}
        onPickTab={pickRightTab}
        generationCount={countGenerations(gallery.items)}
        demo={<ExamplePanel />}
        items={gallery.items}
        loading={gallery.loading}
        error={gallery.error}
        emptyDesc="上传穿搭图、选择要提取的单品后，生成结果会按批次显示在这里"
        onDeleteRow={deleteRow}
        labelOf={labelOf}
        downloadNamePrefix="outfit-flat-lay"
      />
    </SplitPanel>
  );
}
