/**
 * 存储配置的纯函数与外部工具入口 —— 目录内文件的唯一外部工具来源。
 * 新增引用时在这里补一行 re-export。
 */

import { BACKEND_ORDER, KIND_LABEL, KIND_ORDER, META, STATUS_LABEL, STATUS_ORDER, VENDOR_META } from './constants';
import type {
  AddressExample,
  AdminAssetStats,
  CloudVendorId,
  DistributionRow,
  ReadinessStep,
  StorageBackendId,
  StorageBackendRow,
  StorageConfigField,
  StorageConfigView,
} from './types';

export { cn } from '~/admin-ui/components/admin';
export { formatBytes, formatDate, formatDateTime, formatNumber } from '~/admin-ui/components/admin';

/** 单段文案里最多展示的字符数，避免长错误信息撑破卡片。 */
const MESSAGE_LIMIT = 160;

function trimSlash(value?: string): string {
  return String(value ?? '').trim().replace(/\/+$/, '');
}

function pathPrefix(value?: string): string {
  return String(value ?? '')
    .trim()
    .replace(/^\/+|\/+$/g, '')
    .replace(/\/{2,}/g, '/');
}

/** 未知厂商返回 null，调用方保留通用文案。 */
export function findVendor(value?: string): CloudVendorId | null {
  const id = String(value ?? '').trim();
  return Object.prototype.hasOwnProperty.call(VENDOR_META, id) ? (id as CloudVendorId) : null;
}

export function vendorLabel(values: Record<string, string>): string | null {
  const vendor = findVendor(values.vendor);
  return vendor ? VENDOR_META[vendor].label : null;
}

/**
 * 容量分布的三组行：后端按固定顺序，来源与上架状态先按已知顺序、再补未知值
 * （原样显示，不静默丢弃）。占比按**条数**算 —— 素材域只下发按条数的分组。
 */
export function buildDistributionRows(stats: AdminAssetStats) {
  const backendRows: DistributionRow[] = BACKEND_ORDER.map((backend) => ({
    key: backend,
    label: META[backend].label,
    count: stats.byBackend[backend] ?? 0,
  }));
  const extra = <T extends string>(source: Record<string, number> | undefined, known: readonly T[], label: (key: string) => string) => [
    ...known.map((key) => ({ key, label: label(key), count: source?.[key] ?? 0 })),
    ...Object.keys(source ?? {})
      .filter((key) => !known.includes(key as T))
      .map((key) => ({ key, label: key, count: source[key] ?? 0 })),
  ];
  return {
    backendRows,
    kindRows: extra(stats.byKind, KIND_ORDER, (key) => KIND_LABEL[key] ?? key),
    statusRows: extra(stats.byStatus, STATUS_ORDER, (key) => STATUS_LABEL[key] ?? key),
  };
}

/** 云端接入的四步状态；本地后端不适用。 */
export function readinessSteps(row: StorageBackendRow | undefined): ReadinessStep[] {
  if (!row) return [];
  const saved = row.config.source === 'db';
  return [
    {
      key: 'save',
      title: '保存连接信息',
      desc: '厂商、区域、桶名与密钥以密文写入数据库。',
      state: saved ? 'done' : 'pending',
    },
    {
      key: 'credential',
      title: '校验必填项',
      desc: '凭据与厂商要求的 Region、域名齐全。',
      state: row.configured ? 'done' : 'pending',
    },
    {
      key: 'probe',
      title: '验证读写',
      desc: '真实写入并读回 1 字节探针，确认权限可用。',
      state: row.available ? 'done' : row.configured ? 'failed' : 'pending',
    },
    {
      key: 'active',
      title: '设为默认后端',
      desc: '之后的新上传与签名走该线路。',
      state: row.active ? 'done' : 'pending',
    },
  ];
}

/** 当前生效的素材 key 形态，用于概览条与地址规则。 */
export function buildKeyExample(backend: StorageBackendId, view: StorageConfigView | undefined): string {
  const suffix = 'original/202612/8f3a2c.png';
  if (backend === 'local') return `uploads/${suffix}`;
  const prefix = pathPrefix(view?.values.pathPrefix) || 'huojue';
  return `${prefix}/${suffix}`;
}

