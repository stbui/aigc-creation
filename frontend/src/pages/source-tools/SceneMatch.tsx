import { useEffect, useRef, useState } from 'react';
import { useAuth } from '~/context/AuthContext';
import { useProject } from '~/hooks/useProject';
import { assetsApi, promptToolsApi } from '~/lib/api';
import { promptToolErrorMessage } from '~/lib/promptToolMessages';
import { SchemaFieldControl } from './SchemaFieldControl';
import { sceneCategories, scenePhrases } from './scene-match-data';
import type { useSchemaToolState } from './schema-hooks';
import type { SchemaTool } from './schema-types';
import './scene-match.css';

type State = ReturnType<typeof useSchemaToolState>;
const brief = 'scenematch-f1';

export function SceneWords({ state, owner, close }: { state: State; owner: string; close: () => void }) {
  const key = 'huojue:scene-words:' + owner;
  const [mine, setMine] = useState(false);
  const [error, setError] = useState(false);
  const [saved, setSaved] = useState<string[]>(() => {
    try {
      const list = JSON.parse(localStorage.getItem(key) ?? '[]');
      return Array.isArray(list) ? list.filter(item => typeof item === 'string').slice(0, 30) : [];
    } catch { return []; }
  });
  const current = String(state.values[brief]).trim();
  function pick(text: string) {
    const previous = current.replace(/[，,]$/, '');
    state.setValue(brief, (previous ? previous + '，' + text : text).slice(0, 2000));
  }
  function save(list: string[]) {
    try {
      localStorage.setItem(key, JSON.stringify(list));
      setSaved(list);
      setError(false);
    } catch { setError(true); }
  }
  return <section className="stlib match-words" aria-label="词库">
    <header>
      <button aria-pressed={!mine} onClick={() => setMine(false)}>公共提示词</button>
      <button aria-pressed={mine} onClick={() => setMine(true)}>我的提示词</button>
      <button aria-label="关闭" onClick={close}>×</button>
    </header>
    <div className="stlib-body">
      {mine ? <>
        <button disabled={!current || saved.includes(current)} onClick={() => save([current, ...saved].slice(0, 30))}>+ 把当前补充要求存为我的提示词</button>
        {error && <p role="alert">保存失败，请检查浏览器存储权限</p>}
        {!saved.length && <p>还没有保存的提示词</p>}
        <div className="match-chips">{saved.map(text => <span key={text}>
          <button title={text} onClick={() => pick(text)}>{text.length > 24 ? text.slice(0, 24) + '…' : text}</button>
          <button aria-label="删除" onClick={() => save(saved.filter(item => item !== text))}>×</button>
        </span>)}</div>
      </> : scenePhrases.map(group => <section key={group.name}>
        <h3>{group.name}</h3>
        <div className="match-chips">{group.items.map(item => <button key={item} onClick={() => pick(item)}>{item}</button>)}</div>
      </section>)}
    </div>
  </section>;
}

function SuggestScene({ state, locations }: { state: State; locations: string[] }) {
  const { token, openLogin } = useAuth();
  const { ensureProject } = useProject();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const first = state.images.u1?.[0];
  const asset = useRef('');
  const latest = useRef('');
  const active = useRef(false);
  useEffect(() => { latest.current = String(state.values[brief]); }, [state.values]);
  useEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);
  async function suggest() {
    if (!first || busy) return;
    if (!token) return openLogin();
    setError('');
    setBusy(true);
    try {
      if (!asset.current) {
        const response = await fetch(first.url);
        if (!response.ok) throw new Error();
        const blob = await response.blob();
        const file = new File([blob], first.sample ? first.name + '.webp' : first.name, { type: blob.type });
        if (!active.current) return;
        const project = await ensureProject();
        if (!active.current) return;
        asset.current = (await assetsApi.upload(file, project)).id;
      }
      if (!active.current) return;
      const direction = locations.length ? '限定点位：' + locations.join('、') : '根据服装品类和风格挑选一个衬托卖点的地点';
      const extra = '只输出一段中文服饰商拍配景建议，描述地点、光线、构图。同人同衣，场景不抢主体。' + direction + '。已有要求：' + latest.current;
      const { text } = await promptToolsApi.imageToPrompt(asset.current, extra.slice(0, 200));
      if (!active.current) return;
      if (!text?.trim()) setError('未获得配景建议，请重试');
      else state.setValue(brief, [latest.current.trim(), text.trim()].filter(Boolean).join('\n').slice(0, 2000));
    } catch (cause) {
      if (active.current) setError(promptToolErrorMessage(cause, 'image'));
    } finally {
      if (active.current) setBusy(false);
    }
  }
  return <><button disabled={!first || busy} title={!first ? '请先上传款式图' : undefined} onClick={suggest}>
    {busy ? '识图选景中…' : '✦ AI 识图选景'}
  </button>{error && <small role="alert">{error}</small>}</>;
}

