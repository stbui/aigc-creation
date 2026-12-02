import { Controller } from 'react-hook-form';
import { ActionButton, SwitchField, TextField, ToneBadge } from './components';
import type { OAuthForm, OAuthSettingItem } from './types';

export function OAuthSettingRow({
  item, form, dirty, clearing, editable, onRevert, onClear,
}: {
  item: OAuthSettingItem;
  form: OAuthForm;
  dirty: boolean;
  clearing: boolean;
  editable: boolean;
  onRevert: () => void;
  onClear: () => void;
}) {
  const configured = Boolean(item.hasSecret || item.overridden);
  const label = item.key.endsWith('.enabled') ? '启用' : item.label;
  const hint = item.sensitive
    ? `${item.description} ${clearing
      ? '保存后将移除当前密钥。'
      : configured
        ? `已配置${item.secretMask ? ` ${item.secretMask}` : ''}；留空保持当前密钥。`
        : '尚未配置；密钥加密保存，页面不会显示明文。'}`
    : item.description;

  return (
    <div className="border-b border-border-row py-4 first:pt-0 last:border-b-0 last:pb-0">
      <div className="grid grid-cols-[minmax(120px,180px)_minmax(0,1fr)] items-start gap-x-4 gap-y-1.5">
        <div className="flex min-h-8 items-center gap-2 text-[13px] font-medium text-foreground">
          <span>{label}：</span>
          {dirty && <ToneBadge tone="warn">待保存</ToneBadge>}
          {clearing && <ToneBadge tone="warn">待恢复默认</ToneBadge>}
        </div>
        <Controller
          control={form.control}
          name={item.key}
          render={({ field }) =>
            item.type === 'boolean' ? (
              <SwitchField
                checked={Boolean(field.value)}
                onChange={field.onChange}
                disabled={!editable || clearing}
                ariaLabel={label}
              />
            ) : (
              <TextField
                value={String(clearing ? item.default ?? '' : field.value ?? '')}
                onChange={(next) => {
                  if (item.sensitive && next === '') {
                    form.setValue(item.key, '', { shouldDirty: false });
                    return;
                  }
                  field.onChange(next);
                }}
                disabled={!editable || clearing}
                ariaLabel={label}
                type={item.control === 'password' ? 'password' : 'text'}
                maxLength={item.maxLength}
                placeholder={item.sensitive ? (configured ? '留空保持不变' : '请输入配置值') : '请输入'}
                className="w-full"
              />
            )
          }
        />
        <p className="col-start-2 min-w-0 text-[12px] leading-5 text-muted-foreground">{hint}</p>
      {(dirty || clearing || (item.overridden && editable)) && (
        <div className="col-start-2 mt-1 flex items-center justify-end gap-1">
          {(dirty || clearing) && (
            <ActionButton variant="ghost" size="xs" onClick={onRevert} disabled={!editable}>
              撤销
            </ActionButton>
          )}
          {item.overridden && !clearing && editable && (
            <ActionButton variant="ghost" size="xs" onClick={onClear}>
              恢复默认
            </ActionButton>
          )}
        </div>
      )}
      </div>
    </div>
  );
}
