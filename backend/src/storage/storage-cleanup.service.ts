import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import type { StorageBackend } from './storage.contract';
import { StorageService } from './storage.service';

/**
 * 存储对象删除失败的重试队列。
 *
 * 为什么需要它：删除的顺序是「先删库、再删文件」。数据库事务提交后记录就不可见，
 * 文件删不掉若只记一行日志，对象存储里只会慢慢堆积无从核对的孤儿文件（既占钱，
 * 也无法判断哪些可以删）。这里把失败落一行，由调度器按退避时间重试，直到真的删掉。
 *
 * 幂等：`deleteStrict` 把「对象不存在」视为成功，因此重复重试、并发删除都安全。
 */

/** 首次重试延迟；之后每次翻倍 */
const BASE_BACKOFF_MS = 60_000;
/** 退避上限：永久失败的对象不需要每小时骚扰一次 */
const MAX_BACKOFF_MS = 6 * 3600_000;
/** 超过这个次数仍在失败，日志升为 error —— 需要人看一眼 */
const ALERT_ATTEMPTS = 5;

function backoffMs(attempts: number): number {
  const exponential = BASE_BACKOFF_MS * 2 ** Math.max(0, attempts - 1);
  return Math.min(MAX_BACKOFF_MS, exponential);
}

export interface StorageCleanupDrainResult {
  /** 本轮取出的待重试对象数 */
  picked: number;
  /** 成功删除（含本来就不存在）的行数 */
  removed: number;
  /** 仍然失败、已推后重试的行数 */
  failed: number;
}

@Injectable()
export class StorageCleanupService {
  private readonly log = new Logger(StorageCleanupService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  /**
   * 登记一次删除失败。
   *
   * 同一 (backend, key) 只保留一行：扫描失败时同一对象可能被重复入队，
   * 堆出成百上千条重复记录只会让重试队列本身变成垃圾。
   */
  async enqueue(backend: StorageBackend, key: string, error: unknown): Promise<void> {
    const message = String((error as Error)?.message ?? error ?? '未知错误').slice(0, 500);
    try {
      await this.prisma.objectDeletionRetry.upsert({
        where: { storageBackend_storageKey: { storageBackend: backend, storageKey: key } },
        create: {
          storageBackend: backend,
          storageKey: key,
          lastError: message,
        },
        // 重新入队说明调用方刚刚又失败了一次：立即允许下一轮重试，
        // 但保留 attempts 作为「这个对象一直删不掉」的证据。
        update: { nextAttemptAt: new Date(), lastError: message },
      });
    } catch (e) {
      // 入队本身失败只能落日志：此时数据库不可用，没有更可靠的兜底
      this.log.error(`孤儿对象入队失败 backend=${backend} key=${key}: ${(e as Error).message}`);
    }
  }

  /**
   * 重试到期行。
   *
   * 单行失败不影响其它行：一个对象被删除、权限被改都很常见，不能因此让
   * 整批重试停摆。
   */
  async drain(limit = 50): Promise<StorageCleanupDrainResult> {
    const rows = await this.prisma.objectDeletionRetry.findMany({
      where: { nextAttemptAt: { lte: new Date() } },
      orderBy: { nextAttemptAt: 'asc' },
      take: Math.min(Math.max(limit, 1), 200),
    });
    const result: StorageCleanupDrainResult = { picked: rows.length, removed: 0, failed: 0 };

    for (const row of rows) {
      const backend = row.storageBackend as StorageBackend;
      const provider = this.storage.get(backend);
      if (!provider) {
        await this.markFailed(row.id, row.attempts, backend, row.storageKey, '存储后端未启用');
        result.failed += 1;
        continue;
      }
      try {
        await provider.deleteStrict(row.storageKey);
        await this.prisma.objectDeletionRetry.delete({ where: { id: row.id } });
        result.removed += 1;
        this.log.log(`孤儿对象已删除 backend=${backend} key=${row.storageKey}`);
      } catch (error) {
        await this.markFailed(
          row.id,
          row.attempts,
          backend,
          row.storageKey,
          (error as Error).message,
        );
        result.failed += 1;
      }
    }

    if (result.removed > 0 || result.failed > 0) {
      this.log.log(
        `孤儿对象重试: 取出 ${result.picked}, 删除 ${result.removed}, 仍失败 ${result.failed}`,
      );
    }
    return result;
  }

  private async markFailed(
    id: string,
    attempts: number,
    backend: StorageBackend,
    key: string,
    message: string,
  ): Promise<void> {
    const nextAttempts = attempts + 1;
    const detail = String(message ?? '未知错误').slice(0, 500);
    try {
      await this.prisma.objectDeletionRetry.update({
        where: { id },
        data: {
          attempts: nextAttempts,
          nextAttemptAt: new Date(Date.now() + backoffMs(nextAttempts)),
          lastError: detail,
        },
      });
    } catch {
      // 更新失败与入队失败同理：只剩日志可用
    }
    const text = `对象删除失败（第 ${nextAttempts} 次）backend=${backend} key=${key}: ${detail}`;
    if (nextAttempts >= ALERT_ATTEMPTS) this.log.error(text);
    else this.log.warn(text);
  }
}
