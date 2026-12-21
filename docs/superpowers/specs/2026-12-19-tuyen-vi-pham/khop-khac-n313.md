# Đợt N313 + N314 · Mô tả gọn, "Đã thu hồi", lớp cũ, kỹ năng bị huỷ: khớp / khác

Khung `thiet-ke/v46/` 1–4 (chủ SP duyệt 21/12). N314 không có khung riêng: chip "Đã huỷ" / "Vắng" theo mẫu chip sẵn có (K10: thêm theo mẫu, không cần mockup). Kế hoạch: `ke-hoach-n313.md`. Không migrate, không đường API mới, không thêm câu SQL.

## 1. Khung → thành phần → ảnh

Ảnh ở scratchpad của session (K14, không commit). Tên ảnh: `<mã>-<cỡ>-truoc|sau.png`, mockup `<khung>-mockup.png`.

| Khung / luật | Phần | Tệp | Ảnh | Kết quả |
|---|---|---|---|---|
| v46/1 · N313 ① | Mô tả tự sinh của lần xử lý = một dòng "**Report 5** · 4 vi phạm · 30/11 – 14/12" | `baoPhTvv.moTaViPham`, `xuLy.xemXuLy` (`moTaMay`), `XuLyDaXong` | `bp622-1440`, `1-mo-ta-lan-xu-ly-mockup` | KHỚP |
| v46/1 · N313 ① | Việc đang chờ: lời GV mở sẵn dưới từng vi phạm, gập / mở từng dòng | `TraLai.DsViPhamBaoPh` (`moSan`), `KhoiGiaoViec`, `XacNhanXuLyPanel`, `PanelBaoPhTvv` | `bp622-1440` | KHỚP |
| v46/1 · N313 ① | Mô tả người gõ giữ nguyên; chuông / Excel giữ đủ chữ | `baoPhTvv.ghiChuNguoiGo` (nhận cả tên vi phạm có dấu phẩy) | – (phép kiểm N174-3, N174-6) | KHỚP |
| v46/2 · N313 ② | "Đã thu hồi" một kiểu: chữ mờ gạch chân mảnh, bấm mở lần, Khôi phục ngay cạnh; người chỉ xem không nút | `DongYt31.DaThuHoi`, `ClassYThucCard`, `StudentYThucSection` | `hv23-ythuc-1440`, `lop113-1440`, `2-da-thu-hoi-mockup` | KHỚP |
| v46/3 · N313 ③ | Đầu panel lần ở lớp cũ: "CP BE 71 · RP1 · 01/10/26"; lớp đang học không đổi | `xuLy.xemXuLy` (`lopCu`), `XuLyDaXong` | `lan2-lopcu-1440`, `3-lan-lop-cu-mockup` | KHỚP |
| v46/4 · N313 ④ ⑥ | "Chưa vào lần xử lý nào" → "Vi phạm khác"; "Thêm vào lần này · n" → "Thêm · n"; "nhóm · tên"; mũi tên ⌄ không rơi xuống dòng | `GopViPham`, `DongYt31`, `index.css` (`.vp-ten`) | `lan-khac-1440`, `4-nhan-vi-pham-khac-mockup` | KHỚP |
| v46/5 · N313 ⑤ | Số ở Công việc | – | – | BỎ (N313 ⑤: giữ nguyên, N148) |
| N314 ① | Bảng Mock Test hồ sơ HV: có điểm = điểm · bị huỷ = chip "Đã huỷ" (rê thấy lý do) · đang vắng = "Vắng" · chưa có điểm = "–" | `profile.ts` (`huy_vang`), `StudentDetailPage`, `Nhan.OKhongDiem` / `ChipDaHuy` | `hv195-1440`, `hv195-1280`, `mt1071-1440` | KHỚP |
| N314 ① | Cùng chữ ở hồ sơ lớp, bảng lượt Phân tích, biểu đồ kỹ năng, mở rộng SOS | `classes.ts`, `tongHop.ts`, `BangHoSoLop`, `BangLuotPanel`, `HanhTrinhKyNang`, `MoRongSos` | `lop139-1440`, `lop139-1280` | KHỚP |
| N314 ① | Tổng kết lộ trình | `NganTongKet` | – | GIỮ: ô ở đây là "không phải học" (`bo_qua`), không có chip huỷ |
| N314 ② | Mô tả SOS, thẻ kết quả, bước "Máy báo SOS" của Tuyến, nội dung báo PH: "Bị huỷ n kỹ năng: L (huỷ tay) · R, W (vắng 2 lần). Điểm đã chốt, không có Overall" | `diemDong.chuBiHuy` / `dongBiHuy`, `phoiHop.ts`, `hocVienSos.ts`, `tuyen.ts`, `KhoiTuyen`, `BangPhoiHop`, `TheKetQuaSos`, `PanelBaoPhNhieu` | – (phép kiểm N314-1, N314-2) | KHỚP |
| – | Lớp thường | – | – | GIỮ nguyên (không có bảng Mock Test) |

## 2. Thao tác TRƯỚC → SAU (K11)

