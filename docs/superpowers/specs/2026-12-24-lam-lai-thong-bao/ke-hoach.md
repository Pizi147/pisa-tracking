# Kế hoạch Đợt 23 · Làm lại thông báo

> **Cho session code:** `karpathy-guidelines`, `ponytail` (full cho máy chủ, lite cho giao diện), `superpowers:executing-plans`. Phần giao diện gọi `thiet-ke` đầu tiên, loại B từ bước 5 (mockup đã duyệt). Đọc trước: N397 trong `plan.md`, bản thiết kế, rồi việc của mình.

**Mục tiêu:** mở chuông trong 5 giây là biết có gì cần làm, ai nhắc mình, phần còn lại đã xong tới đâu.

**Cách làm:** mỗi tin vẫn là một dòng dữ liệu. Lúc gửi, máy chủ ghi thêm loại tin, người làm và khoá gộp. Lúc đọc, máy chủ đếm theo khoá đó, web gộp và viết câu theo cùng khoá đó.

**Thiết kế:** `docs/superpowers/specs/2026-12-24-lam-lai-thong-bao-design.md` (dưới đây gọi là TK, kèm số mục). **Mockup:** `thiet-ke/v64/chuong.html`. Chủ SP duyệt cả hai 24/12: "duyệt chuông nữa làm đi".

**Nền:** main `ae59d92b2` (có Đợt 13, 14). Số dòng dưới đây lấy ở đó. PTA đọc code, chưa chạy thử.

**Tốc độ + compute** (K18): `/my-work` không thêm câu SQL. `/notifications` giữ số câu, trả nhiều dòng hơn (50 → 200 tin): đo trước / sau, đặt lại trần dòng ở `tocDoDuong.ts` (1647, 2636) theo công thức ghi sẵn tại đó, không nới trần số câu. Báo sắp giờ: một lời gọi cho một mốc giờ, gộp mọi việc cùng mốc.

## Chia việc

| Phần | Làm gì | Được sửa | Mở khi |
|---|---|---|---|
| **23a** | Máy chủ: loại tin và năm cột (Việc 1), đọc và đếm (Việc 2), tin TVV mới + HV không chuyển tới nữa (Việc 3), tin sắp tới giờ (Việc 6) | `shared/domain/tinChuong.ts`, `server/src/**`, `web/src/modules/platform/nhacGioHan.ts`, một dòng gắn nó ở `App.tsx`; `prDot23a.tests.ts` | ngay |
| **23b** | Web: câu và cách gộp, hộp chuông (Việc 4), tin góc màn (Việc 5); rồi gộp cả đợt, ảnh, check, PR | `shared/domain/cauTin.ts`, `shared/domain/chuong.ts`, `HopChuong.tsx`, `NhacViec.tsx` (phần góc màn), `Header.tsx`, `index.css` (`tbc-*`, `chv-*`, `pu`); `prDot23b.tests.ts` | ngay |

- Mỗi phần một phiên, tên `dot-23a`, `dot-23b`: Opus 5.6 · high; phương án B Sonnet 5.6 · high.
- 23b không chờ 23a: kiểu `TinDoc` ở Việc 1 là lời hứa giữa hai bên, 23b dựng bằng dữ liệu mẫu theo kiểu đó. 23a xong Việc 1 và 2 thì commit, nhắn "PTA Plan" sha; PTA báo 23b gộp vào.
- Việc 6 chỉ bắt đầu khi N394 đã vào main (PTA nhắn). Không chờ được thì 23a dừng ở Việc 3.
- Tệp chung `run.ts`, `shared/i18n/en.ts` chỉ thêm dòng. Cần sửa tệp của phần kia thì nhắn PTA trước.
- 23a viết `ban-giao-dot-23a.md`, không check đầy đủ, không push, không PR. 23b khép đợt: gộp 23a và main, chờ PTA cho lượt check (K20), chụp ảnh cặp mockup | web (K12), mở MỘT PR. Chủ SP duyệt ảnh mới gộp.
- Mở màn vừa sửa một lần để chụp và soi, không bấm thử theo vai (K13, N392). Chỗ cần bấm tay ghi vào mục "Để bấm thử cuối".

