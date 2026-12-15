import { InputPane } from './InputPane';
import { Overlays } from './Overlays';
import { ResultPane } from './ResultPane';
import { SplitPanel } from './components';
import { PAGE_TITLE } from './constants';
import { useVirtualTryon } from './hooks';

export function VirtualTryonPage() {
  const controller = useVirtualTryon();

  return (
    <SplitPanel
      title={PAGE_TITLE}
      pane={<InputPane controller={controller} />}
      overlays={<Overlays controller={controller} />}
    >
      <ResultPane controller={controller} />
    </SplitPanel>
  );
}

