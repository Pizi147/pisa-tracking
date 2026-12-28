# Bàn giao Đợt 58 (nhánh `claude/dot-58-loi-nho`)

## Trạng thái
Ý 1 và ý 2 xong. Ý 3 xong ở thẻ PA (`CasePanel.tsx`), không sửa ở cột Case (`CotCaseHv.tsx`, xem [XM] 1). Không migrate, không đổi luật, không đụng tệp cấm, không thêm chữ mới vào từ điển.
Kết quả `npm run check`: xem mô tả PR.

## Đã sửa
| Ý | Nguyên nhân | Sửa | Đo trên dữ liệu mẫu, 1440 và 1280 |
|---|---|---|---|
| 1 | `.btd-cuon` cuộn ngang nên thành khung cuộn riêng, đầu cột bám vào nó, không bám trang | Bảng rộng hơn khung thì vẽ thêm một đầu cột nổi (`.btd-noi`), dùng lại đúng phần đầu cột cũ, chồng lên đầu cột thật, đi theo thanh kéo. Bảng vừa khung giữ như trước | 7 bài, cuộn dọc 900: mép trên đầu cột từ −211 / −208 px (mất) → 101 px (sát thanh trên). Kéo ngang 260: đầu cột và thân lệch 0 px, cột tên đứng yên |
| 2 | Chữ "HV" viết thẳng, không qua `t()` | 13 dòng ở 7 tệp: 5 tệp trong kế hoạch, thêm `YThucPhoiHop.tsx` (trang Phân tích), `HoSoGiaoVienPage.tsx` | Còn 0 chữ "HV" ở 9 màn bản Anh đã mở |
| 3 | Dấu cách thường trong "1/4 buổi" | Hàm `daTongBuoi` cạnh `abBuoi` | Dòng phụ thẻ PA: trước ngắt ở 640, 520–550, 340–360 px; sau: không ngắt ở bề rộng nào từ 320 đến 1440 |

**Tiêu đề máy chủ "n HV" (`baoCao.ts`, `chiNhanh.ts`): không sửa.** Web không hiện tiêu đề này: panel luôn lấy tiêu đề của nơi bấm (`OSo.tsx`, `DanhSachNguon`).

Phép kiểm mới `prDot58.tests.ts`: chặn chữ "HV" viết thẳng ở `web/src/modules` (trừ `dev/` và `CuoiKhoaLop.tsx` của 57a), và dấu cách không ngắt. Cả hai đỏ trước khi sửa.
Tốc độ + compute: không thêm request, không thêm câu SQL.

## [XM]
1. **Cột Case ở Hồ sơ HV (`CotCaseHv.tsx` dòng 55): không sửa.** Ở 1280 đến 1440 ô rộng ít nhất 222 px, chữ cần khoảng 53 px nên không ngắt được. Chỉ gãy khi cửa sổ từ khoảng 910 px trở xuống, vì cả cột bị ép về gần 0. Đã thử cách của `abBuoi`: vẫn gãy, lại gãy giữa chữ. Muốn sửa thì phải đổi bố cục hàng Case ở màn hẹp.
2. Đầu cột "HV" ở bản Anh hiện "Student" (số ít), theo từ điển và tệp Excel đang dùng. Muốn "Students" thì đổi một chỗ trong từ điển, ảnh hưởng mọi nơi.
3. Cột tên của lưới Tiến độ xê khoảng 10 px khi bắt đầu kéo ngang (cột ô tích rộng 54 px, mốc dính 44 px). Có từ trước, giữ nguyên; đầu cột và thân xê cùng nhau.
4. Phiên này không có skill `thiet-ke` và `kiem.mjs`, nên máy kiểm giao diện là **KHÔNG KIỂM ĐƯỢC**. Đã đi đường dự phòng của K15 (impeccable, unslop). PTA chạy lại `kiem.mjs --tu 1280 --bo 63,19` trên các tệp vừa sửa.
5. Ở hồ sơ giáo viên bản Anh, đầu cột và nhãn "GVCN" vẫn là chữ Việt. Ngoài phạm vi, chưa sửa.

## Để bấm thử cuối
- GV, tab Tiến độ trên lớp, một kỹ năng có từ năm bài: cuộn dọc rồi kéo ngang, bấm tên bài trên đầu cột đang dính → hộp Sửa bài mở ngay dưới, đóng lại bảng không nhảy.
- Cùng màn: gõ điểm, Enter xuống dòng, Hoàn tác; thêm và xoá bài để bảng đổi giữa vừa khung và rộng hơn khung.
- Người chỉ xem (không dạy kỹ năng đó): đầu cột vẫn dính, không có ô tích.
- Bản Anh: Danh sách học sinh khi đang lọc ("3/7 students"), Lịch thi, Kết quả thi, Kỹ năng và phương án, Tổng quan của GĐCN.
- Panel Case có PA bổ trợ: dòng phụ "… · 0/4 buổi".
