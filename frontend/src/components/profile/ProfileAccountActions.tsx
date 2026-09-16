'use client';

import { FormEvent, useEffect, useState } from 'react';
import { KeyRound, Loader2, Pencil } from 'lucide-react';
import toast from 'react-hot-toast';
import { AuthService, UserProfile } from '@/services/auth.service';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface ProfileAccountActionsProps {
  displayName: string;
  phone?: string | null;
  onProfileUpdated: (profile: UserProfile) => void;
}

export function ProfileAccountActions({
  displayName,
  phone,
  onProfileUpdated,
}: ProfileAccountActionsProps) {
  const [profileOpen, setProfileOpen] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);

  // Profile Form State
  const [name, setName] = useState(displayName);
  const [phoneNumber, setPhoneNumber] = useState(phone ?? '');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Password Change Form State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);

  useEffect(() => {
    setName(displayName);
    setPhoneNumber(phone ?? '');
  }, [displayName, phone]);

  const closeProfile = (): void => {
    if (submitting) return;
    setPassword('');
    setProfileOpen(false);
  };

  const closePasswordDialog = (): void => {
    if (changingPassword) return;
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setPasswordOpen(false);
  };

  const handleProfileSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (!name.trim() || !password) {
      toast.error('Vui lòng nhập tên hiển thị và mật khẩu hiện tại');
      return;
    }

    setSubmitting(true);
    try {
      const profile = await AuthService.updateProfile({
        displayName: name.trim(),
        phone: phoneNumber.trim(),
        currentPassword: password,
      });
      onProfileUpdated(profile);
      toast.success('Đã cập nhật thông tin cá nhân');
      setPassword('');
      setProfileOpen(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Không thể cập nhật thông tin');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePasswordSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (!currentPassword || !newPassword || !confirmPassword) {
      toast.error('Vui lòng nhập đầy đủ các trường mật khẩu');
      return;
    }

    if (newPassword.length < 6) {
      toast.error('Mật khẩu mới phải có ít nhất 6 ký tự');
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error('Mật khẩu xác nhận không khớp');
      return;
    }

    if (newPassword === currentPassword) {
      toast.error('Mật khẩu mới không được trùng với mật khẩu hiện tại');
      return;
    }

    setChangingPassword(true);
    try {
      await AuthService.changePassword({
        currentPassword,
        newPassword,
      });
      toast.success('Đã đổi mật khẩu thành công');
      closePasswordDialog();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Không thể đổi mật khẩu');
    } finally {
      setChangingPassword(false);
    }
  };

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" size="sm" onClick={() => setProfileOpen(true)}>
          <Pencil className="h-3.5 w-3.5" />
          Chỉnh sửa hồ sơ
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={() => setPasswordOpen(true)}>
          <KeyRound className="h-3.5 w-3.5 text-amber-500" />
          Đổi mật khẩu
        </Button>
      </div>

      {/* Modal Chỉnh sửa hồ sơ */}
      <Dialog open={profileOpen} onOpenChange={(open) => (open ? setProfileOpen(true) : closeProfile())}>
        <DialogContent className="max-w-md p-0" showCloseButton={!submitting}>
          <DialogHeader className="p-5 pb-0">
            <DialogTitle>Chỉnh sửa thông tin cá nhân</DialogTitle>
            <DialogDescription>Mỗi lần lưu đều cần mật khẩu hiện tại để xác thực.</DialogDescription>
          </DialogHeader>
          <form className="space-y-4 p-5" onSubmit={handleProfileSubmit}>
            <div className="space-y-2">
              <Label htmlFor="profile-display-name">Tên hiển thị</Label>
              <Input id="profile-display-name" value={name} maxLength={120} onChange={(event) => setName(event.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="profile-phone">Số điện thoại</Label>
              <Input id="profile-phone" value={phoneNumber} inputMode="tel" onChange={(event) => setPhoneNumber(event.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="profile-password">Mật khẩu hiện tại</Label>
              <Input id="profile-password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={closeProfile} disabled={submitting}>Hủy</Button>
              <Button type="submit" disabled={submitting}>
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Lưu thay đổi
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal Đổi mật khẩu */}
      <Dialog open={passwordOpen} onOpenChange={(open) => (open ? setPasswordOpen(true) : closePasswordDialog())}>
        <DialogContent className="max-w-md p-0" showCloseButton={!changingPassword}>
          <DialogHeader className="p-5 pb-0">
            <DialogTitle className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-amber-500" />
              Đổi mật khẩu tài khoản
            </DialogTitle>
            <DialogDescription>
              Nhập mật khẩu hiện tại và mật khẩu mới (tối thiểu 6 ký tự) để cập nhật.
            </DialogDescription>
          </DialogHeader>
          <form className="space-y-4 p-5" onSubmit={handlePasswordSubmit}>
            <div className="space-y-2">
              <Label htmlFor="current-pwd">Mật khẩu hiện tại</Label>
              <Input
                id="current-pwd"
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                placeholder="Nhập mật khẩu hiện tại"
                onChange={(event) => setCurrentPassword(event.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="new-pwd">Mật khẩu mới</Label>
              <Input
                id="new-pwd"
                type="password"
                autoComplete="new-password"
                value={newPassword}
                placeholder="Tối thiểu 6 ký tự"
                onChange={(event) => setNewPassword(event.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm-pwd">Xác nhận mật khẩu mới</Label>
              <Input
                id="confirm-pwd"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                placeholder="Nhập lại mật khẩu mới"
                onChange={(event) => setConfirmPassword(event.target.value)}
                required
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={closePasswordDialog} disabled={changingPassword}>
                Hủy
              </Button>
              <Button type="submit" disabled={changingPassword} className="bg-primary hover:bg-primary/90">
                {changingPassword && <Loader2 className="h-4 w-4 animate-spin" />}
                Xác nhận đổi mật khẩu
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
