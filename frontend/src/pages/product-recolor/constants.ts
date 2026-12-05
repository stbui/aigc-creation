/**
 * 商品换色页面的选项表 —— 目录内文件的唯一常量入口。
 *
 * 色板取值统一定义在 `src/lib/colorPalette`（抠图 / 换色 / 人工修图共用）,
 * 这里只做本目录的转出: 页面从 `./constants` 取, 不直连 `src/lib`。
 *
 * 约定: `product-recolor/` 下的文件不从 `src/lib/constants` 直接取东西,
 * 一律经由本文件或 `./components` —— 目录内新增共享常量时在这里补一行。
 */

import { RECOLOR_COLOR_SWATCHES } from '../../lib/colorPalette';

/** 商品颜色色板: value 就是 HEX (直接作为换色参数提交) */
export { DEFAULT_CUSTOM_COLOR, RECOLOR_COLOR_SWATCHES } from '../../lib/colorPalette';

export const CAPABILITY = 'recolor';
export const TITLE = '商品换色';
export const SOURCE_LABEL = '待换色商品图';
export const DEFAULT_COLOR = RECOLOR_COLOR_SWATCHES[0].value;
export const UPLOAD_SPEC = {
  title: '上传图片',
  required: true,
  max: 1,
  hint: '点击、拖拽或粘贴图片上传，最多 1 张',
};
