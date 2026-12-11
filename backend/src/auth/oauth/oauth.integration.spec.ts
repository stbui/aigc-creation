import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { OAuthController } from './oauth.controller';
import { OAuthService } from './oauth.service';
import { JwtAuthGuard } from '../../common/jwt-auth.guard';
import { ConfigService } from '@nestjs/config';

/**
 * OAuth HTTP 集成测试。
 *
 * 这里不启动完整 AppModule：支付、队列和模型线路不是 OAuth 回归的依赖，
 * 隔离模块仍使用真实 Nest 路由、真实 Controller 和真实 HTTP 响应。
 * provider service stub 保留 OAuthController 的边界行为，provider HTTP 出站
 * 由 oauth-http.spec.ts 与 outbound.spec.ts 覆盖。
 */
describe('OAuth HTTP 集成', () => {
  let app: INestApplication;
  const oauth = {
    authorizeUrl: vi.fn(),
    handleCallback: vi.fn(),
    complete: vi.fn(),
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [OAuthController],
      providers: [
        { provide: OAuthService, useValue: oauth },
        { provide: ConfigService, useValue: {} },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
  });

  it('授权上游异常只返回固定错误标识', async () => {
    oauth.authorizeUrl.mockRejectedValueOnce(new Error('secret upstream response https://internal.local'));

    const response = await request(app.getHttpServer())
      .get('/api/v1/auth/oauth/oidc/authorize')
      .expect(302);

    expect(response.headers.location).toContain('error=oauth_failed');
    expect(response.headers.location).not.toContain('secret');
    expect(response.headers.location).not.toContain('internal.local');
  });

  it('provider 取消时不透传 error_description', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/auth/oauth/oidc/callback')
      .query({ error: 'access_denied', error_description: 'provider secret detail' })
      .expect(302);

    expect(response.headers.location).toContain('error=oauth_failed');
    expect(response.headers.location).not.toContain('provider%20secret%20detail');
  });

  it('成功回调只携带短时 ticket，complete 再换正式会话', async () => {
    oauth.handleCallback.mockResolvedValueOnce({
      ticket: 'short-lived-ticket',
      provider: 'oidc',
      returnTo: '/account',
    });
    oauth.complete.mockResolvedValueOnce({ accessToken: 'session-token' });

    const callback = await request(app.getHttpServer())
      .get('/api/v1/auth/oauth/oidc/callback')
      .query({ code: 'provider-code', state: 'one-time-state' })
      .expect(302);
    expect(callback.headers.location).toContain('ticket=short-lived-ticket');
    expect(callback.headers.location).not.toContain('accessToken');

    const completed = await request(app.getHttpServer())
      .post('/api/v1/auth/oauth/complete')
      .send({ ticket: 'short-lived-ticket' })
      .expect(201);
    // 隔离模块不注册 AppModule 的全局 ResponseInterceptor，断言 Controller 原始返回值。
    expect(completed.body).toEqual({ accessToken: 'session-token' });
    expect(oauth.complete).toHaveBeenCalledWith('short-lived-ticket', expect.any(Object));
  });
});
