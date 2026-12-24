# Bàn giao Đợt 29 · Check nhanh hơn

## Cách chạy

| Việc | Lệnh |
|---|---|
| Một lượt đủ, một máy | `npm run check` |
| Nửa đầu, máy 1 | `PISA_SO_NHOM=6 PISA_CHI_NHOM=1,2,3 npm run check` |
| Nửa sau, máy 2 | `PISA_SO_NHOM=6 PISA_CHI_NHOM=4,5,6 npm run check` |
| Ghi lại bảng giờ | `PISA_GHI_GIO=1 npm run check`, rồi commit `server/src/tests/thoi-gian.json` |

**Hai nửa mới là một lượt đủ khi:** cả hai `CHECK ĐẠT` và mã thoát 0; dòng `NỬA …` của hai bên cùng commit, không có chữ "sửa chưa commit"; số tệp cộng lại bằng tổng.
Nửa sau chạy thêm `tocDo`, sqld, `tsc` web và chín `kiem-*`. Nửa đầu chỉ dựng máy chủ và chạy nhóm.
Không đặt `PISA_GHI_GIO` khi chạy nửa check: bảng giờ đổi thì nửa kia chia khác. Bảng giờ chỉ ghi khi lượt đó đạt.

## Số đo (máy Windows của chủ SP, có phiên khác chạy cùng lúc)

Chỉ để so trước / sau trên cùng máy, không phải số cloud.

| Lượt | Cả lượt | Các nhóm |
|---|---|---|
| Trước, một lượt đủ (3 nhóm) | 586 giây | 409 · 515 · 477 |
| Sau, một lượt đủ (3 nhóm) | 596 giây | 521 · 560 · 557 |
| Sau, nửa đầu (1, 2, 3 trên 6) | 291 giây | 231 · 253 · 252 |
| Sau, nửa sau (4, 5, 6 trên 6) | 360 giây | 327 · 322 · 310 |

- Một lượt đủ trên một máy **không nhanh hơn** ở lần đo này. Các nhóm đều nhau hơn (lệch 39 giây thay vì 106), nhưng main có thêm N434 và máy lúc đó bận hơn, nên không tách được phần nào do đâu.
- Lợi thật là ở hai máy: chờ nửa lâu nhất, 360 giây thay vì 586.
- Nửa sau đúng 6 phút, chưa dưới 6 phút như đích. Nó gánh thêm `tocDo` (158 giây) và `tsc` web. Chưa chuyển bớt vì chưa có số cloud.

## Số phép

| | Trước (`5b53dffc2`) | Sau |
|---|---|---|
| Tổng | 9.191 | 9.242 |
| `banChinh` | 80 | 56 + 24 (`banChinhSaoLuu`) = 80 |
| `prN434` (từ main) | 0 | 46 |
| Phép mới của Đợt 29 (DG-7 đến DG-10) | 0 | 4 |
| `[BB] banChinhSaoLuu` (phép bất biến tự có cho mỗi tệp đăng ký trước prTk) | 0 | 1 |

So tên từng phép: không mất phép nào. Hai nửa: 318 + 321 = 639 tệp, 4.598 + 4.644 = 9.242 phép, commit `9c00c9e0e`.

## Cố ý làm hỏng

| Chỗ hỏng | Kết quả | Mã thoát |
|---|---|---|
| `kiem-hook` | `CHECK ĐỎ: kiem-hook` | 1 |
| lỗi kiểu trong `web/src` | `CHECK ĐỎ: tsc web` | 1 |
| phép DG-1 của máy chủ | `CHECK ĐỎ: chayNhom` | 1 |

Ba lượt này chỉ chạy một hai tệp phép kiểm (`PISA_CHI_TEP`) cho nhanh; các bước khác vẫn chạy nốt. Lần thử đầu của `kiem-hook` ra xanh vì dòng hỏng nằm sau `process.exit` có sẵn; chèn lên đầu tệp thì đỏ. `PISA_CHI_NHOM` rỗng, trùng, 0, 7 đều dừng với mã 1.

Chưa thử: một bước bị giết bằng tín hiệu (mã coi mọi kết quả khác 0 là đỏ). Các ca sqld bị bỏ qua vì Windows không có sqld.

## Chỗ bỏ qua ở Việc 4

- `tongQuan`: 32 trong 34 giây nằm ở **một** phép ("bấm MỌI ô ra đúng số dòng"). Tách tệp không bớt được; phải viết lại phép đó.
- `prYt4`: chạy lẻ thì đỏ 9 phép, vì dựa vào dữ liệu tệp chuỗi trước nó. Giữ trong `GIU_CHUOI`; tách trong chuỗi không nhanh hơn vì chuỗi chạy nối nhau.

## Chờ PTA

1. Đo trên cloud, một lượt đủ và từng nửa, rồi ghi lại bảng giờ bằng số cloud. Bảng đang dùng số Windows.
2. Hai tệp lâu nhất trên máy này là `prDot20c` (86 giây, 6 phép) và `prDot21a` (78 giây, 17 phép), không phải ba tệp trong kế hoạch. Có muốn xem tách chúng không?
3. Nửa sau còn lâu hơn trên cloud thì chuyển `tocDo` sang nửa đầu.
4. Sổ tay `docs/pta/so-tay.md` chưa có cách chạy nửa check (ngoài phạm vi tệp được sửa).
