/* v40-a · BẢNG VẬN HÀNH (Phân tích) — đặc tả mục 5. Nền = v32 đã lên web (BangVanHanh.tsx): giữ đầu trang, hàng lọc, ▸ tách vai, xếp ở tiêu đề (N123),
   hàng chân Chưa có người giữ, ⓘ Cách tính ở đầu thẻ, panel số 720. ĐỔI: dải 3 số + cột 5 nhóm việc + Chưa làm · Quá hạn · % quá hạn. Người xem: Head Nguyễn Khánh Vy. */

const NHOM = ['Chấm bài', 'Case & phương án', 'Ý thức & phối hợp', 'Hồ sơ & lộ trình', 'Vận hành']; // NHOM_VIEC (shared/domain/tongQuan.ts)
const KHUNG_A = 'W1 DEC – W1 JAN';
/* mỗi vai: n = [chưa làm, trong đó quá hạn] × 5 nhóm (theo khung: hạn trong khung chưa xong + quá hạn từ trước khung còn mở) · den = việc tới hạn trong khung · muon = làm muộn · qhk = đang quá hạn (hạn trong khung) */
const NG = [
  { id: 'khoa', ten: 'Lê Minh Khoa', gv: 1, vai: { GV: { n: [[6, 2], [3, 1], [0, 0], [1, 0], [0, 0]], den: 24, muon: 4, qhk: 3 }, GVCN: { n: [[0, 0], [2, 1], [4, 1], [1, 0], [2, 1]], den: 12, muon: 3, qhk: 2 } } },
  { id: 'ha', ten: 'Trần Ngọc Hà', gv: 1, vai: { GV: { n: [[4, 1], [1, 0], [0, 0], [0, 0], [1, 1]], den: 20, muon: 2, qhk: 2 }, GVCN: { n: [[0, 0], [1, 0], [3, 1], [0, 0], [1, 1]], den: 9, muon: 2, qhk: 2 } } },
  { id: 'mai', ten: 'Phan Mai Anh', vai: { TVV: { n: [[0, 0], [0, 0], [5, 2], [2, 1], [0, 0]], den: 14, muon: 4, qhk: 3 } } },
  { id: 'hanh', ten: 'Đinh Thị Hạnh', vai: { BPXL: { n: [[0, 0], [2, 1], [1, 0], [0, 0], [0, 0]], den: 8, muon: 2, qhk: 1 } } },
  { id: 'vinh', ten: 'Lâm Quang Vinh', gv: 1, vai: { GV: { n: [[2, 0], [0, 0], [0, 0], [0, 0], [1, 0]], den: 18, muon: 1, qhk: 0 }, GVCN: { n: [[0, 0], [0, 0], [1, 0], [0, 0], [1, 0]], den: 6, muon: 0, qhk: 0 } } },
  { id: 'nam', ten: 'Ngô Bảo Nam', gv: 1, vai: { GV: { n: [[5, 1], [0, 0], [0, 0], [0, 0], [1, 1]], den: 15, muon: 1, qhk: 2 } } },
  { id: 'vy', ten: 'Nguyễn Khánh Vy', vai: { Head: { n: [[0, 0], [1, 1], [0, 0], [0, 0], [2, 0]], den: 7, muon: 1, qhk: 1 } } },
  { id: 'thao', ten: 'Bùi Thu Thảo', vai: { CX: { n: [[0, 0], [0, 0], [1, 0], [0, 0], [0, 0]], den: 4, muon: 0, qhk: 0 } } },
  { id: 'huy', ten: 'Hồ Gia Huy', vai: { TVV: { n: [[0, 0], [0, 0], [2, 0], [1, 0], [0, 0]], den: 10, muon: 1, qhk: 0 } } },
  { id: 'duyen', ten: 'Võ Mỹ Duyên', gv: 1, vai: { GV: { n: [[1, 0], [0, 0], [0, 0], [0, 0], [0, 0]], den: 12, muon: 0, qhk: 0 } } },
  { id: 'duc', ten: 'Tạ Minh Đức', vai: { 'GĐCN': { n: [[0, 0], [0, 0], [0, 0], [0, 0], [0, 0]], den: 0, muon: 0, qhk: 0 } } },
  { id: 'trang', ten: 'Phạm Thu Trang', gv: 1, vai: { GV: { n: [[3, 0], [0, 0], [0, 0], [0, 0], [0, 0]], den: 14, muon: 0, qhk: 0 } } },
];
const CHUA_GIU = { n: [[2, 2], [0, 0], [0, 0], [0, 0], [0, 0]] }; // bài chưa có GV chấm

