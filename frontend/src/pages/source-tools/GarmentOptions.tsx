import { useEffect, useRef, useState } from 'react';
import { useAuth } from '~/context/AuthContext';
import { useProject } from '~/hooks/useProject';
import { assetsApi, promptToolsApi } from '~/lib/api';
import { promptToolErrorMessage } from '~/lib/promptToolMessages';
import { GarmentSettings } from './GarmentSettings';
import { SchemaFieldControl } from './SchemaFieldControl';
import type { useSchemaToolState } from './schema-hooks';
import type { SchemaTool } from './schema-types';
import './garment-set.css';

type Props = { tool: SchemaTool; state: ReturnType<typeof useSchemaToolState> };

function SellingPoints({ tool, state }: Props) {
  const field = tool.sections[1].fields[0];
  const first = state.images.u1?.[0];
  const { token, openLogin } = useAuth();
  const { ensureProject } = useProject();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const assetId = useRef<string | undefined>(undefined);
  const active = useRef(true);
  const value = String(state.values[field.id]);
  const latest = useRef(value);
  useEffect(() => { latest.current = value; }, [value]);
  useEffect(() => {
    active.current = true;
    return () => { active.current = false; };
  }, []);
  async function write() {
    if (!first || busy) return;
    if (!token) return openLogin();
    setBusy(true);
    setError('');
    try {
      if (!assetId.current) {
        const response = await fetch(first.url);
        if (!response.ok) throw new Error();
        const blob = await response.blob();
        const file = new File([blob], first.sample ? first.name + '.png' : first.name, { type: blob.type });
        if (!active.current) return;
        const project = await ensureProject();
        if (!active.current) return;
        assetId.current = (await assetsApi.upload(file, project)).id;
      }
      if (!active.current) return;
      const result = await promptToolsApi.imageToPrompt(assetId.current,
        '根据服饰图整理商品名称、核心卖点、适用人群、期望场景和具体参数。仅描述图片可确认的信息。');
      if (!active.current) return;
      const text = result.text?.trim();
      if (!text) setError('没有生成可用的商品信息，请重试');
      else if (!latest.current.trim() || window.confirm('用生成的商品信息替换当前内容？')) {
        state.setValue(field.id, text.slice(0, field.maxLength));
      }
    } catch (cause) {
      if (active.current) setError(promptToolErrorMessage(cause, 'image'));
    } finally {
      if (active.current) setBusy(false);
    }
  }
  return <section>
    <h3>{field.label}（非必填）</h3>
    <SchemaFieldControl tool={tool} field={field} hideLabel values={state.values} value={value}
      hasImages={!!first} onChange={next => state.setValue(field.id, next)} />
    <button className="garment-write" disabled={!first || busy} onClick={write}
      title={first ? '一键帮写商品信息' : '一键帮写商品信息，请先上传商品图'}>{busy ? '帮写中…' : 'AI 帮写'}</button>
    {error && <p role="alert">{error}</p>}
  </section>;
}

export function GarmentOptions({ tool, state }: Props) {
  const [angles, , settings, orientation, notes] = tool.sections;
  const angle = angles.fields[0];
  const style = orientation.fields[0];
  const note = notes.fields[0];
  const { values, setValue } = state;
  const selected = values[angle.id];
  const choices = Array.isArray(selected) ? selected : [];
  function toggle(label: string) {
    const next = choices.includes(label) ? choices.filter(item => item !== label) : [...choices, label];
    setValue(angle.id, label === '智能选择' ? [] : next);
  }
  return <>
    <section className="rt-camera">
      <h3>拍摄角度 (选填)</h3>
      <div>{angle.options?.map(option => (
        <button key={option.label} aria-label={option.label} onClick={() => toggle(option.label)}
          aria-pressed={option.label === '智能选择' ? !choices.length : choices.includes(option.label)}>
          {option.label}
          {option.image && <span role="tooltip"><img src={option.image} alt="" loading="lazy" />
            <b>{option.label}</b> {option.desc}</span>}
        </button>
      ))}</div>
      <p className="schema-hint">{angles.hint}</p>
    </section>
    <SellingPoints key={state.images.u1?.[0]?.id} tool={tool} state={state} />
    <GarmentSettings section={settings} values={values} save={setValue} />
    <section>
      <h3>{style.label}</h3>
      <div className="tryon-tabs">{style.options?.map(item => (
        <button key={item.label} aria-pressed={values[style.id] === item.label}
          onClick={() => setValue(style.id, item.label)}>{item.label}</button>
      ))}</div>
      <p className="schema-hint" aria-live="polite">{style.options?.find(item => item.label === values[style.id])?.desc}</p>
    </section>
    <section>
      <h3>{note.label}（非必填）</h3>
      <SchemaFieldControl tool={tool} field={note} hideLabel values={values} value={values[note.id]}
        hasImages={!!state.images.u1?.length} onChange={next => setValue(note.id, next)} />
    </section>
  </>;
}
