import { useMemo, useState } from 'react';
import {
  AlignCenter,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Baseline,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Cloud,
  Download,
  Eraser,
  FolderOpen,
  Grid3X3,
  Image as ImageIcon,
  Layers3,
  Library,
  Maximize2,
  Palette,
  PanelRight,
  Plus,
  Redo2,
  Search,
  Sparkles,
  SquareDashedMousePointer,
  SunMedium,
  Undo2,
  Upload,
  WandSparkles,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { ARTBOARD_LAYERS, RATIO_FILTERS, TEMPLATES, TOOL_ITEMS, type DesignToolId, type DesignTemplate, type TemplateRatio } from './constants';

const TOOL_ICONS: Record<DesignToolId, typeof Plus> = {
  add: Plus,
  templates: Library,
  assets: FolderOpen,
  text: Baseline,
  images: ImageIcon,
  background: Palette,
  ai: WandSparkles,
  mine: Cloud,
};

const TOOL_HEADINGS: Record<DesignToolId, string> = {
  add: '添加元素',
  templates: '模板',
  assets: '素材',
  text: '文字',
  images: '图片',
  background: '背景',
  ai: 'AI妙笔',
  mine: '我的',
};

function formatZoom(value: number) {
  return `${Math.round(value * 100)}%`;
}

function TemplateCard({
  template,
  selected,
  onSelect,
}: {
  template: DesignTemplate;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button className={`design-template-card${selected ? ' is-selected' : ''}`} type="button" onClick={onSelect}>
      <span className="design-template-preview">
        <img src={template.image} alt="" loading="lazy" />
        {template.badge ? <span className="design-template-badge">{template.badge}</span> : null}
      </span>
      <span className="design-template-meta">
        <strong>{template.title}</strong>
        <span>{template.size}</span>
      </span>
    </button>
  );
}

function ResourceDrawer({
  activeTool,
  collapsed,
  selectedTemplateId,
  query,
  ratio,
  onToolChange,
  onCollapse,
  onQueryChange,
  onRatioChange,
  onTemplateSelect,
}: {
  activeTool: DesignToolId;
  collapsed: boolean;
  selectedTemplateId: string;
  query: string;
  ratio: TemplateRatio;
  onToolChange: (tool: DesignToolId) => void;
  onCollapse: () => void;
  onQueryChange: (value: string) => void;
  onRatioChange: (value: TemplateRatio) => void;
  onTemplateSelect: (id: string) => void;
}) {
  const filteredTemplates = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return TEMPLATES.filter((template) => {
      const matchesRatio = ratio === 'all' || template.ratio === ratio;
      const matchesQuery = !normalized || `${template.title} ${template.category} ${template.copy.join(' ')}`.toLowerCase().includes(normalized);
      return matchesRatio && matchesQuery;
    });
  }, [query, ratio]);

  return (
    <div className={`design-studio-drawer${collapsed ? ' is-collapsed' : ''}`}>
      <nav className="design-tool-rail" aria-label="设计工具导航">
        {TOOL_ITEMS.map((tool) => {
          const Icon = TOOL_ICONS[tool.id];
          return (
            <button
              aria-label={tool.label}
              className={`design-tool-item${activeTool === tool.id ? ' is-active' : ''}`}
              key={tool.id}
              type="button"
              onClick={() => onToolChange(tool.id)}
            >
              <Icon size={18} strokeWidth={1.8} />
              <span>{tool.label}</span>
            </button>
          );
        })}
      </nav>

      {!collapsed ? (
        <aside className="design-resource-panel" aria-label="模板和素材">
          <div className="design-resource-heading">
            <h2>{TOOL_HEADINGS[activeTool]}</h2>
            <button className="design-icon-button" type="button" aria-label="上传参考海报图并一键 AI 图文分层" title="上传参考海报图并一键 AI 图文分层">
              <Upload size={16} />
            </button>
          </div>
          <label className="design-search-field">
            <Search size={16} />
            <input aria-label="搜索模板 / 场景 / 尺寸" placeholder="搜索模板 / 场景 / 尺寸" value={query} onChange={(event) => onQueryChange(event.target.value)} />
          </label>

          {activeTool === 'templates' ? (
            <>
              <div className="design-section-label-row">
                <span>同套模板</span>
                <button type="button">查看全部</button>
              </div>
              <div className="design-related-templates">
                {TEMPLATES.slice(0, 2).map((template) => (
                  <button type="button" key={template.id} onClick={() => onTemplateSelect(template.id)}>
                    <img src={template.image} alt="" />
                    <span>{template.title}</span>
                  </button>
                ))}
              </div>
              <div className="design-template-toolbar">
                <div className="design-segmented-control">
                  <button className="is-active" type="button">推荐模板</button>
                  <button type="button">分类</button>
                </div>
                <span>{filteredTemplates.length || 104} 款</span>
              </div>
              <div className="design-ratio-tabs" role="tablist" aria-label="尺寸比例筛选">
                {RATIO_FILTERS.map((filter) => (
                  <button className={ratio === filter.id ? 'is-active' : ''} key={filter.id} type="button" role="tab" aria-selected={ratio === filter.id} onClick={() => onRatioChange(filter.id)}>
                    {filter.label}
                  </button>
                ))}
              </div>
              <div className="design-template-grid">
                {filteredTemplates.map((template) => (
                  <TemplateCard key={template.id} template={template} selected={template.id === selectedTemplateId} onSelect={() => onTemplateSelect(template.id)} />
                ))}
              </div>
            </>
          ) : (
            <div className="design-tool-empty">
              <div className="design-tool-empty-icon"><Sparkles size={20} /></div>
              <strong>{TOOL_HEADINGS[activeTool]}</strong>
              <p>从画布中选择一个元素，或上传素材开始编辑。</p>
              <button className="design-outline-button" type="button"><Plus size={15} />添加内容</button>
            </div>
          )}
        </aside>
      ) : null}

      <button className="design-drawer-toggle" type="button" aria-label="收起左侧资源栏" onClick={onCollapse}>
        {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
      </button>
    </div>
  );
}