function hangA(p, loc) {
  const vs = Object.entries(p.vai).filter(([v]) => !loc || v === loc);
  if (!vs.length) return null;
  const n = NHOM.map((_, i) => vs.reduce((a, [, x]) => [a[0] + x.n[i][0], a[1] + x.n[i][1]], [0, 0]));
  const s = (k) => vs.reduce((a, [, x]) => a + x[k], 0);
  const chua = n.reduce((a, x) => a + x[0], 0), qh = n.reduce((a, x) => a + x[1], 0);
  return { ...p, n, chua, qh, den: s('den'), tre: s('muon') + s('qhk'), muon: s('muon'), vaiDs: vs.map(([v]) => v) };
}
const khoaTen = (t) => t.split(' ').reverse().join(' ');
const theoTen = (a, b) => khoaTen(a.ten).localeCompare(khoaTen(b.ten), 'vi');
const ptQ = (h) => (h.den ? h.tre / h.den : -1);
function bangA(loc, xep) {
  const ds = NG.map((p) => hangA(p, loc)).filter(Boolean);
  if (!xep || xep.k === 'ten') return ds.sort((a, b) => (xep?.huong === 'giam' ? -1 : 1) * theoTen(a, b));
  const g = { chua: (h) => h.chua, qh: (h) => h.qh, pt: ptQ, ...Object.fromEntries(NHOM.map((_, i) => [`n${i}`, (h) => h.n[i][0]])) }[xep.k];
  const d = xep.huong === 'tang' ? 1 : -1;
  return ds.sort((a, b) => d * (g(a) - g(b)) || theoTen(a, b));
}
const pt = (a, b) => (b ? `${Math.round((100 * a) / b)} %` : '—');
const nutI = (mo = false) => `<button type="button" class="nut-i ${mo ? 'mo' : ''}" aria-label="Cách tính" aria-expanded="${mo}">${ic('i-i')}</button>`;

/* ô số: "6 (2)" — chưa làm (xanh, bấm được) + quá hạn đỏ trong ngoặc; 0 mờ không bấm */
const oNhom = ([c, q], nhan, mo = false, di = '') => (c
  ? `<button type="button" class="so-b ${mo ? 'mo' : ''}" aria-haspopup="dialog" aria-label="${nhan}: ${c} chưa làm${q ? `, ${q} quá hạn` : ''}"${di ? ` data-di="${di}"` : ''}>${c}${q ? `<span class="qh">(${q})</span>` : ''}</button>`
  : '<span class="so-0">0</span>');
const oSo = (n, { do: d = false, mo = false, lon = false, nhan = '', di = '' } = {}) => (n
  ? `<button type="button" class="so-b ${d ? 'do' : ''} ${mo ? 'mo' : ''} ${lon ? 'lon' : ''}" aria-haspopup="dialog" aria-label="${nhan}"${di ? ` data-di="${di}"` : ''}>${n}</button>`
  : `<span class="so-0 ${lon ? 'lon' : ''}">0</span>`);

const ttA = (dt) => (dt ? thanhTrenDt({ chuong: 2 })
  : thanhTren({ menu: ['Tổng quan', 'Học viên & Lớp', 'Test', 'Công việc', 'Phân tích', 'Tutor'], dang: 'Phân tích', so: 7, chuong: 2, ten: 'Nguyễn Khánh Vy' }));
const dauTrangA = () => `<div class="dau-trang"><h1>Phân tích</h1><span class="dem">Dữ liệu đến 04/01/2027</span><span class="phai"><span class="o-chon">Monbay</span></span></div>
  <div class="tabs" role="tablist">${['Chi nhánh', 'Thi thật', 'SOS', 'Giáo viên', 'Ý thức', 'Bảng vận hành'].map((t) => `<button type="button" class="tab" role="tab" aria-selected="${t === 'Bảng vận hành'}">${t}</button>`).join('')}</div>`;
