import { PersonalPage, StateError } from './components';

interface InviteErrorStateProps {
  onRetry: () => void;
}

/** 加载失败：如实说明，不编造任何数字，并给出重试入口。 */
export function InviteErrorState({ onRetry }: InviteErrorStateProps) {
  return (
    <PersonalPage title="邀请有奖" description="邀请好友注册，双方都能获得积分；每天签到也能领积分。">
      <StateError
        title="邀请数据加载失败"
        desc="暂时无法获取邀请数据，请重试。"
        onRetry={onRetry}
      />
    </PersonalPage>
  );
}
