'use client';

import React, { useState, useEffect } from 'react';
import Topbar from '@/components/layout/Topbar';
import { AntiBanService, AntiBanConfig } from '@/services/anti-ban.service';
import {
  ShieldCheck, ShieldAlert, Clock, Check, AlertTriangle, Info, Save, RotateCcw,
} from 'lucide-react';

export default function AntiBanSettingsPage() {
  const [loading, setLoading] = useState(true);
  const [config, setConfig] = useState<AntiBanConfig>({
    enabled: true,
    workHoursEnabled: true,
    workHoursFrom: '07:00 AM',
    workHoursTo: '11:30 PM',
    dailyCapOut: 500,
    minIntervalSec: 3,
    warmUpDays: 40,
    warmUpCapDays1to7: 58,
    warmUpCapDays8to40: 500,
    burstMaxMessages: 40,
    burstSec: 240,
    duplicateMaxCustomers: 5,
    duplicateSec: 3600,
    phoneLookupMaxPer10Min: 5,
    bannerBurstRed: 8,
    bannerCapPercentRed: 80,
    bannerCapPercentYellow: 50,
  });

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const data = await AntiBanService.getConfig();
        setConfig(data);
      } catch (err) {
        console.error('Failed to load anti-ban config', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await AntiBanService.saveConfig(config);
      alert('Đã lưu cấu hình chống khóa tài khoản (anti-ban)!');
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <>
      <Topbar title="Cấu hình anti-ban" />
      <div className="flex-1 overflow-y-auto p-6 space-y-5 select-none bg-slate-50/50">
        <p className="text-xs text-slate-500 font-medium leading-relaxed">
          Các tham số bảo vệ tài khoản Zalo cá nhân khỏi bị flag spam. Đổi tại đây áp dụng ngay, không cần restart. Cẩn thận: nới lỏng = tăng nguy cơ ban tài khoản.
        </p>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Master Switch Banner (Amber Light Box - Images 1 & 2) */}
          <div className="p-5 rounded-2xl bg-amber-50/80 border border-amber-200 shadow-2xs space-y-3">
            <h4 className="font-extrabold text-sm text-amber-900 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" /> Chống khóa tài khoản (anti-ban)
            </h4>
            <p className="text-xs text-amber-900/90 leading-relaxed font-medium">
              <strong>MẶC ĐỊNH TẮT</strong> — gửi tin tự do, mượt, không bị chặn. Tick ô này để <strong>BẬT</strong> các luật chống ban (giờ làm việc, cap tin/ngày, khoảng cách tối thiểu, burst, trùng nội dung, tra SĐT) theo cấu hình bên dưới — an toàn hơn cho tài khoản Zalo, nhưng tốc độ gửi sẽ bị siết. Khi TẮT, các ô cấu hình bên dưới không có tác dụng.
            </p>

            <label className="flex items-center gap-2.5 cursor-pointer text-xs font-extrabold text-amber-950 pt-1">
              <input
                type="checkbox"
                checked={config.enabled}
                onChange={(e) => setConfig({ ...config, enabled: e.target.checked })}
                className="w-4 h-4 rounded border-amber-400 text-primary-600 focus:ring-primary-500"
              />
              <span>Bật chống khóa tài khoản (giới hạn anti-ban)</span>
            </label>
          </div>

          {/* Section 1: Giờ làm việc */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
            <h5 className="font-bold text-xs text-slate-800">Giờ làm việc</h5>
            <p className="text-[11px] text-slate-500 font-medium">
              Chỉ cho gửi tin trong khung giờ này. Gửi tin lúc 2-5h sáng = pattern bot rõ rệt ➔ Zalo flag. Bỏ tick = tắt guard (cho gửi 24/7) — KHÔNG khuyến nghị.
            </p>

            <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700">
              <input
                type="checkbox"
                checked={config.workHoursEnabled}
                onChange={(e) => setConfig({ ...config, workHoursEnabled: e.target.checked })}
                className="w-4 h-4 rounded border-slate-300 text-primary-500"
              />
              <span>Bật giới hạn giờ làm việc</span>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Từ</label>
                <div className="relative">
                  <input
                    type="text"
                    value={config.workHoursFrom}
                    onChange={(e) => setConfig({ ...config, workHoursFrom: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none pr-9"
                  />
                  <Clock className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Đến</label>
                <div className="relative">
                  <input
                    type="text"
                    value={config.workHoursTo}
                    onChange={(e) => setConfig({ ...config, workHoursTo: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none pr-9"
                  />
                  <Clock className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                </div>
                <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                  Có thể wrap qua đêm (vd 22:00 ➔ 06:00). Hiện tại: 07:00 — 23:30.
                </span>
              </div>
            </div>
          </div>

          {/* Section 2: Giới hạn tốc độ */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
            <h5 className="font-bold text-xs text-slate-800">Giới hạn tốc độ</h5>
            <p className="text-[11px] text-slate-500 font-medium">
              Cap số tin OUT/ngày + khoảng cách tối thiểu giữa các tin (chống fixed-timing pattern).
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Cap tin OUT / ngày</label>
                <input
                  type="number"
                  value={config.dailyCapOut}
                  onChange={(e) => setConfig({ ...config, dailyCapOut: Number(e.target.value) })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none"
                />
                <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                  Default 100. Account cá nhân Zalo gửi &gt; 150 tin/ngày = nguy hiểm. Trần 800 — chỉ nâng cao khi đã warm-up đủ.
                </span>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Khoảng cách tối thiểu (giây)</label>
                <input
                  type="number"
                  value={config.minIntervalSec}
                  onChange={(e) => setConfig({ ...config, minIntervalSec: Number(e.target.value) })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none"
                />
                <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                  Default 3s + jitter ngẫu nhiên 0-2s. Đặt &lt; 2 = bot pattern.
                </span>
              </div>
            </div>
          </div>

          {/* Section 3: Warm-up account mới */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
            <h5 className="font-bold text-xs text-slate-800">Warm-up account mới</h5>
            <p className="text-[11px] text-slate-500 font-medium">
              Account vừa link không nên gửi cap full ngay — Zalo theo dõi tài khoản mới rất gắt. Ngày 1-7 dùng cap ngày đầu, ngày 8 đến hết warm-up dùng cap giới đoạn giữa, sau đó mới full cap.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Số ngày warm-up</label>
                <input
                  type="number"
                  value={config.warmUpDays}
                  onChange={(e) => setConfig({ ...config, warmUpDays: Number(e.target.value) })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none"
                />
                <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                  Default 30 ngày. Đặt 0 = tắt warm-up.
                </span>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Cap ngày 1-7 (mới)</label>
                <input
                  type="number"
                  value={config.warmUpCapDays1to7}
                  onChange={(e) => setConfig({ ...config, warmUpCapDays1to7: Number(e.target.value) })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none"
                />
                <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                  Default 30 tin/ngày.
                </span>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Cap ngày 8 ➔ 40</label>
                <input
                  type="number"
                  value={config.warmUpCapDays8to40}
                  onChange={(e) => setConfig({ ...config, warmUpCapDays8to40: Number(e.target.value) })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none"
                />
                <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                  Default 70 tin/ngày.
                </span>
              </div>
            </div>
          </div>

          {/* Section 4: Burst guard (chống gửi dồn) */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
            <h5 className="font-bold text-xs text-slate-800">Burst guard (chống gửi dồn)</h5>
            <p className="text-[11px] text-slate-500 font-medium">
              Không cho gửi quá N tin trong M giây. Burst (vd 15 tin/30s) = pattern bot thấy rõ nhất, Zalo flag rất nhanh.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Tin tối đa</label>
                <input
                  type="number"
                  value={config.burstMaxMessages}
                  onChange={(e) => setConfig({ ...config, burstMaxMessages: Number(e.target.value) })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none"
                />
                <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                  Default 10. Đặt cao hơn = nguy cơ flag spam tăng.
                </span>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Trong (giây)</label>
                <input
                  type="number"
                  value={config.burstSec}
                  onChange={(e) => setConfig({ ...config, burstSec: Number(e.target.value) })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none"
                />
                <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                  Default 60s. Vd 10 tin / 60s = 6s/tin trung bình.
                </span>
              </div>
            </div>
          </div>

          {/* Section 5: Duplicate-content guard */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
            <h5 className="font-bold text-xs text-slate-800">Duplicate-content guard (chống broadcast spam)</h5>
            <p className="text-[11px] text-slate-500 font-medium">
              Cùng 1 nội dung text gửi cho &gt; N khách trong M giây — pattern broadcast/spam ➔ khoá tạm. Áp dụng khi gõ tay/quick reply tin trùng nhau cho nhiều KH.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Số KH tối đa</label>
                <input
                  type="number"
                  value={config.duplicateMaxCustomers}
                  onChange={(e) => setConfig({ ...config, duplicateMaxCustomers: Number(e.target.value) })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none"
                />
                <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                  Default 5 KH. Vượt ➔ khoá, NV phải biến tấu nội dung.
                </span>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Trong (giây)</label>
                <input
                  type="number"
                  value={config.duplicateSec}
                  onChange={(e) => setConfig({ ...config, duplicateSec: Number(e.target.value) })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none"
                />
                <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                  Default 3600 (1 giờ). Đặt 86400 = 24h.
                </span>
              </div>
            </div>
          </div>

          {/* Section 6: Tra cứu SĐT */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
            <h5 className="font-bold text-xs text-slate-800">Tra cứu SĐT (nhắn theo số điện thoại)</h5>
            <p className="text-[11px] text-slate-500 font-medium">
              Khi bạn gõ SĐT vào ô tìm kiếm ở Hộp thư để bắt đầu chat, hệ thống tra Zalo theo số đó. Đây là thao tác <strong>nhạy cảm</strong> — tra quá nhiều/nhanh dễ bị Zalo hạn chế tài khoản. Đặt <strong>thấp = an toàn hơn</strong>. (Hệ thống còn tự giản 2-4 giây giữa mỗi lần tra.)
            </p>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 block">Số lần tra tối đa / 10 phút / tài khoản</label>
              <input
                type="number"
                value={config.phoneLookupMaxPer10Min}
                onChange={(e) => setConfig({ ...config, phoneLookupMaxPer10Min: Number(e.target.value) })}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none"
              />
              <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                Khuyến nghị an toàn: 3-5. Vượt ngưỡng ➔ tạm dừng tra, thử lại sau vài phút.
              </span>
            </div>
          </div>

          {/* Section 7: Banner cảnh báo trên Inbox */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs space-y-4">
            <h5 className="font-bold text-xs text-slate-800">
              Banner cảnh báo trên Inbox <span className="font-normal text-slate-500">(chỉ UI, không block)</span>
            </h5>
            <p className="text-[11px] text-slate-500 font-medium">
              Ngưỡng để banner vàng/đỏ xuất hiện trên đầu trang Inbox khi tốc độ gửi tới gần limit. Banner KHÔNG chặn gửi — chân thật sử dụng Burst guard + Cap ngày phía trên. Đây là cảnh báo sớm cho NV biết "đang đi quá nhanh, giảm tốc".
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Burst ➔ banner đỏ (tin/240 s)</label>
                <input
                  type="number"
                  value={config.bannerBurstRed}
                  onChange={(e) => setConfig({ ...config, bannerBurstRed: Number(e.target.value) })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none"
                />
                <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                  Default 8. Nhỏ thấp hơn "Burst guard.Tin tối đa" (40) để cảnh báo TRƯỚC khi bị chặn. Đặt ngưỡng này ➔ banner đỏ "Burst cao".
                </span>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">% cap ngày ➔ banner đỏ</label>
                <input
                  type="number"
                  value={config.bannerCapPercentRed}
                  onChange={(e) => setConfig({ ...config, bannerCapPercentRed: Number(e.target.value) })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none"
                />
                <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                  Default 80. Vd cap 100 tin ➔ đã gửi 80 tin = banner đỏ "Giảm tốc độ gửi".
                </span>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">% cap ngày ➔ banner vàng</label>
                <input
                  type="number"
                  value={config.bannerCapPercentYellow}
                  onChange={(e) => setConfig({ ...config, bannerCapPercentYellow: Number(e.target.value) })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium outline-none"
                />
                <span className="text-[11px] text-slate-400 block pt-0.5 font-medium">
                  Default 50. Phải nhỏ hơn ngưỡng đỏ. Vd 50% = banner vàng nhắc nhớ "đã dùng nửa cap".
                </span>
              </div>
            </div>
          </div>

          {/* Footer Action Buttons */}
          <div className="flex items-center gap-3 pt-3">
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-primary-500 text-white text-xs font-bold hover:bg-primary-600 transition cursor-pointer shadow-md shadow-blue-500/20 flex items-center gap-1.5"
            >
              <Save className="w-4 h-4" /> Lưu cấu hình
            </button>
            <button
              type="button"
              onClick={() => alert('Đã khôi phục cài đặt mặc định')}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 cursor-pointer"
            >
              Huỷ
            </button>
          </div>
        </form>
      </div>
    </>
  );
}
