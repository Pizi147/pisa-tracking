/* v30 · DỮ LIỆU MẪU — tên lấy từ seed demo của repo (server/src/seed), KHÔNG dùng tên trong ảnh bản chính.
   Hôm nay: thứ Hai 30/11/2026 (W1 DEC), chi nhánh Monbay. Hạn: < 30/11 quá hạn · 30/11–02/12 gần · còn lại thường. */
const HOM_NAY = '2026-11-30';

/* ---------- người ---------- */
const NG = {
  ha:   { ten: 'Trần Ngọc Hà',    vai: 'GVCN',     ghi: 'GVCN MB FT 101 · dạy L, R, chấm S' },
  khoa: { ten: 'Lê Minh Khoa',    vai: 'GVBM',     ghi: 'GV Writing' },
  hth:  { ten: 'Hoàng Thị Hà',    vai: 'GV Speaking' },
  ninh: { ten: 'Bùi Thu Ninh',    vai: 'GVCN',     ghi: 'GVCN MB BE 03' },
  anh:  { ten: 'Dương Ngọc Ánh',  vai: 'GV cũ',    ghi: 'đã chuyển sang MB FT 104 từ W3 NOV' },
  vy:   { ten: 'Nguyễn Khánh Vy', vai: 'Head',     ghi: 'Head · cũng dạy R lớp MB FT 102' },
  mai:  { ten: 'Phan Mai',        vai: 'TVV' },
  tung: { ten: 'Ngô Thanh Tùng',  vai: 'Lead TVV' },
  tam:  { ten: 'Lý Thanh Tâm',    vai: 'Admin' },
  trang:{ ten: 'Lương Thu Trang', vai: 'BPXL' },
  cx:   { ten: 'Vũ Thanh Tâm',    vai: 'CX' },
  binh: { ten: 'Hoàng Quốc Bình', vai: 'GĐCN' },
};
const ten = (k) => (NG[k] ? NG[k].ten : k);
/* vai xem thử: pv = phạm vi có; ql = quản lý (sửa mọi việc trong quyền); sua(v) = nhóm việc sửa được khi không giữ */
const VAI = {
  gv:    { nguoi: 'ha',    nhan: 'GV / GVCN', pv: ['toi'],              tao: '+ Task' },
  head:  { nguoi: 'vy',    nhan: 'Head',      pv: ['toi', 'gv', 'tat'], tao: '+ Giao việc', ql: true, duyet: true },
  tvv:   { nguoi: 'mai',   nhan: 'TVV',       pv: ['toi'] },
  admin: { nguoi: 'tam',   nhan: 'Admin',     pv: ['toi', 'tat'],       sua: ['cham', 'bcph'] },
  bpxl:  { nguoi: 'trang', nhan: 'BPXL',      pv: ['toi'],              an: ['case', 'ythuc-noi'] },
  cx:    { nguoi: 'cx',    nhan: 'CX',        pv: ['toi', 'tat'],       tao: '+ Giao việc', ql: true, duyet: true, khongHt: true },
  gdcn:  { nguoi: 'binh',  nhan: 'GĐCN',      pv: ['toi', 'tat'],       tao: '+ Giao việc', ql: true, duyet: true },
};

/* ---------- sáu nhóm + mục (tên hành động nằm ở tiêu đề mục, không lặp trên dòng) ---------- */
const NHOM = [
  { id: 'cham',  ten: 'Chấm bài',            muc: ['Mock Test', 'Progress / Final', 'Checkpoint', 'Speaking', 'MT cũ'] },
  { id: 'case',  ten: 'Case & phương án',    muc: ['Mô tả Case', 'Phương án', 'Kết quả PA'] },
  { id: 'ythuc', ten: 'Ý thức & phối hợp',   muc: ['Xử lý vi phạm', 'Đã thực hiện', 'Vi phạm bị trả lại', 'Cấp bậc HV cũ', 'Tình hình học tập', 'Phối hợp SOS', 'Báo PH', 'Xếp lịch họp', 'Kết quả meeting'] },
  { id: 'bcph',  ten: 'Báo cáo PH',          muc: ['Viết báo cáo', 'Báo cáo quá hạn', 'Xuất báo cáo'] },
  { id: 'hoso',  ten: 'Hồ sơ & lộ trình',    muc: ['Bàn giao', 'Chốt lộ trình', 'Xét lại lộ trình', 'Xét kỳ vọng sau lên FT', 'Chốt ngày thi', 'Kết quả thi thật', 'Chọn bước tiếp', 'Lịch MT', 'Bổ sung hồ sơ', 'Phân công', 'Nhận thông tin', 'Báo PH · Chuyển lớp'] },
  { id: 'vanhanh', ten: 'Việc vận hành',     muc: ['Cơ sở vật chất', 'Sự kiện', 'Không phân loại'] },
];
const DON_VI = { 'Mock Test': 'bài', 'Progress / Final': 'bài', Checkpoint: 'bài', Speaking: 'bài' }; /* mục còn lại: HV */

/* ---------- VIỆC ----------
   id · ma (dòng kiểm kê) · n nhóm · m mục · lop · hv (tên | mảng tên) · sl (số bài khi là lô chấm) · ct (chi tiết phân biệt bài)
   giu (người giữ) · han · sos · khan · giao (người giao) · pn (thân panel) · cha (id việc cha) · tuyen (id tuyến) · xong · nhap · dt (đổi trang ›) · bph (lọc Báo PH) */
