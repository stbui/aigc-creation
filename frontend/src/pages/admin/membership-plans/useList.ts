import { useMemo } from 'react';
import { adminMembershipPlansApi, adminUserGroupsApi } from './api';
import { useAdmin, useAdminResource } from './hooks';
import { groupOptions } from './utils';

/**
 * 会员套餐列表取数。
 *
 * 套餐总量是量级个位到几十的商品目录（不是分页流水），所以走
 * `useAdminResource` 整表拉取，不建服务端分页 —— 卡片网格要一次看全才能
 * 比较价格与权益。
 *
 * 分组是**可选依赖**：`user_group.read` 与 `product.write` 是两个权限点，
 * 没有分组读权限时下拉返回空数组而不是报错，表单仍可用、只是不能改分组。
 */
export function useList() {
  const { can } = useAdmin();

  const { data, loading, error, reload } = useAdminResource(
    () => adminMembershipPlansApi.list(),
    [],
  );

  const canReadGroups = can('user_group.read');
  const groups = useAdminResource(
    () => (canReadGroups ? adminUserGroupsApi.list() : Promise.resolve([])),
    [canReadGroups],
  );

  const rows = useMemo(() => data?.items ?? [], [data]);
  const groupChoices = useMemo(() => groupOptions(groups.data ?? []), [groups.data]);

  return { rows, loading, error, groupChoices, reload };
}
