# PR-F · GVCN Lưu và xử lý (N280 ④.3, N289, N295 ① ②): kế hoạch

Viết 20/12/26 từ `origin/main` `48b991d2a`, đọc thêm nhánh PR-C `420ffe603` (chưa merge). **Chưa sửa code.** Mockup `thiet-ke/v44/` F1–F5. Bấm thử mức ① đủ. Không migrate, không thêm đường API.
Luật: N280 · N289 · N159 · N184 · N246 · N293 ④ ⑤ · N295 ① ② · K4 K5 K8 K11 K18 K19.

## 1. Khung → thành phần → tệp
| Khung | Thành phần | Tệp (`web/src/modules/yThuc/`) | |
|---|---|---|---|
| F1 | Chân: Đóng · Lưu và xử lý · **Lưu vi phạm**. Chỉ khi 1 HV + loại Vi phạm + người ghi là GVCN của HV; đổi HV / loại thì nút mất ngay | `RecordViolationPanel.tsx` | MỚI |
| F2 F3 F4 | Nhiều HV · GV khác · Nhắc nhở: chân như nay | như trên | GIỮ |
| F5 | Lưu xong, cùng panel đổi sang "Xử lý · {HV}"; chip "Vừa ghi" | `panelYThuc.tsx`, `XacNhanXuLyPanel.tsx` | MỚI |
| F5 | Danh sách: chờ quyết, dưới là "Đã ghi nhận, nhắc nhở · n", tất cả tích sẵn, bỏ tích được | `XacNhanXuLyPanel.tsx` | SỬA |
| F5 | Ô Ngày, ô Người thực hiện | như trên | BỎ |
| F5 | "Ghi chú xử lý" → "Mô tả cho TVV" (4 chỗ + chữ Anh) | như trên, `shared/i18n/en/viPhamB.ts` | SỬA |
| F1 | Nhóm và Môn cùng kiểu ô chọn, cao 32, bo 8; thẻ HV và "+ Học viên" bo 8 | `RecordViolationPanel.tsx`, `ChonHocVien` | SỬA |
| N295 ① | Dòng "Đã ghi nhận" có nút Xử lý, tích sẵn vi phạm đó; chỉ người có quyền; đã vào lần xử lý thì không có | `StudentYThucSection.tsx`, `ClassYThucCard.tsx` | MỚI |
| – | Nhóm gập Lịch sử (ghi nhận quá 30 ngày, không tích sẵn) · Chèn · Tệp · ba lối bậc · Không xử lý · "Chỉ ghi nhận · n" chỉ đếm chờ quyết | `XacNhanXuLyPanel.tsx` | GIỮ |

Hai nơi mở thẳng form ghi (`classes/thaoTacDongHocVien.tsx`, `congViec/NutTask.tsx`) cũng phải đổi được sang form Xử lý.

## 2. Thao tác TRƯỚC → SAU
| Thao tác | Trước | Sau |
|---|---|---|
| GVCN ghi xong muốn xử lý | Đóng, tìm lại HV, bấm Xử lý | Một nút |
| Lưu vi phạm hỏng | Ở lại form, giữ chữ | Giữ nguyên, không đổi panel |
| Vi phạm đã lưu, tệp hỏng | Ở lại form, Thử lại | Sang Xử lý; báo tệp hỏng + Thử lại ở đó, không ghi lại vi phạm |
| Hoàn tác khi form Xử lý đang mở | Không có ca này | Vi phạm rời form; hết vi phạm thì đóng panel |
| Đóng khi chưa xử lý | Không có ca này | Vi phạm vẫn lưu, nằm ở "Chờ bạn quyết" hoặc "Đã ghi nhận" (GVCN tự ghi) |
| HV có lần đang đi (N184) | Mở lần đó | Như cũ, vi phạm mới tích sẵn ở khối Gộp (`GopViPham` có sẵn `tickThem`) |
| Ngày, người thực hiện | Tự chọn | Máy chủ lấy ngày lưu, người lưu |
| Vi phạm đã ghi nhận | Mở nhóm Lịch sử, tự tích | Tích sẵn nếu còn ở "Vi phạm đang chờ" |

Bấm hai lần không tạo hai vi phạm: giữ `idempotencyKey` + `busy`. `moLuc` lấy lúc form Xử lý nạp xong, tức sau khi vi phạm đã lưu.

## 3. Máy chủ, tốc độ + compute
- `xacNhanXuLy`: web không gửi ngày thì lấy hôm nay; người thì đã tự lấy người lưu. Bản web cũ còn gửi vẫn nhận.
- Bậc tính theo số lần xử lý, không theo số vi phạm tích → tích sẵn thêm **không đổi bậc**.
- Tích sẵn "đã ghi nhận": đọc cờ `dangCho` có sẵn ở `dongThoiGian` (PR-D), 0 câu.
- Nhắc nhở (câu hỏi 1): `/y-thuc` trả thêm danh sách nhắc nhở còn chờ, dùng dòng đã đọc cho `dongThoiGian`; `viPhamChon` nhận nhắc nhở đúng HV, chưa rút, chưa vào lần nào. Nhắc nhở đã vào lần xử lý thì bỏ cờ `dangCho` (`board.ts`), không hiện hai nơi.
- Nút "Lưu và xử lý": `GET /violations/similar` (form đã gọi) trả thêm một cờ "là GVCN", khoảng 1 câu, 0 request. Quyền xử lý vẫn do máy chủ chặn.
- Lưu và xử lý = 1 POST như nay + 1 GET `/y-thuc` khi đổi panel. Ghi số đo trước / sau theo `tocDoDuong.ts`.

