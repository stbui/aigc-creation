/**
 * 无压缩 ZIP 打包。
 *
 * SKU 一键下载只需要把同批图片打成一个包，不需要额外引入压缩库。
 * ZIP 的 store（method=0）模式实现简单且浏览器兼容稳定；PNG/JPEG 本身
 * 已压缩，再 deflate 收益也很小。
 */

import { resolveDownloadUrl } from './download';

interface ZipInput {
  name: string;
  data: ArrayBuffer;
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let value = i;
    for (let bit = 0; bit < 8; bit++) {
      value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    }
    table[i] = value >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function dosTimestamp(date = new Date()) {
  const year = Math.max(1980, date.getFullYear());
  const time = (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2);
  const day = ((year - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate();
  return { time, date: day };
}

function write16(view: DataView, offset: number, value: number) {
  view.setUint16(offset, value, true);
}

function write32(view: DataView, offset: number, value: number) {
  view.setUint32(offset, value >>> 0, true);
}

function concat(parts: Uint8Array[]): Uint8Array {
  const length = parts.reduce((sum, part) => sum + part.length, 0);
  const out = new Uint8Array(length);
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

export function buildZip(files: ZipInput[]): Blob {
  const encoder = new TextEncoder();
  const stamp = dosTimestamp();
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const file of files) {
    const name = encoder.encode(file.name);
    const data = new Uint8Array(file.data);
    const crc = crc32(data);

    const local = new Uint8Array(30 + name.length + data.length);
    const localView = new DataView(local.buffer);
    write32(localView, 0, 0x04034b50);
    write16(localView, 4, 20);
    write16(localView, 6, 0x0800);
    write16(localView, 8, 0);
    write16(localView, 10, stamp.time);
    write16(localView, 12, stamp.date);
    write32(localView, 14, crc);
    write32(localView, 18, data.length);
    write32(localView, 22, data.length);
    write16(localView, 26, name.length);
    write16(localView, 28, 0);
    local.set(name, 30);
    local.set(data, 30 + name.length);
    localParts.push(local);

    const central = new Uint8Array(46 + name.length);
    const centralView = new DataView(central.buffer);
    write32(centralView, 0, 0x02014b50);
    // 高字节 = 创建平台：3 = Unix。写成 0（MS-DOS）会让 Info-ZIP 的 unzip
    // 按 OEM 代码页二次转换 UTF-8 文件名，中文条目解压失败（Illegal byte sequence）。
    write16(centralView, 4, 0x0314);
    write16(centralView, 6, 20);
    write16(centralView, 8, 0x0800);
    write16(centralView, 10, 0);
    write16(centralView, 12, stamp.time);
    write16(centralView, 14, stamp.date);
    write32(centralView, 16, crc);
    write32(centralView, 20, data.length);
    write32(centralView, 24, data.length);
    write16(centralView, 28, name.length);
    write16(centralView, 30, 0);
    write16(centralView, 32, 0);
    write16(centralView, 34, 0);
    write16(centralView, 36, 0);
    write32(centralView, 38, 0);
    write32(centralView, 42, offset);
    central.set(name, 46);
    centralParts.push(central);

    offset += local.length;
  }

  const centralDirectory = concat(centralParts);
  const end = new Uint8Array(22);
  const endView = new DataView(end.buffer);
  write32(endView, 0, 0x06054b50);
  write16(endView, 4, 0);
  write16(endView, 6, 0);
  write16(endView, 8, files.length);
  write16(endView, 10, files.length);
  write32(endView, 12, centralDirectory.length);
  write32(endView, 16, offset);
  write16(endView, 20, 0);

  const body = concat([...localParts, centralDirectory, end]);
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

