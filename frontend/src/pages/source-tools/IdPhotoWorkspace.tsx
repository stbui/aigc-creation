import { useState } from 'react';
import { OutputTabsPane } from '~/components/OutputTabsPane';
import { SplitPanel } from '~/components/SplitPanel';
import { ToolEmptyState } from '~/components/ToolEmptyState';
import { IdPhotoForm } from './IdPhotoForm';
import { IdPhotoGuide } from './IdPhotoGuide';
import { useIdPhotoState } from './id-photo-hooks';
import type { SourceToolConfig } from './types';

export function IdPhotoWorkspace({ config }: { config: SourceToolConfig }) {
  const photo = useIdPhotoState();
  const [activeTab, setActiveTab] = useState<'demo' | 'results'>('demo');

  return (
    <SplitPanel
      title={config.name}
      showTitle={false}
      paneWidth={432}
      className="source-tool-workspace profile-photo-workspace id-photo-workspace"
      pane={(
        <IdPhotoForm
          state={photo.state}
          errors={photo.errors}
          checked={photo.checked}
          missingSteps={photo.missingSteps}
          totalImages={photo.totalImages}
          totalPoints={photo.totalPoints}
          onReset={photo.reset}
          onGenerate={photo.generate}
          onAddPortrait={photo.addPortrait}
          onSelectSample={photo.selectSample}
          onRemovePortrait={photo.removePortrait}
          onSetSize={photo.setSize}
          onSetBg={photo.setBg}
          onSetExtra={photo.setExtra}
          onSetQuantity={photo.setQuantity}
        />
      )}
    >
      <div className="profile-photo-result-pane">
        <OutputTabsPane
          value={activeTab}
          onChange={setActiveTab}
          generationCount={0}
          demo={<IdPhotoGuide />}
          results={<ToolEmptyState title="效果图预览" desc={`${config.name}尚未生成内容。完成左侧配置后，可在此查看结果。`} />}
        />
      </div>
    </SplitPanel>
  );
}
