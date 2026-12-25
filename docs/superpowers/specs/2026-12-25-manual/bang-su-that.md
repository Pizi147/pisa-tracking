# Bảng sự thật cho năm cuốn MANUAL

Kiểm bằng mã và màn ở `4cf93f54b` (web chạy từ 02:22 ngày 25/12/2026), dữ liệu demo, ngày demo 14/09/2026. Cột "Bấm lại" = bấm thật trên web đó và chữ báo hiện ra.
Đường tệp tính từ `web/src/modules/`, trừ khi ghi đủ.

## MANUAL - GV

**Việc của GV**

| Việc | Khi nào có | Hạn | Ai làm tiếp |
|---|---|---|---|
| Nhập điểm | Thứ Hai tuần Test | Thứ Tư tuần sau | HV dưới kỳ vọng: bạn có việc Case |
| Chấm Speaking chung | Thứ Hai tuần Test, cho mọi GV Speaking | Thứ Tư tuần sau | GV Speaking của lớp xác nhận Case |
| Xác nhận Case | Progress Test có môn dưới 70 % | 5 ngày | PA Bổ trợ chạy, bạn ghi kết quả |
| Mô tả Case | Mock Test dưới kỳ vọng, bài chưa có nhận xét | 5 ngày, SOS 3: 3 ngày | Bạn xác nhận PA |
| Xác nhận PA | Case có PA theo quy chế | Cùng hạn Case | Bạn ghi kết quả PA |
| Chọn PA | Mock Test mới vẫn SOS, PA cũ còn chạy | Cùng hạn Case | Chọn Giữ: Head duyệt |
| Nhận Case | HV chuyển vào lớp bạn, GV cũ ghi xong kỳ cuối | 5 ngày, SOS 3: 3 ngày | Bạn ghi kết quả PA |
| Thêm PA | Case đang mở chưa có PA | 5 ngày, gấp: 3 ngày | PA cần duyệt: Head |
| Kết quả PA | 2 tuần một lần | Hết thứ Năm | Kỳ cuối đạt: hoàn thành Case |
| Mini Test | PA Bổ trợ miễn phí dạy xong | 2 ngày sau ngày Mini Test | Từ 70 %: Case tự hoàn thành |
| Vi phạm bị trả lại | TVV trả lại vi phạm bạn ghi | 3 ngày | TVV trao đổi với PH |
| Bàn giao chuyển lớp | HV có quyết định chuyển lớp | Chủ nhật trước tuần HV vào lớp | GVCN xác nhận |
| Bàn giao đổi GV | Head đổi GV dạy lớp | 5 ngày. Đổi từ tuần sau: Chủ nhật trước tuần đổi | GV mới nhận tin |
| Báo cáo PH | Đợt báo cáo mở | Ghi ở dòng việc | Admin xuất, gửi PH |

| Việc | Mở ở | Nút phải bấm | Xong khi | Nếu nhầm | Chỗ trong mã | Bấm lại |
|---|---|---|---|---|---|---|
| Nhập điểm | Công việc › Chấm bài | Vắng → … · Nhận xét · Lưu · bài tiếp › | mọi HV có điểm hoặc đã ghi vắng. | bấm lại ô để sửa. Ghi vắng nhầm thì chọn **Bỏ vắng**. | `cham/MotKyNang.tsx` `cham/LuoiFT.tsx` `fasttrack/NutVangNoi.tsx` | ✓ "Đã lưu" |
| Chấm Speaking chung | Công việc › Chấm bài › Speaking chấm chung | Người chấm · Nhận xét · Lưu · bài tiếp › | ô có band. Ai trong nhóm chấm cũng được. | bấm lại ô để sửa. | `fasttrack/ODiemLon.tsx` `cham/MotKyNang.tsx` | ✓ "Đã lưu 1 bài · còn 9 HV" |
| Xác nhận Case | Công việc › Case & phương án | Nhóm nguyên nhân · Mô tả · Sửa · Xác nhận Case | Case có nguyên nhân và mô tả. | bấm **Hoàn tác** ngay sau khi lưu. | `cases/CasePanel.tsx` | ✓ lưu được |
| Mô tả Case | Công việc › Case & phương án | Mô tả · HV tiếp › | mọi HV trong việc có dấu ✓. | bấm vào đoạn mô tả để sửa. | `cases/CasePanel.tsx` `cases/TaiCho.tsx` | ✓ chữ tự lưu |
| Xác nhận Case Speaking có người chấm chéo | Công việc › Case & phương án | Dùng nhận xét này · Mô tả · Xác nhận với mô tả này | thấy **Đã xác nhận Case**. | bấm **Hoàn tác**. | `cases/TaiCho.tsx` | ✓ "Đã xác nhận Case · Hoàn tác" |
| Xác nhận PA | Công việc › Case & phương án | Nội dung · Bắt đầu · Xác nhận PA | PA chuyển sang đang chạy. | bấm **Hoàn tác**, PA về chờ xác nhận. | `cases/FormPa.tsx` | ✓ lưu được |
| Chọn PA | Công việc › Case & phương án | Chạy thêm · Thay · Giữ · Nội dung · Bắt đầu · Xác nhận | đã chọn một trong ba cách. **Giữ** thì chờ Head trong 3 ngày. | bấm **Hoàn tác**. | `yThuc/KhoiChonPa.tsx` `server/src/cases/chonPa.ts` | ✓ "Đã thay · Hoàn tác" |
| Nhận Case từ GV cũ | Công việc › Case & phương án | Tiếp tục · Dừng hẳn… | thấy **Đã nhận Case**. | bấm **Hoàn tác**. | `cases/BanGiaoCase.tsx` | ✓ "Đã nhận Case" |
| Thêm PA | Công việc › Case & phương án | Loại PA · cần Head duyệt · Nội dung · Bắt đầu · Thêm PA | Case có ít nhất một PA. | bấm **Hoàn tác**. | `cases/FormPa.tsx` | ✓ lưu được |
| Ghi kết quả PA | Công việc › Case & phương án | Tiến triển (2 tuần) · Nhận xét · Giữ nguyên · Điều chỉnh · Lưu · Lưu nháp | đã bấm **Lưu**. Bản nháp chưa tính. | mở lại PA, bấm **Sửa kết quả**. | `cases/CapNhatTuan.tsx` | ✓ lưu được |
| Ghi kết quả cuối và Mini Test | Công việc › Case & phương án | Tiến triển · Nhận xét · Lưu kết quả cuối | có điểm Mini Test. Từ 70 % Case tự hoàn thành, dưới 70 % Case vẫn mở. | bấm **Sửa kết quả** ở PA. | `cases/CapNhatTuan.tsx` | ✓ "Đã lưu kết quả · đã hoàn thành Case" |
| Tạo Case | Hồ sơ HV › + Task › Case | Nhóm nguyên nhân · Mức độ · Tên Case · Tạo Case · Thêm PA | thấy **Đã lưu Case**. | mở Case, bấm **Đề nghị Head xoá Case**. | `cases/QuickReport.tsx` | ✓ lưu được |
| Xem Case của HV | Hồ sơ HV › Học thuật | + Case · Gập · Hoàn thành Case | mở đúng Case cần xem. |  | `cases/ThaoTacCase.tsx` | ✓ mở, gập được |
| Hoàn thành Case | Hồ sơ HV › Học thuật › Case › Hoàn thành Case | Vì sao kết luận vậy · Hoàn thành Case | phần Kết luận có dấu ✓. | bấm **Mở lại** ở phần Kết luận. | `cases/CasePanel.tsx` | ✓ Case xong, có Mở lại và Đề nghị Head xoá Case |
| HV bạn còn bổ trợ sau khi lên lớp | Tên bạn › Hồ sơ giáo viên › HV đang bổ trợ |  | đã ghi Mini Test, HV rời danh sách. |  | `giaoVien/HoSoGiaoVienPage.tsx` | ✓ bấm tên mở đúng Case, PA |
| Ghi vi phạm | Hồ sơ HV › + Task › Vi phạm / Nhắc nhở | Vi phạm · Nhóm · Môn · Ngày · Lưu vi phạm | GVCN có việc xử lý vi phạm. | xem Sửa vi phạm đã ghi. | `yThuc/RecordViolationPanel.tsx` | ✓ lưu được |
| Ghi nhắc nhở | Hồ sơ HV › + Task › Vi phạm / Nhắc nhở | Chỉ nhắc nhở · Nhóm · Lưu nhắc nhở | sau 3 ngày TVV có việc báo PH. Các nhắc nhở gần nhau được gộp. | xem Sửa vi phạm đã ghi. | `yThuc/RecordViolationPanel.tsx` `server/src/yThuc/nhacNho.ts` | ✓ lưu được |
| Sửa vi phạm, nhắc nhở đã ghi | Hồ sơ HV › Ý thức & Phối hợp | Sửa · Vi phạm · Chỉ nhắc nhở · Xoá | dòng vi phạm hiện nội dung đúng. | bấm **Hoàn tác** sau khi xoá. | `yThuc/panelYThuc.tsx` `server/src/yThuc/access.ts` | ✓ hộp sửa mở đúng, có nút chuyển loại và Xoá vi phạm; chưa bấm lưu |
| Vi phạm bị trả lại | Công việc › Ý thức & phối hợp | Sửa rồi gửi lại · Giữ nguyên · Xoá vi phạm · Gửi lại · Gửi trả lời | TVV nhận tin. | bấm **Hoàn tác** ngay sau khi gửi. | `congViec/PanelTraLai.tsx` | ✓ gửi lại được |
| Gửi tình hình học tập cho TVV | Hồ sơ HV › + Task › Tình hình học tập | Gửi TVV | TVV có việc trong 5 ngày. Kết quả về chuông của bạn. |  | `yThuc/TinhHinh.tsx` | ✓ gửi được |
| Bàn giao chuyển lớp: phần môn | Công việc › Hồ sơ & lộ trình |  | mọi HV có câu môn của bạn. | bấm lại ô để sửa. | `classes/BanGiaoPanel.tsx` | ✓ tự lưu |
| Bàn giao đổi GV | Công việc › Hồ sơ & lộ trình | Xác nhận bàn giao | GV mới nhận tin. Bạn còn xem lớp cũ 30 ngày. | trước khi xác nhận, bấm lại ô để sửa. | `classes/BanGiaoGvPanel.tsx` | ✓ xác nhận được |
| Viết Báo cáo PH | Công việc › Vận hành | Lưu · HV tiếp › | mọi HV đủ phần của bạn. | bấm lại mức khác rồi lưu. | `classes/TabBaoCaoPh.tsx` | ✓ lưu được |
| Đề xuất sửa thông tin HV | Hồ sơ HV › Đề xuất sửa thông tin… | Lý do · Gửi Head | Head duyệt thì thông tin mới đổi. | rút đề xuất ở **Yêu cầu của tôi**. | `duyet/DeXuatSuaPanel.tsx` | ✓ gửi được |
| Theo dõi yêu cầu đã gửi | Công việc › Yêu cầu của tôi | Yêu cầu của tôi · Mở › | không còn yêu cầu bị từ chối cần làm lại. |  | `duyet/TheYeuCau.tsx` | ✓ Mở › vào đúng chỗ |
| Lịch Test và bài quá hạn chấm | Test › Lịch Test tuần | Nhập điểm · Lịch thi thật › | mục Quá hạn chấm trống. |  | `cham/LuoiThuong.tsx` | ✓ Nhập điểm mở đúng lớp |
| Lịch thi thật | Học viên & Lớp › Lịch thi | Lịch thi · + Ghi chú | HV có ngày thi. Bấm **Xuất Excel** để lấy danh sách đang lọc. |  | `students/StudentsPage.tsx` | ✓ bấm Chưa có lịch mở ô Lịch thi, Nơi thi; chưa bấm Lưu |
| Xem số của bạn | Tên bạn › Hồ sơ giáo viên | Việc & Case | thấy danh sách sau mỗi con số. |  | `giaoVien/HoSoGiaoVienPage.tsx` | ✓ chỉ xem |

