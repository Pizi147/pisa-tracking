/* 1 · Danh sách Học Viên */
const C = CHUNG.c, NHO = {};
const KN_NHOM = { L: 'L', R: 'R', W: 'W', S: 'S' };
const TEN_VIEC = { 'Chọn bước SOS': 'Chọn bước', 'Xử lý vi phạm': 'Vi phạm', 'Trao đổi với PH': 'Trao đổi PH', 'Trao đổi với PH · SOS': 'PH · SOS', 'Trao đổi với PH · Vi phạm': 'PH · Vi phạm', 'Bàn giao sang MB FT RF 12': 'Bàn giao', 'Tình hình học tập': 'Tình hình', 'GVCN gặp HV': 'Gặp HV', 'Báo PH chuyển lớp': 'Báo chuyển lớp' };
/* nhóm ô tích: [mã, tên nhóm, [[mã ô, chữ, điều kiện]]] ; cùng nhóm là "hoặc", khác nhóm là "và" */
const nhomLoc = (toi, vai) => {
  const cuaToi = (h) => C.viec(toi).filter((v) => v.ds.includes(h.ten));
  return [
    ['chuy', 'Cần chú ý', [['3', 'SOS 3', (h) => h.sos?.[0] === 3], ['2', 'SOS 2', (h) => h.sos?.[0] === 2], ['1', 'SOS 1', (h) => h.sos?.[0] === 1], ...(vai === 'BPXL' ? [] : [['yt', 'Có bậc ý thức', (h) => !!h.bac]])]],
    ['viec', 'Việc của bạn', [['co', 'Có việc', (h) => cuaToi(h).length], ['qh', 'Quá hạn', (h) => cuaToi(h).some((v) => C.qua(v.han))]]],
    /* BPXL chỉ xem tên, lớp, mức SOS (N77): không kỹ năng, không kết quả */
    vai === 'BPXL' ? null : ['kn', 'Kỹ năng yếu', Object.keys(KN_NHOM).map((k) => [k, { L: 'Listening', R: 'Reading', W: 'Writing', S: 'Speaking' }[k], (h) => h.sos?.[1].includes(k)])],
    vai === 'BPXL' ? null : ['kq', 'MT gần nhất', [['dat', 'Đạt kỳ vọng', (h) => h.kq === 'dat'], ['duoi', 'Dưới kỳ vọng', (h) => h.kq === 'duoi'], ['chua', 'Chưa đủ điểm', (h) => h.kq === 'chua']]],
    ['thi', 'Thi thật', [['thang', 'Thi tháng này', (h) => h.thi === '09/2026'], ['dk', 'Có dự kiến', (h) => !!h.thi], ['chua', 'Chưa có lịch', (h) => !h.thi], ['cho', 'Chờ kết quả', () => false]]],
    vai === 'BPXL' ? null : ['case', 'Case', [['chua', 'Chưa có PA', (h) => C.chuaPa(h.ten)], ['chay', 'PA đang chạy', (h) => h.sos && !C.chuaPa(h.ten)]]],
    vai === 'TVV' ? ['hs', 'Hồ sơ', [['thieu', 'Thiếu thông tin', (h) => !h.target], ['dung', 'Tạm dừng', () => false]]] : ['tvv', 'TVV', [...new Set(C.HV.map((h) => h.tvv))].filter(Boolean).map((t) => [t, t, (h) => h.tvv === t]).concat([['khong', 'Chưa có TVV', (h) => !h.tvv]])],
  ].filter(Boolean);
};
function veDs(goc, bu, { vai, toi, cach = 1 }) {
  const pg = $('main .page', goc), vung = $('#hvl-vung', pg), quanLy = /Head|GĐCN|Admin|BPXL/.test(vai), tvv = vai === 'TVV';
  const lops = C.LOP.filter((l) => quanLy || (tvv ? C.trong(l.ma).some((h) => h.tvv === toi) : l.gvcn === toi || Object.values(l.day).includes(toi)));
  const cuaLop = (l) => C.trong(l.ma).filter((h) => !tvv || h.tvv === toi), het = lops.flatMap(cuaLop);
  const st = (NHO[toi + cach] ??= { loai: 'tat', tab: 'tat-ca', tim: '', lop: '', tich: new Set(), mo: new Set([C.viec(toi).flatMap((v) => v.lops).find((m) => lops.some((l) => l.ma === m)) || lops[0]?.ma]), gap: new Set(), xep: 'ten' });
  if (bu?.tab) Object.assign(st, { tab: bu.tab, loai: 'tat', lop: '', tim: bu.tim || '', tich: new Set(bu.tich) }), st.gap.clear();
  if (bu?.tim) khiRoi(() => { st.tim = ''; });
  if (/BPXL|Admin/.test(vai)) $$('button', pg).filter((b) => /^\+ (Thêm học viên|Lớp)$/.test(b.textContent.trim())).forEach((b) => b.remove());
  /* đang lọc hay ở Đang SOS: mọi lớp khớp mở sẵn, gập lại được */
  const tuMo = () => st.tab === 'sos' || !!(st.tich.size || st.tim.trim()), dangMo = (ma) => (tuMo() ? !st.gap.has(ma) : st.mo.has(ma)), datMo = (ma, mo) => (tuMo() ? st.gap[mo ? 'delete' : 'add'](ma) : st.mo[mo ? 'add' : 'delete'](ma));
  const nhom = nhomLoc(toi, vai), viecHv = (h) => C.viec(toi).filter((v) => v.ds.includes(h.ten) && v.lops.includes(h.lop));
  const qhLoai = (k) => C.dem(C.viec(toi).filter((v) => C.qua(v.han) && daydu(k).some((l) => v.lops.includes(l.ma))));
  /* đầu trang: loại lớp */
  const dau = $('.doan', pg), daydu = (k) => lops.filter((l) => k === 'tat' || l.loai === k);
  const nutLoai = [['tat', 'Tất cả'], ['ft', 'Fast Track'], ['th', 'Lớp thường']];
  if (!lops.length) {
    dau?.remove(); $('[role=tablist]', pg)?.remove(); $$('.ml-auto > *', pg.firstElementChild).forEach((x) => x.remove());
    vung.innerHTML = '<div class="c-rong"><p>Chưa có lớp nào</p><button type="button" class="btn btn-primary h-9">Công việc ›</button></div>'; $('button', vung).addEventListener('click', () => CHUNG.moCongViec()); return;
  }
  const dauMoi = html('<span role="group" aria-label="Loại lớp" class="doan k-moi"></span>'); dauMoi.hidden = new Set(lops.map((l) => l.loai)).size < 2; dau ? dau.replaceWith(dauMoi) : $('h1', pg).after(dauMoi);
  C.nhuCu(pg.firstElementChild, '.ml-auto > *');
  const tabs = $$('[role=tab]', pg);
  tabs.forEach((t) => t.addEventListener('click', () => { st.tab = t.dataset.tab; st.gap.clear(); ve(); }));
  const nopLoc = (h, tru) => nhom.every(([ma, , o]) => { if (ma === tru) return true; const d = o.filter(([k]) => st.tich.has(ma + ':' + k)); return !d.length || d.some(([, , f]) => f(h)); });
  const coBan = () => { const q = st.tim.trim().toLowerCase(); return daydu(st.loai).filter((l) => !st.lop || l.ma === st.lop).flatMap(cuaLop).filter((h) => (st.tab !== 'sos' || h.sos) && (st.tab !== 'lich-thi' || h.thi) && (!q || (h.ten + ' ' + h.lop).toLowerCase().includes(q))); };
  /* HV đang chuyển lớp hiện ở cả lớp cũ và lớp mới */
  const viecCl = (x) => C.viec(toi).filter((v) => v.ds.includes(x.ten) && v.lops.includes(x.lop) && C.hv(x.ten).lop !== x.lop);
  const chuyen = (ma) => (st.tab !== 'tat-ca' ? [] : (CHUNG.A?.chuyen() || []).filter((x) => x.lop === ma && [...st.tich].every((k) => k === 'viec:co' ? viecCl(x).length : k === 'viec:qh' && viecCl(x).some((v) => C.qua(v.han))) && x.ten.toLowerCase().includes(st.tim.trim().toLowerCase()) && (!tvv || C.hv(x.ten).tvv === toi)));
  const dangLoc = () => st.tich.size || st.tim.trim() || st.lop;
  const oTich = () => { const g = coBan(); return nhom.map(([ma, ten, o]) => `<fieldset><legend>${ten}</legend>${o.map(([k, chu, f]) => { const n = g.filter((h) => nopLoc(h, ma) && f(h)).length, bat = st.tich.has(ma + ':' + k); return `<label class="c-tich ${n || bat ? '' : 'khong'}"><input type="checkbox" data-t="${ma}:${k}" ${bat ? 'checked' : ''} ${n || bat ? '' : 'disabled'}><span>${chu}</span><b>${n}</b></label>`; }).join('')}</fieldset>`).join('') + `<fieldset class="c-xep"><legend>Xếp HV</legend>${[['ten', 'Theo tên'], ['chuy', 'Cần chú ý trước']].map(([k, t]) => `<label class="c-tich"><input type="radio" name="c-xep" data-xep="${k}" ${st.xep === k ? 'checked' : ''}><span>${t}</span></label>`).join('')}</fieldset>`; };
  const noiTich = (g) => { g.addEventListener('change', (e) => { const i = e.target; if (i.dataset.t) i.checked ? st.tich.add(i.dataset.t) : st.tich.delete(i.dataset.t); else if (i.dataset.xep) st.xep = i.dataset.xep; else return; st.gap.clear(); const nho = i.dataset.t || i.dataset.xep; veBang(); g.querySelector('.c-nhoms').innerHTML = oTich(); $(`[data-t="${nho}"],[data-xep="${nho}"]`, g)?.focus(); demHop(g); }); };
  const demHop = (g) => { const d = $('.c-hop-dem', g); if (d) d.textContent = `${loc().length} HV`; };
  const loc = () => coBan().filter((h) => nopLoc(h));
  const boLoc = () => { st.tich.clear(); st.gap.clear(); st.tim = ''; st.lop = ''; ve(); };
  const uuTien = (h) => (viecHv(h).some((v) => C.qua(v.han)) ? 100 : 0) + (h.sos?.[0] || 0) * 10 + (h.bac ? 5 : 0) + Math.min(viecHv(h).length, 4);
  function dongHv(h) {
    const v = viecHv(h), chu = (x) => TEN_VIEC[x.viec] || x.viec;
    return `<tr><td><span class="c-hang"><button type="button" class="c-ten" data-hv="${h.ten}">${h.ten}</button><small>${h.ns}</small></span></td><td class="so">${h.vao}</td><td class="so">${h.target}</td><td class="so">${h.thi}</td><td>${h.tvv || '<span class="c-mo-nhat">Chưa có TVV</span>'}</td>
      <td><span class="c-hang">${h.sos ? (vai === 'BPXL' ? C.sos(h.sos[0]) : `<button type="button" data-sos="${h.ten}" class="c-sos ${S_LOP[h.sos[0]]}">SOS ${h.sos[0]} · ${h.sos[1].join(', ')}</button>`) : ''}${h.bac && vai !== 'BPXL' ? `<button type="button" class="c-bac" data-bac="${h.ten}">${h.bac}</button>` : ''}</span></td>
      <td><span class="c-hang">${v.slice(0, 2).map((x, i) => `<button type="button" class="c-chip ${C.qua(x.han) ? 'qua' : ''}" data-v="${h.ten}|${i}" title="${x.viec} · hạn ${x.han}">${chu(x)}</button>`).join('')}${v.length > 2 ? `<button type="button" class="c-chip nua" data-nua="${h.ten}" aria-label="Thêm ${v.length - 2} việc">+${v.length - 2}</button>` : ''}</span></td>
      <td class="phai"><button type="button" class="ba-cham" data-menu="${h.ten}" aria-haspopup="menu" aria-label="Thao tác · ${h.ten}">⋯</button></td></tr>`;
  }
  const COT = '<colgroup>' + (cach === 2 ? [21.7, 7.8, 6.8, 9.2, 12, 15.9] : [21, 7, 7, 10, 11, 18]).map((x) => `<col style="width:${x}%">`).join('') + '<col><col style="width:56px"></colgroup><thead><tr><th>Học viên</th><th class="so">Đầu vào</th><th class="so">Target</th><th class="so">Dự kiến thi</th><th>TVV</th><th>Cần chú ý</th><th>Việc của bạn</th><th></th></tr></thead>';
  function veBang() {
    const ds = loc(), hop = $('.c-ds-bang', vung), dl = $('.c-dang-loc', vung), nut = $('[data-loc]', vung);
    if (nut) { nut.innerHTML = `<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M1 3h12M3.5 7h7M6 11h2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>Lọc${st.tich.size ? ` · ${st.tich.size}` : ''}`; nut.classList.toggle('dang', !!st.tich.size); }
    const chips = nhom.flatMap(([ma, , o]) => o.filter(([k]) => st.tich.has(ma + ':' + k)).map(([k, t]) => [ma + ':' + k, t]));
    dl.hidden = !dangLoc(); dl.innerHTML = `<b>${ds.length} HV</b>${chips.map(([k, t]) => `<button type="button" class="c-bo" data-bo="${k}" aria-label="Bỏ ${t}">${t}<span aria-hidden="true">✕</span></button>`).join('')}<button type="button" class="c-lk" data-bo-het>Bỏ lọc</button>`;
    $$('[data-bo]', dl).forEach((b) => b.addEventListener('click', () => { st.tich.delete(b.dataset.bo); ve(); })); $('[data-bo-het]', dl).addEventListener('click', boLoc);
    const xep = (a) => (st.xep === 'ten' ? a : [...a].sort((x, y) => uuTien(y) - uuTien(x)));
    const trongRong = '<div class="c-rong"><p>Không HV nào khớp</p><button type="button" class="btn h-9" data-bo-loc>Bỏ lọc</button></div>';
    if (st.tab === 'lich-thi') {
      const th = [...new Set(ds.map((h) => h.thi))].sort((a, b) => a.split('/').reverse().join('') - b.split('/').reverse().join(''));
      hop.innerHTML = th.length ? th.map((t) => `<section><div class="c-lop khong"><b class="c-ma">Tháng ${t}</b><span class="c-si">${ds.filter((h) => h.thi === t).length} HV</span></div><table class="c-bang">${COT}<tbody>${ds.filter((h) => h.thi === t).map(dongHv).join('')}</tbody></table></section>`).join('') : trongRong;
    } else {
      const nhomL = daydu(st.loai).filter((l) => (!st.lop || l.ma === st.lop) && (!(dangLoc() || st.tab === 'sos') || ds.some((h) => h.lop === l.ma) || chuyen(l.ma).length));
      hop.innerHTML = nhomL.length ? nhomL.map((l) => {
        const em = xep(ds.filter((h) => h.lop === l.ma)), mo1 = dangMo(l.ma), n = C.tongCham(toi, l.ma), viec = C.viec(toi).filter((v) => v.lops.includes(l.ma) && v.muc !== 'cham-diem'), qh = C.dem(viec.filter((v) => C.qua(v.han))), loc1 = (k) => st.lop === l.ma && st.tich.size === 1 && st.tich.has('viec:' + k), testQua = C.conCham(toi).some((x) => x.lop === l.ma && C.qua(x.han)), dem = [3, 2, 1].map((m) => [m, em.filter((h) => h.sos?.[0] === m).length]).filter((x) => x[1]), tong = C.trong(l.ma).length, cl = chuyen(l.ma);
        return `<section aria-label="${l.ma}"><div class="c-lop" data-lop="${l.ma}"><button type="button" class="c-mo" aria-expanded="${mo1}" aria-label="${mo1 ? 'Thu gọn' : 'Mở'} ${l.ma}">${C.muiTen(mo1)}</button><button type="button" class="c-ten c-ma" data-hsl="${l.ma}">${l.ma}</button><span class="c-si">${em.length < tong ? `${em.length}/${tong} HV` : `${em.length} HV`}</span><span class="c-cn"><i>GVCN</i> ${l.gvcn}</span><span class="c-hang c-dem-sos">${dem.map(([m, x]) => `${C.sos(m)}<span class="c-x">${x}</span>`).join('')}</span><span class="c-hang c-cuoi">${viec.length ? `<button type="button" class="c-nviec" data-nv="co|${l.ma}" aria-pressed="${loc1('co')}">${C.dem(viec)} việc</button>` : ''}${qh ? `<button type="button" class="c-nviec qua" data-nv="qh|${l.ma}" aria-pressed="${loc1('qh')}">${qh} quá hạn</button>` : ''}${n ? `<button type="button" class="c-cham k-moi ${testQua ? 'qua' : ''}" data-cham="${l.ma}">Chấm Test ${n} ›</button>` : ''}</span><button type="button" class="ba-cham" data-ml="${l.ma}" aria-haspopup="menu" aria-label="Thao tác · ${l.ma}">⋯</button></div>${mo1 ? cl.map((x) => `<div class="a-hl k-moi"><b>${x.nhan}</b><button type="button" class="a-hl-hv" data-phieu="${x.ten}"><span>${x.ten}</span><span>${x.chu} ›</span></button>${viecCl(x).map((v, i) => `<button type="button" class="c-chip ${C.qua(v.han) ? 'qua' : ''}" data-vcl="${x.ten}|${x.lop}|${i}" title="${v.viec} · hạn ${v.han}">${TEN_VIEC[v.viec] || v.viec}</button>`).join('')}</div>`).join('') + (em.length ? `<table class="c-bang">${COT}<tbody>${em.map(dongHv).join('')}</tbody></table>` : cl.length ? '' : '<p class="c-trong">Chưa có HV</p>') : ''}</section>`;
      }).join('') : trongRong;
    }
    $('[data-bo-loc]', hop)?.addEventListener('click', boLoc);
    const nutMo = $('[data-mo-het]', vung); if (nutMo) nutMo.textContent = daydu(st.loai).every((l) => dangMo(l.ma)) ? 'Thu gọn tất cả' : 'Mở tất cả';
  }
  function noi(hop) {
    hop.addEventListener('click', (e) => {
      const b = e.target.closest('button'), d = b?.dataset || {};
      if (d.phieu) return CHUNG.A.moKhung({ loai: 'phieu', ten: d.phieu, toi, vai }); if (d.hv) return C.moHv(d.hv); if (d.hsl) return C.moLop(d.hsl); if (d.cham) return C.moTest({ lop: d.cham, tuan: C.conCham(toi).find((x) => x.lop === d.cham).tuan });
      if (d.sos) return goi('moTuyen', { ten: d.sos, vai }); if (d.bac) return goi('moVp', { ten: d.bac, vai });
      if (d.vcl) { const [ten, lop, i] = d.vcl.split('|'); return C.mo(viecCl({ ten, lop })[i], ten, veBang); }
      if (d.v) { const [ten, i] = d.v.split('|'); return C.mo(viecHv(C.hv(ten))[i], ten, veBang); }
      if (d.nua) return C.menu(b, 'Việc của bạn', viecHv(C.hv(d.nua)).map((v) => [`${v.viec} · ${v.han}`, () => C.mo(v, d.nua, veBang)]));
      if (d.menu) return C.menu(b, 'Thao tác', [['Hồ sơ HV', () => C.moHv(d.menu)], ...(['BPXL', 'TVV'].includes(vai) ? [] : [['Ghi vi phạm', () => goi('moVp', { ten: d.menu, vai, moi: true })]])]);
      if (d.ml) return C.menu(b, 'Thao tác', [['Hồ sơ Lớp', () => C.moLop(d.ml)], ['Chấm Test', () => C.moTest({ lop: d.ml })], ['+ Học viên', () => bao('Mở như web đang dùng')]]);
      /* số việc của lớp: lọc đúng HV có việc đó ; bấm lại thì bỏ. Việc cả lớp không gắn HV thì sang Công việc */
      if (d.nv) { const [k, ma] = d.nv.split('|'), viec = C.viec(toi).filter((v) => v.lops.includes(ma) && v.muc !== 'cham-diem' && (k === 'co' || C.qua(v.han))); if (b.getAttribute('aria-pressed') === 'true') return boLoc(); if (!viec.some((v) => v.ds.length)) return CHUNG.moCongViec({ muc: 'tat', lop: ma }); st.tich = new Set(['viec:' + k]); Object.assign(st, { lop: ma, tim: '', tab: 'tat-ca' }); st.gap.clear(); ve(); return $(`[data-nv="${d.nv}"]`, vung)?.focus(); }
      const l = e.target.closest('[data-lop]'); if (l) { const ma = l.dataset.lop; datMo(ma, !dangMo(ma)); veBang(); $(`[data-lop="${ma}"] .c-mo`, hop)?.focus(); }
    });
  }
  function ve() {
    dauMoi.innerHTML = nutLoai.filter(([k]) => daydu(k).length && (k === 'tat' || daydu(k).length < lops.length || k === st.loai)).map(([k, t]) => { const q = k === 'tat' ? 0 : qhLoai(k); return `<button type="button" data-l="${k}" aria-pressed="${st.loai === k}">${t}<b class="tabular-nums">${daydu(k).length}</b>${q ? `<b class="c-q">· ${q} việc quá hạn</b>` : ''}</button>`; }).join('');
    $$('[data-l]', dauMoi).forEach((b) => b.addEventListener('click', () => { st.loai = b.dataset.l; st.lop = ''; ve(); }));
    const co = daydu(st.loai).flatMap(cuaLop), so = { 'tat-ca': co.length, sos: co.filter((h) => h.sos).length, 'lich-thi': co.filter((h) => h.thi).length };
    tabs.forEach((t) => { const bat = t.dataset.tab === st.tab; t.setAttribute('aria-selected', bat); t.tabIndex = bat ? 0 : -1; ['border-[color:var(--accent)]', 'text-[color:var(--text)]'].forEach((c) => t.classList.toggle(c, bat)); t.classList.toggle('border-transparent', !bat); const s = $('span', t); if (s && t.dataset.tab in so) s.textContent = so[t.dataset.tab]; });
    if (st.tab === 'phan-cong') { vung.replaceChildren(...$('#hvl-vung', NEN('b-ds-pc')).childNodes); C.nhuCu(vung, 'button, a'); return; }
    vung.className = ''; vung.innerHTML = `<div class="c-hang-loc"><label class="c-tim"><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><circle cx="6" cy="6" r="4.4" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M9.4 9.4L13 13" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg><input class="field h-9" aria-label="Tìm học viên, lớp" placeholder="Tìm học viên, lớp" value="${st.tim}"></label><button type="button" class="btn h-9 c-nut" data-lop1 aria-haspopup="menu">${st.lop || 'Mọi lớp'}${C.mui}</button>${cach === 1 ? '<button type="button" class="btn h-9 c-nut k-moi" data-loc aria-haspopup="dialog"></button>' : ''}<span class="c-dang-loc" role="status"></span>${st.tab === 'lich-thi' ? '' : '<button type="button" class="btn h-9 c-nut c-phai" data-mo-het></button>'}</div>${cach === 2 ? `<div class="c-hai"><aside class="card c-cot k-moi" aria-label="Lọc"><div class="c-nhoms">${oTich()}</div></aside><div class="card c-ds-bang"></div></div>` : '<div class="card c-ds-bang"></div>'}`;
    const o = $('.c-tim input', vung); o.addEventListener('input', () => { st.tim = o.value; st.gap.clear(); veBang(); if (cach === 2) $('.c-nhoms', vung).innerHTML = oTich(); });
    $('[data-lop1]', vung).addEventListener('click', (e) => C.chon(e.currentTarget, 'Lớp', [['', 'Mọi lớp'], ...daydu(st.loai).map((l) => [l.ma, l.ma])], st.lop, (x) => { st.lop = x; if (x) st.mo.add(x); ve(); }));
    $('[data-loc]', vung)?.addEventListener('click', (e) => { const h = hopNho(e.currentTarget, { nhan: 'Lọc', rong: 720, than: `<div class="c-nhoms c-ba">${oTich()}</div><footer class="c-hop-chan"><b class="c-hop-dem" role="status"></b><button type="button" class="c-lk" data-xoa>Bỏ lọc</button><button type="button" class="btn h-9" data-dong-hop>Đóng</button></footer>` }); demHop(h); noiTich(h); $('[data-xoa]', h).addEventListener('click', () => { h.dong(); boLoc(); }); });
    if (cach === 2) noiTich($('.c-cot', vung));
    $('[data-mo-het]', vung)?.addEventListener('click', () => { const ds = daydu(st.loai), het = ds.every((l) => dangMo(l.ma)); ds.forEach((l) => datMo(l.ma, !het)); veBang(); });
    veBang(); noi($('.c-ds-bang', vung));
  }
  ve(); C.nghe(vung, veBang);
}
const man = (id, ten, vai, nen, toi, cach) => ({ id, ten, vai, nen, trang: 'ds', toi, ve: (g, bu) => veDs(g, bu, { vai, toi, cach }) });
MAN('1', [
  { ...man('gvcn', 'Hộp Lọc ①', 'GVCN', '', HA, 1), nen: 'a-ds-gvcn-mo' }, { ...man('gvcn-cot', 'Cột ô tích ②', 'GVCN', '', HA, 2), nen: 'a-ds-gvcn-mo' },
  { ...man('gv', 'GV bộ môn', 'GV', '', LINH), nen: 'a-ds-lrw' }, { ...man('gvs', 'GV Speaking', 'GV', '', THUTRANG), nen: 'a-ds-gvs' }, { ...man('gv-moi', 'GV chưa có lớp', 'GV', '', 'Mạc Thùy Linh'), nen: 'a-ds-lrw' },
  { ...man('tvv', 'HV của tôi', 'TVV', '', MAI), nen: 'a-ds-tvv' }, { ...man('head', 'Cả chi nhánh', 'Head', '', VY), nen: 'a-ds-head' }, { ...man('gdcn', 'Cả chi nhánh', 'GĐCN / CX', '', BINH), nen: 'a-ds-head' },
  { ...man('bpxl', 'Cả chi nhánh', 'BPXL', '', XEPLICH), nen: 'a-ds-bpxl' }, { ...man('admin', 'Cả chi nhánh', 'Admin', '', 'Đặng Thanh Tùng'), nen: 'a-ds-head' },
]);
