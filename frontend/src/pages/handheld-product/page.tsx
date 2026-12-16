
import {
  STUDIO_UNIT_CREDITS,
  StudioWorkspace,
  evaluateStudioForm,
  imagesOfValue,
  useStudioForm,
} from '../../components/studio';
import { MODE_HINT, PAGE_HELP, PAGE_TITLE, SECTIONS } from './constants';

export function HandheldProductPage() {
  const form = useStudioForm(SECTIONS);
  const evaluation = evaluateStudioForm(SECTIONS, form.values);
  const count = '1';
  const products = imagesOfValue(form.values.product).length;
  const mode = typeof form.values.mode === 'string' ? form.values.mode : 'smart';

  const hint =
    products === 0
      ? '请添加手持商品，并将用途设为「商品」；请先上传商品图'
      : !evaluation.ok
        ? '请完成：' + evaluation.missing.join('、')
        : MODE_HINT[mode];

  return (
    <StudioWorkspace
      title={PAGE_TITLE}
      help={PAGE_HELP}
      sections={SECTIONS}
      values={form.values}
      onChange={form.setValue}
      addFiles={form.addFiles}
      removeImage={form.removeImage}
      hint={hint}
      count={count}
      unitCredits={STUDIO_UNIT_CREDITS}
      submitDisabled={!evaluation.ok}
    />
  );
}
