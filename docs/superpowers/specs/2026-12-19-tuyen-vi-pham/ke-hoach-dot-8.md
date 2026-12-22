# Kế hoạch Đợt 8 · Sửa sau bấm thử Đợt 7

> **Cho session code:** làm theo skill `executing-plans`, đánh dấu ô `- [ ]`. Nền là `origin/main` `9861dd633` (đã có Đợt 7 #3236).

**Mục tiêu:** sửa 3 điểm chủ SP chốt sau bấm thử Đợt 7 cùng các lỗi nhỏ đi kèm. Chủ SP 23/12: "Gom một đợt".

**Model:** Opus 5.5 · high. Phương án B: Sonnet 5.5 · high. Skill: `karpathy-guidelines`, `ponytail` (lite), `impeccable` polish / critique / audit, `unslop` polish.

**Nguồn:**
- `grep -n "ĐỢT 8 (chủ SP 23/12" plan.md`: danh sách gốc ①②③ và các lỗi ngoài luồng.
- Ảnh bấm thử Đợt 7: `C:\Users\Admin\AppData\Local\Temp\claude\s\380700947311\scratchpad\bam-thu-dot7\` và `bam-lai-dot7\`.

## Ràng buộc
- **Không cần mockup (K10).** Mọi thay đổi theo mẫu có sẵn: thêm lựa chọn vào menu Lọc đang có, khối Mô tả và dòng trạng thái theo khuôn panel việc.
- Không thêm luật, không thêm điều kiện chặn (K1, K3). Quyền giữ nguyên như Đợt 7. Người cũ giữ đúng quyền theo vai / phân công; quyền đến từ chính việc thì hết khi việc giao đi.
- Panel một khung (K8): không có màn rỗng, không có "Không tìm thấy việc" cho người từng giữ việc.

## Việc 1 · Head tìm việc Nhập điểm của một GV để giao lại (①)
- [ ] Ở tab Chấm bài trên trang Công việc, menu **Lọc** đang có thêm một mục "Người phụ trách": chọn một người, có ô gõ tìm tên, người liên quan xếp đầu.
  - Chỉ thêm vào menu Lọc sẵn có, không thêm nút hay thanh lọc mới (K4).
  - Vai thấy cả chi nhánh (Head, QL, QT) mới có mục này.
  - Viết phép kiểm `Dot8-1` (lọc ra đúng việc của người được chọn) trước khi sửa.
- [ ] Kiểm xem mục lọc này dùng chung được cho mọi tab không. Nếu được thì làm chung, như vậy là một kiểu lọc cho cả trang. Nếu lọc theo người đã có ở tab khác thì dùng lại đúng mục đó. **Commit.**

## Việc 2 · Người từng giữ việc mở lại việc đã giao đi (②)
- [ ] Phép kiểm `Dot8-2`, viết trước khi sửa: GV giữ ô theo phân công, việc đã giao cho người khác. GV đó mở bằng link cũ hoặc chuông cũ thì:
  - thấy panel chỉ xem, đủ nội dung;
  - đầu panel có một dòng trạng thái "Đã giao cho {tên}";
  - **(PTA chốt 23/12)** quyền ghi giữ như Đợt 7: người cũ CÒN quyền theo vai / phân công (GV dạy lớp, Head, GVCN) → panel sửa được như thường + dòng "Đã giao cho …"; người cũ chỉ có quyền nhờ việc → chỉ xem, ghi 403.
  - Người không liên quan vẫn nhận 403 như cũ.
- [ ] Áp cho MỌI loại việc giao được, không riêng Nhập điểm. Sửa ở chỗ chung: chỗ quyết định "xem được việc", sao cho người từng phụ trách (lấy từ nhật ký giao) được xem.
- [ ] Chuông cũ của người cũ mở thẳng panel việc, không đưa về `/cong-viec`. **Commit.**

## Việc 3 · Ô Mô tả của "MT sau ngày thi" khi còn trống (③)
- [ ] Hiện ô Mô tả giống các việc khác: người có quyền sửa thấy ô để gõ, người chỉ xem thấy "—" hoặc không thấy khối nào, theo đúng khuôn của các việc khác. Kiểm cả 5 dòng nhắc MT. **Commit.**

## Việc 4 · Lỗi nhỏ
- [ ] **Số việc của Head nhảy theo cách vào trang** (lúc 18 việc · 3 tab, lúc 25 việc · 5 tab): tìm gốc, sửa để mọi lối vào ra cùng một số. Viết phép kiểm.
- [ ] **Chữ "i" thừa ở cột hạn:** tìm trong ảnh bấm thử, sửa.
- [ ] **`StudentPlanPanel.tsx` (khoảng dòng 95–103):** vừa báo "n MT xếp sau ngày thi" vừa báo "Đã đúng". Chỉ được hiện một trong hai, theo đúng trạng thái.
- [ ] **Khối Nhập MT cũ hiện "Hạn —":** việc có hạn thì hiện hạn và sửa được như các việc khác. Việc không có hạn thì giữ như cách các việc khác vẫn làm ("Chưa có hạn"). Không dùng dấu "—" trơ.
- [ ] **Một việc một tên (K6):** hiện có ba tên "Lịch MT", "MT2 sau ngày thi", "MT sau ngày thi". Chọn MỘT tên, dùng cho cả tiêu đề panel, nhóm trong Công việc và chuông. Đề xuất "MT sau ngày thi", vì người dùng thấy tên này ở danh sách. Ghi vào bảng TRƯỚC → SAU.
- [ ] **Commit.**

## Việc 5 · Nội dung PA do GV tự ghi, bỏ câu mẫu (N321, chủ SP 22/12 chiều)
Chủ SP: "nội dung phương án này không được điền sẵn … đây chỉ là cách thức theo quy chế thôi, còn nội dung thì GV phải nhập là tập trung vào phần nào, kiến thức nào". Thay XM-1 của mockup v33.
- [ ] Phép kiểm `Dot8-5` viết trước: ba form (Xác nhận PA `CaseSosControls.tsx`, Xác nhận PA cùng lúc `XacNhanPaLo.tsx`, Thêm PA `ThaoTacCase.tsx` + `FormPa.tsx`) mở ra ô Nội dung trống; bấm lưu khi trống báo lỗi tại ô, không gửi.
- [ ] Bỏ `mauNoiDungPa`, nhãn "mẫu · sửa được" và chữ i18n của chúng. Đổi Loại ở Thêm PA thì Nội dung giữ chữ đang gõ. Bố cục gọn của form (Thêm chi tiết) giữ nguyên.
- [ ] Chữ gợi ý `GOI_Y_MO_TA_PA` → "Tập trung phần nào, kiến thức nào" (kèm bản tiếng Anh).
- [ ] Xác nhận PA cùng lúc (N272 a7): PA đã có nội dung do người ghi và ô chung trống thì giữ nội dung đó. Nhãn máy gán ("Tutor · đến lúc thi", nhận bằng `tenPaGon`) KHÔNG tính là nội dung: ô chung trống thì HV đó phải có nội dung riêng.
- [ ] Nháp đang lưu trong máy người dùng còn nguyên câu mẫu cũ thì mở ra ô trống, không hiện lại câu mẫu.
- [ ] Sửa `prFormPaGon.tests.ts` (FPG-1, FPG-2) theo luật mới; soát nút "?" và sổ tay có câu nào nói Nội dung điền sẵn.
- [ ] **Không đụng PA cũ** đã lưu câu mẫu: chờ chủ SP quyết, PTA nhắn sau. **Commit.**

Không đổi: máy chủ vẫn đòi ≥ 8 ký tự như cũ, không thêm điều kiện chặn; Ghi kết quả lần đầu (xác nhận ngầm) giữ như cũ.

## Tốc độ + compute (K18)
- Việc 1: lọc chạy trên dữ liệu `/my-work` đã tải sẵn, không thêm request. Nếu bắt buộc phải lọc ở máy chủ thì giữ trần trong `tocDoDuong.ts`.
- Việc 2: kiểm "người từng giữ" chỉ đọc nhật ký giao của đúng một việc, chỉ chạy khi kiểm quyền thường đã từ chối. Không chạy ở đường danh sách.

## Câu hỏi logic (K19)
| Câu | Mong đợi | Kiểm |
|---|---|---|
| Head lọc theo một GV ở tab Chấm bài | ra đủ và đúng việc của GV đó | Dot8-1 |
| Người cũ mở link sau khi việc đã giao đi | panel chỉ xem, có dòng "Đã giao cho …" | Dot8-2 |
| Người cũ bấm Lưu hoặc nhập điểm | 403 | Dot8-2 |
| Người không liên quan mở link | 403 như cũ | Dot8-2 |
| Head vào Công việc theo các lối khác nhau | cùng một số việc | Dot8-4 |
| GV mở Xác nhận PA, bấm lưu ngay | báo thiếu Nội dung tại ô, PA vẫn chờ xác nhận | Dot8-5 |
| Xác nhận cùng lúc, HV đã có nội dung GV ghi, ô chung trống | giữ nội dung cũ | Dot8-5 |

## Bấm thử cuối đợt (K13)
Một lượt, tối đa 30 phút, chạy trước check, trên bản chép. Vai: Head, GV cũ, GV mới, QT.
1. Head lọc theo GV ở tab Chấm bài, rồi giao lại.
2. GV cũ mở chuông cũ.
3. GV cũ mở link cũ.
4. GV mới nhập điểm.
5. Mở "MT sau ngày thi" khi Mô tả còn trống, ở cả hai vai: người sửa được và người chỉ xem.
6. Head vào Công việc bằng 3 lối khác nhau, so số việc.
7. Panel Lịch MT có HV xếp MT sau ngày thi.
8. Nhập MT cũ có hạn.
9. GV Xác nhận PA (một HV và nhiều HV cùng lúc), Thêm PA: ô Nội dung trống, gõ rồi lưu, Hoàn tác thì chữ còn.

## Xong khi
- [ ] Chạy `/code-review high`, vì đợt này đổi quyền xem.
- [ ] Chạy critique, audit, unslop polish và `/ponytail-review`.
- [ ] Gộp origin/main, rồi chạy `npm run check` đầy đủ: EXIT 0 và qua mọi bước kiem-*.
- [ ] Mở PR, gửi ảnh 1440 cho PTA. Không commit ảnh, không merge, không deploy.

## Không làm
Các nâng cấp sau vẫn để sau: báo sau đổi người dùng một kiểu, một câu chung khi không có quyền, bỏ nút Giao để áp ngay. Cũng không làm dấu hiệu "lớp tuần cuối" (chưa chốt).
