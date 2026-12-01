import { describe, expect, it } from 'vitest';
import { normalizeS3Host, resolveS3Endpoint } from './s3-vendors';

/**
 * S3 厂商预设 / 地址解析单测。
 *
 * 这里钉住的是**配置即所得**：填 Region 就要得到正确主机名，手填地址要在
 * 常见粘贴习惯（带协议、带斜杠）下都能归一成纯主机名。地址错一个字符，
 * 公有云不会报 DNS 错，而是报 404 —— 所以解析必须在保存时拦截。
 */

describe('resolveS3Endpoint', () => {
  it('按厂商 + Region 推导服务主机名', () => {
    expect(resolveS3Endpoint({ vendor: 'tencent', region: 'ap-guangzhou' })).toEqual({
      host: 'cos.ap-guangzhou.myqcloud.com',
      region: 'ap-guangzhou',
      vendor: 'tencent',
      derived: true,
    });
    expect(resolveS3Endpoint({ vendor: 'qiniu', region: 'cn-east-1' }).host).toBe(
      's3-cn-east-1.qiniucs.com',
    );
    expect(resolveS3Endpoint({ vendor: 'huawei', region: 'cn-north-4' }).host).toBe(
      'obs.cn-north-4.myhuaweicloud.com',
    );
    expect(resolveS3Endpoint({ vendor: 'volcengine', region: 'cn-beijing' }).host).toBe(
      'tos-s3-cn-beijing.volces.com',
    );
  });

  it('阿里云兼容 Region 两种写法（带 / 不带 oss- 前缀）', () => {
    expect(resolveS3Endpoint({ vendor: 'aliyun', region: 'cn-hangzhou' }).host).toBe(
      'oss-cn-hangzhou.aliyuncs.com',
    );
    expect(resolveS3Endpoint({ vendor: 'aliyun', region: 'oss-cn-hangzhou' }).host).toBe(
      'oss-cn-hangzhou.aliyuncs.com',
    );
  });

  it('手工 endpoint 优先，且带协议粘贴也能归一', () => {
    const res = resolveS3Endpoint({
      vendor: 'tencent',
      region: 'ap-guangzhou',
      endpoint: 'https://cos.internal.example.com/',
    });
    expect(res.host).toBe('cos.internal.example.com');
    expect(res.derived).toBe(false);
  });

  it('R2 等无法推导的厂商给出明确指引而不是静默失败', () => {
    const res = resolveS3Endpoint({ vendor: 'cloudflare', region: 'auto' });
    expect(res.error).toContain('自定义服务地址');
  });

  it('未知厂商与非法 Region 分别报错', () => {
    expect(resolveS3Endpoint({ vendor: 'nope', region: 'x' }).error).toContain('未知的对象存储厂商');
    expect(
      resolveS3Endpoint({ vendor: 'tencent', region: 'ap guangzhou!' }).error,
    ).toContain('Region');
  });
});

describe('normalizeS3Host', () => {
  it('接受带协议与不带协议两种粘贴习惯', () => {
    expect(normalizeS3Host('cos.ap-guangzhou.myqcloud.com').host).toBe(
      'cos.ap-guangzhou.myqcloud.com',
    );
    expect(normalizeS3Host('https://cos.ap-guangzhou.myqcloud.com/').host).toBe(
      'cos.ap-guangzhou.myqcloud.com',
    );
  });

  it('拒绝端口、路径、认证信息等不可用的形态', () => {
    for (const bad of [
      'https://cos.example.com:9000',
      'https://cos.example.com/bucket',
      'user:pass@cos.example.com',
      'cos.example.com:443',
      'cos example.com',
      'http://192.168.1.1:9000',
    ]) {
      expect(normalizeS3Host(bad).error, bad).toBeTruthy();
    }
  });
});
