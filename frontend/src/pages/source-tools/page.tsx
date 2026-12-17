import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '~/ui';
import { OutputTabsPane } from '~/components/OutputTabsPane';
import { SplitPanel } from '~/components/SplitPanel';
import { SOURCE_TOOL_MAP } from './constants';
import { SourceToolForm, SourceToolGuide, SourceToolResult } from './components';
import { useSourceToolState } from './hooks';
import { IdPhotoWorkspace } from './IdPhotoWorkspace';
import { ProfilePhotoWorkspace } from './ProfilePhotoWorkspace';
import { AiEditWorkspace } from './AiEditWorkspace';
import { SchemaToolWorkspace } from './SchemaToolWorkspace';
import { getSchemaTool } from './tool-schema';
import type { SourceToolConfig } from './types';

export function SourceToolPage() {
  const { slug = '' } = useParams();
  const navigate = useNavigate();
  const config = SOURCE_TOOL_MAP.get(slug);

  if (!config) {
    return <main className="source-tool-not-found"><h1>找不到这个工具</h1><p>返回工具目录，选择其他创作方式。</p><Button onClick={() => navigate('/workbench')}>返回工作台</Button></main>;
  }

  if (config.slug === 'ai-edit') return <AiEditWorkspace key={config.slug} config={config} />;
  if (config.slug === 'profile-photo') return <ProfilePhotoWorkspace key={config.slug} config={config} />;
  if (config.slug === 'id-photo') return <IdPhotoWorkspace key={config.slug} config={config} />;

  const schema = getSchemaTool(config.slug);
  if (schema) return <SchemaToolWorkspace key={config.slug} config={config} tool={schema} />;

  return <SourceToolWorkspace key={config.slug} config={config} />;
}

function SourceToolWorkspace({ config }: { config: SourceToolConfig }) {
  const state = useSourceToolState(config);
  const onGenerate = () => {
    const valid = state.generate();
    if (!valid) {
      const field = document.querySelector<HTMLElement>('[data-invalid="true"]');
      field?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      field?.querySelector<HTMLElement>('input,textarea,button,[role="combobox"]')?.focus();
    }
  };

  return (
    <SplitPanel
      title={config.name}
      paneWidth={432}
      className="source-tool-workspace"
      pane={<SourceToolForm
        config={config}
        values={state.values}
        errors={state.errors}
        checked={state.checked}
        canSubmit={state.canSubmit}
        submitting={state.submitting}
        resetKey={state.resetKey}
        onChange={state.setValue}
        onGenerate={onGenerate}
        images={state.images}
        onFiles={state.addFiles}
        onRemove={state.removeImage}
      />}
    >
      <OutputTabsPane
        value={state.activeTab}
        onChange={state.setActiveTab}
        generationCount={0}
        demo={<SourceToolGuide config={config} values={state.values} onChange={state.setValue} />}
        demoLabel={config.portraitThemePicker ? '主题库' : undefined}
        results={<SourceToolResult config={config} />}
      />
    </SplitPanel>
  );
}
