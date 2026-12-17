import { describe, expect, it } from 'vitest';
import {
  OUTPUT_KEYS,
  allSchemaFields,
  applyCascadeReset,
  applyRatioPreset,
  createSchemaValues,
  filterFieldOptions,
  resolvePoints,
  schemaTotalImages,
  validateSchema,
} from '../schema-logic';
import { SCHEMA_TOOL_MAP } from '../tool-schema';

const TARGET_SLUGS = [
  'real-tryon', 'swap-model', 'face-swap', 'scene-swap', 'garment-set', 'lookbook', 'scene-match',
  'set-fission', 'garment-recolor', 'body-adjust', 'change-pose', 'camera-lens', 'shoe-tryon',
  'print-crop', 'pattern-extract', 'allover-extract', 'material-bond', 'seamless-pattern', 'print-design',
  'skin-design', 'fulfillment-art', 'image-variant', 'style-transfer', 'local-replace', 'print-mockup',
  'smart-cutout', 'product-main', 'targeted-replace', 'product-size', 'scene-image', 'pod-title',
  'print-ip-check', 'multi-image-fusion', 'photo-style-transfer', 'lineart-studio', 'product-explode',
  'product-pile', 'pre-check', 'ai-cutout', 'logo-design', 'smart-layout', 'white-bg-pro',
  'hand-foot-repair', 'garment-repair', 'shoe-repair', 'lossless-resize', 'text-retouch', 'eraser-pen',
  'image-translate-pro',
];

describe('target form schema coverage', () => {
  it('covers all 49 target tools with unique field ids and valid defaults', () => {
    expect(Object.keys(SCHEMA_TOOL_MAP).sort()).toEqual([...TARGET_SLUGS].sort());
    for (const slug of TARGET_SLUGS) {
      const tool = SCHEMA_TOOL_MAP[slug];
      expect(tool.slug).toBe(slug);
      expect(tool.title.length).toBeGreaterThan(0);
      const ids = new Set<string>();
      for (const section of tool.sections) {
        expect(section.fields.length).toBeGreaterThan(0);
        for (const field of section.fields) {
          expect(field.id).toBeTruthy();
          expect(field.label.length).toBeGreaterThan(0);
          expect(ids.has(field.id)).toBe(false);
          ids.add(field.id);
          if (['pills', 'tabs', 'cards', 'tiles', 'swatches', 'langs', 'ratio'].includes(field.kind)) {
            const labels = (field.options ?? []).map((option) => option.label);
            expect(labels.length).toBeGreaterThan(0);
            expect(new Set(labels).size).toBe(labels.length);
            const defaults = Array.isArray(field.defaultValue)
              ? field.defaultValue
              : field.defaultValue !== undefined ? [field.defaultValue] : [];
            for (const value of defaults) expect(labels).toContain(value);
          }
        }
      }
      const values = createSchemaValues(tool);
      expect(Object.keys(values).length).toBeGreaterThan(0);
    }
  });

  it('keeps the source form signatures that were verified against the target pages', () => {
    const realTryon = SCHEMA_TOOL_MAP['real-tryon'];
    expect(realTryon.uploads.map((slot) => slot.label)).toEqual(['真人服饰图', '模特图']);
    expect(allSchemaFields(realTryon).some((field) => field.label === '专业摄影控制（机位 / 景别 / 布光 / 镜头 / 景深 / 背景）')).toBe(false);
    expect(allSchemaFields(realTryon).filter((field) => field.label === '机位角度')[0].options?.map((o) => o.label)).toEqual([
      '沿用主图', '跟参考图', '平视', '略俯拍', '正俯拍', '仰拍', '低角度特写', '侧拍', '四分之三侧', '过肩视觉', '背面',
    ]);

    const printMockup = SCHEMA_TOOL_MAP['print-mockup'];
    const fields = allSchemaFields(printMockup);
    expect(fields.find((field) => field.label === '承印品类')?.defaultValue).toEqual(['T恤', '马克杯', '抱枕']);
    expect(fields.find((field) => field.label === '商品底色')?.defaultValue).toEqual(['白色']);
    expect(fields.find((field) => field.label === '承印品类')?.multiple).toBe(true);

    const patternExtract = SCHEMA_TOOL_MAP['pattern-extract'];
    expect(allSchemaFields(patternExtract).map((field) => field.label)).toEqual(['提取方式', '专项品类', '框选印花区域', '分离容差', '输出底色']);

    const textRetouch = SCHEMA_TOOL_MAP['text-retouch'];
    expect(allSchemaFields(textRetouch).find((field) => field.label === '新文字')?.maxLength).toBe(32);
    expect(allSchemaFields(textRetouch).some((field) => field.kind === 'mask')).toBe(true);

    expect(SCHEMA_TOOL_MAP['pod-title'].outputs.count).toEqual({
      label: '生成条数', options: ['4', '6', '8', '10', '12', '16', '20'], defaultValue: '8',
    });
    expect(SCHEMA_TOOL_MAP['image-variant'].outputs.count?.label).toBe('每个裂变方向生成张数');
    expect(SCHEMA_TOOL_MAP['lossless-resize'].outputs.model?.defaultValue).toBe('模型2.5');
    expect(SCHEMA_TOOL_MAP['logo-design'].uploads).toHaveLength(1);
    expect(SCHEMA_TOOL_MAP['logo-design'].uploads[0].visibleWhen).toEqual({ field: 'Logo 风格', values: ['自定义'] });
    expect(SCHEMA_TOOL_MAP['print-design'].uploads).toHaveLength(0);
  });
});

