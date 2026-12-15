/* v41 · mảnh dùng chung: vỏ mockup (như v40) + trang Công việc nền + KHUNG PANEL VIỆC TRONG TUYẾN + KHỐI TUYẾN.
   Hôm nay = thứ Hai 07/09/2026 (W2 SEP) · chi nhánh Monbay · tên giả. Hạn dd/mm/yy, thời gian trên danh sách = mã tuần. */
const ic = (id, cls = 'ic') => `<svg class="${cls}" aria-hidden="true"><use href="#${id}"/></svg>`;
const nutX = (nhan = 'Đóng') => `<button type="button" class="vuong" aria-label="${nhan}">${ic('i-x')}</button>`;
const nut3 = () => `<button type="button" class="vuong" aria-label="Thêm thao tác">⋯</button>`;

/* ---------- thanh trên (đúng web: Header.tsx) ---------- */
function thanhTren(o = {}) {
  const menu = o.menu ?? ['Công việc', 'Học viên & Lớp', 'Test'];
  return `<header class="tt"><span class="logo"><b>PISA</b><span>TRACKING</span></span>
    ${menu.map((m) => `<span class="m${m === 'Công việc' ? ' dang' : ''}">${m.replace('&', '&amp;')}${m === 'Công việc' && o.so ? ` <span class="so-nav">${o.so}</span>` : ''}</span>`).join('')}
    <span class="phai"><span class="tim-tt">Tìm học viên, lớp…<kbd>Ctrl K</kbd></span>
    <span class="nut-tt hoi" aria-label="Trợ giúp">?</span><span class="nut-tt" aria-label="Thông báo">${ic('i-chuong')}</span>
    <span class="ten-tt w-ten">${o.ten}</span></span></header>`;
}
const thanhTrenDt = () => `<header class="tt"><span class="logo"><b>PISA</b><span>TRACKING</span></span>
  <span class="nut-tt">${ic('i-tim')}</span><span class="nut-tt hoi" aria-label="Trợ giúp">?</span><span class="nut-tt">${ic('i-chuong')}</span><span class="nut-tt">${ic('i-menu')}</span></header>`;

/* ---------- trang Công việc nền (khuôn nhac-viec 12/12, panel 58 % đè bên phải) ----------
   o: { tabs: [[tên, số, đỏ?]], tab, nhom: [[tên nhóm, [[lớp, việc, chi tiết, hạn, chọn?]]]], dem } */
function trangCv(o) {
  const tabs = o.tabs.map(([t, n, d]) => `<span class="w-tab${t === o.tab ? ' dang' : ''}">${t} <b class="${d ? 'do' : ''}">${n}</b></span>`).join('');
  const ds = o.nhom.map(([ten, dong]) => `<div class="w-nhom"><div class="w-nhom-dau">${ic('i-len')}<b>${ten}</b><span>${dong.length} việc</span></div>
    ${dong.map(([l, v, ct, h, chon]) => `<div class="w-the${chon ? ' chon' : ''}"><span class="w-lop">${l}</span><b>${v}</b><span class="w-han">${h}</span><span class="w-ct">${ct}</span></div>`).join('')}</div>`).join('');
  return `<main class="noi-dung w-cv hep"><div class="w-dau"><h1>Công việc</h1><span class="w-hoi" aria-label="Trợ giúp">?</span>
    <span class="w-dem"><b>${o.dem}</b> việc đang làm</span><button class="nut nut-chinh nut-nho w-task">+ Giao việc</button></div>
    <div class="w-tabs boc">${tabs}</div>${ds}</main>`;
}

/* ---------- KHỐI TUYẾN ----------
   bước: { k, ten, ai, vai, ct, st ('xong'|'dang'|'cho'|'bo'), ngay, han: [ngày, 'gan'|'qua'|''], chau (bước con, thụt thêm một bậc), nay, ban }
   'nhom' = dòng "Cùng lúc · n bước" (không đếm bước con). Việc này: aria-current="step" + chip + vạch + nền + dấu vòng-trong-vòng.
   Bước của mình ở chỗ khác: người = "Bạn" đậm, tên là link mở việc đó. Bước người khác: tên là link (mở xem). */
