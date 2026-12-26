/* Nhóm B, phần dùng chung: điểm của 33 HV lớp MB FT 101, danh sách việc của lớp, khung việc, phiếu MT. Dữ liệu giả. Mọi thứ gắn vào CHUNG.b để b-1, b-2, b-3 dùng. */
/* HV: [ngày sinh, Target, Đầu vào, ngày thi, TVV (M = Phan Mai, T = Lê Thu), mức SOS, kỹ năng SOS, 'M1|tuần|L R W1 W2 S|kỳ vọng|Overall;…'] ; ô điểm: '6.0/26' = điểm/câu đúng · '.' chưa có · 'huy' · 'vang' */
const HS = 
{
  'Nguyễn Minh An': ['11/04/08','6.5','5.0','02/2027','M',0,'','M1|W2 JUL|5.5/22 5.0/18 5.5 5.5 5.5|5.5|5.5;M2|W3 AUG|6.0/26 6.0/26 5.5 6.0 6.0|6.0|6.0;M3|W3 SEP|. . . . vang|6.5|'],
  'Lương Bảo Anh': ['14/03/09','6.5','5.0','','M',0,'','M1|W1 JUL|. . . . .|5.5|;M2|W2 AUG|6.5/27 6.5/27 6.0 . .|6.0|;M3|W2 SEP|6.5/27 6.5/27 . . .|6.5|'],
  'Lương Gia Bảo': ['02/11/08','6.5','5.0','','M',0,'','M1|W3 SEP|. . . . .|5.5|;M2|W1 NOV|. . . . .|6.0|;M3|W1 DEC|. . . . .|6.5|'],
  'Trịnh Gia Bảo': ['27/06/10','7.0','5.5','','M',0,'','M1|W2 JUL|5.0/16 6.0/23 6.0 6.0 huy|6.0|;M2|W3 AUG|6.5/27 6.5/27 6.5 6.5 6.5|6.5|6.5;M3|W2 SEP|7.0/30 7.0/30 6.5 . 7.0|7.0|'],
  'Hà Gia Bình': ['19/01/09','6.5','5.0','','N',0,'','M1|W4 JUL|. . . . .|5.5|;M2|W3 AUG|6.0/23 6.0/23 6.0 6.0 6.0|6.0|6.0;M3|W2 SEP|. . 6.0 . .|6.5|'],
  'Ngô Bảo Châu': ['08/08/08','6.5','5.0','','M',3,'L R W S','M1|W2 JUL|5.0/17 5.5/21 5.5 5.5 5.5|5.5|5.5;M2|W3 AUG|5.5/20 5.5/19 5.5 5.5 5.5|6.0|5.5;M3|W2 NOV|. . . . .|6.5|'],
  'Lý Minh Châu': ['23/12/07','7.0','5.5','','M',1,'R','M1|W4 JUL|. . . . .|6.0|;M2|W1 SEP|6.5/27 5.5/19 6.5 6.5 huy|6.5|;M3|W1 OCT|. . . . .|7.0|'],
  'Đoàn Khánh Chi': ['05/05/10','6.5','5.0','','M',0,'','M1|W1 JUN|6.5/27 6.5/27 6.5 6.5 6.5|5.5|6.5;M2|W3 JUL|6.5/27 6.5/27 6.5 6.5 6.5|6.0|6.5;M3|W2 AUG|6.5/27 6.5/27 6.5 6.5 6.5|6.5|6.5'],
  'Hồ Ngọc Diệp': ['30/10/09','6.5','5.0','','T',0,'','M1|W2 SEP|. . 5.5 . .|5.5|;M2|W4 OCT|. . . . .|6.0|;M3|W3 NOV|. . . . .|6.5|'],
  'Vũ Hải Đăng': ['17/11/08','6.0','4.5','01/2027','T',0,'','M1|W2 JUL|5.5/22 5.5/22 5.0 5.5 5.5|5.0|5.5;M2|W3 AUG|6.0/26 6.0/26 5.5 6.0 6.0|5.5|6.0;M3|W3 SEP|. . . . .|6.0|'],
  'Kiều Minh Đức': ['11/02/10','6.0','4.5','','M',0,'','M1|W3 SEP|. . . . .|5.0|;M2|W1 NOV|. . . . .|5.5|;M3|W1 DEC|. . . . .|6.0|'],
  'Lê Minh Đức': ['17/07/08','KCK','–','','M',0,'','M1|W2 SEP|. . . . .||;M2|W3 OCT|. . . . .||;M3|W2 NOV|. . . . .||'],
  'Đặng Thu Hà': ['09/09/10','7.0','5.5','','T',0,'','M1|W2 JUL|5.0/16 6.5/27 6.5 6.5 6.5|6.0|6.0;M2|W3 AUG|6.5/27 6.5/27 6.5 6.5 6.5|6.5|6.5;M3|W2 SEP|7.0/30 6.5/28 7.0 . 7.0|7.0|'],
  'Trần Thu Hà': ['22/01/09','6.0','4.5','01/2027','M',0,'','M1|W2 JUL|5.0/19 4.5/14 5.0 5.0 4.5|5.0|5.0;M2|W3 AUG|5.5/22 5.5/22 5.5 5.5 5.0|5.5|5.5;M3|W3 SEP|. . . . vang|6.0|'],
  'Hồ Gia Hân': ['26/04/09','KCK','–','','T',0,'','M1|W2 SEP|5.0/16 5.0/15 . . 5.0||;M2|W3 OCT|. . . . .||;M3|W2 NOV|. . . . .||'],
  'Tô Ngọc Hân': ['03/06/08','6.5','5.0','','M',0,'','M1|W3 SEP|. . . . .|5.5|;M2|W1 NOV|. . . . .|6.0|;M3|W1 DEC|. . . . .|6.5|'],
  'Lê Quang Huy': ['30/09/08','6.5','5.0','02/2027','T',0,'','M1|W2 JUL|5.0/19 5.5/22 5.5 5.5 6.0|5.5|5.5;M2|W3 AUG|5.5/22 6.0/26 6.0 6.0 6.0|6.0|6.0;M3|W2 SEP|6.5/27 6.5/27 6.0 6.0 6.0|6.5|6.5;M4|W2 OCT|. . . . .|6.5|'],
  'Lê Minh Khang': ['21/11/10','6.5','5.0','01/2027','M',0,'','M1|W4 JUN|. . . . .|5.5|;M2|W1 AUG|5.0/16 5.0/15 7.0 7.0 7.0|6.0|6.0;M3|W2 SEP|. . . . .|6.5|'],
  'Đỗ Minh Khôi': ['15/08/07','7.0','5.5','','T',2,'W S','M1|W4 JUL|. . . . .|6.0|;M2|W1 SEP|6.5/27 6.5/27 7.0 5.5 5.0|6.5|6.0;M3|W1 OCT|. . . . .|7.0|'],
  'Mạc Tuấn Kiệt': ['28/01/10','6.0','4.5','','M',0,'','M1|W3 SEP|. . . . .|5.0|;M2|W1 NOV|. . . . .|5.5|;M3|W1 DEC|. . . . .|6.0|'],
  'Vũ Ngọc Lan': ['12/10/08','7.0','5.5','','T',3,'L R S','M1|W4 AUG|5.0/16 5.0/15 6.0 6.0 5.0|6.0|5.5;M2|W2 OCT|. . . . .|6.5|;M3|W1 NOV|. . . . .|7.0|'],
  'Phạm Khánh Linh': ['07/03/10','6.5','5.0','','M',3,'L R W S','M1|W2 JUL|5.0/17 5.0/16 5.0 5.0 5.0|5.5|5.0;M2|W3 AUG|5.5/20 5.5/19 5.5 5.5 5.5|6.0|5.5'],
  'Hà Phương Linh': ['24/05/08','6.5','5.0','','M',0,'','M1|W3 SEP|. . . . .|5.5|;M2|W1 NOV|. . . . .|6.0|;M3|W1 DEC|. . . . .|6.5|'],
  'Chu Nhật Minh': ['16/12/09','6.5','5.0','','M',0,'','M1|W2 JUL|huy huy huy huy huy|5.5|;M2|W3 AUG|6.0/23 6.0/23 6.0 6.0 6.0|6.0|6.0;M3|W2 SEP|6.0/24 6.5/27 6.0 . 6.0|6.5|'],
  'Hoàng Lan Ngọc': ['01/07/09','7.0','5.5','','T',1,'L','M1|W2 AUG|5.5/20 6.0/23 6.0 6.0 huy|6.0|;M2|W4 SEP|. . . . .|6.5|;M3|W4 OCT|. . . . .|7.0|'],
  'Phạm Như Ngọc': ['05/06/09','6.5','5.5','03/2027','M',1,'L','M1|W2 JUL|6.0/26 6.5/29 6.0 6.0 6.0|6.0|6.0;M2|W3 AUG|5.0/16 6.5/28 6.5 6.5 6.5|6.5|6.0;M3|W4 SEP|. . . . .|7.0|'],
  'Trịnh Bảo Ngọc': ['20/02/08','6.5','5.0','','M',2,'R W','M1|W4 AUG|6.0/23 4.5/13 4.0 4.0 6.0|5.5|5.0;M2|W2 OCT|. . . . .|6.0|;M3|W1 NOV|. . . . .|6.5|'],
  'Kiều Thảo Nhi': ['13/09/09','6.5','5.0','','M',3,'L R W S','M1|W2 JUL|huy huy huy huy huy|5.5|;M2|W3 AUG|5.5/20 5.5/19 5.5 5.5 5.5|6.0|5.5;M3|W4 DEC|. . . . .|6.5|'],
  'Trần Hữu Phúc': ['06/04/10','6.5','–','','T',0,'',''],
  'Tạ Minh Quân': ['29/08/09','6.5','5.0','','M',0,'','M1|W1 JUL|. . . . .|5.5|;M2|W2 AUG|6.5/27 6.5/28 6.5 6.5 6.5|6.0|6.5;M3|W2 SEP|6.5/27 6.5/27 6.5 6.5 6.5|6.5|6.5'],
  'Lý Thanh Tâm': ['18/06/07','6.5','5.0','','M',3,'L R W S','M1|W2 JUL|huy huy huy huy huy|5.5|;M2|W3 AUG|5.5/20 5.5/19 5.5 5.5 5.5|6.0|5.5;M3|W2 NOV|. . . . .|6.5|'],
  'Võ Minh Triết': ['10/11/09','6.5','5.0','','M',0,'','M1|W2 JUL|huy huy huy huy huy|5.5|;M2|W3 AUG|6.0/23 6.0/23 6.0 6.0 6.0|6.0|6.0;M3|W2 SEP|6.5/27 6.5/27 6.0 . 6.5|6.5|'],
  'Bùi Thảo Vy': ['25/03/08','7.0','5.5','','T',1,'S','M1|W1 JUL|5.5/21 6.0/24 5.0 5.5 5.0|6.0|5.5;M2|W2 AUG|7.0/30 6.5/28 6.0 6.5 6.0|6.5|6.5;M3|W2 SEP|7.0/30 7.0/30 7.0 7.0 5.0|7.0|6.5'],
  'Đinh Gia Huy': ['12/02/10','6.5','5.0','','M',1,'R','M1|W2 SEP|5.5/22 4.0/12 5.5 5.5 5.5|5.5|5.0'],
};
const TVV = { M: MAI, T: 'Lê Thu', N: '' }, CHUA_TVV = 'Chưa có TVV', CHUA_GAN = `${CHUA_TVV} · Head gán`, KN = ['L', 'R', 'W1', 'W2', 'S'], TEN_KN = { L: 'Listening', R: 'Reading', W1: 'Writing Task 1', W2: 'Writing Task 2', S: 'Speaking' };
const GV_KN = { L: HA, R: HA, W1: KHOA, W2: LINH, S: THUTRANG }, LOP = 'MB FT 101';
const GV_RF = { L: HA, R: KHOA, W1: KHOA, W2: LINH, S: THUTRANG }, moiLop = (t) => t === 'Đinh Gia Huy', gvCua = (t) => (moiLop(t) ? GV_RF : GV_KN), lopCua = (t) => (moiLop(t) ? 'MB FT RF 12' : LOP);
const THANG_SO = { JUN: 6, JUL: 7, AUG: 8, SEP: 9, OCT: 10, NOV: 11, DEC: 12 }, soTuan = (w) => THANG_SO[w.slice(3)] * 10 + +w[1];
const NAY = soTuan(DL.tuan), QUA_30 = soTuan('W2 AUG');   /* tuần thi từ đây về trước mà chưa có điểm = quá 30 ngày */
const tron = (x) => (Math.round(x * 2) / 2).toFixed(1), tronDuoi = (x) => (Math.floor(x * 2) / 2).toFixed(1);
const hai = (n) => String(n).padStart(2, '0'), docHs = () => Object.fromEntries(Object.entries(HS).map(([ten, [s0, tg, vao, thi, tvv, s, sk, mt]]) => [ten, { ten, sinh: s0, tg, vao, thi, tvv: TVV[tvv], sos: s, sosKn: sk ? sk.split(' ') : [], luot: mt ? mt.split(';').map((x) => { const [ma, tuan, d, kv, ov] = x.split('|'); return { mt: 'MT' + ma[1], tuan, so: soTuan(tuan), kv, ov, kn: Object.fromEntries(d.split(' ').map((o, i) => { const [diem, cau] = o.split('/'); return [KN[i], { diem: /^\d/.test(diem) ? diem : '', cau: cau || '', tt: /huy|vang/.test(diem) ? diem : '', nx: '' }]; })) }; }) : [] }]));
let HV = docHs();
/* lời nhận xét có sẵn của hai HV mẫu */
const NX = { 'Trịnh Bảo Ngọc': { MT1: { L: 'Section 4 bỏ trống 2 câu cuối.', R: 'Passage 3 không kịp làm.', W1: 'Thân bài chỉ kể số, chưa so sánh.', W2: 'Thân bài 2 chưa có ví dụ.' } }, 'Đinh Gia Huy': { MT1: { L: 'Nghe kịp ý chính, chép đủ từ khoá.', R: 'Hết giờ ở Passage 3.', W1: 'Bố cục rõ, số liệu chính xác.', S: 'Trả lời đủ ý, phát âm tốt.' } }, 'Lê Quang Huy': { MT1: { L: 'Nghe được từ khoá nhưng không kịp ghi.', R: 'Hết giờ ở Passage 3.', W2: 'Chưa lập dàn ý.' }, MT2: { L: 'Section 3 điền bảng còn chậm.' }, MT3: { W2: 'Đã lập dàn ý, câu phức còn sai.', S: 'Part 2 nói được 50 giây, thiếu ý.' } } };
/* HV khác: lượt mới nhất có nhận xét theo điểm, để cột Nhận xét không trống */
const NX_CHUNG = { L: ['Section 3 điền bảng còn chậm.', 'Nghe kịp ý chính, chép đủ từ khoá.'], R: ['Hết giờ ở Passage 3.', 'Tìm dẫn chứng nhanh, làm kịp giờ.'], W1: ['Thân bài chỉ kể số, chưa so sánh.', 'Có câu tổng quan, số liệu đúng.'], W2: ['Thân bài 2 chưa có ví dụ.', 'Dàn ý rõ, mỗi đoạn một ý.'], S: ['Part 2 dừng nhiều, thiếu ý.', 'Trả lời đủ ý, phát âm rõ.'] };
const ganNx = () => { Object.values(HV).forEach((h) => { const l = !NX[h.ten] && h.luot.filter((x) => coDiem(x) && daDen(x)).at(-1); if (l) KN.forEach((k) => { if (l.kn[k].diem) l.kn[k].nx = NX_CHUNG[k][+l.kn[k].diem < +l.kv ? 0 : 1]; }); }); ganNxRieng(); };
const ganNxRieng = () => Object.entries(NX).forEach(([t, ds]) => Object.entries(ds).forEach(([m, x]) => Object.entries(x).forEach(([k, v]) => { HV[t].luot.find((l) => l.mt === m).kn[k].nx = v; })));
const W = (l) => (l.kn.W1.diem && l.kn.W2.diem ? tronDuoi((+l.kn.W1.diem + 2 * +l.kn.W2.diem) / 3) : '');
const tinhOv = (l) => { const w = W(l), d = [l.kn.L.diem, l.kn.R.diem, w, l.kn.S.diem]; l.ov = d.every(Boolean) ? tron(d.reduce((a, b) => a + +b, 0) / 4) : ''; };
const daDen = (l) => l.so <= NAY, coDiem = (l) => KN.some((k) => l.kn[k].diem), moiNhat = (h) => h.luot.filter((l) => daDen(l) && coDiem(l)).at(-1);
const ketQua = (h) => { const l = h.luot.filter((x) => daDen(x) && x.ov).at(-1); return h.sos ? { sos: h.sos, mt: (l || moiNhat(h))?.mt || '' } : l && l.kv ? { dat: +l.ov >= +l.kv, mt: l.mt, ov: l.ov } : null; };
ganNx();
/* lượt còn thiếu điểm: đã có kỹ năng dưới kỳ vọng thì SOS tạm (không tính vào số SOS, không việc, không hạn), chưa có thì Chưa đủ điểm (N271, cùng cách tính nhóm C) */
const nhanThieu = (l) => (l.kv && KN.some((k) => l.kn[k].diem && +l.kn[k].diem < +l.kv) ? '<span class="b-chua">SOS tạm</span>' : '<span class="text-dim">Chưa đủ điểm</span>');
const mauKq = (d, kv) => (!kv || !d ? '' : +d > +kv ? 'text-kq-vuot' : +d === +kv ? 'text-kq-bang' : 'text-kq-duoi');

