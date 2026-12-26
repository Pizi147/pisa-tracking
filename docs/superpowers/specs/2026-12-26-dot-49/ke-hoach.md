# Đợt 49 · Thông báo vi phạm và việc mới, GVCN trả lại vi phạm

Luật: `plan.md` N503, N504 (chủ SP 26/12). Không migrate, không đổi bố cục, không cần khung v75. Opus 5.6 · high (phương án B: Sonnet 5.6 · xhigh).
Chương trình tuỳ chỉnh (N505) có đề bài riêng sau khi chủ SP duyệt mockup.

| Phiếu | Việc | Nhánh | Chờ |
|---|---|---|---|
| 49a | Mục 1 đến 4 dưới đây | `claude/dot-49a-thong-bao` | không; đụng `mywork.ts`, chuông với 47a và PR 3563: ai vào main sau thì gộp main, chạy lại check |

## 1 · GVCN nhận tin khi có vi phạm mới (N503, sửa N246 luật 5)

**Gốc:** `baoKhiGhiViPham` (`server/src/yThuc/xuLy.ts`, dòng `if (!o.chiNhac) return`) thoát sớm; `tinViPhamTvv` (`yThuc/nhacNho.ts:94`) chỉ gửi TVV.

- Người nhận: GVCN lớp HV đang học. Lớp chưa có GVCN thì Head chi nhánh, đúng người đang giữ việc Vi phạm ở `mywork.ts` (cả nhánh "đủ 3 vi phạm / 2 tuần", nay Head không nhận gì).
- Không gửi: người ghi chính là người nhận; HV Tạm dừng; vi phạm ghi vào lộ trình cũ (N363 ⓒ); vi phạm tự vào lần đang xử lý (đã có tin "đã vào {lần}", giữ).
- Vi phạm vào hàng chờ vì lần trước đang chờ Head duyệt (N386): vẫn gửi.
- Loại tin `nhom: 'viec'`, `kind: 'discipline'` (để hiện ở góc màn, đẩy ra máy như việc mới; `discipline_de_biet` bị `xepTin` xếp nhầm).
- Gộp: một lần lưu, mỗi người nhận một tin cho mỗi lớp. Một HV: "Vi phạm mới · {HV} · {nhóm} · {người ghi} ghi", mở panel Vi phạm của HV. Nhiều HV: "Vi phạm mới · n HV · {lớp}", mở tab Ý thức của lớp. HV vừa đủ 3 vi phạm giữ tin "Cần xử lý" như nay, không kèm tin thứ hai.
- Gỡ tin CHƯA ĐỌC khi mọi vi phạm của nó đã xoá, đã ghi nhận, đã xử lý; Hoàn tác thì tin về lại. Làm chung với `goTinViPhamTvv`, đừng viết đường thứ hai.
- TVV giữ y như nay.

## 2 · Các tin khác đang thiếu

| # | Sự kiện → người nhận | Chỗ | Cách |
|---|---|---|---|
| a | MT có SOS sinh việc Mô tả Case, Chọn PA → GV bộ môn giữ việc | `cases/sosAuto.ts:391`; chú thích `cases/sos.ts:968` ghi đã báo nhưng không có | Một tin mỗi người cho mỗi lớp + MT. Kiểm trước: việc này nay sinh lúc nào (N434) |
| b | Lần xử lý bị thu hồi, huỷ khi TVV đang giữ việc Trao đổi với PH, hoặc PH đã được báo → TVV | `baoPhTvv.ts:279, 383, 397` | Bật lại tin đang bị nuốt (`nhom: 'bo'`), loại để biết |
| c | Máy huỷ quyết định chuyển lớp → người ra lệnh | `classes/lenhChuyen.ts:1015` | Loại để biết. `huy_lenh` nằm ở `KIND_DA_BO_CHUONG` (`migrate/prChuongTinBo.ts:10`): dùng `kind` mới, không sửa migrate cũ |
| d | Máy rút vi phạm vì GV không phản hồi → GV đã ghi | `yThuc/traLai.ts:412` | Loại để biết |
| e | Người khác xoá vi phạm → GV đã ghi | `yThuc/violations.ts` | Loại để biết; tự xoá thì không |
| f | Thêm PA cho người dạy khác chủ Case → người dạy | `cases/cases.ts:1296` | Kiểm web còn cho chọn người khác không; không còn thì bỏ dòng này, ghi vào PR |
| g | GV chọn xong PA mọi kỹ năng → TVV | N479, `luat-moi.md` | Kiểm luật và mã; đã nằm trong phiếu Đợt 39 đến 44 thì để ở đó, ghi vào PR |

