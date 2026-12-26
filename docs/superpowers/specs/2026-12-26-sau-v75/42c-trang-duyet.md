# 42c · Trang Duyệt

> Phiên code: dùng `superpowers:subagent-driven-development` hoặc `superpowers:executing-plans`, làm từng việc, đánh dấu ô `- [ ]`. Đọc kèm: `ke-hoach.md` mục 3 và 42c · N334, N362 mục 11, N399, N493, N494, N495 ⑪, N508 ở `plan.md` · `../2026-12-26-gop-y-v75/`: `lan-1.md` B4, `lan-2.md` B1, `lan-3.md` B2, `lan-4.md` phần dùng chung, `lan-5.md` mục 1 · `DESIGN.md` T1 đến T7.

## 1. Đích

Head mở trang Duyệt: bên trái là danh sách yêu cầu, bên phải là đủ thông tin để quyết: đang thế nào, xin đổi gì, vì sao, duyệt thì sao, từ chối thì sao, không trả lời thì sao. Quyết xong thẻ kế tự mở. Mọi loại yêu cầu chung một khung.

**Cách làm:** nâng cấp trang đang có. Máy chủ thêm **một** trường `truong` vào thẻ, ghép từ dữ liệu đã nạp sẵn: 0 câu SQL thêm. Web thêm **một** thành phần `KhungYeuCau`, thay phần thân ở mọi dạng của `TheYeuCau`; ô Từ chối, Trả lời, Sửa, Rút, Hoàn tác giữ nguyên mã. `tieuDe`, `phu`, `dong`, `neuDuyet` giữ trong DTO vì phép kiểm cũ và chỗ gọi khác còn đọc.

- **Nhánh:** `claude/dot-42c-trang-duyet`, một PR. **Model:** Opus 5.6 · high. **Phương án B:** Sonnet 5.6 · xhigh. **Migrate:** không. **Quyền:** không đổi.
- **Phải vào main trước**, và phiếu này dựa vào:

| PR | Dựa vào gì |
|---|---|
| 39b-2 | Loại thẻ thứ 22, `ket_thuc_pa`: `duLieu.followupId`, chữ "Nếu duyệt: PA dừng từ ngày duyệt, Case còn mở", chỉ Rút |
| 41b | Thẻ `bo_buoc_sos` mang cả bước và kỹ năng (`duLieu.buoc`, `duLieu.kyNang`); 41b đã ghi "bố cục thẻ để 42c" |
| 40b | Tab Ý thức của lớp (`ClassYThucCard.tsx`), nơi CX duyệt |
| 49b | Chuông mỗi yêu cầu một tin, link `?nhom=duyet&the={id}`; tin chưa đọc tự mất khi thẻ hết chờ. Phiếu này không gửi thêm tin |
| 39a-2, 39g | Panel rộng 720, khối đầu `.kgv`, khung gạch, mũi mở |

- **Không chạy cùng lúc:** 39b, 40b, 40c, 41b, 41c, 42a, 42e, và phiếu nào đụng `loaiYeuCau.ts`, `yeuCau.ts`, `TheYeuCau.tsx`, `CasePanel.tsx`, `HoTroHocVienTab.tsx`.
- **Khung:** màn 5, `thiet-ke/v75/y/a-5-duyet.js` (`A.khungDy` là khung kẻ, `dauThe` là đầu thẻ), `a-9.css` (`.a-dy*`); Yêu cầu của tôi ở `c-4-phu.js` (`veYeuCau`). **Không chép hai chỗ:** khung cho tích nhiều loại một lúc (câu ②); khối "việc vừa sinh" sau khi duyệt là của 43c.

## 2. Kê loại thẻ (`LOAI_YEU_CAU`, 21 khoá, sau 39b-2 là 22)

