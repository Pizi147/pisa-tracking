# Bàn giao Đợt 28d · Làm nốt phần 28 để lại (N456)

Nhánh `claude/dot-28d-luu-gop`, base `main` (28b, PR #3472, đã vào main), đã gộp main `65e0f60`. Kế hoạch: `ke-hoach-28d.md`.
Không đụng `web/` và `hoSoHocVien.ts`, không migrate, không đổi luật, quyền, câu báo, nội dung trả về, giao diện.
Số dưới đây đo trên Turso giả với dữ liệu mẫu. **Chưa đo trên bản chép thật và chưa đo trên máy chủ.**

## Lượt mạng trước → sau

"Trước" là mã của #3472 chạy cùng phép kiểm, "Sau" đo trên mã cuối của nhánh (số trong tên commit là số lúc commit, có chỗ cao hơn 1–4 lượt). Mỗi khoảng là thấp nhất – cao nhất trong các ca.

| # | Commit | Lần lưu / trang | Trước | Sau | Đích |
|---|---|---|---|---|---|
| 1 | `840a495` | Ghi vi phạm nhiều HV | 33–90 | **12–16**, không tăng theo số HV | bớt ít nhất một nửa: đạt |
| 1 | | · gửi lại · bị từ chối | 14 · 8 | 7 · 7 | |
| 1 | | · vào lần xử lý còn dở | 150 | 25, còn tăng theo số HV có lần còn dở | |
| 2 | `cea2c22` | Sửa kết quả PA, chỉ sửa chữ | 45–65 | **14–17** | 14–21: đạt |
| 2 | | · đổi lựa chọn · đổi sang Thay · lần cuối kèm Mini Test | 65–95 · 169 · 80–87 | 21–27 · 39 · 28–31 | gộp tới đâu ghi tới đó |
| 3 | `2b0c8c0`, `e57cb5e` | Tạo việc giao tay, một việc | 27–46 | **11–15** | 15–19: đạt |
| 3 | | · kèm việc con · việc con của việc khác · gửi lại | 55–106 · 31–62 · 22 | 13–24 · 10–27 · 9 | **chưa tới đích ở ca kèm 5 việc con (24) và việc con của SOS (22), Ý thức (27)** |
| 4 | `77cfe38` | Sửa việc giao tay: chữ, hạn | 17–36 | **5–13** | 15–19: đạt |
| 4 | | · đổi người · Hoàn tác đổi người · theo dõi, lặp · đổi chi nhánh | 33–66 · 40–48 · 23–35 · 26–37 | 11–18 · 14–17 · 8–13 · 11–14 | đạt |
| 4 | | · duyệt hạn · huỷ duyệt hạn | 54 · 94 | 20 · 25 | **chưa tới** |
| 5 | `711a808` | Trang Case có thẻ (Xin ý kiến, Đề xuất PA, xin xoá) | 13 | **6** (GV, TVV, CX), **8** (Head, QT); 46 → 40 câu | bớt phần nối tiếp: đạt |
| 5 | | · Case thường, cao nhất | 11 | 10 | |
| 6 | `cf77ceb` | `/ref/branches` và phần kèm phiên | – | không đổi, một hàm chung | đạt |
| 7 | `6c0258e` | Trang chỉ đọc lúc hàm vừa dậy: `/demo/session` · `/students/:id` · `/ref/branches` | 9 · 15 · 5 | **7 · 13 · 3** | xem dưới |

**Vì sao vài ca Việc 3, 4 chưa tới đích:** mỗi việc con phải có số thứ tự trước khi ghi người theo dõi, nhật ký và tin của nó (2 lượt một việc con). Việc con của SOS và Ý thức đọc việc chính trước, trong và sau lần lưu. Duyệt hạn còn phần của hộp Chờ duyệt. Xuống nữa phải đổi thứ tự ghi hoặc dời câu đọc ra ngoài giao dịch, nên dừng.

**Việc 7, đo rồi mới làm:**

| Phần | Lượt mỗi lần dậy | Ước theo 11,5 ms một lượt | Quyết định |
|---|---|---|---|
| `PRAGMA foreign_keys` khi mở kết nối | 2 | 23 ms (đo trên Turso giả trễ 12 ms: 26 ms) | Làm: trang chỉ đọc không gửi nữa |
| Câu kiểm phiên | 1 | 11,5 ms | Bỏ, dưới 20 ms |
| Câu hỏi bảng (`/demo/session`) | 1 | 11,5 ms | Bỏ, dưới 20 ms |

Khoá ngoại vẫn bật ngay trước lệnh ghi đầu tiên của mỗi kết nối. Bật hỏng thì lần ghi báo lỗi và không ghi gì.

## Đổi cách chạy, cần biết

- **Ghi vi phạm nhiều HV nay cả lần lưu là một giao dịch.** Trước đây mỗi HV một giao dịch, nên đứt mạng giữa chừng thì lưu được vài HV đầu. Nay đứt mạng thì không HV nào được lưu và web nhận lỗi. Bấm Thử lại gửi cùng khoá nên không ghi trùng.
- Lỗi của riêng một HV (ngoài phạm vi, hỏng ở câu ghi) vẫn chỉ bỏ HV đó, các HV khác vẫn lưu, như cũ.

## Phép kiểm

`server/src/tests/prDot28d.tests.ts`, khung `khungGhiGop.ts`: cùng chuỗi thao tác qua API trên hai bản dữ liệu, một bản gộp, một bản `GHI_GOP=0`; so câu trả lời và mọi bảng.

| Phép | Kiểm gì |
|---|---|
| GD-1, 5, 8, 11 | Kết quả như `GHI_GOP=0`, đúng trần, đủ ca bị chặn và Hoàn tác |
| GD-2 | Một HV hỏng ở câu ghi, HV khác vẫn lưu |
| GD-3, 6, 9, 12 | Người khác lưu chen vào ngay trước `BEGIN` |
| GD-4, 7, 10, 13 | Mất kết nối ở từng câu ghi: báo lỗi, không bảng nào đổi, lưu lại được |
| GD-14 | Danh sách chi nhánh mọi vai |
| GD-15 | Khoá ngoại bật trước lệnh ghi đầu: ghi lẻ, giao dịch, `ghiGop`, sau khi mất luồng, khi bật hỏng |
| DC-1b (`prDot20c`) | Trang Case có ba thẻ: nội dung trùng, trần 8 lượt |

Trần ở `TRAN_LUOT_GHI` (`tocDoDuong.ts`), bằng số đo cao nhất.

Chạy phép kiểm mới trên mã của #3472, mỗi nhóm một lần riêng: GD-1, 5, 8, 11 đỏ vì quá trần lượt mạng ở mọi ca so trần, GD-15 đỏ vì PRAGMA vẫn gửi khi chỉ đọc. Các phép chen lưu và mất kết nối cũng đỏ, nhưng do khung canh vào lô gộp mà mã cũ không có, nên không kể là chứng cứ. GD-14 đạt trên cả hai: việc đó không đổi nội dung.

Kiểm hồi quy câu SQL (`tocDo`, N226): TVV tạo việc kèm 3 việc con từng lên 51 câu, quá trần 50, vì câu ghi "theo dõi việc chính" chạy cả khi không có gì để thêm. Đã bỏ câu thừa (`e57cb5e`): 48 câu ở mã cũ, nay 45.

## Việc để sau (PTA ghi)

1. **Hoàn tác kết quả PA** (`POST /followups/:id/hoan-tac`) ngoài kế hoạch, chưa gộp, khoảng 60 lượt.
2. **Duyệt và huỷ duyệt các loại thẻ khác** ở hộp Chờ duyệt chưa gộp, chỉ thẻ hạn của việc giao tay đi đường gộp (chú thích `shortcut:` ở `duyet/yeuCau.ts`).
3. Case có thẻ "không theo dõi" đang chờ mà PA đang chạy thì gửi thừa một câu đọc `viec_khan_dong`. Có từ trước đợt này, không thêm lượt mạng.

## Chờ PTA

1. Đo trên bản chép dữ liệu thật, so main với nhánh này. Đường cần đo:
   - `POST /violations/nhieu` (1 HV, 8 HV, HV có lần xử lý còn dở)
   - `POST /followups/:id/sua` (sửa chữ, đổi quyết định, đổi sang Thay)
   - `POST /mgmt-tasks` (một việc, kèm 5 việc con, việc con của SOS và Ý thức)
   - `PATCH /mgmt-tasks/:id` (chữ, hạn, đổi người, đổi chi nhánh)
   - Hoàn tác đổi người của việc giao tay
   - `POST /yeu-cau/:id/duyet` và `/huy-quyet-dinh` với thẻ hạn việc giao tay
   - `GET /cases/:id` (Case có thẻ, Case thường, mọi vai) · `GET /ref/branches` (cả `?muc=tao-lop`) · `GET /demo/session?kem=1`
   - Lần gọi đầu trên kết nối mới của một trang chỉ đọc bất kì
2. Số luật và nhật ký `plan.md`, `trang-thai.md`: phiên này không sửa.
3. Khi gộp main có hai chỗ vướng: dòng "Số kế tiếp" ở `docs/pta/ban-giao-pta.md` (lấy bản của main) và `mgmtTaskDetail` ở `mgmttasks.ts` (giữ cả hai: cửa quyền trước của #3472, phần đọc gộp của 28d).

## Để bấm thử cuối

- GVCN hoặc GV: ghi một vi phạm cho nhiều HV, có HV đủ 3 vi phạm; xem đủ dòng và GVCN nhận tin.
- Head: ghi thêm vi phạm cho HV đang có lần xử lý còn dở, vi phạm vào đúng lần đó.
- GVCN: sửa chữ kết quả PA; đổi Giữ nguyên sang Thay rồi Hoàn tác.
- Head: tạo việc kèm vài việc con, có người theo dõi và Khẩn; đổi người phụ trách rồi Hoàn tác; duyệt hạn mới rồi huỷ duyệt.
- Head, GV: mở Case đang có thẻ chờ duyệt, thẻ hiện đủ ở PA và ở đầu Case.

## Check

`npm run check` đầy đủ trên bản `1dbe67b` (đã gộp main `65e0f60`): **EXIT 0, CHECK ĐẠT**, 546 giây. Sau đó chỉ thêm tệp bàn giao.

- Máy chủ và tốc độ: 9333 phép đạt. Mọi bước `kiem-*`, build và `tsc web` đạt.
- **`sqld` bị bỏ qua** vì máy không có chương trình này (bảng check vẫn ghi "đạt"), nên chưa thử với máy chủ Turso thật, chỉ có Turso giả.
