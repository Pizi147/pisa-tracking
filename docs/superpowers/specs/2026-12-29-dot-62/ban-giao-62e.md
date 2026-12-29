# Bàn giao 62e · Tin báo, hộp, Phân tích (N539 ⑫ ⑬ ⑲ ㉑ ㉒ ㉕ ㉖)

Nhánh `claude/dot-62e-tin-hop`, cắt từ `claude/dot-62` (`1ea024916`). Chưa mở PR, chưa chạy `npm run check` đầy đủ. Không migrate, không thêm quyền.

## Bảy ý
| Ý | Gốc | Sửa ở | Phép kiểm |
|---|---|---|---|
| ⑫ | Xem trước chỉ kể MT xếp tay, bỏ qua MT đã có điểm, đã qua | `classes/schedule.ts` (`giuTay` khi chỉ xem), `HopDoiMt.tsx` một dòng "MT1 giữ nguyên"; `MoLaiLopPanel` một dòng "HV không tự học lại" | 62e-12, 12b, Dot10b, SL |
| ⑬ | Nút chỉ hiện khi lần chọn có đổi lớp | `hoSo/KhungThiThat.tsx`: thêm `hoanTacDuoc` với Học tiếp, Lộ trình mới | 62e-13, D36b |
| ⑲ | `baoHopBo` thôi báo khi họp chưa xếp lịch | `giaoViec.ts` `baoHopBo(…, chuaXep)`, chỉ `system_thu_hoi` truyền; đã có kết quả họp thì vẫn thôi | 62e-19, N298 |
| ㉑ | Tin gửi theo cả danh sách theo dõi máy thêm (CX, GĐCN, GV lớp khác) | `TinTheoDoi.chi`, `nguoiChuyenLop`; `ghiKetQuaBaoPh`, `ghiTienDo`; `dongBoNhanTinDoi` đọc ai từng có tin về lần đổi | 62e-21a, 21b, LPB, PCGV, D32d |
| ㉒ | "Bỏ theo dõi" ghi ở `tuyen_bo_theo_doi`, chỗ gửi tin không đọc | `sosCha.ts` `nguoiBoTinSos`; lọc ở `baoTheoDoiLo`, việc chính xong / sửa, "GV đã chọn xong PA", báo quá hạn | 62e-22 (hai cách bỏ), 22b |
| ㉕ | Tab Thi thật dùng mặc định 2 tuần | `PhanTich.tsx`: cùng kỳ với Chi nhánh | 62e-25, OV-15e |
| ㉖ | `dongBoNguonBaoPh` không phân biệt chương trình | `phoiHop.ts` không sinh; `LOP_TU_DAT_SQL` ẩn việc cũ ở Công việc, việc giao, số việc; dòng cũ giữ | 62e-26, 50b, D61e |

㉑ và ㉒ chung một chỗ lọc (`baoTheoDoiLo`) nên đi chung một commit.

## Ai nhận tin
| Sự kiện | Trước | Sau |
|---|---|---|
| ⑲ Thu hồi lần xử lý, họp chưa xếp lịch | TVV | TVV + BPXL giữ Xếp lịch + người giữ Kết quả họp, mỗi người một tin; Hoàn tác thì gỡ |
| ㉑ TVV ghi xong một HV chuyển lớp | mọi người theo dõi (CX, GĐCN, Head, GV cả hai lớp…) | người ra quyết định, GVCN + GV lớp mới, GVCN lớp cũ, người giữ việc, người được thêm tay |
| ㉑ Việc chính Chuyển lớp tự xong | như trên | như trên, gộp các lớp mới của cả lần chuyển |
| ㉑ Huỷ lịch đổi GV ("Dừng hẳn") | mọi người theo dõi việc chính | người từng có tin về đúng lần đổi đó, đã đọc hay chưa |
| ㉒ Mọi tin của tuyến SOS (báo PH, họp, bước GVCN, xong, quá hạn, chọn xong PA) | cả người đã bỏ theo dõi | trừ người đã bỏ; còn giữ việc con, việc chính hoặc được thêm tay lại vào việc con thì vẫn nhận |
| Người theo dõi không bỏ (N538) | nhận "Có kết quả" | như cũ |

## Tốc độ + compute
Đếm từ mã; bộ đo tốc độ đạt 99 / 99, không nâng trần nào.

| Đường | Câu SQL thêm |
|---|---|
| `/my-work`, Công việc, chuông, Tổng quan | 0 (㉖ ghép vào câu sẵn có) |
| Gửi tin việc con | 0; tuyến SOS có người từng bỏ: thêm vài câu mỗi việc |
| TVV ghi báo PH chuyển lớp | +1 cả lần ghi; +1 nếu việc chính tự xong |
| Huỷ lịch đổi GV | +1, đọc theo khoảng khoá có chỉ mục |
| Việc chính SOS xong, sửa; GV chọn xong PA | khoảng +3 |
| Hàm đêm báo quá hạn | tối đa +3 mỗi chi nhánh |
| Thu hồi xử lý, lưu điểm | 0 |