function hangLocA(o, dt) {
  const doanTg = `<span class="doan" role="group" aria-label="Thời gian"><button type="button" aria-pressed="false">Toàn bộ</button><button type="button" class="on" aria-pressed="true">Chọn khoảng tuần</button></span>`;
  const khoang = `<span class="o-tuan" role="group" aria-label="Khoảng tuần"><span class="o">W1 DEC<span class="vuong">${ic('i-lich')}</span></span><span class="mui" aria-hidden="true">→</span><span class="o">W1 JAN<span class="vuong">${ic('i-lich')}</span></span></span>`;
  const vai = `<span class="chon-vai"><button type="button" class="o-chon" aria-haspopup="listbox" aria-label="Vai">${o.vai || 'Mọi vai'}</button></span>`;
  if (dt) return `<div class="loc">${doanTg}${khoang}${vai}<button type="button" class="vuong xuat" aria-label="Xuất Excel">${ic('i-xuat')}</button></div>`;
  return `<div class="loc">
    <span class="doan tat" aria-disabled="true" aria-label="Chương trình — không áp dụng cho Bảng vận hành"><button type="button" disabled>Fast Track</button><button type="button" disabled>Lớp thường</button></span>
    ${doanTg}${khoang}<span class="o-chon tat" aria-disabled="true" style="width:150px">Mọi lớp</span>${vai}<span class="o-tim">${ic('i-tim')}Tìm người…</span>
    <span class="phai"><button type="button" class="nut">Xuất Excel</button></span></div>`;
}
function kpiA(ds, o) {
  const cg = o.vai ? 0 : 2;
  const chua = ds.reduce((a, h) => a + h.chua, 0) + cg, qh = ds.reduce((a, h) => a + h.qh, 0) + cg;
  const den = ds.reduce((a, h) => a + h.den, 0), tre = ds.reduce((a, h) => a + h.tre, 0), muon = ds.reduce((a, h) => a + h.muon, 0);
  return `<div class="kpi">
    <div class="o-kpi"><span class="ten"><b>Chưa làm</b> · trong khung</span><span class="gt">${oSo(chua, { lon: true, nhan: `${chua} việc chưa làm — xem theo người`, di: 'a4' })}<small>việc</small></span><span class="phu-chu">${ds.filter((h) => h.chua).length} người${cg ? ` · ${cg} chưa có người giữ` : ''}</span></div>
    <div class="o-kpi"><span class="ten"><b>Quá hạn</b> · trong khung</span><span class="gt">${oSo(qh, { do: true, lon: true, mo: o.pn === 'qh', nhan: `${qh} việc quá hạn — xem theo người`, di: 'a4' })}<small>việc</small></span><span class="phu-chu">${ds.filter((h) => h.qh).length} người</span></div>
    <div class="o-kpi"><span class="ten"><b>% quá hạn</b> · trong khung</span><span class="gt">${pt(tre, den)}</span><span class="phu-chu">${tre} / ${den} việc tới hạn · ${muon} làm muộn</span></div></div>`;
}
const COT_A = [
  { k: 'ten', t: 'Người', w: 220 }, { k: 'vai', t: 'Vai', w: 116 },
  ...NHOM.map((t, i) => ({ k: `n${i}`, t })), { k: 'chua', t: 'Chưa làm' }, { k: 'qh', t: 'Quá hạn' }, { k: 'pt', t: '% quá hạn', s: 'trễ / tới hạn' },
];
function oDongA(h, c, o, con) {
  const ten = h.ten + (con ? ` · ${con}` : '');
  if (c.k === 'ten') {
    if (con) return '<td></td>';
    const nhieu = Object.keys(h.vai).length > 1 && !o.vai;
    const daMo = (o.tach || []).includes(h.id);
    return `<td class="ten"><span class="cum-ten">${nhieu ? `<button type="button" class="nut-mo" aria-expanded="${daMo}" aria-label="${h.ten} — tách ${h.vaiDs.length} vai">${ic('i-chev', `chev" style="${daMo ? 'transform:rotate(90deg)' : ''}`)}</button>` : '<span class="cho-mo"></span>'}${h.gv ? `<a href="#" class="ten-hs">${h.ten}</a>` : `<b class="ten-hs">${h.ten}</b>`}</span></td>`;
  }
  if (c.k === 'vai') return `<td class="trai vai">${con ? `<span class="nhan-con">${con}</span>` : h.vaiDs.join(' · ')}</td>`;
  if (c.k.startsWith('n')) { const i = +c.k[1]; return `<td class="${i === 0 ? 'vach' : ''}">${oNhom(h.n[i], `${ten} · ${NHOM[i]}`, o.mo === `${h.id}:${c.k}`, h.id === 'khoa' && !con ? 'a3' : '')}</td>`; }
  if (c.k === 'chua') return `<td class="vach">${oSo(h.chua, { nhan: `${ten}: ${h.chua} việc chưa làm` })}</td>`;
  if (c.k === 'qh') return `<td>${oSo(h.qh, { do: true, nhan: `${ten}: ${h.qh} việc quá hạn` })}</td>`;
  if (c.k === 'pt') return `<td>${h.den ? `<span class="pt-o">${pt(h.tre, h.den)}<small>${h.tre}/${h.den}</small></span>` : '<span class="gach">—</span>'}</td>`;
  return '<td></td>';
}
function nutXepA(c, nhan, phu, xep) {
  const dang = xep.k === c.k, dau = dang ? (xep.huong === 'tang' ? '▲' : '▼') : '';
  return `<button type="button" class="nut-xep ${dang ? 'dang' : ''}" aria-label="Xếp theo ${c.t}${dang ? (xep.huong === 'tang' ? ', đang tăng dần' : ', đang giảm dần') : ''}"><span>${nhan}${dau ? `<span class="dau-xep" aria-hidden="true">${dau}</span>` : ''}</span>${phu ? `<small>${phu}</small>` : ''}</button>`;
}
function bangVhA(o, dt) {
  const xep = o.xep || { k: 'ten', huong: 'tang' };
  const ds = bangA(o.vai, xep);
  const dau = `<div class="the-dau"><h2>Bảng vận hành</h2><span class="phu-chu">${ds.length} người</span>${nutI(!!o.hop)}</div>${o.hop ? hopCachTinhA() : ''}`;
  if (dt) return `<section class="the">${dau}<div class="o3-dau">${[['chua', 'Chưa làm', 'trong khung'], ['qh', 'Quá hạn', 'trong khung'], ['pt', '% quá hạn', 'trong khung']].map(([k, t, s]) => nutXepA({ k, t }, t, s, xep)).join('')}</div>${ds.map((h) => theDongA(h)).join('')}${o.vai ? '' : theChuaGiu()}</section>`;
  const sortAttr = (c) => (xep.k === c.k ? ` aria-sort="${xep.huong === 'tang' ? 'ascending' : 'descending'}"` : '');
  const cols = `<colgroup>${COT_A.map((c) => `<col${c.w ? ` style="width:${c.w}px"` : ''}>`).join('')}</colgroup>`;
  const th = `<thead><tr class="nhom-cot"><th rowspan="2"${sortAttr(COT_A[0])}>${nutXepA(COT_A[0], 'Người', '', xep)}</th><th rowspan="2" class="trai">Vai</th>
      <th class="gom vach" colspan="5">Chưa làm <small>(quá hạn)</small></th><th class="gom vach" colspan="3">Trong khung</th></tr>
    <tr>${COT_A.slice(2).map((c) => `<th class="${c.k === 'n0' || c.k === 'chua' ? 'vach' : ''}"${sortAttr(c)}>${nutXepA(c, c.t, c.s, xep)}</th>`).join('')}</tr></thead>`;
  const tb = ds.map((h) => {
    const r = `<tr>${COT_A.map((c) => oDongA(h, c, o)).join('')}</tr>`;
    if (!(o.tach || []).includes(h.id)) return r;
    return r + Object.keys(h.vai).map((v) => `<tr class="hang-con">${COT_A.map((c) => oDongA(hangA(h, v), c, o, v)).join('')}</tr>`).join('');
  }).join('');
  const chan = o.vai ? '' : `<tfoot><tr><td class="ten"><span class="cum-ten"><span class="cho-mo"></span><span>Chưa có người giữ<small>chưa phân công — Head giao người</small></span></span></td><td></td>
    ${CHUA_GIU.n.map((x, i) => `<td class="${i === 0 ? 'vach' : ''}">${oNhom(x, `Chưa có người giữ · ${NHOM[i]}`)}</td>`).join('')}<td class="vach">${oSo(2, { nhan: '2 việc chưa có người giữ' })}</td><td>${oSo(2, { do: true, nhan: '2 việc quá hạn chưa có người giữ' })}</td><td><span class="gach">—</span></td></tr></tfoot>`;
  return `<section class="the">${dau}<table class="bc" aria-label="Bảng vận hành — mỗi người một dòng">${cols}${th}<tbody>${tb}</tbody>${chan}</table></section>`;
}
function theDongA(h) {
  const nh = h.n.map((x, i) => (x[0] ? `<span>${NHOM[i].split(' &')[0]} ${oNhom(x, `${h.ten} · ${NHOM[i]}`, false, h.id === 'khoa' ? 'ma2' : '')}</span>` : '')).join('');
  return `<div class="the-dong"><div class="d1">${h.gv ? `<a href="#" class="ten-hs">${h.ten}</a>` : `<b class="ten-hs">${h.ten}</b>`}<span class="vai">${h.vaiDs.join(' · ')}</span></div>
    <div class="o3"><span>${oSo(h.chua, { nhan: `${h.ten}: ${h.chua} chưa làm` })}</span><span>${oSo(h.qh, { do: true, nhan: `${h.ten}: ${h.qh} quá hạn` })}</span><span>${h.den ? `<span class="pt-o">${pt(h.tre, h.den)}</span>` : '<span class="gach">—</span>'}</span></div>
    ${nh ? `<div class="d-nhom">${nh}</div>` : ''}</div>`;
}
const theChuaGiu = () => `<div class="the-dong chan"><div class="d1">Chưa có người giữ</div><div class="o3"><span>${oSo(2, { nhan: '2 chưa làm' })}</span><span>${oSo(2, { do: true, nhan: '2 quá hạn' })}</span><span><span class="gach">—</span></span></div><div class="d-nhom"><span>Chấm bài ${oNhom([2, 2], 'Chưa có người giữ · Chấm bài')}</span></div></div>`;
function hopCachTinhA() {
  return `<div class="hop" role="dialog" aria-label="Cách tính Bảng vận hành"><h4>Cách tính</h4><dl>
    <dt>Tính cho ai</dt><dd>Người đang giữ việc, theo vai người đó giữ việc.</dd>
    <dt>Năm nhóm</dt><dd>Như các tab Công việc. Báo cáo PH tính ở Vận hành.</dd>
    <dt>Chưa làm</dt><dd>Việc hạn trong khung chưa xong + việc quá hạn từ trước khung còn mở. Số đỏ trong ngoặc = đã qua hạn.</dd>
    <dt>Quá hạn</dt><dd>Phần đã qua hạn của số Chưa làm.</dd>
    <dt>% quá hạn</dt><dd>(Làm muộn + đang quá hạn) ÷ việc tới hạn trong khung. Không có việc tới hạn: —.</dd>
    <dt>Không tính</dt><dd>Em vắng, việc huỷ, em nghỉ trước hạn.</dd></dl></div>`;
}

