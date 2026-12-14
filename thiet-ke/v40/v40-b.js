/* v40-b · CÔNG VIỆC ADMIN — theo dõi Báo cáo PH gom cả đợt (đặc tả mục 6). Người xem: Admin Monbay Vũ Thanh Hương. Hôm nay 04/01/2027.
   Nền = trang Công việc web hiện tại (khuôn nhac-viec 12/12: đầu trang · tab · lọc · nhóm · dòng Lớp | Việc | Chi tiết | Hạn · panel 58 %), tab Admin (congViecNhe.ts TAB_ADMIN),
   nút "+ Giao việc" (v39), nút Nhắc việc góc trái. Admin không có cột "Lớp của tôi". MỚI: dòng đợt, panel đợt ⇄ chi tiết lớp (cùng panel). */

const ttB = (o = {}) => thanhTren({ menu: ['Công việc', 'Học viên & Lớp', 'Test'], so: 4, chuong: o.chuong ?? 0, moChuong: o.moChuong });
const nutNv = () => `<button type="button" class="nv-nut" aria-label="Nhắc việc, 5 việc" title="Nhắc việc">${ic('i-nv')}<span class="nv-so">5</span></button>`;
const navDuoiB = () => `<nav class="w-nav-duoi"><span class="dang">${ic('i-ds')}Công việc <b>4</b></span><span>${ic('i-hv')}Học viên</span><span>${ic('i-test')}Test</span></nav>`;

/* ---------- đợt (một việc chung của các Admin chi nhánh) ---------- */
const DOT = {
  t12: { ten: 'Báo cáo tháng · Tháng 12', lop: 18, du: 13, han: '30/12/2026', thieu: ['MB FT 101', 'MB FT 105', 'MB PET 3', 'MB FT 108', 'MB KET 2'] },
  w3: { ten: 'Báo cáo tuần · W3 DEC', lop: 2, du: 1, han: '22/12/2026', thieu: ['MB FT 113'] },
  w3s: { ten: 'Báo cáo tuần · W3 DEC', lop: 1, du: 0, han: '08/01/2027', rieng: 1, thieu: ['MB FT 115'] },
  pg: { ten: 'Báo cáo Progress · W2 JAN', lop: 4, du: 1, han: '18/01/2027', thieu: ['MB FOU 21', 'MB FOU 22', 'MB Pre FOU 03'] },
  fn: { ten: 'Báo cáo Final · W4 DEC', lop: 3, du: 3, han: '26/12/2026', xongLuc: '28/12/2026' },
};
const hanDot = (d) => (d.xongLuc ? `<span class="w-han ok">✓ ${yy(d.xongLuc)}</span>`
  : `<span class="w-han ${mucHan(d.han)}">${mucHan(d.han) === 'qua' ? '● ' : mucHan(d.han) === 'nay' ? '○ ' : ''}${yy(d.han)}${d.rieng ? '<span class="doi-tu">hạn sửa riêng</span>' : ''}</span>`);
/* tối đa 3 mã lớp, nhiều hơn → "+k lớp" (chủ SP 16/12) */
const maLop = (ds) => ds.slice(0, 3).join(', ') + (ds.length > 3 ? ` <b class="them">+${ds.length - 3} lớp</b>` : '');
const ctDot = (d) => (d.xongLuc ? `<span class="w-ct"><span class="thieu">Đủ ${d.lop} / ${d.lop} lớp</span><span class="doi">tự xong</span></span>`
  : `<span class="w-ct"><span class="thieu">${d.lop - d.du} lớp thiếu</span><span class="doi">${maLop(d.thieu)}</span></span>`);
