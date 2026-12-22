# Kế hoạch Đợt 10 · Nhắc việc, hạn có giờ, hạn mới, Admin nhập hộ, hạn chuyển lớp, Head không duyệt, chữ "Đã huỷ", tên mức vi phạm, Tuần bắt đầu LT, hai điểm màn Công việc

> **Cho session code:** làm theo skill `superpowers:executing-plans`, đánh dấu ô `- [ ]`. **Chỉ bắt đầu khi đợt Công việc mới VÀ đợt Final + MT0 đã merge** (cùng sửa `index.css`, `NhacViec.tsx`, `hanMacDinh.ts`, `chuyenLop.ts`, `schedule.ts`, `ChuyenLopPanel.tsx`); nền là `origin/main` mới nhất.

**Mục tiêu:** đưa vào web mười ý chủ SP nêu 22/12, kèm một lỗi cũ (Việc 8). **Chia hai phiên chạy cùng lúc (N356):** mỗi phiên một worktree, một nhánh, một lượt bấm thử, một check, một PR.

**Model:** Opus 5.6 · high. Phương án B: Sonnet 5.6 · high. Skill: gọi `thiet-ke` đầu tiên (K15, đang ở bước 5 dựng vì mockup đã duyệt), `karpathy-guidelines`, `ponytail` (full cho máy chủ, lite cho giao diện), `impeccable`, `kiem.mjs --tu 1280 --bo 63,19`, `unslop` polish.

**Nguồn:**
- `plan.md` N324 (Admin nhập hộ), N325 (hạn mới), N326 (hạn có giờ), N327 (Nhắc việc), N333 (hạn chuyển lớp), N334 (Head không duyệt), N342 (chữ "Đã huỷ"), N346 (tên mức vi phạm), N351 (đổi Tuần bắt đầu: chọn "Dời MT theo" hay "Không dời"), N353 (hai điểm màn Công việc); N234 ④, N209 4.1, N246, N2, N301, N91, N147, N73 ③, N20, N170, N179 ①, N146, N157, N226, L30.
- Thiết kế đã duyệt: `thiet-ke.md` cùng thư mục. Mockup ĐÃ DUYỆT: `thiet-ke/v51/nhac-viec-han.html` (`?k=2` cả màn, **Cách 2** · `?k=3` vai và trạng thái · `?k=4` hạn có giờ).
- Việc 5: `han-chuyen-lop.md` cùng thư mục. Việc 6: `../2026-12-22-head-khong-duyet/thiet-ke.md`. Cả hai chủ SP duyệt 22/12 khuya.
- Số dòng dưới đây theo `f0afb15b1` (Việc 7, 8 theo `65763326b`, Việc 10 theo `cdab8b36e`); các đợt trước đã sửa nên có thể lệch, tìm theo tên hàm.

