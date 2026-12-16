import { useMemo } from 'react';

import {
  STUDIO_UNIT_CREDITS,
  StudioWorkspace,
  evaluateStudioForm,
  imagesOfValue,
  stringsOfValue,
  useStudioForm,
} from '../../components/studio';
import type { StudioSection, StudioValues } from '../../components/studio';
import {
  CAMERA_OPTIONS,
  GESTURE_OPTIONS,
  PAGE_HELP,
  PAGE_TITLE,
  SECTIONS,
  labelOf,
} from './constants';

/** 机位 × 手势 组合：全组合取笛卡尔积，一一配对按顺序对齐。 */
export function poseCombos(values: StudioValues): string[] {
  const cameras = stringsOfValue(values.camera);
  const gestures = stringsOfValue(values.gesture);
  if (cameras.length === 0 || gestures.length === 0) return [];
  if (values.combine === 'pair') {
    const size = Math.max(cameras.length, gestures.length);
    return Array.from({ length: size }, (_, index) => {
      const camera = cameras[index] ?? cameras[cameras.length - 1];
      const gesture = gestures[index] ?? gestures[gestures.length - 1];
      return labelOf(CAMERA_OPTIONS, camera) + ' · ' + labelOf(GESTURE_OPTIONS, gesture);
    });
  }
  const combos: string[] = [];
  for (const camera of cameras) {
    for (const gesture of gestures) {
      combos.push(labelOf(CAMERA_OPTIONS, camera) + ' · ' + labelOf(GESTURE_OPTIONS, gesture));
    }
  }
  return combos;
}

function ComboPreview({ values }: { values: StudioValues }) {
  const combos = useMemo(() => poseCombos(values), [values]);
  const outfits = imagesOfValue(values.outfits).length;
  const perOutfit = combos.length;
  const visible = combos.slice(0, 6);

  return (
    <div className="grid gap-1.5 rounded-lg bg-[var(--surface-4)] p-3 text-xs text-[var(--alp-text-7)]">
      <span className="font-medium text-foreground">组合预览</span>
      <span data-testid="pose-combo-summary">
        共 {perOutfit} 组 / 每款；{outfits} 款合计 {perOutfit * outfits} 张
      </span>
      {visible.length > 0 ? (
        <ul className="m-0 grid list-none gap-1 p-0">
          {visible.map((combo) => (
            <li key={combo}>· {combo}</li>
          ))}
          {combos.length > visible.length ? <li>…… 其余 {combos.length - visible.length} 组</li> : null}
        </ul>
      ) : (
        <span>选择机位与手势后显示组合</span>
      )}
    </div>
  );
}

export function ModelShootPage() {
  const form = useStudioForm(SECTIONS);
  const modelMode = typeof form.values.model === 'string' ? form.values.model : '';
  const sections = useMemo<StudioSection[]>(
    () =>
      SECTIONS.map((section) =>
        section.id === 'model'
          ? {
              ...section,
              fields: section.fields.filter((field) => {
                if (field.name === 'modelImage') return modelMode === 'upload';
                if (field.name === 'designNote') return modelMode === 'design';
                return true;
              }),
            }
          : section,
      ),
    [modelMode],
  );
  const evaluation = evaluateStudioForm(sections, form.values);
  const count = '1';
  const outfits = imagesOfValue(form.values.outfits).length;
  const groups = poseCombos(form.values).length;
  const quantity = Number.parseInt(count, 10) || 0;

  const hint =
    outfits === 0
      ? '请先上传商品图'
      : !evaluation.ok
        ? '请完成：' + evaluation.missing.join('、')
        : '张数计算：' + outfits + ' 款 × ' + groups + ' 组 × ' + quantity + ' 张 = ' + outfits * groups * quantity + ' 张';

  return (
    <StudioWorkspace
      title={PAGE_TITLE}
      help={PAGE_HELP}
      sections={sections}
      values={form.values}
      onChange={form.setValue}
      addFiles={form.addFiles}
      removeImage={form.removeImage}
      extras={{ pose: <ComboPreview values={form.values} /> }}
      hint={hint}
      count={count}
      unitCredits={STUDIO_UNIT_CREDITS}
      submitDisabled={!evaluation.ok}
    />
  );
}