### Phần của GVCN

**Việc của GVCN**

| Việc | Khi nào có | Hạn | Ai làm tiếp |
|---|---|---|---|
| Xử lý vi phạm | GV, Head hoặc CX ghi vi phạm cho HV lớp bạn | 3 ngày | TVV trao đổi với PH. Khác bậc kế tiếp: Head duyệt trước |
| Lần xử lý bị trả lại | TVV trả lại kèm lý do | 3 ngày | TVV trao đổi với PH |
| Tình hình học tập | TVV hoặc Head hỏi về HV | 3 ngày | Người hỏi nhận tin |
| Phối hợp SOS: chọn bước | HV mới lên SOS sau Mock Test | Hết ngày hôm sau. Quá hạn web mở đủ bước | TVV trao đổi với PH. SOS 3 có thêm họp: BPXL, GĐCN |
| GVCN meeting với HV | Tuyến SOS có bước này | Ghi ở dòng việc | Không ai, các bước chạy cùng lúc |
| Xác nhận cấp bậc vi phạm HV cũ | HV học ở trung tâm từ trước khi có web | 7 ngày | Bậc sau tính tiếp từ bậc này |
| Nhập điểm MT cũ | Mock Test đã qua từ 2 tuần còn ô trống | Không có hạn | HV dưới kỳ vọng: GV có việc Case |
| Bàn giao chuyển lớp | HV có quyết định chuyển lớp | Chủ nhật trước tuần HV vào lớp | GVCN lớp mới đọc bàn giao |
| Báo cáo PH phần Chung | Đợt báo cáo mở | Ghi ở dòng việc | Admin xuất, gửi PH |

| Việc | Mở ở | Nút phải bấm | Xong khi | Nếu nhầm | Chỗ trong mã | Bấm lại |
|---|---|---|---|---|---|---|
| Quyết định với vi phạm | Công việc › Ý thức & phối hợp | Chỉ ghi nhận · Xử lý vi phạm | đã ghi nhận hoặc đã lưu xử lý. | bấm **Hoàn tác** ngay sau khi bấm. | `yThuc/XacNhanXuLyPanel.tsx` `server/src/yThuc/xuLy.ts` | ✓ Chỉ ghi nhận và Xử lý vi phạm chạy được |
| Xử lý ở bậc kế tiếp | Công việc › Ý thức & phối hợp › Xử lý vi phạm | Mô tả cho TVV · Lưu xử lý | TVV có việc báo PH trong 3 ngày. | bấm **Hoàn tác**. Về sau xem Sửa, thu hồi lần xử lý. | `yThuc/XacNhanXuLyPanel.tsx` | ✓ lưu được |
| Xử lý ở bậc khác | Công việc › Ý thức & phối hợp › Xử lý vi phạm | Không nâng · Vượt bậc · Ngoài thang · Lý do · Gửi Head duyệt | Head duyệt trong 3 ngày, rồi TVV báo PH. | rút ở **Yêu cầu của tôi** khi Head chưa trả lời. | `yThuc/XacNhanXuLyPanel.tsx` | ✓ RP 1.2 gửi được; WL1 đòi thêm tệp |
| Sửa, thu hồi lần xử lý | Hồ sơ HV › Ý thức & Phối hợp › bấm dòng ở Lịch sử vi phạm | Bỏ · Thêm vi phạm · Thu hồi… · + Tệp | thấy **Đã thu hồi** hoặc danh sách vi phạm đúng. | bấm **Khôi phục**. | `yThuc/XuLyDaXong.tsx` | ✓ "Đã thu hồi WL1 · Hoàn tác", có Khôi phục |
| Xác nhận cấp bậc vi phạm HV cũ | Công việc › Ý thức & phối hợp | Không · Lưu | mọi HV có bậc. | ở hồ sơ HV, mục Cấp bậc bấm **Sửa**, Head duyệt. | `yThuc/KhaiBacPanel.tsx` | ✓ lưu được |
| Trả lời tình hình học tập | Công việc › Ý thức & phối hợp | Chưa hoàn thành | người hỏi nhận tin. | bấm lại dấu tròn để mở lại việc. | `yThuc/TinhHinh.tsx` `congViec/PanelViec.tsx` | ✓ hoàn thành được |
| Chọn bước phối hợp SOS | Công việc › Ý thức & phối hợp | Mở tuyến | các bước còn tích chạy ngay. | bấm **Hoàn tác**. | `yThuc/KhoiChonBuoc.tsx` `server/src/yThuc/chonBuocSos.ts` | ✓ mở tuyến được |
| Meeting với HV | Công việc › Ý thức & phối hợp › Phối hợp SOS › GVCN meeting với HV | Chưa hoàn thành · Hoàn thành · Quay lại việc chính | thấy **Hoàn thành**. TVV, BPXL, GĐCN tự làm bước của mình. | bấm **Hoàn tác**, hoặc bấm lại dấu tròn. | `congViec/PanelViec.tsx` `server/src/yThuc/phoiHop.ts` | ✓ "Hoàn thành · GVCN meeting với HV · Hoàn tác" |
| Nhập điểm MT cũ | Công việc › Hồ sơ & lộ trình |  | lượt MT hết ô trống. | bấm lại ô để sửa. | `cham/PanelNhapDiemLop.tsx` | ✓ lưu được |
| Xuất Excel điểm Test | Test › Xuất Excel… | Xuất Excel | tệp tải về máy. |  | `classes/DauTrangLop.tsx` | ✓ tải tệp |
| Xác nhận bàn giao chuyển lớp | Công việc › Hồ sơ & lộ trình | Nhận xét · Xác nhận | mọi HV đã xác nhận. HV vẫn chuyển đúng tuần dù bàn giao trễ. | bấm **Mở lại** hoặc **Sửa**. | `classes/BanGiaoPanel.tsx` | ✓ xác nhận được |
| Đề xuất chuyển lớp | Hồ sơ HV › ⋯ › Đề xuất chuyển lớp… | Lớp chuyển đến · Từ tuần · Lý do · Gửi đề xuất | Head trả lời trong 3 ngày. | rút ở **Yêu cầu của tôi**. | `students/ChuyenLopPanel.tsx` | ✓ gửi được |
| Sửa thông tin HV | Hồ sơ HV › ⋯ › Sửa thông tin | TVV · Dự kiến thi · Lưu | hồ sơ hiện thông tin đúng. | xem **⋯ › Lịch sử** rồi sửa lại. | `students/StudentManagePanel.tsx` | ✓ lưu được |
| Tạm dừng, kết thúc học | Hồ sơ HV › ⋯ › Tạm dừng / Kết thúc học | Từ ngày · Lý do · Có thể quay lại học · Tạm dừng · Kết thúc học | HV vào Lưu trữ, việc của HV ẩn đi. | mở hồ sơ trong Lưu trữ, bấm **Quay lại học**. Lớp cũ đã kết thúc thì nhờ TVV hoặc Head. | `students/HopTamDungKetThuc.tsx` | ✓ tạm dừng được, có Quay lại học |
| Kết quả thi thật | Hồ sơ HV › ⋯ › Kết quả thi thật | Ngày thi · Không thi · Lưu điểm | TVV không phải nhập lại. | mở lại mục này để sửa. | `students/hoSo/KhungThiThat.tsx` | ✓ lưu được |
| Thêm học viên vào lớp | Hồ sơ lớp › ⋯ › + Học viên | Đọc nội dung đã dán · + Thêm dòng · Thêm học viên · Thêm và giao việc | thấy báo đã thêm học viên. | bấm **Hoàn tác** trong 10 giây. | `students/IntakePanel.tsx` | ✓ "Đã thêm 1 học viên, giao 1 việc · Hoàn tác" |
| Cuối khoá lớp thường | Hồ sơ lớp › ⋯ › Cuối khoá… | Nhận xét · Lưu nhận xét | thấy **Đã lưu nhận xét**. | gõ lại rồi lưu. | `classes/CuoiKhoaLop.tsx` | ✓ lưu được |

