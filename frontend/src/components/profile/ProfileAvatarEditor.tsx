'use client';

import { ChangeEvent, useRef, useState } from 'react';
import { Camera, Loader2, Trash2 } from 'lucide-react';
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
  const avatarText = displayName.charAt(0).toUpperCase();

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
      toast.success('Đã cập nhật avatar');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Không thể cập nhật avatar');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (): Promise<void> => {
    setDeleting(true);
    try {
      const profile = await AuthService.deleteAvatar();
      onProfileUpdated(profile);
      toast.success('Đã xóa avatar');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Không thể xóa avatar');
    } finally {
      setDeleting(false);
    }
  };

  const busy = uploading || deleting;

  return (
    <div className="group relative shrink-0">
      <Avatar className="h-16 w-16 ring-4 ring-primary/10 sm:h-20 sm:w-20">
        {avatarUrl && <AvatarImage src={avatarUrl} alt={displayName} />}
        <AvatarFallback className="bg-primary text-xl font-extrabold text-primary-foreground sm:text-2xl">
          {avatarText}
        </AvatarFallback>
      </Avatar>

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_AVATAR_TYPES.join(',')}
        className="sr-only"
        onChange={handleFileChange}
      />
      <div className="pointer-events-auto absolute inset-0 flex items-center justify-center rounded-full bg-slate-950/60 opacity-100 transition-opacity sm:pointer-events-none sm:opacity-0 sm:group-hover:pointer-events-auto sm:group-hover:opacity-100 sm:group-focus-within:pointer-events-auto sm:group-focus-within:opacity-100">
        {busy ? (
          <Loader2 className="h-5 w-5 animate-spin text-white" aria-label="Đang cập nhật avatar" />
        ) : (
          <div className="flex items-center gap-1">
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              className="h-8 w-8 rounded-full text-white hover:bg-white/20 hover:text-white"
              title="Đổi avatar"
              aria-label="Đổi avatar"
              onClick={() => inputRef.current?.click()}
            >
              <Camera className="h-4 w-4" />
            </Button>
            {hasManagedAvatar && (
              <Button
                type="button"
                size="icon-sm"
                variant="ghost"
                className="h-8 w-8 rounded-full text-white hover:bg-destructive/80 hover:text-white"
                title="Xóa avatar"
                aria-label="Xóa avatar"
                onClick={handleDelete}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
