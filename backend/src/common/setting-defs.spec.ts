import { describe, expect, it } from 'vitest';

import { findSettingDef, validateSettingValue } from './setting-defs';

function defOf(key: string) {
  const def = findSettingDef(key);
  if (!def) throw new Error(`missing setting definition: ${key}`);
  return def;
}

describe('上传限制设置定义', () => {
  it.each(['upload.maxSizeMb'])('%s 拒绝小数', (key) => {
    const def = defOf(key);
    expect(() => validateSettingValue(def, 12.5)).toThrow('必须是整数');
  });

  it('上传大小仍按范围校验', () => {
    expect(() => validateSettingValue(defOf('upload.maxSizeMb'), 101)).toThrow(
      '不得大于 100',
    );
  });
});

describe('站点公网地址设置安全校验', () => {
  it('只接受 HTTPS origin', () => {
    const def = defOf('system.webBase');
    expect(validateSettingValue(def, 'https://431103.com/')).toBe('https://431103.com/');
    expect(() => validateSettingValue(def, 'http://attacker.example')).toThrow('必须使用 HTTPS');
    expect(() => validateSettingValue(def, 'https://431103.com/reset')).toThrow('只能填写站点 origin');
    expect(() => validateSettingValue(def, 'https://user:pass@431103.com')).toThrow('格式不安全');
  });

  it('仅允许本地开发使用 HTTP', () => {
    const def = defOf('system.webBase');
    expect(validateSettingValue(def, 'http://localhost:5100')).toBe('http://localhost:5100');
    expect(validateSettingValue(def, 'http://127.0.0.1:5100')).toBe('http://127.0.0.1:5100');
    expect(() => validateSettingValue(def, 'http://192.168.1.10:5100')).toThrow('必须使用 HTTPS');
  });
});
