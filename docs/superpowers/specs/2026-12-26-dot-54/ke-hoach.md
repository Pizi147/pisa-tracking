# Đợt 54 · Bốn luật chủ SP chốt 26/12 đêm (N517)

**Đích:** ① Head dời MT thì hạn phương án đi theo · ② kết thúc Case khi còn PA đang chạy phải qua Head · ⑥ rút yêu cầu trả lại thì GVCN cũng có 3 ngày · ⑦ việc có giờ hạn, xong sau giờ đó là trễ, ở mọi số đếm.

Không migrate, không màn mới. Một PR, nhánh `claude/dot-54-luat-moi`, Opus bản mới nhất · high (B: Sonnet · xhigh). Số dòng là của main `e65705611`, tìm theo tên hàm.

**Chờ:** 39b-5 (`phong/dot-39b-5-khop-khung`, chung `cases.ts`, `CasePanel.tsx`). **Xong trước:** 41b, 42a (chung `cases.ts`, `loaiYeuCau.ts`). Không chạy cùng 53c (chung `traLai.ts`).

## Việc 1 · Dời MT thì hạn PA đi theo (`cases/sosAuto.ts`)
Nay `keHoachMocQuyChe` chỉ điền mốc cho PA `until_next_mt` khi `followup_due` còn trống; PA `until_exam` thì luôn đi theo. Đường ghi lịch đã gọi sẵn (`henDienMoc`), nên chỉ đổi điều kiện chọn.
- PA `until_next_mt` đang chạy, đã có mốc: MT kế của chính lượt sinh PA (`tuan_mt_ke`) đổi tuần thì mốc = Chủ nhật tuần mới, hạn qua `hanKhiDoiMoc` như `until_exam`. Dời sớm lên cũng theo; `hanKhiDoiMoc` đã chặn lùi về kỳ đã ghi, về quá khứ.
- **Chỉ cho lần dời từ ngày lên bản:** không quét lại dữ liệu cũ. Hàm đêm (`tatCa`), migrate, đường đọc `mywork.ts` giữ điều kiện cũ; chỉ `xaMoc` (có lần dời lịch thật của HV đó) mở điều kiện mới, và chỉ với lượt vừa dời (`choMoc.luot`, `choMoc.lop`), không phải mọi PA của HV.
- MT bị huỷ, chưa xếp lại: giữ mốc cũ. PA đã có Kết quả cuối, chờ duyệt, "Được thay": không đụng (`closed_reason IS NULL`, `status = 'started'` như nay).
- Hoàn tác dời lịch: mốc và hạn về như trước. Đường dời lịch chụp ghi đảo thì thêm bảng `case_interventions`; đường nào không chụp thì dời ngược cũng ra đúng mốc cũ, phép kiểm phải chứng minh.
- Đỏ: dời MT2 muộn hai tuần, hạn PA muộn theo · dời sớm · PA đã ghi kỳ giữa · HV khác, lượt khác không đổi · hàm đêm chạy hai lần sau khi lên bản: 0 PA cũ đổi · Hoàn tác về đủ.
- Bản chép thật (K22): trước khi có lần dời nào, 0 PA đổi hạn; dời thử 5 lớp, đối chiếu tay.