## MANUAL - TVV

**Việc của TVV**

| Việc | Khi nào có | Hạn | Ai làm tiếp |
|---|---|---|---|
| Trao đổi với PH: Vi phạm | GVCN xử lý vi phạm xong | 3 ngày | Không ai. Mức có **M** (Meeting): BPXL xếp lịch, GĐCN ghi kết quả |
| Trao đổi với PH: Nhắc nhở | GV ghi nhắc nhở được 3 ngày | 3 ngày | Không ai |
| Trao đổi với PH: Tình hình | GV gửi tình hình học tập của HV | 5 ngày | GV gửi nhận tin |
| Trao đổi với PH: Phối hợp SOS | GVCN mở tuyến SOS sau Mock Test | 5 ngày | GVCN, BPXL, GĐCN làm bước của mình cùng lúc |
| Trao đổi với PH: Meeting | Xử lý ở mức có Meeting | 5 ngày | BPXL xếp lịch, GĐCN ghi kết quả |
| Trao đổi với PH: Kết quả Progress, Final | HV lớp thường có môn chưa đạt | 5 ngày | Không ai |
| Trao đổi với PH: Chuyển lớp | HV có quyết định chuyển lớp | Chủ nhật trước tuần HV vào lớp | BPXL nhận thông tin HV |
| Bổ sung hồ sơ | HV thiếu ngày sinh, email, tuần bắt đầu LT hoặc Target | Không có hạn | Không ai |
| Thi thật: ghi kết quả | Hôm sau ngày thi của HV Fast Track | 14 ngày từ ngày thi | Bạn chọn bước tiếp |
| Thi thật: chọn bước tiếp | HV đã có đủ điểm thi thật | 7 ngày | Không ai |

| Việc | Mở ở | Nút phải bấm | Xong khi | Nếu nhầm | Chỗ trong mã | Bấm lại |
|---|---|---|---|---|---|---|
| Báo PH về vi phạm | Công việc › Ý thức & phối hợp | Kết quả / ghi chú · Chưa hoàn thành | việc có chữ **Hoàn thành**. | bấm **Hoàn tác**, hoặc bấm lại dấu tròn để mở lại việc. | `congViec/PanelBaoPhTvv.tsx` `server/src/yThuc/baoPhTvv.ts` | ✓ "Hoàn thành · Trao đổi với PH · Hoàn tác" |
| Báo PH về SOS | Công việc › Ý thức & phối hợp | Case & phương án · Kết quả / ghi chú · Chưa hoàn thành | bước TVV trong Tuyến có dấu ✓. Không phải chờ bước của người khác. | bấm **Hoàn tác**, hoặc bấm lại dấu tròn. | `congViec/PanelBaoPhTvv.tsx` `shared/domain/sos.ts` | ✓ "Hoàn thành · Trao đổi với PH · Hoàn tác" |
| Báo PH kết quả Progress, Final | Công việc › Ý thức & phối hợp | Thực trạng · Phương án hỗ trợ · Lưu ý · Kết quả / ghi chú · Chưa hoàn thành | việc có chữ **Hoàn thành**. | bấm **Hoàn tác**, hoặc bấm lại dấu tròn. | `congViec/PanelBaoPhTvv.tsx` `server/src/yThuc/phoiHop.ts` | ✓ "Hoàn thành · Trao đổi với PH · Hoàn tác" |
| Báo PH về chuyển lớp | Công việc › Ý thức & phối hợp | Kết quả / ghi chú · Chưa hoàn thành | PH biết trước khi HV vào lớp mới. | bấm **Hoàn tác**, hoặc bấm lại dấu tròn. | `congViec/PanelBaoPhTvv.tsx` `shared/domain/baoPhTvv.ts` | ✓ "Hoàn thành · Trao đổi với PH · Hoàn tác" |
| Báo PH về nhắc nhở, tình hình, Meeting | Công việc › Ý thức & phối hợp | Kết quả / ghi chú · Chưa hoàn thành | việc có chữ **Hoàn thành**. Tình hình: GV gửi nhận tin. | bấm **Hoàn tác**, hoặc bấm lại dấu tròn. | `congViec/PanelBaoPhTvv.tsx` `shared/domain/baoPhTvv.ts` | ✓ bấm với việc Meeting: "Hoàn thành · Trao đổi với PH · Hoàn tác"; nhắc nhở và tình hình dùng cùng panel |
| Trả lại vi phạm ghi sai | Công việc › Ý thức & phối hợp › Trao đổi với PH | Trả lại · Lý do trả lại · ⋯ › Trả lại cả lần xử lý | việc báo PH ghi **Chờ GV sửa**, hạn tạm dừng. | bấm **Rút** để lấy lại. | `yThuc/TraLai.tsx` `congViec/PanelBaoPhTvv.tsx` | ✓ "Đã trả lại cho … · Hoàn tác" |
| Bỏ việc không cần báo PH | Công việc › Ý thức & phối hợp › Trao đổi với PH › ⋯ › Bỏ việc… | Lý do · Bỏ việc này | việc rời danh sách. | bấm **Hoàn tác**. | `congViec/KhoiEmBaoPh.tsx` | ✓ "Đã bỏ việc này · Hoàn tác" |
| Hỏi GVCN tình hình học tập | Hồ sơ HV › + Task | Câu hỏi · Gửi GVCN | GVCN trả lời trong 3 ngày, câu trả lời về chuông của bạn. | bấm **Hoàn tác** ngay sau khi gửi. | `yThuc/TinhHinh.tsx` | ✓ "Đã gửi GVCN" |
| Bổ sung hồ sơ | Công việc › Hồ sơ & lộ trình | Thiếu · Thông tin khác · Lưu | mọi HV trong việc đủ thông tin. | bấm **Hoàn tác** sau khi lưu. | `students/StudentManagePanel.tsx` | ✓ "Đã lưu" |
| Xem hồ sơ HV | Học viên & Lớp › bấm tên HV | Liên hệ · Cần chú ý · Ý thức & Phối hợp | trả lời được PH: điểm, vi phạm, ai đang giúp HV. |  | `students/StudentDetailPage.tsx` `students/hoSo/NutLienHe.tsx` | ✓ chỉ xem |
| Sửa thông tin HV | Hồ sơ HV › ⋯ › Sửa thông tin | Dự kiến thi · Target · Lưu | thấy **Đã lưu**. Lượt MT chưa thi tự xếp lại theo lộ trình mới. | bấm **Hoàn tác**. Về sau xem **⋯ › Lịch sử** rồi sửa lại. | `students/StudentManagePanel.tsx` | ✓ "Đã lưu · Hoàn tác" |
| Chuyển lớp | Hồ sơ HV › ⋯ › Chuyển lớp… | Tuần bắt đầu · Lý do · Chuyển từ … | web mở hộp xác nhận. Làm tiếp việc kế bên dưới. | bấm **Đóng**, chưa có gì thay đổi. | `students/ChuyenLopPanel.tsx` | ✓ mở hộp "Chuyển lớp và giao 3 việc" |
| Xác nhận chuyển lớp | Hồ sơ HV › ⋯ › Chuyển lớp… › Chuyển từ … | Chỉ chuyển lớp · Chuyển và giao việc | hồ sơ HV ghi **Sắp chuyển**. | bấm **Hoàn tác**, hoặc **Huỷ quyết định** ở hồ sơ HV trước tuần chuyển. | `students/ChuyenLopPanel.tsx` | ✓ "Đã lưu quyết định chuyển lớp, giao 3 việc · Hoàn tác" |
| Tạm dừng, kết thúc học | Hồ sơ HV › ⋯ › Tạm dừng / Kết thúc học | Từ ngày · Lý do · Có thể quay lại học · Tạm dừng · Kết thúc học | HV vào Lưu trữ, việc của HV ẩn đi. | bấm **Hoàn tác**, hoặc cho HV quay lại học. | `students/HopTamDungKetThuc.tsx` | ✓ tạm dừng được, có Quay lại học |
| Cho HV quay lại học | Học viên & Lớp › Lưu trữ › Học viên đã lưu trữ › Quay lại học | Học tiếp · Lộ trình mới · Tuần bắt đầu LT · Quay lại học | HV có lại trong danh sách lớp. | bấm **Hoàn tác**. | `students/QuayLaiHoc.tsx` `server/src/permissions.ts` | ✓ "… quay lại học ở MB FT 101 · Học tiếp · Hoàn tác" |
| Chốt ngày thi | Học viên & Lớp › Lịch thi | Lịch thi · Chưa chốt ngày · Chưa có lịch · Chốt ngày · Đặt tháng | HV có ngày thi ở cột Lịch thi. | bấm lại vào ngày để sửa. | `students/HangLichThi.tsx` | ✓ "Đã lưu · Hoàn tác" |
| Ghi kết quả thi thật | Công việc › Hồ sơ & lộ trình | Ngày thi · Bước tiếp · Không thi · Lưu | thấy **Đã lưu kết quả thi thật**. | bấm **Hoàn tác**, hoặc mở **⋯ › Kết quả thi thật** ở hồ sơ HV. | `congViec/PanelSauThi.tsx` `students/hoSo/useThiThat.ts` | ✓ "Đã lưu kết quả thi thật · Hoàn tác" |
| Chọn bước tiếp sau thi | Công việc › Hồ sơ & lộ trình | Kết thúc · Học tiếp · Lộ trình mới · Lưu | thấy **Đã lưu**, việc rời danh sách. | mở lại việc trong **Đã hoàn thành**, bấm **Hoàn tác**. | `congViec/PanelSauThi.tsx` `students/hoSo/useThiThat.ts` | ✓ "Đã lưu · Học tiếp" |
| Xem HV của tôi | Công việc, khung bên phải | HV của tôi · Trạng thái | biết HV nào đang SOS, HV nào còn việc. |  | `congViec/HvCuaToi.tsx` | ✓ chỉ xem |
| Lọc HV cần theo dõi | Học viên & Lớp | Fast Track · Lớp thường · Đang SOS · Lịch thi · TVV · Bộ lọc thêm | số cạnh mỗi mục là số HV khớp. |  | `students/StudentsPage.tsx` | ✓ chỉ xem |
| Thêm học viên | Học viên & Lớp › + Thêm học viên | Đọc nội dung đã dán · Thêm học viên · Thêm và giao việc | HV có trong danh sách lớp. | bấm **Hoàn tác**. | `students/IntakePanel.tsx` | ✓ mở được hộp; lưu thử ở việc Thêm học viên của GVCN (cùng hộp) |
| Tạo lớp | Học viên & Lớp › + Lớp | Fast Track · Lớp thường · Số lớp · Tuần khai giảng · Tạo lớp | thấy **Đã tạo lớp**. Head phân công GV. | nhờ CX hoặc Head sửa ở **Thông tin lớp**. | `classes/ClassCreatePanel.tsx` | ✓ "Đã tạo lớp MB FT 199" |
| Xuất Excel danh sách HV | Học viên & Lớp › Xuất Excel | Danh sách · Báo cáo PH · Xuất … HV | tệp tải về máy. |  | `students/NganXuatDs.tsx` | ✓ "Đã xuất 26 học viên" |
| Lấy Báo cáo PH của lớp | Hồ sơ lớp › Báo cáo | Báo cáo · Báo cáo tháng/tuần · Ghi điểm · Xuất Excel lớp · Xuất PDF lớp · Excel · PDF | tệp tải về máy. Ô có dấu – là GV chưa viết. |  | `classes/TabBaoCaoPh.tsx` | ✓ tải tệp |

