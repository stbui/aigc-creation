import { TARGET_TEMPLATE_META } from './templateMeta';

export type DesignToolId =
  | 'add'
  | 'templates'
  | 'assets'
  | 'text'
  | 'images'
  | 'background'
  | 'ai'
  | 'mine';

export type TemplateRatio = 'all' | '9:16' | '3:4' | '1:1' | '900×383' | '16:9';

export type DesignTemplate = {
  id: string;
  title: string;
  size: string;
  ratio: Exclude<TemplateRatio, 'all'>;
  category: string;
  badge?: string;
  image: string;
  keywords?: string;
  available?: boolean;
  backgroundColor?: string;
  copy: string[];
};

export const TOOL_ITEMS: Array<{ id: DesignToolId; label: string }> = [
  { id: 'add', label: '添加' },
  { id: 'templates', label: '模板' },
  { id: 'assets', label: '素材' },
  { id: 'text', label: '文字' },
  { id: 'images', label: '图片' },
  { id: 'background', label: '背景' },
  { id: 'ai', label: 'AI妙笔' },
  { id: 'mine', label: '我的' },
];

export const RATIO_FILTERS: Array<{ id: TemplateRatio; label: string }> = [
  { id: 'all', label: '全部尺寸' },
  { id: '9:16', label: '9:16 手机海报' },
  { id: '3:4', label: '3:4 小红书封面' },
  { id: '1:1', label: '1:1 电商主图' },
  { id: '900×383', label: '900×383 公众号首图' },
  { id: '16:9', label: '16:9 横版Banner' },
];

export const TEMPLATES: DesignTemplate[] = TARGET_TEMPLATE_META;

export const ARTBOARD_LAYERS = [
  { id: 'logo', label: 'YOUR LOGO', kind: '文字' },
  { id: 'date', label: '—— 12.10 ——', kind: '文字' },
  { id: 'title', label: '世界人权日', kind: '文字' },
  { id: 'en-title', label: 'WORLD HUMAN RIGHTS DAY', kind: '文字' },
  { id: 'divider', label: '分隔线', kind: '形状' },
  { id: 'slogan', label: '尊重 · 保障 · 促进 · 人人享有人权', kind: '文字' },
  { id: 'quote', label: '「12.10尊护人权」', kind: '文字' },
  { id: 'born-equal', label: 'BORN EQUAL', kind: '文字' },
  { id: 'hero', label: '背景图', kind: '图片' },
  { id: 'footer', label: '厚植人权平等根基', kind: '文字' },
];
