import { SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { ExecutionContext } from '@nestjs/common';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RateLimitGuard } from './rate-limit.guard';
import { SettingsService } from './settings.service';
import type { AppFileLogger } from './logger/file-logger';
import type { JwtService } from './jwt.service';

function store(): Map<string, unknown> {
  return (SettingsService as unknown as { runtimeValues: Map<string, unknown> }).runtimeValues;
}

function contextFor(handler: object, req: Record<string, unknown>): ExecutionContext {
  return {
    getHandler: () => handler,
    getClass: () => class TestController {},
    switchToHttp: () => ({
      getRequest: () => req,
      getResponse: () => ({ setHeader: vi.fn() }),
    }),
  } as unknown as ExecutionContext;
}

class TestController {
  handler() {}
}
// Same metadata the @RateLimit decorator writes; avoids relying on experimental decorators in the spec.
SetMetadata('rate_limit', { limit: 1, windowSec: 60, name: 'spec-rl' })(TestController.prototype.handler);

function makeGuard(): RateLimitGuard {
  const logger = { warn: vi.fn(), log: vi.fn(), error: vi.fn(), debug: vi.fn(), verbose: vi.fn() };
  return new RateLimitGuard(
    new Reflector(),
    {} as never,
    logger as unknown as AppFileLogger,
    { verify: vi.fn() } as unknown as JwtService,
  );
}

describe('RateLimitGuard reads the on/off switch per request', () => {
  afterEach(() => {
    store().set('system.rateLimitEnabled', true);
  });

  it('takes effect when the switch is turned off after construction', () => {
    store().delete('system.rateLimitEnabled');
    const guard = makeGuard();
    const ctx = contextFor(TestController.prototype.handler, { ip: '10.0.0.1' });

    expect(guard.canActivate(ctx)).toBe(true);
    expect(() => guard.canActivate(ctx)).toThrow();

    store().set('system.rateLimitEnabled', false);
    expect(guard.canActivate(ctx)).toBe(true);
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('enforces limits by default when the switch is unset', () => {
    store().delete('system.rateLimitEnabled');
    const guard = makeGuard();
    const ctx = contextFor(TestController.prototype.handler, { ip: '10.0.0.2' });
    expect(guard.canActivate(ctx)).toBe(true);
    expect(() => guard.canActivate(ctx)).toThrow();
  });
});
