import { ProjectFormDrawer } from './ProjectFormDrawer';
import type { AdminProject, Project } from './types';
import type { ProjectFormValues } from './ProjectFormFields';

export function CreateView({
  open,
  onClose,
  onSaved,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: (project: Project, mode: 'create' | 'update') => void;
  onSubmit: (values: ProjectFormValues, editing: null) => Promise<Project | null>;
}) {
  return <ProjectFormDrawer open={open} editing={null} onClose={onClose} onSaved={onSaved} onSubmit={onSubmit} />;
}

export type { AdminProject };
