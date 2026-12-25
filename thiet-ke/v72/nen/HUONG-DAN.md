# Nền mockup v72: cách viết một phương án

Mở `thiet-ke/v72/index.html` (bấm đúp là chạy, không cần máy chủ). Mỗi phương án = hai tệp `pa/<mã>.js` + `pa/<mã>.css`, `nen/nap.js` tự nạp: `lich-thi` rồi `lop-a/b/c/x`, `ds-a/b/c/x`, `pc-1/2`. Không sửa `nen/`; thiếu gì nhắn phiên hvl-nen.

```js
PA.them({ ma: 'lop-a', trang: 'lop', ten: 'A · Tên ngắn', loi: 'Lõi một câu',   // trang: ds | lop | pc | lt | hv
  doiLuat: [{ ma: 'L1', khu: 'y-thuc', nay: '…', doi: '…', viSao: '…' }],
  ve(goc, tt) { goc.innerHTML = `<div class="trang cot">…</div>`; },            // gọi lại mỗi khi hash hoặc DL đổi
  lam: { ghi(arg, el, ev) { KHUNG.doi(() => DL.lam.themPa(+arg, {…}), 'Đã thêm PA'); } },
  go: { loc(giaTri, o) {} } });                                                  // tuỳ chọn, cho ô có data-go
```
CSS: mọi luật bắt đầu bằng `.<mã>-`. Chữ ≥ 13 px, chữ chính 15 px.

**Trạng thái trên hash** `tt = {trang, pa, vai, lop, mat, tab, hv, xem, loc, khu, luat, gon, goc, …}`; thêm khoá riêng thoải mái (đặt tên `<mã>_…`). vai: `gv` (GVCN Hạ Vy) `gvbm` (Đông Quân, S) `tvv` (Khánh An) `leader` `cx`; mat: `ca-hai` `hoc-thuat` `kinh-doanh`; lop: `ft` `th` `ft-kt` `th-kt` hoặc id lớp bất kỳ. Đổi trang / lớp thì khung xoá tab, hv, xem, loc, khu.

## Sự kiện, khỏi tự gắn
| Viết | Được |
|---|---|
| `data-di="tab=y-thuc&hv=3"` | đổi hash (khoá rỗng = xoá) |
| `data-lam="ten" data-arg="…"` | `lam.ten(arg, el, ev)`; hộp / panel có `lam` riêng thì dùng cái đó. arg là chuỗi |
| `data-go="loc"` trên ô gõ, `data-doi="ten"` trên select | `go.loc(giá trị, ô)`, không có thì ghi thẳng hash · `lam.ten` |
| `data-ds="1"` bọc các `data-muc` | ↑ ↓ đi dòng, Enter mở; `data-ds="chon"` thì đi tới là mở |
| `data-cuon="ten"` | giữ chỗ cuộn của khung con qua các lần vẽ |
| `data-khu="ten"` | tên khu cho link và khoanh. Bắt buộc: `dau-trang` `can-chu-y` `bang` `lua-hv` `y-thuc` `bao-cao` `cuoi-khoa` `lich-su` `sos` `lich-thi` `phan-cong` |
| `data-doi-luat="L1"` | tự gắn nhãn "Đổi luật" (tắt bằng `luat=0`) |

## KHUNG
`di({hv: 3}, {thay})` đổi hash · `mo({trang:'lop', lop:'ft'})` sang trang có đường về · `quayLai('mặc định')` về đúng nguồn, đúng chỗ cuộn · `moHoSo(hvId)` `moLop(lopId, tab)` · `nhung(ô, mã)` vẽ phương án khác vào một ô
`doi(fn, 'Đã …', {tai, giuPanel})` sửa DL + vẽ lại + Hoàn tác; `tai: '#o-1'` thì hiện "✓ Đã lưu · Hoàn tác" ngay tại đó thay toast
`hop(neo, html, {rong, phai, lam, ten})` hộp dưới nút · `menu(neo, ['Nhóm', {ten, lam(){}, nguy, tat, icon, chon}])` · `panel({ten, phu, ve(el), chan, rong, lam})` (gõ dở thì hỏi trước khi đóng) · `dongHop()` `dongPanel(true)` · `hoi({ten, chu, nut, nguy})` → Promise true / false · `toast(chữ)`
Link trình bày: `…&khu=y-thuc` cuộn và khoanh · `&gon=1` giấu thanh trên · `pa=hien-trang` màn hiện nay · `KHUNG.moi(hash)` về dữ liệu ban đầu.

