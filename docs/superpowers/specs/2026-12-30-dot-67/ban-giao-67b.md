# Bàn giao 67b · Tin và quyền xem (N563, N565, N566) và hai lỗi

Nhánh `claude/dot-67b-1b5b90`, cắt từ `90bc78807`. Không migrate, không mở PR. Chưa chạy `npm run check` (PTA chạy khi ghép).

## Đã làm
| Ý | Nay chạy thế nào |
|---|---|
| **N563** BPXL có tin khi chuyển ngay | Chuyển lớp, Lộ trình mới, Học tiếp sang lớp khác, Chốt cuối khoá làm "Ngay": BPXL có một tin "{HV} chuyển lớp · A → B · Ngay hôm nay", bấm mở hồ sơ HV, không sinh việc. Nhiều HV sang cùng lớp thì gom một tin, bấm mở lớp |
| Người nhận | Đúng người mà lần chuyển hẹn tuần sẽ giao: người đang giữ việc của HV đó, rồi người đang giữ việc mở của lớp đến, rồi BPXL nhận lớp / ít việc nhất |
| Hộp báo trước | Thêm một dòng "Nhận thông tin · Chuyển lớp · BPXL {tên} · Chỉ báo tin". Số việc ở tiêu đề không đổi. Panel Chuyển lớp có dòng tương tự ở "việc tự giao" |
| **N565** Head có tin khi lớp thiếu GV | Xoá tài khoản làm lớp trống GVCN hoặc GV môn: Head của chi nhánh có một tin, gộp với "n việc chưa có người", ghi tên GV đã nghỉ, lớp nào thiếu ô nào (kể 3 lớp, còn lại "+n lớp") |
| **N566** GVCN lớp mới xem tiến trình | Người đang giữ việc "GVCN nhận thông tin" đọc được tiến trình của đúng lần chuyển đó |
| Đầu khung việc "GVCN nhận thông tin" | Ghi lớp của việc (lớp mới). Việc giao tay vẫn ghi lớp HV đang học |
| Đổi tuần chuyển | Tin "Trao đổi với PH" chưa đọc của TVV đổi theo tuần, lớp, hạn mới, cả khi nằm trong tin gom. Tin đã đọc giữ nguyên |

Hoàn tác, Huỷ chuyển, Về lộ trình cũ gỡ tin N563 chưa đọc. Khôi phục tài khoản gỡ tin N565 chưa đọc.

Không gửi tin N563 cho: chính người bấm · người đã có tin "HV chuyển vào lớp" (GV lớp đến, Head) · BPXL đã xác nhận việc của HV đó (họ có tin "Cập nhật").

## Quyền: ai nay đọc được thêm gì
- **Chỉ một nhóm:** người đang giữ việc con "GVCN nhận thông tin", qua `GET /tuyen/chuyen_lop_lo/:khoa` của đúng lần chuyển đó (`xemTuyen`, `server/src/yThuc/tuyen.ts`).
- **Đọc được:** tên bước, người, hạn, trạng thái, tên HV và lớp của lần chuyển. Danh sách trường viết tay, trường mới thêm sau không tự lộ.
- **Không đọc được:** nội dung bước, việc của bước người khác, việc giao tay trong tuyến. Bước của người khác bấm không mở.
- **Không mở đường ghi nào.** Theo dõi, bỏ theo dõi, xem việc của bước vẫn đi qua cổng cũ (404).
- **Vẫn bị chặn** (67b-11): GVCN lớp khác · GV bộ môn lớp mới, lớp khác · người giữ việc của lần chuyển khác · TVV chi nhánh khác. Giao việc cho người khác hoặc hết vai thì mất quyền ngay.

## Phép kiểm
- `prDot67b` 14 ca. Ca 1 đến 13 đỏ trước khi sửa; ca 14 (chữ trong chuông) thêm sau khi nhìn màn, đỏ trước khi sửa bằng script riêng.
- **Phép kiểm cũ phải đổi: hai.**
  - Trần câu SQL `doiLenhHuyBoTro` (`tocDoDuong.ts`) 96 → 98. Bản gốc đã chạm đúng trần. Đổi quyết định cả lớp thêm một câu đọc, một câu ghi để sửa tin của TVV; cố định cho cả lô, không theo số HV.
  - `prDot13` gọi thẳng `viecHocTiepLopKhac`, hàm này nay nhận thêm người bấm để không tự báo mình. Không đổi điều được kiểm.
