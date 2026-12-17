import './loading.css';

function blocks(count: number, name: string) {
  return Array.from({ length: count }, (_, index) => (
    <span key={index} aria-hidden="true" className={`designLoading_${name}`} />
  ));
}

export function DesignSkeleton({ message = '正在打开平面设计' }: { message?: string }) {
  return (
    <div className="designLoading" data-testid="design-workbench-skeleton" role="status" aria-busy="true" aria-label={message}>
      <div className="designLoading_bar">{blocks(3, 'pill')}</div>
      <div className="designLoading_rails">{blocks(7, 'tool')}</div>
      <div className="designLoading_templates">{blocks(1, 'search')}{blocks(8, 'card')}</div>
      <div className="designLoading_workarea">{blocks(1, 'poster')}</div>
      <div className="designLoading_properties">{blocks(2, 'field')}{blocks(1, 'image')}{blocks(12, 'edit')}</div>
    </div>
  );
}
