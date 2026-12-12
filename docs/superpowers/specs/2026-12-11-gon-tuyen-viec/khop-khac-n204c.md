# N204 PR C — khung việc chính một lần chuyển lớp · Bàn giao môn trong tuyến · Quay lại việc chính

Chủ SP chốt 11/12: H1 (một khung mỗi lần chuyển, chỉ ở Đang theo dõi), H2 (giữ việc GVCN / BPXL nhận thông tin), H3 (Bàn giao môn là bước của tuyến chuyển lớp), ④ L16 (Quay lại việc chính ở mọi việc con).
Không đổi bố cục trang: thêm nút theo mẫu sẵn có (nút "‹ {việc chính}" đầu panel như việc con SOS) → không mockup mới.

## Bảng thao tác TRƯỚC → SAU

| Ai | Thao tác | TRƯỚC | SAU |
|---|---|---|---|
| Head / QL ra lệnh 15 HV | Ra lệnh "Từ tuần" | 15 việc chính "Chuyển lớp · {HV}" giao cho chính mình, lên danh sách đang làm + badge | MỘT khung "Chuyển lớp · {lớp nguồn} → {lớp đích} · 15 HV" (1 HV: "Chuyển lớp · {HV} · {nguồn} → {đích}"); KHÔNG ở danh sách đang làm / badge / "việc tôi đã làm"; ở **Đang theo dõi** |
| Head | Mở khung | Panel "Giao việc · Thực hiện: Bạn" (tuyến dựng ở trình duyệt từ việc con giao tay) | Tuyến máy chủ (`/tuyen/chuyen_lop_lo/{neo}`): Quyết định · Bàn giao (GVCN) · Bàn giao môn (từng GVBM × môn) · Trao đổi với PH (từng TVV) · Nhận thông tin (BPXL) · Vào lớp mới — người + trạng thái + "x/y HV xong" |
| Head | Bấm bước trong tuyến | — | Mở đúng việc tại chỗ (Bàn giao / Bàn giao môn / Trao đổi với PH / Nhận thông tin) như ở Công việc |
| Head | Sửa lớp đích / huỷ một HV | Việc chính HV đó đổi / Dừng hẳn | Khung đổi tên + HV theo; huỷ lệnh neo không làm mất khung |
| Head | Huỷ cả lô / chuyển ngay / bỏ "Cần bàn giao" | Từng việc Dừng hẳn | Khung Dừng hẳn (lý do như cũ); khôi phục một lệnh → khung mở lại (không khung mới) |
| Hệ thống | Mọi bước xong / một bước mở lại | Từng việc tự xong / mở lại | Khung tự xong / mở lại theo cả lô (Bàn giao môn GVBM còn mở → chưa xong) |
| Head / QT | Xoá HV có lệnh trong lô | Việc chính HV Dừng hẳn | Lô còn em khác: neo khung dời sang lệnh khác, khung giữ; lô một em: Dừng hẳn như cũ; khôi phục HV → neo về |
| GVCN · GVBM · TVV · BPXL | Mở việc con (Bàn giao · Bàn giao môn · Trao đổi với PH · Nhận thông tin) | Không đường về tuyến (Bàn giao môn: không có) | Nút "‹ {tên khung}" đầu panel → mở khung (cùng kiểu việc con SOS) |
| Người mở việc con giao tay | Mở việc con của việc Vận hành | Chỉ có "‹" khi đi từ việc chính trong cùng panel | Luôn có "‹ {việc chính}" (cả khi mở từ danh sách) |
| Người giữ khung | Bàn giao môn | Không quyền tuyến | Quyền như người giữ khung với các việc con khác (`GC_SQL` thêm `ban_giao_mon`) |

Không bỏ thao tác nào. Đổi GV giữ một khung / lần lưu × lớp (đã đúng H1); việc chính tuyến lẻ (`tuyenLe.ts`) đã là một khung / lần thao tác — nay cũng không vào danh sách đang làm (`KHUNG_SQL`).

## Quyết định kỹ thuật

- Lô = lớp nguồn × ngày ra lệnh (cách gộp sẵn có `tuyen.ts`, `LO_LENH_SQL`). Khung neo ở lệnh nhỏ nhất của lô (`tasks.tuyen_khoa`); tuyến `chuyen_lop_lo` khoá = lệnh neo.
- ponytail: tên khung do máy đặt; người đổi tên thì lần đổi lô kế tiếp ghi đè.
- Bàn giao môn: bước `{ loai: 'ban_giao_mon', id: lớp nguồn, mon }`; người ngoài lớp không bấm được (không có đường chỉ xem).
- Bỏ `chiTietChuyenLop` (dòng phụ "→ lớp đích · từ tuần" của việc chính trên danh sách): khung không còn ở danh sách → −1 câu `/my-work?nguoi=tat-ca`.
- Khung đã xong không vào "việc tôi đã làm".
- Mô tả khung: cả lô cùng lớp đích · tuần · hướng · lý do → mẫu một lệnh cũ ("**nguồn → đích**", Bắt đầu ở lớp mới, Hướng), không liệt kê em / số HV — danh sách em ở "Liên quan" tự theo lô. Lô lẫn nhiều lớp đích → mỗi em một dòng.
  Mô tả do người sửa được (ghi thẳng `tasks.note`, không dấu "đã sửa tay") nên máy KHÔNG ghi lại khi lô đổi; lô lẫn mà sửa / huỷ một em thì mô tả có thể cũ — [XM] nếu cần, thêm cột "mô tả máy" riêng.

