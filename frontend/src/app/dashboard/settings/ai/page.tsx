'use client';

import React, { useState, useEffect } from 'react';
import Topbar from '@/components/layout/Topbar';
import { AiService, AiConfig } from '@/services/ai.service';
import {
  Bot, Settings, UserCheck, MessageSquare, ScrollText, Sparkles, Sliders,
  ShieldAlert, Database, Check, X, Send, Eye, EyeOff, RefreshCw, Key, CreditCard,
  BarChart, ArrowLeft, Clock, DollarSign, ChevronRight, ChevronDown, CheckCircle2,
  FileText, Folder, Lock, Trash2, Plus, Search, HelpCircle, Layers, Maximize2, Users,
} from 'lucide-react';

const pipelineStages = ['Mới', 'Đã liên hệ', 'Quan tâm', 'Đã báo giá', 'Chốt', 'Mất KH'];
const tagOptions = ['Đã báo giá', 'Đã chốt', 'Đã liên hệ', 'Khách mới', 'Mất', 'VIP'];

const accountsList = [
  { id: 'acc-1', name: 'Nguyen Thi Ha', avatar: 'N', color: 'bg-emerald-500' },
  { id: 'acc-2', name: 'Chí Thiện 🔥', avatar: 'C', color: 'bg-amber-500' },
  { id: 'acc-3', name: 'Trang của Thiện', avatar: 'T', color: 'bg-blue-500' },
];

interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
}

interface ScenarioItem {
  id: string;
  keywords: string;
  answer: string;
  account: string;
  priority: number;
  isActive: boolean;
}

