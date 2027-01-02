// MÁY ĐO THẲNG CỘT (chủ SP 08/12: "hoàn toàn có thể tự xem được") — chạy TRƯỚC khi gửi ảnh ở mọi PR giao diện.
// Mỗi bảng / danh sách dạng cột trên các màn chính, đo getBoundingClientRect trên trang thật:
//   (c) cột lệch: mỗi hàng là một lưới riêng (grid) → mép trái từng rãnh cột khác nhau giữa các hàng > 1 px;
//       hàng flex (li / [role=row]) cùng số ô → mép trái ô thứ j lệch > 1 px; <table> → mép mực chữ trong cột (theo kiểu căn của ô) lệch > 1 px.
//   (d) xuống dòng: chữ ngắn (≤ 20 ký tự, không phải tiêu đề) trong ô / nút / chip / ô chọn gãy hai dòng; mã tuần "W3 SEP" gãy dòng ở bất kỳ đâu.
//   (t) tràn / cắt: chữ rộng hơn hộp có overflow hidden / clip (bị cắt), rút gọn "…" không có title (chữ ngắn ≤ 24 ký tự: rút gọn là lỗi dù có title), chữ tràn khỏi ô, chữ hai ô cạnh nhau chồng nhau.
//   (x) nút ✕ / ⋯ cùng danh sách lệch mép phải > 1 px, hoặc lệch tâm dọc so với hàng > 1 px.
// Chạy: npm run dev (PORT / WEB_PORT riêng) rồi
//   THANG_COT_BASE=http://localhost:5611 node scripts/do-thang-cot.mjs [lọc tên màn] [--ra báo-cáo.md]
//   (h) HEP=1 (N497): mở trang ở 360 rồi mới kéo ra bề rộng đo — ô bảng nào hẹp dưới 8 px, hoặc chữ đè sang chữ ô bên.
//   (n) tên người bị cắt (N55, N628): lỗi kể cả khi có title. (b) cột bị bóp: một cột có chữ bị cắt trong khi cột khác cùng bảng thừa > 24 px ở MỌI hàng.
//   (g) nhảy cột: mở / gập một nhóm trong danh sách Công việc mà mép cột dời > 8 px.
//   Cảnh `mo-*` (Công việc, chưa mở rồi có mở khung việc, cột mục rộng và thu) tự đo 1280, 1440, 1536, 1650, 1920; `RONG` đặt thì theo `RONG`.
//   Người của cảnh `mo-*` là số ở dữ liệu mẫu; chạy trên bản chép khác thì đặt MO_HEAD, MO_GDCN, MO_GV, MO_TVV, MO_ADMIN.
// RONG=1440,375 (mặc định) · GIAO_DIEN=sang|toi (mặc định sáng; cột như nhau ở hai chế độ). Thoát 1 khi còn lỗi.
// Playwright không nằm trong package.json: `npm i --no-save playwright` hoặc trỏ PW=<đường tới playwright>.
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { mien, mienThua } from './do-bang.mjs';

const { chromium } = await import(process.env.PW ? pathToFileURL(process.env.PW).href : 'playwright');
const BASE = process.env.THANG_COT_BASE ?? process.env.KHUNG_BASE ?? `http://localhost:${process.env.WEB_PORT ?? 5173}`;
const args = process.argv.slice(2);
const iRa = args.indexOf('--ra');
const RA = iRa >= 0 ? args.splice(iRa, 2)[1] : null;
const LOC = args[0] ?? '';
const RONG = (process.env.RONG ?? '1440,375').split(',').map(Number);
const RONG_MO = process.env.RONG ? RONG : [1280, 1440, 1536, 1650, 1920];
const SANG = process.env.GIAO_DIEN !== 'toi', HEP = process.env.HEP === '1';