| Nhóm | Còn sinh mới | Chỉ còn thẻ cũ |
|---|---|---|
| Học thuật | `de_xuat_pa` (cả Đổi PA, PA khác), `xin_y_kien`, `giu_pa_gv`, `khong_theo_doi`, `xin_xoa` (Case, PA, kết quả PA), `ket_thuc_pa` (39b-2) | `ke_hoach_bo_tro` |
| Ý thức | `y_thuc` (không nâng, vượt, ngoài thang, đổi bậc), `sua_khai_bac` | |
| Ý thức, không qua chờ duyệt | `thu_hoi_y_thuc`: áp ngay, sinh ra đã là "đã duyệt" (N125), chỉ ở Đã xử lý | |
| Dời lịch Test | | `lich_thi`: mã không còn chỗ tạo thẻ |
| Thông tin HV | `sua_thong_tin` (Target, Lộ trình, Khác), `de_xuat_chuyen_lop` | trường `lich-mt` của `sua_thong_tin` |
| Công việc | `doi_han`, `bo_phoi_hop`, `bo_buoc_sos` | |
| Báo Head | | năm loại `bao_len_*`: không ở Chờ duyệt, còn ở Đã xử lý |

Thẻ cũ không có định nghĩa `truong` riêng thì dùng khung suy từ `dong` và `neuDuyet`, nên vẫn mở được. Bản chép 25/12: đang chờ 4 thẻ (1 `de_xuat_pa`, 3 `sua_khai_bac`); 311 thẻ xử lý trong 30 ngày.

## 3. Bảng tệp

| Tệp | Làm gì |
|---|---|
| `shared/domain/yeuCauDuyet.ts` | Kiểu `TruongYeuCau`, `TheYeuCauDto.truong`, `tomTatYeuCau`, `locTimYeuCau` |
| `server/src/duyet/loaiYeuCau.ts` | `moTa` trả thêm `truong`; thêm cột vào câu `nap` sẵn có |
| `server/src/duyet/yeuCau.ts` | `theRa` ghép `truong` và câu "Không trả lời" (`cauKhongTraLoi`) |
| **Thêm** `web/src/modules/duyet/KhungYeuCau.tsx` | Khung kẻ liền, chỉ vẽ |
| **Thêm** `web/src/modules/duyet/BangDaXuLy.tsx` | Bảng Đã xử lý |
| `web/src/modules/duyet/{HopChoDuyet,DsDuyet,TheYeuCau,YeuCauCuaToi}.tsx` | Hai cột, hàng lọc, đầu thẻ, dòng danh sách, Yêu cầu của tôi |
| `web/src/modules/congViec/HoTroHocVienTab.tsx` | Tab Duyệt hết bề ngang, đầu trang đếm theo bộ lọc |
| `web/src/index.css` | `.dyc-*` thêm lưới hai cột và khung |
| **Thêm** `server/src/tests/prDot42c.tests.ts` (đăng ký cuối `run.ts`), `shared/i18n/en/dot42c.ts` | Phép kiểm, bản Anh |

## 4. Các việc

Lệnh chung, gọi là **KIỂM**: `npm run build:server && PISA_CHI_TEP=prDot42c node dist-server/server/src/tests/run.js`. Đỏ trước là thấy đúng tên phép trong "KHÔNG ĐẠT"; xanh là "0 KHÔNG ĐẠT", mã thoát 0. Đổi web thì thêm `tsc` của web.

### Việc 1 · Máy chủ trả theo trường
- [ ] **Kiểu** (shared): `TruongYeuCau = { ht: string[]; dn: string[]; nhanHt?: string; nhanDn?: string; lyDo: string | [string, string][] | null; canCu: [string, string][]; duyetThi: string | null; tuChoiThi: string | null; khongTraLoi: string | null }`. Phần tử đầu của `ht`, `dn` là dòng đậm. `TheYeuCauDto.truong: TruongYeuCau`.
- [ ] **`moTa`** trả thêm `truong?: Partial<TruongYeuCau> & { quaHan?: string }`; `quaHan` là vế sau dấu hai chấm của câu tự duyệt. Khai cho mọi loại còn sinh mới theo bảng dưới. Tên HV, người gửi, ngày gửi không nằm trong `truong`: đầu thẻ đã có.
- [ ] **`theRa`**: loại không khai `truong` thì `dn` = `[tieuDe, ...dong]`, `duyetThi` = `neuDuyet`, `lyDo` = `null`. `lyDo` mặc định = `ly_do` của thẻ.

