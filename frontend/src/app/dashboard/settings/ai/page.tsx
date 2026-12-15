'use client';

import React, { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import Topbar from '@/components/layout/Topbar';
import { PageContainer } from '@/components/shared';
import {
  AiService,
  AutoKbLastRun,
  PersonaItem,
  ScenarioItem,
  SandboxChatResponse,
  IndustryCategory,
  IndustryTemplate,
  KnowledgeDocumentItem,
  KnowledgeDocumentDetails,
  VectorSearchResultItem,
} from '@/services/ai.service';
import { ChannelService, ChannelItem } from '@/services/channel.service';
import { ProductService } from '@/services/product.service';
import { TagService } from '@/services/tag.service';
import type { Tag } from '@/types/tag';
import {
  Bot,
  UserCheck,
  BookOpen,
  ScrollText,
  MessageSquare,
  Calculator,
  Check,
  RefreshCw,
} from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { TooltipProvider } from '@/components/ui/tooltip';
import {
  AiProviderId,
  AiMainTab,
  ChatMessage,
  MODEL_PRICING_CATALOG,
  HelpTip,
} from '@/components/ai-settings/types';
import { ConfigTab } from '@/components/ai-settings/ConfigTab';
import { PersonaTab } from '@/components/ai-settings/PersonaTab';
import { KnowledgeTab } from '@/components/ai-settings/KnowledgeTab';
import { ScenarioTab } from '@/components/ai-settings/ScenarioTab';
import { AutoKbCard } from '@/components/ai-settings/AutoKbCard';
import { ChatSandboxTab } from '@/components/ai-settings/ChatSandboxTab';
import { PricingModal } from '@/components/ai-settings/PricingModal';

export default function AiAssistantSettingsPage() {
  const [mainTab, setMainTab] = useState<AiMainTab>('config');
  const [pricingOpen, setPricingOpen] = useState(false);
  const [savingConfig, setSavingConfig] = useState(false);
  const [masterToggledOutside, setMasterToggledOutside] = useState(false);

  // Knowledge Base States
  const [knowledgeDocs, setKnowledgeDocs] = useState<KnowledgeDocumentItem[]>([]);
  const [knowledgeLoading, setKnowledgeLoading] = useState(false);
  const [vectorStats, setVectorStats] = useState({
    totalDocuments: 0,
    totalChunks: 0,
    embeddedProductsCount: 0,
    totalProductsCount: 0,
  });
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploading, setUploading] = useState(false);
  const [isTextModalOpen, setIsTextModalOpen] = useState(false);
  const [textDocTitle, setTextDocTitle] = useState('');
  const [textDocContent, setTextDocContent] = useState('');
  const [textDocSourceType, setTextDocSourceType] = useState('policy');
  const [savingTextDoc, setSavingTextDoc] = useState(false);
  const [selectedDocDetails, setSelectedDocDetails] = useState<KnowledgeDocumentDetails | null>(null);
  const [isChunkModalOpen, setIsChunkModalOpen] = useState(false);
  const [loadingDocDetails, setLoadingDocDetails] = useState(false);
  const [testSearchQuery, setTestSearchQuery] = useState('');
  const [testSearchLoading, setTestSearchLoading] = useState(false);
  const [testSearchResults, setTestSearchResults] = useState<VectorSearchResultItem[]>([]);
  const [isSyncingProducts, setIsSyncingProducts] = useState(false);

  // Entities
  const [channels, setChannels] = useState<ChannelItem[]>([]);
  const [shopTags, setShopTags] = useState<Tag[]>([]);
  const [categories, setCategories] = useState<string[]>([]);

  // Config States
  const [masterEnabled, setMasterEnabled] = useState(false);
  const [provider, setProvider] = useState<AiProviderId>('gemini');
  const [apiKeys, setApiKeys] = useState<Record<AiProviderId, string>>({
    gemini: '',
    openai: '',
    claude: '',
    deepseek: '',
  });
  const [testResult, setTestResult] = useState<{
    loading: boolean;
    success?: boolean;
    latencyMs?: number;
    error?: string;
  } | null>(null);
  const [selectedModels, setSelectedModels] = useState<Record<AiProviderId, string>>({
    gemini: 'gemini-2.5-flash',
    openai: 'gpt-4o-mini',
    claude: 'claude-3-5-haiku-20241022',
    deepseek: 'deepseek-chat',
  });
  const [contextCount, setContextCount] = useState(30);
  const [autoReplyLevel, setAutoReplyLevel] = useState<'L1' | 'L2'>('L1');
  const [typingDelayMin, setTypingDelayMin] = useState(2);
  const [typingDelayMax, setTypingDelayMax] = useState(5);
  const [handoverOnComplaint, setHandoverOnComplaint] = useState(true);
  const [messageDebounceSeconds, setMessageDebounceSeconds] = useState(5);
  const [aiCooldownSeconds, setAiCooldownSeconds] = useState(30);
  const [aiMaxPerHourPerChannel, setAiMaxPerHourPerChannel] = useState(30);
  const [aiMaxPerDayPerTenant, setAiMaxPerDayPerTenant] = useState(200);

  // Product Grounding
  const [productSearchEnabled, setProductSearchEnabled] = useState(true);
  const [prioritizeFeatured, setPrioritizeFeatured] = useState(true);
  const [maxProductResults, setMaxProductResults] = useState(3);
  const [allowedCategories, setAllowedCategories] = useState<string[]>([]);

  // Persona
  const [personas, setPersonas] = useState<PersonaItem[]>([]);
  const [selectedPersonaScope, setSelectedPersonaScope] = useState<'shared' | 'channel'>('shared');
  const [selectedChannelId, setSelectedChannelId] = useState<string>('');
  const [currentPersonaForm, setCurrentPersonaForm] = useState<PersonaItem>({
    scope: 'shared',
    name: 'Ngữ cảnh Chung (Toàn Shop)',
    rawMarkdown: '',
  });
  const [savingPersona, setSavingPersona] = useState(false);
  const [dbCategories, setDbCategories] = useState<IndustryCategory[]>([]);
  const [dbTemplates, setDbTemplates] = useState<IndustryTemplate[]>([]);
  const [loadingTemplates, setLoadingTemplates] = useState(false);

  // Scenarios & Exclusions
  const [scenarios, setScenarios] = useState<ScenarioItem[]>([]);
  const [excludedStages, setExcludedStages] = useState<string[]>(['closed', 'lost']);
  const [excludedTags, setExcludedTags] = useState<number[]>([]);
  const [autoKbEnabled, setAutoKbEnabled] = useState(false);
  const [cronHour, setCronHour] = useState('23:00');
  const [costCap, setCostCap] = useState(0.5);
  const [minMessagesPerConv, setMinMessagesPerConv] = useState(10);
  const [lookbackHours, setLookbackHours] = useState(24);
  const [runningAutoKb, setRunningAutoKb] = useState(false);
  const [autoKbLastRun, setAutoKbLastRun] = useState<AutoKbLastRun | null>(null);

  // Sandbox Chat
  const [simulatedChannelId, setSimulatedChannelId] = useState<string>('all');
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [simulating, setSimulating] = useState(false);
  const [lastDebugInfo, setLastDebugInfo] = useState<SandboxChatResponse | null>(null);

  const loadKnowledgeData = useCallback(async () => {
    setKnowledgeLoading(true);
    try {
      const [docs, stats] = await Promise.all([
        AiService.getKnowledgeDocuments(),
        AiService.getVectorStats(),
      ]);
      setKnowledgeDocs(docs);
      setVectorStats(stats);
    } catch (err) {
      console.error('Failed to load knowledge documents', err);
    } finally {
      setKnowledgeLoading(false);
    }
  }, []);

  useEffect(() => {
    async function loadData() {
      try {
        const [cfg, loadedPersonas, loadedScenarios, loadedChannels, loadedProducts, loadedTags] =
          await Promise.all([
            AiService.getConfig(),
            AiService.getPersonas(),
            AiService.getScenarios(),
            ChannelService.getChannels().catch(() => []),
            ProductService.getProducts().catch(() => []),
            TagService.listTags({ limit: 100 }).catch(() => ({ items: [] } as { items: Tag[] })),
          ]);

        setMasterEnabled(cfg.masterEnabled);
        setProvider(cfg.provider || 'gemini');
        if (cfg.apiKey) {
          setApiKeys((prev) => ({ ...prev, [cfg.provider]: cfg.apiKey }));
        }
        if (cfg.model) {
          const modelName =
            cfg.provider === 'gemini' &&
            (cfg.model === 'gemini-2.0-flash' || cfg.model === 'gemini-1.5-pro' || cfg.model === 'gemini-1.5-flash')
              ? 'gemini-2.5-flash'
              : cfg.model;
          setSelectedModels((prev) => ({ ...prev, [cfg.provider]: modelName }));
        }
        setContextCount(cfg.contextMessageCount || 30);
        setAutoReplyLevel(cfg.autoReplyLevel || 'L1');
        setTypingDelayMin(cfg.typingDelayMinSeconds ?? 2);
        setTypingDelayMax(cfg.typingDelayMaxSeconds ?? 5);
        setHandoverOnComplaint(cfg.handoverOnComplaint ?? true);
        setProductSearchEnabled(cfg.productSearchEnabled ?? true);
        setPrioritizeFeatured(cfg.prioritizeFeatured ?? true);
        setMaxProductResults(cfg.maxProductResults ?? 3);
        setAllowedCategories(cfg.allowedCategories ?? []);
        setExcludedStages(cfg.excludedPipelineStages || ['closed', 'lost']);
        setExcludedTags(cfg.excludedTags || []);
        setAutoKbEnabled(cfg.autoKbEnabled || false);
        setCronHour(cfg.cronHour || '23:00');
        setCostCap(cfg.costCapPerDay || 0.5);
        setMinMessagesPerConv(cfg.minMessagesPerConv ?? 10);
        setLookbackHours(cfg.lookbackHours ?? 24);
        setMessageDebounceSeconds(cfg.messageDebounceSeconds ?? 5);
        setAiCooldownSeconds(cfg.aiCooldownSeconds ?? 30);
        setAiMaxPerHourPerChannel(cfg.aiMaxPerHourPerChannel ?? 30);
        setAiMaxPerDayPerTenant(cfg.aiMaxPerDayPerTenant ?? 200);

        setPersonas(loadedPersonas);
        setScenarios(loadedScenarios);
        setChannels(loadedChannels);

        const rawTags =
          (loadedTags as { items?: Tag[]; data?: Tag[] })?.items ||
          (loadedTags as { data?: Tag[] })?.data ||
          (Array.isArray(loadedTags) ? loadedTags : []);
        if (Array.isArray(rawTags)) setShopTags(rawTags);

        if (loadedProducts?.length) {
          const distinctCats = Array.from(
            new Set(loadedProducts.map((p) => p.categoryGroup).filter(Boolean)),
          ) as string[];
          setCategories(distinctCats);
        }

        if (loadedChannels.length > 0) setSelectedChannelId(loadedChannels[0].id);

        if (loadedPersonas.length > 0) {
          const initP = loadedPersonas.find((p) => p.scope === 'shared') || loadedPersonas[0];
          const content =
            initP.rawMarkdown?.trim() ||
            [initP.rolePrompt, initP.tonePrompt, initP.policyPrompt].filter(Boolean).join('\n\n');
          setCurrentPersonaForm({ ...initP, rawMarkdown: content });
        }

        setLoadingTemplates(true);
        const [cats, tpls] = await Promise.all([
          AiService.getIndustryCategories().catch(() => []),
          AiService.getIndustryTemplates().catch(() => []),
        ]);
        setDbCategories(cats);
        setDbTemplates(tpls);
        setLoadingTemplates(false);

        loadKnowledgeData();
      } catch (err) {
        console.error('Failed to load AI data', err);
      }
    }
    loadData();
  }, [loadKnowledgeData]);

  useEffect(() => {
    if (mainTab === 'knowledge') {
      loadKnowledgeData();
      AiService.getAutoKbStatus().then(setAutoKbLastRun).catch(() => undefined);
    }
  }, [mainTab, loadKnowledgeData]);

  const handleSaveConfig = async () => {
    setSavingConfig(true);
    try {
      await AiService.saveConfig({
        masterEnabled,
        provider,
        apiKey: apiKeys[provider],
        model: selectedModels[provider],
        contextMessageCount: contextCount,
        autoReplyLevel,
        typingDelayMinSeconds: typingDelayMin,
        typingDelayMaxSeconds: typingDelayMax,
        handoverOnComplaint,
        productSearchEnabled,
        prioritizeFeatured,
        maxProductResults,
        allowedCategories,
        excludedPipelineStages: excludedStages,
        excludedTags,
        autoKbEnabled,
        cronHour,
        costCapPerDay: costCap,
        minMessagesPerConv,
        lookbackHours,
        messageDebounceSeconds,
        aiCooldownSeconds,
        aiMaxPerHourPerChannel,
        aiMaxPerDayPerTenant,
      });
      toast.success('Đã lưu cài đặt Trợ lý AI');
      setMasterToggledOutside(false);
    } catch (err: unknown) {
      toast.error('Lỗi lưu cấu hình: ' + (err instanceof Error ? err.message : String(err)));
    } finally {
      setSavingConfig(false);
    }
  };

  const handleTestApiKey = async () => {
    setTestResult({ loading: true });
    try {
      const res = await AiService.testApiKey(provider, apiKeys[provider], selectedModels[provider]);
      setTestResult({ loading: false, success: res.success, latencyMs: res.latencyMs, error: res.error });
      if (res.success) toast.success(`Kết nối thành công (${res.latencyMs}ms)`);
      else toast.error('Kết nối thất bại: ' + (res.error || 'API Key không hợp lệ'));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Không thể kết nối';
      setTestResult({ loading: false, success: false, error: msg });
      toast.error('Lỗi kiểm tra API Key: ' + msg);
    }
  };

  const handleApplyModelFromPricing = (modelId: string) => {
    const found = MODEL_PRICING_CATALOG.find((m) => m.id === modelId);
    if (!found) return;
    setProvider(found.providerId);
    setSelectedModels((prev) => ({ ...prev, [found.providerId]: modelId }));
    toast.success(`Đã chọn ${found.name}. Bấm "Lưu cài đặt" để áp dụng.`);
  };

  const handleSelectPersonaScope = (scope: 'shared' | 'channel', channelId?: string) => {
    setSelectedPersonaScope(scope);
    const targetChannelId = channelId || selectedChannelId || (channels[0]?.id ?? '');
    if (channelId) setSelectedChannelId(channelId);

    const target = personas.find(
      (p) => p.scope === scope && (scope !== 'channel' || p.channelId === targetChannelId),
    );
    if (target) {
      const content =
        target.rawMarkdown?.trim() ||
        [target.rolePrompt, target.tonePrompt, target.policyPrompt].filter(Boolean).join('\n\n');
      setCurrentPersonaForm({ ...target, rawMarkdown: content });
    } else {
      const ch = channels.find((c) => c.id === targetChannelId);
      setCurrentPersonaForm({
        scope,
        channelId: scope === 'channel' ? targetChannelId : undefined,
        name: scope === 'shared' ? 'Ngữ cảnh Chung (Toàn Shop)' : `Ngữ cảnh riêng — ${ch?.name || 'Kênh'}`,
        rawMarkdown: '',
      });
    }
  };

  const handleSavePersona = async () => {
    setSavingPersona(true);
    try {
      const targetChannelId =
        selectedPersonaScope === 'channel' ? selectedChannelId || channels[0]?.id : undefined;
      const saved = await AiService.savePersona({
        ...currentPersonaForm,
        scope: selectedPersonaScope,
        channelId: targetChannelId,
      });
      setPersonas((prev) => {
        const idx = prev.findIndex((p) => p.scope === saved.scope && p.channelId === saved.channelId);
        if (idx >= 0) {
          const clone = [...prev];
          clone[idx] = saved;
          return clone;
        }
        return [...prev, saved];
      });
      setCurrentPersonaForm(saved);
      toast.success('Đã lưu phong cách AI');
    } catch (err: unknown) {
      toast.error('Lỗi lưu phong cách: ' + (err instanceof Error ? err.message : String(err)));
    } finally {
      setSavingPersona(false);
    }
  };

  const handleFileUpload = async () => {
    if (!uploadFile) return toast.error('Vui lòng chọn file tài liệu');
    setUploading(true);
    try {
      await AiService.uploadKnowledgeFile(uploadFile, uploadTitle.trim() || undefined);
      toast.success(`Đã tải lên "${uploadFile.name}"`);
      setUploadFile(null);
      setUploadTitle('');
      await loadKnowledgeData();
    } catch (err: unknown) {
      toast.error('Lỗi tải tài liệu: ' + (err instanceof Error ? err.message : String(err)));
    } finally {
      setUploading(false);
    }
  };

  const handleCreateTextDoc = async () => {
    if (!textDocTitle.trim()) return toast.error('Vui lòng nhập tiêu đề');
    if (!textDocContent.trim()) return toast.error('Vui lòng nhập nội dung');
    setSavingTextDoc(true);
    try {
      await AiService.createKnowledgeText({
        title: textDocTitle.trim(),
        content: textDocContent.trim(),
        sourceType: textDocSourceType,
      });
      toast.success('Đã lưu tài liệu tri thức');
      setIsTextModalOpen(false);
      setTextDocTitle('');
      setTextDocContent('');
      await loadKnowledgeData();
    } catch (err: unknown) {
      toast.error('Lỗi lưu tài liệu: ' + (err instanceof Error ? err.message : String(err)));
    } finally {
      setSavingTextDoc(false);
    }
  };

  const handleToggleDocActive = async (id: string, currentStatus: boolean) => {
    try {
      await AiService.toggleKnowledgeActive(id, !currentStatus);
      setKnowledgeDocs((prev) => prev.map((d) => (d.id === id ? { ...d, isActive: !currentStatus } : d)));
      toast.success(`Đã ${!currentStatus ? 'bật' : 'tắt'} tài liệu`);
    } catch (err: unknown) {
      toast.error('Không thể cập nhật: ' + (err instanceof Error ? err.message : String(err)));
    }
  };

  const handleDeleteDoc = async (id: string, title: string) => {
    if (!confirm(`Xóa tài liệu "${title}"?`)) return;
    try {
      await AiService.deleteKnowledgeDocument(id);
      toast.success(`Đã xóa "${title}"`);
      await loadKnowledgeData();
    } catch (err: unknown) {
      toast.error('Không thể xóa: ' + (err instanceof Error ? err.message : String(err)));
    }
  };

  const handleReindexDoc = async (id: string, title: string) => {
    try {
      toast.loading(`Đang cập nhật "${title}"...`, { id: 'reindex' });
      await AiService.reindexKnowledgeDocument(id);
      toast.success(`Đã cập nhật xong "${title}"`, { id: 'reindex' });
      await loadKnowledgeData();
    } catch (err: unknown) {
      toast.error('Lỗi cập nhật: ' + (err instanceof Error ? err.message : String(err)), { id: 'reindex' });
    }
  };

  const handleViewChunks = async (id: string) => {
    setLoadingDocDetails(true);
    setIsChunkModalOpen(true);
    try {
      const details = await AiService.getKnowledgeDocument(id);
      setSelectedDocDetails(details);
    } catch (err: unknown) {
      toast.error('Không thể tải chi tiết: ' + (err instanceof Error ? err.message : String(err)));
      setIsChunkModalOpen(false);
    } finally {
      setLoadingDocDetails(false);
    }
  };

  const handleTestSemanticSearch = async () => {
    if (!testSearchQuery.trim()) return toast.error('Vui lòng nhập câu hỏi cần tìm');
    setTestSearchLoading(true);
    try {
      const results = await AiService.testVectorSearch(testSearchQuery.trim(), 5);
      setTestSearchResults(results);
      if (results.length === 0) toast('Không tìm thấy đoạn thông tin phù hợp.');
    } catch (err: unknown) {
      toast.error('Lỗi tìm kiếm: ' + (err instanceof Error ? err.message : String(err)));
    } finally {
      setTestSearchLoading(false);
    }
  };

  const handleSyncVectorProducts = async () => {
    setIsSyncingProducts(true);
    try {
      toast.loading('Đang đồng bộ kho sản phẩm...', { id: 'sync-prod' });
      const res = await AiService.syncVectorProducts();
      toast.success(`Đã đồng bộ ${res.embeddedCount}/${res.totalProducts} sản phẩm`, { id: 'sync-prod' });
      await loadKnowledgeData();
    } catch (err: unknown) {
      toast.error('Lỗi đồng bộ: ' + (err instanceof Error ? err.message : String(err)), { id: 'sync-prod' });
    } finally {
      setIsSyncingProducts(false);
    }
  };

  const handleAddScenario = async (data: {
    name: string;
    keywords: string;
    answer: string;
    channelId: string;
    priority: number;
  }): Promise<boolean> => {
    try {
      const kwList = data.keywords
        .split(',')
        .map((k) => k.trim())
        .filter(Boolean);
      const created = await AiService.createScenario({
        name: data.name.trim() || `Kịch bản ${scenarios.length + 1}`,
        matchType: 'keyword',
        keywords: kwList.length > 0 ? kwList : ['giá', 'báo giá'],
        answer: data.answer,
        channelId: data.channelId === 'all' ? undefined : data.channelId,
        priority: Number(data.priority) || 0,
        isActive: true,
      });
      setScenarios((prev) => [created, ...prev]);
      toast.success('Đã thêm kịch bản mới');
      return true;
    } catch (err: unknown) {
      toast.error('Lỗi tạo kịch bản: ' + (err instanceof Error ? err.message : String(err)));
      return false;
    }
  };

  const handleDeleteScenario = async (id: string) => {
    if (!confirm('Bạn có chắc muốn xóa kịch bản này?')) return;
    try {
      await AiService.deleteScenario(id);
      setScenarios((prev) => prev.filter((s) => s.id !== id));
      toast.success('Đã xóa kịch bản');
    } catch (err: unknown) {
      toast.error('Lỗi xóa kịch bản: ' + (err instanceof Error ? err.message : String(err)));
    }
  };

  const handleSendSimulatedMessage = async (textOverride?: string) => {
    const userText = (textOverride ?? inputMessage).trim();
    if (!userText || simulating) return;

    const userMsg: ChatMessage = { id: 'msg-' + Date.now(), sender: 'user', text: userText };
    setChatMessages((prev) => [...prev, userMsg]);
    if (!textOverride) setInputMessage('');
    setSimulating(true);

    try {
      const historyPayload = chatMessages.slice(-10).map((m) => ({
        role: (m.sender === 'user' ? 'user' : 'assistant') as 'user' | 'assistant',
        content: m.text,
      }));
      const res = await AiService.sandboxChat({
        message: userText,
        history: historyPayload,
        channelId: simulatedChannelId === 'all' ? undefined : simulatedChannelId,
        overrideProvider: provider,
        overrideModel: selectedModels[provider],
      });
      setLastDebugInfo(res);
      setChatMessages((prev) => [
        ...prev,
        {
          id: 'msg-' + (Date.now() + 1),
          sender: 'ai',
          text: res.reply,
          productCards: res.productCards,
          toolCalls: res.toolCallsExecuted,
        },
      ]);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Vui lòng kiểm tra API Key ở tab Cài đặt.';
      setChatMessages((prev) => [
        ...prev,
        { id: 'msg-' + (Date.now() + 1), sender: 'ai', text: '⚠️ Không thể gọi AI: ' + msg },
      ]);
    } finally {
      setSimulating(false);
    }
  };

  const activeModel = selectedModels[provider];
  const showGlobalSave =
    mainTab === 'config' || mainTab === 'knowledge' || mainTab === 'scenario' || masterToggledOutside;

  const tabs: Array<{ id: AiMainTab; label: string; icon: React.ComponentType<{ className?: string }>; count?: number }> = [
    { id: 'config', label: 'Cài đặt', icon: Bot },
    { id: 'persona', label: 'Phong cách', icon: UserCheck },
    { id: 'knowledge', label: 'Tri thức', icon: BookOpen, count: vectorStats.totalDocuments || undefined },
    { id: 'scenario', label: 'Kịch bản', icon: ScrollText, count: scenarios.length || undefined },
    { id: 'chat', label: 'Thử chat', icon: MessageSquare },
  ];

  return (
    <TooltipProvider delayDuration={150}>
      <Topbar title="Trợ lý AI" />
      <PageContainer className="p-0 sm:p-0 md:p-0 space-y-0 sm:space-y-0">
        {/* Sticky Header + Tabs */}
        <div className="sticky top-0 z-20 bg-white/95 backdrop-blur-xs border-b border-slate-200 px-4 sm:px-5 md:px-6 pt-3.5">
          {/* Status Strip */}
          <div className="w-full flex items-center justify-between gap-3 flex-wrap pb-3">
            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex items-center gap-2">
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    masterEnabled ? 'bg-emerald-500 ring-4 ring-emerald-500/15' : 'bg-slate-300'
                  }`}
                />
                <span className="text-sm font-bold text-slate-900">
                  {masterEnabled ? 'Trợ lý AI đang bật' : 'Trợ lý AI đang tắt'}
                </span>
                <HelpTip text="Công tắc tổng bật/tắt AI trên toàn hệ thống. Sau khi bật hoặc thay đổi thiết lập, bấm Lưu cài đặt." />
              </div>

              <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-slate-500 bg-slate-100 px-2.5 py-1 rounded-lg font-medium">
                <span>{activeModel}</span>
                <span className="text-slate-300">·</span>
                <span>{autoReplyLevel === 'L2' ? 'Tự động 24/7' : 'Gợi ý nhân viên'}</span>
              </span>
            </div>

            <div className="flex items-center gap-3">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <span className="text-xs font-semibold text-slate-600">Bật AI</span>
                <Switch
                  checked={masterEnabled}
                  onCheckedChange={(v) => {
                    setMasterEnabled(v);
                    setMasterToggledOutside(true);
                  }}
                />
              </label>

              {showGlobalSave && (
                <button
                  type="button"
                  onClick={handleSaveConfig}
                  disabled={savingConfig}
                  className="h-9 px-4 rounded-xl bg-primary-500 hover:bg-primary-600 text-white text-xs font-semibold cursor-pointer flex items-center gap-1.5 shadow-xs transition disabled:opacity-50"
                >
                  {savingConfig ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Check className="w-3.5 h-3.5" />
                  )}
                  {savingConfig ? 'Đang lưu...' : 'Lưu cài đặt'}
                </button>
              )}
            </div>
          </div>

          {/* Clean Underline Tabs */}
          <div className="w-full flex items-center justify-between gap-3">
            <nav className="flex items-center gap-1 overflow-x-auto scrollbar-none -mb-px">
              {tabs.map((t) => {
                const Icon = t.icon;
                const active = mainTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setMainTab(t.id)}
                    className={`px-3.5 py-2.5 text-xs font-semibold border-b-2 transition cursor-pointer flex items-center gap-1.5 whitespace-nowrap ${
                      active
                        ? 'border-primary-500 text-primary-600'
                        : 'border-transparent text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{t.label}</span>
                    {t.count !== undefined && (
                      <span
                        className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                          active ? 'bg-primary-50 text-primary-700' : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {t.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <button
              type="button"
              onClick={() => setPricingOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 mb-1 rounded-lg text-xs font-semibold text-slate-600 hover:text-primary-600 hover:bg-slate-100 cursor-pointer transition shrink-0"
            >
              <Calculator className="w-3.5 h-3.5" />
              Dự toán chi phí
            </button>
          </div>
        </div>

        {/* Main Content */}
        <div className="p-4 sm:p-5 md:p-6">
          {mainTab === 'config' && (
            <ConfigTab
              provider={provider}
              setProvider={setProvider}
              apiKeys={apiKeys}
              setApiKeys={setApiKeys}
              selectedModels={selectedModels}
              setSelectedModels={setSelectedModels}
              testResult={testResult}
              onTestApiKey={handleTestApiKey}
              autoReplyLevel={autoReplyLevel}
              setAutoReplyLevel={setAutoReplyLevel}
              contextCount={contextCount}
              setContextCount={setContextCount}
              handoverOnComplaint={handoverOnComplaint}
              setHandoverOnComplaint={setHandoverOnComplaint}
              typingDelayMin={typingDelayMin}
              setTypingDelayMin={setTypingDelayMin}
              typingDelayMax={typingDelayMax}
              setTypingDelayMax={setTypingDelayMax}
              messageDebounceSeconds={messageDebounceSeconds}
              setMessageDebounceSeconds={setMessageDebounceSeconds}
              aiCooldownSeconds={aiCooldownSeconds}
              setAiCooldownSeconds={setAiCooldownSeconds}
              aiMaxPerHourPerChannel={aiMaxPerHourPerChannel}
              setAiMaxPerHourPerChannel={setAiMaxPerHourPerChannel}
              aiMaxPerDayPerTenant={aiMaxPerDayPerTenant}
              setAiMaxPerDayPerTenant={setAiMaxPerDayPerTenant}
              onOpenPricing={() => setPricingOpen(true)}
            />
          )}

          {mainTab === 'persona' && (
            <PersonaTab
              channels={channels}
              personas={personas}
              selectedScope={selectedPersonaScope}
              selectedChannelId={selectedChannelId}
              currentForm={currentPersonaForm}
              setCurrentForm={setCurrentPersonaForm}
              onSelectScope={handleSelectPersonaScope}
              onSavePersona={handleSavePersona}
              savingPersona={savingPersona}
              dbCategories={dbCategories}
              dbTemplates={dbTemplates}
              loadingTemplates={loadingTemplates}
              onApplyTemplate={(tpl) => {
                setCurrentPersonaForm((prev) => ({ ...prev, rawMarkdown: tpl.systemPrompt }));
                toast.success(`Đã chèn mẫu "${tpl.title}". Bấm "Lưu phong cách" để hoàn tất.`);
              }}
            />
          )}

          {mainTab === 'knowledge' && (
            <div className="mb-5">
              <AutoKbCard
                enabled={autoKbEnabled}
                setEnabled={setAutoKbEnabled}
                cronHour={cronHour}
                setCronHour={setCronHour}
                costCap={costCap}
                setCostCap={setCostCap}
                minMessages={minMessagesPerConv}
                setMinMessages={setMinMessagesPerConv}
                lookbackHours={lookbackHours}
                setLookbackHours={setLookbackHours}
                running={runningAutoKb}
                lastRun={autoKbLastRun}
                onRunNow={async () => {
                  setRunningAutoKb(true);
                  try {
                    const r = await AiService.runAutoKb();
                    if (r.skippedReason) toast(r.skippedReason);
                    else toast.success(`Đã quét ${r.conversationsUsed} hội thoại, thêm ${r.faqsSaved} mục tri thức (chi phí $${r.costUsd})`);
                    loadKnowledgeData();
                    AiService.getAutoKbStatus().then(setAutoKbLastRun).catch(() => undefined);
                  } catch (err) {
                    toast.error('Lỗi chạy tự học: ' + (err instanceof Error ? err.message : String(err)));
                  } finally {
                    setRunningAutoKb(false);
                  }
                }}
              />
            </div>
          )}

          {mainTab === 'knowledge' && (
            <KnowledgeTab
              productSearchEnabled={productSearchEnabled}
              setProductSearchEnabled={setProductSearchEnabled}
              prioritizeFeatured={prioritizeFeatured}
              setPrioritizeFeatured={setPrioritizeFeatured}
              maxProductResults={maxProductResults}
              setMaxProductResults={setMaxProductResults}
              categories={categories}
              allowedCategories={allowedCategories}
              setAllowedCategories={setAllowedCategories}
              knowledgeDocs={knowledgeDocs}
              knowledgeLoading={knowledgeLoading}
              vectorStats={vectorStats}
              isSyncingProducts={isSyncingProducts}
              onSyncVectorProducts={handleSyncVectorProducts}
              onRefreshKnowledge={loadKnowledgeData}
              uploadFile={uploadFile}
              setUploadFile={setUploadFile}
              uploadTitle={uploadTitle}
              setUploadTitle={setUploadTitle}
              uploading={uploading}
              onFileUpload={handleFileUpload}
              isTextModalOpen={isTextModalOpen}
              setIsTextModalOpen={setIsTextModalOpen}
              textDocTitle={textDocTitle}
              setTextDocTitle={setTextDocTitle}
              textDocContent={textDocContent}
              setTextDocContent={setTextDocContent}
              textDocSourceType={textDocSourceType}
              setTextDocSourceType={setTextDocSourceType}
              savingTextDoc={savingTextDoc}
              onCreateTextDoc={handleCreateTextDoc}
              onToggleDocActive={handleToggleDocActive}
              onViewChunks={handleViewChunks}
              onReindexDoc={handleReindexDoc}
              onDeleteDoc={handleDeleteDoc}
              isChunkModalOpen={isChunkModalOpen}
              setIsChunkModalOpen={setIsChunkModalOpen}
              selectedDocDetails={selectedDocDetails}
              setSelectedDocDetails={setSelectedDocDetails}
              loadingDocDetails={loadingDocDetails}
              testSearchQuery={testSearchQuery}
              setTestSearchQuery={setTestSearchQuery}
              testSearchLoading={testSearchLoading}
              testSearchResults={testSearchResults}
              onTestSemanticSearch={handleTestSemanticSearch}
            />
          )}

          {mainTab === 'scenario' && (
            <ScenarioTab
              scenarios={scenarios}
              channels={channels}
              shopTags={shopTags}
              excludedTags={excludedTags}
              setExcludedTags={setExcludedTags}
              excludedStages={excludedStages}
              setExcludedStages={setExcludedStages}
              onAddScenario={handleAddScenario}
              onDeleteScenario={handleDeleteScenario}
            />
          )}

          {mainTab === 'chat' && (
            <ChatSandboxTab
              provider={provider}
              model={activeModel}
              channels={channels}
              simulatedChannelId={simulatedChannelId}
              setSimulatedChannelId={setSimulatedChannelId}
              chatMessages={chatMessages}
              onResetChat={() => {
                setChatMessages([]);
                setLastDebugInfo(null);
              }}
              inputMessage={inputMessage}
              setInputMessage={setInputMessage}
              simulating={simulating}
              lastDebugInfo={lastDebugInfo}
              onSend={handleSendSimulatedMessage}
            />
          )}
        </div>
      </PageContainer>

      <PricingModal
        open={pricingOpen}
        onClose={() => setPricingOpen(false)}
        currentModelId={activeModel}
        onApplyModel={handleApplyModelFromPricing}
      />
    </TooltipProvider>
  );
}
