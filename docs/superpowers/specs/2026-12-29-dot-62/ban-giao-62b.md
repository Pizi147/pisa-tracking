# Bàn giao 62b · Case, phương án (N539 ② ③ ④ ⑤ ⑥ ⑧)

Nhánh `claude/dot-62b-case`, từ `1ea024916`. Chưa mở PR, chưa chạy check đầy đủ. Không migrate.

## Sáu ý
| Ý | Gốc | Sửa ở | Phép kiểm |
|---|---|---|---|
| ③ Hết PA mà Case còn mở thì có việc Thêm PA | Công việc, hồ sơ, Tổng quan chỉ đếm Case **chưa từng** có PA | `cases/sosState.ts` `HET_PA_SQL` (một định nghĩa), `sosV4.ts` `viecTiepCuaCase`, `worklist/mywork.ts` `thieuPa`, `cases/caseLop.ts`, `CasePanel.tsx` | D62b-3a, 3b, 3c, 3d |
| ④ Hạn Thêm PA tính từ hôm hết PA | Hạn lấy ngày mở Case, nên xoá PA cuối hay mở lại Case là quá hạn ngay | `shared/domain/cases.ts` `hanThemPa`, `cases/hanChuyenLop.ts` `datHanThemPaHomNay`, `khoiPhucRac.ts` (Khôi phục PA trả hạn cũ) | D62b-4a, 4b, 4c |
| ⑤ HV vắng MT kế thì Kết quả cuối không chọn sẵn Chốt Case | Form coi "có MT kế" là đã đủ căn cứ | `cases.ts` `VANG_MT_SQL`, `paDongBo.ts`, `CapNhatTuan.tsx` | D62b-5 |
| ⑥ Khôi phục kết quả PA ngay ở thẻ PA | Hết thông báo Hoàn tác thì ở Case không còn chỗ lấy lại | `khoiPhucRac.ts` `ketQuaDaXoa`, `CasePanel.tsx` `DongDaXoaKq` | D62b-6, XCP-12 |
| ⑧ Đổi GV rồi đổi về trong ngày thì hạn như cũ | Mỗi lần đổi đặt lại hạn từ hôm nay, không nhìn lần trước | `hanChuyenLop.ts` `hanTruocKhiRoi`, `soNghiaVu.ts` `daVe` | D62b-8 |
| ② Thẻ "Bỏ n phần": Head quyết từng phần | Thẻ chỉ có một kết quả cho mọi phần | `duyet/phanThe.ts` (mới), `yeuCau.ts` `quyetPhan` `hoanTacPhan`, `chonBuocSos.ts` `quyetPhanBo`, `PhanYeuCau.tsx` (mới) | D62b-2a, 2b, 2c, 2d |

## Việc Thêm PA tăng (đo trên bản chép 25/12)
**48 việc mới**: UB 34 · CP 6 · MB 6 · BC 2. 46 Case hết PA trong tháng 12, 2 trong tháng 11. Case nào cũng có người giữ và có Mô tả.
Kế hoạch ước 71. Bớt 16 Case SOS 0, 6 HV đã đạt lại, 1 Case có PA bổ trợ đã chạy hết khoá, vì việc tiếp của các Case đó là Chốt Case.
Case hết PA từ trước ngày lên bản tính hạn từ ngày lên bản (mốc `dot62g_sos_ve_tam_da_chay` của 62g), nên không ai mở ra đã quá hạn.

## Tốc độ + compute
| Đường | Trước → sau |
|---|---|
| `/my-work`, Tổng quan, hồ sơ lớp, hồ sơ HV | không thêm câu (cột ghép vào câu sẵn có) |
| `GET /cases/:id` | +1 câu (kết quả đã xoá) |
| Đổi người giữ Case cả lô | +1 câu mỗi lô, không theo số Case |
| `POST /yeu-cau/:id/phan` (mới) | đồng ý 18 · từ chối 41, trần 54 |
| `POST /yeu-cau/:id/phan/hoan-tac` (mới) | 17 · 35, trần 46 |

`tocDo.run`: mọi đường và vai trong trần câu, trần dòng, cả khi nhân dữ liệu ×3. Ảnh chụp TD4-a của `/my-work` đổi 3 băm vì có việc Thêm PA mới; đưa riêng `thieuPa` về như cũ thì cả 11 băm trùng ảnh cũ.

