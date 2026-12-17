/** 目标站静态内置模特 / 人脸示例，仅引用公开图片 URL，供本地配置选择，不调用接口。 */

export interface LibraryItem {
  id: string;
  name: string;
  style: string;
  tag: string;
  url: string;
}

export const MODEL_LIBRARY: LibraryItem[] = [
  { id: 'mg-1', name: '泊言', style: '时尚', tag: '青年', url: 'https://img-oss.kkfapiao.com/pdftools/design/assets/models/gallery/mg-1.webp' },
  { id: 'mg-2', name: '芷夏', style: '运动', tag: '青年', url: 'https://img-oss.kkfapiao.com/pdftools/design/assets/models/gallery/mg-2.webp' },
  { id: 'mg-3', name: '云柚', style: '甜美', tag: '青年', url: 'https://img-oss.kkfapiao.com/pdftools/design/assets/models/gallery/mg-3.webp' },
  { id: 'mg-4', name: '艾薇', style: '高级', tag: '青年', url: 'https://img-oss.kkfapiao.com/pdftools/design/assets/models/gallery/mg-4.webp' },
  { id: 'mg-5', name: '珂宁', style: '运动', tag: '青年', url: 'https://img-oss.kkfapiao.com/pdftools/design/assets/models/gallery/mg-5.webp' },
  { id: 'mg-6', name: '韦森', style: '帅气', tag: '青年', url: 'https://img-oss.kkfapiao.com/pdftools/design/assets/models/gallery/mg-6.webp' },
  { id: 'mg-7', name: '缇娅', style: '优雅', tag: '青年', url: 'https://img-oss.kkfapiao.com/pdftools/design/assets/models/gallery/mg-7.webp' },
  { id: 'mg-8', name: '澜西', style: '清冷', tag: '青年', url: 'https://img-oss.kkfapiao.com/pdftools/design/assets/models/gallery/mg-8.webp' },
  { id: 'mg-9', name: '米拉', style: '商务', tag: '青年', url: 'https://img-oss.kkfapiao.com/pdftools/design/assets/models/gallery/mg-9.webp' },
  { id: 'mg-10', name: '昂特', style: '商务', tag: '青年', url: 'https://img-oss.kkfapiao.com/pdftools/design/assets/models/gallery/mg-10.webp' },
  { id: 'mg-11', name: '卓恩', style: '气质', tag: '青年', url: 'https://img-oss.kkfapiao.com/pdftools/design/assets/models/gallery/mg-11.webp' },
  { id: 'mg-12', name: '娜姿', style: '时尚', tag: '青年', url: 'https://img-oss.kkfapiao.com/pdftools/design/assets/models/gallery/mg-12.webp' },
  { id: 'mg-13', name: '塞莱', style: '性感', tag: '青年', url: 'https://img-oss.kkfapiao.com/pdftools/design/assets/models/gallery/mg-13.webp' },
  { id: 'mg-14', name: '迪安', style: '运动', tag: '青年', url: 'https://img-oss.kkfapiao.com/pdftools/design/assets/models/gallery/mg-14.webp' },
  { id: 'mg-15', name: '妮朵', style: '可爱', tag: '青年', url: 'https://img-oss.kkfapiao.com/pdftools/design/assets/models/gallery/mg-15.webp' },
];

const faceNames = [
  '彤彤', '诗雅', '嘉怡', '雅雯', '晓璇', '妮妮', '雪儿', '亚琴',
  '晓岚', '安娜', '宛如', '朱诺', '吉安', '伊莎', '蕾蕾', '贝蒂',
  '蓓蓓', '雪莉', '薇姬', '苏菲', '益弘', '景泽', '凯文', '艾玛',
  '杰罗姆', '卡米拉', '哈立德', '瑞娅', '宇辰', '阿丽雅', '瑞恩', '卡玛拉',
  '蒂亚戈', '雅思敏', '阿尔琼', '林秀', '达蒙', '莉莉安', '启航', '恩戈齐',
  '马库斯', '苏黛', '卡里姆', '瓦伦', '卡兰', '克莱尔', '承宇', '莱拉',
  '瑞奇', '郑允', '塔里克', '梅兰', '亚瑟', '陈婉清', '普佳', '白朗',
  '阿米娜', '宗岳', '奥黛丽', '鹤鸣', '格蕾丝', '慧珍',
];

export const FACE_LIBRARY: LibraryItem[] = faceNames.map((name, index) => ({
  id: 'face-' + (index + 1),
  name,
  style: '',
  tag: '',
  url: 'https://cos.huotu333.cn/images/face/face-' + (index + 1) + '.png',
}));

export function getLibrary(kind: 'model' | 'face'): LibraryItem[] {
  return kind === 'model' ? MODEL_LIBRARY : FACE_LIBRARY;
}
