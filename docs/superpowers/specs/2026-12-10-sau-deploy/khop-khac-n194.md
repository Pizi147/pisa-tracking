# Khớp / khác — N194: Bình luận + Trả lời trong panel việc

Mockup đã duyệt (chủ SP 10/12 "Duyệt, code đi"): `thiet-ke/v38/binh-luan.html` (commit cùng PR).
Ảnh (không commit, scratchpad): mockup `anh/k1…k5, a1…a10, b1, b2.png` · web `web/web-1440.png`, `web/web-375.png`, `web/case.png`.

## Truy vết khung → thành phần

| Khung mockup | Thành phần web | Ghi chú |
|---|---|---|
| Khối "Bình luận n" dưới Tuyến / "+ Việc con", trên Nhật ký | `congViec/BinhLuanViec.tsx` (một component) | Gắn vào mọi panel việc (bảng dưới) |
| Dòng: chữ đầu tên · tên · vai · giờ · ⋯ · nội dung · "Trả lời" | `.bl-dong` + `MenuDong` (Sửa · Xoá) | ⋯ chỉ ở dòng của mình (Quản trị: Xoá mọi dòng) |
| Trả lời một tầng, dòng con thụt + vạch trái, "↳ tên" khi trả lời một trả lời | `.bl-con`, `traLoi` | Máy chủ đưa trả lời của trả lời về luồng gốc |
| Ô viết co một dòng, mở thanh định dạng khi gõ / focus | `OSoan thap` (ô soạn sẵn có) | Ctrl+Enter gửi |
| Dòng đã xoá còn trả lời → "Bình luận đã xoá" | `.bl-xoa` | Xoá mềm, Hoàn tác |
| Chuông → mở việc, cuộn + tô dòng | `?bl=<id>` | |

Panel đã gắn: KhungViecChung (mọi việc khung chung), PanelBaoPhNhieu, PanelBaoPhTvv, PanelMeeting (phần của mình + panel tổng), PanelNhanTin, PanelTraLai, PanelXemViec,
TabTheoDoi (Đang theo dõi), PanelViec (việc chính SOS), Vận hành (`MgmtTasksPage` / Công việc), Xử lý vi phạm (`XacNhanXuLyPanel`), Case (`CasePanel`).

## Bảng thao tác TRƯỚC → SAU

| Việc | Trước | Sau |
|---|---|---|
| Trao đổi về một việc | Ngoài hệ thống (Zalo…) hoặc ghi đè ô Kết quả / ghi chú | Bình luận ngay trong panel việc; người phụ trách + theo dõi + người viết dòng được trả lời nhận chuông (trừ người viết) |
| Trả lời một ý | — | "Trả lời" dưới dòng → ô trả lời ngay dưới luồng (✕ đóng, nháp giữ) |
| Sửa / xoá bình luận của mình | — | ⋯ → Sửa (rời ô là lưu + Hoàn tác, không nút Huỷ) · Xoá (Hoàn tác) |
| Mọi thao tác cũ của panel (Kết quả, Tuyến, + Việc con, Nhật ký, ⋯ panel…) | Có | Giữ nguyên — không mất thao tác nào |

## Quyết định khi code (khác đề bài, có lý do)

- **Khoá việc = (loai, ref_id)**, không dùng `viec_key TEXT` như đề bài: mọi chỗ dọn (thùng rác, xoá HV, xoá / kết thúc lớp, tuyến quá hạn, xoá tài khoản) đều theo (loai, ref_id). Thêm `tra_loi_id` để hiện "↳ tên".
- **Panel lô Trao đổi PH**: khoá `bao_ph:<id việc lô>`; việc lẻ cùng id thấy chung luồng của lô.
- **Việc chính SOS** (loại `sos`, id = lượt): cổng đọc `kiemXemTuyen` (hàm mới, `yThuc/tuyen.ts`); chuông người phụ trách + theo dõi của việc chính.
- **Meeting**: panel phần của mình khoá ('meeting', phần); panel tổng khoá ('phoi_hop', việc phối hợp) — hai luồng tách vì BPXL không đọc được việc phối hợp.
- **Chuông**: Case `/hoc-vien/<em>?case=<id>&bl=`; SOS `/cong-viec?viec=sos_cha:<id>&bl=`; việc khung chung `/cong-viec?theo-doi=<loai>:<id>&bl=`; Vận hành giữ đường mặc định (không `&bl=`).
- **Nút Dịch**: `ChuDich` ngay trong nội dung (mẫu sẵn có), không ở hàng dưới như mockup.
- **KhungViecChung**: bỏ điều kiện `conDuoc` của khối dưới — luôn có ô viết bình luận.
- **Bấm thử (10/12)**: bấm nút trong khối không cướp focus của ô đang gõ (ô rỗng co lại khi mất focus → panel cuộn đáy dịch, cú bấm "Trả lời" trượt). Case mở hai nơi (thân trang + panel) cùng nhận bản mới (`ngheBanMoi`, không gọi thêm).
- **Không chép lỗi chồng chữ đầu panel của mockup** (PTA 10/12): web dùng đầu panel sẵn có.

