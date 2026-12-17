import { useState } from 'react';
import { Eye } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '~/ui';
import type { useSchemaToolState } from './schema-hooks';
import type { SchemaOption, SchemaTool } from './schema-types';
import './camera-lens.css';

export function CameraLens({ tool, state }: { tool: SchemaTool; state: ReturnType<typeof useSchemaToolState> }) {
  const [preview, show] = useState<SchemaOption>();
  const { values, setValue } = state;
  return <>
    {tool.sections.map(({ id, title, fields: [field, lock] }) => <section key={id} className="lens-config">
      <h3>{title} <small>{field.label.slice(title.length)}</small><small>{field.hint}</small></h3>
      <div role="listbox" aria-label={title}>
        {field.options?.map(option => {
          const active = values[field.id] === option.label;
          return <div key={option.label} role="option" aria-selected={active}>
            <button onClick={() => setValue(field.id, active && field.allowDeselect ? '' : option.label)}>{option.label}</button>
            <button title="查看示例" aria-label={'查看示例：' + option.label} onClick={() => show(option)}><Eye size={13} /></button>
          </div>;
        })}
      </div>
      {lock && <label><input type="checkbox" checked={!!values[lock.id]} onChange={event => setValue(lock.id, event.target.checked)} />
        <span><b>{lock.label}</b><small>{lock.desc}</small></span></label>}
    </section>)}
    <Dialog open={!!preview} onOpenChange={open => !open && show(undefined)}>
      <DialogContent><DialogTitle>{preview?.label}</DialogTitle>
        {preview && <img className="schema-preview-image" src={preview.image} alt={preview.label} />}
      </DialogContent>
    </Dialog>
  </>;
}
