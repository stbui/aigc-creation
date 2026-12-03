import { LoginGiftArt } from './LoginGiftArt';
import { useUploadLimits } from '../context/UploadLimitsContext';

/** 线上实拍左栏两行礼遇 (auth-showcase-benefit-row × 3 / × 4) 的本地化文案 */
const BENEFIT_GROUPS: Array<{ key: 'signup' | 'usage'; items: string[] }> = [
  { key: 'signup', items: ['新用户注册', '老用户签到', '每邀请 1 位好友'] },
  { key: 'usage', items: ['AI 生图', 'AI 修图', 'AI 抠图', '去水印'] },
];

/*
 * 权益数字必须与后端一致, 不能照抄线上实拍:
 *   · 注册不发积分 (auth.service 建号时不写 CreditLot);
 *   · 签到基础 5 分 (seed-marketing 的 CheckinRule), 第 3/7/15 天有加成;
 *   · 邀请是邀请人 200 / 被邀请人 100, 且首次付费才触发;
 *   · 生图价格按能力 0~40 不等 (matting/remove_watermark 为 0)。
 * 写死「注册送 100 / 签到送 150 / 邀请送 600」属于全站可见的虚假承诺。
 */
function benefitValue(group: string, item: string): string {
  if (group === 'signup') {
    if (item === '新用户注册') return '注册即可使用';
    if (item === '老用户签到') return '每日 5 积分起';
    return '邀请双方得积分';
  }
  if (item === 'AI 生图') return '10 积分起';
  if (item === 'AI 修图') return '5 积分起';
  return '免费';
}

/** 登录卡左栏礼宾面板 (线上实拍 .auth-showcase)，纯展示，不参与表单。 */
export function AuthShowcase({ showArt = true }: { showArt?: boolean }) {
  const { brand } = useUploadLimits();
  return (
    <aside className="login-showcase" aria-hidden>
      <div className="login-showcase-bg" />
      {showArt && <LoginGiftArt />}
      <div className="login-showcase-brand">
        <img
          src={brand.logoUrl ?? '/brand/huojue-mark.svg'}
          alt=""
          className="size-8 object-contain"
        />
        <span className="login-showcase-brand-mark">{brand.name}</span>
        <span className="login-showcase-brand-note">AI 视觉创作工作台</span>
      </div>
      <div className="login-showcase-visual" aria-hidden>
        <div className="login-showcase-window">
          <div className="login-showcase-window-bar">
            <span className="login-showcase-window-dots">
              <i />
              <i />
              <i />
            </span>
            <span>AI 创作预览</span>
          </div>
          <div className="login-showcase-canvas">
            <span className="login-showcase-canvas-orbit" />
            <span className="login-showcase-canvas-card is-large" />
            <span className="login-showcase-canvas-card is-small" />
            <span className="login-showcase-canvas-line is-one" />
            <span className="login-showcase-canvas-line is-two" />
          </div>
          <div className="login-showcase-window-footer">
            <span>视觉灵感板</span>
            <span className="login-showcase-status">已就绪</span>
          </div>
        </div>
        <div className="login-showcase-float login-showcase-float-prompt">一键生成视觉方案</div>
        <div className="login-showcase-float login-showcase-float-swatch">
          <i />
          <i />
          <i />
          <i />
        </div>
      </div>
      <div className="login-showcase-content">
        <p className="login-showcase-eyebrow">让每一次创作，都更接近灵感</p>
        <h1 className="login-showcase-title">把想法，变成<br />好作品</h1>
        <p className="login-showcase-description">
          一站式完成生图、修图与视觉素材创作，<br />让好内容更快被看见。
        </p>
        <div className="login-showcase-benefits">
          {BENEFIT_GROUPS.map((g) => (
            <div key={g.key} className="login-benefit">
              {g.items.map((it) => (
                <div key={it} className="login-benefit-row">
                  <span className="login-benefit-name">{it}</span>
                  <span className="login-benefit-value">{benefitValue(g.key, it)}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}
