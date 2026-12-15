# PR-29 (N239) · Thứ tự MT + "Số lượng MT" — khớp / khác

Thiết kế: `docs/superpowers/specs/2026-12-17-n239-so-mt-design.md` (chủ SP duyệt 17/12). Không mockup mới (thêm ô theo mẫu sẵn có, plan.md 1.3b).
Ảnh bấm thử (KHÔNG commit, luật 08/12): xem mục cuối — đường dẫn gửi PTA.

## Bảng truy vết thiết kế → thành phần → phép kiểm

| Thiết kế | Thành phần | Phép kiểm | Kết quả |
|---|---|---|---|
| 3.1 chặn đảo thứ tự ở mọi đường đặt tuần | `giuThuTuMt` trong `recomputeCompletionWeek` (mọi đường đổi tuần kỹ năng đi qua) + `createAttempt` + khôi phục lượt | N239-A2, A3, A5 | KHỚP |
| 3.1 câu chặn "MT1 phải trước MT2 (W.. ..). Dời MT2 trước hoặc chọn tuần trước W.. .." | `cauChanThuTu` | N239-A2 | KHỚP |
| 3.1 / 7.1 Quản trị vượt qua hộp xác nhận, ghi nhật ký | 409 `canXacNhan` + header `x-xac-nhan` (hộp sẵn có), `attempt_schedule_history` `vuot_thu_tu` | N239-A4 | KHỚP (khác nhỏ: thiết kế ghi cờ `vuotThuTu`, web dùng hộp xác nhận chung đã có — cùng một bấm) |
| 7.2 so theo tuần hoàn thành (không từng kỹ năng) | `viPhamThuTuMt` / `lechThuTuMt` (shared) | N239-A1 | KHỚP |
| 7.3 máy dời → MT sau chưa điểm lùi theo | `luiTheo` (đổi tuần bắt đầu, xếp theo mốc: MT tự động) · vắng / nghỉ: mọi MT sau chưa điểm, kể cả xếp tay (PTA chốt 18/12) | N239-A6, B6 | KHỚP |
| 3.1 (PTA chốt 18/12) vắng luôn ghi; MT sau có điểm không lùi, để lệch (chip), không việc Xếp lại | `giuThuTuMt` nguồn `vang` / `nghi` không bao giờ chặn | N239-A6 | KHỚP |
| khôi phục kỹ năng đã huỷ = Head chọn tuần → chặn như xếp tay | `recomputeCompletionWeek(..., { xepTay })` | N239-A7 | KHỚP |
| 3.1 dữ liệu lệch sẵn | nhãn "Lệch thứ tự MT" dưới tên HV ở Kế hoạch Test FT | — (bản chép: 31/667 lộ trình đang chạy) | THÊM |
| 3.2 ô Số lượng MT ở nhập HV, bán bắt buộc | cột "Số lượng MT" sau "Đã thi tới MT"; trống = lưu ý + `so_mt = 0` + "Thiếu thông tin" | N239-B2, B3 | KHỚP |
| 3.2 ô ở Lộ trình mới, trống = mặc định | bước 4 "Số lượng MT" của panel Lộ trình mới → `moLoTrinhMoi` | build + bấm thử | KHỚP |
| 3.2 "tới khi có người ghi" | ô "Số lượng MT" ở Sửa thông tin / Bổ sung hồ sơ thiếu (`updateCycle soMt`) — tăng thì máy xếp thêm MT | N239-B4 | THÊM (thiết kế không nói chỗ ghi bù) |
| 3.3 tạo đủ số, tuần theo lịch lộ trình | `goiYLo` dùng `soMtCan(so_mt, lịch)` | N239-B2 | KHỚP |
| 3.3 / 7.4 MT rơi sau ngày thi: không tạo, ghi lý do trong việc | `apLichMacDinhLo` bỏ MT từ tuần ngày thi; `viecMoc` "MTn không còn tuần trước ngày thi dd/mm — xếp tay sớm hơn hoặc giảm Số lượng MT" | N239-B5 | KHỚP |
| 3.3 thiếu MT so với số mua | `thieuMt(..., so_mt)` ở Kế hoạch Test, việc `moc:`, Công việc | N239-B1 | KHỚP |
| 7.5 nhập HV trống vẫn có MT mặc định | `soMtCan(0, lịch) = lịch` | N239-B3 | KHỚP |

## Thao tác TRƯỚC → SAU PR

| Thao tác | Trước | Sau |
|---|---|---|
| Head / GV xếp MT sau ra trước MT trước (mọi đường: ô lưới, Xếp đợt, Xếp hàng loạt, panel lượt, đổi tuần kỹ năng) | lưu được, lịch đảo | chặn 400, câu nói MT nào + bước tiếp |
| Quản trị xếp đảo | lưu được | hộp xác nhận "MT2 sẽ đứng trước MT1 — vẫn lưu?", lưu + nhật ký |
| Vắng dời MT1 vào / qua tuần MT2 | MT2 đứng yên → đảo | ô "-" luôn ghi được; MT2 chưa điểm (tự động hay xếp tay) lùi theo; MT2 đã có điểm đứng yên → lộ trình hiện chip "Lệch thứ tự MT", không sinh việc Xếp lại |
| Khôi phục KQ đã huỷ khi MT trước đã dời ra sau | khôi phục, đảo | chặn 400 "Dời MT1 trước" |
| Mở lại lượt làm đảo thứ tự | mở lại, đảo | lượt về "Chưa xếp lịch" |
| Nhập HV (FT) | không ghi số MT; máy tạo 3 (RF 2) | cột "Số lượng MT": máy tạo đủ số; trống vẫn thêm được (lưu ý vàng), HV vào "Thiếu thông tin" |
| Dán Excel thêm HV không tiêu đề | 15 cột | Số lượng MT nối cuối (cột 16) — file cũ không lệch cột, không báo thiếu |
| Lộ trình mới sau thi | 6 bước | thêm bước 4 "Số lượng MT" (trống = mặc định) |
| Sửa thông tin HV / Bổ sung hồ sơ thiếu | — | ô "Số lượng MT" (FT); tăng → máy xếp thêm MT, giảm → MT đã có giữ |
| Chuyển lớp / Học lại FT → FT | — | lộ trình mới giữ Số lượng MT của lộ trình cũ |
| Không thao tác nào bị bỏ. | | |

## [XM] chờ PTA

(Vắng khi MT sau đã chốt tay / có điểm — PTA đã chốt 18/12, thiết kế mục 3.1.)

1. Nhập điểm cho kỹ năng chưa xếp tuần: máy tự xếp về tuần này; nếu tuần này đứng trước MT trước → GV bị chặn 400 (đúng luật, có thể làm GV kẹt).
2. Xem trước của Xếp đợt / Xếp hàng loạt chưa báo trước vi phạm thứ tự (lưu mới 400 kèm câu).