/* ---- Việc của lớp. [cây, việc, lượt, kỹ năng, người làm, hạn, HV [[tên, SOS, lượt riêng]], bấm mở gì, chờ Head] ---- */
const CAY = { ht: 'Học thuật', yt: 'Ý thức & PH', hs: 'Hồ sơ', vh: 'Vận hành' };
const BA = [['Ngô Bảo Châu', 3], ['Phạm Khánh Linh', 3], ['Lý Thanh Tâm', 3]], NGOC = [['Trịnh Bảo Ngọc', 2]], NHI = [['Kiều Thảo Nhi', 3]], BON = [...BA, ...NHI];
const VIEC = () => [
  ['ht', 'Thêm PA', 'MT3', ['S'], THUTRANG, '13/09/26', [['Lê Quang Huy']], 'case'],
  ['ht', 'Chọn bước SOS', 'MT1', ['R', 'W'], HA, '15/09/26', NGOC, 'sos'],
  ['ht', 'Mô tả Case', 'MT2', ['L', 'R'], HA, '20/09/26', BA, 'case'],
  ['ht', 'Xác nhận PA', 'MT1', ['L'], HA, '20/09/26', [['Vũ Ngọc Lan', 3]], 'case'],
  ['ht', 'Mô tả Case', 'MT2', ['W2'], LINH, '20/09/26', BON, 'case'],
  ['ht', 'Tình hình học tập', '', [], HA, '16/09/26', [['Trần Thu Hà'], ['Tô Ngọc Hân']], 'tinh'],
  ['ht', 'Kết quả PA', 'MT2', ['R'], HA, '17/09/26', [['Lý Minh Châu', 1]], 'case'],
  ['ht', 'Kết quả PA', 'MT3', ['L'], HA, '17/09/26', [['Đặng Thu Hà']], 'case'],
  ['yt', 'Trao đổi với PH · Tình hình học', '', [], MAI, '18/09/26', [['Lê Minh Khang'], ['Trịnh Gia Bảo']], 'tinh'],
  ['yt', 'Trao đổi với PH · Tình hình học', '', [], 'Lê Thu', '18/09/26', [['Bùi Thảo Vy'], ['Hồ Gia Hân']], 'tinh'],
  ['ht', 'Mô tả Case', 'MT2', ['L'], HA, '20/09/26', NHI, 'case'],
  ['ht', 'Mô tả Case', 'MT2', ['W1'], KHOA, '20/09/26', NHI, 'case'],
  ['ht', 'Kết quả PA', 'MT3', ['W2'], LINH, '24/09/26', [['Lê Quang Huy']], 'case'],
  ['yt', 'Xử lý vi phạm', '', [], HA, '08/09/26', [['Vũ Hải Đăng']], 'xl'],
  ['yt', 'Xử lý vi phạm', '', [], HA, '14/09/26', [['Lê Quang Huy']], 'xl'],
  ['yt', 'Xử lý vi phạm', '', [], HA, '16/09/26', [['Kiều Minh Đức'], ['Nguyễn Minh An'], ['Mạc Tuấn Kiệt']], 'xl'],
  ['yt', 'Trao đổi với PH · SOS', 'MT2', [], MAI, '20/09/26', BON, 'ph'],
  ['yt', 'Trao đổi với PH · Vi phạm', '', [], MAI, '18/09/26', [['Lương Gia Bảo'], ['Hà Phương Linh']], 'xl'],
  ['yt', 'Trao đổi với PH · Vi phạm', '', [], CHUA_TVV, '17/09/26', [['Hà Gia Bình']], 'xl'],
  ['hs', 'Bàn giao sang MB FT RF 12', '', [], HA, '20/09/26', [['Đinh Gia Huy']], 'bg'],
  ['vh', 'Xếp lịch thi bù', 'MT3', ['S'], XEPLICH, '17/09/26', [['Nguyễn Minh An'], ['Trần Thu Hà']], 'bu'],
  ['ht', 'Phương án', 'MT2', ['S'], VY, '13/09/26', [['Trần Thu Hà']], 'duyet', 1],
  ['ht', 'Bỏ theo dõi', 'MT1', ['R'], VY, '18/09/26', [['Vũ Ngọc Lan', 3]], 'duyet', 1],
  ['yt', 'Xử lý vi phạm', '', [], VY, '18/09/26', [['Phạm Như Ngọc']], 'duyet', 1],
  ['hs', 'Đổi Target 6.5 → 7.0', '', [], VY, '18/09/26', [['Phạm Như Ngọc']], 'duyet', 1],
  ['vh', 'Dời lịch thi', 'MT3', ['S'], VY, '20/09/26', [['Trần Thu Hà']], 'duyet', 1],
].map(([cay, viec, luot, kn, ai, han, hv, mo, cho]) => ({ cay, viec, luot, kn, ai, han, hv, mo, cho }));
/* việc đã xong trong 4 tuần, mới trước */
const DA_XONG = () => [['ht', 'Kết quả PA', 'MT2', ['L'], HA, '08/09/26', 'Lê Quang Huy'], ['yt', 'Trao đổi với PH · Vi phạm', '', [], MAI, '02/09/26', 'Nguyễn Minh An'], ['ht', 'Mô tả Case', 'MT1', ['L'], HA, '31/08/26', 'Vũ Ngọc Lan'], ['ht', 'Tình hình học tập', '', [], HA, '28/08/26', 'Đoàn Khánh Chi'], ['yt', 'Trao đổi với PH · SOS', 'MT1', [], 'Lê Thu', '27/08/26', 'Vũ Ngọc Lan'], ['ht', 'Kết quả PA', 'MT2', ['R'], HA, '24/08/26', 'Lê Quang Huy']].map(([cay, viec, luot, kn, ai, han, t]) => ({ cay, viec, luot, kn, ai, han, hv: [[t]], xong: 1, mo: 'xem' }));
let viec = VIEC(), daXong = DA_XONG();
const soNgay = (h) => (h ? +(h.slice(6) + h.slice(3, 5) + h.slice(0, 2)) : 999999), sapTheoHan = (a, b) => soNgay(a.han) - soNgay(b.han);
const mucHan = (h) => (!h ? '' : soNgay(h) < 260914 ? 'text-late' : soNgay(h) < 260917 ? 'text-soon' : '');
const chuHan = (h) => `<em class="b-han ${mucHan(h)}">${h || 'Chưa có hạn'}</em>`;
/* vai nào thấy việc nào: GV, TVV chỉ việc mình; GVCN, Head cả lớp */
/* nút lấy nguyên từ web mà bản vẽ không dựng: bấm vào phải có lời đáp, không im lặng */
const nhuWeb = (g) => g?.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || b.disabled || b.matches('[aria-pressed=true],[aria-checked=true],[aria-selected=true]')) return; const cu = goc.innerHTML; setTimeout(() => { if (goc.innerHTML === cu) bao('Mở như web đang dùng'); }, 60); }, true);
/* duyệt thẻ: Head và GĐCN (N75: GĐCN quyền như Head); Admin chỉ xem */
const duocDuyet = (vai) => /^(Head|GĐCN)/.test(vai);
const thayHet = (vai) => !['GV', 'TVV'].includes(vai), cuaToi = (v, toi) => v.ai === toi;
/* BPXL không thấy Case, PA, Ý thức (N218): chỉ việc Vận hành */
const thayCay = (vai, v) => vai !== 'BPXL' || v.cay === 'vh' || v.ai === XEPLICH;
/* việc của lớp nằm ở danh sách chung của C (hai bước họp, bàn giao HV sang lớp khác): bọc lại thành dòng của lớp, bấm mở đúng khung của C */
const nhoC = new WeakMap(), MUC_C = { 'case-hoc-thuat': 'ht', 'y-thuc': 'yt', 'ho-so': 'hs', 'van-hanh': 'vh' };
const boc = (v, ai) => { if (!nhoC.has(v)) nhoC.set(v, { c: v, ai, cay: MUC_C[v.muc], viec: v.viec, luot: v.luot || '', kn: v.kn || [], han: v.han, mo: 'c', get hv() { return v.ds.map((t) => [t, HV[t]?.sos]); } }); return nhoC.get(v); };
const tatCa = () => [...viec, ...Object.entries(CHUNG.c?.VIEC || {}).flatMap(([ai, ds]) => ds.filter((v) => v.lops[0] === LOP && v.ds.length && !v.xong).map((v) => boc(v, ai)))];
const viecThay = (vai, toi, ten) => tatCa().filter((v) => (thayHet(vai) || cuaToi(v, toi)) && thayCay(vai, v) && (!ten || v.hv.some(([t]) => t === ten))).sort(sapTheoHan);
const NHOM_AI = (v, toi) => (v.ai === toi ? 'Của bạn' : [KHOA, LINH, THUTRANG, HA].includes(v.ai) ? 'GV bộ môn' : [MAI, 'Lê Thu', CHUA_TVV].includes(v.ai) ? 'TVV' : v.cho ? 'Chờ Head duyệt' : v.ai === BINH ? 'GĐCN' : 'Xếp lịch');
const chuViec = (v, hv) => `<span class="b-viec">${v.viec}${v.luot ? ` <b>${v.luot}</b>` : ''}${v.kn.length ? kn(...v.kn) : ''}</span>`;
const nhanCho = (v, vai) => (v.cho && vai !== 'Head' ? '<span class="cv-nhan cv-nhan-dk">Chờ Head duyệt</span>' : '');
/* xong một việc của một HV: rút tên ra khỏi dòng, sang Đã xong; trả hàm hoàn tác */
function xongViec(v, ten) { const cu = [viec, daXong].map((x) => [...x]), hvCu = v.hv; v.hv = v.hv.filter(([t]) => t !== ten); if (!v.hv.length) viec = viec.filter((x) => x !== v); daXong = [{ ...v, hv: [[ten]], han: DL.nay, xong: 1, mo: 'xem' }, ...daXong]; veLai(); return () => { v.hv = hvCu; [viec, daXong] = cu; veLai(); }; }
function themViec(v) { viec = [...viec, { luot: '', kn: [], ...v }]; }
/* màn đang mở đăng ký hàm vẽ lại */
let veDs = []; const veLai = () => veDs.forEach((f) => f());
const dangKy = (f) => veDs.push(f);
function datLai(giu) { veDs = []; if (giu) return; HV = docHs(); ganNx(); viec = VIEC(); daXong = DA_XONG(); veDs = []; CHUNG.b.lamMoiVp?.(); CHUNG.b.lamMoiTinh?.(); CHUNG.b.lamMoiBg?.(); CHUNG.b.lamMoiMtp?.(); }

