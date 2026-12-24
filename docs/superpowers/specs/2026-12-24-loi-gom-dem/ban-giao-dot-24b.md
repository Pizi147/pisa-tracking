# Bàn giao Đợt 24b: lỗi nhỏ trên màn (N401 ④ ⑥ ⑦ ⑫) và mục 26

Nhánh `cloud/dot-24b`, tách từ main `06fa97230`, đã gộp main `71313035a` (có Đợt 24c, 24d) một lần. Không mở PR, không migrate, không đổi bố cục màn. Không sửa tệp nào trong danh sách cấm. `RecordViolationPanel.tsx` sửa khoảng 20 dòng; `LuoiFT.tsx`, `BangHoSoLop.tsx` không đụng.

| Mục | Commit |
|---|---|
| ④ Duyệt chuyển lớp một bước | `72a7389f3`, `837d95374` |
| ⑥ Ô hạn có giờ | `b921aa883` |
| ⑦ "· 5s" ở nút đếm | `d290f10f3` |
| ⑫ Khung trống khi tìm HV | `f7cf0a10c` |
| 4 Hai dấu chấm trong câu lỗi | `874221dfe` |
| 7 Bấm tin bình luận cuộn nhầm panel | `18b7df23a` |
| 11 Tìm tên HV ở Công việc | `91407d0b8` |
| 12 Sửa vi phạm có Hoàn tác | `a051b5331` |
| 13 ✕ hỏi khi chưa đổi gì | `1be4edb98` |
| 14 Căn chỉnh nhỏ | `c42b815e0` |
| 15 Chữ lặp | `8cbd3adc5` |
| 20 Dấu "·" cuối dòng | `a150ba17a` |
| 23 Mô tả đếm theo ô tích | `0e4cfe6c7`, `5079107f8`, `e8c1267a3` |
| 26 Dòng nhắc giao được | `9874676bd` |
| Gộp main | `5d9a97984` |

Mục 8 và 10 đã hết trên main nhờ Đợt 24a (phép D24a-8a, 8b, 10, 10b, 10c), không sửa gì thêm.

## Thao tác trước → sau

| Mục | Trước | Sau |
|---|---|---|
| ④ | Bấm Duyệt thì hiện thêm hộp báo giao việc, bấm lần nữa mới xong | Bấm Duyệt là xong. Bảng ở panel kể đúng việc sẽ giao. Thông báo "giao 3 việc" có Hoàn tác, trả yêu cầu về "chờ duyệt" |
| ④ | "Chỉ chuyển lớp" là một nút ở hộp | Bỏ tích Bàn giao ở panel, kết quả như nhau; thông báo không nhắc hạn bàn giao |
| ⑥ | Hạn có giờ chỉ tô màu theo giờ | Ghi thêm giờ (17:30) dưới ngày ở hồ sơ HV, tab Ý thức của lớp, Trao đổi với PH. Dòng không cao thêm |
| ⑦ | "Lưu và giao việc (5)" | "Lưu và giao việc · 5s" |
| ⑫ | HV không có trong lớp của mình: khung trống lớn | Một dòng chữ, kết quả "Lớp khác" ngay dưới |
| 4 | "….. Chữ còn nguyên." | Một dấu chấm |
| 7 | Hai panel mở chồng: tin cuộn panel phía sau | Cuộn panel phía trước |
| 11 | Tìm tên HV không ra dòng gộp nhiều HV | Ra, ở mọi dòng có tên HV |
| 12 | "Đã lưu vi phạm", không quay lại được | Có Hoàn tác, gỡ cả ảnh vừa dán. Người khác đã sửa tiếp thì báo và không ghi đè. Lưu mà không đổi gì thì không có nút |
| 13 | ✕ ở Phân công, Tuần khai giảng, Lịch Test hỏi bỏ chữ dù chưa đổi gì | Đóng ngay; đã đổi thì vẫn hỏi |
| 14 | ✓ đã lưu lệch khỏi ô điểm; Phụ trách Case không ảnh; "(bạn)" lọt vào chữ tắt tên; mũi tên sát ngày hạn | ✓ cạnh ô; có ảnh; bỏ phần trong ngoặc; mũi tên tách ra |
| 15 | "Case Case R", "GVCN: GVCN…", "Việc con của: HV mới", "1 times" | "Case R", "GVCN…", tên việc con ("Thêm vào nhóm lớp"), "1 time" |
| 20 | "GVCN ·" xuống dòng ở cột Nhận xét chung, chip SOS | "GVCN" một dòng, ngày một dòng; "·" đi liền kỹ năng |
| 23 | Bỏ tích vi phạm nhưng Mô tả vẫn ghi tổng cũ | Mô tả đếm theo ô đang tích: 8, bỏ một còn 7. Người đã gõ Mô tả thì không đổi |
| 26 | Người được giao dòng nhắc tự thêm mình vào Theo dõi, hết giao vẫn đọc được | Không tự thêm được; hết giao là hết đọc |

