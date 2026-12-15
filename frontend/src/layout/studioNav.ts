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

/**
 * 003-009 前端一期：七个创作页的侧栏入口。
 *
 * 侧栏原本完全由后端能力清单（GET /capabilities）驱动，而这七项能力还没有注册进
 * `capability.registry`，本次也不改后端。因此这里用前端声明的「配置态」分组：
 * 入口可以点进页面（页面内已有「后端能力尚未接入，本页暂不可提交」提示），
 * 标签右侧标注「待接入」，避免用户以为能直接提交生成。
 *
 * 后端注册能力后，把这份清单换成能力条目（用 `capability.id` + `toolPath()`）
 * 即可，页面路由与页面实现无需改动。
 */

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
