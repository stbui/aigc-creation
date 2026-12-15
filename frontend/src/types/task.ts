import type { Modality } from "./admin-console";
import type { Asset, Capability } from "./api";

/**
 * 生成任务域的前端类型：建单请求 / 任务视图 / 产出素材。
 *
 * 从 `types/api.d.ts` 拆出，那一份已顶到体积基线上限；导出名不变，
 * 调用方仍从 `types/api` 取。
 */

/**
 * 任务状态。
 *
 * `queued` 排队中（还没被 worker 领取）/ `running` 执行中 / `succeeded` 成功 /
 * `failed` 失败 / `cancelled` 后台终止。旧版 `pending` 已废止，存量数据在改造
 * 时统一改写为 `queued`。
 */
export type TaskStatus =
  "queued" | "running" | "succeeded" | "failed" | "cancelled";

export interface GenerateRequest {
  projectId: string;
  capability: Capability;
  /**
   * 模型分组键（`ChannelModel.modelGroupKey`，空则回落到 modelKey）。
   *
   * 必填：具体渠道与线路由服务端在同一能力的候选池里解析。
   */
  modelKey: string;
  inputAssetIds: string[];
  params: Record<string, unknown>;
  /** 客户端请求幂等键；网络超时重试时复用同一值。 */
  idempotencyKey?: string;
}

export interface GenerateResponse {
  taskId: string;
  id?: string;
  status?: TaskStatus;
  /** 本次合计消耗（多图产出按张计费，已是 N 张之和） */
  creditCost?: number;
  idempotentHit?: boolean;
  /** 多图产出的批次 id（一次生成拆成 N 个任务时才有） */
  batchId?: string;
  /** 本批次产出张数；单图能力缺省 */
  batchSize?: number;
}

// 后端 getTask 与 listTasks 都返回 outputAsset（后者用于历史缩略图/复用）。
// 错误码字段是 errorCode 而非 error。
export interface Task {
  id: string;
  projectId: string;
  capability: Capability;
  status: TaskStatus;
  inputAssetIds?: string[];
  /**
   * 输入素材（原图）的完整信息。详情图结果行要按批次展示「原图 + 商品名称」，
   * 只给 id 的话前端还得为每行再查一次素材。
   */
  inputAssets?: TaskOutputAsset[];
  /**
   * 同一次生成的父任务 id。一次生成按模块拆成 N 个任务时，第 2..N 张挂在
   * 首张之下（每张各有一条账单），前端按 params.batchId 聚合成一行。
   */
  parentTaskId?: string | null;
  params?: Record<string, unknown>;
  errorCode?: string | null;
  /**
   * 建任务时选定的模型分组键。
   * 作品页「重新生成」沿用它，保证重试落在与原任务相同的模型上；
   * 存量任务为 null。
   */
  modelKey?: string | null;
  /** 本次实际扣掉的积分快照。改价不影响已创建的任务 */
  creditCost?: number;
  /** 该能力的产出模态（后端按能力下发），轮询上限据此区分图像/视频 */
  modality?: Modality;
  createdAt?: string;
  updatedAt?: string;
  outputAsset?: TaskOutputAsset | null;
  /**
   * 同一任务的完整产出列表。多图融合一次可产出 1-4 张真实变体；
   * 首项与 outputAsset 相同。旧后端/旧任务缺省时按 [outputAsset] 处理。
   */
  outputAssets?: TaskOutputAsset[];
}

export interface TaskOutputAsset extends Pick<
  Asset,
  | "id"
  | "sourceUrl"
  | "signedUrl"
  | "aigc"
  | "capability"
  | "width"
  | "height"
  | "format"
> {
  /** 云端缩略图地址（签名时已含图片处理参数）；本地存储与视频为 null */
  thumbUrl?: string | null;
  /**
   * 产出模态 (2026-10-20 视频通道落地) —— 前端据此选 `<img>` 还是 `<video>`。
   *
   * 后端按**产出的 mime** 推导, 而非查能力注册表: 产出形态是文件的真实
   * 形态, 不该由「当初打算产出什么」决定。
   */
  modality?: Modality;
  /** 视频时长 (毫秒); 仅视频产出有值 */
  durationMs?: number | null;
}

export type TaskListResult = Task[];

/** GET /tasks/page?limit=&offset=&capability=&excludeFailed= */
export interface TaskPageResult {
  items: Task[];
  total: number;
  limit: number;
  offset: number;
}
