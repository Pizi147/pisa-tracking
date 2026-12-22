# Kế hoạch đợt Công việc mới · Cột mục bên trái, "Mọi việc" theo hạn (N337, N338)

> **Cho session code:** dùng `superpowers:executing-plans` (làm tuần tự trong phiên, không chia agent), `karpathy-guidelines`, `/ponytail lite`. Giao diện gọi skill `thiet-ke` đầu tiên (K15): việc này đang ở bước 5 (dựng), mockup đã duyệt. Bước đánh dấu bằng ô `- [ ]`.

**Mục tiêu:** màn Công việc của mọi vai giống mockup `thiet-ke/v54/cong-viec-vuot-khung.html` chủ SP đã duyệt (N341), không mất thao tác nào.

**Cách làm:** hàng nhóm gạch chân + hai nút Đang theo dõi / Chờ duyệt + chip Khẩn cấp + chữ Lưu trữ gom vào một cột mục bên trái (`CotMuc`). Trang thành lưới ba cột: cột mục · danh sách · khung việc. Danh sách "Mọi việc" chia theo hạn bằng một hàm mới cạnh `chiaMucTab`; danh sách, dòng việc, panel giữ nguyên code.

**Nền:** main `52ff8c75f` trở lên (đầu trang Đợt 9 đã gộp). Model Opus 5.5 high; phương án B Sonnet 5.5 high. Một nhánh, một check, một PR (K13). **Không migrate, không đổi quyền, không đổi cách tính hạn hay số việc.**

**Mã luật:** N337, N338, N341, N343 · giữ N135, N142, N274, N278, N292, N307, N328 · SỬA N181 (năm nhóm gạch chân), N322 (ba hàng đầu trang) · K2–K9, K11, K12, K15, K16, K18, K19.

## Ràng buộc (áp cho mọi việc)

- Hình ảnh theo mockup sát. Tính năng theo bảng "Thao tác: trước và sau" ở cuối mockup: mọi dòng "Có / Giữ nguyên" phải còn.
- Bề ngang (px): cột mục **216**, thu gọn **76**; khung việc **800** (từ 1440), **768** (1280); khung Lớp của tôi / HV của tôi **480** (1440), **420** (1280); ở 1280 đang mở việc mà mở rộng cột thì cột **160**, nhãn được xuống hai dòng.
- Chữ mới, đúng từng chữ: `Mọi việc` · `Thu gọn` · `Mở rộng` · `Quá hạn` · `Hôm nay` · `Tuần này` · `Tuần sau` · `Sau đó` · `Chưa có hạn` · `Tuần trước` · `Trước đó`. Đủ bản tiếng Anh ở `shared/i18n/en`.
- Cấm "còn n ngày" (N292 ②). Mục 0 việc ẩn số, không "–" (PR-39 ⑦). **Màu số cạnh mục (N349):** có quá hạn → đỏ; không quá hạn mà có việc hạn trong 3 ngày (`laGanHan`: hôm nay + 2 ngày tới) → vàng (`--soon-rgb`); còn lại màu thường. Chỉ đổi màu chữ, không thêm vạch, nền, chữ "gần hạn".
- `aria-current="page"` cho mục đang chọn; hình trong cột là biểu tượng nét có sẵn của app, không thêm bộ mới.
- Đường dẫn cũ vẫn chạy: `?nhom=case-hoc-thuat`, `?nhom=duyet&the=…`, `?viec=…`, `?loc=khan`, `?loc=da-giao`, `/cong-viec/yeu-cau?the=…`, Lưu trữ mang theo nhóm / chữ tìm / người.
- Không gõ được chữ thì không mất chữ: đổi mục, thu gọn, mở rộng đều đi qua `boChuRoi` như đổi nhóm hiện nay; **thu gọn / mở rộng cột không được dựng lại panel** (chữ đang gõ còn nguyên, không hỏi gì).