## Ràng buộc chung

- Không đổi ai nhận tin, trừ hai tin ở Việc 3 và tin ở Việc 6. Nhóm `bo` vẫn không gửi. Thông báo điện thoại vẫn chỉ nhóm `viec`.
- Mọi luật ẩn tin lúc đọc ở `thongBao.ts` giữ nguyên. Tin ẩn không tính vào số của dòng gộp.
- Không nơi nào ngoài `tinChuong.ts` tự suy loại tin từ `kind`, `dedup_key` hay chữ. Không sửa hơn 130 chỗ gửi, trừ chỗ kế hoạch này kể tên.
- Loại không khớp bảng = `khac`: hiện nguyên chữ, không gộp, dáng theo nhóm của chỗ gửi. Không tin nào mất, không việc nào thành để biết.
- Ngày của dòng gộp theo giờ Việt Nam của `created_at` (`ngayTheoGioVN`; trong SQL `date(created_at, '+7 hours')`).
- Chữ trên màn lấy đúng ở mockup. Nhãn ngắn, "HV", không dòng lặp (K6). Không báo xong khi chưa lưu (K5).
- Đụng migrate, hoàn tác, trạng thái: thử trên bản chép của `D:\Github\pisa-mig\mig.sqlite` (K22). PR có bảng câu hỏi logic nhóm E, F, G, H, I, U (K19).

Chạy một tệp phép kiểm: `npm run build:server`, rồi `PISA_CHI_TEP=prDot23a node dist-server/server/src/tests/run.js`.

## Năm chỗ dễ sai, thiết kế không nói rõ

1. Người có hơn 200 tin chưa đọc: hộp vẫn mở được, "+n tin cũ" không ra số âm, Đã xem hết và Hoàn tác không báo lỗi quá 200 id (Việc 2, 4).
2. Tin có `hv` mà HV đã nghỉ học hoặc đã xoá: đếm và trải bỏ HV đó, không hiện dòng trống tên (Việc 2).
3. Người làm đã bị xoá tài khoản: dòng vẫn vẽ, có tên cũ hoặc chỉ biểu tượng (Việc 2, 4).
4. Đang trải một dòng thì có tin mới cùng khoá tới: dòng vẫn trải, không nhảy khỏi chỗ đang đọc tới lần mở sau (Việc 4).
5. Đổi Góc nhìn, tin không mở được ở góc đó: tin đó ẩn như hiện nay; dòng gộp chỉ đếm và trải các tin mở được (Việc 4; PTA sửa 24/12 theo bản thiết kế mục 4).

---

## Việc 1 · Loại tin và năm cột (23a)

**Tệp:** tạo `shared/domain/tinChuong.ts`, `server/src/migrate/prDot23.ts`; sửa `schema.sql:1853`, `migrate.ts:232`, `platform/audit.ts:78-119`, các nơi ở hai bảng dưới.

**Giao cho việc sau:**

```ts
// shared/domain/tinChuong.ts
export type LoaiTinChuong =
  // của bạn
  | 'giao' | 'viec_moi' | 'den_luot' | 'con_xong' | 'xin_han' | 'qua_han_toi' | 'hv_vao' | 'sap_nhan' | 'nx_speaking' | 'chuyen_luot'
  | 'khan' | 'nhac_ten' | 'binh_luan' | 'yc_kq' | 'tra_lai' | 'da_sua_vp' | 'sos' | 'xu_ly_vp' | 'head_duyet' | 'tinh_hinh' | 'lam_lai_bg'
  | 'loi_may' | 'cho_duyet' | 'sap_gio'
  // để biết
  | 'bao_ph' | 'xong' | 'dung' | 'doi_nguoi' | 'hop_kq' | 'hop_doi' | 'hop_huy' | 'qua_han' | 'vi_pham' | 'vp_doi' | 'hv_moi_lop'
  | 'nghi_hoc' | 'tam_dung' | 'quay_lai' | 'case_dong' | 'hoc_tiep' | 'co_bg' | 'bc_ph_dot' | 'bc_ph_han' | 'tvv_moi' | 'khong_toi'
  | 'vang_test' | 'cam_xuc' | 'sua_xong' | 'khac';
/** `nhom` null = tin cũ lúc migrate: `cua_ban` theo mặc định của loại; loại `khac` theo `laTinViec`. */
export function xepTin(n: { kind: string; dedupKey: string; title: string; body?: string | null; nhom: 'viec' | 'biet' | null; tay?: boolean; cuaBan?: boolean }):
  { loai: LoaiTinChuong; cua_ban: 0 | 1; gop: string | null };

// audit.ts: `notify` / `notifyLo` nhận thêm, đều không bắt buộc
{ tay?: true; cuaBan?: true; gop?: string; hv?: readonly number[] }

// một tin trả về web (`/notifications`, `tinMoi.ds`): các trường nay đang có, cộng
export type TinDoc = { /* như nay */ loai: LoaiTinChuong; cua_ban: 0 | 1; gop: string | null; boi: number | null; ten_boi: string | null;
  hv: { id: number; ten: string }[] | null };
```

