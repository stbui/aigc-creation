import {
  AssetLibraryModal,
  ImageLightbox,
  MobileUploadModal,
  SplitPanel,
  type UploadSpec,
} from './components';
import { CAPABILITY } from './constants';
import { useLocalRedraw } from './hooks';
import { LocalRedrawIntro } from './Intro';
import { LocalRedrawLeft } from './Left';
import { LocalRedrawResult } from './Result';
import { LocalRedrawStage } from './Stage';
import { LocalRedrawWorkspaceTabs } from './WorkspaceTabs';

const UPLOAD_SPEC: UploadSpec = {
  title: '上传图片',
  required: true,
  max: 1,
  hint: '点击、拖拽或粘贴图片上传，最多 1 张',
};

export function LocalRedrawPage() {
  const redraw = useLocalRedraw(UPLOAD_SPEC);
  const { uploads, sourceImage, results, history, lightboxItem, setLightboxUrl } = redraw;

  return (
    <SplitPanel
      title="局部重绘"
      pane={
        <LocalRedrawLeft
          upload={UPLOAD_SPEC}
          uploads={uploads}
          sourceImage={sourceImage}
          annotations={redraw.annotations}
          settings={{
            ratio: redraw.ratio,
            setRatio: redraw.setRatio,
            resolution: redraw.resolution,
            setResolution: redraw.setResolution,
            settingsOpen: redraw.settingsOpen,
            toggleSettings: redraw.toggleSettings,
          }}
          blocked={redraw.blocked}
          unavailableReason={redraw.unavailableReason}
          submitting={redraw.submitting}
          canSubmit={redraw.canSubmit}
          creditLabel={redraw.creditLabel}
          onPreview={setLightboxUrl}
          onSubmit={() => void redraw.submit()}
        />
      }
      overlays={
        <>
          {lightboxItem && (
            <ImageLightbox
              items={[lightboxItem]}
              index={0}
              onIndexChange={() => undefined}
              onClose={() => setLightboxUrl(null)}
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
            maxSelectable={UPLOAD_SPEC.max}
          />
          <MobileUploadModal
            open={uploads.mobileOpen}
            onReceived={uploads.addMobileAssets}
            onCancel={() => uploads.setMobileOpen(false)}
          />
        </>
      }
    >
      <LocalRedrawWorkspaceTabs
        history={history}
        historyControl={redraw.historyControl}
        canvas={
          <LocalRedrawResult
            title="局部重绘"
            desc="只想修改局部？圈出来写描述就行，适合去掉瑕疵、更换图案、修改画面中的元素"
            emptyDesc="上传图片并标注区域、写下描述后，重绘结果将在此处展示"
            capability={CAPABILITY}
            submitting={redraw.submitting}
            results={results}
            images={uploads.images}
            generatingAspect={redraw.stage.aspect}
            sourcePane={
              sourceImage ? (
                <LocalRedrawStage image={sourceImage} {...redraw.stage} />
              ) : (
                <LocalRedrawIntro />
              )
            }
            onPreview={setLightboxUrl}
            onRegenerate={() => void redraw.submit()}
            onReannotate={redraw.reannotate}
          />
        }
      />
    </SplitPanel>
  );
}
