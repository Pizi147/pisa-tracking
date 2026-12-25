# Đợt 32 (25/12/2026): một nút + Task, người viết Báo cáo PH, ngày sinh, Admin đổi GV

Luật: `grep -n "^| N45[89]\|^| N46[01]" plan.md`. Khung: `thiet-ke/v73/` (dựng tệp bấm được: `node thiet-ke/v73/dung.mjs <thư mục ra>`).
Ba phần, mỗi phần một phiên, một nhánh, một PR nháp; phần nào xong trước gộp trước. Chủ SP duyệt cả ba phần 25/12 (N463).

| Phần | Việc | Chạy ở | Model · effort | B |
|---|---|---|---|---|
| 32a | N458 nút + Task · N460 ngày sinh | cloud, ngay | Opus 5.6 · medium | Sonnet 5.6 · high |
| 32c | N461 Admin đổi GV của lớp | cloud, ngay | Opus 5.6 · high | Sonnet 5.6 · high |
| 32b | N459 người viết từng cột, từng HV | cloud, sau khi 32a vào main (v73 đã duyệt 25/12, N463) | Opus 5.6 · high | Opus 5.6 · medium |

Trùng tệp: 32a và 32b cùng sửa `TabBaoCaoPh.tsx` nên 32b bắt đầu từ main đã có 32a. 32a tránh `DanhSachViec.tsx` (Đợt 31 đang sửa). Mọi phần ghép `origin/main` trước khi check.

## 32a · Một nút "+ Task" (N458)

Từng vai:

| Vai | Bấm "+ Task" ở Công việc thấy gì |
|---|---|
| GV có lớp | Việc tuỳ chỉnh · vạch · Case · Vi phạm / Nhắc nhở · Tình hình học tập |
| TVV | Việc tuỳ chỉnh · vạch · Hỏi tình hình học tập (như nay) |
| Head, GĐCN, Quản trị | Việc tuỳ chỉnh · vạch · đúng những mục vai đó đang làm được ở Hồ sơ HV |
| Admin, CX, BPXL, Head Tutor… | mục nào có quyền thì hiện; không có mục nào thì bấm mở thẳng Việc tuỳ chỉnh, không menu |

1. `NutTask.tsx`: thêm mục đầu "Việc tuỳ chỉnh" (`onViecRieng`), vạch ngăn, rồi danh sách `MUC` như nay (thêm khung sẵn mới sau này = thêm một phần tử). Bỏ `phu`: nút luôn là nút chính, cỡ và chữ như nút "+ Giao việc" cũ (cao 36, chữ 14).
2. `HoTroHocVienTab.tsx` 875–878, 1042–1050: bỏ nút "+ Giao việc", còn một "+ Task"; "Việc tuỳ chỉnh" gọi `moGiaoViec`. Giữ `data-hd="cv-giao-viec"` ở nút mới (Hướng dẫn trỏ vào), giữ `?tao=1`.
3. Mục khung sẵn cho vai không dạy lớp: ô tìm HV phải trả HV mà vai đó làm được (`/tim/hoc-vien` không `lop=toi`); lưu vẫn qua kiểm quyền máy chủ có sẵn, không nới quyền nào.
4. Hồ sơ Lớp (`DauTrangLop.tsx` 234, 275–278), Hồ sơ HV (`StudentDetailPage.tsx` 358–380, 435–438), ⋯ dòng HV (`thaoTacDongHocVien.tsx` 141): thêm "Việc tuỳ chỉnh" đầu nhóm, mở `PanelViecNhap` ngay trang đang đứng, ô Liên quan điền sẵn lớp / HV, xoá được. Nút trước đây ẩn vì không có mục nào thì nay hiện (luôn có Việc tuỳ chỉnh); lớp đã kết thúc: chỉ còn Việc tuỳ chỉnh.
5. Đóng panel nháp khi đang gõ dở: hỏi như nay, không mất chữ.
6. Chữ: `shared/huongDan/{chung,cx,ql}.ts`, `docs/cam-nang/sinh.mjs` (sinh lại), bản tiếng Anh. Nút "Giao việc" ở chân panel nháp, ô tích ở `bpxl.ts` 45: giữ.

