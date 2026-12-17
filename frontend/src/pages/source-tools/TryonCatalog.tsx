import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Heart, X } from 'lucide-react';
import { createPortal } from 'react-dom';
import './tryon-catalog.css';

const categoryNames: Record<string, string> = {
  earring: '耳环',
  scarf: '围巾丝巾',
  hairpin: '发饰',
  gloves: '手套',
  tie: '领带',
  clutch: '手包',
  headband: '发带',
  socks: '袜子',
  brooch: '胸针',
  shawl: '披肩',
  bag: '包包',
  watch: '手表',
  necklace: '项链',
  hat: '帽子',
  belt: '腰带腰链',
  glasses: '墨镜眼镜',
  wrist: '手链手表',
  ring: '戒指',
};
const categories = {
  ai_models: 'AI 模特',
  category_models: '类目模特',
  pose_models: '姿势模特',
  template_handheld: '手持模特',
  shoe_models: '鞋靴模特',
  accessory_models: '配饰模特',
  plus_models: '大码模特',
};
const basic = { gender: '性别', age: '年龄', region: '人群地域', body: '身形', style: '风格' };
const advanced = {
  hair: '发型',
  hairColor: '发色',
  makeup: '妆容',
  expression: '表情',
  setting: '场景',
  persona: '职业形象',
  beard: '胡须',
  eyewear: '眼镜',
  hat: '帽子',
};
export type Model = { id: string; catalog: string; name: string; src: string; style: string; cat: string };
const key = (item: Model) => item.catalog + '::' + item.id;
export function readList(tab: string): Model[] {
  try {
    const items = JSON.parse(localStorage.getItem('tryon:' + tab) || '[]');
    return Array.isArray(items) ? items.filter((item) => item?.id && item.src) : [];
  } catch {
    return [];
  }
}
export async function load<T>(
  path: string,
  params: Record<string, string>,
  signal: AbortSignal,
): Promise<T> {
  const url = import.meta.env.DEV
    ? '/tryon-catalog'
    : 'https://pdftools.doubaocha.com/api/v1/ecom-ai/model-assets';
  const response = await fetch(url + path + '?' + new URLSearchParams(params), {
    signal,
    credentials: 'omit',
  });
  const result = await response.json();
  if (!response.ok || !result.success) throw new Error('加载失败');
  return result.data;
}
export function TryonCatalog({ close, pick, directPick = false, initialCategory = 'ai_models' }: {
  initialCategory?: keyof typeof categories;
  directPick?: boolean;
  close: () => void;
  pick: (item: Model) => void;
}) {
  const [tab, setTab] = useState('模特库');
  const [category, setCategory] = useState<string>(initialCategory);
  const [menu, setMenu] = useState('');
  const [hasMore, setHasMore] = useState(false);
  const [more, setMore] = useState(false);
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [options, setOptions] = useState<Record<string, string[]>>({});
  const [term, setTerm] = useState('');
  const [query, setQuery] = useState('');
  const [favorites, setFavorites] = useState(() => readList('我的模特'));
  const [recent, setRecent] = useState(() => readList('最近使用'));
  useEffect(() => {
    function sync(event: StorageEvent) {
      if (!event.key || event.key === 'tryon:我的模特') setFavorites(readList('我的模特'));
      if (!event.key || event.key === 'tryon:最近使用') setRecent(readList('最近使用'));
    }
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);
  const [preview, setPreview] = useState<Model>();
  const [items, setItems] = useState<Model[]>([]);
  const [total, setTotal] = useState(0);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const sentinel = useRef<HTMLDivElement>(null);
  const catalog = category === 'plus_models' ? 'ai_models' : category;
  const body = filters.body || 'all';
  useEffect(() => {
    const timer = setTimeout(() => setQuery(term.trim()), 320);
    return () => clearTimeout(timer);
  }, [term]);
  useEffect(() => {
    const controller = new AbortController();
    setOptions({});
    load<Record<string, string[]>>('/filters', { catalog, body }, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setOptions(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      });
    return () => controller.abort();
  }, [catalog, body, retry]);
  useEffect(() => {
    if (tab !== '模特库') return;
    const controller = new AbortController();
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) void next();
      },
      { root: sentinel.current?.parentElement, rootMargin: '0px 0px 240px' },
    );
    let page = 1;
    let loading = false;
    const signal = controller.signal;
    async function next() {
      if (loading || signal.aborted) return;
      loading = true;
      observer.disconnect();
      setBusy(true);
      try {
        const data = await load<{ list: Model[]; total: number; hasMore: boolean }>(
          '',
          {
            catalog,
            ...filters,
            ...(query ? { q: query } : {}),
            page: String(page),
            pageSize: '24',
          },
          signal,
        );
        if (signal.aborted) return;
        setItems((current) => {
          const merged = new Map(current.map(model => [key(model), model]));
          for (const model of data.list) merged.set(key(model), model);
          return Array.from(merged.values());
        });
        setTotal(data.total);
        setHasMore(data.hasMore);
        page++;
        if (data.hasMore && data.list.length && sentinel.current) {
          if (directPick && page === 2) {
            loading = false;
            await next();
          } else {
            observer.observe(sentinel.current);
          }
        }
      } catch {
        if (!signal.aborted) setError(true);
      } finally {
        loading = false;
        if (!signal.aborted) setBusy(false);
      }
    }
    setError(false);
    setHasMore(false);
    setItems([]);
    setTotal(0);
    void next();
    return () => {
      controller.abort();
      observer.disconnect();
    };
  }, [catalog, filters, query, retry, tab, directPick]);
  function save(name: string, list: Model[]) {
    try {
      localStorage.setItem('tryon:' + name, JSON.stringify(list));
    } catch {
      /* Storage unavailable */
    }
  }
  function choose(item: Model) {
    save('最近使用', [item, ...recent.filter((model) => key(model) !== key(item))].slice(0, 40));
    pick(item);
    close();
  }
  const shown = tab === '模特库' ? items : tab === '我的模特' ? favorites : recent;
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const dismiss = (event: MouseEvent) => {
      if (event.target instanceof Element && !event.target.closest('.rt-filter')) setMenu('');
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (menu) setMenu('');
      else if (preview) setPreview(undefined);
      else close();
    };
    document.addEventListener('mousedown', dismiss);
    window.addEventListener('keydown', escape);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener('mousedown', dismiss);
      window.removeEventListener('keydown', escape);
    };
  }, [preview, close, menu]);
  function renderFilters(fields: Record<string, string>) {
    return Object.entries(fields).map(([id, label]) => {
      const selected = filters[id] || '';
      const display = (value: string) => (id === 'cat' ? categoryNames[value] || value : value);
      return (
        <div key={id} className="rt-filter">
          <button
            aria-expanded={menu === id}
            aria-haspopup="listbox"
            onClick={() => setMenu(menu === id ? '' : id)}
          >
            {label}
            <b>{display(selected) || '全部'}</b>
            <ChevronDown size={10} />
          </button>
          {menu === id && (
            <div
              role="listbox"
              aria-label={label}
              ref={(node) => {
                if (!node) return;
                const panel = node.closest('.stlib');
                if (!panel) return;
                const bounds = panel.getBoundingClientRect();
                const rect = node.getBoundingClientRect();
                node.style.left = Math.min(0, bounds.right - rect.right - 8) + 'px';
                node.style.maxHeight = Math.min(300, bounds.bottom - rect.top - 6) + 'px';
              }}
            >
              {['', ...(options[id] || [])].map((value) => (
                <button
                  key={value}
                  role="option"
                  aria-selected={value === selected}
                  onClick={() => {
                    const next = { ...filters };
                    if (value) next[id] = value;
                    else delete next[id];
                    setFilters(next);
                    setMenu('');
                  }}
                >
                  {display(value) || '全部'}
                  {value === selected && <Check size={14} />}
                </button>
              ))}
            </div>
          )}
        </div>
      );
    });
  }
  const extraCount = Object.keys(advanced).filter((id) => filters[id]).length;
  return (
    <section className="stlib" aria-label={directPick ? 'AI模特库' : '选择模特'}>
      <header className="stlib-head">
        <strong>{directPick ? 'AI模特库' : '选择模特'}</strong>
        <button autoFocus aria-label="关闭" onClick={close}>
          <X size={18} />
        </button>
      </header>
      <nav className="stlib-tabs">
        {['模特库', '我的模特', '最近使用'].map((name) => (
          <button
            key={name}
            className={tab === name ? 'is-active' : ''}
            onClick={() => setTab(name)}
          >
            {name}
            {name === '我的模特' && favorites.length > 0 && <b>{favorites.length}</b>}
            {name === '最近使用' && recent.length > 0 && <b>{recent.length}</b>}
          </button>
        ))}
      </nav>
      {tab === '模特库' && (
        <>
          <div className="stlib-cats">
            {Object.entries(categories).map(([id, label]) => (
              <button
                key={id}
                className={category === id ? 'is-active' : ''}
                onClick={() => {
                  setCategory(id);
                  setFilters(id === 'plus_models' ? { body: '大码' } : {});
                  setTerm('');
                  setQuery('');
                  setMore(false);
                }}
              >
                <span />
                {label}
              </button>
            ))}
          </div>
          <div className="rt-filterbar">
            {renderFilters(catalog === 'ai_models' ? basic : { cat: '类目' })}
            {catalog === 'ai_models' && (
              <button className="rt-more" aria-expanded={more} onClick={() => setMore(!more)}>
                更多筛选{extraCount > 0 && <b>{extraCount}</b>}
                <ChevronDown size={10} />
              </button>
            )}
            <div className="rt-search">
              <span aria-hidden="true">⌕</span>{' '}
              <input
                type="search"
                aria-label="搜索模特"
                placeholder="搜索模特名称"
                value={term}
                onChange={(event) => setTerm(event.target.value)}
              />
            </div>
          </div>
          {more && catalog === 'ai_models' && (
            <div className="rt-advanced">{renderFilters(advanced)}</div>
          )}
          {(!busy || items.length > 0) && !error && (
            <p className="rt-found">
              找到 <b>{total}</b> 位匹配模特
            </p>
          )}
        </>
      )}
      <div className="stlib-body" key={JSON.stringify([tab, category, filters, query])}>
        <div className="stlib-grid">
          {shown.map((item) => {
            const liked = favorites.some((model) => key(model) === key(item));
            return (
              <article className="stlib-card" key={key(item)}>
                <div className="rt-thumb">
                  <button className="stlib-card-pick" onClick={() => directPick ? choose(item) : setPreview(item)}>
                    <img src={item.src} alt={item.name} loading="lazy" />

                  </button>
                  <button className="rt-use" onClick={() => choose(item)}>
                    选用
                  </button>
                  <button
                    className="stlib-favorite"
                    aria-label={liked ? '取消收藏' : '收藏'}
                    aria-pressed={liked}
                    onClick={() => {
                      const list = liked
                        ? favorites.filter((model) => key(model) !== key(item))
                        : [item, ...favorites].slice(0, 40);
                      setFavorites(list);
                      save('我的模特', list);
                    }}
                  >
                    <Heart size={14} fill={liked ? 'currentColor' : 'none'} />
                  </button>
                </div>
                <div className="rt-meta">
                  <strong title={item.name}>{item.name}</strong>
                  <span>可商用</span>
                </div>
                <p>
                  {[item.style, categoryNames[item.cat] || item.cat].filter(Boolean).join(' · ')}
                </p>
              </article>
            );
          })}
        </div>
        {tab === '模特库' && (
          <div ref={sentinel}>
            {busy && (items.length ? '加载更多…' : '加载模特中…')}
            {error && <button onClick={() => setRetry(retry + 1)}>加载失败，重新加载</button>}
            {!busy &&
              !error &&
              (items.length
                ? !hasMore && '已展示 ' + items.length + '/' + total + ' 位模特'
                : query
                  ? '未找到「' + query + '」相关模特'
                  : '暂无模特数据，请先在后台同步')}
          </div>
        )}
        {!shown.length && tab === '我的模特' && '暂无收藏的模特，去「模特库」点击 ❤ 收藏吧'}
        {!shown.length && tab === '最近使用' && '暂无最近使用的模特，去「模特库」挑一个吧'}
      </div>
      {preview &&
        createPortal(
          <div
            className="rt-lightbox"
            role="dialog"
            aria-modal="true"
            aria-label="查看大图"
            onClick={() => setPreview(undefined)}
          >
            <img
              src={preview.src}
              alt={preview.name}
              onClick={(event) => event.stopPropagation()}
            />
            <button autoFocus aria-label="关闭大图">
              <X size={20} />
            </button>
            <button
              onClick={(event) => {
                event.stopPropagation();
                choose(preview);
              }}
            >
              选用此模特
            </button>
          </div>,
          document.body,
        )}
    </section>
  );
}
