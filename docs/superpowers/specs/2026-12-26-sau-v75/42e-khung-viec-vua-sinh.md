# 42e và 43c · Khung việc vừa sinh

> Phiên code: dùng `superpowers:subagent-driven-development` hoặc `superpowers:executing-plans`, làm từng việc, đánh dấu ô `- [ ]`. Đọc kèm: `ke-hoach.md` phiếu 42e, 43c · `../2026-12-26-gop-y-v75/theo-doi.md` mục 2, T2, mục 4 · N494 mục 6 ⑩ và mục 8 ②, N499 ⑦ ⑧, N367, N409, N480 ①, N495 ⑮, N500 ở `plan.md`. Đường tệp web viết tắt từ `web/src/modules/`. Số dòng có thể lệch: tìm theo tên hàm.

## 1. Đích

Bấm lưu một thao tác có giao việc thì thấy ngay việc đó tại màn đang đứng: ai nhận, hạn nào, sửa được luôn, Hoàn tác được luôn. Đóng thì đứng lại đúng chỗ cũ. TVV hỏi tình hình thì tuyến đi đủ ba bước, GVCN trả lời xong là TVV có việc báo PH.

**Cách làm và vì sao**
- **Khung là `PanelViec` đang có**, không dựng khung thứ hai: người, hạn, mô tả, Tuyến, Nhật ký, quyền có sẵn, sửa ở đó là sửa chính việc. Chỉ thêm một hàng ở đầu ("✓ Đã giao cho …", Hoàn tác, hàng chọn việc) vào khe `tin` của `BocThan`, chỗ `HangDaGiao` đang đứng.
- **Máy chủ không lập bảng tên việc mới, không sửa từng hàm ghi.** Lưu xong, đọc Tuyến của đúng việc đó bằng `dungTuyenLo`: tên, người, hạn, quyền xem đã đúng ở đó. Việc chính (43c) đều qua một hàm `taoViecChinh`, nên ghi nhớ ở đúng một chỗ.
- **Hai cách hiện:** đang đứng trong khung có Tuyến của chính việc đó (SOS, lần xử lý vi phạm) thì **ở lại**, bước vừa chạy được tô, đầu khung có hàng chọn việc. Còn lại thì **bật khung**.

| | 42e | 43c |
|---|---|---|
| Nhánh | `claude/dot-42e-khung-viec` | `claude/dot-43c-khung-viec-tiep`, cắt từ main sau 42e, 43b |
| Việc | 1 đến 7: tình hình ba bước, nền, vi phạm, SOS | 8 đến 13: chuyển lớp, đổi GV, sự kiện HV, cuối khoá, duyệt, "Xem việc" |
| Phải vào main trước | 40b, 41b | 42e, 43b; 39d (cùng `giaoViec.ts`); 40c-2 (ba hướng của `tuyenLe`) |

- **Model:** Opus 5.6 · high. **Phương án B:** Sonnet 5.6 · xhigh. **Migrate:** không (`viec_bao_ph.tinh_hinh_id` và chỉ mục duy nhất của nó đã có).
- **Quyền:** không mở thêm. `viecSinh` chỉ chứa việc người bấm xem được; ai ngoài quyền đọc thì mở khung chỉ xem như bấm bước Tuyến nay. Có đường mới trả dữ liệu nên chạy `/security-review`.
- **Không chạy cùng lúc:** 40b, 40c, 41b, 41c, 42a, 42c, 42d, 43a và phiếu nào đụng `tuyen.ts`, `PanelViec.tsx`, `routes/index.ts`, `baoPhTvv.ts`.
- **Khung:** `thiet-ke/v75/y/c-0-chung.js` (`CHUNG.viecVuaGiao`, `A.VE.vuaGiao`), `c-0-chung.css` (`.c-vg`, `.c-vg-ds`); nơi gọi ở `b-1-tinh.js`, `b-2-vi-pham.js`, `a-4-sos.js`, `a-6-chuyen.js`, `b-3-dau-ra.js`.

**Xem trên mã (26/12)**

| Hỏi | Trả lời |
|---|---|
| Cột nối việc báo PH với câu hỏi | Có, dùng chung hai chiều. Nhưng `ghiKetQuaBaoPh` ghi thẳng `tinh_hinh_hoc_tap.trang_thai` theo việc TVV: để nguyên thì TVV bấm "Chưa liên hệ được" là câu của GVCN tự mở lại. Phải chặn (Việc 1) |
| GVCN trả lời ở đâu | Hai đường, cùng vào `traLoiTinhHinh`: hộp ở hồ sơ (`/tinh-hinh/:id/tra-loi`) và nút Hoàn thành ở khung việc (`hoanThanhViec`) |
| Máy tự chốt sau 7 ngày (`tuChotTinhHinh`) | Không có trả lời thật: không sinh việc, không hiện bước ba |
| Dữ liệu thật (bản chép 25/12) | 4 câu TVV hỏi, đều đã trả lời: không câu nào sinh việc (N325) |
| "Thêm bước" SOS (`PhoiHopSosSection.tsx:420`) | Mã không ai gọi: bỏ khỏi phiếu, không xoá mã |

