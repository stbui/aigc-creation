/** 创作表单共用层唯一取用入口。 */

export { STUDIO_RATIO_OPTIONS, STUDIO_PHOTO_CONTROL_GROUPS, STUDIO_UNIT_CREDITS } from './constants';
export { StudioForm, StudioSubmitBar } from './form';
export { StudioWorkspace, type StudioWorkspaceProps } from './workspace';
export { PillGroup, MultiPillGroup, RatioGrid, StudioFieldView } from './fields';
export {
  countOf,
  creditsOf,
  evaluateStudioForm,
  imagesOfValue,
  isValidNumberText,
  recordOfValue,
  stringsOfValue,
  validateUploadFiles,
} from './logic';
export { useStudioForm, type StudioFormApi } from './useStudioForm';
export type {
  StudioEvaluation,
  StudioField,
  StudioFormState,
  StudioImage,
  StudioOption,
  StudioSection,
  StudioSwatchOption,
  StudioUploadField,
  StudioValue,
  StudioValues,
} from './types';
