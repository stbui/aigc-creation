import '../styles/auth.css';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Form, useApp, useForm, useWatch } from '../ui';
import { Link, useNavigate } from 'react-router-dom';
import { X } from 'lucide-react';
import { authApi, type OAuthProviderInfo } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useUploadLimits } from '../context/UploadLimitsContext';
import { QrLoginPanel } from './QrLoginPanel';
import { EmailCodeField, SmsCodeField } from './AuthCodeFields';
import { AuthFormFields } from './AuthFormFields';
import { AuthOauthBlock } from './AuthOauthBlock';
import { AuthShowcase } from './AuthShowcase';
import type { SmsPurpose } from '../types/api';
import type { AuthForm } from './authFormTypes';

/**
 * 登录卡本体 —— 1:1 复刻线上实拍 线上实拍 的登录弹窗 `auth-card-split`
 * (2026-10-19 实拍 1280×900, 全部字面值见 `docs/design/web/login-design.md` §2)。
 *
 * 2026-10-19 拆成组件: 「路由对外开放 + 登录挂在顶栏按钮」后, 同一张卡有两个宿主 ——
 *   - `LoginModal`: 顶栏「登录/注册」唤起 (主路径, 与线上实拍同构)
 *   - `/login` 独立页: 深链接 / 分享 / 兜底跳转 (保留, 不删路由)
 *
 * 诚实差异 (本地无对应能力, 已如实标注, 不做假实现):
 *   - 扫码登录: 无微信扫码通道 → tab 置灰 + 悬浮说明
 *   - 左栏礼盒插画与底图: 线上实拍用位图, 本地不引第三方图片资源,
 *     改用内联 SVG + CSS 渐变 (同 ToolEmptyIllustration 纪律)
 *   - 第三方登录钮 (线上实拍 .auth-google-button): 无第三方通道 → 该位置留空
 *   - 注册: 线上实拍无独立注册入口 (走短信/扫码), 本项目账号体系需要注册 → 保留文字链接
 *
 * 2026-10-21 (B2) 变更:
 *   - 「短信登录」tab 启用 —— 后端已接短信通道 (console/http 适配器)
 *   - 登录态增加「忘记密码」
 *   - 注册增加可选手机号 + 短信验证码, 以及协议勾选
 */

/**
 * tab 顺序与线上实拍一致 (扫码 / 短信 / 账号)。
 *
 * 2026-10-21 (B8): 扫码 tab 启用 —— 走自有二维码通道 (`/auth/qr/*`),
 * 不依赖微信开放平台: 桌面建码 → 手机 (已登录) 扫码确认 → 桌面轮询换 JWT。
 */
const TABS = [
  { key: 'qr', label: '扫码登录', enabled: true, reason: '' },
  { key: 'sms', label: '短信登录', enabled: true, reason: '' },
  { key: 'account', label: '账号登录', enabled: true, reason: '' },
] as const;

type Mode = 'login' | 'register' | 'sms' | 'qr';

/** 验证码倒计时秒数。与后端 1 分钟/条的限流口径一致 (B5) */
const SMS_COUNTDOWN = 60;

export interface AuthCardProps {
  /** 登录成功回调 (弹窗宿主据此关闭并让页面刷新数据) */
  onSuccess: () => void;
  /** 关闭/取消回调 */
  onCancel?: () => void;
  /** 弹框使用纯 CSS 品牌展示，不渲染装饰插画 */
  showShowcaseArt?: boolean;
  /** 跳转到找回密码前关闭弹框；独立登录页不应触发返回上一页 */
  closeOnNavigate?: boolean;
  /** 独立登录页展示额外的表单标题，弹框保持紧凑布局 */
  showPageHeading?: boolean;
}

