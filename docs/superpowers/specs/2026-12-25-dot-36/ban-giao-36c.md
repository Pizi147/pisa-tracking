# Bàn giao · Đợt 36, phần 36c: Head gán TVV, bỏ chữ thừa (N487 ⑥)

Nhánh `claude/dot-36c-head-gan-tvv`. Không migrate, không đổi bố cục, không đường API mới, không đổi quyền ghi ở máy chủ.

## Đã làm
- **Việc 6, HV chưa có TVV:** việc báo PH Head đang giữ nay tên "Gán TVV". Mở việc có ô chọn TVV ngay tại chỗ, không còn ô Kết quả và nút Hoàn thành. Chọn là lưu, dưới ô hiện "✓ Đã lưu · Hoàn tác". Lưu hỏng thì ô giữ người vừa chọn, nói lý do, có Thử lại.
- Gán một lần thì mọi việc báo PH của HV sang TVV đó, hạn giữ nguyên, TVV nhận một tin. Hoàn tác thì các việc về lại Head.
- **Cùng cách ở ba chỗ khác:** nhóm Chuyển lớp (dòng HV ghi "Chưa có TVV", bấm vào ra ô gán, "Về nhóm" quay lại), nút ở Cần chú ý của hồ sơ HV, bảng Phối hợp.
- **Ai bị đổi:** chỉ Head và Quản trị. Lead TVV đang giữ việc, người được giao tay, và TVV cùng chi nhánh làm thay vẫn ghi Kết quả như trước. GVCN chỉ xem như trước.
- **Việc 7:** bỏ "Đang ở … · tên người" ở dòng tóm tuyến, giữ "Xong ngày". Bỏ chữ "Khớp:" ở đầu trang Công việc. Đang lọc mà vừa làm xong hết thì ghi "Không còn việc đang mở", có nút Xoá lọc. Tab Đã xong không còn câu "Không có việc nào khớp bộ lọc" ngay dưới việc vừa xong.
- **Phép kiểm:** `prDot36c.tests.ts` (D36C-1 đến 14). Chạy lẻ: `npm run build:server`, rồi `PISA_CHI_TEP=prDot36c node dist-server/server/src/tests/run.js`.
- `tocDo.run.ts`: chụp lại 4 băm của TD4-a. Đã kiểm: bỏ riêng nhãn "Gán TVV" thì cả 11 băm trùng bản cũ.

## [XM]
1. Chi nhánh chưa có TVV nào để gán: Head vẫn thấy ô Kết quả và ghi được như trước, để việc không kẹt. Tên dòng vẫn là "Gán TVV". Kế hoạch chưa nói.
2. TVV cùng chi nhánh làm thay vẫn ghi Kết quả, cả trong nhóm Chuyển lớp. Kế hoạch ghi `coThe: ghi(r) && !ganTvv` cho mọi người xem; làm đúng câu đó thì mất quyền làm thay chủ SP cho ngày 22/10.
3. Menu "Bỏ việc…" của Head khi HV chưa có TVV giữ như cũ.

## Biết, để nguyên
- TVV cũ đã nghỉ: Hoàn tác đưa HV về trống, không về người đã nghỉ, vì máy chủ không cho gán người đã nghỉ. Tiêu đề khi đó đổi từ "TVV của HV đã nghỉ" sang "HV chưa có TVV".
- **Bảng Phối hợp ở Hồ sơ HV, Hồ sơ Lớp và khối Vi phạm kiểu cũ không còn màn nào gọi** (`BangPhoiHopHoSo`, `KhoiLuot`, `DongViecHoSo`, `DongTuyenHs`). `BangPhoiHop` chỉ còn ở panel việc Phối hợp cả lớp, dữ liệu demo không có dòng nào dẫn tới. Vẫn sửa đúng kế hoạch; ảnh bảng này chụp ở trang dựng riêng, không phải màn thật. Đề xuất dọn mã chết ở PR khác.
- Ở "Tất cả", vừa gán xong dòng hiện ✓ "Gán TVV"; đóng panel thì dòng thành "Trao đổi với PH" của TVV mới, còn mở.
- Tuyến vẫn ghi "Head trao đổi với PH" khi HV chưa có TVV (chữ của máy chủ).
- Nhóm Chuyển lớp: tên nhóm vẫn "TVV trao đổi với PH · n HV", chân "Còn n HV chưa báo"; HV có TVV đã nghỉ cũng ghi "Chưa có TVV". Lưu Kết quả một HV vẫn đánh ✓ cả dòng (có từ trước). Nhóm lẫn HV Head giao tay với HV chưa có TVV thì dòng nhóm về tên cũ (hiếm).
- Head vừa gán xong rồi giao tay cho chính mình ngay trong panel đó: ô Kết quả chỉ hiện khi mở lại panel.
- GVCN không có ô gán ở panel này, vẫn gán được ở hồ sơ HV.
- Lọc theo lớp mà lớp hết việc: ô lọc lớp hiện "—" thay tên lớp (có từ trước).
- Panel việc SOS ở 1280: ô gán nằm dưới phần Case, phải cuộn mới thấy.
- Sau Hoàn tác, con trỏ bàn phím về đầu trang, như các ô tự lưu khác.

## Câu trợ giúp nay thiếu (chưa sửa, PTA viết)
- `shared/huongDan/tvv.ts:373`: chỉ nói gán TVV ở hồ sơ HV, nay còn gán được ngay ở việc báo PH.

## Để bấm thử cuối
1. Head, HV chưa có TVV có vài việc báo PH: mở một việc "Gán TVV", chọn TVV. Các việc kia rời danh sách của Head; đăng nhập TVV thấy đủ, hạn y nguyên, chuông một tin.
2. Bấm Hoàn tác ngay tại ô: các việc về lại Head, đúng hạn cũ.
3. Đang gõ dở Bình luận thì chọn TVV: chữ còn nguyên.
4. Mất mạng lúc chọn: ô giữ người vừa chọn, Thử lại lưu được.
5. Nhóm Chuyển lớp có HV có TVV và HV chưa có: tick và ghi Kết quả chung chỉ cho HV có TVV; bấm HV kia, gán, Về nhóm, số HV đúng.
6. TVV khác cùng chi nhánh làm thay: mở việc báo PH của HV chưa có TVV, ghi Kết quả và Hoàn thành được, ở panel một việc và trong nhóm.
7. GVCN mở nhóm Chuyển lớp từ Tuyến: chỉ xem, bấm HV thì mở mô tả tại chỗ.
8. Chi nhánh có Lead TVV: việc của HV chưa có TVV nằm ở Lead TVV, tên cũ, ghi được, có thêm ô gán.
9. Hồ sơ HV › Cần chú ý › "Gán TVV": gán xong dòng biến khỏi Cần chú ý, đầu hồ sơ hiện TVV.
10. Công việc: tìm một lớp không còn chữ "Khớp:"; lọc một lớp, làm xong việc cuối: "Không còn việc đang mở", bấm nút xoá lọc ra đủ việc.
