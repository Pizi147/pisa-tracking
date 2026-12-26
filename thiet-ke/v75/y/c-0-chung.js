/* Nhóm C: dữ liệu lớp, HV, bài test, việc của từng người. Mọi màn 1, 2, 3, 9, 10 đọc từ đây nên số luôn khớp nhau. */
const C = (CHUNG.c = {}), A = CHUNG.A || { VE: {} };
/* Lớp MB FT 101 và Đinh Gia Huy: hồ sơ, điểm, việc đọc thẳng từ nhóm B lúc vẽ, không chép. Bản riêng nhóm C không có B thì dùng số ở tệp này */
const B = CHUNG.b, F1 = 'MB FT 101';
const DUYEN = 'Võ Mỹ Duyên', HUONG = 'Đỗ Thu Hương', VINH = 'Lâm Quang Vinh', LTBINH = 'Lê Hải Bình', MOI = 'Mạc Thùy Linh';
C.LOP = [
  ['MB FT 101', 'ft', HA, { L: HA, R: HA, W1: KHOA, W2: LINH, S: THUTRANG }, 'MT4 · W2 OCT'],
  ['MB FT 102', 'ft', LINH, { L: LINH, R: HA, W1: KHOA, W2: KHOA, S: THUTRANG }, 'MT2 · W3 SEP'],
  ['MB FT 103', 'ft', LINH, { L: LINH, R: null, W1: KHOA, W2: LINH, S: null }, 'MT2 · W4 SEP'],
  ['MB FT 104', 'ft', LINH, { L: LINH, R: LINH, W1: KHOA, W2: KHOA, S: THUTRANG }, 'MT1 · W1 OCT'],
  ['MB FT 105', 'ft', VINH, { L: HUONG, R: HUONG, W1: VY, W2: DUYEN, S: VINH }, 'MT3 · W3 SEP'],
  ['MB FT RF 12', 'ft', KHOA, { L: HA, R: KHOA, W1: KHOA, W2: LINH, S: THUTRANG }, 'MT2 · W2 OCT'],
  ['CP FT 05', 'ft', 'Đặng Thanh Quân', { L: 'Đặng Thanh Quân', R: 'Đặng Thanh Quân', W1: 'Đặng Thanh Quân', W2: LINH, S: 'Đặng Thanh Quân' }, 'MT2 · W2 OCT'],
  ['MB FOU 12', 'th', HA, { L: HA, R: HA, 'G+V': KHOA, P: THUTRANG }, 'Final · W4 SEP'],
  ['MB FOU 14', 'th', LTBINH, { L: LTBINH, R: LTBINH, 'G+V': LTBINH, P: LTBINH }, 'Final · W1 SEP'],
  ['MB FOU 15', 'th', HA, { L: HA, R: HA, 'G+V': KHOA, P: THUTRANG }, 'Final · W2 OCT'],
].map(([ma, loai, gvcn, day, test]) => ({ ma, loai, gvcn, day, test, cn: ma.slice(0, 2) }));
C.lop = (ma) => C.LOP.find((l) => l.ma === ma);
C.KN = (l) => (l.loai === 'ft' ? ['L', 'R', 'W1', 'W2', 'S'] : ['L', 'R', 'G+V', 'P']);
C.so = (d) => (d ? +d.split('/').reverse().join('') : 999999);
C.qua = (d) => C.so(d) < C.so(DL.nay);
C.sap = (d) => !C.qua(d) && C.so(d) - C.so(DL.nay) <= 2;
C.mauHan = (d) => (C.qua(d) ? 'qua' : C.sap(d) ? 'sap' : '');

/* ---- Học viên ---- */
const NS = { 'Bùi Khánh Linh': '27/08/11' }, VAO = { 'Trịnh Bảo Ngọc': '4.5', 'Lê Quang Huy': '5.0' };
const CUA_MAI = ['Trịnh Bảo Ngọc', 'Kiều Thảo Nhi', 'Ngô Bảo Châu', 'Lê Quang Huy', 'Mạc Tuấn Kiệt', 'Tô Ngọc Hân', 'Lương Gia Bảo', 'Vũ Ngọc Lan', 'Chu Nhật Minh', 'Trần Hữu Phúc', 'Đinh Gia Huy'];
C.HV = [];
const bam = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7), hai = (n) => String(n).padStart(2, '0');
/* ngày sinh mẫu tính từ tên: cùng tên luôn cùng ngày */
const sinh = (ten) => { const b = bam(ten); return `${hai((b % 28) + 1)}/${hai(((b >>> 5) % 12) + 1)}/${hai(8 + ((b >>> 11) % 4))}`; };
const hvB = (lop, ten) => ({ lop, ten,
  get ns() { return B.HV[ten].sinh; }, get vao() { return B.HV[ten].vao.replace('–', ''); }, get target() { return B.HV[ten].tg; }, get tvv() { return B.HV[ten].tvv; }, get thi() { return B.HV[ten].thi; }, get bac() { return B.bacCua(ten); },
  get sos() { const h = B.HV[ten]; return h.sos ? [h.sos, h.sosKn] : null; },
  get kq() { const h = B.HV[ten], l = h.luot.filter((x) => x.so < B.NAY && (B.coDiem(x) || B.thieu(x))).at(-1), k = B.ketQua(h); return !k || (l && B.thieu(l)) ? 'chua' : k.dat ? 'dat' : 'duoi'; } });
const them = (lop, ten, o, i) => C.HV.push(B?.HV[ten] ? hvB(lop, ten) : { lop, ten, ns: NS[ten] || sinh(ten), vao: VAO[ten] || (o.target ? (+o.target - (i % 3 ? 1.5 : 1)).toFixed(1) : ''), tvv: CUA_MAI.includes(ten) || i % 2 ? MAI : 'Lê Thu', thi: '', bac: '', kq: 'chua', ...o });
{
  if (B) Object.keys(B.HV).filter((t) => B.lopCua(t) === F1).forEach((t) => them(F1, t));
  const g = NEN('a-ds-gvcn-mo'), chuO = (o) => o.textContent.trim().replace(/\s+/g, ' ');
  $$('section', g).forEach((s) => { const lop = s.getAttribute('aria-label'); if (B && lop === F1) return; $$('tbody tr', s).forEach((r, i) => {
    const [ten, lo, mt, ho, y, thi] = [...r.cells].map(chuO), m = ho.match(/SOS (\d) · (.*)/);
    them(lop, ten, { target: (lo.match(/Target ([\d.]+)/) || [])[1] || '', kq: mt[0] === '✓' ? 'dat' : mt[0] === '✗' ? 'duoi' : 'chua', sos: m ? [+m[1], m[2].split(', ')] : null, bac: y === '—' ? '' : y, thi: (thi.match(/\d\d\/\d{4}/) || [''])[0] }, i);
  }); });
  const DS = {
    'MB FT 102': 'Vương Đức Anh, Quan Hải Đăng, Ngô Gia Hân, Mai Hải Long, Hồ Thu Trang', 'MB FT 103': 'La Khánh Chi, Hồ Thảo Nhi, Quách Thành Nam, Vũ Đức Anh',
    'MB FT 105': 'Chu Minh Hiếu, Hồ Minh Quân, Tô Gia Hân, Kiều Thu Trang, Bùi Minh Châu, Lê Hoàng Anh, Trương Gia Bảo',
    'CP FT 05': 'Lâm Bảo Ngọc, Tạ Khánh Vy, Tạ Thu Quỳnh, Trương Gia Huy, Đặng Thu Vân, Mạc Đức Thắng',
    'MB FOU 12': 'Dương Ngọc Ánh, Đỗ Gia Bảo, Hồ Diệu Linh, Bùi Khánh Linh, Hoàng Thanh Mai, Âu Nhật Nam, Nguyễn Thảo Vy',
    'MB FOU 14': 'Ông Tuấn Hưng, Lê Thu Thảo, Cao Hải Sơn, Lê Minh Châu, Nguyễn Hải Đăng', 'MB FOU 15': 'Phan Diệu Linh, Lưu Bảo Ngân, Thạch Minh Tú, Đoàn Minh Khang, Lý Minh Khang, Mạc Đức Long',
  };
  const THEM = { 'Vương Đức Anh': { thi: '12/2026', kq: 'dat' }, 'Mai Hải Long': { thi: '01/2027', bac: 'RP 1.2' }, 'Hồ Minh Quân': { sos: [2, ['L', 'S']], kq: 'duoi', bac: 'RP 2.2' }, 'Kiều Thu Trang': { sos: [3, ['L', 'R', 'W']], kq: 'duoi' }, 'Bùi Minh Châu': { sos: [1, ['R']], kq: 'duoi' }, 'Trương Gia Huy': { sos: [1, ['W']], kq: 'duoi', bac: 'RP 2.1 + M' }, 'Trương Gia Bảo': { tvv: '' }, 'Quách Thành Nam': { sos: [1, ['R', 'S']], kq: 'duoi', target: '6.0', tvv: MAI } };
  Object.entries(DS).forEach(([lop, ds]) => ds.split(', ').forEach((ten, i) => them(lop, ten, { target: C.lop(lop).loai === 'ft' ? ['6.5', '6.0', '7.0'][i % 3] : '5.0', kq: ['dat', 'chua', 'dat'][i % 3], ...(lop[0] === 'C' ? { tvv: 'Đỗ Minh Trang' } : {}), ...THEM[ten] }, i)));
}
C.hv = (ten) => C.HV.find((h) => h.ten === ten);
C.trong = (ma) => C.HV.filter((h) => h.lop === ma);