**Cột mới của `notifications`:** `boi INTEGER`, `loai TEXT`, `cua_ban INTEGER`, `gop TEXT`, `hv TEXT` (JSON id). `cua_ban` = 1 khi nhóm `viec`, khi loại là `tinh_hinh`, `da_sua_vp`, `sap_gio`, hoặc khi chỗ gửi truyền `cuaBan`: kết quả yêu cầu gửi người xin (`yeuCau.ts:209`, `:890`, `:1013`; dòng 198 và 1016 gửi người khác thì không) và người được trả lời bình luận (`traLoi` trong `baoTheoDoiLo`, `giaoViec.ts:893`).

**Xếp loại theo khoá** (câu và dấu: TK mục 5). Khoá thắng `kind`, `kind` thắng chữ; khoá dài hơn thắng khoá ngắn hơn (`tra-lai:{id}:nhan:` trước `tra-lai:{id}`):

| Loại | Khoá / kind |
|---|---|
| `giao` | chỉ khi `tay`: `gv:{loại}:{id}:giao:`, `ghi-de:` (viec), `gv:sos:{id}:pt:`, `doiNguoiCham.ts:76`, `xep-lich-lop:{aid}:moi`, `nguoi_nghi:`. "Việc về lại bạn" không truyền `tay` → `viec_moi` |
| `viec_moi` | `vh:lap:`, `hop-moi:`, `bao-ph-moi:`, `kl-ft:`, `case_giao:`, `case_nhan:`, `pa_moi:`, `phan_cong_moi:`, `tra-lai:{id}:nhan:`, `doi-cn:` (viec), `signal:`, `sos-case:`, `case_review:` |
| `den_luot` · `con_xong` · `xin_han` | "Bạn sẽ chốt" (`giaoViec.ts:1142`), `tieuNguoi` "Đến lượt bạn" · "Mọi việc con đã xong" (`tuXong.ts`) · `de-nghi-han:` |
| `khan` · `nhac_ten` · `cam_xuc` | `gv:…:khan:`, `khan-dong:` · `bl:nhac:` · `bl:cx:` |
| `binh_luan` | `bl:{loại}:{id}:`, `gv:…:binh_luan:`; `gop` = `bl:{loại}:{id}` |
| `yc_kq` · `cho_duyet` | `duyet_ket_qua`, `duyet_tu_choi` gửi người xin (`yeuCau.ts:209`, `:890`, `:1013`) · `duyet_moi:`, `duyet-yt:`, `dang_ky`, `schedule_move` |
| `tinh_hinh` · `da_sua_vp` · `tra_lai` | `tinh-hinh-hoi:`, `tinh-hinh-tra-loi:`, `tinh-hinh-tu-chot:` · `tra-lai-kq:`, `tra-lai-kp:` · `tra-lai:{id}` |
| `loi_may` · `head_duyet` · `lam_lai_bg` | `lenh_loi`, `phan_cong_loi`, `buoc_tiep_loi`, `hen_quay_lai_loi`, `tu_duyet_loi:` · `yt_da_duyet` · `lam_lai_ban_giao` |
| `sos` · `xu_ly_vp` · `nx_speaking` | `sos:`, `vang-thuong:` · kind `discipline` · `nxs:`; chỗ gửi (`attempts.ts:2378`) truyền `gop` = `nxs:{lớp}:{MT}` |
| `hv_vao` / `hv_moi_lop` | `transfer:`, `hv-moi:`, "Đã nhận" (`sap_nhan`): nhóm `viec` là loại đầu, `biet` là loại sau |
| `sap_nhan` · `chuyen_luot` · `vang_test` | "Sắp nhận" · `cl_luot` có việc (`coViec`, `tinLuotChuyen.ts:75`), không có việc thì để biết · `vang_lop` |
| `bao_ph` | `gv:bao_ph:{id}:ket_qua:`, `gv:bao_ph:{id}:xong:`, `bao-ph-vp:`, TVV đã báo PH tình hình |
| `xong` · `dung` · `doi_nguoi` | `gv:…:xong:` còn lại · `gv:…:dung:`, `gv:…:bo:`, `xoa-vh:` · `ghi-de:` (biet), `tra-lai:{id}:cu:`, `doi-cn:` (biet), `doiNguoiCham.ts:81`, `xep-lich-lop:{aid}` |
| `hop_kq` · `hop_doi` · `hop_huy` | `gv:meeting:{id}:ket_qua:` · đổi lịch họp · huỷ họp |
| `qua_han_toi` / `qua_han` | việc tay của mình vừa quá hạn / `mgmttasks.ts:2076`, `quaHan.ts:164`, `qua-han-30:` |
| `vi_pham` · `vp_doi` | `yt-moi:`, `nhacNho.ts:145` · `yt-khong:`, `yt-thu-hoi:`, `yt-thay-the:`, `yt-da-duyet:` (biet), khôi phục (`xuLy.ts:1771`) |
| `nghi_hoc` · `tam_dung` · `quay_lai` | `ket-thuc-hoc:` · `tuyen-le:tam_dung:` · `tuyen-le:quay_lai:` |
| `case_dong` · `hoc_tiep` · `co_bg` | `case_dong_gv:`, `case_dong_gv_cu:` · `hoc_tiep:` · `ban_giao_xong` |
| `bc_ph_dot` · `bc_ph_han` · `sua_xong` | `bc_ph_dot`, `gop` theo đợt và thiếu / đủ · không gộp · `gv:…:sua:`, không gộp |
| `tvv_moi` · `khong_toi` · `sap_gio` | Việc 3 · Việc 3 · Việc 6 |