## Câu hỏi logic (K19)
| Mã | Trả lời | Phép kiểm |
|---|---|---|
| A1, A2 | Việc Thêm PA gắn theo Case, người giữ Case làm. Case nào còn PA chạy, chờ xác nhận hoặc có thẻ chờ Head thì chưa ra việc | D62b-3a, 3c |
| A3 | Thêm PA hoặc chốt Case thì việc tự hết | D62b-3a |
| A4 | Việc đang mở: khoá `support:<Case>`, mỗi Case một dòng. Lần Thêm PA thứ hai trở đi khi đã xong mang khoá `support:<Case>:<lần>` | D62b-3a, 13 |
| C3 | Công việc, hồ sơ HV, Tổng quan dùng chung `HET_PA_SQL` | D62b-3a |
| D5, E5 | Quyết một phần rồi Hoàn tác: so từng dòng cả DB, về như trước | D62b-2b |
| F1, F3 | Ai được sửa không đổi, trừ ⑥: người đã xoá khôi phục được mục mình xoá khi còn xem được Case (như vi phạm, N406) | D62b-6, XCP-12 |
| G2 | Đổi GV thường: hạn từ hôm nay như cũ. Về lại người cũ cùng ngày: hạn cũ | D62b-8 |
| G3 | Khôi phục PA đã xoá trả cả hạn Thêm PA, nếu chưa ai đổi tiếp | D62b-4a |
| H1 | Quyết từng phần không gửi tin; thẻ đóng thì người gửi nhận một tin gộp | D62b-2a, 2c |
| I1 | Không migrate | – |

## PTA cần biết
1. **②** Có phần được đồng ý thì thẻ ghi "Đã duyệt", dù phần cuối bị từ chối; lời kèm kể từng phần, tiêu đề tin là "Đã duyệt một phần". Huỷ quyết định của thẻ đã đóng chỉ trả phần cuối; các phần quyết trước có Hoàn tác riêng ở thẻ. Từ chối từng phần vẫn cần lý do (N50-6).
2. **②** Hoàn tác một phần thì web không tự duyệt thẻ đó khi quá hạn nữa (như N334 ②). Phần bị từ chối đã có người làm thì không Hoàn tác được.
3. **③** HV đã đạt lại, SOS 0, Case nhẹ, Case đã chọn hướng theo dõi: không ra Thêm PA. **PA bổ trợ đã chạy tới Cuối khoá (hoặc Mini Test) cũng không**: việc tiếp vẫn là Chốt Case, đã được chốt "Giữ Chốt Case" ngày 29/12 (phép kiểm LT2a (5), D62b-3c). Chưa ghi vào `plan.md` 1.6, PTA ghi khi gộp. Mở lại Case thì hướng cũ do máy đặt lúc đóng được xoá, nếu không Case mở lại không ra việc.
4. **③** Chỉ số Phân tích `case-thieu-pa` và chuông giao Case giữ nguyên (vùng của 62e).
5. **⑤** Chỉ chặn ở form; máy chủ không bắt buộc ô Quyết định.
6. **⑧** Áp cho mọi hạn của Case dời khi đổi GV, kể cả đổi qua người thứ ba. Đã ghi kết quả hoặc dời tay ở giữa thì tính lại như thường. Sổ nghĩa vụ không đếm đôi: sửa `phanTich/soNghiaVu.ts`, **62e cũng làm ở tệp này**, gộp thì xem hai chỗ `chuyenLopCn`, `chuyenLop1Cn`.
7. **⑥** Dòng Khôi phục tự mất khi PA đã có kết quả mới, PA đã đổi, hoặc quá 30 ngày.
8. Đổi kỳ vọng phép kiểm cũ: `prOv13a`, `prHoanThanhCase` (③), `prXoaCasePa` XCP-12 (⑥), `prDot42c` 42c-8a (②), `prCvM1` CVM1-7 (③, badge GV 17 và 18 của bản demo mỗi người +1), băm TD4-a ở `tocDo.run.ts` (③).
9. **Đỏ sẵn từ 62g, chưa sửa:** `thanhPhanChung` L17 tìm nguyên văn `xem: hetCha ? t('Đã dừng · SOS đã đổi')` và `const hetCha = !!data && !data.cha;` trong `PanelViec.tsx`; 62g đã đổi hai dòng đó (N541). 62b không đụng tệp này.
10. Thẻ "Bỏ n phần" kể tên các phần hai lần (ô Hiện tại và khối Từng phần) vì khung thẻ dùng chung bắt buộc ô Hiện tại. Tôi giữ khung.

## Sửa sau rà (29/12)
PTA rà ra năm lỗi, cả năm tái hiện được bằng phép kiểm đỏ rồi mới sửa. Mỗi lỗi một commit.

