import { useCallback, useMemo, useRef, useState } from 'react';
import { Plus } from 'lucide-react';

import { BackgroundSourcePreview } from './SourcePreview';
import { BackgroundRemoveIntro } from './Intro';
import { BackgroundRemoveUploadPreview } from './UploadPreview';
import { BackgroundResultPane } from './ResultPane';
import {
  AssetLibraryModal,
  CANVAS_TOOL_DROPZONE_WITH_PLAIN,
  ColorStudio,
  ImageLightbox,
  MobileUploadModal,
  ModelPicker,
  SplitPanel,
  ToolCard,
  ToolResultPane,
  ToolSettingsPopover,
  ToolSubmitBar,
  ToolUploadCard,
  type ToolAsset,
  type ToolResult,
} from './components';
import { BACKGROUND_REMOVE_PAGE } from './pageClasses';
import { DEFAULT_CUSTOM_COLOR, MATTING_COLOR_SWATCHES } from './constants';
import {
  useApp,
  useAuth,
  useCapabilityRuntime,
  useCreditCost,
  useCreditLabel,
  useToolTask,
  useToolUploadSlots,
} from './hooks';
import { colorLabelOf, isValidHexColor, normalizeHexColor } from './utils';

/**
 * 一键抠图 —— 1:1 复刻线上实拍 线上实拍
 *
 * 实拍结构 (background-remove-page):
 *   上传卡: * 上传图片 (同 local-redraw 共享 dropzone 样式)
 *   背景颜色卡 (background-color-card): 7 项色板 ——
 *     透明底(棋盘格, 默认) / 白色 / 浅蓝 #82CEF3 / 蓝色 #3988E9 /
 *     红色 #FF0B22 / 深红 #A8001B / 自定义颜色 (调色盘图标 + HEX 输入)
 *   高级设置: 仅"比例 原比例" (线上实拍该页无画质档位, 输出保持输入分辨率)
 *   提交: 开始抠图 (creditCost=0, 即「限时免费」的价格语义); 描述: 上传图片后，自动去除图片背景
 *
 * 诚实披露: matting 由真实图像模型完成主体分割与背景替换；
 * 抠图边缘质量取决于当前模型通道能力。
 *
 * 页面显式声明 `SplitPanel` 的左右 DOM：左栏上传卡 + 背景颜色卡 + 提交区，
 * 右栏结果编辑器 / 空态 / 失败态。上传位、素材库与灯箱状态由页面持有。
 */

/** 平板档：上传标题行与动作组收紧到 4px（与产品系工具页一致） */
const PAGE_TW =
  'min-[901px]:max-[1366px]:[&_[data-slot=image-upload-header]]:gap-1! min-[901px]:max-[1366px]:[&_[data-slot=image-upload-actions]]:gap-1!';

const UPLOAD_SPEC = {
  title: '上传图片',
  required: true,
  max: 1,
  hint: '点击、拖拽或粘贴图片上传，最多 1 张',
  promptIcon: <Plus size={22} />,
  dropzoneClassName: CANVAS_TOOL_DROPZONE_WITH_PLAIN,
};

