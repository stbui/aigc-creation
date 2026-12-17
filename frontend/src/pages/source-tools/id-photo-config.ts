/** 证件照制作表单选项，对齐源站 id-photo 页面的规格、底色与示例数据；本页只做本地配置校验。 */

export const ID_PHOTO_SIZES = [
  { value: '1inch', name: '一寸', mm: '25×35mm', px: '295x413' },
  { value: '2inch', name: '二寸', mm: '35×49mm', px: '413x579' },
  { value: 'small1', name: '小一寸', mm: '22×32mm', px: '260x378' },
  { value: 'small2', name: '小二寸', mm: '35×45mm', px: '413x531' },
  { value: 'passport', name: '护照', mm: '33×48mm', px: '390x567' },
  { value: 'visaUS', name: '美签', mm: '51×51mm', px: '600x600' },
] as const;

export type IdPhotoSize = (typeof ID_PHOTO_SIZES)[number]['value'];

export const ID_PHOTO_BACKGROUNDS = [
  { value: 'white', label: '白底' },
  { value: 'blue', label: '蓝底' },
  { value: 'red', label: '红底' },
  { value: 'gray', label: '灰底' },
] as const;

export type IdPhotoBackground = (typeof ID_PHOTO_BACKGROUNDS)[number]['value'];

export const ID_PHOTO_SAMPLES = [1, 2, 3, 4, 5, 6].map((index) => ({
  id: `id-photo-sample-${index}`,
  name: `示例 ${index}`,
  url: `https://img-oss.kkfapiao.com/pdftools/design/assets/id-photo/sample/id-photo-${index}.${index === 6 ? 'png' : 'webp'}`,
}));

export const ID_PHOTO_PREVIEW_URL =
  'https://img-oss.kkfapiao.com/pdftools/design/assets/id-photo/preview/toolbox-id-photo.png';

export const ID_PHOTO_QUANTITY_OPTIONS = Array.from({ length: 10 }, (_, index) => index + 1);

export const ID_PHOTO_POINTS_PER_IMAGE = 3;
export const ID_PHOTO_MAX_QUANTITY = 10;
export const ID_PHOTO_EXTRA_MAX_LENGTH = 500;
export const ID_PHOTO_EXTRA_PLACEHOLDER = '如：正装、免冠、露耳、领带颜色等（选填）';

export const ID_PHOTO_HELP_TEXT =
  '上传人像照，选择证件照规格与底色，一键生成合规证件照；保持人物五官与身份不变';

export const ID_PHOTO_UPLOAD_TIPS = [
  '支持 JPG / PNG / WebP，单张不超过 10MB，最多 1 张',
  '建议上传正面免冠、五官清晰、光线均匀的人像照',
];
