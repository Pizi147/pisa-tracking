# N203 · Sửa lỗi rà soát N202 + tự đóng quá hạn > 30 ngày (10/12)

Nền: `origin/main` 7f2025bde (sau #2867). Nguồn lỗi: `ra-soat-task-vi-pham.md` (#2866). Không đổi bố cục, không mockup.
Skill: karpathy-guidelines, ponytail (full; phần web chỉ thêm chữ lý do tại nút).

## Đã sửa

| # | Lỗi (N202) | Sửa | Tệp |
|---|---|---|---|
| 1 | Điểm nhập muộn sinh Case cho HV Tạm dừng | Chặn cả `inactive` | `cases/sos.ts` |
| 2 | Việc con "Chưa giao" không ai thấy | Vế Tất cả lấy mọi việc `assignee_user_id IS NULL` | `worklist/giaoViec.ts` |
| 3 | Việc Giao GV theo lớp treo khi người hết vai | `vanHanhHetHieuLuc` bỏ điều kiện `kind` (cả hai loại về "Chưa giao") | `worklist/giaoViec.ts` |
| 4 | N142 chưa áp cho Vận hành | `coTheCapNhat` + người tạo + người phụ trách lúc xong; tạo việc con dưới việc đã khép vẫn chặn | `worklist/mgmttasks.ts` |
| 5 | Kết thúc học khi HV không TVV mất việc báo PH | TVV → Lead TVV → Head | `worklist/tuyenLe.ts` |
| A | CX đổi người / hạn / Khẩn việc học thuật GV | Chủ SP 10/12: N52 thắng — học thuật (phối hợp, tình hình, xử lý, đã thực hiện, trả lại, bàn giao, chốt lộ trình, Case, chấm…) chỉ Head / GĐCN / QT; CX giữ việc phía TVV / PH / vận hành | `giaoViec.ts` (`quanViec`, `LOAI_HOC_THUAT`), `khanDong.ts` |
| A | `laGdcnO` / `ghiDe` so `roleKey === gdcn` (mã chết) | `laVaiThat` / bỏ vế | `giaoViec.ts`, `ghiDe.ts` |
| A | Việc Giao GV theo lớp của người hết vai (#3) | Về "Chưa giao" như việc Vận hành (phép kiểm VH1-16 sửa theo) | `giaoViec.ts` |
| A | Việc tay Toàn hệ thống không vào báo quá hạn | `baoQuaHanToanHt` → Head toàn hệ thống → QT, mỗi đêm | `worklist/quaHan.ts`, `ops/doiChieuSo.ts` |
| A | "Xem thêm" Đã hoàn thành nuốt lỗi | Dòng lỗi "Chưa tải được — bấm Xem thêm lại." ngay dưới nút (toast che nút ở cuối trang) | `useDaXong.ts`, `DanhSachViec.tsx` |
| C | Xoá tài khoản giữ TVV cũ trên HV | Đặt trống, nhớ ở nhật ký; Khôi phục trả lại (em đã có TVV khác thì giữ + cảnh báo) | `platform/xoaTaiKhoan.ts` |
| C | Lưu trữ không đóng việc tay | Việc tay mà mọi em gắn đều rời lớp → Dừng hẳn; Hoàn tác trả tiến độ. Việc chính tuyến / việc con không đụng (theo việc chính) | `students/dongLuuTru.ts` |
| C | Chữ "n Case dừng hạn" | "Đóng n Case · huỷ m PA đang chạy" | `students/trangThaiHv.ts` |
| C | Xoá HV: việc tay mất tên HV; nhắn tin BPXL đóng ngoài bản chụp | Việc tay (không phải việc chính tuyến / việc con) chỉ gắn em → Dừng hẳn; cả hai vào bản chụp thùng rác (khôi phục em thì về) | `students/xoaHocVien.ts` |
| C | Hoàn tác Quay lại học không đóng việc sinh sau | Gọi lại `dongViecLuuTru` | `students/students.ts` |
| C | `ketThucSangTamDung` không ghi sổ HV | Ghi trong hàm | `students/students.ts` |
| D | 4 nút tắt không lý do | `title` lý do tại nút | `PhoiHopSosSection`, `QuickReport`, `PanelSauThi`, `DeXuatSuaPanel` |
| Nghi 1 | Hoàn thành Tình hình / Đã thực hiện thiếu GVCN lúc hạn (N83) | Cùng cổng `giuLucHan` như đường ghi | `worklist/giaoViec.ts` |
| B (N141) | Lead TVV làm thay cả chi nhánh (kể cả việc GV / Head / BPXL) | Chủ SP 10/12: Lead TVV CHỈ làm thay việc mà người giữ là TVV cùng chi nhánh (`vaiQuanLyLam`, cùng luật `luatChon` của `xemViec`); việc khác 403, lý do "Lead TVV chỉ làm thay việc của TVV trong chi nhánh mình." Quyền Ý thức gộp từ vai CX / Lead không còn biến Lead thành người giữ việc chính SOS | `giaoViec.ts` (`vaiQuanLyLam`, `lyDoChan`, `giuChinh`), `hoanThanh.ts`, `khanDong.ts`, `mgmttasks.ts`, `classes/lienPhongBan.ts`, `mywork.ts` (`lamThayCua`) |
| Nghi 3 | Lần xử lý / vi phạm của lộ trình cũ chặn lộ trình mới | Chủ SP 10/12: vi phạm ngoài chuỗi lộ trình đang tính → "Lộ trình cũ — không tính" (chỉ xem, không việc, không hạn); chọn vi phạm cũ khi xử lý → 400 có lý do | `yThuc/trangThai.ts`, `yThuc/xuLy.ts`, `shared/domain/yThuc.ts` |

## Tự đóng quá hạn > 30 ngày (chủ SP 10/12, thay "không ẩn" của N90 / PR-B)

- **Hàm đêm** (`doi-chieu-so`, sau sổ việc mỗi chi nhánh + một lượt Toàn hệ thống): `dongQuaHan30` đóng việc / Case mở quá hạn > 30 ngày, lý do
  "Quá hạn > 30 ngày — tự đóng", **một chuông mỗi người** ("n việc quá hạn > 30 ngày đã tự đóng"). Một nhật ký `qua_han_30.dong` có ảnh chụp trước.
- Đóng THẬT (có dòng): Case (+ PA đang chạy) của Mô tả / Xác nhận Case / Thêm PA / Xác nhận PA · Trao đổi với PH · Phối hợp SOS · Tình hình · Meeting ·
  Vi phạm bị trả lại · Nhận thông tin · việc Vận hành.
- Việc tính khi đọc (Bước tiếp, Bàn giao, KQ thi thật, Khai bậc, Xử lý vi phạm bắt buộc, Đã thực hiện, Phối hợp SOS theo lớp, xem NX S): **chỉ ẩn** ở Công việc —
  không có dòng để đóng; đóng Đã thực hiện (thu hồi) sẽ mở lại vi phạm. Kết quả PA vẫn sang kỳ kế (không ẩn). Chấm điểm: `huyQuaHan30` như cũ.
- Tổng quan "Case chưa chốt PA quá hạn" bỏ mục > 30 ngày (như Công việc). Phân tích (`kemQuaHan30`) vẫn thấy việc chưa đóng; việc đã đóng rời Phân tích (sổ đánh đã xoá).
- Trao đổi PH của TVV đóng vì quá hạn KHÔNG kéo theo phối hợp (và ngược lại) — như Lưu trữ.
- **Mở lại không bị đóng lại ngay:** hàm đêm bỏ qua Case / nhóm / việc tay đã có nhật ký `qua_han_30.dong` hoặc `mo_lai` trong 30 ngày qua (`vuaDong`, một câu đọc `audit_logs`) — người mở lại có 30 ngày, hoặc đặt hạn mới.
- Đường lui: mở lại ở chính việc / Case (đường mở lại sẵn có) hoặc `node scripts/n203-don.mjs --mo-lai <id nhật ký>` (trả đúng dòng lần đó đóng; dòng người đã sửa sau giữ nguyên).

## Dọn dữ liệu lúc deploy — `scripts/n203-don.mjs`

Mặc định chạy thử, `--ghi` mới ghi, không chuông. Cần `npm run build:server`, `$env:PISA_DB`. Thử trên bản chép `mig.sqlite` 10/12 (hôm nay 10/12; chạy lại hôm nay 11/12 → (b) Case thành 6: thêm 640, 856):

| Phần | Số | Mã |
|---|---|---|
| (a) Case sai của HV Tạm dừng → lý do "Học viên vào Lưu trữ" | 3 | 1608, 1818, 1819 |
| (b) Case quá hạn > 30 ngày (+ 6 PA đang chạy huỷ) | 4 | 27, 814, 819, 828 |
| (b) Trao đổi với PH quá hạn > 30 ngày | 5 | 1, 4, 8, 9, 12 |
| (b) Phối hợp · Tình hình · Meeting · Trả lại · Nhận thông tin · Vận hành | 0 | — |
| Tính khi đọc, chỉ ẩn | 4 | Bàn giao 77 · Bước tiếp 501, 528, 529 |

Đã thử `--ghi` rồi `--mo-lai` trên bản chép: mở lại 9 dòng, Case / PA / Trao đổi PH về đúng trạng thái cũ.
Đối chiếu với N202 ("100 Case `han_xac_nhan` quá > 30 ngày"; hôm 11/12 là 110). `han_xac_nhan` chỉ là hạn bước Xác nhận Case / PA (`sosState.ts:130`);
qua bước đó thì cột Hạn trên Công việc là hạn việc đang mở (`myWork` / `tinhViecChiNhanh`) — kịch bản lấy mốc theo hạn đó:

| Nhóm (11/12) | Ca | Hạn đang hiện | Xử lý |
|---|---|---|---|
| PA đang chạy (`dangLam`) | 72 | không quá hạn (66 không việc; 4 Nguyên nhân, 1 KQ PA, 1 Xác nhận PA còn hạn); PA mở sớm nhất hạn 21/11 | giữ |
| Cột chờ duyệt nhưng trạng thái `dang-lam` | 31 | không việc mở, không quá hạn | giữ |
| Chờ Xác nhận PA, quá > 30 ngày | 3 | 27, 640, 814 | đóng |
| Chờ Mô tả, quá > 30 ngày | 3 | 819, 828, 856 | đóng |
| Case 822 | 1 | bảng Case báo "Chờ nhận xét" quá hạn 08/11, nhưng việc đó trong sổ đã `da-xoa`; việc sống là KQ PA hạn 08/12 | giữ, [XM] 7 |

## Thao tác trước → sau

| Thao tác | Trước | Sau |
|---|---|---|
| CX đổi người / hạn / Khẩn việc học thuật GV | Được | Không (403, lý do ở nút Khẩn); việc phía TVV vẫn được |
| Lead TVV làm thay việc của GV / Head / BPXL / TVV chi nhánh khác | Được | Không (403 kèm lý do); việc của TVV cùng chi nhánh vẫn được |
| Việc quá hạn > 30 ngày | Ẩn (trừ Case chặn, Trao đổi PH… vẫn hiện) | Hàm đêm đóng + chuông; mở lại được |
| Xử lý vi phạm của lộ trình cũ | Chặn lần mới | Chỉ xem, nhãn "Lộ trình cũ — không tính" |
| Mọi thao tác khác | — | Giữ nguyên |

## Tốc độ + compute

- `/my-work`: không thêm câu (chỉ đổi tập nhóm không ẩn)
- Hàm đêm `doi-chieu-so`, đo trên bản chép `mig.sqlite` 10/12, 5 lượt (gọi đúng `doiChieuSo` + `cnCuaLuot` như hàm Netlify, đếm `all/run/get`):

  | | main 7f2025bde | N203 |
  |---|---|---|
  | Đêm đầu (N203 đóng 4 Case + 5 Trao đổi PH) | 671 câu · 1,40 s | 914 câu · 1,70 s |
  | Ổn định (hằng đêm) | 659 câu · 1,23 s | **677 câu · 1,33 s** (+18 câu: `vuaDong` + việc tay + báo Toàn hệ thống) |

  Đêm đầu nhiều câu vì ghi đóng + chuông (chỉ một lần). Thời gian là máy cục bộ, chênh trong nhiễu đo.
- Kiểm quyền học thuật / Lead TVV: không thêm câu (grant trong bộ nhớ; vai TVV của người giữ dùng lại `tvvConVai` đã nhớ theo request). `nguoiLucXongVh` một câu, chỉ khi việc Vận hành đang xong.

## [XM] cho PTA / chủ SP

1. KQ thi thật và Xử lý vi phạm bắt buộc quá hạn > 30 ngày: chỉ ẩn (không có dòng để đóng). Chủ SP từng giữ KQ thi thật là việc quan trọng — có muốn KHÔNG ẩn loại này?
2. Việc đã tự đóng rời Phân tích (trước N81(3): Phân tích vẫn đếm "Chưa làm"). Muốn Phân tích vẫn đếm thì cần cột lý do ở sổ.
3. Lead TVV: `coTheGhi` của Trao đổi PH xét theo quyền (REQUEST_APPROVE…), không qua `vaiQuanLy` — Lead có thể còn ghi nội dung (không đổi người / hạn / Khẩn) Trao đổi PH của việc ngoài TVV cùng chi nhánh qua đường này. Chưa sửa: cần chốt có siết ghi nội dung không.
4. Meeting Xếp lịch lùi về TVV trước Head (N74) · Lead BPXL ngoài `quanLyVanHanh` · N179 lệch ~1 ngày · xoá tài khoản chưa chuyển `ban_giao_gv.nguoi_cu`: chưa sửa (nghi, P3).
5. Head tutor chỉ một vai bị 403 `/my-work` (N202 P3): KHÔNG sửa máy chủ — LG-7 (chủ SP 14/11, 20/11) chốt vai này không có khu dữ liệu, 403 là đúng. Lỗi thật ở web: `useDuongViecCuaToi` vẫn gọi `/my-work` khi `nav.workSupport` bật cho vai này → PR riêng (web không gọi khi vai không có Công việc). Bản chép thật: 0 người.
6. Còn dò: hộp Chọn người của Lead TVV (`routes/index.ts:704`); 4 vi phạm chưa xử lý của em Lưu trữ có còn vào badge không.
7. Case 822: cột trạng thái bảng Case (Chờ nhận xét, quá hạn) lệch Công việc (việc đó đã xoá khỏi sổ, chỉ còn KQ PA) — một số liệu hai nguồn; cần PR riêng soát `sosState` vs sổ việc.
8. ~~BPXL thấy nút "Chọn bước tiếp"~~ — PTA 11/12: không ẩn; chữ lý do đổi "Chỉ TVV của HV hoặc quản lý chọn Bước tiếp." (quản lý = Head / GĐCN / QT / CX / Lead TVV) và ba nút hiện rõ khoá (mờ .45, con trỏ not-allowed — sửa ở `LuaChonRadio` dùng chung). Chữ 403 máy chủ cùng câu: `CHI_QL` (`loTrinh/buocTiep.ts`) "Chỉ TVV của HV hoặc quản lý chọn được bước tiếp sau thi." · Gia hạn sau thi (`thiThat.ts`, cùng `coQuyenBuocTiep`) "Đã có kết quả — chỉ TVV của HV hoặc quản lý gia hạn được." Hướng dẫn (`shared/huongDan/*`: "Head hoặc TVV chọn", có câu "CX chỉ xem") cùng lệch — chưa sửa, PR riêng.
9. Nút "+ Thêm việc" của `PhoiHopSosSection` (chỗ D) không tới được trên dữ liệu bản chép: chỉ còn ở lượt phối hợp kiểu cũ theo lớp; mọi phối hợp mới đi qua Tuyến → không chụp được ảnh, đã kiểm bằng phép kiểm.

## Phép kiểm

- Mới `prN203`: chạy thử không ghi · ghi + chuông + mở lại + chạy lại không đóng · ranh giới 29 / 30 giữ, 31 đóng · mở lại không đè sửa tay · CX không quản việc học thuật ·
  Lead TVV làm thay TVV cùng chi nhánh = được, việc Head giữ = 403 kèm lý do (TVV chi nhánh khác / không người giữ: kiểm ở hàm quyền) ·
  em vào Lưu trữ: việc tay Dừng hẳn + Hoàn tác, việc chính tuyến / việc con / việc còn em khác không đụng.
- Sửa theo luật đã chốt: `sosV3` T1 (14 mã lý do) · `xoaDuLieu` X10 ≤ 100 câu (+3: chụp Nhận thông tin, chụp + Dừng việc tay), T11 +1 (HV của TVV bị xoá) ·
  `prVanHanh` VH1-16 (teacher_task về Chưa giao) · `tongQuan` PR-Pa + `prQuaHanChung` QHC-7 (> 30 ngày thôi hiện, 30 ngày vẫn hiện) · `prGiaoViec` AU-2111 P0-01 (người giao Phối hợp là Head, N52).
- Sửa theo luật mới: `prQuaHan30` QH-3 / QH-4, `prChamTrung` N90-2, `prSvLoTrinh` (chữ Tạm dừng).
