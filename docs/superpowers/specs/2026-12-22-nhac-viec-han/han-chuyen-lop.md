# Hạn các việc chuyển lớp, chuyển lộ trình (N333)

Trạng thái: phần TVV là luật chủ SP; phần còn lại **ĐỀ XUẤT, chờ chủ SP duyệt**. Đọc code `f0afb15b1`, đếm trên bản chép, chưa bấm thử. Duyệt xong thì thành Việc 5 của Đợt 10.

## Đang sai thế nào
Hạn lấy theo NGÀY RA LỆNH (`hanChuNhat`: T2–T5 → Chủ nhật tuần đó, T6–CN → 3 ngày sau), không theo tuần HV vào lớp. 94 việc TVV báo PH chuyển lớp trên bản chép: 71 sớm hơn mốc của N333, 20 rơi vào sau ngày HV đã vào lớp, 3 việc còn lại đúng hoặc lệch trong tuần.

## Mốc mới
**Chủ nhật trước tuần HV vào lớp.** Ví dụ vào lớp T2 11/01 → hạn CN 10/01.

| Việc | Ai | Hiện nay | Mới |
|---|---|---|---|
| Trao đổi với PH · Chuyển lớp, và Báo lại khi đổi lớp / tuần | TVV | theo ngày ra lệnh | mốc mới (luật) |
| Đổi tuần vào lớp khi việc còn mở | TVV | hạn không dời | dời theo tuần mới (luật) |
| Ra lệnh T6, T7, CN cho T2 sau | TVV | rơi vào T2–T4, sau khi vào lớp | Chủ nhật đó; ra lệnh Chủ nhật thì trong ngày (luật) |
| Kết quả Final gộp Chuyển lớp | TVV | lấy hạn muộn hơn, có thể sau ngày vào lớp | mốc mới; Final có điểm sau mốc thì tách thành việc riêng |
| Huỷ lệnh sau khi đã báo PH | TVV | theo ngày huỷ | giữ (không còn lớp mới) |
| "Ngay hôm nay", Học tiếp đổi lớp | TVV | không có việc (L30); Học tiếp có chuông | giữ |
| Bàn giao | GVBM, GVCN lớp cũ | theo ngày ra lệnh | đề xuất: cùng mốc |
| Nhận thông tin · Chuyển lớp | BPXL | theo ngày ra lệnh | đề xuất: cùng mốc |
| Bàn giao, Nhận thông tin khi đổi GV từ tuần sau | GV cũ, BPXL | theo ngày lưu, có thể sau khi GV mới dạy | đề xuất: Chủ nhật trước tuần GV mới dạy |
| Head duyệt đề xuất chuyển lớp | Head | 5 ngày (N325: 3) | đề xuất: không muộn hơn mốc mới |
| Chốt lộ trình | Head | T5 tuần trước Final (N20) | giữ |
| Bước tiếp sau thi thật | TVV | 7 ngày | giữ, lúc này chưa có lớp mới |

Việc đang mở giữ hạn cũ (N325). Hạn người dùng tự chọn vẫn thắng.

## Chỗ sửa
`shared/domain/baoPhTvv.ts` (hàm mới theo tuần vào, KHÔNG sửa thẳng `hanChuNhat`: `tuyenLe.ts`, `kyVong.ts` cũng dùng) · `server/src/classes/lienPhongBan.ts` 254, 279–329, 356, 512–540, 583 · `shared/domain/chuyenLop.ts` `hanBanGiao` · `lenhChuyen.ts` 243, 806–813 (HV tạm dừng quay lại) · `phanCongGv.ts` · chữ `mywork.ts:441`, `hanMacDinh.ts:109`, `HanMacDinhAdmin.tsx:32–34`, tìm thêm `shared/huongDan`, `shared/i18n/en` · phép kiểm `prLpb0.tests.ts:38`.

Cần kiểm khi viết kế hoạch: HV thêm sau vào việc Nhận thông tin đang mở (hạn không dời) · ô "Cần bàn giao" bỏ tích thì mất luôn việc TVV (L30, 1 / 365 lệnh).
