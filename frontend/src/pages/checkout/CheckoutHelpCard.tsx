import { HelpCircle } from 'lucide-react';

import {
  CO_CARD,
  CO_CARD_H2,
  CO_CARD_HEAD,
  CO_CARD_META,
  CO_HELP,
  CO_HELP_IMAGE,
  CO_HELP_TEXT,
} from './checkoutClasses';
import { safeHelpImageUrl } from './utils';

/** 充值页帮助信息：文字与客服二维码均为空时整卡不渲染。 */
export function CheckoutHelpCard({
  helpImage,
  helpText,
}: {
  helpImage: string;
  helpText: string;
}) {
  const imageUrl = safeHelpImageUrl(helpImage);
  const text = helpText.trim();
  if (!imageUrl && !text) return null;

  return (
    <section className={CO_CARD}>
      <div className={CO_CARD_HEAD}>
        <h2 className={CO_CARD_H2}>帮助信息</h2>
        <HelpCircle className={CO_CARD_META} size={16} aria-hidden />
      </div>
      <div className={CO_HELP}>
        {text && <p className={CO_HELP_TEXT}>{text}</p>}
        {imageUrl && (
          <img
            className={CO_HELP_IMAGE}
            src={imageUrl}
            alt="客服帮助图片"
            loading="lazy"
            referrerPolicy="no-referrer"
          />
        )}
      </div>
    </section>
  );
}
