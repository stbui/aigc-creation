
import {
  STUDIO_UNIT_CREDITS,
  StudioWorkspace,
  evaluateStudioForm,
  imagesOfValue,
  useStudioForm,
} from '../../components/studio';
import { PAGE_HELP, PAGE_TITLE, SECTIONS } from './constants';

export function OutfitFusionPage() {
  const form = useStudioForm(SECTIONS);
  const evaluation = evaluateStudioForm(SECTIONS, form.values);
  const count = '1';
  const outfits = imagesOfValue(form.values.outfit).length;
  const brief = typeof form.values.brief === 'string' ? form.values.brief.trim() : '';

  const hint =
    outfits === 0
      ? '请添加上传搭配图，并将用途设为「商品」；请先上传商品图'
      : brief.length === 0
        ? '请填写融合描述后再生成'
        : !evaluation.ok
          ? '请完成：' + evaluation.missing.join('、')
          : '搭配图与融合描述已就绪。';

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