## 2. Bảng tệp

| Tệp | Làm gì |
|---|---|
| `server/src/yThuc/{tinhHinh,baoPhTvv,tuyen}.ts`, `server/src/worklist/giaoViec.ts` | Tình hình ba bước; `viecSinhCua` |
| `server/src/platform/nguCanhRequest.ts`, `server/src/worklist/tuyenChinh.ts`, `server/src/classes/lienPhongBan.ts` | 43c: nhớ việc chính vừa tạo hoặc vừa dùng lại |
| `server/src/routes/index.ts` | Các đường ở Việc 3, 8 trả thêm `viecSinh` |
| **Thêm** `shared/domain/viecSinh.ts` (xuất ở `index.ts`) | Kiểu `ViecSinh`, hàm gộp "n HV" |
| **Thêm** `web/src/modules/congViec/ViecVuaSinh.tsx` | Kho, hook `useViecVuaSinh`, hàng đầu khung, chỗ mở chung |
| `web/src/App.tsx`, `congViec/PanelViec.tsx`, `yThuc/KhoiTuyen.tsx`, `web/src/index.css` | Gắn chỗ mở; khe `tin`; tô bước; `.c-vg*` |
| Các màn ở bảng mục 4 | Gọi hook thay thông báo cũ |
| **Thêm** `server/src/tests/{dot42e,dot43c}.tests.ts`; `tocDoDuong.ts`, `prTinhHinh.tests.ts`, `prTuyen0.tests.ts` | Phép kiểm, trần |

## 3A. Các việc của 42e

### Việc 1 · Máy chủ: GVCN trả lời thì TVV có việc báo PH
- [ ] Phép kiểm đỏ, `dot42e.tests.ts`:
  - `1a` HV có TVV A, A hỏi, GVCN trả lời: đúng **1** dòng `viec_bao_ph` mở có `tinh_hinh_id`, hạn bằng `hanBaoPh(homNay, 'tinh_hinh')`, người giữ A. Hôm nay: 0 dòng.
  - `1b` A nhận đúng **1** tin (`bao-ph-moi:…`), không có `tinh-hinh-tra-loi:…`. CX hỏi thay, A giữ việc: A 1 tin việc mới, CX 1 tin "GVCN đã trả lời".
  - `1c` Sửa câu trả lời khi đã xong: vẫn 1 việc, 0 tin thêm. Bấm lưu hai lần: 1 việc.
  - `1d` TVV ghi "Chưa liên hệ được": câu hỏi vẫn `xong`, việc TVV vẫn mở. Ghi "Đã báo PH": việc `xong`, câu vẫn `xong`.
  - `1e` Hoàn tác trong 2 phút, việc chưa ai đụng: 0 việc, 0 tin việc mới, câu về `mo`. TVV đã ghi kết quả hoặc bình luận: việc còn, đáp án có `giuViec: true`.
  - `1f` `moLaiTinhHinh` rồi trả lời lại: vẫn 1 việc. Việc TVV đã bỏ hoặc đã xong: giữ nguyên, không đẻ việc hai.
  - `1g` HV chưa có TVV: việc về Lead TVV hoặc Head, có Gán TVV như việc Trao đổi với PH khác. Máy tự chốt sau 7 ngày: 0 việc.
