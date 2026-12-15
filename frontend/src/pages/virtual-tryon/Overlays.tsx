import { AssetLibraryModal, MobileUploadModal } from './components';
import { PRODUCT_MAX, REFERENCE_MAX } from './constants';
import type { VirtualTryonController } from './hooks';

interface OverlaysProps {
  controller: VirtualTryonController;
}

/** 商品图与模特参考图各自一套素材库 / 手机上传弹窗，避免串位。 */
export function Overlays({ controller }: OverlaysProps) {
  const { product, reference, form } = controller;

  return (
    <>
      <AssetLibraryModal
        open={product.library.open}
        loading={product.library.loading}
        items={product.library.items}
        error={product.library.error}
        onRetry={product.library.openLibrary}
        onCancel={product.library.closeLibrary}
        onPick={product.library.pick}
        maxSelectable={PRODUCT_MAX}
      />
      <MobileUploadModal
        open={product.mobile.open}
        onReceived={product.mobile.addAssets}
        onCancel={product.mobile.closeMobile}
      />

      <AssetLibraryModal
        open={reference.library.open}
        loading={reference.library.loading}
        items={reference.library.items}
        error={reference.library.error}
        onRetry={reference.library.openLibrary}
        onCancel={reference.library.closeLibrary}
        onPick={reference.library.pick}
        maxSelectable={REFERENCE_MAX}
      />
      {form.mode === 'reference' && (
        <MobileUploadModal
          open={reference.mobile.open}
          onReceived={reference.mobile.addAssets}
          onCancel={reference.mobile.closeMobile}
        />
      )}
    </>
  );
}

