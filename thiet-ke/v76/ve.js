const $ = (s, g = document) => g.querySelector(s), $$ = (s, g = document) => [...g.querySelectorAll(s)], goc = $('#root');
const html = (s) => { const t = document.createElement('template'); t.innerHTML = s.trim(); return t.content.firstElementChild; };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const NGAN = { L: 'L', R: 'R', W: 'W', S: 'S' };
const chep = (x) => JSON.parse(JSON.stringify(x));
/* Chương trình lớp thường. kt: khong | tuan | lap ; bai: [tên, tuần] ; lop: số lớp đang chạy */
let P = [
  { ma: 'Pre FOU', ten: 'Pre Foundation', mon: ['Tổng hợp'], dat: 70, dai: 5, kt: 'tuan', bai: [['Final', 5]], lap: 6, lop: 1, dung: 1 },
  { ma: 'FOU', ten: 'Foundation', mon: ['L', 'R', 'G+V', 'P'], dat: 70, dai: 8, kt: 'tuan', bai: [['Progress', 4], ['Final', 8]], lap: 6, lop: 12, dung: 1 },
  { ma: 'BE', ten: 'Beginner', mon: ['L', 'R', 'W', 'S'], dat: 70, dai: 10, kt: 'tuan', bai: [['Progress', 5], ['Final', 10]], lap: 6, lop: 5, dung: 1 },
  { ma: 'ELE', ten: 'Elementary', mon: ['L', 'R', 'W', 'S'], dat: 70, dai: 10, kt: 'tuan', bai: [['Progress', 5], ['Final', 10]], lap: 6, lop: 2, dung: 1 },
  { ma: 'KET', ten: 'Key English Test', mon: ['L', 'S', 'R', 'W'], dat: 70, dai: null, kt: 'lap', bai: [['Checkpoint', 6]], lap: 6, lop: 0, dung: 1 },
  { ma: 'PET', ten: 'Preliminary English Test', mon: ['L', 'S', 'R', 'W'], dat: 70, dai: null, kt: 'lap', bai: [['Checkpoint', 6]], lap: 6, lop: 1, dung: 1 },
];
const ON = { ma: 'ON10', ten: 'Ôn vào 10', mon: ['Toán', 'Văn', 'Anh'], dat: 70, dai: null, kt: 'khong', bai: [], lap: 6, lop: 1, dung: 1, bc: 0 };
const coOn = () => { if (!P.some((p) => p.ma === 'ON10')) P.push(chep(ON)); };
const dai = (p) => (p.dai ? `${p.dai} tuần` : 'Liên tục');
const kt = (p) => (p.kt === 'khong' ? 'Không có Test' : p.kt === 'lap' ? `${p.bai[0]?.[0] || 'Checkpoint'} mỗi ${p.lap} tuần` : p.bai.map(([t, w]) => `${t} tuần ${w}`).join(' · '));
const mon = (p) => p.mon.join(' · ') || 'Không chia môn';

const O = 'inline-flex min-h-[34px] max-w-full items-center gap-1 rounded-md border border-[color:var(--o-nhap-vien)] bg-[color:var(--o-nhap-nen)] px-2.5 py-1 text-left text-sm text-slate-100 hover:border-[color:var(--accent)] focus-visible:border-[color:var(--accent)] cursor-pointer';
const DAU = 'mb-1 flex items-baseline gap-2 text-[13px] font-semibold text-slate-200';
const truong = (nhan, than, sao) => `<div class="block" role="group" aria-label="${nhan}"><span class="${DAU}">${nhan}${sao ? '<span class="text-bad" aria-hidden="true">*</span>' : ''}</span>${than}</div>`;
const doan = (nhan, ds, chon) => `<div class="flex flex-wrap gap-1.5" role="group" aria-label="${nhan}">${ds.map(([v, t]) => `<button type="button" data-chon="${v}" aria-pressed="${v === chon}" class="btn btn-sm gap-1 ${v === chon ? '!border-[color:var(--accent)] !bg-[color:var(--accent-soft)] text-slate-100' : ''}">${v === chon ? '<span aria-hidden="true">✓</span>' : ''}${t}</button>`).join('')}</div>`;