const HV25 = ['Bùi Hải Yến', 'Bùi Khánh Linh', 'Bùi Minh Châu', 'Bùi Quang Minh', 'Bùi Thảo Vy', 'Dương Minh Quân', 'Dương Tuấn Kiên', 'Hoàng Bảo Ngọc', 'Hoàng Quang Dũng', 'Hoàng Thanh Mai', 'Lê Hoàng Anh', 'Lê Hoàng Sơn', 'Lê Lan Hương', 'Lê Minh Châu', 'Lê Minh Khang', 'Lê Minh Phúc', 'Lê Minh Đức', 'Lê Ngọc Mai', 'Lê Quang Huy', 'Lê Thanh Bình', 'Lê Thu Thảo', 'Lý Minh Châu', 'Lý Minh Khang', 'Lý Thanh Trúc', 'Trần Hoàng Bảo Ngọc Khánh Linh'];
const HV_DAI = 'Trần Hoàng Bảo Ngọc Khánh Linh';
const VIEC = [
  /* === Chấm bài === */
  { id: 'c1', ma: 'C1', n: 'cham', m: 'Mock Test', lop: 'MB FT 101', hv: ['Nguyễn Minh An', 'Trần Bảo Long', 'Phạm Gia Hân', 'Lê Hoàng Anh', 'Ngô Bảo Châu', HV_DAI], sl: 11, ct: 'W4 NOV · MT2 · L R', giu: 'ha', han: '2026-12-02', pn: 'luoi' },
  { id: 'c1b', ma: 'C1', n: 'cham', m: 'Mock Test', lop: 'MB FT 102', hv: HV25, sl: 50, ct: 'W4 NOV · MT1 · L R', giu: 'ha', han: '2026-12-02', pn: 'luoi' },
  { id: 'c6', ma: 'C6', n: 'cham', m: 'Mock Test', lop: 'MB FT 101', hv: ['Nguyễn Minh An', 'Trần Bảo Long', 'Phạm Gia Hân', 'Lê Hoàng Anh', 'Ngô Bảo Châu', HV_DAI], sl: 12, ct: 'W4 NOV · MT2 · W1 W2', giu: 'khoa', han: '2026-11-25', pn: 'luoi', xd: 1 },
  { id: 'c7', ma: 'C7', n: 'cham', m: 'Mock Test', lop: 'MB FT 104', hv: ['Phan Khánh Linh', 'Bùi Minh Châu', 'Lý Minh Khang'], sl: 3, ct: 'W3 NOV · MT3 · R', giu: 'anh', han: '2026-11-26', pn: 'luoi' },
  { id: 'c2', ma: 'C2', n: 'cham', m: 'Progress / Final', lop: 'MB BE 03', hv: ['Hoàng Bảo Ngọc', 'Dương Minh Quân', 'Tô Gia Hân', 'Nguyễn Hà My'], sl: 4, ct: 'W4 NOV · Progress · Listening', giu: 'ha', han: '2026-12-02', pn: 'luoi' },
  { id: 'c2b', ma: 'C2', n: 'cham', m: 'Progress / Final', lop: 'MB FOU 23', hv: ['Phan Thảo Nhi', 'Lê Thu Thảo', 'Trần Hải Đăng', 'Ngô Gia Hân'], sl: 4, ct: 'W3 OCT · Final · Reading', giu: 'anh', han: '2026-10-28', pn: 'luoi', ghiC: 'GV cũ · lớp đã kết thúc' },
  { id: 'c3', ma: 'C3', n: 'cham', m: 'Checkpoint', lop: 'MB ELE 02', hv: ['Phạm Bảo Ngọc', 'Trần Mai Anh'], sl: 2, ct: 'W4 NOV · Checkpoint 2 · Writing', giu: 'khoa', han: '2026-12-02', pn: 'luoi' },
  { id: 'c4', ma: 'C4', n: 'cham', m: 'Speaking', lop: 'MB FT 101', hv: ['Nguyễn Minh An', 'Trần Bảo Long', 'Phạm Gia Hân', 'Lê Hoàng Anh'], sl: 4, ct: 'W4 NOV · MT2', giu: 'hth', chung: 1, han: null, pn: 'speaking' },
  { id: 'c4b', ma: 'C4', n: 'cham', m: 'Speaking', lop: 'MB FT 102', hv: ['Bùi Hải Yến', 'Bùi Khánh Linh', 'Lê Hoàng Sơn'], sl: 3, ct: 'W4 NOV · MT1', giu: 'hth', chung: 1, han: null, pn: 'speaking' },
  { id: 'c5', ma: 'C5', n: 'cham', m: 'Speaking', lop: 'MB FT 104', hv: ['Phan Khánh Linh', 'Lý Minh Khang'], sl: 2, ct: 'W3 NOV · MT3', giu: null, chung: 1, han: '2026-11-25', pn: 'speaking' },
  /* Speaking chi nhánh khác (cn): chỉ hiện ở mục "CN khác", không đếm vào việc của chi nhánh mình */
  { id: 'cn1', ma: 'C5', n: 'cham', m: 'Speaking', cn: 'HD', lop: 'HD FT 21', hv: ['Phan Thảo Nhi', 'Lê Thu Thảo', 'Trần Hải Đăng'], sl: 3, ct: 'W4 NOV · MT2', giu: null, chung: 1, han: null, pn: 'speaking' },
  { id: 'cn2', ma: 'C5', n: 'cham', m: 'Speaking', cn: 'HD', lop: 'HD BE 12', hv: ['Dương Minh Quân', 'Hoàng Bảo Ngọc'], sl: 2, ct: 'W4 NOV · Progress', giu: null, chung: 1, han: null, pn: 'speaking' },
  { id: 'cn3', ma: 'C5', n: 'cham', m: 'Speaking', cn: 'BC', lop: 'BC FT 07', hv: ['Ngô Gia Hân', 'Nguyễn Hà My', 'Tô Gia Hân', 'Bùi Hải Yến'], sl: 4, ct: 'W4 NOV · MT1', giu: null, chung: 1, han: null, pn: 'speaking' },
  { id: 'c8', ma: 'C8', n: 'cham', m: 'MT cũ', lop: 'MB FT 101', hv: ['Lê Hoàng Anh', 'Ngô Bảo Châu', 'Phạm Gia Hân'], sl: 3, ct: 'MT1', giu: 'ha', han: null, dt: 'Lưới điểm MT cũ' },

  /* === Case & phương án === */
  /* CASE (chủ SP 01/12): mỗi Case = HV × kỹ năng, MỘT tuyến Case → Phương án → Kết quả PA. Việc chỉ là "việc tiếp" của Case; panel luôn mở thân Case.
     buoc: mo-ta · xac-nhan (Progress) · xac-nhan-s (S chấm chéo) | them-pa · xn-pa · chon-pa | ket-qua · kq-cuoi · mini. kn = kỹ năng (ô chữ riêng). pa = các PA của Case. */
  { id: 'k2', ma: 'K2', n: 'case', m: 'Mô tả Case', lop: 'MB FT 101', hv: 'Nguyễn Minh An', sos: 3, kn: 'Reading', ct: 'W4 NOV · MT2', giu: 'ha', han: '2026-11-27', pn: 'case', buoc: 'mo-ta' },
  { id: 'k2b', ma: 'K2', n: 'case', m: 'Mô tả Case', lop: 'MB FT 101', hv: ['Trần Bảo Long', 'Phạm Gia Hân', 'Lê Hoàng Anh'], daHv: ['Lê Hoàng Anh'], sos: 2, kn: 'Listening', ct: 'W4 NOV · MT2', giu: 'ha', han: '2026-12-04', pn: 'case', buoc: 'mo-ta' },
  { id: 'k1', ma: 'K1', n: 'case', m: 'Mô tả Case', lop: 'MB BE 03', hv: 'Hoàng Bảo Ngọc', kn: 'Grammar', ct: 'Progress', giu: 'ninh', han: '2026-12-01', pn: 'case', buoc: 'xac-nhan' },
  { id: 'k3', ma: 'K3', n: 'case', m: 'Mô tả Case', lop: 'MB FT 101', hv: 'Trần Bảo Long', sos: 2, kn: 'Speaking', ct: 'W4 NOV · MT2 · chấm chéo', giu: 'hth', han: '2026-12-03', pn: 'case', buoc: 'xac-nhan-s' },
  { id: 'k6', ma: 'K6', n: 'case', m: 'Phương án', lop: 'MB ELE 02', hv: 'Phạm Bảo Ngọc', kn: 'Writing', ct: 'Case tạo tay', giu: 'khoa', han: '2026-11-30', pn: 'case', buoc: 'them-pa' },
  { id: 'k4', ma: 'K4', n: 'case', m: 'Phương án', lop: 'MB FT 101', hv: ['Trần Bảo Long', 'Phạm Gia Hân', 'Lê Hoàng Anh', 'Ngô Bảo Châu'], sos: 2, kn: 'Reading', ct: 'W4 NOV · MT2', giu: 'ha', han: '2026-12-01', pn: 'case', buoc: 'xn-pa' },
  { id: 'k5', ma: 'K5', n: 'case', m: 'Phương án', lop: 'MB FT 101', hv: 'Ngô Bảo Châu', sos: 2, kn: 'Writing', ct: 'W4 NOV · MT2 · chọn PA', giu: 'khoa', han: '2026-12-05', pn: 'case', buoc: 'chon-pa' },
  { id: 'k7', ma: 'K7', n: 'case', m: 'Kết quả PA', lop: 'MB FT 101', hv: 'Nguyễn Minh An', sos: 3, kn: 'Listening', ct: 'Học Tutor · kỳ 2', giu: 'ha', han: '2026-12-01', pn: 'case', buoc: 'ket-qua', ky: 2, nguon: 'MT1 · W4 OCT',
    pa: [{ loai: 'Học Tutor', qc: 1, nd: 'Kèm Listening 1–1 với Tutor, 2 buổi / tuần.', moc: 'đến MT3', buoi: '3 / 10', tt: 'dang', kq: [['Kỳ 1', '17/11/2026', 'Tiến bộ một phần', 'Nghe được ý chính Section 1–2, còn hụt Section 3.']] },
         { loai: 'Tăng cường bài tập', nd: 'Dictation 15 phút mỗi ngày.', moc: 'đến 12/12/2026', day: 'Trần Ngọc Hà', tt: 'dang', kq: [] }] },
  { id: 'k7b', ma: 'K7', n: 'case', m: 'Kết quả PA', lop: 'MB FT 101', hv: 'Ngô Bảo Châu', sos: 2, kn: 'Listening', ct: 'Tăng cường bài tập · kết quả cuối', giu: 'ha', han: '2026-12-01', pn: 'case', buoc: 'kq-cuoi', nhap: 1, nguon: 'MT1 · W4 OCT',
    pa: [{ loai: 'Tăng cường bài tập', nd: 'Luyện Section 3–4, 3 bài / tuần.', moc: 'đến MT2', day: 'Trần Ngọc Hà', tt: 'dang', kq: [['Kỳ 1', '03/11/2026', 'Tiến bộ một phần', 'Bớt sai chính tả, còn chậm ở Section 4.'], ['Kỳ 2', '17/11/2026', 'Tiến bộ rõ', 'MT2 Listening đạt kỳ vọng.']] }] },
  { id: 'k7c', ma: 'K7', n: 'case', m: 'Kết quả PA', lop: 'MB FT 102', hv: 'Bùi Khánh Linh', kn: 'Writing', ct: 'Học Tutor · kỳ 2', giu: 'khoa', han: '2026-12-08', pn: 'case', buoc: 'ket-qua', ky: 2, n90: 1, nguon: 'MT1 · W4 OCT',
    pa: [{ loai: 'Học Tutor', qc: 1, nd: 'Tutor chữa Task 2 mỗi tuần.', moc: 'đến MT3', buoi: '2 / 10', tt: 'dang', kq: [['Kỳ 1', '27/10/2026', 'không ghi', 'Quá hạn 30 ngày.']] }] },
  { id: 'k8', ma: 'K8', n: 'case', m: 'Kết quả PA', lop: 'MB FT 104', hv: 'Phan Khánh Linh', kn: 'Reading', ct: 'Điều chỉnh cách dạy · kỳ 1 · GV cũ', giu: 'anh', han: '2026-12-01', pn: 'case', buoc: 'ket-qua', ky: 1, nguon: 'MT2 · W3 NOV',
    pa: [{ loai: 'Điều chỉnh cách dạy', nd: 'Thêm 10 phút skimming đầu giờ.', moc: 'đến MT3', day: 'Dương Ngọc Ánh', tt: 'dang', kq: [] }] },
  { id: 'k7d', ma: 'K7', n: 'case', m: 'Kết quả PA', lop: 'MB FT 102', hv: ['Bùi Hải Yến', 'Lê Hoàng Sơn'], sos: 1, kn: 'Reading', ct: 'Xếp tự học · kỳ 1', giu: 'vy', han: '2026-12-01', pn: 'case', buoc: 'ket-qua', ky: 1, nguon: 'MT1 · W4 NOV',
    pa: [{ loai: 'Xếp tự học', qc: 1, nd: 'Tự học Reading theo lộ trình, nộp bài hằng tuần.', moc: '1 tháng', buoi: '4', tt: 'dang', kq: [] }] },
  { id: 'k9', ma: 'K9', n: 'case', m: 'Kết quả PA', lop: 'MB BE 03', hv: 'Dương Minh Quân', kn: 'Grammar', ct: 'Bổ trợ miễn phí · Mini Test', giu: 'ninh', han: '2026-12-02', pn: 'case', buoc: 'mini', nguon: 'Final · W2 NOV',
    pa: [{ loai: 'Bổ trợ miễn phí', may: 1, nd: '4 buổi Grammar sau Final.', moc: 'đến Mini Test', buoi: '4 / 4', day: 'Bùi Thu Ninh', tt: 'xong', kq: [['Kỳ 1', '14/11/2026', 'Tiến bộ một phần', 'Nắm thì hiện tại, còn nhầm quá khứ.'], ['Kỳ 2', '28/11/2026', 'Tiến bộ rõ', 'Làm đúng 8/10 bài câu điều kiện.']] }] },

  /* === Ý thức & phối hợp === */
  { id: 'y1', ma: 'Y1', n: 'ythuc', m: 'Xử lý vi phạm', lop: 'MB FT 101', hv: 'Lê Hoàng Anh', ct: '3 vi phạm / 2 tuần', giu: 'ha', han: '2026-12-01', pn: 'xu-ly', tuyen: 'vp1' },
  { id: 'y1b', ma: 'Y1b', n: 'ythuc', m: 'Xử lý vi phạm', lop: 'MB BE 03', hv: ['Tô Gia Hân', 'Nguyễn Hà My', 'Hoàng Bảo Ngọc'], ct: '', giu: 'ninh', han: '2026-11-28', pn: 'xu-ly-lo' },
  { id: 'y2', ma: 'Y2', n: 'ythuc', m: 'Đã thực hiện', lop: 'MB FT 101', hv: 'Ngô Bảo Châu', ct: 'WL 2 · Head duyệt 27/11/2026', giu: 'ha', han: '2026-12-02', pn: 'da-thuc-hien', tuyen: 'vp2' },
  { id: 'y6a', ma: 'Y6a', n: 'ythuc', m: 'Vi phạm bị trả lại', lop: 'MB FT 101', hv: 'Phạm Gia Hân', ct: '', giu: 'khoa', han: '2026-12-02', pn: 'tra-lai', khan: 1, giao: 'mai', tuyen: 'vp3' },
  { id: 'y6b', ma: 'Y6b', n: 'ythuc', m: 'Vi phạm bị trả lại', lop: 'MB BE 03', hv: 'Tô Gia Hân', ct: 'Cả lần xử lý', giu: 'ninh', han: '2026-12-03', pn: 'tra-lai', caLan: 1, giao: 'cx' },
  { id: 'y3', ma: 'Y3', n: 'ythuc', m: 'Cấp bậc HV cũ', lop: 'MB FT 102', hv: ['Bùi Hải Yến', 'Lê Hoàng Sơn'], ct: '', giu: 'vy', han: null, pn: 'khai-bac' },
  { id: 'y5', ma: 'Y5', n: 'ythuc', m: 'Tình hình học tập', lop: 'MB FT 101', hv: 'Trần Bảo Long', ct: '', giu: 'ha', han: '2026-12-01', pn: 'tinh-hinh', giao: 'mai', tuyen: 'th1' },
  /* N91: việc cha SOS · {HV} + việc con hiện NGAY */
  { id: 'sos1', ma: 'N91', n: 'ythuc', m: 'Phối hợp SOS', lop: 'MB FT 101', hv: 'Nguyễn Minh An', sos: 3, ct: 'W4 NOV · MT2', giu: 'ha', han: '2026-12-02', pn: 'sos-cha', laCha: 1, tuyen: 'sos1' },
  { id: 'sos1a', ma: 'Y7', n: 'ythuc', m: 'Phối hợp SOS', lop: 'MB FT 101', hv: 'Nguyễn Minh An', sos: 3, ct: 'Trao đổi ngắn với HV', giu: 'ha', han: '2026-12-02', pn: 'sos-con', cha: 'sos1', tuyen: 'sos1' },
  { id: 'sos1b', ma: 'B4', n: 'ythuc', m: 'Báo PH', lop: 'MB FT 101', hv: 'Nguyễn Minh An', sos: 3, ct: 'SOS 3 · Trao đổi gia đình', giu: 'mai', han: '2026-12-02', pn: 'bao-ph', cha: 'sos1', tuyen: 'sos1', bph: 1, khan: 1, giao: 'vy', doiLich: 1 },
  { id: 'sos1c', ma: 'M2', n: 'ythuc', m: 'Xếp lịch họp', lop: 'MB FT 101', hv: 'Nguyễn Minh An', sos: 3, ct: 'Meeting CX / GĐCN', giu: 'trang', han: '2026-12-02', pn: 'xep-lich', cha: 'sos1', tuyen: 'sos1', xong: 1, lich: '02/12/2026 18:00', doi: '29/11/2026 từ 01/12/2026 17:30' },
  { id: 'sos1d', ma: 'M3', n: 'ythuc', m: 'Kết quả meeting', lop: 'MB FT 101', hv: 'Nguyễn Minh An', sos: 3, ct: 'Meeting CX / GĐCN', giu: 'binh', han: '2026-12-02', pn: 'ket-qua-hop', cha: 'sos1', tuyen: 'sos1' },
  { id: 'sos2', ma: 'N91', n: 'ythuc', m: 'Phối hợp SOS', lop: 'MB FT 102', hv: HV_DAI, sos: 3, ct: 'W4 NOV · MT1', giu: 'vy', han: '2026-11-27', pn: 'sos-cha', laCha: 1, chaXong: 1, khan: 1, tuyen: 'sos2' },
  { id: 'sos2b', ma: 'B4', n: 'ythuc', m: 'Báo PH', lop: 'MB FT 102', hv: HV_DAI, sos: 3, ct: 'SOS 3 · Trao đổi gia đình', giu: 'mai', han: '2026-11-27', pn: 'bao-ph', cha: 'sos2', tuyen: 'sos2', bph: 1, lan: 2 },
  { id: 'sos2c', ma: 'M2', n: 'ythuc', m: 'Xếp lịch họp', lop: 'MB FT 102', hv: HV_DAI, sos: 3, ct: 'Meeting CX / GĐCN', giu: 'trang', han: '2026-11-27', pn: 'xep-lich', cha: 'sos2', tuyen: 'sos2', chaKhan: 1 },
  /* PTA chốt 30/11: KHÔNG còn lô Phối hợp SOS theo lớp — mỗi HV một việc chính "SOS · {HV}" */
  { id: 'b1', ma: 'B1', n: 'ythuc', m: 'Báo PH', lop: 'MB FT 101', hv: 'Ngô Bảo Châu', ct: 'Vi phạm · WL 2', giu: 'mai', han: '2026-12-02', pn: 'bao-ph', bph: 1, tuyen: 'vp2' },
  { id: 'b2', ma: 'B2', n: 'ythuc', m: 'Báo PH', lop: 'MB BE 03', hv: 'Nguyễn Hà My', ct: 'Báo lại · thu hồi xử lý', giu: 'mai', han: '2026-12-03', pn: 'bao-ph', bph: 1 },
  { id: 'b3', ma: 'B3', n: 'ythuc', m: 'Báo PH', lop: 'MB FT 101', hv: 'Trần Bảo Long', ct: 'Tình hình học tập · GV gửi', giu: 'mai', han: '2026-12-04', pn: 'bao-ph', bph: 1, choGv: 1 },
  { id: 'b5', ma: 'B5', n: 'ythuc', m: 'Báo PH', lop: 'MB BE 03', hv: ['Hoàng Bảo Ngọc', 'Dương Minh Quân', 'Tô Gia Hân', 'Nguyễn Hà My'], ct: 'Kết quả Progress', giu: 'mai', han: '2026-12-04', pn: 'bao-ph-lo', bph: 1 },
  { id: 'y9', ma: 'Y9', n: 'ythuc', m: 'Báo PH', lop: 'MB FT 104', hv: 'Lý Minh Khang', sos: 3, ct: 'Meeting · họp 03/12/2026 17:30', giu: 'tung', han: '2026-12-01', pn: 'bao-ph', bph: 1, ghiC: 'HV chưa có TVV → Lead TVV' },
  { id: 'm2', ma: 'M2', n: 'ythuc', m: 'Xếp lịch họp', lop: 'MB FT 104', hv: 'Lý Minh Khang', sos: 3, ct: 'Meeting CX / GĐCN', giu: 'trang', han: '2026-11-28', pn: 'xep-lich', lich: '03/12/2026 17:30', xong: 1 },
  { id: 'm3', ma: 'M3', n: 'ythuc', m: 'Kết quả meeting', lop: 'MB FT 104', hv: 'Lý Minh Khang', sos: 3, ct: 'Họp 03/12/2026 17:30', giu: 'binh', han: '2026-12-11', pn: 'ket-qua-hop' },
  { id: 'gt1', ma: 'V2', n: 'ythuc', m: 'Xếp lịch họp', lop: 'MB BE 03', hv: 'Tô Gia Hân', ten: 'Hẹn PH gặp GVCN', ct: '', giu: 'trang', han: '2026-12-03', pn: 'tay', giao: 'vy', khan: 1 },

  /* === Báo cáo PH === */
  { id: 'r1', ma: 'R1', n: 'bcph', m: 'Viết báo cáo', lop: 'MB FT 101', hv: ['Nguyễn Minh An', 'Trần Bảo Long', 'Phạm Gia Hân', 'Lê Hoàng Anh', 'Ngô Bảo Châu', HV_DAI], ct: 'Tháng 11 · Chung + L R', giu: 'ha', han: '2026-11-30', pn: 'bcph', nhap: 1 },
  { id: 'r1b', ma: 'R1', n: 'bcph', m: 'Viết báo cáo', lop: 'MB FT 101', hv: ['Nguyễn Minh An', 'Trần Bảo Long', 'Phạm Gia Hân'], ct: 'Tháng 11 · Writing', giu: 'khoa', han: '2026-11-30', pn: 'bcph' },
  { id: 'r1c', ma: 'R1', n: 'bcph', m: 'Viết báo cáo', lop: 'MB FT 104', hv: ['Phan Khánh Linh', 'Bùi Minh Châu'], ct: 'Tháng 11 · Reading · GV cũ', giu: 'anh', han: '2026-11-30', pn: 'bcph' },
  { id: 'r1d', ma: 'R1', n: 'bcph', m: 'Viết báo cáo', lop: 'MB FT 102', hv: ['Bùi Hải Yến', 'Bùi Khánh Linh', 'Lê Hoàng Sơn', 'Lê Lan Hương'], ct: 'Tháng 11 · Reading', giu: 'vy', han: '2026-11-30', pn: 'bcph' },
  { id: 'r2', ma: 'R2', n: 'bcph', m: 'Báo cáo quá hạn', lop: 'MB BE 03', hv: ['Hoàng Bảo Ngọc', 'Tô Gia Hân'], ct: 'W3 NOV · Progress · thiếu 2 HV', giu: 'vy', han: '2026-11-20', pn: 'bcph-nhac' },
  { id: 'r3', ma: 'R3', n: 'bcph', m: 'Xuất báo cáo', lop: 'MB FOU 23', hv: ['Phan Thảo Nhi', 'Lê Thu Thảo', 'Trần Hải Đăng', 'Ngô Gia Hân'], ct: 'Final · đủ 26/11/2026', giu: 'tam', han: null, pn: 'bcph-xuat' },
  { id: 'r3b', ma: 'R3', n: 'bcph', m: 'Xuất báo cáo', lop: 'MB ELE 02', hv: ['Phạm Bảo Ngọc', 'Trần Mai Anh'], ct: 'Tháng 11 · Đã xuất 28/11/2026 · Lý Thanh Tâm', giu: 'tam', han: null, pn: 'bcph-xuat', xong: 1 },
  { id: 'r4', ma: 'R4', n: 'bcph', m: 'Xuất báo cáo', lop: 'MB BE 03', hv: ['Hoàng Bảo Ngọc', 'Tô Gia Hân'], ct: 'W3 NOV · Progress · thiếu 2 HV', giu: 'tam', han: '2026-11-27', pn: 'bcph-xuat', thieu: 1 },

  /* === Hồ sơ & lộ trình === */
  { id: 'h1', ma: 'H7', n: 'hoso', m: 'Bàn giao', lop: 'MB FOU 23', hv: ['Phan Thảo Nhi', 'Lê Thu Thảo', 'Trần Hải Đăng', 'Ngô Gia Hân', HV_DAI], ct: '→ MB BE 05 · GVCN · 2/5 HV', giu: 'ninh', han: '2026-12-01', pn: 'ban-giao' },
  { id: 'h1b', ma: 'H8', n: 'hoso', m: 'Bàn giao', lop: 'MB FOU 23', hv: ['Phan Thảo Nhi', 'Trần Hải Đăng', 'Ngô Gia Hân'], ct: '→ MB BE 05 · môn R · W', giu: 'khoa', han: '2026-12-01', pn: 'ban-giao-mon' },
  { id: 'h1c', ma: 'H9', n: 'hoso', m: 'Bàn giao', lop: 'MB FT 104', hv: ['Phan Khánh Linh', 'Bùi Minh Châu', 'Lý Minh Khang'], ct: 'Đổi GV · Reading → Trần Ngọc Hà', giu: 'anh', han: '2026-12-03', pn: 'ban-giao-mon', doiGv: 1 },
  { id: 'h2', ma: 'H2', n: 'hoso', m: 'Chốt lộ trình', lop: 'MB FOU 23', hv: ['Phan Thảo Nhi', 'Lê Thu Thảo', 'Trần Hải Đăng', 'Ngô Gia Hân'], ct: 'còn 2 HV chưa lệnh', giu: 'vy', han: '2026-12-03', pn: 'chot-lo-trinh' },
  { id: 'h3', ma: 'H3', n: 'hoso', m: 'Xét lại lộ trình', lop: 'MB BE 03', hv: ['Dương Minh Quân'], ct: 'Mini Test chưa đạt', giu: 'vy', han: '2026-12-02', pn: 'chot-lo-trinh', xetLai: 1 },
  { id: 'h4', ma: 'H1', n: 'hoso', m: 'Xét kỳ vọng sau lên FT', lop: 'MB BE 01', hv: HV25.slice(0, 6), ct: 'lên MB FT 102', giu: 'vy', han: null, pn: 'ky-vong' },
  { id: 'h5', ma: 'H4', n: 'hoso', m: 'Chốt ngày thi', lop: 'MB FT 101', hv: 'Lê Hoàng Anh', ct: 'Dự kiến 12/2026', giu: 'mai', han: null, pn: 'ngay-thi' },
  { id: 'h5b', ma: 'T2', n: 'hoso', m: 'Chốt ngày thi', lop: 'MB FT 102', hv: 'Lê Lan Hương', ct: 'Nhập dự kiến thi · PA tới lúc thi', giu: 'vy', han: null, pn: 'ngay-thi' },
  { id: 'h6', ma: 'H5', n: 'hoso', m: 'Kết quả thi thật', lop: 'MB FT 101', hv: 'Ngô Bảo Châu', ct: 'Thi 28/11/2026', giu: 'mai', han: null, pn: 'thi-that' },
  { id: 'h7', ma: 'H6', n: 'hoso', m: 'Chọn bước tiếp', lop: 'MB FT 102', hv: 'Bùi Khánh Linh', ct: 'Overall 6.5 · Target 6.5', giu: 'mai', han: '2026-11-29', pn: 'buoc-tiep' },
  { id: 't1', ma: 'T1', n: 'hoso', m: 'Lịch MT', lop: 'MB FT 101', hv: 'Nguyễn Minh An', sos: 3, ct: 'Xếp MT3 · PA chờ mốc', giu: 'vy', han: null, pn: 'lich-mt' },
  { id: 't1g', ma: 'T1', n: 'hoso', m: 'Lịch MT', lop: 'MB FT 102', hv: 'Lê Hoàng Sơn', ct: 'Xếp MT2 · PA chờ mốc', giu: 'trang', han: '2026-12-04', pn: 'lich-mt', giao: 'vy' },
  { id: 't3', ma: 'T3', n: 'hoso', m: 'Lịch MT', lop: 'MB FT 101', hv: 'Lê Hoàng Anh', ct: 'MT4 sau ngày thi 12/12/2026', giu: 'vy', han: null, pn: 'lich-mt', sauThi: 1 },
  { id: 'h8', ma: 'S1', n: 'hoso', m: 'Bổ sung hồ sơ', lop: 'MB FT 102', hv: ['Bùi Hải Yến', 'Lê Minh Phúc', 'Lý Thanh Trúc'], ct: 'thiếu Email · Target', giu: 'mai', han: null, pn: 'bo-sung' },
  { id: 'k10', ma: 'K10', n: 'hoso', m: 'Phân công', lop: 'MB ELE 02', hv: 'Trần Mai Anh', ct: 'Thiếu GV Speaking', giu: 'vy', han: null, pn: 'phan-cong' },
  { id: 'k10b', ma: 'K10b', n: 'hoso', m: 'Phân công', lop: 'MB FT 104', hv: 'Bùi Minh Châu', ct: 'Case chưa có người phụ trách', giu: 'vy', han: null, pn: 'phan-cong', chonNguoi: 1 },
  { id: 'y10a', ma: 'Y10a', n: 'hoso', m: 'Nhận thông tin', lop: 'MB BE 05', hv: ['Phan Thảo Nhi', 'Lê Thu Thảo', 'Trần Hải Đăng', 'Ngô Gia Hân', HV_DAI], ct: 'Chuyển lớp · từ W2 DEC', giu: 'trang', han: '2026-12-06', pn: 'nhan-tin', tuyen: 'cl1' },
  { id: 'y10b', ma: 'Y10b', n: 'hoso', m: 'Nhận thông tin', lop: 'MB FT 104', hv: [], ct: 'Đổi GV · Reading', giu: 'trang', han: '2026-12-06', pn: 'nhan-tin', doiGv: 1 },
  { id: 'b6', ma: 'B6', n: 'hoso', m: 'Báo PH · Chuyển lớp', lop: 'MB FOU 23', hv: ['Phan Thảo Nhi', 'Lê Thu Thảo', 'Trần Hải Đăng', 'Ngô Gia Hân', HV_DAI], ct: '→ MB BE 05 · gộp Kết quả Final', giu: 'mai', han: '2026-12-06', pn: 'bao-ph-lo', bph: 1, tuyen: 'cl1' },

  /* === Việc vận hành: việc tay, việc con 3 tầng, việc lặp === */
  { id: 'v1', ma: 'V1', n: 'vanhanh', m: 'Sự kiện', lop: '', hv: 'Chuẩn bị Workshop PH tháng 12', ct: '', giu: 'vy', han: '2026-12-10', pn: 'tay', giao: 'binh', laCha: 1 },
  { id: 'v1a', ma: 'V3', n: 'vanhanh', m: 'Sự kiện', lop: '', hv: 'Soạn nội dung trình bày', ct: 'việc con · 2 việc nhỏ', giu: 'ha', han: '2026-12-05', pn: 'tay', cha: 'v1', giao: 'vy', laCha: 1 },
  { id: 'v1a1', ma: 'V3', n: 'vanhanh', m: 'Sự kiện', lop: '', hv: 'Tổng hợp điểm MT 3 tháng', ct: 'việc con tầng 3', giu: 'khoa', han: '2026-12-03', pn: 'tay', cha: 'v1a', giao: 'ha' },
  { id: 'v1a2', ma: 'V3', n: 'vanhanh', m: 'Sự kiện', lop: '', hv: 'Chọn 3 bài Writing mẫu', ct: 'việc con tầng 3', giu: 'khoa', han: '2026-12-04', pn: 'tay', cha: 'v1a', giao: 'ha', xong: 1 },
  { id: 'v1b', ma: 'V3', n: 'vanhanh', m: 'Sự kiện', lop: '', hv: 'Gửi thư mời PH', ct: 'việc con', giu: 'mai', han: '2026-12-02', pn: 'tay', cha: 'v1', giao: 'vy', chaKhan: 0 },
  { id: 'v1c', ma: 'V3', n: 'vanhanh', m: 'Sự kiện', lop: '', hv: 'Đặt phòng + trà nước', ct: 'việc con', giu: 'tam', han: '2026-12-08', pn: 'tay', cha: 'v1', giao: 'vy', xong: 1 },
  { id: 'v5', ma: 'V5', n: 'vanhanh', m: 'Cơ sở vật chất', lop: '', hv: 'Kiểm tra loa phòng thi Listening', ct: 'lặp hằng tuần · kỳ W1 DEC', giu: 'tam', han: '2026-12-01', pn: 'tay', giao: 'vy', lap: 1 },
  { id: 'v6', ma: 'V1', n: 'vanhanh', m: 'Không phân loại', lop: 'MB FT 102', hv: 'Rà danh sách HV thi tháng 12', ct: '', giu: 'vy', han: '2026-12-04', pn: 'tay', giao: 'binh', khan: 1 },
  { id: 'v7', ma: 'V1', n: 'vanhanh', m: 'Không phân loại', lop: '', hv: 'In đề Mock Test W2 DEC', ct: 'Tạm ngưng · xem lại 02/12/2026', giu: 'tam', han: null, pn: 'tay', giao: 'vy' },
];

