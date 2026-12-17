/**
 * Bộ component giao diện DÙNG CHUNG cho các trang dashboard.
 *
 * | Cần gì                                  | Dùng                                   |
 * |-----------------------------------------|----------------------------------------|
 * | Khung cuộn + padding + nền của trang    | `PageContainer`                        |
 * | Tiêu đề trang + nút thao tác            | `PageHeader`                           |
 * | Hộp ghi chú / giới thiệu đầu trang      | `InfoBanner`                           |
 * | Tab / bộ lọc nhanh dạng nút gạt         | `SegmentedTabs`                        |
 * | Thẻ số liệu (KPI), bấm được làm bộ lọc  | `StatCard` + `StatGrid`                |
 * | Bảng dữ liệu (tải/rỗng/tick chọn)       | `DataTable`                            |
 * | Danh sách rỗng / báo lỗi tải            | `EmptyState` / `ErrorState`            |
 * | Thanh tìm kiếm + bộ lọc của danh sách   | `FilterBar`, `SearchInput`, `FilterSelect` |
 * | Biến thể tin nhắn AI chống spam         | `MessageVariantsEditor`                |
 *
 * Nguyên tắc: trang KHÔNG tự viết lại các khối trên bằng class Tailwind riêng.
 * Cần khác biệt nhỏ → thêm prop vào component dùng chung, đừng copy.
 */
export { PageContainer, PageHeader, InfoBanner } from './PageLayout';
export { SegmentedTabs, type SegmentedTabItem } from './SegmentedTabs';
export { StatCard, StatGrid, type StatTone } from './StatCard';
export { DataTable, type DataTableColumn, type DataTableSelection } from './DataTable';
export { EmptyState, ErrorState } from './EmptyState';
export { FilterBar, SearchInput, FilterSelect } from './FilterBar';
export { MessageVariantsEditor, type MessageVariantsEditorProps } from './MessageVariantsEditor';
