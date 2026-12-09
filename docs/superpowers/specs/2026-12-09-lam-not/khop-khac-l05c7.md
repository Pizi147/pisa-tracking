# PR B — L05 c7: ✕ từng môn khỏi bàn giao của một em (khớp / khác)

Nguồn: `plan.md` L05 c7 (PTA chốt 09/12, #2825). Không đổi bố cục, không mockup mới (plan.md 1.3b: thêm nút ✕ và một dòng mờ theo mẫu sẵn có trong panel Bàn giao).

## Luật đã chốt → làm thế nào

| Luật | Làm |
|---|---|
| Việc GVBM tính từ các phiếu còn thiếu môn, không có trạng thái riêng | cột mới `lenh_chuyen_lop.mon_bo` (JSON mã môn, NULL = không bỏ); `monCuaLenh` lọc môn đã bỏ nên mọi nơi đếm (việc GVBM, Công việc, sổ nghĩa vụ, dải hồ sơ HV / lớp, panel môn) cùng một nguồn |
| ✕ môn của em A chỉ bỏ dòng của A; hết em thì việc tự hết | lưu theo từng lệnh (một em); việc GVBM đếm lại, `dongBoViecChinh` gọi sau khi lưu |
| Khôi phục / Hoàn tác thì việc hiện lại | cùng đường `POST /lenh-chuyen/:id/ban-giao-mon/bo` với `bo:false` |
| Người ✕: GVCN lớp nguồn + QL; GVBM không | quyền = quyền xác nhận phiếu (GVCN, QL làm thay) hoặc người ra lệnh; GVBM 403 |
| Không chuông | không gửi thông báo nào |
| Phiếu đã xác nhận vẫn ✕ được; Nhật ký "Bỏ khỏi bàn giao" | không chặn theo xác nhận; audit `ban_giao.bo_mon` / `ban_giao.khoi_phuc_mon` (nhãn "Bỏ khỏi bàn giao" / "Khôi phục môn vào bàn giao"); phiếu đã chụp cập nhật dòng "GVBM chưa bàn giao" |

## Thao tác trước → sau

| Thao tác | Trước PR | Sau PR |
|---|---|---|
| Bỏ một môn khỏi bàn giao của một em (vd GVBM L nghỉ, em không học L) | không có — việc GVBM treo tới khi có người ghi | nút ✕ cuối hàng môn (GVCN / QL, cả phiếu đã xác nhận); bấm là lưu ngay + toast **Hoàn tác** |
| Môn đã bỏ | — | hàng mờ cuối danh sách: "L · Đã bỏ khỏi bàn giao · **Khôi phục**" (người xem khác chỉ thấy chữ, không nút) |
| Lệnh đã huỷ | — | không ✕; máy chủ trả 400 |
| Viết câu môn, Giữ và lưu, Xác nhận, Mở lại, Nhận xét, Chi tiết | có | giữ nguyên |

Tốc độ + compute: một POST + tải lại phiếu / hồ sơ lớp như `Mở lại` (3 GET sau lưu, cùng mẫu). Đọc thêm một cột trong câu đã có, không câu mới ở đường đọc.

## Khác / để sau

- **[KHÁC — S4 tự quyết] ✕ chỉ hiện ở môn chưa có câu** (hoặc câu đang "Cần làm lại"): môn đã có câu GVBM thì bàn giao đã xong, bỏ đi là mất thông tin. Máy chủ vẫn cho phép bỏ (không khoá cứng). Muốn hiện ✕ cả môn đã ghi → PTA / chủ SP quyết.
- Môn của chính GVCN (`cungGv`, chưa ghi) vẫn ẩn như cũ nên không có ✕.
- Kiểm: `L05c7` trong `server/src/tests/prBanGiaoDot.tests.ts` (quyền, đếm việc, hết em → hết việc, Khôi phục, phiếu đã xác nhận, nhật ký, không chuông, lệnh huỷ); `CT (2b)` thêm migrate `prL05c7`.

## Ảnh (không commit — scratchpad `anh-l05/`)

MB FOU 25, GVCN Lê Minh Khoa, em Lý Minh Khang: `l05-1440|375-sau` (có ✕) · `l05-1440|375-sau-bo` (đã bỏ L, hàng mờ + toast Hoàn tác).
