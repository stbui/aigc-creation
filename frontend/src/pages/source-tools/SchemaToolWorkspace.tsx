import { RealTryon } from './RealTryon';
import { useState } from 'react';
import { ArrowRight, CheckCircle2, LockKeyhole, Sparkles } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle, Card, CardContent, CardHeader, CardTitle } from '~/ui';
import { OutputTabsPane } from '~/components/OutputTabsPane';
import { SplitPanel } from '~/components/SplitPanel';
import { ToolEmptyState } from '~/components/ToolEmptyState';
import { useSchemaToolState } from './schema-hooks';
import type { SchemaTool } from './schema-types';
import { SchemaToolForm } from './SchemaToolForm';
import { allSchemaFields } from './schema-logic';
import type { SourceToolConfig } from './types';

function SchemaToolGuide({ tool }: { tool: SchemaTool }) {
  if (tool.slug === 'print-crop') {
    return (
      <div className="source-tool-guide schema-guide print-crop-guide">
        <div className="print-crop-guide-card">
          <h2>图案裁剪 · 按品类可印区域，裁成干净图稿</h2>
          <div className="print-crop-guide-flow" aria-label="处理流程">
            <span>商品原图</span><i aria-hidden="true">→</i><span className="is-active">AI 处理</span><i aria-hidden="true">→</i><span>专业成片</span>
          </div>
          <ol className="print-crop-guide-steps">
            <li>01 上传带图案的商品图</li>
            <li>02 选择专项品类</li>
            <li>03 开始生成</li>
          </ol>
          <div className="print-crop-guide-poster">
            <img src="https://img-oss.kkfapiao.com/pdftools/design/assets/pod/preview/print-crop.webp" alt="图案裁剪" />
            <p>按品类可印区域，裁成干净图稿</p>
          </div>
        </div>
        <p className="print-crop-guide-summary">上传带图案的商品图或印花图，选专项品类，一键裁成干净可投产的平面图稿</p>
      </div>
    );
  }
  if (tool.slug === 'pattern-extract') {
    return (
      <div className="source-tool-guide schema-guide print-crop-guide pattern-extract-guide">
        <div className="print-crop-guide-card">
          <h2>印花提取 · 图案与印花一键提取</h2>
          <div className="print-crop-guide-flow" aria-label="处理流程"><span>商品原图</span><i aria-hidden="true">→</i><span className="is-active">AI 处理</span><i aria-hidden="true">→</i><span>专业成片</span></div>
          <ol className="print-crop-guide-steps"><li>01 上传带图案的商品图</li><li>02 选择提取方式</li><li>03 提取印花</li></ol>
          <div className="print-crop-guide-poster"><img src="https://img-oss.kkfapiao.com/pdftools/design/assets/pod/preview/pattern-extract.webp" alt="印花提取" /><p>图案与印花一键提取，自由复用</p></div>
        </div>
        <p className="print-crop-guide-summary">上传带图案的商品图，一键提取图案与印花，去掉商品本体，方便自由复用</p>
      </div>
    );
  }
  if (tool.slug === 'allover-extract') {
    return (
      <div className="source-tool-guide schema-guide print-crop-guide pattern-extract-guide allover-extract-guide">
        <div className="print-crop-guide-card">
          <h2>满印提取 · 还原成完整平铺花纹</h2>
          <div className="print-crop-guide-flow" aria-label="处理流程"><span>商品原图</span><i aria-hidden="true">→</i><span className="is-active">AI 处理</span><i aria-hidden="true">→</i><span>专业成片</span></div>
          <ol className="print-crop-guide-steps"><li>01 上传满印商品图</li><li>02 选择提取范围与输出形态</li><li>03 开始生成</li></ol>
          <div className="print-crop-guide-poster"><img src="https://img-oss.kkfapiao.com/pdftools/design/assets/pod/preview/allover-extract.webp" alt="满印提取" /><p>满印商品图，还原成完整平铺花纹</p></div>
        </div>
        <p className="print-crop-guide-summary">上传满印（全幅印花）商品图，去掉商品形状、褶皱与阴影，还原成完整平铺花纹 / 可拼接单元花</p>
      </div>
    );
  }
  const printDesign = tool.slug === 'print-design';
  if (printDesign || tool.slug === 'seamless-pattern') {
    const headline = printDesign ? '无需上传，一句话直出原创印花' : '单个图案，秒变无缝四方连续';
    return (
      <div className="source-tool-guide schema-guide">
        <h2>{tool.title} · {headline}</h2>
        <p>商品原图 → AI 处理 → 专业成片</p>
        <ol className="grid grid-cols-3 gap-2 text-sm">
          <li>01 {printDesign ? '填写设计描述' : '上传图案 / 印花'}</li>
          <li>02 {printDesign ? '选择题材 / 配色 / 工艺' : '选择排列方式与疏密'}</li>
          <li>03 开始生成</li>
        </ol>
        <img className="w-full rounded-xl" src={'https://img-oss.kkfapiao.com/pdftools/design/assets/pod/preview/' + tool.slug + '.webp'} alt={tool.title} />
        <h3>{headline}</h3>
        <p>{printDesign ? '无需上传，描述题材与风格（也可选灵感题材），一键生成可商用的原创印花设计稿' : tool.help}</p>
      </div>
    );
  }
  const fields = allSchemaFields(tool);
  const fieldCount = fields.length;
  const conditionalCount = fields.filter((field) => field.visibleWhen || field.disabledWhen).length;
  const multiCount = fields.filter((field) => field.multiple).length;
  const aiCount = fields.filter((field) => field.aiWrite).length;
  const samples = tool.uploads.flatMap((slot) => slot.samples).slice(0, 6);
  const featureItems = [
    {
      title: '素材上传位',
      description: tool.uploads.length
        ? `提供 ${tool.uploads.length} 个上传区：${tool.uploads.map((slot) => slot.label).join('、')}，支持本地上传与推荐示例。`
        : '本工具无需上传素材，直接填写参数即可。',
    },
    {
      title: '源站表单字段',
      description: fieldCount
        ? `按目标站还原 ${tool.sections.length} 个配置分区、${fieldCount} 项字段，选项与默认值逐项对齐。`
        : '按目标站保留精简检测入口，上传素材后即可检查配置。',
    },
    {
      title: '统一的货觉AI工作台',
      description: '沿用左侧配置、右侧预览的壳层与提交栏，不切换到独立页面。',
    },
  ];
  const workflow = tool.uploads.length
    ? ['上传素材', '调整配置', '检查配置']
    : ['填写配置', '检查参数', '查看预览'];

  return (
    <div className="source-tool-guide schema-guide">
      <div className="source-tool-guide-intro">
        <div className="source-tool-guide-heading">
          <div>
            <h2>{tool.title}</h2>
            <p>{tool.help}</p>
          </div>
        </div>
      </div>

      <Card className="source-tool-guide-card">
        <CardHeader className="gap-1">
          <CardTitle className="text-sm">功能特点</CardTitle>
          <p className="m-0 text-xs leading-5 text-muted-foreground">
            在左侧完成素材与参数配置，当前页面只保存本地交互状态。
          </p>
        </CardHeader>
        <CardContent className="source-tool-guide-features">
          {featureItems.map((item, index) => (
            <article key={item.title}>
              <div className="source-tool-guide-feature-icon">
                {index === 2 ? <LockKeyhole aria-hidden="true" /> : <CheckCircle2 aria-hidden="true" />}
              </div>
              <h4>{item.title}</h4>
              <p>{item.description}</p>
            </article>
          ))}
        </CardContent>
      </Card>

      {tool.examples && tool.examples.length > 0 && (
        <Card className="source-tool-guide-card">
          <CardHeader className="gap-1">
            <CardTitle className="text-sm">效果示例</CardTitle>
            <p className="m-0 text-xs leading-5 text-muted-foreground">目标站原图与成品对照，仅作功能示意。</p>
          </CardHeader>
          <CardContent className="schema-guide-examples">
            {tool.examples.map((example) => (
              <figure key={example.name}>
                <div className="schema-guide-example-pair">
                  <img src={example.before} alt={`原图：${example.name}`} loading="lazy" />
                  <img src={example.after} alt={`成品：${example.name}`} loading="lazy" />
                </div>
                <figcaption>{example.name}</figcaption>
              </figure>
            ))}
          </CardContent>
        </Card>
      )}

      {samples.length > 0 && (
        <Card className="source-tool-guide-card">
          <CardHeader className="gap-1">
            <CardTitle className="text-sm">示例素材</CardTitle>
            <p className="m-0 text-xs leading-5 text-muted-foreground">
              来自目标站推荐示例，可在左侧上传区一键带入本地配置。
            </p>
          </CardHeader>
          <CardContent className="schema-guide-samples">
            {samples.map((sample) => (
              <figure key={`${sample.name}-${sample.url}`}>
                <img src={sample.url} alt={sample.name} loading="lazy" />
                <figcaption>{sample.name}</figcaption>
              </figure>
            ))}
          </CardContent>
        </Card>
      )}

      <Card className="source-tool-guide-card">
        <CardHeader className="gap-1">
          <CardTitle className="text-sm">本地配置范围</CardTitle>
          <p className="m-0 text-xs leading-5 text-muted-foreground">
            条件字段 {conditionalCount} 项 · 多选字段 {multiCount} 项 · AI 帮写 {aiCount} 项 · 上传位 {tool.uploads.length} 个
          </p>
        </CardHeader>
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
        <AlertDescription>
          生成按钮只做本地配置校验，不创建任务、不调用模型，也不会产生积分或伪造结果。
        </AlertDescription>
      </Alert>
    </div>
  );
}

