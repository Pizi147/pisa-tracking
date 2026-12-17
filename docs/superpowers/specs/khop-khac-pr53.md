# PR-53 · HV tạm dừng và chuyển lớp (N273 c1, c13) — khớp / khác

Nguồn: `plan.md` N273 (c1, c13) + kế hoạch `2026-12-18-n273/ke-hoach.md` (Q1, Q3, mục PR-53).
Không mockup (không đổi bố cục: thêm một nút theo mẫu dải sẵn có, đổi chữ trong khối "Khi lưu", thêm một câu hỏi theo hộp xác nhận chung). Bấm thử mức ① ĐỦ (sự kiện HV) + agent `nguoi-dung-bam-thu`.
Ảnh (KHÔNG commit, K14) ở scratchpad của session: `anh53/truoc-*.png` (bản main) · `anh53/sau-*.png` (1440 + 1280).

## Sửa

| Mục | Sửa | Kiểm |
|---|---|---|
| c1 Case | Tạm dừng (một HV, hàng loạt, Tạm dừng cả lớp) → Case còn mở của HV vào Thùng rác (`boCaseTamVaoThungRac`), id lưu trong bản chụp; Hoàn tác Tạm dừng → khôi phục từ Thùng rác. Kết thúc học giữ luật cũ (đóng `course_ended`). Migrate `prLuuTruDong` giữ đóng như cũ | N273a-1 · LT-1, LT-5, LT-6 · S16 (sửa theo luật mới) · ảnh `B-hop-tam-dung` |
| c1 Lệnh | Tạm dừng KHÔNG huỷ quyết định chuyển lớp chờ (một HV + hàng loạt); Kết thúc học vẫn huỷ (hỏi như cũ) | N273a-2, N273a-3 · RKC5b-1 (sửa) |
| c1 Máy quét | Lệnh tới tuần của HV đang Tạm dừng: giữ `cho` (không huỷ, không báo lỗi) | N273a-4 |
| c1 Quay lại | Quay lại học (Học tiếp / Lộ trình mới không chọn lớp khác) từ tuần của lệnh trở đi → thi hành lệnh, HV vào lớp đích; trước tuần đó → về lớp cũ, lệnh vẫn chờ. Hộp Quay lại học: dòng kết quả "Vào {lớp đích} từ {tuần} · theo quyết định chuyển lớp" | N273a-4, N273a-5 · ảnh `B-quay-lai-W4` |
| c13 Nút | Dải "Đã chuyển" của lệnh Chuyển ngay: nút "Hoàn tác chuyển lớp" khi còn đảo được (`daoDuoc`) và người xem chuyển lớp được (`duocChuyenLop`, `khoaLenhNguoiKhac`) — cùng đường máy chủ với Hoàn tác của panel Chuyển lớp | N273a-6, N273a-7 · ảnh `A-dai`, `A-sau-bam` |
| c13 Hỏi | Hoàn tác Tạm dừng / Kết thúc học phải mở lại lớp đã kết thúc → hỏi theo N275: "Hoàn tác Tạm dừng của {ten}? Lớp {x} đã kết thúc sẽ mở lại, {ten} về học ở lớp này." · nút "Mở lại lớp và hoàn tác" / "Để nguyên"; hàng loạt nhiều HV hỏi MỘT lần ("… của {n} HV? {k} lớp …"), một HV thì cùng câu với hồ sơ | N273a-8 (một HV + hàng loạt) · ảnh `D-hoan-tac`, `D-dong-y` |

## Thao tác TRƯỚC → SAU

| Thao tác | Trước | Sau |
|---|---|---|
| Hộp Tạm dừng, HV có Case mở + quyết định chờ | "Đóng 5 Case" · "Huỷ quyết định chuyển lớp chờ W4 DEC" | "Bỏ 5 Case vào Thùng rác"; không dòng huỷ quyết định |
| Lưu Tạm dừng | Case đóng (`luu_tru`), quyết định huỷ | Case vào Thùng rác, quyết định giữ (dải Sắp chuyển còn) |
| Hoàn tác Tạm dừng | Case mở lại, quyết định trả lại (đường riêng) | Case khôi phục từ Thùng rác; quyết định vốn còn |
| Quay lại học, chọn tuần ≥ tuần quyết định | "Vào lại {lớp cũ}…"; HV về lớp cũ | "Vào {lớp đích} từ {tuần} · theo quyết định chuyển lớp"; HV vào lớp đích |
| Dải Đã chuyển sau Chuyển ngay | Bàn giao · Đọc bàn giao | + "Hoàn tác chuyển lớp" (khi còn đảo được) |
| Hoàn tác Tạm dừng / Kết thúc học, lớp cũ đã kết thúc | Không hỏi | Hỏi một lần; đồng ý → lớp mở lại, HV về |
| Giữ nguyên | Kết thúc học (đóng Case, huỷ quyết định, hỏi), Hoàn tác ở panel Chuyển lớp, Huỷ quyết định ở dải, Bàn giao, Quay lại học chọn lớp khác, hẹn quay lại | Giữ |

