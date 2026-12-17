import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { STUDIO_DEMOS, type StudioDemo } from './demoCatalog';
import './demos.css';

const TITLE = '平面设计操作演示';
const PLAY_EVENT = 'fantas:play-site-demo';

function mediaPath(demo: StudioDemo) {
  // 本页的八条演示随站点发布，其它页面的公开演示仅在用户点播时加载。
  const origin = demo.id.startsWith('design-') ? '' : 'https://aifantas.com';
  return `${origin}/tutorials/site/${demo.id}`;
}

function PreviewVideo({ src }: { src: string }) {
  const video = useRef<HTMLVideoElement>(null);
  useLayoutEffect(() => {
    const element = video.current;
    if (!element) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const { connection } = navigator as Navigator & { connection?: EventTarget & { saveData?: boolean } };
    const stop = () => {
      element.style.visibility = 'hidden';
      if (!element.hasAttribute('src')) return;
      element.pause();
      element.removeAttribute('src');
      element.load();
    };
    const sync = () => {
      if (motion.matches || connection?.saveData) return stop();
      if (element.hasAttribute('src')) return;
      element.muted = true;
      element.src = src;
      void element.play().catch(() => {});
    };
    sync();
    motion.addEventListener?.('change', sync);
    connection?.addEventListener('change', sync);
    return () => {
      motion.removeEventListener?.('change', sync);
      connection?.removeEventListener('change', sync);
      stop();
    };
  }, [src]);
  return (
    <video
      ref={video} muted loop playsInline preload="none" disablePictureInPicture aria-hidden="true"
      onPlaying={(event) => { event.currentTarget.style.visibility = 'visible'; }}
      onError={(event) => { event.currentTarget.style.visibility = 'hidden'; }}
    />
  );
}

interface PreviewGeometry {
  anchorLeft: number;
  anchorTop: number;
  anchorWidth: number;
  anchorHeight: number;
  cardWidth: number;
  cardHeight: number;
  viewportWidth: number;
  viewportHeight: number;
}

function positionPreview(anchor: Element, card: HTMLDivElement, previous?: PreviewGeometry) {
  const rect = anchor.getBoundingClientRect();
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  if ((!rect.width && !rect.height) || rect.bottom < 0 || rect.right < 0 || rect.top > vh || rect.left > vw) {
    return false;
  }
  const { width, height } = card.getBoundingClientRect();
  if (previous && [
    Math.abs(rect.left - previous.anchorLeft),
    Math.abs(rect.top - previous.anchorTop),
    Math.abs(rect.width - previous.anchorWidth),
    Math.abs(rect.height - previous.anchorHeight),
    Math.abs(width - previous.cardWidth),
    Math.abs(height - previous.cardHeight),
    Math.abs(vw - previous.viewportWidth),
    Math.abs(vh - previous.viewportHeight),
  ].every((delta) => delta < 0.5)) {
    return true;
  }
  const x = rect.left + rect.width / 2;
  const y = rect.top + rect.height / 2;
  const gap = 12;
  let left = x - width / 2;
  let top = rect.top - gap - height;
  let side = 'top';
  if (top < gap) {
    if (rect.bottom + gap + height <= vh - gap) {
      side = 'bottom';
      top = rect.bottom + gap;
    } else if (rect.right + gap + width <= vw - gap) {
      side = 'right';
      left = rect.right + gap;
      top = y - height / 2;
    } else if (rect.left - gap - width >= gap) {
      side = 'left';
      left = rect.left - gap - width;
      top = y - height / 2;
    }
  }
  left = Math.max(gap, Math.min(left, vw - width - gap));
  top = Math.max(gap, Math.min(top, vh - height - gap));
  if (previous) Object.assign(previous, {
    anchorLeft: rect.left,
    anchorTop: rect.top,
    anchorWidth: rect.width,
    anchorHeight: rect.height,
    cardWidth: width,
    cardHeight: height,
    viewportWidth: vw,
    viewportHeight: vh,
  });
  if (card.dataset.side !== side) card.dataset.side = side;
  card.style.left = `${left}px`;
  card.style.top = `${top}px`;
  card.style.setProperty('--arrow-x', `${Math.max(16, Math.min(x - left, width - 16))}px`);
  card.style.setProperty('--arrow-y', `${Math.max(16, Math.min(y - top, height - 16))}px`);
  return true;
}