## BP (trả chuỗi HTML; chữ người gõ phải qua `BP.esc`)
Thuộc tính chung `o`: `lam arg di khu muc luat id ten(aria-label) mo(title)`.
`nut(chữ, {loai:'chinh|nguy|tron', co:'vua|nho', icon, tat, bat})` `link` `chip(chữ, 'ok|bad|soon|doing|lich')` `sos(DL.sos(h), h.id)` (bấm ra "Vì sao") `diem(v, {dat, pt, khongDau})` `avatar(tên, 'nho|to')` `ngay(iso)` `doan([{ma, ten, lam|di}], đang chọn)` `tabs([{ma, ten, so, loai}], đang chọn)` `loc(chữ, bật, {so})` `bang(cột, hàng, {ds})` `oTim(giá trị)` `chon(ds, giá trị, {doi})` `nhan(tên, ô)` `tich(chữ, bật, {phu})` `tien(n, tổng)` `rong(chữ, nút)` `veLai(chữ)` `icon(tên)`
`bang`: cột `{ten, rong:'90px', kieu:'giua|phai', an}` (cột tên bỏ `rong` để co giãn), hàng `{o:[html…], muc, di, lam, arg, chon, duoi}`.
Lớp CSS: `.trang .the .the-than .hang(.gian .xuong) .cot .day .h1 .h2 .h3 .phu .mo .so .mot-dong .do .vang .xanh .an .dong .o .o-diem .nhan .rong`; màu dùng biến của web (`--surface --line --text --text-dim --accent --ok-rgb --bad-rgb --soon-rgb` …), tối và sáng tự đổi.

## DL (toàn bộ GIẢ; hôm nay 25/12/26, W4 DEC)
Bảng: `DL.lops` (38: 36 đang học, 2 đã kết thúc) `hvs` (244 đang học) `cases` (kèm `pas`) `viPhams` `tinhHinhs` `traoDois` `lichSu` `nguois`. **Lấy lại từ `DL` trong mỗi lần `ve`**, Hoàn tác thay cả mảng.
- Lớp: `lop(id|hv)` `hvLop(lớp)` `luotMoi` `luotKe` `oTrong(lớp)` `tyLe(lớp, lượt, kỹ năng|'O')` (FT chỉ đếm HV đủ Overall, Overall đạt thì mọi kỹ năng tính đạt, như web) `viecLop(lớp)` → {gap, quaHan, thieuGv, sos:[n1,n2,n3]} · `gv{L,R,W1,W2,S}` (lớp thường L R W S), null = trống, `choDoi[{ky, gv, tu}]`, `xepLich` null = chưa có, `tuanThu/tongTuan`
- Điểm: `KY` `tenKy(k, hv)` `nganKy` `oNhap(hv)` ô để nhập · `oDiem(hv, lượt, W1)` thô · `diemKy(hv, lượt, k)` số | [đúng, tổng] | 'huy' | null · `overall` `kyVong(…, k|'O')` `dat` true / false / null. Luật đang chạy: một Target cho cả bốn kỹ năng; kỳ vọng MT1 = Target − 1, MT2 = − 0,5, từ MT3 = Target; Overall đạt kỳ vọng thì không SOS dù có kỹ năng thiếu; lớp thường ≥ 70% · `sos(hv)` → {muc, tam, ky, luot}
- HV: `caseCua` `paMo` `viPhamCua` `bacKe` `tinhHinhCua` `traoDoiCua` `lanCuoiPh` `thieu` `goiYCuoi` `canChonBuoc`; trường `target dauVao lienHe thi{ngay,thang,tt,ghiChu,kq} buoc chuyenTu chuyenDi tamDung tienDo[thứ Hai][kỹ năng] baoCao[phần] cuoiKhoa ghiChuTvv huongTiep`
- **`canChuY(vai, lopId?, {mat, ai})`** → mỗi HV một dòng, gấp trước: `{hv, muc:'gap'|'som'|'biet', ma, lyDo, viec, ai, han, them:[…]}`. Mọi phương án dùng chung hàm này để số khớp nhau. `viecCua(hv)` mọi lý do (quá hạn thì `muc` là `gap` ngay từ nền, trang không tự nâng) · `lechNhip(lopId?)` → thêm `ben`, `benKia` · **`daNhac(hv, ai, viec?)`** đã nhắc người đó hôm nay chưa: đừng ghi cờ riêng trên HV, trang khác không thấy. `viec` là dòng việc của `viecCua` (chắc nhất), hoặc `ma` / `lyDo` / `viec` của nó; bỏ trống = việc gì cũng tính
- Hằng: `NHOM_VP BAC LOAI_PA BUOC_SOS MUC_BC TIEU_CHI BUOC_CUOI TT_THI KQ_PH`; ngày: `NAY tuan(iso) thuHai cong(iso, n) conNgay ngayTu chuNgay khong(bỏ dấu)`
- Sửa: `DL.lam.` `nhapDiem themCase themPa xongPa dongCase chonBuoc duyetBuoc xongBuoc ghiViPham xuLyViPham ghiNhanViPham xoaViPham traoDoi hoiTinhHinh traLoi ghiTienDo vietBaoCao chuyenLop huyChuyen docBanGiao tamDung hocLai luuCuoiKhoa chotCuoiKhoa huyCuoiKhoa lichThi ghiKqThi suaHv ghiChuTvv doiTvv phanCong xepLich ketThucLop moLaiLop nhac boNhac` (tham số xem cuối `nen/du-lieu.js`). `traoDoi` tự xong việc báo PH đang chờ, trừ khi kết quả là "Hẹn gọi lại" hoặc "Không nghe máy". `lanCuoiPh` = lần gần nhất gặp được PH (bỏ "Không nghe máy"); mọi cuộc gọi ở `traoDoiCua`. GVCN đã dặn HV trước khi thi: `lichThi(h, { dan: DL.NAY })`.

