import { useState } from 'react';
import { OutputTabsPane } from '~/components/OutputTabsPane';
import { SplitPanel } from '~/components/SplitPanel';
import { ToolEmptyState } from '~/components/ToolEmptyState';
import { AiEditForm } from './AiEditForm';
import { AiEditGuide } from './AiEditGuide';
import { useAiEditState } from './ai-edit-hooks';
import type { SourceToolConfig } from './types';

export function AiEditWorkspace({ config }: { config: SourceToolConfig }) {
  const edit = useAiEditState();
  const [activeTab, setActiveTab] = useState<'demo' | 'results'>('demo');

  return (
    <SplitPanel
      title={config.name}
      showTitle={false}
      paneWidth={432}
      className="source-tool-workspace profile-photo-workspace ai-edit-workspace"
      pane={(
        <AiEditForm
          state={edit.state}
          errors={edit.errors}
          checked={edit.checked}
          missingSteps={edit.missingSteps}
          totalImages={edit.totalImages}
          totalPoints={edit.totalPoints}
          onReset={edit.reset}
          onGenerate={edit.generate}
          onAddImages={edit.addImages}
          onSelectSample={edit.selectSample}
          onRemoveImage={edit.removeImage}
          onSetBrief={edit.setBrief}
          onSetAspect={edit.setAspect}
          onSetQuantity={edit.setQuantity}
          onSetModelKey={edit.setModelKey}
          onSetResolution={edit.setResolution}
        />
      )}
    >
      <div className="profile-photo-result-pane">
        <OutputTabsPane
          value={activeTab}
          onChange={setActiveTab}
          generationCount={0}
          demo={<AiEditGuide />}
          results={<ToolEmptyState title="效果图预览" desc={`${config.name}尚未生成内容。完成左侧配置后，可在此查看结果。`} />}
        />
      </div>
    </SplitPanel>
  );
}
