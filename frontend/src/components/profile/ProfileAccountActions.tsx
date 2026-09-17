'use client';

import { FormEvent, useEffect, useState } from 'react';
import {
  Building2,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  Phone,
  Save,
  ShieldCheck,
  User,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { AuthService, UserProfile } from '@/services/auth.service';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface ProfileAccountActionsProps {
  displayName: string;
  email?: string | null;
  phone?: string | null;
  roleLabel?: string;
  tenantName?: string;
  onProfileUpdated: (profile: UserProfile) => void;
}

export function ProfileAccountActions({
  displayName,
  email,
  phone,
  roleLabel,
  tenantName,
  onProfileUpdated,
}: ProfileAccountActionsProps) {
  // Personal Info Form State
  const [name, setName] = useState(displayName);
  const [phoneNumber, setPhoneNumber] = useState(phone ?? '');
  const [confirmPasswordOpen, setConfirmPasswordOpen] = useState(false);
  const [currentPasswordForInfo, setCurrentPasswordForInfo] = useState('');
  const [savingInfo, setSavingInfo] = useState(false);

  // Change Password Form State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  useEffect(() => {
    setName(displayName);
    setPhoneNumber(phone ?? '');
  }, [displayName, phone]);

  const hasInfoChanged =
    name.trim() !== (displayName || '').trim() ||
    phoneNumber.trim() !== (phone || '').trim();

  // ── 1. Update Personal Info ──
  const handleInitiateSaveInfo = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Tên hiển thị không được để trống');
      return;
    }
    if (!hasInfoChanged) {
      toast('Thông tin không có gì thay đổi', { icon: 'ℹ️' });
      return;
    }
    // Open password confirmation dialog
    setCurrentPasswordForInfo('');
    setConfirmPasswordOpen(true);
  };

  const handleConfirmSaveInfo = async (e: FormEvent) => {
    e.preventDefault();
    if (!currentPasswordForInfo) {
      toast.error('Vui lòng nhập mật khẩu hiện tại để xác thực');
      return;
    }

    setSavingInfo(true);
    try {
      const updated = await AuthService.updateProfile({
        displayName: name.trim(),
        phone: phoneNumber.trim() || undefined,
        currentPassword: currentPasswordForInfo,
      });
      onProfileUpdated(updated);
      toast.success('Đã cập nhật thông tin cá nhân thành công');
      setConfirmPasswordOpen(false);
      setCurrentPasswordForInfo('');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Không thể cập nhật thông tin');
    } finally {
      setSavingInfo(false);
    }
  };

  // ── 2. Change Password ──
  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!currentPassword || !newPassword || !confirmPassword) {
      toast.error('Vui lòng điền đầy đủ các trường mật khẩu');
      return;
    }
    if (newPassword.length < 6) {
      toast.error('Mật khẩu mới phải có tối thiểu 6 ký tự');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('Mật khẩu xác nhận không khớp');
      return;
    }

    setChangingPassword(true);
    try {
      const res = await AuthService.changePassword({
        currentPassword,
        newPassword,
      });
      toast.success(res.message || 'Đổi mật khẩu thành công');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Đổi mật khẩu thất bại');
    } finally {
      setChangingPassword(false);
    }
  };

  // Password Strength Calculation
  const passLengthOk = newPassword.length >= 6;
  const passHasNumber = /\d/.test(newPassword);
  const passHasLetter = /[a-zA-Z]/.test(newPassword);
  const passScore = [passLengthOk, passHasNumber, passHasLetter].filter(Boolean).length;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* ── CARD 1: THÔNG TIN CÁ NHÂN ── */}
      <Card className="flex flex-col rounded-2xl border-border/70 bg-card shadow-xs transition-shadow hover:shadow-md">
        <CardHeader className="border-b border-border/50 bg-muted/20 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <User className="h-4 w-4" />
            </div>
            <div>
              <CardTitle className="text-base font-bold text-foreground">
                Thông tin cá nhân
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                Cập nhật thông tin nhận diện của bạn trên hệ thống
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <form onSubmit={handleInitiateSaveInfo} className="flex flex-1 flex-col">
          <CardContent className="space-y-4 p-5 sm:p-6">
            {/* Tên hiển thị */}
            <div className="space-y-1.5">
              <Label htmlFor="displayName" className="text-xs font-bold text-foreground">
                Tên hiển thị <span className="text-destructive">*</span>
              </Label>
              <div className="relative">
                <Input
                  id="displayName"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nhập họ và tên..."
                  className="h-10 rounded-xl bg-background pl-9 text-sm font-medium focus:ring-primary"
                  required
                />
                <User className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              </div>
            </div>

            {/* Số điện thoại */}
            <div className="space-y-1.5">
              <Label htmlFor="phone" className="text-xs font-bold text-foreground">
                Số điện thoại liên hệ
              </Label>
              <div className="relative">
                <Input
                  id="phone"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="0987 654 321"
                  className="h-10 rounded-xl bg-background pl-9 text-sm font-medium focus:ring-primary"
                />
                <Phone className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              </div>
            </div>

            {/* Email (Read-only) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="email" className="text-xs font-bold text-muted-foreground">
                  Email đăng nhập (Cố định)
                </Label>
                <span className="flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="h-3 w-3" /> Đã xác thực
                </span>
              </div>
              <div className="relative">
                <Input
                  id="email"
                  value={email || 'Chưa có email'}
                  disabled
                  className="h-10 rounded-xl bg-muted/40 pl-9 font-mono text-xs font-semibold text-muted-foreground cursor-not-allowed"
                />
                <Mail className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Lock className="absolute right-3 top-3 h-3.5 w-3.5 text-muted-foreground" />
              </div>
            </div>

            {/* Doanh nghiệp & Vai trò (Read-only pills) */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 pt-1">
              <div className="rounded-xl border border-border/60 bg-muted/20 p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                  <Building2 className="h-3.5 w-3.5 text-primary" />
                  Doanh nghiệp
                </div>
                <div className="mt-1 truncate text-xs font-bold text-foreground">
                  {tenantName || 'VieChat Workspace'}
                </div>
              </div>

              <div className="rounded-xl border border-border/60 bg-muted/20 p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-muted-foreground uppercase tracking-wider">
                  <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                  Vai trò
                </div>
                <div className="mt-1 truncate text-xs font-bold text-foreground">
                  {roleLabel || 'Nhân viên'}
                </div>
              </div>
            </div>
          </CardContent>

          <CardFooter className="mt-auto border-t border-border/50 bg-muted/10 p-4 sm:px-6">
            <Button
              type="submit"
              disabled={!hasInfoChanged || savingInfo}
              className="ml-auto h-9 gap-1.5 rounded-xl px-5 text-xs font-bold shadow-xs transition-all hover:shadow-md"
            >
              {savingInfo ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Lưu thay đổi
            </Button>
          </CardFooter>
        </form>
      </Card>

      {/* ── CARD 2: BẢO MẬT & ĐỔI MẬT KHẨU ── */}
      <Card className="flex flex-col rounded-2xl border-border/70 bg-card shadow-xs transition-shadow hover:shadow-md">
        <CardHeader className="border-b border-border/50 bg-muted/20 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <KeyRound className="h-4 w-4" />
            </div>
            <div>
              <CardTitle className="text-base font-bold text-foreground">
                Bảo mật & Mật khẩu
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground">
                Đổi mật khẩu định kỳ để bảo vệ tài khoản của bạn
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <form onSubmit={handleChangePassword} className="flex flex-1 flex-col">
          <CardContent className="space-y-4 p-5 sm:p-6">
            {/* Mật khẩu hiện tại */}
            <div className="space-y-1.5">
              <Label htmlFor="currentPass" className="text-xs font-bold text-foreground">
                Mật khẩu hiện tại <span className="text-destructive">*</span>
              </Label>
              <div className="relative">
                <Input
                  id="currentPass"
                  type={showCurrentPass ? 'text' : 'password'}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="h-10 rounded-xl bg-background pr-10 text-sm font-medium"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPass(!showCurrentPass)}
                  className="absolute right-3 top-2.5 text-muted-foreground hover:text-foreground"
                >
                  {showCurrentPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Mật khẩu mới */}
            <div className="space-y-1.5">
              <Label htmlFor="newPass" className="text-xs font-bold text-foreground">
                Mật khẩu mới <span className="text-destructive">*</span>
              </Label>
              <div className="relative">
                <Input
                  id="newPass"
                  type={showNewPass ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Tối thiểu 6 ký tự..."
                  className="h-10 rounded-xl bg-background pr-10 text-sm font-medium"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowNewPass(!showNewPass)}
                  className="absolute right-3 top-2.5 text-muted-foreground hover:text-foreground"
                >
                  {showNewPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>

              {/* Password strength mini bar */}
              {newPassword && (
                <div className="space-y-1 pt-1">
                  <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className={`h-full transition-all duration-300 ${
                        passScore === 1
                          ? 'w-1/3 bg-rose-500'
                          : passScore === 2
                            ? 'w-2/3 bg-amber-500'
                            : 'w-full bg-emerald-500'
                      }`}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-muted-foreground font-medium">
                    <span>Độ mạnh: {passScore === 1 ? 'Yếu' : passScore === 2 ? 'Khá' : 'Tốt'}</span>
                    <span>{newPassword.length}/6+ ký tự</span>
                  </div>
                </div>
              )}
            </div>

            {/* Xác nhận mật khẩu mới */}
            <div className="space-y-1.5">
              <Label htmlFor="confirmPass" className="text-xs font-bold text-foreground">
                Xác nhận mật khẩu mới <span className="text-destructive">*</span>
              </Label>
              <div className="relative">
                <Input
                  id="confirmPass"
                  type={showConfirmPass ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Nhập lại mật khẩu mới..."
                  className="h-10 rounded-xl bg-background pr-10 text-sm font-medium"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPass(!showConfirmPass)}
                  className="absolute right-3 top-2.5 text-muted-foreground hover:text-foreground"
                >
                  {showConfirmPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {confirmPassword && newPassword !== confirmPassword && (
                <p className="text-[11px] font-semibold text-destructive">
                  Mật khẩu xác nhận không khớp
                </p>
              )}
            </div>
          </CardContent>

          <CardFooter className="mt-auto border-t border-border/50 bg-muted/10 p-4 sm:px-6">
            <Button
              type="submit"
              disabled={
                changingPassword ||
                !currentPassword ||
                !newPassword ||
                newPassword !== confirmPassword ||
                newPassword.length < 6
              }
              className="ml-auto h-9 gap-1.5 rounded-xl bg-amber-600 px-5 text-xs font-bold text-white shadow-xs transition-all hover:bg-amber-700 hover:shadow-md disabled:opacity-50"
            >
              {changingPassword ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Check className="h-4 w-4" />
              )}
              Cập nhật mật khẩu
            </Button>
          </CardFooter>
        </form>
      </Card>

      {/* ── MODAL XÁC THỰC MẬT KHẨU KHI CẬP NHẬT THÔNG TIN CÁ NHÂN ── */}
      <Dialog open={confirmPasswordOpen} onOpenChange={setConfirmPasswordOpen}>
        <DialogContent className="max-w-md rounded-2xl border-border/80 p-6 shadow-xl">
          <DialogHeader>
            <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Lock className="h-5 w-5" />
            </div>
            <DialogTitle className="text-lg font-extrabold text-foreground">
              Xác thực mật khẩu hiện tại
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Để bảo mật tài khoản, vui lòng nhập mật khẩu hiện tại trước khi lưu các thay đổi thông tin cá nhân.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleConfirmSaveInfo} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label htmlFor="verifyPass" className="text-xs font-bold text-foreground">
                Mật khẩu hiện tại
              </Label>
              <Input
                id="verifyPass"
                type="password"
                autoFocus
                value={currentPasswordForInfo}
                onChange={(e) => setCurrentPasswordForInfo(e.target.value)}
                placeholder="Nhập mật khẩu của bạn..."
                className="h-10 rounded-xl bg-background text-sm font-medium"
                required
              />
            </div>

            <DialogFooter className="gap-2 pt-2 sm:gap-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => setConfirmPasswordOpen(false)}
                disabled={savingInfo}
                className="h-9 rounded-xl text-xs font-bold"
              >
                Hủy bỏ
              </Button>
              <Button
                type="submit"
                disabled={savingInfo || !currentPasswordForInfo}
                className="h-9 gap-1.5 rounded-xl px-5 text-xs font-bold shadow-xs"
              >
                {savingInfo && <Loader2 className="h-4 w-4 animate-spin" />}
                Xác nhận lưu
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
