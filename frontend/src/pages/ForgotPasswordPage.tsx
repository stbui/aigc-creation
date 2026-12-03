import '../styles/auth.css';
import { useRef, useState } from 'react';
import { STATE_SPINNER_SMALL_ALL } from '../components/stateViewsClasses';
import { AuthTopNav } from '../components/AuthTopNav';
import {
  Button,
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  IconInput,
  useApp,
  useForm,
} from '../ui';
import { Link } from 'react-router-dom';
import { ArrowLeft, Mail, ShieldCheck } from 'lucide-react';
import { authApi } from '../lib/api';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { useUploadLimits } from '../context/UploadLimitsContext';

/**
 * 找回密码 —— 独立页（无侧栏、无登录卡左栏）。
 *
 * ## 文案必须留有余地
 *
 * 后端对「邮箱不存在」与「已发送」返回**完全相同**的 `{ requested: true }`
 * （防账号枚举）。因此这里的状态文案只能写「如果该邮箱已注册…」，
 * 不能写「邮件已发送」—— 后者会诱使用户反复检查收件箱，
 * 而账号根本不存在。
 */
export function ForgotPasswordPage() {
  const { brand } = useUploadLimits();
  useDocumentMeta(`找回密码 · ${brand.name}`, `通过注册邮箱重置${brand.name}账号密码。`);
  const { message } = useApp();
  const [submitting, setSubmitting] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const emailInputRef = useRef<HTMLInputElement | null>(null);
  const form = useForm<{ email: string }>();

  const onSubmit = async (values: { email: string }) => {
    setSubmitting(true);
    try {
      await authApi.forgotPassword(values.email.trim());
      setSentTo(values.email.trim());
    } catch (e) {
      // 只有网络/服务端异常会走到这里；账号存在性不会
      message.error('提交失败，请稍后重试');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="login-page auth-recovery-page">
      <AuthTopNav actionLabel="返回登录" actionTo="/login" />
      <div className="auth-recovery-shell">
        <Link className="auth-recovery-brand" to="/login" replace>
          <img src={brand.logoUrl ?? '/brand/huojue-mark.svg'} alt="" className="size-8 object-contain" />
          <span className="auth-recovery-brand-mark">{brand.name}</span>
          <span className="auth-recovery-brand-note">账号安全中心</span>
        </Link>
        <div className="auth-plain-card">
          <div className="auth-recovery-meta">
            <span>账号恢复</span>
            <span>01 / 01</span>
          </div>
          {sentTo ? (
            <>
              <div className="auth-recovery-title-row">
                <span className="auth-recovery-icon is-success" aria-hidden>
                  <ShieldCheck />
                </span>
                <h1>请查收邮件</h1>
              </div>
              <p className="auth-plain-desc">
                如果该邮箱已注册，我们已向它发送了一封包含重置链接的邮件，链接 30 分钟内有效。
              </p>
              <div className="auth-plain-result">
                <ShieldCheck size={18} aria-hidden />
                <span>
                  已提交：{sentTo}
                  <br />
                  没收到？请检查垃圾邮件文件夹，或修改邮箱后重新申请。
                </span>
              </div>
              <div className="auth-plain-actions">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setSentTo(null);
                    form.reset({ email: sentTo ?? '' });
                    window.setTimeout(() => emailInputRef.current?.focus(), 0);
                  }}
                >
                  修改邮箱
                </Button>
                <Link to="/login" replace>
                  <ArrowLeft data-icon="inline-start" />
                  返回登录
                </Link>
              </div>
            </>
          ) : (
            <>
              <div className="auth-recovery-title-row">
                <span className="auth-recovery-icon" aria-hidden>
                  <Mail />
                </span>
                <h1>找回密码</h1>
              </div>
              <p className="auth-plain-desc">
                输入注册时使用的邮箱，我们会发送一封包含重置链接的邮件。
              </p>
              <Form {...form}>
                <form
                  onSubmit={form.handleSubmit(onSubmit)}
                  aria-label="找回密码"
                  className="login-form"
                  noValidate
                >
                  <FormField
                    control={form.control}
                    name="email"
                    rules={{
                      required: '请输入邮箱',
                      pattern: {
                        value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                        message: '邮箱格式不正确',
                      },
                    }}
                    render={({ field }) => (
                      <FormItem className="login-field">
                        <FormLabel>邮箱</FormLabel>
                        <FormControl>
                          <IconInput
                            {...field}
                            ref={(element) => {
                              field.ref(element);
                              emailInputRef.current = element;
                            }}
                            icon={<Mail size={15} />}
                            placeholder="请输入邮箱"
                            autoComplete="username"
                            autoFocus
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button
                    disabled={submitting}
                    variant="default"
                    type="submit"
                    className="w-full login-submit"
                  >
                    {submitting && <span className={STATE_SPINNER_SMALL_ALL} aria-hidden />}
                    发送重置链接
                  </Button>
                </form>
              </Form>
              <div className="auth-plain-actions">
                <Link to="/login" replace>
                  <ArrowLeft data-icon="inline-start" />
                  返回登录
                </Link>
              </div>
            </>
          )}
        </div>
        <p className="auth-recovery-footnote">你的邮箱仅用于身份验证，我们不会公开展示。</p>
      </div>
    </div>
  );
}