## Cần biết

- **④** Panel người có quyền tự chuyển và panel nhiều HV giữ hộp như cũ.
- **⑥** thay N394 ("chỉ tô màu, không in giờ") theo N401. Hạn "Chờ xử lý" của vi phạm là hạn theo luật, không có giờ, để nguyên.
- **⑦** Hai nút đếm khác, `HopDoiMt.tsx` và `HopLanDangDo.tsx`, vẫn ghi "(5)" vì không phải hộp giao việc. Nút Hoàn tác trên thông báo cũng giữ "(9)".
- **11** Dòng Chuyển lớp của BPXL chưa tìm được theo tên HV: dòng này dựng ở `giaoViec.ts` (tệp cấm) và không mang tên HV.
- **12** Nhắc nhở do máy rút, sửa thành vi phạm rồi Hoàn tác thì mất dấu "máy rút". Nội dung vẫn về đúng.
- **15** Câu "GVCN: GVCN…" đã lưu trong lịch sử cũ không sửa lại.
- **26** Áp cho cả 7 loại dòng nhắc. Head có quyền sẵn vẫn tự theo dõi được. Ai đã tự thêm mình trước bản này thì vẫn còn trong Theo dõi (không migrate).
- **Phép kiểm cũ phải sửa theo hành vi / chữ mới:** 22C-12e (④), ba phép "GVCN: GVCN…" (15), RA20b-5 (23), danh sách chữ cho phép của EN-NGUON (câu Mô tả là nội dung, không phải nhãn), TD4-a bỏ trường mới `tenHv` khi so.
- **⑫, 12, 14:** phép kiểm viết cùng lúc với bản sửa, chưa chạy đỏ trước. Riêng 14 lỗi thấy bằng ảnh và số đo.

## Cần chủ SP quyết

Không có điều mới.

## Việc để sau

- [XM] Hộp Lưu phân công: tên việc BPXL "Chuyển lớp · Đổi GV" xuống hai dòng vì cột hẹp (tên dài từ Đợt 24c).
- [XM] Tìm tên HV ở dòng Chuyển lớp của BPXL (xem 11).
- [XM] `OBaoPh`, `BaoPhDu` trong `yThuc/BangLan.tsx` không còn nơi dùng.

## Để bấm thử cuối

1. Head duyệt một yêu cầu chuyển lớp: một lần bấm là xong, rồi bấm Hoàn tác. Thử lại với Bàn giao bỏ tích.
2. Đặt giờ cho một việc báo PH, xem ở hồ sơ HV, tab Ý thức của lớp và panel Trao đổi với PH.
3. GVCN tìm một HV lớp khác ở Học viên & Lớp.
4. Tìm tên một HV ở Công việc khi HV đó nằm trong dòng gộp "n HV".
5. Sửa một vi phạm, dán một ảnh, lưu, bấm Hoàn tác. Làm lại, nhưng để người khác sửa vi phạm đó trước khi bấm Hoàn tác.
6. Mở Thông tin lớp, vào Phân công, bấm ✕ khi chưa đổi gì, rồi khi đã đổi.
7. Panel Xử lý vi phạm: bỏ tích từng ô, xem Mô tả; gõ Mô tả rồi bỏ tích, chữ gõ phải còn.
8. Bấm một tin bình luận khi đang có hai panel chồng nhau.
9. Head giao một dòng nhắc (ví dụ "MT cũ") cho GV khác rồi thu lại: GV đó không còn mở được.

