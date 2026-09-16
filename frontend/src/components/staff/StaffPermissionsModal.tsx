'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  StaffService,
  StaffMember,
  StaffPermissionsData,
  PermissionDefinition,
  PermissionCategoryKey,
} from '@/services/staff.service';
import toast from 'react-hot-toast';
import {
  Shield,
  ShieldCheck,
  KeyRound,
  X,
  Check,
  Lock,
  Unlock,
  MessageSquare,
  ShoppingBag,
  BarChart3,
  Settings,
  Sparkles,
  RefreshCw,
  Loader2,
  CheckCircle2,
  SlidersHorizontal,
  Headphones,
  DollarSign,
  HelpCircle,
  AlertTriangle,
  User,
  Crown,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';

interface StaffPermissionsModalProps {
  staff: StaffMember | null;
  onClose: () => void;
  onSuccess: () => void;
}

// Map category icons
const CATEGORY_ICONS: Record<PermissionCategoryKey, React.ElementType> = {
  inbox_crm: MessageSquare,
  sales_tools: ShoppingBag,
  operations: BarChart3,
  automation_cfg: Settings,
};

// Preset configurations
const PRESETS = [
  {
    id: 'support',
    name: 'Nhân viên CSKH',
    desc: 'Hộp thư, Khách hàng, Đơn hàng, Nhắc việc, Trả lời nhanh, Hướng dẫn',
    icon: Headphones,
    keys: ['inbox', 'customers', 'orders', 'reminders', 'quick_replies', 'guides'],
  },
  {
    id: 'sales',
    name: 'Bán hàng & Chốt đơn',
    desc: 'Thêm quyền tra cứu sản phẩm & tạo đơn hàng',
    icon: ShoppingBag,
    keys: ['inbox', 'customers', 'orders', 'products', 'quick_replies', 'guides'],
  },
  {
    id: 'operations',
    name: 'Trưởng nhóm / Vận hành',
    desc: 'Thêm Tổng quan KPI, Giao việc, Báo cáo & Quản lý nhãn',
    icon: SlidersHorizontal,
    keys: [
      'dashboard',
      'inbox',
      'orders',
      'customers',
      'reminders',
      'reports',
      'tasks',
      'products',
      'tags',
      'quick_replies',
      'guides',
    ],
  },
];

export default function StaffPermissionsModal({
  staff,
  onClose,
  onSuccess,
}: StaffPermissionsModalProps) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [data, setData] = useState<StaffPermissionsData | null>(null);
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());

  // Load permissions
  useEffect(() => {
    if (!staff) return;
    let mounted = true;

    async function load() {
      setLoading(true);
      try {
        const res = await StaffService.getPermissions(staff!.id);
        if (mounted) {
          setData(res);
          // Nếu user đã có permissions riêng -> dùng permissions riêng
          // Nếu rỗng -> dùng effectivePermissions hiện tại
          const initial = res.permissions && res.permissions.length > 0
            ? res.permissions
            : res.effectivePermissions || [];
          setSelectedKeys(new Set(initial));
        }
      } catch (err: any) {
        console.error('Failed to load staff permissions:', err);
        toast.error(err.message || 'Không thể tải thông tin phân quyền của nhân viên');
      } finally {
        if (mounted) setLoading(false);
      }
    }

    load();
    return () => {
      mounted = false;
    };
  }, [staff]);

  const isOrgAdmin = (staff?.role || '').toLowerCase() === 'orgadmin';

  // Toggle single permission key
  const handleToggleKey = (key: string) => {
    if (isOrgAdmin) return;
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  // Apply preset
  const handleApplyPreset = (keys: string[]) => {
    if (isOrgAdmin) return;
    setSelectedKeys(new Set(keys));
    toast.success('Đã áp dụng bộ quyền mẫu!', { icon: '✨', duration: 2000 });
  };

  // Select all / Deselect all
  const handleSelectAll = () => {
    if (isOrgAdmin || !data) return;
    const all = data.availablePermissions.map((p) => p.key);
    setSelectedKeys(new Set(all));
  };

  const handleDeselectAll = () => {
    if (isOrgAdmin) return;
    setSelectedKeys(new Set());
  };

  // Toggle entire category
  const handleToggleCategory = (catKey: PermissionCategoryKey, permissions: PermissionDefinition[]) => {
    if (isOrgAdmin) return;
    const catKeys = permissions.map((p) => p.key);
    const allSelected = catKeys.every((k) => selectedKeys.has(k));

    setSelectedKeys((prev) => {
      const next = new Set(prev);
      if (allSelected) {
        catKeys.forEach((k) => next.delete(k));
      } else {
        catKeys.forEach((k) => next.add(k));
      }
      return next;
    });
  };

  // Group permissions by category
  const groupedPermissions: Record<PermissionCategoryKey, PermissionDefinition[]> = useMemo(() => {
    const groups: Record<PermissionCategoryKey, PermissionDefinition[]> = {
      inbox_crm: [],
      sales_tools: [],
      operations: [],
      automation_cfg: [],
    };
    if (!data) return groups;

    data.availablePermissions.forEach((p) => {
      if (groups[p.category]) {
        groups[p.category].push(p);
      }
    });

    return groups;
  }, [data]);

  // Save permissions
  const handleSave = async () => {
    if (!staff) return;
    setSaving(true);
    try {
      const permsArray = Array.from(selectedKeys);
      await StaffService.setPermissions(staff.id, permsArray);
      toast.success(
        `Đã lưu phân quyền cho nhân viên "${staff.displayName || staff.username}" (${permsArray.length} tính năng)!`,
        { icon: '🛡️', duration: 3000 }
      );
      onSuccess();
      onClose();
    } catch (err: any) {
      console.error('Failed to save staff permissions:', err);
      toast.error(err.message || 'Lỗi khi lưu phân quyền nhân viên');
    } finally {
      setSaving(false);
    }
  };

  if (!staff) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-3xl max-h-[92vh] flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
        
        {/* ── Header ── */}
        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-900/50 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            {staff.avatarUrl ? (
              <img
                src={staff.avatarUrl}
                alt={staff.displayName || staff.username}
                className="w-10 h-10 rounded-xl object-cover shrink-0 shadow-xs border border-slate-200 dark:border-slate-700"
              />
            ) : (
              <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0 shadow-xs font-bold text-sm">
                {(staff.displayName || staff.username || '?').charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base sm:text-lg font-bold font-heading text-slate-900 dark:text-slate-100 truncate">
                  Phân quyền nhân viên: {staff.displayName || staff.username}
                </h3>
                <Badge
                  variant="outline"
                  className="px-2 py-0.5 text-[10px] font-bold uppercase rounded-full border-primary/30 bg-primary/10 text-primary"
                >
                  {staff.role}
                </Badge>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                {staff.email} · Tùy chỉnh quyền truy cập các tab và tính năng trên thanh điều hướng
              </p>
            </div>
          </div>

          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="h-8 w-8 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-xl shrink-0"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>

        {/* ── Content ── */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 min-h-0 select-none">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16 gap-3 text-slate-500">
              <Loader2 className="w-8 h-8 text-primary animate-spin" />
              <span className="text-xs font-semibold">Đang tải cấu hình quyền hạn...</span>
            </div>
          ) : (
            <>
              {/* OrgAdmin Notice */}
              {isOrgAdmin && (
                <div className="flex items-start gap-3 p-3.5 rounded-xl border border-amber-500/30 bg-amber-50/60 dark:bg-amber-950/20 text-amber-800 dark:text-amber-300 text-xs leading-relaxed">
                  <Crown className="w-4 h-4 shrink-0 text-amber-500 mt-0.5" />
                  <div>
                    <span className="font-bold block">Tài khoản Chủ doanh nghiệp (OrgAdmin)</span>
                    Tài khoản Chủ doanh nghiệp luôn sở hữu toàn bộ quyền quản trị cao nhất trên hệ thống và không thể bị giới hạn tính năng.
                  </div>
                </div>
              )}

              {/* ── Quick Presets & Bulk Actions ── */}
              {!isOrgAdmin && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-primary" /> Mẫu quyền cấu hình nhanh (Presets)
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleSelectAll}
                        className="text-[11px] font-semibold text-primary hover:underline cursor-pointer"
                      >
                        Chọn tất cả
                      </button>
                      <span className="text-slate-300 dark:text-slate-700">·</span>
                      <button
                        type="button"
                        onClick={handleDeselectAll}
                        className="text-[11px] font-semibold text-slate-500 hover:text-rose-500 cursor-pointer"
                      >
                        Bỏ chọn hết
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {PRESETS.map((preset) => {
                      const Icon = preset.icon;
                      const isMatch = preset.keys.every((k) => selectedKeys.has(k)) && selectedKeys.size === preset.keys.length;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => handleApplyPreset(preset.keys)}
                          className={`flex flex-col text-left p-3 rounded-xl border transition-all cursor-pointer ${
                            isMatch
                              ? 'border-primary bg-primary/10 text-primary shadow-xs ring-1 ring-primary/40'
                              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                          }`}
                        >
                          <div className="flex items-center justify-between w-full">
                            <span className="font-bold text-xs flex items-center gap-1.5 text-slate-900 dark:text-slate-100">
                              <Icon className="w-3.5 h-3.5 text-primary" /> {preset.name}
                            </span>
                            {isMatch && <CheckCircle2 className="w-3.5 h-3.5 text-primary" />}
                          </div>
                          <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                            {preset.desc}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* ── Grouped Permissions List ── */}
              <div className="space-y-5">
                {(Object.keys(groupedPermissions) as PermissionCategoryKey[]).map((catKey) => {
                  const permissions = groupedPermissions[catKey];
                  if (!permissions || permissions.length === 0) return null;
                  const catMeta = data?.categories?.[catKey];
                  const CatIcon = CATEGORY_ICONS[catKey] || Settings;

                  const catKeys = permissions.map((p) => p.key);
                  const selectedCount = catKeys.filter((k) => selectedKeys.has(k)).length;
                  const isAllCatSelected = selectedCount === catKeys.length;

                  return (
                    <div
                      key={catKey}
                      className="border border-slate-200/90 dark:border-slate-800 rounded-2xl overflow-hidden bg-white dark:bg-slate-900 shadow-xs"
                    >
                      {/* Category Header */}
                      <div className="p-3.5 bg-slate-50/80 dark:bg-slate-800/40 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-7 h-7 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                            <CatIcon className="w-4 h-4" />
                          </div>
                          <div>
                            <span className="font-bold text-xs text-slate-900 dark:text-slate-100 block">
                              {catMeta?.label || catKey}
                            </span>
                            <span className="text-[10px] text-slate-500 dark:text-slate-400 block truncate">
                              {catMeta?.description}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <Badge
                            variant="secondary"
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              selectedCount > 0 ? 'bg-primary/15 text-primary' : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                            }`}
                          >
                            {selectedCount} / {catKeys.length} quyền
                          </Badge>

                          {!isOrgAdmin && (
                            <button
                              type="button"
                              onClick={() => handleToggleCategory(catKey, permissions)}
                              className="text-[11px] font-semibold text-primary hover:underline cursor-pointer"
                            >
                              {isAllCatSelected ? 'Bỏ nhóm' : 'Chọn nhóm'}
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Permissions in Category */}
                      <div className="p-3 divide-y divide-slate-100 dark:divide-slate-800/60">
                        {permissions.map((perm) => {
                          const isChecked = isOrgAdmin || selectedKeys.has(perm.key);
                          return (
                            <div
                              key={perm.key}
                              className="py-2.5 px-2 flex items-center justify-between gap-3 hover:bg-slate-50/60 dark:hover:bg-slate-800/30 rounded-xl transition-colors"
                            >
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="font-semibold text-xs text-slate-900 dark:text-slate-100">
                                    {perm.label}
                                  </span>
                                  <code className="text-[10px] font-mono text-slate-400 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.2 rounded">
                                    {perm.key}
                                  </code>
                                </div>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-tight">
                                  {perm.description}
                                </p>
                              </div>

                              <Switch
                                checked={isChecked}
                                disabled={isOrgAdmin || saving}
                                onCheckedChange={() => handleToggleKey(perm.key)}
                                className="shrink-0"
                              />
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* ── Footer ── */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-900/50 shrink-0">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-400">
            <span>Tổng số quyền đã chọn:</span>
            <Badge variant="outline" className="font-bold text-primary border-primary/30 bg-primary/10">
              {isOrgAdmin ? 'Toàn bộ' : `${selectedKeys.size} quyền`}
            </Badge>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={onClose}
              disabled={saving}
              className="text-xs font-bold rounded-xl"
            >
              Đóng
            </Button>
            {!isOrgAdmin && (
              <Button
                size="sm"
                onClick={handleSave}
                disabled={saving || loading}
                className="text-xs font-bold gap-2 rounded-xl bg-primary hover:bg-primary-600 text-white shadow-xs"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Đang lưu...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Lưu phân quyền</span>
                  </>
                )}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
