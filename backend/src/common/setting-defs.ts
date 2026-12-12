import { AppError } from './app.exception';

/**
 * 系统设置项定义 —— **全站设置项的唯一事实源**。
 *
 * 放在 `common/` 而不是 `admin/`，是因为运行时要读这些值的地方散落在
 * `assets/` `mobile-upload/` `generate/` 等业务模块 —— 若定义留在 admin 层，
 * 业务模块就得反向依赖后台模块，模块依赖方向就倒置了。
 * 这里只放**纯数据与纯函数**，不碰 Prisma，可被任何模块安全导入。
 *
 * 优先级链 (与模型通道配置同构):
 *   代码默认值 (本文件)  →  DB 运行时覆盖 (SystemSetting 表)
 *
 * ⚠️ 改默认值前先确认运行时的真实兜底值 —— 默认值写在页面上是给运营看的
 * 「基准线」，它与代码里实际的兜底不一致时，页面就在骗人。
 * 本文件里的每个 `default` 都必须与对应运行时常量的兜底值逐字相等。
 */
export type SettingValue = string | number | boolean | null;

export interface SettingDef {
  /** 键名。点号分隔，`<分组>.<项>` —— 分组段必须与 `group` 一致 */
  key: string;
  label: string;
  description: string;
  type: 'string' | 'number' | 'boolean';
  /** 代码默认值。与运行时常量的兜底值必须一致 */
  default: SettingValue;
  /** 数字项是否允许显式留空；留空表示“不限”，与恢复代码默认值不同 */
  nullable?: boolean;
  min?: number;
  max?: number;
  /** 数字项是否只接受整数 */
  integer?: boolean;
  maxLength?: number;
  /** 允许取值的枚举。命中时优先于 min/max —— 调度器等消费方按白名单判定 */
  enum?: number[];
  /** 字符串型可选值白名单（如币种 CNY / USD）。命中时按枚举校验 */
  options?: string[];
  /** 字符串枚举值的展示文案；仅影响后台，不改变落库值 */
  optionLabels?: Record<string, string>;
  /** 后台控件覆盖；缺省为文本输入 */
  control?: 'text' | 'password' | 'image-upload' | 'image-formats';
  /**
   * 敏感项：值在库内加密，后台读取只返回 hasSecret，不回显明文。
   * 留空提交表示保留原值；需要清空时走 `clears` 删除运行时覆盖。
   */
  sensitive?: boolean;
  /** 分组, 前端按此渲染 Tab */
  group: SettingGroup;
  /** 只读项：真实旋钮在别处，页面上只作「配置地图」并给出跳转 */
  readOnly?: boolean;
  /** 可下发到 C 端公开接口的项 */
  public?: boolean;
  /** 只读项的跳转目标（后台路由），供页面渲染入口 */
  linkTo?: string;
}

/*
 * 分组键必须与 `key.split('.')[0]` 一一对应, 且每个分组有自己的中文名。
 *
 * ⚠ 2026-10-22: 此前 backup / retention 两组都写成 'security', 而
 * SETTING_GROUP_LABELS 又没有这两个键, 结果是系统设置页出现**三个同名「安全」页签**。
 * 运营要改备份策略时得在三个同名片里逐个点开盲找, 也无法向同事描述"在哪个安全页里改"。
 * 新增一组设置时, 这里与 SETTING_GROUP_LABELS 必须同时加。
 */
export type SettingGroup =
  | 'brand'
  | 'upload'
  | 'generate'
  | 'model'
  | 'refund'
  | 'payment'
  | 'email'
  | 'sms'
  | 'oauth'
  | 'backup'
  | 'retention'
  | 'scheduler'
  | 'system'
  | 'model';

const SCHEDULER_DEFS: SettingDef[] = [
  ['order-expire', '订单超时关闭', 5, 5],
  ['credit-expire', '积分到期回收', 10, 10],
  ['credit-audit', '积分账实核对', 1440, 60],
  ['membership', '会员到期与月度积分', 30, 30],
  ['campaign-expire', '活动到期收尾', 10, 5],
  ['task-recover', '中断任务补偿', 5, 5],
  ['storage-cleanup', '存储孤儿文件重试', 10, 5],
  ['cleanup', '数据保留期清理', 1440, 1440],
].flatMap(([name, label, defaultMinutes, min]) => [
  { key: `scheduler.${name}.enabled`, label: `${label}：启用自动执行`, description: '关闭后不再自动执行，仍可使用定时任务页的“立即执行”。', type: 'boolean', default: true, group: 'scheduler' },
  { key: `scheduler.${name}.intervalMinutes`, label: `${label}：执行间隔（分钟）`, description: `自动执行的最小间隔，不能低于 ${min} 分钟。`, type: 'number', default: defaultMinutes, min, max: 10080, integer: true, group: 'scheduler' },
]) as SettingDef[];

