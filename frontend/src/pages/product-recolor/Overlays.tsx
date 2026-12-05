import { AssetLibraryModal, ImageLightbox, MobileUploadModal } from './components';
import type { useRecolor } from './hooks';

interface OverlaysProps {
  slots: ReturnType<typeof useRecolor>['slots'];
  previewUrl: string | null;
  onClosePreview: () => void;
}

export function Overlays({ slots, previewUrl, onClosePreview }: OverlaysProps) {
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
          items={[{ id: previewUrl, url: previewUrl }]}
          index={0}
          onIndexChange={() => undefined}
          onClose={onClosePreview}
        />
      )}
    </>
  );
}
