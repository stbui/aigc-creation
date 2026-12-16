import {
  Camera,
  Glasses,
  Hand,
  ImageIcon,
  Layers,
  LayoutGrid,
  Shirt,
  type LucideIcon,
} from 'lucide-react';

/** 七个创作页的侧栏入口。 */

/** 分组标题：与能力分组（AI 视频 / 电商生成 / AI 修图）区分开 */
export const STUDIO_NAV_SECTION = '新创作';

/** 分组收起状态的 key（与能力分组 id 不冲突） */
export const STUDIO_NAV_SECTION_ID = 'studio_new';

export interface StudioNavItem {
  id: string;
  label: string;
  to: string;
  icon: LucideIcon;
}

export const STUDIO_NAV_ITEMS: StudioNavItem[] = [
  { id: 'model_shoot', label: '专属模特套拍', to: '/model-shoot', icon: Camera },
  { id: 'ai_outfit', label: 'AI 智能搭配', to: '/ai-outfit', icon: Shirt },
  { id: 'model_image', label: '模特图生图', to: '/model-image', icon: ImageIcon },
  { id: 'outfit_fusion', label: '搭配融图', to: '/outfit-fusion', icon: Layers },
  { id: 'ai_try_on', label: 'AI 试戴', to: '/ai-try-on', icon: Glasses },
  { id: 'handheld_product', label: '手持商品', to: '/handheld-product', icon: Hand },
  { id: 'flat_lay_tryon', label: '平铺/人台试衣', to: '/flat-lay-tryon', icon: LayoutGrid },
];
