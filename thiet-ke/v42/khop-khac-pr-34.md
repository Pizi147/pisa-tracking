# PR-34 (N246) · Tab Ý thức hồ sơ lớp — khớp / khác

Mockup: `thiet-ke/v42/v42.html?k=a1…a9, ma1–ma2, b1–b5, mb1, c1–c3, mc1–mc2` (`truy-vet.md`). Web: dev server trên bản chép DB, lớp CP FT 138 (id 10), hôm nay 16/12/26.
Ảnh cặp (KHÔNG commit): `cap-a1`, `cap-b1`, `cap-c1` (1440), `cap-ma1`, `cap-mb1` (375) — mockup trái, web phải; ảnh từng vai `{gvcn,gvbm,tvv,admin,qt}-{vp,th}-1440`, `gvcn-vp-1280`, `gvcn-{vp,th}-375`, `gvcn-panel{,-xl}-1440` (.png, tối).

## Bảng truy vết khung → thành phần → ảnh

| Khung | Thành phần web | Ảnh | Kết quả |
|---|---|---|---|
| mọi a, b · tab lớn "Ý thức", hai tab con có số | `shared/domain/hocVienLop.ts` nhãn tab · `ClassYThucCard` `sub=vi-pham / tinh-hinh` (link cũ `sub=phoi-hop` → Tình hình) · `BangLan` `TabNho badge` | cap-a1, cap-b1 | KHỚP |
| a1 thanh tab Vi phạm: Tất cả · Việc của tôi · Tìm HV · + Vi phạm / Nhắc nhở · ⋯ | thanh lọc sẵn có; "Việc của tôi" chỉ khi người xem có việc; Tìm HV ẩn khi lớp rỗng | cap-a1 | KHỚP |
| a1 / a3 nhóm "Chờ bạn …" (việc người xem đang giữ) | `DongDang` (GIỮ cột cũ `DongYt31`) | cap-a1 | KHỚP |
| a1 / a2 nhóm "Chờ bạn quyết" (GVCN) / "Chờ GVCN quyết" (vai khác): tên · bậc · n vi phạm chờ quyết · m đã ghi nhận trong 2 tuần · câu luật đỏ / vàng · Hạn (⚠ đỏ khi quá hạn) · Chỉ ghi nhận · Xử lý | `DongCho` + `DauCotCho` + `HanO` (NhomYThucLop) | cap-a1, gvbm-vp, admin-vp | KHỚP |
| a1 dòng vi phạm "09/12 BTVN — Nộp thiếu L" | `vpOCua` (DongYt31): nhóm — tên, tên trùng nhóm thì chỉ nhóm (như dòng vi phạm trong panel) | cap-a1 | KHỚP |
| a1 → c2 bấm dòng mở panel việc tại chỗ; Xử lý mở panel kèm tick | `moDongCho` (PanelViec khi là việc người xem, không thì `mo xu-ly`) · nút Xử lý `tick` | gvcn-panel, gvcn-panel-xl | KHỚP |
| a6 / c3 Chỉ ghi nhận + toast Hoàn tác, HV xuống "Các HV khác" | `chiGhiNhan` POST `/students/:id/y-thuc/ghi-nhan` + `toast.hoanTac` | bấm thử (dưới) | KHỚP |
| a1 nhóm "Đang xử lý" | `DongDang` (GIỮ cột cũ) | cap-a1 (dữ liệu thử không có HV ở nhóm này ở GVCN lớp 10) | GIỮ |
| a1 / a6 "Các HV khác": tên · bậc · lần gần nhất · kết quả · Lịch sử n; "Chưa có vi phạm" | `DongKhac` + `ganNhat` | gvcn-vp (sau Chỉ ghi nhận) | KHỚP |
| a8 / ma2 Lịch sử 4 cột, cột "Kết quả" (Chờ GVCN quyết · hạn / Chỉ nhắc nhở / ✓ Đã ghi nhận · người · ngày / RP2 · 21/11 link / Không xử lý / Đã thu hồi gạch) | `BangLs31` + `ketQuaVp` / `dongLs`; bỏ dòng tình hình khỏi lịch sử tab lớp | — | KHỚP |
| ma1 / mb1 375: thẻ HV, nút rộng cả thẻ 44 px, Lịch sử CUỐI thẻ | `khungLs` vẽ nút Lịch sử cuối thẻ dưới 640 (≥ 640 vẫn dưới tên) | cap-ma1, cap-mb1 | KHỚP |
| b1 tab Tình hình: Chờ bạn trả lời / báo PH → Các lượt khác (SOS "đang ở … · người" / "✓ xong dd/mm" + Mở tuyến) → "Chưa có lượt: …" | `DongLuot`, `DongSos`, `ChipLuot`; SOS tải `phoi-hop-sos?includeDone=1` chỉ khi mở tab này | cap-b1, tvv-th | KHỚP |
| b* nút theo vai | GVCN + Vi phạm, ⋯, Báo tình hình · GVBM + Vi phạm, Báo tình hình · TVV Hỏi tình hình, Ghi kết quả báo PH · Admin không nút | {vai}-{vp,th}-1440 | KHỚP |
| c1 panel "Vi phạm · {HV}", mục "Chờ quyết", chân "Chỉ ghi nhận · n vi phạm" | `XacNhanXuLyPanel` (tiêu đề, h4, nút chân), `KhungPanel nutHd={false}` | cap-c1 | KHỚP (khác dưới) |
| a5 / a7 / b5 rỗng | nhóm rỗng không vẽ; lớp rỗng một câu, không ô Tìm | — | KHỚP |
| BỎ: "Trong 2 tuần n / 3" ở mọi HV, dòng "Nhắc nhở · Không cần làm gì", Báo tình hình ở thanh tab Vi phạm | — | — | BỎ theo mockup |
| KHÔNG LÀM (đề bài): nút "?" nổi trái panel ở panel khác panel Vi phạm; nhãn "Đã ghi nhận · vẫn tính vào 2 tuần" | — | — | ghi "Đã ghi nhận" |