Để biết không ghi `gop` riêng thì `gop` = tên loại. Của bạn không ghi `gop` riêng thì trống.

**Chèn thẳng, không qua `notify`** (ghi đủ năm cột): `cases/hanChuyenLop.ts:392`, `normal/cuoiKhoa.ts:315` và `:542`, `classes/tinLuotChuyen.ts:72`, `keHoach/tinVang.ts:74`. `worklist/tuyenLe.ts:287` chép mọi cột của dòng cũ, chỉ cần kiểm.

**Sửa thẳng tin đã gửi** (tính lại `loai`, `cua_ban`, `gop`, `hv` khi chữ đổi nghĩa): `classes/lenhChuyen.ts:417-428`, `classes/phanCongGv.ts:317`, `worklist/tuXong.ts:63` và `:91`, `classes/tinLuotChuyen.ts:113`. Kiểm mà có thể không phải sửa: `worklist/giaoViec.ts:962`, `worklist/binhLuan.ts:490`, `fasttrack/attempts.ts:2381`, `duyet/yeuCau.ts:1019`.

**Truyền `hv`:** Sắp nhận / Đã nhận (`demNhan` lấy thêm id), `baoGvLop` (`tuyenLe.ts:131`), vi phạm ghi theo lô (`nhacNho.ts:145`), `bao-ph-moi:` theo lô (`baoPhTvv.ts:155`).

**Phép kiểm viết trước** (`prDot23a.tests.ts`):

