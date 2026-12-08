# N171 · Trao đổi với PH theo lô + lẻ — khớp / khác mockup v35

Mockup: `thiet-ke/v35/bao-ph-lo.html` (p1–p8 · c1–c2 · l1–l3 · r1 · k1–k5), ghi chú `thiet-ke/v35/bao-ph-lo-ghi-chu.md` (chủ SP duyệt 08/12, N171 ⑧–⑫, XM-1…4).
Code: `web/src/modules/congViec/PanelBaoPhNhieu.tsx` (lô) · `KhoiEmBaoPh.tsx` (khối một em, dùng chung lô + lẻ) · `PanelBaoPhTvv.tsx` (lẻ, đường `moi`) ·
máy chủ `GET /y-thuc/bao-ph-lo` (thêm mô tả có cấu trúc + trạng thái giao việc của từng em, cùng đường, không đường mới) · `POST /giao-viec/bao_ph/:id/hoan-thanh` nhận `ngay`.

## Bảng truy vết khung → thành phần → ảnh

| Khung | Ý | Thành phần web | Ảnh | Kết luận |
|---|---|---|---|---|
| p1 · c1 | Tiêu đề nói rõ việc ("Gọi PH báo kết quả Progress · 3 HV" / "Báo PH chuyển lớp · A → B · 5 HV") | `PanelBaoPhNhieu` tiêu đề | lo-1440 · cl-1440 | KHỚP |
| p1 | Đầu panel một lần: n/N đã báo · Phụ trách · Hạn · Theo dõi | `KhoiGiaoViec` (`sauHan` "· n HV khác") | lo-1440 | KHỚP |
| p1 · p4 · p6 | Dòng em gọn: dấu ○ / nháp / ✓ (dấu + chữ) · tên · n/4 môn đạt · chip môn trượt | `DauEmBaoPh` + dòng `lo-hv` | lo-1440 · lo-375 | KHỚP |
| p1 · c2 · k2 | Mô tả theo khung SOS: câu đầu + mục nhãn đậm mỗi dòng | `ThanEmBaoPh` › Mô tả (`ChuNhe`) | lo-1440 | KHỚP |
| p3 | Nhận xét GV gập 2 dòng + Xem thêm / Thu gọn | `ThanEmBaoPh` | lo-1440 | KHỚP |
| p8 (⑧) | Dịch cạnh từng nhận xét, Xem bản gốc | `ChuDich` sẵn có | lo-1440 | KHỚP |
| c2 · l3 (⑨) | Chuyển lớp: Thực trạng · Lớp mới · Vào lớp · GVCN lớp mới, không Lịch học | mô tả máy chủ `phoiHop.ts` | cl-1440 | KHỚP |
| mọi khung (⑩) | Không khối Phụ huynh | — | mọi ảnh | KHỚP (BỎ khối cũ) |
| l1 · l2 · l3 (⑪) | Việc lẻ: Mô tả + Kết quả + Ngày gọi + Xong, Tuyến · Nhật ký › mở đúng panel (‹ về lô) | `PanelBaoPhTvv` đường `moi` + `quayLai` | le-1440 | KHỚP |
| p1 / l1 (⑫) | Bấm ○ = Xong, bấm ✓ = Mở lại, cùng điều kiện + Hoàn tác | `DauEmBaoPh` là nút | lo-1440 · le-1440 | KHỚP |
| p2 · p5 · p7 | Ô kết quả rời là lưu: Nháp / Đang lưu… / ✓ Đã lưu / lỗi giữ chữ + Thử lại | `OChu` sẵn có | lo-1440 | KHỚP |
| p4 · k3 | Xong → toast Hoàn tác, em chưa xong kế tự mở | `PanelBaoPhNhieu` | — (bấm thử) | KHỚP |
| p6 | Đủ lô → "✓ Đã báo cả lô" + Việc tiếp › | chân panel | — (bấm thử) | KHỚP |
| r1 | Chỉ đọc (GVCN): ô kết quả là chữ, không Xong / Mở lại / Bỏ việc, chân "Chỉ xem · {Phụ trách} hoặc Head làm" | cờ máy chủ `coThe`; `chiXemBaoPh` (người xem HV / người theo dõi) được nhận khối em | chi-doc-1440 | KHỚP (sửa lỗi: trước đó GVCN mở panel lẻ nhận `{}`, khối em xoay mãi) |
| p1 dòng 2 | "Progress W.. · HV chưa đạt kỳ vọng" dưới tiêu đề lô | `luot` + `chuaDat` trong mô tả đã tải (cùng chữ câu đầu, không request / câu thêm); lượt khác nhau → chữ nguồn; chuyển lớp → "vào W.."; mỗi cụm không ngắt (375) | lo-1440 · lo-375 | KHỚP (PTA chốt 09/12) — chữ lượt theo dữ liệu ("Progress Test · W2 SEP") |
| l1 | Ô Trạng thái việc lẻ | `nut-ht` chung (viền nét đứt) như mọi việc | le-1440 | KHÁC — một nút Hoàn thành một kiểu (khung việc một kiểu 01/12) |
| l1 | Tên HV trong tiêu đề | tiêu đề "Gọi PH báo {bậc}" / "Báo PH chuyển lớp · A → B", tên HV dòng 2 (link hồ sơ) | le-1440 | KHỚP ý, tên ở dòng 2 để giữ link hồ sơ |
| k5 (375) | Phụ trách / Theo dõi / Hạn một hàng | xếp dọc theo `KhoiGiaoViec` chung | lo-375 | KHÁC — cùng khối với mọi panel việc |
| p8 | Nút Dịch | chỉ hiện khi máy chủ bật `dichBat` (máy local tắt); ảnh dùng nhận xét giả lập qua route | lo-1440 | KHỚP (điều kiện bật) |
| k1 – k5 | 1280 · 375 | CSS `lo-*` | lo-1280 · lo-375 | KHỚP |
| (cũ) | ⓘ cạnh ✕ | — | — | BỎ (L15) |
| p1 | ⋯ đầu panel lô: Sửa nội dung · Lịch sử | khối **Nhật ký** gập cuối lô (`dongLichSuGiao`: đổi người / hạn / theo dõi, Xong / Mở lại), cùng kiểu panel lẻ | lo-1440 (gập, dưới em cuối) | BỎ ⋯ (PTA chốt 09/12): ⋯ chỉ còn một mục (luật không ⋯ một mục); Mô tả do máy sinh, không có "Sửa nội dung" |