## Tự kiểm trước khi đẩy
`node thiet-ke/v72/thu.mjs <mã> --bam --anh <thư mục ngoài kho>` (thêm `--vai tvv --lop ft --rong 1440` để nhanh). Rồi `kiem.mjs … --tu 1280 --bo 63,19`. Một trình duyệt một lúc.

## Màn hiện nay (`pa=hien-trang`)

35 màn chụp từ web chạy trên dữ liệu giả của `DL`, HTML + CSS tĩnh, danh sách ở `nen/hien-trang/muc-luc.js`. Không bấm được bên trong; đổi màn bằng hàng nút phía trên.
Link: `index.html#trang=lop&pa=hien-trang&vai=gv&lop=ft&tab=y-thuc`. `trang`: lop, ds, lt, pc · `vai`: gv, tvv, leader (vai khác lấy vai gần nhất) · `tab`: trống, tien-do, y-thuc, phan-tich, bao-cao, cuoi-khoa, hoc-vien (lớp đã kết thúc), sos, mo-lop.
Điểm, Target, ngày thi, GV trùng `DL`. SOS, Case, số việc do máy chủ tự tính theo luật nên số việc trên màn cũ có thể khác `DL.viec`: khi so sánh, lấy số lần bấm và cách trình bày, đừng so số việc.

## Nhúng ở trang khác thư mục

Đặt `window.V72_GOC` (đường tới `v72/`) trước `nen/nap.js`. `window.V72_KHONG_GAN = true` thì tự gọi `KHUNG.gan(ô)` sau `await V72_SAN_SANG`.

## Gộp tệp

`node thiet-ke/v72/dong-goi.mjs [thư-mục-ra]` gộp `index.html`, `so-sanh.html`, `trinh-bay.html` thành HTML tự chứa (phông, màn hiện nay, phương án đang có, ảnh trong `thiet-ke/v72/anh/`). Link giữa ba trang viết tương đối: `index.html#trang=lop&pa=lop-x`. Còn sót tệp ngoài thì in ra và thoát 1.

Trong lúc chuột đang bấm hoặc đang Tab, `KHUNG.ve` / `KHUNG.doi` hoãn vẽ tới khi thả, để cú bấm và con trỏ sang ô kế không mất. Đừng tìm phần tử mới ngay sau `ve()` trong hàm chạy lúc ô vừa đổi giá trị; ô gõ cần `data-go`, `data-lam` + `data-arg` hoặc `id` riêng thì con trỏ mới được trả lại.

Mã `bao-kq` (N72): lớp thường có điểm Progress / Final mà chưa báo PH, việc của TVV, hạn 5 ngày; hết khi gặp được PH. Dùng chung ô "Trao đổi với PH" như `lau-ph`; HV còn `sos-ph` thì không sinh thêm.

`troGiup: { gv: [['Tên', 'một câu'], …], tvv: […] }` khai trong `PA.them`: hiện ở nút "?" theo vai, trên phần phím tắt.