describe('local-only schema validation', () => {
  it('blocks required uploads and releases them once the local preview exists', () => {
    const tool = SCHEMA_TOOL_MAP['real-tryon'];
    const values = createSchemaValues(tool);
    expect(validateSchema(tool, {}, values)['upload-u1']).toContain('真人服饰图');
    const images = {
      u1: [{ id: 'a', name: 'a.png', url: 'blob:a' }],
      u2: [{ id: 'b', name: 'b.png', url: 'blob:b' }],
    };
    expect(Object.keys(validateSchema(tool, images, values))).toEqual([]);
  });

  it('validates multi-image minimums, required picks and text limits', () => {
    const fusion = SCHEMA_TOOL_MAP['multi-image-fusion'];
    expect(fusion.uploads[0].min).toBe(2);
    expect(validateSchema(fusion, { u1: [{ id: 'a', name: 'a.png', url: 'blob:a' }] }, createSchemaValues(fusion))['upload-u1'])
      .toContain('至少添加 2 张');

    const variant = SCHEMA_TOOL_MAP['image-variant'];
    const variantValues = createSchemaValues(variant);
    expect(validateSchema(variant, { u1: [{ id: 'a', name: 'a.png', url: 'blob:a' }] }, variantValues)[allSchemaFields(variant).find((field) => field.label === '裂变方向')!.id])
      .toContain('请选择裂变方向');

    const retouch = SCHEMA_TOOL_MAP['text-retouch'];
    const retouchValues = createSchemaValues(retouch);
    const newText = allSchemaFields(retouch).find((field) => field.label === '新文字')!;
    expect(validateSchema(retouch, { u1: [{ id: 'a', name: 'a.png', url: 'blob:a' }] }, retouchValues)[newText.id]).toContain('新文字');
    retouchValues[newText.id] = '一'.repeat(33);
    expect(validateSchema(retouch, { u1: [{ id: 'a', name: 'a.png', url: 'blob:a' }] }, retouchValues)[newText.id]).toContain('32');
  });

  it('requires at least one product dimension for product-size', () => {
    const tool = SCHEMA_TOOL_MAP['product-size'];
    const values = createSchemaValues(tool);
    const images = { u1: [{ id: 'a', name: 'a.png', url: 'blob:a' }] };
    const errors = validateSchema(tool, images, values);
    expect(Object.values(errors).join(' ')).toContain('长 / 宽 / 高');
    const lengthField = allSchemaFields(tool).find((field) => field.label === '长')!;
    values[lengthField.id] = '30';
    expect(validateSchema(tool, images, values)).toEqual({});
  });

  it('computes local estimates from count, multipliers and model points', () => {
    const tool = SCHEMA_TOOL_MAP['print-mockup'];
    const values = createSchemaValues(tool);
    expect(values[OUTPUT_KEYS.ratio]).toBe('1:1');
    expect(schemaTotalImages(tool, values)).toBe(3);
    values[OUTPUT_KEYS.model] = '模型2.5';
    values[OUTPUT_KEYS.resolution] = '4K';
    expect(resolvePoints(tool, values)).toBe(18);
  });
});

