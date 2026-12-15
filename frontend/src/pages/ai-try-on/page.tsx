import { useMemo, useState } from 'react';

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
import type { StudioSection, StudioUploadField } from '../../components/studio';
import { CATEGORY_OPTIONS, PAGE_HELP, PAGE_TITLE, SECTIONS } from './constants';

export function AiTryOnPage() {
  const form = useStudioForm(SECTIONS);
  const [submitted, setSubmitted] = useState(false);
  const evaluation = evaluateStudioForm(SECTIONS, form.values);
  const output = recordOfValue(form.values.output);
  const count = output.count ?? '1';
  const products = imagesOfValue(form.values.product).length;
  const category =
    CATEGORY_OPTIONS.find((option) => option.value === form.values.category)?.label ?? '包包';

  /** 02 区标题与上传标签随商品品类联动（docs/007 5.1）。 */
  const sections = useMemo<StudioSection[]>(
    () =>
      SECTIONS.map((section) =>
        section.id === 'product'
          ? {
              ...section,
              title: '上传' + category + '商品图',
              fields: section.fields.map((field) =>
                field.kind === 'upload'
                  ? ({ ...field, label: '上传' + category + '商品图' } as StudioUploadField)
                  : field,
              ),
            }
          : section,
      ),
    [category],
  );

  const hint =
    products === 0
      ? '请添加上传' + category + '商品图，并将用途设为「商品」；请先上传商品图'
      : !evaluation.ok
        ? '请完成：' + evaluation.missing.join('、')
        : '商品图与模特设置已就绪。';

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
        sections={sections}
        values={form.values}
        onChange={form.setValue}
        addFiles={form.addFiles}
        removeImage={(name: string, id: string) => form.removeImage(name, id)}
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