| Thao tác | Trước | Sau |
|---|---|---|
| Đọc Mô tả lần xử lý tự sinh | Câu dài kể lại tên từng vi phạm | Một dòng "bậc · n vi phạm · ngày"; danh sách ngay dưới |
| Sửa Mô tả lần xử lý | Bấm ô, lưu ngay, Hoàn tác | Giữ. Câu tự sinh: ô mở với dòng gọn; rời ô không đổi gì thì không lưu |
| Đọc lời GV ở việc vi phạm đang mở | Bấm từng dòng mới thấy | Mở sẵn (bản gọn, bỏ dòng "Ngày · người ghi" lặp); bấm để gập / mở; bấm rồi thì giữ khi tải lại |
| Việc đã xong / nhóm Đã ghi nhận | Dòng gập | Giữ gập |
| Trả lại một vi phạm (TVV) | Có | Giữ |
| Mở lần đã thu hồi | Mỗi chỗ một kiểu (chữ trơn / link) | Một kiểu "Đã thu hồi" bấm mở, mọi danh sách |
| Khôi phục lần đã thu hồi | Panel + dòng Lịch sử | Giữ, nút đứng ngay cạnh "Đã thu hồi"; Hoàn tác giữ |
| Đầu panel lần ở lớp cũ | Không biết lớp nào | Dòng 2 có mã lớp cũ |
| Gộp vi phạm vào lần | Nhóm "Chưa vào lần xử lý nào", nút "Thêm vào lần này · n" | "Vi phạm khác", "Thêm · n"; ô tích đọc "Thêm: tên ngày" |
| Ô kỹ năng không điểm ở bảng Mock Test | "–" cho mọi trường hợp | "Đã huỷ" (rê thấy lý do) / "Vắng" / "–" chưa có điểm. Cả lượt đã huỷ: giữ cách vẽ cũ |
| Rê kết quả lượt có kỹ năng huỷ | Không có gì | "n kỹ năng bị huỷ" |
| Thẻ Overall đầu hồ sơ khi lượt có kỹ năng huỷ | "— · chưa có điểm" | "— · n kỹ năng bị huỷ" (bấm thử 21/12) |
| Cột Kết quả hồ sơ HV, lượt đã chốt có kỹ năng huỷ | "SOS 1 · 1/4 kỹ năng" | "SOS 1 · S" như hồ sơ lớp (PTA 21/12) |
| Mô tả SOS khi không có Overall | "- Overall —: Speaking −1.0" | "- Speaking −1.0" (PTA 21/12) |
| Cột Người ghi ở bảng Vi phạm trong panel | tên dài xuống dòng, cột 116px | một dòng, cột 144px, quá dài thì "…" + rê thấy đủ tên (K9, PTA 21/12) |
| Rê chip kỹ năng huỷ tay | – | "Đã huỷ · huỷ tay" như mọi lý do khác (bấm thử 21/12) |
| Đọc SOS khi kỹ năng bị huỷ | "Không có Overall", không rõ vì sao | Dòng "Bị huỷ n kỹ năng: …"; lượt đã chốt nói rõ không còn chờ điểm |
| Nội dung đã báo PH | Bản chụp lúc báo | Giữ bản chụp (`noi_dung_luc_bao`), không đổi theo |
| Nhập điểm lại kỹ năng đã huỷ | – | Có điểm là hiện điểm, hết chip |

Không bỏ thao tác nào.

## 3. Quyết định trong session (PTA soát)

- Nhãn khối chip ở `DiemMotDong` là "Bị huỷ": khoá i18n "Huỷ" đã là nút Cancel.
- `TheKetQuaSos` ghi "huỷ L, R, W"; `PanelBaoPhNhieu` ghi "MT5 · huỷ L, R" khi không có Overall vì huỷ.
- Dòng Overall khi không có kỹ năng nào: chỉ `- Overall **—**`.
- `moTaViPham`: bậc kèm ngoặc ("(bậc kế)", "(Nâng bậc)") chỉ đậm tên bậc.
- `ghiChuNguoiGo` cũ tách theo ", " nên câu máy tự ghi có tên vi phạm chứa dấu phẩy ("Thiếu bài W1, W2 NOV") bị coi là chữ người gõ và hiện câu dài cũ (ca thật trên bản chép). Sửa ở hàm dùng chung: ảnh hưởng mọi nơi gọi (khối việc, `chuCuaLan`, `moTaMay`, `moTaTuLan`). Phép kiểm N174-6.
- `chuGv` chỉ là ghi chú người gõ của việc Đã thực hiện.
- Bản Anh: bỏ khoá "Báo lại · đã thu hồi"; thêm "Vi phạm khác", "Thêm · {n}", "Thêm: {ten} {ngay}".

## 4. Phép kiểm

| Tệp | Nội dung |
|---|---|
| `prN314` (mới) | N314-1 chữ `chuBiHuy` / `nhanDocTheSos` · N314-2 mô tả SOS có dòng huỷ, chưa có điểm không bị ghi huỷ, lượt chưa chốt không ghi "Điểm đã chốt" · N314-3 hồ sơ HV `huyKn` / `vangKn`, số câu trong trần · N314-4 hồ sơ lớp + Phân tích cùng kỹ năng huỷ, ô có điểm thì không |
| `prN174` | N174-1 … N174-6 theo N313 ① ③ |
| `prF`, `prN187`, `prN278z` | Đổi chữ mong đợi theo Mô tả một dòng |

## 5. Việc để sau (ngoài phạm vi)

- Tên dài xuống dòng ở cột Người ghi (panel lần xử lý, ảnh `bp622-1440`): có từ trước.
- Bộ dò impeccable báo cỡ chữ 16px lệch thang ở dòng cũ (`BangHoSoLop`, `HanhTrinhKyNang`, `StudentDetailPage`, `StudentYThucSection`): không do đợt này thêm.
