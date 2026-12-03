import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import {
  publicSettingsApi,
  UPLOAD_LIMITS_CHANGED_EVENT,
  type PublicBrand,
  type PublicUploadLimits,
} from '../lib/api-settings';
import {
  MAX_IMAGE_BYTES,
  MAX_IMAGE_MB,
} from '../lib/constants';

const FALLBACK_LIMITS: PublicUploadLimits = {
  maxSizeMb: MAX_IMAGE_MB,
  maxBytes: MAX_IMAGE_BYTES,
  maxPixels: 0,
  allowedTypes: '',
  allowedMimes: [],
  allowedLabels: [],
};

const FALLBACK_BRAND: PublicBrand = {
  name: '货觉AI',
  logoUrl: null,
};

export interface UploadLimitsValue extends PublicUploadLimits {
  brand: PublicBrand;
  timezone: string;
  /** `maxSizeMb` 的短别名，供上传组件直接消费。 */
  maxMb: number;
  /** file input 不限制格式，大小由后端权威校验。 */
  accept: string;
  /** 兼容旧调用方的展示字段。 */
  allowedLabel: string;
  isSupportedImageFile: (file: { type: string; name?: string }) => boolean;
  /**
   * 完整前端预检：仅校验字节数。
   * 返回可直接展示的错误文案；通过时返回 null。后端仍会独立复核真实文件。
   */
  validateImageFile: (file: File) => Promise<string | null>;
  /** 重新读取公开配置。失败时保留当前快照。 */
  refresh: () => Promise<void>;
}

function normalizeSnapshot(raw: PublicUploadLimits): PublicUploadLimits {
  const maxSizeMb =
    Number.isFinite(raw.maxSizeMb) && raw.maxSizeMb > 0 ? raw.maxSizeMb : MAX_IMAGE_MB;
  const maxBytes =
    Number.isFinite(raw.maxBytes) && raw.maxBytes > 0
      ? raw.maxBytes
      : Math.min(maxSizeMb * 1024 * 1024, MAX_IMAGE_BYTES);
  return {
    maxSizeMb,
    maxBytes,
    maxPixels: 0,
    allowedTypes: '',
    allowedMimes: [],
    allowedLabels: [],
  };
}

/**
 * 设置请求未返回或失败时使用的兜底值 —— 故意保留，不做「加载中禁止上传」。
 *
 * 公开设置只是前端预检的优化：请求超时/抖动时仍让用户按内置默认值上传，
 * 后端 `assets.upload` 会按同一份运行时设置做最终闸门，超限返回明确错误。
 * 若改成加载中禁用上传，一次网络抖动就会变成整站上传不可用。
 */
const fallbackValue: UploadLimitsValue = {
  ...FALLBACK_LIMITS,
  brand: FALLBACK_BRAND,
  timezone: 'Asia/Shanghai',
  maxMb: FALLBACK_LIMITS.maxSizeMb,
  accept: '',
  allowedLabel: '',
  isSupportedImageFile: () => true,
  validateImageFile: async (file) => {
    if (file.size > MAX_IMAGE_BYTES) {
      return `单张图片不能超过 ${MAX_IMAGE_MB}MB`;
    }
    return null;
  },
  refresh: async () => {},
};

const UploadLimitsContext = createContext<UploadLimitsValue>(fallbackValue);

export function UploadLimitsProvider({ children }: { children: ReactNode }) {
  const [limits, setLimits] = useState<PublicUploadLimits>(FALLBACK_LIMITS);
  const [brand, setBrand] = useState<PublicBrand>(FALLBACK_BRAND);
  const [timezone, setTimezone] = useState('Asia/Shanghai');
  const mountedRef = useRef(true);

  const refresh = useCallback(async () => {
    try {
      const snapshot = await publicSettingsApi.read();
      if (mountedRef.current) {
        setLimits(normalizeSnapshot(snapshot.upload));
        setBrand({
          name: snapshot.brand?.name?.trim() || FALLBACK_BRAND.name,
          logoUrl: snapshot.brand?.logoUrl || null,
        });
        setTimezone(snapshot.timezone || 'Asia/Shanghai');
      }
    } catch {
      // 公开配置不是业务前置条件：网络失败时继续使用本地兜底。
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    void refresh();
    const handleRefresh = () => void refresh();
    const handleFocus = () => void refresh();
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') void refresh();
    };
    window.addEventListener(UPLOAD_LIMITS_CHANGED_EVENT, handleRefresh);
    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      mountedRef.current = false;
      window.removeEventListener(UPLOAD_LIMITS_CHANGED_EVENT, handleRefresh);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [refresh]);

  const value = useMemo<UploadLimitsValue>(() => {
    const isSupportedImageFile = () => true;
    return {
      ...limits,
      brand,
      timezone,
      maxMb: limits.maxSizeMb,
      accept: '',
      allowedLabel: '',
      isSupportedImageFile,
      validateImageFile: async (file) => {
        if (file.size > limits.maxBytes) {
          return `单张图片不能超过 ${limits.maxSizeMb}MB`;
        }
        return null;
      },
      refresh,
    };
  }, [brand, limits, refresh]);

  return <UploadLimitsContext.Provider value={value}>{children}</UploadLimitsContext.Provider>;
}

export function useUploadLimits(): UploadLimitsValue {
  return useContext(UploadLimitsContext);
}
