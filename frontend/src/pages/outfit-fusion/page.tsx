import { useState } from 'react';

import {
  STUDIO_PENDING_NOTICE,
  STUDIO_UNIT_CREDITS,
  StudioForm,
  StudioHeader,
  StudioPendingNotice,
  StudioSubmitBar,
  evaluateStudioForm,
  imagesOfValue,
  recordOfValue,
  useStudioForm,
} from '../../components/studio';
import { PAGE_HELP, PAGE_TITLE, SECTIONS } from './constants';

export function OutfitFusionPage() {
  const form = useStudioForm(SECTIONS);
  const [submitted, setSubmitted] = useState(false);
  const evaluation = evaluateStudioForm(SECTIONS, form.values);
  const output = recordOfValue(form.values.output);
  const count = output.count ?? '1';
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
    <div className="mx-auto grid w-full max-w-[760px] gap-4 py-4">
      <StudioHeader
        title={PAGE_TITLE}
        help={PAGE_HELP}
        onReset={() => {
          form.reset();
          setSubmitted(false);
        }}
      />
      <StudioPendingNotice />
      <StudioForm
        sections={SECTIONS}
        values={form.values}
        onChange={form.setValue}
        addFiles={form.addFiles}
        removeImage={form.removeImage}
      />
      {submitted ? (
        <p role="status" className="m-0 text-xs text-[color:var(--text-desc)]">
          {STUDIO_PENDING_NOTICE}，本次未创建任务、未扣积分。
        </p>
      ) : null}
      <StudioSubmitBar
        hint={hint}
        count={count}
        unitCredits={STUDIO_UNIT_CREDITS}
        disabled={!evaluation.ok}
        onSubmit={() => setSubmitted(true)}
      />
    </div>
  );
}