## 4. Hai lỗi báo từ PR-D: cả hai đúng
1. **Chọn RP2 mà Tuyến ghi RP1.** Đọc code: `quaHeadDuyet` (web) chỉ chèn bước Head, giữ tên bậc kế của máy chủ. Sửa ở web: bước Xử lý vi phạm ghi bậc đang chọn, gồm cả khi Head / QT áp thẳng.
2. **Link cũ báo "Không tìm thấy việc."** Dựng lại trên bản chép (đã migrate cục bộ). Khoá `yt-xong:{HV}:{ngày}` chỉ người đã làm mở được; QT và TVV bị 404 ở đợt có lần xử lý, TVV bị 403 ở đợt Chỉ ghi nhận. Đợt không có hạn (153 / 276) không tìm ra cả người làm. Khoá `yt_xu_ly:{HV}` mở tốt. Sửa `server/src/worklist/moViec.ts`: tìm lần xử lý hoặc vi phạm theo HV + ngày, qua đúng cổng quyền xem HV.

## 5. Phép kiểm
- Mới (`prF.tests.ts`): thiếu ngày / người → hôm nay, người lưu · cờ GVCN đúng người · tích thêm không đổi bậc · nhắc nhở vào lần: luật 3 / 2 tuần và bậc không đổi, chỉ hiện một nơi, Hoàn tác lần xử lý trả về đang chờ · nhắc nhở của HV khác / đã rút bị chặn · `yt-xong:{HV}:{ngày}` mở được với QT, TVV, Head, GV ngoài phạm vi bị chặn · Tuyến ghi đúng bậc đang chọn.
- Cũ phải soát theo nhãn và ô đã bỏ: `panelUx3`, `pr6cPanelAp`, `prDonB`, `prKhung`, `prNenPanel`, `prYt4`, `suaLoiNong`, `thanhPhanChung`, `prS4Luat`, `prN35`, `prN278y`, `prRa20b`, `prEn`.
- Kèm: bảng K19, hướng dẫn `gv.ts` + chữ Anh, `khop-khac-pr-f.md`, ảnh cặp 1440 / 1280.

## 6. Ma trận bấm thử ①
| | Ca |
|---|---|
| Vai | GVCN · GV bộ môn · GVCN kiêm GV lớp khác · Head · QT · TVV (đọc "Mô tả cho TVV") |
| Lối vào | hồ sơ HV · hồ sơ lớp · ⋯ dòng HV · "+ Task" · Công việc |
| HV | chưa có gì · có ghi nhận + nhắc nhở · Phải xử lý (N295 ②) · lần đang đi · bậc kế cần Head duyệt · RP4+M có Meeting |
| Sự cố | lưu hỏng · bấm hai lần · tệp hỏng · Hoàn tác lúc form mở · phiên khác ghi thêm vi phạm · đóng giữa chừng |

Sau đó chạy agent `nguoi-dung-bam-thu`, rồi xin PTA lượt check.

## 7. Trùng tệp với PR-C (PR-C merge trước)
- `XacNhanXuLyPanel.tsx`: PR-C sửa import, chân form, thân panel. F chỉ sửa chỗ tích sẵn, hai ô bỏ, nhãn ô Mô tả, dòng gửi máy chủ, `quaHeadDuyet`. Chỗ chắc chắn trùng: dòng điều kiện nút ở chân (`loiNguoi`) và `tuyenVe`.
- `server/src/yThuc/xuLy.ts`: F đổi hai chỗ nhỏ (`xacNhanXuLy`, `viPhamChon`) + một trường trả về. Không đụng `tuyen.ts`, `baoPhTvv.ts`, `KhungPanel.tsx`, `KhoiTuyen.tsx`, `XuLyDaXong.tsx`.
- Làm trước phần không trùng (form ghi, `panelYThuc`, nút ở dòng Đã ghi nhận, `moViec`); phần trùng làm sau khi PTA báo gộp main.
- N293 ⑤: "Mô tả cho TVV" là ô nhập ở form Xử lý; không chép sang Mô tả việc con.

## 8. Câu hỏi cho PTA
1. **Nhắc nhở đưa vào xử lý.** Nay máy chủ không cho. Đề xuất: cho vào, vẫn là nhắc nhở (không tính 3 vi phạm / 2 tuần, không đổi bậc); mỗi lần xử lý vẫn cần ít nhất 1 vi phạm thật, như nay.
2. **Form có nhiều dòng vi phạm cho cùng 1 HV** ("+ Thêm vi phạm"): có nút "Lưu và xử lý" không? Đề xuất: có, tích sẵn tất cả dòng vừa ghi.
