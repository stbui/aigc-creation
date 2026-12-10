import { NestFactory } from '@nestjs/core';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { StorageService } from '../src/storage/storage.service';
import { detachAssetFromTasks } from '../src/assets/task-output-links';

async function main(): Promise<void> {
  const app = await NestFactory.createApplicationContext(AppModule, { logger: false });
  try {
    const prisma = app.get(PrismaService);
    const storage = app.get(StorageService);
    const local = storage.get('local');
    if (!local) throw new Error('local 存储后端未就绪');

    const assets = await prisma.asset.findMany({
      where: { storageBackend: 'local', storageKey: { not: null } },
      select: { id: true, storageKey: true },
      orderBy: { createdAt: 'asc' },
    });
    const missing = [] as Array<{ id: string; key: string }>;
    for (const asset of assets) {
      const key = asset.storageKey!;
      if (!(await local.exists(key))) missing.push({ id: asset.id, key });
    }

    console.log(`[cleanup] 缺失本地文件素材: ${missing.length}`);
    if (missing.length === 0) return;

    let deleted = 0;
    let removedTasks = 0;
    for (const asset of missing) {
      const result = await prisma.$transaction(async (tx) => {
        const detached = await detachAssetFromTasks(tx, asset.id);
        const removed = await tx.asset.deleteMany({ where: { id: asset.id, storageBackend: 'local', storageKey: asset.key } });
        return { detached, removed: removed.count };
      });
      deleted += result.removed;
      removedTasks += result.detached;
      console.log(`[deleted] ${asset.id} ${asset.key}`);
    }
    console.log(`[cleanup] 完成: deleted=${deleted} removedTasks=${removedTasks}`);
  } finally {
    await app.close();
  }
}

main().catch((error) => {
  console.error(`[cleanup] 清理失败: ${(error as Error).message}`);
  process.exitCode = 1;
});
