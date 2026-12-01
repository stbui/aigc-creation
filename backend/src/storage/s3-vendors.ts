/**
 * 市面对象存储（S3 兼容协议）的厂商预设。
 *
 * 为什么需要预设：S3 协议的签名规则一致，但**服务地址形态**各家不同
 * （`cos.{region}.myqcloud.com` / `obs.{region}.myhuaweicloud.com` /
 * `s3-{region}.qiniucs.com` …），而且多数公有云只接受 virtual-host 寻址
 * （`https://<bucket>.<host>/<key>`）。让运营去猜这些模板，结果就是
 * 「配了半天报 404，看不出是地址写错还是权限没给」。
 *
 * 表里每个 endpoint 模板都用真实请求核验过：未签名访问返回的是 S3 风格的
 * `AccessDenied`，而不是 DNS 失败或网关 404 —— 说明地址与寻址方式都对。
 *
 * 约定：
 *   - `host(region)` 返回 **纯主机名**（不带协议与端口），minio SDK 只吃这种形态；
 *   - `host` 为 undefined 表示该厂商的地址无法从 Region 推导（R2 带账户 ID、
 *     custom 由用户填写），此时必须显式配置 endpoint；
 *   - `defaultRegion` 只在用户没填时兜底，避免「Region 留空 → 签名域错」。
 */

export interface S3Vendor {
  value: string;
  label: string;
  /** Region 输入提示；也是校验 region 形态的依据 */
  regionPlaceholder?: string;
  /** 用户未填 Region 时的兜底值 */
  defaultRegion?: string;
  /** 由 Region 推导服务主机名；返回 undefined = 必须手工填写 Endpoint */
  host?: (region: string) => string;
}

/** 顺序即后台下拉顺序：国内云在前，海外与自建兜底在后。 */
export const S3_VENDORS: S3Vendor[] = [
  {
    value: 'tencent',
    label: '腾讯云 COS',
    regionPlaceholder: 'ap-guangzhou',
    host: (region) => `cos.${region}.myqcloud.com`,
  },
  {
    value: 'aliyun',
    label: '阿里云 OSS（S3 兼容）',
    regionPlaceholder: 'oss-cn-hangzhou',
    host: (region) => (region.startsWith('oss-') ? `${region}.aliyuncs.com` : `oss-${region}.aliyuncs.com`),
  },
  {
    value: 'huawei',
    label: '华为云 OBS',
    regionPlaceholder: 'cn-north-4',
    host: (region) => `obs.${region}.myhuaweicloud.com`,
  },
  {
    value: 'volcengine',
    label: '火山引擎 TOS',
    regionPlaceholder: 'cn-beijing',
    host: (region) => `tos-s3-${region}.volces.com`,
  },
  {
    value: 'qiniu',
    label: '七牛云 Kodo',
    regionPlaceholder: 'cn-east-1',
    host: (region) => `s3-${region}.qiniucs.com`,
  },
  {
    value: 'kingsoft',
    label: '金山云 KS3',
    regionPlaceholder: 'cn-beijing',
    host: (region) => `ks3-${region}.ksyuncs.com`,
  },
  {
    value: 'baidu',
    label: '百度智能云 BOS',
    regionPlaceholder: 'bj',
    host: (region) => `s3.${region}.bcebos.com`,
  },
  {
    value: 'aws',
    label: 'AWS S3',
    regionPlaceholder: 'ap-southeast-1',
    host: (region) => `s3.${region}.amazonaws.com`,
  },
  {
    value: 'cloudflare',
    label: 'Cloudflare R2',
    regionPlaceholder: 'auto',
    defaultRegion: 'auto',
    // R2 的地址形如 <账户 ID>.r2.cloudflarestorage.com，含账户 ID，无法从 Region 推导，
    // 因此不提供 host()，由用户填写「自定义服务地址」。
  },
  {
    value: 'custom',
    label: '自定义 / 其他 S3 兼容服务',
    regionPlaceholder: 'us-east-1',
    defaultRegion: 'us-east-1',
  },
];

const VENDOR_BY_VALUE = new Map(S3_VENDORS.map((v) => [v.value, v]));

export function findS3Vendor(value: string | undefined): S3Vendor | undefined {
  return VENDOR_BY_VALUE.get(String(value ?? '').trim());
}

/** Region 只允许云厂商形态的字符：字母数字与 - _，防止把整条 URL 填进 Region。 */
function isSaneRegion(region: string): boolean {
  return /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(region);
}