## Điều hay vỡ (mỗi dòng có phép kiểm ở việc ghi trong ngoặc)

1. Đang gõ dở trong panel, bấm Mở rộng / Thu gọn: chữ còn nguyên, panel không tải lại (Việc 3).
2. Mở trang từ link chuông `?viec=…` không kèm `nhom`: danh sách ở Mọi việc, dòng được tô, cột thu gọn; đóng panel thì cột mở lại theo lựa chọn đã nhớ (Việc 3).
3. Hai người dùng chung máy: lựa chọn thu gọn của người này không áp cho người kia (Việc 3).
4. Chủ nhật: hạn hôm nay vào Hôm nay, không có mục Tuần này rỗng (Việc 1).
5. Bài Speaking chấm chéo quá hạn: vẫn không cộng vào số (T18), nhưng không biến mất khỏi Mọi việc (Việc 2).

## Tệp

| Tệp | Việc |
|---|---|
| `DESIGN.md` | Thêm "Luật V6 · Công việc ba cột"; đánh dấu các dòng N181, N322 đã thay |
| `shared/domain/tongQuan.ts` | `chiaMucHan` cạnh `chiaMucTab` |
| `web/src/modules/congViec/CotMuc.tsx` | MỚI: cột mục, thay cả `BangNhom` lẫn `CapXem` |
| `web/src/modules/congViec/BangNhom.tsx` | XOÁ sau khi `CotMuc` thay xong |
| `web/src/modules/congViec/HoTroHocVienTab.tsx` | Lưới ba cột, mục mặc định, hàng lọc khi mở việc |
| `web/src/modules/congViec/TabTheoDoi.tsx` | Ô tìm, Mọi lớp, ô chi nhánh, chia theo hạn |
| `server/src/worklist/{giaoViec,theoDoiViec}.ts`, `server/src/yThuc/tuyen.ts` | Thêm `cn` (mã chi nhánh của lớp / HV) vào ba loại dòng theo dõi |
| `web/src/index.css` | Khối `.cv-cot-muc`; bỏ `.cv-nhom*`, `.cv-xem-hl`, `.cv-chip-khan`, `.cv-dau-vach` khi không còn ai dùng |
| `shared/huongDan/{chung,gv,ql,admin}.ts`, `shared/i18n/en` | Chữ chỉ chỗ: "mục … ở cột bên trái" |
| `server/src/tests/prCongViecMoi.tests.ts` | MỚI; sửa `prDot9`, `prPR39`, `prCvTab` chỗ đọc `BangNhom.tsx` |

---

## Việc 1 · Chia danh sách theo hạn

**Tạo ra:** `chiaMucHan<T extends ViecGom & { key: string; urgency: string; due?: string | null }>(dong: readonly T[], homNay: string): MucTab<T>[]` ở `shared/domain/tongQuan.ts`.

| Khoá | Nhãn | Dòng vào đây |
|---|---|---|
| `han-qua` | Quá hạn | `urgency === 'overdue'` |
| `han-hom-nay` | Hôm nay | `due` = hôm nay |
| `han-tuan-nay` | Tuần này | sau hôm nay, tới hết Chủ nhật tuần này |
| `han-tuan-sau` | Tuần sau | thứ Hai tới Chủ nhật tuần kế |
| `han-sau` | Sau đó | xa hơn |
| `han-khong` | Chưa có hạn | không có `due` và không quá hạn |

Trong mỗi mục xếp bằng `soSanhDongViec` sẵn có (N135: Khẩn → hạn → lớp → HV). Mục rỗng không trả về. Tuần tính bằng `mondayOfDate` ở `week.ts`, không viết hàm ngày mới. `quaHan` của mục Quá hạn = số dòng, mục khác = 0.

