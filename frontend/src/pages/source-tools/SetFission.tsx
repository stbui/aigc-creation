import { Eye } from 'lucide-react';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '~/ui';
import { sceneCategories } from './scene-match-data';
import type { useSchemaToolState } from './schema-hooks';
import type { SchemaField, SchemaTool } from './schema-types';
import './set-fission.css';

type State = ReturnType<typeof useSchemaToolState>;

function list(value: unknown): string[] {
  return Array.isArray(value) ? value : [];
}

function Choices({ state, field, layout = false, selection = field.id }: {
  state: State; field: SchemaField; layout?: boolean; selection?: string;
}) {
  const value = state.values[selection];
  const selected = field.multiple ? list(value) : [value];
  const smart = field.id === 'setfission-f5';
  function choose(label: string) {
    if (!field.multiple) return state.setValue(field.id, label);
    const previous = list(value);
    const items = smart ? previous.filter(item => item !== '智能美学') : previous;
    const next = items.includes(label) ? items.filter(item => item !== label) : [...items, label];
    state.setValue(selection, smart && (!next.length || label === '智能美学') ? ['智能美学'] : next);
  }
  const preview = !layout && field.options?.some(option => option.image);
  return <div className="rt-camera fission-options" data-preview={preview} data-layout={layout}>
    <div role="group" aria-label={field.label}>
      {field.options?.map(({ label, image }) => (
        <button key={label} aria-label={label} aria-pressed={selected.includes(label)} onClick={() => choose(label)}>
          {layout && <img src={image} alt="" loading="lazy" />}
          {label}
          {preview && image && <><Eye size={12} /><span role="tooltip">
            <img src={image} alt="" loading="lazy" />{label}
          </span></>}
        </button>
      ))}
    </div>
  </div>;
}

function FissionScene({ state, field }: { state: State; field: SchemaField }) {
  const mode = state.values[field.id];
  const spot = state.values['setfission-spot'];
  const category = sceneCategories.find(group => group.spots.some(item => item.id === spot)) ?? sceneCategories[0];
  return <section className="fission-scene">
    <h3>{field.label}</h3>
    <Choices field={field} state={state} />
    {mode === 'AI识图适配' && <p className="schema-hint">AI 会识别服装品类，为每张图挑选最合适的拍摄场景</p>}
    {mode === '自行选择' && <>
      <div className="fission-row">场景大类
        <Select value={category.label} onValueChange={label => {
          const first = sceneCategories.find(group => group.label === label)?.spots[0];
          if (first) state.setValue('setfission-spot', first.id);
        }}>
          <SelectTrigger aria-label="场景大类"><SelectValue /></SelectTrigger>
          <SelectContent className="max-h-[300px]"><SelectGroup>
            {sceneCategories.map(group => <SelectItem key={group.label} value={group.label}>{group.label}</SelectItem>)}
          </SelectGroup></SelectContent>
        </Select>
      </div>
      <p className="schema-hint">适配：{category.garments.join(' / ')}。{category.hint}</p>
      <h4>细分点位</h4>
      <div className="fission-spots">{category.spots.map(item => (
        <button key={item.id} aria-pressed={spot === item.id} onClick={() => state.setValue('setfission-spot', item.id)}>{item.label}</button>
      ))}</div>
      {!spot && <p className="schema-hint">未选点位时，将按所选大类由 AI 随机挑选</p>}
    </>}
  </section>;
}

export function SetFission({ tool, state }: { tool: SchemaTool; state: State }) {
  const [directions, poses, styles, scene, layout, keep] = tool.sections;
  const direction = directions.fields[0];
  // All four pose groups share one ordered selection across group boundaries.
  const poseKey = 'setfission-poses';
  const count = list(state.values[poseKey]).length;
  return <>
    <section>
      <h3 className="fission-row"><span><i>* </i>{directions.title}</span>
        <small>{list(state.values[direction.id]).length}/{direction.options?.length}</small>
      </h3>
      <Choices field={direction} state={state} />
      <p className="schema-hint">{directions.hint}</p>
    </section>
    <section className="fission-poses">
      <h3 className="fission-row">指定姿势 (选填)
        {count > 0 && <small>已选 {count}　<button onClick={() => state.setValue(poseKey, [])}>清空</button></small>}
      </h3>
      {poses.fields.map(field => <div key={field.id}>
        <h4>{field.label}</h4><Choices field={field} state={state} selection={poseKey} />
      </div>)}
      <p className="schema-hint">{poses.hint}</p>
    </section>
    <section>
      <h3>{styles.title}</h3>
      <Choices field={styles.fields[0]} state={state} />
      <p className="schema-hint">{styles.hint}</p>
    </section>
    <FissionScene field={scene.fields[0]} state={state} />
    <section>
      <h3>{layout.title}</h3><Choices field={layout.fields[0]} state={state} layout />
    </section>
    <section>
      <h3>{keep.title}</h3><Choices field={keep.fields[0]} state={state} />
      <div className="fission-checks">{keep.fields.slice(1).map(field => <label key={field.id}>
        <input type="checkbox" checked={!!state.values[field.id]} onChange={event => state.setValue(field.id, event.target.checked)} />
        {field.label}
      </label>)}</div>
    </section>
  </>;
}
