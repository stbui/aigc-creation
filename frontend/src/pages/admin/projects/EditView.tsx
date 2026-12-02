import { ProjectFormDrawer } from './ProjectFormDrawer';
import type { AdminProject, Project } from './types';
import type { ProjectFormValues } from './ProjectFormFields';

export function EditView({
  open,
  editing,
  onClose,
  onSaved,
  onSubmit,
}: {
  open: boolean;
  editing: AdminProject | null;
  onClose: () => void;
  onSaved: (project: Project, mode: 'create' | 'update') => void;
  onSubmit: (values: ProjectFormValues, editing: AdminProject) => Promise<Project | null>;
}) {
  return <ProjectFormDrawer open={open} editing={editing} onClose={onClose} onSaved={onSaved} onSubmit={onSubmit} />;
}
