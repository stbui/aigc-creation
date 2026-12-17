import { useRef } from 'react';
import { FACE_LIBRARY } from './schema-libraries';
import { SchemaFieldControl } from './SchemaFieldControl';
import type { useSchemaToolState } from './schema-hooks';
import type { SchemaImage, SchemaTool } from './schema-types';
import './face-swap.css';

type State = ReturnType<typeof useSchemaToolState>;
type Face = Pick<SchemaImage, 'name' | 'url'>;
const featured = FACE_LIBRARY.slice(0, 3);

function FaceCards({ state, catalog = false }: { state: State; catalog?: boolean }) {
  const selected = state.images.u2 ?? [];
  const input = useRef<HTMLInputElement>(null);
  const extra = selected.filter(item => !featured.some(face => face.url === item.url));
  const cards: Face[] = catalog ? FACE_LIBRARY : [...extra, ...featured];
  return (
    <div className="face-grid">
      {!catalog && (
        <>
          <input hidden ref={input} type="file" accept="image/*" onChange={event => {
            const file = event.target.files?.[0];
            if (file) state.addFiles('u2', [file]);
            event.target.value = '';
          }} />
          <button className="face-local" onClick={() => input.current?.click()}>
            <span aria-hidden="true">＋</span>本地上传
          </button>
        </>
      )}
      {cards.map(item => {
        const active = selected.find(face => face.url === item.url);
        const name = active && !active.sample ? '本地上传' : item.name;
        return (
          <button key={item.url} title={name} aria-pressed={!!active} onClick={() => {
            if (active) state.removeImage('u2', active.id);
            else state.addSample('u2', item);
          }}>
            <img src={item.url} alt="" loading="lazy" />
            {active && <b aria-hidden="true">✓</b>}
            {name}
          </button>
        );
      })}
    </div>
  );
}

export function FaceCatalog({ state, close }: { state: State; close: () => void }) {
  return (
    <section className="stlib face-catalog" aria-label="目标人脸">
      <header><h3>目标人脸</h3><button aria-label="关闭" onClick={close}>×</button></header>
      <div className="stlib-body"><FaceCards state={state} catalog /></div>
    </section>
  );
}

export function FaceOptions({ tool, state, open }: { tool: SchemaTool; state: State; open: () => void }) {
  const plan = tool.sections[0].fields[0];
  const brief = tool.sections[1].fields[0];
  const current = state.values[plan.id];
  const custom = current === '自定义描述';
  const editor = (
    <SchemaFieldControl tool={tool} field={custom ? {
      ...brief, label: '自定义描述', required: true,
      placeholder: '例：换成目标脸的眼型和鼻梁，保留原图圆脸和酒窝；妆容改成清透裸妆……',
    } : { ...brief, label: '额外描述（非必填）', hint: '补充换脸时要保留或调整的细节，例如保留眼镜、不要磨皮、脖子肤色和脸接上。' }}
      values={state.values} value={state.values[brief.id]} hasImages={!!state.images.u1?.length}
      onChange={value => state.setValue(brief.id, value)} />
  );
  return (
    <>
      <section>
        <h3 className="face-heading"><i>*</i>目标人脸<small>{tool.uploads[1].description}</small>
          <button disabled title="即将开放">手机上传</button>
          <button aria-label="更多目标人脸" onClick={open}>更多 ›</button>
        </h3>
        <FaceCards state={state} />
        {state.errors['upload-u2'] && <p role="alert">{state.errors['upload-u2']}</p>}
      </section>
      <section className="face-plan">
        <h3><i>* </i>换脸方案 <button aria-label="换脸方案说明" title="决定替换脸的范围。身体、衣服、姿势、构图和背景始终保持原图。">?</button></h3>
        <div className="face-chips">
          {plan.options?.map(option => (
            <button key={option.label} aria-pressed={current === option.label}
              onClick={() => state.setValue(plan.id, option.label)}>{option.label}</button>
          ))}
        </div>
        <p aria-live="polite">{plan.options?.find(option => option.label === current)?.desc}</p>
        {custom && editor}
        <p>只按所选方案换脸。身体、衣服、姿势、构图和背景保持原图。</p>
      </section>
      {!custom && editor}
    </>
  );
}
