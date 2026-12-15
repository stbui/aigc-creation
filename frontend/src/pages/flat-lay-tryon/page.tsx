import { useState } from 'react';

import {
  STUDIO_UNIT_CREDITS,
  StudioWorkspace,
  evaluateStudioForm,
  imagesOfValue,
  recordOfValue,
  useStudioForm,
} from '../../components/studio';
import { PAGE_HELP, PAGE_TITLE, SECTIONS } from './constants';

export function FlatLayTryOnPage() {
  const form = useStudioForm(SECTIONS);
  const [submitted, setSubmitted] = useState(false);
  const evaluation = evaluateStudioForm(SECTIONS, form.values);
  const output = recordOfValue(form.values.output);
  const count = output.count ?? '1';
  const models = imagesOfValue(form.values.model).length;
  const garments =
    imagesOfValue(form.values.top).length + imagesOfValue(form.values.bottom).length;

  const hint =
    garments === 0
      ? '请先上传商品图'
      : models === 0
        ? '请添加选择模特参考图，并将用途设为「人物」'
        : !evaluation.ok
          ? '请完成：' + evaluation.missing.join('、')
          : '平铺图与模特参考图已就绪。';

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
      submitted={submitted}
      onSubmit={() => setSubmitted(true)}
      onReset={() => {
        form.reset();
        setSubmitted(false);
      }}
    />
  );
}
