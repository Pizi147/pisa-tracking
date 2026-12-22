# Kế hoạch Đợt 10 · Nhắc việc, hạn có giờ, hạn mới cho việc mới, Admin nhập hộ

> **Cho session code:** làm theo skill `superpowers:executing-plans`, đánh dấu ô `- [ ]`. **Chỉ bắt đầu khi Đợt 9 đã merge** (cùng sửa Công việc, `index.css`, `shared/domain`); nền là `origin/main` mới nhất.

**Mục tiêu:** đưa vào web bốn ý chủ SP nêu và duyệt 22/12. Một nhánh, một check, một PR.

**Model:** Opus 5.5 · high. Phương án B: Sonnet 5.5 · high. Skill: `karpathy-guidelines`, `ponytail` (full cho máy chủ, lite cho giao diện), `impeccable` polish / critique / audit, `unslop` polish.

**Nguồn:**
- `plan.md` N324 (Admin nhập hộ), N325 (hạn mới), N326 (hạn có giờ), N327 (Nhắc việc); N234 ④, N209 4.1, N246, N2, N301, N91, N147.
- Thiết kế đã duyệt: `thiet-ke.md` cùng thư mục. Mockup ĐÃ DUYỆT: `thiet-ke/v51/nhac-viec-han.html` (`?k=2` cả màn, **Cách 2** · `?k=3` vai và trạng thái · `?k=4` hạn có giờ).
- Số dòng dưới đây theo `f0afb15b1`; sau Đợt 9 có thể lệch, tìm theo tên hàm.

## Ràng buộc
- **Việc đang mở giữ hạn cũ.** Lời chủ SP 22/12 khuya: "những hạn cũ cứ để như cũ, chỉ có công việc mới thì cập nhật hạn mặc định mới". Không dòng nào đang mở được đổi hạn vì lên bản.
- Mặc định của hạn vẫn là hết ngày và không hiện giờ. Không thêm điều kiện chặn (K1, K3).
- Hình ảnh theo mockup sát, giữ mọi thao tác cũ (K11). `khop-khac-dot-10.md` có bảng thao tác TRƯỚC → SAU.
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
  - Hạn: đỏ muộn, vàng hôm nay, xám sắp tới; giờ mờ dưới ngày. Mục Hôm nay ghi ngày một lần ở đầu mục, dòng chỉ hiện giờ nếu có.
- [ ] **Giữ:** không thêm request; bấm dòng mở panel tại chỗ, khung sang trái; "✓ Xong" giữ chỗ và không đếm; "Chờ bạn duyệt" (Head); pop-up tin mới; phím mũi tên, Tab, Esc; "Mở Công việc ›". Không chữ "còn n ngày".
- [ ] Phép kiểm `Dot10-3`: muộn / hôm nay / ngày thứ 7 / ngày thứ 8 / không hạn / Khẩn hạn xa / bị trả lại không hạn / hạn hôm nay đã qua giờ; số ở tab = số ở đầu mục = số dòng; số trên nút. **Commit.**

## Việc 4 · Admin nhập hộ (N324)
- [ ] Báo cáo PH: thêm `office_admin` vào `VAI_VIET_HO` (`server/src/classes/baoCaoPh.ts:26`), đúng chi nhánh của Admin. `vietHo` còn được dùng ở `ghiDe.ts:100–101`, `theoDoiViec.ts:82`, `mywork.ts:2652`: kiểm từng chỗ để Admin **chỉ có thêm quyền viết**, không có thêm việc, chuông, số đếm (N234 ④).
- [ ] Từ panel Theo dõi Báo cáo PH (`PanelTheoDoiBc.tsx`, bảng phần × HV của một lớp), Admin bấm ô là viết được ngay: dùng lại ô viết của `TabBaoCaoPh.tsx`, không panel lồng panel. Viết xong quay về đúng lớp, đúng chỗ cuộn, số thiếu giảm.
- [ ] Mini Test: thêm Admin chi nhánh vào `quyenGhiMiniTest` (`server/src/normal/cuoiKhoa.ts:824`); màn đang hiện ô Mini Test cho Head thì hiện cho Admin.
- [ ] MT, MT0, Progress, Final, S chéo: Admin đã nhập được. Chỉ viết phép kiểm cho cả năm, không sửa code nếu xanh.
- [ ] Lịch sử ghi tên Admin; việc của GV đóng như GV tự làm. Phép kiểm `Dot10-4`: Admin viết, sửa Báo cáo PH và Mini Test ở chi nhánh mình; chi nhánh khác bị từ chối; `/my-work` và chuông của Admin trước = sau. **Commit.**

## Tốc độ + compute (K18)
- Nhắc việc: 0 request mới, tính trên bản `/my-work` đã tải.
- `/my-work`: thêm đúng 1 câu đọc `viec_han_gio` (chỉ có dòng của việc người ta chọn giờ). Loại báo PH đọc trong câu sẵn có.
- Việc 1: 0 câu mới (bản hạn đã nhớ trong tiến trình).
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

## Bấm thử cuối đợt (K13)
Một lượt, tối đa 30 phút, trước check, trên bản chép. Vai: GV, GVCN, TVV, Head, Admin.
1. GV mở Nhắc việc: ba mục, bấm một dòng, làm xong, dòng ghi "✓ Xong", số giảm.
2. TVV có Trao đổi với PH về Test và về vi phạm: hai nhóm tên khác nhau.
3. Head giao việc hạn hôm nay có giờ sắp qua; người nhận thấy giờ; qua giờ thành Muộn.
4. Head đổi hạn: chọn ngày, chọn giờ, gõ giờ lẻ, Hoàn tác, Về mặc định.
5. Người nhận gửi đề nghị hạn mới có giờ, Head duyệt.
6. GVCN: vi phạm cũ giữ hạn cũ, ghi vi phạm mới sau ngày áp dụng ra 3 ngày, Head duyệt, Xếp lịch họp.
7. GV ghi Kết quả PA của một PA cũ và một PA mới.
8. Admin viết hộ Báo cáo PH từ Theo dõi, nhập Mini Test, xem Công việc của mình không thêm gì.
9. Quản trị › Hạn mặc định: thấy các dòng mới, đổi thử một số, Hoàn tác.
Ảnh: Nhắc việc (GV, TVV, Head; sáng, tối), ô chọn giờ, bảng Công việc có giờ, 1440 và 1280.

## Xong khi
- [ ] critique, audit, unslop polish, `/ponytail-review`; `/code-review high` cho Việc 1, 2, 4 (hạn, migrate, quyền).
- [ ] Gộp origin/main, `npm run check` đầy đủ: EXIT 0 và qua mọi bước kiem-*.
- [ ] Mở PR, gửi ảnh cặp mockup | web cho PTA. Không commit ảnh, không merge, không deploy.

## Không làm
- Không đổi hạn của việc đang mở, không thêm nút "áp hạn mới cho việc cũ".
- Không nhắc chuông theo giờ (chủ SP chưa yêu cầu).
- Không đổi hạn nào ngoài bảng ở Việc 1.
