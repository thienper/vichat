'use client';

import { Eye, Pencil, PowerOff } from 'lucide-react';
import {
  AdminPackage,
  PACKAGE_BADGE_LABELS,
  PackageRegistry,
  RegistryQuota,
} from '@/services/admin-billing.service';
import { formatCurrency } from '@/lib/utils';

interface PackageCardProps {
  pkg: AdminPackage;
  /** Registry có thể là null khi API fail — render hardcoded labels fallback. */
  registry: PackageRegistry | null;
  onEdit: (pkg: AdminPackage) => void;
  onDisable: (pkg: AdminPackage) => void;
  onViewTenants: (pkg: AdminPackage) => void;
}

/** Thẻ gói cước trên grid. Tính sẵn giá 1 năm (nếu có discount) cho CTA phụ.
 *  Quotas render động từ registry — khi backend thêm field mới, card tự cập nhật. */
export function PackageCard({ pkg, registry, onEdit, onDisable, onViewTenants }: PackageCardProps) {
  const annualEffective =
    pkg.priceMonthly > 0 && pkg.discount12mPercent > 0
      ? Math.round(
          pkg.priceMonthly * 12 * (1 - pkg.discount12mPercent / 100),
        )
      : pkg.priceMonthly * 12;
  const monthlyEffectiveYearly = Math.round(annualEffective / 12);

  const badgeMeta = PACKAGE_BADGE_LABELS[pkg.badge] ?? PACKAGE_BADGE_LABELS.none;
  const isInactive = !pkg.isActive;

  return (
    <div
      className={`p-6 rounded-3xl bg-white dark:bg-[#0F172A] border shadow-sm flex flex-col gap-4 transition-all ${
        isInactive
          ? 'border-dashed border-slate-300 dark:border-slate-700 opacity-60'
          : 'border-slate-200 dark:border-slate-800'
      }`}
    >
      {/* Header */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-bold text-violet-600 dark:text-violet-400 uppercase tracking-wider">
            {pkg.slug ?? `MÃ GÓI #${pkg.id}`}
          </span>
          <div className="flex items-center gap-1.5 flex-wrap justify-end">
            {pkg.trialDurationDays && pkg.trialDurationDays > 0 ? (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                THỬ {pkg.trialDurationDays} NGÀY
              </span>
            ) : null}
            {badgeMeta.label && (
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${badgeMeta.cls}`}
              >
                {badgeMeta.label.toUpperCase()}
              </span>
            )}
          </div>
        </div>

        <h4 className="text-lg font-black text-slate-900 dark:text-white uppercase">
          {pkg.name}
        </h4>

        {pkg.description && (
          <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
            {pkg.description}
          </p>
        )}

        <div className="space-y-0.5 pt-1">
          {pkg.priceMonthly > 0 ? (
            <>
              <div className="text-2xl font-black text-violet-600 dark:text-violet-400">
                {formatCurrency(pkg.priceMonthly)} / tháng
              </div>
              {pkg.discount12mPercent > 0 && (
                <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-bold">
                  Mua năm chỉ {formatCurrency(monthlyEffectiveYearly)}/tháng
                  {' '}
                  <span className="text-slate-400 line-through font-normal">
                    ({formatCurrency(annualEffective)}/năm)
                  </span>
                </div>
              )}
            </>
          ) : (
            <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
              Miễn phí
            </div>
          )}
        </div>
      </div>

      {/* Quotas — render động từ registry. Nếu registry null (API fail) → fallback hardcoded. */}
      <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 border-t border-slate-100 dark:border-slate-800 pt-3">
        {(registry?.quotas ?? FALLBACK_QUOTAS).map((q) => {
          const value = (pkg as unknown as Record<string, unknown>)[q.key];
          return (
            <QuotaRow
              key={q.key}
              label={q.label.replace(/\s*\(.*\)\s*$/, '')}
              value={typeof value === 'number' ? value : 0}
              unlimitedValue={q.unlimitedValue}
            />
          );
        })}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-3">
        <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
          {pkg._count?.tenants ?? 0} doanh nghiệp
        </span>
        <div className="flex items-center gap-1">
          <IconAction
            icon={Eye}
            label="Xem khách hàng"
            onClick={() => onViewTenants(pkg)}
          />
          <IconAction
            icon={Pencil}
            label="Chỉnh sửa"
            onClick={() => onEdit(pkg)}
          />
          <IconAction
            icon={PowerOff}
            label={isInactive ? 'Đã ẩn' : 'Ẩn gói'}
            onClick={() => !isInactive && onDisable(pkg)}
            disabled={isInactive || (pkg._count?.tenants ?? 0) > 0}
            disabledHint={
              isInactive
                ? 'Gói đã ẩn'
                : (pkg._count?.tenants ?? 0) > 0
                ? 'Còn khách đang dùng — không thể ẩn'
                : undefined
            }
          />
        </div>
      </div>
    </div>
  );
}

function QuotaRow({
  label,
  value,
  suffix,
  unlimitedValue = -1,
}: {
  label: string;
  value: number;
  suffix?: string;
  unlimitedValue?: number;
}) {
  const display =
    value === unlimitedValue
      ? 'Không giới hạn'
      : value === 0
      ? '—'
      : `${value}${suffix ? ' ' + suffix : ''}`;
  return (
    <div className="flex justify-between">
      <span>{label}:</span>
      <span className="font-bold">{display}</span>
    </div>
  );
}

/** Fallback khi `/admin/billing/package-registry` API fail — vẫn hiển thị đủ field cũ. */
const FALLBACK_QUOTAS: Pick<RegistryQuota, 'key' | 'label' | 'unlimitedValue'>[] = [
  { key: 'maxZaloAccounts', label: 'Zalo OA', unlimitedValue: -1 },
  { key: 'maxFacebookAccounts', label: 'Fanpage', unlimitedValue: -1 },
  { key: 'maxTelegramAccounts', label: 'Telegram', unlimitedValue: -1 },
  { key: 'maxTiktokAccounts', label: 'TikTok', unlimitedValue: -1 },
  { key: 'maxStaff', label: 'Nhân viên', unlimitedValue: -1 },
  { key: 'aiMonthlyQuota', label: 'Quota AI', unlimitedValue: -1 },
];

function IconAction({
  icon: Icon,
  label,
  onClick,
  disabled,
  disabledHint,
}: {
  icon: typeof Eye;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  disabledHint?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={disabled && disabledHint ? disabledHint : label}
      aria-label={label}
      className="p-1.5 rounded-lg text-slate-500 hover:text-violet-600 hover:bg-violet-50 dark:hover:bg-violet-950/40 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-slate-500 transition-colors"
    >
      <Icon className="w-4 h-4" />
    </button>
  );
}
