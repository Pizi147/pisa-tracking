# Bàn giao phần 39b-2: kết quả PA, kết thúc PA, hoàn tác (PR 2 = Việc 4 đến 8 và 10)

Nhánh `claude/dot-39b-2-ket-qua-pa`. Đặc tả: `39b-case-pa.md`; luật: `plan.md` N479, N494, N495 ⑮, N499 ③. Khung, thao tác trước và sau: `khop-khac.md`. Không migrate, không thêm cột.
**Có đổi quyền:** GV, GVCN không tự kết thúc PA nữa, Head duyệt.

## Đã làm
| Việc | Trên web | Máy chủ |
|---|---|---|
| 4. Tiếp tục | Ghi Hướng cải thiện cho kỳ tới; kỳ đã ghi vẫn hiện nội dung cũ. | Dòng lịch sử `case_intervention_revisions` nguồn `tiep_tuc`; nháp giữ cả nội dung này. |
| 5. Kết thúc PA | GV, GVCN bấm thì ra thẻ chờ Head, PA vẫn chạy. Head bấm thì kết thúc ngay. | Loại thẻ mới `ket_thuc_pa`: duyệt, từ chối, rút, quá hạn, huỷ quyết định. |
| 6. Lần cuối | Kết thúc Case, hoặc Tiếp tục theo dõi với mô tả và PA mới, trong một lần lưu. | Trường `cuoi`; bản đảo `ket_qua_cuoi`. |
| 7. Hoàn tác lần sửa | Lần sửa nào cũng có Hoàn tác. | `POST /interventions/:id/hoan-tac-sua`: người vừa sửa, 15 phút, một lần. |
| 8. Form theo khung | `khop-khac.md`. | – |
| 10. Chốt | PA "Khác" hiện tên GV đặt ở Công việc, Việc đã xong; "Giữ nguyên" thành "Tiếp tục"; hướng dẫn và cẩm nang GV sửa theo. | – |
| Từ lượt rà 39b-1 | Thẻ Đổi PA hiện tên GV đặt thay "Khác". | – |
| Để lại từ 39g | Mũi mở ở `FormPa`, `CasePanel`; lớp trỏ chuột ở `CaseSosControls`, `TheYeuCau`, `MockDetailPage`, `NhanXet`. | – |

## Đã rà
- `/code-review high`, hai lượt: bốn lỗi, đã sửa cả bốn, mỗi lỗi có phép đỏ trước.
  1. Đã qua mốc mà lùi Ngày ghi về đúng mốc thì Kết thúc Case bị chặn (39b-6d).
  2. Sửa mà không đổi gì rồi bấm Hoàn tác thì đảo mất lần sửa trước (39b-7c).
  3. Hoàn tác lần ghi có Kết thúc PA làm mất thẻ người khác đã gửi trước (39b-5e).
  4. Xoá kết quả đã khép PA thì thẻ Kết thúc PA không chờ lại (39b-5e).
- Rà bảo mật: làm tay trong phiên, không chạy agent phụ như skill `/security-review` yêu cầu. Đã xem quyền từng đường ghi (`/result`, `/sua`, `/hoan-tac`, `/hoan-tac-sua`, `/ket-thuc`, xoá kết quả, duyệt và rút thẻ), tham số SQL, đổi id PA. Không thấy lỗ hổng. PTA nên chạy lại skill khi nhận PR.

## [XM] cho PTA
1. Khung cho GVCN rút thẻ Kết thúc PA; máy chủ chỉ cho người gửi rút. Đang giữ luật máy chủ.
2. Tiếp tục theo dõi cùng loại PA: nếu mốc mới không muộn hơn mốc cũ thì giữ mốc cũ. Số buổi gửi kèm bị bỏ qua, sửa ở thẻ PA.
3. PA mới không có dòng "Chạy tới …" như khung.
4. Mini Test dưới 70 % không còn ô hoàn thành Case trong form. Muốn kết thúc Case thì bấm ở Kết luận.
5. Nút lưu khi còn thiếu vẫn bấm được để đưa tới ô thiếu; khung làm mờ.
6. Head còn nút "Đề xuất PA khác…" cạnh Thay PA ở PA quy chế.
7. Tệp của PA thay bị sửa bỏ vẫn nằm trong kho, vì Hoàn tác cần nó (chú thích `shortcut:` ở `suaKetQuaGoc`). Chưa có việc quét dọn.
8. Cẩm nang `docs/cam-nang/MANUAL - GV.html`, `.pdf` và ảnh trong đó chưa dựng lại; mới sửa nguồn `gv.mjs`.