export function BackgroundRemovePage() {
  const { message } = useApp();
  const { token } = useAuth();
  const { submitting, result, run, invalidate } = useToolTask({
    capability: 'matting',
    successMessage: '抠图结果已生成',
  });
  const { blocked: capabilityBlocked, reason: unavailableReason } = useCapabilityRuntime('matting');
  const blocked = Boolean(token) && capabilityBlocked;
  const creditCost = useCreditCost('matting');
  const autoCreditLabel = useCreditLabel('matting');

  const [selectedColor, setSelectedColor] = useState('transparent');
  const [customColor, setCustomColor] = useState(DEFAULT_CUSTOM_COLOR);
  const [customAlpha, setCustomAlpha] = useState(100);
  /*
   * 结果编辑器需要原图做对比；提交时记录本次实际输入与比例，避免用户随后
   * 换图/改设置时把旧结果和新素材拼在一起。
   */
  const [sourceUrl, setSourceUrl] = useState('');
  const [outputRatio, setOutputRatio] = useState('original');
  const [ratio, setRatio] = useState('original');
  const [resolution, setResolution] = useState('1k');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const lastImageIdRef = useRef<string | null>(null);
  const customColorValid = isValidHexColor(customColor);

  const handleImagesChange = useCallback(
    (images: ToolAsset[]) => {
      const next = images[0];
      const nextId = next?.id ?? null;
      if (lastImageIdRef.current === nextId) return;
      lastImageIdRef.current = nextId;
      setSourceUrl('');
      invalidate();
    },
    [invalidate],
  );

  const {
    allowedAccept,
    images,
    uploading,
    mobileOpen,
    setMobileOpen,
    library,
    pickFromLibrary,
    uploadFiles,
    removeImage,
    addMobileAssets,
  } = useToolUploadSlots({
    upload: UPLOAD_SPEC,
    replaceUpload: true,
    onImagesChange: handleImagesChange,
  });

  /** 结果归一化：单条 / 多条 / 空 都收成数组，供三态判断与灯箱共用。 */
  const results = useMemo<ToolResult[]>(
    () => (result === null ? [] : Array.isArray(result) ? result : [result]),
    [result],
  );

  /** 灯箱只收「已成功且是图片」的产出，视频与失败态不参与左右切换。 */
  const lightboxItems = useMemo(
    () =>
      results
        .filter((item) => item.status === 'succeeded' && item.url && item.modality !== 'video')
        .map((item) => ({
          id: item.url!,
          url: item.url!,
          width: item.width,
          height: item.height,
        })),
    [results],
  );
  const lightboxIndex = lightboxUrl ? lightboxItems.findIndex((item) => item.url === lightboxUrl) : -1;

  const colorLabel = colorLabelOf(selectedColor, customColor, customAlpha);
  const formValid = selectedColor !== 'custom' || customColorValid;
  const canSubmit = formValid && images.length >= 1 && !uploading;
  const creditLabel = creditCost === 0 ? '限时免费' : autoCreditLabel ?? undefined;

  const submit = async () => {
    if (!canSubmit || submitting) return;
    // 能力不可提交 (未接通道 / 已下线): 不发这次注定 42204 的请求
    if (blocked) {
      message.warning(unavailableReason || '该创作工具当前不可提交');
      return;
    }
    if (selectedColor === 'custom' && !customColorValid) {
      message.error('请输入有效的 HEX 背景色（如 #5546D8）');
      return;
    }
    setSourceUrl(images[0]?.url ?? '');
    setOutputRatio(ratio);
    await run(images, {
      selectedColor,
      customColor: normalizeHexColor(customColor) ?? '',
      customAlpha,
      ratio,
      resolution,
    });
  };

  const resultPane =
    result?.status === 'succeeded' && result.url && sourceUrl ? (
      <BackgroundResultPane
        resultUrl={result.url}
        originalUrl={sourceUrl}
        selectedColor={selectedColor}
        customColor={customColor}
        customAlpha={customAlpha}
        outputRatio={outputRatio}
      />
    ) : (
      <ToolResultPane
        title="一键抠图"
        desc="上传图片后，自动去除图片背景"
        emptyDesc="上传图片后，抠除背景的结果将在此处展示"
        capability="matting"
        submitting={submitting}
        results={results}
        images={images}
        resultTag={colorLabel}
        sourcePane={
          images[0] ? (
            <div className="flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-transparent">
              <BackgroundSourcePreview key={images[0].url} image={images[0]} />
            </div>
          ) : (
            <BackgroundRemoveIntro />
          )
        }
        onPreview={setLightboxUrl}
        onRegenerate={() => void submit()}
      />
    );

  return (
    <SplitPanel
      title="一键抠图"
      className={`pk-workspace ${BACKGROUND_REMOVE_PAGE} ${PAGE_TW}`}
      pane={
        <aside className="pk-input-pane w-full!">
          <div className="pk-form-card h-auto! min-h-0 flex-1">
            <div className="pk-form-scroll">
              <ToolUploadCard
                upload={UPLOAD_SPEC}
                images={images}
                uploading={uploading}
                allowedAccept={allowedAccept}
                renderUploadPreview={(uploads, controls) => {
                  const image = uploads[0];
                  if (!image) return null;
                  return (
                    <BackgroundRemoveUploadPreview
                      image={image}
                      uploading={controls.uploading}
                      onPreview={() => controls.preview(image)}
                      onOpen={controls.open}
                    />
                  );
                }}
                onFiles={(files) => void uploadFiles(files)}
                onOpenLibrary={library.openLibrary}
                onOpenMobile={() => setMobileOpen(true)}
                onRemove={removeImage}
                onPreview={(image) => setLightboxUrl(image.url)}
              />

              <ToolCard title="背景颜色" className="background-color-card">
                <ColorStudio
                  options={MATTING_COLOR_SWATCHES}
                  value={selectedColor}
                  onChange={setSelectedColor}
                  customColor={customColor}
                  onCustomColor={setCustomColor}
                  customAlpha={customAlpha}
                  onCustomAlpha={setCustomAlpha}
                  onClear={() => setSelectedColor('transparent')}
                  clearLabel="透明底"
                  ariaLabel="背景颜色"
                />
              </ToolCard>
            </div>

            {blocked && unavailableReason && !submitting && (
              <p className="tool-submit-notice tool-submit-notice-error">{unavailableReason}</p>
            )}

            <ToolSubmitBar
              submitting={submitting}
              disabled={!canSubmit || blocked}
              label="开始抠图"
              creditLabel={creditLabel}
              settings={
                <ToolSettingsPopover
                  open={settingsOpen}
                  onToggle={() => setSettingsOpen((value) => !value)}
                  ratio={ratio}
                  onRatioChange={(next) => {
                    setRatio(next);
                    setOutputRatio(next);
                  }}
                  resolution={resolution}
                  onResolutionChange={setResolution}
                  capabilityId="matting"
                  showRatio
                  showResolution={false}
                  modelPicker={
                    <ModelPicker
                      capability="matting"
                      requiredInputs={[]}
                      options={{ ratio, resolution }}
                    />
                  }
                />
              }
              onSubmit={() => void submit()}
            />
          </div>
        </aside>
      }
      overlays={
        <>
          {lightboxIndex >= 0 && (
            <ImageLightbox
              items={lightboxItems}
              index={lightboxIndex}
              onIndexChange={(index) => setLightboxUrl(lightboxItems[index]?.url ?? null)}
              onClose={() => setLightboxUrl(null)}
            />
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
          <MobileUploadModal
            open={mobileOpen}
            onReceived={addMobileAssets}
            onCancel={() => setMobileOpen(false)}
          />
        </>
      }
    >
      {resultPane}
    </SplitPanel>
  );
}
