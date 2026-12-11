import { afterEach, describe, expect, it } from 'vitest';
import { SettingsService } from './settings.service';

function store(): Map<string, unknown> {
  return (SettingsService as unknown as { runtimeValues: Map<string, unknown> }).runtimeValues;
}

/**
 * `webBase()` 是邮件、OAuth、支付回跳唯一的站点基址入口。
 * 三类链接都直接做字符串拼接，末尾多余的斜杠会拼出 `//reset-password` 这类错误路径。
 */
describe('SettingsService.webBase', () => {
  const key = 'system.webBase';

  afterEach(() => {
    store().delete(key);
  });

  it('falls back to the local dev origin when unset or blank', () => {
    store().delete(key);
    expect(SettingsService.webBase()).toBe('http://localhost:5100');

    store().set(key, '');
    expect(SettingsService.webBase()).toBe('http://localhost:5100');
  });

  it('keeps a configured origin as-is and strips trailing slashes', () => {
    store().set(key, 'https://431103.com');
    expect(SettingsService.webBase()).toBe('https://431103.com');

    store().set(key, 'https://431103.com/');
    expect(SettingsService.webBase()).toBe('https://431103.com');

    store().set(key, 'https://431103.com///');
    expect(SettingsService.webBase()).toBe('https://431103.com');
  });
});

