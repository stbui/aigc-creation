import { useState } from 'react';
import { Check } from 'lucide-react';

import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  cn,
} from './components';
import { useApp } from './hooks';

interface MembershipDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  modelName: string;
  paramsText: string;
  price: number;
  memberPrice: number;
  onLogin: () => void;
}

const CYCLES = [
  { id: 'month', label: '连续包月', discount: '3.4折' },
  { id: 'quarter', label: '连续包季', discount: '2.9折' },
  { id: 'year', label: '连续包年', discount: '2.6折' },
] as const;

type CycleId = (typeof CYCLES)[number]['id'];

interface Plan {
  id: 'inspire' | 'basic' | 'pro' | 'max';
  name: string;
  tag: string;
  desc: string;
  price: string;
  original: string;
  payNote: string;
  credits: string;
  extraCredits?: string;
}

const FEATURES: Record<Plan['id'], readonly string[]> = {
  inspire: ['适合个人首次创作与新功能体验', '图片视频生成与提示词工具'],
  basic: ['适合个人轻量创作与新功能体验', '图片视频生成与提示词工具'],
  pro: ['适合个人高效创作与新功能体验', '图片视频生成与提示词工具', '专业创作 · 优先队列'],
  max: ['适合小型团队创作与新功能体验', '图片视频生成与提示词工具', '高频创作 · 团队协作'],
};

const PLAN_MATRIX: Record<CycleId, readonly Plan[]> = {
  month: [
    { id: 'inspire', name: '灵感版', tag: '入门首选', desc: '入门体验 · 日常轻度', price: '¥36', original: '¥86.4', payNote: '单月实付 ¥36 · 随时可取消', credits: '1,000' },
    { id: 'basic', name: '基础版', tag: '特惠 4.1 折', desc: '高频日常 · 个人主力', price: '¥64.8', original: '¥158.4', payNote: '单月实付 ¥64.8 · 随时可取消', credits: '2,000' },
    { id: 'pro', name: 'PRO版', tag: '特惠 3.8 折', desc: '专业必选 · 高性价比', price: '¥208.8', original: '¥554.4', payNote: '单月实付 ¥208.8 · 随时可取消', credits: '6,500' },
    { id: 'max', name: 'MAX版', tag: '高配优选 3.4折', desc: '团队重度 · 商业优选', price: '¥540', original: '¥1584', payNote: '单月实付 ¥540 · 随时可取消', credits: '17,000' },
  ],
  quarter: [
    { id: 'inspire', name: '灵感版', tag: '入门首选', desc: '入门体验 · 日常轻度', price: '¥33', original: '¥83.33', payNote: '按季实付 ¥99 · 省 ¥151', credits: '1,000', extraCredits: '3,000' },
    { id: 'basic', name: '基础版', tag: '特惠 3.8 折', desc: '高频日常 · 个人主力', price: '¥61.2', original: '¥159.67', payNote: '按季实付 ¥183.6 · 省 ¥295.4', credits: '2,000', extraCredits: '6,000' },
    { id: 'pro', name: 'PRO版', tag: '特惠 3.4 折', desc: '专业必选 · 高性价比', price: '¥195', original: '¥570', payNote: '按季实付 ¥585 · 省 ¥1125', credits: '6,500', extraCredits: '19,500' },
    { id: 'max', name: 'MAX版', tag: '高配优选 2.9折', desc: '团队重度 · 商业优选', price: '¥447.1', original: '¥1533', payNote: '按季实付 ¥1341.3 · 省 ¥3257.7', credits: '17,000', extraCredits: '51,000' },
  ],
  year: [
    { id: 'inspire', name: '灵感版', tag: '入门首选', desc: '入门体验 · 日常轻度', price: '¥30', original: '¥84', payNote: '按年实付 ¥360 · 省 ¥648', credits: '1,000', extraCredits: '12,000' },
    { id: 'basic', name: '基础版', tag: '特惠 3.4 折', desc: '高频日常 · 个人主力', price: '¥57.6', original: '¥171.6', payNote: '按年实付 ¥691.2 · 省 ¥1368', credits: '2,000', extraCredits: '24,000' },
    { id: 'pro', name: 'PRO版', tag: '特惠 3 折', desc: '专业必选 · 高性价比', price: '¥180', original: '¥599.4', payNote: '按年实付 ¥2160 · 省 ¥5032.8', credits: '6,500', extraCredits: '78,000' },
    { id: 'max', name: 'MAX版', tag: '高配优选 2.6折', desc: '团队重度 · 商业优选', price: '¥352.8', original: '¥1380', payNote: '按年实付 ¥4233.6 · 省 ¥12326.4', credits: '17,000', extraCredits: '204,000' },
  ],
};

