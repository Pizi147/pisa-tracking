# Đợt 76 và 77: việc chủ SP duyệt 31/12 (N581 đến N585)

**Mục tiêu:** làm hết các câu chủ SP đã trả lời (Đợt 76, không đổi bố cục) và mười trang mẫu v80 đã sửa theo góp ý (Đợt 77).
**Nguồn:** `grep -E "^\| N58[1-5] " plan.md` · câu hỏi đầy đủ ở `../2026-12-31-de-xuat-ra-web/gui-chu-sp.md` · mẫu `thiet-ke/v80/`.
**Nền:** main từ `31665757b`. Không deploy, không chạm dữ liệu thật; việc có migrate thử trên bản chép `mig.sqlite` (K22).

Số dòng dưới đây đo ở `a97eab832`, có thể lệch: tìm theo tên hàm. `srv` = `server/src`, `web` = `web/src/modules`.

## Bảng chia việc

| Phần | Làm gì | Tệp được sửa | Mở khi nào | Model · effort |
|---|---|---|---|---|
| **76a** Quyền xem | mục 1, 2 | `srv/permissions.ts`, chỗ ghi `consultant_user_id`, migrate, `srv/classes/banGiaoGv.ts`, `srv/duyet/*` | ngay | Opus · high, kèm `/security-review` |
| **76b** Người nghỉ, việc báo PH | mục 3 đến 7 | `srv/cases/owner.ts`, `srv/worklist/giaoViec.ts`, `srv/platform/{xoaTaiKhoan,accounts,attachments}.ts`, `srv/classes/lienPhongBan.ts`, `srv/students/trangThaiHv.ts`, `srv/yThuc/{xuLy,lo,baoPhTvv}.ts`, `web/platform/XoaTaiKhoanPanel.tsx` | ngay | Opus · high |
| **76c** Quá hạn, hạn, số liệu | mục 8 đến 13 | `srv/worklist/{mywork,tongQuan}.ts`, `shared/domain/tongQuanVai.ts`, `srv/cases/hanChuyenLop.ts`, `srv/normal/kyVong.ts`, `web/congViec/PanelXetKyVong.tsx`, `srv/phanTich/tongHop.ts`, `web/phanTich/*`, `srv/classes/schedule.ts` | ngay | Opus · high |
| **77a** Trang Công việc | mục 14 đến 16 | `web/congViec/DanhSachViec.tsx` và cột phải, `srv/worklist/mywork.ts` | 76c vào nhánh gộp | Opus · medium |
| **77b** Báo cáo PH, Hồ sơ lớp, Hồ sơ HV, khung SOS, nút Nhắc việc | mục 17 đến 21 | `web/classes/*`, `web/students/hoSo/DuongToiTarget.tsx`, khung việc SOS, `web/platform/NhacViec.tsx` | ngay (đã duyệt, N587; mục 17a duyệt ở N588) | Sonnet · high |
| **77c** Phiếu Bàn giao | mục 22 | panel Bàn giao, `srv/classes/banGiaoGv.ts` | 76a vào nhánh gộp | Opus · medium |
| **77d** Lưới HV và dán bảng | mục 23 | `web/students/IntakePanel.tsx`, lưới Sửa cả lớp, `srv/classes/intake.ts`, `shared/domain/nhapHocVien.ts` | ngay (đã duyệt, N587) | Opus · high |
| **77e** Tổng quan, Người nghỉ | mục 24, 25 | `web/worklist/TongQuanVai.tsx`, `web/platform/XoaTaiKhoanPanel.tsx`, `srv/platform/xoaTaiKhoan.ts` | 76b và 76c vào nhánh gộp | Opus · high |
| **76d** Một chữ "meeting" | mục 26 | mọi tệp có chữ, `shared/i18n/en/*`, `shared/huongDan/*` | SAU CÙNG, khi mọi phần trên đã gộp | Sonnet · high |

Phương án B khi thiếu Opus: Sonnet · high, thêm một lượt rà mã. Mỗi phần một phiên, một worktree, một nhánh `claude/dot-76x-…`; phiên con chỉ chạy lẻ phép kiểm liên quan và `typecheck`, PTA ghép và chạy `npm run check`.

**Hai lần vào main:** lần 1 = 76a, 76b, 76c. Lần 2 = 77a đến 77e, rồi 76d. Mẫu Đợt 77 chủ SP đã duyệt (N587), nên 77b và 77d mở cùng lúc với Đợt 76 nếu đủ bộ nhớ.

