# S9 PR 1 · Việc đã xong + việc tay — sửa lỗi (không đổi bố cục)

Nguồn: `plan.md` "Việc để sau (09/12 chiều" + "(09/12 tối" · `ket-qua-s8.md` mục "Để sau" · PTA chốt 09/12 (hạng mục, L04 việc tay).

| Ý | Hiện trạng đã kiểm | Làm trong PR này |
|---|---|---|
| 1 · Bàn giao / Meeting đã xong sửa tại chỗ | ĐÃ CÓ trên main — #2823 commit cdea3f6c4 (sửa thẳng ô, Lưu khi đổi + Hoàn tác) | không sửa |
| 2 · Việc chính SOS đã xong trong Đã hoàn thành | ĐÃ CÓ — `viecDaXong.ts` `viecXongCua` mục 4, test SVX-7 | không sửa |
| 3 · Link chuông tới việc trong tuyến đã xong | ĐÃ CÓ — `TabTheoDoi.tsx` `onThieu` → `moTheoDoiThieu` mở panel việc | không sửa |
| 4 · `?viec=…&tt=da` mở panel | ĐÃ CÓ — `da-xong?khoa=` (1 request khi thiếu), test SVX-7 | không sửa |
| 5 · Hạng mục việc chính | `hv_moi` / `lo_trinh_moi` tạm "Chuyển lớp" ([XM]) | `hv_moi` → Phân công · `lo_trinh_moi` → Lộ trình; còn lại giữ; bỏ [XM] (`tuyenChinh.ts` `HANG_MUC`). Chỉ việc chính tạo MỚI — việc đã có giữ hạng mục cũ (không migrate). |
| 6 · L04 việc giao tay | chỉ người giao + người được chọn theo dõi | + GĐCN chi nhánh người phụ trách (việc Toàn hệ thống: các chi nhánh người phụ trách có vai), ghi dòng `tay` SAU chuông giao → không chuông thêm; bỏ được (✕) như người khác; GĐCN tự phụ trách thì không (`mgmttasks.ts` `gdcnTheoDoi`) |
| 7 · `description` việc tay qua API | KHÔNG phải lỗi: trường là `note` (`POST /mgmt-tasks`, web gửi `note`) — S8 gửi sai tên | test giữ: `note` lưu + đọc lại |

ponytail: GĐCN ghi dòng lúc tạo (không tính khi đọc như việc chính) — đổi GĐCN sau thì việc cũ giữ người cũ.

## Thao tác TRƯỚC → SAU
| Trước | Sau |
|---|---|
| Giao việc tay: Theo dõi = người giao + người chọn | + GĐCN chi nhánh (chip ✕ bỏ được như người khác) |
Không mất thao tác.

## Tốc độ + compute
Đường đọc (`/mgmt-tasks`, panel, Đang theo dõi, chuông) không đổi câu. `POST /mgmt-tasks`: +1 câu ghi mỗi GĐCN (0 khi chi nhánh không có GĐCN) · +1 câu đọc chi nhánh người phụ trách CHỈ khi việc Toàn hệ thống. Không trần mới.

## Phép kiểm
`prSuaViecXong.tests.ts` S9-1 (hạng mục) · S9-2 (GĐCN theo dõi, không chuông giao, bỏ được, GĐCN phụ trách thì không) · S9-3 (`note`). Ý 1–4: SVX-7 + bấm thử của #2823.