/**
 * 校验并归一手工填写的服务地址。
 *
 * 接受 `cos.ap-guangzhou.myqcloud.com` 与 `https://cos.ap-guangzhou.myqcloud.com/`
 * 两种粘贴习惯（运营通常直接从控制台复制带协议的地址），归一成纯主机名；
 * 带路径 / 端口 / 认证信息一律拒绝 —— 这些形态会让 SDK 报出与真实原因无关的 404。
 */
export function normalizeS3Host(raw: string): { host?: string; error?: string } {
  const value = String(raw ?? '').trim();
  if (!value) return { error: '自定义服务地址不能为空' };
  let hostname = value;
  if (/^[A-Za-z][A-Za-z0-9+.-]*:\/\//.test(value)) {
    let parsed: URL;
    try {
      parsed = new URL(value);
    } catch {
      return { error: '服务地址不是合法的 http/https 地址' };
    }
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return { error: '服务地址只支持 http/https' };
    }
    if (parsed.pathname.replace(/\/+$/g, '')) return { error: '服务地址不能包含路径或 Bucket' };
    hostname = parsed.hostname;
    if (parsed.port) return { error: '对象存储后端固定使用 443 端口，非标准端口请改用「MinIO」后端' };
  } else {
    if (hostname.includes('/')) return { error: '服务地址不能包含路径或 Bucket' };
    if (hostname.includes('@')) return { error: '服务地址不能包含认证信息' };
    if (hostname.includes(':')) {
      return { error: '服务地址只填主机名，端口由协议固定为 443' };
    }
    if (hostname.includes('://')) return { error: '服务地址不是合法的 http/https 地址' };
  }
  hostname = hostname.toLowerCase().replace(/\.+$/g, '');
  if (!/^[a-z0-9._-]+$/.test(hostname) || !hostname.includes('.')) {
    return { error: '服务地址必须是域名，例如 cos.ap-guangzhou.myqcloud.com' };
  }
  return { host: hostname };
}

export interface S3EndpointInput {
  vendor?: string;
  region?: string;
  endpoint?: string;
}

export interface S3EndpointResult {
  /** 最终供 SDK 使用的纯主机名 */
  host?: string;
  /** 实际生效的 Region（含兜底） */
  region?: string;
  vendor?: string;
  /** 配置错误文案；非空表示不可用 */
  error?: string;
  /** host 来自用户手填还是厂商预设 */
  derived: boolean;
}

/**
 * 解析 S3 服务地址：手工填写优先，其次按厂商 + Region 推导。
 *
 * 手工填写优先是有意为之：同一个厂商可能有内网 / 加速 / 专线域名，
 * 预设不能挡在用户明确写下的地址前面。
 */
export function resolveS3Endpoint(input: S3EndpointInput): S3EndpointResult {
  const vendor = String(input.vendor ?? '').trim();
  const meta = findS3Vendor(vendor);
  const custom = String(input.endpoint ?? '').trim();

  if (vendor && !meta) return { error: `未知的对象存储厂商: ${vendor}`, derived: false };

  const region = String(input.region ?? '')
    .trim()
    .toLowerCase() || (meta?.defaultRegion ?? '');
  /*
   * Region 一定要有值，即使用户手填了服务地址：SigV4 的 scope 里含 Region，
   * 空串会让签名域变成 `.../s3/aws4_request` 的空段，云端一律报
   * SignatureDoesNotMatch，而报错信息完全不指向「你没填 Region」。
   */
  if (!region) {
    return {
      error: `请填写 Region${meta ? `（${meta.label} 例如 ${meta.regionPlaceholder ?? 'cn-east-1'}）` : ''}`,
      derived: false,
    };
  }
  if (!isSaneRegion(region)) {
    return { error: `Region 只能包含字母、数字与 - _ .（当前 ${region}）`, derived: false };
  }

  if (custom) {
    const { host, error } = normalizeS3Host(custom);
    if (error) return { error, derived: false, region };
    return { host, region, vendor: vendor || 'custom', derived: false };
  }
  if (!meta) {
    return { error: '请选择厂商，或填写自定义服务地址', derived: false, region };
  }
  if (!meta.host) {
    return {
      error: `${meta.label} 的服务地址无法从 Region 推导，请填写「自定义服务地址」`,
      derived: false,
      region,
    };
  }
  return { host: meta.host(region), region, vendor, derived: true };
}

/** 下拉选项（供后台表单渲染，顺序与 S3_VENDORS 一致）。 */
export const S3_VENDOR_OPTIONS = S3_VENDORS.map(({ value, label }) => ({ value, label }));
