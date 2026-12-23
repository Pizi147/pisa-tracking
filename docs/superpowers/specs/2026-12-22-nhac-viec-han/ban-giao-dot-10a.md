# Bàn giao · dot-10a (Đợt 10, Việc 1, 2, 3, 5, 6)

Nhánh `claude/dot-10a-han-nhac-viec-2ff861`, gốc `91ba7cfb9`. Kế hoạch: `ke-hoach-dot-10.md`. Việc 4, 7–11 là của `dot-10b`. Đã gộp `dot-10b` (`a88aa36d4`) vào nhánh; PR đặt nền là nhánh 10b, 10b vào main trước.

## Trạng thái
| Việc | Trạng thái | Phép kiểm |
|---|---|---|
| 1 · Hạn mới chỉ áp việc mới | xong | `prDot10` (Dot10-1a…1i) |
| 2 · Hạn có giờ | xong | `prDot10` (Dot10-2a…2o) |
| 3 · Khung Nhắc việc | xong | `prDot10` (Dot10-3a…3d), `prChuongV2` (TB3-1) |
| 5 · Hạn chuyển lớp theo tuần vào lớp | xong | `prDot10` (Dot10-5a…5k) |
| 6 · Head không duyệt thì làm theo người gửi | xong | `prDot10` (Dot10-6a…6i) |

## Việc 1: việc đang mở không đổi hạn
Danh sách Công việc của 85 người, cùng một bản chép, mã trước và mã sau (đã migrate). So khoá việc, hạn, trạng thái Muộn:

| Ngày giả | Số việc trước / sau | Muộn trước / sau | Lệch |
|---|---|---|---|
| 23/12/26 (ngày lên bản) | 19.328 / 19.328 | 12.623 / 12.623 | 0 |
| 25/12/26 (sau ngày áp dụng) | 19.328 / 19.328 | 14.056 / 14.056 | 0 |

- Migrate thêm bản hạn mặc định mới, áp việc sinh từ hôm sau ngày lên bản; khoá `pr_dot10_ngay_ap_dung` giữ ngày đó (rỗng = áp từ đầu, chỉ ở dữ liệu demo). Việc 6 có khoá riêng `tu_duyet_tu`, ghi cùng ngày.
- Cơ sở dữ liệu dựng mới bằng `init-ban-chinh` có sẵn bản hạn mới và hai khoá, áp từ ngày khởi tạo; migrate sau đó không còn việc (DEPLOY-1b2, 1c). Bảy con số chỉ ở `prDot10Han.ts`.
- Quản trị › Hạn mặc định sau khi lên bản: các dòng đổi hiện "gốc: 5 ngày · Về gốc".
- Chữ hướng dẫn hiện số mới ngay lúc lên bản, sớm hơn ngày áp dụng một ngày.
- Giới hạn: việc Trao đổi với PH về vi phạm sinh trong 2 ngày đầu sau ngày áp dụng, nếu HV Tạm dừng rồi Quay lại thì được cộng 4 ngày thay vì 2. Không việc nào bị ngắn hạn.

## Việc 2: hạn có giờ
- Giờ nằm ở bảng `viec_han_gio`, chỉ có tác dụng khi ngày của nó trùng hạn hiện tại; việc không có giờ giữ nguyên như cũ.
- Trần câu SQL nâng vì đọc bảng giờ một lần mỗi request: `phoiHopCase` 20 → 21, `suaHanBaoPh` 29 → 33, việc con SOS 50 → 51, tuyến Phối hợp 18 → 19, xem việc 30 → 31, báo PH theo lô 24 → 25, xoá HV 107 → 108, TVV `/my-work` 20 → 21. `/my-work` các vai khác không tăng câu.
- 8 băm JSON Công việc chụp lại: 3.894 dòng việc trùng, chỉ khác chữ gợi ý của hai nhóm (Việc 1).

## Việc 3: khung Nhắc việc
- "7 ngày tới" tính cả hôm nay (hôm nay + 6), khớp khung mockup 22/12 → 28/12. Khẩn / bị trả lại có hạn xa hơn hoặc không hạn vẫn ở Sắp tới.
- Số trên nút = Hôm nay + Muộn (+ yêu cầu chờ duyệt); Sắp tới không tính.
- "Trao đổi với PH" ghi rõ về việc gì, mỗi loại một nhóm.