/* ---------- TUYẾN (N87: chỉ tuyến đã có). bước: [trạng thái, tên, chi tiết, người, ngày/hạn, kiểu hạn, id việc] ---------- */
const TUYEN = {
  sos1: { loai: 'Phối hợp SOS', ten: 'SOS · Nguyễn Minh An', lop: 'MB FT 101', hv: 'Nguyễn Minh An', theo: ['vy', 'cx', 'ha', 'mai'], buoc: [
    ['xong', 'Lên SOS 3', 'W4 NOV · MT2 · Overall 4.5', 'máy', '27/11/2026', '', '', [['Điểm', 'Overall 4.5 · kỳ vọng MT2 5.5 · Target 6.5'], ['Thiếu', 'Reading −1.5 · Writing −1.0 · Listening −0.5'], ['Nguồn', '2 MT liền dưới kỳ vọng']]],
    ['dang', 'Trao đổi ngắn với HV', '', 'ha', '02/12/2026', 'gan', 'sos1a'],
    ['dang', 'Báo PH', 'Trao đổi gia đình', 'mai', '02/12/2026', 'gan', 'sos1b'],
    ['xong', 'Xếp lịch họp', 'Meeting CX / GĐCN', 'trang', '29/11/2026', '', 'sos1c'],
    ['dang', 'Kết quả meeting', '', 'binh', '02/12/2026', 'gan', 'sos1d'],
  ] },
  sos2: { loai: 'Phối hợp SOS', ten: 'SOS · ' + HV_DAI, lop: 'MB FT 102', hv: HV_DAI, theo: ['vy', 'cx', 'ha'], buoc: [
    ['xong', 'Lên SOS 3', 'W4 NOV · MT1', 'máy', '22/11/2026', '', '', [['Điểm', 'Overall 4.0 · kỳ vọng MT1 5.0'], ['Thiếu', 'Writing −1.5 · Reading −1.0']]],
    ['xong', 'Trao đổi ngắn với HV', '', 'vy', '24/11/2026', '', '', [['Ghi chú', 'HV nhận ra lỗi đọc đề, hẹn luyện 2 bài / tuần.']]],
    ['dang', 'Báo PH', 'Trao đổi gia đình', 'mai', '27/11/2026', 'qua', 'sos2b'],
    ['dang', 'Xếp lịch họp', 'Meeting CX / GĐCN', 'trang', '27/11/2026', 'qua', 'sos2c'],
    ['xong', 'Kết quả meeting', '', 'binh', '26/11/2026', '', '', [['Kết quả', 'PH đồng ý cho HV kèm Writing 1–1 đến MT2.']]],
  ] },
  vp1: { loai: 'Vi phạm', ten: 'Vi phạm · Lê Hoàng Anh', lop: 'MB FT 101', hv: 'Lê Hoàng Anh', theo: ['vy'], buoc: [
    ['xong', 'Ghi vi phạm', '3 lần / 2 tuần', 'khoa', '26/11/2026', '', '', [['26/11/2026', 'Thiếu bài tập · Writing'], ['24/11/2026', 'Đi muộn'], ['19/11/2026', 'Thiếu bài tập · Reading']]],
    ['dang', 'Xử lý vi phạm', '', 'ha', '01/12/2026', 'gan', 'y1'],
    ['cho', 'Báo PH', 'sau khi GVCN lưu', 'mai', ''],
  ] },
  vp2: { loai: 'Vi phạm', ten: 'Vi phạm · Ngô Bảo Châu · WL 2', lop: 'MB FT 101', hv: 'Ngô Bảo Châu', theo: ['vy', 'cx', 'khoa'], buoc: [
    ['xong', 'Xử lý vi phạm', 'WL 2', 'ha', '25/11/2026', '', '', [['Bậc', 'WL 2 · nâng bậc'], ['Mô tả', 'Đã nhắc 2 lần, HV vẫn thiếu bài.']]],
    ['xong', 'Head duyệt', '', 'vy', '27/11/2026', '', '', [['Quyết định', 'Duyệt WL 2']]],
    ['dang', 'Đã thực hiện', '', 'ha', '02/12/2026', 'gan', 'y2'],
    ['dang', 'Báo PH', 'Vi phạm · WL 2', 'mai', '02/12/2026', 'gan', 'b1'],
  ] },
  vp3: { loai: 'Vi phạm', ten: 'Vi phạm · Phạm Gia Hân', lop: 'MB FT 101', hv: 'Phạm Gia Hân', theo: ['ha', 'mai'], buoc: [
    ['xong', 'Xử lý vi phạm', 'WL 1', 'ha', '24/11/2026', '', '', [['Bậc', 'WL 1 · kế tiếp']]],
    ['tam', 'Báo PH', 'Chờ GV sửa', 'mai', 'tạm dừng', '', '', [['Trạng thái', 'Chờ GV sửa · hạn tạm dừng'], ['Trả lại', 'Phan Mai · 29/11/2026']]],
    ['dang', 'Vi phạm bị trả lại', '', 'khoa', '02/12/2026', 'gan', 'y6a'],
  ] },
  th1: { loai: 'Tình hình học tập', ten: 'Tình hình · Trần Bảo Long', lop: 'MB FT 101', hv: 'Trần Bảo Long', theo: ['mai'], buoc: [
    ['xong', 'TVV hỏi', '', 'mai', '28/11/2026', '', '', [['Câu hỏi', 'PH hỏi vì sao điểm Listening MT2 giảm.']]],
    ['dang', 'GVCN trả lời', '', 'ha', '01/12/2026', 'gan', 'y5'],
  ] },
  cl1: { loai: 'Chuyển lớp', ten: 'Chuyển lớp · MB FOU 23 → MB BE 05 · 5 HV', lop: 'MB FOU 23', hv: '5 HV', theo: ['vy', 'ninh'], buoc: [
    ['xong', 'Ra lệnh chuyển lớp', 'từ W2 DEC', 'vy', '29/11/2026', '', '', [['Lệnh', 'MB FOU 23 → MB BE 05 · từ W2 DEC'], ['HV', '5 HV']]],
    ['dang', 'Báo PH · Chuyển lớp', 'còn 5 HV', 'mai', '06/12/2026', '', 'b6'],
    ['dang', 'Nhận thông tin', '', 'trang', '06/12/2026', '', 'y10a'],
    ['dang', 'Bàn giao', '2/5 HV', 'ninh', '01/12/2026', 'gan', 'h1'],
  ] },
  dg1: { loai: 'Đổi GV', ten: 'Đổi GV · MB FT 104 · Reading', lop: 'MB FT 104', hv: '', theo: ['vy'], xong: '28/11/2026', buoc: [
    ['xong', 'Lưu phân công', '', 'vy', '24/11/2026'], ['xong', 'Nhận thông tin', '', 'trang', '26/11/2026'], ['xong', 'Bàn giao', '', 'anh', '28/11/2026'],
  ] },
  cb1: { loai: 'Cấp bậc', ten: 'Sửa cấp bậc · Tô Gia Hân', lop: 'MB BE 03', hv: 'Tô Gia Hân', theo: ['ninh'], buoc: [
    ['xong', 'GVCN sửa bậc', 'Nhắc nhở → WL 1', 'ninh', '28/11/2026'], ['dang', 'Head duyệt', '', 'vy', '03/12/2026', ''],
  ] },
};

