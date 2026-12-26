# Bàn giao 47a: bỏ hai việc kiểu "nhắc", tin cũ chỉ để đọc

Nhánh `claude/dot-47a-bo-viec-nhac`, tách từ `origin/main` c869408, đã gộp main có 47b (#3561) và Đợt 48 (#3563). Luật: `plan.md` N499, N500. Đề bài: `ke-hoach.md` mục 47a.

## Đã làm
| Mục | Kết quả |
|---|---|
| 1 · Nhập điểm MT cũ | Không còn ở Công việc, Đang theo dõi, Nhắc việc, chuông, Tổng quan, hồ sơ HV, bộ lọc, ô chọn hạng mục việc tay |
| 2 · Báo cáo PH quá hạn | Không còn ở mọi chỗ trên, kể cả "Tất cả" của Head, GĐCN, CX, Lead TVV, Quản trị |
| 3 · Người đang được giao tay | Hết việc, hết quyền xem / nhập có nhờ việc đó; quyền theo vai không đổi. Giao mới hai loại này: 400 |
| 4 · Dữ liệu cũ | Không xoá, không migrate. Link cũ báo "Không tìm thấy việc." (máy chủ 404) |
| 5 · Tin cũ | Ba loại tin chỉ để đọc, xét lúc đọc chuông (`chiDeDoc`, `platform/thongBao.ts`); lớp mở lại thì tin chấm bấm được như cũ |
| 6 · Hướng dẫn | Bỏ thẻ "Báo cáo PH quá hạn" của Head; bản Anh sửa theo |

**Giữ, đã kiểm:** dòng "MT cũ chưa nhập" và lưới "Chỉ ô còn trống · MT cũ" ở trang Test (mở và xem trên app, lưu điểm bằng phép kiểm); việc Viết Báo cáo PH của GV; dòng theo dõi đợt của Admin. Mã của cột Báo cáo PH ở Phân tích, khung Nhắc việc, mail tuần không sửa.

Phép kiểm mới: `prDot47a.tests.ts` (D47a-1 đến D47a-10). Trên mã gốc 8 ca đỏ đúng lý do; hai ca canh phần GIỮ (ô MT cũ ở Test, số câu của chuông) xanh từ đầu; D47a-10 thêm sau, canh dòng cũ trong sổ Phân tích vẫn tính cho Head.
Bỏ phép kiểm của việc đã bỏ: N49, N74 (`prAuViec`), B2-10 (`prSoLieu4`), Dot7-3 (`prDot7`). Các tệp cũ khác chỉ bỏ phần nhắc hai việc. Bảy băm ảnh chụp Công việc (`tocDo.run.ts`) chụp lại sau khi so JSON từng dòng.

## [XM] cho PTA
1. **Đợt quá hạn 40 ngày.** Kế hoạch viết "việc của GV vẫn còn", nhưng Công việc đã thôi hiện mọi việc quá hạn trên 30 ngày từ trước (N81, mới hơn N40 và N71). Không đổi luật: ở 8 ngày việc còn trên màn; ở 40 ngày việc còn ở nguồn (Phân tích vẫn đếm), không hiện ở Công việc. Chủ SP muốn báo cáo PH là ngoại lệ thì cần chốt riêng.
2. **Số người đang được giao tay** chỉ đếm được ở bộ mẫu: 0. Cloud không có bản chép thật. PTA chạy trên bản chép: `SELECT loai, COUNT(*) AS viec, COUNT(DISTINCT phu_trach_id) AS nguoi FROM viec_khoa WHERE loai IN ('mt_cu','bc_ph_qh') AND phu_trach_id IS NOT NULL GROUP BY loai;`
3. **`permissions.ts`, hàm `ptMtCu`** nay luôn trả "không" (mã chết). Để nguyên theo lời giao; gỡ ở đợt sau.
4. **Việc con giao tay** gắn dòng "Nhập điểm MT cũ" từ trước: người nhận vẫn mở và làm xong được, chỉ mất nút về việc chính. Việc con lặp lại thì thôi sinh kỳ mới.
5. **Thẻ hướng dẫn "Nhập điểm MT cũ" của GVCN** giữ lại vì GVCN vẫn nhập được; lối vào đổi sang Test › Lịch Test tuần.
6. **Tin xin đổi GV chấm** của lớp đã kết thúc có link Công việc chung, không thuộc ba loại ở mục 5: để nguyên.
7. **Cẩm nang** `docs/cam-nang` (cuốn GV, cuốn Head) còn nói về hai việc này. Kế hoạch chỉ nêu Hướng dẫn trong web nên chưa sửa; cần sửa chữ, thay ảnh `mt-cu.png` và in lại PDF.

## Tốc độ
Bộ mẫu, tổng mọi tài khoản mở được, câu SQL · dòng đọc, so với gốc c869408, đo trước khi gộp Đợt 48:

| Đường | Trước | Sau |
|---|---|---|
| `/my-work` (35 tài khoản) | 1335 · 11150 | 1319 · 11120 |
| `/my-work?nguoi=tat-ca` (12) | 693 · 9931 | 693 · 9906 |
| `/my-work/theo-doi` (35) | 761 · 10240 | 761 · 10240 |
| `/notifications` (35) | 80 · 241 | 80 · 241 |
| Tổng quan (11) | 1013 · 19715 | 1010 · 19690 |

Chuông: thêm 24 tin gắn 12 lớp vào hộp chỉ tốn thêm tối đa hai câu; gấp đôi số tin thì số câu không tăng (D47a-8).
So JSON từng dòng trước và sau, 35 tài khoản, hai lượt (mặc định; bật nhắc Báo cáo PH từ 01/01/26): chỉ mất dòng của hai việc và số đếm của chúng.

## Đã xem trên app
Dữ liệu mẫu có bật nhắc Báo cáo PH, 1440, nền tối: GVCN 44 → 43 việc, Head 32 → 23 việc (quá hạn 16 → 7), bố cục không đổi. Hộp chuông: "Bạn thôi MB FT 101" bấm được vì còn xem được lớp; ba tin còn lại chỉ để đọc. Trang Test: bấm "MT1 (4 HV)" mở đúng lưới. Không lỗi console. Ảnh ở máy cloud, không commit.

## Để bấm thử cuối
- GVCN lớp FT có MT cũ còn trống: Công việc không có dòng MT cũ; Test › Lịch Test tuần, bấm lượt MT ở dòng "MT cũ chưa nhập", gõ và lưu một ô.
- Head: Công việc "Của tôi", "Của GV", "Tất cả" không có "Báo cáo PH quá hạn"; việc Viết Báo cáo PH của GV vẫn thấy ở "Tất cả".
- Admin chi nhánh: dòng theo dõi đợt Báo cáo PH còn, mở được lớp thiếu.
- GV đã thôi một lớp quá 30 ngày: tin "Bạn thôi {lớp}" đọc được, không bấm được.
- Kết thúc một lớp có tin giao chấm: tin chỉ để đọc; mở lại lớp thì bấm được.
- Người từng được giao tay một trong hai việc: không còn việc, trang khác vẫn chạy bình thường.

## Check
`npm run check` trên commit `7dba0ed3f` (đã gộp main có 47b và Đợt 48): EXIT 0, `CHECK ĐẠT` (682 s), `TẤT CẢ 9754 KIỂM TRA ĐỀU ĐẠT`, 669 tệp trên 669, tốc độ 97 trên 97, mọi bước `kiem-*` và `tsc web` đạt.
Đây là lượt thứ hai. Lượt đầu (trước khi gộp Đợt 48) đỏ một ca: S1 ở `prSoLieu2511`, điều kiện dữ liệu mẫu so số bài chấm với tổng việc mọi loại; bớt MT cũ thì hết đúng. Đã sửa thành so với số việc Nhập điểm, khẳng định chính giữ nguyên.
Bước `sqld` bỏ qua vì máy cloud không có `sqld` (các ca Hrana chưa chạy).
Sau lượt check, main thêm #3565 đến #3568 (chỉ tài liệu và `thiet-ke/`): đã gộp, không check lại theo sổ tay E2.