Mọi phần: phép kiểm đỏ trước · một câu cho cả lô, không vòng lặp theo HV · số đo trước và sau ở đường `/my-work`, Tổng quan (K18) · bảng câu logic K19 · Hoàn tác cho mọi thao tác đổi dữ liệu · mỗi mục một commit.

## Đợt 76

### 76a · Quyền xem
1. **N582, TVV cũ đọc được hồ sơ HV từng phụ trách.** Nay `baoPhCuCo` (`permissions.ts` khoảng 834) chỉ mở khi còn việc báo PH.
   - Không có bảng lịch sử TVV, chỉ có `students.consultant_user_id` hiện tại. Thêm bảng `hv_tvv_da_giu (student_id, user_id, tu_luc, PRIMARY KEY (student_id, user_id))`, thêm chỉ mục theo `user_id`. Ghi khi gán, đổi, gỡ TVV: tìm MỌI chỗ ghi `consultant_user_id` (`students.ts` khoảng 1433, `suaCaLop.ts`, `xoaTaiKhoan.ts`, nhập HV, chuyển chi nhánh, Khôi phục).
   - Migrate bù: TVV hiện tại + `audit_logs` (student.create, sửa HV, `user.delete` `before.hvTvv`) + người từng giữ `viec_bao_ph`. Chạy hai lần không đổi. Báo số cặp bù được trên bản chép.
   - Vẫn giữ: chỉ đường đọc trang Hồ sơ HV (`moXemCaCn`), nhãn "Chỉ xem", người không còn vai TVV thì không xem, không thêm HV vào danh sách hay tìm kiếm nào khác. Bỏ điều kiện "còn việc báo PH" ở `vaiPhVoiEm`, `chiXemCaCn`, `can`; SĐT PH: TVV cũ thấy như N579.
   - Phép kiểm: TVV cũ GET được, mọi đường ghi 403; TVV chưa từng phụ trách 403; GV không đổi. Sửa `prDot75c`.
2. **Câu 16, GV mới đọc được nhận xét của từng HV đã xác nhận khi phiếu còn dở.** `docDuoc` (`banGiaoGv.ts` khoảng 277), `phieuBanGiaoGv` lọc `em` và `nhanXetChung`: chỉ HV đã xác nhận; HV chưa xác nhận không lộ. Kèm hai việc để sau: Rút đề xuất vi phạm có Hoàn tác (`duyet/loaiYeuCau.ts` thiếu `hoanTacRut`) · duyệt "Ngay hôm nay" rồi Huỷ quyết định sau khi TVV đã báo PH không còn 409 (`duyet/yeuCau.ts`, bọc `giuLanDaBao`).

### 76b · Người nghỉ, việc báo PH
3. **Câu 5, để trống người nhận thì việc về Head chi nhánh.** `chuyenViecNguoiNghi` (`owner.ts` khoảng 706, nhánh `moi === null`), `donGiaoHetHieuLuc`, `vanHanhHetHieuLuc` (`giaoViec.ts` khoảng 1420, 1465); Head lấy ở `headCua`. Không có Head thì giữ như nay. Luật có sẵn (GV môn, GVCN của lớp) chỉ dùng khi người dùng CHỌN "Theo lớp". Khôi phục và Hoàn tác 15 phút phải trả đúng (`kq.ds`, `traLaiViecNguoiNghi`).
4. **Câu 6, chi nhánh hết TVV thì Lead TVV giữ tạm.** Đã có (`chuViecTvv`, `nguoiGiuBaoPh`). Chỉ thêm: việc rơi về Head vì lúc đó chưa có Lead thì khi có Lead TVV, việc chưa ghi gì chuyển sang Lead. HV vẫn hiện "Chưa có TVV".
5. **Câu 7, xoá hoặc gỡ vai GV báo BPXL và Admin như đổi GV.** `sinhNhanTinDoiGv` (`lienPhongBan.ts` khoảng 1036), gọi từ `xoaTaiKhoanTrongGd` và `doi()` ở `accounts.ts`. Hộp có ô tích sẵn "Báo BPXL, Admin", bỏ tích được. Chưa có GV mới thì ghi "chưa có GV mới". Đóng chi nhánh (hệ thống tự xoá) không báo. Khôi phục, Hoàn tác gỡ việc và tin đã sinh.
6. **Câu 11, người theo dõi việc Tình hình học tập mở được tệp.** `requireDoc` / `giaoViecOwnerAccess`, `docTepQuaViecCon`, `tepTinhHinh`: người theo dõi đọc và tải được, không gỡ, không thêm.
7. **Câu 20 và 28.**
   - Sửa cấp bậc (`luuSuaKhai`, `apDungSuaKhai`, lô ở `lo.ts`) mà việc Trao đổi với PH còn mở: việc hiện thêm dòng "Bậc đã sửa thành RP 1.2", gửi TVV một tin; HV hết bậc thì việc tự dừng. Tin và việc quay lại khi Hoàn tác. TVV đã ghi lần báo thì không đụng.
   - Quay lại học (`lamQuayLai`, kể cả hẹn `chayHenQuayLai`): sau khi ghi danh lại, gọi tính lại việc báo PH (export `tinhLaiBaoPh`). PH đang hiểu sai lớp thì đúng một việc; hiểu đúng thì không việc. Đổi N539 ① ở phần này. Thêm bước này vào chuỗi ngẫu nhiên 71l-29, chạy 300 chuỗi.

