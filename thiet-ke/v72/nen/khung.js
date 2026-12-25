/* window.KHUNG + window.PA: khung website, thanh trình bày, định tuyến hash, lớp nổi, bàn phím. Cách dùng: nen/HUONG-DAN.md */
(function () {
  const B = window.BP, $ = (s, g = document) => g.querySelector(s), $$ = (s, g = document) => [...g.querySelectorAll(s)];
  const ds = [];
  window.PA = { them(p) { const i = ds.findIndex((x) => x.ma === p.ma); i < 0 ? ds.push(p) : ds.splice(i, 1, p); }, lay: (ma) => ds.find((x) => x.ma === ma), ds };

  const VAI = [['gv', 'GVCN'], ['gvbm', 'GV bộ môn'], ['tvv', 'TVV'], ['leader', 'Leader'], ['cx', 'CX']];
  const MAT = [['ca-hai', 'Cả hai'], ['hoc-thuat', 'Học thuật'], ['kinh-doanh', 'Kinh doanh']];
  const LOP = [['ft', 'MB FT 901'], ['th', 'MB BE 91'], ['ft-kt', 'MB FT 880 · kết thúc'], ['th-kt', 'CP BE 82 · kết thúc']];
  const NHOM = [['lop', 'Hồ sơ Lớp'], ['ds', 'Học viên & Lớp'], ['pc', 'Phân công GV'], ['lt', 'Lịch thi'], ['hv', 'Hồ sơ HV']];
  const MD = { trang: 'lop', vai: 'gv', lop: 'ft', mat: 'ca-hai' };
  const nho = { pa: {}, cuon: {} };   // phương án vừa xem của mỗi trang; chỗ cuộn theo hash

  let khung, main, than, noi, tt = {}, dangVe = null, goc0 = null, htoast = 0;

  /* ---------- hash ---------- */
  const doc = (h) => Object.fromEntries(new URLSearchParams(String(h || '').replace(/^#/, '')));
  const viet = (o) => '#' + Object.entries(o).filter(([k, v]) => v !== undefined && v !== null && v !== '' && v !== false && MD[k] !== v || k === 'trang' && v).map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join('&');
  const kieu = (o) => { const r = { ...MD, ...o }; if (r.hv && /^\d+$/.test(r.hv)) r.hv = +r.hv; return r; };
  const paCua = (o) => { const p = window.PA.lay(o.pa); if (o.pa === 'hien-trang' || p && p.trang === o.trang) return o.pa; const c = ds.filter((x) => x.trang === o.trang); return (c.find((x) => x.ma === nho.pa[o.trang]) || c.find((x) => nho.bo && x.ma.endsWith(nho.bo)) || c[0] || {}).ma; };   // chưa xem trang này: lấy bản cùng bộ (ds-x ↔ lop-x)
  const luuCuon = () => { if (main) nho.cuon[location.hash] = { m: main.scrollTop, k: $$('[data-cuon]', than).map((e) => [e.dataset.cuon, e.scrollTop, e.scrollLeft]) }; };
  /* Đổi trạng thái: khoá null / '' = bỏ khỏi hash. Đổi trang / lớp / vai / phương án = về đầu trang; đổi khoá khác = giữ chỗ cuộn. */
  function di(doi, { thay = false } = {}) {
    if (typeof doi === 'string') doi = doc(doi);
    const lon = ['trang', 'pa', 'lop', 'vai'].some((k) => k in doi && String(doi[k] ?? '') !== String(tt[k] ?? ''));
    const moi = { ...tt, ...doi };
    if ('trang' in doi && doi.trang !== tt.trang || 'lop' in doi && doi.lop !== tt.lop) for (const k of ['tab', 'hv', 'xem', 'loc', 'khu']) if (!(k in doi)) delete moi[k];
    if (!('khu' in doi)) delete moi.khu;
    if ('trang' in doi && doi.trang !== tt.trang && !('pa' in doi)) delete moi.pa;
    moi.pa = paCua(moi); luuCuon();
    const h = viet(moi);
    if (h === location.hash) return ve({ giu: true });
    history[thay ? 'replaceState' : 'pushState'](null, '', h);
    dongHop(); if (lon) boPanel();
    ve({ giu: !lon });
  }
  /* Mở trang khác và nhớ đường về. quayLai() trả đúng hash, đúng chỗ cuộn. */
  const mo = (doi) => { const cu = location.hash; di({ goc: cu, ...(typeof doi === 'string' ? doc(doi) : doi) }); };
  function quayLai(md) {
    if (!tt.goc) return di(md || { trang: 'ds' });
    const h = tt.goc; luuCuon(); boPanel(); dongHop(); history.pushState(null, '', h); ve({ tra: true });
  }
  const moHoSo = (hv) => mo({ trang: 'hv', hv });
  const moLop = (lop, them) => mo({ trang: 'lop', lop, ...them });

  /* ---------- vẽ ---------- */
  const chuTrang = () => tt.trang === 'lop' || tt.trang === 'hv' || tt.trang === 'ds' || tt.trang === 'pc' || tt.trang === 'lt' ? 'Học viên & Lớp' : '';
  function veTrinh() {
    if (window.BAM_THU) return;   // tệp bấm thử có thanh riêng: nen/bam-thu.js
    const p = window.PA.lay(tt.pa), o = (ds2, k, gt) => `<span class="doan" role="group">${ds2.map(([m, t]) => `<button type="button" aria-pressed="${gt === m}" data-di="${k}=${m}">${t}</button>`).join('')}</span>`;
    const nhom = NHOM.map(([m, t]) => { const c = ds.filter((x) => x.trang === m && !x.an); return c.length ? `<optgroup label="${t}">${c.map((x) => `<option value="${x.ma}"${x.ma === tt.pa ? ' selected' : ''}>${B.esc(x.ten)}</option>`).join('')}</optgroup>` : ''; }).join('');
    $('.k-trinh', khung).innerHTML = `<select aria-label="Phương án" data-k-pa>${tt.pa === 'hien-trang' ? '<option selected>Hiện trạng</option>' : ''}${nhom}</select>
      ${o(VAI, 'vai', tt.vai)}${tt.vai === 'leader' ? o(MAT, 'mat', tt.mat) : ''}
      ${tt.trang === 'lop' ? `<select aria-label="Lớp" data-k-lop>${LOP.map(([m, t]) => `<option value="${m}"${m === tt.lop ? ' selected' : ''}>${t}</option>`).join('')}${LOP.some(([m]) => m === tt.lop) ? '' : `<option selected>${B.esc(DL.lop(tt.lop)?.ma || tt.lop)}</option>`}</select>` : ''}
      <span class="cach"></span>
      ${p?.doiLuat?.length ? `<button type="button" class="roi" aria-pressed="${tt.luat !== '0'}" data-k="luat">Đổi luật ${p.doiLuat.length}</button>` : ''}
      <button type="button" class="roi" aria-pressed="${tt.pa === 'hien-trang'}" data-k="hien-trang">Hiện trạng</button>
      <button type="button" class="roi" data-k="dat-lai">Dữ liệu ban đầu</button>`;
  }
  function veDau() {
    const n = DL.toi(tt.vai, tt.mat), cong = DL.soViec(tt.vai), ch = DL.chuong(tt.vai);
    const hv = ['Học viên & Lớp', 'trang=ds'], viec = ['Công việc', '', cong], muc = ['gv', 'gvbm', 'tvv'].includes(tt.vai) ? [viec, hv, ['Test']] : [['Tổng quan'], hv, ['Test'], viec, ['Phân tích'], ['Tutor']];   // như khuVucHienThi + navOf: Head, GĐCN, Lead TVV, CX đủ sáu mục
    $('.k-dau', khung).innerHTML = `<div class="k-hieu"><b>PISA</b><span>TRACKING</span></div>
      <nav class="k-nav" aria-label="Menu chính">${muc.map(([t, d, so]) => `<button type="button"${t === chuTrang() ? ' aria-current="page"' : ''} ${d ? `data-di="${d}"` : 'data-k="ngoai"'}>${t}${so ? `<span class="so">${so}</span>` : ''}</button>`).join('')}</nav>
      <div class="k-dau-phai"><label class="k-tim">${B.icon('tim', 16)}<input id="k-tim" type="search" placeholder="Tìm HV, lớp" aria-label="Tìm HV, lớp" autocomplete="off"><kbd>Ctrl K</kbd></label>
      <button type="button" class="k-tron" data-k="phim" aria-label="Phím tắt">?</button>
      <button type="button" class="k-tron" data-k="chuong" aria-label="Thông báo, ${ch.length} mới">${B.icon('chuong', 20)}${ch.length ? `<span class="cham">${ch.length}</span>` : ''}</button>
      <button type="button" class="k-toi" data-k="toi">${B.avatar(n.ten)}<span>${B.esc(n.ngan || n.ten)}</span>${B.icon('xuong', 14)}</button></div>`;
  }
  /* Đang bấm chuột hoặc Tab thì hoãn vẽ: thay màn giữa chừng là mất cú bấm và con trỏ của ô kế. */
  let dangBam = false, hoan = null, sauVe = [];
  function tha() { dangBam = false; setTimeout(() => { if (hoan && !dangBam) ve(hoan); }, 0); }
  function khiVe(fn) { hoan ? sauVe.push(fn) : fn(); }
  /* Vẽ lại: giữ cuộn của main và mọi [data-cuon], giữ focus + con trỏ ô đang gõ (theo id hoặc data-go). */
  function ve({ giu = true, tra = false } = {}) {
    tt = kieu(doc(location.hash)); tt.pa = paCua(tt);
    if (hoan) { giu &&= hoan.giu; tra ||= hoan.tra; } if (dangBam) { hoan = { giu, tra }; return; } hoan = null;
    if (tt.pa && tt.pa !== 'hien-trang') { nho.pa[tt.trang] = tt.pa; nho.bo = tt.pa.match(/-[a-z]$/)?.[0] || nho.bo; }
    khung.toggleAttribute('data-gon', tt.gon === '1'); khung.dataset.luat = tt.luat === '0' ? '0' : '1'; khung.dataset.vai = tt.vai; khung.toggleAttribute('data-ht', tt.pa === 'hien-trang');
    const f = document.activeElement, oPanel = !!panelNay?.el.contains(f), nhoF = f && (oPanel || than.contains(f)) ? { id: f.id, go: f.dataset.go, lam: f.dataset.lam, arg: f.dataset.arg, muc: f.dataset.muc, a: f.selectionStart, b: f.selectionEnd } : null;
    const c = tra ? nho.cuon[location.hash] : giu ? { m: main.scrollTop, k: $$('[data-cuon]', than).map((e) => [e.dataset.cuon, e.scrollTop, e.scrollLeft]) } : null;
    veTrinh(); veDau();
    const moi = document.createElement('div'); moi.className = 'k-than'; than.replaceWith(moi); than = moi;
    dangVe = window.PA.lay(tt.pa) || null;
    if (tt.pa === 'hien-trang') veHienTrang();
    else if (!dangVe) than.innerHTML = B.rong('Phương án này chưa có trong mockup.');
    else try { dangVe.ve(than, tt); } catch (e) { console.error(`[${dangVe.ma}]`, e); than.innerHTML = B.rong(`Lỗi khi vẽ ${dangVe.ma}: ${e.message}`); }
    nhanLuat(than);
    main.scrollTop = c ? c.m : 0;
    if (c) for (const [k, t, l] of c.k) { const e = $(`[data-cuon="${CSS.escape(k)}"]`, than); if (e) { e.scrollTop = t; e.scrollLeft = l; } }
    if (panelNay) vePanel();
    if (nhoF && !(oPanel && panelNay?.el.contains(f))) {
      const q = nhoF.id ? `#${CSS.escape(nhoF.id)}` : nhoF.go ? `[data-go="${CSS.escape(nhoF.go)}"]` : nhoF.muc !== undefined ? `[data-muc="${CSS.escape(nhoF.muc)}"]` : nhoF.lam ? `[data-lam="${CSS.escape(nhoF.lam)}"]${nhoF.arg !== undefined ? `[data-arg="${CSS.escape(nhoF.arg)}"]` : ''}` : null;
      const e = q && $(q, oPanel && panelNay ? panelNay.el : than); if (e) { e.focus({ preventScroll: true }); if (nhoF.a != null) try { e.setSelectionRange(nhoF.a, nhoF.b); } catch { /* ô không có con trỏ */ } }
    }
    if (tt.khu) khoanh(tt.khu, true);
    for (const g of sauVe.splice(0)) g();
    document.dispatchEvent(new CustomEvent('khung-ve-xong', { detail: { tt: { ...tt } } }));
  }
  function nhanLuat(g) {
    const p = window.PA.lay(tt.pa); if (!p?.doiLuat) return;
    $$('[data-doi-luat]', g).forEach((e) => {
      if ($(':scope .k-doi-luat', e)) return;
      const l = p.doiLuat.find((x) => x.ma === e.dataset.doiLuat); if (!l) return console.warn(`Không có đổi luật ${e.dataset.doiLuat} ở ${p.ma}`);
      const n = document.createElement('button'); n.type = 'button'; n.className = 'k-doi-luat'; n.dataset.k = 'xem-luat'; n.dataset.arg = l.ma; n.textContent = 'Đổi luật';
      (e.tagName === 'TR' ? e.cells[0] : e.matches('button,input,select') ? e.parentElement : e).append(n);
    });
  }
  /* Vẽ phương án khác vào một ô của mình (vd HV & Lớp nhúng Phân công). Nút data-lam trong ô gọi đúng phương án nhúng. */
  function nhung(o, ma) { const p = window.PA.lay(ma); o.dataset.nhung = ma; if (!p) { o.innerHTML = B.rong('Phần này chưa có trong mockup.'); return; } p.ve(o, tt); }

  /* ---------- hiện trạng ---------- */
  /* Màn cũ theo sáng / tối của khung. Mở bằng file:// chưa đóng gói thì trình duyệt chặn: màn cũ giữ nền tối. */
  function mauHt(i) { try { i.contentDocument.documentElement.dataset.theme = document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'; } catch { /* khác nguồn */ } }
  function veHienTrang() {
    than.dataset.ht = ''; const q = { trang: tt.trang, lop: tt.lop, vai: tt.vai, tab: tt.tab || '' };
    const ml = window.HIEN_TRANG || [], diemKhop = (x) => (x.trang === q.trang ? 100 : -99) + (x.trang !== 'lop' || x.lop === q.lop ? 20 : 0) + (x.vai === q.vai ? 6 : x.vai === 'leader' && q.vai !== 'tvv' || x.vai === 'gv' && q.vai === 'gvbm' ? 3 : 0) + ((x.tab || '') === q.tab ? 10 : 0);
    const cung = ml.filter((x) => x.trang === q.trang), hop = cung.slice().sort((a, b) => diemKhop(b) - diemKhop(a))[0];
    if (!hop) { than.innerHTML = B.rong('Chưa chụp màn hiện nay của trang này.'); return; }
    const nhom = cung.filter((x) => x.lop === hop.lop && x.vai === hop.vai);
    if (nhom.length > 1) than.innerHTML = `<div class="k-ht-thanh"><span class="doan-chon" role="group" aria-label="Màn hiện nay">${nhom.map((x) => `<button type="button" data-di="tab=${x.tab}" aria-pressed="${x === hop}">${B.esc(((t) => t[0].toUpperCase() + t.slice(1))(x.ten.replace(/ · [^·]*$/, '').replace(/^.*?, /, '')))}</button>`).join('')}</span></div>`;
    const i = document.createElement('iframe'); i.className = 'k-nhung-ht'; i.title = `Màn hiện nay: ${hop.ten}`;
    const n = window.HIEN_TRANG_HTML?.[hop.tep]; n ? i.srcdoc = n : i.src = `${window.HIEN_TRANG_GOC || 'nen/hien-trang/'}${hop.tep}`;
    i.onload = () => mauHt(i); than.append(i);
  }

  /* ---------- lớp nổi ---------- */
  let hopNay = null, panelNay = null;
  function dongHop() { if (!hopNay) return; const h = hopNay; hopNay = null; h.el.remove(); h.neo?.removeAttribute?.('aria-expanded'); if (h.neo?.isConnected && (!document.activeElement || document.activeElement === document.body)) h.neo.focus?.({ preventScroll: true }); }
  /* KHUNG.hop(neo, html | (o)=>…, {rong, lop, lam}): hộp ngay dưới neo; bấm ra ngoài / Esc để đóng. */
  function hop(neo, nd, o = {}) {
    if (hopNay && hopNay.neo === neo && !o.giu) return dongHop();
    dongHop();
    const e = document.createElement('div'); e.className = `k-hop ${o.lop ?? 'k-hop-nho'}`; if (o.rong) e.style.width = `${o.rong}px`; e.setAttribute('role', o.vai || 'dialog'); if (o.ten) e.setAttribute('aria-label', o.ten);
    typeof nd === 'function' ? nd(e) : e.innerHTML = nd;
    noi.append(e); hopNay = { el: e, neo, lam: o.lam }; neo.setAttribute?.('aria-expanded', 'true');
    const K = noi.getBoundingClientRect(), r = neo.getBoundingClientRect(), w = e.offsetWidth, h = e.offsetHeight;
    let x = o.phai ? r.right - K.left - w : r.left - K.left, y = r.bottom - K.top + 6;
    if (y + h > K.height - 8) { const tr = r.top - K.top - h - 6; y = tr > 8 ? tr : Math.max(8, K.height - h - 8); }
    e.style.left = `${Math.max(8, Math.min(x, K.width - w - 8))}px`; e.style.top = `${y}px`;
    (o.lay === false ? null : $('[data-dau], input:not([type=hidden]), textarea, select, button', e))?.focus({ preventScroll: true });
    return e;
  }
  /* mục: 'Tên nhóm' | {ten, lam(){}, arg, nguy, tat, vi, chon, icon} */
  function menu(neo, muc, o = {}) {
    const ds2 = muc.filter(Boolean);
    const e = hop(neo, ds2.map((m, i) => typeof m === 'string' ? `<div class="nhom">${B.esc(m)}</div>` : `<button type="button" role="${m.chon === undefined ? 'menuitem' : 'menuitemradio'}" ${m.chon === undefined ? '' : `aria-checked="${!!m.chon}"`} data-i="${i}" class="${m.nguy ? 'nguy' : ''}"${m.tat ? ' aria-disabled="true"' : ''}>${m.icon ? B.icon(m.icon, 16) : ''}<span>${B.esc(m.ten)}${m.vi ? `<br><span class="phu">${B.esc(m.vi)}</span>` : ''}</span>${m.chon ? `<span class="day">${B.icon('tich', 16)}</span>` : ''}</button>`).join(''), { ...o, lop: 'k-menu', vai: 'menu' });
    e?.addEventListener('click', (ev) => { const b = ev.target.closest('[data-i]'); if (!b || b.getAttribute('aria-disabled')) return; const m = ds2[+b.dataset.i]; ev.stopPropagation(); dongHop(); m.lam?.(m.arg); });   // nổi tiếp tới bam() thì hộp vừa mở bị tắt
    return e;
  }
  /* KHUNG.panel({ten, phu, ve(el), chan:html, rong, nhap}) — ve được gọi lại sau mỗi lần dữ liệu đổi. Đang gõ dở thì hỏi trước khi đóng. */
  function panel(o) {
    if (panelNay && panelNay.do && !o.boNhap) return void hoi({ ten: 'Bỏ phần đang viết?', chu: 'Phần chưa lưu ở panel này sẽ mất.', nut: 'Bỏ', nguy: true }).then((c) => c && panel({ ...o, boNhap: true }));
    boPanel(); const e = document.createElement('aside'); e.className = 'k-panel'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', o.ten || 'Panel'); if (o.rong) e.style.width = `${o.rong}px`;
    panelNay = { ...o, el: e, tu: document.activeElement, do: false }; noi.append(e); vePanel(true);
    e.addEventListener('input', () => { if (panelNay) panelNay.do = true; });
    return e;
  }
  function vePanel(dau) {
    const p = panelNay, e = p.el; if (!dau && p.do) return;   // đang gõ dở: không vẽ đè
    const cu = $('.k-panel-than', e)?.scrollTop || 0, ten = typeof p.ten === 'function' ? p.ten() : p.ten, chan = typeof p.chan === 'function' ? p.chan() : p.chan;
    e.innerHTML = `<header><div><div class="h2 mot-dong">${B.esc(ten || '')}</div>${p.phu ? `<div class="phu mot-dong">${B.esc(p.phu)}</div>` : ''}</div>${B.nut('', { icon: 'sai', loai: 'tron', ten: 'Đóng' }).replace('<button', '<button data-k="dong-panel"')}</header><div class="k-panel-than"></div><footer>${chan || ''}</footer>`;
    const t = $('.k-panel-than', e); const r = p.ve?.(t, tt); if (typeof r === 'string') t.innerHTML = r; t.scrollTop = cu; nhanLuat(t);
    if (dau) $('[data-k="dong-panel"]', e).focus({ preventScroll: true });
  }
  function boPanel() { if (!panelNay) return; const p = panelNay; panelNay = null; p.el.remove(); p.dong?.(); if (p.tu?.isConnected) p.tu.focus({ preventScroll: true }); }
  function dongPanel(ep) { if (panelNay?.do && ep !== true) return hoi({ ten: 'Bỏ phần đang viết?', chu: 'Phần chưa lưu ở panel này sẽ mất.', nut: 'Bỏ', nguy: true }).then((c) => c && boPanel()); boPanel(); }
  function hoi(o) {
    return new Promise((xong) => {
      const e = document.createElement('div'); e.className = 'k-phu'; const tu = document.activeElement;
      e.innerHTML = `<div class="k-hoi" role="alertdialog" aria-label="${B.esc(o.ten)}"><div class="h2">${B.esc(o.ten)}</div>${o.chu ? `<p>${B.esc(o.chu)}</p>` : ''}<footer>${B.nut('Huỷ', {}).replace('<button', '<button data-v="0"')}${B.nut(o.nut || 'Đồng ý', { loai: o.nguy ? 'nguy' : 'chinh' }).replace('<button', '<button data-v="1"')}</footer></div>`;
      const dong = (v) => { e.remove(); tu?.isConnected && tu.focus({ preventScroll: true }); xong(v); };
      e.addEventListener('click', (ev) => { const b = ev.target.closest('[data-v]'); if (b) dong(b.dataset.v === '1'); else if (ev.target === e) dong(false); });
      e.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') { ev.stopPropagation(); dong(false); } if (ev.key === 'Tab') { ev.preventDefault(); const n = $$('button', e); n[(n.indexOf(document.activeElement) + 1) % n.length].focus(); } });
      noi.append(e); $('[data-v="1"]', e).focus();
    });
  }
  /* Hoàn tác rồi báo một câu; trang đã tự báo thì thôi. */
  function lui(f) { $('.k-toast', noi)?.remove(); f(); if (!$('.k-toast', noi)) toast('Đã hoàn tác'); }
  function toast(chu, o = {}) {
    $('.k-toast', noi)?.remove(); clearTimeout(htoast);
    const e = document.createElement('div'); e.className = 'k-toast'; e.setAttribute('role', 'status'); e.innerHTML = `<span>${B.esc(chu)}</span>${o.hoanTac ? B.nut('Hoàn tác', { co: 'nho', loai: 'tron' }) : ''}`;
    if (o.hoanTac) $('button', e).onclick = () => lui(o.hoanTac);
    noi.append(e); htoast = setTimeout(() => e.remove(), o.lau || (o.hoanTac ? 8000 : 3500));
  }
  /* Sửa DL có Hoàn tác: chụp DL → fn() → vẽ lại → toast (hoặc ghi "✓ Đã lưu · Hoàn tác" ngay tại o.tai = selector). */
  function doi(fn, chu, o = {}) {
    const cu = DL.chup(), kq = fn();
    if (kq === false) return false;
    if (panelNay && o.giuPanel !== true) panelNay.do = false;
    ve(); const ht = () => { DL.tra(cu); ve(); };
    khiVe(() => { const n = o.tai && $(o.tai, khung); if (n) daLuu(n, { hoanTac: ht }); else if (chu) toast(chu, { hoanTac: ht }); });
    return kq;
  }
  function daLuu(el, o = {}) { el.innerHTML = `<span class="da-luu" role="status">${B.icon('tich', 14)}Đã lưu${o.hoanTac ? ' · <button type="button">Hoàn tác</button>' : ''}</span>`; if (o.hoanTac) $('button', el).onclick = (e) => { e.stopPropagation(); lui(o.hoanTac); }; }
  function datLai() { DL.datLai(); boPanel(); dongHop(); $('.k-toast', noi)?.remove(); ve(); }
  /* Mở một hash trên dữ liệu ban đầu (dùng cho bảng so sánh, trình bày). */
  function moi(h) { DL.datLai(); boPanel(); dongHop(); $('.k-toast', noi)?.remove(); nho.cuon = {}; const g = String(h).startsWith('#') ? h : `#${h}`; if (g !== location.hash) history.pushState(null, '', g); ve({ giu: false }); }
  function khoanh(khu, cuon = true) {
    $$('.k-khoanh', khung).forEach((e) => e.classList.remove('k-khoanh')); if (!khu) return false;
    const e = $(`[data-khu="${CSS.escape(khu)}"]`, khung); if (!e) return false;
    if (cuon) e.scrollIntoView({ block: e.offsetHeight > main.clientHeight * .8 ? 'start' : 'center' }); e.classList.add('k-khoanh'); return true;
  }

  /* ---------- việc của khung ---------- */
  const K = {
    ngoai: () => toast('Ngoài phạm vi mockup'),
    luat: () => di({ luat: tt.luat === '0' ? null : '0' }, { thay: true }),
    'hien-trang': () => tt.pa === 'hien-trang' ? di({ pa: nho.pa[tt.trang] || null }) : di({ pa: 'hien-trang' }),
    'dat-lai': () => { datLai(); toast('Đã trả về dữ liệu ban đầu'); },
    ve: () => quayLai(), 'dong-panel': () => dongPanel(),
    'xem-luat': (el) => { const l = window.PA.lay(tt.pa).doiLuat.find((x) => x.ma === el.dataset.arg); hop(el, `<div class="h3">Đổi luật ${B.esc(l.ma)}</div><dl class="cot" style="gap:8px;margin-top:8px"><div><dt class="phu">Nay</dt><dd>${B.esc(l.nay)}</dd></div><div><dt class="phu">Đổi</dt><dd>${B.esc(l.doi)}</dd></div><div><dt class="phu">Vì sao</dt><dd>${B.esc(l.viSao)}</dd></div></dl>`, { rong: 380, lay: false }); },
    sos: (el) => { const h = DL.hv(+el.dataset.arg), s = DL.sos(h), l = s.luot; hop(el, `<div class="h3">Vì sao SOS ${s.muc}${s.tam ? ' tạm' : ''}</div><p class="phu" style="margin:4px 0 8px">${B.esc(l)}${s.tam ? ' · chưa đủ điểm' : ''}</p>${s.ky.map((k) => `<div class="hang gian" style="min-height:28px"><span>${B.esc(DL.tenKy(k, h))}</span><span class="so"><b class="do">${B.so(DL.diemKy(h, l, k)) ?? '–'}</b> <span class="mo">cần ${DL.laFt(h) ? B.so(DL.kyVong(h, l, k)) : '70%'}</span></span></div>`).join('')}`, { rong: 260, lay: false }); },
    toi: (el) => { const n = DL.toi(tt.vai, tt.mat), s = document.documentElement.dataset.theme === 'light'; menu(el, [`${n.ten} · ${n.chuc}`, { ten: 'Giao diện tối', chon: !s, lam: () => theme('') }, { ten: 'Giao diện sáng', chon: s, lam: () => theme('light') }, 'Tài khoản', { ten: 'Đăng xuất', lam: K.ngoai }], { phai: true }); },
    chuong: (el) => { const c = DL.chuong(tt.vai); hop(el, `<div class="h3" style="padding:6px 12px">Thông báo</div>${c.map((x) => `<button type="button" class="dong" data-di="${B.esc(x.di)}"><span style="flex:1;min-width:0">${B.esc(x.chu)}<br><span class="phu">${B.esc(x.luc)}</span></span></button>`).join('') || B.rong('Không có thông báo mới')}`, { lop: 'k-menu', rong: 380, phai: true, lay: false }); },
    phim: (el) => { const tg = PA.lay(tt.pa)?.troGiup?.[tt.vai] || []; hop(el, `${tg.map(([a, b]) => `<div style="margin-bottom:10px"><b>${B.esc(a)}</b><div>${B.esc(b)}</div></div>`).join('')}<div class="h3" style="margin:${tg.length ? 16 : 0}px 0 8px">Phím tắt</div>${[['Ctrl K', 'Tìm HV, lớp'], ['↑ ↓', 'Dòng trước, dòng sau'], ['Enter', 'Mở dòng đang chọn'], ['Esc', 'Đóng hộp, đóng panel']].map(([a, b]) => `<div class="hang" style="min-height:30px"><b style="width:72px">${a}</b><span>${b}</span></div>`).join('')}`, { rong: tg.length ? 340 : 280, phai: true, lay: false }); },
  };
  function theme(t) { t ? document.documentElement.dataset.theme = t : delete document.documentElement.dataset.theme; try { localStorage.v72Theme = t; } catch { /* file:// chặn */ } const i = than && $('.k-nhung-ht', than); if (i) mauHt(i); }
  function tim(o) {
    const q = DL.khong(o.value.trim()); if (!q) return dongHop();
    const l = DL.lops.filter((x) => DL.khong(x.ma).includes(q)).slice(0, 4), h = DL.hvs.filter((x) => DL.khong(x.ten).includes(q)).slice(0, 8);
    dongHop(); hop(o, (l.map((x) => `<button type="button" class="dong" data-k-lop-mo="${x.id}"><b>${B.esc(x.ma)}</b><span class="phu">${DL.hvLop(x.id).length} HV</span></button>`).join('') + h.map((x) => `<button type="button" class="dong" data-k-hv="${x.id}">${B.avatar(x.ten, 'nho')}<span class="mot-dong" style="flex:1">${B.esc(x.ten)}</span><span class="phu">${B.esc(DL.lop(x.lop).ma)}</span></button>`).join('')) || B.rong('Không thấy HV hay lớp nào'), { lop: 'k-menu', rong: 360, lay: false, giu: true, ten: 'Kết quả tìm' });
    o.focus({ preventScroll: true });
  }

  /* Uỷ quyền: data-k (khung) · data-di="tab=…&hv=…" · data-lam="ten" data-arg → pa.lam.ten(arg, el, ev) */
  const paTu = (el) => { const n = el.closest('[data-nhung]'); return n ? window.PA.lay(n.dataset.nhung) : dangVe; };
  function goi(ten, el, ev) { const f = hopNay?.el.contains(el) && hopNay.lam?.[ten] || panelNay?.el.contains(el) && panelNay.lam?.[ten] || paTu(el)?.lam?.[ten]; if (!f) return console.warn(`Chưa có lam.${ten} ở ${dangVe?.ma}`); f(el.dataset.arg, el, ev); }
  function bam(ev) {
    const t = ev.target, trongHop = hopNay?.el.contains(t);
    if (hopNay && !trongHop && !hopNay.neo.contains?.(t)) dongHop();
    if (tt.khu && !t.closest('.k-khoanh')) khoanh(null);
    const e = t.closest('[data-k], [data-k-hv], [data-k-lop-mo], [data-di], [data-lam]'); if (!e || !khung.contains(e) || e.disabled) return;
    if (e.matches('input, select, textarea') || t !== e && t.closest('input, select, textarea, label') && e.contains(t.closest('input, select, textarea, label')) && e.tagName === 'TR') return;
    if (e.dataset.kHv) { dongHop(); return moHoSo(+e.dataset.kHv); } if (e.dataset.kLopMo) { dongHop(); return moLop(e.dataset.kLopMo); }
    if (e.dataset.k) return K[e.dataset.k]?.(e);
    if (e.dataset.lam) return goi(e.dataset.lam, e, ev);
    di(e.dataset.di);
  }
  function phim(ev) {
    if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'k') { ev.preventDefault(); $('#k-tim', khung)?.focus(); return; }
    if (ev.key === 'Tab' && panelNay && ev.target.closest?.('.k-panel, .k-toast')) {   // Tab quay vòng trong panel, kể cả nút Hoàn tác của tin báo
      const n = $$('a[href], button, input, select, textarea, [tabindex]', noi).filter((x) => x.closest('.k-panel, .k-toast') && x.tabIndex >= 0 && !x.disabled && x.getClientRects().length && !(x.type === 'radio' && !x.checked && x.name && $(`[name="${CSS.escape(x.name)}"]:checked`, noi)));
      if (ev.target === n[ev.shiftKey ? 0 : n.length - 1]) { ev.preventDefault(); n[ev.shiftKey ? n.length - 1 : 0].focus(); } return;
    }
    if (ev.key === 'Escape') { if (hopNay) { const n = hopNay.neo; dongHop(); n?.focus?.(); ev.preventDefault(); } else if (panelNay) { dongPanel(); ev.preventDefault(); } return; }
    const t = ev.target; if (ev.key === 'Enter' && t.matches?.('tr[tabindex], div[data-lam], div[data-di], li[data-lam], li[data-di]')) { ev.preventDefault(); t.click(); return; }
    if (hopNay?.el.contains(t) || t.id === 'k-tim' && hopNay) { if (['ArrowDown', 'ArrowUp'].includes(ev.key)) { const n = $$('button:not([aria-disabled])', hopNay.el); if (!n.length) return; ev.preventDefault(); const i = n.indexOf(t); n[(i + (ev.key === 'ArrowDown' ? 1 : -1) + n.length) % n.length].focus(); } if (t.id === 'k-tim' && ev.key === 'Enter') $('button', hopNay.el)?.click(); return; }
    /* Danh sách [data-ds] gồm các [data-muc]: ↑ ↓ đổi dòng; data-ds="chon" thì bấm luôn. */
    if (['ArrowDown', 'ArrowUp'].includes(ev.key) && !t.matches?.('textarea, select, input:not([type=search]):not([type=checkbox])')) {
      const g = t.closest?.('[data-ds]') || (t === document.body || t === main ? $('[data-ds]', than) : null); if (!g) return;
      const n = $$('[data-muc]', g).filter((x) => x.offsetParent); if (!n.length) return; ev.preventDefault();
      let i = n.indexOf(t.closest?.('[data-muc]')); if (i < 0) i = n.findIndex((x) => x.getAttribute('aria-selected') === 'true');
      const e = n[Math.max(0, Math.min(n.length - 1, i + (ev.key === 'ArrowDown' ? 1 : -1)))]; if (e.tabIndex < 0) e.tabIndex = -1; e.focus(); if (g.dataset.ds === 'chon') e.click(); else e.scrollIntoView({ block: 'nearest' });
    }
  }
  function gan(o) {
    khung = o || $('#khung') || document.body.appendChild(document.createElement('div')); khung.classList.add('k-khung');
    khung.innerHTML = '<div class="k-trinh" role="toolbar" aria-label="Trình bày mockup"></div><div class="k-web"><header class="k-dau thanh-xanh"></header><main class="k-main" tabindex="-1"><div class="k-than"></div></main><div class="k-noi"></div></div>';
    main = $('.k-main', khung); than = $('.k-than', khung); noi = $('.k-noi', khung); goc0 = khung;
    addEventListener('pointerdown', (ev) => { if (!ev.button) dangBam = true; }, true); for (const k of ['pointerup', 'pointercancel', 'blur', 'click', 'keyup']) addEventListener(k, (ev) => { if (k !== 'blur' || ev.target === window) tha(); }, true);
    addEventListener('keydown', (ev) => { if (ev.key === 'Tab') { dangBam = true; setTimeout(tha, 0); } }, true); addEventListener('change', (ev) => { if (ev.target.matches?.('select')) tha(); }, true);
    khung.addEventListener('click', bam); document.addEventListener('keydown', phim);
    khung.addEventListener('change', (ev) => { const e = ev.target; if (e.matches('[data-k-pa]')) return di({ trang: window.PA.lay(e.value).trang, pa: e.value }); if (e.matches('[data-k-lop]')) return di({ lop: e.value }); if (e.dataset.doi) goi(e.dataset.doi, e, ev); else if (e.dataset.lam && e.matches('input, select, textarea')) goi(e.dataset.lam, e, ev); });
    /* Ô gõ: data-go="ten" → pa.go.ten(giá trị, ô) ; không có thì ghi thẳng vào hash khoá đó. */
    khung.addEventListener('input', (ev) => { const e = ev.target; if (e.id === 'k-tim') return tim(e); if (!e.dataset.go) return; const f = paTu(e)?.go?.[e.dataset.go]; f ? f(e.value, e) : di({ [e.dataset.go]: e.value }, { thay: true }); });
    addEventListener('popstate', () => { boPanel(); dongHop(); ve({ tra: true }); }); addEventListener('hashchange', () => { if (location.hash !== viet({ ...tt })) ve({ tra: true }); });
    try { if (localStorage.v72Theme) theme(localStorage.v72Theme); } catch { /* file:// chặn */ }
    ve({ giu: false });
  }
  window.KHUNG = { gan, di, mo, quayLai, moHoSo, moLop, nhung, ve, toast, hop, dongHop, menu, panel, dongPanel, hoi, daLuu, doi, datLai, moi, khoanh, theme, get tt() { return { ...tt }; }, VAI, MAT, LOP };
})();
