import { useState } from 'react';
import { Maximize2, Trash2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogTitle,
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '~/ui';
import type { useSchemaToolState } from './schema-hooks';
import { OUTPUT_KEYS, schemaPointsPerImage } from './schema-logic';
import type { SchemaTool } from './schema-types';
import './swap-model.css';

type Props = { tool: SchemaTool; state: ReturnType<typeof useSchemaToolState> };
export function SwapOptions({ tool, state }: Props) {
  const [zoom, setZoom] = useState(false);
  const field = tool.sections[2].fields[0];
  const value = String(state.values[field.id] ?? '');
  const editor = (
    <textarea
      aria-label="补充要求"
      value={value}
      maxLength={field.maxLength}
      placeholder={field.placeholder}
      onChange={(event) => state.setValue(field.id, event.target.value)}
    />
  );
  const counter = (
    <span>
      {Array.from(value).length} / {field.maxLength}
    </span>
  );
  const clear = (
    <button disabled={!value} onClick={() => state.setValue(field.id, '')}>
      清空
    </button>
  );
  return (
    <>
      {tool.sections.slice(0, 2).map((section) => {
        const option = section.fields[0];
        const active = !!state.values[option.id];
        return (
          <section key={section.id}>
            <h3>{section.title}</h3>
            <div className="swap-toggle">
              <span>
                {option.label}{' '}
                <button title={option.desc} aria-label={option.label + '说明'}>
                  ?
                </button>
              </span>
              <button
                aria-label={option.label}
                aria-pressed={active}
                onClick={() => state.setValue(option.id, !active)}
              />
            </div>
          </section>
        );
      })}
      <section className="swap-text">
        <h3>
          补充要求<small>（非必填）</small>
          <button title="写清哪些按目标模特、哪些保持原图，例如脸型五官 / 肤色 / 发型按目标模特，头脸以下保持原图。">
            ?
          </button>
        </h3>
        <div className="swap-input">
          {editor}
          <div>
            <button title="放大编辑" onClick={() => setZoom(true)}>
              <Maximize2 size={14} /> 放大编辑
            </button>
            <span>{Array.from(value).length}/{field.maxLength}</span>
            {value && (
              <button title="清空" aria-label="清空" onClick={() => state.setValue(field.id, '')}>
                <Trash2 size={14} />
              </button>
            )}
          </div>
        </div>
      </section>
      <Dialog open={zoom} onOpenChange={setZoom}>
        <DialogContent className="swap-editor">
          <DialogTitle>补充要求</DialogTitle>
          {editor}
          <div>
            {counter}
            {clear}
            <button onClick={() => setZoom(false)}>完成</button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
export function SwapOutput({ state, tool }: Props) {
  return (
    <>
      {(['count', 'model', 'resolution'] as const).map((key) => {
        const id = OUTPUT_KEYS[key];
        const label = { count: '生成张数', model: '出图模型', resolution: '分辨率' }[key];
        return (
          <div key={key} className="swap-output">
            <strong>{label}</strong>
            {key !== 'count' && (
              <button
                title={
                  key === 'model'
                    ? '模型2.0 对应 gpt-image-2，1K/2K/4K 为 3/4/5 点；模型2.5 对应 gpt-image-2.5，1K/2K/4K 为 4/5/6 点。'
                    : '不同分辨率的成本和出图速度不同：分辨率越高，画质越好，但速度也会慢一些。'
                }
              >
                ?
              </button>
            )}
            <span>
              {key === 'count'
                ? '张数'
                : key === 'resolution'
                  ? schemaPointsPerImage(state.values) + ' 点/张'
                  : ''}
            </span>
            <Select
              value={String(state.values[id])}
              onValueChange={(next) => state.setValue(id, next)}
            >
              <SelectTrigger aria-label={label}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {tool.outputs[key]?.options.map((option) => (
                    <SelectItem key={option} value={option}>
                      {option}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
        );
      })}
    </>
  );
}
export function SwapGuide({ face = false, scene = false }: { face?: boolean; scene?: boolean }) {
  return (
    <section className="swap-guide">
      <article>
        <h2>{scene ? '模拍换景 · 模特不变，背景随心换' : face ? 'AI 换脸 · 无痕替换面部特征' : 'AI 换模特 · 一键素人变超模'}</h2>
        <div>
          <span>商品原图</span>→<span>AI 处理</span>→<span>专业成片</span>
        </div>
        <ol>
          <li>01 {scene ? '上传模特图' : '上传原模特图'}</li>
          <li>02 {scene ? '上传或选择场景图' : face ? '选择目标人脸与换脸方案' : '选择目标模特'}</li>
          <li>03 开始生成</li>
        </ol>
        <figure>
          <img
            src={scene ? 'https://img-oss.kkfapiao.com/pdftools/design/assets/scene-swap/relight.webp' : face ? 'https://img-oss.kkfapiao.com/pdftools/design/assets/face-swap/model-face-swap.png' : 'https://img-oss.kkfapiao.com/pdftools/design/assets/swap-model/swap-model.webp'}
            alt={scene ? '一键模特换背景' : face ? 'AI 换脸' : 'AI 换模特'}
          />
          <span>原图</span>
          <span>AI作品</span>
        </figure>
        <p>效果示意，上传素材后即可生成同风格结果</p>
        <p>{scene ? '模特保持不变，背景随心更换' : face ? '一键 AI 换脸，无痕替换面部特征' : '脸型、肤色、人种、发型随心切换'}</p>
      </article>
      <p>{scene ? '上传模特图和场景图，模特与衣服保持不变，一键更换拍摄背景' : face ? '上传原模特图和目标人脸，一键无痕替换面部特征' : '使用潮款内置 AI 模特，为模特图更换脸型、肤色、人种、发型等'}</p>
    </section>
  );
}