### Phần của Lead TVV

**Việc của Lead TVV**

| Việc | Khi nào có | Hạn | Ai làm tiếp |
|---|---|---|---|
| Trao đổi với PH của HV chưa có TVV | HV chưa gắn TVV mà có việc báo PH | Như việc của TVV | Không ai |
| Bổ sung hồ sơ · chưa có TVV | HV chưa gắn TVV | Không có hạn | TVV được chọn nhận các việc sau |
| Theo dõi việc của TVV | Việc báo PH quá hạn 7 ngày: tin ở chuông | Trong ngày | TVV làm, hoặc người bạn giao lại |

| Việc | Mở ở | Nút phải bấm | Xong khi | Nếu nhầm | Chỗ trong mã | Bấm lại |
|---|---|---|---|---|---|---|
| Xem việc của từng TVV | Công việc | Của TVV · Tất cả · Chọn TVV | biết ai đang nhiều việc, việc nào quá hạn. |  | `congViec/HoTroHocVienTab.tsx` | ✓ chỉ xem |
| Giao lại việc cho TVV khác | Công việc › Ý thức & phối hợp › Trao đổi với PH | Phụ trách · Giao | thấy **Đã giao cho …**. Người mới có việc, người cũ hết việc. | bấm **Hoàn tác**, hoặc **Về mặc định** để trả về TVV của HV. | `congViec/KhoiGiaoViec.tsx` | ✓ "Đã giao cho … · Hoàn tác" |
| Gắn TVV cho HV | Hồ sơ HV › ⋯ › Sửa thông tin | TVV · ✕ · Lưu | tên TVV hiện ở đầu hồ sơ HV. | bấm **Hoàn tác**. | `students/StudentManagePanel.tsx` | ✓ "Đã lưu · Hoàn tác" |

### Phần của CX

**Việc của CX**

| Việc | Khi nào có | Hạn | Ai làm tiếp |
|---|---|---|---|
| Xem HV cần chú ý | Mỗi sáng ở **Tổng quan** | Trong ngày | GVCN, TVV của HV |
| Ghi vi phạm, nhắc nhở | CX thấy HV vi phạm | Ngay khi thấy | GVCN xử lý. Nhắc nhở: TVV báo PH |
| Xem số theo kỳ | Khi làm báo cáo | Theo kỳ báo cáo | Không ai |
| Xuất số buổi tutor | Cuối tháng | Theo kỳ lương | Không ai |
| Kết thúc lớp | Lớp học xong, HV đã có hướng tiếp | Không có hạn | Không ai |

| Việc | Mở ở | Nút phải bấm | Xong khi | Nếu nhầm | Chỗ trong mã | Bấm lại |
|---|---|---|---|---|---|---|
| Xem Tổng quan | Tổng quan | Chưa chốt bước tiếp · Xem hết › · Tình hình | biết HV nào cần gọi trong ngày. |  | `worklist/TongQuanVai.tsx` | ✓ mở đúng danh sách đã lọc |
| Ghi vi phạm, nhắc nhở | Hồ sơ HV › + Task › Vi phạm / Nhắc nhở | Vi phạm · Chỉ nhắc nhở · Nhóm · Môn · Ngày · Lưu vi phạm | thấy **Đã ghi vi phạm cho …**. GVCN có việc xử lý. | bấm **Hoàn tác**. | `yThuc/RecordViolationPanel.tsx` | ✓ "Đã ghi vi phạm … · Hoàn tác" |
| Xem Phân tích | Phân tích | Xuất Excel | có số theo đúng khoảng tuần. |  | `phanTich/PhanTich.tsx` `phanTich/BoChonThoiGian.tsx` | ✓ chỉ xem |
| Xem tutor, xuất số buổi | Tutor | Cần chú ý · Xuất số buổi · Xuất Excel | tệp tải về máy. |  | `tutor/TutorPage.tsx` `tutor/HopTutor.tsx` | ✓ "Đã xuất 6 người dạy · 8 buổi" |
| Kết thúc lớp | Hồ sơ lớp › ⋯ › Kết thúc lớp | Kết thúc lớp | lớp nằm trong Lưu trữ. | mở **Lưu trữ**, bấm **Mở lại** ở dòng lớp. | `classes/XoaKetThucLopPanel.tsx` | ✓ "Đã kết thúc lớp MB FOU 15 · Hoàn tác" |

## MANUAL - HEAD

**Việc của Head**

| Việc | Khi nào có | Hạn | Ai làm tiếp |
|---|---|---|---|
| Duyệt đề xuất PA, không cần theo dõi Case, sửa thông tin, chuyển lớp, xin xoá | GV gửi | 3 ngày | Quá hạn: web làm theo người gửi |
| Duyệt mức xử lý vi phạm | GVCN chọn mức khác bậc kế tiếp | 3 ngày | Duyệt xong: TVV trao đổi với PH |
| Trả lời xin ý kiến | GV hỏi về Case, PA | 3 ngày. Web không tự trả lời | GV làm theo câu trả lời |
| Duyệt dời lịch Test lần 2 | GV xin dời thêm lần nữa | Ngày ghi ở thẻ. Web không tự duyệt | GV chấm theo lịch mới |
| Chốt lộ trình lớp thường | Lớp sắp hết khoá | Thứ Năm tuần trước Final | GVCN bàn giao, TVV báo PH, BPXL xếp lớp |
| Xét kỳ vọng HV lên Fast Track | HV có điểm MT0 từ 3 kỹ năng | Không có hạn | Không đạt: web tạo Case cho từng kỹ năng |
| Xếp lại lịch MT | MT trùng tuần, hoặc HV vắng hết tuần trống | Không có hạn | GV chấm theo tuần mới |
| Phân công GV | Lớp hiện **Thiếu GV** | Trước khi lớp học | GV cũ bàn giao, BPXL nhận thông tin |
| Báo cáo PH quá hạn | Đợt báo cáo trễ hơn 7 ngày | Trong ngày | GV viết phần còn thiếu |
| Trao đổi với PH của HV chưa có TVV | Chi nhánh không có Lead TVV | Như việc của TVV | Không ai |