| Loại | Hiện tại | Đề nghị | Căn cứ (ngoài Điểm) | Từ chối thì |
|---|---|---|---|---|
| `de_xuat_pa` | PA đang chạy, hoặc "Chưa có PA" | PA mới · nội dung · Người dạy | Mô tả Case, Kết quả gần nhất | Case giữ như nay |
| Đổi PA, PA khác | PA gốc | PA mới · nội dung · Người dạy | Kết quả gần nhất | PA cũ chạy tiếp |
| `giu_pa_gv` | PA quy chế | Giữ PA của GV · nội dung | | PA quy chế chạy từ hôm nay, cùng PA đang chạy |
| `ket_thuc_pa` | PA đang chạy · nội dung | Kết thúc PA | Kết quả gần nhất | PA chạy tiếp |
| `xin_y_kien` | nhãn "PA đang chạy" | nhãn "Câu hỏi": `ly_do`; `lyDo` = `null` | Kết quả tuần, ghi chú | không có |
| `khong_theo_doi` | Tên Case | Bỏ Case | Mô tả Case | Case giữ nguyên |
| `xin_xoa` | Tên Case / PA · số PA, số kết quả | Vào Thùng rác · Khôi phục được trong 30 ngày | | Giữ nguyên |
| `y_thuc` | Bậc hiện tại hoặc lần cũ (`nhanCu`) · n vi phạm, bậc kế tiếp | Bậc xin | Vi phạm, Bằng chứng: `KhoiDuyetYThuc` như nay | GVCN xử lý lại; đổi bậc: lần cũ giữ nguyên |
| `sua_khai_bac` | Bậc đã khai | Bậc mới · ngày / tháng | | Giữ bậc đã khai |
| `sua_thong_tin` | Giá trị cũ, "Chưa có" | Giá trị mới | | Giữ giá trị cũ |
| `de_xuat_chuyen_lop` | Lớp đang học | Lớp xin · từ tuần | | HV ở lại lớp |
| `doi_han` | Hạn cũ | Hạn mới | Việc | Hạn giữ nguyên |
| `bo_phoi_hop`, `bo_buoc_sos` | Tên bước, kỹ năng | Bỏ n phần; `lyDo` = cặp tên – lý do | | Việc chạy, hạn tính lại như `chayLaiSauDung`, `chayBuocBiBo` |

- [ ] **Cột thêm vào câu `nap` đang có** (không câu mới): `de_xuat_pa` thêm PA đang chạy, mô tả Case (`case_issues.observation`, `role = 'primary'`), kết quả gần nhất (`case_followups`), đều bằng câu con theo chỉ mục `case_id` / `intervention_id`; `khong_theo_doi` thêm mô tả Case; `xin_y_kien` thêm tên PA; `de_xuat_chuyen_lop` không thêm (lớp đang học = `ngu.lop`).
  "Điểm" không vào `canCu`: web vẽ từ `diemHv` (đã có khi `boiCanh=1`), Đã xử lý và Yêu cầu của tôi không có dòng này. Loại nào thẻ không lưu đủ (bậc hiện tại của `y_thuc` cũ) thì bỏ dòng đó, không đoán.
- [ ] **Phép đỏ** `42c-1a`: tạo đủ từng loại còn sinh mới qua đường thật, mỗi thẻ có `ht[0]`, `dn[0]`, `duyetThi` khác rỗng; `xin_y_kien` có `nhanDn === 'Câu hỏi'`, `tuChoiThi === null`. Ví dụ `sua_thong_tin` Target 6.5 → 7.0: `ht[0] === 'Target 6.5'`, `dn[0] === 'Target 7.0'`. `42c-1b`: một dòng `bao_len_mini_test`, một `ke_hoach_bo_tro` chèn tay: đọc ở Đã xử lý không ném lỗi, `dn[0] === tieuDe`.
- [ ] KIỂM xanh. Commit `42c: thẻ trả theo trường`.

