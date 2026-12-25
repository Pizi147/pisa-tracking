/* window.DL: MỘT bộ dữ liệu GIẢ cho mọi phương án. Mọi tên người, số điện thoại đều bịa. Sửa qua KHUNG.doi(() => DL.lam.…) để có Hoàn tác.
   Đừng giữ tham chiếu DL.hvs / DL.lops qua hai lần vẽ: Hoàn tác thay cả mảng. */
(function () {
  const NAY = '2026-12-25', NG = 864e5;
  const ms = (d) => Date.parse(`${d}T00:00:00Z`), iso = (n) => new Date(n).toISOString().slice(0, 10);
  const cong = (d, n) => iso(ms(d) + n * NG), cach = (a, b) => Math.round((ms(b) - ms(a)) / NG);
  const thuHai = (d) => cong(d, -((new Date(ms(d)).getUTCDay() + 6) % 7));
  const THANG = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  const tuan = (d) => { if (!d) return '–'; const t = new Date(ms(cong(thuHai(d), 3))); return `W${Math.ceil(t.getUTCDate() / 7)} ${THANG[t.getUTCMonth()]}`; };
  const khong = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
  let hat = 20261225; const r = () => { hat = (hat * 1664525 + 1013904223) >>> 0; return hat / 4294967296; };
  const boc = (a) => a[Math.floor(r() * a.length)], nua = (x) => Math.round(x * 2) / 2, kep = (x, a, b) => Math.min(b, Math.max(a, x));

  const nguois = [
    ['vy', 'Phùng Hạ Vy', 'gv'], ['quan', 'Tạ Đông Quân', 'gv'], ['hai', 'Ninh Thanh Hải', 'gv'], ['linh', 'Cao Khánh Linh', 'gv'], ['phong', 'Lục Gia Phong', 'gv'], ['my', 'Doãn Hà My', 'gv'],
    ['tuan', 'Thân Quốc Tuấn', 'gv'], ['ngoc', 'Quách Bích Ngọc', 'gv'], ['dat', 'Nghiêm Tiến Đạt', 'gv'], ['ha', 'Tống Thu Hà', 'gv'], ['huy', 'Khúc Quang Huy', 'gv'], ['lan', 'Giáp Phương Lan', 'gv'],
    ['son', 'Viên Hồng Sơn', 'gv'], ['yen', 'Bạch Hải Yến', 'gv'], ['kien', 'Cù Trung Kiên', 'gv'], ['nga', 'Âu Tuyết Nga', 'gv'], ['bach', 'Mạc Xuân Bách', 'gv'], ['tham', 'Lã Hồng Thắm', 'gv'], ['vinh', 'Đàm Thế Vinh', 'gv'], ['trang', 'Hứa Mai Trang', 'gv'],
    ['an', 'Lương Khánh An', 'tvv'], ['chi', 'Đoàn Mai Chi', 'tvv'], ['tram', 'Kiều Bảo Trâm', 'tvv'], ['lam', 'Thạch Tùng Lâm', 'tvv'], ['hoa', 'Phó Quỳnh Hoa', 'tvv'],
    ['nam', 'Vũ Thành Nam', 'head'], ['diep', 'Hồ Ngọc Diệp', 'lead'], ['khiem', 'Trịnh Gia Khiêm', 'gdcn'], ['duong', 'Cao Thuỳ Dương', 'cx'], ['bich', 'Ông Ngọc Bích', 'admin'],
  ].map(([id, ten, vai]) => ({ id, ten, vai, ngan: ten.split(' ').slice(-2).join(' '), chuc: { gv: 'Giáo viên', tvv: 'Tư vấn viên', head: 'Head học thuật', lead: 'Lead TVV', gdcn: 'Giám đốc chi nhánh', cx: 'CX', admin: 'Admin' }[vai] }));
  const TEN_KY = { Chung: 'Chung', L: 'Listening', R: 'Reading', W: 'Writing', W1: 'Writing Task 1', W2: 'Writing Task 2', S: 'Speaking' };
  const TRU = { MT1: 1, MT2: .5 };   // luật đang chạy: MT1 trừ 1, MT2 trừ 0,5, từ MT3 bằng Target
  const BAC = ['RP 1.1', 'RP 1.2', 'WL1', 'RP 2.1 + M', 'RP 2.2', 'WL2', 'RP 3.1'];
  const NHOM_VP = [['Chuyên cần', ['Đi muộn', 'Nghỉ không phép', 'Về sớm']], ['BTVN', ['Không nộp BTVN', 'Nộp thiếu BTVN', 'Nộp BTVN muộn']], ['Thái độ / hành vi', ['Dùng điện thoại trong giờ', 'Nói chuyện riêng', 'Thái độ chưa đúng mực']], ['Kỷ luật lớp học', ['Không mang tài liệu', 'Làm việc riêng', 'Không tham gia hoạt động']], ['Khác', []]].map(([ten, goiY]) => ({ ten, goiY }));
  const LOAI_PA = ['Xếp tự học', 'Học Tutor', 'Điều chỉnh cách dạy', 'Tăng cường bài tập', 'Hỗ trợ học thuật', 'Dời lịch thi', 'Meeting CX/GĐCN'];
  const BUOC_SOS = [['hv', 'GVCN meeting với HV', 'GVCN'], ['ph', 'Trao đổi với PH', 'TVV'], ['hop', 'Meeting CX/GĐCN (sau Mock)', 'CX / GĐCN']].map(([ma, ten, ai]) => ({ ma, ten, ai }));
  const MUC_BC = [['xs', 'Xuất sắc'], ['tot', 'Tốt'], ['kha', 'Khá'], ['tb', 'Trung bình'], ['yeu', 'Yếu']].map(([ma, ten]) => ({ ma, ten }));
  const W4 = ['Ngữ pháp đa dạng, chính xác', 'Ngôn ngữ phù hợp, chính xác', 'Từ nối, liên kết và mạch lạc'];
  const TIEU_CHI = {
    Chung: ['Chuyên cần & đúng giờ', 'Chuẩn bị trước khi đến lớp', 'Hoàn thành bài tập về nhà', 'Thể hiện sự tôn trọng', 'Hứng thú học tập & làm việc nhóm', 'Động lực học tập', 'Kiên trì khi gặp khó khăn'],
    L: ['Nghe hiểu từ vựng theo ngữ cảnh', 'Nắm bắt thông tin cụ thể', 'Nhận biết các âm trong bài', 'Nghe hiểu đại ý'], R: ['Hiểu ý chính, suy luận, ngụ ý', 'Định vị từ khoá', 'Từ vựng và ngữ pháp', 'Kĩ năng làm bài'],
    W1: [...W4, 'Trình bày, so sánh dữ liệu'], W2: [...W4, 'Xác định chủ đề, phân tích đề'], S: ['Trôi chảy và mạch lạc', 'Từ ngữ đa dạng và chính xác', 'Cấu trúc ngữ pháp', 'Phát âm'],
  };
  const BUOC_CUOI = [['len-lop', 'Lên lớp'], ['len-ft', 'Lên FT'], ['hoc-lai', 'Học lại'], ['tam-dung', 'Tạm dừng'], ['ket-thuc', 'Kết thúc'], ['xem-lai', 'Xem lại']].map(([ma, ten]) => ({ ma, ten }));
  const TT_THI = { 'chua-chot': 'Chưa chốt ngày', 'da-chot': 'Đã chốt', 'cho-kq': 'Thi xong, chờ KQ', 'co-kq': 'Có KQ', 'khong-thi': 'Không thi' };
  const KQ_PH = ['PH đồng ý', 'PH cần suy nghĩ', 'Hẹn gọi lại', 'Không nghe máy'], CHUA_XONG_PH = KQ_PH.slice(2);   // hai kết quả này không đóng việc nào

  let S;   // trạng thái đổi được: {lops, hvs, cases, viPhams, tinhHinhs, traoDois, lichSu, ids}
  function dung() {
    hat = 20261225; let id = 0, so = 100; const moi = () => ++so;
    const lops = [], hvs = [], cases = [], viPhams = [], tinhHinhs = [], traoDois = [], lichSu = [];
    const LU_FT = [['MT1', '2026-10-19'], ['MT2', '2026-11-02'], ['MT3', '2026-11-16'], ['MT4', '2026-11-30'], ['MT5', '2026-12-14'], ['MT6', '2026-12-28'], ['MT7', '2027-01-11']];
    const luFt = (lech, n = 7) => LU_FT.slice(0, n).map(([ma, d]) => { const x = cong(d, lech * 7); return { ma, tuanTu: x, tuan: tuan(x), tt: x <= '2026-12-14' ? 'xong' : 'sap' }; });
    const luTh = (p, f) => [['Progress', p], ['Final', f]].map(([ma, d]) => ({ ma, tuanTu: d, tuan: tuan(d), tt: d <= NAY ? 'xong' : 'sap' }));
    const themLop = (x) => { const l = { kt: false, choDoi: [], xepLich: 'duong', tienDo: {}, ghiChu: '', ...x }; l.tongTuan = Math.round(cach(l.batDau, l.ketThuc) / 7); l.tuanThu = l.kt ? l.tongTuan : kep(Math.floor(cach(l.batDau, NAY) / 7) + 1, 1, l.tongTuan); lops.push(l); return l; };
    themLop({ id: 'ft', ma: 'MB FT 901', loai: 'ft', ct: 'FT', cn: 'MB', batDau: '2026-10-12', ketThuc: '2027-01-18', gvcn: 'vy', gv: { L: 'vy', R: 'hai', W1: 'linh', W2: 'vy', S: 'quan' }, choDoi: [{ ky: 'R', gv: 'phong', tu: '2027-01-04' }], luots: luFt(0), lich: 'Thứ 2 · 4 · 6, 18:00', phong: 'P.402' });
    themLop({ id: 'th', ma: 'MB BE 91', loai: 'th', ct: 'BE', cn: 'MB', batDau: '2026-10-05', ketThuc: '2026-12-28', gvcn: 'vy', gv: { L: 'vy', R: 'vy', W: 'linh', S: 'quan' }, luots: luTh('2026-11-09', '2026-12-14'), lich: 'Thứ 3 · 5, 18:00', phong: 'P.305' });
    themLop({ id: 'ft-kt', ma: 'MB FT 880', loai: 'ft', ct: 'FT', cn: 'MB', batDau: '2026-06-01', ketThuc: '2026-09-21', kt: true, ktNgay: '2026-09-20', gvcn: 'vy', gv: { L: 'vy', R: 'hai', W1: 'linh', W2: 'my', S: 'quan' }, luots: LU_FT.map(([ma, d]) => { const x = cong(d, -18 * 7); return { ma, tuanTu: x, tuan: tuan(x), tt: 'xong' }; }), lich: '', phong: '' });
    themLop({ id: 'th-kt', ma: 'CP BE 82', loai: 'th', ct: 'BE', cn: 'CP', batDau: '2026-07-06', ketThuc: '2026-09-28', kt: true, ktNgay: '2026-09-27', gvcn: 'vy', gv: { L: 'vy', R: 'ngoc', W: 'my', S: 'quan' }, luots: luTh('2026-08-10', '2026-09-14'), lich: '', phong: '' });
    /* GV dồn việc cho vài người, vài người gần như trống. */
    const DAY = { L: ['hai', 'my', 'tuan', 'ngoc', 'phong', 'huy', 'ha', 'son'], R: ['hai', 'phong', 'ngoc', 'tuan', 'dat', 'tuan', 'yen'], W1: ['linh', 'my', 'ha', 'dat', 'lan', 'phong'], W2: ['linh', 'my', 'dat', 'ha', 'lan', 'nga'], W: ['linh', 'dat', 'ha'], S: ['quan', 'quan', 'huy', 'lan', 'huy', 'tham'] };
    const CN = ['hai', 'phong', 'my', 'tuan', 'ngoc', 'dat', 'ha', 'huy', 'lan', 'son', 'yen'];
    const ds = []; for (let i = 2; i <= 14; i++) ds.push(['MB', 'FT', 900 + i]); for (let i = 1; i <= 13; i++) ds.push(['CP', 'FT', 920 + i]);
    for (const x of [['MB', 'BE', 92], ['MB', 'ELE', 45], ['MB', 'FOU', 61], ['MB', 'FOU', 62], ['CP', 'BE', 93], ['CP', 'ELE', 46], ['CP', 'ELE', 47], ['CP', 'FOU', 63]]) ds.push(x);
    const THIEU = { 'MB FT 905': ['S'], 'MB FT 911': ['W1', 'W2'], 'CP FT 924': ['R'], 'CP FT 930': ['L', 'S'], 'CP ELE 47': ['S'] };
    ds.forEach(([cn, ct, n], i) => {
      const ma = `${cn} ${ct} ${n}`, ft = ct === 'FT', lech = [0, -1, 1, 0, -2][i % 5], gv = {}; for (const k of ft ? ['L', 'R', 'W1', 'W2', 'S'] : ['L', 'R', 'W', 'S']) gv[k] = (THIEU[ma] || []).includes(k) ? null : boc(DAY[k]);
      themLop({ id: ma.toLowerCase().replace(/ /g, '-'), ma, loai: ft ? 'ft' : 'th', ct, cn, batDau: ft ? cong('2026-10-12', lech * 7) : cong('2026-10-26', lech * 7), ketThuc: ft ? cong('2027-01-18', lech * 7) : cong('2027-01-18', lech * 7), gvcn: CN[i % CN.length], gv,
        choDoi: i === 4 ? [{ ky: 'L', gv: 'bach', tu: '2027-01-04' }] : i === 19 ? [{ ky: 'W2', gv: 'kien', tu: '2026-12-28' }] : [], xepLich: i % 9 === 5 ? null : 'duong', luots: ft ? luFt(lech) : luTh(cong('2026-11-30', lech * 7), cong('2027-01-11', lech * 7)), lich: `${boc(['Thứ 2 · 4 · 6', 'Thứ 3 · 5 · 7'])}, ${boc(['18:00', '19:30', '08:30'])}`, phong: `P.${boc([201, 203, 305, 402, 404])}` });
    });

    const HO = ['Phùng', 'Tạ', 'Lương', 'Kiều', 'Mạc', 'Thạch', 'Ninh', 'Khúc', 'Lục', 'Doãn', 'Quách', 'Tống', 'Nghiêm', 'Âu', 'Viên', 'Thân', 'Bạch', 'Giáp', 'Cù', 'Đàm', 'Hứa', 'Lã'];
    const DEM = ['Gia', 'Minh', 'Bảo', 'Khánh', 'Hải', 'Thuỳ', 'Đức', 'Ngọc', 'Quỳnh', 'Nhật', 'Thanh', 'Diệu', 'Tường', 'Hoàng'], TEN = ['Ân', 'Bích', 'Cát', 'Doanh', 'Giang', 'Hiển', 'Kha', 'Lộc', 'Mẫn', 'Nguyên', 'Oanh', 'Phát', 'Quyên', 'Sang', 'Thư', 'Uy', 'Vân', 'Xuân', 'Ý', 'Đan', 'Khuê', 'Lam'];
    const TRUONG = ['THPT Hoa Ban', 'THPT Sông Hồng', 'THCS Đồi Thông', 'THPT Bình Minh', 'THCS Cánh Buồm'], daCo = new Set();
    const ngauTen = () => { for (;;) { const t = `${boc(HO)} ${boc(DEM)} ${boc(TEN)}`; if (!daCo.has(t)) { daCo.add(t); return t; } } };
    const themHv = (o) => { const i = ++id, ph = `Phụ huynh ${o.ten.split(' ').slice(-1)}`; daCo.add(o.ten);
      const h = { id: i, tvv: 'an', ns: iso(Date.UTC(2009 + i % 4, i * 5 % 12, 1 + i * 7 % 28)), truong: TRUONG[i % 5], sdt: `0900 000 ${String(i).padStart(3, '0')}`, lienHe: { ten: ph, qh: i % 3 ? 'Mẹ' : 'Bố', sdt: `0900 111 ${String(i).padStart(3, '0')}` }, tt: 'hoc', vao: null, diem: {}, thi: { ngay: null, thang: null, tt: 'chua-chot', ghiChu: '', kq: null }, buoc: null, chuyenTu: null, chuyenDi: null, tamDung: null, tienDo: {}, baoCao: {}, cuoiKhoa: null, ghiChuTvv: '', huongTiep: '', ...o };
      hvs.push(h); return h; };
    const tg = (O) => ({ O, L: O, R: O, W: O, S: O });   // app chỉ có một Target cho cả bốn kỹ năng
    /* Điểm gõ tay dưới đây viết theo mốc cũ; dời cả chuỗi theo lượt cuối để ai đạt vẫn đạt đúng luật. */
    const MOC = { MT1: 1.5, MT2: 1.5, MT3: 1, MT4: 1, MT5: .5, MT6: .5 };
    const doiMoc = (O, diem) => { const c = Object.keys(diem).at(-1); if (!c) return diem; for (const l in diem) for (const k in diem[l]) if (typeof diem[l][k] === 'number') diem[l][k] = kep(diem[l][k] + O - (TRU[c] ?? 0) - Math.max(4, O - (k === 'L' || k === 'R' ? 0 : .5) - (MOC[c] ?? 0)), 2.5, 9);
      /* Overall đạt kỳ vọng thì không SOS: ai có kỹ năng thiếu thì hạ cả chuỗi tới khi Overall lượt cuối cũng thiếu. */
      const m = O - (TRU[c] ?? 0), x = () => { const e = diem[c]; return { L: e.L, R: e.R, W: nua((e.W1 + 2 * e.W2) / 3), S: e.S }; }, ha = (k) => { for (const l in diem) for (const q of k === 'W' ? ['W1', 'W2'] : [k]) if (typeof diem[l][q] === 'number') diem[l][q] = Math.max(2.5, diem[l][q] - .5); };
      if (Object.values(diem[c]).every((v) => typeof v === 'number') && Object.values(x()).some((v) => v < m)) for (let i = 0; i < 12; i++) { const v = x(), du = Object.keys(v); if (Math.floor(du.reduce((a, k) => a + v[k], 0) / 4 * 2 + .5) / 2 < m) break; ha(du.find((k) => v[k] > m) || du.filter((k) => v[k] < m).sort((a, b) => v[b] - v[a])[0]); }
      return diem; };
    /* Điểm các lượt trước suy từ lượt cuối + xu hướng. */
    const truoc = (cuoi, luots, xu) => { const o = {}, n = luots.length; luots.forEach((l, i) => { const xa = n - 1 - i; o[l] = {}; for (const [j, k] of Object.keys(cuoi).entries()) { const v = cuoi[k]; if (xa === 0) { o[l][k] = v; continue; } const goc = typeof v === 'number' ? v : cuoi.L; o[l][k] = kep(nua(goc + (xu === 'len' ? -.5 * Math.ceil((xa + j % 2) / 2) : xu === 'xuong' ? .5 * Math.min(2, Math.floor((xa + j % 2) / 2 + .5)) : (xa + j) % 3 === 0 ? -.5 : 0)), 2.5, 8.5); } }); return o; };
    const M5 = ['MT1', 'MT2', 'MT3', 'MT4', 'MT5'];

    /* ---- MB FT 901: 20 HV, có nhân vật ---- */
    const F = [
      ['Mạc Gia Hân', 'an', 6.5, [6, 5.5, 5, 5, 5], 'xuong', '2027-01-23'], ['Khúc Nhật Minh', 'chi', 6.5, [6, 5.5, 5.5, 5, 5.5], '', '2027-02-06'], ['Doãn Quỳnh Anh', 'an', 6.5, [6, 6, 5.5, 5.5, 4], 'len', '2026-12-26'],
      ['Lục Bảo Long', 'an', 6, [5.5, 6, 5, 5, 5], '', '2027-01-30'], ['Quách Tường Vi', 'an', 6.5, [6, 6, 5.5, 5.5, 5], 'len', '2027-01-16'], ['Nghiêm Phúc Khang', 'chi', 6.5, [7, 7, 6, 6.5, 6.5], 'len', '2027-01-16'],
      ['Tống Khả Ngân', 'an', 6, [5.5, 5.5, 5, 5, 5.5], '', null], ['Thân Minh Triết', 'tram', 6, [5.5, 5.5, 5, 5, 5], 'len', null], ['Bạch Thuỳ Linh', 'chi', 7, [7, 6.5, 6, 6, 6], '', '2027-01-30'], ['Giáp Hoàng Sơn', 'an', 6, [5.5, 5.5, 4.5, 5, 5], 'len', null],
      ['Viên Diệu Thảo', 'tram', 6, [5, 5, 4.5, 4.5, 5], '', null], ['Ninh Đức Duy', 'an', 6.5, [6, 5.5, 5.5, 5.5, null], '', '2027-02-06'], ['Âu Hải Đăng', 'chi', 6, [6, 5.5, 5, 5.5, null], 'len', '2027-01-23'], ['Cù Ngọc Mai', 'an', 6.5, [5.5, 5.5, 5.5, 5.5, null], 'xuong', '2027-01-23'],
      ['Kiều Thanh Tùng', 'tram', 6, [5.5, 5, 5, 5, 5], '', null], ['Thạch Yến Nhi', 'chi', 7, [7, 6.5, 6, 6.5, 6.5], 'len', '2027-01-16'], ['Phó Anh Kiệt', 'an', 6.5, [6, 6, 5, 5, 5.5], '', '2027-02-06'], ['Lã Phương Uyên', 'tram', 7, [6.5, 6.5, 6, 6, null], '', '2027-01-30'],
      ['Đàm Trọng Nghĩa', 'chi', 6.5, [6, 6, 5.5, 'huy', 5.5], '', '2027-01-23'], ['Hứa Kim Ngọc', 'tram', 6, [6, 6, 5.5, 5.5, 6], 'len', '2026-12-19'],
    ].map(([ten, tvv, O, d, xu, thi]) => { const h = themHv({ ten, tvv, lop: 'ft', target: tg(O), dauVao: null, diem: doiMoc(O, truoc({ L: d[0], R: d[1], W1: d[2], W2: d[3], S: d[4] }, M5, xu)) }); h.dauVao = { L: nua(d[0] - 1), R: nua(d[1] - 1), W: 4, S: 4 }; if (thi) h.thi = { ngay: thi, thang: thi.slice(0, 7), tt: thi < NAY ? 'cho-kq' : 'da-chot', ghiChu: '', kq: null }; else h.thi.thang = '2027-02'; return h; });
    const [han, minh, anh, long, vi, khang, ngan, triet, linhHv, sonHv, thao, duy, dang, mai, tung, nhi, kiet, uyen, nghia, ngocHv] = F;
    const buocMo = (h, luc, o = {}) => { h.buoc = { luc, tt: 'mo', ds: BUOC_SOS.map((b) => ({ ma: b.ma, chon: !(o.bo || []).includes(b.ma), lyDo: (o.bo || []).includes(b.ma) ? o.lyDo || '' : '', xong: (o.xong || {})[b.ma] || null })) }; };
    buocMo(han, '2026-12-19', { xong: { hv: '2026-12-21' } }); buocMo(vi, '2026-12-19', { bo: ['hop'], lyDo: 'Thi trong 21 ngày', xong: { hv: '2026-12-20', ph: '2026-12-22' } }); buocMo(anh, '2026-12-19', { bo: ['hop'], lyDo: 'Thi trong 21 ngày', xong: { hv: '2026-12-21', ph: '2026-12-21' } }); buocMo(tung, '2026-12-19', { xong: { hv: '2026-12-22', ph: '2026-12-22' } }); buocMo(kiet, '2026-12-19', { bo: ['hop'], lyDo: 'Đã họp tháng 11', xong: { hv: '2026-12-21', ph: '2026-12-23' } });
    han.ghiChuTvv = 'Mẹ làm ca tối, chỉ nghe máy 11:30 – 13:00. Muốn biết con cần học thêm gì trước Tết. Đã hỏi hai lần về lịch học Tutor.'; long.ghiChuTvv = 'Bố khó tính, nên nói việc làm được trước rồi mới nói vi phạm.'; anh.ghiChuTvv = 'Thi lần 2. Lần 1 được 5.5.'; vi.ghiChuTvv = 'Mẹ hay nhắn Zalo buổi sáng.';
    triet.chuyenTu = { lop: 'mb-ft-904', ma: 'MB FT 904', ngay: '2026-12-21', daDoc: false, chu: 'Nghe tốt, viết còn thiếu ý ở Task 2. Bạn ngại nói trước lớp, nên cho nói theo cặp trước. PH muốn nhận tin vào tối Chủ nhật.' }; triet.vao = '2026-12-21';
    linhHv.chuyenDi = { lop: 'cp-ft-923', ma: 'CP FT 923', tu: '2027-01-04', banGiao: true, ai: 'chi' }; sonHv.lienHe = { ten: '', qh: '', sdt: '' }; sonHv.ns = null; sonHv.truong = '';
    thao.tt = 'tam-dung'; thao.tamDung = { tu: '2026-12-01', den: '2027-01-11', lyDo: 'Ôn thi học kỳ ở trường' }; delete thao.diem.MT4; delete thao.diem.MT5;
    ngocHv.thi.ghiChu = 'PH báo thi ổn, chờ kết quả ngày 02/01'; anh.thi.ghiChu = 'Sáng 08:00, điểm thi Trung tâm Khảo thí A'; mai.thi.ghiChu = 'Có thể dời sang tháng 2'; vi.thi.ghiChu = '';

    /* ---- MB BE 91: 14 HV, đang chốt Cuối khoá ---- */
    const kq = (p, t) => [Math.round(p * t / 100), t];
    const T = [['Lương Bảo Hân', 'an', 84, 88], ['Ninh Nhật Vượng', 'chi', 76, 82], ['Khúc Thanh Trà', 'an', 71, 78], ['Mạc Đình Phú', 'tram', 58, 64], ['Quách Ngọc Lan', 'an', 62, 55], ['Tạ Minh Khuê', 'chi', 80, 85], ['Thạch Gia Bình', 'an', 66, 72], ['Viên Hà Linh', 'tram', 74, 70], ['Tống Quang Dũng', 'chi', 49, 52], ['Bạch Yến Vy', 'an', 90, 93], ['Giáp Tuấn Khải', 'tram', 68, 66], ['Doãn Thuỳ Anh', 'chi', 72, null], ['Lục Khôi Nguyên', 'an', 60, 61], ['Âu Trúc Quỳnh', 'tram', 78, 80]]
      .map(([ten, tvv, p, f], i) => { const l = [[4, -6, -3, 5], [-8, 4, 2, 2], [2, 6, -9, 1]][i % 3], b = (x) => x && ({ L: kq(kep(x + l[0], 20, 98), 30), R: kq(kep(x + l[1], 20, 98), 30), W: kq(kep(x + l[2], 20, 98), 40), S: kq(kep(x + l[3], 20, 98), 20) }); return themHv({ ten, tvv, lop: 'th', target: { chu: 'ELE' }, diem: { Progress: b(p), Final: b(f) || { ...b(70), S: null } }, thi: { ngay: null, thang: null, tt: 'khong-thi', ghiChu: '', kq: null } }); });
    const chot = (h, o) => { h.cuoiKhoa = { buoc: null, lopMoi: '', tu: '2027-01-04', lyDo: '', nhanXet: '', boTro: false, banGiao: true, tt: 'nhap', ai: 'nam', luc: '2026-12-24', ...o }; };
    chot(T[0], { buoc: 'len-lop', lopMoi: 'MB ELE 45', tt: 'chot', nhanXet: 'Đủ cả bốn môn, lên ELE.' }); chot(T[9], { buoc: 'len-ft', lopMoi: 'MB FT 914', tt: 'chot', nhanXet: 'Final 93%, học vượt.' }); chot(T[5], { buoc: 'len-lop', lopMoi: 'MB ELE 45', tt: 'chot' }); chot(T[8], { buoc: 'hoc-lai', lopMoi: 'MB BE 92', lyDo: 'Final dưới 60%', tt: 'nhap' }); chot(T[1], { buoc: 'len-lop', lopMoi: 'MB ELE 45', tt: 'nhap' });

    /* ---- Hai lớp đã kết thúc ---- */
    [['Phùng Đăng Khoa', 6.5, 7], ['Kiều Hà Phương', 6.5, 6.5], ['Thân Bảo Ngân', 7, 7], ['Cù Minh Hiếu', 6, 5.5], ['Đàm Thuỳ Chi', 6.5, 6.5], ['Hứa Gia Kiên', 6, 6.5], ['Lã Tuệ Lâm', 7, 6.5], ['Nghiêm Hồng Nhung', 6, 6], ['Tạ Việt Hưng', 6.5, null], ['Mạc Thanh Vân', 6, 6.5], ['Lương Tấn Phát', 6.5, 6], ['Ninh Cẩm Tú', 7, 7.5]].forEach(([ten, O, kqO], i) => {
      const n = kqO || O, d = { L: n + (i % 2 ? .5 : 0), R: n, W1: n - .5, W2: n - .5, S: n - (i % 3 ? 0 : .5) }, h = themHv({ ten, lop: 'ft-kt', tvv: ['an', 'chi', 'tram'][i % 3], tt: 'xong', target: tg(O), dauVao: { L: 4.5, R: 4.5, W: 4, S: 4, O: 4.5 }, diem: doiMoc(O, truoc(d, LU_FT.map((x) => x[0]), 'len')) });
      h.thi = kqO ? { ngay: '2026-09-26', thang: '2026-09', tt: 'co-kq', ghiChu: '', kq: { O: kqO, L: d.L, R: d.R, W: n - .5, S: d.S, lan: 1 } } : { ngay: null, thang: null, tt: 'khong-thi', ghiChu: 'Gia đình chuyển nơi ở', kq: null };
      h.huongTiep = kqO === null ? 'Kết thúc học' : kqO >= O ? (i % 2 ? 'Đạt Target, dừng học' : 'Học tiếp lớp nâng cao') : 'Ôn thi lại, MB FT 912'; });
    [['Quách Hải Yên', 82, 'len-lop'], ['Viên Quốc Thịnh', 74, 'len-lop'], ['Giáp Mỹ Duyên', 58, 'hoc-lai'], ['Doãn Trí Dũng', 91, 'len-ft'], ['Tống Lan Chi', 71, 'len-lop'], ['Lục Hữu Tín', 66, 'xem-lai'], ['Thạch Diễm My', 77, 'len-lop'], ['Bạch Công Minh', 69, 'len-lop'], ['Khúc Ái Vân', 85, 'len-lop'], ['Âu Nhật Tân', 47, 'ket-thuc']].forEach(([ten, f, b], i) => {
      const o = (x) => ({ L: kq(x + 3, 30), R: kq(x - 4, 30), W: kq(x - 2, 40), S: kq(x + 5, 20) }), h = themHv({ ten, lop: 'th-kt', tvv: i % 2 ? 'lam' : 'hoa', tt: 'xong', target: { chu: 'ELE' }, diem: { Progress: o(f - 5), Final: o(f) }, thi: { ngay: null, thang: null, tt: 'khong-thi', ghiChu: '', kq: null } });
      chot(h, { buoc: b, lopMoi: { 'len-lop': 'CP ELE 46', 'len-ft': 'CP FT 923', 'hoc-lai': 'CP BE 93', 'xem-lai': '', 'ket-thuc': '' }[b], tu: '2026-10-05', tt: 'chot', luc: '2026-09-25', lyDo: b === 'ket-thuc' ? 'Gia đình dừng học' : '', nhanXet: b === 'xem-lai' ? 'Bổ trợ Writing 4 tuần rồi xét lại' : '', boTro: b === 'xem-lai' }); h.huongTiep = BUOC_CUOI.find((x) => x.ma === b).ten; });

    /* ---- Case, vi phạm, tình hình, trao đổi của MB FT 901 ---- */
    const vaoCase = (h, ky, moTa, luot, pas, tt = 'mo', o = {}) => cases.push({ id: moi(), hv: h.id, ky, moTa, luot, tt, ai: 'vy', tao: '2026-12-19', dong: null, ketQua: '', ...o, pas: pas.map(([loai, han, ptt, kq2, ai]) => ({ id: moi(), loai, han, tt: ptt, ketQua: kq2 || '', ai: ai || 'vy' })) });
    vaoCase(han, 'W', 'Task 2 thiếu luận điểm, sai thì khi kể số liệu', 'MT5', [['Học Tutor', '2026-12-22', 'dang'], ['Tăng cường bài tập', '2026-12-20', 'xong', 'Nộp 4/5 bài, lỗi thì giảm']]);
    vaoCase(han, 'S', 'Trả lời ngắn, dừng lâu ở Part 3', 'MT5', [['Điều chỉnh cách dạy', '2027-01-03', 'dang', '', 'quan']], 'mo', { ai: 'quan' });
    vaoCase(vi, 'S', 'Phát âm đuôi chưa rõ, nói ngắn', 'MT5', [['Xếp tự học', '2026-12-31', 'dang', '', 'quan']], 'mo', { ai: 'quan' });
    vaoCase(tung, 'R', 'Đọc chậm, bỏ trống 7 câu cuối', 'MT5', []);
    vaoCase(kiet, 'W', 'Task 1 mô tả thiếu số liệu chính', 'MT5', [['Hỗ trợ học thuật', '2026-12-30', 'dang', '', 'linh']], 'mo', { ai: 'linh' });
    vaoCase(minh, 'W', 'Bài viết thiếu mở bài', 'MT3', [['Tăng cường bài tập', '2026-12-05', 'xong', 'Viết đủ bố cục']], 'dong', { tao: '2026-11-21', dong: '2026-12-06', ketQua: 'Lên 0.5 ở MT4' });
    vaoCase(long, 'L', 'Mất tập trung từ Section 3', 'MT3', [['Xếp tự học', '2026-12-04', 'xong', 'Nghe 12 buổi']], 'dong', { tao: '2026-11-20', dong: '2026-12-05', ketQua: 'Đạt kỳ vọng ở MT4' });
    const vp = (h, ngay, nhom, ten, tt, o = {}) => viPhams.push({ id: moi(), hv: h.id, ngay, nhom, ten, ky: null, moTa: '', tt, bac: null, ai: 'vy', xuLy: null, baoPh: null, ...o });
    vp(long, '2026-12-23', 'BTVN', 'Không nộp BTVN', 'bao-ph', { bac: 'RP 1.2', moTa: 'Lần thứ hai trong tháng, không nộp bài Writing', xuLy: { ngay: '2026-12-23', ai: 'vy' }, ky: 'W' }); vp(long, '2026-12-09', 'BTVN', 'Nộp thiếu BTVN', 'xong', { bac: 'RP 1.1', xuLy: { ngay: '2026-12-10', ai: 'vy' }, baoPh: { ngay: '2026-12-11', ai: 'an', kq: 'PH đồng ý' } });
    vp(tung, '2026-12-24', 'Chuyên cần', 'Đi muộn', 'cho', { ai: 'quan', moTa: 'Muộn 25 phút, lần thứ ba trong hai tuần' }); vp(duy, '2026-12-22', 'Thái độ / hành vi', 'Dùng điện thoại trong giờ', 'cho', { ai: 'hai' });
    vp(han, '2026-12-03', 'Chuyên cần', 'Nghỉ không phép', 'ghi-nhan'); vp(linhHv, '2026-12-16', 'Kỷ luật lớp học', 'Không mang tài liệu', 'ghi-nhan'); vp(dang, '2026-11-25', 'BTVN', 'Nộp BTVN muộn', 'xong', { bac: 'RP 1.1', xuLy: { ngay: '2026-11-26', ai: 'vy' }, baoPh: { ngay: '2026-11-27', ai: 'chi', kq: 'PH đồng ý' } });
    const th = (h, ngay, hoi, ai, traLoi = null) => tinhHinhs.push({ id: moi(), hv: h.id, ngay, hoi, ai, toi: 'vy', traLoi, daBao: false });
    th(vi, '2026-12-23', 'Mẹ bạn Vi hỏi: con thi 16/01, giờ nên tập trung kỹ năng nào?', 'an'); th(mai, '2026-12-22', 'PH hỏi vì sao điểm Listening giảm hai lượt liền?', 'an', { ngay: '2026-12-24', ai: 'vy', chu: 'Bạn hụt ở Section 4 do chưa quen giọng Úc. Tuần này lớp luyện thêm 3 bài, tôi gửi kèm danh sách nghe ở nhà.' });
    th(khang, '2026-12-08', 'PH hỏi con có nên thi sớm hơn không?', 'chi', { ngay: '2026-12-09', ai: 'vy', chu: 'Có thể. Bạn đạt Target hai lượt liền.' }); tinhHinhs.at(-1).daBao = true;
    const td = (h, ngay, noiDung, kq2 = 'PH đồng ý', kenh = 'Gọi điện') => traoDois.push({ id: moi(), hv: h.id, ngay, ai: h.tvv, kenh, noiDung, kq: kq2, hen: null });
    [[han, 12, 'Báo điểm MT4, hẹn báo lại sau MT5'], [minh, 9, 'Báo điểm MT4'], [anh, 4, 'Nhắc giấy tờ đi thi, giờ thi 08:00'], [long, 14, 'Báo RP 1.1, PH hứa nhắc con nộp bài'], [vi, 3, 'Báo SOS 1 Speaking, thống nhất tự học thêm'], [khang, 6, 'Báo con đạt Target, bàn thi sớm'], [ngan, 46, 'Báo điểm MT2'], [triet, 5, 'Báo chuyển lớp, PH đồng ý'], [linhHv, 7, 'Chốt chuyển sang cơ sở CP'], [sonHv, 20, 'Nhắn qua HV, chưa có số PH'], [thao, 24, 'PH xin tạm dừng đến giữa tháng 1'], [duy, 11, 'Báo điểm MT4'], [dang, 28, 'Báo RP 1.1'], [mai, 13, 'Báo điểm MT4, PH lo Listening'], [tung, 3, 'Báo SOS 1 Reading'], [nhi, 18, 'Báo điểm MT4'], [kiet, 2, 'Báo SOS 1 Writing'], [uyen, 25, 'Báo điểm MT3'], [nghia, 8, 'Báo bài Writing Task 2 bị huỷ, thi bù tuần sau'], [ngocHv, 6, 'Hỏi thăm sau buổi thi']].forEach(([h, n, c]) => td(h, cong(NAY, -n), c, h === sonHv ? 'Hẹn gọi lại' : undefined, h === vi ? 'Zalo' : undefined));
    T.forEach((h, i) => td(h, cong(NAY, -(i * 5 % 33) - 2), i % 2 ? 'Báo điểm Progress' : 'Hỏi thăm việc học ở nhà'));
    vaoCase(T[4], 'W', 'Viết câu thiếu động từ', 'Progress', [['Bổ trợ', '2026-12-18', 'dang']]); vaoCase(T[8], 'R', 'Vốn từ mỏng, đọc chậm', 'Progress', [['Bổ trợ', '2026-12-28', 'dang']]); vp(T[3], '2026-12-22', 'BTVN', 'Không nộp BTVN', 'cho');

    /* Tiến độ trên lớp + báo cáo tháng của hai lớp chính */
    const TD = { L: ['Form completion, ghi số và tên riêng.', 'Map labelling, giọng Úc. Lớp nghe đúng khoảng 70%.'], R: ['Skimming, tìm ý chính từng đoạn.', 'Matching headings. Còn chậm ở đoạn 3.', 'True, False, Not Given. Hay nhầm False với Not Given.'], W: ['Mở bài và câu luận điểm.', 'Thân bài, mỗi đoạn một ví dụ.'], S: ['Part 1, trả lời đủ hai câu.', 'Part 2, nói đủ 2 phút.', 'Part 3, nêu lý do và ví dụ.'] };
    for (const l of lops.filter((x) => x.id === 'ft' || x.id === 'th')) for (const [i, d] of ['2026-12-07', '2026-12-14', '2026-12-21'].entries()) { l.tienDo[d] = {}; for (const k of ['L', 'R', 'W', 'S']) if (!(i === 2 && (k === 'L' || k === 'W'))) l.tienDo[d][k] = { chu: TD[k][i], ai: k === 'S' ? 'quan' : k === 'R' ? 'hai' : 'vy' }; }
    han.tienDo['2026-12-14'] = { W: { chu: 'Viết được 180 từ, chưa có ví dụ.', ai: 'vy' }, S: { chu: 'Nói ngắn, cần gợi ý.', ai: 'quan' } }; khang.tienDo['2026-12-14'] = { R: { chu: 'Xong trước giờ, giúp bạn bên cạnh.', ai: 'hai' } };
    for (const l of [lops[0], lops[1]]) l.baoCao = l.loai === 'ft' ? { dot: '12/2026', mo: '2026-12-20', han: '2026-12-30', phans: ['Chung', 'L', 'R', 'W1', 'W2', 'S'] } : { dot: 'Final', mo: '2026-12-18', han: '2026-12-28', phans: ['Chung', 'L', 'R', 'W', 'S'] };
    const viet = (h, p, m, nx) => { h.baoCao[p] = { muc: Object.fromEntries((TIEU_CHI[p] || TIEU_CHI.W1).map((_, i) => [i, m[i % m.length]])), nx, xong: true, khong: false }; };
    F.forEach((h, i) => { if (h === thao) return; if (i < 14) viet(h, 'S', ['kha', 'kha', 'tb', 'kha'], 'Nói rõ hơn tháng trước, cần dài hơn ở Part 3.'); if (i % 2) viet(h, 'R', ['kha', 'tot', 'kha'], 'Tìm từ khoá nhanh, giữ nhịp làm bài.'); if (i < 9) viet(h, 'W1', ['tb', 'kha'], 'Đủ số liệu chính.'); if (i < 6) viet(h, 'L', ['kha', 'tot'], 'Nghe tốt Section 1 và 2.'); if (i < 4) viet(h, 'Chung', ['tot', 'kha', 'kha'], 'Đi học đều, có chuẩn bị bài.'); });
    T.forEach((h, i) => { if (i < 5) viet(h, 'Chung', ['tot', 'kha'], 'Chăm, đúng giờ.'); if (i < 11) viet(h, 'S', ['kha', 'tb'], 'Mạnh dạn hơn.'); });

    /* ---- Các lớp còn lại ---- */
    const CAU = { L: 'Mất ý ở đoạn cuối', R: 'Đọc chậm, thiếu giờ', W: 'Thiếu luận điểm', S: 'Nói ngắn, dừng lâu' };
    const CO = [5, 6, 5, 4, 7, 6, 5, 8, 5, 6, 4, 7, 6, 5, 6, 5, 7, 5, 4, 6, 8, 5, 6, 5, 6, 6, 7, 8, 8, 7, 7, 9, 8, 8];
    lops.slice(4).forEach((l, li) => {
      const ft = l.loai === 'ft', tv = l.cn === 'MB' ? ['an', 'chi', 'tram'] : ['lam', 'hoa'], xong = l.luots.filter((x) => x.tt === 'xong').map((x) => x.ma);
      for (let i = 0; i < CO[li]; i++) {
        const O = boc([5.5, 6, 6, 6.5, 6.5, 7]), yeu = r(), n = O - .5, so2 = yeu < .5 ? 0 : yeu < .73 ? 1 : yeu < .9 ? 2 : 3; let d = {};
        if (ft) { const c = { L: n, R: n, W1: n - .5, W2: n - .5, S: n - .5 }; if (yeu < .12) { c.L += .5; c.R += .5; c.W2 += .5; c.S += .5; } ['W', 'S', 'R', 'L'].slice((i + li) % 2, ((i + li) % 2) + so2).forEach((k) => { if (k === 'W') { c.W1 -= .5; c.W2 -= .5; } else c[k] -= .5; }); if (xong.length) { const t0 = +xong.at(-1).slice(2); for (const k in c) c[k] = kep(c[k] - (t0 <= 4 ? .5 : 0), 3, 8); if (r() < .12) c.S = null; d = doiMoc(O, truoc(c, xong, boc(['len', 'len', '', 'xuong']))); } }
        else if (xong.length) { const p = 52 + Math.floor(r() * 42); d.Progress = { L: kq(kep(p + 5, 0, 98), 30), R: kq(p - 6, 30), W: kq(p, 40), S: kq(kep(p + 3, 0, 98), 20) }; }
        const h = themHv({ ten: ngauTen(), lop: l.id, tvv: tv[(i + li) % tv.length], target: ft ? tg(O) : { chu: { BE: 'ELE', ELE: 'FOU', FOU: 'FT' }[l.ct] }, diem: d, dauVao: ft ? { L: O - 1.5, R: O - 1.5, W: 4, S: 4 } : null });
        td(h, cong(NAY, -Math.floor(r() * 34) - 1), boc(['Báo điểm lượt gần nhất', 'Hỏi thăm việc học ở nhà', 'Nhắc lịch thi thật', 'Báo lịch học tuần tới']), boc(KQ_PH.slice(0, 3)), boc(['Gọi điện', 'Zalo']));
        const kqCu = !ft && l.luots.filter((x) => x.tt === 'xong').at(-1); if (kqCu && cong(kqCu.tuanTu, 11) < NAY && i % 6 !== 3) td(h, cong(kqCu.tuanTu, 8), `Báo điểm ${kqCu.ma}`, KQ_PH[0], 'Gọi điện');   // đã báo đúng hạn, mỗi lớp còn sót một hai HV
        if (r() < .05) { h.lienHe.sdt = ''; } if (r() < .07) vp(h, cong(NAY, -Math.floor(r() * 12)), 'BTVN', boc(['Không nộp BTVN', 'Nộp thiếu BTVN']), boc(['cho', 'ghi-nhan', 'bao-ph']), { ai: l.gvcn }); if (viPhams.at(-1).hv === h.id && viPhams.at(-1).tt === 'bao-ph') Object.assign(viPhams.at(-1), { bac: 'RP 1.1', xuLy: { ngay: viPhams.at(-1).ngay, ai: l.gvcn } });
        if (r() < .035) { th(h, cong(NAY, -Math.floor(r() * 4)), 'PH hỏi con học có theo kịp lớp không?', h.tvv); tinhHinhs.at(-1).toi = l.gvcn; }
      }
    });
    S = { lops, hvs, cases, viPhams, tinhHinhs, traoDois, lichSu, so: 5000 };
    /* SOS của lớp khác: phần lớn đã có tuyến và PA; lịch thi thật rải ra 12/2026 và 01/2027. */
    const khac = hvs.filter((h) => lops.indexOf(lop(h.lop)) >= 4);
    khac.forEach((h, i) => { const s = sos(h); if (s.muc && laFt(h) && !s.tam && i % 9) { buocMo(h, i % 5 ? '2026-12-21' : '2026-12-19', { xong: { hv: '2026-12-21', ...(i % 3 ? { ph: '2026-12-22' } : {}) } }); }
      if (s.muc && i % 4) vaoCase(h, s.ky[0], CAU[s.ky[0]], s.luot, [[boc(LOAI_PA.slice(0, 5)), cong(NAY, i % 13 === 0 ? -2 : 3 + i % 12), 'dang', '', lop(h.lop).gvcn]], 'mo', { ai: lop(h.lop).gvcn }); });
    const thi = khac.filter(laFt), W4D = ['2026-12-26', '2026-12-26', '2026-12-26', '2026-12-26', '2026-12-27', '2026-12-27'];
    thi.forEach((h, i) => { const t = h.thi; if (i % 23 === 7) t.tt = 'khong-thi'; else if (i === 11) Object.assign(t, { ngay: '2026-12-19', thang: '2026-12', tt: 'cho-kq' }); else if (i % 24 === 3 && W4D.length) { const d = W4D.shift(); Object.assign(t, { ngay: d, thang: '2026-12', tt: 'da-chot' }); } else if (i % 5 < 2 || i % 20 === 4) { const d = boc(['2027-01-09', '2027-01-16', '2027-01-23', '2027-01-30']); Object.assign(t, { ngay: i % 10 < 7 ? d : null, thang: '2027-01', tt: i % 10 < 7 ? 'da-chot' : 'chua-chot' }); } else t.thang = boc(['2027-02', '2027-02', '2027-03']); if (i % 17 === 2) t.ghiChu = 'PH muốn thi sau Tết'; });
    ls('nam', 'Mở đợt Cuối khoá MB BE 91', null, 'th', '2026-12-18'); ls('vy', 'Xử lý vi phạm RP 1.2', long.id, 'ft', '2026-12-23'); ls('chi', 'Chuyển lớp sang CP FT 923', linhHv.id, 'ft', '2026-12-18'); ls('nam', 'Tạm dừng học', thao.id, 'ft', '2026-12-01');
  }
  const ls = (ai, viec, hvId, lopId, ngay = NAY) => S.lichSu.unshift({ id: ++S.so, ngay, luc: ngay === NAY ? '08:05' : '17:30', ai, viec, hv: hvId, lop: lopId });

  /* ---------- đọc ---------- */
  const lop = (x) => S.lops.find((l) => l.id === (x?.lop ?? x?.id ?? x)) || null, hv = (x) => typeof x === 'object' ? x : S.hvs.find((h) => h.id === +x) || null, nguoi = (x) => nguois.find((n) => n.id === x) || null;
  const laFt = (x) => lop(x)?.loai === 'ft';
  const hvLop = (l) => S.hvs.filter((h) => h.lop === (l.id ?? l));
  const KY = ['L', 'R', 'W', 'S'], oNhap = (x) => laFt(x) ? ['L', 'R', 'W1', 'W2', 'S'] : KY;
  const tenKy = (k, x) => lop(x)?.ct === 'FOU' ? { W: 'Grammar + Vocabulary', S: 'Pronunciation' }[k] || TEN_KY[k] : TEN_KY[k];
  const nganKy = (k, x) => lop(x)?.ct === 'FOU' ? { W: 'G+V', S: 'P' }[k] || k : k;
  const luotMoi = (x) => lop(x).luots.filter((l) => l.tt === 'xong').at(-1) || null, luotKe = (x) => lop(x).luots.find((l) => l.tt === 'sap') || null;
  const oDiem = (h, l, k) => hv(h)?.diem[l]?.[k] ?? null;   // ô nhập thô (W1, W2 riêng)
  const diemKy = (h, l, k) => { const d = hv(h)?.diem[l]; if (!d) return null; if (k !== 'W' || !laFt(h)) return d[k] ?? null; if (d.W1 === 'huy' || d.W2 === 'huy') return 'huy'; return d.W1 == null || d.W2 == null ? null : nua((d.W1 + 2 * d.W2) / 3); };
  const overall = (h, l) => { h = hv(h); const v = KY.map((k) => diemKy(h, l, k)); if (laFt(h)) return v.every((x) => typeof x === 'number') ? Math.floor((v.reduce((a, b) => a + b, 0) / 4) * 2 + .5) / 2 : null; return v.every(Array.isArray) ? Math.round(v.reduce((a, x) => a + x[0], 0) / v.reduce((a, x) => a + x[1], 0) * 100) : null; };
  const kyVong = (h, l, k) => { h = hv(h); return laFt(h) ? (h.target[k] ?? h.target.W) - (TRU[l] ?? 0) : 70; };
  const dat = (h, l, k) => { const v = k === 'O' ? overall(h, l) : diemKy(h, l, k); if (v === null || v === 'huy') return null; return laFt(h) ? v >= kyVong(h, l, k) : (Array.isArray(v) ? v[0] / v[1] * 100 : v) >= 70; };
  const luotCuaHv = (h) => { h = hv(h); return lop(h.lop).luots.filter((l) => l.tt === 'xong' && h.diem[l.ma]).at(-1)?.ma || null; };
  const duoi = (h, l = luotCuaHv(h)) => l ? KY.filter((k) => dat(h, l, k) === false) : [];
  function sos(h) { h = hv(h); const l = luotCuaHv(h); if (!l || h.tt !== 'hoc' && !lop(h.lop).kt) return { muc: 0, tam: false, ky: [], luot: l }; if (lop(h.lop).kt) return { muc: 0, tam: false, ky: duoi(h, l), luot: l }; const ky = duoi(h, l); return { muc: laFt(h) && dat(h, l, 'O') ? 0 : Math.min(3, ky.length), tam: KY.some((k) => diemKy(h, l, k) === null || diemKy(h, l, k) === 'huy'), ky, luot: l }; }
  const canChonBuoc = (h) => { const s = sos(h); return laFt(h) && s.muc > 0 && !s.tam && !hv(h).buoc; };
  const caseCua = (h) => S.cases.filter((c) => c.hv === (h.id ?? h)), paMo = (h) => caseCua(h).filter((c) => c.tt === 'mo').flatMap((c) => c.pas.filter((p) => p.tt === 'dang').map((p) => ({ ...p, ky: c.ky, caseId: c.id })));
  const viPhamCua = (h) => S.viPhams.filter((v) => v.hv === (h.id ?? h)).sort((a, b) => a.ngay < b.ngay ? 1 : -1);
  const vpLichSu = (v) => v.tt === 'xong' || v.tt === 'ghi-nhan' && cach(v.ngay, NAY) > 15, vpQuaCu = (v) => v.tt === 'ghi-nhan' && cach(v.ngay, NAY) > 15;
  const bacKe = (h) => BAC[Math.min(BAC.length - 1, viPhamCua(h).filter((v) => v.bac).length)];
  const tinhHinhCua = (h) => S.tinhHinhs.filter((t) => t.hv === (h.id ?? h)).sort((a, b) => a.ngay < b.ngay ? 1 : -1), traoDoiCua = (h) => S.traoDois.filter((t) => t.hv === (h.id ?? h)).sort((a, b) => a.ngay < b.ngay ? 1 : -1);
  const lanCuoiPh = (h) => traoDoiCua(h).find((t) => t.kq !== 'Không nghe máy') || null,   /* lần gần nhất gặp được PH; mọi cuộc gọi: traoDoiCua */
    phHomNay = (h) => traoDoiCua(h).some((t) => t.ngay === NAY && !CHUA_XONG_PH.includes(t.kq)), ngayTu = (d) => cach(d, NAY);
  const conNgay = (d) => cach(NAY, d), chuNgay = (d) => { const n = conNgay(d); return n === 0 ? 'hôm nay' : n === 1 ? 'ngày mai' : n === -1 ? 'hôm qua' : n > 0 ? `${n} ngày nữa` : `${-n} ngày trước`; };
  const oTrong = (l, luot = luotMoi(l)?.ma) => !luot ? [] : hvLop(l).filter((h) => h.tt === 'hoc' && h.diem[luot]).flatMap((h) => oNhap(h).filter((k) => h.diem[luot][k] == null).map((k) => ({ hv: h.id, ky: k, luot })));
  /* Tỷ lệ đạt kỳ vọng: {dat, tong} của một kỹ năng ('O' = Overall) ở một lượt. */
  /* Luật V5 C09, C10 (server/src/classes/phanTichLop.ts): FT chỉ đếm em đủ Overall; Overall đạt thì mọi kỹ năng tính đạt. */
  const tyLe = (l, luot, k) => { const v = hvLop(l).map((h) => { const d = dat(h, luot, k), o = laFt(h) ? dat(h, luot, 'O') : d; return d === null || o === null ? null : o || d; }).filter((x) => x !== null); return { dat: v.filter(Boolean).length, tong: v.length }; };
  const thieu = (h) => { h = hv(h); return [!h.lienHe.sdt && 'SĐT phụ huynh', !h.ns && 'Ngày sinh', !h.truong && 'Trường'].filter(Boolean); };
  const goiYCuoi = (h) => { const p = overall(h, 'Final'); return p === null ? null : p >= 90 ? 'len-ft' : p >= 70 ? 'len-lop' : p >= 60 ? 'xem-lai' : 'hoc-lai'; };
  const dsPhanGv = (l, ai) => Object.entries(lop(l).gv).filter(([, g]) => g === ai).map(([k]) => k);
  const soLopGv = (ai) => S.lops.filter((l) => !l.kt && Object.values(l.gv).includes(ai)).length;
  const toi = (vai, mat) => nguoi({ gv: 'vy', gvbm: 'quan', tvv: 'an', cx: 'duong', leader: mat === 'kinh-doanh' ? 'diep' : 'nam' }[vai]);

  /* ---------- việc cần chú ý ----------
     viecCua(hv) = mọi lý do của một HV: {ma, muc:'gap'|'som'|'biet', mat:'hoc-thuat'|'kinh-doanh', ai, lyDo, viec, han}. lyDo ≤ 45 ký tự. */
  const hoiNoiBo = (t) => ['head', 'gdcn'].includes(nguoi(t.ai)?.vai);   // Head, GĐCN hỏi GVCN: không phải câu PH hỏi, TVV không phải báo lại. Lead TVV hỏi thì như PH hỏi
  function viecCua(h) {
    h = hv(h); const l = lop(h.lop), r2 = [], them = (ma, muc, mat, ai, lyDo, viec, o = {}) => r2.push({ hv: h.id, ma, muc: muc === 'som' && o.han && o.han < NAY ? 'gap' : muc, mat, ai, lyDo, viec, han: null, ...o });   /* quá hạn là gấp, mọi trang đếm một số */
    if (l.kt) return r2;
    const s = sos(h), tr = tinhHinhCua(h).find((t) => !hoiNoiBo(t)), lc = lanCuoiPh(h), luot = s.luot, ov = luot ? overall(h, luot) : null, thi = h.thi.tt === 'da-chot' && h.thi.ngay ? conNgay(h.thi.ngay) : null;
    if (thi !== null && thi >= 0 && thi <= 7) { const d = ov !== null && ov < h.target.O; if (!phHomNay(h)) them('thi', 'gap', 'kinh-doanh', h.tvv, `Thi ${chuNgay(h.thi.ngay)}${d ? `, Overall ${ov.toFixed(1)}, Target ${h.target.O.toFixed(1)}` : ''}`, 'Nhắn PH giờ thi', { han: h.thi.ngay }); if (d && !h.thi.dan) them('thi-hv', 'gap', 'hoc-thuat', l.gvcn, `Thi ${chuNgay(h.thi.ngay)}, còn thiếu ${(h.target.O - ov).toFixed(1)}`, 'Dặn HV trước khi thi', { han: h.thi.ngay }); }
    if (canChonBuoc(h)) them('chon-buoc', 'gap', 'hoc-thuat', l.gvcn, `SOS ${s.muc} đã chốt, chưa chọn bước`, 'Chọn bước phối hợp', { han: NAY });
    for (const p of paMo(h)) if (p.han < NAY) them('pa', 'gap', 'hoc-thuat', p.ai, `${p.loai} (${p.ky}) quá hạn ${-conNgay(p.han)} ngày`, 'Ghi kết quả PA', { han: p.han, pa: p.id, ky: p.ky });
    for (const v of viPhamCua(h)) { if (v.tt === 'cho') them('xu-ly', 'gap', 'hoc-thuat', l.gvcn, `${v.ten}, chờ xử lý`, 'Xử lý vi phạm', { vp: v.id, han: cong(v.ngay, 3) }); if (v.tt === 'bao-ph') them('bao-ph', 'gap', 'kinh-doanh', h.tvv, `${v.bac} chưa báo PH`, 'Trao đổi với PH', { vp: v.id, han: cong(v.ngay, 3) }); }
    if (tr && !tr.traLoi) { const n = ngayTu(tr.ngay); them('tra-loi', n >= 1 ? 'gap' : 'som', 'hoc-thuat', tr.toi, `PH hỏi ${n ? `${n} ngày` : 'hôm nay'}, chưa trả lời`, 'Trả lời tình hình', { th: tr.id, han: cong(tr.ngay, 1) }); them('nhac-gv', 'som', 'kinh-doanh', h.tvv, `GVCN chưa trả lời${n ? ` ${n} ngày` : ''}`, 'Nhắc GVCN', { th: tr.id }); }
    for (const t of tinhHinhCua(h)) if (hoiNoiBo(t) && !t.traLoi) { const n = ngayTu(t.ngay); them('tra-loi', n >= 1 ? 'gap' : 'som', 'hoc-thuat', t.toi, `${nguoi(t.ai).ngan} hỏi ${n ? `${n} ngày` : 'hôm nay'}, chưa trả lời`, 'Trả lời tình hình', { th: t.id, han: cong(t.ngay, 1), noiBo: true }); }
    if (tr?.traLoi && !tr.daBao) them('bao-lai', 'gap', 'kinh-doanh', h.tvv, 'GVCN đã trả lời câu PH hỏi', 'Báo lại PH', { th: tr.id });
    if (h.buoc?.tt === 'mo' && s.muc) for (const b of h.buoc.ds) if (b.chon && !b.xong) { const n = { hv: ['hoc-thuat', l.gvcn, 'Ghi kết quả meeting', 'chưa meeting với HV'], ph: ['kinh-doanh', h.tvv, 'Trao đổi với PH', 'PH chưa được báo'], hop: ['kinh-doanh', 'khiem', 'Ghi kết quả họp', 'chờ kết quả họp'] }[b.ma]; them(`sos-${b.ma}`, b.ma === 'hop' ? 'som' : 'gap', n[0], n[1], `SOS ${s.muc}, ${n[3]}`, n[2], { han: cong(h.buoc.luc, 5) }); }
    if (h.buoc?.tt === 'cho-duyet') them('duyet-buoc', 'gap', 'hoc-thuat', 'nam', `SOS ${s.muc}, GVCN xin bỏ bước`, 'Duyệt bỏ bước', { han: NAY });
    const lm = luotMoi(l)?.ma; if (h.tt === 'hoc' && lm && h.diem[lm]) for (const k of oNhap(h)) if (h.diem[lm][k] == null) them('nhap-diem', 'som', 'hoc-thuat', l.gv[k] || l.gvcn, `${lm} thiếu điểm ${nganKy(k, h)}`, 'Nhập điểm', { ky: k, luot: lm });
    if (s.muc && !paMo(h).length) them('them-pa', 'som', 'hoc-thuat', l.gvcn, `SOS ${s.muc}, chưa có PA`, 'Thêm Case / PA');
    if (h.chuyenTu && !h.chuyenTu.daDoc) them('ban-giao', 'som', 'hoc-thuat', l.gvcn, `Mới vào từ ${h.chuyenTu.ma}`, 'Đọc bàn giao');
    /* N72: điểm Progress / Final lớp thường thành việc của TVV, hạn 5 ngày. SOS đang chờ báo PH thì đã gồm kết quả này. ponytail: coi như có điểm vào CN tuần test. */
    const kqO = !laFt(h) && h.tt === 'hoc' && lm ? overall(h, lm) : null, coDiem = kqO !== null && cong(luotMoi(l).tuanTu, 6), baoKq = coDiem && coDiem <= NAY && !r2.some((x) => x.ma === 'sos-ph') && !traoDoiCua(h).some((t) => t.ngay >= coDiem && !CHUA_XONG_PH.includes(t.kq));
    if (baoKq) them('bao-kq', dat(h, lm, 'O') ? 'som' : 'gap', 'kinh-doanh', h.tvv, `${lm} ${Math.round(kqO)}%, chưa báo PH`, 'Trao đổi với PH', { luot: lm, han: cong(coDiem, 5) });
    if (!baoKq && h.tt === 'hoc' && (!lc || ngayTu(lc.ngay) > 30)) them('lau-ph', 'som', 'kinh-doanh', h.tvv, lc ? `${ngayTu(lc.ngay)} ngày chưa trao đổi với PH` : 'Chưa trao đổi với PH lần nào', 'Trao đổi với PH');
    if (thieu(h).length) them('thieu', 'som', 'kinh-doanh', h.tvv, `Thiếu ${thieu(h)[0]}${thieu(h).length > 1 ? ` và ${thieu(h).length - 1} mục` : ''}`, 'Bổ sung thông tin');
    if (h.thi.tt === 'cho-kq') them('kq-thi', 'som', 'kinh-doanh', h.tvv, `Thi ${window.BP ? BP.ngay(h.thi.ngay) : h.thi.ngay}, chờ KQ`, 'Ghi KQ thi thật');
    if (h.chuyenDi) them('chuyen-di', 'biet', 'kinh-doanh', h.tvv, `Sang ${h.chuyenDi.ma} từ ${tuan(h.chuyenDi.tu)}`, 'Xem chuyển lớp');
    if (h.tt === 'tam-dung') them('tam-dung', 'biet', 'kinh-doanh', h.tvv, `Tạm dừng đến ${BP.ngay(h.tamDung.den)}`, 'Xem');
    if (laFt(h) && ov !== null && ov > h.target.O && !s.muc && !s.tam && h.thi.tt !== 'cho-kq') them('dat-som', 'biet', 'hoc-thuat', l.gvcn, `Vượt Target ${h.target.O.toFixed(1)} ở ${luot}`, 'Bàn thi sớm');
    return r2;
  }
  const THU = { gap: 0, som: 1, biet: 2 }, SOM = ['thi', 'thi-hv', 'chon-buoc', 'pa', 'sos-hv', 'bao-lai', 'bao-ph', 'sos-ph', 'bao-kq', 'tra-loi', 'xu-ly', 'duyet-buoc'];
  const uu = (x) => THU[x.muc] * 100 + (SOM.indexOf(x.ma) < 0 ? 50 : SOM.indexOf(x.ma));
  /* canChuY(vai, lopId?, {mat, ai}) → mỗi HV một dòng, gấp trước: {hv, muc, lyDo, viec, ma, ai, han, them:[lý do khác]}. Bỏ lopId = mọi lớp đang học của vai đó. */
  function canChuY(vai, lopId, o = {}) {
    const ai = o.ai || toi(vai).id, m = o.mat || 'ca-hai', ra = [];
    for (const h of S.hvs) { if (lopId ? h.lop !== lopId : lop(h.lop).kt) continue; if (vai === 'tvv' && h.tvv !== ai) continue;
      let v = viecCua(h); if (vai === 'gv') v = v.filter((x) => x.mat === 'hoc-thuat' && lop(h.lop).gvcn === ai); else if (vai === 'gvbm') { const k = dsPhanGv(h.lop, ai); v = v.filter((x) => x.mat === 'hoc-thuat' && (x.ai === ai || x.ma === 'thi-hv' && k.length)); } else if (vai === 'tvv') v = v.filter((x) => x.mat === 'kinh-doanh' && x.ai === ai); else if (vai === 'leader') v = v.filter((x) => m === 'ca-hai' || x.mat === m); else if (vai === 'cx') v = v.filter((x) => ['chuyen-di', 'tam-dung', 'kq-thi', 'thi', 'ban-giao'].includes(x.ma));
      if (!v.length) continue; v.sort((a, b) => uu(a) - uu(b)); ra.push({ ...v[0], them: v.slice(1) }); }
    const nang = (x) => x.ma === 'thi' || x.ma === 'thi-hv' ? 0 : sos(hv(x.hv)).muc || 0;   // cùng loại việc: SOS nặng trước; riêng sắp thi thì ngày thi trước
    return ra.sort((a, b) => uu(a) - uu(b) || nang(b) - nang(a) || (a.han || '9') .localeCompare(b.han || '9') || b.them.length - a.them.length);
  }
  /* Chỗ hai bên lệch nhịp: một bên đã làm, bên kia chưa biết. */
  function lechNhip(lopId) {
    const MA = { 'tra-loi': ['GVCN', 'TVV đang chờ'], 'bao-ph': ['TVV', 'GVCN đã xử lý'], 'sos-ph': ['TVV', 'GVCN đã mở tuyến'], 'bao-lai': ['TVV', 'GVCN đã trả lời'], 'chon-buoc': ['GVCN', 'PH chưa biết SOS'], 'ban-giao': ['GVCN', 'TVV đã chuyển HV sang'], 'thi-hv': ['GVCN', 'PH đã chốt ngày thi'] };
    return S.hvs.filter((h) => lopId ? h.lop === lopId : !lop(h.lop).kt).flatMap(viecCua).filter((x) => MA[x.ma] && !x.noiBo).map((x) => ({ ...x, ben: MA[x.ma][0], benKia: MA[x.ma][1] })).sort((a, b) => uu(a) - uu(b));
  }
  const viecLop = (l) => { const v = hvLop(l).flatMap(viecCua); return { gap: new Set(v.filter((x) => x.muc === 'gap').map((x) => x.hv)).size, quaHan: v.filter((x) => x.han && x.han < NAY).length, thieuGv: Object.entries(lop(l).gv).filter(([, g]) => !g).map(([k]) => k), sos: [1, 2, 3].map((m) => hvLop(l).filter((h) => sos(h).muc === m).length) }; };
  const soViec = (vai) => canChuY(vai).filter((x) => x.muc === 'gap').length;
  const chuong = (vai) => canChuY(vai, vai === 'gv' || vai === 'gvbm' ? 'ft' : undefined).slice(0, 3).map((x) => ({ chu: `${hv(x.hv).ten}: ${x.lyDo}`, luc: lop(hv(x.hv).lop).ma, di: `trang=lop&lop=${hv(x.hv).lop}&hv=${x.hv}` }));

  /* Đã nhắc hôm nay chưa, mọi trang đọc chung nhật ký của lam.nhac. viec = dòng việc của viecCua (chắc nhất), hoặc mã / lyDo / viec của nó; bỏ trống = nhắc người đó về HV này việc gì cũng tính.
     "Nhắc GVCN" và "Trả lời tình hình" là một việc. Chữ không ứng với việc nào thì so đúng chữ. */
  const khoaNhac = (x) => `${x.ma === 'nhac-gv' ? 'tra-loi' : x.ma}${x.pa || x.vp || x.th || x.ky || ''}`;
  const nhacUng = (h, v) => typeof v === 'object' ? [v] : viecCua(h).filter((x) => [x.ma, x.lyDo, x.viec].some((y) => khong(y) === khong(v)));
  const nhacCua = (h, ai) => S.lichSu.filter((y) => y.nhac && y.hv === hv(h).id && y.ngay === NAY && y.nhac.ai === ai);
  function daNhac(h, ai, viec) {
    const d = nhacCua(h, ai); if (!viec) return d.length > 0;
    const k = nhacUng(h, viec).map(khoaNhac); return k.length ? k.every((x) => d.some((y) => y.nhac.viec.includes(x))) : d.some((y) => khong(y.nhac.chu) === khong(viec));
  }

  /* ---------- sửa (gọi trong KHUNG.doi(() => DL.lam.…)) ---------- */
  const vao = (a, id2) => a.find((x) => x.id === +id2), ma = () => ++S.so;
  const lam = {
    nhapDiem(h, luot, ky, v) { h = hv(h); (h.diem[luot] ||= {})[ky] = v; if (!sos(h).muc) h.buoc = null; },
    themCase(h, { ky, moTa, ai }) { const c = { id: ma(), hv: hv(h).id, ky, moTa, luot: luotCuaHv(h), tt: 'mo', ai, tao: NAY, dong: null, ketQua: '', pas: [] }; S.cases.push(c); ls(ai, `Tạo Case ${ky}`, c.hv, hv(h).lop); return c; },
    themPa(caseId, { loai, han, ai }) { const p = { id: ma(), loai, han, tt: 'dang', ketQua: '', ai }; vao(S.cases, caseId).pas.push(p); return p; },
    xongPa(paId, ketQua) { for (const c of S.cases) { const p = vao(c.pas, paId); if (p) { p.tt = 'xong'; p.ketQua = ketQua || ''; ls(p.ai, `Xong ${p.loai} (${c.ky})`, c.hv, hv(c.hv).lop); } } },
    dongCase(caseId, ketQua) { const c = vao(S.cases, caseId); c.tt = 'dong'; c.dong = NAY; c.ketQua = ketQua || ''; },
    /* chon = ['hv','ph']; lyDo bắt buộc khi bỏ bước → chờ Head / GĐCN duyệt (N434). */
    chonBuoc(h, chon, lyDo = '', ai = 'vy') { h = hv(h); const bo = BUOC_SOS.filter((b) => !chon.includes(b.ma)); h.buoc = { luc: NAY, tt: bo.length ? 'cho-duyet' : 'mo', ds: BUOC_SOS.map((b) => ({ ma: b.ma, chon: chon.includes(b.ma), lyDo: chon.includes(b.ma) ? '' : lyDo, xong: null })) }; ls(ai, 'Chọn bước phối hợp SOS', h.id, h.lop); },
    duyetBuoc(h, ai = 'nam') { h = hv(h); h.buoc.tt = 'mo'; ls(ai, 'Duyệt bỏ bước SOS', h.id, h.lop); }, xongBuoc(h, buoc) { hv(h).buoc.ds.find((b) => b.ma === buoc).xong = NAY; },
    ghiViPham(h, { nhom, ten, moTa = '', ky = null, ai, ngay = NAY }) { const v = { id: ma(), hv: hv(h).id, ngay, nhom, ten, moTa, ky, tt: 'cho', bac: null, ai, xuLy: null, baoPh: null }; S.viPhams.push(v); ls(ai, `Ghi vi phạm: ${ten}`, v.hv, hv(h).lop); return v; },
    xuLyViPham(id2, { bac, ai }) { const v = vao(S.viPhams, id2); Object.assign(v, { tt: 'bao-ph', bac: bac || bacKe(v.hv), xuLy: { ngay: NAY, ai } }); ls(ai, `Xử lý vi phạm ${v.bac}`, v.hv, hv(v.hv).lop); }, ghiNhanViPham(id2) { vao(S.viPhams, id2).tt = 'ghi-nhan'; }, xoaViPham(id2) { S.viPhams = S.viPhams.filter((v) => v.id !== +id2); },
    /* Ghi "Đã trao đổi với PH": tự xong mọi việc báo PH đang chờ của HV đó. */
    traoDoi(h, { noiDung, kq: k, ai, kenh = 'Gọi điện', hen = null }) { h = hv(h); S.traoDois.push({ id: ma(), hv: h.id, ngay: NAY, ai, kenh, noiDung, kq: k, hen }); if (CHUA_XONG_PH.includes(k)) return; for (const v of S.viPhams) if (v.hv === h.id && v.tt === 'bao-ph') { v.tt = 'xong'; v.baoPh = { ngay: NAY, ai, kq: k }; } const b = h.buoc?.ds.find((x) => x.ma === 'ph'); if (b?.chon && !b.xong) b.xong = NAY; for (const t of S.tinhHinhs) if (t.hv === h.id && t.traLoi) t.daBao = true; ls(ai, 'Trao đổi với PH', h.id, h.lop); },
    hoiTinhHinh(h, hoi, ai) { h = hv(h); const t = { id: ma(), hv: h.id, ngay: NAY, hoi, ai, toi: lop(h.lop).gvcn, traLoi: null, daBao: false }; S.tinhHinhs.push(t); return t; }, traLoi(id2, chu, ai) { vao(S.tinhHinhs, id2).traLoi = { ngay: NAY, ai, chu }; },
    /* h = null → ghi cho cả lớp. */
    ghiTienDo(l, h, tuanTu, ky, chu, ai) { const o = h ? hv(h).tienDo : lop(l).tienDo; (o[tuanTu] ||= {})[ky] = chu ? { chu, ai } : undefined; },
    vietBaoCao(h, phan, v) { h = hv(h); h.baoCao[phan] = { muc: {}, nx: '', xong: false, khong: false, ...h.baoCao[phan], ...v }; },
    chuyenLop(ids, { lop: den, tu, banGiao = true, ai }) { const d = lop(den); for (const i of ids) { hv(i).chuyenDi = { lop: d.id, ma: d.ma, tu, banGiao, ai }; ls(ai, `Chuyển lớp sang ${d.ma}`, +i, hv(i).lop); } }, huyChuyen(ids) { for (const i of ids) hv(i).chuyenDi = null; },
    docBanGiao(h) { hv(h).chuyenTu.daDoc = true; }, tamDung(ids, { den, lyDo, ai }) { for (const i of ids) { const h = hv(i); h.tt = 'tam-dung'; h.tamDung = { tu: NAY, den, lyDo }; ls(ai, 'Tạm dừng học', h.id, h.lop); } }, hocLai(h) { h = hv(h); h.tt = 'hoc'; h.tamDung = null; },
    luuCuoiKhoa(h, v) { h = hv(h); h.cuoiKhoa = { buoc: null, lopMoi: '', tu: '2027-01-04', lyDo: '', nhanXet: '', boTro: false, banGiao: true, tt: 'nhap', ai: 'nam', luc: NAY, ...h.cuoiKhoa, ...v }; }, chotCuoiKhoa(ids, ai = 'nam') { for (const i of ids) { const h = hv(i); if (!h.cuoiKhoa?.buoc) this.luuCuoiKhoa(h, { buoc: goiYCuoi(h) }); Object.assign(h.cuoiKhoa, { tt: 'chot', ai, luc: NAY }); } }, huyCuoiKhoa(h) { hv(h).cuoiKhoa.tt = 'nhap'; },
    lichThi(h, v) { Object.assign(hv(h).thi, v); if (v.ngay) hv(h).thi.thang = v.ngay.slice(0, 7); }, ghiKqThi(h, k) { Object.assign(hv(h).thi, { tt: 'co-kq', kq: k }); }, suaHv(h, v) { h = hv(h); Object.assign(h, v, { lienHe: { ...h.lienHe, ...v.lienHe } }); }, ghiChuTvv(h, chu) { hv(h).ghiChuTvv = chu; }, doiTvv(ids, t) { for (const i of ids) hv(i).tvv = t; },
    phanCong(l, ky, gv, tu = null) { l = lop(l); l.choDoi = l.choDoi.filter((c) => c.ky !== ky); if (tu) l.choDoi.push({ ky, gv, tu }); else if (ky === 'GVCN') l.gvcn = gv; else l.gv[ky] = gv; }, xepLich(l, ai) { lop(l).xepLich = ai; }, ketThucLop(l) { Object.assign(lop(l), { kt: true, ktNgay: NAY }); }, moLaiLop(l) { Object.assign(lop(l), { kt: false, ktNgay: null }); },
    nhac(h, ai, viec) { h = hv(h); const v = nhacUng(h, viec), chu = typeof viec === 'object' || v.some((x) => x.ma === viec) ? v[0].lyDo || v[0].chu : viec; ls(window.KHUNG ? toi(KHUNG.tt.vai, KHUNG.tt.mat).id : 'nam', `Nhắc ${nguoi(ai).ten}: ${chu}`, h.id, h.lop); S.lichSu[0].nhac = { ai, chu, viec: v.map(khoaNhac) }; },
    /* Gỡ lời nhắc hôm nay; bỏ trống viec = gỡ hết lời nhắc người đó về HV này. */
    boNhac(h, ai, viec) { const k = viec && nhacUng(h, viec).map(khoaNhac), bo = nhacCua(h, ai).filter((y) => !viec || (k.length ? y.nhac.viec.some((x) => k.includes(x)) : khong(y.nhac.chu) === khong(viec))); S.lichSu = S.lichSu.filter((y) => !bo.includes(y)); },
  };

  /* Tự soát: trả mảng lỗi; [] = đạt. */
  function kiem() {
    const l = [], c = (ok, t) => ok || l.push(t), f = hvLop('ft'), dem = (m) => f.filter((h) => viecCua(h).some((x) => x.ma === m)).length, thu = S.hvs.filter((h) => !lop(h.lop).kt);
    c(f.length === 20, 'MB FT 901 phải 20 HV'); c(hvLop('th').length === 14, 'MB BE 91 phải 14 HV'); c(S.lops.filter((x) => !x.kt && x.loai === 'ft').length === 27, '27 lớp FT'); c(S.lops.filter((x) => !x.kt && x.loai === 'th').length === 9, '9 lớp thường'); c(new Set(S.hvs.map((h) => h.ten)).size === S.hvs.length, 'trùng tên HV');
    const ten = (t) => S.hvs.find((h) => h.ten === t); c(sos(ten('Mạc Gia Hân')).muc === 3, 'Hân SOS 3'); c(['L', 'R', 'W', 'S', 'O'].every((k) => kyVong(ten('Mạc Gia Hân'), 'MT5', k) === 6.5) && kyVong(ten('Mạc Gia Hân'), 'MT1', 'L') === 5.5 && kyVong(ten('Mạc Gia Hân'), 'MT2', 'L') === 6, 'kỳ vọng MT1 trừ 1, MT2 trừ 0,5, từ MT3 bằng Target'); c(thu.every((h) => !laFt(h) || !sos(h).muc || !dat(h, sos(h).luot, 'O')), 'Overall đạt thì không SOS'); c(canChonBuoc(ten('Khúc Nhật Minh')) && sos(ten('Khúc Nhật Minh')).muc === 2, 'Minh SOS 2 chưa chọn bước'); c(sos(ten('Cù Ngọc Mai')).tam && sos(ten('Cù Ngọc Mai')).muc === 2, 'Mai SOS 2 tạm'); c(sos(ten('Quách Tường Vi')).muc === 1, 'Vi SOS 1'); c(overall(ten('Doãn Quỳnh Anh'), 'MT5') === 6, 'Anh Overall 6.0');
    for (const m of ['pa', 'chon-buoc', 'thi', 'bao-ph', 'tra-loi', 'dat-som', 'lau-ph', 'ban-giao', 'chuyen-di', 'thieu', 'tam-dung', 'xu-ly', 'bao-lai', 'kq-thi']) c(dem(m) >= 1, `thiếu nhân vật ${m}`); c(dem('nhap-diem') === 4, `MT5 phải trống 4 ô, đang ${dem('nhap-diem')}`);
    c(thu.filter((h) => h.thi.tt === 'da-chot' && tuan(h.thi.ngay) === 'W4 DEC').length === 7, 'W4 DEC phải 7 HV thi'); c(thu.filter((h) => h.thi.tt === 'cho-kq').length === 2, '2 HV chờ KQ'); c(S.lops.filter((x) => Object.values(x.gv).some((g) => !g)).length === 5, '5 lớp thiếu GV'); c(S.lops.every((x) => x.gvcn), 'lớp nào cũng có GVCN');
    for (const v of ['gv', 'gvbm', 'tvv', 'leader', 'cx']) { const d = canChuY(v, 'ft'); c(d.length > 0, `canChuY(${v}) rỗng`); c(d.every((x) => x.lyDo.length <= 45), `lyDo dài quá 45 ký tự (${v})`); } c(tuan(NAY) === 'W4 DEC', 'tuần này W4 DEC'); c(S.hvs.flatMap(viecCua).every((x) => !(x.han && x.han < NAY) || x.muc === 'gap'), 'việc quá hạn phải là gấp'); c(goiYCuoi(S.hvs.find((h) => h.ten === 'Tống Quang Dũng')) === 'hoc-lai', 'gợi ý Cuối khoá');
    const cu = chup(); lam.traoDoi(ten('Lục Bảo Long'), { noiDung: 'thử', kq: KQ_PH[0], ai: 'an' }); c(!viecCua(ten('Lục Bảo Long')).some((x) => x.ma === 'bao-ph'), 'báo PH xong thì hết việc'); tra(cu); c(viecCua(ten('Lục Bảo Long')).some((x) => x.ma === 'bao-ph'), 'Hoàn tác trả lại việc');
    { const co = (t, m) => viecCua(ten(t)).some((x) => x.ma === m), goi = (t, k) => lam.traoDoi(ten(t), { noiDung: 'thử', kq: k, ai: 'an' }), A = 'Doãn Quỳnh Anh', T = 'Lục Bảo Long', N = 'Tống Khả Ngân';
      for (const k of CHUA_XONG_PH) { goi(T, k); goi(A, k); c(co(T, 'bao-ph') && co(A, 'thi'), `${k} thì việc còn nguyên`); tra(cu); }
      c(co(N, 'lau-ph'), 'Khả Ngân lâu chưa trao đổi'); goi(N, 'Không nghe máy'); c(co(N, 'lau-ph'), 'Không nghe máy thì vẫn lâu chưa trao đổi'); goi(N, KQ_PH[0]); c(!co(N, 'lau-ph'), 'Gặp PH thì hết lâu chưa trao đổi');
      goi(A, KQ_PH[0]); c(!co(A, 'thi') && co(A, 'thi-hv'), 'Báo PH giờ thi rồi thì hết việc của TVV, còn việc của GVCN'); lam.lichThi(ten(A), { dan: NAY }); c(!co(A, 'thi-hv'), 'Dặn HV rồi thì hết việc'); tra(cu); c(co(A, 'thi') && co(A, 'thi-hv'), 'Hoàn tác trả lại hai việc thi');
      const F = 'Quách Ngọc Lan', kqF = viecCua(ten(F)).find((x) => x.ma === 'bao-kq'); c(kqF?.muc === 'gap' && kqF.ai === 'an' && !co(F, 'lau-ph'), 'Final chưa đạt: TVV báo PH, gấp'); goi(F, 'Hẹn gọi lại'); c(co(F, 'bao-kq'), 'Hẹn gọi lại thì vẫn còn việc báo kết quả'); goi(F, KQ_PH[0]); c(!co(F, 'bao-kq'), 'Gặp PH thì hết việc báo kết quả'); tra(cu); c(co(F, 'bao-kq'), 'Hoàn tác trả lại việc báo kết quả'); }
    { const H = S.hvs.find((h) => !lop(h.lop).kt && !tinhHinhCua(h).length), cac = (h) => viecCua(h).filter((x) => ['tra-loi', 'nhac-gv', 'bao-lai'].includes(x.ma)), m = (h) => cac(h).map((x) => x.ma).join(), l0 = lechNhip().length;
      lam.hoiTinhHinh(H, 'thử', 'nam'); c(m(H) === 'tra-loi' && cac(H)[0].lyDo.startsWith('Thành Nam hỏi') && lechNhip().length === l0, 'Head hỏi: chỉ GVCN có việc trả lời, không ghi là PH hỏi'); lam.traLoi(S.tinhHinhs.at(-1).id, 'thử', 'vy'); c(m(H) === '', 'Trả lời Head xong thì TVV không phải báo lại PH'); tra(cu);
      const H2 = hv(H.id); lam.hoiTinhHinh(H2, 'thử', 'diep'); c(m(H2) === 'tra-loi,nhac-gv', 'Lead TVV hỏi như PH hỏi'); lam.hoiTinhHinh(H2, 'thử', 'khiem'); c(cac(H2).length === 3 && cac(H2).some((x) => x.lyDo.startsWith('PH hỏi')), 'GĐCN hỏi thêm không che câu PH hỏi'); tra(cu); }
    { const T = ten('Lục Bảo Long'), x = viecCua(T).find((y) => y.ma === 'bao-ph'), khac = viecCua(T).find((y) => y.ai !== 'an'), P = S.hvs.find((h) => viecCua(h).some((y) => y.ma === 'nhac-gv')), g = lop(P.lop).gvcn;
      for (const v of [x, x.ma, x.lyDo, x.viec]) { c(!daNhac(T, 'an', x), 'chưa nhắc'); lam.nhac(T.id, 'an', v); c(daNhac(T.id, 'an', x) && daNhac(T, 'an', x.ma) && daNhac(T, 'an', x.lyDo) && daNhac(T, 'an'), 'nhắc bằng chữ nào mọi trang cũng thấy đã nhắc'); c(!daNhac(T, 'vy') && !(khac && daNhac(T, khac.ai, khac)), 'người khác, việc khác chưa nhắc'); c(S.lichSu[0].viec.startsWith('Nhắc Lương Khánh An: ') && !S.lichSu[0].viec.endsWith(x.ma), 'nhật ký ghi chữ, không ghi mã'); lam.boNhac(T, 'an', x); c(!daNhac(T, 'an'), 'gỡ được lời nhắc'); }
      lam.nhac(P, g, 'trả lời tình hình'); c(daNhac(P, g, 'nhac-gv') && daNhac(P, g, 'tra-loi'), 'Nhắc GVCN và Trả lời tình hình là một'); lam.nhac(T, 'vy', 'xem lại PA trước ngày thi'); c(daNhac(T, 'vy', 'xem lại PA trước ngày thi') && !daNhac(T, 'vy', 'câu khác'), 'chữ riêng so đúng chữ'); tra(cu); c(!daNhac(P, g), 'Hoàn tác gỡ lời nhắc'); }
    for (const v of ['gv', 'tvv', 'leader']) { const d = canChuY(v); c(d.every((x, i) => !i || x.ma !== d[i - 1].ma || x.ma.startsWith('thi') || uu(x) !== uu(d[i - 1]) || (sos(hv(d[i - 1].hv)).muc || 0) >= (sos(hv(x.hv)).muc || 0)), `${v}: cùng loại việc thì SOS nặng trước`); }
    return l;
  }
  const chup = () => JSON.stringify(S), tra = (x) => { S = JSON.parse(x); };
  dung();
  window.DL = { NAY, homNay: NAY, tuanNay: tuan(NAY), thuHaiNay: thuHai(NAY), nguois, KY, TEN_KY, BAC, NHOM_VP, LOAI_PA, BUOC_SOS, MUC_BC, TIEU_CHI, BUOC_CUOI, TT_THI, KQ_PH, tuan, thuHai, cong, cach, khong, conNgay, ngayTu, chuNgay,
    lop, hv, nguoi, tenNguoi: (x) => nguoi(x)?.ten || '', toi, laFt, hvLop, oNhap, tenKy, nganKy, luotMoi, luotKe, luotCuaHv, oDiem, diemKy, overall, kyVong, dat, duoi, sos, canChonBuoc, caseCua, paMo, viPhamCua, vpLichSu, vpQuaCu, bacKe, tinhHinhCua, traoDoiCua, lanCuoiPh, oTrong, tyLe, thieu, goiYCuoi, dsPhanGv, soLopGv,
    viecCua, canChuY, lechNhip, daNhac, viecLop, soViec, chuong, lam, chup, tra, datLai: dung, kiem };
  for (const k of ['lops', 'hvs', 'cases', 'viPhams', 'tinhHinhs', 'traoDois', 'lichSu']) Object.defineProperty(window.DL, k, { get: () => S[k], enumerable: true });
})();
