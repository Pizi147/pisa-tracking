# Kế hoạch giảm compute tối đa · Đợt 20 và 21 (N387)

Thay "Phần 2" của `ke-hoach.md`. Phần 1 của Đợt 19 đã vào main (`311f1fcff`). Việc 1 giao 23/12 tối; Việc 2 và 3 sửa chung tệp với Đợt 13, 14 nên mở khi hai đợt đó vào main, nối nhánh Việc 1. PTA đọc lại main mới, chỉnh số dòng rồi mới giao.

Chủ SP 23/12: "liệu giảm compute được NỮA NỮA không? TỐI ĐA?"

Mọi việc: Opus 5.6 · high. Phương án B: Sonnet 5.6 · high. Mỗi việc một phiên (F19).

## Trả lời ngắn

Được. Ước tính compute còn khoảng 2 đến 3 credit một ngày thay vì khoảng 10 (giảm 70 đến 80 %). Đây là số tính từ log 24 giờ và máy đo tại chỗ, chưa đo trên database thật. Dưới mức đó là phần máy tính toán thật, giảm thêm phải viết lại từng trang.

## Số đo làm căn cứ (log 22–23/12)

| Phần | Lượt | Giây |
|---|---|---|
| Mở trang (GET) | 8.297 | 3.089 |
| Lưu | 1.470 | 551 |
| Tổng | 9.767 | 3.640, khoảng 10,1 credit |

- Giá Netlify: compute 10 credit một GB-giờ, băng thông 20 credit một GB, lượt gọi web 2 credit cho 10.000 lượt. Bộ nhớ hàm không hạ dưới 1.024 MB.
- Ngày 22/12 dùng 17 credit, compute 12. Phần còn lại là lượt gọi web và băng thông.
- Năm đường tốn nhất: `/my-work` 978 s, `/classes/:id/ho-so` 375 s, `/hoc-vien-lop` 243 s, `/students/:id` 226 s, `/cases/:id` 189 s.
- Phần lớn thời gian là chờ mạng tới database: mỗi câu 2,8 đến 25 ms. `/my-work` có 54 câu; Đợt 19 Việc 2 đã đưa xuống 16 đến 23 lượt mạng.
- Mức sàn nếu mỗi lượt mở trang chỉ còn 2 đến 4 lượt mạng: GET còn khoảng 500 đến 990 s, tuỳ máy chủ chậm hơn máy đo 1 đến 2 lần. Lưu còn khoảng 140 đến 190 s.
- Mở lại đúng địa chỉ trong 30 phút: 2.296 s. Mô phỏng theo từng bản hàm đang chạy: 3.385 lượt, 1.461 s trúng (47 %), là mức trần vì log không ghi tên người.
- Mở lại mà cả hệ thống chưa ai lưu gì ở giữa: 1.898 lượt, 771 s, cũng là mức trần.
- 1.017 s là GET chạy trong 3 giây sau một lần lưu.
- Khởi động lạnh: 112 lần, 81 s. Không đáng làm riêng.

## Thứ tự

| Đợt | Chạy cùng lúc | Tệp chính |
|---|---|---|
| 20 | Việc 1 (nhớ công thức) · Việc 2 (lưu xong tải ít) · Việc 3 (bốn trang nặng) | `db.ts`, `nguCanhRequest.ts` · `web/src` · đường đọc `ho-so`, `hoc-vien-lop`, `students`, `cases` |
| 21 | Việc 4 (không đổi thì không gửi lại) · Việc 5 (lưu điểm) · Việc 6 (phần tính toán) | `db.ts`, `auth.ts`, `api.ts`, `useApi.ts` · đường ghi điểm · `mywork.ts` |

Mỗi đợt một nhánh gộp, một check, một PR. Hai việc cùng lúc không sửa chung tệp. Việc 4 chờ Việc 1 và 2 vì sửa cùng tệp.

## Đợt 20

### Việc 1 · Tự nhớ công thức câu đọc, áp cho mọi trang

Lần đầu mở một trang, máy chủ ghi lại danh sách câu đọc cùng tham số. Lần sau, nó gửi cả danh sách trong một lượt mạng rồi chạy như thường. Dữ liệu luôn đọc mới từ database; chỉ danh sách câu được nhớ.

Dùng lại kho gửi trước của Đợt 19 (`khoTruoc`, `guiTruoc`). Hai mức:

1. **Đúng địa chỉ:** khoá = mã phiên + góc nhìn + địa chỉ + ngày nghiệp vụ. Danh sách là các câu đọc của lần trước, tối đa 150 câu, bỏ câu có tham số dạng tệp.
2. **Theo khuôn:** khoá = khuôn đường (`/students/:id`) + vai. Tham số nào bằng số trong địa chỉ, id người dùng hoặc ngày nghiệp vụ thì thay bằng ký hiệu. Chỉ giữ câu mà hai lần quan sát với id khác nhau cho cùng khuôn. Dùng khi mức 1 chưa có.

