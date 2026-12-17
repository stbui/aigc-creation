import { useState } from 'react';
import { ChevronDown, ChevronUp, RotateCcw } from 'lucide-react';
import { ToolSubmitBar } from '~/components/ToolSubmitBar';
import { Button, SectionCard } from '~/ui';
import { SchemaFieldControl } from './SchemaFieldControl';
import { SchemaUploadBlock } from './SchemaUploadBlock';
import {
  OUTPUT_KEYS,
  isFieldVisible,
  isSectionVisible,
  isUploadVisible,
  resolvePoints,
  schemaOutputCount,
  schemaPointsPerImage,
  schemaTotalHint,
} from './schema-logic';
import type {
  SchemaErrors,
  SchemaField,
  SchemaImages,
  SchemaTool,
  SchemaValue,
  SchemaValues,
} from './schema-types';

const CARD = 'border border-[var(--border-soft)] bg-card';

interface Props {
  tool: SchemaTool;
  values: SchemaValues;
  images: SchemaImages;
  errors: SchemaErrors;
  checked: boolean;
  canSubmit: boolean;
  submitting: boolean;
  missingSteps: string[];
  resetKey: number;
  onChange: (id: string, value: SchemaValue) => void;
  onFiles: (slotId: string, files: FileList | File[]) => void;
  onSample: (slotId: string, sample: { name: string; url: string }) => void;
  onPickLibrary: (slotId: string, item: { id: string; name: string; url: string }) => void;
  onRemove: (slotId: string, id: string) => void;
  onMove: (slotId: string, id: string, direction: -1 | 1) => void;
  onReset: () => void;
  onGenerate: () => void;
}

