import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PackageFeatureGuard } from '../guards/package-feature.guard';
import { PackageFeaturesService } from '../package-features.service';
import {
  REQUIRE_FEATURE_METADATA_KEY,
  REQUIRE_QUOTA_METADATA_KEY,
} from '../decorators/require-feature.decorator';

describe('PackageFeatureGuard', () => {
  let guard: PackageFeatureGuard;
  let reflector: Reflector;
  let packageFeaturesService: jest.Mocked<PackageFeaturesService>;

  beforeEach(() => {
    reflector = new Reflector();
    packageFeaturesService = {
      assertFeature: jest.fn(),
      assertQuota: jest.fn(),
    } as unknown as jest.Mocked<PackageFeaturesService>;

    guard = new PackageFeatureGuard(reflector, packageFeaturesService);
  });

  const createMockExecutionContext = (user?: any, headers: Record<string, string> = {}): ExecutionContext => {
    const request = {
      user,
      headers,
      method: 'POST',
      url: '/api/v1/broadcast/campaigns',
    };

    return {
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: () => ({
        getRequest: () => request,
        getResponse: jest.fn(),
        getNext: jest.fn(),
      }),
    } as unknown as ExecutionContext;
  };

  it('should allow access if no feature or quota metadata is attached', async () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(undefined);
    const context = createMockExecutionContext({ tenantId: 'tenant-123' });

    const result = await guard.canActivate(context);
    expect(result).toBe(true);
    expect(packageFeaturesService.assertFeature).not.toHaveBeenCalled();
    expect(packageFeaturesService.assertQuota).not.toHaveBeenCalled();
  });

  it('should throw ForbiddenException if tenantId is missing from request', async () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockImplementation((key) => {
      if (key === REQUIRE_FEATURE_METADATA_KEY) return ['broadcast'];
      return undefined;
    });

    const context = createMockExecutionContext(); // No user or tenantId

    await expect(guard.canActivate(context)).rejects.toThrow(ForbiddenException);
  });

  it('should call assertFeature and allow request when feature is active', async () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockImplementation((key) => {
      if (key === REQUIRE_FEATURE_METADATA_KEY) return ['broadcast'];
      return undefined;
    });

    packageFeaturesService.assertFeature.mockResolvedValue(undefined);

    const context = createMockExecutionContext({ tenantId: 'tenant-123' });
    const result = await guard.canActivate(context);

    expect(result).toBe(true);
    expect(packageFeaturesService.assertFeature).toHaveBeenCalledWith('tenant-123', 'broadcast');
  });

  it('should throw ForbiddenException when assertFeature rejects', async () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockImplementation((key) => {
      if (key === REQUIRE_FEATURE_METADATA_KEY) return ['broadcast'];
      return undefined;
    });

    packageFeaturesService.assertFeature.mockRejectedValue(
      new ForbiddenException({ code: 'PACKAGE_FEATURE_LOCKED' }),
    );

    const context = createMockExecutionContext({ tenantId: 'tenant-123' });

    await expect(guard.canActivate(context)).rejects.toThrow(ForbiddenException);
  });

  it('should call assertQuota when quota metadata is attached', async () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockImplementation((key) => {
      if (key === REQUIRE_QUOTA_METADATA_KEY) return { key: 'maxZaloAccounts', additionalCount: 1 };
      return undefined;
    });

    packageFeaturesService.assertQuota.mockResolvedValue({
      current: 1,
      max: 5,
      unlimited: false,
      remaining: 4,
      percent: 20,
    });

    const context = createMockExecutionContext({ tenantId: 'tenant-123' });
    const result = await guard.canActivate(context);

    expect(result).toBe(true);
    expect(packageFeaturesService.assertQuota).toHaveBeenCalledWith('tenant-123', 'maxZaloAccounts', 1);
  });
});