- [ ] Viết phép kiểm `chiaMucHan` với hôm nay `2026-12-22` (thứ Ba): `2026-12-21` quá hạn → `han-qua`; `2026-12-22` → `han-hom-nay`; `2026-12-27` → `han-tuan-nay`; `2026-12-28` và `2027-01-03` → `han-tuan-sau`; `2027-01-04` → `han-sau`; `null` → `han-khong`. Với hôm nay `2026-12-27` (Chủ nhật): không có `han-tuan-nay`. Khẩn hạn muộn hơn đứng trên không Khẩn hạn sớm hơn trong cùng mục. Hạn có giờ `2026-12-22T17:00` (Đợt 10) vẫn vào Hôm nay.
- [ ] Chạy, thấy đỏ. Viết hàm. Chạy, thấy xanh. Commit.

## Việc 2 · Mục "Mọi việc" cho mọi vai

**Dùng:** `chiaMucHan` (Việc 1). Khoá mục là `tat-ca` (Admin đang có; máy chủ `/my-work/da-xong?nhom=tat-ca` và `dem` đã hiểu, không đổi máy chủ).

- `thuTuTab` của vai không phải Admin = `['tat-ca', ...TAB_CV]`; nhãn `Mọi việc` cho cả Admin (đổi nhãn cũ "Tất cả" ở `NHAN_TAB_ADMIN['tat-ca']`).
- Mục mặc định khi mở trang = `tat-ca` cho mọi vai. `tabMacDinh` không còn dùng ở màn này; giữ hàm nếu nơi khác gọi, không thì xoá cùng phép kiểm.
- Link `?viec=` không kèm `nhom`: ở `tat-ca` (bỏ nhánh `tabViec`), trừ dòng chỉ có ở Đang theo dõi như hiện nay.
- Danh sách ở `tat-ca` (cả khi `loc=khan`): `chiaMucHan`. Ở một nhóm: `chiaMucTab` như cũ. `demMuc` tính bằng cùng hàm chia với danh sách, để số đầu mục bằng số dòng.
- `khanXuyen` nay = `loc === 'khan'` và không ở Chờ duyệt / Đang theo dõi / Yêu cầu của tôi; mục đang chọn là Khẩn cấp.
- **Speaking chấm chéo** (`laViecChamCheo`) không vào khoảng hạn: giữ nguyên khối riêng của nó, đứng cuối "Mọi việc"; ở Chấm bài như cũ. Không cộng vào số mục (T18).
- **PA đang chạy** (`PaDangChayKhoi`) vẫn chỉ ở Case & phương án, vì không phải việc (TU2-4). Mockup có vẽ một dòng ở "Sau đó": bỏ, ghi vào `khop-khac.md`.
- **Đã bỏ qua** (`DaBoQua`): cuối Vận hành như cũ và cuối "Mọi việc".
- **Lọc Đã hoàn thành** ở "Mọi việc": chia theo tuần hoàn thành: Tuần này · Tuần trước · Trước đó, ngày xong mới nhất trước. Dùng `tuanXong` tại chỗ trong `DanhSachViec` (cụm `cum`), không thêm request. Ở một nhóm giữ như cũ.
- Gập / mở từng khoảng hạn: dùng cơ chế nhớ gập sẵn có (`pisa.cv.gap.…`), khoá mục là khoá ở Việc 1. Mặc định mở Quá hạn, Hôm nay, Tuần này; gập Tuần sau, Sau đó; Chưa có hạn mở. Đang tìm thì mở hết.
- "Xem thêm n" (`soHien = 10`) giữ nguyên cho từng mục.

- [ ] Phép kiểm: GV có việc ở ba nhóm → "Mọi việc" có đủ và tổng số bằng tổng các nhóm; bài chấm chéo không vào `chiaMucHan`; mặc định mở `tat-ca` ở cả bốn dạng vai (GV, TVV, quản lý, Admin).
- [ ] Làm, chạy xanh, commit.

## Việc 3 · Cột mục bên trái

