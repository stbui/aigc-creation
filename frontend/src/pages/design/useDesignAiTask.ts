import { useCallback } from 'react';
import { assetsApi, assetSrc, generateApi, newIdempotencyKey } from '../../lib/api';
import { resolveModelKey } from '../../lib/models';
import { useProject } from '../../hooks/useProject';
import { useTaskPoller } from '../../hooks/useTaskPoller';
import { notifyCreditsChanged } from '../../context/CreditsContext';
import type { ToolAsset } from '../../components/toolShellTypes';
import type { TaskStatus } from '../../types/task';

type DesignAssetInput = {
  id?: string;
  src?: string;
  name?: string;
};

export type DesignTaskResult = {
  status: TaskStatus;
  url?: string;
  assetId?: string;
  width?: number;
  height?: number;
  errorCode?: string | null;
};

export type DesignAiTarget = DesignAssetInput & {
  elementId?: string;
  isBackground?: boolean;
  width?: number;
  height?: number;
  maskAssetId?: string;
  modelGuideAssetId?: string;
};

function fileNameFromInput(input: DesignAssetInput) {
  const name = input.name?.trim();
  if (name) return name;
  if (input.src?.startsWith('data:image/svg')) return 'design-source.svg';
  return 'design-source.png';
}

function extensionForMime(type: string) {
  if (type === 'image/jpeg') return 'jpg';
  if (type === 'image/webp') return 'webp';
  if (type === 'image/svg+xml') return 'svg';
  return 'png';
}

export function useDesignAiTask() {
  const { ensureProject } = useProject();
  const poll = useTaskPoller();

  const uploadFile = useCallback(async (file: File) => {
    const projectId = await ensureProject();
    const asset = await assetsApi.upload(file, projectId);
    const url = assetSrc(asset);
    if (!url) throw new Error('素材上传成功，但没有可显示的素材地址');
    return { id: asset.id, url, name: file.name } satisfies ToolAsset;
  }, [ensureProject]);

  const uploadInput = useCallback(async (input: DesignAssetInput): Promise<ToolAsset> => {
    if (input.id && input.src) return { id: input.id, url: input.src, name: fileNameFromInput(input) };
    if (!input.src) throw new Error('当前图层没有可提交的真实图片素材');
    const response = await fetch(input.src);
    if (!response.ok) throw new Error('当前图片素材无法读取，未创建生成任务');
    const blob = await response.blob();
    const type = blob.type || 'image/png';
    const file = new File([blob], fileNameFromInput(input).includes('.') ? fileNameFromInput(input) : `${fileNameFromInput(input)}.${extensionForMime(type)}`, { type });
    return uploadFile(file);
  }, [uploadFile]);

  const run = useCallback(async (capability: string, target: DesignAiTarget | null, params: Record<string, unknown>): Promise<DesignTaskResult> => {
    const projectId = await ensureProject();
    const input = target ? await uploadInput(target) : null;
    const modelKey = await resolveModelKey(capability, typeof params.maskAssetId === 'string' || typeof params.modelGuideAssetId === 'string' ? ['mask'] : []);
    const payload = {
      projectId,
      capability,
      modelKey,
      inputAssetIds: input ? [input.id] : [],
      params,
    };
    const { taskId } = await generateApi.start({ ...payload, idempotencyKey: newIdempotencyKey() });
    try {
      return await poll(taskId);
    } finally {
      notifyCreditsChanged();
    }
  }, [ensureProject, poll, uploadInput]);

  return { uploadFile, run };
}