function dongDot(k, o = {}) {
  const d = DOT[k];
  const cls = `${o.chon === k ? ' chon' : ''}${d.xongLuc ? ' vua-xong' : ''}`;
  return o.the
    ? `<div class="w-the ad${cls}"><span class="w-lop">${d.lop} lớp</span><b>${d.ten}</b>${hanDot(d)}${ctDot(d)}</div>`
    : `<div class="w-dong ad${cls}"><span class="w-lop">${d.lop} lớp</span><b>${d.ten}</b>${ctDot(d)}${hanDot(d)}</div>`;
}
/* các dòng việc khác của Admin (nền, tab Tất cả) */
const VIEC_AD = {
  'Lịch thi': { n: 6, qua: 1, ds: [['MB FT 102', 'Xếp lịch MT3', '3 HV vắng · W1 JAN', '02/01/2027'], ['MB FOU 21', 'Xếp lịch Progress', 'Cả lớp · W2 JAN', '08/01/2027'], ['MB PET 3', 'Xếp lịch Checkpoint', 'Cả lớp · W3 JAN', '15/01/2027']] },
  'Điểm': { n: 9, qua: 2, ds: [['MB FT 101', 'Nhập điểm MT3', '2 HV · W1 JAN', '30/12/2026'], ['MB FT 105', 'Nhập điểm MT3', '4 HV · W1 JAN', '03/01/2027'], ['MB FOU 12', 'Nhập điểm Final', '6 HV · W4 DEC', '05/01/2027']] },
};
const dongViecAd = ([l, t, ct, h], the) => (the
  ? `<div class="w-the ad"><span class="w-lop">${l}</span><b>${t}</b><span class="w-han ${mucHan(h)}">${mucHan(h) === 'qua' ? '● ' : mucHan(h) === 'nay' ? '○ ' : ''}${yy(h)}</span><span class="w-ct">${ct}</span></div>`
  : `<div class="w-dong ad"><span class="w-lop">${l}</span><b>${t}</b><span class="w-ct">${ct}</span><span class="w-han ${mucHan(h)}">${mucHan(h) === 'qua' ? '● ' : mucHan(h) === 'nay' ? '○ ' : ''}${yy(h)}</span></div>`);
const TAB_AD = [['Tất cả', 28, 4], ['Điểm', 9, 2], ['Báo cáo PH', 4], ['Lịch thi', 6, 1], ['Hồ sơ', 5, 1], ['Vận hành', 4]];

/* trang Công việc của Admin. o: { tab ('Báo cáo PH' | 'Tất cả'), seg ('chua' | 'da'), chon, hep, dt } */
function trangCvAd(o = {}) {
  const tab = o.tab ?? 'Báo cáo PH', the = o.hep || o.dt;
  const tabs = TAB_AD.map(([t, n, d]) => `<span class="w-tab${t === tab ? ' dang' : ''}">${t} <b class="${d ? 'do' : ''}">${n}</b></span>`).join('');
  let ds;
  if (o.seg === 'da') ds = `<div class="w-nhom"><div class="w-nhom-dau">${ic('i-len')}<b>Báo cáo PH</b><span>1 việc · 30 ngày</span></div>${dongDot('fn', { the, chon: o.chon })}</div>`;
  else if (tab === 'Tất cả') ds = `<div class="w-nhom"><div class="w-nhom-dau">${ic('i-len')}<b>Báo cáo PH</b><span>4 việc</span></div>${dongDot('t12', { the })}${dongDot('w3', { the })}${dongDot('w3s', { the })}${dongDot('pg', { the })}</div>`
    + Object.entries(VIEC_AD).map(([t, g]) => `<div class="w-nhom"><div class="w-nhom-dau">${ic('i-len')}<b>${t}</b><span>${g.n} việc</span><span class="qua">${g.qua} quá hạn</span></div>${g.ds.map((r) => dongViecAd(r, the)).join('')}</div>`).join('');
  else ds = `<div class="w-nhom"><div class="w-nhom-dau">${ic('i-len')}<b>Báo cáo PH</b><span>4 việc</span></div>${dongDot('t12', { the, chon: o.chon })}${dongDot('w3', { the, chon: o.chon })}${dongDot('w3s', { the, chon: o.chon })}${dongDot('pg', { the, chon: o.chon })}</div>`;
  const seg = `<span class="w-seg"><span class="${o.seg === 'da' ? '' : 'dang'}">Chưa hoàn thành</span><span class="${o.seg === 'da' ? 'dang' : ''}">Đã hoàn thành</span><span>Tất cả</span></span>`;
  const hoi = `<span class="w-hoi" aria-label="Trợ giúp">?</span>`;
  if (o.dt) return `<main class="noi-dung w-cv">
    <div class="w-dau"><h1>Công việc</h1>${hoi}<button class="nut nut-chinh nut-nho w-task">+ Giao việc</button></div>
    <div class="w-dau2"><span class="w-dem"><b>28</b> việc đang làm<br><span class="qua"><b>4</b> quá hạn</span></span><span class="w-td">Đang theo dõi</span></div>
    <div class="w-tabs boc">${tabs}</div>
    <div class="w-loc"><span class="w-tim">${ic('i-tim')}Tìm HV, mã HV, lớp, tên việc</span><span class="w-chon">Lọc ${ic('i-xuong')}</span></div>${ds}</main>`;
  const dau = `<div class="w-dau"><h1>Công việc</h1>${hoi}<span class="w-dem"><b>28</b> việc đang làm · <span class="qua"><b>4</b> quá hạn</span></span><button class="nut nut-chinh nut-nho w-task">+ Giao việc</button></div>`;
  if (o.hep) return `<main class="noi-dung w-cv hep">${dau}<div class="w-tabs boc">${tabs}</div>${ds}</main>`;
  return `<main class="noi-dung w-cv">${dau}
    <div class="w-tabs">${tabs}<span class="w-td-l">${ic('i-mat')}Đang theo dõi</span></div>
    <div class="w-loc"><span class="w-tim">${ic('i-tim')}Tìm HV, mã HV, lớp, tên việc</span><span class="w-chon">Mọi lớp ${ic('i-xuong')}</span>${seg}</div>
    <div class="w-cot ad"><span>Lớp</span><span>${tab === 'Báo cáo PH' ? 'Việc' : 'HV'}</span><span>Chi tiết</span><span>Hạn</span></div>${ds}</main>`;
}