function DemoHints() {
  const [preview, setPreview] = useState<StudioDemo | null>(null);
  const card = useRef<HTMLDivElement>(null);
  const anchor = useRef<Element | null>(null);
  const geometry = useRef<PreviewGeometry | null>(null);
  const dismiss = useRef(0);
  useEffect(() => {
    const media = window.matchMedia('(min-width: 901px) and (pointer: fine)');
    const demos = STUDIO_DEMOS.filter((demo): demo is StudioDemo & { selector: string } =>
      !!demo.selector && (!demo.selector.includes(':has(') || CSS.supports('selector(:has(*))')),
    );
    const selectors = demos.map((demo) => demo.selector).join(',');
    let timer = 0;
    let frame = 0;
    const close = () => {
      window.clearTimeout(timer);
      window.clearTimeout(dismiss.current);
      window.cancelAnimationFrame(frame);
      anchor.current = null;
      geometry.current = null;
      setPreview(null);
    };
    const follow = () => {
      if (!anchor.current) return;
      if (card.current && !positionPreview(anchor.current, card.current, geometry.current ?? (geometry.current = {
        anchorLeft: Number.NaN,
        anchorTop: Number.NaN,
        anchorWidth: Number.NaN,
        anchorHeight: Number.NaN,
        cardWidth: Number.NaN,
        cardHeight: Number.NaN,
        viewportWidth: Number.NaN,
        viewportHeight: Number.NaN,
      })) && !card.current.querySelector('button:active')) {
        close();
        return;
      }
      frame = window.requestAnimationFrame(follow);
    };
    const over = (event: PointerEvent) => {
      if (!media.matches || event.buttons || event.pointerType === 'touch' || !(event.target instanceof Element)) return;
      if (card.current?.contains(event.target) || document.querySelector('.tour-root, dialog[open]')) return;
      const target = event.target.closest(selectors);
      if (!target || target.matches('.is-open,[aria-expanded="true"]') || target.closest('[inert]')) return;
      window.clearTimeout(dismiss.current);
      if (target === anchor.current) return;
      const demo = demos.find((item) => target.matches(item.selector));
      if (!demo) return;
      close();
      anchor.current = target;
      timer = window.setTimeout(() => {
        if (!target.isConnected || document.hidden) return close();
        setPreview(demo);
        frame = window.requestAnimationFrame(follow);
      }, 500);
    };
    const out = (event: PointerEvent) => {
      const target = anchor.current;
      if (!target || !(event.target instanceof Node) || !target.contains(event.target)) return;
      if (event.relatedTarget instanceof Node && target.contains(event.relatedTarget)) return;
      if (!card.current) close();
      else dismiss.current = window.setTimeout(close, 200);
    };
    const down = (event: PointerEvent) => {
      if (!(event.target instanceof Node) || !card.current?.contains(event.target)) close();
    };
    const key = (event: KeyboardEvent) => { if (event.key === 'Escape') close(); };
    const controller = new AbortController();
    const options = { capture: true, signal: controller.signal };
    document.addEventListener('pointerover', over, options);
    document.addEventListener('pointerout', out, options);
    document.addEventListener('pointerdown', down, options);
    document.addEventListener('pointercancel', close, options);
    document.addEventListener('keydown', key, options);
    document.addEventListener('scroll', close, options);
    document.addEventListener('visibilitychange', close, options);
    window.addEventListener('blur', close, { signal: controller.signal });
    window.addEventListener(PLAY_EVENT, close, { signal: controller.signal });
    media.addEventListener?.('change', close);
    return () => {
      controller.abort();
      media.removeEventListener?.('change', close);
      close();
    };
  }, []);
  useLayoutEffect(() => {
    if (!preview || !anchor.current || !card.current) return;
    const target = anchor.current;
    const previewCard = card.current;
    const currentGeometry: PreviewGeometry = {
      anchorLeft: Number.NaN,
      anchorTop: Number.NaN,
      anchorWidth: Number.NaN,
      anchorHeight: Number.NaN,
      cardWidth: Number.NaN,
      cardHeight: Number.NaN,
      viewportWidth: Number.NaN,
      viewportHeight: Number.NaN,
    };
    geometry.current = currentGeometry;
    positionPreview(target, previewCard, currentGeometry);
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(() => {
      positionPreview(target, previewCard, currentGeometry);
    }) : null;
    observer?.observe(target);
    observer?.observe(previewCard);
    return () => observer?.disconnect();
  }, [preview]);
  if (!preview) return null;
  const path = mediaPath(preview);
  return createPortal(
    <div className="designGuide_previewRoot">
      <div
        ref={card} className="designGuide_preview" role="group" aria-label={preview.title}
        onMouseEnter={() => window.clearTimeout(dismiss.current)}
        onMouseLeave={(event) => {
          if (event.relatedTarget instanceof Node && anchor.current?.contains(event.relatedTarget)) return;
          dismiss.current = window.setTimeout(() => {
            anchor.current = null;
            setPreview(null);
          }, 200);
        }}
      >
        <span className="designGuide_arrow" />
        <div className="designGuide_media">
          <button
            type="button" aria-haspopup="dialog" aria-label={`播放演示 · ${preview.title}`}
            style={{ backgroundImage: `url("${path}.webp")` }}
            onClick={() => window.dispatchEvent(new CustomEvent(PLAY_EVENT, { detail: preview.id }))}
          >
            <PreviewVideo src={`${path}.mp4`} />
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <path d="M9 2h5v5M14 2 9 7M7 14H2V9M2 14l5-5" />
            </svg>
          </button>
        </div>
        <div className="designGuide_title">{preview.title}</div>
        <div className="designGuide_description">{preview.description}</div>
      </div>
    </div>,
    document.body,
  );
}

