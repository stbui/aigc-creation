import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ChevronDown,
  Download,
  LayoutGrid,
  Layers2,
  Moon,
  Redo2,
  SlidersHorizontal,
  Sun,
  Undo2,
  X,
} from 'lucide-react';
import { useAuth, useLoginModalState } from '../../context/AuthContext';
import { meApi } from '../../lib/api';
import { DesignSkeleton } from './DesignSkeleton';
import { StudioPopover } from './StudioPopover';
import { taskErrorText } from '../../lib/constants';
import { EXPORT_OPTIONS } from './constants';
import { ResourceDrawer } from './components';
import { useDesignEditor } from './hooks';
import { Inspector } from './Inspector';
import { Stage } from './Stage';
import { useDesignAiTask, type DesignTaskResult } from './useDesignAiTask';
import {
  boardDataUrl,
  compositeOnColor,
  downloadBlob,
  downloadBoard,
  downloadUrl,
  vectorizeImage,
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

// 这五个动作都用参考图和文字指令重绘；只有遮罩编辑另外提交蒙版。
function redrawPrompt(action: Exclude<AiAction, 'ai_cutout' | 'ai_white_bg' | 'ai_magic'>, prompt: string, ratio: string) {
  switch (action) {
    case 'ai_expand':
      return [
        `将参考图智能向外延展扩展至 ${ratio || '3:4'} 画幅比例。`,
        '原图主体和版式居中完整保留，边缘区域自然延展背景肌理、氛围光线、装饰延伸元素，无缝衔接无生硬拼缝。',
        prompt && `画面延伸补充说明：${prompt}`,
      ].filter(Boolean).join('\n');
    case 'ai_size_reflow':
      return [
        `将当前商业海报智能延展重构为 ${ratio || '16:9'} 尺寸版式。`,
        '保留核心视觉主题、色彩体系、主标题层级与品牌调性，重新合理排布留白与画面呼吸感，不裁切关键文字与主体。',
        prompt && `版式要求：${prompt}`,
      ].filter(Boolean).join('\n');
    case 'ai_text_repaint':
      return [
        '请在原图基础上进行原位高保真改字替换：严格保持原有字体风格、字号层级、排版位置、颜色质感与背景纹理不变，仅按以下对应关系准确替换文字内容：',
        prompt || '保持版式完整、字体清晰无错别字。',
      ].join('\n');
    case 'ai_erase':
      return [
        '请精准消除画面中遮罩标记或指定的不需要物体/文字/瑕疵，并用自然连贯的背景纹理、光影和色彩无缝修补。',
        prompt ? `需消除对象说明：${prompt}` : '如果存在红色涂抹遮罩，请消除遮罩覆盖内容并自然补全背景。',
        '保持画面其他部分与原图 100% 一致，不要改变主体构图或整体色调。',
      ].join('\n');
    case 'ai_edit':
      return [
        '基于原图与编辑要求进行高保真局部或整体视觉修改：',
        prompt || '优化整体画面光影质感与商业设计美感，保留主体结构与布局节奏。',
        '保持未要求修改区域的构图、清晰度、字体美感与色彩平衡一致。',
      ].join('\n');
  }
}

function classifyError(error: unknown): ClassifiedError {
  const failure = error as {
    classified?: ClassifiedError;
    statusCode?: number;
    status?: number;
    code?: string | number;
    errorCode?: string;
    message?: string;
    payload?: { errorCode?: string; code?: string | number; message?: string; error?: string };
  } | null;
  if (failure?.classified) return failure.classified;
  const payload = failure?.payload;
  const status = Number(failure?.statusCode || failure?.status || 0);
  const code = String(payload?.errorCode || payload?.code || failure?.code || failure?.errorCode || '').trim();
  const message = String(payload?.message || payload?.error || failure?.message || '请求处理失败，请稍后重试').trim();
  const detail = `${message} ${code}`;
  const needsLogin = status === 401 || /^4010[0-3]$|auth|login/i.test(code)
    || /登录|无权访问|authentication required|unauthorized|license/i.test(detail);
  const needsCredits = status === 402 || /^40201$|insufficient|credit/i.test(code)
    || (status === 403 && /积分|余额|quota|credit/i.test(detail))
    || /积分不足|余额不足|insufficient credits/i.test(detail);
  return { message, needsLogin, needsCredits };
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

function taskUrl(result: DesignTaskResult, missingUrl = 'AI 生成完成但未返回可用图片地址'): string {
  if (result.status === 'succeeded') {
    if (!result.url) throw new Error(missingUrl);
    return result.url;
  }
  const code = result.errorCode || (result.status === 'cancelled' ? 'CANCELLED' : undefined);
  throw Object.assign(new Error(taskErrorText(code)), { code });
}

export interface StudioProps {
  theme: 'light' | 'dark';
  toggleAppTheme: () => void;
  onPricing: () => void;
}

export function DesignStudioPage(props: StudioProps) {
  const { token } = useAuth();
  const { authEpoch } = useLoginModalState();
  if (!token) return <DesignStudio key="guest" {...props} />;
  return <MemberStudio key={authEpoch} {...props} />;
}

function MemberStudio(props: StudioProps) {
  const [userId, setUserId] = useState('');
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let current = true;
    let retry: number | undefined;
    let delay = 1500;
    const confirmSession = async () => {
      try {
        const profile = await meApi.profile();
        const id = String(profile?.id ?? '').trim();
        if (id) {
          if (current) setUserId(id);
          return;
        }
      } catch {
        // 401 交给 AuthContext 切回访客；其它失败保留确认页并退避重试。
      }
      if (!current) return;
      setFailed(true);
      retry = window.setTimeout(confirmSession, delay);
      delay = Math.min(30_000, delay * 2);
    };
    void confirmSession();
    return () => {
      current = false;
      window.clearTimeout(retry);
    };
  }, []);
  if (!userId) return <DesignSkeleton message={failed ? '正在重新确认登录状态' : undefined} />;
  return <DesignStudio key={`user:${userId}`} userId={userId} {...props} />;
}

