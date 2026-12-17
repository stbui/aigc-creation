import { lazy, Suspense, type ComponentType } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { AdminProvider } from './context/AdminContext';
import { CreditsProvider } from './context/CreditsContext';
import { UploadLimitsProvider } from './context/UploadLimitsContext';
import { AppLayout, GuestPromoDialog, RouteExperience } from './layout';
import { LoginModalHost } from './components/LoginModal';
import { ForcePasswordChangeModal } from './components/ForcePasswordChangeModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ExceptionPage, NotFoundPage } from './components/ExceptionPage';
import { EXC_BTN_PRIMARY } from './components/exceptionPageClasses';
import { useCapabilities } from './hooks/useCapabilities';
import { StateLoading } from './components/StateViews';
import { IS_PROD } from './lib/constants';
import { registerRoutePreload } from './lib/routePreload';
import { DesignPage, preloadDesign } from './pages/design';
import {
  RF_CARD,
  RF_GRID,
  RF_LINE,
  RF_LINE_EYEBROW,
  RF_LINE_SUBTITLE,
  RF_LINE_TITLE,
  RF_PROGRESS,
  RF_PROGRESS_BAR,
  RF_ROOT,
  RF_SKELETON,
  RF_TIP,
} from './components/routeFallbackClasses';

/**
 * 2026-10-19「路由对外开放」: 移除 RequireAuth 包裹 —— 未登录用户可直接浏览
 * 工作台/工具页/素材库等壳内页面, 需要身份的动作一律唤起登录弹窗
 * (`useAuth().openLogin()`), 与线上实拍的「顶栏按钮 → 遮罩弹窗」同构。
 * `/login` 独立页保留为深链接兜底。
 */

/**
 * 路由级代码分割: 页面组件按需加载, 首屏只打入外壳 + 当前页。
 * 每个页面模块都是具名导出, 用 lazyNamed 适配 React.lazy 需要的 default 形态。
 */
function lazyNamed<T extends Record<string, ComponentType<any>>>(
  loader: () => Promise<T>,
  name: keyof T & string,
) {
  return lazy(() => loader().then((m) => ({ default: m[name] })));
}

function lazyRoute<T extends Record<string, ComponentType<any>>>(
  paths: string | string[],
  loader: () => Promise<T>,
  name: keyof T & string,
) {
  for (const path of Array.isArray(paths) ? paths : [paths]) {
    registerRoutePreload(path, loader);
  }
  return lazyNamed(loader, name);
}

