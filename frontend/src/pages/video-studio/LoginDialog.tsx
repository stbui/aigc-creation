import { useEffect, useState } from 'react';
import { Check, Globe, Lock, Mail, MessageCircle, Pause, Play, Sparkles, X } from 'lucide-react';

import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  Input,
  cn,
} from './components';
import { useApp } from './hooks';

interface LoginDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** 登录弹窗（参考页布局：左侧展示图 + 右侧手机号登录 / 其他登录方式 / 协议）。 */
export function LoginDialog({ open, onOpenChange }: LoginDialogProps) {
  const { message } = useApp();
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [agreed, setAgreed] = useState(true);
  const [showcase, setShowcase] = useState(0);
  const [paused, setPaused] = useState(false);

  const canLogin = phone.trim().length >= 11 && code.trim().length > 0 && agreed;

  useEffect(() => {
    if (!open || paused) return;
    const timer = window.setInterval(() => {
      setShowcase((value) => (value + 1) % 2);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [open, paused]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        overlayClassName="bg-[rgba(0,0,0,0.72)]"
        className="grid h-[min(468px,86vh)] w-[min(800px,calc(100vw-32px))] max-w-none grid-cols-[408px_minmax(0,1fr)] gap-0 overflow-hidden rounded-[16px] border-0 bg-[var(--card-bg)] p-0 sm:max-w-[800px]"
      >
        <DialogTitle className="sr-only">欢迎登录</DialogTitle>
        <DialogDescription className="sr-only">手机号登录及其他登录方式</DialogDescription>

        {/* 左侧展示图 */}
        <div className="relative overflow-hidden bg-black">
          <img
            key={showcase}
            src={`/video-studio/login/showcase-${showcase + 1}.webp`}
            alt=""
            className="size-full object-cover"
            aria-hidden
          />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_45%,var(--media-overlay-bg))]" aria-hidden />
          <div className="absolute bottom-0 left-0 grid gap-1 px-6 pb-5 text-[color:var(--on-brand)]">
            <strong className="text-[17px] leading-6 font-bold">每一帧，都有想象。</strong>
            <span className="text-[11px] leading-4 opacity-80">让灵感，成为下一幕。</span>
          </div>
          <button
            type="button"
            aria-label={paused ? '播放展示图' : '暂停展示图'}
            className="absolute right-4 bottom-4 grid size-7 cursor-pointer place-items-center rounded-full border-0 bg-[var(--media-overlay-bg)] text-[color:var(--on-brand)]"
            onClick={() => setPaused((value) => !value)}
          >
            {paused ? <Play size={11} aria-hidden /> : <Pause size={11} aria-hidden />}
          </button>
          <span className="absolute top-4 left-4 flex gap-1" aria-hidden>
            {[0, 1].map((index) => (
              <i
                key={index}
                className={cn(
                  'block h-1 rounded-full transition-all',
                  showcase === index ? 'w-4 bg-white' : 'w-1.5 bg-white/40',
                )}
              />
            ))}
          </span>
        </div>

        {/* 右侧登录区 */}
        <div className="relative flex flex-col px-6 py-5">
          <button
            type="button"
            aria-label="关闭登录"
            className="absolute top-4 right-4 grid size-6 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-[color:var(--text-muted)] hover:text-[color:var(--wb-text)]"
            onClick={() => onOpenChange(false)}
          >
            <X size={15} aria-hidden />
          </button>

          <div className="flex items-center gap-2">
            <span className="grid size-6 place-items-center rounded-[7px] bg-[linear-gradient(135deg,var(--brand),var(--brand-light)_55%,var(--accent-amber))] text-[color:var(--on-brand)]">
              <Sparkles size={13} aria-hidden />
            </span>
            <strong className="text-sm font-bold text-[color:var(--wb-text)]">货觉AI</strong>
          </div>
          <h2 className="mt-4 text-[19px] leading-7 font-bold text-[color:var(--wb-text)]">
            欢迎登录
          </h2>

          <div className="mt-4 grid gap-2">
            <Input
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="请输入手机号"
              aria-label="请输入手机号"
              inputMode="numeric"
              className="h-10 rounded-[8px] text-xs"
            />
            <div className="flex gap-2">
              <Input
                value={code}
                onChange={(event) => setCode(event.target.value)}
                placeholder="请输入验证码"
                aria-label="请输入验证码"
                inputMode="numeric"
                className="h-10 rounded-[8px] text-xs"
              />
              <Button
                type="button"
                variant="outline"
                className="h-10 shrink-0 rounded-[8px] px-3 text-[11px]"
                onClick={() => message.info('验证码已发送（静态演示）')}
              >
                发送验证码
              </Button>
            </div>
            <Button
              type="button"
              disabled={!canLogin}
              className="mt-1 h-10 w-full rounded-[8px] text-[13px] font-semibold"
              onClick={() => {
                onOpenChange(false);
                message.success('登录成功（静态演示）');
              }}
            >
              登录
            </Button>
          </div>

          <div className="mt-5 text-center text-[11px] text-[color:var(--text-muted)]">其他登录方式</div>
          <div className="mt-2 flex justify-center gap-3">
            {[
              { icon: MessageCircle, label: '微信登录', tone: 'text-[#22c55e]' },
              { icon: Mail, label: '邮箱登录', tone: 'text-[color:var(--text-body)]' },
              { icon: Lock, label: '密码登录', tone: 'text-[color:var(--text-body)]' },
              { icon: Globe, label: 'Google 登录', tone: 'text-[color:var(--text-body)]' },
            ].map(({ icon: Icon, label, tone }) => (
              <button
                key={label}
                type="button"
                aria-label={label}
                className={cn(
                  'grid size-9 cursor-pointer place-items-center rounded-full border border-[var(--border-soft)] bg-[var(--card-bg)] hover:bg-[var(--surface)]',
                  tone,
                )}
                onClick={() => message.info(`${label}（静态演示）`)}
              >
                <Icon size={16} aria-hidden />
              </button>
            ))}
          </div>

          <div className="mt-auto flex items-start gap-1.5 pt-4 text-[10.5px] leading-4 text-[color:var(--text-desc)]">
            <button
              type="button"
              role="checkbox"
              aria-checked={agreed}
              aria-label="同意协议"
              className={cn(
                'mt-0.5 grid size-3.5 shrink-0 cursor-pointer place-items-center rounded-[3px] border',
                agreed
                  ? 'border-[var(--text-strong)] bg-[var(--text-strong)] text-[color:var(--card-bg)]'
                  : 'border-[var(--border-hover)] bg-transparent',
              )}
              onClick={() => setAgreed((value) => !value)}
            >
              {agreed && <Check size={9} aria-hidden />}
            </button>
            <span>
              已阅读并同意{' '}
              <span className="text-[color:var(--text-body)]">用户服务协议</span>、
              <span className="text-[color:var(--text-body)]">隐私政策</span>、
              <span className="text-[color:var(--text-body)]">AI服务使用须知</span>
            </span>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
