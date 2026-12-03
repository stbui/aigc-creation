import { describe, expect, it, vi } from 'vitest';

import { SettingsController } from './settings.controller';
import type { SettingsService, UploadLimits } from './settings.service';
import type { SettingImageService } from './setting-image.service';

describe('SettingsController', () => {
  it('公开接口只返回上传限制和 C 端品牌，不转发其他后台配置', async () => {
    const upload: UploadLimits = {
      maxSizeMb: 20,
      maxBytes: 20 * 1024 * 1024,
      maxPixels: 40_000_000,
      allowedTypes: 'jpg,png,webp',
      allowedMimes: ['image/jpeg', 'image/png', 'image/webp'],
      allowedLabels: ['JPG', 'PNG', 'WebP'],
    };
    const settings = {
      uploadLimits: vi.fn().mockResolvedValue(upload),
      get: vi.fn((key: string) =>
      Promise.resolve(
        key === 'brand.name'
          ? '自定义品牌'
          : key === 'system.timezone'
            ? 'Asia/Shanghai'
            : 'storage://local/settings/logo.png',
      ),
      ),
      getAll: vi.fn().mockResolvedValue({ 'payment.enabled': true }),
    };
    const settingImages = {
      displayUrl: vi.fn().mockResolvedValue('/uploads/settings/logo.png'),
    };
    const controller = new SettingsController(
      settings as unknown as SettingsService,
      settingImages as unknown as SettingImageService,
    );

    await expect(controller.read()).resolves.toEqual({
      upload,
      brand: { name: '自定义品牌', logoUrl: '/uploads/settings/logo.png' },
      timezone: 'Asia/Shanghai',
    });
    expect(settings.uploadLimits).toHaveBeenCalledOnce();
    expect(settings.getAll).not.toHaveBeenCalled();
  });
});
