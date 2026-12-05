import { useCallback, useMemo, useRef, useState } from 'react';

import { DEFAULT_TARGET_LANG } from './constants';
import {
  PRODUCT_TOOL_DROPZONE,
  PRODUCT_TOOL_PAGE,
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
  SplitPanel,
  ToolCard,
  ToolHistoryPane,
  ToolUploadCard,
  ToolSubmitBar,
  ToolSettingsPopover,
  ModelPicker,
  ToolResultPane,
  ToolTrailingContext,
  AssetLibraryModal,
  MobileUploadModal,
  ImageLightbox,
  type ToolAsset,
  ToolSwitch,
  productSourcePane,
  productSourceUploadPreview,
} from './components';
import { useApp, useAuth, useCapabilityRuntime, useCreditLabel, useToolTask, useToolUploadSlots } from './hooks';
import { languageLabelOf, languageOptions, translatePayload } from './utils';

const CAPABILITY = 'image_translate';
const UPLOAD_SPEC = {
  title: '上传图片',
  required: true,
  max: 1,
  hint: '点击、拖拽或粘贴图片上传，最多 1 张',
  dropzoneClassName: PRODUCT_TOOL_DROPZONE,
};

export function ImageTranslatePage() {
  const { submitting, result, run, invalidate } = useToolTask({ capability: CAPABILITY, successMessage: '翻译结果已生成' });
  const lastImageId = useRef<string | null>(null);

  const [targetLang, setTargetLang] = useState(DEFAULT_TARGET_LANG);
  const [protect, setProtect] = useState(true);
  const [sourceUrl, setSourceUrl] = useState('');

  const { token } = useAuth();
  const { message } = useApp();
  const runtime = useCapabilityRuntime(CAPABILITY);
  const blocked = Boolean(token) && runtime.blocked;
  const creditLabel = useCreditLabel(CAPABILITY);
  const [resolution, setResolution] = useState('1k');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const resetResult = useCallback(() => {
    setSourceUrl('');
    invalidate();
  }, [invalidate]);
  const onImagesChange = useCallback((images: ToolAsset[]) => {
    const id = images[0]?.id ?? null;
    if (lastImageId.current === id) return;
    lastImageId.current = id;
    resetResult();
  }, [resetResult]);
  const { images, uploading, allowedAccept, uploadFiles, removeImage, library, pickFromLibrary,
    mobileOpen, setMobileOpen, addMobileAssets, reuseHistoryTask } = useToolUploadSlots({
    upload: UPLOAD_SPEC, replaceUpload: true, onImagesChange, onHistoryReuse: resetResult,
  });
  const historyControl = useMemo(() => ({
    collapsed, toggle: () => setCollapsed(value => !value), reuseTask: reuseHistoryTask,
  }), [collapsed, reuseHistoryTask]);
  const settings = { ratio: 'original', resolution };
  const canSubmit = images.length > 0 && !uploading;
  const submit = () => {
    if (!canSubmit || submitting) return;
    if (blocked) {
      message.warning(runtime.reason || '该创作工具当前不可提交');
      return;
    }
    setSourceUrl(images[0].url);
    void run(images, translatePayload(targetLang, protect, settings));
  };
  const resultUrl = result?.status === 'succeeded' ? result.url : undefined;
  const preview = previewUrl && (images.find(image => image.url === previewUrl) ??
    (resultUrl === previewUrl ? { id: resultUrl, url: resultUrl, width: result?.width, height: result?.height } : null));

  return (
    <SplitPanel
      title="图片翻译"
      className={[
        PRODUCT_TOOL_PAGE,
        'max-[1200px]:[&_[data-slot=tool-history-pane]]:hidden!',
        collapsed && 'min-[1367px]:grid-cols-[432px_minmax(0,1fr)]! min-[901px]:max-[1366px]:[&&]:grid-cols-[216px_minmax(0,1fr)]!',
      ].filter(Boolean).join(' ')}
      pane={
        <aside className="flex h-full min-h-0 min-w-0 flex-col min-[901px]:pr-1 max-[900px]:block max-[900px]:h-auto">
          <div className="grid min-h-0 flex-1 content-start gap-2.5 overflow-y-auto max-[900px]:mb-3 max-[900px]:gap-3 max-[900px]:overflow-visible">
            <ToolUploadCard
              upload={UPLOAD_SPEC}
              images={images}
              uploading={uploading}
              allowedAccept={allowedAccept}
              renderUploadPreview={productSourceUploadPreview('待翻译图片')}
              onFiles={uploadFiles}
              onOpenLibrary={library.openLibrary}
              onOpenMobile={() => setMobileOpen(true)}
              onRemove={removeImage}
              onPreview={image => setPreviewUrl(image.url)}
            />
            <ToolCard title="翻译语言" dense>
              {/* Select 不用 <label> 包裹: label 会把点击转发给内部 input, 导致下拉打开即关闭 */}
              <div className="flex flex-col gap-1.5">
                <span className="text-[13px] leading-[17.5px] text-[color:var(--wb-text)]">目标语言</span>
                <Select value={targetLang} onValueChange={(next) => setTargetLang(String(next))}>
                  <SelectTrigger aria-label="目标语言" className="w-full text-[13px]">
                    <SelectValue placeholder="请选择" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {languageOptions().map((l) => (
                        <SelectItem key={String(l.value)} value={String(l.value)}>
                          {l.label}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
              <ToolSwitch label="保护商品主体" checked={protect} onChange={setProtect} />
            </ToolCard>
          </div>
          {blocked && runtime.reason && !submitting && (
            <p className="m-0 rounded-[var(--radius-control)] bg-[var(--warn-bg)] px-2.5 py-1.5 leading-5 text-[color:var(--warn-text)]">
              {runtime.reason}
            </p>
          )}
          <ToolSubmitBar
            label="立即翻译"
            creditLabel={creditLabel ?? undefined}
            submitting={submitting}
            disabled={!canSubmit || blocked}
            onSubmit={submit}
            settings={
              <ToolSettingsPopover
                open={settingsOpen}
                onToggle={() => setSettingsOpen(value => !value)}
                resolution={resolution}
                onResolutionChange={setResolution}
                capabilityId={CAPABILITY}
                showRatio={false}
                showResolution
                modelPicker={<ModelPicker capability={CAPABILITY} options={settings} />}
              />
            }
          />
        </aside>
      }
      trailing={
        <ToolTrailingContext.Provider value={historyControl}>
          <ToolHistoryPane capability={CAPABILITY} refreshKey={result?.url} emptyText="暂无翻译记录" />
        </ToolTrailingContext.Provider>
      }
      overlays={
        <>
          {preview && (
            <ImageLightbox items={[preview]} index={0} onIndexChange={() => {}} onClose={() => setPreviewUrl(null)} />
          )}
          <AssetLibraryModal
            open={library.open}
            loading={library.loading}
            items={library.items}
            error={library.error}
            onRetry={library.openLibrary}
            onCancel={library.closeLibrary}
            onPick={pickFromLibrary}
            maxSelectable={1}
          />
          <MobileUploadModal open={mobileOpen} onReceived={addMobileAssets} onCancel={() => setMobileOpen(false)} />
        </>
      }
    >
      <ToolResultPane
        title="图片翻译"
        desc="智能翻译图片文字，保留原版式快速本地化"
        emptyDesc="上传图片后，翻译结果将在此处展示"
        emptyVideo="/static/mp4/05_tpfy.mp4"
        capability={CAPABILITY}
        submitting={submitting}
        results={result ? [result] : []}
        images={images}
        sourcePane={productSourcePane('待翻译图片')}
        resultTag={languageLabelOf(languageOptions(), targetLang)}
        resultCompare={resultUrl && sourceUrl
          ? { beforeUrl: sourceUrl, beforeLabel: '参考图片', afterLabel: '翻译结果' }
          : undefined}
        onPreview={setPreviewUrl}
        onRegenerate={submit}
      />
    </SplitPanel>
  );
}
