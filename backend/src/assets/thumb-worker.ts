/**
 * 缩略图渲染 worker —— 只做纯计算：解码 → 缩放/裁切 → 编码 JPEG。
 *
 * Jimp 的解码与缩放都是**同步**纯 JS 计算（一张 9MP 照片约 1s+），放在主线程
 * 会让同进程的所有 HTTP 请求一起排队。这里把它挪到 worker 线程，主线程只在
 * 收发 Buffer 时被占用。
 *
 * 不能复用 Nest 容器：worker 里没有 SettingsService / Prisma，像素上限用的是
 * 部署常量（见 `thumb-render-core.ts`）。
 */
import { parentPort } from 'node:worker_threads';
import { renderThumbsFromBuffer, type ThumbSpec } from './thumb-render-core';

interface RenderRequest {
  id: number;
  source: Uint8Array;
  specs: ThumbSpec[];
}

if (parentPort) {
  parentPort.on('message', (request: RenderRequest) => {
    void handle(request);
  });
}

async function handle(request: RenderRequest): Promise<void> {
  try {
    const rendered = await renderThumbsFromBuffer(Buffer.from(request.source), request.specs);
    parentPort?.postMessage({
      id: request.id,
      ok: true,
      results: rendered.map(({ spec, body }) => ({ spec, body })),
    });
  } catch {
    // 解码失败与主线程同一语义：返回空结果，由调用方回落原文件
    parentPort?.postMessage({ id: request.id, ok: false, results: [] });
  }
}
