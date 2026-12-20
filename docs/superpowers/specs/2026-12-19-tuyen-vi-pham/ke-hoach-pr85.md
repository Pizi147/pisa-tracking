# PR-85 · Danh sách việc một kiểu dòng (N307), hạn chỉ bằng màu (N308), một cặp nhãn trạng thái + sáu khung unslop (N292), "Chờ GVCN sửa" (N295 ⑭)

Nền soát: `8e4026cb7` (đợt 1). Code khi PTA nhắn E đã gộp xong 87, 90, 89; lúc đó soát lại số dòng, bỏ phần đã có người làm. Opus 5.5 · high (B: Sonnet 5.5 · high). Bấm thử theo N299: mở đúng màn vừa sửa một lần, agent chạy một lượt cuối đợt.
Luật: N292, N293, N295 ⑭, N298 ⑦, N305 ⑤, N307, N308, N113, N98, N251, N148 · K4, K6, K8, K9, K11, K15, K18. Mockup đã duyệt: `thiet-ke/v45/danh-sach-viec-*.html` (chép vào nhánh, commit cùng PR) · `docs/anh/unslop-20-12/de-xuat.html`.
`cv/` = `web/src/modules/congViec/` · `yt/` = `web/src/modules/yThuc/` · `gv` = `server/src/worklist/giaoViec.ts` · `bp` = `server/src/yThuc/baoPhTvv.ts`.

## 1. N307: một khuôn dòng cho mọi loại việc
**Hẹp** (đang mở panel), hai hàng, cột trái 96 px: hàng trên đối tượng đậm + nhãn S / RP, hạn sát phải; hàng dưới tên việc · lượt · tuần một độ đậm + ô kỹ năng. **Rộng**, một hàng 48 px: Lớp · HV · Việc · Phụ trách · Hạn. Làm ở `DongA` (`cv/DanhSachViec.tsx:711`), `chiTiet` :569, `OChiTiet` :663, `HanA` :466, `.cvA-*` (`index.css` 2361–2488); bỏ mọi nhánh bố cục riêng.

| Loại dòng | Thành phần nay | Chữ TRƯỚC | Chữ SAU (cột lớp │ hàng trên │ hàng dưới) |
|---|---|---|---|
| Viết Báo cáo PH | `DongA` | "12 HV" · "Viết Báo cáo PH" · tuần | 3A1 │ 12 HV │ Báo cáo tuần · W4 DEC |
| Theo dõi Báo cáo PH, 1 lớp | `DongA` nhánh `dotBc`, ba hàng | "1 lớp" / tên đợt / "1 lớp thiếu" + mã | 3A1 │ Thiếu báo cáo │ Theo dõi Báo cáo tuần · W3 DEC |
| Như trên, nhiều lớp | như trên | "5 lớp" / tên đợt / "4 lớp thiếu" + mã | 5 lớp │ Thiếu 4 lớp + ba mã mờ "+1" │ như trên |
| Chấm bài | `DongA` | "n HV" · lượt đậm · tuần mờ · ô kỹ năng | 3A1 │ 12 HV │ Final · W3 DEC + ô kỹ năng (tên nhóm đã nói Chấm bài) |
| Chấm Speaking | `ChamSpeakingMuc.tsx:65`; QL: `DongA` | mã tuần + thẻ chi nhánh; QL "n lớp" | như Chấm bài; QL cột lớp "n lớp" |
| Case, PA, nguyên nhân | `DongA` | tên việc đậm đầu dòng | 3A1 │ HV + S │ Xác nhận PA · MT2 · W3 DEC + ô kỹ năng |
| PA đang chạy | `PaDangChay.tsx:74–86` riêng | ba mảnh riêng | 3A1 │ HV │ tên PA · tuần; hạn = ngày ghi kết quả |
| Vi phạm | `DongA` | "n vi phạm", "→ RP1" | 3A1 │ HV + RP │ Xử lý vi phạm · n vi phạm |
| SOS (việc chính, việc con) | `DongA` + `DongCon` :783 | việc con có "–" đầu tên | 3A1 │ HV + S │ Xếp lịch họp · 2 / 3 việc con xong; việc con thụt vào, bỏ "–", không vạch ngăn |
| Trao đổi với PH | `DongA` + `TheChoGv` | tên việc + thẻ | 3A1 │ HV + thẻ │ Trao đổi với PH · nguồn |
| Meeting, Thi thật, Bàn giao, Bổ sung hồ sơ | `DongA` | độ đậm lẫn | 3A1 │ HV (hoặc n HV) │ tên việc · mốc |
| Việc giao / quản lý không lớp | `cvA-kl` | tên việc chiếm ô lớp | trống │ tên việc, một hàng │ không có |
| Việc xong ≤ 7 ngày | `DongA` nền xanh | ✓ ở cột hạn | ✓ trước đối tượng, ngày xanh ở cột hạn, không ✓ thứ hai |
| Hoàn thành hơn 1 tuần · Lưu trữ | `CumXong` :282 · `DanhSachLuuTru` :329 | ✓ ở ô lớp; cột "Chi tiết" | như trên; cột "Việc" |
| Đang theo dõi | `TabTheoDoi.tsx` `DongGop` :189, `DongTheoDoiViec` :212, `.td-A` | ba hàng, "Đang ở {bước} · {người}" | 3A1 │ HV │ Đang ở {bước} · {người} (rộng: người sang cột Phụ trách) |
| Yêu cầu của tôi | `duyet/YeuCauCuaToi.tsx:57–61`, `.yc-A` | khuôn riêng | lớp │ HV │ loại yêu cầu; cột cuối hạn duyệt hoặc kết quả + ngày |