- [ ] `tinhHinh.ts`: tách đoạn chèn việc của `guiTinhHinh` thành `sinhBaoPhTinhHinh(r: { id: number; student_id: number; cn: number | null }, nguoi: number, homNay: string): number` (chèn, `themTheoDoiDong` cho `nguoi`). `chotLeadBaoPh`, `theoDoiVaiBaoPh` vẫn gọi một lượt ở nơi gọi như nay. Chiều gửi của GV không đổi hành vi.
- [ ] `traLoiTinhHinh`: trong `tx`, chưa có `bp_id` và (câu đang `mo` hoặc chưa ai trả lời) thì sinh; người theo dõi thêm là GVCN vừa trả lời. Tin `tinh-hinh-tra-loi` bỏ khi người hỏi chính là người giữ việc (`nguoiGiuBaoPh`) và việc đó còn mở; việc đã xong hoặc đã bỏ thì tin vẫn gửi (câu ④). Trả `{ ok: true; sinh: boolean }`.
- [ ] `goBaoPhTinhHinh(r: any): boolean` (true = giữ lại): việc còn `mo`, `bp_so = 0`, không `coNguoiGhi` thì xoá + `donViec('bao_ph')`; ngoài ra giữ. Gọi trong `hoanTacTraLoi`, `moLaiTinhHinh`; hai hàm trả thêm `giuViec`.
- [ ] `ghiKetQuaBaoPh`: câu `UPDATE tinh_hinh_hoc_tap SET trang_thai` thêm `AND chieu = 'gv_tvv'`. Tin "TVV đã báo PH" gửi người hỏi giữ như nay; GVCN nhận tin "Có kết quả" nhờ là người theo dõi.
- [ ] Commit `42e: GVCN trả lời tình hình thì TVV có việc báo PH`.

### Việc 2 · Tuyến và chỗ đọc: đủ ba bước
- [ ] Phép kiểm đỏ:
  - `2a` Tuyến của câu TVV hỏi. Chưa trả lời: `xong, dang, cho`, 3 bước (nay 2). Đã trả lời: `xong, xong, dang`, bước ba có việc `bao_ph`. TVV báo xong: tuyến kết thúc.
  - `2b` Câu trả lời trước ngày lên bản (không có việc) và câu máy tự chốt: 2 bước, `ketThuc = true`, không bước "chờ".
  - `2c` `tinhHinhCuaEm` sau khi trả lời: `trangThai = 'mo'`, `buoc = 'bao_ph'`, `han` là hạn việc TVV, `coTheSua = false`. TVV bỏ việc: `trangThai = 'bo'`.
  - `2d` Mô tả việc của TVV là câu trả lời của GVCN; dòng Công việc ghi tên GVCN, không ghi tên TVV hỏi. Chiều GV gửi không đổi.
- [ ] `tuyen.ts` `dungTinhHinh`: sau bước `tra_loi`, có `bp` thì `buocBaoPh`, câu còn `mo` thì `baoPhCho(… sau: 'sau khi GVCN trả lời')`, còn lại không thêm. Tên bước: "TVV báo lại PH".
- [ ] `tinhHinhCuaEm`: chiều `tvv_gvcn` đã `xong` và có việc thì trạng thái, hạn, giờ theo việc TVV; thêm trường `buoc: 'tra_loi' | 'bao_ph'` vào `TinhHinhView` (máy chủ và `yThuc/kieu.ts`). Nghĩa của cột `trang_thai` trong bảng giữ nguyên (`viecDaXong.ts` đang đếm việc của GVCN bằng nó).
- [ ] Chỗ đang lấy lời GV gửi, chiều TVV hỏi thì lấy câu trả lời và người trả lời: `CAU_VIEC` + `boiCanhCua` + `viecBaoPhCuaToi` (`baoPhTvv.ts`), `th_nd` (`giaoViec.ts:283`). Hoàn tác xoá câu trả lời mà việc còn giữ thì hiện câu hỏi. Rà tiếp bằng `grep -rn "tinh_hinh_id\|tvv_gvcn" server/src shared web/src`.
- [ ] Web, bốn chỗ rẽ theo `chieu`: `yThuc/TinhHinh.tsx` (`BuocTinhHinh`, `daXuLyTinhHinh`, nay còn thông báo "Đã gửi kết quả cho TVV"), `ClassYThucCard.tsx` (`phaiTh`, `laCuaToiTh`, `moRieng`: `coTheTraLoi` đang xét trước, phải xét `buoc`), `StudentYThucSection.tsx` (`dongTinhHinh`). Ở bước ba: "Chờ TVV {tên} · hạn", người giữ có nút Ghi kết quả báo PH; kết quả báo PH đứng dưới câu trả lời.
- [ ] Hai phép cũ đổi theo luật mới, ghi rõ trong PR: `TH-8` (`trangThai` sau trả lời), `TUYEN0-8` (`ketThuc`). Phép khác đỏ thì dừng xem lại, không sửa phép.
- [ ] Commit `42e: tuyến tình hình học tập ba bước`.

