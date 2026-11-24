import {
  analyzeVietnameseQuery,
  buildVietnameseFtsQuery,
  extractPriceConstraints,
  extractSkuTokens,
  extractSpecTokens,
  extractStructuredSpecs,
  isChitchatMessage,
  normalizeVietnamese,
  pruneConflictingSpecProducts,
} from '../vector-store/vietnamese-query.util';

describe('VietnameseQueryAnalyzer (ARCH-D)', () => {
  describe('normalizeVietnamese', () => {
    it('should strip diacritics including đ/Đ and preserve SKU hyphens', () => {
      expect(normalizeVietnamese('Mẫu khóa cửa điện tử TP-PH-004 đổi trả 1-1')).toBe(
        'mau khoa cua dien tu tp-ph-004 doi tra 1-1',
      );
      expect(normalizeVietnamese('ĐẶC BIỆT ĐỔI MỚI')).toBe('dac biet doi moi');
    });
  });

  describe('extractSkuTokens & extractSpecTokens', () => {
    it('should extract hyphenated SKUs and compact model codes', () => {
      expect(extractSkuTokens('Cho hỏi mẫu TP-PH-004 và KB-MECH-01 còn không?')).toEqual(
        expect.arrayContaining(['tp-ph-004', 'kb-mech-01']),
      );
      expect(extractSkuTokens('Mẫu SP001 có sẵn không')).toContain('sp001');
    });

    it('should extract discrete technical specifications', () => {
      const specs = extractSpecTokens('Tìm sạc pin 6000mAh công suất 65W RAM 16GB chống nước IP68 bảo hành 1 đổi 1');
      expect(specs).toEqual(expect.arrayContaining(['6000mah', '65w', '16gb', 'ip68', '1 doi 1']));
    });

    it('should parse Vietnamese k-shorthand and thousand-separated mAh specs', () => {
      expect(extractSpecTokens('Loại nhỏ thoi, 10k mah')).toContain('10000mah');
      expect(extractSpecTokens('Pin dự phòng 10.000 mAh nhỏ gọn')).toContain('10000mah');
      expect(extractStructuredSpecs('Có loại 10k hay 20k mah không?')).toEqual(
        expect.arrayContaining([
          { unit: 'mah', value: 10000, canonical: '10000mah' },
          { unit: 'mah', value: 20000, canonical: '20000mah' },
        ]),
      );
      const analysis = analyzeVietnameseQuery('Loại nhỏ thoi, 10k mah');
      expect(analysis.category).toBe('spec_constraint');
      expect(analysis.specTokens).toContain('10000mah');
      expect(analysis.wSparse).toBe(0.6);
      expect(analysis.ftsTsQuery).toContain('10000mah');
      expect(analysis.ftsTsQuery).toContain('10000');
    });
  });

  describe('pruneConflictingSpecProducts', () => {
    const powerBanks = [
      { code: 'TP-PB-001', text: 'PowerBank P10 10000 | Dung lượng: 10000mAh, Công suất: 22.5W' },
      { code: 'TP-PB-002', text: 'PowerBank P20 20000 65W | Dung lượng: 20000mAh, Công suất: 65W' },
    ];

    it('should prune 20000mAh when customer requests 10k mah and 10000mAh exists', () => {
      const res = pruneConflictingSpecProducts(powerBanks, (p) => p.text, 'Loại nhỏ thoi, 10k mah');
      expect(res.map((p) => p.code)).toEqual(['TP-PB-001']);
    });

    it('should keep both when customer asks for 10k or 20k mah', () => {
      const res = pruneConflictingSpecProducts(powerBanks, (p) => p.text, 'Có loại 10k hay 20k mah không?');
      expect(res.map((p) => p.code)).toEqual(['TP-PB-001', 'TP-PB-002']);
    });

    it('should keep all candidates when 0 items match the requested spec', () => {
      const res = pruneConflictingSpecProducts(powerBanks, (p) => p.text, 'Có loại 30k mah không?');
      expect(res.map((p) => p.code)).toEqual(['TP-PB-001', 'TP-PB-002']);
    });

    it('should keep multi-port charger that supports requested 65W and prune 20W-only charger', () => {
      const chargers = [
        { code: 'CHG-65', text: 'Củ sạc GaN | Công suất: 65W, Cổng USB-A: 18W' },
        { code: 'CHG-20', text: 'Củ sạc Mini | Công suất: 20W' },
      ];
      const res = pruneConflictingSpecProducts(chargers, (p) => p.text, 'củ sạc nhanh 65w');
      expect(res.map((p) => p.code)).toEqual(['CHG-65']);
    });
  });

  describe('extractPriceConstraints', () => {
    it('should parse upper, lower, range, and approximate Vietnamese prices', () => {
      expect(extractPriceConstraints('Tìm tai nghe dưới 2 triệu')).toEqual({ maxPrice: 2_000_000 });
      expect(extractPriceConstraints('Mẫu trên 500k')).toEqual({ minPrice: 500_000 });
      expect(extractPriceConstraints('Khoảng từ 1tr đến 2.5tr')).toEqual({
        minPrice: 1_000_000,
        maxPrice: 2_500_000,
      });
      expect(extractPriceConstraints('Tầm 1 triệu có mẫu nào?')).toEqual({
        minPrice: 700_000,
        maxPrice: 1_300_000,
      });
    });
  });

  describe('buildVietnameseFtsQuery', () => {
    it('should expand Vietnamese CSKH abbreviations and preserve SKU conjunctions', () => {
      const fts = buildVietnameseFtsQuery('Chính sách bh cho mã TP-PH-004 ship cod');
      expect(fts).toContain('(bh | (bao & hanh))');
      expect(fts).toContain('(tp & ph & 004)');
      expect(fts).toContain('(ship | (giao & hang & van & chuyen))');
      expect(fts).toContain('(cod | (thanh & toan & khi & nhan & hang))');
    });

    it('should expand spoken Vietnamese product synonyms like "dây sạc" to cap/cable and "sạc" to charger', () => {
      const ftsCable = buildVietnameseFtsQuery('Có dây sạc kh shop');
      expect(ftsCable).toContain('cap');
      expect(ftsCable).toContain('cable');
      expect(ftsCable).toContain('sac');
      expect(ftsCable).not.toContain('kh');

      const ftsCharger = buildVietnameseFtsQuery('Có sạc kh');
      expect(ftsCharger).toContain('charger');
      expect(ftsCharger).toContain('sac');
      expect(ftsCharger).not.toContain('kh');
    });
  });

  describe('analyzeVietnameseQuery (Query-Adaptive RRF Weights)', () => {
    it('should detect chitchat messages to save RAG/Rerank cost (including "Xin chào ạ")', () => {
      expect(isChitchatMessage('ok em')).toBe(true);
      expect(isChitchatMessage('Cảm ơn shop nha')).toBe(true);
      expect(isChitchatMessage('Xin chào ạ')).toBe(true);
      expect(isChitchatMessage('Chào shop ạ')).toBe(true);
      expect(isChitchatMessage('Có áo sơ mi không shop?')).toBe(false);
      expect(isChitchatMessage('Mẫu TP-PH-004 giá bao nhiêu?')).toBe(false);
    });

    it('should prioritize Sparse weight (0.65) for exact SKU queries', () => {
      const res = analyzeVietnameseQuery('Kiểm tra mã TP-PH-004');
      expect(res.category).toBe('exact_sku');
      expect(res.wSparse).toBeGreaterThan(res.wDense);
      expect(res.wDense + res.wSparse).toBeCloseTo(1.0);
    });

    it('should prioritize Dense weight (0.60) for semantic paraphrase queries', () => {
      const res = analyzeVietnameseQuery('Tôi nên làm gì nếu thiết bị nóng nhanh khi dùng lâu?');
      expect(res.category).toBe('semantic');
      expect(res.wDense).toBeGreaterThan(res.wSparse);
    });

    it('should classify combined product + policy queries as multi_source with balanced weights', () => {
      const res = analyzeVietnameseQuery('Mẫu TP-PH-004 giá bao nhiêu và bảo hành rơi vỡ thế nào?');
      expect(res.category).toBe('multi_source');
      expect(res.wDense).toBe(0.5);
      expect(res.wSparse).toBe(0.5);
      expect(res.wantsProduct).toBe(true);
      expect(res.wantsPolicy).toBe(true);
    });
  });
});
