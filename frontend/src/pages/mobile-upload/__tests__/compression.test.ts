import { expect, it, vi, afterEach } from 'vitest';
import imageCompression from 'browser-image-compression';
import { compressImage } from '../utils';
vi.mock('browser-image-compression', () => ({
  default: Object.assign(vi.fn(), { loadImage: vi.fn() }),
}));
const file = new File(['original'], 'source.png', { type: 'image/png' });
afterEach(() => {
  vi.resetAllMocks();
  vi.restoreAllMocks();
});
it.each(['image/heic', 'image/heif', 'image/unknown'])('跳过 %s', async (type) => {
  const source = new File(['photo'], 'source', { type });
  expect((await compressImage(source)).file).toBe(source);
  expect(imageCompression).not.toHaveBeenCalled();
});
it('失败或文件未缩小时保留原图', async () => {
  vi.mocked(imageCompression)
    .mockRejectedValueOnce(new Error())
    .mockResolvedValueOnce(new File(['original'], 'a.jpg', { type: 'image/jpeg' }));
  expect((await compressImage(file)).file).toBe(file);
  expect((await compressImage(file)).file).toBe(file);
});
it('使用输出图片实际最长边并释放预览 URL', async () => {
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:test');
  const revoke = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
  vi.mocked(imageCompression).mockResolvedValue(new File(['jpg'], 'a.jpg', { type: 'image/jpeg' }));
  vi.mocked(imageCompression.loadImage).mockResolvedValue({
    naturalWidth: 600,
    naturalHeight: 800,
  } as HTMLImageElement);
  expect(await compressImage(file)).toMatchObject({
    compressed: true,
    edge: 800,
    file: { name: 'source.jpg', type: 'image/jpeg' },
  });
  expect(revoke).toHaveBeenCalledWith('blob:test');
});
