'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { AdminApiService } from '@/services/admin-api.service';

export const DEFAULT_PAGE_SIZE = 20;
const SEARCH_DEBOUNCE_MS = 400;

/** Shape chung của mọi endpoint danh sách admin. */
interface PagedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface UsePaginatedListOptions {
  /** Kích thước trang. Backend chặn trần ở 100. */
  pageSize?: number;
  /** Query param tĩnh (filter dropdown, status…). Đổi giá trị sẽ reset về trang 1. */
  params?: Record<string, unknown>;
  /** Thông báo lỗi khi tải thất bại. */
  errorMessage?: string;
  /** Tạm hoãn gọi API (vd. tab chưa được mở). */
  enabled?: boolean;
}

export interface UsePaginatedListResult<T> {
  items: T[];
  total: number;
  page: number;
  totalPages: number;
  loading: boolean;
  /** Giá trị gõ trong input — cập nhật tức thì để không bị giật khi nhập. */
  search: string;
  /** Set search; tự debounce trước khi gọi API và reset về trang 1. */
  setSearch: (value: string) => void;
  setPage: (page: number) => void;
  /** Tải lại trang hiện tại — gọi sau khi create/update/delete. */
  refresh: () => void;
}

/**
 * Tải một danh sách phân trang phía server.
 *
 * Gom ba thứ mà trước đây mỗi trang admin tự làm (hoặc quên làm):
 *   - Phân trang thật: gửi `page`/`limit`, đọc `total`/`totalPages` từ response.
 *     Trước đây nhiều trang hardcode `limit` rồi bỏ qua `total` nên chỉ xem được
 *     trang đầu, phần còn lại không có cách nào truy cập.
 *   - Debounce ô tìm kiếm: tránh mỗi ký tự một request.
 *   - Huỷ request cũ: response về không đúng thứ tự sẽ không ghi đè kết quả mới.
 */
export function usePaginatedList<T>(
  endpoint: string,
  options: UsePaginatedListOptions = {},
): UsePaginatedListResult<T> {
  const {
    pageSize = DEFAULT_PAGE_SIZE,
    params,
    errorMessage = 'Không thể tải dữ liệu',
    enabled = true,
  } = options;

  const [items, setItems] = useState<T[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(enabled);
  const [search, setSearchRaw] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const refresh = useCallback(() => setReloadKey((k) => k + 1), []);

  const setSearch = useCallback((value: string) => {
    setSearchRaw(value);
    // Reset ngay tại handler thay vì trong một effect riêng: nếu reset ở effect,
    // lượt render đầu vẫn fetch bằng trang cũ rồi mới fetch lại → dư một request.
    setPage(1);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [search]);

  // Serialize params để deps so sánh theo giá trị, không theo identity của object
  // (object literal inline sẽ tạo reference mới mỗi render → fetch vô hạn).
  const paramsKey = JSON.stringify(params ?? {});

  // Đổi filter → về trang 1. Bỏ qua lần chạy đầu để không ghi đè trang khởi tạo.
  const isFirstFilterRun = useRef(true);
  useEffect(() => {
    if (isFirstFilterRun.current) {
      isFirstFilterRun.current = false;
      return;
    }
    setPage(1);
  }, [paramsKey]);

  useEffect(() => {
    if (!enabled) return;

    const controller = new AbortController();
    let cancelled = false;
    let willRefetch = false;

    (async () => {
      try {
        setLoading(true);
        const res = await AdminApiService.get<PagedResponse<T>>(
          endpoint,
          {
            ...(params ?? {}),
            page,
            limit: pageSize,
            search: debouncedSearch || undefined,
          },
          { signal: controller.signal },
        );
        if (cancelled) return;

        const lastPage = res.totalPages || 1;
        // Trang hiện tại vượt số trang còn lại (vừa lọc hẹp hơn, hoặc vừa xoá bản ghi
        // cuối của trang cuối) → lùi về trang cuối và giữ loading cho lượt tải lại.
        if (page > lastPage) {
          willRefetch = true;
          setPage(lastPage);
          return;
        }

        setItems(res.items || []);
        setTotal(res.total || 0);
        setTotalPages(lastPage);
      } catch (err: unknown) {
        if (cancelled || (err as Error)?.name === 'AbortError') return;
        toast.error(err instanceof Error ? err.message : errorMessage);
      } finally {
        if (!cancelled && !willRefetch) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
      controller.abort();
    };
    // `params` cố tình không nằm trong deps — dùng paramsKey để so sánh theo giá trị.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [endpoint, page, pageSize, debouncedSearch, paramsKey, reloadKey, enabled, errorMessage]);

  return {
    items,
    total,
    page,
    totalPages,
    loading,
    search,
    setSearch,
    setPage,
    refresh,
  };
}
