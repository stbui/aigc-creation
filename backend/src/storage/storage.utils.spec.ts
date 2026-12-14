import { describe, expect, it } from 'vitest';
import { assertSafeKey, isSdkInstalled, maskSecret, publicObjectUrl } from './storage.utils';

describe('key 与脱敏工具', () => {
  it('拒绝目录穿越 / 绝对路径 / 反斜杠 / 非法字符', () => {
    for (const key of ['../etc/passwd', '/etc/passwd', 'a\\b', '', 'a b.png']) {
      expect(() => assertSafeKey(key)).toThrow();
    }
    expect(() => assertSafeKey('original/202611/a-b_c.png')).not.toThrow();
  });

  it('maskSecret 只保留末 4 位且短值全遮蔽', () => {
    expect(maskSecret('abcdefgh')).toBe('****efgh');
    expect(maskSecret('abc')).toBe('****');
    expect(maskSecret(undefined)).toBeUndefined();
  });
});

describe('publicObjectUrl', () => {
  it('归一化左右多余斜杠后拼接，不产生双斜杠', () => {
    expect(publicObjectUrl('https://cdn.example.com', 'huojue/a.png')).toBe(
      'https://cdn.example.com/huojue/a.png',
    );
    expect(publicObjectUrl('https://cdn.example.com/', '/huojue/a.png')).toBe(
      'https://cdn.example.com/huojue/a.png',
    );
    expect(publicObjectUrl('  https://cdn.example.com//  ', ' /a.png ')).toBe(
      'https://cdn.example.com/a.png',
    );
  });

  it('域名或 key 为空直接失败，避免拼出站内相对路径', () => {
    expect(() => publicObjectUrl('', 'a.png')).toThrow('公开访问域名未配置');
    expect(() => publicObjectUrl('   ', 'a.png')).toThrow('公开访问域名未配置');
    expect(() => publicObjectUrl('https://cdn.example.com', '')).toThrow('对象 key 为空');
  });
});

describe('isSdkInstalled', () => {
  it('已安装的包返回 true，未安装的包返回 false 而不是抛错', () => {
    expect(isSdkInstalled('ali-oss')).toBe(true);
    expect(isSdkInstalled('@huojue/definitely-not-installed')).toBe(false);
  });
});