- Đầu nhóm `DaiNhom` :247 bỏ vạch trái (cả ở TabTheoDoi, PaDangChay, HoTroHocVienTab, YeuCauCuaToi); vạch chỉ còn ở dòng đang mở. Cột "Chi tiết" → "Việc" (đổi N292 ①).
- `HoTroHocVienTab.tsx`: Đang theo dõi · Chờ duyệt · Lưu trữ lên hàng ô tìm + Lọc, cùng kiểu nút; các tab nhóm thẳng mép trái khi xuống hàng.
- **N298 ⑦:** Đang theo dõi một HV, một lần xử lý = MỘT dòng, gộp ở `DsTheoDoi` :63 từ dữ liệu đã tải; bấm mở panel lần xử lý; hai lần vẫn hai dòng; số đếm và badge theo số dòng. Nếu dữ liệu thiếu khoá lần xử lý thì máy chủ trả thêm cột từ câu SQL sẵn có.
- Chữ dòng theo dõi: `truongDongBc` (`server/src/classes/theoDoiBcPh.ts:27–37`); tin chuông (:123–135) giữ nguyên. Giữ thao tác: bấm dòng, "n HV ▾", gập nhóm, Xem thêm, Khẩn, lọc "Đã giao", Esc ở ô tìm. Danh sách này nay không có chọn nhiều nên không có gì để giữ.

## 2. N308: mọi chỗ ghi hạn
| Chỗ | Xử lý |
|---|---|
| `DauQuaHan` (`ui/Nhan.tsx:19`), các tệp gọi nó, `ChipHan`, `Han`, `QuaHan` | **bỏ ⚠** ở một chỗ gốc, còn chữ ẩn "quá hạn"; thêm chữ ẩn "sắp tới hạn" cho ngày vàng (nay chưa có) |
| `.dau-han`, `.cvA-hn.sap::before` (`index.css:2401–2404`) | **bỏ** ô 14 px và vòng tròn; ngày vẫn thẳng mép phải |
| `ClassYThucCard.tsx:323` "○ Chờ GVCN quyết · hạn …" | **bỏ ○**, tô màu ngày |
| "còn n ngày": `cv/PanelTheoDoiBc.tsx:154` · `display.ts:436` · `lichThiOv15f.ts:63` · `quyCheVanHanh.ts:120` · `duyet/DemNguocYThuc.tsx:15` · `BangVanHanh.tsx:346–347` · `chamDiem.ts:119` | **bỏ**: chỉ còn ngày tô màu. Thẻ duyệt giữ ngày, 5 vạch và câu hết hạn thì sao; `BangVanHanh` ghi "Chưa tới hạn"; `chamDiem` ghi "Sửa được tới {dd/mm/yy}" (Q2) |
| `TabBaoCaoPh:283`, `ThanhViecLop:66`, chuông, bản xuất (`phanTich/xuatV2.ts`, `xuatBaoCaoPh.ts`) | không có biểu tượng, không sửa; hệ thống không gửi email |
| ⚠ lỗi, chưa lưu, chặn, xác nhận, "Gấp"; "Khẩn"; vòng rỗng "Chưa hoàn thành"; vòng nháp; dấu bước Tuyến; `ClassYThucCard.tsx:412` "○ Chờ TVV" | **giữ** (không phải hạn) |
| Chữ Anh mồ côi còn ⚠ / "days left" trong `shared/i18n/en/*` | xoá khoá mồ côi; bài hướng dẫn tiếng Việt không còn câu "có ⚠" |

