import { useCallback, useEffect, useRef, useState } from 'react';
import { assetsApi, assetSrc, toAbsoluteUrl } from '../lib/api';
import { useProject } from './useProject';
import { usePasteUpload } from './usePasteUpload';
import { useAssetLibrary } from './useAssetLibrary';
import { useUploadLimits } from '../context/UploadLimitsContext';
import type { Asset, MobileUploadAsset } from '../types/api';
import { useApp } from '../ui';

export interface UploadedImage {
  id: string;
  url: string;
  name: string;
  /**
   * 素材所属项目。
   *
   * 素材库返回完整 Asset，可在这里带上项目归属；手机上传等旧数据可能没有
   * 该字段，提交时会按 id 回查，避免把其他项目的素材直接送进当前任务。
   */
  projectId?: string | null;
}

interface Options {
  /** 数量上限 */
  max: number;
  /** 提示文案里的名词, 如「商品图片」/「参考图片」 */
  noun?: string;
  /** 初始已有素材 (从历史记录恢复时用) */
  initial?: UploadedImage[];
  /** 是否监听全局剪贴板图片；同页多个上传位时仅允许一个上传位监听 */
  paste?: boolean;
}

/**
 * 工具页图片上传逻辑 —— 2026-10-19 从 4 个大页面抽出。
 *
 * 抽出前的事实（ProductKitPage:112-176 与 ProductDetailPage:110-174 **逐字节相同**，
 * 前 41 行在 ViralClonePage:110-150 也相同）：三页各自复制了
 * 「类型/数量/体积三重校验 → ensureProject → 逐张上传 → 追加 → toast」+「素材库回填」
 * +「粘贴上传」共 79 行。
 *
 * 与既有 `useToolTask` 的分工：那个 hook 收口的是「提交 → 轮询 → 结果」，
 * 并明确写了「多任务/多结果页面仍各自维护提交流程」。本 hook 只管**输入侧**，
 * 不碰提交流程，两者在 `hooks/` 下并列。
 */
