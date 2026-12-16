import { ArrowRight, Sparkles } from 'lucide-react';
import { ToolEmptyState } from '~/components/ToolEmptyState';
import { ToolSubmitBar } from '~/components/ToolSubmitBar';
import { ToolCard } from '~/components/ToolWidgets';
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ImageUploadArea,
  ImageUploadHeader,
  SectionCard,
} from '~/ui';
import { FieldControl } from './FieldControl';
import { AnnotationCanvas } from './AnnotationCanvas';
import { PortraitThemeLibrary, PortraitThemePicker } from './portrait-themes';
import type { SourceErrors, SourceImage, SourceToolConfig, SourceValues } from './types';
import { isSourceVisible, portraitOutputCount } from './utils';

export { FieldControl } from './FieldControl';
export { AnnotationCanvas } from './AnnotationCanvas';

const SOURCE_CARD = 'border border-[var(--border-soft)] bg-card';

export function SourceUpload({ slot, images, error, onFiles, onRemove }: {
  slot: SourceToolConfig['uploads'][number];
  images: SourceImage[];
  error?: string;
  onFiles: (files: FileList | File[]) => void;
  onRemove: (id: string) => void;
}) {
  return (
    <SectionCard
      className={`${SOURCE_CARD} source-tool-upload-block`}
      contentClassName="source-tool-upload-content"
    >
      <ImageUploadHeader
        title={slot.label}
        required={slot.required}
        count={`${images.length}/${slot.max ?? 1}`}
      />
      <div data-invalid={Boolean(error) || undefined}>
        <ImageUploadArea
          images={images} max={slot.max ?? 1} accept={slot.accept ?? 'image/jpeg,image/png,image/webp'}
          single={(slot.max ?? 1) === 1} replaceOnClick={(slot.max ?? 1) === 1} ariaLabel={slot.label}
          emptyTitle={`点击、拖拽或粘贴${slot.label}到此处上传`}
          emptyHint={`最多可上传 ${slot.max ?? 1} 张${slot.label}，单张不超过 10MB`}
          onFiles={onFiles} onRemove={onRemove}
        />
        {error && <p className="source-tool-error" role="alert">{error}</p>}
      </div>
      {slot.description && <p className="source-tool-help">{slot.description}</p>}
    </SectionCard>
  );
}

export function SourceToolForm({
  config, values, errors, checked, canSubmit, submitting, resetKey, onChange, onGenerate, images, onFiles, onRemove,
}: {
  config: SourceToolConfig;
  values: SourceValues;
  errors: SourceErrors;
  checked: boolean;
  canSubmit: boolean;
  submitting: boolean;
  resetKey: number;
  onChange: (id: string, value: SourceValues[string]) => void;
  onGenerate: () => void;
  images: Record<string, SourceImage[]>;
  onFiles: (slotId: string, files: FileList | File[]) => void;
  onRemove: (slotId: string, id: string) => void;
}) {
  const portraitCount = portraitOutputCount(config, values);
  const visibleUploads = config.uploads.filter((slot) => isSourceVisible(slot.visibleWhen, values));
  const primaryUploads = config.portraitThemePicker ? visibleUploads.filter((slot) => slot.id === 'source') : visibleUploads;
  const secondaryUploads = config.portraitThemePicker ? visibleUploads.filter((slot) => slot.id !== 'source') : [];
  const renderUpload = (slot: SourceToolConfig['uploads'][number]) => (
    <SourceUpload key={slot.id} slot={slot} images={images[slot.id] ?? []} error={errors[`upload-${slot.id}`]} onFiles={(files) => onFiles(slot.id, files)} onRemove={(id) => onRemove(slot.id, id)} />
  );

  return (
    <aside className="source-tool-form" key={resetKey}>
      <div className="source-tool-form-scroll">
        {primaryUploads.map(renderUpload)}
        {config.portraitThemePicker && <PortraitThemePicker
          selected={Array.isArray(values.theme) ? values.theme : []}
          error={errors.theme}
          onChange={(value) => onChange('theme', value)}
        />}
        {secondaryUploads.map(renderUpload)}
        {errors.theme && <p className="source-tool-error portrait-theme-error" role="alert">{errors.theme}</p>}
        {portraitCount !== null && portraitCount > 0 && <div className="portrait-output-summary" role="status">
          <strong>共 {portraitCount} 张</strong>
        </div>}
        {config.groups.map((group) => {
          const fields = group.fields.filter((field) => isSourceVisible(field.visibleWhen, values));
          return <ToolCard key={group.id} title={group.label || undefined} className={SOURCE_CARD}>
            {group.description && <p className="source-tool-help">{group.description}</p>}
            {fields.map((field) => <FieldControl key={field.id} field={field} value={values[field.id] ?? ''} onChange={(value) => onChange(field.id, value)} error={errors[field.id]} />)}
          </ToolCard>;
        })}
        {config.editor && <SourceAnnotation config={config} image={Object.values(images).flat()[0]} />}
        {config.slug === 'ai-edit' && <QuickPrompts onSelect={(value) => onChange('brief', value)} />}
        {config.slug === 'product-explode' && <Button variant="ghost" size="sm" onClick={() => onChange('brief', '将产品完整主体与主要零部件分开展示，按结构顺序有序排列。')}>恢复默认描述</Button>}
        {checked && <p className="source-tool-valid" role="status">配置已检查，可以继续调整参数。</p>}
      </div>
      <div className="source-tool-submit">
        <ToolSubmitBar
          submitting={submitting}
          disabled={!canSubmit}
          label={config.actionLabel ?? '开始生成'}
          onSubmit={onGenerate}
        />
      </div>
    </aside>
  );
}

