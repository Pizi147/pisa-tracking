# khop-khac — PR 1 vi phạm (N158 · L61 máy chủ + gỡ "Đã xem")

PR 1 chỉ đổi luật máy chủ + gỡ nút "Đã xem"; bố cục mới (khối vi phạm, Khôi phục, nhóm "Đã vào lịch sử") để PR 2 theo mockup v35. Không có ảnh mockup | web: ảnh trước | sau (không commit, gửi PTA).

## Ảnh trước | sau (GVCN Trần Ngọc Hà, MB FT 101, 1440 tối)
- `cap-1-the-lop.png` — thẻ Ý thức lớp: nút "Đã xem · n" ở dòng em biến mất, còn "Xác nhận xử lý".
- `cap-2-ho-so-hv.png` — hồ sơ HV (Nguyễn Minh An) khối "Ý thức đang chờ": bỏ "Đã xem · 1".
- `cap-3-chon-nhieu.png` — Chọn nhiều 3 em chỉ có vi phạm Mới: "Xác nhận xử lý · 0" (tắt) → "· 3" (luật lô mới). Nút "Đã xem" ở thanh chọn đã không còn trên main; PR gỡ mã chết phía sau (ClassYThucCard `ghiNhanLo`, LoYThucPanel việc `ghi-nhan`).

## Thao tác TRƯỚC → SAU
| Thao tác | Trước | Sau | Lý do |
|---|---|---|---|
| Đã xem (dòng em ở thẻ lớp, hồ sơ HV) | có | BỎ | L61 (chủ SP): bỏ Đã xem; vi phạm bị một lần xử lý bỏ ra vào Lịch sử sau 14 ngày |
| Đã xem theo lô (API `lo/ghi-nhan`, panel lô `ghi-nhan`) | API + mã còn, không có nút | BỎ | cùng lý do |
| Bỏ xem / Hoàn tác Đã xem | có | BỎ | không còn Đã xem |
| Xác nhận xử lý (một em / lô) | chỉ em có vi phạm bắt buộc mới vào lô | em chỉ có vi phạm Mới cũng vào lô | luật xử lý cả cụm |
| Khôi phục vi phạm từ Lịch sử + Hoàn tác 60 s | — | API mới (nút ở PR 2) | PTA 09/12 điểm 4 |
| Xử lý, Sửa, Trả lại, Báo PH | có | giữ | — |

## [XM]
- Câu (b): việc chính vi phạm chỉ sinh khi đủ ngưỡng, dưới ngưỡng chỉ chuông — chủ SP 08/12 đã chốt (XM-B3), đúng hiện hành.
- Đã sửa ở N159: vi phạm ghi lúc panel Xử lý đang mở không còn bị tính "bỏ ra" (web gửi mốc mở panel `moLuc`).

## N174 (PR riêng, chồng N159) — rà PTA 09/12
- Mô tả lập sẵn không lặp: tên cắt từ mô tả (dữ liệu cũ, "…") → dòng chỉ hiện mô tả MỘT lần; mô tả = tên → không đuôi "— …"; vi phạm chỉ nhắc không ghi "lần thứ"; dữ liệu cũ ngắn nhiều dòng → mô tả rỗng; chữ cũ có `*` / `_` lẻ giữ nguyên.
- [XM] ⓘ trong panel (L15) ở ảnh N174 đều có TỪ TRƯỚC, N174 không vẽ: "Bậc xử lý ⓘ" (CV-6, panel Xử lý — PR 2 vi phạm `claude/vi-pham-ui-b` đã bỏ) · "Xong 2/3 ⓘ" (khối Tuyến `TuyenViec`, dùng chung mọi việc) → S4 dọn ở PR L15.

# PR 2 vi phạm — giao diện bộ B (L61 · L62 · nút Xử lý cả cụm, mockup `thiet-ke/v35/vi-pham.html`)