export function useImageUpload({ max, noun = '商品图片', initial = [], paste = true }: Options) {
  const { message } = useApp();
  const { ensureProject } = useProject();
  const {
    allowedLabel,
    isSupportedImageFile,
    validateImageFile,
  } = useUploadLimits();

  const [images, setImages] = useState<UploadedImage[]>(initial);
  const [uploading, setUploading] = useState(false);
  /** 上传互斥：拖拽/粘贴/选择文件可能在一次上传途中再次触发 */
  const uploadingRef = useRef(false);
  /** 清空代次：清空后，清空前发起的上传完成后不得再回填图片位 */
  const resetSeqRef = useRef(0);
  const [mobileOpen, setMobileOpen] = useState(false);

  /**
   * 图片位的同步镜像。
   *
   * 素材库弹窗「确定」时是**同步 for 循环**逐个调 onPick, 期间不会重渲染 ——
   * 只读 state 会让「最多 1 张」的页面把一次勾选的 3 张全部收下。手机上传的
   * 回调同理 (可能在一次事件里连加多张)。故用 ref 记本轮已接受的结果。
   */
  const imagesRef = useRef<UploadedImage[]>(images);
  useEffect(() => {
    imagesRef.current = images;
  }, [images]);

  const uploadFiles = useCallback(
    async (files: FileList | File[]) => {
      if (uploadingRef.current) {
        message.info('正在上传上一批图片，请稍候');
        return;
      }
      const all = Array.from(files);
      const list = all.filter(isSupportedImageFile);
      if (list.length === 0) {
        message.warning(`请选择 ${allowedLabel} 格式的图片`);
        return;
      }
      if (list.length !== all.length) {
        message.warning(`已忽略不支持的文件，仅支持 ${allowedLabel}`);
      }
      // 用同步镜像计算剩余额度：连续触发两次时 state 还是旧值
      const room = max - imagesRef.current.length;
      if (room <= 0) {
        message.warning(`最多上传 ${max} 张${noun}`);
        return;
      }
      const accepted = list.slice(0, room);
      if (list.length > room) message.warning(`超出数量限制，仅取前 ${room} 张`);

      uploadingRef.current = true;
      setUploading(true);
      const seq = resetSeqRef.current;
      try {
        for (const file of accepted) {
          const validationError = await validateImageFile(file);
          if (validationError) {
            message.error(`${file.name}：${validationError}`);
            return;
          }
        }
        const projectId = await ensureProject();
        if (seq !== resetSeqRef.current) return;
        const uploaded: UploadedImage[] = [];
        for (const file of accepted) {
          const asset = await assetsApi.upload(file, projectId);
          uploaded.push({
            id: asset.id,
            url: assetSrc(asset) ?? '',
            name: file.name,
            projectId,
          });
        }
        // 上传期间用户点了「新建任务」：已上传的素材留在素材库，但不回填图片位
        if (seq !== resetSeqRef.current) return;
        // 同步镜像先落，避免上传完成到 setState 之间又触发一次上传
        imagesRef.current = [...imagesRef.current, ...uploaded];
        setImages((prev) => [...prev, ...uploaded]);
        message.success(`已上传 ${uploaded.length} 张${noun}`);
      } catch (e) {
        message.error('素材上传失败，请重试');
      } finally {
        uploadingRef.current = false;
        setUploading(false);
      }
    },
    [allowedLabel, ensureProject, isSupportedImageFile, max, message, noun, validateImageFile],
  );

  const removeImage = useCallback((id: string) => {
    imagesRef.current = imagesRef.current.filter((x) => x.id !== id);
    setImages((prev) => prev.filter((x) => x.id !== id));
  }, []);

  /** 调整图片顺序（顺序即构图顺序）；边界移动为 no-op */
  const moveImage = useCallback((index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= imagesRef.current.length) return;
    const next = [...imagesRef.current];
    [next[index], next[target]] = [next[target], next[index]];
    imagesRef.current = next;
    setImages(next);
  }, []);

  /**
   * 清空图片位（工具页「新建任务」回到空态）。
   *
   * 同时推进清空代次：清空前发起的上传完成后不会再把图片塞回图片位。
   * 已上传到服务端的素材仍留在素材库，可再次选用。
   */
  const clearImages = useCallback(() => {
    resetSeqRef.current += 1;
    imagesRef.current = [];
    setImages([]);
  }, []);

  /**
   * 原位替换一张图片。
   *
   * 商品主图提交前会把跨项目素材复制到当前项目；复制成功后立即更新同步镜像
   * 与 state，既能让用户看到新素材，也能保证失败重试不会重复复制同一张图。
   */
  const replaceImage = useCallback((id: string, next: UploadedImage) => {
    imagesRef.current = imagesRef.current.map((image) => (image.id === id ? next : image));
    setImages((prev) => prev.map((image) => (image.id === id ? next : image)));
  }, []);

  /**
   * 用一组已有素材整体替换图片位（结果卡「重新生成」回填原图）。
   *
   * 与 `replaceImage` 的单张原位替换不同，这里是一次全量覆盖：先推进清空代次，
   * 让替换前发起、尚未完成的上传不会在覆盖后再追加进来。
   */
  const replaceImages = useCallback(
    (next: UploadedImage[]) => {
      resetSeqRef.current += 1;
      const accepted = next.slice(0, max);
      imagesRef.current = accepted;
      setImages(accepted);
      if (accepted.length < next.length) {
        message.warning(`最多 ${max} 张${noun}，超出的 ${next.length - accepted.length} 张未带入`);
      }
    },
    [max, noun, message],
  );

  // 线上实拍支持点击 / 拖拽 / 粘贴三种上传方式（拖拽高亮态在 ToolImageDropzone 内部）
  const pasteUpload = useCallback(
    (files: File[]) => (paste ? uploadFiles(files) : undefined),
    [paste, uploadFiles],
  );
  usePasteUpload(pasteUpload);

  /**
   * 素材库点选回填。
   *
   * ⚠️ **必须返回 false 表示拒绝** (不是 undefined):
   * 素材库选择器是**多选**的, 「确定」时逐个调用本回调;
   * 只有显式返回 false 才能让选择器中止整批并保持弹窗打开。
   * 返回 undefined 会被当成"接受" —— 超额的那张会静默进入, 上限失效。
   */
  const pickFromLibrary = useCallback(
    (asset: Asset): boolean => {
      const current = imagesRef.current;
      if (current.length >= max) {
        message.warning(`最多上传 ${max} 张${noun}`);
        return false;
      }
      if (current.some((x) => x.id === asset.id)) {
        message.info('该素材已在列表中');
        return false;
      }
      const next: UploadedImage = {
        id: asset.id,
        url: assetSrc(asset) ?? toAbsoluteUrl(asset.sourceUrl) ?? '',
        name: asset.sourceUrl.split('/').pop() ?? '素材',
        projectId: asset.projectId,
      };
      imagesRef.current = [...current, next];
      setImages((prev) => (prev.some((x) => x.id === next.id) ? prev : [...prev, next]));
      return true;
    },
    [max, noun, message],
  );

  const library = useAssetLibrary(pickFromLibrary);

  /**
   * 手机端传回图片 → 进入图片位。
   *
   * 超出位数的部分**如实告知被截断**, 不静默丢弃 (FreeCreationPage 同款语义)。
   */
  const addMobileAssets = useCallback(
    (assets: MobileUploadAsset[]) => {
      const current = imagesRef.current;
      const room = max - current.length;
      if (room <= 0) {
        message.warning(`图片位已满 (${max} 张${noun}), 手机上传的图片未加入`);
        setMobileOpen(false);
        return;
      }
      const fresh = assets.filter((a) => !current.some((x) => x.id === a.id));
      const accepted = fresh.slice(0, room);
      const dropped = fresh.length - accepted.length;
      if (dropped > 0) message.warning(`图片位只剩 ${room} 个, ${dropped} 张未加入`);

      const added: UploadedImage[] = accepted.map((a) => ({
        id: a.id,
        url: toAbsoluteUrl(a.signedUrl || a.url) ?? '',
        name: a.filename,
      }));
      imagesRef.current = [...current, ...added];
      setImages((prev) => [...prev, ...added.filter((a) => !prev.some((x) => x.id === a.id))]);
      setMobileOpen(false);
      if (added.length > 0) message.success(`已从手机接收 ${added.length} 张${noun}`);
    },
    [max, noun, message],
  );

  return {
    images,
    uploading,
    uploadFiles,
    removeImage,
    moveImage,
    replaceImage,
    replaceImages,
    clearImages,
    /** 素材库弹窗状态 (openLibrary / closeLibrary / pick) */
    library,
    /** 手机上传弹窗: 状态 + 打开 + 接收回调 (弹窗由页面渲染) */
    mobile: {
      open: mobileOpen,
      openMobile: () => setMobileOpen(true),
      closeMobile: () => setMobileOpen(false),
      addAssets: addMobileAssets,
    },
  };
}