- [ ] `xepTin`: mỗi dòng bảng trên một ca; khoá lạ + `viec` → `khac`, `cua_ban` 1; khoá lạ + `biet` → `khac`, 0, `gop` null.
- [ ] Quét mã nguồn: mọi chỗ `nhom: 'viec'` cho `cua_ban` = 1, không loại nào của nhóm `viec` có `gop` trừ `binh_luan`, `nx_speaking`.
- [ ] GVCN bấm Xử lý vi phạm, việc Trao đổi với PH sinh cho TVV: `loai` = `viec_moi`, `boi` = GVCN. Head giao tay: `loai` = `giao`, `boi` = Head. Việc đêm và lệnh máy: `boi` null.
- [ ] `notify` và `notifyLo` ghi cùng năm cột, cả khi trùng khoá (nhánh DO UPDATE).
- [ ] Việc con cuối xong rồi Để mở, rồi Hoàn tác: `xong` → `con_xong` → `xong`, `cua_ban` đổi theo.
- [ ] Migrate trên bản chép: thêm năm cột; điền `loai`, `cua_ban`, `gop` cho tin 14 ngày gần nhất bằng `xepTin`; `boi`, `hv` để trống; chạy lần hai không đổi gì; số dòng trước = sau.

**Commit:** `Đợt 23: loại tin, người làm và khoá gộp ghi lúc gửi (N397)`.

## Việc 2 · Đọc, đếm, gộp (23a)

**Tệp:** `platform/thongBao.ts`, `routes/index.ts:3967-3990`, `tests/tocDoDuong.ts`.

- `cau()` thêm `LEFT JOIN users` lấy `ten_boi`, trả `hv` kèm tên (bỏ HV `finished` hoặc không còn). Không thêm câu.
- `THONG_BAO_TOI_DA` 50 → 200, chưa đọc trước rồi mới nhất. Tab Đang theo dõi cũng 200. Câu thứ hai cho dòng Cần làm đã đọc giữ như nay.
- `tinChuaDoc` vẫn MỘT câu, trả `{ n, moi, ds }`. `n`, `moi` đếm **dòng sau khi gộp**: khoá = id khi `gop` trống, còn lại `gop` + ngày Việt Nam. SQLite không cho `COUNT(DISTINCT …) OVER ()`: dùng `WITH … AS MATERIALIZED` rồi đếm trong cùng câu. `moi` chỉ tính tin sau `chuong_xem_luc`.
- `ds` chỉ lấy `cua_ban = 1`; `TIN_MOI_TOI_DA` 5 → 8. Thêm `them: number` = số tin của bạn chưa đọc ngoài `ds`.
- Tin cũ chưa có `loai` (quá 14 ngày): máy chủ tính bằng `xepTin` ở `hoanThien`, web không phải lo.
- `docNhieu` giữ trần 200 id.

**Phép kiểm viết trước:**

- [ ] 20 HV Trao đổi với PH trong ngày, 3 người làm, 4 lớp → 20 tin cùng `gop`, `moi` tăng 1. Hoàn tác 5 → 15 tin; hoàn tác hết → `moi` về như trước.
- [ ] Tin 23:50 và 00:10 giờ Việt Nam cùng loại → 2 dòng.
- [ ] Năm tin để biết tới sau một việc mới → `ds` vẫn có việc mới.
- [ ] `moi` = số dòng gộp có tin sau lần mở trước, tính lại từ `/notifications` bằng cùng khoá: GV, GVCN, TVV, Head, Admin.
- [ ] HV trong `hv` đã nghỉ học → không có trong `hv` trả về; người làm đã xoá → `ten_boi` không làm hỏng câu.
- [ ] 250 tin chưa đọc → trả 200, `n` đúng theo toàn bộ.
- [ ] `tocDoDuong`: số câu `/notifications` ≤ 13 mỗi vai, `/my-work` không đổi; ghi số dòng trước / sau vào bàn giao.
- [ ] Sửa cho khớp luật mới, không xoá phép kiểm: `prChuongV2`, `prDot10`, `prDot14`, `prN283`, `prN295`, `prRa50`; chạy thêm `prThongBao`, `prDayTin`, `prLpb0`, `prN220`, `prRa27Quyen`, `prChuyenLopSuaSai`. Phép kiểm nào đổi nghĩa thì kể trong bàn giao.

**Commit:** `Đợt 23: chuông đếm theo dòng sau khi gộp (N397)`. Nhắn PTA sha để 23b gộp.

## Việc 3 · HV về TVV mới, HV không chuyển tới nữa (23a)