/* ---------- panel đợt: danh sách lớp (thiếu trước) ---------- */
/* lớp thiếu: [mã, GVCN, đủ, tổng phần, [[phần, người giữ, thiếu k HV, hạn GV]]] */
const LOP_THIEU = {
  t12: [
    ['MB FT 101', 'Trần Ngọc Hà', 3, 5, [['Nhận xét chung', 'Trần Ngọc Hà', 4, '30/12/2026'], ['S', 'Lê Minh Khoa', 2, '30/12/2026']]],
    ['MB FT 105', 'Lâm Quang Vinh', 4, 5, [['W', 'Ngô Bảo Nam', 1, '30/12/2026']]],
    ['MB PET 3', 'Võ Mỹ Duyên', 3, 4, [['Nhận xét chung', 'Võ Mỹ Duyên', 6, '30/12/2026']]],
    ['MB FT 108', 'Võ Mỹ Duyên', 4, 5, [['R', 'Phạm Thu Trang', 2, '30/12/2026']]],
    ['MB KET 2', 'Hồ Gia Huy', 3, 4, [['Nhận xét chung', 'Hồ Gia Huy', 5, '30/12/2026']]],
  ],
  w3s: [
    ['MB FT 115', 'Phạm Thu Trang', 3, 5, [['Nhận xét chung', 'Phạm Thu Trang', 9, '08/01/2027'], ['W', 'Trần Ngọc Hà', 9, '08/01/2027']]],
  ],
  w3: [
    ['MB FT 113', 'Lâm Quang Vinh', 4, 5, [['Nhận xét chung', 'Lâm Quang Vinh', 3, '20/12/2026']]],
  ],
  pg: [
    ['MB FOU 21', 'Phạm Thu Trang', 2, 5, [['W', 'Trần Ngọc Hà', 8, '16/01/2027'], ['S', 'Lê Minh Khoa', 8, '16/01/2027'], ['Nhận xét chung', 'Phạm Thu Trang', 8, '16/01/2027']]],
    ['MB FOU 22', 'Đinh Thị Hạnh', 4, 5, [['R', 'Lâm Quang Vinh', 3, '18/01/2027']]],
    ['MB Pre FOU 03', 'Ngô Bảo Nam', 3, 4, [['Nhận xét chung', 'Ngô Bảo Nam', 5, '16/01/2027']]],
  ],
};
const LOP_DU = {
  t12: [['MB FT 102', 'Lê Minh Khoa', 5], ['MB FT 103', 'Phan Mai Anh', 5], ['MB FT 104', 'Hồ Gia Huy', 5], ['MB FT 106', 'Trần Ngọc Hà', 5], ['MB FT 107', 'Lâm Quang Vinh', 5],
    ['MB FT 109', 'Ngô Bảo Nam', 5], ['MB FT 110', 'Phạm Thu Trang', 5], ['MB FT 111', 'Lê Minh Khoa', 5], ['MB FT 112', 'Trần Ngọc Hà', 5],
    ['MB KET 1', 'Võ Mỹ Duyên', 4], ['MB PET 1', 'Lâm Quang Vinh', 4], ['MB PET 2', 'Phạm Thu Trang', 4], ['MB PET 4', 'Ngô Bảo Nam', 4]],
  w3: [['MB FT 114', 'Hồ Gia Huy', 5]],
  w3s: [],
  pg: [['MB FOU 12', 'Lê Minh Khoa', 5]],
  fn: [['MB FOU 11', 'Trần Ngọc Hà', 5], ['MB Pre FOU 02', 'Ngô Bảo Nam', 4], ['MB FOU 14', 'Lâm Quang Vinh', 5]],
};
const vach = (a, b) => `<span class="vach-tien${a === b ? ' du' : ''}" role="img" aria-label="đủ ${a} trên ${b}"><i style="width:${Math.round((100 * a) / b)}%"></i></span>`;
const tinhQh = (h) => { const n = conNgay(h); return n < 0 ? `<span class="xau">quá ${-n} ngày</span>` : n <= 2 ? `<span class="gan">${n ? `còn ${n} ngày` : 'hôm nay'}</span>` : `<span>hạn ${yy(h)}</span>`; };
const lopThieu = ([ma, gvcn, du, tong, ds], chon) => `<button type="button" class="lop-d${chon ? ' re' : ''}" data-di="b3" aria-label="${ma} — xem chi tiết lớp">
  <span class="l1"><b>${ma}</b><span class="gvcn">GVCN ${gvcn}</span></span>
  <span class="du-ph">${vach(du, tong)}<span>đủ ${du} / ${tong} phần</span></span>
  <ul class="thieu-ds">${ds.map(([p, ai, k, h]) => `<li><span class="phan">${p}</span><span class="ai">${ai}</span><span class="em">thiếu ${k} HV</span><span class="qh">${tinhQh(h)}</span></li>`).join('')}</ul></button>`;
