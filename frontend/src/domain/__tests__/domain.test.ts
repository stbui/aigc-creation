import { describe, expect, it } from 'vitest';

import type { ToolResult } from '../../components/toolShellTypes';
import {
  assetIdForUrl,
  buildDownloadName,
  mediaExtension,
  modalityOfFormat,
  safeFileSegment,
  urlExtension,
} from '../media';
import {
  canTransition,
  isTerminal,
  stateOfPollTimeout,
  stateOfTaskStatus,
  transitionTable,
} from '../generation/taskState';

/**
 * 媒体 / 生成领域的判据。
 *
 * 覆盖两类此前**没有单测**的真实缺陷：
 *   1. 扩展名：后端 `format` 是 mime，旧实现会产出 `x.image/png`；
 *   2. 状态：`cancelled` 与 `timed_out` 的边界，以及终态不可回写。
 */

describe('mediaExtension：mime 与裸扩展名', () => {
  it('mime 走查表', () => {
    expect(mediaExtension('image/png')).toBe('png');
    expect(mediaExtension('image/jpeg')).toBe('jpg');
    expect(mediaExtension('video/mp4')).toBe('mp4');
    expect(mediaExtension('video/webm')).toBe('webm');
  });

  it('mime 带参数时只取主类型，且大小写不敏感', () => {
    expect(mediaExtension('image/png; charset=binary')).toBe('png');
    expect(mediaExtension('IMAGE/PNG')).toBe('png');
  });

  it('未登记的 mime 取 subtype，剥掉 x- 前缀与 +suffix', () => {
    expect(mediaExtension('image/heic')).toBe('heic');
    expect(mediaExtension('video/x-matroska')).toBe('matroska');
    expect(mediaExtension('application/vnd.rar')).toBe('rar');
    expect(mediaExtension('image/svg+xml')).toBe('svg');
  });

  it('裸扩展名原样返回（存量页面与单测按裸名断言）', () => {
    expect(mediaExtension('jpeg')).toBe('jpeg');
    expect(mediaExtension('.PNG')).toBe('png');
  });

  it('空值给 fallback，不猜 jpg', () => {
    expect(mediaExtension(undefined)).toBe('png');
    expect(mediaExtension('')).toBe('png');
    expect(mediaExtension(null, 'mp4')).toBe('mp4');
    expect(mediaExtension('...')).toBe('png');
  });
});

describe('urlExtension：从链接兜底取扩展名', () => {
  it('忽略查询串与锚点', () => {
    expect(urlExtension('/uploads/output-1.png?w=640')).toBe('png');
    expect(urlExtension('https://cdn.example.com/a/b.webp#x')).toBe('webp');
  });

  it('没有后缀或后缀过长时给 fallback', () => {
    expect(urlExtension('https://cdn.example.com/signed/abc123')).toBe('png');
    expect(urlExtension('https://cdn.example.com/a.verylongext')).toBe('png');
    expect(urlExtension(undefined)).toBe('png');
    expect(urlExtension('https://cdn.example.com/a.')).toBe('png');
  });

  it('签名路径段不被当成扩展名', () => {
    expect(urlExtension('/uploads/202612/7elj4w?X-Amz-Signature=a1b2c3', 'jpg')).toBe('jpg');
  });
});

describe('assetIdForUrl：预览地址反查素材 id', () => {
  it('命中候选时返回素材 id，而不是地址', () => {
    expect(assetIdForUrl('/uploads/a.png', [{ id: 'asset-a', url: '/uploads/a.png' }])).toBe(
      'asset-a',
    );
  });

  it('候选列表按顺序匹配，带 null 也不影响', () => {
    expect(assetIdForUrl('/uploads/b.png', [null, { id: 'asset-b', url: '/uploads/b.png' }])).toBe(
      'asset-b',
    );
  });

  it('没有候选项时回落地址本身（静态资源）', () => {
    expect(assetIdForUrl('/static/template.png', [{ id: 'asset-a', url: '/uploads/a.png' }])).toBe(
      '/static/template.png',
    );
  });

  it('候选只有 assetId（ToolResult 产出形状）时返回 assetId，而不是地址', () => {
    // useToolTask 的产出是 ToolResult：`status / url / assetId`，没有 `id`。
    const result: ToolResult = { status: 'succeeded', url: '/uploads/out.png', assetId: 'asset-out' };
    expect(assetIdForUrl('/uploads/out.png', [result])).toBe('asset-out');
  });

  it('候选的 url 不匹配时仍回落地址本身', () => {
    const result: ToolResult = { status: 'succeeded', url: '/uploads/other.png', assetId: 'asset-out' };
    expect(assetIdForUrl('/uploads/out.png', [result])).toBe('/uploads/out.png');
  });

  it('候选 id 为空串时继续匹配后续候选的 assetId', () => {
    expect(
      assetIdForUrl('/uploads/c.png', [
        { id: '', url: '/uploads/c.png' },
        { assetId: 'asset-c', url: '/uploads/c.png' },
      ]),
    ).toBe('asset-c');
  });

  it('地址为空时返回空串', () => {
    expect(assetIdForUrl(null)).toBe('');
    expect(assetIdForUrl('')).toBe('');
  });
});

