import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { LocalStorageProvider } from './local-storage.provider';

/**
 * 本地后端的删除契约：
 *   deleteStrict —— 不存在算成功（重试幂等），真实 IO 错误必须抛出；
 *   delete       —— 只给「删不掉也无所谓」的调用方，失败一律吞掉。
 */
describe('LocalStorageProvider 删除', () => {
  let root = '';

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'local-storage-'));
  });

  afterEach(async () => {
    await rm(root, { recursive: true, force: true });
  });

  it('deleteStrict 把文件不存在视为已删除', async () => {
    const provider = new LocalStorageProvider(root, '/uploads');
    await expect(provider.deleteStrict('original/none.png')).resolves.toBeUndefined();
  });

  it('deleteStrict 真删文件；重复删除仍成功', async () => {
    const provider = new LocalStorageProvider(root, '/uploads');
    await writeFile(join(root, 'a.png'), 'x');
    await provider.deleteStrict('a.png');
    await expect(provider.deleteStrict('a.png')).resolves.toBeUndefined();
    expect(await provider.exists('a.png')).toBe(false);
  });

  it('delete 失败不抛错（best-effort）', async () => {
    const provider = new LocalStorageProvider(root, '/uploads');
    await expect(provider.delete('../escape.png')).resolves.toBeUndefined();
  });
});
