'use client';

import { ChangeEvent, useRef, useState } from 'react';
import { Camera, Loader2, Trash2, UploadCloud } from 'lucide-react';
import toast from 'react-hot-toast';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { AuthService, UserProfile } from '@/services/auth.service';

interface ProfileAvatarEditorProps {
  avatarUrl?: string | null;
  displayName: string;
  hasManagedAvatar: boolean;
  onProfileUpdated: (profile: UserProfile) => void;
}

const ACCEPTED_AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
const MAX_AVATAR_SIZE_BYTES = 5 * 1024 * 1024;

export function ProfileAvatarEditor({
  avatarUrl,
  displayName,
  hasManagedAvatar,
  onProfileUpdated,
}: ProfileAvatarEditorProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const avatarText = (displayName || 'U').charAt(0).toUpperCase();

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>): Promise<void> => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (!ACCEPTED_AVATAR_TYPES.includes(file.type) || file.size > MAX_AVATAR_SIZE_BYTES) {
      toast.error('Chỉ hỗ trợ ảnh JPG, PNG, GIF hoặc WebP, tối đa 5MB');
      return;
    }

    setUploading(true);
    try {
      const profile = await AuthService.uploadAvatar(file);
      onProfileUpdated(profile);
      toast.success('Đã cập nhật ảnh đại diện');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Không thể cập nhật ảnh đại diện');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (): Promise<void> => {
    setDeleting(true);
    try {
      const profile = await AuthService.deleteAvatar();
      onProfileUpdated(profile);
      toast.success('Đã xóa ảnh đại diện');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Không thể xóa ảnh đại diện');
    } finally {
      setDeleting(false);
    }
  };

  const busy = uploading || deleting;

  return (
    <div className="group relative shrink-0">
      {/* Avatar Display */}
      <div className="relative">
        <Avatar className="h-20 w-20 rounded-2xl border-2 border-background shadow-md ring-4 ring-primary/15 transition-all duration-200 group-hover:ring-primary/30 sm:h-24 sm:w-24">
          {avatarUrl && (
            <AvatarImage src={avatarUrl} alt={displayName} className="rounded-2xl object-cover" />
          )}
          <AvatarFallback className="rounded-2xl bg-gradient-to-br from-primary/90 to-primary text-2xl font-black text-primary-foreground shadow-inner sm:text-3xl">
            {avatarText}
          </AvatarFallback>
        </Avatar>

        {/* Floating Quick Action Badge */}
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-xl border-2 border-background bg-primary text-primary-foreground shadow-md transition-all duration-200 hover:scale-105 hover:bg-primary/90 focus:outline-hidden focus:ring-2 focus:ring-primary focus:ring-offset-2 disabled:opacity-50"
          title="Tải ảnh mới"
          aria-label="Tải ảnh mới"
        >
          {busy ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Camera className="h-4 w-4" />
          )}
        </button>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_AVATAR_TYPES.join(',')}
        className="sr-only"
        onChange={handleFileChange}
      />

      {/* Hover Menu / Delete Button if managed */}
      {hasManagedAvatar && (
        <div className="absolute -top-1 -right-1 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
          <Button
            type="button"
            size="icon"
            variant="destructive"
            className="h-6 w-6 rounded-lg shadow-md"
            title="Xóa ảnh tùy chỉnh"
            aria-label="Xóa ảnh tùy chỉnh"
            disabled={busy}
            onClick={handleDelete}
          >
            <Trash2 className="h-3 w-3" />
          </Button>
        </div>
      )}
    </div>
  );
}