## Thao tác TRƯỚC → SAU

| Trước | Sau | Lý do |
|---|---|---|
| Bảng em có cột Học viên · Tuyến · Máy điền sẵn; nút Ghi / Đóng từng dòng | Bấm cả dòng em để mở / gập | Một danh sách một kiểu mở |
| Nhận xét GV chỉ đọc bản gốc | Dịch / Xem bản gốc từng nhận xét | N171 ⑧ |
| Khối Phụ huynh (tên, số) trong khay em | Bỏ | N171 ⑩ |
| Phụ trách · Hạn · Theo dõi lặp từng em | Một lần ở đầu lô; đổi áp mọi em CHƯA xong; hạn khác nhau → hạn sớm nhất + "· n HV khác" | XM-1 |
| Khay em: Tuyến + Việc con | Link Tuyến · Nhật ký › mở panel lẻ của em, ‹ về lô đúng em | N171 ⑪ |
| Lẻ: radio Kết quả + Nội dung + Ngày + Lưu | Ô Kết quả (lưu khi rời ô) + Ngày gọi + Xong · đã báo PH | Một nút làm đúng việc, không mất chữ |
| "Máy điền sẵn" + "Mô tả việc chính" gộp một khối dài | Mô tả khung SOS, mỗi mục một dòng | Chủ SP 08/12 |
| Không có nút Hoàn thành từng em | Dấu ○ / nút Xong; ✓ / Mở lại; Hoàn tác | N171 ⑫ |
| ⋯ › Bỏ việc… | Link Bỏ việc… ở hàng cuối của em → hộp nổi lý do (N168) | Không ⋯ một mục; N168 |
| Em đã lưu rời danh sách lần tải sau | Em ở lại với ✓ | Thấy tiến độ cả lô |
| Hoàn thành chung của lô | Không — đủ ✓ cả lô là xong ("n/N đã báo") | XM-2 |

Không mất thao tác nào: Việc tiếp ›, Bỏ việc, Trả lại (lô vi phạm, ngoài phạm vi) giữ nguyên; panel lẻ giữ ⋯ Sửa nội dung · Lịch sử như cũ.

## Quyết định ghi lại (đã hỏi / theo đề xuất trong kế hoạch)
- (a) Lô Chuyển lớp + Final gộp: dòng gọn theo **chuyển lớp** (tuần vào lớp mới) — c1 vẽ vậy.
- (b) **Ngày gọi** lưu khi bấm Xong (không lưu riêng khi đổi ngày) — không thêm trạng thái. Máy chủ kiểm `YYYY-MM-DD`, không sau hôm nay; chỉ việc `bao_ph`.
- Phương án hỗ trợ lấy `moTaBoTro` sẵn có (Case / PA, tiến độ).
- Lưu ý học lại (XM-4) chỉ hiện khi có Final kế tiếp cùng chu kỳ; ngưỡng lấy `nguongThuongTai(moc).hocLai`, không viết cứng.
- Nhận xét GV: chỉ môn còn tính (bỏ môn Đã huỷ), kèm tên GV phụ trách môn.
- Dấu ○ bị chặn (ô trống / lỗi lưu) hiện lý do ngay ở dòng em ("Ghi kết quả rồi bấm Xong" / "Lưu được rồi mới Xong").
- Tên em trong lô KHÔNG còn là link hồ sơ (cả dòng là nút mở / gập); hồ sơ HV vào từ panel lẻ.
- Bỏ việc… dùng hộp nổi `ConfirmDialog` của N168 (đã merge trên main) — khối lý do cũ trong thân panel bỏ.

