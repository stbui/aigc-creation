import { useCallback, useRef, useState } from 'react';

import { MODE_LABEL, MODE_OPTIONS, MODE_PILLS, NOTE_MAX_LENGTH, NOTE_TEXTAREA, RETOUCH_CARD } from './constants';
import {
  PRODUCT_TOOL_DROPZONE,
  PRODUCT_TOOL_PAGE,
  PillOptions,
  ToolCard,
  ToolHistoryPane,
  ToolShell,
  productSourcePane,
  productSourceUploadPreview,
} from './components';
import { useToolTask } from './hooks';
import { retouchPayload } from './utils';

/**
 * 产品精修 —— 1:1 复刻线上实拍 线上实拍
 *
 * 实拍结构 (product-retouch-page):
 *   上传卡: * 上传图片
 *   精修模式卡 (retouch-mode-options): 6 项单选 pill, 默认"综合精修" ——
 *     综合精修 / 质感增强 / 瑕疵修复 / 色彩校正 / 提升清晰度 / 材质强化
 *   补充要求卡: textarea, placeholder "如：去掉电镀件上的指纹，让皮革看起来更有光泽", maxlength 200
 *   高级设置: 比例 原比例 / 画质 1K
 *   提交: 立即生成 (消耗价由后端下发); 描述: 商品图去瑕疵，提高清晰度
 *
 * 诚实披露: enhance 只走真实图像模型；本地不执行亮度/锐化等像素处理，也不会在
 * 无模型通道时伪造精修结果。6 个模式映射的线上实拍模板码只留在任务参数快照里
 * （上游是服务端模板 ID，本地没有模板系统），实际提示词由后端按 mode 生成
 * 6 条差异化画面要求；比例 / 画质走协议字段，不写进提示词。
 */

export function ProductRetouchPage() {
  const { submitting, result, setResult, run, invalidate } = useToolTask({ capability: 'enhance', successMessage: '精修结果已生成' });
  const lastImageId = useRef<string | null>(null);

  const [mode, setMode] = useState('comprehensive');
  const [note, setNote] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');

  const handleHistoryReuse = () => {
    setSourceUrl('');
    setResult(null);
  };

  return (
    <>
      <h1 className="sr-only">产品精修</h1>
      <ToolShell
      capability="enhance"
      pageClass={`${PRODUCT_TOOL_PAGE} product-retouch-page`}
      title="产品精修"
      desc="商品图去瑕疵，提高清晰度"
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
      renderUploadPreview={productSourceUploadPreview('待精修商品图')}
      settings={{ ratio: true, resolution: true }}
      submitLabel="立即生成"
      emptyVideo="/static/mp4/04_cpjx.mp4"
      emptyDesc="上传图片并选择精修模式后，结果将在此处展示"
      formValid
      submitting={submitting}
      result={result}
      resultTag={MODE_LABEL[mode]}
      resultCompare={
        result?.status === 'succeeded' && result.url && sourceUrl
          ? { beforeUrl: sourceUrl, beforeLabel: '参考图片', afterLabel: '精修结果' }
          : undefined
      }
      onSubmit={(inputs, settings) => {
        setSourceUrl(inputs[0]?.url ?? '');
        return run(inputs, retouchPayload(mode, note, settings));
      }}
      sourcePane={productSourcePane('待精修商品图')}
      onHistoryReuse={handleHistoryReuse}
      trailingPane={
        <ToolHistoryPane capability="enhance" refreshKey={result?.url} emptyText="暂无精修记录" />
      }
    >
      <ToolCard title="精修模式" className={RETOUCH_CARD}>
        <div className={MODE_PILLS}>
          <PillOptions options={MODE_OPTIONS} value={mode} onChange={setMode} ariaLabel="精修模式" />
        </div>
      </ToolCard>

      <ToolCard title="补充要求（选填）" className={RETOUCH_CARD}>
        <textarea
          className={NOTE_TEXTAREA}
          maxLength={NOTE_MAX_LENGTH}
          value={note}
          placeholder="如：去掉电镀件上的指纹，让皮革看起来更有光泽"
          onChange={(e) => setNote(e.target.value)}
        />
      </ToolCard>
      </ToolShell>
    </>
  );
}