describe('conditional fields and interactions', () => {
  it('switches material-bond uploads and fields with the selected mode', async () => {
    const { isUploadVisible, isFieldVisible, validateSchema } = await import('../schema-logic');
    const tool = SCHEMA_TOOL_MAP['material-bond'];
    const values = createSchemaValues(tool);
    const mode = allSchemaFields(tool).find((field) => field.label === '贴合模式')!;
    const materialSlot = tool.uploads.find((slot) => slot.label === '上传贴合素材图')!;
    const fontSlot = tool.uploads.find((slot) => slot.label === '字体参考图')!;
    const materialOption = allSchemaFields(tool).find((field) => field.label === '素材处理方式')!;
    const textField = allSchemaFields(tool).find((field) => field.label === '文字内容')!;
    expect(isUploadVisible(tool, materialSlot, values)).toBe(true);
    expect(isUploadVisible(tool, fontSlot, values)).toBe(true);
    expect(isFieldVisible(tool, materialOption, values)).toBe(true);
    expect(isFieldVisible(tool, textField, values)).toBe(true);

    values[mode.id] = '文字贴合';
    expect(isUploadVisible(tool, materialSlot, values)).toBe(false);
    expect(isFieldVisible(tool, materialOption, values)).toBe(false);
    expect(isFieldVisible(tool, textField, values)).toBe(true);
    // 隐藏的上传位不参与必填校验
    const errors = validateSchema(tool, { u1: [{ id: 'a', name: 'a.png', url: 'blob:a' }] }, values);
    expect(errors['upload-u2']).toBeUndefined();
    expect(errors[textField.id]).toContain('文字内容');

    values[mode.id] = '图案贴合';
    expect(isFieldVisible(tool, textField, values)).toBe(false);
    const nextErrors = validateSchema(tool, { u1: [{ id: 'a', name: 'a.png', url: 'blob:a' }] }, values);
    expect(nextErrors[textField.id]).toBeUndefined();
    expect(nextErrors[`upload-${fontSlot.id}`]).toBeUndefined();
  });

  it('toggles template upload, category filter and modal-only validation for product-main', async () => {
    const { filterFieldOptions, isUploadVisible, isFieldVisible } = await import('../schema-logic');
    const tool = SCHEMA_TOOL_MAP['product-main'];
    const values = createSchemaValues(tool);
    const source = allSchemaFields(tool).find((field) => field.label === '模板来源')!;
    const category = allSchemaFields(tool).find((field) => field.label === '模板分类')!;
    const cards = allSchemaFields(tool).find((field) => field.label === '选择模板')!;
    const upload = tool.uploads.find((slot) => slot.label === '上传模板图')!;
    expect(isUploadVisible(tool, upload, values)).toBe(false);
    expect(isFieldVisible(tool, category, values)).toBe(true);
    expect(filterFieldOptions(tool, cards, values)).toHaveLength(12);
    values[category.id] = '宫格';
    expect(filterFieldOptions(tool, cards, values).map((option) => option.label)).toEqual(['四宫格', '六宫格']);
    values[source.id] = '自行上传';
    expect(isUploadVisible(tool, upload, values)).toBe(true);
    expect(isFieldVisible(tool, category, values)).toBe(false);
    const { validateSchema } = await import('../schema-logic');
    const errors = validateSchema(tool, { u1: [{ id: 'a', name: 'a.png', url: 'blob:a' }] }, values);
    expect(errors[`upload-${upload.id}`]).toContain('上传模板图');
  });

  it('disables manual canvas size under original ratio and enables presets under free ratio', async () => {
    const { isFieldDisabled, isFieldVisible } = await import('../schema-logic');
    const tool = SCHEMA_TOOL_MAP['lossless-resize'];
    const values = createSchemaValues(tool);
    const ratioMode = allSchemaFields(tool).find((field) => field.label === '画布比例')!;
    const preset = allSchemaFields(tool).find((field) => field.label === '预设尺寸')!;
    const width = allSchemaFields(tool).find((field) => field.label === '宽')!;
    expect(isFieldVisible(tool, preset, values)).toBe(false);
    expect(isFieldDisabled(tool, width, values)).toBe(true);
    values[ratioMode.id] = '自由比例';
    expect(isFieldVisible(tool, preset, values)).toBe(true);
    expect(isFieldDisabled(tool, width, values)).toBe(false);
  });

  it('switches change-pose and style-transfer sub-forms by tab', async () => {
    const { isFieldVisible, isUploadVisible } = await import('../schema-logic');
    const pose = SCHEMA_TOOL_MAP['change-pose'];
    const poseValues = createSchemaValues(pose);
    const mode = allSchemaFields(pose).find((field) => field.label === '参考姿势')!;
    const desc = allSchemaFields(pose).find((field) => field.label === '姿势描述')!;
    const refUpload = pose.uploads.find((slot) => slot.label === '姿势参考图')!;
    expect(isFieldVisible(pose, desc, poseValues)).toBe(false);
    poseValues[mode.id] = '文字换姿';
    expect(isFieldVisible(pose, desc, poseValues)).toBe(true);
    expect(isUploadVisible(pose, refUpload, poseValues)).toBe(false);
    poseValues[mode.id] = '以图换姿';
    expect(isUploadVisible(pose, refUpload, poseValues)).toBe(true);
    expect(isFieldVisible(pose, desc, poseValues)).toBe(false);

    const style = SCHEMA_TOOL_MAP['style-transfer'];
    const styleValues = createSchemaValues(style);
    const source = allSchemaFields(style).find((field) => field.label === '画风来源')!;
    const cards = allSchemaFields(style).find((field) => field.label === '目标画风')!;
    const styleDesc = allSchemaFields(style).find((field) => field.label === '画风描述')!;
    const styleUpload = style.uploads.find((slot) => slot.label === '画风参考图')!;
    expect(isFieldVisible(style, cards, styleValues)).toBe(true);
    expect(isFieldVisible(style, styleDesc, styleValues)).toBe(false);
    styleValues[source.id] = '自定义画风';
    expect(isFieldVisible(style, cards, styleValues)).toBe(false);
    expect(isFieldVisible(style, styleDesc, styleValues)).toBe(true);
    expect(isUploadVisible(style, styleUpload, styleValues)).toBe(true);
  });

  it('enforces maxSelect and exposes a missing-step list', async () => {
    const { schemaMissingSteps } = await import('../schema-logic');
    const tool = SCHEMA_TOOL_MAP['image-variant'];
    const values = createSchemaValues(tool);
    const direction = allSchemaFields(tool).find((field) => field.label === '裂变方向')!;
    expect(direction.maxSelect).toBe(8);
    values[direction.id] = direction.options!.slice(0, 9).map((option) => option.label);
    const images = { u1: [{ id: 'a', name: 'a.png', url: 'blob:a' }] };
    expect(validateSchema(tool, images, values)[direction.id]).toContain('最多选择 8 项');
    values[direction.id] = ['配色裂变'];
    expect(schemaMissingSteps(tool, {}, values)[0]).toBe('请先上传热卖图');
    expect(schemaMissingSteps(tool, images, values)).toEqual([]);
  });

  it('switches pattern-extract, fulfillment-art custom size and body-adjust cards', async () => {
    const { isFieldVisible } = await import('../schema-logic');
    const extract = SCHEMA_TOOL_MAP['pattern-extract'];
    const extractValues = createSchemaValues(extract);
    const mode = allSchemaFields(extract).find((field) => field.label === '提取方式')!;
    const mask = allSchemaFields(extract).find((field) => field.kind === 'mask')!;
    const tolerance = allSchemaFields(extract).find((field) => field.label === '分离容差')!;
    expect(isFieldVisible(extract, mask, extractValues)).toBe(true);
    expect(isFieldVisible(extract, tolerance, extractValues)).toBe(true);
    extractValues[mode.id] = 'AI 智能提取';
    expect(isFieldVisible(extract, mask, extractValues)).toBe(false);
    expect(isFieldVisible(extract, tolerance, extractValues)).toBe(false);

    const art = SCHEMA_TOOL_MAP['fulfillment-art'];
    const artValues = createSchemaValues(art);
    const size = allSchemaFields(art).find((field) => field.label === '成品尺寸')!;
    const width = allSchemaFields(art).find((field) => field.label === '成品宽（mm）')!;
    expect(isFieldVisible(art, width, artValues)).toBe(false);
    artValues[size.id] = '自定义尺寸';
    expect(isFieldVisible(art, width, artValues)).toBe(true);
    expect(validateSchema(art, { u1: [{ id: 'a', name: 'a.png', url: 'blob:a' }] }, artValues)[width.id]).toContain('成品宽');

    const body = SCHEMA_TOOL_MAP['body-adjust'];
    const shape = allSchemaFields(body).find((field) => field.label === '整体身材')!;
    expect(shape.options?.map((option) => option.label)).toEqual(['明显变瘦', '微瘦一档', '微胖一档', '明显变胖', '大码丰满', '超大码']);
    expect(shape.options?.[0].desc).toBe('全身收一到两档，腰腹腿臂同步变细');
    expect(shape.countUnit).toBe('档');
    expect(shape.defaultValue).toBeUndefined();
  });

  it('applies preset ratios to width/height and supports multi posture groups', () => {
    const lossless = SCHEMA_TOOL_MAP['lossless-resize'];
    const values = createSchemaValues(lossless);
    const preset = allSchemaFields(lossless).find((field) => field.label === '预设尺寸')!;
    const width = allSchemaFields(lossless).find((field) => field.label === '宽')!;
    const height = allSchemaFields(lossless).find((field) => field.label === '高')!;
    const next = applyRatioPreset(lossless, values, preset, '9:16');
    expect(next[width.id]).toBe(1000);
    expect(next[height.id]).toBe(1778);
    expect(applyRatioPreset(lossless, values, preset, '自定义')[height.id]).toBe(values[height.id]);

    const fission = SCHEMA_TOOL_MAP['set-fission'];
    for (const label of ['秀场模特步', '优美站姿', '行走回望', '坐倚整理']) {
      const field = allSchemaFields(fission).find((item) => item.label === label)!;
      expect(field.multiple).toBe(true);
      expect(field.defaultValue).toBeUndefined();
    }
  });

  it('cascades scene-match categories into spot options and clears stale picks', () => {
    const tool = SCHEMA_TOOL_MAP['scene-match'];
    const values = createSchemaValues(tool);
    const mode = allSchemaFields(tool).find((field) => field.label === '配景方式')!;
    const category = allSchemaFields(tool).find((field) => field.label === '场景大类')!;
    const spot = allSchemaFields(tool).find((field) => field.label === '细分点位')!;
    values[mode.id] = '自行选择';
    expect(category.choices).toHaveLength(50);
    values[category.id] = '自然外景';
    expect(filterFieldOptions(tool, spot, values).map((option) => option.label)).toHaveLength(10);
    values[spot.id] = '湖边芦苇';
    const next = applyCascadeReset(tool, values, category, '特色室内实景');
    expect(filterFieldOptions(tool, spot, next).map((option) => option.label)).toContain('咖啡厅');
    expect(next[spot.id]).toBe('');
  });

  it('requires canvas marks and supports local-replace text alternative', () => {
    const eraser = SCHEMA_TOOL_MAP['eraser-pen'];
    const eraserValues = createSchemaValues(eraser);
    const mask = allSchemaFields(eraser).find((field) => field.kind === 'mask')!;
    expect(createSchemaValues(eraser)[mask.id]).toBe(0);
    const images = { u1: [{ id: 'a', name: 'a.png', url: 'blob:a' }] };
    expect(validateSchema(eraser, images, eraserValues)[mask.id]).toContain('请先标记');
    eraserValues[mask.id] = 1;
    expect(validateSchema(eraser, images, eraserValues)[mask.id]).toBeUndefined();

    const local = SCHEMA_TOOL_MAP['local-replace'];
    const localValues = createSchemaValues(local);
    const where = allSchemaFields(local).find((field) => field.label === '替换哪里')!;
    const localImages = { u1: [{ id: 'a', name: 'a.png', url: 'blob:a' }] };
    expect(validateSchema(local, localImages, localValues)['tool-require-one']).toContain('替换哪里');
    localValues[where.id] = '图案右侧的红色花朵';
    expect(validateSchema(local, localImages, localValues)['tool-require-one']).toBeUndefined();
  });
});


