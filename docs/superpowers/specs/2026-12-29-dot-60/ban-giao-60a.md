# Bàn giao Đợt 60a: lỗi máy chủ gom lại

Nhánh `claude/dot-60a-loi-may-chu-a40dd5`, kế hoạch `ke-hoach.md` mục 60a. Mỗi ý một commit, đã gộp main có Đợt 43c. Không migrate, không đổi quyền, không đổi người nhận tin, không sửa dữ liệu. **Chưa chạy `npm run check` đầy đủ**, chờ PTA xếp lượt.

## Sáu ý

| Ý | Kết quả | Nguyên nhân gốc | Sửa ở đâu |
|---|---|---|---|
| 1 HV ở báo cáo tháng của hai lớp | Đã sửa | Kết thúc học ghi danh "đã xong" mà không ghi ngày hết; Học lại sang lớp khác giữ nguyên, nên ghi danh cũ phủ mọi đợt sau | `emTrongDot`, `COT_KET_THUC` (`classes/baoCaoPh.ts`), `ngayKetThucHoc` (`students/tamDung.ts`): ngày hết lấy từ lần Kết thúc học, dùng chung với `quangThucHoc` |
| 2 Tuyến ghi "Lần xử lý đã đóng" | Đã sửa | Bước Sửa vi phạm chỉ được coi là đang mở khi lần xử lý còn sống; Head từ chối thì lần đó đóng mà việc của GV vẫn mở | `dungViPham` (`yThuc/tuyen.ts`) |
| 3 Hộp chọn bước ghi tên Head khi HV chưa có TVV | Đã sửa | `nguoiBuoc` lấy người giữ theo luật, hết TVV thì lùi về Head | `yThuc/chonBuocSos.ts`: "Chưa có TVV", "TVV đã nghỉ", hoặc "Lead TVV" khi chi nhánh có Lead |
| 4 "Xếp lịch MTn" ghi lớp cũ | Đã hết từ Đợt 39a-3 | (đã sửa ở `SQL_MOC`) | Không sửa. Phép `D46-2` xanh |
| 5 Đang theo dõi lệch với khung việc | Đã sửa hai chỗ, hai chỗ không cần sửa | Xem bảng dưới | `worklist/giaoViec.ts`, `yThuc/tuyen.ts`, `yThuc/sosCha.ts` |
| 6 PA chờ duyệt Kết thúc mà GV xác nhận chạy tiếp | Đã hết từ Đợt 42a-2 | (đã có `rutTheKetThuc`) | Không sửa. Phép `42a2-k1`, `42a2-k2` xanh, có nhật ký và Hoàn tác |

### Ý 5, từng chỗ
| Chỗ lệch | Kết quả |
|---|---|
| Xử lý vi phạm, Đã thực hiện: khung có Head, GV bộ môn, GVCN, tab không | Đã hết từ Đợt 42a-2 (`42a2-8a`, `42a2-8b`) |
| Người giữ một bước SOS còn tên ở khung | Giữ: đúng luật N494, Đợt 39d (T1-4). Tab không thêm dòng vì việc đã ở "Của tôi" |
| GV lớp mới ở Trao đổi với PH của Chuyển lớp: khung có, tab không | Đã sửa, cả GV lớp cũ. GV lớp cũ hết quyền xem HV (30 ngày, N48) thì không có dòng |
| Bỏ theo dõi cả tuyến ở tab mà khung còn ghi tên | Đã sửa cho mọi việc trong tuyến. Thêm lại ở khung thì tab cũng hiện lại |

## Bản chép dữ liệu thật
- **Ý 1:** 330 cặp lớp × đợt. Chỉ HV #300 và #467 rời báo cáo tháng 12 của lớp cũ, không HV nào khác đổi. Phần viết báo cáo phải làm 497 → 494 (ba GV hết nợ HV #467). 138 ghi danh "đã xong" trống ngày hết, trong đó 4 của HV đang học (#300, #388, #467, #619); phần còn lại chủ yếu là HV đã kết thúc.
- **Ý 5:** 82 người, 3.195 dòng ở Đang theo dõi. Một GV thêm đúng một dòng, không ai mất dòng. Tổng thời gian 24,1 → 24,5 giây cho 82 người. Chưa ai từng bấm bỏ theo dõi cả tuyến (0 dòng).
- **Ý 6:** 5 Case có PA cùng loại chờ xác nhận. Ba Case ra thẻ chờ Head: xác nhận xong thẻ tự rút, Head không duyệt được nữa, PA vẫn chạy, không HV nào khác đổi. Hai Case còn lại do Quản trị giữ nên khép thẳng, không ra thẻ.

