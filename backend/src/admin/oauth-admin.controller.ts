import { Body, Controller, Delete, Get, Param, Put } from '@nestjs/common';
import { RequirePermission } from './admin.decorator';
import { PERMISSIONS } from './permissions';
import { OAuthAdminProvider, OAuthAdminService } from './oauth-admin.service';
import { OAuthProviderConfigDto } from './dto/oauth-admin.dto';

@Controller('admin/oauth')
export class OAuthAdminController {
  constructor(private readonly oauth: OAuthAdminService) {}

  @Get('providers')
  @RequirePermission(PERMISSIONS.settingRead)
  list() {
    return this.oauth.list();
  }

  @Put('providers/:id')
  @RequirePermission(PERMISSIONS.settingWrite)
  upsert(
    @Param('id') id: string,
    @Body() dto: OAuthProviderConfigDto,
  ) {
    return this.oauth.upsert({ ...dto, id, clientSecret: dto.clientSecret ?? '' } as OAuthAdminProvider);
  }

  @Delete('providers/:id')
  @RequirePermission(PERMISSIONS.settingWrite)
  remove(@Param('id') id: string) {
    return this.oauth.remove(id);
  }
}
