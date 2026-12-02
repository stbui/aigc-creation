import { zodResolver } from '@hookform/resolvers/zod';
import { useCallback, useEffect, useRef } from 'react';
import { useForm, type DefaultValues, type FieldValues, type UseFormReturn } from 'react-hook-form';
import type { ZodType } from 'zod';

import { focusFirstInvalidField } from '../components/admin/focusFirstInvalidField';

/** 后台表单实例的统一类型别名；页面只依赖它，不直连 react-hook-form。 */
export type AdminForm<T extends FieldValues = FieldValues> = UseFormReturn<T, unknown, T>;

/**
 * 后台表单的统一入口：zod schema + `zodResolver` + 提交时校验。
 *
 * 校验只在提交时全量跑一次（`mode: 'onSubmit'`）：未碰过的字段不预先标红，
 * 已报错字段的即时重校验由 react-hook-form 自己完成。schema 的输入类型与
 * 表单值同型；单位换算留给提交处的 mapper，保证「输入态」与「接口态」不混在
 * 一起。
 */
export function useZodForm<T extends FieldValues>(
  schema: ZodType<T, T>,
  defaultValues: DefaultValues<T>,
): AdminForm<T> {
  return useForm<T>({
    defaultValues,
    resolver: zodResolver(schema),
    mode: 'onSubmit',
  });
}

/**
 * 抽屉表单的实例：打开或切换到另一条记录时用最新回填值重置。
 *
 * 抽屉组件常驻在页面上（关闭时不卸载），所以不能只在挂载时取一次
 * `defaultValues`；`recordKey` 变化或抽屉重新打开时重置，关闭后残留的
 * 修改也不会被下一次打开继承。
 *
 * `values` 只在 `recordKey` / `open` 触发的那次渲染里读取，故意不进依赖：
 * 调用方每次渲染都会新建对象，把它列进依赖会把表单在每次输入后重置。
 */
export function useAdminForm<T extends FieldValues>({
  schema,
  values,
  recordKey,
  open,
}: {
  schema: ZodType<T, T>;
  values: T;
  recordKey: string;
  open: boolean;
}): AdminForm<T> {
  const form = useZodForm(schema, values as DefaultValues<T>);
  const lastKey = useRef<string | null>(null);
  const lastOpen = useRef(open);

  // 打开 / 切换记录时回填；关闭后再次打开时也重置，丢弃上次的残留草稿。
  useEffect(() => {
    if (!open) {
      lastOpen.current = false;
      return;
    }
    const reopened = !lastOpen.current;
    lastOpen.current = true;
    if (!reopened && lastKey.current === recordKey) return;
    lastKey.current = recordKey;
    form.reset(values);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, recordKey]);

  return form;
}

/**
 * 提交包装：校验 → 换算 → 落库 → 成功收尾。
 *
 * 校验失败时把焦点送到首个标红控件（只弹 toast 用户还得自己找）；只提交校验
 * 通过的 `output`，schema 的 `transform` 可以把「输入态」直接变成接口态。
 *
 * `submit` 自己不能制造 Promise —— 它会被 `onSubmit={() => void submit()}` 或
 * `<form onSubmit>` 调用，且 `FormDrawer` 的提交按钮本身就是 `type=submit`；
 * 落库成功后再由 `onDone`（通常是关闭抽屉）收尾，失败不改表单状态。
 *
 * 写钩子失败时返回 `false`（`useWriteLock` 的约定），所以 `false` 与
 * `null` / `undefined` 一样视为未落库，不触发 `onDone` —— 否则请求失败也会
 * 关掉抽屉、丢掉用户刚填的内容。
 */
export function useAdminSubmit<T extends FieldValues, R>({
  form,
  submit,
  onDone,
  onError,
}: {
  form: AdminForm<T>;
  submit: (output: T) => Promise<R | null | undefined>;
  onDone?: (result: R) => void | Promise<void>;
  /** 提交抛错时的兜底；写钩子通常已 toast 并返回 null，这条只服务直连接口的表单 */
  onError?: (error: unknown) => void;
}) {
  return useCallback(() => {
    void form.handleSubmit(
      async (output) => {
        let result: R | null | undefined;
        try {
          result = await submit(output);
        } catch (error) {
          onError?.(error);
          return;
        }
        if (result === null || result === undefined || result === false) return;
        await onDone?.(result);
      },
      () => focusFirstInvalidField(),
    )();
  }, [form, submit, onDone, onError]);
}
