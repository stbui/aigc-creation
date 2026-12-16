import {
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type ReactNode,
} from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  Baseline,
  Bold,
  Check,
  ChevronDown,
  ChevronLeft,
  CopyPlus,
  Crown,
  Download,
  Eraser,
  Frame,
  Italic,
  Layers3,
  Lock,
  Maximize2,
  MoreHorizontal,
  PaintRoller,
  PenTool,
  RotateCcw,
  Scissors,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Underline,
  Unlock,
  WandSparkles,
  Image as ImageIcon,
} from 'lucide-react';
import {
  BRAND_COLORS,
  DEFAULT_ADJUSTMENTS,
  FILTER_PRESETS,
  FONT_OPTIONS,
  SIZE_PRESETS,
} from './data';
import { ASPECT_RATIOS, LAYER_TYPE_LABELS, TRANSLATE_LANGS } from './constants';
import type { DesignEditor } from './hooks';
import type {
  DesignAdjustments,
  DesignLayer,
  LayeringResult,
  OcrItem,
  VectorResult,
} from './types';

interface SelectOption {
  value: string;
  label: string;
}

interface InspectorProps {
  editor: DesignEditor;
  activeTool: string;
  onSelectTool: (tool: string) => void;
  aiBusy: boolean;
  aiStatusText: string;
  ocrResult: { items?: OcrItem[] } | null;
  layeringResult: LayeringResult | null;
  vectorResult: VectorResult | null;
  onRunAiAction: (
    action: string,
    opts?: { prompt?: string; aspectRatio?: string; targetIsSelectedLayer?: boolean },
  ) => void;
  onRunUpscale: (scale: number) => void;
  onRunTextOcr: (lang?: string) => void;
  onApplyTextRepaint: (items: OcrItem[], edits: Record<number, string>) => void;
  onConvertOcrToTextLayers: (items: OcrItem[], edits: Record<number, string>) => void;
  onRunLayerDecompose: (count: number) => void;
  onRunVectorize: (levels: number) => void;
  onInsertVectorSvg: () => void;
  onDownloadVectorSvg: () => void;
  onExportJsonProject: () => void;
}

const cx = (...items: Array<string | false | null | undefined>) => items.filter(Boolean).join(' ');

function InspectorSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly SelectOption[];
  onChange: (value: string) => void;
}) {
  const id = useId();
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(-1);
  const open = activeIndex >= 0;
  const selectedIndex = options.findIndex((option) => option.value === value);

  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => {
      document.getElementById(`${id}-${activeIndex}`)?.scrollIntoView({ block: 'nearest' });
    });
    return () => cancelAnimationFrame(frame);
  }, [activeIndex, id, open]);

  useEffect(() => {
    if (!open) return;
    const onOutside = (event: Event) => {
      if (listRef.current?.contains(event.target as Node) || triggerRef.current?.contains(event.target as Node)) return;
      setActiveIndex(-1);
    };
    document.addEventListener('pointerdown', onOutside, true);
    document.addEventListener('focusin', onOutside, true);
    return () => {
      document.removeEventListener('pointerdown', onOutside, true);
      document.removeEventListener('focusin', onOutside, true);
    };
  }, [open]);

  const commit = (index: number) => {
    if (index !== selectedIndex) onChange(options[index].value);
    setActiveIndex(-1);
    triggerRef.current?.focus({ preventScroll: true });
  };

  return (
    <div style={{ position: 'relative', minWidth: 0 }}>
      <button
        ref={triggerRef}
        type="button"
        role="combobox"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-activedescendant={open ? `${id}-${activeIndex}` : undefined}
        className="designStudio_inspectorSelect designStudio_inspectorSelectTrigger"
        onClick={() => setActiveIndex(open ? -1 : Math.max(0, selectedIndex))}
        onKeyDown={(event) => {
          const key = event.key;
          if (key !== 'Escape' || open) {
            event.stopPropagation();
            if (key === 'Tab') {
              setActiveIndex(-1);
              return;
            }
            if (['ArrowDown', 'ArrowUp', 'Home', 'End', 'Enter', ' ', 'Escape'].includes(key)) {
              event.preventDefault();
              if (key === 'Escape') {
                setActiveIndex(-1);
                return;
              }
              if (key === 'Home') {
                setActiveIndex(0);
                return;
              }
              if (key === 'End') {
                setActiveIndex(options.length - 1);
                return;
              }
              if (!open) {
                setActiveIndex(Math.max(0, selectedIndex));
                return;
              }
              if (key === 'Enter' || key === ' ') {
                commit(activeIndex);
                return;
              }
              setActiveIndex((activeIndex + (key === 'ArrowDown' ? 1 : -1) + options.length) % options.length);
            }
          }
        }}
      >
        <span>{options[selectedIndex]?.label || '自定义字体'}</span>
        <ChevronDown size={14} aria-hidden="true" />
      </button>
      {open ? (
        <div
          ref={listRef}
          id={id}
          role="listbox"
          aria-label={label}
          onMouseDown={(event) => event.preventDefault()}
          style={{
            position: 'absolute',
            top: 'calc(100% + 5px)',
            left: 0,
            right: 0,
            zIndex: 80,
            minWidth: 138,
            padding: 5,
            borderRadius: 'var(--app-popover-radius)',
            border: '1px solid var(--app-popover-border)',
            background: 'var(--app-popover-bg)',
            color: 'var(--app-popover-text)',
            boxShadow: 'var(--app-popover-shadow)',
            overflowY: 'auto',
            overscrollBehavior: 'contain',
          }}
        >
          {options.map((option, index) => (
            <button
              key={option.value}
              type="button"
              role="option"
              tabIndex={-1}
              id={`${id}-${index}`}
              aria-selected={index === selectedIndex}
              className={`app-menu-item ${index === activeIndex ? 'active' : ''}`}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                width: '100%',
                padding: '6px 9px',
                fontSize: 13,
                cursor: 'pointer',
              }}
              onClick={() => commit(index)}
            >
              {option.label}
              {index === selectedIndex ? <Check size={14} aria-hidden="true" /> : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function ColorPicker({
  color,
  onChange,
}: {
  color: string;
  onChange: (patch: { backgroundColor?: string; backgroundColorOpacity?: number }) => void;
}) {
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const id = useId();
  const [open, setOpen] = useState(false);
  const close = () => {
    setOpen(false);
    triggerRef.current?.focus({ preventScroll: true });
  };
  const choose = (value: string | null) => {
    onChange(value ? { backgroundColor: value, backgroundColorOpacity: 100 } : { backgroundColorOpacity: 0 });
    close();
  };
  const onKey = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
    }
    event.stopPropagation();
  };
  return (
    <div className="designStudio_popoverAnchor" ref={containerRef}>
      <button
        ref={triggerRef}
        type="button"
        className="designStudio_splitColorSwatchBtn"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-label="选择背景色"
        title={`当前背景色 ${String(color).toUpperCase()}`}
        onClick={() => setOpen((value) => !value)}
        onKeyDown={open ? onKey : undefined}
      >
        <span className="designStudio_splitColorLeft" style={{ backgroundColor: color }} />
        <span className="designStudio_splitColorRightChecker" />
      </button>
      {open ? (
        <div
          id={id}
          role="dialog"
          aria-label="背景色"
          className="designStudio_colorPalettePopover"
          style={{ padding: 10, overflowY: 'auto' }}
          onKeyDown={(event) => onKey(event as unknown as React.KeyboardEvent<HTMLButtonElement>)}
          onBlur={(event) => {
            if (
              event.relatedTarget &&
              event.relatedTarget !== triggerRef.current &&
              !event.currentTarget.contains(event.relatedTarget as Node)
            ) {
              setOpen(false);
            }
          }}
        >
          <div className="designStudio_colorPopoverGrid">
            {BRAND_COLORS.colors.map((item, index) => (
              <button
                key={item.id}
                type="button"
                autoFocus={index === 0}
                className="designStudio_paletteDotBtn"
                style={{ backgroundColor: item.hex, border: '1px solid var(--app-popover-border)' }}
                aria-label={item.label}
                title={item.label}
                onClick={() => choose(item.hex)}
              />
            ))}
          </div>
          <div
            className="designStudio_colorPopoverFooter"
            style={{ borderTop: '1px solid var(--app-popover-border)' }}
          >
            <label className="designStudio_customColorPickLabel">
              <span>自选色</span>
              <input
                type="color"
                value={color}
                className="designStudio_miniNativeColor"
                onChange={(event) => onChange({ backgroundColor: event.target.value, backgroundColorOpacity: 100 })}
              />
            </label>
            <button
              type="button"
              className="designStudio_textLinkBtn"
              style={{ color: 'var(--app-popover-text)' }}
              onClick={() => choose(null)}
            >
              设透明
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

const ACTION_META: Array<{
  id: string;
  label: string;
  Icon: typeof SlidersHorizontal;
  badge?: string;
}> = [
  { id: 'crop', label: '裁剪', Icon: Frame },
  { id: 'ai_cutout', label: 'AI 抠图', Icon: Scissors },
  { id: 'tone', label: '调色', Icon: SlidersHorizontal },
  { id: 'filter', label: '滤镜', Icon: Sparkles },
  { id: 'ai_edit', label: 'AI 改图', Icon: WandSparkles, badge: 'New' },
  { id: 'ai_erase', label: 'AI 消除', Icon: Eraser },
  { id: 'ai_upscale', label: 'AI 变清晰', Icon: Sparkles },
  { id: 'ai_expand', label: 'AI 扩图', Icon: Maximize2 },
  { id: 'ai_text', label: 'AI 改字', Icon: Baseline },
  { id: 'ai_layering', label: '图文分层', Icon: Layers3 },
  { id: 'vectorize', label: '转矢量', Icon: PenTool },
  { id: 'more', label: '更多', Icon: MoreHorizontal },
];

const TONE_FIELDS: Array<{
  key: keyof DesignAdjustments;
  label: string;
  min: number;
  max: number;
  unit: string;
}> = [
  { key: 'brightness', label: '亮度', min: 40, max: 180, unit: '%' },
  { key: 'contrast', label: '对比度', min: 40, max: 180, unit: '%' },
  { key: 'saturate', label: '饱和度', min: 0, max: 200, unit: '%' },
  { key: 'hueRotate', label: '色相', min: -180, max: 180, unit: '°' },
  { key: 'sepia', label: '暖色调', min: 0, max: 100, unit: '%' },
  { key: 'blur', label: '柔和模糊', min: 0, max: 16, unit: 'px' },
];

function SliderRow({
  label,
  min,
  max,
  step = 1,
  value,
  onChange,
  display,
  input,
  ariaLabel,
  percentBase,
}: {
  label: ReactNode;
  min: number;
  max: number;
  step?: number;
  value: number;
  onChange: (value: number) => void;
  display?: ReactNode;
  input?: boolean;
  ariaLabel?: string;
  percentBase?: { offset: number; span: number };
}) {
  const pct = percentBase
    ? Math.max(0, Math.min(100, ((value - percentBase.offset) / percentBase.span) * 100))
    : Math.max(0, Math.min(100, ((value - min) / Math.max(1, max - min)) * 100));
  return (
    <div className="designStudio_sliderRow">
      {label}
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        style={{ ['--slider-pct' as string]: `${pct}%` }}
        onChange={(event) => onChange(Number(event.target.value))}
        className="designStudio_sliderInput"
        aria-label={ariaLabel}
      />
      {input ? (
        <input
          type="number"
          min={0}
          max={100}
          value={Math.round(value)}
          onChange={(event) => onChange(Math.max(0, Math.min(100, Number(event.target.value) || 0)))}
          className="designStudio_sliderValInput"
          aria-label={ariaLabel}
        />
      ) : (
        <span className="designStudio_sliderVal">{display}</span>
      )}
    </div>
  );
}

export function Inspector(props: InspectorProps) {
  const {
    editor,
    activeTool,
    onSelectTool,
    aiBusy,
    aiStatusText,
    ocrResult,
    layeringResult,
    vectorResult,
    onRunAiAction,
    onRunUpscale,
    onRunTextOcr,
    onApplyTextRepaint,
    onConvertOcrToTextLayers,
    onRunLayerDecompose,
    onRunVectorize,
    onInsertVectorSvg,
    onDownloadVectorSvg,
    onExportJsonProject,
  } = props;
  const {
    activeBoard: artboard,
    selectedLayer,
    setSelectedLayerId,
    updateArtboard,
    updateLayer,
    duplicateLayer,
    deleteLayer,
    moveLayerOrder,
    duplicateBoard,
    deleteBoard,
    boards,
    resetBoard,
    hasCopiedStyle,
    copyOrApplyBoardStyle,
    resizeBoard,
    flipBackground,
    uploadBackgroundImage,
    removeBackgroundImage,
    startCrop,
    startBrushMask,
    setMaskBrushSize,
    showToast,
  } = editor;

  const [sizePanel, setSizePanel] = useState<'' | 'resize' | 'extend'>('');
  const [draftW, setDraftW] = useState(artboard?.width || 1242);
  const [draftH, setDraftH] = useState(artboard?.height || 2208);
  const [syncResize, setSyncResize] = useState(true);
  const [extendRatio, setExtendRatio] = useState('16:9');
  const [editPrompt, setEditPrompt] = useState('');
  const [erasePrompt, setErasePrompt] = useState('');
  const [expandPrompt, setExpandPrompt] = useState('');
  const [expandRatio, setExpandRatio] = useState('16:9');
  const [upscaleScale, setUpscaleScale] = useState(2);
  const [layerCount, setLayerCount] = useState(4);
  const [vectorLevels, setVectorLevels] = useState(6);
  const [ocrEdits, setOcrEdits] = useState<Record<number, string>>({});
  const [translateLang, setTranslateLang] = useState('en');
  const bgInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setDraftW(artboard?.width || 1242);
    setDraftH(artboard?.height || 2208);
  }, [artboard?.id, artboard?.width, artboard?.height]);

  useEffect(() => {
    if (Array.isArray(ocrResult?.items)) {
      const next: Record<number, string> = {};
      ocrResult.items.forEach((item, index) => {
        next[index] = item.translatedText || item.text || '';
      });
      setOcrEdits(next);
    }
  }, [ocrResult]);

  const adjustments: DesignAdjustments = selectedLayer
    ? selectedLayer.adjustments || DEFAULT_ADJUSTMENTS
    : artboard?.adjustments || DEFAULT_ADJUSTMENTS;
  const filterPreset = selectedLayer
    ? selectedLayer.filterPreset || 'original'
    : artboard?.filterPreset || 'original';

  const patchAdjustments = (patch: Partial<DesignAdjustments>) => {
    const next = { ...DEFAULT_ADJUSTMENTS, ...adjustments, ...patch };
    if (selectedLayer) updateLayer(selectedLayer.id, { adjustments: next });
    else updateArtboard({ adjustments: next });
  };

  const selectTool = (id: string) => {
    if (id === 'crop') {
      startCrop();
      onSelectTool('');
      return;
    }
    onSelectTool(activeTool === id ? '' : id);
  };

  const items = Array.isArray(ocrResult?.items) ? ocrResult!.items! : [];

  const renderToolPanel = (): ReactNode => {
    if (!activeTool) return null;
    if (activeTool === 'tone') {
      return (
        <div className="designStudio_subPanelCard">
          <div className="designStudio_subPanelHeader">
            <span>调色参数</span>
            <button
              type="button"
              className="designStudio_textLinkBtn"
              onClick={() => {
                if (selectedLayer)
                  updateLayer(selectedLayer.id, { adjustments: { ...DEFAULT_ADJUSTMENTS }, filterPreset: 'original' });
                else updateArtboard({ adjustments: { ...DEFAULT_ADJUSTMENTS }, filterPreset: 'original' });
              }}
            >
              重置
            </button>
          </div>
          {TONE_FIELDS.map((field) => {
            const value = Number(adjustments[field.key] ?? DEFAULT_ADJUSTMENTS[field.key]);
            return (
              <SliderRow
                key={field.key}
                label={<span className="designStudio_sliderLabel">{field.label}</span>}
                min={field.min}
                max={field.max}
                value={value}
                display={`${value}${field.unit}`}
                onChange={(next) => patchAdjustments({ [field.key]: next })}
              />
            );
          })}
        </div>
      );
    }
    if (activeTool === 'filter') {
      return (
        <div className="designStudio_subPanelCard">
          <div className="designStudio_subPanelHeader">
            <span>一键滤镜预设</span>
          </div>
          <div className="designStudio_filterGrid">
            {FILTER_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className={cx(
                  'designStudio_filterChipBtn',
                  filterPreset === preset.id && 'designStudio_filterChipBtnActive',
                )}
                onClick={() => {
                  const patch = { filterPreset: preset.id, adjustments: { ...preset.adjustments } };
                  if (selectedLayer) updateLayer(selectedLayer.id, patch);
                  else updateArtboard(patch);
                }}
              >
                <span className="designStudio_filterSwatch" style={{ background: preset.previewBg }} />
                <span>{preset.label}</span>
              </button>
            ))}
          </div>
        </div>
      );
    }
    if (activeTool === 'ai_cutout') {
      return (
        <div className="designStudio_subPanelCard">
          <p className="designStudio_inspectorHint">
            精准识别主体轮廓并剥离背景，输出透明 PNG 插入画布。
          </p>
          <button
            type="button"
            disabled={aiBusy}
            className="designStudio_inspectorPrimaryBtn"
            onClick={() => onRunAiAction('ai_cutout', { targetIsSelectedLayer: !!selectedLayer?.src })}
          >
            <Scissors size={14} />
            <span>{aiBusy ? '正在抠图...' : '一键 AI 抠出主体'}</span>
          </button>
        </div>
      );
    }
    if (activeTool === 'ai_edit') {
      return (
        <div className="designStudio_subPanelCard">
          <textarea
            rows={3}
            value={editPrompt}
            onChange={(event) => setEditPrompt(event.target.value)}
            placeholder="例如：把背景换成金色夕阳海面，保持主体和字体构图不变"
            className="designStudio_inspectorTextarea"
          />
          <div className="designStudio_subPanelBtnRow">
            <button
              type="button"
              className="designStudio_inspectorSecondaryBtn"
              onClick={() => startBrushMask('ai_edit', editPrompt)}
            >
              涂抹局部区域
            </button>
            <button
              type="button"
              disabled={aiBusy}
              className="designStudio_inspectorPrimaryBtn"
              onClick={() => onRunAiAction('ai_edit', { prompt: editPrompt })}
            >
              <Sparkles size={14} />
              <span>{aiBusy ? '生成中...' : '立即 AI 改图'}</span>
            </button>
          </div>
        </div>
      );
    }
    if (activeTool === 'ai_erase') {
      return (
        <div className="designStudio_subPanelCard">
          <p className="designStudio_inspectorHint">
            可在画布涂抹需要去除的杂物/水印，或直接文字描述消除对象。
          </p>
          <input
            type="text"
            value={erasePrompt}
            onChange={(event) => setErasePrompt(event.target.value)}
            placeholder="可选：描述要消除的内容（如：右下角水印）"
            className="designStudio_inspectorInput"
          />
          <div className="designStudio_subPanelBtnRow">
            <button
              type="button"
              className="designStudio_inspectorSecondaryBtn"
              onClick={() => startBrushMask('ai_erase', erasePrompt)}
            >
              进入画笔涂抹
            </button>
            <button
              type="button"
              disabled={aiBusy || !erasePrompt.trim()}
              className="designStudio_inspectorPrimaryBtn"
              onClick={() => onRunAiAction('ai_erase', { prompt: erasePrompt })}
            >
              <Eraser size={14} />
              <span>{aiBusy ? '消除中...' : '一键消除'}</span>
            </button>
          </div>
        </div>
      );
    }
    if (activeTool === 'ai_upscale') {
      return (
        <div className="designStudio_subPanelCard">
          <div className="designStudio_subPanelHeader">
            <span>AI 变清晰 (超分增强)</span>
          </div>
          <div className="designStudio_chipRow">
            {[2, 4].map((scale) => (
              <button
                key={scale}
                type="button"
                className={cx('designStudio_pillChip', upscaleScale === scale && 'designStudio_pillChipActive')}
                onClick={() => setUpscaleScale(scale)}
              >
                {scale}× 超清放大
              </button>
            ))}
          </div>
          <button
            type="button"
            disabled={aiBusy}
            className="designStudio_inspectorPrimaryBtn"
            onClick={() => onRunUpscale(upscaleScale)}
          >
            <Sparkles size={14} />
            <span>{aiBusy ? '放大处理中...' : `开始 ${upscaleScale}× AI 变清晰`}</span>
          </button>
        </div>
      );
    }
    if (activeTool === 'ai_expand') {
      return (
        <div className="designStudio_subPanelCard">
          <div className="designStudio_subPanelHeader">
            <span>AI 智能扩图</span>
          </div>
          <div className="designStudio_chipRow">
            {ASPECT_RATIOS.map((ratio) => (
              <button
                key={ratio}
                type="button"
                className={cx('designStudio_pillChip', expandRatio === ratio && 'designStudio_pillChipActive')}
                onClick={() => setExpandRatio(ratio)}
              >
                {ratio}
              </button>
            ))}
          </div>
          <input
            type="text"
            value={expandPrompt}
            onChange={(event) => setExpandPrompt(event.target.value)}
            placeholder="延伸场景补充描述（可选）"
            className="designStudio_inspectorInput"
          />
          <button
            type="button"
            disabled={aiBusy}
            className="designStudio_inspectorPrimaryBtn"
            onClick={() => onRunAiAction('ai_expand', { aspectRatio: expandRatio, prompt: expandPrompt })}
          >
            <Maximize2 size={14} />
            <span>{aiBusy ? '扩图中...' : `扩图至 ${expandRatio}`}</span>
          </button>
        </div>
      );
    }
    if (activeTool === 'ai_text') {
      const hasEdits = items.some((item, index) => (ocrEdits[index] ?? item.text ?? '') !== (item.text ?? ''));
      return (
        <div className="designStudio_subPanelCard">
          <p className="designStudio_inspectorHint">
            识别画面或底图上的所有文字，支持原地 AI 重绘改字或转为可拖拽编辑文字层。
          </p>
          <button
            type="button"
            disabled={aiBusy}
            className="designStudio_inspectorPrimaryBtn"
            onClick={() => onRunTextOcr('')}
          >
            <Baseline size={14} />
            <span>{aiBusy ? '识别中...' : '识别画面文字'}</span>
          </button>
          {items.length ? (
            <div className="designStudio_ocrEditList">
              {items.map((item, index) => (
                <div key={`${item.text}-${index}`} className="designStudio_ocrRow">
                  <span className="designStudio_ocrOriginal">{item.text}</span>
                  <input
                    type="text"
                    value={ocrEdits[index] ?? item.text ?? ''}
                    onChange={(event) =>
                      setOcrEdits((prev) => ({ ...prev, [index]: event.target.value }))
                    }
                    className="designStudio_inspectorInput"
                  />
                </div>
              ))}
            </div>
          ) : null}
          <div className="designStudio_subPanelBtnRow">
            <button
              type="button"
              disabled={!items.length}
              className="designStudio_inspectorSecondaryBtn"
              onClick={() => onConvertOcrToTextLayers(items, ocrEdits)}
            >
              转为文字层
            </button>
            <button
              type="button"
              disabled={!items.length || !hasEdits || aiBusy}
              className="designStudio_inspectorPrimaryBtn"
              onClick={() => onApplyTextRepaint(items, ocrEdits)}
            >
              AI 原位改字
            </button>
          </div>
        </div>
      );
    }
    if (activeTool === 'ai_layering') {
      return (
        <div className="designStudio_subPanelCard">
          <p className="designStudio_inspectorHint">
            将海报智能拆分为透明主体层、背景层与装饰元素层，支持导出 PSD 与素材包。
          </p>
          <div className="designStudio_chipRow">
            {[3, 4, 6].map((count) => (
              <button
                key={count}
                type="button"
                className={cx('designStudio_pillChip', layerCount === count && 'designStudio_pillChipActive')}
                onClick={() => setLayerCount(count)}
              >
                {count} 图层
              </button>
            ))}
          </div>
          <button
            type="button"
            disabled={aiBusy}
            className="designStudio_inspectorPrimaryBtn"
            onClick={() => onRunLayerDecompose(layerCount)}
          >
            <Layers3 size={14} />
            <span>{aiBusy ? 'AI 分层拆解中...' : '一键 AI 图文分层'}</span>
          </button>
          {layeringResult?.layers?.length ? (
            <div className="designStudio_layeringLinksRow">
              <span>已拆分 {layeringResult.layers.length} 层</span>
              {layeringResult.psdUrl ? (
                <a href={layeringResult.psdUrl} className="designStudio_textLinkBtn" download>
                  下载 PSD
                </a>
              ) : null}
              {layeringResult.zipUrl ? (
                <a href={layeringResult.zipUrl} className="designStudio_textLinkBtn" download>
                  下载 ZIP
                </a>
              ) : null}
            </div>
          ) : null}
        </div>
      );
    }
    if (activeTool === 'vectorize') {
      return (
        <div className="designStudio_subPanelCard">
          <SliderRow
            label={<span className="designStudio_sliderLabel">色阶精细度</span>}
            min={3}
            max={10}
            value={vectorLevels}
            display={vectorLevels}
            onChange={setVectorLevels}
          />
          <button
            type="button"
            disabled={aiBusy}
            className="designStudio_inspectorPrimaryBtn"
            onClick={() => onRunVectorize(vectorLevels)}
          >
            <Scissors size={14} />
            <span>生成 SVG 矢量图</span>
          </button>
          {vectorResult?.dataUrl ? (
            <div className="designStudio_vectorResultBox">
              <img src={vectorResult.dataUrl} alt="SVG 矢量预览" className="designStudio_vectorPreviewImg" />
              <div className="designStudio_subPanelBtnRow">
                <button
                  type="button"
                  className="designStudio_inspectorSecondaryBtn"
                  onClick={onInsertVectorSvg}
                >
                  插入画布
                </button>
                <button
                  type="button"
                  className="designStudio_inspectorPrimaryBtn"
                  onClick={onDownloadVectorSvg}
                >
                  <Download size={13} />
                  <span>下载 SVG</span>
                </button>
              </div>
            </div>
          ) : null}
        </div>
      );
    }
    if (activeTool === 'more') {
      return (
        <div className="designStudio_subPanelCard">
          <div className="designStudio_moreToolsStack">
            <button
              type="button"
              disabled={aiBusy}
              className="designStudio_inspectorSecondaryBtn"
              onClick={() => onRunAiAction('ai_white_bg')}
            >
              一键生成商品白底图
            </button>
            <div className="designStudio_translateRow">
              <InspectorSelect
                label="翻译目标语言"
                value={translateLang}
                options={TRANSLATE_LANGS}
                onChange={setTranslateLang}
              />
              <button
                type="button"
                disabled={aiBusy}
                className="designStudio_inspectorSecondaryBtn"
                onClick={() => onRunTextOcr(translateLang)}
              >
                AI 图片翻译
              </button>
            </div>
            <button
              type="button"
              className="designStudio_inspectorSecondaryBtn"
              onClick={onExportJsonProject}
            >
              导出工程 JSON 文件
            </button>
          </div>
        </div>
      );
    }
    return null;
  };

  const renderBoardInspector = () => (
    <aside className="designStudio_rightInspector" data-testid="design-right-inspector">
      <div className="designStudio_inspectorBoardHeader">
        <div className="designStudio_inspectorBoardTitleRow">
          <span className="designStudio_inspectorMainTitle">画板</span>
          <button type="button" className="designStudio_iconActionBtn" title="重置画板样式" onClick={resetBoard}>
            <RotateCcw size={14} />
          </button>
        </div>
        <div className="designStudio_inspectorBoardToolsRow">
          <button
            type="button"
            className={cx('designStudio_iconActionBtn', hasCopiedStyle && 'designStudio_iconActionBtnActive')}
            title={hasCopiedStyle ? '粘贴应用背景风格到当前画板' : '格式刷：复制当前背景滤镜/透明样式'}
            onClick={copyOrApplyBoardStyle}
          >
            <PaintRoller size={15} />
          </button>
          <button type="button" className="designStudio_iconActionBtn" title="复制当前画板" onClick={duplicateBoard}>
            <CopyPlus size={15} />
          </button>
          <button
            type="button"
            className="designStudio_iconActionBtn"
            title="删除画板"
            disabled={boards.length <= 1}
            onClick={() => deleteBoard(editor.activeBoardIndex)}
          >
            <Trash2 size={15} />
          </button>
        </div>
      </div>
      <div className="designStudio_inspectorScrollBody">
        {aiStatusText ? <div className="designStudio_statusPillNote">{aiStatusText}</div> : null}
        <div className="designStudio_inspectorSection">
          <div className="designStudio_sizeHeaderRow">
            <span className="designStudio_sectionMiniLabel">尺寸</span>
            <span className="designStudio_sizeReadout">
              {artboard?.width} × {artboard?.height} px
            </span>
          </div>
          <div className="designStudio_sizeBtnRow">
            <button
              type="button"
              className={cx('designStudio_sizeActionBtn', sizePanel === 'resize' && 'designStudio_sizeActionBtnActive')}
              onClick={() => setSizePanel((prev) => (prev === 'resize' ? '' : 'resize'))}
            >
              <Maximize2 size={13} />
              <span>调整尺寸</span>
            </button>
            <button
              type="button"
              className={cx('designStudio_sizeActionBtn', sizePanel === 'extend' && 'designStudio_sizeActionBtnActive')}
              onClick={() => setSizePanel((prev) => (prev === 'extend' ? '' : 'extend'))}
            >
              <Crown size={13} className="designStudio_crownGoldIcon" />
              <span>尺寸延展</span>
            </button>
          </div>
          {sizePanel === 'resize' ? (
            <div className="designStudio_subPanelCard">
              <div className="designStudio_twoInputRow">
                <label className="designStudio_compactField">
                  宽
                  <input
                    type="number"
                    min={100}
                    max={6000}
                    value={draftW}
                    onChange={(event) => setDraftW(Number(event.target.value) || 100)}
                    className="designStudio_inspectorInput"
                  />
                </label>
                <label className="designStudio_compactField">
                  高
                  <input
                    type="number"
                    min={100}
                    max={6000}
                    value={draftH}
                    onChange={(event) => setDraftH(Number(event.target.value) || 100)}
                    className="designStudio_inspectorInput"
                  />
                </label>
              </div>
              <label className="designStudio_checkLabelRow">
                <input
                  type="checkbox"
                  checked={syncResize}
                  onChange={(event) => setSyncResize(event.target.checked)}
                />
                <span>同步等比缩放图层与字号</span>
              </label>
              <div className="designStudio_chipRow">
                {SIZE_PRESETS.slice(0, 6).map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    className="designStudio_pillChip"
                    onClick={() => {
                      setDraftW(preset.width);
                      setDraftH(preset.height);
                    }}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="designStudio_inspectorPrimaryBtn"
                onClick={() => {
                  resizeBoard(draftW, draftH, syncResize);
                  setSizePanel('');
                }}
              >
                应用尺寸修改
              </button>
            </div>
          ) : null}
          {sizePanel === 'extend' ? (
            <div className="designStudio_subPanelCard">
              <div className="designStudio_subPanelHeader">
                <span>AI 智能尺寸延展</span>
              </div>
              <div className="designStudio_chipRow">
                {ASPECT_RATIOS.map((ratio) => (
                  <button
                    key={ratio}
                    type="button"
                    className={cx('designStudio_pillChip', extendRatio === ratio && 'designStudio_pillChipActive')}
                    onClick={() => setExtendRatio(ratio)}
                  >
                    {ratio}
                  </button>
                ))}
              </div>
              <button
                type="button"
                disabled={aiBusy}
                className="designStudio_inspectorPrimaryBtn"
                onClick={() => onRunAiAction('ai_size_reflow', { aspectRatio: extendRatio })}
              >
                <Sparkles size={14} />
                <span>{aiBusy ? '智能重排中...' : `延展生成 ${extendRatio} 版式`}</span>
              </button>
            </div>
          ) : null}
        </div>
        <div className="designStudio_inspectorSection">
          <div className="designStudio_sectionHeaderRow">
            <span className="designStudio_sectionMiniLabel">背景图</span>
          </div>
          <div className="designStudio_bgPreviewCard">
            {artboard?.backgroundImage ? (
              <div
                className="designStudio_bgThumbImg"
                style={{
                  backgroundColor: artboard.backgroundColor || '#ffffff',
                  backgroundImage: `url("${artboard.backgroundImage}")`,
                }}
              />
            ) : (
              <div className="designStudio_bgThumbEmpty">
                <ImageIcon size={20} />
                <span>暂无背景图</span>
              </div>
            )}
            <div className="designStudio_bgCardToolbar">
              <button type="button" className="designStudio_tinyBgToolBtn" title="水平翻转" onClick={flipBackground}>
                <ArrowLeftRight size={13} />
              </button>
              <button
                type="button"
                className="designStudio_tinyBgToolBtn"
                title="替换背景图"
                onClick={() => bgInputRef.current?.click()}
              >
                <ImageIcon size={13} />
              </button>
              <button
                type="button"
                className="designStudio_tinyBgToolBtn"
                title="清除背景图"
                onClick={removeBackgroundImage}
              >
                <Trash2 size={13} />
              </button>
            </div>
            <button
              type="button"
              className="designStudio_bgQuickAiFloatBtn"
              title="AI 改图 / 图文分层"
              onClick={() => onSelectTool(activeTool === 'ai_edit' ? '' : 'ai_edit')}
            >
              <Sparkles size={13} />
            </button>
          </div>
          <input
            ref={bgInputRef}
            type="file"
            accept="image/*"
            className="designStudio_hiddenInput"
            onChange={(event: ChangeEvent<HTMLInputElement>) => {
              const file = event.target.files?.[0];
              event.target.value = '';
              if (file) uploadBackgroundImage(file);
            }}
          />
          <div className="designStudio_toolActionMatrix" data-testid="design-action-matrix">
            {ACTION_META.map(({ id, label, Icon, badge }) => (
              <button
                key={id}
                type="button"
                data-action-id={id}
                className={cx('designStudio_actionTileWrap', activeTool === id && 'designStudio_actionTileWrapActive')}
                onClick={() => selectTool(id)}
              >
                <span className="designStudio_actionIconBox">
                  {badge ? <span className="designStudio_tileNewBadge">{badge}</span> : null}
                  <Icon size={17} strokeWidth={1.75} />
                </span>
                <span className="designStudio_actionTileLabel">{label}</span>
              </button>
            ))}
          </div>
          {renderToolPanel()}
          <SliderRow
            label={<span className="designStudio_sliderLabel">不透明度</span>}
            min={0}
            max={100}
            value={artboard?.backgroundImageOpacity ?? 100}
            input
            ariaLabel="背景图不透明度"
            onChange={(value) => updateArtboard({ backgroundImageOpacity: value })}
          />
        </div>
        <div className="designStudio_inspectorSection">
          <div className="designStudio_bgColorHeaderRow">
            <span className="designStudio_sectionMiniLabel">背景色</span>
            <ColorPicker
              color={artboard?.backgroundColor || '#ffffff'}
              onChange={(patch) => updateArtboard(patch)}
            />
          </div>
          <SliderRow
            label={<span className="designStudio_sliderLabel">不透明度</span>}
            min={0}
            max={100}
            value={artboard?.backgroundColorOpacity ?? 0}
            input
            ariaLabel="背景色不透明度"
            onChange={(value) => updateArtboard({ backgroundColorOpacity: value })}
          />
        </div>
      </div>
    </aside>
  );

  const renderLayerInspector = (layer: DesignLayer) => {
    const layerActions = ACTION_META.filter((item) => item.id !== 'crop').slice(0, 8);
    return (
      <aside className="designStudio_rightInspector">
        <div className="designStudio_inspectorHeaderRow">
          <button type="button" className="designStudio_backBoardBtn" onClick={() => setSelectedLayerId('')}>
            <ChevronLeft size={15} />
            <span>{LAYER_TYPE_LABELS[layer.type]}</span>
          </button>
          <div className="designStudio_inspectorTopActions">
            <button
              type="button"
              className="designStudio_iconActionBtn"
              title={layer.locked ? '解锁图层' : '锁定图层'}
              onClick={() => updateLayer(layer.id, { locked: !layer.locked })}
            >
              {layer.locked ? <Unlock size={15} /> : <Lock size={15} />}
            </button>
            <button
              type="button"
              className="designStudio_iconActionBtn"
              title="复制图层"
              onClick={() => duplicateLayer(layer.id)}
            >
              <CopyPlus size={15} />
            </button>
            <button
              type="button"
              className="designStudio_iconActionBtn"
              title="删除图层"
              onClick={() => deleteLayer(layer.id)}
            >
              <Trash2 size={15} />
            </button>
          </div>
        </div>
        <div className="designStudio_inspectorScrollBody">
          {aiStatusText ? <div className="designStudio_statusPillNote">{aiStatusText}</div> : null}
          {layer.type === 'text' ? (
            <>
              <div className="designStudio_inspectorSection">
                <div className="designStudio_inspectorSectionHeader">
                  <span className="designStudio_sectionMiniLabel">文本内容</span>
                </div>
                <textarea
                  rows={3}
                  value={layer.text}
                  onChange={(event) => updateLayer(layer.id, { text: event.target.value })}
                  className="designStudio_inspectorTextarea"
                />
              </div>
              <div className="designStudio_inspectorSection">
                <div className="designStudio_inspectorSectionHeader">
                  <span className="designStudio_sectionMiniLabel">字体与排版</span>
                </div>
                <InspectorSelect
                  label="字体"
                  value={layer.fontFamily}
                  options={FONT_OPTIONS.map((font) => ({ value: font.value, label: font.label }))}
                  onChange={(value) => updateLayer(layer.id, { fontFamily: value })}
                />
                <div className="designStudio_twoInputRow">
                  <label className="designStudio_compactField">
                    字号
                    <input
                      type="number"
                      min={10}
                      max={400}
                      value={layer.fontSize}
                      onChange={(event) =>
                        updateLayer(layer.id, { fontSize: Number(event.target.value) || 24 })
                      }
                      className="designStudio_inspectorInput"
                    />
                  </label>
                  <label className="designStudio_compactField">
                    颜色
                    <input
                      type="color"
                      value={layer.color || '#18181b'}
                      onChange={(event) => updateLayer(layer.id, { color: event.target.value })}
                      className="designStudio_colorInputBox"
                    />
                  </label>
                </div>
                <div className="designStudio_toolIconBar">
                  <button
                    type="button"
                    className={cx('designStudio_toolIconChip', layer.fontWeight >= 700 && 'designStudio_toolIconChipActive')}
                    title="加粗"
                    onClick={() => updateLayer(layer.id, { fontWeight: layer.fontWeight >= 700 ? 400 : 700 })}
                  >
                    <Bold size={14} />
                  </button>
                  <button
                    type="button"
                    className={cx('designStudio_toolIconChip', layer.fontStyle === 'italic' && 'designStudio_toolIconChipActive')}
                    title="斜体"
                    onClick={() => updateLayer(layer.id, { fontStyle: layer.fontStyle === 'italic' ? 'normal' : 'italic' })}
                  >
                    <Italic size={14} />
                  </button>
                  <button
                    type="button"
                    className={cx(
                      'designStudio_toolIconChip',
                      layer.textDecoration === 'underline' && 'designStudio_toolIconChipActive',
                    )}
                    title="下划线"
                    onClick={() =>
                      updateLayer(layer.id, {
                        textDecoration: layer.textDecoration === 'underline' ? 'none' : 'underline',
                      })
                    }
                  >
                    <Underline size={14} />
                  </button>
                  <button
                    type="button"
                    className={cx('designStudio_toolIconChip', layer.textAlign === 'left' && 'designStudio_toolIconChipActive')}
                    title="左对齐"
                    onClick={() => updateLayer(layer.id, { textAlign: 'left' })}
                  >
                    <AlignLeft size={14} />
                  </button>
                  <button
                    type="button"
                    className={cx('designStudio_toolIconChip', layer.textAlign === 'center' && 'designStudio_toolIconChipActive')}
                    title="居中"
                    onClick={() => updateLayer(layer.id, { textAlign: 'center' })}
                  >
                    <AlignCenter size={14} />
                  </button>
                  <button
                    type="button"
                    className={cx('designStudio_toolIconChip', layer.textAlign === 'right' && 'designStudio_toolIconChipActive')}
                    title="右对齐"
                    onClick={() => updateLayer(layer.id, { textAlign: 'right' })}
                  >
                    <AlignRight size={14} />
                  </button>
                </div>
                <div className="designStudio_segmentedRow">
                  <button
                    type="button"
                    className={cx('designStudio_segBtn', layer.writingMode !== 'vertical-rl' && 'designStudio_segBtnActive')}
                    onClick={() => updateLayer(layer.id, { writingMode: 'horizontal-tb' })}
                  >
                    横排文字
                  </button>
                  <button
                    type="button"
                    className={cx('designStudio_segBtn', layer.writingMode === 'vertical-rl' && 'designStudio_segBtnActive')}
                    onClick={() => updateLayer(layer.id, { writingMode: 'vertical-rl' })}
                  >
                    竖排文字
                  </button>
                </div>
                <SliderRow
                  label={<span className="designStudio_sliderLabel">字间距</span>}
                  min={-4}
                  max={40}
                  value={layer.letterSpacing || 0}
                  display={layer.letterSpacing || 0}
                  onChange={(value) => updateLayer(layer.id, { letterSpacing: value })}
                />
                <SliderRow
                  label={<span className="designStudio_sliderLabel">行高</span>}
                  min={0.9}
                  max={2.4}
                  step={0.05}
                  value={layer.lineHeight || 1.25}
                  display={layer.lineHeight || 1.25}
                  onChange={(value) => updateLayer(layer.id, { lineHeight: value })}
                />
              </div>
            </>
          ) : null}
          {layer.type === 'image' ? (
            <div className="designStudio_inspectorSection">
              <div className="designStudio_inspectorSectionHeader">
                <span className="designStudio_sectionMiniLabel">图片操作</span>
              </div>
              <div className="designStudio_toolActionMatrix">
                {layerActions.map(({ id, label, Icon, badge }) => (
                  <button
                    key={id}
                    type="button"
                    className={cx('designStudio_actionTileWrap', activeTool === id && 'designStudio_actionTileWrapActive')}
                    onClick={() => {
                      if (id === 'ai_erase') startBrushMask('ai_erase', '');
                      else selectTool(id);
                    }}
                  >
                    <span className="designStudio_actionIconBox">
                      {badge ? <span className="designStudio_tileNewBadge">{badge}</span> : null}
                      <Icon size={16} strokeWidth={1.75} />
                    </span>
                    <span className="designStudio_actionTileLabel">{label}</span>
                  </button>
                ))}
              </div>
              {renderToolPanel()}
            </div>
          ) : null}
          {layer.type === 'shape' ? (
            <div className="designStudio_inspectorSection">
              <div className="designStudio_inspectorSectionHeader">
                <span className="designStudio_sectionMiniLabel">形状外观</span>
              </div>
              <div className="designStudio_twoInputRow">
                <label className="designStudio_compactField">
                  填充色
                  <input
                    type="color"
                    value={layer.fill && layer.fill !== 'transparent' ? layer.fill : '#18181b'}
                    onChange={(event) => updateLayer(layer.id, { fill: event.target.value })}
                    className="designStudio_colorInputBox"
                  />
                </label>
                <label className="designStudio_compactField">
                  圆角
                  <input
                    type="number"
                    min={0}
                    max={999}
                    value={layer.borderRadius || 0}
                    onChange={(event) => updateLayer(layer.id, { borderRadius: Number(event.target.value) || 0 })}
                    className="designStudio_inspectorInput"
                  />
                </label>
              </div>
            </div>
          ) : null}
          <div className="designStudio_inspectorSection">
            <SliderRow
              label={<span className="designStudio_sliderLabel">不透明度</span>}
              min={0}
              max={100}
              value={Math.round((layer.opacity ?? 1) * 100)}
              input
              onChange={(value) => updateLayer(layer.id, { opacity: value / 100 })}
            />
            <div className="designStudio_subPanelBtnRow">
              <button
                type="button"
                className="designStudio_inspectorSecondaryBtn"
                onClick={() => updateLayer(layer.id, { flipX: !layer.flipX })}
              >
                <ArrowLeftRight size={13} />
                <span>水平翻转</span>
              </button>
              <button
                type="button"
                className="designStudio_inspectorSecondaryBtn"
                onClick={() => moveLayerOrder(layer.id, 'up')}
              >
                <ArrowUp size={13} />
                <span>上移</span>
              </button>
              <button
                type="button"
                className="designStudio_inspectorSecondaryBtn"
                onClick={() => moveLayerOrder(layer.id, 'down')}
              >
                <ArrowDown size={13} />
                <span>下移</span>
              </button>
            </div>
          </div>
          <div className="designStudio_inspectorSection">
            <div className="designStudio_inspectorSectionHeader">
              <span className="designStudio_sectionMiniLabel">位置与尺寸 (px)</span>
            </div>
            <div className="designStudio_fourGridInputs">
              {[
                ['X', 'x'],
                ['Y', 'y'],
                ['W', 'width'],
                ['H', 'height'],
              ].map(([label, key]) => (
                <input
                  key={key}
                  type="number"
                  min={key === 'width' || key === 'height' ? 20 : undefined}
                  value={Math.round(Number(layer[key as keyof DesignLayer]) || 0)}
                  onChange={(event) => {
                    const value = Number(event.target.value) || 0;
                    updateLayer(
                      layer.id,
                      key === 'width' || key === 'height'
                        ? { [key]: Math.max(20, value) }
                        : { [key]: value },
                    );
                  }}
                  className="designStudio_inspectorInput"
                  aria-label={label}
                />
              ))}
            </div>
          </div>
        </div>
      </aside>
    );
  };

  return selectedLayer ? renderLayerInspector(selectedLayer) : renderBoardInspector();
}
