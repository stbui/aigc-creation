import { PersonalPage, StateError } from './components';

interface InviteErrorStateProps {
  onRetry: () => void;
}

/** 加载失败：如实说明，不编造任何数字，并给出重试入口。 */
export function InviteErrorState({ onRetry }: InviteErrorStateProps) {
  return (
    <PersonalPage title="邀请奖励与签到" description="邀请好友完成注册或首次付费，按规则获得积分奖励；每日签到也可领取积分。">
      <StateError
        title="邀请与签到数据加载失败"
        desc="暂时无法获取邀请与签到数据，请重试。"
        onRetry={onRetry}
      />
    </PersonalPage>
  );
}