### Việc 2 · Câu "Không trả lời" (N334)
- [ ] `cauKhongTraLoi(r: YeuCauRow, ngu: NguCanhThe, quaHan: string | null): string | null` ở `yeuCau.ts`, gọi trong `theRa`. Thứ tự:
  1. Thẻ không còn chờ: `null`.
  2. `loi_tu_duyet`: "Head đã huỷ, chờ Head trả lời lại" (`HEAD_DA_HUY`) hoặc "Chưa làm theo được: {lý do}".
  3. `y_thuc`, `sua_khai_bac` có hạn: "Hết {ngày} web chốt theo GVCN: {quaHan}".
  4. `giu_pa_gv`: "Hết {ngày} web giữ PA của GV". `lich_thi`: "Hết {ngày} web huỷ {kỹ năng}".
  5. `ngu.tuDuyetHet` có thẻ: "Hết {ngày} web tự duyệt: {quaHan}".
  6. Thẻ `bo_phoi_hop` gửi trước N334: "Hết {ngày} đề nghị tự đóng, bước chạy lại".
  7. Còn lại (`xin_y_kien`, `sua_thong_tin` trường Khác): "Vẫn chờ Head trả lời".
- [ ] Bỏ hai chỗ đang nói điều này theo kiểu khác: `cauQuaHan` (`TheYeuCau.tsx`), dòng "Quá … chưa trả lời" trong `dong` của `giu_pa_gv` và `bo_phoi_hop`. `quyCheDuyet` (`quyCheVanHanh.ts`) chỉ `PanelDuyet` gọi, nói lại đúng ý này: bỏ hàm.
- [ ] **Phép đỏ** `42c-2`: hạn 16/09/26. `doi_han` sang 24/09/26: "Hết 16/09/26 web tự duyệt: hạn thành 24/09/26". `y_thuc` không nâng, giữ RP 1.1: có "chốt theo GVCN". `xin_y_kien` và `sua_thong_tin` Khác: "Vẫn chờ Head trả lời". Từng loại: câu có "tự duyệt" khi và chỉ khi chạy `quetYeuCau` ngày 17/09/26 thì thẻ đó hết chờ (so chữ với việc máy làm thật, không so với bảng tay).
- [ ] KIỂM xanh. Commit `42c: nói rõ không trả lời thì sao`.

