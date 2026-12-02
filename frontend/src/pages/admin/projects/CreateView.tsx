import { ProjectFormDrawer } from './ProjectFormDrawer';
import type { AdminProject, Project } from './types';

export function CreateView({
  open,
  onClose,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: (project: Project, mode: 'create' | 'update') => void;
}) {
  return <ProjectFormDrawer open={open} editing={null} onClose={onClose} onSaved={onSaved} />;
}

export type { AdminProject };
