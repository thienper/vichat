'use client';

import React, { useState, useEffect } from 'react';
import Topbar from '@/components/layout/Topbar';
import toast from 'react-hot-toast';
import { FacebookService, FacebookPageConfig, FacebookPost } from '@/services/facebook.service';
import {
  Send, Calendar, Settings, Sparkles, Plus, Image as ImageIcon,
  Clock, Shield, Bot, Check, AlertTriangle, Layers, Globe, Package,
  Edit3, Trash2, Save, FileText, CheckCircle2, ChevronDown, RefreshCw,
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

export default function FacebookPostPage() {
  const [activeTab, setActiveTab] = useState<'create' | 'queue' | 'settings'>('create');
  const [pages, setPages] = useState<FacebookPageConfig[]>([]);
  const [posts, setPosts] = useState<FacebookPost[]>([]);
  const [loading, setLoading] = useState(true);

  // Form States — Tab 1 (Create Post)
  const [selectedPageId, setSelectedPageId] = useState('1251875854666747');
  const [sourceType, setSourceType] = useState<'product' | 'custom'>('product');
  const [catalogAccount, setCatalogAccount] = useState('none');
  const [intervalMinutes, setIntervalMinutes] = useState(30);
  const [watermarkOption, setWatermarkOption] = useState('none');
  const [scheduleTime, setScheduleTime] = useState('');

  // Form States — Tab 3 (Settings)
  const [telegramMode, setTelegramMode] = useState<'off' | 'away'>('off');
  const [botToken, setBotToken] = useState('123456:ABC...');
  const [chatId, setChatId] = useState('vd 123456789 hoặc -100...');
  const [webhookSecret, setWebhookSecret] = useState('chuỗi bí mật');

  const [maxPostsPerDay, setMaxPostsPerDay] = useState(8);
  const [minInterval, setMinInterval] = useState(30);
  const [noRepeatDays, setNoRepeatDays] = useState(7);

  const [footerContent, setFooterContent] = useState(
    `VD:\n📍 Địa chỉ: 123 Nguyễn Trãi, Q1, TP.HCM\n☎ Hotline: 0900 123 456\n🌐 Website: shop-cua-ban.com`,
  );
  const [useDefaultFooter, setUseDefaultFooter] = useState(true);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const pList = await FacebookService.getPages();
        const postsList = await FacebookService.getPosts();
        setPages(pList);
        setPosts(postsList);
      } catch (err) {
        console.error('Failed to load Facebook data', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const handlePublishAll = () => {
    toast.success('Đã gửi bài đăng lên Trang Facebook thành công!');
  };

  const handleSaveSettings = () => {
    toast.success('Đã lưu cấu hình Đăng Facebook & Telegram từ xa!');
  };

  return (
    <>
      <Topbar title="Đăng Facebook" />
      <div className="flex-1 overflow-y-auto p-6 space-y-6 select-none bg-background text-foreground transition-colors duration-200">
        {/* Navigation Sub-Tabs */}
        <div className="flex items-center gap-2 border-b border-border pb-3">
          <Button
            variant={activeTab === 'create' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setActiveTab('create')}
            className="text-xs font-semibold gap-1.5"
          >
            <Edit3 className="w-4 h-4" /> Đăng bài
          </Button>

          <Button
            variant={activeTab === 'queue' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setActiveTab('queue')}
            className="text-xs font-semibold gap-1.5"
          >
            <Calendar className="w-4 h-4" /> Hàng đợi &amp; Lịch
          </Button>

          <Button
            variant={activeTab === 'settings' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setActiveTab('settings')}
            className="text-xs font-semibold gap-1.5"
          >
            <Settings className="w-4 h-4" /> Cấu hình
          </Button>
        </div>

        {/* TAB 1: ĐĂNG BÀI */}
        {activeTab === 'create' && (
          <div className="space-y-5">
            <Card className="border-border bg-card shadow-xs">
              <CardHeader className="pb-3 border-b border-border">
                <CardTitle className="text-base font-semibold">Soạn bài Facebook</CardTitle>
              </CardHeader>

              <CardContent className="p-6 space-y-5">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Trang Facebook đích</Label>
                  <Select value={selectedPageId} onValueChange={setSelectedPageId}>
                    <SelectTrigger className="text-xs h-9">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1251875854666747" className="text-xs">
                        Trang của Thiện — 1251875854666747
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <Button
                    type="button"
                    variant={sourceType === 'product' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setSourceType('product')}
                    className="text-xs font-medium gap-1.5"
                  >
                    <Package className="w-3.5 h-3.5" /> Từ sản phẩm
                  </Button>
                  <Button
                    type="button"
                    variant={sourceType === 'custom' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setSourceType('custom')}
                    className="text-xs font-medium gap-1.5"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Tự soạn
                  </Button>
                </div>

                <div className="border-2 border-dashed border-border rounded-xl p-10 text-center bg-muted/20 space-y-2">
                  <Package className="w-8 h-8 text-muted-foreground mx-auto" />
                  <p className="text-xs text-muted-foreground">
                    Chưa chọn sản phẩm. Bấm chọn để thêm — mỗi SP sẽ thành 1 bài đăng riêng.
                  </p>
                </div>

                <div className="flex items-center justify-between gap-4 flex-wrap pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="text-xs gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" /> AI viết caption
                  </Button>

                  <Button
                    onClick={handlePublishAll}
                    size="sm"
                    className="text-xs font-semibold gap-1.5 ml-auto"
                  >
                    <Send className="w-4 h-4" /> Đăng bài
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Recent Posts Table */}
            <Card className="border-border bg-card shadow-xs">
              <CardHeader className="pb-3 border-b border-border">
                <CardTitle className="text-sm font-semibold">Bài gần đây</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-b border-border bg-muted/40">
                        <TableHead className="text-xs font-semibold uppercase px-4 py-2.5">ID</TableHead>
                        <TableHead className="text-xs font-semibold uppercase px-4 py-2.5">SP</TableHead>
                        <TableHead className="text-xs font-semibold uppercase px-4 py-2.5">TRANG ĐÍCH</TableHead>
                        <TableHead className="text-xs font-semibold uppercase px-4 py-2.5">TRẠNG THÁI</TableHead>
                        <TableHead className="text-xs font-semibold uppercase px-4 py-2.5">LÚC</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {posts.length > 0 ? (
                        posts.map((p) => (
                          <TableRow key={p.id} className="hover:bg-muted/40 text-xs">
                            <TableCell className="px-4 py-3 font-mono text-muted-foreground">{p.id}</TableCell>
                            <TableCell className="px-4 py-3 font-bold text-primary">{p.productCode}</TableCell>
                            <TableCell className="px-4 py-3 font-medium text-foreground">{p.targetPageName}</TableCell>
                            <TableCell className="px-4 py-3">
                              <Badge variant="outline" className="border-emerald-500/30 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 text-[10px]">
                                Đã đăng
                              </Badge>
                            </TableCell>
                            <TableCell className="px-4 py-3 text-muted-foreground font-mono">{p.createdAt}</TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell colSpan={5} className="py-10 text-center text-xs text-muted-foreground">
                            Chưa có bài nào.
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

        {/* TAB 2: HÀNG ĐỢI & LỊCH */}
        {activeTab === 'queue' && (
          <div className="space-y-5">
            <Card className="border-border bg-card shadow-xs">
              <CardHeader className="pb-3 border-b border-border">
                <CardTitle className="text-sm font-semibold">Hàng đợi duyệt</CardTitle>
              </CardHeader>
              <CardContent className="p-12 text-center text-xs text-muted-foreground">
                Không có bài chờ duyệt.
              </CardContent>
            </Card>
          </div>
        )}

        {/* TAB 3: CẤU HÌNH */}
        {activeTab === 'settings' && (
          <div className="space-y-5">
            <Card className="border-border bg-card shadow-xs">
              <CardHeader className="pb-3 border-b border-border">
                <CardTitle className="text-sm font-semibold">Chống spam</CardTitle>
              </CardHeader>
              <CardContent className="p-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Tối đa bài/ngày/Page</Label>
                    <Input
                      type="number"
                      value={maxPostsPerDay}
                      onChange={(e) => setMaxPostsPerDay(Number(e.target.value))}
                      className="text-xs h-9"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Cách nhau tối thiểu (phút)</Label>
                    <Input
                      type="number"
                      value={minInterval}
                      onChange={(e) => setMinInterval(Number(e.target.value))}
                      className="text-xs h-9"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium">Không đăng lại SP trong (ngày)</Label>
                    <Input
                      type="number"
                      value={noRepeatDays}
                      onChange={(e) => setNoRepeatDays(Number(e.target.value))}
                      className="text-xs h-9"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <Button
                    onClick={handleSaveSettings}
                    size="sm"
                    className="text-xs font-semibold"
                  >
                    Lưu cấu hình
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </>
  );
}
