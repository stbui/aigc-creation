import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type ReactNode,
} from 'react';
import {
  Camera,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Crown,
  FolderOpen,
  Image as ImageIcon,
  Layers,
  LayoutTemplate,
  Plus,
  Save,
  Search,
  Shapes,
  Sparkles,
  Trash2,
  Type as TypeIcon,
  Upload,
  Wallpaper,
  WandSparkles,
  X,
} from 'lucide-react';
import {
  BACKGROUND_PRESETS,
  TEMPLATES,
  TEXT_PRESETS,
  VECTOR_ASSETS,
} from './data';
import {
  RATIO_FILTERS,
  RAIL_ITEMS,
  SHAPE_PRESETS,
  TEMPLATE_CATEGORIES,
  type DesignToolId,
} from './constants';
import type {
  BackgroundPreset,
  DesignBoard,
  DesignLayer,
  DesignTemplate,
  SavedDraft,
  ShapePreset,
  TextPreset,
  VectorAsset,
} from './types';
import {
  compactDimensions,
  svgToDataUrl,
  templateCategories,
  templateDimensions,
  templateMatchesRatio,
} from './utils';

const cx = (...items: Array<string | false | null | undefined>) => items.filter(Boolean).join(' ');

const RAIL_ICONS: Record<string, typeof Plus> = {
  add: Plus,
  templates: LayoutTemplate,
  elements: Shapes,
  text: TypeIcon,
  photos: ImageIcon,
  background: Wallpaper,
  magic: Sparkles,
  mine: FolderOpen,
};

