export const SMS_KEYS = {
  provider: 'sms.provider',
  apiUrl: 'sms.apiUrl',
  apiKey: 'sms.apiKey',
  sign: 'sms.sign',
  template: 'sms.template',
  aliyunAccessKeyId: 'sms.aliyunAccessKeyId',
  aliyunAccessKeySecret: 'sms.aliyunAccessKeySecret',
  aliyunSignName: 'sms.aliyunSignName',
  aliyunTemplateCode: 'sms.aliyunTemplateCode',
  aliyunRegion: 'sms.aliyunRegion',
} as const;

export const SMS_PROVIDER_OPTIONS = [
  { value: 'console', label: '本地记录', description: '仅写入本地 outbox，不会真实发送' },
  { value: 'http', label: '自定义短信接口', description: '调用兼容 JSON 网关的短信服务' },
  { value: 'aliyun', label: '阿里云短信服务', description: '调用阿里云 SendSms 接口' },
] as const;

export const SMS_SETTING_KEYS = new Set<string>(Object.values(SMS_KEYS));
