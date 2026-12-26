# Khớp, khác: 40b PR 2, Vi phạm bốn tầng (Hồ sơ Lớp, Hồ sơ HV)

Khung duyệt: `thiet-ke/v75` màn 7 "Vi phạm cả lớp" (GVCN, GV, TVV, Head) và màn 6 "HV không SOS, có vi phạm". Mã khung: `thiet-ke/v75/y/b-2-vi-pham.js`, `b-0-chung.css`. Ảnh ở scratchpad, đường dẫn trong `ban-giao-40b-2.md`.

## 1. Khung → thành phần → ảnh

| Khung | Thành phần web | Ảnh web | Kết quả |
|---|---|---|---|
| Tầng 1 Cần xử lý: chữ to, viền đậm, một HV một dòng, bậc → bậc kế, câu đỏ, nút | `TangVp chinh`, `DongCan`, `NutCan`, `cauPhai` (`TangViPham.tsx`) | `w-gvcn-1440-toi`, `w-gvcn-1280-toi` | KHỚP |
| Tầng 1 người chỉ xem: không cột nút, Hạn sát mép phải | `DauCan xem`, lưới `[data-xem]` | `w-gv-1440-toi`, `w-tvv-1440-toi` | KHỚP |
| Tầng 2 Đang chờ: lần xử lý, bước, người, hạn; đã ghi nhận chữ mờ ở cuối | `DongDangCho`, `BuocGon` | `w-gvcn-1440-toi`, `w-head-1440-sang` | KHỚP, thêm dòng "Chờ GV sửa" |
| Tầng 3 Bậc của HV, "n HV chưa có bậc" | `veBac` (`ClassYThucCard.tsx`) | `w-gvcn-1440-toi`, `b-chon` | KHÁC: gập sẵn, có mũi mở từng dòng |
| Tầng 4 Lịch sử: lọc nhóm, 10 dòng rồi Xem thêm, Khôi phục / Xử lý tại dòng | `LichSuVp`, `DsLichSu`, `NutDongLs`, `nutLichSu` | `w-gvcn-1440-toi`, `w-hv-rut` | KHỚP |
| Thanh: Tất cả · Việc của tôi / Tôi ghi · Tìm HV · Khai cấp bậc · + Vi phạm | `ClassYThucCard.tsx` | `w-gvcn-1440-toi`, `w-gv-1440-toi` | KHỚP |
| Hồ sơ HV: Khai cấp bậc, + Vi phạm ở phải; Bậc và thang; Cần xử lý một dòng mỗi vi phạm | `StudentYThucSection.tsx` | `w-hv-huy`, `w-hv-an` | KHỚP |
| Hai tab "Ý thức - Vi phạm", "Tình hình học tập - SOS" ở đầu hồ sơ, đầu hồ sơ mới, khối Công việc bên trái | chưa làm | | BỎ ở PR này: thuộc 41c, 42b, 43a. Giữ hai tab con đang có |

## 2. Thao tác TRƯỚC → SAU

