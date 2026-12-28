# Bàn giao Đợt 56: báo cáo tháng chọn GV theo từng HV

Nhánh `claude/dot-56-bao-cao-theo-hv-aabccb`. Kế hoạch: `ke-hoach.md` cùng thư mục. Luật: N529 (làm rõ N359), N531, N532. Không migrate, không màn mới; web chỉ thêm một nhãn.

## Đã làm
- HV đổi lớp trong tháng: từ báo cáo tháng 12/2026, GV dạy HV đó nhiều tuần nhất viết từng phần, cộng qua mọi lớp có báo cáo tháng. Bằng nhau thì GV lớp mới viết.
- Một hàm chọn người: `nguoiVietDot` gọi `nguoiVietO` (`shared/domain/baoCaoPh.ts`). Tab Báo cáo, panel, Công việc, Tiến độ báo cáo, Phân tích GV, quyền viết, bản xuất đều hỏi hàm này.
- Thứ tự: Head đổi riêng HV → đã đổi riêng HV ở lớp cũ → Head đổi cả cột → luật theo HV → luật của lớp.
- GV lớp cũ có việc ở Công việc, đọc và viết đúng phần, đúng HV của mình; không thấy HV khác của lớp mới.
- Tuần ở lớp không có báo cáo tháng không tính. Đợt tháng 11 trở về trước giữ người cũ. Chữ đã gõ giữ nguyên.
- **N531:** HV mới lên FT trong tháng, cộng mọi lớp có báo cáo tháng (FT, KET, PET liên tục) chỉ được một tuần thì tự "Không báo cáo": không ở việc GV, không tính thiếu, không vào bản xuất. Từ hai tuần thì viết. Đã có chữ, mức hoặc điểm thì HV vẫn hiện như thường.
- Tuần HV Tạm dừng, hoặc đã Kết thúc học tới lúc quay lại, không tính cho lớp nào. Một hàm cho cả hai luật: `quangThucHoc` (`server/src/students/tamDung.ts`).
- Head đổi người ở dòng việc của GV lớp mới: chỉ các ô GV đó giữ đổi, HV của GV lớp cũ giữ nguyên. Đổi ở đầu cột thì cả cột.
- Dòng Công việc của người chỉ giữ vài HV ghi tên HV hoặc "n HV", không ghi "Cả lớp".
- Head, Quản trị, Admin bấm Khôi phục thì HV phải có báo cáo và luật tự động không đè lại; Hoàn tác được. Ghi bằng bảng đang có (`bao_cao_ph_bo_em`, dòng `phan` rỗng nghĩa là "vẫn cần"). Màn ghi lý do "Không báo cáo · FT 1 tuần".
- Người từng giữ việc, người theo dõi việc: chỉ đọc đúng ô đã giữ hoặc đang theo dõi, không đọc cả lớp (xem mục Rà bảo mật).
- Hướng dẫn "?" của GV và quản lý, thêm bản Anh.