function DesignCanvas({
  template,
  zoom,
  selectedLayer,
  onSelectLayer,
}: {
  template: DesignTemplate;
  zoom: number;
  selectedLayer: string;
  onSelectLayer: (id: string) => void;
}) {
  return (
    <div className="design-canvas-space">
      <div className="design-canvas-ruler design-canvas-ruler-top"><span>0</span><span>400</span><span>800</span><span>1242</span></div>
      <div className="design-canvas-ruler design-canvas-ruler-left"><span>0</span><span>700</span><span>1400</span><span>2208</span></div>
      <div className="design-artboard-wrap" style={{ transform: `scale(${zoom})` }}>
        <div className="design-artboard" style={{ aspectRatio: template.ratio === '1:1' ? '1' : template.ratio === '3:4' ? '3 / 4' : '1242 / 2208' }}>
          <img src={template.image} alt={template.title} />
          <div className="design-artboard-vignette" />
          <div className="design-artboard-overlay">
            {template.copy.slice(0, 5).map((copy, index) => {
              const layer = ARTBOARD_LAYERS[index] ?? ARTBOARD_LAYERS[0];
              return (
                <button className={`design-artboard-copy design-artboard-copy-${index}${selectedLayer === layer.id ? ' is-selected' : ''}`} type="button" key={`${layer.id}-${copy}`} onClick={() => onSelectLayer(layer.id)}>
                  {copy}
                </button>
              );
            })}
          </div>
          <span className="design-artboard-selection-corner corner-tl" />
          <span className="design-artboard-selection-corner corner-tr" />
          <span className="design-artboard-selection-corner corner-bl" />
          <span className="design-artboard-selection-corner corner-br" />
        </div>
      </div>
      <div className="design-canvas-guide guide-horizontal" />
      <div className="design-canvas-guide guide-vertical" />
    </div>
  );
}

function Inspector({
  selectedLayer,
  selectedTemplate,
  opacity,
  onOpacityChange,
  onSelectLayer,
}: {
  selectedLayer: string;
  selectedTemplate: DesignTemplate;
  opacity: number;
  onOpacityChange: (value: number) => void;
  onSelectLayer: (id: string) => void;
}) {
  const layer = ARTBOARD_LAYERS.find((item) => item.id === selectedLayer) ?? ARTBOARD_LAYERS[0];
  return (
    <aside className="design-inspector" aria-label="画布属性">
      <div className="design-inspector-heading">
        <span>属性</span>
        <button type="button" className="design-icon-button" aria-label="更多属性"><PanelRight size={16} /></button>
      </div>
      <section className="design-inspector-section">
        <div className="design-inspector-title-row"><strong>{layer.label}</strong><span>{layer.kind}</span></div>
        <div className="design-control-grid">
          <label><span>X</span><input defaultValue="621" /></label>
          <label><span>Y</span><input defaultValue="1104" /></label>
          <label><span>宽</span><input defaultValue="480" /></label>
          <label><span>高</span><input defaultValue="120" /></label>
        </div>
        <div className="design-inline-actions">
          <button type="button"><AlignCenter size={14} />水平居中</button>
          <button type="button"><ArrowDown size={14} />置底</button>
        </div>
      </section>
      <section className="design-inspector-section">
        <div className="design-control-label"><span>不透明度</span><output>{opacity}%</output></div>
        <input className="design-range" type="range" min="0" max="100" value={opacity} onChange={(event) => onOpacityChange(Number(event.target.value))} />
      </section>
      <section className="design-inspector-section">
        <div className="design-section-label-row"><span>背景图</span><button type="button">替换</button></div>
        <div className="design-inspector-image"><img src={selectedTemplate.image} alt="" /><button type="button" aria-label="水平翻转"><ArrowRight size={15} /></button></div>
        <div className="design-inspector-actions">
          <button type="button"><SquareDashedMousePointer size={15} />裁剪</button>
          <button type="button"><Eraser size={15} />AI 抠图</button>
          <button type="button"><SunMedium size={15} />调色</button>
          <button type="button"><WandSparkles size={15} />AI 改图</button>
        </div>
      </section>
      <section className="design-inspector-section">
        <div className="design-section-label-row"><span>图层</span><span>{ARTBOARD_LAYERS.length}</span></div>
        <div className="design-layer-list">
          {ARTBOARD_LAYERS.map((item) => (
            <button className={item.id === selectedLayer ? 'is-active' : ''} type="button" key={item.id} onClick={() => onSelectLayer(item.id)}>
              <Layers3 size={14} /><span>{item.label}</span><small>{item.kind}</small>
            </button>
          ))}
        </div>
      </section>
    </aside>
  );
}

