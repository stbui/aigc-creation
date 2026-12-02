/**
 * 校验失败后把焦点送到第一个标红控件。
 *
 * 只弹 toast / 只在字段下方标红，用户要自己滚动寻找错误；本函数按后台表单抽屉
 * 的固定结构（`data-testid="admin-form-drawer"`）展开所有折叠区，再滚动并聚焦
 * 第一个 `aria-invalid` 控件。
 *
 * 用 `setTimeout(0)` 而不是 `requestAnimationFrame`：React 错误状态提交在下一个
 * 宏任务之前完成，`rAF` 在 jsdom 的密集断言里可能不触发，导致「错误已出、焦点
 * 还没到」的偶发失败。
 */
export function focusFirstInvalidField(root?: ParentNode | null): void {
  const scope = root ?? document.querySelector('[data-testid="admin-form-drawer"]') ?? document;
  scope.querySelectorAll('details').forEach((details) => {
    if (details.querySelector('[aria-invalid="true"]')) details.open = true;
  });
  window.setTimeout(() => {
    const control = scope.querySelector<HTMLElement>(
      'input[aria-invalid="true"], textarea[aria-invalid="true"], select[aria-invalid="true"], button[aria-invalid="true"], [role="combobox"][aria-invalid="true"]',
    );
    if (!control) return;
    control.scrollIntoView({ block: 'center' });
    control.focus({ preventScroll: true });
  }, 0);
}
