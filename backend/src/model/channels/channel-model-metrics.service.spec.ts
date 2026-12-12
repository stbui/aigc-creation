import { describe, expect, it } from 'vitest';

import { ChannelModelMetricsService } from './channel-model-metrics.service';

type Sample = { status: string; durationMs: number; createdAt: Date };

function windowsOf(logs: Sample[]) {
  const service = new ChannelModelMetricsService({} as never, {} as never, {} as never);
  return (
    service as unknown as {
      windowsFor: (rows: Sample[]) => Record<
        'day' | 'week',
        {
          samples: number;
          success: number;
          failed: number;
          successRate: number | null;
          p95DurationMs: number | null;
          avgDurationMs: number | null;
          sampled: boolean;
        }
      >;
    }
  ).windowsFor(logs);
}

const HOUR = 3_600_000;

describe('ChannelModelMetricsService.windowsFor', () => {
  it('同一批日志一次遍历分别落入 24 小时与 7 天窗口', () => {
    const now = Date.now();
    const windows = windowsOf([
      { status: 'success', durationMs: 100, createdAt: new Date(now - 1 * HOUR) },
      { status: 'failed', durationMs: 300, createdAt: new Date(now - 2 * HOUR) },
      // pending 不是线路好坏的证据：进 inWindow 计数，但不进样本与成功率
      { status: 'pending', durationMs: 50, createdAt: new Date(now - 3 * HOUR) },
      { status: 'success', durationMs: 1000, createdAt: new Date(now - 3 * 24 * HOUR) },
      { status: 'success', durationMs: 5000, createdAt: new Date(now - 8 * 24 * HOUR) },
    ]);

    expect(windows.day).toMatchObject({
      samples: 2,
      success: 1,
      failed: 1,
      successRate: 0.5,
      p95DurationMs: 300,
      avgDurationMs: 200,
      sampled: false,
    });
    expect(windows.week).toMatchObject({
      samples: 3,
      success: 2,
      failed: 1,
      p95DurationMs: 1000,
      avgDurationMs: 467,
      sampled: false,
    });
    expect(windows.week.successRate).toBeCloseTo(2 / 3);
  });

  it('无样本时成功率为 null，且超过采样上限时如实标记 sampled', () => {
    expect(windowsOf([]).day).toMatchObject({
      samples: 0,
      successRate: null,
      p95DurationMs: null,
      avgDurationMs: null,
      sampled: false,
    });

    const now = Date.now();
    const many = Array.from({ length: 2001 }, () => ({
      status: 'success',
      durationMs: 10,
      createdAt: new Date(now - HOUR),
    }));
    expect(windowsOf(many).day.sampled).toBe(true);
  });
});