**Tạo ra:** `web/src/modules/congViec/CotMuc.tsx`

```ts
export type MucCot = { key: string; nhan: string; hinh: TenHinh; so: number | null; do?: boolean; /** N349: không quá hạn, có việc hạn trong 3 ngày */ vang?: boolean; mo?: boolean; /** đổi trang, hiện "›" */ den?: string };
export function CotMuc(p: { nhom: readonly MucCot[][]; chon: string; thu: boolean; onThu: (thu: boolean) => void; onChon: (key: string) => void }): JSX.Element;
```

`nhom` là ba cụm cách nhau một vạch mảnh: ① Mọi việc · Khẩn cấp (ẩn khi 0 và không đang chọn) ② các nhóm việc ③ Đang theo dõi · Chờ duyệt (người có quyền duyệt) · Yêu cầu của tôi (GV, có quyền gửi yêu cầu) · Lưu trữ ›.

- Khung `<nav aria-label="Mục công việc">`, mỗi mục một `<button>`; Lưu trữ là link (`den` = `duongLuuTru`). Nút đầu cột `aria-expanded`, tên `Thu gọn` / `Mở rộng`.
- Thu gọn: hình + số. Tên mục hiện khi rê chuột hoặc phím Tab tới (chip bên phải hình, như mockup), và luôn có trong `aria-label` kèm số: `Chấm bài · 12 việc · có việc quá hạn`; số vàng thì `… · có việc gần hạn`. Số trên 99 ghi `99+` khi thu gọn, đủ số khi mở rộng.
- Đang tìm: nhóm không khớp mờ đi (`mo`, N142 b4), vẫn bấm được.
- Cột dính khi cuộn danh sách; cột dài hơn màn thì tự cuộn trong nó.
- Dưới 1024 px: cột thành một hàng ngang cuộn được trên đầu danh sách, chỉ CSS, không làm thành phần thứ hai; ẩn nút thu gọn.

**Luật thu gọn (N338)** đặt trong một hook `useThuCot(uid, dangMoViec)` cùng tệp:

| Lúc | Cột |
|---|---|
| Không mở việc | Theo lựa chọn đã nhớ của người này (`localStorage` khoá `pisa.cv.cot.u<uid>`, bọc `try` như `nhoKhung`); chưa chọn thì mở rộng |
| Vừa mở một việc (từ không mở sang mở, kể cả mở bằng link) | Tự thu gọn, không ghi nhớ |
| Đang mở việc, người dùng bấm Mở rộng | Mở rộng; bấm sang việc khác vẫn mở rộng |
| Đóng việc | Về lựa chọn đã nhớ |

"Mở việc" gồm panel việc, Giao việc, Đang theo dõi, bình luận việc; không gồm duyệt tại dòng ở Chờ duyệt.

**Màu số (N349, chủ SP 22/12):** `do` thắng `vang`.
- Nhóm việc: `vang` = `BadgeTab.ganHan > 0` và không quá hạn. `ganHan` từng nhóm đã có sẵn, không thêm request.
- Chờ duyệt: `demHop` (`shared/domain/yeuCauDuyet.ts`) trả thêm `ganHan`, đếm bằng `laGanHan` trên các dòng đã nạp (0 câu SQL thêm); chỗ đang gán cứng `ganHan: 0` lấy số này.
- Khẩn cấp vẫn đỏ. Mọi việc màu thường (là tổng, tô thì lúc nào cũng có màu). Yêu cầu của tôi: đỏ khi bị từ chối như cũ. Đang theo dõi, Lưu trữ không có số.
- Đầu mục trong danh sách (`DaiNhom`): Hôm nay vàng cả chữ và số, như Quá hạn đỏ cả chữ và số; Tuần này, Tuần sau, đầu mục loại việc: chỉ số vàng, khi mục không có quá hạn mà có việc hạn trong 3 ngày; loại việc có quá hạn giữ "n quá hạn" đỏ, số việc màu thường. Đầu mục gập cũng tô (đếm trên cả mục, không phải phần đang hiện). Áp cả Đang theo dõi và Chờ duyệt. Bộ lọc Đã hoàn thành: không tô.

