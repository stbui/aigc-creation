import { CheckCircle2, Clock, XCircle } from 'lucide-react';

import type { MembershipPlan } from '../../types/api';
import type { ResultView } from './constants';
import {
  CO_PAGE,
  CO_RESULT_ACTION_BTN,
  CO_RESULT_ACTION_BTN_PRIMARY,
  CO_RESULT_ACTIONS,
  CO_RESULT,
  CO_RESULT_DESC,
  CO_RESULT_ICON_FAILED,
  CO_RESULT_ICON_SUCCESS,
  CO_RESULT_ICON_TIMEOUT,
  CO_RESULT_ROW,
  CO_RESULT_ROW_DD,
  CO_RESULT_ROW_DT,
  CO_RESULT_ROWS,
  CO_RESULT_TITLE,
  CO_SHELL,
} from './checkoutClasses';
import { formatYuan } from './utils';

const ICON_CLASS: Record<ResultView['kind'], string> = {
  success: CO_RESULT_ICON_SUCCESS,
  timeout: CO_RESULT_ICON_TIMEOUT,
  failed: CO_RESULT_ICON_FAILED,
};

/**
 * 支付结果视图。
 *
 * 失败 / 超时都把后端给的 message 原样透出，不粉饰成「稍后再试」——
 * 结果如实展示是这个页面的硬约束。金额与积分以订单快照为准。
 */
export function CheckoutResultCard({
  result,
  plan,
  onNavigate,
}: {
  result: ResultView;
  plan: MembershipPlan | null;
  onNavigate: (to: string) => void;
}) {
  const Icon = result.kind === 'success' ? CheckCircle2 : result.kind === 'timeout' ? Clock : XCircle;

  return (
    <div className={CO_PAGE}>
      <div className={CO_SHELL}>
        <div className={CO_RESULT}>
          <div className={ICON_CLASS[result.kind]}>
            <Icon size={26} aria-hidden />
          </div>
          <h1 className={CO_RESULT_TITLE}>{result.title}</h1>
          <p className={CO_RESULT_DESC}>{result.desc}</p>

          <dl className={CO_RESULT_ROWS}>
            <div className={CO_RESULT_ROW}>
              <dt className={CO_RESULT_ROW_DT}>订单号</dt>
              <dd className={CO_RESULT_ROW_DD}>{result.order.orderNo}</dd>
            </div>
            <div className={CO_RESULT_ROW}>
              <dt className={CO_RESULT_ROW_DT}>实付金额</dt>
              <dd className={CO_RESULT_ROW_DD}>{formatYuan(result.order.paidCents)}</dd>
            </div>
            {result.order.grantedCredits > 0 && (
              <div className={CO_RESULT_ROW}>
                <dt className={CO_RESULT_ROW_DT}>获得积分</dt>
                <dd className={CO_RESULT_ROW_DD}>{result.order.grantedCredits}</dd>
              </div>
            )}
            {result.balance && (
              <div className={CO_RESULT_ROW}>
                <dt className={CO_RESULT_ROW_DT}>当前余额</dt>
                <dd className={CO_RESULT_ROW_DD}>{result.balance.balance}</dd>
              </div>
            )}
            {result.balance && result.balance.expiringSoon > 0 && (
              <div className={CO_RESULT_ROW}>
                <dt className={CO_RESULT_ROW_DT}>30 天内到期</dt>
                <dd className={CO_RESULT_ROW_DD}>{result.balance.expiringSoon}</dd>
              </div>
            )}
            {result.order.discountCents > 0 && (
              <div className={CO_RESULT_ROW}>
                <dt className={CO_RESULT_ROW_DT}>优惠减免</dt>
                <dd className={CO_RESULT_ROW_DD}>-{formatYuan(result.order.discountCents)}</dd>
              </div>
            )}
          </dl>

          <div className={CO_RESULT_ACTIONS}>
            <button type="button" className={CO_RESULT_ACTION_BTN} onClick={() => onNavigate('/orders')}>
              我的订单
            </button>
            <button
              type="button"
              className={CO_RESULT_ACTION_BTN_PRIMARY}
              onClick={() => onNavigate(plan ? '/' : '/packages')}
            >
              {plan ? '返回首页' : '继续购买'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