/** Bấm lần lượt mọi tab của hàng tab đầu tiên trong #noi-dung (Công việc) — đo sau mỗi tab. */
const moiTab = 'moi-tab';
// [tên màn, userId demo, đường, moiTab?] — vai: 1 QT · 2 QL · 7 GVCN (Trần Ngọc Hà) · 9 GVBM · 23 TVV · 26 (Đang theo dõi) · 32 BPXL.
const MAN = [
  ['cv-gv', 7, '/cong-viec', moiTab], ['cv-gvbm', 9, '/cong-viec', moiTab], ['cv-tvv', 23, '/cong-viec', moiTab],
  ['cv-ql', 2, '/cong-viec', moiTab], ['cv-head', 26, '/cong-viec', moiTab], ['cv-qt', 1, '/cong-viec', moiTab], ['cv-bpxl', 32, '/cong-viec', moiTab],
  ['hvl-ql', 2, '/hoc-vien'], ['hvl-qt-moi-cn', 1, '/hoc-vien?phamVi=tat-ca'], ['hvl-gv', 7, '/hoc-vien'], ['hvl-tvv', 23, '/hoc-vien'],
  ['hvl-gv-mo', 7, '/hoc-vien?mo=3'], ['hvl-gv-sos', 7, '/hoc-vien?view=sos'], ['hvl-gv-thi', 7, '/hoc-vien?view=lich-thi'],
  ['hvl-ql-mo', 2, '/hoc-vien?mo=3'], ['hvl-ql-sos', 2, '/hoc-vien?view=sos'], ['hvl-ql-thi', 2, '/hoc-vien?view=lich-thi'], ['hvl-tvv-mo', 26, '/hoc-vien?mo=3'],
  ['lop-ft', 7, '/hoc-vien/lop/3?tab=hoc-vien'], ['lop-ft-mt', 7, '/hoc-vien/lop/3?che-do=mock-test'], ['lop-ft-mt-gv', 9, '/hoc-vien/lop/3?che-do=mock-test'], ['lop-ft-phan-tich', 7, '/hoc-vien/lop/3?tab=phan-tich'], ['lop-ft-y-thuc', 7, '/hoc-vien/lop/3?tab=y-thuc'],
  ['lop-ft-tien-do', 7, '/hoc-vien/lop/3?che-do=tien-do&kn=listening'], ['lop-ft-tien-do-4-bai', 7, '/hoc-vien/lop/3?che-do=tien-do&kn=reading'], ['lop-ft-tien-do-moi-kn', 7, '/hoc-vien/lop/3?che-do=tien-do&kn=tat-ca'],
  ['lop-ft-sos', 7, '/hoc-vien/lop/3?tab=tinh-hinh'], ['lop-ft-dau-ra', 2, '/hoc-vien/lop/3?che-do=ket-qua'], ['lop-thuong-dau-ra', 2, '/hoc-vien/lop/6?xem=cuoi-khoa'],
  ['lop-thuong', 2, '/hoc-vien/lop/6?tab=hoc-vien'],
  ['bao-cao-gvcn', 7, '/hoc-vien/lop/3?tab=bao-cao-ph'], ['bao-cao-head', 2, '/hoc-vien/lop/3?tab=bao-cao-ph'], ['bao-cao-thuong', 7, '/hoc-vien/lop/16?tab=bao-cao-ph'],
  ['hv-hoc-thuat', 7, '/hoc-vien/3'], ['hv-y-thuc', 7, '/hoc-vien/3?tab=y-thuc'], ['hv-thuong', 2, '/hoc-vien/8'],
  ['test-lich', 2, '/test/lich'], ['test-lich-gv', 7, '/test/lich'], ['test-cham-gv', 7, '/test/cham'], ['test-diem-lop', 2, '/test/diem-lop'], ['test-ke-hoach', 2, '/test/ke-hoach'],
];

/* N628: danh sách Công việc lúc chưa mở và lúc có mở khung việc. */
const MAN_MO = [['mo-head', 'MO_HEAD', 2, '/cong-viec?nguoi=tat-ca'], ['mo-gdcn', 'MO_GDCN', 26, '/cong-viec?nguoi=tat-ca'], ['mo-gv', 'MO_GV', 7, '/cong-viec'], ['mo-tvv', 'MO_TVV', 23, '/cong-viec'], ['mo-admin', 'MO_ADMIN', 1, '/cong-viec?nguoi=tat-ca']];

