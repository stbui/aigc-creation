import { useCallback } from 'react';
import { assetsApi, assetSrc, generateApi, newIdempotencyKey } from '../../lib/api';
import { resolveModelKey } from '../../lib/models';
import { useProject } from '../../hooks/useProject';
import { useTaskPoller } from '../../hooks/useTaskPoller';
import { notifyCreditsChanged } from '../../context/CreditsContext';
import type { TaskStatus } from '../../types/task';
import type { LayeringResult, OcrItem } from './types';

export type DesignTaskResult = {
  status: TaskStatus;
  url?: string;
  assetId?: string;
  width?: number;
  height?: number;
  errorCode?: string | null;
};

const NO_LAYERING_MESSAGE =
  '当前没有可用的 AI 图文分层能力，未创建任务，未扣除积分。可继续使用 PNG / JPG 导出或联系客服。';
const NO_OCR_MESSAGE =
  '当前没有可用的画面文字识别能力，未创建任务，未扣除积分。请稍后再试或联系客服。';

// 只接受本项目结构化能力的返回值，不能拿普通图片任务的 URL 代替文字或分层文件。
interface StructuredActions {
  recognize?: (input: {
    image: string;
    imageUrl: string;
    targetLanguage?: string;
  }) => Promise<{ items?: OcrItem[]; rawText?: string }>;
  decompose?: (input: {
    imageUrl: string;
    sourceTitle: string;
    layerCount: number;
    sourceFeatureLabel: string;
  }) => Promise<Partial<LayeringResult>>;
}

interface DesignTasks {
  run: (
    capability: string,
    src: string | null,
    params: Record<string, unknown>,
    maskDataUrl?: string,
  ) => Promise<DesignTaskResult>;
  readText: (src: string, targetLanguage: string) => Promise<{ items: OcrItem[]; rawText: string }>;
  splitImage: (input: { imageUrl: string; title: string; layerCount: number }) => Promise<LayeringResult>;
  uploadFile: (file: File) => Promise<string>;
}

async function uploadImage(src: string, name: string, projectId: string) {
  const response = await fetch(src);
  if (!response.ok) throw new Error('当前图片素材无法读取，未创建生成任务');
  const blob = await response.blob();
  const type = blob.type || 'image/png';
  const extension = type === 'image/jpeg' ? 'jpg' : type === 'image/webp' ? 'webp' : type === 'image/svg+xml' ? 'svg' : 'png';
  const file = new File([blob], `${name}.${extension}`, { type });
  return assetsApi.upload(file, projectId);
}

export function useDesignAiTask({ recognize, decompose }: StructuredActions = {}): DesignTasks {
  const { ensureProject } = useProject();
  const poll = useTaskPoller();

  const uploadSource = async (src: string | File, name: string) => {
    if (typeof src === 'string' && !/^(data|blob):/.test(src)) return src;
    const projectId = await ensureProject();
    const asset = typeof src === 'string'
      ? await uploadImage(src, name, projectId)
      : await assetsApi.upload(src, projectId);
    const url = assetSrc(asset);
    if (!url) throw new Error('素材上传成功，但没有可显示的素材地址');
    return url;
  };

  const uploadFile = async (file: File) => {
    if (!decompose) throw new Error(NO_LAYERING_MESSAGE);
    return uploadSource(file, 'design_camera_layering');
  };

  const readText: DesignTasks['readText'] = async (src, targetLanguage) => {
    if (!src) throw new Error('缺少需要识别文字的图片');
    if (!recognize) throw new Error(NO_OCR_MESSAGE);
    const imageUrl = await uploadSource(src, 'design_ocr_src');
    const result = await recognize({ image: imageUrl, imageUrl, ...(targetLanguage ? { targetLanguage } : {}) });
    return {
      items: Array.isArray(result.items) ? result.items : [],
      rawText: String(result.rawText ?? '').trim(),
    };
  };

  const splitImage: DesignTasks['splitImage'] = async ({ imageUrl, title, layerCount }) => {
    if (!imageUrl) throw new Error('缺少需要分层的图片');
    if (!decompose) throw new Error(NO_LAYERING_MESSAGE);
    const result = await decompose({
      imageUrl: await uploadSource(imageUrl, 'design_layering_src'),
      sourceTitle: title,
      layerCount: Math.max(2, Math.min(8, Number(layerCount) || 4)),
      sourceFeatureLabel: '平面设计图文分层',
    });
    return {
      layers: Array.isArray(result.layers) ? result.layers : [],
      zipUrl: String(result.zipUrl ?? '').trim(),
      psdUrl: String(result.psdUrl ?? '').trim(),
      width: Number(result.width) || 0,
      height: Number(result.height) || 0,
    };
  };

  const run = useCallback<DesignTasks['run']>(async (capability, src, params, maskDataUrl) => {
    const required = src ? ['image'] : [];
    if (maskDataUrl) required.push('mask');
    const modelKey = await resolveModelKey(capability, required);
    const projectId = await ensureProject();
    const input = src ? await uploadImage(src, 'design-source', projectId) : null;
    const mask = maskDataUrl ? await uploadImage(maskDataUrl, 'design-mask', projectId) : null;
    const { taskId } = await generateApi.start({
      projectId,
      capability,
      modelKey,
      inputAssetIds: input ? [input.id] : [],
      params: mask ? { ...params, maskAssetId: mask.id, modelGuideAssetId: mask.id } : params,
      idempotencyKey: newIdempotencyKey(),
    });
    try {
      return await poll(taskId);
    } finally {
      notifyCreditsChanged();
    }
  }, [ensureProject, poll]);

  return { uploadFile, readText, splitImage, run };
}