## 3. N292: cặp nhãn + sáu khung
- Thành phần `web/src/ui/TrangThaiViec.tsx`: ✓ xanh "Hoàn thành" / vòng rỗng trung tính "Chưa hoàn thành"; có `onClick` là nút (giữ `aria-pressed`). Bỏ viền xanh lúc chưa bấm (`index.css:2597–2598`).
- Dùng ở `cv/KhoiGiaoViec.tsx:402–412` · `KhoiEmBaoPh.tsx:168–176` · `yt/XacNhanXuLyPanel.tsx:479–480` · `yt/KhoiViecChinh.tsx:36` (`PanelMeeting`, chân `PanelBaoPhTvv`: đợt 1 đã làm). Nhãn máy chủ "Chưa báo", "Chưa xác nhận", "Chưa làm", "Chưa xong" / "Đã báo PH", "Đã xác nhận", "Xong": `gv` 2628–2689, 2927–2990; `bp` 1154–1214.
- Giữ: đã bỏ, đóng, dừng, rút, có nháp, "Chưa liên hệ được · lần n", toast, nhật ký, "n/N đã báo", bảng Ý thức (Q3), bước Tuyến (Q4).
- **"Chờ GVCN sửa":** người phải sửa = `COALESCE(phu_trach_id, nguoi_nhan)`, trùng GVCN của HV → "Chờ GVCN sửa", còn lại "Chờ GV sửa". Một hàm thay `CHO_GV_SUA` (`bp:45`) ở `gv` 2647, 2656, 2817 · `bp` 700, 1214 · `board.ts:382` · `tuyen.ts:235`; web `yt/TraLai.tsx:63, 138` nhận chữ từ máy chủ. Vai TVV: "Bước đang làm" và "Việc cần làm" ở hồ sơ HV / lớp nói cùng câu, không hiện hạn.
- **Khung:** ① `BangHoSoLop` ngày dự kiến không chip, ⋯ không khung, tiêu đề thẳng tên · ② **N307 thay** (mục 1) · ③ `PanelTheoDoiBc` bỏ "0 / 1 lớp đủ" + vạch, nhóm "Thiếu 1 / 1 lớp"; giữ sửa hạn N298 ⑧ · ④ `ChuyenLopPanel` bỏ câu "GVCN … bàn giao", chân panel thẳng mép thân · ⑤ Mô tả việc lẻ bỏ câu đầu lặp tiêu đề (soát `cauDau` của SOS / Mock trước, phòng mất thông tin riêng) · ⑥ `KetLuanKhoa` bốn ô có nhãn.
- **Việc nhỏ:** `HopChoDuyet.tsx:360` → "Đã duyệt" / "Đã từ chối" / "Tự đóng" + người, ngày (N305 ⑤) · "Trao đổi với PH · Meeting CX/GĐCN" một tên ở ba nơi · `DaiChuyenLop.tsx:78` "Sắp nhận 1 HV" ghi tên HV, bấm mở hồ sơ (người có quyền) · `DauHoSo.tsx:206` nút "Cập nhật kết quả thi thật" không bị cắt mép (K9).

