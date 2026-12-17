import { useEffect, useRef, useState } from 'react';
import { SOURCE_IMAGE_ACCEPT, SOURCE_IMAGE_MAX_BYTES } from './constants';
import { backgroundsList, sceneFiles, type SavedScene, type Scene } from './scene-library';
import './scene-swap.css';

type Card = Scene & { id: string };
const library = backgroundsList.map(item => ({ ...item, id: item.url }));
const tabs = ['精选背景', '我的上传', '我的收藏'];

export function SceneCatalog({ owner, close, pick }: {
  owner: string;
  close: () => void;
  pick: (scene: Card, file?: File) => void;
}) {
  const key = 'huojue:scene-favorites:' + owner;
  const [tab, setTab] = useState(tabs[0]);
  const [category, setCategory] = useState('全部');
  const [selected, select] = useState<Card>();
  const [uploads, setUploads] = useState<SavedScene[]>([]);
  const [cards, setCards] = useState<Card[]>([]);
  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const ids = JSON.parse(localStorage.getItem(key) || '[]');
      return Array.isArray(ids) ? ids.filter(id => typeof id === 'string') : [];
    } catch { return []; }
  });
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    let active = true;
    sceneFiles(owner).then(items => {
      if (active) setUploads(items);
    }).catch(() => {
      if (active) setError('无法读取本机场景图，请检查浏览器存储权限');
    }).finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, [owner]);
  useEffect(() => {
    const previews = uploads.map(({ id, name, file }) => ({ id, name, url: URL.createObjectURL(file) }));
    setCards(previews);
    return () => previews.forEach(item => URL.revokeObjectURL(item.url));
  }, [uploads]);

  function favorite(id: string) {
    const next = favorites.includes(id) ? favorites.filter(value => value !== id) : [id, ...favorites].slice(0, 100);
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setFavorites(next);
      setError('');
    } catch { setError('收藏保存失败，请检查浏览器存储空间'); }
  }
  async function upload(files: File[]) {
    if (!files.length || busy) return;
    if (files.some(file => !SOURCE_IMAGE_ACCEPT.split(',').includes(file.type) || file.size > SOURCE_IMAGE_MAX_BYTES)) {
      setError('请选择 10MB 以内的 JPG、PNG 或 WebP 图片');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const batch = files.slice(0, 100);
      for (const file of batch) {
        const bitmap = await createImageBitmap(file);
        const pixels = bitmap.width * bitmap.height;
        bitmap.close();
        if (pixels > 36_000_000) {
          setError('单张图片不能超过 36MP');
          return;
        }
      }
      const added = batch.map((file, i) => ({
        id: crypto.randomUUID(), name: '上传场景' + (uploads.length + i + 1), file,
      }));
      const next = await sceneFiles(owner, added);
      setUploads(next);
      if (selected && !selected.category && !next.some(item => item.id === selected.id)) select(undefined);
    } catch { setError('场景图保存失败，请检查图片文件或浏览器存储空间'); }
    finally { setBusy(false); }
  }
  const all = [...library, ...cards];
  const visible = tab === '精选背景' ? library.filter(item => category === '全部' || item.category === category)
    : tab === '我的上传' ? cards : favorites.flatMap(id => all.filter(item => item.id === id));
  return (
    <section className="stlib scene-library" aria-label="选择参考场景图">
      <header>
        {tabs.map(name => <button key={name} aria-pressed={tab === name} onClick={() => setTab(name)}>{name}</button>)}
        <button aria-label="关闭" onClick={close}>×</button>
      </header>
      <p>💡 参考图建议使用与原图视角 / 构图相似的场景图哦！</p>
      {tab === '精选背景' && <div className="scene-options">背景
        {['全部', '室内', '室外', '纯色'].map(name => (
          <button key={name} aria-pressed={category === name} onClick={() => setCategory(name)}>{name}</button>
        ))}
      </div>}
      {tab === '我的上传' && <div className="scene-options">
        <input hidden ref={input} type="file" multiple accept={SOURCE_IMAGE_ACCEPT} onChange={event => {
          void upload(Array.from(event.target.files ?? []));
          event.target.value = '';
        }} />
        <button disabled={busy} onClick={() => input.current?.click()}>{busy ? '处理中…' : '＋ 上传场景图'}</button>
        <button disabled title="即将开放">手机上传</button>
      </div>}
      {error && <p role="alert">{error}</p>}
      <div className="stlib-body" key={tab + category}>
        {!visible.length && (busy ? '加载中…' : tab === '我的上传' ? '还没有上传场景图，点击上方「上传场景图」添加' : '还没有收藏的场景')}
        <div className="scene-grid">
          {visible.map(item => <div key={item.id}>
            <button aria-pressed={selected?.id === item.id} onClick={() => select(item)}>
              <img src={item.url} alt="" loading="lazy" />{item.name}
            </button>
            <button aria-label={'收藏 ' + item.name} aria-pressed={favorites.includes(item.id)} onClick={() => favorite(item.id)}>♥</button>
          </div>)}
        </div>
      </div>
      <div className="scene-bottom">
        <span>{selected ? '已选择：' + selected.name : '请选择一张参考场景图'}</span>
        <button onClick={close}>取消</button>
        <button disabled={!selected || (busy && !selected.category)} onClick={() => {
          if (selected) pick(selected, uploads.find(item => item.id === selected.id)?.file);
        }}>确认使用</button>
      </div>
    </section>
  );
}