const lopDu = ([ma, gvcn, tong]) => `<button type="button" class="lop-d du" aria-label="${ma} — đủ, xem chi tiết lớp"><span class="l1"><b>${ma}</b><span class="gvcn">GVCN ${gvcn}</span></span><span class="du-ph">${vach(tong, tong)}<span>đủ ${tong} / ${tong} phần</span></span></button>`;
function panelDot(k, o = {}) {
  const d = DOT[k], thieu = LOP_THIEU[k] ?? [], du = LOP_DU[k] ?? [];
  const meta = `<span class="meta"><span>${d.lop} lớp</span><span>Monbay</span>${d.xongLuc ? `<span class="han ok">✓ xong ${yy(d.xongLuc)}</span>` : `<span>${han(d.han)}${d.rieng ? ' <span class="doi">(hạn sửa riêng)</span>' : ''}</span>`}</span>`;
  const tien = d.xongLuc
    ? `<div class="bao-xong" role="status">${ic('i-check')}<span><b>Đủ ${d.lop} / ${d.lop} lớp</b> · việc tự xong ${yy(d.xongLuc)}</span></div>`
    : `<div class="tien"><span class="lon">${d.du} / ${d.lop}<small>lớp đủ</small></span><span class="thieu-dem">· ${thieu.length} lớp thiếu</span></div>${vach(d.du, d.lop)}`;
  const khThieu = thieu.length ? `<div class="ds-lop"><div class="ds-lop-dau">Thiếu <span class="so">${thieu.length}</span></div>${thieu.map((l, i) => lopThieu(l, o.re && i === 0)).join('')}</div>` : '';
  const khDu = `<details class="ds-lop gap"${thieu.length ? '' : ' open'}><summary class="ds-lop-dau">Đủ <span class="so">${du.length}</span>${ic('i-xuong', 'ic mui')}</summary>${du.map(lopDu).join('')}</details>`;
  return `<aside class="pn pd" role="dialog" aria-label="${d.ten}">
    <div class="pn-dau">${o.dt ? `<button class="vuong quay" aria-label="Quay lại Công việc">${ic('i-lui')}</button>` : ''}<h2>${d.ten}</h2>${meta}<span class="goc">${o.dt ? '' : nutX()}</span></div>
    <div class="pn-than">${tien}${khThieu}${khDu}</div>
    <div class="pn-chan"><span class="tu">${d.xongLuc ? '' : `${ic('i-check')}Tự xong khi đủ ${d.lop} lớp`}</span><span class="phai"><button class="nut">Đóng</button></span></div></aside>`;
}

