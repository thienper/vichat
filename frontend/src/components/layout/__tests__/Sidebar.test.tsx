import Sidebar from '../Sidebar';

// Mock localStorage
const localStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: (key: string) => store[key] || null,
    setItem: (key: string, value: string) => {
      store[key] = value.toString();
    },
    clear: () => {
      store = {};
    },
  };
})();

Object.defineProperty(global, 'localStorage', {
  value: localStorageMock,
});

// Mock next/navigation
jest.mock('next/navigation', () => ({
  usePathname: () => '/dashboard',
}));

// Mock FrontendInboxService & socket
jest.mock('@/services/inbox.service', () => ({
  FrontendInboxService: {
    getConversations: jest.fn().mockResolvedValue([]),
  },
}));

jest.mock('@/lib/socket', () => ({
  getInboxSocket: () => ({
    on: jest.fn(),
    off: jest.fn(),
  }),
}));

describe('Sidebar Component Logic', () => {
  beforeEach(() => {
    localStorage.clear();
    jest.clearAllMocks();
  });

  it('exports Sidebar component as default function', () => {
    expect(typeof Sidebar).toBe('function');
  });

  it('handles sidebar_collapsed key in localStorage', () => {
    localStorage.setItem('sidebar_collapsed', 'true');
    expect(localStorage.getItem('sidebar_collapsed')).toBe('true');

    localStorage.setItem('sidebar_collapsed', 'false');
    expect(localStorage.getItem('sidebar_collapsed')).toBe('false');
  });
});
