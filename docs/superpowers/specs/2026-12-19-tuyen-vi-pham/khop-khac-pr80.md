# PR-80 · không hộp nổi nào bị cắt (N285) — khớp / khác + bảng rà hộp

Nguồn: chủ SP 19/12 "Đừng có để bộ lọc hay BẤT KÌ BOX THÔNG TIN NÀO BỊ CLIPPED RA NGOÀI NHÉ" (ảnh Công việc: Head xem việc một GV, panel việc mở, bấm "Lọc · 1" → hộp bung trái, mất phần trái, chỉ còn "Bỏ lọc").
Luật: N285 (plan.md 1.6). Mức bấm thử: ② GỌN (chỉ đổi hiển thị một hộp + thành phần chung).

## Gốc lỗi

- Hộp Lọc Công việc (`HoTroHocVienTab.tsx`) là `div absolute` tự vẽ trong `<main overflow-y-auto>`, không qua thành phần hộp nổi chung.
  - Bản chủ SP chụp (trước PR-65): `absolute right-0` (canh mép phải nút Lọc) → nút Lọc ở x ≈ 228, hộp 360 px → lệch **−37 px** ngoài mép trái (đo: thấy 90 %; panel rộng hơn / màn hẹp hơn thì mất nhiều hơn).
  - Bản main (PR-65 đổi `left-0`): hết lệch trái, nhưng vẫn không lật / dời khi sát mép; màn thấp `<main>` cắt đáy (đo 1280 × 640: thấy 83 %, "Bỏ lọc" ra ngoài).
- Thành phần chung `NoiTren` (portal + `fixed` + ép vào màn, lật lên / thấp lại + cuộn trong) đã có từ SUA-2211-A; hộp Lọc không dùng nó.

## Sửa (chỗ chung)

| Thành phần | Trước | Sau |
|---|---|---|
| `web/src/ui/viTriNoi.ts` (mới) | phép tính vị trí nằm trong hook `useViTriNoi` | hàm thuần `viTriNoi` (không React) — `NoiTren` gọi, phép kiểm đo ở 1440 / 1280. Phép tính GIỮ NGUYÊN. |
| `web/src/ui/NoiTren.tsx` | z cố định 80 | thêm `z` (mặc định 80, mọi nơi gọi cũ không đổi) — hộp to chứa hộp con `HopNeo` (z 60) đặt thấp hơn |
| Hộp Lọc Công việc | `div absolute left-0` trong trang | `NoiTren` (z 55: trên panel việc z-50, dưới Chọn người z-60). Esc từng lớp + focus đầu hộp dùng ref thân hộp (`hopLocDs`) vì thân hộp ở portal. |
| Hộp Lọc: bề rộng (bấm thử ở máy 20/12) | khoá 360 px — GV 3 chi nhánh: hàng Chi nhánh lòi ra ngoài hộp ~105 px ở mọi cỡ màn; màn cao 640: thanh cuộn ngang, "Tất cả" mất mép phải | `w-max min-w-[360px] overflow-x-hidden`: rộng theo nội dung, không thanh cuộn ngang, 11 vai đo không tràn |
| Thanh đầu: chuông, Tài khoản, ô tìm (bấm thử ở máy 20/12) | đang mở Hướng dẫn mà bấm → hộp bung ra nằm DƯỚI panel Hướng dẫn, bị che 89–100 % | mở một trong ba thì Hướng dẫn tự đóng (chiều ngược lại đã có sẵn); con trỏ vẫn ở ô tìm |
| Hộp hỏi "Xoá Case" trong panel việc (bấm thử ở máy 20/12) | hộp mở ở cuối thân panel mà không cuộn tới: bấm từ ⋯ thì thấy 0 % (màn không đổi gì), bấm nút cuối thân thì chân panel che nửa | vừa mở là cuộn vào giữa tầm nhìn: 100 % (Head, QT; 1440, 1280) |

Thao tác TRƯỚC → SAU (K11): giữ đủ — mở / đóng nút Lọc, bấm ngoài đóng, bấm trong (cả Chọn người, danh sách lớp) không đóng, Esc đóng Chọn người trước rồi mới đóng Lọc, "Bỏ lọc", số "n việc khớp". Không đổi bố cục, màu, phông, chữ; không thêm request.

