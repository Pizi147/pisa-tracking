# Bàn giao Đợt 16c · thư nhắc, Công việc mở ở "Tất cả", chữ đăng nhập lại

Phiên code `dot-16c`, nhánh `claude/dot-16c-thu-nhac-loc-76ab51`. Kế hoạch: `ke-hoach.md` Việc 6, 7, 8. Chưa push, chưa mở PR, chưa chạy `npm run check` đầy đủ.

## Đã làm

**Việc 7 (N377): Công việc mở ở "Tất cả".**
- Không có `tt` trên địa chỉ = Tất cả; `tt=chua`, `tt=da`, `tt=tat` vẫn đúng. Ô gọn chỉ tô khi khác Tất cả.
- Việc chưa xong hiện trước, đúng thứ tự cũ; việc đã xong tải sau và nằm sau. Số đầu trang là "–" tới khi đủ hai phần. Đang tải thì không báo hết việc.
- Lưu một việc, hay quay lại nhóm vừa xem: không gọi lại `/my-work/da-xong`. Tải lại khi hoàn tác, khi sửa việc đã xong, khi một việc khác xong theo, khi đổi tài khoản và khi bản cũ quá 5 phút.
- Người chưa có phạm vi vẫn thấy câu "Bạn chưa được cấp phạm vi nào". Tìm không khớp gì ở Tất cả vẫn có lối sang Lưu trữ. "Việc tiếp ›" chỉ đi trong việc chưa xong. F5 ở nhóm chỉ còn việc đã xong thì giữ nhóm.
- Hướng dẫn (`chung.ts:40`, `ql.ts:583`): đã xem, chỉ liệt kê ba lựa chọn, không cần sửa.

**Việc 6 (N376 ③): tên việc trong thư nhắc** = tên trên trang Công việc (`it.ten`, `tenNganViec`, `tenNhomNhac`), không có bảng tên thứ hai. Việc được giao giữ tên người giao đặt. Đuôi MT, W1 / W2, kỹ năng, môn bàn giao giữ để hai dòng cùng HV không giống hệt nhau. Ví dụ: "Kết quả cuối MT1 W2" → "Kết quả PA MT1 W2".

**Việc 8 (N380):** đổi chữ ở tiêu đề hộp, dòng dưới, dòng báo lưu, câu lỗi 401 và bản Anh; gỡ ba khoá cũ. `KhuonViec.tsx` chỉ sửa chú thích.

## Lệch kế hoạch
- Sửa thêm `web/src/modules/congViec/useDaXong.ts` và `vuaXong.ts` (ngoài danh sách tệp được giao). Không sửa hai tệp này thì mỗi lần lưu trang lại gọi `/my-work/da-xong`, trái mức phải đạt của Việc 7. `LuuTruPage` cũng dùng `useDaXong` và vẫn chạy cách cũ.
- Sửa thêm `server/src/phanTich/viecDaXong.ts` và một dòng ở `server/src/routes/index.ts` (`/my-work/da-xong` nhận thêm `loai`, `khung`, `loc`), theo quyết định 24/12. Không truyền ba tham số này thì kết quả như cũ. Lọc Khẩn cấp thêm một câu SQL.
- Phép kiểm cũ `prDot15` "D15-5" phải đổi ba tên mong đợi theo N376 ③: "Kết quả cuối R" → "Kết quả PA R", "Kết quả cuối MT1 W2" → "Kết quả PA MT1 W2", "Bàn giao môn L, W1" → "Bàn giao L, W1". `prOv14a` chỉ đổi chữ ở tên ca. Không xoá ca nào.
- `prCvM2b` 245, 275, `prUiCongViec` 113, `prCongViecMoi` 119: đã xem, vẫn đúng và xanh, không phải sửa.

## Số đo (bản chép của `mig.sqlite`)
**Mở trang tới lúc thấy việc đầu tiên**, đo xen kẽ 4 lượt mỗi kiểu, trung vị ms. "Trước" = `tt=chua` (chỉ gọi `/my-work`, như mặc định cũ), "sau" = không tham số.