| Trước | Sau | |
|---|---|---|
| Lớp: "Chờ xử lý" · "Vi phạm đang chờ" · "Các HV khác" · lịch sử trong từng HV | Cần xử lý · Đang chờ · Bậc của HV · Lịch sử cả lớp | ĐỔI |
| HV: "Cấp bậc" cạnh "Vi phạm đang chờ", rồi "Lịch sử vi phạm" | Bậc · Cần xử lý · Đang chờ · Lịch sử | ĐỔI |
| Chỉ ghi nhận, Hoàn tác | Nút ở dòng Cần xử lý; nay có cả ở Hồ sơ HV | GIỮ, thêm |
| Xử lý (tích sẵn cả cụm; bắt buộc thì gồm mục đã ghi nhận trong 2 tuần) | Như cũ | GIỮ |
| Bấm dòng chờ xử lý: mở việc của mình, hoặc khung Xử lý | Như cũ, Enter / Space chạy | GIỮ |
| Bấm tên vi phạm: hộp Sửa · Xoá · Trả lại · tệp · Dịch · Lần xử lý | Như cũ, ở cả bốn tầng | GIỮ |
| Vi phạm của một lần hiện sẵn dưới dòng lần | Bấm "n vi phạm" thì bung | ĐỔI (theo khung) |
| Bấm bậc hoặc bước đang chờ: mở lần xử lý, mở việc | Như cũ | GIỮ |
| Head: Từ chối… · Duyệt · Duyệt thu hồi ngay dưới dòng | Như cũ | GIỮ |
| Bấm chip bậc: thang, "Lịch sử của HV ›", Xác nhận / sửa cấp bậc | Chip ở hai tầng đầu như cũ; ở tầng Bậc thì bấm dòng, thang và lịch sử mở ngay dưới | GIỮ |
| ⋯ › Xác nhận / sửa cấp bậc | Nút "Khai cấp bậc" trên thanh | ĐỔI CHỖ |
| ⋯ › Chọn nhiều | Nút ở đầu tầng Bậc; ô chọn có ở cả HV chưa có bậc | ĐỔI CHỖ |
| Lịch sử từng HV: mở hộp mới Xử lý được mục đã ghi nhận | Nút Xử lý ngay ở dòng; trong hộp vẫn còn | THÊM |
| Khôi phục: lần thu hồi, vi phạm máy rút, vi phạm đã xoá (Hồ sơ HV) | Ở cột cuối của Lịch sử | GIỮ |
| Lọc "Việc của tôi" | GV bộ môn: "Tôi ghi" theo người ghi; người khác như cũ, ẩn Bậc và Lịch sử | ĐỔI |
| Tìm HV phải gõ đúng dấu | Bỏ dấu, lọc cả bốn tầng, tự mở tầng Bậc | THÊM |
| Lọc nhóm vi phạm chỉ ở Hồ sơ HV | Cả hai hồ sơ; lần xử lý lọc theo các vi phạm của nó | THÊM |
| Lọc Tất cả / Vi phạm / Nhắc nhở (Hồ sơ HV) | Chỉ hiện khi HV còn nhắc nhở cũ | ĐỔI (N479) |
| Tuyến bung ngay dưới dòng (Hồ sơ HV) | Như cũ, cả dòng Cần xử lý khi có việc đang mở | GIỮ |
| "Ghi kết quả" cho Head khi HV chưa có TVV | "Gán TVV"; chi nhánh không có TVV thì vẫn "Ghi kết quả" | ĐỔI (N487 ⑥) |
| Link `hv`, `mo`, `xl`, `em`, `sub`, `vp` | Như cũ; HV không ở hai tầng đầu thì mở tầng Bậc rồi cuộn tới | GIỮ |
| Câu "Thêm 1 vi phạm… → phải xử lý" ở dòng lớp | Khung không vẽ | BỎ [XM] |
| "3 vi phạm trong 2 tuần — phải xử lý" | "3 vi phạm trong 2 tuần, phải xử lý", mọi nơi | ĐỔI CHỮ |

## 3. Khác khung

1. Tầng Bậc **gập sẵn** (kế hoạch 40b), khung vẽ mở. Đầu tầng gập được có mũi mở như T7.
2. Dòng "Đã ghi nhận" của Head, GĐCN, Admin vẫn có nút **Xử lý**; khung chỉ vẽ cho GVCN. Bỏ đi là mất thao tác đang có (K11).
3. Head duyệt: hai nút ở hàng dưới dòng như web đang có; khung không vẽ nút.
4. HV chưa có TVV: khung vẽ ô "Chọn TVV" ngay trong dòng của lớp (đè lên chữ). Web: bấm tên bước thì mở việc có ô chọn; ở Hồ sơ HV có nút "Gán TVV".
5. Tên vi phạm dài và tên HV xuống dòng, không cắt "…" (N55, K9).
6. Lịch sử có thêm dòng nhỏ: người xử lý, lý do, đã báo PH, kết quả họp, số tệp (khung chỉ có bậc).
7. Vi phạm đã xoá không ở Lịch sử lớp (PTA 26/12 ④); khung có vẽ.
8. Số cạnh tab "Vi phạm" của lớp là số HV ở cả hai tầng đầu như trước; khung chỉ tính Cần xử lý.
9. Bậc kế trên thang của HV vẫn tô màu nhấn như cũ; khung để xám.