const LoginPage = lazyRoute('/login', () => import('./pages/LoginPage'), 'LoginPage');
// 通用 OAuth 回调完成页：provider 授权后回跳，用短时 ticket 换正式会话
const OAuthCallbackPage = lazyRoute(
  '/auth/oauth/callback',
  () => import('./pages/OAuthCallbackPage'),
  'OAuthCallbackPage',
);
// 扫码登录确认页 (B8): 手机相机扫开二维码即进入, 裸外壳
const QrLoginPage = lazyRoute('/qr-login', () => import('./pages/qr-login'), 'QrLoginPage');
// 找回/重置密码 (B2): 独立页, 与登录页同为裸卡布局
const ForgotPasswordPage = lazyRoute(
  '/forgot-password',
  () => import('./pages/ForgotPasswordPage'),
  'ForgotPasswordPage',
);
const ResetPasswordPage = lazyRoute(
  '/reset-password',
  () => import('./pages/ResetPasswordPage'),
  'ResetPasswordPage',
);
const LandingPage = lazyRoute('/', () => import('./pages/landing'), 'LandingPage');
registerRoutePreload('/design', preloadDesign);
const SitemapPage = lazyRoute('/sitemap.html', () => import('./pages/sitemap'), 'SitemapPage');
const WorkbenchPage = lazyRoute(['/workbench', '/projects'], () => import('./pages/workbench'), 'WorkbenchPage');
const ProductKitPage = lazyRoute('/product-kit', () => import('./pages/product-kit'), 'ProductKitPage');
const ShoppableCarouselPage = lazyRoute(
  '/shoppable-carousel',
  () => import('./pages/shoppable-carousel'),
  'ShoppableCarouselPage',
);
const TemplatePage = lazyRoute('/template', () => import('./pages/template'), 'TemplatePage');
const ProductDetailPage = lazyRoute('/product-detail', () => import('./pages/product-detail'), 'ProductDetailPage');
const ViralClonePage = lazyRoute('/viral-clone', () => import('./pages/viral-clone'), 'ViralClonePage');
const CreativeImagePage = lazyRoute(
  '/free-creation',
  () => import('./pages/creative-image'),
  'CreativeImagePage',
);
const MobileUploadPage = lazyRoute('/mobile-upload', () => import('./pages/mobile-upload'), 'MobileUploadPage');
const MultiFusionPage = lazyRoute('/multi-image-fusion', () => import('./pages/multi-image-fusion'), 'MultiFusionPage');
const ProductSkuPage = lazyRoute('/product-sku', () => import('./pages/product-sku'), 'ProductSkuPage');
const OutfitFlatLayPage = lazyRoute('/outfit-flat-lay', () => import('./pages/outfit-flat-lay'), 'OutfitFlatLayPage');
const EndorsementImagePage = lazyRoute('/endorsement-image', () => import('./pages/endorsement-image'), 'EndorsementImagePage');
/* 003-009 七个创作表单页。 */
const ModelShootPage = lazyRoute('/model-shoot', () => import('./pages/model-shoot'), 'ModelShootPage');
const AiOutfitPage = lazyRoute('/ai-outfit', () => import('./pages/ai-outfit'), 'AiOutfitPage');
const ModelImagePage = lazyRoute('/model-image', () => import('./pages/model-image'), 'ModelImagePage');
const OutfitFusionPage = lazyRoute('/outfit-fusion', () => import('./pages/outfit-fusion'), 'OutfitFusionPage');
const AiTryOnPage = lazyRoute('/ai-try-on', () => import('./pages/ai-try-on'), 'AiTryOnPage');
const HandheldProductPage = lazyRoute(
  '/handheld-product',
  () => import('./pages/handheld-product'),
  'HandheldProductPage',
);
const FlatLayTryOnPage = lazyRoute(
  '/flat-lay-tryon',
  () => import('./pages/flat-lay-tryon'),
  'FlatLayTryOnPage',
);
const LocalRedrawPage = lazyRoute('/local-redraw', () => import('./pages/local-redraw'), 'LocalRedrawPage');
const BackgroundRemovePage = lazyRoute('/background-remove', () => import('./pages/background-remove'), 'BackgroundRemovePage');
const WatermarkRemovePage = lazyRoute('/watermark-remove', () => import('./pages/watermark-remove'), 'WatermarkRemovePage');
const ProductRetouchPage = lazyRoute('/product-retouch', () => import('./pages/product-retouch'), 'ProductRetouchPage');
const ImageTranslatePage = lazyRoute('/image-translate', () => import('./pages/image-translate'), 'ImageTranslatePage');
const ImageExpandPage = lazyRoute('/image-expand', () => import('./pages/image-expand'), 'ImageExpandPage');
const ProductRecolorPage = lazyRoute('/product-recolor', () => import('./pages/product-recolor'), 'ProductRecolorPage');
const VirtualTryonPage = lazyRoute('/virtual-tryon', () => import('./pages/virtual-tryon'), 'VirtualTryonPage');
const RotateAnglePage = lazyRoute('/rotate-angle', () => import('./pages/rotate-angle'), 'RotateAnglePage');
const ImageToVideoPage = lazyRoute(
  '/tools/image_to_video',
  () => import('./pages/image-to-video'),
  'ImageToVideoPage',
);
/* 视频创作工作台：复刻参考站「中间工作台 + 右侧模板库」的两栏页面。 */
const VideoStudioPage = lazyRoute(
  '/video-studio',
  () => import('./pages/video-studio'),
  'VideoStudioPage',
);
const ToolPage = lazyRoute('/tools/*', () => import('./pages/tool'), 'ToolPage');
const SourceToolPage = lazyRoute(
  '/source-tools/:slug',
  () => import('./pages/source-tools'),
  'SourceToolPage',
);
const WorksPage = lazyRoute(['/works', '/my-works'], () => import('./pages/works'), 'WorksPage');
const LibraryPage = lazyRoute(['/library', '/asset-library'], () => import('./pages/library'), 'LibraryPage');
const StatsPage = lazyRoute('/stats', () => import('./pages/stats'), 'StatsPage');
const InvitationsPage = lazyRoute('/invitations', () => import('./pages/invitations'), 'InvitationsPage');
const PackagesPage = lazyRoute('/packages', () => import('./pages/packages'), 'PackagesPage');
const CheckoutPage = lazyRoute('/checkout/*', () => import('./pages/checkout'), 'CheckoutPage');
const CreditsPage = lazyRoute('/credits', () => import('./pages/credits'), 'CreditsPage');
const OrdersPage = lazyRoute('/orders', () => import('./pages/orders'), 'OrdersPage');
const AccountPage = lazyRoute('/account', () => import('./pages/account'), 'AccountPage');
const TicketsPage = lazyRoute('/tickets', () => import('./pages/tickets'), 'TicketsPage');
const HelpCenterPage = lazyRoute('/help-center', () => import('./pages/help-center'), 'HelpCenterPage');

