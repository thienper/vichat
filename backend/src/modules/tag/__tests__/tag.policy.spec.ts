import { TagPolicy, TagAction } from '../tag.policy';

describe('TagPolicy', () => {
  let policy: TagPolicy;

  beforeEach(() => {
    policy = new TagPolicy();
  });

  const actorOf = (role: 'admin' | 'orgadmin' | 'manager' | 'staff'): {
    id: string;
    tenantId: string;
    role: 'admin' | 'orgadmin' | 'manager' | 'staff';
  } => ({ id: 'user-1', tenantId: 'tenant-1', role });

  /**
   * Helper — assert policy result.
   * Dùng tuple [actor, action, ctx, expected] để describe() rõ ràng hơn.
   */
  const cases: Array<{
    role: 'admin' | 'orgadmin' | 'manager' | 'staff';
    action: TagAction;
    ctx?: { isSystem?: boolean };
    expected: boolean;
    note: string;
  }> = [
    // ── view ──
    { role: 'admin', action: 'view', expected: true, note: 'SuperAdmin always view' },
    { role: 'orgadmin', action: 'view', expected: true, note: 'OrgAdmin view' },
    { role: 'manager', action: 'view', expected: true, note: 'Manager view' },
    { role: 'staff', action: 'view', expected: true, note: 'Staff view (every auth user)' },

    // ── create ──
    { role: 'admin', action: 'create', expected: true, note: 'SuperAdmin create' },
    { role: 'orgadmin', action: 'create', expected: true, note: 'OrgAdmin create' },
    { role: 'manager', action: 'create', expected: true, note: 'Manager create' },
    { role: 'staff', action: 'create', expected: false, note: 'Staff cannot create' },

    // ── edit (non-system) ──
    { role: 'orgadmin', action: 'edit', ctx: { isSystem: false }, expected: true, note: 'OrgAdmin edit non-system' },
    { role: 'manager', action: 'edit', ctx: { isSystem: false }, expected: true, note: 'Manager edit non-system' },
    { role: 'staff', action: 'edit', ctx: { isSystem: false }, expected: false, note: 'Staff cannot edit' },

    // ── edit (system) ──
    { role: 'admin', action: 'edit', ctx: { isSystem: true }, expected: true, note: 'SuperAdmin bypass system' },
    { role: 'orgadmin', action: 'edit', ctx: { isSystem: true }, expected: false, note: 'OrgAdmin cannot edit system' },
    { role: 'manager', action: 'edit', ctx: { isSystem: true }, expected: false, note: 'Manager cannot edit system' },
    { role: 'staff', action: 'edit', ctx: { isSystem: true }, expected: false, note: 'Staff cannot edit system' },

    // ── archive ──
    { role: 'orgadmin', action: 'archive', expected: true, note: 'OrgAdmin archive' },
    { role: 'manager', action: 'archive', expected: true, note: 'Manager archive' },
    { role: 'staff', action: 'archive', expected: false, note: 'Staff cannot archive' },

    // ── delete (non-system) ──
    { role: 'orgadmin', action: 'delete', ctx: { isSystem: false }, expected: true, note: 'OrgAdmin delete non-system' },
    { role: 'manager', action: 'delete', ctx: { isSystem: false }, expected: true, note: 'Manager delete non-system' },
    { role: 'staff', action: 'delete', ctx: { isSystem: false }, expected: false, note: 'Staff cannot delete' },

    // ── delete (system) ──
    { role: 'admin', action: 'delete', ctx: { isSystem: true }, expected: true, note: 'SuperAdmin delete system' },
    { role: 'orgadmin', action: 'delete', ctx: { isSystem: true }, expected: false, note: 'OrgAdmin cannot delete system' },
    { role: 'manager', action: 'delete', ctx: { isSystem: true }, expected: false, note: 'Manager cannot delete system' },

    // ── apply ──
    { role: 'orgadmin', action: 'apply', expected: true, note: 'OrgAdmin apply' },
    { role: 'manager', action: 'apply', expected: true, note: 'Manager apply' },
    { role: 'staff', action: 'apply', expected: true, note: 'Staff apply (channel scope checked elsewhere)' },
  ];

  describe('can()', () => {
    it.each(cases)(
      '$role → $action (isSystem=$ctx.isSystem) = $expected — $note',
      ({ role, action, ctx, expected }) => {
        expect(policy.can(actorOf(role), action, ctx)).toBe(expected);
      },
    );

    it('returns false when actor is undefined', () => {
      expect(policy.can(undefined, 'view')).toBe(false);
      expect(policy.can(undefined, 'apply')).toBe(false);
    });

    it('returns false for unknown action', () => {
      // Cast sang action không tồn tại để verify default branch.
      // Dùng non-admin role vì Admin bypass sớm ở đầu hàm.
      expect(policy.can(actorOf('orgadmin'), 'invalid' as TagAction)).toBe(false);
    });
  });
});