- [ ] Phép kiểm màu (N349): chỉ gần hạn → vàng; có cả quá hạn và gần hạn → đỏ; hạn ngày thứ 4 → màu thường; việc tạm dừng không tính; Mọi việc luôn màu thường; Hôm nay vàng cả chữ và số; việc đã xong không tô.
- [ ] Phép kiểm máy cho `useThuCot` tách thành hàm thuần `cotSau(truoc: { thu: boolean; tay: boolean }, su: 'mo' | 'dong' | 'bam', nho: boolean): { thu: boolean; tay: boolean }` ở `shared/domain/tongQuan.ts`, đủ bốn dòng bảng trên.
- [ ] Phép kiểm đọc mã: `CotMuc` có `aria-current`, ẩn số khi 0, không "–"; thay hai phép kiểm đọc `BangNhom.tsx` ở `prPR39`, `prDot9`.
- [ ] Làm `CotMuc` + CSS, xoá `BangNhom.tsx` và CSS không còn ai dùng (`git grep` trước khi xoá). Commit.

## Việc 4 · Lưới ba cột và hàng đầu trang

- Trang ở `lg` là lưới: `[cột mục] [giữa] [phải]`. "Giữa" chứa đầu trang (h1 · ? · ô chi nhánh · số việc · nút tạo), hàng lọc, chip đang lọc, danh sách; "phải" là khung Lớp của tôi / HV của tôi hoặc khung việc. Bỏ `lg:max-w-[max(260px,calc(100%-60vw))]` và `--pn-w: 60vw` ở màn này: `--pn-w` = `800px`, từ 1440 trở xuống `768px`. Panel việc mở ở hồ sơ lớp / HV (`PanelViec60`) KHÔNG đổi.
- Bề ngang tối thiểu của "giữa" ở 1280 đang mở việc, cột mở rộng 160: 1280 − 160 − 768 − khe = phần còn lại, dòng việc hai tầng như N307. Không để cuộn ngang.
- Đầu trang: bỏ `CapXem` và vạch ngăn; còn tên trang, ?, ô chi nhánh, số việc, nút tạo. Đang mở việc: số việc ẩn (đã có ở cột), như mockup.
- Hàng lọc khi không mở việc: ô tìm · của ai · Chọn người · Mọi lớp · Trạng thái (ba nút). Bỏ chip Khẩn cấp và Lưu trữ khỏi hàng.
- Hàng lọc khi đang mở việc: ô tìm · **Trạng thái thành một ô bấm xổ, vẫn hiện** · nút Lọc (của ai, Chọn người, Mọi lớp). Hết chỗ thì ô tìm co trước, không cái nào biến mất (N274, N278 ②).
- Danh sách của quản lý khi đang mở việc: người phụ trách nằm dưới mã lớp. Mã lớp + tên dài cắt bằng "…", rê thấy đủ.
- **Danh sách gọn (N352, chủ SP 22/12):** khung việc mở + danh sách ≤ 560 px thì tên HV và người phụ trách rút còn tên đệm + tên gọi (đệm Thị / Văn: họ + tên gọi; tên nước ngoài: tên gọi), dòng dưới còn tên việc · lượt · kỹ năng; giữ "chưa có TVV", tiến độ việc con, số nội dung, lý do Trao đổi với PH. Tên đủ ở `title` và khung việc. Chỉ CSS, không thêm request. Chờ duyệt, Đang theo dõi, màn rộng ghi tên đủ. Thay ý "tên dài cắt bằng …" ở dòng trên.
- Yêu cầu của tôi (GV): thành mục `yeu-cau` của cột (`?nhom=yeu-cau`), nội dung là `YeuCauCuaToi gon` đang gập ở cuối trang; số = chờ duyệt + bị từ chối, đỏ khi có bị từ chối. Bỏ khối gập cuối trang. Trang `/cong-viec/yeu-cau?the=` giữ nguyên.
- Ô "Việc · Lớp của tôi" dưới 1024 px giữ nguyên.

