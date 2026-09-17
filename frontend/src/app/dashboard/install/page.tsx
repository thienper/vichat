'use client';

import React, { useState, useEffect } from 'react';
import Topbar from '@/components/layout/Topbar';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import {
  Smartphone,
  Apple,
  Monitor,
  Download,
  Share,
  PlusSquare,
  CheckCircle2,
  Bell,
  Send,
  Sparkles,
  Loader2,
} from 'lucide-react';
import { usePushNotification } from '@/hooks/usePushNotification';
import toast from 'react-hot-toast';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export default function InstallAppPage() {
  const {
    isSubscribed,
    isStandalone,
    isIOS,
    isAndroid,
    subscribeUser,
    unsubscribeUser,
    sendTestPush,
    isLoading: pushLoading,
    isSendingTest,
  } = usePushNotification();

  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [platform, setPlatform] = useState<'ios' | 'android' | 'desktop'>('ios');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const handlePrompt = (e: Event) => {
        e.preventDefault();
        setInstallPrompt(e as BeforeInstallPromptEvent);
      };

      window.addEventListener('beforeinstallprompt', handlePrompt);

      if (
        window.matchMedia('(display-mode: standalone)').matches ||
        (window.navigator as unknown as { standalone?: boolean }).standalone === true
      ) {
        setIsInstalled(true);
      }

      // Auto detect user device
      const ua = window.navigator.userAgent.toLowerCase();
      if (/iphone|ipad|ipod/.test(ua)) {
        setPlatform('ios');
      } else if (/android/.test(ua)) {
        setPlatform('android');
      } else {
        setPlatform('desktop');
      }

      return () => window.removeEventListener('beforeinstallprompt', handlePrompt);
    }
  }, []);

  const handleInstallClick = async () => {
    if (installPrompt) {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        toast.success('Cài đặt VieChat thành công!');
        setIsInstalled(true);
        setInstallPrompt(null);
      }
    } else {
      if (isIOS) {
        toast('Vui lòng xem 3 bước hướng dẫn Safari bên dưới để thêm vào Màn hình chính.', {
          icon: '📱',
        });
      } else {
        toast('Bạn có thể cài đặt bằng cách nhấn biểu tượng Cài đặt trên thanh địa chỉ trình duyệt.');
      }
    }
  };

  const handleTogglePush = async (checked: boolean) => {
    if (checked) {
      await subscribeUser();
    } else {
      await unsubscribeUser();
    }
  };

  return (
    <>
      <Topbar title="Tải ứng dụng" />

      <div className="flex-1 overflow-y-auto bg-slate-50/50 dark:bg-slate-950/50 p-4 sm:p-6 lg:p-8">
        <div className="mx-auto w-full max-w-3xl space-y-6">
          {/* Main App Card */}
          <Card className="rounded-3xl border border-border/80 bg-card shadow-sm overflow-hidden">
            <CardContent className="p-6 sm:p-8">
              <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 text-center sm:text-left">
                {/* Logo */}
                <div className="w-20 h-20 sm:w-24 sm:h-24 flex items-center justify-center shrink-0">
                  <img
                    src="/images/logo-vichat-Photoroom.png"
                    alt="VieChat"
                    className="w-full h-full object-contain"
                  />
                </div>

                {/* Details */}
                <div className="flex-1 space-y-2">
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                    <h1 className="text-2xl font-bold text-foreground">VieChat Mobile & Desktop</h1>
                    <Badge variant="outline" className="text-xs">
                      PWA App
                    </Badge>
                  </div>

                  <p className="text-sm text-muted-foreground leading-relaxed">
                    Cài đặt ứng dụng trực tiếp lên điện thoại hoặc máy tính để nhận thông báo tin nhắn khách hàng tức thì mọi lúc mọi nơi.
                  </p>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 pt-3">
                    {isStandalone || isInstalled ? (
                      <Badge className="bg-emerald-600 text-white text-xs py-1.5 px-3 gap-1.5">
                        <CheckCircle2 className="w-4 h-4" />
                        Đã cài đặt trên thiết bị này
                      </Badge>
                    ) : (
                      <Button
                        onClick={handleInstallClick}
                        className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs gap-2 px-5 py-2.5 rounded-xl shadow-sm"
                      >
                        <Download className="w-4 h-4" />
                        Cài Đặt Ứng Dụng
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Web Push Notification Box */}
          <Card className="rounded-2xl border border-border/80 bg-card shadow-sm">
            <CardContent className="p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 w-full sm:w-auto">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${isSubscribed
                      ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                      : 'bg-primary/10 text-primary'
                    }`}
                >
                  <Bell className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-foreground">
                      Thông Báo Đẩy (Web Push)
                    </span>
                    <Badge
                      variant={isSubscribed ? 'default' : 'secondary'}
                      className={`text-[10px] px-2 py-0.5 ${isSubscribed ? 'bg-emerald-600 text-white' : ''
                        }`}
                    >
                      {isSubscribed ? 'Đang bật' : 'Chưa bật'}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Nhận chuông và rung báo khi có tin nhắn mới từ khách
                  </p>
                  {isIOS && !isStandalone && (
                    <p className="text-[11px] text-amber-600 dark:text-amber-400 mt-1 font-medium">
                      ⚠️ Trên iPhone/iPad: Cần thêm vào MH chính qua Safari và mở app từ icon màn hình để bật thông báo.
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
                {isSubscribed && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => sendTestPush('Khách hàng Zalo', 'Chào shop, mình muốn đặt hàng!')}
                    disabled={isSendingTest}
                    className="text-xs gap-1.5 h-9 rounded-xl"
                  >
                    {isSendingTest ? (
                      <Loader2 className="w-3.5 h-3.5 text-primary animate-spin" />
                    ) : (
                      <Send className="w-3.5 h-3.5 text-primary" />
                    )}
                    {isSendingTest ? 'Đang gửi...' : 'Gửi thử'}
                  </Button>
                )}
                <Switch
                  checked={isSubscribed}
                  disabled={pushLoading}
                  onCheckedChange={handleTogglePush}
                />
              </div>
            </CardContent>
          </Card>

          {/* Clean Step-by-Step Installation Guide */}
          <Card className="rounded-2xl border border-border/80 bg-card shadow-sm overflow-hidden">
            {/* Platform Filter */}
            <div className="flex border-b border-border/60 bg-muted/20 px-4 pt-3 gap-2">
              <button
                onClick={() => setPlatform('ios')}
                className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 ${platform === 'ios'
                    ? 'border-primary text-primary'
                    : 'border-transparent text-muted-foreground hover:text-foreground'
                  }`}
              >
                <Apple className="w-3.5 h-3.5" />
                iPhone / iPad
              </button>
              <button
                onClick={() => setPlatform('android')}
                className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 ${platform === 'android'
                    ? 'border-primary text-primary'
                    : 'border-transparent text-muted-foreground hover:text-foreground'
                  }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                Android
              </button>
              <button
                onClick={() => setPlatform('desktop')}
                className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 ${platform === 'desktop'
                    ? 'border-primary text-primary'
                    : 'border-transparent text-muted-foreground hover:text-foreground'
                  }`}
              >
                <Monitor className="w-3.5 h-3.5" />
                Máy tính (PC/Mac)
              </button>
            </div>

            <CardContent className="p-6">
              {/* iOS Guide */}
              {platform === 'ios' && (
                <div className="space-y-4">
                  <span className="text-xs font-bold text-foreground block">
                    Hướng dẫn cài đặt trên iPhone / iPad (Safari):
                  </span>
                  <div className="grid sm:grid-cols-3 gap-3">
                    <div className="p-4 rounded-xl bg-muted/40 border border-border/60 space-y-1.5">
                      <div className="w-7 h-7 rounded-lg bg-primary/10 text-primary font-bold flex items-center justify-center text-xs">
                        1
                      </div>
                      <p className="text-xs text-foreground">
                        Bấm nút <strong>Chia sẻ (Share)</strong> <Share className="inline-block w-3.5 h-3.5 text-primary mx-0.5" /> ở thanh dưới cùng Safari.
                      </p>
                    </div>

                    <div className="p-4 rounded-xl bg-muted/40 border border-border/60 space-y-1.5">
                      <div className="w-7 h-7 rounded-lg bg-primary/10 text-primary font-bold flex items-center justify-center text-xs">
                        2
                      </div>
                      <p className="text-xs text-foreground">
                        Chọn <strong>"Thêm vào Màn hình chính"</strong> <PlusSquare className="inline-block w-3.5 h-3.5 text-muted-foreground mx-0.5" />.
                      </p>
                    </div>

                    <div className="p-4 rounded-xl bg-muted/40 border border-border/60 space-y-1.5">
                      <div className="w-7 h-7 rounded-lg bg-primary/10 text-primary font-bold flex items-center justify-center text-xs">
                        3
                      </div>
                      <p className="text-xs text-foreground">
                        Nhấn <strong>Thêm</strong> và mở icon từ màn hình chính để dùng app.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Android Guide */}
              {platform === 'android' && (
                <div className="space-y-4">
                  <span className="text-xs font-bold text-foreground block">
                    Hướng dẫn cài đặt trên Android (Chrome / Cốc Cốc):
                  </span>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div className="p-4 rounded-xl bg-muted/40 border border-border/60 space-y-1.5">
                      <div className="w-7 h-7 rounded-lg bg-primary/10 text-primary font-bold flex items-center justify-center text-xs">
                        1
                      </div>
                      <p className="text-xs text-foreground">
                        Nhấn nút <strong>"Cài Đặt Ứng Dụng"</strong> ở phía trên hoặc mở menu <strong>3 dấu chấm (⋮)</strong> của Chrome.
                      </p>
                    </div>

                    <div className="p-4 rounded-xl bg-muted/40 border border-border/60 space-y-1.5">
                      <div className="w-7 h-7 rounded-lg bg-primary/10 text-primary font-bold flex items-center justify-center text-xs">
                        2
                      </div>
                      <p className="text-xs text-foreground">
                        Chọn <strong>"Cài đặt ứng dụng"</strong> hoặc <strong>"Thêm vào Màn hình chính"</strong> và xác nhận.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Desktop Guide */}
              {platform === 'desktop' && (
                <div className="space-y-4">
                  <span className="text-xs font-bold text-foreground block">
                    Hướng dẫn cài đặt trên Máy tính (Chrome / Edge):
                  </span>
                  <div className="p-4 rounded-xl bg-muted/40 border border-border/60 flex items-start gap-3">
                    <div className="w-7 h-7 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5">
                      <Download className="w-4 h-4" />
                    </div>
                    <p className="text-xs text-foreground leading-relaxed">
                      Trên thanh địa chỉ URL của Chrome hoặc Edge, nhấn vào biểu tượng <strong>Cài đặt (Mũi tên tải xuống)</strong> để cài VieChat thành ứng dụng độc lập trên máy tính.
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