## KHÔNG KIỂM ĐƯỢC
- **K22:** máy cloud không có `D:\Github\pisa-mig\mig.sqlite`. Mọi nhánh Hoàn tác mới chạy trên dữ liệu mẫu, so mọi bảng trước và sau (39b-7a). **PTA cần thử trên bản chép thật trước khi gộp.**
- Skill `thiet-ke` và `kiem.mjs` không có trong repo; chưa chạy impeccable, unslop.
- `sqld` không có: các ca Hrana chưa chạy.
- Vai Head, GVCN chưa bấm tay, chỉ có phép kiểm máy.

## Tốc độ
Dữ liệu mẫu, GV, gọi qua HTTP, câu SQL · dòng đọc, main → nhánh.

| Đường | main | nhánh |
|---|---|---|
| `GET /my-work` | 49 · 640 | 49 · 640 |
| `GET /cases/:id` | 44 · 40 | 44 · 40 |
| `PUT /interventions/:id/nhap` | 8 · 10 | 8 · 10 |
| `POST /interventions/:id/result`, giữ PA | 54 · 52 | 54 · 52 |
| Đổi nội dung PA khi ghi kết quả | 57 · 54 | 56 · 53 |
| Hoàn tác lần ghi | 60 · 45 | 61 · 46 |
| **Sửa kết quả, chỉ đổi chữ** | 51 · 44 | **88 · 76** |
| Kết thúc PA ở kết quả (thẻ chờ Head) | không có | 61 · 59 |
| Hoàn tác lần sửa (`/hoan-tac-sua`) | không có | 55 · 49 |

Sửa kết quả tăng vì phải chụp các bảng trước và sau để Hoàn tác được mọi lần sửa (N479). Đường này ít gọi. Trần nâng ở `tocDoDuong.ts`: `suaKetQua` 97 → 130, `suaKetQuaChu` 76 → 107 câu; lượt mạng sửa chữ 17 → 21, đảo 27 → 30, đổi sang Thay 39 → 42, Mini Test 31 → 35.

## Check
`npm run check` đầy đủ trên `9892ff5a7` (đã gộp main 8682d73; sau đó chỉ thêm hai tệp tài liệu): EXIT 0, `CHECK ĐẠT` (643 s), `TẤT CẢ 9846 KIỂM TRA ĐỀU ĐẠT`, 673 tệp trên 673, `TỐC ĐỘ: 97 KIỂM TRA ĐỀU ĐẠT`, mọi bước `kiem-*` và `tsc web` đạt.

## Để bấm thử cuối
- GV: kết quả kỳ thường, chọn Tiếp tục, sửa Hướng cải thiện, lưu. Mở lại kỳ vừa ghi: còn nội dung cũ. Thẻ PA: nội dung mới.
- GV: Điều chỉnh › Kết thúc PA. Thẻ PA ghi chờ Head, PA vẫn ghi kết quả được. Rút lại.
- GVCN: Kết thúc sớm… ở PA quy chế của GV khác. GV đó ghi kết quả có Kết thúc PA rồi Hoàn tác: thẻ của GVCN phải còn.
- Head: duyệt, từ chối, Huỷ quyết định thẻ Kết thúc PA ở Chờ duyệt và ngay trong Case. Head tự Kết thúc PA: khép ngay, không có thẻ.
- GV: kết quả cuối, Kết thúc Case, Hoàn tác. Làm lại với Tiếp tục theo dõi, PA khác loại rồi cùng loại, Hoàn tác từng lần.
- GV: sửa kết quả vừa ghi (đổi chữ, đổi lựa chọn), Hoàn tác từng lần; sửa rồi lưu mà không đổi gì, Hoàn tác.
- Head: xoá kết quả đã Thay PA, Khôi phục từ Thùng rác.
- GV: Tutor và Bổ trợ miễn phí có Mini Test: form còn đủ số buổi, dòng buổi, Mini Test.
- TVV: mở Case, chỉ xem.
- Tiếng Anh: chữ nút lưu, "Next steps", thẻ duyệt.

