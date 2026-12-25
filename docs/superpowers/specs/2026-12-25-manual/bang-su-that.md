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
| Nhập điểm | Công việc › Chấm bài | Vắng → … · Nhận xét · Lưu · bài tiếp › | mọi HV có điểm hoặc đã ghi vắng. | bấm lại ô để sửa. Ghi vắng nhầm thì chọn **Bỏ vắng**. | `cham/MotKyNang.tsx` `cham/LuoiFT.tsx` `yThuc/NutVangNoi.tsx` | ✓ "Đã lưu" |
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
| Xử lý vi phạm | GV hoặc TVV ghi vi phạm cho HV lớp bạn | 3 ngày | TVV trao đổi với PH. Khác bậc kế tiếp: Head duyệt trước |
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
| Tạm dừng, kết thúc học | Hồ sơ HV › ⋯ › Tạm dừng / Kết thúc học | Từ ngày · Lý do · Có thể quay lại học · Tạm dừng · Kết thúc học | HV vào Lưu trữ, việc của HV ẩn đi. | mở hồ sơ trong Lưu trữ, bấm **Quay lại học**. HV đã kết thúc học: chỉ Head. | `students/HopTamDungKetThuc.tsx` | ✓ tạm dừng được, có Quay lại học |
| Kết quả thi thật | Hồ sơ HV › ⋯ › Kết quả thi thật | Ngày thi · Không thi · Lưu điểm | TVV không phải nhập lại. | mở lại mục này để sửa. | `students/hoSo/KhungThiThat.tsx` | ✓ lưu được |
| Thêm học viên vào lớp | Hồ sơ lớp › ⋯ › + Học viên | Đọc nội dung đã dán · + Thêm dòng · Thêm học viên · Thêm và giao việc | thấy báo đã thêm học viên. | bấm **Hoàn tác** trong 10 giây. | `students/IntakePanel.tsx` | ✓ "Đã thêm 1 học viên, giao 1 việc · Hoàn tác" |
| Cuối khoá lớp thường | Hồ sơ lớp › ⋯ › Cuối khoá… | Nhận xét · Lưu nhận xét | thấy **Đã lưu nhận xét**. | gõ lại rồi lưu. | `classes/CuoiKhoaLop.tsx` | ✓ lưu được |

## Hạn mặc định

Nguồn: `shared/domain/hanMacDinh.ts`, số đang chạy ở `server/src/migrate/prDot10Han.ts` (`SO_MOI`); quá hạn ở `shared/domain/quaHan.ts`. Hạn tính cả ngày việc xuất hiện.

