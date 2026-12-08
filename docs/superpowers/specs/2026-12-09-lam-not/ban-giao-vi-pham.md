# Bàn giao S2 `vi-pham` (nhánh `claude/vi-pham-896467`)

Phạm vi: N158 · L60 · dữ liệu L61 (PR 1 máy chủ) — giao diện L61 / L62 / nút Xử lý cả cụm chờ mockup (PR 2).

## 1. Hiện trạng đã kiểm (main `9ca743526`)

| Bước | Tệp · hàm | Việc / tin sinh ra |
|---|---|---|
| Ghi vi phạm (một em / lô ≤ `LO_GHI_VI_PHAM` em) | `server/src/yThuc/violations.ts` `recordViolation` · `recordViolations` (một request cả lô) | `xuLy.ts` `baoKhiGhiViPham` mỗi em một lần: yêu cầu xử lý → tin `discipline` + việc `yt_xu_ly`; vừa đủ 3 vi phạm / 2 tuần → tin "Cần xử lý"; còn lại người ghi ≠ GVCN → tin Để biết `discipline_de_biet` "Vi phạm mới" (GVCN; lớp không GVCN → QL chi nhánh). GVCN tự ghi: không tin, máy tự ghi `ghi_nhan_luc` (= "Đã xem") |
| Trạng thái | `shared/domain/yThuc.ts` `trangThaiViPham` (một cửa `server/src/yThuc/trangThai.ts` `trangThaiYThuc`) | `moi` (chưa xem) · `da_ghi_nhan` "Đã xem" (`ghi_nhan_luc`) · bắt buộc `can_xu_ly` / `qua_han` (luật 3 / 2 tuần hoặc yêu cầu) · `cho_duyet` · `da_xu_ly` |
| "Đã xem" | `xuLy.ts` `ghiNhan` · `luuGhiNhan` · `boGhiNhan`; lô `lo.ts` `loGhiNhan`; đường `POST /students/:id/y-thuc/ghi-nhan` · `/bo-ghi-nhan` · `/classes/:id/y-thuc/lo/ghi-nhan` | Web: nút "Đã xem · n" ở `ClassYThucCard.tsx` · `StudentYThucSection.tsx` + lô. Việc `yt_xem` đã bỏ từ LG-11 |
| Xác nhận xử lý (đã là CẢ CỤM có bỏ tích) | `xuLy.ts` `xacNhanXuLy` → `luuXuLy` (nhận `violationIds` = các vi phạm tích; `viPhamChon` kiểm) · tick mặc định `macDinhTick` (shared) trả trong `yThucHocVien` | Việc `yt_xu_ly` chỉ khi bắt buộc (`mywork.ts` ~2125) |
| Đề xuất (cách khác mặc định) → Head duyệt | `xuLy.ts` `deXuat` · `guiDeXuat` → thẻ `y_thuc` · duyệt `duyet/` → `baoSauDuyetDeXuat` | Sau duyệt: TVV có Trao đổi với PH NGAY + GVCN "Đã thực hiện" (`yt_thuc_hien`) cùng lúc |
| Trả lại | `server/src/yThuc/traLai.ts` (`traLai`, `guiLaiTraLai`, `giuNguyen`…) | Việc `yt_tra_lai` cho người ghi (một vi phạm) / GVCN (cả lần) |
| TVV | `baoPhTvv.ts` (`sinhViecBaoPh`, `ghiKetQuaBaoPh`) | Việc `bao_ph_yt` |
| Tuyến | `tuyen.ts` (`vi_pham` khoá = lần xử lý · `em{id}` = đợt chờ) | Khung bước, theo dõi suy ra |
| Khung panel mọi việc | `worklist/giaoViec.ts` `xemGiaoViec` → `dungKhoi` (`GET /giao-viec/:loai/:id`) | Chỉ SOS có `viecChinh` (mô tả việc chính); việc Ý thức không có danh sách vi phạm |

**L60 đã có từ T4:** phép kiểm `TUYEN0-L60` (`server/src/tests/prTuyen0.tests.ts`) — ghi → TVV trả lại → GV sửa → GVCN đề xuất → Head duyệt → TVV ngay → trả lại lần → gửi lại → thu hồi, đúng người mỗi bước. Xanh trên main.

