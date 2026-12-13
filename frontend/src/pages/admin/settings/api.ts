/**
 * 系统设置的接口入口 —— 目录内文件的唯一取数来源。
 *
 * 约定：`settings/` 下的文件不直接引用 `src/lib/api`，取数一律经由本文件。
 * 设置的读写是本页自己的域，端点在这里直接落到 `request`。
 */

import { formDataWithFile, request } from '../../../lib/api';
import type {
  AdminSettings,
  AdminSettingsUpdatePayload,
  AdminSettingsUpdateResult,
  AdminSettingImageUpload,
} from './types';

/** 系统设置 (扁平结构提交, 字段名见后端 FIELD_TO_SETTING_KEY) */
export const adminSettingsApi = {
  read: () => request<AdminSettings>('/admin/settings'),

  uploadImage: (file: File) =>
    request<AdminSettingImageUpload>('/admin/settings/upload', {
      method: 'POST',
      body: formDataWithFile('file', file),
    }),

  update: (payload: AdminSettingsUpdatePayload) =>
    request<AdminSettingsUpdateResult>('/admin/settings', { method: 'PATCH', body: payload }),
};
