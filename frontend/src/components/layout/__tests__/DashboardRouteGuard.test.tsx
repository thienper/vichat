import React from 'react';
import { DashboardRouteGuard } from '../DashboardRouteGuard';
import { usePathname } from 'next/navigation';
import { usePackageFeatures } from '@/components/providers/PackageFeaturesProvider';

jest.mock('next/navigation', () => ({
  usePathname: jest.fn(),
}));

jest.mock('@/components/providers/PackageFeaturesProvider', () => ({
  usePackageFeatures: jest.fn(),
}));

jest.mock('@/components/common/FeatureGate', () => ({
  FeatureGate: ({ featureKey }: { featureKey: string }) => (
    <div data-testid="feature-gate">Feature Locked: {featureKey}</div>
  ),
}));

describe('DashboardRouteGuard Component', () => {
  const mockUsePathname = usePathname as jest.Mock;
  const mockUsePackageFeatures = usePackageFeatures as jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(React, 'useMemo').mockImplementation((fn: () => unknown) => fn());
    jest.spyOn(React, 'useCallback').mockImplementation(((fn: unknown) => fn) as never);
    jest.spyOn(React, 'useRef').mockImplementation(((init: unknown) => ({ current: init })) as never);
    jest.spyOn(React, 'useState').mockImplementation(((init: unknown) => [typeof init === 'function' ? (init as () => unknown)() : init, jest.fn()]) as never);
    jest.spyOn(React, 'useEffect').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('exports DashboardRouteGuard as a function', () => {
    expect(typeof DashboardRouteGuard).toBe('function');
  });

  it('returns children element on unprotected routes', () => {
    mockUsePathname.mockReturnValue('/dashboard/inbox');
    mockUsePackageFeatures.mockReturnValue({
      data: null,
      loading: false,
      isEnabled: () => false,
    });

    const child = <div key="child">Inbox Content</div>;
    const result = DashboardRouteGuard({ children: child }) as React.ReactElement<{ children: React.ReactNode }>;
    expect(result).toBeTruthy();
    expect(result.props.children).toBe(child);
  });

  it('returns loader while verifying permissions on protected routes', () => {
    mockUsePathname.mockReturnValue('/dashboard/settings/ai');
    mockUsePackageFeatures.mockReturnValue({
      data: null,
      loading: true,
      isEnabled: () => false,
    });

    const child = <div key="child">AI Settings Page</div>;
    const result = DashboardRouteGuard({ children: child }) as React.ReactElement<{ children: React.ReactNode }>;
    expect(result).toBeTruthy();
    expect(result.props.children).not.toBe(child);
  });

  it('blocks access and returns FeatureGate when feature is locked', () => {
    mockUsePathname.mockReturnValue('/dashboard/settings/ai');
    mockUsePackageFeatures.mockReturnValue({
      data: {
        registry: {
          features: [{ key: 'ai', menuPath: '/dashboard/settings/ai', core: false }],
        },
      },
      loading: false,
      isEnabled: (key: string) => key !== 'ai',
    });

    const child = <div key="child">AI Settings Page</div>;
    const result = DashboardRouteGuard({ children: child }) as React.ReactElement<{ children: React.ReactNode }>;
    expect(result).toBeTruthy();
    expect(result.props.children).not.toBe(child);
  });

  it('allows access and returns children when feature is enabled', () => {
    mockUsePathname.mockReturnValue('/dashboard/settings/ai');
    mockUsePackageFeatures.mockReturnValue({
      data: {
        registry: {
          features: [{ key: 'ai', menuPath: '/dashboard/settings/ai', core: false }],
        },
      },
      loading: false,
      isEnabled: (key: string) => key === 'ai',
    });

    const child = <div key="child">AI Settings Page</div>;
    const result = DashboardRouteGuard({ children: child }) as React.ReactElement<{ children: React.ReactNode }>;
    expect(result.props.children).toBe(child);
  });
});
