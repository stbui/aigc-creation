import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

import { auditNamedImports, PROJECT_ROOT } from '../../../test/namedImportAudit';
import {
  ALL_TEMPLATES,
  CAMERA_OPTIONS,
  DEFAULT_CAMERA,
  DEFAULT_PARAMS,
  MODEL_LIST,
  MODEL_TIERS,
  PROMPT_CATEGORIES,
  PROMPT_TEMPLATES,
  QUICK_COMMANDS,
  REFERENCE_MODES,
  SUBJECT_PRESETS,
  TEMPLATE_CATEGORIES,
  VIDEO_TEMPLATES,
  type PromptTemplate,
} from '../constants';
import {
  appendCamera,
  cameraSummary,
  clamp,
  currentMode,
  degreeLabel,
  durationSecondsOf,
  filterPromptTemplates,
  filterTemplates,
  paramsSummary,
  promptFromTemplate,
  shotsTotal,
  templatePrompt,
  visibleModes,
} from '../utils';

/** 具名导入 / 导出对账：防止单个缺失导出在转译后变成 undefined 白屏。 */
const ROOTS = [
  'src/pages/video-studio',
  'src/components',
  'src/hooks',
  'src/lib',
  'src/context',
];

describe('视频创作工作台具名导入', () => {
  it('每条相对导入的名字都能在目标模块里找到', () => {
    const failures = auditNamedImports(ROOTS.map((root) => resolve(PROJECT_ROOT, root)));
    expect(failures).toEqual([]);
  });
});

describe('参数与模式', () => {
  it('参数胶囊文案格式正确', () => {
    expect(paramsSummary(DEFAULT_PARAMS)).toBe('720p · 5s · 16:9 · 1');
    expect(paramsSummary({ resolution: '480p', duration: 15, ratio: '9:16', count: 4 })).toBe(
      '480p · 15s · 9:16 · 4',
    );
  });

  it('默认只有首尾帧/多图视频参考两个模式，极致档位追加视频编辑/视频延长', () => {
    expect(visibleModes([]).map((mode) => mode.id)).toEqual(['first-last', 'multi-ref']);
    expect(visibleModes(MODEL_TIERS.extreme.extraModeIds).map((mode) => mode.id)).toContain(
      'video-edit',
    );
    expect(visibleModes(MODEL_TIERS.extreme.extraModeIds).map((mode) => mode.id)).toContain(
      'video-extend',
    );
  });

  it('快捷提示词指令为 4 条且各自带示例提示词', () => {
    expect(QUICK_COMMANDS.map((command) => command.label)).toEqual([
      '图片/主体参考',
      '图生视频',
      '指令变换',
      '视频参考',
    ]);
    for (const command of QUICK_COMMANDS) {
      expect(command.prompt.length).toBeGreaterThan(20);
    }
  });

  it('未知模式回退到第一项', () => {
    expect(currentMode('not-exist').id).toBe(REFERENCE_MODES[0].id);
  });
});

describe('模板筛选与填充', () => {
  it('预制模板共 25 条，分类筛选结果都匹配分类', () => {
    expect(VIDEO_TEMPLATES).toHaveLength(25);
    expect(filterTemplates(VIDEO_TEMPLATES, ALL_TEMPLATES)).toHaveLength(25);
    for (const category of TEMPLATE_CATEGORIES) {
      const filtered = filterTemplates(VIDEO_TEMPLATES, category);
      expect(filtered.every((template) => template.categories.includes(category))).toBe(true);
    }
    expect(filterTemplates(VIDEO_TEMPLATES, '首帧动画').length).toBeGreaterThan(0);
  });

  it('模板字段齐全：分类合法、引用模式/比例合法、做同款返回原文', () => {
    const modeIds = new Set(REFERENCE_MODES.map((mode) => mode.id));
    for (const template of VIDEO_TEMPLATES) {
      expect(TEMPLATE_CATEGORIES).toContain(template.categories[0]);
      expect(modeIds.has(template.refMode)).toBe(true);
      expect(['16:9', '9:16']).toContain(template.ratio);
      expect(promptFromTemplate(template)).toBe(template.prompt.trim());
    }
  });

  it('分类筛选结果与参考页一致', () => {
    expect(filterTemplates(VIDEO_TEMPLATES, '电商带货')).toHaveLength(13);
    expect(filterTemplates(VIDEO_TEMPLATES, '全能多图')).toHaveLength(14);
    expect(filterTemplates(VIDEO_TEMPLATES, '首尾帧')).toHaveLength(4);
    expect(filterTemplates(VIDEO_TEMPLATES, '首帧动画')).toHaveLength(1);
    expect(filterTemplates(VIDEO_TEMPLATES, '视频参考')).toHaveLength(6);
    expect(filterTemplates(VIDEO_TEMPLATES, '真人短剧')).toHaveLength(6);
    expect(filterTemplates(VIDEO_TEMPLATES, '动漫科幻')).toHaveLength(6);
  });

  it('时长字符串转秒数', () => {
    expect(durationSecondsOf('5s')).toBe(5);
    expect(durationSecondsOf('15s')).toBe(15);
    expect(durationSecondsOf('unknown')).toBe(5);
  });
});

