# Khớp / khác — PR C: N187 (trả lại cả lần sửa tại chỗ · quyết định bậc · Dịch Mô tả) + N190 (Mô tả vi phạm gọn)

Không có mockup mới: thêm ô / khối theo mẫu sẵn có (khối vi phạm của panel Xử lý, `KhoiSuaVp` = bốn ô của trả lại một vi phạm, nút Dịch `ChuDich`).
Ảnh (không commit, scratchpad `anh-n187/`): `1…6-sau-1440-*.jpg`, `7…10-sau-375-*.jpg`.

## Bảng thao tác TRƯỚC → SAU

| Việc | Trước | Sau | Ghi chú |
|---|---|---|---|
| GVCN sửa lần xử lý bị TVV trả lại cả lần | Link "Mở tab Ý thức của HV ›" → sang hồ sơ, sửa, quay lại bấm Gửi lại | Sửa ngay trong panel: tích vi phạm vào / ra (cả vi phạm chưa xử lý của em), "Sửa" mở bốn ô ngay dưới dòng, bỏ tệp, Ghi chú GVCN → **Gửi lại** một lần | Bỏ link (không cần đổi trang). Hồ sơ HV vẫn mở được từ tên HV. |
| Gửi lại khi lần có đổi (vi phạm / ghi chú / tệp) | — | `PUT /discipline-measures/:id/lan` kèm `traLaiId` = gửi lại TVV; Hoàn tác 60 giây (`lan/hoan-tac`) | Đường N159 sẵn có; lần vừa bị người khác sửa → 409 "mở lại". |
| Gửi lại khi chỉ sửa nội dung vi phạm / không đổi gì | Gửi lại | Nội dung vi phạm lưu bằng `PATCH /violations/:id` (đường sửa sẵn có), rồi `gui-lai`; Hoàn tác 60 giây như cũ | Hoàn tác gỡ phần gửi lại; nội dung vi phạm đã sửa giữ (sửa lại được, có lịch sử). |
| Trả lại MỘT vi phạm | Bốn ô Ngày · Môn · Vi phạm · Mô tả | Giữ nguyên (cùng component `KhoiSuaVp`) | |
| Giữ nguyên · Thu hồi · Xoá vi phạm | Có | Giữ nguyên | |
| Dòng Bậc trong Mô tả | "Report 1" | "Report 1 (Nâng bậc)" — Nâng bậc · Không nâng bậc · Vượt bậc · Ngoài thang · Thu hồi, so với bậc NGAY TRƯỚC lần đó | Đã thực hiện · Lần xử lý bị trả lại · Trao đổi với PH (khối việc + panel TVV cùng chữ). Xử lý vi phạm (chưa xử lý) giữ "(bậc kế)". |
| Dịch Mô tả việc vi phạm | Không có | Nút "Dịch" dưới Mô tả khi phần GV ghi (tên / mô tả vi phạm) khác ngôn ngữ giao diện | Nguồn `giao_viec_mo_ta`: máy chủ tự đọc đúng chữ web thấy, quyền = đọc việc. |
| Dòng vi phạm trong Mô tả (N190) | "**tên** · ngày · lần n trong khoá · môn · GV ghi: … — mô tả" | "**tên** · ngày — mô tả" | Danh sách vi phạm dưới Mô tả vẫn có môn + người ghi. |

## Khớp / khác / hỏi

- **KHỚP** luật xử lý tại chỗ (không đổi trang, Hoàn tác, chữ đang gõ giữ theo việc `useNhap`).
- **KHÁC (có lý do)**: ô Ghi chú GVCN chỉ hiện khi lần đã thực hiện (lần chờ Head duyệt chưa có ghi chú — máy chủ N159 cũng chỉ nhận `note` khi `done`).
- **[XM] hỏi PTA**: chủ SP nhắc "(Giữ nguyên)" trong ngoặc — chưa rõ ứng với lựa chọn nào (bậc giữ nguyên = "Không nâng bậc"?). Hiện dùng "Không nâng bậc" khi bậc lần đó ≤ bậc đang có.
- **[XM] hỏi PTA**: Dịch Mô tả mở cho mọi loại việc dùng khối Mô tả (`LOAI_GIAO`), không chỉ việc vi phạm — quyền vẫn là quyền đọc việc.