const DAU = { xong: ic('i-check'), bo: ic('i-x'), dang: '', cho: '' };
function dongBuoc(b, dt) {
  const ten = b.nay ? `<span>${b.ten}</span><span class="chip-nay">Việc này</span>` : b.lk === false ? `<span>${b.ten}</span>` : `<a class="tb-lk" href="#">${b.ten}</a>`;
  const laBan = b.ban || (b.nay && !b.xem);   /* đang mở xem việc người khác (N152): Việc này nhưng không "Bạn" */
  const ai = laBan ? 'Bạn' : b.ai ?? '';
  const ngay = b.han ? `<span class="tb-ngay ${b.han[1] ?? ''}">hạn ${b.han[0]}</span>` : `<span class="tb-ngay">${b.ngay ?? ''}</span>`;
  const n2 = b.han ? `hạn ${b.han[0]}` : b.ngay ?? '';
  return `<li class="tb ${b.st}${b.chau ? ' chau' : ''}${b.nay ? ' nay' : ''}"${b.nay ? ' aria-current="step"' : ''}>
    <span class="tb-dau" role="img" aria-label="${b.st === 'xong' ? 'Đã xong' : b.st === 'dang' ? 'Đang làm' : b.st === 'cho' ? 'Chưa tới' : 'Đã bỏ'}">${DAU[b.st]}</span>
    <span class="tb-ten">${ten}</span>
    <span class="tb-ng${laBan ? ' ban' : ''}">${ai}${b.vai && !laBan ? `<span class="vai">${b.vai}</span>` : ''}</span>
    <span class="tb-ct">${b.ct ?? ''}</span>${ngay}<span></span>
    <span class="tb-phu2"><span class="${laBan ? 'ban' : ''}">${[laBan ? '<b>Bạn</b>' : ai && b.vai ? `${ai} · ${b.vai}` : ai, b.ct].filter(Boolean).join(' · ')}</span><span class="n2">${n2}</span></span></li>`;
}
function khoiTuyen(ten, buoc, o = {}) {
  const li = buoc.map((b) => (b === 'nhom' || typeof b === 'string' ? `<li class="nhom"><span>${b === 'nhom' ? 'Cùng lúc' : b}</span></li>` : dongBuoc(b))).join('');
  const dem = buoc.filter((b) => b.st && !b.chau && !b.moc && b.ai !== 'Hệ thống'), xong = dem.filter((b) => b.st === 'xong').length, tong = dem.length;
  return `<section class="muc tn" aria-label="Tuyến việc"><div class="muc-dau"><h3>Tuyến việc</h3><span class="nh">${ten}</span>
    <span class="phai"><span class="nh"><b>${xong}</b> / ${tong} việc xong</span></span></div><ol class="tn-ds">${li}</ol></section>`;
}

/* ---------- KHUNG PANEL VIỆC (một kiểu cho mọi việc trong tuyến) ----------
   o: { ten (tiêu đề = tên việc), meta [..], con (việc con → hàng "‹ Quay lại việc chính"), vt (khối việc của tôi), than (nội dung làm), tuyen, bl (số bình luận), nk (số nhật ký), chan, dt } */
