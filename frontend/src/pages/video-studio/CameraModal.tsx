import { useRef, type PointerEvent, type ReactNode } from 'react';
import { Check, RotateCcw, Save } from 'lucide-react';

import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Slider,
  cn,
} from './components';
import {
  CAMERA_GROUP_LABELS,
  CAMERA_OPTIONS,
  CAMERA_PRESET_LIST,
  type CameraOptionKey,
  type CameraPreset,
  type CameraState,
} from './constants';
import { clamp } from './utils';

interface CameraModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  camera: CameraState;
  onChange: (next: CameraState) => void;
  onReset: () => void;
  onSave: () => void;
}

function OptionPill({
  active,
  children,
  onClick,
}: {
  active: boolean;
  children: ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={cn(
        'inline-flex h-7 cursor-pointer items-center gap-1 rounded-[var(--radius-tag)] border px-2 text-[11px] leading-4 whitespace-nowrap transition-colors',
        active
          ? 'border-[var(--brand)] bg-[var(--brand-bg)] font-semibold text-[color:var(--brand-hover)]'
          : 'border-[var(--border)] bg-[var(--card-bg)] text-[color:var(--text-body)] hover:border-[var(--border-hover)]',
      )}
      onClick={onClick}
    >
      {active && <Check size={11} aria-hidden />}
      {children}
    </button>
  );
}

function DegreeSlider({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (next: number) => void;
}) {
  return (
    <div className="grid gap-2">
      <span className="flex items-center justify-between text-xs text-[color:var(--text-body)]">
        {label}
        <b className="font-semibold text-[color:var(--wb-text)] tabular-nums">{value}°</b>
      </span>
      <Slider
        value={[value]}
        min={min}
        max={max}
        step={1}
        thumbAriaLabel={label}
        onValueChange={([next]) => {
          if (typeof next === 'number') onChange(next);
        }}
      />
    </div>
  );
}

function applyPreset(camera: CameraState, preset: CameraPreset): CameraState {
  return {
    ...camera,
    angle: preset.values.angle,
    shot: preset.values.shot,
    focal: preset.values.focal,
    aperture: preset.values.aperture,
    movement: preset.values.movement,
    azimuth: 0,
    pitch: 0,
    bodyRotate: 0,
  };
}