Tỉ lệ khớp: 5/5 khung chụp cặp KHỚP bố cục, cột, chữ, màu; ≥ 90 %.

## Thao tác TRƯỚC → SAU PR

| Chỗ | Trước | Sau |
|---|---|---|
| Tab lớn | "Ý thức & Phối hợp" | "Ý thức" (số = việc Ý thức của người xem) |
| Tab con | "Tình hình học tập / Ý thức" · "Phối hợp SOS" | "Vi phạm / Nhắc nhở" · "Tình hình học tập"; link cũ `sub=phoi-hop` vẫn mở (về Tình hình) |
| Lọc | Tất cả · Việc của tôi (luôn hiện) | GIỮ; "Việc của tôi" chỉ khi người xem có việc ở tab |
| Thanh tab Vi phạm | Báo tình hình · + Vi phạm / Nhắc nhở · ⋯ | + Vi phạm / Nhắc nhở · ⋯; Báo / Hỏi tình hình sang tab Tình hình |
| ⋯ | Xác nhận / sửa cấp bậc · Chọn nhiều | GIỮ |
| Dòng HV | một bảng "Chưa xong" + "Trong 2 tuần n / 3" | nhóm Chờ bạn … · Chờ quyết (Chỉ ghi nhận · Xử lý) · Đang xử lý (GIỮ cột cũ) · Các HV khác |
| Xử lý vi phạm | nút Xử lý → panel "Xử lý · {HV}" | GIỮ; panel tên "Vi phạm · {HV}"; thêm "Chỉ ghi nhận · n vi phạm" ở chân; bấm dòng cũng mở |
| Chỉ ghi nhận | không có | một bấm + Hoàn tác |
| Lịch sử HV | nút "Lịch sử · n" | GIỮ nút (375: cuối thẻ); cột "Xử lý" → "Kết quả" |
| Tình hình | dòng trộn trong tab Ý thức; Ghi kết quả · Ghi kết quả báo PH · Sửa · Rút · Hoàn tác | GIỮ mọi nút; sang tab riêng, chờ mình lên đầu |
| Phối hợp SOS | tab con riêng | dòng SOS ở tab Tình hình + Mở tuyến; việc SOS vẫn ở Công việc |