## 4. Phép kiểm
- **Đảo:** `thanhPhanChung.tests.ts:345–383` (B27 đang bắt phải có ⚠) → cấm ⚠ / vòng tròn cạnh hạn, bỏ ngoại lệ `DauQuaHan`, CSS 14 px phải không còn; chữ ẩn và lời gọi vẫn bắt.
- **Sửa theo chữ mới:** `prN234:110`, `prDuyet:46–49`, `prLtSv:33`, `chamDiem:99–103`, `prSvYtTvv:82, 201`, `prUiCvTvv:93`, `prTraLai`, `prTuyen0:154`, mã băm `/my-work` ở `tocDo.run.ts`. **Phải còn đúng:** `donHinh:51`, `prUiCongViec:56`, `prPR39:14–15, 56`, `prTinhHinh:243–250`; chạy lại `kiem-trao-doi-ph`, `kiem-khuon-panel`, `kiem-chu-em`.
- **Mới** `prNhanTrangThai.tests.ts`, hỏng trước, đạt sau: ① không còn `cvA-dot` / `dot-bc` / `chiDotBc` / `.td-A`, cột "Việc", `DaiNhom` không vạch trái · ② `truongDongBc` 1 lớp, nhiều lớp, quá ba mã, đủ hết · ③ gộp N298 ⑦: một lần ba việc = một dòng, hai lần = hai dòng, số đếm khớp · ④ 0 chuỗi "còn {n} ngày" · ⑤ `nut-ht` chỉ ở `TrangThaiViec` · ⑥ N295 ⑭: cả lần, lẻ của GVBM, lẻ của GVCN, đổi người phụ trách.
- Ảnh cặp mockup | web: 1440 + 1280, sáng + tối, mọi loại dòng ở mục 1. `khop-khac.md`: bảng thao tác và nhãn TRƯỚC / SAU. **Tốc độ + compute:** 0 request, 0 câu SQL thêm, không migrate; đo `/my-work` trước / sau.

## 5. Mockup không vẽ, tôi tự chọn (PTA rà)
1. Ba tệp v45 còn vẽ ⚠ và vòng tròn ở cột hạn (vẽ trước N308): làm theo N308, mockup giữ nguyên tệp. 2. Khung hẹp không ghi người phụ trách, trừ Đang theo dõi và việc của người khác mà vai quản lý xem (tên mờ cuối hàng dưới). 3. "n HV ▾" đang mở: dòng HV con dùng khuôn việc con, giữ nền nhạt. 4. Thẻ "Chờ GVCN sửa", "tạm dừng", "chưa có TVV", "Chưa liên hệ được · lần n", chi nhánh: sau tên HV; hẹp quá thì xuống cuối hàng dưới. 5. Nhãn "hạn sửa riêng" dưới ngày: bỏ khỏi dòng, vẫn có trong panel. 6. Dòng theo dõi đã đủ: "Đủ 5 / 5 lớp". 7. Speaking chấm chung, PA đang chạy, Yêu cầu của tôi, Lưu trữ: theo cùng khuôn dù mockup không vẽ. 8. Vạch xám của nhóm trung tính: bỏ cùng vạch xanh.

## 6. Đã chốt và còn hỏi
- Đã chốt 20/12: Q2 "Sửa được tới {ngày}" · Q3 giữ chữ ở bảng Ý thức (PTA đang hỏi chủ SP) · Q4 giữ bước Tuyến "Xong / Đang làm".
- **Q1 cần PTA chốt lại:** 20/12 chốt GIỮ "quá hạn n ngày", nhưng dòng Luật của đề bài nay ghi hạn "không 'quá hạn n ngày'"; lời chủ SP ở N308 chỉ nói biểu tượng. Đề xuất: bỏ ở chỗ đã có ngày hạn bên cạnh (`PanelTheoDoiBc.tsx:154`, `BangVanHanh.tsx:345`; dải `TraLai` đã chỉ còn ngày); giữ ở câu không có ngày (`hoSoHocVien.ts:229–325`, `yThuc.ts:390, 399`, `hocVienLop.ts:590`, bản xuất).
- **Trùng tệp:** 87 (`traLai.ts`, `tuyen.ts`, `board.ts`, `gv`, `bp`), 89 (`PanelTheoDoiBc`), 90, E (`XacNhanXuLyPanel`, `KhungViecChung`): chỉ code sau khi E gộp xong.