/* mở tuyến SOS: HV không còn việc Chọn bước SOS nghĩa là tuyến đã mở, báo cho khung của nhóm A */
const moTuyen = (x) => { if (CHUNG.A?.moi && !viec.some((v) => v.viec === 'Chọn bước SOS' && v.hv.some(([t]) => t === x.ten))) CHUNG.A.moi(x.ten).mo = true; return goi('moTuyen', x); };
/* ---- Bấm một việc: khung mở ngay trên màn đang đứng ---- */
function moViec(v, ten, vai, toi) {
  const x = { ten, vai, toi }; if (v.c) return CHUNG.c.mo({ ...v.c, bam: v.c.bam, ai: v.ai }, ten);
  if (v.mo === 'xl') return CHUNG.moVp(x);
  if (v.mo === 'case') return goi('moCase', { ...x, kn: v.kn[0] });
  if (v.mo === 'sos') return moTuyen(x);
  if (v.mo === 'bg') return goi('moBanGiao', x);
  if (v.mo === 'tinh') return CHUNG.b.moViecTinh(v, ten, vai, toi);
  if (v.mo === 'duyet') return khungDuyet(v, ten, vai);
  return khungViec(v, ten, vai, toi);
}
const rong800 = (p) => { $('[data-pn]', p).classList.add('b-pn'); return p; };
const oTt = (ds) => `<dl class="b-tt">${ds.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`;
const tenPhu = (ten) => `${ten} · ${lopCua(ten)}`;
/* "Việc khác với HV này · n": khối gập ở cuối mọi khung việc. dang = việc đang mở ({ viec } hoặc { mo, kn }); bấm một dòng thì mở khung của việc đó. Không còn việc nào thì trả chuỗi rỗng */
const VK = [];
const viecKhac = (ten, dang = {}, { vai = 'GVCN', toi = TOI[vai] } = {}) => {
  const trung = (v) => v === dang || ((dang.viec || dang.mo) && (!dang.viec || v.viec === dang.viec) && (!dang.mo || v.mo === dang.mo) && (!dang.kn?.length || !v.kn.length || v.kn.some((k) => dang.kn.includes(k)))), ds = viecThay(vai, toi, ten).filter((v) => !trung(v));
  return ds.length ? `<details class="b-vk"><summary>Việc khác với HV này · ${ds.length}${MUI}</summary><ul>${ds.map((v) => `<li><button type="button" class="b-dn" data-vk="${VK.push([v, ten, vai, toi]) - 1}"><span class="b-dn-v">${chuViec(v)}${nhanCho(v, vai)}</span><span class="b-dn-ai">${v.ai === toi ? 'Bạn' : v.ai}</span>${chuHan(v.han)}</button></li>`).join('')}</ul></details>` : '';
};
document.addEventListener('click', (e) => { const b = e.target.closest?.('[data-vk]'); if (!b) return; const [v, ten, vai, toi] = VK[+b.dataset.vk], nay = tatCa().includes(v) ? v : viec.find((x) => x.viec === v.viec && x.luot === v.luot && x.kn.join() === v.kn.join() && x.hv.some(([t]) => t === ten)); if (nay) moViec(nay, ten, vai, toi); else bao('Việc này đã xong'); });
const MO_TA_VIEC = { th: 'Ghi tình hình học tập tuần này của HV.', ph: 'Báo PH kết quả test và cách lớp đang giúp HV.', bu: 'HV vắng buổi Speaking W3 SEP, xếp buổi thi bù.', xem: '' };
const KQ_CU = { 'Tình hình học tập': 'Đi học đủ, làm bài tập đều. Còn ngại phát biểu.', 'Trao đổi với PH · Vi phạm': 'Mẹ đã nắm, nhắc HV nộp bài đúng hạn.', 'Trao đổi với PH · SOS': 'PH đồng ý học kèm thêm 1 buổi một tuần.', 'Kết quả PA': 'Tiến bộ: làm kịp giờ hơn. Giữ nguyên phương án.', 'Mô tả Case': 'Phần cần cải thiện: Section 3, điền bảng.' };
function khungViec(v, ten, vai, toi) {
  const cua = v.ai === toi && !v.xong, p = rong800(moPanel({ ten: `${v.viec}${v.luot ? ` ${v.luot}` : ''}${v.kn.length ? ` · ${v.kn.join(', ')}` : ''}`, phu: tenPhu(ten),
    than: `<div class="b-khung">${oTt([['Trạng thái', v.xong ? '<span class="text-kq-bang font-semibold">✓ Đã xong</span>' : 'Đang làm'], ['Người làm', anh(v.ai, 1)], [v.xong ? 'Xong ngày' : 'Hạn', v.xong ? v.han : chuHan(v.han)]])}
      ${v.xong ? '' : oNhan('Việc cần làm', `<p class="m-0 text-[15px] leading-relaxed">${MO_TA_VIEC[v.mo] || ''}</p>`)}
      ${v.xong ? oNhan('Kết quả', `<p class="m-0 text-[15px] leading-relaxed">${v.kq || KQ_CU[v.viec] || ''}</p>`) : cua ? oNhan('Kết quả', '<textarea class="field b-go" rows="4" aria-label="Kết quả"></textarea>', 1) : ''}${v.xong ? '' : viecKhac(ten, v, { vai, toi })}</div>`,
    chan: `<button type="button" class="btn" data-dong>Đóng</button><span class="flex-1"></span>${cua ? '<button type="button" class="btn btn-primary px-4" data-xong disabled>Lưu · hoàn thành</button>' : ''}` }));
  const o = $('.b-go', p), n = $('[data-xong]', p);
  /* chữ đang gõ được giữ khi đóng khung rồi mở lại */
  if (o) { o.value = v.nhap?.[ten] || ''; n.disabled = o.value.trim().length < 8; }
  o?.addEventListener('input', () => { (v.nhap ||= {})[ten] = o.value; n.disabled = o.value.trim().length < 8; });
  n?.addEventListener('click', () => { v.kq = o.value.trim(); const hoan = xongViec(v, ten); p.dong(); bao(`✓ Đã lưu · ${v.viec} · ${ten}`, hoan); }); o?.focus();
}
/* thẻ duyệt của Head, mở tại chỗ; vai khác chỉ đọc */
const DUYET = {
  'Phương án': ['Chưa có phương án', 'Kèm 1-1 với GV · 4 tuần', THUTRANG, 'HV dừng để sửa liên tục, cần nói kèm từng câu.', 'GV chọn lại phương án, hạn 3 ngày'],
  'Bỏ theo dõi': ['Đang theo dõi Reading', 'Không mở Case Reading', HA, 'Thiếu 0.5 do bỏ trống câu cuối, bài trên lớp vẫn đạt.', 'Case Reading mở, việc Mô tả hạn 3 ngày'],
  'Xử lý vi phạm': ['Bậc RP 1.1 · 3 vi phạm', 'Không nâng bậc VP', HA, 'HV đã xin lỗi và nộp bù bài, gia đình có việc.', 'GVCN xử lý lại, hạn 3 ngày'],
  'Đổi Target 6.5 → 7.0': ['Target 6.5', 'Target 7.0', HA, 'HV cần 7.0 để nộp hồ sơ, MT2 đã đạt 6.5.', 'Giữ Target 6.5'],
  'Dời lịch thi': ['Speaking MT3 · W3 SEP', 'Speaking MT3 · W4 SEP', THUTRANG, 'HV thi học kỳ ở trường trùng buổi Speaking.', 'Giữ lịch W3 SEP'],
};
function khungDuyet(v, ten, vai, toi = TOI[vai]) {
  const [cu, moi, gui, ly, tu] = DUYET[v.viec], head = duocDuyet(vai), ai = vai === 'Head' ? 'Head' : 'GĐCN', p = rong800(moPanel({ ten: `Duyệt · ${v.viec}${v.kn.length ? ` ${v.kn.join(', ')}` : ''}`, phu: tenPhu(ten),
    than: `<div class="b-khung">${oTt([['Trạng thái', vai === 'Head' ? 'Chờ bạn duyệt' : 'Chờ Head duyệt'], ['Người gửi', anh(gui, 1)], ['Hạn', chuHan(v.han)]])}<div class="b-doi"><div><span>Hiện tại</span><b>${cu}</b></div><div><span>Đề nghị</span><b>${moi}</b></div></div>${oNhan('Lý do', `<p class="m-0 text-[15px] leading-relaxed">${ly}</p>`)}${oNhan('Nếu từ chối', `<p class="m-0 text-[15px] leading-relaxed">${tu}</p>`)}<div data-tu hidden>${oNhan('Lý do từ chối', '<textarea class="field b-go" rows="3" aria-label="Lý do từ chối"></textarea>', 1)}</div>${viecKhac(ten, v, { vai, toi: TOI[vai] })}</div>`,
    chan: `<button type="button" class="btn" data-dong>Đóng</button><span class="flex-1"></span>${head ? '<button type="button" class="btn" data-tc>Từ chối</button><button type="button" class="btn btn-primary px-4" data-d>Duyệt</button>' : ''}` }));
  if (!head) return; const o = $('.b-go', p), tc = $('[data-tc]', p), d = $('[data-d]', p), h = $('[data-tu]', p);
  const luu = (ok) => { v.kq = ok ? `${ai} đã duyệt.` : `${ai} từ chối: ${o.value.trim()}`; const vp = v.viec === 'Xử lý vi phạm' ? CHUNG.b.headDuyet?.(ten, ok) : null, hoan = xongViec(v, ten), lui = () => { vp?.(); hoan(); }; p.dong(); veLai(); if (ok && vp && CHUNG.b.vpVuaGiao?.(ten, toi, lui)) return; bao(`${ok ? '✓ Đã duyệt' : 'Đã từ chối'} · ${v.viec} · ${ten}`, lui); };
  d.addEventListener('click', () => luu(true)); tc.addEventListener('click', () => { if (h.hidden) { h.hidden = false; d.hidden = true; tc.textContent = 'Gửi từ chối'; tc.className = 'btn btn-primary px-4'; tc.disabled = true; o.focus(); } else luu(false); }); o.addEventListener('input', () => { tc.disabled = o.value.trim().length < 4; });
}