### Việc 3 · Khung một thẻ
- [ ] `KhungYeuCau({ yc, dn, cuoi, chiDoc }: { yc: TheYeuCauDto; dn?: ReactNode; cuoi?: [nhan: string, chu: string]; chiDoc?: boolean })`: khung kẻ liền, nhãn nhạt trên giá trị đậm: Hiện tại | Đề nghị · Lý do · Căn cứ (cặp nhãn – giá trị, có Điểm từ `DongDiem`) · Duyệt thì | Từ chối thì · Không trả lời. Ô rỗng không vẽ; một trong hai ô cạnh nhau rỗng thì ô kia hết bề ngang. `chiDoc` bỏ Căn cứ, Duyệt thì, Từ chối thì. Dữ liệu là `dl`/`dt`/`dd`. `dn` thay ô Đề nghị khi có điều khiển (chọn tuần của thẻ `lich_thi` cũ).
- [ ] `TheYeuCau`: các dạng `dong`, `panel`, `gon` và thẻ thường thay khối `dong` + "Sau khi duyệt" + `noiTruoc` bằng `KhungYeuCau`. Dạng `gon` (Case, Hồ sơ HV, trang Test) vẫn thu một dòng tóm tắt, bấm "Xem thêm" mới ra khung. Giữ trong thẻ: `KhoiDuyetYThuc`, `+ Thêm PA` ở Xin ý kiến, ô tích "Nhờ TVV báo lại PH", "Bạn tự gửi · tự duyệt được", Lịch sử · n, Mở ›, Sửa…, Rút, `KetQua`.
- [ ] **Đầu thẻ** (chỉ dạng ở cột phải và `PanelDuyet`): tiêu đề "{loại} · {HV}", dòng phụ chip SOS · lớp · vế sau của tiêu đề; khối `.kgv.co-ht`: ô trái Duyệt, Từ chối (Xin ý kiến: Trả lời; Chuyển lớp: "Xem phiếu", Từ chối) | Người gửi (`NguoiAnh`, vai) | Hạn. Từ chối mở ô lý do ngay dưới nút, gõ xong gửi ở đó.
- [ ] Tuyến (`TuyenDuyet`) thành mục gập, bấm mở mới gọi máy chủ; loại như nay (`vi_pham`, `cap_bac`), thêm `phoi_hop` cho `bo_phoi_hop`, `bo_buoc_sos` (khoá = `duLieu.attemptId`, đường `/tuyen/:loai/:khoa` nhận sẵn).
- [ ] **Phép đỏ** `42c-3a` (dựng HTML bằng `react-dom/server`, mẫu `prDot25d`): thẻ Đổi PA đủ bảy nhãn đúng thứ tự; Xin ý kiến có "Câu hỏi", không có "Từ chối thì"; `chiDoc` không có "Căn cứ". `42c-3b`: thẻ `gon` chưa mở không có nhãn "Hiện tại"; Tuyến chưa mở thì không có request `/tuyen/`.
- [ ] KIỂM xanh. Commit `42c: một khung cho mọi loại thẻ`.

### Việc 4 · Hai cột và thẻ kế
- [ ] `HopChoDuyet`: khi không `gon` và `useManHinh('(min-width: 1100px)')`: lưới `minmax(300px, 5fr) minmax(0, 8fr)`, trái `DsDuyet` (`dang="cot"`), phải thẻ đang chọn. Hẹp hơn, hoặc `gon` (panel Chờ duyệt ở Tổng quan, 720): mở tại dòng như nay. Đang có chữ gõ dở (`dangO`) thì không đổi kiểu khi kéo cửa sổ, vì gắn lại thẻ sẽ mất chữ.
- [ ] Dòng trái: ô tích (chỉ `hangLoat`) · tên HV · lớp · hạn · loại · tóm tắt "cũ → **mới**" từ `tomTatYeuCau(y: TheYeuCauDto): { cu: string | null; moi: string }`. Dòng trái không còn nút Duyệt / Từ chối. `phanBietLan` giữ. Dòng là nút, `aria-current` ở dòng đang mở.
- [ ] Thẻ mở đầu: `?the=` nếu có, không thì dòng đầu đang thấy. Bấm dòng khác khi còn chữ gõ dở: hỏi bằng `hoiTruocKhiDoi`. Chọn dòng **không** ghi `the` vào địa chỉ. `theDaXuLy` (thẻ đã có người xử lý) hiện ở cột phải, chỉ đọc.
- [ ] Quyết xong: mở thẻ kế theo thứ tự đang thấy (hết thì thẻ trước), đưa con trỏ bàn phím về **dòng** của thẻ kế, khoá nút quyết 500 ms. Hoàn tác: thẻ về danh sách và mở lại đúng thẻ đó. Hàm thuần `theKeTiep(ds: readonly number[], vuaXong: readonly number[]): number | null` ở shared.
- [ ] **Phép đỏ** `42c-4a`: `theKeTiep([1,2,3],[2]) === 3`, `([1,2,3],[3]) === 2`, `([1],[1]) === null`, `([1,2,3,4],[2,3]) === 4`. `42c-4b`: `tomTatYeuCau` của `doi_han` = `{ cu: '17/09/26', moi: '24/09/26' }`; Xin ý kiến `cu === null`.
- [ ] KIỂM xanh. Commit `42c: hai cột, xong thì mở thẻ kế`.

