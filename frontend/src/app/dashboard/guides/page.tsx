'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Topbar from '@/components/layout/Topbar';
import {
  Award, Bell, BarChart3, Bot, BookOpen, ChevronDown, ChevronLeft, ChevronRight,
  ExternalLink, HelpCircle, Inbox, Layers, LayoutDashboard, Lightbulb, Link2, LogIn,
  Package, Phone, Rocket, Search, Send, ShieldAlert, ShoppingBag, Sparkles, Tag, Target,
  Timer, Trash2, Users, UserCog, Wrench, X, Zap, ClipboardList, LifeBuoy, TriangleAlert,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { AuthService, USER_PROFILE_UPDATED_EVENT, type UserProfile } from '@/services/auth.service';
import {
  CHANGELOG,
  FAQ_ITEMS,
  GUIDE_ARTICLES,
  searchArticles,
  searchFaq,
  stepQuickLinks,
  visibleArticles,
  visibleChangelog,
  type ChangelogTag,
  type GuideArticle,
  type GuideIconKey,
} from '@/lib/guide-content';

const WHATS_NEW_ID = 'whats-new';
const FAQ_ID = 'faq';

const ICONS: Record<GuideIconKey, React.ElementType> = {
  sparkles: Sparkles, target: Target, layers: Layers, users: Users, rocket: Rocket, login: LogIn,
  dashboard: LayoutDashboard, link: Link2, inbox: Inbox, bot: Bot, order: ShoppingBag, package: Package,
  customer: Users, task: ClipboardList, zap: Zap, tag: Tag, bell: Bell, send: Send, chart: BarChart3,
  timer: Timer, shield: ShieldAlert, staff: UserCog, award: Award, ticket: LifeBuoy, trash: Trash2,
  phone: Phone, tool: Wrench,
};

const TAG_STYLE: Record<ChangelogTag, { label: string; className: string }> = {
  NEW: { label: 'MỚI', className: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' },
  IMPROVE: { label: 'CẢI TIẾN', className: 'border-sky-500/30 bg-sky-500/10 text-sky-600 dark:text-sky-400' },
  FIX: { label: 'SỬA LỖI', className: 'border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400' },
};

function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

interface NavEntry {
  id: string;
  label: string;
  group: string;
}

function ArticleView({
  article, prev, next, onNavigate,
}: {
  article: GuideArticle;
  prev: NavEntry | null;
  next: NavEntry | null;
  onNavigate: (id: string) => void;
}): React.JSX.Element {
  const Icon = ICONS[article.icon];
  const hasSide = !!(article.tips?.length || article.warnings?.length);

  return (
    <div className="space-y-4 w-full">
      <Card className="border-border bg-card p-4 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-start gap-3">
          <div className="h-11 w-11 shrink-0 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
            <Icon className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <h2 className="text-base sm:text-lg font-bold text-foreground leading-snug">{article.title}</h2>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">{article.summary}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {article.ownerOnly && <Badge variant="outline" className="text-[10px]">Chỉ Chủ doanh nghiệp</Badge>}
          {article.href && (
            <Link href={article.href}>
              <Button size="sm" className="h-8 gap-1.5 text-xs">
                <ExternalLink className="w-3.5 h-3.5" /> Mở trang này
              </Button>
            </Link>
          )}
        </div>
      </Card>

      <div className={`grid grid-cols-1 gap-4 items-start ${hasSide ? 'lg:grid-cols-3' : ''}`}>
      {article.steps && article.steps.length > 0 && (
        <Card className={`border-border bg-card p-4 sm:p-5 shadow-xs space-y-4 ${hasSide ? 'lg:col-span-2' : ''}`}>
          <h3 className="text-sm font-semibold text-foreground">Hướng dẫn từng bước</h3>
          <ol className="space-y-4">
            {article.steps.map((step, i) => (
              <li key={i} className="flex items-start gap-3">
                <span className="h-6 w-6 shrink-0 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center">
                  {i + 1}
                </span>
                <div className="min-w-0 space-y-2">
                  <p className="text-sm leading-relaxed text-foreground pt-0.5">{step}</p>
                  {stepQuickLinks(step, article.href).length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {stepQuickLinks(step, article.href).map((l) => (
                        <Link key={l.href} href={l.href}>
                          <Button type="button" size="sm" variant="outline" className="h-7 gap-1 px-2.5 text-[11px]">
                            <ExternalLink className="w-3 h-3" /> {l.label}
                          </Button>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </Card>
      )}

      {hasSide && (
      <div className="space-y-4">
      {article.tips && article.tips.length > 0 && (
        <div className="rounded-xl border border-sky-500/25 bg-sky-500/5 p-3.5 space-y-1.5">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-sky-700 dark:text-sky-400">
            <Lightbulb className="w-3.5 h-3.5" /> Mẹo
          </p>
          <ul className="space-y-1 list-disc pl-5 text-xs text-foreground/90 leading-relaxed">
            {article.tips.map((t, i) => <li key={i}>{t}</li>)}
          </ul>
        </div>
      )}

      {article.warnings && article.warnings.length > 0 && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3.5 space-y-1.5">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400">
            <TriangleAlert className="w-3.5 h-3.5" /> Lưu ý
          </p>
          <ul className="space-y-1 list-disc pl-5 text-xs text-foreground/90 leading-relaxed">
            {article.warnings.map((t, i) => <li key={i}>{t}</li>)}
          </ul>
        </div>
      )}
      </div>
      )}
      </div>

      <div className="flex items-center justify-between gap-3 pt-2">
        {prev ? (
          <Button variant="outline" size="sm" className="h-9 gap-1.5 text-xs max-w-[48%]" onClick={() => onNavigate(prev.id)}>
            <ChevronLeft className="w-4 h-4 shrink-0" /> <span className="truncate">{prev.label}</span>
          </Button>
        ) : <span />}
        {next ? (
          <Button variant="outline" size="sm" className="h-9 gap-1.5 text-xs max-w-[48%]" onClick={() => onNavigate(next.id)}>
            <span className="truncate">{next.label}</span> <ChevronRight className="w-4 h-4 shrink-0" />
          </Button>
        ) : <span />}
      </div>
    </div>
  );
}

function FaqView({ viewerQuery, onClear }: { viewerQuery: string; onClear: () => void }): React.JSX.Element {
  const [openId, setOpenId] = useState<string | null>(null);
  const items = useMemo(() => searchFaq(FAQ_ITEMS, viewerQuery), [viewerQuery]);

  return (
    <div className="space-y-3 w-full">
      <div className="space-y-1">
        <h2 className="text-base sm:text-lg font-bold text-foreground flex items-center gap-2">
          <HelpCircle className="w-5 h-5 text-primary" /> Câu hỏi thường gặp
        </h2>
        <p className="text-xs text-muted-foreground">Bấm vào câu hỏi để xem trả lời.</p>
      </div>
      {items.length === 0 ? (
        <Card className="border-border p-8 text-center space-y-2">
          <p className="text-sm font-semibold text-foreground">Không có câu hỏi nào khớp</p>
          <Button size="sm" variant="outline" onClick={onClear}>Xóa tìm kiếm</Button>
        </Card>
      ) : (
        items.map((f) => {
          const open = openId === f.id;
          return (
            <Card key={f.id} className="border-border bg-card shadow-xs overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenId(open ? null : f.id)}
                aria-expanded={open}
                className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left hover:bg-muted/40 transition-colors"
              >
                <span className="text-xs sm:text-sm font-semibold text-foreground">{f.q}</span>
                <ChevronDown className={`w-4 h-4 shrink-0 text-muted-foreground transition-transform ${open ? 'rotate-180' : ''}`} />
              </button>
              {open && <p className="px-4 pb-4 text-xs sm:text-[13px] text-muted-foreground leading-relaxed">{f.a}</p>}
            </Card>
          );
        })
      )}
    </div>
  );
}

export default function UserGuidePage(): React.JSX.Element {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [activeId, setActiveId] = useState<string>(WHATS_NEW_ID);
  const [query, setQuery] = useState<string>('');

  useEffect(() => {
    const sync = (): void => setUser(AuthService.getUser());
    sync();
    window.addEventListener(USER_PROFILE_UPDATED_EVENT, sync);
    return () => window.removeEventListener(USER_PROFILE_UPDATED_EVENT, sync);
  }, []);

  const viewer = useMemo(
    () => ({ role: user?.role, permissions: user?.effectivePermissions ?? user?.permissions ?? null }),
    [user],
  );
  const articles = useMemo(() => visibleArticles(viewer), [viewer]);
  const changelog = useMemo(() => visibleChangelog(viewer), [viewer]);
  const intro = useMemo(() => articles.filter((a) => a.group === 'intro'), [articles]);
  const usage = useMemo(() => articles.filter((a) => a.group === 'usage'), [articles]);

  const navEntries = useMemo<NavEntry[]>(
    () => [
      { id: WHATS_NEW_ID, label: 'Có gì mới', group: 'GIỚI THIỆU' },
      ...intro.map((a) => ({ id: a.id, label: a.title, group: 'GIỚI THIỆU' })),
      ...usage.map((a) => ({ id: a.id, label: a.title, group: 'HƯỚNG DẪN SỬ DỤNG' })),
      { id: FAQ_ID, label: 'Câu hỏi thường gặp', group: 'HƯỚNG DẪN SỬ DỤNG' },
    ],
    [intro, usage],
  );

  const searching = query.trim().length > 0;
  const articleHits = useMemo(() => (searching ? searchArticles(articles, query) : []), [searching, articles, query]);
  const faqHits = useMemo(() => (searching ? searchFaq(FAQ_ITEMS, query) : []), [searching, query]);

  const activeIndex = navEntries.findIndex((e) => e.id === activeId);
  const activeArticle = articles.find((a) => a.id === activeId) ?? null;
  const prev = activeIndex > 0 ? navEntries[activeIndex - 1] : null;
  const next = activeIndex >= 0 && activeIndex < navEntries.length - 1 ? navEntries[activeIndex + 1] : null;

  // Nếu bài đang xem không còn hiển thị (đổi quyền), quay về "Có gì mới"
  useEffect(() => {
    if (activeIndex === -1) setActiveId(WHATS_NEW_ID);
  }, [activeIndex]);

  const go = (id: string): void => {
    setActiveId(id);
    setQuery('');
    document.getElementById('guide-main')?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderNavItem = (e: NavEntry, mobile: boolean): React.JSX.Element => {
    const isActive = !searching && activeId === e.id;
    return (
      <button
        key={e.id}
        type="button"
        onClick={() => go(e.id)}
        className={
          mobile
            ? `px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition ${
                isActive ? 'bg-primary text-primary-foreground font-semibold shadow-xs' : 'bg-muted/60 text-muted-foreground hover:text-foreground'
              }`
            : `w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium transition flex items-center justify-between gap-2 ${
                isActive ? 'bg-primary/10 text-primary font-semibold' : 'text-muted-foreground hover:bg-muted hover:text-foreground'
              }`
        }
      >
        <span className={mobile ? '' : 'truncate'}>{e.label}</span>
        {!mobile && isActive && <ChevronRight className="w-3.5 h-3.5 shrink-0 text-primary" />}
      </button>
    );
  };

  const groups = ['GIỚI THIỆU', 'HƯỚNG DẪN SỬ DỤNG'];

  return (
    <>
      <Topbar title="Hướng dẫn sử dụng" />
      <div className="flex-1 overflow-hidden flex flex-col md:flex-row bg-background text-foreground transition-colors duration-200">
        {/* Mobile pills */}
        <div className="md:hidden border-b border-border bg-card px-3.5 py-2.5 overflow-x-auto flex items-center gap-1.5 shrink-0">
          {navEntries.map((e) => renderNavItem(e, true))}
        </div>

        {/* Sidebar mục lục (desktop) */}
        <aside className="hidden md:flex w-72 border-r border-border bg-card overflow-y-auto p-4 shrink-0 flex-col gap-4">
          <div className="flex items-center gap-2 font-semibold text-xs text-foreground border-b border-border pb-3">
            <BookOpen className="w-4 h-4 text-primary" />
            <span>Mục lục</span>
          </div>

          <div className="space-y-4">
            {groups.map((g) => (
              <div key={g} className="space-y-1.5">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block px-2">{g}</span>
                <div className="space-y-0.5">
                  {navEntries.filter((e) => e.group === g).map((e) => renderNavItem(e, false))}
                </div>
              </div>
            ))}
          </div>
        </aside>

        {/* Nội dung */}
        <main id="guide-main" className="flex-1 overflow-y-auto p-3.5 sm:p-5 md:p-6 space-y-4 sm:space-y-5">
          <div className="relative w-full">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="guide-search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm hướng dẫn: ví dụ “kết nối zalo”, “hoa hồng”, “tạo đơn”..."
              className="h-10 pl-9 pr-9 text-sm"
              aria-label="Tìm kiếm hướng dẫn"
            />
            {searching && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                aria-label="Xóa tìm kiếm"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {searching ? (
            <div className="space-y-4 w-full">
              <p className="text-xs text-muted-foreground">
                {articleHits.length + faqHits.length} kết quả cho “{query.trim()}”
              </p>
              {articleHits.length + faqHits.length === 0 && (
                <Card className="border-border p-10 text-center space-y-2">
                  <Search className="w-8 h-8 mx-auto text-muted-foreground/60" />
                  <p className="text-sm font-semibold text-foreground">Không tìm thấy nội dung phù hợp</p>
                  <p className="text-xs text-muted-foreground">Thử từ khóa khác, hoặc tạo ticket để được hỗ trợ trực tiếp.</p>
                  <Link href="/dashboard/tickets"><Button size="sm" variant="outline" className="mt-1">Tạo ticket hỗ trợ</Button></Link>
                </Card>
              )}
              {articleHits.map((a) => {
                const Icon = ICONS[a.icon];
                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => go(a.id)}
                    className="w-full flex items-start gap-3 rounded-xl border border-border bg-card p-3.5 text-left hover:border-primary/40 transition-colors"
                  >
                    <div className="h-9 w-9 shrink-0 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground">{a.title}</p>
                      <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">{a.summary}</p>
                    </div>
                  </button>
                );
              })}
              {faqHits.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-foreground">Câu hỏi thường gặp</p>
                  {faqHits.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => go(FAQ_ID)}
                      className="w-full rounded-xl border border-border bg-card p-3.5 text-left hover:border-primary/40 transition-colors"
                    >
                      <p className="text-sm font-semibold text-foreground">{f.q}</p>
                      <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2 mt-1">{f.a}</p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : activeId === WHATS_NEW_ID ? (
            <div className="space-y-5 w-full">
              <Card className="relative overflow-hidden border-border bg-gradient-to-br from-slate-900 to-slate-800 text-white p-5 sm:p-6 md:p-8 shadow-md space-y-3">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-semibold">
                  Phần mềm CRM bán hàng đa kênh · có Trợ lý AI
                </div>
                <h2 className="text-xl sm:text-2xl md:text-3xl font-bold tracking-tight leading-tight max-w-[800px]">
                  Bán hàng &amp; chăm sóc khách trên mọi kênh — gọn trong một màn hình
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-[760px]">
                  Gộp Zalo, Facebook, Instagram, Telegram về một hộp thư chung cho cả đội. <strong>AI tư vấn khách bằng tiếng Việt</strong> theo
                  giọng văn và kiến thức sản phẩm của bạn, <strong>chốt đơn ngay trong khung chat</strong>.
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <Button size="sm" variant="secondary" className="h-8 text-xs gap-1.5" onClick={() => go('quick-start')}>
                    <Rocket className="w-3.5 h-3.5" /> Bắt đầu trong 5 phút
                  </Button>
                  <Button size="sm" variant="secondary" className="h-8 text-xs gap-1.5" onClick={() => go('inbox-guide')}>
                    <Inbox className="w-3.5 h-3.5" /> Hướng dẫn Hộp thư
                  </Button>
                </div>
              </Card>

              <div className="space-y-1">
                <h3 className="text-base font-semibold text-foreground flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-500" /> Có gì mới
                </h3>
                <p className="text-xs text-muted-foreground">Cập nhật gần đây của ViChat, mới nhất ở trên cùng.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4">
                {changelog.map((c) => (
                  <Card key={c.id} className="border-border bg-card p-4 shadow-xs flex flex-col justify-between gap-3 hover:border-primary/40 transition-all">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant="outline" className={`text-[10px] font-semibold ${TAG_STYLE[c.tag].className}`}>
                          {TAG_STYLE[c.tag].label}
                        </Badge>
                        <span className="text-[11px] text-muted-foreground">{formatDate(c.date)}</span>
                      </div>
                      <h4 className="text-sm font-semibold text-foreground">{c.title}</h4>
                      <p className="text-xs text-muted-foreground leading-relaxed">{c.description}</p>
                    </div>
                    {c.href && (
                      <Link href={c.href} className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline">
                        Xem tính năng <ExternalLink className="w-3 h-3" />
                      </Link>
                    )}
                  </Card>
                ))}
              </div>
            </div>
          ) : activeId === FAQ_ID ? (
            <FaqView viewerQuery="" onClear={() => setQuery('')} />
          ) : activeArticle ? (
            <ArticleView
              article={activeArticle}
              prev={prev}
              next={next}
              onNavigate={go}
            />
          ) : null}
        </main>
      </div>
    </>
  );
}
