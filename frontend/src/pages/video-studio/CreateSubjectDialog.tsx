import { useEffect, useRef, useState } from 'react';
import { Image as ImageIcon, X } from 'lucide-react';
import { modalityOfFormat } from '../../domain/media/media';
import {
  AssetLibraryModal,
  Dialog,
  DialogContent,
  DialogTitle,
  Input,
  Textarea,
} from './components';
import type { SubjectPreset } from './constants';
import { useAuth, useImageUpload, useLoginModalState } from './hooks';

interface Props {
  onClose: () => void;
  onSave: (subject: SubjectPreset) => void;
}

export function CreateSubjectDialog({ onClose, onSave }: Props) {
  const { token, email, openLogin } = useAuth();
  const { loginOpen } = useLoginModalState();
  const { images, uploading, uploadFiles, clearImages, library } = useImageUpload({
    max: 1,
    noun: '主体参考图',
    paste: false,
  });
  const fileInput = useRef<HTMLInputElement>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const image = images[0];
  const owner = useRef(email);

  useEffect(() => {
    if (owner.current && owner.current !== email) onClose();
    owner.current = email;
  }, [email, onClose]);

  function upload(file?: File) {
    if (!file || uploading || image) return;
    if (!token) return openLogin();
    setError('');
    void uploadFiles([file]);
  }

  function save() {
    if (!token) return openLogin();
    if (!image?.url) return setError('请上传主体正面参考图');
    if (!name.trim()) return setError('请输入主体名称');
    onSave({
      id: crypto.randomUUID(),
      type: '我的主体',
      name: name.trim(),
      desc: description.trim(),
      cover: image.url,
    });
  }

  return (
    <>
      <Dialog open={!loginOpen && !library.open} onOpenChange={(open) => !open && onClose()}>
        <DialogContent
          showCloseButton={false}
          aria-describedby={undefined}
          onOpenAutoFocus={(event) => event.preventDefault()}
          overlayClassName="bg-[var(--mask-opaque)]/60"
          className="vs-create-subject max-h-[95vh] gap-0 overflow-y-auto rounded-[18px] border border-[var(--border-soft)] bg-[var(--card-bg)] p-[18px] text-[color:var(--vs-ink)] sm:max-w-[460px]"
        >
          <header className="mb-[22px] flex h-[26px] items-center justify-between">
            <DialogTitle className="text-base font-semibold">创建我的角色主体</DialogTitle>
            <button
              type="button"
              aria-label="关闭"
              onClick={onClose}
              className="grid size-6 cursor-pointer place-items-center"
            >
              <X size={16} strokeWidth={1.5} />
            </button>
          </header>
          <form
            className="text-[color:var(--text-body)]"
            onSubmit={(event) => {
              event.preventDefault();
              save();
            }}
          >
            <input
              ref={fileInput}
              hidden
              type="file"
              accept="image/*"
              aria-label="主体参考图文件"
              onChange={(event) => {
                upload(event.target.files?.[0]);
                event.target.value = '';
              }}
            />
            <div
              className="relative grid h-[156px] place-items-center overflow-hidden rounded-xl bg-[var(--vs-chip)] text-[color:var(--text-body)]"
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                upload(event.dataTransfer.files[0]);
              }}
            >
              {image ? (
                <>
                  <img
                    className="absolute inset-0 size-full object-contain"
                    src={image.url}
                    alt="主体正面参考图"
                  />
                  <button
                    type="button"
                    aria-label="移除参考图"
                    className="absolute top-2 right-2 cursor-pointer rounded-full bg-[var(--card-bg)] p-1"
                    onClick={clearImages}
                  >
                    <X size={16} />
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    className="absolute inset-0 flex cursor-pointer flex-col items-center justify-center gap-1 pb-8 text-[13px] font-medium"
                    disabled={uploading}
                    onClick={() => fileInput.current?.click()}
                  >
                    <ImageIcon size={18} strokeWidth={1.5} />
                    {uploading ? '正在上传…' : '上传主体正面参考图'}
                  </button>
                  <button
                    type="button"
                    disabled={uploading}
                    className="absolute top-[89px] h-[26px] cursor-pointer rounded-[7px] bg-[var(--card-bg)] px-2.5 text-xs shadow-[var(--shadow-1)]"
                    onClick={library.openLibrary}
                  >
                    从历史创作选择
                  </button>
                </>
              )}
            </div>
            <label className="mt-3 grid gap-[6px] text-xs leading-[18px] font-medium">
              主体名称
              <Input
                value={name}
                maxLength={40}
                onChange={(event) => {
                  setName(event.target.value);
                  setError('');
                }}
                placeholder="例如：赛博女骑士 / 品牌主理人"
              />
            </label>
            <label className="mt-3 grid gap-[6px] text-xs leading-[19px] font-medium">
              外观特征描述（可选，点击主体时自动填入）
              <Textarea
                value={description}
                rows={3}
                maxLength={400}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="例如：黑色机能风夹克、银色短发、保持面部与服饰高度一致"
              />
            </label>
            {error && (
              <p role="alert" className="mt-2 text-xs text-[color:var(--danger-text)]">
                {error}
              </p>
            )}
            <footer className="mt-[18px] flex justify-end gap-2 text-[13px] font-semibold">
              <button
                type="button"
                className="h-[37px] cursor-pointer rounded-full bg-[var(--vs-chip)] px-4"
                onClick={onClose}
              >
                取消
              </button>
              <button
                type="submit"
                disabled={uploading}
                className="h-[37px] cursor-pointer rounded-full bg-[var(--vs-ink)] px-[18px] text-[color:var(--on-brand)] disabled:opacity-50"
              >
                保存主体
              </button>
            </footer>
          </form>
        </DialogContent>
      </Dialog>
      {library.open && (
        <AssetLibraryModal
          open
          loading={library.loading}
          items={library.items.filter(
            (item) => item.kind === 'generated' && modalityOfFormat(item.format) === 'image',
          )}
          error={library.error}
          onRetry={library.openLibrary}
          onCancel={library.closeLibrary}
          maxSelectable={1}
          onPick={(asset) => {
            setError('');
            library.pick(asset);
          }}
        />
      )}
    </>
  );
}
