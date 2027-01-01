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