## Bảng rà hộp (Playwright trên bản chép seed, 1440 × 900 và 1280 × 900; Lọc thêm 1280 × 640)

"Cắt" = phần hộp ra ngoài màn hoặc bị khung cha `overflow` che (đo diện tích thấy được). Rà tự động: bấm mọi nút có hộp bung (`aria-haspopup` / `aria-expanded`) trên từng trang, đo mọi `dialog / listbox / menu / tooltip / alert / [data-noi-tren]` mới hiện.

| Hộp | Trang | Trước | Sau |
|---|---|---|---|
| **Lọc · n** (panel mở / màn < 1400) | Công việc (Head xem một GV, GV) | **CẮT** — bản cũ lệch trái −37 px (90 %); main: 1280 × 640 cắt đáy (83 %) | không cắt (100 %; 640: thấp lại + cuộn trong) |
| Chọn người (mở từ trong hộp Lọc) | Công việc | không cắt | không cắt, nằm TRÊN hộp Lọc (đo điểm giữa) |
| Chọn người xem (Trần Ngọc Hà ▾, hàng lọc đủ) | Công việc | không cắt | không cắt |
| Đọc danh sách (chú giải) | Công việc | không cắt | không cắt |
| Báo cáo PH · n lớp mở | Công việc | không cắt | không cắt |
| Menu "+ Task" | Công việc, Tổng quan, hồ sơ HV | không cắt | không cắt |
| ⋯ Thao tác khác (`MenuDong`) | Học viên, hồ sơ HV, Quản trị (cuối dòng, mép phải) | không cắt | không cắt |
| Đổi vai trò / Đổi kỹ năng tại dòng (`HopNeo`) | Quản trị | không cắt | không cắt |
| Lịch `ONgay` (Mở lịch) | Phân tích | không cắt | không cắt |
| Chọn tuần (W3 SEP) | Test | không cắt | không cắt |
| Nhập điểm L / R / W tại ô | Test | không cắt | không cắt |
| "+ MT", Luật xếp lịch Test (`NutLuat`) | Test › Kế hoạch | không cắt | không cắt |
| "?" cạnh bảng (Cách đọc bảng MT, Tiến độ là gì), chip MT1 / MT2 | hồ sơ HV | không cắt | không cắt |
| Gợi ý tìm (Ctrl K) | thanh đầu | không cắt | không cắt |
| Chuông, Nhắc việc | thanh đầu | không cắt | không cắt |
| Tài khoản | thanh đầu | không cắt | không cắt (miễn phép kiểm tĩnh: neo mép phải thanh đầu, thanh không cuộn) |
| Nút "?" Hướng dẫn | thanh đầu | panel toàn cao (`KhungPanel`), không phải hộp nổi | như trước |
| Hộp xác nhận (`ConfirmDialog`) / Hoàn tác (`Toast`) | mọi trang | không cắt | không cắt (đo ở máy, bảng dưới) |
| Hộp nhỏ dưới nút (Giao việc, Nhắc người, hộp lý do…), chip có danh sách | Công việc, panel việc, lớp | không cắt | không cắt (đo ở máy, bảng dưới) |
| `ChonPhuTrach.tsx` (danh sách `absolute`) | — không nơi nào gọi | mã chết | để nguyên → Việc để sau |
| Hộp rê tên vi phạm (`HopVp`, `BangLan.tsx`) | — `KhoiLan` / `DongLan` không nơi nào gọi | mã chết, không mở được | để nguyên |

Tổng rà tự động: 14 trang × 2 bề rộng, ~200 hộp đo — sau sửa 0 hộp bị cắt.

## Phép kiểm mới (`scripts/kiem-hop-neo.mjs`, trong `npm run check`)

