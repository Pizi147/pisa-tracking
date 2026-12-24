# Đợt 24: lỗi gom trong đêm 24/12

Theo lời uỷ quyền N398: "Khi đã xong hết thì tổng hợp lại lỗi đã tìm ra trong quá trình làm gộp vào một đợt cuối, viết plan và tiếp tục làm."

Trạng thái: ĐANG GOM. Mục 1, 2, 3, 5, 8 đã giao `dot-24a`, mục 9 giao `dot-22b` (24/12 02:5x); còn lại là 24b. PTA ghi thêm ở đây mỗi khi một phiên báo; khi Đợt 18, 23, 20 vào main thì viết thành việc và giao.

## Làm được luôn (đã có luật)

| # | Lỗi | Nguồn | Chỗ sửa |
|---|---|---|---|
| 1 | Việc có giờ hạn 14:00, làm lúc 16:00 cùng ngày, danh sách đỏ nhưng Phân tích và sổ nghĩa vụ vẫn tính "đúng hạn" | N394, bàn giao [XM] 1 | `demNghiaVu.ts`, `vanHanh.ts`, `dongQuaHan30.ts`, `tongQuanV5.ts`: dùng `dungHan` có giờ (N326) |
| 2 | Quyền xem thêm 7 ngày sau khi rời lớp tính theo giờ UTC, lệch tới 7 giờ | N394, [XM] 4 | `yThuc/access.ts` |
| 3 | Phép kiểm "Gmail treo" đo bằng đồng hồ thật (đòi dưới 2 giây), máy bận thì báo đỏ nhầm (4,9 giây lúc 01:57) | N394, lượt check ba | `prDot15.tests.ts:115-118`: vẫn phải chứng minh hết giờ `hanMs` là trả 502, nhưng không phụ thuộc máy nhanh hay chậm |
| 4 | Khung bình luận khi hết phiên ghi "Bạn cần đăng nhập lại để lưu Chữ còn nguyên.", thiếu dấu chấm giữa hai câu | Đợt 16c | `BinhLuanViec.tsx:274` |

### Từ lượt bấm thử Đợt 13 và 14 (24/12, 15 tình huống, 5 đến 15)

Báo cáo gốc ở máy PTA (`bam-13-14/bao-cao.md`, có tên HV nên không đưa lên kho). "Đã thấy trong mã" = PTA đọc đúng chỗ gây lỗi; còn lại phiên phải tái hiện và tìm gốc trước khi sửa.

