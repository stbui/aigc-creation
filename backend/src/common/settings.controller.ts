import { Controller, Get } from '@nestjs/common';
import { SettingsService } from './settings.service';
import { SettingImageService } from './setting-image.service';

/**
 * C 端读取公开设置。只返回上传与品牌域，不转发通用设置集合，避免 payment.* 等
 * 后台配置因为标了 public 就意外出现在公开响应里。
 */
@Controller('settings')
export class SettingsController {
  constructor(
    private readonly settings: SettingsService,
    private readonly settingImages: SettingImageService,
  ) {}

  @Get()
  async read() {
    const [upload, name, logo, timezone] = await Promise.all([
      this.settings.uploadLimits(),
      this.settings.get<string>('brand.name'),
      this.settings.get<string>('brand.logo'),
      this.settings.get<string>('system.timezone'),
    ]);
    return {
      upload,
      brand: {
        name: name.trim() || '货觉AI',
        logoUrl: await this.settingImages.displayUrl(logo),
      },
      timezone,
    };
  }
}