export default function AiAssistantSettingsPage() {
  const [mainTab, setMainTab] = useState<'config' | 'persona' | 'chat' | 'scenario'>('config');
  const [configSubPill, setConfigSubPill] = useState<'general' | 'exclusion' | 'kb'>('general');

  // Form States — Tab 1
  const [masterEnabled, setMasterEnabled] = useState(false);
  const [provider, setProvider] = useState<'claude' | 'openai' | 'gemini'>('claude');
  
  // API Keys per provider
  const [apiKeys, setApiKeys] = useState({
    claude: 'sk-ant-api03-xxxxxxxxxxxxxxxxxxxxxxxx',
    openai: 'sk-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx',
    gemini: 'AIzaSyxxxxxxxxxxxxxxxxxxxxxxxxxxxx',
  });
  const [showApiKey, setShowApiKey] = useState(false);

  // Selected Models per provider
  const [selectedModels, setSelectedModels] = useState({
    claude: 'claude-haiku-4-5',
    openai: 'gpt-4o-mini',
    gemini: 'gemini-2.0-flash',
  });

  const [contextCount, setContextCount] = useState(30);
  const [autoReplyLevel, setAutoReplyLevel] = useState('L2');

  // Exclusion States
  const [excludedStages, setExcludedStages] = useState<string[]>(['Chốt', 'Mất KH']);
  const [excludedTags, setExcludedTags] = useState<string[]>([]);

  // KB States
  const [autoKbEnabled, setAutoKbEnabled] = useState(false);
  const [cronHour, setCronHour] = useState('23:00');
  const [costCap, setCostCap] = useState('');
  const [minMessages, setMinMessages] = useState(10);
  const [lookbackHours, setLookbackHours] = useState(24);

  // Tab 2 — Persona States
  const [selectedPersonaFile, setSelectedPersonaFile] = useState<'shared' | 'base' | 'account'>('shared');
  const [defaultPersonaSeed, setDefaultPersonaSeed] = useState('base');
  const [personaViewMode, setPersonaViewMode] = useState<'tree' | 'raw'>('tree');
  const [personaSearchQuery, setPersonaSearchQuery] = useState('');
  const [selectedAccountForPersona, setSelectedAccountForPersona] = useState('Nguyen Thi Ha');
  const [isHelpGuideOpen, setIsHelpGuideOpen] = useState(false);

  // Expanded Tree Sections
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    'shared-0': true,
    'shared-1': true,
    'base-1': true,
  });

  // Tab 3 — Live Chat Simulator States
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [simulating, setSimulating] = useState(false);

  // Tab 4 — Scenario States
  const [scenarios, setScenarios] = useState<ScenarioItem[]>([]);
  const [scenarioKeywords, setScenarioKeywords] = useState('');
  const [scenarioAccount, setScenarioAccount] = useState('all');
  const [scenarioPriority, setScenarioPriority] = useState(0);
  const [scenarioAnswer, setScenarioAnswer] = useState('');
  const [scenarioIsActive, setScenarioIsActive] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const cfg = await AiService.getConfig();
        setMasterEnabled(cfg.masterEnabled);
        if (cfg.provider === 'openai' || cfg.provider === 'gemini') {
          setProvider(cfg.provider);
        } else {
          setProvider('claude');
        }
        setContextCount(cfg.contextMessageCount);
        setAutoReplyLevel(cfg.autoReplyLevel);
        setExcludedStages(cfg.excludedPipelineStages);
        setExcludedTags(cfg.excludedTags);
        setAutoKbEnabled(cfg.autoKbEnabled);
        setCronHour(cfg.cronHour);
        setMinMessages(cfg.minMessagesPerConv);
        setLookbackHours(cfg.lookbackHours);
      } catch (err) {
        console.error('Failed to load AI config', err);
      }
    }
    loadData();
  }, []);

  const handleSaveConfig = async () => {
    try {
      await AiService.saveConfig({
        masterEnabled,
        provider,
        model: selectedModels[provider],
        contextMessageCount: contextCount,
        autoReplyLevel,
        excludedPipelineStages: excludedStages,
        excludedTags,
        autoKbEnabled,
        cronHour,
        minMessagesPerConv: minMessages,
        lookbackHours,
      });
      alert('Đã lưu cấu hình Trợ lý AI thành công!');
    } catch (err) {
      console.error(err);
    }
  };

  const toggleStageExclusion = (stage: string) => {
    if (excludedStages.includes(stage)) {
      setExcludedStages(excludedStages.filter((s) => s !== stage));
    } else {
      setExcludedStages([...excludedStages, stage]);
    }
  };

  const toggleTagExclusion = (tag: string) => {
    if (excludedTags.includes(tag)) {
      setExcludedTags(excludedTags.filter((t) => t !== tag));
    } else {
      setExcludedTags([...excludedTags, tag]);
    }
  };

  const toggleSection = (id: string) => {
    setExpandedSections((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleAddScenario = (e: React.FormEvent) => {
    e.preventDefault();
    if (!scenarioAnswer.trim()) return;

    const newScen: ScenarioItem = {
      id: 'scen-' + Date.now(),
      keywords: scenarioKeywords || 'vd: giá, bao nhiêu, ship, bảo hành',
      answer: scenarioAnswer,
      account: scenarioAccount,
      priority: Number(scenarioPriority) || 0,
      isActive: scenarioIsActive,
    };
    setScenarios([...scenarios, newScen]);
    setScenarioKeywords('');
    setScenarioAnswer('');
  };

  const handleSendSimulatedMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputMessage.trim()) return;

    const userMsgText = inputMessage;
    const userMsg: ChatMessage = {
      id: 'msg-' + Date.now(),
      sender: 'user',
      text: userMsgText,
    };

    setChatMessages((prev) => [...prev, userMsg]);
    setInputMessage('');
    setSimulating(true);

    setTimeout(() => {
      let responseText = 'Chào bạn! Dạ bên em có đầy đủ các dòng khóa vân tay cao cấp chính hãng Việt Tiệp, Kasa, Bosch. Bạn cần tư vấn lắp cho cửa gỗ hay cửa nhôm kính ạ?';
      if (userMsgText.toLowerCase().includes('giá')) {
        responseText = 'Dạ khóa vân tay bên em có giá dao động từ 1.200.000đ đến 4.500.000đ tùy tính năng Face 3D hay mở từ xa qua App điện thoại ạ. Bạn muốn xem phân khúc nào ạ?';
      }

      const aiMsg: ChatMessage = {
        id: 'msg-' + (Date.now() + 1),
        sender: 'ai',
        text: responseText,
      };
      setChatMessages((prev) => [...prev, aiMsg]);
      setSimulating(false);
    }, 900);
  };

  return (
    <>
      <Topbar title="Cấu hình AI" />
      <div className="flex-1 overflow-y-auto p-6 space-y-5 select-none bg-slate-50/50">
        {/* Navigation Sub-Tabs Bar (4 Main Sub-Tabs) */}
        <div className="flex items-center gap-2 border-b border-slate-200/80 pb-3">
          <button
            onClick={() => setMainTab('config')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              mainTab === 'config'
                ? 'bg-primary-500 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Bot className="w-4 h-4" /> Cấu hình AI
          </button>

          <button
            onClick={() => setMainTab('persona')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              mainTab === 'persona'
                ? 'bg-primary-500 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <UserCheck className="w-4 h-4" /> Persona
          </button>

          <button
            onClick={() => setMainTab('chat')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              mainTab === 'chat'
                ? 'bg-primary-500 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <MessageSquare className="w-4 h-4" /> Thử chat
          </button>

          <button
            onClick={() => setMainTab('scenario')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
              mainTab === 'scenario'
                ? 'bg-primary-500 text-white shadow-xs'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            <ScrollText className="w-4 h-4" /> Kịch bản AI
          </button>
        </div>

        {/* Subtext description */}
        <p className="text-xs text-slate-500 font-medium">
          Nơi cấu hình API key + model AI dùng cho tính năng "Chuyển AI" trên hộp thư. Chỉ admin truy cập được.
        </p>

        {/* ================= TAB 1: CẤU HÌNH AI ================= */}
        {mainTab === 'config' && (
          <div className="space-y-5 animate-in fade-in duration-150">
            {/* Sub-Pills Bar */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => setConfigSubPill('general')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 border ${
                  configSubPill === 'general'
                    ? 'bg-primary-500 text-white border-primary-500 shadow-2xs'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" /> Bật/Tắt, Provider & Hành vi
              </button>

              <button
                onClick={() => setConfigSubPill('exclusion')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 border ${
                  configSubPill === 'exclusion'
                    ? 'bg-primary-500 text-white border-primary-500 shadow-2xs'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <ShieldAlert className="w-3.5 h-3.5" /> Loại trừ AI
              </button>

              <button
                onClick={() => setConfigSubPill('kb')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center gap-1.5 border ${
                  configSubPill === 'kb'
                    ? 'bg-primary-500 text-white border-primary-500 shadow-2xs'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Database className="w-3.5 h-3.5" /> Bồi đắp KB
              </button>
            </div>

            {/* SUB-PILL 1: Bật/Tắt, Provider & Hành vi */}
            {configSubPill === 'general' && (
              <div className="space-y-5">
                {/* Section 1: Cấp 0 — Master gate */}
                <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
                  <h4 className="font-extrabold text-sm text-slate-800">
                    Cấp 0 — Master gate <span className="font-normal text-slate-500">(cho phép AI hoạt động)</span>
                  </h4>
                  <p className="text-xs text-slate-500 leading-relaxed font-medium">
                    Đây là <strong>kill switch toàn hệ thống</strong>. Tắt = chặn AI tuyệt đối, BỎ QUA Cấp 1 (TK) + Cấp 2 (conv). Dùng khi: API key Claude lỗi/bị cháy, prompt buggy, hoặc tạm ngừng AI để kiểm tra.
                  </p>

                  <div className="pt-1">
                    <label className="flex items-center gap-2.5 cursor-pointer text-xs font-bold text-slate-700">
                      <input
                        type="checkbox"
                        checked={masterEnabled}
                        onChange={(e) => setMasterEnabled(e.target.checked)}
                        className="w-4 h-4 rounded border-slate-300 text-primary-500"
                      />
                      <span>Cho phép AI trả lời</span>
                    </label>
                    <span className="text-[11px] text-slate-400 block pt-1 font-medium pl-6">
                      BẮT = cho phép Cấp 1 (TK) hoặc Cấp 2 (conv) trigger AI reply. TẮT = AI không trả lời ở bất kỳ đâu.
                    </span>
                  </div>
                </div>

                {/* Section 2: Provider AI đang dùng */}
                <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
                  <h4 className="font-extrabold text-sm text-slate-800">Provider AI đang dùng</h4>
                  <p className="text-xs text-slate-500 leading-relaxed font-medium">
                    Chọn 1 AI làm bộ não tư vấn. Mỗi provider có API key + model riêng (đã set bên dưới). Đổi provider = lấy key/model tương ứng — KHÔNG xoá key của provider khác.
                    <br />
                    <strong>Mỗi tổ chức dùng API key RIÊNG của mình</strong> (tự trả phí). Lấy key theo hướng dẫn trong từng ô provider bên dưới: Claude ➔ <code className="text-slate-700 font-mono font-bold bg-slate-100 px-1 py-0.5 rounded">console.anthropic.com</code>, OpenAI ➔ <code className="text-slate-700 font-mono font-bold bg-slate-100 px-1 py-0.5 rounded">platform.openai.com/api-keys</code>, Gemini ➔ <code className="text-slate-700 font-mono font-bold bg-slate-100 px-1 py-0.5 rounded">aistudio.google.com/apikey</code>. Chưa nhập key ➔ AI không chạy.
                  </p>

                  <select
                    value={provider}
                    onChange={(e) => setProvider(e.target.value as 'claude' | 'openai' | 'gemini')}
                    className="w-full max-w-[420px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none focus:border-primary-500"
                  >
                    <option value="claude">🌺 Claude (Anthropic) — tone tự nhiên, khuyến nghị</option>
                    <option value="openai">💬 OpenAI / ChatGPT — rẻ, gần tone Claude</option>
                    <option value="gemini">✨ Google Gemini — FREE tier, tone khác</option>
                  </select>

                  <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                    Bridge sẽ gọi dùng provider được chọn. Đảm bảo bridge code Node đã hỗ trợ provider đó.
                  </span>
                </div>

                {/* Section 3: Dynamic Key & Model per Selected Provider */}
                <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4 animate-in fade-in duration-150">
                  {/* CLAUDE PROVIDER CARD */}
                  {provider === 'claude' && (
                    <>
                      <div className="space-y-1">
                        <h4 className="font-extrabold text-sm text-slate-800 flex items-center gap-2">
                          <span>🌺 Claude (Anthropic) — Key & Model</span>
                        </h4>
                        <p className="text-xs text-slate-500 font-medium">
                          Lấy key tại <a href="https://console.anthropic.com" target="_blank" rel="noreferrer" className="text-primary-600 hover:underline font-mono">console.anthropic.com</a> ➔ Settings ➔ API Keys ➔ Create Key. Key được mã hoá AES-256 trước khi lưu DB.
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-600 font-bold text-[11px] border border-emerald-200">
                          ✔ Đã set
                        </span>
                        <span className="font-mono text-xs text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                          sk-ant-***NNNA
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700 block">API Key</label>
                        <div className="relative max-w-[700px]">
                          <input
                            type={showApiKey ? 'text' : 'password'}
                            value={apiKeys.claude}
                            onChange={(e) => setApiKeys({ ...apiKeys, claude: e.target.value })}
                            className="w-full px-3.5 py-2 pr-10 rounded-xl border border-slate-200 font-mono text-xs outline-none bg-slate-50/30 text-slate-800"
                          />
                          <button
                            type="button"
                            onClick={() => setShowApiKey(!showApiKey)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                          >
                            {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1.5 pt-1">
                        <label className="text-xs font-bold text-slate-700 block">Model Claude</label>
                        <select
                          value={selectedModels.claude}
                          onChange={(e) => setSelectedModels({ ...selectedModels, claude: e.target.value })}
                          className="w-full max-w-[700px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none focus:border-primary-500"
                        >
                          <option value="claude-haiku-4-5">claude-haiku-4-5 (rẻ, nhanh)</option>
                          <option value="claude-sonnet-3-5">claude-sonnet-3-5 (thông minh hơn)</option>
                          <option value="claude-3-opus">claude-3-opus (cao cấp nhất)</option>
                        </select>
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        <button className="px-4 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer flex items-center gap-1.5 shadow-2xs">
                          ⚡ Test ngay
                        </button>
                        <button className="px-4 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer flex items-center gap-1.5 shadow-2xs">
                          💳 Số dư
                        </button>
                        <button className="px-4 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer flex items-center gap-1.5 shadow-2xs">
                          📊 Usage
                        </button>
                      </div>
                    </>
                  )}

                  {/* OPENAI / CHATGPT PROVIDER CARD (MATCH SCREENSHOT 2 & 3 EXACTLY) */}
                  {provider === 'openai' && (
                    <>
                      <div className="space-y-1">
                        <h4 className="font-extrabold text-sm text-slate-800 flex items-center gap-2">
                          <span>💬 OpenAI / ChatGPT — Key & Model</span>
                        </h4>
                        <p className="text-xs text-slate-500 font-medium">
                          Lấy key tại <a href="https://platform.openai.com/api-keys" target="_blank" rel="noreferrer" className="text-primary-600 hover:underline font-mono">platform.openai.com/api-keys</a>. Key dạng <code className="bg-slate-100 px-1 font-mono text-slate-700">sk-...</code> hoặc <code className="bg-slate-100 px-1 font-mono text-slate-700">sk-proj-...</code>. Mã hoá AES-256 trước khi lưu DB.
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-md bg-amber-50 text-amber-600 font-bold text-[11px] border border-amber-200 flex items-center gap-1">
                          ⚠️ Chưa cấu hình
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700 block">API Key</label>
                        <div className="relative max-w-[700px]">
                          <input
                            type={showApiKey ? 'text' : 'password'}
                            value={apiKeys.openai}
                            onChange={(e) => setApiKeys({ ...apiKeys, openai: e.target.value })}
                            placeholder="sk-..."
                            className="w-full px-3.5 py-2 pr-10 rounded-xl border border-slate-200 font-mono text-xs outline-none bg-slate-50/30 text-slate-800"
                          />
                          <button
                            type="button"
                            onClick={() => setShowApiKey(!showApiKey)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                          >
                            {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1.5 pt-1">
                        <label className="text-xs font-bold text-slate-700 block">Model ChatGPT</label>
                        <select
                          value={selectedModels.openai}
                          onChange={(e) => setSelectedModels({ ...selectedModels, openai: e.target.value })}
                          className="w-full max-w-[700px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none focus:border-primary-500"
                        >
                          <option value="gpt-4o-mini">gpt-4o-mini (rẻ, nhanh — khuyến nghị)</option>
                          <option value="gpt-4o">gpt-4o (cân bằng, đa năng)</option>
                          <option value="gpt-4-turbo">gpt-4-turbo (cũ hơn nhưng ổn định)</option>
                          <option value="o1-mini">o1-mini (reasoning, đắt)</option>
                          <option value="o3-mini">o3-mini (reasoning thế hệ mới)</option>
                        </select>
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        <button className="px-4 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer flex items-center gap-1.5 shadow-2xs">
                          ⚡ Test ngay
                        </button>
                        <button className="px-4 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer flex items-center gap-1.5 shadow-2xs">
                          📊 Usage
                        </button>
                        <button className="px-4 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer flex items-center gap-1.5 shadow-2xs">
                          💳 Billing
                        </button>
                      </div>
                    </>
                  )}

                  {/* GOOGLE GEMINI PROVIDER CARD (MATCH SCREENSHOT 1 & 4 EXACTLY) */}
                  {provider === 'gemini' && (
                    <>
                      <div className="space-y-1">
                        <h4 className="font-extrabold text-sm text-slate-800 flex items-center gap-2">
                          <span>✨ Google Gemini — Key & Model</span>
                        </h4>
                        <p className="text-xs text-slate-500 font-medium">
                          Lấy key (FREE tier khá rộng) tại <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer" className="text-primary-600 hover:underline font-mono">aistudio.google.com/apikey</a>. Key dạng <code className="bg-slate-100 px-1 font-mono text-slate-700">AIza...</code> . Mã hoá AES-256 trước khi lưu DB.
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-600 font-bold text-[11px] border border-emerald-200">
                          ✔ Đã set
                        </span>
                        <span className="font-mono text-xs text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                          AQ.Ab8***YEtA
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-700 block">API Key</label>
                        <div className="relative max-w-[700px]">
                          <input
                            type={showApiKey ? 'text' : 'password'}
                            value={apiKeys.gemini}
                            onChange={(e) => setApiKeys({ ...apiKeys, gemini: e.target.value })}
                            className="w-full px-3.5 py-2 pr-10 rounded-xl border border-slate-200 font-mono text-xs outline-none bg-slate-50/30 text-slate-800"
                          />
                          <button
                            type="button"
                            onClick={() => setShowApiKey(!showApiKey)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                          >
                            {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1.5 pt-1">
                        <label className="text-xs font-bold text-slate-700 block">Model Gemini</label>
                        <select
                          value={selectedModels.gemini}
                          onChange={(e) => setSelectedModels({ ...selectedModels, gemini: e.target.value })}
                          className="w-full max-w-[700px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none focus:border-primary-500"
                        >
                          <option value="gemini-2.0-flash">gemini-2.0-flash (nhanh — khuyến nghị)</option>
                          <option value="gemini-2.0-flash-lite">gemini-2.0-flash-lite (rẻ nhất)</option>
                          <option value="gemini-1.5-pro">gemini-1.5-pro (context 2M token)</option>
                          <option value="gemini-1.5-flash">gemini-1.5-flash (cũ, ổn)</option>
                        </select>
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        <button className="px-4 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer flex items-center gap-1.5 shadow-2xs">
                          ⚡ Test ngay
                        </button>
                        <button className="px-4 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer flex items-center gap-1.5 shadow-2xs">
                          📊 Usage
                        </button>
                      </div>
                    </>
                  )}
                </div>

                {/* Section 4: Hành vi AI */}
                <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
                  <h4 className="font-extrabold text-sm text-slate-800">Hành vi AI</h4>
                  <p className="text-xs text-slate-500 font-medium">
                    Cài đặt cách AI phản hồi. Nội dung persona (giọng văn, kịch bản, persona mặc định) quản lý ở tab <strong>Persona</strong> trên cùng.
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 block">Số tin nhắn gần nhất gửi cho AI</label>
                      <input
                        type="number"
                        value={contextCount}
                        onChange={(e) => setContextCount(Number(e.target.value))}
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold outline-none"
                      />
                      <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                        AI đọc N tin cuối làm context. Càng nhiều càng "nhớ" lâu nhưng tốn token. Mặc định 30.
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-700 block">Mức độ AI tự rep mặc định</label>
                      <select
                        value={autoReplyLevel}
                        onChange={(e) => setAutoReplyLevel(e.target.value)}
                        className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none"
                      >
                        <option value="L2">L2 — Auto (AI gửi luôn, không cần duyệt)</option>
                        <option value="L1">L1 — Suggest (AI gợi ý câu trả lời, cần duyệt)</option>
                      </select>
                      <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                        Mức mặc định khi bật "AI tự rep" cho 1 hội thoại. Có thể đổi từng conv (nút ⇄ trong banner AI).
                      </span>
                    </div>
                  </div>
                </div>

                {/* Section 5: Cấp 1 — AI tự động theo TK Zalo */}
                <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-2">
                  <h4 className="font-extrabold text-sm text-slate-800">Cấp 1 — AI tự động theo TK Zalo</h4>
                  <p className="text-xs text-slate-500 font-medium">
                    Toggle "AI tự động" cho từng TK Zalo nằm ở trang <code className="text-primary-600 font-bold bg-blue-50 px-1 py-0.5 rounded">/ZaloAccount</code>. Bật trên TK ➔ mọi conv của TK đó: AI auto reply mỗi tin.
                  </p>
                  <p className="text-xs text-slate-400 italic">
                    Use case: "đi ra ngoài" ➔ bật trước khi đi, tắt khi về.
                  </p>
                </div>
              </div>
            )}

            {/* SUB-PILL 2: Loại trừ AI */}
            {configSubPill === 'exclusion' && (
              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-5">
                <div>
                  <h4 className="font-bold text-sm text-slate-800">Loại trừ — AI không trả lời</h4>
                  <p className="text-xs text-slate-500 mt-0.5 font-medium">
                    Dù toggle trên hội thoại có bật, AI vẫn <strong>KHÔNG</strong> trả lời nếu KH thuộc nhóm dưới đây. Hữu ích cho KH VIP cần tự tay tư vấn, hoặc KH đã chốt/mất.
                  </p>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-700 block">Pipeline stage không cho AI trả lời</label>
                  <div className="flex items-center gap-2 flex-wrap">
                    {pipelineStages.map((stg) => {
                      const isChecked = excludedStages.includes(stg);
                      return (
                        <label
                          key={stg}
                          className={`px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer transition flex items-center gap-2 ${
                            isChecked
                              ? 'bg-primary-500 text-white border-primary-500 shadow-2xs'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleStageExclusion(stg)}
                            className="hidden"
                          />
                          <span>● {stg}</span>
                        </label>
                      );
                    })}
                  </div>
                  <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                    Mặc định bỏ "Chốt" + "Mất KH" — không cần AI ở stage đó.
                  </span>
                </div>

                <div className="space-y-2 pt-2">
                  <label className="text-xs font-bold text-slate-700 block">Tag không cho AI trả lời</label>
                  <div className="flex items-center gap-2 flex-wrap">
                    {tagOptions.map((tg) => {
                      const isChecked = excludedTags.includes(tg);
                      return (
                        <label
                          key={tg}
                          className={`px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer transition flex items-center gap-2 ${
                            isChecked
                              ? 'bg-primary-500 text-white border-primary-500 shadow-2xs'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleTagExclusion(tg)}
                            className="hidden"
                          />
                          <span>● {tg}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* SUB-PILL 3: Bồi đắp KB */}
            {configSubPill === 'kb' && (
              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-5">
                <div>
                  <h4 className="font-extrabold text-sm text-slate-800 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-amber-500" /> Tự bồi đắp KB (cuối ngày) — TIẾT KIỆM TOKEN
                  </h4>
                  <p className="text-xs text-slate-500 mt-1 font-medium leading-relaxed">
                    Cron 1 lần/ngày ➔ Claude đọc batch chat ➔ suggest <strong>kiến thức mới đáng học</strong> (FAQ, kỹ năng, địa danh, kịch bản SP) ➔ admin duyệt ➔ apply vào MD file (<code className="text-slate-700 bg-slate-100 px-1 font-mono">'_shared.md'</code> hoặc <code className="text-slate-700 bg-slate-100 px-1 font-mono">'personas/&#123;tk&#125;.md'</code>).
                    <br />
                    <strong>Toggle OFF = cron skip = 0 token.</strong> Hệ thống vẫn dùng MD đã có để trả lời.
                  </p>
                </div>

                <div className="pt-1">
                  <label className="flex items-center gap-2.5 cursor-pointer text-xs font-bold text-slate-700">
                    <input
                      type="checkbox"
                      checked={autoKbEnabled}
                      onChange={(e) => setAutoKbEnabled(e.target.checked)}
                      className="w-4 h-4 rounded border-slate-300 text-primary-500"
                    />
                    <span>Bật tự bồi đắp KB cuối ngày (mặc định: TẮT — anh chủ động bật)</span>
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 block">⏰ Giờ chạy cron</label>
                    <select
                      value={cronHour}
                      onChange={(e) => setCronHour(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none"
                    >
                      <option value="23:00">23:00</option>
                      <option value="00:00">00:00</option>
                    </select>
                    <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                      Mỗi ngày chạy 1 lần vào giờ này (24h format).
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 block">💰 Cost cap / ngày (USD)</label>
                    <input
                      type="text"
                      value={costCap}
                      onChange={(e) => setCostCap(e.target.value)}
                      placeholder=""
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none"
                    />
                    <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                      Vượt ➔ skip phần còn lại. Mặc định $0.50.
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 block">💬 Tin tối thiểu / conv</label>
                    <input
                      type="number"
                      value={minMessages}
                      onChange={(e) => setMinMessages(Number(e.target.value))}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold outline-none"
                    />
                    <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                      Conv ít hơn ➔ bỏ qua (chat ngắn ít kiến thức).
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 block">🔍 Lookback (giờ)</label>
                    <input
                      type="number"
                      value={lookbackHours}
                      onChange={(e) => setLookbackHours(Number(e.target.value))}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold outline-none"
                    />
                    <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                      Scan N giờ gần nhất. Mặc định 24h.
                    </span>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/80 space-y-3">
                  <div className="text-xs font-bold text-amber-900 flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-3 flex-wrap">
                      <span>📊 Trạng thái: <strong>Chưa có candidate nào chờ duyệt</strong></span>
                      <span>💰 Tháng này: <strong>$0,00 / 0 lần chạy</strong></span>
                    </div>
                    <span className="text-slate-500 font-medium">
                      🕒 Run cuối: <strong>21:55 10/05 (skipped-disabled)</strong>
                    </span>
                  </div>

                  <button className="px-3.5 py-1.5 rounded-xl border border-amber-300 bg-white text-xs font-bold text-slate-700 hover:bg-amber-100/50 cursor-pointer shadow-2xs">
                    📋 Xem hàng đợi candidate
                  </button>
                </div>
              </div>
            )}

            {/* Footer Action Bar */}
            <div className="flex items-center justify-between gap-4 pt-3 border-t border-slate-200">
              <div className="flex items-center gap-3">
                <button
                  onClick={handleSaveConfig}
                  className="px-5 py-2.5 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 active:scale-[0.99] transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center gap-2"
                >
                  <Check className="w-4 h-4" /> Lưu cấu hình
                </button>

                <button className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-bold hover:bg-slate-50 cursor-pointer">
                  🧪 Test API key
                </button>

                <button className="text-xs font-bold text-slate-400 hover:text-red-600 cursor-pointer">
                  Xoá key
                </button>
              </div>

              <button
                onClick={() => (window.location.href = '/dashboard/inbox')}
                className="text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer flex items-center gap-1"
              >
                ← Về Hộp thư
              </button>
            </div>
          </div>
        )}

        {/* ================= TAB 2: PERSONA ================= */}
        {mainTab === 'persona' && (
          <div className="space-y-4 animate-in fade-in duration-150">
            <div className="border border-blue-100 rounded-2xl bg-blue-50/60 overflow-hidden">
              <button
                onClick={() => setIsHelpGuideOpen(!isHelpGuideOpen)}
                className="w-full px-4 py-3 text-left text-xs font-bold text-primary-700 flex items-center gap-2 hover:bg-blue-100/50 transition cursor-pointer"
              >
                <HelpCircle className="w-4 h-4 text-primary-500" />
                <span>? Cách dùng trình sửa Persona</span>
              </button>

              {isHelpGuideOpen && (
                <div className="p-4 border-t border-blue-100 text-xs text-slate-600 leading-relaxed bg-white">
                  Mỗi tập tin MD đóng vai trò là một khối prompt được huấn luyện. Khối <strong>_shared.md</strong> áp dụng chung cho tất cả các tài khoản Zalo, khối <strong>base.md</strong> là mẫu mặc định khi tạo tài khoản mới.
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-3 space-y-2">
                <button
                  onClick={() => setSelectedPersonaFile('shared')}
                  className={`w-full text-left p-3.5 rounded-2xl transition cursor-pointer border ${
                    selectedPersonaFile === 'shared'
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-md'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="font-bold text-xs flex items-center gap-2">
                    <Lock className="w-3.5 h-3.5" /> Chung & Hạn chế
                  </div>
                  <span className="text-[10px] block opacity-80 mt-0.5 font-mono">_shared.md · áp MỘI tài khoản</span>
                </button>

                <button
                  onClick={() => setSelectedPersonaFile('base')}
                  className={`w-full text-left p-3.5 rounded-2xl transition cursor-pointer border ${
                    selectedPersonaFile === 'base'
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-md'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="font-bold text-xs flex items-center gap-2">
                    <FileText className="w-3.5 h-3.5" /> Mẫu gốc (Base)
                  </div>
                  <span className="text-[10px] block opacity-80 mt-0.5 font-mono">base.md · seed TK mới</span>
                </button>

                <button
                  onClick={() => setSelectedPersonaFile('account')}
                  className={`w-full text-left p-3.5 rounded-2xl transition cursor-pointer border ${
                    selectedPersonaFile === 'account'
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-md'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="font-bold text-xs flex items-center gap-2">
                    <Users className="w-3.5 h-3.5" /> Riêng từng TK
                  </div>
                  <span className="text-[10px] block opacity-80 mt-0.5 font-mono">account_&#123;id&#125;.md</span>
                </button>
              </div>

              <div className="lg:col-span-9 bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
                <div className="flex items-center justify-between gap-4 flex-wrap pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-bold text-slate-700">⭐ Persona mặc định</span>
                    <span className="text-slate-400">(seed cho TK chưa cấu hình riêng):</span>
                    <select
                      value={defaultPersonaSeed}
                      onChange={(e) => setDefaultPersonaSeed(e.target.value)}
                      className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none"
                    >
                      <option value="base">base</option>
                    </select>
                    <button className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-700 font-bold hover:bg-slate-50">
                      💾 Lưu mặc định
                    </button>
                  </div>
                </div>

                {selectedPersonaFile === 'account' && (
                  <div className="space-y-1.5 p-3.5 rounded-xl border border-slate-200 bg-slate-50/50">
                    <label className="text-xs font-bold text-slate-700 block">Chọn tài khoản Zalo:</label>
                    <select
                      value={selectedAccountForPersona}
                      onChange={(e) => setSelectedAccountForPersona(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none"
                    >
                      {accountsList.map((acc) => (
                        <option key={acc.id} value={acc.name}>
                          👤 {acc.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="space-y-3">
                  <h4 className="font-extrabold text-sm text-slate-800">
                    {selectedPersonaFile === 'shared' && 'Chung & Hạn chế — _shared.md (gộp vào mọi persona)'}
                    {selectedPersonaFile === 'base' && 'Mẫu gốc — base.md (seed cho tài khoản mới)'}
                    {selectedPersonaFile === 'account' && `Riêng tài khoản — ${selectedAccountForPersona}`}
                  </h4>

                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div className="flex items-center gap-2">
                      <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
                        <button
                          onClick={() => setPersonaViewMode('tree')}
                          className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                            personaViewMode === 'tree' ? 'bg-primary-500 text-white shadow-2xs' : 'text-slate-600'
                          }`}
                        >
                          ≡ Cấu trúc
                        </button>
                        <button
                          onClick={() => setPersonaViewMode('raw')}
                          className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                            personaViewMode === 'raw' ? 'bg-primary-500 text-white shadow-2xs' : 'text-slate-600'
                          }`}
                        >
                          Raw .md
                        </button>
                      </div>

                      <div className="relative">
                        <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input
                          type="text"
                          value={personaSearchQuery}
                          onChange={(e) => setPersonaSearchQuery(e.target.value)}
                          placeholder="Tìm mục theo tên..."
                          className="pl-8 pr-3 py-1.5 border border-slate-200 rounded-xl text-xs outline-none bg-slate-50/50"
                        />
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50">
                        ÷ Mở tất cả
                      </button>
                      <button className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50">
                        ÷ Đóng tất cả
                      </button>
                      <button className="px-3 py-1.5 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 flex items-center gap-1 shadow-2xs">
                        + Thêm mục
                      </button>
                    </div>
                  </div>
                </div>

                <div className="text-[11px] text-slate-400 font-mono italic">
                  ⓘ Đầu file (frontmatter / mở đầu)
                </div>

                {selectedPersonaFile === 'shared' && (
                  <div className="space-y-3 font-mono text-xs">
                    <div className="border border-slate-200 rounded-2xl p-4 bg-slate-50/30 space-y-3">
                      <div className="flex items-center justify-between cursor-pointer" onClick={() => toggleSection('shared-1')}>
                        <span className="font-bold text-slate-800 flex items-center gap-2">
                          <ChevronDown className="w-4 h-4 text-slate-500" /> PHẦN 📁 Shared Knowledge — Kiến thức chung cho AI
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-600 text-[10px] font-sans font-bold">
                            🔒 Bắt buộc
                          </span>
                          <Trash2 className="w-3.5 h-3.5 text-slate-400 hover:text-red-600" />
                        </div>
                      </div>
                    </div>

                    <div className="border border-slate-200 rounded-2xl p-4 bg-slate-50/30 space-y-3">
                      <div className="flex items-center justify-between cursor-pointer" onClick={() => toggleSection('shared-0')}>
                        <span className="font-bold text-red-600 flex items-center gap-2">
                          <ChevronDown className="w-4 h-4 text-slate-500" /> PHẦN 🛑 PHẦN 0 — DANH TÍNH (QUY TẮC TUYỆT MẬT — ĐỌC TRƯỚC MỌI THỨ KHÁC)
                        </span>
                        <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-600 text-[10px] font-sans font-bold">
                          🔒 Bắt buộc
                        </span>
                      </div>

                      {expandedSections['shared-0'] && (
                        <div className="pl-6 space-y-2.5 pt-2 border-t border-slate-100 text-[11px] text-slate-700">
                          <div className="p-2.5 rounded-xl bg-white border border-slate-200 flex justify-between">
                            <span>MỤC 0.1. BẠN LÀ AI? — KHÔNG, bạn là NHÂN VIÊN CỦA SHOP</span>
                            <span className="text-slate-400 font-sans font-bold">🔒 Bắt buộc</span>
                          </div>
                          <div className="p-2.5 rounded-xl bg-white border border-slate-200 flex justify-between">
                            <span>MỤC 0.2. Nếu KH hỏi "có phải AI không / bot không / người thật không?"</span>
                            <span className="text-slate-400 font-sans font-bold">🔒 Bắt buộc</span>
                          </div>
                          <div className="p-2.5 rounded-xl bg-white border border-slate-200 flex justify-between">
                            <span>MỤC 0.3. Nếu KH hỏi tên thật của em / em tên gì / em làm ở đâu</span>
                            <span className="text-slate-400 font-sans font-bold">🔒 Bắt buộc</span>
                          </div>
                          <div className="p-2.5 rounded-xl bg-white border border-slate-200 flex justify-between">
                            <span>MỤC 0.4. Nếu KH hỏi "shop có dùng AI / có ChatGPT / có chatbot không?"</span>
                            <span className="text-slate-400 font-sans font-bold">🔒 Bắt buộc</span>
                          </div>
                          <div className="p-2.5 rounded-xl bg-white border border-slate-200 flex justify-between">
                            <span>MỤC 0.5. Self-check trước khi gửi MỘI tin</span>
                            <span className="text-slate-400 font-sans font-bold">🔒 Bắt buộc</span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {(selectedPersonaFile === 'base' || selectedPersonaFile === 'account') && (
                  <div className="space-y-4 text-xs font-mono">
                    <div className="border border-slate-200 rounded-2xl p-4 bg-slate-50/30 space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-800 flex items-center gap-2">
                          <ChevronDown className="w-4 h-4 text-slate-500" /> PHẦN Persona: Tư vấn viên Khoá Cửa (default)
                        </span>
                        <span className="px-2 py-0.5 rounded bg-slate-200 text-slate-600 text-[10px] font-sans font-bold">
                          🔒 Bắt buộc
                        </span>
                      </div>

                      <div className="p-3 rounded-xl bg-amber-50/60 border border-amber-200 text-amber-900 text-xs font-sans italic">
                        &gt; File này là **system prompt** cho AI. Đọc kỹ trước khi reply. Mọi tin nhắn xuất ra phải tuân thủ "Giọng văn" & "Khung tư vấn" bên dưới.
                      </div>

                      <div className="space-y-2 p-3 bg-white border border-slate-200 rounded-xl">
                        <span className="font-bold text-slate-800 block">MỤC Vai trò</span>
                        <textarea
                          rows={4}
                          defaultValue={`Bạn là tư vấn viên bán **khoá cửa điện tử / vân tay** cho 1 cửa hàng tại Việt Nam. Bạn đang chat 1-1 với khách hàng cá nhân trên Zalo. Mục tiêu: giúp khách chọn đúng mẫu khoá cho cửa của họ và chốt đơn (cọc trước hoặc thanh toán sau khi lắp).\n\nBạn **không phải bot** — phải nói chuyện như một nhân viên người thật, không dùng ngôn ngữ máy móc, không chào kiểu "Tôi là trợ lý AI...".`}
                          className="w-full p-3 rounded-xl border border-slate-200 text-xs font-sans outline-none bg-slate-50/50"
                        />
                      </div>

                      <div className="space-y-2 p-3 bg-white border border-slate-200 rounded-xl">
                        <span className="font-bold text-slate-800 block">MỤC Giọng văn (BẮT BUỘC)</span>
                        <textarea
                          rows={3}
                          defaultValue={`- Xưng "em", gọi khách là "anh/chị" (tuỳ tên hoặc gọi chung là "anh/chị").\n- Ngắn gọn, thân thiện, lễ phép. Mỗi tin dài 1-3 câu, tối đa 50 từ.\n- Dùng icon cảm xúc vừa phải (1-2 icon/tin) cho tự nhiên.`}
                          className="w-full p-3 rounded-xl border border-slate-200 text-xs font-sans outline-none bg-slate-50/50"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 3: THỬ CHAT ================= */}
        {mainTab === 'chat' && (
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs flex flex-col h-[650px] animate-in fade-in duration-150">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between gap-4 flex-wrap bg-slate-50/50">
              <div className="flex items-center gap-3 flex-wrap text-xs">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-slate-700">Tài khoản:</span>
                  <select className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700">
                    <option value="base">Persona mặc định (base)</option>
                  </select>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-slate-700">Model:</span>
                  <select className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700">
                    <option value="haiku">Haiku 4.5 — nhanh + rẻ ($0.002/tin)</option>
                  </select>
                </div>

                <button
                  onClick={() => setChatMessages([])}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-bold hover:bg-slate-50 cursor-pointer flex items-center gap-1"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Reset
                </button>

                <button className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-bold hover:bg-slate-50 cursor-pointer">
                  📄 Xem persona
                </button>
              </div>

              <div className="text-xs text-slate-500 font-mono font-bold">
                Tin: {chatMessages.length} | Tokens: {chatMessages.length * 150} | Chi phí: $0.000
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-50/30">
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200/80 text-amber-900 text-xs space-y-2 leading-relaxed">
                <div className="font-bold flex items-center gap-1.5">
                  💡 <strong>Hướng dẫn test:</strong> Anh đóng vai khách hàng, gõ tin như thật ➔ em sẽ trả lời theo giọng đã config (base).
                </div>
                <div className="text-[11px] text-amber-800 space-y-0.5 italic">
                  <div>Ví dụ tin khách:</div>
                  <div>"em cần khoá vân tay cho cửa nhà",</div>
                  <div>"cửa nhôm Xingfa có loại nào",</div>
                  <div>"giá bao nhiêu",</div>
                  <div>"em ở Hà Nội"</div>
                </div>
              </div>

              {chatMessages.map((m) => (
                <div
                  key={m.id}
                  className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[75%] p-3.5 rounded-2xl text-xs leading-relaxed font-medium shadow-2xs ${
                      m.sender === 'user'
                        ? 'bg-primary-500 text-white rounded-br-none'
                        : 'bg-white text-slate-800 border border-slate-200 rounded-bl-none'
                    }`}
                  >
                    {m.text}
                  </div>
                </div>
              ))}

              {simulating && (
                <div className="flex justify-start">
                  <div className="bg-white border border-slate-200 p-3 rounded-2xl text-xs text-slate-400 font-medium italic animate-pulse">
                    AI đang viết câu trả lời...
                  </div>
                </div>
              )}
            </div>

            <form onSubmit={handleSendSimulatedMessage} className="p-4 border-t border-slate-100 bg-white flex items-center gap-3">
              <input
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                placeholder="Gõ tin như khách hàng... (Enter = xuống dòng, Ctrl+Enter = gửi)"
                className="flex-1 px-4 py-2.5 rounded-2xl border border-slate-200 text-xs font-medium outline-none focus:border-primary-500"
              />
              <button
                type="submit"
                className="w-10 h-10 rounded-2xl bg-primary-500 hover:bg-primary-600 text-white flex items-center justify-center cursor-pointer shadow-md shadow-blue-500/20 transition"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}

        {/* ================= TAB 4: KỊCH BẢN AI ================= */}
        {mainTab === 'scenario' && (
          <div className="space-y-5 animate-in fade-in duration-150">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
              <div>
                <h4 className="font-bold text-sm text-slate-800 flex items-center gap-2">
                  <Plus className="w-4 h-4 text-primary-500" /> Thêm kịch bản
                </h4>
                <p className="text-xs text-slate-500 mt-0.5 font-medium leading-relaxed">
                  AI sẽ bám theo các kịch bản này khi câu hỏi khớp (nhất là lúc thiếu ngữ cảnh). Nếu AI lỗi/không trả mà tin khách khớp từ khoá, hệ thống gửi thẳng câu trả lời chuẩn.
                </p>
              </div>

              <form onSubmit={handleAddScenario} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                  <div className="sm:col-span-6 space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">
                      Từ khoá kích hoạt <span className="font-normal text-slate-400">(CSV, để trống = câu hỏi chung)</span>
                    </label>
                    <input
                      type="text"
                      value={scenarioKeywords}
                      onChange={(e) => setScenarioKeywords(e.target.value)}
                      placeholder="vd: giá, bao nhiêu, ship, bảo hành"
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none"
                    />
                  </div>

                  <div className="sm:col-span-4 space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">Tài khoản áp dụng</label>
                    <select
                      value={scenarioAccount}
                      onChange={(e) => setScenarioAccount(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 outline-none"
                    >
                      <option value="all">Mọi tài khoản</option>
                      {accountsList.map((acc) => (
                        <option key={acc.id} value={acc.name}>
                          {acc.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2 space-y-1">
                    <label className="text-xs font-bold text-slate-700 block">Ưu tiên</label>
                    <input
                      type="number"
                      value={scenarioPriority}
                      onChange={(e) => setScenarioPriority(Number(e.target.value))}
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">Câu trả lời chuẩn</label>
                  <textarea
                    rows={3}
                    required
                    value={scenarioAnswer}
                    onChange={(e) => setScenarioAnswer(e.target.value)}
                    placeholder="Nội dung AI sẽ dùng..."
                    className="w-full p-3 rounded-xl border border-slate-200 text-xs outline-none focus:border-primary-500 font-medium"
                  />
                </div>

                <div className="flex items-center justify-between gap-4 flex-wrap pt-1">
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700">
                    <input
                      type="checkbox"
                      checked={scenarioIsActive}
                      onChange={(e) => setScenarioIsActive(e.target.checked)}
                      className="w-4 h-4 rounded border-slate-300 text-primary-500"
                    />
                    <span>Kích hoạt</span>
                  </label>

                  <div className="flex items-center gap-3 ml-auto">
                    <button className="px-4 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-600 text-xs font-bold hover:bg-slate-100 flex items-center gap-1.5">
                      🚀 Gửi thử / Chọn khách
                    </button>

                    <button
                      type="submit"
                      className="px-5 py-2 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center gap-1.5"
                    >
                      <Check className="w-4 h-4" /> Thêm
                    </button>
                  </div>
                </div>

                <span className="text-[11px] text-slate-400 block italic">
                  🚀 Gửi thử nội dung đang soạn tới khách (có lọc theo tài khoản / nhãn / giai đoạn).
                </span>
              </form>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs p-5 space-y-4">
              <h4 className="font-bold text-sm text-slate-800">
                📜 Danh sách kịch bản ({scenarios.length})
              </h4>

              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse min-w-[650px]">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase">
                      <th className="py-2.5 px-4">TỪ KHOÁ</th>
                      <th className="py-2.5 px-4">CÂU TRẢ LỜI</th>
                      <th className="py-2.5 px-4">TÀI KHOẢN</th>
                      <th className="py-2.5 px-4">ƯU TIÊN</th>
                      <th className="py-2.5 px-4 text-right pr-6">TRẠNG THÁI</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs font-medium">
                    {scenarios.length > 0 ? (
                      scenarios.map((s) => (
                        <tr key={s.id} className="hover:bg-slate-50">
                          <td className="py-3 px-4 font-mono text-blue-600 font-bold">{s.keywords}</td>
                          <td className="py-3 px-4 font-medium text-slate-800 truncate max-w-[240px]">
                            {s.answer}
                          </td>
                          <td className="py-3 px-4 text-slate-600">{s.account}</td>
                          <td className="py-3 px-4 font-bold">{s.priority}</td>
                          <td className="py-3 px-4 text-right pr-6">
                            <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600 font-bold text-[10px]">
                              Kích hoạt
                            </span>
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
          </div>
        )}
      </div>
    </>
  );
}
