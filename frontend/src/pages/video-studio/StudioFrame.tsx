import { useState, type ReactNode } from 'react';
import { Diamond, Gift, Moon, Sun, X } from 'lucide-react';
import './style.css';

export function StudioFrame({
  children,
  onLogin,
  signedIn,
  onMembership,
}: {
  children: ReactNode;
  signedIn: boolean;
  onLogin: () => void;
  onMembership: () => void;
}) {
  const [dark, setDark] = useState(false);
  const [gift, setGift] = useState(true);
  return (
    <div className="vs-frame" data-dark={dark}>
      <div className="vs-actions">
        <button aria-label="切换主题" aria-pressed={dark} onClick={() => setDark(!dark)}>
          {dark ? <Sun /> : <Moon />}
        </button>
        <div>
          <button onClick={onMembership}>
            <Diamond />
            开通会员
          </button>
        </div>
        <a href="/packages">✦ 积分超市</a>
        <button onClick={onLogin}>{signedIn ? '账户' : '登录'}</button>
      </div>
      {children}
      {gift && !signedIn && (
        <div className="vs-gift">
          <Gift />
          <button onClick={onLogin}>登录领 250 积分</button>
          <a href="/packages">权益详情</a>
          <button onClick={onLogin}>即刻登录</button>
          <button aria-label="关闭登录提示" onClick={() => setGift(false)}>
            <X />
          </button>
        </div>
      )}
    </div>
  );
}