/* ---------- Chờ duyệt (giữ khuôn v24 — thẻ, không phải dòng /my-work) ---------- */
const DUYET = [
  { ma: 'D1', hv: 'Hoàng Bảo Ngọc', lop: 'MB BE 03', vd: 'Xử lý Ý thức · Không nâng bậc', gui: 'ninh', han: '2026-12-02', tuyen: 'vp1' },
  { ma: 'D2', hv: 'Nguyễn Hà My', lop: 'MB BE 03', vd: 'Thu hồi xử lý Ý thức', gui: 'ninh', han: '2026-12-03' },
  { ma: 'Y4', hv: 'Tô Gia Hân', lop: 'MB BE 03', vd: 'Sửa cấp bậc · Nhắc nhở → WL 1', gui: 'ninh', han: '2026-12-03', tuyen: 'cb1' },
  { ma: 'D3', hv: 'Lý Minh Khang', lop: 'MB FT 104', vd: 'Ý thức quá hạn · chưa xử lý', gui: 'máy', han: '2026-11-26', nhac: 1 },
];

/* ---------- DANH MỤC đủ mọi dòng 3 tệp kiểm kê. [mã, loại việc (tên trên web), nhóm, mục, người làm, thân panel, lối vào, ghi chú]
   mã R·H·S·V = kiểm kê 3 (tệp không đánh mã — đánh theo thứ tự bảng 1A · 1B · 1C · 1D). nhóm '-' = không là dòng Công việc. ---------- */
