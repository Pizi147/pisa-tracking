/* ① Chấm Test về một chỗ. Lưới là lưới thật của trang Test; đổi: dải số đầu trang, tuần mở sẵn theo người dạy, GV L R W chỉ còn bài của mình. Dữ liệu giả, không lưu ở đâu. */
(() => {
  const TUAN = { truoc: ['W2 SEP', '07/09 – 13/09/26', 'W3 SEP'], nay: ['W3 SEP', '14/09 – 20/09/26', 'W4 SEP'] };
  const NEN_TUAN = { lrw: { truoc: () => NEN('test-lrw-truoc'), nay: () => NEN('test-lrw-nay') }, s: { truoc: () => NEN('test-s-truoc'), nay: () => NEN('test-s-nay') }, head: { truoc: () => NEN('test-head-truoc'), nay: () => NEN('test-head-nay') } };
  NEN_TUAN.admin = NEN_TUAN.head; NEN_TUAN.gvcn = { truoc: () => NEN('test-gvcn-truoc'), nay: () => NEN('test-gvcn-nay') };
  const KN = { listening: 'Listening', reading: 'Reading', writing1: 'Writing Task 1', writing2: 'Writing Task 2', speaking: 'Speaking' };
  const BON = { writing1: ['TA', 'CC', 'LR', 'GRA'], writing2: ['TR', 'CC', 'LR', 'GRA'], speaking: ['FC', 'LR', 'GRA', 'P'] };
  const CON = { truoc: [['Lê Minh Khoa', 4], ['Cao Khánh Linh', 3], ['Trần Ngọc Hà', 2], ['Ngô Bích Ngọc', 1], ['Phạm Thu Trang', 1], ['Speaking chấm chéo', 1]], nay: [['Trần Ngọc Hà', 23], ['Lê Minh Khoa', 10], ['Cao Khánh Linh', 5], ['Phạm Thu Trang', 3], ['Speaking chấm chéo', 3]], qua: [['Trần Ngọc Hà', 12], ['Speaking chấm chéo', 12], ['Cao Khánh Linh', 9], ['Lê Minh Khoa', 9], ['Phạm Thu Trang', 3]] };
  const BAND = [[39, 9], [37, 8.5], [35, 8], [33, 7.5], [30, 7], [27, 6.5], [23, 6], [19, 5.5], [15, 5], [13, 4.5], [10, 4], [0, 3.5]];
  const band = (n) => BAND.find(([m]) => n >= m)[1];
  let vai, bo, tuan, xem, the, qua, loc;

  /* lưới của một hàng lớp; hàng đóng thì lưới rời khỏi trang để viền hàng đúng như web */
  const luoi = (h) => { if (h._l) return h._l; const k = h.nextElementSibling; if (k && $('.lt-luoi', k)) { h._l = k; k._h = h; } return h._l || null; };
  const ten = (h) => $('.lt-ma', h)?.textContent.trim() || '';
  const oCua = (g) => $$('td[data-kn]', g).filter((t) => $('.o-sua,input', t));
  const trong = (t) => t.dataset.trong === '1' && !t.dataset.cho;
  const chung = (h) => vai === 's' && / FT /.test(ten(h) + ' ');            /* S lớp FT chấm chéo: việc chung, không phải của riêng ai */
  const conLop = (h) => { const l = luoi(h); return l ? oCua(l).filter(trong).length : 0; };
  const khoiQua = (c) => $('#lich-test-no', c), hangCua = (c) => $$('.lt-hang', c);
  function mo1(h, on) {
    h.classList.toggle('dang-mo', on); h.classList.toggle('dong', !on); const l = luoi(h); if (l) on ? h.after(l) : l.remove();
    const b = $('button[title="Mở"],button[title="Thu gọn"]', h); if (b) { b.title = on ? 'Thu gọn' : 'Mở'; b.setAttribute('aria-expanded', on); $('svg', b)?.classList.toggle('rotate-90', on); }
    const n = $('.btn', h); if (n) n.textContent = on ? 'Thu gọn' : 'Nhập điểm';
  }
  /* GV chỉ dạy L R W: bỏ cột, HV và lớp không phải của mình; lớp đã chấm đủ gập ở cuối */
  function choLrw(h) {
    const l = luoi(h); if (!l) return; const b = $('table', l), th = $$('thead th', b), col = $$('col', b), ft = / FT /.test(ten(h) + ' '), cua = new Set(oCua(l).filter((t) => !ft || t.dataset.kn !== 'speaking').map((t) => t.cellIndex)); if (!ft && !cua.size) return;
    const giu = (i) => !i || cua.has(i) || /^Kỳ vọng/.test(th[i].textContent);
    $$(':scope > tbody > tr', b).forEach((r) => { if (![...r.cells].some((t) => cua.has(t.cellIndex) && $('.o-sua,input', t))) r.remove(); });
    $$('tr', b).forEach((r) => [...r.cells].forEach((t, i) => (t.hidden = !giu(i)))); col.forEach((c, i) => { c.hidden = !giu(i); c.style.width = i ? '' : '34%'; if (!giu(i)) c.remove(); });
    b.style.minWidth = '0'; $('.thanh-gv', l)?.remove(); const o = oCua(l).filter((t) => !t.hidden && !/Vắng|Đã huỷ/.test(t.textContent));
    l._tong = o.length; $('.lt-tag-doi', h)?.remove(); $('.lt-dot small', h)?.remove(); $('.lt-dot span', h).lastChild.textContent = ` · ${$$(':scope > tbody > tr', b).length} HV`; tienDo(h);
  }
  function tienDo(h) {
    const c = conLop(h), l = luoi(h), td = $('.lt-td', h), v = $('.lt-vien', h); if (!td) return;
    if (l?._tong) { const x = l._tong - c; td.innerHTML = $('.btn', h) ? `${c} <small>bài</small>` : `${x} / ${l._tong} <small>bài</small><i aria-hidden="true" style="--p:${Math.round((x / l._tong) * 100)}%"></i>`; if (v) { v.textContent = c ? 'Chờ bạn chấm' : '✓ Đã chấm'; v.style.color = c ? '' : 'rgb(var(--ok-rgb))'; if (!c) v.removeAttribute('data-muc'); } }
    else if ($('.btn', h) && vai === 's') td.innerHTML = `${c} <small>${chung(h) ? 'bài S chung' : 'bài'}</small>`;
    else if (h._con !== undefined && !$('.btn', h)) { const m = td.textContent.match(/(\d+) \/ (\d+)/); if (m) { const x = +m[1] + h._con - c; td.innerHTML = `${x} / ${m[2]} <small>bài</small><i aria-hidden="true" style="--p:${Math.round((x / +m[2]) * 100)}%"></i>`; } }
    else if (h._con !== undefined) { const m = td.textContent.match(/\d+/); td.innerHTML = `${+m[0] + h._con - c} <small>bài</small>`; }
    h._con = c;
  }
  function nap(k) {
    const c = $('#test-vung .card', NEN_TUAN[bo][k]()); 
    $$('.lt-tag-doi', c).forEach((t) => { const l = luoi(t.closest('.lt-hang')), s = l && oCua(l).filter((x) => x.dataset.kn === 'speaking' && trong(x)).pop(); if (s) s.dataset.cho = 1; });
    if (bo === 'gvcn') hangCua(khoiQua(c) || c).filter((h) => ten(h) === 'MB FOU 12').forEach((h) => { const o = oCua(luoi(h)).filter(trong)[1]; if (o) o.dataset.cho = 1; });   /* bài này chỉ còn một môn */
    hangCua(c).forEach((h) => { if (vai === 'lrw') choLrw(h); else tienDo(h); mo1(h, false); });
    const q = khoiQua(c); if (q) { $('[aria-expanded]', q)?.parentElement.querySelector('.font-normal')?.remove(); }
    $$('section > div:first-child > .font-normal', c).forEach((e) => e.remove());
    if (vai === 'lrw') { const xong = hangCua(c).filter((h) => !khoiQua(c)?.contains(h) && !conLop(h)); if (xong.length) { const s = $$('section', c).pop(), b = $('table', s), d = html(`<table><tbody><tr class="y1-xong"><td colspan="5"><button type="button" class="y1-gap" aria-expanded="false" data-gap>Đã chấm · ${xong.length} lớp</button></td></tr></tbody></table>`).firstElementChild; xong.forEach((h) => { const t = h.closest('tbody'), kh = t.previousElementSibling; if (kh?.classList.contains('lt-khe')) kh.remove(); t.hidden = true; t.dataset.xong = 1; b.append(t); }); xong[0].closest('tbody').before(d); } }
    return c;
  }
  const kho = {};
  function dem() {
    const so = (k) => hangCua(kho[k]).filter((h) => !khoiQua(kho[k])?.contains(h)), t = (hs, f) => hs.filter(f).reduce((n, h) => n + conLop(h), 0), rieng = (h) => !chung(h);
    if (vai === 'head' || vai === 'admin') { const c = (k) => CON[k].reduce((n, x) => n + x[1], 0) - (kho.bot?.[k] || 0); return { truoc: c('truoc'), nay: c('nay'), qua: c('qua') }; }
    const Q = hangCua(qua); return { truoc: t(so('truoc'), rieng), nay: t(so('nay'), rieng), qua: t(Q, rieng), ...(vai === 's' ? { chung: t([...so('truoc'), ...so('nay'), ...Q], chung) } : {}) };
  }
  function dai() {
    const d = $('.dai-cs', goc), n = dem(), quan = vai === 'head' || vai === 'admin', o = [['truoc', 'Tuần trước'], ['nay', 'Tuần này'], ['qua', 'Quá hạn'], ...(vai === 's' ? [['chung', 'Speaking chung']] : [])];
    d.className = 'dai-cs k-moi y1-dai'; const da = { truoc: [80, 92], nay: [49, 93] }[tuan];
    d.innerHTML = `<span class="dai-cs-o dai-cs-nhom">${quan ? 'Cả chi nhánh' : 'Của bạn'}</span>${quan ? `<span class="dai-cs-o"><span>Đã chấm</span><b class="tabular-nums">${da[0] + (kho.bot?.[tuan] || 0)} / ${da[1]}</b></span>` : ''}<span class="dai-cs-o y1-con">Còn</span>` + o.map(([k, t]) => `<button type="button" class="dai-cs-o y1-so" data-toi="${k}" aria-pressed="${xem === 'chung' ? k === 'chung' : k === tuan}"><span>${t}</span><b class="${k === 'qua' && n[k] ? 'do' : ''}">${n[k] || '✓'}</b></button>`).join('') + (loc ? `<button type="button" class="nut-loc y1-loc" aria-pressed="true" data-boloc aria-label="Bỏ lọc ${loc}">${loc} ✕</button>` : '');
  }
  function locHang() {
    const h = $('#test-vung > div', goc).children[0], khung = $$('[aria-pressed=true]', h).map((b) => b.textContent.trim()).join(' '), ft = /Fast Track/.test(khung), th = /Lớp thường/.test(khung), tr = /Còn trống/.test(khung), toi = /Lớp tôi dạy/.test(khung);
    hangCua(the).forEach((x) => { const f = / FT /.test(ten(x) + ' '), l = luoi(x), cho = $('.thanh-gv', l || x)?.textContent || ''; const an = (ft && !f) || (th && f) || (tr && !conLop(x)) || (toi && l && !oCua(l).length) || (loc && !(loc === 'Speaking chấm chéo' ? /chấm chéo S/ : new RegExp(loc)).test(cho)); const tb = x.closest('tbody'); if (!tb.dataset.xong) { tb.hidden = !!an; const kh = tb.previousElementSibling; if (kh?.classList.contains('lt-khe')) kh.hidden = !!an; } });
  }
  function hienTuan(k, moSan = true) {
    tuan = k; xem = 'lop'; const g = $('#test-vung > div', goc), hang = g.children[0], cu = g.children[2], o = $('button[aria-haspopup=dialog]', hang); the = kho[k];
    if (cu !== the) cu.replaceWith(the); khoiQua(the)?.replaceWith(qua); if (qua && !the.contains(qua)) the.prepend(qua);
    $('b', o).textContent = TUAN[k][0]; $('span', o).textContent = TUAN[k][1]; $$('button', hang).filter((b) => b.textContent.trim() === 'Tuần này').forEach((b) => (b.disabled = k === 'nay'));
    if (moSan) { hangCua(the).forEach((h) => mo1(h, false)); const h = hangCua(the).find((x) => !qua?.contains(x) && conLop(x) && !chung(x)); if (h && !['head', 'admin'].includes(vai)) mo1(h, true); }
    dai(); locHang();
  }
  function moQua() { const q = $('#lich-test-no-than', qua); if (q) q.hidden = false; $('svg', qua)?.classList.add('rotate-90'); const h = hangCua(qua).find((x) => conLop(x) && !x.closest('tbody').hidden); if (h && !['head', 'admin'].includes(vai)) mo1(h, true); qua.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
  /* Speaking chấm chéo của mọi lớp, một danh sách phẳng */
  function phang() {
    xem = 'chung'; const r = [], them = (h, q) => { const l = luoi(h); if (!l || !/ FT /.test(ten(h) + ' ')) return; const kv = $$('thead th', l).findIndex((x) => /^Kỳ vọng/.test(x.textContent)); $$('table > tbody > tr', l).forEach((t) => { const c = $('td[data-kn=speaking]', t); if (c && trong(c)) r.push({ h, t, c, q, kv: t.cells[kv]?.textContent.trim() }); }); };
    hangCua(qua).forEach((h) => them(h, 1)); ['truoc', 'nay'].forEach((k) => hangCua(kho[k]).filter((h) => !qua.contains(h)).forEach((h) => them(h, 0)));
    const g = $('#test-vung > div', goc), cu = g.children[2], c = html(`<div class="card overflow-clip p-0"><table class="bang y1-phang"><colgroup><col style="width:30%"><col><col><col><col><col></colgroup><thead><tr><th class="th" data-kieu="ten">Học viên</th><th class="th" data-kieu="ten">Lớp</th><th class="th" data-kieu="ten">Đợt</th><th class="th" data-kieu="diem">Hạn chấm</th><th class="th" data-kieu="diem">Kỳ vọng</th><th class="th" data-kieu="diem">S</th></tr></thead><tbody></tbody></table></div>`);
    r.forEach((x) => { const o = x.c.cloneNode(true); o._goc = x.c; const han = $('[title*="hạn"]', x.h)?.lastChild.textContent.trim() || '23/09/26', d = $('.bang-phu a', x.t)?.textContent.replace('›', '').trim() || $('.lt-ma-dot', x.h)?.textContent || ''; const tr = html(`<table><tbody><tr class="do-hang"><td class="td" data-kieu="ten"></td><td class="td" data-kieu="ten">${ten(x.h)}</td><td class="td" data-kieu="ten">${d}</td><td class="td tabular-nums ${x.q ? 'font-semibold text-late' : ''}" data-kieu="diem">${han}</td><td class="td font-bold" data-kieu="diem">${x.kv || '–'}</td></tr></tbody></table>`).querySelector('tr'); tr.cells[0].append($('.ten-hv, a', x.t).cloneNode(true)); tr.append(o); $('tbody', c).append(tr); });
    cu.replaceWith(c); the = c; dai();
  }
  function dien(o, { v, cau, chu: ghi }, kv) {
    const cu = o.innerHTML, tt = !kv || kv === '–' ? '' : v > kv ? 'vuot' : v == kv ? 'bang' : 'duoi', dau = tt ? (tt === 'duoi' ? '✗' : '✓') : '';
    const nut = `<span class="inline-flex flex-col items-center"><button type="button" aria-haspopup="dialog" class="o-sua inline-flex max-w-full items-center justify-center gap-1 tabular-nums h-8 px-1.5 min-w-16" aria-label="${KN[o.dataset.kn]}: ${ghi || v}">${ghi ? `<span class="text-[13px] text-dim">${ghi}</span>` : `<span class="whitespace-nowrap text-[14px] font-bold text-kq-${tt || 'bang'}">${dau} ${v.toFixed(1)}</span>${cau !== undefined ? `<span class="text-[13px] font-medium">· ${cau}/40</span>` : ''}`}</button></span>`;
    const ds = [o, o._goc].filter(Boolean); ds.forEach((t) => { t.innerHTML = nut; t.removeAttribute('data-trong'); }); return () => ds.forEach((t) => { t.innerHTML = cu; t.dataset.trong = '1'; });
  }
  function hop(nut) {
    const o = nut.closest('td'), kn = o.dataset.kn, that = o._goc || o, r = that.closest('tr'), l = that.closest('.lt-luoi').parentElement, h = l._h, bang = $('table', l), hv = $('.ten-hv', r)?.textContent || '', cot = $$('thead th', bang).findIndex((x) => /^Kỳ vọng/.test(x.textContent)), kv = parseFloat(r.cells[cot]?.textContent) || null;
    const dot = $('.bang-phu a', r)?.textContent.replace('›', '').trim() || $('.lt-ma-dot', h)?.textContent.trim() || '', tq = qua?.contains(h) ? 'truoc' : tuan, xemThoi = /chỉ xem/.test(nut.getAttribute('aria-label') || '') || !nut.classList.contains('o-sua'), co = !trong(o) && o.textContent.match(/\d\.\d/)?.[0];
    const vungO = BON[kn] ? `<div class="grid grid-cols-[repeat(4,minmax(0,1fr))_4rem] items-end gap-1.5">${[...BON[kn], 'Band'].map((t) => `<span class="text-center text-xs font-medium text-slate-400">${t}</span>`).join('')}${BON[kn].map((t) => `<input class="field text-center tabular-nums w-full px-1" inputmode="decimal" aria-label="${KN[kn]} ${t}" data-td value="${co ? parseInt(co) : ''}" ${xemThoi ? 'disabled' : ''}>`).join('')}<input class="field text-center tabular-nums w-full px-1 font-bold" aria-label="Band" data-band placeholder="-" readonly value="${co || ''}"></div>`
      : `<div class="flex flex-wrap items-center gap-2.5"><label class="text-xs font-medium text-slate-300" for="y1-cau">Số câu đúng</label><input id="y1-cau" class="field text-center tabular-nums w-16" inputmode="numeric" data-cau value="${o.textContent.match(/(\d+)\/40/)?.[1] || ''}" ${xemThoi ? 'disabled' : ''}><span class="text-xs tabular-nums text-slate-500">/ 40</span><span class="ml-2 text-xs font-medium text-slate-300">Band</span><b class="tabular-nums" data-band>${co || '–'}</b></div>`;
    const p = hopNho(nut, { nhan: `${KN[kn]} · ${dot} · ${hv}`, rong: 440, than: `<div class="flex shrink-0 items-start gap-2 border-b pb-2.5 pl-4 pr-3 pt-3" style="border-color:var(--line)"><div class="min-w-0 flex-1"><div class="text-[15px] font-bold text-slate-100">${KN[kn]} · ${dot}</div><div class="mt-0.5 text-[13px] text-slate-400">${hv} · ${ten(h)}</div></div><button type="button" data-dong-hop aria-label="Đóng" class="-mr-1 grid h-9 w-9 shrink-0 place-items-center rounded-md border-0 bg-transparent text-[16px] text-slate-400 hover:text-slate-100">✕</button></div>
      <div class="flex flex-col gap-2.5 px-4 py-3">${vungO}${kv ? `<div class="text-xs tabular-nums text-slate-500">kỳ vọng ${kv.toFixed(1)}</div>` : ''}${xemThoi ? '' : `${co ? '' : `<div><button type="button" class="nut-vang" data-vang>Vắng → ${TUAN[tq][2]}</button></div>`}<label class="block"><span class="mb-1.5 block text-xs font-medium text-slate-300">Nhận xét</span><textarea class="field w-full text-sm" rows="2" placeholder="Ví dụ: thiếu ví dụ cụ thể, câu phức còn sai ngữ pháp"></textarea></label>`}</div>
      ${xemThoi ? '' : `<div class="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t px-4 pb-3 pt-2.5" style="border-color:var(--line)"><button type="button" class="btn btn-sm btn-primary" data-luu="tiep">Lưu · bài tiếp ›</button><button type="button" class="btn btn-sm" data-luu="dong">Lưu · đóng</button></div>`}` });
    const tinh = () => { const b = $('[data-band]', p); if (BON[kn]) { const v = $$('[data-td]', p).map((i) => parseFloat(i.value.replace(',', '.'))); const n = v.some(isNaN) || v.some((x) => x < 0 || x > 9) ? null : Math.round((v.reduce((a, x) => a + x, 0) / 4) * 2) / 2; b.value = n === null ? '' : n.toFixed(1); return n === null ? null : { v: n }; } const c = parseInt($('[data-cau]', p).value); if (isNaN(c) || c < 0 || c > 40) { b.textContent = '–'; return null; } b.textContent = band(c).toFixed(1); return { v: band(c), cau: c }; };
    const nutL = $$('[data-luu]', p), cap = () => { const k = tinh(); nutL.forEach((b) => (b.disabled = !k)); return k; }; if (!xemThoi) cap();
    p.addEventListener('input', cap); p.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('input') && cap()) nutL[0].click(); });
    const xong = (d, tiep) => { const ds = oCua(the).filter((t) => t.dataset.kn === kn || true), kt = ds.slice(ds.indexOf(o) + 1).find((t) => trong(t) && !t.closest('tbody').hidden && t.offsetParent); const moi = trong(o), lui = dien(o, d, kv); p.dong(); if (moi) giam(h, 1); bao(`✓ Đã lưu ${d.chu || d.v.toFixed(1)} · ${hv}`, () => { lui(); if (moi) giam(h, -1); }); if (tiep && kt) hop($('button', kt)); };
    p.addEventListener('click', (e) => { const b = e.target.closest('[data-luu]'); if (b) xong(cap(), b.dataset.luu === 'tiep'); if (e.target.closest('[data-vang]')) xong({ chu: `Vắng → ${TUAN[tq][2]}` }); });
  }
  function giam(h, n) { tienDo(h); const k = qua?.contains(h) ? 'qua' : tuan; (kho.bot ??= {})[k] = (kho.bot[k] || 0) + n; dai(); }
  function batDau(v, n = v) {
    vai = v; bo = n; loc = null; kho.bot = null; kho.truoc = nap('truoc'); kho.nay = nap('nay'); qua = khoiQua(kho[v === 'lrw' ? 'truoc' : 'nay']); 
    const hang = $('#test-vung > div', goc).children[0]; if (v === 'lrw') $$('.nut-loc', hang).forEach((e) => e.parentElement.remove());
    hienTuan(v === 'lrw' ? 'truoc' : 'nay');
    if (v === 'head' || v === 'admin') { $('#lich-test-no-than', qua).hidden = true; $('svg', qua).classList.remove('rotate-90'); ['truoc', 'nay'].flatMap((k) => hangCua(kho[k])).concat(hangCua(qua)).flatMap((x) => (luoi(x) ? $$('.thanh-gv .whitespace-nowrap', luoi(x)) : [])).forEach((s) => { const m = s.textContent.match(/^(.*?)([A-ZĐ][^()·]+) (\(.+\))$/); if (m) s.innerHTML = `${m[1]}<button type="button" class="link" data-doi>${m[2]}</button> ${m[3]}`; }); }
    const f = (e) => {
      const b = e.target.closest('button'), t = e.target.closest('[data-toi]'), al = b?.getAttribute('aria-label') || '';
      if (/^Tuần trước ·/.test(al)) return hienTuan('truoc'); if (/^Tuần sau ·/.test(al) || (b && b.textContent.trim() === 'Tuần này' && !b.dataset.toi)) return hienTuan('nay');
      if (t) { const k = t.dataset.toi; if (k === 'chung') return phang(); if (k !== 'qua') hienTuan(k); else { if (xem === 'chung') hienTuan(tuan, false); moQua(); } if (vai === 'head' || vai === 'admin') ai($(`[data-toi=${k}]`, goc), k); return; }
      if (e.target.closest('[data-boloc]')) { loc = null; dai(); return locHang(); }
      if (b?.matches('[data-gap]')) { const on = b.getAttribute('aria-expanded') !== 'true'; b.setAttribute('aria-expanded', on); $$('[data-xong]', the).forEach((x) => (x.hidden = !on)); return; }
      if (b?.matches('[data-doi]')) return doiNguoi(b);
      if (b && b.closest('td[data-kn]') && b.getAttribute('aria-haspopup') === 'dialog') return hop(b);
      if (b && b.closest('#test-vung > div > :first-child')) { if (b.hasAttribute('aria-pressed')) { const nhom = b.closest('.doan'); if (nhom) $$('button', nhom).forEach((x) => { const on = x === b; x.setAttribute('aria-pressed', on); }); else b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); locHang(); } return; }
      const dq = e.target.closest('#lich-test-no > section > div:first-child, #lich-test-no > div:first-child'); if (dq) { const q = $('#lich-test-no-than', qua); q.hidden = !q.hidden; $('svg', dq).classList.toggle('rotate-90', !q.hidden); return; }
      const h = e.target.closest('.lt-hang'); if (h && !e.target.closest('a')) mo1(h, !h.classList.contains('dang-mo'));
    };
    const go = (e) => { const i = e.target; if (!i.matches?.('td[data-kn] input') || i.closest('.k-hop')) return; const o = i.closest('td'), so = $('input', o), h = o.closest('.lt-luoi').parentElement._h, moi = trong(o); if (i !== so) return; if (moi && so.value.trim()) { o.removeAttribute('data-trong'); giam(h, 1); bao(`✓ Đã lưu ${so.value}/${$$('input', o)[1]?.value || 25} · ${$('.ten-hv', o.closest('tr')).textContent}`, () => { so.value = ''; o.dataset.trong = '1'; giam(h, -1); }); } };
    goc.addEventListener('click', f); goc.addEventListener('change', go); khiRoi(() => { goc.removeEventListener('click', f); goc.removeEventListener('change', go); });
  }
  /* Quản lý: bấm một con số ra ai còn nợ, bấm tên thì chỉ còn lớp người đó nợ */
  function ai(neo, k) { const p = hopNho(neo, { nhan: 'Ai còn bài', rong: 300, than: `<ul class="y1-ai">${CON[k].map(([t, n]) => `<li><button type="button" data-ai="${t}"><span>${t}</span><b class="tabular-nums">${n}</b></button></li>`).join('')}</ul>` }); p.addEventListener('click', (e) => { const b = e.target.closest('[data-ai]'); if (!b) return; loc = b.dataset.ai; p.dong(); dai(); locHang(); const h = hangCua(k === 'qua' ? qua : the).find((x) => (k === 'qua' || !qua.contains(x)) && !x.closest('tbody').hidden); if (h) mo1(h, true); }); }
  function doiNguoi(b) { const cu = b.textContent, p = hopNho(b, { nhan: 'Đổi người chấm', rong: 260, than: `<div class="px-3 pt-3 text-[13px] font-semibold text-dim">Đổi người chấm</div><ul class="y1-ai">${['Trần Ngọc Hà', 'Cao Khánh Linh', 'Lê Minh Khoa', 'Phạm Thu Trang', 'Ngô Bích Ngọc'].map((t) => `<li><button type="button" data-ai="${t}"><span>${t}</span>${t === cu ? '<b aria-hidden="true">✓</b>' : ''}</button></li>`).join('')}</ul>` }); p.addEventListener('click', (e) => { const x = e.target.closest('[data-ai]'); if (!x) return; p.dong(); if (x.dataset.ai === cu) return; b.textContent = x.dataset.ai; bao(`✓ Đã đổi sang ${x.dataset.ai}`, () => (b.textContent = cu)); }); }

  /* Công việc: sáu dòng chấm thành một dòng, bấm mở panel, bấm dòng trong panel sang đúng lớp ở Test */
  const PN = [['qua', 'Quá hạn', '', 'MB FT 101', 9, '08/07/26', 1], ['truoc', 'Tuần trước', 'W2 SEP', 'MB FT 102', 2, '16/09/26'], ['truoc', 'Tuần trước', 'W2 SEP', 'MB FT 101', 1, '16/09/26']];
  function congViec(g, dangMo) {
    const d = gopCham(g, { lop: '2 lớp', con: 12, han: '08/07/26', menu: 6, theoLop: { 'MB FT 101': 10, 'MB FT 102': 2 }, bam: () => mo('①', 'panel') }); if (!dangMo) return;
    $$('.dang-chon', g).forEach((e) => e.classList.remove('dang-chon')); d.classList.add('dang-chon');
    const pn = $('[data-pn]', g); $('h2', pn).textContent = 'Chấm Test'; $('h2', pn).nextElementSibling.innerHTML = '<p class="m-0">Còn 12 bài · 2 lớp</p>';
    $('.kgv-gt [title*="hạn"]', pn).title = '';
    $('.luoi-trong-panel', pn).outerHTML = `<div class="k-moi y1-pn mt-4"><table class="w-full"><thead><tr><th>Tuần thi</th><th>Lớp</th><th>Còn</th><th>Hạn</th><th></th></tr></thead><tbody>${PN.map(([k, t, w, lop, n, h, q]) => `<tr data-sang="${k}|${lop}"><td><b class="${q ? 'text-late' : ''}">${t}</b>${w ? ` <span class="text-dim">${w}</span>` : ''}</td><td>${lop}</td><td class="tabular-nums">${n} bài</td><td class="tabular-nums ${q ? 'font-semibold text-late' : 'text-dim'}">${h}</td><td class="text-right"><button type="button" class="link">Chấm ›</button></td></tr>`).join('')}</tbody></table></div>`;
    $$('footer span,footer p', pn).filter((e) => /còn \d/.test(e.textContent) && !e.children.length).forEach((e) => e.remove());
    pn.addEventListener('click', (e) => { const t = e.target.closest('[data-sang]'); if (t) { const [k, lop] = t.dataset.sang.split('|'); mo('①', 'lrw', { k, lop }); } else if (e.target.closest('button')?.getAttribute('aria-label') === 'Đóng' || chu(e.target.closest('button') || pn, 'Đóng')) mo('①', 'cv'); });
  }
  function toiLop(bu) { if (!bu) return; if (bu.k !== 'qua') hienTuan(bu.k); hangCua(the).forEach((h) => mo1(h, ten(h) === bu.lop && (bu.k === 'qua') === !!qua?.contains(h))); if (bu.k === 'qua') qua?.scrollIntoView({ block: 'nearest' }); }
  Y.push({ so: '①', ten: 'Chấm Test', man: [
    { id: 'lrw', ten: 'Test · GV chỉ dạy L R W', nen: 'test-lrw-truoc', ve: (g, bu) => { batDau('lrw'); toiLop(bu); } },
    { id: 'gvcn', ten: 'Test · mở từ hồ sơ lớp', nen: 'test-gvcn-truoc', an: true, ve: (g, bu) => { batDau('lrw', 'gvcn'); toiLop(bu); } },
    { id: 's', ten: 'Test · GV có dạy Speaking', nen: 'test-s-nay', ve: () => batDau('s') },
    { id: 'head', ten: 'Test · Head, GĐCN', nen: 'test-head-nay', ve: () => batDau('head') },
    { id: 'admin', ten: 'Test · Admin', nen: 'test-admin-nay', ve: () => batDau('admin') },
    { id: 'cv', ten: 'Công việc của GV', nen: 'cv-gv10', ve: (g) => congViec(g) },
    { id: 'panel', ten: 'Bấm "Chấm Test"', nen: 'panel-cham-gv10', ve: (g) => congViec(g, true) },
  ] });
})();
