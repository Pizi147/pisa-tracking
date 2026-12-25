/* Khung bấm thử v74: đổi ý, đổi màn, đánh dấu chỗ mới. Mỗi ý đăng ký qua Y.push({ so, ten, man:[{id,ten,nen,ve}] }). */
const $ = (s, g = document) => g.querySelector(s), $$ = (s, g = document) => [...g.querySelectorAll(s)];
const goc = $('#root'), Y = [];
const chu = (e, s) => (e.textContent || '').trim().startsWith(s);
const tim = (sel, s, g = goc) => $$(sel, g).find((e) => chu(e, s));
const html = (s) => { const t = document.createElement('template'); t.innerHTML = s.trim(); return t.content.firstElementChild; };
const NEN = (ten) => { const d = document.createElement('div'); d.innerHTML = $('#nen-' + ten).innerHTML; $$('a[href]', d).forEach((a) => a.setAttribute('href', '#')); return d; };
let yDang = 0, manDang = 0, dangXoa = [];
function khiRoi(f) { dangXoa.push(f); }
function mo(y, m = 0, bu) {
  dangXoa.splice(0).forEach((f) => f());
  yDang = Y.findIndex((x) => x.so === y); manDang = typeof m === 'string' ? Y[yDang].man.findIndex((x) => x.id === m) : m;
  const o = Y[yDang].man[manDang];
  goc.innerHTML = $('#nen-' + (bu?.nen || o.nen)).innerHTML;
  $$('a[href]', goc).forEach((a) => a.setAttribute('href', '#'));
  chung();
  o.ve?.(goc, bu); veThanh();
  history.replaceState(null, '', `#${y}/${o.id}`);
  goc.querySelector('main')?.scrollTo?.(0, 0);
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
/* mọi màn: tên trang mới (đã chốt), bỏ mục Tutor (⑦) */
function chung() { const w = document.createTreeWalker(goc, 4), bo = []; for (let n; (n = w.nextNode());) if (/^Học viên & Lớp$/.test(n.textContent.trim())) n.textContent = 'Danh sách học sinh'; $$('header a, header button, nav a, nav button', goc).forEach((a) => { if (a.textContent.trim() === 'Tutor') bo.push(a); }); bo.forEach((a) => (a.closest('li') || a).remove()); }
function moPanel({ ten, phu = '', phai = '', than, chan = '', rong = 'lg:w-[60vw]' }) {
  $('.k-pn', goc)?.remove();
  const p = html(`<div class="k-pn fixed inset-x-0 !mt-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="${ten.replace(/<[^>]+>/g, '')}" style="top:var(--k-dau,148px);bottom:0"><div class="absolute inset-0 bg-black/60" data-dong></div><div tabindex="-1" data-pn="viec" class="relative flex h-full w-full flex-col rounded-none border-l shadow-2xl -outline-offset-2 sm:w-[720px] sm:max-w-full ${rong}" style="background:var(--surface);border-color:var(--line-strong)"><header class="flex min-h-[52px] shrink-0 items-start gap-x-3.5 border-b py-2 pl-5 pr-2" style="border-color:var(--line)"><div class="min-w-0 flex-1"><h2 class="m-0 flex min-h-9 flex-wrap items-center gap-2.5 text-[18px] font-bold leading-snug text-slate-100">${ten}</h2>${phu ? `<p class="m-0 pb-1 text-sm leading-snug text-dim">${phu}</p>` : ''}</div><span class="ml-auto flex shrink-0 items-center gap-1">${phai}<button type="button" data-dong aria-label="Đóng" class="grid h-9 w-9 shrink-0 cursor-pointer place-items-center rounded-lg border-0 bg-transparent p-0 text-[16px] leading-none text-dim hover:text-[color:var(--text)]">✕</button></span></header><div class="pn-than min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-5">${than}</div>${chan ? `<footer class="shrink-0 border-t" style="border-color:var(--line);background:var(--surface)"><div class="flex min-h-[52px] flex-wrap items-center gap-2 px-5 py-2">${chan}</div></footer>` : ''}</div></div>`);
  $('.vung-toast', goc)?.before(p); if (!p.isConnected) goc.firstElementChild.append(p);
  const dong = () => { p.remove(); document.removeEventListener('keydown', esc); }, esc = (e) => { if (e.key === 'Escape') dong(); };
  document.addEventListener('keydown', esc); khiRoi(() => document.removeEventListener('keydown', esc));
  p.addEventListener('click', (e) => { if (e.target.closest('[data-dong]')) dong(); }); p.dong = dong; $('[data-pn]', p).focus(); return p;
}
/* hộp nhỏ mở ngay dưới chỗ vừa bấm */
function hopNho(neo, { nhan, than, rong = 320 }) {
  $('.k-hop', goc)?.dong(); const r = neo.getBoundingClientRect(), h = html(`<div class="k-hop z-[60] fixed rounded-xl border shadow-2xl" role="dialog" aria-label="${nhan}" tabindex="-1" style="background:var(--surface);border-color:var(--line-strong);width:${rong}px">${than}</div>`);
  goc.append(h); const cao = h.offsetHeight, tren = r.bottom + 6 + cao > innerHeight - 8 ? Math.max(100, Math.min(r.top - cao - 6, innerHeight - cao - 8)) : r.bottom + 6;
  h.style.setProperty('top', tren + 'px', 'important'); h.style.left = Math.max(8, Math.min(r.left, innerWidth - rong - 16)) + 'px';
  const ngoai = (e) => { if (!h.contains(e.target) && !neo.contains(e.target)) h.dong(); }, esc = (e) => { if (e.key === 'Escape') { h.dong(); neo.focus?.(); } };
  h.dong = () => { h.remove(); document.removeEventListener('mousedown', ngoai); document.removeEventListener('keydown', esc); };
  document.addEventListener('mousedown', ngoai); document.addEventListener('keydown', esc); khiRoi(h.dong);
  $$('[data-dong-hop]', h).forEach((b) => b.addEventListener('click', h.dong)); ($('input,textarea,select,[data-dau]', h) || h).focus(); return h;
}
/* Công việc: mọi dòng chấm bài thành một dòng "Chấm Test". Số nhóm = số dòng thật. */
function gopCham(g, { con, han, qua = true, lop, bam, theoLop = {} }) {
  const cu = $$('[data-khoa^="score"]', g), nha = cu[0]?.closest('section'); cu.forEach((d) => d.closest('li').remove());
  const ul = $('ul', nha), d = html(dongCv({ lop, ten: 'Chấm Test', viec: `Còn ${con} bài`, han, qua: qua ? 'qua' : '', khoa: 'cham', moi: true })); ul.prepend(d);
  $$('.cv-m', g).filter((b) => /Chấm bài/.test(b.getAttribute('aria-label') || '')).forEach((b) => b.remove());
  { const b = $$('header a, header button', g).find((a) => chu(a, 'Công việc')), so = b && $$('*', b).find((x) => !x.children.length && /^\d+$/.test(x.textContent.trim())); if (so) so.textContent = +so.textContent - (cu.length - 1); }
  /* cột "Lớp của tôi": một tên, một cách đếm (số bài) */
  $$('button[aria-label*="Chấm bài"]', g).filter((b) => !b.closest('.cv-m')).forEach((b) => { const k = Object.keys(theoLop).find((x) => b.getAttribute('aria-label').includes(x)), t = [...b.querySelectorAll('*'), b].flatMap((e) => [...e.childNodes]).filter((n) => n.nodeType === 3 && n.textContent.trim()); t.forEach((n) => { if (/Chấm.bài/.test(n.textContent)) n.textContent = 'Chấm Test'; else if (k && /^\d+$/.test(n.textContent.trim())) n.textContent = theoLop[k]; }); if (k) { b.title = `${theoLop[k]} bài`; b.setAttribute('aria-label', `Chấm Test · ${theoLop[k]} bài · ${k}`); } });
  khopHan(g); xepHan(g); $('.cvA-v', d).addEventListener('click', bam); return $('.cvA-v', d);
}
function demCv(g) {
  let tong = 0, qh = 0;
  $$('section', g).filter((s) => $('.cvA-v', s) && $('h2', s)).forEach((s) => { const n = $$('.cvA-v', s).filter((v) => !v.closest('li')?.parentElement.closest('li')).length, h = $('h2', s), so = $('.tabular-nums', h); if (so) so.textContent = n; tong += n; if (/^Quá hạn/.test(h.textContent.trim())) qh = n; });
  $$('h2', g).filter((h) => { const s = h.closest('section'); return s && !$('.cvA-v', s); }).forEach((h) => { tong += +$('.tabular-nums', h)?.textContent || 0; });
  const m0 = $('.cv-m-so', g); if (m0) m0.textContent = tong;
  const d = $('.cv-dem', g); if (d) { const b = $('b', d); if (b) b.textContent = tong; const q = $('.text-late b', d); if (q) q.textContent = qh; }
}
/* Danh sách của GVCN Trần Ngọc Hà, dùng chung cho ② ③ ⑤: 14 bài đã thi chưa có điểm nằm trong một dòng */
const cvHa = (g) => { gopCham(g, { con: 14, han: '08/07/26', lop: '3 lớp', bam: () => mo('①', 'gvcn', { k: 'qua', lop: 'MB FT 101' }) }); xepHan(g); };
/* một hạn cho một việc, ai mở cũng thấy như nhau: kết quả PA của Lý Minh Châu 17/09, Mô tả Case MT2 của ba HV SOS 3 16/09, đều ở Tuần này */
function khopHan(g) {
  const thay = (e, ds) => { const w = document.createTreeWalker(e, 4); for (let n; (n = w.nextNode());) ds.forEach(([a, b]) => (n.textContent = n.textContent.replace(a, b))); };
  const tn = $$('section', g).find((s) => /^Tuần này/.test($('h2', s)?.textContent.trim() || '')), doi = (v, han, lop) => { thay(v, [[/\d\d\/09\/26/, han], [/quá hạn/, 'hạn']]); $('.cvA-hn', v).className = lop; if (tn) $('ul', tn).append(v.closest('li')); };
  $$('.cvA-v', g).forEach((v) => { const c = $('.cvA-ct', v)?.textContent || '', t = $('.cvA-ten', v); if (/^Kết quả PA/.test(c) && /Minh Châu/.test(t.textContent)) { thay(v, [[/W1\sSEP/, 'W1 AUG']]); doi(v, '17/09/26', 'cvA-hn'); } if (/^Mô tả Case/.test(c) && /^[45] HV/.test(t.textContent.trim())) { thay(t, [[/^[45] HV/, '3 HV']]); if (/quá hạn/.test($('.cvA-hn', v).textContent)) doi(v, '16/09/26', $('.cvA-hn[data-muc=sap], .cvA-hn.sap', g)?.className || 'cvA-hn'); } });
}
/* trong một nhóm: hạn gần đứng trên */
function xepHan(g) { const so = (d) => { const m = $('.cvA-hn', d)?.textContent.match(/(\d\d)\/(\d\d)\/(\d\d)/); return m ? +(m[3] + m[2] + m[1]) : 999999; }; $$('section', g).forEach((s) => { const ul = $('ul', s); if (ul && $('.cvA-v', ul)) [...ul.children].sort((a, b) => so(a) - so(b)).forEach((l) => ul.append(l)); }); demCv(g); }
/* Ô có dòng mở đầu: nhãn có sẵn, ví dụ mờ ở dòng nào chưa gõ. Chỉ có nhãn = ô rỗng. */
const MAU = {
  L: [['Sai ở', 'Section 3, điền bảng, đúng 3/10'], ['Vì', 'nghe được từ khoá nhưng không kịp ghi'], ['Ví dụ', '"accommodation" viết sai 2 lần']],
  R: [['Sai ở', 'Passage 3, True/False/Not Given, đúng 2/6'], ['Vì', 'đọc chậm, đoán theo từ giống'], ['Ví dụ', 'câu 31, 33 bỏ trống']],
  W1: [['Sai ở', 'thân bài chỉ kể số, chưa so sánh'], ['Vì', 'chưa biết chọn số nổi bật'], ['Ví dụ', 'viết đủ 12 số của bảng']],
  W2: [['Sai ở', 'thân bài 2 chưa có ví dụ'], ['Vì', 'chưa lập dàn ý, câu phức sai'], ['Ví dụ', '"people is", lặp "important" 5 lần']],
  S: [['Sai ở', 'Part 2 nói được 50 giây'], ['Vì', 'thiếu ý, hay dừng để sửa'], ['Ví dụ', '"he go", bỏ đuôi -s']],
  thang: [['Đã làm', '8 bài Matching Headings, chữa đủ'], ['Tiến bộ', 'đúng 4/7, trước 2/7'], ['Còn vướng', 'hết giờ ở Passage 3'], ['Tháng tới', '2 bài bấm giờ mỗi tuần']],
  cuoi: [['Đã làm', '12 đề Matching Headings, chữa đủ'], ['Tiến bộ', 'từ 5.0 lên 6.5'], ['Còn vướng', 'chậm ở Passage 3'], ['Tiếp theo', 'tự luyện 1 đề mỗi tuần']],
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
  $('#k-y').innerHTML = Y.map((y, i) => `<button type="button" data-y="${y.so}" aria-pressed="${i === yDang}">${y.so} · ${y.ten}</button>`).join('') +
    `<button type="button" class="cuoi" data-soi aria-pressed="${document.body.classList.contains('k-soi')}">Chỗ mới</button>`;
  $('#k-m').innerHTML = `<span class="nhan">Xem</span>` + Y[yDang].man.map((m, i) => m.an ? '' : `<button type="button" data-m="${i}" aria-pressed="${i === manDang}">${m.ten}</button>`).join('');
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href="#"]'); if (a) e.preventDefault();
  const k = e.target.closest('.k-thanh button'); if (!k) return;
  if (k.dataset.y) mo(k.dataset.y); else if (k.dataset.m) mo(Y[yDang].so, +k.dataset.m);
  else if ('soi' in k.dataset) { document.body.classList.toggle('k-soi'); veThanh(); }
});
