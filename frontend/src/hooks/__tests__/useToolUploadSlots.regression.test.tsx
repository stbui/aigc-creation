import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * T-033 回归：`useToolUploadSlots` 的上传互斥（T-031）。
 *
 * 契约：一次上传进行中，任何再次触发（选择 / 拖拽 / 粘贴 / 素材库 / 手机回传）
 * 都不得再发第二个上传请求，图片位也不得超过 `max`；成功、校验失败、上传异常
 * 三条路径结束后，锁都必须释放，下一次触发能正常上传。
 */

type PendingUpload = { file: File; resolve: (value: unknown) => void; reject: (e: Error) => void };

const pending: PendingUpload[] = [];
let uploadError: Error | null = null;
let validationError: string | null = null;

vi.mock('../../lib/api', () => ({
  assetSrc: (asset: { url?: string }) => asset.url ?? '',
  toAbsoluteUrl: (url?: string) => url ?? '',
  assetsApi: {
    upload: (file: File) =>
      new Promise((resolve, reject) => {
        if (uploadError) {
          reject(uploadError);
          return;
        }
        pending.push({ file, resolve, reject });
      }),
  },
}));
vi.mock('../../hooks/useAssetLibrary', () => ({ useAssetLibrary: () => ({}) }));
vi.mock('../../hooks/usePasteUpload', () => ({ usePasteUpload: () => undefined }));
vi.mock('../../hooks/useProject', () => ({
  useProject: () => ({ ensureProject: async () => 'project-1' }),
}));
vi.mock('../../context/UploadLimitsContext', () => ({
  useUploadLimits: () => ({
    accept: 'image/*',
    allowedLabel: 'PNG / JPG',
    isSupportedImageFile: (file: File) => file.type.startsWith('image/'),
    validateImageFile: async (file: File) => (file.name === 'bad.png' ? validationError : null),
  }),
}));
const message = {
  info: vi.fn(),
  warning: vi.fn(),
  error: vi.fn(),
  success: vi.fn(),
};
vi.mock('../../ui', () => ({ useApp: () => ({ message }) }));

const { useToolUploadSlots } = await import('../../hooks/useToolUploadSlots');

function makeFile(name: string) {
  return new File(['x'], name, { type: 'image/png' });
}

function setup(max = 1) {
  return renderHook(() =>
    useToolUploadSlots({ upload: { title: '上传', max, required: true } as never }),
  );
}

/** 把排队的上传请求逐个放行，并等到图片位达到 `expected` 张。 */
async function flushUploads(
  result: { current: { images: unknown[] } },
  expected: number,
  idPrefix = 'asset',
) {
  await waitFor(() => expect(pending.length).toBeGreaterThan(0));
  for (const item of pending.splice(0)) {
    item.resolve({ id: `${idPrefix}-${item.file.name}`, url: `/u/${item.file.name}` });
  }
  await waitFor(() => expect(result.current.images.length).toBe(expected));
}

describe('useToolUploadSlots 上传互斥（T-033）', () => {
  beforeEach(() => {
    pending.length = 0;
    uploadError = null;
    validationError = '图片超过 10MB';
    vi.clearAllMocks();
  });

  it('max=1 连续两次触发只发一个上传请求，最终仅 1 张', async () => {
    const { result } = setup(1);

    await act(async () => {
      void result.current.uploadFiles([makeFile('a.png')]);
      void result.current.uploadFiles([makeFile('b.png')]);
    });

    await waitFor(() => expect(pending.length).toBe(1));
    expect(message.info).toHaveBeenCalledWith('正在上传上一批图片，请稍候');

    await flushUploads(result, 1);

    expect(result.current.images).toHaveLength(1);
    expect(result.current.images[0].name).toBe('a.png');
  });

  it('成功上传后释放锁：下一次触发可以正常上传', async () => {
    const { result } = setup(2);

    await act(async () => {
      void result.current.uploadFiles([makeFile('a.png')]);
    });
    await flushUploads(result, 1);

    await act(async () => {
      void result.current.uploadFiles([makeFile('b.png')]);
    });
    await flushUploads(result, 2, 'second');

    expect(result.current.images.map((image) => image.name)).toEqual(['a.png', 'b.png']);
  });

  it('校验失败后释放锁：不上传、图片位为空、下一次触发照常', async () => {
    const { result } = setup(1);

    await act(async () => {
      await result.current.uploadFiles([makeFile('bad.png')]);
    });

    expect(pending).toHaveLength(0);
    expect(result.current.images).toHaveLength(0);
    expect(result.current.uploading).toBe(false);
    expect(message.error).toHaveBeenCalledWith('bad.png：图片超过 10MB');

    validationError = null;
    await act(async () => {
      void result.current.uploadFiles([makeFile('ok.png')]);
    });
    await flushUploads(result, 1);

    expect(result.current.images).toHaveLength(1);
  });

  it('上传异常后释放锁：下一次触发照常', async () => {
    const { result } = setup(1);

    uploadError = new Error('网络中断');
    await act(async () => {
      await result.current.uploadFiles([makeFile('a.png')]);
    });

    expect(result.current.uploading).toBe(false);
    expect(result.current.images).toHaveLength(0);
    expect(message.error).toHaveBeenCalledWith('网络中断');

    uploadError = null;
    await act(async () => {
      void result.current.uploadFiles([makeFile('b.png')]);
    });
    await flushUploads(result, 1);

    expect(result.current.images).toHaveLength(1);
  });

  it('上传进行中素材库 / 手机回传同样被锁挡下', async () => {
    const { result } = setup(1);

    await act(async () => {
      void result.current.uploadFiles([makeFile('a.png')]);
    });
    await waitFor(() => expect(pending.length).toBe(1));

    act(() => {
      result.current.pickFromLibrary({
        id: 'asset-lib',
        sourceUrl: '/u/library.png',
        projectId: 'p1',
      } as never);
      result.current.addMobileAssets([
        { id: 'asset-mobile', filename: 'phone.png', url: '/u/phone.png' },
      ] as never);
    });

    expect(result.current.images).toHaveLength(0);
    expect(message.info).toHaveBeenCalledWith('正在上传上一批图片，请稍候');

    await flushUploads(result, 1);
    expect(result.current.images.map((image) => image.name)).toEqual(['a.png']);
  });
});