| Việc | Mở ở | Nút phải bấm | Xong khi | Nếu nhầm | Chỗ trong mã | Bấm lại |
|---|---|---|---|---|---|---|
| Xem Tổng quan | Tổng quan | Người quá hạn · Chờ duyệt · HV SOS cần chú ý · Lớp cần chú ý | biết hôm nay cần nhắc ai, lớp nào. |  | `worklist/TongQuanVai.tsx` `worklist/TongQuanV5.tsx` | ✓ mở hồ sơ GV |
| Xem việc của từng người | Công việc | Của GV · Tất cả · Chọn người | biết ai đang nhiều việc, việc nào quá hạn. |  | `congViec/HoTroHocVienTab.tsx` | ✓ mở "Công việc của Phan Mai" |
| Duyệt yêu cầu | Công việc › Chờ duyệt | Đề xuất · Quá hạn · Duyệt | thấy **Đã duyệt**, người gửi nhận tin. | bấm **Hoàn tác**. Về sau xem ở **Đã xử lý · 30 ngày**. | `duyet/DsDuyet.tsx` `duyet/TheYeuCau.tsx` `server/src/duyet/yeuCau.ts` | ✓ "Đã duyệt … · Hoàn tác" |
| Từ chối yêu cầu | Công việc › Chờ duyệt | Từ chối · Lý do từ chối · Gửi từ chối | người gửi nhận lý do. | bấm **Hoàn tác**. | `duyet/TheYeuCau.tsx` | ✓ "Đã từ chối, người gửi nhận lý do" |
| Trả lời xin ý kiến | Công việc › Chờ duyệt › Trả lời | Câu hỏi · + Thêm PA · Câu trả lời cho giáo viên · Gửi trả lời | GV nhận câu trả lời. | nhắn GV, rồi sửa PA trong Case. | `duyet/TheYeuCau.tsx` | ✓ "Đã trả lời, giáo viên nhận câu trả lời" |
| Duyệt mức xử lý vi phạm | Công việc › Chờ duyệt › Ý thức | Duyệt · Từ chối | Duyệt: TVV nhận việc báo PH. Từ chối: GVCN chọn lại mức. | bấm **Hoàn tác**. | `yThuc/KhoiDuyetYThuc.tsx` | ✓ "Đã duyệt: Không nâng · RP 1.1 · Hoàn tác" |
| Chốt lộ trình cả lớp | Công việc › Hồ sơ & lộ trình › Chốt lộ trình | Bước tiếp · Lớp mới · Lưu nháp · Chốt … HV | web mở hộp xác nhận. Làm tiếp việc kế bên dưới. | chưa bấm Chốt thì chưa có gì thay đổi. | `classes/CuoiKhoaLop.tsx` | ✓ mở hộp xác nhận |
| Xác nhận chốt lộ trình | Chốt lộ trình › Chốt … HV | Chỉ chốt · Chốt và giao việc | thấy **Đã chốt**. GVCN, TVV, BPXL có việc. | bấm **Hoàn tác**. | `classes/CuoiKhoaLop.tsx` | ✓ "Đã chốt 3 HV, giao 3 việc · Hoàn tác" |
| Đổi hướng đã chốt | Hồ sơ lớp › ⋯ › Cuối khoá… | Sửa · Bước tiếp · Lý do · Lưu nháp · Chốt | đầu trang đủ số HV đã chốt. | bấm **Hoàn tác**, hoặc bấm **Sửa** để chọn lại. | `classes/CuoiKhoaLop.tsx` | ✓ "Đã chốt 1 HV · Hoàn tác" |
| Xét kỳ vọng HV lên Fast Track | Hồ sơ lớp Fast Track › Kết quả đầu ra | Đạt · Không đạt · Trung tâm · Không đạt · Học viên · Phương án · Lưu | thấy **Đã lưu**. Không đạt thì HV có Case và tutor. | bấm **Hoàn tác**. | `congViec/PanelXetKyVong.tsx` | ✗ chưa lưu được trong dữ liệu giả: web báo "Chờ MT0: cần ít nhất 3 kỹ năng có điểm." |
| Phân công GV | Học viên & Lớp › Phân công GV | Thiếu GV · Bỏ trống (Chưa có) | dòng lớp ghi **Nháp**. Bấm **Lưu** ở cuối dòng. | bấm **Huỷ sửa** ở cuối dòng. | `classes/TeacherAssignPanel.tsx` `students/phanCongGv/OGv.tsx` | ✓ mở hộp xác nhận |
| Xác nhận phân công | Phân công GV › Lưu | Giao việc · Hiệu lực · Lưu và giao việc | thấy **Đã lưu phân công**. GV cũ có việc bàn giao. | bấm **Hoàn tác**. | `classes/HopLuuPhanCong.tsx` | ✓ "Đã lưu phân công MB FT 101 · tạo 1 việc bàn giao · Hoàn tác" |
| Xem hồ sơ GV | Tổng quan › bấm tên GV | Việc của … · Bài quá hạn · Sửa · Kỹ năng | biết GV vướng ở lớp nào. |  | `giaoVien/HoSoGiaoVienPage.tsx` | ✓ mở Công việc của GV |
| Đổi người phụ trách Case | Hồ sơ HV › mở Case | Phụ trách · ✕ · ⋯ › Xoá Case | thấy **Đã đổi**. GV nhận Case thấy tin ở chuông. | bấm **Hoàn tác**. Case đã xoá thì khôi phục trong **Lưu trữ › Đã xoá**. | `cases/DoiNguoiPhuTrach.tsx` `cases/CasePanel.tsx` | ✓ "Đã đổi · Hoàn tác" |
| Tạo lớp | Học viên & Lớp › + Lớp | Fast Track · Lớp thường · Số lớp · Tuần khai giảng · Tạo lớp | thấy **Đã tạo lớp**. Phân công GV tiếp. | sửa ở **⋯ › Thông tin lớp**. | `classes/ClassCreatePanel.tsx` | ✓ "Đã tạo lớp MB FT 199" |
| Thêm học viên | Học viên & Lớp › + Thêm học viên | Đọc nội dung đã dán · Thêm học viên · Thêm và giao việc | HV có trong danh sách lớp. | bấm **Hoàn tác**. | `students/IntakePanel.tsx` | ✓ mở được hộp; lưu thử ở việc Thêm học viên của GVCN (cùng hộp) |
| Kết thúc lớp | Hồ sơ lớp › ⋯ › Kết thúc lớp | Kết thúc lớp | lớp nằm trong Lưu trữ. | mở **Lưu trữ**, bấm **Mở lại** ở dòng lớp. | `classes/XoaKetThucLopPanel.tsx` | ✓ "Đã kết thúc lớp MB FOU 15 · Hoàn tác" |
| Xoá lớp tạo nhầm | Hồ sơ lớp › ⋯ › Xoá lớp | Kết thúc lớp · Xoá lớp | thấy **Đã xoá lớp**. | bấm **Hoàn tác**, hoặc khôi phục trong **Lưu trữ › Đã xoá**. | `classes/XoaKetThucLopPanel.tsx` | ✓ "Đã xoá lớp MB FOU 16 · Hoàn tác" |
| Xếp lịch MT cho từng HV | Test › Kế hoạch Test | Chưa đủ lịch MT · Xếp MT… · Lưu · + S Ex 1 · + MT | thấy **Đã lưu lịch**. | bấm **Hoàn tác**. | `test/keHoach/HopSEx.tsx` | ✓ "Đã lưu lịch. Hoàn tác" |
| Xếp MT cho nhiều HV | Test › Kế hoạch Test › Xếp nhiều MT… | Lịch riêng · Sẽ xếp · Cần xem · Không xếp được · Xếp lịch … | thấy **Đã xếp … HV**. | bấm **Hoàn tác**. | `test/keHoach/NganXepLichMt.tsx` | ✓ "Đã xếp 7 HV. Hoàn tác" |
| Dời lịch MT của một HV | Hồ sơ HV › ⋯ › Lịch MT | Hiện tại · Dời lịch · Lưu · Nhập điểm · + Thêm MT… | thấy **Đã lưu lịch**. | bấm **Hoàn tác**. | `students/StudentPlanPanel.tsx` | ✓ "Đã lưu lịch. Hoàn tác" |
| Sửa điểm thay GV | Hồ sơ lớp › Nhập điểm | Nhận xét · Lưu · đóng | ô điểm có số mới. SOS, Case tính lại theo điểm mới. | mở **Lịch sử** trong ô điểm để xem số cũ, rồi nhập lại. | `fasttrack/HopNhapDiemHop.tsx` | ✓ 20 → 24 câu, band 5.5 → 6.0 |
| Xuất Excel điểm, lịch Test | Test › Xuất Excel | Điểm Test · Lịch Test · Chỉ lượt đủ điểm · Xuất Excel | tệp tải về máy. |  | `test/NganXuatMt.tsx` | ✓ "Đã xuất 9 lượt" |
| Sửa thông tin HV | Hồ sơ HV › ⋯ › Sửa thông tin | Dự kiến thi · Target · Lưu | thấy **Đã lưu**. Lượt MT chưa thi tự xếp lại theo lộ trình mới. | bấm **Hoàn tác**. Về sau xem **⋯ › Lịch sử** rồi sửa lại. | `students/StudentManagePanel.tsx` | ✓ "Đã lưu · Hoàn tác" |
| Chuyển lớp | Hồ sơ HV › ⋯ › Chuyển lớp… | Tuần bắt đầu · Lý do · Chuyển từ … · Chuyển và giao việc | hồ sơ HV ghi **Sắp chuyển**. GVCN cũ, TVV, BPXL có việc. | bấm **Hoàn tác**, hoặc **Huỷ quyết định** trước tuần chuyển. | `students/ChuyenLopPanel.tsx` | ✓ mở hộp "Chuyển lớp và giao 3 việc" |
| Tạm dừng, kết thúc học | Hồ sơ HV › ⋯ › Tạm dừng / Kết thúc học | Từ ngày · Lý do · Có thể quay lại học · Tạm dừng · Kết thúc học | HV vào Lưu trữ, việc của HV ẩn đi. | bấm **Hoàn tác**, hoặc bấm **Quay lại học** trong Lưu trữ. | `students/HopTamDungKetThuc.tsx` | ✓ tạm dừng được, có Quay lại học |
| Xoá HV nhập nhầm | Hồ sơ HV › ⋯ › Xoá học viên | Những gì sẽ mất · Kết thúc học · Xoá | HV rời danh sách. | bấm **Hoàn tác**, hoặc khôi phục trong 30 ngày ở **Lưu trữ › Đã xoá**. | `students/XoaHocVienPanel.tsx` | ✓ "Đã xoá học viên · Hoàn tác" |
| Xem Phân tích | Phân tích | Xuất Excel | có số theo đúng khoảng tuần. |  | `phanTich/PhanTich.tsx` | ✓ tải tệp |
| Thêm tutor, gộp tên trùng | Tutor | Thêm tutor · Lưu · Gộp… | thấy **Đã thêm tutor**. |  | `tutor/TutorPage.tsx` `tutor/HopTutor.tsx` | ✓ "Đã thêm tutor" |

### Phần của GĐCN

**Việc của GĐCN**

| Việc | Khi nào có | Hạn | Ai làm tiếp |
|---|---|---|---|
| Kết quả họp | HV SOS 3 từ MT2, hoặc mức xử lý có Meeting | 5 ngày từ lúc web giao việc | Không ai. Tuyến xong khi mọi bước xong |
| Kết quả họp của người khác quá hạn | Quá hạn 7 ngày: tin ở chuông | Trong ngày | Người giữ việc |

| Việc | Mở ở | Nút phải bấm | Xong khi | Nếu nhầm | Chỗ trong mã | Bấm lại |
|---|---|---|---|---|---|---|
| Ghi kết quả họp | Công việc › Ý thức & phối hợp › Kết quả họp | Case & phương án · Kết quả / ghi chú · Chưa hoàn thành | việc có chữ **Hoàn thành**. | bấm **Hoàn tác**, hoặc bấm lại dấu tròn. | `congViec/PanelMeeting.tsx` `shared/domain/sos.ts` | ✓ "Hoàn thành · Kết quả họp · Hoàn tác" |