- Kết quả chạy lại: xem mục "Kết quả chạy" cuối tệp.

| Câu | Trả lời | Phép kiểm |
|---|---|---|
| Ai nhận, có trùng tin không | Đúng người của lần hẹn tuần, một tin | 67b-1, 2, 3, 5 |
| Nhiều HV, Hoàn tác một HV | Gom một tin, chỉ bớt HV đó | 67b-4 |
| Hộp nói đúng người thật nhận | Có, cả hộp lẫn tin thật | 67b-3, 6, 7 |
| Head nhiều chi nhánh | Chỉ thấy lớp mình phụ trách | 67b-10 |
| Quyền | Xem mục trên | 67b-11 |

**Tốc độ + compute:** chuyển ngay thêm ba câu cho cả lô, không theo số HV. Xoá tài khoản thêm một câu. Danh sách lớp Học tiếp đọc người nhận theo lô. Đổi tuần, huỷ chuyển thêm hai câu, chỉ khi có việc Trao đổi với PH đổi (ghi đè 62 → 64 câu, trần 65; Hoàn tác 54 → 56, trần 56; đổi cả lớp 10 HV 96 → 98). `GET /tuyen` thêm một câu, chỉ khi người gọi không xem được tuyến.

**`ponytail:`** `tinChotLop` (`shared/domain/viecSeGiao.ts`): lớp đến chưa có người nhận, và cùng một lần Chốt vừa có HV chuyển ngay vừa có HV hẹn tuần sang lớp đó, thì tên ở hộp có thể khác người thật nhận tin.

## Bản chép dữ liệu thật
Thử trên bản chép `mig.sqlite` ở thư mục tạm, bản gốc không đụng. Đã nhìn: hộp ở Chuyển lớp, Lộ trình mới, Học tiếp · chuông BPXL, TVV, Head · khung việc của GVCN lớp mới và khối Tuyến.

## Để bấm thử cuối
- Head: Cuối khoá, chốt vài HV "Ngay" và vài HV hẹn tuần trong một lần, xem hộp và chuông của BPXL (chưa mở màn này trên trình duyệt).
- Head: đang hẹn tuần, đổi thành ngay. BPXL không có hai tin về cùng HV.
- BPXL: tin nhiều HV mở lớp; Hoàn tác một HV thì tin bớt một người.
- Head hai chi nhánh: xoá một GV dạy cả hai; mỗi Head chỉ thấy lớp mình. Khôi phục tài khoản, tin biến mất.
- Head: GV bị xoá không còn việc nào, đứng nhiều lớp: tin mở góc Phân công đúng chi nhánh.
- GVCN lớp mới: mở việc "Nhận thông tin", xem Tuyến, bấm "Quay lại việc chính".
- TVV: chưa đọc tin Trao đổi với PH, Head đổi tuần; tin ghi tuần mới.
- Bản tiếng Anh: hộp giao việc và tin "lớp thiếu GV".

## Kết quả chạy
- `prDot67b` 14/14. Khoảng 90 tệp có gọi hàm đã sửa đều xanh, chạy lẻ từng tệp.
- `xoaDuLieu` chạy lẻ ở nhóm 11/12 đỏ ba ca (Case, phối hợp SOS). Bản gốc `90bc78807` chạy cùng nhóm đỏ y hệt ba ca đó; ở nhóm 1/12 bản mới xanh hết. Do thứ tự chạy lẻ, không do đợt này.
- `tocDo.run`: xanh.
- Chín bộ `kiem-*` của `npm run check`, `build:server`, `tsc` web: sạch.
- Máy kiểm giao diện (`--tu 1280 --bo 63,19`) trên `HopGiaoViec.tsx`, `ChuyenLopPanel.tsx`: một "PHẢI SỬA" là máy báo nhầm (viền focus đặt chung ở `index.css`, không nằm trong tệp).
