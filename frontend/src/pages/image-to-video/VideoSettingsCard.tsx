import { AlertCircle } from 'lucide-react';

import type { PublicModelGroup } from './components';
import { Alert, AlertDescription, ModelPicker, PillOptions, Skeleton, ToolCard } from './components';
import {
  PROMPT_MAX_LENGTH,
  PROMPT_PARAM_KEY,
  type CapabilityDef,
  type CapabilityRuntime,
} from './constants';
import {
  videoEnumParams,
  videoTextParams,
  type VideoParamValues,
} from './utils';

interface VideoSettingsCardProps {
  definition: CapabilityDef | null;
  loading: boolean;
  error: string | null;
  runtime?: CapabilityRuntime;
  values: VideoParamValues;
  onChange: (key: string, value: string) => void;
  onModelChange: (model: PublicModelGroup | null) => void;
  onQuoteChange: (credits: number | null) => void;
}

/** 加载骨架：三条强弱不一的占位，模拟「文本域 + 两组参数」的实际高度 */
const SKELETON_LINE = 'block h-[46px] rounded-[var(--radius-control)]';
const SKELETON_SHORT = 'max-[640px]:w-full w-[68%] h-[30px]';

/**
 * 视频创作卡：动态描述 + 能力参数 + 模型/实时报价。
 *
 * 参数结构完全按 `/capabilities` 的 `params` 渲染，不在页面写死
 * 「6 秒 / 10 秒 / 720P / 1080P」等厂商枚举。这样后台调整参数或模型报价时，
 * 页面无需跟着改代码。
 *
 * 2026-11-30 页面样式表删除：加载骨架改用 shadcn `Skeleton`，参数加载失败与
 * 「暂无可用线路」两条提示改用 `Alert`（`variant="destructive"` / 默认），
 * 文本域与参数行改用下方 Tailwind 类串。视觉与已删除的 `image-to-video/style.css`
 * 逐条对应，字号 / 行高 / 颜色仍取同一批令牌。
 */
export function VideoSettingsCard({
  definition,
  loading,
  error,
  runtime,
  values,
  onChange,
  onModelChange,
  onQuoteChange,
}: VideoSettingsCardProps) {
  const unavailable = runtime && runtime.effective !== 'remote' ? runtime : null;
  const params = definition?.params ?? [];
  const textParams = videoTextParams(params);
  const enumParams = videoEnumParams(params);

  return (
    <ToolCard title="视频设置" className="gap-[15px] [&_.pk-resolution-option]:h-[54px]">
      {loading && (
        <div className="grid gap-2.5" aria-live="polite">
          <Skeleton className={SKELETON_LINE} />
          <Skeleton className={`${SKELETON_LINE} ${SKELETON_SHORT}`} />
          <Skeleton className={SKELETON_LINE} />
        </div>
      )}

      {error && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden />
          <AlertDescription>视频参数加载失败：{error}</AlertDescription>
        </Alert>
      )}

      {unavailable && (
        <Alert className="border-[var(--tool-border-brand-2)] bg-[var(--brand-bg)] text-[color:var(--brand-hover)]">
          <AlertCircle aria-hidden />
          <AlertDescription className="gap-0.5 text-[color:var(--text-body)]">
            <strong className="text-xs font-bold text-[color:var(--brand-hover)]">
              当前暂无可用模型线路
            </strong>
            <span>{unavailable.reason || '提交入口已暂时关闭，请稍后再试。'}</span>
          </AlertDescription>
        </Alert>
      )}

      {!loading && !error && definition && (
        <>
          {textParams.map((param) => {
            const isPrompt = param.key === PROMPT_PARAM_KEY;
            return (
              <label
                className="grid gap-1.75"
                key={param.key}
                htmlFor={`video-param-${param.key}`}
              >
                <span className="text-[13px] leading-5 font-semibold text-[color:var(--wb-text)]">
                  {param.label}
                </span>
                <textarea
                  id={`video-param-${param.key}`}
                  value={values[param.key] ?? ''}
                  maxLength={param.maxLength ?? (isPrompt ? PROMPT_MAX_LENGTH : undefined)}
                  placeholder={param.placeholder}
                  rows={isPrompt ? 4 : 3}
                  className="box-border min-h-[86px] w-full resize-y rounded-[var(--radius-control)] border border-[var(--border)] bg-[var(--card-bg)] px-2.75 py-2.5 font-[inherit] text-[13px] leading-5 text-[color:var(--wb-text)] outline-none placeholder:text-[color:var(--text-muted)] focus:border-[var(--brand-light)] focus:shadow-[0_0_0_3px_rgba(85,70,216,0.08)]"
                  onChange={(event) => onChange(param.key, event.target.value)}
                />
                {param.help && (
                  <small className="text-xs leading-[17px] text-[color:var(--text-desc)]">
                    {param.help}
                  </small>
                )}
              </label>
            );
          })}

          {enumParams.map((param) => (
            <div className="grid gap-2" key={param.key}>
              <div className="flex items-baseline justify-between gap-2 max-[640px]:flex-col max-[640px]:items-start">
                <strong className="text-[13px] leading-5 font-semibold text-[color:var(--wb-text)]">
                  {param.label}
                </strong>
                {param.help && (
                  <span className="text-xs leading-[17px] text-[color:var(--text-desc)] max-[640px]:text-left">
                    {param.help}
                  </span>
                )}
              </div>
              <PillOptions
                options={(param.options ?? []).map((option) => ({
                  value: String(option.value),
                  label: option.label,
                }))}
                value={values[param.key] ?? ''}
                onChange={(value) => onChange(param.key, value)}
                ariaLabel={param.label}
              />
            </div>
          ))}

          <div className="border-t border-[var(--border-soft)] pt-3.5">
            <ModelPicker
              capability={definition.id}
              options={values}
              onModelChange={onModelChange}
              onQuoteChange={onQuoteChange}
            />
          </div>
        </>
      )}

      {!loading && !error && !definition && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden />
          <AlertDescription>能力清单中未找到图生视频配置，请稍后刷新重试。</AlertDescription>
        </Alert>
      )}
    </ToolCard>
  );
}