function panelViec(o) {
  const goc = `<span class="goc">${nut3()}${o.dt ? '' : nutX()}</span>`;
  const lui = o.con || o.ve ? `<div class="hang-lui"><button type="button" class="quay-vc" aria-label="${o.ve ? `Quay lại: ${o.ve}` : `Quay lại việc chính: ${o.con}`}">${ic('i-lui')}${o.ve ? 'Quay lại' : 'Quay lại việc chính'}</button>${o.chiXem ? '<span class="chi-xem">Chỉ xem</span>' : ''}${goc}</div>` : '';
  const dau = `<div class="pn-dau">${o.dt && !o.con && !o.ve ? `<button class="vuong quay" aria-label="Quay lại Công việc">${ic('i-lui')}</button>` : ''}${lui}
    <div class="tieu"><h2>${o.ten}</h2><span class="meta">${o.meta.map((m) => `<span>${m}</span>`).join('')}</span></div>${o.con || o.ve ? '' : goc}</div>`;
  const gap = `<div><div class="gap-dong">Bình luận${o.bl ? ` <span class="so">${o.bl}</span>` : ''}${ic('i-xuong')}</div>
    <div class="gap-dong">Nhật ký <span class="nh">Người giao · Theo dõi · Lịch sử</span>${o.nk ? ` <span class="so">${o.nk}</span>` : ''}${ic('i-xuong')}</div></div>`;
  return `<aside class="pn" role="dialog" aria-label="${o.ten}">${dau}<div class="pn-than">${o.vt}${o.than ?? ''}${o.tuyen ?? ''}${gap}</div>
    <div class="pn-chan">${o.chan?.trai ?? ''}<span class="phai"><button class="nut">Đóng</button>${o.dt && o.chan?.chinh ? `<button class="nut nut-chinh">${o.chan.chinh}</button>` : o.chan?.tiep === false ? '' : '<button class="nut">Việc tiếp ›</button>'}</span></div></aside>`;
}
/* khối "việc của tôi": việc cần làm (một câu máy điền) · nút / tiến độ để xong · Phụ trách · Theo dõi · Hạn */
function khoiVt(o) {
  const ht = o.ht === undefined ? '' : o.ht === 'xong'
    ? `<button type="button" class="nut-ht" aria-pressed="true" title="Bấm lại để mở lại việc">${ic('i-check')}Hoàn thành</button>`
    : `<button type="button" class="nut-ht" aria-pressed="false"><i class="vong" aria-hidden="true"></i>Hoàn thành</button>`;
  const tx = o.tu ? `<span class="tu-xong${o.tu.du ? ' du' : ''}"><span class="so">${o.tu.a} / ${o.tu.b}<small>${o.tu.don}</small></span><span class="vach-tien" role="img" aria-label="${o.tu.a} trên ${o.tu.b}"><i style="width:${Math.round(100 * o.tu.a / o.tu.b)}%"></i></span><span class="nh">${o.tu.phu}</span></span>` : '';
  const th = (o.thuoc ?? []).map(([k, v, bam]) => `<span class="th"><span class="k">${k}</span>${bam ? `<button type="button" class="o-bam">${v}<span class="mui" aria-hidden="true">▾</span></button>` : `<b>${v}</b>`}</span>`).join('');
  const nhac = o.nhac ? `<span class="nhac-ht">${o.nhac}</span>` : '';
  return `<section class="vt" aria-label="Việc của tôi"><p class="lam"><span class="k">Việc cần làm</span><span>${o.lam}</span></p>${o.nhac ? `<span class="ht-o">${ht}${nhac}</span>` : ht}${tx}<span class="thuoc">${th}</span></section>`;
}

/* ---------- vỏ mockup: MK = [{ id, p, n (1440|375), t, k: () => html, g }] ---------- */
const MK = [];
const PHAN = { a: 'Chuyển lớp — mỗi vai mở việc của mình', b: 'Việc đã xong (N238)', c: 'Cùng khung ở tuyến khác' };
const S = { id: 'a1', mau: 'toi' };
try { const u = new URLSearchParams(location.search); if (u.get('k')) S.id = u.get('k'); if (u.get('mau')) S.mau = u.get('mau'); if (u.get('chi')) document.documentElement.classList.add('chi'); } catch (e) { /* file:// */ }
function ve() {
  const m = MK.find((x) => x.id === S.id) || MK[0];
  S.id = m.id;
  document.getElementById('khung').innerHTML = `<div class="${m.n === '375' ? 'dt' : 'man'} ${S.mau}">${m.k()}</div>`;
  document.getElementById('cap').textContent = `${m.t} · ${m.n} ${S.mau === 'toi' ? 'tối' : 'sáng'}`;
  document.getElementById('ghi-chu').innerHTML = `<h2>${m.t}</h2>${m.g}`;
  document.getElementById('muc-luc').innerHTML = Object.entries(PHAN).map(([p, ten]) =>
    `<h3>${ten}</h3>${MK.filter((x) => x.p === p).map((x) => `<a href="?k=${x.id}&mau=${S.mau}" data-k="${x.id}" aria-current="${x.id === S.id}">${x.n} · ${x.t}</a>`).join('')}`).join('');
  document.querySelectorAll('[data-mau]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mau === S.mau)));
  document.querySelectorAll('.ds-em').forEach((d) => { const b = d.querySelector('[aria-current="true"]'); if (b) d.scrollLeft = b.offsetLeft - (d.clientWidth - b.offsetWidth) / 2; });
  /* ?dai=1: chỉ để chụp ảnh trọn panel — kéo khung cao bằng phần panel đang bị cuộn */
  if (new URLSearchParams(location.search).get('dai')) {
    const k = document.querySelector('#khung > div'), t = k.querySelector('.pn-than');
    if (t) k.style.height = `${k.getBoundingClientRect().height + t.scrollHeight - t.clientHeight}px`;
  }
}
function di(id) { S.id = id; history.replaceState(null, '', `?k=${S.id}&mau=${S.mau}`); ve(); }
document.addEventListener('click', (e) => {
  const a = e.target.closest('[data-k]'); if (a) { e.preventDefault(); di(a.dataset.k); return; }
  const b = e.target.closest('[data-mau]'); if (b) { S.mau = b.dataset.mau; di(S.id); }
});
