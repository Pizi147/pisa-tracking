/* Nhóm C: dữ liệu lớp, HV, bài test, việc của từng người. Mọi màn 1, 2, 3, 9, 10 đọc từ đây nên số luôn khớp nhau. */
const C = (CHUNG.c = {});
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
  ['cham-diem', 'Chấm bài', ['Chấm Test', 'MT cũ', 'Khác']],
  ['case-hoc-thuat', 'Học thuật', ['Nhận Case', 'Mô tả Case', 'Phương án', 'Kết quả PA', 'Phối hợp SOS', 'Tình hình học tập', 'Xét kỳ vọng sau lên FT', 'Khác']],
  ['y-thuc', 'Ý thức & PH', ['Vi phạm', 'Trao đổi với PH', 'Khác']],
  ['ho-so', 'Hồ sơ & lộ trình', ['Lộ trình', 'Chuyển lớp', 'Lịch MT', 'Bổ sung hồ sơ', 'Khác']],
  ['van-hanh', 'Vận hành', ['Báo cáo PH', 'Phân công GV', 'Khác']],
];
const W = (muc, nhom, lop, ds, viec, han, o = {}) => ({ muc, nhom, lops: lop ? [lop] : [], ds: typeof ds === 'string' ? [ds] : ds, viec, han, ...o });
const ht = 'case-hoc-thuat', yt = 'y-thuc', hs = 'ho-so', vh = 'van-hanh', NHI = 'Kiều Thảo Nhi';
const CASE = (nhom, lop, ds, viec, k, han, o) => W(ht, nhom, lop, ds, viec, han, { kn: k, goi: 'moCase', ...o });
C.VIEC = {
  [HA]: [
    W(yt, 'Vi phạm', F1, 'Vũ Hải Đăng', 'Xử lý vi phạm', '08/09/26', { them: '1 vi phạm', goi: 'moVp' }), W(yt, 'Vi phạm', F1, 'Kiều Minh Đức', 'Xử lý vi phạm', '16/09/26', { them: '2 vi phạm', goi: 'moVp' }), W(yt, 'Vi phạm', F1, 'Lê Quang Huy', 'Xử lý vi phạm', '17/09/26', { them: '3 vi phạm', goi: 'moVp' }),
    W(ht, 'Phối hợp SOS', F1, 'Trịnh Bảo Ngọc', 'Chọn bước SOS', '15/09/26', { kn: ['R', 'W'], goi: 'moTuyen' }),
    CASE('Mô tả Case', F1, NHI, 'Mô tả Case', ['L', 'R'], '20/09/26', { luot: 'MT2' }), CASE('Mô tả Case', 'MB FT RF 12', 'Đặng Quốc Bảo', 'Mô tả Case', ['L'], '20/09/26', { luot: 'MT1' }), CASE('Kết quả PA', 'MB FOU 11', 'Trương Khánh An', 'Kết quả PA', ['L'], '17/09/26', { luot: 'Final' }),
    CASE('Phương án', F1, 'Vũ Ngọc Lan', 'Xác nhận PA', ['L'], '20/09/26', { luot: 'MT1' }), CASE('Kết quả PA', F1, 'Lý Minh Châu', 'Kết quả PA', ['R'], '17/09/26', { luot: 'MT2' }),
    W(ht, 'Tình hình học tập', F1, 'Trần Thu Hà', 'Tình hình học tập', '20/09/26', { them: 'Lê Thu hỏi' }),
    W(hs, 'Lộ trình', 'MB FOU 12', [], 'Chốt cuối khoá', '19/09/26', { ten: 'Cả lớp' }), W(vh, 'Báo cáo PH', 'MB FOU 15', [], 'Báo cáo PH', '15/09/26', { ten: 'Cả lớp' }),
  ],
  [LINH]: [
    CASE('Mô tả Case', F1, NHI, 'Mô tả Case', ['W2'], '20/09/26', { luot: 'MT2' }), CASE('Phương án', F1, 'Lý Thanh Tâm', 'Xác nhận PA', ['W2'], '20/09/26', { luot: 'MT2' }), CASE('Kết quả PA', F1, 'Phạm Khánh Linh', 'Kết quả PA', ['W2'], '17/09/26', { luot: 'MT2' }),
    W(yt, 'Vi phạm', 'MB FT 102', 'Quan Hải Đăng', 'Xử lý vi phạm', '17/09/26', { them: '1 vi phạm', goi: 'moVp' }), W(hs, 'Lịch MT', 'MB FT 102', 'Mai Hải Long', 'Xếp lịch MT', '18/09/26', { them: 'MT3' }), W(vh, 'Báo cáo PH', 'MB FT 102', [], 'Báo cáo PH', '19/09/26', { ten: 'Cả lớp' }),
  ],
  [KHOA]: [CASE('Mô tả Case', 'MB FT RF 12', 'Đặng Quốc Bảo', 'Mô tả Case', ['R'], '20/09/26', { luot: 'MT1' }), CASE('Nhận Case', 'MB FT RF 12', 'Đinh Gia Huy', 'Nhận Case', ['R'], '27/09/26', { goi: 'moBanGiao' }), CASE('Mô tả Case', F1, NHI, 'Mô tả Case', ['W1'], '20/09/26', { luot: 'MT2' }), W(ht, 'Phối hợp SOS', 'MB FT RF 12', 'Đặng Quốc Bảo', 'GVCN gặp HV', '20/09/26', { goi: 'moTuyen' })],
  [THUTRANG]: [CASE('Phương án', F1, 'Lê Quang Huy', 'Thêm PA', ['S'], '09/09/26', { luot: 'MT3' })],
  [MAI]: [
    W(yt, 'Trao đổi với PH', F1, 'Lương Gia Bảo', 'Trao đổi với PH', '11/09/26', { them: 'vi phạm' }), W(yt, 'Trao đổi với PH', F1, 'Mạc Tuấn Kiệt', 'Trao đổi với PH', '16/09/26', { them: 'vi phạm' }), W(yt, 'Trao đổi với PH', F1, 'Vũ Ngọc Lan', 'Trao đổi với PH', '17/09/26', { them: 'SOS', goi: 'moTuyen' }), W(yt, 'Trao đổi với PH', F1, NHI, 'Trao đổi với PH', '20/09/26', { them: 'SOS', goi: 'moTuyen' }),
    W(yt, 'Trao đổi với PH', 'MB FT 105', 'Kiều Thu Trang', 'Trao đổi với PH', '20/09/26', { them: 'SOS', goi: 'moTuyen' }),
    W(hs, 'Bổ sung hồ sơ', F1, 'Trần Hữu Phúc', 'Bổ sung hồ sơ', '18/09/26', { them: 'ngày thi' }), W(hs, 'Lịch MT', F1, 'Chu Nhật Minh', 'Xếp lịch MT', '18/09/26', { them: 'MT3' }), W(hs, 'Chuyển lớp', 'MB FT RF 12', 'Đinh Gia Huy', 'Báo PH chuyển lớp', '20/09/26', { goi: 'moBanGiao' }),
    W(hs, 'Bổ sung hồ sơ', 'MB FT 103', 'Hồ Thảo Nhi', 'Bổ sung hồ sơ', '18/09/26', { them: 'ngày thi' }), W(hs, 'Lịch MT', 'MB FT 102', 'Quan Hải Đăng', 'Xếp lịch MT', '18/09/26', { them: 'MT3' }),
  ],
  [VY]: [
    W(ht, 'Xét kỳ vọng sau lên FT', 'MB FT 102', 'Vương Đức Anh', 'Xét kỳ vọng', '18/09/26', { them: 'MT1' }), W(hs, 'Lộ trình', 'MB FOU 14', [], 'Lộ trình', '10/09/26', { ten: 'Cả lớp' }), W(hs, 'Lộ trình', 'MB FOU 12', [], 'Lộ trình', '18/09/26', { ten: 'Cả lớp' }),
    W(vh, 'Phân công GV', 'MB FT 103', [], 'Phân công GV', '16/09/26', { ten: 'Cả lớp', kn: ['R', 'S'] }), W(vh, 'Khác', '', [], 'Họp tổ Writing', '18/09/26', { ten: 'Cả tổ' }),
  ],
  [BINH]: [W(ht, 'Phối hợp SOS', 'MB FT 105', 'Kiều Thu Trang', 'Kết quả họp', '27/09/26', { goi: 'moTuyen' }), W(ht, 'Phối hợp SOS', F1, ['Ngô Bảo Châu', 'Phạm Khánh Linh', 'Lý Thanh Tâm', NHI], 'Kết quả họp', '27/09/26', { goi: 'moTuyen' }), W(vh, 'Khác', 'CP FT 05', [], 'Xếp phòng thi', '18/09/26', { ten: 'Cả lớp' })],
  [XEPLICH]: [W(ht, 'Phối hợp SOS', 'MB FT 105', 'Kiều Thu Trang', 'Xếp lịch họp', '20/09/26', { goi: 'moTuyen' }), W(ht, 'Phối hợp SOS', F1, NHI, 'Xếp lịch họp', '20/09/26', { goi: 'moTuyen' }), W(hs, 'Lịch MT', F1, 'Lê Quang Huy', 'Xếp lịch MT', '25/09/26', { them: 'MT4' }), W(hs, 'Lịch MT', 'MB FT 103', ['La Khánh Chi', 'Hồ Thảo Nhi', 'Vũ Đức Anh'], 'Xếp lịch MT', '18/09/26', { them: 'MT2' })],
  'Đặng Thanh Tùng': [W(hs, 'Bổ sung hồ sơ', 'MB FT 102', ['Quan Hải Đăng', 'Ngô Gia Hân'], 'Bổ sung hồ sơ', '18/09/26', { them: 'ngày thi' }), W(hs, 'Bổ sung hồ sơ', F1, ['Lê Minh Đức', 'Hồ Gia Hân'], 'Bổ sung hồ sơ', '18/09/26', { them: 'Target' }), W(vh, 'Khác', 'MB FOU 12', [], 'In đề Final', '18/09/26', { ten: 'Cả lớp' })],
  [DUYEN]: [CASE('Kết quả PA', 'MB FT 105', 'Kiều Thu Trang', 'Kết quả PA', ['W2'], '17/09/26', { luot: 'MT2' })],
  [VINH]: [W(ht, 'Phối hợp SOS', 'MB FT 105', 'Hồ Minh Quân', 'Chọn bước SOS', '15/09/26', { kn: ['L', 'S'], goi: 'moTuyen' }), W(ht, 'Phối hợp SOS', 'MB FT 105', 'Kiều Thu Trang', 'GVCN gặp HV', '20/09/26', { goi: 'moTuyen' })],
  'Lê Thu': [W(yt, 'Trao đổi với PH', 'MB FT RF 12', 'Đặng Quốc Bảo', 'Trao đổi với PH', '20/09/26', { them: 'SOS', goi: 'moTuyen' })],
  [MOI]: [], 'Chưa có TVV': [],
};
/* có B: việc của MB FT 101 lấy từ danh sách việc của lớp (mục 8), mỗi dòng bên đó là một dòng ở đây ; hai bước họp chỉ có ở đây */
if (B) Object.keys(C.VIEC).forEach((ai) => { C.VIEC[ai] = C.VIEC[ai].filter((v) => v.lops[0] !== F1 || (v.goi === 'moTuyen' && /họp$/.test(v.viec))); });
const CAY_B = { ht, yt, hs, vh }, NHOM_B = [[/^Mô tả Case/, 'Mô tả Case'], [/PA$/, 'Phương án'], [/bước SOS|gặp HV/, 'Phối hợp SOS'], [/^Tình hình/, 'Tình hình học tập'], [/^Xử lý vi phạm/, 'Vi phạm'], [/^Trao đổi/, 'Trao đổi với PH'], [/^Bàn giao/, 'Chuyển lớp']], nhoB = new WeakMap();
const vB = (v) => { if (!nhoB.has(v)) nhoB.set(v, { b: v, muc: CAY_B[v.cay], nhom: v.viec === 'Kết quả PA' ? v.viec : NHOM_B.find(([r]) => r.test(v.viec))?.[1] || 'Khác', lops: [F1], viec: v.viec, luot: v.luot, kn: v.kn.length ? v.kn : undefined, han: v.han, xong: !!v.xong, get ds() { return v.hv.map(([t]) => t); }, get them() { const n = v.hv.length === 1 && v.viec === 'Xử lý vi phạm' ? B.vpCua(v.hv[0][0])?.vp.length : 0; return n ? `${n} vi phạm` : ''; } }); return nhoB.get(v); };
const viecB = (ai) => (B ? [...B.viec, ...B.daXong].filter((v) => v.ai === ai && !v.cho).map(vB) : []);
const chamViec = (ai) => {
  const nho = {}; C.conCham(ai).forEach((x) => (nho[x.tuan] ??= []).push(x));
  const ds = C.ds.filter((t) => nho[t]).map((tuan) => { const x = nho[tuan], n = x.reduce((s, y) => s + y.n, 0); return { muc: 'cham-diem', nhom: 'Chấm Test', lops: x.map((y) => y.lop), theo: Object.fromEntries(x.map((y) => [y.lop, y.n])), ds: [], ten: `${n} bài`, viec: 'Chấm Test', tuan, han: x[0].han, moi: true, bam: () => C.moTest({ lop: x[0].lop, tuan }) }; });
  if ((ai === THUTRANG || ai === MOI) && C.chung().length) ds.push({ muc: 'cham-diem', nhom: 'Chấm Test', ds: [], ten: `${C.chung().length} bài`, lops: [...new Set(C.chung().map((x) => x.lop))], viec: 'Speaking chung', tuan: 'W2 SEP', han: '16/09/26', moi: true, bam: () => C.moTest({ chung: true }) });
  return ds;
};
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
const soDau = C.soDau = () => { const a = $('[data-hd=nav-cong-viec]', goc), so = SO_VIEC[C.toi()], s = a && $('span', a); if (!s || !so) return; const [n, q] = so; s.textContent = n; s.title = `${n} việc cần làm ngay, ${q} quá hạn`; s.classList.toggle('hidden', !n); ['border-late-line', 'bg-late-bg', 'text-late'].forEach((c) => s.classList.toggle(c, !!q)); s.classList.toggle('border-transparent', !q); };
document.addEventListener('click', () => setTimeout(soDau));
/* xong việc hay sửa điểm trong khung của B thì màn C đang mở vẽ lại */
C.nghe = (o, ve) => B?.dangKy(() => { if (o.isConnected) ve(); });
C.xong = (v, ve) => { v.xong = true; soDau(); ve?.(); bao(`✓ Đã xong · ${v.viec}`, () => { v.xong = false; soDau(); ve?.(); }); };