/* ---------- panel ---------- */
const tenVc = (v, mt) => `<a href="#" class="vc">${v}${mt ? `<span class="mt">· ${mt}</span>` : ''} ›</a>`;
const hvO = (hv, lop) => (hv ? `<a href="#" class="hv">${hv}</a><small>${lop}</small>` : `<span class="dim">Cả lớp</span><small>${lop}</small>`);
const tinhO = (d) => { const n = conNgay(d); return n < 0 ? `<span class="xau so">quá ${-n} ngày</span>` : n <= 2 ? `<span class="gan so">${n ? `còn ${n} ngày` : 'hôm nay'}</span>` : `<span class="dim so">còn ${n} ngày</span>`; };
/* việc Case & phương án đang chưa làm của Lê Minh Khoa (GV 3 + GVCN 2 = 5, quá hạn 2) */
const VIEC_CASE = [
  ['GV', 'Mô tả Case', 'S', 'Kiều Thảo Nhi', 'MB FT 105', '30/12/2026'],
  ['GVCN', 'Thực hiện xử lý', '', 'Lý Thanh Tâm', 'MB FT 102', '02/01/2027'],
  ['GV', 'Ghi Phương án', 'W', 'Đặng Quốc Bảo', 'MB FT 102', '05/01/2027'],
  ['GVCN', 'Xác nhận Case', '', 'Tạ Thu Quỳnh', 'MB FT 102', '06/01/2027'],
  ['GV', 'Ghi kết quả PA', 'S', 'Ngô Bảo Châu', 'MB FT 105', '11/01/2027'],
];
function panelNhom(dt) {
  const tabs = [['chua', 'Chưa làm', 5], ['qh', 'Quá hạn', 2], ['tre', 'Trễ', 3], ['xong', 'Đã xong', 9]];
  const loc = `<div class="pn-loc"><span>Nhóm</span><span class="o-chon">Case &amp; phương án</span></div>`;
  const than = dt
    ? VIEC_CASE.map(([vai, v, ky, hv, lop, h], i) => `<div class="dv ${i === 0 ? 'dau-nhom' : ''}">${tenVc(v, ky)}<span class="tre">${tinhO(h)}</span><span class="d2"><a href="#">${hv}</a> · ${lop}</span><span class="d3">${vai} · hạn ${yy(h)}</span></div>`).join('')
    : `<table class="bs"><colgroup><col style="width:230px"><col style="width:190px"><col style="width:90px"><col></colgroup><thead><tr><th>Việc</th><th>Học viên · lớp</th><th>Hạn</th><th class="p">Tình trạng</th></tr></thead><tbody>${
      VIEC_CASE.map(([vai, v, ky, hv, lop, h]) => `<tr><td>${tenVc(v, ky)}<small>${vai}</small></td><td>${hvO(hv, lop)}</td><td class="ngay">${yy(h)}</td><td class="p">${tinhO(h)}</td></tr>`).join('')}</tbody></table>`;
  return `<aside class="pn" role="dialog" aria-label="Việc của Lê Minh Khoa">
    <div class="so-dau"><h2><a href="#">Lê Minh Khoa</a></h2><span class="phu-dong"><span class="tong">GV · GVCN</span><span class="pv">${KHUNG_A} · Monbay</span></span><span class="goc">${nutX()}</span></div>
    <div class="tabs" role="tablist">${tabs.map(([k, t, n]) => `<button type="button" class="tab" role="tab" aria-selected="${k === 'chua'}">${t} <span class="bd ${k === 'qh' ? 'do' : ''}">${n}</span></button>`).join('')}</div>
    ${loc}<div class="pn-than" style="position:relative">${than}</div></aside>`;
}
/* Quá hạn cả chi nhánh (bấm số ở dải): nhóm theo người, nhiều nhất trước (khuôn panel v32) */
const QH_CN = [
  ['Lê Minh Khoa', 'GV', 'Chấm R', 'Progress', 'Phạm Khánh Linh', 'MB FOU 21', '21/12/2026'],
  ['Lê Minh Khoa', 'GV', 'Chấm L', 'MT3', 'Bùi Thảo Vy', 'MB FT 105', '28/12/2026'],
  ['Lê Minh Khoa', 'GV', 'Mô tả Case', 'S', 'Kiều Thảo Nhi', 'MB FT 105', '30/12/2026'],
  ['Lê Minh Khoa', 'GVCN', 'Báo cáo tháng · Tháng 12', 'S', '', 'MB FT 101', '30/12/2026'],
  ['Lê Minh Khoa', 'GVCN', 'Thực hiện xử lý', '', 'Lý Thanh Tâm', 'MB FT 102', '02/01/2027'],
  ['Phan Mai Anh', 'TVV', 'Nhận thông tin', '', 'Quách Thành Nam', 'MB FT 104', '17/12/2026'],
  ['Phan Mai Anh', 'TVV', 'Trao đổi với PH', '', 'Mạc Tuấn Kiệt', 'MB FT 103', '28/12/2026'],
  ['Phan Mai Anh', 'TVV', 'Bổ sung hồ sơ', '', 'Tô Ngọc Hân', 'MB FT 101', '31/12/2026'],
  ['Trần Ngọc Hà', 'GVCN', 'Báo cáo tháng · Tháng 12', 'Nhận xét chung', '', 'MB FT 101', '30/12/2026'],
  ['Trần Ngọc Hà', 'GV', 'Chấm W2', 'MT3', 'Lương Gia Bảo', 'MB FT 101', '30/12/2026'],
];
function panelQhA() {
  const nhom = {};
  for (const r of QH_CN) (nhom[r[0]] ??= []).push(r.slice(1));
  const dong = Object.entries(nhom).map(([k, rs]) => `<tr class="nhom"><td colspan="4"><a href="#" class="ten-hs">${k}</a><span>${rs.length}</span></td></tr>` + rs.map(([vai, v, mt, hv, lop, h]) =>
    `<tr><td>${tenVc(v, mt)}<small>${vai}</small></td><td>${hvO(hv, lop)}</td><td class="ngay">${yy(h)}</td><td class="p">${tinhO(h)}</td></tr>`).join('')).join('')
    + `<tr class="nhom"><td colspan="4">Chưa có người giữ<span>2</span></td></tr>`
    + ['Đoàn Minh Khang', 'Lê Quang Huy'].map((hv) => `<tr><td>${tenVc('Chấm S', 'Progress')}<small>bài chưa có GV</small></td><td>${hvO(hv, 'MB FT 104')}</td><td class="ngay">22/12/26</td><td class="p">${tinhO('22/12/2026')}</td></tr>`).join('');
  return `<aside class="pn" role="dialog" aria-label="Quá hạn trong khung">
    <div class="so-dau"><h2>Quá hạn · trong khung</h2><span class="phu-dong"><span class="tong">25 việc · 9 người</span><span class="pv">Monbay · người nhiều việc nhất trước</span></span><span class="goc">${nutX()}</span></div>
    <div class="pn-loc"><span>Nhóm</span><span class="o-chon">Mọi nhóm</span></div>
    <div class="pn-than" style="position:relative"><table class="bs"><colgroup><col style="width:230px"><col style="width:190px"><col style="width:90px"><col></colgroup><thead><tr><th>Việc</th><th>Học viên · lớp</th><th>Hạn</th><th class="p">Tình trạng</th></tr></thead><tbody>${dong}</tbody></table><div class="mo-day"></div></div></aside>`;
}

