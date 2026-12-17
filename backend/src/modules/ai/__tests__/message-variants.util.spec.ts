import {
  VariantPicker,
  filterVariants,
  parseVariantsJson,
  sanitizeVariantList,
  validateVariant,
} from '../message-variants/message-variants.util';

describe('message-variants.util', () => {
  const base =
    'Chào {ten}, shop tặng bạn mã SALE50 giảm 50% đơn từ 200.000đ. Xem thêm tại https://shop.vn/sale nhé!';

  describe('validateVariant', () => {
    it('chấp nhận biến thể giữ nguyên biến, mã, số và link', () => {
      const v =
        'Dạ {ten} ơi, shop gửi mã SALE50 ưu đãi 50% cho đơn từ 200.000đ, bạn ghé https://shop.vn/sale xem thêm nha!';
      expect(validateVariant(base, v)).toBeNull();
    });

    it('loại biến thể thiếu {ten}', () => {
      const v = 'Shop tặng bạn mã SALE50 giảm 50% đơn từ 200.000đ tại https://shop.vn/sale ạ!';
      expect(validateVariant(base, v)).toMatch(/\{ten\}/);
    });

    it('loại biến thể mất link', () => {
      const v = 'Chào {ten}, mã SALE50 giảm 50% cho đơn từ 200.000đ, ghé website của shop nhé bạn ơi!';
      expect(validateVariant(base, v)).toMatch(/link/i);
    });

    it('loại biến thể mất mã voucher', () => {
      const v = 'Chào {ten}, shop giảm 50% cho đơn từ 200.000đ, xem tại https://shop.vn/sale nhé bạn ơi!';
      expect(validateVariant(base, v)).toMatch(/SALE50/);
    });

    it('loại biến thể đổi con số', () => {
      const v = 'Chào {ten}, mã SALE50 giảm 30% cho đơn từ 200.000đ, xem tại https://shop.vn/sale nhé bạn ơi!';
      expect(validateVariant(base, v)).toMatch(/50/);
    });

    it('loại biến thể có biến lạ', () => {
      const v = 'Chào {ten} {ho}, mã SALE50 giảm 50% đơn từ 200.000đ, xem https://shop.vn/sale nhé bạn ơi!';
      expect(validateVariant(base, v)).toMatch(/\{ho\}/);
    });

    it('loại biến thể quá ngắn / rỗng / trùng bản gốc', () => {
      expect(validateVariant(base, '   ')).toBeTruthy();
      expect(validateVariant(base, 'Chào {ten}')).toBeTruthy();
      // chỉ khác hoa/thường + dấu câu → coi là trùng bản gốc
      expect(validateVariant(base, base.replace('nhé!', 'NHÉ'))).toBe('Trùng bản gốc');
    });
  });

  describe('filterVariants', () => {
    it('loại trùng nhau (không phân biệt hoa/thường, dấu câu) và trùng bản gốc', () => {
      const a = 'Dạ {ten} ơi, shop gửi mã SALE50 ưu đãi 50% cho đơn từ 200.000đ, ghé https://shop.vn/sale nha!';
      const aDupe = a.replace('nha!', 'NHA'); // chỉ khác hoa/thường + dấu câu
      const { accepted, rejected } = filterVariants(base, [a, aDupe, base]);
      expect(accepted).toEqual([a]);
      expect(rejected.map((r) => r.reason)).toEqual(['Trùng với biến thể khác', 'Trùng bản gốc']);
    });

    it('không nhận biến thể trùng với danh sách đã có', () => {
      const a = 'Dạ {ten} ơi, shop gửi mã SALE50 ưu đãi 50% cho đơn từ 200.000đ, ghé https://shop.vn/sale nha!';
      const { accepted } = filterVariants(base, [a], [a]);
      expect(accepted).toEqual([]);
    });
  });

  describe('parseVariantsJson', () => {
    it('parse mảng JSON thuần', () => {
      expect(parseVariantsJson('["a","b"]')).toEqual(['a', 'b']);
    });
    it('parse mảng bọc ```json và có lời dẫn', () => {
      expect(parseVariantsJson('Đây là kết quả:\n```json\n["x", "y"]\n```')).toEqual(['x', 'y']);
    });
    it('parse mảng object có trường text', () => {
      expect(parseVariantsJson('[{"text":"a"},{"content":"b"}]')).toEqual(['a', 'b']);
    });
    it('trả [] khi không parse được', () => {
      expect(parseVariantsJson('xin lỗi, tôi không thể')).toEqual([]);
      expect(parseVariantsJson('')).toEqual([]);
    });
  });

  describe('sanitizeVariantList', () => {
    it('bỏ phần tử không phải chuỗi/rỗng, cắt khoảng trắng, giới hạn 30', () => {
      expect(sanitizeVariantList(['  a  ', '', 5, null, 'b'])).toEqual(['a', 'b']);
      expect(sanitizeVariantList(undefined)).toEqual([]);
      expect(sanitizeVariantList(Array.from({ length: 50 }, (_, i) => `v${i}`))).toHaveLength(30);
    });
  });

  describe('VariantPicker', () => {
    it('không có biến thể → trả nội dung gốc', () => {
      const p = new VariantPicker();
      expect(p.next('k', 'gốc', undefined)).toBe('gốc');
      expect(p.next('k', 'gốc', [])).toBe('gốc');
    });

    it('chia đều: mỗi vòng dùng mỗi biến thể đúng 1 lần', () => {
      const p = new VariantPicker();
      const pool = ['a', 'b', 'c', 'd'];
      const picked = Array.from({ length: 12 }, () => p.next('k', 'gốc', pool));
      for (let round = 0; round < 3; round++) {
        expect(picked.slice(round * 4, round * 4 + 4).sort()).toEqual(['a', 'b', 'c', 'd']);
      }
    });

    it('không bao giờ gửi 2 biến thể giống nhau liên tiếp (kể cả giữa các vòng)', () => {
      for (let trial = 0; trial < 50; trial++) {
        const p = new VariantPicker();
        const pool = ['a', 'b', 'c'];
        const picked = Array.from({ length: 30 }, () => p.next('k', 'gốc', pool));
        for (let i = 1; i < picked.length; i++) expect(picked[i]).not.toBe(picked[i - 1]);
      }
    });

    it('mỗi key có túi riêng', () => {
      const p = new VariantPicker(() => 0);
      expect(p.next('k1', 'g', ['a', 'b'])).toBeDefined();
      expect(['a', 'b']).toContain(p.next('k2', 'g', ['a', 'b']));
    });
  });
});
