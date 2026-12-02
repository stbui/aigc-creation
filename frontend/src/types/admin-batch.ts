/** 批量操作逐条结果（后端 common/batch.ts） */
export interface BatchItemResult<T = unknown> {
  id: string;
  ok: boolean;
  message?: string;
  data?: T;
}

export interface BatchSummary<T = unknown> {
  total: number;
  succeeded: number;
  failed: number;
  results: BatchItemResult<T>[];
}

/** 积分 CSV 导入的逐行结果 */
export interface CreditImportResult {
  total: number;
  succeeded: number;
  failed: number;
  /** 命中幂等键的行数（同文件重试时 > 0，说明这次没重复发放） */
  idempotentHits: number;
  results: Array<{
    row: number;
    email: string;
    delta: number;
    success: boolean;
    balance?: number;
    message?: string;
    idempotentHit?: boolean;
  }>;
}