Không mất thao tác nào.

## Bấm thử theo vai (bản chép DB, lớp 10)
- GVCN (27): nhóm Chờ bạn 1 · Chờ bạn quyết 6 · số tab con 2 + 3 = 5 = tab lớn = chip "Ý thức · 5". GVCN tự ghi vi phạm → vào thẳng "Đã ghi nhận" (máy chủ). Chỉ ghi nhận (Vũ Hải Anh) → HV xuống Các HV khác "✓ Đã ghi nhận · Việt Linh Nguyễn · 16/12", toast + Hoàn tác → về lại Chờ bạn quyết. Bấm dòng → panel "Vi phạm · Vũ Hải Anh"; Xử lý → form mở, vi phạm chờ tích sẵn.
- GVBM (43, giao diện tiếng Anh): "Chờ GVCN quyết", không nút Xử lý / ⋯; còn + Vi phạm; tab Tình hình có Báo tình hình. Ghi vi phạm → "Chờ GVCN quyết", hạn 20/12.
- TVV (73): tab Tình hình "Hỏi tình hình"; không nút vi phạm.
- Admin (56): đủ hai tab, không nút nào. QT (85): như GVCN theo quyền.

## Khác
- ĐÃ SỬA (PTA rà #3066): số tab con nhỏ hơn số dòng (tab 2, dòng 1 + 6) KHÔNG do dữ liệu cũ — máy chủ đã sinh mỗi HV một việc `yt_xu_ly:{HV}`, nhưng `gopViecTheoLop` gộp chúng một dòng "n HV" và `donViDem` đếm dòng gộp nhiều HV = 1. Sửa: `yt_xu_ly` · `yt_thuc_hien` · `yt_hoi_tinh_hinh` vào `DEM_TUNG_VIEC` (`shared/domain/gopViec.ts`) — mọi nơi đếm qua `donViDem` (badge, chip, tab, Công việc, chuông, Tổng quan) đếm theo HV. Kiểm: lớp 10 tab Vi phạm 7 = 1 + 6 dòng, tab lớn 10 = chip "Ý thức · 10"; lớp 101 (GVCN 30) 7 = 7 = 7 = 7 dòng.
- "Phải xử lý" (không câu 3 / 2 tuần) khi máy chủ `soBatBuoc > 0` vì lý do khác — như panel; dữ liệu cũ trước PR-33.
- Vi phạm hiện chữ người ghi nhập (dữ liệu thử có tên tiếng Anh).

## [XM]
- Nút "?" nổi (`KhungPanel` `nutHd`): PR-34 chỉ tắt ở panel Vi phạm; các panel khác để PR-38a.
- Toast bị nút "Nhắc việc" đè khi panel mở (mockup c3 nhích toast) — PR riêng.
- Panel chưa có câu "Thêm 1…" và dòng tách "Đã ghi nhận" có ô tích (mockup c1).
- Tên bước tuyến "Ghi nhận / Xử lý" (máy chủ) khác "GVCN quyết" của mockup.
- Ô hạn `HanTomTuyen` (nhóm Chờ bạn / Đang xử lý, dùng chung hồ sơ HV) chưa có ⚠ → PR nhỏ "⚠ mọi màn" (sửa luôn phép kiểm V22).
- Ô Ngày trong panel hiện dd/mm/yyyy (`ONgay` dùng chung) — mockup dd/mm/yy.
- Dòng SOS thiếu "· MTx" khi dữ liệu không có mốc MT.
- a11y: dòng bấm được (`role=button`) chứa nút con — mẫu sẵn có của `DongYt31` (Chờ bạn / Đang xử lý), `DongCho` theo cùng mẫu; bàn phím vẫn tới được nút Xử lý. Sửa chung cả hai (nút thật mở panel) → PR riêng.
- Nhóm đầu GVCN ghi "Chờ bạn" (bước ở cột Bước đang làm); mockup chỉ vẽ "Chờ bạn quyết" / "Chờ bạn trao đổi với PH".