/* ---------- trạng thái ---------- */
const dangTaiA = () => `<div class="kpi" aria-hidden="true">${'<div class="o-kpi"><span class="sk" style="width:110px"></span><span class="sk" style="width:70px;height:28px;margin:6px 0"></span><span class="sk" style="width:130px"></span></div>'.repeat(3)}</div>
  <section class="the" role="status" aria-busy="true" aria-label="Đang tải Bảng vận hành"><div class="the-dau"><h2>Bảng vận hành</h2><span class="phu-chu">Đang tải…</span>${nutI()}</div>
  ${Array.from({ length: 8 }, (_, i) => `<div class="sk-dong"><span class="sk" style="width:${160 - i * 9}px"></span><span class="sk" style="width:60px"></span>${'<span class="sk" style="width:28px;justify-self:center"></span>'.repeat(8)}</div>`).join('')}</section>`;
const kpiRongA = () => `<div class="kpi"><div class="o-kpi"><span class="ten"><b>Chưa làm</b> · trong khung</span><span class="gt"><span class="so-0 lon">0</span><small>việc</small></span><span class="phu-chu">0 người</span></div>
  <div class="o-kpi"><span class="ten"><b>Quá hạn</b> · trong khung</span><span class="gt"><span class="so-0 lon">0</span><small>việc</small></span><span class="phu-chu">0 người</span></div>
  <div class="o-kpi"><span class="ten"><b>% quá hạn</b> · trong khung</span><span class="gt">—</span><span class="phu-chu">0 việc tới hạn</span></div></div>`;
