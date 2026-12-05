import { useCallback, useRef, useState } from 'react';
import { Plus } from 'lucide-react';

import { BackgroundSourcePreview } from './BackgroundSourcePreview';
import { BackgroundRemoveIntro } from './BackgroundRemoveIntro';
import { BackgroundRemoveUploadPreview } from './BackgroundRemoveUploadPreview';
import { BackgroundResultPane } from './BackgroundResultPane';
import {
  CANVAS_TOOL_DROPZONE_WITH_PLAIN,
  ColorStudio,
  SplitPanel,
  ToolCard,
  useToolWorkspace,
  type ToolAsset,
} from './components';
import { BACKGROUND_REMOVE_PAGE } from './backgroundRemovePageClasses';
import { DEFAULT_CUSTOM_COLOR, MATTING_COLOR_SWATCHES } from './constants';
import { useApp, useCreditCost, useToolTask } from './hooks';
import { colorLabelOf, isValidHexColor, normalizeHexColor } from './utils';

/**
 * 一键抠图 —— 1:1 复刻线上实拍 线上实拍
 *
 * 实拍结构 (background-remove-page):
 *   上传卡: * 上传图片 (同 local-redraw 共享 dropzone 样式)
 *   背景颜色卡 (background-color-card): 7 项色板 ——
 *     透明底(棋盘格, 默认) / 白色 / 浅蓝 #82CEF3 / 蓝色 #3988E9 /
 *     红色 #FF0B22 / 深红 #A8001B / 自定义颜色 (调色盘图标 + HEX 输入)
 *   高级设置: 仅"比例 原比例" (线上实拍该页无画质档位, 输出保持输入分辨率)
 *   提交: 开始抠图 (creditCost=0, 即「限时免费」的价格语义); 描述: 上传图片后，自动去除图片背景
 *
 * 诚实披露: matting 由真实图像模型完成主体分割与背景替换；
 * 抠图边缘质量取决于当前模型通道能力。
 *
 * 骨架统一走 `SplitPanel`（与商品主图 / 去水印同源），左栏上传与提交由
 * `ToolWorkspacePane` 渲染，上传位 / 灯箱 / 素材库状态收在 `useToolWorkspace`。
 * 板块拆分见 `docs/design/standards/frontend-module-conventions.md`：上传预览
 * `BackgroundRemoveUploadPreview`、空态 `BackgroundRemoveIntro`、结果面板
 * `BackgroundResultPane`；颜色状态与提交仍留在 `page.tsx`。
 */

/** 平板档：上传标题行与动作组收紧到 4px（与产品系工具页一致） */
const PAGE_TW =
  'min-[901px]:max-[1366px]:[&_[data-slot=image-upload-header]]:gap-1! min-[901px]:max-[1366px]:[&_[data-slot=image-upload-actions]]:gap-1!';

export function BackgroundRemovePage() {
  const { message } = useApp();
  const { submitting, result, run, invalidate } = useToolTask({
    capability: 'matting',
    successMessage: '抠图结果已生成',
  });

  const [selectedColor, setSelectedColor] = useState('transparent');
  const [customColor, setCustomColor] = useState(DEFAULT_CUSTOM_COLOR);
  const [customAlpha, setCustomAlpha] = useState(100);
  /*
   * 结果编辑器需要原图做对比；提交时记录本次实际输入与比例，避免用户随后
   * 换图/改设置时把旧结果和新素材拼在一起。比例变更通过共享提交区回调实时同步。
   */
  const [sourceUrl, setSourceUrl] = useState('');
  const [outputRatio, setOutputRatio] = useState('original');
  const lastImageIdRef = useRef<string | null>(null);
  const creditCost = useCreditCost('matting');
  const customColorValid = isValidHexColor(customColor);

  const colorLabel = colorLabelOf(selectedColor, customColor, customAlpha);

  const handleImagesChange = useCallback(
    (images: ToolAsset[]) => {
      const next = images[0];
      const nextId = next?.id ?? null;
      if (lastImageIdRef.current === nextId) return;
      lastImageIdRef.current = nextId;
      setSourceUrl('');
      invalidate();
    },
    [invalidate],
  );

  const workspace = useToolWorkspace({
    capability: 'matting',
    pageClass: `${BACKGROUND_REMOVE_PAGE} ${PAGE_TW}`,
    title: '一键抠图',
    desc: '上传图片后，自动去除图片背景',
    upload: {
      title: '上传图片',
      required: true,
      max: 1,
      hint: '点击、拖拽或粘贴图片上传，最多 1 张',
      promptIcon: <Plus size={22} />,
      dropzoneClassName: CANVAS_TOOL_DROPZONE_WITH_PLAIN,
    },
    replaceUpload: true,
    onImagesChange: handleImagesChange,
    renderUploadPreview: (uploads, controls) => {
      const image = uploads[0];
      if (!image) return null;
      return (
        <BackgroundRemoveUploadPreview
          image={image}
          uploading={controls.uploading}
          onPreview={() => controls.preview(image)}
          onOpen={controls.open}
        />
      );
    },
    settings: { ratio: true },
    submitLabel: '开始抠图',
    creditLabel: creditCost === 0 ? '限时免费' : undefined,
    emptyDesc: '上传图片后，抠除背景的结果将在此处展示',
    formValid: selectedColor !== 'custom' || customColorValid,
    submitting,
    result,
    resultTag: colorLabel,
    sourcePane: (images) => {
      const image = images[0];
      if (!image) return <BackgroundRemoveIntro />;
      return (
        <div className="flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-transparent">
          <BackgroundSourcePreview key={image.url} image={image} />
        </div>
      );
    },
    onSettingsChange: (settings) => setOutputRatio(settings.ratio),
    onSubmit: async (inputs, settings) => {
      if (selectedColor === 'custom' && !customColorValid) {
        message.error('请输入有效的 HEX 背景色（如 #5546D8）');
        return;
      }
      setSourceUrl(inputs[0]?.url ?? '');
      setOutputRatio(settings.ratio);
      await run(inputs, {
        selectedColor,
        customColor: normalizeHexColor(customColor) ?? '',
        customAlpha,
        ratio: settings.ratio,
        resolution: settings.resolution,
      });
    },
    resultPane:
      result?.status === 'succeeded' && result.url && sourceUrl ? (
        <BackgroundResultPane
          resultUrl={result.url}
          originalUrl={sourceUrl}
          selectedColor={selectedColor}
          customColor={customColor}
          customAlpha={customAlpha}
          outputRatio={outputRatio}
        />
      ) : undefined,
    children: (
      <ToolCard title="背景颜色" className="background-color-card">
        <ColorStudio
          options={MATTING_COLOR_SWATCHES}
          value={selectedColor}
          onChange={setSelectedColor}
          customColor={customColor}
          onCustomColor={setCustomColor}
          customAlpha={customAlpha}
          onCustomAlpha={setCustomAlpha}
          onClear={() => setSelectedColor('transparent')}
          clearLabel="透明底"
          ariaLabel="背景颜色"
        />
      </ToolCard>
    ),
  });

  return (
    <SplitPanel
      title="一键抠图"
      className={workspace.className}
      pane={workspace.pane}
      overlays={workspace.overlays}
    >
      {workspace.resultPane}
    </SplitPanel>
  );
}