/* ---------- chi tiết lớp: CÙNG panel, phần × HV ---------- */
const PHAN_BC = [['Nhận xét chung', 'Trần Ngọc Hà', 'GVCN'], ['L', 'Phạm Thu Trang'], ['R', 'Phạm Thu Trang'], ['W', 'Trần Ngọc Hà'], ['S', 'Lê Minh Khoa']];
/* x = xong · n = nháp · c = chưa viết · k = không cần */
const EM = [
  ['Đỗ Hải Yến', 'xxxxx'], ['Hoàng Tuấn Kiệt', 'nxxxc'], ['Lê Minh Phúc', 'xxxxx'], ['Lương Gia Bảo', 'cxxxx'], ['Nguyễn Gia Bảo', 'xxxxc'],
  ['Phạm Khánh Linh', 'nxxxx'], ['Tô Ngọc Hân', 'xxxxx'], ['Vũ Minh Thư', 'cxxxx'], ['Đặng Quang Huy', 'xxxxx'], ['Quách Thành Nam', 'kkkkk', 'chuyển lớp 20/12'],
];
const TT_O = { x: ['xong', 'i-check', 'Xong'], n: ['nhap', 'i-but', 'Nháp'], c: ['chua', 'i-x', 'Chưa viết'], k: ['ko', '', 'Không cần'] };
const oTt = (c) => { const [cls, i, t] = TT_O[c]; return `<span class="tt-o ${cls}">${i ? ic(i) : ''}${t}</span>`; };
function panelLop(o = {}) {
  const dau = `<div class="pn-dau"><button type="button" class="quay-chu" data-di="${o.dt ? 'mb2' : 'b2'}">${ic('i-lui')}Báo cáo tháng · Tháng 12</button><span class="gach-dd" aria-hidden="true">/</span><h2>MB FT 101</h2>
    <span class="meta"><span>GVCN Trần Ngọc Hà</span><span>đủ 3 / 5 phần</span></span><span class="goc">${o.dt ? '' : nutX()}</span></div>`;
  let than;
  if (o.dt) {
    than = PHAN_BC.map(([p, ai, vai], j) => {
      const xong = EM.filter((e) => e[1][j] === 'x').length, can = EM.filter((e) => e[1][j] !== 'k').length;
      const con = EM.filter((e) => e[1][j] === 'n' || e[1][j] === 'c');
      return `<div class="phan-k"><div class="pk-dau"><b>${p}</b><span class="dem ${xong === can ? 'tot' : ''}">${xong} / ${can}</span><span class="p2">${ai}${vai ? ` · ${vai}` : ''} · hạn 30/12/26${con.length ? ` · <span class="xau">quá 5 ngày</span>` : ''}</span></div>
        ${con.map((e) => `<div class="pk-em"><span>${e[0]}</span>${oTt(e[1][j])}</div>`).join('')}${xong === can ? `<div class="pk-em"><span class="tt-o xong">${ic('i-check')}Đủ ${can} HV</span></div>` : ''}</div>`;
    }).join('');
  } else {
    const dem = PHAN_BC.map((_, j) => `${EM.filter((e) => e[1][j] === 'x').length} / ${EM.filter((e) => e[1][j] !== 'k').length}`);
    than = `<table class="mt"><colgroup><col style="width:190px"><col span="5"></colgroup>
      <thead><tr><th>Học viên <span class="ai">10 HV · 1 không cần</span></th>${PHAN_BC.map(([p, ai, vai]) => `<th><b>${p}</b><span class="ai">${ai}</span><span class="han">${vai ? `${vai} · ` : ''}${han('30/12/2026')}</span></th>`).join('')}</tr></thead>
      <tbody>${EM.map(([ten, s, ly]) => `<tr><td>${ten}${ly ? `<small>${ly}</small>` : ''}</td>${[...s].map((c) => `<td>${oTt(c)}</td>`).join('')}</tr>`).join('')}</tbody>
      <tfoot><tr><td>Xong</td>${dem.map((x) => `<td>${x}</td>`).join('')}</tr></tfoot></table>`;
  }
  return `<aside class="pn pd" role="dialog" aria-label="Báo cáo tháng · Tháng 12 · MB FT 101">${dau}<div class="pn-than">${than}</div>
    <div class="pn-chan"><span class="phai"><a class="nut" href="#">Mở tab Báo cáo ${ic('i-chev')}</a></span></div></aside>`;
}