/* ⋯ của một HV, một bộ cho Danh sách, Hồ sơ HV, Hồ sơ Lớp: [[tên tầng, [[nhãn, hàm], …]], …] để đưa vào CHUNG.menuNhom. Quyền theo web nay (shared/domain/quanLyHocVien.ts), TVV chuyển được lớp (N286), BPXL không có.
   neo: nút vừa bấm, để hộp chọn kỹ năng của Case mở đúng chỗ. menuHv: mở luôn menu ; task: false khi cạnh đó đã có nút + Task */
const nhomHv = (ten, vai, toi = TOI[vai], { neo, task = true } = {}) => {
  if (vai === 'BPXL') return []; const w = (t) => [t, () => bao(`${t}: giữ như web nay`)], gv = !['GVCN', 'TVV', 'Head', 'GĐCN / CX', 'Admin'].includes(vai), cl = (t) => [t, () => goi('moChuyenLop', { ten, lop: lopCua(ten), vai, toi })];
  const moC = (kn1) => goi('moCase', { ten, kn: kn1, vai, toi, moi: true }), themCase = () => { if (!neo?.isConnected) return moC(KN.find((k) => gvCua(ten)[k] === toi) || 'R'); const q = hopNho(neo, { nhan: 'Chọn kỹ năng', rong: 220, than: `<div class="grid p-1.5">${KN.map((k) => `<button type="button" class="b-m" data-k="${k}">${TEN_KN[k]}</button>`).join('')}</div>` }); q.addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (b) { q.dong(); moC(b.dataset.k); } }); };
  const tuyChinh = () => { if (!CHUNG.A?.VE.taskMoi) return bao('Việc tuỳ chỉnh: giữ như web nay'); const pn = CHUNG.A.moKhung({ loai: 'taskMoi', toi, vai }), o = $('[data-o=lq]', pn); if (o) { o.value = ten; o.dispatchEvent(new Event('input', { bubbles: true })); } };
  return [
    ['+ Task', task ? [['Việc tuỳ chỉnh', tuyChinh], ...(vai === 'TVV' ? [] : [['Case', themCase], ['Vi phạm', () => CHUNG.b.formGhi({ vai, toi, ten })]]), [vai === 'TVV' ? 'Hỏi tình hình học tập' : 'Tình hình học tập', () => CHUNG.b.ghiTinhHinh({ ten, vai, toi })]] : []],
    ['Học tập', gv ? [] : [...(vai === 'TVV' || vai === 'Admin' ? [] : [w('Lịch MT')]), w('Kết quả thi thật')]],
    ['Hồ sơ', gv ? [w('Đề xuất sửa thông tin…')] : [w('Sửa thông tin'), w('Tạm dừng / Kết thúc học')]],
    ['Lớp', gv ? [] : [cl(vai === 'GVCN' ? 'Đề xuất chuyển lớp…' : 'Chuyển lớp…')]],
    ['Lịch sử', gv ? [] : [w('Lịch sử')]],
  ];
};
/* bản dựng riêng nhóm b không có menuNhom: ra danh sách phẳng */
const menuHv = (neo, ten, vai, toi, o) => { const t = nhomHv(ten, vai, toi, { ...o, neo }); return CHUNG.menuNhom ? CHUNG.menuNhom(neo, t) : CHUNG.b.menu(neo, t.flatMap((x) => x[1])); };
/* HV chưa có TVV: Head chọn TVV ngay tại chỗ, chọn là lưu; vai khác chỉ đọc (N487 ⑥) */
const oTvv = (ten, vai) => HV[ten]?.tvv || (['Head', 'Admin', 'GĐCN / CX'].includes(vai) ? `<select class="field b-gan" data-gantvv="${ten}" data-vai="${vai}" aria-label="Chọn TVV cho ${ten}"><option value="">Chọn TVV</option><option>${MAI}</option><option>Lê Thu</option></select>` : `<span class="b-notvv">${CHUA_TVV}</span>`);

