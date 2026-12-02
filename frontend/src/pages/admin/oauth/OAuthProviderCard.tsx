import { Globe, KeyRound, MessageCircle, MessageSquare, ShieldCheck } from 'lucide-react';

import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  RowMenu,
  ToneBadge,
} from './components';
import { OAUTH_TYPE_LABELS } from './constants';
import { cn } from './utils';
import type { OAuthAdminProvider } from './types';

/** 协议类型对应的图标；当前 lucide 版本没有品牌图标，统一用语义图标区分。 */
const TYPE_ICONS = {
  google: Globe,
  github: KeyRound,
  feishu: MessageSquare,
  wechat: MessageCircle,
  oidc: ShieldCheck,
} as const;

/** 单张第三方登录服务商卡片：协议、启用状态与关键配置一眼可见。 */
export function OAuthProviderCard({
  provider,
  editable,
  onEdit,
  onRemove,
}: {
  provider: OAuthAdminProvider;
  editable: boolean;
  onEdit: () => void;
  onRemove: () => void;
}) {
  const Icon = TYPE_ICONS[provider.type] ?? KeyRound;
  return (
    <Card
      data-testid={`admin-oauth-provider-${provider.id}`}
      className={cn(
        'group relative gap-0 overflow-hidden rounded-lg border-border bg-card py-0 shadow-none transition-colors duration-150 hover:border-brand-border hover:bg-surface-hover focus-within:border-brand-border',
        !provider.enabled && 'hover:border-border-strong',
      )}
    >
      <CardHeader className="gap-3 px-4 pt-4 pb-3">
        <div className="flex min-w-0 items-start gap-3">
          <span
            className={cn(
              'flex size-9 shrink-0 items-center justify-center rounded-lg transition-colors duration-150',
              provider.enabled
                ? 'bg-success-soft text-success-text group-hover:bg-brand-subtle group-hover:text-brand'
                : 'bg-surface-muted text-muted-foreground',
            )}
          >
            <Icon className="size-4" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle className="text-[14px]">{provider.name}</CardTitle>
              <ToneBadge tone={provider.enabled ? 'success' : 'neutral'}>
                {provider.enabled ? '已启用' : '已停用'}
              </ToneBadge>
            </div>
            <CardDescription className="mt-1 text-[12px] leading-5">
              {OAUTH_TYPE_LABELS[provider.type] ?? provider.type}
              <span className="mx-1.5">·</span>
              <code className="font-mono">{provider.id}</code>
            </CardDescription>
          </div>
          {editable && (
            <RowMenu
              label={`${provider.name} 操作`}
              items={[
                { key: 'edit', label: '编辑', onSelect: onEdit },
                { key: 'remove', label: '删除', danger: true, separator: true, onSelect: onRemove },
              ]}
            />
          )}
        </div>
      </CardHeader>

      <CardContent className="grid gap-3 border-t border-border-row px-4 py-3 text-[12px] leading-5 sm:grid-cols-2">
        <CardField label="Client ID" value={provider.clientId} mono />
        <CardField label="Scopes" value={provider.scopes} />
        <CardField label="回调地址" value={provider.redirectUri} mono className="sm:col-span-2" />
      </CardContent>
      <CardFooter className="justify-between border-t border-border-row bg-surface-muted px-4 py-2.5 text-[12px]">
        <span className="text-muted-foreground">应用密钥</span>
        <ToneBadge tone={provider.clientSecretConfigured ? 'success' : 'warn'}>
          {provider.clientSecretConfigured ? '已配置' : '未配置'}
        </ToneBadge>
      </CardFooter>
    </Card>
  );
}

function CardField({
  label,
  value,
  mono = false,
  className,
}: {
  label: string;
  value: string;
  mono?: boolean;
  className?: string;
}) {
  return (
    <div className={cn('flex min-w-0 flex-col gap-0.5', className)}>
      <span className="text-muted-foreground">{label}</span>
      <span
        className={`min-w-0 break-all text-foreground${mono ? ' font-mono' : ''}`}
        title={value}
      >
        {value || '—'}
      </span>
    </div>
  );
}
