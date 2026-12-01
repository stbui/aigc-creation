import { describe, expect, it, vi } from 'vitest';
import { probeFailureMessage, verifyWriteProbe } from './storage.probe';

/**
 * 云端写探针单测。
 *
 * 探针是「先测后存」的核心：配置抽屉里的「测试连接」全靠它证明 put / get
 * 权限都通了。这里钉住三件事：写 / 读 / 删的失败都能归因到具体步骤、
 * 读回不一致单独报错、删除失败不掩盖探测结论。
 */

describe('verifyWriteProbe', () => {
  it('写 / 读 / 删全部成功时返回「读写正常」', async () => {
    const store = new Map<string, Buffer>();
    const detail = await verifyWriteProbe({
      put: async (key, data) => {
        store.set(key, data);
      },
      get: async (key) => store.get(key) ?? Buffer.alloc(0),
      remove: async (key) => {
        store.delete(key);
      },
    });

    expect(detail).toBe('读写正常');
    expect(store.size).toBe(0);
  });

  it('put 失败时报「写入」步骤而不是笼统错误', async () => {
    const detail = await verifyWriteProbe({
      put: vi.fn(async () => {
        throw new Error('AccessDenied');
      }),
      get: vi.fn(async () => Buffer.alloc(0)),
      remove: vi.fn(async () => undefined),
    }).catch((e: Error) => e.message);

    expect(detail).toContain('写入失败');
    expect(detail).toContain('AccessDenied');
  });

  it('get 失败时报「读回」步骤，且仍会尝试删除探针', async () => {
    const remove = vi.fn(async () => undefined);
    const message = await verifyWriteProbe({
      put: vi.fn(async () => undefined),
      get: vi.fn(async () => {
        throw new Error('timeout');
      }),
      remove,
    }).catch((e: Error) => e.message);

    expect(message).toContain('读回失败');
    expect(remove).toHaveBeenCalledOnce();
  });

  it('读回内容与写入不一致时单独报错，便于定位出网代理改写', async () => {
    const message = await verifyWriteProbe({
      put: vi.fn(async () => undefined),
      get: vi.fn(async () => Buffer.from('bad')),
      remove: vi.fn(async () => undefined),
    }).catch((e: Error) => e.message);

    expect(message).toContain('读回内容与写入不一致');
  });

  it('删除失败不掩盖探测成功结论', async () => {
    const detail = await verifyWriteProbe({
      put: vi.fn(async () => undefined),
      get: vi.fn(async () => Buffer.from('ok')),
      remove: vi.fn(async () => {
        throw new Error('delete denied');
      }),
    });

    expect(detail).toBe('读写正常');
  });
});

describe('probeFailureMessage', () => {
  it('非 Error 值也能转成可读文案', () => {
    expect(probeFailureMessage('boom')).toBe('boom');
    expect(probeFailureMessage(new Error('fail'))).toBe('fail');
  });
});