Phép kiểm: mỗi vai đúng danh sách mục; vai một mục mở thẳng; Liên quan điền sẵn ở cả ba chỗ; `?tao=1` vẫn mở; grep không còn "+ Giao việc" trên màn.

## 32a · Ngày sinh mờ dưới tên HV (N460)

Mẫu chữ: 12 px, `text-faint`, dòng ngay dưới tên, chỉ `dd/mm/yy`, `title` "Ngày sinh". HV không có ngày sinh: không có dòng. Dùng lại một thành phần nhỏ cạnh `TenEm.tsx` 27 `ChuTrungTen`; chỗ đang hiện "Sinh …" vì trùng tên thì chỉ còn một dòng ngày, không lặp.

| Chỗ | Có / Không |
|---|---|
| Báo cáo PH: bảng lớp, danh sách HV trong panel viết, Theo dõi Báo cáo PH (chỗ liệt kê tên) | có; `trangBaoCaoPh` trả thêm `dob` trong câu đang có |
| Bảng HV của lớp, Cuối khoá | có; dữ liệu đã có sẵn |
| Lưới Nhập điểm, ô chọn / tìm HV (ô tìm chung, chuyển lớp, ghi Vi phạm cho cả lớp) | có, nếu câu đang đọc đã có bảng `students` |
| Dòng Công việc, chuông, Phân tích, Tổng quan | không: chỉ cần tên và việc |

Bảng nhiều HV: hàng cao thêm tối đa 8 px; đo ở 1440 và 1280, không tràn, cột vẫn cân.

**Tốc độ + compute 32a:** 0 câu SQL mới, 0 request mới; `dob` thêm vào câu có sẵn.

## 32c · Admin đổi GV của lớp (N461)

Vì sao mất: vai "Admin chi nhánh" cũ có `class.assign`, bỏ cùng vai đó 16/9; vai Admin tạo lại 12/10 không có. Không trả lại cả `class.assign`: quyền đó còn mở sửa kỹ năng hồ sơ GV (`giaoVien/phamVi.ts` 56), gán BPXL (`xepLichLop.ts` 29), việc "Case chưa có người" (`cases/owner.ts` 287, `mywork.ts` 661–679), `metrics.ts` 1054.

1. `permissions.ts`: hàm hẹp `phanCongGvDuoc(p, ctx)` = `can(CLASS_ASSIGN, ctx)` hoặc Admin có phạm vi phủ (hàm sẵn ở 966). Không thêm quyền vào DB, không migrate.
2. Đổi `can(…CLASS_ASSIGN…)` sang hàm này ĐÚNG các chỗ đổi GV của lớp: `classes.ts` 940, 982–983, 1009–1011, 1103–1111 (danh sách GV chọn, chỉ chi nhánh của Admin), 1142; `phanCongGv.ts` 138, 599, 630, 711–717, 805 và đường Hoàn tác, huỷ / đổi mốc lịch chờ. Các chỗ kể trên đoạn "Vì sao": giữ nguyên.
3. Web dùng cờ `canAssign` máy chủ trả, nên Hồ sơ Lớp tự mở. RÀ: `canAssign` còn mở gì khác ở web không (`DauTrangLop.tsx` 293 `XepLichDau`): chỗ gán BPXL phải tách cờ, Admin không được mở thêm. Bảng Phân công GV nhiều lớp: Admin có lối vào và sửa được.
4. GV mới / GV cũ nhận tin, bàn giao, việc sinh ra: y như khi Head đổi. Lịch sử ghi tên Admin.
5. Tạo lớp: không đổi (Admin không có `class.create`).

Từng vai: Admin thấy ▾ ở tên GV đầu Hồ sơ Lớp như Head, chỉ lớp chi nhánh mình; GVCN vẫn chỉ đổi GV bộ môn; TVV, CX như cũ.
Phép kiểm (K19): Admin đổi GVCN và GV bộ môn lớp chi nhánh mình được, lớp chi nhánh khác 403; hẹn ngày, huỷ hẹn, Hoàn tác được; Admin KHÔNG sửa được kỹ năng hồ sơ GV, KHÔNG gán được BPXL, KHÔNG thấy thêm việc "Case chưa có người", số việc `/my-work` của Admin không đổi. Người hai vai (Admin + GV) đúng hợp của hai quyền. Cập nhật Hướng dẫn Admin.
**Tốc độ + compute 32c:** 0 câu mới. PTA rà `/code-review high` + quyền trước khi trình.