**HV về TVV mới** (`loai: 'tvv_moi'`, nhóm `biet`). Cột `students.consultant_user_id` chỉ được đặt cho người mới ở hai đường:

1. `students/students.ts:1286` (sửa ô TVV; `suaCaLop.ts:399` cũng đi qua đây): dòng của TVV mới đổi từ `bo` sang `biet`, dòng của TVV cũ giữ `bo`.
2. `classes/intake.ts:659` (thêm HV có sẵn TVV): mỗi TVV một tin cho cả lô, có `hv`.

HV sang chi nhánh khác không tự đổi TVV, xoá tài khoản chỉ để trống ô TVV: hai đường này không gửi gì, tới khi có người chọn TVV mới thì đi qua đường 1. Khôi phục tài khoản trả HV về TVV cũ: không gửi. Người tự bấm đổi cho mình không nhận. Cùng lần lưu đó TVV đã nhận tin khác về HV này thì không gửi thêm.

**HV không chuyển tới nữa** (`loai: 'khong_toi'`, nhóm `biet`, khoá `khong-toi:{lệnh}:{lần sửa}`, `hv` = HV đó). Gắn trong `demLaiSapNhan` (`lenhChuyen.ts:388`; gọi ở 282, 585, 649, `hoanTacLenh.ts:88`): trước khi sửa / gỡ tin "Sắp nhận", ai **đã đọc** tin đó thì nhận tin mới ghi tên HV; chưa đọc thì không nhận gì. Người bấm không nhận. Hoàn tác (`hoanTacLenh.ts:80-93`) gỡ đúng tin này, số cũ về như trước.

**Phép kiểm viết trước:**

- [ ] Đổi TVV ở hồ sơ, sửa cả lớp, thêm 3 HV có sẵn TVV → TVV mới nhận đúng một tin về mỗi HV, TVV cũ không nhận, người tự đổi không nhận.
- [ ] HV sang chi nhánh khác mà giữ TVV → không có tin `tvv_moi`.
- [ ] "Sắp nhận 3 HV", huỷ 1: người đã đọc thấy tin cũ còn "2 HV" và một tin ghi tên HV không tới; người chưa đọc chỉ thấy "2 HV".
- [ ] Đổi HV sang lớp khác → GVCN lớp định chuyển tới nhận như huỷ; GVCN lớp mới nhận "Sắp nhận".
- [ ] Huỷ nhiều HV một lần, rồi Hoàn tác: tin mới mất, "Sắp nhận" về đúng số, đã đọc vẫn là đã đọc. Thử trên bản chép.

**Commit:** `Đợt 23: báo HV về TVV mới, HV không chuyển tới nữa (N397)`.

---

## Việc 4 · Hộp chuông (23b)

**Tệp:** tạo `shared/domain/cauTin.ts`; sửa `HopChuong.tsx`, `Header.tsx:90-102`, `chuong.ts` (bỏ `gomTinViPham`, `laTinViPhamMoi`, `MucTin`), `index.css`.

**Hàm chung, web dùng cho hộp và góc màn:**

```ts
// shared/domain/cauTin.ts
export type DongTin = { khoa: string; loai: LoaiTinChuong; cuaBan: boolean; ds: TinDoc[] /* mới trước */; soHv: number; nguoi: string[]; lop: string[];
  luc: string; chuaDoc: boolean; traiDuoc: boolean };
/** Gộp theo `gop` + ngày Việt Nam, xếp theo giờ mới nhất của dòng. `gop` = false (tab Đã đánh dấu): mỗi tin một dòng. */
export function gopTin(ds: readonly TinDoc[], gop: boolean): DongTin[];
/** Câu của một dòng: đoạn `dam` in đậm, các đoạn khác chữ thường. `duoi` = các mẩu hàng dưới, không gãy trong một mẩu. */
export type CauTin = { dau: { chu: string; dam: boolean }[]; viec: string | null; duoi: { chu: string; mau?: 'nay' | 'qua' }[]; loiNhan: string | null;
  bieuTuong: BieuTuongTin; mau: 'nhan' | 'do' | 'la' | 'vang' | 'thuong' };
export function cauDong(d: DongTin, homNay: string, gioNay: string): CauTin;
```

