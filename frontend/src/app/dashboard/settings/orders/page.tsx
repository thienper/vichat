'use client';

import React, { useState, useEffect } from 'react';
import Topbar from '@/components/layout/Topbar';
import toast from 'react-hot-toast';
import { OrderDestinationService, OrderEndpoint } from '@/services/order-destination.service';
import {
  Building2, Plus, ArrowLeft, Check, X, ShieldAlert, Key, Database,
  FileText, Link2, Info, CheckCircle2, Play, Trash2, Edit3, Globe,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';

export default function OrderDestinationSettingsPage() {
  const [viewMode, setViewMode] = useState<'list' | 'create'>('list');
  const [endpoints, setEndpoints] = useState<OrderEndpoint[]>([]);
  const [loading, setLoading] = useState(true);

  // Form States
  const [systemName, setSystemName] = useState('');
  const [baseUrl, setBaseUrl] = useState('');
  const [authType, setAuthType] = useState('API Key (custom header)');
  const [headerValue, setHeaderValue] = useState('');

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const data = await OrderDestinationService.getEndpoints();
        setEndpoints(data);
      } catch (err) {
        console.error('Failed to load order endpoints', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const handleCreateEndpoint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!systemName.trim() || !baseUrl.trim()) {
      toast.error('Vui lòng nhập tên hệ thống và Base URL');
      return;
    }

    try {
      const created = await OrderDestinationService.createEndpoint({
        name: systemName,
        baseUrl,
        authType,
        headerValue,
      });

      setEndpoints([...endpoints, created]);
      setViewMode('list');
      toast.success('Đã thêm điểm đích nhận đơn thành công!');
    } catch (err: any) {
      toast.error(err?.message || 'Không thể tạo điểm đích');
    }
  };

  const handleDeleteEndpoint = (id: string) => {
    if (confirm('Bạn có chắc chắn muốn xóa điểm kết nối này?')) {
      setEndpoints(endpoints.filter((ep) => ep.id !== id));
      toast.success('Đã xóa điểm đích thành công');
    }
  };

  return (
    <>
      <Topbar title="Điểm đích nhận đơn" />
      <div className="flex-1 overflow-y-auto p-6 space-y-6 select-none bg-background text-foreground transition-colors duration-200">
        {viewMode === 'list' ? (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <p className="text-xs text-muted-foreground font-medium">
                Cấu hình API kết nối ERP/CRM để tự động đồng bộ đơn hàng từ chat sang hệ thống quản lý.
              </p>
              <Button
                onClick={() => setViewMode('create')}
                size="sm"
                className="text-xs font-semibold gap-1.5"
              >
                <Plus className="w-4 h-4" /> Thêm điểm kết nối
              </Button>
            </div>

            <Card className="border-border bg-card shadow-xs">
              <CardHeader className="pb-3 border-b border-border">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Database className="w-4 h-4 text-primary" /> Danh sách điểm nhận đơn
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-b border-border bg-muted/40">
                        <TableHead className="text-xs font-semibold uppercase px-4 py-2.5">TÊN HỆ THỐNG</TableHead>
                        <TableHead className="text-xs font-semibold uppercase px-4 py-2.5">BASE URL</TableHead>
                        <TableHead className="text-xs font-semibold uppercase px-4 py-2.5">XÁC THỰC</TableHead>
                        <TableHead className="text-xs font-semibold uppercase px-4 py-2.5">TRẠNG THÁI</TableHead>
                        <TableHead className="text-xs font-semibold uppercase px-4 py-2.5 text-right pr-6">THAO TÁC</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {endpoints.length > 0 ? (
                        endpoints.map((ep) => (
                          <TableRow key={ep.id} className="hover:bg-muted/40 text-xs">
                            <TableCell className="px-4 py-3 font-semibold text-foreground">{ep.name}</TableCell>
                            <TableCell className="px-4 py-3 font-mono text-primary">{ep.baseUrl}</TableCell>
                            <TableCell className="px-4 py-3 text-muted-foreground">{ep.authType}</TableCell>
                            <TableCell className="px-4 py-3">
                              <Badge variant="outline" className="border-emerald-500/30 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 text-[10px]">
                                {ep.status === 'active' ? 'Hoạt động' : 'Tắt'}
                              </Badge>
                            </TableCell>
                            <TableCell className="px-4 py-3 text-right pr-6">
                              <Button
                                size="sm"
                                variant="destructive"
                                onClick={() => handleDeleteEndpoint(ep.id)}
                                className="h-7 text-xs font-medium"
                              >
                                Xóa
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell colSpan={5} className="py-12 text-center text-xs text-muted-foreground">
                            Chưa có điểm kết nối nào.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </div>
        ) : (
          /* Create Form */
          <Card className="border-border bg-card shadow-xs max-w-2xl mx-auto">
            <CardHeader className="pb-3 border-b border-border flex flex-row items-center justify-between">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <Building2 className="w-5 h-5 text-primary" />
                <span>Thêm điểm đích nhận đơn mới</span>
              </CardTitle>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setViewMode('list')}
                className="text-xs gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Quay lại
              </Button>
            </CardHeader>

            <CardContent className="p-6">
              <form onSubmit={handleCreateEndpoint} className="space-y-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Tên hệ thống *</Label>
                  <Input
                    required
                    value={systemName}
                    onChange={(e) => setSystemName(e.target.value)}
                    placeholder="vd: KiotViet / Nhanh.vn / ERP Nội bộ"
                    className="text-xs h-9"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Base URL *</Label>
                  <Input
                    required
                    type="url"
                    value={baseUrl}
                    onChange={(e) => setBaseUrl(e.target.value)}
                    placeholder="https://api.yourdomain.com/v1"
                    className="text-xs font-mono h-9"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Loại xác thực</Label>
                  <Input
                    value={authType}
                    onChange={(e) => setAuthType(e.target.value)}
                    className="text-xs h-9"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">API Key / Secret Token</Label>
                  <Input
                    type="password"
                    value={headerValue}
                    onChange={(e) => setHeaderValue(e.target.value)}
                    placeholder="sk-xxxxxxxx"
                    className="text-xs font-mono h-9"
                  />
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-border">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setViewMode('list')}
                    className="text-xs"
                  >
                    Hủy
                  </Button>
                  <Button type="submit" size="sm" className="text-xs font-semibold gap-1.5">
                    <Check className="w-4 h-4" /> Lưu điểm kết nối
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}
      </div>
    </>
  );
}