## Đã kiểm
- `prDot56`: 27 phép đạt. Phép N529, N531 và ba chỗ đọc quá phạm vi đều viết trước, thấy đỏ rồi mới sửa mã; các chỗ PTA rà cũng vậy, trừ ca chuyển hai lần trong một ngày (không dựng được ca đỏ, vẫn thêm khoá phụ khi xếp).
- Bản chép dữ liệu thật (tính ngày 28/12): tháng 12 có 3.792 ô, **đổi người 42 ô của 8 HV**, không ô nào thành hai người; tháng 11 có 816 ô, đổi 0 ô. Lượt trước là 55 ô, 11 HV; ba HV (#803, #595, #633) rút ra vì có tuần nghỉ.
- N531: 1 HV được miễn (#1047, vào FT 14/12, kết thúc 21/12). 15 HV lên FT ngày 21/12 có hai tuần nên vẫn viết.
- Kiểm tay năm HV: #803 (lớp cũ 1 tuần, lớp mới 2) và #595 (2 và 2) về GV lớp mới; #228 (ba lớp 1, 3, 1 tuần), #915, #635 (3 và 2) về GV dạy nhiều hơn. Đúng cả.
- Sổ nghĩa vụ và việc từng GV khớp 221 / 221.
- Rà bảo mật (chạy trước lượt sửa theo PTA rà mã; lượt sửa đó không nới quyền đọc nào): tìm ra ba chỗ đọc quá phạm vi, đã sửa, mỗi chỗ một phép kiểm.
  - Head giao ô của HV đó cho người khác thì GV lớp cũ đọc được cả lớp mới, kể cả sau khi hoàn tác chuyển lớp.
  - GV lớp cũ thêm người theo dõi thì người đó đọc được cả lớp.
  - GV lớp cũ được giao thêm phần khác ở lớp mới thì đọc được cả cột của HV đổi lớp.
  - Soi lại sau khi sửa: thêm hai chỗ, đã sửa. Người theo dõi việc của GV lớp cũ không bị chuyển theo sang việc cả lớp. Head bấm lại "Không báo cáo" sau khi Khôi phục thì lựa chọn đó được giữ.
- Check đầy đủ: lượt đầu (`aa1f17f8d`) đỏ một phép, `S5-b`: câu đọc quãng học quét cả bảng ghi danh. Đã đổi sang đọc theo chỉ mục lớp, cùng 162 dòng. Lượt hai dừng giữa chừng vì máy thiếu RAM. Kết quả lượt cuối ghi ở mô tả PR.

## Tốc độ (số câu SQL, bản chép, trước → sau)
| Đường | Trước | Sau |
|---|---|---|
| `/my-work` GV lớp cũ có HV vừa sang | 70 | 72 |
| `/my-work` GVCN lớp mới | 85 | 86 |
| `/my-work` Head | 86 | 88 |
| `/my-work` Head, "Tất cả" | 104 | 104 |
| `/my-work` hai GV khác | 63, 68 | 64, 70 |
| Tab Báo cáo | 10 | 11 |
| Panel một phần | 11 | 12 |
| Tiến độ báo cáo | 12 | 13 |
| Sổ nghĩa vụ | 9 | 9 |

Kế hoạch ghi tối đa thêm một câu. `/my-work` của người có HV vừa đổi lớp thêm hai câu (tiến độ lớp mới và bảng tuần của lớp đó). Số câu không tăng theo số HV. N531 không thêm câu nào (đọc kèm câu ghi danh). Người đã thôi việc mở lại việc cũ thêm một câu nhật ký.

## Để bấm thử cuối
1. GV lớp cũ: mở việc Báo cáo PH ở Công việc, viết cho HV đã sang lớp mới, Lưu, đóng, mở lại.
2. GV lớp mới: đầu cột còn tên mình, HV vừa sang hiện "… viết" tên GV lớp cũ, số phần phải viết bớt đúng số HV đó.
3. Head: đổi riêng HV đó sang người khác, rồi Hoàn tác, rồi "về mặc định".
4. QL: chuyển một HV đang có việc sang lớp khác, xem người viết đổi; Hoàn tác chuyển lớp, xem người viết về như cũ.
5. Xuất báo cáo tháng 12: tên GV in theo từng HV.
6. HV lên FT tuần cuối tháng: hiện "Không báo cáo · FT 1 tuần"; Head bấm Khôi phục, Hoàn tác; GV viết thử một ô sau khi Khôi phục.
7. Head giao ô của HV đổi lớp cho GV lớp mới: GV lớp cũ bấm tin "Việc chuyển sang…", chỉ thấy đúng HV đó, không sửa được.
8. Head đổi người ở dòng việc của GV lớp mới: HV đổi lớp vẫn của GV lớp cũ; Hoàn tác; Về mặc định.
9. HV Tạm dừng vài tuần rồi quay lại ở lớp khác: người viết theo số tuần thật sự học.

## [XM] (PTA trả lời 28/12)
1. Mốc tháng 12/2026: giữ, đã ghi ở `TRIEN_KHAI.md` mục 8.
2. Tên GV in trên báo cáo theo luật từng HV; người đổi tay không in (cả khi đổi cả cột ở lớp cũ): giữ.
3. Đã đổi người ở lớp cũ: đổi cả cột thì tuần ở đó tính cho người được đổi, đổi riêng HV thì người đó giữ HV: giữ.
4. Người được Head đổi sang viết vẫn thấy cả lớp như Đợt 32b; người đã thôi việc và người theo dõi việc riêng một HV chỉ đọc đúng ô đó: giữ.
5. Dòng "Cả lớp": đã sửa.
6. HV có ghi danh lớp cũ đã xong nhưng không ghi ngày hết hiện ở báo cáo tháng 12 của cả hai lớp (#300, #467): lỗi có sẵn, PTA ghi vào đợt sửa lỗi.
7. N531 đếm cả tuần KET, PET liên tục: đã sửa.
8. Vào FT giữa tuần thì tuần đó tính cho lớp giữ thứ Hai: giữ.

Còn biết: khi Head đổi người ở dòng việc của GV lớp mới, ô của HV đang thuộc GV lớp cũ được ghi thành dòng riêng của HV để giữ nguyên người. Từ lúc đó ô ấy theo dòng riêng như khi Head đổi tay, tới khi bấm Hoàn tác hoặc Về mặc định. HV từ KET, PET sang FT thì phần Writing 1, Writing 2 vẫn của GV FT, vì KET, PET chỉ có một phần Writing. Ô mà hai GV cùng giữ thì đổi ở dòng việc vẫn theo cột mới (bản chép không có ô nào).
