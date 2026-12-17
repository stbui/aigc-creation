import { Fragment, useState } from 'react';
import { Layers, Maximize, Maximize2, Sparkle, Trash2 } from 'lucide-react';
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
import { OUTPUT_KEYS, schemaTotalHint, schemaPointsPerImage } from './schema-logic';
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
        const Icon = { count: Layers, model: Sparkle, resolution: Maximize }[key];
        const label = { count: tool.outputs.count?.label ?? '生成张数', model: '出图模型', resolution: '分辨率' }[key];
        return (
          <Fragment key={key}>
          <div className="swap-output">
            {tool.slug === 'lookbook' && <Icon size={18} aria-hidden="true" />}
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
          {key === 'count' && tool.slug === 'exclusive-shoot' && <p className="schema-hint">{schemaTotalHint(tool, state.values, state.images)}</p>}
          </Fragment>
        );
      })}
    </>
  );
}
const modelGuide = {
  title: 'AI 换模特 · 一键素人变超模', first: '上传原模特图', second: '选择目标模特',
  image: 'swap-model/swap-model.webp', alt: 'AI 换模特', caption: '脸型、肤色、人种、发型随心切换',
  description: '使用潮款内置 AI 模特，为模特图更换脸型、肤色、人种、发型等',
};
const guides: Record<string, typeof modelGuide> = {
  'exclusive-shoot': {
    title: '专属模特套拍 · 同一位模特成组出图', first: '上传 1～5 款服装', second: '选择专属模特并填写体型',
    image: 'exclusive-shoot/preview.webp', alt: '专属模特套拍', caption: '同一位模特、同一档身材，1～5 款 × 正侧背 × 手势一次出齐',
    description: '选专属模特，上传 1～5 款服装，一次批量出正侧背 × 手势的整组商拍图',
  },
  'shoe-tryon': {
    title: '鞋靴试穿 · 只换脚上的鞋', first: '上传鞋靴图', second: '选择模特参考图',
    image: '', alt: '', caption: '', description: '鞋靴商品图 + 模特图，一键上脚商拍',
  },
  'face-swap': {
    title: 'AI 换脸 · 无痕替换面部特征', first: '上传原模特图', second: '选择目标人脸与换脸方案',
    image: 'face-swap/model-face-swap.png', alt: 'AI 换脸', caption: '一键 AI 换脸，无痕替换面部特征',
    description: '上传原模特图和目标人脸，一键无痕替换面部特征',
  },
  'scene-match': {
    title: 'AI配景 · 给衣服配最衬卖点的景', first: '上传款式图', second: 'AI 识图适配或自选点位',
    image: 'scene-match/preview.webp', alt: 'AI配景', caption: 'AI 识图或自选点位，给衣服配最能衬托卖点的景',
    description: '上传款式图，AI 识图或自选点位，给衣服配最能衬托卖点的拍摄场景',
  },
  'scene-swap': {
    title: '模拍换景 · 模特不变，背景随心换', first: '上传模特图', second: '上传或选择场景图',
    image: 'scene-swap/relight.webp', alt: '一键模特换背景', caption: '模特保持不变，背景随心更换',
    description: '上传模特图和场景图，模特与衣服保持不变，一键更换拍摄背景',
  },
  'camera-lens': {
    title: '相机镜头 · 换机位重新出图', first: '上传原图', second: '选择角度与景别',
    image: 'camera-lens/camera-lens.webp', alt: '相机镜头', caption: '换个机位，同一人同一套衣服重新出图',
    description: '上传模特或商品原图，选择机位、景别、镜头、滤镜与布光，按新参数重新出图',
  },
  'change-pose': {
    title: '模特换姿势 · 一张图出多姿势套图', first: '上传模特图', second: '选择换姿方式与目标姿势',
    image: 'change-pose/pose.webp', alt: '人物多姿势生成', caption: '一张模特图，秒出多姿势套图',
    description: '上传一张模特图，选择目标姿势，一键生成多种姿势的模特套图',
  },
  'body-adjust': {
    title: '模特塑形 · 只调身材不改其他', first: '上传模特图', second: '选择整体身材（可多选）',
    image: '', alt: '模特塑形', caption: '上传自己的模特图，一键调整胖瘦身材',
    description: '上传自己的模特图，一键调整胖瘦与体型，脸、服装、姿势与背景不变',
  },
  'garment-recolor': {
    title: '服饰换色 · 服饰一键换色', first: '上传模特图', second: '选择替换颜色（可多选）',
    image: 'garment-recolor/model-recolor.jpg', alt: '服饰换色', caption: '服饰一键换色，无需重新拍摄',
    description: '上传模特图，指定要换的颜色，一键更换服饰配色，无需重新拍摄',
  },
  'set-fission': {
    title: '套图裂变 · 一张商拍图，多轴裂变整组套图', first: '上传模特图', second: '选择裂变方向',
    image: 'set-fission/preview.webp', alt: '套图裂变', caption: '一张商拍图，多轴裂变整组套图',
    description: '上传一张商拍图，选择姿态、场景、光影等裂变方向，一键裂变出整组套图',
  },
  'garment-set': {
    title: '服饰商拍套图 · 批量一键直出', first: '上传服饰图和模特图', second: '选择拍摄角度',
    image: 'garment-set/outfit-set.webp', alt: '多场景穿搭套图', caption: '服饰商拍套图，批量一键直出',
    description: '上传服饰图和模特图，选择拍摄角度，一键批量生成多角度的服饰商拍套图',
  },
};

export function SwapGuide({ tool }: { tool: SchemaTool }) {
  const { slug } = tool;
  const shapes = slug === 'body-adjust' ? tool.sections[0].fields[0].options : undefined;
  const guide = guides[slug] ?? modelGuide;
  return (
    <section className="swap-guide">
      <article>
        <h2>{guide.title}</h2>
        <div><span>商品原图</span>→<span>AI 处理</span>→<span>专业成片</span></div>
        <ol>
          <li>01 {guide.first}</li>
          <li>02 {guide.second}</li>
          <li>03 {slug === 'exclusive-shoot' ? '勾选机位与手势，开始生成' : '开始生成'}</li>
        </ol>
        {slug !== 'shoe-tryon' && <><figure className={shapes ? 'body-adjust-pair' : undefined}>
          {shapes ? <>
            <img src={shapes.find(item => item.label === '大码丰满')?.image} alt="原图" />
            <img src={shapes.find(item => item.label === '明显变瘦')?.image} alt="AI作品" />
          </> : <img src={'https://img-oss.kkfapiao.com/pdftools/design/assets/' + guide.image} alt={guide.alt} />}
          {slug !== 'exclusive-shoot' && <><span>原图</span><span>AI作品</span></>}
        </figure>
        {slug !== 'exclusive-shoot' && <p>{shapes ? '左侧原身材，右侧塑形后。上传自己的模特图，按要求调整胖瘦与体型。' : '效果示意，上传素材后即可生成同风格结果'}</p>}
        <p>{guide.caption}</p></>}
      </article>
      <p>{guide.description}</p>
    </section>
  );
}
