import { useCallback, useEffect, useRef, useState } from 'react';
import { RefreshCw, X } from 'lucide-react';
import { mobileUploadApi } from '../lib/api';
import { qrColors } from '../lib/colorPalette';
import { useProject } from '../hooks/useProject';
import type { MobileUploadAsset } from '../types/api';
import {
  useApp,
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  Spinner,
} from '../ui';
import {
  MUM_CLOSE,
  MUM_DESC,
  MUM_EXPIRY,
  MUM_MODAL,
  MUM_QR_BOX,
  MUM_QR_STATE,
  MUM_QR_STATE_ERROR,
  MUM_REFRESH,
  MUM_ROOT,
  MUM_TITLE,
  MUM_WAITING,
} from './mobileUploadModalClasses';

/**
 * 手机上传二维码弹窗
 * `mobile-upload-modal` 弹窗。
 *
 * ## 线上实拍实拍数值 (2026-10-20 取证: 线上样式表 index-glaqVozH.css)
 *
 *   backdrop   inset 0, 背景 #14122180, grid 居中, padding 20
 *   modal      宽 min(440px, 100vw-40px), 圆角 20, 白底, 阴影 0 24px 80px #1c163b3d
 *              padding 30px 30px 26px, 居中
 *   close      32x32 圆形, 底 #f4f4f7, 色 #666, 绝对定位 top/right 14px
 *   h2         20px, 色 #24212f, margin 10px 0 8px
 *   p          13px, 色 #777181, 行高 1.65, 居中
 *   small      12px, 色 #9893a3
 *   qr-box     250x250, 底 #faf9fd, 边框 #ebe8f4, 圆角 14, 居中
 *   qr-state   13px, 色 #777181, flex 居中 gap 8
 *   waiting    色 #6550c9, 13px, flex 居中 gap 7, margin-top 14
 *   refresh    底 #765ce7, 白字, 圆角 8, padding 8px 14px, margin-top 14
 *
 * ## 文案
 *
 *   标题「手机上传」/ 说明「使用手机扫描二维码…」/ 等待「手机扫码上传」
 *   状态「等待扫码完成」/ 过期「二维码已失效，请重新生成二维码」/ 「取消手机上传」
 *
 * ## 流程
 *
 *   电脑端建会话 → 渲染二维码 → 手机扫码打开落地页选图上传
 *   → 电脑端轮询会话状态 → 拿到全部素材 → 一次性回填参考图位
 */

/** 轮询间隔 (毫秒) —— 1.2s 与全站生成任务轮询一致 */
const POLL_MS = 1200;

export interface MobileUploadModalProps {
  open: boolean;
  /** 素材库当前选中的项目；为空时沿用 ensureProject() 的默认项目。 */
  projectId?: string | null;
  /**
   * 手机端收到图片后回调。
   *
   * ⚠️ 线上实拍支持一次多张, 故这里传**数组**且**顺序即构图顺序** ——
   * 电脑端按此顺序把图片放进参考图位。
   */
  onReceived: (assets: MobileUploadAsset[]) => void;
  onCancel: () => void;
}

