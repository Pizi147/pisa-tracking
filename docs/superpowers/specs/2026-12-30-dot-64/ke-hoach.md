# Đợt 64: việc quá hạn không nhảy người (N556)

Chủ SP 30/12: "hôm qua tôi thấy không có gì mà nay tự dưng thấy 3 công việc quá hạn là sao?" → chốt **"Người đang giữ"**.

## Luật
Người giữ việc Kết quả PA sau hạn = người giữ nó vào chính ngày hạn. Chi tiết ở `plan.md` N556.

## Làm gì
| Việc | Tệp | Kiểm |
|---|---|---|
| 64-1 Case có người phụ trách: người lúc hạn = người phụ trách ngày hạn, đọc mốc đổi người đã ghi sẵn (`chuyen_lop:moc`); Case đang giữ ở GV cũ xét trước | `server/src/cases/giuKetQua.ts` | N556 (hai phép) ở `prN219A2`, N83VC-1, 3, 5 |
| 64-2 "Việc đã xong" cùng luật; kỳ GV dạy môn đã tự ghi trước đây vẫn ở họ | `server/src/phanTich/viecDaXong.ts` | `prCvM2b`, `prV34DaXong` |
| 64-3 Mọi Case của bộ bổ trợ đã đóng thì hết việc Ghi Mini Test | `server/src/worklist/mywork.ts` | FinalMt0-9c |

Một hàm `nguoiGiuKetQua` cho Công việc, chỉ số, quyền ghi, nên không sửa từng nơi gọi. Không đổi giao diện, không đổi dữ liệu, không migrate.

## Tốc độ + compute
Tối đa thêm một câu theo chỉ mục `(loai, viec_id)`, chỉ khi có kỳ quá hạn; phần lớn dòng quá hạn thôi đi qua câu ghi danh × phân công.

## Đo trên bản chép 25/12 (mọi tài khoản, 29/12 → 30/12 → 08/01)
| | Số việc Kết quả PA | Việc nhảy người |
|---|---|---|
| Trước | 513 · 513 · 800 | 9 |
| Sau | 513 · 513 · 800 | 0 |

Bản chép không có Mini Test nào đang chờ, nên 64-3 chỉ kiểm bằng phép kiểm.

## Câu hỏi logic
| Mã | Trả lời | Phép kiểm |
|---|---|---|
| Qua hạn, đổi ngày | người giữ không đổi | N556 · 1 |
| Đổi GV / chuyển lớp sau hạn | người cũ giữ kỳ quá hạn, người mới từ kỳ sau | N556 · 2, N83VC-1, 3 |
| Người cũ nghỉ hoặc mất vai | người phụ trách hiện nay | N556 · 2, N83VC-2 |
| Head tự tay đổi người | người được giao | N556 · 2 |

## Để sau
Các điều chủ SP chọn trong 17 câu của Đợt 63 (`../2026-12-30-dot-63/ke-hoach.md`, "Chờ chủ SP") thành đợt kế.