## Tốc độ + compute

- Mở panel: +1 GET `/binh-luan/:loai/:id` (đọc **10 câu**); gửi: **14 câu** (gồm chuông lô). Trần `TRAN_BINH_LUAN = { doc: 16, viet: 20 }` (`tocDoDuong.ts`).
- Không đụng `/my-work`, badge, chuông chung. Sau gửi / sửa / xoá chỉ thay dòng vừa đổi, không tải lại danh sách.
- Xoá HV: +1 câu (xoá bình luận việc của em) — trần X10 96 → 97.

## [XM] / để sau

- **[XM] Panel chấm** (`PanelNhapDiemTuan`, theo dõi 'cham') và **Báo cáo PH lớp** (`TabBaoCaoPh`) chưa có Bình luận: khoá việc là chuỗi, không vừa cột `ref_id INTEGER`. Cần một PR riêng (đổi khoá hoặc thêm cột) — chép vào Việc để sau.

## N196 — phân loại mục rõ hơn ở mọi panel việc (mockup v38, chủ SP duyệt 10/12)

| Khung v38 | Thành phần web | Ảnh | Ghi |
|---|---|---|---|
| Tiêu đề mục chung (vạch 3 px nhấn + 16/700 + chip số) | `ui/DauMuc.tsx` dùng lại `.muc-h` (14 → 16 px; mockup 15 nhưng thang chữ K-CHU-1 chỉ 12·13·14·16·20·26) | sau-1440-*, sau-375-* | KHỚP |
| Mô tả · Kết quả / ghi chú | `OChu` (KhoiGiaoViec) → `DauMuc`, gốc `.muc-pn` | sau-1440-yt_thuc_hien_5 | KHỚP |
| Tuyến | `KhoiTuyen` → `DauMuc`, `.muc-pn` | sau-1440-yt_xu_ly_93-duoi | KHỚP |
| Học viên (lô báo PH) | `PanelBaoPhNhieu` thêm `DauMuc` "Học viên" + số HV | sau-1440-bao-ph_46 | KHỚP |
| Bình luận: gốc vs trả lời | khối trả lời nền `surface-2` + vạch trái, thụt 38 (16 ở 375); "↳ trả lời {tên}"; gốc ghi "n trả lời" | bl2-1440-…-duoi, sau-375-meeting_ket_qua_2-duoi | KHỚP |
| Nhật ký là một mục | `LichSuGap muc` (mọi panel việc): bỏ viền hộp, tiêu đề mục chung | các ảnh -duoi | KHỚP |
| Ngăn mục | `.pn-than .muc-pn` kẻ `--line` + 20 px; mục ngay dưới khối đầu không kẻ; thân riêng của panel (`.than-rieng`) cũng được kẻ | các ảnh | KHỚP |
| GIỮ khối đầu (Trạng thái / Phụ trách / Hạn) | khung cũ, không tiêu đề | — | GIỮ (báo PTA) |
| GIỮ Case | bước có số Case / Phương án / Kết luận | sau-1440-cause_56-duoi | GIỮ (báo PTA) |

Thao tác TRƯỚC → SAU: không đổi (chỉ hình ảnh). Thêm chữ "n trả lời" (không bấm được) và "↳ trả lời {tên}".
Tốc độ + compute: không thêm request, không đổi máy chủ.
