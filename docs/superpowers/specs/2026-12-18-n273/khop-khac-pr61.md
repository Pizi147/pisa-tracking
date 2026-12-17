# PR-61 · Danh sách Công việc — khớp / khác

Nguồn: `ke-hoach-don.md` mục PR-61 (8 ý), lỗi bấm thử PR-59 (`khop-khac-pr59.md` dòng 38, 53) và PR-58. Không mockup (không đổi bố cục, K10). Bấm thử mức ② GỌN (Head, QT, TVV, góc GV) trên bản chép `mig.sqlite` (đã migrate trong scratchpad). Ảnh (KHÔNG commit, K14) ở scratchpad session `anh61/`.

## Sửa

| Ý | Sửa | Kiểm |
|---|---|---|
| ① Số tab nhảy khi mở panel | Gốc: mở panel ghi `viec=` lên URL → `coDichLienKet` đúng → chi nhánh mặc định thành null → danh sách tải lại MỌI chi nhánh (`/my-work?nguoi=tat-ca&cuaToi=0`). Nay "link trỏ một việc" xét LÚC VÀO trang (như `duongHocVienLop`); mở / đóng panel không đổi chi nhánh | Bấm: Head Tất cả · Đã hoàn thành, mở panel — không GET mới, số tab giữ 187 · 228 · 50 · 264 · 1 (`y1-head-daxong-mo-panel`) |
| ② Bàn giao đã xong thiếu tên HV | `/my-work/da-xong`: dòng Chuyển lớp (GVCN · GVBM) có HV của lệnh + "→ lớp đích" như dòng đang mở; Bàn giao đổi GV giữ "Lớp …". Cùng câu SQL (+2 câu con trên dòng bàn giao) | prLpb1 LPB1-4 · `y2-qt-bangiao-daxong-co-hv` |
| ③ "Không có việc quản lý nào của bạn" ở Của GV / Tất cả | "… của bạn" chỉ ở Của tôi (hoặc vai không quản lý); còn lại "Không có việc quản lý nào" (+ bản Anh) | Đọc mã (bản chép không có Vận hành trống ở Của GV / Tất cả) |
| ④ Đổi góc nhìn về Tổng quan | Ở lại mục đang xem nếu góc mới có mục đó (theo `nav` của phiên mới); không có thì về trang đầu. Hộp Lọc: ô Chi nhánh của QL đã có nhãn trong ô → bỏ nhãn "Chi nhánh" lặp phía trên (GV thường giữ nhãn) | Bấm: Head ở HV & Lớp → Giáo viên → vẫn HV & Lớp; Về Head → vẫn HV & Lớp; ở Phân tích → Giáo viên → trang đầu (`y4-*`, `y4b-loc-1280-mot-nhan-cn`) |
| ⑤ Không còn tab việc: tab giữ lại | Vai không dạy / chấm (TVV, CX, GĐCN, BPXL — theo vai của góc đang nhìn) giữ "Ý thức & phối hợp"; GV / Head / QT / Admin giữ tab đầu như cũ | Bấm: TVV 64 (`y5-tvv-tab-giu-ythuc`) |
| ⑥ Đang theo dõi › Vận hành (TVV): việc tay xong vẫn ở nhóm đang làm | **Không tái hiện.** Dựng đúng tình huống trên bản chép (TVV 64 giao việc tay cho GV 4, GV bấm Hoàn thành) → máy chủ trả việc ở `vuaXong`, web hiện ở "Vừa xong 7 ngày"; `invalidate('/my-work')` khớp cả `/my-work/theo-doi`. Không sửa — xem [XM] | Bấm + API |
| ⑦ Lọc Đã hoàn thành mà số tab đếm việc chưa xong | Số trên ô nhóm theo lọc Trạng thái: Đã hoàn thành = số việc xong khớp (máy chủ `dem`, cùng lượt tải); Tất cả = đang làm + xong. Chưa có `dem` thì chưa vẽ số | Bấm: tổng số tab = "730 việc đã hoàn thành" ở đầu trang |
| ⑧ Panel cũ không gửi `phienBan` | Nút Hoàn thành / Đang làm ở panel Vận hành gửi phiên bản đang xem (máy chủ 409 nếu người khác vừa sửa). Hoàn tác từ toast (`nhanh`) không gửi — gọi bằng bản thao tác cũ, máy chủ đã chặn theo cửa Hoàn tác | Đọc mã + `kiemPhienBan` sẵn có |

## Thao tác TRƯỚC → SAU

| Thao tác | Trước | Sau |
|---|---|---|
| Head mở panel ở Đã hoàn thành / Của tôi | Danh sách tải lại mọi chi nhánh, số tab nhảy | Không tải lại, số giữ |
| Lọc Đã hoàn thành | Số tab = việc chưa xong | Số tab = việc đã xong khớp lọc |
| Xem Bàn giao đã xong | "Lớp MB FT 531" | Tên HV |
| Đổi góc nhìn | Về Tổng quan | Ở lại trang (nếu góc mới có) |
| TVV hết việc | Tab "Chấm bài" trống | Tab "Ý thức & phối hợp" trống |
| Giữ nguyên | Mọi thao tác khác của Công việc (Của tôi / Của GV / Tất cả, chọn người, tìm, lọc lớp, Khẩn, Lưu trữ ›, panel, Hoàn tác, Chờ duyệt, Đang theo dõi) | Giữ |

## Bảng K19

| Mã câu | Trả lời | Phép kiểm |
|---|---|---|
| H1 [M] | Số tab Đã hoàn thành dùng chính `dem` của `/my-work/da-xong` (cùng số đầu trang); số đang làm không đổi hàm | Bấm (tổng tab = đầu trang) |
| H3 [B] | Mở panel không còn tải lại danh sách khác chi nhánh | Bấm + mạng (`y1`) |
| E4 [M] | Dòng Bàn giao đã xong vẫn tính cho đúng người (owner không đổi), thêm HV | LPB1-4 |
| E1 [B] | Hoàn tác nhanh của nút Hoàn thành giữ như cũ (không gửi phiên bản) | Đọc mã |
| F3 [M] | Không đổi quyền: góc nhìn chỉ đổi trang khi `nav` của phiên mới có mục | Bấm (Phân tích → GV về trang đầu) |

## Tốc độ + compute

- `/my-work`: không đổi máy chủ. Web: mở panel ở Công việc của Head nhiều chi nhánh bớt 1 GET `/my-work?nguoi=tat-ca` (mọi chi nhánh) mỗi lần mở / đóng panel.
- `/my-work/da-xong`: cùng số câu (2 câu con chỉ trên dòng bàn giao, cùng câu SQL); trần ở `tocDoDuong.ts` không đổi.

## [XM] cho PTA

- ⑥ không tái hiện (máy chủ + web đúng với việc tay giao cho người khác rồi người đó làm xong). Cần ảnh / tài khoản lúc PR-58 thấy lỗi. Một khả năng khác: việc chính Lộ trình mới do TVV giữ hiện ở Đang theo dõi "Đang ở Lộ trình mới · {TVV}" (N204 H1) — đúng luật, không phải việc xong.
- ② `viecDaXong.ts` nằm ở `phanTich/` (ngoài `mywork*` của kế hoạch) — chỉ sửa khối Bàn giao.
- ① mở trang bằng link `?viec=` (chuông) thì cả lượt xem trang đó dùng "mọi chi nhánh" tới khi rời trang (như HV & Lớp).
- Thấy khi bấm (ngoài phạm vi, PR-62): panel Nhập điểm đã xong trước hạn vẫn hiện Hạn đỏ ⚠.
