const KH = 'Test › Kế hoạch Test';
export default {
  tep: 'MANUAL - BPXL', ten: 'Manual BPXL', vai: 'Bộ phận Xếp lịch (BPXL), Lead BPXL và Admin',
  phan: [
    { khoi: [
      { loai: 'viecTrang', ten: 'Việc của BPXL', hang: [
        ['Nhận lớp', 'Lớp hiện **Chưa ai nhận**', 'Không có hạn', 'Việc của lớp về đúng bạn'],
        ['Xếp lịch MT', 'Lớp Fast Track hiện **Chưa đủ lịch MT**', 'Trước tuần thi', 'HV thi, GV chấm'],
        ['Xếp lại lịch cho HV vắng', 'Lớp hiện **Vắng**', 'Trong tuần', 'HV thi tuần mới'],
        ['Xếp Progress Test, Final Test lớp thường', 'Lớp mở, hoặc HV vào giữa khoá', 'Trước tuần thi', 'HV thi, GV chấm'],
        ['Xếp lịch họp', 'HV SOS 3 từ MT2, hoặc mức xử lý vi phạm có Meeting', 'Chủ nhật tuần giao', 'GĐCN ghi kết quả họp'],
        ['BPXL nhận thông tin', 'HV chuyển lớp, thêm HV vào lớp, đổi GV', 'Chủ nhật trước tuần vào lớp', 'Không ai'],
      ], them: 'Lớp chưa ai nhận thì web giao việc cho BPXL đang ít việc nhất ở chi nhánh.' },
      { loai: 'nham', gap: [
        ['Việc ghi **Vi phạm · Xếp lịch họp**', 'Vi phạm GVCN đã xử lý xong. Bạn chỉ hẹn giờ họp với HV và PH.'],
        ['Việc ghi **Phối hợp SOS · Xếp lịch họp**', 'HV đang SOS 3. Bạn hẹn giờ họp, GĐCN họp và ghi kết quả.'],
        ['GV nhờ xếp họp vì một nhắc nhở', 'Nhắc nhở không có họp. Bảo GVCN xem lại: cần họp thì phải ghi vi phạm và chọn mức xử lý có Meeting.'],
        ['PH hỏi tình hình HV', 'Không phải việc của bạn. Nhờ TVV của HV trả lời.'],
      ] },
      { loai: 'viec', ten: 'Từng việc của BPXL', ds: [
        { nhom: 'Lớp Fast Track' },
        { ten: 'Nhận lớp', anh: 'bx-nhan', o: KH, buoc: ['Bấm **Nhận lớp** ở lớp bạn phụ trách.', 'Nhận nhầm thì bấm **Bỏ nhận**.', 'Xem lớp nào có HV vắng hoặc chưa đủ lịch. Bấm vào số để mở đúng HV đó.'], xong: 'thấy **Đã nhận** và mã lớp.', nham: 'bấm **Hoàn tác**. Lớp của người khác thì bấm **Nhận lại**.' },
        { ten: 'Xếp MT cho từng HV', anh: 'bx-kehoach', o: KH + ' › bấm mã lớp', buoc: ['Bấm **Vắng** hoặc **Chưa đủ lịch MT** để lọc HV.', 'Lớp chưa ai nhận thì bấm **Nhận lớp**.', 'Bấm ô MT đã có để dời, xoá.', 'Bấm **Xếp MT…** ở ô trống, chọn tuần, bấm **Lưu**.', 'Cần thêm lượt ngoài kế hoạch thì bấm **+ MT**.'], xong: 'thấy **Đã lưu lịch**. Số **Chưa đủ lịch MT** giảm.', nham: 'bấm **Hoàn tác**.' },
        { ten: 'Dời, xoá lịch MT', anh: 'bx-mt', o: KH + ' › bấm ô MT của HV', buoc: ['Cả lượt sang tuần khác: đổi ở **Tuần chung**.', 'Chỉ một kỹ năng: bấm **Dời**.', 'HV không đến thi: bấm **Vắng**. Nút sáng khi đã tới tuần thi.', 'Bỏ một kỹ năng: bấm **Xoá**. Bỏ cả lượt: bấm **Xoá MT…** trên cùng, web lưu ngay.', 'Bấm **Lưu**.'], xong: 'thấy **Đã lưu lịch**. MT sau tự dời theo nếu cần.', nham: 'bấm **Hoàn tác**. Kỹ năng đã xoá thì bấm **Khôi phục**. Đã có điểm thì không xoá được.' },
        { ten: 'Xếp MT cho nhiều HV', anh: 'hd-xepnhieu', o: KH + ' › Xếp nhiều MT…', buoc: ['Gõ và chọn lớp.', 'Chọn đợt, rồi chọn tuần và kỹ năng.', 'Kỹ năng thi tuần khác thì mở **Lịch riêng**.', 'Xem **Sẽ xếp**, **Cần xem**, **Không xếp được**. Bỏ tích HV không xếp.', 'Bấm **Xếp lịch …**.'], xong: 'thấy **Đã xếp … HV**.', nham: 'bấm **Hoàn tác**.' },
        { nhom: 'Lớp thường' },
        { ten: 'Xếp Progress Test, Final Test', anh: 'bx-thuong', o: KH + ' › Lớp thường › Xếp lịch Test…', buoc: ['Chọn chương trình, rồi chọn lớp.', 'Chọn đợt.', 'Bỏ tích HV không thi.', 'Xem tuần của từng môn. Web điền sẵn theo lịch lớp.', 'Bấm **Lưu lịch cho …**.'], xong: 'thấy **Đã xếp … HV**.', nham: 'bấm **Hoàn tác**.' },
        { ten: 'Sửa mốc Test của lớp', anh: 'bx-lichlop', o: 'Hồ sơ lớp › ⋯ › Thông tin lớp › Lịch Test của lớp › Sửa', buoc: ['Chọn **Tuần khai giảng**.', 'Gõ tuần học thi Progress. Để trống là theo chương trình.', 'Gõ tuần học thi Final. Không quá số tuần của khoá.', 'Bấm **Lưu**.'], xong: 'thấy **Đã lưu lịch test của lớp**.', nham: 'bấm **Hoàn tác**. Chưa lưu thì bấm **Huỷ thay đổi**.' },
        { nhom: 'Việc web giao' },
        { ten: 'Xếp lịch họp', anh: 'bx-hop', o: 'Công việc › Ý thức & phối hợp › Xếp lịch họp', buoc: ['Xem ai họp ở **Tuyến**. Hẹn giờ với HV, GĐCN. PH họp cùng khi **Mô tả** ghi có PH.', 'Ghi kết quả xếp lịch vào **Kết quả / ghi chú**.', 'Bấm **Chưa hoàn thành** để chuyển thành hoàn thành.'], xong: 'việc có chữ **Hoàn thành**. GĐCN đọc được kết quả bạn ghi.', nham: 'bấm **Hoàn tác**, hoặc bấm lại dấu tròn. Đổi giờ thì sửa ô **Kết quả / ghi chú**.' },
        { ten: 'Nhận thông tin chuyển lớp, đổi GV', anh: 'bx-tin', o: 'Công việc › Hồ sơ & lộ trình › BPXL nhận thông tin', buoc: ['Xem GV từng môn của lớp mới.', 'Xem HV nào vào lớp, từ tuần nào. Xếp phòng, lịch học theo đó.', 'Bấm **Chưa hoàn thành** để chuyển thành hoàn thành.'], xong: 'việc có chữ **Hoàn thành**. Để quá 7 ngày sau tuần vào lớp thì web tự đóng.', nham: 'bấm **Hoàn tác**, hoặc bấm lại dấu tròn.' },
        { nhom: 'Lấy số' },
        { ten: 'Xuất Excel lịch Test', anh: 'hd-xuattest', o: 'Test › Xuất Excel…', buoc: ['Chọn **Lịch Test**.', 'Chọn lớp và thời gian.', '**Chỉ lượt đủ điểm** chỉ dùng khi xuất điểm.', 'Bấm **Xuất Excel**.'], xong: 'tệp tải về máy.' },
      ] },
      { loai: 'cuoi', gap: [
        ['Hai MT của một HV trùng tuần', 'Bấm ô MT, dời một lượt sang tuần khác.'],
        ['HV vắng hai lần cùng một kỹ năng', 'Kỹ năng đó bị huỷ trong lượt này. Xếp ở lượt MT kế tiếp.'],
        ['PH hoặc GĐCN không đến họp được', 'Hẹn lại, sửa giờ trong **Kết quả / ghi chú**. Việc đã hoàn thành vẫn sửa được.'],
        ['Bạn nghỉ, cần người khác làm thay', 'Người làm thay bấm **Nhận lại** ở lớp đó. Việc Xếp lịch họp đang mở chuyển theo.'],
        ['HV vào lớp thường giữa khoá', 'Mở **Xếp lịch Test…**, chọn lớp và đợt. HV chưa có lịch được tích sẵn.'],
      ], khong: [
        ['Ghi kết quả họp', 'GĐCN'],
        ['Trao đổi với PH về SOS, vi phạm', 'TVV của HV'],
        ['Nhập điểm', 'GV chấm bài'],
        ['Phân công GV', 'Head'],
        ['Chuyển lớp cho HV', 'Head, GVCN, TVV, Admin'],
      ] },
    ] },
    { ten: 'Phần của Lead BPXL', khoi: [
      { loai: 'viecTrang', ten: 'Việc của Lead BPXL', hang: [
        ['Xem việc của cả nhóm', 'Mỗi ngày', 'Trong ngày', 'BPXL phụ trách việc'],
        ['Gán lớp cho BPXL', 'Lớp hiện **Chưa ai nhận**', 'Không có hạn', 'BPXL được gán'],
        ['Việc BPXL quá hạn', 'Quá hạn 7 ngày: tin ở chuông', 'Trong ngày', 'BPXL cũ, hoặc người được giao lại'],
      ], them: 'Lead BPXL cũng làm được mọi việc của BPXL, ở mọi chi nhánh.' },
      { loai: 'viec', ten: 'Từng việc của Lead BPXL', ds: [
        { ten: 'Xem việc của cả nhóm', anh: 'bx-lead', o: 'Công việc', buoc: ['Bấm **Của BPXL**: việc quá hạn và sắp tới hạn. Bấm **Tất cả** để thấy cả việc còn xa hạn.', 'Bấm **Chọn BPXL** để xem riêng một người.', 'Đọc cột **Phụ trách** và **Hạn**.'], xong: 'biết ai nhiều việc, việc nào sắp trễ.' },
        { ten: 'Giao việc cho người khác', anh: 'bx-doi', o: 'Công việc › mở việc', buoc: ['Bấm tên ở ô **Phụ trách**.', 'Gõ và chọn BPXL khác.', 'Bấm **Giao**.'], xong: 'ô **Phụ trách** có tên mới. Người đó thấy việc trong Công việc.', nham: 'bấm **Hoàn tác**, hoặc mở lại và bấm **Về mặc định**.' },
        { ten: 'Gán lớp cho BPXL', anh: 'bx-gan', o: 'Hồ sơ lớp › Xếp lịch', buoc: ['Bấm **Chưa ai nhận**, hoặc tên người đang giữ.', 'Gõ và chọn BPXL.'], xong: 'đầu hồ sơ lớp có tên người đó. Việc Xếp lịch họp đang mở chuyển theo.', nham: 'bấm **Hoàn tác**, hoặc chọn người khác.' },
      ] },
      { loai: 'cuoi', gap: [
        ['Một BPXL nghỉ dài ngày', 'Gán các lớp của họ cho người khác. Việc nhận thông tin đang mở: đổi ở ô **Phụ trách**.'],
      ], khong: [
        ['Phân công GV', 'Head'],
        ['Tạo tài khoản BPXL', 'Quản trị'],
      ] },
    ] },
    { ten: 'Phần của Admin', khoi: [
      { loai: 'viecTrang', ten: 'Việc của Admin', hang: [
        ['Theo dõi điểm còn thiếu', 'GV chưa nhập đủ điểm', 'Như hạn của GV', 'GV nhập, hoặc bạn nhập giúp'],
        ['Theo dõi Báo cáo PH', 'Tới đợt báo cáo của lớp', 'Ngày ghi ở việc', 'GV viết phần thiếu. Đủ thì việc tự xong'],
        ['Xuất Báo cáo PH', 'Lớp đã viết đủ', 'Theo đợt', 'Bạn gửi PH'],
        ['Xuất điểm, lịch Test', 'Head hoặc GV cần tệp', 'Khi được nhờ', 'Người nhờ'],
        ['Sửa thông tin, chuyển lớp, tạm dừng HV', 'TVV hoặc Head nhờ', 'Khi được nhờ', 'Chuyển lớp: GVCN cũ, TVV, BPXL có việc'],
      ] },
      { loai: 'viec', ten: 'Từng việc của Admin', ds: [
        { nhom: 'Điểm và báo cáo' },
        { ten: 'Xem hôm nay thiếu gì', anh: 'ad-tq', o: 'Tổng quan', buoc: ['Bấm **Điểm chưa đủ**: lớp nào, ai chưa nhập, hạn ngày nào.', 'Bấm mã lớp ở **Lớp cần chú ý** để mở hồ sơ lớp.', 'Bấm **Việc của tôi** để mở Công việc.', 'Đọc **Tình hình** hai tuần gần nhất.'], xong: 'biết cần nhắc GV nào.' },
        { ten: 'Nhập điểm giúp GV', anh: 'ad-diem', o: 'Công việc › Điểm', buoc: ['Xem GV nào phụ trách. GV có bài thì nhắc GV nhập, chưa có thì nhập giúp.', 'Bấm ô điểm, gõ điểm. Writing, Speaking cần đủ các tiêu chí.', 'Lớp có nhiều bài thì bấm **Mở lưới đầy đủ**.', 'Bấm **Việc tiếp** để sang lớp sau.'], xong: 'thấy **Đã lưu**. Còn thiếu tiêu chí thì web ghi **Đã lưu nháp**.', nham: 'bấm lại ô điểm rồi sửa, bấm **Hoàn tác** nếu vừa sửa sai.' },
        { ten: 'Theo dõi Báo cáo PH', anh: 'ad-theo', o: 'Công việc › Báo cáo PH', buoc: ['Xem lớp nào còn thiếu.', 'Xem phần nào thiếu, ai viết, hạn ngày nào.', 'Nhắc người viết ở **Bình luận**.'], xong: 'các lớp đủ thì việc tự chuyển thành hoàn thành.' },
        { ten: 'Xuất Báo cáo PH', anh: 'ad-xuat', o: 'Hồ sơ lớp › Báo cáo', buoc: ['Chọn đợt. Lớp Fast Track: tab tên **Báo cáo tháng/tuần**.', 'Xem lớp đã đủ chưa.', 'Bỏ tích **Ghi điểm** nếu không gửi điểm. Tích **Chỉ tiếng Anh** nếu cần.', 'Bấm **Xuất Excel lớp** hoặc **Xuất PDF lớp**.', 'Một HV thì bấm **Excel** hoặc **PDF** ở dòng HV.'], xong: 'thấy **Đã tạo** và tên tệp.' },
        { ten: 'Xuất điểm, lịch Test', anh: 'hd-xuattest', o: 'Test › Xuất Excel…', buoc: ['Chọn **Điểm Test** hoặc **Lịch Test**.', 'Chọn lớp và thời gian.', 'Chọn **Chỉ lượt đủ điểm** nếu bỏ lượt còn thiếu.', 'Bấm **Xuất Excel**.'], xong: 'tệp tải về máy.' },
        { ten: 'Xem Phân tích', anh: 'hd-pt', o: 'Phân tích', buoc: ['Chọn mục cần xem.', 'Chọn khoảng tuần.', 'Bấm vào số để xem danh sách HV.', 'Bấm **Xuất Excel** để lấy tệp.'], xong: 'có số theo đúng khoảng tuần.' },
        { nhom: 'Hồ sơ HV' },
        { ten: 'Sửa thông tin HV', anh: 'ad-sua', o: 'Hồ sơ HV › ⋯ › Sửa thông tin', buoc: ['Sửa liên hệ.', 'Chọn lộ trình HV đang học.', 'Ghi **Dự kiến thi**. Target thì TVV hoặc Head sửa.', 'Bấm **Lưu**.'], xong: 'thấy **Đã lưu**.', nham: 'bấm **Hoàn tác**. Về sau xem **⋯ › Lịch sử** rồi sửa lại.' },
        { ten: 'Chuyển lớp', anh: 'chuyen-lop', o: 'Hồ sơ HV › ⋯ › Chuyển lớp…', buoc: ['Gõ mã lớp chuyển đến.', 'Chọn **Tuần bắt đầu**.', 'Ghi **Lý do**.', 'Bấm **Chuyển từ …**, rồi **Chuyển và giao việc**.'], xong: 'hồ sơ HV ghi **Sắp chuyển**. GVCN cũ, TVV, BPXL có việc.', nham: 'bấm **Hoàn tác**, hoặc **Huỷ quyết định** trước tuần chuyển.' },
        { ten: 'Tạm dừng, kết thúc học', anh: 'tam-dung', o: 'Hồ sơ HV › ⋯ › Tạm dừng / Kết thúc học', buoc: ['Chọn **Từ ngày**.', 'Ghi **Lý do**.', 'HV sẽ học lại thì để tích **Có thể quay lại học**. Nghỉ hẳn thì bỏ tích.', 'Bấm **Tạm dừng** hoặc **Kết thúc học**.'], xong: 'HV vào Lưu trữ, việc của HV ẩn đi.', nham: 'bấm **Hoàn tác**, hoặc bấm **Quay lại học** trong Lưu trữ.' },
        { ten: 'Ghi kết quả thi thật', anh: 'ad-kq', o: 'Hồ sơ HV › ⋯ › Kết quả thi thật', buoc: ['Ghi **Ngày thi**.', 'HV bỏ thi thì tích **Không thi**.', 'Gõ điểm bốn kỹ năng. Overall tự tính.', 'Bấm **Lưu điểm**.'], xong: 'thấy **Đã lưu kết quả thi thật**. TVV chọn bước tiếp cho HV.', nham: 'bấm **Hoàn tác**, hoặc mở lại và bấm **Sửa**.' },
      ] },
      { loai: 'cuoi', gap: [
        ['Điểm GV nhập sai', 'Bấm ô điểm, sửa, ghi **Lý do sửa** nếu cần. Số cũ nằm ở **Lịch sử** trong ô điểm.'],
        ['Lớp nghỉ, không viết báo cáo đợt này', 'Hồ sơ lớp › Báo cáo › **Không báo cáo đợt này**.'],
        ['Phần báo cáo ghi **Chưa phân công**', 'Lớp thiếu GV môn đó. Báo Head phân công.'],
        ['HV cần thi sang tuần khác', '**Kế hoạch Test**, bấm ô MT của HV, bấm **Dời**.'],
      ], khong: [
        ['Viết nhận xét trong Báo cáo PH', 'GV từng môn và GVCN'],
        ['Sửa Target', 'TVV, Head'],
        ['Case, vi phạm, SOS', 'GVCN và GV'],
        ['Tài khoản, quyền', 'Quản trị'],
      ] },
    ] },
  ],
};
