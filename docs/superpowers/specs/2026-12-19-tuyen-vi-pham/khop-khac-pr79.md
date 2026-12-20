# Khớp / khác · PR-79: Việc con ở mọi việc, việc con và việc chính độc lập (N283, N284, N289 c, N291 ⑥)

Nguồn: `ke-hoach-pr79.md`, `prompt-pr79-viec-con-moi-cho.md`. Luật: N283, N284, N289 c, N291 ⑥, N105, N137, N212, N251; K4, K5, K6, K8, K11, K18, K19, K22. Không có mockup (C2: đưa nút và khối sẵn có tới mọi chỗ). Có migrate: chỉ trigger SOS, không đổi dòng dữ liệu.

## Thao tác TRƯỚC → SAU

| Chỗ | TRƯỚC | SAU | Phép kiểm (`prN283`) |
|---|---|---|---|
| Bỏ Hoàn thành | Phải tải lại trang mới có "+ Việc con" | Nút, trạng thái, Khẩn cấp, Xoá đổi ngay | "cập nhật ngay…" |
| Việc đã xong / dừng (mọi loại ở ma trận) | Không có "+ Việc con" | Có. Thêm xong việc chính vẫn xong, việc con hiện trong Tuyến | "mọi loại việc đã xong…" |
| Panel việc con giao tay | Không có "+ Việc con" | Có. Việc mới gắn vào việc chính, Tuyến vẫn hai tầng | "việc con giao tay…" |
| GVCN mở bước Trao đổi với PH của TVV | Chỉ xem | Thêm được việc con, không sửa được gì khác của bước | "N289 c…" |
| Người giao việc tay | Không thêm được nếu không phải Vận hành | Thêm được | "việc tay: việc con còn mở…" |
| Lần xử lý vi phạm đã xong | Không thêm được | Thêm được, gắn đúng lần đang xem | "Xử lý vi phạm đã xong…" |
| Việc con cuối xong, việc chính là việc tay | Việc chính vẫn mở | Việc chính tự xong, có lịch sử và Hoàn tác | "việc tay: việc con cuối…" |
| Thêm / mở lại việc con khi việc chính đã xong (tay, Chuyển lớp, Đổi GV, SOS) | Việc chính tự mở lại | Việc chính giữ xong | "việc tay: việc con cuối…", "SOS tự xong…" |
| Tự bỏ xong việc chính | Đêm quét có thể đóng lại | Giữ mở tới khi có việc con khác vừa xong; bỏ quét đêm | "việc tay: việc con cuối…" |
| Việc con của Nhận thông tin, Bàn giao, Thi thật, Bước tiếp, Tình hình, Meeting, Trao đổi với PH, Xử lý vi phạm | Có chỗ thiếu Tuyến hoặc "Quay lại việc chính" là chữ chết | Luôn có Tuyến của việc chính; bấm Quay lại mở đúng việc chính | "việc con của việc khác loại…" |
| Việc con trong Tuyến khi các bước chạy cùng lúc | Tách thành dải "Cùng lúc" thứ hai, đếm sai | Thụt dưới đúng bước, một dải | bấm thử |
| Khối "Việc chính · SOS" ở panel việc con, khi SOS tự xong | Nút "Hoàn thành", bấm thì báo lỗi | Nút "Hoàn tác" như xong tay | bấm thử |
| Hoàn thành "Chuyển lớp · …" khi bước con còn mở | Được | Không đổi, thêm phép kiểm | "N291 ⑥…" |
| Việc con của SOS, vi phạm, Trao đổi với PH, Nhận thông tin, Bàn giao | Chỉ hiện ở panel nơi vừa thêm; mỗi nơi một số "Xong x/y" | Mọi panel của tuyến cùng các hàng, cùng số với dòng ngoài Công việc | "SOS: việc con ở việc chính và ở bước…" |
| Đi lại giữa việc chính và việc con ở Công việc, Đang theo dõi | Địa chỉ, dòng đang chọn, dấu ✓ giữ ở việc cũ | Đổi theo đúng việc đang xem; tải lại trang vẫn ở việc đó | bấm thử |
| Người nhận việc con ngoài lớp bấm việc chính | "Không có quyền" hoặc "Không còn HV nào" | Xem chỉ đọc qua tuyến; không có quyền xem thì tên việc chính chỉ là chữ | "việc con của Xử lý vi phạm…", "việc con của bước SOS…" |
| Thêm / Hoàn thành việc con khi dòng SOS đang ở danh sách trái | Số "x/y" ở dòng trái đứng yên tới khi đóng panel | Đổi ngay theo Tuyến, không gọi thêm | bấm thử |
| "Còn n việc con" ở khối Việc chính SOS | Không đếm việc con gắn ở từng bước, lệch "Xong x/y" | Cùng số với "Xong x/y" | bấm thử |
| Tải lại trang khi đang xem bước chỉ đọc hoặc lần xử lý đã xong | Báo không tìm thấy | Mở lại đúng panel đó | "F5 theo địa chỉ bước đang xem…" |
| Panel Bàn giao môn: bước "Thực hiện" trong Tuyến | Bấm được, mở nhầm HV hoặc "Không có quyền" | Đánh dấu "Việc này", không bấm | bấm thử |
| Việc tay bị Dừng | Tuyến ✓ ở Thực hiện | ✕ ở Thực hiện | "việc tay bị Dừng…" |
| Thêm việc con để trống hạn, việc chính đã quá hạn | Lấy hạn đã qua | Để trống | "việc tay bị Dừng…" |

