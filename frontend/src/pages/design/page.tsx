import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronDown,
  Download,
  Images,
  Layers3,
  Moon,
  Redo2,
  SlidersHorizontal,
  Sun,
  Undo2,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ApiError } from '../../lib/api';
import { taskErrorText } from '../../lib/constants';
import { EXPORT_OPTIONS } from './constants';
import { ResourceDrawer } from './components';
import { useDesignEditor } from './hooks';
import { Inspector } from './Inspector';
import { Stage } from './Stage';
import { useDesignAiTask, type DesignTaskResult } from './useDesignAiTask';
import { useDesignTheme } from './useDesignTheme';
import {
  boardDataUrl,
  compositeOnColor,
  downloadBlob,
  downloadBoard,
  downloadUrl,
} from './exporter';
import { blankBoard, imageSize, normalizeLayer } from './utils';
import type {
  DesignBoard,
  DesignTemplate,
  LayeringResult,
  OcrItem,
  VectorResult,
} from './types';
import './style.css';

type AiAction =
  | 'ai_cutout'
  | 'ai_white_bg'
  | 'ai_edit'
  | 'ai_erase'
  | 'ai_expand'
  | 'ai_size_reflow'
  | 'ai_text_repaint'
  | 'ai_magic';

interface AiActionOptions {
  prompt?: string;
  aspectRatio?: string;
  maskDataUrl?: string;
  targetIsSelectedLayer?: boolean;
}

interface ResolvedSource {
  src: string;
  isLayer: boolean;
  layerId: string;
}

interface ClassifiedError {
  message: string;
  needsLogin?: boolean;
  needsCredits?: boolean;
}

const NO_LAYERING_MESSAGE =
  '当前没有可用的 AI 图文分层能力，未创建任务，未扣除积分。可继续使用 PNG / JPG 导出或联系客服。';
const NO_OCR_MESSAGE =
  '当前没有可用的画面文字识别能力，未创建任务，未扣除积分。请稍后再试或联系客服。';
const NO_VECTOR_MESSAGE =
  '当前没有可用的 SVG 矢量化能力，未创建任务，未扣除积分。请稍后再试或联系客服。';
const NO_SIZE_REFLOW_MESSAGE =
  '当前没有可用的 AI 尺寸重排能力，未创建任务，未扣除积分。请改用画板尺寸调整。';
const NO_TEXT_REPAINT_MESSAGE =
  '当前没有可用的 AI 原位改字能力，未创建任务，未扣除积分。可改为手动编辑文字图层。';

function classifyError(error: unknown): ClassifiedError {
  if (error instanceof ApiError) {
    if (error.status === 402 || error.code === 40201) {
      return { message: '积分不足，请充值后再试', needsCredits: true };
    }
    if (error.status === 401 || (error.code !== null && error.code >= 40100 && error.code <= 40103)) {
      return { message: '登录已失效，请重新登录', needsLogin: true };
    }
    return { message: error.message || '操作未完成，请稍后重试' };
  }
  if (error instanceof Error && error.message) return { message: error.message };
  return { message: '操作未完成，请稍后重试' };
}

function inferAspect(width: number, height: number): string {
  const ratio = (Number(width) || 1) / Math.max(1, Number(height) || 1);
  const near = (target: number) => Math.abs(ratio - target);
  if (near(9 / 16) < 0.14) return '9:16';
  if (near(3 / 4) < 0.12) return '3:4';
  if (near(1) < 0.12) return '1:1';
  if (near(4 / 3) < 0.12) return '4:3';
  if (near(16 / 9) < 0.15) return '16:9';
  return ratio < 1 ? '9:16' : '16:9';
}

function expandedSize(ratio: string): { width: number; height: number } | null {
  switch (ratio) {
    case '9:16':
      return { width: 1242, height: 2208 };
    case '3:4':
      return { width: 1200, height: 1600 };
    case '1:1':
      return { width: 1200, height: 1200 };
    case '4:3':
      return { width: 1600, height: 1200 };
    case '16:9':
      return { width: 1920, height: 1080 };
    default:
      return null;
  }
}

