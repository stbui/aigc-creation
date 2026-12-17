import {
  Camera,
  Clapperboard,
  Glasses,
  Hand,
  ImageIcon,
  Layers,
  LayoutGrid,
  PanelsTopLeft,
  Shirt,
  type LucideIcon,
} from 'lucide-react';
import { isCapabilityVisible, toolPath } from '../lib/capabilities';
import { SOURCE_TOOL_GROUPS } from '../pages/source-tools/constants';
import type { SourceToolGroup } from '../pages/source-tools/types';
import type { CapabilityDef, CapabilityGroup, CapabilityGroupId } from '../types/api';

export type NavCategoryId = CapabilityGroupId | SourceToolGroup;

export interface NavCategory {
  id: NavCategoryId;
  label: string;
  items: NavEntry[];
}

export interface NavEntry {
  id: string;
  label: string;
  to: string;
  icon?: LucideIcon;
}

type StudioNavItem = Required<NavEntry>;

export const STUDIO_NAV_ITEMS: StudioNavItem[] = [
  { id: 'model_shoot', label: '专属模特套拍', to: '/model-shoot', icon: Camera },
  { id: 'ai_outfit', label: 'AI 智能搭配', to: '/ai-outfit', icon: Shirt },
  { id: 'model_image', label: '模特图生图', to: '/model-image', icon: ImageIcon },
  { id: 'outfit_fusion', label: '搭配融图', to: '/outfit-fusion', icon: Layers },
  { id: 'ai_try_on', label: 'AI 试戴', to: '/ai-try-on', icon: Glasses },
  { id: 'handheld_product', label: '手持商品', to: '/handheld-product', icon: Hand },
  { id: 'flat_lay_tryon', label: '平铺/人台试衣', to: '/flat-lay-tryon', icon: LayoutGrid },
];

/**
 * 视频创作工作台固定入口。
 *
 * `/video-studio` 是前端独立路由，不在后端能力清单里，所以不会像
 * free_create / image_to_video 那样由 capabilities 自动出现在侧栏与顶导。
 * 这里显式声明一份，SideRail 与 AppHeader 共用，保证两处入口一致且不依赖
 * 后端分组是否存在。
 */
export const VIDEO_STUDIO_NAV: StudioNavItem = {
  id: 'video_studio',
  label: '视频创作工作台',
  to: '/video-studio',
  icon: Clapperboard,
};

const ITEM_ORDER: Record<CapabilityGroupId, string[]> = {
  ecommerce_gen: [
    'main_image', 'detail_image', 'hot_remake', 'multi_fusion', 'sku_image',
    'outfit_flat_lay', 'endorsement_image', 'shoppable_carousel', 'template',
  ],
  ai_retouch: [
    'local_redraw', 'matting', 'remove_watermark', 'enhance',
    'image_translate', 'expand', 'recolor', 'rotate',
  ],
  ai_video: ['free_create', 'image_to_video'],
};

function sourceEntries(id: SourceToolGroup): NavEntry[] {
  const group = SOURCE_TOOL_GROUPS.find((group) => group.id === id);
  return (group?.items ?? []).map(({ slug, name, icon }) => ({
    id: slug, label: name, to: `/source-tools/${slug}`, icon,
  }));
}

/** 仅做外壳导航编排，不改变工作台或后端的能力分组。 */
export function buildNavCategories(items: CapabilityDef[], groups: CapabilityGroup[]): NavCategory[] {
  const visible = items.filter(isCapabilityVisible);
  const groupIds = new Set(groups.map((group) => group.id));
  function capabilities(group: CapabilityGroupId): NavEntry[] {
    if (!groupIds.has(group)) return [];
    const order = ITEM_ORDER[group];
    const rank = (id: string) => (order.includes(id) ? order.indexOf(id) : order.length);
    return visible
      .filter((item) => item.group === group)
      .sort((a, b) => rank(a.id) - rank(b.id))
      .map(({ id, name }) => ({
        id, label: id === 'detail_image' ? '商品详情' : name, to: toolPath(id),
      }));
  }

  return [
    { id: 'ecommerce_gen', label: '商品图', items: capabilities('ecommerce_gen') },
    {
      id: 'model', label: '模特图',
      items: [
        ...sourceEntries('model'),
        { id: 'virtual_tryon', label: '万物上身', to: '/virtual-tryon', icon: Shirt },
        ...STUDIO_NAV_ITEMS,
      ],
    },
    { id: 'pod', label: '图片 PRO', items: sourceEntries('pod') },
    { id: 'image', label: '图片工具', items: sourceEntries('image') },
    {
      id: 'ai_retouch', label: '平面设计',
      items: [
        { id: 'design', label: '设计工作台', to: '/design', icon: PanelsTopLeft },
        ...capabilities('ai_retouch'),
      ],
    },
    { id: 'ai_video', label: '视频生成', items: [VIDEO_STUDIO_NAV, ...capabilities('ai_video')] },
  ];
}
