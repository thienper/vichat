'use client';

import React, { useState, useEffect } from 'react';
import Topbar from '@/components/layout/Topbar';
import toast from 'react-hot-toast';
import { Trash2, RotateCcw, Loader2, AlertTriangle, User, MessageSquare, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { FrontendInboxService, ConversationItem } from '@/services/inbox.service';

export default function TrashPage() {
  const [trashItems, setTrashItems] = useState<ConversationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirmHardDeleteConvId, setConfirmHardDeleteConvId] = useState<string | null>(null);

  const loadTrash = async () => {
    setLoading(true);
    try {
      const items = await FrontendInboxService.getTrashItems();
      setTrashItems(items);
    } catch (err: any) {
      toast.error(err?.message || 'Không thể tải danh sách thùng rác');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTrash();
  }, []);

  const handleRestore = async (convId: string) => {
    try {
      await FrontendInboxService.restoreConversation(convId);
      toast.success('Đã khôi phục cuộc hội thoại và thông tin khách hàng');
      loadTrash();
    } catch (err: any) {
      toast.error(err?.message || 'Không thể khôi phục');
    }
  };

  const handleHardDelete = async (convId: string) => {
    try {
      await FrontendInboxService.hardDeleteConversation(convId);
      toast.success('Đã xóa vĩnh viễn dữ liệu khỏi cơ sở dữ liệu');
      setConfirmHardDeleteConvId(null);
      loadTrash();
    } catch (err: any) {
      toast.error(err?.message || 'Không thể xóa vĩnh viễn');
    }
  };

  return (
    <>
      <Topbar title="Thùng rác & Khôi phục dữ liệu" />
      <div className="flex-1 overflow-y-auto p-5 space-y-4 select-none bg-slate-50/50">
        {/* Banner Notice */}
        <div className="bg-amber-50/80 border border-amber-200/90 rounded-2xl p-4 flex items-center justify-between shadow-2xs">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center font-bold shadow-xs shrink-0">
              <Trash2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-800 text-sm">Quản lý các mục đã Xóa mềm</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Các cuộc hội thoại & khách hàng ở đây đã bị ẩn khỏi Hộp thư và CRM. Bạn có thể <b>Khôi phục</b> về vị trí cũ hoặc <b>Xóa vĩnh viễn</b> khỏi cơ sở dữ liệu.
              </p>
            </div>
          </div>
          <Link
            href="/dashboard/inbox"
            className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 text-xs font-bold transition flex items-center gap-1.5 shrink-0 shadow-2xs"
          >
            <ArrowLeft className="w-4 h-4" /> Quay lại Hộp thư
          </Link>
        </div>

        {/* Trash Data Table */}
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[850px]">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-5">KHÁCH HÀNG / HỘI THOẠI</th>
                  <th className="py-3 px-4">NỀN TẢNG</th>
                  <th className="py-3 px-4 min-w-[250px]">NỘI DUNG GẦN NHẤT</th>
                  <th className="py-3 px-4">NGÀY TẠO</th>
                  <th className="py-3 px-5 text-right pr-6">THAO TÁC</th>
                </tr>
              </thead>
              <tbody className="bg-white text-xs">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-slate-400 font-medium">
                      <div className="flex items-center justify-center gap-2">
                        <Loader2 className="w-5 h-5 animate-spin text-primary-500" />
                        <span>Đang tải dữ liệu thùng rác...</span>
                      </div>
                    </td>
                  </tr>
                ) : trashItems.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-slate-400 font-medium">
                      <div className="space-y-2">
                        <Trash2 className="w-10 h-10 mx-auto text-slate-300 stroke-[1.5]" />
                        <p className="text-sm font-semibold text-slate-600">Thùng rác trống</p>
                        <p className="text-xs text-slate-400">Không có cuộc hội thoại nào bị xóa mềm.</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  trashItems.map((item) => (
                    <tr key={item.id} className="border-b border-slate-100/80 hover:bg-slate-50/80">
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center font-bold text-xs shrink-0 border border-slate-200">
                            {(item.customer?.name || item.title || 'K').charAt(0).toUpperCase()}
                          </div>
                          <div className="flex flex-col min-w-0">
                            <span className="font-bold text-slate-800 truncate">
                              {item.customer?.name || item.title || 'Khách hàng'}
                            </span>
                            <span className="text-[11px] text-slate-400 font-mono">
                              {item.customer?.phone || 'Chưa có SĐT'}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-[10px] font-extrabold uppercase tracking-wide">
                          {item.platform}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <p className="text-slate-600 truncate max-w-xs">{item.lastMessageText || 'Chưa có tin nhắn'}</p>
                      </td>

                      <td className="py-3.5 px-4 text-slate-500 font-medium">
                        {new Date(item.createdAt).toLocaleDateString('vi-VN')}
                      </td>

                      <td className="py-3.5 px-5 text-right pr-6">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleRestore(item.id)}
                            className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white border border-emerald-200 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" /> Khôi phục
                          </button>
                          <button
                            onClick={() => setConfirmHardDeleteConvId(item.id)}
                            className="px-3 py-1.5 rounded-xl bg-red-50 text-red-600 hover:bg-red-600 hover:text-white border border-red-200 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Xóa vĩnh viễn
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between px-5 py-3 border-t border-slate-100 bg-slate-50/50 text-xs text-slate-500 font-medium">
            <span>Hiển thị: <b>{trashItems.length}</b> mục trong thùng rác</span>
          </div>
        </div>
      </div>

      {/* Hard Delete Confirm Modal */}
      {confirmHardDeleteConvId && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 space-y-4 border border-slate-100 text-center">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto shadow-inner">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h4 className="font-bold text-slate-800 text-lg">Xác nhận Xóa Vĩnh Viễn?</h4>
            <p className="text-xs text-slate-500 leading-relaxed font-medium">
              Hành động này sẽ <strong>XÓA SẠCH VĨNH VIỄN</strong> toàn bộ dữ liệu cuộc hội thoại, lịch sử tin nhắn và khách hàng liên quan khỏi cơ sở dữ liệu.
              <br />
              <span className="text-red-600 font-bold">Thao tác này KHÔNG THỂ KHÔI PHỤC!</span>
            </p>
            <div className="flex gap-2 pt-2">
              <button
                onClick={() => setConfirmHardDeleteConvId(null)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 font-bold text-xs cursor-pointer transition"
              >
                Hủy bỏ
              </button>
              <button
                onClick={() => handleHardDelete(confirmHardDeleteConvId)}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs cursor-pointer transition shadow-xs"
              >
                Xóa vĩnh viễn ngay
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
