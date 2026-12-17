import { useEffect, useRef, useState } from 'react';
import { SOURCE_IMAGE_ACCEPT } from './constants';
import { isAcceptedImage, type useSchemaToolState } from './schema-hooks';
import { sceneFiles, type SavedScene } from './scene-library';
import { load, readList, type Model } from './TryonCatalog';

type Props = { state: ReturnType<typeof useSchemaToolState>; owner: string };
const catalog = 'pose_models';
const tabs = ['推荐模特', '我的模特', '最近使用'];
const storage = (owner: string) => 'pose:' + owner;

export function PoseUpload({ state, owner, done }: Props & { done?: () => void }) {
  const [error, report] = useState('');
  const room = 30 - (state.images['u-pose']?.length ?? 0);
  function upload(files: File[]) {
    const valid = files.filter(isAcceptedImage);
    report(valid.length < files.length ? '仅支持 JPG / PNG / WebP，单张 ≤10MB' : files.length > room ? '最多选择 30 个姿势' : '');
    const items = valid.slice(0, room).map(file => ({ id: crypto.randomUUID(), name: file.name, file }));
    if (!items.length) return;
    void sceneFiles(storage(owner), items).catch(() => report('本地保存失败'));
    items.forEach(item => state.addFiles('u-pose', [item.file], item));
    done?.();
  }
  return <><label className="pose-upload">{done ? '上传姿势参考图' : '本地上传'}
    <input hidden type="file" accept={SOURCE_IMAGE_ACCEPT} multiple disabled={!room} onChange={event => {
      upload(Array.from(event.target.files ?? []));
      event.target.value = '';
    }} />
  </label>{error && <p role="alert">{error}</p>}</>;
}

function SavedCard({ item, active, toggle, remove }: { item: SavedScene; active: boolean; toggle: () => void; remove: () => void }) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    const src = URL.createObjectURL(item.file);
    setUrl(src);
    return () => URL.revokeObjectURL(src);
  }, [item]);
  return <article><button aria-pressed={active} onClick={toggle}>{url && <img src={url} alt={item.name} />}{item.name}</button>
    <button aria-label="从我的模特删除" onClick={remove}>×</button></article>;
}

export function PoseLibrary({ state, owner, close }: Props & { close: () => void }) {
  const [tab, select] = useState(0);
  const [cat, filter] = useState('全部');
  const [page, paginate] = useState(1);
  const [items, list] = useState<Model[]>([]);
  const [saved, save] = useState<SavedScene[]>([]);
  const [favorites, star] = useState(() => readList(tabs[1]));
  const [recent, remember] = useState(() => readList(tabs[2]));
  const [busy, loading] = useState(true);
  const [more, next] = useState(false);
  const [total, count] = useState(0);
  const [error, report] = useState('');
  const [retry, reload] = useState(0);
  const sentinel = useRef<HTMLButtonElement>(null);
  const refs = state.images['u-pose'] ?? [];
  useEffect(() => {
    if (tab !== 1) return;
    let active = true;
    sceneFiles(storage(owner)).then(data => { if (active) save(data); }).catch(() => report('读取上传记录失败'));
    return () => { active = false; };
  }, [owner, tab, refs.length, retry]);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    loading(true);
    report('');
    if (page === 1) list([]);
    load<{ list: Model[]; total: number; hasMore: boolean }>('', {
      catalog, page: String(page), pageSize: '24', ...(cat === '全部' ? {} : { cat }),
    }, signal).then(data => {
      if (signal.aborted) return;
      list(previous => page === 1 ? data.list : previous.concat(data.list));
      next(data.hasMore);
      count(data.total);
    }).catch(() => { if (!signal.aborted) report('加载失败'); })
      .finally(() => { if (!signal.aborted) loading(false); });
    return () => controller.abort();
  }, [page, cat, retry]);
  useEffect(() => {
    if (busy || error || tab || !more || !sentinel.current) return;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) paginate(page + 1);
    }, { rootMargin: '240px' });
    observer.observe(sentinel.current);
    return () => observer.disconnect();
  }, [busy, error, tab, more, page]);
  function persist(index: number, data: Model[]) {
    try { localStorage.setItem('tryon:' + tabs[index], JSON.stringify(data)); }
    catch { report('保存记录失败'); }
    if (index === 1) star(data); else remember(data);
  }
  const shown = tab ? (tab === 1 ? favorites : recent).filter(item => item.catalog === catalog) : items;
  return <section className="stlib pose-library" aria-label="姿势库">
    <header>{tabs.map((name, index) => <button key={name} aria-pressed={tab === index} onClick={() => select(index)}>{name}</button>)}
      <button aria-label="关闭" onClick={close}>×</button></header>
    <div className="pose-row"><PoseUpload state={state} owner={owner} done={() => select(1)} />可多选，上传后加入本次已选姿势（已选 {refs.length}/30）</div>
    {!tab && <div className="pose-row">{['全部','正面','右侧面','左侧面','背面'].map(name => <button key={name} aria-pressed={cat === name} onClick={() => { filter(name); paginate(1); }}>{name}</button>)}</div>}
    {error && <p role="alert">{error} <button onClick={() => reload(value => value + 1)}>重试</button></p>}
    <div className="stlib-body" key={tab + cat}>
      <div className="pose-grid">
        {tab === 1 && saved.map(item => {
          const active = refs.some(ref => ref.id === item.id);
          return <SavedCard key={item.id} item={item} active={active}
            toggle={() => active ? state.removeImage('u-pose', item.id) : state.addFiles('u-pose', [item.file], item)}
            remove={() => void sceneFiles(storage(owner), undefined, item.id).then(data => {
              save(data);
              if (active) state.removeImage('u-pose', item.id);
            }).catch(() => report('删除失败'))} />;
        })}
        {shown.map(item => {
          const selected = refs.find(ref => ref.url === item.src);
          const liked = favorites.some(entry => entry.src === item.src);
          return <article key={item.id}>
            <button aria-pressed={!!selected} onClick={() => {
              report('');
              if (selected) return state.removeImage('u-pose', selected.id);
              if (refs.length >= 30) return report('最多选择 30 个姿势');
              persist(2, [item, ...recent.filter(entry => entry.src !== item.src)].slice(0, 40));
              state.addSample('u-pose', { name: item.name, url: item.src });
            }}><img src={item.src} loading="lazy" alt={item.name} />{selected && '✓ '}{item.name}</button>
            <button aria-label="收藏" aria-pressed={liked} onClick={() => persist(1, liked ? favorites.filter(entry => entry.src !== item.src) : [item, ...favorites])}>{liked ? '♥' : '♡'}</button>
          </article>;
        })}
      </div>
      {!shown.length && !busy && !error && !(tab === 1 && saved.length > 0) && <p>{['暂无姿势模特数据，请先在后台同步','这里存放你上传的姿势参考图和收藏的姿势模特','暂无最近使用的姿势模特'][tab]}</p>}
      {!tab && (busy ? <p>{page === 1 ? '加载姿势模特中…' : '加载更多…'}</p> : <button ref={sentinel} disabled={!more || !!error} onClick={() => paginate(page + 1)}>已展示 {items.length}/{total} 个姿势</button>)}
    </div>
  </section>;
}