## Việc 5: hạn chuyển lớp theo tuần vào lớp
- Bàn giao, Trao đổi với PH, Nhận thông tin: "Từ tuần" → Chủ nhật trước tuần vào lớp, không sớm hơn hôm nay. Việc Nhận thông tin nhiều HV lấy HV vào sớm nhất.
- Đổi tuần khi chưa xác nhận bàn giao, khôi phục kèm dời tuần → hạn tính lại. Hạn người dùng tự chọn không đổi.
- Lớp dời tuần Final: lệnh "Từ tuần" còn chờ, chưa xác nhận lấy hạn theo tuần vào lớp, kể cả lệnh lập trước ngày lên bản (trước đây thao tác này cũng tính lại hạn).
- Đổi mốc hiệu lực đổi GV → hạn Nhận thông tin · Đổi GV còn mở tính lại; mốc sớm nhất đã áp dụng thì giữ hạn.
- Trần câu SQL: `ghiBaoPh` 32 → 33 (giờ của hạn), Lộ trình mới · Lớp khác 269 → 271 (giờ của hạn + hạn Nhận thông tin).
- Database mới (init): lần migrate đầu thêm bản hạn mặc định Đợt 10, lần hai không đổi gì (SO-4b).
- Bản chép, mã trước ↔ mã sau Việc 5 (23/12, 85 người): 19.328 | 19.328 dòng, Muộn 12.623 | 12.623, lệch 0.

## Việc 6: Head không duyệt thì làm theo người gửi
- Lượt quét hằng ngày: thẻ gửi từ `tu_duyet_tu`, qua ngày cuối mà Head chưa trả lời → đi đúng đường Duyệt của thẻ đó, người duyệt trống, lý do "Tự duyệt vì quá hạn". Người gửi và Head mỗi người một tin.
- Không làm được vì luật (HV đã nghỉ, hạn đề nghị đã qua, WL chưa có thư…): thẻ ở lại Chờ duyệt, ghi lý do, báo một lần. Người gửi sửa thẻ thì thử lại. Việc cần người bấm xác nhận thì Head tự làm.
- Lỗi máy: ghi log, lượt sau thử lại, không báo ai.
- Bộ mẫu ghi `tu_duyet_tu` = ngày mẫu, nên các thẻ quá hạn có sẵn vẫn chờ.
- Tự duyệt ghi người gửi làm người theo dõi ở chỗ Head bấm thì ghi Head.

Thẻ đang chờ trên bản chép, mã trước và mã sau (cả hai nâng cấp từ cùng bản gốc, rồi chạy lượt quét):

| Ngày quét | Tổng thẻ | Đang chờ trước quét | Còn chờ sau quét, mã trước / mã sau | Tin mới, mã trước / mã sau | Thẻ cũ bị tự duyệt theo luật mới |
|---|---|---|---|---|---|
| 23/12/26 | 574 | 7 | 2 / 2 | 8 / 8 | 0 |
| 30/12/26 | 574 | 7 | 2 / 2 | 8 / 8 | 0 |

5 thẻ khép ở cả hai bên là luật tự chốt có từ trước (ý thức, giữ PA của GV). Ba thẻ khác nhau đúng câu lý do: "Quá 5 ngày Head chưa duyệt" → "Quá hạn Head chưa duyệt".