### Việc 3 · Máy chủ: đáp án mang việc vừa sinh
- [ ] `shared/domain/viecSinh.ts`:
```ts
export type ViecSinh = { loai: string; id: number; ten: string; nguoi: string | null; laToi: boolean; han: string | null; gio?: string | null; xem?: string;
  em: { id: number; ten: string; lop: string | null } | null };
/** N409: cùng loại và cùng tên việc của nhiều HV đứng một ô "n HV"; giữ thứ tự. */
export function gopViecSinh(ds: readonly ViecSinh[]): { ten: string; ds: ViecSinh[] }[];
```
- [ ] `tuyen.ts`: `export function viecSinhCua(p: Principal, keys: readonly KhoaTuyen[]): ViecSinh[]`: `dungTuyenLo(p, keys)`, lấy bước `trangThai = 'dang'` có `viec`, bỏ trùng theo `loai:id`. Đọc SAU `tx`; lỗi đọc thì ghi log và trả `[]`: lần lưu đã xong không được báo hỏng.
- [ ] Đường trả thêm `viecSinh` (`routes/index.ts`), khoá đã biết sẵn, không sửa hàm ghi:

| Đường | Khoá tuyến |
|---|---|
| `POST /violations`, `/violations/nhieu` | `vi_pham:em{sid}`; HV có `vaoLan` thì bỏ (giữ "Mở lần" như nay) |
| `POST /students/:id/y-thuc/xu-ly`, `/y-thuc/xu-ly/:id/gui`, `/discipline-measures/:id/thu-hoi` | `vi_pham:{lần}` |
| `POST /tinh-hinh` · `/tinh-hinh/:id/tra-loi` | `tinh_hinh:{id}` · chỉ khi `sinh` |
| `POST /y-thuc/tra-lai` | không cần: `TraLaiView` đã có id, người, hạn, HV; web tự dựng |

- [ ] Phép kiểm đỏ: `3a` ghi cho 3 HV có GVCN khác: 3 phần tử `xu_ly`, đúng tên GVCN và hạn. `3b` xử lý bậc có họp: đúng bằng số bước đang của tuyến, có `bao_ph` và `meeting`. `3c` GV bộ môn ghi vi phạm: không chữ của vi phạm người khác, việc của GVCN mang `xem` khi GV không đọc được nó. `3d` ép `dungTuyenLo` ném lỗi: vẫn 200, `viecSinh = []`, vi phạm đã lưu. `3e` 1 HV và 8 HV: cùng số câu SQL đọc.
- [ ] Commit `42e: đường ghi trả việc vừa sinh`.

### Việc 4 · Web: chỗ mở chung và hàng đầu khung
- [ ] `ViecVuaSinh.tsx`: `useViecVuaSinh(): (ds: ViecSinh[] | undefined, o: { chu: string; hoan?: () => void | Promise<void>; so?: number; chinh?: BuocMo; them?: string }) => boolean`. Danh sách rỗng thì trả `false`, nơi gọi giữ thông báo cũ. Có việc thì cất **một** mục vào kho và mở khung, trả `true`, nơi gọi bỏ thông báo.
- [ ] Chỗ mở `<KhungVuaSinh />` gắn một lần ở `App.tsx` cạnh `NhacViec`, tải lười. Dựng dòng việc bằng `moBuocChung`, vẽ `PanelViec` trong `DauViecCongViec`, `MoViecBuoc`, `QuayLaiPanel` (chép cách của `MoChinhTheoDoi` ở `TabTheoDoi.tsx`). Loại `case` mở `NganCase`.
- [ ] Đang đứng trong một khung việc có `MoViecBuoc` thì mở tại chỗ qua nó, có "‹ Quay lại"; không thì dùng chỗ mở chung. Không khung lồng khung. Nơi gọi đóng form của mình **trước** khi mở (`khoPanelChung` sẽ đóng khung đang mở và gọi `onDong` của nó).
- [ ] `HangVuaSinh` vào khe `tin` của `BocThan` trong `PanelViec`, hiện khi `it.key` thuộc mục trong kho: "✓ Đã giao cho **{tên}**" ("bạn" khi giao cho mình; "Đã giao {n} việc" khi nhiều hoặc có `so`), chữ `them`, nút Hoàn tác sát phải. Nhiều việc: lưới `.c-vg-ds` 2, 3, 4 cột, ô ≥ 44 px, tên việc đậm, dưới là người; ô "n HV" bấm ra từng HV. Đổi ô là đổi việc trong cùng khung, đi qua `boChuRoi`.
- [ ] Hoàn tác: gọi `hoan` của nơi gọi kèm `batHoanTac(nk)` như `Toast.tsx` (việc chính vừa tự xong phải trả lại); xong thì đóng khung, lỗi thì báo và khung ở lại. Đóng khung hoặc có mục mới thì xoá mục cũ.
- [ ] Phép kiểm: `4a` `gopViecSinh`: 3 HV cùng "Xử lý vi phạm" và 1 việc khác ra 2 ô, ô đầu 3 việc. `4b` kho: gọi hai lần cùng danh sách ra 1 mục; Hoàn tác xong kho rỗng. `kiem.mjs --tu 1280 --bo 63,19`; mở khung từ Danh sách đang cuộn giữa trang, đóng lại: vị trí cuộn, ô tích, lớp đang mở còn nguyên.
- [ ] Commit `42e: khung việc vừa sinh`.

