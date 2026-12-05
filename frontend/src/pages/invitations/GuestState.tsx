import { Button, PersonalPage, StateEmpty } from './components';

interface InviteGuestStateProps {
  onLogin: () => void;
}

/** 访客态：只渲染登录引导，不请求需要鉴权的邀请接口。 */
export function InviteGuestState({ onLogin }: InviteGuestStateProps) {
  return (
    <PersonalPage title="邀请奖励与签到" description="邀请好友完成注册或首次付费，按规则获得积分奖励；每日签到也可领取积分。">
      <StateEmpty
        title="登录后查看邀请奖励与签到"
        desc="邀请链接、邀请人数和签到记录都与账号绑定；通过邀请码注册的新用户会自动建立邀请关系。"
        action={
          <Button variant="default" onClick={onLogin}>
            登录/注册
          </Button>
        }
      />
    </PersonalPage>
  );
}