/**
 * 用抽屉草稿推导一条链接示例。
 *
 * 只做展示：真实链接由后端 SDK 生成，签名参数以占位符表示。
 */
export function buildAddressExample(
  backend: StorageBackendId,
  values: Record<string, string>,
): AddressExample {
  const keyCore = 'original/202612/8f3a2c.png';
  if (backend === 'local') {
    const base = trimSlash(values.publicBaseUrl);
    return {
      url: base ? `${base}/${keyCore}` : `/uploads/${keyCore}`,
      note: base
        ? '按服务器访问地址直接拼接对象 key；地址需能映射到 uploads 目录。'
        : '未配置地址时返回 /uploads 相对路径，由前端同源代理。',
    };
  }

  const vendor = findVendor(values.vendor);
  const prefix = pathPrefix(values.pathPrefix) || 'huojue';
  const key = `${prefix}/${keyCore}`;
  const bucket = String(values.bucket ?? '').trim() || '<bucket>';
  const region = String(values.region ?? '').trim() || '<region>';
  const signed = (values.accessMode ?? 'signed') !== 'public';
  const custom = trimSlash(values.publicBaseUrl);
  const base =
    vendor === 'tencent' && signed
      ? `https://${bucket}.cos.${region}.myqcloud.com`
      : custom ||
        (vendor === 'aliyun'
          ? `https://${bucket}.${region}.aliyuncs.com`
          : vendor === 'tencent'
            ? `https://${bucket}.cos.${region}.myqcloud.com`
            : vendor === 'qiniu'
              ? 'https://<空间绑定域名>'
              : 'https://<对象存储域名>');
  const expires = Number(values.urlExpiresSeconds);
  return {
    url: `${base}/${key}${signed ? '?Signature=…' : ''}`,
    note: signed
      ? `私有读取：链接由 SDK 现签，有效期 ${Number.isFinite(expires) && expires > 0 ? `${expires} 秒` : '默认 7 天'}。`
      : '公共读：直接拼接域名，不带签名；需自行保证桶或 CDN 的访问控制。',
  };
}

/** 厂商差异带来的保存前提醒；不再重复后端已有的硬校验。 */
export function vendorWarning(
  backend: StorageBackendId,
  values: Record<string, string>,
): { tone: 'warn' | 'info'; title: string; body: string } | null {
  if (backend !== 's3') return null;
  const vendor = findVendor(values.vendor);
  if (!vendor) return null;
  const domain = String(values.publicBaseUrl ?? '').trim();
  if (vendor === 'tencent' && values.accessMode !== 'public' && domain) {
    return {
      tone: 'warn',
      title: '腾讯云私有桶不接受自定义域名',
      body: '私有桶的签名只落在 COS 域名上。请清空「对外访问域名」，或把读取方式改为「公共读直读」。',
    };
  }
  if (vendor === 'qiniu' && !domain) {
    return {
      tone: 'warn',
      title: '七牛云必须填写访问域名',
      body: 'Kodo 的下载链接只能基于空间绑定的域名；留空将无法生成可访问地址。',
    };
  }
  return null;
}

export function probeMessage(row: StorageBackendRow): string | null {
  const message = String(row.probeMessage ?? '').trim();
  if (!message) return null;
  return message.length > MESSAGE_LIMIT ? `${message.slice(0, MESSAGE_LIMIT)}…` : message;
}

/** 抽屉字段按「两列成对」切成行；未知配对字段独占一行。 */
export function toFieldRows(fields: StorageConfigField[], pairs: Record<string, string>): StorageConfigField[][] {
  const rows: StorageConfigField[][] = [];
  const consumed = new Set<string>();
  for (const field of fields) {
    if (consumed.has(field.name)) continue;
    const partnerName = pairs[field.name];
    const partner = partnerName ? fields.find((item) => item.name === partnerName) : undefined;
    if (partner && partner.name !== field.name) {
      rows.push([field, partner]);
      consumed.add(field.name);
      consumed.add(partner.name);
    } else {
      rows.push([field]);
    }
  }
  return rows;
}