| Lỗi | Gốc | Sửa ở | Phép kiểm |
|---|---|---|---|
| Hoàn tác "Từ chối" phần kỹ năng không gỡ tin Case của GV | Gỡ tin theo thẻ đọc lúc phần đó chưa về "còn chờ" | `duyet/yeuCau.ts` `hoanTacPhan`: lưu phần trước, gỡ tin theo thẻ đọc lại | D62b-9 |
| GVCN khôi phục phần Head đã đồng ý bỏ, thẻ và tin vẫn ghi "Đồng ý"; API trả trạng thái khác thẻ | Khôi phục không đụng phần đã quyết; API trả tên nút vừa bấm | `chonBuocSos.ts` `boDaQuyet` (cả bước và kỹ năng), `phanThe.ts` `goDaQuyet`, `yeuCau.ts` `sauQuyet` | D62b-10 |
| GV tự thêm PA rồi tự xoá thì được hạn mới | Mọi lần xoá PA cuối đều đặt lại hạn | `cases.ts` `xoaPa`, `xoaPaTrongTx` | D62b-11 |
| Đổi GV: Case đã hết PA sang người mới ngay | Kỳ cuối chỉ xét "chưa có PA nào" | `hanChuyenLop.ts` `kyCuoiXong` dùng `CHO_THEM_PA_HET_SQL` | D62b-12 |
| Lần Thêm PA thứ hai không vào Đã xong | Chỉ lấy PA đầu tiên, bỏ hẳn Case có PA quy chế | `phanTich/lanThemPa.ts` (mới), `viecDaXong.ts`, `soNghiaVu.ts` | D62b-13, 14 |

- **Hạn Thêm PA (PTA quyết 29/12):** đặt lại từ hôm nay chỉ khi người có quyền duyệt Case xoá PA cuối, Head duyệt thẻ xin xoá, hoặc mở lại Case. GV tự xoá thì hạn về đúng hạn trước đó. Hệ quả: GV xoá PA duy nhất của một Case mở đã lâu thì việc Thêm PA quá hạn ngay.
- **Đổi GV:** Case hết PA trước ngày đổi là việc của GV cũ, chưa Thêm PA thì Case chưa sang. Hết PA từ ngày đổi trở đi là việc của người nhận.
- **Lần Thêm PA:** việc đang mở vẫn mang khoá `support:<Case>` ở Công việc; sổ nghĩa vụ ghi theo lần (`:2`, `:3`). Mỗi lần giữ hạn của lần đó, dù sau này hạn bị đặt lại. Mỗi lần đặt lại hạn ghi thêm một dòng `viec_han_lan` loại `dat_lai:han_them_pa`, không migrate.
- **Không tính là một lần:** thay PA trong cùng lần ghi, PA máy tạo, PA bổ trợ đã chạy hết khoá, HV đã đạt lại, và PA thêm trước ngày lên bản. Nhờ vậy lên bản không sinh việc trễ cũ.
- **Đo trên bản chép 25/12:** 153 việc Thêm PA đã xong giữ nguyên từng dòng (khoá, hạn, ngày xong). Số câu không đổi ở cả ba đường: việc đã xong mọi chi nhánh, sổ một chi nhánh, Đã xong 30 ngày của một GV. Thời gian ngang nhau.
- **Kiểm thêm (D62b-15), không phải sửa:** Tạm dừng HV rồi Hoàn tác thì thẻ đã quyết hai phần về đúng như cũ và quyết tiếp được; Case đang hết PA về đúng việc và hạn cũ. Case khôi phục từ Thùng rác giữ hạn cũ. Tạm dừng rồi Quay lại học thì Case vẫn đóng (N539 ①).

### Lượt mạng của trang Case và hai đường lưu PA (sau gộp)
- **Gốc:** ba câu đọc của 62b chưa đi chung lượt: kết quả PA đã xoá (`GET /cases/:id`), cờ Khẩn cấp của việc Thêm PA khi Case hết PA (trang Case, Kết thúc PA), hạn Thêm PA lúc mở lại Case.
- **Sửa:** khai cả ba vào `docTruoc` / `docTruocGhi` sẵn có, ở `caseDetail`, `moLaiCase`, `xoaPaTrongTx` (`cases.ts`) và `docKetQuaDaXoa` (`thungRac.ts`). Không nâng trần, không bỏ câu, không đụng FormPa, CapNhatTuan, ThaoTacCase, normalizeMetrics, closeCaseOutcome, updateResult.
- **Đo:** trang Case 11 → 10 lượt, Case có thẻ 9 → 8, mở lại Case 35 → 34, Kết thúc PA 17 → 16. `prDot20c`, `prDot28a`, `prDot28b1`, `prDot62b` xanh.

### Hai lỗi nhẹ rà lần hai (đều tái hiện được, phép kiểm đỏ trước)
- **Case giữ ở GV cũ, Head xoá PA cuối sau ngày đổi** (D62b-16): `kyCuoiXong` lấy ngày muộn hơn giữa ngày hết PA và lần đặt lại hạn Thêm PA gần nhất (`dat_lai:han_them_pa`, cùng câu, không thêm lượt). Case thôi giữ ở lượt quét kế tiếp, tức lần mở trang đầu tiên sau khi xoá. GV cũ tự xoá PA, hoặc Head xoá trước ngày đổi: vẫn là việc GV cũ. Mở lại Case cũng đặt lại hạn nên tính như vậy.
- **Link Thêm PA mở ra dòng đã xong cũ** (D62b-17): khoá `support:<Case>` tìm việc đang mở trước, không có mới tới việc đã xong (`moViecGoc`). Head chỉ gặp lỗi này khi lần một xong trong 7 ngày gần đây (sổ người làm). Link việc loại khác không đổi.

