
import {
  STUDIO_UNIT_CREDITS,
  StudioWorkspace,
  evaluateStudioForm,
  imagesOfValue,
  useStudioForm,
} from '../../components/studio';
import { PAGE_HELP, PAGE_TITLE, SECTIONS } from './constants';

export function ModelImagePage() {
  const form = useStudioForm(SECTIONS);
  const evaluation = evaluateStudioForm(SECTIONS, form.values);
  const count = '1';
  const references = imagesOfValue(form.values.reference).length;
  const brief = typeof form.values.brief === 'string' ? form.values.brief.trim() : '';

  const hint =
    references === 0
      ? '请先上传商品图'
      : brief.length === 0
        ? '请填写文本描述后再生成'
        : !evaluation.ok
          ? '请完成：' + evaluation.missing.join('、')
          : '参考图与描述已就绪。';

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
