# Rà lại Công việc (N126) · vùng Vận hành / Chuyển lớp / Case / Chấm / Hồ sơ & lộ trình — PHA 1: bảng lệch

Session `n120-dich` (Opus 5.5 · high), 02/12/2026. KHÔNG sửa mã. Skill: karpathy-guidelines.
Bản bấm thử: seed demo mới (`npm run seed`, ngày demo **14/09/2026**) trên `main` fcdcc28f7, cổng riêng 4013 / 5183, phông Be Vietnam Pro đã tải (kiểm `document.fonts`), tối, 1440 + 375.
So với: mockup `thiet-ke/v30/cong-viec.html` (+ `cong-viec-ghi-chu.md`), `thiet-ke/v31/dong-bo.html`, luật `plan.md` 1.6 N73–N126.
Vai đã bấm: Quản trị (Đỗ Vũ Tuấn Phong, id 1) · Head Monbay (Nguyễn Khánh Vy, 2) · GVCN (Trần Ngọc Hà, 7) · GVBM (Lê Minh Khoa, 8) · GV Speaking (Phạm Thu Trang, 9) · TVV (Phan Mai, 27) · BPXL (Lương Thu Trang, 33) · CX (Vũ Thanh Tâm, 24).

**Mức:** `chặn` = có việc không ai làm được / mất thao tác · `sai luật` = trái luật đã chốt · `lệch hình` = khác khung mockup (màu, bố cục, nút, chữ vỡ) · `thừa chữ` = chữ lặp / chữ thừa (N109 ③, N126 ⑪, "Bỏ chú thích").
**Ảnh:** mã `W…` = web, `M…` = mockup; đường tuyệt đối ở mục 5 (scratchpad, không vào repo).

## 1. Tóm tắt cho PTA

