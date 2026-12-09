# Khớp / khác — Thẳng cột "Lớp của tôi" + "HV của tôi" (chủ SP 08/12 "siêu vẹo")

Màn: Công việc (khung phải) · vai GVCN, GVBM, TVV, Head. Mockup tham chiếu: `thiet-ke/v30/v30.js:189`, `v30.css` `.lct`.
Ảnh cặp (không commit): `*-hvl-moi-cn-{1440,1280,375}-sang`, `*-hvl-moi-cn-1440-toi` (Học viên & Lớp, Mọi chi nhánh); `scratchpad/anh/truoc-*` | `sau-*` — cv-gv / cv-gvbm / cv-tvv × 1440 sáng, 1440 tối, 1280, 375 sáng, 375 tối;
`*-lop-cua-toi-375-*`, `*-hv-cua-toi-375-*` (đã bấm sang khung ở 375).

## Cách làm
- **Một lưới cho cả bảng**: khung bọc là `grid` (rãnh cột), tiêu đề + mọi dòng là `subgrid` → mỗi cột rộng theo ô dài nhất CẢ bảng, mép mọi dòng trùng nhau.
  Trước: mỗi dòng một lưới `auto` riêng, tự co theo nội dung → cột trôi 4–54 px.
- Lớp của tôi: Lớp `max-content` · Dạy `minmax(0,1fr)` (không cắt — chật thì xuống dòng giữa các phần "GVCN ·" / "Tổng hợp", PTA 08/12) · Test `max-content` · Việc cần làm `max-content`.
  375 (container ≤ 419 px): dòng 1 Lớp · Dạy, dòng 2 Test, dòng 3 chip hàng ngang.
- HV của tôi: Học viên `1fr` · Trạng thái `max-content` · Việc 32 px (375, N153) / 44 px — rãnh cuối cộng 16 px đệm phải của dòng (đệm subgrid nằm trong rãnh mép).

## Lỗi → đã sửa (máy đo `scripts/do-thang-cot.mjs`, sáng 1440 + 375, tối 1440 + 1280)

| Khung | Lỗi trước | Sau |
|---|---|---|
| Lớp của tôi (GVCN, GVBM, Chấm GV) | cột Dạy lệch 25–28 px, cột Test lệch 23–54 px | thẳng (0 px) |
| Lớp của tôi | "GVCN · Tổng hợp" gãy giữa chữ (1440, 1280) | không cắt: xuống dòng gọn giữa "GVCN ·" và "Tổng hợp" (MB Pre FOU 03) |
| Lớp của tôi 375 | lớp ghép động `[@container…]` không sinh CSS → mỗi ô một dòng | 3 dòng gọn (Lớp · Dạy / Test / chip) |
| HV của tôi (TVV, Head) | cột Việc: tiêu đề lệch số 4 px (1440, 1280, 375) | thẳng mép phải |
| HV của tôi | cột Trạng thái `auto` mỗi dòng → chip lệch theo tên | chip thẳng mép trái mọi dòng, mọi nhóm lớp, "n HV khác" |
| HV của tôi 375 | (lỗi phát sinh khi đổi sang subgrid, bắt bằng phép kiểm mới) "Trạng thái" dính "Việc" | rãnh Việc cộng đệm, tiêu đề một dòng |

| Học viên & Lớp (đầu trang) | ô "Chi nhánh · Mọi chi nhánh" xuống hai dòng (1440, 1280) | một dòng: ô rộng theo chữ (tối thiểu 210 px); 375 bỏ nhãn "Chi nhánh" (giữ aria-label) |
| Học viên & Lớp (TVV) | ô TVV "Nguyễn Thu Hương (tôi)" bị cắt "…" | ô rộng theo chữ (tối thiểu 200 px) |
| Mọi ô chọn có tìm (`.oc`) | giá trị `.ten-hv` được phép xuống dòng trong ô | `.oc .da b` một dòng (`nowrap`, rút gọn khi thật hẹp) |

Tổng: trước 66 lỗi (19 ở hai khung) → sau 0 lỗi ngoài danh sách miễn. Công việc chỉ còn [XM] ô tab 375.

## Máy đo `scripts/do-thang-cot.mjs` (mới)
`THANG_COT_BASE=http://localhost:5611 node scripts/do-thang-cot.mjs [lọc màn] [--ra báo-cáo.md]` · `RONG=1440,375` · `GIAO_DIEN=sang|toi` · thoát 1 khi còn lỗi.
- (c) cột lệch > 1 px: hàng grid (cả subgrid — rãnh lấy từ lưới cha), hàng flex li / [role=row], `<table>`; so mép mực trái / phải / giữa.
- (d) chữ ngắn ≤ 20 ký tự gãy dòng; mã tuần gãy dòng.
- (t) chữ bị cắt / tràn, "…" không title, chữ ngắn ≤ 24 ký tự bị rút gọn "…" (lỗi dù có title), chữ hai ô cạnh nhau chồng nhau.
- (d) tính cả ô chọn (`.oc`, select, combobox, label). Màn mới `hvl-qt-moi-cn` (/hoc-vien?phamVi=tat-ca).
- (x) ✕ / ⋯ cùng danh sách lệch.
- Công việc: bấm mọi tab; 375 bấm thêm sang "Lớp / HV của tôi". Bỏ dấu › tuyệt đối ở lề phải (không phải ô). Chữ rút gọn chỉ tính phần thấy.
- Lỗi đã biết ngoài phạm vi: `scripts/mien-do.json` (`cong_cu: "thang-cot"`, mỗi dòng ghi PR sẽ gỡ).

## Thao tác trước → sau
Không đổi: bấm chip việc (mở tại chỗ), bấm số việc của em (mở việc gấp nhất), link tên lớp / tên HV, Tìm HV, "n HV khác", Báo cáo PH. Chỉ CSS / bố cục, không thêm request.

## Khác / [XM]
- ~~[XM] Ô tab Công việc 375~~ → đã sửa (nhánh `claude/tab-cv-375`, 09/12): ô tab < 420 px rộng theo chữ, một dòng, thiếu chỗ thì xuống hàng; cột Lớp 375 rộng theo mã dài nhất của mục (miễn `XM-O-TAB-375` nay chỉ cho lệch giữa hai thẻ mục); dòng Chuyển lớp có tên HV; chi tiết rỗng một tầng.
- Dạy "GVCN · Tổng hợp" ở 1440: khung 480 px không đủ cho 4 cột một dòng → rút gọn "…" + title (Test và chip giữ đủ).

- **CV-CT-CAT** (miễn): Công việc › Case & phương án (GVBM), dòng PA: ô Chi tiết (mô tả + Thêm PA + loại Case) cắt "Case · Pronunciation" 87–106 px — thuộc danh sách việc, PTA xếp PR.
- Ô Chi nhánh ở nhóm "Speaking CN khác" do #2742 sửa, không làm ở đây.

## Đề xuất PR sau (đã miễn trong `mien-do.json`, máy đo sẽ báo khi gỡ)
- **TC-HV** hồ sơ HV: đầu trang 375 cắt "· Lớp …", "n việc", tab; Hành trình / Kết quả Test xuống dòng 375.
- **TC-LOP** hồ sơ lớp: bảng HV 375 lệch 7–9 px, bảng Kỹ năng (Phân tích) lệch 24 px, tab Ý thức 375 cắt chữ.
- **TC-TEST** Lịch Test / Điểm theo lớp: cột Lớp lệch 3 px (1440), bảng điểm Kết quả 8 px, bảng 375 lệch 26–38 px.