export function MobileUploadModal({ open, projectId, onReceived, onCancel }: MobileUploadModalProps) {
  const { message } = useApp();
  const { ensureProject } = useProject();

  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState(0);
  const [loading, setLoading] = useState(false);
  const [expired, setExpired] = useState(false);
  /** 已回调过, 防止轮询里重复 onReceived */
  const deliveredRef = useRef(false);
  const timerRef = useRef<number | null>(null);
  const openedRef = useRef(false);

  const stopPolling = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  // 关闭时清掉定时器, 否则会在弹窗关闭后继续发请求
  useEffect(() => stopPolling, [stopPolling]);

  /** 轮询会话状态 */
  const poll = useCallback(
    (id: string) => {
      timerRef.current = window.setTimeout(async () => {
        try {
          const st = await mobileUploadApi.status(id);
          // 弹窗已关闭：丢弃这次在途结果，也不要把定时器重新挂上
          if (!openedRef.current) return;
          if (st.status === 'received' && (st.assets?.length ?? 0) > 0) {
            if (!deliveredRef.current) {
              deliveredRef.current = true;
              stopPolling();
              onReceived(st.assets);
            }
            return;
          }
          if (st.status === 'expired') {
            setExpired(true);
            stopPolling();
            return;
          }
          poll(id);
        } catch {
          if (!openedRef.current) return;
          // 轮询失败不弹窗刷屏 (每 1.2s 一次) —— 下一轮继续试
          poll(id);
        }
      }, POLL_MS);
    },
    [onReceived, stopPolling],
  );

  /** 建会话 + 生成二维码 */
  const start = useCallback(async () => {
    setLoading(true);
    setExpired(false);
    deliveredRef.current = false;
    try {
      const targetProjectId = projectId?.trim() || (await ensureProject());
      const s = await mobileUploadApi.create(targetProjectId);
      // 用户在请求途中关闭了弹窗：作废会话，不再写状态
      if (!openedRef.current) {
        void mobileUploadApi.cancel(s.sessionId).catch(() => undefined);
        return;
      }
      setSessionId(s.sessionId);
      setExpiresAt(s.expiresAt);

      // 二维码内容 = 手机端页面地址 (带 sessionId 与 token)
      const url = buildMobilePageUrl(s.sessionId, s.token);
      const { default: QRCode } = await import('qrcode');
      const dataUrl = await QRCode.toDataURL(url, {
        width: 240,
        margin: 1,
        errorCorrectionLevel: 'M',
        color: qrColors(),
      });
      if (!openedRef.current) {
        void mobileUploadApi.cancel(s.sessionId).catch(() => undefined);
        return;
      }
      setQrDataUrl(dataUrl);
      poll(s.sessionId);
    } catch (e) {
      if (openedRef.current) message.error('二维码加载失败，请稍后重试');
    } finally {
      if (openedRef.current) setLoading(false);
    }
  }, [ensureProject, message, poll, projectId]);

  // 打开时建会话; 关闭时重置
  useEffect(() => {
    if (open && !openedRef.current) {
      openedRef.current = true;
      void start();
    }
    if (!open) {
      openedRef.current = false;
      deliveredRef.current = false;
      stopPolling();
      setSessionId(null);
      setQrDataUrl(null);
      setExpired(false);
    }
  }, [open, start, stopPolling]);

  const close = () => {
    stopPolling();
    // 通知后端清理会话 (失败不打扰用户 —— 会话本就有 TTL 兜底)
    if (sessionId) {
      void mobileUploadApi.cancel(sessionId).catch(() => undefined);
    }
    onCancel();
  };

  const remainSec = expiresAt ? Math.max(0, Math.floor((expiresAt - Date.now()) / 1000)) : 0;

  return (
    <Dialog open={open} onOpenChange={(next) => !next && close()}>
      {/* 宽度写成 min() 而不是 440: 窄屏下容器要按 `100vw - 40px` 收窄。 */}
      <DialogContent
        className={MUM_MODAL}
        data-testid="mobile-upload-modal"
        showCloseButton={false}
      >
        <DialogTitle className="sr-only">手机上传</DialogTitle>
        <DialogDescription className="sr-only">
          使用手机扫描二维码，选择或拍摄图片上传到电脑
        </DialogDescription>
        <div className={MUM_ROOT} data-testid="mobile-upload-body">
          <Button variant="ghost" className={MUM_CLOSE} aria-label="取消手机上传" onClick={close}>
            <X size={16} />
          </Button>

          <h2 className={MUM_TITLE}>手机上传</h2>
          <p className={MUM_DESC}>使用手机扫描二维码，选择或拍摄图片上传到电脑</p>

          {loading && !qrDataUrl ? (
            <div className={MUM_QR_BOX}>
              <div className={MUM_QR_STATE}>
                <Spinner className="size-4" />
                <span>正在生成二维码…</span>
              </div>
            </div>
          ) : expired ? (
            <>
              <div className={MUM_QR_BOX}>
                <div className={`${MUM_QR_STATE} ${MUM_QR_STATE_ERROR}`}>二维码已失效，请重新生成二维码</div>
              </div>
              <Button variant="ghost" className={MUM_REFRESH} onClick={() => void start()}>
                <RefreshCw size={13} className="size-[13px]" />
                刷新二维码
              </Button>
            </>
          ) : (
            <>
              <div className={MUM_QR_BOX}>
                {qrDataUrl && <img src={qrDataUrl} alt="手机上传二维码" />}
              </div>
              <div className={MUM_WAITING}>
                <Spinner className="size-4" />
                <span>手机扫码上传 · 等待扫码完成</span>
              </div>
              {remainSec > 0 && <small className={MUM_EXPIRY}>{remainSec} 秒后失效</small>}
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

/**
 * 手机端页面地址。
 *
 * ⚠️ **用当前页面的 origin 而不是写死 localhost**:
 * 手机扫码后要能真的打开这个地址 —— 本地开发时前端跑在 5100,
 * 写死端口在反向代理/换端口的部署下就会指错地方。
 * 取 `window.location.origin` 保证与用户当前访问的站点一致。
 */
function buildMobilePageUrl(sessionId: string, token: string): string {
  const origin = window.location.origin;
  return `${origin}/mobile-upload?session=${encodeURIComponent(sessionId)}&token=${encodeURIComponent(token)}`;
}