| # | Lỗi | Chỗ sửa |
|---|---|---|
| 5 | **Nặng.** Đổi GV "Ngay hôm nay" rồi đổi về người cũ bằng tay: việc "Nhận thông tin" của BPXL vẫn mở. Phải tự đóng như khi bấm Hoàn tác | Đã thấy: `classes/phanCongGv.ts:196` chỉ gom lịch đang chờ (`thay`), lần đổi đã áp trong ngày không tới `dongBoNhanTinDoi` (`lienPhongBan.ts:740`, còn coi `da_ap` là cặp còn hiệu lực). Thử đủ: đổi về người cũ, đổi tiếp sang người thứ ba, BPXL đã xác nhận rồi mới đổi về |
| 6 | Tin "Bạn nhận lớp · n Case" ghi sai số: ghi 1 mà thật nhận 4, ghi 1 thật 3, ghi 2 thật 1. Số ghi trùng số Case ở lại GV cũ | `cases/owner.ts:560` cộng Case đổi chủ ngay với Case giữ ở GV cũ. Số trong tin phải bằng số Case GV mới thấy ở Công việc sau khi lưu |
| 7 | Bấm tin cảm xúc của Case: bình luận được tô ở trang nền, panel phía trước đứng ở đầu | Đã thấy: `BinhLuanViec.tsx:115` tìm theo mã `bl-<id>`, Case hiện hai nơi nên trúng bản nền. Cuộn trong đúng khối của mình (`khoi`) |
| 8 | Báo cáo PH: đổi người ở cột W2 thì W1 đổi theo, không báo. Dải ghi "W1, W2 giao [GV]" một người dù hai tuần thuộc hai GV | Một việc = một GV, một lớp, một đợt, nên đổi là đổi cả các tuần của GV đó. Hộp đổi người ghi rõ các tuần bị đổi; dải ghi đúng người từng tuần. `TabBaoCaoPh.tsx:770`, `baoCaoPh.ts:437`, `:453` |
| 9 (dot-22b làm) | Cuối khoá gợi ý lớp ở chi nhánh khác mà Head không chốt được; chờ 5 giây, bấm xong mới báo lỗi | Đã thấy: `classes/lenhChuyen.ts:178` chặn lúc lưu. Báo ngay khi chọn lớp, không mở hộp giao việc; máy chủ vẫn chặn như cũ |
| 10 | Thêm HV: hộp ghi giao 2 việc, GVCN nhận 3 (thêm "Xác nhận cấp bậc vi phạm HV cũ") | Hộp kể đủ việc sẽ sinh. Có nên sinh việc này cho HV mới tinh hay không: hỏi chủ SP |
| 11 | Công việc: tìm tên HV không ra dòng gộp từ 2 HV | Đã thấy: `HoTroHocVienTab.tsx:358` tìm theo `conTen`; loại dòng nào không có thì trượt. Đợt 16 tách gần hết dòng gộp: kiểm lại sau Đợt 16, sửa phần còn |
| 12 | Sửa vi phạm xong không có Hoàn tác (K5) | Đã thấy: `RecordViolationPanel.tsx:227` chỉ báo "Đã lưu vi phạm". Làm sau Đợt 18 vì cùng tệp |
| 13 | Bấm "Đổi" ở ô GV rồi ✕ ngay vẫn hỏi "Bỏ chữ đang gõ?" | Hộp phân công lớp |
| 14 | Hình: dấu ✓ đã lưu của ô điểm Test rơi ở góc phải trang (`LuoiFT.tsx:818`); Phụ trách của Case mở từ hồ sơ HV không có ảnh đại diện; chữ tắt của chính mình là "C("; ở 1280 mũi tên dòng Báo cáo PH dính ngày | |
| 15 | Chữ: "Case Case"; câu lỗi lặp "GVCN: GVCN phải dạy…"; bản Anh "1 lần" thành "once", "Chuyên cần" chưa dịch; dòng Công việc ghi "Việc con của: HV mới" thay tên việc | |
| 16 | HV đang học, GV của lớp cũ không được báo quyền nhập điểm thi thật ở Hồ sơ HV mới (`viewer.coTheNhapThiThat` thiếu) | Phiên PTA Design UI/UX, 24/12. CHƯA kiểm: đối chiếu `loTrinh/thiThat.ts:53` rồi mới quyết |
| 17 | Lộ trình cũ ở Hồ sơ HV mới không có tên GVCN lớp cũ (máy chủ chưa gửi) | Phiên PTA Design UI/UX, 24/12. Thêm vào dữ liệu đã tải, không thêm lượt gọi |

Đã xem, không phải lỗi: sửa ô của Học tiếp sau khi HV đã chuyển lớp không đưa HV về lớp cũ. Lệnh chuyển đã chạy thì `suaDuoc = false` (`buocTiep.ts:213`), các ô chỉ đọc (đọc mã, chưa chạy).

Trùng Đợt 22, không làm ở đây: người ngoài lớp được giao Báo cáo PH mất khối Theo dõi (22a Việc 5) · ô Tuần ở Cuối khoá cắt số năm (22b Việc 8).

Bấm thử chung cuối cùng (N399), giờ hạn N394: bốn tình huống ở `docs/superpowers/specs/2026-12-24-gio-han/ban-giao-n394.md`; mở xem ô hạn ở hồ sơ HV, panel một HV, Chọn bước tiếp, Trao đổi với PH, khung chỉ xem (chưa mở trên app).

