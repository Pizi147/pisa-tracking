# Bàn giao 77c · Phiếu Bàn giao (mục 22 · N585 ý 8 · N577)

Nhánh `claude/dot-77c-ban-giao`, nền `claude/dot-76-gop` (`063f80394`). Chưa push, chưa PR, chưa chạy `npm run check` đầy đủ. Không migrate. Mẫu: `thiet-ke/v80/ban-giao.html`.

## Đã làm
1. **Ba nhóm HV** ở cả phiếu Chuyển lớp và Đổi GV: Thiếu nhận xét · Chờ bạn xác nhận · Đã xác nhận. Đủ có ✓ xanh. Môn của GV khác còn thiếu ghi "chờ L, S", HV vẫn ở nhóm giữa; môn của chính người đang xem ghi "W1, W2 chưa viết".
2. **Ngày sinh HV** cạnh tên; người và ngày xác nhận ở hàng HV.
3. **Tab** ở ô nhận xét sang HV thiếu kế tiếp; hết HV thiếu thì tới nút chính.
4. **"✓ Đã lưu · Hoàn tác"** ngay tại ô, hoặc ở hàng HV vừa ghi khi đã sang HV khác.
5. **Dải ở Hồ sơ lớp cho GV mới** khi phiếu còn dở: "2/7 HV đã xác nhận" + Đọc bàn giao. Chỉ HV đã xác nhận, theo quyền 76a.

## Sửa sau rà mã (nền: đã ghép `claude/dot-76-gop`, `7339998a9`)
| Lỗi | Sửa | Phép kiểm |
|---|---|---|
| 1 nặng · Hoàn tác đè chữ người khác vừa sửa | Hoàn tác gửi kèm `vuaLuu` (chữ mình vừa lưu); máy chủ thấy khác thì 409, giữ chữ mới, phiếu tải lại. Áp cho góp ý, nhận xét chung cả lớp, câu môn, nhận xét nháp, nhận xét của phiếu đã xác nhận | 77c-10, 11, 12 |
| 1b · phiếu tải lại vẫn hiện chữ cũ của mình | `useDaLuu`: bản tải về có chữ người khác thì thắng; bản tải trước lúc lưu không đè; ô đang gõ dở giữ chữ. Áp cả bảng của GV bộ môn | 77c-11, 12 |
| 1c · rà lần cuối: Head sửa rồi xác nhận lúc phiếu GVCN còn mở, ô vẫn hiện chữ cũ, rời ô là ghi đè | Phiếu tải lại đã xác nhận: chữ trong ô đúng bằng chữ đã lưu xong thì nhường chữ mới; chữ gõ dở giữ. Phiếu Đổi GV không có lỗi này | 77c-19 |
| 2 vừa · Hoàn tác câu đầu gỡ câu của HV đã xác nhận | 409, giữ câu. Câu môn viết SAU khi phiếu đã xác nhận vẫn gỡ được | 77c-13 |
| 3 vừa · xoá trắng ô bắt buộc, HV kẹt ở Thiếu nhận xét | Trả câu đã lưu, ghi "Cần một câu — đã giữ câu đã lưu." như ô môn bên Chuyển lớp; cả khi câu trước còn đang lưu | 77c-14, 18 |
| 4 nhỏ · mất mạng vẫn "Đủ nhận xét", "Đã lưu" | Hàng HV ghi "Chưa lưu được"; mở lại HV còn câu báo | 77c-15 |
| 5 nhỏ · số nhóm lệch nút | Nhóm thứ tư "Chờ {tên} xác nhận" cho HV người xem không xác nhận được và phần của GVCN cũ | 77c-16 |
| 6 nhỏ · đầu nhóm và thân phiếu khác tên | `choTen` theo từng HV, cùng nguồn với việc Bàn giao; bỏ `nguoiXem.gvcnTen` | 77c-17 |

Tự quyết: phần của GVCN cũ vẫn tick được để xác nhận hộ, tick rồi vẫn đứng ở nhóm "Chờ {tên} xác nhận" (không nhảy hàng). Phiếu không tự mở sẵn HV ở nhóm đó.
Giới hạn đã biết (`ponytail:` ở `taoDaLuu`): so theo chữ, nên người khác gõ lại đúng một câu cũ của mình ở ô không có giờ ghi thì phải mở lại phiếu mới thấy.
Tệp đụng thêm: `web/src/lib/luuChac.ts` (thêm `dangGui`, ô đã lưu chỉ dư dấu cách thì nhận chữ mới), `server/src/routes/index.ts`, `shared/i18n/en/dot77c.ts`; 76a-5 đổi cách dựng ca "góp ý đã mất" (xoá thẳng bằng SQL, vì gỡ sau xác nhận nay bị từ chối).