### Phần của Quản trị

**Việc của Quản trị**

| Việc | Khi nào có | Hạn | Ai làm tiếp |
|---|---|---|---|
| Tạo, sửa, xoá tài khoản | Có người vào, nghỉ, đổi vai | Trong ngày | Người đó đăng nhập |
| Đổi hạn mặc định | Trung tâm đổi quy định | Không có hạn | Việc sinh sau dùng hạn mới |
| Đổi quyền theo vai trò | Trung tâm đổi phân công | Không có hạn | Mọi tài khoản của vai đó |
| Khôi phục thứ đã xoá | Có người xoá nhầm | 30 ngày từ ngày xoá | Không ai |

| Việc | Mở ở | Nút phải bấm | Xong khi | Nếu nhầm | Chỗ trong mã | Bấm lại |
|---|---|---|---|---|---|---|
| Tạo tài khoản | Menu tài khoản › Quản trị hệ thống › Tài khoản › + Tạo tài khoản | Họ và tên · Mật khẩu ban đầu · Lưu | thấy **Đã tạo tài khoản**. | bấm **Sửa** ở dòng tài khoản. | `platform/AccountsAdmin.tsx` | ✓ "Đã tạo tài khoản" |
| Sửa tài khoản | Menu tài khoản › Quản trị hệ thống › Tài khoản › Sửa | + Thêm vai trò · Quyền cấp riêng · Lưu | thấy **Đã lưu tài khoản**. | mở lại và sửa. Người nghỉ việc: **⋯ › Xoá tài khoản**, khôi phục được ở **Đã xoá**. | `platform/AccountsAdmin.tsx` `platform/CapQuyenRieng.tsx` `platform/XoaTaiKhoanPanel.tsx` | ✓ "Đã lưu tài khoản" |
| Đổi hạn mặc định | Menu tài khoản › Quản trị hệ thống › Hạn mặc định | Lưu · Về gốc · Nhật ký | thấy **Đã lưu hạn**. Việc đang mở giữ hạn cũ. | bấm **Hoàn tác**. | `platform/HanMacDinhAdmin.tsx` `shared/domain/hanMacDinh.ts` | ✓ "Đã lưu hạn … Hoàn tác" |
| Đổi quyền theo vai trò | Menu tài khoản › Quản trị hệ thống › Quyền & nhật ký | Lưu · Lưu … thay đổi · So sánh mọi vai | thấy **Đã lưu … thay đổi quyền**. Mọi tài khoản của vai đó đổi theo. | bấm **Hoàn tác**, hoặc gạt lại rồi **Lưu**. | `platform/QuyenTheoVai.tsx` | ✓ "Đã lưu 1 thay đổi quyền · Hoàn tác" |
| Sửa chương trình | Menu tài khoản › Quản trị hệ thống › Chương trình | Đạt từ · Lưu · Mốc Test · Còn dùng · Nhật ký | ô có số mới. Chỉ áp cho lớp mở sau. | bấm **Hoàn tác**. | `platform/CatalogAdmin.tsx` | ✓ "Đã lưu … áp cho lớp mở sau · Hoàn tác" |
| Sửa hạng mục công việc | Menu tài khoản › Quản trị hệ thống › Hạng mục | + Thêm hạng mục · Ẩn | hạng mục có trong **+ Giao việc**. | bấm **Hoàn tác**, hoặc **Hiện** ở cuối danh sách. | `platform/HangMucAdmin.tsx` | ✓ "Đã ẩn … · Hoàn tác" |
| Khôi phục thứ đã xoá | Menu tài khoản › Quản trị hệ thống › Đã xoá | Giữ đến · Khôi phục | thấy **Đã khôi phục**. |  | `platform/DaXoaAdmin.tsx` | ✓ "Đã khôi phục" |

## MANUAL - BPXL

**Việc của BPXL**

| Việc | Khi nào có | Hạn | Ai làm tiếp |
|---|---|---|---|
| Nhận lớp | Lớp hiện **Chưa ai nhận** | Không có hạn | Việc của lớp về đúng bạn |
| Xếp lịch MT | Lớp Fast Track hiện **Chưa đủ lịch MT** | Trước tuần thi | HV thi, GV chấm |
| Xếp lại lịch cho HV vắng | Lớp hiện **Vắng** | Trong tuần | HV thi tuần mới |
| Xếp Progress Test, Final Test lớp thường | Lớp mở, hoặc HV vào giữa khoá | Trước tuần thi | HV thi, GV chấm |
| Xếp lịch họp | HV SOS 3 từ MT2, hoặc mức xử lý vi phạm có Meeting | Chủ nhật tuần giao | GĐCN ghi kết quả họp |
| BPXL nhận thông tin | HV chuyển lớp, thêm HV vào lớp, đổi GV | Chủ nhật trước tuần vào lớp | Không ai |

| Việc | Mở ở | Nút phải bấm | Xong khi | Nếu nhầm | Chỗ trong mã | Bấm lại |
|---|---|---|---|---|---|---|
| Nhận lớp | Test › Kế hoạch Test | Nhận lớp · Bỏ nhận | thấy **Đã nhận** và mã lớp. | bấm **Hoàn tác**. Lớp của người khác thì bấm **Nhận lại**. | `classes/XepLichLop.tsx` | ✓ "Đã nhận MB FT 102 · Hoàn tác", "Đã bỏ nhận …" |
| Xếp MT cho từng HV | Test › Kế hoạch Test › bấm mã lớp | Vắng · Chưa đủ lịch MT · Nhận lớp · Xếp MT… · Lưu · + MT | thấy **Đã lưu lịch**. Số **Chưa đủ lịch MT** giảm. | bấm **Hoàn tác**. | `test/keHoach/LopKeHoach.tsx` | ✓ "Đã lưu lịch" |
| Dời, xoá lịch MT | Test › Kế hoạch Test › bấm ô MT của HV | Tuần chung · Dời · Vắng · Xoá · Xoá MT… · Lưu | thấy **Đã lưu lịch**. MT sau tự dời theo nếu cần. | bấm **Hoàn tác**. Kỹ năng đã xoá thì bấm **Khôi phục**. Đã có điểm thì không xoá được. | `test/keHoach/HopKyNang.tsx` | ✓ "Đã lưu lịch · dời theo MT3 · Hoàn tác"; Xoá MT: "Đã xoá MT2 …" |
| Xếp MT cho nhiều HV | Test › Kế hoạch Test › Xếp nhiều MT… | Lịch riêng · Sẽ xếp · Cần xem · Không xếp được · Xếp lịch … | thấy **Đã xếp … HV**. | bấm **Hoàn tác**. | `test/keHoach/NganXepLichMt.tsx` | ✓ "Đã xếp 7 HV. Hoàn tác" |
| Xếp Progress Test, Final Test | Test › Kế hoạch Test › Lớp thường › Xếp lịch Test… | Lưu lịch cho … | thấy **Đã xếp … HV**. | bấm **Hoàn tác**. | `test/keHoach/NganXepLichMt.tsx` | ✓ "Đã xếp 1 HV. Hoàn tác" |
| Sửa mốc Test của lớp | Hồ sơ lớp › ⋯ › Thông tin lớp › Lịch Test của lớp › Sửa | Tuần khai giảng · Lưu | thấy **Đã lưu lịch test của lớp**. | bấm **Hoàn tác**. Chưa lưu thì bấm **Huỷ thay đổi**. | `classes/ThongTinLopPanel.tsx` | ✓ "Đã lưu lịch test của lớp · Hoàn tác" |
| Xếp lịch họp | Công việc › Ý thức & phối hợp › Xếp lịch họp | Tuyến · Mô tả · Kết quả / ghi chú · Chưa hoàn thành | việc có chữ **Hoàn thành**. GĐCN đọc được giờ họp. | bấm **Hoàn tác**, hoặc bấm lại dấu tròn. Đổi giờ thì sửa ô **Kết quả / ghi chú**. | `congViec/KhoiGiaoViec.tsx` | ✓ "Hoàn thành · Xếp lịch họp · Hoàn tác" |
| Nhận thông tin chuyển lớp, đổi GV | Công việc › Hồ sơ & lộ trình › BPXL nhận thông tin | Chưa hoàn thành | việc có chữ **Hoàn thành**. Để quá 7 ngày sau tuần vào lớp thì web tự đóng. | bấm **Hoàn tác**, hoặc bấm lại dấu tròn. | `congViec/PanelNhanTin.tsx` | ✓ "Hoàn thành · Chuyển lớp · Hoàn tác" |
| Xuất Excel lịch Test | Test › Xuất Excel… | Lịch Test · Chỉ lượt đủ điểm · Xuất Excel | tệp tải về máy. |  | `test/NganXuatMt.tsx` | ✓ "Đã xuất 9 lượt" |

### Phần của Lead BPXL

**Việc của Lead BPXL**

| Việc | Khi nào có | Hạn | Ai làm tiếp |
|---|---|---|---|
| Xem việc của cả nhóm | Mỗi ngày | Trong ngày | BPXL phụ trách việc |
| Gán lớp cho BPXL | Lớp hiện **Chưa ai nhận** | Không có hạn | BPXL được gán |
| Việc BPXL quá hạn | Quá hạn 7 ngày: tin ở chuông | Trong ngày | BPXL cũ, hoặc người được giao lại |