**Chủ SP duyệt ảnh 08/12** (kèm ba chỗ KHÁC có lý do sau rà PTA cap-v1: nút "Đang làm" · Mô tả có khung · "Lịch sử vi phạm" chỉ hiện khi có; Nhật ký đã sửa).

Ảnh cặp mockup | web (không commit, gửi PTA): `cap-v1` (GVCN việc chính) · `cap-v3` (bỏ tích 1) · `cap-v4` (bỏ hết) · `cap-w6` (trả lại trên dòng; web = Head) · `cap-k2` / `cap-k3` (375).

## Truy vết khung → thành phần → ảnh
| Khung mockup | Thành phần web | Ảnh | Kết quả |
|---|---|---|---|
| v1 khối nổi "Chờ xử lý · n" + nút "Xử lý vi phạm · n" | `XacNhanXuLyPanel` `khoiVp` (ở `sauMoTa` của `KhoiGiaoViec`) | cap-v1 | KHỚP |
| v2 ô tích trên dòng, tích sẵn cả cụm, "Đưa vào xử lý x / n" | `dongVp` (`DongViPham truoc=`), chế độ `xl` | cap-v3 | KHỚP |
| v3 dòng bỏ tích mờ + gạch + "→ Lịch sử dd/mm" | `DongViPham bo` + `nhanNho` | cap-v3 | KHỚP |
| v3b bắt buộc · ở lại Chờ xử lý | `nhanNho` theo `yeuCauXuLy` | — (demo không có) | KHỚP (mã) |
| v1 / v3c "Lịch sử vi phạm n ›" cuối khối · tích lại khi xử lý | nhóm gập Lịch sử trong `khoiVp` (cả lúc xem, không chỉ khi `xl`), chỉ hiện khi HV có vi phạm đã vào Lịch sử | — (HV demo chưa có vi phạm vào Lịch sử) | KHỚP (mã) |
| v1 chân "Nhật ký · Người giao · Theo dõi · Lịch sử" | `LichSuGap` cuối panel, cùng tên + chữ phụ như mọi panel việc | cap-v1 | KHỚP (sửa khi rà: trước là "Lịch sử", ẩn khi 0 dòng) |
| v1 nút tròn "Đang làm" đầu khung Phụ trách / Hạn | không vẽ | cap-v1 | KHÁC — GIỮ luật CV-2 (N113): nút Đang làm ⇄ Hoàn thành chỉ cho việc liên phòng ban; việc Xử lý xong bằng chính "Lưu xử lý" (đầu ra = lần xử lý), nút tay sẽ cho đánh dấu xong khi chưa có lần xử lý |
| v4 bỏ hết · nút lưu tắt + lý do | `chon.size === 0` → nút tắt + "Tích ít nhất 1 vi phạm để lưu" | cap-v4 | KHỚP |
| v5 nâng bậc → "Gửi Head duyệt · n vi phạm" | `NutVaTiep` chữ theo `cach` | — | KHỚP |
| v9 / v9b Lịch sử · Khôi phục · Hoàn tác | nút Khôi phục (`canManage`) + Hoàn tác | — | KHỚP (mã) |
| w5 / w6 Trả lại trên dòng, lý do mở tại chỗ | nút Trả lại + `KhoiTraLai` (TVV / Head / CX / QT) | cap-w6 | KHỚP |
| w1 việc con thấy đủ vi phạm (L61) | `ViPhamCuaViec` trong `DaThucHienPanel` | — | KHỚP |
| L62 chữ dưới dòng "GV ghi n vi phạm" | `mywork.ts` `phu` | cap-v1 (cột trái) | KHỚP |
| Mô tả + Chờ xử lý chung một khối nổi | Mô tả = ô `OChu` riêng (sửa được), khối vi phạm ngay dưới | cap-v1 | KHÁC — GIỮ thao tác sửa Mô tả của khung việc (ô `OChu` có khung là kiểu chung "bấm là sửa" mọi panel; bỏ khung riêng ở đây = một ô sửa khác kiểu) |
| Bậc: một hàng WL2 · WL3 · RP1 · RP2 · Không nâng | 4 cách: kế tiếp · Không nâng · Vượt bậc · Ngoài thang + chip bậc | cap-v3 | KHÁC — GIỮ luật bậc đã duyệt (Vượt bậc / Ngoài thang có chip riêng) |
| Form: Bậc + Ghi chú | Bậc + Ngày + Người thực hiện + Ghi chú xử lý + Tài liệu | cap-v3 | KHÁC — GIỮ trường cũ (đầu ra cần ngày, người, tệp) |
| Chân "Chưa lưu" bên trái | không chữ trạng thái; thêm "Lưu · việc tiếp ›" khi còn việc kế | cap-v3 | KHÁC — GIỮ `NutVaTiep` cũ |
| Dòng: tên đậm + dòng meta "môn · người · nhãn" | `DongViPham` dùng chung (ngày · chip môn · tên ⌄ / người · nhãn) | cap-v3 | KHÁC nhỏ — một kiểu dòng vi phạm toàn web |
| Lịch sử vi phạm cuối khối gồm các lần xử lý cũ | chỉ vi phạm vào Lịch sử; lần xử lý cũ ở bảng lần của hồ sơ HV | — | BỎ — tránh lặp bảng lần |
| Rút (đã trả lại) | ở panel Trao đổi với PH | — | GIỮ chỗ cũ |
| "Quay lại việc chính" (L16) | — | — | thuộc T3 |
| x1–x10 Trả lại cả lần / sửa lần (N159) | PR #2783 | — | ngoài PR này |