### Việc 5 · Vi phạm, trả lại, thu hồi, tình hình
- [ ] `RecordViolationPanel.tsx`: `guiLo` gom `viecSinh`; `baoDaGhi` gọi hook với `hoan = hoanTacGhi(ids)`. Người ghi là GVCN và bấm sang Xử lý (`sangXuLy`): như nay. Tệp tải lỗi: ở lại form như nay, chưa bật khung.
- [ ] `XacNhanXuLyPanel.tsx`: vẫn ở lại, hiện lần vừa lưu (K6-02); `XuLyDaXong` nhận mục vừa sinh, vẽ `HangVuaSinh` ở đầu với `hoanTac` đang có; bấm ô là mở việc đó tại chỗ. Bấm "Việc tiếp" (`diTiep`): chỉ thông báo như nay. Đề xuất chờ Head: không có việc nào, giữ thông báo và Tuyến "Head duyệt"; Head tự áp thì như Xử lý.
- [ ] Thu hồi có tích báo lại PH (`XuLyDaXong.tsx` `thuHoi`): ở lại, hàng đầu khung là việc Báo lại PH. Không tích: thông báo như nay.
- [ ] Trả lại (`TraLai.tsx` `useTraLaiViPham` và chỗ trả cả lần ở `PanelBaoPhTvv`): mở việc Sửa của người ghi, `hoan = hoanTacTraLai` (máy chủ cho 60 giây), "‹ Quay lại" về việc đang làm.
- [ ] `TinhHinh.tsx` `HopTinhHinh.gui`: gửi, hỏi, trả lời gọi hook; Hoàn tác trả lời gọi `/tra-loi/hoan-tac` rồi mở lại hộp với chữ cũ. `giuViec` thì báo "Việc báo PH giữ lại, TVV đã ghi". Trả lời bằng nút Hoàn thành trong khung việc: `ThanViec` thấy Tuyến có bước mới chạy (Việc 6) thì hiện `HangVuaSinh`, không thêm đường gọi.
- [ ] Commit `42e: vi phạm và tình hình hiện khung việc`.

### Việc 6 · SOS và Tuyến: tô bước vừa chạy
- [ ] `KhoiTuyen.tsx`: `useBuocMoi(tuyen: Tuyen | null | undefined): ReadonlySet<string>`: bước đang chạy mà lúc mở khung chưa chạy. Bước mới có nền `--accent-soft` và tên người. Đọc từ Tuyến đang có, 0 request. Hàm thuần `buocMoi(truoc, sau)` để `yThuc/viecCuaBuoc.ts`.
- [ ] Khung việc chính SOS: hook đứng ở `PanelViec` (trên cả `KhoiChonBuoc` và Tuyến, để không mất mốc khi đổi khối). Sau "Mở tuyến" (41b việc 9) và sau khi xác nhận một bước (`BangPhoiHop.tsx` `luu`): ở lại, tô bước mới, `HangVuaSinh` liệt kê các bước đó. Thông báo Hoàn tác 60 giây của Chọn bước chuyển vào hàng này; phần bỏ chờ Head ghi ở `them`.
- [ ] Phép kiểm: `6a` trước `[]`, sau 3 bước `dang` và 1 `cho`: ra 3 khoá. `6b` tải lại không đổi gì: rỗng. Bấm thử ba vai GVCN, GV bộ môn, Head. Commit `42e: tô bước vừa chạy ở Tuyến`.

### Việc 7 · Chốt 42e
- [ ] Trần ở `tocDoDuong.ts`; chữ mới có bản Anh; ảnh 1440 và 1280, sáng và tối cho: 1 việc, 4 việc, 8 HV, tên dài, khung chỉ xem. Gộp `origin/main`, `npm run check`, `/security-review`, `ban-giao-42e.md`, `khop-khac.md`, PR nháp.

## 3B. Các việc của 43c

