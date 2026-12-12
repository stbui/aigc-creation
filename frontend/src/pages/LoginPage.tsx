import '../styles/auth.css';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { AuthCard } from '../components/AuthCard';
import { useAuth } from '../context/AuthContext';
import { useUploadLimits } from '../context/UploadLimitsContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { safeInternalPath } from '../lib/safePath';

/**
 * 登录独立页 —— 登录卡的**兜底宿主**。
 *
 * 2026-10-19「路由对外开放 + 登录挂在顶栏按钮」后, 登录的主路径是顶栏按钮唤起
 * 弹窗 (见 `AuthContext.openLogin`); 本路由保留的原因:
 *   - 深链接 / 分享 / 书签
 *   - 兜底: 某些场景 (如移动端) 弹窗不可用时仍能进入
 *
 * 表单本体只有 `AuthCard` 一份实现。本页只做左右分栏宿主:
 * 左栏是整幅品牌面 —— 标识、由主标记「觉眼」放大而来的线条图形、版权信息,
 * 不含口号、卖点与活动; 右栏是表单面板。不渲染顶部导航, 认证页不承担导流。
 */
export function LoginPage() {
  const { brand } = useUploadLimits();
  useDocumentMeta(`登录 · ${brand.name}`, `登录或注册${brand.name}账号。`);
  const navigate = useNavigate();
  const { token } = useAuth();
  const [params] = useSearchParams();

  /**
   * 登录后回到哪儿。
   *
   * `redirect` 来自查询串（如扫码确认页 `/qr-login?ticket=...`）。只接受站内
   * **绝对路径**：`//evil.com` 会被浏览器当成协议相对 URL 跳走，是开放重定向的
   * 经典写法，必须挡掉。非法值一律回落工作台。
   */
  const target = safeInternalPath(params.get('redirect'), '/workbench');

  // 已登录用户点到旧登录链接时直接回到目标页，避免误以为登录态丢失。
  if (token) return <Navigate to={target} replace />;

  return (
    <div className="login-page login-page--split">
      <main className="login-page-frame">
        {/*
          左栏是一层安静的底, 不承担识别: 不放 logo、不写品牌名、不放口号、不放图案。
          只有深墨底、一层柔光与极淡的画布网格 —— 它退到背景, 把视线交给右栏。
        */}
        <aside className="login-page-intro" aria-hidden="true">
          <p className="login-page-intro-foot">© {new Date().getFullYear()}</p>
        </aside>

        <AuthCard
          showPageHeading
          onSuccess={() => {
            // 独立页不在 AuthContext 的弹窗体系内, token 已由 AuthCard 写入,
            // 这里只负责导航 (AuthCard 在成功后回调)。
            navigate(target, { replace: true });
          }}
        />
      </main>
    </div>
  );
}
