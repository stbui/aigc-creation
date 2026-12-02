import { Controller } from 'react-hook-form';
import {
  type AdminForm,
  ControlledNumberAsStringField,
  ControlledSelectField,
  ControlledSwitchField,
  ControlledTextAreaField,
  ControlledTextField,
  FormDrawer,
  FormField,
} from './components';
import { MODALITY_OPTIONS, type PromptDraft } from './constants';
import { PromptImagesField } from './PromptImagesField';
import { promptHeading } from './utils';
import type { AdminPrompt, PromptImage } from './types';

/**
 * 提示词表单抽屉（新建 / 编辑共用）。
 *
 * 正文是主体，其余字段用于检索与归类。校验在 `promptFormSchema`，本组件只描述
 * 字段布局；配图是结构复杂的编辑器，仍用 `Controller` 手工接线。
 */
export function PromptFormDrawer({
  open,
  editing,
  form,
  busy,
  dirty,
  categories,
  onClose,
  onSubmit,
}: {
  open: boolean;
  editing: AdminPrompt | null;
  form: AdminForm<PromptDraft>;
  busy: boolean;
  dirty: boolean;
  categories: string[];
  onClose: () => void;
  onSubmit: () => void;
}) {
  return (
    <FormDrawer
      open={open}
      onClose={onClose}
      size="md"
      title={editing ? `编辑提示词 · ${promptHeading(editing)}` : '新建提示词'}
      busy={busy}
      dirty={dirty}
      submitLabel="保存"
      submitDisabled={Boolean(editing) && !dirty}
      onSubmit={onSubmit}
    >
      <ControlledTextField
        control={form.control}
        name="title"
        label="标题"
        hint="可留空；为空时列表用正文摘要辨认"
        ariaLabel="提示词标题"
        placeholder="如：电商白底主图"
        maxLength={60}
      />

      <ControlledTextField
        control={form.control}
        name="category"
        label="分类"
        hint={
          categories.length > 0
            ? `已有分类：${categories.join('、')}`
            : '自由文本，保存后会出现在筛选项里'
        }
        ariaLabel="提示词分类"
        placeholder="如：电商 / 人像 / 风景"
        maxLength={40}
      />

      <ControlledSelectField
        control={form.control}
        name="modality"
        label="适用模态"
        hint="与能力定义的产出模态同口径"
        ariaLabel="适用模态"
        options={MODALITY_OPTIONS}
      />

      <ControlledTextAreaField
        control={form.control}
        name="content"
        label="提示词内容"
        required
        hint="提交给模型的正向提示词"
        ariaLabel="提示词内容"
        rows={8}
        placeholder="描述画面主体、场景、光线、镜头、质感与风格"
        maxLength={4000}
        showCount
      />

      <ControlledTextAreaField
        control={form.control}
        name="negativePrompt"
        label="反向提示词"
        hint="可选；不希望出现的元素"
        ariaLabel="反向提示词"
        rows={3}
        placeholder="如：低清晰度、模糊、变形、水印"
        maxLength={2000}
        showCount
      />

      <ControlledTextField
        control={form.control}
        name="tags"
        label="标签"
        hint="逗号分隔，最多 8 个；用于检索与筛选"
        ariaLabel="提示词标签"
        placeholder="人像，棚拍，纯色背景"
      />

      <Controller
        control={form.control}
        name="images"
        render={({ field, fieldState }) => (
          <FormField
            label="配图"
            hint="可选；本地上传或从素材库多选，最多 9 张。配图存稳定引用，不存签名地址"
            error={fieldState.error?.message}
          >
            <PromptImagesField
              images={field.value}
              disabled={busy}
              onChange={(images: PromptImage[]) => field.onChange(images)}
            />
          </FormField>
        )}
      />

      <div className="grid grid-cols-2 items-start gap-4">
        <ControlledNumberAsStringField
          control={form.control}
          name="sortOrder"
          label="排序"
          hint="数值小的靠前"
          ariaLabel="排序"
          min={0}
        />
        <div className="pt-6">
          <ControlledSwitchField
            control={form.control}
            name="enabled"
            label="启用状态"
            ariaLabel="启用状态"
          />
        </div>
      </div>
    </FormDrawer>
  );
}
