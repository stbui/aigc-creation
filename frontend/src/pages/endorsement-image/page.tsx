import { useCallback, useMemo, useRef, useState } from 'react';

import { useApp } from '../../ui';
import { useAuth } from '../../context/AuthContext';
import { notifyCreditsChanged } from '../../context/CreditsContext';
import {
  AssetLibraryModal,
  MobileUploadModal,
  SplitPanel,
  ToolBatchOutputPane,
} from './components';
import { EndorsementImageLeft } from './LeftInputPane';
import { ExamplePanel } from './ExamplePanel';
import {
  AGE_OPTIONS,
  CAPABILITY,
  ETHNICITY_OPTIONS,
  FOCUS_OPTIONS,
  GENDER_OPTIONS,
  INTERACTION_OPTIONS,
  LAYOUT_OPTIONS,
  MARKET_OPTIONS,
  MAX_PERSON_REFERENCE_IMAGES,
  MAX_PRODUCT_IMAGES,
  PERSONA_OPTIONS,
  PRODUCT_TYPE_OPTIONS,
  SCENE_OPTIONS,
} from './constants';
import {
  ensureAssetsInProject,
  generateApi,
  newIdempotencyKey,
  resolveModelKey,
} from './api';
import { countGenerations, captionOf, labelOf } from './utils';
import {
  hasActiveGalleryItems,
  useCapabilityRuntime,
  useCreditCost,
  useGenerateError,
  useImageUpload,
  useModelQuoteCreditLabel,
  useProject,
  useResultGallery,
  useRightTab,
} from '../../hooks';

const DEFAULT_VALUES: Record<string, string> = {
  productType: String(PRODUCT_TYPE_OPTIONS[0].value),
  interaction: String(INTERACTION_OPTIONS[0].value),
  persona: String(PERSONA_OPTIONS[0].value),
  scene: String(SCENE_OPTIONS[0].value),
  layout: String(LAYOUT_OPTIONS[0].value),
  ethnicity: String(ETHNICITY_OPTIONS[0].value),
  gender: String(GENDER_OPTIONS[0].value),
  age: String(AGE_OPTIONS[1].value),
  focus: String(FOCUS_OPTIONS[2].value),
  market: String(MARKET_OPTIONS[0].value),
  quantity: '1',
};

