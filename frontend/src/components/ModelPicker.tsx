import { type ReactNode } from 'react';
import {
  type ModelQuoteState,
  type UseModelQuoteInputs,
  useModelQuote,
} from '../hooks/useModelQuote';
import { type PublicModelGroup } from '../lib/models';
import { Button, cn } from '../ui';
import {
  SETTINGS_GROUP,
  SETTINGS_GROUP_LABEL,
  SETTINGS_NOTE,
  SETTINGS_OPTION,
  SETTINGS_OPTION_ACTIVE,
  SETTINGS_OPTION_CARD,
  SETTINGS_OPTION_GRID,
} from './toolSettingsClasses';

/**
 * 前台模型选择器。
 *
 * 用户在这里选的是**模型分组**（名称 / 图标 / 价格），不是上游渠道或线路 ——
 * 渠道信息不出现在 C 端任何位置。选择按能力记忆（`lib/modelSelection`），
 * 建任务时由 `resolveModelKey` 读取，因此各入口的默认模型一致。
 *
 * 不可用模型仍然列出但置灰：用户需要知道「有更贵的模型，只是现在没线路」，
 * 直接隐藏会让人以为产品只有一档。
 *
 * 复用工具页高级设置的 Tailwind 分组与选项样式。
 *
 * 本组件只是渲染层：模型目录、选中项与实时报价都由 `useModelQuote` 维护。
 * 选择器在工具页挂在高级设置浮层里，浮层不展开时它不渲染 —— 需要「报价是否
 * 对应当下参数」做提交门禁的页面必须在页面层自己调用 `useModelQuote`，再把
 * 状态经 `state` 传进来，否则浮层关闭期间没有任何报价上报。
 */

export interface ModelPickerProps extends UseModelQuoteInputs {
  /**
   * 页面层已调用 `useModelQuote` 时传入，选择器复用这份状态（同一份报价，
   * 浮层开不开都在）。不传则本组件自建一份，行为与基线一致。
   */
  state?: ModelQuoteState;
  className?: string;
}

/** 价格文案：优先展示后端给的口径；固定请求价明确标成单次价 */
function priceText(model: PublicModelGroup): string {
  if (model.priceLabel) return model.priceLabel;
  if (model.displayPrice !== null) return `${model.displayPrice} 积分/次`;
  return '按渠道价格档';
}

/**
 * 自建状态 + 渲染。拆成内层组件是为了遵守 hooks 调用规则：
 * 不传 `state` 时自建一份，传了就直接用页面那份，两条路径渲染同一段 JSX。
 */
function ModelPickerView({
  candidates,
  selectedId,
  select,
  requiredInputs,
  className,
}: {
  candidates: PublicModelGroup[];
  selectedId: string;
  select: (modelId: string) => void;
  requiredInputs: readonly string[];
  className?: string;
}): ReactNode {
  if (candidates.length === 0) {
    return (
      <div
        data-slot="tool-settings-group"
        className={cn(SETTINGS_GROUP, className)}
        data-testid="model-picker"
      >
        <strong data-slot="tool-settings-group-label" className={SETTINGS_GROUP_LABEL}>
          模型
        </strong>
        <p className={SETTINGS_NOTE} data-testid="model-picker-empty">
          {requiredInputs.includes('mask')
            ? '当前没有支持遮罩重绘的模型，稍后再试。'
            : '该创作工具当前暂不可用，请稍后再试。'}
        </p>
      </div>
    );
  }

  return (
    <div
      data-slot="tool-settings-group"
      className={cn(SETTINGS_GROUP, className)}
      data-testid="model-picker"
    >
      <strong data-slot="tool-settings-group-label" className={SETTINGS_GROUP_LABEL}>
        模型
      </strong>
      <div className={SETTINGS_OPTION_GRID}>
        {candidates.map((model) => {
          const active = model.id === selectedId;
          return (
            <Button
              key={model.id}
              variant="ghost"
              data-testid="model-option"
              data-model-id={model.id}
              data-available={model.available ? 'true' : 'false'}
              className={cn(
                SETTINGS_OPTION,
                SETTINGS_OPTION_CARD,
                active && SETTINGS_OPTION_ACTIVE,
              )}
              aria-pressed={active}
              disabled={!model.available}
              title={model.description || (model.available ? model.name : '当前无可用线路')}
              onClick={() => {
                if (!model.available) return;
                select(model.id);
              }}
            >
              <strong className="max-w-full text-center text-[13px] leading-[19px] font-medium [overflow-wrap:anywhere]">
                {model.icon ? `${model.icon} ` : ''}
                {model.name}
              </strong>
              <span className="max-w-full text-center text-xs leading-4 text-[color:var(--tool-resolution-sub)] [overflow-wrap:anywhere]">
                {model.available ? priceText(model) : '暂不可用'}
              </span>
            </Button>
          );
        })}
      </div>
    </div>
  );
}

function SelfDrivenModelPicker({ className, requiredInputs, ...inputs }: ModelPickerProps) {
  const state = useModelQuote({ ...inputs, requiredInputs });
  return (
    <ModelPickerView
      candidates={state.candidates}
      selectedId={state.selectedId}
      select={state.select}
      requiredInputs={requiredInputs ?? []}
      className={className}
    />
  );
}

function InjectedModelPicker({
  state,
  requiredInputs = [],
  className,
}: {
  state: ModelQuoteState;
  requiredInputs?: readonly string[];
  className?: string;
}) {
  return (
    <ModelPickerView
      candidates={state.candidates}
      selectedId={state.selectedId}
      select={state.select}
      requiredInputs={requiredInputs}
      className={className}
    />
  );
}

export function ModelPicker(props: ModelPickerProps) {
  if (props.state) {
    return (
      <InjectedModelPicker
        state={props.state}
        requiredInputs={props.requiredInputs}
        className={props.className}
      />
    );
  }
  return <SelfDrivenModelPicker {...props} />;
}
