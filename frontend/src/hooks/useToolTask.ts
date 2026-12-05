import { useCallback, useRef, useState } from 'react';
import { ApiError, generateApi, newIdempotencyKey } from '../lib/api';
import { taskErrorText } from '../lib/constants';
import { resolveModelKey } from '../lib/models';
import { useProject } from './useProject';
import { useGenerateError } from './useGenerateError';
import { useTaskPoller } from './useTaskPoller';
import type { ToolAsset, ToolResult } from '../components/toolShellTypes';
import { notifyCreditsChanged } from '../context/CreditsContext';
import { useApp } from '../ui';

/**
 * 从实际提交参数推断模型必须支持的输入。
 *
 * 模型解析必须看真正要发的 payload，而不是只看页面名称：同一工具可能有
 * 可选遮罩分支，只有本次确实携带遮罩时才排除不支持 edits 的线路。
 */
function requiredModelInputs(params: Record<string, unknown>): string[] {
  const hasMask = ['maskAssetId', 'modelGuideAssetId'].some((key) => {
    const value = params[key];
    return typeof value === 'string' && value.trim() !== '';
  });
  return hasMask ? ['mask'] : [];
}

interface UseToolTaskOptions {
  /** 能力 id (与后端 capability.registry 一致) */
  capability: string;
  /** 成功提示文案 */
  successMessage: string;
  /** 触发提交所需的最少输入图数量, 默认 1 */
  minInputs?: number;
}

/**
 * 单图工具任务的提交/轮询/状态封装。
 *
 * 修图系 8 个工具页 (抠图/扩图/换色/翻译/去水印/精修/旋转/局部重绘) 此前各自
 * 复制粘贴同一段 "ensureProject → start → poll → 设置结果 → message" 逻辑;
 * 这里收口为唯一实现, 页面只负责拼 params。
 *
 * 多任务/多结果页面 (商品主图/详情图/SKU/多图融合/自由创作/爆款复刻) 结构不同,
 * 仍各自维护提交流程, 不复用此 hook。
 */
export function useToolTask({ capability, successMessage, minInputs = 1 }: UseToolTaskOptions) {
  const { message } = useApp();
  const reportError = useGenerateError();
  const { ensureProject } = useProject();
  const poll = useTaskPoller();

  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<ToolResult | null>(null);
  /** 异步任务代数；换图/移除图片时递增，旧轮询完成后不得回写新输入的状态。 */
  const generationRef = useRef(0);
  /** 网络结果未知时保留同一幂等键，避免用户重试造成重复任务与重复扣费。 */
  const pendingRequest = useRef<{ fingerprint: string; key: string } | null>(null);

  const invalidate = useCallback(() => {
    generationRef.current += 1;
    pendingRequest.current = null;
    setResult(null);
    setSubmitting(false);
  }, []);

  const run = useCallback(
    async (inputs: ToolAsset[], params: Record<string, unknown>) => {
      if (inputs.length < minInputs) return;
      const generation = ++generationRef.current;
      setSubmitting(true);
      setResult(null);
      try {
        const projectId = await ensureProject();
        // 模型 id 与项目 id 一样是服务端解析的输入，必须先进 payload 再算指纹：
        // 换模型等于换线路与价格，复用旧幂等键会把任务钉在旧模型上。
        const modelKey = await resolveModelKey(capability, requiredModelInputs(params));
        const payload = {
          projectId,
          capability,
          modelKey,
          inputAssetIds: inputs.map((i) => i.id),
          params,
        };
        const fingerprint = JSON.stringify(payload);
        const idempotencyKey =
          pendingRequest.current?.fingerprint === fingerprint
            ? pendingRequest.current.key
            : newIdempotencyKey();
        pendingRequest.current = { fingerprint, key: idempotencyKey };

        const { taskId } = await generateApi.start({ ...payload, idempotencyKey });
        // 已拿到服务端任务句柄：之后的轮询/网络失败都不需要重放创建请求。
        if (generationRef.current === generation) pendingRequest.current = null;
        const done = await poll(taskId);
        if (generationRef.current !== generation) return;
        setResult(done);
        if (done.status === 'failed') {
          message.error(taskErrorText(done.errorCode));
        } else {
          message.success(successMessage);
        }
      } catch (e) {
        // 4xx 是确定性拒绝，复用它只会再次失败；网络错误/5xx 保留幂等键。
        if (e instanceof ApiError && e.status >= 400 && e.status < 500) {
          pendingRequest.current = null;
        }
        if (generationRef.current === generation) reportError(e);
      } finally {
        if (generationRef.current === generation) setSubmitting(false);
        /*
         * 无论成功失败都要刷新余额。
         *
         * 扣费发生在**建任务时**而非成功时, 而失败时后端会自动退还 ——
         * 两个方向都改变了余额。放在 finally 里是刻意的:
         * 只在成功分支刷新会让用户「失败之后余额还是扣掉的数字」,
         * 看起来像吞了积分。
         */
        notifyCreditsChanged();
      }
    },
    [capability, successMessage, minInputs, ensureProject, message, poll, reportError],
  );

  return { submitting, result, setResult, run, invalidate };
}