Bấm thử chung cuối cùng (N399) thử lại: việc "Theo dõi Báo cáo" hạn đã qua mà nằm dưới "Hôm nay", không đỏ (có thể đã hết sau N394) · Admin không thấy nút Thêm học viên · Công việc của TVV và BPXL sau khi chuyển lớp tuần xa · hai việc "Xác nhận cấp bậc" và "MT cũ" khi đổi GVCN.

### Gom thêm trong đêm (24/12, tới 05:20)

Nhỏ, làm cùng 24b, trừ dòng ghi "máy chủ".

| # | Lỗi | Nguồn | Chỗ sửa |
|---|---|---|---|
| 18 | Phép kiểm `PRC-16` đỏ khi máy chạy đúng giây `xx:09:00` hoặc `xx:15:00`: nó cấm chuỗi "09:00", mà giờ ghi vi phạm cũng chứa chuỗi đó. Đã giả đồng hồ, đỏ đúng câu. Không lộ dữ liệu | check 22a + 24a | `prC.tests.ts:382`: cấm cả câu "Họp 09:00 thứ hai", "Họp 15:00 thứ năm" thay cho riêng giờ |
| 19 | `prDot22c` đỏ trên máy Windows vì chỉ nhận xuống dòng LF | 16b, 23b | `prDot22c.tests.ts:12` |
| 20 | Đầu cột "GVCN ·" ngắt dòng ở Nhận xét chung; dấu "·" cuối dòng ở chip SOS | 22c | |
| 21 | `createAccount` ghi SĐT không kiểm; chuông "Sắp nhận" vẫn tính quyết định đã bị thay (máy chủ) | 22a | dùng `docSoDienThoai`; xem lại sau Đợt 23 |
| 22 | Nhập điểm cho lượt Final chỉ có kỹ năng tổng hợp báo lỗi 500 `reading 'required'` (máy chủ) | 21a | báo câu chữ rõ, không vỡ |
| 23 | Mô tả máy tự ghi "9 vi phạm" đếm mọi mục chờ, không phải số đã tích; hai câu dịch thừa (`hslFt.ts:19`, `viPhamB.ts:33`) | 18 | |
| 24 | Học viên & Lớp kèm số SOS 16 đến 18 lượt mạng, tìm kiếm 19 đến 24 (máy chủ) | 20c | `trangHocVienLop` ở `routes/index.ts`; đo trước |
| 25 | Lớp thường có HV cũ: phần gửi trước của 20c gửi thừa câu đọc; `prDot20c` thiếu dữ liệu HV cũ (máy chủ) | 24a | |
| 26 | Dòng nhắc giao được (Khai bậc, Kỳ vọng, năm dòng MT): người được giao tự thêm mình vào Theo dõi thì hết giao vẫn đọc được việc (máy chủ, 22d thấy) | 22d | dùng lại cờ `nhoGiao` cho nhánh dòng nhắc trong `viecCua` (`worklist/theoDoiViec.ts`); làm sau khi 22d vào main |
| 27 | Hộp xem trước khi Lưu phân công đếm Case theo cách cũ, số có thể khác tin nhận lớp (đợt cuối) | 24d | dùng chung cách đếm của tin nhận lớp |
| 28 | Dòng Chuyển lớp có hai tuần vào hiện "W3 SEP · vào , W4 SEP" (đợt cuối) | 24c | `DanhSachViec.tsx` |
| 29 | Tìm tên HV ở Công việc chưa ra dòng Chuyển lớp của BPXL (đợt cuối) | 24b | dòng dựng ở `worklist/giaoViec.ts`: thêm `tenHv` cho `khopTimViec` |
| 30 | Hộp Lưu phân công: tên việc "Chuyển lớp · Đổi GV" xuống hai dòng vì cột hẹp (đợt cuối) | 24b | độ rộng cột |
| 31 | `OBaoPh`, `BaoPhDu` không còn nơi dùng (đợt cuối) | 24b | gỡ ở `yThuc/BangLan.tsx` |
| 32 | Công việc: dòng "Báo cáo PH" của cả lớp để trống dòng tên phía trên (đợt cuối) | ảnh 22b | dòng việc cả lớp |
| 33 | Cuối khoá: thông báo "Đã hoàn tác" che nút Chốt ở góc phải dưới (đợt cuối) | ảnh 22b | chỗ đặt thông báo khi trang có thanh chân |
| 34 | Panel Cuối khoá: ô Bước tiếp cắt chữ "Tạm dừng / Kết thúc học", cần 157 px mà ô 106 (đợt cuối) | 22b | cột Bước tiếp của panel |

