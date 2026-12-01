import { Images } from 'lucide-react';

import { WS_EMPTY, WS_EMPTY_ACTION } from './worksClasses';

/**
 * 访客态：作品与账号绑定，直接给登录入口。
 *
 * 不能让访客看到「还没有作品」—— 那会让人以为产出丢了。
 */
export interface WorksGuestStateProps {
  onLogin: () => void;
}

export function WorksGuestState({ onLogin }: WorksGuestStateProps) {
  return (
    <div className={WS_EMPTY} data-testid="works-empty">
      <Images size={72} strokeWidth={1.35} aria-hidden="true" />
      <h2>登录后查看你的作品</h2>
      <p>作品与账号绑定，登录后即可查看、下载并继续创作。</p>
      <button type="button" className={WS_EMPTY_ACTION} onClick={onLogin}>
        登录/注册
      </button>
    </div>
  );
}
