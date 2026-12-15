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

export const TEMPLATES: DesignTemplate[] = [
  {
    id: 'human-rights-light',
    title: '世界人权日 · 素雅宣纸版',
    size: '1242×2208',
    ratio: '9:16',
    category: '公益海报',
    badge: '热荐',
    image: '/design-posters/human-rights-light.jpg',
    copy: ['AIF', 'YOUR LOGO', '—— 12.10 ——', '世界人权日', 'WORLD HUMAN RIGHTS DAY'],
  },
  {
    id: 'gd-xhs-beauty',
    title: '美妆护肤测评 · 种草封面',
    size: '1242×1660',
    ratio: '3:4',
    category: '美妆护肤',
    image: '/design-posters/gd-xhs-beauty.jpg',
    copy: ['秋冬敏肌实测 · 空瓶回购榜', '28 天修护实测', '01-03 成分拆解'],
  },
  {
    id: 'gd-xhs-ootd',
    title: '极简穿搭 OOTD · 杂志封面',
    size: '1242×1660',
    ratio: '3:4',
    category: '服饰穿搭',
    badge: '热荐',
    image: '/design-posters/gd-xhs-ootd.jpg',
    copy: ['LOOKBOOK VOL.12', '松弛感通勤穿搭', 'DAILY OOTD'],
  },
  {
    id: 'gd-xhs-food',
    title: '城市探店 · 美食攻略封面',
    size: '1242×1660',
    ratio: '3:4',
    category: '美食探店',
    image: '/design-posters/gd-xhs-food.jpg',
    copy: ['周末探店 · 城市必吃', 'CITY CAFE MAP', '藏在老街里的 6 家早午餐'],
  },
  {
    id: 'gd-xhs-career',
    title: '职场成长 · 效率干货封面',
    size: '1242×1660',
    ratio: '3:4',
    category: '职场成长',
    badge: '热荐',
    image: '/design-posters/gd-xhs-career.jpg',
    copy: ['职场跃迁 · 高效复盘法', '拒绝无效加班', 'ACTION FRAMEWORK'],
  },
  {
    id: 'gd-xhs-home',
    title: '奶油风家居 · 好物清单封面',
    size: '1242×1660',
    ratio: '3:4',
    category: '家居好物',
    image: '/design-posters/gd-xhs-home.jpg',
    copy: ['奶油风软装 · 提升幸福感', '入住一年的 8 件零闲置好物', '实测推荐'],
  },
  {
    id: 'gd-biz-victory',
    title: '业绩突破喜报 · 红金荣耀版',
    size: '1242×2208',
    ratio: '9:16',
    category: '企业宣传',
    badge: '爆款',
    image: '/design-posters/gd-biz-victory.jpg',
    copy: ['GOOD NEWS · 2026 Q2', '喜报', '¥ 5,000 万+'],
  },
  {
    id: 'gd-banner-wx-editorial',
    title: '品牌产品周刊 · 极简首图',
    size: '900×383',
    ratio: '900×383',
    category: '公众号首图',
    image: '/design-posters/gd-banner-wx-editorial.jpg',
    copy: ['INSIGHT · 深度商业观察', '新消费品牌的长期增长方法论', 'YOUR LOGO 商业研究院'],
  },
  {
    id: 'gd-banner-wx-promo',
    title: '限时福利活动 · 公众号首图',
    size: '900×383',
    ratio: '900×383',
    category: '公众号首图',
    image: '/design-posters/gd-banner-wx-promo.jpg',
    copy: ['粉丝专属福利 · 限时 3 天', '春日焕新 · 满 200 减 50', '点击立即领取福利券'],
  },
  {
    id: 'gd-ecom-skincare',
    title: '轻奢护肤礼盒 · 1:1 电商主图',
    size: '1080×1080',
    ratio: '1:1',
    category: '电商主图',
    badge: '热荐',
    image: '/design-posters/gd-ecom-skincare.jpg',
    copy: ['BOTANICAL REPAIR GIFT SET', '臻萃焕亮修护奢宠礼盒', '礼遇价 ¥399'],
  },
  {
    id: 'gd-ecom-fashion',
    title: '春夏新风尚 · 服饰主图',
    size: '1080×1080',
    ratio: '1:1',
    category: '电商主图',
    image: '/design-posters/gd-ecom-fashion.jpg',
    copy: ['SS26 NEW ARRIVAL', '法式垂感亚麻风衣外套', '上新价 ¥289'],
  },
  {
    id: 'gd-edu-salon',
    title: '行业圆桌沙龙 · 线下活动邀请函',
    size: '1242×2208',
    ratio: '9:16',
    category: '活动邀请',
    badge: 'VIP',
    image: '/design-posters/gd-edu-salon.jpg',
    copy: ['OFFLINE SALON', '设计驱动增长', '行业圆桌沙龙'],
  },
  {
    id: 'gd-food-bistro',
    title: '精品轻食早午餐 · 新品海报',
    size: '1242×2208',
    ratio: '9:16',
    category: '餐饮海报',
    badge: '热荐',
    image: '/design-posters/gd-food-bistro.jpg',
    copy: ['SEASONAL BRUNCH', '牛油果水波蛋', '新品尝鲜双人餐 ¥88'],
  },
];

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