export function SceneMatch({ tool, state, open, toggle }: {
  tool: SchemaTool; state: State; open: boolean; toggle: () => void;
}) {
  const { values, setValue } = state;
  const [mode, category, spots] = tool.sections[0].fields;
  const note = tool.sections[1].fields[0];
  const lock = tool.sections[3].fields[0];
  const manual = values[mode.id] === '自行选择';
  const selected = values[spots.id];
  const ids = Array.isArray(selected) ? selected : [];
  const current = sceneCategories.find(item => item.label === values[category.id]) ?? sceneCategories[0];
  const locations = manual ? sceneCategories.flatMap(group => group.spots.filter(item => ids.includes(item.id))
    .map(item => group.label + '/' + item.label)) : [];
  return <>
    <section>
      <h3>{mode.label}</h3>
      <div className="tryon-tabs">{mode.options?.map(({ label }) => <button key={label} aria-pressed={values[mode.id] === label}
        onClick={() => {
          if (!manual) setValue(category.id, sceneCategories[0].label);
          setValue(mode.id, label);
        }}>{label}</button>)}</div>
      {!manual && <p className="schema-hint">上传款式图后直接生成。AI 识别服装品类与风格，从场景库里挑最能衬托卖点的地点。</p>}
    </section>
    {manual && <>
      <section>
        <h3>场景大类</h3>
        <div className="match-chips match-categories">{sceneCategories.map(group => {
          const count = group.spots.filter(item => ids.includes(item.id)).length;
          return <button key={group.label} aria-pressed={group === current} onClick={() => setValue(category.id, group.label)}>
            {group.label}{count > 0 && <b>{count}</b>}
          </button>;
        })}</div>
        <p className="schema-hint">适配服装：{current.garments.join('、')}</p>
      </section>
      <section>
        <h3 className="match-head">细分点位{ids.length > 0 && <><small>已选点位 {ids.length}</small>
          <button onClick={() => setValue(spots.id, [])}>清空</button></>}</h3>
        <div className="match-chips">{current.spots.map(item => {
          const picked = ids.includes(item.id);
          return <button key={item.id} aria-pressed={picked} onClick={() => setValue(spots.id,
            picked ? ids.filter(id => id !== item.id) : [...ids, item.id])}>{picked && '✓ '}{item.label}</button>;
        })}</div>
        <p className="schema-hint">{current.hint}</p>
      </section>
    </>}
    <section>
      <div className="swap-toggle"><strong>{lock.label}</strong>
        <button aria-label={lock.label} aria-pressed={!!values[lock.id]} onClick={() => setValue(lock.id, !values[lock.id])} />
      </div>
      <p className="schema-hint">{lock.desc}</p>
    </section>
    <section className="match-note">
      <h3 className="match-head">补充要求（非必填）
        <SuggestScene key={[state.images.u1?.[0]?.id, manual, ...ids].join(':')} state={state} locations={locations} />
        <button aria-pressed={open} onClick={toggle}>词库</button>
      </h3>
      <SchemaFieldControl tool={tool} field={note} hideLabel values={values} value={values[brief]}
        hasImages={!!state.images.u1?.length} onChange={value => setValue(brief, value)} />
      <p className="schema-hint">同一人、同一件衣，只换拍摄场景。背景点缀陪衬，画面主体必须是服装。</p>
    </section>
  </>;
}
