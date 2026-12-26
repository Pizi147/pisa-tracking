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

# Đợt 39b-2 · Kết quả PA · khớp / khác khung v75

Khung: `thiet-ke/v75/` màn 4 (Case, kết quả từng kỳ, kết quả cuối). Ảnh cặp nằm ở máy của phiên, không commit.

## Truy vết khung → thành phần → ảnh

| Khung | Thành phần | Ảnh | Kết quả |
|---|---|---|---|
| Thứ tự ô: Tiến triển, Nhận xét, Bài đã làm, Quyết định, Ngày ghi | `CapNhatTuan.tsx` | G1 | KHỚP |
| Nhận xét điền sẵn hai nhãn, xoá hết thì có "Lấy lại mẫu" | `OMau.tsx` | G1 | KHỚP |
| Quyết định hai nút, không chọn sẵn | `CapNhatTuan.tsx` | G1 | KHỚP |
| Tiếp tục mở "Hướng cải thiện" kèm mã kỳ tới | `CapNhatTuan.tsx` | G2 | KHỚP |
| Điều chỉnh mở ba cách, không chọn sẵn | `CapNhatTuan.tsx`, `FormPa.tsx` | G3 | KHỚP |
| Lần cuối: Kết thúc Case (chọn sẵn), Tiếp tục theo dõi | `CapNhatTuan.tsx` | G4 | KHỚP |
| Chân: "Còn thiếu: …", Lưu nháp, nút lưu đổi chữ theo lựa chọn | `CapNhatTuan.tsx` | G1 đến G4 | KHỚP từ 39b-5, trừ nút mờ (dưới) |
| Kết luận ghi "Chọn ở kết quả cuối" khi form cuối đang mở | `CasePanel.tsx` | G4 | KHỚP |
| Kỳ đã ghi có Nội dung PA của kỳ đó | `CasePanel.tsx` | G2 | KHỚP |
| Thẻ PA đang chờ Head duyệt kết thúc | `CasePanel.tsx` | G3 | KHỚP |
| Tên PA "Khác" ở dòng việc | `mywork.ts`, `PaDangChay.tsx` | cv-t, cv-s | KHỚP |
| Không vẽ: số buổi, người dạy, dòng Tutor, Mini Test, HV vắng | `CapNhatTuan.tsx` | G1 | GIỮ |
| Ô "Lưu xong thì hoàn thành Case", ô Ngày kết thúc, "Sửa PA này" | – | – | BỎ (N494) |

## Khác khung

| Chỗ | Khung | Web | Vì sao |
|---|---|---|---|
| Nút lưu khi còn thiếu | mờ | bấm được, đưa tới ô thiếu đầu tiên | cách đang dùng ở mọi form, người bàn phím dễ tìm ô thiếu |
| "Còn thiếu: …" dài | luôn đủ chữ | cùng hàng nút, dài quá thì cắt, rê chuột thấy đủ | giữ các nút một hàng ở 1280 |
| Chân | không có "Việc tiếp ›" | có | thao tác đang có (K11) |
| Kết luận khi chưa tới lúc | chỉ một dòng chữ | dòng chữ và nút Hoàn thành Case | nút này đang bấm được sớm |
| Loại PA mới | bốn loại | thêm Hỗ trợ học thuật, đủ thì xuống hàng hai | loại đang dùng |
| Thanh soạn | có kẹp giấy | không | ô soạn chung chưa gắn tệp; tệp ở Bằng chứng |
| Rút thẻ Kết thúc PA | GVCN rút được | chỉ người gửi | máy chủ đang giữ luật này cho mọi thẻ |
| PA mới | có dòng "Chạy tới …" | không hiện | PA mới không có mốc cố định trước khi lưu |
| Head ở PA quy chế | một nút Thay PA | thêm "Đề xuất PA khác…" | giữ thao tác đang có (K11) |

## Sửa cho khớp khung (39b-5)

| Khung | Trước 39b-5 | Nay |
|---|---|---|
| Tiến triển năm mức một hàng | rơi hai hàng | một hàng ở 1440 và 1280 |
| Nhãn ô 14 đậm | lẫn 13 và 14 | như khung |
| Nhận xét, Mô tả Case, Nội dung PA mới có B / I / U, ví dụ mờ | ô chữ thường | như khung; chữ cũ vẫn đọc, sửa được |
| Phương án mới một hộp chọn | hàng nút, "cần Head duyệt" ở từng nút | một hộp; "Cần Head duyệt" chỉ hiện khi chọn loại cần duyệt |
| Nội dung PA là bảng Tập trung / Lưu ý | một đoạn chữ | bảng; chữ cũ không nhãn thì một ô |
| Kỳ và điểm một dòng | khối Điểm riêng, hạn lặp | một dòng; hạn chỉ ở đầu thẻ |
| Kỳ đã ghi nằm trong thẻ PA | chỉ ở Lịch sử | bảng trong thẻ có Lý do, ba kỳ gần nhất, "Xem thêm n"; Lịch sử vẫn còn |
| Khung không vẽ: Sửa, Xoá, người ghi, ngày ghi của từng kỳ | ở Lịch sử, dòng Kết quả | GIỮ, nằm ở đầu và cuối bảng kỳ |

## Thao tác TRƯỚC → SAU

| Thao tác | Trước | Sau |
|---|---|---|
| Giữ PA | Giữ nguyên, chọn sẵn | Tiếp tục, tự chọn, ghi Hướng cải thiện |
| Đổi nội dung PA khi ghi kết quả | Điều chỉnh › Sửa PA này, có lý do | gõ thẳng ở Hướng cải thiện, không hỏi lý do; kỳ cũ giữ nội dung cũ |
| Đổi số buổi, người dạy của PA | Điều chỉnh › Sửa PA này, hoặc thẻ PA | thẻ PA |
| Thay PA | trong Điều chỉnh | như cũ, không bày lại loại đang chạy |
| Xin hỗ trợ Head | trong Điều chỉnh | như cũ |
| Kết thúc PA | nút riêng, GV tự kết thúc, chọn ngày | trong Điều chỉnh, ghi lý do, Head duyệt; Head bấm thì kết thúc ngay |
| Kết thúc sớm… ở thẻ PA | GV, GVCN tự kết thúc | thành thẻ chờ Head; Head bấm thì kết thúc ngay |
| Kết thúc Case ở lần cuối | tích ô, web lưu hai lần | một nút, lưu một lần |
| Theo dõi tiếp sau lần cuối | thêm PA bằng tay sau khi lưu | chọn Tiếp tục theo dõi, sửa Mô tả, chọn PA, lưu một lần |
| Hoàn tác lần sửa | chỉ vài trường hợp | mọi lần sửa, trong 15 phút, người vừa sửa |
| Xoá kết quả đã Thay PA | bị chặn | xoá được, PA mới chưa có kết quả vào Thùng rác cùng |
| + Thêm PA ngay trong form PA quy chế | có | bỏ ở form; nút + PA của Case còn |
