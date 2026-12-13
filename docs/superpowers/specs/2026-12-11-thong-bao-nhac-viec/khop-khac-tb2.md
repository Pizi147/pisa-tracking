# PR-TB2 (N209) — phân loại chỗ gửi tin · khớp / khác

Nguồn: `../2026-12-11-thong-bao-nhac-viec-design.md` mục 4.4, 4.5, bảng mục 5 (chủ SP duyệt 11/12) + PTA chốt 9 [XM] ngày 12/12. PR máy chủ, không đổi giao diện chuông
(mockup PR-TB3 riêng).

## Cơ chế

- `notify({ …, nhom })` — `nhom` BẮT BUỘC (tsc chặn chỗ gửi mới quên phân loại):
  **viec** = việc cho mình (chuông + đẩy) · **biet** = để biết cần thiết (chỉ chuông) · **bo** = nhật ký / đã ở Nhắc việc (không ghi tin).
- `notifyLo` lọc bỏ tin `bo` trước khi chèn; `tinDayViec` — chỉ tin `viec` được đẩy push.
- `baoTheoDoiLo` (người phụ trách · người theo dõi): `giao` viec · biet · `khan` viec · biet · `han` bo · bo (N206 Q5) · `tien_do` bo · bo · `binh_luan` biet · bo
  (người được trả lời = như người phụ trách) · sự kiện khác biet · biet. Hàm chỉ trả về người đã thật sự nhận tin.
- Ngày chuyển (4.5): `migratePrTb2NgayChuyen` (khoá demo_config `tb2_ngay_chuyen`) chạy MỘT lần, đánh dấu đã đọc mọi tin chưa đọc. 0 câu thêm mỗi request.
- `KIND_DA_BO_CHUONG` thêm (tin cũ không hiện ở chuông): ban_giao, ban_giao_gv, duyet_moi, bao_len, huy_lenh, phan_cong_gvcn, doi_lich_lop, ket_thuc_lop, tu_doi_lich, doi_lich_thuong,
  doi_lich_mt, doi_tvv, duyet_tu_duyet, duyet_qua_han.
- `quetYeuCau`: bỏ phần chuông quá hạn duyệt (thẻ quá hạn đã ở Nhắc việc, vẫn đếm `quaHan`); chỉ còn tự đóng loại có `hetHan` — quét lại không mở giao dịch thừa.
- `duyet_moi` / `bao_len` / "Bổ sung" (taoYeuCau · boSungYeuCau): KHÔNG chuông (N206 Q5 — thẻ đã ở Công việc, N210 đếm "Chờ bạn duyệt" ở chuông) → gỡ vòng gửi
  + `nguoiNhanHop` / `nguoiNhanThe` / tuỳ chọn `khongBao` (XM-8 nay không còn người nhận để lọc). Bỏ luôn vòng gửi QT "Head tự duyệt".

## Bảng cuối

### viec — chuông + đẩy
| Loại | Người nhận | Nhóm | Lý do |
|---|---|---|---|
| case_giao (cases · owner) | người phụ trách Case mới | viec | việc mới của mình |
| phan_cong_moi (owner) | người được phân công | viec | việc mới |
| sos (signals · sos · sosAuto · regular) | người xử lý SOS | viec | việc gấp |
| lam_lai_ban_giao · sap_nhan · lenh_loi (lenhChuyen) | người phải làm | viec | phải làm lại / chuẩn bị nhận |
| transfer_in (luatLoTrinh 218) | GVCN lớp nhận | viec | nhận HV |
| phan_cong_loi · buoc_tiep_loi | người xử lý lỗi | viec | lỗi cần sửa |
| cap_nhat (xepLichLop 104) | người được gán xếp lịch lớp | viec | việc mới |
| duyet_tu_choi (yeuCau) | người xin | viec | phải sửa, gửi lại |
| nhan_xet_speaking · dang_ky | người phải làm · QT | viec | việc mới |
| giao_viec — kyVong 497 "Trao đổi với PH · kết luận FT · 3 HV: A, B, C" | TVV | viec | việc mới (chữ nói rõ em nào) |
| giao_viec — binhLuan "nhắc bạn trong bình luận" | người được tag | viec | được gọi tên |
| giao_viec — ghiDe người mới · "Việc về lại bạn" · việc lặp (mgmttasks) | người được giao | viec | việc của mình |
| giao_viec — Khẩn (giaoViec · khanDong · baoTheoDoi `khan`) | người phụ trách | viec | việc gấp |
| tra_lai_vi_pham (giaoViec · traLai 202) | người bị trả lại | viec | phải sửa |
| tinh_hinh (tinhHinh 114) | GVCN được hỏi | viec | việc có hạn |
| discipline (xuLy 832/838) | GVCN | viec | Yêu cầu / Cần xử lý |
| yt_da_duyet (xuLy 1714) | GVCN | viec | **khác bảng 5** (biết): ghi "Đã thực hiện" là việc có hạn — PTA ok 12/12 |
| bc_ph_du (baoCaoPh 740) | Admin chi nhánh | viec | **[XM-11] khác bảng 5** (bỏ): N108 đã bỏ việc Admin "Xuất báo cáo PH" — tin là tín hiệu duy nhất để Admin xuất |

