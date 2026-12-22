# Đợt 10 · Nhắc việc, hạn có giờ, hạn vi phạm 3 ngày, Admin nhập hộ

**Trạng thái: CHỦ SP ĐÃ DUYỆT 22/12 khuya** ("theo hết khuyến nghị"). Kế hoạch code: `ke-hoach-dot-10.md`. Luật N324–N327 (`plan.md` 1.6). Mockup `thiet-ke/v51/nhac-viec-han.html` (`?k=1` so sánh · `2` cả màn · `3` vai + trạng thái · `4` hạn có giờ).
Code sau khi Đợt 9 merge. Model: Opus 5.6 high; phương án B: Sonnet 5.6 high. Một nhánh, một check, một PR (K13).

## 1. Khung Nhắc việc (N327)

**Để làm gì:** mở ra là biết trong 7 ngày tới phải làm gì, cho lớp nào, việc nào đã muộn.

### Hai cách trình bày (chủ SP chọn CÁCH 2)
| | Cách 1: mỗi việc hai dòng | Cách 2: gom theo việc (PTA khuyến nghị) |
|---|---|---|
| Một dòng | Tên việc đậm, dưới là lớp + HV | Tên việc viết một lần; mỗi lớp một dòng: lớp · HV · kỹ năng · hạn |
| Được | Mỗi việc đứng riêng, giống hộp 1Office | Không lặp "Kết quả PA" bốn lần; mỗi loại thông tin một cột, liếc dọc là so được |
| Mất | Dài hơn khi nhiều việc cùng loại, chữ vẫn lặp | Việc cùng loại đứng cạnh nhau nên trong một mục, hạn không xếp tuyệt đối theo ngày |

### Luật hiển thị
1. Tab **Quan trọng** = mọi việc của mình đã muộn + hôm nay + hạn trong 7 ngày tới. Ba mục có số: Hôm nay → Muộn → Sắp tới (đúng thứ tự chủ SP nói). Không cắt bớt.
2. Tab **Hôm nay**, **Muộn** = đúng mục đó, không có đầu mục. Mở khung luôn vào Quan trọng.
3. Việc Khẩn / Bị trả lại có hạn xa hơn 7 ngày hoặc không hạn: vẫn ở mục Sắp tới (nay đang ở Quan trọng, không để mất).
4. Tên việc lấy từ `NHAN_LOAI_VIEC` (Kết quả PA, Nhập điểm…). Không lấy câu PA dài, không ghép mã lớp, số HV vào tên. Việc báo PH ghi rõ về việc gì: "Trao đổi với PH về kết quả Test" / "… về vi phạm". Việc giao tay: tên việc người giao gõ, đứng ở chỗ lớp + HV, cắt "…" khi dài, rê chuột thấy đủ.
5. HV: một em thì tên, nhiều em thì "4 HV"; rê chuột thấy tên các em.
6. Hạn: ngày có màu (đỏ muộn; vàng khi hạn trong 3 ngày, tính cả hôm nay, N349; xa hơn màu thường); số ở đầu mục Sắp tới cũng vàng khi có dòng vàng, giờ mờ bên dưới. Mục Hôm nay ghi ngày một lần ở đầu mục, dòng chỉ hiện giờ nếu có.
7. Trong mục: loại việc có hạn sớm nhất đứng trước; trong loại: hạn sớm trước, cùng hạn thì Khẩn trước.
8. Số trên nút góc phải = Hôm nay + Muộn (không cộng Sắp tới, để số còn nghĩa "phải làm ngay"). Số ở đầu mục = số ở tab, không đếm việc vừa xong.
9. Đầu mục dính khi cuộn.

**Giữ nguyên:** không thêm request nào; bấm dòng mở panel tại chỗ, khung sang trái; "✓ Xong" giữ chỗ; "Chờ bạn duyệt"; pop-up tin mới; bàn phím, Esc; "Mở Công việc ›"; không chữ "còn n ngày".

**Tệp:** `web/src/modules/platform/NhacViec.tsx`, `chiaNhacViec` ở `shared/domain/chuong.ts`, `.nv-*` ở `web/src/index.css`.

## 2. Hạn có giờ (N326)

- Mặc định không đổi: hết ngày, **không hiện giờ**. Chỉ việc có người chọn giờ mới hiện giờ, chữ mờ, dòng dưới ngày: panel việc, bảng Công việc, khung Nhắc việc.
- Bấm ngày → lịch + cột giờ (Hết ngày, 08:00 … 22:00) + một ô đôi ngày | giờ gõ được (mọi phút). Chọn ngày = lưu ngay, lịch **còn mở** để chọn giờ; chọn giờ = lưu và đóng; bấm ra ngoài / Esc = đóng. Không nút Lưu (N147). "✓ Đã lưu · Hoàn tác" trả lại cả ngày lẫn giờ. "Về mặc định" bỏ luôn giờ; việc không có hạn mặc định thì là "Bỏ hạn".
- Áp mọi chỗ chọn hạn: Giao việc / Task, `DongHan`, đề nghị hạn mới, việc con, gia hạn, sửa nhiều việc.
- Qua giờ hạn: việc thành Muộn ngay trong ngày. Hạn không giờ: như nay (hết 23:59).

