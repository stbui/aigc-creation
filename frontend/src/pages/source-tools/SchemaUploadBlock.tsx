import { useRef, useState, type ChangeEvent } from 'react';
import { ChevronLeft, ChevronRight, Eye, EyeOff, X } from 'lucide-react';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  ImageUploadArea,
  ImageUploadHeader,
  SectionCard,
} from '~/ui';
import { useSessionAssets } from './schema-assets';
import { markRecent, toggleFavorite, useModelPreferences } from './schema-library-state';
import { getLibrary } from './schema-libraries';
import type { SchemaImage, SchemaUpload } from './schema-types';

interface Props {
  slot: SchemaUpload;
  images: SchemaImage[];
  error?: string;
  onFiles: (files: FileList | File[]) => void;
  onSample: (sample: { name: string; url: string }) => void;
  onPickLibrary: (item: { id: string; name: string; url: string }) => void;
  onRemove: (id: string) => void;
  onMove?: (id: string, direction: -1 | 1) => void;
  inline?: boolean;
  tryOn?: boolean;
}

const CARD = 'border border-[var(--border-soft)] bg-card';
const LOCAL_MODELS = new Set(["mg-1", "mg-2", "mg-3", "mg-4", "mg-5", "mg-6", "mg-7", "mg-8", "mg-9", "mg-10", "mg-11", "mg-12", "mg-13", "mg-14", "mg-15"]);
const MODEL_TABS = ['模特库', '我的模特', '最近使用', '类目模特', '姿势模特'];