### Việc 8 · Máy chủ: nhớ việc chính vừa giao
- [ ] `nguCanhRequest.ts`: `ghiVuaSinh(taskIds: readonly number[]): void`, `layVuaSinh(): readonly number[]`, chép cách của `ghiTuXong`. Gọi ở cuối `taoViecChinh`; và ở `viecChinhLenh`, `sinhNhanTinDoiGv` khi khung đã có được nhận thêm việc (chuyển HV thứ hai cùng lớp cùng ngày).
- [ ] `tuyenChinh.ts`: `viecChinhVuaSinh(p: Principal): ViecSinh[]`: một câu đọc theo `layVuaSinh()`, lọc bằng `mucXemViec(p, id) !== false`, `loai: 'mgmt'`. Giao dịch của HV nào cuộn lại thì id đó không còn dòng, tự rơi.
- [ ] Nối `viecSinh` vào các đường: `/students/:id/transfer`, `/classes/:id/transition`, `/phan-cong/luu`, `/intake/commit`, `POST /cycles/:id/buoc-tiep`, `/students/:id/quay-lai`, `/students/:id/status`, `/classes`, `/classes/bulk`, `/yeu-cau/:id/duyet`, `/yeu-cau/duyet-nhieu`. Thẻ vi phạm (`discipline_measure`) thêm `viecSinhCua(vi_pham:{lần})`.
- [ ] Phép kiểm đỏ, `dot43c.tests.ts`: `8a` chuyển 1 HV có bàn giao: 1 phần tử `mgmt`, bằng id việc có `tuyen_loai = 'chuyen_lop'`. `8b` HV thứ hai cùng lớp: cùng id đó, không việc mới. `8c` bấm "Chỉ chuyển lớp": `[]`. `8d` TVV cho Quay lại học: có việc; người không xem được việc thì `[]`. `8e` lô 3 HV, 1 HV lỗi: không id chết.
- [ ] Commit `43c: đường ghi trả việc chính vừa giao`.

### Việc 9 · Chuyển lớp, đổi GV
- [ ] `ChuyenLopPanel.tsx`: một HV (`xongLenh`, `xongDuyet`, `xongCoHoanTac`) và nhiều HV (`luu`, gom qua các lần gọi, bỏ trùng): mở việc chính Chuyển lớp, `so` = số việc trong hộp 5 giây, `hoan` = `hoanTacLuot` hoặc `hoanTacCaLuot`. Còn HV lỗi: ở lại form như nay, chưa bật khung. Chuyển ngay hôm nay: khung "Đã chuyển" thay bằng khung việc khi có việc; không việc thì giữ khung đó.
- [ ] `TeacherAssignPanel.tsx` `daLuu`, góc Phân công GV (cùng `HopLuuPhanCong`): mở việc chính Đổi GV, `hoan` = `/phan-cong/hoan-tac`. Nhiều lớp: hàng chọn theo lớp.
- [ ] Commit `43c: chuyển lớp, đổi GV hiện khung việc`.

### Việc 10 · Sự kiện của HV, cuối khoá, tạo lớp
- [ ] `IntakePanel`, `PanelLoTrinhMoi` (`onSaved` của nơi gọi), `QuayLaiHoc` (`daLuu`), `PanelBuocTiep` (`luuHocTiep`), `useThiThat` (`chot`) và khung Nhập KQ của 40c-2, `HopTamDungKetThuc` (`hoanTac`): có `viecSinh` thì gọi hook với đúng hàm Hoàn tác đang nằm trong thông báo. Lựa chọn hẹn tuần sau chưa sinh việc: thông báo như nay.
- [ ] `CuoiKhoaLop.tsx` `chot`: gom qua mọi lần gọi, một khung, hàng chọn từng việc; dải kết quả của trang (`ketThuc`) giữ. Hoàn tác = `hoanTacLuot(luot)`. HV lỗi: dải lỗi như nay, khung vẫn bật cho phần đã giao.
- [ ] `ClassCreatePanel.tsx`: sang trang lớp rồi mới bật khung trên trang đó (chỗ mở ở App nên không mất khi đổi trang).
- [ ] Commit `43c: sự kiện HV, cuối khoá, tạo lớp`.

### Việc 11 · Duyệt
- [ ] `TheYeuCau.tsx` `gui`, `HopChoDuyet.tsx` `duyetNgay`: duyệt một thẻ có việc thì bật khung, Hoàn tác = Huỷ quyết định khi `coTheHuy`. Từ chối, trả lời, thẻ không sinh việc: như nay. `duyetNhieu`: thông báo thêm nút "Xem việc" (`phu`) mở khung với cả danh sách. Đang ở trang Duyệt: thẻ kế và chỗ cuộn giữ.
- [ ] Phép kiểm `11a` duyệt thẻ xử lý vi phạm: có `bao_ph`; duyệt thẻ xoá Case: `[]`. Commit `43c: duyệt thẻ hiện việc vừa giao`.