### biet — chỉ chuông
| Loại | Người nhận | Nhóm | Lý do |
|---|---|---|---|
| duyet_ket_qua | người xin | biet | kết quả yêu cầu của mình |
| cap_nhat / giao_viec — người cũ mất việc (xepLichLop 100 · ghiDe · "Việc chuyển sang…" · hoàn tác giao) | người cũ | biet | việc rời mình |
| giao_viec — baoTheoDoi `giao` | người theo dõi (gồm người phụ trách TRƯỚC) | biet | người trước biết việc đã chuyển |
| giao_viec — `ket_qua` · `xong` · `sua` · sosCha 203 | người giao / theo dõi | biet | "Có kết quả" |
| case_dong_gv — cases 4595 "ghi kết quả cuối, Case … đã hoàn thành" | chủ Case | biet | **khác bảng 5** (bỏ): chủ SP 11/12 giữ tin "có người hoàn thành việc" mình phụ trách / giao / theo dõi (PTA 13/12) |
| giao_viec — `binh_luan` (XM-1) | người phụ trách + người được trả lời | biet | trao đổi về việc của mình |
| giao_viec — lịch họp · huỷ / khôi phục họp · bỏ · dừng · huỷ việc chính (XM-9) | người phụ trách + theo dõi | biet | người dự / việc mình theo dõi kết thúc |
| tinh_hinh · tra_lai_vi_pham — có kết quả (quaHan 66 · baoPhTvv 693 · tinhHinh 228 · traLai 330/365) | người hỏi / người trả | biet | có kết quả |
| discipline_de_biet — baoPhTvv 705 "TVV đã báo PH vi phạm" | GVCN | biet | chủ SP 13/11 mục 2.7 (GVCN bị `boQua` ở baoTheoDoi — một tin) |
| discipline_de_biet — xuLy "Vi phạm mới" · "Không xử lý" · "Head đã duyệt đổi" · "Có Meeting CX" (XM-5) | GVCN · người ghi · người đề xuất · CX | biet | người nhận liên quan trực tiếp |
| qua_han — quaHan 163 "đã vào Đang theo dõi của bạn" (XM-2) | người được thêm theo dõi | biet | một tin / việc (khoá việc + người, không theo ngày) |
| qua_han — dongQuaHan30 "n việc quá hạn > 30 ngày đã tự đóng" | Head | biet | **[XM-12] khác bảng 5** (bỏ "đã ở Nhắc việc"): việc đã tự đóng = rời Nhắc việc, tin là chỗ duy nhất báo |
| hv_moi (tuyenLe baoGvLop) · ket_thuc_hoc (XM-4) | GV lớp · GVCN / TVV / BPXL | biet | sĩ số lớp mình đổi |
| giao_viec — tuyenLe sự kiện HV KHÔNG tạo việc (XM-3): hv_moi · quay_lai · tam_dung | GVCN · BPXL | biet | phải đổi việc đang làm (sĩ số, lịch thi) |
| cap_nhat — lienPhongBan 121 / 342 (XM-6) | người phụ trách lớp nguồn · TVV · CVXL lớp đích · người giữ việc | biet | chuyển lớp không bàn giao / có thông tin mới |
| schedule_move — absence 647 (XM-7) | người xếp lịch chi nhánh | biet | kỹ năng huỷ / khôi phục — lịch cần biết |