/* ---- Bài test: thieu[kỹ năng] = số HV đầu danh sách chưa có điểm ; chung = Speaking chưa ai nhận ---- */
C.TUAN = { 'W4 AUG': ['24/08 – 30/08/26', '02/09/26'], 'W1 SEP': ['31/08 – 06/09/26', '09/09/26'], 'W2 SEP': ['07/09 – 13/09/26', '16/09/26'], 'W3 SEP': ['14/09 – 20/09/26', '23/09/26'], 'W4 SEP': ['21/09 – 27/09/26', '30/09/26'] };
C.ds = Object.keys(C.TUAN);
const T = (lop, tuan, dot, hv, thieu, o = {}) => ({ lop, tuan, dot, hv: hv.split(', '), thieu, han: C.TUAN[tuan][1], ...o });
const oB = (t, i) => (B ? B.HV[t.hv[i]]?.luot.find((l) => l.tuan === t.tuan) : null);
const luotB = (tuan) => { const ds = Object.values(B.HV).filter((h) => B.lopCua(h.ten) === F1).map((h) => [h.ten, h.luot.find((l) => l.tuan === tuan)?.mt]).filter((x) => x[1]).sort((a, b) => b[1].localeCompare(a[1])), khac = ds.findIndex((x) => x[1] !== ds[0][1]); return T(F1, tuan, ds[0][1], ds.map((x) => x[0]).join(', '), {}, khac > 0 ? { dot2: ds[khac][1], tu2: khac } : {}); };
C.TEST = [
  T('MB FT 102', 'W1 SEP', 'MT1', 'Vương Đức Anh, Quan Hải Đăng, Ngô Gia Hân', { R: 3 }),
  T('MB FOU 14', 'W1 SEP', 'Final Test', 'Ông Tuấn Hưng, Lê Thu Thảo, Cao Hải Sơn, Lê Minh Châu, Nguyễn Hải Đăng', { L: 2, R: 2 }),
  B ? luotB('W2 SEP') : T(F1, 'W2 SEP', 'MT1', 'Lương Gia Bảo, Hồ Ngọc Diệp, Kiều Minh Đức, Lê Minh Đức, Tô Ngọc Hân, Mạc Tuấn Kiệt, Hà Phương Linh, Trần Hữu Phúc, Hồ Gia Hân, Lương Bảo Anh, Lê Quang Huy, Tạ Minh Quân', { L: 4, R: 4, W1: 4, W2: 10, S: 5 }, { dot2: 'MT3', tu2: 9 }),
  T('MB FT 102', 'W2 SEP', 'MT2', 'Mai Hải Long, Hồ Thu Trang', { L: 2 }),
  T('MB FT 103', 'W2 SEP', 'MT1', 'La Khánh Chi, Hồ Thảo Nhi, Vũ Đức Anh', { R: 2, S: 3 }, { chung: 3 }),
  T('MB FT 105', 'W2 SEP', 'MT2', 'Tô Gia Hân, Lê Hoàng Anh, Kiều Thu Trang, Hồ Minh Quân', { L: 2, R: 1, W1: 2, S: 2 }, { dot2: 'MT1', tu2: 3, ghi: { 'RHồ Minh Quân': 5.5, 'W1Hồ Minh Quân': 5.5 } }),
  T('MB FT RF 12', 'W2 SEP', 'MT1', 'Phan Gia Hân, Đặng Quốc Bảo, Đinh Gia Huy', { R: 1, W1: 1, S: 1 }, { chung: 1 }),
  T('CP FT 05', 'W2 SEP', 'MT1', 'Lâm Bảo Ngọc, Tạ Khánh Vy, Tạ Thu Quỳnh, Trương Gia Huy', { W2: 3 }, { ghi: { 'W1Trương Gia Huy': 4, 'W2Trương Gia Huy': 4, 'STrương Gia Huy': 5.5 } }),
  T('MB FOU 12', 'W2 SEP', 'Progress Test', 'Dương Ngọc Ánh, Đỗ Gia Bảo, Hồ Diệu Linh, Bùi Khánh Linh, Hoàng Thanh Mai, Âu Nhật Nam, Nguyễn Thảo Vy', { L: 2, R: 1 }),
  B ? luotB('W3 SEP') : T(F1, 'W3 SEP', 'MT3', 'Nguyễn Minh An, Đặng Thu Hà, Trần Thu Hà, Vũ Hải Đăng, Trịnh Gia Bảo, Chu Nhật Minh', { L: 6, R: 6, W1: 6, W2: 6, S: 6 }),
  T('MB FT 102', 'W3 SEP', 'MT2', 'Vương Đức Anh, Quan Hải Đăng, Ngô Gia Hân', { L: 3, R: 3, W1: 3, W2: 3, S: 3 }),
  T('MB FT 105', 'W3 SEP', 'MT3', 'Chu Minh Hiếu, Bùi Minh Châu', { L: 2, R: 2, W1: 2, W2: 2, S: 2 }),
];
C.dotHv = (t, i) => (t.dot2 && i >= t.tu2 ? t.dot2 : t.dot);
/* ô còn trống ; t.ghi giữ điểm vừa nhập trong bản vẽ ; t.het: màn "đã chấm đủ" */
C.oTrong = (t, i, k) => { if (t.het) return false; const l = oB(t, i); return l ? !l.kn[k].diem && !l.kn[k].tt : i < (t.thieu[k] || 0) && !t.ghi?.[k + t.hv[i]]; };
C.n = (t, k) => t.hv.filter((_, i) => C.oTrong(t, i, k)).length;
C.laChung = (t, i, k) => k === 'S' && i < (t.chung || 0) && C.oTrong(t, i, k);
/* số bài của một người ở một lượt test ; ai = null: mọi người ; Speaking chung không cộng vào "của bạn" */
C.con1 = (t, ai) => { const l = C.lop(t.lop); return C.KN(l).reduce((n, k) => n + (!ai || (l.day[k] === ai && !(k === 'S' && t.chung)) ? C.n(t, k) : 0), 0); };
const daThi = C.daThi = (t) => C.ds.indexOf(t.tuan) < C.ds.indexOf(DL.tuan);
/* luật đếm "Chấm Test n": quá hạn + tuần trước ; Speaking thêm tuần này */
C.conCham = (ai) => C.TEST.flatMap((t) => { const l = C.lop(t.lop), n = daThi(t) ? C.con1(t, ai) : l.day.S === ai ? C.n(t, 'S') : 0; return n ? [{ lop: t.lop, tuan: t.tuan, n, han: t.han, t }] : []; });
C.tongCham = (ai, lop) => C.conCham(ai).filter((x) => !lop || x.lop === lop).reduce((s, x) => s + x.n, 0);
C.chung = () => C.TEST.filter((t) => t.chung).flatMap((t) => t.hv.filter((_, i) => C.laChung(t, i, 'S')).map((ten) => ({ t, ten, lop: t.lop, tuan: t.tuan, dot: t.dot, han: t.han })));
const CU = [...(B ? [] : [['Lý Thanh Tâm', F1, 'MT2', 'W1 AUG', 'W2'], ['Võ Minh Triết', F1, 'MT2', 'W1 AUG', 'W2']]), ['Tô Gia Hân', 'MB FT 105', 'MT1', 'W1 AUG', 'S'], ['Lê Hoàng Anh', 'MB FT 105', 'MT1', 'W1 AUG', 'S'], ['Lưu Bảo Ngân', 'MB FOU 15', 'Progress Test', 'W2 JUL', 'P'], ['Mạc Đức Long', 'MB FOU 15', 'Progress Test', 'W2 JUL', 'G+V']];
C.cu = () => [...(B ? Object.values(B.HV).filter((h) => B.lopCua(h.ten) === F1).flatMap((h) => h.luot.filter((l) => l.so <= B.QUA_30).flatMap((l) => B.KN.filter((k) => B.no(l, k)).map((k) => [h.ten, F1, l.mt, l.tuan, k]))) : []), ...CU];
/* điểm mẫu, cùng HV cùng môn thì luôn một số ; null = chưa có. Đủ điểm thì khớp SOS của HV ; còn thiếu thì chỉ có thể là SOS tạm */
C.du = (t, i) => { const l = oB(t, i); return t.het ? true : l ? B.KN.every((k) => l.kn[k].diem) : !Object.keys(t.thieu).some((k) => C.oTrong(t, i, k) || isNaN(t.ghi?.[k + t.hv[i]] ?? 0)); };
const CHU_TT = { vang: 'Vắng', huy: 'Đã huỷ', xoa: 'Đã xoá' };
/* HV có tuyến SOS ở nhóm A: kỳ vọng và điểm đọc ở đó, đúng lượt mang SOS */
const hvA = (t, i) => { const h = CHUNG.A?.GOC[t.hv[i]]; return h && h.luot === C.dotHv(t, i) && h.tuan === t.tuan ? h : null; };
C.diem = (t, i, k) => {
  const l = oB(t, i), o = l?.kn[k]; if (o?.tt && !t.het) return { v: null, vang: true, bo: o.tt !== 'vang', dat: true, chu: `<span class="c-mo-nhat">${CHU_TT[o.tt]}</span>` };
  if (o?.diem) return { v: +o.diem, dat: !l.kv || +o.diem >= +l.kv, chu: o.diem + (o.cau ? `<small> · ${o.cau}/40</small>` : '') };
  if (C.oTrong(t, i, k)) return null; const ten = t.hv[i], b = bam(ten + k + t.dot), h = C.hv(ten), g = t.ghi?.[k + ten]; if (g && isNaN(g)) return { v: null, vang: true, bo: /huỷ|xoá/.test(g), dat: true, chu: `<span class="c-mo-nhat">${g}</span>` };
  if (C.lop(t.lop).loai === 'th') { const max = { L: 40, R: 40, 'G+V': 20, P: 25 }[k], v = g ?? Math.round(max * (0.62 + (b % 30) / 100)); return { v, chu: `${v}<small>/${max}</small>`, dat: true }; }
  const kv = C.kyVong(t, i) || 5.5, a = parseFloat(hvA(t, i)?.kn[k]?.[0]), v = +(g ?? (a || null) ?? Math.max(4, kv + (/^(Lê Quang Huy|Tạ Minh Quân)$/.test(ten) ? 0 : C.du(t, i) ? (h.sos?.[1].includes(k[0]) ? -0.5 : [0, 0.5][b % 2]) : [0, 0.5, 0, -0.5][b % 4])));
  return { v, dat: v >= kv, chu: v.toFixed(1) + (k === 'L' || k === 'R' ? `<small> · ${Math.round(v * 4.6 - 2 + (b % 2))}/40</small>` : '') };
};
/* null: HV không có kỳ vọng */
C.kyVong = (t, i) => { const l = oB(t, i); if (l) return +l.kv || null; const a = hvA(t, i); if (+a?.kv) return +a.kv; const h = C.hv(t.hv[i]), g = +h.target || 6; return /^(Lê Quang Huy|Tạ Minh Quân)$/.test(h.ten) ? 6.5 : Math.max(4.5, g - (C.dotHv(t, i) === 'MT3' ? 0.5 : 1)); };

