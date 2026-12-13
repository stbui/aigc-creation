/**
 * AIGC 标识的接口入口 —— 目录内文件的唯一取数来源。
 *
 * 约定：`aigc-label/` 下的文件不直接引用 `src/lib/api`，取数一律经由本文件。
 */

import { request } from '../../../lib/api';
import type { AdminAigcLabel, AigcLabelSpec } from './types';

/**
 * AIGC 可见角标样式。
 *
 * `badgePngBase64` 由后台页面用 Canvas 按 spec 渲染，服务端只负责合成。两者一起
 * 提交的原因见后端 `AigcLabelService.save`：分两次写会出现「文案已改、图上还是
 * 旧字」的中间态。
 */
export const adminAigcLabelApi = {
  read: () => request<AdminAigcLabel>('/admin/aigc-label'),
  update: (payload: { spec: AigcLabelSpec; badgePngBase64: string }) =>
    request<AdminAigcLabel>('/admin/aigc-label', {
      method: 'PUT',
      body: payload,
    }),
};