### 76c · Quá hạn, hạn, số liệu
8. **N583, quá hạn tính theo từng việc.** Nay việc chính SOS mượn mức khẩn của việc con đầu (`mywork.ts` khoảng 1998, `con[0]?.urgency`), và `donViDem` không đếm việc con. Đổi: việc chính tính theo hạn của CHÍNH nó; việc con đếm cho người giữ việc con, ở bảng Người quá hạn và mọi số quá hạn theo người. Rà `hanQua` khoảng 1359 và mọi loại có việc con (SOS, Xử lý vi phạm, chuyển lớp, việc khung). Một việc không đếm hai lần cho cùng một người. **Trước khi sửa:** xuất số quá hạn của mọi tài khoản trên bản chép; sau khi sửa so từng người và giải thích hết chỗ lệch, gửi PTA bảng này. Số ở menu và Nhắc việc phải khớp nhau như N578.
9. **Câu 12, hạn Nhận Case = Chủ nhật, tối thiểu 4 ngày.** Đổi ở nơi gọi `hanChuyenLop.ts` khoảng 529 sang `hanChuNhat(ngay, 4)`; KHÔNG sửa `hanNhanCase` (việc cũ còn dùng). Việc đang mở giữ hạn cũ.
10. **Câu 13, Quản trị kiêm CX thấy việc học thuật ở "Tất cả".** Điều kiện `coVaiCx && tatCa` ở `mywork.ts` khoảng 2558: có vai `system_admin` thì không cắt. Admin (`office_admin`) kiêm CX giữ như nay.
11. **Câu 19, "W đang có Case" ở dòng HV của Xét kỳ vọng.** `panelKyVong` trả thêm kỹ năng bị loại vì đang có Case mở (không ghi khi đã có Case Kỳ vọng); `PanelXetKyVong.tsx` khoảng 177 hiện chữ.
12. **Câu 22, bài "chỉ ghi điểm" không vào mẫu số phần trăm trượt.** `tongHop.ts` khoảng 277, `TongHopTestSos.tsx` khoảng 354, `tyLeDuDiem`, xuất Excel. `chiNhanh.ts` và `phanTichLop.ts` đã đúng.
13. **Câu 23, Áp lịch MT không xếp MT vào sau ngày thi thật.** `apLichMacDinhLo` (`schedule.ts` khoảng 196): MT chưa có tuần mà đề xuất rơi sau ngày thi (`ngayThiSauThi`) thì bỏ qua, báo cùng nhóm "vướng ngày thi". Đọc `goiYLo` trước: nhánh đề xuất có thể chưa cắt. Mốc: ngày thi có ngày cụ thể (thật hoặc dự kiến), chặn cả tuần thi như Đợt 71a; chỉ có tháng dự kiến thì không chặn. MT đã xếp tay giữ nguyên.

Không cần code: câu 3 (21 ngày, web đã có), 4 (việc GV cũ ở lại GV cũ), 15 (nằm trong N582), 17, 24 (giữ như đang chạy).

## Đợt 77 (khung: `thiet-ke/v80/`, bản đã sửa 31/12)

Mỗi màn: hình theo mẫu, giữ mọi thao tác cũ (K11), một cặp ảnh trước và sau.