**Cách làm (PTA đổi 22/12 khuya khi viết kế hoạch):** một bảng nhỏ `viec_han_gio` giữ giờ theo (loại việc, id) kèm đúng ngày hạn lúc chọn giờ; giờ chỉ có tác dụng khi ngày hạn hiện tại còn trùng. Không thêm cột vào hơn 15 bảng: có khoảng 30 chỗ đang ghi hạn (mở lại, chuyển lớp, gia hạn…), thêm cột thì mỗi chỗ quên một lần là giờ cũ dính vào ngày mới. Không nhét giờ vào cột ngày vì mọi chỗ so ngày bằng chữ sẽ sai lặng lẽ. Giờ VN, máy chủ kiểm `HH:MM`. Báo cáo đúng hạn / trễ tính cả giờ khi việc có giờ.

## 3. Hạn vi phạm = 3 ngày (N325)

Đếm cả ngày bắt đầu, như cách máy đang đếm: ghi thứ Hai → hết thứ Tư.

| Việc | Nay | Mới |
|---|---|---|
| Ghi nhận / Xử lý vi phạm | 5 | **3** |
| Trao đổi với PH về vi phạm, nhắc nhở | 5 | **3** |
| Head duyệt mức xử lý | 5 | **3** |
| Sửa và trả lại thông tin | 3 | 3 |
| Xếp lịch họp vi phạm | 5 | **3** |

- **Việc đang mở giữ hạn cũ** (chủ SP 22/12 khuya: "những hạn cũ cứ để như cũ, chỉ có công việc mới thì cập nhật hạn mặc định mới"). Chỉ việc sinh từ ngày lên bản theo hạn mới. "Sửa ca" là gõ nhầm, bỏ.
- **Phải tách trước khi đổi số:** `bao_ph_vi_pham` đang dùng chung cho kết quả Test, Meeting, tình hình học, chuyển lớp; hạn họp chung với SOS. Không tách thì hạn các việc kia đổi theo. `ql_duyet_pa` không cần tách: cả tab Chờ duyệt cùng về 3 ngày (mục 4).
- **Kết quả họp vi phạm giữ 5 ngày** (PTA): phải chờ tới ngày họp.
- Chữ ghi cứng "5 ngày" ở `yeuCauDuyet.ts:37`, `metrics.ts`, `cauHinhCaseSos.ts:86` đọc từ cấu hình.

## 4. Hạn khác (ĐÃ DUYỆT: ba dòng đầu đổi, còn lại giữ)

Số đo trên bản chép 18/12, việc từ 01/11.

| Việc | Nay | Mới | Vì sao |
|---|---|---|---|
| Head trả lời các yêu cầu Chờ duyệt khác | 5 | **3** | 78 % đã trả lời trong 3 ngày; một mức cho cả tab Chờ duyệt |
| Phối hợp SOS, việc chính | 5 | **7** | Việc con đã 5 ngày; 53 % kịp 5 ngày, 72 % kịp 7 |
| Kết quả PA (kỳ hai tuần) | thứ Ba | **thứ Năm** | 59 % đúng hạn; trễ thêm 2 ngày thì 80 % xong |
| Trao đổi với PH về kết quả Test | 5 | giữ | Thường 9 ngày mới xong: bị quên, không phải thiếu ngày |
| Trao đổi với PH khi chuyển lớp | Chủ nhật | giữ | Thường 9 ngày mới xong: như trên |
| Xác nhận Case (gấp / SOS) | 5 (3) | giữ | 77 % đúng; gấp 48 % nhưng gấp thì phải nhanh |
| Phối hợp SOS, việc con | 5 | giữ | 41 % kịp 5 ngày, 52 % kịp 7: thêm ngày không giúp nhiều |
| Chấm Test | thứ Tư tuần sau | giữ | 76 % đúng, 80 % trễ không quá 1 ngày |
| Bàn giao đổi GV | 5 | giữ | 75 % đúng, cả 8 việc xong trong 7 ngày |

**Cảnh báo về mức 3 ngày:** theo nếp hiện tại, 60 % vi phạm xử lý xong trong 3 ngày và 49 % báo PH trong 3 ngày; tháng đầu sẽ thấy nhiều việc Muộn.
Báo cáo PH, Bước tiếp, KQ thi thật, Khai bậc, Mini Test: chưa đủ số liệu để đề xuất.

## 5. Admin nhập hộ (N324)

- Điểm MT / MT0 / Progress / Final / S chéo: Admin **đã** nhập và sửa hộ được, giữ nguyên; Speaking vẫn chọn "GV chấm" (N42).
- Báo cáo PH: thêm `office_admin` vào `VAI_VIET_HO` (`server/src/classes/baoCaoPh.ts:26`) + mở được ô viết từ màn Theo dõi Báo cáo PH.
- Mini Test: thêm Admin vào `quyenGhiMiniTest` (`server/src/normal/cuoiKhoa.ts:824`).
- Không sinh việc, chuông, số đếm cho Admin (N234 ④). Lịch sử ghi tên Admin; việc của GV đóng như GV tự làm.

## 6. Kiểm

- Máy: chia ba mục (muộn / hôm nay / ngày thứ 7 / thứ 8 / không hạn / Khẩn xa hạn); giờ qua hạn (13:59 | 14:00 | 14:01, giờ VN); Hoàn tác trả giờ; hạn từng loại việc sau khi tách khoá (kết quả Test vẫn 5); việc sinh trước ngày lên bản giữ hạn cũ, từ ngày đó theo hạn mới; Admin viết báo cáo được, `/my-work` của Admin không thêm dòng.
- Migrate thử trên bản chép `mig.sqlite` (K22): hạn của mọi việc đang mở và số việc Muộn trước = sau.
- Bấm thử một lượt cuối đợt (K13): GV, GVCN, TVV, Head, Admin.
- **Tốc độ + compute:** Nhắc việc 0 request mới; `/my-work` thêm đúng 1 câu đọc bảng giờ (vài dòng); ghi số đo trước / sau.