- [ ] Làm; mở màn thật một lần ở 1440 và 1280 với GV và Head, đối chiếu mockup. Commit.

## Việc 5 · Đang theo dõi, Chờ duyệt trong khung mới

- **Đang theo dõi:** cùng đầu trang và ô chi nhánh; hàng lọc: ô tìm · `Đã giao n` · Mọi lớp; danh sách chia theo hạn bằng `chiaMucHan` (dòng tuyến và dòng theo dõi lẻ dùng cùng một cách đổi sang `{ due, urgency }`), "Vừa xong 7 ngày" gập ở cuối như cũ. Đầu trang ghi `n việc đang theo dõi`.
- Máy chủ thêm `cn: number | null` cho ba loại dòng theo dõi (chi nhánh của lớp, không có lớp thì của HV). Lấy từ bảng đã nạp trong hàm, **không thêm câu SQL theo dòng**. Dòng không có chi nhánh hiện ở mọi lựa chọn.
- Ô chi nhánh ở Đang theo dõi lọc danh sách theo `cn`. **Chủ SP chốt 22/12 (N344).**
- **Chờ duyệt:** giữ `HopChoDuyet`, duyệt tại dòng, chọn nhiều; chỉ đổi chỗ đứng trong lưới.

- [ ] Phép kiểm: `cn` có ở cả ba loại dòng; số câu SQL của `GET /my-work/theo-doi` không tăng (`tocDoDuong.ts`).
- [ ] Làm, commit.

## Việc 6 · Trạng thái, hướng dẫn, DESIGN

- Đủ các khung ở phần "Các trạng thái" của mockup: đang tải (cột có ngay, số hiện sau), tìm mờ nhóm, tìm không thấy, lỗi mạng (đầu trang và bộ lọc giữ), hết việc trong nhóm, không còn việc nào, vừa làm xong, Đã hoàn thành, rất nhiều việc, xem một người, chưa được cấp phạm vi.
- "?" đầu trang giữ ba dòng. `shared/huongDan`: đổi chỗ chỉ "hàng nhóm" thành "cột bên trái"; các mốc `data-hd` (`cv-nhom-*`, `cv-pham-vi`, `cv-loc-them`, `cv-giao-viec`) vẫn tồn tại trên phần tử mới.
- `DESIGN.md` (chủ SP đã duyệt ② nên được sửa, K16): thêm "Luật V6 · Công việc ba cột" với các số ở phần Ràng buộc và bảng thu gọn; ghi "THAY N181, N322 (hàng nhóm, cặp nút)". **Đây là việc đầu tiên làm trong nhánh, trước khi viết CSS.**
- Bấm mục `Mọi việc` khi đang có bộ lọc: giữ bộ lọc, chỉ đổi mục.

- [ ] Làm, chạy `kiem.mjs --tu 1280 --bo 63,19` trên tệp vừa sửa, dán kết quả vào mô tả PR. Commit.

## Tốc độ + compute (K18)

Không thêm request khi mở trang: "Mọi việc" lấy từ `/my-work` đã nạp. Đã hoàn thành, Đang theo dõi, Yêu cầu của tôi, Lớp của tôi chỉ tải khi mở, như hiện nay. Thu gọn / mở rộng: 0 request. Ghi số đo `/my-work` và `/my-work/theo-doi` trước / sau (phải bằng nhau về số câu). Danh sách 150 việc: các mục gập không dựng dòng.

## Câu hỏi logic (K19)

