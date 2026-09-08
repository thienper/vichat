'use client';
import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import Topbar from '@/components/layout/Topbar';
import {
  AiService,
  AiConfig,
  PersonaItem,
  ScenarioItem,
  SandboxChatResponse,
  IndustryCategory,
  IndustryTemplate,
} from '@/services/ai.service';
import { ChannelService, ChannelItem } from '@/services/channel.service';
import { ProductService, Product } from '@/services/product.service';
import { TagService } from '@/services/tag.service';
import type { Tag } from '@/types/tag';
import {
  Bot, Settings, UserCheck, MessageSquare, ScrollText, Sparkles, Sliders,
  ShieldAlert, Database, Check, X, Send, Eye, EyeOff, RefreshCw, Key, CreditCard,
  BarChart, ArrowLeft, Clock, DollarSign, ChevronRight, ChevronDown, CheckCircle2,
  FileText, Folder, Lock, Trash2, Plus, Search, HelpCircle, Layers, Maximize2, Users,
  Package, ShoppingBag, Terminal, Cpu, Play, AlertTriangle, Lightbulb, CheckCheck,
  BookOpen, Copy, Calculator, TrendingDown, Zap, Compass, Flame,
} from 'lucide-react';

interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  productCards?: any[];
  toolCalls?: any[];
}

const MODEL_PRICING_CATALOG = [
  {
    id: 'gemini-2.5-flash',
    name: 'Gemini 2.5 Flash',
    provider: 'Google AI',
    badge: '🏆 Tối ưu Bán Lẻ & Siêu Tốc',
    badgeColor: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20',
    inputPer1M: 0.075,
    outputPer1M: 0.30,
    latency: '< 0.8s',
    highlight: 'Rẻ nhất thị trường, tốc độ cực nhanh, hiểu tiếng Việt tự nhiên và tra cứu sản phẩm xuất sắc.',
    criteria: 'Tốc độ phản hồi tức thì (< 0.8s), chi phí rẻ nhất, phù hợp bán lẻ & chốt đơn nhanh',
    recommendedFor: 'Cửa hàng thời trang, mỹ phẩm, ăn uống, đồ gia dụng, lượng chat lớn',
  },
  {
    id: 'gpt-4o-mini',
    name: 'GPT-4o mini',
    provider: 'OpenAI',
    badge: '🎯 Logic & Đọc hiểu kỹ thuật',
    badgeColor: 'bg-blue-500/10 text-blue-600 border-blue-500/20',
    inputPer1M: 0.15,
    outputPer1M: 0.60,
    latency: '~1.2s - 1.5s',
    highlight: 'Lý luận logic rất tốt, tuân thủ chặt chẽ chính sách bán hàng và thông số kỹ thuật.',
    criteria: 'Tư duy logic cao, ghi nhớ chính sách và tư vấn thông số kỹ thuật chuẩn xác',
    recommendedFor: 'Điện tử, thiết bị công nghệ, khóa cửa thông minh, so sánh sản phẩm phức tạp',
  },
  {
    id: 'deepseek-chat',
    name: 'DeepSeek V3',
    provider: 'DeepSeek AI',
    badge: '💸 Tiết Kiệm Chi Phí Tối Đa',
    badgeColor: 'bg-indigo-500/10 text-indigo-600 border-indigo-500/20',
    inputPer1M: 0.14,
    outputPer1M: 0.28,
    latency: '~1.8s - 2.5s',
    highlight: 'Chi phí Output cực rẻ, xử lý văn bản tiếng Việt trôi chảy, hỗ trợ reasoning tốt.',
    criteria: 'Chi phí Output cực rẻ, văn phong tự nhiên, tóm tắt và hiểu ngữ cảnh tiếng Việt tốt',
    recommendedFor: 'Cửa hàng muốn tối ưu ngân sách tối đa, giải đáp các câu hỏi thường gặp',
  },
  {
    id: 'claude-3-5-haiku-20241022',
    name: 'Claude 3.5 Haiku',
    provider: 'Anthropic',
    badge: '🖋️ Văn phong mượt mà & Tinh tế',
    badgeColor: 'bg-amber-500/10 text-amber-600 border-amber-500/20',
    inputPer1M: 0.80,
    outputPer1M: 4.00,
    latency: '~1.0s - 1.4s',
    highlight: 'Giọng điệu đồng cảm, lịch thiệp, câu chữ rất tự nhiên và thuyết phục khách hàng.',
    criteria: 'Văn phong mềm mại, đồng cảm, lịch thiệp, câu chữ trau chuốt như chuyên viên CSKH',
    recommendedFor: 'Spa, Thẩm mỹ viện, Bất động sản, Thiết kế nội thất, Dịch vụ cao cấp / VIP',
  },
];