const rongA = (h, p, nut = '') => `<section class="the"><div class="the-dau"><h2>Bảng vận hành</h2><span class="phu-chu">0 người</span>${nutI()}</div><div class="rong-the" role="status"><h4>${h}</h4><p>${p}</p>${nut}</div></section>`;
const loiA = () => `<div class="loi-the" role="alert">${ic('i-canh')}<b>Không tải được Bảng vận hành</b><p>Mạng chậm hoặc máy chủ bận (lỗi 503). Bộ lọc đang chọn vẫn giữ.</p><button type="button" class="nut">Thử lại</button></div>`;

function trangA(o = {}, dt = false) {
  let than;
  if (o.tt === 'tai') than = dangTaiA();
  else if (o.tt === 'loi') than = loiA();
  else if (o.tt === 'rong') than = kpiRongA() + rongA('Chưa có việc nào ở chi nhánh này.', 'Bảng tự đầy khi có bài phải chấm hoặc việc có hạn (Case, Trao đổi với PH, Báo cáo PH…).');
  else if (o.tt === 'khung-rong') than = kpiRongA() + rongA(`Không có việc nào của ${o.vai} trong ${KHUNG_A}.`, 'Chọn khoảng tuần dài hơn hoặc vai khác.', '<span style="display:flex;gap:8px"><button type="button" class="nut">Toàn bộ</button><button type="button" class="nut">Mọi vai</button></span>');
  else than = kpiA(bangA(o.vai), o) + bangVhA(o, dt);
  const pn = o.pn === 'nhom' ? panelNhom(dt) : o.pn === 'qh' ? panelQhA() : '';
  return `<div class="${dt ? 'dt' : 'man'} pt ${o.cao && !pn ? 'cao' : ''}">${ttA(dt)}<div class="noi-dung">${dauTrangA()}${hangLocA(o, dt)}${than}</div>${pn}</div>`;
}

