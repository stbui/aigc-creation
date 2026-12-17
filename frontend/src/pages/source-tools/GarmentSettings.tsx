import { useState } from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetFooter, Textarea } from '~/ui';
import type { SchemaSection, SchemaValues } from './schema-types';

const suggestions: Record<string, [string, string]> = {
  简体中文: ['中国', '淘宝/天猫/1688'],
  繁体中文: ['中国', '淘宝/天猫/1688'],
  英语: ['美国', '亚马逊'],
  德语: ['德国', '亚马逊'],
  西班牙语: ['西班牙', '美客多'],
  日语: ['日本', '乐天'],
  法语: ['法国', '亚马逊'],
  葡萄牙语: ['巴西', '美客多'],
  阿拉伯语: ['沙特', '亚马逊'],
  韩语: ['韩国', 'Coupang'],
  俄语: ['俄罗斯', 'Ozon'],
  马来语: ['马来西亚', 'Shopee'],
  泰语: ['泰国', 'Shopee'],
  意大利语: ['意大利', '亚马逊'],
  越南语: ['越南', 'Shopee'],
  印尼语: ['印度尼西亚', 'Shopee'],
  波兰语: ['波兰', '亚马逊'],
  土耳其语: ['土耳其', '亚马逊'],
  荷兰语: ['荷兰', '亚马逊'],
};

export function GarmentSettings({ section, values, save }: {
  section: SchemaSection;
  values: SchemaValues;
  save: (id: string, value: string) => void;
}) {
  const [region, language, platform, theme, font, extra] = section.fields;
  const [draft, setDraft] = useState<Record<string, string>>();
  const [color, setColor] = useState('');
  const summary = [values[region.id], values[language.id], values[platform.id], '默认中国人',
    section.id === 'lookbook-s-more' ? String(values[theme.id]).toUpperCase() : values[theme.id],
    values[font.id]].join(' · ');
  function open() {
    const initial = Object.fromEntries(section.fields.map(field => [field.id, String(values[field.id])]));
    setDraft(initial);
    setColor(initial[theme.id] === theme.defaultValue ? getComputedStyle(document.documentElement).getPropertyValue('--garment-picker-default').trim() : initial[theme.id]);
  }
  function change(id: string, value: string) {
    if (!draft) return;
    const next = { ...draft, [id]: value };
    const suggestion = suggestions[value];
    if (id === language.id && suggestion) {
      if (draft[region.id] === region.defaultValue) next[region.id] = suggestion[0];
      if (draft[platform.id] === platform.defaultValue) next[platform.id] = suggestion[1];
    }
    setDraft(next);
  }
  return (
    <section>
      <h3>{section.title}</h3>
      <button className="garment-entry" onClick={open}><b>Aa</b><span>{summary}</span>›</button>
      <Sheet open={!!draft} onOpenChange={visible => { if (!visible) setDraft(undefined); }}>
        <SheetContent side="right" className="garment-settings" data-section={section.id}>
          <SheetHeader><SheetTitle>更多设置</SheetTitle></SheetHeader>
          {draft && <div className="garment-settings-body">
            {section.fields.slice(0, 5).map(field => {
              const options = field.choices?.filter(item => item !== '自定义') ?? [];
              const custom = [region, language, font].includes(field);
              const value = draft[field.id];
              const other = !options.includes(value);
              return <fieldset key={field.id}>
                <legend>{field.label}</legend>
                <div>
                  {options.map(option => {
                    const picker = field === theme && option === '自定义颜色';
                    return <button key={option} aria-pressed={picker ? other : value === option}
                      onClick={() => change(field.id, picker ? color : option)}>{option}</button>;
                  })}
                  {custom && <button aria-pressed={other} onClick={() => change(field.id, other ? value : '自定义')}>自定义</button>}
                  {custom && other && <input aria-label={'自定义' + field.label} value={value === '自定义' ? '' : value}
                    placeholder="请输入自定义内容" onChange={event => change(field.id, event.target.value || '自定义')} />}
                  {field === theme && other && <input type="color" aria-label="自定义主题色" value={color}
                    onChange={event => { setColor(event.target.value); change(theme.id, event.target.value); }} />}
                </div>
                {field === language && <p>选语种时，若地区 / 平台仍是默认，会跟着建议，可随时再改。</p>}
              </fieldset>;
            })}
            <label>{extra.label}<Textarea value={draft[extra.id]} maxLength={extra.maxLength}
              placeholder="您可以在此输入并设定您期望的设计风格" onChange={event => change(extra.id, event.target.value)} /></label>
            <div className="garment-extra">{Array.from(draft[extra.id]).length} / {extra.maxLength}
              <button disabled={!draft[extra.id]} onClick={() => change(extra.id, '')}>清空</button>
            </div>
          </div>}
          <SheetFooter><button onClick={() => {
            if (draft) Object.entries(draft).forEach(([id, value]) => save(id, value));
            setDraft(undefined);
          }}>确定</button></SheetFooter>
        </SheetContent>
      </Sheet>
    </section>
  );
}