/** 运镜控制（摄影机控制）弹窗：预设 / 球形轨道 / 角度 / 景别 / 焦段 / 光圈 / 运镜。 */
export function CameraModal({
  open,
  onOpenChange,
  camera,
  onChange,
  onReset,
  onSave,
}: CameraModalProps) {
  const groupKeys = Object.keys(CAMERA_OPTIONS) as CameraOptionKey[];
  const draggingRef = useRef(false);
  const updateOption = (key: CameraOptionKey, option: string) => {
    onChange({ ...camera, ...({ [key]: option } as Pick<CameraState, CameraOptionKey>) });
  };
  const activePreset = CAMERA_PRESET_LIST.find(
    (preset) =>
      preset.values.angle === camera.angle &&
      preset.values.shot === camera.shot &&
      preset.values.focal === camera.focal &&
      preset.values.aperture === camera.aperture &&
      preset.values.movement === camera.movement,
  );

  const handleSpherePointer = (event: PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const dx = (event.clientX - rect.left) / rect.width - 0.5;
    const dy = (event.clientY - rect.top) / rect.height - 0.5;
    onChange({
      ...camera,
      azimuth: Math.round(clamp(dx * 360, -180, 180)),
      pitch: Math.round(clamp(-dy * 180, -90, 90)),
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="grid max-h-[88vh] w-[min(1040px,calc(100vw-32px))] max-w-none grid-rows-[auto_minmax(0,1fr)] gap-0 overflow-hidden p-0 sm:max-w-[1040px]">
        <DialogHeader className="flex flex-row items-start justify-between gap-3 border-b border-[var(--border-soft)] px-5 py-4">
          <div className="grid gap-0.5">
            <DialogTitle className="text-base font-bold text-[color:var(--wb-text)]">
              摄影机控制
            </DialogTitle>
            <DialogDescription className="m-0 text-xs leading-4 text-[color:var(--text-desc)]">
              像摄影指导一样设定预设、轨道、机身旋转、角度、景别和运镜。
            </DialogDescription>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 gap-1 rounded-[var(--radius-control)] text-xs"
              onClick={onReset}
            >
              <RotateCcw size={13} aria-hidden />
              重置
            </Button>
            <Button
              type="button"
              size="sm"
              className="h-8 gap-1 rounded-[var(--radius-control)] text-xs"
              onClick={onSave}
            >
              <Save size={13} aria-hidden />
              保存
            </Button>
          </div>
        </DialogHeader>

        <div className="grid min-h-0 gap-3 overflow-y-auto px-5 py-4">
          {/* 预设 */}
          <div className="grid grid-cols-4 gap-2.5 max-[900px]:grid-cols-2">
            {CAMERA_PRESET_LIST.map((preset) => (
              <button
                key={preset.id}
                type="button"
                aria-pressed={activePreset?.id === preset.id}
                className={cn(
                  'grid cursor-pointer gap-0.5 rounded-[var(--radius-control)] border px-3 py-2.5 text-left transition-colors',
                  activePreset?.id === preset.id
                    ? 'border-[var(--brand)] bg-[var(--brand-bg)]'
                    : 'border-[var(--border-soft)] bg-[var(--surface)] hover:border-[var(--brand-light)]',
                )}
                onClick={() => onChange(applyPreset(camera, preset))}
              >
                <span className="text-[10px] leading-3 text-[color:var(--text-muted)]">预设</span>
                <strong className="text-xs leading-4 font-semibold text-[color:var(--wb-text)]">
                  {preset.name}
                </strong>
                <span className="text-[11px] leading-4 text-[color:var(--text-desc)]">{preset.desc}</span>
              </button>
            ))}
          </div>

          {/* 球形轨道 + 俯仰角 + 机身旋转 */}
          <div className="grid grid-cols-[1.35fr_1fr_1fr] gap-3 max-[900px]:grid-cols-1">
            <section className="rounded-[var(--radius-card)] border border-[var(--border-soft)] bg-[var(--surface)] p-3">
              <div className="flex items-center justify-between gap-2">
                <strong className="text-xs leading-4 font-semibold text-[color:var(--wb-text)]">
                  球形轨道
                </strong>
                <span className="text-[11px] text-[color:var(--text-desc)] tabular-nums">
                  正面 · 方位 {camera.azimuth}°
                </span>
              </div>
              <div className="mt-2 grid place-items-center">
                <div
                  className="relative grid size-[168px] cursor-grab touch-none place-items-center rounded-full border border-[var(--border)] bg-[radial-gradient(circle_at_50%_42%,var(--brand-bg),var(--surface))] active:cursor-grabbing"
                  role="application"
                  aria-label="球形轨道，拖动调整环绕方位和俯仰"
                  onPointerDown={(event) => {
                    draggingRef.current = true;
                    event.currentTarget.setPointerCapture(event.pointerId);
                  }}
                  onPointerMove={handleSpherePointer}
                  onPointerUp={(event) => {
                    draggingRef.current = false;
                    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
                      event.currentTarget.releasePointerCapture(event.pointerId);
                    }
                  }}
                  onPointerCancel={() => {
                    draggingRef.current = false;
                  }}
                >
                  <span className="absolute -top-0.5 text-[10px] text-[color:var(--text-muted)]">上方</span>
                  <span className="absolute -bottom-0.5 text-[10px] text-[color:var(--text-muted)]">下方</span>
                  <span className="absolute -left-1 text-[10px] text-[color:var(--text-muted)]">左侧</span>
                  <span className="absolute -right-1 text-[10px] text-[color:var(--text-muted)]">右侧</span>
                  <span className="grid size-10 place-items-center rounded-full border border-[var(--brand-light)] bg-[var(--card-bg)] text-[10px] text-[color:var(--text-muted)]">
                    主体
                  </span>
                </div>
              </div>
              <p className="m-0 mt-1 text-center text-[11px] leading-4 text-[color:var(--text-desc)]">
                上传参考图后，这里会用来锚定主体
              </p>
              <div className="mt-2.5 grid gap-2.5">
                <DegreeSlider
                  label="方位角"
                  value={camera.azimuth}
                  min={-180}
                  max={180}
                  onChange={(next) => onChange({ ...camera, azimuth: next })}
                />
                <DegreeSlider
                  label="俯仰角"
                  value={camera.pitch}
                  min={-90}
                  max={90}
                  onChange={(next) => onChange({ ...camera, pitch: next })}
                />
              </div>
              <p className="m-0 mt-1.5 text-[11px] leading-4 text-[color:var(--text-desc)]">
                拖动球体直接设定环绕方位和上下俯仰，参考图会作为主体锚点显示。
              </p>
            </section>

            <section className="grid content-start gap-2.5 rounded-[var(--radius-card)] border border-[var(--border-soft)] bg-[var(--surface)] p-3">
              <strong className="text-xs leading-4 font-semibold text-[color:var(--wb-text)]">俯仰角</strong>
              <div className="grid place-items-center py-3 text-lg font-bold text-[color:var(--wb-text)] tabular-nums">
                {camera.pitch}°
              </div>
              <Slider
                value={[camera.pitch]}
                min={-90}
                max={90}
                step={1}
                thumbAriaLabel="俯仰角"
                onValueChange={([next]) => {
                  if (typeof next === 'number') onChange({ ...camera, pitch: next });
                }}
              />
              <span className="text-[11px] text-[color:var(--text-desc)]">
                {camera.pitch === 0 ? '平视' : camera.pitch < 0 ? '向下' : '向上'}
              </span>
            </section>

            <section className="grid content-start gap-2.5 rounded-[var(--radius-card)] border border-[var(--border-soft)] bg-[var(--surface)] p-3">
              <strong className="text-xs leading-4 font-semibold text-[color:var(--wb-text)]">机身旋转</strong>
              <div className="grid place-items-center py-3 text-lg font-bold text-[color:var(--wb-text)] tabular-nums">
                {camera.bodyRotate}°
              </div>
              <Slider
                value={[camera.bodyRotate]}
                min={-180}
                max={180}
                step={1}
                thumbAriaLabel="机身旋转"
                onValueChange={([next]) => {
                  if (typeof next === 'number') onChange({ ...camera, bodyRotate: next });
                }}
              />
              <span className="text-[11px] text-[color:var(--text-desc)]">
                {camera.bodyRotate === 0 ? '水平地平线' : camera.bodyRotate > 0 ? '顺时针倾斜' : '逆时针倾斜'}
              </span>
            </section>
          </div>

          {/* 角度 / 景别 / 焦段 / 光圈 / 运镜 */}
          <div className="grid grid-cols-5 gap-2.5 max-[900px]:grid-cols-2">
            {groupKeys.map((key) => (
              <section
                key={key}
                className="grid content-start gap-1.5 rounded-[var(--radius-card)] border border-[var(--border-soft)] bg-[var(--surface)] p-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <strong className="text-xs leading-4 font-semibold text-[color:var(--wb-text)]">
                    {CAMERA_GROUP_LABELS[key]}
                  </strong>
                  <span className="text-[11px] text-[color:var(--text-desc)]">{camera[key]}</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {CAMERA_OPTIONS[key].map((option) => (
                    <OptionPill
                      key={option}
                      active={camera[key] === option}
                      onClick={() => updateOption(key, option)}
                    >
                      {option}
                    </OptionPill>
                  ))}
                </div>
              </section>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-soft)] pt-2 text-[11px] text-[color:var(--text-desc)]">
            <span className="rounded-full bg-[var(--surface)] px-2 py-0.5">
              {activePreset?.name ?? '默认摄影机'}
            </span>
            <span>保存后会追加到生成提示词和 AI 对话上下文。</span>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
