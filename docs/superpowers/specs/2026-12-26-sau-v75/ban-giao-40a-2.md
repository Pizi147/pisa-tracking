# Bàn giao phần 40a-2: ô nhập điểm và chân hộp chấm

Đặc tả `40a-trang-test.md` Việc 8, 9, 10. Nhánh `phong/dot-40a-2-o-cham`, nền main abc5036a9. Ảnh và bảng khung: `khop-khac-40a-2.md`.

## Đã làm
| Việc | Commit | Kết quả |
|---|---|---|
| 8 | 82ba8f59e | `nutTaiO` (`shared/domain/thaoTacMt.ts`): ô trống ghi vắng được thì nút Vắng, vừa lưu thì "✓ Đã lưu · Hoàn tác", còn lại thì không |
| 9 | 779d77198 | Lưới lớp thường: nút Vắng và "✓ Đã lưu · Hoàn tác" đứng đúng chỗ ô tổng, hàng không cao thêm. Bỏ nút nổi `NutVangNoi`. Gõ sai ghi "Từ 0 đến 25" dưới ô, chữ giữ, con trỏ ở lại |
| 10 | 1626159fb | Hộp chấm Fast Track: chân hộp Vắng · Lưu · đóng · Lưu · bài tiếp. ⋯ có "Xoá Writing khỏi MT3" cho Head, Admin đúng chi nhánh, có Hoàn tác |

Đường lưu điểm, luật vắng, bàn phím (Tab, Enter, mũi tên, "-") và dán không đổi.

## Khác kế hoạch, [XM] cho PTA
1. **"✓ Đã lưu · Hoàn tác" ở lại ô vừa lưu** tới khi lưu ô khác, gõ lại ô đó, hoặc hết 10 giây. Không mất ngay khi Enter sang HV kế, như khung.
2. **Nút Vắng trong lưới** chỉ ghi "Vắng" (PTA xem ảnh 27/12). Tuần dời tới, hoặc "huỷ bài", ở `title`, `aria-label` và toast sau khi bấm. Hộp Fast Track vẫn ghi đủ "Vắng → W4 SEP" như khung.
3. **Bảng nửa màn (PTA xem ảnh 27/12):** các cột môn bằng nhau, Vắng, ⋯ và "✓ Đã lưu · Hoàn tác" đứng cạnh ô nhập. Từ ba môn ô hẹp lại; lúc đang hiện "Hoàn tác" (tối đa 10 giây) thì ⋯ của ô đó ẩn. Lớp Checkpoint bốn môn trước phải cuộn ngang 43 px, nay vừa khung. Tên HV dài xuống hai dòng khi có bốn môn.
4. **Trang một lượt** vẫn báo Hoàn tác bằng toast.
5. **Lần lưu kéo theo việc ngoài ô** (máy tự làm thêm việc khác): chỉ ghi "✓ Đã lưu", không có Hoàn tác, vì trả ô về không trả được phần kia.
6. **"Xoá Writing khỏi MT3" xoá cả Task 1 và Task 2.** Khung ghi "Writing Task 1", nhưng máy chủ chỉ xoá được cả kỹ năng, nên chữ trên nút nói đúng việc sẽ xảy ra. Bấm thì mở hộp Xoá đã có, không hỏi ở chân hộp.
7. **Thêm ngoài kế hoạch: Hoàn tác cho "Xoá kỹ năng"** (K5). Lưới chấm không có nút Khôi phục như hồ sơ Mock, nên xoá nhầm thì không lui được tại chỗ. Toast có Hoàn tác 10 giây; kỹ năng đã có điểm thì điểm về theo. Máy chủ trả thêm `daXoaDiem`. Hồ sơ Mock dùng chung hộp nên cũng có.
8. **Câu trong hộp Xoá** "Khôi phục được ngay ở dòng Reading" chỉ đúng ở hồ sơ Mock. Chưa đổi chữ. Đề xuất: "Khôi phục được ở hồ sơ Mock".
9. **HV đã dời vì vắng, rồi bị xoá kỹ năng:** ô vẫn viền đứt như ô chưa chấm, vì còn "Bỏ vắng". Có từ trước, không sửa ở đây.
10. **Hai nút Lưu ở hộp Fast Track mờ khi hộp trống** như khung. Bấm lúc trống trước nay chỉ hiện câu nhắc, không sang bài sau. Có gõ điểm hoặc nhận xét thì sáng; bài đã có điểm thì không mờ, vì "Lưu · bài tiếp" dùng để sang bài sau.
11. **Hoàn tác điểm mới nhập** để lại bản cất, nên ⋯ của ô có "Khôi phục", giống lúc xoá trống ô.