`BieuTuongTin` là tên biểu tượng theo cột "Dấu" của TK mục 5, vẽ bằng bộ biểu tượng đang có. Dùng lại `truongTin` để tách việc, HV, hạn từ tiêu đề; không viết bộ tách thứ hai.

**Luật hiện** (TK mục 4, đủ ở đó; đây là chỗ dễ bỏ sót):

- Số HV đếm HV khác nhau; tin không gắn HV thì đếm tin. Một tin thì viết câu thường: "**[HV]** đã trao đổi với PH".
- Một người ghi tên, từ hai người "3 người". Một lớp ghi mã, từ hai lớp "4 lớp". Câu "[tên] giao bạn" chỉ ở loại `giao`.
- Hạn hôm nay vàng cam "hạn 17:00 hôm nay", đã qua thì đỏ, xa thì dd/mm/yy màu thường.
- Giờ: Hôm nay, Hôm qua chỉ giờ; Tuần này "Thứ Ba 17:20"; Trước đó dd/mm/yy.
- Trong một ngày xếp đúng theo giờ, không kéo tin chưa đọc lên trước.
- Dòng gộp từ hai tin: nút có `aria-expanded`, bấm thì trải và đánh dấu đã xem mọi tin (≤ 200 id mỗi lần gọi), hộp không đóng. HV vừa mới tới chữ đậm, HV đã xem chữ thường, tính lúc mở dòng. `binh_luan` và `bc_ph_dot` không trải: bấm mở tin mới nhất.
- ✓ ở dòng gộp là xem cả dòng. Đánh dấu chỉ ở từng tin. Cả hai hiện khi rê hoặc khi đi tới bằng phím; `hover: none` thì luôn hiện.
- Số tab Đang theo dõi, "+n tin cũ", "Đã xem hết n tin" đếm dòng sau khi gộp. Bỏ số tổng cạnh chữ "Thông báo". Mở chuông thì số về 0 như nay (N235).
- `hv` rỗng ở tin cũ: dòng một tin, bấm mở như tin thường.

**Giữ nguyên thao tác:** ba tab, hộp gọn 6 dòng, Xem tất cả, `GoiYDay`, Hoàn tác Đã xem hết, đổi Góc nhìn, Esc, thứ tự Tab, trả focus. `khop-khac.md` có bảng thao tác TRƯỚC → SAU (K11).

**Phép kiểm viết trước** (`prDot23b.tests.ts`):

- [ ] `gopTin`: 20 HV, 3 người, 4 lớp → một dòng, `soHv` 20, "3 người", "4 lớp". Cùng HV hai lần → `soHv` 1, `ds` 2. 23:50 và 00:10 → hai dòng. Đã đọc 20 rồi thêm 2 → dòng chưa đọc, `soHv` 22, giờ của tin mới nhất. `gop` = false → mỗi tin một dòng.
- [ ] `gopTin` và số đếm SQL của Việc 2 cho cùng số dòng trên cùng dữ liệu (thêm khi đã gộp 23a).
- [ ] `cauDong`: mỗi loại một ca, so đúng chữ mockup / TK mục 5. Mọi loại có trong bản chép ra câu không trống.
- [ ] Loại `khac` hiện nguyên tiêu đề.
- [ ] 250 tin chưa đọc: "+n tin cũ" không âm; Đã xem hết và Hoàn tác không lỗi.

**Ảnh** (1440, nền sáng và tối): mọi trạng thái ở TK mục 4 "Trạng thái phải vẽ", hộp của GV, TVV, Head, Admin. Đo: chấm, ✓ và đánh dấu thẳng cột ≤ 1 px, không cụm nào gãy (K9).

**Commit:** `Đợt 23: hộp chuông theo thời gian, tin để biết gộp một dòng (N397)`.

## Việc 5 · Tin bật góc màn (23b)

**Tệp:** `NhacViec.tsx:119-145` và `TinPu`, `NhieuTinPu` cuối tệp; `index.css` (`pu`).