## Thao tác TRƯỚC → SAU
| Thao tác | Trước | Sau | Lý do |
|---|---|---|---|
| Chọn vi phạm vào lần xử lý | ô tích luôn hiện ở danh sách "Vi phạm · n" + nhóm "Cũ hơn · Đã ghi nhận" | bấm "Xử lý vi phạm · n" → ô tích trên dòng, tích sẵn cả cụm; Lịch sử tích lại được | L61 / N158 |
| Lỗi chưa chọn vi phạm | báo khi bấm lưu | nút lưu tắt + lý do ngay dưới danh sách | mockup v4 |
| Thôi (ra khỏi chế độ xử lý) | — | có | mockup v2 |
| Khôi phục vi phạm từ Lịch sử + Hoàn tác | API (PR 1), chưa nút | nút trên dòng Lịch sử | N158 ② |
| Trả lại vi phạm lẻ (TVV / Head) | ở panel Trao đổi với PH | thêm ngay trên dòng ở việc chính | L61 |
| ⓘ cạnh "Bậc xử lý" (bậc hiện tại, TVV) | có | BỎ — thông tin đã ở Mô tả mặc định | L15 (chủ SP 07/12) |
| Sửa Mô tả, Khai bậc cũ, quy chế QL áp thẳng, Ngày / Người / Tệp, Lưu · việc tiếp | có | giữ | — |
| Chữ dưới dòng việc chính | "n vi phạm" | "GV ghi n vi phạm" | L62 |

## Sửa thêm khi rà
- Nhật ký (rà PTA cap-v1): panel Xử lý dùng "Lịch sử" + ẩn khi chưa có dòng → đổi về "Nhật ký · Người giao · Theo dõi · Lịch sử" như mọi panel việc.
- 375: khối vi phạm là `grid` không đặt cột → cột nở theo dòng dài, chữ "Đưa vào xử lý x / n" dính mép phải. Thêm `grid-cols-[minmax(0,1fr)]`.

## [XM]
- Không có vai chỉ đọc mở được việc Xử lý ở Công việc (GV / TVV không thấy việc của người khác) → nhánh `!canManage` (ẩn nút Xử lý) chỉ kiểm bằng mã.
