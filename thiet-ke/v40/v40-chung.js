/* v40 · mảnh dùng chung cho a / b / c. Hôm nay = thứ Hai 04/01/2027 (W1 JAN) · chi nhánh Monbay. Tên giả. */
const HOM_NAY = '04/01/2027';
const ic = (id, cls = 'ic') => `<svg class="${cls}" aria-hidden="true"><use href="#${id}"/></svg>`;
const yy = (d) => d.slice(0, 6) + d.slice(8); // 04/01/2027 → 04/01/27
const ngay = (d) => { const [a, b, c] = d.split('/').map(Number); return Date.UTC(c, b - 1, a); };
const conNgay = (d) => Math.round((ngay(d) - ngay(HOM_NAY)) / 864e5);
/* hạn chỉ tô màu chữ: đỏ quá hạn · vàng hôm nay → còn ≤ 2 ngày (cùng mốc `mucHan` web) */
const mucHan = (d) => { const n = conNgay(d); return n < 0 ? 'qua' : n <= 2 ? 'nay' : 'xa'; };
const han = (d) => `<span class="han ${mucHan(d)}">${yy(d)}</span>`;
const f = (s, cls = '') => (s ? `<span class="m${cls ? ' ' + cls : ''}">${s}</span>` : '');
const nutX = (nhan = 'Đóng') => `<button type="button" class="vuong" aria-label="${nhan}">${ic('i-x')}</button>`;

/* Thanh trên — đúng web hiện tại (Header.tsx): menu theo vai · ô tìm · "?" · chuông (số) · tên. o: { menu, dang, so (badge Công việc), chuong, moChuong, ten } */
function thanhTren(o = {}) {
  const menu = o.menu ?? ['Công việc', 'Học viên & Lớp', 'Test'];
  const so = o.chuong ?? 0;
  return `<header class="tt"><span class="logo"><b>PISA</b><span>TRACKING</span></span>
    ${menu.map((m) => `<span class="m${m === (o.dang ?? 'Công việc') ? ' dang' : ''}">${m.replace('&', '&amp;')}${m === 'Công việc' && o.so ? ` <span class="so-nav">${o.so}</span>` : ''}</span>`).join('')}
    <span class="phai"><span class="tim-tt">Tìm học viên, lớp…<kbd>Ctrl K</kbd></span>
    <span class="nut-tt hoi" aria-label="Trợ giúp">?</span>
    <span class="nut-tt${o.moChuong ? ' mo' : ''}" aria-label="Thông báo${so ? `, ${so} tin mới` : ''}">${ic('i-chuong')}${so ? `<span class="so-ve">${so}</span>` : ''}</span>
    <span class="ten-tt w-ten">${o.ten ?? 'Vũ Thanh Hương'}</span></span></header>`;
}
function thanhTrenDt(o = {}) {
  const so = o.chuong ?? 0;
  return `<header class="tt"><span class="logo"><b>PISA</b><span>TRACKING</span></span>
    <span class="nut-tt">${ic('i-tim')}</span><span class="nut-tt hoi" aria-label="Trợ giúp">?</span>
    <span class="nut-tt${o.moChuong ? ' mo' : ''}" aria-label="Thông báo${so ? `, ${so} tin mới` : ''}">${ic('i-chuong')}${so ? `<span class="so-ve">${so}</span>` : ''}</span>
    <span class="nut-tt">${ic('i-menu')}</span></header>`;
}
/* tab trình duyệt: "(n)" = tin mới từ lần mở chuông trước (N235) */
const tabTr = (n, ten = 'Công việc · PISA Tracking', dt = false) =>
  `<div class="tab-tr${dt ? ' dt-tr' : ''}"><span><i></i>${n ? `<b>(${n})</b> ` : ''}${ten}</span></div>`;

/* ---------- vỏ mockup: MK = [{ id, p (a|b|c), n (1440|375), t, k: () => html, g (ghi chú) }] ---------- */
const MK = [];
const PHAN = { a: 'a · Bảng vận hành', b: 'b · Công việc Admin — Báo cáo PH', c: 'c · Chuông' };
const S = { id: 'a1', mau: 'toi' };
try { const u = new URLSearchParams(location.search); if (u.get('k')) S.id = u.get('k'); if (u.get('mau')) S.mau = u.get('mau'); } catch (e) { /* file:// */ }
function ve() {
  const m = MK.find((x) => x.id === S.id) || MK[0];
  S.id = m.id;
  let h = m.k();
  if (!/^\s*<div class="(man|dt|khung-bo)/.test(h)) h = `<div class="${m.n === '375' ? 'dt' : 'man'}">${h}</div>`;
  document.getElementById('khung').innerHTML = h;
  document.querySelectorAll('#khung .man, #khung .dt').forEach((el) => { el.classList.remove('toi', 'sang'); el.classList.add(S.mau); });
  document.getElementById('cap').textContent = `${m.t} · ${m.n} ${S.mau === 'toi' ? 'tối' : 'sáng'}`;
  document.getElementById('ghi-chu').innerHTML = `<h2>${m.t}</h2>${m.g}`;
  document.getElementById('muc-luc').innerHTML = Object.entries(PHAN).map(([p, ten]) =>
    `<h3>${ten}</h3>${MK.filter((x) => x.p === p).map((x) => `<a href="?k=${x.id}&mau=${S.mau}" data-k="${x.id}" aria-current="${x.id === S.id}">${x.n} · ${x.t}</a>`).join('')}`).join('');
  document.querySelectorAll('[data-mau]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mau === S.mau)));
  document.querySelectorAll('.dt .noi-dung > .tabs, .dt .w-tabs').forEach((t) => { const d = t.querySelector('[aria-selected="true"], .dang'); if (d) t.scrollLeft = d.offsetLeft - 16; });
}
function di(id) { S.id = id; history.replaceState(null, '', `?k=${S.id}&mau=${S.mau}`); ve(); }
document.addEventListener('click', (e) => {
  const a = e.target.closest('[data-k]'); if (a) { e.preventDefault(); di(a.dataset.k); return; }
  const b = e.target.closest('[data-mau]'); if (b) { S.mau = b.dataset.mau; di(S.id); return; }
  const g = e.target.closest('[data-di]'); if (g) { e.preventDefault(); di(g.dataset.di); }
});
