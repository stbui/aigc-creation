import { AssetLibraryModal, ImageLightbox, MobileUploadModal } from './components';
import type { useRecolor } from './hooks';

interface OverlaysProps {
  slots: ReturnType<typeof useRecolor>['slots'];
  previewUrl: string | null;
  /** 预览地址对应的素材 id（签名过期时查看器凭它换新地址） */
  previewAssetId: string;
  onClosePreview: () => void;
}

export function Overlays({ slots, previewUrl, previewAssetId, onClosePreview }: OverlaysProps) {
  const { library, pickFromLibrary, mobileOpen, setMobileOpen, addMobileAssets } = slots;

  return (
    <>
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
      {previewUrl && (
        <ImageLightbox
          items={[{ id: previewAssetId, assetId: previewAssetId, url: previewUrl }]}
          index={0}
          onIndexChange={() => undefined}
          onClose={onClosePreview}
        />
      )}
    </>
  );
}
