/**
 * 其他模式页签（视频复刻）静态交互数据。
 * 来自参考页「视频复刻」页签右侧「复刻工作台」真实抓取。
 */

export interface CloneDemo {
  id: string;
  title: string;
  tag: string;
  meta: string;
  badge: string;
  desc: string;
  cover: string;
  /** 参考页体验拆解视频直链 */
  video: string;
}

export const CLONE_DEMO_CATEGORIES = ['全部示范', '替换产品', '替换人物', '人货同换'] as const;
export type CloneDemoCategory = (typeof CLONE_DEMO_CATEGORIES)[number];

const COVERS = [
  '/video-studio/clone/clone-01.webp',
  '/video-studio/clone/clone-02.webp',
  '/video-studio/clone/clone-03.webp',
  '/video-studio/clone/clone-04.webp',
  '/video-studio/clone/clone-05.webp',
  '/video-studio/clone/clone-06.webp',
];

export const CLONE_DEMOS: readonly CloneDemo[] = [
  {
    id: 'clone-1',
    title: '12秒卡点变装 · 深度视频复刻',
    tag: '替换人物',
    meta: '12.2s · 3 镜',
    badge: '3 镜',
    cover: COVERS[0],
    video: "https://media.aifantas.com/tapnow/videos/vid_20261205100557747_a774abb74fa7.mp4#t=9.9",
    desc: '12 秒纯白背景卡点变装短片，使用 @视频1 黑白深度动捕视频锁定全部动作、走位、表情、镜头角度、背景音乐与卡点节奏；人物五官严格参考 @图1，@图2 与 @图3 分别为变装前后的两套穿搭，@图4 为画面四周出镜的猫咪道具；整段视频保持纯净无影白底背景。',
  },
  {
    id: 'clone-2',
    title: '大红袍茶礼 · 替换产品',
    tag: '替换产品',
    meta: '7.1s · 2 镜',
    badge: '2 镜',
    cover: COVERS[1],
    video: "https://media.aifantas.com/generated/videos/vidjob_1787890261312_131f4939/0/dfcd5b35806fe3c43f979846f7c0580e106e813b3cdb9938daeaa4729031966b.mp4#t=5.3",
    desc: '新中式茶室高端商业带货广告，实木茶席暖调侧逆光，先展现茶艺师执壶注水热气升腾，再无转场平稳推近桌上新产品特写，节奏沉稳，烫金与包装材质清晰锐利。',
  },
  {
    id: 'clone-3',
    title: '江南旗袍 · 替换人物',
    tag: '替换人物',
    meta: '8.1s · 3 镜',
    badge: '3 镜',
    cover: COVERS[2],
    video: "https://media.aifantas.com/generated/videos/vidjob_1788408841578_40d40feb/0/0138db7f5e84162ed01cf2f2ffe785d8c3fff343e8662658539c79c90d610305.mp4#t=6.8",
    desc: '新中式实景穿搭走秀短片，保留江南石桥漫步节奏、半弧环绕运镜与晨雾柔光氛围，将出镜人物替换为指定新模特形象，五官神态连贯自然，无生硬转场。',
  },
  {
    id: 'clone-4',
    title: '海边骑行 · 产品+人物同换',
    tag: '产品+人物同换',
    meta: '15s · 3 镜',
    badge: '3 镜',
    cover: COVERS[3],
    video: "https://aifantas.com/course-assets/demo-cases/anime-video-lab/14-seaside-courier-15s.mp4#t=13.0",
    desc: '海岸公路动态跟拍节奏短片，严格复用“高速骑行 — 突发急停 — 情绪台词 — 二次加速”四拍速度曲线，同时替换出镜主角与携带商品，含链条声、急刹与海风声。',
  },
  {
    id: 'clone-5',
    title: '编织数据线 · 3C产品替换',
    tag: '替换产品',
    meta: '7.1s · 2 镜',
    badge: '2 镜',
    cover: COVERS[4],
    video: "https://media.aifantas.com/generated/videos/vidjob_1788776966063_09073d92/0/830d0d472e8aadb11bc236cbd35f8571582ce1f81b3f4bb4613e27eebf3e12e7.mp4#t=5.3",
    desc: '桌面数码 3C 高清质感广告，保留极简浅灰工作台柔光、缓慢环绕推近运镜与弯折插拔展示，将桌面上待测配件替换为你的新 3C 单品，突出编织纹理与金属接口细节。',
  },
  {
    id: 'clone-6',
    title: '花园草帽 · 户外人像替换',
    tag: '替换人物',
    meta: '6.1s · 2 镜',
    badge: '2 镜',
    cover: COVERS[5],
    video: "https://media.aifantas.com/generated/videos/vidjob_1788149330674_be2ea6bd/0/d4caa73aa18931ef27426d335388fc0e427b7202e55303d5cbf039d63abdbc1b.mp4#t=4.6",
    desc: '法式花园自然光时尚穿搭短片，保留阳光穿过玫瑰花丛的斑驳逆光、手扶帽檐轻转看镜头的节奏，将片中人物替换为你的品牌模特，肌肤通透自然，发丝微风轻拂。',
  },
];