| Vai | Trước | Sau | Lệch |
|---|---|---|---|
| TVV | 903 | 948 | +45 |
| GVCN | 925 | 949 | +24 |
| QL, "Tất cả" người | 2086 | 2010 | −76 |

Từng lượt dao động 900–1.023 ms (TVV, GVCN) và 1.420–2.546 ms (QL), nên chưa thấy chậm hơn rõ rệt. Máy đang thiếu RAM khi đo.

**Phần tải thêm sau khi việc đầu đã hiện** (câu SQL · dòng · ms · KB; đo trước khi thêm lọc ở `/my-work/da-xong`, đường không lọc vẫn chạy như cũ):

| Vai | `/my-work` | thêm `/my-work/da-xong` (Mọi việc) |
|---|---|---|
| TVV | 15 · 396 · 45 · 38 | 26 · 1.183 · 138 · 5 |
| GVCN | 57 · 1.643 · 208 · 22 | 24 · 3.893 · 222 · 8 |
| QL, việc của tôi | 63 · 1.321 · 170 · 2 | 23 · 2.624 · 162 · 9 |
| QL, "Tất cả" người | 76 · 4.473 · 491 · 530 | 26 · 13.991 · 397 · 11 |

**Đổi nhóm rồi quay lại:** không gọi thêm `/my-work/da-xong` ở cả bốn trường hợp.
**Lưu xong một việc:** trên dữ liệu mẫu, lưu một việc ý thức (Chỉ ghi nhận) rồi chờ 16 giây, quá lúc nút Hoàn tác tắt: 0 lần gọi `/my-work/da-xong`. Số đỏ trên menu 20 → 19, tổng đầu trang vẫn 72. Mới thử một loại việc; các loại khác dựa vào phép kiểm kho.

## Phép kiểm
- `prDot16c`: 15 / 15 (Việc 7: 10, Việc 6: 4, Việc 8: 1). Lượt đầu: 12 ca đỏ trước khi sửa, 1 ca vốn xanh (trần 15 dòng, canh giữ). Lượt 24/12: 3 ca đỏ trước khi sửa (1 ca cũ đổi theo quyết định, 2 ca mới).
- Các tệp phép kiểm liên quan, chạy sau khi gộp main có N394: 790 + 215 ca đạt, 0 lỗi (gồm `prGioHan`, `prV34DaXong`, `prN274`, `prHvl`, `prCvM2b`, `prUiCongViec`, `prCongViecMoi`, `prOv14a`, `prDot15`, `prChuongV2`). Kiểm kiểu máy chủ và web: sạch.
- **Đã gộp main** (`a0f666089`, có N394). Hoà tay một chỗ: `server/src/tests/run.ts`, hai bên cùng thêm dòng ở một vị trí, giữ cả hai. Ba tệp git tự gộp, đã đọc lại: `thuNhacViec.ts` (chia nhóm và xếp theo giờ của N394, tên việc của 16c), `HoTroHocVienTab.tsx`, `routes/index.ts`.
- **Chưa chạy:** `npm run check` đầy đủ (PTA xếp lượt).
- `kiem.mjs --tu 1280 --bo 63,19` trên 6 tệp web: 4 "phải sửa", 13 "nên xem", đều có từ trước, không do đợt này: viền focus đặt ở CSS chung (`WelcomePage`, `KhuonViec`), ký tự ⚠ ở `KhuonViec.tsx:143, 275`.
- Trên bản chép: 1.533 dòng thư. Dòng giống hệt nhau (cùng tên, HV, hạn): trước 15, sau 12.

## Câu hỏi logic
| Mã | Trả lời | Phép kiểm |
|---|---|---|
| Việc chưa xong có bị đổi thứ tự? | Không, từng dòng như Chưa hoàn thành | D16c-7 thứ tự |
| Số ở chuông, Nhắc việc có đổi? | Không, đợt này không sửa `chuong.ts`, `worklist/` | `prChuongV2`, `prBadgeCuaToi` |
| Lưu một việc làm việc khác xong theo? | Tải lại phần đã xong | D16c-7 việc rời danh sách |
| Hoàn tác, sửa việc đã xong, đổi tài khoản? | Tải lại, không giữ bản cũ | D16c-7 kho |
| Hết phiên khi đang gõ? | Hộp hiện, đăng nhập lại, chữ còn nguyên | `prOv14a`; ảnh 4, 5 |