MK.push(
  { id: 'b1', p: 'b', n: '1440', t: 'B1 · Tab Báo cáo PH — dòng đợt', k: () => ttB() + trangCvAd() + nutNv(), g: `<p><b>Một việc mỗi đợt một chi nhánh</b> (việc chung các Admin Monbay — ai mở cũng cùng tiến độ).</p>
    <ul><li>Cột: <b>Lớp</b> = số lớp của đợt · <b>Việc</b> = tên đợt · <b>Chi tiết</b> = "n lớp thiếu" + tối đa 3 mã lớp, nhiều hơn thì "+k lớp" · <b>Hạn</b>.</li>
    <li><b>Việc theo dõi</b> (chủ SP 16/12): không tick, không hạn riêng — hạn = <b>hạn chung của đợt</b>. Qua hạn còn thiếu → hạn đỏ, nhưng <b>không tính</b> vào "n quá hạn" đầu trang của Admin (4 quá hạn = Điểm + Lịch thi + Hồ sơ).</li>
    <li>Mỗi dòng = một đợt + một hạn: lớp có hạn sửa riêng → dòng riêng.</li>
    <li>"Báo cáo tháng · Tháng 12": FT + KET / PET cùng hạn ngày 30 → <b>30/12/26</b> (18 lớp, 5 lớp thiếu → hiện 3 mã + "+2 lớp"). Qua hạn → đỏ.</li>
    <li>"Báo cáo tuần · W3 DEC": đợt QL thêm cho <b>vài lớp FT đặc biệt</b> (chủ SP 16/12 — báo cáo FT là tháng / tuần), 2 lớp hạn chung 22/12/26, 1 lớp thiếu (đỏ).</li>
    <li>Dòng thứ hai "Báo cáo tuần · W3 DEC · 1 lớp": lớp MB FT 115 QL <b>sửa hạn riêng</b> 08/01/27 → tách thành dòng riêng, ghi nhỏ "hạn sửa riêng".</li>
    <li>"Báo cáo Progress · W2 JAN": lớp thường gom theo <b>tuần hạn</b>; hạn dòng = ngày muộn nhất trong nhóm (18/01/27); chưa tới hạn.</li>
    <li>Báo cáo Final W4 DEC đã đủ → tự xong, nằm ở "Đã hoàn thành" (B5).</li>
    </ul>` },
  { id: 'b2', p: 'b', n: '1440', t: 'B2 · Panel đợt — danh sách lớp', k: () => ttB() + trangCvAd({ hep: 1, chon: 't12' }) + panelDot('t12', { re: 1 }) + nutNv(), g: `<p>Bấm dòng đợt → panel 58 % (như mọi việc). Đầu: tên đợt · số lớp · chi nhánh · <b>một hạn</b> (hạn chung của đợt; không còn "Hạn GV" trùng).</p>
    <ul><li>Dải tiến độ: <b>13 / 18 lớp đủ · 5 lớp thiếu</b> + thanh.</li><li><b>Thiếu</b> trước: mã lớp · GVCN · thanh "đủ n / m phần" · từng phần thiếu (Nhận xét chung, kỹ năng) · người giữ · thiếu k HV · quá n ngày (so hạn chung).</li>
    <li><b>Đủ</b> sau, <b>gập sẵn</b> thành một dòng "Đủ 13 ▾" (bấm mở); đợt đã đủ hết thì mở sẵn.</li><li>Bấm cả dòng lớp (rê = nền xanh) → B3, cùng panel.</li>
    <li>Không có nút Hoàn thành: việc <b>tự xong</b> khi mọi lớp đủ (cùng hàm "đủ" của tab Báo cáo); lớp đủ lại thiếu thì mở lại.</li></ul>` },
  { id: 'b3', p: 'b', n: '1440', t: 'B3 · Bấm lớp → chi tiết lớp (cùng panel)', k: () => ttB() + trangCvAd({ hep: 1, chon: 't12' }) + panelLop() + nutNv(), g: `<p>Nội dung panel đổi sang chi tiết lớp — <b>không chuyển trang, không panel lồng panel</b>.</p>
    <ul><li>Đầu: "‹ Báo cáo tháng · Tháng 12" (quay lại đúng vị trí cuộn) / MB FT 101 · GVCN · đủ 3 / 5 phần.</li>
    <li>Bảng HV × phần; đầu cột = phần · người giữ · hạn. Ô: ✓ Xong · ✎ Nháp · ✕ Chưa viết · Không cần (em chuyển đi / huỷ) — chữ + dấu, không chỉ màu.</li>
    <li>Hàng chân: số xong / số cần của từng phần.</li><li>"Mở tab Báo cáo ›" = đổi trang, khi Admin cần viết / xuất.</li></ul>` },
  { id: 'b4', p: 'b', n: '1440', t: 'B4 · Đợt đang mở (chưa tới hạn)', k: () => ttB() + trangCvAd({ hep: 1, chon: 'pg' }) + panelDot('pg') + nutNv(), g: '<p>Lớp thường gom theo tuần hạn W2 JAN. Hạn dòng = ngày muộn nhất trong nhóm (18/01/27); phần thiếu chưa tới hạn ghi "hạn 16/01/27" / "hạn 18/01/27", không đỏ.</p>' },
  { id: 'b5', p: 'b', n: '1440', t: 'B5 · Đủ hết — tự xong', k: () => ttB() + trangCvAd({ hep: 1, seg: 'da', chon: 'fn' }) + panelDot('fn') + nutNv(), g: '<p>Lọc "Đã hoàn thành": đợt Final W4 DEC đủ 3 / 3 lớp, tự xong 28/12. Panel báo xong + danh sách lớp (đều đủ). Khi tự xong gửi MỘT tin "Báo cáo Final · W4 DEC: đủ 3 / 3 lớp" (C2, mục Trước đó).</p>' },
  { id: 'b6', p: 'b', n: '1440', t: 'B6 · Tin chuông buổi sáng', k: () => ttB({ moChuong: 1 }) + trangCvAd() + hopChuong40() + nutNv(), g: `<p>Mỗi sáng (lượt đêm sẵn có) <b>một tin một đợt</b> cho mỗi Admin khi đợt còn thiếu sau hạn: "Báo cáo tháng · Tháng 12: 5 lớp chưa đủ" + tối đa 3 mã lớp, "+2 lớp". Gộp, không đẩy push. Bấm tin → mở panel đợt (B2).</p>
    <p>Tin rời "lớp X đủ" <b>bỏ</b> — tiến độ đã ở trong việc. Đợt tự xong → một tin "đủ n / n lớp".</p>` },
  { id: 'b7', p: 'b', n: '1440', t: 'B7 · Tab Tất cả', k: () => ttB() + trangCvAd({ tab: 'Tất cả' }) + nutNv(), g: '<p>Tab Tất cả xếp mọi loại; nhóm Báo cáo PH có 4 dòng đợt như tab riêng.</p>' },
  { id: 'mb1', p: 'b', n: '375', t: 'b375-1 · Tab Báo cáo PH', k: () => thanhTrenDt() + trangCvAd({ dt: 1 }) + navDuoiB(), g: '<p>Dòng dạng thẻ: số lớp | tên đợt · hạn / n lớp thiếu + tối đa 3 mã lớp.</p>' },
  { id: 'mb2', p: 'b', n: '375', t: 'b375-2 · Panel đợt', k: () => thanhTrenDt() + panelDot('t12', { dt: 1 }), g: '<p>Toàn màn; mỗi phần thiếu 2 dòng (phần · quá hạn / người giữ). Bấm lớp → b375-3.</p>' },
  { id: 'mb3', p: 'b', n: '375', t: 'b375-3 · Chi tiết lớp theo phần', k: () => thanhTrenDt() + panelLop({ dt: 1 }), g: '<p>375 không đủ chỗ cho bảng 5 cột → mỗi phần một khối: phần · xong / cần · người giữ · hạn; chỉ liệt kê HV chưa xong (Nháp / Chưa viết). Phần đủ ghi "✓ Đủ n HV".</p>' },
);
