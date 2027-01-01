# Đợt 86 · Giảm compute tối đa, lượt 4 (N609), 01/01/2027

Chủ SP: "lên kế hoạch GIẢM COMPUTE TỐI ĐA và làm luôn nhé". Nối N201, N385, N387, N437, N502. Mã luật: K1, K17, K18, K20, K21, K22, K23.

Năm lượt trước giảm số lượt đi về database (Đợt 19 đến 21, 28) và số dòng mỗi câu đọc (Đợt 48, 85b). Hàm và database cùng một vùng. Các lượt đó đo mọi đường như nhau; lượt này **xếp theo giây thật**: số lượt mở trong nhật ký nhân với số đo trên main mới.

## Nhật ký gần nhất (25/12 14:14 đến 26/12, bản 25/12 02:22)

8.458 lượt, 2.809 giây, khoảng 7,8 credit một ngày, 126 lần khởi động lạnh (101 giây).

| Đường | Lượt | Giây | Phần |
|---|---|---|---|
| `/my-work` | 716 | 780 | 28 % |
| `/my-work/da-xong` | 275 | 311 | 11 % |
| `/hoc-vien-lop` | 112 | 205 | 7 % |
| `PUT bao-cao-ph` | 569 | 141 | 5 % |
| `/classes/#/ho-so` | 355 | 123 | 4 % |
| `/my-work/cham-speaking` | 82 | 101 | 4 % |
| `/students/#`, `/y-thuc/bao-ph/#`, `/students/#/y-thuc` | 634 | 168 | 6 % |
| `POST /ke-hoach-test/dot` | 34 | 75 | 3 % |
| Lời gọi nhỏ: `/demo/session`, `/attachments`, `/yeu-cau/dem`, `/binh-luan`, `/anh-nguoi`, `/students`, `/notifications` | 1.214 | 112 | 4 % |

Bản trong nhật ký chưa có 28b, 28d, Đợt 48 và mọi đợt sau: nhật ký chỉ dùng cho **số lượt**, số giây phải đo lại trên main mới.

## Việc

| # | Việc | Xong khi |
|---|---|---|
| 1 | **Đo.** Main mới trên bản chép `mig.sqlite`, qua Turso giả có trễ (`scripts/do-turso-gia.mjs`), mọi đường từ 5 giây trở lên trong nhật ký, đủ vai. Mỗi đường: lượt mạng, phần tính CPU, bước máy. Nhân với số lượt thành giây một ngày, xếp hạng | Bảng "giây ước một ngày" ghi vào tệp này |
| 2 | **Sửa từ trên xuống.** Với mỗi đường: bớt lượt mạng nối tiếp (gửi trước, gộp câu), bớt phần tính lặp, bỏ cột màn không dùng | Dừng khi một chỗ sửa bớt chưa tới 1 % tổng |
| 3 | **Lời gọi thừa của web.** Đếm lời gọi khi mở app, mở Công việc, mở một việc Báo cáo PH, mở hồ sơ HV, hồ sơ lớp. Lời gọi nhỏ nào trang vừa có sẵn dữ liệu, hoặc gửi kèm được lời gọi chính, thì bỏ | Bảng số lời gọi trước và sau; nội dung trên màn như cũ |
| 4 | **Lưu Báo cáo PH** (569 lượt một ngày): bớt câu và lượt mạng mỗi lần lưu. Nhịp tự lưu giữ nguyên | Số trước, sau; 409, Hoàn tác, lịch sử như cũ |
| 5 | **Khởi động lạnh:** đo thời gian nạp mã, phần nào nạp khi cần được thì dời | Bớt từ 20 ms trở lên, không thì bỏ |

## Giữ nguyên
- Nội dung trả về giống hệt cho mọi vai (so JSON trước và sau), trừ trường mới gửi kèm ở việc 3.
- Luật, quyền, chống ghi đè (409), Hoàn tác, lịch sử, mất kết nối giữa chừng. Không nhớ kết quả theo thời gian, không kéo dài nhịp tự lưu.
- `db.ts`: không gỡ bộ nhớ câu lệnh (K21). Không nâng trần ở `tocDoDuong.ts`; đường nào giảm thì hạ trần.

## Không làm, vì sao
| Ý | Vì sao |
|---|---|
| "Không đổi thì không gửi lại" | Chủ SP 24/12 chờ nhật ký mới, ngưỡng 400 giây một ngày; bốn chỗ dễ hiện số cũ |
| `ANALYZE`, hàm biên, chép database vào hàm, hạ bộ nhớ hàm | Đã thử hoặc đã xét: nặng hơn, sai, hoặc không được phép |
| Máy chủ riêng chạy liên tục | Cần chủ SP quyết (tiền thuê, tự lo sao lưu); đề xuất ở `giam-doc-turso/ke-hoach.md` mục 7 |