/* ---- Phiếu MT mở tại chỗ. Bấm số điểm môn mình là sửa ngay ---- */
const suaDuoc = (vai, toi, ten) => (vai === 'Head' || vai === 'Admin' ? KN : KN.filter((k) => gvCua(ten)[k] === toi));
function moPhieu({ ten, mt, vai = 'GVCN', toi = TOI[vai], ds }) {
  const h = HV[ten]; if (!h) return bao('HV này chưa có phiếu trong bản vẽ thử'); const cac = h.luot.filter(coDiem), l = cac.find((x) => x.mt === mt) || cac.at(-1); if (!l) return bao('HV chưa có lượt test nào');
  const sua = suaDuoc(vai, toi, ten), gvs = gvCua(ten), i = ds ? ds.indexOf(ten) : -1, dat = l.ov && l.kv && +l.ov >= +l.kv, con = KN.some((k) => !l.kn[k].diem && !l.kn[k].tt);
  const caseKn = (k) => viec.find((v) => v.mo === 'case' && v.kn.includes(k) && v.luot === l.mt && v.hv.some(([t]) => t === ten));
  const oD = (k) => { const x = l.kn[k], m = mauKq(x.diem, l.kv), chuO = x.diem ? `<b class="${m}">${x.diem}</b>${x.cau ? `<small>${x.cau} câu</small>` : ''}` : `<span class="text-dim">${x.tt === 'huy' ? 'Đã huỷ' : x.tt === 'vang' ? 'Vắng' : l.so <= QUA_30 ? 'GV chưa chấm' : 'Chưa có'}</span>`; return sua.includes(k) && x.diem ? `<button type="button" class="b-d" data-d="${k}" aria-label="Sửa điểm ${TEN_KN[k]}, đang là ${x.diem}">${chuO}</button>` : `<span class="b-d xem">${chuO}</span>`; };
  const hang = (k) => { const c = caseKn(k), x = l.kn[k]; return `<li><b>${TEN_KN[k]}<em>${gvs[k].split(' ').slice(-2).join(' ')}</em></b>${oD(k)}${sua.includes(k) ? `<button type="button" class="b-nx" data-nx="${k}">${x.nx || '<span class="text-dim">Chưa nhận xét</span>'}</button>` : `<span class="b-nx">${x.nx || '<span class="text-faint">–</span>'}</span>`}${c && vai !== 'BPXL' ? `<button type="button" class="btn btn-sm" data-case="${k}">${c.viec}</button>` : '<span></span>'}</li>`; };
  const p = rong800(moPanel({ ten: `${ten} · ${l.mt}`, phu: `${lopCua(ten)} · Target ${h.tg}`,
    phai: ds && ds.length > 1 ? `<span class="flex items-center gap-1 text-[13px] font-semibold text-dim"><button type="button" class="nut-mui" data-lat="-1" aria-label="HV trước" ${i ? '' : 'disabled'}>‹</button><span class="px-1.5 tabular-nums">${i + 1}/${ds.length}</span><button type="button" class="nut-mui" data-lat="1" aria-label="HV sau" ${i < ds.length - 1 ? '' : 'disabled'}>›</button></span>` : '',
    than: `<div class="b-khung">${cac.length > 1 ? `<div>${doan('Lượt', cac.map((x) => `${x.mt} · ${x.tuan}`), cac.indexOf(l), 'luot')}</div>` : `<span class="text-[15px] text-dim">${l.tuan}</span>`}
      <div class="b-ovr"><span>Overall</span><b class="${mauKq(l.ov, l.kv)}">${l.ov || '–'}</b>${l.kv ? `<span>Kỳ vọng <strong>${l.kv}</strong></span>` : ''}${con ? nhanThieu(l) : h.sos && l === moiNhat(h) ? `<span class="b-s ${S_LOP[h.sos]}">SOS ${h.sos}</span>` : dat ? '<span class="text-kq-bang font-semibold">✓ Đạt kỳ vọng</span>' : ''}</div>
      <ul class="b-kn">${KN.map(hang).join('')}</ul></div>`,
    chan: '<button type="button" class="btn" data-dong>Đóng</button>' }));
  const lai = (o = {}) => { p.dong(); moPhieu({ ten, mt: l.mt, vai, toi, ds, ...o }); };
  const luu = (k, truong, moi, nhan) => { const x = l.kn[k], cu = x[truong], ovCu = l.ov; if (moi === cu) return lai(); x[truong] = moi; if (truong === 'diem') { x.cauCu = x.cau; x.cau = ''; tinhOv(l); } veLai(); lai(); bao(nhan, () => { x[truong] = cu; if (truong === 'diem') { x.cau = x.cauCu; l.ov = ovCu; } veLai(); $('.k-pn', goc)?.dong?.(); lai(); }); };
  p.addEventListener('click', (e) => {
    const t = (s) => e.target.closest(s), lu = t('[data-luot]'), lat = t('[data-lat]'), d = t('[data-d]'), nx = t('[data-nx]'), c = t('[data-case]');
    if (lu) lai({ mt: cac[+lu.dataset.luot].mt }); if (lat) lai({ ten: ds[i + +lat.dataset.lat] }); if (c) { p.dong(); goi('moCase', { ten, kn: c.dataset.case, vai, toi }); }
    if (d) { const k = d.dataset.d, n = html(`<input class="field b-godiem" value="${l.kn[k].diem}" inputmode="decimal" aria-label="Điểm ${TEN_KN[k]}">`); d.replaceWith(n); n.select(); let bo = false; n.addEventListener('blur', () => { const v = n.value.trim().replace(',', '.'); if (!bo && !/^[0-9](\.[05])?$/.test(v)) { bao('Điểm từ 0 đến 9, bước 0.5'); return lai(); } luu(k, 'diem', bo ? l.kn[k].diem : (+v).toFixed(1), `✓ Đã lưu · ${TEN_KN[k]} ${(+v).toFixed(1)}`); }); n.addEventListener('keydown', (x) => { if (x.key === 'Enter') n.blur(); if (x.key === 'Escape') { x.stopPropagation(); bo = true; n.blur(); } }); }
    if (nx) { const k = nx.dataset.nx, n = html(`<textarea class="field b-go" rows="2" aria-label="Nhận xét ${TEN_KN[k]}"></textarea>`); n.value = l.kn[k].nx; nx.replaceWith(n); n.focus(); let bo = false; n.addEventListener('keydown', (x) => { if (x.key === 'Escape') { x.stopPropagation(); bo = true; n.blur(); } }); n.addEventListener('blur', () => luu(k, 'nx', bo ? l.kn[k].nx : n.value.trim(), '✓ Đã lưu nhận xét')); }
  });
}
CHUNG.moPhieu = moPhieu;