## Ảnh

Ảnh trước / sau (dữ liệu mẫu) ở scratchpad của phiên cloud, `/tmp/claude-0/s/310893668737/scratchpad/anh`, không commit. Đã soi: ④, ⑥, ⑦, ⑫, 12, 13, 14, 15, 20, 23; bảng có thêm bản 1280. Bản "trước" hiện phông Inter vì bản dựng cũ trong máy cloud không nạp phông, không phải thay đổi của đợt.

Chưa có ảnh: 4, 7, 26 (câu chữ, cuộn, quyền), 11 (phép kiểm máy).

## Máy kiểm giao diện

`kiem.mjs --tu 1280 --bo 63,19` trên 32 tệp web vừa sửa: 42 phải sửa, 32 nên xem. Cùng lệnh trên bản trước: đúng 42 và 32, cùng từng loại, nên đợt này không thêm chỗ nào; 42 chỗ cũ không sửa vì ngoài phạm vi.

Bộ impeccable báo "KHÔNG KIỂM ĐƯỢC" khi chạy qua script (tệp chạy trong gói thiet-ke bị xuống dòng kiểu Windows, `sh` không đọc được). Đã chạy thẳng bộ đó: 176 chỗ trước, 176 chỗ sau, cùng từng loại.

## Kết quả check

`npm run check` đầy đủ ở `e8c1267a3`: **EXIT 0**. Máy chủ 8961 phép đạt, 0 đỏ; tốc độ 98 đạt; sqld 5 đạt, không bỏ qua; kiểm kiểu web và các bước `kiem-*` đạt. Sau đó chỉ thêm tệp này.

Lượt trước ở `5d9a97984` ra EXIT 1: 8958 đạt, 4 đỏ. Một phép bám dòng gọi cũ (RA20b-5), hai phép chữ Việt cứng (câu Mô tả của 23), TD4-a (11 thêm trường `tenHv`). Bỏ riêng trường `tenHv` thì cả 11 ảnh chụp Công việc trùng mã cũ, nên không việc nào thêm, mất hay đổi thứ tự.

## Mô tả PR (nháp)

**Đợt 24b: lỗi nhỏ trên màn (N401 ④ ⑥ ⑦ ⑫) và mục 26.** Duyệt chuyển lớp một lần bấm; hạn có giờ thì ghi giờ; nút đếm ghi "· 5s"; tìm HV lớp khác không còn khung trống; sửa vi phạm có Hoàn tác; Công việc tìm được tên HV trong dòng gộp; các lỗi chữ và căn chỉnh nhỏ; dòng nhắc được giao thì hết giao là hết đọc.

Mã luật: K1, K4, K5, K6, K11, K15, K18, K19, K20.

**Check:** `npm run check` đầy đủ ở `e8c1267a3`: **EXIT 0**. Máy chủ 8961 phép đạt, 0 đỏ; tốc độ 98 đạt; sqld 5 đạt, không bỏ qua; kiểm kiểu web và các bước `kiem-*` đạt.

| Mã câu | Trả lời | Phép kiểm |
|---|---|---|
| E1 | Thêm Hoàn tác ở sửa vi phạm; Hoàn tác duyệt chuyển lớp giữ nguyên | 24B-12, 22C-12e; bấm thử cuối 1, 5 |
| F1 | Không thêm điều kiện chặn; ④ và 13 bớt một bước hỏi | 24B-13; bấm thử cuối 1, 6 |
| F3 | Dòng nhắc: máy chủ không cho người chỉ được giao tự thêm mình vào Theo dõi | 24B-26 (7 loại) |
| H1 | Không đổi hàm đếm, không việc nào thêm hay mất | TD4-a |

**Tốc độ + compute:** `/my-work` không thêm câu SQL nào; dòng gộp nặng thêm danh sách tên HV. Hoàn tác vi phạm là một lần lưu, thêm một lần gỡ cho mỗi ảnh vừa dán.

**`ponytail:` / `shortcut:` mới:** không có.
