import { ProjectFormDrawer } from './ProjectFormDrawer';
import type { AdminProject, Project } from './types';

export function EditView({
  open,
  editing,
  onClose,
  onSaved,
}: {
  open: boolean;
  editing: AdminProject | null;
  onClose: () => void;
  onSaved: (project: Project, mode: 'create' | 'update') => void;
}) {
  return <ProjectFormDrawer open={open} editing={editing} onClose={onClose} onSaved={onSaved} />;
}
