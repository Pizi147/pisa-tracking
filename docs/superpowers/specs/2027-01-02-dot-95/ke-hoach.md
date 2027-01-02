# Đợt 95 · Khung việc SOS: Mô tả đủ dòng, kỹ năng bị xoá Case vẫn hiện, trạng thái nói rõ kỳ nào còn nợ (N636)

02/01/2027. Một phiên code, một PR, sau khi Đợt 91 vào main. Không migrate, không đổi quyền. Model: Opus bản mới nhất · high (phương án B: Sonnet bản mới nhất · high). Luật: N37, N91, N131, N269, N434, N469, N524, N628, K5, K6, K8, K9.

## Chủ SP hỏi, PTA đã kiểm trên bản chép 01/01
Ca trong ảnh: một HV UB FT 31, MT1 SOS 3, đủ năm kỹ năng không đạt.

| Hỏi | Nguyên nhân |
|---|---|
| Mô tả chỉ có dòng TVV | Ngày 22/12 GVCN ghi kết quả meeting rồi bấm Hoàn thành việc chính. Hệ thống khép bước "GVCN meeting với HV" theo việc chính (`removed`, `system_theo_cha`), `moTaSosTuDong` lại bỏ mọi bước `removed` nên mất dòng GVCN. Lỗi: bước đó tính là xong ở Tuyến (N269 ①). 62 lượt SOS bị như vậy. Dòng CVXL, GĐCN/CX không có là đúng: MT1 không có meeting với GĐCN |
| Không có Case Reading | Case đã có từ 18/12. Ngày 19/12 GV Reading xin xoá, 22/12 được duyệt, Case nằm ở Thùng rác. Khung việc không nói gì nên nhìn như quên sinh Case. 52 HV đang ở cảnh này với MT mới nhất (67 Case) |
| Hạn 12/01 và 29/12 | Cả bốn PA cùng hạn kỳ đầu 29/12. L, S đã ghi kết quả 28/12 nên sang kỳ sau 12/01; W1, W2 chưa ghi nên còn nợ 29/12. Đúng luật, nhưng cả bốn cùng ghi "Đang chạy" nên không hiểu được |

## Làm
1. **Mô tả (máy chủ):** `moTaSosTuDong` (`server/src/yThuc/phoiHop.ts`) lấy cả bước `system_theo_cha`. Bước người dùng bỏ thật và bước hệ thống rút vì đổi mức SOS vẫn không ghi. Mô tả đã sửa tay (`mo_ta`) giữ nguyên.
2. **Kỹ năng không đạt mà Case đã xoá:** khối Case & phương án (`KhoiCasePa.tsx`) vẫn có dòng của kỹ năng đó, đúng thứ tự kỹ năng, chữ mờ: kỹ năng + điểm thiếu · "Đã xoá Case 22/12/26" · người xin xoá. Người khôi phục được (cùng luật Thùng rác) thấy nút "Khôi phục" ở cuối dòng. Hàng thẻ kỹ năng ở khung Case (`NganCase.tsx` `chuBo`) ghi "Đã xoá" thay "Không có Case". Kỹ năng GVCN bỏ ở tuyến vẫn ghi "Đã bỏ" như nay. Số ở đầu khối đếm Case đang có. Kỹ năng đạt thì không thêm dòng.
   Dữ liệu lấy cùng câu `CASE_LUOT_JSON`, không thêm câu riêng; người không xem được Case thì không trả.
3. **Trạng thái:** PA đã tới ngày mở ghi mà chưa ghi kết quả kỳ đó thì ghi "Chờ kết quả" (vòng nét đứt), chưa tới thì "Đang chạy". Dùng `toiKyGhi` sẵn có, cùng một chữ ở khối này, thẻ kỹ năng ở khung Case và dòng Case trong Tuyến. Hạn quá thì đỏ như nay.
4. **Cột của khối Case & phương án** theo N628: tên người giữ rút hai chữ (đủ tên khi rê), cột chia theo chữ thật, "Nguyên nhân" và "Phương án" không vỡ dòng khi còn chỗ. Đo ở khung rộng 640, 700, 750, 840 px.
5. **Lý do khi xin xoá Case (chủ SP chốt 02/01: "Bắt buộc ghi lý do", sửa N37):** người phải xin xoá Case của kỹ năng chưa đạt ghi lý do mới gửi được, máy chủ cũng chặn; lưu ở `yeu_cau_duyet.ly_do` sẵn có. Hiện ở thẻ Chờ duyệt, Lịch sử Case và dòng "Đã xoá Case". Head xoá thẳng, xin xoá PA, xoá Kết quả PA giữ như cũ. 41 / 41 thẻ cũ không có lý do: không hiện dòng trống.

## Kiểm
- Phép kiểm đỏ trước cho 1, 2, 3: Hoàn thành việc chính rồi mở lại; bước bỏ tay; Case xoá rồi khôi phục; Case xoá mà GV mở Case mới cùng kỹ năng (chỉ hiện Case mới); HV đạt; người không xem được Case; PA đúng ngày mở, trước ngày mở, quá hạn, vừa ghi xong.
- Bản chép: 62 lượt có lại dòng GVCN, các lượt khác Mô tả giữ từng chữ.
- Ảnh trước và sau 1502, nền sáng và tối, đúng ca của chủ SP.
- Tốc độ + compute: không thêm request, không thêm câu; đo lại đường mở việc chính và Trao đổi với PH ở `tocDoDuong.ts`.
- K19: bảng mã câu (Công việc, Tuyến). `npm run check` một lượt theo PTA xếp.