export function SchemaUploadBlock({
  slot, images, error, onFiles, onSample, onPickLibrary, onRemove, onMove, inline, tryOn,
}: Props) {
  const [tipsOpen, setTipsOpen] = useState(false);
  const [samplesOpen, setSamplesOpen] = useState(true);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [preview, setPreview] = useState<SchemaImage | null>(null);
  const [libraryTab, setLibraryTab] = useState(slot.picker === 'model' ? '模特库' : '人脸库');
  const localInputRef = useRef<HTMLInputElement>(null);
  const mobileInputRef = useRef<HTMLInputElement>(null);
  const sessionAssets = useSessionAssets();
  const preferences = useModelPreferences();
  const entries = slot.picker ? getLibrary(slot.picker) : [];
  const library = tryOn && slot.picker === 'model'
    ? entries.filter((item) => LOCAL_MODELS.has(item.id)).map((item) => ({ ...item, url: `/real-tryon/models/${item.id}.webp` }))
    : entries;
  const visibleLibrary = slot.picker !== 'model'
    ? library
    : libraryTab === '我的模特'
      ? library.filter((item) => preferences.favorites.has(item.id))
      : libraryTab === '最近使用'
        ? preferences.recent.flatMap((id) => {
            const item = library.find((entry) => entry.id === id);
            return item ? [item] : [];
          })
        : library;
  const visibleTips = tipsOpen ? slot.tips : slot.tips.slice(0, 1);
  const selectedUrls = new Set(images.map((image) => image.url));
  const sourcePrintCrop = slot.id === 'u1' && slot.label === '上传带图案的商品图' && slot.max === 10;
  const sourcePatternExtract = slot.id === 'u1' && slot.label === '上传带图案的商品图' && slot.max === 1;
  const sourcePodExtract = sourcePrintCrop || sourcePatternExtract;

  const channels = (
      <div className={`schema-upload-channels${sourcePatternExtract ? ' source-pattern-extract-channels' : ''}`} data-model={tryOn && slot.picker === 'model' ? true : undefined}>
        <button type="button" onClick={() => localInputRef.current?.click()}>+ 本地上传</button>
        <button type="button" disabled={sourcePodExtract || (tryOn && slot.picker !== 'model')} onClick={() => setLibraryOpen(true)}>从素材库导入</button>
        {tryOn ? (
          <button type="button" disabled title="即将开放">手机上传</button>
        ) : <button type="button" disabled={sourcePodExtract} onClick={() => mobileInputRef.current?.click()}>手机上传</button>}
      </div>
  );
  const tipsBlock = slot.tips.length > 0 && (
        <div className="schema-tips-block">
          <span className="schema-tips-title">Tips.</span>
          <ul className="schema-tips">
            {visibleTips.map((tip) => <li key={tip}>{tip}</li>)}
          </ul>
          {slot.tips.length > 1 && (
            <button type="button" className="schema-tips-more" onClick={() => setTipsOpen((open) => !open)}>
              {tipsOpen ? '收起' : `更多 ›（${slot.tips.length - 1}）`}
            </button>
          )}
        </div>
      );

  const handleInput = (event: ChangeEvent<HTMLInputElement>) => {
    if (event.target.files?.length) onFiles(event.target.files);
    event.target.value = '';
  };

  return (
    <SectionCard className={`${CARD} source-tool-upload-block${sourcePatternExtract ? ' source-pattern-extract-upload' : ''}${inline ? ' schema-upload-inline' : ''}`} contentClassName="source-tool-upload-content">
      <ImageUploadHeader
        title={slot.label}
        required={slot.required}
        count={tryOn && !images.length ? undefined : `${images.length}/${slot.max}`}
      />
      {!tryOn && slot.max > 1 && <span className="schema-multi-badge">支持多图（最多 {slot.max} 张）</span>}
      {!tryOn && !sourcePodExtract && <p className="source-tool-help">{slot.description || `最多可上传 ${slot.max} 张${slot.label}，单张不超过 10MB`}</p>}

      {!(tryOn && slot.picker === 'model') && channels}
      <input
        ref={localInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple={slot.max > 1}
        hidden
        onChange={handleInput}
      />
      <input
        ref={mobileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        multiple={slot.max > 1}
        hidden
        onChange={handleInput}
      />

      {tryOn && slot.picker === 'model' && !images.length && (
        <button type="button" className="tryon-model-entry" aria-haspopup="dialog" onClick={() => setPickerOpen(true)}>
          <span aria-hidden="true">＋</span>
          <span className="tryon-entry-text"><strong>模特图</strong><span>从 AI 模特库挑选或本地上传模特图</span></span>
        </button>
      )}
      {slot.picker === 'model' && (!tryOn || images.length > 0) && (
        <div className="schema-picker-bar">
          <Button variant="outline" size="sm" onClick={() => setPickerOpen(true)}>
            从 AI 模特库挑选
          </Button>
          <span className="schema-picker-note">也可以直接本地上传</span>
        </div>
      )}

      {(!tryOn || slot.picker !== 'model' || images.length > 0) && <div data-invalid={Boolean(error) || undefined}>
        <ImageUploadArea
          images={images}
          max={slot.max}
          accept="image/jpeg,image/png,image/webp"
          single={slot.max === 1}
          replaceOnClick={slot.max === 1}
          ariaLabel={slot.label}
          emptyTitle={`点击、拖拽或粘贴${slot.label}到此处上传`}
          emptyHint={`最多可上传 ${slot.max} 张${slot.label}，单张不超过 10MB`}
          onFiles={onFiles}
          onRemove={onRemove}
          renderThumb={(item, index) => (
            <div className="schema-thumb" onClick={(event) => event.stopPropagation()}>
              <img src={item.url} alt={item.name} loading="lazy" />
              <div className="schema-thumb-actions">
                <button type="button" aria-label={`预览 ${item.name}`} onClick={() => setPreview(images[index] ?? null)}>
                  <Eye aria-hidden="true" />
                </button>
                {onMove && images.length > 1 && (
                  <>
                    <button type="button" aria-label={`左移 ${item.name}`} disabled={index === 0} onClick={() => onMove(item.id, -1)}>
                      <ChevronLeft aria-hidden="true" />
                    </button>
                    <button type="button" aria-label={`右移 ${item.name}`} disabled={index === images.length - 1} onClick={() => onMove(item.id, 1)}>
                      <ChevronRight aria-hidden="true" />
                    </button>
                  </>
                )}
                <button type="button" aria-label={`移除 ${item.name}`} onClick={() => onRemove(item.id)}>
                  <X aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        />
      </div>}

      {slot.picker === 'face' && library.length > 0 && (
        <div className="schema-inline-library" role="group" aria-label="内置人脸库">
          <span className="schema-inline-library-title">内置人脸库</span>
          <div className="schema-inline-library-list">
            {library.map((item) => {
              const active = selectedUrls.has(item.url);
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`schema-face-card${active ? ' is-selected' : ''}`}
                  aria-pressed={active}
                  onClick={() => onPickLibrary(item)}
                >
                  <img src={item.url} alt={item.name} loading="lazy" />
                  <span>{item.name}</span>
                  {active && <em>已选用</em>}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {tryOn && slot.picker === 'model' && channels}
      {slot.samples.length > 0 && (
        <div className={`schema-samples${sourcePodExtract ? ' schema-samples--source-print-crop' : ''}${sourcePatternExtract ? ' schema-samples--source-pattern-extract' : ''}`}>
          <div className="schema-samples-head">
            <span className="schema-samples-label">推荐示例</span>
            <button type="button" className="schema-samples-toggle" aria-label={samplesOpen ? '隐藏推荐示例' : '展开推荐示例'} onClick={() => setSamplesOpen((open) => !open)}>
              {samplesOpen ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
            </button>
          </div>
          {samplesOpen && (
            <div className="schema-samples-list">
              {slot.samples.map((sample) => (
                <button
                  key={`${sample.name}-${sample.url}`}
                  type="button"
                  className={`schema-sample${selectedUrls.has(sample.url) ? ' is-selected' : ''}`}
                  title={sample.url}
                  aria-pressed={selectedUrls.has(sample.url)}
                  onClick={() => onSample(sample)}
                >
                  <img src={sample.url} alt={sample.name} loading="lazy" />
                  <span>{sample.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {!tryOn && tipsBlock}

      {tryOn && tipsBlock}
      {error && <p className="source-tool-error" role="alert">{error}</p>}

      <Dialog open={libraryOpen} onOpenChange={setLibraryOpen}>
        <DialogContent className="schema-picker-dialog">
          <DialogHeader>
            <DialogTitle>从素材库导入</DialogTitle>
            <DialogDescription>本次会话已上传的素材，选择后加入 {slot.label}，不请求远端素材库。</DialogDescription>
          </DialogHeader>
          {sessionAssets.length === 0 ? (
            <div className="schema-picker-empty">
              <p>本次会话还没有上传过素材。先用「本地上传」或「手机上传」添加图片，之后即可在这里复用。</p>
            </div>
          ) : (
            <div className="schema-picker-grid">
              {sessionAssets.map((asset) => (
                <button
                  key={asset.id}
                  type="button"
                  className="schema-picker-card"
                  onClick={() => {
                    onPickLibrary(asset);
                    setLibraryOpen(false);
                  }}
                >
                  <img src={asset.url} alt={asset.name} loading="lazy" />
                  <strong>{asset.name}</strong>
                  <span>本次会话</span>
                  <em>导入</em>
                </button>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(preview)} onOpenChange={(open) => { if (!open) setPreview(null); }}>
        <DialogContent className="schema-preview-dialog">
          <DialogHeader>
            <DialogTitle>{preview?.name}</DialogTitle>
            <DialogDescription>本地预览，不上传、不建单。</DialogDescription>
          </DialogHeader>
          {preview && <img className="schema-preview-image" src={preview.url} alt={preview.name} />}
        </DialogContent>
      </Dialog>

      {slot.picker === 'model' && pickerOpen && (
        <section className="stlib" aria-label="选择模特">
          <header className="stlib-head">
            <strong>选择模特</strong>
            <button type="button" aria-label="关闭" onClick={() => setPickerOpen(false)}>×</button>
          </header>
          <nav className="stlib-tabs" aria-label="模特库范围">
            {['模特库', '我的模特', '最近使用'].map((tab) => (
              <button key={tab} type="button" className={libraryTab === tab ? 'is-active' : undefined}
                onClick={() => setLibraryTab(tab)}>{tab}</button>
            ))}
          </nav>
          {libraryTab === '模特库' && (
            <div className="stlib-cats">
              {['AI 模特', '类目模特', '姿势模特', '手持模特', '鞋靴模特', '配饰模特', '大码模特'].map((cat) => (
                <button key={cat} type="button" className={cat === 'AI 模特' ? 'is-active' : undefined}>{cat}</button>
              ))}
            </div>
          )}
          <div className="stlib-body">
            {visibleLibrary.length > 0 ? (
              <div className="stlib-grid">
                {visibleLibrary.map((item) => {
                  const active = selectedUrls.has(item.url);
                  return (
                    <article key={item.id} className={`stlib-card${active ? ' is-selected' : ''}`}>
                      <button type="button" className="stlib-card-pick" onClick={() => {
                        onPickLibrary(item); markRecent(item.id); setPickerOpen(false);
                      }}>
                        <img src={item.url} alt={item.name} loading="lazy" />
                        <strong>{item.name}</strong>
                        <span>{item.tag} · {item.style}</span>
                      </button>
                      <button type="button" className={`stlib-favorite${preferences.favorites.has(item.id) ? ' is-favorite' : ''}`}
                        aria-label={preferences.favorites.has(item.id) ? `取消收藏 ${item.name}` : `收藏 ${item.name}`}
                        onClick={() => toggleFavorite(item.id)}>
                        {preferences.favorites.has(item.id) ? '♥' : '♡'}
                      </button>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="schema-picker-empty"><p>{libraryTab === '我的模特' ? '暂无收藏的模特，去「模特库」点击 ♡ 收藏吧' : '暂无最近使用的模特，去「模特库」挑选一位吧'}</p></div>
            )}
          </div>
        </section>
      )}
    </SectionCard>
  );
}