function taskUrl(result: DesignTaskResult): string {
  if (result.status === 'succeeded' && result.url) return result.url;
  const code = result.errorCode || (result.status === 'cancelled' ? 'CANCELLED' : undefined);
  throw new Error(taskErrorText(code));
}

function mapTranslateLanguage(lang: string): string {
  switch (lang) {
    case 'en':
      return 'en-US';
    case 'ja':
      return 'ja-JP';
    case 'ko':
      return 'ko-KR';
    case 'zh-CN':
      return 'zh-CN';
    default:
      return lang || 'zh-CN';
  }
}

export function DesignPage() {
  const navigate = useNavigate();
  const { token, email, openLogin } = useAuth();
  const userId = token ? email || 'user' : undefined;
  const editor = useDesignEditor(userId);
  const { theme, toggleAppTheme } = useDesignTheme();
  const { uploadFile, run: runDesignTask } = useDesignAiTask();

  const { activeBoard, selectedLayer, toast } = editor;
  const boardRef = useRef<DesignBoard>(activeBoard);
  boardRef.current = activeBoard;

  const [inspectorTool, setInspectorTool] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [aiStatusText, setAiStatusText] = useState('');
  const aiGateRef = useRef(false);
  const [ocrResult, setOcrResult] = useState<{ items?: OcrItem[] } | null>(null);
  const [layeringState, setLayeringState] = useState<{
    board: DesignBoard;
    result: LayeringResult;
  } | null>(null);
  const [vectorResult, setVectorResult] = useState<VectorResult | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const exportButtonRef = useRef<HTMLButtonElement | null>(null);
  const exportAnchorRef = useRef<HTMLDivElement | null>(null);

  const layeringResult = layeringState && layeringState.board === activeBoard ? layeringState.result : null;
  const isDark = theme === 'dark';

  useEffect(() => {
    if (!exportOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (exportAnchorRef.current?.contains(event.target as Node)) return;
      setExportOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    return () => document.removeEventListener('pointerdown', onPointerDown, true);
  }, [exportOpen]);

  const showError = (error: unknown) => {
    const classified = classifyError(error);
    editor.showToast(classified.message, {
      needsLogin: classified.needsLogin,
      needsCredits: classified.needsCredits,
    });
  };

  const confirmAi = (label: string): boolean => {
    if (aiGateRef.current || aiBusy) return false;
    if (!userId) {
      openLogin();
      return false;
    }
    const confirmed = window.confirm(
      `${label} 将调用 AI 图文分层并消耗积分，按实际用量结算。普通 PNG 和 JPG 导出免费。确认继续吗？`,
    );
    if (!confirmed) return false;
    aiGateRef.current = true;
    setAiBusy(true);
    return true;
  };

  const toggleMobilePanel = (panel: string) => {
    editor.cancelCrop();
    editor.toggleMobilePanel(panel);
  };

  const resolveSource = async (preferSelected = true): Promise<ResolvedSource> => {
    if (preferSelected && selectedLayer?.type === 'image' && selectedLayer.src) {
      return { src: selectedLayer.src, isLayer: true, layerId: selectedLayer.id };
    }
    const scale = Math.min(1, 1600 / Math.max(activeBoard.width, activeBoard.height));
    const src = await boardDataUrl(activeBoard, scale, true);
    if (!src) throw new Error('画板快照生成失败，未创建任务，未扣除积分。');
    return { src, isLayer: false, layerId: '' };
  };

  const uploadDataUrl = async (dataUrl: string, name: string): Promise<string> => {
    const response = await fetch(dataUrl);
    if (!response.ok) throw new Error('遮罩图读取失败，未创建任务，未扣除积分。');
    const blob = await response.blob();
    const file = new File([blob], name, { type: blob.type || 'image/png' });
    const asset = await uploadFile(file);
    return asset.id;
  };

  const runAction = async (
    action: AiAction,
    options: AiActionOptions = {},
  ): Promise<void> => {
    setAiBusy(true);
    setAiStatusText('AI 正在生成处理结果...');
    try {
      if (action === 'ai_magic') {
        const ratio = options.aspectRatio || inferAspect(activeBoard.width, activeBoard.height);
        const result = await runDesignTask('free_create', null, {
          prompt: options.prompt || '',
          ratio,
          size: '2k',
        });
        const url = taskUrl(result);
        if (options.targetIsSelectedLayer) {
          await editor.addImageLayer(url, 'AI 妙笔生图');
        } else {
          editor.updateBoard((board) => ({
            ...board,
            backgroundImage: url,
            backgroundImageOpacity: 100,
            backgroundCrop: null,
          }));
        }
        editor.showToast('AI 妙笔生图完成');
        return;
      }

      if (action === 'ai_size_reflow') throw new Error(NO_SIZE_REFLOW_MESSAGE);
      if (action === 'ai_text_repaint') throw new Error(NO_TEXT_REPAINT_MESSAGE);

      const source = await resolveSource(options.targetIsSelectedLayer !== false);

      if (action === 'ai_cutout' || action === 'ai_white_bg') {
        const result = await runDesignTask(
          'matting',
          { src: source.src, width: activeBoard.width, height: activeBoard.height },
          {
            bgColor: action === 'ai_white_bg' ? '#FFFFFF' : 'transparent',
            ratio: 'original',
            resolution: '2k',
          },
        );
        let url = taskUrl(result);
        if (action === 'ai_white_bg') {
          url = await compositeOnColor(url, '#FFFFFF');
        }
        if (source.isLayer) {
          editor.updateLayer(source.layerId, { src: url });
        } else {
          await editor.addImageLayer(
            url,
            action === 'ai_cutout' ? 'AI 抠图主体' : '商品白底图',
          );
        }
        editor.showToast(action === 'ai_cutout' ? 'AI 抠图完成，已插入画布' : '白底图生成完成');
        return;
      }

      if (action === 'ai_expand') {
        const ratio = options.aspectRatio || inferAspect(activeBoard.width, activeBoard.height);
        const result = await runDesignTask(
          'expand',
          { src: source.src, width: activeBoard.width, height: activeBoard.height },
          { occupy: 80, position: 'center', ratio, size: '2k' },
        );
        const url = taskUrl(result);
        const nextSize = expandedSize(options.aspectRatio || ratio);
        const hideLayers = !source.isLayer;
        editor.updateBoard((board) => ({
          ...board,
          ...(nextSize || {}),
          backgroundImage: url,
          backgroundImageOpacity: 100,
          backgroundCrop: null,
          ...(hideLayers
            ? { layers: (board.layers || []).map((layer) => ({ ...layer, visible: false })) }
            : {}),
        }));
        if (nextSize) {
          editor.userZoomedRef.current = false;
          editor.applyFitZoom({ ...activeBoard, ...nextSize });
        }
        editor.showToast('AI 图像处理完成并已更新到画板');
        return;
      }

      if (action === 'ai_edit' || action === 'ai_erase') {
        if (action === 'ai_erase' && !options.prompt?.trim() && !options.maskDataUrl) {
          const result = await runDesignTask(
            'remove_watermark',
            { src: source.src, width: activeBoard.width, height: activeBoard.height },
            {
              mode: 'auto',
              region: 'bottom_right',
              detectionMode: 'AUTO',
              outputFormat: 'PNG',
            },
          );
          const url = taskUrl(result);
          editor.updateBoard((board) => ({
            ...board,
            backgroundImage: url,
            backgroundImageOpacity: 100,
            backgroundCrop: null,
          }));
          editor.showToast('AI 图像处理完成并已更新到画板');
          return;
        }
        const params: Record<string, unknown> = {
          region: 'full',
          prompt: options.prompt || '',
          ratio: 'original',
          outputCount: 1,
          strength: 0.5,
          size: '2k',
        };
        if (options.maskDataUrl) {
          const maskAssetId = await uploadDataUrl(options.maskDataUrl, 'design-mask.png');
          params.maskAssetId = maskAssetId;
          params.modelGuideAssetId = maskAssetId;
        }
        const result = await runDesignTask(
          'local_redraw',
          { src: source.src, width: activeBoard.width, height: activeBoard.height },
          params,
        );
        const url = taskUrl(result);
        const hideLayers = !source.isLayer;
        editor.updateBoard((board) => ({
          ...board,
          backgroundImage: url,
          backgroundImageOpacity: 100,
          backgroundCrop: null,
          ...(hideLayers
            ? { layers: (board.layers || []).map((layer) => ({ ...layer, visible: false })) }
            : {}),
        }));
        editor.showToast('AI 图像处理完成并已更新到画板');
        return;
      }

      throw new Error('当前操作没有可用的真实模型能力，未创建任务，未扣除积分。');
    } catch (error) {
      showError(error);
    } finally {
      setAiBusy(false);
      setAiStatusText('');
      editor.cancelMask();
    }
  };

  const runUpscale = async (scale: number): Promise<void> => {
    setAiBusy(true);
    setAiStatusText(`正在进行 ${scale}× AI 高清放大...`);
    try {
      const source = await resolveSource(true);
      const result = await runDesignTask(
        'enhance',
        { src: source.src, width: activeBoard.width, height: activeBoard.height },
        {
          mode: 'clarity',
          note: '',
          ratio: 'original',
          size: scale >= 4 ? '4k' : '2k',
          templateCode: 'IT_PR_COMPREHENSIVE',
          additionalRequirement: '',
          imageRatio: '',
        },
      );
      const url = taskUrl(result);
      if (source.isLayer) {
        editor.updateLayer(source.layerId, { src: url });
      } else {
        editor.updateBoard((board) => ({
          ...board,
          backgroundImage: url,
          backgroundImageOpacity: 100,
          backgroundCrop: null,
          layers: (board.layers || []).map((layer) => ({ ...layer, visible: false })),
        }));
      }
      editor.showToast(`${scale}× AI 变清晰完成`);
    } catch (error) {
      showError(error);
    } finally {
      setAiBusy(false);
      setAiStatusText('');
    }
  };

  const runTextOcr = async (lang = ''): Promise<void> => {
    setAiBusy(true);
    setAiStatusText(lang ? '正在 AI 识别并翻译文字...' : '正在识别画面中的可编辑文字...');
    try {
      await resolveSource(true);
      // 仓库内没有 OCR / 文字识别能力：只保留目标交互结构和明确失败边界，不伪造识别结果。
      // 有图片翻译能力 image_translate，但其契约是重绘图片而非返回可编辑文字，不能冒充 OCR。
      void mapTranslateLanguage(lang);
      throw new Error(NO_OCR_MESSAGE);
    } catch (error) {
      showError(error);
    } finally {
      setAiBusy(false);
      setAiStatusText('');
    }
  };

  const applyTextRepaint = (items: OcrItem[], edits: Record<number, string>): void => {
    const changes = items
      .map((item, index) => {
        const next = String(edits[index] ?? item.text).trim();
        return next && next !== item.text ? `将「${item.text}」替换为「${next}」` : '';
      })
      .filter(Boolean);
    if (!changes.length) {
      editor.showToast('请先修改至少一处文字内容后再点击原位改字');
      return;
    }
    void runAction('ai_text_repaint', {
      prompt: changes.join('；'),
      targetIsSelectedLayer: true,
    });
  };

  const convertOcrToTextLayers = (items: OcrItem[], edits: Record<number, string>): void => {
    const width = activeBoard.width || 1242;
    const height = activeBoard.height || 2208;
    const layers = items.map((item, index) =>
      normalizeLayer(
        {
          type: 'text',
          name: `识别文字 ${index + 1}`,
          text: String(edits[index] ?? item.text ?? ''),
          x: Math.round(0.14 * width),
          y: Math.round(height * (0.14 + (index % 6) * 0.11)),
          width: Math.round(0.72 * width),
          height: 92,
          fontSize: Math.max(36, Math.round(0.042 * width)),
          fontWeight: 700,
          color: '#18181b',
          backgroundColor: 'rgba(255,255,255,0.72)',
          borderRadius: 12,
          paddingX: 16,
          paddingY: 10,
        },
        index,
      ),
    );
    editor.updateBoard((board) => ({
      ...board,
      layers: [...(board.layers || []), ...layers],
    }));
    if (layers[0]) editor.setSelectedLayerId(layers[0].id);
    editor.showToast(`已将 ${layers.length} 段文字转为可编辑图层`);
  };

  const requestLayerDecompose = async (input: {
    imageUrl: string;
    title: string;
    layerCount: number;
  }): Promise<LayeringResult> => {
    // 仓库没有 AI 图文分层能力定义：不创建任务、不扣积分、不生成假 PSD/ZIP。
    void input;
    throw new Error(NO_LAYERING_MESSAGE);
  };

  const runLayerDecompose = async (
    count: number,
    preferSelected = false,
  ): Promise<void> => {
    if (!confirmAi('拆分图层')) return;
    setAiStatusText('正在拆解图层并生成 PSD/ZIP 资源...');
    try {
      const source = await resolveSource(!preferSelected);
      await requestLayerDecompose({
        imageUrl: source.src,
        title: editor.projectTitle || 'aifantas-poster',
        layerCount: count,
      });
    } catch (error) {
      showError(error);
    } finally {
      aiGateRef.current = false;
      setAiBusy(false);
      setAiStatusText('');
    }
  };

  const layerDecomposeFromFile = async (file: File): Promise<void> => {
    if (!confirmAi('拆分图片')) return;
    setAiStatusText('正在上传并分析图片进行 AI 图文分层...');
    const snapshot = activeBoard;
    try {
      const asset = await uploadFile(file);
      const size = await imageSize(asset.url);
      const nextBoard = blankBoard(
        size.width,
        size.height,
        file.name.replace(/\.[^.]+$/, ''),
      );
      nextBoard.backgroundImage = asset.url;
      if (boardRef.current !== snapshot) return;
      const result = await requestLayerDecompose({
        imageUrl: asset.url,
        title: nextBoard.name,
        layerCount: 4,
      });
      if (boardRef.current !== snapshot) return;
      if (result.layers?.length) {
        const layers = result.layers.map((layer, index) =>
          normalizeLayer(
            {
              type: 'image',
              name: layer.name || `分层 ${index + 1}`,
              src: layer.src,
              x: 0,
              y: 0,
              width: nextBoard.width,
              height: nextBoard.height,
            },
            index,
          ),
        );
        nextBoard.layers = layers;
        editor.updateBoard(() => nextBoard);
        setLayeringState({ board: nextBoard, result });
        editor.userZoomedRef.current = false;
        editor.applyFitZoom(nextBoard);
        editor.showToast(`AI 图文分层完成，已生成 ${layers.length} 个可独立编辑图层`);
      }
    } catch (error) {
      showError(error);
    } finally {
      aiGateRef.current = false;
      setAiBusy(false);
      setAiStatusText('');
    }
  };

  const runVectorize = async (levels: number): Promise<void> => {
    setAiBusy(true);
    setAiStatusText('正在矢量化生成 SVG 路径...');
    try {
      await resolveSource(true);
      void levels;
      throw new Error(NO_VECTOR_MESSAGE);
    } catch (error) {
      showError(error);
    } finally {
      setAiBusy(false);
      setAiStatusText('');
    }
  };

  const handleAiMagicGenerate = (input: { prompt: string; target: 'background' | 'layer' }) => {
    void runAction('ai_magic', {
      prompt: input.prompt,
      targetIsSelectedLayer: input.target === 'layer',
    });
  };

  const handleExportJsonProject = () => {
    const blob = new Blob(
      [JSON.stringify({ projectTitle: editor.projectTitle, artboards: editor.boards }, null, 2)],
      { type: 'application/json' },
    );
    downloadBlob(blob, `${editor.projectTitle || 'design-project'}.json`);
  };

  const insertVectorSvg = () => {
    if (!vectorResult?.dataUrl) return;
    void editor.addImageLayer(
      vectorResult.dataUrl,
      'SVG 矢量图',
      vectorResult.width,
      vectorResult.height,
    );
  };

  const downloadVectorSvg = () => {
    if (!vectorResult?.dataUrl) return;
    downloadUrl(vectorResult.dataUrl, `${editor.projectTitle || 'design'}-vector.svg`);
  };

  const handleExport = async (format: string): Promise<void> => {
    setExportOpen(false);
    const filename = (editor.projectTitle || 'aifantas-poster').replace(/\s+/g, '-');
    if (format === 'png' || format === 'jpg') {
      try {
        await downloadBoard(activeBoard, format, filename, 1, true);
        editor.showToast(`已导出无水印高清 ${format.toUpperCase()} 海报`);
      } catch (error) {
        showError(error);
      }
      return;
    }
    if (format === 'transparent') {
      try {
        await downloadBoard(activeBoard, 'png', `${filename}-transparent`, 1, false);
        editor.showToast('已导出透明底 PNG（仅保留图层）');
      } catch (error) {
        showError(error);
      }
      return;
    }
    const isPsd = format === 'psd';
    const existingUrl = isPsd ? layeringResult?.psdUrl : layeringResult?.zipUrl;
    if (existingUrl) {
      downloadUrl(existingUrl, `${filename}.${isPsd ? 'psd' : 'zip'}`);
      editor.showToast(`${isPsd ? 'PSD' : 'ZIP'} 分层文件已开始下载`);
      return;
    }
    if (!confirmAi(isPsd ? '导出 PSD' : '导出 ZIP')) return;
    setAiStatusText(`正在通过 AI 图文分层生成 ${isPsd ? 'PSD' : 'ZIP'} 文件...`);
    try {
      const png = await boardDataUrl(activeBoard, 1, true);
      if (boardRef.current !== activeBoard) return;
      const result = await requestLayerDecompose({
        imageUrl: png,
        title: filename,
        layerCount: 4,
      });
      if (boardRef.current !== activeBoard) return;
      setLayeringState({ board: activeBoard, result });
      const url = isPsd ? result.psdUrl : result.zipUrl;
      if (!url) throw new Error('本次分层未返回对应的下载文件，请核对使用记录。');
      downloadUrl(url, `${filename}.${isPsd ? 'psd' : 'zip'}`);
      editor.showToast(`${isPsd ? 'PSD' : 'ZIP'} 文件导出完成`);
    } catch (error) {
      showError(error);
    } finally {
      aiGateRef.current = false;
      setAiBusy(false);
      setAiStatusText('');
    }
  };

  const closeExport = (focusTrigger: boolean) => {
    setExportOpen(false);
    if (focusTrigger) exportButtonRef.current?.focus({ preventScroll: true });
  };

  const handleExportMenuKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    event.stopPropagation();
    if (event.key === 'Escape' || event.key === 'Tab') {
      closeExport(true);
      return;
    }
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const buttons = Array.from(
      event.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'),
    );
    if (!buttons.length) return;
    const current = buttons.indexOf(document.activeElement as HTMLButtonElement);
    const nextIndex =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? buttons.length - 1
          : (current + (event.key === 'ArrowUp' ? -1 : 1) + buttons.length) % buttons.length;
    buttons[nextIndex]?.focus();
  };

  const selectTemplate = (template: DesignTemplate) => {
    editor.setMobilePanel('');
    editor.selectTemplate(template);
    setOcrResult(null);
    setLayeringState(null);
    setVectorResult(null);
  };

  return (
    <div
      className={`designStudio_studioRoot ${isDark ? 'designStudio_studioRootDark' : ''} design-control-surface`}
      data-testid="design-studio-root"
    >
      <header className="designStudio_topbar">
        <div className="designStudio_topbarLeft">
          <a href="/workbench" aria-label="工作台" className="designStudio_backHomeBtn">
            <ArrowLeft size={15} />
            <span>工作台</span>
          </a>
          <span className="designStudio_topbarDivider" />
          <input
            type="text"
            value={editor.projectTitle}
            onChange={(event) => editor.setProjectTitle(event.target.value)}
            className="designStudio_projectTitleInput"
            aria-label="设计作品名称"
          />
          <span className="designStudio_autosaveBadge">{editor.autosave}</span>
        </div>
        <button
          type="button"
          className="designStudio_compactToggle"
          aria-expanded={editor.mobilePanel === 'assets'}
          onClick={() => toggleMobilePanel('assets')}
        >
          {editor.mobilePanel === 'assets' ? <X size={15} /> : <Images size={15} />}
          {editor.mobilePanel === 'assets' ? '收起' : '素材'}
        </button>
        <div className="designStudio_topbarCenter">
          <div className="designStudio_undoRedoCapsule">
            <button
              type="button"
              className="designStudio_iconActionBtn"
              disabled={!editor.historyCount}
              onClick={editor.undo}
              title="撤销 (⌘Z)"
            >
              <Undo2 size={15} />
            </button>
            <span className="designStudio_capsuleDivider" />
            <button
              type="button"
              className="designStudio_iconActionBtn"
              disabled={!editor.futureCount}
              onClick={editor.redo}
              title="重做 (⌘⇧Z)"
            >
              <Redo2 size={15} />
            </button>
          </div>
          <span className="designStudio_topSizeBadge">
            {activeBoard?.width || 1242} × {activeBoard?.height || 2208} px
          </span>
        </div>
        <div className="designStudio_topbarRight">
          <button
            type="button"
            className="designStudio_themeToggleBtn"
            onClick={toggleAppTheme}
            data-testid="design-theme-toggle"
            title="切换浅色 / 深色主题"
          >
            {isDark ? <Sun size={14} /> : <Moon size={14} />}
            <span>{isDark ? '浅色' : '深色'}</span>
          </button>
          <button
            type="button"
            className="designStudio_secondaryTopBtn"
            disabled={aiBusy}
            title="AI 图文分层"
            aria-label="AI 图文分层"
            onClick={() => {
              editor.setSelectedLayerId('');
              setInspectorTool('ai_layering');
              void runLayerDecompose(4, true);
            }}
          >
            <Layers3 size={14} />
            <span>AI 图文分层</span>
          </button>
          <div className="designStudio_popoverAnchor" ref={exportAnchorRef}>
            <button
              type="button"
              className="designStudio_primaryExportBtn"
              ref={exportButtonRef}
              data-testid="design-export-btn"
              aria-haspopup="menu"
              aria-expanded={exportOpen}
              aria-controls={exportOpen ? 'design-export-menu' : undefined}
              onKeyDown={(event) => {
                if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                  event.preventDefault();
                  event.stopPropagation();
                  editor.setMobilePanel('');
                  setExportOpen(true);
                }
              }}
              onClick={() => {
                editor.setMobilePanel('');
                setExportOpen((open) => !open);
              }}
            >
              <Download size={14} />
              <span>导出下载</span>
              <ChevronDown size={13} />
            </button>
            {exportOpen ? (
              <div
                id="design-export-menu"
                role="menu"
                aria-label="导出下载"
                className="designStudio_exportMenu"
                style={{ width: 264, overflowY: 'auto', overscrollBehavior: 'contain' }}
              >
                <div className="designStudio_exportOptions" onKeyDown={handleExportMenuKeyDown}>
                  {EXPORT_OPTIONS.map((option, index) => (
                    <button
                      key={option.id}
                      type="button"
                      role="menuitem"
                      autoFocus={index === 0}
                      disabled={aiBusy && (option.id === 'package' || option.id === 'psd')}
                      onClick={() => {
                        exportButtonRef.current?.focus({ preventScroll: true });
                        void handleExport(option.id);
                      }}
                    >
                      <span>{option.label}</span>
                      <span>{option.hint}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </div>
        <button
          type="button"
          className="designStudio_compactToggle"
          aria-expanded={editor.mobilePanel === 'tools'}
          onClick={() => toggleMobilePanel('tools')}
        >
          {editor.mobilePanel === 'tools' ? <X size={15} /> : <SlidersHorizontal size={15} />}
          {editor.mobilePanel === 'tools' ? '收起' : '编辑'}
        </button>
      </header>

      <div className="designStudio_workspaceBody" data-panel={editor.mobilePanel}>
        {editor.mobilePanel ? (
          <button
            type="button"
            className="designStudio_panelShade"
            aria-label="关闭侧栏"
            onClick={() => editor.setMobilePanel('')}
          />
        ) : null}
        <ResourceDrawer
          activeTab={editor.activeTool}
          onChangeTab={editor.setActiveTool}
          collapsed={editor.collapsed}
          onToggleCollapse={() => editor.setCollapsed((value) => !value)}
          activeTemplateId={activeBoard?.templateId}
          activeSeriesId={activeBoard?.seriesId || 'human-rights'}
          onSelectTemplate={selectTemplate}
          onAddTextPreset={editor.addTextPreset}
          onAddShapeLayer={editor.addShapeLayer}
          onAddAssetElement={editor.addAssetElement}
          onAddImageFile={(src, name, width, height) => {
            void editor.addImageLayer(src, name, width, height);
          }}
          onApplyBackgroundPreset={editor.applyBackgroundPreset}
          onUploadBackgroundImage={(file) => {
            void editor.uploadBackgroundImage(file);
          }}
          onStartLayeringFromFile={(file) => {
            void layerDecomposeFromFile(file);
          }}
          onAiMagicGenerate={handleAiMagicGenerate}
          aiBusy={aiBusy}
          savedDrafts={editor.savedDrafts}
          onSaveCurrentDraft={editor.saveDraft}
          onLoadSavedDraft={editor.loadDraft}
          onDeleteSavedDraft={editor.deleteDraft}
          onAddBlankBoard={editor.addNewBoard}
        />
        <Stage
          editor={editor}
          onQuickAiEditLayer={() => {
            setInspectorTool('ai_edit');
            editor.setMobilePanel('tools');
          }}
          onQuickWatermarkFreeExport={() => {
            void handleExport('png');
          }}
          onSubmitMask={(maskDataUrl) => {
            void runAction(editor.maskMode.action, {
              prompt: editor.maskMode.prompt,
              maskDataUrl,
            });
          }}
          aiBusy={aiBusy}
        />
        <Inspector
          editor={editor}
          activeTool={inspectorTool}
          onSelectTool={setInspectorTool}
          aiBusy={aiBusy}
          aiStatusText={aiStatusText}
          ocrResult={ocrResult}
          layeringResult={layeringResult}
          vectorResult={vectorResult}
          onRunAiAction={(action, options) => {
            void runAction(action as AiAction, options);
          }}
          onRunUpscale={(scale) => {
            void runUpscale(scale);
          }}
          onRunTextOcr={(lang) => {
            void runTextOcr(lang);
          }}
          onApplyTextRepaint={applyTextRepaint}
          onConvertOcrToTextLayers={convertOcrToTextLayers}
          onRunLayerDecompose={(count) => {
            void runLayerDecompose(count);
          }}
          onRunVectorize={(levels) => {
            void runVectorize(levels);
          }}
          onInsertVectorSvg={insertVectorSvg}
          onDownloadVectorSvg={downloadVectorSvg}
          onExportJsonProject={handleExportJsonProject}
        />
      </div>

      {toast ? (
        <div className="designStudio_toastBanner" role="status">
          <span>{toast.message}</span>
          {toast.needsLogin ? (
            <button
              type="button"
              className="designStudio_toastActionBtn"
              onClick={() => openLogin()}
            >
              立即登录
            </button>
          ) : null}
          {toast.needsCredits ? (
            <button
              type="button"
              className="designStudio_toastActionBtn"
              onClick={() => navigate('/packages')}
            >
              升级 / 充值
            </button>
          ) : null}
          <button
            type="button"
            className="designStudio_tinyIconBtn"
            onClick={() => editor.setToast(null)}
          >
            <X size={13} />
          </button>
        </div>
      ) : null}
    </div>
  );
}