## 32b · Người viết Báo cáo PH theo cột, theo HV (N459)

Hiện trạng: khoá ghi đè `bc-ph:{GV}:{lớp}:{đợt}` nên đổi một người là đổi MỌI cột người đó đang giữ.

**Luật tính người viết của một ô (lớp, đợt, phần, HV):** đổi riêng HV → đổi của cột → theo luật N359 / N368 / N388 như nay. Một hàm duy nhất ở `shared/domain/baoCaoPh.ts`, mọi nơi gọi hàm này.

1. **Dữ liệu:** bảng mới `bao_cao_ph_nguoi (class_id, dot, phan, student_id NULL, user_id, giao_boi, luc)`, duy nhất theo (lớp, đợt, phần, HV hoặc rỗng), chỉ mục (class_id, dot) và (user_id, dot). Migrate chạy lại được: mỗi ghi đè `bc_ph` cũ còn hiệu lực → từng cột người bị thay đang giữ theo luật ở đúng lớp, đợt đó; ghi đè cũ khép lại, giữ lịch sử. Thử trên bản chép `mig.sqlite`: người viết của mọi ô trước và sau migrate bằng nhau 100 %.
2. **Máy chủ:** `baoCaoPh.ts` (`quyenBc`, `phanCuaGv`, `tenPhanCuaViec`, `nguoiDangGiu`, `trangBaoCaoPh`, `nguoiPhanDot`), `xuatBaoCaoPh.ts` (`capNguoiDot`, `demPhanCap`, `viecBaoCaoPhGv`), `mywork.ts` 2044 và 2491, `ghiDe.ts`, `theoDoiViec.ts`, `phanTich/soNghiaVu.ts` 445, `phanTich/giaoVien.ts` 554, `dongChiNhanh.ts` 85.
3. **Công việc:** mỗi (người, lớp, đợt) một dòng, chỉ đếm ô người đó giữ; người mới nhận thấy dòng, người cũ hết ô thì hết dòng. Đổi người ở dòng Công việc = đổi các cột dòng đó đang giữ, hộp ghi rõ tên cột ("L · W2").
4. **API:** `GET` danh sách chọn (đang dạy kèm cột, từng dạy kèm ngày thôi) chỉ gọi khi mở hộp; `POST` một ô người viết {lớp, đợt, phần, HV?, người | null, người cũ} → 409 nếu ai đó vừa đổi. Người được đổi: Head, GĐCN, Admin chi nhánh, Quản trị.
5. **Giao diện theo v73:** tên trong đầu cột bấm được (người đổi được), GV thấy chữ thường; hộp ngay dưới tên: Đang dạy lớp → Từng dạy lớp → "Người khác…" mới mở ô tìm → "Về mặc định" khi đã đổi. Chọn là lưu, "✓ Đã lưu · Hoàn tác" ngay đầu cột. Ô của HV đổi riêng có tên người viết dưới dấu. Panel viết: chọn HV, dòng "Người viết cho {HV}" bấm đổi riêng HV đó; danh sách HV ghi tên người viết riêng.
6. **Nhiều người một cột** (hai GV cùng kỹ năng): đầu cột mỗi tên một dòng như nay; chọn người mới thì người đó giữ cả cột.
7. **Đổi khi đã viết:** bài đã viết và nháp giữ nguyên, tên người đã viết trong lịch sử không đổi; chỉ đổi người chịu phần còn lại. Đợt đã chốt / quá hạn: vẫn đổi được như nay.
8. HV chuyển lớp, "Không báo cáo", GV nghỉ việc: HV đi thì dòng riêng không còn tác dụng, về lại thì dùng tiếp; người viết nghỉ việc thì rơi về mức dưới (cột, rồi luật).
9. **Tin ở chuông (N463):** theo mẫu `doiGhiDe` (`worklist/ghiDe.ts`), dùng lại `notify` / `notifyLo`, `tinRutViec`.
   - Người nhận ô: "Việc mới · Báo cáo PH {cột} · {đợt} · {lớp}" (đổi riêng một HV thì thêm tên HV), bấm mở đúng dòng việc của họ. Người thôi viết: "Việc chuyển sang {tên}: Báo cáo PH {cột} · {đợt} · {lớp}".
   - Mỗi (người, lớp, đợt) một tin: đổi thêm cột / HV khi tin chưa đọc thì sửa tin đó cho đúng phần họ đang giữ, không thêm tin; người nhận trả hết ô khi chưa đọc thì gỡ tin.
   - "Về mặc định": người theo luật nhận lại cũng có tin, người vừa thôi cũng có tin.
   - Hoàn tác: tin chưa đọc thì gỡ hoặc sửa lại; đã đọc thì gửi câu `tinRutViec`. Người bấm không nhận tin của chính mình. Migrate không gửi tin nào.

