import { CheckCircle2 } from 'lucide-react';

import type { PaymentProviderInfo } from '../../types/payment';
import {
  CO_CARD,
  CO_CARD_H2,
  CO_CARD_HEAD,
  CO_PAY_BODY,
  CO_PAY_CHECK,
  CO_PAY_DESC,
  CO_PAY_EMPTY,
  CO_PAY_EMPTY_DESC,
  CO_PAY_EMPTY_ICON,
  CO_PAY_EMPTY_ICON_WARN,
  CO_PAY_EMPTY_TITLE,
  CO_PAY_EMPTY_WARN,
  CO_PAY_ICON,
  CO_PAY_LIST,
  CO_PAY_NAME,
  CO_PAY_OPTION_SELECTABLE,
  CO_STEP,
} from './checkoutClasses';

/**
 * 支付方式卡。
 *
 * 生产只展示「支付宝 / 微信支付」两种方式。每种方式背后是官方渠道还是
 * 易支付由管理员选择，本组件不读取也不展示真实服务商身份。
 * 开发/测试环境在沙箱实例启用时额外展示「沙箱（站内模拟）」，
 * 必须写明不产生真实扣款。
 */
export function CheckoutPaymentMethodCard({
  providers,
  selectedProviderId,
  onSelectProvider,
  providersLoading,
  providersError,
  paymentDisabled = false,
}: {
  providers: PaymentProviderInfo[];
  selectedProviderId: string;
  onSelectProvider: (id: string) => void;
  providersLoading: boolean;
  providersError: string | null;
  /** 平台支付开关已关闭：与「渠道未配置」分开文案，避免用户按无效指引操作 */
  paymentDisabled?: boolean;
}) {
  const selected =
    providers.find((p) => p.id === selectedProviderId) ?? providers[0] ?? null;

  return (
    <section className={CO_CARD}>
      <div className={CO_CARD_HEAD}>
        <h2 className={CO_CARD_H2}>
          <span className={CO_STEP}>2</span>
          支付方式
        </h2>
      </div>

      {providersLoading && providers.length === 0 ? (
        <div className={CO_PAY_EMPTY}>
          <span className={CO_PAY_EMPTY_ICON} aria-hidden>…</span>
          <p className={CO_PAY_EMPTY_TITLE}>正在读取支付渠道…</p>
        </div>
      ) : providers.length === 0 ? (
        <div className={CO_PAY_EMPTY_WARN}>
          <span className={CO_PAY_EMPTY_ICON_WARN} aria-hidden>!</span>
          <div>
            <p className={CO_PAY_EMPTY_TITLE}>
              {paymentDisabled
                ? '支付功能已关闭'
                : providersError
                  ? '支付方式加载失败'
                  : '暂无可用支付方式'}
            </p>
            <p className={CO_PAY_EMPTY_DESC}>
              {paymentDisabled
                ? '当前平台暂停收款，暂时无法购买付费商品；如需购买请联系管理员。'
                : (providersError ?? '后台尚未选择可用支付来源，请联系管理员。')}
            </p>
          </div>
        </div>
      ) : (
        <div className={CO_PAY_LIST} role="radiogroup" aria-label="选择支付方式">
          {providers.map((provider) => {
            const active = provider.id === selected?.id;
            return (
              <button
                key={provider.id}
                type="button"
                role="radio"
                aria-checked={active}
                data-active={active}
                className={CO_PAY_OPTION_SELECTABLE}
                onClick={() => onSelectProvider(provider.id)}
              >
                <span className={CO_PAY_ICON}>{providerIcon(provider)}</span>
                <div className={CO_PAY_BODY}>
                  <div className={CO_PAY_NAME}>{provider.name}</div>
                  <div className={CO_PAY_DESC}>
                    {provider.checkoutMode === 'sandbox'
                      ? '站内模拟支付，不产生真实扣款'
                      : provider.checkoutMode === 'qrcode'
                        ? '扫码完成支付，到账后自动刷新'
                        : '跳转收银台完成支付'}
                  </div>
                </div>
                {active && <CheckCircle2 className={CO_PAY_CHECK} size={17} aria-hidden />}
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}

/** 支付方式图标：暂不依赖外链品牌资源，按可见方式取短名。 */
function providerIcon(provider: PaymentProviderInfo): string {
  if (provider.id === 'alipay') return '支';
  if (provider.id === 'wechat') return '微';
  return '沙';
}