- Chỗ chủ SP chê (N126 ⑩) có thật và nặng hơn ảnh: Bàn giao còn nút **"Viết" + ô + Lưu + Đóng** cho từng môn, danh sách HV trái mỗi HV 2 dòng (lặp "→ MB BE 09 · W4 SEP" ở mọi HV) + chip vàng "Môn 4/4" + chữ "● Chưa làm", "Cần lưu ý" in cả "Không có" và lặp 4 lần "Final Test FOU · … không đạt".
- **Cùng một loại việc, ba kiểu chữ** ở dòng danh sách: Trao đổi với PH · chuyển lớp ghi "MB FT 104" / "vào W4 SEP" / "Lên MB BE 09"; Nhận thông tin ghi vỡ "W4 SEP - Chuyển lớp · vào". Mockup: "→ MB BE 05", "từ MB FOU 23".
- **Panel lồng panel**: Trao đổi với PH · Chuyển lớp (lô) và Nhận thông tin dựng bảng HV, mỗi HV bung ra cả khối đầu panel (Đang làm · Phụ trách · Hạn · Theo dõi) + Tuyến riêng + nút "Đóng" trong dòng. Mockup: hai cột (danh sách HV ｜ một khối), một Tuyến.
- **Cùng việc, hai panel khác nhau theo lối vào**: Bàn giao mở từ hồ sơ lớp ("Mở phiếu") mất khối đầu (Phụ trách · Hạn · Theo dõi), mất Việc con / Nhật ký (N113, v31 #11). CX mở Bàn giao → panel cũ "Chỉ Trần Ngọc Hà hoặc Head làm được việc này." (N88).
- **Quản trị không thấy việc tay** ở Công việc › Tất cả › Vận hành (chỉ có link "Tất cả việc đã giao ›") — N126 ⑧. Trang "Bảng giao việc" còn Trạng thái Tạm ngưng / Chưa bắt đầu / Đang xử lý (N100 bỏ) và tràn ngang.
- **Việc không có người**: Thi thật UB FT 401 "Chưa có người" phụ trách (N73 / N74: không TVV → Lead TVV → Head).
- Case / Chấm / Báo cáo PH: khung gần khớp; lệch chủ yếu là chữ thừa (chú thích "Quy chế…", "Esc: bỏ thay đổi", chip "việc của bạn · hạn …", "Kết quả kỳ trước · chưa có", "Ghi ngày … · Đổi") và thao tác ít dùng nằm trong thân thay vì "⋯" (N97).
- Seed ngày 14/09 **không có** Lịch MT, Phân công, Xét kỳ vọng, Khai bậc / Cấp bậc HV cũ, Bàn giao · Đổi GV, Nhận thông tin · Đổi GV, Báo cáo PH quá hạn (nhắc Head) → chưa bấm thử được (mục 4).

## 2. Bảng lệch

### 2.1 Chuyển lớp (Bàn giao · Trao đổi với PH chuyển lớp · Nhận thông tin)

| # | Màn / loại việc | Vai | Khung mockup | Hiện trạng web | Luật | Mức | Sửa đề xuất |
|---|---|---|---|---|---|---|---|
| 1 | Danh sách · Bàn giao (GVCN) | mọi vai | M-b6: chi tiết "Bàn giao **→ MB BE 05**" | "Bàn giao **GVCN · 0/5 đã xác nhận**" (W-head-tatca, W-bangiao-gvcn-tu) | N109 ③⑦, N126 ⑪ | thừa chữ | Chi tiết = "→ {lớp đích}"; tiến độ x/y chỉ ở dòng phụ đầu panel |
| 2 | Danh sách · Bàn giao môn (GVBM) | GVBM, Head, QT | M-b6: "Bàn giao → MB BE 05" + ô kỹ năng **[R] [W]** | "Bàn giao **môn R · G+V**", "Bàn giao **môn P · Phan Hà My CT**" (tên HV lặp cột HV) | N109 ①③, N106 (kỹ năng là ô chữ riêng) | thừa chữ · lệch hình | "→ {lớp đích}" + ô kỹ năng; bỏ chữ "môn", bỏ tên HV trong chi tiết |
| 3 | Danh sách · Trao đổi với PH · Chuyển lớp | TVV, Head, QT | M-b6: "Trao đổi với PH **→ MB BE 05**" | ba kiểu cho cùng loại: "MB FT 104" · "vào W4 SEP" · "Lên MB BE 09" (W-tvv-hoso) | một khái niệm một tên (CLAUDE.md), N109 ⑦ | lệch hình · thừa chữ | Một mẫu "→ {lớp đích}" (máy chủ `nhomChuyenLop.chiTiet` / `vao` ở `server/src/worklist/mywork.ts`) |
| 4 | Danh sách · Nhận thông tin · Chuyển lớp | Head, QT, CX | M-b6/M-d21: "Nhận thông tin **từ MB FOU 23**" | "Nhận thông tin **W4 SEP - Chuyển lớp · vào**" — chữ vỡ thứ tự, gạch nối | N109 ⑦ | lệch hình (lỗi chữ) | "từ {lớp nguồn}" (Đổi GV: "Đổi GV" + ô kỹ năng như mockup) |
| 5 | Panel Bàn giao (GVCN) · Môn cần bàn giao | GVCN, Head, QT | M-d17: ô môn đọc / bấm vào là viết; "R + W · Lê Minh Khoa chưa ghi · 01/12/2026" | mỗi môn một dòng "Chưa có · Trần Ngọc Hà, 19/09/2026" + nút **"Viết"**; bấm Viết → ô + nút **Lưu** + **Đóng** (W-bangiao-gvcn-tu, W-bangiao-gvcn-viet) | **N97**, **N126 ⑩** ("bỏ nút Viết — bấm ô là viết"), N98 (bỏ chữ "Chưa có") | sai luật | Bỏ Viết / Lưu / Đóng; dòng môn = ô bấm-là-sửa, tự lưu khi rời ô (như Bàn giao môn); môn cùng trạng thái gộp ("L + S", "R + W" như mockup); tên + ngày người ghi để mờ, không "✓" chữ |
| 6 | Panel Bàn giao · danh sách HV trái | GVCN, Head, QT | M-d17: chỉ tên HV; ✓ = đã xác nhận, viền vàng nét đứt = nháp; ô "HV · 5" | mỗi HV 2 dòng: dòng phụ "→ MB BE 09 · W4 SEP" lặp ở **mọi** HV (đã có ở tiêu đề) + chip vàng **"Môn 4/4"** + chữ **"● Chưa làm"**; ngoài hộp "Học viên · 5 HV" | N98, N126 ⑩ ("trái bớt chữ"), N109 ③ | thừa chữ · sai luật (N98) | Một dòng tên / HV; ✓ / viền vàng; chỉ HV ngoại lệ (bảo lưu, khác lớp đích) mới có dòng phụ; "HV · 5" trong hộp như mockup |
| 7 | Panel Bàn giao · Cần lưu ý | GVCN, Head, QT | M-d17: chỉ ngoại lệ, gọn "Việc dở 1 bài Final chưa chấm · Case Reading · đang bổ trợ"; không có ngoại lệ → gập vào "Chi tiết" | luôn hiện "Việc dở **Không có**", "Case **Không có**"; Case liệt kê "Final Test FOU · Listening không đạt · Final Test FOU · Reading không đạt · … " (lặp "Final Test FOU" 4 lần, 3 dòng) | ghi chú d17 ("bỏ cảnh không ngoại lệ"), N126 ⑪ | thừa chữ | Không có gì → không hiện khối; Case gộp "Final · L R G+V P chưa đạt" |
| 8 | Panel Bàn giao · đầu thân | GVCN, Head, QT | M-d17: tiêu đề + dòng phụ "GVCN · 2/5 HV đã xác nhận" ngay dưới; không "+ Thêm mô tả" | dòng "GVCN · 0/5 HV đã xác nhận" tách thành dải có viền; link "+ Thêm mô tả" trên danh sách HV; chân có thêm nút **"Đóng"** | N97 (Thêm mô tả vào ⋯), N113 | lệch hình | Phần khung chung → **ra-khung-chung** (xem mục 3); ở Bàn giao: thẳng hàng hai cột như mockup (N126 ⑩ "thẳng hàng") |
| 9 | Panel Bàn giao mở từ **hồ sơ lớp** ("Mở phiếu" ở dải Bàn giao) | GVCN | v31 #11 / N113: mở từ hồ sơ vẫn đủ khối đầu Trạng thái · Phụ trách · Hạn · Theo dõi, cùng panel Công việc | **không** khối đầu, không Việc con, không Nhật ký; nút tên "Mở phiếu" (W-hslop-bangiao) | N113, N115, N95 (một việc một panel) | sai luật | Dải hồ sơ lớp mở đúng panel Công việc (cùng component, cùng khối đầu); nhãn nút "Bàn giao" thay "Mở phiếu" |
| 10 | Panel Bàn giao · người chỉ xem | CX | N88: chỉ xem = cùng panel, ô không viền | panel cũ "Việc · 5 HV chưa xác nhận bàn giao · **Chỉ Trần Ngọc Hà hoặc Head làm được việc này.**" + "Tiếp: …" (W-cx-bangiao; `web/src/modules/congViec/HoTroHocVienTab.tsx:932`) | N88, N126 ⑧ | sai luật | Cùng panel Bàn giao ở chế độ chỉ đọc; bỏ câu "Chỉ X hoặc Head…" |
| 11 | Panel Bàn giao · 375 | GVCN | M-d17-375 (g3): "‹" về danh sách, HV là chip xuống dòng, chân chỉ "Tự lưu khi rời ô · Xác nhận · 1 HV" | không "‹"; HV là danh sách 2 dòng chiếm nửa màn; chân hai nút to "Đóng" + "Xác nhận · 1 HV" (W-bangiao-gvcn-375) | mockup g3 | lệch hình | Theo g3 |
| 12 | Panel Bàn giao môn (GVBM) | GVBM, Head | M-d18: trái chỉ tên HV; phải ô R / W; dòng phụ "môn R · W · 0/3 HV" | trái thêm khối điểm Final từng kỹ năng ("Final Test ✗ 61 % · L ✗ 64 % · R ✗ 60 % …") 3 dòng / HV; dòng phụ "môn R · G+V · 4/5 HV · **19/09/2026**" (lặp Hạn); "+ Thêm mô tả"; chân "Đóng" (W-bangiao-mon-gvbm) | mockup d18, N126 ⑪ | lệch hình · thừa chữ · **[XM]** | Bỏ ngày ở dòng phụ, bỏ "Đóng"; **[XM] hỏi PTA**: điểm Final có ích khi viết nhận xét → giữ gọn MỘT dòng mờ ("Final 61 % · R 60 %" chỉ môn của GV) hay bỏ theo mockup |
| 13 | Panel Trao đổi với PH · Chuyển lớp (lô theo lớp) | TVV (Head, QT mở được) | M (B6 `bao-ph-lo`): hai cột — danh sách HV trái ｜ Mô tả máy điền ("HV chuyển sang MB BE 05 từ W2 DEC… Final 82 % · đạt") + Kết quả; MỘT Tuyến; "Lưu · HV tiếp ›" | bảng "Học viên · Tuyến · Lớp mới"; mỗi HV bung ra **cả khối đầu panel** (Đang làm · Phụ trách · Hạn · Theo dõi) lồng trong dòng + "TVV Phan Mai" dưới tên + nút "Đóng" trong dòng + "+ Thêm mô tả" + Phụ huynh + Kết quả + **Tuyến riêng từng HV** + khối "Chuyển lớp · máy điền sẵn" cuối (W-tvv-tdph-cl) | không panel lồng panel (CLAUDE.md), N100 (ba khối chữ), N105 | lệch hình (lớn) | Dựng theo `bao-ph-lo`: danh sách HV trái (✓ = Hoàn thành), phải: khối đầu MỘT lần cho HV đang chọn + Mô tả máy điền + SĐT PH + Kết quả; một Tuyến dưới; bỏ "TVV {tên}", bỏ "Đóng" trong dòng. Xem lỗ hổng L5 (Hoàn thành từng HV trong lô) |
| 14 | Như #13 · 375 | TVV | g4 (Trao đổi với PH 375) | hộp trong hộp, nút "Đóng" trong dòng HV, khối đầu chiếm nửa màn (W-tvv-tdph-375) | như #13 | lệch hình | Như #13 |
| 15 | Panel Nhận thông tin · Chuyển lớp | BPXL (seed giao Head) | M-d21: tiêu đề "Nhận thông tin · **Chuyển lớp**", dòng phụ "MB BE 05 · từ MB FOU 23"; căn cứ **Lớp đích · Chuyển bởi · Lịch lớp đích**; mỗi HV MỘT dòng "MB FOU 23 → MB BE 05 · vào W2 DEC · đi theo HV"; MỘT Tuyến | tiêu đề chỉ "Nhận thông tin"; không căn cứ Chuyển bởi / Lịch lớp đích; bảng "Học viên · Lớp mới · Lịch Mock đã xếp · Tuyến", mỗi HV 3 dòng lịch MT + **Tuyến lặp từng HV**; "+ Thêm mô tả"; chân "Đóng" + "Việc tiếp ›" (W-head-nhantin) | mockup d21, N95 | lệch hình · thừa chữ | Theo d21; lịch MT gộp một chữ "lịch MT đi theo HV" (chỉ hiện ngoại lệ) |

### 2.2 Vận hành (việc tay · Báo cáo PH)

| # | Màn / loại việc | Vai | Khung mockup | Hiện trạng web | Luật | Mức | Sửa đề xuất |
|---|---|---|---|---|---|---|---|
| 16 | Danh sách · Báo cáo PH | Head, QT, GV | M-b5: "**Progress** W3 NOV" (đợt đậm · tuần mờ) + ô phần **Chung · L · R**; vòng vàng = có nháp | "W3 SEP - Final" (tuần trước, gạch nối, không đậm); **không ô phần** → ba dòng MB FOU 12 giống hệt, chỉ khác Phụ trách (W-head-vh, W-gv-vh) | N109 ①, N102 | lệch hình | Theo b5 |
| 17 | Danh sách · việc tay | Head | M-b5: mục theo hạng mục (Sự kiện · Cơ sở vật chất · Khác…), việc con thụt dưới việc chính, "2/5 việc con" | gom một mục **"Việc được giao"** + link "Tất cả việc đã giao ›"; việc có nhóm "Giáo viên" / "Tutor" không nằm ở mục của nhóm | N108 ⑥, N87 | sai luật | Mỗi nhóm việc tay một mục trong Vận hành (+ "Khác"); việc con thụt như mockup |
| 18 | Danh sách · việc tay | **Quản trị** | QT xem mọi việc | QT › Tất cả › Vận hành: 20 việc **toàn Báo cáo PH**, không thấy 3 việc tay của Head (chỉ có link "Tất cả việc đã giao ›") (W-qt-vh) | **N126 ⑧** | sai luật | Việc tay của mọi người trong phạm vi vào "Tất cả" của QT |
| 19 | Trang "Bảng giao việc" (link "Tất cả việc đã giao ›") | Head | không có trong v30 (Công việc là nơi duy nhất) | còn lọc + cột **Trạng thái**: Tạm ngưng · Chưa bắt đầu · Đang xử lý · Dừng hẳn; ghi chú "cần: … · hẹn xem lại …"; bảng **tràn ngang** (chữ cắt ở mép phải) (W-head-vh-full) | **N100** (bỏ Trạng thái / Tạm ngưng), N111 (không cuộn ngang) | sai luật · lệch hình · **[XM]** | Hỏi PTA: trang còn cần không (Công việc + Bảng vận hành N122 đã đủ)? Giữ thì bỏ Trạng thái, dùng Hoàn thành như Công việc |
| 20 | Panel việc tay | Head (QT, người nhận) | M-d22: khối đầu · Mô tả việc chính (có định dạng) · Kết quả · Việc con (danh sách + "+ Thêm việc con") · Nhật ký | thêm khối **"Trạng thái · Tạm ngưng"** + "Chờ báo giá… · cần: Tổ chuyên môn · hẹn xem lại 05/10/2026"; dòng phụ "Giáo viên · Trong kỳ"; ô Mô tả rỗng luôn hiện; Việc con là hộp với nút "+ Việc con"; "Tệp · + Tệp · + Liên kết"; Nhật ký "›"; chân "Đóng" (W-head-viectay) | **N100** ("dữ liệu cũ Tạm ngưng đọc như ghi chú"), N97, mockup d22 | sai luật · thừa chữ | Câu Tạm ngưng cũ hiện trong Kết quả / ghi chú; bỏ dòng phụ nhóm · kỳ; Mô tả rỗng → ⋯ › Thêm mô tả; Việc con như d22; GIỮ Tệp (tính năng cũ) |
| 21 | Panel Báo cáo PH | GV, Head, QT | M-d14: HV trái (viền vàng nháp, ✓ đủ) · tab phần · 5 mức · Nhận xét · "còn n / m HV" · "Lưu · HV tiếp ›" | khớp khung; web có 7 tiêu chí thật + hàng "Cả 7 tiêu chí" (đặt nhanh) — đúng dữ liệu thật (W-gv-bcph) | N99 | khớp | Giữ. Chưa thấy viền vàng / ✓ ở HV (seed chưa có nháp) — kiểm lại khi có dữ liệu |

### 2.3 Case & phương án (Mô tả · Xác nhận Case · PA · Kết quả PA · Mini Test — N106)

| # | Màn / loại việc | Vai | Khung mockup | Hiện trạng web | Luật | Mức | Sửa đề xuất |
|---|---|---|---|---|---|---|---|
| 22 | Danh sách · Kết quả PA / Mini Test | GV | M-b3: "**Học Tutor** kỳ 2 [L]" (loại PA đậm · kỳ · ô kỹ năng) | "Mini Test · Bổ trợ miễn phí" chữ thường, **không ô kỹ năng**; dòng MB ELE 02 thêm "**· Lê Minh Khoa**" (W-gv-case) | N109 ①③, N106 | thừa chữ · lệch hình | Theo b3; bỏ tên GV trên dòng |
| 23 | Danh sách · Mô tả Case / PA gộp lớp | GV | M-b3: "4 HV [S3] · **MT2** W4 NOV [L][R]" | "5 HV [S3] · [L][R]" — thiếu lượt + tuần | N109 ⑤ | lệch hình | Hiện lượt · tuần khi mọi HV trong dòng cùng lượt |
| 24 | Panel Case (mọi bước) · thân | GV, Head | M-d4: thân bắt đầu bằng ① Case (điểm · nguyên nhân · mô tả); nút "Lưu mô tả · HV tiếp ›" ở cuối form chặng | lặp tiêu đề trong thân "Case Listening · MT2 ✎ SOS 3"; dưới ô Mô tả: chip **"việc của bạn · hạn 16/09/2026"** + "**Esc: bỏ thay đổi**" + dòng "**Quy chế** Hạn 16/09/2026 (5 ngày; SOS 3: 3 ngày) · lưu xong bạn xác nhận PA"; không nút lưu ở cuối form (chỉ "HV tiếp ›" ở chân) (W-case-mota2) | "Bỏ chú thích" (07/11), N97, N126 ⑪ | thừa chữ | Bỏ ba dòng chữ; quy chế hạn vào ⓘ; nút của chặng ở cuối form như d4 |
| 25 | Panel Case · Kết luận | GV, Head | M-d4/d5: ③ Kết luận "Hoàn thành Case · cần …"; thao tác ít dùng ở "⋯" đầu panel | trong thân: "Không cần theo dõi…", "Đề nghị Head xoá Case", "Bằng chứng · chưa có + Tệp + Liên kết"; trong thẻ PA: "Ghi kết quả…", "Đề xuất PA khác…", "Không cần theo dõi…"; **đầu panel không có "⋯"** (W-case-mota2, W-case-pa) | **N97**, N116 Q4 (một chỗ Hoàn thành) | sai luật | Không cần theo dõi · Đề nghị xoá · Đề xuất PA khác vào ⋯ đầu panel; GIỮ Bằng chứng (tính năng) gọn một dòng |
| 26 | Panel Case · khối đầu | GV | M-d4: Phụ trách · Theo dõi / Hạn | thiếu ô **Theo dõi**; "Trần Ngọc Hà **(bạn)**" | N113 | lệch hình | Thêm Theo dõi; bỏ "(bạn)" — khung chung, báo ra-khung-chung |
| 27 | Panel Kết quả PA (một HV) | GV | M-d5: kỳ đã ghi + "Kỳ 2 · hạn 01/12/2026" + Tiến triển · Nhận xét · Quyết định | dải dính "Case Reading · MT2 ✎ SOS 1 · **Lý Minh Châu · MB FT 101** · mở W1 SEP" lặp tiêu đề; "**Kết quả kỳ trước · chưa có**"; "Ghi ngày 14/09/2026 · Đổi"; "Quy chế: PA quy chế: không thay…"; chip "● Đang ghi kết quả"; chân "**● Kết quả PA chưa chốt**" + Đóng + Việc tiếp; mở thẳng cuộn khối đầu khỏi màn (W-case-kq, W-hshv-dai-kqpa) | N100 (bỏ "lần trước"), N98, "Bỏ chú thích" | thừa chữ | Bỏ dải lặp, "kỳ trước · chưa có", chip / chữ trạng thái; ngày ghi = mặc định hôm nay, đổi trong ⋯ |
| 28 | Panel Mini Test | GV | M-d5b: form trong thẻ PA Bổ trợ miễn phí | đúng chỗ; thêm "Quy chế: Từ 70 %: Case tự hoàn thành · dưới 70 %: Head quyết" + "Đã dạy 0/4 → sau khi lưu 1/4 · còn 3" (W-case-mini) | "Bỏ chú thích" | thừa chữ | Câu quy chế vào ⓘ; giữ số buổi gọn "0/4 buổi" |

### 2.4 Chấm bài (lưới · Speaking N104)

| # | Màn / loại việc | Vai | Khung mockup | Hiện trạng web | Luật | Mức | Sửa đề xuất |
|---|---|---|---|---|---|---|---|
| 29 | Danh sách · cột Lớp | GV, Head, QT | Lớp là cột mã riêng, cách HV | "**MB Pre FOU 03**" dính sát tên HV / "4 HV" (không khoảng trống) ở Chấm bài và Chốt lộ trình, 1440 panel mở (W-gv-luoi, W-head-chot) | "Xấu thì sửa luôn" (20/11) | lệch hình | Cột Lớp co theo mã dài nhất hoặc mã xuống dòng — dòng danh sách là khung chung → báo ra-khung-chung |
| 30 | Danh sách · Speaking | GV Speaking, Head | M-b2: "**MT2** W4 NOV" (lượt · tuần) | "W1 JUL**+**" (dấu "+" không rõ nghĩa), không lượt; Head: dòng ghi thêm "**8 quá hạn**" | N109 ①, N102 (không đếm số bài trên dòng) | lệch hình · thừa chữ | Lượt · tuần sớm nhất + "…" hoặc "W1 JUL – W3 SEP"; bỏ "n quá hạn" trên dòng |
| 31 | Danh sách · Speaking CN khác | GV Speaking | M-b2: đầu mục "Speaking CN khác **[HD ▾]** 2 việc ⓘ", gập sẵn | đầu mục chỉ "Speaking CN khác ⓘ" — không thấy ô chọn chi nhánh, không số việc (khi gập) (W-sp-list) | **N104** (mục CN khác có ô chọn chi nhánh) | sai luật (cần kiểm khi mở mục) | Ô chi nhánh + số việc ở đầu mục như b2 |
| 32 | Danh sách · Speaking · ô tìm | GV Speaking | M-b2: không có | ô "Tìm học viên (tên, email)" trong mục Speaking | giữ tính năng cũ (V5) | **[XM]** | Hỏi PTA: giữ (tính năng cũ) hay bỏ theo N93 (ít bộ lọc) |
| 33 | Panel Chấm Speaking / Nhập điểm | GV, Head | M-b2 / M-d1: dòng phụ "W4 NOV · MT2"; khối đầu có Theo dõi | dòng phụ "W1 JUL+" / "W3 SEP · L R" thiếu lượt; khối đầu thiếu Theo dõi (Speaking) (W-sp-panel, W-gv-luoi) | N113 | lệch hình | Dòng phụ "{tuần} · {lượt}"; Theo dõi theo khung chung |
| 34 | Danh sách · Mock Test / Speaking quá hạn > 30 ngày | GV | N81: việc quá hạn > 30 ngày thôi hiện | "MT1 W1 JUL 08/07/2026", "W4 JUL 29/07/2026" (> 30 ngày ở ngày demo 14/09) vẫn hiện | N81 | cần kiểm | Mã ghi bài chấm do **hàm đêm** huỷ ô (`server/src/worklist/metrics.ts:775`) — seed chưa chạy hàm đêm. Kiểm lại sau khi chạy hàm đêm trên bản chép; nếu vẫn hiện thì là lỗi |

### 2.5 Hồ sơ & lộ trình (Thi thật · Bước tiếp · Bổ sung hồ sơ · Chốt lộ trình · Xét kỳ vọng · Khai bậc)

| # | Màn / loại việc | Vai | Khung mockup | Hiện trạng web | Luật | Mức | Sửa đề xuất |
|---|---|---|---|---|---|---|---|
| 35 | Danh sách · Thi thật | TVV, Head, QT | M-d20: chi tiết = ngày thi ("28/11/2026") hoặc "22/11/2026 · Overall 6.5" | "Chọn bước tiếp · **OVR** 7.0"; "Cập nhật kết quả thi thật · Đã thi 05/09/2026 · **Đã thi** · chờ KQ" (lặp "Đã thi", tràn 2 dòng) (W-qt-hoso, W-qt-thithat) | N109 ⑥⑦ (một dòng Thi thật, tên ngắn), N126 ⑪ | thừa chữ | Theo d20; "Overall", không "OVR" |
| 36 | Danh sách · Thi thật · phụ trách | QT, Head | mọi việc có người | UB FT 401 · Dương Minh Quân: Phụ trách "**Chưa có người**" | N73 ①/N74 (không TVV → Lead TVV → Head) | **chặn** | Máy chủ rơi về Lead TVV → Head như Trao đổi với PH (lỗ hổng L1) |
| 37 | Panel Thi thật | TVV (QT mở) | M-d20: Target · Ngày thi · lưới điểm gõ thẳng · Bước tiếp · Ghi chú · chân "Không thi · Lưu" | điểm khoá sau nút "**Sửa điểm**"; "✓ Đạt Target 7.0" + link "Tuần dạy"; chip "**hạn 21/09/2026**" cạnh Bước tiếp (lặp Hạn); "lưu 14/09/2026"; chân "**Bước tiếp chưa chốt**" + Đóng + Lưu + "Lưu · việc tiếp ›" (W-qt-thithat) | N97 (bấm là sửa), N126 ⑪ | thừa chữ · lệch hình | Ô điểm bấm-là-sửa; bỏ chip hạn, "lưu …", chữ chân; nút: Lưu (+ Không thi khi chưa có điểm) |
| 38 | Danh sách · Chốt lộ trình | Head, QT | M-b6: chi tiết trống | "**Chưa chọn**" / "Chờ duyệt đề xuất" (W-head-chot) | N98 | thừa chữ | Bỏ chữ; "chờ duyệt" = dấu như mọi chỗ |
| 39 | Panel Chốt lộ trình | Head | M-d19 "Giữ v25" | khớp thao tác v25 (lọc Chưa chốt, Bước tiếp · Lớp mới · Tuần, Lưu nháp, Chốt · n HV); dòng phụ "0/4 HV đã chốt · Mở ở trang riêng › · **10/09/2026**" lặp Hạn (W-head-chot) | N126 ⑪ | thừa chữ | Bỏ ngày ở dòng phụ |
| 40 | Danh sách · Bổ sung hồ sơ | TVV, Head | M-a6/M-d26: gộp cùng lớp "3 HV · Email · Target"; panel danh sách HV + ô thiếu | MB FT 101: 3 dòng riêng (Hồ Gia Hân · Lê Minh Đức · Nguyễn Minh An), "Thiếu: Email · chưa có TVV" | N109 ⑤ (cùng lớp + người gộp một dòng) | lệch hình | Gộp theo lớp + người như d26; "chưa có TVV" bỏ (Head phụ trách đã nói lên) |

## 3. Lệch thuộc khung chung — KHÔNG sửa ở vùng này (gửi PTA chuyển "ra-khung-chung")

Thấy ở mọi panel trong vùng; một chỗ sửa chung:
- Chân panel có nút **"Đóng"** (✕ đã có ở đầu) — Bàn giao, Bàn giao môn, Thi thật, Kết quả PA, Nhận thông tin, việc tay. Mockup v30 không có.
- Link **"+ Thêm mô tả"** đứng ở thân mọi panel — N97: vào "⋯". Nhiều panel không có "⋯" ở đầu (Case, Bàn giao, Thi thật).
- Khối đầu thiếu **Theo dõi** ở Case, Speaking; "(bạn)" cạnh tên Phụ trách.
- Dòng phụ đầu panel tách thành dải có viền (Bàn giao) thay vì dòng chữ ngay dưới tiêu đề.
- Panel mở **trống ~1 s** khi bấm dòng Case lô (không khung xương, không tiêu đề) — mockup f2 / f3.
- Cột Lớp danh sách dính tên HV khi mã dài (#29).
- Chip **Khẩn cấp** không hiện ở hàng phạm vi khi không có việc khẩn (mockup luôn có) — cần PTA xác nhận ẩn khi 0 là được.
- Nhật ký: biểu tượng đồng hồ + "›" (việc tay, Thi thật, lưới) vs "˅" (Bàn giao) — hai kiểu.

## 4. Chưa bấm thử được (seed ngày 14/09 không có việc) — cần seed / ngày demo khác

Lịch MT (d3) · Phân công (d27) · Xét kỳ vọng sau lên FT (d27a) · Khai bậc / Xác nhận cấp bậc HV cũ · Bàn giao · Đổi GV + Nhận thông tin · Đổi GV · Báo cáo PH quá hạn nhắc Head (R2) · Xác nhận Case Speaking chấm chéo (d4a) · Chọn PA / Thêm PA tay. Đề xuất: pha 2 mỗi PR tự thêm seed cho đúng loại việc của màn (hoặc PTA chọn chạy demo ngày 30/11 như mockup). Báo cáo PH: chưa có HV nháp → chưa kiểm viền vàng / ✓.

## 5. Lỗ hổng luật (xếp theo mức)

| # | Mức | Lỗ hổng | Thấy ở | Đề xuất (chờ chủ SP / PTA chốt) |
|---|---|---|---|---|
| L1 | chặn | Việc TVV không có người: Thi thật / Bước tiếp lớp không có TVV hiện "Chưa có người" — luật rơi Lead TVV → Head (N73 / N74) chỉ đang áp cho Trao đổi với PH | #36 | Mọi việc TVV (Thi thật, Bước tiếp, Bổ sung hồ sơ) cùng chuỗi rơi: TVV của HV → Lead TVV → Head; máy chủ kiểm "mọi việc có người" |
| L2 | cao | HV **bảo lưu / tạm dừng** vẫn nằm trong Bàn giao chuyển lớp (Phan Hà My CT "Tạm dừng học (bảo lưu) · xem lại W3 OCT"), GVCN vẫn phải nhận xét + chờ 4 môn GVBM, GVBM có việc "Bàn giao môn P · Phan Hà My CT" | #6, #2 | HV không có lớp đích → không sinh việc bàn giao môn; GVCN chỉ ghi một câu (hoặc bỏ hẳn) — chủ SP chọn |
| L3 | cao | **GVCN viết thay môn GVBM**: panel ghi "GVCN viết được" + nút Viết ở mọi môn; N80 nói việc mỗi người tách riêng, GVCN xác nhận KHÔNG thay phần GVBM. Chưa rõ GVCN viết môn thì việc của GVBM có xong không | #5 | Chốt một: (a) GVCN viết môn = xong việc GVBM (như N88 làm trên việc người khác, nhật ký ghi người viết) hoặc (b) GVCN không viết môn, chỉ thấy |
| L4 | cao | **Người chỉ xem** (CX, GĐCN…) thấy "Tất cả" 172 việc gồm chấm / Case / Bàn giao nhưng mở ra panel cũ "Chỉ X hoặc Head làm được" — N88 có nhưng phạm vi XEM nội dung học thuật của CX chưa ghi | #10 | CX xem nội dung (chỉ đọc) mọi việc trong phạm vi như QT (N126 ⑧), hay CX chỉ thấy dòng? |
| L5 | vừa | **Lô có Hoàn thành từng HV** (Trao đổi với PH · Chuyển lớp, Nhận thông tin): N74 một việc một HV + N105 nút Hoàn thành, mockup `bao-ph-lo` lại dùng "Lưu · HV tiếp ›" và không vẽ nút trạng thái từng HV | #13, #15 | Đề xuất: danh sách HV trái có ✓ = Hoàn thành từng HV; khối đầu bên phải là của HV đang chọn (một nút Hoàn thành); thêm "Hoàn thành cả n HV" ở chân khi kết quả giống nhau |
| L6 | vừa | **Hai nơi quản lý việc tay**: Công việc (Hoàn thành bật / tắt, N100) và "Bảng giao việc" (Trạng thái 5 mức, Tạm ngưng) cùng dữ liệu, hai luật | #19, #20 | Bỏ trang Bảng giao việc (Bảng vận hành N122 lo phần xem tổng) hoặc đổi nó theo N100 |
| L7 | vừa | Việc tay mang **"kỳ hạn" (Trong kỳ / Dài hạn)** và nhóm "Giáo viên / Tutor" — form Base N108 ⑥ không có "kỳ", mục Công việc không theo nhóm này | #17, #20 | Nhóm việc tay = mục trong Vận hành; "kỳ" bỏ hiển thị (dữ liệu giữ) |
| L8 | thấp | Thi thật = hai việc máy chủ (Cập nhật KQ thi thật + Chọn bước tiếp) — N109 ⑥ một dòng / một panel; một HV có thể hiện hai dòng khác chữ | #35 | Gộp ở danh sách theo HV (máy chủ giữ hai việc) |
| L9 | thấp | Speaking gộp nhiều tuần một dòng ("W1 JUL+") lấy hạn tuần sớm nhất → cả dòng đỏ / có thể > 30 ngày (N81) dù bài mới còn hạn | #30, #34 | Dòng tách theo tuần còn hạn, phần > 30 ngày theo N81 |

## 6. Gợi ý chia PR pha 2 (một màn một PR, chờ PTA)

1. **Bàn giao** (GVCN + môn + 375 + lối hồ sơ lớp + chỉ xem CX) — #1 #2 #5–#12 (chờ L2, L3, [XM] #12).
2. **Trao đổi với PH · Chuyển lớp + Nhận thông tin** — #3 #4 #13–#15 (chờ L5).
3. **Vận hành** (dòng Báo cáo PH, mục việc tay, panel việc tay, QT thấy việc tay) — #16–#20 (chờ L6, L7, [XM] #19).
4. **Case thân chung** (chữ thừa, ⋯, dòng danh sách) — #22–#28.
5. **Chấm + Speaking** — #30–#33 (+ kiểm #34 sau hàm đêm).
6. **Hồ sơ & lộ trình** (Thi thật, Chốt lộ trình, Bổ sung hồ sơ) — #35 #37–#40 (+ máy chủ L1 #36 có thể là PR logic nhỏ riêng).

Tốc độ + compute: không đề xuất nào thêm lượt gọi khi mở trang (đo lúc mở: Công việc 3–7 request API tuỳ vai; mở panel 2–7). #9 / #10 dùng lại panel Công việc — không thêm route.

## 7. Ảnh (đường tuyệt đối, scratchpad — không vào repo)

Ảnh web (mã `W-<tên>` trong bảng = tệp `<tên>-<bề rộng>.png`; tệp `.txt` cùng tên là chữ trên trang):

- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\anh\bangiao-gvcn-375-375.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\anh\bangiao-gvcn-head-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\anh\bangiao-gvcn-tu-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\anh\bangiao-gvcn-viet-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\anh\bangiao-mon-gvbm-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\anh\bpxl-hoso-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\anh\case-kq-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\anh\case-mini-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\anh\case-mota-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\anh\case-mota2-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\anh\case-pa-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\anh\cx-bangiao-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\anh\cx-luoi-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\anh\cx-tatca-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\anh\gv-bcph-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\anh\gv-case-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\anh\gv-case-375-375.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\anh\gv-cham-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\anh\gv-list-375-375.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\anh\gv-luoi-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\anh\gv-vh-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\anh\head-cham-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\anh\head-chot-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\anh\head-nhantin-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\anh\head-tatca-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\anh\head-vh-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\anh\head-vh-full-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\anh\head-viectay-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\anh\hshv-chau-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\anh\hshv-dai-kqpa-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\anh\hslop-bangiao-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\anh\hslop-fou22-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\anh\qt-bangiao-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\anh\qt-bcph-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\anh\qt-cham-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\anh\qt-hoso-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\anh\qt-tatca-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\anh\qt-thithat-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\anh\qt-vh-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\anh\qt-yt-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\anh\sp-list-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\anh\sp-panel-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\anh\tvv-bosung-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\anh\tvv-hoso-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\anh\tvv-tdph-375-375.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\anh\tvv-tdph-cl-1440.png`

Ảnh mockup v30 (mã `M-<mã mục lục>`):

- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\mk\mk-a3-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\mk\mk-a6-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\mk\mk-a8-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\mk\mk-b1-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\mk\mk-b2-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\mk\mk-b3-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\mk\mk-b5-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\mk\mk-b5a-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\mk\mk-b6-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\mk\mk-b7-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\mk\mk-d1-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\mk\mk-d14-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\mk\mk-d15-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\mk\mk-d17-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\mk\mk-d17-375.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\mk\mk-d18-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\mk\mk-d19-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\mk\mk-d2-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\mk\mk-d20-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\mk\mk-d20-375.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\mk\mk-d21-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\mk\mk-d21-375.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\mk\mk-d22-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\mk\mk-d22-375.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\mk\mk-d23-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\mk\mk-d24-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\mk\mk-d26-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\mk\mk-d27-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\mk\mk-d27a-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\mk\mk-d3-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\mk\mk-d4-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\mk\mk-d4a-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\mk\mk-d4b-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\mk\mk-d4c-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\mk\mk-d4d-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\mk\mk-d5-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\mk\mk-d5a-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\mk\mk-d5b-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\mk\mk-d5c-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\mk\mk-d6-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\mk\mk-f14-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\mk\mk-f9-1440.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\mk\mk-g1-375.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\mk\mk-g3-375.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\mk\mk-g6-375.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\mk\mk-g7-375.png`
- `C:\Users\Admin\AppData\Local\Temp\claude\028093824186b758\9e637838-c6c7-4386-ae4a-7d706e06335f\scratchpad\mk\mk-h1-1440.png`
