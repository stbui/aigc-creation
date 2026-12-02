/** 项目分类管理的纯函数与外部工具入口。 */

import { z } from 'zod';

export { formatDateTime } from '~/admin-ui/components/admin';

/** 项目表单值：新建时 `ownerId` 必选，编辑时只改名称。 */
export interface ProjectFormValues {
  name: string;
  ownerId: string;
}

/**
 * 项目表单校验。`creating` 决定归属用户是否必填 —— 编辑态归属用户只读，
 * 不参与提交，校验它只会产生一个永远无法修正的错误。
 */
export function projectFormSchema({ creating }: { creating: boolean }) {
  return z
    .object({
      name: z.string().trim().min(1, '请输入项目名称').max(80, '项目名称最多 80 个字符'),
      ownerId: z.string(),
    })
    .superRefine((values, ctx) => {
      if (creating && !values.ownerId.trim()) {
        ctx.addIssue({ code: 'custom', path: ['ownerId'], message: '请选择所属用户' });
      }
    });
}

/** 表单 → 接口入参：名称去空白，归属用户仅在新建时提交。 */
export function toProjectInput(
  values: ProjectFormValues,
  creating: boolean,
): { name: string; ownerId: string } {
  return { name: values.name.trim(), ownerId: creating ? values.ownerId : '' };
}