Đo mức 1 trước. Mức 2 chỉ làm nếu nó bớt thêm ít nhất 15 % lượt mạng ở lần mở đầu tiên của `/students/:id`, `/cases/:id`, `/classes/:id/cham`; không đạt thì bỏ và ghi số vào báo cáo.

Ràng buộc:
- Chỉ GET, chỉ Turso, ngoài giao dịch. Có câu ghi xen giữa thì bỏ kho, đọc lại (đã có ở `ghiNhanBang`).
- Kết quả gửi trước chỉ được dùng sau khi `resolveSession` đã nhận người. Phiên hỏng thì bỏ hết.
- Câu không khớp cả SQL lẫn tham số thì đọc lẻ như cũ. Lô hỏng thì bỏ lô.
- Bộ nhớ: tối đa 500 khoá, bỏ khoá lâu không dùng. Đo bộ nhớ hàm sau 2.000 lượt khác nhau.
- Thử gửi danh sách qua 2 đến 3 kết nối song song; chỉ giữ nếu nhanh hơn ít nhất 15 %.
- Công tắc tắt khẩn cấp bằng biến môi trường, như `DOC_THANG=0`.

Phép kiểm viết trước (`prDot20.tests.ts`):
- CT-1: mở `/my-work` hai lần, lần hai không quá 4 lượt mạng, nội dung giống hệt.
- CT-2: người khác vừa đổi dữ liệu giữa hai lần, lần hai trả dữ liệu mới.
- CT-3: đổi góc nhìn, đổi quyền hoặc phiên hết hạn giữa hai lần: không trả gì của công thức cũ.
- CT-4: GET có lượt quét ghi database: câu sau lượt ghi đọc mới.
- CT-5: hai người cùng địa chỉ không nhận dữ liệu của nhau.
- CT-6: 60 đường trong `tocDoDuong.ts` chạy có và không có công thức, nội dung trả về trùng từng ký tự.

### Việc 2 · Lưu xong chỉ tải lại phần vừa đổi

- Rà mọi chỗ gọi `invalidate` sau khi lưu; mỗi thao tác chỉ gọi lại đường có dữ liệu vừa đổi. Bắt đầu từ ba chỗ nhiều nhất trong log: Báo cáo PH (89 lần), nhập điểm Writing và Speaking (38), đăng nhập (38).
- Máy chủ trả kèm lời lưu một dấu "có đổi việc hay không"; không đổi thì không tải lại Công việc.
- `ho-so` gọi lặp trong 3 giây (331 lượt, 159 s): gộp hai bó của `ClassOverviewPage.tsx` nếu phần đầu trang không hiện chậm đi. Đo lúc hiện phần đầu trước và sau.
- Giữ nguyên: số trên menu Công việc, chuông và danh sách đúng ngay sau khi lưu; không mất chữ đang gõ (K5).

Phép kiểm: với mỗi thao tác sửa, liệt kê đường được gọi lại trước và sau; mở đủ các khối đang hiện và so số với bản tải lại toàn bộ.

### Việc 3 · Gửi trước câu đọc cho bốn trang nặng

Công thức của Việc 1 không giúp lần mở đầu tiên, nên bốn đường này vẫn gọi `docTruoc` như `/my-work`: `/classes/:id/ho-so`, `/hoc-vien-lop`, `/students/:id`, `/cases/:id`.

| Đường | Lượt mạng hiện nay | Mục tiêu |
|---|---|---|
| `ho-so` (GVCN · Head) | 77 · 104 | ≤ 25 |
| `/hoc-vien-lop` | 41 đến 48 | ≤ 15 |
| `/students/:id` | 60 | ≤ 20 |
| `/cases/:id` | 38 đến 40 | ≤ 15 |

Gói dòng cho `attempts.ts` 115, 118, `cases.ts` 3123, `baoCaoPh.ts` 324 (hàm của Đợt 19 Việc 3). Phép kiểm: nội dung trả về trùng từng ký tự ở mọi vai, trần lượt mạng ghi vào `tocDoDuong.ts`.

## Đợt 21

### Việc 4 · Không có gì đổi thì không gửi lại

**HOÃN (PTA 24/12; đã xác nhận trong phiên cloud 24/12: "Chờ log mới").** Đo sau Đợt 20: lợi trần 0,7 đến 1,3 credit một ngày, đổi lại dễ hiện số cũ (số đo và bốn rủi ro: `ban-giao-dot-21c.md`). Chỉ xem lại khi log 24 giờ sau khi Đợt 20, 21 lên bản chính cho thấy lượt mở lại khi chưa ai lưu còn tốn trên 400 s một ngày; khi đó phải tăng số ở mọi giao dịch, không chỉ lần ghi đầu.

Mỗi lần có người lưu, một số phiên bản tăng lên. Web gửi kèm số của bản đang giữ; máy chủ thấy không đổi thì trả "không đổi" sau một lượt mạng, không đọc gì thêm.

