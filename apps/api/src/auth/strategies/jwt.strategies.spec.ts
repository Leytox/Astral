import { ConfigService } from '@nestjs/config';

import type { PrismaService } from '../../database/prisma.service';
import { AccessTokenStrategy } from './jwt-access.strategy';
import { OptionalTokenStrategy } from './jwt-optional.strategy';
import { RefreshTokenStrategy } from './jwt-refresh.strategy';

const mockConfig = {
  get: jest.fn((key: string) =>
    key.includes('SECRET') ? 'secret' : undefined,
  ),
} as unknown as ConfigService;

describe('JWT strategies', () => {
  const mockDb = { user: { findUnique: jest.fn() } };

  beforeEach(() => {
    jest.clearAllMocks();
    mockDb.user.findUnique.mockResolvedValue({ id: 'user-1', deletedAt: null });
  });

  it('AccessTokenStrategy returns the payload for an active user', async () => {
    const strategy = new AccessTokenStrategy(
      mockConfig,
      mockDb as unknown as PrismaService,
    );
    const payload = {
      sub: 'user-1',
      username: 'johndoe',
      role: 'USER' as const,
    };

    await expect(strategy.validate(payload)).resolves.toEqual(payload);
    expect(mockDb.user.findUnique).toHaveBeenCalledWith({
      where: { id: 'user-1' },
    });
  });

  it.each([
    ['missing', null],
    ['deleted', { id: 'user-1', deletedAt: new Date('2026-11-25T00:00:00Z') }],
  ])('AccessTokenStrategy rejects a %s user', async (_state, user) => {
    mockDb.user.findUnique.mockResolvedValue(user);
    const strategy = new AccessTokenStrategy(
      mockConfig,
      mockDb as unknown as PrismaService,
    );

    await expect(
      strategy.validate({
        sub: 'user-1',
        username: 'johndoe',
        role: 'USER',
      }),
    ).rejects.toThrow();
  });

  it('RefreshTokenStrategy returns the payload from validate', () => {
    const strategy = new RefreshTokenStrategy(mockConfig);
    const payload = {
      sub: 'user-1',
      username: 'johndoe',
      role: 'USER' as const,
      jti: 'jti-1',
    };

    expect(strategy.validate(payload)).toEqual(payload);
  });

  it('RefreshTokenStrategy extracts the refresh token from the request cookie', () => {
    const strategy = new RefreshTokenStrategy(mockConfig) as any;
    const extractor = strategy._jwtFromRequest as (req: any) => string;

    expect(extractor({ cookies: { refresh_token: 'cookie-token' } })).toBe(
      'cookie-token',
    );
    expect(extractor({ cookies: {} })).toBeUndefined();
    expect(extractor({})).toBeUndefined();
  });

  it('OptionalTokenStrategy returns the payload from validate', () => {
    const strategy = new OptionalTokenStrategy(mockConfig);
    const payload = {
      sub: 'user-1',
      username: 'johndoe',
      role: 'USER' as const,
    };

    expect(strategy.validate(payload)).toEqual(payload);
  });
});