## 2. Thiết kế PR 1 (máy chủ)
1. **Bỏ "Đã xem"** — gỡ 3 đường + `ghiNhan` / `luuGhiNhan` / `boGhiNhan` / `loGhiNhan`; GVCN tự ghi không ghi `ghi_nhan_luc` nữa. Cột + dữ liệu cũ GIỮ (Lịch sử vẫn đọc "Đã xem · ai" của dòng cũ); trạng thái KHÔNG đọc `ghi_nhan_luc` nữa.
   Web: chỉ GỠ các nút "Đã xem" (không vẽ mới) để main không còn nút gọi đường đã gỡ.
2. **Tự vào lịch sử (PTA chốt 09/12, lời chủ SP "nếu xử lý mà không đưa một số vi phạm vào thì vi phạm đó sẽ tự động chuyển vào lịch sử sau 2 tuần"):**
   vi phạm bị một lần xử lý ghi SAU nó (theo `created_at`) mà không gồm nó → vào Lịch sử từ ngày lần đó (giờ VN) + 14, tính lúc đọc (`trangThai.ts` `boRaTu` → `ViPhamVao.boRaTu` → `trangThaiViPham`).
   Lần xử lý tính: mọi trạng thái trừ `nhap` · `thu_hoi` · `huy` · `tu_choi`. Chưa có lần xử lý nào → ở lại cụm chờ (Mới) mãi. Bắt buộc / "Không xử lý" đi nhánh riêng như cũ.
   **Khôi phục (L07, mockup B #2752):** cột `violations.khoi_phuc_luc` (migrate N158 chỉ thêm cột) · `POST /violations/:id/khoi-phuc` (vi phạm đang "Vào lịch sử" → Mới; chỉ lần xử lý ghi SAU mốc này mới bỏ ra lại) · `…/khoi-phuc/hoan-tac` (60 giây, mốc về giá trị cũ). Quyền như Xác nhận xử lý (GVBM 403). Lịch sử field `khoi_phuc` + nhật ký `violation.khoi_phuc(.hoan_tac)`.
   Vẫn chọn được vi phạm Lịch sử vào lần xử lý (`macDinhTick.cuHon`, không tích sẵn).
3. **Xử lý cả cụm:** cụm = mọi vi phạm `moi` / bắt buộc của HV → tích sẵn; đường ghi giữ `violationIds` = các vi phạm TÍCH (an toàn hơn gửi danh sách bỏ tích: vi phạm ghi SAU lúc mở panel không bị xử lý ngầm).
   Tin "Vi phạm mới" của GVCN mở THẲNG panel Xử lý (cùng đường việc `yt_xu_ly`).
4. **Thông báo lô:** một request cả lô (đã có); đọc HV một lần cho cả lô, không mỗi em một câu.
5. **L61 dữ liệu:** `GET /giao-viec/:loai/:id` (khung mọi panel, đã tải) trả `viPham` cho việc Ý thức (xu_ly · da_thuc_hien · bao_ph của lần xử lý · tra_lai): danh sách vi phạm + nội dung + người ghi + trả lại đang mở + cờ `coTheTraLai`. Một câu thêm, không request mỗi dòng.

## 3. Tiến độ
- [x] Hiện trạng
- [x] Trạng thái + bỏ Đã xem (`vaoLichSuTu` shared; 3 đường gỡ → 404; web gỡ nút Đã xem / lô ghi-nhận)
- [x] Cụm / tin / lô (tin "Vi phạm mới" → `&mo=xu-ly`, Nhắc nhở giữ tab Ý thức; lô đọc HV một lần)
- [x] L61 dữ liệu: `KhoiGiaoViec.viPham` (`giaoViec.ts` `viPhamCuaViec`; `baoPhTvv.ts` `viPhamXuLy(mid, ids)`; `traLai.ts` `traLaiNhieuViPham`); chỉ đọc: không quyền nội dung → null, có → không Trả lại
- [x] Phép kiểm: prYt4 N158 (cụm bỏ tích, Lịch sử chọn được, tin mở panel), TUYEN0-L60 + L61, `TRAN_L61` — chạy riêng 603 + 391 đạt; tốc độ 93 đạt
- [x] Luật mốc mới + Khôi phục (commit `4f00059ad`): prYt4 / yThuc / prPb2b 583 đạt · nhóm Ý thức, tuyến, giao việc, báo PH, trả lại 596 đạt; trần `khoiPhuc` 33 (đo 23) · `hoanTacKhoiPhuc` 30 (đo 20)
- [x] Migrate trên bản chép mig.sqlite: lần một "N158: thêm violations.khoi_phuc_luc", lần hai "Không có gì"
- [x] `/code-review high` (commit `b05c9de1f`): sửa vi phạm rời lần xử lý khi Sửa → về cụm chờ (mốc `khoi_phuc_luc`), Khôi phục chặn vi phạm Dừng — Lưu trữ; nhóm liên quan 846 + prYt4 493 đạt
- [x] PTA 09/12: luật 3 bị bỏ ra vào Lịch sử, dấu Đã xem cũ = một lần bỏ ra (commit N158 PTA 09/12)
- [x] check 08/12 đạt (máy chủ chia 6 nhóm × ≤ 300 s: 6 809 + tốc độ 93; sqld bỏ qua; tsc web; 8 kiem-*) · sau rebase #2694: build + tsc + 7 tệp chồng lấn 646 đạt
- [x] Ảnh trước | sau 3 cặp: scratchpad `anh-daxem/cap-*.png` (không commit) · khop-khac: `khop-khac-vi-pham.md`
- [ ] PR 1 → PTA merge

Tốc độ: seed `GET /giao-viec/xu_ly` 12 → 16 câu (QL/QT, trần 23); bao_ph seed 20/19/19 không đổi; việc vi phạm 3 vi phạm: Trao đổi với PH (TVV) 18 · Đã thực hiện (Head) 19 câu.

## 3b. N159 máy chủ (nhánh `claude/vi-pham-n159`, base `main` — #2756 đã merge)
- [x] `PUT /discipline-measures/:id/lan` (`suaLanXuLy`): sửa CẢ lần một lần lưu (vi phạm vào / ra · ghi chú · ngày · người · tệp bỏ), 409 "Lần xử lý vừa được sửa — mở lại." khi `capNhatLuc` lệch; `traLaiId` = việc Sửa lần xử lý (TVV trả lại cả lần) → lưu là gửi lại, không đổi gì → 400 · `POST …/lan/hoan-tac` 60 giây, cùng người (GhiDao `xu_ly.sua_lan`)
- [x] Báo PH bổ sung (x8): TVV đã báo → việc mới chỉ gồm vi phạm thêm (`viec_bao_ph.vi_pham_them`), thêm nữa gộp, bỏ hết thì đóng; bỏ vi phạm đã báo → chuông TVV · `suaViPhamXuLy` cũ cũng đi `doiViPhamLan` + `boSungBaoPh`
- [x] Mốc mở panel `mo_luc` (sửa [XM] code-review "vi phạm ghi lúc panel mở"): xác nhận / đề xuất / lô gửi `moLuc`, vi phạm ghi sau mốc không bị tính bỏ ra
- [x] x9 phía TVV: panel Trao đổi với PH mang `xuLyLuc`, ghi kết quả khi lần vừa sửa → 409
- [x] Phép kiểm `prN159` N159-1…7 · trần `TRAN_SUA_LAN` (đo 08/12: sửa lần 62 câu · Hoàn tác 44 · TVV ghi 21) · migrate `prN159` (2 cột)
- [x] x4 đổi bậc (PTA 09/12): đề xuất thay thế (`thay_cho`) chờ Head; lần cũ tính bậc tới khi duyệt; gửi lại rút đề xuất cũ; duyệt / tự chốt → `apThayThe` (lần cũ `thay_the`); lưu giữ bậc / thu hồi → rút; Huỷ quyết định đưa lần cũ về · N159-8 · migrate thêm `thay_cho` + chỉ mục
- [x] Sửa: gửi lại đề xuất đổi bậc thêm đề xuất mới trước rồi mới xoá dòng cũ (không AUTOINCREMENT → id dùng lại, thẻ Head cũ trỏ nhầm)
- [x] Đổi chữ "Báo PH bổ sung" → "Trao đổi với PH bổ sung" (N108) · nhãn nhật ký `discipline.edit_lan` / `edit_lan_undo` / `propose_replace` · xoá HV phủ cạnh `thay_cho` · trần `TRAN_SUA_LAN` sua 74 · hoanTac 55 · doiBac 51 · duyetDoiBac 67
- [x] Rebase main 10c78b3c8, gộp một commit · check: 6 nhóm 0 lỗi (nhóm 3 chia hai nửa vì máy tải) · tsc · 8 kiem-* 0 · migrate bản chép lần hai "Không có gì"
- [ ] PR N159 (base main) → PTA merge
- [XM] để PR giao diện bộ B: dòng "GVCN thêm {ngày}" ở panel TVV · nút "Mở lại" khi 409 · Trả lại từ việc Báo PH bổ sung chưa làm · GV ghi vi phạm thêm chưa vào danh sách theo dõi việc bổ sung · hiện `thayThe` / `thayCho` (đề xuất đổi bậc) trên web

## 3c. N174 Mô tả vi phạm theo khung (nhánh `claude/vi-pham-n174` chồng N159 — PTA 08/12 tối; check chung một lượt với N159)
- [x] ① `moTaViPham` (baoPhTvv.ts): câu đầu + dòng nhãn đậm (Bậc · Lần thứ trong khoá · Kỹ năng / môn · GV ghi · Mô tả của GV · Ghi chú GVCN), nhiều vi phạm mỗi vi phạm một dòng; "lần thứ" = câu con trong câu `viPhamXuLy` (vi phạm thường cùng lộ trình). Khối việc (`giaoViec` `moTaTuDong`, mọi việc có vi phạm; người chỉ đọc không nội dung → null) + panel TVV (`boiCanh.noiDung`) — thay danh sách N156
- [x] ② ô Mô tả lúc ghi vi phạm + lúc sửa vi phạm bị trả lại → `OSoan`
- [x] ③ `ChuNhe` ở DongViPham / ChiTietViPham / TraLai (chữ có định dạng); `chuMotDong` (mới, shared) ở KhoiDuyetYThuc · hộp rê BangLan · bảng Phân tích; chuông đã `chuTron` ở `notify`
- [x] Phép kiểm `prN174` N174-1, N174-2 (+ đo câu) · sửa UICV-4 theo khung mới
- [x] `tachTenMoTa` cắt tên từ `chuMotDong` (dữ liệu cũ có định dạng) · DICH-4d theo `ChuNhe` · bấm thử Playwright GVCN / TVV / Head (chữ dài, dữ liệu cũ, 1440 + 375; ảnh scratchpad `anh174/`, không commit) · impeccable audit 19/20, không P0/P1
- [x] Check chung một lượt (nhánh N174 chứa N159): EXIT 0, 6 nhóm 6 864 đạt · tsc · 8 kiem-* 0 · đo câu: khối Xử lý 13 · Trao đổi với PH 16 · panel TVV 8 · request +0
- [x] PR N174 #2784 (base `claude/vi-pham-n159`, đổi sang main trước khi merge)
- [x] Rà PTA: mô tả không lặp (tên cắt từ mô tả / mô tả = tên) · chỉ nhắc không "lần thứ" · `tachTenMoTa` ngắn nhiều dòng + `*` / `_` lẻ · ⓘ có từ trước → khop-khac [XM] (S4 L15)

## 4. PR 2 giao diện bộ B (nhánh `claude/vi-pham-ui-b` chồng N174 #2784, mockup v35)
- [x] Khối vi phạm (`XacNhanXuLyPanel` `khoiVp`) + nút "Xử lý vi phạm · n" → ô tích trên dòng, bỏ tích → "→ Lịch sử dd/mm", nhóm gập Lịch sử (tích lại · Khôi phục + Hoàn tác), Trả lại tại chỗ; L61 việc con (`ViPhamCuaViec` trong `DaThucHienPanel`); L62 `phu` "GV ghi n vi phạm" (băm /my-work chụp lại 6, đã kiểm đảo ngược).
- [x] Bấm thử Playwright: GVCN (xử lý, bỏ hết, Thôi, lưu + Hoàn tác), Head (Trả lại), GV bị trả lại; GV / TVV không mở được việc Xử lý của người khác. Ảnh `anhVpB/`, cặp `capVpB/` (scratchpad, không commit). khop-khac: mục PR 2 của `khop-khac-vi-pham.md`.
- [x] impeccable audit: sửa focus khi đổi chế độ xử lý, `aria-live` số đưa vào, lưới 375 lấn lề phải. ponytail-review gọn.
- [ ] check (xin lượt PTA) → PR base main.
- [x] PR 2 merge (#2783 → #2784 → #2798, main 016290696).
- [x] Việc riêng (nhánh `claude/vi-pham-da-xem`): gỡ nhóm "Đã xem trong 2 tuần" ở hồ sơ lớp + hồ sơ HV (`daXemCuaSo`, `daXemCho`, dấu ✓ `daXem`, `lsVua` chết ở hồ sơ lớp; `lsVua` hồ sơ HV GIỮ — sáng dòng Nhắc nhở vừa ghi). Mã chết từ N158: `da_ghi_nhan` "Vào lịch sử" chỉ sau ≥ 14 ngày từ lần bỏ ra → luôn ngoài cửa sổ 2 tuần. tsc web · 13 tệp kiểm 887 đạt · 8 kiem-* 0.

## 5. Quyết định PTA 09/12 + điểm mở
- Điểm 2: gỡ 3 nút "Đã xem" ngay PR 1 (ClassYThucCard, StudentYThucSection, LoYThucPanel), ảnh trước | sau gửi PTA, không commit.
- Điểm 3: luật mốc ở mục 2.2. **Chủ SP 08/12 chốt:** bắt buộc theo luật 3 bị bỏ ra + 14 → Lịch sử; vi phạm có người yêu cầu xử lý KHÔNG tự vào Lịch sử. Dấu Đã xem cũ = một lần bỏ ra (đã làm).
- Điểm 4: Khôi phục có cột + API + Hoàn tác ở PR 1; nút Khôi phục + nhóm gập "Đã vào lịch sử" vẽ ở PR 2 theo mockup.
- **Câu (b) — chủ SP 08/12 chốt (XM-B3):** việc chính vi phạm chỉ sinh khi đủ ngưỡng bắt buộc; dưới ngưỡng chỉ chuông — đúng hiện hành (`giaoViec.ts` `docViec`, `mywork.ts` ~2125), không đổi mã.
- **Dấu "Đã xem" cũ (PTA 09/12, đã làm):** `ghi_nhan_luc` cũ = một lần bỏ ra (Lịch sử từ ghi_nhan_luc + 14; `boRaTu`, không migrate; Khôi phục bỏ qua dấu cũ). Bản chép 02/12, tính 08/12:
  TRƯỚC Mới 176 · Vào lịch sử 23 · Quá hạn 33 (133 vi phạm / 97 em có dấu thành Mới) → SAU Mới 72 · Vào lịch sử 127 · Quá hạn 33 (còn 29 vi phạm / 26 em có dấu xem < 14 ngày ở Mới).
- **N159 (plan.md dòng N159) — PR riêng SAU PR 1, máy chủ trước:** (1) trả lại một vi phạm: Sửa lại đủ trường + thêm / bỏ tệp (`guiLai` nhận tệp) · (2) trả lại cả lần: Giữ nguyên + lý do ≥ 8; Sửa lại tại chỗ (`suaViPhamXuLy` / `suaTepBo` / `suaXuLy`; đổi bậc đi đường Đề xuất) · (3) lần đã xử lý có Sửa + thêm vi phạm mới · (4) TVV đã báo PH → việc "Báo PH bổ sung" chỉ gồm vi phạm thêm; chưa báo → hiện ngay, giữ hạn; bỏ vi phạm ra → chỉ lịch sử + chuông · (5) đang chờ Head: Head đọc trực tiếp bản mới · (6) GVBM ghi vi phạm lúc lần xử lý đang đi → vào cụm + chuông GVCN, không tự thêm; sau lưu báo "1 vi phạm mới đang chờ" · (7) 409 khi `updated_at` lệch · (8) lịch sử + Hoàn tác. Phép kiểm mục 1–7. Trước N159 KHÔNG đổi trả lại / `guiLai` / `suaViPhamXuLy` / `thuHoi`.
- **[XM] vi phạm ghi lúc panel Xử lý đang mở** (code-review): GVBM ghi W sau lúc GVCN mở panel, GVCN lưu không có W → W bị tính "bỏ ra", 14 ngày sau vào Lịch sử dù GVCN chưa thấy (trái tinh thần N159 mục 6). Sửa cần mốc lúc mở panel (web gửi) — để N159 / PTA chốt.