function SourceAnnotation({ config, image }: { config: SourceToolConfig; image?: SourceImage }) {
  const title = config.editor === 'text-region' ? '文字区域' : '标记待处理区域';
  const hint = config.editor === 'text-region' ? '上传原图后拖动框选需要替换的文案区域。' : '上传图片后拖动涂抹标记需要处理的位置。';
  return <ToolCard title={title} className={SOURCE_CARD}>
    <p>{hint}</p>
    <AnnotationCanvas imageUrl={image?.url} mode={config.editor ?? 'mask'} />
  </ToolCard>;
}

function QuickPrompts({ onSelect }: { onSelect: (value: string) => void }) {
  const examples = ['换成简洁的浅色背景，保持商品完整', '去掉画面中的杂物，保留商品主体', '将商品颜色调整为深蓝色'];
  return <div className="source-tool-quick-prompts"><span className="source-tool-label">快捷指令</span>{examples.map((example) => <Button key={example} variant="outline" size="sm" onClick={() => onSelect(example)}>{example}</Button>)}</div>;
}

export function SourceToolGuide({ config, values, onChange }: { config: SourceToolConfig; values?: SourceValues; onChange?: (id: string, value: SourceValues[string]) => void }) {
  if (config.portraitThemePicker && values && onChange) {
    return <div className="source-tool-guide source-tool-guide--portrait"><PortraitThemeLibrary selected={Array.isArray(values.theme) ? values.theme : []} onChange={(value) => onChange('theme', value)} /></div>;
  }

  const Icon = config.icon;
  const featureItems = [
    { title: '按工具配置素材', description: '根据当前工具的输入位上传图片，支持本地预览、替换和移除。' },
    { title: '保留源站配置习惯', description: '左侧字段按工具用途分组，参数变化只影响当前页面的本地配置。' },
    { title: '统一工作台体验', description: '沿用站内卡片、上传区、滚动区和提交栏，不切换到独立页面。' },
  ];
  const workflow = ['选择内容', '设置方向', '查看配置'];

  return (
    <div className="source-tool-guide">
      <div className="source-tool-guide-intro">
        <div className="source-tool-guide-heading">
          <div>
            <h2>{config.name}</h2>
            <p>{config.summary}</p>
          </div>
        </div>
      </div>

      <Card className="source-tool-guide-card">
        <CardHeader className="gap-1">
          <CardTitle className="text-sm">功能特点</CardTitle>
          <p className="m-0 text-xs leading-5 text-muted-foreground">在左侧完成素材与参数配置，当前页面只保存本地交互状态。</p>
        </CardHeader>
        <CardContent className="source-tool-guide-features">
          {featureItems.map((item) => (
            <article key={item.title}>
              <div className="source-tool-guide-feature-icon"><Icon aria-hidden="true" /></div>
              <h4>{item.title}</h4>
              <p>{item.description}</p>
            </article>
          ))}
        </CardContent>
      </Card>

      <Card className="source-tool-guide-card">
        <CardHeader className="gap-1">
          <CardTitle className="text-sm">使用流程</CardTitle>
          <p className="m-0 text-xs leading-5 text-muted-foreground">按工具需要完成素材上传与参数调整。</p>
        </CardHeader>
        <CardContent className="source-tool-guide-workflow">
          {workflow.map((label, index) => (
            <div key={label} className="source-tool-guide-step">
              <span>{index + 1}</span>
              <strong>{label}</strong>
              {index < workflow.length - 1 && <ArrowRight aria-hidden="true" />}
            </div>
          ))}
        </CardContent>
      </Card>

      <Alert>
        <Sparkles aria-hidden="true" />
        <AlertTitle>当前页面范围</AlertTitle>
        <AlertDescription>生成按钮只做本地配置校验，不创建任务、不调用模型，也不会产生积分或伪造结果。</AlertDescription>
      </Alert>
    </div>
  );
}

export function SourceToolResult({ config }: { config: SourceToolConfig }) {
  return <ToolEmptyState title="效果图预览" desc={`${config.name}尚未生成内容。完成左侧配置后，可在此查看结果。`} />;
}
