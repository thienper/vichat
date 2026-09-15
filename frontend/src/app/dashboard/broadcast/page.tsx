'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Topbar from '@/components/layout/Topbar';
import { FeatureGate } from '@/components/common/FeatureGate';
import toast from 'react-hot-toast';
import Link from 'next/link';
import {
  AutomationService,
  CampaignItem,
  FollowUpRule,
  FollowUpStep,
  BirthdayConfig,
  TodayBirthdayStats,
} from '@/services/automation.service';
import { ChannelService, ChannelItem } from '@/services/channel.service';
import { TagService } from '@/services/tag.service';
import { Tag } from '@/types/tag';
import {
  Megaphone, Clock, Gift, Plus, ShieldAlert, Check, X, ArrowRight,
  Send, Sparkles, Image as ImageIcon, Calendar, Filter, Users, RefreshCw, ChevronRight,
  Trash2, Play, Pause, AlertCircle, AlertTriangle, Phone, Info, CheckCircle2, ChevronLeft
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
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
  DialogDescription,
} from '@/components/ui/dialog';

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

  // Master Data States
  const [campaigns, setCampaigns] = useState<CampaignItem[]>([]);
  const [followUpRules, setFollowUpRules] = useState<FollowUpRule[]>([]);
  const [birthdayConfig, setBirthdayConfig] = useState<BirthdayConfig | null>(null);
  const [birthdayStats, setBirthdayStats] = useState<TodayBirthdayStats>({ totalToday: 0, sentToday: 0, pendingToday: 0 });
  const [channels, setChannels] = useState<ChannelItem[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [loading, setLoading] = useState(true);

  // ── Modal State: Broadcast Campaign Wizard (4 Steps) ──
  const [isCampaignModalOpen, setIsCampaignModalOpen] = useState(false);
  const [campaignStep, setCampaignStep] = useState<1 | 2 | 3 | 4>(1);
  const [campaignName, setCampaignName] = useState('');
  const [campaignPlatform, setCampaignPlatform] = useState<string>('all');
  const [campaignChannelId, setCampaignChannelId] = useState<string>('all');
  const [campaignAudienceType, setCampaignAudienceType] = useState<string>('all');
  const [campaignSelectedTagIds, setCampaignSelectedTagIds] = useState<number[]>([]);
  const [campaignEstimatedCount, setCampaignEstimatedCount] = useState<number | null>(null);
  const [campaignContent, setCampaignContent] = useState('');
  const [campaignMediaUrl, setCampaignMediaUrl] = useState('');
  const [campaignScheduleType, setCampaignScheduleType] = useState<'immediate' | 'scheduled'>('immediate');
  const [campaignScheduleDate, setCampaignScheduleDate] = useState('');
  const [campaignScheduleTime, setCampaignScheduleTime] = useState('09:00');
  const [campaignIntervalSec, setCampaignIntervalSec] = useState<number>(10);
  const [creatingCampaign, setCreatingCampaign] = useState(false);

  // ── Modal State: Follow-up Rule Wizard (4 Steps) ──
  const [isFollowUpModalOpen, setIsFollowUpModalOpen] = useState(false);
  const [followUpStep, setFollowUpStep] = useState<1 | 2 | 3 | 4>(1);
  const [ruleName, setRuleName] = useState('');
  const [ruleCondition, setRuleCondition] = useState('no_reply');
  const [ruleSteps, setRuleSteps] = useState<FollowUpStep[]>([
    {
      stepNumber: 1,
      delayHours: 24,
      content: 'Chào {ten} ạ, shop thấy bạn đang quan tâm sản phẩm mà chưa thấy phản hồi. Không biết shop có thể hỗ trợ thêm thông tin gì cho mình không ạ?',
    },
  ]);
  const [ruleSelectedChannelIds, setRuleSelectedChannelIds] = useState<string[]>([]);
  const [ruleExcludeTagIds, setRuleExcludeTagIds] = useState<number[]>([]);
  const [savingRule, setSavingRule] = useState(false);

  // ── Modal State: Birthday Greeting Templates Gallery ──
  const [isBirthdayTemplatesModalOpen, setIsBirthdayTemplatesModalOpen] = useState(false);
  const [isBirthdayTestModalOpen, setIsBirthdayTestModalOpen] = useState(false);
  const [testConversationId, setTestConversationId] = useState('');

  // ── Form States: Birthday Config ──
  const [birthdayEnabled, setBirthdayEnabled] = useState(true);
  const [birthdayTemplate, setBirthdayTemplate] = useState(
    'Chúc mừng sinh nhật {ten}! 🎉 Shop kính chúc anh/chị một tuổi mới thật nhiều sức khoẻ, niềm vui và may mắn. Cảm ơn anh/chị đã luôn tin tưởng và ủng hộ shop ạ!',
  );
  const [birthdaySendHour, setBirthdaySendHour] = useState('08:00');
  const [birthdayMinYear, setBirthdayMinYear] = useState('1980');
  const [birthdayMaxYear, setBirthdayMaxYear] = useState('2010');
  const [birthdaySelectedChannels, setBirthdaySelectedChannels] = useState<string[]>([]);
  const [savingBirthday, setSavingBirthday] = useState(false);

  // Load Initial Data
  const loadMasterData = async () => {
    setLoading(true);
    try {
      const [camps, rules, bday, bStats, chanList, tagRes] = await Promise.all([
        AutomationService.getCampaigns(),
        AutomationService.getFollowUpRules(),
        AutomationService.getBirthdayConfig(),
        AutomationService.getTodayBirthdayStats(),
        ChannelService.getChannels(),
        TagService.listTags({ limit: 100 }).catch(() => ({ items: [] as Tag[], total: 0, page: 1, limit: 100 })),
      ]);

      setCampaigns(camps);
      setFollowUpRules(rules);
      setBirthdayConfig(bday);
      setBirthdayStats(bStats);
      setChannels(chanList);
      setTags(tagRes.items || []);

      if (bday) {
        setBirthdayEnabled(bday.isEnabled);
        setBirthdayTemplate(bday.messageTemplate);
        setBirthdaySendHour(bday.sendHour || '08:00');
        setBirthdayMinYear(bday.minBirthYear ? String(bday.minBirthYear) : '');
        setBirthdayMaxYear(bday.maxBirthYear ? String(bday.maxBirthYear) : '');
        setBirthdaySelectedChannels(bday.channelIds || []);
      }
    } catch (err) {
      console.error('Failed to load automation master data', err);
      toast.error('Không thể tải dữ liệu tự động hóa');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMasterData();
  }, []);

  // Live Audience Estimator
  useEffect(() => {
    if (!isCampaignModalOpen) return;
    const fetchAudience = async () => {
      try {
        const res = await AutomationService.estimateAudience({
          platform: campaignPlatform,
          channelId: campaignChannelId !== 'all' ? campaignChannelId : undefined,
          audienceType: campaignAudienceType,
          audienceFilter: {
            tagIds: campaignAudienceType === 'tag' ? campaignSelectedTagIds : undefined,
          },
        });
        setCampaignEstimatedCount(res.count);
      } catch {
        setCampaignEstimatedCount(0);
      }
    };
    const timer = setTimeout(fetchAudience, 300);
    return () => clearTimeout(timer);
  }, [isCampaignModalOpen, campaignPlatform, campaignChannelId, campaignAudienceType, campaignSelectedTagIds]);

  // ── Handlers: Broadcast Campaigns ──
  const handleOpenNewCampaignModal = () => {
    setCampaignStep(1);
    setCampaignName(`Chiến dịch gửi tin ${new Date().toLocaleDateString('vi-VN')}`);
    setCampaignPlatform('all');
    setCampaignChannelId('all');
    setCampaignAudienceType('all');
    setCampaignSelectedTagIds([]);
    setCampaignContent('Dạ shop chào {ten} ạ! Shop gửi tặng anh/chị mã ưu đãi đặc biệt hôm nay nhé 🎉');
    setCampaignMediaUrl('');
    setCampaignScheduleType('immediate');
    setCampaignScheduleDate(new Date().toISOString().split('T')[0]);
    setCampaignScheduleTime('09:00');
    setCampaignIntervalSec(3);
    setIsCampaignModalOpen(true);
  };

  const handleCreateCampaignSubmit = async () => {
    if (!campaignName.trim()) {
      toast.error('Vui lòng nhập tên chiến dịch');
      return;
    }
    if (!campaignContent.trim() && !campaignMediaUrl.trim()) {
      toast.error('Vui lòng nhập nội dung tin nhắn hoặc hình ảnh');
      return;
    }

    setCreatingCampaign(true);
    try {
      let scheduledAt: string | undefined = undefined;
      if (campaignScheduleType === 'scheduled') {
        scheduledAt = new Date(`${campaignScheduleDate}T${campaignScheduleTime}:00`).toISOString();
      }

      await AutomationService.createCampaign({
        name: campaignName,
        platform: campaignPlatform,
        channelId: campaignChannelId !== 'all' ? campaignChannelId : undefined,
        audienceType: campaignAudienceType,
        audienceFilter: {
          tagIds: campaignAudienceType === 'tag' ? campaignSelectedTagIds : undefined,
        },
        messageContent: campaignContent,
        mediaUrl: campaignMediaUrl || undefined,
        isImmediate: campaignScheduleType === 'immediate',
        scheduledAt,
        intervalSeconds: campaignIntervalSec,
      });

      toast.success(
        campaignScheduleType === 'immediate'
          ? 'Đã khởi tạo và bắt đầu gửi chiến dịch!'
          : 'Đã lên lịch chiến dịch thành công!',
      );
      setIsCampaignModalOpen(false);
      const updatedList = await AutomationService.getCampaigns();
      setCampaigns(updatedList);
    } catch (err: any) {
      toast.error(err?.message || 'Không thể tạo chiến dịch');
    } finally {
      setCreatingCampaign(false);
    }
  };

  const handleCancelCampaign = async (id: string) => {
    try {
      await AutomationService.cancelCampaign(id);
      toast.success('Đã hủy chiến dịch');
      const updatedList = await AutomationService.getCampaigns();
      setCampaigns(updatedList);
    } catch (err: any) {
      toast.error(err?.message || 'Không thể hủy chiến dịch');
    }
  };

  const handleDeleteCampaign = async (id: string) => {
    if (!confirm('Bạn có chắc chắn muốn xóa chiến dịch này không?')) return;
    try {
      await AutomationService.deleteCampaign(id);
      toast.success('Đã xóa chiến dịch');
      setCampaigns(campaigns.filter((c) => c.id !== id));
    } catch (err: any) {
      toast.error(err?.message || 'Không thể xóa chiến dịch');
    }
  };

  // ── Handlers: Follow-up Rules ──
  const handleOpenNewFollowUpModal = () => {
    setFollowUpStep(1);
    setRuleName('Kịch bản chăm sóc khách im lặng sau 24h');
    setRuleCondition('no_reply');
    setRuleSteps([
      {
        stepNumber: 1,
        delayHours: 24,
        content: 'Dạ shop chào {ten} ạ, shop thấy mình đang quan tâm sản phẩm mà chưa thấy phản hồi. Không biết shop có thể hỗ trợ thêm thông tin gì cho mình không ạ?',
      },
    ]);
    setRuleSelectedChannelIds([]);
    setIsFollowUpModalOpen(true);
  };

  const handleAddFollowUpStep = () => {
    const nextStepNum = ruleSteps.length + 1;
    const lastDelay = ruleSteps[ruleSteps.length - 1]?.delayHours || 24;
    setRuleSteps([
      ...ruleSteps,
      {
        stepNumber: nextStepNum,
        delayHours: lastDelay + 24,
        content: `Chào {ten} ạ, shop xin gửi thêm ưu đãi giảm 10% cho bạn nếu đặt hàng hôm nay nhé!`,
      },
    ]);
  };

  const handleRemoveFollowUpStep = (idx: number) => {
    if (ruleSteps.length <= 1) {
      toast.error('Phải có tối thiểu 1 bước gửi tin');
      return;
    }
    const updated = ruleSteps.filter((_, i) => i !== idx).map((s, i) => ({ ...s, stepNumber: i + 1 }));
    setRuleSteps(updated);
  };

  const handleSaveFollowUpRuleSubmit = async () => {
    if (!ruleName.trim()) {
      toast.error('Vui lòng nhập tên quy tắc');
      return;
    }

    setSavingRule(true);
    try {
      await AutomationService.createFollowUpRule({
        name: ruleName,
        condition: ruleCondition,
        delayHours: ruleSteps[0]?.delayHours || 24,
        maxTimes: ruleSteps.length,
        steps: ruleSteps,
        channelIds: ruleSelectedChannelIds,
        excludeTagIds: ruleExcludeTagIds,
        isEnabled: true,
      });

      toast.success('Đã tạo quy tắc follow-up tự động!');
      setIsFollowUpModalOpen(false);
      const updatedRules = await AutomationService.getFollowUpRules();
      setFollowUpRules(updatedRules);
    } catch (err: any) {
      toast.error(err?.message || 'Không thể tạo quy tắc');
    } finally {
      setSavingRule(false);
    }
  };

  const handleToggleRule = async (id: string, currentEnabled: boolean) => {
    try {
      await AutomationService.toggleFollowUpRule(id, !currentEnabled);
      setFollowUpRules(
        followUpRules.map((r) => (r.id === id ? { ...r, isEnabled: !currentEnabled } : r)),
      );
      toast.success(`Đã ${!currentEnabled ? 'bật' : 'tắt'} quy tắc follow-up`);
    } catch (err: any) {
      toast.error(err?.message || 'Không thể đổi trạng thái quy tắc');
    }
  };

  const handleDeleteRule = async (id: string) => {
    if (!confirm('Bạn có chắc chắn muốn xóa quy tắc này?')) return;
    try {
      await AutomationService.deleteFollowUpRule(id);
      toast.success('Đã xóa quy tắc follow-up');
      setFollowUpRules(followUpRules.filter((r) => r.id !== id));
    } catch (err: any) {
      toast.error(err?.message || 'Không thể xóa quy tắc');
    }
  };

  const handleRunFollowUpNow = async () => {
    try {
      const res = await AutomationService.runFollowUpNow();
      toast.success(`Đã quét xong: Đã gửi ${res.sent} tin nhắc khách.`);
    } catch (err: any) {
      toast.error(err?.message || 'Không thể chạy quét follow-up');
    }
  };

  // ── Handlers: Birthday Config ──
  const handleInsertTag = (tag: string) => {
    setBirthdayTemplate((prev) => prev + ` ${tag}`);
  };

  const handleSelectBirthdayTemplate = (tplText: string) => {
    setBirthdayTemplate(tplText);
    setIsBirthdayTemplatesModalOpen(false);
  };

  const handleSaveBirthdayConfigSubmit = async () => {
    setSavingBirthday(true);
    try {
      await AutomationService.saveBirthdayConfig({
        isEnabled: birthdayEnabled,
        messageTemplate: birthdayTemplate,
        sendHour: birthdaySendHour,
        minBirthYear: birthdayMinYear ? parseInt(birthdayMinYear, 10) : undefined,
        maxBirthYear: birthdayMaxYear ? parseInt(birthdayMaxYear, 10) : undefined,
        channelIds: birthdaySelectedChannels,
      });
      toast.success('Đã lưu cấu hình chúc mừng sinh nhật tự động!');
      const stats = await AutomationService.getTodayBirthdayStats();
      setBirthdayStats(stats);
    } catch (err: any) {
      toast.error(err?.message || 'Không thể lưu cấu hình sinh nhật');
    } finally {
      setSavingBirthday(false);
    }
  };

  const handleRunBirthdayNow = async () => {
    try {
      const res = await AutomationService.runBirthdayNow();
      toast.success(`Đã gửi thành công ${res.sent} lời chúc sinh nhật hôm nay!`);
      const stats = await AutomationService.getTodayBirthdayStats();
      setBirthdayStats(stats);
    } catch (err: any) {
      toast.error(err?.message || 'Không thể chạy gửi tin sinh nhật');
    }
  };

  const handleSendTestBirthday = async () => {
    if (!testConversationId.trim()) {
      toast.error('Vui lòng nhập Conversation ID để gửi thử');
      return;
    }
    try {
      await AutomationService.sendBirthdayTest(testConversationId, birthdayTemplate);
      toast.success('Đã gửi thử nghiệm tin nhắn sinh nhật thành công!');
      setIsBirthdayTestModalOpen(false);
    } catch (err: any) {
      toast.error(err?.message || 'Không thể gửi thử');
    }
  };

  return (
    <>
      <Topbar title="Gửi hàng loạt & Khuyến mại (Broadcast & Automation)" />
      <FeatureGate featureKey="broadcast">
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 md:p-6 space-y-4 sm:space-y-6 select-none bg-background text-foreground transition-colors duration-200">
        
        {/* Navigation Sub-Tabs Bar */}
        <div className="flex items-center justify-between border-b border-border pb-2.5 sm:pb-3 flex-wrap gap-2 sm:gap-3">
          <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-0.5 w-full sm:w-auto">
            <Button
              variant={activeTab === 'broadcast' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setActiveTab('broadcast')}
              className="text-xs font-semibold gap-1.5 flex-1 sm:flex-none justify-center h-8 sm:h-9"
            >
              <Megaphone className="w-4 h-4" /> <span>Gửi hàng loạt</span>
            </Button>

            <Button
              variant={activeTab === 'followup' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setActiveTab('followup')}
              className="text-xs font-semibold gap-1.5 flex-1 sm:flex-none justify-center h-8 sm:h-9"
            >
              <Clock className="w-4 h-4" /> <span>Follow-up</span>
            </Button>

            <Button
              variant={activeTab === 'birthday' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setActiveTab('birthday')}
              className="text-xs font-semibold gap-1.5 flex-1 sm:flex-none justify-center h-8 sm:h-9"
            >
              <Gift className="w-4 h-4" /> <span>Sinh nhật</span>
            </Button>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={loadMasterData}
            disabled={loading}
            className="text-xs gap-1 h-8 shrink-0 ml-auto sm:ml-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Làm mới</span>
          </Button>
        </div>

        {/* ================= TAB 1: GỬI HÀNG LOẠT ================= */}
        {activeTab === 'broadcast' && (
          <div className="space-y-5">
            <p className="text-xs text-muted-foreground font-medium">
              Re-Marketing — nhắc khách cũ, gửi thông báo khuyến mại đúng luật, tích hợp hệ thống Anti-ban chống khoá tài khoản.
            </p>

            <Card className="border-amber-500/30 bg-amber-500/5 shadow-xs">
              <CardContent className="p-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-2.5 text-xs text-foreground font-medium">
                  <ShieldAlert className="w-4 h-4 text-amber-500 shrink-0" />
                  <span>Hệ thống Anti-Ban đang áp dụng giãn cách tối thiểu và giới hạn an toàn để bảo vệ tài khoản.</span>
                </div>
                <Link href="/dashboard/settings/anti-ban">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-xs text-primary font-semibold h-7"
                  >
                    Xem cấu hình Anti-ban
                  </Button>
                </Link>
              </CardContent>
            </Card>

            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-3">
                <Button
                  onClick={handleOpenNewCampaignModal}
                  size="sm"
                  className="text-xs font-semibold gap-1.5 h-9"
                >
                  <Plus className="w-4 h-4" /> Tạo chiến dịch mới
                </Button>
                <span className="text-xs text-muted-foreground">
                  Tạo chiến dịch gửi tin hàng loạt cho khách theo quy trình 4 bước chuẩn hóa.
                </span>
              </div>
            </div>

            <Card className="border-border bg-card shadow-xs">
              <CardHeader className="pb-3 border-b border-border">
                <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                  <Clock className="w-4 h-4 text-primary" /> Danh sách chiến dịch ({campaigns.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-b border-border bg-muted/40">
                        <TableHead className="text-xs font-semibold uppercase px-4 py-2.5">ID</TableHead>
                        <TableHead className="text-xs font-semibold uppercase px-4 py-2.5">TÊN CHIẾN DỊCH</TableHead>
                        <TableHead className="text-xs font-semibold uppercase px-4 py-2.5">ĐỐI TƯỢNG</TableHead>
                        <TableHead className="text-xs font-semibold uppercase px-4 py-2.5">NỀN TẢNG</TableHead>
                        <TableHead className="text-xs font-semibold uppercase px-4 py-2.5">LỊCH GỬI</TableHead>
                        <TableHead className="text-xs font-semibold uppercase px-4 py-2.5">TRẠNG THÁI</TableHead>
                        <TableHead className="text-xs font-semibold uppercase px-4 py-2.5">TIẾN ĐỘ</TableHead>
                        <TableHead className="text-xs font-semibold uppercase px-4 py-2.5 text-right pr-6">THAO TÁC</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {loading ? (
                        <TableRow>
                          <TableCell colSpan={8} className="py-8 text-center text-xs text-muted-foreground">
                            Đang tải danh sách chiến dịch...
                          </TableCell>
                        </TableRow>
                      ) : campaigns.length > 0 ? (
                        campaigns.map((c) => (
                          <TableRow key={c.id} className="hover:bg-muted/40 text-xs">
                            <TableCell className="px-4 py-3 font-mono font-bold text-primary">
                              {c.id.substring(0, 8)}
                            </TableCell>
                            <TableCell className="px-4 py-3 font-medium text-foreground">
                              {c.name}
                            </TableCell>
                            <TableCell className="px-4 py-3 text-muted-foreground">
                              {c.audienceType === 'all'
                                ? 'Tất cả'
                                : c.audienceType === 'tag'
                                ? 'Theo Nhãn'
                                : c.audienceType === 'group'
                                ? 'Theo Nhóm KH'
                                : 'Tùy chỉnh'}
                            </TableCell>
                            <TableCell className="px-4 py-3 text-muted-foreground uppercase font-mono">
                              {c.platform}
                            </TableCell>
                            <TableCell className="px-4 py-3 text-muted-foreground">
                              {c.scheduleText || (c.isImmediate ? 'Gửi ngay' : 'Đã lên lịch')}
                            </TableCell>
                            <TableCell className="px-4 py-3">
                              <Badge
                                variant="outline"
                                className={
                                  c.status === 'completed'
                                    ? 'text-[10px] border-emerald-500/30 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10'
                                    : c.status === 'running'
                                    ? 'text-[10px] border-blue-500/30 text-blue-600 dark:text-blue-400 bg-blue-500/10 animate-pulse'
                                    : c.status === 'scheduled'
                                    ? 'text-[10px] border-amber-500/30 text-amber-600 dark:text-amber-400 bg-amber-500/10'
                                    : c.status === 'cancelled'
                                    ? 'text-[10px] border-zinc-500/30 text-zinc-600 bg-zinc-500/10'
                                    : 'text-[10px]'
                                }
                              >
                                {c.status === 'completed'
                                  ? 'Hoàn thành'
                                  : c.status === 'running'
                                  ? 'Đang gửi'
                                  : c.status === 'scheduled'
                                  ? 'Đã lên lịch'
                                  : c.status === 'cancelled'
                                  ? 'Đã hủy'
                                  : c.status === 'paused'
                                  ? 'Tạm dừng (Anti-ban)'
                                  : 'Nháp'}
                              </Badge>
                            </TableCell>
                            <TableCell className="px-4 py-3 font-mono text-muted-foreground">
                              {c.progress}
                            </TableCell>
                            <TableCell className="px-4 py-3 text-right pr-6 space-x-1">
                              {c.status === 'scheduled' && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleCancelCampaign(c.id)}
                                  className="h-7 px-2 text-xs text-amber-600 hover:text-amber-700"
                                >
                                  Hủy
                                </Button>
                              )}
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDeleteCampaign(c.id)}
                                className="h-7 px-2 text-xs text-rose-500 hover:text-rose-600"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell colSpan={8} className="py-12 text-center text-xs text-muted-foreground">
                            Chưa có chiến dịch nào — nhấn nút &ldquo;Tạo chiến dịch mới&rdquo; ở trên để bắt đầu.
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
              Tự nhắc khách im lặng quá ngưỡng theo kịch bản chuỗi nhiều bước (Multi-step Sequence) — tăng tỷ lệ chốt đơn tự động. Reset chu kỳ khi khách hàng phản hồi lại.
            </p>

            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-3">
                <Button
                  onClick={handleOpenNewFollowUpModal}
                  size="sm"
                  className="text-xs font-semibold gap-1.5 h-9"
                >
                  <Plus className="w-4 h-4" /> Thêm quy tắc follow-up
                </Button>
                <span className="text-xs text-muted-foreground">
                  Tạo kịch bản chuỗi tin nhắn tự động nhắc khách theo thời gian.
                </span>
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={handleRunFollowUpNow}
                className="text-xs font-medium h-9 gap-1.5"
              >
                <Play className="w-3.5 h-3.5 text-emerald-500" />
                <span>Chạy quét ngay</span>
              </Button>
            </div>

            <Card className="border-border bg-card shadow-xs">
              <CardHeader className="pb-3 border-b border-border">
                <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                  <Clock className="w-4 h-4 text-primary" /> Danh sách quy tắc ({followUpRules.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-b border-border bg-muted/40">
                        <TableHead className="text-xs font-semibold uppercase px-4 py-2.5">TÊN QUY TẮC</TableHead>
                        <TableHead className="text-xs font-semibold uppercase px-4 py-2.5">ĐIỀU KIỆN</TableHead>
                        <TableHead className="text-xs font-semibold uppercase px-4 py-2.5">CHUỖI BƯỚC GỬI</TableHead>
                        <TableHead className="text-xs font-semibold uppercase px-4 py-2.5">TÀI KHOẢN ÁP DỤNG</TableHead>
                        <TableHead className="text-xs font-semibold uppercase px-4 py-2.5">TRẠNG THÁI</TableHead>
                        <TableHead className="text-xs font-semibold uppercase px-4 py-2.5 text-right pr-6">THAO TÁC</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {loading ? (
                        <TableRow>
                          <TableCell colSpan={6} className="py-8 text-center text-xs text-muted-foreground">
                            Đang tải danh sách quy tắc...
                          </TableCell>
                        </TableRow>
                      ) : followUpRules.length > 0 ? (
                        followUpRules.map((r) => (
                          <TableRow key={r.id} className="hover:bg-muted/40 text-xs">
                            <TableCell className="px-4 py-3 font-medium text-foreground">
                              {r.name}
                            </TableCell>
                            <TableCell className="px-4 py-3 text-muted-foreground">
                              {r.condition === 'no_reply'
                                ? 'KH nhắn, shop chưa trả lời'
                                : r.condition === 'no_inbound'
                                ? 'Shop nhắn, KH chưa phản hồi'
                                : 'Tùy chỉnh'}
                            </TableCell>
                            <TableCell className="px-4 py-3 font-medium text-foreground">
                              {r.steps && r.steps.length > 0 ? (
                                <div className="flex items-center gap-1 flex-wrap">
                                  {r.steps.map((s) => (
                                    <Badge key={s.stepNumber} variant="secondary" className="text-[10px]">
                                      B{s.stepNumber}: sau {s.delayHours}h
                                    </Badge>
                                  ))}
                                </div>
                              ) : (
                                <span>Sau {r.delayHours}h ({r.maxTimes} lần)</span>
                              )}
                            </TableCell>
                            <TableCell className="px-4 py-3 text-muted-foreground">
                              {r.channelIds.length === 0 ? 'Tất cả kênh' : `${r.channelIds.length} kênh`}
                            </TableCell>
                            <TableCell className="px-4 py-3">
                              <Switch
                                checked={r.isEnabled}
                                onCheckedChange={() => handleToggleRule(r.id, r.isEnabled)}
                              />
                            </TableCell>
                            <TableCell className="px-4 py-3 text-right pr-6">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDeleteRule(r.id)}
                                className="h-7 px-2 text-xs text-rose-500 hover:text-rose-600"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell colSpan={6} className="py-12 text-center text-xs text-muted-foreground">
                            Chưa có quy tắc follow-up nào. Nhấn &ldquo;Thêm quy tắc&rdquo; để bắt đầu tự động hóa chăm sóc khách.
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
              Hệ thống tự động quét và gửi lời chúc mừng sinh nhật kèm Voucher tới khách hàng có ngày sinh trùng hôm nay, mỗi khách nhận 1 lần/năm.
            </p>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column: Config Form */}
              <Card className="lg:col-span-8 border-border bg-card shadow-xs">
                <CardHeader className="pb-3 border-b border-border flex flex-row items-center justify-between">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                    <Gift className="w-4 h-4 text-primary" /> Cấu hình Lời chúc Sinh nhật
                  </CardTitle>
                  <Badge
                    variant="outline"
                    className={
                      birthdayEnabled
                        ? 'text-[10px] border-emerald-500/30 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10'
                        : 'text-[10px] border-zinc-500/30 text-zinc-500 bg-zinc-500/10'
                    }
                  >
                    {birthdayEnabled ? 'Job đang chạy tự động' : 'Tạm dừng'}
                  </Badge>
                </CardHeader>

                <CardContent className="p-6 space-y-5">
                  <div className="flex items-center justify-between p-3.5 rounded-xl border border-border bg-muted/20 hover:bg-muted/40 transition">
                    <div className="space-y-0.5">
                      <Label htmlFor="birthday-switch" className="text-xs font-bold cursor-pointer block text-foreground">
                        Bật chúc mừng sinh nhật tự động
                      </Label>
                      <p className="text-[11px] text-muted-foreground">
                        Tự động quét và gửi lời chúc kèm ưu đãi vào lúc {birthdaySendHour} hàng ngày
                      </p>
                    </div>
                    <Switch
                      checked={birthdayEnabled}
                      onCheckedChange={setBirthdayEnabled}
                      id="birthday-switch"
                    />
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

                  {/* Live Mobile-like Preview */}
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-muted-foreground">Xem trước tin nhắn thực tế</Label>
                    <div className="p-4 rounded-xl border border-border bg-muted/30 max-w-md">
                      <div className="p-3 rounded-2xl rounded-tl-sm bg-primary text-primary-foreground text-xs leading-relaxed shadow-xs">
                        {birthdayTemplate
                          .replace(/{ten}/g, 'Chị Lan')
                          .replace(/{phone}/g, '0901234567')
                          .replace(/{ngay}/g, new Date().toLocaleDateString('vi-VN'))
                          .replace(/{gio}/g, `${new Date().getHours()}:${new Date().getMinutes() < 10 ? '0' : ''}${new Date().getMinutes()}`)}
                      </div>
                      <div className="text-[10px] text-muted-foreground mt-1 text-right">
                        Hôm nay • {birthdaySendHour}
                      </div>
                    </div>
                  </div>

                  {/* Settings grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-medium">Giờ gửi tự động</Label>
                      <Select value={birthdaySendHour} onValueChange={setBirthdaySendHour}>
                        <SelectTrigger className="text-xs h-9">
                          <SelectValue placeholder="Giờ gửi" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="07:00" className="text-xs">07:00 Sáng</SelectItem>
                          <SelectItem value="08:00" className="text-xs">08:00 Sáng (Khuyên dùng)</SelectItem>
                          <SelectItem value="09:00" className="text-xs">09:00 Sáng</SelectItem>
                          <SelectItem value="10:00" className="text-xs">10:00 Sáng</SelectItem>
                          <SelectItem value="14:00" className="text-xs">14:00 Chiều</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-medium">Lọc năm sinh từ</Label>
                      <Input
                        value={birthdayMinYear}
                        onChange={(e) => setBirthdayMinYear(e.target.value)}
                        placeholder="vd 1980"
                        className="text-xs h-9"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-medium">Đến năm sinh</Label>
                      <Input
                        value={birthdayMaxYear}
                        onChange={(e) => setBirthdayMaxYear(e.target.value)}
                        placeholder="vd 2010"
                        className="text-xs h-9"
                      />
                    </div>
                  </div>

                  {/* Account / Channel selection */}
                  <div className="space-y-2">
                    <Label className="text-xs font-medium">
                      Phạm vi tài khoản gửi <span className="text-muted-foreground font-normal">(không chọn = tất cả tài khoản kết nối)</span>
                    </Label>
                    <div className="space-y-2 p-3 rounded-lg border border-border bg-muted/20 max-h-36 overflow-y-auto">
                      {channels.length > 0 ? (
                        channels.map((chan) => {
                          const isChecked = birthdaySelectedChannels.includes(chan.id);
                          return (
                            <label key={chan.id} className="flex items-center gap-2 cursor-pointer text-xs font-medium">
                              <Checkbox
                                checked={isChecked}
                                onCheckedChange={(checked) => {
                                  if (checked) {
                                    setBirthdaySelectedChannels([...birthdaySelectedChannels, chan.id]);
                                  } else {
                                    setBirthdaySelectedChannels(birthdaySelectedChannels.filter((id) => id !== chan.id));
                                  }
                                }}
                              />
                              <span className="uppercase font-mono text-[11px] text-muted-foreground">[{chan.platform}]</span>
                              <span>{chan.name}</span>
                            </label>
                          );
                        })
                      ) : (
                        <p className="text-xs text-muted-foreground italic">Chưa có kênh nào được kết nối.</p>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center justify-between gap-3 pt-3 border-t border-border flex-wrap">
                    <div className="flex items-center gap-2">
                      <Button
                        onClick={handleSaveBirthdayConfigSubmit}
                        disabled={savingBirthday}
                        size="sm"
                        className="text-xs font-semibold gap-1.5 h-9"
                      >
                        <Check className="w-4 h-4" />
                        <span>{savingBirthday ? 'Đang lưu...' : 'Lưu cấu hình'}</span>
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleRunBirthdayNow}
                        className="text-xs font-medium h-9"
                      >
                        <Play className="w-3.5 h-3.5 text-emerald-500 mr-1" /> Chạy gửi ngay hôm nay
                      </Button>
                    </div>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setIsBirthdayTestModalOpen(true)}
                      className="text-xs font-medium h-9"
                    >
                      🚀 Gửi thử nghiệm
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Right Column: Status & Rules */}
              <Card className="lg:col-span-4 border-border bg-card shadow-xs">
                <CardHeader className="pb-3 border-b border-border">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                    <Clock className="w-4 h-4 text-primary" /> Hôm nay ({new Date().toLocaleDateString('vi-VN')})
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-5 space-y-4">
                  <div className="p-4 rounded-xl bg-primary/10 border border-primary/20 space-y-1">
                    <span className="text-xs font-medium text-muted-foreground">Tổng KH sinh nhật hôm nay</span>
                    <p className="text-2xl font-bold text-primary">
                      {birthdayStats.totalToday} <span className="text-xs font-normal text-foreground">khách hàng</span>
                    </p>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground pt-2">
                      <span>Đã gửi: <strong className="text-emerald-600">{birthdayStats.sentToday}</strong></span>
                      <span>Chờ gửi: <strong className="text-amber-600">{birthdayStats.pendingToday}</strong></span>
                    </div>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-border text-[11px] text-muted-foreground leading-relaxed">
                    <div className="flex items-center gap-1.5 text-foreground font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      <span>Mỗi KH nhận tối đa 1 lời chúc/năm.</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-foreground font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      <span>Tự động giãn cách theo Anti-ban.</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-foreground font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      <span>Tự động chèn Tên, Ngày sinh của từng khách.</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </div>
      </FeatureGate>

      {/* ================= MODAL: TẠO CHIẾN DỊCH GỬI HÀNG LOẠT (4 BƯỚC) ================= */}
      <Dialog open={isCampaignModalOpen} onOpenChange={setIsCampaignModalOpen}>
        <DialogContent className="w-[95vw] sm:max-w-[680px] max-h-[92vh] flex flex-col p-0 overflow-hidden rounded-2xl">
          <DialogHeader className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-border bg-muted/20">
            <DialogTitle className="text-base font-semibold flex items-center gap-2">
              <Megaphone className="w-5 h-5 text-primary" />
              <span>Tạo chiến dịch gửi tin hàng loạt</span>
            </DialogTitle>
            <DialogDescription className="text-xs">
              Quy trình 4 bước tạo chiến dịch gửi tin khuyến mại, remarketing an toàn.
            </DialogDescription>
          </DialogHeader>

          {/* Stepper Header */}
          <div className="px-4 sm:px-6 pt-3 sm:pt-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 sm:gap-2">
              {[
                { step: 1, label: 'Kênh & Nền tảng' },
                { step: 2, label: 'Đối tượng' },
                { step: 3, label: 'Nội dung tin' },
                { step: 4, label: 'Lên lịch' },
              ].map((s) => (
                <button
                  key={s.step}
                  type="button"
                  onClick={() => setCampaignStep(s.step as 1 | 2 | 3 | 4)}
                  className={`p-1.5 sm:p-2 rounded-lg text-xs font-medium text-center transition border ${
                    campaignStep === s.step
                      ? 'bg-primary text-primary-foreground font-semibold border-primary shadow-xs'
                      : 'bg-muted/40 text-muted-foreground border-border hover:text-foreground'
                  }`}
                >
                  <div className="text-[11px] sm:text-xs">Bước {s.step}</div>
                  <div className="text-[9px] sm:text-[10px] truncate">{s.label}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-3.5 sm:py-4 space-y-4">
            {/* BƯỚC 1: KÊNH & NỀN TẢNG */}
            {campaignStep === 1 && (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Tên chiến dịch *</Label>
                  <Input
                    value={campaignName}
                    onChange={(e) => setCampaignName(e.target.value)}
                    placeholder="vd: Khuyến mại 2/9 - Giảm 20% toàn shop"
                    className="text-xs h-9"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Nền tảng gửi tin</Label>
                  <Select value={campaignPlatform} onValueChange={setCampaignPlatform}>
                    <SelectTrigger className="text-xs h-9">
                      <SelectValue placeholder="Chọn nền tảng" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all" className="text-xs">Tất cả nền tảng</SelectItem>
                      <SelectItem value="zalo" className="text-xs">Zalo Cá nhân / Zalo OA</SelectItem>
                      <SelectItem value="facebook" className="text-xs">Facebook Fanpage</SelectItem>
                      <SelectItem value="telegram" className="text-xs">Telegram</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Tài khoản gửi cụ thể</Label>
                  <Select value={campaignChannelId} onValueChange={setCampaignChannelId}>
                    <SelectTrigger className="text-xs h-9">
                      <SelectValue placeholder="Chọn tài khoản" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all" className="text-xs">Mọi tài khoản kết nối</SelectItem>
                      {channels.map((ch) => (
                        <SelectItem key={ch.id} value={ch.id} className="text-xs">
                          [{ch.platform.toUpperCase()}] {ch.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}

            {/* BƯỚC 2: ĐỐI TƯỢNG */}
            {campaignStep === 2 && (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Bộ lọc đối tượng nhận tin</Label>
                  <Select value={campaignAudienceType} onValueChange={setCampaignAudienceType}>
                    <SelectTrigger className="text-xs h-9">
                      <SelectValue placeholder="Chọn đối tượng" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all" className="text-xs">Tất cả khách hàng</SelectItem>
                      <SelectItem value="tag" className="text-xs">Lọc theo Nhãn khách hàng (Tags)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {campaignAudienceType === 'tag' && (
                  <div className="space-y-2">
                    <Label className="text-xs font-medium">Chọn các nhãn khách hàng mục tiêu</Label>
                    <div className="flex flex-wrap gap-2 p-3 rounded-lg border border-border bg-muted/20 max-h-40 overflow-y-auto">
                      {tags.length > 0 ? (
                        tags.map((t) => {
                          const isSelected = campaignSelectedTagIds.includes(t.id);
                          return (
                            <Badge
                              key={t.id}
                              variant={isSelected ? 'default' : 'outline'}
                              onClick={() => {
                                if (isSelected) {
                                  setCampaignSelectedTagIds(campaignSelectedTagIds.filter((id) => id !== t.id));
                                } else {
                                  setCampaignSelectedTagIds([...campaignSelectedTagIds, t.id]);
                                }
                              }}
                              className="cursor-pointer text-xs py-1 px-2.5 transition"
                              style={isSelected ? { backgroundColor: t.color } : { borderColor: t.color }}
                            >
                              {t.name}
                            </Badge>
                          );
                        })
                      ) : (
                        <p className="text-xs text-muted-foreground italic">Chưa có thẻ nhãn nào.</p>
                      )}
                    </div>
                  </div>
                )}

                <div className="p-3.5 rounded-lg border border-primary/20 bg-primary/5 flex items-center justify-between">
                  <span className="text-xs font-medium text-foreground">Số lượng khách hàng dự kiến nhận:</span>
                  <span className="text-sm font-bold text-primary">
                    {campaignEstimatedCount !== null ? `${campaignEstimatedCount} khách hàng` : 'Đang tính toán...'}
                  </span>
                </div>
              </div>
            )}

            {/* BƯỚC 3: NỘI DUNG */}
            {campaignStep === 3 && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between flex-wrap gap-2 text-xs">
                    <Label className="font-semibold">Nội dung tin nhắn *</Label>
                    <div className="flex items-center gap-1 text-[11px] text-muted-foreground flex-wrap">
                      <span>Chèn biến:</span>
                      {['{ten}', '{phone}', '{gio}'].map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setCampaignContent((prev) => prev + ` ${t}`)}
                          className="px-1.5 py-0.5 rounded bg-muted hover:bg-primary hover:text-primary-foreground font-mono text-[10px] font-medium border border-border"
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>

                  <Textarea
                    rows={4}
                    value={campaignContent}
                    onChange={(e) => setCampaignContent(e.target.value)}
                    placeholder="Nhập nội dung tin nhắn gửi hàng loạt..."
                    className="text-xs resize-y"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Link hình ảnh / banner đính kèm (tùy chọn)</Label>
                  <Input
                    value={campaignMediaUrl}
                    onChange={(e) => setCampaignMediaUrl(e.target.value)}
                    placeholder="https://..."
                    className="text-xs h-9"
                  />
                </div>

                {/* Live Mobile Preview */}
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-muted-foreground">Xem trước tin nhắn</Label>
                  <div className="p-4 rounded-xl border border-border bg-muted/30 max-w-sm">
                    {campaignMediaUrl && (
                      <div className="mb-2 rounded-lg overflow-hidden border border-border bg-black/10 aspect-video flex items-center justify-center text-xs text-muted-foreground">
                        [Hình ảnh đính kèm]
                      </div>
                    )}
                    <div className="p-3 rounded-2xl rounded-tl-sm bg-primary text-primary-foreground text-xs leading-relaxed shadow-xs">
                      {campaignContent.replace(/{ten}/g, 'Chị Lan').replace(/{phone}/g, '0901234567').replace(/{gio}/g, '14:30')}
                    </div>
                    <div className="text-[10px] text-muted-foreground mt-1 text-right">
                      {new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* BƯỚC 4: LÊN LỊCH & XÁC NHẬN */}
            {campaignStep === 4 && (
              <div className="space-y-4">
                <div className="space-y-3">
                  <Label className="text-xs font-semibold">Thời điểm gửi tin</Label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setCampaignScheduleType('immediate')}
                      className={`p-3 rounded-lg border text-left transition ${
                        campaignScheduleType === 'immediate'
                          ? 'border-primary bg-primary/5 ring-1 ring-primary'
                          : 'border-border bg-card'
                      }`}
                    >
                      <div className="text-xs font-semibold">Gửi ngay lập tức</div>
                      <div className="text-[11px] text-muted-foreground mt-0.5">Bắt đầu gửi ngay sau khi tạo</div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setCampaignScheduleType('scheduled')}
                      className={`p-3 rounded-lg border text-left transition ${
                        campaignScheduleType === 'scheduled'
                          ? 'border-primary bg-primary/5 ring-1 ring-primary'
                          : 'border-border bg-card'
                      }`}
                    >
                      <div className="text-xs font-semibold">Đặt lịch gửi</div>
                      <div className="text-[11px] text-muted-foreground mt-0.5">Tự động gửi vào giờ hẹn</div>
                    </button>
                  </div>
                </div>

                {campaignScheduleType === 'scheduled' && (
                  <div className="grid grid-cols-2 gap-3 p-3 rounded-lg border border-border bg-muted/20">
                    <div className="space-y-1">
                      <Label className="text-xs font-medium">Ngày gửi</Label>
                      <Input
                        type="date"
                        value={campaignScheduleDate}
                        onChange={(e) => setCampaignScheduleDate(e.target.value)}
                        className="text-xs h-9"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs font-medium">Giờ gửi</Label>
                      <Input
                        type="time"
                        value={campaignScheduleTime}
                        onChange={(e) => setCampaignScheduleTime(e.target.value)}
                        className="text-xs h-9"
                      />
                    </div>
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Khoảng cách giãn cách Anti-ban giữa 2 tin (giây)</Label>
                  <Input
                    type="number"
                    value={campaignIntervalSec}
                    onChange={(e) => setCampaignIntervalSec(Number(e.target.value))}
                    min={1}
                    className={`text-xs h-9 ${campaignIntervalSec < 10 ? 'border-amber-500 text-amber-600 dark:text-amber-400' : ''}`}
                  />
                  <span className="text-[11px] text-muted-foreground">Khuyến nghị an toàn: 10 - 30 giây để bảo vệ tài khoản khỏi checkpoint/khóa.</span>

                  {campaignIntervalSec < 10 && (
                    <div className="flex items-start gap-2 p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-400 text-[11px] mt-1.5 animate-in fade-in duration-200">
                      <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                      <div>
                        <strong>Cảnh báo nguy cơ khóa tài khoản (Anti-Ban Alert):</strong>
                        <p className="mt-0.5 leading-relaxed">
                          Giãn cách dưới <strong>10 giây</strong> có nguy cơ cao bị thuật toán nền tảng Zalo/Facebook quét checkpoint khóa tài khoản do hành vi spam tự động. Khuyến nghị an toàn: <strong>Từ 10 đến 30 giây</strong>.
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="p-3.5 rounded-lg border border-border bg-muted/30 text-xs space-y-1">
                  <div className="font-semibold text-foreground">Tóm tắt chiến dịch:</div>
                  <div className="text-muted-foreground">• Tên: <strong className="text-foreground">{campaignName}</strong></div>
                  <div className="text-muted-foreground">• Số người nhận dự kiến: <strong className="text-primary">{campaignEstimatedCount || 0} khách</strong></div>
                  <div className="text-muted-foreground">• Chế độ: <strong className="text-foreground">{campaignScheduleType === 'immediate' ? 'Gửi ngay' : `Hẹn lịch ${campaignScheduleDate} ${campaignScheduleTime}`}</strong></div>
                </div>
              </div>
            )}
          </div>

          <DialogFooter className="px-6 py-4 border-t border-border bg-muted/20 flex items-center justify-between">
            <div>
              {campaignStep > 1 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCampaignStep((campaignStep - 1) as any)}
                  className="text-xs h-8 gap-1"
                >
                  <ChevronLeft className="w-3.5 h-3.5" /> Quay lại
                </Button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsCampaignModalOpen(false)}
                className="text-xs h-8"
              >
                Hủy
              </Button>

              {campaignStep < 4 ? (
                <Button
                  size="sm"
                  onClick={() => setCampaignStep((campaignStep + 1) as any)}
                  className="text-xs h-8 gap-1"
                >
                  <span>Tiếp theo</span> <ChevronRight className="w-3.5 h-3.5" />
                </Button>
              ) : (
                <Button
                  size="sm"
                  onClick={handleCreateCampaignSubmit}
                  disabled={creatingCampaign}
                  className="text-xs h-8 font-semibold gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{creatingCampaign ? 'Đang tạo...' : 'Xác nhận & Khởi chạy'}</span>
                </Button>
              )}
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ================= MODAL: THÊM QUY TẮC FOLLOW-UP CHUỖI NHIỀU BƯỚC ================= */}
      <Dialog open={isFollowUpModalOpen} onOpenChange={setIsFollowUpModalOpen}>
        <DialogContent className="sm:max-w-[650px] max-h-[90vh] flex flex-col p-0 overflow-hidden">
          <DialogHeader className="px-6 py-4 border-b border-border bg-muted/20">
            <DialogTitle className="text-base font-semibold flex items-center gap-2">
              <Clock className="w-5 h-5 text-primary" />
              <span>Thêm quy tắc follow-up tự động</span>
            </DialogTitle>
            <DialogDescription className="text-xs">
              Thiết lập chuỗi tin nhắn nhắc nhở tự động khi khách hàng im lặng.
            </DialogDescription>
          </DialogHeader>

          {/* Stepper Header */}
          <div className="px-6 pt-4">
            <div className="grid grid-cols-4 gap-2">
              {[
                { step: 1, label: 'Điều kiện' },
                { step: 2, label: 'Chuỗi tin' },
                { step: 3, label: 'Tài khoản' },
                { step: 4, label: 'Xác nhận' },
              ].map((s) => (
                <button
                  key={s.step}
                  type="button"
                  onClick={() => setFollowUpStep(s.step as 1 | 2 | 3 | 4)}
                  className={`p-2 rounded-lg text-xs font-medium text-center transition border ${
                    followUpStep === s.step
                      ? 'bg-primary text-primary-foreground font-semibold border-primary shadow-xs'
                      : 'bg-muted/40 text-muted-foreground border-border hover:text-foreground'
                  }`}
                >
                  <div>Bước {s.step}</div>
                  <div className="text-[10px] truncate">{s.label}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
            {/* BƯỚC 1: TÊN & ĐIỀU KIỆN */}
            {followUpStep === 1 && (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Tên quy tắc *</Label>
                  <Input
                    value={ruleName}
                    onChange={(e) => setRuleName(e.target.value)}
                    placeholder="vd: Nhắc khách sau 24h chưa phản hồi báo giá"
                    className="text-xs h-9"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">Điều kiện kích hoạt</Label>
                  <Select value={ruleCondition} onValueChange={setRuleCondition}>
                    <SelectTrigger className="text-xs h-9">
                      <SelectValue placeholder="Chọn điều kiện" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="no_reply" className="text-xs">
                        Khách nhắn, Shop chưa trả lời quá X giờ
                      </SelectItem>
                      <SelectItem value="no_inbound" className="text-xs">
                        Shop nhắn, Khách hàng im lặng quá X giờ
                      </SelectItem>
                      <SelectItem value="custom" className="text-xs">
                        Mọi cuộc hội thoại không có tin mới quá X giờ
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}

            {/* BƯỚC 2: CHUỖI NHIỀU BƯỚC (MULTI-STEP SEQUENCE) */}
            {followUpStep === 2 && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-semibold">Các bước gửi trong chuỗi ({ruleSteps.length})</Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleAddFollowUpStep}
                    className="text-xs h-7 gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Thêm bước
                  </Button>
                </div>

                <div className="space-y-3">
                  {ruleSteps.map((st, idx) => (
                    <Card key={idx} className="border-border bg-card p-4 space-y-3 relative">
                      <div className="flex items-center justify-between">
                        <Badge variant="secondary" className="text-xs font-semibold">
                          Bước {st.stepNumber}
                        </Badge>
                        {ruleSteps.length > 1 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRemoveFollowUpStep(idx)}
                            className="h-6 px-1 text-xs text-rose-500 hover:text-rose-600"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        )}
                      </div>

                      <div className="grid grid-cols-3 gap-3">
                        <div className="space-y-1">
                          <Label className="text-[11px] font-medium">Gửi sau (giờ)</Label>
                          <Input
                            type="number"
                            value={st.delayHours}
                            onChange={(e) => {
                              const updated = [...ruleSteps];
                              updated[idx].delayHours = Number(e.target.value);
                              setRuleSteps(updated);
                            }}
                            min={1}
                            className="text-xs h-8"
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <Label className="text-[11px] font-medium">Nội dung tin nhắn bước {st.stepNumber}</Label>
                        <Textarea
                          rows={2}
                          value={st.content}
                          onChange={(e) => {
                            const updated = [...ruleSteps];
                            updated[idx].content = e.target.value;
                            setRuleSteps(updated);
                          }}
                          placeholder="Nội dung lời nhắn..."
                          className="text-xs resize-y"
                        />
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {/* BƯỚC 3: PHẠM VI TÀI KHOẢN & BỘ LỌC CHỐNG XUNG ĐỘT */}
            {followUpStep === 3 && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-xs font-semibold">
                    Phạm vi tài khoản áp dụng <span className="text-muted-foreground font-normal">(không chọn = áp dụng mọi tài khoản)</span>
                  </Label>

                  <div className="space-y-2 p-3 rounded-lg border border-border bg-muted/20 max-h-36 overflow-y-auto">
                    {channels.length > 0 ? (
                      channels.map((chan) => {
                        const isChecked = ruleSelectedChannelIds.includes(chan.id);
                        return (
                          <label key={chan.id} className="flex items-center gap-2 cursor-pointer text-xs font-medium">
                            <Checkbox
                              checked={isChecked}
                              onCheckedChange={(checked) => {
                                if (checked) {
                                  setRuleSelectedChannelIds([...ruleSelectedChannelIds, chan.id]);
                                } else {
                                  setRuleSelectedChannelIds(ruleSelectedChannelIds.filter((id) => id !== chan.id));
                                }
                              }}
                            />
                            <span className="uppercase font-mono text-[11px] text-muted-foreground">[{chan.platform}]</span>
                            <span>{chan.name}</span>
                          </label>
                        );
                      })
                    ) : (
                      <p className="text-xs text-muted-foreground italic">Chưa có kênh nào được kết nối.</p>
                    )}
                  </div>
                </div>

                {/* Bộ lọc Nhãn loại trừ (Tag Blacklist - Chống Conflict) */}
                <div className="space-y-2 pt-3 border-t border-border">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-semibold flex items-center gap-1.5 text-amber-700 dark:text-amber-400">
                      <ShieldAlert className="w-4 h-4" /> Bỏ qua các hội thoại có gắn nhãn sau:
                    </Label>
                    <span className="text-[11px] text-muted-foreground font-semibold">
                      Đã chọn: {ruleExcludeTagIds.length} nhãn
                    </span>
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    Hệ thống sẽ <strong>tự động bỏ qua không gửi follow-up</strong> đối với các cuộc hội thoại có các nhãn này (ví dụ: <em>Đã chốt đơn, Đã thanh toán, Không có nhu cầu</em>).
                  </p>

                  <div className="flex gap-1.5 flex-wrap bg-muted/30 p-3 rounded-lg border border-border max-h-36 overflow-y-auto">
                    {tags.length > 0 ? (
                      tags.map((t) => {
                        const isExcluded = ruleExcludeTagIds.includes(t.id);
                        return (
                          <Button
                            key={t.id}
                            type="button"
                            variant={isExcluded ? 'destructive' : 'outline'}
                            size="sm"
                            onClick={() => {
                              if (isExcluded) {
                                setRuleExcludeTagIds(ruleExcludeTagIds.filter((id) => id !== t.id));
                              } else {
                                setRuleExcludeTagIds([...ruleExcludeTagIds, t.id]);
                              }
                            }}
                            className="rounded-lg text-xs h-7 gap-1.5"
                          >
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: t.color }}
                            />
                            <span>{t.name}</span>
                            {isExcluded && <X className="w-3 h-3 ml-0.5" />}
                          </Button>
                        );
                      })
                    ) : (
                      <p className="text-xs text-muted-foreground italic">Chưa có nhãn nào trong hệ thống.</p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* BƯỚC 4: TÓM TẮT & XÁC NHẬN */}
            {followUpStep === 4 && (
              <div className="space-y-4">
                <div className="p-4 rounded-xl border border-border bg-muted/30 text-xs space-y-2">
                  <div className="font-semibold text-foreground">Tóm tắt kịch bản Follow-up:</div>
                  <div className="text-muted-foreground">• Tên: <strong className="text-foreground">{ruleName}</strong></div>
                  <div className="text-muted-foreground">• Điều kiện: <strong className="text-foreground">{ruleCondition === 'no_reply' ? 'KH nhắn, shop chưa trả lời' : 'Shop nhắn, KH im lặng'}</strong></div>
                  <div className="text-muted-foreground">• Chuỗi bước gửi: <strong className="text-primary">{ruleSteps.length} bước ({ruleSteps.map(s => `sau ${s.delayHours}h`).join(' ➔ ')})</strong></div>
                  <div className="text-muted-foreground">• Phạm vi: <strong className="text-foreground">{ruleSelectedChannelIds.length === 0 ? 'Tất cả tài khoản' : `${ruleSelectedChannelIds.length} tài khoản`}</strong></div>
                  <div className="text-muted-foreground">• Bỏ qua nhãn (Blacklist): <strong className={ruleExcludeTagIds.length > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-foreground'}>{ruleExcludeTagIds.length === 0 ? 'Không loại trừ' : `Bỏ qua ${ruleExcludeTagIds.length} nhãn`}</strong></div>
                  <div className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-2 font-medium">
                    ✓ Đã tự động kích hoạt bảo vệ: Bỏ qua hội thoại Đã hoàn tất hỗ trợ (Resolved), Khóa VIP và Chat nhóm.
                  </div>
                </div>
              </div>
            )}
          </div>

          <DialogFooter className="px-6 py-4 border-t border-border bg-muted/20 flex items-center justify-between">
            <div>
              {followUpStep > 1 && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setFollowUpStep((followUpStep - 1) as any)}
                  className="text-xs h-8 gap-1"
                >
                  <ChevronLeft className="w-3.5 h-3.5" /> Quay lại
                </Button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsFollowUpModalOpen(false)}
                className="text-xs h-8"
              >
                Hủy
              </Button>

              {followUpStep < 4 ? (
                <Button
                  size="sm"
                  onClick={() => setFollowUpStep((followUpStep + 1) as any)}
                  className="text-xs h-8 gap-1"
                >
                  <span>Tiếp theo</span> <ChevronRight className="w-3.5 h-3.5" />
                </Button>
              ) : (
                <Button
                  size="sm"
                  onClick={handleSaveFollowUpRuleSubmit}
                  disabled={savingRule}
                  className="text-xs h-8 font-semibold gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{savingRule ? 'Đang lưu...' : 'Lưu quy tắc'}</span>
                </Button>
              )}
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ================= MODAL: THƯ VIỆN MẪU LỜI CHÚC SINH NHẬT ================= */}
      <Dialog open={isBirthdayTemplatesModalOpen} onOpenChange={setIsBirthdayTemplatesModalOpen}>
        <DialogContent className="sm:max-w-[700px] max-h-[85vh] flex flex-col p-0">
          <DialogHeader className="px-6 py-4 border-b border-border bg-muted/20">
            <DialogTitle className="text-base font-semibold flex items-center gap-2">
              <Gift className="w-5 h-5 text-primary" />
              <span>Thư viện mẫu lời chúc sinh nhật</span>
            </DialogTitle>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {birthdayTemplatesList.map((tpl) => (
              <Card
                key={tpl.id}
                onClick={() => handleSelectBirthdayTemplate(tpl.text)}
                className="border-border bg-card p-4 hover:border-primary/50 transition cursor-pointer flex flex-col justify-between space-y-2 shadow-xs"
              >
                <Badge variant="secondary" className="text-[10px] w-fit">{tpl.category}</Badge>
                <p className="text-xs text-muted-foreground line-clamp-3 leading-relaxed">{tpl.text}</p>
                <span className="text-[11px] text-primary font-semibold">Chọn mẫu này →</span>
              </Card>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {/* ================= MODAL: GỬI THỬ NGHIỆM TIN SINH NHẬT ================= */}
      <Dialog open={isBirthdayTestModalOpen} onOpenChange={setIsBirthdayTestModalOpen}>
        <DialogContent className="sm:max-w-[450px]">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold">Gửi thử nghiệm lời chúc sinh nhật</DialogTitle>
            <DialogDescription className="text-xs">
              Nhập ID cuộc hội thoại để gửi thử nghiệm lời chúc sinh nhật.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">Conversation ID *</Label>
              <Input
                value={testConversationId}
                onChange={(e) => setTestConversationId(e.target.value)}
                placeholder="Dán ID cuộc hội thoại tại đây..."
                className="text-xs h-9"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsBirthdayTestModalOpen(false)}
              className="text-xs"
            >
              Hủy
            </Button>
            <Button
              size="sm"
              onClick={handleSendTestBirthday}
              className="text-xs font-semibold"
            >
              Gửi ngay
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