## Khung → thành phần
| Khung mẫu | Thành phần | Ảnh (`docs/anh/77c/`, không commit) |
|---|---|---|
| Ba nhóm, đầu nhóm + số | `useNhomBg`, `DauNhomBg` | `cap-ba`, `cap-head`, `cap-dong` |
| Hàng HV: ô chọn, mũi tên, tên, ngày sinh, trạng thái | `HangHvBanGiao`, `DuBg` | `cap-head` |
| Kết quả khoá · Kỹ năng · Nhận xét | `KhoiBg`, `TruongBg`, `KetQuaBg` | `cap-ba` |
| Đổi GV: Kết quả, Case đang mở, Ý thức, ô môn | `BanGiaoGvPanel` | `cap-gv`, `cap-gvmoi` |
| Xong hết | nhóm Đã xác nhận tự mở | `cap-xong`, `cap-gvxong` |
| Chân: Đóng · Còn n HV thiếu · Xác nhận n HV | `chan-thieu`, `ID_NUT_BG` | mọi ảnh |
| (mẫu không vẽ) dải Hồ sơ lớp | `DaiChuyenLop` | `web-c-dai` |

Mỗi ảnh có bản 1440 và 1280, nền tối. Dữ liệu là bản demo tên giả.

## Thao tác TRƯỚC → SAU
| Trước | Sau |
|---|---|
| Danh sách HV một khối, chữ "Đủ góp ý" | Ba nhóm, "✓ Đủ nhận xét" |
| Xác nhận từng HV / nhiều HV | Một nút "Xác nhận n HV"; "Chỉ xác nhận HV này" GIỮ |
| Không HV nào đủ thì nút mờ | GIỮ, bấm thì tới HV thiếu |
| "Xác nhận · việc tiếp ›" | GIỮ (mẫu không vẽ): hiện khi xác nhận nốt phần cuối và còn việc kế |
| "Mở lại", "Lưu" ở chân (Chuyển lớp) | Chuyển vào trong HV. Đổi GV: Mở lại vẫn ở chân (cả phiếu) |
| Hoàn tác ở thông báo góc màn | Tại ô; Hoàn tác cả lần xác nhận vẫn ở thông báo |
| Tuyến của HV luôn mở | Dòng gập cuối HV, mở mới tải (bớt 1 request mỗi HV) |
| "Cần lưu ý" + "Chi tiết" | Case đang mở từng dòng, kèm người nhận gợi ý |
| ✕ bỏ phiếu một HV, ✕ / Khôi phục môn, hạn từng HV, dòng quá hạn, Giữ và lưu, Writing cũ, dịch, nhiều đợt, nhận xét chung cả lớp, Dùng cho n HV, Tới ô | GIỮ |
| "Tự lưu khi rời ô", "● Đang gõ…", "Chỉ đọc", "Đang sửa · chưa xác nhận", màu đỏ quá hạn ở đầu hàng | BỎ theo mẫu, K6 (hạn vẫn ở khối đầu). Bảng của GV bộ môn chưa đổi, vẫn ghi "Tự lưu khi rời ô" |

## Tự quyết
- Mở phiếu thì mở sẵn HV thiếu đầu tiên; đủ hết hoặc xong hết thì không mở sẵn.
- Con trỏ còn trong ô thì HV chưa nhảy nhóm, rời ô mới nhảy.
- GV lớp mới đọc trước (N532): nhóm giữa ghi "Chờ {tên} xác nhận". GVCN cùng người mà không viết: "✓ Cùng GVCN ở lớp mới".
- GV mới đọc phiếu dở: tiêu đề "từ {GV cũ}"; bỏ khung "Nhận xét chung · chưa viết" vì họ chưa được nhận phần đó. Phiếu 0 HV không ghi "0/0 HV".
- Không làm "Esc rồi Tab" của mẫu: Esc trong app đóng panel.
- Tệp ngoài danh sách, buộc phải đụng: `shared/domain/chuyenLop.ts`, `server/src/classes/daiChuyenLop.ts`, `web/src/index.css` (khối "Đợt 77c"), `shared/i18n/en.ts`.
- Phép kiểm cũ đổi theo mẫu mới: 75b-12, 13, 13b, 14, 24 · RC16 · 71c-19 · prTuyenBam (tiêu đề) · prNenTypoMau (cho cỡ 15 ở lớp `bn-`, `bg-`).

