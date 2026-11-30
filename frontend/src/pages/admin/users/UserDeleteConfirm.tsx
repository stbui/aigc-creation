import { useEffect, useState } from 'react';
import { AlertTriangle, RotateCw } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '~/admin-ui/components/admin';
import { ActionButton, Alert, AlertDescription, SkeletonBody } from './components';
import { adminUsersApi } from './api';
import type { AdminUserImpact, DeleteUserTarget } from './types';

/**
 * 删除用户（软注销）确认。
 *
 * 弹框用 shadcn 标准 `AlertDialog`；这里只负责实时拉影响范围、组装内容、
 * 决定能否提交。资金记录按法务要求匿名保留，口径压成一行，确认框不会
 * 比列表还长、把底栏挤出矮视口。
 *
 * 影响范围来自 `/admin/users/:id/impact`：加载失败可重试，加载完成前禁止提交，
 * 避免在看不到数据的情况下误删。
 */
export function UserDeleteConfirm({
  target,
  loading,
  onCancel,
  onConfirm,
}: {
  target: DeleteUserTarget;
  loading: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const [impact, setImpact] = useState<AdminUserImpact | null>(null);
  const [impactError, setImpactError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let alive = true;
    setImpact(null);
    setImpactError(null);
    adminUsersApi
      .impact(target.id)
      .then((result) => {
        if (alive) setImpact(result);
      })
      .catch((error: unknown) => {
        if (alive) {
          setImpactError(error instanceof Error ? error.message : '影响范围加载失败');
        }
      });
    return () => {
      alive = false;
    };
  }, [target.id, reloadKey]);

  const retainedTotal = impact
    ? Object.values(impact.retained).reduce((sum, count) => sum + count, 0)
    : 0;

  return (
    <AlertDialog
      open
      onOpenChange={(next) => {
        if (!next && !loading) onCancel();
      }}
    >
      <AlertDialogContent data-testid="admin-delete-dialog">
        <AlertDialogHeader>
          <AlertDialogTitle>删除用户</AlertDialogTitle>
          <AlertDialogDescription asChild>
            <p>
              将注销账号 <strong className="break-all">{target.email}</strong>
              ：账号立即失效，作品（含存储文件）与积分清除，操作不可撤销。
            </p>
          </AlertDialogDescription>
        </AlertDialogHeader>

        {impactError ? (
          <Alert variant="destructive">
            <AlertTriangle aria-hidden />
            <AlertDescription>
              {impactError}
              <ActionButton
                variant="ghost"
                size="sm"
                onClick={() => setReloadKey((value) => value + 1)}
              >
                <RotateCw aria-hidden />
                重试
              </ActionButton>
            </AlertDescription>
          </Alert>
        ) : impact === null ? (
          <div aria-live="polite">
            <SkeletonBody rows={2} />
          </div>
        ) : (
          <div className="flex flex-col gap-1.5">
            <div>
              <span className="font-medium text-destructive">将清除</span>
              <span className="ml-2 text-muted-foreground tabular-nums">
                {`项目 ${impact.projects} · 任务 ${impact.tasks} · 素材 ${impact.assets}`}
              </span>
            </div>
            <div>
              <span className="font-medium">将匿名保留（{retainedTotal} 条）</span>
              <span className="ml-2 text-muted-foreground">资金记录按法务要求留存</span>
            </div>
          </div>
        )}

        <AlertDialogFooter>
          <AlertDialogCancel disabled={loading}>取消</AlertDialogCancel>
          <AlertDialogAction
            disabled={loading || impact === null}
            onClick={(event) => {
              event.preventDefault();
              onConfirm();
            }}
          >
            {loading ? '注销中…' : '确认注销'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
