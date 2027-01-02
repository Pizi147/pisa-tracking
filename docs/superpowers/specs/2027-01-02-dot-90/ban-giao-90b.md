# Bàn giao Đợt 90b · Mô tả nói đủ (N623)

Nhánh `claude/dot-90b-b1659e`. Xong mục 4 đến 8 của `ke-hoach.md`. Chưa gộp 90a, chưa gộp `origin/main`, chưa chạy `npm run check` đủ, chưa mở PR (mục 9, chờ PTA Plan nhắn).

## Đã làm
- **Mục 4** · Trao đổi với PH · Chuyển lớp nhiều HV: dòng gập "Mô tả việc chính" kể đủ HV của lần chuyển, rồi ô Mô tả chỉ đếm HV. Danh sách đọc từ quyết định chuyển lớp đang hiệu lực (`moTaChinhChuyenLop`, `moTaChinh.ts`), chữ ở `chuyenLopNhieu.ts`. Người không mở được việc chính không nhận danh sách.
- **Mục 5** · Mô tả việc chính Chuyển lớp có dòng `- n HV: tên, tên` khi cả nhóm cùng lớp mới; một HV giữ như cũ. Chuông, Tuyến, danh sách không đọc chữ này.
- **Mục 6** · `lopDichCua` dùng `PHIEU_BAN_GIAO_MO_SQL`, cùng điều kiện với panel. Gốc lỗi: câu cũ chỉ bỏ quyết định đã huỷ và phiếu đã xác nhận, không bỏ HV tạm dừng. Sửa cho cả Bàn giao lớp và Bàn giao môn.
- **Mục 7** · năm việc có câu tự điền (`moTaMay` ở dòng việc, `ganMoTaMay` đổi chủ ngữ khi giao tay). Chữ người gõ thắng; xoá chữ thì câu tự điền về lại.
- **Mục 8** · không đụng.
- Bản Anh: `shared/i18n/en/dot90b.ts`.

Sửa ngoài cột 90b: bốn tệp PTA Plan đã đồng ý (`routes/index.ts`, `KhoiEmBaoPh.tsx`, `theoDoiViec.tsx`, `WorkList.tsx`); tệp đi kèm `KhoiGiaoViec.tsx` (chỉ thêm `export`), `en.ts`, `scripts/man-gv.json` (máy sinh); phép kiểm `prKv`, `prN204c`, `tocDo.run`, `tocDoDuong`.

## Phép kiểm
- `prDot90b` sáu ca. 90b-1 và 90b-2 đã thấy đỏ trước khi sửa; 90b-3 đến 90b-6 viết cùng lúc với phần mới, chưa chạy trên bản cũ. 90b-4 là phép kiểm quyền.
- Xanh: `prDot90b prN204c prDot89 prDot73 prDot36c prDot46 prLpb0 prVaiMoi prDot10 panelUx3 prKv prDot3 prDot7 prDot8 prDot15 ghiDe prEn prDich prDichLan`, `tocDo.run`, `tsc` máy chủ và web.
- Bấm thật trên web thử, cả năm panel mục 7: mở ô Mô tả rồi đóng bằng Esc, Ctrl + Enter, bấm ra ngoài thì không lưu gì, không có lời gọi ghi nào. Gõ chữ khác thì chữ đó thắng, tải lại vẫn còn; xoá hết thì câu tự điền về lại.
- Máy kiểm giao diện: hai điểm "phải sửa" ở `PanelBaoPhNhieu.tsx` (viền focus, ký hiệu ⚠) có từ trước, không thuộc chỗ sửa.

## Số câu SQL
| Đường | Trước | Sau |
|---|---|---|
| `GET /y-thuc/bao-ph-lo`, TVV, 1 HV | 16 câu, 66 dòng | 17 câu, 67 dòng |
| `GET /y-thuc/bao-ph-lo`, TVV, 6 HV | 12 câu, 94 dòng | 13 câu, 98 dòng |
| `/my-work` trên bản sao dữ liệu, Của tôi: QT · Head · Admin · TVV · GVCN · CX | 58 · 64 · 13 · 15 · 51 · 15 câu | như cũ, số dòng cũng như cũ |
| `/my-work?nguoi=tat-ca`: QT · Head · Admin · CX | 88 · 80 · 16 · 80 câu | như cũ, số dòng cũng như cũ |
| Huỷ 8 quyết định chuyển lớp một lần | 177 câu | 178 câu |

- Đo từng vai trên bản sao dữ liệu: TVV, Head, GĐCN, CX, QT thêm đúng một câu. **Admin và GV bộ môn thêm hai câu**: câu thứ hai là danh sách vai dùng chung (`giuVai`) để biết họ có theo dõi việc chính không. Tránh câu này thì phải chép lại luật quyền, nên để nguyên. Việc chính có tệp đính thì thêm một câu.
- Trần huỷ hàng loạt nâng 177 → 178: Mô tả nay có tên HV nên huỷ HV thì phải ghi lại chữ.
- `TD4-a` (ảnh chụp Công việc) ghi lại 5 băm. Đã kiểm: bỏ `moTaMay` thì cả 11 băm trùng ảnh cũ. **Gộp 90a xong có thể phải ghi lại lần nữa** vì 90a đổi hạn Chọn bước SOS.

## Ảnh (1440, không commit)
`C:/Users/Admin/AppData/Local/Temp/claude/s/936621528992/scratchpad/web90b/`: `ph-142-dong`, `ph-142` (hai lớp cũ), `ph-143-dong` (một lớp), `khai-bac`, `ky-vong`, `thieu-mt`, `mt-thi`, `bc-dot`, `en-142`. Ảnh chụp trên bản sao dữ liệu nên có tên HV.

## [XM]
1. Xét kỳ vọng: số HV là tổng như ở tiêu đề (đúng ví dụ chủ SP duyệt: 8 HV), kể cả HV đã tự Đạt. HV chưa lên FT thì câu viết "HV lớp **X** sắp lên FT", chữ này chủ SP chưa xem; bản sao dữ liệu chưa có việc nào như vậy.
2. Nhóm chuyển lớp từ trước 10/12 không có việc chính nên không có dòng gập, chỉ có ô Mô tả.
3. Mở một trong năm việc từ nút "Quay lại việc chính" của việc con thì chưa có câu tự điền, vì đường đó không mang dòng Công việc. Như trước đợt này.
4. Người gõ thêm vào đúng dòng máy ghi của Mô tả việc chính (ví dụ sau "- Hướng: …") thì dòng gập không kể dòng đó; mở việc chính vẫn thấy đủ.

## Để bấm thử cuối
- TVV mở Trao đổi với PH nhiều HV: mở dòng gập, hoàn thành vài HV, bỏ một HV, số đếm theo đúng.
- Head thêm hoặc huỷ một HV trong lần chuyển, TVV mở lại panel thấy danh sách mới.
- Người chỉ theo dõi một việc Trao đổi với PH, khác chi nhánh: không thấy dòng gập.
- Giao tay Xác nhận cấp bậc cho người khác: Mô tả ghi tên người đó.