## Câu hỏi logic (K19)
| Mã | Trả lời | Phép kiểm |
|---|---|---|
| A4 | Thu hồi, Hoàn tác, thu hồi lại: mỗi người vẫn một tin | 62e-19 |
| C3 | Việc Báo PH cũ của chương trình tự đặt ẩn ở danh sách và ở số việc | 62e-26 |
| E5, G3 | Hoàn tác thu hồi gỡ tin; Hoàn tác huỷ lịch đổi GV như cũ | 62e-19, LPB, D32d |
| F3 | Không đổi ai được xem, sửa gì. Người ngoài tuyến nhận tin huỷ đổi GV thì tin mở Công việc | 62e-21b |
| H1 | Bỏ theo dõi thì hết tin; theo dõi lại thì có | 62e-22, 22b |
| I1 | Không migrate, dòng cũ không bị sửa | 62e-26 |

## Đã chạy
`tsc` máy chủ, web sạch. Xanh: 62e, Dot10b, SL, D36b, N282, N298, D23a, SOS-YT, LPB, PCGV, bàn giao GV, DonB, S3, D13, D24a, D25b, D25c, D32c, D32d, D52, Tuyen0, D33c, D42a2, D60a, N170, GV-1, OV-15e, 50b, D61e, 62a, 62c, 62f, 62g, BAOPH-0, EN, chuông, quá hạn, D28b1, D28b2, bộ đo tốc độ. Chạy theo nhóm, chưa chạy cả bộ một lượt.
Đổi phép kiểm cũ theo luật mới: N298 (⑲), D36b (⑬), 50b (㉖).
Máy kiểm giao diện: 3 "phải sửa" đều là thiếu `:focus-visible` trong tệp, báo nhầm vì viền focus đặt chung ở CSS toàn app.

## PTA cần biết
1. ㉑ Người được thêm tay vẫn nhận, gồm cả người máy tự thêm khi được giao việc con.
2. ⑫ HV không có MT nào dời thì không hỏi, câu "Đã lưu" như cũ.
3. ⑬ Nút Hoàn tác không giới hạn 15 phút, như ở panel Bước tiếp.
4. ㉒ Chỉ tuyến SOS. Nhắc tên và trả lời bình luận vẫn tới người đã bỏ. Tuyến khác giữ như cũ.
5. ㉖ KET, PET coi là có sẵn. Trên bản chép 25/12 chưa có chương trình tự đặt nào, không việc nào bị ẩn. Tin cũ chưa đọc và Báo cáo PH bật riêng không đụng.
6. ㉒ sửa một dòng ở `cases/chonKyNang.ts` (vùng 62b): thêm điều kiện `nguoiBoTinSos` và một dòng import. Gộp mà đụng thì giữ cả hai bên.
7. `/tmp` dùng chung giữa các phiên: tệp công cụ của tôi bị phiên khác ghi đè một lần, làm mục "62h" bị chèn vào `ke-hoach.md` ở worktree này. Đã trả lại trước khi commit. Nên để công cụ ở scratchpad riêng.

## Để bấm thử cuối
- GVCN thu hồi lần xử lý có họp chưa xếp: BPXL và người giữ Kết quả họp thấy một tin.
- GĐCN bỏ theo dõi một tuyến SOS, TVV ghi báo PH: chuông GĐCN không thêm.
- Head hẹn đổi GV rồi huỷ: GV cũ, GV mới có tin; GV khác của lớp không.
- Khung Thi thật ở hồ sơ HV: chọn Học tiếp giữ lớp, tải lại trang, bấm Hoàn tác.

Không có chú thích `ponytail:` mới. Ảnh tối 1440 (dữ liệu mẫu, không commit) ở scratchpad của phiên: `62e-doi-mt.png`, `62e-mo-lai-lop.png`.

## N551: dòng Theo dõi Báo cáo PH (commit 6590767fa)
"Thiếu 8 / 12 lớp | Báo cáo tháng 12", chiếm ô Lớp và ô HV, mã lớp thiếu ở title. Một lớp: mã lớp + "Thiếu báo cáo". Đủ: "Đủ 12 / 12 lớp". Tên gọn từ một hàm `tenDotBcPh` (`shared/domain/baoCaoPh.ts`); khoá dòng vẫn dùng `tenBaoCaoPh`, tên và tin đã lưu từ trước đọc ra cũng gọn.
Phép kiểm cũ đổi theo N551: PR85-②, N234, N298Han, 39a3; thêm ca ở 23b. `tsc` sạch, 687 phép kiểm liên quan đạt, chưa chạy check đầy đủ. Đã mở xem bằng Admin và GV: danh sách, panel, Đã xong, Đang theo dõi (cả tên cũ), chuông.