## Thử trên bản chép thật (K22)
Bản chép `mig.sqlite` 11/12, migrate tới main, ngày 17/12/26, mỗi ca cuộn lại: 202/202 ca đạt —
40 HV có Case mở (Tạm dừng → Thùng rác → Hoàn tác về đúng), 62 quyết định chờ × (Tạm dừng giữ · Kết thúc học huỷ), 15 lệnh tới hạn của HV tạm dừng (máy quét giữ), 23 bản ghi Hoàn tác chuyển ngay (dải không lỗi).
Trên bản chép, 8 lần Chuyển ngay cũ (> 1 tuần) đều đã có thay đổi sau → `daoDuoc` sai → không hiện nút (trước khi lọc: nút hiện mà bấm luôn báo 409).

## Còn để ý (không sửa trong PR này) — [XM]
- Lần Chuyển ngay vào lớp đang có chuông "Sắp nhận" cũ: chuông bị xoá trong lần chuyển → bản chụp có dòng mất → không đảo được (cả panel lẫn dải). 0/23 lần chuyển thật gặp; bấm thử 17/12 gặp khi chuyển HV về lớp vừa rời.
- `boCaseTamVaoThungRac` ghi nhật ký `case.bo_tam` (tên của N271) cho Case bỏ khi Tạm dừng (không sửa `cases.ts`, tệp PR-52).
- Hoàn tác lần chốt cả lớp (trang Cuối khoá) không có nút ở dải từng HV (vẫn ở trang lớp như cũ).
- Quay lại học chọn lớp khác lớp đích (lớp cũ đã kết thúc) → máy quét huỷ lệnh "HV không còn học lớp nguồn" (luật cũ).
- Lộ trình mới khi lớp cũ đã kết thúc + lệnh tới hạn: lớp cũ mở lại rồi trống (LOP-TRONG tự đóng sau 7 ngày).
- Hoàn tác Quay lại học sau khi lệnh đã thi hành → 409 (việc trạng thái cuối đã đổi), sửa tại hồ sơ.
- Hộp Quay lại học: ô Lớp vẫn ghi lớp cũ khi dòng kết quả nói vào lớp đích (chỉ dòng kết quả đổi).

## Người dùng bấm thử (agent `nguoi-dung-bam-thu`, 9 vai, 5 tình huống)
17 ổn · 3 khó · 2 thừa · 3 thiếu · 2 lỗi. Đã sửa trong PR:
- Toast Quay lại học / Hẹn quay lại ghi lớp cũ khi HV vào lớp đích theo quyết định → ghi lớp đích; dòng "Đã hẹn quay lại …" cũng vậy.
- Hồ sơ một HV (đi đường hàng loạt) hỏi câu "{n} lớp…" khác hộp một em → một HV dùng cùng câu (N275).
- (PTA 18/12) HV Tạm dừng ("mọi hạn đang dừng") mà Bàn giao của quyết định chờ vẫn "⚠ quá hạn" → dải hồ sơ HV và dải lớp không tính hạn của HV Tạm dừng; Hoàn tác thì hạn hiện lại (N273a-9).
- (chủ SP 18/12, N276) Quay lại học (Học tiếp, một HV và hàng loạt) → Case lần Tạm dừng bỏ vào Thùng rác TỰ về; Hoàn tác Quay lại học → lại vào Thùng rác. Dải Tạm dừng ở hồ sơ: "Quay lại học: Case trở lại, việc khác không mở lại" (N276 trong prN273a; LT-1, SOS 7 sửa theo luật mới).

Gửi PTA (chưa sửa):
- Cần thiết: GV giữ Case không có tin khi Case vào Thùng rác (chỉ GVCN có tin Tạm dừng).
- Nâng cấp: hồ sơ HV Tạm dừng có hẹn nên có dòng "Hẹn quay lại W4 DEC · vào {lớp}"; hai nút "Quay lại học" (đầu trang + dải vàng); dải Sắp chuyển của HV Tạm dừng vẫn có nút "Bàn giao"; dải Đã chuyển có "Bàn giao" lặp với Việc cần làm; chú thích tĩnh dưới "Chuyển lớp…" trong ⋯.
- Ngoài luồng: tab Lưu trữ "Đã xoá 26" mà danh sách chỉ 1 HV; ô tìm Lưu trữ gõ mã lớp không ra HV (một lần); ghi danh sau Kết thúc học `ended_at` trống.
- Chưa bấm được trên web: Hoàn tác hàng loạt (thanh chọn nhiều ở Lưu trữ không có Hoàn tác) — có phép kiểm N273a-8.