### Việc 12 · "Xem việc" ở thông báo, không bật khung
- [ ] Xét kỳ vọng: `luuKyVong` trả thêm `caseIds: number[]`; nút mở các Case đó. Đợt Báo cáo PH: `them` trả khoá dòng `bc-ph:{người}:{lớp}:{đợt}` (hàm dựng khoá của `mywork.ts`), đợt hẹn ngày mở sau thì không nút. Đổi người xếp lịch: `ganXepLich` trả id các việc họp chuyển theo, `soViec = 0` thì không nút.
- [ ] Đổi người chấm, đổi người giữ Case: người bấm đang đứng trong chính việc đó, không thêm nút.
- [ ] Nhập điểm ra SOS (N499 ⑧): hai đường `PUT …/scores/:skill` trả `{ loai: 'sos_cha', id: lượt }` **chỉ khi** lần lưu đó vừa sinh việc chính SOS; dòng nhỏ "SOS · {HV} · Xem việc", một khoá thông báo nên lưu tiếp thì thay, không chồng, không cướp con trỏ. Xếp lịch MT chưa sinh việc lúc lưu: không làm gì.
- [ ] Phép kiểm: `12a` lưu điểm không ra SOS: đáp án không có `viecSinh`, số câu bằng trước. `12b` ra SOS: 1 phần tử; sửa điểm vẫn SOS: không lặp. Commit `43c: thông báo có Xem việc`.

### Việc 13 · Chốt 43c
- [ ] Như Việc 7. Thử trên bản chép `mig.sqlite`: chuyển, Hoàn tác từ khung, chuyển lại; đổi GV rồi Hoàn tác.

## 4. Bảng thao tác cũ → mới (đưa vào `khop-khac.md`)

| Thao tác | Trước | Sau |
|---|---|---|
| Hộp "sẽ giao n việc", chờ 5 giây, "Chỉ lưu" | Có | Giữ nguyên (N367, N499 ⑦) |
| Ghi vi phạm · Tình hình gửi, hỏi, trả lời · Trả lại | Thông báo | Bật khung việc |
| Vi phạm vào lần đang có; GVCN sang Xử lý | "Mở lần"; form Xử lý | Giữ |
| Xử lý, thu hồi, mở tuyến SOS, xác nhận bước | Ở lại, thông báo | Ở lại, hàng chọn việc, bước mới được tô |
| TVV hỏi tình hình | 2 bước, trả lời là hết | 3 bước, TVV báo PH |
| Chuyển lớp, đổi GV, thêm HV, lộ trình mới, quay lại, học tiếp, kết thúc, cuối khoá, tạo lớp, duyệt một thẻ | Thông báo | Bật khung việc chính |
| Duyệt nhiều, kỳ vọng, đợt báo cáo, đổi người xếp lịch, điểm ra SOS | Thông báo | Thông báo có "Xem việc" |
| Hoàn tác | Ở thông báo, 10 đến 60 giây | Ở đầu khung, cùng đường, máy chủ vẫn giữ giới hạn giờ |
| + Giao việc, + Việc con | Khung ngay; dòng mới trong khung | Giữ nguyên |

## 5. Năm chỗ dễ sai

1. TVV ghi "Chưa liên hệ được" làm câu của GVCN tự mở lại. → `1d`.
2. Hoàn tác hoặc mở lại câu trả lời xoá mất chữ TVV đã ghi, hoặc đẻ việc thứ hai. → `1e`, `1f`.
3. Lưu đã xong mà báo hỏng vì đọc việc lỗi: người dùng bấm lại, ghi trùng. → `3d`.
4. Khung lộ tên người, mức xử lý cho GV bộ môn hoặc BPXL không được xem. → `3c`, `8d`.
5. Bật khung làm mất form đang dở, chỗ cuộn, thẻ kế, hoặc khung chồng khung. → `4b`, bấm thử từ Danh sách, Duyệt, trong một khung việc.

## 6. Tốc độ + compute

- Mỗi lần lưu thêm **0** request; đọc thêm một lượt dựng tuyến theo lô: trần nay `TRAN_TUYEN.mot` 8 câu. Trần mới `TRAN_VIEC_SINH` = số đo + 4 cho 1 HV và 8 HV, hai số phải bằng nhau.
- `POST …/tra-loi`: ghi số câu trước, sau (thêm chèn việc, người theo dõi, chốt Lead, tin). 43c: +1 câu mỗi lần lưu có việc, 0 câu khi không. `TRAN_TUYEN_LE`, `TRAN_CHON_BUOC` không nới.
- `PUT` điểm là đường gọi nhiều: không ra SOS thì +0 câu. `/my-work`, chuông: không đổi; đo lại trước, sau.
- Mở khung: đúng các GET mà `PanelViec` đang gọi; đổi ô chọn việc mới đọc việc kế.

