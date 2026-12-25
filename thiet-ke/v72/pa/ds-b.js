/* Học viên & Lớp · B "Lớp trước, HV sau": trái là lớp kèm tín hiệu, phải là HV của lớp đang chọn, mở dòng là làm. Dùng chung window.DSC (ds-a.js). */
(function () {
  const B = window.BP, e = B.esc, C = window.DSC;
  let mo = null;          // HV đang mở dưới dòng
  let giu = [];           // thứ tự lúc mở dòng: lưu xong dòng không nhảy, "HV sau" đúng người
  let locTruoc;           // đổi lọc thì gập dòng, không giữ HV đã bị lọc ra

  let chot = { khoa: '', id: '' };   // lớp tự chọn: giữ đến khi đổi vai, chi nhánh, loại, TVV, phạm vi
  const khoaLop = (tt) => [tt.vai, tt.mat, tt.cn, tt.ld, tt.tv, tt.pv].join('|');

  const vCua = (tt) => C.bangViec(tt);
  /* Tín hiệu một lớp theo vai: số HV có việc, gấp, SOS, thiếu GV. */
  function tinHieu(l, v, tt, loc) {
    const hs = C.phamVi(DL.hvLop(l.id), { ...tt, lc: '' }), sos = [0, 0, 0], khop = loc ? C.apLoc(hs, v, tt) : hs;
    let gap = 0, som = 0;
    for (const h of khop) { const x = v.get(h.id); if (x?.muc === 'gap') gap++; else if (x?.muc === 'som') som++; const m = DL.sos(h).muc; if (m) sos[m - 1]++; }
    return { l, hs, khop: loc ? khop.length : undefined, gap, som, sos, thieu: Object.entries(l.gv).filter(([, g]) => !g).map(([k]) => DL.nganKy(k, l.id)) };
  }
  const thuTuLop = (a, b) => b.gap - a.gap || b.sos[2] - a.sos[2] || b.som - a.som || a.l.ma.localeCompare(b.l.ma);
  function dsLop(tt, v) {
    const loc = C.dsLoc(tt).length > 0;
    let ds = C.lopDang().filter((l) => (!tt.cn || l.cn === tt.cn) && (!tt.ld || l.loai === tt.ld) && (!tt.tv || DL.hvLop(l.id).some((h) => h.tvv === tt.tv)) && (tt.pv === 'tat-ca' || C.lopToi(l, tt))).map((l) => tinHieu(l, v, tt, loc)).filter((x) => x.hs.length || !C.cuaToiCo(tt));
    const giuId = tt.lc || (chot.khoa === khoaLop(tt) ? chot.id : '');
    if (loc) ds = ds.filter((x) => x.khop || x.l.id === giuId);
    return ds.sort(thuTuLop);
  }
  const tatCa = (tt, v) => C.apLoc(C.phamVi(C.dangHoc(), { ...tt, lc: '' }), v, tt);
  /* Chưa chọn lớp: GV, Leader vào thẳng lớp nhiều chuyện nhất; TVV, CX (nhiều lớp) bắt đầu từ mọi HV của mình. */
  const lopChon = (tt, ds) => {
    if (tt.lc) return tt.lc === 'tat' ? '' : tt.lc;
    if (chot.khoa !== khoaLop(tt)) chot = { khoa: khoaLop(tt), id: (['tvv', 'cx'].includes(tt.vai) || C.kinhDoanh(tt)) && ds.length > 1 ? '' : ds[0]?.l.id || '' };
    return chot.id;
  };

  function oLop(x, chon, tt) {
    const cao = x.sos[2] ? 3 : x.sos[1] ? 2 : 1, soSos = x.sos[cao - 1];
    const phai = `<span class="hang" style="gap:6px">${x.thieu.length ? `<span class="chip bad">Thiếu ${x.thieu.join(', ')}</span>` : ''}${soSos ? `<span class="sos m${cao}">${soSos} SOS ${cao}</span>` : ''}</span>`;
    return `<button type="button" class="ds-b-lop" data-muc="${x.l.id}" data-lam="chonLop" data-arg="${x.l.id}" aria-current="${chon}">
      <span class="hang gian"><b>${e(x.l.ma)}</b>${x.gap ? `<span class="do so">${x.gap} gấp</span>` : x.som ? `<span class="vang so">${x.som} tuần này</span>` : ''}</span>
      <span class="hang gian"><span class="phu mot-dong">${x.khop !== undefined ? `${x.khop} / ` : ''}${x.hs.length} HV${tt.vai === 'gv' || x.thieu.length && soSos ? '' : ` · ${e(C.ten(x.l.gvcn))}`}</span>${phai}</span></button>`;
  }

  function dauLop(l, x, tt) {
    const gv = Object.entries(l.gv).map(([k, g]) => g ? '' : tt.vai === 'leader' ? `<button type="button" class="chip bad" data-lam="ganGv" data-arg="${l.id}:${k}" data-khu="phan-cong">Thiếu ${DL.nganKy(k, l.id)}</button>` : `<span class="chip bad">Thiếu ${DL.nganKy(k, l.id)}</span>`).join('');
    return `<div class="ds-b-dau"><h2 class="h2">${e(l.ma)}</h2><span class="phu">Tuần ${l.tuanThu}/${l.tongTuan} · GVCN ${e(C.ten(l.gvcn))}${l.lich ? ` · ${e(l.lich)}` : ''}</span><span class="day"></span>
      ${C.nutXepLich(l, tt)}${B.nut('Hồ sơ Lớp', { lam: 'moHoSoLop', arg: l.id, khu: 'mo-ho-so' })}${B.nut('Lớp kế', { icon: 'phai', lam: 'lopKe', arg: l.id })}<button type="button" class="nut tron vuong" data-lam="menuLop" data-arg="${l.id}" aria-label="Thêm thao tác ${e(l.ma)}">${B.icon('ba', 16)}</button>
      ${gv ? `<div class="ds-b-gv">${gv}</div>` : ''}</div>`;
  }

  /* TVV, Lead TVV: lần gọi PH gần nhất đứng dưới tên, bảng không thêm cột. */
  const duoiTen = (h, tt, motLop) => {
    const lop = motLop ? (h.tt === 'tam-dung' ? 'Tạm dừng' : '') : e(C.lopCua(h).ma);
    if (tt.vai !== 'tvv' && !C.kinhDoanh(tt)) return lop;
    const t = DL.lanCuoiPh(h), n = t && DL.ngayTu(t.ngay);
    return [lop, `<span class="${!t || n > 30 ? 'vang' : ''}">PH ${!t ? 'chưa gọi' : n === 0 ? 'hôm nay' : `${n} ngày`}</span>`].filter(Boolean).join(' · ');
  };
  function bangHv(hs, v, tt, motLop, ca = hs) {
    const cot = [{ an: 'Chọn', rong: '40px' }, { ten: 'Học viên', rong: '228px' }, { ten: 'SOS', rong: '108px' }, { ten: 'Lý do' }, { ten: 'Thi', rong: '96px' }, { ten: 'Bước tiếp', rong: ({ leader: '160px', cx: '156px', tvv: '160px' })[tt.vai] || '184px', luat: tt.vai === 'leader' ? 'DL1' : null }];
    const thu = hs.map((h) => h.id); C.thuTu(ca.map((h) => h.id));
    const chonHet = thu.length && thu.every((i) => C.chon.has(i));
    return `<table class="bang ds-a-bang ds-b-bang"><colgroup>${cot.map((c) => `<col${c.rong ? ` style="width:${c.rong}"` : ''}>`).join('')}</colgroup><thead><tr>${cot.map((c, i) => `<th scope="col"${c.luat ? ` data-doi-luat="${c.luat}"` : ''}>${i === 0 ? `<input type="checkbox" data-lam="chonHet"${chonHet ? ' checked' : ''} aria-label="Chọn tất cả đang hiện">` : e(c.ten || '')}</th>`).join('')}</tr></thead><tbody data-ds="1">${hs.map((h) => {
      const x = v.get(h.id), dang = mo === h.id;
      return `<tr data-muc="${h.id}" data-lam="moDong" data-arg="${h.id}" tabindex="0" aria-expanded="${dang}" aria-selected="${dang || C.chon.has(h.id) || +tt.dong === h.id}"><td>${C.oChon(h)}</td><td>${C.oHv(h, duoiTen(h, tt, motLop))}</td><td>${B.sos(DL.sos(h), h.id)}</td><td>${C.lyDo(x, true, h)}</td><td>${C.thiChu(h)}</td><td>${C.nutViec(h, x, tt)}</td></tr>${dang ? `<tr class="ds-b-mo"><td colspan="${cot.length}"><div class="ds-b-than" data-xem="${h.id}"></div><div class="hang" style="gap:8px">${B.nut('HV trước', { icon: 'trai', co: 'vua', lam: 'keHv', arg: '-1' })}${B.nut('HV sau', { icon: 'phai', co: 'vua', lam: 'keHv', arg: '1' })}<span class="day"></span>${B.nut('Hồ sơ HV', { co: 'vua', lam: 'hoSo', arg: h.id, khu: 'mo-ho-so' })}</div></td></tr>` : ''}`; }).join('')}</tbody></table>`;
  }

  const xepHv = (hs, v) => [...hs].sort(C.theoViec(v));

  /* Đang mở một dòng thì giữ nguyên chỗ từng HV, kể cả HV vừa rời bộ lọc vì làm xong. */
  const yen = (hs, id) => { if (!mo) return hs; const m = DL.hv(mo); if (m && !hs.some((h) => h.id === mo) && (!id || m.lop === id)) hs = [...hs, m]; const i = (h) => { const n = giu.indexOf(h.id); return n < 0 ? 1e9 : n; }; return [...hs].sort((a, b) => i(a) - i(b)); };

  function ve(goc, tt) {
    const loc = [tt.q, tt.loc, tt.tv, tt.cn, tt.ld, tt.pv].join('|'); if (locTruoc !== undefined && loc !== locTruoc) { mo = null; giu = []; } locTruoc = loc;
    const xem = ['sos', 'lich-thi', 'luu-tru'].includes(tt.xem) ? tt.xem : '', tim = tt.q && xem !== 'lich-thi', v = vCua(tt), lops = xem || tim ? [] : dsLop(tt, v), id = xem || tim ? '' : lopChon(tt, lops);
    C.giuChon(tt);
    const pham = C.phamVi(C.dangHoc(), { ...tt, lc: '' }), soSos = pham.filter((h) => DL.sos(h).muc).length;
    const cuon = goc.querySelector('.ds-b-trai')?.scrollTop || 0;
    let phai = '', trai = '';
    if (!xem && !tim) {
      const l = id && DL.lop(id), x = id && (lops.find((y) => y.l.id === id) || tinHieu(l, v, tt));
      const hs = yen(xepHv(id ? C.apLoc(x.hs, v, tt) : tatCa(tt, v), v), id), gioi = tt.het === '1' ? hs.length : 30;
      let hien = hs.slice(0, gioi); const dangMo = hs.find((h) => h.id === mo); if (dangMo && !hien.includes(dangMo)) hien = hs.slice(0, hs.indexOf(dangMo) + 1);
      const goc30 = id ? x.hs : C.phamVi(C.dangHoc(), { ...tt, lc: '' });
      trai = `<nav class="ds-b-trai the" aria-label="Danh sách lớp" data-ds="2"><button type="button" class="ds-b-lop" data-muc="tat" data-lam="chonLop" data-arg="tat" aria-current="${!id}"><span class="hang gian"><b>Tất cả lớp</b><span class="phu so">${lops.length}</span></span></button>${lops.map((y) => oLop(y, y.l.id === id, tt)).join('')}</nav>`;
      phai = `<section class="ds-b-phai" data-khu="danh-sach">${l ? dauLop(l, x, tt) : ''}
        ${C.chon.size ? C.thanhChon(tt) : `<div class="hang xuong" style="gap:8px">${C.chipLoc(goc30, v, id && !C.dsLoc(tt).includes('thieugv') ? { ...tt, boChip: 'thieugv' } : tt)}${C.dsLoc(tt).length || tt.tv ? B.link('Bỏ lọc', { lam: 'boLoc' }) : ''}</div>`}
        <div class="the">${hien.length ? bangHv(hien, v, tt, !!id, hs) : B.rong(C.dsLoc(tt).length ? 'Không có HV khớp lọc' : 'Lớp chưa có HV', C.dsLoc(tt).length ? B.link('Bỏ lọc', { lam: 'boLoc' }) : '')}${hs.length > hien.length ? `<div class="ds-b-them">${B.link(`Xem thêm ${hs.length - hien.length}`, { lam: 'het' })}</div>` : ''}</div></section>`;
    } else if (tim) {
      const k = DL.khong(tt.q.trim()), kq = C.timHv(tt.q), lk = DL.lops.filter((l) => DL.khong(l.ma).includes(k));
      phai = `<section class="ds-b-phai" data-khu="danh-sach">${lk.length ? `<div class="hang xuong" style="gap:8px">${lk.slice(0, 12).map((l) => B.nut(`${l.ma} ›`, { co: 'vua', lam: 'moHoSoLop', arg: l.id })).join('')}</div>` : ''}${C.chon.size ? C.thanhChon(tt) : ''}<div class="the">${kq.length ? bangHv(kq.slice(0, 40), v, tt, false) + (kq.length > 40 ? `<p class="ds-b-them phu so">40 / ${kq.length} HV</p>` : '') : B.rong(`Không thấy “${tt.q}”`, B.link('Bỏ tìm', { lam: 'boTim' }))}</div></section>`;
    }
    let sosChip = '';
    if (xem === 'sos' && !tim) {
      const co = pham.filter((h) => DL.sos(h).muc), ds = C.apLoc(co, v, tt);
      sosChip = C.chon.size ? C.thanhChon(tt) : `<div class="hang xuong" style="gap:8px">${C.chipLoc(co, v, tt)}${B.chon([{ ma: '', ten: 'Mọi kỹ năng' }, ...DL.KY.map((k) => ({ ma: k, ten: DL.TEN_KY[k] }))], tt.kn, { doi: 'locKn', ten: 'Kỹ năng yếu' })}${C.dsLoc(tt).length || tt.tv || tt.kn ? B.link('Bỏ lọc', { lam: 'boLoc' }) : ''}</div>`;
      sosChip += C.bangSos(tt, ds, v);
    }
    goc.innerHTML = `<div class="trang ds-a ds-b">
      <header class="ds-a-dau-trang" data-khu="dau-ds"><h1 class="h1">Học viên &amp; Lớp</h1>
        <nav class="tabs ds-a-xem-tab" role="tablist" aria-label="Cách xem">${[['', 'Lớp'], ['sos', 'SOS', soSos], ['lich-thi', 'Lịch thi'], ['luu-tru', 'Lưu trữ']].map(([m, t, n]) => `<button type="button" role="tab" aria-selected="${!tim && xem === m}" data-lam="doiXem" data-arg="${m}">${t}${n === undefined ? '' : `<span class="ds-a-so so">${n}</span>`}</button>`).join('')}</nav>
        <span class="day"></span>${['leader', 'cx'].includes(tt.vai) ? `<button type="button" class="link" data-di="trang=pc" data-khu="phan-cong">Phân công GV ›</button>` : ''}${C.nutDau(tt)}</header>
      <div class="ds-a-loc" data-khu="tim-loc"><div class="hang xuong" style="gap:10px">${B.oTim(tt.q || '', { go: 'q', goiY: 'Tìm HV, lớp' })}${tim ? '' : `${C.locChung(tt, xem === 'lich-thi')}${C.locTvv(tt)}`}</div></div>
      ${xem && !tim ? (xem === 'sos' ? `<div class="ds-a-loc" data-khu="sos">${sosChip}</div>` : '<div data-khac></div>') : `<div class="ds-b-khung${tim ? ' ds-b-motcot' : ''}">${trai}${phai}</div>`}</div>`;
    const than = goc.querySelector('[data-xem]'); if (than) C.veXem(than, +than.dataset.xem, tt);
    const t = goc.querySelector('.ds-b-trai'); if (t) t.scrollTop = cuon;
    if (xem === 'lich-thi') C.lichThi(goc.querySelector('[data-khac]'), { ...tt, lc: '' });
    if (xem === 'luu-tru' && !tim) C.luuTru(goc.querySelector('[data-khac]'), tt);
  }

  const moHv = (id) => { if (!mo) giu = [...C.thuTu()]; mo = +id || null; if (!mo) giu = []; KHUNG.di({ dong: mo }, { thay: true }); KHUNG.ve(); if (mo) document.querySelector(`tr[data-muc="${mo}"]`)?.scrollIntoView({ block: 'start' }); };
  const lam = {
    ...C.LAM_TRANG,
    boLoc: () => KHUNG.di({ loc: null, tv: null }, { thay: true }),
    chonLop: (id) => { mo = null; C.chon.clear(); KHUNG.di({ lc: id, dong: null, het: null }); },
    lopKe: (id) => { const ds = dsLop(KHUNG.tt, vCua(KHUNG.tt)), i = ds.findIndex((x) => x.l.id === id); const n = ds[(i + 1) % ds.length]; if (n) { lam.chonLop(n.l.id); document.querySelector('.ds-b-lop[aria-current="true"]')?.scrollIntoView({ block: 'nearest' }); } },
    moDong: (id) => moHv(mo === +id ? 0 : id),
    /* Nút trên dòng: mở ngay dưới dòng đúng việc đó. */
    lamViec: (arg) => { if (KHUNG.tt.xem === 'sos') return C.LAM_TRANG.lamViec(arg); const [id, ma] = arg.split(':'); if (ma) C.moViec(+id, ma); moHv(id); },
    xem: (id) => C.LAM_TRANG.lamViec(`${id}:`),
    locKn: (a, el) => KHUNG.di({ kn: el.value }, { thay: true }),
    keHv: (d) => { const ds = giu.length ? giu : C.thuTu(), j = ds[ds.indexOf(mo) + +d]; if (j !== undefined) moHv(j); },
    moHoSoLop: (id) => KHUNG.moLop(id),
    moLopId: (id) => KHUNG.moLop(id),
    doiXem: (m) => { C.chon.clear(); mo = null; KHUNG.di({ xem: m, q: null, loc: null, kn: null }); },
    het: () => KHUNG.di({ het: '1' }, { thay: true }),
    ganGv: (arg, el) => { const [id, ky] = arg.split(':'), l = DL.lop(id);
      KHUNG.menu(el, [`${DL.nganKy(ky, id)} · ${l.ma}`, ...DL.nguois.filter((n) => n.vai === 'gv').map((n) => ({ ten: `${n.ten} · ${DL.soLopGv(n.id)} lớp`, lam: () => KHUNG.doi(() => DL.lam.phanCong(id, ky, n.id), `Đã gán ${n.ten} dạy ${DL.nganKy(ky, id)} · ${l.ma}`) }))]); },
    menuLop: (id, el) => KHUNG.menu(el, [['tvv', 'leader', 'cx'].includes(KHUNG.tt.vai) && { ten: 'Thêm học viên', lam: () => C.hopThemHv(id) }, { ten: 'Xuất Excel lớp', lam: () => KHUNG.toast(`Đã tải Excel: ${DL.lop(id).ma}`) }, ['leader', 'cx'].includes(KHUNG.tt.vai) && { ten: 'Phân công GV', lam: () => KHUNG.di({ trang: 'pc' }) }].filter(Boolean), { phai: true }),
  };
  /* Esc gập dòng đang mở. */
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && !ev.defaultPrevented && mo && document.querySelector('.ds-b-mo') && !document.querySelector('.k-panel, .k-menu, .k-phu')) { const id = mo; moHv(0); document.querySelector(`tr[data-muc="${id}"]`)?.focus(); } });
  /* Quay lại từ Hồ sơ HV / Lớp: mở lại đúng dòng. */
  window.addEventListener('hashchange', () => { const d = new URLSearchParams(location.hash.slice(1)).get('dong'); if (d) mo = +d; });

  PA.them({ ma: 'ds-b', trang: 'ds', ten: 'B · Lớp trước, HV sau',
    loi: 'Trái là lớp kèm tín hiệu, phải là HV của lớp đang chọn.',
    doiLuat: [{ ma: 'DL1', khu: 'danh-sach', nay: 'Muốn nhắc phải mở từng việc rồi gõ @ trong Bình luận.', doi: 'Nút "Nhắc" gửi chuông cho người phải làm, ghi vào lịch sử HV.', viSao: 'Thấy chỗ lệch nhịp thì đẩy được ngay tại dòng.' }],
    lam, ve });
})();