/* ---- Việc: một danh sách cho mỗi người ---- */
C.CAY = [
  ['case-hoc-thuat', 'Học thuật', ['Chấm Test', 'Nhận Case', 'Mô tả Case', 'Phương án', 'Kết quả PA', 'Phối hợp SOS', 'Tình hình học tập', 'Xét kỳ vọng sau lên FT', 'Khác']],
  ['y-thuc', 'Ý thức & PH', ['Vi phạm', 'Trao đổi với PH', 'Khác']],
  ['ho-so', 'Hồ sơ & lộ trình', ['Lộ trình', 'Chuyển lớp', 'Lịch MT', 'Bổ sung hồ sơ', 'Khác']],
  ['van-hanh', 'Vận hành', ['Báo cáo PH', 'Phân công GV', 'Khác']],
];
const W = (muc, nhom, lop, ds, viec, han, o = {}) => ({ muc, nhom, lops: lop ? [lop] : [], ds: typeof ds === 'string' ? [ds] : ds, viec, han, ...o });
const ht = 'case-hoc-thuat', yt = 'y-thuc', hs = 'ho-so', vh = 'van-hanh', NHI = 'Kiều Thảo Nhi';
const CASE = (nhom, lop, ds, viec, k, han, o) => W(ht, nhom, lop, ds, viec, han, { kn: k, goi: 'moCase', ...o });
/* HV lên lớp MB BE 09: [lớp cũ, tuần vào lớp, hạn riêng nếu khác dòng] */
const LEN_BE = Object.fromEntries([['MB FOU 22', ['Lâm Gia Bảo CT', 'Lê Hải Mai CT', 'Mai Thùy Dương CT', 'Trịnh Đức Long CT']], ['MB FOU 23', ['Hồ Diệu Anh CT', 'Vương Thu Hà CT']]].flatMap(([l, ds]) => ds.map((t) => [t, [l, 'W4 SEP']])));
C.VIEC = {
  [HA]: [
    W(yt, 'Vi phạm', F1, 'Vũ Hải Đăng', 'Xử lý vi phạm', '08/09/26', { them: '1 vi phạm', goi: 'moVp' }), W(yt, 'Vi phạm', F1, 'Kiều Minh Đức', 'Xử lý vi phạm', '16/09/26', { them: '2 vi phạm', goi: 'moVp' }), W(yt, 'Vi phạm', F1, 'Lê Quang Huy', 'Xử lý vi phạm', '17/09/26', { them: '3 vi phạm', goi: 'moVp' }),
    W(ht, 'Phối hợp SOS', F1, 'Trịnh Bảo Ngọc', 'Chọn bước SOS', '15/09/26', { kn: ['R', 'W'], goi: 'moTuyen' }),
    CASE('Mô tả Case', F1, NHI, 'Mô tả Case', ['L', 'R'], '20/09/26', { luot: 'MT2' }), CASE('Mô tả Case', 'MB FT RF 12', 'Đặng Quốc Bảo', 'Mô tả Case', ['L'], '20/09/26', { luot: 'MT1' }), CASE('Kết quả PA', 'MB FOU 11', 'Trương Khánh An', 'Kết quả PA', ['L'], '17/09/26', { luot: 'Final' }),
    CASE('Phương án', F1, 'Vũ Ngọc Lan', 'Xác nhận PA', ['L'], '20/09/26', { luot: 'MT1' }), CASE('Kết quả PA', F1, 'Lý Minh Châu', 'Kết quả PA', ['R'], '17/09/26', { luot: 'MT2' }),
    W(ht, 'Tình hình học tập', F1, 'Trần Thu Hà', 'Tình hình học tập', '20/09/26', { them: 'Lê Thu hỏi' }),
    W(vh, 'Báo cáo PH', 'MB FOU 15', [], 'Báo cáo PH', '15/09/26', { ten: 'Cả lớp', luot: 'Progress', them: 'W2 SEP' }),
  ],
  [LINH]: [
    CASE('Mô tả Case', F1, NHI, 'Mô tả Case', ['W2'], '20/09/26', { luot: 'MT2' }), CASE('Phương án', F1, 'Lý Thanh Tâm', 'Xác nhận PA', ['W2'], '20/09/26', { luot: 'MT2' }), CASE('Kết quả PA', F1, 'Phạm Khánh Linh', 'Kết quả PA', ['W2'], '17/09/26', { luot: 'MT2' }),
    W(yt, 'Vi phạm', 'MB FT 102', 'Quan Hải Đăng', 'Xử lý vi phạm', '17/09/26', { them: '1 vi phạm', goi: 'moVp' }), W(hs, 'Lịch MT', 'MB FT 102', 'Mai Hải Long', 'Xếp lịch MT', '18/09/26', { luot: 'MT3' }), W(vh, 'Báo cáo PH', 'MB FT 102', [], 'Báo cáo PH', '19/09/26', { ten: 'Cả lớp', luot: 'Tháng 9' }),
  ],
  [KHOA]: [W(vh, 'Khác', 'MB FT RF 12', [], 'Soạn đề Mini Test', '20/09/26', { ten: 'Cả lớp', giao: VY, mt: 'Đề Listening và Writing Task 1, thi trong W3 SEP.' }), W(vh, 'Khác', 'MB FOU 12', [], 'Soạn bài ôn Final', '18/09/26', { ten: 'Cả lớp', giao: HA, mt: 'Hai bài ôn G+V cho Final W4 SEP.' }), CASE('Mô tả Case', 'MB FT RF 12', 'Đặng Quốc Bảo', 'Mô tả Case', ['R'], '20/09/26', { luot: 'MT1' }), CASE('Nhận Case', 'MB FT RF 12', 'Đinh Gia Huy', 'Nhận Case', ['R'], '27/09/26', { goi: 'moBanGiao' }), CASE('Mô tả Case', F1, NHI, 'Mô tả Case', ['W1'], '20/09/26', { luot: 'MT2' }), W(ht, 'Phối hợp SOS', 'MB FT RF 12', 'Đặng Quốc Bảo', 'GVCN gặp HV', '20/09/26', { luot: 'SOS', them: 'MT1', goi: 'moTuyen' })],
  [THUTRANG]: [CASE('Phương án', F1, 'Lê Quang Huy', 'Thêm PA', ['S'], '09/09/26', { luot: 'MT3' })],
  [MAI]: [
    W(yt, 'Trao đổi với PH', F1, 'Lương Gia Bảo', 'Trao đổi với PH · Vi phạm', '11/09/26'), W(yt, 'Trao đổi với PH', F1, 'Mạc Tuấn Kiệt', 'Trao đổi với PH · Vi phạm', '16/09/26'), W(yt, 'Trao đổi với PH', F1, 'Vũ Ngọc Lan', 'Trao đổi với PH · SOS', '17/09/26', { luot: 'MT2', goi: 'moTuyen' }), W(yt, 'Trao đổi với PH', F1, NHI, 'Trao đổi với PH · SOS', '20/09/26', { luot: 'MT2', goi: 'moTuyen' }),
    W(yt, 'Trao đổi với PH', 'MB FT 105', 'Kiều Thu Trang', 'Trao đổi với PH · SOS', '20/09/26', { luot: 'MT2', goi: 'moTuyen' }),
    W(hs, 'Bổ sung hồ sơ', F1, 'Trần Hữu Phúc', 'Bổ sung hồ sơ', '18/09/26', { luot: 'Ngày thi' }), W(hs, 'Lịch MT', F1, 'Chu Nhật Minh', 'Xếp lịch MT', '18/09/26', { luot: 'MT3' }), W(hs, 'Chuyển lớp', 'MB FT RF 12', 'Đinh Gia Huy', 'Trao đổi với PH · Chuyển lớp', '20/09/26', { cl: { 'Đinh Gia Huy': ['MB FT 101', 'W3 SEP'] } }),
    /* cùng lớp mới, khác tuần vào: một dòng ; hạn của dòng là hạn sớm nhất */
    W(hs, 'Chuyển lớp', 'MB BE 09', ['Lê Hải Mai CT', 'Nguyễn Diệp Thảo CT'], 'Trao đổi với PH · Chuyển lớp', '20/09/26', { cl: { 'Lê Hải Mai CT': ['MB FOU 22', 'W4 SEP'], 'Nguyễn Diệp Thảo CT': ['MB FOU 24', 'W1 OCT', '27/09/26'] } }),
    W(yt, 'Trao đổi với PH', 'MB FOU 12', ['Dương Ngọc Ánh', 'Hồ Diệu Linh'], 'Trao đổi với PH · Kết quả Progress', '20/09/26'),
    W(hs, 'Bổ sung hồ sơ', 'MB FT 103', 'Hồ Thảo Nhi', 'Bổ sung hồ sơ', '18/09/26', { luot: 'Ngày thi' }), W(hs, 'Lịch MT', 'MB FT 102', 'Quan Hải Đăng', 'Xếp lịch MT', '18/09/26', { luot: 'MT3' }),
  ],
  [VY]: [
    W(ht, 'Xét kỳ vọng sau lên FT', 'MB FT 102', 'Vương Đức Anh', 'Xét kỳ vọng', '18/09/26', { luot: 'MT1' }), W(hs, 'Lộ trình', 'MB FOU 14', [], 'Chốt lộ trình', '10/09/26', { ten: 'Cả lớp' }), W(hs, 'Lộ trình', 'MB FOU 12', [], 'Chốt lộ trình', '18/09/26', { ten: 'Cả lớp' }),
    W(vh, 'Phân công GV', 'MB FT 103', [], 'Phân công GV', '16/09/26', { ten: 'Cả lớp', kn: ['R', 'S'] }), W(vh, 'Khác', '', [], 'Họp tổ Writing', '18/09/26', { ten: 'Cả tổ', mt: 'Thống nhất cách chữa Writing Task 2 trước MT tháng 10.' }),
  ],
  [BINH]: [W(ht, 'Phối hợp SOS', 'MB FT 105', 'Kiều Thu Trang', 'Kết quả họp', '27/09/26', { luot: 'SOS', them: 'MT2', goi: 'moTuyen' }), W(ht, 'Phối hợp SOS', F1, ['Ngô Bảo Châu', 'Phạm Khánh Linh', 'Lý Thanh Tâm', NHI], 'Kết quả họp', '27/09/26', { luot: 'SOS', them: 'MT2', goi: 'moTuyen' }), W(vh, 'Khác', 'CP FT 05', [], 'Xếp phòng thi', '18/09/26', { ten: 'Cả lớp', mt: 'MT2 thi W2 OCT, cần hai phòng.' })],
  [XEPLICH]: [W(ht, 'Phối hợp SOS', 'MB FT 105', 'Kiều Thu Trang', 'Xếp lịch họp', '20/09/26', { luot: 'SOS', them: 'MT2', goi: 'moTuyen' }), W(ht, 'Phối hợp SOS', F1, NHI, 'Xếp lịch họp', '20/09/26', { luot: 'SOS', them: 'MT2', goi: 'moTuyen' }), W(hs, 'Lịch MT', F1, 'Lê Quang Huy', 'Xếp lịch MT', '25/09/26', { luot: 'MT4' }), W(hs, 'Lịch MT', 'MB FT 103', ['La Khánh Chi', 'Hồ Thảo Nhi', 'Vũ Đức Anh'], 'Xếp lịch MT', '18/09/26', { luot: 'MT2' }),
    W(hs, 'Chuyển lớp', 'MB FT RF 12', 'Đinh Gia Huy', 'Nhận thông tin', '20/09/26', { luot: 'Chuyển lớp', cl: { 'Đinh Gia Huy': ['MB FT 101', 'W3 SEP'] } }),
    W(hs, 'Chuyển lớp', 'MB BE 09', Object.keys(LEN_BE), 'Nhận thông tin', '20/09/26', { luot: 'Chuyển lớp', cl: LEN_BE }), W(hs, 'Chuyển lớp', 'MB BE 09', 'Nguyễn Diệp Thảo CT', 'Nhận thông tin', '27/09/26', { luot: 'Chuyển lớp', cl: { 'Nguyễn Diệp Thảo CT': ['MB FOU 24', 'W1 OCT'] } })],
  'Đặng Thanh Tùng': [W(hs, 'Bổ sung hồ sơ', 'MB FT 102', ['Quan Hải Đăng', 'Ngô Gia Hân'], 'Bổ sung hồ sơ', '18/09/26', { luot: 'Ngày thi' }), W(hs, 'Bổ sung hồ sơ', F1, ['Lê Minh Đức', 'Hồ Gia Hân'], 'Bổ sung hồ sơ', '18/09/26', { luot: 'Target' }), W(vh, 'Khác', 'MB FOU 12', [], 'In đề Final', '18/09/26', { ten: 'Cả lớp', giao: VY, mt: 'Final thi W4 SEP, in đủ số HV của lớp.' })],
  [DUYEN]: [W(vh, 'Khác', 'MB FT 105', [], 'Nộp giáo án Writing', '11/09/26', { ten: 'Cả lớp', giao: VY, mt: 'Giáo án Writing Task 2 của tháng 9.' }), CASE('Kết quả PA', 'MB FT 105', 'Kiều Thu Trang', 'Kết quả PA', ['W2'], '17/09/26', { luot: 'MT2' })],
  [VINH]: [W(vh, 'Khác', 'MB FT 105', [], 'Dự giờ Speaking', '16/09/26', { ten: 'Cả lớp', giao: VY, mt: 'Dự một buổi Speaking trong W3 SEP.' }), W(ht, 'Phối hợp SOS', 'MB FT 105', 'Hồ Minh Quân', 'Chọn bước SOS', '15/09/26', { luot: 'MT1', kn: ['L', 'S'], goi: 'moTuyen' }), W(ht, 'Phối hợp SOS', 'MB FT 105', 'Kiều Thu Trang', 'GVCN gặp HV', '20/09/26', { luot: 'SOS', them: 'MT2', goi: 'moTuyen' })],
  'Lê Thu': [W(yt, 'Trao đổi với PH', 'MB FT RF 12', 'Đặng Quốc Bảo', 'Trao đổi với PH · SOS', '20/09/26', { luot: 'MT1', goi: 'moTuyen' })],
  [MOI]: [], 'Chưa có TVV': [],
};
/* có B: việc của MB FT 101 lấy từ danh sách việc của lớp (mục 8), mỗi dòng bên đó là một dòng ở đây ; hai bước họp chỉ có ở đây */
if (B) Object.keys(C.VIEC).forEach((ai) => { C.VIEC[ai] = C.VIEC[ai].filter((v) => v.lops[0] !== F1 || (v.goi === 'moTuyen' && /họp$/.test(v.viec))); });
const CAY_B = { ht, yt, hs, vh }, NHOM_B = [[/^Mô tả Case/, 'Mô tả Case'], [/PA$/, 'Phương án'], [/bước SOS|gặp HV/, 'Phối hợp SOS'], [/^Tình hình/, 'Tình hình học tập'], [/^Xử lý vi phạm/, 'Vi phạm'], [/^Trao đổi/, 'Trao đổi với PH'], [/^Bàn giao/, 'Chuyển lớp']], nhoB = new WeakMap();
const vB = (v) => { if (!nhoB.has(v)) nhoB.set(v, { b: v, muc: CAY_B[v.cay], nhom: v.viec === 'Kết quả PA' ? v.viec : NHOM_B.find(([r]) => r.test(v.viec))?.[1] || 'Khác', lops: [F1], viec: v.viec, luot: v.luot, kn: v.kn.length ? v.kn : undefined, han: v.han, xong: !!v.xong, get ds() { return v.hv.map(([t]) => t); }, get them() { const n = v.hv.length === 1 && v.viec === 'Xử lý vi phạm' ? B.vpCua(v.hv[0][0])?.vp.length : 0; return n ? `${n} vi phạm` : ''; } }); return nhoB.get(v); };
const viecB = (ai) => (B ? [...B.viec, ...B.daXong].filter((v) => v.ai === ai && !v.cho).map(vB) : []);
const chamViec = (ai) => {
  const nho = {}; C.conCham(ai).forEach((x) => (nho[x.tuan] ??= []).push(x));
  const ds = C.ds.filter((t) => nho[t]).map((tuan) => { const x = nho[tuan], n = x.reduce((s, y) => s + y.n, 0); return { muc: ht, nhom: 'Chấm Test', lops: x.map((y) => y.lop), theo: Object.fromEntries(x.map((y) => [y.lop, y.n])), ds: [], ten: `${n} bài`, viec: 'Chấm Test', tuan, han: x[0].han, moi: true, bam: () => C.moTest({ lop: x[0].lop, tuan }) }; });
  if ((ai === THUTRANG || ai === MOI) && C.chung().length) ds.push({ muc: ht, nhom: 'Chấm Test', ds: [], ten: `${C.chung().length} bài`, lops: [...new Set(C.chung().map((x) => x.lop))], viec: 'Speaking chung', tuan: 'W2 SEP', han: '16/09/26', moi: true, bam: () => C.moTest({ chung: true }) });
  return ds;
};
/* việc toi giao cho người khác, còn chưa xong ; hạn gần đứng trên */
C.daGiao = (toi) => Object.entries(C.VIEC).flatMap(([ai, ds]) => ds.filter((v) => v.giao === toi && !v.xong).map((v) => ({ v, ai }))).sort((a, b) => C.so(a.v.han) - C.so(b.v.han));
/* Tên việc ở mọi danh sách = [việc, đầu việc chính (in đậm), một mẩu nhạt] (ten-viec.md). Dòng "n HV" chỉ ghi phần mọi HV giống nhau ; ten: phần của riêng HV đó */
const chungCua = (ds, f) => { const x = [...new Set(ds.map(f))]; return x.length === 1 ? x[0] || '' : ''; }, bacCua = (t) => B?.vpCua?.(t)?.xong?.dich || '';
const tuanThi = (t, luot) => { const h = t && CHUNG.A?.hvGoc?.(t, 'L'), g = CHUNG.A?.HV[t], x = h?.luot === luot ? h : g?.luot === luot ? g : null; return x?.tuan || ''; };
C.kyNang = (v) => (/^Phân công GV/.test(v.viec) ? [] : v.kn || []);
C.tenViec = (v, ten) => {
  const ds = ten ? [ten] : v.ds, [, goc, duoi] = v.viec.match(/^(.+?)(?: · (.+))?$/), lop = v.cl && [...new Set(ds.map((t) => v.cl[t][0]))], bg = goc.match(/^Bàn giao sang (.+)/);
  if (v.cl) return [goc, 'Chuyển lớp', lop.length === 1 ? `từ ${lop[0]}` : goc === 'Nhận thông tin' ? `từ ${lop.length} lớp` : ''];
  if (bg) return ['Bàn giao', 'Chuyển lớp', `→ ${bg[1]}`];
  if (goc === 'Xử lý vi phạm') { const n = ds.length === 1 ? parseInt(v.them, 10) || B?.vpCua?.(ds[0])?.vp.length : 0; return ['Xử lý', n ? `${n} vi phạm` : 'Vi phạm', '']; }
  if (/^(Mô tả Case|Thêm PA|Xác nhận PA|Kết quả PA)$/.test(goc)) return [goc, v.luot || '', chungCua(ds, (t) => tuanThi(t, v.luot))];
  if (goc === 'Tình hình học tập') return [goc, '', v.them || chungCua(ds, (t) => (C.hv(t)?.tvv ? `${C.hv(t).tvv} hỏi` : ''))];
  if (goc === 'Xếp lịch MT') return ['Xếp lịch', v.luot, ''];
  if (goc === 'Xếp lịch thi bù') return ['Xếp lại', 'MT vắng', v.luot || ''];
  if (goc === 'Xét kỳ vọng') return [goc, 'Sau lên FT', v.luot || ''];
  if (goc === 'Phân công GV') return ['Phân công', `GV ${(v.kn || []).map((k) => (B?.TEN_KN || {})[k] || CHUNG.A?.KN[k] || k).join(', ')}`, ''];
  if (duoi === 'Vi phạm') return [goc, duoi, chungCua(ds, bacCua)];
  return duoi ? [goc, duoi, v.luot || ''] : [goc, v.luot || '', v.them || ''];
};
C.moTa = (v, ten) => { const [viec, chinh, nhat] = C.tenViec(v, ten || undefined), cl = v.cl?.[ten]; if (cl) return moTaCl(v, ten, cl, viec); const f = MO_TA_V.find(([r]) => r.test(`${viec} ${chinh}`)); return f ? f[1](chinh, nhat, v, ten) : v.mt || ''; };
/* GV lớp mới: lớp trong danh sách, hoặc lớp BE vừa mở */
const LOP_BE = { 'MB BE 09': { gvcn: THUTRANG, day: { L: KHOA, R: KHOA, W: KHOA, S: THUTRANG } } };
const moTaCl = (v, ten, cl, viec) => { const r = A.luot(A.khoaCl(ten)), l = C.lop(v.lops[0]) || LOP_BE[v.lops[0]], day = {}; Object.entries(l?.day || {}).forEach(([k, g]) => g && (day[g] ||= []).push(k)); const o = [['Vào lớp', `${cl[1]} · ${r.vao}`], ['GVCN', l?.gvcn], ...(viec === 'Nhận thông tin' ? [['GV', Object.entries(day).map(([g, k]) => `<span class="c-gv-mon">${g} ${kn(...k)}</span>`).join('')]] : []), ['Lý do', r.ly]].filter((x) => x[1]); return `<b>${ten}</b> chuyển từ <b>${cl[0]}</b> sang <b>${v.lops[0]}</b>.<dl class="c-tt c-tt-cl">${o.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`; };
const MO_TA_V = [
  [/^(Mô tả Case|Xác nhận PA|Thêm PA|Kết quả PA)/, (c, n, v, ten) => `Case <b>${C.kyNang(v).map((k) => A.KN[k]).join(', ')}</b> của <b>${ten}</b>${c ? ` sau ${c}` : ''}.`],
  [/^Trao đổi với PH (Vi phạm|SOS)/, (c, n, v, ten) => `Báo PH về ${c === 'SOS' ? `SOS${n ? ` sau ${n}` : ''}` : 'vi phạm'} của <b>${ten}</b>.`],
  [/^Trao đổi với PH Kết quả/, (c, n, v, ten) => `Báo PH ${c.toLowerCase().replace('progress', 'Progress').replace('final', 'Final')} của <b>${ten}</b>.`],
  [/^Xếp lịch MT\d/, (c, n, v, ten) => `<b>${ten}</b> chưa có lịch ${c}. Hẹn HV rồi ghi ngày thi.`],
  [/^Xếp lại MT vắng/, (c, n, v, ten) => `<b>${ten}</b> vắng ${n}${v.kn ? ` ${v.kn.join(', ')}` : ''}. Xếp buổi thi bù.`],
  [/^Bổ sung hồ sơ/, (c, n, v, ten) => `Hồ sơ của <b>${ten}</b> còn thiếu ${c.toLowerCase().replace('target', 'Target')}.`],
  [/^Tình hình học tập/, (c, n, v, ten) => `Ghi tình hình học tập tuần này của <b>${ten}</b>.`],
  [/^Báo cáo PH/, (c, n, v) => `Gửi báo cáo ${c.replace('Tháng', 'tháng')}${n ? ` · ${n}` : ''} cho PH cả lớp <b>${v.lops[0]}</b>.`],
  [/^Chốt lộ trình/, (c, n, v) => `Chọn lớp kế tiếp cho từng HV của <b>${v.lops[0]}</b>.`],
  [/^Xét kỳ vọng/, (c, n, v, ten) => `<b>${ten}</b> vừa lên Fast Track. Xét lại kỳ vọng ${n}.`],
  [/^Phân công/, (c, n, v) => `<b>${v.lops[0]}</b> chưa có ${c}.`],
];
/* một cách đếm cho mọi chỗ ghi số việc (N409): dòng "3 HV" là 3 việc ; việc cả lớp, chấm bài là 1 */
C.dem = (ds) => ds.reduce((s, v) => s + Math.max(1, v.ds.length), 0);
/* việc chưa xong của một người, hạn gần đứng trên, SOS 3 trước trong cùng ngày */
C.mucSos = (v) => (v.b ? v.b.hv[0]?.[1] || 0 : v.goi === 'moCase' || v.goi === 'moTuyen' ? C.hv(v.ds[0])?.sos?.[0] || 0 : 0);
C.viec = (ai, xong = false) => [...(xong ? [] : chamViec(ai)), ...(C.VIEC[ai] || []), ...viecB(ai)].filter((v) => !!v.xong === xong).sort((a, b) => C.so(a.han) - C.so(b.han) || C.mucSos(b) - C.mucSos(a));
/* Case chưa có PA: đang chờ mô tả hoặc chờ thêm PA */
C.CHUA_PA = /^(Mô tả Case|Thêm PA)$/;
C.chuaPa = (ten) => Object.keys(C.VIEC).some((ai) => C.viec(ai).some((v) => (C.CHUA_PA.test(v.viec) || v.viec === 'Chọn bước SOS') && v.ds.includes(ten)));
/* số cạnh "Công việc" và số bài còn phải chấm: tính lúc đọc, màn của nhóm nào cũng ra cùng một số */
Object.keys(C.VIEC).forEach((ai) => Object.defineProperty(SO_VIEC, ai, { enumerable: true, get: () => { const d = C.viec(ai); return [C.dem(d), C.dem(d.filter((v) => C.qua(v.han)))]; } }));
Object.keys(DL.cham).forEach((ai) => Object.defineProperty(DL.cham, ai, { get: () => C.conCham(ai).map((x) => [x.lop, x.tuan, x.n]) }));
C.toi = () => { const o = manNay(); return o.toi || TOI[o.vai]; };
/* BPXL: thanh trên bắt đầu bằng Test, không có Tổng quan, như web nay */
const soDau = C.soDau = () => { if (manNay().vai === 'BPXL') $$('[data-hd=nav-tong-quan]', goc).forEach((x) => { const t = $('[data-hd=nav-test]', x.parentElement); if (t) x.parentElement.prepend(t); x.remove(); }); const a = $('[data-hd=nav-cong-viec]', goc), so = SO_VIEC[C.toi()], s = a && $('span', a); if (!s || !so) return; const [n, q] = so; s.textContent = n; s.title = `${n} việc cần làm ngay, ${q} quá hạn`; s.classList.toggle('hidden', !n); ['border-late-line', 'bg-late-bg', 'text-late'].forEach((c) => s.classList.toggle(c, !!q)); s.classList.toggle('border-transparent', !q); };
document.addEventListener('click', () => setTimeout(soDau));
/* xong việc hay sửa điểm trong khung của B thì màn C đang mở vẽ lại */
C.nghe = (o, ve) => B?.dangKy(() => { if (o.isConnected) ve(); });