const DANH_MUC = [
  ['C1', 'Nhập điểm Mock Test (cả MT0)', 'cham', 'Mock Test', 'GVBM giữ ô lúc thi', 'luoi', 'Công việc · Lớp của tôi · hồ sơ HV / lớp · Lịch Test · chuông', ''],
  ['C2', 'Nhập điểm Progress / Final', 'cham', 'Progress / Final', 'GVBM', 'luoi', 'như C1', 'GV cũ lớp đã kết thúc vẫn giữ (N83)'],
  ['C3', 'Nhập điểm Checkpoint', 'cham', 'Checkpoint', 'GVBM', 'luoi', 'như C1', ''],
  ['C4', 'Chấm Speaking · n bài', 'cham', 'Speaking', 'mọi GV Speaking cùng CN', 'speaking', 'Công việc (lọc Speaking) · Tổng quan GV', '[XM-2] gộp tab riêng vào Chấm bài, giữ nửa-nửa'],
  ['C5', 'Chấm chéo theo lớp (QL "Tất cả")', 'cham', 'Speaking', 'không chủ · QL mở thẳng', 'speaking', 'Công việc Tất cả', ''],
  ['C6', 'Việc chấm của GV khác', 'cham', 'Mock Test', 'GV giữ ô · Head / Admin sửa được', 'luoi', 'Của GV · Tất cả · hồ sơ GV', 'N88: mở là nhập, không dải'],
  ['C7', 'Chấm điểm (Admin)', 'cham', 'Mock Test', 'GV giữ ô · Admin nhập được', 'luoi', 'Công việc Admin', 'cùng lưới C1 (bỏ panel từng HV)'],
  ['C8', 'Nhập điểm MT cũ', 'cham', 'MT cũ', 'GVCN', '›', 'Công việc · Lịch Test', 'đổi trang, không hạn'],
  ['T1', 'Xếp lịch MTn cho HV', 'hoso', 'Lịch MT', 'Head · giao được BPXL', 'lich-mt', 'Công việc · BPXL việc được giao', 'trỏ đúng MT cần xếp'],
  ['T2', 'Nhập dự kiến thi', 'hoso', 'Chốt ngày thi', 'Head', 'ngay-thi', 'Công việc', ''],
  ['T3', 'MT sau ngày thi', 'hoso', 'Lịch MT', 'Head', 'lich-mt', 'Công việc', ''],
  ['T4', 'Chốt ngày thi (tham chiếu = H4)', 'hoso', 'Chốt ngày thi', 'TVV', 'ngay-thi', 'Công việc TVV', 'trùng H4'],
  ['K1', 'Xác nhận Case (Progress, KCK)', 'case', 'Mô tả Case', 'chủ Case', 'case', 'Công việc · hồ sơ HV / lớp · chuông', ''],
  ['K2', 'Mô tả Case (MT)', 'case', 'Mô tả Case', 'GVBM kỹ năng', 'case', 'như K1', 'N90: quá 30 ngày không ẩn'],
  ['K3', 'Xác nhận Case · Speaking', 'case', 'Mô tả Case', 'GV phụ trách S', 'case', 'như K1', ''],
  ['K4', 'Xác nhận PA (một / lô)', 'case', 'Phương án', 'chủ Case', 'case', 'như K1', 'lô lỗi một phần'],
  ['K5', 'Chọn PA', 'case', 'Phương án', 'chủ Case', 'case', 'như K1', ''],
  ['K6', 'Thêm PA học thuật', 'case', 'Phương án', 'chủ Case → Head', 'case', 'như K1', ''],
  ['K7', 'Ghi kết quả PA / Kết quả cuối', 'case', 'Kết quả PA', 'người giữ KQ', 'case', 'Công việc · PA đang chạy · hồ sơ', 'N90: kỳ quá 30 ngày "không ghi", việc kỳ kế'],
  ['K8', 'Ghi kết quả PA · GV cũ', 'case', 'Kết quả PA', 'Người dạy (GV cũ)', 'case', 'Công việc GV cũ', ''],
  ['K9', 'Ghi Mini Test', 'case', 'Kết quả PA', 'GVCN lớp đang học', 'case', 'Công việc · hồ sơ HV', ''],
  ['K10', 'Phân công GV môn / GVCN', 'hoso', 'Phân công', 'Head', 'phan-cong', 'Công việc Head · hồ sơ lớp', ''],
  ['K10b', 'Chọn người phụ trách Case', 'hoso', 'Phân công', 'Head', 'phan-cong', 'như K10', ''],
  ['K11', 'do_plan', '-', '', '', '', '', 'không nơi sinh — mã chết, không vẽ'],
  ['K12', 'PA đang chạy (N54)', '-', '', 'người giữ KQ', 'case', 'khối dưới mục Kết quả PA', 'không là việc, không đếm'],
  ['K13', 'Tutor (N54)', '-', '', '', '', 'ô Tutor trong Ghi kết quả PA', 'không sinh việc'],
  ['Y1', 'Xử lý vi phạm (một HV)', 'ythuc', 'Xử lý vi phạm', 'GVCN → một Head', 'xu-ly', 'Công việc · hồ sơ lớp / HV · chuông', ''],
  ['Y1b', 'Xử lý vi phạm (lô lớp)', 'ythuc', 'Xử lý vi phạm', 'GVCN', 'xu-ly-lo', 'như Y1', 'lô có chuỗi chấm từng HV'],
  ['Y2', 'Ghi "Đã thực hiện"', 'ythuc', 'Đã thực hiện', 'GVCN', 'da-thuc-hien', 'Công việc · hồ sơ lớp', ''],
  ['Y3', 'Xác nhận cấp bậc HV cũ', 'ythuc', 'Cấp bậc HV cũ', 'GVCN', 'khai-bac', 'Công việc · hồ sơ lớp', 'không hạn, giữ tới khi khai (PTA 30/11)'],
  ['Y3b', 'Nút Khai / sửa cấp bậc', '-', '', '', '', 'hồ sơ HV / lớp', 'nút, không là việc'],
  ['Y4', 'Sửa cấp bậc (thẻ Chờ duyệt)', '-', 'Chờ duyệt', 'Head duyệt', 'cho-duyet', 'Chờ duyệt · Yêu cầu của tôi', 'giữ v24'],
  ['Y5', 'Tình hình học tập (TVV hỏi)', 'ythuc', 'Tình hình học tập', 'GVCN → một Head', 'tinh-hinh', 'Công việc · hồ sơ', ''],
  ['Y6a', 'Vi phạm bị trả lại', 'ythuc', 'Vi phạm bị trả lại', 'người ghi → GVCN → Head', 'tra-lai', 'Công việc · chuông', 'khẩn được (N84)'],
  ['Y6b', 'Lần xử lý bị trả lại', 'ythuc', 'Vi phạm bị trả lại', 'GVCN', 'tra-lai', 'như Y6a', '+ Thu hồi'],
  ['Y7', 'Phối hợp SOS — việc con GVCN', 'ythuc', 'Phối hợp SOS', 'GVCN', 'sos-con', 'Công việc · hồ sơ', 'N91: con của "SOS · {HV}"; không còn lô theo lớp (PTA chốt 30/11)'],
  ['N91', 'SOS · {HV} — việc cha', 'ythuc', 'Phối hợp SOS', 'GVCN', 'sos-cha', 'Công việc · hồ sơ HV · Đang theo dõi', '[Chờ máy chủ] mô tả lập sẵn'],
  ['Y8', 'Báo PH (khung chung B1–B6)', 'ythuc', 'Báo PH', 'TVV → Lead TVV → Head', 'bao-ph', 'Công việc · lọc Báo PH · hồ sơ HV · chuông', ''],
  ['B1', 'Báo PH · vi phạm', 'ythuc', 'Báo PH', 'TVV', 'bao-ph', 'như Y8', ''],
  ['B2', 'Báo lại PH', 'ythuc', 'Báo PH', 'TVV', 'bao-ph', 'như Y8', ''],
  ['B3', 'Báo PH · Tình hình (GV gửi)', 'ythuc', 'Báo PH', 'TVV', 'bao-ph', 'như Y8', 'Chờ GV sửa'],
  ['B4', 'Báo PH · Trao đổi gia đình (SOS)', 'ythuc', 'Báo PH', 'TVV', 'bao-ph', 'như Y8', 'N91: hiện ngay · đổi lịch họp → Báo lại PH'],
  ['B5', 'Báo PH · Kết quả Progress / Final', 'ythuc', 'Báo PH', 'TVV', 'bao-ph-lo', 'như Y8', 'lô theo lớp'],
  ['B6', 'Báo PH · Chuyển lớp', 'hoso', 'Báo PH · Chuyển lớp', 'TVV', 'bao-ph-lo', 'như Y8', 'gộp Kết quả Final'],
  ['Y9', 'Báo PH · Meeting CX / GĐCN (cũ)', 'ythuc', 'Báo PH', 'TVV', 'bao-ph', 'như Y8', ''],
  ['Y10a', 'Nhận thông tin · Chuyển lớp', 'hoso', 'Nhận thông tin', 'CVXL lớp đích', 'nhan-tin', 'Công việc BPXL · chuông', ''],
  ['Y10b', 'Nhận thông tin · Đổi GV', 'hoso', 'Nhận thông tin', 'CVXL', 'nhan-tin', 'như Y10a', ''],
  ['M1', 'GVCN xác nhận Meeting (= Y7)', 'ythuc', 'Phối hợp SOS', 'GVCN', 'sos-con', 'như Y7', 'N91: Xếp lịch / Kết quả hiện ngay, không chờ M1'],
  ['M2', 'Xếp lịch họp', 'ythuc', 'Xếp lịch họp', 'CVXL lớp → BPXL → TVV → Head', 'xep-lich', 'Công việc · chuông', 'Huỷ họp · đổi lịch gửi tin'],
  ['M3', 'Kết quả meeting', 'ythuc', 'Kết quả meeting', 'GĐCN → CX → Head', 'ket-qua-hop', 'Công việc · chuông', ''],
  ['M4', 'Liên hệ PH', '-', '', '', '', 'trong Báo PH B4', 'không là loại riêng'],
  ['D1', 'Thẻ Xử lý Ý thức', '-', 'Chờ duyệt', 'Head', 'cho-duyet', 'Chờ duyệt', 'giữ v24 + Tuyến'],
  ['D2', 'Thẻ Thu hồi xử lý', '-', 'Chờ duyệt', 'Head', 'cho-duyet', 'Chờ duyệt', 'giữ v24'],
  ['D3', 'Thẻ Ý thức quá hạn (Nhắc)', '-', 'Chờ duyệt', 'Head', 'cho-duyet', 'Chờ duyệt', 'giữ v24'],
  ['D4', 'Tin "Cập nhật"', '-', '', '', '', 'chuông', 'không là việc'],
  ['D5', 'Đang theo dõi — dòng tuyến', '-', 'Đang theo dõi', 'người xem', 'theo-doi', 'Công việc › Đang theo dõi', 'N85: bung "n bước đang làm"'],
  ['D5b', 'Đang theo dõi — dòng việc N58', '-', 'Đang theo dõi', 'người xem', 'theo-doi', 'như D5', ''],
  ['R1', 'Viết Báo cáo PH', 'bcph', 'Viết báo cáo', 'GV giữ phần ≥ 3 tuần (N83)', 'bcph', 'Công việc · hồ sơ lớp · tab Báo cáo PH', 'Chung + kỹ năng = một dòng · 5 mức Xuất sắc · Tốt · Khá · Trung bình · Yếu (N99)'],
  ['R2', 'Báo cáo PH quá hạn (nhắc QL)', 'bcph', 'Báo cáo quá hạn', 'MỘT Head (PTA 30/11)', 'bcph-nhac', 'Công việc Head', 'mở thẳng phần GV được chọn'],
  ['R3', 'Xuất báo cáo PH (đủ)', 'bcph', 'Xuất báo cáo', 'MỘT Admin / CN', 'bcph-xuat', 'Công việc · Tổng quan Admin', '"Đã xuất {ngày} · {người}"'],
  ['R4', 'Xuất báo cáo PH (thiếu)', 'bcph', 'Xuất báo cáo', 'Admin', 'bcph-xuat', 'như R3', ''],
  ['H1', 'Xét kỳ vọng sau lên FT', 'hoso', 'Xét kỳ vọng sau lên FT', 'Head', 'ky-vong', 'Công việc Head', 'panel tại chỗ · một lần lưu cả lớp · Trung tâm → Case + PA Tutor từng kỹ năng yếu'],
  ['H2', 'Chốt lộ trình', 'hoso', 'Chốt lộ trình', 'Head', 'chot-lo-trinh', 'Công việc · Cuối khoá', ''],
  ['H3', 'Xét lại lộ trình', 'hoso', 'Xét lại lộ trình', 'Head', 'chot-lo-trinh', 'Công việc · hồ sơ lớp', ''],
  ['H4', 'Chốt ngày thi', 'hoso', 'Chốt ngày thi', 'TVV → Lead TVV → Head', 'ngay-thi', 'Công việc TVV', ''],
  ['H5', 'Cập nhật kết quả thi thật', 'hoso', 'Kết quả thi thật', 'TVV', 'thi-that', 'Công việc · hồ sơ HV', ''],
  ['H6', 'Chọn bước tiếp', 'hoso', 'Chọn bước tiếp', 'TVV', 'buoc-tiep', 'Công việc · hồ sơ HV', ''],
  ['H7', 'Bàn giao (GVCN)', 'hoso', 'Bàn giao', 'GVCN lớp nguồn', 'ban-giao', 'Công việc · hồ sơ lớp · Cuối khoá', 'bỏ dải làm thay · HV còn thiếu lên trước'],
  ['H8', 'Bàn giao môn (GVBM)', 'hoso', 'Bàn giao', 'GV môn', 'ban-giao-mon', 'như H7', 'N80: giữ tới khi ghi, "bổ sung"'],
  ['H9', 'Bàn giao · đổi GV', 'hoso', 'Bàn giao', 'GV cũ', 'ban-giao-mon', 'Công việc · hồ sơ lớp', ''],
  ['S1', 'Bổ sung hồ sơ thiếu', 'hoso', 'Bổ sung hồ sơ', 'TVV', 'bo-sung', 'Công việc · chip Thiếu thông tin', ''],
  ['V1', 'Việc vận hành (việc tay)', 'vanhanh', 'nhóm tự đặt', '1 người', 'tay', 'Công việc · bảng Vận hành · chuông', 'Mô tả + Kết quả'],
  ['V2', 'Việc tay có hạng mục (N62)', 'theo hạng mục', 'mục của hạng mục', '1 người', 'tay', 'nằm cùng nghiệp vụ, nhãn "{tên} giao"', ''],
  ['V3', 'Việc con Vận hành — nhiều tầng', 'vanhanh', 'theo cha', 'người làm con', 'tay', 'panel cha · Công việc người làm con', 'N87 chuỗi 3 tầng'],
  ['V4', 'Việc con của việc khung / Ý thức', 'theo cha', '', 'người giữ cha chia', 'tay', 'khối Việc con trong panel cha', ''],
  ['V5', 'Bản lặp (hằng tuần / tháng)', 'vanhanh', 'theo gốc', 'người của việc gốc', 'tay', 'như V1', 'Dừng lặp'],
  ['V6', 'Giao GV theo lớp (họp đơn vị)', '-', '', '', '', '', 'không là dòng Công việc'],
];
const MA_PHU = { V4: 'sos1a', Y8: 'b1', T4: 'h5', M1: 'sos1a' }; /* mã không có việc riêng → việc đại diện */