/* ---- Khung trang: lấy thanh đầu của nền theo vai, ruột vẽ riêng ---- */
const MUI = '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 6l4 4 4-4"/></svg>';
const nutTab = (ma, ten, bat, so = '') => `<button type="button" role="tab" data-tab="${ma}" aria-selected="${!!bat}" class="b-tab">${ten}${so ? `<b>${so}</b>` : ''}</button>`;
const navDs = (g) => { const ds = $('[data-hd=nav-hoc-vien]', g), cu = $('header nav [aria-current=page]', g); if (ds && cu && cu !== ds) { const c = cu.className; cu.className = ds.className; ds.className = c; cu.removeAttribute('aria-current'); ds.setAttribute('aria-current', 'page'); } };
/* một dòng việc trong khối nhỏ (đầu Hồ sơ HV, cột phải ② của Hồ sơ Lớp). coTen: hiện tên HV */
/* phu: dòng nhỏ (đầu Hồ sơ HV); không có thì dòng nhỏ là HV và người làm */
const dongNho = (v, toi, vai, { coTen, ten, phu } = {}) => { const nhieu = !ten && v.hv.length > 1, ai = v.ai === toi ? '' : v.cho ? 'Head' : v.ai === CHUA_TVV ? v.ai : v.ai.split(' ').slice(-2).join(' '), hv = coTen ? (nhieu ? `${v.hv.length} HV` : v.hv[0][0]) : '', nho = phu != null ? [phu, ai].filter(Boolean).join(' · ') : [hv, ai].filter(Boolean).join(' · '); return `<li><button type="button" class="b-dn" data-viec="${tatCa().indexOf(v)}" data-ten="${ten || (nhieu ? '' : v.hv[0][0])}"><span class="b-dn-v">${chuViec(v)}</span>${chuHan(v.han)}${nho ? `<span class="b-dn-p">${nho}</span>` : ''}</button></li>`; };
CHUNG.b = { nhomHv, menuHv, viecKhac, tatCa, tinhOv, soTuan, THANG_SO, oTvv, CHUA_TVV, CHUA_GAN, get HV() { return HV; }, get viec() { return viec; }, get daXong() { return daXong; }, KN, TEN_KN, GV_KN, LOP, NAY, QUA_30, W, daDen, coDiem, moiNhat, ketQua, nhanThieu, moTuyen, mauKq, CAY, viecThay, duocDuyet, thayHet, thayCay, cuaToi, NHOM_AI, chuViec, nhanCho, chuHan, mucHan, soNgay, sapTheoHan, xongViec, themViec, veLai, dangKy, datLai, moViec, khungViec, khungDuyet, rong800, oTt, tenPhu, suaDuoc, gvCua, lopCua, MUI, nutTab, navDs, dongNho, nhuWeb, setViec: (f) => { viec = f(viec); } };