**Không làm:** tin chỉ để nhắc (N500); việc hiện theo lịch; Speaking chấm chéo quá hạn; chuông tự hỏi máy chủ theo giờ (tốn compute, N502). Thẻ chờ duyệt của Head: chờ chủ SP, mục 5.

## 3 · GVCN trả lại vi phạm (N504, sửa N61)

- `coTheTraLai` (`yThuc/traLai.ts:54`) đang quyết ba thứ: trả lại, rút, và phía TVV thấy gì. Thêm hàm riêng cho GVCN, đừng nới hàm chung.
- GVCN đang quản HV (`canManageDiscipline`) trả lại được MỘT vi phạm khi người nhận (`nguoiNhanTraLai`) là người khác. Tự ghi, hoặc người ghi đã nghỉ nên yêu cầu quay về chính mình: không có nút, máy chủ 403 nói rõ lý do.
- Cả lần xử lý (`measureId`): vẫn chỉ TVV, CX, Head.
- GVCN rút được yêu cầu do chính mình gửi, Hoàn tác 60 giây như nay; không rút yêu cầu của TVV.
- `coTheLam` cho GVCN trả lời thay GV: người đã trả thì không tự trả lời (đã có `nguoi_tra !== p.userId`), giữ.
- Trong lúc chờ GV: vi phạm vẫn đếm "3 / 2", việc Vi phạm của GVCN vẫn còn (N61 không đổi). Hạn việc Vi phạm của GVCN: nếu MỌI vi phạm chờ của HV đều đang bị trả lại thì không tính quá hạn tới khi GV gửi lại, giống cách Trao đổi với PH tạm dừng. Làm được mà không migrate thì làm; không thì để hạn như cũ và ghi vào PR.
- GV gửi lại, giữ nguyên, xoá: người đã trả (GVCN) nhận tin như TVV nay; chữ "TVV đã trả" ở mọi câu phải đúng người.
- Web: nút "Trả lại" đã có sẵn ở panel Vi phạm (`XacNhanXuLyPanel.tsx:562`) và danh sách vi phạm ở việc con, hiện theo cờ `coTheTraLai`. Không thêm nút mới. Dòng vi phạm ở tab Ý thức hồ sơ HV nếu đã có chỗ đặt nút Trả lại của TVV thì GVCN cũng thấy.
- Hướng dẫn trong web cho GVCN và bản Anh: thêm một câu.

## 4 · Phép kiểm (đỏ trước)

- Mỗi dòng ở mục 1, 2: đúng người nhận, đúng một tin, người bấm không nhận, bấm mở đúng chỗ, Hoàn tác gỡ tin. Ghi 20 HV một lượt: mỗi người nhận một tin, số câu SQL không tăng theo số HV.
- Đổi các phép kiểm giữ luật cũ: `prYt4` (dòng 769 đến 787), `prLuiA1` LUIa1-4, `prS3Chu` 247.
- Trả lại: GVCN trả vi phạm của GV khác được; của mình 403; cả lần xử lý 403; GV bộ môn, Admin, BPXL, GVCN lớp khác, GVCN lớp cũ (N401 ①) 403 và không ghi gì; TVV, CX, Head không đổi; GV sửa rồi gửi lại thì GVCN có tin.
- Bảng câu K19 trong mô tả PR. Tốc độ: ghi vi phạm một HV, 20 HV, mở panel Vi phạm, trước và sau.
- `npm run check` đầy đủ một lần sau khi gộp main.

## 5 · Chờ chủ SP

Head có nhận chuông cho mọi yêu cầu chờ duyệt không (đề xuất PA, chuyển lớp, sửa thông tin HV, xin xoá…)? 11/12 chủ SP chọn bỏ vì quá nhiều tin (N206 Q5, N209); sau đó mở lại cho vi phạm (N279 ②) và Giữ PA (N362 mục 10). PTA khuyên: có, mỗi yêu cầu một tin.
