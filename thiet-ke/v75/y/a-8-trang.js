/* Màn có khung việc của nhóm A dùng ĐÚNG trang Công việc của nhóm C (cùng dòng, hạn, số, bộ lọc) ; khung việc nằm ở cột phải.
   Đổi gì trong khung thì danh sách đổi theo (A.dongBo) ; rời màn trả nguyên danh sách. */
const A = CHUNG.A, LOAI = [[/^Chọn bước SOS/, 'sos'], [/^GVCN gặp HV/, 'gap'], [/^Xếp lịch họp/, 'lich'], [/^Kết quả họp/, 'hop'], [/^Trao đổi với PH · SOS/, 'ph'], [/^(Mô tả Case|Xác nhận PA|Thêm PA|Kết quả PA)/, 'case']];
let dang = null, themTvv = null;
/* việc Chọn TVV của Head: một nguồn, có ở mọi màn Công việc của Head */
A.viecTvv = () => (themTvv ??= A.dsTvv());
/* chọn TVV xong: việc báo PH sang danh sách của TVV đó ; đổi người hay Hoàn tác thì đi theo. Bàn giao của Linh xong hay mở lại cũng vẽ lại danh sách */
let chiaCu = ''; const dongBo0 = A.dongBo, datLai0 = A.datLai;
const chiaTvv = () => { const V = CHUNG.c?.VIEC, nay = V ? [...A.viecTvv().map((t) => A.tvv(t.mo.ten)), ...[...A.viecCl(), ...A.viecHop()].map((t) => t.v.xong)].join() : chiaCu; if (nay === chiaCu) return; chiaCu = nay; Object.values(V).forEach((d) => { for (let i = d.length; i--;) if (d[i].tuTvv) d.splice(i, 1); }); A.viecTvv().forEach(({ v }) => V[A.tvv(v.ds[0])]?.push({ muc: v.muc, nhom: v.nhom, lops: v.lops, ds: v.ds, viec: 'Trao đổi với PH', them: v.them.toLowerCase(), han: v.han, tuTvv: 1 })); CHUNG.b?.veLai(); setTimeout(() => document.body.click()); };
A.dongBo = (ten) => { dongBo0(ten); chiaTvv(); }; A.datLai = () => { datLai0(); chiaTvv(); };
const napTvv = A.napTvv = () => { const V = CHUNG.c?.VIEC; if (V) [[VY, A.viecTvv()], [LINH, A.viecCl()], [BINH, A.viecHop()]].forEach(([ai, ds]) => ds.forEach((t) => V[ai].includes(t.v) || V[ai].push(t.v))); };
document.addEventListener('DOMContentLoaded', () => { napTvv(); CHUNG.b?.veLai(); document.body.click(); });
/* số Chờ duyệt của Head ở màn nào cũng là số thẻ đang chờ ở màn Duyệt */
A.ghiDuyet = (n, g = $('#nen-cv-head')?.content) => { const s = g && $('[data-hd=cv-nhom-duyet] .cv-m-so', g); if (s) s.textContent = n || ''; }; A.ghiDuyet(A.soDuyet());
A.giuB = () => {
  if (A.gan) return; A.gan = 1; napTvv(); const B = CHUNG.b, C = CHUNG.c, cu = B.viec, co = Object.entries(C.VIEC).map(([k, d]) => [k, [...d], d.map((v) => [v.xong, v.ds])]);
  khiRoi(() => { A.gan = 0; dang = null; co.forEach(([k, d, x]) => { C.VIEC[k].splice(0, Infinity, ...d); d.forEach((v, i) => { v.xong = x[i][0]; if (v.ca) { v.ds = x[i][1]; delete v.ca; } }); }); B.setViec(() => cu); });
};
const cuaMan = (m) => m.toi || TOI[m.vai], manCv = (vai, toi) => { const ds = Y.find((y) => y.so === '2').man; return ds.find((m) => m.vai === vai && cuaMan(m) === toi) || ds.find((m) => cuaMan(m) === toi) || ds.find((m) => m.vai === vai); };
const chu1 = (o, s) => $(s, o)?.textContent.trim() || '', sosCua = (t) => CHUNG.b.HV[t]?.sos ?? CHUNG.c.hv(t)?.sos?.[0] ?? 0;
/* một dòng ở danh sách → khung nào, HV nào */
const doc = (e) => {
  const con = e.matches('.c-con li'), r = con ? $('.cvA-v', e.closest('ul').parentElement) : e, viec = chu1(r, '.cv-ten-viec'), ten = con ? chu1(e, '.c-ten') : chu1(r, '.cvA-ten'), loai = LOAI.find(([x]) => x.test(viec))?.[1];
  const t = [...dang.them, ...A.viecTvv(), ...A.viecCl(), ...A.viecHop()].find((x) => x.v.viec === viec && (x.v.ds[0] || x.v.ten) === ten && x.v.lops[0] === chu1(r, '.cvA-lop')); if (t) return { e, viec, ...t.mo };
  if (loai === 'case' && r.classList.contains('c-da')) return null; /* việc Case đã xong: khung của việc đó như ở trang Công việc, Case có thể đã đóng */
  if (!loai || (loai !== 'case' && /vi phạm/i.test(chu1(r, '.cvA-ct')))) return null; /* họp vì vi phạm: việc của nhóm B, không phải SOS */
  if (!con && $('.cvA-ten[aria-expanded]', r)) return { e, viec, loai, nhom: 1, mo: $('.cvA-ten', r).getAttribute('aria-expanded') === 'true' }; if (loai !== 'case' && !sosCua(ten)) return null;
  return { e, viec, loai, ten, kns: $$('.cv-kn', r).map((x) => x.textContent.trim()) };
};
const moi = () => $$('.cvA-v, .c-con li', dang.g).map(doc).filter(Boolean);
const mo2 = (i) => { if (i.nhom) { if (!i.mo) i.e.click(); const c = moi().find((x) => !x.nhom && x.viec === i.viec && x.e.matches('.c-con li')); return c && mo2(c); } const { loai, ten, kns = [] } = i, kn = loai === 'case' ? (A.moi(ten), kns.find((k) => A.viecCase(ten, k)[2] === 'lam' && A.gv(ten, k) === dang.toi) || kns[0]) : undefined; A.cotPhai(dang.g, { loai, ten, kn, toi: dang.toi, vai: dang.vai }); };
/* tô dòng đang mở ; dòng "n HV" chưa mở thì mở ra */
const to = (v, bung) => {
  if (!dang || !v) return; dang.v = v; $$('.dang-chon', dang.g).forEach((x) => x.classList.remove('dang-chon')); if (!$('.cv-phai [data-pn]', dang.g)) return;
  const ten1 = v.loai === 'case' ? A.viecCase(v.ten, v.kn)[0] : '', hop = (i) => !i.nhom && i.loai === v.loai && i.ten === v.ten && (v.loai !== 'case' || (i.viec === ten1 && i.kns.includes(v.kn))); let d = moi().find(hop);
  if (!d && bung) for (const i of moi().filter((x) => x.nhom && !x.mo && x.loai === v.loai)) { i.e.click(); d = moi().find(hop); if (d) break; const l = moi().find((x) => x.nhom && x.mo && x.viec === i.viec); l?.e.click(); }
  d?.e.classList.add('dang-chon');
};
A.keTiep = () => { if (!dang) return null; const ds = moi().filter((i) => !(i.nhom && i.mo)), i = ds.findIndex((x) => x.e.classList.contains('dang-chon')); return ds.length > (i >= 0 ? 1 : 0) ? () => mo2(ds[(i + 1) % ds.length]) : null; };
/* them: [{ v: dòng của CHUNG.c.VIEC, mo: { loai, ten }, con: () => còn phải làm không }] cho HV ngoài danh sách mẫu */
A.trangCv = (g, toi, vai, dau, them = []) => {
  A.giuB(); const C = CHUNG.c, m = manCv(vai, toi), ds = C.VIEC[toi]; dang = { g, toi, vai, them };
  them.forEach((t) => { const i = ds.findIndex((v) => v.viec === t.v.viec && v.lops[0] === t.v.lops[0] && (v.ds[0] || v.ten) === (t.v.ds[0] || t.v.ten)); i >= 0 ? ds.splice(i, 1, t.v) : ds.push(t.v); });
  if (cuaMan(m) !== toi) { const goc1 = C.viec, thay = cuaMan(m); C.viec = (ai, x) => goc1(ai === thay ? toi : ai, x); khiRoi(() => (C.viec = goc1)); }
  m.ve(g, { muc: 'tat' }); C.nghe(g, () => { if (!dang) return; to(dang.v); /* việc khác vừa xong ở khung nhóm B */ const o = $('.cv-phai [data-khac]', g), mo = o && $('details[open]', o); if (o) { o.innerHTML = A.viecKhac(o.closest('[data-pn]')._v); if (mo) $('details', o)?.setAttribute('open', ''); } }); let lan = '';
  A.datVe((v) => { let doi = 0; them.forEach((t) => { const x = !t.con(); if (!!t.v.xong !== x) { t.v.xong = x; doi = 1; } }); if (doi) CHUNG.b.veLai(); const k = [v.loai, v.ten, v.kn].join(); to(v, k !== lan); lan = k; });
  const f = (e) => { const x = e.target.closest?.('.c-con li, .cv-giua .cvA-v'), i = x && doc(x); if (i && !i.nhom) { e.stopPropagation(); e.preventDefault(); return mo2(i); } if (!e.target.closest?.('[data-pn]')) setTimeout(() => { if (!dang) return; /* việc loại khác mở khung riêng: cất khung đang ghim, không chồng hai khung */ if (x && !i && $$('[data-pn]').some((p) => !p.closest('.cv-phai'))) $('.cv-phai [data-pn] [data-dong]', g)?.click(); to(dang.v); }); }, h = () => setTimeout(() => dang && to(dang.v));
  g.addEventListener('click', f, true); g.addEventListener('input', h); khiRoi(() => { g.removeEventListener('click', f, true); g.removeEventListener('input', h); }); if (dau) A.cotPhai(g, { ...dau, toi, vai });
};
/* cột trái của Đang theo dõi, Duyệt: chép từ trang Công việc của cùng người, bấm hạng mục thì về đó */
A.cotMuc = (g, toi, vai, nay) => {
  napTvv();  const m = manCv(vai, toi), h = NEN(m.nen); m.ve(h, { muc: 'tat' }); const moiNav = $('.cv-muc-ds', h).cloneNode(true), cu = $('.cv-muc-ds', g); $$('[aria-current]', moiNav).forEach((b) => b.removeAttribute('aria-current')); $(`[data-hd=cv-nhom-${nay}]`, moiNav)?.setAttribute('aria-current', 'true'); cu.replaceWith(moiNav);
  const TD = { GVCN: 'theodoi', TVV: 'theodoi-tvv', Head: 'theodoi-head', 'GĐCN / CX': 'theodoi-bod' };
  moiNav.addEventListener('click', (e) => { const b = e.target.closest('.cv-m, button'), k = b?.dataset.hd?.replace('cv-nhom-', ''); if (!b || (b.getAttribute('aria-current') && !b.dataset.k)) return; if (b.classList.contains('cv-m-thu')) { const x = $('.cv-trang', g).classList.toggle('c-gon'); return b.setAttribute('aria-expanded', !x); } if (b.dataset.k) return CHUNG.moCongViec({ muc: b.dataset.k }); if (k === 'tat-ca') return CHUNG.moCongViec({ muc: 'tat' }); if (k === 'theo-doi' && TD[vai]) return toi === LINH ? mo('11', 'bg-thieu') : mo('5', TD[vai]); if (k === 'duyet') return CHUNG.c.moDuyet ? CHUNG.c.moDuyet() : mo('5', 'duyet1'); bao('Mở như web đang dùng'); });
};