describe('buildDownloadName', () => {
  it('mime 格式不再把斜杠带进文件名', () => {
    const name = buildDownloadName({
      prefix: 'product-detail',
      label: '首屏主视觉',
      id: 'abcdef123456',
      format: 'image/png',
    });
    expect(name).toBe('product-detail-首屏主视觉-123456.png');
  });

  it('空 label 自动跳过，不留下连续分隔符', () => {
    const name = buildDownloadName({
      prefix: 'works',
      id: 'abcdef123456',
      format: 'video/mp4',
    });
    expect(name).toBe('works-123456.mp4');
  });

  it('id 尾段长度可调，素材库用 6', () => {
    expect(buildDownloadName({ prefix: 'asset', id: 'asset-000042', format: 'png' })).toBe(
      'asset-000042.png',
    );
  });

  it('裸扩展名原样保留，与既有批次下载口径一致', () => {
    expect(
      buildDownloadName({ prefix: 'demo', label: '首屏图', id: 'abcdef123456', format: 'jpeg' }),
    ).toBe('demo-首屏图-123456.jpeg');
  });

  it('非法字符被清洗，空格保留', () => {
    expect(safeFileSegment('a/b:c*d?e"f<g>h|i')).toBe('a-b-c-d-e-f-g-h-i');
    expect(buildDownloadName({ prefix: 'x', label: 'SKU 白底/正面', format: 'image/jpeg' })).toBe(
      'x-SKU 白底-正面.jpg',
    );
  });

  it('全空片段回落到 download', () => {
    expect(buildDownloadName({ prefix: ' ', format: '' })).toBe('download.png');
  });
});

describe('modalityOfFormat', () => {
  it('按 mime 前缀判定，缺省图片', () => {
    expect(modalityOfFormat('video/mp4')).toBe('video');
    expect(modalityOfFormat('VIDEO/MP4')).toBe('video');
    expect(modalityOfFormat('image/png')).toBe('image');
    expect(modalityOfFormat(undefined)).toBe('image');
  });
});

describe('taskState 转移表', () => {
  it('终态集合固定为四个', () => {
    expect(isTerminal('succeeded')).toBe(true);
    expect(isTerminal('failed')).toBe(true);
    expect(isTerminal('cancelled')).toBe(true);
    expect(isTerminal('timed_out')).toBe(true);
    expect(isTerminal('running')).toBe(false);
    expect(isTerminal('submission_unknown')).toBe(false);
  });

  it('成功不能被轮询迟到响应退回 running', () => {
    expect(canTransition('succeeded', 'running')).toBe(false);
    expect(canTransition('failed', 'running')).toBe(false);
    expect(canTransition('cancelled', 'running')).toBe(false);
  });

  it('提交阶段拿到 taskId 后进入 queued/running，拿不到则进 submission_unknown', () => {
    expect(canTransition('submitting', 'queued')).toBe(true);
    expect(canTransition('submitting', 'submission_unknown')).toBe(true);
    expect(canTransition('submitting', 'succeeded')).toBe(false);
  });

  it('cancelled 与 timed_out 是两条独立终态，互不可达', () => {
    expect(canTransition('cancelled', 'timed_out')).toBe(false);
    expect(canTransition('timed_out', 'cancelled')).toBe(false);
  });

  it('timed_out 只能从在途的 queued / running 进入', () => {
    expect(canTransition('queued', 'timed_out')).toBe(true);
    expect(canTransition('running', 'timed_out')).toBe(true);
  });

  it('未提交、结果不明与其它终态都不能进入 timed_out', () => {
    expect(canTransition('idle', 'timed_out')).toBe(false);
    expect(canTransition('ready', 'timed_out')).toBe(false);
    expect(canTransition('submitting', 'timed_out')).toBe(false);
    expect(canTransition('submission_unknown', 'timed_out')).toBe(false);
    expect(canTransition('succeeded', 'timed_out')).toBe(false);
    expect(canTransition('failed', 'timed_out')).toBe(false);
  });

  it('timed_out 进入后与其它终态一致，只回到 idle / ready', () => {
    expect(canTransition('timed_out', 'idle')).toBe(true);
    expect(canTransition('timed_out', 'ready')).toBe(true);
    expect(canTransition('timed_out', 'running')).toBe(false);
    expect(canTransition('timed_out', 'queued')).toBe(false);
  });

  it('每个状态至少有一条入边，防止出现不可达状态', () => {
    const table = transitionTable();
    const targets = new Set(table.flatMap(([, to]) => to));
    for (const [from] of table) {
      expect(targets.has(from)).toBe(true);
    }
  });

  it('target 值必须出现在转移表里，防止手写边漏登记', () => {
    const table = transitionTable();
    expect(table.length).toBe(12);
    for (const [from, targets] of table) {
      for (const to of targets) {
        expect(canTransition(from, to)).toBe(true);
      }
    }
  });
});

describe('stateOfTaskStatus', () => {
  it('后端状态逐一映射', () => {
    expect(stateOfTaskStatus('queued')).toBe('queued');
    expect(stateOfTaskStatus('running')).toBe('running');
    expect(stateOfTaskStatus('succeeded')).toBe('succeeded');
    expect(stateOfTaskStatus('failed')).toBe('failed');
    expect(stateOfTaskStatus('cancelled')).toBe('cancelled');
  });

  it('未知状态按失败处理，不静默等待到超时', () => {
    expect(stateOfTaskStatus('pending')).toBe('failed');
    expect(stateOfTaskStatus('')).toBe('failed');
  });

  it('轮询超时是前端独有终态，与后端状态分开建模', () => {
    expect(stateOfPollTimeout()).toBe('timed_out');
    expect(isTerminal(stateOfPollTimeout())).toBe(true);
    // 超时由轮询窗口耗尽产生，必须是在途状态（queued / running）的合法去向。
    expect(canTransition('running', stateOfPollTimeout())).toBe(true);
    expect(canTransition('queued', stateOfPollTimeout())).toBe(true);
    expect(canTransition('succeeded', stateOfPollTimeout())).toBe(false);
    // 后端 cancelled 不能映射成 timed_out：两者对用户解释与账单处置不同。
    expect(stateOfTaskStatus('cancelled')).not.toBe(stateOfPollTimeout());
  });
});
