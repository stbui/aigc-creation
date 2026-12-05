import { useCallback, useRef, useState } from 'react';

import { DEFAULT_TARGET_LANG } from './constants';
import {
  PRODUCT_TOOL_DROPZONE,
  PRODUCT_TOOL_PAGE,
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
  ToolCard,
  ToolHistoryPane,
  ToolShell,
  ToolSwitch,
  productSourcePane,
  productSourceUploadPreview,
} from './components';
import { useToolTask } from './hooks';
import { languageLabelOf, languageOptions, translatePayload } from './utils';

/**
 * 图片翻译 —— 1:1 复刻线上实拍 线上实拍
 *
 * 实拍结构 (image-translate-page):
 *   上传卡: * 上传图片
 *   翻译语言卡 (image-translate-settings):
 *     目标语言 select 10 项 (默认简体中文): 简体中文/English/Русский/Español/
 *       Deutsch/日本語/한국어/Português/Bahasa Indonesia/ไทย
 *     保护商品主体: role=switch, 默认开 (aria-checked=true)
 *   高级设置: 仅"画质 1K" (线上实拍该页无比例档位, 翻译保持原图比例)
 *   提交: 立即翻译 (消耗价由后端下发); 提示行 "* 确认素材和参数后提交，右侧会展示翻译结果。"
 *   描述: 智能翻译图片文字，保留原版式快速本地化
 *
 * 诚实披露: image_translate 必须由真实多模态 / 图像模型完成, 本地不提供生成算法。
 * 没有可用模型通道时后端判 failed/42204 并退款,
 * 本页据 runtime 提前禁用提交并说明原因, 不交付任何占位图。
 */

export function ImageTranslatePage() {
  const { submitting, result, setResult, run, invalidate } = useToolTask({ capability: 'image_translate', successMessage: '翻译结果已生成' });
  const lastImageId = useRef<string | null>(null);

  const [targetLang, setTargetLang] = useState(DEFAULT_TARGET_LANG);
  const [protect, setProtect] = useState(true);
  const [sourceUrl, setSourceUrl] = useState('');

  const handleHistoryReuse = () => {
    setSourceUrl('');
    setResult(null);
  };

  return (
    <>
      <h1 className="sr-only">图片翻译</h1>
      <ToolShell
      capability="image_translate"
      pageClass={`${PRODUCT_TOOL_PAGE} product-retouch-page image-translate-page`}
      title="图片翻译"
      desc="智能翻译图片文字，保留原版式快速本地化"
      upload={{
        title: '上传图片',
        required: true,
        max: 1,
        hint: '点击、拖拽或粘贴图片上传，最多 1 张',
        dropzoneClassName: PRODUCT_TOOL_DROPZONE,
      }}
      replaceUpload
      onImagesChange={useCallback((images) => {
        const id = images[0]?.id ?? null;
        if (lastImageId.current === id) return;
        lastImageId.current = id;
        setSourceUrl('');
        invalidate();
      }, [invalidate])}
      renderUploadPreview={productSourceUploadPreview('待翻译图片')}
      settings={{ resolution: true }}
      submitLabel="立即翻译"
      emptyVideo="/static/mp4/05_tpfy.mp4"
      emptyDesc="上传图片后，翻译结果将在此处展示"
      formValid
      submitting={submitting}
      result={result}
      resultTag={languageLabelOf(languageOptions(), targetLang)}
      resultCompare={
        result?.status === 'succeeded' && result.url && sourceUrl
          ? { beforeUrl: sourceUrl, beforeLabel: '参考图片', afterLabel: '翻译结果' }
          : undefined
      }
      onSubmit={(inputs, settings) => {
        setSourceUrl(inputs[0]?.url ?? '');
        return run(inputs, translatePayload(targetLang, protect, settings));
      }}
      sourcePane={productSourcePane('待翻译图片')}
      onHistoryReuse={handleHistoryReuse}
      trailingPane={
        <ToolHistoryPane capability="image_translate" refreshKey={result?.url} emptyText="暂无翻译记录" />
      }
    >
      <ToolCard title="翻译语言" dense>
        {/* Select 不用 <label> 包裹: label 会把点击转发给内部 input, 导致下拉打开即关闭 */}
        <div className="flex flex-col gap-1.5">
          <span className="text-[13px] leading-[17.5px] text-[color:var(--wb-text)]">目标语言</span>
          <Select value={targetLang} onValueChange={(next) => setTargetLang(String(next))}>
            <SelectTrigger aria-label="目标语言" className="w-full text-[13px]">
              <SelectValue placeholder="请选择" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {languageOptions().map((l) => (
                  <SelectItem key={String(l.value)} value={String(l.value)}>
                    {l.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
        <ToolSwitch label="保护商品主体" checked={protect} onChange={setProtect} />
      </ToolCard>
      </ToolShell>
    </>
  );
}
