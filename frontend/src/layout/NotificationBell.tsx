import { useState } from 'react';
import { Badge, Button, Popover, PopoverContent, PopoverTrigger, Spinner } from '../ui';
import { Bell, CheckCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { formatRelativeTime } from '../lib/format';
import { safeInternalPath } from '../lib/safePath';
import type { NotificationItem } from '../types/api';
import { useNotificationInbox } from './hooks';
import { AH_HEADER_ACTION } from './appHeaderClasses';
import {
  NB_BODY,
  NB_DOT,
  NB_EMPTY,
  NB_HEAD,
  NB_ITEM,
  NB_PANEL,
  NB_TEXT,
  NB_TIME,
  NB_TITLE,
  NB_TRIGGER,
} from './notificationBellClasses';

/**
 * 顶导消息铃铛。
 *
 * 未登录不渲染；打开面板时拉取列表，60s 静默轮询维持角标；点击条目即已读并跳转。
 * 数据、轮询与已读动作由 `useNotificationInbox` 托管。
 */
export function NotificationBell() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const { token, items, unread, loading, reload, markAllRead, markRead } = useNotificationInbox();

  if (!token) return null;

  const openItem = async (n: NotificationItem) => {
    if (!n.readAt) await markRead(n.id);
    setOpen(false);
    if (n.link) {
      // 服务端下发的 link 同样按不可信输入处理：只允许站内绝对路径
      const target = safeInternalPath(n.link, '');
      if (target) navigate(target);
    }
  };

  const content = (
    <div className={NB_PANEL}>
      <div className={NB_HEAD}>
        <span>消息通知</span>
        <Button variant="link" size="sm" disabled={unread === 0} onClick={markAllRead} >
          {<CheckCheck size={13} />}
          全部标为已读
        </Button>
      </div>
      <div className={NB_BODY}>
        {loading ? (
          <div className={NB_EMPTY}>
            <Spinner className="size-4" />
          </div>
        ) : items.length === 0 ? (
          <p className={NB_EMPTY}>暂无消息</p>
        ) : (
          items.map((n) => (
            <button
              key={n.id}
              type="button"
              className={NB_ITEM}
              data-testid="notification-item"
              onClick={() => void openItem(n)}
            >
              <span className={NB_TITLE}>
                {!n.readAt && <i className={NB_DOT} aria-hidden />}
                {n.title}
              </span>
              {n.body && <span className={NB_TEXT}>{n.body}</span>}
              <span className={NB_TIME}>{formatRelativeTime(n.createdAt)}</span>
            </button>
          ))
        )}
      </div>
    </div>
  );

  return (
    <Popover
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        if (v) void reload(true);
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          className={`${AH_HEADER_ACTION} ${NB_TRIGGER}`}
          aria-label={unread ? `消息通知，${unread} 条未读` : '消息通知'}
        >
          <span className="relative inline-flex">
            <Bell size={18} />
            {unread > 0 && (
              <Badge
                variant="destructive"
                aria-hidden
                className="absolute -top-1.5 -right-2 h-4 min-w-4 justify-center rounded-full px-1 text-xs leading-4 shadow-[0_0_0_2px_var(--card-bg)]"
              >
                {unread > 99 ? '99+' : unread}
              </Badge>
            )}
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={8} className="w-auto p-0">
        {content}
      </PopoverContent>
    </Popover>
  );
}
