import {
  ArrayMaxSize,
  IsArray,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from "class-validator";
import { Transform } from "class-transformer";
import { USER_ROLES, type UserRole } from "../permissions";
import { PageQueryDto } from "../../common/dto/page-query.dto";

/** 最近登录条数。上限 200 与 service 端收敛值一致 */
export class RecentLoginsQueryDto {
  @IsOptional()
  @Transform(({ value }) => (value === undefined ? undefined : Number(value)))
  @IsInt({ message: "limit 必须是整数" })
  @Min(1, { message: "limit 最小为 1" })
  @Max(200, { message: "limit 最大为 200" })
  limit?: number;
}

/** 用户列表查询 */
export class UserListQueryDto extends PageQueryDto {
  /** 邮箱前缀或包含匹配。模糊查询不走索引, 但用户表量级可控 */
  @IsOptional()
  @IsString()
  @MaxLength(120)
  keyword?: string;

  @IsOptional()
  @IsIn(USER_ROLES, { message: "role 取值非法" })
  role?: string;

  @IsOptional()
  @IsIn(["active", "disabled", "deleted"], { message: "status 取值非法" })
  status?: string;

  /** 注册时间下界 (ISO 字符串) */
  @IsOptional()
  @IsString()
  from?: string;

  /** 注册时间上界 (ISO 字符串) */
  @IsOptional()
  @IsString()
  to?: string;

  /** 运营分群：从未登录 / 30 天未登录 / 无可见任务 */
  @IsOptional()
  @IsIn(["never_login", "inactive_30d", "no_tasks"], {
    message: "segment 取值非法",
  })
  segment?: "never_login" | "inactive_30d" | "no_tasks";

  /** 会员状态：有生效中的会员记录 / 没有 */
  @IsOptional()
  @IsIn(["member", "non_member"], { message: "membership 取值非法" })
  membership?: "member" | "non_member";
}

/** 禁用/启用 */
export class ChangeUserStatusDto {
  @IsIn(["active", "disabled"], { message: "只能设为正常或禁用" })
  status!: "active" | "disabled";

}

/** 角色变更 */
export class ChangeUserRoleDto {
  @IsIn(USER_ROLES, { message: "role 取值非法" })
  role!: UserRole;

}

/** 物理删除 */
export class DeleteUserDto {
  /** 物理删除确认词。仅 hard=true 时校验, 软注销无需确认词 */
  @IsOptional()
  @IsString()
  confirm?: string;
}

/**
 * 批量启用 / 禁用 / 注销。
 *
 * 三个动作共用一个端点，权限与前端确认强度不同：
 * - `disable` / `enable` 可逆，走 `user.disable`，确认框只做数量提示；
 * - `delete` 不可逆（软注销：清空作品与积分、匿名化账号），走 `user.delete`，
 *   且必须带确认词，单次上限收紧到 20 条 —— 见 `AdminUsersService.batchDelete`。
 */
export class UserBatchDto {
  @IsArray()
  @ArrayMaxSize(100, { message: "单次批量最多 100 条" })
  @IsString({ each: true })
  ids!: string[];

  @IsIn(["disable", "enable", "delete", "purge"], {
    message: "action 只能是 disable、enable、delete 或 purge",
  })
  action!: "disable" | "enable" | "delete" | "purge";

  /** `action=delete` / `purge` 必填：手工键入了「删除」才执行，防止全选后误点 */
  @IsOptional()
  @IsString()
  confirm?: string;
}
