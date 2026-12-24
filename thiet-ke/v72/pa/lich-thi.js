/* Lịch thi: theo tuần thi, gần nhất trước, điểm mới nhất cạnh Target. LICHTHI.ve(ô, tt) vẽ được trong mọi trang (nút tự gọi đúng phần này).
   Khoá hash: lt_tuan (một nhóm), lt_duoi=1 (chỉ HV dưới Target); tự lọc theo vai và tt.loc. tt.lt_gon=1: bỏ dải tuần. */
(function () {
  const B = window.BP, e = B.esc, SUA = ['tvv', 'leader', 'cx'];
  const toi = (tt) => DL.toi(tt.vai, tt.mat).id;
  const cua = (tt) => { const t = toi(tt); return DL.hvs.filter((h) => { const l = DL.lop(h.lop); return !l.kt && DL.laFt(h) && (!tt.cn || l.cn === tt.cn) && (!tt.lc || h.lop === tt.lc) && (!tt.tv || h.tvv === tt.tv) && (tt.vai === 'tvv' ? h.tvv === t : tt.vai === 'gv' ? l.gvcn === t : tt.vai === 'gvbm' ? DL.dsPhanGv(l.id, t).length > 0 : true); }); };
  const khop = (h, q) => !q || [h.ten, DL.lop(h.lop).ma, DL.tenNguoi(h.tvv), DL.tenNguoi(DL.lop(h.lop).gvcn)].some((x) => DL.khong(x).includes(q));

  /* ---------- ngày: một ô hiện dd/mm/yy, nhận dd/mm/yy, dd/mm/yyyy hoặc mm/yyyy (N121) ---------- */
  const p4 = (n) => +n < 100 ? 2000 + +n : +n, vn = (d) => d ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(2, 4)}` : '';
  function docNgay(s) {
    s = String(s).trim(); let m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})$/);
    if (m) { const d = `${p4(m[3])}-${B.p2(m[2])}-${B.p2(m[1])}`, t = new Date(`${d}T00:00:00Z`); return !isNaN(t) && t.toISOString().slice(0, 10) === d ? { ngay: d, thang: d.slice(0, 7) } : null; }
    m = s.match(/^(\d{1,2})[/.-](\d{4})$/); return m && +m[1] >= 1 && +m[1] <= 12 ? { ngay: null, thang: `${m[2]}-${B.p2(m[1])}` } : null;
  }
  /* Ô ngày: gõ được, có nút lịch của máy. */
  const oNgay = (id, gt, o = {}) => `<span class="lt-ngay"><input class="o" id="${id}" value="${e(gt)}" inputmode="numeric" autocomplete="off" placeholder="${e(o.goiY || 'dd/mm/yy')}"${o.ten ? ` aria-label="${e(o.ten)}"` : ''}><button type="button" class="nut tron vuong" data-lt-lich="${id}" aria-label="Mở lịch">${B.icon('lich')}</button><input type="date" tabindex="-1" aria-hidden="true"></span>`;
  document.addEventListener('click', (ev) => { const n = ev.target.closest('[data-lt-lich]'); if (!n) return; const d = n.nextElementSibling, o = document.getElementById(n.dataset.ltLich), c = docNgay(o.value); d.value = c?.ngay || (c ? `${c.thang}-01` : ''); d.onchange = () => { o.value = vn(d.value); o.dispatchEvent(new Event('input', { bubbles: true })); o.focus(); }; try { d.showPicker(); } catch { o.focus(); } });
  const enter = (o, fn) => o.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && ev.target.matches('input')) { ev.preventDefault(); fn(); } });
  /* Báo lỗi ngay dưới ô, gõ lại là hết. */
  /* hàng ô điểm: một câu lỗi chung dưới cả hàng để các ô không lệch nhau */
  const hangDiem = (o) => o.closest('.lt-kq, .ds-c-kq'), loiHang = (r) => r.nextElementSibling?.matches('.lt-loi') ? r.nextElementSibling : null;
  const hetLoi = (o) => { o.removeAttribute('aria-invalid'); const r = hangDiem(o); if (r) { if (!r.querySelector('[aria-invalid]')) loiHang(r)?.remove(); return; } o.closest('.nhan, .ds-c-o')?.querySelector('.lt-loi')?.remove(); };
  const loi = (o, chu) => { hetLoi(o); o.setAttribute('aria-invalid', 'true'); const r = hangDiem(o); if (r) { if (!loiHang(r)) r.insertAdjacentHTML('afterend', `<div class="lt-loi" role="alert">${e(chu)}</div>`); } else if (chu) o.closest('.nhan, .ds-c-o')?.insertAdjacentHTML('beforeend', `<span class="lt-loi" role="alert">${e(chu)}</span>`); o.focus(); };
  /* c_thu=hong: thử cảnh mất mạng. Hộp vẫn mở, chữ còn nguyên, bấm Thử lại là lưu. */
  const hong = (sau, lai) => { if (KHUNG.tt.c_thu !== 'hong') return false; if (!sau.nextElementSibling?.matches('.lt-hong')) { sau.insertAdjacentHTML('afterend', `<div class="lt-hong hang" role="alert" style="gap:8px"><span class="do">Chưa lưu được</span>${B.nut('Thử lại', { co: 'nho' })}</div>`); } const n = sau.nextElementSibling.querySelector('button'); n.onclick = lai; n.focus(); return true; };
  document.addEventListener('input', (ev) => { if (ev.target.matches?.('[aria-invalid]')) hetLoi(ev.target); });

  /* ---------- nhóm ---------- */
  const diemMoi = (h) => { const l = DL.luotCuaHv(h), o = l ? DL.overall(h, l) : null, x = l && DL.lop(h.lop).luots.find((y) => y.ma === l); return { luot: l, tuan: x ? x.tuan : '', o, thieu: o === null ? null : h.target.O - o }; };
  const nhomCua = (h) => { const t = h.thi; if (t.tt === 'cho-kq' || t.tt === 'da-chot' && t.ngay < DL.NAY) return 'cho-kq'; if (t.tt === 'da-chot') return DL.thuHai(t.ngay); return t.tt === 'chua-chot' ? 'chua-chot' : t.tt; };
  const THU = { 'cho-kq': '0', 'chua-chot': '7', 'khong-thi': '8', 'co-kq': '9' }, thu = (m) => THU[m] || `1${m}`;
  const tenNhom = (m) => ({ 'cho-kq': 'Chờ KQ', 'chua-chot': 'Chưa chốt', 'khong-thi': 'Không thi', 'co-kq': 'Có KQ' }[m] || DL.tuan(m));
  const duoi = (h) => { const d = diemMoi(h).thieu; return d !== null && d > 0; };
  const xepNhom = (hs) => { const g = new Map(); for (const h of hs) { const m = nhomCua(h); g.has(m) ? g.get(m).push(h) : g.set(m, [h]); } return [...g].sort((a, b) => thu(a[0]).localeCompare(thu(b[0]))).map(([ma, ds]) => ({ ma, ds: ds.sort((a, b) => (a.thi.ngay || a.thi.thang || '9').localeCompare(b.thi.ngay || b.thi.thang || '9') || (diemMoi(b).thieu ?? -9) - (diemMoi(a).thieu ?? -9)) })); };

  /* ---------- hộp Thêm Case, PA (dùng chung với Hôm nay của tôi) ---------- */
  function hopPa(neo, h, tt, o = {}) {
    h = DL.hv(h); const t = toi(tt), l = DL.lop(h.lop), k0 = DL.duoi(h), ks = tt.vai === 'gvbm' ? k0.filter((k) => DL.dsPhanGv(l.id, t).some((x) => x[0] === k)) : k0, luot = DL.luotCuaHv(h), kem = (k) => { const v = [DL.diemKy(h, luot, k)].flat().filter((x) => typeof x === 'number'); return v.length ? h.target[k] - Math.min(...v) : -9; }, ds = ks.length ? ks : [...DL.KY].sort((a, b) => kem(b) - kem(a));
    let ky = o.ky && ds.includes(o.ky) ? o.ky : ds.find((k) => !DL.caseCua(h).some((c) => c.ky === k && c.tt === 'mo')) || ds[0], moTa = '';
    const mo = () => DL.caseCua(h).find((c) => c.ky === ky && c.tt === 'mo');
    const w = KHUNG.hop(neo, (g) => { ve(g); }, { rong: 400, phai: true, ten: `Thêm Case, PA cho ${h.ten}`, lam: { ky: (k) => { moTa = w.querySelector('#lt-mota')?.value || ''; ky = k; ve(w); w.querySelector('[aria-pressed="true"]').focus(); }, luu } });
    function ve(g) { const c = mo(), d = DL.diemKy(h, luot, ky);
      g.innerHTML = `<div class="cot"><div><div class="h3">${e(h.ten)}</div><div class="phu">${ds.length > 1 ? '' : e(DL.tenKy(ky, h)) + ' '}${d == null || d === 'huy' ? '' : `${Array.isArray(d) ? d.join('/') : B.so(d)}, cần ${DL.laFt(h) ? B.so(DL.kyVong(h, luot, ky)) : '70%'}`}</div></div>
        ${ds.length > 1 ? B.doan(ds.map((k) => ({ ma: k, ten: DL.tenKy(k, h).replace('Grammar + Vocabulary', 'G+V'), lam: 'ky' })), ky) : ''}
        ${c ? `<div><span class="phu">Case đang mở</span><p>${e(c.moTa)}</p></div>` : B.nhan('Mô tả Case', `<input class="o" id="lt-mota" data-dau value="${e(moTa)}" autocomplete="off">`)}
        ${B.nhan('PA', `<select class="o" id="lt-loai">${DL.LOAI_PA.slice(0, 5).map((x) => `<option>${e(x)}</option>`).join('')}</select>`)}
        <div class="nhan"><span>Hạn</span>${oNgay('lt-han', vn(h.thi.tt === 'da-chot' && h.thi.ngay > DL.NAY && h.thi.ngay <= DL.cong(DL.NAY, 7) ? DL.cong(h.thi.ngay, -1) : DL.cong(DL.NAY, 7)), { ten: 'Hạn' })}</div>
        <div>${B.nut('Thêm', { loai: 'chinh', lam: 'luu' })}</div></div>`; }
    function luu() { const m = w.querySelector('#lt-mota'), n = w.querySelector('#lt-han'), han = docNgay(n.value)?.ngay; if (m && !m.value.trim()) return loi(m, 'Chưa mô tả Case'); if (!han) return loi(n, 'Ghi ngày dạng 31/12/26'); const loai = w.querySelector('#lt-loai').value, chu = m?.value.trim(); KHUNG.dongHop();
      KHUNG.doi(() => { const c = mo() || DL.lam.themCase(h.id, { ky, moTa: chu, ai: t }); DL.lam.themPa(c.id, { loai, han, ai: t }); }, `${h.ten}: thêm PA ${loai}`); o.xong?.(); }
    if (w) enter(w, luu);
  }
  const NHAC_PA = 'xem lại PA trước ngày thi', daNhac = DL.daNhac;   // nhật ký nhắc chung của nền

  /* ---------- vẽ ---------- */
  const paChu = (h, tt) => {
    const ds = DL.paMo(h).sort((a, b) => a.han.localeCompare(b.han)), p = ds[0];
    if (p) return `<div>${e(p.loai)} (${p.ky})</div><div class="phu mot-dong">${p.han < DL.NAY ? `<span class="do">quá hạn ${-DL.conNgay(p.han)} ngày</span>` : h.thi.tt === 'da-chot' && p.han > h.thi.ngay ? '<span class="do">hạn sau ngày thi</span>' : `hạn ${B.ngay(p.han)}`}${ds.length > 1 ? ` · ${ds.length} PA` : ''}</div>`;
    const n = h.thi.tt === 'da-chot' ? DL.conNgay(h.thi.ngay) : 99; if (!duoi(h) || n < 0 || n > 14) return '<span class="mo">–</span>';
    if (tt.vai === 'gv' || tt.vai === 'gvbm') return B.nut('Case, PA', { co: 'nho', icon: 'them', lam: 'pa', arg: h.id, ten: `Thêm Case, PA cho ${h.ten}` });
    if (tt.vai === 'tvv') { const t = DL.tinhHinhCua(h)[0]; return t && !t.traLoi ? '<span class="phu">Đã hỏi GVCN</span>' : B.nut('Hỏi GVCN', { co: 'nho', lam: 'hoi', arg: h.id, ten: `Hỏi GVCN về ${h.ten}` }); }
    if (tt.vai === 'leader') return daNhac(h, DL.lop(h.lop).gvcn, NHAC_PA) ? '<span class="phu">Đã nhắc hôm nay</span>' : B.nut('Nhắc GVCN', { co: 'nho', lam: 'nhac', arg: h.id, ten: `Nhắc GVCN về ${h.ten}` });
    return '<span class="phu">Chưa có PA</span>';
  };
  const viecKq = (h) => DL.viecCua(h).find((x) => x.ma === 'kq-thi') || 'nhập KQ thi';
  function dong(h, tt) {
    const l = DL.lop(h.lop), d = diemMoi(h), t = h.thi, sua = SUA.includes(tt.vai), n = nhomCua(h), kys = d.luot ? DL.duoi(h) : [];
    const ngay = t.tt === 'khong-thi' ? 'Không thi' : t.ngay ? B.ngay(t.ngay) : t.thang ? `${t.thang.slice(5)}/${t.thang.slice(0, 4)}` : 'Chưa có', phu = t.tt === 'da-chot' && t.ngay >= DL.NAY ? DL.chuNgay(t.ngay) : '';
    const oNg = sua ? `<button type="button" class="lt-sua" id="lt-o-${h.id}" data-lam="ngay" data-arg="${h.id}" aria-label="Ngày thi của ${e(h.ten)}: ${ngay}">${ngay}</button>` : `<span class="so">${ngay}</span>`;
    const kq = t.kq?.O, cuoi = n === 'cho-kq' && sua ? `<div class="hang lt-cho">${B.nut('Nhập KQ', { loai: 'chinh', co: 'nho', lam: 'kq', arg: h.id, ten: `Nhập KQ thi của ${h.ten}` })}${tt.vai === 'leader' ? daNhac(h, h.tvv, viecKq(h)) ? '<span class="phu">Đã nhắc</span>' : B.nut(`Nhắc ${DL.nguoi(h.tvv).ngan}`, { co: 'nho', lam: 'nhacKq', arg: h.id, ten: `Nhắc ${DL.nguoi(h.tvv).ngan} nhập KQ của ${h.ten}` }) : ''}</div>` : n === 'co-kq' ? `<b class="so ${kq >= h.target.O ? 'xanh' : 'do'}">KQ ${B.so(kq)}</b>` : n === 'khong-thi' ? '<span class="mo">–</span>' : paChu(h, tt);
    return `<tr data-muc="${h.id}" tabindex="-1"><td><div class="hang" style="gap:8px"><button type="button" class="lt-ten mot-dong" data-k-hv="${h.id}">${e(h.ten)}</button>${B.sos(DL.sos(h), h.id)}</div><button type="button" class="phu lt-lop" data-k-lop-mo="${l.id}">${e(l.ma)}</button></td>
      <td>${oNg}<div class="phu" id="lt-luu-${h.id}">${phu}</div></td>
      <td class="giua"><b class="lt-diem ${d.thieu === null ? 'mo' : d.thieu > 0 ? 'do' : 'xanh'}">${d.o === null ? '–' : B.so(d.o)}</b><div class="phu">${d.luot ? `${d.luot} · ${d.tuan}` : ''}</div></td>
      <td class="giua"><b class="lt-diem">${B.so(h.target.O)}</b></td>
      <td>${d.thieu === null ? '<span class="mo">Chưa đủ điểm</span>' : d.thieu > 0 ? `<b class="do so">${B.so(d.thieu)}</b>` : '<span class="xanh">Đạt</span>'}${kys.length && d.thieu > 0 ? `<div class="phu">${kys.map((k) => `${DL.nganKy(k, h)} ${B.so(DL.diemKy(h, d.luot, k))}`).join(' · ')}</div>` : ''}</td>
      <td>${cuoi}</td>
      <td>${tt.vai === 'tvv' ? '' : `<div class="mot-dong">${e(DL.nguoi(h.tvv).ngan)}</div>`}${tt.vai === 'gv' ? '' : `<div class="${tt.vai === 'tvv' ? '' : 'phu '}mot-dong">${e(DL.nguoi(l.gvcn).ngan)}</div>`}</td>
      <td>${sua ? `<button type="button" class="lt-sua lt-gc${t.ghiChu ? '' : ' mo'}" data-lam="ghichu" data-arg="${h.id}" aria-label="Ghi chú lịch thi của ${e(h.ten)}">${e(t.ghiChu || 'Thêm')}</button>` : `<span class="phu">${e(t.ghiChu)}</span>`}</td></tr>`;
  }
  const COT = [['HV', ''], ['Ngày thi', '116px'], ['Mới nhất', '124px', 'giua'], ['Target', '76px', 'giua'], ['Còn thiếu', '172px'], ['Đang làm', '176px'], ['TVV, GVCN', '124px'], ['Ghi chú', '15%']];
  function ve(goc, tt) {
    goc.dataset.nhung = 'lt'; const q = DL.khong((tt.loc || '').trim()), tat = cua(tt).filter((h) => khop(h, q)), dai = xepNhom(tat), chon = dai.some((g) => g.ma === tt.lt_tuan) ? tt.lt_tuan : '', loc = tt.lt_duoi === '1';
    const nhom = dai.filter((g) => chon ? g.ma === chon : g.ma !== 'co-kq' && g.ma !== 'khong-thi').map((g) => ({ ...g, ds: loc ? g.ds.filter(duoi) : g.ds })).filter((g) => g.ds.length), so = nhom.reduce((a, g) => a + g.ds.length, 0);
    const rieng = tt.trang === 'lt';
    goc.innerHTML = `<div class="${rieng ? 'trang ' : ''}cot lt" data-khu="lich-thi" style="gap:16px">
      ${rieng ? `<div class="hang" style="gap:20px"><h1 class="h1">Lịch thi</h1><div style="width:280px">${B.oTim(tt.loc || '', { goiY: 'Lọc theo HV, lớp, TVV' })}</div></div>` : ''}
      ${tt.lt_gon ? '' : `<div class="lt-dai" role="group" aria-label="Tuần thi">${dai.map((g) => { const k = g.ds.filter(duoi).length, tuan = !THU[g.ma]; return `<button type="button" aria-pressed="${g.ma === chon}" data-lam="tuan" data-arg="${g.ma}" class="${g.ma === 'cho-kq' ? 'cho' : ''}"><span>${tenNhom(g.ma)}</span><b class="so">${g.ds.length}</b><span class="phu">${(tuan || ['chua-chot', 'cho-kq'].includes(g.ma)) && k ? `<span class="do">${k} dưới Target</span>` : tuan ? 'đều đạt' : 'HV'}</span></button>`; }).join('')}</div>`}
      <div class="hang gian"><div class="hang">${B.loc('Dưới Target', loc, { lam: 'duoi', so: (chon ? dai.find((g) => g.ma === chon).ds : tat.filter((h) => !['co-kq', 'khong-thi'].includes(nhomCua(h)))).filter(duoi).length })}${chon ? B.nut('Mọi tuần', { loai: 'tron', co: 'vua', lam: 'tuan', arg: chon }) : ''}</div>${loc || chon || q ? `<span class="phu">${so} HV</span>` : ''}</div>
      ${so ? `<table class="bang lt-bang"><colgroup>${COT.map((c) => `<col${c[1] ? ` style="width:${c[1]}"` : ''}>`).join('')}</colgroup><thead><tr>${COT.map((c) => `<th scope="col" class="${c[2] || ''}">${c[0] === 'TVV, GVCN' ? { tvv: 'GVCN', gv: 'TVV' }[tt.vai] || c[0] : c[0]}</th>`).join('')}</tr></thead>${nhom.map((g) => { const k = g.ds.filter(duoi).length, n = THU[g.ma] ? null : Math.round(DL.cach(DL.thuHaiNay ?? DL.thuHai(DL.NAY), g.ma) / 7); return `<tbody data-ds="1"><tr class="lt-nhom"><th colspan="8" scope="rowgroup"><b>${tenNhom(g.ma)}</b> <span>${n === null ? '' : n === 0 ? 'tuần này · ' : n === 1 ? 'tuần sau · ' : `${n} tuần nữa · `}${g.ds.length} HV${k ? ` · ${k} dưới Target` : ''}</span></th></tr>${g.ds.map((h) => dong(h, tt)).join('')}</tbody>`; }).join('')}</table>` : B.rong(loc ? 'Không có HV nào dưới Target ở đây' : 'Không có HV nào', loc || chon ? B.nut('Bỏ lọc', { lam: 'bo' }) : '')}</div>`;
  }

  /* ---------- hộp sửa ngày + ghi chú ---------- */
  function hopNgay(neo, id, oGhi) {
    const h = DL.hv(id), t = h.thi, cu = nhomCua(h), hang = [...document.querySelectorAll('.lt-bang tr[data-muc]')].map((x) => +x.dataset.muc), ke = hang[hang.indexOf(+id) + 1], gt = t.tt === 'khong-thi' ? '' : t.ngay ? vn(t.ngay) : t.thang ? `${t.thang.slice(5)}/${t.thang.slice(0, 4)}` : '';
    const w = KHUNG.hop(neo, `<div class="cot"><div class="h3">${e(h.ten)}</div>
      <div class="nhan"><span>Ngày hoặc tháng thi</span>${oNgay('lt-vao', gt, { goiY: '16/01/27 hoặc 01/2027', ten: 'Ngày hoặc tháng thi' })}</div>${B.nhan('Ghi chú', `<input class="o" id="lt-ghi" value="${e(t.ghiChu)}" autocomplete="off">`)}
      <div class="hang" style="gap:8px">${B.nut('Lưu', { loai: 'chinh', lam: 'luu' })}${ke ? B.nut('Lưu, HV kế', { lam: 'luuKe' }) : ''}<span class="day">${t.tt === 'khong-thi' ? '' : B.nut('Không thi', { loai: 'tron', lam: 'khong' })}</span></div></div>`, { rong: 360, phai: !!oGhi, ten: `Lịch thi của ${h.ten}`, lam: { luu: () => luu(false), luuKe: () => luu(true), khong: () => ghi({ tt: 'khong-thi' }, `${h.ten}: không thi`) } });
    if (!w) return; const o = w.querySelector(oGhi ? '#lt-ghi' : '#lt-vao'); o.focus(); o.select(); enter(w, () => luu(cu === 'chua-chot' && !!ke));
    const sangKe = () => document.getElementById(`lt-o-${ke}`)?.click();
    function ghi(v, chu, sang, lai) { if (!lai && hong(w.querySelector('.cot > .hang'), () => ghi(v, chu, sang, true))) return; KHUNG.dongHop(); KHUNG.doi(() => DL.lam.lichThi(h.id, v), chu, nhomCua({ ...h, thi: { ...t, ...v } }) === cu ? { tai: `#lt-luu-${h.id}` } : {}); if (sang) sangKe(); }
    function luu(sang) { const o2 = w.querySelector('#lt-vao'), chu = o2.value.trim(), ghiChu = w.querySelector('#lt-ghi').value.trim(), d = chu ? docNgay(chu) : { ngay: null, thang: null }; if (!d) return loi(o2, 'Ghi ngày 16/01/27 hoặc tháng 01/2027');
      if (chu === gt) { if (ghiChu !== (t.ghiChu || '')) return ghi({ ghiChu }, `${h.ten}: sửa ghi chú`, sang); KHUNG.dongHop(); if (sang) sangKe(); return; }   // chưa đổi gì thì không báo lưu
      ghi({ ...d, ghiChu, tt: d.ngay ? d.ngay < DL.NAY ? 'cho-kq' : 'da-chot' : 'chua-chot' }, `${h.ten}: ${d.ngay ? `thi ${B.ngay(d.ngay)}, ${DL.tuan(d.ngay)}` : 'chưa chốt ngày'}`, sang); }
  }
  function hopKq(neo, id) {
    const h = DL.hv(id), w = KHUNG.hop(neo, `<div class="cot"><div><div class="h3">${e(h.ten)}</div><div class="phu">Thi ${B.ngay(h.thi.ngay)} · Target ${B.so(h.target.O)}</div></div><div class="lt-kq">${DL.KY.map((k) => B.nhan(DL.tenKy(k, h), `<input class="o o-diem" data-ky="${k}" inputmode="decimal" autocomplete="off">`)).join('')}<div class="nhan"><span>Overall</span><b class="lt-o" aria-live="polite">–</b></div></div><div>${B.nut('Lưu', { loai: 'chinh', lam: 'luu' })}</div></div>`, { rong: 460, phai: true, ten: `KQ thi của ${h.ten}`, lam: { luu } });
    if (!w) return; const os = [...w.querySelectorAll('[data-ky]')], so = (o) => { const v = Number(o.value.trim().replace(',', '.')); return o.value.trim() && v >= 0 && v <= 9 && v * 2 % 1 === 0 ? v : null; };
    const tong = () => { const v = os.map(so); return v.includes(null) ? null : Math.floor(v.reduce((a, b) => a + b, 0) / 4 * 2 + .5) / 2; };
    w.addEventListener('input', () => { const o = tong(); w.querySelector('.lt-o').textContent = o === null ? '–' : B.so(o); }); enter(w, luu);
    function luu(lai) { const s = os.filter((o) => so(o) === null).reverse(); if (s.length) return s.forEach((o) => loi(o, 'Từ 0 đến 9, bước 0.5')); if (lai !== true && hong(w.querySelector('.cot').lastElementChild, () => luu(true))) return; const O = tong(), kq = { O, lan: 1 }; os.forEach((o) => { kq[o.dataset.ky] = so(o); }); KHUNG.dongHop(); KHUNG.doi(() => DL.lam.ghiKqThi(h.id, kq), `${h.ten}: KQ ${B.so(O)}, ${O >= h.target.O ? 'đạt Target' : `thiếu ${B.so(h.target.O - O)}`}`); }
  }

  PA.them({ ma: 'lt', trang: 'lt', ten: 'Lịch thi theo tuần', loi: 'Thi gần nhất trước, điểm mới nhất cạnh Target.', troGiup: Object.fromEntries(['gv', 'gvbm', 'tvv', 'leader', 'cx'].map((v) => [v, [['Mới nhất', 'Overall lượt test gần nhất, kèm tuần thi'], ['Còn thiếu', 'Target trừ điểm mới nhất'], ['SOS', 'Điểm dưới mức cần, 3 là nặng nhất'], ['PA', 'Việc giúp HV đạt điểm, nằm trong Case']]])), ve, lam: {
    tuan: (m) => KHUNG.di({ lt_tuan: KHUNG.tt.lt_tuan === m ? null : m }, { thay: true }), duoi: () => KHUNG.di({ lt_duoi: KHUNG.tt.lt_duoi === '1' ? null : '1' }, { thay: true }), bo: () => KHUNG.di({ lt_tuan: null, lt_duoi: null }, { thay: true }),
    ngay: (id, el) => hopNgay(el, id), ghichu: (id, el) => hopNgay(el, id, true), kq: (id, el) => hopKq(el, id), nhacKq: (id) => { const h = DL.hv(id); KHUNG.doi(() => DL.lam.nhac(h, h.tvv, viecKq(h)), `Đã nhắc ${DL.nguoi(h.tvv).ngan} về ${h.ten}`); }, pa: (id, el) => hopPa(el, id, KHUNG.tt),
    hoi: (id) => { const h = DL.hv(id), d = diemMoi(h); KHUNG.doi(() => DL.lam.hoiTinhHinh(h.id, `Thi ${B.ngay(h.thi.ngay)}, còn thiếu ${B.so(d.thieu)}. Đang có PA nào?`, toi(KHUNG.tt)), `Đã hỏi GVCN về ${h.ten}`); },
    nhac: (id) => { const h = DL.hv(id), g = DL.lop(h.lop).gvcn; KHUNG.doi(() => DL.lam.nhac(h.id, g, NHAC_PA), `Đã nhắc ${DL.nguoi(g).ngan} về ${h.ten}`); },
  } });
  window.LICHTHI = { ve, hopPa, oNgay, docNgay, vn, enter, loi, daNhac, NHAC_PA, diemMoi, duoi, cua, nhomCua };
})();