## Sau duyệt ảnh (chủ SP duyệt 08/12) — ba lệch PTA rà lo-1440 vs p1
- **"· N HV" ở đầu mục:** làm. "Trao đổi với PH **7** việc · **12** HV", "Chuyển lớp **3** việc · **4** HV". Quy tắc như mockup (v30 `don`): chỉ ghi khi số HV khác nhau > số việc (có lô / dòng cả lớp); không ghi ở mục đếm bài (Chấm điểm), mục có việc không gắn HV, mục đang có việc xong ("n việc · x xong" như a2). Đếm bằng `demPhamVi` (cùng hàm dòng phạm vi), HV trùng giữa các dòng tính một. 0 request.
- **Dịch cạnh nhận xét GV:** đã có (`DongNhanXet` → `NutDichGop`, ⑧). Nút chỉ hiện khi máy chủ bật dịch (`dichBat`, như mọi nút Dịch N120) — máy dev không cấu hình dịch + ảnh dùng nhận xét chèn giả nên ảnh không thấy. Giữ, không đổi.
- **Kiểu ngày hạn:** giữ `dd/mm/yy` — main đã đổi cả trang Công việc sang ngày ngắn (N176 ②, chủ SP 08/12, `HanNgan`); mockup p1 vẽ trước N176.
- **Tiêu đề lô Chuyển lớp:** mockup "Báo PH chuyển lớp · A → B" trái N108 (chủ SP 01/12: chữ "Báo PH" không quay lại; `kiem-trao-doi-ph` chặn) → **"Gọi PH báo chuyển lớp · A → B"**, cùng mẫu tiêu đề lô Progress "Gọi PH báo …". [XM] nếu chủ SP muốn chữ khác.
- `kiem-css`: thêm `!nut` `!xong` `!le` `!het` vào blocklist tailwind (biến JS của lô trùng lớp phủ định).

## Tốc độ + compute (tocDo, cùng seed, đo trước = `origin/main` 179333970)
- `GET /y-thuc/bao-ph-lo` (TVV): 1 HV 8 câu · 36 dòng → **11 câu · 45 dòng**; 6 HV 8 câu · 58 dòng → **11 câu · 99 dòng** (số câu không tăng theo số HV; +3 câu = nhận xét GV theo lô lượt + trạng thái giao việc theo lô + lượt Final kế). Trần 23 câu · 165 dòng giữ.
- Lô dùng MỘT GET cho mọi em (không N lần `GET /giao-viec/bao_ph/:id`).
- `/my-work/da-xong` / `vua-xong` (N175 lọc theo ngày xong): số câu không đổi (22–26); dòng +3 – 11. Trần giữ.

## Check gộp với #2794 (09/12)
- S3: dòng 2 đầu lô "HV chưa đạt kỳ vọng" → **"Dưới kỳ vọng"** (một nghĩa một chữ, luật S3 (3)); bỏ khoá dịch riêng.
- TUYEN-2: lô nay cùng luật panel lẻ (r1) → em TVV khác cùng chi nhánh không còn bị bỏ; TVV chi nhánh ghi được như ở panel lẻ (`coTheGhi` ∋ `coQuyenBuocTiep`, luật có sẵn). Phép kiểm đổi: lô `coThe` = `coTheGhi` của panel lẻ từng việc; chi nhánh khác vẫn {}.
- `scripts/man-gv.json` + `KhoiEmBaoPh.tsx`.

## Rà impeccable
- `impeccable detect` (PanelBaoPhNhieu · KhoiEmBaoPh · PanelBaoPhTvv): 0 mẫu xấu.
- critique (ảnh lo / cl / le / chi-doc · 1440 / 1280 / 375): không P0 / P1. Thứ bậc: tiêu đề việc → n/N + Phụ trách / Hạn → dòng em → Mô tả (khung viền) → ô Kết quả; trạng thái em bằng dấu + chữ, không chỉ màu.
- audit: dấu ○ / ✓ là nút có nhãn ("Xong · đã báo PH · {tên}"); Bỏ việc… mở hộp nổi, Esc đóng; ô lỗi lưu giữ chữ + Thử lại; 375 không tràn ngang.
- Bấm thử (Playwright tự viết, TVV u28 + GVCN u7, DB demo, đã khôi phục): 17/17 — dòng 2 đầu lô · không ⋯ · Nhật ký gập cuối lô · ô trống chặn Xong có lý do · lỗi lưu giả lập → Chưa lưu + Thử lại, Xong tắt · Thử lại lưu được · Xong → toast Hoàn tác, n/N 1/3, em kế tự mở · Hoàn tác về 0/3 · Bỏ việc… mở / Esc · Tuyến · Nhật ký › → ‹ Về lô đúng lô · không lỗi trang.
