'use client';

import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { X, Info, Loader2 } from 'lucide-react';
import {
  AdminBillingService,
  AdminPackage,
  CreatePackageInput,
  PackageBadge,
  PackageRegistry,
  RegistryFeature,
  RegistryQuota,
} from '@/services/admin-billing.service';

/** Cached theo session để khỏi gọi registry nhiều lần — gói & flag hiếm khi đổi. */
let cachedPackageRegistry: PackageRegistry | null = null;
let registryPromise: Promise<PackageRegistry> | null = null;

async function loadRegistry(): Promise<PackageRegistry> {
  if (cachedPackageRegistry) return cachedPackageRegistry;
  if (!registryPromise) {
    registryPromise = AdminBillingService.getPackageRegistry().then((r) => {
      cachedPackageRegistry = r;
      return r;
    });
  }
  return registryPromise;
}

interface PackageFormModalProps {
  /** null = create mode */
  editing: AdminPackage | null;
  onClose: () => void;
  onSaved: () => void;
}

const DEFAULT_FORM: CreatePackageInput = {
  name: '',
  slug: '',
  description: '',
  sortOrder: 0,
  isActive: true,
  badge: 'none',
  priceMonthly: 0,
  discount6mPercent: 0,
  discount12mPercent: 0,
  maxZaloAccounts: 1,
  maxFacebookAccounts: 0,
  maxTelegramAccounts: 0,
  maxTiktokAccounts: 0,
  aiMonthlyQuota: 0,
  maxStaff: 1,
  trialDurationDays: 0,
  featureFlags: {},
};

const BADGE_OPTIONS: { value: PackageBadge; label: string }[] = [
  { value: 'none', label: 'Không có' },
  { value: 'recommended', label: 'Khuyên dùng' },
  { value: 'saver', label: 'Tiết kiệm' },
  { value: 'bestseller', label: 'Bán chạy nhất' },
];

