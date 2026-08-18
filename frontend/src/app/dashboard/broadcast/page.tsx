'use client';

import React, { useState, useEffect } from 'react';
import Topbar from '@/components/layout/Topbar';
import { AutomationService, CampaignItem, FollowUpRule, BirthdayConfig } from '@/services/automation.service';
import {
  Megaphone, Clock, Gift, Plus, ShieldAlert, Check, X, ArrowRight,
  Send, Sparkles, Image as ImageIcon, Calendar, Filter, Users, RefreshCw, ChevronRight,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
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

const accountsList = [
  { id: 'acc-1', name: 'Nguyen Thi Ha', avatar: 'N', color: 'bg-emerald-500' },
  { id: 'acc-2', name: 'Chí Thiện 🔥', avatar: 'C', color: 'bg-amber-500' },
  { id: 'acc-3', name: 'Trang của Thiện', avatar: 'T', color: 'bg-blue-500' },
];

const birthdayTemplatesList = [
  {
    id: 'bday-1',
    category: 'Thân thiện',
    text: 'Chúc mừng sinh nhật {ten}! 🎉 Shop kính chúc anh/chị một tuổi mới thật nhiều sức khoẻ, niềm vui và may mắn. Cảm ơn anh/chị đã luôn tin tưởng và ủng hộ shop ạ!',
  },
  {
    id: 'bday-2',
    category: 'Trang trọng',
    text: 'Kính chúc mừng sinh nhật {ten}. Nhân ngày đặc biệt này, chúng tôi xin gửi lời chúc sức khoẻ dồi dào, gia đình hạnh phúc và mọi điều tốt đẹp nhất. Trân trọng cảm ơn quý khách đã tin tưởng đồng hành cùng shop.',
  },
  {
    id: 'bday-3',
    category: 'Kèm ưu đãi',
    text: 'Chúc mừng sinh nhật {ten}! 🎂 Mừng ngày đặc biệt của anh/chị, shop gửi tặng ƯU ĐÃI RIÊNG cho đơn hàng tiếp theo. Anh/chị nhắn lại tin này để nhận mã giảm giá nhé. Chúc anh/chị một ngày thật vui vẻ ạ!',
  },
  {
    id: 'bday-4',
    category: 'Ngắn gọn',
    text: 'Chúc mừng sinh nhật {ten}! 🎉 Chúc anh/chị một ngày thật vui, một tuổi mới bình an và nhiều may mắn. Cảm ơn anh/chị đã ủng hộ shop ạ!',
  },
  {
    id: 'bday-5',
    category: 'Ấm áp',
    text: 'Happy Birthday {ten}! 🥳 Một năm mới lại đến với anh/chị — chúc anh/chị luôn giữ được nụ cười, sức khoẻ và thật nhiều điều may mắn. Cảm ơn anh/chị đã là khách hàng thân thiết của shop!',
  },
  {
    id: 'bday-6',
    category: 'Khách VIP',
    text: 'Kính gửi {ten}, nhân ngày sinh nhật, shop xin gửi lời tri ân sâu sắc tới một khách hàng thân thiết. Chúc anh/chị dồi dào sức khoẻ, vạn sự như ý và luôn thành công. Rất hân hạnh được tiếp tục phục vụ anh/chị!',
  },
  {
    id: 'bday-7',
    category: 'Vui vẻ',
    text: 'Chúc mừng sinh nhật {ten} nhaa! 🎈 🎉 Chúc anh/chị tuổi mới xinh đẹp hơn, giàu hơn, vui hơn và gặp toàn điều tốt lành. Đừng quên tự thưởng cho mình một ngày thật đặc biệt nhé!',
  },
  {
    id: 'bday-8',
    category: 'Tri ân + nhắc mua',
    text: 'Chúc mừng sinh nhật {ten}! 🎁 Cảm ơn anh/chị đã tin tưởng shop suốt thời gian qua. Nếu cần tư vấn thêm sản phẩm, anh/chị cứ nhắn shop bất cứ lúc nào nhé. Chúc anh/chị một tuổi mới an khang, thịnh vượng!',
  },
];

export default function BroadcastAutomationPage() {
  const [activeTab, setActiveTab] = useState<'broadcast' | 'followup' | 'birthday'>('broadcast');

  // Data States
  const [campaigns, setCampaigns] = useState<CampaignItem[]>([]);
  const [followUpRules, setFollowUpRules] = useState<FollowUpRule[]>([]);
  const [birthdayConfig, setBirthdayConfig] = useState<BirthdayConfig | null>(null);
  const [loading, setLoading] = useState(true);

  // Modal State: Follow-up Rule Wizard
  const [isFollowUpModalOpen, setIsFollowUpModalOpen] = useState(false);
  const [followUpStep, setFollowUpStep] = useState<1 | 2 | 3 | 4>(1);
  const [ruleName, setRuleName] = useState('');
  const [ruleAccount, setRuleAccount] = useState('all');
  const [ruleCondition, setRuleCondition] = useState('KH nhắn, mình chưa trả lời');

  // Modal State: Birthday Greeting Templates Gallery
  const [isBirthdayTemplatesModalOpen, setIsBirthdayTemplatesModalOpen] = useState(false);

  // Form States: Birthday Config
  const [birthdayEnabled, setBirthdayEnabled] = useState(true);
  const [birthdayTemplate, setBirthdayTemplate] = useState(
    'Chúc mừng sinh nhật {ten}! Shop kính chúc anh/chị một ngày thật vui vẻ, nhiều sức khoẻ và may mắn. Cảm ơn anh/chị đã luôn tin tưởng shop ạ.',
  );
  const [birthdaySendHour, setBirthdaySendHour] = useState('8:00');
  const [birthdayMinYear, setBirthdayMinYear] = useState('1991');
  const [birthdayMaxYear, setBirthdayMaxYear] = useState('2002');
  const [birthdaySelectedAccounts, setBirthdaySelectedAccounts] = useState<string[]>(['Nguyen Thi Ha']);

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const camps = await AutomationService.getCampaigns();
        const rules = await AutomationService.getFollowUpRules();
        const bday = await AutomationService.getBirthdayConfig();
        setCampaigns(camps);
        setFollowUpRules(rules);
        setBirthdayConfig(bday);
      } catch (err) {
        console.error('Failed to load automation data', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const handleCreateNewCampaign = () => {
    alert('Đang mở Trình tạo chiến dịch gửi tin hàng loạt (4 bước)...');
  };

  const handleSaveFollowUpRule = () => {
    if (!ruleName.trim()) return;
    const newRule: FollowUpRule = {
      id: 'rule-' + Date.now(),
      name: ruleName,
      condition: ruleCondition,
      delayHours: 24,
      maxTimes: 1,
      accounts: ruleAccount === 'all' ? 'Mọi tài khoản' : ruleAccount,
      status: 'Đang chạy',
    };
    setFollowUpRules([...followUpRules, newRule]);
    setIsFollowUpModalOpen(false);
    setRuleName('');
    setFollowUpStep(1);
  };

  const handleInsertTag = (tag: string) => {
    setBirthdayTemplate((prev) => prev + ` ${tag}`);
  };

  const handleSelectBirthdayTemplate = (tplText: string) => {
    setBirthdayTemplate(tplText);
    setIsBirthdayTemplatesModalOpen(false);
  };

  const handleSaveBirthdayConfig = () => {
    alert('Đã lưu cấu hình chúc mừng sinh nhật tự động!');
  };

  return (
    <>
      <Topbar title="Gửi hàng loạt & Khuyến mại" />
      <div className="flex-1 overflow-y-auto p-6 space-y-6 select-none bg-background text-foreground transition-colors duration-200">
        {/* Navigation Sub-Tabs Bar */}
        <div className="flex items-center gap-2 border-b border-border pb-3">
          <Button
            variant={activeTab === 'broadcast' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setActiveTab('broadcast')}
            className="text-xs font-semibold gap-1.5"
          >
            <Megaphone className="w-4 h-4" /> Gửi hàng loạt
          </Button>

          <Button
            variant={activeTab === 'followup' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setActiveTab('followup')}
            className="text-xs font-semibold gap-1.5"
          >
            <Clock className="w-4 h-4" /> Follow-up tự động
          </Button>

          <Button
            variant={activeTab === 'birthday' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setActiveTab('birthday')}
            className="text-xs font-semibold gap-1.5"
          >
            <Gift className="w-4 h-4" /> Sinh nhật KH
          </Button>
        </div>

        {/* ================= TAB 1: GỬI HÀNG LOẠT ================= */}
        {activeTab === 'broadcast' && (
          <div className="space-y-5">
            <p className="text-xs text-muted-foreground font-medium">
              Re-Marketing — nhắc khách cũ, gửi khuyến mại đúng luật, có chống khoá tài khoản.
            </p>

            <Card className="border-amber-500/30 bg-amber-500/5 shadow-xs">
              <CardContent className="p-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-2.5 text-xs text-foreground font-medium">
                  <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0" />
                  <span>Lưu ý chống khoá tài khoản &amp; luật 24h Facebook</span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => alert('Mở tài liệu hướng dẫn chống khóa tài khoản & luật 24h Facebook')}
                  className="text-xs text-primary font-semibold h-7"
                >
                  Xem hướng dẫn
                </Button>
              </CardContent>
            </Card>

            <div className="flex items-center gap-3 flex-wrap">
              <Button
                onClick={handleCreateNewCampaign}
                size="sm"
                className="text-xs font-semibold gap-1.5 h-9"
              >
                <Plus className="w-4 h-4" /> Tạo chiến dịch mới
              </Button>
              <span className="text-xs text-muted-foreground">
                Tạo chiến dịch gửi tin hàng loạt cho khách theo 4 bước.
              </span>
            </div>

            <Card className="border-border bg-card shadow-xs">
              <CardHeader className="pb-3 border-b border-border">
                <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                  <Clock className="w-4 h-4 text-primary" /> Chiến dịch gần đây
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-b border-border bg-muted/40">
                        <TableHead className="text-xs font-semibold uppercase px-4 py-2.5">ID</TableHead>
                        <TableHead className="text-xs font-semibold uppercase px-4 py-2.5">TÊN</TableHead>
                        <TableHead className="text-xs font-semibold uppercase px-4 py-2.5">LOẠI</TableHead>
                        <TableHead className="text-xs font-semibold uppercase px-4 py-2.5">NỀN TẢNG</TableHead>
                        <TableHead className="text-xs font-semibold uppercase px-4 py-2.5">LỊCH</TableHead>
                        <TableHead className="text-xs font-semibold uppercase px-4 py-2.5">TRẠNG THÁI</TableHead>
                        <TableHead className="text-xs font-semibold uppercase px-4 py-2.5">TIẾN ĐỘ</TableHead>
                        <TableHead className="text-xs font-semibold uppercase px-4 py-2.5 text-right pr-6">THAO TÁC</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {campaigns.length > 0 ? (
                        campaigns.map((c) => (
                          <TableRow key={c.id} className="hover:bg-muted/40 text-xs">
                            <TableCell className="px-4 py-3 font-mono font-bold text-primary">{c.id}</TableCell>
                            <TableCell className="px-4 py-3 font-medium text-foreground">{c.name}</TableCell>
                            <TableCell className="px-4 py-3 text-muted-foreground">{c.type}</TableCell>
                            <TableCell className="px-4 py-3 text-muted-foreground">{c.platform}</TableCell>
                            <TableCell className="px-4 py-3 text-muted-foreground">{c.schedule}</TableCell>
                            <TableCell className="px-4 py-3">
                              <Badge variant="outline" className="text-[10px]">{c.status}</Badge>
                            </TableCell>
                            <TableCell className="px-4 py-3 font-mono text-muted-foreground">{c.progress}</TableCell>
                            <TableCell className="px-4 py-3 text-right pr-6">...</TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell colSpan={8} className="py-12 text-center text-xs text-muted-foreground">
                            Chưa có chiến dịch nào — tạo chiến dịch đầu tiên ở trên nhé.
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

        {/* ================= TAB 2: FOLLOW-UP TỰ ĐỘNG ================= */}
        {activeTab === 'followup' && (
          <div className="space-y-5">
            <p className="text-xs text-muted-foreground font-medium leading-relaxed">
              Tự nhắc khách im lặng quá ngưỡng theo kịch bản — tăng tỷ lệ chốt. Mỗi chu kỳ tối đa N lần; reset khi khách tương tác lại. Tôn trọng chống khoá (Anti-ban).
            </p>

            <div className="flex items-center gap-3 flex-wrap">
              <Button
                onClick={() => setIsFollowUpModalOpen(true)}
                size="sm"
                className="text-xs font-semibold gap-1.5 h-9"
              >
                <Plus className="w-4 h-4" /> Thêm quy tắc
              </Button>
              <span className="text-xs text-muted-foreground">
                Tạo kịch bản nhắc khách im lặng — theo 4 bước.
              </span>
            </div>

            <Card className="border-border bg-card shadow-xs">
              <CardHeader className="pb-3 border-b border-border">
                <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                  <Clock className="w-4 h-4 text-primary" /> Quy tắc ({followUpRules.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-b border-border bg-muted/40">
                        <TableHead className="text-xs font-semibold uppercase px-4 py-2.5">TÊN / NỘI DUNG NHẮC</TableHead>
                        <TableHead className="text-xs font-semibold uppercase px-4 py-2.5">ĐIỀU KIỆN</TableHead>
                        <TableHead className="text-xs font-semibold uppercase px-4 py-2.5">SAU (H)</TableHead>
                        <TableHead className="text-xs font-semibold uppercase px-4 py-2.5">TỐI ĐA</TableHead>
                        <TableHead className="text-xs font-semibold uppercase px-4 py-2.5">TÀI KHOẢN</TableHead>
                        <TableHead className="text-xs font-semibold uppercase px-4 py-2.5 text-right pr-6">TRẠNG THÁI</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {followUpRules.length > 0 ? (
                        followUpRules.map((r) => (
                          <TableRow key={r.id} className="hover:bg-muted/40 text-xs">
                            <TableCell className="px-4 py-3 font-medium text-foreground">{r.name}</TableCell>
                            <TableCell className="px-4 py-3 text-muted-foreground">{r.condition}</TableCell>
                            <TableCell className="px-4 py-3 font-bold text-foreground">{r.delayHours}h</TableCell>
                            <TableCell className="px-4 py-3 text-muted-foreground">{r.maxTimes} lần</TableCell>
                            <TableCell className="px-4 py-3 text-muted-foreground">{r.accounts}</TableCell>
                            <TableCell className="px-4 py-3 text-right pr-6">
                              <Badge variant="outline" className="text-[10px] border-emerald-500/30 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10">
                                {r.status}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell colSpan={6} className="py-12 text-center text-xs text-muted-foreground">
                            Chưa có quy tắc.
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

        {/* ================= TAB 3: SINH NHẬT KH ================= */}
        {activeTab === 'birthday' && (
          <div className="space-y-4">
            <p className="text-xs text-muted-foreground font-medium">
              Hệ thống tự gửi lời chúc tới khách có ngày sinh trùng hôm nay (theo bộ lọc), mỗi khách 1 lần/năm.
            </p>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column: Config Form */}
              <Card className="lg:col-span-8 border-border bg-card shadow-xs">
                <CardHeader className="pb-3 border-b border-border flex flex-row items-center justify-between">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                    <Gift className="w-4 h-4 text-primary" /> Cấu hình
                  </CardTitle>
                  <Badge variant="outline" className="text-[10px] border-emerald-500/30 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10">
                    Job đang chạy
                  </Badge>
                </CardHeader>

                <CardContent className="p-6 space-y-5">
                  <div className="flex items-center gap-3">
                    <Switch
                      checked={birthdayEnabled}
                      onCheckedChange={setBirthdayEnabled}
                      id="birthday-switch"
                    />
                    <Label htmlFor="birthday-switch" className="text-xs font-semibold cursor-pointer">
                      Bật chúc mừng sinh nhật tự động
                    </Label>
                  </div>

                  {/* Template Editor */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between flex-wrap gap-2 text-xs">
                      <Label className="font-semibold">Nội dung lời chúc</Label>
                      <div className="flex items-center gap-1 text-[11px] text-muted-foreground flex-wrap">
                        <span>Chèn biến:</span>
                        {['{ten}', '{phone}', '{ngay}', '{gio}'].map((t) => (
                          <button
                            key={t}
                            type="button"
                            onClick={() => handleInsertTag(t)}
                            className="px-1.5 py-0.5 rounded bg-muted hover:bg-primary hover:text-primary-foreground font-mono text-[10px] font-medium border border-border"
                          >
                            {t}
                          </button>
                        ))}
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setIsBirthdayTemplatesModalOpen(true)}
                          className="h-6 text-[10px] ml-1"
                        >
                          📋 Mẫu có sẵn
                        </Button>
                      </div>
                    </div>

                    <Textarea
                      rows={4}
                      value={birthdayTemplate}
                      onChange={(e) => setBirthdayTemplate(e.target.value)}
                      className="text-xs resize-y"
                    />
                  </div>

                  {/* Live Preview */}
                  <div className="p-3.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-foreground text-xs leading-relaxed">
                    <strong>Xem trước:</strong> {birthdayTemplate.replace('{ten}', 'Chị Lan').replace('{phone}', '0901234567').replace('{ngay}', '03/08/2026').replace('{gio}', '22:18')}
                  </div>

                  {/* Settings grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-medium">Giờ gửi (0-23)</Label>
                      <Select value={birthdaySendHour} onValueChange={setBirthdaySendHour}>
                        <SelectTrigger className="text-xs h-9">
                          <SelectValue placeholder="Giờ gửi" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="8:00" className="text-xs">8:00</SelectItem>
                          <SelectItem value="9:00" className="text-xs">9:00</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-medium">Lọc năm sinh từ</Label>
                      <Input
                        value={birthdayMinYear}
                        onChange={(e) => setBirthdayMinYear(e.target.value)}
                        placeholder="vd 1991"
                        className="text-xs h-9"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-medium">Đến năm sinh</Label>
                      <Input
                        value={birthdayMaxYear}
                        onChange={(e) => setBirthdayMaxYear(e.target.value)}
                        placeholder="vd 2002"
                        className="text-xs h-9"
                      />
                    </div>
                  </div>

                  {/* Account selection */}
                  <div className="space-y-2">
                    <Label className="text-xs font-medium">
                      Phạm vi tài khoản Zalo <span className="text-muted-foreground font-normal">(không tick = tất cả)</span>
                    </Label>
                    <div className="space-y-2 p-3 rounded-lg border border-border bg-muted/20">
                      {accountsList.map((acc) => {
                        const isChecked = birthdaySelectedAccounts.includes(acc.name);
                        return (
                          <label key={acc.id} className="flex items-center gap-2 cursor-pointer text-xs font-medium">
                            <Checkbox
                              checked={isChecked}
                              onCheckedChange={(checked) => {
                                if (checked) {
                                  setBirthdaySelectedAccounts([...birthdaySelectedAccounts, acc.name]);
                                } else {
                                  setBirthdaySelectedAccounts(birthdaySelectedAccounts.filter((a) => a !== acc.name));
                                }
                              }}
                            />
                            <span>👤 {acc.name}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center justify-between gap-3 pt-2 border-t border-border flex-wrap">
                    <div className="flex items-center gap-2">
                      <Button
                        onClick={handleSaveBirthdayConfig}
                        size="sm"
                        className="text-xs font-semibold gap-1.5 h-9"
                      >
                        <Check className="w-4 h-4" /> Lưu cấu hình
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-xs font-medium h-9"
                      >
                        ▶ Chạy ngay
                      </Button>
                    </div>

                    <Button
                      variant="outline"
                      size="sm"
                      className="text-xs font-medium h-9"
                    >
                      🚀 Gửi thử
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Right Column: Status & Rules */}
              <Card className="lg:col-span-4 border-border bg-card shadow-xs">
                <CardHeader className="pb-3 border-b border-border">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                    <Clock className="w-4 h-4 text-primary" /> Hôm nay
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-5 space-y-4">
                  <p className="text-xs font-semibold text-foreground">
                    Có <span className="text-primary font-bold">0</span> khách sinh nhật hôm nay.
                  </p>

                  <div className="space-y-2 pt-2 border-t border-border text-[11px] text-muted-foreground leading-relaxed">
                    <div>• Cần ZaloBridge đang chạy để gửi tin.</div>
                    <div>• Mỗi KH chỉ nhận 1 lần/năm.</div>
                    <div>• Tôn trọng giới hạn chống khoá (Anti-ban).</div>
                    <div>• Chỉ gửi cho KH có hội thoại 1-1 trên Zalo.</div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </div>

      {/* Wizard Modal: Follow-up */}
      <Dialog open={isFollowUpModalOpen} onOpenChange={setIsFollowUpModalOpen}>
        <DialogContent className="sm:max-w-[640px]">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold flex items-center gap-2">
              <Plus className="w-4 h-4 text-primary" /> Thêm quy tắc follow-up
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 pt-2">
            <div className="grid grid-cols-4 gap-1.5">
              {[1, 2, 3, 4].map((s) => (
                <button
                  key={s}
                  onClick={() => setFollowUpStep(s as 1 | 2 | 3 | 4)}
                  className={`p-2 rounded-md text-xs font-medium text-center transition ${
                    followUpStep === s
                      ? 'bg-primary text-primary-foreground font-semibold'
                      : 'bg-muted text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Bước {s}
                </button>
              ))}
            </div>

            <div className="space-y-3 pt-2">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Tên quy tắc *</Label>
                <Input
                  value={ruleName}
                  onChange={(e) => setRuleName(e.target.value)}
                  placeholder="vd: Nhắc khách sau 24h chưa phản hồi"
                  className="text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium">Điều kiện</Label>
                <Input
                  value={ruleCondition}
                  onChange={(e) => setRuleCondition(e.target.value)}
                  className="text-xs"
                />
              </div>
            </div>
          </div>

          <DialogFooter className="pt-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsFollowUpModalOpen(false)}
              className="text-xs"
            >
              Hủy
            </Button>
            <Button
              size="sm"
              onClick={handleSaveFollowUpRule}
              className="text-xs"
            >
              Lưu quy tắc
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Birthday Templates Modal */}
      <Dialog open={isBirthdayTemplatesModalOpen} onOpenChange={setIsBirthdayTemplatesModalOpen}>
        <DialogContent className="sm:max-w-[700px] max-h-[85vh] flex flex-col p-0">
          <DialogHeader className="px-6 py-4 border-b border-border">
            <DialogTitle className="text-base font-semibold">Thư viện mẫu lời chúc sinh nhật</DialogTitle>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {birthdayTemplatesList.map((tpl) => (
              <Card
                key={tpl.id}
                onClick={() => handleSelectBirthdayTemplate(tpl.text)}
                className="border-border bg-card p-4 hover:border-primary/40 transition cursor-pointer flex flex-col justify-between space-y-2"
              >
                <Badge variant="secondary" className="text-[10px] w-fit">{tpl.category}</Badge>
                <p className="text-xs text-muted-foreground line-clamp-3">{tpl.text}</p>
                <span className="text-[11px] text-primary font-semibold">Chọn mẫu này →</span>
              </Card>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
