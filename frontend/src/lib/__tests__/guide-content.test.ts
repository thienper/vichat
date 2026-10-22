import {
  CHANGELOG,
  FAQ_ITEMS,
  GUIDE_ARTICLES,
  QUICK_LINKS,
  isOwnerRole,
  normalizeText,
  searchArticles,
  searchFaq,
  stepQuickLinks,
  visibleArticles,
  visibleChangelog,
} from '../guide-content';

describe('dữ liệu hướng dẫn', () => {
  it('id bài viết là duy nhất và không trùng id đặc biệt', () => {
    const ids = GUIDE_ARTICLES.map((a) => a.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).not.toContain('whats-new');
    expect(ids).not.toContain('faq');
  });

  it('mọi bài đều có tiêu đề, tóm tắt, từ khóa; href trỏ vào /dashboard', () => {
    for (const a of GUIDE_ARTICLES) {
      expect(a.title.length).toBeGreaterThan(0);
      expect(a.summary.length).toBeGreaterThan(0);
      expect(a.keywords.length).toBeGreaterThan(0);
      if (a.href) expect(a.href.startsWith('/dashboard')).toBe(true);
    }
  });

  it('id FAQ và changelog là duy nhất', () => {
    expect(new Set(FAQ_ITEMS.map((f) => f.id)).size).toBe(FAQ_ITEMS.length);
    expect(new Set(CHANGELOG.map((c) => c.id)).size).toBe(CHANGELOG.length);
  });

  it('changelog sắp xếp mới nhất trước', () => {
    const dates = CHANGELOG.map((c) => c.date);
    expect([...dates].sort().reverse()).toEqual(dates);
  });
});

describe('phân quyền hiển thị', () => {
  const ids = (v: Parameters<typeof visibleArticles>[0]): string[] => visibleArticles(v).map((a) => a.id);

  it('chỉ chủ doanh nghiệp thấy bài Hiệu suất nhân viên', () => {
    expect(ids({ role: 'orgadmin' })).toContain('staff-performance-guide');
    expect(ids({ role: 'manager' })).not.toContain('staff-performance-guide');
    expect(ids({ role: 'staff' })).not.toContain('staff-performance-guide');
  });

  it('nhân viên mặc định không thấy bài cấu hình (AI, kênh, nhân sự)', () => {
    const staff = ids({ role: 'staff' });
    expect(staff).toContain('inbox-guide');
    expect(staff).not.toContain('ai-assistant');
    expect(staff).not.toContain('staff-guide');
    expect(staff).not.toContain('channels-guide');
  });

  it('quản lý thấy bài cấu hình nhưng không thấy bài của chủ', () => {
    const manager = ids({ role: 'manager' });
    expect(manager).toContain('ai-assistant');
    expect(manager).not.toContain('staff-performance-guide');
  });

  it('quyền chi tiết ghi đè mặc định', () => {
    expect(ids({ role: 'staff', permissions: ['ai'] })).toContain('ai-assistant');
    expect(ids({ role: 'staff', permissions: ['ai'] })).not.toContain('inbox-guide');
  });

  it('bài giới thiệu luôn hiển thị; changelog ẩn mục của chủ với người khác', () => {
    expect(ids({ role: 'staff' })).toEqual(expect.arrayContaining(['quick-start', 'what-it-solves']));
    expect(visibleChangelog({ role: 'staff' }).some((c) => c.ownerOnly)).toBe(false);
    expect(visibleChangelog({ role: 'orgadmin' }).some((c) => c.ownerOnly)).toBe(true);
  });

  it('isOwnerRole', () => {
    expect(isOwnerRole('ORGADMIN')).toBe(true);
    expect(isOwnerRole('manager')).toBe(false);
    expect(isOwnerRole(undefined)).toBe(false);
  });
});

describe('tìm kiếm', () => {
  it('normalizeText bỏ dấu và đ', () => {
    expect(normalizeText('  Đơn Hàng ')).toBe('don hang');
  });

  it('tìm không dấu, nhiều từ', () => {
    const hits = searchArticles(GUIDE_ARTICLES, 'hoa hong').map((a) => a.id);
    expect(hits).toContain('staff-performance-guide');
  });

  it('tìm theo từ khóa tên kênh', () => {
    expect(searchArticles(GUIDE_ARTICLES, 'telegram').map((a) => a.id)).toContain('channels-guide');
  });

  it('truy vấn rỗng trả về tất cả; không khớp trả về rỗng', () => {
    expect(searchArticles(GUIDE_ARTICLES, '')).toHaveLength(GUIDE_ARTICLES.length);
    expect(searchArticles(GUIDE_ARTICLES, 'zzzzxxxx')).toHaveLength(0);
  });

  it('tìm FAQ', () => {
    expect(searchFaq(FAQ_ITEMS, 'khoa zalo').map((f) => f.id)).toContain('faq-zalo-ban');
    expect(searchFaq(FAQ_ITEMS, 'zzzzxxxx')).toHaveLength(0);
  });
});

describe('nút thao tác nhanh', () => {
  it('gợi ý nút theo nội dung bước, không dấu', () => {
    const links = stepQuickLinks('Vào Hộp thư rồi chọn Đơn hàng');
    expect(links.map((l) => l.href)).toEqual(['/dashboard/inbox', '/dashboard/orders']);
  });

  it('bỏ trang hiện tại, giới hạn số nút và trả rỗng nếu không khớp', () => {
    expect(stepQuickLinks('Mở hộp thư', '/dashboard/inbox')).toHaveLength(0);
    expect(stepQuickLinks('hộp thư đơn hàng khách hàng sản phẩm', undefined, 2)).toHaveLength(2);
    expect(stepQuickLinks('Bấm nút lưu')).toEqual([]);
  });

  it('mọi nút trỏ tới trang trong dashboard', () => {
    expect(QUICK_LINKS.every((l) => l.href.startsWith('/dashboard/'))).toBe(true);
  });
});