describe('本地配置模式切换', () => {
  it('切回自动配景后，之前选过大类也不展示点位', async () => {
    const { isFieldVisible } = await import('../schema-logic');
    const tool = SCHEMA_TOOL_MAP['scene-match'];
    const values = createSchemaValues(tool);
    const field = (label: string) => allSchemaFields(tool).find((entry) => entry.label === label)!;
    const manual = { ...values, [field('配景方式').id]: '自行选择', [field('场景大类').id]: '自然外景' };
    expect(isFieldVisible(tool, field('细分点位'), manual)).toBe(true);
    expect(isFieldVisible(tool, field('细分点位'), { ...manual, [field('配景方式').id]: values[field('配景方式').id] })).toBe(false);
  });

  it('自定义画风要求参考图和有效描述至少提供一项', () => {
    const tool = SCHEMA_TOOL_MAP['style-transfer'];
    const values = createSchemaValues(tool);
    const field = (label: string) => allSchemaFields(tool).find((entry) => entry.label === label)!.id;
    const description = field('画风描述');
    const slot = tool.uploads.find((item) => item.label === '画风参考图')!;
    values[field('画风来源')] = '自定义画风';
    values[description] = '  ';
    expect(validateSchema(tool, {}, values)[description]).toContain('画风参考图');
    expect(validateSchema(tool, { [slot.id]: [{ id: 'ref', name: 'ref', url: 'blob:ref' }] }, values)[description]).toBeUndefined();
    values[description] = '水彩';
    expect(validateSchema(tool, {}, values)[description]).toBeUndefined();
  });
});