| Việc | Mở ở | Nút phải bấm | Xong khi | Nếu nhầm | Chỗ trong mã | Bấm lại |
|---|---|---|---|---|---|---|
| Xem việc của cả nhóm | Công việc | Của BPXL · Tất cả · Chọn BPXL · Phụ trách · Hạn | biết ai nhiều việc, việc nào sắp trễ. |  | `worklist/MgmtTasksPage.tsx` | ✓ mở việc |
| Giao việc cho người khác | Công việc › mở việc | Phụ trách · Giao | ô **Phụ trách** có tên mới. Người đó thấy việc trong Công việc. | bấm **Hoàn tác**, hoặc mở lại và bấm **Về mặc định**. | `congViec/OPtGhiDe.tsx` | ✓ "Đã giao cho Phùng Lan Anh · Hoàn tác" |
| Gán lớp cho BPXL | Hồ sơ lớp › Xếp lịch | Chưa ai nhận | đầu hồ sơ lớp có tên người đó. Việc Xếp lịch họp đang mở chuyển theo. | bấm **Hoàn tác**, hoặc chọn người khác. | `classes/XepLichLop.tsx` | ✓ "… xếp lịch MB FT 101 · 2 việc Xếp lịch họp chuyển theo · Hoàn tác" |

### Phần của Admin

**Việc của Admin**

| Việc | Khi nào có | Hạn | Ai làm tiếp |
|---|---|---|---|
| Theo dõi điểm còn thiếu | GV chưa nhập đủ điểm | Như hạn của GV | GV nhập, hoặc bạn nhập giúp |
| Theo dõi Báo cáo PH | Tới đợt báo cáo của lớp | Ngày ghi ở việc | GV viết phần thiếu. Đủ thì việc tự xong |
| Xuất Báo cáo PH | Lớp đã viết đủ | Theo đợt | TVV gửi PH |
| Xuất điểm, lịch Test | Head hoặc GV cần tệp | Khi được nhờ | Người nhờ |
| Sửa thông tin, chuyển lớp, tạm dừng HV | TVV hoặc Head nhờ | Khi được nhờ | Chuyển lớp: GVCN cũ, TVV, BPXL có việc |

| Việc | Mở ở | Nút phải bấm | Xong khi | Nếu nhầm | Chỗ trong mã | Bấm lại |
|---|---|---|---|---|---|---|
| Xem hôm nay thiếu gì | Tổng quan | Điểm chưa đủ · Lớp cần chú ý · Việc của tôi · Tình hình | biết cần nhắc GV nào. |  | `worklist/TongQuanVai.tsx` | ✓ mở bảng Điểm chưa đủ |
| Nhập điểm giúp GV | Công việc › Điểm | Mở lưới đầy đủ · Việc tiếp | thấy **Đã lưu**. Còn thiếu tiêu chí thì web ghi **Đã lưu nháp**. | bấm lại ô điểm rồi sửa, bấm **Hoàn tác** nếu vừa sửa sai. | `cham/LuoiChamLop.tsx` | ✓ "Đã lưu nháp · thiếu 3 tiêu chí"; sửa điểm đã có: "Đã sửa W2 · Hoàn tác" |
| Theo dõi Báo cáo PH | Công việc › Báo cáo PH | Bình luận | các lớp đủ thì việc tự chuyển thành hoàn thành. |  | `congViec/PanelTheoDoiBc.tsx` | ✓ gửi bình luận |
| Xuất Báo cáo PH | Hồ sơ lớp › Báo cáo | Báo cáo tháng/tuần · Ghi điểm · Chỉ tiếng Anh · Xuất Excel lớp · Xuất PDF lớp · Excel · PDF | thấy **Đã tạo** và tên tệp. |  | `classes/TabBaoCaoPh.tsx` | ✓ "Đã tạo PISA_BaoCaoPH_….xlsx" |
| Xuất điểm, lịch Test | Test › Xuất Excel… | Điểm Test · Lịch Test · Chỉ lượt đủ điểm · Xuất Excel | tệp tải về máy. |  | `test/NganXuatMt.tsx` | ✓ "Đã xuất 9 lượt" |
| Xem Phân tích | Phân tích | Xuất Excel | có số theo đúng khoảng tuần. |  | `phanTich/PhanTich.tsx` | ✓ tải tệp |
| Sửa thông tin HV | Hồ sơ HV › ⋯ › Sửa thông tin | Dự kiến thi · Lưu | thấy **Đã lưu**. | bấm **Hoàn tác**. Về sau xem **⋯ › Lịch sử** rồi sửa lại. | `students/StudentManagePanel.tsx` | ✓ "Đã lưu · Hoàn tác" |
| Chuyển lớp | Hồ sơ HV › ⋯ › Chuyển lớp… | Tuần bắt đầu · Lý do · Chuyển từ … · Chuyển và giao việc | hồ sơ HV ghi **Sắp chuyển**. GVCN cũ, TVV, BPXL có việc. | bấm **Hoàn tác**, hoặc **Huỷ quyết định** trước tuần chuyển. | `students/ChuyenLopPanel.tsx` | ✓ mở hộp "Chuyển lớp và giao 3 việc" |
| Tạm dừng, kết thúc học | Hồ sơ HV › ⋯ › Tạm dừng / Kết thúc học | Từ ngày · Lý do · Có thể quay lại học · Tạm dừng · Kết thúc học | HV vào Lưu trữ, việc của HV ẩn đi. | bấm **Hoàn tác**, hoặc bấm **Quay lại học** trong Lưu trữ. | `students/HopTamDungKetThuc.tsx` | ✓ tạm dừng được, có Quay lại học |
| Ghi kết quả thi thật | Hồ sơ HV › ⋯ › Kết quả thi thật | Ngày thi · Không thi · Lưu điểm | thấy **Đã lưu kết quả thi thật**. TVV chọn bước tiếp cho HV. | bấm **Hoàn tác**, hoặc mở lại và bấm **Sửa**. | `students/hoSo/KhungThiThat.tsx` | ✓ "Đã lưu kết quả thi thật · Hoàn tác" |

## MANUAL - CÔNG VIỆC CHUNG

| Việc | Mở ở | Nút phải bấm | Xong khi | Nếu nhầm | Chỗ trong mã | Bấm lại |
|---|---|---|---|---|---|---|
| Xem việc của mình | Công việc | Mọi lớp · Chưa hoàn thành · Đã hoàn thành · Tất cả | việc mở ra ở bên phải. |  | `congViec/HoTroHocVienTab.tsx` `congViec/DanhSachViec.tsx` | ✓ lọc, tìm, mở việc |
| Xem việc của người khác | Công việc. Dành cho Head, GĐCN, Quản trị, CX, Lead | Của GV · Của TVV · Của BPXL · Chọn người · Phụ trách | thấy việc của người đã chọn. |  | `congViec/ChonNguoiXem.tsx` `congViec/DanhSachViec.tsx` | ✓ Head bấm Của GV ra việc của GV |
| Xem tin ở chuông | Biểu tượng chuông ở thanh trên | ✓ · Đã đánh dấu · Đã xem hết | chấm xanh cạnh tin mất. | bấm **Hoàn tác**. Việc không mất khi bạn đọc tin. | `platform/HopChuong.tsx` | ✓ mở tin, Đánh dấu hiện khi đưa chuột vào tin |
| Xem nhanh việc gấp | Nút tròn ở góc dưới bên phải, có ở mọi trang | Quan trọng · Muộn · Mở Công việc › | việc mở ra. |  | `platform/NhacViec.tsx` | ✓ mở được |
| Tìm HV | Biểu tượng kính lúp ở thanh trên |  | hồ sơ HV mở ra. |  | `platform/Header.tsx` | ✓ gõ "Bao Ngoc" ra HV tên Bảo Ngọc |
| Làm một việc | Công việc › mở việc | Mô tả · Kết quả / ghi chú · Chưa hoàn thành · Hoàn thành · Việc tiếp › | dấu tròn có ✓ và chữ **Hoàn thành**. | bấm lại dấu tròn, hoặc bấm **Hoàn tác**. | `congViec/KhoiGiaoViec.tsx` | ✓ "Hoàn thành · … · Hoàn tác" |
| Xem việc nằm ở bước nào | Công việc › mở việc › Tuyến | Quay lại việc chính · Xong … · Cùng lúc · + Việc con | biết ai đang giữ bước nào, hạn bao giờ. |  | `congViec/KhoiGiaoViec.tsx` `congViec/MucViecCon.tsx` | ✓ Quay lại việc chính, bấm bước khác |
| Hỏi, trả lời trong việc | Công việc › mở việc › Bình luận | Gửi | câu hỏi hiện trong **Bình luận**. |  | `congViec/BinhLuanViec.tsx` | ✓ bình luận hiện ngay |
| Giao việc cho người khác | Công việc › + Giao việc | Tên việc · Phụ trách · Hạn · Khẩn cấp · Không lặp · Hằng ngày · Hằng tuần · Hằng tháng · Giao việc | thấy **Đã giao việc**. Người nhận có việc ở **Vận hành** và có tin ở chuông. | bấm **Hoàn tác**. Nút mờ thì đọc **Còn thiếu** ở chân. | `worklist/PanelViecNhap.tsx` `worklist/MgmtTasksPage.tsx` | ✓ "Đã giao việc · Hoàn tác" |
| Chia việc thành việc con | Công việc › mở việc › Tuyến › + Việc con | Tên việc con · Thêm việc con | việc con hiện trong **Tuyến**. | bấm **Hoàn tác**. | `congViec/MucViecCon.tsx` | ✓ "Đã thêm việc con · Hoàn tác" |
| Đổi người phụ trách | Công việc › mở việc | Phụ trách · Giao | ô **Phụ trách** có tên mới. Người đó có việc và có tin ở chuông. | bấm **Hoàn tác**. Muốn trả về người web chọn thì bấm **Về mặc định**. | `congViec/OPtGhiDe.tsx` | ✓ "Đã giao cho Phùng Lan Anh · Hoàn tác" |
| Thêm, bỏ người theo dõi | Công việc › mở việc | Theo dõi · + Thêm người · Thêm · ✕ | tên hiện ở ô **Theo dõi**. Người theo dõi chỉ xem, không phải làm. | bỏ nhầm thì bấm **Hoàn tác**. | `congViec/KhoiGiaoViec.tsx` | ✓ thêm: tên hiện ở ô Theo dõi; bỏ: "Đã bỏ … khỏi theo dõi · Hoàn tác" |
| Đề nghị hạn mới | Công việc › mở việc. Dành cho người được giao việc | Hạn · Hạn mới · Lý do · Gửi đề nghị | việc ghi **Đã đề nghị hạn …** và tên người duyệt. | bấm **Rút**. | `congViec/KhoiGiaoViec.tsx` | ✓ "Đã đề nghị hạn 21/09/26 · chờ Trần Ngọc Hà duyệt"; Rút: "Đã rút đề nghị đổi hạn · Hoàn tác" |
| Duyệt hạn mới | Công việc › mở việc. Dành cho người giao việc | Duyệt · Từ chối | ô **Hạn** có ngày mới. | bấm **Hoàn tác**. Người giao cũng sửa thẳng được ở ô **Hạn**. | `congViec/KhoiGiaoViec.tsx` | ✓ "Đã duyệt hạn 21/09/26 · Hoàn tác" |
| Xem việc đang theo dõi, đã giao | Công việc | Đang theo dõi · Đã giao · Phụ trách · Hạn | biết việc đang ở ai. Việc xong thì có tin ở chuông. |  | `congViec/TabTheoDoi.tsx` | ✓ lọc Đã giao ra 2 việc |
| Xem yêu cầu đã gửi duyệt | Công việc | Yêu cầu của tôi · Bị từ chối · Mở › · Đang chờ | yêu cầu chuyển sang **Đã xử lý**. |  | `duyet/YeuCauCuaToi.tsx` | ✓ mở danh sách; chưa bấm gửi lại một yêu cầu bị từ chối |
| Hoàn tác, mở lại việc | Ngay sau khi bấm, hoặc mở lại việc đã xong | Hoàn tác · Hoàn thành | dấu tròn về **Chưa hoàn thành**. Chữ đã ghi vẫn còn. |  | `congViec/KhoiGiaoViec.tsx` | ✓ Hoàn tác; bấm lại dấu tròn thì việc mở lại ngay |
| Xoá việc đã giao | Công việc › mở việc. Dành cho người giao việc | ⋯ · Xoá việc | thấy **Đã xoá việc**. | bấm **Hoàn tác**, hoặc khôi phục trong 30 ngày. | `worklist/MgmtTasksPage.tsx` | ✓ "Đã xoá việc · Hoàn tác" |
| Khôi phục thứ đã xoá | Công việc › Lưu trữ › | Đã xoá · Giữ đến · Khôi phục | thấy **Đã khôi phục**. |  | `students/LuuTruPage.tsx` `platform/DaXoaAdmin.tsx` | ✓ "Đã khôi phục" |
| Tìm việc cũ | Công việc › Lưu trữ › | Công việc · Ngày hoàn thành | việc cũ mở ra, vẫn đủ nội dung. Việc xong trong 30 ngày xem ở **Đã hoàn thành**. |  | `students/LuuTruPage.tsx` | ✓ lọc theo nhóm việc ra việc cũ |
| Xem ai đã sửa gì | Công việc › mở việc › Nhật ký | Lịch sử · ⋯ · ⋯ › Lịch sử | thấy từng lần giao, đổi người, đổi hạn. |  | `congViec/KhoiGiaoViec.tsx` | ✓ thấy dòng Giao việc, Bật Khẩn cấp |
| Mở hướng dẫn trên web | Nút ? ở thanh trên | Trang này · Tôi muốn… · Mở trang Hướng dẫn › | thấy các bước của việc cần làm. |  | `huongDan/NutHuongDan.tsx` | ✓ mở được, bấm một việc ra các bước |