Giữ nguyên: mọi ô sửa, Hoàn tác, Bình luận, Nhật ký, đường Quay lại. Không bỏ thao tác nào.

## Không đổi vì luật

- Việc có Kết quả riêng (Trao đổi với PH, Tình hình, Meeting…): việc con xong hết không tự xong việc đó (N105).
- Vi phạm: Tuyến chỉ xong khi cả họp và Trao đổi với PH xong.
- Hoàn tác cả lượt (ví dụ Hoàn tác chuyển lớp) vẫn trả việc chính tự xong về như trước, vì đó là trả nguyên trạng chứ không phải việc con kéo việc chính.

## Rà PTA trên #3225 (20/12)

Cả ba lỗi tái hiện được bằng phép kiểm đỏ trước khi sửa (`prN283.tests.ts`).

| Lỗi | Trước | Sau |
|---|---|---|
| 1. Người chỉ nhận việc con thấy thông tin vi phạm / điểm | Tuyến và việc con có mức xử lý, số vi phạm, chi tiết bước; SOS có mô tả sửa tay, kết quả, lịch sử | Máy chủ bỏ hết các phần đó ở `/tuyen`, `/mgmt-tasks/:id` và đường xem việc qua tuyến. Vẫn thấy khung tuyến, người làm, hạn. GVCN, Head, người có bước thật: không đổi |
| 2. Xoá / Hoàn tác "+ Việc con" làm việc chính tự Xong | Việc chính đã tự Mở lại bị Xong lại, có chuông; việc tay cũ cũng bị Xong | Việc có tuyến: đã tự Mở lại thì giữ mở. Việc tay không tuyến: xoá việc con không đổi trạng thái |
| 3. Hàng việc con hiện trong Tuyến mà bấm bị 403 | Dưới lần xử lý đã khép và dưới Bàn giao | Mở được, chỉ xem. Người không có mặt trong tuyến vẫn 403. Một hàm tìm tuyến dùng chung (`khoaTuyenCha`) |

Gốc của lỗi 1: được giao việc con thì máy cũng thêm người đó vào Theo dõi việc chính (N287 ④), nên bộ lọc phải bỏ cả dòng theo dõi do máy thêm. Người được thêm theo dõi bằng tay giữ như cũ.

Số câu SQL trên bản chép thật, trước → sau: `/tuyen` không đổi ở cả 6 ca đo; QT mở việc con 20 → 20; BPXL 32 → 32; GV ngoài lớp mở việc con của SOS 23 → 23, của Trao đổi với PH 29 → 34; TVV mở việc con của GV khác 39 (trước là 403). Không nâng trần nào.

Còn lại, không sửa trong PR này:

1. **Cần PTA quyết.** Người nhận việc con mở thẳng việc chính Trao đổi với PH (`bao-ph:…`, hoặc từ Đang theo dõi) vẫn đọc đủ mức xử lý, mô tả, kết quả, lịch sử, vì N287 ④ (PR-82) cho người theo dõi đọc việc chính.
2. Việc chính có tuyến: xoá việc con mở cuối thì việc chính tự Xong; Khôi phục việc con thì việc chính vẫn Xong. Việc tay không bị.
3. Mô tả / kết quả bị ẩn hiện thành "Chưa có mô tả" / "Chưa có". Đề xuất: bỏ hẳn khối khi người xem không được đọc.
4. [XM] Cây việc tay ba tầng (có từ trước, chưa xác nhận): việc giữa tự xong thì việc trên cùng có thể vẫn mở.

## [XM]

1. "Không xử lý" cũ mà sau đó HV có vi phạm mới: không còn mã lần để gắn, nên không có "+ Việc con".
2. Case, Nhập điểm, Báo cáo PH: PR-83.
3. Việc con của đợt Xử lý vi phạm đã xong vẫn bị tách khỏi việc chính khi HV có đợt mới (như trước).

## Tốc độ + compute (số câu SQL một request, bản chép thật)

| Thao tác | Trước | Sau |
|---|---|---|
| Mở Trao đổi với PH (đang mở / đã xong) | 22 / 22 | 22 / 22 |
| Mở Xử lý vi phạm (GVCN) | 19 | 20 |
| Mở Thi thật đã xong | 15 | 16 |
| Mở việc tay có tuyến | 18 | 18 |
| Mở việc con giao tay của việc khác loại, người đọc được việc chính | 20 | 16–26 tuỳ loại |
| Cùng việc đó, người nhận ngoài lớp (phải dựng tuyến để biết được xem gì) | chưa đo | 23–40 |
| Bỏ xong Trao đổi với PH | 26 | 25 |
| Xong một việc tay / một việc con | 30 / 29 | 30 / 29 |
| Thêm việc con | 28 | 28 |

Không thêm request khi mở panel, trừ panel "Không xử lý", lần xử lý cũ và lần chờ duyệt: thêm 1 GET để vẽ khối Việc con. Bớt một lượt quét đêm.

Trần câu SQL: 23 trần nâng đúng +1 (19 dòng trong `TRAN`: y-thuc của lớp / HV, `giao-viec/xu_ly`, `phoi-hop-sos`, `/my-work/theo-doi`, `/my-work?nguoi=tat-ca` của QL; `TRAN_TUYEN.phoiHop` 18, `.panel` 6; hoàn tác kết quả 108; lô Trao đổi với PH 30). Lý do chung: một câu cố định cho cả lô đọc việc con giao tay (`themViecCon`, chỉ mục `idx_task_cha`), không tăng theo số HV hay số tuyến. Xoá HV giữ trần 102.
