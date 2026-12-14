import { readFileSync, readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * 素材地址下发的结构约束。
 *
 * 两类文件一旦漏改就会出现“云端素材整页 403”：直接拿库里的 `sourceUrl`
 * 下发，或用只认 `/uploads` 的 `signedUrl.displayUrl()` 处理云端地址。
 * 这里用源码扫描把这两个入口钉死，新增读路径必须从 `AssetUrlService` 取地址。
 */
function walk(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'generated') continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full, out);
    } else if (entry.name.endsWith('.ts') && !entry.name.endsWith('.spec.ts')) {
      out.push(full);
    }
  }
  return out;
}

const SRC = join(__dirname, '..');
const FILES = walk(SRC).map((path) => ({
  rel: relative(SRC, path).split(sep).join('/'),
  text: readFileSync(path, 'utf8'),
}));

describe('素材地址下发约定', () => {
  it('只有设置图片与 AssetUrlService 直接调用 signedUrl.displayUrl', () => {
    // 云端地址不落在 /uploads 下，这个方法对它们原样返回 —— 素材读路径必须走 AssetUrlService
    const allowed = new Set(['common/setting-image.service.ts', 'storage/asset-url.service.ts']);
    const offenders = FILES.filter((f) => f.text.includes('signedUrl.displayUrl('))
      .map((f) => f.rel)
      .filter((rel) => !allowed.has(rel));

    expect(offenders).toEqual([]);
  });

  it('从 Prisma 读取素材 sourceUrl 的模块必须经 AssetUrlService 重签', () => {
    /*
     * 例外只允许两类：
     *   · 只拿 URL 做文本匹配（后台搜索的命中标题）；
     *   · 按 storageKey 读字节（参考图、遮罩、上游请求），不下发地址。
     */
    const allowlist = new Set([
      'admin/search.service.ts',
      'model/tasks/task-media.service.ts',
      'model/tasks/task-request.service.ts',
    ]);
    const offenders = FILES.filter(
      (f) => f.text.includes('prisma.asset') && f.text.includes('sourceUrl: true'),
    )
      .filter((f) => !f.text.includes('assetUrls') && !allowlist.has(f.rel))
      .map((f) => f.rel);

    expect(offenders).toEqual([]);
  });
});
