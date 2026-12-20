# Khớp / khác · PR-79: Việc con ở mọi việc, việc con và việc chính độc lập (N283, N284, N289 c, N291 ⑥)

Nguồn: `ke-hoach-pr79.md`, `prompt-pr79-viec-con-moi-cho.md`. Luật: N283, N284, N289 c, N291 ⑥, N295 ⑳ ㉑ ㉒, N105, N137, N212, N251; K4, K5, K6, K8, K11, K18, K19, K22. Không có mockup (C2: đưa nút và khối sẵn có tới mọi chỗ). Có migrate: chỉ trigger SOS, không đổi dòng dữ liệu.

## Thao tác TRƯỚC → SAU

| Chỗ | TRƯỚC | SAU | Phép kiểm (`prN283`) |
|---|---|---|---|
| Bỏ Hoàn thành | Phải tải lại trang mới có "+ Việc con" | Nút, trạng thái, Khẩn cấp, Xoá đổi ngay | "cập nhật ngay…" |
| Việc đã xong / dừng (mọi loại ở ma trận) | Không có "+ Việc con" | Có. Thêm xong việc chính vẫn xong, việc con hiện trong Tuyến | "mọi loại việc đã xong…" |
| Panel việc con giao tay | Không có "+ Việc con" | Có. Việc mới gắn vào việc chính, Tuyến vẫn hai tầng | "việc con giao tay…" |
| GVCN mở bước Trao đổi với PH của TVV | Chỉ xem | Thêm được việc con, không sửa được gì khác của bước | "N289 c…" |
| Người giao việc tay | Không thêm được nếu không phải Vận hành | Thêm được | "việc tay: việc con còn mở…" |
| Lần xử lý vi phạm đã xong | Không thêm được | Thêm được, gắn đúng lần đang xem | "Xử lý vi phạm đã xong…" |
| Việc con cuối xong, việc chính là việc tay | Việc chính vẫn mở | Việc chính tự xong, có lịch sử và Hoàn tác; hỏi người vừa bấm (mục N295) | "việc tay: việc con cuối…" |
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

## Ba ý N295 (chủ SP 20/12)

| Chỗ | Trước | Sau | Phép kiểm |
|---|---|---|---|
| ㉑ Việc con cuối xong (sửa N284 ④) | Việc chính tự xong, không hỏi ai | Vẫn tự xong trong cùng lần lưu. Người vừa bấm thấy hộp "Hoàn thành việc chính?": nút chính Hoàn thành, nút phụ Để mở; Esc, ✕ hay bấm nền = vẫn xong | `prN283` 4 ca N295, bấm thử |
| ㉑ Người phụ trách việc chính | Tin của việc con, có lúc thêm tin nữa | Một tin "Xong" cho việc chính; chính họ bấm thì không có tin | như trên |
| ㉑ Bấm "Để mở" | – | Việc chính mở lại đúng như trước khi tự xong (tiến độ, lý do ngưng, ngày xem lại, người hỗ trợ, hạn), ghi nhật ký; tin cũ đổi thành "Mọi việc con đã xong", không gửi tin thứ hai | như trên |
| ㉑ Bấm Hoàn tác ngay trên thông báo | Việc con mở lại, việc chính vẫn xong, tin còn ở chuông | Trả cả việc con lẫn việc chính về đúng trạng thái và hạn trước khi bấm, gỡ tin, đóng hộp, ghi nhật ký. Lần xong sau vẫn tự xong như thường | `prN283` ca "Hoàn tác ngay…", bấm thử |
| ㉑ "Mở lại" việc con về sau | Việc chính giữ xong | Không đổi (N284); gỡ tin Xong chưa đọc | `prN283` |
| ⑳ GVCN mở lại việc chính SOS | Việc không về danh sách | Về Công việc của GVCN, kể cả khi mọi việc con đã xong | như trên |
| ㉒ Xoá việc chính còn việc con | Hộp xoá không nói gì về việc con | "Xoá cả n việc con" | như trên |