function SchemaOutput({ tool }: { tool: SchemaTool }) {
  const [activeTab, setActiveTab] = useState<'demo' | 'results'>('demo');
  return (
    <OutputTabsPane
      compact={tool.slug === 'pattern-extract' || tool.slug === 'allover-extract'}
      demoLabel={(['pattern-extract', 'allover-extract'] as string[]).includes(tool.slug) ? 'AI创作结果' : undefined}
      resultLabel={(['pattern-extract', 'allover-extract'] as string[]).includes(tool.slug) ? '教程视频' : undefined}
      value={activeTab}
      onChange={setActiveTab}
      generationCount={0}
      demo={<SchemaToolGuide tool={tool} />}
      results={<ToolEmptyState title="效果图预览" desc={`${tool.title}尚未生成内容。完成左侧配置后，可在此查看结果。`} />}
    />
  );
}

export function SchemaToolWorkspace(props: { config: SourceToolConfig; tool: SchemaTool }) {
  if (props.tool.slug === 'lookbook') {
    return <RealTryon tool={props.tool}><SchemaOutput tool={props.tool} /></RealTryon>;
  }
  if (['real-tryon', 'swap-model', 'face-swap', 'scene-swap', 'garment-set', 'scene-match', 'set-fission', 'garment-recolor', 'body-adjust', 'change-pose', 'camera-lens', 'shoe-tryon', 'exclusive-shoot'].includes(props.tool.slug)) return <RealTryon tool={props.tool} />;
  return <GenericWorkspace {...props} />;
}