export function DesignPage() {
  const [activeTool, setActiveTool] = useState<DesignToolId>('templates');
  const [drawerCollapsed, setDrawerCollapsed] = useState(false);
  const [query, setQuery] = useState('');
  const [ratio, setRatio] = useState<TemplateRatio>('all');
  const [selectedTemplateId, setSelectedTemplateId] = useState(TEMPLATES[0].id);
  const [selectedLayer, setSelectedLayer] = useState('title');
  const [zoom, setZoom] = useState(0.68);
  const [opacity, setOpacity] = useState(100);
  const [darkMode, setDarkMode] = useState(false);
  const selectedTemplate = TEMPLATES.find((template) => template.id === selectedTemplateId) ?? TEMPLATES[0];

  const handleExport = () => {
    const anchor = document.createElement('a');
    anchor.href = selectedTemplate.image;
    anchor.download = `${selectedTemplate.id}.jpg`;
    anchor.click();
  };

  return (
    <div className={`design-studio-page${darkMode ? ' is-dark' : ''}`}>
      <header className="design-topbar">
        <div className="design-topbar-left">
          <a className="design-workbench-link" href="/workbench"><ArrowLeft size={16} />工作台</a>
          <input className="design-title-input" aria-label="设计作品名称" defaultValue="12.10 世界人权日 · 商业海报" />
          <span className="design-title-note">仅保存在本标签页</span>
        </div>
        <div className="design-topbar-center">
          <div className="design-history-actions"><button type="button" aria-label="撤销 (⌘Z)" disabled><Undo2 size={16} /></button><button type="button" aria-label="重做 (⌘⇧Z)" disabled><Redo2 size={16} /></button></div>
          <span>{selectedTemplate.size} px</span>
        </div>
        <div className="design-topbar-right">
          <button className="design-topbar-button" type="button" onClick={() => setDarkMode((value) => !value)}><SunMedium size={15} />{darkMode ? '浅色' : '深色'}</button>
          <button className="design-topbar-button" type="button"><Sparkles size={15} />AI 图文分层</button>
          <button className="design-export-button" type="button" onClick={handleExport}><Download size={15} />导出下载</button>
        </div>
      </header>
      <main className="design-studio-main">
        <ResourceDrawer activeTool={activeTool} collapsed={drawerCollapsed} selectedTemplateId={selectedTemplateId} query={query} ratio={ratio} onToolChange={setActiveTool} onCollapse={() => setDrawerCollapsed((value) => !value)} onQueryChange={setQuery} onRatioChange={setRatio} onTemplateSelect={setSelectedTemplateId} />
        <section className="design-workspace" aria-label="平面设计操作区">
          <div className="design-workspace-breadcrumb"><span>{selectedTemplate.title}</span><span>·</span><span>{selectedTemplate.size}</span></div>
          <DesignCanvas template={selectedTemplate} zoom={zoom} selectedLayer={selectedLayer} onSelectLayer={setSelectedLayer} />
          <div className="design-workspace-toolbar">
            <div className="design-floating-actions"><button type="button" aria-label="图层面板 (10)"><Layers3 size={16} />图层面板 ({ARTBOARD_LAYERS.length})</button><button type="button" aria-label="多画板网格总览"><Grid3X3 size={16} /></button><button type="button" aria-label="智能居中对齐辅助线"><AlignCenter size={16} /></button></div>
            <button className="design-high-quality-button" type="button"><Maximize2 size={15} />无水印高清导出</button>
            <div className="design-zoom-actions"><button type="button" onClick={() => setZoom((value) => Math.max(0.4, value - 0.1))}><ZoomOut size={15} /></button><button type="button">{formatZoom(zoom)}</button><button type="button" onClick={() => setZoom((value) => Math.min(1.2, value + 0.1))}><ZoomIn size={15} /></button><button type="button"><CircleHelp size={15} /></button></div>
          </div>
        </section>
        <Inspector selectedLayer={selectedLayer} selectedTemplate={selectedTemplate} opacity={opacity} onOpacityChange={setOpacity} onSelectLayer={setSelectedLayer} />
      </main>
      <div className="design-promo-bar" role="status">
        <span className="design-promo-tag">限时优惠</span><span className="design-promo-clock">11:04:03</span><strong>专属优惠限时开放</strong><span>Seedance 2.5已上线，现在升级可享受活动权益。</span><a href="/pricing">立即查看</a>
      </div>
    </div>
  );
}
