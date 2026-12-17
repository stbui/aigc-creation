import { useState } from 'react';
import { ChevronRight, Search, X } from 'lucide-react';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '~/ui';
import { COLOR_GROUPS } from './schema-colors';
import type { useSchemaToolState } from './schema-hooks';
import type { SchemaField } from './schema-types';
import './garment-recolor.css';

const palette = new Map(COLOR_GROUPS.flatMap(group => group.colors.map(color => [color.name, color.hex] as const)));
const customPrefix = '自定义 ';

type Picker = {
  names: string[];
  limit: number;
  toggle: (name: string) => void;
};

export function recolorSelection(state: ReturnType<typeof useSchemaToolState>, field: SchemaField): Picker {
  const value = state.values[field.id];
  const names = Array.isArray(value) ? value : [];
  const limit = field.maxSelect ?? 6;
  function toggle(name: string) {
    if (names.includes(name)) state.setValue(field.id, names.filter(item => item !== name));
    else if (names.length < limit) state.setValue(field.id, [...names, name]);
  }
  return { names, limit, toggle };
}

function Chips({ picker }: { picker: Picker }) {
  return <div className="recolor-chips">
    {picker.names.map(name => <span key={name}>
      <span className="recolor-dot" style={{ backgroundColor: palette.get(name) ?? name.slice(customPrefix.length) }} />
      {name}
      <button aria-label={'移除' + name} onClick={() => picker.toggle(name)}>×</button>
    </span>)}
  </div>;
}

export function RecolorEntry({ picker, open }: { picker: Picker; open: () => void }) {
  return <section>
    <h3>颜色</h3>
    <div className="recolor-entry">
      <button aria-label="替换颜色" onClick={open}>
        {!picker.names.length && '替换颜色'}<ChevronRight size={14} />
      </button>
      {!!picker.names.length && <Chips picker={picker} />}
    </div>
  </section>;
}

export function RecolorPanel({ picker, close }: { picker: Picker; close: () => void }) {
  const [group, setGroup] = useState('全部');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState(false);
  const [hex, setHex] = useState(() => getComputedStyle(document.documentElement)
    .getPropertyValue('--recolor-picker-default').trim());
  const { names, limit, toggle } = picker;
  const full = names.length >= limit;
  const customName = customPrefix + hex.toUpperCase();
  const groups = COLOR_GROUPS.filter(item => group === '全部' || item.name === group)
    .map(item => ({ ...item, colors: item.colors.filter(color => color.name.includes(search.trim())) }))
    .filter(item => item.colors.length);

  function swatch(name: string, color: string) {
    const selected = names.includes(name);
    return <button key={name} className="recolor-swatch" title={name} aria-pressed={selected}
      disabled={!selected && full} onClick={() => toggle(name)}>
      <span style={{ backgroundColor: color }}>{selected && <b aria-hidden="true">✓</b>}</span>
      {name.startsWith(customPrefix) ? color : name}
    </button>;
  }

  return <section className="stlib recolor-panel" aria-label="替换颜色">
    <header><h3>替换颜色</h3><button aria-label="关闭" onClick={close}><X size={20} /></button></header>
    <div className="recolor-filter">
      <Select value={group} onValueChange={setGroup}>
        <SelectTrigger aria-label="色系"><SelectValue /></SelectTrigger>
        <SelectContent className="max-h-[300px]"><SelectGroup>
          {['全部', ...COLOR_GROUPS.map(item => item.name)].map(name => (
            <SelectItem key={name} value={name}>{name}</SelectItem>
          ))}
        </SelectGroup></SelectContent>
      </Select>
      <label><Search size={14} /><input aria-label="颜色名称" placeholder="颜色名称" value={search}
        onChange={event => setSearch(event.target.value)} /></label>
    </div>
    <div className="recolor-body">
      {group === '全部' && !search.trim() && <section>
        <h4>自定义</h4>
        <div className="recolor-grid">
          <div className="recolor-custom">
            <button className="recolor-swatch" aria-expanded={editing} onClick={() => setEditing(!editing)}>
              <span />自定义
            </button>
            {editing && <div className="recolor-pop">
              <input type="color" aria-label="选择颜色" value={hex} onChange={event => setHex(event.target.value)} />
              {hex.toUpperCase()}
              <button disabled={!hex || full || names.includes(customName)} onClick={() => {
                toggle(customName);
                setEditing(false);
              }}>添加</button>
            </div>}
          </div>
          {names.filter(name => name.startsWith(customPrefix)).map(name => swatch(name, name.slice(customPrefix.length)))}
        </div>
      </section>}
      {groups.map(item => <section key={item.name}>
        <h4>{item.name}</h4>
        <div className="recolor-grid">{item.colors.map(color => swatch(color.name, color.hex))}</div>
      </section>)}
      {!groups.length && <p>没有匹配的颜色</p>}
    </div>
    <div className="recolor-bottom">
      <span>已选 {names.length}/{limit}</span>
      <Chips picker={picker} />
      <button onClick={close}>确定</button>
    </div>
  </section>;
}