it('换姿势按角度与手势组合计数，切到以图换姿后只统计参考图', async () => {
  const { updatePoseOptions, schemaOutputCount } = await import('../schema-logic');
  const tool = SCHEMA_TOOL_MAP['change-pose'];
  const field = (label: string) => allSchemaFields(tool).find((item) => item.label === label)!;
  const angles = field('快捷角度');
  const gestures = field('快捷手势');
  const mode = field('参考姿势');
  const values = createSchemaValues(tool);
  values[OUTPUT_KEYS.count] = '2';
  expect(angles.multiple).toBe(true);
  expect(gestures.multiple).toBe(true);
  values[angles.id] = angles.options!.slice(1, 3).map((item) => item.label);
  const next = updatePoseOptions(tool, values, angles);
  expect(next[mode.id]).toBe('文字换姿');
  next[gestures.id] = gestures.options!.slice(0, 3).map((item) => item.label);
  expect(schemaOutputCount(tool, next)).toBe(12);
  next[mode.id] = '以图换姿';
  const slot = tool.uploads.find((item) => item.label === '姿势参考图')!;
  const refs = ['a', 'b'].map((id) => ({ id, name: id, url: `blob:${id}` }));
  expect(validateSchema(tool, {}, next)[`upload-${slot.id}`]).toContain('姿势参考图');
  expect(schemaOutputCount(tool, next, { u1: refs, [slot.id]: refs })).toBe(8);
  expect(schemaOutputCount(tool, next, { [slot.id]: refs })).toBe(4);
  expect(schemaOutputCount(tool, next, { [slot.id]: refs.slice(1) })).toBe(2);
});