function useElementWidth<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [width, setWidth] = useState(123);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const measure = () => {
      const value = node.getBoundingClientRect().width;
      if (value > 40) setWidth(value);
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

export function TemplateThumb({
  template,
  compact = false,
  cardWidth,
}: {
  template: DesignTemplate;
  compact?: boolean;
  cardWidth?: number;
}) {
  const width = Number(template.width) || 1242;
  const height = Number(template.height) || 2208;
  const [canvasRef, measuredWidth] = useElementWidth<HTMLDivElement>();
  const [imageState, setImageState] = useState<'loading' | 'ready' | 'failed'>(
    template.backgroundImage ? 'loading' : 'ready',
  );
  useEffect(() => {
    setImageState(template.backgroundImage ? 'loading' : 'ready');
  }, [template.backgroundImage]);
  const scale = (cardWidth ?? measuredWidth) / Math.max(1, width);
  return (
    <div
      ref={canvasRef}
      className="designStudio_templateThumbCanvas"
      style={{ aspectRatio: `${width} / ${height}`, height: compact ? '100%' : 'auto' }}
      aria-busy={imageState === 'loading'}
    >
      {template.backgroundImage ? (
        <img
          src={template.backgroundImage}
          alt=""
          loading="lazy"
          decoding="async"
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
          onLoad={() => setImageState('ready')}
          onError={() => setImageState('failed')}
        />
      ) : null}
      {imageState === 'loading' ? <span className="designStudio_templateThumbLoading" /> : null}
      {imageState === 'failed' ? (
        <span className="designStudio_templateThumbFailed">预览暂不可用</span>
      ) : null}
      <div
        className="designStudio_templateThumbInner"
        aria-hidden={imageState !== 'ready'}
        style={{
          visibility: imageState === 'ready' ? 'visible' : 'hidden',
          width,
          height,
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
          pointerEvents: 'none',
          backgroundColor: template.backgroundColor || '#ffffff',
        }}
      >
        {(template.layers || []).map((layer) =>
          layer.visible === false ? null : (
            <TemplateThumbLayer key={layer.id} layer={layer} />
          ),
        )}
      </div>
      {template.badge ? (
        <>
          <span className="designStudio_templateCrownCorner" />
          <span className="designStudio_templateCrownDot">
            <Crown size={compact ? 9 : 10} />
          </span>
        </>
      ) : null}
    </div>
  );
}

function TemplateThumbLayer({ layer }: { layer: DesignLayer }) {
  const style: React.CSSProperties = {
    position: 'absolute',
    left: layer.x,
    top: layer.y,
    width: layer.width,
    height: layer.height,
    transform: `rotate(${layer.rotation || 0}deg) scale(${layer.flipX ? -1 : 1}, ${layer.flipY ? -1 : 1})`,
    opacity: layer.opacity ?? 1,
    pointerEvents: 'none',
  };
  if (layer.type === 'shape') {
    return (
      <div
        style={{
          ...style,
          backgroundColor: layer.fill,
          border: layer.stroke && layer.strokeWidth ? `${layer.strokeWidth}px solid ${layer.stroke}` : undefined,
          borderRadius: layer.shapeKind === 'circle' ? '9999px' : layer.borderRadius,
          boxSizing: 'border-box',
        }}
      />
    );
  }
  if (layer.type === 'image') {
    return (
      <img
        src={layer.src}
        alt=""
        style={{
          ...style,
          objectFit: (layer.objectFit as React.CSSProperties['objectFit']) || 'contain',
          borderRadius: layer.borderRadius,
        }}
      />
    );
  }
  return (
    <div
      style={{
        ...style,
        display: 'flex',
        alignItems: 'center',
        justifyContent:
          layer.textAlign === 'left' ? 'flex-start' : layer.textAlign === 'right' ? 'flex-end' : 'center',
        fontFamily: layer.fontFamily,
        fontSize: layer.fontSize,
        fontWeight: layer.fontWeight,
        fontStyle: layer.fontStyle,
        textDecoration: layer.textDecoration,
        color: layer.color,
        backgroundColor: layer.backgroundColor && layer.backgroundColor !== 'transparent' ? layer.backgroundColor : 'transparent',
        borderRadius: layer.borderRadius,
        padding: `${layer.paddingY || 0}px ${layer.paddingX || 0}px`,
        textAlign: (layer.textAlign as React.CSSProperties['textAlign']) || 'center',
        writingMode: layer.writingMode as React.CSSProperties['writingMode'],
        letterSpacing: layer.letterSpacing,
        lineHeight: layer.lineHeight,
        overflow: 'hidden',
        whiteSpace: 'pre-wrap',
        wordBreak: 'break-word',
        boxSizing: 'border-box',
      }}
    >
      {layer.text}
    </div>
  );
}

interface ResourceDrawerProps {
  activeTab: DesignToolId;
  onChangeTab: (tab: DesignToolId) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  activeTemplateId?: string;
  activeSeriesId: string;
  onSelectTemplate: (template: DesignTemplate) => void;
  onAddTextPreset: (preset: TextPreset) => void;
  onAddShapeLayer: (preset: ShapePreset) => void;
  onAddAssetElement: (asset: VectorAsset & { src: string }) => void;
  onAddImageFile: (src: string, name?: string, width?: number, height?: number) => void;
  onApplyBackgroundPreset: (preset: BackgroundPreset) => void;
  onUploadBackgroundImage: (file: File) => void;
  onStartLayeringFromFile: (file: File) => void;
  onAiMagicGenerate: (input: { prompt: string; target: 'background' | 'layer' }) => void;
  aiBusy: boolean;
  savedDrafts: SavedDraft[];
  onSaveCurrentDraft: () => void;
  onLoadSavedDraft: (draft: SavedDraft) => void;
  onDeleteSavedDraft: (id: string) => void;
  onAddBlankBoard: () => void;
}

export function ResourceDrawer(props: ResourceDrawerProps) {
  const {
    activeTab,
    onChangeTab,
    collapsed,
    onToggleCollapse,
    activeTemplateId,
    activeSeriesId,
    onSelectTemplate,
    onAddTextPreset,
    onAddShapeLayer,
    onAddAssetElement,
    onAddImageFile,
    onApplyBackgroundPreset,
    onUploadBackgroundImage,
    onStartLayeringFromFile,
    onAiMagicGenerate,
    aiBusy,
    savedDrafts,
    onSaveCurrentDraft,
    onLoadSavedDraft,
    onDeleteSavedDraft,
    onAddBlankBoard,
  } = props;
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('全部');
  const [ratio, setRatio] = useState('all');
  const [showAllSeries, setShowAllSeries] = useState(false);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [gridWidth, setGridWidth] = useState(123);
  const [magicPrompt, setMagicPrompt] = useState(
    '高端商业海报背景，暖金与深绯红流光质感，中心构图，留白充足便于放标题文字',
  );
  const [magicTarget, setMagicTarget] = useState<'background' | 'layer'>('background');
  const [uploads, setUploads] = useState<Array<{ id: string; name: string; src: string }>>([]);
  const [magicOpen, setMagicOpen] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const searchFileRef = useRef<HTMLInputElement | null>(null);
  const backgroundFileRef = useRef<HTMLInputElement | null>(null);
  const categoryButtonRef = useRef<HTMLButtonElement | null>(null);
  const categoryMenuRef = useRef<HTMLDivElement | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!categoryOpen) return;
    const selected = categoryMenuRef.current?.querySelector<HTMLElement>('[aria-selected="true"]');
    selected?.focus({ preventScroll: true });
    selected?.scrollIntoView({ block: 'nearest' });
    const onOutside = (event: Event) => {
      if (
        categoryMenuRef.current?.contains(event.target as Node) ||
        categoryButtonRef.current?.contains(event.target as Node)
      )
        return;
      setCategoryOpen(false);
    };
    document.addEventListener('pointerdown', onOutside, true);
    document.addEventListener('focusin', onOutside, true);
    return () => {
      document.removeEventListener('pointerdown', onOutside, true);
      document.removeEventListener('focusin', onOutside, true);
    };
  }, [categoryOpen]);

  useEffect(() => {
    if (collapsed || activeTab !== 'templates') return;
    const measure = () => {
      const width = gridRef.current?.getBoundingClientRect().width || 0;
      if (width > 40) setGridWidth(Math.max(80, (width - 10) / 2));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    if (gridRef.current) observer.observe(gridRef.current);
    return () => observer.disconnect();
  }, [collapsed, activeTab]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { 全部: TEMPLATES.length };
    for (const item of TEMPLATE_CATEGORIES) {
      if (item === '全部') continue;
      counts[item] = TEMPLATES.filter((template) => templateCategories(template).includes(item)).length;
    }
    return counts;
  }, []);

  const seriesTemplates = useMemo(() => {
    const list = TEMPLATES.filter((template) => template.seriesId === activeSeriesId);
    return list.length >= 2 ? list : TEMPLATES.slice(0, 2);
  }, [activeSeriesId]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return TEMPLATES.filter((template) => {
      const categories = templateCategories(template);
      if (category !== '全部' && !categories.includes(category)) return false;
      if (!templateMatchesRatio(template, ratio)) return false;
      if (!query) return true;
      return `${template.title} ${categories.join(' ')} ${template.keywords || ''} ${templateDimensions(template)}`
        .toLowerCase()
        .includes(query);
    });
  }, [search, category, ratio]);

  const columns = useMemo(() => {
    const left: DesignTemplate[] = [];
    const right: DesignTemplate[] = [];
    let leftHeight = 0;
    let rightHeight = 0;
    for (const template of filtered) {
      const ratioValue = (Number(template.height) || 2208) / Math.max(1, Number(template.width) || 1242);
      if (leftHeight <= rightHeight) {
        left.push(template);
        leftHeight += ratioValue + 0.08;
      } else {
        right.push(template);
        rightHeight += ratioValue + 0.08;
      }
    }
    return [left, right];
  }, [filtered]);

  const chooseCategory = (value: string) => {
    setCategory(value);
    setCategoryOpen(false);
    if (ratio !== 'all') {
      const exists = TEMPLATES.some(
        (template) =>
          (value === '全部' || templateCategories(template).includes(value)) &&
          templateMatchesRatio(template, ratio),
      );
      if (!exists) setRatio('all');
    }
  };

  const handleFile = (event: ChangeEvent<HTMLInputElement>, purpose: 'layer' | 'background' | 'layering') => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (purpose === 'layering') {
      onStartLayeringFromFile(file);
      return;
    }
    if (purpose === 'background') {
      onUploadBackgroundImage(file);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const src = String(reader.result || '');
      if (!src) return;
      setUploads((prev) => [{ id: `up_${Date.now()}`, name: file.name, src }, ...prev.slice(0, 11)]);
      onAddImageFile(src, file.name);
    };
    reader.readAsDataURL(file);
  };

  const isActiveRail = (id: Exclude<DesignToolId, 'ai_text'>) =>
    activeTab === id && !collapsed;

  return (
    <div className="designStudio_leftShell">
      <nav className="designStudio_verticalRail" aria-label="设计工具导航">
        {RAIL_ITEMS.map((item) => {
          const Icon = RAIL_ICONS[item.id] || Plus;
          return (
            <button
              key={item.id}
              type="button"
              data-rail-tab={item.id}
              className={cx('designStudio_railBtn', isActiveRail(item.id) && 'designStudio_railBtnActive')}
              onClick={() => {
                if (activeTab === item.id && collapsed) onToggleCollapse();
                else {
                  onChangeTab(item.id);
                  if (collapsed) onToggleCollapse();
                  setMagicOpen(false);
                }
              }}
            >
              <span className="designStudio_railIconBox">
                <Icon size={17} strokeWidth={1.8} />
              </span>
              <span className="designStudio_railBtnLabel">{item.label}</span>
            </button>
          );
        })}
      </nav>
      <aside className={cx('designStudio_resourceDrawer', collapsed && 'designStudio_resourceDrawerCollapsed')}>
        {!collapsed ? (
          <div className="designStudio_drawerInner">
            {activeTab === 'templates' ? (
              <>
                <div className="designStudio_drawerSearchRow">
                  <div className="designStudio_searchInputWrap">
                    <Search size={14} className="designStudio_searchIcon" />
                    <input
                      type="text"
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="搜索模板 / 场景 / 尺寸"
                      className="designStudio_searchInput"
                    />
                    {search ? (
                      <button
                        type="button"
                        className="designStudio_inlineClearBtn"
                        aria-label="清空搜索"
                        onClick={() => setSearch('')}
                      >
                        <X size={13} />
                      </button>
                    ) : null}
                    <button
                      type="button"
                      className="designStudio_inlineCameraBtn"
                      title="上传参考海报图并一键 AI 图文分层"
                      onClick={() => searchFileRef.current?.click()}
                    >
                      <Camera size={15} />
                    </button>
                  </div>
                  <input
                    ref={searchFileRef}
                    type="file"
                    accept="image/*"
                    className="designStudio_hiddenInput"
                    onChange={(event) => handleFile(event, 'layering')}
                  />
                </div>
                <div className="designStudio_sectionHeaderRow">
                  <span className="designStudio_sectionTitle">同套模板</span>
                  <button
                    type="button"
                    className="designStudio_sectionLinkBtn"
                    onClick={() => {
                      setShowAllSeries((v) => !v);
                      setCategory('全部');
                    }}
                  >
                    {showAllSeries ? '收起' : '查看全部'}
                  </button>
                </div>
                <div className="designStudio_seriesCompactRow">
                  {(showAllSeries ? TEMPLATES.slice(0, 4) : seriesTemplates).map((template) => {
                    const size = compactDimensions(template);
                    return (
                      <button
                        key={`series-${template.id}`}
                        type="button"
                        className={cx(
                          'designStudio_seriesMiniCardBtn',
                          template.id === activeTemplateId && 'designStudio_templateCardBtnActive',
                        )}
                        style={{ width: `${size.width}px`, height: `${size.height}px` }}
                        onClick={() => onSelectTemplate(template)}
                        title={`${template.title} (${templateDimensions(template)})`}
                      >
                        <TemplateThumb template={template} compact />
                      </button>
                    );
                  })}
                </div>
                <div className="designStudio_templateBrowser">
                  <div
                    className="designStudio_filterPillsRow"
                    onKeyDown={(event) => {
                      if (!categoryOpen) return;
                      event.stopPropagation();
                      if (event.key === 'Escape') {
                        event.preventDefault();
                        setCategoryOpen(false);
                        categoryButtonRef.current?.focus({ preventScroll: true });
                        return;
                      }
                      const steps: Record<string, number> = {
                        ArrowRight: 1,
                        ArrowLeft: -1,
                        ArrowUp: -2,
                        ArrowDown: 2,
                        Home: 0,
                        End: 0,
                      };
                      if (!Object.prototype.hasOwnProperty.call(steps, event.key)) return;
                      event.preventDefault();
                      const options = Array.from(
                        categoryMenuRef.current?.querySelectorAll<HTMLElement>('[role="option"]') || [],
                      );
                      const index = options.indexOf(event.target as HTMLElement);
                      const nextIndex =
                        event.key === 'Home'
                          ? 0
                          : event.key === 'End'
                            ? options.length - 1
                            : (index + steps[event.key] + options.length) % options.length;
                      options[nextIndex]?.focus();
                    }}
                  >
                    <button
                      type="button"
                      className={cx('designStudio_pillChip', category === '全部' && 'designStudio_pillChipActive')}
                      onClick={() => chooseCategory('全部')}
                    >
                      推荐模板
                    </button>
                    <button
                      type="button"
                      ref={categoryButtonRef}
                      className={cx('designStudio_pillChip', category !== '全部' && 'designStudio_pillChipActive')}
                      aria-haspopup="listbox"
                      aria-controls={categoryOpen ? 'design-categories' : undefined}
                      onClick={() => setCategoryOpen((v) => !v)}
                      onKeyDown={(event) => {
                        if (!categoryOpen && ['ArrowDown', 'ArrowUp'].includes(event.key)) {
                          event.preventDefault();
                          event.stopPropagation();
                          setCategoryOpen(true);
                        }
                      }}
                      aria-expanded={categoryOpen}
                    >
                      <span>{category === '全部' ? '分类' : category}</span>
                      <ChevronDown size={13} className={categoryOpen ? 'designStudio_chevronOpen' : undefined} />
                    </button>
                    <span className="designStudio_filterCountMeta">{filtered.length} 款</span>
                    {categoryOpen ? (
                      <div
                        ref={categoryMenuRef}
                        id="design-categories"
                        className="designStudio_categoryPopoverMenu"
                        role="listbox"
                        aria-label="模板分类"
                      >
                        {TEMPLATE_CATEGORIES.map((item) => (
                          <button
                            key={item}
                            type="button"
                            role="option"
                            aria-selected={category === item}
                            className={cx(
                              'designStudio_categoryPopoverItem',
                              category === item && 'designStudio_categoryPopoverItemActive',
                            )}
                            onClick={() => {
                              chooseCategory(item);
                              categoryButtonRef.current?.focus({ preventScroll: true });
                            }}
                          >
                            <span className="designStudio_categoryPopoverLabel">{item}</span>
                            <span className="designStudio_categoryPopoverCount">{categoryCounts[item] ?? 0}</span>
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </div>
                  <div className="designStudio_ratioFilterStrip" role="tablist" aria-label="尺寸比例筛选">
                    {RATIO_FILTERS.map((item) => {
                      const active = ratio === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          className={cx('designStudio_ratioChip', active && 'designStudio_ratioChipActive')}
                          onClick={() => {
                            setRatio(item.id);
                            if (
                              category !== '全部' &&
                              item.id !== 'all' &&
                              !TEMPLATES.some(
                                (template) =>
                                  templateCategories(template).includes(category) &&
                                  templateMatchesRatio(template, item.id),
                              )
                            ) {
                              setCategory('全部');
                            }
                          }}
                        >
                          {item.label}
                        </button>
                      );
                    })}
                  </div>
                  <div className="designStudio_templateGridScroll">
                    <div ref={gridRef} className="designStudio_templateMasonryGrid">
                      {columns.map((column, columnIndex) => (
                        <div key={`masonry-col-${columnIndex}`} className="designStudio_templateMasonryCol">
                          {column.map((template) => (
                            <button
                              key={template.id}
                              type="button"
                              className={cx(
                                'designStudio_templateCardBtn',
                                template.id === activeTemplateId && 'designStudio_templateCardBtnActive',
                              )}
                              onClick={() => onSelectTemplate(template)}
                              title={`${template.title} (${templateDimensions(template)})`}
                            >
                              <TemplateThumb template={template} cardWidth={gridWidth} />
                              <div
                                className={cx(
                                  'designStudio_templateHoverScrim',
                                  (Number(template.width) || 1242) > (Number(template.height) || 2208) &&
                                    'designStudio_templateHoverScrimLandscape',
                                )}
                              >
                                <span className="designStudio_templateHoverTitle">{template.title}</span>
                                <span className="designStudio_templateHoverSize">{templateDimensions(template)}</span>
                              </div>
                            </button>
                          ))}
                        </div>
                      ))}
                    </div>
                    {!filtered.length ? (
                      <div className="designStudio_emptyNotice">
                        <div>未找到匹配的模板，试试更换关键词或筛选条件。</div>
                        <button
                          type="button"
                          className="designStudio_emptyResetBtn"
                          onClick={() => {
                            setSearch('');
                            setCategory('全部');
                            setRatio('all');
                            setCategoryOpen(false);
                          }}
                        >
                          重置筛选
                        </button>
                      </div>
                    ) : null}
                  </div>
                </div>
              </>
            ) : null}

            {activeTab === 'add' ? (
              <div className="designStudio_drawerScrollBody">
                <div className="designStudio_drawerTitle">快速添加元素</div>
                <button type="button" className="designStudio_primaryDrawerBtn" onClick={() => fileRef.current?.click()}>
                  <Upload size={15} />
                  <span>上传本地图片到画布</span>
                </button>
                <button
                  type="button"
                  className="designStudio_secondaryDrawerBtn"
                  onClick={() => onAddTextPreset(TEXT_PRESETS[0])}
                >
                  <TypeIcon size={15} />
                  <span>添加可编辑标题文字</span>
                </button>
                <button type="button" className="designStudio_secondaryDrawerBtn" onClick={onAddBlankBoard}>
                  <Plus size={15} />
                  <span>新建空白画板</span>
                </button>
                <div className="designStudio_subSectionLabel">基础几何形状</div>
                <div className="designStudio_twoColGrid">
                  {SHAPE_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      className="designStudio_assetTileBtn"
                      onClick={() => onAddShapeLayer(preset)}
                    >
                      <div
                        className="designStudio_shapeThumb"
                        style={{
                          backgroundColor: preset.fill,
                          border: preset.stroke ? `2px solid ${preset.stroke}` : undefined,
                          borderRadius: preset.shapeKind === 'circle' ? '999px' : '6px',
                        }}
                      />
                      <span>{preset.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {activeTab === 'elements' ? (
              <div className="designStudio_drawerScrollBody">
                <div className="designStudio_drawerTitle">矢量装饰素材库</div>
                <div className="designStudio_twoColGrid">
                  {VECTOR_ASSETS.map((asset) => {
                    const src = svgToDataUrl(asset.svg);
                    return (
                      <button
                        key={asset.id}
                        type="button"
                        className="designStudio_assetTileBtn"
                        onClick={() => onAddAssetElement({ ...asset, src })}
                      >
                        <img src={src} alt={asset.label} className="designStudio_assetPreviewImg" />
                        <span>{asset.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {activeTab === 'text' ? (
              <div className="designStudio_drawerScrollBody">
                <div className="designStudio_drawerTitle">文字预设组合</div>
                <div className="designStudio_textPresetStack">
                  {TEXT_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      className="designStudio_textPresetBtn"
                      onClick={() => onAddTextPreset(preset)}
                    >
                      <span className="designStudio_textPresetPreview">{preset.preview}</span>
                      <span className="designStudio_textPresetLabel">{preset.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {activeTab === 'photos' ? (
              <div className="designStudio_drawerScrollBody">
                <div className="designStudio_drawerTitle">图片素材</div>
                <button type="button" className="designStudio_primaryDrawerBtn" onClick={() => fileRef.current?.click()}>
                  <Upload size={15} />
                  <span>上传本地图片 (PNG/JPG/SVG)</span>
                </button>
                <div className="designStudio_subSectionLabel">内置主图与插画</div>
                <div className="designStudio_twoColGrid">
                  {TEMPLATES.slice(0, 6).map((template) => (
                    <button
                      key={`photo-${template.id}`}
                      type="button"
                      className="designStudio_assetTileBtn"
                      onClick={() =>
                        onAddImageFile(template.backgroundImage, template.title, template.width, template.height)
                      }
                    >
                      <img
                        src={template.backgroundImage}
                        alt={template.title}
                        className="designStudio_photoThumbImg"
                      />
                      <span>{template.title.split('·')[0]}</span>
                    </button>
                  ))}
                </div>
                {uploads.length ? (
                  <>
                    <div className="designStudio_subSectionLabel">本次已上传</div>
                    <div className="designStudio_twoColGrid">
                      {uploads.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          className="designStudio_assetTileBtn"
                          onClick={() => onAddImageFile(item.src, item.name)}
                        >
                          <img src={item.src} alt={item.name} className="designStudio_photoThumbImg" />
                          <span>{item.name}</span>
                        </button>
                      ))}
                    </div>
                  </>
                ) : null}
              </div>
            ) : null}

            {activeTab === 'background' ? (
              <div className="designStudio_drawerScrollBody">
                <div className="designStudio_drawerTitle">画板背景预设</div>
                <button
                  type="button"
                  className="designStudio_secondaryDrawerBtn"
                  onClick={() => backgroundFileRef.current?.click()}
                >
                  <Upload size={15} />
                  <span>上传自定义背景图</span>
                </button>
                <input
                  ref={backgroundFileRef}
                  type="file"
                  accept="image/*"
                  className="designStudio_hiddenInput"
                  onChange={(event) => handleFile(event, 'background')}
                />
                <div className="designStudio_subSectionLabel">配色与质感肌理</div>
                <div className="designStudio_twoColGrid">
                  {BACKGROUND_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      className="designStudio_assetTileBtn"
                      onClick={() => onApplyBackgroundPreset(preset)}
                    >
                      <div
                        className="designStudio_bgPresetSwatch"
                        style={{
                          backgroundColor: preset.color,
                          backgroundImage: preset.imageUrl ? `url("${preset.imageUrl}")` : undefined,
                          backgroundSize: 'cover',
                        }}
                      />
                      <span>{preset.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {activeTab === 'magic' ? (
              <div className="designStudio_drawerScrollBody">
                <div className="designStudio_drawerTitle">AI 妙笔生图</div>
                <p className="designStudio_drawerHint">
                  接入站内真实生图通道，可直接生成海报错落背景或独立配图图层。
                </p>
                <label className="designStudio_fieldLabel">生成内容描述</label>
                <textarea
                  rows={4}
                  value={magicPrompt}
                  onChange={(event) => setMagicPrompt(event.target.value)}
                  placeholder="描述画面主题、配色、构图氛围..."
                  className="designStudio_drawerTextarea"
                />
                <div className="designStudio_segmentedRow">
                  <button
                    type="button"
                    className={cx('designStudio_segBtn', magicTarget === 'background' && 'designStudio_segBtnActive')}
                    onClick={() => setMagicTarget('background')}
                  >
                    设为海报背景
                  </button>
                  <button
                    type="button"
                    className={cx('designStudio_segBtn', magicTarget === 'layer' && 'designStudio_segBtnActive')}
                    onClick={() => setMagicTarget('layer')}
                  >
                    插入配图图层
                  </button>
                </div>
                <button
                  type="button"
                  disabled={aiBusy || !magicPrompt.trim()}
                  className="designStudio_primaryDrawerBtn"
                  onClick={() => onAiMagicGenerate({ prompt: magicPrompt.trim(), target: magicTarget })}
                >
                  <Sparkles size={15} />
                  <span>{aiBusy ? 'AI 生成中...' : '立即 AI 生成'}</span>
                </button>
              </div>
            ) : null}

            {activeTab === 'mine' ? (
              <div className="designStudio_drawerScrollBody">
                <div className="designStudio_drawerTitle">我的设计工程</div>
                <button type="button" className="designStudio_primaryDrawerBtn" onClick={onSaveCurrentDraft}>
                  <Save size={15} />
                  <span>保存当前作品到草稿箱</span>
                </button>
                <div className="designStudio_draftsStack">
                  {savedDrafts.map((draft) => (
                    <div key={draft.id} className="designStudio_draftRowCard">
                      <button
                        type="button"
                        className="designStudio_draftSelectBtn"
                        onClick={() => onLoadSavedDraft(draft)}
                      >
                        <span className="designStudio_draftName">{draft.title}</span>
                        <span className="designStudio_draftMeta">
                          {draft.width}×{draft.height} ·{' '}
                          {new Date(draft.updatedAt).toLocaleTimeString('zh-CN', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </button>
                      <button
                        type="button"
                        className="designStudio_draftDeleteBtn"
                        title="删除草稿"
                        onClick={() => onDeleteSavedDraft(draft.id)}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  ))}
                  {!savedDrafts.length ? (
                    <div className="designStudio_emptyNotice">暂无手动保存的工程，画布已自动本地缓存。</div>
                  ) : null}
                </div>
              </div>
            ) : null}

            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="designStudio_hiddenInput"
              onChange={(event) => handleFile(event, 'layer')}
            />
          </div>
        ) : null}
        <button
          type="button"
          className="designStudio_drawerCollapseHandle"
          aria-label={collapsed ? '展开左侧资源栏' : '收起左侧资源栏'}
          onClick={onToggleCollapse}
        >
          {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
        </button>
      </aside>
    </div>
  );
}

export function panelIconFor(id: string) {
  const Icon = RAIL_ICONS[id] || Sparkles;
  return <Icon size={14} />;
}

export function IconSlot({ children }: { children: ReactNode }) {
  return <span>{children}</span>;
}

export { WandSparkles, Layers };