// 后台管理端: 独立外壳与鉴权, 不走 C 端 Shell (侧栏/顶导/促销条均为 C 端语义)
const AdminLayout = lazyRoute(
  ['/admin', '/admin/*'],
  () => import('./pages/admin/DashboardPage'),
  'AdminLayout',
);

/** 懒加载页面的统一兜底：保留页面节奏的骨架，而不是一整块空白转圈。 */
function RouteFallback() {
  return (
    <div className={RF_ROOT} role="status" aria-live="polite">
      <span className={RF_PROGRESS} aria-hidden>
        <span className={RF_PROGRESS_BAR} />
      </span>
      <div className={RF_SKELETON} aria-hidden>
        <span className={`${RF_LINE} ${RF_LINE_EYEBROW}`} />
        <span className={`${RF_LINE} ${RF_LINE_TITLE}`} />
        <span className={`${RF_LINE} ${RF_LINE_SUBTITLE}`} />
        <div className={RF_GRID}>
          {Array.from({ length: 3 }, (_, index) => (
            <span key={index} className={RF_CARD} />
          ))}
        </div>
      </div>
      <p className={RF_TIP}>正在加载页面…</p>
    </div>
  );
}

function Shell() {
  const { data, loading, error } = useCapabilities();
  const location = useLocation();
  // 营销首页 / 站点索引走独立全宽外壳 (无侧栏), 与线上实拍一致
  const isBare =
    location.pathname === '/' ||
    location.pathname === '/design' ||
    location.pathname.startsWith('/sitemap.html');

  if (isBare) {
    return (
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/design" element={<DesignPage />} />
          <Route path="/sitemap.html" element={<SitemapPage />} />
          {/* 前缀匹配会把 /sitemap.html/x 也送进裸外壳；
              没有 catch-all 时 <Routes> 返回 null，整页空白且无返回入口 */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    );
  }

  /*
   * 能力清单只驱动导航与创作工具。账户/积分/订单/工单/套餐/结算这些页面
   * 不依赖它 —— 清单接口挂了不能让它们一起白屏 (曾整壳拦截)。
   */
  const capabilityIndependent =
    /^\/(account|credits|orders|tickets|help-center|packages|checkout|works|my-works|library|asset-library|stats|source-tools)(\/|$)/.test(
      location.pathname,
    );

  // 加载中 data/error 都还是 null，不能把「尚未返回」当成「加载失败」。
  // 账户/交易页会先渲染骨架并继续等清单返回，这里只在请求真正结束后告警。
  if (!loading && (error || !data) && capabilityIndependent) {
    console.warn('[shell] 功能列表加载失败，账户/交易页以无导航降级模式渲染', error);
  }

  const groups = data?.groups ?? [];
  const items = data?.items ?? [];

  /*
   * 能力清单只影响内容区与导航数据，不能把整个外壳一起替换掉。
   * 此前 loading/error 分支直接 return 全屏页，慢网或接口失败时用户看到的
   * 是「全站只有转圈/报错」，顶栏和侧栏都不存在，也无法去账户/订单等独立页面。
   */
  const capabilityPending = loading && !capabilityIndependent;
  const capabilityFailed = !loading && (error || !data) && !capabilityIndependent;

  const content = capabilityPending ? (
    <div className="app-content-state">
      <StateLoading tip="加载功能列表…" />
    </div>
  ) : capabilityFailed ? (
    <ExceptionPage
      kind="warning"
      title="工具暂时不可用"
      desc="功能列表加载失败，创作工具暂时无法使用。你可以先去账户、积分或订单页面，稍后再回来重试。"
      detail={IS_PROD ? undefined : error ?? undefined}
      footnote={`默认后端地址 http://localhost:4100，如已改端口请检查 .env 的 VITE_API_BASE 配置。`}
      action={
        <button type="button" className={EXC_BTN_PRIMARY} onClick={() => window.location.reload()}>
          重新加载
        </button>
      }
    />
  ) : (
    <ErrorBoundary resetKeys={[location.pathname]}>
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route
            path="/workbench"
            element={<WorkbenchPage items={items} groups={groups} />}
          />
          {/* /design 的工作台返回链接沿用原地址，直接显示本站工作台。 */}
          <Route path="/projects" element={<WorkbenchPage items={items} groups={groups} />} />
            <Route
              path="/product-kit"
              element={
                  <ProductKitPage />
              }
            />
            <Route
              path="/shoppable-carousel"
              element={
                  <ShoppableCarouselPage />
              }
            />
            <Route
              path="/template"
              element={
                  <TemplatePage />
              }
            />
            <Route
              path="/product-detail"
              element={
                  <ProductDetailPage />
              }
            />
            <Route
              path="/viral-clone"
              element={
                  <ViralClonePage />
              }
            />
            <Route
              path="/free-creation"
              element={
                  <CreativeImagePage />
              }
            />
            <Route
              path="/multi-image-fusion"
              element={
                  <MultiFusionPage />
              }
            />
            <Route
              path="/product-sku"
              element={
                  <ProductSkuPage />
              }
            />
            <Route
              path="/outfit-flat-lay"
              element={
                <OutfitFlatLayPage />
              }
            />
            <Route path="/model-shoot" element={<ModelShootPage />} />
            <Route path="/ai-outfit" element={<AiOutfitPage />} />
            <Route path="/model-image" element={<ModelImagePage />} />
            <Route path="/outfit-fusion" element={<OutfitFusionPage />} />
            <Route path="/ai-try-on" element={<AiTryOnPage />} />
            <Route path="/handheld-product" element={<HandheldProductPage />} />
            <Route path="/flat-lay-tryon" element={<FlatLayTryOnPage />} />
            <Route
              path="/endorsement-image"
              element={<EndorsementImagePage />}
            />
            <Route
              path="/local-redraw"
              element={
                  <LocalRedrawPage />
              }
            />
            <Route
              path="/background-remove"
              element={
                  <BackgroundRemovePage />
              }
            />
            <Route
              path="/watermark-remove"
              element={
                  <WatermarkRemovePage />
              }
            />
            <Route
              path="/product-retouch"
              element={
                  <ProductRetouchPage />
              }
            />
            <Route
              path="/image-translate"
              element={
                  <ImageTranslatePage />
              }
            />
            <Route
              path="/image-expand"
              element={
                  <ImageExpandPage />
              }
            />
            <Route
              path="/product-recolor"
              element={
                  <ProductRecolorPage />
              }
            />
            <Route
              path="/virtual-tryon"
              element={
                  <VirtualTryonPage />
              }
            />
            <Route
              path="/rotate-angle"
              element={
                  <RotateAnglePage />
              }
            />
            <Route
              path="/tools/image_to_video"
              element={
                  <ImageToVideoPage />
              }
            />
            <Route
              path="/video-studio"
              element={
                  <VideoStudioPage />
              }
            />
            <Route
              path="/source-tools/:slug"
              element={<SourceToolPage />}
            />
            <Route
              path="/tools/:capability"
              element={
                  <ToolPage />
              }
            />
            <Route
              path="/works"
              element={
                  <WorksPage />
              }
            />
            <Route
              path="/library"
              element={
                  <LibraryPage />
              }
            />
            {/* 线上实拍路径为 /asset-library; /library 保留为等价别名, 两边都可直达 */}
            <Route
              path="/asset-library"
              element={
                  <LibraryPage />
              }
            />
            <Route
              path="/stats"
              element={
                  <StatsPage />
              }
            />
            <Route
              path="/invitations"
              element={
                  <InvitationsPage />
              }
            />
            {/* 积分商城: 线上实拍 /packages 挂在 workspace 外壳内, 需登录 */}
            <Route
              path="/packages"
              element={
                  <PackagesPage />
              }
            />
            {/* 交易链路: 结算 → 沙箱支付 → 积分明细 / 我的订单 */}
            <Route
              path="/checkout/:sku"
              element={
                  <CheckoutPage />
              }
            />
            <Route
              path="/credits"
              element={
                  <CreditsPage />
              }
            />
            <Route
              path="/orders"
              element={
                  <OrdersPage />
              }
            />
            {/* 账户自助: 资料 / 改密 / 数据导出 / 注销 (B4) */}
            <Route
              path="/account"
              element={
                  <AccountPage />
              }
            />
            {/* 我的工单 (B7): 站内消息里的 ticket_reply 通知直接链到这里 */}
            <Route
              path="/tickets"
              element={
                  <TicketsPage />
              }
            />
            <Route
              path="/help-center"
              element={
                  <HelpCenterPage />
              }
            />
            {/* 线上实拍路径为 /my-works; /works 保留为等价别名, 两边都可直达 */}
            <Route
              path="/my-works"
              element={
                  <WorksPage />
              }
            />
            {/* 2026-10-20: 此前是 <Navigate to="/workbench" replace />, 未知 URL 被静默
                弹回工作台 —— 用户输错路径时分不清是「页面不存在」还是「页面坏了」。
                这与 layout.tsx 里「不用 Navigate 静默弹回」的决策原则相悖, 现改为显式 404。
                已核对 tests/ 与 e2e/: 无任何用例依赖 catch-all 跳工作台。 */}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </ErrorBoundary>
    );

  return (
    <AppLayout groups={groups} items={items}>
      {content}
    </AppLayout>
  );
}

function RouteGuestPromo() {
  // 设计工作室使用自己的通栏，不叠加首访弹窗或写入「已展示」标记。
  const { pathname } = useLocation();
  return pathname === '/design' ? null : <GuestPromoDialog />;
}

export default function App() {
  return (
    <AuthProvider>
      {/* CreditsProvider 依赖 useAuth 的 token, 故必须包在 AuthProvider 内 */}
      <CreditsProvider>
        <UploadLimitsProvider>
      <BrowserRouter>
        {/* 登录弹窗宿主必须在 Router 之内: 卡片里的 useNavigate 依赖路由上下文。
            放在 AuthProvider 里 (Router 之外) 会让弹窗渲染即抛错、点登录毫无反应。 */}
        <LoginModalHost />
        {/* 游客首访福利弹层：与登录弹窗一样挂在 Router 之内，停留 6 秒后出现 */}
        <RouteGuestPromo />
        {/* 后台重置密码后的强制改密：不可关闭，改密成功即登出重登 */}
        <ForcePasswordChangeModal />
        <RouteExperience />
        {/* AdminProvider 包在 BrowserRouter 内: useAdmin 依赖 useAuth 的 token,
            路由切到 /admin 时才加载身份, 不影响 C 端首屏 */}
        <AdminProvider>
          <ErrorBoundary>
            <Suspense fallback={<RouteFallback />}>
              <Routes>
                <Route path="/login" element={<LoginPage />} />
                {/* OAuth provider 回调后的落地页（不经过 AppLayout） */}
                <Route path="/auth/oauth/callback" element={<OAuthCallbackPage />} />
                {/* 扫码登录的手机侧确认页 (B8): 二维码内容指向这里 */}
                <Route path="/qr-login" element={<QrLoginPage />} />
                {/* 找回 / 重置密码: 邮件链接直达, 不经过 AppLayout */}
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />
                {/* 手机端上传页: 扫码后打开的独立落地页。
                    ⚠️ 走**裸外壳**而非 AppLayout —— 手机屏幕窄, 且用户此刻
                    的任务只有"选一张图传回去"; 更重要的是它不该依赖能力清单
                    (useCapabilities), 否则后端未起时连传图都传不了。 */}
                <Route path="/mobile-upload" element={<MobileUploadPage />} />
                {/* ⚠ /admin/* 必须注册在下面那条 catch-all 之前,
                    否则会被 `path="*"` 吞进 C 端 Shell */}
                <Route path="/admin/*" element={<AdminLayout />} />
                <Route path="*" element={<Shell />} />
              </Routes>
            </Suspense>
          </ErrorBoundary>
        </AdminProvider>
      </BrowserRouter>
        </UploadLimitsProvider>
          </CreditsProvider>
</AuthProvider>
  );
}