function GenericWorkspace({ config, tool }: { config: SourceToolConfig; tool: SchemaTool }) {
  const state = useSchemaToolState(tool);
  const [resetKey, setResetKey] = useState(0);
  const onReset = () => {
    state.reset();
    setResetKey((key) => key + 1);
  };

  const onGenerate = () => {
    const valid = state.generate();
    if (!valid) {
      const invalid = document.querySelector<HTMLElement>('.schema-form [data-invalid="true"]');
      invalid?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      invalid?.querySelector<HTMLElement>('input, textarea, button, [role="combobox"]')?.focus();
    }
  };

  return (
    <SplitPanel
      title={config.name}
      showTitle={false}
      paneWidth={['print-crop', 'pattern-extract', 'allover-extract'].includes(tool.slug) ? 420 : undefined}
      className="source-tool-workspace schema-tool-workspace"
      pane={(
        <SchemaToolForm
          tool={tool}
          values={state.values}
          images={state.images}
          errors={state.errors}
          checked={state.checked}
          canSubmit={state.canSubmit}
          submitting={state.submitting}
          missingSteps={state.missingSteps}
          resetKey={resetKey}
          onChange={state.setValue}
          onFiles={state.addFiles}
          onSample={state.addSample}
          onPickLibrary={state.selectLibraryImage}
          onRemove={state.removeImage}
          onMove={state.moveImage}
          onReset={onReset}
          onGenerate={onGenerate}
        />
      )}
    >
      <SchemaOutput tool={tool} />
    </SplitPanel>
  );
}
