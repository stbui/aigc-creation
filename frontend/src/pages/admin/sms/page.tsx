import { useMemo, useState } from 'react';
import { MessageSquare, RefreshCw, Send } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  ActionButton,
  AdminPage,
  FormField,
  ListError,
  Notice,
  Panel,
  PageSkeleton,
  RefreshButton,
  SaveBar,
  SelectField,
  SkeletonPanel,
  StaleError,
  TextField,
  ToneBadge,
} from './components';
import { SMS_KEYS, SMS_PROVIDER_OPTIONS } from './constants';
import { useAdmin } from './hooks';
import { useSmsChannel } from './useSmsChannel';
import { useSmsConfig } from './useSmsConfig';
import { providerFrom, providerReady, settingText } from './utils';

export function AdminSmsPage() {
  const { can } = useAdmin();
  const writable = can('setting.write');
  const inspectable = can('message.write');
  const config = useSmsConfig();
  const channel = useSmsChannel(inspectable);
  const [testPhone, setTestPhone] = useState('');
  const provider = providerFrom(config.valueFor(SMS_KEYS.provider));
  const readiness = useMemo(
    () => providerReady(provider, config.valueFor, config.configuredFor),
    [provider, config],
  );

  if (config.loading && !config.settings)
    return (
      <PageSkeleton
        title="短信通道"
        description="正在读取短信服务商与投递配置"
        body={<SkeletonPanel rows={10} />}
      />
    );
  if (config.error && !config.settings)
    return <ListError error={config.error} onRetry={() => void config.reload()} />;
  if (!config.settings)
    return <ListError error="暂无短信配置项" onRetry={() => void config.reload()} />;

  const field = (key: string, label?: string) => {
    const item = config.itemFor(key);
    if (!item) return null;
    return (
      <FormField key={key} label={label || item.label} hint={item.description}>
        <TextField
          value={config.clearPending(key) ? '' : settingText(config.valueFor(key))}
          onChange={(value) => config.setValue(key, value)}
          disabled={!writable || config.clearPending(key)}
          type={item.control === 'password' ? 'password' : 'text'}
          maxLength={item.maxLength}
          ariaLabel={label || item.label}
          placeholder={item.sensitive && config.configuredFor(key) ? '留空保持当前密钥' : '请输入'}
        />
      </FormField>
    );
  };

  return (
    <AdminPage
      title="短信通道"
      description={
        writable
          ? '统一管理短信服务商、签名、模板与测试投递。保存后即时影响后续验证码短信。'
          : '当前账号仅可查看短信通道配置和生效状态。'
      }
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <RefreshButton
            label="刷新状态"
            variant="ghost"
            loading={channel.loading}
            onRefresh={() => void channel.reload()}
          />
          <ActionButton asChild variant="outline" size="sm">
            <Link to="/admin/notifications">
              <Send data-icon="inline-start" />
              消息通知
            </Link>
          </ActionButton>
          <ToneBadge tone={config.dirtyCount > 0 ? 'warn' : 'success'}>
            {config.dirtyCount > 0 ? `${config.dirtyCount} 项未保存` : '已保存'}
          </ToneBadge>
        </div>
      }
    >
      {config.error ? (
        <StaleError error={config.error} onRetry={() => void config.reload()} />
      ) : null}
      {!writable ? (
        <Notice tone="locked" title="仅查看模式" className="mb-4">
          当前账号没有系统设置写权限，无法保存短信配置。
        </Notice>
      ) : null}
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-4">
          <Panel
            title="投递通道"
            note="选择通道后填写对应配置。配置不完整时，系统会明确显示不会真实发送。"
          >
            <div className="grid gap-2 md:grid-cols-3">
              {SMS_PROVIDER_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={provider === option.value}
                  disabled={!writable}
                  onClick={() => config.setValue(SMS_KEYS.provider, option.value)}
                  className={
                    provider === option.value
                      ? 'rounded-lg border border-border-strong bg-accent/60 p-3 text-left'
                      : 'rounded-lg border border-border bg-card p-3 text-left hover:bg-surface-hover'
                  }
                >
                  <span className="flex items-center gap-2 text-[13px] font-semibold text-foreground">
                    <MessageSquare className="size-4" aria-hidden />
                    {option.label}
                  </span>
                  <span className="mt-1 block text-[12px] leading-5 text-muted-foreground">
                    {option.description}
                  </span>
                </button>
              ))}
            </div>
            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              {provider === 'http' ? (
                <>
                  {field(SMS_KEYS.apiUrl)}
                  {field(SMS_KEYS.apiKey)}
                </>
              ) : null}
              {provider === 'aliyun' ? (
                <>
                  {field(SMS_KEYS.aliyunAccessKeyId)}
                  {field(SMS_KEYS.aliyunAccessKeySecret)}
                  {field(SMS_KEYS.aliyunSignName)}
                  {field(SMS_KEYS.aliyunTemplateCode)}
                  {field(SMS_KEYS.aliyunRegion)}
                </>
              ) : null}
            </div>
          </Panel>
          <Panel
            title="短信身份"
            note="通用签名用于自定义接口，也作为阿里云未填写专用签名时的备用值。"
          >
            <div className="grid gap-4 lg:grid-cols-2">
              {field(SMS_KEYS.sign)}
              {field(SMS_KEYS.template)}
            </div>
          </Panel>
        </div>
        <aside className="flex min-w-0 flex-col gap-4 xl:sticky xl:top-4">
          <Panel title="测试短信" note="请输入自己的手机号，确认服务商签名、模板与凭据均能工作。">
            <FormField label="手机号码" hint="测试短信会发送固定验证码 123456。">
              <TextField
                value={testPhone}
                onChange={setTestPhone}
                disabled={!inspectable || channel.testing}
                ariaLabel="测试手机号码"
                placeholder="请输入手机号码"
              />
            </FormField>
            <ActionButton
              className="mt-3 w-full"
              disabled={!inspectable || channel.testing || !/^\+?[0-9]{5,20}$/.test(testPhone)}
              onClick={() => void channel.sendTest(testPhone)}
            >
              {channel.testing ? (
                <RefreshCw data-icon="inline-start" className="animate-spin" />
              ) : (
                <Send data-icon="inline-start" />
              )}
              发送测试短信
            </ActionButton>
            {!inspectable ? (
              <p className="mt-2 text-[12px] text-muted-foreground">当前账号无测试发信权限。</p>
            ) : null}
          </Panel>
          <Panel title="当前状态" note="状态来自后端实际生效通道，不由页面草稿推断。">
            <div className="flex flex-col gap-3 text-[12px]">
              <StatusLine
                label="配置"
                value={readiness.message}
                tone={readiness.ready ? 'success' : 'warn'}
              />
              <StatusLine
                label="生效通道"
                value={
                  channel.loading
                    ? '确认中…'
                    : channel.error
                      ? '读取失败'
                      : channel.channel?.delivers
                        ? `可实际发送 · ${channel.channel.provider}`
                        : '不会实际发送'
                }
                tone={channel.channel?.delivers ? 'success' : 'warn'}
              />
              <StatusLine
                label="短信签名"
                value={
                  channel.channel?.sign || settingText(config.valueFor(SMS_KEYS.sign)) || '未设置'
                }
                tone="neutral"
              />
            </div>
          </Panel>
        </aside>
      </div>
      {config.dirtyCount > 0 ? (
        <SaveBar>
          <span className="min-w-0 flex-1 text-xs text-muted-foreground">
            共有 {config.dirtyCount} 项短信配置待保存
          </span>
          <ActionButton variant="secondary" disabled={config.saving} onClick={config.discard}>
            放弃变更
          </ActionButton>
          <ActionButton disabled={config.saving} onClick={() => void config.save()}>
            保存配置
          </ActionButton>
        </SaveBar>
      ) : null}
    </AdminPage>
  );
}

function StatusLine({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: 'success' | 'warn' | 'neutral';
}) {
  const color =
    tone === 'success'
      ? 'bg-success-text'
      : tone === 'warn'
        ? 'bg-warn-text'
        : 'bg-muted-foreground';
  return (
    <div className="flex items-start gap-2">
      <span className={`mt-1.5 size-1.5 shrink-0 rounded-full ${color}`} aria-hidden />
      <span className="w-14 shrink-0 text-muted-foreground">{label}</span>
      <span className="min-w-0 flex-1 text-foreground">{value}</span>
    </div>
  );
}