14. **`cong-viec-tvv`:** dòng nhiều HV khác mức SOS có nhãn từng mức kèm số ("7 HV · S3 5 · S2 2"). `DongA`, `NhanSos` ở `DanhSachViec.tsx`; `sos` chỉ có sẵn ở một số nhóm, máy chủ gắn thêm trong câu đang có. Dòng không cao thêm. KHÔNG thêm gì khác vào dòng.
15. **`cong-viec-lead`:** cột "TVV của nhóm" (tên, việc, quá hạn) thay nút "Chọn TVV"; phía Lead BPXL là "CVXL của nhóm", mọi chữ "Chọn BPXL", "Của BPXL" ở đây thành CVXL. Danh sách việc y như cũ. Head giữ hộp Chọn người.
16. **`so-viec-menu`:** "Lớp của tôi" nền như bảng việc, kỹ năng phụ trách thành badge. Phần số việc và "12 lớp" đã ở web.
17. **`bao-cao-ph`:** mép phải nút Lưu thẳng mép ô nhập; bàn phím Ctrl + Enter như mẫu.
17a. **Báo cáo PH, cụm tham khảo ở mỗi kỹ năng (N587, MỚI, chưa có trong mẫu).** Ở từng kỹ năng của từng HV có một cụm nhỏ, mặc định gập, bấm mở ra: ① tiến độ trên lớp của ĐÚNG kỹ năng đó, từng tuần trong kỳ báo cáo (dữ liệu đã có ở tab "Tiến độ trên lớp" của Hồ sơ lớp); ② mô tả, nhận xét của Mock Test gần nhất ở kỹ năng đó. Mỗi dòng có nút "Chèn": đưa chữ vào ô nhận xét tại chỗ con trỏ, không ghi đè chữ đang có, có Hoàn tác, GV sửa tiếp được. Không có dữ liệu thì không hiện cụm.
    - **Đã duyệt (N588)**, vẽ ở `bao-cao-ph.html`, tình huống "Tham khảo gập", "Tham khảo mở". Không hiện "Học đến đâu" của cả lớp. Mở một lần thì sang HV kế vẫn mở; phần Chung không có cụm; nút Chèn đổi thành "✓ Hoàn tác", chỉ gỡ đúng câu đó; chữ chèn không kèm mã tuần.
    - Đọc một câu cho cả lớp cả kỳ, tải khi mở cụm lần đầu. Chữ chèn là bản chép, sửa nhận xét MT sau đó không đổi báo cáo. Người viết báo cáo chỉ thấy nhận xét MT mà người đó có quyền xem.
18. **Đầu Hồ sơ lớp:** bỏ danh sách tên TVV (`DauTrangLop.tsx`, `DongNguoi`; chỗ khác còn dùng thì giữ), để GVCN và GV từng kỹ năng, tên BPXL phụ trách ai xem được lớp cũng thấy (nay chỉ BPXL và người gán được thấy; đổi quyền xem theo N585 mục 6); người có `canGanXepLich` bấm vào tên là đổi được (đã có `XepLichDau`, `POST /classes/:id/xep-lich`).
19. **`ho-so-hv`:** chỉ thêm bấm vào Target là sửa. `DuongToiTarget.tsx` nay chỉ bấm được khi chưa có Target. `POST /cycles/:id/target-revision` đang bắt lý do: **N586, có ô lý do cạnh ô số nhưng để trống vẫn lưu được**; bỏ kiểm bắt buộc ở `reviseTarget` và ở lưới sửa cả lớp ("Lý do đổi Target" bỏ dấu *); người chỉ được đề xuất (GVCN) thì gửi đề xuất như hiện nay. Người không có quyền không thấy nút.
20. **`khung-sos`:** thanh "Bạn cần làm" dưới Theo dõi, trên Mô tả, tách khoảng.
21. **Câu 25, nút Nhắc việc:** trang còn dòng bên dưới thì nép vào mép ngay từ đầu (`NhacViec.tsx` khoảng 117, nay phải cuộn 8 px).
22. **`ban-giao`:** ba nhóm Thiếu nhận xét · Chờ bạn xác nhận · Đã xác nhận, đủ như mẫu. Nghĩa đúng theo web (`banGiao.ts`, `xacNhanBanGiao`): người xác nhận là GVCN lớp CŨ (hoặc Head làm thay), không phải GV mới; không thêm bước GV mới bấm nhận. Phiếu cần thêm ngày sinh HV trong gói trả về. HV thiếu môn của GV khác vẫn ở nhóm giữa, ghi "chờ L, S". Nút "Xác nhận {n} HV" và Hoàn tác đã có (N577). Kèm: Tab ở ô nhận xét sang HV kế.
23. **`luoi-hv` và dán bảng** (chủ SP: "làm kĩ phần này", N587: "đừng làm rắc rối quá").
    - **Luồng chỉ ba bước:** dán → hệ thống tự điền tên cột gợi ý ở đầu mỗi cột, chữ hiện ngay bên dưới → người dùng đổi cột nào sai hoặc chọn "Bỏ qua", bấm "Dán". Mỗi cột MỘT ô chọn, bỏ ô tick riêng ở mẫu (chọn "Bỏ qua" là đủ), bỏ nút gợi ý "Xếp: Overall · L · R…" (tự điền luôn, cột đoán không chắc tô vàng). Dòng không khớp gom một chỗ, mặc định không dán.
    - **Phần này dễ lỗi:** giao phiên riêng 77d, phép kiểm đỏ trước cho từng tình huống, một trợ lý khác bấm thử bằng Excel thật trước khi gộp.
    - Chi tiết máy chủ: dán bao nhiêu cột cũng được, chọn được cột, bỏ được cột. Nay `parsePaste` / `docDongDan` không có tiêu đề thì ép đúng thứ tự mẫu và không cho chọn cột. Máy chủ nhận bản đồ cột người dùng đã chọn; cột không chọn không ghi, không xoá. Sửa cả lớp: ghép dòng theo Họ tên, trùng tên thì thêm ngày sinh, không có cột tên thì theo thứ tự và nói rõ. Một Hoàn tác cho cả lần dán. Phép kiểm: 1 cột, 2 cột, đủ, thừa cột, thiếu tiêu đề, lệch dòng, giá trị sai, trùng tên, ô trống không xoá giá trị cũ. Cột Họ tên chỉ để ghép dòng nên không tính vào "Dán {n} cột". Ô sai vào lưới màu đỏ, HV đó chưa lưu được tới khi sửa. Thử thêm bằng Excel thật (mẫu mới thử sự kiện dán giả lập). Sửa cả lớp mở sẵn nhóm Học tập (câu 9). Ô kỹ năng và ô tuần luôn một dòng khi có ↺.