- Dùng `gopTin` + `cauDong` với `tinMoi.ds` (máy chủ đã lọc `cua_ban`). Một dòng: đúng dáng dòng trong hộp. Từ hai dòng: tối đa ba dòng một hàng, còn lại "+n tin nữa".
- Giữ `pisa:tin-da-thay:{uid}`, 6 giây, rê thì giữ, bấm thì mở, lọc tin không mở được ở Góc nhìn hiện tại.
- Không sửa nút Nhắc việc và hộp của nó (N327).

**Phép kiểm:** [ ] chỉ tin để biết tới → không bật, số chuông vẫn tăng. [ ] 5 tin của bạn → ba hàng và "+2 tin nữa". [ ] tải lại trang → không bật lại. Sửa `scripts/bam-thu-chuong-viec.mjs` theo dáng mới.

**Commit:** `Đợt 23: tin góc màn chỉ bật tin của bạn (N397)`.

---

## Việc 6 · Sắp tới giờ hạn (23a, sau khi N394 vào main)

**Tệp:** `server/src/worklist/sapGio.ts`, một đường ở `routes/index.ts`, `platform/thongBao.ts` (luật ẩn), `web/src/modules/platform/nhacGioHan.ts`.

**Đường mới:** `POST /notifications/sap-gio`, thân `{ viec: { khoa: string; nhom: string }[] }`, 1 đến 20 việc, trả `{ ok: true, n: số tin mới }`.

- Máy chủ dựng lại danh sách của chính người gọi một lần: `myWork(p, { chiNhom })` như `datKhanDong` (`khanDong.ts:39`), `nhom` bắt buộc và phải có trong `GROUP_META`. Khoá không có trong danh sách, hoặc không phải việc người đó giữ → 404, không ghi tin nào.
- Chỉ ghi khi giờ lấy từ `viec_han_gio` (giờ họp không tính), còn từ 0 tới 60 phút theo giờ Việt Nam, việc chưa xong, và giờ được đặt (`viec_han_gio.luc`) trước mốc 60 phút. Không đủ điều kiện → bỏ qua, không lỗi.
- Khoá `sap-gio:{loại}:{id}:{ngày giờ hạn}`, `loai: 'sap_gio'`, `cua_ban` 1, `boi` null, KHÔNG đẩy điện thoại (gửi nhóm `biet`; loại tự cho `cua_ban` 1).
- Ẩn lúc đọc, như `TIN_HOP_DA_BO`: việc đã xong / đã bỏ, hoặc `viec_han_gio` không còn khớp mốc trong khoá. Hoàn tác thì tự hiện.
- Web: dùng lại đồng hồ `dongHo.ts` của N394 với mốc lùi 60 phút; mở trang trong giờ cuối thì báo ngay một lần. Gộp việc cùng mốc vào một lời gọi, nhớ mốc đã báo trong phiên, xong thì `invalidate('/my-work')`. Đang đặt ngày demo thì không chạy.

**Phép kiểm viết trước:**

- [ ] Hạn 17:00, hai tab báo lúc 16:00 → một tin. Xong việc → tin ẩn. Đổi giờ 18:00 → tin cũ ẩn, 17:00 có tin mới.
- [ ] Giao việc lúc 16:30 hạn 17:00 → không ghi. Báo lúc 15:50 hoặc 17:01 → không ghi.
- [ ] Việc của người khác, khoá lạ, `nhom` lạ, 21 việc → 404 / 400, không ghi tin nào.
- [ ] Không có bản đẩy điện thoại. Đường mới có trần ở `tocDoDuong.ts`.

**Commit:** `Đợt 23: nhắc khi việc còn 1 giờ (N397)`.

## Khép đợt (23b)

- [ ] Gộp 23a và main, chạy lại hai tệp phép kiểm, `tocDoDuong`, các tệp ở Việc 2.
- [ ] Trên bản chép: migrate, rồi mở chuông của người nhiều tin nhất; ghi số dòng trước / sau (TK mục 1: 110 → khoảng 36).
- [ ] `kiem.mjs --tu 1280 --bo 63,19` trên tệp web vừa sửa, `/ponytail-review`, ảnh cặp, `khop-khac.md`.
- [ ] Chờ PTA cho lượt, `npm run check` tới EXIT 0 và mọi bước kiem-*, mở PR, nhắn PTA số PR, sha, đường dẫn ảnh.