/** Chạy trong trang — tự đủ. (n) tên người bị cắt · (b) cột bị bóp cạnh cột thừa chỗ. */
function doCotBop() {
  const out = new Map(), r1 = (v) => Math.round(v * 10) / 10;
  const thay = (e) => { const r = e.getBoundingClientRect(); return r.width >= 1 && r.height >= 1 && e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) && !e.closest('.sr-only'); };
  const gon = (s) => s.trim().replace(/\s+/g, ' ');
  const LA_TEN = (s) => { const w = gon(s).split(' '); return w.length >= 2 && w.length <= 6 && w.every((x) => /^\p{Lu}[\p{Ll}'’-]*$/u.test(x)); };
  const ten = (e) => { const d = e.closest('[aria-label], section, [role=dialog], table'); return gon(d?.getAttribute('aria-label') ?? d?.querySelector('h1,h2,h3,caption,th')?.textContent ?? e.tagName).slice(0, 40); };
  /** Chữ của một ô: bề rộng THẬT (kể cả phần bị cắt) và phần bị cắt nhiều nhất. */
  const chuTrong = (o, toi) => {
    const ra = []; const w = document.createTreeWalker(o, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      const s = gon(n.textContent); if (!s || !thay(n.parentElement)) continue;
      const rg = document.createRange(); rg.selectNodeContents(n); const q = [...rg.getClientRects()].filter((x) => x.width > 0.5); if (!q.length) continue;
      const l = Math.min(...q.map((x) => x.left)), r = Math.max(...q.map((x) => x.right));
      let cat = 0;
      for (let e = n.parentElement; e; e = e === toi ? null : e.parentElement) { const cs = getComputedStyle(e); if (cs.display !== 'inline' && /hidden|clip/.test(cs.overflowX)) { const b = e.getBoundingClientRect(), dem = cs.textOverflow === 'ellipsis' ? parseFloat(cs.paddingRight) + parseFloat(cs.borderRightWidth) : 0; cat = Math.max(cat, r - (b.right - dem), b.left - l); } }   // "…" hiện từ mép TRONG của đệm
      ra.push({ s, l, r, cat, e: n.parentElement });
    }
    return ra;
  };
  const them = (x) => { const k = `${x.bang}|${x.cot}|${x.loi}`; if (!out.has(k) || out.get(k).lech < x.lech) out.set(k, x); };
  const vung = [document.getElementById('noi-dung') ?? document.body, ...document.querySelectorAll('[role=dialog]')].filter(thay);
  for (const v of vung) for (const c of chuTrong(v, v)) if (c.cat > 1 && LA_TEN(c.s)) them({ bang: ten(c.e), cot: c.s, loi: 'n', lech: r1(c.cat), mau: 'tên người bị cắt' });
  /* Hàng → ô theo cột. Lưới: ô nằm gọn trong MỘT rãnh (ô gộp cột bỏ qua); subgrid lấy rãnh của lưới cha. */
  const bang = new Map();
  const ghi = (khoa, e, cot) => { const k = bang.get(khoa) ?? { e, cot: new Map() }; bang.set(khoa, k); for (const [j, o, rong] of cot) { const c = k.cot.get(j) ?? { thua: Infinity, cat: 0, mau: '' }; k.cot.set(j, c);
    const ch = chuTrong(o, o), phu = [...o.querySelectorAll('svg, img, input, select, button')].filter(thay).map((x) => x.getBoundingClientRect());
    if (!ch.length && !phu.length) continue;
    const l = Math.min(...ch.map((x) => x.l), ...phu.map((x) => x.left)), r = Math.max(...ch.map((x) => x.r), ...phu.map((x) => x.right));
    c.thua = Math.min(c.thua, rong - Math.max(r - l, parseFloat(getComputedStyle(o).minWidth) || 0));   // min-width của ô = sàn cột đã khai
    c.mau ||= ch[0]?.s ?? '';
    const q = ch.reduce((a, x) => (x.cat > a.cat ? x : a), { cat: 0 }); if (q.cat > c.cat) { c.cat = q.cat; c.chuCat = q.s; } } };
  for (const v of vung) for (const e of v.querySelectorAll('*')) {
    if (e.tagName === 'TR') { if (!thay(e)) continue; let j = 0; const cot = [];
      for (const o of e.cells) { const cs = getComputedStyle(o); if (o.colSpan === 1) cot.push([j, o, o.getBoundingClientRect().width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)]); j += o.colSpan; }
      ghi(e.closest('table'), e, cot); continue; }
    const cs = getComputedStyle(e); if (cs.display !== 'grid' || !thay(e) || e.getBoundingClientRect().height > 140) continue;
    let g = e; while (getComputedStyle(g).gridTemplateColumns.startsWith('subgrid') && g.parentElement) g = g.parentElement;
    const gs = getComputedStyle(g), ranh = gs.gridTemplateColumns.split(' ').filter((x) => /px$/.test(x)).map(parseFloat);
    const con = [...e.children].filter((c) => thay(c) && !/absolute|fixed/.test(getComputedStyle(c).position)); if (ranh.length < 2 || con.length < 2) continue;
    const hr = e.getBoundingClientRect(), trai = hr.left + parseFloat(cs.paddingLeft), phai = hr.right - parseFloat(cs.paddingRight);
    let x = g.getBoundingClientRect().left + parseFloat(gs.borderLeftWidth) + parseFloat(gs.paddingLeft); const cot = [];
    for (const [j, w] of ranh.entries()) { const a = Math.max(x, trai), b = Math.min(x + w, phai); x += w + (parseFloat(gs.columnGap) || 0);
      const o = con.find((c) => { const q = c.getBoundingClientRect(); return q.left >= a - 1.5 && q.right <= b + 1.5; }); if (o) cot.push([j, o, b - a]); }
    ghi(g === e ? `${e.parentElement?.closest('ul, ol, section, [role=dialog]')?.className}|${e.className}|${ranh.length}` : g, e, cot);
  }
  for (const { e, cot } of bang.values()) for (const [j, c] of cot) { if (c.cat <= 1) continue;
    const du = [...cot].filter(([i, d]) => i !== j && d.thua !== Infinity && d.thua > 24).sort((a, b) => b[1].thua - a[1].thua)[0];
    if (du) them({ bang: ten(e), cot: `cột ${j + 1} bị cắt, cột ${du[0] + 1} thừa`, loi: 'b', lech: r1(du[1].thua), mau: `"${c.chuCat}" thiếu ${r1(c.cat)} px · cột thừa: "${du[1].mau}"` }); }
  return [...out.values()];
}

/** Chạy trong trang — tự đủ. Trả mảng { bang, cot, loi, lech }. */
function doTrang(hep) {
  const out = [];
  const r1 = (v) => Math.round(v * 10) / 10;
  const thay = (el) => { if (!el.isConnected) return false; const r = el.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false;
    for (let p = el; p; p = p.parentElement) { const cs = getComputedStyle(p); if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0' || p.classList.contains('sr-only')) return false; }
    return true; };
  const ten = (el) => {
    const dung = el.closest('[data-hd], [aria-label], [aria-labelledby], section, [role=dialog], table');
    if (!dung) return el.tagName.toLowerCase();
    const lb = dung.getAttribute('aria-labelledby');
    const h = (lb && document.getElementById(lb)?.textContent) || dung.getAttribute('aria-label') || dung.getAttribute('data-hd') || dung.querySelector('h1,h2,h3,caption,th')?.textContent || dung.tagName.toLowerCase();
    return h.trim().replace(/\s+/g, ' ').slice(0, 40);
  };
  const chu = (el) => (el.innerText ?? el.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 28);
  const lech = (ds) => r1(Math.max(...ds) - Math.min(...ds));
  /** Hàng CỘT = mọi ô thấy được nằm trên một dòng (khoảng dọc chồng nhau). Hàng dạng thẻ (375: mã lớp + tên trên, chi tiết dưới) không phải cột. */
  const motDong = (o) => { const r = o.map((x) => x.getBoundingClientRect()); return Math.max(...r.map((x) => x.top)) < Math.min(...r.map((x) => x.bottom)); };
  /** Hộp mắt so trong ô: chữ, hoặc cả viên chip / ô nhập khi chữ nằm trong hộp có viền / nền (bỏ biểu tượng ›, ⌄ đứng trước chữ). */
  const coVien = (e) => { const cs = getComputedStyle(e); return parseFloat(cs.borderLeftWidth) > 0 || (cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent'); };
  const mucChu = (o) => { const ra = []; const w = document.createTreeWalker(o, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) { if (!n.textContent.trim() || !thay(n.parentElement)) continue;
      let hop = null; for (let e = n.parentElement; e && e !== o; e = e.parentElement) if (coVien(e)) { hop = e; break; }
      if (hop) { ra.push(hop.getBoundingClientRect()); continue; }
      const rg = document.createRange(); rg.selectNodeContents(n);
      /* chữ rút gọn / bị cắt: chỉ tính phần THẤY (kẹp vào hộp overflow ≠ visible gần nhất trong ô). */
      let cat = null; for (let e = n.parentElement; e; e = e === o ? null : e.parentElement) if (getComputedStyle(e).overflowX !== 'visible') { cat = e.getBoundingClientRect(); break; }
      ra.push(...[...rg.getClientRects()].filter((x) => x.width > 0.5 && x.height > 0.5)
        .map((x) => (cat ? { left: Math.max(x.left, cat.left), right: Math.min(x.right, cat.right) } : x))); }
    return ra; };
  /** Hộp MỰC của ô (chữ + phần tử con), không phải hộp rãnh: cột căn trái / phải / giữa đều đúng nếu MỘT trong ba mép thẳng. */
  const mucO = (o) => { const q = mucChu(o); const r = q.length ? q : [o.getBoundingClientRect()]; return { l: Math.min(...r.map((x) => x.left)), r: Math.max(...r.map((x) => x.right)) }; };
  const lechCot = (o) => { if (o.length < 3) return 0; const m = o.map(mucO);
    return Math.min(lech(m.map((x) => x.l)), lech(m.map((x) => x.r)), lech(m.map((x) => (x.l + x.r) / 2))); };
  const goc = document.getElementById('noi-dung') ?? document.body;
  const vung = [goc, ...document.querySelectorAll('[role=dialog]')].filter(thay);
  const tatCa = vung.flatMap((v) => [...v.querySelectorAll('*')]);

  /* (c1) hàng lưới: mỗi phần tử display:grid ≥ 2 ô thấy được, cao ≤ 140 px — nhóm theo khung cha gần nhất + số rãnh + bề rộng. */
  const nhom = new Map(), daChong = new Set();
  for (const el of tatCa) {
    const cs = getComputedStyle(el);
    if (cs.display !== 'grid' || !thay(el)) continue;
    const rect = el.getBoundingClientRect();
    if (rect.height > 140) continue;
    /* subgrid: rãnh, khe, mép trái lấy từ lưới cha định nghĩa rãnh (dòng col-span-full dùng chung đường lưới). */
    let g = el; while (getComputedStyle(g).gridTemplateColumns.startsWith('subgrid') && g.parentElement) g = g.parentElement;
    const gs = getComputedStyle(g), gr = g.getBoundingClientRect();
    const ranh = gs.gridTemplateColumns.split(' ').filter((x) => /px$/.test(x)).map(parseFloat);
    const oThay = [...el.children].filter((c) => thay(c) && !/absolute|fixed/.test(getComputedStyle(c).position));   // dấu › tuyệt đối ở lề phải không phải ô
    if (ranh.length < 2 || oThay.length < 2 || !motDong(oThay)) continue;
    /* (t) chữ hai ô cạnh nhau chồng nhau (> 0,5 px) — vd tiêu đề tràn khỏi rãnh hẹp sang ô bên. */
    const muc = oThay.filter((o) => o.textContent.trim()).map((o) => ({ o, ...mucO(o) })).sort((a, b) => a.l - b.l);
    for (let i = 0; i + 1 < muc.length; i++) if (muc[i].r > muc[i + 1].l + 0.5 && !daChong.has(`${ten(el)}|${i}`)) {
      daChong.add(`${ten(el)}|${i}`);
      out.push({ bang: ten(el), cot: `${chu(muc[i].o)} | ${chu(muc[i + 1].o)}`, loi: 't', lech: r1(muc[i].r - muc[i + 1].l), mau: "chữ hai ô chồng nhau" });
    }
    const khung = el.parentElement?.closest('section, [role=dialog], article, .card, table, ul, ol') ?? goc;
    const khoa = `${ten(el)}|${ranh.length}|${Math.round(rect.width)}|${Math.round(rect.left)}`;
    const k = nhom.get(khoa) ?? { el, hang: [], khung };
    const gap = parseFloat(gs.columnGap) || 0;
    let x = gr.left + parseFloat(gs.borderLeftWidth) + parseFloat(gs.paddingLeft);
    const bat = ranh.map((w) => { const a = x; x += w + gap; return [a, a + w]; });
    /* ô của rãnh j = con có tâm ngang nằm trong rãnh (con ẩn / ô trống không làm lệch chỉ số). */
    k.hang.push({ el, o: bat.map(([a, b]) => oThay.find((c) => { const r = c.getBoundingClientRect(); const t = (r.left + r.right) / 2; return t >= a - 1 && t <= b + 1; }) ?? null) });
    nhom.set(khoa, k);
  }
  for (const { el, hang } of nhom.values()) {
    if (hang.length < 3) continue;
    for (let j = 1; j < hang[0].o.length; j++) {
      const d = lechCot(hang.map((h) => h.o[j]).filter(Boolean));
      if (d > 1) out.push({ bang: ten(el), cot: `cột ${j + 1}`, loi: 'c', lech: d, mau: chu(hang.find((h) => h.o[j])?.o[j] ?? el) });
    }
  }

  /* (c2) hàng flex: li / [role=row] cùng cha, cùng số ô (≥ 3) → mép trái ô thứ j. */
  const cha = new Map();
  for (const el of tatCa) {
    if (!(el.tagName === 'LI' || el.getAttribute('role') === 'row') || !thay(el)) continue;
    const cs = getComputedStyle(el);
    if (!/flex/.test(cs.display) || cs.flexDirection !== 'row' || cs.flexWrap === 'wrap') continue;
    const o = [...el.children].filter(thay);
    if (o.length < 3 || !motDong(o)) continue;
    const k = `${o.length}`;
    const m = cha.get(el.parentElement) ?? new Map();
    m.set(k, [...(m.get(k) ?? []), o]);
    cha.set(el.parentElement, m);
  }
  for (const [p, m] of cha) for (const ds of m.values()) {
    if (ds.length < 3) continue;
    for (let j = 1; j < ds[0].length; j++) {
      const d = lechCot(ds.map((o) => o[j]));
      if (d > 1) out.push({ bang: ten(p), cot: `ô ${j + 1}`, loi: 'c', lech: d, mau: chu(ds[0][j]) });
    }
  }

  /* (c3) <table>: mép mực trong cột theo kiểu căn của ô (trái / phải / giữa), bỏ ô gộp cột và ô trống. */
  const muc = (o) => { const q = mucChu(o); return q.length ? { l: Math.min(...q.map((x) => x.left)), r: Math.max(...q.map((x) => x.right)) } : null; };
  for (const tb of vung.flatMap((v) => [...v.querySelectorAll('table')]).filter(thay)) {
    const cot = new Map();
    for (const tr of tb.rows) {
      if (!thay(tr)) continue;
      let j = 0;
      for (const o of tr.cells) {
        const span = o.colSpan; if (span > 1) { j += span; continue; }
        const m = thay(o) && o.textContent.trim() ? muc(o) : null;
        if (m) { const cs = getComputedStyle(o); const can = /right|end/.test(cs.textAlign) ? 'r' : cs.textAlign === 'center' ? 'g' : 'l';
          const x = can === 'l' ? m.l : can === 'r' ? m.r : (m.l + m.r) / 2;
          const c = cot.get(j) ?? { can: new Map(), o }; c.can.set(can, [...(c.can.get(can) ?? []), x]); cot.set(j, c); }
        j++;
      }
    }
    for (const [j, c] of cot) for (const [can, xs] of c.can) {
      if (xs.length < 3) continue;
      const d = can === 'g' ? 0 : lech(xs);   // căn giữa: mực rộng hẹp khác nhau là đúng
      if (d > 1) out.push({ bang: ten(tb), cot: `cột ${j + 1} (${can === 'l' ? 'trái' : 'phải'})`, loi: 'c', lech: d, mau: chu(c.o) });
    }
  }

  /* (h) ô bảng co về 0, chữ hai ô cạnh nhau đè lên nhau. */
  if (hep) for (const tb of vung.flatMap((v) => [...v.querySelectorAll('table')]).filter(thay)) for (const tr of tb.rows) {
    const o = [...tr.cells].filter((c) => c.textContent.trim() && c.getBoundingClientRect().height);
    for (const [i, c] of o.entries()) {
      if (c.getBoundingClientRect().width < 8) { out.push({ bang: ten(tb), cot: chu(c), loi: 'h', lech: 0, mau: 'cột rộng dưới 8 px' }); continue; }
      const m = muc(c), k = o[i + 1] && muc(o[i + 1]);
      if (m && k && m.r > k.l + 0.5) out.push({ bang: ten(tb), cot: `${chu(c)} | ${chu(o[i + 1])}`, loi: 'h', lech: r1(m.r - k.l), mau: 'chữ hai ô đè nhau' });
    }
  }

  /* (d) xuống dòng: chữ ngắn (≤ 20 ký tự, không phải tiêu đề) gãy dòng trong ô lưới / ô bảng / nút / chip; mã tuần gãy dòng ở mọi nơi. */
  const dongCua = (n) => { const rg = document.createRange(); rg.selectNodeContents(n);
    const tops = [...rg.getClientRects()].filter((x) => x.width > 0.5).map((x) => Math.round(x.top));
    return new Set(tops.map((t) => Math.round(t / 4))).size; };
  const daBao = new Set();
  for (const v of vung) {
    const w = document.createTreeWalker(v, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      const s = n.textContent.trim().replace(/\s+/g, ' ');
      const el = n.parentElement;
      if (!s || !el || !thay(el)) continue;
      const tuan = /\bW\d\s+[A-Z]{3}\b/.test(s);
      const trongO = el.closest('td, th, button, a, [role=row], li, select, label, .oc, [role=combobox]') || getComputedStyle(el.parentElement ?? el).display === 'grid';
      if (!(tuan || (trongO && s.length <= 20 && !el.closest('h1,h2,h3,h4')))) continue;
      if (getComputedStyle(el).whiteSpace === 'normal' && el.closest('p, [role=alert], blockquote')) continue;
      if (el.closest('.cvA-lop') && s.includes(', ')) continue;   // việc hai lớp: mỗi mã một dòng, để cột Lớp không đẩy cả danh sách (D16b-5)
      if (dongCua(n) > 1) { const k = el; if (daBao.has(k)) continue; daBao.add(k);
        out.push({ bang: ten(el), cot: s.slice(0, 28), loi: 'd', lech: 0, mau: tuan ? 'mã tuần gãy dòng' : 'chữ ngắn xuống dòng' }); }
    }
  }

  /* (t) tràn / cắt: hộp overflow hidden|clip có chữ rộng hơn hộp (> 1 px). Rút gọn "…" phải có title (ở chính nó hoặc cha gần). */
  /* Đo bằng hộp CHỮ (Range), không bằng scrollWidth — scrollWidth tính cả ::after vùng bấm 24 / 44 px nên báo nhầm. */
  for (const el of tatCa) {
    const tn = [...el.childNodes].filter((c) => c.nodeType === 3 && c.textContent.trim());
    if (!tn.length || !thay(el)) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'inline' || el.closest('svg')) continue;
    const rg = document.createRange(); rg.setStartBefore(tn[0]); rg.setEndAfter(tn[tn.length - 1]);
    const q = [...rg.getClientRects()].filter((x) => x.width > 0.5);
    if (!q.length) continue;
    const b = el.getBoundingClientRect();
    const trai = b.left + parseFloat(cs.borderLeftWidth), phai = b.right - parseFloat(cs.borderRightWidth);
    const vuot = r1(Math.max(Math.max(...q.map((x) => x.right)) - phai, trai - Math.min(...q.map((x) => x.left))));
    if (vuot <= 1) continue;
    const an = /hidden|clip/.test(cs.overflowX);
    if (an && cs.textOverflow === 'ellipsis') {
      /* chữ ngắn (≤ 24 ký tự: vai, mã, nhãn, giá trị ô chọn) bị rút gọn là lỗi dù có title — chỉ chữ dài (tên, mô tả) được rút gọn kèm title. */
      const ngan = el.textContent.trim().replace(/\s+/g, ' ').length <= 24;
      if (ngan || (!el.closest('[title]') && !el.closest('[aria-label]'))) out.push({ bang: ten(el), cot: chu(el), loi: 't', lech: vuot, mau: ngan ? 'chữ ngắn bị rút gọn …' : 'rút gọn … không có title' });
    } else out.push({ bang: ten(el), cot: chu(el), loi: 't', lech: vuot, mau: an ? 'chữ bị cắt' : 'chữ tràn khỏi ô' });
  }

  /* (x) nút ✕ / ⋯ trong cùng danh sách: mép phải lệch > 1 px; tâm dọc lệch tâm hàng > 1 px. */
  const nut = tatCa.filter((el) => (el.tagName === 'BUTTON' || el.getAttribute('role') === 'button') && thay(el)
    && /^[✕×⋯…]$/.test((el.textContent ?? '').trim() || (/^(Đóng|Thao tác khác|Xoá|Bỏ)\b/.test(el.getAttribute('aria-label') ?? '') ? '✕' : '')));
  const theoDs = new Map();
  for (const b of nut) {
    const ds = b.closest('ul, ol, tbody, [role=list], [role=table], [role=grid]');
    if (ds) theoDs.set(ds, [...(theoDs.get(ds) ?? []), b]);
    const hang = b.closest('li, tr, [role=row]') ?? b.parentElement;
    const rb = b.getBoundingClientRect(), rh = hang.getBoundingClientRect();
    if (rh.height <= 64) { const d = r1(Math.abs((rb.top + rb.bottom) / 2 - (rh.top + rh.bottom) / 2)); if (d > 1) out.push({ bang: ten(b), cot: b.textContent.trim() || b.getAttribute('aria-label'), loi: 'x', lech: d, mau: 'lệch tâm dọc so với hàng' }); }
  }
  for (const [ds, bs] of theoDs) {
    if (bs.length < 2) continue;
    const d = lech(bs.map((b) => b.getBoundingClientRect().right));
    if (d > 1) out.push({ bang: ten(ds), cot: bs[0].textContent.trim() || bs[0].getAttribute('aria-label'), loi: 'x', lech: d, mau: 'mép phải ✕ / ⋯ lệch giữa các hàng' });
  }
  /* gộp trùng (cùng bảng · cột · loại). */
  const m = new Map();
  for (const x of out) { const k = `${x.bang}|${x.cot}|${x.loi}|${x.mau}`; if (!m.has(k) || m.get(k).lech < x.lech) m.set(k, x); }
  return [...m.values()];
}

const TEN_LOI = { c: 'cột lệch', d: 'xuống dòng', t: 'tràn / cắt', x: '✕ / ⋯ lệch', h: 'ô đè / co', n: 'tên bị cắt', b: 'cột bị bóp', g: 'nhảy cột' };
const trinh = await chromium.launch({ channel: 'msedge' }).catch(() => chromium.launch({ channel: 'chrome' })).catch(() => chromium.launch());
const ketQua = [];
for (const rong of RONG) {
  for (const [man, vai, duong, them] of MAN.filter(([m]) => m.includes(LOC))) {
    const ctx = await trinh.newContext({ viewport: { width: rong, height: rong < 768 ? 812 : 900 }, deviceScaleFactor: 1 });
    await ctx.addInitScript((s) => { try { localStorage.setItem('pisa-giao-dien', s ? 'light' : 'dark'); localStorage.setItem('pisa-ngon-ngu', 'vi'); } catch {} }, SANG);
    const r = await ctx.request.post(`${BASE}/api/demo/session`, { data: { userId: vai } });
    if (!r.ok()) { ketQua.push({ man, rong, bang: '-', cot: '-', loi: 'm', lech: 0, mau: `đăng nhập vai ${vai}: ${r.status()}` }); await ctx.close(); continue; }
    const p = await ctx.newPage();
    try {
      if (HEP) await p.setViewportSize({ width: 360, height: 900 });
      await p.goto(`${BASE}${duong}`, { waitUntil: 'networkidle', timeout: 30000 });
      await p.evaluate(() => document.fonts.ready);
      if (HEP) await p.setViewportSize({ width: rong, height: 900 });
      await p.waitForTimeout(500);
      const buoc = [['', null]];
      if (them === moiTab) {
        const n = await p.locator('#noi-dung [role=tablist]').first().locator('[role=tab]').count().catch(() => 0);
        buoc.length = 0;
        for (let i = 0; i < n; i++) buoc.push([`tab ${i + 1}`, i]);
        if (!n) buoc.push(['', null]);
      }
      for (const [nhan, i] of buoc) {
        let tenTab = nhan;
        if (i !== null) {
          const tab = p.locator('#noi-dung [role=tablist]').first().locator('[role=tab]').nth(i);
          tenTab = ((await tab.innerText()).split('\n')[0] || nhan).trim();
          await tab.click(); await p.waitForTimeout(700);
        }
        for (const x of [...await p.evaluate(doTrang, HEP), ...(rong < 1024 ? [] : await p.evaluate(doCotBop))]) ketQua.push({ man: tenTab ? `${man} › ${tenTab}` : man, rong, ...x });
      }
      /* 375: khung "Lớp / HV của tôi" nằm sau nút chuyển (Việc | Lớp của tôi) — tải lại trang (bấm tab có thể đã mở việc) rồi bấm sang, đo. */
      const chuyen = p.locator('#noi-dung button:visible', { hasText: /^\s*(Lớp|HV) của tôi\s*$/ }).first();
      if (them === moiTab && await chuyen.count()) {
        await p.goto(`${BASE}${duong}`, { waitUntil: 'networkidle', timeout: 30000 }); await p.evaluate(() => document.fonts.ready);
        const tenK = (await chuyen.innerText()).trim();
        await chuyen.click(); await p.waitForTimeout(700);
        for (const x of await p.evaluate(doTrang, HEP)) ketQua.push({ man: `${man} › ${tenK}`, rong, ...x });
      }
    } catch (e) { ketQua.push({ man, rong, bang: '-', cot: '-', loi: 'm', lech: 0, mau: `không mở được: ${String(e.message).split('\n')[0]}` }); }
    await ctx.close();
  }
}
/* Cảnh `mo-*`: một trang mỗi cảnh, đổi bề ngang tại chỗ (không tải lại); các cảnh chạy cùng lúc trong MỘT trình duyệt. */
await Promise.all(MAN_MO.filter(([m]) => m.includes(LOC)).map(async ([man, bien, macDinh, duong]) => {
  const ctx = await trinh.newContext({ viewport: { width: 1920, height: 900 } }), vai = Number(process.env[bien] ?? macDinh);
  await ctx.addInitScript((s) => { try { localStorage.setItem('pisa-giao-dien', s ? 'light' : 'dark'); localStorage.setItem('pisa-ngon-ngu', 'vi'); } catch {} }, SANG);
  const bao = (them) => ketQua.push({ man, rong: 0, bang: '-', cot: '-', lech: 0, loi: 'm', ...them });
  try {
    const r = await ctx.request.post(`${BASE}/api/demo/session`, { data: { userId: vai } }); if (!r.ok()) { bao({ mau: `đăng nhập vai ${vai}: ${r.status()}` }); return; }
    const p = await ctx.newPage(), moTrang = async (d) => { await p.goto(`${BASE}${d}`, { waitUntil: 'networkidle', timeout: 30000 }); await p.evaluate(() => document.fonts.ready); };
    const rongCot = () => p.evaluate(() => [...document.querySelectorAll('.cvA')].filter((x) => x.getBoundingClientRect().height).map((x) => getComputedStyle(x).gridTemplateColumns).filter((x) => x.split(' ').length > 2)[0]?.split(' ').map(parseFloat) ?? null);
    const quet = async (canh, ...ds) => { for (const thu of ds) {
      const nut = p.locator(`.cv-m-thu[aria-expanded="${thu}"]`); if (await nut.count()) await nut.first().click();
      for (const rong of RONG_MO) { await p.setViewportSize({ width: rong, height: 900 }); await p.waitForTimeout(120);
        for (const x of await p.evaluate(doCotBop)) ketQua.push({ man: `${man} › ${canh}${thu ? ' (thu)' : ''}`, rong, ...x }); } } };
    await moTrang(duong);
    const muc = await p.locator('button[data-hd^="cv-nhom-"]').evaluateAll((ds) => ds.map((x) => [x.dataset.hd.slice(8), (x.querySelector('.cv-m-ten') ?? x).textContent.trim()]));
    for (const [khoa, tenMuc] of muc.filter(([k]) => k !== 'khan')) {   // Khẩn cấp: cùng dòng với Mọi việc
      await p.setViewportSize({ width: 1650, height: 900 });
      await moTrang(`${duong}${duong.includes('?') ? '&' : '?'}nhom=${khoa}`); await p.waitForTimeout(200);
      const nhay = async (canh) => { for (let i = 0; i < 2; i++) { const truoc = await rongCot(), nut = p.locator('.cvA .cvA-ten[aria-expanded="false"]').first(); if (!truoc || !await nut.count()) return;
        await nut.click(); await p.waitForTimeout(150); const sau = await rongCot(); let a = 0, b = 0;
        truoc.forEach((w, j) => { a += w; b += sau?.[j] ?? w; if (j < truoc.length - 1 && Math.abs(a - b) > 8) ketQua.push({ man: `${man} › ${tenMuc}${canh}`, rong: 1650, bang: 'mở nhóm', cot: `mép phải cột ${j + 1}`, loi: 'g', lech: Math.round(Math.abs(a - b)), mau: `${Math.round(a)} → ${Math.round(b)}` }); }); } };
      await nhay(''); await quet(tenMuc, false);
      await p.setViewportSize({ width: 1650, height: 900 });
      const viec = p.locator('.cvA .cvA-v[data-khoa]:not(:has(.cvA-ten[aria-expanded]))').first(); if (!await viec.count()) continue;
      await viec.click(); await p.waitForTimeout(600); if (!await p.locator('.cv-trang.co-pn').count()) continue;
      await nhay(' · mở việc'); await quet(`${tenMuc} · mở việc`, false, true);
    }
  } catch (e) { bao({ mau: `không mở được: ${String(e.message).split('\n')[0]}` }); }
  await ctx.close();
}));
await trinh.close();

TEN_LOI.m = 'không đo được';
/* Cùng lỗi lặp ở nhiều tab của một màn (khung "Lớp của tôi" đứng cạnh mọi tab) → một dòng, ghi các tab. */
const gop = new Map();
for (const x of ketQua) {
  const [goc, tab] = x.man.split(' › ');
  const k = [x.rong, goc, x.bang, x.cot, x.loi, x.mau].join('|');
  const c = gop.get(k);
  if (c) { if (tab) c.tab.push(tab); c.lech = Math.max(c.lech, x.lech); } else gop.set(k, { ...x, man: goc, tab: tab ? [tab] : [] });
}
const gon = [...gop.values()].map((x) => ({ ...x, man: x.tab.length ? `${x.man} › ${x.tab.join(', ')}` : x.man }));
/* Lỗi đã biết / thiết kế đã duyệt: `scripts/mien-do.json` dòng `cong_cu: "thang-cot"`, `khop` so với "<rộng> <màn> «<bảng>» <cột> <mã lỗi>" (MIEN=0 tắt miễn). */
const daMien = [];
ketQua.length = 0;
for (const x of gon) { const m = mien('thang-cot', `${x.rong} ${x.man} «${x.bang}» ${x.cot} ${x.loi}`); (m ? daMien : ketQua).push(m ? { ...x, ly: m.ly_do } : x); }
const thua = LOC || RONG.length < 2 ? [] : mienThua('thang-cot');
const dong = ketQua.map((x) => `| ${x.rong} | ${x.man} | ${x.bang} | ${x.cot} | ${TEN_LOI[x.loi]} | ${x.lech ? `${x.lech} px` : ''} | ${x.mau ?? ''} |`);
const bao = [`# Máy đo thẳng cột — ${new Date().toISOString().slice(0, 16)} · ${BASE} · ${SANG ? 'sáng' : 'tối'}`, '',
  `${ketQua.length} lỗi (${Object.entries(TEN_LOI).map(([k, v]) => `${v} ${ketQua.filter((x) => x.loi === k).length}`).join(' · ')})`, '',
  '| Rộng | Màn | Bảng | Cột / chữ | Lỗi | Độ lệch | Ghi chú |', '|---|---|---|---|---|---|---|', ...dong,
  ...(daMien.length ? ['', `Đã miễn ${daMien.length} (mien-do.json): ${[...new Set(daMien.map((x) => x.ly))].join(' · ')}`] : []),
  ...(thua.length ? ['', `Dòng miễn không còn khớp — gỡ khỏi mien-do.json: ${thua.map((x) => x.khop).join(' · ')}`] : [])].join('\n');
if (RA) fs.writeFileSync(RA, bao + '\n');
console.log(bao);
process.exit(ketQua.length ? 1 : 0);
