/* Khung bấm thử v75: một thanh (vai · mục · màn · ‹ › · Chỗ mới). Luật dùng cho người vẽ:
   - Mỗi tệp y/*.js tự nằm trong khối riêng (dung.mjs bọc), tên const không đụng nhau. Dùng chung giữa các tệp: gắn vào CHUNG.
   - Đăng ký màn: MAN('5', [{ id, ten, vai, nen, trang?, toi?, ve(goc, bu) }]). vai: một trong VAI. id không trùng trong cùng mục.
     trang: 'ds' | 'cv' | 'test' | 'tq' | 'pt' → bấm mục đó trên đầu trang web sẽ mở màn này nếu cùng vai. toi: tên người đang đăng nhập khi khác mặc định.
   - Chuyển màn: mo('5', 'id', bu). CHUNG gọi sang nhóm khác: goi('moCase', { ten, kn, vai }); nhóm kia chưa làm thì hiện hộp báo.
     A: moCase, moTuyen, hopCham, moBanGiao · B: moVp, moPhieu, moHoSo, moLop · C: moTest, moDanhSach. */
const $ = (s, g = document) => g.querySelector(s), $$ = (s, g = document) => [...g.querySelectorAll(s)];
const goc = $('#root'), CHUNG = {};
const VAI = ['GV', 'GVCN', 'TVV', 'Head', 'GĐCN / CX', 'BPXL', 'Admin'];
const Y = ['Danh sách Học Viên', 'Công việc', 'Test và ô chấm', 'Mô tả Case, Kết quả PA', 'SOS, theo dõi, Duyệt', 'Hồ sơ HV, Hành trình', 'Vi phạm', 'Hồ sơ Lớp', 'Phân tích SOS', 'Tổng quan', 'Chuyển lớp, bàn giao', 'Việc nào hiện ở đâu'].map((ten, i) => ({ so: String(i + 1), ten, man: [] }));
const MAN = (so, ds) => Y.find((y) => y.so === so).man.push(...ds);
/* Người đăng nhập mặc định của mỗi vai, và số cạnh "Công việc" trên đầu trang [việc, quá hạn] */
const TOI = { GV: 'Cao Khánh Linh', GVCN: 'Trần Ngọc Hà', TVV: 'Phan Mai', Head: 'Nguyễn Khánh Vy', 'GĐCN / CX': 'Hoàng Quốc Bình', BPXL: 'Lương Thu Trang', Admin: 'Đặng Thanh Tùng' };
const SO_VIEC = {};
/* số tin mới ở chuông: mỗi người một số, mở màn nào cũng vậy ; không có tên ở đây = chưa có tin */
const SO_TIN = { 'Trần Ngọc Hà': 7, 'Cao Khánh Linh': 5, 'Phạm Thu Trang': 4, 'Lê Minh Khoa': 3, 'Võ Mỹ Duyên': 1, 'Phan Mai': 6, 'Nguyễn Khánh Vy': 9, 'Hoàng Quốc Bình': 4, 'Lương Thu Trang': 3, 'Đặng Thanh Tùng': 2 };
/* Dữ liệu chung, mọi màn phải khớp. Hạn chấm = thứ Tư tuần sau tuần thi: W1 SEP → 09/09/26 (đã quá), W2 SEP → 16/09/26, W3 SEP → 23/09/26. */
const DL = {
  nay: '14/09/26', tuan: 'W3 SEP',
  /* bài còn phải chấm: [lớp, tuần thi, số bài] ; tổng = số ở nút "Chấm Test n" */
  cham: {
    'Trần Ngọc Hà': [['MB FT 102', 'W1 SEP', 3], ['MB FT 101', 'W2 SEP', 8], ['MB FOU 12', 'W2 SEP', 3]],
    'Cao Khánh Linh': [['MB FT 101', 'W2 SEP', 10], ['MB FT 102', 'W2 SEP', 2], ['CP FT 05', 'W2 SEP', 3]],
    'Lê Minh Khoa': [['MB FT 101', 'W2 SEP', 4], ['MB FT RF 12', 'W2 SEP', 2]],
    'Phạm Thu Trang': [['MB FT 101', 'W2 SEP', 5], ['MB FT 101', 'W3 SEP', 6], ['MB FT 102', 'W3 SEP', 3]],
  },
  hv: {
    'Trịnh Bảo Ngọc': { lop: 'MB FT 101', mt: 'MT1', diem: '5.0', kyVong: '5.5', target: '6.5', sos: 2, kn: ['R', 'W'] },
    'Lê Quang Huy': { lop: 'MB FT 101', mt: 'MT3', diem: '6.5', mtKe: 'MT4 · W2 OCT', viPham: 3 },
    'Kiều Thảo Nhi': { lop: 'MB FT 101', sos: 3, kn: ['L', 'R', 'W', 'S'] },
    'Ngô Bảo Châu': { lop: 'MB FT 101', sos: 3, kn: ['L', 'R', 'W', 'S'] },
    'Vũ Hải Đăng': { lop: 'MB FT 101', viPham: 1, hanVp: '08/09/26' },
    'Kiều Minh Đức': { lop: 'MB FT 101', viPham: 2, hanVp: '16/09/26' },
    'Đinh Gia Huy': { lop: 'MB FT RF 12', lopCu: 'MB FT 101' },
  },
};
const manNay = () => Y[yDang]?.man[manDang];
const goi = (ten, ...a) => (CHUNG[ten] ? CHUNG[ten](...a) : bao('Chỗ này mở ở màn khác'));
const chu = (e, s) => (e.textContent || '').trim().startsWith(s);
const tim = (sel, s, g = goc) => $$(sel, g).find((e) => chu(e, s));
const html = (s) => { const t = document.createElement('template'); t.innerHTML = s.trim(); return t.content.firstElementChild; };
const NEN = (ten) => { const d = document.createElement('div'); d.innerHTML = $('#nen-' + ten).innerHTML; $$('a[href]', d).forEach((a) => a.setAttribute('href', '#')); return d; };
let yDang = 0, manDang = 0, dangXoa = [];
function khiRoi(f) { dangXoa.push(f); }
function mo(y, m = 0, bu) {
  const iy = Y.findIndex((x) => x.so === String(y)), im = iy < 0 ? -1 : typeof m === 'string' && !/^\d+$/.test(m) ? Y[iy].man.findIndex((x) => x.id === m) : +m;
  if (!Y[iy]?.man[im]) { if (goc.firstChild) bao('Chỗ này mở ở màn khác'); return; }
  if (goc.contains(document.activeElement)) document.activeElement.blur(); /* rời ô là lưu: lưu trước khi dữ liệu của màn cũ được dọn */
  dangXoa.splice(0).forEach((f) => f());
  yDang = iy; manDang = im; const o = manNay();
  goc.innerHTML = $('#nen-' + (bu?.nen || o.nen)).innerHTML;
  $$('a[href]', goc).forEach((a) => a.setAttribute('href', '#'));
  chung(o);
  goc.querySelector('main')?.scrollTo?.(0, 0); /* trước ve: màn tự cuộn tới lớp vừa bấm thì giữ chỗ đó */
  o.ve?.(goc, bu); CHUNG.c?.soDau(); veThanh();
  history.replaceState(null, '', `#${o.so || Y[iy].so}/${o.id}`);
}
/* Đồ dùng chung: hộp báo có Hoàn tác, một dòng Công việc, nút quay lại việc chính, một dòng Tuyến — đúng class của web */
const V = '<svg viewBox="0 0 12 12"><path d="M2.5 6.2l2.3 2.3 4.7-4.9"/></svg>';
function bao(chuBao, hoan) {
  $('.vung-toast', goc)?.remove();
  const h = html(`<div class="vung-toast fixed right-4 z-[100] flex flex-col gap-2" style="bottom:1.25rem;left:1.5rem;right:auto" role="status"><div class="card flex items-center gap-3 border border-[color:var(--line-strong)] py-3 pl-4 pr-2 text-sm text-slate-100 shadow-xl"><span>${chuBao}</span>${hoan ? '<button type="button" class="btn btn-sm">Hoàn tác</button>' : ''}</div></div>`);
  goc.append(h); $('button', h)?.addEventListener('click', () => { h.remove(); hoan(); }); const g = setTimeout(() => h.remove(), 9000); khiRoi(() => clearTimeout(g));
}
const S_LOP = { 1: 'bg-[color:var(--surface)] border border-sos1 text-sos1-chu', 2: 'border border-sos2 bg-[color:var(--sos2-nen)] text-sos2-chu', 3: 'border border-[color:var(--sos3-vien)] bg-[color:var(--sos3-nen)] text-[color:var(--sos3-tren)]' };
const sos = (n) => `<span class="cv-nhan ${S_LOP[n]}">S${n}</span>`;
const kn = (...a) => `<span class="cv-kn-nhom">${a.map((x) => `<span class="cv-kn">${x}</span>`).join('')}</span>`;
const dongCv = ({ lop, ten, nhan = '', viec, them = '', luot = '', han = '', qua, khoa, chon, moi }) => `<li class="cvA-sub"><div class="cvA-sub"><div class="cvA-v ${chon ? 'dang-chon' : ''} ${moi ? 'k-moi' : ''}" ${khoa ? `data-mo="${khoa}" tabindex="0"` : ''}><span class="cvA-lop">${lop}</span><span class="cvA-ai"><button type="button" class="cvA-ten"><span>${ten}</span></button>${nhan}</span><span class="cvA-ct"><span class="cv-kt"><span class="cv-ten-viec">${viec}</span>${luot ? `<b class="cv-luot">${luot}</b>` : ''}${them}</span></span><span class="cvA-hn ${qua || ''}"><span>${han}</span></span></div></div></li>`;
const mucCv = (ten, n, dong) => `<section class="card cvA-sub overflow-clip p-0"><h2 class="relative m-0 flex min-h-[46px] items-center gap-x-2 pl-1.5 pr-5 text-[13px] font-medium leading-snug bg-[color:var(--surface-2)] border-b" style="border-bottom-color:var(--line)"><span class="grid h-7 w-7 shrink-0 place-items-center" aria-hidden="true"><svg width="10" height="10" viewBox="0 0 10 10"><path d="M1 7l4-4 4 4" fill="none" stroke="currentColor" stroke-width="1.6"/></svg></span><span class="min-w-0 text-[16px] font-bold text-[color:var(--text)]">${ten}</span><b class="ml-1 font-semibold tabular-nums">${n}</b></h2><div class="cvA-sub"><ul class="cvA-sub">${dong}</ul></div></section>`;
const nutVe = (f) => { const b = html(`<div class="k-moi flex min-w-0 basis-full flex-wrap items-center gap-2"><button type="button" class="inline-flex min-h-[44px] min-w-0 max-w-full appearance-none items-center gap-1 rounded-md border bg-transparent px-2.5 text-left text-sm font-semibold text-[color:var(--accent)] hover:bg-[color:var(--accent-soft)] sm:min-h-9" style="border-color:var(--line-strong)"><span aria-hidden="true" class="shrink-0 text-[16px] leading-none">‹</span>Quay lại việc chính</button></div>`); $('button', b).addEventListener('click', f); return b; };
/* tt: xong | dang | cho | bo ; con: thụt vào ; nay: đang xem */
const buoc = ({ tt, ten, ng = '', ct = '', han = '', con, nay, bam, moi, lopHan = '' }) => `<li class="tb ${tt} ${con ? 'con' : ''} ${nay ? 'nay' : ''} ${moi ? 'k-moi' : ''}"><span class="tb-dau" aria-hidden="true">${tt === 'xong' ? V : tt === 'bo' ? '<svg viewBox="0 0 12 12"><path d="M3 6h6"/></svg>' : ''}</span><span class="tb-ten">${bam ? `<button type="button" class="tb-lk" data-bam="${bam}">${ten}</button>` : ten}</span><span class="tb-ng">${ng === 'Bạn' ? '<span class="ban">Bạn</span>' : ng}</span><span class="tb-ct">${ct}</span><span class="tb-ngay ${lopHan}">${han}</span><span></span></li>`;
const nhomTn = (t) => `<li class="nhom"><span>${t}</span></li>`;
const tuyen = (tien, dong) => `<section class="tn muc-pn" aria-label="Tuyến"><div class="tn-dau"><h3 class="muc-h">Tuyến</h3><span class="phai"><span class="tien">${tien}</span></span></div><ul class="tn-ds">${dong}</ul></section>`;
/* Hộp đoạn chọn một, ô có nhãn, panel bên phải mở ngay trên trang hồ sơ (đúng khung panel của web) */
const doan = (ten, ds, i, ma = 'dn') => `<div role="group" aria-label="${ten}" class="inline-flex h-9 max-w-full shrink-0 overflow-hidden rounded-lg border" style="border-color:var(--line-strong)">${ds.map((t, k) => `<button type="button" data-${ma}="${k}" aria-pressed="${k === i}" class="inline-flex min-w-0 items-center gap-1.5 whitespace-nowrap px-3 text-sm ${k ? 'border-l' : ''} ${k === i ? 'bg-[color:var(--accent-soft)] font-bold text-slate-100 shadow-[inset_0_-2px_0_var(--accent)]' : 'bg-transparent font-medium text-slate-400 hover:text-slate-200'}" style="border-color:var(--line-strong)"><span class="min-w-0 truncate">${t}</span></button>`).join('')}</div>`;
const oNhan = (nhan, than, bat) => `<div class="block min-w-0"><span class="mb-2 flex text-[14px] font-bold leading-snug text-[color:var(--text)]">${nhan}${bat ? '<span aria-hidden="true" class="text-bad">&nbsp;*</span>' : ''}</span>${than}</div>`;
/* mọi màn: tên mới, bỏ mục Tutor, đúng người theo vai, thứ tự đầu trang, bấm đầu trang thì sang màn cùng vai */
const TEN_MOI = [[/^(Học viên & Lớp|Danh sách học sinh)$/, 'Danh sách Học Viên'], [/^Case (&|và) (P|p)hương án$/, 'Học thuật'], [/^Ý thức (&|và) phối hợp$/i, 'Ý thức & PH']];
function chung(o) {
  const w = document.createTreeWalker(goc, 4); for (let n; (n = w.nextNode());) { const t = n.textContent.trim(); TEN_MOI.forEach(([a, b]) => { if (a.test(t)) n.textContent = n.textContent.replace(t, b); }); }
  $$('header a, header button, nav a, nav button', goc).filter((a) => a.textContent.trim() === 'Tutor').forEach((a) => (a.closest('li') || a).remove());
  const toi = o.toi || TOI[o.vai], tk = $('[data-hd=tai-khoan]', goc);
  if (tk) { tk.setAttribute('aria-label', 'Tài khoản ' + toi); const [ma, ten] = $$('span', tk); ma.textContent = toi.split(' ').slice(-2).map((x) => x[0]).join(''); if (ten) ten.textContent = toi; }
  const ch = $('header button[aria-label^="Thông báo"]', goc); if (ch) { const tin = SO_TIN[toi]; $('.cham-chuong', ch)?.remove(); ch.setAttribute('aria-label', tin ? `Thông báo, ${tin} tin mới` : 'Thông báo'); if (tin) ch.insertAdjacentHTML('beforeend', `<span aria-hidden="true" class="cham-chuong">${tin}</span>`); CHUNG.b?.chuong?.(ch, o.vai, toi); }
  const nav = $('header nav', goc); if (!nav) return;
  const muc = Object.fromEntries([['ds', 'hoc-vien'], ['cv', 'cong-viec'], ['test', 'test'], ['tq', 'tong-quan'], ['pt', 'phan-tich']].map(([k, d]) => [k, $(`[data-hd=nav-${d}]`, nav)]));
  if (/^GV/.test(o.vai) && muc.ds) nav.prepend(muc.ds, muc.cv, muc.test);
  if (o.trang && muc[o.trang]) { const cu = $('[aria-current=page]', nav), moi = muc[o.trang]; if (cu && cu !== moi) { const c = cu.className; cu.className = moi.className; moi.className = c; cu.removeAttribute('aria-current'); moi.setAttribute('aria-current', 'page'); } }
  const so = muc.cv && SO_VIEC[toi]; if (so) { $$('span', muc.cv).forEach((x) => x.remove()); if (so[0]) muc.cv.insertAdjacentHTML('beforeend', `<span aria-hidden="true" title="${so[0]} việc cần làm ngay, ${so[1]} quá hạn" class="ml-1.5 inline-flex h-[22px] items-center whitespace-nowrap rounded-full border px-2 text-xs font-semibold leading-none min-w-[1.25rem] justify-center tabular-nums ${so[1] ? 'border-late-line bg-late-bg text-late' : 'border-transparent'}">${so[0]}</span>`); }
  Object.entries(muc).forEach(([k, a]) => a?.addEventListener('click', () => { for (const y of Y) { const i = y.man.findIndex((x) => x.trang === k && x.vai === o.vai && (x.toi ?? TOI[x.vai]) === toi); if (i >= 0) return mo(y.so, i); } bao('Vai này: trang đó không đổi'); }));
}
/* Khối đầu của mọi khung việc: ô trái là nút, bên phải là các ô có nhãn. o = [[nhãn, chữ, 'han' | 'theo' | '']] */
const khoiDau = (trai, o) => `<div class="kgv mt-4 ${trai ? 'co-ht' : ''} ${o.some((x) => x[2] === 'theo') ? '' : 'mot-hang'}">${trai ? `<span class="kgv-ht">${trai}</span>` : ''}${o.map(([nhan, gt, loai = 'pt']) => `<div class="kgv-o kgv-${loai}"><span class="kgv-nhan">${nhan}</span><span class="kgv-gt">${gt}</span></div>`).join('')}</div>`;
/* Khung việc. Đứng ở trang Công việc (.cv-trang) thì ghim bên phải, danh sách co lại, cột hạng mục thu về biểu tượng ; ở trang khác thì mở đè như cũ.
   Đóng khung thì trang nhận tin 'dongkhung' và trở lại nguyên như trước khi mở. */
