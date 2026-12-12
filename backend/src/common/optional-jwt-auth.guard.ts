import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { JwtPayload, JwtService } from './jwt.service';
import { AuthUserCacheService } from './auth-user-cache.service';

/**
 * **可选**鉴权守卫。
 *
 * 与 JwtAuthGuard 的区别: 无 token / token 失效时**放行**而非拒绝,
 * 仅在 token 有效时写入 `request.user`。
 *
 * 存在的唯一理由: 促销弹窗位这类**匿名也要展示**的公开数据,
 * 需要按登录态做人群定向 (如"仅新用户可见")。若一律公开则定向失效,
 * 若强制登录则未登录访客首屏最大的一块转化位直接消失。
 *
 */
@Injectable()
export class OptionalJwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly authUsers: AuthUserCacheService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const authHeader: string | undefined = request.headers['authorization'];

    if (!authHeader || !authHeader.startsWith('Bearer ')) return true;

    const token = authHeader.slice('Bearer '.length).trim();
    let payload: JwtPayload;
    try {
      payload = this.jwt.verify(token);
    } catch {
      // 令牌无效按未登录处理: 公开接口不该因过期 token 而 401,
      // 那会让用户刷新页面就白屏, 且掩盖了"这个接口本来就不需要登录"的事实
      request.user = undefined;
      return true;
    }

    const user = await this.authUsers.get(payload.sub);
    request.user =
      user && user.status === 'active' && (payload.tv ?? 0) === user.tokenVersion
        ? { id: user.id, email: user.email }
        : undefined;
    return true;
  }
}
