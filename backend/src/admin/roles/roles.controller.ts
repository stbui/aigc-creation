import { Body, Controller, Get, Patch, Query } from '@nestjs/common';
import { RequirePermission } from '../admin.decorator';
import { AdminRoleService } from '../admin-role.service';
import { PERMISSIONS, ROLE_LABELS, isAdminRole } from '../permissions';
// ⚠️ DTO 必须用值导入 (不能用 `import type`)。
// `import type` 会在编译期抹掉类的运行时值, 使 design:paramtypes 退化成 Function,
// ValidationPipe 因此无法识别类型 —— @Body 拿到的是未校验的原始 body,
// 结果是「请求 200 但 DTO 上一个字段都没生效」, 比直接报错更难排查。
import { RoleListQueryDto, UpdateRolePermissionsDto } from '../dto/roles.dto';

/** 角色权限管理 */
@Controller('admin/roles')
export class AdminRolesController {
  constructor(private readonly roles: AdminRoleService) {}

  /**
   * 角色列表与各自的生效权限点。
   *
   * 返回的是**库里的实际值**而非代码默认值 —— 运营改过的权限要如实呈现,
   * 否则角色页会显示与实际不符的权限, 造成误操作。
   */
  @Get()
  @RequirePermission(PERMISSIONS.roleRead)
  async list(@Query() query: RoleListQueryDto) {
    const codes =
      query.code && isAdminRole(query.code)
        ? [query.code]
        : Object.keys(ROLE_LABELS).filter(isAdminRole);
    const items = [];
    for (const code of codes) {
      items.push({
        code,
        label: ROLE_LABELS[code] ?? code,
        builtIn: true,
        permissions: await this.roles.getPermissions(code),
      });
    }
    return { items };
  }

  /**
   * 更新角色权限点。
   *
   * 立即生效: AdminGuard/PermissionGuard 每次请求校验账号快照, 无需重启或重新登录。
   * 保护: 操作者自身的权限收窄也会立即生效 —— 这是刻意的,
   * "改完自己就锁在门外"是可接受的 (有其他 admin 可救), 换取的是权限确实收紧。
   */
  @Patch()
  @RequirePermission(PERMISSIONS.roleWrite)
  async updatePermissions(@Body() dto: UpdateRolePermissionsDto) {
    const changes = await this.roles.updatePermissions(
      dto.roles.map((role) => ({
        code: role.code,
        permissions: role.permissions,
      })),
    );

    return {
      roles: changes.map((change) => ({
        code: change.code,
        permissions: change.after,
      })),
    };
  }
}