export const SETTING_DEFS: SettingDef[] = [
  // ── 系统 ────────────────────────────────────────────────────────────
  {
    key: 'system.timezone',
    label: '系统时区',
    description: '统一日期筛选、时间展示与导出的业务时区。默认使用北京时间。',
    type: 'string',
    default: 'Asia/Shanghai',
    options: ['Asia/Shanghai'],
    optionLabels: { 'Asia/Shanghai': '北京时间（Asia/Shanghai）' },
    group: 'system',
    public: true,
  },
  {
    key: 'system.jwtTtl',
    label: '登录会话有效期',
    description: '登录 JWT 的有效期，例如 2h、1d、7d。修改后新签发的令牌立即使用新值，已有令牌仍按签发时的过期时间生效。',
    type: 'string',
    default: '7d',
    maxLength: 32,
    group: 'system',
  },
  { key: 'system.webBase', label: '站点公网地址', description: '邮件、OAuth 等业务链接使用的站点地址。', type: 'string', default: 'http://localhost:5100', maxLength: 500, group: 'system' },
  { key: 'system.emailVerificationBypass', label: '跳过邮箱验证', description: '仅用于测试环境；生产环境不会生效。', type: 'boolean', default: false, group: 'system' },
  { key: 'system.rateLimitEnabled', label: '启用接口限流', description: '登录、上传、生成等接口的业务限流开关。', type: 'boolean', default: true, group: 'system' },
  { key: 'system.rateLimitTrustProxy', label: '信任反向代理', description: '按代理转发的客户端 IP 限流；仅在实例位于可信反向代理之后开启。', type: 'boolean', default: false, group: 'system' },
  { key: 'system.paymentWorkerEnabled', label: '启用支付后台任务', description: '周期处理支付通知、超时订单和对账任务。', type: 'boolean', default: true, group: 'system' },
  { key: 'system.errorWebhookUrl', label: '异常告警 Webhook', description: '未处理异常的可选外部告警地址。', type: 'string', default: '', maxLength: 1000, group: 'system' },
  // ── 产品品牌 ────────────────────────────────────────────────────────
  {
    key: 'brand.name',
    label: '产品品牌',
    description: 'C 端页面、登录页和浏览器标题使用的产品名称。后台管理端不受影响。',
    type: 'string',
    default: '货觉AI',
    maxLength: 60,
    group: 'brand',
    public: true,
  },
  {
    key: 'brand.logo',
    label: '产品 Logo',
    description: 'C 端页面和登录页使用的 Logo 图片。留空时使用默认 Logo。',
    type: 'string',
    default: '',
    maxLength: 500,
    control: 'image-upload',
    group: 'brand',
    public: true,
  },

  // ── 上传 ────────────────────────────────────────────────────────────
  {
    key: 'upload.maxSizeMb',
    label: '单文件大小上限（MB）',
    description: '单张图片最大 1–100 MB，填写整数。超出后上传被拒绝。',
    type: 'number',
    default: 10,
    min: 1,
    max: 100,
    integer: true,
    group: 'upload',
    public: true,
  },
  {
    key: 'asset.thumbnailEnabled',
    label: '启用本地缩略图',
    description: '开启后为本地素材生成并缓存缩略图；云端对象存储不使用本地缩略图中间件。',
    type: 'boolean',
    default: false,
    group: 'upload',
  },

  // ── 生成 ────────────────────────────────────────────────────────────
  /*
   * 旧的 `generate.pollIntervalMs` / `generate.maxPolls` 随 P6 删除：
   * 轮询节奏由协议运行时决定（渠道模型上的 pollIntervalMs / maxPolls），
   * 不再有「按模态在后台调一个全局值」这层配置。C 端查询任务的间隔是
   * 前端常量 `POLL_INTERVAL_MS`。
   */
  {
    key: 'generate.billingAutoRefund',
    label: '冻结积分自动退回',
    description:
      '开启后，系统每 5 分钟退回一次确定没有交付的冻结积分，已出作品的不自动退。关闭时全部留在待核对队列，由人工处理。',
    type: 'boolean',
    default: false,
    group: 'generate',
  },

  // ── 模型运行 ───────────────────────────────────────────────────────
  { key: 'model.activeTaskLimit', label: '任务并发上限', description: '本进程同时执行的生成任务数，范围 1–64。', type: 'number', default: 64, min: 1, max: 64, integer: true, group: 'model' },
  { key: 'model.httpTimeoutMs', label: '上游请求超时（毫秒）', description: '模型创建与轮询请求的超时时间。', type: 'number', default: 120000, min: 1000, max: 3600000, integer: true, group: 'model' },
  { key: 'model.mediaTimeoutMs', label: '素材下载超时（毫秒）', description: '输入素材上传与产出素材下载的超时时间。', type: 'number', default: 180000, min: 1000, max: 3600000, integer: true, group: 'model' },
  { key: 'model.slotWaitMs', label: '渠道槽位等待上限（毫秒）', description: '渠道并发已满时的最大等待时间，超时后切换线路或返回忙碌。', type: 'number', default: 60000, min: 0, max: 600000, integer: true, group: 'model' },
  { key: 'model.allowPrivateUpstreams', label: '允许私网上游', description: '仅用于内网网关联调；生产环境建议关闭。', type: 'boolean', default: false, group: 'model' },
  { key: 'model.allowedPrivateUpstreamHosts', label: '允许的私网上游主机', description: '逐行或逗号分隔的主机名白名单；留空表示不额外放行。', type: 'string', default: '', maxLength: 4000, group: 'model' },
  { key: 'model.proxy.enabled', label: '启用模型中转', description: '关闭后系统渠道与自定义渠道中转均不可用。', type: 'boolean', default: true, group: 'model' },
  { key: 'model.proxy.systemRequestMb', label: '系统中转请求上限（MB）', description: '系统渠道单次请求体内存上限。', type: 'number', default: 32, min: 1, max: 512, integer: true, group: 'model' },
  { key: 'model.proxy.systemResponseMb', label: '系统中转响应上限（MB）', description: '系统渠道单次响应体内存上限。', type: 'number', default: 64, min: 1, max: 1024, integer: true, group: 'model' },
  { key: 'model.proxy.systemTimeoutMs', label: '系统中转超时（毫秒）', description: '系统渠道中转请求超时时间。', type: 'number', default: 600000, min: 1000, max: 3600000, integer: true, group: 'model' },
  { key: 'model.proxy.customRequestMb', label: '自定义中转请求上限（MB）', description: '自定义渠道单次请求体内存上限。', type: 'number', default: 32, min: 1, max: 512, integer: true, group: 'model' },
  { key: 'model.proxy.customResponseMb', label: '自定义中转响应上限（MB）', description: '自定义渠道单次响应体内存上限。', type: 'number', default: 64, min: 1, max: 1024, integer: true, group: 'model' },
  { key: 'model.proxy.customTimeoutMs', label: '自定义中转超时（毫秒）', description: '自定义渠道中转请求超时时间。', type: 'number', default: 600000, min: 1000, max: 3600000, integer: true, group: 'model' },
  { key: 'model.proxy.customConcurrency', label: '自定义中转并发', description: '单个用户同时使用自定义渠道中转的请求数，0 表示不限。', type: 'number', default: 2, min: 0, max: 100, integer: true, group: 'model' },
  { key: 'model.billingSweepEnabled', label: '启用账单兜底清扫', description: '自动处理超时预留账单；关闭后挂账只能人工核对。', type: 'boolean', default: true, group: 'model' },

  // ── 支付 ────────────────────────────────────────────────────────────
  {
    key: 'payment.defaultCurrency',
    label: '默认币种',
    description: '决定新建充值商品的默认币种与 C 端充值面板的默认标签页。不会改写历史商品价格',
    type: 'string',
    options: ['CNY', 'USD'],
    default: 'CNY',
    group: 'payment',
    public: true,
  },
  {
    key: 'payment.enabled',
    label: '启用支付',
    description: '关闭后 C 端不展示任何支付方式，也不能发起渠道支付。0 元订单的领取入口不受影响',
    type: 'boolean',
    default: false,
    group: 'payment',
  },
  {
    key: 'payment.productNamePrefix',
    label: '商品名前缀',
    description: '支付页面展示的商品名前缀，例如品牌名。留空表示不加前缀',
    type: 'string',
    default: '',
    maxLength: 40,
    group: 'payment',
  },
  {
    key: 'payment.productNameSuffix',
    label: '商品名后缀',
    description: '支付页面展示的商品名后缀，例如“元”。留空表示不加后缀',
    type: 'string',
    default: '',
    maxLength: 20,
    group: 'payment',
  },
  {
    key: 'payment.minAmountYuan',
    label: '最低金额（元）',
    description: '单笔充值允许的最低实付金额。订单金额以分为单位核算，本项按元填写',
    type: 'number',
    default: 1,
    min: 0.01,
    group: 'payment',
  },
  {
    key: 'payment.maxAmountYuan',
    label: '最高金额（元）',
    description: '单笔充值允许的最高实付金额。留空表示不限制',
    type: 'number',
    default: null,
    nullable: true,
    min: 0.01,
    group: 'payment',
  },
  {
    key: 'payment.dailyLimitYuan',
    label: '每日限额（元）',
    description:
      '每用户每个自然日（Asia/Shanghai）的累计充值上限；已支付与仍在等待支付的订单都会占用额度。留空表示不限制',
    type: 'number',
    default: null,
    nullable: true,
    min: 0.01,
    group: 'payment',
  },
  {
    key: 'payment.orderTtlMinutes',
    label: '订单超时时间（分钟）',
    description: '待支付订单超过该时长后由后台任务查单并关闭。至少 1 分钟',
    type: 'number',
    default: 30,
    min: 1,
    max: 1440,
    group: 'payment',
  },
  {
    key: 'payment.maxPendingOrders',
    label: '最大待支付订单数',
    description: '同一用户同时保留的待支付订单上限，超过后拒绝创建新订单',
    type: 'number',
    default: 3,
    min: 1,
    max: 100,
    group: 'payment',
  },
  {
    key: 'payment.cancelLimitEnabled',
    label: '启用取消频率限制',
    description: '启用后，用户主动取消待支付订单会占用窗口内额度；管理员与后台超时关单不计入',
    type: 'boolean',
    default: false,
    group: 'payment',
  },
  {
    key: 'payment.cancelWindowMode',
    label: '取消窗口模式',
    description:
      '滚动窗口按最近一段时间统计；固定窗口按时间单位对齐，窗口内次数达到上限后等待下一窗口',
    type: 'string',
    options: ['rolling', 'fixed'],
    optionLabels: { rolling: '滚动窗口', fixed: '固定窗口' },
    default: 'rolling',
    group: 'payment',
  },
  {
    key: 'payment.cancelWindowSize',
    label: '取消时间窗口',
    description: '取消频率统计窗口长度，与下一项“窗口单位”组合使用',
    type: 'number',
    default: 10,
    min: 1,
    max: 10080,
    group: 'payment',
  },
  {
    key: 'payment.cancelWindowUnit',
    label: '取消窗口单位',
    description: '取消频率统计窗口的时间单位',
    type: 'string',
    options: ['minute', 'hour'],
    optionLabels: { minute: '分钟', hour: '小时' },
    default: 'minute',
    group: 'payment',
  },
  {
    key: 'payment.cancelLimitMax',
    label: '窗口内最大取消次数',
    description: '单个用户在统计窗口内允许成功主动取消的订单数',
    type: 'number',
    default: 5,
    min: 1,
    max: 1000,
    group: 'payment',
  },
  {
    key: 'payment.loadBalancingStrategy',
    label: '负载均衡策略',
    description: '同一支付来源存在多个服务商实例时的选择策略',
    type: 'string',
    options: ['round-robin', 'least-amount'],
    optionLabels: { 'round-robin': '轮询', 'least-amount': '最少金额' },
    default: 'round-robin',
    group: 'payment',
  },
  {
    key: 'payment.alipayMobilePrecreateDeepLink',
    label: '支付宝移动端当面付唤起',
    description:
      '仅对路由到支付宝官方的移动端订单生效：调用当面付获取动态二维码并尝试唤起支付宝 App，失败时展示二维码备用页。需先在支付宝应用开通当面付/扫码支付',
    type: 'boolean',
    default: false,
    group: 'payment',
  },
  {
    key: 'payment.helpImage',
    label: '帮助图片',
    description: '充值页面展示的客服二维码等图片，支持 PNG / JPEG / WebP。留空表示不展示',
    type: 'string',
    default: '',
    maxLength: 500,
    control: 'image-upload',
    group: 'payment',
    public: true,
  },
  {
    key: 'payment.helpText',
    label: '帮助文本',
    description: '充值页面展示的说明文字。留空表示不展示',
    type: 'string',
    default: '',
    maxLength: 1000,
    group: 'payment',
    public: true,
  },
  {
    key: 'payment.alipaySource',
    label: '支付宝前台来源',
    description:
      'C 端「支付宝」按钮唯一使用的服务商来源。未选择或所选渠道不可用时，前台隐藏该按钮，不会自动切换来源',
    type: 'string',
    options: ['unset', 'official', 'epay'],
    optionLabels: { unset: '未选择', official: '支付宝官方', epay: '易支付' },
    default: 'unset',
    group: 'payment',
  },
  {
    key: 'payment.wechatSource',
    label: '微信前台来源',
    description:
      'C 端「微信支付」按钮唯一使用的服务商来源。未选择或所选渠道不可用时，前台隐藏该按钮，不会自动切换来源',
    type: 'string',
    options: ['unset', 'official', 'epay'],
    optionLabels: { unset: '未选择', official: '微信官方', epay: '易支付' },
    default: 'unset',
    group: 'payment',
  },

  // ── 邮件 ────────────────────────────────────────────────────────────
  {
    key: 'email.enabled',
    label: '启用邮件通知',
    description:
      '总开关。关闭后注册验证码、找回密码、支付成功、工单回复与活动邮件都会停止真实投递；站内消息不受影响',
    type: 'boolean',
    default: true,
    group: 'email',
  },
  {
    key: 'email.provider',
    label: '投递通道',
    description:
      '选择邮件发送方式。所有通道配置均在本页面维护；“SMTP 邮箱”支持 163 等标准 SMTP 服务；“本地记录”仅保存邮件内容，不实际发送；“自定义邮件接口”通过已对接的邮件服务接口发送；“阿里云邮件推送”通过阿里云邮件推送服务发送',
    type: 'string',
    options: ['smtp', 'console', 'http', 'aliyun'],
    optionLabels: {
      smtp: 'SMTP 邮箱',
      console: '本地记录',
      http: '自定义邮件接口',
      aliyun: '阿里云邮件推送',
    },
    default: 'console',
    group: 'email',
  },
  {
    key: 'email.from',
    label: '发件地址',
    description:
      '用户在收件箱中看到的发件邮箱。SMTP 通道留空时使用 SMTP 登录账号；163 邮箱应填写完整邮箱地址。自定义邮件接口直接使用；阿里云邮件推送必须使用控制台已审核的发信地址',
    type: 'string',
    default: '',
    maxLength: 200,
    group: 'email',
  },
  {
    key: 'email.fromAlias',
    label: '发件人名称',
    description: '邮件客户端展示的名称，如「货觉AI」。留空则只展示发件地址',
    type: 'string',
    default: '',
    maxLength: 60,
    group: 'email',
  },
  {
    key: 'email.smtpHost',
    label: 'SMTP 服务器',
    description:
      '选择 SMTP 邮箱时必填。163 邮箱填写 smtp.163.com；其他服务商请填写其官方 SMTP 服务器地址',
    type: 'string',
    default: '',
    maxLength: 200,
    group: 'email',
  },
  {
    key: 'email.smtpPort',
    label: 'SMTP 端口',
    description:
      'SMTP 服务端口。163 邮箱的 SSL 直连端口为 465；若服务商要求 STARTTLS，通常使用 587 并关闭 SSL 直连',
    type: 'number',
    default: 465,
    min: 1,
    max: 65535,
    group: 'email',
  },
  {
    key: 'email.smtpSecure',
    label: 'SSL/TLS 直连',
    description:
      '开启后从建立连接起即使用 TLS，适用于 163 邮箱的 465 端口。587 等 STARTTLS 端口应关闭此选项',
    type: 'boolean',
    default: true,
    group: 'email',
  },
  {
    key: 'email.smtpUser',
    label: 'SMTP 登录账号',
    description:
      '通常是完整邮箱地址，例如 yourname@163.com。163 邮箱必须先在网页版设置中开启 SMTP 服务',
    type: 'string',
    default: '',
    maxLength: 200,
    group: 'email',
  },
  {
    key: 'email.smtpPassword',
    label: 'SMTP 客户端授权码',
    description:
      '163 邮箱需填写在网页版“设置 → POP3/SMTP/IMAP”中生成的客户端授权码，不能填写网页登录密码。授权码加密保存，读取接口不会回显',
    type: 'string',
    default: '',
    maxLength: 1000,
    group: 'email',
    control: 'password',
    sensitive: true,
  },
  {
    key: 'email.httpApiUrl',
    label: '自定义邮件接口地址',
    description:
      '选择自定义邮件接口时必填。系统会按约定格式提交发件地址、收件人、主题与正文，并使用访问密钥完成身份验证',
    type: 'string',
    default: '',
    maxLength: 500,
    group: 'email',
  },
  {
    key: 'email.httpApiKey',
    label: '接口访问密钥',
    description: '仅加密保存，读取接口不会回显。留空表示保持已保存的密钥不变',
    type: 'string',
    default: '',
    maxLength: 1000,
    group: 'email',
    control: 'password',
    sensitive: true,
  },
  {
    key: 'email.aliyunAccessKeyId',
    label: '阿里云 AccessKey ID',
    description: '仅加密保存，读取接口不会回显。建议使用只授权邮件推送的最小权限子账号',
    type: 'string',
    default: '',
    maxLength: 500,
    group: 'email',
    control: 'password',
    sensitive: true,
  },
  {
    key: 'email.aliyunAccessKeySecret',
    label: '阿里云 AccessKey Secret',
    description: '仅加密保存，读取接口不会回显。留空表示保持已保存的密钥不变',
    type: 'string',
    default: '',
    maxLength: 1000,
    group: 'email',
    control: 'password',
    sensitive: true,
  },
  {
    key: 'email.aliyunDmAccountName',
    label: '阿里云发信地址',
    description: '阿里云邮件推送控制台已配置的发信地址；缺失时不能选择阿里云通道',
    type: 'string',
    default: '',
    maxLength: 200,
    group: 'email',
  },
  {
    key: 'email.aliyunDmAddressType',
    label: '阿里云地址类型',
    description: '1 = 随机账号（发信地址）；0 = 批量发信。通常保持 1',
    type: 'string',
    options: ['1', '0'],
    optionLabels: { '1': '随机账号（1）', '0': '批量发信（0）' },
    default: '1',
    group: 'email',
  },
  {
    key: 'email.events.welcome',
    label: '注册欢迎邮件',
    description: '注册成功后发送欢迎与账号使用提示',
    type: 'boolean',
    default: true,
    group: 'email',
  },
  {
    key: 'email.events.paymentSuccess',
    label: '支付成功邮件',
    description: '订单支付成功后发送金额、订单号与到账信息。邮箱发送失败不影响支付与积分入账',
    type: 'boolean',
    default: true,
    group: 'email',
  },
  {
    key: 'email.events.creditGranted',
    label: '积分到账邮件',
    description: '积分实际到账时发送通知',
    type: 'boolean',
    default: true,
    group: 'email',
  },
  {
    key: 'email.events.ticketReply',
    label: '工单回复邮件',
    description: '客服回复工单后通知用户。内部备注不会触发',
    type: 'boolean',
    default: true,
    group: 'email',
  },
  {
    key: 'email.events.taskFailed',
    label: '任务失败邮件',
    description: '生成任务失败并完成积分处理结果后通知用户',
    type: 'boolean',
    default: true,
    group: 'email',
  },
  {
    key: 'email.events.membershipExpired',
    label: '会员到期邮件',
    description: '会员到期状态迁移后通知用户',
    type: 'boolean',
    default: true,
    group: 'email',
  },
  {
    key: 'email.events.broadcast',
    label: '活动广播邮件',
    description: '后台广播时可同时投递邮件；实际是否发送仍由广播弹窗中的勾选项决定',
    type: 'boolean',
    default: true,
    group: 'email',
  },

  // ── 短信 ────────────────────────────────────────────────────────────
  {
    key: 'sms.provider',
    label: '投递通道',
    description: '选择短信发送方式。所有短信通道配置均在后台短信通道页面维护；本地记录不会实际发送短信',
    type: 'string',
    options: ['console', 'http', 'aliyun'],
    optionLabels: {
      console: '本地记录',
      http: '自定义短信接口',
      aliyun: '阿里云短信服务',
    },
    default: 'console',
    group: 'sms',
  },
  {
    key: 'sms.apiUrl',
    label: '短信接口地址',
    description:
      '选择自定义短信接口时必填，系统会以 JSON POST 方式提交手机号、验证码、签名和模板号',
    type: 'string',
    default: '',
    maxLength: 500,
    group: 'sms',
  },
  {
    key: 'sms.apiKey',
    label: '短信接口访问密钥',
    description: '以 Bearer Token 发送，仅加密保存，读取接口不会回显；留空表示保持已保存的密钥不变',
    type: 'string',
    default: '',
    maxLength: 1000,
    control: 'password',
    sensitive: true,
    group: 'sms',
  },
  {
    key: 'sms.sign',
    label: '短信签名',
    description: '短信服务商审核通过的签名；阿里云通道未填写专用签名时使用此值',
    type: 'string',
    default: '货觉AI',
    maxLength: 60,
    group: 'sms',
  },
  {
    key: 'sms.template',
    label: '短信模板号',
    description: '自定义短信接口或阿里云通道使用的模板号；阿里云模板变量名固定为 code',
    type: 'string',
    default: '',
    maxLength: 200,
    group: 'sms',
  },
  {
    key: 'sms.aliyunAccessKeyId',
    label: '阿里云 AccessKey ID',
    description: '仅加密保存，读取接口不会回显。建议使用只授权短信服务的最小权限子账号',
    type: 'string',
    default: '',
    maxLength: 500,
    control: 'password',
    sensitive: true,
    group: 'sms',
  },
  {
    key: 'sms.aliyunAccessKeySecret',
    label: '阿里云 AccessKey Secret',
    description: '仅加密保存，读取接口不会回显；留空表示保持已保存的密钥不变',
    type: 'string',
    default: '',
    maxLength: 1000,
    control: 'password',
    sensitive: true,
    group: 'sms',
  },
  {
    key: 'sms.aliyunSignName',
    label: '阿里云短信签名',
    description: '阿里云控制台已审核通过的短信签名；留空时使用上面的通用短信签名',
    type: 'string',
    default: '',
    maxLength: 60,
    group: 'sms',
  },
  {
    key: 'sms.aliyunTemplateCode',
    label: '阿里云短信模板号',
    description: '阿里云控制台已审核通过的模板号，例如 SMS_xxx；模板变量名必须为 code',
    type: 'string',
    default: '',
    maxLength: 200,
    group: 'sms',
  },
  {
    key: 'sms.aliyunRegion',
    label: '阿里云地域 ID',
    description: '例如 ap-southeast-1；留空或填写 cn-hangzhou 时使用阿里云中心域名',
    type: 'string',
    default: '',
    maxLength: 100,
    group: 'sms',
  },

  // ── 第三方登录 ─────────────────────────────────────────────────────
  // OAuth 配置全部走系统设置加密存储；运行时不读取 OAUTH_* 环境变量。
  {
    key: 'oauth.providers',
    label: 'OAuth 服务商列表',
    description: '后台 OAuth 服务商配置列表；凭据整体加密保存，由独立第三方登录页面管理。',
    type: 'string',
    default: '[]',
    maxLength: 100000,
    control: 'password',
    sensitive: true,
    group: 'oauth',
  },
  {
    key: 'oauth.google.enabled',
    label: '启用 Google 登录',
    description:
      '启用后用户可使用 Google OAuth 登录；必须同时配置 Client ID、Client Secret 与回调地址。',
    type: 'boolean',
    default: false,
    group: 'oauth',
  },
  {
    key: 'oauth.google.clientId',
    label: 'Google Client ID',
    description: 'Google Cloud OAuth 客户端 ID。',
    type: 'string',
    default: '',
    maxLength: 500,
    group: 'oauth',
  },
  {
    key: 'oauth.google.clientSecret',
    label: 'Google Client Secret',
    description: '仅加密保存，页面不会回显明文；留空表示保持原值不变。',
    type: 'string',
    default: '',
    maxLength: 1000,
    control: 'password',
    sensitive: true,
    group: 'oauth',
  },
  {
    key: 'oauth.google.redirectUri',
    label: 'Google 回调地址',
    description: '必须与 Google Cloud Console 中登记的授权回调地址完全一致。',
    type: 'string',
    default: '',
    maxLength: 1000,
    group: 'oauth',
  },
  {
    key: 'oauth.google.scopes',
    label: 'Google scopes',
    description: '以英文逗号分隔，默认使用 openid,email,profile。',
    type: 'string',
    default: 'openid,email,profile',
    maxLength: 500,
    group: 'oauth',
  },
  {
    key: 'oauth.github.enabled',
    label: '启用 GitHub 登录',
    description:
      '启用后用户可使用 GitHub OAuth 登录；必须同时配置 Client ID、Client Secret 与回调地址。',
    type: 'boolean',
    default: false,
    group: 'oauth',
  },
  {
    key: 'oauth.github.clientId',
    label: 'GitHub Client ID',
    description: 'GitHub OAuth App 的 Client ID。',
    type: 'string',
    default: '',
    maxLength: 500,
    group: 'oauth',
  },
  {
    key: 'oauth.github.clientSecret',
    label: 'GitHub Client Secret',
    description: '仅加密保存，页面不会回显明文；留空表示保持原值不变。',
    type: 'string',
    default: '',
    maxLength: 1000,
    control: 'password',
    sensitive: true,
    group: 'oauth',
  },
  {
    key: 'oauth.github.redirectUri',
    label: 'GitHub 回调地址',
    description: '必须与 GitHub OAuth App 中登记的 Authorization callback URL 完全一致。',
    type: 'string',
    default: '',
    maxLength: 1000,
    group: 'oauth',
  },
  {
    key: 'oauth.github.scopes',
    label: 'GitHub scopes',
    description: '以英文逗号分隔，默认使用 read:user,user:email。',
    type: 'string',
    default: 'read:user,user:email',
    maxLength: 500,
    group: 'oauth',
  },
  {
    key: 'oauth.generic.enabled',
    label: '启用通用 OAuth/OIDC 登录',
    description: '接入兼容标准 OAuth2/OIDC 的服务商；必须配置名称、凭据、回调地址及三个端点。',
    type: 'boolean',
    default: false,
    group: 'oauth',
  },
  {
    key: 'oauth.generic.name',
    label: '通用 provider 名称',
    description: '显示在登录按钮上的名称。',
    type: 'string',
    default: 'OAuth 2.0',
    maxLength: 100,
    group: 'oauth',
  },
  {
    key: 'oauth.generic.clientId',
    label: '通用 OAuth Client ID',
    description: '第三方服务商分配的客户端 ID。',
    type: 'string',
    default: '',
    maxLength: 500,
    group: 'oauth',
  },
  {
    key: 'oauth.generic.clientSecret',
    label: '通用 OAuth Client Secret',
    description: '仅加密保存，页面不会回显明文；留空表示保持原值不变。',
    type: 'string',
    default: '',
    maxLength: 1000,
    control: 'password',
    sensitive: true,
    group: 'oauth',
  },
  {
    key: 'oauth.generic.redirectUri',
    label: '通用 OAuth 回调地址',
    description: '必须与第三方服务商登记的回调地址完全一致。',
    type: 'string',
    default: '',
    maxLength: 1000,
    group: 'oauth',
  },
  {
    key: 'oauth.generic.authorizationEndpoint',
    label: '授权端点',
    description: '第三方服务商的 OAuth authorization endpoint。',
    type: 'string',
    default: '',
    maxLength: 1000,
    group: 'oauth',
  },
  {
    key: 'oauth.generic.tokenEndpoint',
    label: 'Token 端点',
    description: '第三方服务商的 OAuth token endpoint。',
    type: 'string',
    default: '',
    maxLength: 1000,
    group: 'oauth',
  },
  {
    key: 'oauth.generic.userinfoEndpoint',
    label: 'UserInfo 端点',
    description: '第三方服务商的 userinfo endpoint。',
    type: 'string',
    default: '',
    maxLength: 1000,
    group: 'oauth',
  },
  {
    key: 'oauth.generic.scopes',
    label: '通用 OAuth scopes',
    description: '以英文逗号分隔，默认使用 openid,email,profile。',
    type: 'string',
    default: 'openid,email,profile',
    maxLength: 500,
    group: 'oauth',
  },

  // ── 退款 ────────────────────────────────────────────────────────────
  {
    key: 'refund.windowDays',
    label: '可退款时间窗',
    description: '支付成功后多少天内可以退款。0 = 不限时间（仍受可退金额与积分消耗规则约束）',
    type: 'number',
    default: 7,
    min: 0,
    max: 365,
    group: 'refund',
  },
  {
    key: 'refund.maxRatioBps',
    label: '可退上限（万分比）',
    description:
      '可退金额不超过实付的多少。10000 = 全额可退，5000 = 最多退一半。以「分」为单位按比例向下取整',
    type: 'number',
    default: 10000,
    min: 0,
    max: 10000,
    group: 'refund',
  },
  {
    key: 'refund.allowConsumedTask',
    label: '允许已消耗积分退款',
    description:
      '关闭后，订单发放的积分一旦被用掉（无法全额扣回）就拒绝退款，避免「先用再退」。已完成的任务产出不会因此回收',
    type: 'boolean',
    default: true,
    group: 'refund',
  },

  // ── 数据安全 ────────────────────────────────────────────────────────
  {
    key: 'backup.frequencyDays',
    label: '自动备份周期（天）',
    description: '每隔 1 / 7 / 30 天自动备份一次。到期后的下一个检查周期执行。',
    type: 'number',
    default: 1,
    enum: [1, 7, 30],
    group: 'backup',
  },
  // ── 定时任务 ────────────────────────────────────────────────────────
  ...SCHEDULER_DEFS,
];

