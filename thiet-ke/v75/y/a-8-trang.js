/* Màn có khung việc của nhóm A dùng ĐÚNG trang Công việc của nhóm C (cùng dòng, hạn, số, bộ lọc) ; khung việc nằm ở cột phải.
   Đổi gì trong khung thì danh sách đổi theo (A.dongBo) ; rời màn trả nguyên danh sách. */
const A = CHUNG.A;
let themTvv = null;
/* việc Gán TVV của Head: một nguồn, có ở mọi màn Công việc của Head */
A.viecTvv = () => (themTvv ??= A.dsTvv());
/* chọn TVV xong: việc báo PH sang danh sách của TVV đó ; đổi người hay Hoàn tác thì đi theo. Bàn giao của Linh xong hay mở lại cũng vẽ lại danh sách */
let chiaCu = ''; const dongBo0 = A.dongBo, datLai0 = A.datLai;
const chiaTvv = () => { const V = CHUNG.c?.VIEC, nay = V ? [...A.viecTvv().map((t) => A.tvv(t.mo.ten)), ...[...A.viecCl(), ...A.viecHop(), ...A.viecLich()].map((t) => t.v.xong)].join() : chiaCu; if (nay === chiaCu) return; chiaCu = nay; Object.values(V).forEach((d) => { for (let i = d.length; i--;) if (d[i].tuTvv) d.splice(i, 1); }); A.viecTvv().forEach(({ v }) => V[A.tvv(v.ds[0])]?.push({ muc: v.muc, nhom: v.nhom, lops: v.lops, ds: v.ds, viec: `Trao đổi với PH · ${v.luot}`, luot: v.them, cl: v.cl, han: v.han, tuTvv: 1 })); CHUNG.b?.veLai(); setTimeout(() => document.body.click()); };
A.dongBo = (ten) => { dongBo0(ten); chiaTvv(); }; A.datLai = () => { datLai0(); chiaTvv(); };
const napTvv = A.napTvv = () => { const V = CHUNG.c?.VIEC; if (V) [[VY, A.viecTvv()], [LINH, A.viecCl()], [BINH, A.viecHop()], [XEPLICH, A.viecLich()]].forEach(([ai, ds]) => ds.forEach((t) => V[ai].includes(t.v) || V[ai].push(t.v))); };
document.addEventListener('DOMContentLoaded', () => { napTvv(); CHUNG.b?.veLai(); document.body.click(); });
/* số Chờ duyệt của Head ở màn nào cũng là số thẻ đang chờ ở màn Duyệt */
A.ghiDuyet = (n, g = $('#nen-cv-head')?.content) => { const s = g && $('[data-hd=cv-nhom-duyet] .cv-m-so', g); if (s) s.textContent = n || ''; }; A.ghiDuyet(A.soDuyet());
A.giuB = () => {
  if (A.gan) return; A.gan = 1; napTvv(); const B = CHUNG.b, C = CHUNG.c, cu = B.viec, co = Object.entries(C.VIEC).map(([k, d]) => [k, [...d], d.map((v) => [v.xong, v.ds])]);
  khiRoi(() => { A.gan = 0; co.forEach(([k, d, x]) => { C.VIEC[k].splice(0, Infinity, ...d); d.forEach((v, i) => { v.xong = x[i][0]; if (v.ca) { v.ds = x[i][1]; delete v.ca; } }); }); B.setViec(() => cu); });
};
const cuaMan = (m) => m.toi || TOI[m.vai], manCv = (vai, toi) => { const ds = Y.find((y) => y.so === '2').man; return ds.find((m) => m.vai === vai && cuaMan(m) === toi) || ds.find((m) => cuaMan(m) === toi) || ds.find((m) => m.vai === vai); };
/* Trang Công việc của một người, có khung việc mở sẵn (dau). Bấm dòng, tô dòng, Việc tiếp là của chính trang đó (nhóm C).
   them: [{ v: dòng của CHUNG.c.VIEC, mo: { loai, ten }, con: () => còn phải làm không }] cho HV ngoài danh sách mẫu */
A.trangCv = (g, toi, vai, dau, them = []) => {
  A.giuB(); const C = CHUNG.c, m = manCv(vai, toi), ds = C.VIEC[toi];
  them.forEach((t) => { Object.assign(t.v, { mo: t.mo, bam: () => A.moKhung({ ...t.mo, kn: t.mo.kns?.[0], toi, vai }) }); const i = ds.findIndex((v) => v.viec === t.v.viec && v.lops[0] === t.v.lops[0] && (v.ds[0] || v.ten) === (t.v.ds[0] || t.v.ten)); i >= 0 ? ds.splice(i, 1, t.v) : ds.push(t.v); });
  if (cuaMan(m) !== toi) { const goc1 = C.viec, thay = cuaMan(m); C.viec = (ai, x) => goc1(ai === thay ? toi : ai, x); khiRoi(() => (C.viec = goc1)); }
  m.ve(g, { muc: 'tat' });
  A.datVe(() => { let doi = 0; them.forEach((t) => { const x = !t.con(); if (!!t.v.xong !== x) { t.v.xong = x; doi = 1; } }); if (doi) CHUNG.b.veLai(); });
  if (dau) A.cotPhai(g, { ...dau, toi, vai });
};
/* cột trái của Đang theo dõi, Duyệt: chép từ trang Công việc của cùng người, bấm hạng mục thì về đó */
A.cotMuc = (g, toi, vai, nay) => {
  napTvv();  const m = manCv(vai, toi), h = NEN(m.nen); m.ve(h, { muc: 'tat' }); const moiNav = $('.cv-muc-ds', h).cloneNode(true), cu = $('.cv-muc-ds', g); $$('[aria-current]', moiNav).forEach((b) => b.removeAttribute('aria-current')); $(`[data-hd=cv-nhom-${nay}]`, moiNav)?.setAttribute('aria-current', 'true'); cu.replaceWith(moiNav);
  moiNav.addEventListener('click', (e) => { const b = e.target.closest('.cv-m, button'), k = b?.dataset.hd?.replace('cv-nhom-', ''); if (!b || (b.getAttribute('aria-current') && !b.dataset.k)) return; if (b.classList.contains('cv-m-thu')) return CHUNG.c.thuCot(b); if (b.dataset.k) return CHUNG.moCongViec({ muc: b.dataset.k }); if (k === 'tat-ca') return CHUNG.moCongViec({ muc: 'tat' }); if (['theo-doi', 'yeu-cau', 'luu-tru'].includes(k)) return A.sangMuc(k, vai, toi); if (k === 'duyet') return CHUNG.c.moDuyet ? CHUNG.c.moDuyet() : mo('5', 'duyet1'); bao('Mở như web đang dùng'); });
};
