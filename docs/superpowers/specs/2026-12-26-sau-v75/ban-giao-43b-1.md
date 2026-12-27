# Bàn giao 43b-1 · Case sang thẳng GV mới

Nhánh `phong/dot-43b-1-sang-thang`. Kế hoạch: `43b-chuyen-lop.md`, Việc 1 đến 6 xong. Việc 7 đến 10 là 43b-2.

## Kết quả bản chép (mig.sqlite 25/12, nâng lên main, ngày giả 25/12/26)
Mỗi ca chạy trong một giao dịch rồi cuộn lại, so cả DB trước và sau Hoàn tác; chạy cùng kịch bản trên main (`eed384449`) để đối chiếu phần HV, cả lớp, đổi GV.
- Chưa chuyển gì, quét một lượt: chủ mọi Case y nguyên, dòng chờ 15 · 11 · 1 y nguyên. Sau mọi ca dưới đây cũng vậy.
- 14 HV đi, về, Hoàn tác từng bước: 56 lần Case đổi chủ, đều sang người đang dạy lớp mới. 3 HV có Case đang treo: 17 lần, Hoàn tác trả đúng dòng treo cũ.
- Cả lớp cuối khoá, 6 lớp: 36 Case đổi chủ. Đổi GV, 10 lần lưu: 68 Case. Lớp chưa có GV, 6 HV: 9 Case chờ, không Case nào đổi chủ.
- Sau Hoàn tác còn khác: vài chuông báo chuyển lớp (`nt:`, `cl-luot:`, `gv:van_hanh:`), một việc Nhận thông tin tự đóng, giờ cập nhật ở `nghia_vu`. Main để lại y như vậy.
- Nâng cấp từ bản 25/12 mở thêm 16 Case, mở lại 1 Case: phần có sẵn của main, không đổi chủ Case nào.

## Đã chọn trong mã
- Cờ ở `mac_dinh` của dòng `cho_chuyen`: 1 = sang thẳng · 2 = sang thẳng nhưng chỉ chờ GV đúng môn · 0 = luật cũ (Case đang treo, GV nghỉ).
- Sang ngay trong lần chuyển thì đổi người từ mốc; chờ lớp có GV thì từ hôm Case thật sự sang. Hạn của GV mới luôn đếm từ hôm nay.
- Tin `nhan_case:{lớp}:{GV}:{ngày}` không vào bản ghi Hoàn tác, đảo xong thì đếm lại. Đổi GV của lớp không gửi tin này vì tin nhận lớp đã ghi số Case.
- `vi` (Việc 5) xét lớp HV học ngày đổi người, không phải lớp đang học như kế hoạch: HV về lại lớp cũ thì kỳ cũ vẫn là "Chuyển lớp".
- Web chỉ thêm một dòng "Chờ phân công GV · {lớp}" cho `cho_gv`, vì không có thì hiện nhầm nút Tiếp tục / Dừng hẳn. Màn đầy đủ là Việc 7.
- PTA rà PR 3629: `kyMoiKhiDoiLop` (39b-3) bỏ qua Case vừa đổi chủ trong chính lần chuyển (mốc `chuyen_lop:moc` ghi từ lúc HV vào lớp mới). Trước đó chuyển lùi ngày, hoặc lệnh thi hành trễ, thì PA kỳ 4 tuần của GV mới bị tính lại từ ngày lùi, có thể quá hạn ngay lúc nhận. Case ở nguyên GV không đổi. Phép kiểm 43b-2t, 43b-2t2.

## [XM] để 43b-2 (PTA đồng ý 28/12)
- **Đổi GV bỏ sót Case có lượt Test ở lớp cũ.** Máy tìm Case theo lớp của lượt trước, lớp HV đang học sau. HV đã chuyển lớp mà Case sinh từ MT ở lớp cũ thì đổi GV ở lớp mới, Case vẫn ở GV vừa thôi dạy, không có dòng chờ. Bản chép: 27 Case đang mở của 16 HV thuộc diện này. Main cũng vậy, kế hoạch không nhắc. Đề xuất: Case đã có chủ thì tìm theo lớp HV đang học trước (như quyền xem Case, `LOP_CUA_CASE`), Case đang treo giữ như nay; làm một phần riêng có phép kiểm, trước hoặc cùng 43b-2. Chỗ sửa: `NOI_CASE_LOP`, `docViecLo` (`cases/owner.ts`).
- Đổi GV bộ môn sau quyết định chuyển lớp: dải gọi tên GV mới, việc Bàn giao vẫn ở GV cũ (`pta-da-quyet.md`): việc nằm ĐÚNG người, N83 giao cho người giữ môn ngày ra quyết định (`giuMon`, `viecBanGiaoGoc`). Sai là dải Hồ sơ Lớp, vì `gvMonBanGiao` gọi tên theo phân công đang chạy. Bản chép: 0 trong 33 quyết định đang chờ bị lệch, 14 quyết định cũ ở 5 lớp. Để 43b-2: `daiChuyenLop.ts` đọc thêm phân công đã hết (`PC_CU_LENH_SQL`) và chọn người theo ngày ra quyết định từng HV. Không nằm trong đường Case nên không sửa ở đây.
- Case ở nguyên GV, chuyển lùi xa (luật 39b-4, có trên main): kỳ chưa tới hạn bị tính lại thành ngày đã qua. Đọc mã `kyMoiKhiDoiLop`, chưa thử: hôm nay 24/02/27, chuyển từ 20/01/27, hạn 25/02/27 thành 18/02/27. Cách sửa: hạn tính lại mà đã qua thì lấy kỳ kế tiếp; phép kiểm đỏ trước.

## [XM] đã theo đề xuất (ba ý 1, 3 và dòng "Chờ phân công GV" PTA đã nhận ở N525)
- Ô GV để trống: Case chờ GV đúng môn, GVCN không nhận thay (cờ 2). Đề xuất: giữ.
- Case có cờ giữ khoá chống trùng (kế hoạch: xoá), để SOS / Case mới gộp đúng Case. Đề xuất: giữ.
- Tin của người giữ giữa chừng (A → B → C cùng ngày) để nguyên. Đề xuất: giữ.

## Tốc độ (trần đã nới, lý do ở `tocDoDuong.ts`)
Case đổi chủ ngay trong lần lưu, trước đây lúc GV mới bấm nhận. Câu SQL: quay lại ngay 377 → 386 (đo 380) · `chuyenNgay` 252 → 269 (đo 263) · `luuPhanCong8Lop` 179 → 210 (đo 203) · `hoanTacPhanCong8Lop` 76 → 82 (đo 79) · 37a-11 456 → 465 (đo 458). Lượt mạng: lưu phân công 72 → 76 (đo 73 đến 75; đã gộp hai câu đọc, phần còn lại là hai câu đổi chủ phải có kết quả mới tính hạn tiếp) · 37a-13 140 → 152 và 130 → 140 (đo 148, 136). Số câu không theo số Case (1 Case 236 = 4 Case 236).
`GET /cases/:id`: câu đọc bàn giao vẫn là một câu.

## Để bấm thử cuối
- Chuyển một HV có Case sang lớp khác: Case ở GV mới ngay, GV mới có một tin "Nhận Case · n HV"; Hoàn tác thì Case về và tin bớt HV.
- Chuyển sang lớp chưa có GV: Case ghi "Chờ phân công GV", GV cũ vẫn sửa được; xếp GV xong thì Case sang.
- Đổi GV của lớp đang có Case: hộp Lưu ghi "Nhận ngay", GV mới chỉ nhận tin nhận lớp.