- Hộp hiện ở mọi đường xong việc con, vì máy chủ báo kèm câu trả lời của lần lưu. Việc do máy đóng (quá hạn, dọn HV) không có hộp, vẫn có tin.
- Một lần lưu làm nhiều việc chính tự xong: một hộp, liệt kê tên. Bấm "Để mở" mà có việc vừa bị người khác đổi thì chỉ việc đó đứng yên và được báo tên; các việc còn lại vẫn mở.
- "Để mở" gặp lỗi mạng hoặc lỗi lưu: hộp ở lại để bấm lại.
- "Để mở" chỉ nhận đúng người vừa xong việc con cuối và đúng lần tự xong đó. Người khác bị từ chối (403), việc đã đổi từ lúc đó thì báo lại (409). Không mở thêm quyền nào trên việc chính; hộp chỉ có tên việc.
- Hoàn tác chỉ trả việc chính nếu nó tự xong do đúng lần bấm đó và từ đó chưa ai đổi. Đã xong từ trước, hoặc đã có người tự đổi trạng thái thì để nguyên. Một lần bấm làm nhiều việc chính tự xong thì trả tất cả. Máy chủ tự kiểm từng việc theo nhật ký, không tin danh sách web gửi lên.
- Việc con chưa bắt đầu mà bấm Hoàn thành rồi Hoàn tác thì về lại Chưa bắt đầu (trước đây thành Đang xử lý).
- ㉒ đã kiểm: xoá việc chính đưa cả cây việc con vào Thùng rác, Hoàn tác trả lại đủ. Riêng xoá việc Bàn giao KHÔNG xoá việc con giao tay, nên hộp đó không ghi câu này.
- Bấm thử thấy và sửa: chuông đọc tin "Mọi việc con đã xong" thành "✓ Xong"; một lần Esc đóng cả hộp lẫn thông báo "Hoàn tác".
- Agent đóng vai người dùng (20 ca, 8 người, đủ vai) tìm thêm và đã sửa: việc con giao tay của SOS mở lại mà tin "Xong" còn ở chuông; hai điểm về nút "Để mở" ngay trên.
- Số câu SQL: lần lưu có đổi trạng thái việc con SOS +2 câu đọc theo chỉ mục. Nâng hai trần đúng +2: Hoàn tác thu hồi 44 → 46, lưu điểm FT chốt lượt 191 → 193. Không thêm request; riêng "Để mở" là một request.
- `ponytail:` một chú thích mới ở `xetTuXongSos`: người xong việc con trong vòng 5 giây sau khi máy vừa dọn cùng lượt đó thì không có hộp, tin vẫn có.

## Không đổi vì luật

- Việc có Kết quả riêng (Trao đổi với PH, Tình hình, Meeting…): việc con xong hết không tự xong việc đó (N105).
- Vi phạm: Tuyến chỉ xong khi cả họp và Trao đổi với PH xong.
- Hoàn tác cả lượt (ví dụ Hoàn tác chuyển lớp) vẫn trả việc chính tự xong về như trước, vì đó là trả nguyên trạng chứ không phải việc con kéo việc chính.

## Rà PTA trên #3225 (20/12)

Cả ba lỗi tái hiện được bằng phép kiểm đỏ trước khi sửa (`prN283.tests.ts`).

| Lỗi | Trước | Sau |
|---|---|---|
| 1. Người chỉ nhận việc con thấy thông tin vi phạm / điểm | Tuyến và việc con có mức xử lý, số vi phạm, chi tiết bước; SOS có mô tả sửa tay, kết quả, lịch sử | Máy chủ bỏ hết các phần đó ở `/tuyen`, `/mgmt-tasks/:id` và đường xem việc qua tuyến. Vẫn thấy khung tuyến, người làm, hạn. GVCN, Head, người có bước thật: không đổi |
| 2. Xoá / Hoàn tác "+ Việc con" làm việc chính tự Xong | Việc chính đã tự Mở lại bị Xong lại, có chuông; việc tay cũ cũng bị Xong | Xoá việc con không đổi trạng thái việc chính, có tuyến hay không (bảng dưới, điểm 2) |
| 3. Hàng việc con hiện trong Tuyến mà bấm bị 403 | Dưới lần xử lý đã khép và dưới Bàn giao | Mở được, chỉ xem. Người không có mặt trong tuyến vẫn 403. Một hàm tìm tuyến dùng chung (`khoaTuyenCha`) |

Gốc của lỗi 1: được giao việc con thì máy cũng thêm người đó vào Theo dõi việc chính (N287 ④), nên bộ lọc phải bỏ cả dòng theo dõi do máy thêm. Người được thêm theo dõi bằng tay giữ như cũ.