## 7. Câu cần PTA quyết

| # | Câu | Khuyến nghị; khi chưa có trả lời thì làm theo |
|---|---|---|
| ① | Xử lý vi phạm: khung v75 đóng form rồi bật khung việc TVV; `theo-doi.md` ghi hàng chọn ở đầu khung | Ở lại lần vừa lưu, có hàng chọn: thấy đủ Tuyến, đúng cách SOS |
| ② | Đề xuất gửi Head: khung v75 bật khung thẻ "Duyệt" | Giữ thông báo và Tuyến: thẻ không phải việc, người gửi không sửa được gì ở đó |
| ③ | "Xem việc" khi đổi người chấm, người giữ Case | Không thêm: đang đứng trong chính việc đó |
| ④ | TVV đã báo PH hoặc bỏ việc, GVCN mở lại rồi trả lời khác | Không sinh việc hai; tin "GVCN đã trả lời" vẫn tới TVV |

**PTA 26/12:** mọi câu theo khuyến nghị. Câu ①, ②: cách web đang làm sau khi Xử lý (K6-02) giữ nguyên, chỉ thêm hàng chọn việc.

## 8. Lời giao

Hai phiên. Phiên 43c dán cùng đoạn, đổi: `42e` → `43c` · nhánh `claude/dot-43c-khung-viec-tiep` · "40b, 41b" → "42e, 43b, 39d, 40c-2" · "Việc 1 đến 7" → "Việc 8 đến 13" · "màn 2, 5, 7" → "màn 5, 11".

```text
Bạn làm phần 42e của Đợt 42 trong repo PISA Tracking. Model Opus 5.6, effort high (phương án B: Sonnet 5.6, xhigh). Trả lời tiếng Việt. Chủ SP đang đi vắng: đừng hỏi, chỗ chưa rõ ghi [XM] rồi làm tiếp.
1. `git fetch`, tạo nhánh `claude/dot-42e-khung-viec` từ `origin/main`. Kiểm trên `origin/main` đã có `docs/superpowers/specs/2026-12-26-sau-v75/42e-khung-viec-vua-sinh.md` và các PR 40b, 41b. Thiếu thì dừng và báo.
2. Đọc `CLAUDE.md`; `ke-hoach.md` cùng thư mục, mục 3 và phiếu 42e, 43c; rồi `42e-khung-viec-vua-sinh.md`: các mục đầu, dòng "PTA" ở cuối mục 7 nếu có (thắng khuyến nghị), và đúng phần của bạn: Việc 1 đến 7. Không làm phần khác. Số dòng có thể đã lệch: tìm theo tên hàm.
3. Dựng khung để xem: `node thiet-ke/v75/dung.mjs <tệp ra>`, mở bằng trình duyệt, chọn màn 2, 5, 7. Khung quyết định hình; `plan.md` N479 đến N511 quyết định tính năng; mọi thao tác web đang có phải còn (K11). Trái nhau thì theo khung và ghi lại, trừ chỗ phiếu ghi chủ SP hoặc PTA đã chốt.
4. Làm từng việc: phép kiểm đỏ trước, rồi mới sửa mã; xong việc nào commit việc đó. Có giao diện thì gọi skill `thiet-ke` đầu tiên. Mở app bằng dữ liệu mẫu, chụp từng màn vừa sửa ở 1440 và 1280, sáng và tối, đặt cạnh khung rồi tự soi.
5. Xong mọi việc: gộp `origin/main`, chạy `/security-review`, rồi `npm run check` một lần. Đạt là EXIT 0 và mọi bước `kiem-*` đều xong.
6. Ghi `ban-giao-42e.md` cùng thư mục (có mục "Để bấm thử cuối") và `khop-khac.md`; push nhánh, mở PR NHÁP. Mô tả PR có bảng câu K19, dòng "Tốc độ + compute" với số đo trước và sau, dòng cuối của check. Rồi dừng, không tự gộp.
Chỗ kế hoạch chưa nói thì chọn cách ít đổi nhất và ghi [XM] vào tệp bàn giao. Không thêm migrate: thấy phải có thì dừng và báo. Không deploy, không ghi DB thật, không đọc `.env`, không commit ảnh. Commit và PR không có dòng ghi công.
```