### Đổi bước SOS: 219 → 215 câu SQL (trần 218, `prDot42a1` 42a1-5e)
- Hai nguyên nhân: 62b hỏi thẻ "Bỏ n phần" lại cho từng mục lấy lại (3 câu); 62g thêm thẻ duyệt vào `dongSos` nên Đổi bước chụp bảng đó hai lần (2 câu).
- Sửa: `doiBuoc` gỡ một lần cho cả lô trước khi trả từng mục (`boDaQuyet`), bỏ dòng chụp trùng ở `dongDoi`. Luật không đổi. Đổi 1 mục 100 → 98, Hoàn tác 30. Phép kiểm D62b-18.

### Hai phép quá trần tìm thêm khi quét mọi tệp có trần
- **Lưu phân công GV** (`prDot21a` GG-10, trần 77 lượt mạng): lớp 19 79, lớp 16 78, nay đạt. Hạn cũ khi đổi về người cũ (`hanTruocKhiRoi`) đi chung lượt với hạn theo luật.
- **Đổi người viết báo cáo cho một HV** (`prDot32b` D32b-14, trần 60 câu): 61 → 56. Tên bài của việc Case đã xong đọc ngay trong câu Case, thôi hỏi từng lớp.
- Còn đỏ, không thuộc 62b: `prDot40b` 40b-8 so chữ trong `DongYtHv.tsx`, dòng "Gán TVV" đã đổi ở 62d (`96830cb0e`).

### Khôi phục kết quả cuối còn sót dòng hạn Thêm PA (53c-a, check lượt đầu)
- **Gốc:** mở lại Case luôn đặt hạn Thêm PA, kể cả khi PA về đang chạy ngay sau đó. Nay bốn đường trả PA về (xoá kết quả cuối, Hoàn tác kết quả, Mở lại PA, Huỷ quyết định PA) không đặt nữa (`moLaiCase` `paVe`), nên không có gì để sót.
- **Đường có thể còn lại Case không PA** vẫn đặt hạn; Hoàn tác trả cả cột và dòng nhật ký `dat_lai`: Hoàn tác lần sửa kết quả (`dongKetQuaPa`), Hoàn tác sau Huỷ quyết định (`dongHuy`). Có người đổi Case ở giữa: giữ như luật 53c-a.
- `kyCuoiXong` chỉ đọc dòng `dat_lai` ghi sau lúc tạo Case (số Case đã xoá có thể được dùng lại). Phép kiểm 62b-19, 62b-20 ở `prDot53c`.

## Đã kiểm
- `tsc` máy chủ và web sạch. Gỡ mã từng ý thì cả 14 ca D62b đỏ, trả lại thì xanh.
- 125 tệp phép kiểm liên quan (Case, duyệt, Công việc, SOS, hạn, xoá và khôi phục) cùng chuỗi chính của `run.ts`: xanh, trừ L17 đã đỏ sẵn (mục 9). Bộ đo `tocDo.run`: xanh.
- Máy kiểm giao diện: chỗ báo ở phần mới là viền focus của `PhanYeuCau.tsx`, máy báo nhầm vì nút dùng `.btn`, `.link-nho`, `.field` đã có viền ở `index.css`. Các chỗ còn lại có từ trước.
- Ảnh tối 1440 trên bản demo: thẻ 3 phần, ô lý do, sau khi quyết, sau Hoàn tác, dòng Khôi phục, Case hết PA. Bấm thật: Từ chối, Đồng ý, Hoàn tác một phần, Khôi phục kết quả PA.
- Chưa chạy `npm run check` đầy đủ.

Chú thích `ponytail:`: một chỗ, `phanTich/lanThemPa.ts` (không xét Case tạm, đã chọn theo dõi, HV nghỉ tại lúc thêm PA cũ).

## Để bấm thử cuối
- **Head**, Chờ duyệt, thẻ "Bỏ n phần": Đồng ý một phần, Từ chối một phần có lý do, Hoàn tác từng phần, rồi quyết phần cuối. **GVCN** nhận đúng một tin.
- **GV**: ghi kết quả PA rồi xoá, tải lại trang, bấm Khôi phục ở thẻ PA.
- **GV**: chốt PA cuối của một Case, về Công việc thấy Thêm PA, hạn tính từ hôm nay.
- **Head**: đổi người giữ Case sang GV khác rồi đổi về, hạn không đổi.
- **GV**: Kết quả cuối của HV vắng MT kế, ô Quyết định trống.