### Việc 5 · Hàng lọc và chọn nhiều
- [ ] Một hàng trong `khuLoc`: ô tìm `.cv-tim` · Mọi loại ▾ (`MenuDong`, ghi `phan`, mỗi mục kèm số từ `data.dem`) · Mọi lớp ▾ (`ChonLop gon`, ghi `lop`) · Chờ duyệt | Đã xử lý (`BoLocDoan`, ghi `xem`). Bỏ dãy `ChipLoc`. Giữ: chip "Quá hạn ✕" khi vào bằng `?qua-han=1`, dòng "n yêu cầu ở chi nhánh khác · Xem ›", mọi link cũ.
- [ ] `locTimYeuCau(ds, q)` ở shared: tìm không dấu trong tên HV, lớp, tiêu đề, người gửi, trên danh sách đã tải: 0 request. Rỗng: "Đã duyệt hết"; lọc không ra: "Không có yêu cầu nào khớp" + Bỏ lọc.
- [ ] Đầu trang ("n chờ duyệt · m quá hạn") đếm đúng số đang lọc; số ở cột mục giữ nguyên nguồn `/yeu-cau/dem`.
- [ ] Chọn nhiều: luật `chonMot`, `chonHet`, `tuChoiChungDuoc`, `TRAN_HANG_LOAT` giữ nguyên. Thanh "n đã chọn · Bỏ chọn · Duyệt n yêu cầu · Từ chối" đứng trên hai cột. Gõ tìm làm dòng đã chọn khuất: bỏ chọn dòng đó, không gửi thứ không nhìn thấy.
- [ ] Cỡ một lượt hiện: 20 ở trang, 5 ở `gon`, rồi "Xem thêm" như nay.
- [ ] **Phép đỏ** `42c-5a`: `locTimYeuCau(ds, 'ha')` ra HV tên "Hà", `'ft 101'` ra đúng lớp, chuỗi rỗng ra cả danh sách. `42c-5b`: chỉ `de_xuat_pa`, `lich_thi` có `hangLoat`; gửi duyệt nhiều lẫn hai loại vẫn bị máy chủ từ chối như nay.
- [ ] KIỂM xanh. Commit `42c: hàng lọc, chọn nhiều`.

### Việc 6 · Đã xử lý và Yêu cầu của tôi
- [ ] `BangDaXuLy({ ds, dangHuy, onHuy, onXong })`: Học viên + lớp | Yêu cầu | Kết quả | Lý do | Người duyệt + ngày | Huỷ quyết định (khi `coTheHuy`). Kết quả lấy `nhanThe`; web tự làm: "Web tự duyệt", người duyệt "Web", lý do `lyDoDong`. Bấm dòng mở `KhungYeuCau` ngay dưới, kèm Sửa trả lời…, Mở ›. 20 dòng, "Xem thêm".
- [ ] `YeuCauCuaToi`: phần mở của dòng dùng `KhungYeuCau chiDoc`, `cuoi` = `['Không trả lời', …]` khi còn chờ, `[người duyệt, lời]` khi đã xử lý. Giữ ba nhóm Bị từ chối, Đang chờ, Đã xử lý, và Sửa…, Rút, gửi lại, lý do từ chối hiện ngay ở dòng.
- [ ] **Phép đỏ** `42c-6`: Head huỷ quyết định từ bảng: thẻ về `cho`, đúng một dòng; thẻ quá hạn web tự duyệt ra "Web tự duyệt"; GV gửi thấy thẻ của mình có `truong`, **không** có `diemHv`.
- [ ] KIỂM xanh. Commit `42c: Đã xử lý, Yêu cầu của tôi`.

