import { describe, expect, it } from 'vitest';

import {
  STUDIO_COUNT_OPTIONS,
  STUDIO_PHOTO_CONTROL_GROUPS,
  STUDIO_UNIT_CREDITS,
} from '../constants';
import {
  createInitialValues,
  creditsOf,
  evaluateStudioForm,
  isValidNumberText,
  validateUploadFiles,
} from '../logic';
import type { StudioSection } from '../types';

const SECTIONS: StudioSection[] = [
  {
    id: 'upload',
    title: '上传服装',
    required: true,
    fields: [
      { kind: 'upload', name: 'outfits', label: '上传服装', required: true, max: 6 },
    ],
  },
  {
    id: 'brief',
    title: '补充要求',
    fields: [{ kind: 'text', name: 'brief', label: '补充要求', maxLength: 500 }],
  },
  {
    id: 'pose',
    title: '机位与手势',
    required: true,
    fields: [
      {
        kind: 'multi-pills',
        name: 'camera',
        label: '机位',
        required: true,
        options: [{ value: 'back', label: '背面' }],
        defaults: ['back'],
      },
    ],
  },
  {
    id: 'body',
    title: '体型数据',
    fields: [
      {
        kind: 'numbers',
        name: 'measurements',
        label: '身高 / 体重',
        items: [{ name: 'height', label: '身高', unit: 'cm' }],
      },
    ],
  },
  {
    id: 'format',
    title: '生成比例',
    required: true,
    fields: [{ kind: 'ratio', name: 'ratio', required: true }],
  },
  {
    id: 'output',
    title: '生成设置',
    fields: [
      {
        kind: 'output',
        name: 'output',
        countName: 'count',
        modelName: 'model-key',
        resolutionName: 'resolution',
        defaultCount: '3',
      },
    ],
  },
];

describe('studio 表单默认值', () => {
  it('保留选项组显式指定的空默认值', () => {
    const values = createInitialValues([
      {
        id: 'model',
        title: '选择模特',
        required: true,
        fields: [
          {
            kind: 'pills',
            name: 'model',
            label: '选择模特',
            required: true,
            default: '',
            options: [{ value: 'library', label: '模特库' }],
          },
        ],
      },
    ]);
    expect(values.model).toBe('');
  });

  it('按控件类型给出默认值', () => {
    const values = createInitialValues(SECTIONS);
    expect(values.outfits).toEqual([]);
    expect(values.brief).toBe('');
    expect(values.camera).toEqual(['back']);
    expect(values.ratio).toBe('1:1');
    expect(values.measurements).toEqual({ height: '' });
    expect(values.output).toEqual({
      count: '3',
      'model-key': 'fantas-v2',
      resolution: '1k',
    });
  });

  it('摄影控制默认全部沿用主图且保真未勾选', () => {
    const values = createInitialValues([
      {
        id: 'controls',
        title: '专业摄影控制',
        fields: [{ kind: 'photo-controls', name: 'controls', preserveName: 'preserve' }],
      },
    ]);
    const controls = values.controls as Record<string, string>;
    for (const group of STUDIO_PHOTO_CONTROL_GROUPS) {
      expect(controls[group.name]).toBe(group.options[0]?.value);
    }
    expect(controls.preserve).toBe('false');
  });
});

describe('studio 必填校验', () => {
  it('未上传服装时只缺上传项', () => {
    const values = createInitialValues(SECTIONS);
    const evaluation = evaluateStudioForm(SECTIONS, values);
    expect(evaluation.ok).toBe(false);
    expect(evaluation.missing).toEqual(['上传服装']);
  });

  it('补充要求非必填，清空不影响结果', () => {
    const values = {
      ...createInitialValues(SECTIONS),
      outfits: [{ id: '1', url: 'blob:1', name: 'a.png' }],
      brief: '   ',
    };
    expect(evaluateStudioForm(SECTIONS, values).ok).toBe(true);
  });

  it('数值填了就必须是 5 位以内数字', () => {
    const base = {
      ...createInitialValues(SECTIONS),
      outfits: [{ id: '1', url: 'blob:1', name: 'a.png' }],
    };
    expect(
      evaluateStudioForm(SECTIONS, { ...base, measurements: { height: '123456' } }).missing,
    ).toEqual(['身高 / 体重']);
    expect(
      evaluateStudioForm(SECTIONS, { ...base, measurements: { height: '168' } }).ok,
    ).toBe(true);
  });

  it('比例被清空时按必填缺失处理', () => {
    const values = {
      ...createInitialValues(SECTIONS),
      outfits: [{ id: '1', url: 'blob:1', name: 'a.png' }],
      ratio: '',
    };
    expect(evaluateStudioForm(SECTIONS, values).missing).toEqual(['生成比例']);
  });
});

describe('上传文件校验', () => {
  const file = (name: string, type: string, size = 1024) => {
    const item = new File(['x'], name, { type });
    // jsdom 的 File 体积由内容决定，这里显式覆盖以便测试上限分支。
    Object.defineProperty(item, 'size', { value: size });
    return item;
  };

  it('只接受 JPG / PNG / WebP', () => {
    const { accepted, errors } = validateUploadFiles(
      [file('a.gif', 'image/gif'), file('b.png', 'image/png')],
      { existing: 0, max: 6 },
    );
    expect(accepted.map((item) => item.name)).toEqual(['b.png']);
    expect(errors[0]).toContain('仅支持 JPG / PNG / WebP');
  });

  it('超过 10MB 与超过张数上限都会被拦下', () => {
    const big = file('big.jpg', 'image/jpeg', 11 * 1024 * 1024);
    const { accepted, errors } = validateUploadFiles([big], { existing: 0, max: 6 });
    expect(accepted).toHaveLength(0);
    expect(errors[0]).toContain('≤10MB');

    const full = validateUploadFiles([file('c.png', 'image/png')], { existing: 6, max: 6 });
    expect(full.accepted).toHaveLength(0);
    expect(full.errors[0]).toContain('最多 6 张');
  });
});

describe('积分换算与文案', () => {
  it('张数 × 单价，会员价更低', () => {
    expect(creditsOf('3')).toBe(3 * STUDIO_UNIT_CREDITS);
    expect(creditsOf('3', STUDIO_UNIT_CREDITS, true)).toBeLessThan(3 * STUDIO_UNIT_CREDITS);
    expect(creditsOf('')).toBe(0);
  });

  it('数值文本口径与默认张数固定', () => {
    expect(isValidNumberText('168')).toBe(true);
    expect(isValidNumberText('168.5')).toBe(false);
    expect(STUDIO_COUNT_OPTIONS[0]?.value).toBe('1');
  });
});