> **23/12: hai đợt trên đã gộp (#3244, #3247), bắt đầu được.** Số dòng đã dò lại ở `5105c318b`; lệch thì tìm theo tên hàm. Final + MT0 thêm khoá hạn `cham_final_len_ft` (chấm Final lớp có HV lên FT): không thuộc bảy ô của N325, giữ nguyên.

## Chia hai phiên (N356, chủ SP 23/12)

| | Phiên A · Hạn và nhắc việc | Phiên B · Điểm, vi phạm, lịch MT |
|---|---|---|
| Việc, theo thứ tự | 1 → 2 → 3 → 5 → 6 | 9 → 7 → 8 → 4 → 10 → 11 |
| Vì sao thứ tự đó | 3 cần giờ của 2; 6 cần khoá `tu_duyet_tu` của 1 và hạn của 5 | 9 đổi chữ ở khoảng 45 tệp phép kiểm, làm đầu, commit riêng |
| Migrate | `prDot10Han`, bảng `viec_han_gio` | không |
| Rà sâu trước khi mở PR | `/code-review high` Việc 1, 2, 5, 6 · `/security-review` Việc 6 | `/code-review high` Việc 4, 10 |
| Bấm thử (số bước ở cuối tệp) | 1–7, 9–13 | 8, 14–18 |
| Ảnh gửi PTA | Nhắc việc, ô chọn giờ, bảng Công việc có giờ, panel Chuyển lớp có hạn, hai thẻ Chờ duyệt | tên mức vi phạm, ô "Đã huỷ", hộp dời MT, Yêu cầu của tôi, dòng "MT sau ngày thi" |
| Tài liệu của phiên | `ban-giao-dot-10a.md`, `khop-khac-dot-10a.md` | `ban-giao-dot-10b.md`, `khop-khac-dot-10b.md` |

**Hai phiên cùng sửa các tệp này, ở hàm khác nhau.** Chỉ sửa đúng hàm của việc mình, không dọn hay đổi tên phần còn lại:

| Tệp | Phiên A | Phiên B |
|---|---|---|
| `DanhSachViec.tsx` `HanA` | thêm giờ dưới ngày (Việc 2) | bỏ nhánh `mt-thi:` (Việc 11 ②) |
| `YeuCauCuaToi.tsx`, `TheYeuCau.tsx` | dòng nói trước, nhãn "Tự duyệt" (Việc 6) | bỏ `gon`, nối `onO` (Việc 11 ①) |
| `yeuCau.ts` | `quetThat`, `chotYeuCau` (Việc 6) | `demYeuCau`, `dongYeuCauCuaToi` (Việc 11 ①) |
| `baoPhTvv.ts`, `giaoViec.ts` | hạn theo loại, hạn có giờ (Việc 1, 2, 5) | nhãn bậc cũ (Việc 9) |
| `schedule.ts` | dời tuần Final, ~805 (Việc 5) | lõi xếp MT và khai giảng, ~880 (Việc 10) |
| `lenhChuyen.ts`, `chuyenLop.ts`, `ChuyenLopPanel.tsx` | hạn chuyển lớp (Việc 5) | không sửa |
| `mywork.ts`, `theoDoiViec.ts`, `quyCheYThuc.ts`, `shared/huongDan`, `shared/i18n/en`, `tocDoDuong.ts`, `run.ts` | dòng của việc mình | dòng của việc mình |

- **Gộp:** phiên nào được duyệt trước thì gộp trước. Phiên sau gộp `origin/main`, giữ đủ phần của cả hai, chạy lại check đầy đủ rồi mới xin gộp. Phiên A không tự viết tên mức vi phạm; lấy từ `shared/domain/yThuc.ts` để phép quét `Dot10-9` vẫn đạt sau khi gộp.
- **Check:** không chạy hai check cùng lúc khi RAM trống dưới 2 GB (K20); PTA xếp lượt.
- **Skill:** `thiet-ke`, `impeccable`, `kiem.mjs`, `unslop` chỉ gọi khi tới phần web của Việc 2, 3 (A) và Việc 7, 9, 10, 11 (B). Phần máy chủ không gọi.

## Ràng buộc
- **Việc đang mở giữ hạn cũ.** Lời chủ SP 22/12 khuya: "những hạn cũ cứ để như cũ, chỉ có công việc mới thì cập nhật hạn mặc định mới". Không dòng nào đang mở được đổi hạn vì lên bản. **Ngày áp dụng** của cả đợt = 00:00 giờ VN ngày hôm sau ngày lên bản (Việc 1 và Việc 6 dùng chung một mốc).
- Mặc định của hạn vẫn là hết ngày và không hiện giờ. Không thêm điều kiện chặn (K1, K3).
- Hình ảnh theo mockup sát, giữ mọi thao tác cũ (K11). `khop-khac-dot-10a.md` / `khop-khac-dot-10b.md` có bảng thao tác TRƯỚC → SAU.
- Giờ là giờ VN, theo đồng hồ nghiệp vụ (`nowNghiepVu`), không lấy giờ UTC.

## Việc 1 · Hạn mới, chỉ áp việc mới (N325)
**Cách làm:** cơ chế "Hạn mặc định có phiên bản" đã sẵn: mỗi việc tra bản có hiệu lực tại ngày sinh của chính nó (`hanTai(ma, moc)`, `shared/domain/hanMacDinh.ts`). Tách các hạn đang dùng chung thành khoá riêng với giá trị gốc bằng số hiện nay, rồi migrate chèn MỘT bản mới. Không cần mốc `demo_config`, không sửa dòng việc nào.

- [ ] **Khoá trong `HAN_MAC_DINH_GOC`** (gốc = số hiện nay, KHÔNG đổi số gốc):

| Khoá | Gốc | Bản mới | Dùng cho |
|---|---|---|---|
| `xu_ly_vi_pham.ngay` | 5 | **3** | Xử lý vi phạm |
| `bao_ph_vi_pham.ngay` | 5 | **3** | Trao đổi với PH: loại `vi_pham`, `nhac_nho` |
| `bao_ph_khac.ngay` (mới) | 5 | 5 | Trao đổi với PH: mọi loại khác của `loaiBaoPh` |
| `ql_duyet_pa.ngay` | 5 | **3** | Head trả lời Chờ duyệt (cả tab) |
| `xep_lich_vi_pham.ngay` (mới) | 5 | **3** | Xếp lịch họp, nguồn vi phạm |
| `sos_chinh.ngay` (mới) | 5 | **7** | Phối hợp SOS, việc chính |
| `ghi_kq_pa.thu` (trường mới) | 3 | **5** | Kết quả PA: hết thứ Ba → hết thứ Năm |

  Thêm `TEN_HAN`, dòng ở `HanMacDinhAdmin.tsx` (~24–40), chữ "hết T3" của `ghi_kq_pa` đọc từ `thu`. `tra_lai_vi_pham` đã là 3.
- [ ] **Báo PH theo loại** (`shared/domain/baoPhTvv.ts`): một hàm `khoaHanBaoPh(loai: LoaiBaoPh)` trả `'bao_ph_vi_pham' | 'bao_ph_khac'`; truyền loại vào `ngayCongBaoPh`, `hanBaoPh`, `ngayCongLucSinh`, `hanBaoPhHieuLuc`. `ngayCongBaoPhLonNhat` lấy số lớn nhất của cả hai khoá qua mọi bản. Để tham số loại **bắt buộc**, trình biên dịch sẽ chỉ ra mọi nơi gọi (khoảng 25, gồm web `LoYThucPanel.tsx:329`, `XacNhanXuLyPanel.tsx:698`). Nơi gọi chưa có loại thì đọc bằng `LOAI_BP_SQL` trong câu sẵn có, không thêm câu.
- [ ] **Kết quả PA** (`shared/domain/week.ts`): `hanKyGhiKetQua` và `hanKe` thay "+1" / "−1 ngày" cố định bằng `thu − 2`, tra theo ngày BẮT ĐẦU PA như chu kỳ hiện nay. PA bắt đầu trước ngày áp dụng giữ thứ Ba tới hết PA. Rà `congViec.ts:47`, `metrics.ts:584–602`, `hanChuyenLop.ts:71, 284–319`, chữ `mywork.ts:415`. Hai "thứ Ba" khác KHÔNG đổi: GV cũ ghi kết quả cuối (N71, `hanGvCuTuNgayChuyen`) và Báo cáo PH (`baoCaoPh.ts:212`).
- [ ] **Xếp lịch họp vi phạm** (`hanPhanMeeting`, `shared/domain/sos.ts`): thêm tham số nguồn (vi phạm = `meeting_phan.phoi_hop_id IS NULL`, có `xu_ly_id`); `phan === 'xep_lich'` và nguồn vi phạm → `hanTai('xep_lich_vi_pham', ngày tạo)`. Kết quả họp và mọi họp SOS giữ như nay. Nơi gọi: `giaoViec.ts` (5 chỗ), `deNghiBo.ts:95`, `tuyen.ts:458`, `viecDaXong.ts:272`.
- [ ] **SOS việc chính** (`hanSos`, `sos.ts`): `hanTai('sos_chinh', ngày lên SOS)`; nhánh `cu` giữ nguyên. Việc con giữ `HAN_SOS_CON_NGAY = 5`. `hanViecLonNhat` cộng khoá này qua mọi bản để cửa sổ đọc không sót.
- [ ] **Chữ:** "Quá 5 ngày Head chưa duyệt — giữ quyết định GVCN" (`yeuCauDuyet.ts:37`) bỏ số: "Quá hạn Head chưa duyệt — giữ quyết định GVCN". `yeuCau.ts:171` so đúng chuỗi này, thẻ cũ đang lưu câu cũ: phải nhận **cả hai câu**. Mã chèn `{han:bao_ph_vi_pham}` nói về loại khác đổi sang `{han:bao_ph_khac}`: `quyCheYThuc.ts:11`, `TinhHinh.tsx:248`, `huongDan/tvv.ts:50, 598`, `i18n/en/hdV3c.ts:179`, `n108.ts:16`, `pr73.ts:37`, `hd3Tvv.ts:73, 83`; đọc từng câu rồi quyết. Tìm thêm "5 ngày", "thứ Ba", "T3" viết cứng trong Hướng dẫn và câu gợi ý nhóm việc.
- [ ] **Migrate `prDot10Han`** (chạy lặp được): lấy bản `han_mac_dinh` đang dùng (chưa có thì bản gốc), chỉ đổi bảy ô ở bảng trên, chèn thành bản mới trong `cau_hinh_phien_ban`. Ô Quản trị đã tự sửa khác gốc thì **giữ số của Quản trị**. `tao_luc` = 00:00 giờ VN **ngày hôm sau** ngày lên bản: bản tra theo ngày, nên việc sinh trong chính ngày lên bản cũng giữ hạn cũ.
- [ ] Phép kiểm `Dot10-1`: với mỗi khoá, việc sinh trước ngày áp dụng ra hạn cũ, từ ngày đó ra hạn mới; Trao đổi với PH về kết quả Test vẫn 5; họp SOS vẫn 5, họp vi phạm 3; việc con SOS vẫn 5; PA cũ thứ Ba, PA mới thứ Năm, ghi sớm / muộn / bù kỳ đều đúng; Quản trị đã đổi `xu_ly_vi_pham` thành 4 thì giữ 4; migrate chạy hai lần chỉ một bản.
- [ ] Trên bản chép (K22): xuất (khoá việc, hạn) của **mọi việc đang mở** trước và sau migrate, hai danh sách phải trùng nhau; số việc Muộn theo vai trước = sau. Ghi vào mô tả PR. **Commit.**

## Việc 2 · Hạn có giờ (N326)
- [ ] **Bảng mới** `viec_han_gio (loai, ref_id, ngay, gio, boi, luc)`, khoá chính `(loai, ref_id)`; `loai` như `viec_han_lan` cộng `van_hanh` (việc giao tay `tasks`). `viec_han_lan` thêm `gio_cu`, `gio_moi`. Mẫu migrate: `prDot3ViecKhoa.ts`.
  Giờ **chỉ có tác dụng khi `ngay` trùng hạn hiện tại của việc**. Nhờ vậy khoảng 30 chỗ đang ghi hạn (mở lại, chuyển lớp, học tiếp, gia hạn…) không phải sửa: hạn đổi ngày thì giờ cũ tự thôi.
- [ ] **Máy chủ:** một hàm đọc `gioHan(loai, id, han)` và một hàm ghi `datGioHan(...)` trong cùng giao dịch với đường sửa hạn. Đường nhận giờ (tuỳ chọn, `HH:MM`, kiểm chặt; không gửi = hết ngày): `suaHan` (`giaoViec.ts` ~1484), sửa hạn phần tuyến (~406), tạo và sửa việc giao tay (`mgmttasks.ts`), việc con, gia hạn nhiều việc, `deNghiHan.ts` (giờ nằm trong `duLieu` của thẻ, Head duyệt thì áp cả giờ), hạn Trao đổi với PH (`baoPhTvv.ts:1073`), việc chính SOS (`sosCha.ts:375`). "Về mặc định" và "Bỏ hạn" xoá dòng giờ. Xoá việc thì xoá dòng giờ.
- [ ] **So trùng khi hai người cùng sửa:** `hanCu` hiện so theo ngày; thêm `gioCu`, lệch thì báo như nay. Lịch sử và Hoàn tác trả đúng cả ngày lẫn giờ.
- [ ] **Quá hạn:** một hàm dùng chung ở `shared/domain/hienThiNgay.ts`: `daQuaHan(han, gio, homNay, gioNay)`. Hai bản `urgencyOf` (`mywork.ts:506`, `giaoViec.ts:2681`) gộp về hàm này; `mucHan`, `quaHanBaoPh`, `mgmttasks.ts:627, 657, 955, 973, 1647`, `theoDoiViec.ts:483`, `tongQuan.ts:103–112` nhận giờ khi việc có giờ. Hạn hôm nay 14:00: tới 14:00 là "hôm nay", từ 14:01 là Muộn.
- [ ] **Đúng hạn / trễ** (`viecDaXong.ts`, sổ nghĩa vụ): xong đúng ngày hạn mà việc có giờ thì so giờ xong. Nguồn chỉ có ngày xong thì tính như nay.
- [ ] Web chỉ có ngày nghiệp vụ (`session.demoDate`), chưa có giờ: `useNgayNghiepVu` thêm `gioNay` = giờ VN lúc này; ngày nghiệp vụ khác ngày thật (bản thử) thì coi như đầu ngày. Khung đang mở qua giờ hạn: tính lại khi mở khung hoặc khi danh sách tải lại, không đặt đồng hồ chạy ngầm.
- [ ] `/my-work` trả `gio` trên dòng có giờ. Đọc bảng giờ bằng MỘT câu cho cả lần tải.
- [ ] **Web:** ô chọn theo mockup `?k=4`, làm ở mẫu dùng chung `DongHan.tsx` + `LichNho.tsx` + `ONgay.tsx` rồi các nơi khác dùng lại: `KhoiGiaoViec`, `MucViecCon`, `PanelViecNhap`, `KhoiViecChinh`, `HopGiaHan`, `MgmtTasksPage`, đề nghị hạn mới. Chọn ngày lưu ngay, lịch còn mở để chọn giờ; chọn giờ thì lưu và đóng; gõ được mọi phút; "✓ Đã lưu · Hoàn tác". Ô ngày KHÔNG phải hạn (ngày thi, ngày sinh) không có giờ.
- [ ] Hiện giờ một dòng dưới ngày, chữ mờ, chỉ khi có giờ: panel việc, bảng Công việc, bảng việc con, Đang theo dõi, Nhắc việc. Không làm cao dòng của việc không có giờ.
- [ ] Phép kiểm `Dot10-2`: 13:59 / 14:00 / 14:01 giờ VN; việc không giờ hết 23:59 như nay; đổi ngày bằng đường không biết giờ (chuyển lớp, mở lại) thì giờ cũ không hiện; giờ sai dạng bị từ chối; Hoàn tác; hai người cùng sửa; đề nghị hạn mới có giờ. **Commit.**

## Việc 3 · Khung Nhắc việc, Cách 2 (N327)
- [ ] **Chia mục** (`shared/domain/chuong.ts`): `chiaNhacViec(ds, homNay, gioNay)` trả `{ nay, muon, toi, n }`, giữ bộ lọc "việc của mình" đang có.
  `muon` = đã quá hạn (kể cả qua giờ) · `nay` = hạn hôm nay chưa qua giờ · `toi` = hạn từ mai tới hết ngày thứ 7 kể từ hôm nay, cộng việc Khẩn hoặc bị trả lại có hạn xa hơn hoặc không hạn · `n` = `nay` + `muon` (số trên nút).
- [ ] **Gom** (cùng tệp): `gomNhacViec(ds)` trả các nhóm theo loại việc. Loại có hạn sớm nhất đứng trước; trong loại: hạn sớm trước, cùng hạn thì Khẩn trước. Không cắt bớt.
- [ ] **Tab:** Quan trọng = ba mục có đầu mục dính và số: **Hôm nay → Muộn → Sắp tới**; mục rỗng thì ẩn. Tab Hôm nay, Muộn = đúng mục đó. Mở khung luôn vào Quan trọng. Trống cả ba thì câu trống như mockup `?k=3`.
- [ ] **Dòng** (`NhacViec.tsx`, `.nv-*` ở `index.css`): tên loại viết một lần làm đầu nhóm (`NHAN_LOAI_VIEC`); mỗi lớp một dòng gồm bốn cột: lớp · HV · kỹ năng · hạn. Bỏ câu PA dài, bỏ mã lớp và số HV ghép trong tên.
  - Trao đổi với PH ghi rõ về việc gì (kết quả Test / vi phạm / …) theo `loaiBaoPh`, mỗi loại một nhóm.
  - Việc giao tay: tên người giao gõ đứng ở chỗ lớp + HV, dài thì "…", rê chuột thấy đủ.
  - Một HV thì tên, nhiều HV thì "4 HV", rê chuột thấy tên các em.
  - Hạn: đỏ muộn; vàng khi hạn trong 3 ngày (hôm nay + 2 ngày tới, `laGanHan`, N349), nên mục Sắp tới có dòng vàng; xa hơn màu thường; giờ mờ dưới ngày. Số ở đầu mục Sắp tới vàng khi mục có dòng vàng. Khung đang chạy đã tô theo `laGanHan`: giữ, không làm mất. Mục Hôm nay ghi ngày một lần ở đầu mục, dòng chỉ hiện giờ nếu có.
- [ ] **Giữ:** không thêm request; bấm dòng mở panel tại chỗ, khung sang trái; "✓ Xong" giữ chỗ và không đếm; "Chờ bạn duyệt" (Head); pop-up tin mới; phím mũi tên, Tab, Esc; "Mở Công việc ›". Không chữ "còn n ngày".
- [ ] Phép kiểm `Dot10-3`: màu hạn ở ngày thứ 3 (vàng) và ngày thứ 4 (thường); muộn / hôm nay / ngày thứ 7 / ngày thứ 8 / không hạn / Khẩn hạn xa / bị trả lại không hạn / hạn hôm nay đã qua giờ; số ở tab = số ở đầu mục = số dòng; số trên nút. **Commit.**

## Việc 4 · Admin nhập hộ (N324)
- [ ] Báo cáo PH: thêm `office_admin` vào `VAI_VIET_HO` (`server/src/classes/baoCaoPh.ts:26`), đúng chi nhánh của Admin. `vietHo` còn được dùng ở `ghiDe.ts:100–101`, `theoDoiViec.ts:82`, `mywork.ts:2657`: kiểm từng chỗ để Admin **chỉ có thêm quyền viết**, không có thêm việc, chuông, số đếm (N234 ④).
- [ ] Từ panel Theo dõi Báo cáo PH (`PanelTheoDoiBc.tsx`, bảng phần × HV của một lớp), Admin bấm ô là viết được ngay: dùng lại ô viết của `TabBaoCaoPh.tsx`, không panel lồng panel. Viết xong quay về đúng lớp, đúng chỗ cuộn, số thiếu giảm.
- [ ] Mini Test: thêm Admin chi nhánh vào `quyenGhiMiniTest` (`server/src/normal/cuoiKhoa.ts:851`); màn đang hiện ô Mini Test cho Head thì hiện cho Admin.
- [ ] MT, MT0, Progress, Final, S chéo: Admin đã nhập được. Chỉ viết phép kiểm cho cả năm, không sửa code nếu xanh.
- [ ] Lịch sử ghi tên Admin; việc của GV đóng như GV tự làm. Phép kiểm `Dot10-4`: Admin viết, sửa Báo cáo PH và Mini Test ở chi nhánh mình; chi nhánh khác bị từ chối; `/my-work` và chuông của Admin trước = sau. **Commit.**

## Việc 5 · Hạn chuyển lớp theo tuần vào lớp (N333)
**Mốc:** Chủ nhật trước tuần HV vào lớp, không sớm hơn hôm nay. Mọi hạn ở đây được **lưu lúc sinh việc**, nên việc đang mở tự giữ hạn cũ, không cần migrate. Chỉ tính lại khi có người đổi tuần, đổi lớp sau khi lên bản.

- [ ] **Hàm chung** `hanTruocTuanVao(tuanVao, homNay)` ở `shared/domain/baoPhTvv.ts`, cạnh `hanChuNhat`: thứ Hai của `tuanVao` trừ 1 ngày; sớm hơn `homNay` thì lấy `homNay`. KHÔNG sửa `hanChuNhat` (`tuyenLe.ts:73`, `kyVong.ts:502` cũng dùng).
- [ ] **TVV** (`dongBoBaoPh`, `lienPhongBan.ts` ~239): bỏ biến `han` chung cho cả lô, tính **theo từng lệnh**:
  - việc mới và "Báo lại · Chuyển lớp": mốc mới; mẫu `'huy'` giữ `hanChuNhat(homNay)`.
  - mở lại: mốc mới, thay `MAX(han, …)`.
  - đổi tuần / đổi lớp khi việc còn mở (`mau`): ghi cả `lenh_mau` lẫn `han` mới. Chỉ khi mẫu thật sự đổi.
  - gộp vào Kết quả Final (`gop`): `han` = mốc mới, thay `MAX`.
  - `gopFinalVaoChuyenLop`: hôm nay còn trong hạn của việc chuyển lớp thì gộp và giữ hạn đó; đã qua thì trả `null` để Final thành việc riêng.
  - `han_chon` (hạn người dùng chọn) không đụng.
- [ ] **BPXL** (`viec_nhan_tin`): `taoViec` nhận tham số `han`. Một việc gom nhiều HV thì lấy mốc **sớm nhất** của các HV còn trong bảng. HV thêm vào, đổi tuần, rời bảng thì tính lại `han` của việc còn mở, một câu cho cả lô. Việc sinh trước khi lên bản chỉ tính lại khi có một trong ba thay đổi đó.
- [ ] **Bàn giao:** `hanBanGiaoLenh` (`shared/domain/chuyenLop.ts:102`) thêm `tuanVao`, `homNay`: "Từ tuần …" → mốc mới (kể cả Cuối khoá lớp thường, bỏ phần lấy muộn hơn với tuần Final); "Ngay hôm nay" → như nay. Nơi gọi:
  - `lenhChuyen.ts:136`: một hạn cho cả lô → theo từng dòng.
  - Câu ghi lệnh (~243): `COALESCE(hạn cũ, hạn mới)` làm đổi tuần không dời hạn. Sửa: tuần đổi và `xac_nhan_luc` trống thì lấy hạn mới, còn lại giữ như nay.
  - `schedule.ts` ~805 (dời tuần Final): tính theo `tuan_bat_dau` của lệnh, không theo ngày ra lệnh.
  - `viecHocVien.ts:251`: đường lùi cho lệnh cũ không có hạn, giữ.
- [ ] **Đổi GV từ tuần sau:** `hanViecBanGiaoGv` (`phanCongGv.ts:83`) khi hiệu lực sau hôm nay → `hanTruocTuanVao(hieuLuc, homNay)`; đổi ngay thì vẫn 5 ngày. `sinhNhanTinDoiGv`: hiệu lực sớm nhất trong các cặp của lớp; đổi ngay thì `hanChuNhat`.
- [ ] **Head duyệt Đề xuất chuyển lớp:** `han_duyet` lúc gửi = sớm hơn trong hai mốc: 3 ngày (Việc 1) và mốc mới theo tuần GVCN chọn. Chưa chọn tuần hoặc "Ngay hôm nay" thì 3 ngày. GVCN sửa tuần của thẻ còn chờ (`khiSua`) thì tính lại.
- [ ] **Xem trước trong panel Chuyển lớp:** `seGiaoChuyenLop` (~441) đang trả hạn theo hôm nay. Web tính bằng hàm chung theo tuần đang chọn, đổi tuần là số đổi ngay, **không thêm request**. Cùng cách ở `ChuyenLopPanel.tsx:63, 219, 415, 519` và `HopLuuPhanCong.tsx:174, 224`.
- [ ] **Chữ:** `mywork.ts:441, 457`, `hanMacDinh.ts:39, 111`, `HanMacDinhAdmin.tsx:33–35`, tìm thêm "Chủ nhật tuần ra lệnh" trong `shared/huongDan`, `shared/i18n/en`. Một câu: "Hạn: Chủ nhật trước tuần HV vào lớp."
- [ ] Phép kiểm `Dot10-5`, ra lệnh thứ Tư 30/12/2026 trừ khi ghi khác:
  - vào T2 11/01 → TVV, bàn giao, BPXL đều CN 10/01; đổi sang T2 18/01 → cả ba 17/01; đổi về T2 04/01 → 03/01.
  - ra lệnh T7 02/01 vào T2 04/01 → 03/01; ra lệnh CN 03/01 → chính ngày đó.
  - hai HV cùng lô vào 04/01 và 18/01 → việc BPXL 03/01; HV thứ nhất bị huỷ → 17/01.
  - Final có điểm 08/01 → gộp, hạn 10/01; có điểm 12/01 → việc riêng.
  - "Ngay hôm nay", huỷ sau khi đã báo, hạn đã tự chọn, bàn giao đã xác nhận: như trước.
  - Sửa theo luật mới: `prLpb0`, `prCt`, `prOv13l`, `prOv3b`, `prOv11d`, `prPhanCongGv`, `prSuaLichLop`, `prBanGiaoDot`, `prQtv2Han`, `prTuyenLe`. Mỗi chỗ sửa ghi một dòng lý do trong mô tả PR. **Commit.**

## Việc 6 · Head không duyệt thì làm theo người gửi (N334)
**Cách làm:** quá hạn thì web đi **đúng đường Duyệt đang có** (`voiGhiDao` + `khiDuyet` + `chotYeuCau('duyet')`), người duyệt để trống, lý do "Tự duyệt vì quá hạn". Nhờ vậy lịch sử, Huỷ quyết định và Hoàn tác dùng lại nguyên, không viết đường thứ hai.

- [ ] **Loại nào tự duyệt:** thêm cờ `tuDuyetKhiHet: true` vào định nghĩa loại ở `loaiYeuCau.ts`: `de_xuat_pa`, `khong_theo_doi`, `xin_xoa`, `sua_thong_tin`, `de_xuat_chuyen_lop`, `doi_han`, `bo_phoi_hop`. Giữ nguyên `y_thuc`, `sua_khai_bac`, `giu_pa_gv` (đã theo người gửi), `lich_thi`, `xin_y_kien`, đăng ký tài khoản.
- [ ] **Chỉ thẻ gửi từ ngày áp dụng:** `prDot10Han` ghi khoá `demo_config` `tu_duyet_tu`. Không có khoá thì KHÔNG tự duyệt thẻ nào. Thẻ gửi trước đó như cũ, kể cả Đề nghị bỏ (hết hạn thì việc chạy lại).
- [ ] **Quét** (`quetThat`, `yeuCau.ts:208`): sau bước đóng thẻ hết ý nghĩa, lấy thẻ quá hạn của các loại trên, tối đa 20 thẻ một lượt. **Mỗi thẻ một giao dịch riêng**, đọc lại thẻ còn `cho` ngay trong giao dịch (Head bấm cùng lúc thì bỏ qua). Mẫu: `quetYThucHetHan` (`yThuc/xuLy.ts` ~2043).
- [ ] **Chạy bằng vai nào:** một `Principal` hệ thống dựng tại chỗ: `userId: null`, tên "Hệ thống", đúng một grant ở chi nhánh của thẻ với đúng các quyền mà `khiDuyet` của loại đó kiểm. Chỉ sống trong lần gọi, không lưu, không đi qua đường API. Tiền lệ: `nguoiLam(…, { heThong: true })` (`loTrinh/buocTiep.ts:374`). Kiểu `userId` đang là số: mở thành `number | null` ở đúng các hàm nhận vai này, không dùng số 0 (hỏng khoá ngoại).
  Hàm phải nhận người làm trống: `respondToPlan`, `apDungDoiPa`, `apDungXinXoa` (tự gọi `chotYeuCau` trước khi xoá), `apDungKhongTheoDoi` (`closed_by`, `actor_user_id`), `apDungDeXuatChuyenLop` → `raLenh` (`nguoi_ra_lenh`: cột bắt buộc thì ghi **người gửi**), `apDungDeNghiHan`, `apDungDeNghiBo`. Cột nào không cho trống thì ghi người gửi, lịch sử vẫn ghi "Hệ thống · Tự duyệt vì quá hạn".
- [ ] **Đề xuất chuyển lớp:** truyền `lopDichId`, `tuan`, `resetBac` đã lưu trong thẻ, không để hàm tự đoán. Lệnh sinh ra có đủ bàn giao, báo PH, Nhận thông tin như Head bấm (hạn theo Việc 5).
- [ ] **Đổi hạn việc giao tay:** người trả lời là **người giao** (N226), không phải Head. Áp cùng cách; câu chữ ghi "Người giao".
- [ ] **Đề nghị bỏ** (sửa N170, N179 ①): hết hạn thì bỏ việc, thay `khiHetHan: chayLaiSauDung`. Từ chối, rút vẫn chạy lại như nay. `chotYeuCau` thôi coi hết hạn là bị từ chối. Câu "quá … chưa duyệt: chạy lại" trên thẻ đổi theo dòng nói trước ở dưới.
- [ ] **Không làm được thì thẻ ở lại:** `khiDuyet` ném lỗi luật → huỷ giao dịch của thẻ đó, ghi `loi_tu_duyet` (cột mới của `yeu_cau_duyet`), thẻ vẫn `cho`, báo Head và người gửi **một lần**. Thẻ có `loi_tu_duyet` thì không thử lại; người gửi sửa thẻ thì xoá lỗi và thử lại. Lỗi máy (không phải lỗi luật) thì ghi log và để lượt sau thử lại, không báo người dùng. WL thiếu thư cảnh cáo đi cùng cách hiện lý do.
  Các ca phải ra lý do đọc được: chưa chọn lớp đến · lớp đến đã đóng · sửa thông tin loại "khác" · hạn mới đã qua · Case đủ 3 PA. Đọc các câu lỗi đang có, câu nào nói với Head ("Chọn lớp…") thì viết lại cho người đọc thẻ.
- [ ] **Báo:** người gửi và mọi Head nhận thẻ mỗi người một tin "Đã làm theo yêu cầu, Head chưa trả lời trong hạn · {loại} · {HV}"; bấm vào mở đúng việc, Case hoặc hồ sơ như tin duyệt thường. Người vừa là người gửi vừa là Head nhận một tin.
- [ ] **Nhãn:** thẻ `duyet` không có người duyệt → **"Tự duyệt · quá hạn"** (`nhanTrangThaiYc`, `chuong.ts:160`, `TheYeuCau.tsx:545`). Không trùng "Đã duyệt · tự duyệt" (Head tự duyệt yêu cầu của mình). Thẻ Xử lý vi phạm, Sửa khai bậc, Giữ PA đã tự chốt cũng dùng nhãn này thay "Tự đóng".
- [ ] **Nói trước trên thẻ đang chờ**, ở cả Chờ duyệt của Head và Yêu cầu của tôi: "Head chưa trả lời đến hết {ngày} thì làm theo yêu cầu này". Thẻ có lỗi: "Chưa làm theo được: {lý do}". Không hiện ở loại không tự duyệt và thẻ gửi trước ngày áp dụng.
- [ ] **Huỷ quyết định:** Head huỷ được như thẻ mình duyệt. Riêng Đổi hạn loại khác việc giao tay và Chuyển lớp: như nay (sửa hạn ở việc, huỷ quyết định chuyển). Huỷ xong thẻ về Chờ duyệt đã quá hạn: phải ghi `loi_tu_duyet` = "Head đã huỷ", nếu không lượt quét sau sẽ **tự duyệt lại ngay**.
- [ ] **Chữ:** cả danh sách "Chữ sai phải sửa cùng" ở đặc tả, thêm chú thích `cases.ts:1279`.
- [ ] Phép kiểm `Dot10-6`: mỗi loại trong bảy loại chạy đủ ba ca: hết hạn đúng ngày cuối (chưa duyệt) và hôm sau (đã duyệt, kết quả giống Head bấm) · lỗi luật (thẻ còn, có lý do, đúng một tin) · Head huỷ rồi quét lại (không tự duyệt lại). Thêm: một thẻ lỗi không kéo theo thẻ khác; hai lượt quét cùng lúc ra một kết quả; thẻ gửi trước ngày áp dụng không đổi; không có khoá thì không tự duyệt; người không phải Head không gọi được đường này qua API; Đề nghị bỏ bị từ chối vẫn chạy lại; Xin ý kiến vẫn chờ.
- [ ] Trên bản chép: 7 thẻ đang chờ trước = sau khi quét. **Commit.**

## Việc 7 · "Không dự thi" gọi là "Đã huỷ" (N342)
**Cách làm:** chỉ đổi CHỮ và dáng ô. Dữ liệu `no_show_cu`, mã trạng thái `khong-du-thi`, tên hàm / trường (`khongDuThi`, `boKhongDuThi`), quyền, cách tính SOS, số lần vắng, kết quả: giữ nguyên. Không migrate. Áp cả Mock và lớp thường.

| Chỗ thấy trên màn | Hôm nay | Sau |
|---|---|---|
| Ô ở Nhập điểm (`HopNhapDiem.tsx` `hienO`) | "Vắng" + dòng phụ "không dự thi" | "Đã huỷ" một dòng, dáng `huy` như ô huỷ đang có; rê chuột và trình đọc màn: "Đã huỷ · không thi" |
| Lưới lớp thường, Tập trung một kỹ năng, lượt thường (`LuoiThuong.tsx`, `MotKyNang.tsx` `phu`, `LuotThuongPage.tsx` `tt`, `ScoreEntry.tsx` các chỗ `cell.khongDuThi`) | "Vắng" | "Đã huỷ" (chữ rê chuột như trên) |
| Hồ sơ Mock, dòng kỹ năng (`MockDetailPage.tsx` `nhanTT`) | "Không dự thi" | "Đã huỷ" |
| Kế hoạch Test, tra cứu MT (`oMt.ts` ba chỗ: `dongKn`, nhãn ô, `chipDongKyNang`) | "không dự thi" | "đã huỷ" / "Đã huỷ"; GIỮ kiểu ô `chua-lich`, tông `muted` để không thành việc còn nợ |
| `fasttrack.ts` `noShowText` | "Không dự thi · Tuần {x}" | "Đã huỷ · không thi · Tuần {x}" |
| Câu báo sau khi ghi (`vang.ts` `cauDaGhiVang`) | "Đã ghi Không dự thi · {mon}{em}" | "Đã huỷ {mon}{em}", Hoàn tác như cũ |
| Mục ⋯ của ô đó (`HopNhapDiemHop.tsx`, chỉ nhánh `boKhongDuThi`) | "Bỏ vắng" | "Khôi phục". Ô vắng thường giữ "Bỏ vắng" |
| Câu hệ quả trước khi bấm (`HopThaoTacMt.tsx` `cauHeQua`, `quyCheVanHanh.ts` hai chỗ) | "…ghi Không dự thi…" | "Tuần Test đã qua 2 tuần: ghi Đã huỷ cho {mon}, không dời, không tính lần vắng." · `"-" lúc này = Đã huỷ, không dời` |
| "?" và hướng dẫn (`shared/huongDan/gv.ts`), chữ tiếng Anh (`shared/i18n/en`: `chuThi`, `mtVang`, `quyChe`, `quyCheVanHanh`, `hd3Khung`) | | sửa theo; bỏ khoá không còn ai dùng |

- [ ] Quét chữ máy chủ gửi ra màn (`attempts.ts`, `absence.ts`, `regular.ts`, nhật ký). Chuỗi "Không dự thi" trong `server/src/migrate*` và trong ghi chú đã lưu ở DB **không đổi** (máy so chuỗi cũ).
- [ ] Ô "Đã huỷ" loại này vẫn bấm được để nhập điểm hoặc Khôi phục như hôm nay; dáng `huy` không được khoá ô.
- [ ] Hồ sơ Mock có hai loại "Đã huỷ" cạnh nhau (huỷ tay, huỷ vì vắng 2 lần, và loại này): lý do ở rê chuột phải khác nhau.
- [ ] Phép kiểm `Dot10-7`: gõ "-" ở tuần thi cách 2 tuần (Mock và lớp thường) → ô "Đã huỷ", câu báo "Đã huỷ …", `no_show_cu = 1`, số lần vắng không tăng, tuần không dời, không Case / chuông; Khôi phục → ô chờ điểm; "-" ở tuần gần → vẫn "Vắng → {tuần}" / dời như cũ; quét `shared` + `web/src` không còn chuỗi "Không dự thi" / "không dự thi" ngoài chú thích.
- [ ] Sửa phép kiểm so chữ cũ: `run.ts` (PR-G), `prOv11a`, `prMtVang` MV (câu đang đòi KHÔNG có chữ "huỷ"), `prUiChamTest`, `prChuThi` (danh sách `GIU`). Mỗi chỗ ghi "N342" trong mô tả PR. **Commit.**

## Việc 8 · Chuyển lớp "Ngay hôm nay" từ Học viên & Lớp: panel không được biến mất (K5)
**Lỗi có từ trước, thấy lúc bấm thử Đợt 9.** Học viên & Lớp › ⋯ cuối dòng HV › Chuyển lớp › Ngay hôm nay › Chuyển: panel đóng ngay, không câu báo, không Hoàn tác, không thấy phần bàn giao. Gốc: panel do chính dòng HV vẽ (`MenuEm` ở `DanhSachHvLop.tsx`, `tt.panels`); lưu xong danh sách tải lại, HV rời lớp cũ nên dòng mất và panel mất theo. Hồ sơ lớp không bị vì thao tác nằm ở cấp bảng.
- [ ] Phần vẽ panel lên cấp danh sách: danh sách nhớ "HV đang mở thao tác" (HV + lớp lúc bấm), vẽ một `useThaoTacDongHocVien` theo HV đó; dòng chỉ gọi mở. Hook nhận quyền và mã lớp theo lớp của HV nên lấy từ bản nhớ, không lấy từ dòng đang vẽ. KHÔNG chữa bằng cách hoãn tải lại danh sách.
- [ ] Mọi mục khác trong ⋯ của dòng (Sửa thông tin, Tạm dừng / Thôi học, Lộ trình tiếp theo, Kết quả thi thật) đi cùng đường nên cũng hết lỗi này; thử Thôi học.
- [ ] Phép kiểm `Dot10-8` (quét mã): `MenuEm` không tự vẽ panel. Bấm thử: bước 15. **Commit.**

## Việc 9 · Tên mới của mức xử lý vi phạm (N346)
**Cách làm:** đổi chữ ở MỘT chỗ (`shared/domain/yThuc.ts`), mọi màn theo. `kind` trong DB, khoá API, khoá thống kê (`report_1`, `report_tiep`…), thứ tự bậc, quyền, hạn: giữ nguyên. Không migrate. Loại A (đổi chữ theo mẫu sẵn có), không cần mockup.

| `kind` | Tên hôm nay (đủ · ngắn) | Tên mới, một dạng duy nhất |
|---|---|---|
| `report_1` | Report 1 · RP1 | RP 1.1 |
| `report_2` | Report 2 · RP2 | RP 1.2 |
| `wl_1` | WL 1 · WL1 | WL1 |
| `report_4_meeting` | Report 4 + Meeting CX/GĐCN · RP4+M | RP 2.1 + M |
| `report_5` | Report 5 · RP5 | RP 2.2 |
| `wl_2` | WL 2 · WL2 | WL2 |
| `report_7`, `report_8` | Report 7, 8 · RP7, RP8 | RP 3.1, RP 3.2 |
| `report_N` (N ≥ 9) | Report N · RPN | RP 3.(N − 6): `report_9` = RP 3.3 (chủ SP chốt 22/12) |
| `report_tiep` (thống kê) | Report 7 trở lên | RP 3.1 trở lên |
| `wl_3` (ngoài thang, cần Head) | WL 3 · WL3 | WL3 |

- [ ] `MEASURE_KIND_LABEL`, `nhanLoaiXuLy`, `tenNganBac` ra tên mới (một nguồn, không còn dạng "đủ" và "ngắn"). Tên bậc giống nhau ở bản Việt và Anh.
- [ ] `bacNgan(s)` đổi vai: nhận chuỗi CŨ đã lưu (tin chuông, `viec_bao_ph.nhan`, thẻ duyệt, nhật ký) và trả tên mới: `Report 4 + Meeting …` / `RP4+M` → `RP 2.1 + M`; `Report n` / `RPn` → theo bảng; `WL n` → `WLn`. Gọi lại trên tên mới không đổi ("RP 1.1" không thành "RP 1.1.1"). Số không có trong thang cũ (Report 3, Report 6) để nguyên. KHÔNG áp lên ô chữ người gõ (Mô tả, Kết quả, lý do, tên vi phạm).
- [ ] **Bẫy 1 · `ghiChuNguoiGo` (`baoPhTvv.ts`)** so mô tả đã lưu với tên bậc để biết "máy ghi" hay "người gõ". Đổi tên mà không sửa thì mọi mô tả máy ghi CŨ ("**Report 1** · …") thành chữ người gõ, dòng Mô tả gọn (N313 ①) hỏng. So sau khi đưa cả hai về tên mới.
- [ ] **Bẫy 2 · nhãn cũ đọc thẳng:** máy chủ đọc `viec_bao_ph.nhan` / `v.nhan` ở `giaoViec.ts` (tiêu đề, `bac`), `baoPhTvv.ts` (`nhanCua`, `gopVe`, tin "Nội dung mới"), `dongMacDinh.ts` (`gon`, thay bằng `bacNgan`). Việc cũ "Report 1" gộp cùng việc mới "RP 1.1" phải ra MỘT bậc, không ra "Report 1, RP 1.1".
- [ ] **Bẫy 3 · chỗ cắt chữ:** `DanhSachHvLop.tsx` lấy phần trước " + " làm chip, sẽ mất "+ M": bỏ lệnh cắt. `startsWith('WL')` (tô đỏ) vẫn đúng.
- [ ] **Danh sách viết tay:** `KhaiBacLoPanel.tsx` `NGAN_BAC` và `YThucPhoiHop.tsx` ("Thang (bậc kế)") lấy từ `THANG`. Danh sách ở Phân tích đang SAI luật 02/10 (thiếu Report 5, để WL 3 làm bậc 6): sửa luôn, kèm câu ở `metrics.ts` (hai chỗ "6 = WL 3") và `sotPhanTich.ts`.
- [ ] **Bề ngang:** tên mới dài hơn. Hàng 7 chip khai bậc (`KhaiBacLoPanel`, cột 348 px, điểm gãy 720 px), thanh bước 7 ô (`ThangYThuc`), chip ở dòng Công việc, hồ sơ lớp, đầu hồ sơ HV: đo ở 1440 và 1280, chữ không xuống dòng giữa "RP" và "1.1" (dấu cách không ngắt lúc hiện, chuỗi gốc giữ dấu cách thường), chip không tràn (K9).
- [ ] Chữ hướng dẫn, "?", câu báo lỗi, chữ mẫu trong ô (`shared/huongDan`, `shared/i18n/en`, `xuLy.ts`, `KhaiBacPanel.tsx`), dữ liệu mẫu `yThucSeed.ts`; bỏ khoá dịch không còn ai dùng.
- [ ] Phép kiểm `Dot10-9`: bảng tên từng `kind`; `bacNgan` với từng dạng cũ và gọi hai lần; mô tả máy ghi cũ vẫn là máy ghi; lô có việc cũ + việc mới cùng bậc ra một bậc; quét `shared` + `web/src` + `server/src` không còn "Report n" / "RPn" / "WL n" ngoài chú thích, `bacNgan` và `migrate*`. Sửa phép kiểm so chữ cũ (khoảng 270 dòng ở 45 tệp): đổi chữ mong đợi, không nới điều kiện. **Commit riêng**, đứng ĐẦU đợt để các việc sau viết theo tên mới.

## Việc 10 · Đổi Tuần bắt đầu: chọn "Dời MT theo" hay "Không dời" (N351)
**Lời chủ SP 22/12:** ① "khi thay đổi tuần bắt đầu, không đổi lịch MT nữa nhé, và ghi rõ là tuần bắt đầu LT" ② "Sẽ có lựa chọn là dời theo hoặc không dời và sẽ có một cái thông báo trước khi dời sẽ bị dời MT theo, xong bắt phải đợi 5s mới được bấm dời nhé, các trường hợp dời lẻ cũng nên như vậy". Lời ② thắng.

Khung hình: `thiet-ke/v56/doi-mt-theo.html` (mở tệp là bấm thử được), **chủ SP duyệt 22/12 đêm** (K10): làm sát khung này. Không migrate, không sửa lịch MT đang có (Monbay do lệnh `sua-lich-mt` lo, N348).

**Ba đường đổi tuần:** Sửa thông tin HV (`PATCH /cycles/:id`), Sửa cả lớp (`POST /classes/:id/sua-ca-lop`), Tuần khai giảng lớp FT (`PATCH /classes/:id/progress`). Kế hoạch Test không đổi Tuần bắt đầu.

### Máy chủ
- [ ] **Lõi tính trước, không ghi** (`server/src/classes/schedule.ts`): `YeuCauLichMt` thêm `tuanBd?: string` (tuần giả định, thay tuần đang lưu trong `goiYLo`); `apLichMacDinhLo` thêm `chiXem?: boolean`: chạy đúng phần chọn lượt dời (kể cả giữ lại vì trùng tuần N130, vì đảo thứ tự N239), trả `moved`, dừng trước khối ghi. Khi `chiXem`: so bằng tuần (`tuan_cu` với `weekStart`), không gọi `ensurePeriods`.
- [ ] **Hai hàm dùng chung cho cả ba đường**, đặt cạnh lõi:
  - `mtSeDoi(ds: { cycleId: number; tuanMoi: string }[]): { studentId: number; mt: number; tuanCu: string; tuan: string }[]` = lõi với `chiXem`, `theoMoc`, `khongVeQua`. Rỗng = không MT nào dời.
  - `doiMtTheoTuan(cycleIds: number[], nguoi: number): Map<number, { attemptNo: number; weekStart: string }[]>` = lõi với `theoMoc`, `khongVeQua` theo tuần ĐÃ lưu, một lần gọi cho cả lô; ghi hành trình mỗi HV có MT dời: "MT2, MT3 dời sang W2 OCT, W2 NOV".
  Vì sao không giữ `cauMtSeDoi`: nó tính riêng, không biết lõi giữ lại lượt nào. Chọn "Không dời" rồi đổi tuần về như cũ thì nó vẫn báo "sẽ dời" dù MT đang ở đúng tuần đó. Bỏ `cauMtSeDoi`, `canhBaoMt`, đoạn đọc MT theo lô ở `suaCaLop.ts` (~326–346), trường `lichMt` ở `profile.ts:969`.
- [ ] **Chỉ `doiMt === true` mới dời.** Thiếu, `false`, hay giá trị khác: MT, tuần gốc, `plan_source` y nguyên.
  - `updateCycle` (`cycles.ts` ~471–490): lộ trình đã có tuần thì gọi `doiMtTheoTuan([cycleId])` khi `patch.doiMt === true`; lộ trình đang trống mà điền lần đầu thì `apLichMacDinh(cycleId, p.userId)` không `theoMoc` (xếp MT chưa có tuần, MT đã có tuần đứng yên), không cần `doiMt`. Hành trình ghi mỗi lần đổi tuần đã có: `W2 OCT → W4 OCT` (nay chỉ ghi khi có MT dời).
  - `suaCaLop.ts` (~405): trong vòng lặp gọi `updateCycle` không kèm `doiMt`; hết vòng lặp, `doiMt === true` thì gọi `doiMtTheoTuan` MỘT lần cho mọi lộ trình vừa đổi tuần của lô, cùng giao dịch.
  - `schedule.ts` (~880–893, A7): Tuần bắt đầu của HV vẫn theo khai giảng mới; `doiMtTheoTuan(cys)` chỉ khi `input.doiMt === true`. `hvDoiMt` = số HV có MT dời thật.
- [ ] **Xem trước:** `GET /cycles/:id/mt-se-doi?startWeek=` và `GET /classes/:id/progress/mt-se-doi?startPeriodId=` trả `mtSeDoi(…)`, quyền như đường lưu tương ứng. Đường HV chạy trước đúng phép chặn "sớm hơn lộ trình trước" (N221 ⓑ, tách từ `updateCycle` ra hàm dùng chung): lỗi phải hiện ngay, không để người ta chờ 5 giây rồi mới báo. Đường lớp dùng chung câu chọn HV với A7. Sửa cả lớp: `xem-truoc` trả `mtSeDoi` thay `canhBaoMt`.
- [ ] **Hoàn tác trả đúng cái đã đổi** (không tính lại bằng công thức: MT đã "Không dời" ở lần trước không nằm ở tuần công thức):
  - Một HV: `updateCycleCoHoanTac` / `hoanTacTuanBatDau` giữ nguyên, đã chụp đủ dòng.
  - Khai giảng lớp FT: phần A7 (cả hai lựa chọn) bọc `chayCoChup` theo các bảng của `dongDaoDoiLoTrinh`, cho nhiều lộ trình; trả `dao`. Hoàn tác gửi lại mốc cũ kèm `dao`: máy chủ `daoLai` thay cho chạy A7. Sửa luôn lỗi cũ: nay Hoàn tác kéo theo cả HV vốn đã bắt đầu đúng tuần khai giảng mới.
  - Sửa cả lớp: chỉ bọc lần gọi `doiMtTheoTuan`; mỗi lô trả `daoMt`. Hoàn tác gửi `daoMt` của lô đó: `daoLai` MT trước, rồi trả các ô như nay. `daoDuoc` sai (có người vừa sửa MT) thì giữ MT, các ô khác vẫn về cũ, cộng vào `giu`.
  - `dao` / `daoMt` chỉ nhận bản ghi đúng loại và đúng lớp trên đường gọi.
- [ ] **GIỮ `theoMoc`, `khongVeQua`:** `doiLoTrinh.ts:101` (LT ↔ RF) vẫn dùng, không hỏi. Sửa chú thích K2-33 ở `cycles.ts`, `schedule.ts` (71, 164–171, 878).

### Web
- [ ] **`HopDoiMt`** (một thành phần, dựng từ `Modal` ở `web/src/ui/Drawer.tsx`), nhận danh sách `mtSeDoi`:
  - Tiêu đề "Dời MT theo?". Mỗi dòng một MT, tuần đang xếp và tuần mới, thẳng cột: `MT2  W4 JAN 2027 → W1 FEB 2027` (tuần cũ chữ mờ, tuần mới đậm: người chọn thấy "Không dời" thì MT nằm ở đâu). Nhiều HV thì gộp theo (MT, tuần cũ, tuần mới) và thêm cột `12 HV`. Quá 8 dòng thì cuộn trong hộp, dòng thứ 9 lộ nửa. Không câu giải thích (K6).
  - Hai nút, theo mẫu `HopBoChu` (lựa chọn an toàn là nút chính, bên phải): **"Không dời"** nút chính, bấm được ngay, nhận focus khi mở; **"Dời MT theo (5)"** khoá, đếm ngược 5 → 1, hết giờ thành "Dời MT theo", bề rộng nút không đổi. Lúc khoá: chữ mờ, không nền, không dùng độ mờ 45 % của `.btn:disabled` (phải đọc được số đếm). Mỗi lần mở đếm lại từ đầu. Đếm như `DaiVuaGiao` (`KhoiGiaoViec.tsx` ~667: mốc giờ + `setInterval`, không trừ dần), để tab bị ẩn vẫn đúng.
  - ✕ / Esc / bấm nền = chưa lưu gì, chữ đang sửa còn nguyên.
  - Không dùng `ConfirmDialog` / `canXacNhan`: chúng chỉ có hai ngả, ở đây cần ba.
- [ ] **Hộp hiện TRƯỚC mọi lần gửi**, chỉ khi tuần đổi và danh sách không rỗng; rỗng thì lưu luôn. Xem trước lỗi mạng thì báo lỗi, không lưu. Chỗ gắn: `StudentManagePanel` (`luu` ~301, `luuChiO` ~285), `SuaCaLopPanel` (`luu` ~182, dùng sẵn `xem`, chỉ tính HV trong `guiDuoc`, một lựa chọn cho mọi lô), `ClassProgressPanel` (`save` ~106, chỉ lớp FT).
- [ ] **Bỏ dòng báo cũ** dưới ô (chưa chắc dời): `phu={cauDoi}` ở `StudentManagePanel` (~419), dòng `mt` ở `SuaCaLopPanel` (~338), câu "HV bắt đầu từ tuần khai giảng cũ, chưa có điểm MT: lịch MT dời theo." ở `ClassProgressPanel` (199). Câu "Đã lưu … · n HV dời lịch MT" giữ. Bỏ khoá dịch không còn ai dùng.
- [ ] **Báo sau khi lưu** (một HV): "Đã đổi Tuần bắt đầu LT · Hoàn tác"; chọn dời thì "Đã đổi Tuần bắt đầu LT, dời MT2, MT3 · Hoàn tác".
- [ ] **Hoàn tác** không hiện hộp, không chờ.
- [ ] **Nhãn "Tuần bắt đầu LT"** ở chỗ nói về lộ trình của HV: `StudentManagePanel` (270, 367, 419, 607, 611, 645), `SuaCaLopPanel` (44, 118), `suaCaLop.ts:54`, `StudentPlanPanel:113`, `IntakePanel:290`, `nhapHocVien.ts:206`, `intake.ts` (câu báo lỗi 223, 382, 428), `PanelLoTrinhMoi` (45, 373), `QuayLaiHoc:216`, `lichSuSua.ts:48`, `schedule.ts:913`, `mywork.ts:395`, `quyCheYThuc.ts:80`, `fasttrack.ts:75`, câu báo lỗi trong `cycles.ts`. Lớp thường cũng dùng nhãn này vì "LT" là lộ trình; màn nào viết tắt "LT" = "Lớp thường" (`StudentsPage.tsx:383`) thì viết đủ chữ ở đó.
  - **Dán Excel:** cột nhận cả "Tuần bắt đầu" (tệp cũ) lẫn "Tuần bắt đầu LT".
  - **KHÔNG đổi** ở: Chuyển lớp (`ChuyenLopPanel`, `chuyenLop.ts`, `chuyenLopChung`, `lenhChuyen.ts`, `hangLoat.ts`), tuần khai giảng của lớp, bộ lọc thời gian, `xuatMt.ts`.
- [ ] **Hướng dẫn:** `huongDan/tvv.ts:528, 534` và `i18n/en/hdV3c.ts:107, 168` đang nói "MT chưa thi dời theo": đổi thành "Đổi <b>Tuần bắt đầu LT</b>: web hỏi <b>Dời MT theo</b> hay <b>Không dời</b>; MT đã có điểm giữ nguyên." Các câu khác có nhãn cũ (`tvv.ts:124, 532`) đổi theo.

### Phép kiểm `Dot10-10`
- [ ] Ba đường, không gửi `doiMt` và gửi `false`: tuần gốc, tuần từng kỹ năng, `plan_source` của mọi MT trước = sau; lớp FT thì Tuần bắt đầu của HV vẫn đổi.
- [ ] Ba đường, `doiMt: true`: như luật cũ (N221 ⓐ không về tuần đã qua; có điểm, xếp tay đứng yên; N130, N239).
- [ ] **Xem trước = kết quả thật:** với HV có MT trùng tuần, MT đảo thứ tự, MT xếp tay, MT đã qua: danh sách `mtSeDoi` đúng bằng MT dời thật khi lưu `doiMt: true`; và xem trước không ghi dòng nào (kể cả `report_periods`).
- [ ] Đổi W2 → W4 "Không dời", rồi W4 → W2: danh sách rỗng, lưu luôn.
- [ ] Hoàn tác: W2 → W4 "Không dời", W4 → W6 "Dời", Hoàn tác thì MT về đúng chỗ trước lần hai; cả ba đường. Lớp FT có HV vốn bắt đầu W4: đổi khai giảng W2 → W4 rồi Hoàn tác, HV đó vẫn W4. Sửa cả lớp có người vừa sửa MT: MT giữ, ô khác về cũ.
- [ ] Điền lần đầu: MT xếp đủ, không hỏi; MT xếp tay đứng yên. Đổi LT ↔ RF, Quay lại học, tăng Số lượng MT: như cũ. MT0 đứng yên (lõi chỉ gợi ý từ MT1).
- [ ] Tuần sớm hơn lộ trình trước: xem trước báo lỗi ngay, Quản trị vẫn gõ được. Người không có quyền sửa: xem trước cũng 403.
- [ ] Hộp: nút dời khoá đủ 5 giây, bấm hay Enter trong lúc khoá không có tác dụng; đóng hộp không gửi gì. Dán Excel với tên cột cũ và mới.
- [ ] Phép kiểm cũ: thêm `doiMt: true` ở `prDoiMoc.tests.ts` (DM-6, DM-7), `prOv8b.tests.ts:118`, `prMt.tests.ts`; `prSl.tests.ts:219–232` đổi theo `mtSeDoi`; `keHoachTest.tests.ts:992, 1004` và `prN239.tests.ts:257, 261` gọi thẳng lõi nên giữ. **Commit.**

## Việc 11 · Hai điểm màn Công việc (N353)
Số dòng theo `53abda5ea`. Không mockup mới: ① dùng lại danh sách v26 đã duyệt, ② chỉ chuyển chữ giữa hai cột. Không migrate.

### ① "Yêu cầu của tôi" (GV) hiện đủ, Sửa / Rút tại dòng
- [ ] **Web:** `HoTroHocVienTab.tsx:1262` dùng `<YeuCauCuaToi />`; bỏ nhánh `gon` và tham số `gon` trong `web/src/modules/duyet/YeuCauCuaToi.tsx`. Một danh sách cho cả hai chỗ: Bị từ chối, Đang chờ, Đã xử lý; bấm dòng mở nội dung + Sửa… · Rút · Mở ›. Bỏ hai khoá dịch không còn ai dùng: "Tất cả yêu cầu ›", "{n} yêu cầu chờ duyệt ›" (tìm nơi gọi trước khi xoá).
- [ ] **Số ở cột = số trong danh sách.** Nay lệch: số chỉ đếm thẻ từ chối trong 30 ngày và chưa gửi lại (`demYeuCau`, `yeuCau.ts` ~521), còn trang đầy đủ xếp mọi thẻ từ chối 60 ngày vào Bị từ chối. Tách điều kiện đó thành một mảnh SQL (`xu_ly_luc >= mốc 30 ngày AND NOT DA_GUI_LAI`) dùng ở `demYeuCau` và `dongYeuCauCuaToi`: thẻ mang cờ `conViec`, và thẻ từ chối còn việc luôn có trong danh sách dù gửi đã quá 60 ngày. Không thêm câu SQL.
- [ ] Nhóm Bị từ chối = `tu_choi` và `conViec`. Thẻ từ chối khác vào Đã xử lý, cột cuối ghi "Từ chối 02/12/26" như các kết quả khác. Bỏ phép lọc gần đúng ở web (so loại, HV, lớp).
- [ ] **Giữ:** trang `/cong-viec/yeu-cau` (chuông `?the=`, vai không có mục này ở cột trái); luật đỏ khi có thẻ bị từ chối; hộp hỏi trước khi rút đề xuất Ý thức; câu báo + Hoàn tác sau Rút.
- [ ] Đang gõ ở ô Sửa… mà bấm sang mục khác: hỏi trước như các ô khác của màn Công việc, không mất chữ (K5). Nay `TheYeuCau dong` chưa chắc báo ra ngoài: nối `onO` vào `boChuRoi` nếu chưa có.
- [ ] Hướng dẫn `huongDan/gv.ts:379` và bản EN: "Đang chờ thì <b>Sửa</b> hoặc <b>Rút</b> ngay tại dòng; bị từ chối thì sửa và gửi lại."

### ② "MT sau ngày thi": ngày thi sang cột Chi tiết
- [ ] `HanA` (`DanhSachViec.tsx:493`): bỏ nhánh riêng `mt-thi:`; việc không hạn thì ô trống như mọi việc khác ("không hạn" cho trình đọc màn hình).
- [ ] Cột Chi tiết của dòng lẻ, đọc từ trường sẵn có (`tieuDe`, `statusLabel`), không đổi máy chủ:

| Nơi | Chi tiết |
|---|---|
| Mục "MT sau ngày thi" | **MT2, 3** · Thi 02/10/26 |
| Mọi việc (Chưa có hạn) | MT sau ngày thi · **MT2, 3** · Thi 02/10/26 |
| Đang mở khung việc, danh sách hẹp (N352) | như trên, bỏ ngày thi (khung việc có) |

  Không lặp "sau ngày thi" hai lần trên một dòng (K6). Dòng gộp cả lớp giữ như nay; bung ra thì từng HV theo bảng trên.

### Phép kiểm `Dot10-11`
- [ ] GV có 2 thẻ chờ, 1 từ chối còn việc, 1 từ chối đã gửi lại, 1 từ chối 40 ngày trước, 1 đã duyệt: số ở cột = 3 = Đang chờ 2 + Bị từ chối 1; Đã xử lý 3.
- [ ] Thẻ gửi 70 ngày trước, từ chối hôm qua: có trong danh sách và trong số.
- [ ] Rút một thẻ ở mục: thẻ rời Đang chờ, số giảm 1; Hoàn tác thì thẻ về và số tăng lại. Thẻ của người khác: 403 như cũ.
- [ ] Hồ sơ GV (`soYeuCauCuaGv`, `theYeuCauCuaGv`): số và danh sách vẫn cùng một tập.
- [ ] Dòng `mt-thi:` không có chữ ở cột Hạn, Chi tiết có số MT và ngày thi; dòng gộp, dòng đã xong không đổi. Phép kiểm cũ `prMtQuaThi`, `prRa05`, `prUxG` G2d vẫn đạt. **Commit.**

## Tốc độ + compute (K18)
- Nhắc việc: 0 request mới, tính trên bản `/my-work` đã tải.
- `/my-work`: thêm đúng 1 câu đọc `viec_han_gio` (chỉ có dòng của việc người ta chọn giờ). Loại báo PH đọc trong câu sẵn có.
- Việc 1: 0 câu mới (bản hạn đã nhớ trong tiến trình).
- Việc 5: 0 câu mới; hạn tính trong cùng câu ghi. Việc BPXL đổi hạn: tối đa 1 câu cho cả lô.
- Việc 6: lượt quét không có thẻ quá hạn thì số câu như nay. Có thẻ thì mỗi thẻ bằng một lần Head bấm Duyệt; quét chạy một lần mỗi 60 giây cho cả hệ thống.
- Việc 7, 8, 9: 0 câu mới, 0 request mới.
- Việc 10: thêm 1 request xem trước, chỉ lúc bấm Lưu mà tuần có đổi (Sửa cả lớp: 0, dùng `xem-truoc` sẵn có). Dời theo lô một lần thay vì từng HV. Đặt trần cho hai đường xem trước trong `tocDoDuong.ts` (đo + 3); ghi số đo trước và sau của ba đường lưu.
- Việc 11: 0 request mới lúc mở trang; danh sách yêu cầu vẫn chỉ tải khi mở mục, cùng đường gọi như nay. 0 câu mới, chỉ thêm điều kiện vào câu sẵn có.
- Ghi số câu và thời gian `/my-work`, Công việc, chuông trước | sau vào mô tả PR; trần ở `tocDoDuong.ts` chỉ được nới đúng 1 câu.

## Câu hỏi logic (K19)
| Câu | Mong đợi | Kiểm |
|---|---|---|
| Vi phạm Head duyệt hôm qua, hôm nay lên bản | hạn xử lý vẫn 5 ngày | Dot10-1 + bản chép |
| Vi phạm Head duyệt sau ngày lên bản | 3 ngày, tính cả ngày duyệt | Dot10-1 |
| TVV báo PH kết quả Test sau ngày lên bản | vẫn 5 ngày | Dot10-1 |
| Họp vì vi phạm và họp vì SOS sinh cùng ngày | 3 ngày và 5 ngày | Dot10-1 |
| Head duyệt đề nghị hạn mới có giờ | việc nhận cả ngày và giờ | Dot10-2 |
| HV chuyển lớp làm hạn đổi ngày | giờ cũ không còn hiện | Dot10-2 |
| Việc hạn 14:00 hôm nay, lúc 14:01 | Muộn ở Công việc, Nhắc việc, số trên nút cùng lúc | Dot10-2, Dot10-3 |
| GV có 6 việc hôm nay, không việc Khẩn | Quan trọng hiện đủ 6 | Dot10-3 |
| Head duyệt ở Nhắc việc | "Chờ bạn duyệt" như cũ | bấm thử |
| Admin viết hộ phần cuối của một lớp | lớp thành Đủ, việc của GV đóng, Admin không có việc mới | Dot10-4 |
| HV vào lớp T2 11/01, Head đổi sang T2 18/01 khi TVV chưa báo PH | hạn của TVV, GV cũ, BPXL cùng dời sang 17/01 | Dot10-5 |
| Ra lệnh thứ Bảy cho HV vào lớp thứ Hai | hạn Chủ nhật, không rơi sau ngày vào lớp | Dot10-5 |
| Final có điểm sau khi HV đã vào lớp mới | TVV có việc báo kết quả riêng | Dot10-5 |
| GVCN đề xuất chuyển lớp đủ lớp và tuần, Head im lặng 3 ngày | quyết định chuyển được lập, có bàn giao và báo PH | Dot10-6 |
| GVCN đề xuất chuyển lớp mà chưa chọn lớp | thẻ còn chờ, Head và GVCN thấy lý do | Dot10-6 |
| GV đề nghị bỏ việc, Head im lặng | việc được bỏ, khôi phục được | Dot10-6 |
| Head huỷ một thẻ tự duyệt | thẻ về chờ và ở yên đó | Dot10-6 + bấm thử |
| Gõ "-" cho bài đã qua 2 tuần | ô "Đã huỷ", không tính lần vắng, khôi phục được | Dot10-7 |
| Gõ "-" cho bài tuần này | vẫn là Vắng, dời tuần sau | Dot10-7 |
| HV đã qua Report 5 trước ngày lên bản | mọi màn ghi RP 2.2, bậc kế WL2 | Dot10-9 + bản chép |
| TVV có một việc cũ "Report 1" và một việc mới cùng bậc | một dòng, bậc "RP 1.1" | Dot10-9 |
| TVV sửa Tuần bắt đầu LT, có MT sẽ dời, bấm "Không dời" | tuần đổi, mọi MT đứng yên | Dot10-10 + bấm thử |
| Bấm "Dời MT theo" sau 5 giây | đúng các MT hộp đã nêu dời, đúng tuần đã nêu | Dot10-10 + bấm thử |
| Đóng hộp | chưa lưu gì, chữ còn nguyên | Dot10-10 + bấm thử |
| Head đổi Tuần khai giảng lớp FT, chọn "Không dời" | Tuần bắt đầu của HV theo khai giảng mới, MT đứng yên | Dot10-10 |
| Hoàn tác sau khi dời cả lớp | tuần và MT về đúng trước lần lưu, không hỏi lại | Dot10-10 + bấm thử |
| Bản web cũ còn mở, gửi lên không có lựa chọn | không dời | Dot10-10 |
| HV chưa có Tuần bắt đầu LT, GVCN điền lần đầu | máy xếp MT như nay | Dot10-10 |
| GVCN xử lý ở RP 2.1 + M | vẫn sinh Xếp lịch họp + Kết quả meeting | phép kiểm N282 có sẵn |
| GV mở mục Yêu cầu của tôi | thấy đủ thẻ đang chờ, rút được tại dòng, số ở cột khớp | Dot10-11 + bấm thử |
| Head xem việc "MT sau ngày thi" dưới Chưa có hạn | cột Hạn trống, ngày thi ở Chi tiết | Dot10-11 + ảnh |

## Bấm thử cuối đợt (K13)
Mỗi phiên một lượt cho các bước của mình (bảng "Chia hai phiên"), tối đa 30 phút, trước check, trên bản chép. Vai: GV, GVCN, TVV, Head, Admin.
1. GV mở Nhắc việc: ba mục, bấm một dòng, làm xong, dòng ghi "✓ Xong", số giảm.
2. TVV có Trao đổi với PH về Test và về vi phạm: hai nhóm tên khác nhau.
3. Head giao việc hạn hôm nay có giờ sắp qua; người nhận thấy giờ; qua giờ thành Muộn.
4. Head đổi hạn: chọn ngày, chọn giờ, gõ giờ lẻ, Hoàn tác, Về mặc định.
5. Người nhận gửi đề nghị hạn mới có giờ, Head duyệt.
6. GVCN: vi phạm cũ giữ hạn cũ, ghi vi phạm mới sau ngày áp dụng ra 3 ngày, Head duyệt, Xếp lịch họp.
7. GV ghi Kết quả PA của một PA cũ và một PA mới.
8. Admin viết hộ Báo cáo PH từ Theo dõi, nhập Mini Test, xem Công việc của mình không thêm gì.
9. Quản trị › Hạn mặc định: thấy các dòng mới, đổi thử một số, Hoàn tác.
10. Head chuyển lớp một HV từ tuần sau nữa: hạn xem trước đổi khi đổi tuần; TVV, GV cũ, BPXL thấy cùng hạn; Head đổi tuần, ba hạn dời theo.
11. GV gửi Thêm PA và GVCN gửi Đề nghị bỏ; đẩy ngày qua hạn; hai bên nhận tin, PA chạy, việc bỏ.
12. Head mở Đã xử lý, thấy "Tự duyệt · quá hạn", bấm Huỷ quyết định, tải lại trang, thẻ vẫn chờ.
13. GVCN đề xuất chuyển lớp không chọn lớp, qua hạn: thẻ còn chờ và có lý do ở cả hai bên.
14. GV gõ "-" cho một bài MT cách 3 tuần: ô "Đã huỷ", rê chuột thấy "không thi", Khôi phục, nhập điểm; xem cùng ô ở Kế hoạch Test và hồ sơ Mock.
15. Học viên & Lớp › ⋯ › Chuyển lớp › Ngay hôm nay: panel còn, có câu báo và Hoàn tác.
16. Tên mức vi phạm: GVCN khai bậc cả lớp, xử lý một HV lên RP 2.1 + M; TVV mở việc báo PH; Head mở thẻ WL3; mở một lần xử lý cũ, chuông cũ, Phân tích › Ý thức và Excel. Không chỗ nào còn "Report 1" / "RP1".
17. TVV đổi Tuần bắt đầu LT của một HV đã có MT: hộp nêu MT nào sang tuần nào; đóng hộp, "Không dời", "Dời MT theo" mỗi kiểu một lần, đối chiếu Kế hoạch Test, Hoàn tác. Lặp lại ở Sửa cả lớp và Tuần khai giảng lớp FT. Một HV chưa có tuần: điền vào thì có lịch MT, không hỏi.
18. GV vào Yêu cầu của tôi ở cột trái: mở một thẻ đang chờ, sửa, rút, Hoàn tác; số ở cột đổi theo; gõ dở ở ô Sửa rồi bấm mục khác thì được hỏi.
Ảnh: Yêu cầu của tôi ở Công việc (GV) và dòng "MT sau ngày thi" (Head; khung việc đóng, mở); bảng khai bậc cả lớp, thanh bước vi phạm, tuyến vi phạm (tên mới); hộp dời MT (đang đếm, đã mở nút; một HV, cả lớp); Nhắc việc (GV, TVV, Head; sáng, tối), ô chọn giờ, bảng Công việc có giờ, panel Chuyển lớp có hạn, thẻ Chờ duyệt có dòng nói trước và thẻ có lỗi, 1440 và 1280.

## Xong khi
- [ ] (mỗi phiên, cho phần của mình) critique, audit, unslop polish, `/ponytail-review`; `/code-review high` cho Việc 1, 2, 4, 5, 6, 10 (hạn, migrate, quyền, lịch MT + Hoàn tác); `/security-review` cho Việc 6 (vai hệ thống).
- [ ] Gộp origin/main, `npm run check` đầy đủ: EXIT 0 và qua mọi bước kiem-*.
- [ ] Mở PR, gửi ảnh cặp mockup | web cho PTA. Không commit ảnh, không merge, không deploy.

## Không làm
- Không đổi hạn của việc đang mở, không thêm nút "áp hạn mới cho việc cũ".
- Không nhắc chuông theo giờ (chủ SP chưa yêu cầu).
- Không đổi hạn nào ngoài bảng ở Việc 1 và các hạn chuyển lớp ở Việc 5.
- Không sửa lại lịch MT đã bị kéo trước đây ngoài Monbay. Không hỏi "Dời MT theo" ở đổi LT ↔ RF, Quay lại học, Số lượng MT, ô "kéo MT sau" ở Kế hoạch Test.
- Không tự duyệt Xin ý kiến, đăng ký tài khoản, Dời Test lần 2.
