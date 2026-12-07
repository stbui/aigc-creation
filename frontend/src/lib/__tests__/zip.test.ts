import { describe, expect, it } from 'vitest';
import { buildZip } from '../zip';

function u16(bytes: Uint8Array, offset: number): number {
  return new DataView(bytes.buffer).getUint16(offset, true);
}

function u32(bytes: Uint8Array, offset: number): number {
  return new DataView(bytes.buffer).getUint32(offset, true);
}

/**
 * 定位第一个中央目录条目（`0x02014b50`）。
 *
 * 从 EOCD（末尾 22 字节）的「中央目录偏移」字段读出起点，再断言签名，
 * 避免在字节流里盲扫签名。
 */
function firstCentralEntry(bytes: Uint8Array): { offset: number; view: DataView } {
  const eocdOffset = bytes.length - 22;
  expect(u32(bytes, eocdOffset)).toBe(0x06054b50);
  const offset = u32(bytes, eocdOffset + 16);
  const view = new DataView(bytes.buffer, bytes.byteOffset);
  expect(u32(bytes, offset)).toBe(0x02014b50);
  return { offset, view };
}

describe('buildZip', () => {
  it('生成带 UTF-8 文件名的 store 模式 ZIP', async () => {
    const data = new TextEncoder().encode('sku-image').buffer;
    const blob = buildZip([{ name: '01-雾蓝色.png', data }]);
    const bytes = new Uint8Array(await blob.arrayBuffer());

    expect(blob.type).toBe('application/zip');
    expect(u32(bytes, 0)).toBe(0x04034b50);
    // bit 11: 文件名按 UTF-8 解释
    expect(u16(bytes, 6) & 0x0800).toBe(0x0800);

    const nameLength = u16(bytes, 26);
    const name = new TextDecoder().decode(bytes.slice(30, 30 + nameLength));
    expect(name).toBe('01-雾蓝色.png');
    expect(u32(bytes, 18)).toBe(data.byteLength);
    expect(u32(bytes, bytes.length - 22)).toBe(0x06054b50);
  });

  it('中央目录的创建平台为 Unix，解压所需版本仍为 2.0', async () => {
    const data = new TextEncoder().encode('sku-image').buffer;
    const blob = buildZip([{ name: '01-雾蓝色.png', data }]);
    const bytes = new Uint8Array(await blob.arrayBuffer());

    const { offset, view } = firstCentralEntry(bytes);
    // version made by：高字节创建平台 3 = Unix；写成 0（MS-DOS）会让 unzip
    // 按 OEM 代码页处理 UTF-8 文件名，中文条目解压报 Illegal byte sequence。
    const versionMadeBy = view.getUint16(offset + 4, true);
    expect(versionMadeBy >> 8).toBe(0x03);
    // version needed to extract：低字节仍为 20（2.0）
    expect(versionMadeBy & 0x00ff).toBe(20);
    // 中央目录的 UTF-8 flag 与本地头一致
    expect(u16(bytes, offset + 8) & 0x0800).toBe(0x0800);
  });
});