export default function AiAssistantSettingsPage() {
  const [mainTab, setMainTab] = useState<'config' | 'pricing' | 'product' | 'persona' | 'scenario' | 'chat'>('config');

  // Real Database Entities
  const [channels, setChannels] = useState<ChannelItem[]>([]);
  const [shopTags, setShopTags] = useState<Tag[]>([]);
  const [categories, setCategories] = useState<string[]>([
    'Khóa cửa thông minh',
    'Khóa cửa nhôm',
    'Khóa cửa gỗ',
    'Khóa cổng sắt',
  ]);

  // Form States — Tab 1: General & Models
  const [masterEnabled, setMasterEnabled] = useState(false);
  const [provider, setProvider] = useState<'gemini' | 'openai' | 'claude' | 'deepseek'>('gemini');
  
  // API Keys per provider
  const [apiKeys, setApiKeys] = useState({
    gemini: '',
    openai: '',
    claude: '',
    deepseek: '',
  });
  const [showApiKey, setShowApiKey] = useState(false);
  const [hasApiKeySet, setHasApiKeySet] = useState(false);
  const [testResult, setTestResult] = useState<{ loading: boolean; success?: boolean; latencyMs?: number; error?: string } | null>(null);

  // Selected Models per provider
  const [selectedModels, setSelectedModels] = useState({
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

  // Anti-Spam & Debounce States
  const [messageDebounceSeconds, setMessageDebounceSeconds] = useState(5);
  const [aiCooldownSeconds, setAiCooldownSeconds] = useState(30);
  const [aiMaxPerHourPerChannel, setAiMaxPerHourPerChannel] = useState(30);
  const [aiMaxPerDayPerTenant, setAiMaxPerDayPerTenant] = useState(200);

  // Tab 2: Product Grounding States
  const [productSearchEnabled, setProductSearchEnabled] = useState(true);
  const [prioritizeFeatured, setPrioritizeFeatured] = useState(true);
  const [maxProductResults, setMaxProductResults] = useState(3);
  const [allowedCategories, setAllowedCategories] = useState<string[]>([]);

  // Tab 3: Persona States (Simplified: 1 Big Context Textarea)
  const [personas, setPersonas] = useState<PersonaItem[]>([]);
  const [selectedPersonaScope, setSelectedPersonaScope] = useState<'shared' | 'channel'>('shared');
  const [selectedChannelId, setSelectedChannelId] = useState<string>('');
  const [currentPersonaForm, setCurrentPersonaForm] = useState<PersonaItem>({
    scope: 'shared',
    name: 'Ngữ cảnh Chung (Toàn Shop)',
    rawMarkdown: '',
  });
  const [savingPersona, setSavingPersona] = useState(false);

  // Industry Template Library Modal States (Loaded from Backend DB)
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [dbCategories, setDbCategories] = useState<IndustryCategory[]>([]);
  const [dbTemplates, setDbTemplates] = useState<IndustryTemplate[]>([]);
  const [loadingTemplates, setLoadingTemplates] = useState(false);
  const [templateSearchQuery, setTemplateSearchQuery] = useState('');
  const [selectedTemplateCategory, setSelectedTemplateCategory] = useState('all');
  const [previewingTemplate, setPreviewingTemplate] = useState<IndustryTemplate | null>(null);

  // Pricing Forecast & Estimation States
  const [forecastDailyMessages, setForecastDailyMessages] = useState<number>(200);
  const [forecastModel, setForecastModel] = useState<string>('gemini-2.5-flash');
  const [forecastContextCount, setForecastContextCount] = useState<number>(15);

  // Tab 4: Scenario & Exclusion States
  const [scenarios, setScenarios] = useState<ScenarioItem[]>([]);
  const [scenarioName, setScenarioName] = useState('');
  const [scenarioKeywords, setScenarioKeywords] = useState('');
  const [scenarioAnswer, setScenarioAnswer] = useState('');
  const [scenarioPriority, setScenarioPriority] = useState(0);
  const [scenarioChannelId, setScenarioChannelId] = useState('all');
  const [scenarioMatchType, setScenarioMatchType] = useState<'keyword' | 'semantic'>('keyword');
  const [excludedStages, setExcludedStages] = useState<string[]>(['Chốt', 'Mất KH']);
  const [excludedTags, setExcludedTags] = useState<number[]>([]);
  const [autoKbEnabled, setAutoKbEnabled] = useState(false);
  const [cronHour, setCronHour] = useState('23:00');
  const [costCap, setCostCap] = useState(0.5);

  // Tab 5: Live Chat Simulator States
  const [simulatedChannelId, setSimulatedChannelId] = useState<string>('all');
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [simulating, setSimulating] = useState(false);
  const [lastDebugInfo, setLastDebugInfo] = useState<SandboxChatResponse | null>(null);
  const [showDebugInspector, setShowDebugInspector] = useState(true);

  // Initial Real Data Load
  useEffect(() => {
    async function loadData() {
      try {
        const [cfg, loadedPersonas, loadedScenarios, loadedChannels, loadedProducts, loadedTags] = await Promise.all([
          AiService.getConfig(),
          AiService.getPersonas(),
          AiService.getScenarios(),
          ChannelService.getChannels().catch(() => []),
          ProductService.getProducts().catch(() => []),
          TagService.listTags({ limit: 100 }).catch(() => ({ items: [] } as any)),
        ]);

        setMasterEnabled(cfg.masterEnabled);
        setProvider(cfg.provider || 'gemini');
        if (cfg.apiKey) {
          setApiKeys((prev) => ({ ...prev, [cfg.provider]: cfg.apiKey }));
          setHasApiKeySet(!!cfg.hasApiKey);
        }
        if (cfg.model) {
          const modelName = (cfg.provider === 'gemini' && (cfg.model === 'gemini-2.0-flash' || cfg.model === 'gemini-1.5-pro' || cfg.model === 'gemini-1.5-flash'))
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
        setExcludedStages(cfg.excludedPipelineStages || ['Chốt', 'Mất KH']);
        setExcludedTags(cfg.excludedTags || []);
        setAutoKbEnabled(cfg.autoKbEnabled || false);
        setCronHour(cfg.cronHour || '23:00');
        setCostCap(cfg.costCapPerDay || 0.5);
        setMessageDebounceSeconds(cfg.messageDebounceSeconds ?? 5);
        setAiCooldownSeconds(cfg.aiCooldownSeconds ?? 30);
        setAiMaxPerHourPerChannel(cfg.aiMaxPerHourPerChannel ?? 30);
        setAiMaxPerDayPerTenant(cfg.aiMaxPerDayPerTenant ?? 200);

        setPersonas(loadedPersonas);
        setScenarios(loadedScenarios);
        setChannels(loadedChannels);

        const rawTags = (loadedTags as any)?.items || (loadedTags as any)?.data || (Array.isArray(loadedTags) ? loadedTags : []);
        if (Array.isArray(rawTags)) {
          setShopTags(rawTags);
        }

        // Extract Real Categories from Products
        if (loadedProducts && loadedProducts.length > 0) {
          const distinctCategories = Array.from(
            new Set(loadedProducts.map((p) => p.categoryGroup).filter(Boolean)),
          ) as string[];
          if (distinctCategories.length > 0) {
            setCategories(distinctCategories);
          }
        }

        if (loadedChannels.length > 0) {
          setSelectedChannelId(loadedChannels[0].id);
        }

          if (loadedPersonas.length > 0) {
          const initP = loadedPersonas.find((p) => p.scope === 'shared') || loadedPersonas[0];
          setCurrentPersonaForm(initP);
        }

        // Fetch dynamic industry categories & templates from DB
        const [cats, tpls] = await Promise.all([
          AiService.getIndustryCategories().catch(() => []),
          AiService.getIndustryTemplates().catch(() => []),
        ]);
        setDbCategories(cats);
        setDbTemplates(tpls);
      } catch (err) {
        console.error('Failed to load AI data', err);
      }
    }
    loadData();
  }, []);

  const loadTemplatesFromDb = async (categoryId?: string, search?: string) => {
    setLoadingTemplates(true);
    try {
      const templates = await AiService.getIndustryTemplates(categoryId, search);
      setDbTemplates(templates);
    } catch (err: any) {
      toast.error('Không tải được mẫu kịch bản: ' + (err?.message || err));
    } finally {
      setLoadingTemplates(false);
    }
  };

  const applyModelFromPricing = (modelId: string) => {
    const found = MODEL_PRICING_CATALOG.find((m) => m.id === modelId);
    if (!found) return;
    if (modelId.startsWith('gemini')) {
      setProvider('gemini');
      setSelectedModels((prev) => ({ ...prev, gemini: modelId }));
    } else if (modelId.startsWith('gpt')) {
      setProvider('openai');
      setSelectedModels((prev) => ({ ...prev, openai: modelId }));
    } else if (modelId.startsWith('deepseek')) {
      setProvider('deepseek');
      setSelectedModels((prev) => ({ ...prev, deepseek: modelId }));
    } else if (modelId.startsWith('claude')) {
      setProvider('claude');
      setSelectedModels((prev) => ({ ...prev, claude: modelId }));
    }
    toast.success(`Đã chọn ${found.name}. Bạn có thể vào tab "Cấu hình chung" để lưu.`);
  };

  // Sync Persona Form when switching scopes
  const handleSelectPersonaScope = (scope: 'shared' | 'channel', channelId?: string) => {
    setSelectedPersonaScope(scope);
    const targetChannelId = channelId || selectedChannelId || (channels[0]?.id ?? '');
    if (channelId) setSelectedChannelId(channelId);

    const target = personas.find(
      (p) => p.scope === scope && (scope !== 'channel' || p.channelId === targetChannelId),
    );

    if (target) {
      // If rawMarkdown is empty but legacy fields exist, merge them
      const content = (target.rawMarkdown && target.rawMarkdown.trim())
        ? target.rawMarkdown
        : [target.rolePrompt, target.tonePrompt, target.policyPrompt].filter(Boolean).join('\n\n');

      setCurrentPersonaForm({
        ...target,
        rawMarkdown: content,
      });
    } else {
      const channelObj = channels.find((c) => c.id === targetChannelId);
      setCurrentPersonaForm({
        scope,
        channelId: scope === 'channel' ? targetChannelId : undefined,
        name: scope === 'shared'
          ? 'Ngữ cảnh Chung (Toàn Shop)'
          : `Ngữ cảnh riêng — ${channelObj ? channelObj.name : 'Kênh'}`,
        rawMarkdown: '',
      });
    }
  };

  const handleSaveConfig = async () => {
    try {
      const currentKey = apiKeys[provider];
      await AiService.saveConfig({
        masterEnabled,
        provider,
        apiKey: currentKey,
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
        messageDebounceSeconds,
        aiCooldownSeconds,
        aiMaxPerHourPerChannel,
        aiMaxPerDayPerTenant,
      });
      toast.success('Đã lưu toàn bộ cấu hình Trợ lý AI thành công!');
    } catch (err: any) {
      toast.error('Lỗi lưu cấu hình: ' + (err?.message || err));
    }
  };

  const handleTestApiKey = async () => {
    setTestResult({ loading: true });
    try {
      const res = await AiService.testApiKey(provider, apiKeys[provider], selectedModels[provider]);
      setTestResult({ loading: false, success: res.success, latencyMs: res.latencyMs, error: res.error });
      if (res.success) {
        toast.success(`Kết nối thành công (${res.latencyMs}ms)!`);
      } else {
        toast.error('Kết nối thất bại: ' + (res.error || 'API Key không hợp lệ'));
      }
    } catch (err: any) {
      setTestResult({ loading: false, success: false, error: err?.message || 'Không thể kết nối' });
      toast.error('Lỗi test API key: ' + (err?.message || err));
    }
  };

  const handleSavePersona = async () => {
    setSavingPersona(true);
    try {
      const targetChannelId = selectedPersonaScope === 'channel' ? (selectedChannelId || channels[0]?.id) : undefined;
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
      toast.success('Đã lưu Persona thành công!');
    } catch (err: any) {
      toast.error('Lỗi lưu Persona: ' + (err?.message || err));
    } finally {
      setSavingPersona(false);
    }
  };

  const handleAddScenario = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scenarioAnswer.trim()) return;

    try {
      const kwList = scenarioKeywords
        .split(',')
        .map((k) => k.trim())
        .filter(Boolean);

      const created = await AiService.createScenario({
        name: scenarioName || `Kịch bản ${scenarios.length + 1}`,
        matchType: scenarioMatchType,
        keywords: kwList.length > 0 ? kwList : ['giá', 'báo giá'],
        answer: scenarioAnswer,
        channelId: scenarioChannelId === 'all' ? undefined : scenarioChannelId,
        priority: Number(scenarioPriority) || 0,
        isActive: true,
      });

      setScenarios([created, ...scenarios]);
      setScenarioName('');
      setScenarioKeywords('');
      setScenarioAnswer('');
      toast.success('Đã thêm kịch bản AI mới thành công!');
    } catch (err: any) {
      toast.error('Lỗi tạo kịch bản: ' + (err?.message || err));
    }
  };

  const handleDeleteScenario = async (id: string) => {
    if (!confirm('Bạn có chắc muốn xóa kịch bản này?')) return;
    try {
      await AiService.deleteScenario(id);
      setScenarios(scenarios.filter((s) => s.id !== id));
      toast.success('Đã xóa kịch bản AI thành công!');
    } catch (err: any) {
      toast.error('Lỗi xóa kịch bản: ' + (err?.message || err));
    }
  };

  const handleSendSimulatedMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputMessage.trim() || simulating) return;

    const userText = inputMessage.trim();
    const userMsg: ChatMessage = {
      id: 'msg-' + Date.now(),
      sender: 'user',
      text: userText,
    };

    setChatMessages((prev) => [...prev, userMsg]);
    setInputMessage('');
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

      const aiMsg: ChatMessage = {
        id: 'msg-' + (Date.now() + 1),
        sender: 'ai',
        text: res.reply,
        productCards: res.productCards,
        toolCalls: res.toolCallsExecuted,
      };

      setChatMessages((prev) => [...prev, aiMsg]);
    } catch (err: any) {
      const errMsg: ChatMessage = {
        id: 'msg-' + (Date.now() + 1),
        sender: 'ai',
        text: '⚠️ Không thể gọi AI: ' + (err?.message || 'Vui lòng kiểm tra lại API Key ở Tab Cấu hình chung.'),
      };
      setChatMessages((prev) => [...prev, errMsg]);
    } finally {
      setSimulating(false);
    }
  };

  return (
    <>
      <Topbar title="Cấu hình Trợ lý AI (ViChat AI)" />
      <div className="flex-1 overflow-y-auto p-6 space-y-5 select-none bg-slate-50/50">
        
        {/* Navigation Tabs Bar (5 Main Tabs) */}
        <div className="flex items-center gap-2 border-b border-slate-200/80 pb-3 flex-wrap">
          <button
            onClick={() => setMainTab('config')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              mainTab === 'config'
                ? 'bg-primary-500 text-white shadow-sm'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Bot className="w-4 h-4" /> Cấu hình chung & Model
          </button>

          <button
            onClick={() => setMainTab('pricing')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              mainTab === 'pricing'
                ? 'bg-primary-500 text-white shadow-sm'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <DollarSign className="w-4 h-4 text-emerald-500" /> Bảng giá &amp; Dự báo chi phí
          </button>

          <button
            onClick={() => setMainTab('product')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              mainTab === 'product'
                ? 'bg-primary-500 text-white shadow-sm'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <ShoppingBag className="w-4 h-4" /> Dữ liệu Sản phẩm (AI Grounding)
          </button>

          <button
            onClick={() => setMainTab('persona')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              mainTab === 'persona'
                ? 'bg-primary-500 text-white shadow-sm'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <UserCheck className="w-4 h-4" /> Persona & Giọng văn
          </button>

          <button
            onClick={() => setMainTab('scenario')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              mainTab === 'scenario'
                ? 'bg-primary-500 text-white shadow-sm'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <ScrollText className="w-4 h-4" /> Kịch bản & Luật loại trừ
          </button>

          <button
            onClick={() => setMainTab('chat')}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              mainTab === 'chat'
                ? 'bg-primary-500 text-white shadow-sm'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Terminal className="w-4 h-4" /> Thử chat & Tool Inspector
          </button>
        </div>

        {/* ================= TAB 1: CẤU HÌNH CHUNG ================= */}
        {mainTab === 'config' && (
          <div className="space-y-5 animate-in fade-in duration-150">
            {/* Master Switch Card */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <div>
                  <h4 className="font-extrabold text-sm text-slate-800 flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-primary-500" /> Cấp 0 — Master Gate (Công tắc Tổng AI)
                  </h4>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed font-medium">
                    Kill switch toàn hệ thống. Bật = Cho phép AI tư vấn & trả lời theo kênh. Tắt = Chặn AI tuyệt đối ở mọi nơi.
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={masterEnabled}
                    onChange={(e) => setMasterEnabled(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-500"></div>
                </label>
              </div>
            </div>

            {/* Recommendation Banner linking to Pricing */}
            <div className="bg-linear-to-r from-emerald-500/10 via-primary-500/10 to-indigo-500/10 border border-emerald-200/80 rounded-2xl p-4 flex items-center justify-between gap-4 flex-wrap">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-700 flex items-center justify-center shrink-0">
                  <Flame className="w-5 h-5 text-emerald-600" />
                </div>
                <div>
                  <h5 className="font-bold text-xs text-slate-800 flex items-center gap-2">
                    💡 Khuyến nghị lựa chọn Model AI tối ưu chi phí &amp; hiệu năng
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-bold">
                      Gợi ý
                    </span>
                  </h5>
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    Shop bán lẻ &amp; lượng chat lớn nên chọn <strong>Gemini 2.5 Flash</strong> (rẻ nhất, siêu tốc), sản phẩm kỹ thuật chọn <strong>GPT-4o mini</strong>, dịch vụ VIP chọn <strong>Claude 3.5 Haiku</strong>. Xem bảng so sánh &amp; máy tính dự báo 30 ngày.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMainTab('pricing')}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-xs shrink-0 cursor-pointer"
              >
                <Calculator className="w-3.5 h-3.5" /> Xem Bảng giá &amp; Dự báo chi phí
              </button>
            </div>

            {/* Provider & Model Selection */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
              <h4 className="font-extrabold text-sm text-slate-800 flex items-center gap-2">
                <Cpu className="w-4 h-4 text-primary-500" /> Nhà cung cấp AI (Provider & API Key)
              </h4>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <button
                  type="button"
                  onClick={() => setProvider('gemini')}
                  className={`p-3.5 rounded-2xl border text-left transition cursor-pointer ${
                    provider === 'gemini'
                      ? 'border-primary-500 bg-primary-50/50 shadow-xs'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="font-bold text-xs text-slate-800 flex items-center gap-2">
                    <span>✨ Google Gemini</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Gemini 2.5 Flash — Cực nhanh, Free Tier rộng rãi, khuyến nghị.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setProvider('openai')}
                  className={`p-3.5 rounded-2xl border text-left transition cursor-pointer ${
                    provider === 'openai'
                      ? 'border-primary-500 bg-primary-50/50 shadow-xs'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="font-bold text-xs text-slate-800 flex items-center gap-2">
                    <span>💬 OpenAI / ChatGPT</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    GPT-4o mini — Thông minh, độ ổn định cao.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setProvider('claude')}
                  className={`p-3.5 rounded-2xl border text-left transition cursor-pointer ${
                    provider === 'claude'
                      ? 'border-primary-500 bg-primary-50/50 shadow-xs'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="font-bold text-xs text-slate-800 flex items-center gap-2">
                    <span>🌺 Anthropic Claude</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Claude 3.5 Haiku — Văn phong tự nhiên, mềm mại như người thật.
                  </p>
                </button>

                {/* DeepSeek AI */}
                <button
                  type="button"
                  onClick={() => setProvider('deepseek')}
                  className={`p-3.5 rounded-2xl border text-left transition cursor-pointer ${
                    provider === 'deepseek'
                      ? 'border-primary-500 bg-primary-50/50 shadow-xs'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="font-bold text-xs text-slate-800 flex items-center gap-2">
                    <span>🐳 DeepSeek AI</span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    DeepSeek-V3 — Chi phí siêu thấp, Tool Calling mạnh mẽ.
                  </p>
                </button>
              </div>

              {/* API Key & Model Configuration Card */}
              <div className="p-4 rounded-xl bg-slate-50/70 border border-slate-200 space-y-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block">
                    API Key ({provider.toUpperCase()})
                  </label>
                  <div className="relative max-w-[650px]">
                    <input
                      type={showApiKey ? 'text' : 'password'}
                      value={apiKeys[provider]}
                      onChange={(e) => setApiKeys({ ...apiKeys, [provider]: e.target.value })}
                      placeholder={
                        provider === 'gemini' ? 'AQ.Ab... hoặc AIzaSy...'
                          : provider === 'openai' ? 'sk-...'
                          : provider === 'deepseek' ? 'sk-...'
                          : 'sk-ant-...'
                      }
                      className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-slate-200 font-mono text-xs outline-none bg-white text-slate-800 focus:border-primary-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowApiKey(!showApiKey)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <span className="text-[11px] text-slate-400 block font-medium">
                    Mã hóa chuẩn AES-256-GCM trước khi lưu trữ vào Database.
                  </span>
                </div>

                <div className="space-y-1.5 pt-1">
                  <label className="text-xs font-bold text-slate-700 block">Model AI đang dùng</label>
                  <select
                    value={selectedModels[provider]}
                    onChange={(e) => setSelectedModels({ ...selectedModels, [provider]: e.target.value })}
                    className="w-full max-w-[650px] px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none focus:border-primary-500"
                  >
                    {provider === 'gemini' && (
                      <>
                        <option value="gemini-2.5-flash">gemini-2.5-flash (Rất nhanh, hỗ trợ Tool Calling mượt mà — Khuyến nghị)</option>
                        <option value="gemini-2.5-flash-lite">gemini-2.5-flash-lite (Siêu nhẹ, tiết kiệm chi phí)</option>
                        <option value="gemini-flash-latest">gemini-flash-latest (Bản Flash mới nhất tự động cập nhật)</option>
                        <option value="gemini-2.5-pro">gemini-2.5-pro (Context lớn, xử lý tác vụ phức tạp)</option>
                      </>
                    )}
                    {provider === 'openai' && (
                      <>
                        <option value="gpt-4o-mini">gpt-4o-mini (Nhanh & rẻ — Khuyến nghị)</option>
                        <option value="gpt-4o">gpt-4o (Đa năng, mạnh nhất)</option>
                      </>
                    )}
                    {provider === 'claude' && (
                      <>
                        <option value="claude-3-5-haiku-20241022">claude-3-5-haiku-20241022 (Văn phong mượt, chi phí hợp lý)</option>
                        <option value="claude-3-5-sonnet-20241022">claude-3-5-sonnet-20241022 (Siêu thông minh)</option>
                      </>
                    )}
                    {provider === 'deepseek' && (
                      <>
                        <option value="deepseek-chat">deepseek-chat — DeepSeek-V3 (Tối ưu đàm thoại bán hàng — Khuyến nghị)</option>
                        <option value="deepseek-reasoner">deepseek-reasoner — DeepSeek-R1 (Mô hình suy luận logic chuyên sâu)</option>
                      </>
                    )}
                  </select>
                </div>

                <div className="flex items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handleTestApiKey}
                    disabled={testResult?.loading}
                    className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer flex items-center gap-2 shadow-2xs"
                  >
                    <Play className="w-3.5 h-3.5 text-primary-500" />
                    {testResult?.loading ? 'Đang test kết nối...' : '⚡ Test API Key'}
                  </button>

                  {testResult && !testResult.loading && (
                    <span
                      className={`text-xs font-bold flex items-center gap-1.5 ${
                        testResult.success ? 'text-emerald-600' : 'text-red-600'
                      }`}
                    >
                      {testResult.success ? (
                        <>
                          <CheckCircle2 className="w-4 h-4" /> Kết nối thành công ({testResult.latencyMs}ms)
                        </>
                      ) : (
                        <>
                          <AlertTriangle className="w-4 h-4" /> Thất bại: {testResult.error}
                        </>
                      )}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* AI Behaviors & HITL Settings */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
              <h4 className="font-extrabold text-sm text-slate-800 flex items-center gap-2">
                <Sliders className="w-4 h-4 text-primary-500" /> Hành vi & Giả lập người thật (Human-in-the-Loop)
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block">Mức độ AI phản hồi mặc định</label>
                  <select
                    value={autoReplyLevel}
                    onChange={(e) => setAutoReplyLevel(e.target.value as 'L1' | 'L2')}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none focus:border-primary-500"
                  >
                    <option value="L1">L1 — Gợi ý câu trả lời (AI soạn sẵn, nhân viên duyệt gửi 1-chạm)</option>
                    <option value="L2">L2 — Tự động hoàn toàn (AI tự gửi ngay cho khách 24/7)</option>
                  </select>
                  <span className="text-[11px] text-slate-400 block font-medium">
                    Có thể bật/tắt riêng cho từng cuộc hội thoại trên Hộp thư.
                  </span>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block">Số tin nhắn đọc làm ngữ cảnh</label>
                  <input
                    type="number"
                    value={contextCount}
                    onChange={(e) => setContextCount(Number(e.target.value))}
                    min={5}
                    max={50}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold outline-none focus:border-primary-500"
                  />
                  <span className="text-[11px] text-slate-400 block font-medium">
                    Đọc N tin gần nhất giúp AI nhớ ngữ cảnh cuộc trò chuyện.
                  </span>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block">
                    Độ trễ phản hồi tự nhiên ({typingDelayMin}s - {typingDelayMax}s)
                  </label>
                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min={1}
                      max={10}
                      value={typingDelayMax}
                      onChange={(e) => setTypingDelayMax(Number(e.target.value))}
                      className="w-full accent-primary-500"
                    />
                    <span className="text-xs font-bold text-slate-700 min-w-[50px]">
                      {typingDelayMax} giây
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-400 block font-medium">
                    Giả lập người thật đang soạn tin (tránh trả lời quá nhanh gây nghi ngờ bot).
                  </span>
                </div>

                <div className="space-y-2 pt-2">
                  <label className="flex items-center gap-2.5 cursor-pointer text-xs font-bold text-slate-700">
                    <input
                      type="checkbox"
                      checked={handoverOnComplaint}
                      onChange={(e) => setHandoverOnComplaint(e.target.checked)}
                      className="w-4 h-4 rounded border-slate-300 text-primary-500"
                    />
                    <span>Chuyển giao cho người thật khi khách khiếu nại (Handover)</span>
                  </label>
                  <span className="text-[11px] text-slate-400 block font-medium pl-6">
                    Khi khách yêu cầu gặp nhân viên hoặc phàn nàn, AI tự ngắt L2 và phát chuông báo nhân viên.
                  </span>
                </div>
              </div>
            </div>

            {/* Anti-Ban & Debounce Settings Card */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
              <div>
                <h4 className="font-extrabold text-sm text-slate-800 flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-primary-500" /> Gom tin nhắn đứt đoạn & Chống khóa tài khoản (Anti-Ban & Debounce)
                </h4>
                <p className="text-xs text-slate-500 mt-1">
                  Bảo vệ tài khoản Zalo/Facebook/Telegram không bị đánh dấu spam khi khách nhắn tin liên tục hoặc ngắt quãng.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block">
                    Thời gian gom tin nhắn đứt đoạn (Debounce): {messageDebounceSeconds}s
                  </label>
                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min={1}
                      max={15}
                      value={messageDebounceSeconds}
                      onChange={(e) => setMessageDebounceSeconds(Number(e.target.value))}
                      className="w-full accent-primary-500"
                    />
                    <span className="text-xs font-bold text-slate-700 min-w-[45px]">
                      {messageDebounceSeconds} giây
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-400 block font-medium">
                    Khi khách nhắn nhiều câu ngắn liên tục, AI sẽ chờ {messageDebounceSeconds}s rồi gom lại trả lời 1 lần duy nhất như người thật.
                  </span>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block">
                    Giãn cách an toàn giữa 2 lần AI trả lời (Cooldown): {aiCooldownSeconds}s
                  </label>
                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min={5}
                      max={120}
                      step={5}
                      value={aiCooldownSeconds}
                      onChange={(e) => setAiCooldownSeconds(Number(e.target.value))}
                      className="w-full accent-primary-500"
                    />
                    <span className="text-xs font-bold text-slate-700 min-w-[45px]">
                      {aiCooldownSeconds} giây
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-400 block font-medium">
                    Ngăn AI tự động trả lời quá dồn dập trong cùng một cuộc trò chuyện.
                  </span>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block">
                    Giới hạn tối đa số tin AI / giờ trên mỗi kênh
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={300}
                    value={aiMaxPerHourPerChannel}
                    onChange={(e) => setAiMaxPerHourPerChannel(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold outline-none focus:border-primary-500"
                  />
                  <span className="text-[11px] text-slate-400 block font-medium">
                    Ngưỡng an toàn chống quét thuật toán của Zalo/Facebook (khuyến nghị 20 - 50 tin/giờ).
                  </span>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block">
                    Hạn mức tối đa số tin AI tự động / ngày toàn Shop
                  </label>
                  <input
                    type="number"
                    min={10}
                    max={5000}
                    value={aiMaxPerDayPerTenant}
                    onChange={(e) => setAiMaxPerDayPerTenant(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold outline-none focus:border-primary-500"
                  />
                  <span className="text-[11px] text-slate-400 block font-medium">
                    Hạn mức bảo vệ chi phí API và ngăn chặn bot lặp vô tận.
                  </span>
                </div>
              </div>
            </div>

            {/* Save Button Bar */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-200">
              <button
                onClick={handleSaveConfig}
                className="px-6 py-2.5 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 active:scale-[0.99] transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center gap-2"
              >
                <Check className="w-4 h-4" /> Lưu cấu hình AI
              </button>
            </div>
          </div>
        )}

        {/* ================= TAB PRICING: BẢNG GIÁ & DỰ BÁO CHI PHÍ ================= */}
        {mainTab === 'pricing' && (
          <div className="space-y-6 animate-in fade-in duration-150">
            {/* Header / Intro Card */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="p-2 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200">
                      <DollarSign className="w-5 h-5" />
                    </span>
                    <div>
                      <h3 className="font-black text-base text-slate-800">
                        Bảng Giá AI &amp; Gợi Ý Lựa Chọn Model Phù Hợp
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Tỷ giá tạm tính: 1 USD ≈ 25.400 VNĐ. Chi phí trả trực tiếp cho nhà cung cấp AI (Google, OpenAI, DeepSeek, Anthropic) theo dung lượng sử dụng thực tế (Pay-as-you-go). Bạn chỉ cần chọn 1 model duy nhất tối ưu nhất cho toàn bộ cửa hàng.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5" /> Tiết kiệm 97% - 99% so với nhân viên trực chat
                  </span>
                </div>
              </div>

              {/* Strategic Guide by Business Needs */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                <div className="p-4 rounded-2xl border border-emerald-200 bg-emerald-50/40 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-emerald-800 flex items-center gap-1.5">
                      <Flame className="w-4 h-4 text-emerald-600" /> Bán Lẻ &amp; Tốc Độ Siêu Nhanh
                    </span>
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-200 text-emerald-900">
                      Rẻ nhất thị trường
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    Khuyên dùng <strong>Gemini 2.5 Flash</strong>. Phản hồi dưới 0.8 giây, tiếng Việt tự nhiên và giá token chỉ ~1.900đ / 1M token input. Lý tưởng cho 90% shop thời trang, F&amp;B, mỹ phẩm, đồ gia dụng.
                  </p>
                </div>

                <div className="p-4 rounded-2xl border border-blue-200 bg-blue-50/40 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-blue-800 flex items-center gap-1.5">
                      <Sliders className="w-4 h-4 text-blue-600" /> Tư Vấn Kỹ Thuật &amp; Logic Cao
                    </span>
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-blue-200 text-blue-900">
                      Chính xác cao
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    Khuyên dùng <strong>GPT-4o mini</strong>. Khả năng đọc hiểu tài liệu, so sánh thông số kỹ thuật, tuân thủ chặt chẽ chính sách bán hàng và bảng giá phức tạp mà không bị nhầm lẫn.
                  </p>
                </div>

                <div className="p-4 rounded-2xl border border-amber-200 bg-amber-50/40 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-amber-800 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-amber-600" /> Dịch Vụ Cao Cấp / Khách VIP
                    </span>
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-amber-200 text-amber-900">
                      Văn phong tinh tế
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 leading-relaxed">
                    Khuyên dùng <strong>Claude 3.5 Haiku</strong>. Giọng điệu đồng cảm, lịch sự, câu chữ uyển chuyển như chuyên viên CSKH chuyên nghiệp. Rất thích hợp cho Spa, Thẩm mỹ, Bất động sản, Thiết kế nội thất.
                  </p>
                </div>
              </div>
            </div>

            {/* Model Pricing Cards Catalog */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
              {MODEL_PRICING_CATALOG.map((m) => {
                const isSelected = selectedModels[provider] === m.id;
                return (
                  <div
                    key={m.id}
                    className={`bg-white rounded-2xl border p-5 shadow-xs flex flex-col justify-between transition hover:shadow-md ${
                      isSelected ? 'border-primary-500 ring-2 ring-primary-500/20' : 'border-slate-200'
                    }`}
                  >
                    <div className="space-y-4">
                      {/* Header */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                            {m.provider}
                          </span>
                          {isSelected && (
                            <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-primary-100 text-primary-700 flex items-center gap-1">
                              <Check className="w-3 h-3" /> Đang chọn
                            </span>
                          )}
                        </div>
                        <h4 className="font-extrabold text-sm text-slate-800">{m.name}</h4>
                        <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full border ${m.badgeColor}`}>
                          {m.badge}
                        </span>
                      </div>

                      {/* Pricing Specs */}
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-2 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-500">Token Đầu Vào (Input):</span>
                          <span className="font-bold text-slate-800">
                            ${m.inputPer1M} <span className="text-[10px] text-slate-400 font-normal">/ 1M</span>
                            <span className="block text-[10px] text-emerald-600 font-medium text-right">
                              ≈ {(m.inputPer1M * 25400).toLocaleString('vi-VN')} đ
                            </span>
                          </span>
                        </div>
                        <div className="flex items-center justify-between pt-1 border-t border-slate-200/60">
                          <span className="text-slate-500">Token Trả Lời (Output):</span>
                          <span className="font-bold text-slate-800">
                            ${m.outputPer1M} <span className="text-[10px] text-slate-400 font-normal">/ 1M</span>
                            <span className="block text-[10px] text-emerald-600 font-medium text-right">
                              ≈ {(m.outputPer1M * 25400).toLocaleString('vi-VN')} đ
                            </span>
                          </span>
                        </div>
                        <div className="flex items-center justify-between pt-1 border-t border-slate-200/60">
                          <span className="text-slate-500">Độ trễ trung bình:</span>
                          <span className="font-extrabold text-blue-600">{m.latency}</span>
                        </div>
                      </div>

                      {/* Details */}
                      <div className="space-y-2 text-[11px] leading-relaxed">
                        <p className="text-slate-600">
                          <strong>Điểm mạnh:</strong> {m.highlight}
                        </p>
                        <p className="text-slate-600">
                          <strong>Tiêu chí lựa chọn:</strong> {m.criteria}
                        </p>
                        <p className="text-slate-600">
                          <strong>Phù hợp cho:</strong> {m.recommendedFor}
                        </p>
                      </div>
                    </div>

                    <div className="pt-4 mt-4 border-t border-slate-100 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setForecastModel(m.id);
                          toast.success(`Đã đưa model ${m.name} vào máy tính dự báo.`);
                        }}
                        className="flex-1 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-[11px] font-bold text-slate-700 transition cursor-pointer text-center"
                      >
                        Dự báo chi phí
                      </button>
                      <button
                        type="button"
                        onClick={() => applyModelFromPricing(m.id)}
                        className={`px-3 py-2 rounded-xl text-[11px] font-bold transition cursor-pointer flex items-center justify-center gap-1 ${
                          isSelected
                            ? 'bg-slate-100 text-slate-400 cursor-default'
                            : 'bg-primary-500 hover:bg-primary-600 text-white shadow-2xs'
                        }`}
                      >
                        {isSelected ? 'Đang dùng' : 'Chọn dùng'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Interactive 30-Day Cost Estimator Tool */}
            {(() => {
              const currentModelObj = MODEL_PRICING_CATALOG.find((m) => m.id === forecastModel) || MODEL_PRICING_CATALOG[0];
              const avgInputTokensPerTurn = 200 + forecastContextCount * 70 + 60;
              const avgOutputTokensPerTurn = 220;

              const dailyInputTokens = forecastDailyMessages * avgInputTokensPerTurn;
              const dailyOutputTokens = forecastDailyMessages * avgOutputTokensPerTurn;
              const dailyTotalTokens = dailyInputTokens + dailyOutputTokens;

              const dailyCostUsd = (dailyInputTokens / 1_000_000) * currentModelObj.inputPer1M + (dailyOutputTokens / 1_000_000) * currentModelObj.outputPer1M;
              const monthlyCostUsd = dailyCostUsd * 30;
              const dailyCostVnd = Math.round(dailyCostUsd * 25400);
              const monthlyCostVnd = Math.round(monthlyCostUsd * 25400);

              const humanStaffSalaryVnd = 7_500_000;
              const savingsPercent = Math.max(90, Math.min(99.9, Math.round(((humanStaffSalaryVnd - monthlyCostVnd) / humanStaffSalaryVnd) * 100)));

              return (
                <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-7 shadow-xs space-y-6">
                  <div className="flex items-start justify-between gap-4 flex-wrap pb-4 border-b border-slate-100">
                    <div>
                      <h4 className="font-black text-base text-slate-800 flex items-center gap-2">
                        <Calculator className="w-5 h-5 text-emerald-600" /> Công Cụ Dự Báo Chi Phí AI Trong 1 Tháng (30 Ngày)
                      </h4>
                      <p className="text-xs text-slate-500 mt-1">
                        Ước lượng chi phí token hàng tháng dựa trên lượng tin nhắn thực tế của cửa hàng bạn.
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-500">Model đang tính:</span>
                      <select
                        value={forecastModel}
                        onChange={(e) => setForecastModel(e.target.value)}
                        className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold bg-white text-slate-800 outline-none focus:border-primary-500"
                      >
                        {MODEL_PRICING_CATALOG.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name} ({m.provider})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Input Controls */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Daily Messages */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-slate-700">
                          Số tin nhắn khách hàng gửi / ngày:
                        </label>
                        <span className="text-sm font-black text-primary-600">
                          {forecastDailyMessages.toLocaleString('vi-VN')} tin / ngày
                        </span>
                      </div>

                      <div className="flex items-center gap-3">
                        <input
                          type="range"
                          min={10}
                          max={2000}
                          step={10}
                          value={forecastDailyMessages}
                          onChange={(e) => setForecastDailyMessages(Number(e.target.value))}
                          className="w-full accent-primary-500"
                        />
                      </div>

                      {/* Quick Presets */}
                      <div className="flex items-center gap-1.5 flex-wrap pt-1">
                        <span className="text-[11px] text-slate-400 font-medium">Chọn nhanh:</span>
                        {[50, 100, 200, 500, 1000, 2000].map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setForecastDailyMessages(preset)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                              forecastDailyMessages === preset
                                ? 'bg-primary-500 text-white shadow-2xs'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                          >
                            {preset} tin
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Context History Depth */}
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-slate-700">
                          Độ dài ngữ cảnh lịch sử đọc kèm:
                        </label>
                        <span className="text-sm font-black text-slate-800">
                          {forecastContextCount} tin nhắn gần nhất
                        </span>
                      </div>

                      <div className="flex items-center gap-3">
                        <input
                          type="range"
                          min={5}
                          max={30}
                          step={5}
                          value={forecastContextCount}
                          onChange={(e) => setForecastContextCount(Number(e.target.value))}
                          className="w-full accent-primary-500"
                        />
                      </div>

                      <p className="text-[11px] text-slate-400">
                        Ước tính trung bình mỗi lượt trả lời: ~{avgInputTokensPerTurn.toLocaleString('vi-VN')} tokens đầu vào, ~{avgOutputTokensPerTurn.toLocaleString('vi-VN')} tokens trả lời.
                      </p>
                    </div>
                  </div>

                  {/* Calculation Result Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                      <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">
                        Tổng tin AI trả lời (30 ngày)
                      </span>
                      <div className="text-xl font-black text-slate-800">
                        {(forecastDailyMessages * 30).toLocaleString('vi-VN')} <span className="text-xs font-medium text-slate-400">tin nhắn</span>
                      </div>
                      <span className="text-[11px] text-slate-400 block">
                        ≈ {(dailyTotalTokens * 30 / 1_000_000).toFixed(2)} triệu tokens
                      </span>
                    </div>

                    <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                      <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wide">
                        Chi phí dự kiến / ngày
                      </span>
                      <div className="text-xl font-black text-slate-800">
                        {dailyCostVnd.toLocaleString('vi-VN')} <span className="text-xs font-medium text-slate-400">VNĐ</span>
                      </div>
                      <span className="text-[11px] text-slate-400 block">
                        ≈ ${dailyCostUsd.toFixed(4)} / ngày
                      </span>
                    </div>

                    {/* Big Monthly Highlight */}
                    <div className="p-4 rounded-2xl bg-linear-to-br from-emerald-500/10 to-teal-500/10 border border-emerald-300 space-y-1 sm:col-span-2 lg:col-span-1">
                      <span className="text-[11px] font-black text-emerald-800 uppercase tracking-wide flex items-center gap-1">
                        <Flame className="w-3.5 h-3.5 text-emerald-600" /> Dự báo Chi phí 1 Tháng (30 Ngày)
                      </span>
                      <div className="text-2xl font-black text-emerald-700">
                        {monthlyCostVnd.toLocaleString('vi-VN')} <span className="text-sm font-bold">VNĐ</span>
                      </div>
                      <span className="text-[11px] font-bold text-emerald-600 block">
                        ≈ ${monthlyCostUsd.toFixed(2)} USD / tháng
                      </span>
                    </div>

                    {/* Comparison with Human Agent */}
                    <div className="p-4 rounded-2xl bg-linear-to-br from-indigo-500/10 to-blue-500/10 border border-indigo-200 space-y-1 sm:col-span-2 lg:col-span-1">
                      <span className="text-[11px] font-bold text-indigo-700 uppercase tracking-wide flex items-center gap-1">
                        <TrendingDown className="w-3.5 h-3.5 text-indigo-600" /> So với 1 nhân sự trực chat
                      </span>
                      <div className="text-xl font-black text-indigo-900">
                        Tiết kiệm ~{savingsPercent}%
                      </div>
                      <span className="text-[11px] text-slate-500 block">
                        (Nhân viên ~{humanStaffSalaryVnd.toLocaleString('vi-VN')}đ vs AI {monthlyCostVnd.toLocaleString('vi-VN')}đ)
                      </span>
                    </div>
                  </div>

                  {/* Call to action */}
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-4 flex-wrap">
                    <div className="flex items-center gap-2.5">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                      <div className="text-xs text-slate-700">
                        Bạn thấy model <strong>{currentModelObj.name}</strong> phù hợp với nhu cầu và ngân sách của bạn?
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        applyModelFromPricing(currentModelObj.id);
                        setMainTab('config');
                      }}
                      className="px-4 py-2 rounded-xl bg-primary-500 hover:bg-primary-600 text-white text-xs font-bold transition flex items-center gap-1.5 shadow-sm cursor-pointer"
                    >
                      <Check className="w-4 h-4" /> Áp dụng {currentModelObj.name} ngay
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {/* ================= TAB 2: DỮ LIỆU SẢN PHẨM (AI GROUNDING) ================= */}
        {mainTab === 'product' && (
          <div className="space-y-5 animate-in fade-in duration-150">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <div>
                  <h4 className="font-extrabold text-sm text-slate-800 flex items-center gap-2">
                    <ShoppingBag className="w-4 h-4 text-primary-500" /> Trí thông minh Dữ liệu Sản phẩm (Real-time DB Search)
                  </h4>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed font-medium">
                    AI tự động gọi công cụ tra cứu kho hàng khi khách hỏi về mẫu mã, báo giá, loại cửa. Trả về chính xác 100% giá và đính kèm Thẻ Sản phẩm tương tác.
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={productSearchEnabled}
                    onChange={(e) => setProductSearchEnabled(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-500"></div>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block">Số sản phẩm gợi ý tối đa mỗi lần</label>
                  <select
                    value={maxProductResults}
                    onChange={(e) => setMaxProductResults(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none"
                  >
                    <option value={1}>1 sản phẩm phù hợp nhất</option>
                    <option value={2}>2 sản phẩm (để khách so sánh)</option>
                    <option value={3}>3 sản phẩm (khuyến nghị)</option>
                    <option value={5}>5 sản phẩm</option>
                    <option value={6}>6 sản phẩm (khi khách muốn xem nhiều)</option>
                    <option value={8}>8 sản phẩm</option>
                    <option value={10}>10 sản phẩm (tối đa)</option>
                  </select>
                  <span className="text-[11px] text-slate-400 block font-medium">
                    Khi khách yêu cầu số lượng cụ thể (ví dụ: &quot;gửi 5 mẫu&quot;), AI sẽ tự động điều chỉnh theo yêu cầu trong giới hạn này.
                  </span>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 block">Ưu tiên hàng Nổi bật</label>
                  <label className="flex items-center gap-2.5 cursor-pointer text-xs font-bold text-slate-700 pt-2">
                    <input
                      type="checkbox"
                      checked={prioritizeFeatured}
                      onChange={(e) => setPrioritizeFeatured(e.target.checked)}
                      className="w-4 h-4 rounded border-slate-300 text-primary-500"
                    />
                    <span>Ưu tiên tư vấn các sản phẩm có đánh dấu Nổi bật (⭐ isFeatured)</span>
                  </label>
                  <span className="text-[11px] text-slate-400 block font-medium pl-6">
                    Đẩy mạnh các mẫu đang chạy khuyến mãi hoặc có tỷ lệ chốt cao.
                  </span>
                </div>
              </div>

              {/* Allowed Categories Selector */}
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <label className="text-xs font-bold text-slate-700 block">
                  Danh mục sản phẩm trong CSDL cho phép AI tư vấn (Để trống = Tất cả)
                </label>
                <div className="flex items-center gap-2 flex-wrap">
                  {categories.map((cat) => {
                    const isSelected = allowedCategories.includes(cat);
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => {
                          if (isSelected) {
                            setAllowedCategories(allowedCategories.filter((c) => c !== cat));
                          } else {
                            setAllowedCategories([...allowedCategories, cat]);
                          }
                        }}
                        className={`px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer transition flex items-center gap-1.5 ${
                          isSelected
                            ? 'bg-primary-500 text-white border-primary-500 shadow-2xs'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {isSelected && <Check className="w-3.5 h-3.5" />}
                        <span>{cat}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Save Button */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-200">
              <button
                onClick={handleSaveConfig}
                className="px-6 py-2.5 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 active:scale-[0.99] transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center gap-2"
              >
                <Check className="w-4 h-4" /> Lưu cấu hình Sản phẩm AI
              </button>
            </div>
          </div>
        )}

        {/* ================= TAB 3: PERSONA & GIỌNG VĂN (1 Ô NHẬP DUY NHẤT) ================= */}
        {mainTab === 'persona' && (
          <div className="space-y-4 animate-in fade-in duration-150">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Persona Scope Selector */}
              <div className="lg:col-span-4 space-y-3">
                <div className="bg-white border border-slate-200 rounded-2xl p-3 shadow-xs space-y-2">
                  <span className="text-[11px] font-bold text-slate-400 block px-1">NGỮ CẢNH CHUNG:</span>
                  <button
                    type="button"
                    onClick={() => handleSelectPersonaScope('shared')}
                    className={`w-full text-left p-3 rounded-xl transition cursor-pointer border text-xs font-bold flex items-center justify-between ${
                      selectedPersonaScope === 'shared'
                        ? 'bg-primary-500 text-white border-primary-500 shadow-xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <Lock className="w-4 h-4" />
                      <div>
                        <div className="font-bold">Chung cho Toàn Shop</div>
                        <span className={`text-[10px] block font-normal ${selectedPersonaScope === 'shared' ? 'text-white/80' : 'text-slate-400'}`}>
                          Mặc định áp dụng cho mọi kênh
                        </span>
                      </div>
                    </div>
                  </button>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-3 shadow-xs space-y-2">
                  <span className="text-[11px] font-bold text-slate-400 block px-1">TÙY CHỈNH RIÊNG THEO KÊNH:</span>
                  {channels.length > 0 ? (
                    <div className="space-y-1.5 max-h-[380px] overflow-y-auto pr-1">
                      {channels.map((ch) => {
                        const hasCustom = personas.some((p) => p.scope === 'channel' && p.channelId === ch.id && p.rawMarkdown?.trim());
                        const isSelected = selectedPersonaScope === 'channel' && selectedChannelId === ch.id;

                        return (
                          <button
                            key={ch.id}
                            type="button"
                            onClick={() => handleSelectPersonaScope('channel', ch.id)}
                            className={`w-full text-left p-2.5 rounded-xl transition cursor-pointer border text-xs font-bold flex items-center gap-2.5 ${
                              isSelected
                                ? 'bg-primary-500 text-white border-primary-500 shadow-xs'
                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                            }`}
                          >
                            {ch.avatarUrl ? (
                              <img src={ch.avatarUrl} alt={ch.name} className="w-6 h-6 rounded-full object-cover shrink-0" />
                            ) : (
                              <span className="w-6 h-6 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center text-[10px] shrink-0 font-bold">
                                {ch.name[0]?.toUpperCase() || 'C'}
                              </span>
                            )}
                            <div className="truncate flex-1">
                              <span className="truncate block">{ch.name}</span>
                              <span className={`text-[9px] uppercase font-mono ${isSelected ? 'text-white/80' : 'text-slate-400'}`}>
                                {ch.platform}
                              </span>
                            </div>
                            <span
                              className={`text-[9px] px-1.5 py-0.5 rounded-full font-semibold shrink-0 ${
                                isSelected
                                  ? 'bg-white/20 text-white'
                                  : hasCustom
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-slate-100 text-slate-500'
                              }`}
                            >
                              {hasCustom ? 'Đã tùy chỉnh' : 'Dùng chung'}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="p-3 text-[11px] text-slate-400 italic bg-slate-50 rounded-xl border border-slate-200">
                      Chưa có kênh nào được kết nối. Vào Cài đặt kênh để kết nối Zalo/Facebook/Telegram.
                    </div>
                  )}
                </div>
              </div>

              {/* Right Single Context Editor */}
              <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between gap-3 flex-wrap pb-3 border-b border-slate-100">
                  <div>
                    <h4 className="font-extrabold text-sm text-slate-800 flex items-center gap-2">
                      <FileText className="w-4 h-4 text-primary-500" />
                      {selectedPersonaScope === 'shared'
                        ? 'Ngữ cảnh & Hướng dẫn Chung (Toàn Shop)'
                        : `Ngữ cảnh riêng cho kênh: ${channels.find((a) => a.id === selectedChannelId)?.name || 'Kênh'}`}
                    </h4>
                    <span className="text-xs text-slate-400 font-medium">
                      {selectedPersonaScope === 'shared'
                        ? 'Mọi kênh chưa tùy chỉnh sẽ tự động sử dụng ngữ cảnh này'
                        : personas.some((p) => p.scope === 'channel' && p.channelId === selectedChannelId && p.rawMarkdown?.trim())
                        ? 'Kênh này đang sử dụng ngữ cảnh riêng biệt đã lưu'
                        : 'Kênh này hiện đang kế thừa từ ngữ cảnh Chung (Nhập nội dung bên dưới để tạo cấu hình riêng)'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setPreviewingTemplate(null);
                        setTemplateSearchQuery('');
                        setSelectedTemplateCategory('all');
                        setIsTemplateModalOpen(true);
                      }}
                      className="px-3.5 py-1.5 rounded-xl border border-primary-200 bg-primary-50 text-[11px] font-bold text-primary-700 hover:bg-primary-100 transition cursor-pointer flex items-center gap-1.5 shadow-2xs"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-primary-600" /> Chọn mẫu theo ngành nghề ({dbTemplates.length} mẫu)
                    </button>
                    {currentPersonaForm.rawMarkdown && (
                      <button
                        type="button"
                        onClick={() => setCurrentPersonaForm({ ...currentPersonaForm, rawMarkdown: '' })}
                        className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-[11px] font-bold text-slate-500 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                      >
                        Xóa trắng
                      </button>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-700 block">
                      Nội dung Ngữ cảnh & Hướng dẫn (1 ô duy nhất cho toàn bộ thông tin)
                    </label>
                    <span className="text-[11px] text-slate-400 font-mono">
                      {(currentPersonaForm.rawMarkdown || '').length} ký tự
                    </span>
                  </div>
                  <textarea
                    rows={16}
                    spellCheck={false}
                    autoCorrect="off"
                    autoCapitalize="off"
                    value={currentPersonaForm.rawMarkdown || ''}
                    onChange={(e) => setCurrentPersonaForm({ ...currentPersonaForm, rawMarkdown: e.target.value })}
                    placeholder={`Nhập tất cả thông tin cửa hàng, phong cách xưng hô, chính sách bảo hành, lưu ý chốt đơn vào đây...\n\nHoặc bấm "Chọn mẫu theo ngành nghề" ở góc trên bên phải để chọn mẫu kịch bản tối ưu sẵn cho ngành của bạn!`}
                    className="w-full p-4 rounded-xl border border-slate-200 text-xs font-medium leading-relaxed outline-none focus:border-primary-500 bg-white text-slate-800 shadow-2xs font-sans"
                  />
                </div>

                <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-100 text-[11px] text-blue-800 leading-relaxed space-y-1">
                  <p className="font-bold flex items-center gap-1.5">
                    <Lightbulb className="w-3.5 h-3.5 text-primary-500" /> Mẹo viết ngữ cảnh hiệu quả:
                  </p>
                  <p>
                    • Bạn có thể nhấn <strong>"Chọn mẫu theo ngành nghề"</strong> để tham khảo và chèn các mẫu chuẩn (Spa, Cơ khí, Máy ảnh, Bất động sản, Giáo dục, Nội thất, Thời trang, v.v.).
                  </p>
                  <p>
                    • Sau khi chèn mẫu, bạn chỉ cần sửa lại tên shop, số hotline, thời gian bảo hành theo đúng thực tế của bạn rồi bấm <strong>Lưu ngữ cảnh AI</strong>.
                  </p>
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={handleSavePersona}
                    disabled={savingPersona}
                    className="px-6 py-2.5 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center gap-2"
                  >
                    <Check className="w-4 h-4" /> {savingPersona ? 'Đang lưu...' : 'Lưu ngữ cảnh AI'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================= MODAL: KHO MẪU KỊCH BẢN THEO NGÀNH NGHỀ ================= */}
        {isTemplateModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
            <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200">
              {/* Modal Header */}
              <div className="p-5 sm:p-6 border-b border-slate-100 flex items-center justify-between gap-4 bg-slate-50/50">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-primary-500/10 text-primary-600 flex items-center justify-center shrink-0">
                    <Sparkles className="w-5 h-5 text-primary-600" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-base text-slate-800 flex items-center gap-2">
                      Kho Mẫu Ngữ Cảnh Chuẩn Theo Ngành Nghề
                      <span className="text-xs px-2 py-0.5 rounded-full bg-primary-100 text-primary-700 font-bold">
                        {dbTemplates.length} mẫu có sẵn
                      </span>
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Chọn mẫu kịch bản được viết chuẩn chỉ từ cơ sở dữ liệu, tối ưu sẵn quy trình tư vấn và chốt đơn cho từng lĩnh vực kinh doanh.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsTemplateModalOpen(false)}
                  className="w-9 h-9 rounded-xl border border-slate-200 bg-white text-slate-400 hover:text-slate-700 hover:bg-slate-50 transition cursor-pointer flex items-center justify-center shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Modal Body */}
              {previewingTemplate ? (
                /* Detail Preview View */
                <div className="flex-1 overflow-y-auto p-6 space-y-4">
                  <div className="flex items-center justify-between gap-3 flex-wrap pb-3 border-b border-slate-200">
                    <button
                      type="button"
                      onClick={() => setPreviewingTemplate(null)}
                      className="px-3.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer flex items-center gap-1.5"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" /> Quay lại danh sách mẫu
                    </button>

                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-200">
                        {previewingTemplate.category?.name || 'Ngành nghề'}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setCurrentPersonaForm({
                            ...currentPersonaForm,
                            rawMarkdown: previewingTemplate.systemPrompt,
                          });
                          setIsTemplateModalOpen(false);
                          toast.success(`Đã áp dụng mẫu "${previewingTemplate.title}"! Nhớ bấm "Lưu ngữ cảnh AI" để hoàn tất.`);
                        }}
                        className="px-5 py-2 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 active:scale-[0.99] transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center gap-2"
                      >
                        <Check className="w-4 h-4" /> Áp dụng mẫu này ngay
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-2xl p-2 rounded-2xl bg-slate-100 border border-slate-200">{previewingTemplate.icon || '💼'}</span>
                    <div>
                      <h4 className="font-extrabold text-sm text-slate-800">{previewingTemplate.title}</h4>
                      <p className="text-xs text-slate-500">{previewingTemplate.description}</p>
                    </div>
                  </div>

                  <div className="bg-slate-900 text-slate-100 p-5 rounded-2xl border border-slate-800 font-mono text-xs leading-relaxed whitespace-pre-wrap max-h-[420px] overflow-y-auto">
                    {previewingTemplate.systemPrompt}
                  </div>
                </div>
              ) : (
                /* Grid Catalog View */
                <div className="flex-1 flex flex-col overflow-hidden">
                  {/* Search and Filters Bar */}
                  <div className="p-4 sm:p-5 border-b border-slate-100 bg-white space-y-3 shrink-0">
                    <div className="flex items-center gap-3 flex-wrap">
                      <div className="relative flex-1 min-w-[240px]">
                        <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                          type="text"
                          value={templateSearchQuery}
                          onChange={(e) => setTemplateSearchQuery(e.target.value)}
                          placeholder="Tìm kiếm ngành nghề (Spa, cơ khí, máy ảnh, bất động sản, nội thất...)..."
                          className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none focus:border-primary-500"
                        />
                      </div>

                      {templateSearchQuery && (
                        <button
                          type="button"
                          onClick={() => setTemplateSearchQuery('')}
                          className="text-xs text-slate-400 hover:text-slate-600 font-medium"
                        >
                          Xóa tìm kiếm
                        </button>
                      )}
                    </div>

                    {/* Category Tabs */}
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar text-xs">
                      <button
                        type="button"
                        onClick={() => setSelectedTemplateCategory('all')}
                        className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition cursor-pointer ${
                          selectedTemplateCategory === 'all'
                            ? 'bg-primary-500 text-white shadow-2xs'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        ✨ Tất cả ngành nghề ({dbTemplates.length})
                      </button>
                      {dbCategories.map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setSelectedTemplateCategory(cat.id)}
                          className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
                            selectedTemplateCategory === cat.id
                              ? 'bg-primary-500 text-white shadow-2xs'
                              : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          <span>{cat.icon}</span>
                          <span>{cat.name}</span>
                          {cat._count?.templates !== undefined && (
                            <span className="text-[10px] opacity-80">({cat._count.templates})</span>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Cards Grid */}
                  <div className="flex-1 overflow-y-auto p-4 sm:p-6">
                    {loadingTemplates ? (
                      <div className="py-12 flex flex-col items-center justify-center text-slate-400 gap-2">
                        <RefreshCw className="w-6 h-6 animate-spin text-primary-500" />
                        <span className="text-xs">Đang tải kho mẫu ngành nghề...</span>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {dbTemplates
                          .filter((tpl) => {
                            const matchesCat =
                              selectedTemplateCategory === 'all' ||
                              tpl.categoryId === selectedTemplateCategory ||
                              tpl.category?.slug === selectedTemplateCategory;
                            const matchesSearch =
                              !templateSearchQuery.trim() ||
                              tpl.title.toLowerCase().includes(templateSearchQuery.toLowerCase()) ||
                              (tpl.description && tpl.description.toLowerCase().includes(templateSearchQuery.toLowerCase())) ||
                              (tpl.category?.name && tpl.category.name.toLowerCase().includes(templateSearchQuery.toLowerCase()));
                            return matchesCat && matchesSearch;
                          })
                          .map((tpl) => (
                            <div
                              key={tpl.id}
                              className="bg-white border border-slate-200 hover:border-primary-400 rounded-2xl p-4.5 shadow-2xs hover:shadow-md transition flex flex-col justify-between group space-y-3"
                            >
                              <div className="space-y-2.5">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-2xl p-2 rounded-xl bg-slate-50 border border-slate-100 group-hover:scale-105 transition shrink-0">
                                    {tpl.icon || '💼'}
                                  </span>
                                  {tpl.category?.name && (
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 truncate">
                                      {tpl.category.name}
                                    </span>
                                  )}
                                </div>

                                <div>
                                  <h4 className="font-extrabold text-xs text-slate-800 group-hover:text-primary-600 transition line-clamp-1">
                                    {tpl.title}
                                  </h4>
                                  <p className="text-[11px] text-slate-500 mt-1 leading-relaxed line-clamp-2">
                                    {tpl.description || 'Mẫu kịch bản chuyên nghiệp tối ưu cho ngành này.'}
                                  </p>
                                </div>
                              </div>

                              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                                <button
                                  type="button"
                                  onClick={() => setPreviewingTemplate(tpl)}
                                  className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-[11px] font-bold text-slate-700 hover:bg-slate-100 transition cursor-pointer flex items-center justify-center gap-1"
                                >
                                  <Eye className="w-3 h-3 text-slate-500" /> Xem thử
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setCurrentPersonaForm({
                                      ...currentPersonaForm,
                                      rawMarkdown: tpl.systemPrompt,
                                    });
                                    setIsTemplateModalOpen(false);
                                    toast.success(`Đã áp dụng mẫu "${tpl.title}"! Nhớ bấm "Lưu ngữ cảnh AI" để hoàn tất.`);
                                  }}
                                  className="px-2.5 py-1.5 rounded-xl bg-primary-500 text-white text-[11px] font-bold hover:bg-primary-600 transition cursor-pointer flex items-center justify-center gap-1 shadow-2xs"
                                >
                                  <Check className="w-3 h-3" /> Áp dụng
                                </button>
                              </div>
                            </div>
                          ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================= TAB 4: KỊCH BẢN & LOẠI TRỪ ================= */}
        {mainTab === 'scenario' && (
          <div className="space-y-5 animate-in fade-in duration-150">
            {/* Create Scenario Form */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
              <div>
                <h4 className="font-bold text-sm text-slate-800 flex items-center gap-2">
                  <Plus className="w-4 h-4 text-primary-500" /> Thêm Kịch Bản AI Trả Lời Chuẩn
                </h4>
                <p className="text-xs text-slate-500 mt-0.5 font-medium leading-relaxed">
                  Khi khách hỏi câu hỏi chứa từ khóa kích hoạt, AI sẽ ưu tiên bám sát câu trả lời chuẩn (như STK đặt cọc, địa chỉ showroom, hotline bảo hành).
                </p>
              </div>

              <form onSubmit={handleAddScenario} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                  <div className="sm:col-span-4 space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">Tên kịch bản</label>
                    <input
                      type="text"
                      required
                      value={scenarioName}
                      onChange={(e) => setScenarioName(e.target.value)}
                      placeholder="Ví dụ: STK Cọc tiền, Bảng giá..."
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none"
                    />
                  </div>

                  <div className="sm:col-span-4 space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">
                      Từ khóa kích hoạt (phân cách bằng dấu phẩy)
                    </label>
                    <input
                      type="text"
                      value={scenarioKeywords}
                      onChange={(e) => setScenarioKeywords(e.target.value)}
                      placeholder="stk, số tài khoản, chuyển khoản, cọc"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none"
                    />
                  </div>

                  <div className="sm:col-span-2 space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">Áp dụng</label>
                    <select
                      value={scenarioChannelId}
                      onChange={(e) => setScenarioChannelId(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none"
                    >
                      <option value="all">Mọi kênh</option>
                      {channels.map((ch) => (
                        <option key={ch.id} value={ch.id}>
                          {ch.name} ({ch.platform})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2 space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">Độ ưu tiên</label>
                    <input
                      type="number"
                      value={scenarioPriority}
                      onChange={(e) => setScenarioPriority(Number(e.target.value))}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">Nội dung câu trả lời chuẩn</label>
                  <textarea
                    rows={3}
                    required
                    spellCheck={false}
                    autoCorrect="off"
                    value={scenarioAnswer}
                    onChange={(e) => setScenarioAnswer(e.target.value)}
                    placeholder="Dạ STK bên em là MB Bank: 9999999999 - CTY VICHAT..."
                    className="w-full p-3 rounded-xl border border-slate-200 text-xs outline-none focus:border-primary-500 font-medium"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-1">
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center gap-1.5"
                  >
                    <Check className="w-4 h-4" /> Thêm kịch bản
                  </button>
                </div>
              </form>
            </div>

            {/* Scenarios Table */}
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs p-5 space-y-4">
              <h4 className="font-bold text-sm text-slate-800">
                📜 Danh sách kịch bản hoạt động ({scenarios.length})
              </h4>

              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse min-w-[650px]">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase">
                      <th className="py-2.5 px-4">TÊN KỊCH BẢN</th>
                      <th className="py-2.5 px-4">TỪ KHÓA</th>
                      <th className="py-2.5 px-4">CÂU TRẢ LỜI</th>
                      <th className="py-2.5 px-4">ƯU TIÊN</th>
                      <th className="py-2.5 px-4 text-right pr-6">THAO TÁC</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs font-medium">
                    {scenarios.length > 0 ? (
                      scenarios.map((s) => (
                        <tr key={s.id} className="hover:bg-slate-50">
                          <td className="py-3 px-4 font-bold text-slate-800">{s.name}</td>
                          <td className="py-3 px-4 font-mono text-primary-600 font-bold">
                            {s.keywords?.join(', ')}
                          </td>
                          <td className="py-3 px-4 font-medium text-slate-700 truncate max-w-[280px]">
                            {s.answer}
                          </td>
                          <td className="py-3 px-4 font-bold">{s.priority}</td>
                          <td className="py-3 px-4 text-right pr-6">
                            <button
                              onClick={() => handleDeleteScenario(s.id)}
                              className="text-slate-400 hover:text-red-600 cursor-pointer p-1"
                              title="Xóa kịch bản"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={5} className="py-12 text-center text-xs text-slate-400 font-medium">
                          Chưa có kịch bản nào.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Exclusions Settings Card */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
              <h4 className="font-bold text-sm text-slate-800 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-500" /> Quy tắc Loại trừ (AI không tự ý trả lời)
              </h4>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 block">
                  Nhãn khách hàng chặn AI (Khách có nhãn này AI sẽ không tự ý trả lời):
                </label>
                <div className="flex items-center gap-2 flex-wrap">
                  {shopTags.length > 0 ? (
                    shopTags.map((tg) => {
                      const isChecked = excludedTags.includes(tg.id);
                      return (
                        <button
                          key={tg.id}
                          type="button"
                          onClick={() => {
                            if (isChecked) setExcludedTags(excludedTags.filter((t) => t !== tg.id));
                            else setExcludedTags([...excludedTags, tg.id]);
                          }}
                          className={`px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer transition flex items-center gap-1.5 ${
                            isChecked
                              ? 'bg-red-500 text-white border-red-500 shadow-2xs'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full inline-block shrink-0"
                            style={{ backgroundColor: tg.color || '#3B82F6' }}
                          />
                          {isChecked && <X className="w-3.5 h-3.5" />}
                          <span>{tg.name}</span>
                        </button>
                      );
                    })
                  ) : (
                    <div className="p-3 text-[11px] text-slate-400 italic bg-white rounded-xl border border-slate-200">
                      Chưa có nhãn nào trong shop. Vào mục Quản lý Nhãn để tạo nhãn.
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 5: THỬ CHAT & TOOL INSPECTOR ================= */}
        {mainTab === 'chat' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start animate-in fade-in duration-150">
            {/* Left Chat Window */}
            <div className={`bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs flex flex-col h-[700px] ${
              showDebugInspector ? 'lg:col-span-7' : 'lg:col-span-12'
            }`}>
              <div className="p-4 border-b border-slate-100 flex items-center justify-between gap-4 flex-wrap bg-slate-50/50">
                <div className="flex items-center gap-3 flex-wrap text-xs">
                  <span className="font-bold text-slate-700">Provider:</span>
                  <span className="px-2.5 py-1 rounded-lg bg-primary-50 text-primary-700 font-bold font-mono border border-primary-200">
                    {provider.toUpperCase()} ({selectedModels[provider]})
                  </span>
                  {channels.length > 0 && (
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-slate-500">Giả lập kênh:</span>
                      <select
                        value={simulatedChannelId}
                        onChange={(e) => setSimulatedChannelId(e.target.value)}
                        className="px-2 py-1 rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none"
                      >
                        <option value="all">Mặc định (Chung)</option>
                        {channels.map((ch) => (
                          <option key={ch.id} value={ch.id}>{ch.name} ({ch.platform})</option>
                        ))}
                      </select>
                    </div>
                  )}
                  <button
                    onClick={() => setChatMessages([])}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-bold hover:bg-slate-50 cursor-pointer flex items-center gap-1"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Làm mới
                  </button>
                </div>

                <button
                  onClick={() => setShowDebugInspector(!showDebugInspector)}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-bold hover:bg-slate-50 cursor-pointer flex items-center gap-1.5 shadow-2xs"
                >
                  <Terminal className="w-3.5 h-3.5 text-primary-500" />
                  {showDebugInspector ? 'Ẩn Inspector' : 'Hiện Inspector'}
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-50/30">
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200/80 text-amber-900 text-xs space-y-2 leading-relaxed">
                  <div className="font-bold flex items-center gap-1.5">
                    💡 <strong>Thử nghiệm AI Tra cứu Sản phẩm:</strong> Bạn đóng vai khách hàng gõ thử các câu hỏi về giá, mẫu mã, loại cửa...
                  </div>
                  <div className="text-[11px] text-amber-800 space-y-0.5 italic">
                    <div>Ví dụ: "Tư vấn cho mình khóa vân tay cửa nhôm dưới 3 triệu"</div>
                    <div>Hoặc: "Shop có bảo hành thế nào?", "Cho mình xin số tài khoản cọc"</div>
                  </div>
                </div>

                {chatMessages.map((m) => (
                  <div key={m.id} className="space-y-2">
                    <div className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={`max-w-[80%] p-3.5 rounded-2xl text-xs leading-relaxed font-medium shadow-2xs whitespace-pre-line ${
                          m.sender === 'user'
                            ? 'bg-primary-500 text-white rounded-br-none'
                            : 'bg-white text-slate-800 border border-slate-200 rounded-bl-none'
                        }`}
                      >
                        {m.text}
                      </div>
                    </div>

                    {/* Render Interactive Product Cards if returned by Tool */}
                    {m.productCards && m.productCards.length > 0 && (
                      <div className="flex flex-col gap-2 pl-4 max-w-[80%]">
                        <span className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
                          📦 <strong>{m.productCards.length} Sản phẩm tìm thấy từ Database:</strong>
                        </span>
                        {m.productCards.map((prod) => (
                          <div
                            key={prod.id}
                            className="p-3 rounded-xl border border-slate-200 bg-white flex items-center gap-3 shadow-xs"
                          >
                            {prod.imageUrl ? (
                              <img src={prod.imageUrl} alt={prod.name} className="w-12 h-12 rounded-lg object-cover border border-slate-100" />
                            ) : (
                              <div className="w-12 h-12 rounded-lg bg-slate-100 flex items-center justify-center text-slate-400 font-bold text-xs">
                                No IMG
                              </div>
                            )}
                            <div className="flex-1 min-w-0">
                              <div className="font-bold text-xs text-slate-800 truncate">{prod.name}</div>
                              <div className="text-[11px] text-primary-600 font-bold mt-0.5">
                                {prod.price > 0 ? `${prod.price.toLocaleString('vi-VN')}đ` : 'Liên hệ'}
                              </div>
                              {prod.unlockFeatures?.length > 0 && (
                                <div className="text-[10px] text-slate-400 truncate">
                                  Mở: {prod.unlockFeatures.join(', ')}
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}

                {simulating && (
                  <div className="flex justify-start">
                    <div className="bg-white border border-slate-200 p-3.5 rounded-2xl text-xs text-slate-400 font-medium italic animate-pulse flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-amber-500 animate-spin" />
                      AI đang suy luận & tra cứu kho sản phẩm...
                    </div>
                  </div>
                )}
              </div>

              <form onSubmit={handleSendSimulatedMessage} className="p-4 border-t border-slate-100 bg-white flex items-center gap-3">
                <input
                  type="text"
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  placeholder="Gõ tin như khách hàng... (ví dụ: tư vấn khóa vân tay cửa nhôm giá 3 triệu)"
                  className="flex-1 px-4 py-2.5 rounded-2xl border border-slate-200 text-xs font-medium outline-none focus:border-primary-500"
                />
                <button
                  type="submit"
                  disabled={simulating}
                  className="w-10 h-10 rounded-2xl bg-primary-500 hover:bg-primary-600 text-white flex items-center justify-center cursor-pointer shadow-md shadow-blue-500/20 transition disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>

            {/* Right Live Tool Inspector Panel */}
            {showDebugInspector && (
              <div className="lg:col-span-5 bg-slate-900 text-slate-200 border border-slate-800 rounded-2xl p-5 shadow-xs space-y-4 h-[700px] overflow-y-auto font-mono text-xs">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div className="font-bold flex items-center gap-2 text-emerald-400">
                    <Terminal className="w-4 h-4" /> Live Tool & Prompt Inspector
                  </div>
                  <span className="text-[10px] text-slate-500">Real-time</span>
                </div>

                {lastDebugInfo ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-2 text-[11px] p-3 rounded-xl bg-slate-800/80 border border-slate-700">
                      <div>Latency: <strong className="text-emerald-400">{lastDebugInfo.latencyMs}ms</strong></div>
                      <div>Cost: <strong className="text-amber-400">${lastDebugInfo.totalCostUsd}</strong></div>
                      <div>Prompt Tokens: <strong className="text-slate-300">{lastDebugInfo.promptTokens}</strong></div>
                      <div>Output Tokens: <strong className="text-slate-300">{lastDebugInfo.completionTokens}</strong></div>
                    </div>

                    {lastDebugInfo.toolCallsExecuted && lastDebugInfo.toolCallsExecuted.length > 0 ? (
                      <div className="space-y-2">
                        <span className="text-[11px] font-bold text-amber-400 block">
                          ⚡ Tool Calling Executed:
                        </span>
                        {lastDebugInfo.toolCallsExecuted.map((tc, i) => (
                          <div key={i} className="p-3 rounded-xl bg-slate-800 border border-amber-500/30 space-y-1">
                            <div className="font-bold text-primary-400">Function: {tc.name}()</div>
                            <pre className="text-[10px] text-slate-300 overflow-x-auto whitespace-pre-wrap">
                              {JSON.stringify(tc.args, null, 2)}
                            </pre>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-[11px] text-slate-500 italic">
                        Không có Tool Call nào trong lượt trả lời này.
                      </div>
                    )}

                    {lastDebugInfo.productCards && lastDebugInfo.productCards.length > 0 && (
                      <div className="space-y-2">
                        <span className="text-[11px] font-bold text-emerald-400 block">
                          📦 Sản phẩm trích xuất từ DB ({lastDebugInfo.productCards.length}):
                        </span>
                        <div className="space-y-1.5">
                          {lastDebugInfo.productCards.map((p) => (
                            <div key={p.id} className="p-2 rounded-lg bg-slate-800 text-[11px]">
                              • [{p.code}] {p.name} - {p.price?.toLocaleString()}đ
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="py-24 text-center text-slate-500 text-xs italic">
                    Gõ câu hỏi bên khung chat để xem luồng suy luận, câu lệnh Query DB và token tiêu hao tại đây.
                  </div>
                )}
              </div>
            )}
          </div>
        )}

      </div>
    </>
  );
}
