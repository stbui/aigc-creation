import { useMemo, useState } from 'react';
import { Check, PlugZap, ShieldCheck } from 'lucide-react';
import {
  ActionButton,
  FormDrawer,
  FormField,
  Notice,
  NumberField,
  SelectField,
  SwitchField,
  TextField,
} from './components';
import { FIELD_PAIRS, GROUP_NOTE, VENDOR_META, VENDOR_ORDER } from './constants';
import type {
  CloudVendorId,
  StorageBackendId,
  StorageConfigField,
  StorageConfigView,
  StorageTestResult,
} from './types';
import { buildAddressExample, cn, findVendor, formatDateTime, toFieldRows, vendorWarning } from './utils';

/** 抽屉内的分区顺序；未标注 group 的字段落在末尾。 */
const GROUP_ORDER = ['连接位置', '读取出口', '服务端凭据', '高级'];

function groupFields(fields: StorageConfigField[]): Array<{ title: string; fields: StorageConfigField[] }> {
  const buckets = new Map<string, StorageConfigField[]>();
  for (const field of fields) {
    const key = field.group ?? '其他';
    const list = buckets.get(key) ?? [];
    list.push(field);
    buckets.set(key, list);
  }
  const order = [...GROUP_ORDER, ...Array.from(buckets.keys()).filter((key) => !GROUP_ORDER.includes(key))];
  return order.filter((key) => buckets.has(key)).map((key) => ({ title: key, fields: buckets.get(key)! }));
}

/**
 * 存储后端配置抽屉。
 *
 * 字段由后端 `STORAGE_CONFIG_FIELDS` 驱动，前端不写死字段名；这里只负责
 * 分组、两列排版、厂商选择卡与链接预览。
 *
 * 密钥字段初始为空，提示展示后端下发的脱敏值；留空提交 = 沿用库中旧值。
 * 先测后存：测试用当前草稿构造临时 provider，不落库、不影响默认后端；
 * 任一字段改动后测试结论标记为过期。
 */
