import { Plus } from 'lucide-react';

import {
  AssetLibraryModal,
  ImageLightbox,
  MobileUploadModal,
  SplitPanel,
  type UploadSpec,
} from './components';
import { useBackgroundRemove } from './hooks';
import { BackgroundRemoveLeft } from './Left';
import { BACKGROUND_REMOVE_PAGE } from './pageClasses';
import { BackgroundRemoveResult } from './Result';
import { BackgroundRemoveWorkspaceTabs } from './WorkspaceTabs';

/**
 * 一键抠图 —— 1:1 复刻线上实拍 线上实拍
 *
 * 实拍结构 (background-remove-page):
 *   上传卡: * 上传图片 (同 local-redraw 共享 dropzone 样式)
 *   背景颜色卡: 7 项色板 ——
 *     透明底(棋盘格, 默认) / 白色 / 浅蓝 #82CEF3 / 蓝色 #3988E9 /
 *     红色 #FF0B22 / 深红 #A8001B / 自定义颜色 (调色盘图标 + HEX 输入)
 *   高级设置: 仅"比例 原比例" (线上实拍该页无画质档位, 输出保持输入分辨率)
 *   提交: 开始抠图 (creditCost=0, 即「限时免费」的价格语义); 描述: 上传图片后，自动去除图片背景
 *
 * 诚实披露: matting 由真实图像模型完成主体分割与背景替换；
 * 抠图边缘质量取决于当前模型通道能力。
 *
 * 页面只做组合：上传位 / 素材库 / 灯箱与业务状态由 `useBackgroundRemove`
 * 提供，左栏与结果区分别交给 `BackgroundRemoveLeft` / `BackgroundRemoveResult`。
 */

const UPLOAD_SPEC: UploadSpec = {
  title: '上传图片',
  required: true,
  max: 1,
  hint: '点击、拖拽或粘贴图片上传，最多 1 张',
  promptIcon: <Plus size={22} />,
};

export function BackgroundRemovePage() {
  const remove = useBackgroundRemove(UPLOAD_SPEC);
  const { uploads, settings, lightbox } = remove;

  return (
    <SplitPanel
      title="一键抠图"
      className={BACKGROUND_REMOVE_PAGE}
      pane={
        <BackgroundRemoveLeft
          upload={UPLOAD_SPEC}
          images={uploads.images}
          uploading={uploads.uploading}
          allowedAccept={uploads.allowedAccept}
          onFiles={(files) => void uploads.uploadFiles(files)}
          onOpenLibrary={uploads.library.openLibrary}
          onOpenMobile={() => uploads.setMobileOpen(true)}
          onRemove={uploads.removeImage}
          onPreviewImage={lightbox.setUrl}
          selectedColor={settings.selectedColor}
          onSelectedColorChange={settings.setSelectedColor}
          customColor={settings.customColor}
          onCustomColorChange={settings.setCustomColor}
          customAlpha={settings.customAlpha}
          onCustomAlphaChange={settings.setCustomAlpha}
          blocked={remove.blocked}
          unavailableReason={remove.unavailableReason}
          submitting={remove.submitting}
          canSubmit={remove.canSubmit}
          creditLabel={remove.creditLabel}
          ratio={settings.ratio}
          onRatioChange={remove.changeRatio}
          resolution={settings.resolution}
          onResolutionChange={settings.setResolution}
          settingsOpen={settings.settingsOpen}
          onToggleSettings={settings.toggleSettings}
          onSubmit={() => void remove.submit()}
        />
      }
      overlays={
        <>
          {lightbox.index >= 0 && (
            <ImageLightbox
              items={lightbox.items}
              index={lightbox.index}
              onIndexChange={(index) => lightbox.setUrl(lightbox.items[index]?.url ?? null)}
              onClose={() => lightbox.setUrl(null)}
            />
          )}
          <AssetLibraryModal
            open={uploads.library.open}
            loading={uploads.library.loading}
            items={uploads.library.items}
            error={uploads.library.error}
            onRetry={uploads.library.openLibrary}
            onCancel={uploads.library.closeLibrary}
            onPick={uploads.pickFromLibrary}
            maxSelectable={1}
          />
          <MobileUploadModal
            open={uploads.mobileOpen}
            onReceived={uploads.addMobileAssets}
            onCancel={() => uploads.setMobileOpen(false)}
          />
        </>
      }
    >
      <BackgroundRemoveWorkspaceTabs
        history={remove.history}
        canvas={
          <BackgroundRemoveResult
            result={remove.result}
            results={remove.results}
            images={uploads.images}
            sourceUrl={remove.sourceUrl}
            submitting={remove.submitting}
            selectedColor={settings.selectedColor}
            customColor={settings.customColor}
            customAlpha={settings.customAlpha}
            outputRatio={remove.outputRatio}
            resultTag={settings.colorLabel}
            onPreview={lightbox.setUrl}
            onRegenerate={() => void remove.submit()}
          />
        }
      />
    </SplitPanel>
  );
}