## Dữ liệu thật (bản chép `mig.sqlite` 11/12, migration `prN204Khung`)

| | Trước | Sau |
|---|---|---|
| Việc chính Chuyển lớp mở | 15 (lô A 1 · lô B 14) | 2 khung (lô A 1 HV · lô B 14 HV) |
| Việc thừa | — | 13 xoá (không lịch sử / theo dõi / bình luận / việc con) · 0 Dừng hẳn |
| Việc con | 0 | 0 (việc con giao tay của việc thừa chuyển sang khung) |
| Chạy lần hai | — | không đổi gì |

Việc chính tuyến lẻ (4 "Lộ trình mới", mỗi việc 2 việc con GVCN / BPXL nhận thông tin): giữ nguyên — đã là khung một lần thao tác; nay không lên danh sách đang làm của người bấm.

## Tốc độ + compute

Đo bằng `tocDo.run` (seed demo, cùng máy), main 0fcb9d376 → nhánh. Đều trong trần `tocDoDuong.ts`; 93/93 kiểm tốc độ đạt.

| Đường | Main (câu) | Nhánh (câu) | Ghi chú |
|---|---|---|---|
| `/my-work/theo-doi` QL | 17 | 18 | +1: lô khung (trần 18 → 19) |
| `/my-work/theo-doi` QT · CX · GVBM · GVCN · TVV | 11 · 18 · 18 · 21 · 11 | 10 · 17 · 17 · 20 · 10 | −1 mỗi vai |
| `/my-work/theo-doi` ADMIN | 12 | 12 | |
| `/my-work?nguoi=tat-ca` | — | −1 | bỏ `chiTietChuyenLop` |
| Huỷ 8 lệnh một lần (`huyNhieuLenh`) | 173 | 151 | đồng bộ khung một lần sau vòng lặp |
| Huỷ một lệnh | 37 | 36 | |
| Ra lệnh cả lớp (PR-TOC) | 94 | 98 | +4: dựng / đặt tên khung (trần 97 → 101) |
| Xác nhận nhận thông tin | 22 | 30 | +8: tự xong / mở lại khung (trần 33) |

- Trạng thái khung (Đang theo dõi, tự xong) dựng tuyến lô ngay trong CÙNG câu với lệnh (cột `neo`, `han_gvbm`), không câu đọc lô riêng.
- Đang theo dõi + tự xong bỏ phần Bàn giao môn (đọc kho môn) khi không cần: chỉ tính khi mọi bước khác của khung đã xong.
- TD4-a (băm JSON 11 góc `/my-work`): 7 góc trùng; QL tôi · QL tất cả · QT tất cả · QT tất cả cn lệch CHỈ vì bỏ 13 dòng chuyển lớp lẻ (summary −13; QT tất cả đổi thứ tự hai dòng cùng hạn do id dời) — băm cũ ghi trong chú thích `tocDo.run.ts`.

## Bấm thử theo vai (seed demo, Playwright tự viết, 1440 + 375)

Head (2) · GVCN (7) · GVBM (9) · BPXL (33) · TVV (23):
- "Của tôi" không còn khung ở mọi vai; Đang theo dõi thấy khung MB FOU 22 → MB BE 09 · 4 HV ở Head · GVCN · GVBM · BPXL; TVV không (không giữ bước nào của lô) — đúng.
- Mở khung → bấm "GV cũ bàn giao", "TVV trao đổi với PH", "BPXL nhận thông tin" → mở đúng việc, có "‹ Quay lại việc chính" → bấm về đúng khung: đạt cả 4 vai × 2 bề rộng.
- Mở việc con từ danh sách (Head: Trao đổi với PH; GVCN: Bàn giao; BPXL: Nhận thông tin) → có "Quay lại việc chính" về khung của lô: đạt.

Lỗi bấm thử / rà ảnh tìm ra, đã sửa:
1. Mở khung từ Đang theo dõi, bấm bước không mở việc (panel Vận hành ở Đang theo dõi không có `MoViecBuoc`) → `PanelVanHanhTheoDoi` (`TabTheoDoi.tsx`) mở bước tại chỗ, nút ‹ về khung.
2. Mở bước từ khung, panel việc con hiện "‹ Chuyển lớp" và thêm nút việc chính của lệnh khác → `QuayLaiPanel.cha`: view trước chính là việc chính thì một nút "Quay lại việc chính".
3. Mô tả khung lặp "→ lớp đích · tuần · hướng" ở mọi dòng em, 375 xuống dòng lạ → mẫu gọn khi cả lô chung (trên).

Có sẵn từ main (không do PR này, ghi để PTA xếp): BPXL mở Bàn giao / Trao đổi với PH của người khác qua tuyến → `/api/binh-luan/{ban_giao|bao_ph}/{id}` trả 403 (khối bình luận báo lỗi).

Ảnh cặp TRƯỚC (main) | SAU (không commit): `cap-1-head-cua-toi` · `cap-2-head-viec-chinh` · `cap-3-gvcn-ban-giao` · `cap-4-bpxl-nhan-tin`, mỗi ảnh 1440 + 375.