- **Tăng số:** ở `db.ts`, lần ghi đầu tiên của mỗi lời gọi (trừ `demo_sessions` và `moc_he_thong`), dòng mới trong `moc_he_thong`. Trong giao dịch thì tăng cùng giao dịch; ngoài giao dịch thì tăng sau câu ghi và trước khi trả lời. Không dùng `luiMocQuetSauGhi`: nó chạy sau khi đã trả lời, web có thể nhận nhầm bản cũ.
- **Đọc số:** đã đi kèm câu phiên (`COT_MOC`), không thêm câu.
- **Khoá so sánh:** người, vai, quyền, góc nhìn, địa chỉ, số phiên bản, ngày nghiệp vụ, bản code. Trang có dùng `gioNay()` thì thêm khung 5 phút; `gioNay()` tự đánh dấu, không liệt kê tay.
- **Web:** giữ bản cũ trong bộ nhớ trang (`daXem`), tự gửi số. Không để trình duyệt ghi xuống đĩa: máy ở trung tâm dùng chung.
- Lượt quét tự động tới hạn thì chạy đường đầy đủ, để việc tự sinh không bị trễ.
- Không áp cho `/demo/session`, tải tệp và xuất báo cáo.

Phép kiểm: lưu rồi tải ngay không bao giờ nhận "không đổi"; đổi quyền, đổi góc nhìn, sang ngày, tới giờ hạn đều nhận bản mới; lưu lỗi và hoàn giao dịch không tăng số; mọi bảng trong `schema.sql` khi ghi đều tăng số.

Rà: `/security-review` và `/code-review high` (K30), vì chạm phiên đăng nhập và dữ liệu cũ.

### Việc 5 · Lưu điểm

Lưu một ô điểm đang đọc 66 đến 81 câu, khoảng 0,6 đến 1 giây. Gửi các câu đọc trong một lượt ngay sau khi mở giao dịch, trên cùng kết nối. Không đọc trước giao dịch, vì có thể dùng dữ liệu cũ. Không bớt bước kiểm hay nhật ký nào. Mục tiêu: không quá 25 lượt mạng. Thử hai người lưu cùng một ô. Phần chặn ghi lẻ của Đợt 19 (`chanGhiLe`) đã đo: không thêm lượt mạng nào. Số lượt mạng sau Đợt 19, kết nối ấm (Turso giả, trễ 4 ms, 23/12): chuyển lớp một HV 218 (1,1 giây) · Lưu phân công 103 (0,54 giây) · lưu một ô điểm 80 (0,39 giây) · bình luận 14. Chuyển lớp và Lưu phân công nặng hơn lưu điểm: khi giao Việc 5, PTA xét làm luôn hai đường này cùng cách gửi gộp trong giao dịch; chưa đo chuyển cả lớp.

### Việc 6 · Phần máy tính toán

Sau khi hết chờ mạng, đây là phần còn lại. Đo bằng `node --cpu-prof` trên bản chép, chỉ sửa chỗ chiếm từ 10 % trở lên:
- `/my-work` của GVCN và Head: còn khoảng 110 đến 140 ms khi bỏ phần mạng.
- `/my-work?nguoi=tat-ca` của Quản trị: hơn 900 ms, gói trả về 1,7 MB. Danh sách chỉ hiện một phần, nên trả phần đang hiện và số đếm.

Phép kiểm: thứ tự, số đếm và bộ lọc giống hệt bản cũ.

## Tốc độ + compute (K18)

- Mỗi việc ghi số trước và sau bằng `scripts/do-turso-gia.mjs` trên bản chép, cùng danh sách đường, máy rảnh.
- Trần lượt mạng mới ghi vào `server/src/tests/tocDoDuong.ts`.
- Mục tiêu đo lại bằng log Netlify 24 giờ sau khi lên bản chính: tổng dưới 1.200 s cho khoảng 9.800 lượt. Không đạt thì đọc lại log trước khi làm thêm.
- Hàm chạy đêm `doi-chieu-so` (5 lần một đêm) không có trong log này. Lấy log riêng của nó rồi mới quyết.

## Kiểm và nộp

- Không bấm thử trước khi chủ SP duyệt (N392). Ghi vào mục "Để bấm thử cuối" của tệp bàn giao: GVCN, Head, Quản trị; lưu điểm, giao việc, xong việc, đổi góc nhìn, hai người sửa cùng lúc, để máy qua đêm.
- Không đổi giao diện, nên không cần mockup. Việc 2 đổi lúc dữ liệu hiện lại: quay lại màn vừa lưu và xem số có đúng.
- Thử trên bản chép `D:\Github\pisa-mig\mig.sqlite` (K22). `db.ts` giữ bộ nhớ câu lệnh (K21).

## Không làm

- Chuyển máy chủ sang Edge Function: chỉ có 50 ms tính toán mỗi lượt, mà máy chủ này chạy đồng bộ.
- Bản sao database trong hàm: khởi động lạnh phải tải 65 MB, dễ đọc dữ liệu cũ.
- Hạ bộ nhớ hàm: Netlify không cho dưới 1.024 MB.
- Máy chủ chạy liên tục: khoảng 51 credit một ngày, đắt hơn.
- Nhớ sẵn kết quả trên máy chủ theo thời gian: người dùng sẽ thấy số cũ.