Theo dõi, chưa phải lỗi: một phiên cloud gặp `SQLITE_INTERRUPT` một lần khi chạy hai sqld cùng lúc, ở cách lưu CŨ, chạy lại không gặp. Log bản thật có dòng này thì xem tiếp.

## Giữ như nay (không làm)

- Khoá và quyền theo hạn vẫn theo ngày, không theo giờ (N394, [XM] 2).
- Mở lại việc đã quá giờ trong ngày thì quá hạn ngay (N394, [XM] 3).

## Chủ SP đã duyệt (N401, 24/12)

Lời luật đầy đủ: `grep -n "^| N401 " plan.md`. Số là số mục ở N401.

| Mục | Phiên | Chỗ sửa, điều phải giữ |
|---|---|---|
| ① GVCN lớp thường cũ chỉ xem | 24c | `yThuc/access.ts` (`lamXuLyDuocGiao`, `quyenSuaXuLyGoc`), panel xem lần xử lý. Chỉ ca HV từ lớp thường đã lên FT; N363 ⓑ (lộ trình đã kết thúc) không đổi. Việc GVCN cũ đang giữ mà còn mở thì chuyển người theo luật sẵn có, không để việc không ai làm được |
| ② Điểm theo tháng thi thật | 24a | `baoCaoPh.ts`, dùng `tuanKnSql` của Đợt 18a. Kỹ năng chưa thi: giữ như nay. Hai tháng liền không được đếm trùng hay mất điểm. Báo cáo đã gửi không tự đổi chữ |
| ③ Không sinh "Xác nhận cấp bậc" cho HV mới tinh | 24a | Mới tinh = chưa có lộ trình, vi phạm, lớp nào trước lần thêm này. HV cũ quay lại vẫn sinh. Hộp giao việc và việc thật phải khớp nhau |
| ④ Duyệt chuyển lớp một bước | 24b | Bảng việc tự giao ở panel giữ nguyên; bỏ hộp sau khi bấm Duyệt; Hoàn tác như nay |
| ⑥ Ô hạn có giờ | 24b | Dùng hàm ghi hạn của Công việc, không viết hàm mới |
| ⑦ "Lưu và giao việc · 5s" | 24b | Mọi nút đếm giây của hộp giao việc |
| ⑧ Một tên cho một việc | 24c | Hộp giao việc và chuông lấy tên ở Công việc; tin cũ không viết lại |
| ⑨ Nhãn lộ trình cũ | PTA Design UI/UX | Nhánh `giao-dien-dong-bo` |
| ⑩ Tin cảm xúc kèm chữ bình luận | 24c | Khoảng 40 chữ cái đầu, một dòng; bình luận bị sửa hay xoá thì không lộ chữ cũ; người không còn quyền xem thì không có tin (N393) |
| ⑪ Hoàn tác đổi người gỡ tin | 24c | Gỡ tin "được giao" chưa đọc của lượt vừa hoàn tác; tin đã đọc giữ |
| ⑫ Khung trống khi tìm HV | 24b | Còn một dòng chữ, kết quả "Lớp khác" ngay dưới |

Mục ⑤ ⑭ ⑮: giữ như nay. Mục ⑬: đã làm ở Đợt 16c theo câu chủ SP trả lời riêng (hiện cả việc đã xong); Quá hạn và Khẩn cấp chỉ hiện việc chưa xong (N403, phiên 16b).

