import { useState } from 'react';
import { OutputTabsPane } from '~/components/OutputTabsPane';
import { SplitPanel } from '~/components/SplitPanel';
import { ToolEmptyState } from '~/components/ToolEmptyState';
import { ProfilePhotoForm } from './ProfilePhotoForm';
import { ProfilePhotoGuide } from './ProfilePhotoGuide';
import { ProfileStyleLibrary } from './ProfileStyleLibrary';
import { useProfilePhotoState } from './profile-photo-hooks';
import type { SourceToolConfig } from './types';

export function ProfilePhotoWorkspace({ config }: { config: SourceToolConfig }) {
  const photo = useProfilePhotoState();
  const [activeTab, setActiveTab] = useState<'demo' | 'results'>('demo');

  return (
    <SplitPanel
      title={config.name}
      showTitle={false}
      paneWidth={432}
      className="source-tool-workspace profile-photo-workspace"
      pane={(
        <ProfilePhotoForm
          state={photo.state}
          errors={photo.errors}
          checked={photo.checked}
          missingSteps={photo.missingSteps}
          totalImages={photo.totalImages}
          totalPoints={photo.totalPoints}
          onOpenLibrary={() => photo.setLibraryOpen(true)}
          onReset={photo.reset}
          onGenerate={photo.generate}
          onAddPortrait={photo.addPortrait}
          onSelectSample={photo.selectSample}
          onRemovePortrait={photo.removePortrait}
          onAddRefs={photo.addRefs}
          onRemoveRef={photo.removeRef}
          onToggleStyle={photo.toggleStyle}
          onToggleFrame={photo.toggleFrame}
          onToggleBg={photo.toggleBg}
          onSetExtra={photo.setExtra}
          onSetAspect={photo.setAspect}
          onSetQuantity={photo.setQuantity}
          onSetModelKey={photo.setModelKey}
          onSetResolution={photo.setResolution}
        />
      )}
    >
      <div className="profile-photo-result-pane">
        <OutputTabsPane
          value={activeTab}
          onChange={setActiveTab}
          generationCount={0}
          demo={<ProfilePhotoGuide />}
          results={<ToolEmptyState title="效果图预览" desc={`${config.name}尚未生成内容。完成左侧配置后，可在此查看结果。`} />}
        />
        {photo.libraryOpen && (
          <div className="profile-style-library-shell">
            <ProfileStyleLibrary
              selected={photo.state.styles}
              onChange={photo.setStyles}
              onClose={() => photo.setLibraryOpen(false)}
            />
          </div>
        )}
      </div>
    </SplitPanel>
  );
}