export function StorageConfigDrawer({
  backend,
  view,
  open,
  saving,
  testing,
  onClose,
  onSubmit,
  onTest,
}: {
  backend: StorageBackendId;
  view: StorageConfigView;
  open: boolean;
  saving: boolean;
  testing: boolean;
  onClose: () => void;
  onSubmit: (values: Record<string, string>) => void;
  onTest: (values: Record<string, string>) => Promise<{ ok: boolean; message: string; latencyMs?: number }>;
}) {
  /* 只把非密钥字段的当前值灌入草稿；密钥一律空串（留空 = 沿用）。 */
  const initial = useMemo(
    () =>
      Object.fromEntries(
        view.fields.map((field) => [
          field.name,
          field.secret ? '' : (view.values[field.name] ?? field.default ?? ''),
        ]),
      ) as Record<string, string>,
    [view.fields, view.values],
  );
  const [draft, setDraft] = useState<Record<string, string>>(initial);
  const [test, setTest] = useState<StorageTestResult | null>(null);

  const groups = useMemo(() => groupFields(view.fields), [view.fields]);
  const vendor = findVendor(draft.vendor);
  const warning = vendorWarning(backend, draft);
  const example = buildAddressExample(backend, draft);
  const isDirty = view.fields.some((field) =>
    field.secret ? Boolean(draft[field.name]) : draft[field.name] !== initial[field.name],
  );

  const patch = (name: string, value: string) => {
    setDraft((current) => ({ ...current, [name]: value }));
    // 任一字段变化后，之前的测试结论不再代表当前草稿
    setTest((previous) => (previous ? { ...previous, stale: true } : previous));
  };

  const runTest = async () => {
    setTest(null);
    const result = await onTest(draft);
    setTest(result);
  };

  const title =
    backend === 'local'
      ? '本地访问地址'
      : vendor
        ? `${VENDOR_META[vendor].label} 连接配置`
        : '云对象存储连接配置';
  const description =
    backend === 'local'
      ? '决定本地素材链接的域名前缀；留空时返回同源 /uploads 相对路径。'
      : '保存后即时生效，无需重启服务。建议先用当前草稿测试连接，再落库。';

  return (
    <FormDrawer
      open={open}
      onClose={onClose}
      size="lg"
      title={title}
      description={description}
      busy={saving}
      dirty={isDirty}
      submitLabel="保存配置"
      onSubmit={() => onSubmit(draft)}
      extraFooter={
        <ActionButton
          variant="secondary"
          icon={PlugZap}
          disabled={testing || saving}
          onClick={() => void runTest()}
        >
          {testing ? '测试中…' : '测试连接'}
        </ActionButton>
      }
    >
      <div
        data-testid="admin-storage-audit"
        className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-[6px] border border-border bg-surface-muted px-3 py-2 text-[12px] text-muted-foreground"
      >
        <span>配置状态：{view.source === 'db' ? '已保存' : '尚未保存'}</span>
        {view.updatedAt && <span>最后保存 {formatDateTime(view.updatedAt)}</span>}
        {view.updatedBy && <span>操作人 {view.updatedBy}</span>}
      </div>

      {backend === 'local' ? (
        <Notice tone="info" title="访问地址规则">
          填写的地址会直接拼在对象 key 之前，应能映射到 uploads 目录；不要带查询参数或片段。留空时返回
          /uploads 相对路径，由前端同源代理。
        </Notice>
      ) : (
        <Notice tone="info" title="凭据只以密文入库" icon={<ShieldCheck className="size-4 shrink-0" aria-hidden />}>
          页面仅回显脱敏值，密钥留空表示沿用原值；连接参数不读取环境变量，保存后即时生效。
        </Notice>
      )}

      {test && <TestResultNotice result={test} />}

      {warning && (
        <Notice tone={warning.tone} title={warning.title}>
          {warning.body}
        </Notice>
      )}

      {groups.map((group, index) => {
        const rows = toFieldRows(group.fields, FIELD_PAIRS);
        return (
          <section key={group.title} className="flex flex-col gap-3" data-testid="admin-storage-group">
            <div className="flex items-start gap-2.5">
              <span className="mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-full border border-border bg-surface-muted font-mono text-[12px] tabular-nums text-ink-mid">
                {String(index + 1).padStart(2, '0')}
              </span>
              <div className="min-w-0">
                <h4 className="text-[13px] leading-5 font-semibold text-foreground">{group.title}</h4>
                <p className="text-[12px] leading-4 text-muted-foreground">
                  {GROUP_NOTE[group.title] ?? '按后端字段定义展示。'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 items-start gap-3">
              {rows.map((row) => {
                const vendorField = row.find((field) => field.name === 'vendor' && field.type === 'select');
                if (vendorField) {
                  return (
                    <div key={vendorField.name} className="col-span-2">
                      <VendorPicker
                        field={vendorField}
                        value={draft[vendorField.name] ?? ''}
                        onChange={(value) => patch(vendorField.name, value)}
                      />
                    </div>
                  );
                }
                return row.map((field) => (
                  <div key={field.name} className={cn(row.length === 1 && 'col-span-2')}>
                    <FieldControl
                      field={field}
                      value={draft[field.name] ?? ''}
                      secretConfigured={view.secretConfigured[field.name] === true}
                      secretMasked={view.secretMasked[field.name]}
                      onChange={(value) => patch(field.name, value)}
                    />
                  </div>
                ));
              })}
            </div>
          </section>
        );
      })}

      <div className="rounded-[6px] border border-border bg-surface-muted px-3 py-2.5">
        <div className="flex items-center justify-between gap-3">
          <span className="text-[12px] font-medium text-foreground">链接示例</span>
          <span className="font-mono text-[12px] text-ink-faint">storageKey</span>
        </div>
        <code className="mt-1.5 block break-all font-mono text-[12px] leading-4 text-foreground">
          {example.url}
        </code>
        <p className="mt-1.5 text-[12px] leading-4 text-muted-foreground">{example.note}</p>
      </div>
    </FormDrawer>
  );
}

function TestResultNotice({ result }: { result: StorageTestResult }) {
  if (result.stale) {
    return (
      <div data-testid="admin-storage-test-result" data-state="stale">
        <Notice tone="warn" title="配置已变化">
          连接字段在上次测试后又有改动，请重新测试后再保存。
        </Notice>
      </div>
    );
  }
  if (result.ok) {
    return (
      <div data-testid="admin-storage-test-result" data-state="ok">
        <Notice tone="success" title="连接测试通过">
          {result.message}
          {result.latencyMs ? ` · ${result.latencyMs}ms` : ''}
        </Notice>
      </div>
    );
  }
  return (
    <div data-testid="admin-storage-test-result" data-state="failed">
      <Notice tone="danger" title="连接测试失败">
        {result.message}
      </Notice>
    </div>
  );
}

/** 厂商选择卡：直接展示 SDK、Region 与域名要求，避免选错协议。 */
function VendorPicker({
  field,
  value,
  onChange,
}: {
  field: StorageConfigField;
  value: string;
  onChange: (value: CloudVendorId) => void;
}) {
  return (
    <div>
      <div className="text-[13px] font-medium text-foreground">
        {field.label}
        {field.required && <span className="ml-0.5 text-destructive">*</span>}
      </div>
      <p className="mt-0.5 text-[12px] leading-4 text-muted-foreground">
        每个厂商使用官方 SDK；选错厂商时签名算法与图片处理语法都不匹配。
      </p>
      <div role="radiogroup" aria-label={field.label} className="mt-2 grid grid-cols-3 gap-2">
        {VENDOR_ORDER.map((id) => {
          const meta = VENDOR_META[id];
          const active = value === id;
          return (
            <label
              key={id}
              className={cn(
                'flex cursor-pointer flex-col rounded-[8px] border px-3 py-2.5 transition-colors focus-within:ring-1 focus-within:ring-ring/40',
                active
                  ? 'border-foreground bg-surface-muted'
                  : 'border-border bg-card hover:border-ink-300',
              )}
            >
              <input
                type="radio"
                name="storage-vendor"
                value={id}
                checked={active}
                onChange={() => onChange(id)}
                className="sr-only"
              />
              <span className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-semibold text-foreground">{meta.label}</span>
                {active && <Check className="size-3.5 text-foreground" aria-hidden />}
              </span>
              <code className="mt-1 block font-mono text-[12px] text-muted-foreground">{meta.sdk}</code>
              <span className="mt-1.5 text-[12px] leading-4 text-ink-faint">
                {meta.regionRequired ? 'Region 必填' : '无需 Region'} ·{' '}
                {meta.domainRequired ? '域名必填' : '域名可选'}
              </span>
            </label>
          );
        })}
      </div>
    </div>
  );
}

function FieldControl({
  field,
  value,
  secretConfigured,
  secretMasked,
  onChange,
}: {
  field: StorageConfigField;
  value: string;
  secretConfigured: boolean;
  secretMasked?: string;
  onChange: (value: string) => void;
}) {
  const hint = field.secret
    ? secretConfigured
      ? `已配置 ${secretMasked ?? ''} · 留空表示不修改`
      : '尚未配置；首次保存需要填写'
    : field.hint;

  if (field.type === 'switch') {
    return (
      <FormField label={field.label} hint={hint}>
        <SwitchField
          checked={value === 'true'}
          onChange={(checked) => onChange(checked ? 'true' : 'false')}
          ariaLabel={field.label}
        />
      </FormField>
    );
  }

  if (field.type === 'select') {
    return (
      <FormField label={field.label} hint={hint}>
        <SelectField
          value={value || undefined}
          onChange={(next) => onChange(next ?? '')}
          options={field.options ?? []}
          ariaLabel={field.label}
          placeholder={field.placeholder}
        />
      </FormField>
    );
  }

  if (field.type === 'number') {
    return (
      <FormField label={field.label} hint={hint}>
        <NumberField
          value={value === '' ? undefined : Number(value)}
          min={field.min}
          max={field.max}
          ariaLabel={field.label}
          onChange={(next) => onChange(next === undefined ? '' : String(next))}
        />
      </FormField>
    );
  }

  return (
    <FormField label={field.label} required={field.required} hint={hint}>
      <TextField
        ariaLabel={field.label}
        type={field.type === 'password' ? 'password' : 'text'}
        value={value}
        onChange={onChange}
        placeholder={field.secret && secretConfigured ? '留空不修改' : (field.placeholder ?? '')}
        maxLength={512}
      />
    </FormField>
  );
}