Số câu SQL trên bản chép thật, trước → sau: `/tuyen` không đổi ở cả 6 ca đo; QT mở việc con 20 → 20; BPXL 32 → 32; GV ngoài lớp mở việc con của SOS 23 → 23, của Trao đổi với PH 29 → 36; TVV mở việc con của GV khác 39 (trước là 403). Không nâng trần nào.

Ba điểm PTA quyết thêm (Tin 9, 20/12), đã làm:

| Điểm | Trước | Sau |
|---|---|---|
| 1. Người theo dõi việc chính chỉ vì giữ việc con, mở thẳng việc chính | Đọc đủ mức xử lý, mô tả, kết quả, lịch sử | Ra khối chỉ đọc như đường qua tuyến. Một hàm lọc (`kinVeCon`) cho chi tiết việc, tệp, Đang theo dõi, chữ tin chuông, đường mở từ chuông, tên việc trong tin "@". Dòng theo dõi và tin chuông giữ nguyên. Người thêm tay, người có bước thật, GVCN, Head: không đổi |
| 2. Xoá việc con mở cuối | Việc chính có tuyến tự Xong | Trạng thái việc chính không đổi, cả lúc Khôi phục (N284). `prTuyenLe` TLE-8, TLE-P3c đổi theo |
| 3. Người không được đọc mô tả / kết quả | "Chưa có mô tả" / "Chưa có" | Bỏ hẳn khối (K8) |

Bấm lại thấy và sửa thêm, cùng đường này:

- Bấm chuông của Xử lý vi phạm / Đã thực hiện mà Đang theo dõi không có dòng: không mở gì, hoặc địa chỉ đúng mà cột phải trống. Giờ mở đúng panel; tải lại trang vẫn ở Đang theo dõi; đóng panel không hiện lại việc cũ.
- Xử lý vi phạm của đợt đã khép: người giữ việc con bị 403, việc con không có "Quay lại việc chính". Giờ mở khối chỉ đọc của lần xử lý mới nhất.

Cần PTA biết:

1. Bình luận của việc chính KHÔNG che nội dung: N220 (chủ SP 14/12) cho người trong hệ việc đọc và viết bình luận, kể cả người giữ việc con. Chỉ che tên việc. Muốn che cả bình luận thì phải đổi N220.
2. Ngoại lệ hẹp của N278 ④: người có mặt nhờ việc con mở được khối chỉ đọc của Đã thực hiện và của đợt Xử lý vi phạm đã khép, không có nội dung. Vai khác giữ như cũ.
3. "Thêm tay" tính cả "@" trong bình luận: được nhắc tên thì đọc đủ việc chính. Bỏ theo dõi rồi thêm lại ngay trong lúc còn Hoàn tác thì trả lại dòng cũ, vẫn bị che.
4. Phân biệt theo giờ: dòng theo dõi trùng giờ tạo hoặc giờ đổi người của việc con là do máy thêm; thêm tay sau đó đổi giờ của dòng. Có phép kiểm cho thêm tay trước, thêm tay sau, đổi người, hai việc con cùng giờ.
5. [XM] Cây việc tay ba tầng (có từ trước, chưa xác nhận): việc giữa tự xong thì việc trên cùng có thể vẫn mở.
6. Nhỏ, chưa sửa: ở khối chỉ đọc của Đã thực hiện, bước "GVCN xử lý" trong Tuyến không có nhãn "Việc này".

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

Trần câu SQL: 23 trần nâng đúng +1 (19 dòng trong `TRAN`: y-thuc của lớp / HV, `giao-viec/xu_ly`, `phoi-hop-sos`, `/my-work/theo-doi`, `/my-work?nguoi=tat-ca` của QL; `TRAN_TUYEN.phoiHop` 18, `.panel` 6; hoàn tác kết quả 108; lô Trao đổi với PH 30). Lý do chung: một câu cố định cho cả lô đọc việc con giao tay (`themViecCon`, chỉ mục `idx_task_cha`), không tăng theo số HV hay số tuyến. Sáu trần nâng thêm cho N295 ㉑ (+2 câu đọc theo khoá mỗi lần lưu đổi trạng thái việc con SOS): Hoàn tác thu hồi 44 → 46, lưu điểm FT 191 → 193, xoá HV 102 → 104, Chuyển lớp · Lớp khác 260 → 262, TVV ghi Trao đổi với PH 28 → 30, Mở lại 29 → 30 (+1, gỡ tin Xong).