Phép kiểm (K19, K22): đổi L không động Chung / W2 · đổi riêng 1 HV không động cột · về mặc định · Hoàn tác từng mức · hai người đổi cùng lúc · số đếm Công việc của từng người = số ô họ giữ · Phân tích GV tính nợ đúng người · Theo dõi Báo cáo PH khớp · quyền viết theo người mới · migrate chạy hai lần không đổi gì thêm · tin: người nhận, người thôi, về mặc định, đổi ba cột liền chỉ một tin, Hoàn tác trước và sau khi đọc, người bấm không nhận, migrate không sinh tin.
**Tốc độ + compute 32b:** một câu đọc `bao_cao_ph_nguoi` theo lớp + đợt mỗi trang, một câu cho cả `/my-work`, không hỏi từng ô; đo `/my-work` GV và Head trước / sau, trần ở `tocDoDuong.ts`. PTA rà `/code-review high`.

## 32d · GV cũ luôn có tin khi đổi GV của lớp (N464)

Hiện trạng: GV mới luôn có tin (`baoNhanLop` khi áp, `dongBoTinSapNhan` khi hẹn tuần). GV cũ chỉ có tin qua việc Bàn giao (`dongBoTinDoiGv`), nên không có tin khi: bỏ ô tích, đổi thành Chưa có, người vừa nhận trong ngày bị đổi tiếp (B → C).

1. **Ai, ô nào:** mỗi (GV cũ, lớp, tuần hiệu lực) MỘT tin cho các ô người đó thôi giữ theo `doi_phan_cong` trạng thái `cho` hoặc `da_ap`, `nguoi_moi` khác `nguoi_cu`. BỎ ô có cột Bàn giao đang mở mà người viết là chính GV cũ (đã có tin việc). Bỏ người đang thao tác, người đã nghỉ.
2. **Chữ:** đổi ngay "Bạn thôi {lớp} · {ô}"; hẹn tuần "Sắp thôi {lớp} · {ô} từ {mã tuần}". Dòng phụ: "GV mới: {tên}" (nhiều người thì kèm ô), Chưa có người thì để trống. Tên ô qua `tenCacO`. Nhóm tin `biet`.
3. **Bấm vào tin:** mở trang GV cũ còn xem được. Còn quyền xem lớp (dạy ô khác, `xem_den`) → Hồ sơ Lớp; không còn → không dẫn vào màn báo lỗi quyền (theo cách tin không đường dẫn sẵn có, không thì `/cong-viec`).
4. **Theo thay đổi sau đó:** huỷ lịch, đổi mốc, lịch bị thay, Hoàn tác, đổi về trong ngày → tin CHƯA ĐỌC được gỡ hoặc sửa cho khớp; đã đọc thì giữ, như `dongBoTinSapNhan` / `thuTinNhanLop`. Lịch tới hạn được áp: không gửi lại lần hai. Tin không làm Hoàn tác bị chặn.
5. **Một hàm** cạnh `dongBoTinSapNhan`, gọi SAU `dongBoViecBanGiao` ở lưu, huỷ, đổi mốc, Hoàn tác. Không đổi giao diện, không đổi quyền, không migrate.

