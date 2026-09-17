'use client';

import React, { useState, useEffect } from 'react';
import {
  Bell,
  Volume2,
  VolumeX,
  Play,
  Moon,
  Clock,
  Laptop,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Sparkles,
  MessageSquare,
  ShieldAlert,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import toast from 'react-hot-toast';
import {
  NotificationSoundSettings,
  DEFAULT_SOUND_SETTINGS,
  getNotificationSoundSettings,
  saveNotificationSoundSettings,
  testNotificationSound,
  isDndActiveNow,
} from '@/lib/sound';

import { usePushNotification } from '@/hooks/usePushNotification';
import { Send, Smartphone, Loader2 } from 'lucide-react';

interface NotificationSettingsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export default function NotificationSettingsModal({
  open,
  onOpenChange,
}: NotificationSettingsModalProps) {
  const [settings, setSettings] = useState<NotificationSoundSettings>(DEFAULT_SOUND_SETTINGS);
  const [isPlayingMessage, setIsPlayingMessage] = useState(false);
  const [isPlayingSystem, setIsPlayingSystem] = useState(false);

  const {
    isSubscribed,
    permission: pushPermission,
    isLoading: isPushLoading,
    subscribeUser,
    unsubscribeUser,
    sendTestPush,
    isSendingTest,
  } = usePushNotification();

  // Load settings when modal opens
  useEffect(() => {
    if (open) {
      setSettings(getNotificationSoundSettings());
    }
  }, [open]);

  // Handle Save
  const handleSave = () => {
    saveNotificationSoundSettings(settings);
    toast.success('Đã lưu cấu hình âm thanh & thông báo thành công!');
    onOpenChange(false);
  };

  // Reset to default
  const handleReset = () => {
    setSettings(DEFAULT_SOUND_SETTINGS);
    saveNotificationSoundSettings(DEFAULT_SOUND_SETTINGS);
    toast('Đã khôi phục cài đặt mặc định');
  };

  // Test sound triggers
  const handleTestMessageSound = () => {
    setIsPlayingMessage(true);
    testNotificationSound('message', settings.messageVolume);
    setTimeout(() => setIsPlayingMessage(false), 800);
  };

  const handleTestSystemSound = () => {
    setIsPlayingSystem(true);
    testNotificationSound('system', settings.systemVolume);
    setTimeout(() => setIsPlayingSystem(false), 800);
  };

  // Request Web Push Subscription (VAPID)
  const handleToggleDesktopPush = async (enabled: boolean) => {
    if (enabled) {
      const ok = await subscribeUser();
      if (ok) {
        setSettings((prev) => ({ ...prev, desktopPushEnabled: true }));
      }
    } else {
      await unsubscribeUser();
      setSettings((prev) => ({ ...prev, desktopPushEnabled: false }));
    }
  };

  const isDndActive = isDndActiveNow(settings);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg p-0 overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl rounded-2xl">
        {/* Modal Header */}
        <DialogHeader className="p-5 pb-4 bg-gradient-to-r from-primary-500/10 via-indigo-500/5 to-transparent dark:from-primary-950/30 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary-500 text-white flex items-center justify-center shadow-md shadow-primary-500/20">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <DialogTitle className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                Cài đặt Âm thanh & Thông báo
                <Sparkles className="w-4 h-4 text-amber-500" />
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Tùy chỉnh thông báo tin nhắn khách hàng, chuông hệ thống và chế độ không làm phiền
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Modal Body */}
        <div className="p-5 space-y-5 max-h-[70vh] overflow-y-auto">
          {/* Master Sound Toggle */}
          <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60">
            <div className="flex items-center gap-3">
              {settings.soundEnabled ? (
                <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <Volume2 className="w-4 h-4" />
                </div>
              ) : (
                <div className="w-8 h-8 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                  <VolumeX className="w-4 h-4" />
                </div>
              )}
              <div>
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                  Bật âm thanh toàn hệ thống
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                  Bật hoặc tắt tất cả âm thanh thông báo của ViChat
                </span>
              </div>
            </div>
            <Switch
              checked={settings.soundEnabled}
              onCheckedChange={(val) => setSettings((prev) => ({ ...prev, soundEnabled: val }))}
            />
          </div>

          {/* Section 1: Customer Message Sounds */}
          <div className="space-y-3 p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  Tin nhắn khách hàng
                </span>
              </div>
              <Switch
                checked={settings.messageSoundEnabled && settings.soundEnabled}
                disabled={!settings.soundEnabled}
                onCheckedChange={(val) =>
                  setSettings((prev) => ({ ...prev, messageSoundEnabled: val }))
                }
              />
            </div>

            {/* Smart Mute When in Inbox Option */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                    Tắt chuông khi đang mở Hộp thư
                  </span>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed mt-0.5">
                    Khi bạn đang ở trang Hộp thư và đang nhìn vào màn hình, chuông tin nhắn sẽ tắt để tránh khó chịu khi chat trực tiếp. Khi bạn chuyển sang trang khác hoặc ẩn tab trình duyệt, chuông sẽ tự động phát lại.
                  </p>
                </div>
                <Switch
                  checked={settings.muteMessageWhenInInbox}
                  disabled={!settings.soundEnabled || !settings.messageSoundEnabled}
                  onCheckedChange={(val) =>
                    setSettings((prev) => ({ ...prev, muteMessageWhenInInbox: val }))
                  }
                />
              </div>

              {/* Volume & Test */}
              <div className="flex items-center justify-between pt-2">
                <div className="flex items-center gap-2 flex-1 max-w-[200px]">
                  <Volume2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <input
                    type="range"
                    min="0.1"
                    max="1"
                    step="0.05"
                    value={settings.messageVolume}
                    disabled={!settings.soundEnabled || !settings.messageSoundEnabled}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        messageVolume: parseFloat(e.target.value),
                      }))
                    }
                    className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-primary-600 disabled:opacity-40"
                  />
                  <span className="text-[10px] font-mono text-slate-500 w-7 text-right">
                    {Math.round(settings.messageVolume * 100)}%
                  </span>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleTestMessageSound}
                  disabled={!settings.soundEnabled || !settings.messageSoundEnabled}
                  className="h-7 text-[11px] font-semibold gap-1 px-2.5 rounded-lg border-slate-200 dark:border-slate-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 hover:text-emerald-600"
                >
                  <Play className={`w-3 h-3 ${isPlayingMessage ? 'text-emerald-500 animate-pulse' : ''}`} />
                  <span>Nghe thử</span>
                </Button>
              </div>
            </div>
          </div>

          {/* Section 2: System & Ticket Sounds */}
          <div className="space-y-3 p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <div>
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100 block">
                    Thông báo hệ thống & Cảnh báo
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 block">
                    Phản hồi ticket, phân công hội thoại, cảnh báo ngắt kết nối kênh
                  </span>
                </div>
              </div>
              <Switch
                checked={settings.systemSoundEnabled && settings.soundEnabled}
                disabled={!settings.soundEnabled}
                onCheckedChange={(val) =>
                  setSettings((prev) => ({ ...prev, systemSoundEnabled: val }))
                }
              />
            </div>

            {/* Volume & Test */}
            <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2 flex-1 max-w-[200px]">
                <Volume2 className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <input
                  type="range"
                  min="0.1"
                  max="1"
                  step="0.05"
                  value={settings.systemVolume}
                  disabled={!settings.soundEnabled || !settings.systemSoundEnabled}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      systemVolume: parseFloat(e.target.value),
                    }))
                  }
                  className="w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-primary-600 disabled:opacity-40"
                />
                <span className="text-[10px] font-mono text-slate-500 w-7 text-right">
                  {Math.round(settings.systemVolume * 100)}%
                </span>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleTestSystemSound}
                disabled={!settings.soundEnabled || !settings.systemSoundEnabled}
                className="h-7 text-[11px] font-semibold gap-1 px-2.5 rounded-lg border-slate-200 dark:border-slate-700 hover:bg-indigo-50 dark:hover:bg-indigo-950/30 hover:text-indigo-600"
              >
                <Play className={`w-3 h-3 ${isPlayingSystem ? 'text-indigo-500 animate-pulse' : ''}`} />
                <span>Nghe thử</span>
              </Button>
            </div>
          </div>

          {/* Section 3: Quiet Hours (Do Not Disturb) */}
          <div className="space-y-3 p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Moon className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                <div>
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                    Chế độ Không làm phiền (Hẹn giờ tắt âm)
                    {isDndActive && (
                      <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200 text-[10px] px-1.5 py-0 font-normal">
                        🌙 Đang im lặng
                      </Badge>
                    )}
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 block">
                    Tự động tắt mọi chuông thông báo trong khoảng thời gian nghỉ ngơi
                  </span>
                </div>
              </div>
              <Switch
                checked={settings.dndEnabled}
                disabled={!settings.soundEnabled}
                onCheckedChange={(val) => setSettings((prev) => ({ ...prev, dndEnabled: val }))}
              />
            </div>

            {settings.dndEnabled && (
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400 flex items-center gap-1 mb-1">
                    <Clock className="w-3 h-3 text-slate-400" /> Bắt đầu im lặng:
                  </label>
                  <input
                    type="time"
                    value={settings.dndStartTime}
                    onChange={(e) =>
                      setSettings((prev) => ({ ...prev, dndStartTime: e.target.value }))
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 outline-none focus:border-primary-500"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-medium text-slate-600 dark:text-slate-400 flex items-center gap-1 mb-1">
                    <Clock className="w-3 h-3 text-slate-400" /> Kết thúc im lặng:
                  </label>
                  <input
                    type="time"
                    value={settings.dndEndTime}
                    onChange={(e) =>
                      setSettings((prev) => ({ ...prev, dndEndTime: e.target.value }))
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 outline-none focus:border-primary-500"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Section 4: Web Desktop & Mobile Push Notification (VAPID) */}
          <div className="space-y-3 p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                  <Laptop className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                    Thông báo đẩy Web Push (VAPID)
                    {isSubscribed && (
                      <Badge variant="outline" className="bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 text-[10px] px-1.5 py-0">
                        Đang hoạt động
                      </Badge>
                    )}
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                    Nhận thông báo nổi, rung chuông kể cả khi bạn đã đóng hoặc chuyển tab
                  </span>
                </div>
              </div>
              <Switch
                checked={isSubscribed}
                disabled={isPushLoading}
                onCheckedChange={handleToggleDesktopPush}
              />
            </div>

            {isSubscribed && (
              <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                <span className="text-[11px] text-slate-500">
                  Kiểm tra xem thiết bị của bạn có nhận được thông báo không:
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => sendTestPush()}
                  disabled={isSendingTest}
                  className="h-7 text-[11px] font-semibold gap-1 px-2.5 rounded-lg border-slate-200 dark:border-slate-700 hover:bg-blue-50 dark:hover:bg-blue-950/30 hover:text-blue-600"
                >
                  {isSendingTest ? (
                    <Loader2 className="w-3 h-3 text-blue-500 animate-spin" />
                  ) : (
                    <Send className="w-3 h-3 text-blue-500" />
                  )}
                  <span>{isSendingTest ? 'Đang gửi...' : 'Gửi thử Push'}</span>
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <DialogFooter className="px-6 py-4 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between sm:justify-between w-full">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleReset}
            className="text-xs text-slate-500 hover:text-slate-700 dark:text-slate-400 gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Mặc định</span>
          </Button>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="text-xs"
            >
              Hủy
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleSave}
              className="text-xs font-bold bg-primary-600 hover:bg-primary-700 text-white shadow-xs"
            >
              Lưu cài đặt
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
