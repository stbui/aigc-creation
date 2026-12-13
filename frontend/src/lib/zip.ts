/**
 * ZIP 打包（store 模式）。
 *
 * 由 fflate 生成 ZIP：PNG/JPEG 本身已压缩，`level: 0` 只封装不 deflate，
 * 同时拿到 UTF-8 文件名与 ZIP64 支持，不再维护二进制头格式。
 */

import { zipSync } from 'fflate';

import { resolveDownloadUrl } from './download';

interface ZipInput {
  name: string;
  data: ArrayBuffer;
}

/** 同批资源可能重名；追加序号而不是覆盖，保持一文件一条目。 */
function uniqueName(name: string, taken: Record<string, Uint8Array>): string {
  if (!(name in taken)) return name;
  const dot = name.lastIndexOf('.');
  const base = dot > 0 ? name.slice(0, dot) : name;
  const ext = dot > 0 ? name.slice(dot) : '';
  for (let index = 2; ; index++) {
    const candidate = `${base} (${index})${ext}`;
    if (!(candidate in taken)) return candidate;
  }
}

export function buildZip(files: ZipInput[]): Blob {
  const entries: Record<string, Uint8Array> = Object.create(null);
  for (const file of files) entries[uniqueName(file.name, entries)] = new Uint8Array(file.data);
  // level: 0 保持 store 模式：PNG/JPEG 已压缩，再 deflate 只增加 CPU 开销。
  // os: 3 写入创建平台 Unix；MS-DOS 平台会让 Info-ZIP 按 OEM 代码页二次转换
  // UTF-8 文件名，中文条目解压报 Illegal byte sequence。
  const body = zipSync(entries, { level: 0, os: 3 });
  return new Blob([body.buffer as ArrayBuffer], { type: 'application/zip' });
}

/** 打包输入。`assetId` 用于签名 URL 失效时刷新一次地址（410 / 40104）。 */
export interface ZipFileInput {
  name: string;
  url: string;
  assetId?: string;
}

/**
 * 打包结果。
 *
 * 部分失败不再让整包丢掉：成功的照常打成 ZIP，失败项按文件名回报，
 * 调用方决定是提示还是逐张回退。
 */
export interface ZipDownloadResult {
  /** 实际打进 ZIP 的文件数 */
  packed: number;
  /** 拉取失败的文件（name 用于调用方把原条目对回去） */
  failed: Array<{ name: string; reason: string }>;
}

/**
 * 把一组远端图片打成一个 ZIP 并触发下载。
 *
 * - 空输入直接抛错，不产出 0 字节的空包；
 * - 每个地址先过 `resolveDownloadUrl`：带 `assetId` 时 HEAD 验签，过期就换新签名再拉；
 * - 单张失败不中断整包；全部失败才抛错，交由调用方回退到逐张下载。
 */
export async function downloadUrlsAsZip(
  filename: string,
  files: ZipFileInput[],
): Promise<ZipDownloadResult> {
  if (files.length === 0) throw new Error('没有可打包的图片');

  const settled = await Promise.all(
    files.map(async (file) => {
      try {
        const url = await resolveDownloadUrl(file.url, file.assetId);
        const response = await fetch(url);
        if (!response.ok) throw new Error(`图片下载失败：${response.status}`);
        return {
          ok: true as const,
          payload: { name: file.name, data: await response.arrayBuffer() },
        };
      } catch (error) {
        return {
          ok: false as const,
          name: file.name,
          reason: error instanceof Error ? error.message : '图片下载失败',
        };
      }
    }),
  );

  const payloads = settled
    .filter((entry): entry is Extract<(typeof settled)[number], { ok: true }> => entry.ok)
    .map((entry) => entry.payload);
  const failed = settled
    .filter((entry): entry is Extract<(typeof settled)[number], { ok: false }> => !entry.ok)
    .map((entry) => ({ name: entry.name, reason: entry.reason }));

  if (payloads.length === 0) throw new Error(failed[0]?.reason ?? '图片下载失败');

  const zip = buildZip(payloads);
  const url = URL.createObjectURL(zip);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);

  return { packed: payloads.length, failed };
}