24. **`tong-quan`:** bảng Người quá hạn xếp theo số việc, không cột lâu nhất, không dòng "lâu nhất là ai"; bấm vào thì danh sách xếp việc trễ lâu nhất trước. Số dùng luật mục 8.
25. **`nguoi-nghi`:** một hộp chuyển HV, lớp, việc; trong một lớp chia được từng HV cho người khác nhau; việc đang mở theo người nhận của HV đó. Để trống thì về Head (mục 3). Một giao dịch, một Hoàn tác, đo số câu (gỡ vai TVV nhiều việc nay 248 câu). Đổi TVV có thêm "giữ như cũ" cho từng HV.
26. **76d, N584, một chữ "meeting":** nhãn "họp", "gặp", "Meeting CX/GĐCN"… thành "meeting", luôn ghi ai với ai ("Xếp lịch meeting với PH", "GVCN meeting với HV"). KHÔNG đổi "Họp đơn vị", "gặp khó khăn", "gặp lỗi". Chữ đã lưu trong nhật ký, tên việc cũ: hiện qua bảng đổi chữ, không sửa dữ liệu. Danh sách tệp: `giaoViec.ts`, `dongMacDinh.ts`, `phoiHop.ts`, `cases/sos.ts`, `baoPhTvv.ts`, `tuyen.ts`, `xuLy.ts`, `loaiYeuCau.ts`, `chuong`, `shared/domain/{sos,metrics,yThuc,quyCheYThuc}.ts`, `shared/huongDan/*`, `PanelMeeting`, `KhoiGiaoViec`, `TongQuanVai`, `BangDanhSach`; nhiều phép kiểm và `shared/i18n/en` so nguyên chuỗi. Thêm một lệnh `kiem-*` chặn chữ cũ.

## PTA tự làm, không cần phiên code
- **Câu 26:** lập danh sách HV nghi sai điểm đầu vào cột W trên bản chép (HV thêm bằng dán, điểm W trùng điểm cột bên cạnh hoặc lệch hẳn). Có tên HV: để ngoài kho, gửi chủ SP bằng tệp. Bản chép cũ hơn dữ liệu thật, phải nói rõ ngày.
- **Câu 10:** vẽ mẫu bộ quy ước chung (mỗi thứ một kiểu hiện), gửi chủ SP trước khi code.
- **Câu 27:** ba việc cũ xong; ảnh Turso chủ SP gửi sau.
- Sau hết Đợt 77: bấm thử theo vai một lượt chung (N399).

## Câu còn chờ chủ SP
Không còn câu nào chặn việc. Chủ SP đã duyệt mười trang mẫu (N587) và câu Target (N586). Cụm tham khảo Báo cáo PH đã duyệt (N588), danh sách điểm cột W (câu 26) đã gửi. Còn gửi chủ SP: mẫu bộ quy ước chung (câu 10).