/* ---- Mở một việc: nhóm A, B có khung riêng ; còn lại một khung chung ---- */
C.mo = (v, ten, ve) => {
  if (v.bam) return v.bam(); const nguoi = ten || v.ds[0], vai = manNay().vai;
  if (v.b) return B.moViec(v.b, nguoi, vai, C.toi());
  if (v.goi && CHUNG[v.goi]) return goi(v.goi, { ten: nguoi, kn: v.kn?.[0], ds: v.kn, vai, viec: v.viec });
  const p = moPanel({ ten: v.ds.length ? nguoi : v.lops[0] || v.ten, phu: `${v.viec}${v.lops[0] && v.ds.length ? ` · ${v.lops[0]}` : ''}`, rong: 'lg:w-[800px]',
    than: `<dl class="c-tt"><div><dt>Hạn</dt><dd class="c-han ${C.mauHan(v.han)}">${v.han}</dd></div><div><dt>Người làm</dt><dd>${v.ai || C.toi()}</dd></div>${v.kn ? `<div><dt>Kỹ năng</dt><dd>${kn(...v.kn)}</dd></div>` : ''}${v.them ? `<div><dt>Nội dung</dt><dd>${v.them}</dd></div>` : ''}</dl><label class="c-nhan" for="c-ghi">Ghi chú</label><textarea id="c-ghi" class="field w-full" rows="4">${v.ghi || ''}</textarea><p class="c-luu" role="status"></p>`,
    chan: `<button type="button" class="btn btn-primary h-9" data-xong>${v.xong ? 'Mở lại việc' : 'Hoàn thành'}</button>` });
  const o = $('#c-ghi', p), luu = $('.c-luu', p); o.addEventListener('change', () => { const cu = v.ghi || ''; v.ghi = o.value; luu.innerHTML = '✓ Đã lưu · <button type="button" class="c-lk">Hoàn tác</button>'; $('button', luu).addEventListener('click', () => { v.ghi = o.value = cu; luu.textContent = 'Đã trả lại'; }); });
  $('[data-xong]', p).addEventListener('click', () => { p.dong(); if (v.xong) { v.xong = false; soDau(); ve?.(); bao('Đã mở lại việc'); } else C.xong(v, ve); });
};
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

