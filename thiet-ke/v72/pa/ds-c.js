/* Học viên & Lớp C "Hôm nay của tôi": dải nhóm việc theo vai (máy tự tính) + tra cứu; dưới là danh sách bên trái, chỗ làm bên phải.
   Khoá hash: c_nhom (mã nhóm | hv | lt | pc), c_hv (dòng đang chọn), loc (ô tìm), c_xem (hv | lop), c_lop, c_sap, c_chi (sos,lau,thi,thieu,kt); c_thu = het | moi để xem trạng thái ít việc. */
(function () {
  const B = window.BP, e = B.esc, L = () => window.LICHTHI, P = () => window.PHANCONG;
  const CAN_GOI = 30, SAP = 14;
  let ds0 = [], nhap = {}, kenh = 'Gọi điện', caseKy = {};   // danh sách đang vẽ; chữ gõ dở theo khoá; kênh vừa dùng; kỹ năng đang chọn ở form Case

  /* ---------- phạm vi HV theo vai ---------- */
  const toi = (tt) => DL.toi(tt.vai, tt.mat).id;
  function hvCua(tt) { const t = toi(tt), x = DL.hvs.filter((h) => { const l = DL.lop(h.lop); return !l.kt && (tt.vai === 'tvv' ? h.tvv === t : tt.vai === 'gv' ? l.gvcn === t : tt.vai === 'gvbm' ? DL.dsPhanGv(l.id, t).length > 0 : true); }); return tt.c_thu === 'moi' ? x.slice(-3) : x; }
  const ngThi = (h) => h.thi.tt === 'da-chot' && h.thi.ngay ? DL.conNgay(h.thi.ngay) : null;
  const caseMo = (h, k) => DL.caseCua(h).find((c) => c.tt === 'mo' && c.ky === k);
  const kyThieuCase = (h, tt) => DL.duoi(h).filter((k) => !caseMo(h, k) && (tt.vai !== 'gvbm' || DL.dsPhanGv(h.lop, toi(tt)).some((x) => x[0] === k)));
  const kyDiem = (h, k) => { const l = DL.luotCuaHv(h), v = DL.diemKy(h, l, k); return `${DL.nganKy(k, h)} ${Array.isArray(v) ? v.join('/') : B.so(v)}${DL.laFt(h) ? `, cần ${B.so(DL.kyVong(h, l, k))}` : ', cần 70%'}`; };

  /* ---------- lý do của từng HV theo vai ---------- */
  const TT = ['bao-lai', 'thi', 'hen', 'sos-ph', 'bao-ph', 'tra-loi', 'duyet-buoc', 'chon-buoc', 'pa', 'xu-ly', 'case', 'thi-hv', 'kq-thi', 'nhac-gv', 'lau-ph', 'thieu', 'ban-giao'];
  const uu = (r) => (r.muc === 'gap' ? 0 : 100) + TT.indexOf(r.ma);
  function lyDo(h, tt) {
    const t = toi(tt), l = DL.lop(h.lop), v = DL.viecCua(h), n = ngThi(h); let r;
    if (tt.vai === 'tvv') {
      const lc = DL.lanCuoiPh(h); if (lc?.hen > DL.NAY) return [];
      r = v.filter((x) => x.mat === 'kinh-doanh' && x.ai === t && ['sos-ph', 'bao-ph', 'bao-lai', 'nhac-gv', 'lau-ph', 'thieu', 'kq-thi'].includes(x.ma));
      if (lc?.hen) r.push({ ma: 'hen', muc: 'gap', lyDo: `Hẹn gọi lại ${B.ngay(lc.hen)}` });
      if (n !== null && n >= 0 && n <= SAP && lc?.ngay !== DL.NAY) { const d = L().diemMoi(h); r.push({ ma: 'thi', muc: n <= 7 ? 'gap' : 'som', lyDo: `Thi ${DL.chuNgay(h.thi.ngay)}${d.thieu > 0 ? `, còn thiếu ${B.so(d.thieu)}` : ''}` }); }
    } else {
      r = v.filter((x) => x.mat === 'hoc-thuat' && (tt.vai === 'gv' ? ['chon-buoc', 'pa', 'xu-ly', 'tra-loi', 'ban-giao'].includes(x.ma) : x.ma === 'pa') && (x.ai === t || tt.vai === 'gv'));
      const k = kyThieuCase(h, tt); if (h.tt === 'hoc' && k.length) r.push({ ma: 'case', muc: n !== null && n >= 0 && n <= SAP ? 'gap' : 'som', lyDo: `${k.map((x) => kyDiem(h, x)).slice(0, 2).join(' · ')}`, k });
    }
    return r.sort((a, b) => uu(a) - uu(b));
  }
  const O_NHOM = { thi: 'thi', 'kq-thi': 'thi', 'sos-ph': 'goi', 'bao-ph': 'goi', hen: 'goi', 'lau-ph': 'goi', thieu: 'goi', 'bao-lai': 'gvb', 'nhac-gv': 'gvb', 'tra-loi': 'ph', 'chon-buoc': 'case', pa: 'case', case: 'case', 'ban-giao': 'case', 'xu-ly': 'vp' };
  const TEN = { goi: 'Gọi hôm nay', thi: 'Sắp thi', gvb: 'GV vừa báo', ph: 'PH chờ trả lời', case: 'Case, PA', vp: 'Vi phạm', diem: 'Còn điểm trống' };
  const TOM = { 'sos-ph': 'SOS chưa báo PH', 'bao-ph': 'vi phạm chưa báo PH', hen: 'đến hẹn gọi lại', 'lau-ph': `quá ${CAN_GOI} ngày chưa gọi`, thieu: 'thiếu thông tin', thi: 'thi trong 7 ngày', 'kq-thi': 'chờ KQ', 'bao-lai': 'chờ báo lại PH', 'nhac-gv': 'GVCN chưa trả lời', 'tra-loi': 'TVV đang chờ', 'chon-buoc': 'chưa chọn bước', pa: 'PA quá hạn', case: 'chưa có Case', 'ban-giao': 'HV mới vào', 'xu-ly': 'chưa xử lý' };

  function nhoms(tt) {
    if (tt.c_thu === 'het') return [];
    const t = toi(tt), hs = hvCua(tt), ra = [], them = (ma, ten, kieu, ds, tom, gap) => ds.length && ra.push({ ma, ten, kieu, ds, tom, gap, so: ds.length });
    if (tt.vai === 'tvv' || tt.vai === 'gv' || tt.vai === 'gvbm') {
      const g = {}; for (const h of hs) { const r = lyDo(h, tt); if (!r.length) continue; const m = O_NHOM[r[0].ma]; (g[m] ||= []).push({ id: String(h.id), hv: h, r }); }
      for (const m of tt.vai === 'tvv' ? ['goi', 'thi', 'gvb'] : ['ph', 'case', 'vp']) {
        const ds = (g[m] || []).sort((a, b) => uu(a.r[0]) - uu(b.r[0]) || (a.r[0].ma === 'thi' ? ngThi(a.hv) - ngThi(b.hv) : b.r.length - a.r.length || DL.sos(b.hv).muc - DL.sos(a.hv).muc)); if (!ds.length) continue;
        const r0 = ds[0].r[0].ma, n = ds.filter((x) => x.r[0].ma === r0 && (r0 !== 'thi' || ngThi(x.hv) <= 7)).length; them(m, TEN[m], 'hv', ds, n ? `${n} ${TOM[r0]}` : '', ds[0].r[0].muc === 'gap');
      }
      if (tt.vai !== 'tvv') { const o = {}; for (const h of DL.hvs) for (const x of DL.viecCua(h)) if (x.ma === 'nhap-diem' && (x.ai === t || tt.vai === 'gv' && DL.lop(h.lop).gvcn === t)) (o[`${h.lop}|${x.luot}`] ||= []).push(x); const ds = Object.entries(o).map(([id, o2]) => ({ id, o: o2 })), n = ds.reduce((a, x) => a + x.o.length, 0); if (n) { them('diem', TEN.diem, 'diem', ds, `${ds.length} lớp`, false); ra.at(-1).so = n; } }
    } else if (tt.vai === 'leader') {
      const du = tt.mat === 'kinh-doanh' ? [] : hs.filter((h) => h.buoc?.tt === 'cho-duyet').map((h) => ({ id: String(h.id), hv: h, r: DL.viecCua(h).filter((x) => x.ma === 'duyet-buoc') })); them('duyet', 'Chờ duyệt', 'hv', du, 'GVCN xin bỏ bước', true);
      const g = {}; for (const x of DL.lechNhip()) if (tt.mat === 'ca-hai' || x.mat === tt.mat) (g[x.ai] ||= []).push(x);
      const ng = Object.entries(g).map(([id, o]) => ({ id, o, con: o.filter((x) => !L().daNhac(DL.hv(x.hv))) })).sort((a, b) => b.con.length - a.con.length), so = ng.reduce((a, x) => a + new Set(x.con.map((y) => y.hv)).size, 0); them('lech', 'Lệch nhịp', 'nguoi', ng, `${ng.length} người đang giữ`, true); if (ng.length) ra.at(-1).so = so;
      if (tt.mat !== 'kinh-doanh') nhomGv();
      const s = hs.filter((h) => { const n = ngThi(h); return DL.laFt(h) && n !== null && n >= 0 && n <= SAP && L().duoi(h); }).sort((a, b) => ngThi(a) - ngThi(b) || L().diemMoi(b).thieu - L().diemMoi(a).thieu).map((h) => ({ id: String(h.id), hv: h, r: [{ ma: 'thi', muc: DL.paMo(h).length ? 'som' : 'gap', lyDo: `Thi ${DL.chuNgay(h.thi.ngay)}, thiếu ${B.so(L().diemMoi(h).thieu)}${DL.paMo(h).length ? '' : ', chưa có PA'}` }] }));
      const k = s.filter((x) => x.r[0].muc === 'gap').length; them('thi', 'Sắp thi, dưới Target', 'hv', s, k ? `${k} chưa có PA` : '', k > 0);
    } else {
      const xep = DL.lops.filter((l) => !l.kt && !l.xepLich); them('xep', 'Xếp lịch', 'lop', xep.map((l) => ({ id: l.id, lop: l })), 'chưa có người', false);
      const kq = hs.filter((h) => h.thi.tt === 'cho-kq'); them('kq', 'Chờ KQ', 'hv', kq.map((h) => ({ id: String(h.id), hv: h, r: [{ ma: 'kq-thi', muc: 'som', lyDo: `Thi ${B.ngay(h.thi.ngay)}, ${DL.chuNgay(h.thi.ngay)}` }] })), 'đã thi', false);
      const c = hs.filter((h) => DL.laFt(h) && h.thi.tt === 'chua-chot').sort((a, b) => (a.thi.thang || '9').localeCompare(b.thi.thang || '9')); const th = c[0]?.thi.thang;
      them('chot', 'Chưa chốt', 'hv', c.map((h) => ({ id: String(h.id), hv: h, r: [{ ma: 'chot', muc: 'som', lyDo: h.thi.thang ? `Dự kiến ${h.thi.thang.slice(5)}/${h.thi.thang.slice(0, 4)}` : 'Chưa có tháng' }] })), th ? `${c.filter((h) => h.thi.thang === th).length} HV tháng ${+th.slice(5)}` : '', false);
      nhomGv();
    }
    function nhomGv() { const x = P().mo().filter((l) => P().thieuKy(l).length).sort((a, b) => P().thieuKy(b).length - P().thieuKy(a).length), n = x.reduce((a, l) => a + P().thieuKy(l).length, 0); them('gv', 'Thiếu GV', 'lop', x.map((l) => ({ id: l.id, lop: l })), `${n} chỗ trống`, true); }
    return ra;
  }

  /* ---------- khối ở chỗ làm: mỗi khối là một việc, nút chính lưu và sang HV kế ---------- */
  const khoi = (ten, nd, o = {}) => `<section class="ds-c-khoi" data-khoi="${o.ma || ''}"${o.arg ? ` data-id="${e(o.arg)}"` : ''}>${ten ? `<h3 class="h3">${e(ten)}</h3>` : ''}${nd}</section>`;
  const oChu = (kh, ten, o = {}) => `<label class="nhan"><span>${e(ten)}</span>${o.dong ? `<textarea class="o" rows="${o.dong}" data-nhap="${e(kh)}">${e(nhap[kh] || '')}</textarea>` : `<input class="o" data-nhap="${e(kh)}" value="${e(nhap[kh] ?? o.gt ?? '')}" autocomplete="off"${o.goiY ? ` placeholder="${e(o.goiY)}"` : ''}>`}</label>`;
  function noiPh(h, r) {
    const co = (m) => r.some((x) => x.ma === m), d = [], l = DL.luotCuaHv(h), ov = l && DL.overall(h, l), ts = DL.lop(h.lop).luots.filter((x) => h.diem[x.ma]).map((x) => x.ma), tr = ts[ts.indexOf(l) - 1], ov0 = tr ? DL.overall(h, tr) : null, pt = (v) => DL.laFt(h) ? B.so(v) : `${v}%`;
    if (co('thi')) d.push(['Thi', `${B.ngay(h.thi.ngay)}, ${DL.chuNgay(h.thi.ngay)}${h.thi.ghiChu ? `. ${h.thi.ghiChu}` : ''}`]);
    const th = DL.tinhHinhCua(h)[0]; if (co('bao-lai')) d.push(['PH đã hỏi', th.hoi], ['GVCN trả lời', th.traLoi.chu]);
    if (co('hen')) d.push(['Lần trước', DL.lanCuoiPh(h).noiDung]);
    for (const x of r.filter((y) => y.ma === 'bao-ph')) { const v = DL.viPhamCua(h).find((y) => y.id === x.vp); d.push(['Vi phạm', `${v.ten} ngày ${B.ngay(v.ngay)}, đã xử lý ${v.bac}`]); }
    if (co('sos-ph')) d.push([`SOS ${DL.sos(h).muc}`, DL.duoi(h).map((k) => kyDiem(h, k)).join(' · ')]);
    const pa = DL.paMo(h); if (co('sos-ph') || co('thi')) d.push(['Đang làm', pa.length ? pa.map((p) => `${p.loai} (${p.ky}) ${p.han < DL.NAY ? 'quá hạn' : 'đến'} ${B.ngay(p.han)}`).join(', ') : 'GVCN chưa mở PA']);
    if (l && ov !== null) d.push(['Kết quả', `${l} Overall ${pt(ov)}${ov0 !== null ? `, ${tr} ${pt(ov0)}` : ''}${DL.laFt(h) ? `, Target ${B.so(h.target.O)}` : ''}`]);
    return d;
  }
  const kPh = (h, r) => khoi('Nói với PH', `<dl class="ds-c-noi">${noiPh(h, r).map(([a, b]) => `<dt>${e(a)}</dt><dd>${e(b)}</dd>`).join('')}</dl>
    <div class="ds-c-ghi">${oChu(`ph|${h.id}`, 'PH nói gì')}${B.chon(['Gọi điện', 'Zalo', 'Gặp trực tiếp'], kenh, { doi: 'kenh', ten: 'Kênh', co: ' ' })}</div>
    <div class="hang" style="gap:8px"><span class="ds-c-nhan">Đã trao đổi</span>${B.nut('PH đồng ý', { lam: 'ph', arg: 'PH đồng ý' })}${B.nut('Cần suy nghĩ', { lam: 'ph', arg: 'PH cần suy nghĩ' })}${B.nut('Hẹn gọi lại', { lam: 'hen' })}${B.nut('Không nghe máy', { lam: 'ph', arg: 'Không nghe máy' })}</div>`, { ma: 'ph' });
  const kThieu = (h) => khoi('Bổ sung', `<div class="ds-c-doi">${DL.thieu(h).map((x) => oChu(`tt|${h.id}|${x}`, x, x === 'Ngày sinh' ? { goiY: 'dd/mm/yyyy' } : {})).join('')}</div><div>${B.nut('Lưu', { lam: 'bosung' })}</div>`, { ma: 'thieu' });
  function kCase(h, tt) {
    const ks = kyThieuCase(h, tt); if (!ks.length) return ''; const ky = ks.includes(caseKy[h.id]) ? caseKy[h.id] : ks[0];
    return khoi('Thêm Case, PA', `${ks.length > 1 ? B.doan(ks.map((k) => ({ ma: k, ten: kyDiem(h, k), lam: 'caseKy' })), ky) : `<p>${e(kyDiem(h, ky))}</p>`}${oChu(`case|${h.id}|${ky}`, 'Mô tả Case')}
      <div class="ds-c-doi">${B.nhan('PA', `<select class="o" data-pa>${DL.LOAI_PA.slice(0, 5).map((x) => `<option>${e(x)}</option>`).join('')}</select>`)}<div class="nhan"><span>Hạn</span>${L().oNgay('ds-c-han', L().vn(DL.cong(DL.NAY, ngThi(h) > 0 && ngThi(h) < 7 ? ngThi(h) : 7)), { ten: 'Hạn PA' })}</div></div>
      <div>${B.nut('Thêm', { loai: 'chinh', lam: 'themCase', arg: ky })}</div>`, { ma: 'case' });
  }
  const kBuoc = (h) => khoi('Bước phối hợp SOS', `<div class="cot" style="gap:6px">${DL.BUOC_SOS.map((b) => `<label class="tich"><input type="checkbox" checked data-buoc="${b.ma}"><span>${e(b.ten)}</span></label>`).join('')}</div><div class="ds-c-lydo" hidden>${oChu(`buoc|${h.id}`, 'Lý do bỏ bước')}</div><div>${B.nut('Chọn bước', { loai: 'chinh', lam: 'buoc' })}</div>`, { ma: 'buoc' });
  const kPa = (h, r) => r.filter((x) => x.ma === 'pa').map((x) => { const p = DL.paMo(h).find((y) => y.id === x.pa); return khoi(`${p.loai} (${p.ky})`, `<p class="do">Quá hạn ${-DL.conNgay(p.han)} ngày</p>${oChu(`pa|${p.id}`, 'Kết quả')}<div>${B.nut('Xong PA', { loai: 'chinh', lam: 'xongPa', arg: p.id })}</div>`, { ma: 'pa' }); }).join('');
  const kVp = (h, r) => r.filter((x) => x.ma === 'xu-ly').map((x) => { const v = DL.viPhamCua(h).find((y) => y.id === x.vp), k = DL.bacKe(h); return khoi(v.ten, `<p class="phu">${B.ngay(v.ngay)}${v.ky ? ` · giờ ${e(DL.tenKy(v.ky, h))}` : ''}${v.moTa ? ` · ${e(v.moTa)}` : ''}</p><div class="hang" style="gap:8px">${B.chon(DL.BAC, k, { ten: 'Bậc xử lý', co: ' ' })}${B.nut('Xử lý', { loai: 'chinh', lam: 'xuLy', arg: v.id })}${B.nut('Chỉ ghi nhận', { loai: 'tron', lam: 'ghiNhan', arg: v.id })}</div>`, { ma: 'vp' }); }).join('');
  const kHoi = (h) => { const t = DL.tinhHinhCua(h)[0]; return khoi(`${DL.nguoi(t.ai).ngan} hỏi`, `<p class="ds-c-to">${e(t.hoi)}</p><p class="phu">${DL.chuNgay(t.ngay)}</p>${oChu(`th|${t.id}`, 'Trả lời', { dong: 2 })}<div>${B.nut('Trả lời', { loai: 'chinh', lam: 'traLoi', arg: t.id })}</div>`, { ma: 'hoi' }); };
  const kBan = (h) => khoi(`Bàn giao từ ${h.chuyenTu.ma}`, `<p>${e(h.chuyenTu.chu)}</p><div>${B.nut('Đã đọc', { lam: 'docBg' })}</div>`, { ma: 'bg' });
  const kNhacGv = (h) => { const t = DL.tinhHinhCua(h)[0], g = DL.nguoi(t.toi), n = L().daNhac(h); return khoi(`Hỏi ${g.ngan} ${DL.chuNgay(t.ngay)}`, `<p class="ds-c-to">${e(t.hoi)}</p><div>${n ? '<span class="phu">Đã nhắc hôm nay</span>' : B.nut(`Nhắc ${g.ngan}`, { loai: 'chinh', lam: 'nhac', arg: `${h.id}|${g.id}` })}</div>`, { ma: 'nhac' }); };
  const kChot = (h) => khoi('Ngày thi', `<div class="ds-c-doi"><div class="nhan"><span>Ngày hoặc tháng thi</span>${L().oNgay('ds-c-ngay', h.thi.thang ? `${h.thi.thang.slice(5)}/${h.thi.thang.slice(0, 4)}` : '', { ten: 'Ngày hoặc tháng thi' })}</div>${oChu(`gc|${h.id}`, 'Ghi chú', { gt: h.thi.ghiChu })}</div><div class="hang" style="gap:8px">${B.nut('Lưu', { loai: 'chinh', lam: 'chot' })}${B.nut('Không thi', { loai: 'tron', lam: 'khongThi' })}</div>`, { ma: 'chot' });
  const kKq = (h) => khoi('KQ thi thật', `<div class="ds-c-kq">${DL.KY.map((k) => B.nhan(DL.tenKy(k, h), `<input class="o o-diem" data-ky="${k}" inputmode="decimal" autocomplete="off">`)).join('')}</div><div>${B.nut('Lưu', { loai: 'chinh', lam: 'kq' })}</div>`, { ma: 'kq' });
  const kDuyet = (h) => khoi('GVCN xin bỏ bước', `<ul class="ds-c-ul">${h.buoc.ds.map((b) => `<li>${e(DL.BUOC_SOS.find((x) => x.ma === b.ma).ten)}${b.chon ? '' : ` <span class="vang">xin bỏ${b.lyDo ? `: ${e(b.lyDo)}` : ''}</span>`}</li>`).join('')}</ul><div class="hang" style="gap:8px">${B.nut('Duyệt', { loai: 'chinh', lam: 'duyet' })}${B.nut('Làm đủ bước', { lam: 'duBuoc' })}</div>`, { ma: 'duyet' });
  const kLeader = (h) => { const g = DL.nguoi(DL.lop(h.lop).gvcn), c = DL.caseCua(h).filter((x) => x.tt === 'mo'); return khoi('Case, PA', `${c.length ? `<dl class="ds-c-noi">${c.map((x) => `<dt>${e(DL.nganKy(x.ky, h))}</dt><dd>${e(x.moTa)}<div class="phu">${x.pas.map((p) => `${e(p.loai)}: ${p.tt === 'xong' ? 'xong' : p.han < DL.NAY ? `<span class="do">quá hạn ${-DL.conNgay(p.han)} ngày</span>` : p.han > h.thi.ngay ? '<span class="do">hạn sau ngày thi</span>' : `hạn ${B.ngay(p.han)}`}`).join(' · ') || 'Chưa có PA'}</div></dd>`).join('')}</dl>` : '<p class="phu">Chưa có Case</p>'}<div>${L().daNhac(h) ? '<span class="phu">Đã nhắc hôm nay</span>' : B.nut(`Nhắc ${g.ngan}`, { loai: 'chinh', lam: 'nhac', arg: `${h.id}|${g.id}` })}</div>`, { ma: 'leader' }); };

  function dau(h) {
    const l = DL.lop(h.lop), lu = DL.luotCuaHv(h), x = l.luots.find((y) => y.ma === lu), ft = DL.laFt(h), ov = lu ? DL.overall(h, lu) : null;
    const o = (ten, v, can, ok) => `<div><dt>${ten}</dt><dd class="${v == null || v === 'huy' ? 'mo' : ok === false ? 'do' : ok ? 'xanh' : ''}">${v == null ? '–' : v === 'huy' ? 'huỷ' : Array.isArray(v) ? v.join('/') : ft ? B.so(v) : `${v}%`}</dd><dd class="phu">${can}</dd></div>`;
    return `<header class="ds-c-dau"><div class="hang" style="gap:10px"><button type="button" class="h2 lt-ten" data-k-hv="${h.id}">${e(h.ten)}</button>${B.sos(DL.sos(h), h.id)}<button type="button" class="phu lt-lop" data-k-lop-mo="${l.id}">${e(l.ma)}</button><span class="phu day">${lu ? `${lu} · ${x.tuan}` : 'Chưa có điểm'}</span></div>
      ${lu ? `<dl class="ds-c-diem">${DL.KY.map((k) => o(e(DL.nganKy(k, h)), DL.diemKy(h, lu, k), ft ? `cần ${B.so(DL.kyVong(h, lu, k))}` : 'cần 70%', DL.dat(h, lu, k))).join('')}${o('Overall', ov, ft ? `Target ${B.so(h.target.O)}` : '', ov === null ? null : ft ? ov >= h.target.O : ov >= 70)}</dl>` : ''}</header>`;
  }
  function ben(h, tt) {
    const l = DL.lop(h.lop), v = [...DL.traoDoiCua(h).map((t) => ({ d: t.ngay, a: t.ai, c: t.noiDung || t.kenh, k: t.kq })), ...DL.tinhHinhCua(h).map((t) => ({ d: t.traLoi?.ngay || t.ngay, a: t.traLoi?.ai || t.ai, c: t.traLoi?.chu || t.hoi, k: t.traLoi ? 'Trả lời' : 'Hỏi GVCN' })), ...DL.caseCua(h).map((c) => ({ d: c.tao, a: c.ai, c: c.moTa, k: `Case ${c.ky}` }))].sort((a, b) => b.d.localeCompare(a.d)).slice(0, 4);
    return `<aside class="ds-c-ben">${tt.vai === 'tvv' || tt.vai === 'cx' ? `<div><div class="phu">${e(h.lienHe.qh || 'PH')} · ${e(h.lienHe.ten)}</div><div class="ds-c-sdt">${h.lienHe.sdt ? `<a href="tel:${e(h.lienHe.sdt.replace(/\s/g, ''))}">${B.icon('goi')}${e(h.lienHe.sdt)}</a>` : '<span class="do">Chưa có SĐT</span>'}</div></div>` : ''}
      <div class="ds-c-hai">${tt.vai === 'tvv' ? '' : `<div><div class="phu">TVV</div>${e(DL.nguoi(h.tvv).ngan)}</div>`}${tt.vai === 'gv' ? '' : `<div><div class="phu">GVCN</div>${e(DL.nguoi(l.gvcn).ngan)}</div>`}${h.thi.ngay || h.thi.thang ? `<div><div class="phu">Thi</div>${h.thi.ngay ? B.ngay(h.thi.ngay) : `${h.thi.thang.slice(5)}/${h.thi.thang.slice(0, 4)}`}</div>` : ''}</div>
      <div><div class="phu ds-c-tieu">Gần đây</div>${v.length ? `<ol class="ds-c-gan">${v.map((x) => `<li><div class="phu">${B.ngay(x.d)} · ${e(DL.nguoi(x.a)?.ngan || '')} · ${e(x.k)}</div>${e(x.c)}</li>`).join('')}</ol>` : '<p class="mo">Chưa có gì</p>'}</div></aside>`;
  }
  function lamHv(x, g, tt) {
    const h = x.hv, m = new Set(x.r.map((y) => y.ma)), k = [];
    if (g.ma === 'duyet') k.push(kDuyet(h)); else if (tt.vai === 'leader') k.push(kLeader(h)); else if (g.ma === 'chot') k.push(kChot(h));
    else { if (m.has('tra-loi')) k.push(kHoi(h)); if (m.has('kq-thi')) k.push(kKq(h)); if (tt.vai === 'tvv' && [...m].some((y) => !['kq-thi', 'nhac-gv', 'thieu'].includes(y))) k.push(kPh(h, x.r)); if (m.has('nhac-gv')) k.push(kNhacGv(h)); if (m.has('thieu')) k.push(kThieu(h));
      if (m.has('chon-buoc')) k.push(kBuoc(h)); k.push(kPa(h, x.r), kVp(h, x.r)); if (m.has('case')) k.push(kCase(h, tt)); if (m.has('ban-giao')) k.push(kBan(h)); }
    return `${dau(h)}<div class="ds-c-hai-cot"><div class="ds-c-viec">${k.join('')}</div>${ben(h, tt)}</div>`;
  }
  function lamLop(x, g, tt) {
    const l = x.lop, K = P(), t = K.tai(), dauL = `<header class="ds-c-dau"><div class="hang" style="gap:10px"><button type="button" class="h2 lt-ten" data-k-lop-mo="${l.id}">${e(l.ma)}</button><span class="phu day">${DL.hvLop(l.id).length} HV · tuần ${l.tuanThu}/${l.tongTuan} · ${e(l.lich)}</span></div></header>`;
    if (g.ma === 'xep') return `${dauL}<div class="ds-c-viec">${khoi('Chưa có người xếp lịch', `<div>${B.nut('Nhận xếp lịch', { loai: 'chinh', lam: 'xep', arg: l.id })}</div>`, { ma: 'xep' })}</div>`;
    const sua = K.sua(tt); return `${dauL}<div class="ds-c-viec"><table class="ds-c-gv"><tbody><tr><th scope="row">GVCN</th><td>${e(DL.tenNguoi(l.gvcn))}</td></tr>${K.KYS[l.loai].map((k) => { const cu = l.gv[k], ch = l.choDoi.find((c) => c.ky === k); if (cu || ch) return `<tr><th scope="row">${e(DL.tenKy(k, l))}</th><td>${cu ? e(DL.tenNguoi(cu)) : ''}${ch ? ` <span class="phu">${e(DL.nguoi(ch.gv).ngan)} từ ${DL.tuan(ch.tu)}</span>` : ''}</td></tr>`;
      return `<tr class="trong"><th scope="row">${e(DL.tenKy(k, l))}</th><td>${sua ? `<div class="hang" style="gap:8px">${K.goiY(l, k).slice(0, 3).map((y, i) => `<button type="button" class="nut ${i ? '' : 'chinh'}" data-lam="gan" data-arg="${l.id}|${k}|${y.id}">${e(y.ngan)} ${`<span class="so">${y.so} lớp</span>`}</button>`).join('')}<select class="o ds-c-khac" data-doi="ganKhac" aria-label="GV khác cho ${e(DL.tenKy(k, l))}"><option value="">Khác</option>${K.goiY(l, k).slice(3).map((y) => `<option value="${l.id}|${k}|${y.id}">${e(y.ten)}, ${y.so} lớp</option>`).join('')}</select></div>` : '<span class="do">Chưa có GV</span>'}</td></tr>`; }).join('')}</tbody></table></div>`;
  }
  function lamNguoi(x) {
    const n = DL.nguoi(x.id), con = [...new Set(x.con.map((y) => y.hv))];
    return `<header class="ds-c-dau"><div class="hang" style="gap:10px"><span class="h2">${e(n.ten)}</span><span class="phu">${e(n.chuc)}</span><span class="day">${con.length ? B.nut(`Nhắc ${n.ngan}, ${con.length} HV`, { loai: 'chinh', lam: 'nhacHet', arg: x.id }) : '<span class="phu">Đã nhắc hôm nay</span>'}</span></div></header>
      ${B.bang([{ ten: 'HV' }, { ten: 'Bên kia', rong: '27%' }, { ten: `${n.ngan} đang giữ`, rong: '33%' }, { ten: '', rong: '88px', kieu: 'phai' }], x.o.map((y) => { const h = DL.hv(y.hv); return { o: [`<button type="button" class="lt-ten" data-k-hv="${h.id}">${e(h.ten)}</button><div class="phu">${e(DL.lop(h.lop).ma)}</div>`, e(y.benKia), `<span class="${y.muc === 'gap' ? 'do' : ''}">${e(y.lyDo)}</span>${y.han && y.han < DL.NAY ? `<div class="phu">quá hạn ${-DL.conNgay(y.han)} ngày</div>` : ''}`, L().daNhac(h) ? '<span class="phu">Đã nhắc</span>' : B.nut('Nhắc', { co: 'nho', lam: 'nhac', arg: `${h.id}|${x.id}`, ten: `Nhắc về ${h.ten}` })] }; }))}`;
  }
  function lamDiem(x) {
    const [lid, luot] = x.id.split('|'), l = DL.lop(lid), ft = l.loai === 'ft';
    return `<header class="ds-c-dau"><div class="hang" style="gap:10px"><button type="button" class="h2 lt-ten" data-k-lop-mo="${l.id}">${e(l.ma)}</button><span class="phu day">${luot} · ${l.luots.find((y) => y.ma === luot).tuan}</span></div></header><div class="ds-c-viec">${x.o.map((y) => { const h = DL.hv(y.hv); return `<label class="ds-c-o"><span><b>${e(h.ten)}</b><br><span class="phu">${e(DL.tenKy(y.ky, h))}${y.ai === toi(KHUNG.tt) ? '' : ` · ${e(DL.nguoi(y.ai).ngan)}`}</span></span><input class="o ${ft ? 'o-diem' : ''}" data-diem="${y.hv}|${luot}|${y.ky}" inputmode="decimal" autocomplete="off" placeholder="${ft ? '0–9' : 'đúng/tổng'}" aria-label="${e(`${h.ten}, ${DL.tenKy(y.ky, h)}`)}"></label>`; }).join('')}<div>${B.nut('Lưu', { loai: 'chinh', lam: 'diem' })}</div></div>`;
  }

  function dongTrai(x, g, chon) {
    const o = (a, b, c, d) => `<button type="button" class="ds-c-dong" data-muc="${e(x.id)}" data-lam="chon" data-arg="${e(x.id)}"${chon ? ' aria-current="true"' : ''}><span class="t mot-dong">${a}</span><span class="p so">${b}</span><span class="d mot-dong">${c}</span><span class="p phu">${d}</span></button>`;
    if (g.kieu === 'hv') { const h = x.hv, r = x.r[0]; return o(`<b>${e(h.ten)}</b> ${B.sos(DL.sos(h))}`, x.r.length > 1 ? `<span class="phu">${x.r.length} việc</span>` : '', `<span class="${r.muc === 'gap' ? 'do' : 'phu'}">${e(gonLy(r.lyDo))}</span>`, e(DL.lop(h.lop).ma)); }
    if (g.kieu === 'lop') { const l = x.lop; return o(`<b>${e(l.ma)}</b>`, '', g.ma === 'xep' ? `<span class="phu">${e(l.lich)}</span>` : `<span class="do">Thiếu ${P().thieuKy(l).map((k) => e(DL.tenKy(k, l))).join(', ')}</span>`, `tuần ${l.tuanThu}/${l.tongTuan}`); }
    if (g.kieu === 'nguoi') { const n = DL.nguoi(x.id), g2 = x.con.filter((y) => y.han && y.han < DL.NAY).length; return o(`<b>${e(n.ten)}</b>`, `<b>${new Set(x.con.map((y) => y.hv)).size || ''}</b>`, x.con.length ? g2 ? `<span class="do">${g2} quá hạn</span>` : `<span class="phu">${e(x.con[0].lyDo)}</span>` : '<span class="phu">Đã nhắc hôm nay</span>', e(n.chuc)); }
    const [lid, luot] = x.id.split('|'); return o(`<b>${e(DL.lop(lid).ma)}</b>`, `<b>${x.o.length}</b>`, `<span class="phu">${luot} · ${[...new Set(x.o.map((y) => DL.tenKy(y.ky, lid)))].map(e).join(', ')}</span>`, 'ô trống');
  }
  function veViec(g, tt) {
    const x = g.ds.find((y) => y.id === tt.c_hv) || g.ds[0], da = tt.vai === 'tvv' ? new Set(DL.traoDois.filter((t) => t.ngay === DL.NAY && t.ai === toi(tt)).map((t) => t.hv)).size : 0;
    const vao = { hv: lamHv, lop: lamLop, nguoi: lamNguoi, diem: lamDiem }[g.kieu]; ds0 = g.ds.map((y) => y.id);
    return `<div class="ds-c-lam" data-khu="can-chu-y"><div class="ds-c-trai">${da ? `<div class="ds-c-tren"><span class="phu">Đã xong ${da}/${da + g.ds.length}</span>${B.tien(da, da + g.ds.length)}</div>` : ''}<div class="ds-c-ds" data-ds="chon" data-khu="danh-sach">${g.ds.map((y) => dongTrai(y, g, y === x)).join('')}</div></div>
      <div class="ds-c-phai" data-hv="${e(x.id)}">${vao(x, g, tt)}</div></div>`;
  }

  /* ---------- tra cứu: Tất cả HV, Lớp ---------- */
  const CHI = { sos: 'SOS', lau: `Quá ${CAN_GOI} ngày chưa gọi`, thi: `Thi trong ${SAP} ngày`, thieu: 'Thiếu thông tin' };
  const lauPh = (h) => { const t = DL.lanCuoiPh(h); return t ? DL.ngayTu(t.ngay) : 999; };
  const chiDat = { sos: (h) => DL.sos(h).muc > 0, lau: (h) => lauPh(h) > CAN_GOI, thi: (h) => { const n = ngThi(h); return n !== null && n >= 0 && n <= SAP; }, thieu: (h) => DL.thieu(h).length > 0 };
  function locHv(tt) {
    const q = DL.khong((tt.loc || '').trim()), chi = (tt.c_chi || '').split(',').filter((x) => CHI[x]), c = tt.c_lop || '';
    const co = hvCua(tt).filter((h) => { const l = DL.lop(h.lop); return (!c || c === l.id || c === l.loai || c === l.cn) && (!q || [h.ten, l.ma, DL.tenNguoi(h.tvv), DL.tenNguoi(l.gvcn), h.lienHe.sdt || '', (h.lienHe.sdt || '').replace(/\s/g, '')].some((x) => DL.khong(x).includes(q))); });
    const ds = co.filter((h) => chi.every((x) => chiDat[x](h))), s = tt.c_sap || 'sos';
    const kh = { sos: (h) => -DL.sos(h).muc * 100 + (ngThi(h) ?? 90), lau: (h) => -lauPh(h), thi: (h) => { const n = ngThi(h); return n === null || n < 0 ? 999 : n; }, ten: () => 0 }[s] || (() => 0), m = new Map(ds.map((h) => [h, kh(h)]));
    return { co, chi, ds: ds.sort((a, b) => m.get(a) - m.get(b) || a.ten.split(' ').at(-1).localeCompare(b.ten.split(' ').at(-1), 'vi')) };
  }
  const gonLy = (s) => s.replace(/^SOS \d(, | đã chốt, )/, '').replace(/^./, (c) => c.toUpperCase());
  const canLam = (h, tt) => { const x = DL.viecCua(h).find((v) => v.muc !== 'biet' && (tt.vai === 'tvv' ? v.ai === h.tvv && v.mat === 'kinh-doanh' : tt.vai === 'gv' ? v.mat === 'hoc-thuat' : tt.vai === 'gvbm' ? v.ai === toi(tt) : tt.mat === 'ca-hai' || tt.vai === 'cx' || v.mat === tt.mat)); return x ? `<span class="ds-c-can${x.muc === 'gap' ? ' do' : ''}">${e(x.ma === 'lau-ph' ? 'Gọi PH' : gonLy(x.lyDo))}</span>` : '<span class="mo">–</span>'; };
  function veHv(tt) {
    const { co, chi, ds } = locHv(tt), lops = [...new Set(hvCua(tt).map((h) => h.lop))].map(DL.lop).sort((a, b) => a.ma.localeCompare(b.ma)), xem = tt.c_xem === 'lop' ? 'lop' : 'hv', rong = tt.vai === 'leader' || tt.vai === 'cx';
    const cLop = B.chon([{ ma: '', ten: 'Mọi lớp' }, ...(rong ? [{ ma: 'MB', ten: 'MB' }, { ma: 'CP', ten: 'CP' }] : []), { ma: 'ft', ten: 'Fast Track' }, { ma: 'th', ten: 'Lớp thường' }, ...lops.map((l) => ({ ma: l.id, ten: l.ma }))], tt.c_lop || '', { doi: 'lop', ten: 'Lớp' });
    const thanh = `<div class="hang ds-c-thanh" data-khu="tim-loc">${B.doan([{ ma: 'hv', ten: 'HV', lam: 'xem' }, { ma: 'lop', ten: 'Lớp', lam: 'xem' }], xem)}${cLop}${xem === 'hv' ? `${Object.entries(CHI).filter(([k]) => tt.vai !== 'gv' && tt.vai !== 'gvbm' || k === 'sos' || k === 'thi').map(([k, t]) => B.loc(t, chi.includes(k), { lam: 'chi', arg: k, so: co.filter(chiDat[k]).length })).join('')}<span class="day hang" style="gap:8px"><span class="phu">Xếp theo</span>${B.chon([{ ma: 'sos', ten: 'SOS cao trước' }, { ma: 'lau', ten: 'Lâu chưa gọi' }, { ma: 'thi', ten: 'Thi gần' }, { ma: 'ten', ten: 'Tên' }], tt.c_sap || 'sos', { doi: 'sap', ten: 'Xếp theo' })}</span>` : B.loc('Đã kết thúc', tt.c_kt === '1', { lam: 'kt' })}</div>`;
    if (xem === 'lop') return thanh + veLop(tt);
    const COT = [{ ten: 'HV' }, { ten: 'Mới nhất', rong: '10%' }, ...['L', 'R', 'W', 'S'].map((k) => ({ ten: k, rong: '4%', kieu: 'giua' })), { ten: 'Target', rong: '6%', kieu: 'giua' }, { ten: 'Thi', rong: '9%' }, { ten: 'Gọi PH', rong: '11%' }, { ten: 'Cần làm', rong: '19%' }, { ten: { tvv: 'GVCN', gv: 'TVV' }[tt.vai] || 'TVV, GVCN', rong: '9%' }];
    return `${thanh}<div data-khu="danh-sach">${ds.length ? B.bang(COT, ds.map((h) => { const l = DL.lop(h.lop), lu = DL.luotCuaHv(h), ov = lu ? DL.overall(h, lu) : null, ft = DL.laFt(h), n = ngThi(h), g = lauPh(h);
      return { muc: h.id, lam: 'hoso', arg: h.id, o: [`<div class="hang" style="gap:8px"><b class="mot-dong">${e(h.ten)}</b>${B.sos(DL.sos(h), h.id)}${h.tt === 'tam-dung' ? B.chip('Tạm dừng') : ''}</div><button type="button" class="phu lt-lop" data-k-lop-mo="${l.id}">${e(l.ma)}</button>`,
        ov === null ? '<span class="mo">–</span>' : `<b class="so ${(ft ? ov >= h.target.O : ov >= 70) ? 'xanh' : 'do'}">${ft ? B.so(ov) : `${ov}%`}</b> <span class="phu">${lu}</span>`, ...DL.KY.map((k) => { if (!lu) return '<span class="mo">–</span>'; const v = DL.diemKy(h, lu, k), d = DL.dat(h, lu, k); return `<span class="so ${d === false ? 'do' : d === null ? 'mo' : ''}">${v == null ? '–' : v === 'huy' ? 'huỷ' : Array.isArray(v) ? `${Math.round(v[0] / v[1] * 100)}%` : B.so(v)}</span>`; }),
        ft ? B.so(h.target.O) : '<span class="mo">–</span>', h.thi.ngay ? `${B.ngay(h.thi.ngay)}${n >= 0 && n <= SAP ? `<div class="phu vang">${DL.chuNgay(h.thi.ngay)}</div>` : ''}` : h.thi.thang ? `<span class="phu">${h.thi.thang.slice(5)}/${h.thi.thang.slice(0, 4)}</span>` : '<span class="mo">–</span>',
        g === 999 ? '<span class="do">Chưa lần nào</span>' : `<span class="${g > CAN_GOI ? 'do' : ''}">${g ? `${g} ngày trước` : 'hôm nay'}</span>`, canLam(h, tt), `${tt.vai === 'tvv' ? '' : `<div class="mot-dong">${e(DL.nguoi(h.tvv).ngan)}</div>`}${tt.vai === 'gv' ? '' : `<div class="${tt.vai === 'tvv' ? '' : 'phu '}mot-dong">${e(DL.nguoi(l.gvcn).ngan)}</div>`}`] }; }), { ds: true, lop: 'ds-c-bang' }) : B.rong('Không có HV nào khớp', B.nut('Bỏ lọc', { lam: 'boLoc' }))}</div>`;
  }
  function veLop(tt) {
    const q = DL.khong((tt.loc || '').trim()), c = tt.c_lop || '', kt = tt.c_kt === '1', id = new Set(hvCua(tt).map((h) => h.lop)), t = toi(tt);
    const ds = DL.lops.filter((l) => l.kt === kt && (kt ? !['gv', 'tvv', 'gvbm'].includes(tt.vai) || l.gvcn === t || DL.hvLop(l.id).some((h) => h.tvv === t) : id.has(l.id)) && (!c || c === l.id || c === l.loai || c === l.cn) && (!q || [l.ma, DL.tenNguoi(l.gvcn)].some((x) => DL.khong(x).includes(q)))).map((l) => { const v = DL.viecLop(l), hs = DL.hvLop(l.id), lu = DL.luotMoi(l)?.ma, o = lu ? DL.tyLe(l, lu, 'O') : { tong: 0 }; return { l, v, hs, lu, o, diem: v.thieuGv.length * 5 + v.sos[2] * 4 + v.sos[1] * 2 + v.gap }; }).sort((a, b) => b.diem - a.diem);
    if (!ds.length) return `<div data-khu="danh-sach">${B.rong('Không có lớp nào khớp', B.nut('Bỏ lọc', { lam: 'boLoc' }))}</div>`;
    return `<div data-khu="danh-sach">${B.bang([{ ten: 'Lớp', rong: '16%' }, { ten: 'GVCN', rong: '13%' }, { ten: 'Tuần', rong: '84px', kieu: 'giua' }, { ten: 'HV', rong: '64px', kieu: 'giua' }, { ten: 'SOS', rong: '236px' }, { ten: 'Đạt kỳ vọng', rong: '150px' }, { ten: 'Có chuyện' }], ds.map(({ l, v, hs, lu, o }) => ({ muc: l.id, lam: 'lopMo', arg: l.id, o: [`<b>${e(l.ma)}</b>`, e(DL.nguoi(l.gvcn).ngan), `${l.tuanThu}/${l.tongTuan}`, hs.length, v.sos.map((n, i) => n ? `<span class="sos m${i + 1}">SOS ${i + 1}: ${n}</span>` : '').reverse().join(' ') || '<span class="mo">–</span>', o.tong ? `<span class="so">${o.dat}/${o.tong}</span> <span class="phu">${lu}</span>` : '<span class="mo">–</span>', kt ? `<span class="phu">Kết thúc ${B.ngay(l.ktNgay)}</span>` : [v.thieuGv.length && `<span class="do">Thiếu GV ${v.thieuGv.join(', ')}</span>`, !l.xepLich && 'Chưa có người xếp lịch', v.gap && `${v.gap} HV cần làm ngay`].filter(Boolean).join(' · ') || '<span class="mo">–</span>'] })), { ds: true, lop: 'ds-c-bang' })}</div>`;
  }

  /* ---------- trang ---------- */
  function ve(goc, tt) {
    const g = nhoms(tt), xin = tt.xem === 'lich-thi' ? 'lt' : tt.c_nhom, tra = [['hv', 'Tất cả HV', hvCua(tt).length], ['lt', 'Lịch thi'], ...(tt.vai === 'leader' || tt.vai === 'cx' ? [['pc', 'Phân công GV']] : [])];
    const n = g.find((x) => x.ma === xin)?.ma || (tra.some((x) => x[0] === xin) ? xin : g[0]?.ma || 'hv'), dang = g.find((x) => x.ma === n);
    goc.innerHTML = `<div class="trang cot ds-c" style="gap:20px"><div class="hang gian" data-khu="dau-ds"><h1 class="h1">Hôm nay của tôi</h1><div class="hang" style="gap:8px">${dang ? '' : `<div style="width:280px">${B.oTim(tt.loc || '', { id: 'ds-c-tim', goiY: { pc: 'Tìm lớp, GV' }[n] || 'Tìm HV, lớp, SĐT' })}</div>`}${n === 'hv' && tt.c_xem !== 'lop' ? B.nut('', { icon: 'tai', lam: 'xuat', ten: 'Xuất Excel', mo: 'Xuất Excel' }) : ''}${['tvv', 'leader', 'cx'].includes(tt.vai) ? B.nut('Học viên', { icon: 'them', lam: 'themHv' }) : ''}</div></div>
      <nav class="ds-c-dai" aria-label="Nhóm việc">${g.length ? g.map((x) => `<button type="button" class="nhom" data-lam="nhom" data-arg="${x.ma}" aria-pressed="${x.ma === n}"><b class="so">${x.so}</b><span class="ten">${e(x.ten)}</span><span class="phu${x.gap ? ' do' : ''}">${e(x.tom)}</span></button>`).join('') : `<div class="het">${B.icon('tich', 20)}Hết việc hôm nay</div>`}
        <div class="tra">${tra.map(([m, t, s]) => `<button type="button" data-lam="nhom" data-arg="${m}" aria-pressed="${m === n}">${t}${s ? ` <span class="so">${s}</span>` : ''}</button>`).join('')}</div></nav>
      ${dang ? veViec(dang, tt) : n === 'hv' ? `<div class="cot" style="gap:14px">${veHv(tt)}</div>` : '<div data-o></div>'}</div>`;
    if (n === 'lt') LICHTHI.ve(goc.querySelector('[data-o]'), tt); if (n === 'pc') { const o = goc.querySelector('[data-o]'); PA.lay('pc-1').ve(o, tt); }
    const tr = goc.querySelector('.ds-c-ds'); if (tr) goc.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
  }

  /* ---------- lưu ---------- */
  const ph = () => document.querySelector('.ds-c-phai'), hvNay = () => DL.hv(+ph().dataset.hv), oNhap = (kh) => document.querySelector(`[data-nhap="${CSS.escape(kh)}"]`);
  const loi = (o) => { o.setAttribute('aria-invalid', 'true'); o.focus(); };
  /* Lưu, rồi sang HV kế nếu HV này hết việc ở nhóm (hoặc luon = true). */
  function luu(fn, chu, luon) {
    const cu = ph().dataset.hv, i = ds0.indexOf(cu), ke = ds0[i + 1] || ds0[i - 1], h = DL.hv(+cu);
    KHUNG.doi(fn, chu); const con = ds0.includes(cu); if (ke && (luon || !con)) KHUNG.di({ c_hv: ke }, { thay: true }); else if (con) KHUNG.di({ c_hv: cu }, { thay: true });
    return h;
  }
  const xoaNhap = (dau2) => { for (const k of Object.keys(nhap)) if (k.startsWith(dau2)) delete nhap[k]; };
  function ghiPh(kq, hen = null) { const h = hvNay(), kh = `ph|${h.id}`, chu = (nhap[kh] || '').trim(), g = noiPh(h, lyDo(h, KHUNG.tt)), khong = kq === 'Không nghe máy', t = toi(KHUNG.tt), hn = khong ? DL.cong(DL.NAY, 1) : hen; delete nhap[kh];
    luu(() => DL.lam.traoDoi(h, { noiDung: khong ? 'Gọi không nghe máy' : chu || `Báo ${g.map((x) => x[0]).slice(0, 2).join(', ')}`, kq, ai: t, kenh, hen: hn }), `${h.ten}: ${kq}${hn ? `, gọi lại ${B.ngay(hn)}` : ''}`, true); }
  document.addEventListener('input', (ev) => { const k = ev.target.dataset?.nhap; if (k) { nhap[k] = ev.target.value; ev.target.removeAttribute('aria-invalid'); } });
  document.addEventListener('change', (ev) => { const b = ev.target.closest?.('[data-buoc]'); if (b) { const s = b.closest('section'); s.querySelector('.ds-c-lydo').hidden = [...s.querySelectorAll('[data-buoc]')].every((x) => x.checked); } });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && ev.target.matches?.('.ds-c-phai input:not([type=checkbox])')) { ev.preventDefault(); const s = ev.target.closest('section') || ph(); s.dataset.khoi === 'ph' ? s.querySelector('.nut').focus() : s.querySelector('.nut.chinh, .nut')?.click(); } });
  const docDiem = (s, ft) => { s = s.trim().replace(',', '.'); if (ft) { const v = Number(s); return s && v >= 0 && v <= 9 && v * 2 % 1 === 0 ? v : null; } const m = s.match(/^(\d+)\s*\/\s*(\d+)$/); return m && +m[2] > 0 && +m[1] <= +m[2] ? [+m[1], +m[2]] : null; };

  PA.them({ ma: 'ds-c', trang: 'ds', ten: 'C · Hôm nay của tôi', loi: 'Mở ra là việc cần làm theo vai, làm xong HV này sang HV kế.', ve,
    doiLuat: [],
    lam: {
      nhom: (m) => KHUNG.di({ c_nhom: m, c_hv: null, xem: null, loc: null }), chon: (id) => KHUNG.di({ c_hv: id, c_nhom: document.querySelector('.ds-c-dai .nhom[aria-pressed="true"]')?.dataset.arg }, { thay: true }),
      ph: (kq) => ghiPh(kq), kenh: (v) => { kenh = v; },
      hen: (_, el) => { const w = KHUNG.hop(el, `<div class="cot"><div class="nhan"><span>Gọi lại ngày</span>${LICHTHI.oNgay('ds-c-hen', LICHTHI.vn(DL.cong(DL.NAY, 2)), { ten: 'Gọi lại ngày' })}</div><div>${B.nut('Lưu', { loai: 'chinh', lam: 'luu' })}</div></div>`, { rong: 240, ten: 'Hẹn gọi lại', lam: { luu: ok } }); if (!w) return; const o = w.querySelector('#ds-c-hen'); o.select(); LICHTHI.enter(w, ok); function ok() { const d = LICHTHI.docNgay(o.value)?.ngay; if (!d || d <= DL.NAY) return loi(o); KHUNG.dongHop(); ghiPh('Hẹn gọi lại', d); } },
      bosung: () => { const h = hvNay(), v = {}; for (const x of DL.thieu(h)) { const o = oNhap(`tt|${h.id}|${x}`), s = o.value.trim(); if (!s) continue; if (x === 'Ngày sinh') { const d = LICHTHI.docNgay(s)?.ngay; if (!d) return loi(o); v.ns = d; } else if (x === 'Trường') v.truong = s; else { if (s.replace(/\D/g, '').length < 9) return loi(o); v.lienHe = { sdt: s }; } } if (!Object.keys(v).length) return loi(oNhap(`tt|${h.id}|${DL.thieu(h)[0]}`)); xoaNhap(`tt|${h.id}|`); luu(() => DL.lam.suaHv(h, v), `${h.ten}: đã bổ sung`); },
      caseKy: (k) => { caseKy[ph().dataset.hv] = k; KHUNG.di({}, { thay: true }); },
      themCase: (k, el) => { const h = hvNay(), s = el.closest('section'), o = oNhap(`case|${h.id}|${k}`), n = s.querySelector('#ds-c-han'), han = LICHTHI.docNgay(n.value)?.ngay; if (!o.value.trim()) return loi(o); if (!han) return loi(n); const loai = s.querySelector('[data-pa]').value, moTa = o.value.trim(), ai = toi(KHUNG.tt); delete nhap[`case|${h.id}|${k}`]; luu(() => DL.lam.themPa(DL.lam.themCase(h, { ky: k, moTa, ai }).id, { loai, han, ai }), `${h.ten}: Case ${k}, ${loai}`); },
      buoc: (_, el) => { const h = hvNay(), s = el.closest('section'), c = [...s.querySelectorAll('[data-buoc]:checked')].map((x) => x.dataset.buoc), o = oNhap(`buoc|${h.id}`), ly = o.value.trim(); if (c.length < 3 && !ly) return loi(o); delete nhap[`buoc|${h.id}`]; luu(() => DL.lam.chonBuoc(h, c, ly, toi(KHUNG.tt)), c.length < 3 ? `${h.ten}: chờ Head duyệt bỏ bước` : `${h.ten}: đã chọn bước, ${DL.nguoi(h.tvv).ngan} sẽ gọi PH`); },
      xongPa: (id) => { const h = hvNay(), o = oNhap(`pa|${id}`), k = o.value.trim(); if (!k) return loi(o); delete nhap[`pa|${id}`]; luu(() => DL.lam.xongPa(+id, k), `${h.ten}: xong PA`); },
      xuLy: (id, el) => { const h = hvNay(), b = el.closest('section').querySelector('select').value; luu(() => DL.lam.xuLyViPham(id, { bac: b, ai: toi(KHUNG.tt) }), `${h.ten}: ${b}, ${DL.nguoi(h.tvv).ngan} sẽ báo PH`); }, ghiNhan: (id) => { const h = hvNay(); luu(() => DL.lam.ghiNhanViPham(id), `${h.ten}: đã ghi nhận`); },
      traLoi: (id) => { const h = hvNay(), o = oNhap(`th|${id}`), c = o.value.trim(); if (!c) return loi(o); delete nhap[`th|${id}`]; luu(() => DL.lam.traLoi(id, c, toi(KHUNG.tt)), `Đã trả lời ${DL.nguoi(h.tvv).ngan} về ${h.ten}`); }, docBg: () => { const h = hvNay(); luu(() => DL.lam.docBanGiao(h), `${h.ten}: đã đọc bàn giao`); },
      nhac: (a) => { const [id, g] = a.split('|'), h = DL.hv(+id), r = DL.viecCua(h).find((x) => x.ai === g); KHUNG.doi(() => DL.lam.nhac(h, g, r?.lyDo || 'xem lại PA trước ngày thi'), `Đã nhắc ${DL.nguoi(g).ngan} về ${h.ten}`); },
      nhacHet: (g) => { const x = DL.lechNhip().filter((y) => y.ai === g && !LICHTHI.daNhac(DL.hv(y.hv))), m = new Map(x.map((y) => [y.hv, y.lyDo])); KHUNG.doi(() => { for (const [h, l] of m) DL.lam.nhac(h, g, l); }, `Đã nhắc ${DL.nguoi(g).ngan} về ${m.size} HV`); },
      chot: () => { const h = hvNay(), o = document.getElementById('ds-c-ngay'), d = LICHTHI.docNgay(o.value); if (!d) return loi(o); const gc = (oNhap(`gc|${h.id}`).value || '').trim(); delete nhap[`gc|${h.id}`]; luu(() => DL.lam.lichThi(h, { ...d, ghiChu: gc, tt: d.ngay ? d.ngay < DL.NAY ? 'cho-kq' : 'da-chot' : 'chua-chot' }), `${h.ten}: ${d.ngay ? `thi ${B.ngay(d.ngay)}` : `dự kiến ${o.value.trim()}`}`, true); document.getElementById('ds-c-ngay')?.select(); }, khongThi: () => { const h = hvNay(); luu(() => DL.lam.lichThi(h, { tt: 'khong-thi' }), `${h.ten}: không thi`); },
      kq: (_, el) => { const h = hvNay(), os = [...el.closest('section').querySelectorAll('[data-ky]')], v = os.map((o) => docDiem(o.value, true)), i = v.indexOf(null); if (i >= 0) return loi(os[i]); const O = Math.floor(v.reduce((a, b) => a + b, 0) / 4 * 2 + .5) / 2; luu(() => DL.lam.ghiKqThi(h, { O, lan: 1, ...Object.fromEntries(os.map((o, j) => [o.dataset.ky, v[j]])) }), `${h.ten}: KQ ${B.so(O)}, Target ${B.so(h.target.O)}`); },
      duyet: () => { const h = hvNay(); luu(() => DL.lam.duyetBuoc(h, toi(KHUNG.tt)), `${h.ten}: đã duyệt`); }, duBuoc: () => { const h = hvNay(); luu(() => DL.lam.chonBuoc(h, DL.BUOC_SOS.map((b) => b.ma), '', toi(KHUNG.tt)), `${h.ten}: làm đủ ba bước`); },
      gan: (a) => { const [l, k, g] = a.split('|'); luu(() => DL.lam.phanCong(l, k, g), `${DL.lop(l).ma}: ${DL.nguoi(g).ngan} dạy ${DL.tenKy(k, l)}`); }, ganKhac: (a) => { if (a) PA.lay('ds-c').lam.gan(a); }, xep: (id) => luu(() => DL.lam.xepLich(id, toi(KHUNG.tt)), `Đã nhận xếp lịch ${DL.lop(id).ma}`),
      diem: () => { const v = [...document.querySelectorAll('[data-diem]')].filter((o) => o.value.trim()).map((o) => { const [h, l, k] = o.dataset.diem.split('|'); return { o, h: +h, l, k, v: docDiem(o.value, DL.laFt(+h)) }; }), s = v.find((x) => x.v === null); if (s) return loi(s.o); if (!v.length) return loi(document.querySelector('[data-diem]')); luu(() => v.forEach((x) => DL.lam.nhapDiem(x.h, x.l, x.k, x.v)), `Đã lưu ${v.length} ô điểm`); },
      xem: (m) => KHUNG.di({ c_xem: m === 'hv' ? null : m }), lop: (v) => KHUNG.di({ c_lop: v || null }, { thay: true }), sap: (v) => KHUNG.di({ c_sap: v }, { thay: true }), kt: () => KHUNG.di({ c_kt: KHUNG.tt.c_kt === '1' ? null : '1' }, { thay: true }), boLoc: () => KHUNG.di({ loc: null, c_chi: null, c_lop: null, c_kt: null }, { thay: true }),
      chi: (k) => { const s = new Set((KHUNG.tt.c_chi || '').split(',').filter(Boolean)); s.has(k) ? s.delete(k) : s.add(k); KHUNG.di({ c_chi: [...s].join(',') || null }, { thay: true }); }, hoso: (id) => KHUNG.moHoSo(+id), lopMo: (id) => KHUNG.moLop(id),
      xuat: () => { const { ds } = locHv(KHUNG.tt), d = [['HV', 'Lớp', 'SOS', 'Lượt', 'Overall', 'Target', 'Ngày thi', 'TVV', 'GVCN'], ...ds.map((h) => { const l = DL.lop(h.lop), u = DL.luotCuaHv(h); return [h.ten, l.ma, DL.sos(h).muc || '', u || '', u ? DL.overall(h, u) ?? '' : '', h.target?.O ?? '', B.ngay(h.thi.ngay), DL.tenNguoi(h.tvv), DL.tenNguoi(l.gvcn)]; })], a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + d.map((r) => r.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(',')).join('\r\n')], { type: 'text/csv' })); a.download = 'hoc-vien.csv'; a.click(); KHUNG.toast(`Đã xuất ${ds.length} HV`); },
      themHv: (_, el) => { const tt = KHUNG.tt, w = KHUNG.hop(el, `<div class="cot">${B.nhan('Họ tên', '<input class="o" id="ds-c-ten" data-dau autocomplete="off">')}${B.nhan('Lớp', `<select class="o" id="ds-c-lop">${P().mo().sort((a, b) => a.ma.localeCompare(b.ma)).map((l) => `<option value="${l.id}">${e(l.ma)}</option>`).join('')}</select>`)}${B.nhan('SĐT phụ huynh', '<input class="o" id="ds-c-sdt" inputmode="tel" autocomplete="off">')}<div>${B.nut('Thêm', { loai: 'chinh', lam: 'luu' })}</div></div>`, { rong: 320, phai: true, ten: 'Thêm học viên', lam: { luu: ok } }); if (!w) return; LICHTHI.enter(w, ok);
        function ok() { const o = w.querySelector('#ds-c-ten'), ten = o.value.trim().replace(/\s+/g, ' '), lop = w.querySelector('#ds-c-lop').value, sdt = w.querySelector('#ds-c-sdt').value.trim(); if (!ten) return loi(o); KHUNG.dongHop(); KHUNG.doi(() => DL.hvs.push({ id: Math.max(...DL.hvs.map((h) => h.id)) + 1, ten, lop, tvv: tt.vai === 'tvv' ? toi(tt) : 'an', ns: null, truong: '', sdt: '', lienHe: { ten: `Phụ huynh ${ten.split(' ').at(-1)}`, qh: '', sdt }, tt: 'hoc', vao: DL.NAY, diem: {}, dauVao: {}, target: { O: 6.5, L: 6.5, R: 6.5, W: 6, S: 6 }, thi: { ngay: null, thang: null, tt: 'chua-chot', ghiChu: '', kq: null }, buoc: null, chuyenTu: null, chuyenDi: null, tamDung: null, tienDo: {}, baoCao: {}, cuoiKhoa: null, ghiChuTvv: '', huongTiep: '' }), `Đã thêm ${ten} vào ${DL.lop(lop).ma}`); KHUNG.di({ c_nhom: 'hv', loc: ten }); } },
    } });
})();