let dangXoa = [];
const dongHop = () => { $('.ct-hop', goc)?.remove(); dangXoa.splice(0).forEach((f) => f()); };
function bao(chu, nut, lam) {
  $('.ct-toast', goc)?.remove();
  const t = html(`<div class="ct-toast" role="status"><span>${chu}</span>${nut ? `<button type="button">${nut}</button>` : ''}</div>`);
  goc.append(t); $('button', t)?.addEventListener('click', () => { t.remove(); lam(); }); setTimeout(() => t.remove(), 9000);
}
/* ---- ô Môn: chip + gõ tên bất kỳ ---- */
const GOI = ['L', 'R', 'W', 'S', 'G+V', 'P', 'Toán', 'Văn', 'Anh', 'Lý', 'Hoá'];
function oMon(vung, p, doi) {
  const ve = (giu) => {
    vung.innerHTML = `<div class="ct-mon">${p.mon.map((m, i) => `<span class="ct-chip">${i ? `<button type="button" data-truoc="${i}" aria-label="Đưa ${esc(m)} lên trước">‹</button>` : ''}<b>${esc(m)}</b><button type="button" data-bo="${i}" aria-label="Bỏ môn ${esc(m)}">✕</button></span>`).join('')}
      <span class="ct-them"><input class="field" placeholder="+ Môn" aria-label="Thêm môn" maxlength="20" autocomplete="off"></span></div>`;
    const o = $('input', vung), them = (t) => { t = t.trim(); o.value = ''; if (t && !p.mon.some((m) => m.toLowerCase() === t.toLowerCase())) p.mon.push(t); ve(1); doi?.(); };
    const goi = () => {
      $('.ct-goi', vung)?.remove(); const q = o.value.trim(), con = GOI.filter((g) => !p.mon.includes(g) && g.toLowerCase().includes(q.toLowerCase()));
      const moi = q && !GOI.some((g) => g.toLowerCase() === q.toLowerCase()) && !p.mon.some((m) => m.toLowerCase() === q.toLowerCase());
      if (!q || (!con.length && !moi)) return;
      const h = html(`<div class="ct-goi">${moi ? `<button type="button" data-t="${esc(q)}">Thêm “${esc(q)}”</button>` : ''}${con.map((g) => `<button type="button" data-t="${g}">${g}</button>`).join('')}</div>`);
      o.after(h); $$('button', h).forEach((b) => b.addEventListener('mousedown', (e) => { e.preventDefault(); them(b.dataset.t); }));
    };
    o.addEventListener('input', goi);
    o.addEventListener('blur', () => { $('.ct-goi', vung)?.remove(); if (o.value.trim()) them(o.value); });
    o.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); them(o.value); } if (e.key === 'Backspace' && !o.value && p.mon.length) { p.mon.pop(); ve(1); doi?.(); } });
    $$('[data-bo]', vung).forEach((b) => b.addEventListener('click', () => { p.mon.splice(+b.dataset.bo, 1); ve(); doi?.(); }));
    $$('[data-truoc]', vung).forEach((b) => b.addEventListener('click', () => { const i = +b.dataset.truoc; [p.mon[i - 1], p.mon[i]] = [p.mon[i], p.mon[i - 1]]; ve(); doi?.(); }));
    if (giu) o.focus();
  }; ve();
}
/* ---- ô Độ dài ---- */
function oDai(vung, p, doi) {
  const ve = () => {
    vung.innerHTML = `<div class="flex flex-wrap items-center gap-3">${doan('Độ dài', [['so', 'Số tuần'], ['khong', 'Liên tục']], p.dai ? 'so' : 'khong')}${p.dai ? `<span class="flex items-center gap-2 text-sm text-dim"><input class="field w-20 tabular-nums" inputmode="numeric" aria-label="Số tuần" value="${p.dai}">tuần</span>` : ''}</div>`;
    $$('[data-chon]', vung).forEach((b) => b.addEventListener('click', () => { p.dai = b.dataset.chon === 'so' ? p.dai || 10 : null; ve(); doi?.(); }));
    $('input', vung)?.addEventListener('input', (e) => { p.dai = +e.target.value || 0; doi?.(1); });
  }; ve();
}
/* ---- ô Bài kiểm tra ---- */
function oBai(vung, p, doi) {
  const ve = () => {
    const than = p.kt === 'tuan' ? `<div class="ct-bai">${p.bai.map(([t, w], i) => `<div><input class="field" style="width:220px" data-ten="${i}" aria-label="Tên bài ${i + 1}" value="${esc(t)}">tuần<input class="field w-20 tabular-nums" inputmode="numeric" data-tuan="${i}" aria-label="Tuần của ${esc(t)}" value="${w}"><button type="button" class="ct-xoa" data-xoa="${i}" aria-label="Bỏ ${esc(t)}">✕</button></div>`).join('')}<div><button type="button" class="btn btn-sm min-h-[34px]" data-them>+ Bài</button></div></div>`
      : p.kt === 'lap' ? `<div class="ct-bai"><div><input class="field" style="width:220px" data-ten="0" aria-label="Tên bài" value="${esc(p.bai[0]?.[0] || 'Checkpoint')}">mỗi<input class="field w-20 tabular-nums" inputmode="numeric" data-lap aria-label="Lặp mỗi mấy tuần" value="${p.lap}">tuần</div></div>` : '';
    vung.innerHTML = doan('Mốc Test', [['khong', 'Không có Test'], ['tuan', 'Tuần cố định'], ['lap', 'Lặp mỗi n tuần']], p.kt) + than;
    $$('[data-chon]', vung).forEach((b) => b.addEventListener('click', () => { p.kt = b.dataset.chon; if (p.kt === 'tuan' && (!p.bai.length || p.bai[0][0] === 'Checkpoint')) p.bai = [['Progress', Math.max(1, Math.round((p.dai || 10) / 2))], ['Final', p.dai || 10]]; if (p.kt === 'lap') p.bai = [['Checkpoint', p.lap]]; ve(); doi?.(); }));
    $$('[data-ten]', vung).forEach((o) => o.addEventListener('input', () => { p.bai[+o.dataset.ten][0] = o.value; }));
    $$('[data-tuan]', vung).forEach((o) => o.addEventListener('input', () => { p.bai[+o.dataset.tuan][1] = +o.value || 0; }));
    $('[data-lap]', vung)?.addEventListener('input', (e) => { p.lap = +e.target.value || 0; });
    $$('[data-xoa]', vung).forEach((b) => b.addEventListener('click', () => { p.bai.splice(+b.dataset.xoa, 1); if (!p.bai.length) p.kt = 'khong'; ve(); doi?.(); }));
    $('[data-them]', vung)?.addEventListener('click', () => { p.bai.push([`Bài ${p.bai.length + 1}`, (p.bai.at(-1)?.[1] || 0) + 1]); ve(); $$('[data-ten]', vung).at(-1).select(); doi?.(); });
  }; ve();
}
const oDat = (vung, p) => { vung.innerHTML = `<span class="flex items-center gap-2 text-sm text-dim"><input class="field w-20 tabular-nums" inputmode="numeric" aria-label="Đạt từ" value="${p.dat}">%</span>`; $('input', vung).addEventListener('input', (e) => { p.dat = +e.target.value || 0; }); };
const loiCua = (p) => (!p.ten.trim() ? 'Chưa có tên' : p.dai === 0 ? 'Số tuần từ 1 đến 104' : p.kt === 'tuan' && p.bai.some(([t, w]) => !t.trim() || w < 1 || (p.dai && w > p.dai)) ? `Mỗi bài cần tên và tuần${p.dai ? ` từ 1 đến ${p.dai}` : ''}` : p.kt === 'lap' && (p.lap < 1 || p.lap > 52) ? 'Lặp mỗi 1 đến 52 tuần' : '');

