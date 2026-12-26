/* 1 · Danh sách Học Viên: dữ liệu mẫu thêm. ① MB BE 09 là lớp sắp mở: tra được bằng C.lop, không có trong Danh sách. ② Năm lớp Fast Track chỉ có ở màn "Đang SOS, đông HV" để thấy sang trang ;
   không nằm trong C.LOP, C.HV nên số ở mọi màn khác giữ nguyên. Tên HV bịa, đã so không trùng HV thật */
const C = CHUNG.c, A = CHUNG.A, VINH = 'Lâm Quang Vinh', DUYEN = 'Võ Mỹ Duyên', HUONG = 'Đỗ Thu Hương';
const lop = (ma, loai, gvcn, day, test = '') => ({ ma, loai, gvcn, day, test, cn: ma.slice(0, 2) });
const DAY = [{ L: HA, R: KHOA, W1: KHOA, W2: LINH, S: THUTRANG }, { L: LINH, R: HA, W1: KHOA, W2: LINH, S: THUTRANG }, { L: LINH, R: LINH, W1: KHOA, W2: DUYEN, S: THUTRANG }, { L: HUONG, R: HUONG, W1: VY, W2: DUYEN, S: VINH }, { L: HUONG, R: KHOA, W1: DUYEN, W2: DUYEN, S: VINH }];
const DS = [
  ['MB FT 106', KHOA, 'Trịnh Nhật Tú, Phạm Diệu Hà, Đỗ Khánh Vân, Dương Hữu My, Đinh Bảo Sơn, Tạ Phương Linh, Hoàng Hải Khang, Hồ Hữu Khôi, Trịnh Bảo Ngân, Lâm Gia Giang, Trần Khánh Nhi, Đặng Gia Hà, Đinh Đức Ngân, Dương Đức Tú'],
  ['MB FT 107', THUTRANG, 'Hồ Thu Long, Bùi An Anh, Nguyễn Thu Nhi, Trịnh Thu Châu, Cao Thanh Trí, Vũ Tuệ Minh, Đinh Hữu Vân, Phạm An Minh, Dương Phương Phúc, Phạm Thu Sơn, Lý Diệu Châu, Cao Hữu Nhi, Lâm Tuệ Thảo, Lâm Minh Quân'],
  ['MB FT 108', LINH, 'Mạc Ngọc Châu, Lý Thu Linh, Hoàng Quang Chi, Đinh Phương Phong, Phan Hải Anh, Đinh Tuệ Hà, Dương Ngọc Khang, Đỗ Hải Minh, Phan Nhật Vân, Tạ Thanh Sơn, Hoàng An Hiếu, Dương Quang Long, Lâm Bảo Yến, Phan Hải Quân'],
  ['MB FT 109', 'Lâm Quang Vinh', 'Hoàng Diệu Trí, Trần Hải Tâm, Đỗ Thu Chi, Vũ Minh Sơn, Bùi Diệu Lam, Mạc Bảo Linh, Phan Tuệ Phong, Vũ Diệu Vy, Hoàng Gia Dũng, Dương Hải My, Vũ Thanh Linh, Cao Thu Uyên, Đinh Hải Khôi, Lê An Hoa'],
  ['MB FT 110', 'Võ Mỹ Duyên', 'Dương Ngọc Tú, Nguyễn Phương Châu, Phạm Ngọc Giang, Tạ Gia Phúc, Trần Hải Lam, Hoàng Minh Tú, Đặng Thu Giang, Hoàng Hữu Thảo, Đỗ Đức Châu, Nguyễn Diệu Long, Trịnh Quang Vy, Trịnh Hải Hân, Trần Quang Tâm, Bùi Minh Khang'],
];
/* 14 HV một lớp: mức SOS của 10 HV đầu, kỹ năng yếu theo mức */
const MUC = [[3, 1, 2, 1, 3, 2, 1, 2, 1, 1], [1, 2, 3, 1, 1, 2, 3, 1, 2, 1], [2, 1, 1, 3, 2, 1, 1, 2, 1, 1], [1, 3, 2, 1, 2, 1, 1, 3, 1, 2], [1, 1, 2, 1, 3, 1, 2, 1, 1, 2]], KN = { 1: [['R'], ['W2'], ['L'], ['S']], 2: [['L', 'R'], ['W1', 'S'], ['R', 'W2']], 3: [['L', 'R', 'W2'], ['L', 'R', 'W1', 'S'], ['R', 'W2', 'S']] };
const LUOT = [['MT1', 'W3 AUG', 'MT2 · W3 SEP'], ['MT2', 'W4 AUG', 'MT3 · W4 SEP'], ['MT1', 'W1 SEP', 'MT2 · W1 OCT']], THI = ['26/09/26', '10/2026', '', '11/2026', '24/10/26', '', '12/2026'];
C.lopMoi = [lop('MB BE 09', 'th', THUTRANG, { L: KHOA, R: KHOA, W: KHOA, S: THUTRANG })];
C.lopDong = DS.map(([ma, gvcn], i) => lop(ma, 'ft', gvcn, DAY[i], 'MT3 · W4 SEP'));
const an = (o, k, value) => Object.defineProperty(o, k, { value, writable: true, configurable: true }), HV = {};
C.hvDong = Object.fromEntries(DS.map(([ma, gvcn, ds], n) => [ma, ds.split(', ').map((ten, i) => {
  const m = MUC[n][i], kn = m && KN[m][(i + n) % KN[m].length], tg = ['6.5', '7.0', '6.0'][(i + n) % 3], kv = (+tg - 0.5).toFixed(1), ov = (+kv - (m === 3 ? 1 : 0.5)).toFixed(1), [luot, tuan, ke] = LUOT[(i + n) % 3];
  /* khung Case, Tuyến SOS của nhóm A đọc cùng bản này nên mở ra khớp với dòng */
  if (m && A) an(A.GOC, ten, { ten, lop: ma, m, luot, tuan, ovr: ov, ovrL: '−' + (kv - ov).toFixed(1), kv, ke, keKv: Math.min(+tg, +kv + 0.5).toFixed(1), tg, buoc: ['ph'], dat: [], kn: Object.fromEntries(kn.map((k, j) => [k, [ov, '−' + (kv - ov).toFixed(1), (i + j + n) % 3 ? 'chay' : '']])) });
  return (HV[ten] = { lop: ma, ten, ns: `${String(3 + ((i * 7 + n) % 25)).padStart(2, '0')}/${String(1 + ((i + n * 3) % 12)).padStart(2, '0')}/${['09', '10', '08'][i % 3]}`, vao: (+tg - 1.5).toFixed(1), target: tg, tvv: (i + n) % 2 ? MAI : 'Lê Thu', thi: THI[(i + n) % 7], bac: '', kq: m ? 'duoi' : 'dat', sos: m ? [m, [...new Set(kn.map((k) => k[0]))]] : null });
})]));
if (A) C.lopDong.forEach((l) => an(A.LOP, l.ma, { ...A.LOP['MB FT 101'], gvcn: l.gvcn, ...l.day }));
const hv0 = C.hv, lop0 = C.lop; C.hv = (ten) => hv0(ten) || HV[ten]; C.lop = (ma) => lop0(ma) || [...C.lopMoi, ...C.lopDong].find((l) => l.ma === ma);
