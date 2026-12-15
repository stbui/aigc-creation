import { useCallback, useMemo, useRef, useState } from 'react';

import { useApp } from '../../ui';
import {
  AssetLibraryModal,
  MobileUploadModal,
  OutfitFlatLayResultList,
  OutputTabsPane,
  SplitPanel,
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
import { generateApi, newIdempotencyKey, resolveModelKey, ensureAssetsInProject } from './api';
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
import { captionOf, selectedItemsParam } from './utils';

const DEFAULT_PRESERVE = PRESERVE_OPTIONS.map((option) => String(option.value));

function textParamOf(params: Record<string, unknown>, key: string): string | undefined {
  const value = params[key];
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

function arrayParamOf(params: Record<string, unknown>, key: string): string[] {
  const value = params[key];
  if (typeof value !== 'string') return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.map((item) => String(item)).filter(Boolean) : [];
  } catch {
    return [];
  }
}

function optionValueOf(
  options: readonly { value: string | number }[],
  value: unknown,
): string | undefined {
  if (typeof value !== 'string') return undefined;
  return options.some((option) => String(option.value) === value) ? value : undefined;
}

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
  const {
    rightTab,
    pick: pickRightTab,
    showResults,
  } = useRightTab(gallery.items.length, gallery.loading, { autoShowResults: false });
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
  const outputCount =
    outputMode === 'board'
      ? 1
      : outputMode === 'both'
        ? effectiveSelectedItems.length + 1
        : effectiveSelectedItems.length;
  const { label: creditLabel, onModelQuoteChange } = useModelQuoteCreditLabel({
    capability: CAPABILITY,
    count: Math.max(outputCount, 1),
  });
  const fallbackCreditCost = useCreditCost(CAPABILITY);
  const effectiveCreditLabel =
    creditLabel ??
    (fallbackCreditCost == null
      ? undefined
      : fallbackCreditCost * Math.max(outputCount, 1) > 0
        ? `本次消耗 ${fallbackCreditCost * Math.max(outputCount, 1)} 积分`
        : '免费');
  const formValid = images.length > 0 && !upload.uploading && outputCount > 0;
  const generating = submitting || galleryRunning;
  const submitDisabled = !formValid || generating || (Boolean(token) && blocked);

  const handleToggleItem = useCallback((value: string, checked: boolean) => {
    setSelectedItems((current) => {
      if (checked) return current.includes(value) ? current : [...current, value];
      return current.filter((item) => item !== value);
    });
  }, []);
  const handleTogglePreserve = useCallback((value: string, checked: boolean) => {
    setPreserve((current) =>
      checked ? [...current, value] : current.filter((item) => item !== value),
    );
  }, []);

  const deleteItem = useCallback(
    (item: (typeof gallery.items)[number]) => {
      const batchId = textParamOf(item.params ?? {}, 'batchId');
      const isBatchParent = Number(item.params?.batchIndex) === 1;
      const batchItems = batchId
        ? gallery.items.filter((entry) => textParamOf(entry.params ?? {}, 'batchId') === batchId)
        : [item];
      const targets = isBatchParent ? batchItems : [item];
      modal.confirm({
        title:
          targets.length > 1 ? `删除这次生成的 ${targets.length} 张图？` : '删除这张生成图片？',
        content: '生成图片与本地文件会一并删除，且无法恢复。',
        okText: '删除',
        cancelText: '取消',
        danger: true,
        onOk: async () => {
          try {
            await generateApi.remove(item.id);
          } catch (error) {
            message.error((error as Error).message || '删除失败，请刷新后重试');
            return;
          }
          targets.forEach((entry) => gallery.removeItem(entry.id));
          message.success(targets.length > 1 ? '已删除这次生成的全部图片' : '已删除生成图片');
        },
      });
    },
    [gallery, message, modal],
  );

  const makeSame = useCallback(
    (item: (typeof gallery.items)[number]) => {
      const params = item.params ?? {};
      const sourceImages = (item.inputAssets ?? [])
        .filter((asset) => asset.url)
        .map((asset) => ({
          id: asset.id,
          url: asset.url,
          name: asset.name || '上传图片',
        }));
      if (sourceImages.length > 0) {
        upload.replaceImages(sourceImages);
      } else {
        message.warning('上传图片已不可用，请重新上传后再制作同款');
      }

      const selected = arrayParamOf(params, 'selectedItems');
      if (selected.length > 0) setSelectedItems(selected);
      const displayMethodValue = optionValueOf(DISPLAY_OPTIONS, params.displayMethod);
      const orientationValue = optionValueOf(ORIENTATION_OPTIONS, params.orientation);
      const presentationValue = optionValueOf(PRESENTATION_OPTIONS, params.presentation);
      const lightingValue = optionValueOf(LIGHTING_OPTIONS, params.lighting);
      const outputModeValue = optionValueOf(OUTPUT_OPTIONS, params.outputMode);
      const completionValue = optionValueOf(COMPLETION_OPTIONS, params.completion);
      const backgroundValue = optionValueOf(BACKGROUND_OPTIONS, params.background);
      if (displayMethodValue) setDisplayMethod(displayMethodValue);
      if (orientationValue) setOrientation(orientationValue);
      if (presentationValue) setPresentation(presentationValue);
      if (lightingValue) setLighting(lightingValue);
      if (outputModeValue) setOutputMode(outputModeValue);
      if (completionValue) setCompletion(completionValue);
      if (backgroundValue) setBackground(backgroundValue);
      const preserveValue = arrayParamOf(params, 'preserve');
      if (preserveValue.length > 0) setPreserve(preserveValue);
      const descriptionValue = textParamOf(params, 'description');
      const captionValue = textParamOf(params, 'caption');
      const ratioValue = textParamOf(params, 'ratio');
      const resolutionValue = textParamOf(params, 'size');
      if (descriptionValue !== undefined) setDescription(descriptionValue);
      if (captionValue !== undefined) setCaption(captionValue);
      if (ratioValue) setRatio(ratioValue);
      if (resolutionValue) setResolution(resolutionValue);
      message.success('已带入这次配置，可在左侧调整后重新生成');
    },
    [message, upload],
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
      const key =
        pendingRef.current?.fingerprint === fingerprint
          ? pendingRef.current.key
          : newIdempotencyKey();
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
        message.success(
          response.creditCost
            ? `已提交 ${count} 张图，本次扣除 ${response.creditCost} 积分`
            : `已提交 ${count} 张图（本次免费）`,
        );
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
      <OutputTabsPane
        rightTab={rightTab}
        onChange={pickRightTab}
        generationCount={gallery.items.length}
        demo={<ExamplePanel />}
        results={
          <OutfitFlatLayResultList
            items={gallery.items}
            loading={gallery.loading}
            error={gallery.error}
            emptyDesc="上传穿搭图后，生成图片会显示在这里"
            onMakeSame={makeSame}
            onDelete={deleteItem}
          />
        }
      />
    </SplitPanel>
  );
}