export function StudioDemos({ theme }: { theme: 'dark' | 'light' }) {
  const [active, setActive] = useState<StudioDemo | null>(null);
  const [search, setSearch] = useState('');
  const [failed, setFailed] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const current = useRef<HTMLButtonElement>(null);
  const open = !!active;
  const groups = useMemo(() => {
    const query = search.trim().toLowerCase();
    const result = new Map<string, StudioDemo[]>();
    for (const item of STUDIO_DEMOS) {
      if (query && !`${item.title} ${item.description} ${item.group}`.toLowerCase().includes(query)) continue;
      if (!result.has(item.group)) result.set(item.group, []);
      result.get(item.group)!.push(item);
    }
    return Array.from(result);
  }, [search]);
  const play = (demo: StudioDemo) => {
    if (active === demo && video.current) {
      video.current.currentTime = 0;
      void video.current.play().catch(() => {});
    }
    setFailed(false);
    setActive(demo);
  };
  useEffect(() => {
    const onPlay = (event: Event) => {
      const demo = STUDIO_DEMOS.find((item) => item.id === (event as CustomEvent).detail);
      if (!demo) return;
      setSearch('');
      setFailed(false);
      setActive(demo);
    };
    window.addEventListener(PLAY_EVENT, onPlay);
    return () => window.removeEventListener(PLAY_EVENT, onPlay);
  }, []);
  useEffect(() => {
    if (!open) return;
    dialog.current?.showModal();
    current.current?.scrollIntoView({ block: 'nearest' });
    const pause = () => { if (document.hidden) video.current?.pause(); };
    document.addEventListener('visibilitychange', pause);
    return () => document.removeEventListener('visibilitychange', pause);
  }, [open]);
  return (
    <>
      <span className="designStudio_demoTrigger">
        <button
          type="button" data-site-demos="" data-theme={theme} className="designGuide_compact"
          title={TITLE} aria-label={TITLE} aria-haspopup="dialog"
          onClick={() => { setSearch(''); play(STUDIO_DEMOS[0]); }}
        >
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.65" />
            <path d="M10 7.7v8.6l6.4-4.3Z" fill="currentColor" />
          </svg>
          <span>{TITLE}</span>
        </button>
      </span>
      <DemoHints />
      {active && createPortal(
        <dialog
          ref={dialog} className="designGuide_dialog" data-theme={theme} aria-label={TITLE} aria-modal="true"
          onClose={() => setActive(null)}
          onPointerDown={(event) => event.stopPropagation()}
          onKeyDown={(event) => event.stopPropagation()}
          onClick={(event) => {
            event.stopPropagation();
            if (event.target === event.currentTarget) event.currentTarget.close();
          }}
        >
          <div className="designGuide_content">
            <header className="designGuide_header">
              <strong>{TITLE} <small>{STUDIO_DEMOS.length}</small></strong>
              <button type="button" aria-label="关闭演示" onClick={() => dialog.current?.close()}>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
                  <path d="m4 4 8 8m0-8-8 8" />
                </svg>
              </button>
            </header>
            <div className="designGuide_layout">
              <section className="designGuide_player" aria-label={active.title}>
                <div className="designGuide_screen">
                  {failed ? (
                    <button type="button" onClick={() => setFailed(false)}>视频加载失败，点击重试</button>
                  ) : (
                    <video
                      key={active.id} ref={video} aria-label={active.title} aria-describedby={`${PLAY_EVENT}-instructions`}
                      src={`${mediaPath(active)}.mp4`} poster={`${mediaPath(active)}.webp`}
                      autoPlay muted controls playsInline preload="none" onError={() => setFailed(true)}
                    />
                  )}
                </div>
                <div className="designGuide_instructions" aria-live="polite">
                  <strong>{active.title}</strong>
                  <p id={`${PLAY_EVENT}-instructions`}>{active.description}</p>
                </div>
              </section>
              <nav className="designGuide_library" aria-label={TITLE}>
                <input
                  className="designGuide_search" type="search" placeholder="搜索页面或操作" aria-label="搜索页面或操作"
                  value={search} onChange={(event) => setSearch(event.target.value)}
                />
                <div key={search} className="designGuide_topics">
                  {!groups.length && <p role="status">没有匹配的操作，试试其他关键词。</p>}
                  {groups.map(([group, demos]) => (
                    <section key={group}>
                      <h3>{group}</h3>
                      {demos.map((demo) => (
                        <button
                          key={demo.id} ref={demo === active ? current : null} type="button"
                          aria-pressed={demo === active} onClick={() => play(demo)}
                        >
                          <span>{demo.title}</span>
                          <time dateTime={`PT${demo.seconds}S`}>0:{String(demo.seconds).padStart(2, '0')}</time>
                        </button>
                      ))}
                    </section>
                  ))}
                </div>
              </nav>
            </div>
          </div>
        </dialog>,
        document.body,
      )}
    </>
  );
}