## Ai làm
Một trợ lý, worktree `.claude/worktrees/dot-86`, nhánh `claude/dot-86`, Opus bản mới nhất · high (phương án B: Sonnet · high). Mỗi việc một commit, mỗi chỗ sửa một phép kiểm ở `prDot86.tests.ts`. PTA rà, chạy lại phép so nội dung, kiểm đầy đủ, một PR.

## Kết quả phần máy chủ (02/01)
Đo bằng Turso giả trễ 11 ms trên bản chép; giây một ngày = số lượt trong nhật ký × ms trung bình theo vai và theo lần mở (mới, cùng khuôn, mở lại). Trước khi sửa, mọi đường đọc cộng lại khoảng 612 giây một ngày, tự lưu Báo cáo PH 64 giây.

| Đường | Lượt mạng | ms | Giây một ngày |
|---|---|---|---|
| `/my-work` | 5,9 → 5,0 | xem dòng dưới | 128 → khoảng 123 (ước) |
| `/my-work`, chỉ GVCN, GVBM, TVV, đo xen kẽ hai lần | 5,1 → 4,3 | 147 → 141 | 106 → 102 |
| `/my-work/da-xong` | 9,3 → 5,2 | 204 → 161 | 56 → 44 |
| `PUT bao-cao-ph` | 7,2 → 4,3 | 113 → 78 | 64 → 44 |
| `/students/#` | 8,2 → 7,0 | 130 → 118 | 25 → 23 |
| `/tuyen/phoi_hop/#` | 9,2 → 7,2 | 131 → 113 | 14 → 12 |
| `/classes/#/ho-so` | 5,6 → 5,0 | 101 → 97 | 36 → 34 |
| `/binh-luan/bao_ph/#` | 5,1 → 4,0 | 68 → 60 | 11 → 10 |
| `/hoc-vien-lop`, `/y-thuc/bao-ph/#`, `/giao-viec/bao_ph/#` | như cũ | như cũ | như cũ (70) |

Tổng bớt khoảng 43 giây một ngày, chừng 6 % phần đã đo. `/my-work` lợi khi mở mới (bớt 30 đến 40 ms với GV), còn mở lại thì chậm hơn 4 đến 15 ms với GV vì chạy thử nhiều hàm hơn; cộng lại vẫn lợi.

### Đã thử hoặc đã xét rồi bỏ
| Ý | Vì sao |
|---|---|
| Giữ kho câu gửi trước qua lần ghi chỉ chạm `moc_he_thong` / `demo_sessions` | Lượt gánh quét chậm hơn: `/hoc-vien-lop` 5 → 8 lượt, Tổng quan 9 → 15 |
| Gửi danh sách câu của lần mở trước kèm câu kiểm phiên (ước 50 giây một ngày) | Trái CT-3 (`prDot20`): phiên hết hạn, bị khoá thì không được gửi câu dữ liệu nào. Cần chủ SP quyết |
| Mượn khuôn câu từ một trang của NGƯỜI KHÁC | Trái KC-2 (`prDot28a`); chỉ dùng trong chính phiên đó |
| Giữ khuôn câu giữa các phiên hàm (ước 100 giây một ngày) | Phải lưu khuôn ra ngoài tiến trình; chưa thiết kế |
| Câu Case của `/my-work/da-xong` (Turso Top Queries) | Không đọc ngoài khoảng ngày: Head "Tất cả" 665 Case trả về, 20 ms trên bản chép; đọc nhiều dòng vì mỗi Case hơn mười câu con |
| Dựng "Của tôi" và "Tất cả" của Head trong một lô | Ước 2 đến 3 giây một ngày, phần tính tăng |
| Hỏi chung phân công đã kết thúc và `doi_nguoi_cham` | Thêm một câu thừa ở Tổng quan |
| Khai trước trong `loadBundle` | Hồ sơ HV, hồ sơ lớp gửi câu thừa |

### Chưa làm
Khởi động lạnh (việc 5); đo `POST /ke-hoach-test/dot`; hạ trần ở `tocDoDuong.ts` (trần ở đó đếm câu, đợt này bớt lượt mạng chứ không bớt câu ở đường đọc; trần lượt mạng mới nằm ở `prDot86`).