### Rà ô bị cụt, chín vai, 1280 · 1440 · 1787, dữ liệu mẫu 14/09
GV, GVCN, Head, GĐCN, Admin, TVV, Lead TVV, BPXL, CX × Chưa xong, Tất cả, Đã xong, Đang theo dõi, và lúc mở panel. Đo chữ tràn bằng máy, chỉ xem tận mắt vài ảnh. Ô Lớp không cụt ở đâu. Không có chữ thừa để bớt, nên không sửa gì thêm. Còn lại, đều phải đổi bề rộng cột hoặc bố cục:
1. GV, 1280, Đã xong và Tất cả: tên dài "Nguyễn Phương Thảo CT" cụt 11 px, vì cột Lớp của tôi chiếm bên phải. Rê chuột thấy đủ.
2. GV, 1280 và 1440: ô Việc cụt câu ghi vi phạm GV tự gõ ("Nói lời thiếu tôn trọng…"). 1787 đủ.
3. 1787, đang mở panel: ô Việc hụt 2–22 px ở "Meeting CX/GĐCN", "Không nâng bậc VP", "từ MB FOU 25", "W2 SEP". 1280 và 1440 không bị.
4. (Đã làm, PTA quyết) Tab Đang theo dõi: dòng Báo cáo PH ghi "Thiếu 8 / 12 lớp | Báo cáo tháng 12" như Công việc, đợt đủ thì "Đủ 12 / 12 lớp" ở Vừa xong. Người theo dõi không mở được panel đợt (GV) thì title không liệt kê mã lớp thiếu.
5. Panel mở từ Đang theo dõi ghi "Phụ trách: Chưa có người", mở từ Công việc của Admin thì ghi tên Admin (có từ trước, chưa sửa).

TD4-a: chụp lại 4 băm (ADMIN toi, QL / QT tat-ca, QT tat-ca cn), lệch chỉ do N551; bộ đo 99/99.

## N552: đổi kỹ năng trong khung Case, ✓ đúng dòng
Nguyên nhân (dựng lại trên dữ liệu mẫu, đúng như PTA đọc): chip kỹ năng chỉ thay Case trong khung, mọi lời báo (đã lưu, Hoàn tác) vẫn về việc gốc. Xong W2 thì dòng W2 đứng nguyên; Hoàn tác W2 lại gỡ ✓ của R.

Sửa: trang Công việc cấp `CaseKhacViec` (`congViec/CaseKhacViec.tsx`). Nơi không cấp (Hồ sơ HV, lớp, chuông, Đang theo dõi) giữ như cũ.
1. Bấm chip có dòng: mở đúng dòng đó (dòng sáng, form mở sẵn, hạn, "Việc tiếp" theo nó). Dòng vừa ✓ cũng mở lại được. Chữ dở nằm trong nháp của việc cũ, quay lại còn nguyên, không hỏi.
2. Không có dòng, Case mở từ Tuyến, từ việc chính SOS, hoặc việc chính SOS mở từ Case: làm tại chỗ, lưu xong tải lại một lần. Máy chủ không còn trả dòng nào thì dòng đó ✓, ở lại cuối mục; việc gốc không bị ghi ✓ và không mất ✓. Hoàn tác đi cùng đường.
3. Khung nhiều HV: bấm Case trong Tuyến mà Case thuộc nhóm thì sang đúng HV đó. Case nằm trong dòng "n HV" không xổ thì dòng nhóm sáng.

Số lượt gọi `/my-work` (tính cả lượt mở trang), hai kỹ năng làm liền rồi đóng khung: trước 2, sau 2. Làm qua chip: thêm 0 lượt. Làm tại chỗ từ Tuyến / SOS: 1 lượt mỗi lần lưu hoặc Hoàn tác, như trước.

| Ca | Kết quả bấm thử (Chrome, 1440, GVCN mẫu, Listening / Reading) |
|---|---|
| Xong R, bấm L, xong L | cả hai ✓ |
| Mở R, bấm L, chỉ xong L | R còn, L ✓ |
| Hoàn tác L (trong khung, ở băng của việc kế) | L về chưa xong, R giữ ✓ |
| Gõ dở R, bấm L, quay lại | chữ còn |
| Từ Tuyến; từ việc chính SOS; R › SOS › L | L ✓, dòng gốc không đổi |
| Khung 2 HV, Tuyến › R, lưu mô tả | dòng R của HV đó ✓, nhóm đang mở không đổi |
| Head xem "Tất cả": xong R, bấm L, xong L, Hoàn tác L, bấm S của GV khác | như GV; dòng nhóm của GV đó sáng |
| "Việc tiếp" sau khi xong cả hai | sang HV kế, bỏ qua dòng ✓ |

Chưa bấm: lưu ở kỹ năng không có dòng (chỉ thử mở; cùng đường với ca Tuyến).

Kiểm: `tsc` web sạch; các tệp kiểm đọc những màn vừa sửa đều đạt; chưa chạy check đầy đủ. `scripts/man-gv.json` thêm một dòng vì có tệp mới.
Hai lượt `run.js` cùng worktree dùng chung `dist-server/data/test.sqlite`, chạy song song thì sập "database is locked": chạy lần lượt.
