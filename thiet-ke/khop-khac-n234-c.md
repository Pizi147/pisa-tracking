# N234 · Admin theo dõi Báo cáo PH (PR-C) — khớp / khác

Luật: `plan.md` dòng `| N234 `. Mockup: `thiet-ke/v40/v40.html?k=b1…b7, mb1…mb3` (chủ SP duyệt 16/12). Kế hoạch: `docs/superpowers/specs/2026-12-16-n234-bao-cao-ph-chuong/02-ke-hoach-pr.md` PR-C.
Ảnh cặp (không commit): `b1-admin-1440`, `b2-admin-1440`, `b3-admin-1440`, `b6-admin-1440`, `b7-admin-1440`, `b7-head-tatca-1440`, `b7-qt-tatca-1440`, `mb1-admin-375`, `mb2-admin-375`, `mb3-admin-375`
(trái mockup, phải web, tối). Web chụp bằng seed (ngày demo 14/09/2026 — đợt W2 SEP / W3 SEP, chưa qua hạn): Admin MB = user 26, Head MB = user 2, QT = user 1.
Tin chuông b6 tạo bằng `tinTheoDoiBcPh(1, '2026-09-16')` trên seed của worktree.

## Truy vết khung → thành phần → ảnh
| Khung | Thành phần | Web | Ảnh | Kết quả |
|---|---|---|---|---|
| b1 | Tab Báo cáo PH: một dòng = (chi nhánh, tên báo cáo, hạn); cột "n lớp" · tên đợt · "n lớp thiếu" + ≤ 3 mã "+k lớp" · hạn | `DongA` (`dotBc`), `.cvA.dot-bc`, `truongDongBc` | b1-admin-1440 | KHỚP |
| b1 | Tiêu đề cột 2 "Việc" (chỉ khi danh sách toàn dòng đợt) | `chiDotBc` | b1-admin-1440 | KHỚP |
| b1 | Hạn sửa riêng → dòng riêng, chữ "hạn sửa riêng" dưới ngày | `HanA` (`hanRieng`) | (seed không có — phép kiểm `hanRiengTachDong`) | KHỚP |
| b2, mb2 | Panel đợt: tên · n lớp · chi nhánh · hạn; "x / n lớp đủ · k lớp thiếu" + vạch; nhóm Thiếu, lớp "đủ a / b phần" + vạch, phần thiếu · người giữ · "thiếu k HV" · quá / còn n ngày; nhóm Đủ gập | `PanelTheoDoiBc` | b2-admin-1440, mb2-admin-375 | KHỚP |
| b2 | Danh sách cạnh panel: dòng đợt ba tầng (n lớp ｜ hạn / tên đợt / chi tiết) | `.cvA-v.cvA-dot` (container < 720) | b2-admin-1440 | KHỚP |
| b2 | Chân: "✓ Tự xong khi đủ n lớp" + Đóng | `KhungPanel` `trai` | b2-admin-1440 | KHÁC nhỏ: Đóng bên trái chữ (thứ tự chân panel chuẩn mọi panel), mockup Đóng bên phải |
| b2, mb2 | Đầu panel: tên + "n lớp · chi nhánh · hạn" cùng dòng | `KhungPanel` (tiêu đề / dòng phụ) | b2-admin-1440 | KHÁC nhỏ: dòng phụ xuống dưới tên (khung panel chuẩn); 375 có ✕ thay ‹ (panel toàn màn chuẩn) |
| b3, mb3 | Bấm lớp → CÙNG panel đổi sang chi tiết lớp; bảng phần × HV (Xong / Nháp / Chưa viết / Không cần), hàng Xong n / m; 375 mỗi phần một khối | `ChiTietLop` (`Bang` chung — luật BANG-3) | b3-admin-1440, mb3-admin-375 | KHÁC nhỏ: tiêu đề cột một dòng (mã phần: Chung · L · R…, như tab Báo cáo PH của lớp); tên phần · người giữ · hạn ở gợi ý khi rê — người giữ vẫn ở panel đợt và khối 375 |
| b3 | "‹ {tên đợt}" về panel đợt đúng vị trí cuộn + focus đúng lớp | `quayLai` của `KhungPanel`, `khungCuon`, `data-lop` | bấm thử (focus về "MB FOU 14") | KHÁC nhỏ: nút ‹ ở hàng riêng trên tên lớp (luật ‹ thống nhất #2719), mockup cùng dòng "‹ đợt / MB FT 101" |
| b3 | "Mở tab Báo cáo ›" tới tab Báo cáo của lớp đúng đợt | `Link` `/hoc-vien/lop/{id}?tab=bao-cao-ph&dot=…` | b3-admin-1440 | KHỚP |
| b4 | Đợt chưa tới hạn: phần thiếu ghi "còn n ngày", không đỏ | `PanelTheoDoiBc` | b2-admin-1440 (seed còn 1 ngày) | KHỚP |
| b5 | Đủ hết → dòng sang "Đã hoàn thành" (tới hạn + 7 ngày) | `viecDaXong` (`bc_ph_dot`) | (seed không có — phép kiểm C1 `Đã hoàn thành`) | KHỚP |
| b6 | Tin chuông sáng: nhãn Báo cáo PH · "{tên}: n lớp thiếu" · hàng ba mã lớp | `tinTheoDoiBcPh` (lượt `doi-chieu-so`), `HopChuong` hàng ba | b6-admin-1440 | KHỚP |
| b7 | Tab Tất cả: nhóm Báo cáo PH có dòng đợt | `DongA` | b7-admin-1440 | KHỚP |
| b7 | Head / QT "Tất cả" (tab Vận hành): dòng đợt trong nhóm Báo cáo PH, Phụ trách "Admin" | `myWork` `nguoi: 'tat-ca'` | b7-head-tatca-1440, b7-qt-tatca-1440 | KHỚP |
| mb1 | 375: thẻ "n lớp ｜ hạn / tên đợt (một dòng) / n lớp thiếu + mã" | `.cvA-v.cvA-dot` | mb1-admin-375 | KHỚP |

GIỮ: mọi thao tác tab Công việc (tìm, Mọi lớp, Chưa / Đã hoàn thành / Tất cả, Đang theo dõi, + Giao việc), panel chuẩn (✕, Đóng, Esc), tab Báo cáo PH của lớp (viết / xuất ở đó).
BỎ: không.

KHÁC có lý do (luật / kế hoạch thắng mockup):
- Mockup b1 gộp lớp KET / PET vào dòng "Báo cáo tháng". Kế hoạch C1 + luật N234 ① (tên báo cáo theo loại lớp): lớp liên tục là "Báo cáo Checkpoint · Tháng n" → dòng riêng (tên khác thì dòng khác).
- Hạn ở đầu cột bảng chi tiết lớp = hạn đợt của lớp (một hạn mỗi lớp × đợt), không hạn riêng từng phần.

Tỷ lệ: 12 / 16 KHỚP (75 %) — dưới cổng 90 %. 3 KHÁC là khung panel chuẩn dùng chung mọi panel (thứ tự chân, dòng phụ đầu panel, hàng ‹ riêng #2719); 1 KHÁC là bảng `Bang` chung (luật BANG-3: `<table>` chỉ viết trong `ui/Bang.tsx`, tiêu đề một dòng). Sửa theo mockup = đổi `KhungPanel` / `Bang` của mọi màn, ngoài phạm vi PR → chờ PTA / chủ SP quyết.

## Thao tác TRƯỚC → SAU
| Vai | Thao tác | TRƯỚC (main) | SAU |
|---|---|---|---|
| Admin | Biết đợt nào lớp nào còn thiếu Báo cáo PH | tin `bc_ph_du` từng lớp (đã bỏ ở PR-A), mở từng lớp | tab Báo cáo PH ở Công việc: một dòng / đợt, "n lớp thiếu" + mã lớp |
| Admin | Xem lớp thiếu phần nào, ai giữ | mở trang lớp → tab Báo cáo | bấm dòng → panel đợt; bấm lớp → bảng phần × HV cùng panel; ‹ về đúng chỗ |
| Admin | Viết / xuất báo cáo | tab Báo cáo PH của lớp | giữ nguyên; "Mở tab Báo cáo ›" từ panel |
| Admin | Nhắc đợt quá hạn | không | mỗi sáng một tin / dòng / ngày (không đẩy); đủ hết → một tin "đủ n / n lớp" |
| Admin | Hoàn thành dòng | — | không nút: tự xong khi đủ mọi lớp, sang Đã hoàn thành tới hạn + 7 ngày; không tính quá hạn đầu trang |
| Head / QT | Xem tiến độ đợt | không | "Tất cả" → nhóm Báo cáo PH có dòng đợt (Phụ trách Admin), mở panel như Admin |
| GV / TVV | Panel / chi tiết đợt | — | không thấy dòng; gọi thẳng API → 403 |

## Ghi chú
- Quyền: panel + chi tiết lớp chỉ Admin / Head / GĐCN / QT trong chi nhánh của dòng (403 ngoài chi nhánh, GV); khoá lạ / lớp ngoài dòng → 404 (`chiTietLopChanNgoaiPhamVi`).
- [XM] khung panel chuẩn 3 điểm + tiêu đề `Bang` một dòng (xem Tỷ lệ) — chép vào `plan.md` Việc để sau 16/12.