### bo — không ghi tin
| Loại | Người nhận (cũ) | Nhóm | Lý do |
|---|---|---|---|
| giao_viec — tuyenLe sự kiện HV KHÔNG tạo việc: lo_trinh_moi · lop_moi (XM-3) | GVCN · BPXL | bo | nhật ký, xem ở hồ sơ HV (4.2) |
| giao_viec — `tien_do` | người giao · theo dõi | bo | nhật ký |
| giao_viec — `han` | người phụ trách · người theo dõi | bo | N206 Q5 "Đổi hạn" trùng việc (hạn mới đã hiện ở Công việc) |
| giao_viec — `binh_luan` | người theo dõi | bo | nhật ký |
| ban_giao · ban_giao_gv — "Đã có bàn giao" · "Cập nhật bàn giao" | GV lớp mới · người đã xác nhận | bo | **khác bảng 5** (biết): N206 Q5 bỏ chuông "Đã có bàn giao" (PTA 13/12); bàn giao đọc ở hồ sơ HV / trang lớp |
| duyet_moi · bao_len · "Bổ sung" (yeuCau) | Head chi nhánh của thẻ | bo | **khác bảng 5** (việc): N206 Q5 bỏ chuông "Chờ duyệt" / "Báo Head" — thẻ đã ở Công việc, N210 đếm ở chuông (đo 27/11–11/12: 408 tin, 0 đọc) |
| case_dong_gv — cases 456 "đã đóng Case" (Head chi nhánh) · huy_lenh · phan_cong_gvcn · doi_lich_lop · ket_thuc_lop · doi_tvv | Head · GV lớp · TVV | bo | nhật ký (bảng 5) |
| tu_doi_lich · doi_lich_thuong · doi_lich_mt | GV · Head · BPXL | bo | nhật ký (bảng 5) |
| duyet_tu_duyet · duyet_qua_han | QT · Head | bo | nhật ký / đã ở Nhắc việc |
| discipline_de_biet nhật ký — Nhắc nhở · bậc tính lại (tuyenQuaHan) · WL 1 / Report 4 để biết (xuLy 256) · thu hồi (xuLy 1532 · baoPhTvv 181/214) · luatLoTrinh 226 | GVCN · Head · TVV | bo | nhật ký, người nhận không phải làm gì |

### Chèn tin thẳng không qua `notify` (giữ, không push)
hanChuyenLop (case_giao) · cuoiKhoa (bo_tro_mien_phi) · tinVang `capNhatTinVang` (vang_lop — XM-10: để nguyên, N57 riêng, PTA ghi Việc để sau).

## Phép kiểm đổi theo luật mới (TRƯỚC → SAU)
| Phép kiểm | Trước | Sau |
|---|---|---|
| prThongBao TB-1/2 (L43) | Head + BPXL một chuông đổi lịch MT | không chuông, không việc |
| prThongBao TB-7/8/9 (L44a) · prSuaLichLop SL-d | chuông đổi mốc lớp / đổi TVV / kết thúc lớp | không chuông |
| prDuyet (3) | QT nhận tự duyệt · QL + QT nhận quá hạn | không chuông; duyet_moi / bao_len cũng không chuông (N206 Q5) |
| prPhanCongGv A2 · Rà-5 | QL nhận phan_cong_gvcn | không chuông |
| prTuyenQuaHan TQH-3b/4 | Head + GVCN chuông "bậc tính lại" | không chuông |
| prVanHanh VH1-3 | tiến độ → người tạo + theo dõi; đổi hạn → người được giao | không chuông cả hai (đổi hạn: N206 Q5, PTA 13/12) |
| prOv7a OV7a-1a | GV lớp chuyển đến 1 tin "Đã có bàn giao" | không chuông (ban_giao `bo`, N206 Q5) |
| prGiaoViec GV1-2 · prTheoDoiViec TDV-7 · prN119 | đổi hạn → người theo dõi; A→B→A ba tin | không ai (N206 Q5 "Đổi hạn", PTA 13/12) |
| lenLop PR-LT (4) Q21 | QL chi nhánh đích nhận transfer_in | QL không chuông, GVCN lớp nhận vẫn `viec` (bảng `bo` luatLoTrinh 226) |
| prMta T11 | QL dời Test lớp thường → GVCN 1 chuông; hàng loạt 1 chuông cả lớp | không chuông (doi_lich_thuong `bo`, bảng 5) |
| mtTrangThai T04 | "-" lần 1 → GVCN chuông "Đã dời bài vắng" | không chuông (tu_doi_lich `bo`, bảng 5) |
| prN159 N159-2 | GVCN bỏ vi phạm đã báo → chuông TVV | không chuông (thu hồi baoPhTvv 181 `bo`, bảng 5) |
| prDeploy DEPLOY-1c/2a/2g/4a · prSo SO-4b · banChinh PR-Z2 | — | DB vừa init đã có khoá `tb2_ngay_chuyen` (dữ liệu nền) → migrate không đổi dòng; kiem-sau-init chấp nhận khoá |
| prYt4 LG-11 · K5-16 | Nhắc nhở / WL 1 → một tin | không tin |
| prMt (8) · prBv V8 | GV W2 nhận "Đã tự dời" | không chuông |
| prCt (4e) | người ra quyết định nhận lệnh huỷ | không chuông |
| prLuat5 L5-10 · prSvYtTvv K6b | GVCN / TVV nhận "đã thu hồi" | không chuông |
| prEn EN-TB-LOAI | tập loại có doi_lich_thuong, huy_lenh | bỏ hai loại đó |
| prN194 (mới) | — | người theo dõi không chuông bình luận thường; được trả lời thì có |
| prDayTin TB2-1…3 (mới) | — | `bo` không ghi · lô lẫn nhóm · push chỉ `viec` · ngày chuyển một lần |

