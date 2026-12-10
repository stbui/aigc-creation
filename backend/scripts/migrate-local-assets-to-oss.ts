import { NestFactory } from '@nestjs/core';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { StorageService } from '../src/storage/storage.service';

type Args = { apply: boolean; limit?: number; id?: string };

function args(): Args {
  const argv = process.argv.slice(2);
  const limitArg = argv.find((v) => v.startsWith('--limit='))?.slice('--limit='.length);
  const limit = limitArg ? Number(limitArg) : undefined;
  if (limitArg && (!Number.isInteger(limit) || limit! <= 0)) throw new Error('--limit 必须是正整数');
  return {
    apply: argv.includes('--apply'),
    limit,
    id: argv.find((v) => v.startsWith('--id='))?.slice('--id='.length),
  };
}

async function main(): Promise<void> {
  const options = args();
  const app = await NestFactory.createApplicationContext(AppModule, { logger: false });
  try {
    const prisma = app.get(PrismaService);
    const storage = app.get(StorageService);
    const local = storage.get('local');
    const oss = storage.get('s3');
    if (!local) throw new Error('local 存储后端未就绪');
    if (!oss) throw new Error('OSS 后端未就绪，请先在后台保存配置并通过连通性测试');

    const where: Record<string, unknown> = {
      storageBackend: 'local',
      storageKey: { not: null },
      ...(options.id ? { id: options.id } : {}),
    };
    const assets = await prisma.asset.findMany({
      where,
      orderBy: { createdAt: 'asc' },
      ...(options.limit ? { take: options.limit } : {}),
      select: { id: true, storageKey: true, sourceUrl: true, format: true, sizeBytes: true },
    });

    console.log(`[storage] 目标: s3 · 待处理: ${assets.length} · 模式: ${options.apply ? '执行' : '预览'}`);
    if (!options.apply) {
      console.log('[storage] 预览模式不会上传、更新数据库或删除本地文件；确认后追加 --apply');
      return;
    }

    let migrated = 0;
    let skipped = 0;
    for (const asset of assets) {
      const key = asset.storageKey!;
      try {
        // 通过 LocalStorageProvider 读取，复用 storage key 的路径穿越校验。
        const file = await local.get(key);
        await oss.put(key, file, asset.format || 'application/octet-stream');
        if (!(await oss.exists(key))) throw new Error('OSS 写入后校验不存在');
        const url = await oss.url(key);
        const updated = await prisma.asset.updateMany({
          where: { id: asset.id, storageBackend: 'local', storageKey: key },
          data: { storageBackend: 's3', sourceUrl: url },
        });
        if (updated.count !== 1) {
          await oss.delete(key);
          throw new Error('数据库记录已变化，未更新');
        }
        migrated += 1;
        console.log(`[ok] ${asset.id} ${key} (${asset.sizeBytes} bytes)`);
      } catch (error) {
        skipped += 1;
        console.error(`[skip] ${asset.id} ${key}: ${(error as Error).message}`);
      }
    }
    console.log(`[storage] 完成: migrated=${migrated} skipped=${skipped}`);
    if (skipped > 0) process.exitCode = 1;
  } finally {
    await app.close();
  }
}

main().catch((error) => {
  console.error(`[storage] 迁移失败: ${(error as Error).message}`);
  process.exitCode = 1;
});