describe('提示词模板库', () => {
  const templates: readonly PromptTemplate[] = PROMPT_TEMPLATES;

  it('共 51 条模板且有分类与完整提示词', () => {
    expect(templates).toHaveLength(51);
    expect(PROMPT_CATEGORIES.length).toBeGreaterThan(0);
    expect(new Set(templates.map((item) => item.category))).toEqual(new Set(PROMPT_CATEGORIES));
    for (const template of templates) {
      expect(template.prompt.trim().length).toBeGreaterThan(10);
    }
  });

  it('按分类与关键词筛选', () => {
    const all = filterPromptTemplates(templates, { category: '', query: '' });
    expect(all).toHaveLength(51);
    const medical = filterPromptTemplates(templates, { category: '医疗健康', query: '' });
    expect(medical.length).toBeGreaterThan(0);
    expect(medical.every((item) => item.category === '医疗健康')).toBe(true);
    const search = filterPromptTemplates(templates, { category: '', query: '宠物' });
    expect(search.length).toBeGreaterThan(0);
    expect(
      search.every((item) => `${item.title}${item.desc}${item.category}`.includes('宠物')),
    ).toBe(true);
  });

  it('我的模板只返回我的模板分类', () => {
    const mine: PromptTemplate[] = [
      { id: 'my-1', category: '我的模板', title: '自定义', desc: '镜头推进', prompt: '镜头推进' },
    ];
    expect(filterPromptTemplates(mine, { category: '', query: '', myOnly: true })).toEqual(mine);
    expect(filterPromptTemplates(templates, { category: '', query: '', myOnly: true })).toEqual([]);
  });

  it('模板填入取模板完整提示词', () => {
    const template = templates[0];
    expect(templatePrompt(template)).toBe(template.prompt.trim());
    expect(templatePrompt(template)).not.toContain(template.desc);
  });
});

describe('运镜控制与分镜', () => {
  it('默认摄影机摘要为空，设置选项后追加到提示词', () => {
    expect(cameraSummary(DEFAULT_CAMERA)).toBe('');
    const camera = {
      ...DEFAULT_CAMERA,
      angle: '正面',
      shot: '特写',
      focal: '85mm',
      aperture: 'f/2.8',
      movement: '缓慢推进',
      azimuth: 30,
      pitch: -10,
      bodyRotate: 5,
    };
    const summary = cameraSummary(camera);
    expect(summary).toContain('【摄影机控制】');
    expect(summary).toContain('角度：正面');
    expect(summary).toContain('景别：特写');
    expect(summary).toContain('方位角：30°');
    expect(appendCamera('原提示词', camera)).toBe(`原提示词\n${summary}`);
    expect(appendCamera('原提示词', DEFAULT_CAMERA)).toBe('原提示词');
  });

  it('选项集合包含参考页全部字段', () => {
    expect(CAMERA_OPTIONS.angle).toContain('三分之二侧面');
    expect(CAMERA_OPTIONS.shot).toContain('微距');
    expect(CAMERA_OPTIONS.focal).toContain('85mm');
    expect(CAMERA_OPTIONS.aperture).toContain('f/1.8');
    expect(CAMERA_OPTIONS.movement).toContain('固定镜头');
  });

  it('分镜总时长、夹取与角度展示', () => {
    expect(shotsTotal([{ seconds: 2 }, { seconds: 3 }])).toBe(5);
    expect(clamp(0, 1, 15)).toBe(1);
    expect(clamp(30, 1, 15)).toBe(15);
    expect(clamp(5, 1, 15)).toBe(5);
    expect(degreeLabel(0)).toBe('0°');
  });
});

describe('静态数据集', () => {
  it('模型档位与模型列表数据完整', () => {
    expect(MODEL_TIERS.fast.price).toBe(85);
    expect(MODEL_TIERS.fast.memberPrice).toBe(44);
    expect(MODEL_TIERS.balanced.promptMax).toBe(20000);
    expect(MODEL_TIERS.extreme.promptMax).toBe(20480);
    expect(MODEL_LIST.length).toBeGreaterThan(20);
    expect(MODEL_LIST[0].name).toBe('Seedance 2.0 Mini');
  });

  it('主体预设 12 个', () => {
    expect(SUBJECT_PRESETS).toHaveLength(12);
    expect(SUBJECT_PRESETS[0].name).toBe('胶片女主');
  });
});

