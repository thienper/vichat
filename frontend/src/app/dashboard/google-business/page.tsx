'use client';

import React, { useState, useEffect } from 'react';
import Topbar from '@/components/layout/Topbar';
import toast from 'react-hot-toast';
import { GoogleBusinessService, GoogleLocation, GooglePost } from '@/services/google-business.service';
import {
  Globe, Edit3, Calendar, MapPin, Package, Sparkles, Send, Plus,
  AlertTriangle, Info, HelpCircle, Check, X, Shield, Lock, ExternalLink,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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

export default function GoogleBusinessPage() {
  const [activeTab, setActiveTab] = useState<'create' | 'queue' | 'locations'>('create');
  const [locations, setLocations] = useState<GoogleLocation[]>([]);
  const [posts, setPosts] = useState<GooglePost[]>([]);
  const [loading, setLoading] = useState(true);

  // Form States — Tab 1
  const [selectedLocation, setSelectedLocation] = useState('none');
  const [sourceType, setSourceType] = useState<'product' | 'custom'>('product');
  const [catalogAccount, setCatalogAccount] = useState('none');
  const [intervalMinutes, setIntervalMinutes] = useState(30);
  const [watermarkOption, setWatermarkOption] = useState('none');
  const [scheduleTime, setScheduleTime] = useState('');

  // Connect Modal State
  const [isConnectModalOpen, setIsConnectModalOpen] = useState(false);
  const [clientIdInput, setClientIdInput] = useState('281128295747-3fmadLv8pg.apps.googleusercontent.com');
  const [clientSecretInput, setClientSecretInput] = useState('GOCSPX-xxxxxxxxxxxxx');
  const [connecting, setConnecting] = useState(false);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const locs = await GoogleBusinessService.getLocations();
        const pList = await GoogleBusinessService.getPosts();
        setLocations(locs);
        setPosts(pList);
      } catch (err) {
        console.error('Failed to load Google Business data', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const handleConnectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setConnecting(true);
    try {
      await GoogleBusinessService.connectLocation({
        clientId: clientIdInput,
        clientSecret: clientSecretInput,
      });

      const mockLocation: GoogleLocation = {
        id: 'loc-' + Date.now(),
        name: 'Trang của Thiện - Google Business Store',
        locationId: 'LOC-125187585',
        clientId: clientIdInput,
        clientSecret: '••••••••••••',
        status: 'connected',
      };
      setLocations([mockLocation, ...locations]);
      setIsConnectModalOpen(false);
      toast.success('Đã kết nối thành công địa điểm Google Business!');
    } catch (err) {
      toast.error('Không thể kết nối');
    } finally {
      setConnecting(false);
    }
  };

  return (
    <>
      <Topbar title="Google Business" />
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
            variant={activeTab === 'locations' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setActiveTab('locations')}
            className="text-xs font-semibold gap-1.5"
          >
            <MapPin className="w-4 h-4" /> Địa điểm &amp; Kết nối
          </Button>
        </div>

        {/* TAB 1: ĐĂNG BÀI */}
        {activeTab === 'create' && (
          <div className="space-y-5">
            <Card className="border-border bg-card shadow-xs">
              <CardHeader className="pb-3 border-b border-border">
                <CardTitle className="text-base font-semibold">Đăng bài lên Google Business</CardTitle>
              </CardHeader>
              <CardContent className="p-6 space-y-5">
                {locations.length === 0 && (
                  <div className="p-3.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 text-xs flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>Chưa kết nối Location nào.</span>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setActiveTab('locations')}
                      className="text-xs text-primary font-semibold h-7"
                    >
                      Kết nối ngay
                    </Button>
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Location (Google Business)</Label>
                  <Select value={selectedLocation} onValueChange={setSelectedLocation}>
                    <SelectTrigger className="text-xs h-9">
                      <SelectValue placeholder="— Chưa có Location —" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none" className="text-xs">— Chưa có Location —</SelectItem>
                      {locations.map((loc) => (
                        <SelectItem key={loc.id} value={loc.id} className="text-xs">
                          {loc.name} ({loc.locationId})
                        </SelectItem>
                      ))}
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
                    Chưa chọn sản phẩm. Mỗi SP được chọn sẽ tạo thành 1 bài đăng riêng biệt.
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
                    size="sm"
                    onClick={() => toast.success('Đã lên lịch đăng bài')}
                    className="text-xs font-semibold gap-1.5 ml-auto"
                  >
                    <Send className="w-4 h-4" /> Đăng bài
                  </Button>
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
                <CardTitle className="text-sm font-semibold">Lịch đăng định kỳ</CardTitle>
              </CardHeader>
              <CardContent className="p-12 text-center text-xs text-muted-foreground">
                Chưa có lịch đăng định kỳ nào.
              </CardContent>
            </Card>
          </div>
        )}

        {/* TAB 3: ĐỊA ĐIỂM & KẾT NỐI */}
        {activeTab === 'locations' && (
          <div className="space-y-5">
            <Card className="border-border bg-card shadow-xs">
              <CardHeader className="pb-3 border-b border-border flex flex-row items-center justify-between">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-primary" /> Địa điểm Google Business ({locations.length})
                </CardTitle>
                <Button
                  size="sm"
                  onClick={() => setIsConnectModalOpen(true)}
                  className="text-xs font-semibold gap-1.5"
                >
                  <Plus className="w-4 h-4" /> Kết nối Google Business
                </Button>
              </CardHeader>

              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-b border-border bg-muted/40">
                        <TableHead className="text-xs font-semibold uppercase px-4 py-2.5">TÊN ĐỊA ĐIỂM</TableHead>
                        <TableHead className="text-xs font-semibold uppercase px-4 py-2.5">LOCATION ID</TableHead>
                        <TableHead className="text-xs font-semibold uppercase px-4 py-2.5">TRẠNG THÁI</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {locations.length > 0 ? (
                        locations.map((loc) => (
                          <TableRow key={loc.id} className="hover:bg-muted/40 text-xs">
                            <TableCell className="px-4 py-3 font-semibold text-foreground">{loc.name}</TableCell>
                            <TableCell className="px-4 py-3 font-mono text-primary">{loc.locationId}</TableCell>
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
                            Chưa có địa điểm nào được kết nối.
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
              <Globe className="w-5 h-5 text-primary" />
              <span>Kết nối Google Business</span>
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