function DesignStudio({ userId, theme, toggleAppTheme, onPricing }: StudioProps & { userId?: string }) {
  const { openLogin } = useAuth();
  const editor = useDesignEditor(userId);
  const { uploadFile, run: runDesignTask, readText, splitImage } = useDesignAiTask();

  const { activeBoard, selectedLayer, toast } = editor;

  const [inspectorTool, setInspectorTool] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [aiStatusText, setAiStatusText] = useState('');
  const aiGateRef = useRef(false);
  const [ocrResult, setOcrResult] = useState<{ items: OcrItem[] } | null>(null);
  const [layeringState, setLayeringState] = useState<{
    board: DesignBoard;
    result: LayeringResult;
  } | null>(null);
  const [vectorResult, setVectorResult] = useState<VectorResult | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const exportButtonRef = useRef<HTMLButtonElement | null>(null);
  const boardRef = useRef<DesignBoard | null>(activeBoard);
  const layeringResult = layeringState?.board === activeBoard ? layeringState.result : null;
  const isDark = theme === 'dark';

  useEffect(() => {
    boardRef.current = activeBoard;
    return () => { boardRef.current = null; };
  }, [activeBoard]);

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
    setExportOpen(false);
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

  const runAction = async (
    action: AiAction,
    options: AiActionOptions = {},
  ): Promise<void> => {
    setAiBusy(true);
    setAiStatusText('AI 正在生成处理结果...');
    try {
      const source = action === 'ai_magic'
        ? { src: '', isLayer: false, layerId: '' }
        : await resolveSource(options.targetIsSelectedLayer !== false);
      if (!userId) return openLogin();
      const ratio = options.aspectRatio || inferAspect(activeBoard.width, activeBoard.height);
      if (action === 'ai_magic') {
        const result = await runDesignTask('free_create', null, {
          prompt: `商业级平面海报视觉创作：\n${options.prompt || '高级感极简商业海报背景视觉，细腻光影，留白充足便于文字排版，无乱码文字'}`,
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

      if (action === 'ai_cutout' || action === 'ai_white_bg') {
        const result = await runDesignTask(
          'matting',
          source.src,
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

      // expand 仅接收位置和占比，不消费延伸说明。整图重绘接收原图、指令和目标画幅。
      const result = await runDesignTask('local_redraw', source.src, {
        region: 'full',
        prompt: redrawPrompt(action, options.prompt || '', ratio),
        ratio,
        imageRatio: ratio,
        outputCount: 1,
        strength: 0.5,
        size: '2k',
      }, options.maskDataUrl);
      const url = taskUrl(result);
      const nextSize = action === 'ai_expand' || action === 'ai_size_reflow' ? expandedSize(ratio) : null;
      // 选层处理也写回背景，只有整板快照需要隐藏原图层。
      editor.updateBoard((board) => ({
        ...board,
        ...nextSize,
        backgroundImage: url,
        backgroundImageOpacity: 100,
        backgroundCrop: null,
        layers: source.isLayer
          ? board.layers
          : (board.layers || []).map((layer) => ({ ...layer, visible: false })),
      }));
      if (nextSize) {
        editor.userZoomedRef.current = false;
        editor.applyFitZoom({ ...activeBoard, ...nextSize });
      }
      editor.showToast('AI 图像处理完成并已更新到画板');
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
      if (!userId) return openLogin();
      const result = await runDesignTask(
        'enhance',
        source.src,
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
      const url = taskUrl(result, '高清放大未返回结果地址');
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
      const source = await resolveSource(true);
      if (!userId) return openLogin();
      const result = await readText(source.src, lang);
      setOcrResult(result);
      if (result.items.length) {
        setInspectorTool('ai_text');
        editor.showToast(`已识别 ${result.items.length} 段文字，可编辑后重绘或转为文字层`);
      } else {
        editor.showToast('未从底图中识别到文字，您可直接双击画布上的文字层进行修改');
      }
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

  const runLayerDecompose = async (count: number, wholeBoard = false, file?: File): Promise<void> => {
    if (!confirmAi(file ? '拆分图片' : '拆分图层')) return;
    setAiStatusText(file ? '正在上传并分析图片进行 AI 图文分层...' : '正在拆解图层并生成 PSD/ZIP 资源...');
    try {
      let base = activeBoard;
      let imageUrl: string;
      let isLayer = false;
      if (file) {
        imageUrl = await uploadFile(file);
        const size = await imageSize(imageUrl);
        base = blankBoard(size.width, size.height, file.name.replace(/\.[^.]+$/, ''));
        base.backgroundImage = imageUrl;
      } else {
        const source = await resolveSource(!wholeBoard);
        imageUrl = source.src;
        isLayer = source.isLayer;
      }
      if (boardRef.current !== activeBoard) return;
      const result = await splitImage({
        imageUrl,
        title: file ? base.name : editor.projectTitle || 'aifantas-poster',
        layerCount: count,
      });
      if (boardRef.current !== activeBoard || !result.layers.length) return;
      const layers = result.layers.map(({ label, url }, index) => normalizeLayer({
        type: 'image', name: label || `${file ? '' : 'AI '}分层 ${index + 1}`, src: url,
        x: 0, y: 0, width: base.width, height: base.height,
      }, index));
      const board = { ...base, layers: file ? layers : [...(base.layers || []), ...layers] };
      editor.updateBoard(() => board);
      if (!isLayer) setLayeringState({ board, result });
      if (file) {
        editor.userZoomedRef.current = false;
        editor.applyFitZoom(board);
        editor.showToast(`AI 图文分层完成，已生成 ${layers.length} 个可独立编辑图层`);
      } else {
        editor.showToast(`AI 图文分层成功！已加入 ${layers.length} 个图层并生成 PSD`);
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
      const source = await resolveSource(true);
      const result = await vectorizeImage(source.src, { levels, maxDim: 180 });
      setVectorResult(result);
      editor.showToast(`SVG 矢量化完成（${result.colorCount} 色路径）`);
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
      const imageUrl = await boardDataUrl(activeBoard, 1, true);
      if (boardRef.current !== activeBoard) return;
      const result = await splitImage({ imageUrl, title: filename, layerCount: 4 });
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
          <Link to="/projects" aria-label="工作台" className="designStudio_backHomeBtn">
            <ArrowLeft size={15} />
            <span>工作台</span>
          </Link>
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
          {editor.mobilePanel === 'assets' ? <X size={15} /> : <LayoutGrid size={15} />}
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
            <Layers2 size={14} />
            <span>AI 图文分层</span>
          </button>
          <div className="designStudio_popoverAnchor">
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
              <StudioPopover
                anchor={exportButtonRef}
                id="design-export-menu"
                role="menu"
                label="导出下载"
                placement="bottom-end"
                width={264}
                onClose={closeExport}
              >
                <div className="designStudio_exportOptions" onKeyDown={handleExportMenuKeyDown}>
                  {EXPORT_OPTIONS.map((option, index) => (
                    <button
                      key={option.id}
                      type="button"
                      role="menuitem"
                      className="app-menu-item"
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
              </StudioPopover>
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
            void runLayerDecompose(4, false, file);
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
          theme={theme}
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
              onClick={onPricing}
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
