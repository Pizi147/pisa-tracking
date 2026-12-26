/* 2 · Công việc */
const C = CHUNG.c, NHO = {};
const CHIP = { 'case-hoc-thuat': 'Học thuật', 'y-thuc': 'Ý thức & PH', 'ho-so': 'Hồ sơ', 'van-hanh': 'Vận hành' };
/* chia theo hạn như web nay */
const KHOANG = [['Quá hạn'], ['Hôm nay', '14/09/26', '14/09/26'], ['Tuần này', '15/09/26', '20/09/26'], ['Tuần sau', '21/09/26', '27/09/26'], ['Sau đó', '28/09/26', '31/12/99'], ['Chưa có hạn']], TT = ['Chưa xong', 'Đã xong', 'Tất cả'], PHAM = ['Của tôi', 'Của GV', 'Tất cả'];
/* tên việc → khung nào của nhóm A */
const LOAI_A = [[/^Chọn bước SOS/, 'sos'], [/^GVCN gặp HV/, 'gap'], [/^Xếp lịch họp/, 'lich'], [/^Kết quả họp/, 'hop'], [/^(Trao đổi với PH|Báo PH)/, 'ph'], [/^(Mô tả Case|Xác nhận PA|Thêm PA|Kết quả PA)$/, 'case'], [/^Bàn giao/, 'bg'], [/^Nhận Case/, 'nhan'], [/^Phân công GV/, 'pc'], [/^Gán TVV/, 'tvv']];
function veCv(goc, bu, { vai, toi }) {
  const pg = $('main .page', goc), nav = $('.cv-muc-ds', pg), dau = $('.cv-dau', pg), pv = $('[data-hd=cv-pham-vi]', pg), than = $('#cv-tab-than', pg), phai = $('.cv-phai', pg), quanLy = /Head|GĐCN|Admin/.test(vai) /* BPXL chỉ thấy việc của mình, như web nay */, NGUOI = () => Object.keys(C.VIEC).filter((n) => n !== toi).sort((a, b) => (a === 'Chưa có TVV') - (b === 'Chưa có TVV'));
  const trang = $('.cv-trang', pg), st = (NHO[toi] ??= { muc: 'tat', lop: '', tim: '', tt: 0, pham: 0, nguoi: '', mo: new Set() }); st.dang = null;
  if (bu?.muc) Object.assign(st, { muc: bu.muc, lop: bu.lop || '' });
  /* BPXL không xem Case, Ý thức, tình hình học tập (N57, N63) ; của Học thuật chỉ còn việc họp */
  const thay = (v) => vai !== 'BPXL' || v.viec === 'Xếp lịch họp' || !(v.muc === 'y-thuc' || (v.muc === 'case-hoc-thuat' && v.nhom !== 'Phối hợp SOS'));
  const nguon = () => { const ai = st.nguoi ? [st.nguoi] : st.pham === 0 ? [toi] : Object.keys(C.VIEC).filter((n) => st.pham === 2 || (n !== toi && n !== 'Chưa có TVV' && !Object.values(TOI).slice(2).includes(n))); return ai.flatMap((n) => [...(st.tt !== 1 ? C.viec(n) : []), ...(st.tt ? C.viec(n, true) : [])].map((v) => ({ ...v, goc: v, ai: n }))).filter(thay).sort((a, b) => C.so(a.han) - C.so(b.han)); };
  const nopTim = (v) => { const q = st.tim.trim().toLowerCase(); return (!st.lop || v.lops.includes(st.lop)) && (!q || [v.ten, v.viec, ...C.tenViec(v.goc), ...v.ds, ...v.lops].join(' ').toLowerCase().includes(q)); };
  /* cột hạng mục */
  const mau = NEN('cv-gv-tatca'), hinh = (k) => $(`[data-hd=cv-nhom-${k}] svg`, mau).outerHTML;
  /* việc Chấm Test nằm trong Học thuật (N495 ⑫) */
  $('[data-hd=cv-nhom-cham-diem]', nav)?.remove(); $$('.cv-m', nav).filter((b) => C.CAY.some(([k]) => b.dataset.hd === 'cv-nhom-' + k)).forEach((b) => b.remove());
  const cho = html('<div class="c-cay"></div>'); $('hr', nav).after(cho);
  const tatCa = $('[data-hd=cv-nhom-tat-ca]', nav); tatCa.addEventListener('click', () => { Object.assign(st, { muc: 'tat', lop: '' }); ve(); });
  ['theo-doi', 'yeu-cau', 'luu-tru'].forEach((k) => $(`[data-hd=cv-nhom-${k}]`, nav)?.addEventListener('click', () => CHUNG.A.sangMuc(k, vai, toi)));
  const datSo = (b, n, chu) => { const s = $('.cv-m-so', b); if (s) { s.textContent = n || ''; s.classList.remove('text-late', 'text-soon'); } b.setAttribute('aria-label', n ? `${chu} · ${n}` : chu); };
  const nutD = $('[data-hd=cv-nhom-duyet]', nav), nutY = $('[data-hd=cv-nhom-yeu-cau]', nav); if (nutY) { datSo(nutY, CHUNG.A.yeuCau(toi).cho.length /* đúng số thẻ của người đó ở màn Duyệt */, 'Yêu cầu của tôi'); $('.cv-m-so', nutY)?.classList.remove('do'); }
  if (nutD && !C.duocDuyet(vai)) nutD.remove(); else if (nutD) { datSo(nutD, CHUNG.A?.soDuyet?.() ?? 0, 'Chờ duyệt'); nutD.addEventListener('click', (e) => { e.stopPropagation(); C.moDuyet(); }); }
  $('[data-hd=cv-giao-viec] button', pg)?.addEventListener('click', (e) => CHUNG.A.moTask(e.currentTarget, vai, toi));
  $('.cv-m-thu', nav)?.addEventListener('click', (e) => C.thuCot(e.currentTarget));
  /* hàng lọc */
  pv.innerHTML = `<label class="cv-tim c-tim"><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><circle cx="6" cy="6" r="4.4" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M9.4 9.4L13 13" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg><input type="search" class="field h-9" aria-label="Tìm HV, lớp, việc" placeholder="Tìm HV, lớp, việc" value="${st.tim}"></label>${quanLy ? '<span class="c-pham"></span><button type="button" class="btn h-9 c-nut" data-nguoi aria-haspopup="menu"></button>' : ''}<button type="button" class="btn h-9 c-nut" data-lop1 aria-haspopup="menu"></button><span class="ml-auto c-tt1"></span><button type="button" class="btn h-9 c-nut c-hep" data-tt2 aria-haspopup="menu"></button>${quanLy ? `<button type="button" class="btn h-9 c-nut c-hep" data-loc2 aria-haspopup="dialog">Lọc${C.mui}</button>` : ''}`;
  $('input', pv).addEventListener('input', (e) => { st.tim = e.target.value; ve(); });
  $('[data-lop1]', pv).addEventListener('click', (e) => { const ds = [...new Set(nguon().flatMap((v) => v.lops))].sort(); C.chon(e.currentTarget, 'Lớp', [['', 'Mọi lớp'], ...ds.map((l) => [l, l])], st.lop, (x) => { st.lop = x; ve(); }); });
  $('[data-nguoi]', pv)?.addEventListener('click', (e) => C.chon(e.currentTarget, 'Người', [['', 'Mọi người'], ...NGUOI().map((n) => [n, n])], st.nguoi, (x) => { st.nguoi = x; ve(); }));
  /* khung việc đang mở thì hàng lọc gọn lại như web nay: Tìm · Chưa xong ▾ · Mọi lớp ▾ (vai quản lý: Lọc ▾ gồm việc của ai, người, lớp) */
  $('[data-tt2]', pv).addEventListener('click', (e) => C.chon(e.currentTarget, 'Trạng thái', TT.map((t, i) => [i, t]), st.tt, (x) => { st.tt = x; ve(); }));
  $('[data-loc2]', pv)?.addEventListener('click', (e) => { const o = (ma, nhan, ds, nay) => `<label class="c-loc-o"><span>${nhan}</span><select class="field" data-l="${ma}">${ds.map(([v, t]) => `<option value="${v}" ${String(v) === String(nay) ? 'selected' : ''}>${t}</option>`).join('')}</select></label>`, h = hopNho(e.currentTarget, { nhan: 'Lọc', rong: 300, than: `<div class="c-loc">${o('ai', 'Việc của', [...PHAM.map((t, i) => [i, t]), ...NGUOI().map((n) => [n, n])], st.nguoi || st.pham)}${o('lop', 'Lớp', [['', 'Mọi lớp'], ...[...new Set(nguon().flatMap((v) => v.lops))].sort().map((l) => [l, l])], st.lop)}</div>` }); h.addEventListener('change', (x) => { const v = x.target.value; if (x.target.dataset.l === 'lop') st.lop = v; else if (/^\d$/.test(v)) Object.assign(st, { pham: +v, nguoi: '' }); else st.nguoi = v; ve(); }); });
  if (phai) phai.innerHTML = ''; $$('.cv-cot > .flex.h-\\[46px\\]', pg).forEach((x) => x.remove());

  const lopChu = (v) => (v.lops.length > 2 ? `${v.lops.length} lớp` : v.lops.length === 2 ? `<span class="c-2lop">${v.lops.map((l) => `<span>${l}</span>`).join('')}</span>` : v.lops[0] || '');
  /* các dòng đang thấy: [{ v, ten, e }] ; ten = null: dòng "n HV" chưa mở ra ; ten = '': việc không của riêng HV nào. Tô dòng, Việc tiếp đọc từ đây */
  let hang = [];
  /* chia theo hạng mục thì bỏ đúng phần đầu mục đã nói */
  const boTrung = ([viec, chinh, nhat], muc, tuan) => (viec === muc && !chinh && (nhat || tuan) ? ['', nhat, ''] : chinh === muc ? [viec, '', nhat] : chinh && muc?.startsWith(viec) ? ['', chinh, nhat] : [viec, chinh, nhat]);
  const dong = (v, i, muc) => {
    const nhieu = v.ds.length > 1, m = C.mucSos(v.goc), mo1 = st.mo.has(v.goc), q = C.mauHan(v.han), khac = st.pham || st.nguoi, chung = C.tenViec(v.goc), [viec, chinh, nhat0] = boTrung(chung, muc, v.tuan), ks = C.kyNang(v), LA_BAC = /^(RP|WL) ?\d/, bacs = [...new Set(v.ds.map((t) => CHUNG.A.nhanBac(t, v.goc)))], nhan = m ? sos(m) : bacs.length === 1 && !mo1 ? bacs[0] : '', nhat = LA_BAC.test(nhat0) ? '' : nhat0;
    const them = `${v.tuan ? `<span class="cv-tuan">${v.tuan}</span>` : ''}${nhat ? `<span class="c-nhat">${nhat}</span>` : ''}${ks.length ? kn(...ks) : ''}${khac ? `<span class="c-them">${v.ai}</span>` : ''}`;
    const e = html(dongCv({ lop: lopChu(v), ten: nhieu ? `${v.ds.length} HV` : v.ds[0] || v.ten, nhan, viec, luot: chinh, them, han: v.han || 'Chưa có hạn', qua: v.xong ? '' : q, khoa: 'v' + i }));
    if (!viec) $('.cv-ten-viec', e).remove(); const r = $('.cvA-v', e), nut = $('.cvA-ten', e); if (q === 'qua' && !v.xong) $('.cvA-hn', e).insertAdjacentHTML('afterbegin', '<span class="sr-only">quá hạn </span>'); r.removeAttribute('tabindex'); if (v.xong) r.classList.add('c-da');
    if (nhieu) { nut.setAttribute('aria-expanded', mo1); nut.insertAdjacentHTML('beforeend', C.muiTen(mo1)); if (mo1) { const ul = html('<ul class="c-con"></ul>'); v.ds.forEach((ten) => { const rieng = C.tenViec(v.goc, ten), them1 = [2, 1].map((k) => rieng[k] !== chung[k] && !LA_BAC.test(rieng[k]) && rieng[k]).find(Boolean) || '', han1 = v.cl?.[ten][2]; const c = html(`<li><span class="c-ai1"><button type="button" class="c-ten">${ten}</button>${m ? sos(C.hv(ten).sos[0]) : CHUNG.A.nhanBac(ten, v.goc)}${them1 ? `<span class="c-them">${them1}</span>` : ''}</span><span class="c-lk">${han1 ? `<span class="c-han">${han1}</span>` : ''}Mở ›</span></li>`); c.addEventListener('click', () => moViec(v.goc, ten)); hang.push({ v: v.goc, ten, e: c }); ul.append(c); }); e.append(ul); } }
    if (!nhieu || !mo1) hang.push({ v: v.goc, ten: nhieu ? null : v.ds[0] || '', e: r });
    r.addEventListener('click', () => { if (!nhieu) return moViec(v.goc, v.ds[0]); st.mo.has(v.goc) ? st.mo.delete(v.goc) : st.mo.add(v.goc); ve(); $(`[data-mo=v${i}] .cvA-ten`, than)?.focus(); });
    return e;
  };
  /* dòng của khung đang mở. Khung nhóm A nói rõ đang ở việc nào (_v), kể cả khi vừa đổi kỹ năng ngay trong khung */
  const cung = (x, a) => LOAI_A.find(([r]) => r.test(x.v.viec))?.[1] === a.loai && (a.loai !== 'case' || (x.v.kn?.includes(a.kn) && x.v.viec === CHUNG.A.viecDs(a.ten, a.kn)[0])) && (x.v.ds.includes(a.ten) ? !x.ten || x.ten === a.ten : x.v.mo?.ten === a.ten);
  const cungHv = (x, ten = '') => (x.ten == null ? x.v.ds.includes(ten) : x.ten === ten), maD = (x) => [x.v.viec, x.v.luot, (x.v.kn || []).join(''), x.v.lops[0], x.ten || ''].join('|');
  const dongMo = () => { const pn = $('.k-ghim [data-pn]', trang), a = pn?._v, d = st.dang, k = a ? hang.filter((x) => cung(x, a)) : []; return pn && (k.find((x) => x.v === d?.v) || k[0] || (d && (hang.find((x) => x.v === d.v && cungHv(x, d.ten)) || hang.find((x) => x.v.viec === d.v.viec && x.v.lops[0] === d.v.lops[0] && cungHv(x, d.ten))))); };
  const to = () => {
    const x = dongMo(), k = x && [x.v.viec, $('.k-ghim [data-pn]', trang)._v?.ten || st.dang?.ten].join(), lan = k !== st.lan; st.lan = k;
    /* việc vừa mở nằm trong dòng "n HV" đang gập thì mở dòng đó ra */
    if (x && x.ten == null && lan) { st.mo.add(x.v); return ve(); }
    $$('.dang-chon', than).forEach((e) => e !== x?.e && e.classList.remove('dang-chon')); x?.e.classList.add('dang-chon'); if (x && lan) x.e.scrollIntoView({ block: 'nearest' }); /* dòng đang mở luôn nằm trong tầm nhìn */
  };
  /* việc mở được khung ngay tại đây (Chấm Test đổi sang trang Test nên không tính) */
  const moDuoc = () => hang.flatMap((x) => (x.v.bam && !x.v.mo ? [] : x.ten == null ? x.v.ds.map((ten) => ({ v: x.v, ten })) : [x]));
  /* việc kế đi đúng thứ tự danh sách lúc mở việc này ; việc này vừa xong, đã rời danh sách thì lấy việc đứng ngay sau nó, không bỏ sót HV cùng nhóm */
  trang.viecTiep = () => { const ds = moDuoc(), d = st.dang, vt = (y) => ds.findIndex((x) => maD(x) === y || (x.v === y.v && x.ten === y.ten)); if (!ds.length || !d) return null; let i = Math.max(vt(d), vt(d.ma)), ke; if (i >= 0) ke = ds.length > 1 ? ds[(i + 1) % ds.length] : null; else { const sau = st.thuTu.slice(st.thuTu.indexOf(d.ma) + 1).map(vt).find((j) => j >= 0); ke = ds[sau ?? 0]; } return ke ? () => moViec(ke.v, ke.ten) : null; };
  const moViec = (v, ten = '') => { st.dang = { v, ten, ma: maD({ v, ten }) }; st.thuTu = moDuoc().map(maD); st.lan = null; C.mo(v, ten || undefined, ve); to(); };
  trang.addEventListener('khungdoi', to); trang.addEventListener('dongkhung', () => { st.dang = st.lan = null; });
  function ve() {
    const het = nguon().filter(nopTim), mucSo = (k, n) => het.filter((v) => (k === 'tat' || v.muc === k) && (!n || v.nhom === n)); hang = [];
    const mauSo = (ds) => (ds.some((v) => !v.xong && C.qua(v.han)) ? 'do' : ds.some((v) => !v.xong && C.sap(v.han)) ? 'vang' : '');
    $('.cv-m-so', tatCa).textContent = C.dem(het); st.muc === 'tat' ? tatCa.setAttribute('aria-current', 'true') : tatCa.removeAttribute('aria-current'); tatCa.setAttribute('aria-label', `Mọi việc · ${C.dem(het)} việc`);
    const cua = new Set(nguon().map((v) => v.muc));
    cho.innerHTML = C.CAY.filter(([k]) => cua.has(k) || st.muc === k).map(([k, ten]) => { const ds = mucSo(k), so = C.dem(ds); return `<button type="button" class="cv-m" data-hd="cv-nhom-${k}" data-k="${k}" ${st.muc === k ? 'aria-current="true"' : ''} aria-label="${ten} · ${so} việc">${hinh(k)}<span class="cv-m-ten">${ten}</span><span aria-hidden="true" class="cv-m-so ${mauSo(ds)}">${so || ''}</span></button>`; }).join('');
    $$('[data-k]', cho).forEach((b) => b.addEventListener('click', () => { st.muc = b.dataset.k; ve(); $(`[data-k="${st.muc}"]`, cho)?.focus(); }));
    $('[data-lop1]', pv).innerHTML = `${st.lop || 'Mọi lớp'}${C.mui}`; const ng = $('[data-nguoi]', pv); if (ng) ng.innerHTML = `${st.nguoi || 'Chọn người'}${C.mui}`;
    $('[data-tt2]', pv).innerHTML = `${TT[st.tt]}${C.mui}`; $('[data-loc2]', pv)?.classList.toggle('c-bat', !!(st.lop || st.nguoi || st.pham)); $('.c-tt1', pv).innerHTML = doan('Trạng thái', TT, st.tt, 'tt'); $$('[data-tt]', pv).forEach((b) => b.addEventListener('click', () => { st.tt = +b.dataset.tt; ve(); }));
    const ph = $('.c-pham', pv); if (ph) { ph.innerHTML = doan('Việc của ai', PHAM, st.nguoi ? -1 : st.pham, 'pham'); $$('[data-pham]', ph).forEach((b) => b.addEventListener('click', () => { st.pham = +b.dataset.pham; st.nguoi = ''; ve(); })); }
    const ds = mucSo(st.muc), nhomCo = (C.CAY.find(([k]) => k === st.muc)?.[2] || []).filter((n) => ds.some((v) => v.nhom === n)), qh = C.dem(ds.filter((v) => !v.xong && C.qua(v.han)));
    $('.cv-dem', dau).innerHTML = `<b class="font-semibold tabular-nums text-[color:var(--text)]">${C.dem(ds)}</b> việc${st.tt === 1 ? ' đã xong' : ''}${qh ? ` · <span class="font-semibold text-late"><b class="tabular-nums">${qh}</b> quá hạn</span>` : ''}`;
    const theoMuc = nhomCo.map((n) => [n, ds.filter((v) => v.nhom === n)]), nhom = st.tt === 1 ? [['Đã xong', ds]] : nhomCo.length < 2 ? [...KHOANG.map(([n, tu, den]) => [n, ds.filter((v) => !v.xong && (tu ? v.han && C.so(v.han) >= C.so(tu) && C.so(v.han) <= C.so(den) : n === 'Quá hạn' ? C.qua(v.han) : !v.han))]), ['Đã xong', ds.filter((v) => v.xong)]] : theoMuc;
    than.innerHTML = ''; than.className = 'cv-than c-cv-than'; const h = html('<div class="cvA cvA-mot"><div class="cv-cot-dau" aria-hidden="true"><span>Lớp</span><span>HV</span><span>Việc</span><span>Hạn</span></div></div>'); let i = 0;
    nhom.filter(([, d]) => d.length).forEach(([ten, d]) => { const s = html(mucCv(ten, C.dem(d), '')); if (ten === 'Quá hạn') $$('h2 > span:nth-child(2), h2 b', s).forEach((x) => { x.classList.remove('text-[color:var(--text)]'); x.classList.add('text-late'); }); const ul = $('ul', s), h2 = $('h2', s), k = st.muc + ten, dongLai = st.mo.has('x' + k); s.setAttribute('aria-label', ten); h2.classList.add('c-dau-nhom'); $('span', h2).innerHTML = C.muiTen(!dongLai); h2.innerHTML = `<button type="button" class="c-gap" aria-expanded="${!dongLai}">${h2.innerHTML}</button>`; h2.addEventListener('click', () => { st.mo.has('x' + k) ? st.mo.delete('x' + k) : st.mo.add('x' + k); ve(); }); if (dongLai) $('div.cvA-sub', s).remove(); else d.forEach((v) => ul.append(dong(v, i++, nhom === theoMuc ? ten : ''))); h.append(s); });
    if (ds.length) than.append(h); else than.innerHTML = `<div class="card c-rong"><p>${st.tim || st.lop || st.muc !== 'tat' ? 'Không việc nào khớp' : st.tt === 1 ? 'Chưa có việc đã xong' : 'Hết việc'}</p>${st.tim || st.lop || st.muc !== 'tat' ? '<button type="button" class="btn h-9">Bỏ lọc</button>' : ''}</div>`;
    $('.c-rong button', than)?.addEventListener('click', () => { Object.assign(st, { tim: '', lop: '', muc: 'tat' }); $('input', pv).value = ''; ve(); });
    vePhai(); if ($('.k-ghim', trang)) to();
  }
  /* cột phải: GV thấy lớp của tôi, TVV thấy HV của tôi */
  function vePhai() {
    if (!phai || quanLy) return; const cua = C.viec(toi);
    if (vai === 'TVV') {
      const co = C.HV.filter((h) => h.tvv === toi), em = co.map((h) => [h, cua.filter((v) => v.ds.includes(h.ten))]).filter((x) => x[1].length), lops = [...new Set(em.map(([h]) => h.lop))];
      phai.innerHTML = `<section class="card c-cua" aria-label="HV của tôi"><h2>HV của tôi <span>${co.length} HV</span></h2>${lops.map((l) => `<h3><button type="button" class="c-ten" data-lop2="${l}">${l}</button></h3><ul>${em.filter(([h]) => h.lop === l).map(([h, v]) => `<li><button type="button" class="c-ten" data-hv="${h.ten}">${h.ten}</button>${h.sos ? C.sos(h.sos[0]) : ''}<button type="button" class="c-chip ${v.some((x) => C.qua(x.han)) ? 'qua' : ''}" data-loc="${h.ten}" aria-pressed="${st.tim === h.ten}" aria-label="${v.length} việc · ${h.ten}">${v.length} việc</button></li>`).join('')}</ul>`).join('')}</section>`;
    } else {
      const lops = C.LOP.filter((l) => l.gvcn === toi || Object.values(l.day).includes(toi)); if (!lops.length) { $('.cv-trang', pg).classList.remove('co-ben'); phai.remove(); return; }
      phai.innerHTML = `<section class="card c-cua" aria-label="Lớp của tôi"><h2>Lớp của tôi</h2><ul>${lops.map((l) => { const day = Object.keys(l.day).filter((k) => l.day[k] === toi), chip = Object.entries(CHIP).map(([k, ten]) => { const d = cua.filter((v) => v.muc === k && v.lops.includes(l.ma)), n = C.dem(d); return n ? `<button type="button" class="c-chip c-nho ${d.some((v) => C.qua(v.han)) ? 'qua' : ''}" data-ch="${k}|${l.ma}" aria-pressed="${st.muc === k && st.lop === l.ma}">${ten}<b>${n}</b></button>` : ''; }).join(''); return `<li class="c-lop2"><span><button type="button" class="c-ten" data-lop2="${l.ma}">${l.ma}</button><small>${l.gvcn === toi ? 'GVCN' : ''}${l.gvcn === toi && day.length ? ' · ' : ''}${day.join(' ')}</small><small>${l.test}</small></span><span class="c-chips">${chip}</span></li>`; }).join('')}</ul></section>`;
    }
    $$('[data-lop2]', phai).forEach((b) => b.addEventListener('click', () => C.moLop(b.dataset.lop2))); $$('[data-hv]', phai).forEach((b) => b.addEventListener('click', () => C.moHv(b.dataset.hv)));
    $$('[data-loc]', phai).forEach((b) => b.addEventListener('click', () => { const bo = st.tim === b.dataset.loc; Object.assign(st, { tim: bo ? '' : b.dataset.loc, muc: 'tat', lop: '', tt: 0 }); $('input', pv).value = st.tim; ve(); }));
    $$('[data-ch]', phai).forEach((b) => b.addEventListener('click', () => { const [k, l] = b.dataset.ch.split('|'); const bo = st.muc === k && st.lop === l; Object.assign(st, { muc: bo ? 'tat' : k, lop: bo ? '' : l }); ve(); $(`[data-ch="${b.dataset.ch}"]`, phai)?.focus(); }));
  }
  ve(); C.nghe(pg, ve);
}
const man = (id, ten, vai, nen, toi) => ({ id, ten, vai, nen, trang: 'cv', toi, ve: (g, bu) => veCv(g, bu, { vai, toi }) });
MAN('2', [
  { ...man('gvcn', 'GVCN hai loại lớp', 'GVCN', '', HA), nen: 'cv-gv-tatca' }, { ...man('gv', 'GV bộ môn', 'GV', '', LINH), nen: 'cv-gv-tatca' }, { ...man('gvs', 'GV Speaking', 'GV', '', THUTRANG), nen: 'cv-gv-tatca' }, { ...man('gv-moi', 'GV chưa có lớp', 'GV', '', 'Mạc Thùy Linh'), nen: 'cv-gv-tatca' },
  { ...man('tvv', 'Việc của tôi', 'TVV', '', MAI), nen: 'z-tvv-cv' }, { ...man('head', 'Việc của tôi', 'Head', '', VY), nen: 'cv-head' }, { ...man('gdcn', 'Việc của tôi', 'GĐCN / CX', '', BINH), nen: 'cv-bpxl' },
  { ...man('bpxl', 'Việc của tôi', 'BPXL', '', XEPLICH), nen: 'cv-bpxl' }, { ...man('admin', 'Việc của tôi', 'Admin', '', 'Đặng Thanh Tùng'), nen: 'cv-head' },
  { ...man('chuong', 'Thông báo', 'GVCN', '', HA), nen: 'cv-gv-tatca', ve: (g, bu) => { veCv(g, bu, { vai: 'GVCN', toi: HA }); const n = $('header button[aria-label^="Thông báo"]', g); setTimeout(() => { if (n.isConnected) { n.click(); C.tinNoi(C.tin('GVCN', HA)[0]).classList.add('k-moi'); $('.tb-hop', g).classList.add('k-moi'); } }, 60); } },
]);
