/**
 * 限时活动的接口入口 —— 目录内文件的唯一外部接口来源。
 *
 * 商品下拉借用「商品管理」页（属主）；活动增删改查三页共用且暂无属主，
 * 仍从 `src/lib/api` 转入。
 */

export { adminProductsApi } from '../products/api';
export { marketingApi } from '../../../lib/api';
