/** 创作表单共用层（后端未接入的一期页面）唯一取用入口。 */

export { STUDIO_RATIO_OPTIONS, STUDIO_PHOTO_CONTROL_GROUPS, STUDIO_PENDING_NOTICE, STUDIO_UNIT_CREDITS } from './constants';
export { StudioForm, StudioHeader, StudioPendingNotice, StudioSubmitBar } from './form';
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