## Chủ SP đã quyết (24/12, trả lời ngay trong phiên này)
Ở Tất cả, khi lọc theo hạn hoặc mở từ link một loại việc: **hiện cả việc đã xong**. Chưa ghi vào `plan.md` (PTA ghi).

- Việc đã xong đi theo đúng bộ lọc đang bật: loại việc, khung lớp, lớp, chữ tìm, hạn. Máy chủ lọc nên số và "Xem thêm" đúng.
- Cách hiểu của phiên này, chủ SP chưa nói tới: **Quá hạn** = việc xong trễ hạn; **Hôm nay, Tuần này** = theo hạn của việc; **Khẩn cấp** = việc từng bật Khẩn cấp và chưa tắt.
- Số trên cột vẫn chưa áp lọc hạn, như trước nay. Riêng số đỏ ở Khẩn cấp chỉ đếm việc chưa xong; đầu trang đếm cả hai.
- Hệ quả: số ở chuông, Tổng quan, hồ sơ lớp chỉ đếm việc chưa xong, nên nhỏ hơn tổng trên trang mở ra. Số "quá hạn" ở đầu trang vẫn chỉ đếm việc chưa xong.

## Sửa thêm ở 16b (N403, chủ SP 24/12)
Thay phần Quá hạn và Khẩn cấp ở mục trên: ở Tất cả, hai bộ lọc này chỉ hiện việc chưa xong và không gọi `/my-work/da-xong`. Lọc Quá hạn: số đầu trang và số trên cột chỉ đếm việc quá hạn, bằng số ở đầu mục. Tự chọn Đã hoàn thành thì giữ như trên.

## Để bấm thử cuối
- GVCN, TVV, QL: mở Công việc, lưu một việc, việc đó xuống phần Đã hoàn thành, tổng đầu trang không tụt; Hoàn tác thì trở lại.
- QL "Tất cả" người: đổi vài nhóm rồi quay lại, danh sách không nhảy.
- Người chưa có phạm vi; nhóm chỉ còn việc đã xong rồi F5.
- Bấm từ chuông vào một loại việc: số việc chưa xong khớp chuông, việc đã xong cùng loại nằm dưới.
- Lọc Quá hạn, Khẩn cấp ở Tất cả: chỉ việc chưa xong (N403); lưu một việc đang lọc thì hiện "✓ Đã lưu · Hoàn tác" rồi việc đó rời danh sách. Lọc Tuần này: vẫn có việc đã xong ở dưới.
- Hết phiên khi đang gõ ở panel PA và ở khung bình luận.
- Thư nhắc: bấm xem thử, so tên với trang Công việc (không gửi thật).

## Thấy ngoài phạm vi (chưa sửa)
- Khung bình luận khi hết phiên ghi "Bạn cần đăng nhập lại để lưu Chữ còn nguyên.", thiếu dấu chấm giữa hai câu (`BinhLuanViec.tsx:274`). Lỗi có từ trước.
- Cột Lớp rộng thêm khoảng 9 px khi việc đã xong tải về, vì cột tự giãn theo tên lớp dài nhất.

## Ảnh (1440, nền tối, dữ liệu mẫu)
Thư mục `C:\Users\Admin\AppData\Local\Temp\claude\s\286214530983\scratchpad\anh\`: `1-tat-ca-dau.png`, `1b-tat-ca-toan-trang.png`, `2-chua.png`, `3-dang-tai.png`, `4-hop-dang-nhap-lai.png`, `5-con-chu.png`; lọc: `loc-qua-han.png`, `loc-khan.png`, `loc-tuan-nay.png`, `loc-loai.png`, `loc-khan-da.png`.