## Rà sâu (10 lỗi + 1 lỗi quyền, đã sửa, phép kiểm Dot10-7a…7m)
- Thẻ quá hạn quay về Chờ duyệt (khôi phục Case / PA / lượt, mở lại Case, Hoàn tác lệnh chuyển lớp, khôi phục HV): hạn duyệt tính lại từ hôm nay, một hàm `moiHanThe`. Chỉ thẻ thuộc diện tự duyệt; thẻ còn hạn, thẻ gửi trước ngày áp dụng giữ hạn. Đặc tả không nói chỗ này.
- 20 thẻ gặp lỗi máy không chặn thẻ sau; Head huỷ quyết định thẻ không thuộc diện tự duyệt thì không hiện "Chưa làm theo được".
- Giờ của hạn hiện và được tính ở việc chính SOS, tab Ý thức (Tình hình học tập), việc con mới tạo.
- Việc giao tay: Hoàn tác đổi giờ trả đúng ngày; nay có nút "Bỏ hạn" theo `thiet-ke.md` (việc không có hạn mặc định thì là "Bỏ hạn").
- Huỷ lệnh chuyển lớp: việc Kết quả Final lấy hạn sớm hơn giữa hạn đang có và hạn tính từ hôm nay.
- Trần `QL /my-work?nguoi=tat-ca` 79 → 82: bảng giờ, thẻ quá hạn chờ tự duyệt, mốc `tu_duyet_tu`; hai câu sau tối đa một lần mỗi phút.

- Trần ra lệnh cả lớp 96 → 97, huỷ 87 → 88: một câu cập nhật hạn Nhận thông tin mỗi lô, 10 HV và 20 HV cùng thêm đúng một câu.
- `migrate` trên bản chép chạy ba lần liền: EXIT 0, từ lần hai "Không có gì để nâng cấp", 137 bảng và 197.204 dòng không đổi số.

## PTA rà lần cuối (23/12, sáu chỗ đã sửa, phép kiểm Dot10-5i, 6b2, 7d, 7d2, 7p…7u)
Ba dòng đầu là PTA chốt, chờ chủ SP xem.
- Người gửi sửa nội dung thẻ (kể cả đổi tuần): hạn duyệt như thẻ mới gửi hôm nay, lý do lỗi cũ bỏ. Lưu không đổi gì thì giữ hạn và lý do.
- Head huỷ quyết định, còn hạn hay quá hạn: thẻ mang dấu "Head đã huỷ", web không tự duyệt nữa kể cả khi người gửi sửa. Thẻ ghi "Head đã huỷ, chờ Head trả lời lại". Đề nghị đổi hạn của việc giao tay do người giao huỷ thì chữ vẫn là "Head".
- Lệnh chuyển lớp tự duyệt: dải chuyển lớp và Tuyến ghi "Tự duyệt · quá hạn", nhật ký ghi Hệ thống; chưa chuyển được thì báo cả người gửi và Head của lớp nguồn. Cột `nguoi_ra_lenh` vẫn là người gửi (cột bắt buộc có người); nhận ra bằng `LENH_TU_DUYET_SQL`.
- GĐCN phụ trách việc được chuyển đổi được giờ của hạn; GV thường vẫn không.
- Nhật ký việc giao tay hiện cả giờ của hạn.
- Đề nghị sửa lộ trình vào bộ kiểm chung của tự duyệt: đạt sẵn.

Có từ trước, chưa sửa: ngày ở Nhật ký việc giao tay lấy theo giờ quốc tế, nên việc làm trước 7 giờ sáng ghi ngày hôm trước.

## Người dùng bấm thử (12 tình huống × 7 vai, sau khi gộp 10b)
Phần chính chạy đúng: hạn mới, giờ, chuyển lớp theo tuần, tự duyệt. Đã sửa, phép kiểm Dot10-7n, 7o:
- Chờ duyệt: chữ dài đẩy nút Duyệt ra ngoài màn ở 1440 → chữ xuống dòng, cột hạn và hai nút luôn còn trên màn (1440, 1280).
- Bước Phối hợp đã bỏ ghi "Chưa hoàn thành" → "Đã bỏ"; vẫn bấm được để hoàn thành.
- Thanh đếm ngược của thẻ Ý thức luôn 5 vạch → theo số ngày của hạn.
- "Chuyển lớp W2 JAN · vào 2027" → một mã tuần "W2 JAN 2027".
- Chuông kết quả Đề nghị đổi hạn thiếu tên việc → có tên việc.

Có từ trước, chưa sửa: tiêu đề trang Công việc bị cắt với người nhiều chi nhánh khi cột "Lớp của tôi" đang mở.
