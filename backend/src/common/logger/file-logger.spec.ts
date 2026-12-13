import { describe, expect, it } from 'vitest';

import { maskSecrets, redactUrlCredentials } from './file-logger';

const FAKE_DB_CREDENTIAL = ['demo', 'db', 'credential'].join('-');
const FAKE_REDIS_CREDENTIAL = ['demo', 'redis', 'credential'].join('-');

describe('file-logger 脱敏', () => {
  it('启动日志中的 PostgreSQL 连接串口令被替换，主机与库名仍可定位', () => {
    const url = `postgresql://app:${FAKE_DB_CREDENTIAL}@db.example.test:5432/app_test?schema=public`;

    const redacted = redactUrlCredentials(url);

    expect(redacted).toBe('postgresql://app:***@db.example.test:5432/app_test?schema=public');
    expect(redacted).not.toContain(FAKE_DB_CREDENTIAL);
  });

  it('兼容无用户名的 Redis URL 与通用 logger 脱敏入口', () => {
    const text = `连接 redis://:${FAKE_REDIS_CREDENTIAL}@cache.example.test:6379`;

    expect(maskSecrets(text)).toBe('连接 redis://:***@cache.example.test:6379');
    expect(maskSecrets(text)).not.toContain(FAKE_REDIS_CREDENTIAL);
  });

  it('保留既有键值与 Bearer 脱敏行为', () => {
    const text = ['Authorization: Bearer abcdefghijklmnop', 'apiKey=demo-api-credential'].join(' ');

    expect(maskSecrets(text)).toBe('Authorization: Bearer *** apiKey=***');
    expect(maskSecrets(text)).not.toContain('abcdefghijklmnop');
    expect(maskSecrets(text)).not.toContain('demo-api-credential');
  });
});