/* ================= 1 · Quản trị › Chương trình ================= */
const COT = { ten: 'Tên', mon: 'Môn', dat: 'Đạt từ', dai: 'Độ dài', kt: 'Mốc Test' };
function veBang() {
  const tb = $$('tbody', goc)[0], [dau, mau] = $$('tr', tb); $$('span', dau).at(-1).textContent = P.length;
  const gat = $$('td', mau).at(-1).innerHTML;
  $$('tr', tb).slice(1).forEach((r) => r.remove()); const c = $$('col', tb.parentElement); c[1].style.width = '15.3%'; c[4].style.width = '26.8%';
  P.forEach((p, i) => {
    const o = (k, chu) => `<button type="button" class="${O}" data-o="${k}" data-i="${i}" aria-haspopup="dialog" aria-label="${COT[k]} · ${esc(p.ten)}">${chu}</button>`;
    tb.insertAdjacentHTML('beforeend', `<tr><td class="td pr-1">${o('ten', `${esc(p.ma)} · ${esc(p.ten)}`)}${p.kt === 'khong' ? '' : '<span class="mt-0.5 block text-xs text-slate-400">đúng / tổng</span>'}</td><td class="td pr-0">${o('mon', esc(mon(p)))}</td>
      <td class="td whitespace-nowrap">${p.kt === 'khong' ? '<span class="text-slate-400">—</span>' : o('dat', `${p.dat} %`)}</td><td class="td pr-0">${o('dai', dai(p))}</td><td class="td pr-0">${o('kt', esc(kt(p)))}</td>
      <td class="td text-center tabular-nums text-slate-300">${p.lop}</td><td class="td text-right">${gat}</td></tr>`);
  });
  $$('[data-o]', tb).forEach((b) => b.addEventListener('click', () => suaO(b, P[+b.dataset.i], b.dataset.o)));
  $$('[role=switch]', tb).forEach((b) => b.addEventListener('click', () => { const co = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', co); b.lastChild.textContent = co ? 'Có' : 'Không'; b.style.opacity = co ? 1 : .55; }));
}
function suaO(neo, goc0, k) {
  dongHop(); const p = chep(goc0), r = neo.getBoundingClientRect(), R = goc.getBoundingClientRect();
  const h = html(`<div class="ct-hop" role="dialog" aria-label="${COT[k]} · ${esc(p.ten)}"><h3>${COT[k]}<span>${esc(p.ma)} · ${esc(p.ten)}</span></h3><div data-vung></div>
    ${p.lop && k !== 'ten' ? `<div class="ct-ap" data-ap></div>` : ''}<p class="ct-loi" role="alert" hidden></p><div class="ct-chan"><button type="button" class="btn btn-sm min-h-[36px]" data-dong>Đóng</button><button type="button" class="btn btn-primary btn-sm min-h-[36px]" data-luu>Lưu</button></div></div>`);
  goc.append(h); const v = $('[data-vung]', h); let ap = 'sau';
  const dat = () => { let t = r.bottom - R.top + 6; if (t + h.offsetHeight > R.height - 12) { const len = r.top - R.top - h.offsetHeight - 6; t = len > 108 ? len : R.height - h.offsetHeight - 12; } h.style.top = `${t}px`; h.style.left = `${Math.min(r.left - R.left, R.width - 576)}px`; };
  if (k === 'mon') oMon(v, p, dat); else if (k === 'dai') oDai(v, p, dat); else if (k === 'kt') oBai(v, p, () => { veAp(); dat(); }); else if (k === 'dat') oDat(v, p);
  else { v.innerHTML = `<input class="field w-full" aria-label="Tên" value="${esc(p.ten)}">`; $('input', v).addEventListener('input', (e) => { p.ten = e.target.value; }); }
  function veAp() { const a = $('[data-ap]', h); if (!a) return; a.innerHTML = `<span class="${DAU}" style="margin:0">Áp cho</span>${doan('Áp cho', [['sau', 'Lớp mở sau'], ['chay', `Cả ${p.lop} lớp đang chạy`]], ap)}${ap === 'chay' ? `<p>${k === 'dat' ? 'Bài đã có điểm tính lại đạt, chưa đạt.' : 'Bài đã có điểm giữ nguyên.'}</p>` : ''}`; $$('[data-chon]', a).forEach((b) => b.addEventListener('click', () => { ap = b.dataset.chon; veAp(); dat(); })); }
  veAp(); dat(); (k === 'mon' ? h : $('input', h) || h).focus?.();
  const phim = (e) => { if (e.key === 'Escape') { dongHop(); neo.focus(); } }, ngoai = (e) => { if (!h.contains(e.target) && !neo.contains(e.target)) dongHop(); };
  document.addEventListener('keydown', phim); document.addEventListener('mousedown', ngoai); dangXoa.push(() => { document.removeEventListener('keydown', phim); document.removeEventListener('mousedown', ngoai); });
  $('[data-dong]', h).addEventListener('click', dongHop);
  $('[data-luu]', h).addEventListener('click', () => { const l = loiCua(p); if (l) { const e = $('.ct-loi', h); e.textContent = l; e.hidden = false; return; } const cu = chep(P), i = P.indexOf(goc0); P[i] = p; dongHop(); veBang(); bao(`Đã lưu ${esc(p.ma)}${ap === 'chay' ? `, áp cho ${p.lop} lớp đang chạy` : ''}`, 'Hoàn tác', () => { P = cu; veBang(); }); });
}
/* ---- panel Chương trình mới ---- */
const boDau = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd');
const maTu = (t) => { const w = boDau(t).toUpperCase().split(/[^A-Z0-9]+/).filter(Boolean); return (w.length > 1 ? w.map((x) => (/^\d+$/.test(x) ? x : x[0])).join('') : (w[0] || '').slice(0, 4)).slice(0, 6); };
const PN = (ten, than, chan) => `<div class="fixed inset-x-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="${ten}" style="top:101px;bottom:0"><div class="absolute inset-0 bg-black/60" data-dong></div>
  <div tabindex="-1" class="relative flex h-full w-full flex-col border-l shadow-2xl sm:w-[720px]" style="background:var(--surface);border-color:var(--line-strong)"><header class="flex min-h-[52px] shrink-0 items-center border-b py-2 pl-5 pr-2" style="border-color:var(--line)"><h2 class="m-0 text-[16px] font-bold text-slate-100">${ten}</h2><button type="button" class="ct-xoa" style="margin-left:auto" data-dong aria-label="Đóng">✕</button></header>
  <div class="min-h-0 flex-1 overflow-y-auto px-5 pb-6 pt-4">${than}</div><footer class="flex shrink-0 items-center justify-between border-t px-5 py-2" style="border-color:var(--line)">${chan}</footer></div></div>`;
function moMoi(san) {
  const p = san ? chep(ON) : { ma: '', ten: '', mon: [], dat: 70, dai: null, kt: 'khong', bai: [], lap: 6, lop: 0, dung: 1, bc: 0 }; p.lop = 0; let tay = !!san;
  const d = html(PN('Chương trình mới', `<div class="ct-form"><div class="flex gap-4"><div style="flex:1">${truong('Tên', `<input class="field w-full" data-ten maxlength="60" value="${esc(p.ten)}">`, 1)}</div><div>${truong('Mã', `<input class="field w-28 uppercase tabular-nums" data-ma maxlength="6" value="${p.ma}">`, 1)}</div></div>
    ${truong('Môn', '<div data-mon></div>')}${truong('Độ dài', '<div data-dai></div>')}${truong('Mốc Test', '<div data-bai></div>')}<div data-dat0></div><div data-bc></div><p class="ct-loi" role="alert" hidden></p></div>`,
  '<button type="button" class="btn" data-dong>Đóng</button><button type="button" class="btn btn-primary" data-luu>Lưu</button>'));
  goc.append(d); const dong = () => { d.remove(); document.removeEventListener('keydown', phim); }, phim = (e) => { if (e.key === 'Escape') dong(); };
  document.addEventListener('keydown', phim); dangXoa.push(() => { d.remove(); document.removeEventListener('keydown', phim); });
  $$('[data-dong]', d).forEach((b) => b.addEventListener('click', dong));
  const ten = $('[data-ten]', d), ma = $('[data-ma]', d);
  ten.addEventListener('input', () => { p.ten = ten.value; if (!tay) { p.ma = maTu(p.ten); ma.value = p.ma; } });
  ma.addEventListener('input', () => { tay = !!ma.value; ma.value = boDau(ma.value).toUpperCase().replace(/[^A-Z0-9]/g, ''); p.ma = ma.value; });
  const vePhu = () => {
    const a = $('[data-dat0]', d); a.hidden = p.kt === 'khong'; a.innerHTML = p.kt === 'khong' ? '' : truong('Đạt từ', '<div data-dat></div>'); if (p.kt !== 'khong') oDat($('[data-dat]', a), p);
    const b = $('[data-bc]', d); b.innerHTML = p.kt === 'khong' ? `<label class="ct-tick"><input type="checkbox" ${p.bc ? 'checked' : ''}>Báo cáo PH hằng tháng</label>` : ''; $('input', b)?.addEventListener('change', (e) => { p.bc = e.target.checked; });
  };
  oMon($('[data-mon]', d), p); oDai($('[data-dai]', d), p); oBai($('[data-bai]', d), p, vePhu); vePhu(); ten.focus();
  $('[data-luu]', d).addEventListener('click', () => {
    const l = loiCua(p) || (!/^[A-Z][A-Z0-9]{1,5}$/.test(p.ma) ? 'Mã 2 đến 6 chữ in hoa hoặc số' : P.some((x) => x.ma === p.ma) ? `Mã ${p.ma} đã có` : ''), e = $('.ct-loi', d); if (l) { e.textContent = l; e.hidden = false; e.scrollIntoView({ block: 'nearest' }); return; }
    P.push(p); dong(); veBang(); const m = $('main', goc); m?.scrollTo({ top: 260 });
    bao(`Đã thêm ${esc(p.ten)}`, 'Tạo lớp', () => mo('tao', p.ma));
  });
}
function veCt(_, san) {
  $$('[role=dialog]', goc).forEach((x) => x.remove()); veBang();
  $$('button', goc).find((b) => b.textContent.trim() === '+ Chương trình').addEventListener('click', () => moMoi());
  if (san) moMoi(san === 'dien');
}
/* ================= 3 · Tạo lớp ================= */
function veTao(_, ma) {
  coOn(); const d = $('[role=dialog]', goc); d.style.top = '101px';
  const nhom = (n) => $(`[role=group][aria-label="${n}"]`, d), chip = nhom('Chương trình'), tuan = $('#o-tuan', d);
  const loi = $$('span,p,div', d).filter((x) => !x.children.length || x.childElementCount < 3).find((x) => /^Lớp này sẽ có/.test(x.textContent.trim()));
  const hang = $('#o-gvcn', d).closest('.contents'), luoi = hang.parentElement, mau = html(hang.outerHTML), khoi = luoi.parentElement;
  [...khoi.children].forEach((x) => x !== luoi && x.remove());
  let chon = P.find((p) => p.ma === ma) || P.find((p) => p.ma === 'ON10'); const so = $('input', nhom('Số lớp')?.parentElement || d);
  const ve = () => {
    chip.innerHTML = ''; chip.append(...html(doan('Chương trình', P.map((p) => [p.ma, p.ma]), chon.ma)).children);
    $$('[data-chon]', chip).forEach((b) => b.addEventListener('click', () => { chon = P.find((p) => p.ma === b.dataset.chon); ve(); }));
    const ten = $$('span', d).find((x) => /^Lớp sẽ là/.test(x.textContent)); ten.textContent = `Lớp sẽ là MB ${chon.ma} ${soLop.value || '…'}`;
    const co = [chon.dai && `${chon.dai} tuần`, chon.kt !== 'khong' && kt(chon)].filter(Boolean).join(' · '); if (loi) { loi.hidden = !co; loi.textContent = `Lớp này sẽ có: ${co}`; }
    luoi.innerHTML = ''; ['GVCN', ...(chon.ma === 'FOU' && chon.mon.join() === 'L,R,G+V,P' ? ['L · R · G+V', 'P'] : chon.mon)].forEach((m) => { const h = mau.cloneNode(true), n = $('label', h), id = `o-gv-${luoi.childElementCount}`; n.textContent = m; n.htmlFor = id; const o = $('input', h); o.id = id; o.setAttribute('aria-label', `${m}: chọn giáo viên`); luoi.append(h); });
  };
  const soLop = $$('input', d).find((x) => x.closest('[role=group]')?.textContent.trim().startsWith('Số lớp')) || so; soLop.value = '02'; soLop.addEventListener('input', ve); ve(); void tuan;
  $$('button', d).filter((b) => /^(Tạo lớp)$/.test(b.textContent.trim())).forEach((b) => b.addEventListener('click', () => mo('lop')));
  $$('button', d).filter((b) => /Huỷ thay đổi|✕|Đóng/.test(b.textContent)).forEach((b) => b.addEventListener('click', () => mo('ct')));
}
/* ================= 4 · Hồ sơ Lớp ================= */
const HV = [['Bùi Thuỳ Hân', '12/04/11', 'Toán · Văn · Anh', 'Phan Mai', 'W1 AUG', 0, 0], ['Cao Đức Minh', '30/01/11', 'Toán · Anh', 'Phan Mai', 'W1 AUG', 1, 0], ['Đoàn Thảo Vy', '05/09/11', 'Toán · Văn · Anh', 'Lê Thu', 'W2 AUG', 0, 0], ['Hồ Quang Vinh', '21/11/11', 'Văn', 'Lê Thu', 'W2 AUG', 0, 0], ['Lý Khánh Ngân', '17/06/11', 'Toán · Văn · Anh', 'Phan Mai', 'W3 AUG', 2, 1], ['Mạc Tuấn Kiệt', '02/02/11', 'Toán', 'Lê Thu', 'W1 SEP', 0, 0], ['Nông Bảo An', '09/10/11', 'Toán · Văn · Anh', 'Phan Mai', 'W1 SEP', 0, 0], ['Tạ Nhật Linh', '26/03/11', 'Toán · Văn', 'Lê Thu', 'W2 SEP', 0, 0]];
const doiChu = (g, cu, moi) => { const w = document.createTreeWalker(g, 4); for (let n; (n = w.nextNode());) if (n.textContent.includes(cu)) n.textContent = n.textContent.replaceAll(cu, moi); };
function veLop() {
  $$('main button', goc).filter((b) => /^Nhập điểm$/.test(b.textContent.trim())).forEach((b) => b.remove());
  doiChu(goc, 'MB PET 01', 'MB ON10 01'); doiChu(goc, 'Preliminary English Test', 'Ôn vào 10');
  $('main .dai-cs', goc)?.remove();
  $$('[role=tab]', goc).forEach((t) => { if (/phan-tich|bao-cao/.test(t.dataset.tab)) t.remove(); });
  const si = $$('main h1 ~ span span.tabular-nums', goc); if (si[0]) si[0].textContent = HV.length;
  const gv = $('main [aria-label="Giáo viên của lớp"]', goc); [['GVCN, Toán', 'Trần Ngọc Hà'], ['Văn, Anh', 'Lê Minh Khoa']].forEach(([m, t], i) => { const s = $$(':scope > span', gv)[i]; $('i', s).textContent = m; $('b', s).textContent = t; });
  const the = $('#ho-so-lop-vung section.card', goc), thanh = the.firstElementChild; $$('#ho-so-lop-vung > div > *', goc).filter((x) => x !== the && !x.contains(the)).forEach((x) => x.remove()); $$('#ho-so-lop-vung > *', goc).filter((x) => !x.contains(the)).forEach((x) => x.remove()); $$('main section, main .card', goc).filter((x) => x !== the && !the.contains(x) && !x.contains(the)).forEach((x) => x.remove());
  [...the.children].slice(1).forEach((x) => x.remove());
  const chip = $$('button.rounded-full', thanh); let loc = 'tat';
  const LOC = [['tat', 'Tất cả', () => true], ['vp', 'Có vi phạm', (h) => h[5]], ['case', 'Có Case', (h) => h[6]]], [bat, tat] = [chip[0].className, chip[1].className];
  the.insertAdjacentHTML('beforeend', `<div class="table-scroll"><table class="ct-bang"><colgroup>${[24, 20, 16, 13, 11, 10, 6].map((w) => `<col style="width:${w}%">`).join('')}</colgroup><thead><tr>${['Học viên', 'Môn', 'TVV', 'Vào lớp', 'Vi phạm', 'Case', ''].map((t, i) => `<th class="th ${i > 3 ? 'text-center' : 'text-left'}">${t}</th>`).join('')}</tr></thead><tbody></tbody></table></div>`);
  const so = (n) => (n ? `<b class="tabular-nums text-slate-100">${n}</b>` : '<span class="text-slate-400">–</span>');
  const ve = () => {
    LOC.forEach(([k, t, f], i) => { chip[i].className = k === loc ? bat : tat; chip[i].setAttribute('aria-pressed', k === loc); chip[i].innerHTML = `${t} <span class="font-bold tabular-nums">${HV.filter(f).length}</span>`; chip[i].onclick = () => { loc = k; ve(); }; });
    $('tbody', the).innerHTML = HV.filter(LOC.find((x) => x[0] === loc)[2]).map((h) => `<tr class="row-hover cursor-pointer" data-hv="${h[0]}"><td class="td"><span class="grid"><a class="ten-hv ten-ho-so" href="#" onclick="return false">${h[0]}</a><span class="text-xs tabular-nums text-faint">${h[1]}</span></span></td><td class="td">${h[2]}</td><td class="td">${h[3]}</td><td class="td">${h[4]}</td><td class="td text-center">${so(h[5])}</td><td class="td text-center">${so(h[6])}</td><td class="td text-right"><button type="button" class="btn btn-sm h-8 w-8 justify-center !px-0" aria-label="Thao tác · ${h[0]}">⋯</button></td></tr>`).join('');
    $$('[data-hv]', the).forEach((r) => r.addEventListener('click', (e) => { if (!e.target.closest('button')) mo('hv', r.dataset.hv); }));
  }; ve();
}
/* ================= 5 · Hồ sơ HV ================= */
function veHv(_, ten = 'Bùi Thuỳ Hân') {
  const h = HV.find((x) => x[0] === ten); doiChu(goc, 'Lâm Bảo Ngọc', ten); doiChu(goc, 'MB PET 01', 'MB ON10 01'); doiChu(goc, 'Preliminary English Test', 'Ôn vào 10');
  const tt = $('.hs-tt', goc); $$('.nv', tt).forEach((n) => { const u = $('u', n)?.textContent; if (u === 'Target') n.innerHTML = `<u>Môn</u> <b>${h[2]}</b>`; if (u === 'TVV') $('b', n).textContent = h[3]; if (!u) $('b', n).textContent = `${h[4]} – nay`; });
  tt.style.borderBottom = '0'; tt.style.paddingBottom = '0'; $('.hs-luoi', goc)?.remove();
  $$('main section, main .card', goc).forEach((s) => { const t = $('h2,h3', s)?.textContent || ''; if (/^(Điểm từng kỹ năng|Kết quả Test)/.test(t)) s.remove(); });
  doiChu($('main', goc), 'Listening, chưa có', 'Chưa có'); doiChu($('main', goc), '1/3', `${HV.indexOf(h) + 1}/${HV.length}`);
  $$('main .nut-ve', goc).forEach((b) => b.addEventListener('click', () => mo('lop'))); $$('main .hs-tt a', goc).forEach((b) => b.addEventListener('click', (e) => { e.preventDefault(); mo('lop'); }));
}
const MAN = [['ct', 'Chương trình', 'ct', veCt], ['moi', 'Thêm chương trình', 'ct', () => veCt(0, 'dien')], ['tao', 'Tạo lớp', 'tao-lop', veTao], ['lop', 'Hồ sơ Lớp', 'lop', veLop], ['hv', 'Hồ sơ HV', 'hv', veHv]];
function mo(id, bu) {
  dongHop(); const m = MAN.find((x) => x[0] === id) || MAN[0]; goc.innerHTML = $(`#nen-${m[2]}`).innerHTML; $$('a[href]', goc).forEach((a) => a.setAttribute('href', '#'));
  if (id === 'moi') P = P.filter((p) => p.ma !== 'ON10'); else if (id === 'ct' && !bu) coOn();
  m[3](goc, bu);
  $$('main [role=tab],main .hs-tab button,main button', goc).filter((b) => b.getAttribute('aria-selected') === 'false' || /^(Ý thức.*|Tiến độ trên lớp|\+ Task|\+ Case|\+ Ghi tiến độ|⋯|\+ HV|Cả lớp.*|Liên hệ.*|Lớp đã học.*)$/.test(b.textContent.trim())).forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); bao('Giữ như web đang có'); }));
  history.replaceState(null, '', `#${m[0]}`);
  const n = $('.k-thanh'); n.innerHTML = MAN.map(([k, t], i) => `<button type="button" data-m="${k}" aria-pressed="${k === m[0]}">${i + 1} · ${t}</button>`).join('') + '<button type="button" class="cuoi" data-sang>Sáng / tối</button>';
  $$('[data-m]', n).forEach((b) => b.addEventListener('click', () => mo(b.dataset.m)));
  $('[data-sang]', n).addEventListener('click', () => { const r = document.documentElement; r.dataset.theme = r.dataset.theme === 'dark' ? 'light' : 'dark'; });
}
addEventListener('click', (e) => { if (e.target.closest('a[href="#"]')) e.preventDefault(); });
mo(location.hash.slice(1) || 'ct');