/* ---- Mở một việc: nhóm A, B có khung riêng ; còn lại một khung chung ---- */
const ngLam = (v) => Object.keys(C.VIEC).find((ai) => C.VIEC[ai].includes(v));
C.mo = (v, ten, ve) => {
  v = Object.values(C.VIEC).flat().find((x) => x === v || (x.viec === v.viec && x.ds === v.ds && x.han === v.han)) || v;
  if (v.bam) return v.bam(); const nguoi = ten || v.ds[0], vai = manNay().vai, toi = C.toi(), b = v.b;
  /* bước SOS, Trao đổi với PH · SOS: vào thẳng khung của việc đó trong tuyến */
  if (b && !b.xong && ['sos', 'ph'].includes(b.mo)) return B.moTuyen({ ten: nguoi, vai, toi, viec: b.viec });
  /* tình hình học tập, kể cả đã xong: khung hai tuyến của nó */
  const th = b?.xong && /Tình hình học/.test(b.viec) && B.THHT?.find((m) => m[0] === nguoi && m[5]?.[/^Trao đổi/.test(b.viec) ? 'ph' : 'tra']?.ngay); if (th) return B.moTinhHinh(th, vai, toi);
  /* việc của lớp đã xong vẫn là khung chung, đủ nội dung, sửa và mở lại được (K8) */
  if (b?.xong) return C.khungViec(v, nguoi, ve);
  if (b && b.mo !== 'bu') return B.moViec(b, nguoi, vai, toi);
  if (!b && v.goi && CHUNG[v.goi]) return goi(v.goi, { ten: nguoi, kn: v.kn?.[0], ds: v.kn, vai, viec: v.viec, toi });
  return C.khungViec(v, nguoi, ve);
};
/* việc không có khung riêng: một loại khung của nhóm A, đủ khối như Xếp lịch họp (K8). Phụ trách, Hạn, Theo dõi · Mô tả · Kết quả / ghi chú · Tuyến (chỉ việc thuộc tuyến) · Bình luận · Nhật ký */
const khoiVb = (ten, nd) => `<div class="vb muc-pn"><div class="vb-dau"><h3 class="muc-h">${ten}</h3></div><div class="vb-nd">${nd}</div></div>`;
/* chữ mờ trong ô Kết quả theo loại việc ; không khớp thì như web nay */
const GOI_Y = [[/^Trao đổi với PH Chuyển lớp/, 'PH đã nắm lịch lớp mới chưa, hỏi gì'], [/^Trao đổi với PH/, 'Đã báo PH gì, PH nói gì, hẹn gì'], [/^Nhận thông tin/, 'Đã nắm chưa, cần chuẩn bị gì'], [/^Xếp lịch MT/, 'Thi ngày nào, mấy giờ, phòng nào'], [/^Xếp lại/, 'Thi bù ngày nào, mấy giờ, phòng nào'], [/^Bổ sung hồ sơ/, 'Đã hỏi ai, còn thiếu gì'], [/^Tình hình học tập/, 'HV học thế nào, cần lưu ý gì'], [/^Báo cáo PH/, 'Đã gửi chưa, PH nào hỏi lại'], [/^(Chốt|Xét kỳ vọng)/, 'Chọn gì, vì sao']];
C.goiY = (ten) => GOI_Y.find(([r]) => r.test(ten))?.[1] || 'Ghi kết quả, ghi chú';
const NGAY = DL.nay, xongVi = (nut) => nut.replace(/<button type="button" class="nut-ht" data-a="xong"[^>]*>(.*?)<\/button>/, '<span class="nut-ht tinh">$1</span>');
/* việc trong tuyến Vi phạm, SOS đã xong: các bước trước nó */
const BUOC_TRUOC = { 'Vi phạm': [['Ghi vi phạm', 'GV'], ['Xử lý vi phạm', HA]], SOS: [['Máy báo SOS', 'Máy'], ['Chọn bước SOS', HA]], 'Mô tả Case': [['Mở Case', 'Máy']], 'Xác nhận PA': [['Mở Case', 'Máy'], ['Mô tả Case', 0]], 'Kết quả PA': [['Mô tả Case', 0], ['Xác nhận PA', 0]] };
/* việc tự tạo hay việc lớp: người giao, Head, Admin sửa được người, hạn, tên, mô tả ; các việc trong tuyến thì không */
const suaDuoc = (p) => !p.hv && (p.v.giao ? p.v.giao === p.toi : /^(Head|Admin)/.test(p.vai) && p.ai === p.toi), laTay = (v) => v.nhom === 'Khác' && !C.RUOT?.some(([r]) => r.test(v.viec));
const NG_LAM = () => Object.keys(C.VIEC).filter((n) => n !== 'Chưa có TVV');
const sangNg = (v, ng, i) => { Object.values(C.VIEC).forEach((d) => { const j = d.indexOf(v); if (j >= 0) d.splice(j, 1); }); if (ng) C.VIEC[ng].splice(i ?? C.VIEC[ng].length, 0, v); };
/* đổi thông tin của việc: lưu ngay, Hoàn tác trả đúng chỗ cũ */
const doiV = (pn, p, f, nk, chu) => { const { v } = p, cu = { viec: v.viec, han: v.han, mt: v.mt, khan: v.khan }, ai = p.ai, i = C.VIEC[ai]?.indexOf(v), s = structuredClone(A.ST[p.ten]); f(); A.ST[p.ten].nk.unshift({ luc: NGAY, ng: p.toi, chu: nk }); const lui = () => { Object.assign(v, cu); sangNg(v, ai, i); p.ai = ai; A.ST[p.ten] = s; p.k.ve(); if (pn.isConnected && pn._v === p) A.lai(pn); }; A.lui = lui; p.k.ve(); A.lai(pn); if (chu) bao(`✓ ${chu}`, lui); return lui; };
const hopChu = (neo, nhan, o, nut, f) => { const h = A.hop(neo, { nhan, rong: 320, than: `<form class="c4-hopchu">${o}<p class="a-can" role="alert" hidden></p><div><button type="button" class="btn" data-dong-hop>Huỷ</button><button type="submit" class="btn btn-primary">${nut}</button></div></form>` }); $('form', h).addEventListener('submit', (e) => { e.preventDefault(); const loi = f(h); if (loi) { const c = $('.a-can', h); c.textContent = loi; c.hidden = false; } else h.dong(); }); return h; };
const oChu = (nhan, ma, gt = '', goiY = '') => `<label><span>${nhan}</span><input class="field" data-c="${ma}" value="${A.thoat(gt)}" placeholder="${goiY}" autocomplete="off"></label>`, gtO = (h, ma) => $(`[data-c=${ma}]`, h).value.trim();
const LAM_V = (p) => ({
  doiNg: (pn, _, b) => C.chon(b, 'Phụ trách', NG_LAM().map((n) => [n, n]), p.ai, (n) => n !== p.ai && doiV(pn, p, () => { sangNg(p.v, n); p.ai = n; }, `Giao cho ${n}`, `Đã giao cho ${n}`)),
  doiHan: (pn, _, b) => hopChu(b, 'Hạn', oChu('Hạn', 'h', p.v.han, 'dd/mm/yy'), 'Lưu', (h) => { const d = C.docNgay(gtO(h, 'h')); if (!d) return 'Gõ ngày, ví dụ 18/09/26'; doiV(pn, p, () => { p.v.han = d; }, `Đổi hạn ${d}`, `Đã đổi hạn ${d}`); }),
  khan: (pn) => doiV(pn, p, () => { p.v.khan = !p.v.khan; }, p.v.khan ? 'Bỏ Khẩn cấp' : 'Bật Khẩn cấp'),
  suaMt: (pn) => { p.suaMt = 1; A.lai(pn); $('[data-soan=mt]', pn).focus(); },
  menu: (pn, _, b) => A.thucDon(b, [['Sửa tên', (n) => hopChu(n, 'Sửa tên', oChu('Tên việc', 't', p.v.viec), 'Lưu', (h) => { const t = gtO(h, 't'); if (t.length < 3) return 'Tên việc từ 3 ký tự'; if (t !== p.v.viec) doiV(pn, p, () => { p.v.viec = t; }, `Đổi tên thành ${t}`, 'Đã đổi tên việc'); })], ...(p.k.da() ? [] : [['Đóng việc', () => p.k.doi(pn, p, p.v.viec, () => { p.v.dong = 1; })]]), ['Xoá việc', () => { const { v, ai } = p, i = C.VIEC[ai].indexOf(v); sangNg(v); $('.k-pn', goc).dong(); p.k.ve(); bao(`✓ Đã xoá việc · ${v.viec}`, () => { sangNg(v, ai, i); p.k.ve(); }); }, 1]]),
  themCon: (pn, _, b) => hopChu(b, 'Việc con', `${oChu('Tên việc', 't')}<label><span>Phụ trách</span><select class="field" data-c="ng">${NG_LAM().map((n) => `<option ${n === p.ai ? 'selected' : ''}>${n}</option>`).join('')}</select></label>${oChu('Hạn', 'h', p.v.han, 'dd/mm/yy')}`, 'Thêm', (h) => { const t = gtO(h, 't'), d = C.docNgay(gtO(h, 'h')); if (t.length < 3) return 'Tên việc từ 3 ký tự'; if (!d) return 'Gõ hạn, ví dụ 18/09/26'; A.doi(pn, `Đã thêm việc con · ${t}`, (s) => { (s.con ??= []).push({ ten: t, ng: gtO(h, 'ng'), han: d }); }, `Thêm việc con · ${t}`); }),
  xongCon: (pn, i) => A.doi(pn, '', (s) => { s.con[i].xong = !s.con[i].xong; }, 'Đổi trạng thái việc con'),
});
/* việc không ai theo dõi: ẩn hẳn ô Theo dõi */
const KO_THEO = /^(Báo cáo PH|Chấm Test|Speaking chung)/;
A.VE.viec = (p) => {
  const { v, hv, ai, k } = p, s = A.ST[p.ten], b = v.b, cua = ai === p.toi, da = k.da(), kho = b ? (b.nhap ||= {}) : (v.ghi ||= {}), cl = v.cl?.[hv], [viec, chinh, nhat] = C.tenViec(v, hv || undefined), ten = `${viec} ${chinh}`, R = C.RUOT?.find(([r]) => r.test(v.viec))?.[1](p, { cua, da }), mt = R?.moTa || C.moTa(v, hv, p.toi), sua = suaDuoc(p), tay = laTay(v);
  /* kho giữ chữ trơn để Hồ sơ HV đọc lại được ; bản có định dạng nằm ở s.kq */
  const chu = (s.kq.goc === kho[hv] && s.kq.chu) || A.thoat(kho[hv] || ''), dau = A.nguoiViec(p, ai, v.cl?.[hv]?.[2] || v.han || 'Chưa có hạn', { ht: da ? NGAY : R ? null : '', dong: v.dong, doiNg: sua, doiHan: sua, khan: sua ? !!v.khan : v.khan ? 1 : null, koTheo: KO_THEO.test(v.viec) });
  const oMt = !sua || !tay ? (mt ? khoiVb('Mô tả', mt) : '') : p.suaMt ? `<div class="muc-pn"><h3 class="muc-h a-dau">Mô tả</h3><div class="a-o">${A.soan('mt', 'Mô tả', { goiY: 'Thêm mô tả…', html: mt })}</div></div>` : `<div class="vb muc-pn"><div class="vb-dau"><h3 class="muc-h">Mô tả</h3></div><div class="vb-nd bam" role="button" tabindex="0" data-a="suaMt" aria-label="Sửa Mô tả">${mt || '<span class="text-faint">Thêm mô tả…</span>'}</div><div class="duoi-o" aria-live="polite">${p.luuMt && A.lui === p.luuMt ? '<span class="tt-luu da">✓ Đã lưu</span><button type="button" class="link-nho" data-a="hoanTac">Hoàn tác</button>' : ''}</div></div>`;
  const kq = R ? '' : cua ? `<div class="muc-pn"><h3 class="muc-h a-dau">Kết quả / ghi chú</h3><div class="a-o">${A.soan('kq', 'Kết quả / ghi chú', { goiY: C.goiY(ten), html: chu })}<div class="duoi-o" data-tt="kq" aria-live="polite">${p.daLuu ? '<span class="tt-luu da">✓ Đã lưu</span><button type="button" class="link-nho" data-a="hoanTac">Hoàn tác</button>' : ''}</div></div></div>` : khoiVb('Kết quả / ghi chú', chu || '<span class="text-faint">Chưa có kết quả</span>'); p.daLuu = 0;
  const nay = viec === 'Nhận thông tin' ? 'tin' : 'ph', kin = p.vai === 'BPXL', truoc = BUOC_TRUOC[v.viec.split(' · ')[1] || v.viec], con = s.con || [], xongCon = con.filter((x) => x.xong).length;
  const tn = cl ? A.tuyenCl(hv, p.toi, nay, { daNay: da, kin, ai }) : truoc ? tuyen('', truoc.map(([t, n]) => buoc({ tt: 'xong', ten: t, ng: A.la(n || ai, p.toi) })).join('') + buoc({ tt: da ? 'xong' : 'dang', ten: viec, ng: A.la(ai, p.toi), han: v.han, nay: 1 })) : R || tay ? tuyen(`Xong <b>${1 + !!da + xongCon}/${2 + con.length}</b>`, buoc({ tt: 'xong', ten: v.giao ? 'Giao việc' : 'Tạo việc', ng: v.giao ? A.la(v.giao, p.toi) : 'Máy', han: v.giao ? '07/09/26' : '' }) + buoc({ tt: da ? 'xong' : 'dang', ten: 'Thực hiện', ng: A.la(ai, p.toi), han: v.han, nay: 1 }) + con.map((x, i) => buoc({ tt: x.xong ? 'xong' : 'dang', con: 1, ten: x.ten, ng: A.la(x.ng, p.toi), han: x.han, bam: i })).join('')).replace(/data-bam="/g, 'data-a="xongCon:') + (cua || sua ? '<button type="button" class="btn btn-sm c4-con" data-a="themCon">+ Việc con</button>' : '') : '';
  return { ten: hv ? `${viec} · ${hv}` : v.viec, phu: R?.phu || [v.lops.join(', '), C.kyNang(v).map((x) => A.KN[x]).join(', '), [chinh, nhat].filter(Boolean).join(' ')], quay: !!cl, menu: sua && tay,
    than: `${cua || sua ? dau : xongVi(dau)}${oMt}${R ? `<div class="c4-rieng">${R.than}</div>` : kq}${tn}${hv ? `<div class="a-vk">${B?.viecKhac(hv, b || { viec: v.viec }, { vai: p.vai, toi: p.toi }) || ''}</div>` : ''}${A.duoi(p)}`,
    chan: `<button type="button" class="btn" data-a="dong" data-dong>Đóng</button>${R?.chan || '<span class="flex-1"></span>'}${!R && cua && !da ? `<button type="button" class="btn btn-primary" data-a="xong" data-luu ${chu ? '' : 'disabled'}>Lưu · hoàn thành</button>` : ''}`, doi: R?.doi,
    go: (pn, t) => { if (R) return R.go?.(pn, t); const n = $('[data-luu]', pn); if (t.dataset?.soan === 'kq' && n) n.disabled = !t.textContent.trim(); },
    roi: (pn, t) => { if (t.dataset?.soan === 'mt') { const m = t.textContent.trim() ? t.innerHTML : ''; p.suaMt = 0; return A.sauBam(() => { if (!pn.isConnected || pn._v !== p) return; if (m === (v.mt || '')) return A.lai(pn); p.luuMt = doiV(pn, p, () => { v.mt = m; }, 'Sửa mô tả'); A.lai(pn); }); } if (t.dataset?.soan !== 'kq') return; const co = t.textContent.trim(), moi = co ? t.innerHTML : ''; if (moi === chu) return; const cu = [structuredClone(s), kho[hv]]; kho[hv] = co ? t.innerText.trim() : ''; s.kq = { chu: moi, goc: kho[hv] }; s.nk.unshift({ luc: NGAY, ng: p.toi, chu: 'Ghi kết quả' }); A.lui = () => { [A.ST[p.ten], kho[hv]] = cu; A.lai(pn); }; A.sauBam(() => { if (pn.isConnected && pn._v === p) { p.daLuu = 1; A.lai(pn); } }); },
    lam: { ...LAM_V(p), ...R?.lam, chinh: (pn) => A.sang(pn, { loai: 'phieu', ten: A.khoaCl(hv) }), xong: (pn) => k.doi(pn, p, [viec, chinh, hv && `· ${hv}`].filter(Boolean).join(' ')) } };
};
/* ---- Việc vừa sinh: hiện ngay tại màn đang đứng, cùng khung với mọi việc ; đóng thì đứng lại chỗ cũ (N494).
   CHUNG.viecVuaGiao(ds, { neo, hoan, tiep, chinh })
   ds = [{ viec, dau?, ten, lop, nguoi, han, mota? }]. Thêm được: v = dòng thật ở C.VIEC (sửa ở đây là sửa dòng đó) ; luu(x) = tự ghi về nguồn ; tuyen(x) = chữ khối Tuyến ; khoa = tách hai việc trùng tên.
   hoan = trả lại hết các việc vừa sinh ; tiep = [chữ nút, hàm(pn)] nút chính ở chân ; them = một câu ngắn cạnh dòng ✓ ; chinh = hàm(pn) của "Quay lại việc chính" ---- */
C.boViec = (v) => { sangNg(v); soDau(); B?.veLai(); };
C.vuaGiao = (ds, o = {}) => { ds.forEach((x) => { x.khoa = ['vừa giao', x.viec, x.dau, x.ten, x.lop, x.nguoi, x.khoa].filter(Boolean).join(' · '); delete A.ST[x.khoa]; A.stViec(x.khoa, x.lop, [C.toi(), C.lop(x.lop)?.gvcn, VY].filter((n) => n !== x.nguoi), [{ luc: NGAY, ng: C.toi(), chu: 'Giao việc' }]); }); return { loai: 'vuaGiao', ds, i: 0, ten: ds[0].khoa, kn: undefined, ...o }; };
CHUNG.viecVuaGiao = (ds, o = {}) => A.moKhung({ ...C.vuaGiao(ds, o), toi: C.toi(), vai: manNay().vai });
A.VE.vuaGiao = (p) => {
  const { ds } = p, x = ds[p.i], nhieu = ds.length > 1, toi = p.toi;
  /* đổi người, hạn, mô tả: lưu ngay vào việc đó, Hoàn tác trả đúng như trước */
  const ghi = (y) => { if (y.v) { if (!C.VIEC[y.nguoi]?.includes(y.v)) sangNg(y.v, y.nguoi); y.v.han = y.han; y.v.mt = y.mota || ''; } y.luu?.(y); soDau(); B?.veLai(); };
  const doi = (pn, moi, nk, chu) => { const cu = { nguoi: x.nguoi, han: x.han, mota: x.mota }, s = structuredClone(A.ST[x.khoa]); Object.assign(x, moi); A.ST[x.khoa].nk.unshift({ luc: NGAY, ng: toi, chu: nk }); ghi(x); const lui = () => { Object.assign(x, cu); A.ST[x.khoa] = s; ghi(x); if (pn.isConnected && pn._v === p) A.lai(pn); }; A.lui = lui; A.lai(pn); if (chu) bao(`✓ ${chu}`, lui); return lui; };
  const mt = p.suaMt ? `<div class="muc-pn"><h3 class="muc-h a-dau">Mô tả</h3><div class="a-o">${A.soan('mt', 'Mô tả', { goiY: 'Thêm mô tả…', html: x.mota || '' })}</div></div>` : `<div class="vb muc-pn"><div class="vb-dau"><h3 class="muc-h">Mô tả</h3></div><div class="vb-nd bam" role="button" tabindex="0" data-a="suaMt" aria-label="Sửa Mô tả">${x.mota || '<span class="text-faint">Thêm mô tả…</span>'}</div><div class="duoi-o" aria-live="polite">${p.luuMt && A.lui === p.luuMt ? '<span class="tt-luu da">✓ Đã lưu</span><button type="button" class="link-nho" data-a="hoanTac">Hoàn tác</button>' : ''}</div></div>`;
  return { theoC: x.theoC, ten: [x.viec, x.ten || x.lop].filter(Boolean).join(' · '), phu: [x.ten ? x.lop : '', x.dau], quay: !!p.chinh,
    than: `<div class="c-vg" role="status"><b>✓ ${nhieu ? `Đã giao ${ds.length} việc` : `Đã giao cho ${A.la(x.nguoi, toi).replace('Bạn', 'bạn')}`}</b>${p.them ? `<span>${p.them}</span>` : ''}${p.hoan ? '<button type="button" class="link-nho" data-a="huyGiao">Hoàn tác</button>' : ''}</div>${nhieu ? `<div class="c-vg-ds" role="tablist" aria-label="Việc vừa giao" data-n="${ds.length}">${ds.map((y, i) => `<button type="button" role="tab" data-a="chonVg:${i}" aria-selected="${i === p.i}"><b>${y.viec}${y.kn ? ` ${kn(...y.kn)}` : ''}</b><span>${A.la(y.nguoi, toi)}</span></button>`).join('')}</div>` : ''}${A.nguoiViec(p, x.nguoi, x.han || 'Chưa có hạn', { doiNg: 1, doiHan: 1, chinh: x.theoC })}${mt}${x.tuyen ? x.tuyen(x) : ''}${A.duoi(p)}`,
    chan: `<button type="button" class="btn" data-a="dong" data-dong>Đóng</button><span class="flex-1"></span>${p.tiep ? `<button type="button" class="btn btn-primary" data-a="tiepVg">${p.tiep[0]}</button>` : ''}`,
    roi: (pn, t) => { if (t.dataset?.soan !== 'mt') return; const m = t.textContent.trim() ? t.innerHTML : ''; p.suaMt = 0; A.sauBam(() => { if (!pn.isConnected || pn._v !== p) return; if (m === (x.mota || '')) return A.lai(pn); p.luuMt = doi(pn, { mota: m }, 'Sửa mô tả'); A.lai(pn); }); },
    lam: { chonVg: (pn, i) => { p.i = +i; p.ten = ds[p.i].khoa; p.suaMt = 0; A.lai(pn); }, suaMt: (pn) => { p.suaMt = 1; A.lai(pn); $('[data-soan=mt]', pn).focus(); },
      doiNg: (pn, _, b) => C.chon(b, 'Phụ trách', NG_LAM().map((n) => [n, n]), x.nguoi, (n) => n !== x.nguoi && doi(pn, { nguoi: n }, `Giao cho ${n}`, `Đã giao cho ${n}`)),
      doiHan: (pn, _, b) => hopChu(b, 'Hạn', oChu('Hạn', 'h', x.han, 'dd/mm/yy'), 'Lưu', (h) => { const d = C.docNgay(gtO(h, 'h')); if (!d) return 'Gõ ngày, ví dụ 18/09/26'; if (d !== x.han) doi(pn, { han: d }, `Đổi hạn ${d}`, `Đã đổi hạn ${d}`); }),
      huyGiao: (pn) => { const k = pn.closest('.k-pn'), h = p.hoan; if (h(pn) !== 1) k?.dong(); }, tiepVg: (pn) => p.tiep[1](pn), chinh: (pn) => p.chinh(pn),
      di: (pn, a) => { const [loai, k] = a.split(':'); A.sang(pn, { loai, kn: k, ten: x.ten }); } } };
};
const KQ_MAU = { 'Kết quả PA': 'Tiến bộ: làm kịp giờ hơn. Giữ nguyên phương án.', 'Mô tả Case': 'Phần cần cải thiện: Section 3, điền bảng.', 'Trao đổi với PH · Vi phạm': 'Mẹ đã nắm, nhắc HV nộp bài đúng hạn.', 'Trao đổi với PH · SOS': 'PH đồng ý học kèm thêm 1 buổi một tuần.' };
C.khungViec = (v, nguoi = '', ve) => {
  const toi = C.toi(), ai = v.b?.ai || ngLam(v) || v.ai || toi, khoa = ((v.khoa ??= {})[nguoi || '-'] ??= ['viec', v.viec, v.luot, v.lops[0], nguoi || v.ten].filter(Boolean).join(' · ')), vl = () => { soDau(); ve ? ve() : B?.veLai(); }; const b = v.b;
  /* việc cũ của lớp: chữ kết quả đã ghi ; mở lại thì về danh sách của lớp */
  if (b?.xong) { const cu = b.kq || (b.nhap ? '' : KQ_MAU[b.viec]) || ''; b.nhap ||= {}; b.nhap[nguoi] ||= cu; }
  const traB = () => { B.daXong.splice(B.daXong.indexOf(b), 1); Object.assign(b, { xong: 0, mo: { 'Kết quả PA': 'case', 'Mô tả Case': 'case', 'Xác nhận PA': 'case', 'Trao đổi với PH · SOS': 'ph', 'Trao đổi với PH · Vi phạm': 'xl' }[b.viec] || 'bu' }); v.xong = false; B.setViec((ds) => [...ds, b]); };
  let hoan = v.xong ? (b ? traB : () => { v.xong = false; }) : null;
  A.stViec(khoa, v.lops[0], [C.lop(v.lops[0])?.gvcn, v.giao, VY].filter((n) => n !== ai), b?.xong ? [{ luc: b.han, ng: ai, chu: 'Hoàn thành' }] : v.giao ? [{ luc: '07/09/26', ng: v.giao, chu: 'Giao việc' }] : []);
  /* dòng "n HV": xong ai thì rút tên người đó */
  const xong = () => { if (v.b) return B.xongViec(v.b, nguoi); if (v.ds.length > 1) { const cu = v.ds; v.ds = cu.filter((t) => t !== nguoi); return () => { v.ds = cu; }; } v.xong = true; return () => { v.xong = false; }; };
  const k = { ve: vl, da: () => !!hoan, doi: (pn, p, ten, f, sau) => { const cu = structuredClone(A.ST[khoa]), cuR = structuredClone(v.r), mo = !!hoan, ve1 = () => { vl(); if (pn.isConnected && pn._v === p) A.lai(pn); }, dong = () => { hoan(); hoan = null; v.dong = 0; }; f?.(); mo ? dong() : (hoan = xong()); A.ST[khoa].nk.unshift({ luc: NGAY, ng: toi, chu: mo ? 'Mở lại việc' : v.dong ? 'Đóng việc' : 'Hoàn thành' }); sau?.(); p.luuO = null; ve1(); if (!mo) bao(`✓ ${v.dong ? 'Đã đóng việc' : 'Đã xong'} · ${ten}`, () => { if (!hoan) return; dong(); A.ST[khoa] = cu; if (f) v.r = cuR; sau?.(); ve1(); }); } };
  return A.moKhung({ loai: 'viec', ten: khoa, hv: nguoi, v, ai, k, toi, vai: manNay().vai });
};
/* nút thu cột hạng mục về biểu tượng */
C.thuCot = (b) => { const t = b.closest('.cv-trang'), thu = t.toggleAttribute('data-thu'); b.setAttribute('aria-expanded', !thu); };
const sangMan = (trang, bu) => { const o = manNay(), ai = C.toi(), tatCa = Y.flatMap((y) => y.man.map((m, i) => ({ y, i, m }))).filter((x) => x.m.trang === trang), hop = (x) => (x.m.toi || TOI[x.m.vai]) === ai; const d = tatCa.find((x) => x.m.vai === o.vai && hop(x)) || tatCa.find(hop) || tatCa.find((x) => x.m.vai === o.vai); if (d) mo(d.y.so, d.i, bu); else bao('Vai này không có trang đó'); };
CHUNG.moTest = C.moTest = (bu = {}) => sangMan('test', bu);
CHUNG.moDanhSach = C.moDanhSach = (bu = {}) => sangMan('ds', bu);
CHUNG.moCongViec = (bu = {}) => sangMan('cv', bu);
/* Chờ duyệt: Head, GĐCN duyệt được (N75, quyền duyệt yêu cầu) ; vai khác không có. Màn Duyệt của mục 5 dùng chung cho hai vai */
C.duocDuyet = (vai) => /^(Head|GĐCN)/.test(vai);
C.moDuyet = (ma) => {
  const vai = manNay().vai, toi = C.toi(), A = CHUNG.A, m = Y.find((y) => y.so === '5')?.man.find((x) => x.id === 'duyet1'); if (!m) return bao('Chỗ này mở ở màn khác');
  const goc1 = m.vai, khac = vai !== goc1; if (khac) Object.assign(m, { vai, toi }); mo('5', m.id); if (khac) { khiRoi(() => { m.vai = goc1; delete m.toi; }); A.cotMuc(goc, toi, vai, 'duyet'); }
  const b = ma && $(`[data-d="${ma}"]`, goc); if (b) { b.focus(); if (b.getAttribute('aria-expanded') !== 'true') b.click(); }
};

/* ---- Mảnh dùng lại ---- */
C.muiTen = (mo) => `<svg class="c-mui" width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><path d="${mo ? 'M1 7l4-4 4 4' : 'M3 1l4 4-4 4'}" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>`;
C.mui = '<svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><path d="M1 3l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';
C.sos = (n, k) => `<span class="c-sos ${S_LOP[n]}">SOS ${n}${k ? ` · ${k.join(', ')}` : ''}</span>`;
/* danh sách chọn một, mở ngay dưới nút */
C.chon = (neo, nhan, ds, nay, f) => { const h = hopNho(neo, { nhan, rong: 240, than: `<div class="c-menu" role="menu">${ds.map(([v, t], i) => `<button type="button" role="menuitemradio" aria-checked="${v === nay}" data-i="${i}">${t}</button>`).join('')}</div>` }); $$('[data-i]', h).forEach((b) => b.addEventListener('click', () => { h.dong(); f(ds[b.dataset.i][0]); })); };
C.menu = (neo, nhan, ds) => { const h = hopNho(neo, { nhan, rong: 200, than: `<div class="c-menu" role="menu">${ds.map(([t], i) => `<button type="button" role="menuitem" data-i="${i}">${t}</button>`).join('')}</div>` }); $$('[data-i]', h).forEach((b) => b.addEventListener('click', () => { h.dong(); ds[b.dataset.i][1](); })); };
/* nút sẵn có của web mà lần này không đổi */
C.nhuCu = (g, sel) => $$(sel, g).forEach((b) => b.addEventListener('click', () => bao('Mở như web đang dùng')));
C.moHv = (ten) => goi('moHoSo', { ten, vai: manNay().vai, toi: C.toi() });
C.moLop = (lop) => goi('moLop', { lop, vai: manNay().vai, toi: C.toi() });
/* sang hồ sơ mà đang là người khác mặc định (GV Speaking): giữ đúng người đó ở đầu trang */
let maToi = 0; const datToi = (toi) => Y.filter((y) => /^[68]$/.test(y.so)).forEach((y) => y.man.forEach((m) => { delete m.toi; if (toi && toi !== TOI[m.vai]) m.toi = toi; }));
if (B) ['moHoSo', 'moLop'].forEach((ten) => { const f = CHUNG[ten]; CHUNG[ten] = (o = {}) => { const ma = ++maToi, cu = manNay(); datToi(o.toi); f(o); if (manNay() === cu && !/^[68]$/.test(Y[yDang].so)) return datToi(); khiRoi(() => { if (ma === maToi) datToi(); }); }; });

/* ghi thẳng vào điểm của B: Hồ sơ HV, Hồ sơ Lớp thấy ngay */
const ghiB = (l, k, d) => { Object.assign(l.kn[k], { diem: d && !d.tt ? (+d.v).toFixed(1) : '', cau: d?.cau ?? '', tt: d?.tt || '' }); const v = [l.kn.L.diem, l.kn.R.diem, B.W(l), l.kn.S.diem]; l.ov = v.every(Boolean) ? (Math.round((v.reduce((a, x) => a + +x, 0) / 4) * 2) / 2).toFixed(1) : ''; };
/* mở hộp chấm của nhóm A ; xong(điểm) thì ô đầy lên, mọi số đếm bớt đi */
C.cham = (neo, t, i, k, ve) => goi('hopCham', neo, { ten: t.hv[i], kn: k, mt: C.dotHv(t, i), lop: t.lop, tuan: t.tuan, vai: manNay().vai, kv: C.lop(t.lop).loai === 'ft' ? C.kyVong(t, i) : undefined, dat: (d) => { const l = oB(t, i); l ? ghiB(l, k, d) : ((t.ghi ??= {})[k + t.hv[i]] = !d ? '' : d.tt ? CHU_TT[d.tt] : d.v); soDau(); ve?.(); } });

C.moCu = (ds, ve) => {
  const toi = C.toi(), duoc = (x) => /Head|Admin/.test(manNay().vai) || C.lop(x[1]).day[x[4]] === toi;
  const p = moPanel({ ten: 'Bài quá 30 ngày', phu: `Lưu trữ · ${ds.length} bài`, than: `<table class="c-bang c-luu"><colgroup><col style="width:20%"><col style="width:14%"><col style="width:19%"><col><col style="width:22%"></colgroup><thead><tr><th>Học viên</th><th>Lớp</th><th>Đợt</th><th>Thiếu</th><th class="phai">Điểm</th></tr></thead><tbody>${ds.map((x, i) => { const lap = i && ds[i - 1][0] + ds[i - 1][2] === x[0] + x[2]; return `<tr class="${lap ? 'c-lap' : ''}">${lap ? '<td></td><td></td><td></td>' : `<td><button type="button" class="c-ten" data-hv="${x[0]}">${x[0]}</button></td><td>${x[1]}</td><td>${x[2]} · ${x[3]}</td>`}<td><span class="c-thieu"><span>${kn(x[4])}${C.lop(x[1]).day[x[4]]}</span></span></td><td class="phai">${duoc(x) ? `<button type="button" class="c-o c-cu" data-cham="${i}">GV chưa chấm</button>` : '<span class="c-mo-nhat">GV chưa chấm</span>'}</td></tr>`; }).join('')}</tbody></table>` });
  $$('[data-hv]', p).forEach((b) => b.addEventListener('click', () => C.moHv(b.dataset.hv)));
  $$('[data-cham]', p).forEach((b) => b.addEventListener('click', () => { const [ten, lop, dot, tuan, k] = ds[b.dataset.cham]; goi('hopCham', b, { ten, kn: k, mt: dot, lop, tuan, vai: manNay().vai, dat: (d) => { const l = B?.HV[ten]?.luot.find((x) => x.mt === dot); if (l) ghiB(l, k, d); else { const n = CU.indexOf(ds[b.dataset.cham]); d ? n >= 0 && CU.splice(n, 1) : n < 0 && CU.push(ds[b.dataset.cham]); } b.innerHTML = d ? `<b>${d.tt ? CHU_TT[d.tt] : (+d.v).toFixed(C.lop(lop).loai === 'ft' ? 1 : 0)}</b>` : 'GV chưa chấm'; ve?.(); } }); }));
};
/* Hồ sơ HV, Hồ sơ Lớp: dòng việc ra cùng tên với Công việc */
const doiTen = (s) => { if (s.dataset.ten || !s.firstChild) return; s.dataset.ten = 1; const hv = s.closest('[data-ten]:not(.b-viec)')?.dataset.ten || '', [viec, chinh, nhat] = C.tenViec({ viec: s.firstChild.textContent.trim(), luot: $('b', s)?.textContent || '', ds: hv ? [hv] : ['', ''] }), k = $('.cv-kn-nhom', s); s.innerHTML = [viec, chinh && `<b>${chinh}</b>`, nhat && `<span class="c-nhat">${nhat}</span>`].filter(Boolean).join(' '); if (k) s.append(' ', k); };
/* khung của nhóm B: cùng khối đầu với mọi khung việc ; việc của TVV mang đúng tên việc ; khung duyệt: Duyệt, Từ chối ở ô trái như màn Duyệt */
const doiDau = (dl) => {
  const [tt, ai, han] = $$('dd', dl), nhan = $$('dt', dl).map((x) => x.textContent), pn = dl.closest('[data-pn]'), viec = nhan[1] === 'Người làm'; dl.dataset.xong = 1; if (!han || !(viec || nhan[1] === 'Người gửi')) return;
  const chu = tt.textContent.trim(), nut = viec ? [] : $$(':scope > :last-child .btn', pn).filter((b) => /^(Duyệt|Từ chối)$/.test(b.textContent.trim())).reverse(), thua = nut.length || /^(Việc của bạn|Đang làm)$/.test(chu), lam = $('.nguoi-anh b', ai)?.textContent || '', luuHt = viec && $('footer [data-xong]', pn), toi = C.toi(), manh = { loai: 'manh', toi, vai: manNay().vai };
  const k = html(khoiDau(nut.length ? ' ' : luuHt ? '<button type="button" class="nut-ht" data-ht aria-pressed="false"><i aria-hidden="true" class="vong"></i>Chưa hoàn thành</button>' : thua ? '' : `<span class="nut-ht tinh">${tt.innerHTML}</span>`, [[viec ? 'Phụ trách' : nhan[1], ''], ...(viec ? [['Theo dõi', '', 'theo']] : []), [nhan[2].replace('Xong ngày', 'Xong'), '', 'han']])); if (nut.length) $('.kgv-ht', k).append(...nut);
  const o = $('.kgv-pt .kgv-gt', k); o.append(...ai.childNodes); $('.kgv-han .kgv-gt', k).append(...han.childNodes); if (viec && lam === toi) o.insertAdjacentHTML('beforeend', '<span class="ban"> (bạn)</span>');
  dl.replaceWith(k); const tu = $('[data-tu]', pn); if (tu) k.after(tu); if (chu === 'Việc của bạn') $('h2', pn).prepend('Trao đổi với PH · ');
  if (!viec) return;
  /* đủ khối như khung việc chung: Theo dõi, chữ mờ ở Kết quả, Bình luận, Nhật ký */
  const ten = $('h2', pn).textContent.trim(), khoa = 'b · ' + ten; A.stViec(khoa, F1, [C.lop(F1).gvcn, VY].filter((n) => n !== lam));
  if (KO_THEO.test(ten)) $('.kgv-theo', k).remove(); else A.hien($('.kgv-theo', k), { ...manh, ten: khoa, ve: () => A.oTheo(A.ST[khoa].theo, lam) }, true); const d = html('<div class="c-manh"></div>'); $('.b-khung', pn).append(d); A.hien(d, { ...manh, ten: khoa, ve: A.duoi }, true);
  $$('.b-khung > .block > span:first-child, .b-khung > section > .b-h', pn).forEach((x) => { x.className = 'muc-h c-muc-b'; const t = { 'Kết quả': 'Kết quả / ghi chú', 'Việc cần làm': 'Mô tả' }[x.firstChild.textContent.trim()]; if (t) x.firstChild.textContent = t; }); const go = $('.b-go', pn); if (go) go.placeholder = C.goiY(ten);
  /* nút ở khối đầu và nút dưới chân là một ; thiếu kết quả thì chỉ ngay vào ô */
  $('[data-ht]', k)?.addEventListener('click', () => { if (!luuHt.disabled) return luuHt.click(); if (!$('.c-can', pn)) go.insertAdjacentHTML('afterend', '<p class="c-can text-bad" role="alert">Ghi kết quả trước</p>'); go.focus(); }); go?.addEventListener('input', () => $('.c-can', pn)?.remove());
};
new MutationObserver(() => { $$('.b-viec:not([data-ten])', goc).forEach(doiTen); $$('.k-pn .b-tt:not([data-xong])', goc).forEach(doiDau); }).observe(goc, { childList: true, subtree: true });
/* ---- Thông báo, mọi vai (N496 ⑮): khung, tab, nút của HopChuong.tsx, cỡ chữ nhỏ lại, mỗi tin hai dòng (việc · HV | ai gửi · lớp), giờ ở bên phải.
   Tin = việc mới giao cho mình (C.viec) + tin của nhóm khác (B.tinChuong) + việc mình theo dõi vừa xong. Kiểu .tb-hop ở c-0-chung.css ---- */
{ const doc = new Set(), dau = new Set(), GIO = ['09:20', '08:05', '16:40', '10:15', '08:50', 'Thứ Bảy 15:30', 'Thứ Bảy 09:10', 'Thứ Sáu 17:25', 'Thứ Sáu 14:00'], NHOM = (i) => (i < 2 ? 'Hôm nay' : i < 5 ? 'Hôm qua' : 'Tuần này');
  const IC = (d) => `<svg aria-hidden="true" class="ic" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`, I_X = IC('M4 4l8 8M12 4l-8 8'), I_V = IC('M3.5 8.5 6.5 11.5 12.5 4.5'), I_D = IC('M4.5 2.5h7v11L8 10.9l-3.5 2.6z'), I_L = IC('M9.5 3.5 5 8l4.5 4.5'), I_P = IC('m6 3.5 4.5 4.5L6 12.5');
  const ai = (v) => (v.ds.length > 1 ? `${v.ds.length} HV` : v.ds[0] || v.lops[0]), ten = (v) => C.tenViec(v).slice(0, 2).filter(Boolean).join(' · ');
  C.tin = (vai, toi) => { const gui = (v) => [C.lop(v.lops[0])?.gvcn, VY, HA].find((n) => n && n !== toi), n = SO_TIN[toi] || 0, them = B?.tinChuong?.(vai, toi) || [];
    const viec = C.viec(toi).filter((v) => vai !== 'BPXL' || /^Nhận thông tin/.test(v.viec)).map((v) => ({ k: [v.viec, v.luot, v.lops[0], v.ds[0]].join(), viec: ten(v), hv: ai(v), ng: gui(v), phu: v.ds.length ? v.lops[0] : '', mo: () => C.mo(v) }));
    const moi = [...them, ...viec].slice(0, n), xong = vai === 'BPXL' || !n ? [] : [HA, MAI, 'Lê Thu'].filter((x) => x !== toi).flatMap((x) => C.viec(x, true).map((v) => ({ k: ['xong', v.viec, v.ds[0]].join(), viec: `Xong ${ten(v)}`, hv: ai(v), ng: x, phu: v.lops[0], theo: 1, cu: 1, mo: () => C.mo(v) }))).slice(0, 3);
    return [...moi, ...xong].map((x, i) => ({ ...x, k: toi + x.k, gio: GIO[i] || 'Thứ Sáu 10:40', nhom: NHOM(i) })); };
  const chua = (x) => !x.cu && !doc.has(x.k);
  C.dongTin = (x) => `<button type="button" class="tbc-mo" data-tin="${x.k}"><span class="anh-nguoi" aria-hidden="true">${x.ng.split(' ').slice(-2).map((w) => w[0]).join('')}</span><span class="tbc-than"><span class="tbc-viec"><span>${x.viec}</span><span> · ${x.hv}</span></span><span class="tbc-cau">${[x.ng, x.phu].filter(Boolean).join(' · ')}</span></span></button>`;
  if (B) B.chuong = (nut, vai, toi) => {
    const dem = () => { const n = C.tin(vai, toi).filter(chua).length; $('.cham-chuong', nut)?.remove(); if (n) nut.insertAdjacentHTML('beforeend', `<span aria-hidden="true" class="cham-chuong">${n}</span>`); nut.setAttribute('aria-label', n ? `Thông báo, ${n} tin mới` : 'Thông báo'); };
    dem(); nut.addEventListener('click', () => { if ($('.tb-hop', goc)) return $('.k-hop', goc).dong(); let tab = 'tat', het = 0; const q = hopNho(nut, { nhan: 'Thông báo', rong: 400, than: '<div class="tb-hop"></div>' }), o = $('.tb-hop', q);
      const ve = () => { const all = C.tin(vai, toi), ds = all.filter((x) => (tab === 'theo' ? x.theo : tab === 'dau' ? dau.has(x.k) : 1)), hien = het || tab !== 'tat' ? ds : ds.slice(0, 6), con = ds.length - hien.length, moi = ds.some(chua);
        o.innerHTML = `<div class="tbc-dau">${het ? `<button type="button" class="tbc-vuong" data-t="gon" aria-label="Về thông báo mới">${I_L}</button>` : ''}<h2>Thông báo</h2>${moi ? '<button type="button" class="tbc-nut-chu" data-t="het">Đã xem hết</button>' : ''}<button type="button" class="tbc-vuong" data-t="dong" aria-label="Đóng">${I_X}</button></div>
          <div class="tb-tab" role="tablist" aria-label="Loại thông báo">${[['tat', 'Tất cả'], ['theo', 'Đang theo dõi'], ['dau', 'Đã đánh dấu']].map(([k, t]) => `<button type="button" role="tab" data-t="tab:${k}" aria-selected="${k === tab}">${t}</button>`).join('')}</div>
          ${hien.length ? `<div class="tbc-ds">${[...new Set(hien.map((x) => x.nhom))].map((nh) => `<section aria-label="${nh}"><h3 class="tbc-nhom">${nh}</h3><ul>${hien.filter((x) => x.nhom === nh).map((x) => `<li class="tbc-dong ${chua(x) ? '' : 'doc'}">${C.dongTin(x)}<span class="tbc-p" aria-hidden="true"><time>${x.gio}</time>${dau.has(x.k) ? I_D.replace('"ic"', '"ic tbc-co"') : chua(x) ? '<i class="cham"></i>' : ''}</span><span class="tbc-nut">${chua(x) ? `<button type="button" class="tbc-vuong" data-xem="${x.k}" aria-label="Đã xem: ${x.viec} · ${x.hv}">${I_V}</button>` : ''}<button type="button" class="tbc-vuong tbc-dd" data-dau="${x.k}" aria-pressed="${dau.has(x.k)}" aria-label="Đánh dấu: ${x.viec} · ${x.hv}">${I_D}</button></span></li>`).join('')}</ul></section>`).join('')}</div>` : `<div class="tbc-rong"><b>${tab === 'dau' ? 'Chưa đánh dấu tin nào' : 'Chưa có thông báo'}</b></div>`}
          ${!het && tab === 'tat' && ds.length ? `<div class="tbc-chan"><span>${con > 0 ? `+${con} tin cũ` : ''}</span><button type="button" class="tbc-nut-chu" data-t="tatca">Xem tất cả ${I_P}</button></div>` : ''}`; dem(); };
      o.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const { t, tin, xem, dau: d } = b.dataset;
        if (tin) { const x = C.tin(vai, toi).find((y) => y.k === tin); doc.add(tin); dem(); q.dong(); return x.mo(); }
        if (t === 'dong') return q.dong();
        if (xem) doc.add(xem); else if (d) dau.has(d) ? dau.delete(d) : dau.add(d); else if (t === 'gon') het = 0; else if (t === 'tatca') het = 1; else if (t?.startsWith('tab:')) tab = t.slice(4);
        else if (t === 'het') { const l = C.tin(vai, toi).filter(chua).map((x) => x.k); l.forEach((k) => doc.add(k)); bao(`Đã xem hết ${l.length} tin`, () => { l.forEach((k) => doc.delete(k)); dem(); if (o.isConnected) ve(); }); }
        ve(); $(xem || d ? `[data-tin="${xem || d}"]` : '[aria-selected=true]', o)?.focus(); });
      ve(); }); };
  /* tin nổi góc màn: cùng dáng một dòng của hộp */
  C.tinNoi = (x) => { const h = html(`<div class="tb-noi" role="status">${C.dongTin(x)}<button type="button" class="tbc-vuong" aria-label="Đóng">${I_X}</button></div>`); goc.append(h); $('.tbc-vuong', h).addEventListener('click', () => h.remove()); $('.tbc-mo', h).addEventListener('click', () => { h.remove(); x.mo(); }); return h; }; }
/* việc Gán TVV, bàn giao, họp của nhóm A vào danh sách trước khi vẽ màn đầu tiên */
CHUNG.A?.napTvv?.();