Từng vai: GV cũ thấy tin ở chuông; Head, Admin, GVCN đổi người như cũ, không thêm bước; GV mới và BPXL như nay.
Phép kiểm (K19): bỏ ô tích → có tin; có Bàn giao đủ ô → chỉ tin việc; hai ô, một ô có Bàn giao → tin chỉ ghi ô còn lại; đổi thành Chưa có → có tin; A → B → C trong ngày: B hết tin nhận, có tin thôi; A → B → A trong ngày: A không còn tin thôi; hẹn tuần rồi huỷ → gỡ tin chưa đọc; hẹn tuần rồi áp → vẫn một tin; Hoàn tác → gỡ; GVCN tự nhường ô → không tin cho mình; nhiều lớp một lần lưu; người đã nghỉ → không tin; bấm tin không ra 403.
**Tốc độ + compute 32d:** tối đa thêm 2 lượt đọc / gửi cho cả lần lưu nhiều lớp, không theo số lớp; trần ở `tocDoDuong.ts`. Cloud, Opus 5.6 · medium (phương án B Sonnet 5.6 · high). PTA rà rồi gộp.

## 32e · HV về lại lớp cũ: Case ở đúng GV (N465, chủ SP duyệt 25/12)

1. **Chuyển từng HV** (`luatLoTrinh.ts` vòng `d.nguoiNhan`): người nhận mới = chủ hiện tại mà Case đang có dòng `cho_chuyen` / `cho_nhan` thì vẫn đưa vào `giuVaTha` với `nguoiMoi` = chủ; `banGiaoCaseCho` có sẵn nhánh bỏ dòng giữ và dựng lại khoá. Không có dòng giữ thì bỏ qua như nay. Gỡ luôn chuông "Nhận Case" chưa đọc của người nhận cũ.
2. **Lên lớp / học lại cả lớp** (`cuoiKhoa.ts` 300): cùng điều kiện, và truyền người theo lớp mới để A → B → C không giữ B. `cho_khep` không đụng.
3. **Người nhận cũ không còn đúng:** GV lớp mới đã bấm Tiếp tục trước khi HV về lại thì Case bàn giao tiếp như một lần chuyển thường (N140).
4. Không đổi giao diện, không đổi quyền, không migrate, không quét sửa dữ liệu cũ (Head đổi tay hai Case).

Phép kiểm (K19, K22): A → B → A khi đang chờ chuyển, khi đang chờ nhận, khi B đã nhận; A → B → C; kỳ cuối xong trước và sau lúc về; Hoàn tác từng lần chuyển; khoá chống trùng còn đúng; chuyển cả lớp; chuông gỡ khi chưa đọc, giữ khi đã đọc; PA và hạn không đổi. Thử trên bản chép `mig.sqlite`.
**Tốc độ + compute 32e:** đọc dòng giữ một câu cho cả lần chuyển, không theo Case. Cloud, Opus 5.6 · medium (phương án B Sonnet 5.6 · high). PTA rà rồi gộp.

## 32f · HV sang lớp chưa có GV: Case ở lại GV cũ, lớp có GV thì tự bàn giao (N465, chủ SP chọn 25/12 chiều "Ở lại GV cũ")

**Luật:** HV sang lớp chưa có GV thì Case ở GV cũ tới khi lớp mới có GV môn đó, rồi bàn giao như thường (N140: GV mới chọn Tiếp tục / Dừng hẳn). Lớp có GVCN mà chưa có GV môn: giữ luật đang chạy, GVCN nhận (`chonChuCase`), không đổi.

**Đang sai ở ba chỗ (PTA đọc mã 25/12, main `c00c80859`):**
- Case đang chờ bàn giao mà HV sang lớp chưa có GV: dòng giữ vẫn ghi người nhận là GV lớp vừa rời. `lenhChuyen.ts` 1103 bỏ giá trị rỗng, `luatLoTrinh.ts` vòng `d.nguoiNhan` không thấy Case đó, `cuoiKhoa.ts` `if (!u …) continue`, `henChuyenCase` lấy lại `c.nguoi_moi` cũ khi không có người mới.
- GV cũ xong kỳ cuối lúc lớp chưa có GV: `banGiaoCaseCho` bỏ dòng giữ (`moi === null`), về sau lớp có GV cũng không ai được mời nhận.
- HV sang lớp chưa có GV lần đầu: `doiChuTheoLopMoi` lọc bỏ Case vì lớp không có ai, không ghi dòng giữ, nên lớp có GV rồi Case vẫn nằm ở GV cũ mãi.

