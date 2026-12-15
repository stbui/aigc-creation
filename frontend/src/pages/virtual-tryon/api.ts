/**
 * 万物上身页面的后端接口面 —— 目录内唯一 API 入口。
 *
 * 当前只转出「AI 帮写」真正会用到的图片转提示词接口。生成任务、报价与模型
 * 解析接口先不转出：后端尚未注册 `virtual_tryon` 能力，S1 契约也未冻结。
 *
 * TODO(002): 后端注册能力并冻结 `docs/api-contract.md` 后，在此补 `generateApi`
 * 与 `resolveModelKey` 的转出，再在页面 hook 中接提交链路。
 */

export { promptToolsApi } from '../../lib/api';