### Dòng luật cũ cần sửa (PTA sửa plan.md / tài liệu lúc merge — N209 thay, chủ SP 11/12)
| Tệp:dòng | Luật | Cũ | Theo N209 |
|---|---|---|---|
| `docs/chuyen-giao-lms/luat-cong-viec.md:126` | L43 | Đổi lịch MT → báo Head + BPXL | nhật ký, không chuông |
| `docs/chuyen-giao-lms/luat-cong-viec.md:80` | L44a | người theo dõi nhận tin mọi thay đổi (cả đổi hạn, đổi người) | đổi hạn / tiến độ / bình luận thường: không; giao · xong · có kết quả · bỏ / dừng: biết |
| `docs/chuyen-giao-lms/luat-cong-viec.md:127` | L44 | push mọi tin theo dõi · HV mới · chuyển lớp | push chỉ nhóm việc; HV mới / chuyển lớp = biết (chỉ chuông) |
| `docs/superpowers/specs/2026-11-13-overhaul-v6/13-thiet-ke-dot-4.md:90` | LG-11 | vi phạm người khác ghi (kể cả "Chỉ nhắc nhở") → MỘT tin GVCN | Vi phạm mới: biết; Chỉ nhắc nhở: không tin |
| `thiet-ke/ra-27-09/K5.md:43` | K5-16 | báo QL "để biết" khi WL / Report 4 / đình chỉ | không tin (nhật ký) |
| `plan.md` 1.6 | — | chưa có dòng N209 | thêm một dòng: tin chia việc · biết · bỏ theo từng chỗ gửi, push chỉ việc (bảng này) |

## Tốc độ + compute
Đường đọc `/notifications` không đổi (trần 13 câu giữ). Tin `bo` bớt một câu ghi mỗi chỗ gửi; `quetYeuCau` bỏ câu NOT EXISTS + vòng gửi; duyệt tự duyệt bớt một câu đọc QT; tạo / bổ sung thẻ duyệt bớt câu đọc người nhận + câu tên HV / lớp.

## PTA chốt 12/12
- XM-11 bc_ph_du giữ `viec` (đúng N108) · XM-12 dongQuaHan30 `biet` ok.
- XM-10 vang_lop để nguyên (N57 riêng) — PTA ghi Việc để sau.

## PTA rà 13/12 — "hoàn thành" giữ biết · N206 Q5 bỏ chuông trùng việc
- Soát mọi tin "đã xong / hoàn thành" gửi người giao / chủ / theo dõi — đều `biet`: baoTheoDoi `ket_qua` · `xong` · `dung` · `bo` · huỷ việc chính,
  sosCha 203, tinh_hinh / tra_lai_vi_pham có kết quả, duyet_ket_qua, case_dong_gv chủ Case (sửa từ `bo`). Tin "đã đóng Case" cho Head chi nhánh (không phải
  người giao / chủ / theo dõi) giữ `bo`.
- Q5 năm loại: "Đã có bàn giao" → bo · "Chờ duyệt" → bo · "Báo Head" → bo · "Đổi hạn" → bo · "Có kết quả" GIỮ biết (lời chủ SP "có người hoàn thành" — PTA 13/12
  thắng chữ Q5 cho riêng loại này) — PTA xác nhận "Chờ duyệt" bỏ (thẻ ở Nhắc việc + số "Chờ bạn duyệt", thiết kế 4.1).
- "Có kết quả" chỉ giữ khi là việc mình giao / theo dõi đã xong; trùng với việc mới sinh cho chính người nhận thì bỏ (PTA 13/12). Soát code + đo bản chép
  (987 tin "Có kết quả", cặp cùng người · cùng HV trong 2 phút): KHÔNG có cặp nào với việc mới của người nhận. Cặp trùng chỉ có "Đổi hạn" (nay bỏ) và 2 cặp
  "Có kết quả" + "TVV đã báo PH …" cho GVCN (dữ liệu cũ; `baoPhTvv` đã `boQua` GVCN / người gửi tình hình ở baoTheoDoi). Meeting: hai phần Xếp lịch / Kết quả
  sinh cùng lúc, xong Xếp lịch không sinh việc mới. Tuyến (N78): việc bước sau sinh khi bước đầu xác nhận — tin đó là `giao` (viec) của việc mới, không có
  "Có kết quả" kèm. → không cần sửa thêm.
