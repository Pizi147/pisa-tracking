# GVCN chọn bước phối hợp SOS trước khi mở tuyến (N434)

> Trạng thái: **DUYỆT 24/12 18:31, chủ SP chọn cách B.** Chưa code; kế hoạch `ke-hoach.md` cùng thư mục, làm sau N430 và N427. Khung: `thiet-ke/v70/chon-buoc-sos.html`, dựng theo ô 1, 2, 3B, 4.
> Lời chủ SP nguyên văn: `grep -n "^| N434 " plan.md`.

## 1. Mục đích

SOS vừa chốt (đủ điểm, hoặc đủ điểm sau khi huỷ môn) thì GVCN quyết lần này cần những bước phối hợp nào, rồi mới giao việc cho TVV, BPXL, CX, GĐCN. Người khác không nhận việc thừa; hạn tính từ lúc bước được chốt.

**Không làm:** không đổi mức SOS, không đổi Case / phương án, không cho GVCN bỏ bước mà cấp trên không biết, không áp cho HV đang có tuyến mở.

**Coi là hỏng nếu:** HV SOS nằm im vì GVCN quên chọn hoặc Head quên duyệt.

## 2. Đã có gì

- 08/12 đã làm đúng bước này một lần (N160, khung v35 i1–i6, máy chủ #2758) rồi gỡ ngay tối đó theo lời chủ SP (N170: "Thôi bỏ luật là cần GVCN xác nhận SOS và chọn bỏ bước phối hợp đi nhé, mặc định vẫn phải làm hết"; N179 ① giữ như vậy). Lần đó **không có phần duyệt**. Lời mới thắng lời cũ, nên N434 được duyệt thì sửa N170, N179 ① và phần "việc con hiện ngay" của N91.
- Code cũ dùng lại được: `4204c04b7`, `a9fb5a9e7` (gỡ ở `3aebba0ce`), ghi chú `2026-12-09-lam-not/ban-giao-sos-chon-phoi-hop.md` mục 1–3.
- Nay từng bước đã có "Đề nghị bỏ" kèm lý do, Head duyệt, 3 ngày không trả lời thì theo người gửi (N334).

Số đo trên bản chép tới 17/12: 124 lần lên SOS, đa số 2–3 bước. Bước bị bỏ tay: 2. Lượt "Đề nghị bỏ": 0 (nút có từ 11/12). Bước còn chờ 194, đã xong 167. Xong trung bình: GVCN meeting 4,5 ngày, Trao đổi với PH 5,6 ngày. Còn chờ quá 5 ngày: Trao đổi với PH 25/54, GVCN meeting 20/52, Meeting CX/GĐCN 38/69.

→ Bước đang trễ sẵn, nên phần chờ không được cộng thêm nhiều ngày.

## 3. Các cách làm

| | Cách A (đúng lời chủ SP) | Cách B (PTA khuyên) |
|---|---|---|
| Tích hết | Bấm "Mở tuyến", mở ngay, không cần duyệt | Như A |
| Bỏ bớt | Cả tuyến chờ Head / GĐCN duyệt rồi mới mở | Bước còn tích chạy ngay; chỉ bước bị bỏ chờ duyệt |
| Hạn 5 ngày | Từ lúc được duyệt | Bước còn tích: từ lúc GVCN bấm. Bước bị từ chối bỏ: từ lúc từ chối |
| Đổi lấy | Head thấy đủ rồi mới chạy; HV có thể chờ thêm tới 3 ngày | Không ai chờ; dùng lại gần hết "Đề nghị bỏ" đang có, ít code mới |

Cách thứ ba đã loại: giữ như nay, chỉ nhắc nút "Đề nghị bỏ". Người khác vẫn nhận việc trước khi GVCN quyết, trái ý chủ SP.

**Chủ SP chọn:** cách B, 24/12 18:31 ("ok theo lời bạn đi nhé, viết plan cho phần SOS mới luôn").

## 4. Luật

1. Bước chọn là việc của GVCN, tên "Chọn bước SOS · MTn", hạn 1 ngày. Panel không có nút Hoàn thành, không có Kết quả, không có "+ Việc con"; khối Tuyến đứng trên Case & phương án.
2. Mặc định tích hết. Bỏ tích thì hiện một ô chữ ngay dưới dòng đó để GVCN tự gõ lý do, bắt buộc, không có nút chọn sẵn (chủ SP 24/12 18:12). Ô trống hoặc dưới 3 chữ cái thì nút chính tắt.
3. Nút chính luôn là "Mở tuyến". Có bước bị bỏ thì bấm là vừa mở vừa gửi Head duyệt phần bỏ.
4. Người duyệt: ai có quyền duyệt hiện nay (Head, GĐCN, Quản trị). Một thẻ ở Chờ duyệt cho mỗi HV, ghi hết các bước bị bỏ kèm lý do. Từ chối thì bước đó vẫn làm.
5. Head, GĐCN, Quản trị tự chọn thay GVCN thì không cần duyệt.
6. Mở tuyến xong: việc con sinh cho đúng người, bước "Chọn bước phối hợp" thành bước ✓ đầu tuyến, bước bị bỏ hiện ✕ kèm lý do và Khôi phục.
7. Trước khi mở, TVV, BPXL, CX, GĐCN không có việc, không có tin.

**Chống kẹt (duyệt cùng cách B):** hết hạn 1 ngày mà GVCN chưa chọn thì đêm đó máy mở đủ bước. Head quá 3 ngày chưa trả lời thì theo GVCN (N334 đang chạy như vậy).

## 5. Ca hiếm

| Ca | Xử lý |
|---|---|
| Thi thật trong 21 ngày (N165) | Meeting CX/GĐCN bỏ tích sẵn, không cần lý do, không cần duyệt |
| Sửa điểm, hết SOS trước khi chọn | Việc chọn tự khép; thẻ đang chờ duyệt tự rút |
| Sửa điểm, mức SOS tăng sau khi mở | Bước mới tự thêm như nay |
| Mức SOS đổi khi đang chọn | Danh sách bước theo mức mới; ô đã bỏ giữ nguyên nếu bước còn đó |
| MT mới cũng SOS | Việc cũ khép như nay (N331) |
| Bỏ hết bước | Cho gửi, cần duyệt; duyệt xong việc chính khép |
| Lớp có nhiều HV SOS | Một dòng "n HV" (N409), chọn riêng từng HV (N374) |
| GVCN đổi giữa chừng, HV chuyển lớp | Việc chọn theo GVCN mới, như việc chính SOS nay |
| Bấm nhầm | Hoàn tác khi chưa ai đụng việc vừa sinh; đã đụng thì dùng Khôi phục / Đề nghị bỏ từng bước |
| HV đang có tuyến mở lúc bản mới lên | Giữ nguyên, không áp ngược |

## 6. Tệp đụng

Máy chủ: `yThuc/phoiHop.ts` (`syncSosCoordination`, bỏ bước), `yThuc/deNghiBo.ts`, `yThuc/sosCha.ts` (hạn việc chính), `duyet/yeuCau.ts`, `mywork.ts`, `tuyen.ts`, việc đêm (tự mở khi quá hạn). Chung: `shared/domain/yeuCauDuyet.ts`, `sos.ts`. Web: `congViec/PanelViec.tsx` (`PanelViecChinhSos`), `yThuc/KhoiTuyen.tsx`, `BangPhoiHop.tsx` (`FormBo`), Chờ duyệt.

Trùng tệp với N430 (hạn BPXL) và N427 (hạng mục) đang chạy → làm **sau khi hai phần đó vào main**, một PR riêng.

## 7. Phép kiểm phải có

- SOS chốt: chỉ GVCN có việc; TVV, BPXL, CX, GĐCN không có dòng, không có tin.
- Tích hết → đủ việc con, hạn 5 ngày từ lúc bấm. Bỏ một → bước còn tích chạy ngay, bước bỏ chờ duyệt; thiếu lý do thì máy chủ từ chối.
- Duyệt / từ chối / rút lại / Head quá 3 ngày / GVCN quá 1 ngày: việc và hạn đúng từng nhánh; bấm hai lần không sinh trùng.
- Hoàn tác trả đúng như trước; mười ca ở mục 5.
- Người ngoài chi nhánh không chọn, không duyệt được.
- Thử trên bản chép dữ liệu thật: tuyến đang mở không đổi một dòng.
- Tốc độ: lưu điểm không thêm câu; `/my-work` GVCN không vượt trần hiện có.