## Câu K19
| Mã | Trả lời | Phép kiểm, ảnh |
|---|---|---|
| E1 | Có Hoàn tác tại ô khi lưu, sửa; ở toast khi vắng, xoá ô, xoá kỹ năng | D40a2-2a, 2b, 2c, 3c; bấm thử |
| E2 | Xoá kỹ năng: Head, Admin đúng chi nhánh; về lại bằng Hoàn tác hoặc Khôi phục ở hồ sơ Mock | D40a2-3a, 3c |
| E5 | Sửa điểm rồi Hoàn tác: điểm, tổng, người nhập cũ. Xoá kỹ năng rồi Hoàn tác: kỹ năng, số câu, band | D40a2-2a, 3c |
| F1, F2 | Không thêm điều kiện chặn; kỹ năng có điểm thì hỏi "Xoá cả điểm?" như trước | bấm thử Head |
| F3 | Cờ `quyen.boKyNang` lấy từ `duocBoKyNang`, đúng hàm máy chủ dùng để chặn | D40a2-3a |
| H1 | Hoàn tác điểm mới nhập thì bài về lại khối Thiếu điểm | D40a2-2b |
| D3 | Lưu, Hoàn tác khi ô khác đang gõ dở: chữ đang gõ còn | bấm thử GVCN |
| D4 | 1440, 1280, panel nửa màn: không cuộn ngang, không cắt nút | `cap-*`, `c-panel-*` |
| A, B, C, G, I | – | không đụng sinh việc, tuyến, sự kiện HV, migrate |

## Tốc độ + compute
- Lưu một ô: một PUT, như trước. Hoàn tác: một request. Hoàn tác xoá kỹ năng: một, hoặc hai khi trả cả điểm.
- `/classes/:id/cham` thêm một cờ tính từ quyền đã nạp, không thêm câu SQL. `tocDo.run.js` 98/98, không nâng trần nào.

## Phép kiểm
- Mới: `prDot40a2.tests.ts` (D40a2-1, 2a, 2b, 2c, 3a, 3b, 3c). Đỏ trước khi sửa: 1, 3a, 3b, 3c. 2a và 2b xanh sẵn (máy chủ đã đúng, phép giữ lại để canh). 2c soi mã web, viết sau khi sửa, chưa chạy trên mã cũ.
- Sửa theo giao diện mới, giữ điều đang kiểm: `dot26Vang` D26-2b, D26-3a; `prEn` (câu "Từ 0 đến {n}").
- Sau khi PTA xem ảnh: thêm D40a2-2d, nới D40a2-3b, sửa D26-2b và D26-2f theo cột mới (đỏ trước khi sửa). 68 tệp có soi các tệp web này: 1869 phép đạt. Lượt này bắt được chữ 11 px bản Anh ngoài thang cỡ chữ (K-CHU-1), đã đổi về 12.
- Trước đó: 34 tệp về chấm và lưới, 1225 phép đạt. 8 tệp về lượt MT, vắng, huỷ điểm: 457 phép đạt. `tsc` web sạch.
- `kiem-*` đạt: band, chu-em, css, esbuild, hook, hop-neo, khuon-panel, ten-hv, trao-doi-ph.
- **Chưa kiểm được:** `kiem-chong-cat`, `kiem-o-soan`, `kiem-tran-chu` cần gói `playwright`, máy không có. Đã đo tràn bằng script riêng.
- Máy kiểm giao diện (`kiem.mjs`): 3 chỗ "phải sửa", đều là mã có sẵn và báo nhầm: viền focus nằm ở luật chung trong `index.css`; hộp chấm là khung nhận focus bằng code, không phải nút.
- Chưa chạy `npm run check` đầy đủ.

## Để bấm thử cuối
- GVCN, lớp thường: gõ điểm cả cột bằng Enter, bấm Hoàn tác khi ô kế đang gõ dở.
- GVCN, lớp thường: Tab từ ô điểm sang ô tổng khi nút Vắng đang hiện, sửa tổng riêng.
- GV, panel Chấm ở Công việc, lớp bốn môn: bấm Vắng, bấm ⋯, không bấm nhầm nút kia.
- Panel Chấm ba môn: mới đo bằng dữ liệu giả lập, chưa có lớp mẫu nào giao đúng ba môn cho một GV.
- GV Speaking: hộp chấm ở 1280, ô sát mép phải.
- Head: ⋯ › Xoá kỹ năng đã có điểm, đồng ý xoá điểm, Hoàn tác; Case và SOS của HV phải như trước.
- GV đổi tuần khi hộp chấm hoặc ô còn chữ chưa lưu: phải hỏi trước.
