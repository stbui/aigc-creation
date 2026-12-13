import {
  Body,
  Controller,
  Get,
  Patch,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { deploymentUploadMaxBytes } from '../../common/image-formats';
import { RequirePermission, AdminUser } from '../admin.decorator';
import { AdminSettingsService } from '../settings.service';
import { PERMISSIONS } from '../permissions';
import { UpdateSettingsDto } from '../dto/settings.dto';

/** 系统设置 */
@Controller("admin/settings")
export class AdminSettingsController {
  constructor(private readonly settings: AdminSettingsService) {}

  /** 分组读取全部设置 */
  @Get()
  @RequirePermission(PERMISSIONS.settingRead)
  read() {
    return this.settings.readAll();
  }

  /** 上传帮助图片；返回稳定引用与签名预览地址，不直接修改设置值。 */
  @Post("upload")
  @RequirePermission(PERMISSIONS.settingWrite)
  @UseInterceptors(
    FileInterceptor("file", {
      storage: memoryStorage(),
      limits: { fileSize: deploymentUploadMaxBytes(), files: 1 },
    }),
  )
  async upload(@UploadedFile() file: Express.Multer.File | undefined) {
    return this.settings.uploadImage(file);
  }

  /**
   * 写入系统设置 / 恢复默认。
   *
   * kv 结构提交：`{ settings: { 'upload.maxSizeMb': 20 }, clears: ['refund.windowDays'] }`。
   * 键的合法性与取值范围由 `SETTING_DEFS` 校验，未知键直接 400。
   */
  @Patch()
  @RequirePermission(PERMISSIONS.settingWrite)
  async update(@Body() dto: UpdateSettingsDto, @AdminUser() user: AdminUser) {
    return this.settings.updateAll(
      dto?.settings ?? {},
      dto?.clears ?? [],
      user?.email ?? "admin",
    );
  }
}
