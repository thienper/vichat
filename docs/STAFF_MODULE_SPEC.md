# 📋 TÀI LIỆU ĐẶC TẢ NGHIỆP VỤ & KỸ THUẬT: MODULE QUẢN LÝ & PHÂN CÔNG NHÂN VIÊN
**Hệ thống:** VieChat — Omnichannel Chat & CRM System  
**Tác giả:** Senior Business Analyst & Lead Architect  
**Phiên bản:** 1.0  
**Ngày cập nhật:** 12/08/2026  

---

## 1. TỔNG QUAN (OVERVIEW)

Module **Quản lý & Phân công Nhân viên (Staff Management & Assignment Module)** cung cấp giải pháp toàn diện giúp Doanh nghiệp (Tenant) quản lý danh sách nhân viên, phân quyền truy cập dữ liệu dựa trên vai trò (RBAC), và phân chia khối lượng công việc (Inbox Conversations & CRM Customers) một cách minh bạch, bảo mật.

### 🎯 Mục tiêu chính:
1. **Kiểm soát tạo tài khoản tập trung:** Nhân viên không thể tự đăng ký tự do từ bên ngoài; chỉ OrgAdmin hoặc Manager có thẩm quyền mới được khởi tạo tài khoản trong Tenant.
2. **Phân quyền truy cập dữ liệu (Data Isolation):** Nhân viên cấp Staff chỉ được quyền xem và tương tác với các cuộc hội thoại/khách hàng được gán cho mình hoặc chưa gán.
3. **Phân chia công việc linh hoạt:** Cho phép gán hội thoại thủ công (Manual Assignment) hoặc nhân viên tự nhận hội thoại (Self-Claim).
4. **Kiểm soát hạn mức gói cước:** Đảm bảo tổng số lượng nhân viên trong doanh nghiệp không vượt quá giới hạn (`maxStaff`) của gói cước đã thanh toán.

---

## 2. CÁC QUY TẮC NGHIỆP VỤ CỐT LÕI (CORE BUSINESS RULES)

* **BR-01 (Admin-Controlled Onboarding):**
  * Trang Đăng ký công khai trên Website (`/auth/register-otp`) chỉ dành cho **Chủ doanh nghiệp (`OrgAdmin`)** đăng ký mở Công ty/Tenant mới.
  * Tài khoản Nhân viên (`Staff`, `Manager`) BẮT BUỘC phải được khởi tạo từ trang Quản trị nội bộ (`/dashboard/settings/staff`) bởi `OrgAdmin` hoặc `Manager`.

* **BR-02 (Tenant Scope Isolation):**
  * Mọi truy vấn và thao tác trên danh sách nhân viên đều phải được lọc nghiêm ngặt theo `tenantId` của người thực hiện thao tác. Không có dữ liệu nhân viên nào bị rò rỉ chéo giữa các Tenant.

* **BR-03 (Package Quota Limit):**
  * Trước khi tạo nhân viên mới, hệ thống BẮT BUỘC đếm số lượng nhân viên hiện tại (`count(User) WHERE tenantId = :tenantId AND isActive = true`).
  * Nếu số lượng nhân viên $\ge$ `Package.maxStaff` của Tenant, hệ thống từ chối yêu cầu và phản hồi lỗi: *"Doanh nghiệp đã đạt giới hạn nhân viên tối đa của gói cước. Vui lòng nâng cấp gói cước để thêm nhân viên mới."*

* **BR-04 (Role-Based Access Control - RBAC Scope):**

| Vai trò (Role) | Thẩm quyền Quản lý Nhân viên | Scope Dữ liệu Inbox & CRM |
| :--- | :--- | :--- |
| **OrgAdmin** | Toàn quyền (Thêm, Sửa, Khóa, Đổi mật khẩu, Xóa) | Xem, chat và phân công toàn bộ Inbox & Khách hàng trong Tenant. |
| **Manager** | Thêm & Sửa nhân viên cấp Staff trong nhóm | Xem, chat và phân công toàn bộ Inbox & Khách hàng trong Tenant/Team. |
| **Staff** | **Không có quyền** truy cập tính năng quản lý nhân viên | **Chỉ xem & chat** với Inbox/Customer được gán cho chính mình (`assignedUserId = currentUserId`) hoặc Inbox chưa phân công (`assignedUserId IS NULL`). |

---


