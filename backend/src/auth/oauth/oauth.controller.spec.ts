import { describe, expect, it, vi } from 'vitest';
import { OAuthController } from './oauth.controller';

describe('OAuthController 安全错误回跳', () => {
  it('不把上游错误正文带入前端 URL', async () => {
    const controller = new OAuthController(
      { authorizeUrl: vi.fn().mockRejectedValue(new Error('secret upstream response https://internal.local')) } as never,
      {} as never,
    );
    const redirect = vi.fn();
    await controller.authorize('oidc', {} as never, { redirect } as never);
    const location = redirect.mock.calls[0][1] as string;
    expect(location).toContain('error=oauth_failed');
    expect(location).not.toContain('secret');
    expect(location).not.toContain('internal.local');
  });

  it('不透传 provider error_description', async () => {
    const controller = new OAuthController({} as never, {} as never);
    const redirect = vi.fn();
    await controller.callback('oidc', '', '', 'access_denied', 'provider secret detail', { redirect } as never);
    const location = redirect.mock.calls[0][1] as string;
    expect(location).toContain('error=oauth_failed');
    expect(location).not.toContain('provider%20secret%20detail');
  });
});
