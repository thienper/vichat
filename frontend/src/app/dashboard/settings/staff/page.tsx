'use client';

import React, { useState, useEffect } from 'react';
import Topbar from '@/components/layout/Topbar';
import { StaffService, StaffMember } from '@/services/staff.service';
import {
  UserPlus, Mail, Edit3, PauseCircle, Trash2, Shield, X, Check,
  Info, Send, Loader2, Shuffle, CheckCircle2, Lock,
} from 'lucide-react';

export default function StaffPage() {
  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [autoAssign, setAutoAssign] = useState(false);

  // Modal States
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<StaffMember | null>(null);
  const [zaloModalStaff, setZaloModalStaff] = useState<StaffMember | null>(null);

  // Form States — Create Staff
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newFullName, setNewFullName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newMobile, setNewMobile] = useState('');
  const [newRole, setNewRole] = useState('staff');
  const [createSubmitting, setCreateSubmitting] = useState(false);

  // Form States — Invite Staff
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteFullName, setInviteFullName] = useState('');
  const [inviteRole, setInviteRole] = useState('staff');
  const [inviteSubmitting, setInviteSubmitting] = useState(false);
  const [inviteSuccessMsg, setInviteSuccessMsg] = useState('');

  // Form States — Zalo Permission
  const [zaloPermType, setZaloPermType] = useState<'all' | 'custom'>('all');

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const data = await StaffService.getStaff();
        setStaffList(data);
      } catch (err) {
        console.error('Failed to load staff list', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  // Handle Create Staff Submit
  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUsername.trim() || !newPassword) return;

    setCreateSubmitting(true);
    try {
      const created = await StaffService.createStaff({
        username: newUsername.trim(),
        password: newPassword,
        fullName: newFullName.trim(),
        email: newEmail.trim(),
        phone: newMobile.trim(),
        role: newRole,
      });

      setStaffList([...staffList, created]);
      setIsCreateModalOpen(false);
      // Reset form
      setNewUsername('');
      setNewPassword('');
      setNewFullName('');
      setNewEmail('');
      setNewMobile('');
      setNewRole('staff');
    } catch (err) {
      console.error(err);
    } finally {
      setCreateSubmitting(false);
    }
  };

  // Handle Invite Submit
  const handleInviteStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;

    setInviteSubmitting(true);
    try {
      const res = await StaffService.inviteStaff({
        email: inviteEmail.trim(),
        fullName: inviteFullName.trim(),
        role: inviteRole,
      });

      setInviteSuccessMsg(res.message);
      setTimeout(() => {
        setIsInviteModalOpen(false);
        setInviteSuccessMsg('');
        setInviteEmail('');
        setInviteFullName('');
      }, 1500);
    } catch (err) {
      console.error(err);
    } finally {
      setInviteSubmitting(false);
    }
  };

  // Handle Edit Submit
  const handleEditStaffSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStaff) return;

    setStaffList(staffList.map((s) => (s.id === editingStaff.id ? editingStaff : s)));
    setEditingStaff(null);
  };

  // Toggle Toggle Rest/Active
  const toggleStaffStatus = (id: string) => {
    setStaffList(
      staffList.map((s) => {
        if (s.id === id) {
          const nextStatus = s.status === 'active' ? 'inactive' : 'active';
          return { ...s, status: nextStatus };
        }
        return s;
      }),
    );
  };

  // Delete Staff
  const handleDeleteStaff = (id: string) => {
    if (confirm('Bạn có chắc chắn muốn xoá hẳn nhân viên này khỏi hệ thống?')) {
      setStaffList(staffList.filter((s) => s.id !== id));
    }
  };

  // Save Zalo Perm
  const handleSaveZaloPerm = () => {
    if (!zaloModalStaff) return;
    const newPermStr = zaloPermType === 'all' ? 'Toàn bộ (3)' : 'Zalo Shop 1';
    const newBadge = zaloPermType === 'all' ? 'bg-cyan-500 text-white' : 'bg-blue-500 text-white';

    setStaffList(
      staffList.map((s) =>
        s.id === zaloModalStaff.id
          ? { ...s, zaloPermission: newPermStr, zaloPermissionBadge: newBadge }
          : s,
      ),
    );
    setZaloModalStaff(null);
  };

  return (
    <>
      <Topbar title="Quản lý Nhân viên" />
      <div className="flex-1 overflow-y-auto p-6 space-y-5 select-none bg-slate-50/50">
        {/* Auto Assign Notice Banner */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 flex items-center justify-between shadow-2xs">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary-50 text-primary-600 flex items-center justify-center font-bold">
              <Shuffle className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-sm text-slate-800 flex items-center gap-2">
                Tự động gán khách hàng
              </span>
              <p className="text-xs text-slate-500 mt-0.5 max-w-[700px] leading-relaxed">
                Khách mới tự chia cho <strong className="text-slate-700">nhân viên active được giao tài khoản đó</strong> — cân tải + ưu tiên NV chốt nhiều đơn (30 ngày gần đây nhận nhiều hơn). Quét mỗi vài phút.
              </p>
            </div>
          </div>

          <button
            onClick={() => setAutoAssign(!autoAssign)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition flex items-center gap-2 border cursor-pointer ${autoAssign
                ? 'bg-emerald-500 text-white border-emerald-500 shadow-xs'
                : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
              }`}
          >
            <span className={`w-2 h-2 rounded-full ${autoAssign ? 'bg-white animate-pulse' : 'bg-slate-400'}`} />
            <span>{autoAssign ? 'Đang BẬT' : 'Đang TẮT'}</span>
          </button>
        </div>

        {/* Action Header Buttons */}
        <div className="flex items-center justify-end gap-3">
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 active:scale-[0.99] transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center gap-2"
          >
            <UserPlus className="w-4 h-4" /> Thêm nhân viên
          </button>

          <button
            onClick={() => setIsInviteModalOpen(true)}
            className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-bold hover:bg-slate-50 transition cursor-pointer shadow-2xs flex items-center gap-2"
          >
            <Mail className="w-4 h-4 text-slate-500" /> Mời qua email
          </button>
        </div>

        {/* Staff Table */}
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[900px]">
              <thead>
                <tr className="bg-slate-50/90 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
                  <th className="py-3.5 px-5">Username</th>
                  <th className="py-3.5 px-5">Họ tên</th>
                  <th className="py-3.5 px-5">Email</th>
                  <th className="py-3.5 px-5">Vai trò</th>
                  <th className="py-3.5 px-5">Quyền Zalo</th>
                  <th className="py-3.5 px-5">Trạng thái</th>
                  <th className="py-3.5 px-5 text-right pr-6">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs font-medium">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-400 font-medium">
                      Đang tải danh sách nhân viên...
                    </td>
                  </tr>
                ) : staffList.length > 0 ? (
                  staffList.map((staff) => (
                    <tr key={staff.id} className="hover:bg-slate-50/70 transition-colors">
                      {/* Username */}
                      <td className="py-4 px-5 font-bold text-slate-800 font-mono">{staff.username}</td>

                      {/* Full Name */}
                      <td className="py-4 px-5 font-semibold text-slate-700">{staff.fullName}</td>

                      {/* Email */}
                      <td className="py-4 px-5 text-slate-500 font-mono text-[11px]">{staff.email}</td>

                      {/* Role */}
                      <td className="py-4 px-5">
                        <span className="px-2.5 py-1 rounded-md bg-slate-500 text-white font-extrabold text-[10px] lowercase tracking-wide">
                          {staff.roleLabel}
                        </span>
                      </td>

                      {/* Zalo Perm */}
                      <td className="py-4 px-5">
                        <span
                          className={`px-2.5 py-1 rounded-md font-bold text-[10px] inline-block ${staff.zaloPermissionBadge}`}
                        >
                          {staff.zaloPermission}
                        </span>
                      </td>

                      {/* Status */}
                      <td className="py-4 px-5">
                        <span
                          className={`px-2.5 py-1 rounded-md text-[10px] font-extrabold uppercase ${staff.status === 'active'
                              ? 'bg-emerald-500 text-white'
                              : 'bg-amber-500 text-white'
                            }`}
                        >
                          {staff.status === 'active' ? 'Active' : 'Tạm nghỉ'}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-5 text-right pr-6">
                        <div className="flex flex-col gap-1.5 items-end max-w-[130px] ml-auto">
                          {staff.role !== 'orgadmin' && (
                            <button
                              onClick={() => setZaloModalStaff(staff)}
                              className="w-full py-1 px-3 rounded-lg border border-slate-200 bg-white text-slate-700 text-[11px] font-bold hover:bg-slate-50 transition cursor-pointer flex items-center justify-center gap-1 shadow-2xs"
                            >
                              <Shield className="w-3 h-3 text-slate-400" /> Quyền Zalo
                            </button>
                          )}

                          <button
                            onClick={() => setEditingStaff(staff)}
                            className="w-full py-1 px-3 rounded-lg border border-slate-200 bg-white text-slate-700 text-[11px] font-bold hover:bg-slate-50 transition cursor-pointer flex items-center justify-center gap-1 shadow-2xs"
                          >
                            <Edit3 className="w-3 h-3 text-slate-400" /> Sửa
                          </button>

                          <button
                            onClick={() => toggleStaffStatus(staff.id)}
                            className={`w-full py-1 px-3 rounded-lg text-white text-[11px] font-bold transition cursor-pointer flex items-center justify-center gap-1 ${staff.status === 'active'
                                ? 'bg-amber-500 hover:bg-amber-600'
                                : 'bg-emerald-500 hover:bg-emerald-600'
                              }`}
                          >
                            <PauseCircle className="w-3 h-3" />
                            {staff.status === 'active' ? 'Tạm nghỉ' : 'Kích hoạt'}
                          </button>

                          {staff.role !== 'orgadmin' && (
                            <button
                              onClick={() => handleDeleteStaff(staff.id)}
                              className="w-full py-1 px-3 rounded-lg bg-red-600 text-white text-[11px] font-bold hover:bg-red-700 transition cursor-pointer flex items-center justify-center gap-1"
                            >
                              <Trash2 className="w-3 h-3" /> Xoá hẳn
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                ) : null}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ================= MODAL 1: THÊM NHÂN VIÊN MỚI (IMAGE 2) ================= */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-[580px] w-full overflow-hidden animate-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5 text-primary-600">
                <UserPlus className="w-5 h-5" />
                <h3 className="text-base font-bold text-slate-800">Thêm nhân viên mới</h3>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleCreateStaff} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Username */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">
                    Username <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                    placeholder="vd: nv01"
                    className="w-full px-3.5 py-2 rounded-xl border border-primary-300 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 text-xs font-medium outline-none transition"
                  />
                </div>

                {/* Password */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">
                    Mật khẩu <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="password"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Tối thiểu 6 ký tự"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 text-xs font-medium outline-none transition"
                  />
                </div>
              </div>

              {/* Full Name */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Họ tên</label>
                <input
                  type="text"
                  value={newFullName}
                  onChange={(e) => setNewFullName(e.target.value)}
                  placeholder="vd: Nguyễn Văn A"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 text-xs font-medium outline-none transition"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Email */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">Email</label>
                  <input
                    type="email"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="email@example.com"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 text-xs font-medium outline-none transition"
                  />
                </div>

                {/* Mobile */}
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">Mobile</label>
                  <input
                    type="tel"
                    value={newMobile}
                    onChange={(e) => setNewMobile(e.target.value)}
                    placeholder="09xx xxx xxx"
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 text-xs font-medium outline-none transition"
                  />
                </div>
              </div>

              {/* Role Dropdown */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">
                  Vai trò <span className="text-red-500">*</span>
                </label>
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 text-xs font-bold text-slate-700 outline-none transition bg-white"
                >
                  <option value="staff">Nhân viên (staff)</option>
                  <option value="admin">Quản trị viên (admin)</option>
                  <option value="orgadmin">Chủ doanh nghiệp (orgadmin)</option>
                </select>
              </div>

              <div className="flex items-center gap-1.5 text-xs text-slate-500 pt-1">
                <Info className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>Sau khi tạo, vào "Quyền Zalo" để gán tài khoản Zalo nhân viên được dùng.</span>
              </div>

              {/* Footer Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-5 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 cursor-pointer transition"
                >
                  Huỷ
                </button>
                <button
                  type="submit"
                  disabled={createSubmitting}
                  className="px-5 py-2 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 active:scale-[0.99] transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center gap-1.5 disabled:opacity-70"
                >
                  {createSubmitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Check className="w-4 h-4" />
                  )}
                  <span>Tạo nhân viên</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL 2: MỜI NHÂN VIÊN QUA EMAIL (IMAGE 3) ================= */}
      {isInviteModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-[500px] w-full overflow-hidden animate-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5 text-primary-600">
                <Mail className="w-5 h-5" />
                <h3 className="text-base font-bold text-slate-800">Mời nhân viên qua email</h3>
              </div>
              <button
                onClick={() => setIsInviteModalOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <form onSubmit={handleInviteStaff} className="p-6 space-y-4">
              <p className="text-xs text-slate-500 leading-relaxed">
                Gửi email mời nhân viên tham gia hệ thống. Cần đã cấu hình SMTP trong <strong>Cấu hình Email</strong> (nếu chưa, hệ thống vẫn tạo lời mời và hiện link để bạn gửi tay).
              </p>

              {inviteSuccessMsg && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  <span>{inviteSuccessMsg}</span>
                </div>
              )}

              {/* Email */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">
                  Email nhân viên <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  required
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="nhanvien@gmail.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 text-xs font-medium outline-none transition"
                />
              </div>

              {/* Full Name */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Họ tên</label>
                <input
                  type="text"
                  value={inviteFullName}
                  onChange={(e) => setInviteFullName(e.target.value)}
                  placeholder="Nguyễn Văn B"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 text-xs font-medium outline-none transition"
                />
              </div>

              {/* Role Dropdown */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Vai trò</label>
                <select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:border-primary-500 focus:ring-2 focus:ring-primary-100 text-xs font-bold text-slate-700 outline-none transition bg-white"
                >
                  <option value="staff">Nhân viên (staff)</option>
                  <option value="admin">Quản trị viên (admin)</option>
                </select>
              </div>

              {/* Submit Button */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={inviteSubmitting}
                  className="w-full py-3 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 active:scale-[0.99] transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center justify-center gap-2 disabled:opacity-70"
                >
                  {inviteSubmitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  <span>Gửi lời mời</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================= MODAL 3: QUYỀN ZALO ================= */}
      {zaloModalStaff && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-[460px] w-full overflow-hidden animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <div className="flex items-center gap-2 text-primary-600">
                <Shield className="w-5 h-5" />
                <h3 className="text-base font-bold text-slate-800">
                  Phân quyền Zalo — {zaloModalStaff.fullName}
                </h3>
              </div>
              <button
                onClick={() => setZaloModalStaff(null)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="space-y-3">
                <label className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 cursor-pointer hover:bg-slate-50">
                  <input
                    type="radio"
                    name="zaloPerm"
                    checked={zaloPermType === 'all'}
                    onChange={() => setZaloPermType('all')}
                    className="w-4 h-4 text-primary-500 focus:ring-primary-400"
                  />
                  <div>
                    <span className="text-xs font-bold text-slate-800 block">Toàn bộ tài khoản (3)</span>
                    <span className="text-[11px] text-slate-500">
                      Nhân viên truy cập và phản hồi tất cả tin nhắn Zalo OA
                    </span>
                  </div>
                </label>

                <label className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 cursor-pointer hover:bg-slate-50">
                  <input
                    type="radio"
                    name="zaloPerm"
                    checked={zaloPermType === 'custom'}
                    onChange={() => setZaloPermType('custom')}
                    className="w-4 h-4 text-primary-500 focus:ring-primary-400"
                  />
                  <div>
                    <span className="text-xs font-bold text-slate-800 block">Tùy chọn Zalo Shop 1</span>
                    <span className="text-[11px] text-slate-500">
                      Chỉ cho phép quản lý Zalo OA Shop 1
                    </span>
                  </div>
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setZaloModalStaff(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Huỷ
                </button>
                <button
                  type="button"
                  onClick={handleSaveZaloPerm}
                  className="px-5 py-2 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 cursor-pointer shadow-xs"
                >
                  Lưu quyền Zalo
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL 4: SỬA THÔNG TIN NHÂN VIÊN ================= */}
      {editingStaff && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-[500px] w-full overflow-hidden animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <div className="flex items-center gap-2 text-primary-600">
                <Edit3 className="w-5 h-5" />
                <h3 className="text-base font-bold text-slate-800">
                  Sửa thông tin — @{editingStaff.username}
                </h3>
              </div>
              <button
                onClick={() => setEditingStaff(null)}
                className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleEditStaffSubmit} className="p-6 space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Họ tên</label>
                <input
                  type="text"
                  value={editingStaff.fullName}
                  onChange={(e) => setEditingStaff({ ...editingStaff, fullName: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none focus:border-primary-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Email</label>
                <input
                  type="email"
                  value={editingStaff.email}
                  onChange={(e) => setEditingStaff({ ...editingStaff, email: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none focus:border-primary-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Vai trò</label>
                <select
                  value={editingStaff.role}
                  onChange={(e) =>
                    setEditingStaff({
                      ...editingStaff,
                      role: e.target.value as 'staff' | 'admin' | 'orgadmin',
                      roleLabel: e.target.value,
                    })
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 outline-none"
                >
                  <option value="staff">Nhân viên (staff)</option>
                  <option value="admin">Quản trị viên (admin)</option>
                  <option value="orgadmin">Chủ doanh nghiệp (orgadmin)</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingStaff(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Huỷ
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 cursor-pointer shadow-xs"
                >
                  Cập nhật
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
