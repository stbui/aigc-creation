import { Panel } from './components';

/**
 * 安全说明：只读，没有运行时配置项。
 *
 * 令牌有效期与密码最小长度都由部署环境和发布版本决定，本页不给在线编辑入口，
 * 也不伪造保存条。两项合并在一个面板里平铺，避免为两段说明再开一块区域。
 */
export function SettingsSecuritySection() {
  return (
    <Panel narrow className="mb-0" title="安全策略" note="只读 · 由部署环境维护">
      <div className="flex flex-col gap-4">
        <div>
          <p className="text-[13px] font-semibold text-foreground">登录令牌有效期</p>
          <p className="mt-1 text-[12px] leading-5 text-muted-foreground">
            由启动环境变量 <code className="rounded bg-surface-muted px-1 py-0.5">JWT_TTL</code> 控制，修改后需重启全部后端实例，新签发的令牌才用新有效期。
          </p>
        </div>
        <div>
          <p className="text-[13px] font-semibold text-foreground">密码最小长度</p>
          <p className="mt-1 text-[12px] leading-5 text-muted-foreground">
            注册、重置密码与修改密码均要求至少 6 位。调整规则需改后端校验并重新发布。
          </p>
        </div>
      </div>
    </Panel>
  );
}