describe('批量工具按实际原图数量估算', () => {
  const images = { u1: ['a', 'b', 'c'].map((id) => ({ id, name: id, url: `blob:${id}` })) };
  it('翻译张数随语言清空、原图移除及每种语言张数变化', () => {
    const tool = SCHEMA_TOOL_MAP['image-translate-pro'];
    const values = createSchemaValues(tool);
    const target = allSchemaFields(tool).find((field) => field.label === '目标语言')!;
    values[target.id] = ['英语', '日语'];
    values[OUTPUT_KEYS.count] = '2';
    expect(schemaTotalImages(tool, values, images)).toBe(12);
    expect(schemaTotalImages(tool, values, { u1: images.u1.slice(1) })).toBe(8);
    values[target.id] = [];
    expect(schemaTotalImages(tool, values, images)).toBe(0);
    expect(validateSchema(tool, images, values)[target.id]).toBeTruthy();
  });
  it('白底图按每张份数计算，抠图每张只计一次', () => {
    const white = SCHEMA_TOOL_MAP['white-bg-pro'];
    const cut = SCHEMA_TOOL_MAP['ai-cutout'];
    expect(schemaTotalImages(white, { ...createSchemaValues(white), [OUTPUT_KEYS.count]: '2' }, images)).toBe(6);
    expect(schemaTotalImages(cut, createSchemaValues(cut), images)).toBe(3);
    expect(resolvePoints(cut, createSchemaValues(cut), images)).toBe(9);
  });
});

it('换模特按原图数计算总量和点数，超过 30 张阻止提交', () => {
  const tool = SCHEMA_TOOL_MAP['swap-model'];
  const values = createSchemaValues(tool);
  const photos = Array.from({ length: 6 }, (_, i) => ({ id: String(i), name: 'model', url: 'blob:' + i }));
  const images = { u1: photos, u2: [photos[0]] };
  values[OUTPUT_KEYS.count] = '5';
  expect(schemaTotalImages(tool, values, images)).toBe(30);
  expect(resolvePoints(tool, values, images)).toBe(90);
  expect(validateSchema(tool, images, values)).toEqual({});
  values[OUTPUT_KEYS.count] = '6';
  expect(validateSchema(tool, images, values)[OUTPUT_KEYS.count]).toContain('单次最多生成 30 张');
});
