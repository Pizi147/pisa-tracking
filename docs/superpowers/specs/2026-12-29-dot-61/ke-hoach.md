# Đợt 61 · Lỗi tìm thấy khi bấm thử theo vai (29/12)

Bấm thử lượt cuối (K13), 12 mảng ở `../2026-12-29-bam-thu-cuoi/danh-sach.md`. Lỗi gom vào MỘT nhánh `claude/dot-61-loi-bam-thu`, một PR, một lượt check. Mỗi mảng bấm xong thì thêm một lô vào đây. Nhánh này gồm cả Đợt 48 lượt 2 (#3680, PTA rà đạt), chung một lượt check. Lô 1 đến 3 ở nhánh `claude/dot-61-loi-bam-thu`; lô 4, 5 ở `dot-61b`; ý 13 đến 29 ở `dot-61c`; lô 6, 7 ở `dot-61d`; lô 8, 9 ở `dot-61e`; lô 10, 11 ở `dot-61f` (đều `claude/…-loi-bam-thu`). Xong hết gộp vào nhánh đầu, một PR #3683.

**Luật chung.** Tái hiện trước, phép kiểm đỏ trước, sửa ở gốc, mỗi ý một commit. Không migrate, không đổi luật, không đổi quyền, không đổi ai nhận tin, không đổi bố cục. Ý nào hoá ra là luật thì dừng, ghi [XM].

## Lô 1 · SOS (mảng 5)
1. **Nặng.** Bỏ bước "Trao đổi với PH" ở Chọn bước SOS, giữ Meeting, Head duyệt bỏ: TVV vẫn có việc "Trao đổi với PH · Kết quả họp". Trái N524 ③ (SOS chỉ có một việc với PH). Bỏ ở "Đổi bước" thì đúng. Gốc: việc sinh theo Meeting chỉ gộp khi bước Trao đổi với PH còn mở (`yThuc/baoPhTvv.ts`, đoạn `gopMeeting`). Hai đường phải ra một kết quả; Head từ chối bỏ thì TVV có đúng một việc. Kiểm cả hai chiều Hoàn tác.
2. Dòng "Máy báo SOS" ở Tuyến đổi thành ngày mở tuyến: phải là ngày SOS chốt (`yThuc/tuyen.ts` bước `len_sos` đọc `cha.sosLuc`). Không đổi `SOS_LUC`, vì hạn việc tính theo nó.
3. "Đã giao n việc" sau Mở tuyến: mọi kỹ năng ghi "Mô tả Case", kể cả kỹ năng đang có PA chạy (không có việc) và kỹ năng thật ra chờ "Xác nhận PA". Số và tên phải khớp việc thật.
4. Hồ sơ HV ghi "PA 5 đang chạy" khi cả năm còn chờ xác nhận. Chỉ đếm PA đang chạy; toàn chờ thì ghi "n chờ xác nhận".
5. "1 chờ xác nhận PA · 2 chờ xác nhận PA" ở việc Trao đổi với PH: gộp thành "3 chờ xác nhận PA".
6. Công việc › Tất cả: số quá hạn đầu trang lệch nhóm Quá hạn (280 và 281; 659 và 663). Tìm gốc, một nguồn đếm.
7. Thẻ kỹ năng ghi "Không có Case" khi Tuyến ghi "Chờ Head duyệt bỏ" · mô tả tuyến còn dòng TVV sau khi bước TVV đã bỏ · bản Anh còn "Tiến bộ", "Vấn đề tồn đọng".

## Lô 1 · Vi phạm (mảng 3)
8. **Nặng.** "Không nâng bậc VP" qua Head: chuông Head, thông báo và chuông GVCN, chuông TVV, thẻ TVV khi việc có nhiều nội dung, câu "Head từ chối …", chip "Dự kiến" ở đầu hồ sơ HV đều ghi tên bậc đang giữ. Phải ghi "Không nâng bậc VP" như thẻ Head (N524). Dùng `tenLanXuLy`, tìm mọi nơi còn gọi thẳng `nhanLoaiXuLy` với một lần xử lý (`duyet/yeuCau.ts`, `yThuc/baoPhTvv.ts`, `XacNhanXuLyPanel.tsx`, `TangViPham.tsx`).
9. GVCN Rút yêu cầu trả lại rồi Hoàn tác: chuông GV còn tin "đã rút yêu cầu", tin trả lại cũ mở ra bản đã rút. Hoàn tác phải gỡ tin rút chưa đọc và để tin cũ mở đúng yêu cầu đang sống.
10. HV chưa có bậc, đang chọn "không nâng" thì vi phạm thứ ba vào: câu báo bảo gửi Head để không nâng nhưng nút đó tắt. Chỉ sửa câu báo cho khớp ("HV chưa có bậc để giữ"), không đổi luật.
11. Tên ở ô Phụ trách của việc Trao đổi với PH nhiều nội dung xuống bốn dòng ở 1440 (K9).
12. Vi phạm đã xoá ở Lịch sử chỉ ghi nhóm: ghi thêm tên vi phạm.

## Lô 2 · Case và PA (mảng 4)
13. Sửa kết quả cuối từ "Tiếp tục theo dõi" sang Chốt Case: nút ghi "Lưu, xin chốt Case" nhưng Case chốt luôn. Chữ nút phải đúng điều sẽ xảy ra. Gốc `shared/domain/paDongBo.ts` (khoảng dòng 442): đếm cả PA mới mà lần lưu này bỏ đi.
14. Xếp bù tuần sau: Tuyến giữ hạn cũ tới khi tải lại trang (`CasePanel.tsx` khoảng 1187); chữ "đến MTn · W…" lệch một tuần so với tuần MT thật.
15. Head từ chối PA thêm: PA ghi "Xong", phải ghi "Bị từ chối" (`CasePanel.tsx` khoảng 1143).
16. Thẻ Đề xuất PA (thêm PA, không đổi) của Head vẽ "PA cũ → PA mới": phải thấy PA cũ vẫn chạy.
17. PA chờ duyệt vẫn đếm "đang chạy"; PA đã được thay vẫn ghi "Đang chạy". Cùng gốc ý 4 thì sửa một chỗ.
18. Panel nhiều HV Xác nhận Case: chữ mẫu đè nhãn ở ô Mô tả ngắn, lộ mã "progress1", tên ở danh sách và panel khác nhau.
19. Ghi kết quả cuối dẫn điểm MT cũ dù kỹ năng đó đã có điểm ở MT mới hơn chưa đủ bốn kỹ năng (`CaseSosControls.tsx` khoảng 104). Tra luật trước: đúng luật thì để.
20. Xoá kết quả của Case đã chốt: nút ghi "Mở lại và lưu", phải là "Mở lại và xoá".
21. Nhật ký Case ghi "Chưa có thay đổi nào" dù vừa đổi · GVCN thấy dải "Chỉ GV, Head… làm được" cạnh nút mình bấm được · "Rút lại" không có Hoàn tác (K5; cần nút mới thì ghi [XM]).

## Lô 3 · Chuyển lớp, đổi GV, bàn giao (mảng 7)
22. **Nặng, làm trước cả lô 2.** GV cũ đã viết góp ý bàn giao, Head đổi GV về rồi đổi lại: phiếu mới trống, "0/n HV đủ góp ý"; chữ cũ còn trong DB nhưng không thấy trên web. Phiếu mới cùng lớp, cùng GV cũ phải mang chữ đã viết sang (K5). Không ghi đè chữ mới hơn; GV khác hoặc lớp khác thì không mang. Nút Hoàn tác đang từ chối và chỉ đúng đường làm mất chữ: xem Hoàn tác từ chối vì sao, chỉ sửa câu báo nếu lý do từ chối là đúng.
23. Đổi người xếp lịch của lớp rồi Hoàn tác: người gán nhầm còn tin "Bạn được gán xếp lịch", người cũ còn tin "người khác đã nhận". Thu tin chưa đọc (`server/src/classes/xepLichLop.ts` khoảng 112). Cùng cách với ý 9.
24. GV cũ gõ góp ý rồi bấm việc khác: hộp "chưa lưu, chữ đang gõ sẽ mất" hiện dù ô đã tự lưu. Đã lưu xong thì không hỏi; đang lưu hoặc lưu lỗi thì vẫn hỏi.
25. Phiếu bàn giao: Case chỉ ghi "Case", có HV ba dòng giống nhau. Ghi thêm kỹ năng (`server/src/classes/banGiao.ts` khoảng 274).
26. "Đổi ngày" chuyển lớp: khung ghi "✓ Đã giao cho bạn", phải báo đã đổi ngày.
27. GV mới tải lại phiếu của quyết định vừa huỷ: "Bạn không có quyền đọc…". Người từng được giao phiếu thì báo "Quyết định đã huỷ"; người ngoài vẫn báo không có quyền, không lộ thêm gì.
28. Hộp Lưu phân công: ô tuần cụt "W1 JAN 20" · trang lớp của GV chỉ xem ở 1440: nút cuối dòng HV bị cắt mép phải (K9).
29. GV cũ dạy hai kỹ năng: mô tả việc bàn giao chỉ ghi một · bản Anh của phiếu còn "4 bài chưa làm".

## Lô 4 · Trạng thái HV, lịch MT, TVV (mảng 8)
30. Đổi TVV rồi Hoàn tác: TVV gán nhầm còn tin "HV mới về bạn", TVV cũ nhận thêm một tin y vậy (`students.ts` khoảng 1315). Cùng cách với ý 9, 23.
31. Quay lại học › Lộ trình mới, giao việc, rồi Hoàn tác: 15 tin nằm lại, hơn mười người chưa nhận "Việc mới" lại nhận "Dừng hẳn · Hoàn tác Học lại" (`tuyenLe.ts` khoảng 242). Phải thu sạch như Hoàn tác Kết thúc học.
32. HV quay lại khi quyết định chuyển lớp đã tới tuần: tin gửi lớp cũ ghi "Quay lại học · {lớp cũ}" dù HV đã vào lớp mới (`trangThaiHv.ts` khoảng 453); hộp Quay lại học chọn "Lớp cũ" mà dòng dưới ghi vào lớp mới. Hộp điền sẵn lớp mới, tin ghi đúng lớp HV vào; người nhận giữ như nay.
33. Trang lớp, liên kết "MT4.1 · 1 HV ›" mở danh sách MT4, không có HV đó, hai ô cùng sáng (`DauTrangLop.tsx` khoảng 352, `BangMockTest.tsx` khoảng 64).
34. Nghỉ từ 2 tuần rồi Học tiếp: dòng "Nghỉ n tuần, xem có cần MT4.1" không hiện. Tra N về MT4.1 và kế hoạch Đợt 44 trước: luật nói hiện ở đâu thì làm đúng đó, luật không nói tới Học tiếp thì ghi [XM].
35. HV đã hẹn ngày quay lại: Hồ sơ HV không ghi hẹn, chỉ Lưu trữ có. Thêm vào dòng trạng thái sẵn có, không thêm khối.
36. BPXL: MT4.1 đã có điểm vẫn hiện nút "Bỏ MT4.1", bấm thì bị từ chối: ẩn nút.
37. Hồ sơ HV Tạm dừng: trạng thái lặp ba chỗ, hai nút Quay lại học; "tuần 5" ở chỗ này, "Tuần học 4" ở chỗ kia cùng ngày. Bỏ chỗ lặp nếu không đổi bố cục, không thì [XM]; số tuần chỉ một nguồn.

## Lô 5 · Đầu ra, Lịch thi, sau thi (mảng 9)
38. **Nặng, làm đầu tiên.** Kết quả đầu ra: Lưu nháp cho HV, chốt "Ngay hôm nay", Hoàn tác thì bị từ chối "HV đã có thay đổi sau thao tác này" dù không ai đổi; HV kẹt ở lớp mới, Case đóng, PA huỷ. Không có nháp thì Hoàn tác đạt. Gốc: `server/src/classes/hoanTacChuyenNgay.ts` khoảng 156 thiếu dòng `lo_trinh_nhap`, `ghiDao.ts` khoảng 271 chặn. Hoàn tác xong nháp phải về như trước lúc chốt. Rà các bảng nháp khác cùng kiểu.
39. Hoàn tác chốt chuyển lớp "từ tuần sau": TVV còn tin "Việc mới · Trao đổi với PH · Chuyển lớp", chốt lại thành hai tin (`hoanTacLenh.ts` không gỡ tin của `viec_bao_ph`). Thu như tin của GVCN, GV, BPXL.
40. GVCN lưu kết quả thi + Kết thúc rồi Hoàn tác: TVV nhận tin "đã bỏ chọn bước tiếp" cho việc chưa từng được giao (`buocTiep.ts` khoảng 1014). Không gửi tin đó khi TVV chưa từng có việc.
41. TVV lưu Không thi + Học tiếp rồi Hoàn tác: GVCN còn tin "HV học tiếp". Thu tin chưa đọc.
42. Bản Anh, bảng Kết quả đầu ra: "Awaiting Final" đè cột bên, "Not confirmed by He…" bị cắt, cả 1440 và 1280.
43. Ô Tuần cụt "W3 JAN 202" (cùng gốc ý 28) · Lịch thi, cột Target cụt "7.5 · KC" (K9).
44. Vào Kết quả đầu ra từ ⋯ › Cuối khoá, sang Tổng hợp thì tab Kết quả đầu ra biến mất · Hồ sơ HV đã Học tiếp, ⋯ › "Bước tiếp…" lại mở "Nhập điểm thi thật".
45. Câu báo sai lý do: gõ ngày hoặc tuần đã qua ở ô Tuần thì báo "Chọn tuần bắt đầu"; Lịch thi gõ 02/2027 thì báo "Ngày không có thật" trong khi ô ở Hồ sơ HV nhận tháng. Dùng chung một cách đọc ô ngày.

## Lô 6 · Điểm, Test, vắng (mảng 2)
46. **Nặng, mất chữ.** Hồ sơ lớp, phiếu MT của HV: gõ điểm dở rồi bấm › hoặc ✕ thì số mất, không hỏi (`web/src/modules/fasttrack/HopNhapDiemHop.tsx` khoảng 646). Hỏi như Lịch Test ("Bỏ điểm…?"); không có số dở thì không hỏi.
47. **Nặng.** Lịch Test, tuần chưa tới, ô đã dời vì vắng lần 1, bấm "Vắng → huỷ bài": báo "✓ Đã ghi vắng" mà không ghi, Hoàn tác thì xoá luôn lần vắng 1 (`server/src/fasttrack/attempts.ts` khoảng 2722). Nút mờ như ở Kế hoạch Test, và máy chủ từ chối rõ ràng khi không ghi gì; Hoàn tác không bao giờ gỡ lần ghi trước.
48. Lịch Test, Quá hạn chấm: đầu mục "1 lớp · còn 1 bài", bảng dưới có 3 lớp hoặc hơn 9 lớp (`KhoiNo.tsx` khoảng 69). Đếm cùng phạm vi với bảng.
49. "Xoá Listening khỏi MT1" báo "Đã huỷ Listening": ghi "Đã xoá" (`HopThaoTacMt.tsx` khoảng 115).
50. Gõ dở, cuộn lên bấm tuần khác: câu hỏi nằm ngoài màn. Cuộn tới hộp hỏi hoặc đặt hộp ngay dưới nút vừa bấm (K4).
51. BPXL "Xếp cả lớp theo đề xuất" ở lớp thiếu ngày khai giảng: bị từ chối, không có lối đi tiếp. Câu báo nói ai nhập ngày khai giảng, ở đâu; không đổi quyền.
52. Tiến độ, phím Tab từ ô nhận xét phải qua ba chỗ mới tới ô kế: Tab đi thẳng tới ô nhận xét kế, các nút khác vẫn dùng được bằng bàn phím (Shift + Tab hoặc phím mũi tên). Không làm gọn được thì [XM].

## Lô 7 · Báo cáo PH (mảng 6)
53. Xuất Excel cả lớp: mỗi phần chỉ ghi một tên GV, HV do GV lớp cũ viết vẫn ghi GV lớp mới; xuất riêng HV thì đúng (`server/src/classes/xuatBaoCaoPh.ts` khoảng 52, lấy tên của HV đầu tiên). Ghi theo từng HV (N529, Đợt 56). Xem luôn bản PDF cả lớp.
54. Head gõ nhận xét rồi bấm ngay tên người viết: hộp đứng mãi ở "Đang tải…" (`web/src/modules/classes/VietBc.tsx` khoảng 77: `quenBanXem` bỏ lời gọi đang bay, không ai gọi lại).
55. GV cũ bấm tin "Việc chuyển sang …": sau khi Head giao cả ba cột thì thấy "Đợt này không có học viên."; Head đổi người thêm lần nữa thì "Không tìm thấy việc." và tin còn ghi tên người trước. Mở đúng HV của mình, chỉ đọc; tin ghi người đang viết. Không mở rộng quyền xem.
56. Xoá hết mức và chữ rồi Lưu: HV trống vẫn ghi "Nháp". Trống thì như chưa viết.
57. HV có vi phạm "Vi phạm T12" ghi 19/10, bấm vào khung Ý thức ghi 09/12/26: hai nơi cùng một ngày cùng nghĩa, ghi rõ ngày nào là ngày vi phạm, ngày nào là ngày xử lý. Không đổi vi phạm nào được hiện.
58. Nút tròn Nhắc việc và khung báo "Đã đặt cả 4 tiêu chí" che nút "Lưu, sang HV kế". Không che nút của chân panel; giữ nguyên vị trí nút tròn ở các màn khác.
59. Có mạng lại sau khi rớt: 9 giây chưa tự lưu, phải bấm Lưu. Tái hiện trước; đúng vậy thì lưu lại khi có sự kiện `online`.

## Lô 8 · Duyệt, chuông, theo dõi, giao việc (mảng 10)
60. Hoàn thành việc giao tay rồi Hoàn tác: 6 người theo dõi vẫn còn tin "đã xong" (`server/src/worklist/mgmttasks.ts` khoảng 1755, điều kiện `laViecChinh`). Thu tin chưa đọc như việc chính.
61. + Task giao GV rồi Hoàn tác ngay: GV nhận tin "đã xoá việc" cho việc chưa đọc (`mgmttasks.ts` khoảng 2281). Tin "Việc mới" chưa đọc thì thu, không gửi thêm; đã đọc thì báo như nay.
62. Bấm tin cũ: Case đã xoá thì trang ghi "Đường dẫn có thể cũ. Tìm trong HV lưu trữ" dù HV đang học; tin "Quá hạn chấm" cũ chỉ ghi "Không tìm thấy việc.". Ghi đúng lý do (Case đã xoá, đã chấm xong) và mở được trang HV hoặc lớp nếu người đó có quyền.
63. Bản Anh, chuông nhận lớp có Case: "Bạn nhận … · 6 Cases · 5 plans". Dịch hết.
64. Tin nhắc bàn giao của lớp đã kết thúc: tiêu đề "0 HV", bên dưới có danh sách HV. Đếm cùng một nguồn.
65. "Đề nghị Head xoá Case" gửi luôn, không báo ở chỗ đang nhìn: hiện "Đã gửi · Rút lại" ngay dưới nút vừa bấm (K4).
66. Chuông: "xin xoá", "đề xuất PA" viết thường đầu câu, "chờ bạn du…" bị cắt. Viết hoa đầu câu, chữ đủ hoặc rút ngắn.
67. Duyệt nhiều thẻ một lần, Trả lời xin ý kiến: thông báo không có Hoàn tác như duyệt một thẻ. Dùng lại Hoàn tác của từng thẻ; máy chủ chưa có đường thì ghi [XM].

## Lô 9 · Lớp, HV, chương trình tự đặt (mảng 11)
68. Đổi cả số lớp và chương trình rồi Hoàn tác: lớp 917 về thành mã mới 117 (`web/src/modules/classes/ThongTinLopPanel.tsx` khoảng 151, gói Hoàn tác thiếu số lớp). Chỉ đổi số lớp thì không có Hoàn tác (khoảng 158). Cả hai phải Hoàn tác được, về đúng mã cũ.
69. Hoàn tác đổi chương trình hỏi lại "vẫn đổi chương trình?", bấm Đóng là không hoàn tác: Hoàn tác chạy thẳng.
70. Lớp chương trình tự đặt, HV trượt bài: việc Trao đổi với PH và chuông ghi "Kết quả Progress", "nếu Final…". Ghi đúng tên bài đã đặt (Unit 1, Cuối kỳ), lấy tên từ một nguồn.
71. Dán Excel HV, Tuần bắt đầu "W1 JAN" bị báo "Gõ dạng dd/mm/yyyy" (`intake.ts` khoảng 269) trong khi gõ tay nhận: dán cũng nhận mã tuần, dùng lại hàm đọc ô tuần.
72. Đổi khai giảng, nút "Dời MT theo (5)": số 5 là giây đếm ngược, đọc như số HV. Ghi "· 5s" (`HopDoiMt.tsx` khoảng 40).
73. Bảng lớp môn tự đặt ở 1440: điểm cột L đè vạch, tên môn dài bị cắt (K9).
74. Hoàn tác thêm HV để lại 4 tin cũ, gửi thêm 9 tin "Dừng hẳn": cùng cách với ý 31.
75. Bản Anh, nút lớp kế ở Hồ sơ Lớp có nhãn đọc màn hình "Sau": dịch.

## Lô 10 · Công việc hằng ngày (mảng 1) và máy chạy thử
76. **Làm trước.** GVCN lưu Kết quả PA rồi bấm "Việc tiếp ›": nhảy sang việc của Tuần này, bỏ qua các việc Hôm nay phía dưới. Dòng vừa xong xuống cuối mục là đúng luật (N150), nhưng "việc tiếp" phải tính từ chỗ cũ của dòng (`web/src/modules/congViec/HoTroHocVienTab.tsx` khoảng 653, 719).
77. Dòng chấm của lớp có nhiều MT: dòng và đầu panel ghi "MT5", bên trong có bài MT1; nhập xong một HV thì dòng đổi thành "MT1"; dòng gộp hai kỹ năng ghi "MT" không số. Ghi như tin gửi GV: "MT1, MT4, MT5, MT6", cùng một hàm.
78. Head đổi người chấm trong panel: dòng bên trái vẫn tên người cũ tới khi đóng panel. Đổi ngay, như khi đổi trên dòng.
79. Head gộp hai kỹ năng của một HV: dòng ghi "1 HV", mất tên. Một HV thì ghi tên. "Đã xong" của GV: hai dòng "Xác nhận PA" cùng HV không ghi kỹ năng thì ghi thêm.
80. Admin rời Công việc rồi quay lại thì mất người đang chọn (tải lại thì giữ): giữ (K4, Quay lại về đúng nguồn).
81. Đổi TVV của HV: TVV cũ có khi vẫn còn dòng ở Đang theo dõi, có khi mất ngay. Tìm gốc: người đó tự theo dõi thì giữ là đúng; do luật tự thêm mà còn thì gỡ.
82. Hồ sơ HV ghi "Kết quả PA MT1 S", panel cùng việc ghi "Case Speaking · MT2": một việc một mã MT.
83. Máy chạy thử (không đổi web thật): `vite.config.ts` thêm `optimizeDeps.entries: ['index.html']` và bỏ theo dõi `.claude/worktrees`, `thiet-ke`, `docs`. Nay lúc khởi động vite dò mọi tệp HTML trong kho, kể cả worktree khác, nên treo hoặc trang trắng.

## Lô 11 · Hồ sơ, Danh sách, Phân tích, tiếng Anh (mảng 12)
84. **Nặng nhất cả đợt, mất dữ liệu.** Hai người cùng mở Sửa thông tin một HV, người sau chỉ đổi email: tên, ngày sinh người trước vừa sửa về cũ, không báo (`web/src/modules/students/StudentManagePanel.tsx` khoảng 351). Chỉ gửi ô đã đổi; ô mà người khác vừa đổi khác giá trị lúc mở thì báo, không đè, chữ còn. Rà mọi form sửa nhiều ô khác cùng kiểu (lớp, hồ sơ cá nhân, Target, Ghi chú của TVV).
85. TVV bấm "+ Ghi chú" (và "Báo tình hình") rồi gõ ngay: con trỏ ở nút Đóng, chữ không vào ô, dấu cách đóng hộp. Mở hộp thì con trỏ vào ô chữ. Tìm khung hộp chung để sửa một chỗ.
86. Sửa điểm cho một kỹ năng đạt: đầu hồ sơ SOS 2, mốc Hành trình và đầu panel SOS vẫn SOS 3 (`server/src/yThuc/sosCha.ts` khoảng 84). Tra luật trước: mức SOS lúc chốt hay hiện tại; luật nói giữ mức lúc chốt thì để và ghi [XM], không thì một nguồn.
87. Danh sách, số SOS của Admin thiếu 13 HV lớp thường so với Head, CX cùng chi nhánh (`StudentsPage.tsx`, `oSos`). Cùng cách đếm.
88. Đang SOS ghi "Chưa mở Case, Chưa có PA" cho HV có Case, PA mở từ MT trước (`hocVienSos.ts` khoảng 240). Đếm mọi Case còn mở của kỹ năng đang SOS.
89. SOS tạm ở Danh sách và Đang SOS vẽ như đã chốt: ghi "tạm", viền đứt như Hồ sơ Lớp, Lịch thi.
90. Hành trình ghi "Vi phạm · RP 1.2" cho lần "Không nâng bậc VP" (`suKien.ts` khoảng 71): dùng cách của ý 8; ý 8 đã sửa ở `suKien.ts`, kiểm lại trên nhánh trước.
91. Lịch thi bản Anh: cột "KQ" chưa dịch, "Test centr" cụt, tab "Test schedule" trùng tên Lịch Test (dùng "Exam schedule") · lẫn "Violations / Incident", "PA / Plan": một khái niệm một tên.
92. Chữ cụt (K9): tên GVCN ở Danh sách dù còn chỗ, "Thi xong, chờ …"; Phân công GV cụt tên, thừa một cột trống ở 1280; ô "W1 JUL 202" ở Đang SOS (họ ý 28, 43) · Phân tích SOS 1280 chữ chạm vạch cột · Hành trình "W3 FEB 2027" dính chấm tròn.
93. Phân tích › Thi thật mở ra trống trong khi tab Chi nhánh ghi 14 HV thi: khoảng thời gian mặc định của hai tab như nhau, hoặc ghi rõ khoảng đang xem.
94. "tuần 10" ở Hồ sơ HV, "tuần 9" ở Hồ sơ Lớp cùng ngày: tra luật D17 trước; đúng luật (tuần của HV khác tuần của lớp) thì để.

## Chờ chủ SP: ĐÃ TRẢ LỜI HẾT 29/12 (N539), làm ở Đợt 62
- HV Tạm dừng rồi Quay lại: bước SOS của TVV, GVCN đóng luôn. Khuyên mở lại đúng bước đã đóng.
- Thẻ "Bỏ n phần" chỉ duyệt cả gói. Khuyên cho duyệt từng phần.
- Head thu hồi lần xử lý đã giao việc họp: BPXL, CX không có tin huỷ (TVV có). Khuyên báo cả hai.
- Case mở mà hết PA (Head duyệt kết thúc PA, Case chốt rồi mở lại) không ai được nhắc: bản chép có 71 Case như vậy (PTA đếm: HV đang học, bỏ Case tạm và Case đã có hướng xử lý, từng có PA; agent đếm rộng hơn ra 195). Khuyên sinh việc Thêm PA cho GV.
- Head xoá PA: việc Thêm PA quá hạn ngay (hạn tính từ lúc mở Case). Khuyên tính từ ngày xoá.
- HV vắng MT: form Kết quả cuối chọn sẵn "Chốt Case" dù điểm dưới kỳ vọng. Khuyên không chọn sẵn.
- GV tự xoá kết quả, quá 10 giây: không có chỗ khôi phục (Head có ở Quản trị › Đã xoá). Khuyên cho GV khôi phục ngay ở Case.
- TVV ghi xong một HV chuyển lớp thì 11 người nhận tin, có GV của lớp HV đó không vào. Khuyên chỉ báo người ra quyết định, GVCN và GV lớp mới.
- Đổi GV rồi đổi về trong ngày: hạn Kết quả PA lùi hơn ba tuần. Khuyên đổi về thì trả hạn cũ.
- Lệnh chuyển lớp "tuần sau" chạy rồi thì hết nút Hoàn tác; tải lại trang thì ô phân công mất nút Hoàn tác. Khuyên giữ nguyên: đã có đường sửa lại bằng tay và lịch sử.
- TVV không có tin khi HV Tạm dừng, Quay lại; việc gọi PH đang mở của TVV biến mất. Khuyên báo TVV một tin.
- HV vừa quay lại thì việc Bàn giao đã quá hạn. Khuyên tính lại hạn từ ngày quay lại.
- Ô "Chọn TVV" trong dòng chỉ mở khi Head giữ việc; bốn chi nhánh đều có Lead TVV nên không ai thấy. Khuyên mở cho Lead TVV.
- Đổi Tuần bắt đầu, hộp "Dời MT theo?" không kể MT đứng yên. Khuyên ghi thêm một dòng "MT1 giữ nguyên".
- Lưu kết quả thi + Lộ trình mới, hoặc Học tiếp giữ lớp, đóng panel là hết nút Hoàn tác (Học tiếp kèm đổi lớp thì còn). Khuyên cho Hoàn tác ở cả hai.
- Mở lại lớp: các HV đã Kết thúc học vẫn kết thúc, hộp không nói. Khuyên hộp ghi rõ "HV không tự học lại".
- Lưu điểm MT ở Lịch Test và ở phiếu HV không có Hoàn tác (lớp thường, chấm bù thì có). Gõ nhầm một điểm đã sinh hai Case, đổi PA; sửa lại điểm thì một Case vẫn mở. Khuyên cho Hoàn tác, trả cả Case và PA.
- Head đổi tay người viết báo cáo: bản xuất vẫn in tên GV dạy lớp (cố ý từ Đợt 32b). Khuyên giữ.
- Vi phạm tháng 10 hiện ở "Vi phạm T12" vì xử lý trong tháng 12. Khuyên vẫn hiện, ghi rõ ngày xử lý (ý 57).
- Dữ liệu: lớp 99 có hai hồ sơ trùng tên, trùng ngày sinh (HV 386 và 952), có thể nhập trùng. Chủ SP xem trên web.
- Đã bỏ theo dõi cả tuyến SOS mà vẫn nhận tin "Phối hợp SOS đã xong". Khuyên đã bỏ thì thôi nhận.
- Ý 34: nghỉ từ 2 tuần rồi Học tiếp thì không ai thấy dòng "xem có cần MT thêm". Khuyên đưa vào hộp Quay lại học.
- HV vào lớp từ tuần sau vẫn bị xếp bài thi của tuần này (web so với hôm nay, không so với tuần HV bắt đầu). Khuyên bỏ bài thi trước tuần HV vào.
- Huỷ lịch đổi GV: 9 người nhận "Dừng hẳn", 7 người chưa từng nhận tin về lần đổi. Khuyên chỉ báo người đã nhận tin.
- Chương trình tự đặt: bài đầu trượt thì TVV có việc báo PH, bài giữa thì không (50b-1). Khuyên làm như nhau.
- Admin bấm "Đã xong" ở Công việc luôn thấy 0 việc, kể cả bài vừa nhập hộ. Khuyên cho Admin xem như Head (N274 nói lọc trạng thái có ở mọi cách xem); là mở thêm quyền xem nên phải hỏi.
- Cột Đầu vào: Hồ sơ Lớp lấy MT0, Danh sách và Hồ sơ HV lấy số nhập tay, khác nhau ở 7/11 HV của một lớp. Khuyên mọi nơi lấy MT0, chưa có MT0 thì lấy số nhập tay (N264).
- MT thiếu một kỹ năng: Hồ sơ HV ghi Overall 3.0, phiếu MT và Lớp đã học ghi "—". Khuyên mọi nơi ghi "3.0 · 3/4 kỹ năng".
- Ý 93: Phân tích › Thi thật mở theo hai tuần (lời chủ SP 06/11) nên thường trống, trong khi tab Chi nhánh mở theo tháng. Khuyên mở theo tháng như Chi nhánh.
- Ý 87: BPXL vẫn đếm thiếu 13 HV lớp thường đang SOS ở Danh sách (129). Sửa là đổi điều BPXL xem được. Khuyên cho đếm đủ, chỉ hiện mức SOS như Admin.
- Ý 67: Head trả lời xin ý kiến chưa Hoàn tác được, chỉ có Sửa trả lời. Khuyên cho Hoàn tác khi GV chưa đọc.
- Ý 19: dòng Case có hiện thêm điểm tạm của MT mới không. Khuyên không: dễ đọc nhầm là điểm đã chốt.

## PTA đã quyết khi làm (đổi được)
- Ý 6: hai số Quá hạn khác nhau, giữ (chủ SP 24/12 "Giữ hai số như vậy"). Ý 48: giữ cách đếm, thêm chữ "Bạn".
- Ý 28: Lưu phân công GV thêm một câu đọc (trần 76 lên 77) để giữ góp ý bàn giao.
- Ý 58: khung báo ở form Báo cáo PH sang góc trái dưới, không che nút Lưu.
- Ý 88: Đang SOS kể cả Case còn mở từ MT trước của kỹ năng đang SOS; Case tạm không đếm.
- Ý 93: trả về như cũ. Ý 19, 81, 94: đúng luật, giữ.

## Việc để sau
- Ý 86: 24 trong 317 lượt trên bản chép có mức SOS ở Hành trình khác đầu hồ sơ, có từ trước; muốn sửa phải sinh lại tín hiệu.
- Ý 21: Đề xuất PA, thẻ xin không theo dõi: rút xong chưa có Hoàn tác.
- Ý 62: tin Báo cáo PH của đợt đã bỏ vẫn ghi "Không tìm thấy việc.".
- Ý 68: đổi chương trình bỏ môn rồi Hoàn tác, phân công GV môn đó có về không: chưa kiểm.
- Ý 70: câu "Có nguy cơ, nếu …" chưa có bản Anh. Ý 29: Tuyến bản Anh "GVBM bàn giao môn R" chưa dịch hết.
- Ý 72: nút Hoàn tác đếm giây trong ngoặc ở mọi thông báo, chưa đổi.
- Ý 73: lớp vừa đổi sang FOU còn môn cũ, ở 1440 khi mở cột Công việc phải cuộn ngang mới thấy ⋯.
- Ý 32: tin "Quay lại học" vẫn mở lớp cũ, vì người nhận là người của lớp cũ.
- Hoàn tác Quay lại học đưa Case về Thùng rác thì người phụ trách Case nhận lại tin "Case … vào Thùng rác".

## Bấm bù
Các chỗ mới sửa: mục "Để bấm thử cuối" của `ban-giao-61.md`, `-61b` đến `-61f`. Các chỗ đêm 29/12 chưa bấm tới:
- **Báo cáo PH:** đi hết phần rồi tự sang phần kế; "Viết ›" ở Công việc khi đang gõ; Lịch sử ô từng Đặt nhanh; Head đổi người ở dòng việc; hoàn tác "Không báo cáo" của hai HV cùng lúc; thêm, bỏ đợt; đợt quá hạn từ Hồ sơ lớp.
- **Chuyển lớp, đổi GV:** Head bỏ tuyến Chuyển lớp rồi Hoàn tác; xoá tài khoản hoặc gỡ vai GV đang được mời nhận Case; huỷ lịch đổi GV; đổi GV thành "Chưa có"; chuyển nhiều HV có HV lỗi; tạo lớp có HV; GVCN cũ mở lại phiếu đã xác nhận.
- **Đầu ra, sau thi:** Lên FT chưa có Target, không đạt MT0, reset bậc; trộn "Ngay hôm nay" với "Từ tuần"; Học tiếp kèm đổi lớp, kèm lịch thi; Hoàn tác sau 15 phút; lớp đã kết thúc đổi mốc.
- **Lớp, chương trình:** kết thúc, mở lại lớp; chương trình không Test, 0 môn, lặp 6 tuần; Thi lại hàng loạt; dời MT cả lớp FT; "+ Mở lớp mới…" ở từng HV; người vừa Admin vừa GVCN lớp chi nhánh khác.
- **Chung:** khổ 1280; mất mạng thật khi lưu; Thông tin lớp đổi số rồi Hoàn tác khi người khác vừa sửa.