export function PackageFormModal({ editing, onClose, onSaved }: PackageFormModalProps) {
  const [form, setForm] = useState<CreatePackageInput>(DEFAULT_FORM);
  const [tab, setTab] = useState<'general' | 'pricing' | 'quotas' | 'trial'>('general');
  const [saving, setSaving] = useState(false);
  const [registry, setRegistry] = useState<PackageRegistry | null>(cachedPackageRegistry);
  const [registryLoading, setRegistryLoading] = useState(!cachedPackageRegistry);

  useEffect(() => {
    let cancelled = false;
    if (!registry) {
      loadRegistry()
        .then((r) => {
          if (!cancelled) setRegistry(r);
        })
        .catch((err: unknown) => {
          if (!cancelled) {
            toast.error(
              err instanceof Error
                ? `Không tải được registry: ${err.message}`
                : 'Không tải được registry',
            );
          }
        })
        .finally(() => {
          if (!cancelled) setRegistryLoading(false);
        });
    }
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (editing) {
      setForm({
        name: editing.name,
        slug: editing.slug ?? '',
        description: editing.description ?? '',
        sortOrder: editing.sortOrder,
        isActive: editing.isActive,
        badge: editing.badge,
        priceMonthly: editing.priceMonthly,
        discount6mPercent: editing.discount6mPercent,
        discount12mPercent: editing.discount12mPercent,
        maxZaloAccounts: editing.maxZaloAccounts,
        maxFacebookAccounts: editing.maxFacebookAccounts,
        maxTelegramAccounts: editing.maxTelegramAccounts,
        maxTiktokAccounts: editing.maxTiktokAccounts,
        aiMonthlyQuota: editing.aiMonthlyQuota,
        maxStaff: editing.maxStaff,
        trialDurationDays: editing.trialDurationDays ?? (editing.slug === 'pro' ? 14 : 0),
        featureFlags: editing.featureFlags ?? {},
      });
    } else {
      setForm(DEFAULT_FORM);
    }
    setTab('general');
  }, [editing]);

  const update = <K extends keyof CreatePackageInput>(key: K, value: CreatePackageInput[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
  };

  const setFeatureFlag = (key: string, value: unknown) => {
    setForm((f) => ({
      ...f,
      featureFlags: { ...(f.featureFlags ?? {}), [key]: value },
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.slug.trim()) {
      toast.error('Vui lòng nhập tên gói và slug');
      return;
    }
    if (!/^[a-z0-9-]+$/.test(form.slug)) {
      toast.error('Slug chỉ chứa chữ thường, số và dấu gạch ngang');
      return;
    }
    setSaving(true);
    try {
      const toInt = (val: unknown, fallback: number) => {
        const n = parseInt(String(val), 10);
        return Number.isNaN(n) ? fallback : n;
      };

      const cleanedFeatureFlags = { ...(form.featureFlags ?? {}) };
      delete (cleanedFeatureFlags as Record<string, unknown>).aiMessagesLimit;

      const sanitizedForm: CreatePackageInput = {
        ...form,
        maxStaff: toInt(form.maxStaff, 1),
        maxZaloAccounts: toInt(form.maxZaloAccounts, 1),
        maxFacebookAccounts: toInt(form.maxFacebookAccounts, 0),
        maxTelegramAccounts: toInt(form.maxTelegramAccounts, 0),
        maxTiktokAccounts: toInt(form.maxTiktokAccounts, 0),
        aiMonthlyQuota: toInt(form.aiMonthlyQuota, 0),
        priceMonthly: toInt(form.priceMonthly, 0),
        discount6mPercent: toInt(form.discount6mPercent, 0),
        discount12mPercent: toInt(form.discount12mPercent, 0),
        sortOrder: toInt(form.sortOrder, 0),
        trialDurationDays: toInt(
          form.trialDurationDays,
          form.slug === 'pro' || editing?.slug === 'pro' ? 14 : 0,
        ),
        featureFlags: cleanedFeatureFlags,
      };

      if (editing) {
        await AdminBillingService.updatePackage(editing.id, sanitizedForm);
        toast.success(`Đã cập nhật gói "${form.name}"`);
      } else {
        await AdminBillingService.createPackage(sanitizedForm);
        toast.success(`Đã tạo gói "${form.name}"`);
      }
      onSaved();
      onClose();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : 'Lưu gói thất bại');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-3xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
      >
        <header className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <h3 className="text-base font-black text-slate-900 dark:text-white">
            {editing ? `Chỉnh sửa gói: ${editing.name}` : 'Tạo gói cước mới'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        {/* Tabs */}
        <div className="flex border-b border-slate-100 dark:border-slate-800 px-6">
          {(
            [
              'general',
              'pricing',
              'quotas',
              ...(form.slug === 'pro' || editing?.slug === 'pro' ? ['trial'] : []),
            ] as const
          ).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t as typeof tab)}
              className={`px-3 py-2.5 text-xs font-bold border-b-2 transition-colors ${
                tab === t
                  ? 'border-violet-600 text-violet-600 dark:border-violet-400 dark:text-violet-400'
                  : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
              }`}
            >
              {t === 'general' && 'Thông tin chung'}
              {t === 'pricing' && 'Bảng giá'}
              {t === 'quotas' && 'Giới hạn & Tính năng'}
              {t === 'trial' && 'Dùng thử miễn phí'}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {tab === 'general' && (
            <>
              <Field label="Tên gói">
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => update('name', e.target.value)}
                  className={inputCls}
                  placeholder="VD: Gói Khởi Nghiệp (Starter)"
                  required
                />
              </Field>
              <Field label="Slug (mã định danh)">
                <input
                  type="text"
                  value={form.slug}
                  onChange={(e) => update('slug', e.target.value.toLowerCase())}
                  className={`${inputCls} font-mono`}
                  placeholder="starter"
                  required
                />
              </Field>
              <Field label="Mô tả ngắn">
                <textarea
                  value={form.description ?? ''}
                  onChange={(e) => update('description', e.target.value)}
                  className={`${inputCls} min-h-[64px]`}
                  placeholder="Hiển thị trên thẻ gói và landing"
                />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Thứ tự hiển thị">
                  <input
                    type="number"
                    value={form.sortOrder ?? 0}
                    onChange={(e) => update('sortOrder', parseInt(e.target.value, 10) || 0)}
                    className={inputCls}
                  />
                </Field>
                <Field label="Huy hiệu">
                  <select
                    value={form.badge ?? 'none'}
                    onChange={(e) => update('badge', e.target.value as PackageBadge)}
                    className={inputCls}
                  >
                    {BADGE_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isActive ?? true}
                  onChange={(e) => update('isActive', e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-violet-600 focus:ring-violet-500"
                />
                <span className="text-xs text-slate-700 dark:text-slate-300">
                  Đang kích hoạt (hiển thị trên landing &amp; checkout)
                </span>
              </label>
            </>
          )}

          {tab === 'pricing' && (
            <>
              <Field label="Giá theo tháng (VND)">
                <input
                  type="number"
                  min={0}
                  value={form.priceMonthly}
                  onChange={(e) => update('priceMonthly', parseInt(e.target.value, 10) || 0)}
                  className={inputCls}
                  required
                />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="% giảm khi mua 6 tháng">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={form.discount6mPercent ?? 0}
                    onChange={(e) =>
                      update('discount6mPercent', parseInt(e.target.value, 10) || 0)
                    }
                    className={inputCls}
                  />
                </Field>
                <Field label="% giảm khi mua 12 tháng">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={form.discount12mPercent ?? 0}
                    onChange={(e) =>
                      update('discount12mPercent', parseInt(e.target.value, 10) || 0)
                    }
                    className={inputCls}
                  />
                </Field>
              </div>
              <p className="text-[11px] text-slate-400">
                Đặt 0 = không có giảm giá. Discount áp dụng khi tenant mua nhiều tháng.
              </p>
            </>
          )}

          {tab === 'quotas' && (
            <QuotasSection
              registry={registry}
              loading={registryLoading}
              form={form}
              update={update}
              setFeatureFlag={setFeatureFlag}
            />
          )}

          {tab === 'trial' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-violet-50 dark:bg-violet-950/30 border border-violet-200 dark:border-violet-900/50 space-y-2">
                <div className="flex items-center gap-2 text-violet-700 dark:text-violet-300 font-bold text-sm">
                  <Info className="w-4 h-4" />
                  <span>Cấu hình dùng thử cho Gói PRO</span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  Khi người dùng đăng ký tài khoản mới, hệ thống sẽ tự động cấp quyền dùng thử gói PRO theo số ngày được cấu hình tại đây.
                  Sau khi hết hạn dùng thử, tài khoản sẽ tự động chuyển về <strong>Gói Miễn Phí (Free)</strong>.
                </p>
              </div>

              <Field label="Số ngày dùng thử miễn phí">
                <input
                  type="number"
                  min={0}
                  max={365}
                  value={form.trialDurationDays ?? 0}
                  onChange={(e) => update('trialDurationDays', parseInt(e.target.value, 10) || 0)}
                  className={inputCls}
                  placeholder="VD: 14"
                />
              </Field>

              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500">Gợi ý nhanh:</span>
                {[0, 7, 14, 30].map((days) => (
                  <button
                    key={days}
                    type="button"
                    onClick={() => update('trialDurationDays', days)}
                    className={`px-2.5 py-1 text-xs rounded-lg font-medium border transition-colors ${
                      form.trialDurationDays === days
                        ? 'bg-violet-600 text-white border-violet-600'
                        : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-violet-400'
                    }`}
                  >
                    {days === 0 ? 'Tắt dùng thử (0 ngày)' : `${days} ngày`}
                  </button>
                ))}
              </div>

              <p className="text-[11px] text-slate-400">
                * Đặt = 0 nếu không muốn cho phép tài khoản mới dùng thử gói PRO (tài khoản mới sẽ bắt đầu ngay ở Gói Miễn Phí).
              </p>
            </div>
          )}
        </div>

        <footer className="flex items-center justify-end gap-2 px-6 py-4 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-60 text-white text-xs font-bold"
          >
            {saving ? 'Đang lưu…' : editing ? 'Cập nhật' : 'Tạo gói'}
          </button>
        </footer>
      </form>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════
//  QuotasSection — render động từ registry. Khi dev thêm entry mới vào
//  `feature-registry.ts` phía backend, FE tự động render field tương ứng.
// ════════════════════════════════════════════════════════════════════════════

interface QuotasSectionProps {
  registry: PackageRegistry | null;
  loading: boolean;
  form: CreatePackageInput;
  update: <K extends keyof CreatePackageInput>(key: K, value: CreatePackageInput[K]) => void;
  setFeatureFlag: (key: string, value: unknown) => void;
}

function QuotasSection({ registry, loading, form, update, setFeatureFlag }: QuotasSectionProps) {
  if (loading) {
    return (
      <div className="flex items-center justify-center py-10 text-xs text-slate-400">
        <Loader2 className="w-5 h-5 animate-spin mr-2 text-violet-600" />
        Đang tải registry tính năng…
      </div>
    );
  }

  if (!registry) {
    return (
      <div className="rounded-2xl border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/40 p-4 text-xs text-amber-700 dark:text-amber-300 flex items-start gap-2">
        <Info className="w-4 h-4 mt-0.5 flex-shrink-0" />
        <div>
          Không tải được registry tính năng. Form sẽ dùng danh sách quota mặc định (cứng) —
          vẫn lưu được nhưng sẽ không thấy field mới nếu backend vừa cập nhật.
        </div>
      </div>
    );
  }

  // Group quotas theo group → render block cho mỗi group
  const quotasByGroup = useMemo(() => {
    const map = new Map<string, RegistryQuota[]>();
    for (const q of registry.quotas) {
      const arr = map.get(q.group) ?? [];
      arr.push(q);
      map.set(q.group, arr);
    }
    return map;
  }, [registry]);

  // Group features theo group
  const featuresByGroup = useMemo(() => {
    const map = new Map<string, RegistryFeature[]>();
    for (const f of registry.features) {
      const arr = map.get(f.group) ?? [];
      arr.push(f);
      map.set(f.group, arr);
    }
    return map;
  }, [registry]);

  // Tìm feature key nào trong form.featureFlags mà không còn trong registry
  // (vd. feature cũ đã bị xoá khỏi code) — hiển thị readonly để admin biết
  const unknownKeys = useMemo(() => {
    const knownKeys = new Set(registry.features.map((f) => f.key));
    return Object.keys(form.featureFlags ?? {}).filter((k) => !knownKeys.has(k));
  }, [registry, form.featureFlags]);

  return (
    <div className="space-y-6">
      {/* ── Quotas (giới hạn số) ──────────────────────────────── */}
      {registry.quotaGroups.map((group) => {
        const items = quotasByGroup.get(group.key) ?? [];
        if (items.length === 0) return null;
        return (
          <section key={group.key} className="space-y-2">
            <header className="flex items-baseline gap-2">
              <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                {group.label}
              </h4>
              <span className="text-[10px] text-slate-400">{items.length} mục</span>
            </header>
            <div className="grid grid-cols-2 gap-3">
              {items.map((q) => {
                const current = (form as unknown as Record<string, unknown>)[q.key];
                const minVal = q.unlimitedValue === -1 ? -1 : (q.min ?? 0);
                const isUnlimited = current === -1;
                return (
                  <div key={q.key} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider truncate">
                        {q.label}
                      </span>
                      {q.unlimitedValue === -1 && !q.readOnly && (
                        <button
                          type="button"
                          onClick={() =>
                            update(
                              q.key as keyof CreatePackageInput,
                              (isUnlimited ? q.defaultValue : -1) as never,
                            )
                          }
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded transition-colors whitespace-nowrap shrink-0 ${
                            isUnlimited
                              ? 'bg-violet-600 text-white dark:bg-violet-500'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-violet-50 dark:hover:bg-violet-950/40 hover:text-violet-600'
                          }`}
                        >
                          {isUnlimited ? '✓ Vô hạn (-1)' : 'Đặt -1'}
                        </button>
                      )}
                    </div>
                    <input
                      type="number"
                      min={minVal}
                      step="1"
                      value={typeof current === 'number' || typeof current === 'string' ? current : q.defaultValue}
                      onChange={(e) => {
                        const raw = e.target.value;
                        if (raw === '' || raw === '-') {
                          update(q.key as keyof CreatePackageInput, (raw === '' ? 0 : -1) as never);
                          return;
                        }
                        const n = parseInt(raw, 10);
                        update(q.key as keyof CreatePackageInput, (Number.isNaN(n) ? q.defaultValue : n) as never);
                      }}
                      disabled={q.readOnly}
                      className={`${inputCls} ${q.readOnly ? 'opacity-60 cursor-not-allowed' : ''} ${
                        isUnlimited ? 'border-violet-500 ring-1 ring-violet-500/30' : ''
                      }`}
                      title={q.description}
                    />
                    {q.hint && (
                      <span className="text-[10px] text-slate-400 block">{q.hint}</span>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}

      {/* ── Features (bật/tắt + level) ────────────────────────── */}
      <section className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
        <header>
          <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Bật / Tắt tính năng
          </h4>
          <p className="text-[11px] text-slate-400 mt-1">
            Mỗi tính năng được khai báo trong registry backend — thêm tính năng mới chỉ cần
            cập nhật <code className="font-mono text-violet-600">feature-registry.ts</code>.
          </p>
        </header>

        {registry.featureGroups.map((group) => {
          const items = featuresByGroup.get(group.key) ?? [];
          if (items.length === 0) return null;
          return (
            <div key={group.key} className="space-y-1.5">
              <p className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                {group.label}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {items.map((f) => (
                  <FeatureFlagControl
                    key={f.key}
                    def={f}
                    value={(form.featureFlags ?? {})[f.key]}
                    onChange={(v) => setFeatureFlag(f.key, v)}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </section>

      {/* ── Unknown keys (legacy data) ──────────────────────── */}
      {unknownKeys.length > 0 && (
        <section className="rounded-2xl border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/40 p-3 text-xs text-amber-700 dark:text-amber-300 space-y-1">
          <p className="font-bold flex items-center gap-1">
            <Info className="w-3.5 h-3.5" />
            Có {unknownKeys.length} flag cũ không còn trong registry (sẽ giữ nguyên khi lưu):
          </p>
          <div className="flex flex-wrap gap-1">
            {unknownKeys.map((k) => (
              <code key={k} className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-900">
                {k}
              </code>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

// ── Feature control (toggle / level picker) ─────────────────────────
function FeatureFlagControl({
  def,
  value,
  onChange,
}: {
  def: RegistryFeature;
  value: unknown;
  onChange: (v: unknown) => void;
}) {
  // Core feature → admin không thể tắt, hiển thị badge "Luôn bật" + menuPath
  if (def.core) {
    return (
      <div
        className="flex items-start gap-2 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/30"
        title={def.description}
      >
        <span className="mt-0.5 w-4 h-4 rounded-full bg-emerald-500 flex items-center justify-center text-white text-[9px] font-black shrink-0">
          ✓
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs text-slate-700 dark:text-slate-300 font-medium">
            {def.label}
          </p>
          {def.menuPath && (
            <p className="text-[10px] text-slate-400 font-mono">{def.menuPath}</p>
          )}
        </div>
        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 shrink-0">
          LUÔN BẬT
        </span>
      </div>
    );
  }

  if (def.type === 'boolean') {
    const checked = Boolean(value);
    return (
      <label
        className="flex items-start gap-2 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40"
        title={def.description}
      >
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="w-4 h-4 mt-0.5 rounded border-slate-300 text-violet-600 focus:ring-violet-500"
        />
        <div className="min-w-0 flex-1">
          <span className="text-xs text-slate-700 dark:text-slate-300">{def.label}</span>
          {def.menuPath && (
            <span className="block text-[10px] text-slate-400 font-mono">{def.menuPath}</span>
          )}
        </div>
      </label>
    );
  }

  // type === 'level'
  const current = String(value ?? def.defaultValue);
  return (
    <div className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-bold text-slate-700 dark:text-slate-300" title={def.description}>
          {def.label}
        </p>
        {def.menuPath && (
          <span className="text-[10px] text-slate-400 font-mono">{def.menuPath}</span>
        )}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {(def.levels ?? []).map((lv) => {
          const active = current === lv.value;
          return (
            <button
              key={lv.value}
              type="button"
              title={lv.description}
              onClick={() => onChange(lv.value)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                active
                  ? 'bg-violet-600 border-violet-600 text-white'
                  : 'bg-white dark:bg-[#0F172A] border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-violet-400'
              }`}
            >
              {lv.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

const inputCls =
  'w-full px-3 py-2 text-xs rounded-xl bg-white dark:bg-[#0F172A] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white outline-none focus:border-violet-500';

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
        {label}
      </span>
      {children}
    </label>
  );
}