| Mã | Trả lời | Phép kiểm |
|---|---|---|
| U1 mỗi vai mở để làm gì | GV, TVV: việc của mình theo hạn. Head, GĐCN: thêm Của GV / Tất cả, Chờ duyệt. Admin: nhóm riêng, cùng cột | bấm thử từng vai [B] |
| Q1 đếm hai lần | Số Mọi việc = tổng năm nhóm; Khẩn cấp là lọc, không cộng | Việc 2 [M] |
| Q2 quyền | Không đổi máy chủ ngoài thêm `cn`; Chờ duyệt vẫn theo `workApprove` | [M] |
| Q3 link cũ | Danh sách link ở Ràng buộc | [M] cho từng link |
| Q4 mất chữ | Đổi mục qua `boChuRoi`; thu gọn không dựng lại panel | [B] |

## Bấm thử cuối đợt (K13)

Skill `nguoi-dung-bam-thu`, một lượt, tối đa 30 phút, vai GV, TVV, Head, GĐCN (hai chi nhánh), Admin:

1. GV mở trang: vào Mọi việc, thấy đúng thứ tự hạn; bấm việc đầu: cột tự thu gọn, panel mở.
2. GV đang gõ dở Mô tả Case, bấm Mở rộng rồi Thu gọn: chữ còn nguyên.
3. GV mở rộng cột lúc đang mở việc, bấm việc khác: cột vẫn mở; đóng việc: về như trước.
4. GV thu gọn cột lúc không mở việc, tải lại trang: vẫn thu gọn. Đổi sang tài khoản khác: mở rộng.
5. GV bấm Khẩn cấp, rồi Chấm bài: hết lọc khẩn. Speaking chấm chéo vẫn mở và chấm được.
6. GV vào Yêu cầu của tôi, rút một yêu cầu.
7. TVV: Mọi việc, HV của tôi ở khung phải, làm xong một việc, Hoàn tác.
8. Head: Của tôi / Của GV / Tất cả, Chọn người, Mọi lớp; đang mở việc thì các ô đó trong Lọc, Trạng thái vẫn ở ngoài.
9. Head: Chờ duyệt, duyệt hai yêu cầu cùng lúc; Đang theo dõi, Đã giao.
10. GĐCN đổi chi nhánh ở Mọi việc và ở Đang theo dõi: danh sách và số đổi theo.
11. Tìm một HV: nhóm không khớp mờ; lọc Đã hoàn thành ở Mọi việc: chia theo tuần.
12. Mở từ chuông, từ Tổng quan, từ hồ sơ lớp: đúng việc, Quay lại đúng nguồn.
13. Admin: đúng năm nhóm của Admin, Nhập điểm hộ.
14. Màn 1280: không cuộn ngang, không chữ cắt giữa chừng ở mọi trạng thái cột.

## Ảnh gửi PTA (K12, K14)

Ảnh cặp mockup | web cả màn 1440: GV chưa mở việc, GV thu gọn, GV đang mở việc, GV đang mở việc và mở rộng, Head chưa mở việc, Head đang mở việc, Chờ duyệt, Đang theo dõi, TVV, Admin; 1280: GV ba trạng thái cột, Head đang mở việc; bản sáng một ảnh. Để ở `docs/anh/cong-viec-moi/`, không commit. `khop-khac.md` có bảng thao tác trước và sau đủ các dòng của mockup.

## Xong khi

EXIT 0 đủ bước `kiem-*`; 14 tình huống đạt; bảng thao tác không dòng nào mất; không còn `BangNhom`, `CapXem` trong mã; `DESIGN.md` có Luật V6. **Chủ SP duyệt ảnh trước khi gộp.**

## Không làm

Không đổi nội dung panel việc, dòng việc, cách tính hạn, số trên chuông và menu. Không đổi khung Nhắc việc, màu quá hạn 14 ngày, giờ hạn: thuộc Đợt 10. Không đổi panel việc mở ở hồ sơ lớp / HV.
