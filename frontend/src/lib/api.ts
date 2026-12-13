/**
 * API 聚合出口。
 *
 * 实现按域拆在同目录：
 *   · `api-core`        请求管线（`request` / `ApiError`）
 *   · `api-io`          查询串与 CSV / HTML 下载
 *   · `media-url`       素材与静态资源地址
 *   · `api-commerce`    C 端交易（商品 / 积分 / 会员 / 订单 / 发票）
 *   · `api-admin-core`  后台概览、告警、工作台与能力上下线
 *   · `api-tools` / `api-account` / `api-payments` / `api-admin-*` / `model-catalog-api`
 *
 * 调用方继续从 `lib/api` 取件，拆分不改变取用方式。
 */
export { ApiError, request } from './api-core';
export { downloadCsv, downloadFile, openHtmlDocument, toQuery } from './api-io';
export { formDataWithFile } from './http';
export { assetSrc, assetThumbSrc, assetThumbUrl, toAbsoluteUrl } from './media-url';
export { adminApi, adminCapabilitiesApi } from './api-admin-core';
export { creditsApi, invoicesApi, membershipApi, ordersApi, productsApi } from './api-commerce';

export { paymentsApi } from './api-payments';
export {
  adminPaymentOrdersApi,
  adminPaymentProvidersApi,
  adminPaymentReconciliationApi,
} from './api-payments';

// 调用记录与财务分析：只读聚合，单独成模块
export {
  adminApiLogsApi,
  adminAnalyticsApi,
  type AdminApiLogQuery,
} from './api-admin-observability';

export { modelCatalogApi, modelsApi, publicChannelsApi } from './model-catalog-api';

// 按域拆分后的聚合出口（沿用 api-payments / model-catalog-api 模式）
export {
  authApi,
  oauthAuthorizeUrl,
  projectsApi,
  assetsApi,
  generateApi,
  newIdempotencyKey,
  statsApi,
  shoppableCarouselApi,
  templateApi,
  promptToolsApi,
  mobileUploadApi,
} from './api-tools';
export type { OAuthProviderInfo, AssetSourceFields } from './api-tools';
export {
  adminUsersApi,
  adminRolesApi,
  adminSettingsApi,
  adminSystemPerformanceApi,
  adminAigcLabelApi,
  adminTasksApi,
  adminBackupsApi,
  adminAssetsApi,
  adminProjectsApi,
  adminStorageApi,
  adminTemplateCatalogApi,
  adminPromptsApi,
} from './api-admin-system';
export {
  marketingApi,
  myMarketingApi,
  adminSchedulerApi,
  adminProductsApi,
  adminMembershipPlansApi,
  adminOrdersApi,
  adminCreditsApi,
  adminRetentionApi,
  adminInvoicesApi,
} from './api-admin-commerce';
export {
  meApi,
  notificationsApi,
  adminNotificationsApi,
  ticketsApi,
  adminTicketsApi,
} from './api-account';
export {
  adminChannelsApi,
  adminChannelModelsApi,
  adminCapabilityModelsApi,
  adminModelCommerceApi,
  adminUserGroupsApi,
  adminPluginsApi,
  adminProviderCatalogApi,
  adminBillingOrdersApi,
} from './api-admin-channels';