## Kiểm
**Sau khi sửa lỗi rà:** typecheck web, build máy chủ sạch; `kiem-quy-uoc` thoát 0. Chạy lẻ 19 bộ liên quan: 811 đạt, 1 đỏ **của 77d** (`BangDan.tsx:109` chữ 15 px); thêm prDot42d1, 42d2, 71g, prOv14a (cùng dùng `luuChac.ts`): đạt. `tocDo.run`: vẫn đúng 1 đỏ TD4-a, bốn mã băm QL / QT như dưới, có sẵn ở nhánh chung. Mở thật trên bản demo: Head sửa chen rồi GVCN Hoàn tác; mất mạng rồi Tab; xoá trắng ô (cả lúc đang lưu): đúng. Chưa mở thật nhóm "Chờ {tên} xác nhận" (chỉ có phép kiểm).

**Lần một:**
- typecheck web, build máy chủ: sạch.
- Chạy lẻ lần cuối (prDot77c, 75b, 71c, 76a, Ra20b, NenTypoMau, TuyenBam, BanGiaoGv, Dich, En): 571 đạt, 1 đỏ **của 77d**: `prNenTypoMau` K-CHU-1, `web/src/modules/students/BangDan.tsx:101` chữ 15 px. Lượt rộng hơn (thêm Dot43b, S5fA, N252, N251c, GopYBg, PR39, 6cPanelAp, Dot61c, thanhPhanChung, Ct, S4LamThay) đạt trước ba sửa nhỏ cuối, chưa chạy lại.
- `tocDo.run`: 1 đỏ **có sẵn ở nhánh chung**: TD4-a lệch 4 ảnh chụp (QL toi, QL tat-ca, QT tat-ca, QT tat-ca cn). Chạy trên `063f80394` không có 77c ra đúng 4 mã đó. Phiên ghép cần xem đợt nào đổi rồi chụp lại.
- `kiem.mjs --tu 1280 --bo 63,19`: 1 phải sửa, 1 nên xem, đều báo nhầm: viền focus nằm ở `index.css`, máy chỉ đọc tệp tsx.
- Mở thật trên bản demo: gõ rồi Tab, bấm ra ngoài, gõ rồi bấm thẳng nút chính, Còn n HV thiếu, xác nhận, Hoàn tác ô, Hoàn tác cả lần (Head làm thay), hai loại phiếu. Không lỗi console, không phần tử tràn ở 1440 và 1280.

## Tốc độ + compute
Dải Hồ sơ lớp: GV mới 4 câu, GV khác 3 câu, không theo số HV. Phiếu: không thêm câu theo HV; tên người còn nợ dùng lại câu đã có, thêm tối đa 1 câu khi người đó không còn dạy lớp; Tuyến từng HV chỉ tải khi mở.

## K19
| mã | trả lời | phép kiểm |
|---|---|---|
| E1 | Hoàn tác câu viết đầu gỡ hẳn câu, câu sửa về chữ trước | prDot77c |
| F1 | Không thêm điều kiện chặn; GV mới không có bước nhận | prDot75b, prDot77c |
| F3 | GV mới chỉ thấy HV đã xác nhận, ở dải lẫn phiếu; GV khác không thấy dải | prDot77c, prDot76a |

## Để bấm thử cuối
0. Lớp vừa đổi GVCN sau khi ra quyết định chuyển: GVCN mới và GVCN cũ mở phiếu, xem nhóm "Chờ {tên} xác nhận", số ở nút.
1. Mở phiếu từ trang **Công việc**: "Xác nhận · việc tiếp ›", "Việc tiếp ›", "Quay lại việc chính". Ảnh và lượt bấm ở trên đều mở từ Hồ sơ lớp.
2. HV có Final Test, Case đang mở, vi phạm chờ xử lý (dữ liệu demo chưa có).
3. Giao diện tiếng Anh của hai phiếu.
4. Sửa phiếu đã xác nhận: Lưu, Mở lại trong HV.
