# Bàn giao 63c · Điểm, Case, Tuyến

Nhánh `claude/dot-63c`. Không migrate, không thêm bảng, cột. Phép kiểm: `server/src/tests/prDot63c.tests.ts` (16 ca).

## Trước, sau

| Ý | Trước | Sau | Tệp chính |
|---|---|---|---|
| 1 | Xoá trắng điểm của HV đã ra SOS: SOS về tạm, việc rút, web im lặng | "Đã bỏ điểm W2 · HV — SOS về tạm · Hoàn tác"; chưa ra SOS thì "Đã bỏ điểm W2 · HV · Hoàn tác". Hoàn tác trả điểm, SOS, việc, tin, Case, PA. Lịch Test, phiếu HV, khung Chấm bài đi chung một đường lưu | `attempts.ts` (`hoanTacXoa`), `ScoreEntry.tsx` |
| 2 | Hoàn tác điểm rút Case tạm Head đã viết, chỉ báo "Đã hoàn tác" | Head viết mô tả, đổi tên, thêm vấn đề: Case ở lại, thành Case thường, câu báo nêu tên. Case trống vẫn rút; sửa điểm lên đạt giữ N406 ④ | `hoanTacDiem.ts`, `sos.ts` (`giuCaseHetSos`) |
| 3 | Bấm kỹ năng ở Tuyến: danh sách vẫn sáng dòng cũ | Sáng đúng dòng kỹ năng đó, "‹" về việc trước; không có dòng thì mở tại chỗ như cũ. Cả khung nhiều HV | `PanelViec.tsx` |
| 4 | Form đang mở thì mất dòng Khôi phục kết quả PA | Dòng luôn hiện; khôi phục không mất chữ đang gõ | `CasePanel.tsx` |
| 5 | Dời một kỹ năng không có Hoàn tác | Có, qua `/ke-hoach-test/hoan-tac`; trả tuần, trạng thái, việc, tin "n HV vắng" | `routes/index.ts`, `hoanTacLich.ts`, `HopThaoTacMt.tsx` |
| 6 | Đã huỷ, đã vắng mà chọn đúng tuần đó: báo chọn tuần khác | Dời được (Fast Track). Còn đang xếp, lớp thường: vẫn báo | `HopThaoTacMt.tsx` |
| 7 | "cô chấm", "Điểm giáo viên tự chấm", "Người chấm", Task 1 gợi ý Task 2, "[MT3] … [SOS 2]" | "Đánh giá band điểm", "GV chấm", gợi ý riêng Task 1, "Case Writing Task 2 · MT3" (Case có tên người đặt giữ tên đó) | `CasePanel.tsx`, `HopNhapDiemHop.tsx`, `NhanXet.tsx`, `loaiYeuCau.ts` |
| 8 | "GVCN meeting với HV" hai dòng; SOS về tạm vẫn chip đặc | Tên người dài hơn 20 chữ rút gọn, rê chuột thấy đủ; chip nét đứt "SOS 3 tạm" | `KhoiTuyen.tsx`, `PanelViec.tsx` |
| 9 | Gõ 2.5 bị cắt, lưu 2 | Ô giữ 2.5, báo "Nhập số nguyên" | `paDongBo.ts`, `CapNhatTuan.tsx` |

## Câu hỏi logic (K19)

| Câu | Trả lời | Phép kiểm |
|---|---|---|
| Hoàn tác xoá điểm trả đủ mọi bảng? | Có, năm ô kỹ năng, so mọi bảng (trừ nhật ký) | D63c-1a |
| Người khác nhập lại ô vừa xoá rồi mới Hoàn tác? | 409, điểm mới giữ nguyên; người khác bấm: 403 | D63c-1c |
| Ghi vắng, Xoá kỹ năng gọi xoá điểm bên trong có sinh Hoàn tác thứ hai? | Không, chỉ đường lưu của web bật | D63c-1b |
| Case có người viết sau lần lưu? | Ở lại, nêu tên; lưu tiếp ô khác không rút | D63c-2 (6 ca), 2d |
| Dời một kỹ năng rồi Hoàn tác? | Mọi bảng như trước: đang xếp, vắng, đã huỷ, cùng tuần, dời lần hai | D63c-5a, 5b |
| Ai Hoàn tác được lần dời lịch? | Người xếp được lịch; thêm: chính người vừa dời, với lần của mình ở một HV | D63c-5c |

## Cần biết

- **Quyền, ý 5:** GVCN vốn dời được MT tuần đã qua, nhưng Hoàn tác đòi quyền xếp lịch nên bị 403. Nay người vừa dời tự hoàn tác được lần của mình. Không ai dời thêm được gì.
- **"Đánh giá sau Case"** (Case đã chốt, thẻ chờ Head) giữ nguyên: N547 ghi chủ SP tự đặt tên này, còn kế hoạch 63c nói một tên ở mọi nơi. Cần chủ SP chọn.
- **Nút nổi góc phải:** không sửa mã. Cuộn hết trang thì không che gì (đo ở Lịch Test và Kế hoạch Test, trang đã có đệm đáy 88 px). Giữa trang nó vẫn đè "Còn n bài", "Bỏ nhận" của dòng đang nằm dưới nút; muốn hết hẳn thì phải đổi chỗ nút hoặc chừa lề phải, tức là đổi bố cục.
- Hoàn tác dời lịch dựng lại tin "n HV vắng": người đã đọc tin đó có thể thấy lại là chưa đọc.
- Chip tạm ở đầu khung chỉ hiện khi việc SOS đã rút hết (`veTam`). SOS về tạm mà còn việc đã ghi dở thì chip vẫn đặc.
- Ô "Buổi" của từng dòng Tutor (nhiều Tutor) chỉ nhận chữ số: gõ 2.5 thành 25, form báo tổng không khớp. Chưa đổi.
- Lớp thường xoá trắng điểm: đường lưu khác, không thuộc ý này.

## Để bấm thử cuối

- Khung Chấm bài, phiếu HV: xoá trắng một điểm của HV đã ra SOS, bấm Hoàn tác (mới bấm ở Lịch Test).
- GVCN dời MT tuần đã qua rồi Hoàn tác.