### Việc 7 · Quyền, bản Anh, soi màn
- [ ] **Phép** `42c-7a` (xanh từ đầu, giữ cho khỏi lệch): Head, GĐCN, QT mở hộp được; CX, Admin, TVV, GV bị 403. CX duyệt thẻ `y_thuc` ở tab Ý thức của lớp được, `sua_khai_bac` bị 403. Head chi nhánh khác không thấy thẻ.
- [ ] `42c-7b`: mọi chữ mới trong `truong` có bản Anh ở `dot42c.ts` (web dịch bằng `dich()` theo mẫu, thiếu là lộ chữ Việt).
- [ ] Sửa theo bố cục mới các phép đọc mã nguồn: `prUiConLai` (UICL-7, V8-CV), `prDuyetQl`, `prRa05`, `prRa20a`, `prOv15h1`, `prCongViecMoi`, `prDot10`, `prDot25a`, `prUxfB`, `prDonA`, `pr6cPanelAp`, `thanhPhanChung`. Chỉ đổi chỗ nói về hình; phép về quyền, hoàn tác, lỗi gửi lô không được nới.
- [ ] Đo cột ở 1280, 1440, 1920, và mở hẹp rồi kéo rộng (`scripts/do-thang-cot.mjs`): không chữ nào đè cột bên. Ảnh cặp khung | web, sáng và tối: Đề xuất PA, Đổi PA, Xin ý kiến, Không nâng bậc, Chuyển lớp, Bỏ bước, Đã xử lý, rỗng, Yêu cầu của tôi, panel ở Tổng quan. Commit `42c: bản Anh, soi màn`.

## 5. Thao tác cũ → mới

| Thao tác đang có | Sau 42c |
|---|---|
| Duyệt / Từ chối ngay ở dòng | Ở đầu thẻ bên phải; panel Tổng quan và màn hẹp giữ ở dòng |
| Bấm dòng để mở dưới dòng, mở nhiều dòng một lúc | Bấm dòng mở bên phải, một thẻ một lúc |
| Trả lời, Sửa trả lời, + Thêm PA, Xem phiếu chuyển lớp, "Đã làm gì" ở Sửa thông tin Khác | Giữ |
| Dãy nút tròn lọc loại, Đã xử lý | Hai menu và một đoạn chọn |
| Duyệt nhiều, Từ chối nhiều, lỗi từng dòng, đối soát sau lỗi mạng | Giữ |
| Hoàn tác, Huỷ quyết định, Lịch sử · n, Mở ›, chip SOS, dòng điểm | Giữ |
| Vi phạm và bằng chứng của thẻ Ý thức | Giữ, ở Căn cứ |
| Tuyến mở sẵn trong thẻ Ý thức | Gập, bấm mới tải |
| Link chuông, `?the=`, `?phan=`, `?lop=`, `?qua-han=1`, `?xem=` | Giữ |
| Sửa…, Rút của người gửi | Giữ |

## 6. Năm chỗ dễ sai

1. Chữ "Không trả lời" nói một đằng, máy làm một nẻo. → `42c-2` so với kết quả `quetYeuCau` thật.
2. Bấm đúp Duyệt thì thẻ kế bị duyệt luôn. → khoá 500 ms, con trỏ về dòng chứ không về nút; thử bằng hai lần Enter liền, chỉ một thẻ đổi.
3. Đổi thẻ, đổi lọc, kéo cửa sổ làm mất lý do đang gõ. → `hoiTruocKhiDoi`, giữ kiểu khi `dangO`; bấm thử cả ba.
4. Thẻ cũ hoặc PA đã xoá làm trắng trang. → `42c-1b`, thêm một `de_xuat_pa` trỏ PA không còn: vẫn mở, ghi "PA đã xoá".
5. Đổi `TheYeuCau` làm hỏng chỗ khác dùng chung: Case, Hồ sơ HV, trang Test, tab Ý thức, Tổng quan. → `42c-3b` và ảnh từng chỗ.

## 7. Tốc độ

- Số câu không tăng: `/yeu-cau?hop=cho-duyet&boiCanh=1` đo 19 (trần 29); không cờ 16 (26); Đã xử lý trần 24; `cua-toi` 13 (23). Không nâng trần câu nào. Số dòng đọc có thể tăng nhẹ vì câu con (trần 468 / 470 và 91): ghi số trước và sau.
- Mở trang: 1 request danh sách như nay. Đổi thẻ: 0 request, trừ thẻ Ý thức (vi phạm, bằng chứng) và khi bấm mở Tuyến. Tìm: 0. Sau khi quyết: tải lại danh sách và số đếm như nay.