export function EndorsementImagePage() {
  const { message, modal } = useApp();
  const { token } = useAuth();
  const { ensureProject } = useProject();
  const reportError = useGenerateError();
  const { blocked, reason } = useCapabilityRuntime(CAPABILITY);
  const productUpload = useImageUpload({ max: MAX_PRODUCT_IMAGES, noun: '商品图' });
  const personUpload = useImageUpload({ max: MAX_PERSON_REFERENCE_IMAGES, noun: '人物参考图', paste: false });
  const [values, setValues] = useState(DEFAULT_VALUES);
  const [details, setDetails] = useState('');
  const [caption, setCaption] = useState('');
  const [ratio, setRatio] = useState('3:4');
  const [resolution, setResolution] = useState('1k');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const pendingRef = useRef<{ fingerprint: string; key: string } | null>(null);

  const { images: productImages } = productUpload;
  const { images: personReferenceImages } = personUpload;
  const gallery = useResultGallery({ capability: CAPABILITY, token, captionOf, includeFailed: true });
  const galleryRunning = useMemo(() => hasActiveGalleryItems(gallery.items), [gallery.items]);
  const generationCount = useMemo(() => countGenerations(gallery.items), [gallery.items]);
  const { rightTab, pick: pickRightTab, showResults } = useRightTab(gallery.items.length, gallery.loading);
  const quantity = Math.max(1, Number(values.quantity) || 1);
  const { label: creditLabel, onModelQuoteChange } = useModelQuoteCreditLabel({ capability: CAPABILITY, count: quantity });
  const fallbackCreditCost = useCreditCost(CAPABILITY);
  const effectiveCreditLabel = creditLabel ?? (fallbackCreditCost == null ? undefined : fallbackCreditCost * quantity > 0 ? `本次消耗 ${fallbackCreditCost * quantity} 积分` : '免费');
  const formValid = productImages.length > 0 && !productUpload.uploading && !personUpload.uploading;
  const generating = submitting || galleryRunning;
  const submitDisabled = !formValid || generating || (Boolean(token) && blocked);

  const changeValue = useCallback((key: string, value: string) => {
    setValues((current) => ({ ...current, [key]: value }));
  }, []);

  const deleteRow = useCallback((items: typeof gallery.items) => {
    const parent = items.find((item) => Number(item.params?.batchIndex) === 1) ?? items[0];
    if (!parent) return;
    modal.confirm({
      title: `删除这次生成的 ${items.length} 张图？`,
      content: '生成图片与本地文件会一并删除，且无法恢复。',
      okText: '删除',
      cancelText: '取消',
      danger: true,
      onOk: async () => {
        try {
          await generateApi.remove(parent.id);
          items.forEach((item) => gallery.removeItem(item.id));
          message.success('已删除这次生成的全部图片');
        } catch (error) {
          message.error((error as Error).message || '删除失败，请刷新后重试');
        }
      },
    });
  }, [gallery, message, modal]);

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
      const preparedProducts = await ensureAssetsInProject(productImages, projectId, {
        onPrepared: (originalId, next) => productUpload.replaceImage(originalId, next),
      });
      const preparedPerson = await ensureAssetsInProject(personReferenceImages, projectId, {
        onPrepared: (originalId, next) => personUpload.replaceImage(originalId, next),
      });
      const modelKey = await resolveModelKey(CAPABILITY);
      const params = {
        ...values,
        quantity,
        details: details.trim(),
        caption: caption.trim(),
        ratio,
        size: resolution,
        personReferenceCount: preparedPerson.length,
      };
      const inputAssetIds = [...preparedProducts, ...preparedPerson].map((image) => image.id);
      const fingerprint = JSON.stringify({ capability: CAPABILITY, projectId, modelKey, inputAssetIds, params });
      const key = pendingRef.current?.fingerprint === fingerprint ? pendingRef.current.key : newIdempotencyKey();
      pendingRef.current = { fingerprint, key };
      started = true;
      const response = await generateApi.start({ projectId, capability: CAPABILITY, modelKey, inputAssetIds, idempotencyKey: key, params });
      await gallery.reload();
      pendingRef.current = null;
      const count = response.batchSize ?? quantity;
      if (response.idempotentHit) {
        message.info(`已复用本次提交，未重复扣费（${count} 张图）`);
      } else {
        message.success(`已提交 ${count} 张代言图${response.creditCost ? `，本次扣除 ${response.creditCost} 积分` : '（本次免费）'}`);
      }
    } catch (error) {
      reportError(error);
      if (started) {
        try { await gallery.reload(); } catch { /* 轮询会补上结果 */ }
        message.warning('任务可能已提交，请查看创作结果；重新提交不会重复扣费');
      }
    } finally {
      setSubmitting(false);
      notifyCreditsChanged();
    }
  }, [blocked, caption, details, ensureProject, formValid, generating, gallery, message, personReferenceImages, personUpload, productImages, productUpload, quantity, ratio, reason, reportError, resolution, showResults, token, values]);

  return (
    <SplitPanel title="一键代言图" className="endorsement-image-page" pane={
      <EndorsementImageLeft
        productImages={productImages}
        personReferenceImages={personReferenceImages}
        productUploading={productUpload.uploading}
        personUploading={personUpload.uploading}
        onProductFiles={productUpload.uploadFiles}
        onPersonFiles={personUpload.uploadFiles}
        onRemoveProduct={productUpload.removeImage}
        onRemovePerson={personUpload.removeImage}
        onOpenProductLibrary={productUpload.library.openLibrary}
        onOpenPersonLibrary={personUpload.library.openLibrary}
        onOpenProductMobile={productUpload.mobile.openMobile}
        onOpenPersonMobile={personUpload.mobile.openMobile}
        values={values}
        onChange={changeValue}
        details={details}
        caption={caption}
        onDetailsChange={setDetails}
        onCaptionChange={setCaption}
        settingsOpen={settingsOpen}
        onToggleSettings={() => setSettingsOpen((value) => !value)}
        ratio={ratio}
        resolution={resolution}
        onRatioChange={setRatio}
        onResolutionChange={setResolution}
        onModelQuoteChange={onModelQuoteChange}
        submitting={submitting}
        submitDisabled={submitDisabled}
        submitHint={Boolean(token) && blocked ? reason : undefined}
        creditLabel={effectiveCreditLabel}
        onSubmit={() => void submit()}
      />
    } overlays={
      <>
        <AssetLibraryModal open={productUpload.library.open} loading={productUpload.library.loading} items={productUpload.library.items} error={productUpload.library.error} onRetry={productUpload.library.openLibrary} onCancel={productUpload.library.closeLibrary} onPick={productUpload.library.pick} maxSelectable={MAX_PRODUCT_IMAGES - productImages.length} />
        <AssetLibraryModal open={personUpload.library.open} loading={personUpload.library.loading} items={personUpload.library.items} error={personUpload.library.error} onRetry={personUpload.library.openLibrary} onCancel={personUpload.library.closeLibrary} onPick={personUpload.library.pick} maxSelectable={1 - personReferenceImages.length} />
        <MobileUploadModal open={productUpload.mobile.open} onReceived={productUpload.mobile.addAssets} onCancel={productUpload.mobile.closeMobile} />
        <MobileUploadModal open={personUpload.mobile.open} onReceived={personUpload.mobile.addAssets} onCancel={personUpload.mobile.closeMobile} />
      </>
    }>
      <ToolBatchOutputPane rightTab={rightTab} onPickTab={pickRightTab} generationCount={generationCount} demo={<ExamplePanel />} items={gallery.items} loading={gallery.loading} error={gallery.error} emptyDesc="提交代言图任务后，生成结果会显示在这里" onDeleteRow={deleteRow} labelOf={labelOf} downloadNamePrefix="endorsement-image" />
    </SplitPanel>
  );
}