1. Tĩnh: không thẻ `role="dialog|listbox|menu"` nào tự vẽ `absolute` trong trang (ngoại lệ ghi lý do: menu Tài khoản thanh đầu). Trước: **đỏ** `HoTroHocVienTab.tsx:1052`. Sau: ok.
2. Hình học `viTriNoi` ở 1440 × 900, 1280 × 900, 1280 × 640: ô neo sát mép trái / phải / đáy / dưới thanh đầu, hộp 220 → 460 px (360 = Lọc), canh trái / phải → hộp trọn trong màn (cách mép ≥ 8, không đè thanh đầu, đáy trên đáy màn). Thử phép tính kiểu cũ "canh mép phải nút" → **đỏ** (left −117…). Sau: ok.

## Harden / adapt (impeccable, phạm vi PR)

- Màn thấp: hộp Lọc thấp lại + cuộn trong (1280 × 640). Nhiều bộ lọc (Phạm vi, GV, Lớp, Trạng thái, Khẩn, Chi nhánh): cùng luật.
- Hộp con (Chọn người, danh sách lớp) đúng lớp trên; bấm trong không đóng; bấm ngoài đóng; Esc từng lớp với Chọn người (ô Lớp: Esc đóng luôn hộp Lọc — có sẵn trên main, không sửa trong PR này).
- 1440 / 1280 đã đo; 375 không yêu cầu (chủ SP 16/12) — hộp vẫn giữ `max-width: 100vw − 16px`.
- Lỗi có sẵn (main cũng vậy, ghi Việc để sau): Esc đóng hộp Lọc → focus về `body` thay vì nút Lọc.

## Đo ở máy 20/12 (bản chép dữ liệu thật, nền tối, cao 900)

Số = phần hộp thấy được (trong màn, không bị khung cha cắt) / phần bị thứ khác đè. Vai GV · Head · QT, trừ khi ghi khác.

| Hộp | Vai | 1440 | 1280 | Kết quả |
|---|---|---|---|---|
| Lọc · n (Head xem một GV, panel mở) | Head | 100 / 0 | 100 / 0 (cao 640: main 74, sau sửa 100 + cuộn trong) | đạt |
| Lọc, bề rộng theo nội dung | 11 vai | không tràn | không tràn | **đã sửa** |
| Chọn người, danh sách Lớp trong hộp Lọc | Head | 100 / 0 | 100 / 0 | đạt |
| Thông báo, Tài khoản, ô tìm khi Hướng dẫn đang mở | GV · Head · QT | main bị che 89–100; sau 100 / 0 | như 1440 | **đã sửa** |
| Hộp hỏi Xoá Case (từ ⋯ / nút cuối thân) | Head · QT | main 0 / 55; sau 100 / 0 | main 0 / 45; sau 100 / 0 | **đã sửa** |
| Hộp xác nhận chung (`ConfirmDialog`) | GV · Head · QT | 100 / 0 | 100 / 0 | đạt |
| Hoàn tác (`Toast`) | GV · Head · QT | 100 / 0 | 100 / 0 (GV: chưa kịp hiện lúc đo) | đạt |
| + Giao việc: khung, Phụ trách, Người theo dõi, Liên quan | GV · Head · QT | 100 / 0 | 100 / 0 | đạt |
| Panel việc: ⋯, Đổi người phụ trách, Theo dõi, Mở lịch, danh sách Tutor, Đổi | GV · Head · QT | 100 / 0 | 100 / 0 | đạt |
| Gõ @ nhắc người, menu ⋯ bình luận | GV · Head · QT | 100 / 0 | 100 / 0 | đạt |
| Bỏ việc…, Dừng việc…, Dời lịch, Thao tác khác · MT | Head (Bỏ việc: cả QT) | 100 / 0 | 100 / 0 | đạt |
| Đề nghị hạn mới (người nhận việc giao tay) | 6 người nhận | 100 / 0 | 100 / 0 | đạt |
| Tooltip điểm, "?", chip có danh sách trên mọi trang | GV · Head · QT | 100 / 0 | 100 / 0 | đạt |

Quét tự động mọi trang trong menu: 1.776 lượt hộp; bấm mọi nút trong panel việc (GV 12, Head 30, QT 30 việc mỗi cỡ màn): 535 lượt hộp. Không lỗi trang. Ảnh duyệt ở scratchpad của session bấm thử, không commit.