function moPanel({ ten, phu = '', phai = '', than, chan = '', rong = 'lg:w-[60vw]' }) {
  const trang = $('.cv-trang', goc), cu = $('.k-pn', goc), thu = cu?.thu ?? trang?.hasAttribute('data-thu'); cu?.dong(1);
  const p = html(`<div class="k-pn ${trang ? 'k-ghim cv-phai' : 'fixed inset-x-0 !mt-0 z-50 flex justify-end'}" ${trang ? 'role="region"' : 'role="dialog" aria-modal="true" style="top:var(--k-dau,100px);bottom:0"'} aria-label="${ten.replace(/<[^>]+>/g, '')}">${trang ? '' : '<div class="absolute inset-0 bg-black/60" data-dong></div>'}<div tabindex="-1" data-pn="viec" class="relative flex h-full w-full flex-col rounded-none border-l shadow-2xl -outline-offset-2 sm:w-[720px] sm:max-w-full ${rong}" style="background:var(--surface);border-color:var(--line-strong)"><header class="flex min-h-[52px] shrink-0 items-start gap-x-3.5 border-b py-2 pl-5 pr-2" style="border-color:var(--line)"><div class="min-w-0 flex-1"><h2 class="m-0 flex min-h-9 flex-wrap items-center gap-2.5 text-[18px] font-bold leading-snug text-slate-100">${ten}</h2>${phu ? `<p class="m-0 pb-1 text-sm leading-snug text-dim">${phu}</p>` : ''}</div><span class="ml-auto flex shrink-0 items-center gap-1">${phai}<button type="button" data-dong aria-label="Đóng" class="grid h-9 w-9 shrink-0 cursor-pointer place-items-center rounded-lg border-0 bg-transparent p-0 text-[16px] leading-none text-dim hover:text-[color:var(--text)]">✕</button></span></header><div class="pn-than min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-5">${than}</div>${chan ? `<footer class="shrink-0 border-t" style="border-color:var(--line);background:var(--surface)"><div class="flex min-h-[52px] flex-wrap items-center gap-2 px-5 py-2">${chan}</div></footer>` : ''}</div></div>`);
  if (trang) { trang.append(p); trang.classList.add('co-pn'); trang.dataset.thu = ''; p.thu = thu; } else { $('.vung-toast', goc)?.before(p); if (!p.isConnected) goc.firstElementChild.append(p); }
  /* thay = có khung khác vào ngay chỗ này, trang giữ nguyên cỡ */
  const dong = (thay) => { document.removeEventListener('keydown', esc); if (!p.isConnected) return; p.remove(); if (!trang || thay === 1) return; trang.classList.remove('co-pn'); if (!thu) delete trang.dataset.thu; trang.dispatchEvent(new Event('dongkhung', { bubbles: true })); };
  const esc = (e) => { if (e.key === 'Escape' && !$('.k-hop', goc)) dong(); }; /* hộp nhỏ đang mở thì Esc chỉ đóng hộp đó */
  document.addEventListener('keydown', esc); khiRoi(() => document.removeEventListener('keydown', esc));
  /* trang danh sách đặt trang.viecTiep = () => hàm mở việc kế (hết thì null) ; nút đứng cuối chân mọi khung ghim. Ruột khung đổi thì trang nhận tin 'khungdoi' để tô đúng dòng */
  if (trang) { const sua = () => { const f = $('footer > div', p), b = $('[data-tiep]', p), ke = trang.viecTiep?.(); if (f && ke && !b) f.insertAdjacentHTML('beforeend', `<button type="button" class="btn ${$('.btn-primary', f) ? '' : 'btn-primary'}" data-tiep>Việc tiếp ›</button>`); else if (b && !ke) b.remove(); trang.dispatchEvent(new Event('khungdoi')); }; new MutationObserver(sua).observe(p, { childList: true, subtree: true }); sua(); }
  p.addEventListener('click', (e) => { if (e.target.closest('[data-tiep]')) return void trang.viecTiep?.()?.(); if (e.target.closest('[data-dong]')) dong(); }); p.dong = dong; $('[data-pn]', p).focus(); return p;
}
/* hộp nhỏ mở ngay dưới chỗ vừa bấm ; thiếu chỗ thì lên trên, trên dưới đều thiếu thì sang bên. Hộp dài thêm thì tự đẩy lên, không tụt quá đáy */
function hopNho(neo, { nhan, than, rong = 320 }) {
  $('.k-hop', goc)?.dong(); const r = neo.getBoundingClientRect(), h = html(`<div class="k-hop z-[60] fixed rounded-xl border shadow-2xl" role="dialog" aria-label="${nhan}" tabindex="-1" style="background:var(--surface);border-color:var(--line-strong);width:${rong}px">${than}</div>`);
  goc.append(h); const DAU = 104, day = innerHeight - 12, cao = h.offsetHeight, dat = (t) => h.style.setProperty('top', t + 'px', 'important'); let tren = r.bottom + 6, trai = Math.max(8, Math.min(r.left, innerWidth - rong - 16));
  if (tren + cao > day) { tren = r.top - cao - 6; if (tren < DAU) { Object.assign(h.style, { maxHeight: day - DAU + 'px', overflowY: 'auto' }); const ben = r.left - rong - 10; trai = ben >= 12 ? ben : Math.min(r.right + 10, innerWidth - rong - 16); tren = Math.max(DAU, Math.min(r.top - 60, day - Math.min(cao, day - DAU))); } }
  dat(tren); h.style.left = trai + 'px';
  const co = new ResizeObserver(() => { const q = h.getBoundingClientRect(); if (q.bottom > day + 1) dat(Math.max(DAU, day - q.height)); }); co.observe(h);
  const ngoai = (e) => { if (!h.contains(e.target) && !neo.contains(e.target)) h.dong(); }, esc = (e) => { if (e.key === 'Escape') { h.dong(); neo.focus?.(); } };
  h.dong = () => { co.disconnect(); h.remove(); document.removeEventListener('mousedown', ngoai); document.removeEventListener('keydown', esc); };
  document.addEventListener('mousedown', ngoai); document.addEventListener('keydown', esc); khiRoi(h.dong);
  $$('[data-dong-hop]', h).forEach((b) => b.addEventListener('click', h.dong)); ($('input,textarea,select,[data-dau]', h) || h).focus(); return h;
}
/* Ô có dòng mở đầu: nhãn có sẵn, ví dụ mờ ở dòng nào chưa gõ. Chỉ có nhãn = ô rỗng. */
const MO_TA = (a, b, c) => [['Phần cần cải thiện', a], ['Nguyên nhân', b], ['Ví dụ', c]];
const KQ = [['Tiến bộ', 'Matching Headings đúng 4/7, trước 2/7'], ['Vấn đề tồn đọng', 'hết giờ ở Passage 3']];
const MAU = {
  L: MO_TA('Section 3, điền bảng, đúng 3/10', 'nghe được từ khoá nhưng không kịp ghi', '"accommodation" viết sai 2 lần'),
  R: MO_TA('Passage 3, True/False/Not Given, đúng 2/6', 'đọc chậm, đoán theo từ giống', 'câu 31, 33 bỏ trống'),
  W1: MO_TA('thân bài chỉ kể số, chưa so sánh', 'chưa biết chọn số nổi bật', 'viết đủ 12 số của bảng'),
  W2: MO_TA('thân bài 2 chưa có ví dụ', 'chưa lập dàn ý, câu phức sai', '"people is", lặp "important" 5 lần'),
  S: MO_TA('Part 2 nói được 50 giây', 'thiếu ý, hay dừng để sửa', '"he go", bỏ đuôi -s'),
  thang: KQ, cuoi: KQ,
};
function oMau(o, m, doi = () => {}) {
  o.classList.remove('trong'); o.classList.add('o-mau', 'k-moi'); delete o.dataset.goiY; o.innerHTML = m.map(([a]) => `<div>${a}:&nbsp;</div>`).join('');
  const chuD = (d) => d.textContent.replaceAll('\u00a0', ' '), than = (d) => { const x = m.find(([a]) => chuD(d).startsWith(a + ':')); return x ? chuD(d).slice(x[0].length + 1).trim() : chuD(d).trim(); };
  const soi = () => { const da = new Set(); [...o.children].forEach((d) => { const x = m.find(([a]) => chuD(d).trim().startsWith(a + ':')); if (x && !than(d) && !da.has(x[0])) d.dataset.vd = x[1]; else delete d.dataset.vd; if (x) da.add(x[0]); }); doi(!v().length); };
  const v = () => [...o.children].map(than).filter(Boolean);
  o.addEventListener('input', soi);
  o.addEventListener('focus', () => { const d = [...o.children].find((x) => x.dataset.vd) || o.lastChild; if (!d) return; const r = document.createRange(); r.selectNodeContents(d); r.collapse(false); const s = getSelection(); s.removeAllRanges(); s.addRange(r); });
  o.addEventListener('paste', (e) => { e.preventDefault(); document.execCommand('insertText', false, e.clipboardData.getData('text/plain')); });
  soi(); return { rong: () => !v().length, dat: (ds) => { [...o.children].forEach((d, i) => { if (ds[i]) d.textContent = `${m[i][0]}: ${ds[i]}`; }); soi(); } };
}
/* Người trong các mẫu ③ ④ ⑤ ⑧: một bộ tên cho mọi màn */
const HA = 'Trần Ngọc Hà', LINH = 'Cao Khánh Linh', KHOA = 'Lê Minh Khoa', THUTRANG = 'Phạm Thu Trang', MAI = 'Phan Mai', VY = 'Nguyễn Khánh Vy', BINH = 'Hoàng Quốc Bình', XEPLICH = 'Lương Thu Trang';
const anh = (n, day) => { const w = n.split(' '); return `<span class="nguoi-anh"><span class="anh-nguoi" data-co="24" aria-hidden="true">${w.slice(-2).map((x) => x[0]).join('')}</span><b>${day ? n : w.at(-1)}</b></span>`; };
const dsAnh = (ds, m = 4) => `<span class="ds-nguoi">${ds.slice(0, m).map((n) => anh(n)).join('')}${ds.length > m ? `<b class="du-rong">+${ds.length - m}</b><b class="du-hep">+${ds.length - m}</b>` : ''}</span>`;
const tenGon = (n) => `<span class="ten-du">${n}</span><span class="ten-gon">${n.split(' ').slice(-2).join(' ')}</span>`;
function veThanh() {
  const o = manNay(), co = (v) => Y.some((y) => y.man.some((m) => m.vai === v)), chon = (ma, nhan, ds) => `<select data-${ma} aria-label="${nhan}">${ds.map(([v, t, c]) => `<option value="${v}" ${c ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
  $('#k-y').innerHTML = `<b class="k-ten">Bản vẽ thử</b><span class="k-vai" role="group" aria-label="Xem như">${VAI.filter(co).map((v) => `<button type="button" data-v="${v}" aria-pressed="${v === o.vai}">${v}</button>`).join('')}</span>`
    + chon('y', 'Mục', Y.filter((y) => y.man.length).map((y) => [y.so, `${y.so}. ${y.ten}`, y === Y[yDang]]))
    + chon('m', 'Màn', Y[yDang].man.map((m, i) => [i, m.ten + (Y[yDang].man.some((x) => x.vai !== m.vai) ? ` · ${m.vai}` : ''), i === manDang]))
    + `<button type="button" data-buoc="-1" aria-label="Màn trước">‹</button><button type="button" data-buoc="1" aria-label="Màn sau">›</button><button type="button" class="cuoi" data-toi aria-pressed="${document.documentElement.dataset.theme === 'dark'}">Tối</button><button type="button" data-soi aria-pressed="${document.body.classList.contains('k-soi')}">Chỗ mới</button>`;
}
const moiMan = () => Y.flatMap((y) => y.man.map((m, i) => [y.so, i, m]));
document.addEventListener('change', (e) => { const s = e.target; if (s.matches('.k-thanh [data-y]')) mo(s.value); else if (s.matches('.k-thanh [data-m]')) mo(Y[yDang].so, +s.value); });
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href="#"]'); if (a) e.preventDefault();
  const k = e.target.closest('.k-thanh button'); if (!k) return;
  const ds = moiMan(), nay = ds.findIndex(([y, i]) => y === Y[yDang].so && i === manDang);
  if (k.dataset.v) { const d = ds.find(([y, , m]) => y === Y[yDang].so && m.vai === k.dataset.v) || ds.find(([, , m]) => m.vai === k.dataset.v); if (d) mo(d[0], d[1]); }
  else if (k.dataset.buoc) { const d = ds[(nay + +k.dataset.buoc + ds.length) % ds.length]; mo(d[0], d[1]); }
  else if ('toi' in k.dataset) { const r = document.documentElement; r.dataset.theme = r.dataset.theme === 'dark' ? 'light' : 'dark'; veThanh(); }
  else if ('soi' in k.dataset) { document.body.classList.toggle('k-soi'); veThanh(); }
});
