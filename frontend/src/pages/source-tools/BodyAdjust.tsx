import { SchemaFieldControl } from './SchemaFieldControl';
import type { useSchemaToolState } from './schema-hooks';
import type { SchemaTool } from './schema-types';
import './body-adjust.css';

export function BodyAdjust({ tool, state }: { tool: SchemaTool; state: ReturnType<typeof useSchemaToolState> }) {
  const { values, setValue } = state;
  return <>
    {tool.sections.map(section => {
      const field = section.fields[0];
      const value = values[field.id];
      const selected = Array.isArray(value) ? value : [];
      const cards = field.kind === 'cards';
      return <section className="body-adjust-group" key={field.id}>
        <h3>
          {field.required && <i>* </i>}{field.label}
          {!field.required && <small>（非必填）</small>}
          <button aria-label={field.label + '说明'} title={field.hint}>?</button>
          {cards && selected.length > 0 && <span>已选 {selected.length} 档</span>}
        </h3>
        {field.kind === 'textarea' ? (
          <SchemaFieldControl field={{ ...field, hint: undefined }} tool={tool} hideLabel values={values} value={value}
            hasImages={!!state.images.u1?.length} onChange={next => setValue(field.id, next)} />
        ) : (
          <div className={cards ? 'body-adjust-cards' : 'body-adjust-chips'} role="group" aria-label={field.label}>
            {field.options?.map(({ label, image, desc }) => {
              const active = selected.includes(label);
              return <button key={label} aria-pressed={active} onClick={() => setValue(field.id,
                active ? selected.filter(item => item !== label) : [...selected, label])}>
                {cards ? <>
                  <img src={image} alt="" loading="lazy" />
                  <span><b>{label}</b><small>{desc}</small></span>
                </> : label}
              </button>;
            })}
          </div>
        )}
        {field.id === 'bodyadjust-f2' && <p>脸与身份、服装款式颜色、姿势构图、背景均保持原样，只调整身材。</p>}
      </section>;
    })}
  </>;
}