export function SchemaToolForm({
  tool, values, images, errors, checked, canSubmit, submitting, missingSteps, resetKey,
  onChange, onFiles, onSample, onPickLibrary, onRemove, onMove, onReset, onGenerate,
}: Props) {
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({});
  const [resetVersion, setResetVersion] = useState(0);
  const firstImage = images[tool.uploads[0]?.id]?.[0];
  const hasImages = tool.uploads.some((slot) => isUploadVisible(tool, slot, values) && images[slot.id]?.length);
  const totalImages = schemaOutputCount(tool, values, images);
  const outputHint = schemaTotalHint(tool, values, images);
  const pointsPerImage = schemaPointsPerImage(values);
  const totalPoints = resolvePoints(tool, values, images);

  const outputFields: SchemaField[] = [];
  if (tool.outputs.ratio) {
    outputFields.push({
      id: OUTPUT_KEYS.ratio, kind: 'ratio', label: '生成比例', required: true,
      options: tool.outputs.ratio.options.map((label) => ({ label })),
    });
  }
  if (tool.outputs.count) {
    outputFields.push({
      id: OUTPUT_KEYS.count, kind: 'select', label: tool.outputs.count.label,
      choices: tool.outputs.count.options,
    });
  }
  if (tool.outputs.model) {
    outputFields.push({
      id: OUTPUT_KEYS.model, kind: 'select', label: '出图模型',
      choices: tool.outputs.model.options, hint: '模型2.0 对应 gpt-image-2，1K/2K/4K 为 3/4/5 点；模型2.5 对应 gpt-image-2.5，1K/2K/4K 为 4/5/6 点。',
    });
  }
  if (tool.outputs.resolution) {
    outputFields.push({
      id: OUTPUT_KEYS.resolution, kind: 'select', label: '分辨率',
      choices: tool.outputs.resolution.options,
      hint: '分辨率越高画质越好，出图速度也会慢一些。',
    });
  }

  const tryOn = tool.slug === 'real-tryon';
  const mode = tryOn ? tool.sections[0]?.fields[0] : undefined;
  const visibleUploads = tool.uploads.filter((slot) => isUploadVisible(tool, slot, values));
  const topUploads = visibleUploads.filter((slot) => !slot.section);
  const sectionUploads = (title?: string) => visibleUploads.filter((slot) => slot.section && slot.section === title);

  return (
    <aside className="source-tool-form schema-form" data-tool={tool.slug} key={resetKey}>
      {(['print-crop', 'pattern-extract', 'allover-extract'] as string[]).includes(tool.slug) && (
        <header className="schema-source-header">
          <h1>
            {tool.title} <button type="button" aria-label="教程说明" title={tool.help}>?</button>
          </h1>
          <Button variant="ghost" size="sm" onClick={() => { setOpenSections({}); setResetVersion((version) => version + 1); onReset(); }}>
            + 新建任务
          </Button>
        </header>
      )}
      <div className="source-tool-form-scroll schema-form-scroll">
        {mode && (
          <section className="tryon-mode" aria-label="生成模式">
            <div className="schema-form-actions">
              <strong>生成模式</strong>

            </div>
            <div className="tryon-tabs" role="group" aria-label="试衣模式">
              {mode.options?.map((item) => (
                <button type="button" key={item.label} aria-pressed={values[mode.id] === item.label}
                  onClick={() => onChange(mode.id, item.label)}>
                  {item.label}{item.label === '内衣/童装' && <sup>NEW</sup>}
                </button>
              ))}
            </div>
            <p className="schema-hint" aria-live="polite">{mode.options?.find((item) => item.label === values[mode.id])?.desc}</p>
          </section>
        )}
        {!mode && !(['print-crop', 'pattern-extract', 'allover-extract'] as string[]).includes(tool.slug) && (
          <div className="schema-form-actions">
            <span className="schema-form-caption">{tool.help}</span>
            <Button variant="ghost" size="sm" onClick={() => { setOpenSections({}); setResetVersion((version) => version + 1); onReset(); }}>
              <RotateCcw aria-hidden="true" />
              重置配置
            </Button>
          </div>
        )}

        {tool.flow && tool.flow.length > 0 && (
          <div className="schema-flow" aria-label="创作流程">
            {tool.flow.map((item, index) => (
              <span key={`${item.step}-${item.label}`} className="schema-flow-step">
                <b>{item.step}</b>
                {item.label}
                {index < tool.flow!.length - 1 && <i aria-hidden="true">›</i>}
              </span>
            ))}
          </div>
        )}

        {topUploads.map((slot) => (
          <SchemaUploadBlock
            key={`${slot.id}-${resetVersion}`}
            slot={slot}
            tryOn={tryOn}
            images={images[slot.id] ?? []}
            error={errors[`upload-${slot.id}`]}
            onFiles={(files) => onFiles(slot.id, files)}
            onSample={(sample) => onSample(slot.id, sample)}
            onPickLibrary={(item) => onPickLibrary(slot.id, item)}
            onRemove={(id) => onRemove(slot.id, id)}
            onMove={(id, direction) => onMove(slot.id, id, direction)}
          />
        ))}

        {tool.sections.filter((section) => (!mode || !section.fields.includes(mode)) && isSectionVisible(tool, section, values)).map((section) => {
          const fields = section.fields.filter((field) => isFieldVisible(tool, field, values));
          if (!fields.length && !sectionUploads(section.title).length) return null;
          const collapsed = Boolean(section.collapsible) && !openSections[section.id];
          const printDesign = tool.slug === 'print-design';
          const printCrop = tool.slug === 'print-crop';
          const dynamicSummary = section.summaryFields
            ?.map((label) => section.fields.find((item) => item.label === label))
            .map((field) => field ? String(values[field.id] ?? '') : '')
            .filter(Boolean)
            .join(' · ');
          return (
            <SectionCard key={section.id} className={CARD} contentClassName="schema-section-content">
              {section.title && (
                <div className="schema-section-title-row">
                  <h3 className="schema-section-title">
                    {section.title}
                    {((printDesign && fields[0]?.allowDeselect) || ((printCrop || tool.slug === 'allover-extract') && section.title === '补充描述')) && <span className="schema-hint">（非必填）</span>}
                    {section.required && <i className="schema-required" aria-hidden="true"> *</i>}
                  </h3>
              {!printDesign && section.hint && !collapsed && tool.slug !== 'pattern-extract' && <p className="schema-hint">{section.hint}</p>}
                </div>
              )}
              {!section.title && section.hint && !collapsed && <p className="schema-hint">{section.hint}</p>}
              {section.collapsible && (
                <button
                  type="button"
                  className={`schema-collapse-toggle${collapsed ? '' : ' is-open'}`}
                  aria-expanded={!collapsed}
                  onClick={() => setOpenSections((current) => ({ ...current, [section.id]: !current[section.id] }))}
                >
                  <span className="schema-collapse-summary">{dynamicSummary || section.summary || section.title}</span>
                  {collapsed ? <ChevronDown aria-hidden="true" /> : <ChevronUp aria-hidden="true" />}
                </button>
              )}
              {section.collapsible && !collapsed && (
                <div className="schema-collapse-actions">
                  <Button size="sm" onClick={() => setOpenSections((current) => ({ ...current, [section.id]: false }))}>
                    确定
                  </Button>
                </div>
              )}
              {!collapsed && fields.map((field) => (
                <SchemaFieldControl
                  key={field.kind === 'mask' ? `${field.id}-${firstImage?.id ?? 'empty'}` : field.id}
                  tool={tool}
                  field={field}
                  value={values[field.id]}
                  values={values}
                  error={errors[field.id]}
                  maskImageUrl={firstImage?.url}
                  hasImages={hasImages}
                  hideLabel={section.title === field.label}
                  onChange={(value) => onChange(field.id, value)}
                />
              ))}
              {printDesign && section.title && section.hint && !collapsed && <p className="schema-hint">{section.hint}</p>}
              {tool.slug === 'pattern-extract' && section.hint && !collapsed && <p className="schema-hint schema-pattern-section-hint">{section.hint}</p>}
              {!collapsed && errors[`section-${section.id}`] && (
                <p className="schema-error" role="alert" data-invalid="true">{errors[`section-${section.id}`]}</p>
              )}
              {!collapsed && sectionUploads(section.title).map((slot) => (
                <SchemaUploadBlock
                  key={`${slot.id}-${resetVersion}`}
                  slot={slot}
                  images={images[slot.id] ?? []}
                  error={errors[`upload-${slot.id}`]}
                  onFiles={(files) => onFiles(slot.id, files)}
                  onSample={(sample) => onSample(slot.id, sample)}
                  onPickLibrary={(item) => onPickLibrary(slot.id, item)}
                  onRemove={(id) => onRemove(slot.id, id)}
                  onMove={(id, direction) => onMove(slot.id, id, direction)}
                  inline
                />
              ))}
            </SectionCard>
          );
        })}

        {outputFields.length > 0 && (
          <SectionCard className={CARD} contentClassName="schema-section-content">
            <div className="schema-section-title-row">
              {!tryOn && <h3 className="schema-section-title">输出配置</h3>}
              {tool.slug !== 'seamless-pattern' && tool.slug !== 'allover-extract' && outputHint && <p className="schema-hint">{outputHint}</p>}
            </div>
            {outputFields.flatMap((field) => [
              <SchemaFieldControl
                key={field.id}
                tool={tool}
                field={field}
                value={values[field.id]}
                values={values}
                hasImages={hasImages}
                onChange={(value) => onChange(field.id, value)}
              />,
              tool.slug === 'allover-extract' && field.id === OUTPUT_KEYS.count && outputHint && (
                <p key="allover-total" className="schema-hint schema-output-total">{outputHint}</p>
              ),
              tool.slug === 'seamless-pattern' && field.id === OUTPUT_KEYS.count && outputHint && (
                <p key="motif-total" className="schema-hint">{outputHint}</p>
              ),
            ])}
            {!tryOn && tool.slug !== 'allover-extract' && <div className="schema-output-summary" role="status">
              <span>共计 {totalImages} 张</span>
              {tool.outputs.resolution
                ? <span>{pointsPerImage} 点/张 · 本地估算 {totalPoints} 点</span>
                : <span>仅本地配置校验</span>}
            </div>}
          </SectionCard>
        )}

        {outputFields.length === 0 && outputHint && (
          <p className="schema-hint" role="status">{outputHint}</p>
        )}
        {checked && (
          <p className="source-tool-valid" role="status">
            配置已检查通过。本页只保存本地配置，不创建任务、不扣积分。
          </p>
        )}
      </div>
      <div className="source-tool-submit">
          <ToolSubmitBar
          submitting={submitting}
          disabled={!canSubmit}
            label={tool.slug === 'pattern-extract' ? '✦ 用作结果' : tool.slug === 'pod-title'
            ? `✦ 生成 ${String(values[OUTPUT_KEYS.count] ?? '8')} 条标题`
            : tool.slug === 'ai-cutout'
              ? `✦ 开始抠图 ${totalImages} 张`
              : tool.actionLabel ?? `✦ 开始生成 ${totalImages} 张`}
          creditLabel={tool.slug === 'ai-cutout' && tool.submitCredit === '3 点数'
            ? `预估 ${totalPoints} 点数`
            : tool.submitCredit ?? (tool.outputs.resolution ? `${totalPoints} 点数` : undefined)}
            hint={tool.slug === 'pattern-extract' ? undefined : tool.slug === 'allover-extract' && missingSteps.length > 0 ? (
            <span className="schema-missing-steps">
              <span>请先上传商品图</span>
            </span>
          ) : missingSteps.length > 0 ? (
            <span className="schema-missing-steps">
              <strong>还需完成 {missingSteps.length} 步</strong>
              <span>{missingSteps.slice(0, 3).map((step, index) => `${index + 1}. ${step}`).join('  ')}{missingSteps.length > 3 ? ' …' : ''}</span>
            </span>
          ) : tool.notice || '配置完整，可本地校验'}
          desc={tool.notice && missingSteps.length > 0 ? tool.notice : undefined}
          onSubmit={onGenerate}
        />
      </div>
    </aside>
  );
}