## Việc 2 · Kết thúc Case khi còn PA đang chạy thì qua Head (`cases/cases.ts` `closeCaseOutcome`, `duyet/loaiYeuCau.ts`)
Nay `closeCaseOutcome` chỉ hỏi "Còn n PA chưa khép" rồi khép hết. N494 đã bắt Kết thúc PA qua Head nên đường này là lối vòng.
- Người bấm không có quyền duyệt (GV, GVCN) và Case còn PA `status = 'started'`: ra **một thẻ** `ket_thuc_case` (đối tượng `sos_case`), giữ mức tiến triển, kết luận, ngày. Case và PA chạy tiếp tới khi Head duyệt. Hộp hỏi: "Còn {n} PA đang chạy, cần Head duyệt" · nút "Xin kết thúc Case".
- Head duyệt: chạy đúng `closeCaseOutcome` cũ với dữ liệu của thẻ, người khép là Head, lịch sử ghi người xin. Từ chối, rút, quá hạn (N334), Huỷ quyết định: theo khung chung, chép cách của `ket_thuc_pa`. Case khép bằng đường khác thì thẻ tự đóng; mở lại thì thẻ có hạn mới (`moiHanThe`).
- Kết quả cuối có "Kết thúc Case" (`cuoi.ket`): PA vừa ghi đã khép nên không tính. Còn PA khác đang chạy thì kết quả lưu bình thường, phần kết thúc Case thành thẻ; nút ghi "Lưu, xin kết thúc Case".
- Không chặn: Case không còn PA `started` · Head, Admin, QT · máy tự khép (thi đạt, kết thúc học) · Xoá PA, xoá Case (N37). PA mới "chờ duyệt", chưa chạy: khép như nay, không cần Head.
- Mỗi Case nhiều nhất một thẻ chờ; đang chờ thì nút thành "Chờ Head duyệt" kèm Rút. Tin cho Head theo 49b, tên tiếng Anh riêng.
- Đỏ: GV gọi thẳng API thì Case vẫn mở, có một thẻ · Head duyệt: mọi bảng như Head tự khép · từ chối, rút: không đổi gì · Huỷ quyết định trả đủ PA, thẻ, tin · bấm hai lần một thẻ · mọi đường gọi `closeCaseOutcome` (grep hết) · `cuoi.ket` với một và hai PA.
- PTA chạy `/security-review` cho việc này.

## Việc 3 · Rút yêu cầu trả lại cũng cho 3 ngày (`yThuc/traLai.ts` `rutTraLai`)
Trong tx, sau `dong(...)` gọi `hoanHanXuLy(r, p.userId)` như `guiLai`, `giuNguyenTraLai`: MAX(hạn đang có, hôm nay + 3 ngày tính cả hôm nay), không rút ngắn. Hạn tự tính ở `trangThai.ts` đọc `gui_lai`: yêu cầu `rut` cũng cho mốc đó.
- Đỏ: hạn đã qua, TVV rút hoặc GVCN rút thì hạn = hôm nay + 2 · hạn còn xa giữ nguyên · Hoàn tác trả lại ngay trong 60 giây (chưa ai làm gì) thì hạn về y như trước, không cộng · lần xử lý bị trả lại (không phải vi phạm) không đổi.

## Việc 4 · Xong sau giờ hạn là trễ (`phanTich/viecDaXong.ts`, `demNghiaVu.ts`, `vanHanh.ts`, `dongQuaHan30.ts`, `tongQuanV5.ts`)
**Phần lớn đã làm ở Đợt 24a** (`dungHan` có giờ); câu hỏi ở Đợt 53 chép từ bàn giao trước đó. Việc còn lại là chứng minh không sót loại nào.
- Phép kiểm chạy qua MỌI loại đặt được giờ (`viec_han_gio`; liệt kê từ nơi gọi `luuGioHan`): hạn 14:00, xong 13:59 là đúng, 14:01 là trễ, ở Phân tích, sổ nghĩa vụ, Tổng quan, Hồ sơ GV. Loại nào đỏ thì sửa đúng chỗ đó.
- Không đặt giờ thì hết ngày (23:59) mới trễ. Ghi bù hôm khác chỉ biết ngày thì so ngày (`mocXong`).

## Phần của N517 nằm ở phiếu khác
③ bài đã làm ở Hành trình: `43a-ho-so-hv.md` Việc 6 · ④ không đính kèm bảng điểm: bỏ khỏi Để sau · ⑤ Progress chấm bù: `41a-bai-qua-30-ngay.md` câu ② · ⑧: `43b-chuyen-lop.md` câu ② · ⑨: không làm.

## Xong khi
Bốn việc có phép trong `prDot54.tests.ts`; số câu SQL của dời lịch cả lớp, `/my-work` không tăng (đo trước, sau); mô tả PR có bảng câu K19 cho A, E, F, G; `ban-giao.md` có "Để bấm thử cuối".
