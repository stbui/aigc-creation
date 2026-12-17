import { useState } from 'react';
import { Eye, X } from 'lucide-react';
import { Input, Textarea } from '~/ui';
import { SchemaFieldControl } from './SchemaFieldControl';
import { exclusiveGroups } from './schema-logic';
import type { useSchemaToolState } from './schema-hooks';
import type { SchemaField, SchemaTool } from './schema-types';
import './exclusive-shoot.css';

type State = ReturnType<typeof useSchemaToolState>;
const shots = [
  ['front', '正面 · 自然垂手'], ['side', '正侧面 · 叉腰'], ['back', '背面 · 回望'], ['shirt', '小码衬衫 → 大码'],
].map(([id, alt]) => ({ id, alt, assetId: 'exclusive-' + id, url: 'https://img-oss.kkfapiao.com/pdftools/design/assets/exclusive-shoot/shot-' + id + '.webp' }));
const scenes = {
  室内: ['简约客厅','咖啡店','服装店','酒店大堂','白墙画廊','卧室窗边'],
  户外: ['城市街道','公园草地','海边','校园','商场外街','露台花园'],
};

export function ExclusiveShoot({ tool, state, openModel }: { tool: SchemaTool; state: State; openModel: () => void }) {
  const { values, setValue, images } = state;
  const [preview, setPreview] = useState<number | null>(null);
  const [custom, setCustom] = useState(false);
  const [body, pose, styling, background] = tool.sections;
  const [size, ...measurements] = body.fields;
  const [camera, gesture, combo, shot, action] = pose.fields;
  const [bg, solid, description, notes] = background.fields;
  const groups = exclusiveGroups(values);
  const model = images.u2?.[0];
  const sample = tool.uploads[1].samples[0];
  const summary = body.fields.filter(f => values[f.id]).map(f => {
    if (f === size) return values[f.id] + ' 码';
    if (f.kind === 'textarea') return values[f.id];
    return f.label + values[f.id] + (f.label === '体重' ? 'kg' : 'cm');
  });
  function upload(id: string, label: string) {
    const image = images[id]?.[0];
    return <div className="exclusive-file">
      <label className={id === 'u2' ? 'exclusive-local' : 'exclusive-reference'}>
        <input type="file" className="sr-only" aria-label={label} accept="image/jpeg,image/png,image/webp"
          onChange={event => {
            if (event.target.files?.length) state.addFiles(id, event.target.files);
            event.target.value = '';
          }} />
        {id !== 'u2' && image ? <img src={image.url} alt={label} /> : <>＋ {label}</>}
      </label>
      {id !== 'u2' && image && <button aria-label={'移除' + label} onClick={() => state.removeImage(id, image.id)}>×</button>}
      {state.errors['upload-' + id] && <p role="alert">{state.errors['upload-' + id]}</p>}
    </div>;
  }
  function choices(field: SchemaField, labels = field.options?.map(o => o.label) ?? []) {
    const current = values[field.id];
    return <div className="exclusive-choices" role="group" aria-label={field.label}>
      {labels.map(label => {
        const active = Array.isArray(current) ? current.includes(label) : current === label;
        return <button key={label} type="button" aria-pressed={active} onClick={() => {
          if (!field.multiple) return setValue(field.id, active && field === size ? '' : label);
          const list = Array.isArray(current) ? current : [];
          const hasCustom = field === gesture && String(values['exclusive-custom'] ?? '').trim();
          if (active && list.length === 1 && field.id !== 'exclusive-scenes' && !hasCustom) return;
          const next = active ? list.filter(item => item !== label) : [...list, label];
          setValue(field.id, field.options ? labels.filter(item => next.includes(item)) : next);
        }}>{label}</button>;
      })}
    </div>;
  }
  return <div className="exclusive-shoot-options">
    <section>
      <h3><i>* </i>选择专属模特</h3>
      {model ? <div className="exclusive-model"><img src={model.url} alt={model.name} /><span>{model.name}<br />整组商拍使用同一位模特</span><button onClick={openModel}>更换</button><button onClick={() => state.removeImage('u2', model.id)}>移除</button></div>
        : <button className="exclusive-model-entry" onClick={openModel}>＋ 选择专属模特<small>从「我的定制」选，或上传自己的模特图</small></button>}
      <div className="rt-actions">
        {upload('u2', '本地上传')}
        <button onClick={openModel}>从素材库导入</button>
        <button disabled title="即将开放">手机上传</button>
      </div>
      <div className="rt-samples"><span>推荐<br />示例</span>
        <button title={sample.name} aria-pressed={model?.url === sample.url} onClick={() => state.addSample('u2', sample)}><img src={sample.url} alt={sample.name} /></button>
        <button disabled title="即将开放">＋<br />设计专属</button>
      </div>
    </section>
    <section>
      <h3>体型数据 <small>选填</small> <button onClick={() => body.fields.forEach(f => setValue(f.id, ''))}>清空</button></h3>
      码数{choices(size, size.choices)}
      <div className="exclusive-body-grid">{measurements.map(f => f.kind === 'number' ?
        <label key={f.id}>{f.label}<Input inputMode="decimal" maxLength={5} value={String(values[f.id])}
          onChange={e => { if (/^\d*\.?\d*$/.test(e.target.value)) setValue(f.id, e.target.value); }} />{f.label === '体重' ? 'kg' : 'cm'}</label>
        : <Input key={f.id} aria-label={f.label} placeholder="体型补充：如 梨形身材，臀腿偏丰满，小腿不要变粗" maxLength={f.maxLength} value={String(values[f.id])} onChange={e => setValue(f.id,e.target.value)} />)}</div>
      <p className="schema-hint">{summary.length ? '已填写：' + summary.join('，') + '，按这些数据控制体型' : '未填写：按模特档案 / 定妆照的体型出图'}</p>
    </section>
    <section className="exclusive-pose"><h3><i>* </i>机位与手势 <button aria-label="机位与手势" title="勾选需要的机位和手势，按「全组合」或「一一配对」展开成多组，每款服装都会拍一遍">?</button></h3>
      <div className="exclusive-shots">
        {shots.map((item, index) => (
          <figure key={item.id}>
            <img src={item.url} alt={item.alt} loading="lazy" />
            <button type="button" title="查看大图" aria-label={'查看大图：' + item.alt} onClick={() => setPreview(index)}>
              <Eye size={12} aria-hidden="true" />
            </button>
            <figcaption>{item.alt}</figcaption>
          </figure>
        ))}
      </div>
      {preview !== null && (
        <dialog className="exclusive-shot-preview" aria-label="查看大图"
          ref={node => { if (node && !node.open) node.showModal(); }}
          onClose={() => setPreview(null)}
          onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close(); }}>
          <img src={shots[preview].url} alt={shots[preview].alt} />
          <button type="button" aria-label="关闭大图" onClick={event => event.currentTarget.closest('dialog')?.close()}>
            <X size={20} aria-hidden="true" />
          </button>
        </dialog>
      )}
      <div className="exclusive-pose-card">
      <div className="exclusive-row">机位{choices(camera)}</div>
      <div className="exclusive-row">手势<div>{choices(gesture)}
      <button aria-pressed={custom} onClick={() => setCustom(!custom)}>＋ 自定义</button>
      </div></div>
      {custom && <Textarea rows={3} aria-label="自定义手势" placeholder="一行一个：如 双手轻提裤腰两侧展示松紧" value={String(values['exclusive-custom'] ?? '')} onChange={e => {
        const selected = values[gesture.id];
        if (e.target.value.trim() || (Array.isArray(selected) && selected.length)) setValue('exclusive-custom',e.target.value);
      }} />}
      <h3>动作 <small>选填 · 图可不传</small></h3>
      <div className="exclusive-action">{upload(action.id + '-image','参考动作')}
      <Textarea aria-label="动作描述" maxLength={action.maxLength} placeholder="标明参考哪些部分，例如：只参考双腿交叉和身体前倾，手臂、脸和衣服不要参考。不上传图片时，这里写的动作也会执行。" value={String(values[action.id])} onChange={e => setValue(action.id,e.target.value)} />
      </div>
      <p className="schema-hint">用来对准复杂姿势。上传参考图，或只写要做什么动作</p>
      <div className="exclusive-row">组合{choices(combo)}</div>
      <div className="exclusive-row">景别{choices(shot)}</div>
      <strong>每款 {groups.length} 组</strong>
      <div className="exclusive-groups" aria-live="polite">
        {groups.slice(0,12).map((group,index) => <span key={index}>{group}</span>)}
        {groups.length > 12 && <span>…</span>}
      </div>
      </div>
    </section>
    <section><h3>造型元素 <small>选填</small></h3>{styling.fields.map(f => {
      const reference = values[f.id] === '参考图取';
      const key = f.id + (reference ? '-detail' : '-text');
      return <div key={f.id}>{f.label}{choices(f)}
        {reference && upload(f.id + '-image',f.label + '参考图')}
        {(reference || values[f.id] === '文字描述') && <Input maxLength={120} aria-label={f.label + '描述'} placeholder={reference ? '从图里取什么：如 图中的' + f.label : '描述' + f.label} value={String(values[key] ?? '')} onChange={e => setValue(key,e.target.value)} />}
      </div>;
    })}</section>
    <section><h3>背景</h3>{choices(bg)}
      {values[bg.id] === '纯色影棚' && choices(solid)}
      {values[bg.id] === '场景库' && <>{Object.entries(scenes).map(([label, options]) => <div key={label}>{label}{choices({id:'exclusive-scenes',label,kind:'pills',multiple:true},options)}</div>)}<p className="schema-hint">选多个场景时按出图顺序轮流使用</p></>}
      {values[bg.id] === '参考图匹配' && upload(bg.id + '-image','参考图')}
      {values[bg.id] === '文字描述' && <Textarea aria-label={description.label} maxLength={description.maxLength} value={String(values[description.id])} onChange={e => setValue(description.id,e.target.value)} />}
    </section>
    <section><h3>补充要求 <small>选填，对每一张生效</small></h3>
      <SchemaFieldControl tool={tool} field={notes} values={values} value={values[notes.id]} hasImages={!!images.u1?.length} hideLabel onChange={value => setValue(notes.id,value)} />
    </section>
  </div>;
}