## Sau khi ghép và thử bản chép (26/12)

**Ghép:** 39b-2 (`a92183e7b`) vào nhánh gộp lượt 2, rồi main tới `2c05aa5dc` (#3586, #3589, #3590). Đụng nhau: `khop-khac.md` (giữ cả hai phần), dòng import của `viecDaXong.ts`, `mywork.ts` (giữ cả hai), `prDot39g.tests.ts` (bỏ danh sách tệp chờ 39a-2, 39b-2 vì cả hai đã vào).

**Lỗi do ghép, git không báo:**
- 49b gửi tin "Việc mới · Duyệt …" cho Head, bản chụp của Hoàn tác lần sửa chưa biết tin này nên để sót. Đã thêm vào bản chụp (39b-7a đỏ trước).
- Thẻ "Kết thúc PA" chưa có tên tiếng Anh riêng trong tin 49b.

**Tám điểm rà độc lập:** đọc mã xác nhận đúng cả tám, sửa cả tám. Mỗi điểm có phép đỏ trước, 39b-11a đến 39b-11k.

| # | Trước | Nay |
|---|---|---|
| 1 | Gửi kèm cờ kết thúc sớm khi sửa thì GV khép được PA, không qua Head | 400, trừ lần ghi cũ vốn đã khép kiểu đó |
| 2 | Thẻ chờ sống lại với hạn đã qua, lượt quét tự duyệt ngay | Có hạn mới tính từ hôm nay |
| 3 | Xin Kết thúc PA, sửa thành Thay PA, bỏ Thay: thẻ sống lại dù không lần ghi nào còn xin | Thẻ đóng ngay lúc sửa, không sống lại |
| 4 | Hai kỳ cùng xin, bỏ kỳ sau: thẻ mất liên kết với kỳ trước | Về đúng lần ghi trước (cả Xin hỗ trợ) |
| 5 | Form lần cuối kẹt 409 khi Case vừa bị người khác sửa | Hộp "Có người vừa lưu": Lưu đè hoặc Lấy bản mới |
| 6 | Hoàn tác lần sửa khi đã có thẻ mới: lỗi máy | 409, câu nói rõ, không đổi dòng nào |
| 7 | GV đã rút thẻ, Head sửa hộ Tiến triển thì PA bị khép | PA chạy tiếp, không sinh thẻ |
| 8 | PA kết thúc qua thẻ Head duyệt (cả tự duyệt) không có nút Mở lại PA | Mở lại được như PA kết thúc thẳng; thẻ đóng "PA đã được mở lại", người gửi có tin |

**Hai điểm ngờ, cũng đúng, đã sửa:** duyệt Đổi PA rồi huỷ thì thẻ Kết thúc PA chờ lại (39b-11h); việc gắn PA mới được gắn lại khi Hoàn tác lần sửa (39b-11i).

**Thử trên bản chép `mig.sqlite`** (bản gốc chỉ đọc; bản chép đã migrate, đã xoá). Gọi qua HTTP như web, so mọi bảng nghiệp vụ trước và sau, bỏ nhật ký, phiên, `ghi_dao`, `updated_at`. PA chọn theo nhóm: FT và lớp thường, loại PA, quy chế hay GV đặt, quá hạn, tới mốc, một hay nhiều PA một Case, dữ liệu cũ thiếu cột.
- Ngày thật 26/12/26 và ngày giả 25/01/27 (để có thêm PA tới kỳ, tới mốc). 120 kịch bản, **5355 lượt so: 5259 khớp, 96 khác, 0 lỗi máy.**
- 96 lượt khác thuộc ba loại, đều do luật có từ trước 39b-2:
  - 55: Huỷ quyết định Đổi PA ghi thêm mốc Hành trình "Head huỷ quyết định PA" và giữ mốc giờ trong thẻ.
  - 13: Hoàn tác lần ghi kèm Đề xuất PA khác giữ PA đề xuất ở trạng thái đã huỷ.
  - 28: Khôi phục kết quả cuối từ Thùng rác không đóng lại Case (xem [XM] 9).
- Tính là khớp, không đếm vào 96: thẻ tự đóng nằm lại làm lịch sử; tin duyệt của thẻ đã đóng còn trong bảng nhưng chuông không hiện; dấu "Head đã huỷ" trên thẻ; dòng Thùng rác.
- 673 lượt không chạy được vì luật chặn ngay ở bước ghi hoặc bước sửa (Thay PA ở PA quy chế, Case ngoài phạm vi…), không tính vào số trên.

**Phép kiểm sau ghép:** dựng máy chủ và `tsc web` đạt; các phép PR nêu cùng 49b, 51, 39b3, 52, 39g, 50a đạt; `tocDo.run` 98 trên 98. `kiem-chong-cat`, `kiem-o-soan`, `kiem-t8-cong-viec`, `kiem-tran-chu` KHÔNG KIỂM ĐƯỢC ở worktree này (thiếu gói `playwright`). Chưa chạy `npm run check` đầy đủ.

**Chưa bấm tay:** hộp "Có người vừa lưu" ở form lần cuối (điểm 5) mới kiểm bằng phép đọc mã và `tsc`.

### [XM] thêm
9. Head xoá kết quả cuối có Kết thúc Case rồi Khôi phục: kết quả về đủ nhưng Case vẫn mở, PA khác của Case chạy lại. Luật khôi phục cũ cố ý không ghi đè dòng Case. Giữ, hay đóng lại Case khi chưa ai đổi gì?
10. (Đọc mã, chưa thử) GVCN bấm "Kết thúc sớm…" sau khi GV đã xin thì lý do nối vào thẻ của GV; GV Hoàn tác lần ghi thì cả thẻ đóng, mất phần GVCN xin.

### Để bấm thử cuối, thêm
- GV mở form lần cuối, Head sửa mô tả Case, GV lưu Tiếp tục theo dõi: hộp hiện bản của Head; thử Lưu đè, rồi thử Lấy bản mới.
- Head duyệt thẻ Kết thúc PA; GV phụ trách bấm Mở lại PA.

## 39b-5: sửa lỗi và khớp khung (nhánh `phong/dot-39b-5-khop-khung`)

Không migrate, không đổi quyền. Bảng khớp / khác: `khop-khac.md`, mục "Sửa cho khớp khung (39b-5)". Phép kiểm: 39b-12a đến 39b-12h.

- **Lưu nháp** giữ mọi ô: Quyết định, Lý do, Hướng cải thiện, Mô tả, PA mới và nội dung. Phần quyết định nằm trong JSON của cột nháp sẵn có. Mở lại không tự chọn Kết thúc Case. Hoàn tác lần Thay PA trả đủ vào nháp.
- **Kết thúc sớm…**: lý do giữ trên máy, đóng rồi mở lại vẫn còn; gửi xong thì xoá.
- **Hộp "Có người vừa lưu"**: tự cuộn tới và nhận tiêu điểm; chân panel nói "Có người vừa sửa Case". Đã bấm tay Lưu đè: chữ của người bấm được lưu.
- **Head** mở thẻ trong Case thấy ngay lý do xin kết thúc PA.
- **Thêm PA**: ô Nội dung có B / I / U. "1 / 4 buổi" không gãy dòng, cả bản Anh (rút từ 53b, Việc 8 và 9).

### [XM] thêm
11. Nút Hoàn thành Case đang bấm được khi chưa tới lúc (mở form, nói rõ còn chờ gì). Khung chỉ có dòng chữ. Đang giữ nút; bỏ hẳn hay giữ?
12. Sau khi Hoàn tác, thẻ PA gập lại; bấm Ghi kết quả thì form mở với đủ chữ cũ. Có cần tự mở form không?

### Để bấm thử cuối, thêm
- GV: Điều chỉnh › Thay PA, gõ dở, Lưu nháp, tải lại trang: đủ mọi ô. Lưu, Hoàn tác, mở lại: đủ mọi ô.
- GV: kết quả cuối, chọn Tiếp tục theo dõi, Lưu nháp, mở lại: không nhảy về Kết thúc Case.
- GV: in đậm một chữ trong Nhận xét và Nội dung PA mới, lưu: thẻ PA, Lịch sử, thẻ Chờ duyệt của Head không lộ ký hiệu.
- GV: PA có từ bốn kỳ đã ghi: "Xem thêm", Sửa, Xoá từng kỳ.
- GV hoặc GVCN: Kết thúc sớm…, gõ lý do, đóng, mở lại.