## 8. Câu cần PTA quyết

| # | Câu | Khuyến nghị; khi chưa có trả lời thì làm theo |
|---|---|---|
| ① | Phiếu ghi nhãn "Quá hạn", khung ghi "Không trả lời" | Theo khung |
| ② | Khung cho tích nhiều loại một lúc, phiếu chỉ cho loại đang duyệt nhiều | Theo phiếu: chỉ Đề xuất PA (và Dời Test cũ), một loại một lúc |
| ③ | CX không có trang Duyệt, chỉ duyệt thẻ Ý thức ở tab của lớp | Giữ: mở trang cho CX là đổi quyền |
| ④ | Dời lịch Test không còn thẻ mới, khung vẫn vẽ | Chỉ giữ cho thẻ cũ, không dựng thêm; ô chọn tuần dùng mã đang có |
| ⑤ | Thẻ ở Case, Hồ sơ HV, trang Test có dùng khung mới không | Có, khi bấm "Xem thêm": một khung cho mọi loại thẻ |
| ⑥ | Tuyến đang mở sẵn (N72 ②), khung gập | Gập theo khung mới hơn, bớt một request mỗi thẻ |

**PTA 26/12:** mọi câu theo khuyến nghị.

## 9. Lời giao

```text
Bạn làm phần 42c của Đợt 42 trong repo PISA Tracking. Model Opus 5.6, effort high (phương án B: Sonnet 5.6, xhigh). Trả lời tiếng Việt. Chủ SP đang đi vắng: đừng hỏi, chỗ chưa rõ ghi [XM] rồi làm tiếp.
1. `git fetch`, tạo nhánh `claude/dot-42c-trang-duyet` từ `origin/main`. Kiểm trên `origin/main` đã có `docs/superpowers/specs/2026-12-26-sau-v75/42c-trang-duyet.md` và các PR 39a-2, 39b-2, 39g, 40b, 41b, 49b. Thiếu thì dừng và báo.
2. Đọc `CLAUDE.md`; `ke-hoach.md` cùng thư mục, mục 3 và phiếu 42c; rồi `42c-trang-duyet.md`, cả dòng "PTA" ở cuối mục 8 nếu có (thắng khuyến nghị). Số dòng có thể đã lệch: tìm theo tên hàm.
3. Dựng khung để xem: `node thiet-ke/v75/dung.mjs <tệp ra>`, mở bằng trình duyệt, chọn màn 5. Khung quyết định hình; `plan.md` N479 đến N511 quyết định tính năng; mọi thao tác web đang có phải còn (K11). Trái nhau thì theo khung và ghi lại, trừ chỗ phiếu ghi chủ SP hoặc PTA đã chốt.
4. Làm Việc 1 đến 7: phép kiểm đỏ trước, rồi mới sửa mã; xong việc nào commit việc đó. Có giao diện thì gọi skill `thiet-ke` đầu tiên. Mở app bằng dữ liệu mẫu, chụp từng màn vừa sửa ở 1440 và 1280, sáng và tối, đặt cạnh khung rồi tự soi.
5. Xong mọi việc: gộp `origin/main`, chạy `npm run check` một lần. Đạt là EXIT 0 và mọi bước `kiem-*` đều xong.
6. Ghi `ban-giao-42c.md` cùng thư mục (có mục "Để bấm thử cuối") và `khop-khac.md`; push nhánh, mở PR NHÁP. Mô tả PR có bảng câu K19, dòng "Tốc độ + compute" với số đo trước và sau, kết quả đo cột, dòng cuối của check. Rồi dừng, không tự gộp.
Chỗ kế hoạch chưa nói thì chọn cách ít đổi nhất và ghi [XM] vào tệp bàn giao. Không deploy, không ghi DB thật, không đọc `.env`, không commit ảnh. Commit và PR không có dòng ghi công.
```