**Việc:**
1. Chuyển sang lớp chưa có GV thì Case có chủ được giữ ở GV cũ (`cho_chuyen`, `nguoi_moi` rỗng), cả khi chưa có dòng giữ và khi đang `cho_chuyen` / `cho_nhan`. Sửa ở chỗ chung mọi đường chuyển đi qua (chuyển từng HV, lệnh chuyển cả nhóm, lên lớp / học lại, xếp lớp cho HV quay lại), không vá từng đường. Người nhận chọn tay ở lần chuyển NÀY vẫn thắng (N69).
2. `cho_nhan` quay về giữ: gỡ chuông "Nhận Case" chưa đọc của người nhận cũ (dùng `goChuongNhanCu`), đã đọc thì giữ.
3. `banGiaoCaseCho`: HV có lớp mà lớp chưa có ai nhận được → GIỮ dòng, không bỏ. Bỏ dòng như nay khi: HV không còn lớp nào, người nhận = GV cũ, hoặc GV cũ mất vai mà không ai làm thay (`khongAiThay`, để Case hiện ở "chưa có người phụ trách").
4. Lớp có GV (kể cả phân công hẹn ngày, tính từ ngày hiệu lực) thì lượt quét sẵn có (`lenhChuyen.ts` 947) tự mời GV mới nhận, chuông như thường. Kỳ cuối tính theo ngày HV rời lớp như N140, không đặt mốc mới.
5. Gỡ hoặc Hoàn tác xếp GV lúc Case đang chờ người đó nhận mà lớp không còn ai → Case quay về giữ ở GV cũ, gỡ chuông chưa đọc. Có GV khác thì theo B3-01 như nay.
6. Trong lúc chờ, GV cũ làm Case như thường: sửa được, việc Kết quả PA kỳ kế vẫn ở Công việc của GV cũ. Kiểm bằng phép kiểm; thiếu thì sửa.
7. Head "Bàn giao ngay" khi lớp chưa có GV: giữ câu báo đang có, dòng giữ không mất.
8. Bản xem trước chuyển lớp (`banGiao.ts` 267): lớp đích đã chọn mà chưa có GV thì hiện GV đang giữ Case, không hiện người nhận của lần chuyển trước.
9. Kèm một dòng: `henChuyenCase` khi dòng giữ cũ có `han_cu` rỗng mà Case còn khoá chống trùng thì lấy khoá của Case (đang làm mất khoá).

**Không làm:** không đổi giao diện, quyền, chữ; không migrate, không quét sửa dữ liệu cũ; không đổi luật "gỡ GV khỏi lớp thì Case ở người đang giữ". Thấy chỗ khác cùng gốc thì ghi vào mô tả PR, không tự sửa.

**Phép kiểm (K19, K22; phép nào cũng chạy trên main trước để thấy đỏ):** lớp B chưa có GV: A → B lần đầu; A → C → B lúc đang chờ chuyển và lúc đang chờ nhận; A → B → A; A → B rồi B có GV (kỳ cuối xong trước và sau); B có GVCN mà thiếu GV môn; B có GV hẹn ngày; xếp GV rồi Hoàn tác, rồi xếp người khác; Hoàn tác từng lần chuyển; chuyển cả lớp; HV rời hết lớp; GV cũ mất vai có và không có Head; GV cũ cũng dạy B; Case không kỹ năng; "Bàn giao ngay"; khoá chống trùng; quét hai lần liền không sinh thêm chuông.

**Tốc độ + compute 32f:** không thêm câu SQL ở lượt quét khi đọc (dòng giữ lâu hơn chỉ thêm dòng vào câu sẵn có); đường chuyển lớp đọc / ghi cả lô, không theo Case; ghi số câu trước / sau của lượt quét và lệnh chuyển, trần ở `tocDoDuong.ts`. Cloud, nhánh `claude/dot-32f-lop-chua-co-gv`, Opus 5.6 · medium (phương án B Sonnet 5.6 · high). PTA thử trên `mig.sqlite` rồi gộp.