/** 会员开通弹窗（参考页点击「会员 ✦ 积分」后展示的套餐弹窗）。 */
export function MembershipDialog({
  open,
  onOpenChange,
  modelName,
  paramsText,
  price,
  memberPrice,
  onLogin,
}: MembershipDialogProps) {
  const { message } = useApp();
  const [cycle, setCycle] = useState<CycleId>('month');
  const plans = PLAN_MATRIX[cycle];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="grid max-h-[90vh] w-[min(1080px,calc(100vw-32px))] max-w-none grid-rows-[auto_minmax(0,1fr)] gap-0 overflow-hidden p-0 sm:max-w-[1080px]">
        <DialogTitle className="sr-only">按创作需求选择会员</DialogTitle>
        <DialogDescription className="sr-only">
          选择会员套餐并查看当前生成预估积分
        </DialogDescription>

        <div className="flex items-center justify-between gap-3 border-b border-[var(--border-soft)] px-6 py-4">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5">
            <strong className="text-base font-bold text-[color:var(--wb-text)]">按创作需求选择会员</strong>
            <span className="text-xs text-[color:var(--text-desc)]">
              {modelName} · {paramsText}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface)] px-2.5 py-1 text-[11px] text-[color:var(--text-body)]">
              本次预计 <b className="text-[color:var(--wb-text)]">{price}</b> 积分
              <span className="text-[color:var(--text-muted)]">以实际结算为准</span>
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface)] px-2.5 py-1 text-[11px] text-[color:var(--text-body)]">
              会员同规格 <b className="text-[color:var(--wb-text)]">{memberPrice}</b> 积分
            </span>
          </div>
        </div>

        <div className="min-h-0 overflow-y-auto px-6 pt-4 pb-5">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            {CYCLES.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={cycle === item.id}
                className={cn(
                  'inline-flex h-[30px] cursor-pointer items-center gap-1.5 rounded-full px-3 text-[13px] transition-colors',
                  cycle === item.id
                    ? 'bg-[var(--text-strong)] font-semibold text-[color:var(--card-bg)]'
                    : 'bg-[var(--surface)] text-[color:var(--text-body)] hover:text-[color:var(--wb-text)]',
                )}
                onClick={() => setCycle(item.id)}
              >
                {item.label}
                <span className="text-[11px] font-medium opacity-80">{item.discount}</span>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-4 gap-3 max-[900px]:grid-cols-2">
            {plans.map((plan) => (
              <article
                key={plan.id}
                className="flex flex-col gap-2 rounded-[16px] border border-[var(--border-soft)] bg-[var(--card-bg)] p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <strong className="text-[15px] font-bold text-[color:var(--wb-text)]">{plan.name}</strong>
                  <span className="rounded-full bg-[var(--brand-bg)] px-2 py-0.5 text-[10px] font-semibold text-[color:var(--brand-hover)]">
                    {plan.tag}
                  </span>
                </div>
                <span className="text-[11px] leading-4 text-[color:var(--text-desc)]">{plan.desc}</span>
                <div className="mt-1 flex items-baseline gap-1">
                  <span className="text-[26px] leading-8 font-bold text-[color:var(--wb-text)]">{plan.price}</span>
                  <span className="text-xs text-[color:var(--text-desc)]">/月</span>
                  <span className="ml-1 text-[11px] text-[color:var(--text-muted)] line-through">{plan.original}</span>
                </div>
                <span className="text-[11px] text-[color:var(--text-desc)]">{plan.payNote}</span>
                <div className="mt-1.5 grid gap-1 border-t border-[var(--border-soft)] pt-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[color:var(--text-body)]">每月积分</span>
                    <b className="text-[13px] font-bold text-[color:var(--wb-text)] tabular-nums">{plan.credits}</b>
                  </div>
                  {plan.extraCredits && (
                    <div className="flex items-center justify-between">
                      <span className="text-[color:var(--text-body)]">
                        {cycle === 'quarter' ? '季付共到账' : '年付共到账'}
                      </span>
                      <b className="text-[13px] font-bold text-[color:var(--wb-text)] tabular-nums">
                        {plan.extraCredits}
                      </b>
                    </div>
                  )}
                </div>
                <Button
                  type="button"
                  className="mt-1 h-9 w-full rounded-full text-xs font-semibold"
                  onClick={onLogin}
                >
                  立即开通
                </Button>
                <div className="mt-1 grid gap-1">
                  {FEATURES[plan.id].map((feature) => (
                    <span key={feature} className="flex items-start gap-1.5 text-[11px] leading-4 text-[color:var(--text-body)]">
                      <Check size={12} className="mt-0.5 shrink-0 text-[color:var(--brand)]" aria-hidden />
                      {feature}
                    </span>
                  ))}
                </div>
              </article>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-[12px] bg-[var(--surface)] px-3.5 py-2.5 text-xs text-[color:var(--text-body)]">
            <span className="flex flex-wrap items-center gap-x-5 gap-y-1">
              <span className="inline-flex items-center gap-1">
                <Check size={13} className="text-[color:var(--brand)]" aria-hidden />
                支付后积分秒到账
              </span>
              <span className="inline-flex items-center gap-1">
                <Check size={13} className="text-[color:var(--brand)]" aria-hidden />
                生成失败全额退积分
              </span>
              <span className="inline-flex items-center gap-1">
                <Check size={13} className="text-[color:var(--brand)]" aria-hidden />
                支持随时取消自动续费
              </span>
            </span>
            <span className="flex flex-wrap items-center gap-4 text-[11px] text-[color:var(--text-desc)]">
              <button type="button" className="cursor-pointer border-0 bg-transparent p-0 text-[color:var(--text-desc)] hover:text-[color:var(--wb-text)]" onClick={() => message.info('按次补充积分（静态演示）')}>
                按次补充 200 积分 · ¥10 →
              </button>
              <button type="button" className="cursor-pointer border-0 bg-transparent p-0 text-[color:var(--text-desc)] hover:text-[color:var(--wb-text)]" onClick={() => message.info('查看全部套餐（静态演示）')}>
                查看全部套餐与单月卡 →
              </button>
            </span>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