export function AuthCard({
  onSuccess,
  onCancel,
  showShowcaseArt = true,
  closeOnNavigate = false,
  showPageHeading = false,
}: AuthCardProps) {
  const { message } = useApp();
  const { login } = useAuth();
  const { brand } = useUploadLimits();
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>('login');
  const [submitting, setSubmitting] = useState(false);
  const form = useForm<AuthForm>({
    defaultValues: {
      email: '',
      password: '',
      emailCode: '',
      name: '',
      phone: '',
      smsCode: '',
      agreed: false,
    },
  });
  const emailRef = useRef<HTMLInputElement>(null);

  // 短信与邮箱验证码各自使用独立状态，避免两个倒计时/loading 互相串台
  const [sendingSms, setSendingSms] = useState(false);
  const [smsCountdown, setSmsCountdown] = useState(0);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailCountdown, setEmailCountdown] = useState(0);
  const [oauthProviders, setOauthProviders] = useState<OAuthProviderInfo[]>([]);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  // 注册模式下手机号是选填的；只有填了才显示验证码输入框
  const phoneValue = useWatch({ control: form.control, name: 'phone' });
  const emailValue = useWatch({ control: form.control, name: 'email' });
  const needPhoneCode = mode === 'register' && Boolean(phoneValue);

  useEffect(() => {
    let alive = true;
    authApi
      .oauthProviders()
      .then((providers) => {
        if (alive) setOauthProviders(providers);
      })
      .catch(() => {
        if (alive) setOauthProviders([]);
      });
    return () => {
      alive = false;
    };
  }, []);

  // 弹窗打开时把焦点落到账号输入框 (否则落在激活的页签上),
  // 用户可直接敲键盘; 关闭时归还焦点由 Modal 处理。
  useEffect(() => {
    const t = window.setTimeout(() => emailRef.current?.focus(), 60);
    return () => window.clearTimeout(t);
  }, []);

  // 两个验证码倒计时互相独立，归零即停
  useEffect(() => {
    if (smsCountdown <= 0) return;
    const t = window.setTimeout(() => setSmsCountdown((n) => n - 1), 1000);
    return () => window.clearTimeout(t);
  }, [smsCountdown]);

  useEffect(() => {
    if (emailCountdown <= 0) return;
    const t = window.setTimeout(() => setEmailCountdown((n) => n - 1), 1000);
    return () => window.clearTimeout(t);
  }, [emailCountdown]);

  /**
   * 发送短信验证码。
   *
   * `delivered=false` 表示验证码请求已受理，但当前无法确认是否已送达。
   * 前台只展示用户可执行的下一步，不暴露内部通道或日志位置。
   */
  const handleSendSms = useCallback(
    async (purpose: SmsPurpose) => {
      const valid = await form.trigger('phone');
      if (!valid) return;
      const phone = String(form.getValues('phone') ?? '');
      setSendingSms(true);
      try {
        const res = await authApi.sendSms(phone, purpose);
        if (res.delivered) {
          message.success('验证码已发送，请查收短信');
        } else {
          message.info('验证码请求已提交，请稍候查收短信');
        }
        setSmsCountdown(SMS_COUNTDOWN);
      } catch (e) {
        message.error('验证码请求失败，请稍后重试');
      } finally {
        setSendingSms(false);
      }
    },
    [form, message],
  );

  /**
   * 发送注册邮箱验证码。后端对已注册邮箱也恒定返回 `sent=true`，
   * 因此不能文案承诺「已发送」；`delivered=false` 只说明请求已提交。
   */
  const handleSendEmail = useCallback(async () => {
    const email = String(form.getValues('email') ?? '').trim();
    if (!email) {
      message.error('请先填写邮箱');
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      message.error('邮箱格式不正确');
      return;
    }
    setSendingEmail(true);
    try {
      const res = await authApi.sendEmail(email);
      if (res.delivered) {
        message.success('验证码已发送，请查收邮件');
      } else {
        message.info('验证码请求已提交，请稍候查收邮件');
      }
      setEmailCountdown(SMS_COUNTDOWN);
    } catch (e) {
      message.error('验证码请求失败，请稍后重试');
    } finally {
      setSendingEmail(false);
    }
  }, [form, message]);

  const onFinish = async (values: AuthForm): Promise<void> => {
    setSubmitting(true);
    try {
      if (mode === 'sms') {
        const res = await authApi.smsLogin({ phone: values.phone!, code: values.smsCode! });
        // 短信登录没有邮箱输入，用户身份以服务端返回为准
        login(
          res.accessToken,
          res.user?.email ?? values.phone!,
          res.user?.role,
          res.user?.mustChangePassword,
        );
        message.success('登录成功');
        onSuccess();
        return;
      }

      if (mode === 'login') {
        const res = await authApi.login({ email: values.email, password: values.password });
        login(
          res.accessToken,
          values.email,
          res.user?.role,
          res.user?.mustChangePassword,
        );
        message.success('登录成功');
        onSuccess();
        return;
      }

      // 注册：手机号选填，填了就必须带验证码（后端强校验归属）
      const res = await authApi.register({
        email: values.email,
        password: values.password,
        name: values.name,
        emailCode: values.emailCode!,
        ...(values.phone ? { phone: values.phone, smsCode: values.smsCode } : {}),
      });
      login(res.accessToken, values.email, res.user?.role);
      message.success('注册成功，已自动登录');
      onSuccess();
    } catch (e) {
      message.error('操作失败，请检查填写内容后重试');
    } finally {
      setSubmitting(false);
    }
  };

  const switchMode = (next: Mode) => {
    setMode(next);
    setSmsCountdown(0);
    setEmailCountdown(0);
    form.reset({
      email: '',
      password: '',
      emailCode: '',
      name: '',
      phone: '',
      smsCode: '',
      agreed: false,
    });
  };

  const activeTab = mode === 'qr' ? 'qr' : mode === 'sms' ? 'sms' : 'account';

  /** 短信验证码输入框 + 获取按钮。登录与注册验证手机号共用同一段 UI */
  const codeField = (purpose: SmsPurpose) => (
    <SmsCodeField
      purpose={purpose}
      countdown={smsCountdown}
      sending={sendingSms}
      onSend={handleSendSms}
    />
  );

  /** 注册邮箱验证码输入框；与短信验证码完全独立 */
  const emailCodeField = (
    <EmailCodeField
      countdown={emailCountdown}
      sending={sendingEmail}
      disabled={!emailValue}
      onSend={() => void handleSendEmail()}
    />
  );

  return (
    // 840x478 双栏卡: 线上实拍 .auth-card-split (radius 32 / grid 420 420 / shadow 0 20px 60px)
    <section className="login-split">
      {/* ── 左栏: 礼宾面板 (线上实拍 .auth-showcase) ── */}
      <AuthShowcase showArt={showShowcaseArt} />

      {/* ── 右栏: 表单面板 (线上实拍 .auth-form-panel, padding 32px 40px) ── */}
      <div className="login-form-panel">
        {/* 弹窗宿主里由遮罩点击关闭; 独立页里没有遮罩可关 → 关闭 = 回上一页 */}
        {onCancel && (
          <button type="button" className="login-close" aria-label="关闭" onClick={onCancel}>
            <X size={16} />
          </button>
        )}

        <div className="login-panel-inner">
          {showPageHeading && (
            <div className="login-panel-heading">
              <p className="login-panel-kicker">欢迎回来</p>
              <h2>登录你的{brand.name}账号</h2>
              <p className="login-panel-subtitle">继续创作，让每个想法都被看见。</p>
            </div>
          )}
          <div className="login-tabs" role="tablist" aria-label="登录方式">
            {TABS.map((t, index) => (
              <button
                key={t.key}
                type="button"
                role="tab"
                id={`login-tab-${t.key}`}
                aria-controls={`login-panel-${t.key}`}
                aria-selected={t.enabled && activeTab === t.key}
                tabIndex={activeTab === t.key ? 0 : -1}
                disabled={!t.enabled}
                title={t.reason || undefined}
                ref={(element) => {
                  tabRefs.current[index] = element;
                }}
                onKeyDown={(event) => {
                  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
                  event.preventDefault();
                  const direction = event.key === 'ArrowRight' ? 1 : -1;
                  const nextIndex = (index + direction + TABS.length) % TABS.length;
                  const nextTab = TABS[nextIndex];
                  if (!nextTab.enabled) return;
                  if (nextTab.key === 'sms') switchMode('sms');
                  else if (nextTab.key === 'qr') switchMode('qr');
                  else setMode('login');
                  window.setTimeout(() => tabRefs.current[nextIndex]?.focus(), 0);
                }}
                className={`login-tab${activeTab === t.key ? ' is-active' : ''}${t.enabled ? '' : ' is-disabled'}`}
                onClick={() => {
                  if (!t.enabled) return;
                  // 「账号登录」tab 与注册态共用同一张表单；点它 = 回到登录
                  if (t.key === 'sms') switchMode('sms');
                  else if (t.key === 'qr') switchMode('qr');
                  else setMode('login');
                }}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div
            id={`login-panel-${activeTab}`}
            role="tabpanel"
            aria-labelledby={`login-tab-${activeTab}`}
            tabIndex={-1}
          >
          {/* 扫码登录: 表单整块换成二维码面板 —— 两者没有共享字段, 同屏出现只会分心 */}
          {mode === 'qr' && (
            <QrLoginPanel
              onSuccess={(tk, em, role) => {
                login(tk, em, role);
                message.success('登录成功');
                onSuccess();
              }}
            />
          )}

          {mode !== 'qr' && (
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(onFinish)}
              aria-label="账号表单"
              className="login-form"
              noValidate
            >
              <AuthFormFields
                mode={mode}
                emailRef={emailRef}
                emailCodeField={emailCodeField}
                codeField={codeField}
                needPhoneCode={needPhoneCode}
                submitting={submitting}
              />
            </form>
          </Form>
          )}
          </div>

          {mode === 'login' && (
            <div className="login-links">
              {/*
                弹窗宿主里必须先关闭弹窗再跳转：LoginModal 渲染在路由之外，
                只跳转的话找回页已经在下面加载了，但登录弹窗仍盖着，
                用户看到的是「点了没反应」。
              */}
              <Link
                to="/forgot-password"
                onClick={(event) => {
                  if (!closeOnNavigate) return;
                  event.preventDefault();
                  onCancel?.();
                  navigate('/forgot-password');
                }}
              >
                忘记密码？
              </Link>
            </div>
          )}

          {/* 通用 OAuth 登录：只有后端 /auth/oauth/providers 返回已启用项才渲染 */}
          <AuthOauthBlock providers={oauthProviders} />

          {/* 注册入口: 线上实拍无 (走短信/扫码), 本项目邮箱注册体系需要 → 保留文字链接 */}
          <div className="login-switch">
            {mode === 'register' ? (
              <span>
                已有账号？
                <button type="button" className="login-switch-action" onClick={() => switchMode('login')}>
                  去登录
                </button>
              </span>
            ) : (
              <span>
                还没有账号？
                <button
                  type="button"
                  className="login-switch-action"
                  onClick={() => switchMode('register')}
                >
                  立即注册
                </button>
              </span>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