export const SETTING_KEYS = SETTING_DEFS.map((d) => d.key);

export function findSettingDef(key: string): SettingDef | undefined {
  return SETTING_DEFS.find((d) => d.key === key);
}

export const SETTING_GROUP_LABELS: Record<SettingGroup, string> = {
  brand: '产品品牌',
  upload: '上传限制',
  generate: '运行与生成',
  model: '模型运行',
  refund: '退款',
  payment: '支付',
  email: '邮件',
  sms: '短信',
  oauth: '第三方登录',
  backup: '备份',
  retention: '保留期',
  scheduler: '定时任务',
  system: '系统配置',
};

/** 可下发 C 端的设置项（`GET /api/v1/settings` 只返回这些） */
export const PUBLIC_SETTING_KEYS = SETTING_DEFS.filter((d) => d.public).map((d) => d.key);

/**
 * 按 SettingDef 校验并归一化一个值。
 *
 * 读路径与写路径**必须走同一个函数** —— 若写路径宽松、读路径严格，
 * 就会出现「能写进去、读出来却是默认值」的分叉，这正是本轮要消灭的病根。
 *
 * 抛 `AppError(40001)`，由调用方转成响应。
 */
export function validateSettingValue(def: SettingDef, raw: unknown): SettingValue {
  if (def.nullable && (raw === null || raw === undefined)) return null;
  if (def.type === 'boolean') {
    if (typeof raw === 'boolean') return raw;
    if (raw === 'true') return true;
    if (raw === 'false') return false;
    throw new AppError(40001, `${def.label} 必须是布尔值`, 400);
  }

  if (def.type === 'number') {
    if (typeof raw === 'string' && raw.trim() === '') {
      if (def.nullable) return null;
      throw new AppError(40001, `${def.label} 必须是数字`, 400);
    }
    if (raw === null || raw === undefined) {
      throw new AppError(40001, `${def.label} 必须是数字`, 400);
    }
    const n = Number(raw);
    if (!Number.isFinite(n)) {
      throw new AppError(40001, `${def.label} 必须是数字`, 400);
    }
    if (def.integer && !Number.isInteger(n)) {
      throw new AppError(40001, `${def.label} 必须是整数`, 400);
    }
    // 枚举优先于区间：`backup.frequencyDays` 只允许 1/7/30，
    // 区间校验放行 5 会让调度器静默跳过备份（静默停摆比报错危险得多）
    if (def.enum && !def.enum.includes(n)) {
      throw new AppError(40001, `${def.label} 只能是 ${def.enum.join(' / ')}`, 400);
    }
    if (def.min !== undefined && n < def.min) {
      throw new AppError(40001, `${def.label} 不得小于 ${def.min}`, 400);
    }
    if (def.max !== undefined && n > def.max) {
      throw new AppError(40001, `${def.label} 不得大于 ${def.max}`, 400);
    }
    return n;
  }

  const s = String(raw ?? '').trim();
  if (def.key === 'system.webBase') {
    let url: URL;
    try {
      url = new URL(s);
    } catch {
      throw new AppError(40001, `${def.label}必须是有效的网站地址`, 400);
    }
    const isLocalDev = url.protocol === 'http:' && (url.hostname === 'localhost' || url.hostname === '127.0.0.1');
    if (url.protocol !== 'https:' && !isLocalDev) {
      throw new AppError(40001, `${def.label}必须使用 HTTPS`, 400);
    }
    if (url.username || url.password || url.hash || /[\\\u0000-\u001f\u007f]/.test(s)) {
      throw new AppError(40001, `${def.label}格式不安全`, 400);
    }
    if (url.pathname !== '/' || url.search) {
      throw new AppError(40001, `${def.label}只能填写站点 origin`, 400);
    }
  }
  if (def.options && def.options.length > 0 && !def.options.includes(s)) {
    throw new AppError(40001, `${def.label} 只能是 ${def.options.join(' / ')}`, 400);
  }
  if (def.maxLength !== undefined && s.length > def.maxLength) {
    throw new AppError(40001, `${def.label} 长度不得超过 ${def.maxLength}`, 400);
  }
  return s;
}

/**
 * 解析库里的字符串值为目标类型。
 *
 * 存量数据可能格式不合法 (手工改过库)，此时回退到代码默认值 ——
 * 一个坏配置不应让整页设置加载失败。
 */
export function parseSettingValue(raw: string, def: SettingDef): SettingValue {
  try {
    return validateSettingValue(def, raw);
  } catch {
    return def.default;
  }
}
