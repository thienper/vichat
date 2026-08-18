'use client';

import React, { useState, useEffect } from 'react';
import Topbar from '@/components/layout/Topbar';
import toast from 'react-hot-toast';
import { YouTubeService, YouTubeChannel, YouTubeVideo } from '@/services/youtube.service';
import {
  PlayCircle, Upload, Calendar, Settings, Sparkles, Trash2, Plus,
  AlertTriangle, Info, HelpCircle, Check, X, Shield, Lock, ExternalLink, Send,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';

export default function YouTubePage() {
  const [activeTab, setActiveTab] = useState<'upload' | 'queue' | 'settings'>('upload');
  const [channels, setChannels] = useState<YouTubeChannel[]>([]);
  const [videos, setVideos] = useState<YouTubeVideo[]>([]);
  const [loading, setLoading] = useState(true);

  // Form States
  const [selectedChannelId, setSelectedChannelId] = useState('none');
  const [aiPrompt, setAiPrompt] = useState('');
  const [videoTitle, setVideoTitle] = useState('');
  const [videoDescription, setVideoDescription] = useState('');
  const [videoTags, setVideoTags] = useState('khoá cửa, két sắt, ...');
  const [privacyStatus, setPrivacyStatus] = useState('public');
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [scheduleTime, setScheduleTime] = useState('');
  const [generatingAi, setGeneratingAi] = useState(false);

  // Connect Modal State
  const [isConnectModalOpen, setIsConnectModalOpen] = useState(false);
  const [clientIdInput, setClientIdInput] = useState('281128295747-3fmadLv8pg.apps.googleusercontent.com');
  const [clientSecretInput, setClientSecretInput] = useState('GOCSPX-xxxxxxxxxxxxx');
  const [connecting, setConnecting] = useState(false);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const chans = await YouTubeService.getChannels();
        const vids = await YouTubeService.getVideos();
        setChannels(chans);
        setVideos(vids);
      } catch (err) {
        console.error('Failed to load YouTube data', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const handleGenerateAi = () => {
    if (!aiPrompt.trim()) return;
    setGeneratingAi(true);
    setTimeout(() => {
      setVideoTitle(`[Review] ${aiPrompt.slice(0, 60)} - Hàng Chính Hãng Premium`);
      setVideoDescription(
        `📌 ${aiPrompt}\n\n📍 Địa chỉ: 123 Nguyễn Trãi, Q1, TP.HCM\n☎ Hotline: 0900 123 456\n🌐 Website: shop-cua-ban.com\n\n#khoacua #ketsat #review`,
      );
      setGeneratingAi(false);
      toast.success('Đã tạo nội dung bằng AI');
    }, 600);
  };

  const handleConnectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setConnecting(true);
    try {
      await YouTubeService.connectChannel({
        clientId: clientIdInput,
        clientSecret: clientSecretInput,
      });

      const mockChannel: YouTubeChannel = {
        id: 'chan-' + Date.now(),
        name: 'Trang của Thiện - Official Channel',
        channelId: 'UC1251875854666747',
        clientId: clientIdInput,
        clientSecret: '••••••••••••',
        status: 'connected',
      };
      setChannels([mockChannel, ...channels]);
      setIsConnectModalOpen(false);
      toast.success('Đã kết nối thành công kênh YouTube!');
    } catch (err) {
      toast.error('Không thể kết nối');
    } finally {
      setConnecting(false);
    }
  };

  return (
    <>
      <Topbar title="Đăng YouTube" />
      <div className="flex-1 overflow-y-auto p-6 space-y-6 select-none bg-background text-foreground transition-colors duration-200">
        {/* Navigation Sub-Tabs */}
        <div className="flex items-center gap-2 border-b border-border pb-3">
          <Button
            variant={activeTab === 'upload' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setActiveTab('upload')}
            className="text-xs font-semibold gap-1.5"
          >
            <Upload className="w-4 h-4" /> Đăng video
          </Button>

          <Button
            variant={activeTab === 'queue' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setActiveTab('queue')}
            className="text-xs font-semibold gap-1.5"
          >
            <Calendar className="w-4 h-4" /> Lịch &amp; Video gần đây
          </Button>

          <Button
            variant={activeTab === 'settings' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setActiveTab('settings')}
            className="text-xs font-semibold gap-1.5"
          >
            <Settings className="w-4 h-4" /> Cấu hình kết nối
          </Button>
        </div>

        {/* TAB 1: ĐĂNG VIDEO */}
        {activeTab === 'upload' && (
          <div className="space-y-5">
            <Card className="border-border bg-card shadow-xs">
              <CardHeader className="pb-3 border-b border-border">
                <CardTitle className="text-base font-semibold">Tải video lên YouTube</CardTitle>
              </CardHeader>

              <CardContent className="p-6 space-y-5">
                {channels.length === 0 && (
                  <div className="p-3.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 text-xs flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>Chưa kết nối kênh YouTube nào.</span>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setActiveTab('settings')}
                      className="text-xs text-primary font-semibold h-7"
                    >
                      Kết nối ngay
                    </Button>
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Kênh YouTube</Label>
                  <Select value={selectedChannelId} onValueChange={setSelectedChannelId}>
                    <SelectTrigger className="text-xs h-9">
                      <SelectValue placeholder="— Chọn kênh YouTube —" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none" className="text-xs">— Chọn kênh YouTube —</SelectItem>
                      {channels.map((chan) => (
                        <SelectItem key={chan.id} value={chan.id} className="text-xs">
                          {chan.name} ({chan.channelId})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* AI Generator Box */}
                <div className="p-4 rounded-xl border border-border bg-muted/20 space-y-3">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-primary">
                    <Sparkles className="w-4 h-4" />
                    <span>Dùng AI viết nội dung</span>
                  </div>

                  <Textarea
                    rows={2}
                    value={aiPrompt}
                    onChange={(e) => setAiPrompt(e.target.value)}
                    placeholder="Ví dụ: Bàn giao két sắt Việt Tiệp cho khách ở Q7, khóa vân tay..."
                    className="text-xs"
                  />

                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      onClick={handleGenerateAi}
                      disabled={generatingAi}
                      className="text-xs font-medium gap-1.5"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{generatingAi ? 'Đang viết...' : 'Tạo bằng AI'}</span>
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setAiPrompt('');
                        setVideoTitle('');
                        setVideoDescription('');
                      }}
                      className="text-xs"
                    >
                      Xóa nội dung
                    </Button>
                  </div>
                </div>

                {/* Title & Description */}
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Tiêu đề *</Label>
                    <Input
                      required
                      maxLength={100}
                      value={videoTitle}
                      onChange={(e) => setVideoTitle(e.target.value)}
                      placeholder="Tiêu đề video"
                      className="text-xs h-9 font-medium"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <Label className="font-medium">Mô tả</Label>
                      <span className="text-muted-foreground">{videoDescription.length}/5000</span>
                    </div>
                    <Textarea
                      rows={4}
                      value={videoDescription}
                      onChange={(e) => setVideoDescription(e.target.value)}
                      className="text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-medium">Tags (cách nhau dấu phẩy)</Label>
                      <Input
                        value={videoTags}
                        onChange={(e) => setVideoTags(e.target.value)}
                        className="text-xs h-9"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-medium">Chế độ hiển thị</Label>
                      <Select value={privacyStatus} onValueChange={setPrivacyStatus}>
                        <SelectTrigger className="text-xs h-9">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="public" className="text-xs">Công khai (Public)</SelectItem>
                          <SelectItem value="private" className="text-xs">Riêng tư (Private)</SelectItem>
                          <SelectItem value="unlisted" className="text-xs">Không công khai (Unlisted)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">File video (tối đa 200MB)</Label>
                    <Input
                      type="file"
                      accept="video/*"
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          setVideoFile(e.target.files[0]);
                        }
                      }}
                      className="text-xs cursor-pointer"
                    />
                  </div>

                  <div className="flex justify-end pt-2 border-t border-border">
                    <Button
                      onClick={() => toast.success('Đã gửi video đăng lên YouTube')}
                      size="sm"
                      className="text-xs font-semibold gap-1.5"
                    >
                      <Send className="w-4 h-4" /> Đăng video
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* TAB 2: LỊCH & VIDEO GẦN ĐÂY */}
        {activeTab === 'queue' && (
          <div className="space-y-5">
            <Card className="border-border bg-card shadow-xs">
              <CardHeader className="pb-3 border-b border-border">
                <CardTitle className="text-sm font-semibold">Video gần đây</CardTitle>
              </CardHeader>
              <CardContent className="p-12 text-center text-xs text-muted-foreground">
                Chưa có video nào gần đây.
              </CardContent>
            </Card>
          </div>
        )}

        {/* TAB 3: CẤU HÌNH KẾT NỐI */}
        {activeTab === 'settings' && (
          <div className="space-y-5">
            <Card className="border-border bg-card shadow-xs">
              <CardHeader className="pb-3 border-b border-border flex flex-row items-center justify-between">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <PlayCircle className="w-4 h-4 text-red-500" /> Kênh YouTube ({channels.length})
                </CardTitle>
                <Button
                  size="sm"
                  onClick={() => setIsConnectModalOpen(true)}
                  className="text-xs font-semibold gap-1.5"
                >
                  <Plus className="w-4 h-4" /> Kết nối kênh YouTube
                </Button>
              </CardHeader>

              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-b border-border bg-muted/40">
                        <TableHead className="text-xs font-semibold uppercase px-4 py-2.5">TÊN KÊNH</TableHead>
                        <TableHead className="text-xs font-semibold uppercase px-4 py-2.5">CHANNEL ID</TableHead>
                        <TableHead className="text-xs font-semibold uppercase px-4 py-2.5">TRẠNG THÁI</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {channels.length > 0 ? (
                        channels.map((chan) => (
                          <TableRow key={chan.id} className="hover:bg-muted/40 text-xs">
                            <TableCell className="px-4 py-3 font-semibold text-foreground">{chan.name}</TableCell>
                            <TableCell className="px-4 py-3 font-mono text-primary">{chan.channelId}</TableCell>
                            <TableCell className="px-4 py-3">
                              <Badge variant="outline" className="border-emerald-500/30 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 text-[10px]">
                                Đã kết nối
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell colSpan={3} className="py-10 text-center text-xs text-muted-foreground">
                            Chưa có kênh nào được kết nối.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>

      {/* Connect Modal */}
      <Dialog open={isConnectModalOpen} onOpenChange={setIsConnectModalOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold flex items-center gap-2">
              <PlayCircle className="w-5 h-5 text-red-500" />
              <span>Kết nối kênh YouTube</span>
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleConnectSubmit} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Google Client ID *</Label>
              <Input
                required
                value={clientIdInput}
                onChange={(e) => setClientIdInput(e.target.value)}
                className="text-xs font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Google Client Secret *</Label>
              <Input
                required
                type="password"
                value={clientSecretInput}
                onChange={(e) => setClientSecretInput(e.target.value)}
                className="text-xs font-mono"
              />
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsConnectModalOpen(false)}
                className="text-xs"
              >
                Hủy
              </Button>
              <Button type="submit" size="sm" disabled={connecting} className="text-xs">
                {connecting ? 'Đang kết nối...' : 'Xác nhận kết nối'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
