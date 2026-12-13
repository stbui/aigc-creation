/**
 * 缩略图解码的 worker 线程池（实际并发 1）。
 *
 * Jimp 解码是同步纯 JS 计算，9MP 照片约 1s+，在主线程执行会阻塞同一进程的
 * 所有请求。这里把解码交给 worker，调用方拿到 `null` 时退回进程内渲染 ——
 * 功能永远正确，性能优化尽量生效。
 *
 * 为什么并发 1：解码受内存带宽限制，2 并发实测更慢，且位图峰值翻倍
 * （40MP 图约 160MB）。排队在调用方（中间件已有 inflight 去重与并发上限）。
 *
 * worker 入口只在编译产物（dist）里存在；单测用 ts 源码直跑时拿不到 .js，
 * 直接回落进程内渲染，不启动线程、也不改变测试语义。
 */
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { Worker } from 'node:worker_threads';
import { readAppEnv } from '../common/runtime-env';
import type { ThumbSpec } from './thumb-render-core';

export type RenderedThumb = { spec: ThumbSpec; body: Buffer };
type Reply = {
  id: number;
  ok: boolean;
  results: Array<{ spec: ThumbSpec; body: Uint8Array }>;
};

const TIMEOUT_MS = 30_000;

let worker: Worker | null = null;
/** 一旦 worker 不可用（入口缺失 / 崩溃 / 超时）就回落到进程内渲染，不再重试 */
let unavailable = false;
let sequence = 0;
let chain: Promise<unknown> = Promise.resolve();
const pending = new Map<
  number,
  { resolve: (value: RenderedThumb[]) => void; reject: (error: Error) => void }
>();

function fail(error: Error): void {
  unavailable = true;
  const current = worker;
  worker = null;
  for (const [, job] of pending) job.reject(error);
  pending.clear();
  if (current) void current.terminate().catch(() => undefined);
}

function ensureWorker(): Worker | null {
  if (unavailable) return null;
  if (worker) return worker;
  const entry = join(__dirname, 'thumb-worker.js');
  if (!existsSync(entry)) {
    unavailable = true;
    return null;
  }
  try {
    const created = new Worker(entry);
    // 空闲时不拖住进程退出；有任务时临时 ref（见 renderThumbsOffThread）
    created.unref();
    created.on('message', (reply: Reply) => {
      const job = pending.get(reply.id);
      if (!job) return;
      pending.delete(reply.id);
      if (!reply.ok) {
        job.resolve([]);
        return;
      }
      job.resolve(reply.results.map(({ spec, body }) => ({ spec, body: Buffer.from(body) })));
    });
    created.on('error', (error) => {
      if (worker === created) fail(error instanceof Error ? error : new Error(String(error)));
    });
    created.on('exit', () => {
      if (worker === created) fail(new Error('thumbnail worker exited'));
    });
    worker = created;
    return created;
  } catch {
    unavailable = true;
    return null;
  }
}

/**
 * 在 worker 里渲染；worker 不可用或失败时返回 `null`，由调用方退回进程内渲染。
 *
 * 调用串行化：上一个任务结束（无论成败）才发下一个，避免同一进程里多个
 * worker 同时解码顶爆内存。
 */
export function renderThumbsOffThread(
  source: Buffer,
  specs: ThumbSpec[],
): Promise<RenderedThumb[] | null> {
  const run = async (): Promise<RenderedThumb[] | null> => {
    const current = ensureWorker();
    if (!current) return null;
    const id = ++sequence;
    current.ref();
    try {
      return await new Promise<RenderedThumb[]>((resolve, reject) => {
        const timer = setTimeout(() => {
          pending.delete(id);
          fail(new Error('thumbnail worker timeout'));
          reject(new Error('thumbnail worker timeout'));
        }, TIMEOUT_MS);
        timer.unref();
        pending.set(id, {
          resolve: (value) => {
            clearTimeout(timer);
            resolve(value);
          },
          reject: (error) => {
            clearTimeout(timer);
            reject(error);
          },
        });
        current.postMessage({ id, source, specs });
      });
    } catch {
      return null;
    } finally {
      if (pending.size === 0) current.unref();
    }
  };
  const next = chain.then(run, run);
  chain = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

// 进程启动即在后台拉起 worker：worker 里加载 jimp 需要数秒，提前做掉，
// 首个缩略图请求不再为一次模块加载付延迟。测试环境没有 dist 产物，直接跳过。
if (readAppEnv() !== 'test') {
  setTimeout(() => {
    ensureWorker();
  }, 0).unref();
}