## Hạn mặc định

Nguồn: `shared/domain/hanMacDinh.ts`, số đang chạy ở `server/src/migrate/prDot10Han.ts` (`SO_MOI`); quá hạn ở `shared/domain/quaHan.ts`. Hạn tính cả ngày việc xuất hiện.

## Chưa bấm tới bước lưu cuối

- Sửa vi phạm, Lịch thi thật (GV): đã mở đúng màn, chưa bấm lưu.
- Thêm HV ở TVV: cùng hộp với GVCN, đã lưu thử ở GVCN.
- Xét kỳ vọng HV lên Fast Track (Head): dữ liệu giả thiếu điểm MT0 nên chưa lưu được.
- Gửi lại một yêu cầu bị từ chối (CÔNG VIỆC CHUNG).

## Web khác luật (manual viết theo web)

- Đổi người phụ trách Case: web cho chọn bất kỳ ai còn làm; N154 ghi chỉ GV phụ trách HV trước và sau.
- Xoá cả lượt MT: Admin, BPXL xoá được trên web; ghi chú quyền ở `server/src/seed/data.ts` ghi không huỷ lượt (công tắc ở `server/src/platform/moSuaLichTest.ts`).

## Nút "?" sai so với màn

**Chung (`chung.ts`)**
- Việc được giao: ghi "Bấm Hoàn thành", "Bấm Mở lại". Màn là dấu tròn **Chưa hoàn thành**, bấm lại để mở; không có nút Mở lại.
- Lọc việc: ghi "Tab Đang theo dõi". Màn là cột trái. `ql.ts`, `admin.ts`, `bpxl.ts` cũng tả tab cũ.

**GV (`gv.ts`)**
- Đổi người phụ trách Case ghi GVCN đổi được. Chỉ Head đổi được.
- Hạn ghi 5 ngày ở xử lý vi phạm, thêm PA, đề xuất chuyển lớp, chờ Head duyệt. Thật là 3 ngày.
- Mô tả Case, chuyển lớp, đổi GV ghi Case, PA sang GV mới ngay. Thật là GV cũ ghi xong kỳ cuối (N140).
- Ý thức HV còn "trong 30 ngày".
- Tên nút sai: [Vắng] (màn **Vắng → …**), [Xác nhận] ở khai bậc (**Lưu · n HV**), [Tuần bắt đầu] (**Từ tuần**), Bàn giao (**Xác nhận · 1 HV**), Xác nhận xử lý (**Xử lý vi phạm**, **Lưu xử lý**). Phối hợp SOS, tình hình ghi nút, màn là dấu tròn.
- Xoá Case: GV chỉ có **Đề nghị Head xoá Case**.
- Vi phạm: chưa nói nhắc nhở khác vi phạm thế nào.
- Chấm chéo ghi **Giữ mô tả đang có**; Báo cáo PH ghi sai tên tab ở lớp FT.

**TVV, CX (`tvv.ts`, `cx.ts`)**
- Báo PH về vi phạm ghi 5 ngày. Thật là 3 ngày. Còn tả khối gọi [Phụ huynh] không có trên màn.
- Báo PH về Meeting tả [Ghi KQ], [Ghi kết quả], ô [Nội dung], [Hoàn thành]; đổi hạn tả [Sửa hạn], [Thao tác phụ]. Màn: bấm ô **Hạn**, **⋯ › Bỏ việc…**.
- HV chưa có TVV ghi Head giữ. Thật là Lead TVV trước.
- Tạm dừng ghi chỉ Head mở lại. TVV mở được.
- Thi thật, bước tiếp, bổ sung hồ sơ: nút thật là **Lưu**; bước tiếp có ba lựa chọn **Kết thúc · Học tiếp · Lộ trình mới**.
- Chốt ngày thi không còn là việc (N108); Xem việc còn nhóm cũ; Thi tháng tả dải số không còn.
- Sửa HV là **⋯ › Sửa thông tin**; thêm lớp là **+ Lớp**; Báo cáo PH của lớp là tab **Báo cáo**, lớp FT là **Báo cáo tháng/tuần**.
- CX: hai chỗ nói ngược nhau về ai đổi lộ trình; Lọc HV tả cột Phụ huynh để gọi số, màn không có.

**Head, Quản trị (`ql.ts`, `qt.ts`)**
- Tổng quan tả bảng Giáo viên, cột Bài quá hạn. Màn là **Người quá hạn**.
- Thêm HV ghi [+ Lớp mới] trong [Thao tác trang]. Màn là **+ Lớp**.
- Báo PH ghi nút Hoàn thành; màn là dấu tròn.
- Báo cáo họp đơn vị: có trong nút "?", trên web đã tắt; đường dẫn cũ quay về Công việc.
- Thi lại: ghi bấm ô MT rồi bấm **Thi lại**. Ô MT không có nút này; MT đã đủ điểm thì web báo "đã xong", không xếp lại. Muốn thi thêm thì bấm **+ MT**.
- Xoá HV ghi phải gõ XOÁ. Màn chỉ có nút **Xoá**.

**BPXL, Admin (`bpxl.ts`, `admin.ts`)**
- Nhận thông tin ghi **Xác nhận đã nhận**, **Mở lại**. Màn là dấu tròn. Chưa nói **Nhận lớp**.
- Xếp lịch họp ghi nút Hoàn thành; màn là dấu tròn.
- Admin ghi tab Chấm bài; màn là **Điểm** và **Báo cáo PH**. Khối "GV chấm quá hạn" nay là **Điểm chưa đủ**, **Lớp cần chú ý**.
- Lưu trữ ghi tạm dừng là việc của Head. Admin bấm được.

## Lỗi trên web thấy khi chụp ảnh

- Xử lý › Vượt bậc: bậc đang chọn chữ trắng trên nền trắng.
- Xử lý mức WL thiếu tệp: chân chỉ ghi "Còn 1 ô cần sửa ↑", không nói thiếu tệp.
- Hoàn thành Case ở hồ sơ HV: chân nút che ô chữ.
- Quản trị › Chương trình: chữ trong ô Môn, Độ dài tràn ra ngoài.
- Nút tròn Nhắc việc che nút Nhận lớp ở hàng dưới cùng.
- Admin ở hộp MT: Xoá từng kỹ năng bị mờ nhưng Xoá cả lượt bấm được.
- Hạn Kết quả họp (18/09) sớm hơn hạn Xếp lịch họp (20/09) trong cùng một tuyến.

## Ngoài năm cuốn

- Head tutor: không nằm trong năm cuốn chủ SP duyệt.
