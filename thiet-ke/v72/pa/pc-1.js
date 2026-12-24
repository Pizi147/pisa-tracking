/* Phân công GV, cách 1: lưới lớp × kỹ năng. Chỗ thiếu lên đầu, gợi ý GV còn trống, chọn xong lưu gộp, đổi từ tuần nào.
   window.PHANCONG: phần dùng chung với pc-2 và Hôm nay của tôi. Khoá hash: pc_loc (lớp / GV cần tìm qua tt.loc), pc_kieu. */
(function () {
  const B = window.BP, e = B.esc;
  const KYS = { ft: ['L', 'R', 'W1', 'W2', 'S'], th: ['L', 'R', 'W', 'S'] }, NHOM_KY = (k) => k[0];
  const gvs = () => DL.nguois.filter((n) => n.vai === 'gv');
  const mo = () => DL.lops.filter((l) => !l.kt);
  const thieuKy = (l) => KYS[l.loai].filter((k) => !l.gv[k] && !l.choDoi.some((c) => c.ky === k));
  /* Đã giao nhưng từ tuần sau mới nhận: tuần này vẫn trống. nang0: lớp thiếu nhiều nhất lên đầu, nhớ số lúc đầu nên giao một chỗ thì lớp không nhảy vị trí. */
  const trongKy = (l) => KYS[l.loai].filter((k) => !l.gv[k] && l.choDoi.some((c) => c.ky === k)), dau0 = {}, nang0 = (l) => (dau0[l.id] = Math.max(dau0[l.id] || 0, thieuKy(l).length));
  /* Số lớp mỗi GV đang giữ (cộng cả chỗ sắp nhận), để so với mức chung. */
  const tai = (doi = {}) => { const m = Object.fromEntries(gvs().map((g) => [g.id, new Set()])); for (const l of mo()) for (const k of KYS[l.loai]) { const g = doi[`${l.id}|${k}`] || l.choDoi.find((c) => c.ky === k)?.gv || l.gv[k]; if (g) m[g]?.add(l.id); } return Object.fromEntries(Object.entries(m).map(([k, s]) => [k, s.size])); };
  const tb = (t) => { const v = Object.values(t); return v.reduce((a, b) => a + b, 0) / v.length; };
  const tuDay = (id) => [...new Set(mo().flatMap((l) => KYS[l.loai].filter((k) => l.gv[k] === id).map(NHOM_KY)))];
  /* Lớp khác của GV học cùng thứ, cùng giờ với lớp l. Chỉ là dấu báo: web chưa có ca dạy từng buổi nên không chặn. */
  const cungCa = (l, g, doi) => { const [t, h] = l.lich.split(', '), n = t.match(/\d|CN/g) || []; return mo().filter((x) => x.id !== l.id && x.lich.endsWith(`, ${h}`) && n.some((y) => x.lich.split(',')[0].includes(y)) && KYS[x.loai].some((k) => (doi[`${x.id}|${k}`] || x.choDoi.find((c) => c.ky === k)?.gv || x.gv[k]) === g)); };
  /* Gợi ý: đang dạy đúng kỹ năng đó → không cùng ca lớp khác → ít lớp trước; người đã có mặt ở lớp này được cộng điểm. */
  function goiY(l, k, doi = {}) { l = DL.lop(l); const t = tai(doi); return gvs().map((g) => { const day = tuDay(g.id).includes(NHOM_KY(k)), quen = Object.values(l.gv).includes(g.id) || l.gvcn === g.id, trung = cungCa(l, g.id, doi); return { ...g, so: t[g.id], day, quen, trung, diem: (day ? 0 : 100) + (trung.length ? 50 : 0) + t[g.id] * 2 - (quen ? 5 : 0) }; }).sort((a, b) => a.diem - b.diem); }
  const chuTrung = (g) => (g.trung?.length ? `<span class="phu vang">cùng ca ${e(g.trung[0].ma)}${g.trung.length > 1 ? ` +${g.trung.length - 1}` : ''}</span>` : '');
  const nang = (n, t) => n >= Math.max(12, tb(t) * 1.8);
  const chuTai = (g, t) => `<span class="phu so${nang(g.so, t) ? ' vang' : ''}">${g.so} lớp</span>`;
  const tuans = () => Array.from({ length: 8 }, (_, i) => { const d = DL.cong(DL.thuHai(DL.NAY), i * 7); return { ma: i ? d : '', ten: i ? DL.tuan(d) : `${DL.tuan(d)}, ngay` }; });
  const sua = (tt) => tt.vai === 'leader' && tt.mat !== 'kinh-doanh';   // Lead TVV chỉ xem
  const nhap = {}; let tu = '', tuDoi = '', hong = false, t0 = {}, t1 = {};   // {`lop|kỳ`: gv} đang chọn, chưa lưu; từ tuần nào. pc-2 dùng chung
  window.PHANCONG = { nhap, sua, KYS, gvs, mo, thieuKy, trongKy, nang0, tai, tb, tuDay, goiY, chuTrung, cungCa, nang, chuTai, tuans };

  const sach = () => { for (const k of Object.keys(nhap)) { const [l, ky] = k.split('|'); if (!DL.lop(l) || (DL.lop(l).gv[ky] || '') === nhap[k]) delete nhap[k]; } };
  const xoa = () => { for (const k in nhap) delete nhap[k]; tu = tuDoi = ''; hong = false; };
  /* Chỗ đang có GV mà đổi sang người khác: lưu thì qua hộp hẹn tuần như web; chỉ lấp chỗ trống thì lưu ngay. */
  const doiGv = () => Object.entries(nhap).map(([k, g]) => { const [id, ky] = k.split('|'), l = DL.lop(id); return { l, ky, g, cu: l.gv[ky] }; }).filter((x) => x.cu);
  const thanhLuu = () => { const n = Object.keys(nhap).length, c = Object.entries(nhap).filter(([k, g]) => cungCa(DL.lop(k.split('|')[0]), g, nhap).length).length; return n ? `<div class="pc-luu"><span class="hang" style="gap:8px"><b>${n} chỗ chưa lưu</b>${c ? `<span class="vang">${c} cùng ca</span>` : ''}${hong ? '<span class="do" role="alert">Chưa lưu được</span>' : ''}</span>${doiGv().length === n ? '' : `<label class="hang" style="gap:8px"><span class="phu">${doiGv().length ? 'Chỗ trống từ tuần' : 'Từ tuần'}</span>${B.chon(tuans(), tu, { doi: 'tu', ten: 'Từ tuần' })}</label>`}<span class="day hang" style="gap:8px">${B.nut('Bỏ', { loai: 'tron', lam: 'bo' })}${B.nut(hong ? 'Thử lại' : 'Lưu', { loai: 'chinh', lam: 'luu' })}</span></div>` : ''; };
  const veLai = () => KHUNG.di({}, { thay: true });
  const o = (l, k, tt) => {
    const kh = `${l.id}|${k}`, cu = l.gv[k], moi = nhap[kh], ch = l.choDoi.find((c) => c.ky === k), ten = moi ? DL.nguoi(moi).ngan : cu ? DL.nguoi(cu).ngan : '';
    const nd = moi ? `<b>${e(ten)}</b><span class="phu so${nang(t1[moi], t1) ? ' vang' : ''}">${t0[moi]} → ${t1[moi]} lớp${cu ? `, thay ${e(DL.nguoi(cu).ngan)}` : ''}</span>${chuTrung({ trung: cungCa(l, moi, nhap) })}` : `${ten ? `<span>${e(ten)}</span>` : ch ? `<span class="do">Trống đến ${DL.tuan(ch.tu)}</span>` : '<span class="pc-thieu">Thiếu GV</span>'}${ch ? `<span class="phu">${e(DL.nguoi(ch.gv).ngan)} ${ten ? `từ ${DL.tuan(ch.tu)}` : 'nhận'}</span>` : ''}`;
    const lop = `pc-o${moi ? ' moi' : ''}${!ten && !ch ? ' trong' : ''}`;
    return sua(tt) ? `<button type="button" class="${lop}" id="pc-${l.id}-${k}" data-lam="o" data-arg="${kh}" aria-label="${e(l.ma)}, ${e(DL.tenKy(k, l))}: ${ten || 'thiếu GV'}">${nd}</button>` : `<span class="${lop} xem">${nd}</span>`;
  };
  function hang(l, tt) {
    const k = KYS[l.loai];
    return `<tr data-muc="${l.id}" tabindex="-1"><td><button type="button" class="lt-ten" data-k-lop-mo="${l.id}">${e(l.ma)}</button><div class="phu">${DL.hvLop(l.id).length} HV · tuần ${l.tuanThu}/${l.tongTuan}</div></td><td>${e(DL.nguoi(l.gvcn).ngan)}</td>
      <td>${o(l, 'L', tt)}</td><td>${o(l, 'R', tt)}</td>${k.includes('W') ? `<td>${o(l, 'W', tt)}</td><td><span class="mo">–</span></td>` : `<td>${o(l, 'W1', tt)}</td><td>${o(l, 'W2', tt)}</td>`}<td>${o(l, 'S', tt)}</td></tr>`;
  }
  function ve(goc, tt) {
    sach(); t0 = tai(); t1 = tai(nhap);
    goc.dataset.nhung = 'pc-1'; const q = DL.khong((tt.loc || '').trim()), kieu = tt.pc_kieu || '', rieng = tt.trang === 'pc';
    const ds = mo().filter((l) => (!kieu || (kieu === 'ft' || kieu === 'th' ? l.loai === kieu : l.cn === kieu)) && (!q || [l.ma, DL.tenNguoi(l.gvcn), ...Object.values(l.gv).filter(Boolean).map(DL.tenNguoi)].some((x) => DL.khong(x).includes(q))));
    const co = ds.filter((l) => thieuKy(l).length || trongKy(l).length).sort((a, b) => nang0(b) - nang0(a)), du = ds.filter((l) => !co.includes(l)), cho = co.reduce((a, l) => a + thieuKy(l).filter((k) => !nhap[`${l.id}|${k}`]).length, 0);
    const COT = [['Lớp', ''], ['GVCN', '14%'], ['Listening', '14%'], ['Reading', '14%'], ['Writing Task 1', '14%'], ['Writing Task 2', '14%'], ['Speaking', '14%']];
    const nhom = (ten, phu, xs, nut = '') => xs.length ? `<tbody data-ds="1"><tr class="lt-nhom"><th colspan="7" scope="rowgroup"><div class="hang" style="gap:8px"><b>${ten}</b> <span>${phu}</span>${nut}</div></th></tr>${xs.map((l) => hang(l, tt)).join('')}</tbody>` : '';
    goc.innerHTML = `<div class="${rieng ? 'trang ' : ''}cot pc" data-khu="phan-cong" style="gap:16px">
      <div class="hang" style="gap:20px">${rieng ? '<h1 class="h1">Phân công GV</h1>' : ''}<div class="hang">${rieng ? `<div style="flex:none;width:240px">${B.oTim(tt.loc || '', { goiY: 'Lọc theo lớp, GV' })}</div>` : ''}${B.chon([{ ma: '', ten: 'Mọi lớp' }, { ma: 'MB', ten: 'MB' }, { ma: 'CP', ten: 'CP' }, { ma: 'ft', ten: 'Fast Track' }, { ma: 'th', ten: 'Lớp thường' }], kieu, { doi: 'kieu', ten: 'Lọc lớp' })}</div></div>
      ${ds.length ? `<table class="bang lt-bang pc-bang"><colgroup>${COT.map((c) => `<col${c[1] ? ` style="width:${c[1]}"` : ''}>`).join('')}</colgroup><thead><tr>${COT.map((c) => `<th scope="col">${c[0]}</th>`).join('')}</tr></thead>${nhom('Thiếu GV', `${co.length} lớp${cho ? ` · ${cho} chỗ` : ''}`, co, sua(tt) && cho ? `<span class="day">${B.nut(`Điền gợi ý ${cho} chỗ`, { co: 'nho', lam: 'dien' })}</span>` : '')}${nhom('Đủ GV', `${du.length} lớp`, du)}</table>` : B.rong('Không có lớp nào')}
      ${thanhLuu()}</div>`;
  }
  function hopGv(neo, arg) {
    const [lid, k] = arg.split('|'), l = DL.lop(lid), t = tai(nhap), ds = goiY(l, k, nhap), nay = nhap[arg] || l.gv[k];
    const dong = (g) => `<button type="button" class="pc-chon" data-lam="chon" data-arg="${g.id}"${g.id === nay ? ' aria-current="true"' : ''}><span class="mot-dong">${e(g.ten)}</span>${chuTrung(g) || (g.quen && g.id !== nay ? '<span class="phu">dạy lớp này</span>' : '')}<span class="day">${chuTai(g, t)}</span></button>`;
    const day = ds.filter((g) => g.day), khac = ds.filter((g) => !g.day);
    const w = KHUNG.hop(neo, `<div class="pc-hop"><div class="h3">${e(l.ma)} · ${e(DL.tenKy(k, l))}</div><label class="o-tim">${B.icon('tim', 16)}<input class="o vua" type="search" id="pc-tim" placeholder="Tìm GV" aria-label="Tìm GV" autocomplete="off"></label>
      <div class="pc-ds"><div class="phu pc-tieu">Đang dạy ${e(DL.tenKy(k[0] === 'W' && l.loai === 'ft' ? 'W' : k, l))}</div>${day.map(dong).join('')}${khac.length ? `<div class="phu pc-tieu">GV khác</div>${khac.map(dong).join('')}` : ''}</div>${nhap[arg] ? B.nut('Bỏ chọn', { co: 'nho', loai: 'tron', lam: 'thoi' }) : ''}</div>`, { rong: 380, ten: `Chọn GV cho ${l.ma}`, lam: { chon: (id) => { KHUNG.dongHop(); nhap[arg] = id; veLai(); document.getElementById(`pc-${lid}-${k}`)?.focus(); }, thoi: () => { KHUNG.dongHop(); delete nhap[arg]; veLai(); } } });
    if (!w) return;
    const loc = () => { const q = DL.khong(w.querySelector('#pc-tim').value.trim()); w.querySelectorAll('.pc-chon').forEach((b) => { b.hidden = !!q && !DL.khong(b.textContent).includes(q); }); w.querySelectorAll('.pc-tieu').forEach((x) => { x.hidden = !!q; }); };
    w.addEventListener('input', loc);
    w.addEventListener('keydown', (ev) => { const bs = [...w.querySelectorAll('.pc-chon:not([hidden])')], i = bs.indexOf(document.activeElement); if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); ev.stopPropagation(); (bs[i + (ev.key === 'ArrowDown' ? 1 : -1)] || (ev.key === 'ArrowUp' ? w.querySelector('#pc-tim') : bs[0]))?.focus(); } else if (ev.key === 'Enter' && ev.target.id === 'pc-tim') { ev.preventDefault(); bs[0]?.click(); } });
  }
  const ghi = () => { if (KHUNG.tt.c_thu === 'hong' && !hong) { hong = true; return veLai(); } const x = Object.entries(nhap).map(([k, g]) => { const [l, ky] = k.split('|'); return [l, ky, g, DL.lop(l).gv[ky] ? tuDoi : tu]; }), t = new Set(x.map((y) => y[3])), chung = t.size === 1 && x[0][3]; xoa(); KHUNG.doi(() => { for (const [l, ky, g, d] of x) DL.lam.phanCong(l, ky, g, d || null); }, `Đã lưu ${x.length} chỗ${chung ? `, từ ${DL.tuan(chung)}` : ''}`); };
  function luu(_, el) {
    const d = doiGv(); if (hong || !d.length) return ghi();
    const w = KHUNG.hop(el, `<div class="cot"><div class="h3">Đổi GV</div><table class="pc-doi"><tbody>${d.map((x) => `<tr><th scope="row">${e(x.l.ma)}<div class="phu">${e(DL.tenKy(x.ky, x.l))}</div></th><td>${e(DL.nguoi(x.cu).ngan)} → <b>${e(DL.nguoi(x.g).ngan)}</b></td></tr>`).join('')}</tbody></table>${B.nhan('Từ tuần', B.chon(tuans(), tuDoi, { doi: 'tu', ten: 'Từ tuần' }))}<div>${B.nut('Lưu', { loai: 'chinh', lam: 'luu' })}</div></div>`, { rong: 340, phai: true, ten: 'Đổi GV từ tuần nào', lam: { luu: () => { tuDoi = w.querySelector('select').value; KHUNG.dongHop(); ghi(); }, tu: (_a, s) => { tuDoi = s.value; } } });
    w?.querySelector('select').focus();
  }
  Object.assign(window.PHANCONG, { thanhLuu, luu, xoa, sach, veLai, doiTu: (_, el) => { tu = el.value; } });
  PA.them({ ma: 'pc-1', trang: 'pc', ten: 'Phân công ① Lưới lớp × kỹ năng', loi: 'Thấy trọn từng lớp, chỗ thiếu lên đầu.', troGiup: Object.fromEntries(['leader', 'cx'].map((v) => [v, [['Thiếu GV', 'Lớp thiếu nhiều chỗ nhất đứng đầu'], ['Cùng ca', 'GV đã có lớp khác cùng thứ, cùng giờ'], ['Số lớp vàng', 'Dạy nhiều hơn hẳn mức chung']]])), ve, lam: {
    o: (a, el) => hopGv(el, a), kieu: (_, el) => KHUNG.di({ pc_kieu: el.value || null }, { thay: true }), tu: (_, el) => { tu = el.value; }, bo: () => { xoa(); veLai(); }, luu,
    dien: () => { for (const l of mo()) if (document.getElementById(`pc-${l.id}-L`)) for (const k of thieuKy(l)) nhap[`${l.id}|${k}`] ||= goiY(l, k, nhap)[0].id; veLai(); },
  } });
})();