Phiên: 24a XONG (#3361) · 24d XONG (#3368; máy chủ: mục 6, 16, 17, 21 phần "Sắp nhận", 22, 24, 25) · 22d XONG (#3365): mục 18, 19, 21 phần SĐT · 24c XONG (#3369): chuông và quyền · 24b XONG (#3373): giao diện + mục 26; mục 8, 10 đã hết nhờ 24a.


## PTA cho sửa thêm tệp (24/12)

- 24a: `BangVanHanh.tsx:348`, `BangLuotPanel.tsx:531`, `xuatV2.ts:54` (trễ 0 ngày ghi "Làm muộn", cột Trễ "< 1 ngày", "Chưa làm · quá hạn").
- 18c: `phanTich/viecDaXong.ts`, `LuotThuongPage.tsx`, khối chọn vi phạm trong `PanelTraLai.tsx`.
- 20c: `routes/index.ts` chỉ trong `GET /classes/:id/ho-so`, đo trước; từ 5 lượt mạng thì mở điều kiện `caTrang` trong `mywork.ts`.
- 23b: `prN295.tests.ts`, `pr6cPanelAp.tests.ts`; không sửa `prUxG.tests.ts`.

## Đã hỏi chủ SP (trả lời ở N401)

- Ô hạn ở hồ sơ HV, tab Ý thức, Trao đổi với PH đỏ theo giờ nhưng chỉ ghi ngày (N394, [XM] 5). Khuyến nghị: ghi thêm giờ khi hạn có giờ, như ở Công việc.
- Công việc ở "Tất cả", khi lọc theo hạn (Quá hạn, Khẩn cấp) hoặc mở từ link một loại việc: trang chỉ hiện việc chưa xong (Đợt 16c). Khuyến nghị: giữ, số ở nơi bấm khớp số trên trang.
- **GVCN lớp cũ, HV đã lên FT:** trang ghi "Lớp cũ · chỉ xem" nhưng trong lần xử lý vẫn bấm được "Bỏ", "Thêm vi phạm", "Thu hồi". Bấm "Bỏ" thì GVCN mới có thêm việc "Xử lý vi phạm" mà không có chuông. Hai luật chọi nhau: N219 (người giữ đợt được sửa lần đã đóng, `yThuc/access.ts:233`) và chữ "chỉ xem" trên trang. Khuyến nghị: chỉ xem, ẩn ba nút, máy chủ cũng chặn; GVCN lớp mới và Head vẫn sửa được. Gộp với câu "GVCN lớp thường cũ không sửa vi phạm khi HV lên FT".
- Thêm HV mới tinh cũng sinh việc "Xác nhận cấp bậc vi phạm HV cũ" cho GVCN. Khuyến nghị: không sinh cho HV chưa từng học ở trung tâm.
- Duyệt chuyển lớp hiện bảng việc tự giao hai lần (ở panel, rồi ở hộp sau khi bấm Duyệt) và phải chờ thêm. Khuyến nghị: giữ bảng ở panel, bấm Duyệt là xong, vẫn Hoàn tác được.
- Nút "Lưu và giao việc (5)": số giây dễ đọc thành 5 việc. Khuyến nghị: "Lưu và giao việc · 5s".
- Một việc hai tên: hộp và chuông ghi "Nhận thông tin", Công việc ghi "Chuyển lớp · Đổi GV". Khuyến nghị: dùng tên ở Công việc.
- Hồ sơ HV đang xem lộ trình cũ không có chỗ nào ghi là lộ trình cũ. Khuyến nghị: thêm một nhãn ở đầu trang (làm trên nhánh Hồ sơ HV mới).
- Tin cảm xúc không nói ở bình luận nào. Khuyến nghị: kèm vài chữ đầu của bình luận.
- **Báo cáo PH theo tháng, HV thi bù một kỹ năng sang tháng khác** (Đợt 18a): tuần in ra đã đúng kỹ năng, nhưng điểm vẫn tính vào tháng của cả lượt MT. Ví dụ MT xếp tháng 11, Writing đã thi tháng 10 thì điểm Writing vẫn vào báo cáo tháng 11. Khuyến nghị: tính theo tháng kỹ năng đó thi thật.