/* ---- Khối "Chưa chấm đủ" (N484): GVCN chỉ thấy lớp chủ nhiệm. Theo HV: HV nào, MT nào, thiếu kỹ năng nào, ai giữ bài.
   Còn của một GV = đúng số ở nút Chấm Test của người đó: bài đã thi + Speaking tuần này. hien: số dòng thấy ngay ---- */
C.khoiCham = ({ het = false, lops = null, theo = 'hv', gon = false, nho = {}, hien = 6, ten = 'Chưa chấm đủ' } = {}) => {
  const k = html(`<section class="card c-khoi k-moi" aria-label="${ten}"></section>`), toi = C.toi(); let { mo1 = null, du = false, che = theo, dong = gon } = nho;
  const trong = (l) => !lops || lops.includes(l);
  const T0 = het ? [] : C.TEST.filter((t) => daThi(t) && trong(t.lop) && C.con1(t)), layCu = () => C.cu().filter((x) => trong(x[1]));
  const ten1 = (ai) => (ai === toi ? '<b>Bạn</b>' : ai);
  const HVS = T0.flatMap((t) => t.hv.map((ten, i) => { const l = C.lop(t.lop), nh = {}; C.KN(l).filter((x) => C.oTrong(t, i, x)).forEach((x) => (nh[C.laChung(t, i, x) ? 'Chưa ai nhận' : l.day[x] || 'Chưa có GV'] ??= []).push(x)); return { t, ten, i, nh, so: Object.values(nh).flat().length }; })).filter((x) => x.so).sort((a, b) => C.so(a.t.han) - C.so(b.t.han) || a.t.lop.localeCompare(b.t.lop) || b.so - a.so);
  const T1 = het ? [] : C.TEST.filter((t) => !daThi(t) && trong(t.lop) && C.lop(t.lop).day.S && C.n(t, 'S'));
  const gom = {}; T0.forEach((t) => { const l = C.lop(t.lop); C.KN(l).filter((x) => C.n(t, x)).forEach((x) => { const chung = x === 'S' && t.chung, ma = chung ? 'Speaking chưa ai nhận' : l.day[x] || 'Chưa có GV', g = (gom[ma] ??= { ma, bai: [], cuoi: chung ? 1 : l.day[x] ? 0 : 2 }); g.bai.push({ t, kn: x, n: C.n(t, x), tong: t.hv.length, hv: t.hv.filter((_, i) => C.oTrong(t, i, x)) }); }); });
  T1.forEach((t) => { const ma = C.lop(t.lop).day.S; (gom[ma] ??= { ma, bai: [], cuoi: 0 }).bai.push({ t, kn: 'S', nay: 1, n: C.n(t, 'S'), tong: t.hv.length, hv: t.hv.filter((_, i) => C.oTrong(t, i, 'S')) }); });
  const NG = Object.values(gom).map((g) => { const cong = (f) => g.bai.filter(f).reduce((s, b) => s + b.n, 0), con = cong(() => 1), nay = cong((b) => b.nay), chua = cong((b) => !b.nay && b.n === b.tong); return { ...g, con, nay, chua, thieu: con - chua - nay, han: g.bai.map((b) => b.t.han).sort((a, b) => C.so(a) - C.so(b))[0], lops: [...new Set(g.bai.map((b) => b.t.lop))] }; }).sort((a, b) => a.cuoi - b.cuoi || C.so(a.han) - C.so(b.han) || b.con - a.con);
  const nayS = NG.reduce((s, x) => s + x.nay, 0), tong = NG.reduce((s, x) => s + x.con, 0) - nayS; k.tong = tong;
  const mo2 = (t) => `<button type="button" class="c-lk" data-sang="${t.lop}|${t.tuan}">Mở ›</button>`;
  const phu = (ds) => `<tr class="c-phu"><td colspan="7"><ul>${ds.map((b) => `<li><b>${b.t.lop}</b><span>${b.t.dot} · ${b.t.tuan}</span><span>${kn(b.kn)}</span><span>${b.nay ? 'Tuần này' : b.n === b.tong ? 'Chưa chấm' : 'Chấm thiếu'} ${b.n}/${b.tong} HV</span><span class="c-hv3">${b.hv.join(', ')}</span><span class="c-han ${C.mauHan(b.t.han)}">${b.t.han}</span>${mo2(b.t)}</li>`).join('')}</ul></td></tr>`;
  const dongGv = (x) => `<tr class="c-dong" data-ma="${x.ma}"><td><button type="button" class="c-mo" aria-expanded="${mo1 === x.ma}">${C.muiTen(mo1 === x.ma)}<b>${x.ma === toi ? 'Bạn' : x.ma}</b></button></td><td>${x.lops.length > 2 ? `${x.lops.length} lớp` : x.lops.join(' · ')}</td><td class="so"><b>${x.con}</b></td><td class="so">${x.chua || ''}</td><td class="so">${x.thieu || ''}</td><td class="so">${x.nay || ''}</td><td class="phai c-han ${C.mauHan(x.han)}">${x.han}</td></tr>${mo1 === x.ma ? phu(x.bai) : ''}`;
  const bangGv = () => { const gv = NG.filter((x) => !x.cuoi), kh = NG.filter((x) => x.cuoi); return `<table class="c-bang"><colgroup><col><col style="width:23%"><col style="width:8%"><col style="width:11%"><col style="width:11%"><col style="width:13%"><col style="width:13%"></colgroup><thead><tr><th>GV</th><th>Lớp</th><th class="so">Còn</th><th class="so">Chưa chấm</th><th class="so">Chấm thiếu</th><th class="so">Speaking tuần này</th><th class="phai">Hạn sớm nhất</th></tr></thead><tbody>${(du ? gv : gv.slice(0, hien)).map(dongGv).join('')}${kh.map(dongGv).join('')}${nua(gv.length, 'GV', 7)}</tbody></table>`; };
  const bangHv = () => `<table class="c-bang c-theo-hv"><colgroup><col style="width:14.5%"><col style="width:8.5%"><col style="width:15.5%"><col><col style="width:8%"><col style="width:6%"></colgroup><thead><tr><th>Học viên</th><th>Lớp</th><th>Đợt</th><th>Thiếu</th><th class="phai">Hạn</th><th></th></tr></thead><tbody>${(du ? HVS : HVS.slice(0, hien)).map((x) => `<tr><td><button type="button" class="c-ten" data-hv="${x.ten}">${x.ten}</button></td><td>${x.t.lop}</td><td>${C.dotHv(x.t, x.i)} · ${x.t.tuan}</td><td><span class="c-thieu">${Object.entries(x.nh).map(([ai, ks]) => `<span>${kn(...ks)}${ten1(ai)}</span>`).join('')}</span></td><td class="phai c-han ${C.mauHan(x.t.han)}">${x.t.han}</td><td class="phai">${mo2(x.t)}</td></tr>`).join('')}${nua(HVS.length, 'HV', 6)}</tbody></table>`;
  const nua = (n, chu, cot) => (n > hien ? `<tr class="c-nua"><td colspan="${cot}"><button type="button" class="c-lk" data-du>${du ? 'Thu gọn' : `Còn ${n - hien} ${chu}`}</button></td></tr>` : '');
  const ve = () => {
    Object.assign(nho, { mo1, du, che, dong }); const cu = layCu();
    k.innerHTML = `<header><button type="button" class="c-gap" aria-expanded="${!dong}">${C.muiTen(!dong)}<h2>${ten}</h2></button>${tong || nayS ? `<span class="c-dem">${[tong ? `${HVS.length} HV · ${tong} bài` : '', nayS ? `Speaking tuần này ${nayS}` : ''].filter(Boolean).join(' · ')}</span>${dong ? '' : `<span class="c-che">${doan('Xem', ['Theo HV', 'Theo GV'], che === 'hv' ? 0 : 1, 'che')}</span>`}` : ''}</header>${dong ? '' : `${(che === 'hv' ? tong : tong || nayS) ? (che === 'hv' ? bangHv() : bangGv()) : '<p class="c-het"><span aria-hidden="true">✓</span> Đã chấm đủ</p>'}${cu.length ? `<footer><button type="button" class="c-lk" data-cu>Quá 30 ngày · ${cu.length} bài ›</button></footer>` : ''}`}`;
    $('.c-gap', k).addEventListener('click', () => { dong = !dong; ve(); $('.c-gap', k).focus(); });
    $$('[data-che]', k).forEach((b) => b.addEventListener('click', () => { che = +b.dataset.che ? 'gv' : 'hv'; du = false; ve(); }));
    $$('.c-dong', k).forEach((r) => r.addEventListener('click', () => { mo1 = mo1 === r.dataset.ma ? null : r.dataset.ma; ve(); $(`[data-ma="${r.dataset.ma}"] .c-mo`, k)?.focus(); }));
    $('[data-du]', k)?.addEventListener('click', () => { du = !du; ve(); });
    $$('[data-hv]', k).forEach((b) => b.addEventListener('click', () => C.moHv(b.dataset.hv)));
    $$('[data-sang]', k).forEach((b) => b.addEventListener('click', () => { const [lop, tuan] = b.dataset.sang.split('|'); C.moTest({ lop, tuan }); }));
    $('[data-cu]', k)?.addEventListener('click', () => C.moCu(cu, ve));
  };
  ve(); return k;
};
C.moCu = (ds, ve) => {
  const toi = C.toi(), duoc = (x) => /Head|Admin/.test(manNay().vai) || C.lop(x[1]).day[x[4]] === toi;
  const p = moPanel({ ten: 'Bài quá 30 ngày', phu: `Lưu trữ · ${ds.length} bài`, rong: 'lg:w-[860px]', than: `<table class="c-bang c-luu"><colgroup><col style="width:20%"><col style="width:14%"><col style="width:19%"><col><col style="width:22%"></colgroup><thead><tr><th>Học viên</th><th>Lớp</th><th>Đợt</th><th>Thiếu</th><th class="phai">Điểm</th></tr></thead><tbody>${ds.map((x, i) => { const lap = i && ds[i - 1][0] + ds[i - 1][2] === x[0] + x[2]; return `<tr class="${lap ? 'c-lap' : ''}">${lap ? '<td></td><td></td><td></td>' : `<td><button type="button" class="c-ten" data-hv="${x[0]}">${x[0]}</button></td><td>${x[1]}</td><td>${x[2]} · ${x[3]}</td>`}<td><span class="c-thieu"><span>${kn(x[4])}${C.lop(x[1]).day[x[4]]}</span></span></td><td class="phai">${duoc(x) ? `<button type="button" class="c-o c-cu" data-cham="${i}">GV chưa chấm</button>` : '<span class="c-mo-nhat">GV chưa chấm</span>'}</td></tr>`; }).join('')}</tbody></table>` });
  $$('[data-hv]', p).forEach((b) => b.addEventListener('click', () => C.moHv(b.dataset.hv)));
  $$('[data-cham]', p).forEach((b) => b.addEventListener('click', () => { const [ten, lop, dot, tuan, k] = ds[b.dataset.cham]; goi('hopCham', b, { ten, kn: k, mt: dot, lop, tuan, vai: manNay().vai, dat: (d) => { const l = B?.HV[ten]?.luot.find((x) => x.mt === dot); if (l) ghiB(l, k, d); else { const n = CU.indexOf(ds[b.dataset.cham]); d ? n >= 0 && CU.splice(n, 1) : n < 0 && CU.push(ds[b.dataset.cham]); } b.innerHTML = d ? `<b>${d.tt ? CHU_TT[d.tt] : (+d.v).toFixed(C.lop(lop).loai === 'ft' ? 1 : 0)}</b>` : 'GV chưa chấm'; ve?.(); } }); }));
};
/* việc Chọn TVV, bàn giao, họp của nhóm A vào danh sách trước khi vẽ màn đầu tiên */
CHUNG.A?.napTvv?.();
