/**
 * 短信配置管理的接口入口 —— 目录内文件的唯一外部接口来源。
 *
 * 配置读写属「系统设置」域、通道测试与模板属「消息通知」域，两处都有属主页面。
 * 这里按属主页面的 `api.ts` 转入，不在本目录复写请求实现。
 */

export { adminSettingsApi } from '../settings/api';
export { adminNotificationsApi } from '../notifications/api';
