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

## Gộp main lượt 2 (39a-2, 39b-3, 49b)
- Thẻ Kết thúc PA gửi tin "Việc mới · Duyệt kết thúc PA · HV" cho Head theo N508. Hoàn tác lần sửa gỡ luôn tin đó (39b-7a).
- 39a-2 và phần này đều xong việc 39g để lại, nên bỏ danh sách tệp chờ trong `prDot39g`.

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
| `GET /my-work` | 49 · 641 | 49 · 641 |
| `GET /cases/:id` | 44 · 40 | 44 · 40 |
| `PUT /interventions/:id/nhap` | 8 · 10 | 8 · 10 |
| `POST /interventions/:id/result`, giữ PA | 54 · 52 | 54 · 52 |
| Đổi nội dung PA khi ghi kết quả | 57 · 54 | 56 · 53 |
| Hoàn tác lần ghi | 60 · 45 | 61 · 46 |
| **Sửa kết quả, chỉ đổi chữ** | 51 · 44 | **88 · 76** |
| Kết thúc PA ở kết quả (thẻ chờ Head, kèm tin cho Head) | không có | 65 · 79 |
| Hoàn tác lần sửa (`/hoan-tac-sua`) | không có | 55 · 49 |

Sửa kết quả tăng vì phải chụp các bảng trước và sau để Hoàn tác được mọi lần sửa (N479). Đường này ít gọi. Trần nâng ở `tocDoDuong.ts`: `suaKetQua` 97 → 130, `suaKetQuaChu` 76 → 107 câu; lượt mạng sửa chữ 17 → 21, đảo 27 → 30, đổi sang Thay 39 → 42, Mini Test 31 → 35.

## Check
`npm run check` đầy đủ trên `ce26f74bf` (đã gộp main 2c05aa5dc; sau đó chỉ sửa tài liệu): EXIT 0, `CHECK ĐẠT` (613 s), `TẤT CẢ 9999 KIỂM TRA ĐỀU ĐẠT`, 680 tệp trên 680, `TỐC ĐỘ: 98 KIỂM TRA ĐỀU ĐẠT`, mọi bước `kiem-*` và `tsc web` đạt.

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