MK.push(
  { id: 'a1', p: 'a', n: '1440', t: 'A1 · Mặc định — 5 nhóm · A–Z', k: () => trangA({ cao: 1 }), g: `<p><b>Đổi (N234 mục 5):</b> bỏ cột Đúng hạn · Trễ · Ngày trễ TB · Đã xong; thay bằng <b>5 nhóm việc</b> (như tab Công việc) + Chưa làm · Quá hạn · % quá hạn.</p>
    <ul><li>Ô nhóm = số việc <b>đang chưa làm</b>; số đỏ trong ngoặc = trong đó đã <b>quá hạn</b> ("6 (2)"). Không chỉ bằng màu: ngoặc + ⓘ.</li>
    <li><b>Mọi số theo khung đang lọc</b> (chủ SP 16/12): Chưa làm = việc hạn trong khung chưa xong + việc quá hạn từ trước khung còn mở (như DK_SQL web nay).</li>
    <li>Hai nhóm cột: <b>Chưa làm (quá hạn)</b> trên 5 nhóm | <b>Trong khung</b> trên Chưa làm · Quá hạn (= tổng 5 ô) · % quá hạn. Vạch dọc giữa nhóm. Không còn chữ "Hôm nay".</li>
    <li><b>% quá hạn</b> = (làm muộn + đang quá hạn) ÷ việc tới hạn trong khung; dòng nhỏ = trễ / tới hạn. Không có việc tới hạn (Tạ Minh Đức) → "—".</li>
    <li>Dải 3 số, đều trong khung: Chưa làm · Quá hạn (bấm được) · % quá hạn.</li>
    <li>GIỮ: đầu trang, hàng lọc (Toàn bộ | Chọn khoảng tuần, vai, tìm người, Xuất Excel), chi nhánh, ▸ tách vai, xếp ở tiêu đề (N123), hàng chân Chưa có người giữ, ⓘ đầu thẻ.</li>
    <li>Báo cáo PH của GV nằm ở nhóm <b>Vận hành</b>.</li></ul>
    <p>Bấm số "3 (1)" Case của Lê Minh Khoa → A3.</p>` },
  { id: 'a2', p: 'a', n: '1440', t: 'A2 · Một người nhiều vai — ▸ tách', k: () => trangA({ cao: 1, tach: ['khoa', 'ha'] }), g: '<p>Như v32: số của người = cộng các vai; ▸ tách mỗi vai một dòng phụ (cùng 8 cột). % của dòng phụ tính riêng theo vai.</p>' },
  { id: 'a3', p: 'a', n: '1440', t: 'A3 · Bấm ô nhóm → panel việc lọc theo nhóm', k: () => trangA({ pn: 'nhom', mo: 'khoa:n1' }), g: `<p>GIỮ panel số 720 hiện có (tên = hồ sơ GV · vai · khung). Bấm ô "Case & phương án" → panel mở sẵn tab <b>Chưa làm</b>, ô <b>Nhóm</b> đã chọn đúng nhóm của ô (đổi được, "Mọi nhóm" bỏ lọc).</p>
    <ul><li>Tab: Chưa làm · Quá hạn · Trễ (trong khung: làm muộn + đang quá hạn — số của %) · Đã xong. Bấm Chưa làm / Quá hạn / % ở dòng → mở đúng tab đó, Mọi nhóm.</li>
    <li>Tình trạng ghi chữ: "quá 5 ngày" (đỏ) · "còn 1 ngày" (vàng) · "còn 7 ngày".</li><li>Tên việc "›" = sang trang của việc (không panel lồng panel).</li></ul>` },
  { id: 'a4', p: 'a', n: '1440', t: 'A4 · Bấm "Quá hạn" ở dải số', k: () => trangA({ pn: 'qh' }), g: '<p>Như v32 A5: việc quá hạn trong khung cả chi nhánh, nhóm theo người (nhiều nhất trước), cuối là việc chưa có người giữ. Thêm ô Nhóm (Mọi nhóm) như panel người. Bấm "Chưa làm" ở dải → cùng panel, tab Chưa làm.</p>' },
  { id: 'a5', p: 'a', n: '1440', t: 'A5 · Xếp theo % quá hạn (▼)', k: () => trangA({ cao: 1, xep: { k: 'pt', huong: 'giam' } }), g: '<p>Bấm tiêu đề "% quá hạn": cao nhất trước, "—" cuối; bấm lại đảo chiều. Mọi cột số xếp được (ô nhóm xếp theo số chưa làm).</p>' },
  { id: 'a6', p: 'a', n: '1440', t: 'A6 · ⓘ Cách tính', k: () => trangA({ cao: 1, hop: 1 }), g: '<p>ⓘ ở đầu thẻ như web hiện tại (DauThe — trang báo cáo, không phải panel). Sáu dòng: tính cho ai · năm nhóm · chưa làm · quá hạn · % quá hạn · không tính.</p><p><span class="xm">XM</span>L15 (07/12) nói "trợ giúp = nút ? đầu trang, không ⓘ trong panel" — đây là thẻ trang Phân tích, giữ như web; muốn dời vào "?" thì PTA chốt.</p>' },
  { id: 'a7', p: 'a', n: '1440', t: 'A7 · Lọc vai TVV', k: () => trangA({ cao: 1, vai: 'TVV' }), g: '<p>Chỉ số của vai TVV; nhóm không có việc → 0 mờ. Hàng chân ẩn khi lọc vai.</p>' },
  { id: 'a8', p: 'a', n: '1440', t: 'A8 · Đang tải', k: () => trangA({ tt: 'tai' }), g: '<p>Khung xương 3 số + 8 dòng; bộ lọc vẫn bấm được. Vẫn MỘT GET <code>/phan-tich/van-hanh</code>.</p>' },
  { id: 'a9', p: 'a', n: '1440', t: 'A9 · Khung + vai không có việc', k: () => trangA({ tt: 'khung-rong', vai: 'CX' }), g: '<p>Nói đúng khung và vai, hai nút đổi nhanh.</p>' },
  { id: 'a10', p: 'a', n: '1440', t: 'A10 · Rỗng — chi nhánh chưa có việc', k: () => trangA({ tt: 'rong' }), g: '<p>Chi nhánh mới.</p>' },
  { id: 'a11', p: 'a', n: '1440', t: 'A11 · Lỗi tải', k: () => trangA({ tt: 'loi' }), g: '<p>Lý do + Thử lại; bộ lọc giữ.</p>' },
  { id: 'ma1', p: 'a', n: '375', t: 'a375-1 · Danh sách thẻ', k: () => trangA({ cao: 1 }, true), g: '<p>Mỗi người một thẻ: tên · vai / ba số Chưa làm · Quá hạn · % / dòng nhóm có việc ("Chấm bài 6 (2) · Case 3 (1)…", nhóm 0 ẩn). Hàng nhãn trên danh sách = nút xếp. Vùng bấm 44.</p>' },
  { id: 'ma2', p: 'a', n: '375', t: 'a375-2 · Panel việc theo nhóm', k: () => trangA({ pn: 'nhom' }, true), g: '<p>Panel toàn màn; ô Nhóm cao 44; mỗi việc 3 dòng.</p>' },
  { id: 'ma3', p: 'a', n: '375', t: 'a375-3 · Khung không có việc', k: () => trangA({ tt: 'khung-rong', vai: 'CX' }, true), g: '<p>Như A9.</p>' },
);
