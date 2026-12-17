import { useState } from 'react';
import { Check, Maximize, Sparkles, Trash2, X } from 'lucide-react';
import { useAuth } from '~/context/AuthContext';
import {
  Dialog, DialogContent, DialogTitle, SegmentedControl, Textarea,
  Tooltip, TooltipContent, TooltipProvider, TooltipTrigger,
} from '~/ui';
import { GarmentSettings } from './GarmentSettings';
import { lookbookAsset } from './lookbook-assets';
import type { useSchemaToolState } from './schema-hooks';
import type { SchemaField, SchemaTool, SchemaUpload } from './schema-types';

type ToolState = ReturnType<typeof useSchemaToolState>;

export function LookbookSamples({ slot, state }: { slot: SchemaUpload; state: ToolState }) {
  const images = state.images[slot.id] ?? [];
  const size = slot.id === 'u1' ? 3 : 1;
  const groups = Array.from({ length: Math.ceil(slot.samples.length / size) }, (_, i) =>
    slot.samples.slice(i * size, (i + 1) * size));
  return (
    <div className="lookbook-samples">
      {groups.map(group => {
        const selected = images.filter(image => group.some(sample => sample.url === image.url));
        const complete = selected.length === group.length;
        const first = group[0];
        return (
          <button
            type="button" key={first.name} aria-label={first.name} aria-pressed={complete}
            title={size === 1 ? first.url : `${first.name}（点击添加 ${size} 张示例图）`}
            disabled={!complete && images.length >= slot.max}
            onClick={() => {
              if (complete) selected.forEach(image => state.removeImage(slot.id, image.id));
              else group.forEach(sample => state.addSample(slot.id, sample));
            }}
          >
            {group.map(sample => <img key={sample.name} src={sample.url} alt="" />)}
            <span>{first.name}</span>
          </button>
        );
      })}
    </div>
  );
}

export function LookbookSuggestions() {
  return <>
    <p>01　建议上传满足以下要求的图片</p>
    <div className="lookbook-examples">
      {['建议上传清晰、不模糊的商品图', '建议上传能展示商品全貌的图片，避免局部拍摄图',
        '建议上传材质、外观简单的商品图', '避免上传带有细小文字、图案的商品图'].map((text, index) => (
        <figure key={text}>
          <div><img src={lookbookAsset(`good-${index + 1}`)} alt="推荐" /><Check size={20} /></div>
          <div><img src={lookbookAsset(`bad-${index + 1}`)} alt="不推荐" /><X size={20} /></div>
          <figcaption>{text}</figcaption>
        </figure>
      ))}
    </div>
  </>;
}

function LookbookText({ field, state, selling = false }: {
  field: SchemaField; state: ToolState; selling?: boolean;
}) {
  const { token, openLogin } = useAuth();
  const [zoom, setZoom] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const hasGarment = !!state.images.u1?.length;
  const value = String(state.values[field.id] ?? '');
  const clear = () => state.setValue(field.id, '');
  const editor = (
    <Textarea aria-label={field.label} value={value} maxLength={field.maxLength}
      placeholder={field.placeholder} onChange={event => state.setValue(field.id, event.target.value)} />
  );
  return (
    <section className={selling ? 'lookbook-selling' : 'lookbook-note'}>
      <h3>
        <span>{field.label}</span><small>（非必填）</small>
        {selling && <TooltipProvider><Tooltip>
          <TooltipTrigger asChild><button aria-label={`${field.label}说明`}>?</button></TooltipTrigger>
          <TooltipContent className="whitespace-pre-line">{field.placeholder?.split('（也可')[0]}</TooltipContent>
        </Tooltip></TooltipProvider>}
      </h3>
      <div className="lookbook-editor">
        {editor}
        <div>
          {selling && <button disabled={!hasGarment} className="lookbook-write"
            title={hasGarment ? '一键帮写商品信息' : '请先上传商品图'}
            onClick={() => token ? setUnavailable(true) : openLogin()}>
            <Sparkles size={14} />AI 帮写
          </button>}
          <button title="放大编辑" onClick={() => setZoom(true)}><Maximize size={14} />放大编辑</button>
          <span>{value.length}/{field.maxLength}</span>
          <button title="清空" aria-label={`清空${field.label}`} disabled={!value} onClick={clear}><Trash2 size={14} /></button>
        </div>
      </div>
      {unavailable && hasGarment && <p role="status">暂未接入 AI 帮写，请手动填写商品卖点。</p>}
      <Dialog open={zoom} onOpenChange={setZoom}>
        <DialogContent className="lookbook-zoom">
          <DialogTitle>{field.label}</DialogTitle>
          {editor}
          <div><span>{value.length} / {field.maxLength}</span>
            <button disabled={!value} onClick={clear}>清空</button>
            <button onClick={() => setZoom(false)}>完成</button>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}

function LookbookChoice({ field, state }: { field: SchemaField; state: ToolState }) {
  const value = String(state.values[field.id]);
  const hint = field.options?.find(item => item.label === value)?.desc;
  return (
    <section>
      <h3>{field.label}</h3>
      <SegmentedControl ariaLabel={field.label} value={value} className="lookbook-choice"
        options={field.options?.map(({ label }) => ({ value: label, label })) ?? []}
        onChange={next => state.setValue(field.id, next)} />
      {hint && <p className="schema-hint" aria-live="polite">{hint}</p>}
    </section>
  );
}

export function LookbookOptions({ tool, state }: { tool: SchemaTool; state: ToolState }) {
  const [copy, selling, settings, orientation, note] = tool.sections;
  return <>
    <LookbookChoice field={copy.fields[0]} state={state} />
    <LookbookText field={selling.fields[0]} state={state} selling />
    <GarmentSettings section={settings} values={state.values} save={state.setValue} />
    <LookbookChoice field={orientation.fields[0]} state={state} />
    <LookbookText field={note.fields[0]} state={state} />
  </>;
}