## Tốc độ
Danh sách báo cáo: không thêm câu. Đang theo dõi: không thêm câu khi không có việc Chuyển lớp; người chỉ là GV lớp cũ hoặc lớp mới của HV thì thêm một lượt đọc quyền cho cả danh sách. Khung việc chính SOS: thêm một câu. Thêm người theo dõi việc chính SOS: trần 34 → 36 câu. `/my-work` không đụng.

## [XM]
1. **Ý 1:** không ghi ngày hết lúc Học lại sang lớp khác, vì ngày đó mở quyền xem HV 30 ngày cho GV lớp cũ (`roiLopCua`), tức là đổi quyền. Sửa ở chỗ đọc đã đủ cho cả dữ liệu cũ và mới. Có muốn GV lớp cũ xem HV học lại như HV chuyển lớp không?
2. **Ý 5:** người đã bỏ theo dõi cả tuyến vẫn nhận tin về tuyến đó, giữ như trước theo kế hoạch. Có nên thôi gửi không?
3. **Ý 5:** GV lớp cũ hết quyền xem HV vẫn có tên ở ô Theo dõi của Trao đổi với PH mà không có dòng ở tab. Muốn hết hẳn thì phải bỏ GV đó khỏi người theo dõi, tức là đổi người nhận tin.
4. **Ý 6:** thẻ chỉ tự rút khi quy chế mới cùng loại PA (đúng nút "Xác nhận, chạy tiếp"). Có sẵn từ 42a-2.

## Giới hạn đã biết
- HV Kết thúc học, học lại chính lớp đó, kết thúc lần nữa rồi sang lớp khác: ngày hết lấy lần kết thúc đầu. Dữ liệu hiện không có ca nào.
- `ponytail:` ở `BO_TUYEN_SQL`: quét cả bảng `tuyen_bo_theo_doi`, thêm chỉ mục khi bảng quá vài nghìn dòng.
- Bản tiếng Anh của "Chưa có TVV", "Lead TVV", "TVV đã nghỉ" ở hộp chọn bước cần sửa `KhoiChonBuoc.tsx`: đã nhắn 60b, chưa có trả lời.

## Để bấm thử cuối
1. Head: báo cáo tháng của HV học lại sang lớp khác chỉ có ở lớp mới; tháng trước đó vẫn ở lớp cũ.
2. Head từ chối đề xuất xử lý, rồi trả lại một vi phạm: Tuyến ghi "Sửa vi phạm" đang mở, tên GV ghi.
3. GVCN mở hộp chọn bước SOS của HV chưa có TVV: dòng TVV báo PH ghi "Chưa có TVV".
4. GV lớp mới: HV vừa chuyển đến có dòng Trao đổi với PH ở Đang theo dõi, bấm mở được.
5. GV bộ môn bỏ theo dõi cả tuyến SOS: Head mở việc chính và việc con thấy hết tên; thêm lại ở ô Theo dõi thì GV thấy lại dòng.
6. GV gửi xin Kết thúc PA rồi "Xác nhận, chạy tiếp" ở MT sau: thẻ rời Chờ duyệt; Hoàn tác thì thẻ về.

## Đã kiểm
`prDot60a` (3 phép), `33c-1`, `33c-7` đỏ trước khi sửa. `33c-8` viết cùng lúc với mã, phần quyền bỏ ra thì đỏ (có dòng mà mở 403). Các tệp phép kiểm liên quan, `tocDo`, `tsc` hai phía: xem mô tả PR. `kiem-tran-chu`, `kiem-o-soan` không chạy được trên máy (thiếu gói `playwright`, cả ở thư mục chính); đợt này không đổi tệp web. `/code-review high`: ba lỗi, đã sửa cả. `/ponytail-review`: không có gì để cắt.
