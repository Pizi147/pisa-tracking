/* 2 · Công việc */
const C = CHUNG.c, NHO = {}, 
  /* yêu cầu đã gửi còn chờ Head, đúng số thẻ của người đó ở màn Duyệt */
  YEU_CAU = { [HA]: 12, [THUTRANG]: 4, [LINH]: 1 };
const CHIP = { 'cham-diem': 'Chấm Test', 'case-hoc-thuat': 'Học thuật', 'y-thuc': 'Ý thức & PH', 'ho-so': 'Hồ sơ', 'van-hanh': 'Vận hành' };
const cuoiTuan = '20/09/26';
function veCv(goc, bu, { vai, toi }) {
  const pg = $('main .page', goc), nav = $('.cv-muc-ds', pg), dau = $('.cv-dau', pg), pv = $('[data-hd=cv-pham-vi]', pg), than = $('#cv-tab-than', pg), phai = $('.cv-phai', pg), quanLy = /Head|GĐCN|BPXL|Admin/.test(vai);
  const st = (NHO[toi] ??= { muc: 'tat', nhom: '', lop: '', tim: '', tt: 0, pham: 0, nguoi: '', mo: new Set() });
  if (bu?.muc) Object.assign(st, { muc: bu.muc, nhom: bu.nhom || '', lop: bu.lop || '' });
  /* BPXL không xem Case, Ý thức, tình hình học tập (N57, N63) ; của Học thuật chỉ còn việc họp */
  const thay = (v) => vai !== 'BPXL' || !(v.muc === 'y-thuc' || (v.muc === 'case-hoc-thuat' && v.nhom !== 'Phối hợp SOS'));
  const nguon = () => { const ai = st.nguoi ? [st.nguoi] : st.pham === 0 ? [toi] : Object.keys(C.VIEC).filter((n) => st.pham === 2 || (n !== toi && n !== 'Chưa có TVV' && !Object.values(TOI).slice(2).includes(n))); return ai.flatMap((n) => [...(st.tt !== 1 ? C.viec(n) : []), ...(st.tt ? C.viec(n, true) : [])].map((v) => ({ ...v, goc: v, ai: n }))).filter(thay).sort((a, b) => C.so(a.han) - C.so(b.han)); };
  const nopTim = (v) => { const q = st.tim.trim().toLowerCase(); return (!st.lop || v.lops.includes(st.lop)) && (!q || [v.ten, v.viec, ...v.ds, ...v.lops].join(' ').toLowerCase().includes(q)); };
  /* cột hạng mục */
  const mau = NEN('cv-gv-tatca'), hinh = (k) => $(`[data-hd=cv-nhom-${k}] svg`, mau).outerHTML;
  $$('.cv-m', nav).filter((b) => C.CAY.some(([k]) => b.dataset.hd === 'cv-nhom-' + k)).forEach((b) => b.remove());
  const cho = html('<div class="c-cay k-moi"></div>'); $('hr', nav).after(cho);
  const tatCa = $('[data-hd=cv-nhom-tat-ca]', nav); tatCa.addEventListener('click', () => { Object.assign(st, { muc: 'tat', nhom: '', lop: '' }); ve(); });
  const sangMuc5 = (tu) => { const y = Y[4].man, i = y.findIndex((m) => m.vai === vai && tu.test(m.ten)); i >= 0 ? mo('5', i) : bao('Mở như web đang dùng'); };
  [['theo-doi', /theo dõi/i], ['yeu-cau', /yêu cầu/i]].forEach(([k, r]) => $(`[data-hd=cv-nhom-${k}]`, nav)?.addEventListener('click', () => sangMuc5(r)));
  const datSo = (b, n, chu) => { const s = $('.cv-m-so', b); if (s) { s.textContent = n || ''; s.classList.remove('text-late', 'text-soon'); } b.setAttribute('aria-label', n ? `${chu} · ${n}` : chu); };
  const nutD = $('[data-hd=cv-nhom-duyet]', nav), nutY = $('[data-hd=cv-nhom-yeu-cau]', nav); if (nutY) { datSo(nutY, YEU_CAU[toi], 'Yêu cầu của tôi'); $('.cv-m-so', nutY)?.classList.remove('do'); }
  if (nutD && !C.duocDuyet(vai)) nutD.remove(); else if (nutD) { datSo(nutD, CHUNG.A?.soDuyet?.() ?? 0, 'Chờ duyệt'); nutD.addEventListener('click', (e) => { e.stopPropagation(); C.moDuyet(); }); }
  C.nhuCu(pg, '[data-hd=cv-nhom-luu-tru],[data-hd=cv-giao-viec] button');
  $('.cv-m-thu', nav)?.addEventListener('click', (e) => { const g = $('.cv-trang', pg).classList.toggle('c-gon'); e.currentTarget.setAttribute('aria-expanded', !g); });
  /* hàng lọc */
  pv.innerHTML = `<label class="cv-tim c-tim"><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><circle cx="6" cy="6" r="4.4" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M9.4 9.4L13 13" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg><input type="search" class="field h-9" aria-label="Tìm HV, lớp, việc" placeholder="Tìm HV, lớp, việc" value="${st.tim}"></label>${quanLy ? '<span class="c-pham"></span><button type="button" class="btn h-9 c-nut" data-nguoi aria-haspopup="menu"></button>' : ''}<button type="button" class="btn h-9 c-nut" data-lop1 aria-haspopup="menu"></button><span class="ml-auto c-tt1"></span>`;
  $('input', pv).addEventListener('input', (e) => { st.tim = e.target.value; ve(); });
  $('[data-lop1]', pv).addEventListener('click', (e) => { const ds = [...new Set(nguon().flatMap((v) => v.lops))].sort(); C.chon(e.currentTarget, 'Lớp', [['', 'Mọi lớp'], ...ds.map((l) => [l, l])], st.lop, (x) => { st.lop = x; ve(); }); });
  $('[data-nguoi]', pv)?.addEventListener('click', (e) => C.chon(e.currentTarget, 'Người', [['', 'Mọi người'], ...Object.keys(C.VIEC).filter((n) => n !== toi).map((n) => [n, n])], st.nguoi, (x) => { st.nguoi = x; ve(); }));
  if (phai) phai.innerHTML = ''; $$('.cv-cot > .flex.h-\\[46px\\]', pg).forEach((x) => x.remove());

  const lopChu = (v) => (v.lops.length > 2 ? `${v.lops.length} lớp` : v.lops.length === 2 ? `<span class="c-2lop">${v.lops.map((l) => `<span>${l}</span>`).join('')}</span>` : v.lops[0] || '');
  const dong = (v, i) => {
    const nhieu = v.ds.length > 1, m = C.mucSos(v.goc), mo1 = st.mo.has(v.goc), q = C.mauHan(v.han), khac = st.pham || st.nguoi;
    const them = `${v.tuan ? `<span class="cv-tuan">${v.tuan}</span>` : ''}${v.kn ? kn(...v.kn) : ''}${v.them ? `<span class="c-them">${v.them}</span>` : ''}${khac ? `<span class="c-them">${v.ai}</span>` : ''}`;
    const e = html(dongCv({ lop: lopChu(v), ten: nhieu ? `${v.ds.length} HV` : v.ds[0] || v.ten, nhan: m ? sos(m) : '', viec: v.viec, luot: v.luot || '', them, han: v.han || 'Chưa có hạn', qua: v.xong ? '' : q, khoa: 'v' + i, moi: v.moi }));
    const r = $('.cvA-v', e), nut = $('.cvA-ten', e); if (q === 'qua' && !v.xong) $('.cvA-hn', e).insertAdjacentHTML('afterbegin', '<span class="sr-only">quá hạn </span>'); r.removeAttribute('tabindex'); if (v.xong) r.classList.add('c-da');
    if (nhieu) { nut.setAttribute('aria-expanded', mo1); nut.insertAdjacentHTML('afterbegin', C.muiTen(mo1)); if (mo1) { const ul = html('<ul class="c-con"></ul>'); v.ds.forEach((ten) => { const c = html(`<li><button type="button" class="c-ten">${ten}</button>${m ? sos(C.hv(ten).sos[0]) : ''}<span class="c-lk">Mở ›</span></li>`); c.addEventListener('click', () => C.mo(v.goc, ten, ve)); ul.append(c); }); e.append(ul); } }
    r.addEventListener('click', () => { if (!nhieu) return C.mo(v.goc, null, ve); st.mo.has(v.goc) ? st.mo.delete(v.goc) : st.mo.add(v.goc); ve(); $(`[data-mo=v${i}] .cvA-ten`, than)?.focus(); });
    return e;
  };
  function ve() {
    const het = nguon().filter(nopTim), mucSo = (k, n) => het.filter((v) => (k === 'tat' || v.muc === k) && (!n || v.nhom === n));
    const mauSo = (ds) => (ds.some((v) => !v.xong && C.qua(v.han)) ? 'do' : ds.some((v) => !v.xong && C.sap(v.han)) ? 'vang' : '');
    $('.cv-m-so', tatCa).textContent = C.dem(het); st.muc === 'tat' ? tatCa.setAttribute('aria-current', 'true') : tatCa.removeAttribute('aria-current'); tatCa.setAttribute('aria-label', `Mọi việc · ${C.dem(het)} việc`);
    const cua = new Set(nguon().map((v) => v.muc)), conNhom = {};
    cho.innerHTML = C.CAY.filter(([k]) => cua.has(k) || st.muc === k).map(([k, ten, nh]) => { const ds = mucSo(k), so = C.dem(ds), mo1 = st.muc === k; conNhom[k] = nh.filter((n) => mucSo(k, n).length || (mo1 && st.nhom === n)); return `<button type="button" class="cv-m" data-hd="cv-nhom-${k}" data-k="${k}" ${mo1 && !st.nhom ? 'aria-current="true"' : ''} aria-expanded="${mo1}" aria-label="${ten} · ${so} việc">${hinh(k)}<span class="cv-m-ten">${ten}</span><span aria-hidden="true" class="cv-m-so ${mauSo(ds)}">${so || ''}</span></button>${mo1 && conNhom[k].length > 1 ? conNhom[k].map((n) => `<button type="button" class="cv-m c-nh" data-k="${k}" data-n="${n}" ${st.nhom === n ? 'aria-current="true"' : ''} aria-label="${n} · ${C.dem(mucSo(k, n))} việc"><span class="cv-m-ten">${n}</span><span aria-hidden="true" class="cv-m-so ${mauSo(mucSo(k, n))}">${C.dem(mucSo(k, n))}</span></button>`).join('') : ''}`; }).join('');
    $$('[data-k]', cho).forEach((b) => b.addEventListener('click', () => { st.muc = b.dataset.k; st.nhom = b.dataset.n || ''; ve(); $(`[data-k="${st.muc}"]${st.nhom ? `[data-n="${st.nhom}"]` : ''}`, cho)?.focus(); }));
    $('[data-lop1]', pv).innerHTML = `${st.lop || 'Mọi lớp'}${C.mui}`; const ng = $('[data-nguoi]', pv); if (ng) ng.innerHTML = `${st.nguoi || 'Chọn người'}${C.mui}`;
    $('.c-tt1', pv).innerHTML = doan('Trạng thái', ['Chưa xong', 'Đã xong', 'Tất cả'], st.tt, 'tt'); $$('[data-tt]', pv).forEach((b) => b.addEventListener('click', () => { st.tt = +b.dataset.tt; ve(); }));
    const ph = $('.c-pham', pv); if (ph) { ph.innerHTML = doan('Việc của ai', ['Của tôi', 'Của GV', 'Tất cả'], st.nguoi ? -1 : st.pham, 'pham'); $$('[data-pham]', ph).forEach((b) => b.addEventListener('click', () => { st.pham = +b.dataset.pham; st.nguoi = ''; ve(); })); }
    const ds = mucSo(st.muc, st.nhom), qh = C.dem(ds.filter((v) => !v.xong && C.qua(v.han)));
    $('.cv-dem', dau).innerHTML = `<b class="font-semibold tabular-nums text-[color:var(--text)]">${C.dem(ds)}</b> việc${st.tt === 1 ? ' đã xong' : ''}${qh ? ` · <span class="font-semibold text-late"><b class="tabular-nums">${qh}</b> quá hạn</span>` : ''}`;
    const nhom = st.tt === 1 ? [['Đã xong', ds]] : st.muc === 'tat' || st.nhom || (conNhom[st.muc] || []).length < 2 ? [['Quá hạn', ds.filter((v) => !v.xong && C.qua(v.han))], ['Tuần này', ds.filter((v) => !v.xong && !C.qua(v.han) && C.so(v.han) <= C.so(cuoiTuan))], ['Sau đó', ds.filter((v) => !v.xong && C.so(v.han) > C.so(cuoiTuan))], ['Đã xong', ds.filter((v) => v.xong)]] : conNhom[st.muc].map((n) => [n, ds.filter((v) => v.nhom === n)]);
    than.innerHTML = ''; than.className = 'cv-than c-cv-than'; const h = html('<div class="cvA cvA-mot"><div class="cv-cot-dau" aria-hidden="true"><span>Lớp</span><span>HV</span><span>Việc</span><span>Hạn</span></div></div>'); let i = 0;
    nhom.filter(([, d]) => d.length).forEach(([ten, d]) => { const s = html(mucCv(ten, C.dem(d), '')); if (ten === 'Quá hạn') $$('h2 > span:nth-child(2), h2 b', s).forEach((x) => { x.classList.remove('text-[color:var(--text)]'); x.classList.add('text-late'); }); const ul = $('ul', s), h2 = $('h2', s), k = st.muc + ten, dongLai = st.mo.has('x' + k); s.setAttribute('aria-label', ten); h2.classList.add('c-dau-nhom'); $('span', h2).innerHTML = C.muiTen(!dongLai); h2.innerHTML = `<button type="button" class="c-gap" aria-expanded="${!dongLai}">${h2.innerHTML}</button>`; h2.addEventListener('click', () => { st.mo.has('x' + k) ? st.mo.delete('x' + k) : st.mo.add('x' + k); ve(); }); if (dongLai) $('div.cvA-sub', s).remove(); else d.forEach((v) => ul.append(dong(v, i++))); h.append(s); });
    if (ds.length) than.append(h); else than.innerHTML = `<div class="card c-rong"><p>${st.tim || st.lop || st.muc !== 'tat' ? 'Không việc nào khớp' : st.tt === 1 ? 'Chưa có việc đã xong' : 'Hết việc'}</p>${st.tim || st.lop || st.muc !== 'tat' ? '<button type="button" class="btn h-9">Bỏ lọc</button>' : ''}</div>`;
    $('.c-rong button', than)?.addEventListener('click', () => { Object.assign(st, { tim: '', lop: '', muc: 'tat', nhom: '' }); $('input', pv).value = ''; ve(); });
    vePhai();
  }
  /* cột phải: GV thấy lớp của tôi, TVV thấy HV của tôi */
  function vePhai() {
    if (!phai || quanLy) return; const cua = C.viec(toi);
    if (vai === 'TVV') {
      const co = C.HV.filter((h) => h.tvv === toi), em = co.map((h) => [h, cua.filter((v) => v.ds.includes(h.ten))]).filter((x) => x[1].length), lops = [...new Set(em.map(([h]) => h.lop))];
      phai.innerHTML = `<section class="card c-cua" aria-label="HV của tôi"><h2>HV của tôi <span>${co.length} HV</span></h2>${lops.map((l) => `<h3><button type="button" class="c-ten" data-lop2="${l}">${l}</button></h3><ul>${em.filter(([h]) => h.lop === l).map(([h, v]) => `<li><button type="button" class="c-ten" data-hv="${h.ten}">${h.ten}</button>${h.sos ? C.sos(h.sos[0]) : ''}<button type="button" class="c-chip ${v.some((x) => C.qua(x.han)) ? 'qua' : ''}" data-loc="${h.ten}" aria-pressed="${st.tim === h.ten}" aria-label="${v.length} việc · ${h.ten}">${v.length} việc</button></li>`).join('')}</ul>`).join('')}</section>`;
    } else {
      const lops = C.LOP.filter((l) => l.gvcn === toi || Object.values(l.day).includes(toi)); if (!lops.length) { $('.cv-trang', pg).classList.remove('co-ben'); phai.remove(); return; }
      phai.innerHTML = `<section class="card c-cua k-moi" aria-label="Lớp của tôi"><h2>Lớp của tôi</h2><ul>${lops.map((l) => { const day = Object.keys(l.day).filter((k) => l.day[k] === toi), chip = Object.entries(CHIP).map(([k, ten]) => { const d = cua.filter((v) => v.muc === k && v.lops.includes(l.ma)), n = k === 'cham-diem' ? C.tongCham(toi, l.ma) : C.dem(d); return n ? `<button type="button" class="c-chip c-nho ${d.some((v) => C.qua(v.han)) ? 'qua' : ''}" data-ch="${k}|${l.ma}" ${k === 'cham-diem' ? '' : `aria-pressed="${st.muc === k && st.lop === l.ma}"`}>${ten}<b>${n}</b></button>` : ''; }).join(''); return `<li class="c-lop2"><span><button type="button" class="c-ten" data-lop2="${l.ma}">${l.ma}</button><small>${l.gvcn === toi ? 'GVCN' : ''}${l.gvcn === toi && day.length ? ' · ' : ''}${day.join(' ')}</small><small>${l.test}</small></span><span class="c-chips">${chip}</span></li>`; }).join('')}</ul></section>`;
    }
    $$('[data-lop2]', phai).forEach((b) => b.addEventListener('click', () => C.moLop(b.dataset.lop2))); $$('[data-hv]', phai).forEach((b) => b.addEventListener('click', () => C.moHv(b.dataset.hv)));
    $$('[data-loc]', phai).forEach((b) => b.addEventListener('click', () => { const bo = st.tim === b.dataset.loc; Object.assign(st, { tim: bo ? '' : b.dataset.loc, muc: 'tat', nhom: '', lop: '', tt: 0 }); $('input', pv).value = st.tim; ve(); }));
    $$('[data-ch]', phai).forEach((b) => b.addEventListener('click', () => { const [k, l] = b.dataset.ch.split('|'); if (k === 'cham-diem') return C.moTest({ lop: l, tuan: C.conCham(toi).find((x) => x.lop === l).tuan }); const bo = st.muc === k && st.lop === l; Object.assign(st, { muc: bo ? 'tat' : k, lop: bo ? '' : l, nhom: '' }); ve(); $(`[data-ch="${b.dataset.ch}"]`, phai)?.focus(); }));
  }
  ve(); C.nghe(pg, ve);
}
const man = (id, ten, vai, nen, toi) => ({ id, ten, vai, nen, trang: 'cv', toi, ve: (g, bu) => veCv(g, bu, { vai, toi }) });
MAN('2', [
  { ...man('gvcn', 'GVCN hai loại lớp', 'GVCN', '', HA), nen: 'cv-gv-tatca' }, { ...man('gv', 'GV bộ môn', 'GV', '', LINH), nen: 'cv-gv-tatca' }, { ...man('gvs', 'GV Speaking', 'GV', '', THUTRANG), nen: 'cv-gv-tatca' }, { ...man('gv-moi', 'GV chưa có lớp', 'GV', '', 'Mạc Thùy Linh'), nen: 'cv-gv-tatca' },
  { ...man('tvv', 'Việc của tôi', 'TVV', '', MAI), nen: 'z-tvv-cv' }, { ...man('head', 'Việc của tôi', 'Head', '', VY), nen: 'cv-head' }, { ...man('gdcn', 'Việc của tôi', 'GĐCN / CX', '', BINH), nen: 'cv-bpxl' },
  { ...man('bpxl', 'Việc của tôi', 'BPXL', '', XEPLICH), nen: 'cv-bpxl' }, { ...man('admin', 'Việc của tôi', 'Admin', '', 'Đặng Thanh Tùng'), nen: 'cv-head' },
]);
