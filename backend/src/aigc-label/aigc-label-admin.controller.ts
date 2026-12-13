import { Body, Controller, Get, Put } from '@nestjs/common';

import { AdminUser, RequirePermission } from '../admin/admin.decorator';
import { PERMISSIONS } from '../admin/permissions';
import { AigcLabelService } from './aigc-label.service';
import { UpdateAigcLabelDto } from './dto';

/**
 * 后台「AI 标识」页。
 *
 * 权限沿用 `setting.read` / `setting.write`：这是发给全体用户的合规标识，
 * 与站点设置同一批人授权，不另开权限点（新增权限点意味着角色矩阵再迁一次）。
 */
@Controller('admin/aigc-label')
export class AdminAigcLabelController {
  constructor(private readonly label: AigcLabelService) {}

  @Get()
  @RequirePermission(PERMISSIONS.settingRead)
  read() {
    return this.label.adminView();
  }

  @Put()
  @RequirePermission(PERMISSIONS.settingWrite)
  async update(@Body() dto: UpdateAigcLabelDto, @AdminUser() user: AdminUser) {
    await this.label.save(
      { spec: dto.spec, badgePngBase64: dto.badgePngBase64 },
      user.email,
    );
    return this.label.adminView();
  }
}
