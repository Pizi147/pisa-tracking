/* Hồ sơ Lớp · B "Bàn làm việc". Trái: danh sách HV xếp theo việc, đứng yên. Phải: cả lớp (cột nối liền từng dòng) hoặc chỗ làm của HV đang chọn.
   Khoá hash riêng: v = việc đang mở, p = phần báo cáo, l = lượt, w = tuần, nhap = nhập điểm, nhieu = chọn nhiều. xem = bộ lọc, loc = chữ tìm. */
(function () {
  const B = BP, e = B.esc, NAY = DL.NAY;
  let tt = {}, L = null, Q = {}, V = new Map(), dong = null, chonNhieu = new Set(), gocNhom = 0, veChu = false, motTu = 0, oCuoi = '';
  const nhap = {};                       // chữ đang gõ dở, giữ khi đổi HV / đổi tab
  const la = (...v) => v.includes(tt.vai);
  const tuanChu = (d) => DL.tuan(d), so1 = (x) => typeof x === 'number' ? x.toFixed(1) : x;
  const ngan = (id) => { const n = DL.nguoi(id); return n ? n.ngan : ''; };
  const thuong = (x) => x.charAt(0).toLowerCase() + x.slice(1);
  const goiTen = (h) => h.ten.split(' ').slice(-2).join(' ');
  const o1 = (s, g) => (g || document).querySelector(s);
  const lichSu = (h, viec) => DL.lichSu.unshift({ id: Date.now() % 1e9, ngay: NAY, luc: '08:05', ai: toi().id, viec, hv: h ? h.id : null, lop: L.id });
  const toi = () => DL.toi(tt.vai, tt.mat);

  function quyen() {
    const ht = la('gv') || la('leader') && tt.mat !== 'kinh-doanh', kd = la('tvv') || la('leader') && tt.mat !== 'hoc-thuat';
    return { ht, kd, diem: L.kt ? [] : ht ? DL.oNhap(L) : la('gvbm') ? DL.oNhap(L).filter((k) => L.gv[k] === toi().id) : [], caseKy: ht ? DL.KY : la('gvbm') ? [...new Set(DL.dsPhanGv(L, toi().id).map((k) => k[0]))] : [], vp: ht || la('gvbm'), xuLy: ht, goi: kd, thongTin: kd, thi: kd || la('cx'), chuyen: la('tvv', 'leader', 'cx'), dung: la('leader', 'cx'), chot: la('leader') && tt.mat !== 'kinh-doanh', lop: la('leader') };
  }

  /* ---------- việc của từng HV theo vai ---------- */
  const GOI = ['bao-ph', 'sos-ph', 'bao-lai', 'thi', 'bao-kq', 'lau-ph'], khoa = (j) => `${j.ma}-${j.pa || j.vp || j.th || j.ky || 0}`;
  function tinhViec() {
    V = new Map(); if (L.kt) return;
    const lech = new Map(la('leader') ? DL.lechNhip(L.id).map((x) => [`${x.hv}.${khoa(x)}`, x]) : []);
    for (const d of DL.canChuY(tt.vai, L.id, { mat: tt.mat })) {
      const h = DL.hv(d.hv), { them, ...dau } = d;
      const js = [dau, ...them].map((j) => ({ ...j, k: khoa(j) })).filter((j) => !h._xong?.[j.k]).map((j) => {
        if (j.ma.startsWith('sos-') && h.buoc?.luc === NAY && j.muc === 'gap') j.muc = 'som';
        if (GOI.includes(j.ma) && h._goi && j.muc === 'gap') { j.muc = 'som'; j.lyDo = h._goi; j.hoan = h._goi; }
        if (la('leader')) { const x = lech.get(`${h.id}.${j.k}`); if (x) { j.ben = x.ben; j.benKia = x.benKia; } j.goc = j.muc; j.muc = x ? 'gap' : j.muc === 'biet' ? 'biet' : 'som'; if (h._nhac?.[j.k]) { j.muc = 'som'; j.daNhac = true; j.hoan = `Đã nhắc ${ngan(j.ai)}`; } }
        if (j.ma === 'them-pa' && h.buoc?.luc === NAY && Q.ht) j.hoan = `Còn PA ${thieuPa(h).join(', ')}`;
        return j;
      }).sort((a, b) => ({ gap: 0, som: 1, biet: 2 }[a.muc] - { gap: 0, som: 1, biet: 2 }[b.muc]));
      if (js.length) V.set(h.id, js);
    }
    /* Gọi rồi nhưng bỏ tích giờ thi: vẫn còn phải nói. */
    if (la('tvv')) for (const h of DL.hvLop(L)) if (h._conKq) V.set(h.id, [{ ma: 'bao-kq', k: 'bao-kq-0', muc: 'som', mat: 'kinh-doanh', ai: h.tvv, viec: 'Trao đổi với PH', lyDo: 'Chưa nói kết quả Test', hoan: 'Chưa nói kết quả Test' }, ...viecHv(h)]);
    if (la('tvv')) for (const h of DL.hvLop(L)) if (h._conThi) V.set(h.id, [{ ma: 'thi', k: 'thi-0', muc: 'som', mat: 'kinh-doanh', ai: h.tvv, viec: 'Nhắn PH giờ thi', lyDo: 'Chưa nói giờ thi', hoan: 'Chưa nói giờ thi' }, ...viecHv(h)]);
  }
  const thieuPa = (h) => DL.sos(h).ky.filter((k) => !DL.caseCua(h).some((c) => c.tt === 'mo' && c.ky === k && c.pas.some((x) => x.tt === 'dang')));
  const hsCua = () => DL.hvLop(L).filter((h) => !la('tvv') || h.tvv === toi().id || tt.tat);
  const viecHv = (h) => V.get(h.id) || [];

  /* ---------- nhóm của danh sách trái, mỗi tab một cách chia ---------- */
  const luotDang = () => { const x = L.luots.find((l) => l.ma === tt.l); return x || DL.luotMoi(L) || L.luots[0]; };
  /* Cùng cách đếm với DL.tyLe (luật C09, C10): thiếu Overall thì chưa xếp, Overall đạt thì mọi kỹ năng tính đạt. */
  const datTl = (h, l, k) => { const d = DL.dat(h, l, k), o = DL.laFt(L) ? DL.dat(h, l, 'O') : d; return d === null || o === null ? null : o || d; };
  /* Màu của ô điểm, một luật cho mọi tab: chưa có Overall thì theo chính kỹ năng đó. */
  const mauKy = (h, l, k) => datTl(h, l, k) ?? DL.dat(h, l, k);
  const kyPt = () => { const m = /^ky:(\w)$/.exec(tt.xem || ''); return m ? m[1] : null; };
  const kyYeu = (l) => DL.KY.map((k) => ({ k, ...DL.tyLe(L, l, k) })).filter((x) => x.tong).sort((a, b) => a.dat / a.tong - b.dat / b.tong)[0]?.k || 'O';
  const phanCuaToi = () => !L.baoCao ? [] : L.baoCao.phans.filter((p) => la('leader') || (p === 'Chung' ? L.gvcn === toi().id : (L.gv[p] || L.gvcn) === toi().id));
  const bcXong = (h, p) => !!(h.baoCao[p]?.xong || h.baoCao[p]?.khong);
  const hocBc = (h) => h.tt !== 'tam-dung';
  /* Dòng 2 của danh sách: bỏ chữ chip SOS đã nói, đưa phần quan trọng lên đầu; CX không xem điểm. */
  const rut = (x) => la('cx') ? x.replace(/, Overall .*$/, '') : x.replace(/^SOS \d( đã chốt)?, (.)/, (_, a, c) => c.toUpperCase()).replace(/^(.)(.*), chờ xử lý$/, (_, a, c) => `Xử lý: ${a.toLowerCase()}${c}`).replace('GVCN đã trả lời câu PH hỏi', 'Chưa báo lại PH').replace(/, Overall ([\d.]+), Target ([\d.]+)/, (_, a, b) => +b > +a ? `, thiếu ${(b - a).toFixed(1)}` : ', đủ Target').replace(/^Thi ngày mai/, 'Thi mai').replace(/^(.+) quá hạn (\d+ ngày)$/, 'Trễ $2: $1');
  const coDiem = () => L.luots.some((l) => l.tt === 'xong');
  const lopSau = (h) => h.cuoiKhoa?.lopMoi || /[A-Z]{2} [A-Z]+ \d+/.exec(h.huongTiep || '')?.[0];
  const huong = (h) => h.huongTiep.replace(/^Đạt Target, (.)/, (_, c) => c.toUpperCase());
  function chiaNhom() {
    const t = tt.tab, r = (n, d2, u = 0, o = {}) => ({ n, d2, u, ...o });
    if (t === 'bao-cao' && !la('tvv')) return { ten: ['Chưa viết', '', 'Xong'], lam: true, cua: (h, i) => { if (!hocBc(h)) return r('c', 'Tạm dừng', 99, { mo: true }); const c = phanCuaToi().filter((p) => !bcXong(h, p)); return c.length ? r('a', `Còn ${c.join(', ')}`, i) : r('c', '', i, { tich: true }); } };
    if (t === 'bao-cao') return { ten: ['', 'Đủ phần', 'Còn thiếu'], cua: (h, i) => { const c = L.baoCao.phans.filter((p) => !bcXong(h, p)); return c.length ? r('c', `Chờ ${c.join(', ')}`, i) : r('b', 'Gửi được cho PH', i); } };
    if (t === 'cuoi-khoa') return { ten: ['Chưa chốt', '', 'Đã chốt'], lam: true, cua: (h, i) => { const c = h.cuoiKhoa, b = DL.BUOC_CUOI.find((x) => x.ma === c?.buoc)?.ten; return c?.tt === 'chot' ? r('c', `${b}${c.lopMoi ? `, ${c.lopMoi}` : ''}`, i, { tich: true }) : r('a', DL.goiYCuoi(h) ? b ? `Nháp: ${b}` : `Gợi ý: ${DL.BUOC_CUOI.find((x) => x.ma === DL.goiYCuoi(h)).ten}` : 'Final thiếu điểm', i); } };
    if (t === 'tong-ket' && la('cx')) return { ten: ['', '', 'HV'], cua: (h, i) => r('c', '', i) };
    if (t === 'tong-ket') return DL.laFt(L)
      ? { ten: ['Đạt Target', 'Chưa đạt', 'Không thi'], cua: (h, i) => { const k = h.thi.kq; return !k ? r('c', h.thi.ghiChu, i) : k.O >= h.target.O ? r('a', huong(h), -k.O) : r('b', huong(h), -k.O); } }
      : { ten: ['Lên lớp, lên FT', 'Học lại, xem lại', 'Kết thúc'], cua: (h, i) => { const b = h.cuoiKhoa?.buoc; return r(['len-lop', 'len-ft'].includes(b) ? 'a' : ['hoc-lai', 'xem-lai'].includes(b) ? 'b' : 'c', h.huongTiep, -DL.overall(h, 'Final')); } };
    if (t === 'phan-tich') { const k = kyPt() || kyYeu(luotDang().ma), l = luotDang().ma; return { ten: ['Dưới kỳ vọng', coDiem() ? 'Chưa đủ điểm' : 'Chưa có điểm', 'Đạt'], cua: (h) => { const d = datTl(h, l, k), v = k === 'O' ? DL.overall(h, l) : DL.diemKy(h, l, k), s = Array.isArray(v) ? v[0] / v[1] * 100 : v; return d === null ? r('b', h.tt === 'tam-dung' ? 'Tạm dừng' : coDiem() ? 'Thiếu điểm' : '') : r(d ? 'c' : 'a', DL.caseCua(h).some((c) => c.tt === 'mo' && c.ky === k) ? 'Có Case' : d ? '' : 'Chưa có Case', s); } }; }
    if (t === 'y-thuc') return { ten: ['Đang chờ', 'Có vi phạm', 'Không có'], lam: true, cua: (h, i) => { const v = DL.viPhamCua(h), c = v.find((x) => x.tt === 'cho'), p = v.find((x) => x.tt === 'bao-ph'), th = DL.tinhHinhCua(h).find((x) => !x.traLoi); return c ? r('a', 'Chờ GVCN xử lý', 0) : p ? r('a', `${p.bac}, chờ TVV báo PH`, 1) : th ? r('a', 'PH hỏi, chờ GVCN', 2) : v.length ? r('b', `${v.length} lần, gần nhất ${B.ngay(v[0].ngay)}`, i) : r('c', '', i); } };
    if (t === 'thong-tin') return { ten: ['Còn thiếu', '', 'Đủ'], lam: true, cua: (h, i) => DL.thieu(h).length ? r('a', `Thiếu ${DL.thieu(h).join(', ')}`, i) : r('c', '', i) };
    if (t === 'tren-lop') return { ten: ['', '', 'Từng HV'], cua: (h, i) => r('c', '', i) };
    if (tt.nhap) return { ten: ['Còn trống', 'Tạm dừng', 'Đủ điểm'], lam: true, cua: (h, i) => { const c = DL.oTrong(L, luotDang().ma).filter((x) => x.hv === h.id && Q.diem.includes(x.ky)).map((x) => x.ky); return h.tt !== 'hoc' ? r('b', '', i) : c.length ? r('a', c.length === Q.diem.length ? '' : `Còn ${c.join(', ')}`, i) : r('c', '', i); } };
    if (L.kt) return { ten: ['', '', 'HV'], cua: (h, i) => r('c', '', i) };
    return { ten: la('leader') ? ['Lệch nhịp', 'Đang có việc', coDiem() ? 'Không có việc' : 'Chưa có điểm'] : ['Làm ngay', 'Tuần này', coDiem() || la('cx') ? 'Không có việc' : 'Chưa có điểm'], lam: true, cua: (h, i) => { const js = viecHv(h), dn = js.filter((x) => x.hoan), j = dn.length && js[0].muc !== 'gap' ? dn[0] : js[0]; if (!j || j.muc === 'biet') return r('c', j ? rut(j.lyDo) : '', i); return r(j.muc === 'gap' ? 'a' : 'b', la('leader') ? tt.hv || tt.nhieu ? rut(j.lyDo) : `Chờ ${ngan(j.ai)}` : rut(j.lyDo), [...V.keys()].indexOf(h.id), { hoan: j.muc === 'gap' ? '' : j.hoan, nhieu: js.filter((x) => x.muc === j.muc).length }); } };
  }
  const LOC = {
    sos: ['SOS', (h) => DL.sos(h).muc > 0], trong: ['Ô điểm trống', (h) => DL.oTrong(L, luotDang().ma).some((x) => x.hv === h.id)], thi: ['Thi trong 30 ngày', (h) => h.thi.tt === 'da-chot' && DL.conNgay(h.thi.ngay) >= 0 && DL.conNgay(h.thi.ngay) <= 30],
    'lau-ph': ['Quá 30 ngày chưa trao đổi', (h) => { const c = DL.lanCuoiPh(h); return h.tt === 'hoc' && (!c || DL.ngayTu(c.ngay) > 30); }], chuyen: ['Chuyển vào, chuyển đi', (h) => !!(h.chuyenDi || h.chuyenTu && !h.chuyenTu.daDoc)], case: ['Có Case', (h) => DL.caseCua(h).some((c) => c.tt === 'mo')],
    'qua-han': ['Quá hạn', (h) => viecHv(h).some((j) => j.han && j.han < NAY)], duoi: ['Overall dưới kỳ vọng', (h) => DL.dat(h, luotDang().ma, 'O') === false],
  };
  const locKy = (k) => [`${k === 'O' ? 'Overall' : DL.tenKy(k, L)} dưới kỳ vọng`, (h) => datTl(h, luotDang().ma, k) === false];
  const locDang = () => tt.tab === 'phan-tich' ? null : kyPt() ? locKy(kyPt()) : LOC[tt.xem] || null;

  /* Thứ tự đứng yên trong một lượt làm: xong thì hiện ✓ tại chỗ, không nhảy dòng. */
  function dungDs() {
    const c = chiaNhom(), tatCa = DL.hvLop(L), hs = la('tvv') && !tt.tat && !(tt.hv && DL.hv(+tt.hv)?.tvv !== toi().id) ? tatCa.filter((h) => h.tvv === toi().id) : tatCa;
    const key = [L.id, tt.vai, tt.mat, tt.tab, hs.length, tt.nhap ? `n${tt.l}` : '', tt.tab === 'phan-tich' ? `${tt.xem}${tt.l}` : ''].join('|');
    const nay = new Map(hs.map((h, i) => [h.id, { h, ...c.cua(h, i) }]));
    if (!dong || dong.key !== key || !c.lam || hs.some((h) => !dong.n.has(h.id))) { const s = [...nay.values()].sort((a, b) => a.u - b.u); dong = { key, thu: s.map((x) => x.h.id), n: new Map(s.map((x) => [x.h.id, x.n])) }; }
    const q = DL.khong(tt.loc || ''), f = locDang(), ds = { a: [], b: [], c: [] };
    for (const id of dong.thu) { const x = nay.get(id); if (!x) continue; const cu = dong.n.get(id), het = c.lam && cu === 'a' && x.n !== 'a', xong = het && !x.hoan, hoan = het && x.hoan; if (q && !DL.khong(x.h.ten).includes(q) || f && !f[1](x.h)) continue; ds[het ? 'a' : x.n === 'a' ? 'a' : cu].push({ ...x, xong, hoan, moiLen: cu !== 'a' && x.n === 'a' }); }
    ds.a.sort((a, b) => a.moiLen - b.moiLen);
    return { nhom: ['a', 'b', 'c'].map((n, i) => ({ n, ten: c.ten[i], ds: ds[n], lam: c.lam && n === 'a' })).filter((g) => g.ds.length), an: tatCa.length - hs.length, phang: [...ds.a, ...ds.b, ...ds.c] };
  }
  function keTiep(id) { const D = dungDs(), p = D.phang, i = p.findIndex((x) => x.h.id === +id), x = chiaNhom().lam ? [...p.slice(i + 1), ...p.slice(0, Math.max(i, 0))].find((y) => y.n === 'a') : p[i + 1]; return x ? x.h.id : null; }
  /* Lưu một việc rồi: HV còn việc gấp thì ở lại, hết thì sang HV kế; hết cả danh sách thì về cả lớp. */
  /* Hoàn tác đưa về đúng HV, đúng ô đang mở và trả lại chữ, ô tích, ô chọn lúc bấm lưu. */
  const chupO = () => ({ con: oCuoi, di: { trang: 'lop', pa: 'lop-b', lop: L.id, tab: KHUNG.tt.tab || null, xem: KHUNG.tt.xem || null, hv: KHUNG.tt.hv || null, v: KHUNG.tt.v || null, p: KHUNG.tt.p || null, nhieu: KHUNG.tt.nhieu || null }, chon: [...chonNhieu], motTu, o: [...document.querySelectorAll('.lb-pane :is(input, select, textarea)[id]')].map((x) => [x.id, x.value, x.checked, nhap[x.id]]) });
  function traO(c) {
    for (const x of c.o) if (x[3] !== undefined) nhap[x[0]] = x[3]; chonNhieu = new Set(c.chon); motTu = c.motTu; KHUNG.di(c.di); KHUNG.ve();
    for (const [id, v, tich] of c.o) { const x = o1(`#${CSS.escape(id)}`); if (x) { if (x.type === 'checkbox') x.checked = tich; else x.value = v; } }
    const x = c.o.some((y) => y[0] === c.con) && o1(`#${CSS.escape(c.con)}`); if (x) { x.focus({ preventScroll: true }); x.setSelectionRange?.(x.value.length, x.value.length); }
  }
  const nutHt = () => [...document.querySelectorAll('.k-toast button')].at(-1);
  const xoaNhap = (dau) => { for (const k in nhap) if (k.startsWith(dau)) delete nhap[k]; };
  function luu(h, fn, chu, o = {}) {
    const id = h.id ?? h, c = chupO(); xoaNhap(`g${id}-`);
    KHUNG.doi(fn, `${goiTen(DL.hv(id))}: ${chu}`); tinhViec();
    const conViec = !o.sang && dungDs().phang.some((x) => x.h.id === +id && !x.xong && x.n === 'a');
    const ke = conViec ? +id : keTiep(id); gocNhom = ke ? 1 : 0; veChu = !!o.chu;
    const ht = nutHt(); KHUNG.di({ hv: ke, v: null, ...(o.di || {}) }); ht?.addEventListener('click', () => traO(c));
  }
  /* Lưu từ hộp nhỏ: Hoàn tác giữ chữ đã gõ cho lần mở hộp sau. */
  function luuHop(dau, fn, chu, veDau, sau) {
    const cho = { trang: 'lop', pa: 'lop-b', lop: L.id, tab: KHUNG.tt.tab || null, hv: KHUNG.tt.hv || null }, g = Object.entries(nhap).filter(([k]) => k.startsWith(dau)); xoaNhap(dau); KHUNG.dongHop(); KHUNG.doi(fn, chu); const ht = nutHt(); if (sau) KHUNG.di(sau);
    ht?.addEventListener('click', () => { Object.assign(nhap, Object.fromEntries(g)); KHUNG.di({ ...cho, ...veDau }); });
  }

  /* ---------- mảnh nhỏ ---------- */
  const go = (id, goiY, md = '', o = {}) => `<textarea class="o" id="${id}" data-go="nhap" rows="${o.dong || 2}" placeholder="${e(goiY)}" aria-label="${e(o.ten || goiY)}">${e(nhap[id] ?? md)}</textarea>`;
  const oChu = (id, goiY, md = '', o = {}) => `<input class="o vua ${o.lop || ''}" id="${id}" data-go="nhap" value="${e(nhap[id] ?? md)}" placeholder="${e(goiY)}" aria-label="${e(o.ten || goiY)}" autocomplete="off">`;
  const doc = (id) => (o1(`#${CSS.escape(id)}`)?.value ?? nhap[id] ?? '').trim();
  const docNgay = (s) => { const m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})$/.exec(String(s).trim()); if (!m) return null; const d = `${m[3].length === 2 ? `20${m[3]}` : m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`; return Number.isNaN(Date.parse(d)) ? null : d; };
  const sel = (id, ds, gt, ten) => B.chon(ds, nhap[id] ?? gt, { id, ten });
  const cuaSos = (h) => B.sos(DL.sos(h), h.id);
  const chuThi = (h) => { const t = h.thi; return t.tt === 'da-chot' ? `${B.ngay(t.ngay)}` : t.tt === 'cho-kq' ? 'Chờ KQ' : t.tt === 'co-kq' ? 'Có KQ' : t.tt === 'khong-thi' ? 'Không thi' : 'Chưa chốt'; };
  const oThi = (h) => { const t = h.thi, n = t.ngay ? DL.conNgay(t.ngay) : null; return t.tt === 'da-chot' ? `<span class="so${n <= 7 ? ' vang' : ''}">${B.ngay(t.ngay)}</span>` : `<span class="mo">${chuThi(h)}</span>`; };
  const oOverall = (h, l) => `${B.diem(DL.overall(h, l), { pt: !DL.laFt(L), dat: DL.dat(h, l, 'O') })}${DL.laFt(L) && !L.kt ? `<span class="mo so">/ ${so1(h.target.O)}</span>` : ''}`;
  const luatDiem = (k) => DL.laFt(L) ? '0–9, bước 0.5' : `0–${TONG[k]} câu`;
  const TONG = { L: 30, R: 30, W: 40, S: 20 };
  /* Ô nhập điểm; Enter, Tab sang ô trống kế, không vào ô đã có điểm. */
  const sosMoi = {}, moiSos = (h, l, k) => { const m = sosMoi[`${h.id}|${l}|${k}`]; return m && m === DL.sos(h).muc ? `<span class="lb-sosm" role="status">Thành SOS ${m}${DL.sos(h).tam ? ' tạm' : ''}</span>` : ''; };
  const oDiem = (h, l, k) => { const v = DL.oDiem(h, l, k), ft = DL.laFt(L), sai = nhap[`d${h.id}|${l}|${k}`]; return `<span class="lb-od"><input class="o o-diem" inputmode="decimal" data-lam="ghiDiem" data-arg="${h.id}|${l}|${k}" data-cot="${k}" ${sai ? 'aria-invalid="true" ' : ''}value="${sai ? e(sai) : v === 'huy' ? '' : v === null ? '' : ft ? so1(v) : v[0]}" placeholder="${v === 'huy' ? 'Huỷ' : k.length > 1 ? k : ''}" aria-label="${e(`${h.ten}, ${l} ${DL.tenKy(k, L)}`)}">${ft ? '' : `<span class="mo">/${TONG[k]}</span>`}${sai ? `<span class="lb-loi">${luatDiem(k)}</span>` : moiSos(h, l, k)}</span>`; };
  const oKy = (h, l, k) => {
    if (!h.diem[l]) return B.diem(null);
    const tr = (k === 'W' && DL.laFt(L) ? ['W1', 'W2'] : [k]).find((x) => DL.oDiem(h, l, x) === null);
    return tr && Q.diem.includes(tr) && h.tt === 'hoc' ? oDiem(h, l, tr) : ((m) => m ? `<span class="lb-od">${B.diem(DL.diemKy(h, l, k), { dat: mauKy(h, l, k) })}${m}</span>` : B.diem(DL.diemKy(h, l, k), { dat: mauKy(h, l, k) }))([k, 'W1', 'W2'].filter((x) => x[0] === k).map((x) => moiSos(h, l, x)).find(Boolean));
  };
  const phanHoi = (h) => { const c = DL.lanCuoiPh(h); return c ? `<span><span class="so${DL.ngayTu(c.ngay) > 30 ? ' vang' : ''}">${DL.ngayTu(c.ngay)} ngày</span> <span class="mo">${e(c.noiDung)}</span></span>` : '<span class="vang">Chưa lần nào</span>'; };

  /* ---------- đầu trang ---------- */
  function dauTrang() {
    const ls = DL.lops.filter((x) => !x.kt === !L.kt), i = ls.findIndex((x) => x.id === L.id), n = DL.hvLop(L).length;
    const vp = ls[(i + ls.length - 1) % ls.length], vs = ls[(i + 1) % ls.length];
    return `<header class="lb-dau" data-khu="dau-trang">${B.veLai('Học viên & Lớp')}<h1 class="lb-ma">${e(L.ma)}</h1>
      <span class="lb-tt">${n} HV · ${L.kt ? `Kết thúc ${B.ngay(L.ktNgay)}` : `tuần ${L.tuanThu}/${L.tongTuan}`}</span>
      <button type="button" class="nut tron vua" data-lam="gv" data-khu="phan-cong">GVCN ${e(DL.tenNguoi(L.gvcn))}${B.icon('xuong', 14)}</button>${la('cx') && !L.kt ? `<button type="button" class="nut vua" data-lam="gv">Xếp lịch ${L.xepLich ? e(ngan(L.xepLich)) : ''}${B.icon('xuong', 14)}</button>` : ''}
      ${Object.values(L.gv).some((g) => !g) ? B.chip('Thiếu GV', 'soon') : ''}
      <span class="day hang" style="gap:4px">${L.kt || la('cx') ? '' : B.nut('+ Task', { co: 'vua', lam: 'menuTask' })}${B.nut('', { icon: 'trai', loai: 'tron', co: 'vua', ten: `Lớp trước, ${vp.ma}`, mo: vp.ma, di: `lop=${vp.id}` })}${B.nut('', { icon: 'phai', loai: 'tron', co: 'vua', ten: `Lớp sau, ${vs.ma}`, mo: vs.ma, di: `lop=${vs.id}` })}${B.nut('', { icon: 'ba', loai: 'tron', co: 'vua', ten: 'Thao tác lớp', lam: 'menuLop' })}</span></header>`;
  }
  function dsTab() {
    const th = !DL.laFt(L), y = la('cx', 'gvbm') ? 0 : DL.hvLop(L).filter((h) => (!la('tvv') || h.tvv === toi().id) && (DL.viPhamCua(h).some((v) => v.tt === (la('tvv') ? 'bao-ph' : 'cho')) || !la('tvv') && DL.tinhHinhCua(h).some((x) => !x.traLoi))).length;
    if (L.kt) return [{ ma: 'tong-ket', ten: 'Tổng kết' }, ...(la('cx') ? [] : [{ ma: 'hoc-vien', ten: 'Điểm' }, { ma: 'phan-tich', ten: 'Phân tích' }]), ...(Q.thongTin || la('cx') ? [{ ma: 'thong-tin', ten: 'Thông tin' }] : [])];
    if (la('cx')) return [{ ma: 'hoc-vien', ten: 'Học viên' }, { ma: 'thong-tin', ten: 'Thông tin' }];
    return [{ ma: 'hoc-vien', ten: 'Học viên' }, ...(th ? [{ ma: 'cuoi-khoa', ten: 'Cuối khoá' }] : []), { ma: 'tren-lop', ten: 'Trên lớp' }, { ma: 'y-thuc', ten: 'Ý thức', so: y || undefined, loai: 'soon' }, ...(L.baoCao ? [{ ma: 'bao-cao', ten: 'Báo cáo PH' }] : []), { ma: 'phan-tich', ten: 'Phân tích' }, ...(Q.thongTin ? [{ ma: 'thong-tin', ten: 'Thông tin' }] : [])];
  }

  /* ---------- cột bên phải khi xem cả lớp ---------- */
  function cotLop() {
    const l = luotDang().ma, ft = DL.laFt(L), t = tt.tab, G = 'giua', tl = (k) => { const x = DL.tyLe(L, l, k); return x.tong ? x : null; };
    const loc1 = (k, chu, lop = '') => `<button type="button" class="lb-ty ${lop}" data-di="xem=${tt.xem === k ? '' : k}" aria-pressed="${tt.xem === k}">${chu}</button>`;
    const thap = DL.KY.map(tl).filter(Boolean).map((x) => x.dat / x.tong).sort((a, b) => a - b), oTy = (k) => { const x = tl(k); return x ? loc1(`ky:${k}`, `${x.dat}/${x.tong} đạt`, k !== 'O' && x.dat / x.tong === thap[0] && thap[0] < (thap[2] ?? 1) ? 'do' : '') : ''; };
    const dem = (k, chu = '') => { const n = DL.hvLop(L).filter((h) => (!la('tvv') || h.tvv === toi().id || tt.tat) && LOC[k][1](h)).length; return n ? loc1(k, `${n} ${chu || 'HV'}`) : ''; };
    if (t === 'hoc-vien') {
      if (tt.nhap && Q.diem.length) return DL.oNhap(L).map((k) => ({ ten: DL.tenKy(k, L), kieu: G, o: (h) => h.tt !== 'hoc' ? '<span class="mo">–</span>' : Q.diem.includes(k) ? oDiem(h, l, k) : B.diem(DL.oDiem(h, l, k)), lop: () => { const n = DL.hvLop(L).filter((h) => h.tt === 'hoc'); return `<span class="phu so">${n.filter((h) => h.diem[l]?.[k] != null).length}/${n.length}</span>`; } }));
      const diemCot = [...DL.KY.map((k) => ({ ten: DL.tenKy(k, L), kieu: G, o: (h) => oKy(h, l, k), lop: () => oTy(k) })), { ten: ft ? 'Overall' : l, phu: ft && !L.kt ? '/ Target' : '', kieu: G, o: (h) => oOverall(h, l), lop: () => oTy('O') }];
      const target = { ten: 'Target', kieu: G, o: (h) => `<span class="so">${ft ? so1(h.target.O) : e(h.target.chu)}</span>` }, thi = { ten: L.kt || !ft ? '' : 'Thi', kieu: G, o: oThi, lop: () => dem('thi', 'sắp thi') };
      if (la('cx')) return [{ ten: 'TVV', o: (h) => e(ngan(h.tvv)) }, ...(ft ? [thi] : []), { ten: 'Phụ huynh', rong: '1.6fr', o: (h) => h.lienHe.ten ? e(h.lienHe.ten) : '<span class="vang">Thiếu</span>' }, { ten: 'SĐT PH', rong: '1.2fr', o: (h) => h.lienHe.sdt ? `<span class="so">${e(h.lienHe.sdt)}</span>` : '<span class="vang">Thiếu số</span>' }];
      if (la('tvv')) return [{ ten: 'Trao đổi gần nhất', rong: '2.4fr', o: phanHoi, lop: () => dem('lau-ph', 'HV quá 30 ngày') }, { ten: 'Phụ huynh', rong: '1.3fr', o: (h) => h.lienHe.sdt ? `<span class="so">${e(h.lienHe.sdt)}</span>` : '<span class="vang">Thiếu số</span>' }, { ten: ft ? 'Overall' : l, phu: ft && !L.kt ? '/ Target' : '', kieu: G, o: (h) => oOverall(h, l) }, ...(ft ? [thi] : [target])];
      if (la('leader') && !L.kt) { const ben = (m) => (h) => { const js = viecHv(h).filter((j) => j.mat === m && j.muc !== 'biet'); const j = js[0]; return j ? `<span class="${j.muc === 'gap' ? 'vang' : 'mo'}">${e(j.viec)}</span>${j.han && j.han < NAY ? ` <span class="do so">trễ ${-DL.conNgay(j.han)} ngày</span>` : ''}` : '<span class="mo">–</span>'; }; const n = (m) => { const x = [...V.values()].flat().filter((j) => j.mat === m && j.han && j.han < NAY).length; return x ? `<span class="so do">${x} việc trễ</span>` : ''; };
        return [...(tt.mat !== 'kinh-doanh' ? [{ ten: 'Học thuật', rong: '2fr', o: ben('hoc-thuat'), lop: () => n('hoc-thuat') }] : []), ...(tt.mat !== 'hoc-thuat' ? [{ ten: 'Phối hợp PH', rong: '2fr', o: ben('kinh-doanh'), lop: () => n('kinh-doanh') }] : []), ...(tt.mat === 'hoc-thuat' ? diemCot : [{ ten: ft ? 'Overall' : l, phu: ft && !L.kt ? '/ Target' : '', kieu: G, o: (h) => oOverall(h, l), lop: () => oTy('O') }]), ...(tt.mat === 'hoc-thuat' || ft ? [] : [target]), ...(ft ? [thi] : [])]; }
      return [...(ft && !L.kt ? [] : [target]), ...diemCot, ...(L.kt ? [] : [{ ten: 'Case', kieu: G, o: (h) => { const c = DL.caseCua(h).filter((x) => x.tt === 'mo'); return c.length ? `<span class="so">${c.map((x) => x.ky).join(', ')}</span>` : '<span class="mo">–</span>'; }, lop: () => dem('case') }]), ...(ft && !L.kt ? [thi] : [])];
    }
    if (t === 'tren-lop') { const w = tuanDang(), sua = ghiTd; return kyTd().map((k) => { const o = (h) => { const v = doTd(h || L, w, k); return sua(k) && !h ? `<textarea class="lb-o vien" rows="2" data-lam="ghiTienDo" data-arg="0|${k}" aria-label="Cả lớp, ${DL.tenKy(k, L)}">${e(v?.chu || '')}</textarea>` : sua(k) ? `<input class="lb-o vien" data-lam="ghiTienDo" data-arg="${h ? h.id : 0}|${k}" data-cot="${k}" value="${e(v?.chu || '')}" title="${e(v?.chu || '')}" aria-label="${e(`${h ? h.ten : 'Cả lớp'}, ${DL.tenKy(k, L)}`)}">` : `<span title="${e(v?.chu || '')}">${v ? e(v.chu) : '<span class="mo">–</span>'}</span>`; }; return { ten: DL.tenKy(k, L), o, lop: () => o(null) }; }); }
    if (t === 'y-thuc') return [{ ten: 'Bậc', kieu: G, o: (h) => { const v = DL.viPhamCua(h).find((x) => x.bac); return v ? B.chip(v.bac, v.tt === 'bao-ph' ? 'soon' : '') : '<span class="mo">–</span>'; } }, { ten: 'Vi phạm gần nhất', rong: '2.4fr', o: (h) => { const v = DL.viPhamCua(h)[0]; return v ? `${e(v.ten)} <span class="mo so">${B.ngay(v.ngay)}</span>` : '<span class="mo">–</span>'; } }, { ten: 'Số lần', kieu: G, o: (h) => `<span class="so${DL.viPhamCua(h).length ? '' : ' mo'}">${DL.viPhamCua(h).length || '–'}</span>`, lop: () => `<b class="so">${hvThay().reduce((a, h) => a + DL.viPhamCua(h).length, 0)}</b>` }, { ten: 'PH hỏi', rong: '2fr', o: (h) => { const x = DL.tinhHinhCua(h)[0]; return x ? x.traLoi ? `<span class="mo">Đã trả lời ${B.ngay(x.traLoi.ngay)}</span>` : '<span class="vang">Chờ GVCN trả lời</span>' : '<span class="mo">–</span>'; }, lop: () => { const n = hvThay().filter((h) => DL.tinhHinhCua(h).some((x) => !x.traLoi)).length; return n ? `<b>${n} chờ trả lời</b>` : ''; } }];
    if (t === 'bao-cao') return L.baoCao.phans.map((p) => ({ ten: p === 'Chung' ? 'Chung' : p, phu: ngan(p === 'Chung' ? L.gvcn : L.gv[p]), kieu: G, o: (h) => !hocBc(h) ? '<span class="mo">–</span>' : `<button type="button" class="lb-pbc${phanCuaToi().includes(p) ? '' : ' mo'}" data-di="hv=${h.id}&p=${p}" aria-label="${e(`${h.ten}, ${p}`)}">${h.baoCao[p]?.khong ? 'Không' : h.baoCao[p]?.xong ? `<span class="xanh">${B.icon('tich', 16)}</span>` : h.baoCao[p] ? 'Nháp' : la('tvv') ? '–' : phanCuaToi().includes(p) ? 'Viết' : '–'}</button>`, lop: () => { const n = hsCua().filter(hocBc), x = n.filter((h) => bcXong(h, p)).length; return `<span class="so ${x === n.length ? 'xanh' : 'phu'}">${x}/${n.length}</span>`; } }));
    if (t === 'cuoi-khoa') { const F = 'Final', dat = (k) => { const x = DL.tyLe(L, F, k); return x.tong ? `<b class="so">${x.dat}/${x.tong} đạt</b>` : ''; }; return [...DL.KY.map((k) => ({ ten: k, kieu: G, o: (h) => { const v = DL.diemKy(h, F, k); return v ? B.diem(Math.round(v[0] / v[1] * 100), { pt: true, dat: v[0] / v[1] >= .7 }) : B.diem(null); }, lop: () => dat(k) })), { ten: 'Final', kieu: G, o: (h) => B.diem(DL.overall(h, F), { pt: true, dat: DL.dat(h, F, 'O') }), lop: () => dat('O') }, { ten: 'Bước tiếp', rong: '1.9fr', o: (h) => { const c = h.cuoiKhoa; return !Q.chot || c?.tt === 'chot' ? e(DL.BUOC_CUOI.find((x) => x.ma === c?.buoc)?.ten || '–') : B.chon([{ ma: '', ten: 'Chọn' }, ...DL.BUOC_CUOI], c?.buoc || DL.goiYCuoi(h) || '', { doi: 'ckBuoc', arg: h.id, ten: `Bước tiếp của ${h.ten}` }); } }, { ten: 'Lớp mới', rong: '1.9fr', o: (h) => { const c = h.cuoiKhoa, b = c?.buoc || DL.goiYCuoi(h); return !Q.chot || c?.tt === 'chot' ? e(c?.lopMoi || '–') : canLop(b) ? B.chon([{ ma: '', ten: 'Chọn lớp' }, ...lopChoBuoc(b)], c?.lopMoi || lopGoiY(b), { doi: 'ckLop', arg: h.id, ten: `Lớp mới của ${h.ten}` }) : '<span class="mo">–</span>'; } }, ...(Q.chot ? [{ ten: '', an: 'Chốt', kieu: 'phai', rong: '1.2fr', o: (h) => h.cuoiKhoa?.tt === 'chot' ? B.nut('Sửa', { co: 'nho', loai: 'tron', lam: 'ckHuy', arg: h.id }) : (h.cuoiKhoa?.buoc || DL.goiYCuoi(h)) === 'xem-lai' ? B.nut('Hẹn tuần', { co: 'nho', di: `hv=${h.id}&v=` }) : B.nut('Chốt', { co: 'nho', lam: 'ckChot', arg: h.id, tat: DL.goiYCuoi(h) === null }) }] : [])]; }
    if (t === 'thong-tin') { const o = (k, lay, r) => ({ kieu: 'lb-thut', ten: { ns: 'Ngày sinh', truong: 'Trường', sdt: 'SĐT HV', ph: 'Phụ huynh', sdtPh: 'SĐT PH' }[k], rong: r, o: (h) => Q.thongTin || la('cx') ? `<input class="lb-o" data-lam="suaTt" data-arg="${h.id}|${k}" data-cot="${k}" value="${e(lay(h))}" placeholder="Thiếu" aria-label="${e(`${h.ten}, ${k}`)}">` : e(lay(h) || '–'), lop: () => { const n = DL.hvLop(L).filter((h) => (!la('tvv') || h.tvv === toi().id || tt.tat) && !lay(h)).length; return n ? `<span class="vang">${n} thiếu</span>` : ''; } }); return [o('ns', (h) => h.ns ? B.ngay(h.ns) : '', '1fr'), o('truong', (h) => h.truong, '1.5fr'), o('sdt', (h) => h.sdt, '1.2fr'), o('ph', (h) => h.lienHe.ten, '1.5fr'), o('sdtPh', (h) => h.lienHe.sdt, '1.2fr'), { ten: 'TVV', o: (h) => e(ngan(h.tvv)) }]; }
    if (t === 'phan-tich') { const k = kyPt() || kyYeu(l); return [...L.luots.filter((x) => x.tt === 'xong').flatMap((x) => [{ ten: x.ma, phu: x.tuan, kieu: G, bat: x.ma === l, o: (h) => k === 'O' ? B.diem(DL.overall(h, x.ma), { pt: !ft, dat: DL.dat(h, x.ma, 'O') }) : B.diem(DL.diemKy(h, x.ma, k), { dat: mauKy(h, x.ma, k) }), lop: () => { const y = DL.tyLe(L, x.ma, k); return y.tong ? `<span class="lb-cotty"><b class="so">${y.dat}/${y.tong}</b>${B.tien(y.dat, y.tong)}</span>` : ''; } }, ...(x.ma === l ? [{ ten: `Cần ${l}`, kieu: G, o: (h) => `<span class="mo so">${ft ? so1(DL.kyVong(h, l, k)) : '70%'}</span>` }] : [])]), { ten: 'Case', kieu: G, o: (h) => DL.caseCua(h).some((c) => c.tt === 'mo' && (k === 'O' || c.ky === k)) ? 'Có' : mauKy(h, l, k) === false && k !== 'O' && Q.caseKy.includes(k) ? B.nut('+ Case', { co: 'nho', di: `tab=&xem=&hv=${h.id}&v=moi-case-${k}` }) : '<span class="mo">–</span>' }]; }
    if (t === 'tong-ket' && la('cx')) return [{ ten: 'TVV', o: (h) => e(ngan(h.tvv)) }, { ten: 'Bước tiếp', rong: '2fr', o: (h) => e(huong(h).replace(`, ${lopSau(h)}`, '')) }, { ten: 'Lớp mới', rong: '1.4fr', o: (h) => e(lopSau(h) || '–') }];
    if (t === 'tong-ket' && ft) { const kq = (h, k) => h.thi.kq ? `<span class="so">${so1(h.thi.kq[k])}</span>` : '<span class="mo">–</span>', dv = (h) => h.dauVao?.O ?? 4.5; return [{ ten: 'Đầu vào', kieu: G, o: (h) => `<span class="so mo">${so1(dv(h))}</span>` }, ...DL.KY.map((k) => ({ ten: k, kieu: G, o: (h) => kq(h, k), lop: () => { const x = DL.hvLop(L).filter((h) => h.thi.kq); return `<span class="so mo">TB ${(x.reduce((a, h) => a + h.thi.kq[k], 0) / x.length).toFixed(1)}</span>`; } })), { ten: 'Overall', kieu: G, o: (h) => h.thi.kq ? B.diem(h.thi.kq.O, { dat: h.thi.kq.O >= h.target.O }) : '<span class="mo">Không thi</span>', lop: () => { const x = DL.hvLop(L).filter((h) => h.thi.kq); return `<b class="so">${x.filter((h) => h.thi.kq.O >= h.target.O).length}/${x.length} đạt</b>`; } }, { ten: 'Target', kieu: G, o: (h) => `<span class="so">${so1(h.target.O)}</span>` }, { ten: 'Tăng', kieu: G, o: (h) => h.thi.kq ? `<span class="so">+${(h.thi.kq.O - dv(h)).toFixed(1)}</span>` : '<span class="mo">–</span>' }]; }
    return [{ ten: 'Progress', kieu: G, o: (h) => B.diem(DL.overall(h, 'Progress'), { pt: true }) }, ...DL.KY.map((k) => ({ ten: k, kieu: G, o: (h) => { const v = DL.diemKy(h, 'Final', k); return v ? B.diem(Math.round(v[0] / v[1] * 100), { pt: true, dat: v[0] / v[1] >= .7 }) : '–'; }, lop: () => { const x = DL.tyLe(L, 'Final', k); return `<span class="so mo">${x.dat}/${x.tong} đạt</span>`; } })), { ten: 'Final', kieu: G, o: (h) => B.diem(DL.overall(h, 'Final'), { pt: true, dat: DL.dat(h, 'Final', 'O') }), lop: () => { const x = DL.tyLe(L, 'Final', 'O'); return `<b class="so">${x.dat}/${x.tong} đạt</b>`; } }, { ten: 'Lớp mới', rong: '1.4fr', o: (h) => e(h.cuoiKhoa?.lopMoi || '–') }];
  }
  /* Tiến độ (N263): lớp FT ghi riêng W1, W2, lớp thường một W; ai dạy cột nào ghi cột đó. Dòng cũ còn ghi chung W thì đọc ở W2. */
  const kyTd = () => DL.oNhap(L), ghiTd = (k) => Q.ht || la('gvbm') && DL.dsPhanGv(L, toi().id).includes(k);
  const doTd = (o, w, k) => { const x = o.tienDo?.[w]; return x && (k === 'W2' && !('W2' in x) ? x.W : x[k]); };
  const tuanDang = () => tt.w && /^\d{4}-/.test(tt.w) ? tt.w : DL.thuHaiNay;
  const canLop = (b) => ['len-lop', 'len-ft', 'hoc-lai'].includes(b);
  const lopChoBuoc = (b) => { const ct = b === 'len-ft' ? 'FT' : b === 'hoc-lai' ? L.ct : { BE: 'ELE', ELE: 'FOU', FOU: 'FT' }[L.ct]; return DL.lops.filter((x) => !x.kt && x.ct === ct && x.id !== L.id).map((x) => ({ ma: x.ma, ten: x.ma })); };
  const lopGoiY = (b) => canLop(b) ? lopChoBuoc(b).find((x) => x.ma.startsWith(L.cn))?.ma || '' : '';

  const hvThay = () => DL.hvLop(L).filter((h) => !la('tvv') || h.tvv === toi().id || tt.tat);   // HV đang hiện ở danh sách
  /* Dải trên cùng bên phải khi xem cả lớp: chọn lượt / tuần + một câu tóm tắt + nút của tab. */
  function daiLop() {
    const t = tt.tab, l = luotDang(), xong = L.luots.filter((x) => x.tt === 'xong'), lc = (k, chu, n) => n ? B.loc(chu, tt.xem === k, { so: n, di: `xem=${tt.xem === k ? '' : k}` }) : '';
    const hs = DL.hvLop(L), n = (k) => hs.filter((h) => (!la('tvv') || h.tvv === toi().id || tt.tat) && LOC[k][1](h)).length;
    if (t === 'hoc-vien') { const cl = tt.nhap ? L.luots.filter((x) => x.tt === 'xong' || x === DL.luotKe(L)) : xong; const tr = DL.oTrong(L, l.ma).filter((x) => Q.diem.includes(x.ky)).length;
      return la('cx') ? lc('thi', 'Thi trong 30 ngày', n('thi')) + lc('chuyen', 'Chuyển lớp', n('chuyen')) : `<span data-khu="diem-test" class="hang">${!cl.length ? '<span class="mo">Chưa có lượt Test</span>' : B.chon(cl.map((x) => ({ ma: x.ma, ten: `${x.ma} · ${x.tuan}` })), l.ma, { doi: 'luot', ten: 'Lượt Test' })}${Q.diem.length && cl.length ? tt.nhap ? B.nut('Xong', { loai: 'chinh', co: 'vua', di: 'nhap=' }) : B.nut('Nhập điểm', { co: 'vua', di: 'nhap=1&hv=&xem=' }) : ''}</span>${tt.nhap ? '' : `${lc('trong', 'Ô trống', tr)}${lc('sos', 'SOS', n('sos'))}${la('tvv') ? lc('lau-ph', 'Lâu chưa trao đổi', n('lau-ph')) + lc('thi', 'Sắp thi', n('thi')) : ''}${lc('qua-han', 'Quá hạn', n('qua-han'))}${lc('chuyen', 'Chuyển lớp', n('chuyen'))}`}`; }
    if (t === 'tren-lop') { const ws = [-14, -7, 0].map((d) => DL.cong(DL.thuHaiNay, d)); return B.doan(ws.map((w) => ({ ma: w, ten: tuanChu(w), di: `w=${w === DL.thuHaiNay ? '' : w}` })), tuanDang()); }
    if (t === 'y-thuc') { const hs = hvThay(), vp = hs.flatMap((h) => DL.viPhamCua(h)), c = [[vp.filter((v) => v.tt === 'cho').length, 'chờ GVCN xử lý'], [vp.filter((v) => v.tt === 'bao-ph').length, 'chờ TVV báo PH'], [hs.flatMap((h) => DL.tinhHinhCua(h)).filter((x) => !x.traLoi).length, 'PH hỏi']].filter((x) => x[0]); return `<span class="h3">${c.map((x) => x.join(' ')).join(', ') || 'Không có việc chờ'}</span>`; }
    if (t === 'bao-cao') { const d = L.baoCao; return `<span class="h3">Đợt ${e(d.dot)}</span><span class="phu">Hạn ${B.ngay(d.han)}</span><span class="day hang">${la('tvv') ? '' : B.nut('Đặt nhanh', { co: 'vua', lam: 'datNhanh' })}${B.nut('Xuất', { co: 'vua', icon: 'tai', lam: 'xuatBc' })}</span>`; }
    if (t === 'cuoi-khoa') { const x = hs.filter(ckLoat), ch = hs.filter((h) => h.cuoiKhoa?.tt === 'chot').length; return `<span class="h3">${ch}/${hs.length} đã chốt</span>${Q.chot && x.length ? `<span class="day">${B.nut(`Chốt ${x.length} HV`, { loai: 'chinh', co: 'vua', lam: 'ckChotHet' })}</span>` : ''}`; }
    if (t === 'phan-tich' && !coDiem()) return '<span class="mo">Chưa có lượt Test</span>';
    if (t === 'phan-tich') { const k = kyPt() || kyYeu(l.ma); return `${B.doan(['O', ...DL.KY].map((x) => { const y = DL.tyLe(L, l.ma, x); return { ma: x, ten: `${x === 'O' ? 'Overall' : DL.tenKy(x, L)} ${y.dat}/${y.tong}`, di: `xem=ky:${x}` }; }), k)}<span class="day">${B.chon(xong.map((x) => ({ ma: x.ma, ten: x.ma })), l.ma, { doi: 'luot', ten: 'Lượt Test' })}</span>`; }
    if (t === 'thong-tin') return `<span class="h3">${hs.filter((h) => DL.thieu(h).length).length} HV thiếu thông tin</span>`;
    if (t === 'tong-ket' && la('cx')) { const m = hs.filter(lopSau).length; return `<span class="h2">${m}/${hs.length} HV có lớp mới</span>`; }
    if (t === 'tong-ket') { if (!DL.laFt(L)) { const x = DL.tyLe(L, 'Final', 'O'), c = (b) => hs.filter((h) => h.cuoiKhoa?.buoc === b).length; return `<span class="h2">${x.dat}/${x.tong} đạt Final</span><span class="phu" style="font-size:15px">${c('len-lop')} lên lớp, ${c('len-ft')} lên FT, ${c('hoc-lai')} học lại</span>`; } const x = hs.filter((h) => h.thi.kq), d = x.filter((h) => h.thi.kq.O >= h.target.O).length, tb = (f) => (x.reduce((a, h) => a + f(h), 0) / x.length).toFixed(1); return `<span class="h2">${d}/${x.length} đạt Target</span><span class="phu" style="font-size:15px">Overall trung bình ${tb((h) => h.thi.kq.O)}, tăng ${tb((h) => h.thi.kq.O - (h.dauVao?.O ?? 4.5))} so với đầu vào</span>`; }
    return '';
  }
  const ckLoat = (h) => ckSan(h) && (h.cuoiKhoa?.buoc || DL.goiYCuoi(h)) !== 'xem-lai';
  const ckSan = (h) => h.cuoiKhoa?.tt !== 'chot' && DL.goiYCuoi(h) !== null && ((b) => !canLop(b) || !!(h.cuoiKhoa?.lopMoi || lopGoiY(b)))(h.cuoiKhoa?.buoc || DL.goiYCuoi(h));

  /* ---------- danh sách trái (kèm cột phải khi xem cả lớp) ---------- */
  function danhSach(D, cot) {
    const kh = { 'phan-tich': 'phan-tich', 'tren-lop': 'tien-do', 'y-thuc': 'y-thuc', 'bao-cao': 'bao-cao', 'cuoi-khoa': 'cuoi-khoa', 'tong-ket': 'tong-ket' }[tt.tab] || 'bang';
    const oPhai = (f) => cot ? cot.map((c) => `<div class="lb-c ${c.kieu || ''}${c.bat ? ' bat' : ''}">${f(c) ?? ''}</div>`).join('') : '';
    const sd = tt.hv, f = locDang();
    const hang = (x) => { const h = x.h, chon = sd === h.id, ch = tt.nhieu; return `<div class="lb-dong${x.d2 || x.xong ? '' : ' gon'}${x.xong ? ' xong' : ''}${x.mo ? ' lb-mo' : ''}"${chon ? ' data-chon' : ''}>
      <div class="lb-ten" role="option" tabindex="${chon ? 0 : -1}" aria-selected="${ch ? chonNhieu.has(h.id) : chon}" data-muc="${h.id}" ${ch ? `data-lam="tichHv" data-arg="${h.id}"` : `data-di="hv=${h.id}&v="`}>
        ${ch ? `<span class="lb-tich${chonNhieu.has(h.id) ? ' bat' : ''}">${chonNhieu.has(h.id) ? B.icon('tich', 14) : ''}</span>` : ''}
        <span class="lb-t1"><b class="mot-dong">${e(h.ten)}</b><span class="lb-d2 mot-dong" data-tai="${h.id}">${x.xong ? `<span class="xanh hang" style="gap:4px">${B.icon('tich', 14)}${e(tt.tab === 'cuoi-khoa' ? x.d2 : 'Xong')}</span>` : x.hoan ? `<span class="vang">${e(x.hoan)}</span>` : `${e(x.d2 || '')}${x.nhieu > 1 ? `\u00a0<span class="mo">+${x.nhieu - 1}</span>` : ''}`}</span></span>
        ${x.tich && !x.xong ? `<span class="xanh">${B.icon('tich', 16)}</span>` : ''}${L.kt || la('cx') ? '' : cuaSos(h).replace('<button', '<button tabindex="-1"')}</div>${oPhai((c) => c.o(h))}</div>`; };
    return `<div class="lb-ds" role="listbox" aria-label="Học viên" data-cuon="ds" data-ds="chon" ${cot ? `data-khu="${kh}"` : ''}>
      ${tt.nhieu ? '' : `<div class="lb-dong ca-lop"><div class="lb-ten" role="option" tabindex="${sd ? -1 : 0}" aria-selected="${!sd}" data-muc="0" data-di="hv=&v="><b>Cả lớp</b></div>${oPhai((c) => c.lop?.())}</div>`}
      ${D.nhom.map((g) => `<section${g.n === 'a' && ['hoc-vien'].includes(tt.tab) ? ' data-khu="can-chu-y"' : ''}><div class="lb-nhom"${g.n === 'a' && tt.tab === 'hoc-vien' && !tt.nhap ? ' data-doi-luat="B3"' : ''}><span>${e(g.ten)} <span class="so">${g.ds.length}</span></span>${g.lam && g.ds.some((x) => x.xong || x.hoan) ? `<span class="so">${[[g.ds.filter((x) => x.xong).length, 'xong', 'xanh'], [g.ds.filter((x) => x.hoan).length, la('leader') ? 'đã nhắc' : 'còn chờ', 'vang']].filter((x) => x[0]).map(([n, t, m]) => `<span class="${m}">${n} ${t}</span>`).join(' · ')}</span>` : ''}</div>${g.ds.map(hang).join('')}</section>`).join('') || `<div class="lb-khong">${f || tt.loc ? 'Không có HV nào' : DL.hvLop(L).length ? 'Không có HV của bạn' : 'Lớp chưa có HV'}</div>`}
      ${la('tvv') && (D.an || tt.tat) ? `<div class="lb-nhom" data-doi-luat="B2"><button type="button" class="link" data-di="tat=${tt.tat ? '' : 1}">${tt.tat ? 'Chỉ HV của tôi' : `${D.an} HV của TVV khác`}</button></div>` : ''}</div>`;
  }
  function dauDs(D) {
    const f = locDang(), n = D.phang.length;
    return `<div class="lb-tim">${B.oTim(tt.loc, { id: 'lb-tim' })}</div><div class="lb-dem">${tt.nhieu ? `<b>${chonNhieu.size} đã chọn</b>${B.nut('Tất cả', { co: 'nho', loai: 'tron', lam: 'tichHet' })}<span class="day">${B.nut('Thôi', { co: 'nho', loai: 'tron', lam: 'thoiNhieu' })}</span>` : `<span class="mot-dong">${f && (tt.hv || tt.nhieu || !['sos', 'trong', 'qua-han', 'chuyen', 'lau-ph', 'thi', 'case'].includes(tt.xem) && !kyPt()) ? `<button type="button" class="chip doing" data-di="xem=" aria-label="Bỏ lọc ${e(f[0])}">${e(f[0])} ${B.icon('sai', 12)}</button> ` : ''}<span class="so">${n} HV</span></span>${Q.chuyen && !L.kt ? `<span class="day">${B.nut('Chọn nhiều', { co: 'nho', loai: 'tron', di: 'nhieu=1&hv=&nhap=' })}</span>` : ''}`}</div>`;
  }
  /* ---------- chỗ làm của một HV ---------- */
  const ngayMai = DL.cong(NAY, 1), tuanSau = [3, 7, 10, 14, 21].map((n) => { const d = DL.cong(NAY, n); return { ma: d, ten: B.ngay(d) }; });
  const ky2 = (ds) => ds.map((k) => ({ ma: k, ten: k === 'O' ? 'Overall' : DL.tenKy(k, L) }));
  const caseMo = (h) => DL.caseCua(h).filter((c) => c.tt === 'mo');
  const nutLuu = (chu, lam, arg, o = {}) => B.nut(chu, { loai: 'chinh', lam, arg, ...o });
  const tamKq = (h) => { const l = DL.luotCuaHv(h); if (!l) return ''; const ov = DL.overall(h, l), y = DL.duoi(h, l).map((k) => DL.tenKy(k, L)); return `${l}: ${ov === null ? 'chưa đủ điểm' : DL.laFt(L) ? `Overall ${so1(ov)}, Target ${so1(h.target.O)}` : `${ov}%, cần 70%`}${y.length ? `. Còn yếu ${y.join(', ')}` : ''}`; };
  /* TVV: những điều phải nói trong một cuộc gọi, bằng lời thường. */
  function dieuNoi(h) {
    const r = [];
    if (h.thi.tt === 'da-chot' && DL.conNgay(h.thi.ngay) >= 0 && DL.conNgay(h.thi.ngay) <= 7) r.push([`Thi thật ${DL.chuNgay(h.thi.ngay)}, ${B.ngay(h.thi.ngay)}`, h.thi.ghiChu, 'thi']);
    for (const t of DL.tinhHinhCua(h)) if (t.traLoi && !t.daBao) r.push([t.hoi ? 'Trả lời câu PH đã hỏi' : 'Tình hình học tập', t.traLoi.chu, `th${t.id}`]);
    for (const v of DL.viPhamCua(h)) if (v.tt === 'bao-ph') r.push([`Vi phạm ngày ${B.ngay(v.ngay)}: ${thuong(v.ten)} (${v.bac})`, v.moTa, `vp${v.id}`]);
    const s = DL.sos(h), b = h.buoc?.ds.find((x) => x.ma === 'ph'); if (s.muc && b?.chon && !b.xong) r.push([`Kết quả ${s.luot} dưới kỳ vọng: ${s.ky.map((k) => DL.tenKy(k, L)).join(', ')}`, [h.buoc.ds[0].xong ? `GVCN đã nói chuyện với HV ngày ${B.ngay(h.buoc.ds[0].xong)}` : '', DL.paMo(h).length ? `Đang làm: ${[...new Set(DL.paMo(h).map((p) => p.han < NAY ? `${p.loai} (chưa có kết quả)` : p.loai))].join(', ')}` : ''].filter(Boolean).join('. '), 'sos']);
    if (h._conKq || DL.viecCua(h).some((x) => x.ma === 'bao-kq')) r.push([tamKq(h), '', 'kq']);
    if (!r.length) r.push([tamKq(h) || 'Hỏi thăm việc học ở nhà', '', 'chung']); return r;
  }
  const vien = (h) => { const js = viecHv(h); if (!la('tvv') && !(la('leader') && tt.mat === 'kinh-doanh')) return js; const g = js.filter((j) => GOI.includes(j.ma)); if (g.length < 1) return js; return [{ ...g[0], k: 'goi', ma: 'goi', viec: 'Trao đổi với PH', gop: g }, ...js.filter((j) => !GOI.includes(j.ma))].sort((a, b) => (a.muc === 'gap' ? 0 : 1) - (b.muc === 'gap' ? 0 : 1)); };
  const lamDuoc = (j) => !(la('leader') && j.ai !== toi().id && !['duyet-buoc', 'sos-hop'].includes(j.ma));
  const caseForm = (h, k, i) => `<div class="lb-cf"><b>${e(DL.tenKy(k, L))}</b>${oChu(`g${h.id}-ct${k}`, 'Vấn đề', '', { ten: `Vấn đề ${DL.tenKy(k, L)}` })}${sel(`g${h.id}-pl${k}`, [{ ma: '', ten: 'Chọn PA' }, ...DL.LOAI_PA.map((x) => ({ ma: x, ten: x }))], nhap[`g${h.id}-pl${k}`] || '', `PA ${k}`)}${sel(`g${h.id}-ph${k}`, tuanSau, DL.cong(NAY, 14), 'Hạn')}</div>`;

  let paMoO = 0;
  const F = {
    pa: (h, j) => { const c = DL.caseCua(h).find((x) => x.pas.some((p) => p.id === j.pa)); paMoO = j.pa; return `<p>${e(c.moTa)}</p>${go(`g${h.id}-pa${j.pa}`, 'Kết quả ra sao')}<div class="lb-nut">${B.nut('Có tiến bộ', { lam: 'xongPa', arg: `${h.id}|${j.pa}|Có tiến bộ` })}${B.nut('Chưa tiến bộ', { lam: 'xongPa', arg: `${h.id}|${j.pa}|Chưa tiến bộ` })}${B.nut('Gia hạn 1 tuần', { lam: 'hanPa', arg: `${h.id}|${j.pa}` })}</div>`; },
    'chon-buoc': (h) => { const s = DL.sos(h), gan = h.thi.ngay && DL.conNgay(h.thi.ngay) <= 21, thieu = s.ky.filter((k) => !caseMo(h).some((c) => c.ky === k) && Q.caseKy.includes(k)); return `<p>${s.luot} dưới kỳ vọng ở ${s.ky.map((k) => DL.tenKy(k, L)).join(', ')}</p>
      <div class="lb-buoc" data-khu="sos">${DL.BUOC_SOS.map((b) => `<label class="tich"><input type="checkbox" id="g${h.id}-b${b.ma}" ${b.ma === 'hop' && gan ? '' : 'checked'}><span>${e(b.ten)}</span><span class="day phu">${e(b.ai)}</span></label>`).join('')}<div class="ly-do">${oChu(`g${h.id}-ly`, 'Lý do bỏ bước', gan ? 'Thi trong 21 ngày' : '')}</div></div>
      ${thieu.length ? `<div class="lb-cfs"><span class="h3">Case và PA</span>${thieu.map((k) => caseForm(h, k)).join('')}</div>` : ''}<div class="lb-nut">${nutLuu('Lưu, HV tiếp', 'chonBuoc', h.id)}</div>`; },
    'thi-hv': (h, j) => `<p>${e(tamKq(h))}${h.thi.ghiChu ? `. ${e(h.thi.ghiChu)}` : ''}</p><div class="lb-nut">${nutLuu('Đã dặn HV', 'danThi', h.id)}</div>`,
    'tra-loi': (h, j) => { const t = DL.tinhHinhs.find((x) => x.id === j.th); return `<blockquote>${e(t.hoi)}<span class="phu">${e(ngan(t.ai))}, ${B.ngay(t.ngay)}</span></blockquote>${go(`g${h.id}-tl${t.id}`, 'Trả lời để TVV báo PH', '', { dong: 3 })}<div class="lb-nut">${nutLuu('Gửi TVV', 'traLoi', `${h.id}|${t.id}`)}</div>`; },
    'xu-ly': (h, j) => { const v = DL.viPhams.find((x) => x.id === j.vp), k = DL.bacKe(h); return `<p>${e(v.moTa || v.nhom)}<span class="phu"> ${e(ngan(v.ai))} ghi ${B.ngay(v.ngay)}</span></p><div class="lb-nut">${sel(`g${h.id}-bac${v.id}`, DL.BAC.map((x) => ({ ma: x, ten: `${x} · ${/^WL/.test(x) ? 'thư cảnh báo' : /M$/.test(x) ? 'báo PH, meeting' : 'báo PH'}` })), k, 'Bậc')}${nutLuu('Xử lý', 'xuLy', `${h.id}|${v.id}|${k}`)}${B.nut('Chỉ ghi nhận', { lam: 'ghiNhan', arg: `${h.id}|${v.id}` })}</div>`; },
    'nhap-diem': (h, j) => { const ds = viecHv(h).filter((x) => x.ma === 'nhap-diem'); return `<div class="lb-nut">${ds.map((x) => `<label class="hang"><span>${e(DL.tenKy(x.ky, L))}</span>${Q.diem.includes(x.ky) ? oDiem(h, x.luot, x.ky) : `<span class="mo">chờ ${e(ngan(x.ai))}</span>`}<span class="mo">cần ${DL.laFt(L) ? so1(DL.kyVong(h, x.luot, x.ky[0])) : '70%'}</span></label>`).join('')}</div>`; },
    'them-pa': (h) => { const s = DL.sos(h), mo = caseMo(h), thieu = s.ky.filter((k) => !mo.some((c) => c.ky === k)); return `<div class="lb-cfs">${mo.filter((c) => !c.pas.some((p) => p.tt === 'dang')).map((c) => `<div class="lb-cf co"><b>${e(DL.tenKy(c.ky, L))}</b><span class="mot-dong">${e(c.moTa)}</span>${sel(`g${h.id}-pl${c.ky}`, [{ ma: '', ten: 'Chọn PA' }, ...DL.LOAI_PA.map((x) => ({ ma: x, ten: x }))], '', `PA ${c.ky}`)}${sel(`g${h.id}-ph${c.ky}`, tuanSau, DL.cong(NAY, 14), 'Hạn')}</div>`).join('')}${thieu.filter((k) => Q.caseKy.includes(k)).map((k) => caseForm(h, k)).join('')}</div><div class="lb-nut">${nutLuu('Lưu, HV tiếp', 'luuCase', h.id)}</div>`; },
    'moi-case': (h, j) => { const k = Q.caseKy.includes(j.ky) ? j.ky : DL.duoi(h).find((x) => Q.caseKy.includes(x)) || Q.caseKy[0]; return `<div class="lb-hai">${B.nhan('Kỹ năng', sel(`g${h.id}-ck${j.ky || ''}`, ky2(Q.caseKy), k, 'Kỹ năng'))}${B.nhan('PA', sel(`g${h.id}-pl`, [{ ma: '', ten: 'Chưa có' }, ...DL.LOAI_PA.map((x) => ({ ma: x, ten: x }))], '', 'PA'))}${B.nhan('Hạn', sel(`g${h.id}-ph`, tuanSau, DL.cong(NAY, 14), 'Hạn'))}</div>${go(`g${h.id}-ct`, 'Vấn đề', '', { ten: 'Vấn đề' })}<div class="lb-nut">${nutLuu('Lưu', 'moiCase', `${h.id}|${j.ky || ''}`)}${B.nut('Thôi', { loai: 'tron', di: 'v=' })}</div>`; },
    'moi-vp': (h) => `${oChu(`g${h.id}-vm`, 'Mô tả')}<div class="lb-vpn">${DL.NHOM_VP.filter((n) => n.goiY.length).map((n) => `<div><span class="phu">${e(n.ten)}</span>${n.goiY.map((g) => `<button type="button" class="loc" data-lam="moiVp" data-arg="${h.id}|${e(n.ten)}|${e(g)}">${e(g)}</button>`).join('')}</div>`).join('')}</div><div class="lb-nut">${B.nut('Vi phạm khác', { lam: 'moiVp', arg: `${h.id}|Khác|` })}${B.nut('Thôi', { loai: 'tron', di: 'v=' })}</div>`,
    'sos-hv': (h) => `${go(`g${h.id}-mh`, 'HV nói gì, thống nhất gì')}<div class="lb-nut">${nutLuu('Đã meeting', 'xongBuoc', `${h.id}|hv`)}</div>`,
    'sos-hop': (h) => `${go(`g${h.id}-mp`, 'Kết quả họp', '', { dong: 3 })}<div class="lb-nut">${nutLuu('Ghi kết quả', 'xongBuoc', `${h.id}|hop`)}</div>`,
    'duyet-buoc': (h) => { const b = h.buoc.ds.filter((x) => !x.chon); return `<p>GVCN bỏ ${e(b.map((x) => DL.BUOC_SOS.find((y) => y.ma === x.ma).ten).join(', '))}. Lý do: ${e(b[0]?.lyDo || '')}</p><div class="lb-nut">${nutLuu('Duyệt', 'duyet', h.id)}${B.nut('Trả lại', { lam: 'traBuoc', arg: h.id })}</div>`; },
    'ban-giao': (h) => `<blockquote>${e(h.chuyenTu.chu)}<span class="phu">${e(h.chuyenTu.ma)}, vào lớp ${B.ngay(h.chuyenTu.ngay)}</span></blockquote><div class="lb-nut">${nutLuu('Đã đọc', 'docBg', h.id)}</div>`,
    'nhac-gv': (h, j) => { const t = DL.tinhHinhs.find((x) => x.id === j.th); return `<blockquote>${e(t.hoi)}<span class="phu">Gửi ${e(ngan(t.toi))} ngày ${B.ngay(t.ngay)}</span></blockquote><div class="lb-nut">${nutLuu(`Nhắc ${ngan(t.toi)}`, 'nhac', `${h.id}|${j.k}|${t.toi}|Trả lời tình hình`)}</div>`; },
    bao: (h) => `${go(`g${h.id}-bao`, `${goiTen(h)} đang học thế nào`, '', { dong: 3 })}<div class="lb-nut">${nutLuu(`Gửi ${ngan(h.tvv)}`, 'baoTvv', h.id)}${B.nut('Thôi', { loai: 'tron', di: 'v=' })}</div>`,
    hoi: (h) => `${go(`g${h.id}-hoi`, 'PH muốn biết gì', '', { dong: 3 })}<div class="lb-nut">${nutLuu(`Gửi ${ngan(L.gvcn)}`, 'hoi', h.id)}${B.nut('Thôi', { loai: 'tron', di: 'v=' })}</div>`,
    thieu: (h) => `<div class="lb-hai">${!h.lienHe.sdt ? B.nhan('Phụ huynh', oChu(`g${h.id}-tn`, 'Tên', h.lienHe.ten)) + B.nhan('SĐT PH', oChu(`g${h.id}-ts`, '09…')) : ''}${!h.ns ? B.nhan('Ngày sinh', oChu(`g${h.id}-tb`, 'dd/mm/yy')) : ''}${!h.truong ? B.nhan('Trường', oChu(`g${h.id}-tt`, 'Trường')) : ''}</div><div class="lb-nut">${nutLuu('Lưu, HV tiếp', 'boSung', h.id)}</div>`,
    'kq-thi': (h) => `<div class="lb-kq">${['L', 'R', 'W', 'S', 'O'].map((k) => B.nhan(k === 'O' ? 'Overall' : k, oChu(`g${h.id}-k${k}`, '–', '', { ten: k === 'O' ? 'Overall' : DL.tenKy(k, L), lop: 'o-diem' }))).join('')}</div><div class="lb-nut">${nutLuu('Lưu KQ thi thật', 'kqThi', h.id)}</div>`,
    'chuyen-di': (h) => `${h.chuyenDi.banGiao ? '<p>Có bàn giao cho GVCN mới</p>' : ''}${Q.chuyen ? `<div class="lb-nut">${B.nut('Huỷ chuyển lớp', { lam: 'huyChuyen', arg: h.id })}</div>` : ''}`,
    'tam-dung': (h) => `<p>${e(h.tamDung.lyDo)}. Từ ${B.ngay(h.tamDung.tu)}</p>${Q.dung || la('tvv') ? `<div class="lb-nut">${B.nut('Quay lại học', { lam: 'hocLai', arg: h.id })}</div>` : ''}`,
    'dat-som': (h) => `<p>${e(tamKq(h))}. ${h.thi.ngay ? `Ngày thi ${B.ngay(h.thi.ngay)}` : 'Chưa chốt ngày thi'}</p>`,
    goi: (h) => { const c = DL.lanCuoiPh(h); return `<div class="lb-goi">${h.lienHe.sdt ? `<a class="lb-sdt so" href="tel:${e(h.lienHe.sdt.replace(/ /g, ''))}">${B.icon('goi', 20)}${e(h.lienHe.sdt)}</a><span>${e([h.lienHe.qh, h.lienHe.ten].filter(Boolean).join(', '))}</span>` : '<span class="vang">Thiếu số phụ huynh</span>'}</div>
      ${h.ghiChuTvv ? `<p class="lb-luuy">${e(h.ghiChuTvv)}</p>` : ''}
      <div><span class="h3">Cần nói</span><div class="lb-noi">${dieuNoi(h).map(([a, b, k]) => `<label class="tich"><input type="checkbox" id="g${h.id}-n${k}" checked><span><b>${e(a)}</b>${b ? `<br>${e(b)}` : ''}</span></label>`).join('')}</div></div>
      ${c ? `<p class="phu lb-truoc">Lần trước ${B.ngay(c.ngay)}, ${e(c.kenh)}: ${e(c.noiDung)}. ${e(c.kq)}</p>` : ''}
      ${go(`g${h.id}-goi`, 'PH nói gì', '', { ten: 'PH nói gì' })}
      <div class="lb-nut">${B.nut('PH đồng ý', { lam: 'goi', arg: `${h.id}|PH đồng ý` })}${B.nut('PH cần suy nghĩ', { lam: 'goi', arg: `${h.id}|PH cần suy nghĩ` })}${B.nut('Không nghe máy', { lam: 'goi', arg: `${h.id}|Không nghe máy` })}<span class="lb-hen">${B.nut('Hẹn gọi lại', { lam: 'goi', arg: `${h.id}|Hẹn gọi lại` })}${oChu(`g${h.id}-hen`, 'dd/mm/yy', B.ngay(ngayMai), { ten: 'Ngày gọi lại' })}</span></div>`; },
  };
  F['bao-ph'] = F['sos-ph'] = F['bao-lai'] = F.thi = F['bao-kq'] = F['lau-ph'] = F.goi;
  const MOI = { 'moi-case': 'Thêm Case', 'moi-vp': 'Ghi vi phạm', bao: 'Báo tình hình', hoi: 'Hỏi GVCN', goi: 'Trao đổi với PH', 'kq-thi': 'KQ thi thật' };

  /* Khối việc: một việc mở sẵn, việc khác là dòng bấm để đổi. */
  function khoiViec(h, chi) {
    paMoO = 0; const js = vien(h).filter((j) => !chi || chi.includes(j.ma)), v = String(tt.v || ''), m = /^(moi-case)-(\w)$/.exec(v), pa = /^pa-(\d+)$/.exec(v);
    const moi = m ? { ma: 'moi-case', ky: m[2], k: v, viec: MOI['moi-case'] } : pa && !js.some((j) => j.k === v) && DL.paMo(h).some((x) => x.id === +pa[1]) ? { ma: 'pa', pa: +pa[1], k: v, viec: `Kết quả ${DL.paMo(h).find((x) => x.id === +pa[1]).loai}` } : MOI[v] && !js.some((j) => j.k === v) ? { ma: v, k: v, viec: MOI[v] } : null;
    const co = js.filter((j) => F[j.ma]), dang = moi || co.find((j) => j.k === v) || co.find((j) => j.muc !== 'biet') || (la('leader', 'gv', 'gvbm') ? null : co[0]);
    const khac = js.filter((j) => j !== dang && !(dang?.ma === 'nhap-diem' && j.ma === 'nhap-diem') && !(dang?.ma === 'chon-buoc' && j.ma === 'them-pa'));
    if (!dang && !khac.length) return '';
    const giup = dang && la('leader') && !moi && !lamDuoc(dang) && dang.k !== v;
    return `${dang ? `<section class="lb-viec" data-khu="chi-tiet"><div class="hang gian"${giup ? '' : ' data-doi-luat="B1"'}><h3 class="h2">${e(dang.viec)}</h3>${dang.han && dang.han < NAY && !/quá hạn/.test(dang.lyDo) ? `<span class="do so">trễ ${-DL.conNgay(dang.han)} ngày</span>` : ''}</div>
      ${giup ? khoiNhac(h, dang) : `${!moi && !['goi', 'chon-buoc', 'nhap-diem', ...GOI].includes(dang.ma) ? `<p class="lb-ly">${e(dang.lyDo)}</p>` : ''}${F[dang.ma](h, dang)}`}</section>` : ''}
      ${khac.length ? `<div class="lb-khac">${khac.map((j) => `<button type="button" class="dong" ${F[j.ma] ? `data-di="v=${j.k}"` : 'disabled'}><span class="mot-dong" style="flex:1">${e(j.lyDo)}</span><span class="phu">${la('leader') ? `${j.daNhac ? 'Đã nhắc ' : ''}${e(ngan(j.ai))}` : e(j.viec)}</span></button>`).join('')}</div>` : ''}`;
  }
  const khoiNhac = (h, j) => `${j.ben && ['chon-buoc', 'tra-loi'].includes(j.ma) ? `<div class="lb-lechnhip"><span><b>${e(j.ben)}</b> ${e(j.lyDo)}</span>${B.icon('phai', 16)}<span class="vang">${e(j.benKia)}</span></div>` : j.ben ? `<div class="lb-lechnhip"><span><span class="xanh">${B.icon('tich', 16)}</span>${e(j.benKia)}</span>${B.icon('phai', 16)}<span><b>${e(j.ben)}</b> ${e(j.ma === 'bao-lai' ? 'chưa báo lại PH' : j.lyDo)}</span></div>` : `<p class="lb-ly">${e(j.lyDo)}</p>`}<div class="lb-nut">${j.daNhac ? `<span class="xanh hang" style="gap:4px">${B.icon('tich', 16)}Đã nhắc ${e(ngan(j.ai))}</span>` : nutLuu(`Nhắc ${ngan(j.ai)}`, 'nhac', `${h.id}|${j.k}|${j.ai}|${j.viec}`)}${B.nut('Làm thay', { di: `v=${j.k}` })}</div>`;

  /* ---------- mảnh thông tin cạnh khối việc ---------- */
  const muc = (ten, nd, khu = '', phai = '') => `<section class="lb-muc"${khu ? ` data-khu="${khu}"` : ''}><div class="hang gian"><h3 class="h3">${e(ten)}</h3>${phai}</div>${nd}</section>`;
  function bangDiem(h) {
    const ls = L.luots.filter((l) => l.tt === 'xong' && h.diem[l.ma]); if (!ls.length) return muc('Điểm Test', '<p class="mo">Chưa có điểm</p>');
    const ft = DL.laFt(L), cuoi = ls.at(-1).ma;
    return muc('Điểm Test', `<table class="lb-diem"><thead><tr><th></th>${ls.map((l) => `<th>${l.ma}</th>`).join('')}<th>Cần</th></tr></thead><tbody>${[...DL.KY, 'O'].map((k) => `<tr><th>${k === 'O' ? 'Overall' : DL.tenKy(k, L)}</th>${ls.map((l) => `<td>${k === 'O' ? B.diem(DL.overall(h, l.ma), { pt: !ft, dat: l.ma === cuoi ? DL.dat(h, l.ma, k) : undefined }) : l.ma === cuoi ? oKy(h, l.ma, k) : B.diem(DL.diemKy(h, l.ma, k), {})}</td>`).join('')}<td class="mo so">${ft ? so1(DL.kyVong(h, cuoi, k)) : '70%'}</td></tr>`).join('')}</tbody></table>`);
  }
  function khoiCase(h) {
    const ds = DL.caseCua(h), mo = ds.filter((c) => c.tt === 'mo'), dong2 = ds.filter((c) => c.tt !== 'mo'), sua = (c) => Q.caseKy.includes(c.ky);
    if (!ds.length) return '';
    return muc('Case', `${mo.map((c) => `<div class="lb-case"><div class="hang gian"><span><b>${e(DL.tenKy(c.ky, L))}</b> ${e(c.moTa)}</span>${sua(c) ? `<span class="hang" style="gap:2px">${B.nut('+ PA', { co: 'nho', loai: 'tron', lam: 'themPa', arg: `${h.id}|${c.id}` })}${B.nut('Đóng', { co: 'nho', loai: 'tron', lam: 'dongCase', arg: `${h.id}|${c.id}` })}</span>` : ''}</div>${c.pas.map((p) => `<div class="lb-pa"><span>${e(p.loai)}</span><span class="mo">${e(ngan(p.ai))}</span>${p.tt === 'dang' ? `<span class="so${p.han < NAY ? ' do' : ' mo'}">hạn ${B.ngay(p.han)}</span>${sua(c) && p.id !== paMoO ? B.nut('Kết quả', { co: 'nho', loai: 'tron', di: `tab=&v=pa-${p.id}` }) : ''}` : `<span class="xanh">${B.icon('tich', 15)}</span><span class="mo mot-dong">${e(p.ketQua)}</span>`}</div>`).join('')}</div>`).join('')}
      ${dong2.length ? `<details class="lb-cu"><summary>Đã đóng ${dong2.length}</summary>${dong2.map((c) => `<div class="lb-pa"><b>${e(DL.tenKy(c.ky, L))}</b><span>${e(c.moTa)}</span><span class="mo">${e(c.ketQua)}</span></div>`).join('')}</details>` : ''}`);
  }
  const buocSos = (h) => h.buoc && DL.sos(h).muc ? muc('Phối hợp SOS', `${h.buoc.ds.map((b) => { const x = DL.BUOC_SOS.find((y) => y.ma === b.ma); return `<div class="lb-pa"><span>${e(x.ten)}</span>${!b.chon ? `<span class="mo">Bỏ, ${e(b.lyDo)}</span>` : b.xong ? `<span class="xanh hang" style="gap:4px">${B.icon('tich', 15)}${B.ngay(b.xong)}</span>` : `<span class="vang">chờ ${e(x.ai)}</span>`}</div>`; }).join('')}${h.buoc.tt === 'cho-duyet' ? '<p class="vang">Chờ Head duyệt</p>' : ''}`, 'sos') : '';
  const phoiHop = (h) => { const c = DL.lanCuoiPh(h), t = DL.tinhHinhCua(h)[0]; return muc('Phụ huynh', `<p>${c ? `${B.ngay(c.ngay)} ${e(ngan(c.ai))}: ${e(c.noiDung)}. <span class="mo">${e(c.kq)}</span>` : '<span class="vang">Chưa trao đổi lần nào</span>'}</p>${t ? `<p>${t.hoi ? `<span class="mo">PH hỏi ${B.ngay(t.ngay)}:</span> ${e(t.hoi)}` : ''}${t.traLoi ? `${t.hoi ? '<br>' : ''}<span class="mo">${e(ngan(t.traLoi.ai))} ${t.hoi ? 'trả lời' : `báo ${B.ngay(t.ngay)}`}:</span> ${e(t.traLoi.chu)}` : ''}</p>` : ''}`); };
  function lichSuHv(h) {
    const r = [...DL.traoDoiCua(h).map((x) => [x.ngay, `Trao đổi với PH: ${x.noiDung}`, x.ai]), ...DL.viPhamCua(h).map((x) => [x.ngay, `${x.ten}${x.bac ? `, ${x.bac}` : ''}`, x.ai]), ...(la('tvv') ? [] : DL.caseCua(h).map((x) => [x.tao, `Case ${DL.tenKy(x.ky, L)}`, x.ai])), ...DL.lichSu.filter((x) => x.hv === h.id && !/Trao đổi|vi phạm|Case/.test(x.viec)).map((x) => [x.ngay, x.viec, x.ai])].sort((a, b) => a[0] < b[0] ? 1 : -1);
    const d = (x) => `<li><span class="so mo">${B.ngay(x[0])}</span><span>${e(x[1])}</span><span class="mo">${e(ngan(x[2]))}</span></li>`;
    return r.length ? muc('Hành trình', `<ul class="lb-ls">${r.slice(0, 4).map(d).join('')}</ul>${r.length > 4 ? `<details class="lb-cu"><summary>Cũ hơn ${r.length - 4}</summary><ul class="lb-ls">${r.slice(4).map(d).join('')}</ul></details>` : ''}`, 'lich-su') : '';
  }
  const oTt = (h, k, ten, v) => `<label class="lb-tto"><span>${ten}</span><input class="lb-o" data-lam="suaTt" data-arg="${h.id}|${k}" value="${e(v || '')}" placeholder="Thiếu"></label>`;
  const thongTin = (h) => muc('Thông tin', `${Q.thongTin ? `${oTt(h, 'ph', 'Phụ huynh', h.lienHe.ten)}${oTt(h, 'sdtPh', 'SĐT PH', h.lienHe.sdt)}${oTt(h, 'sdt', 'SĐT HV', h.sdt)}${oTt(h, 'ns', 'Ngày sinh', h.ns ? B.ngay(h.ns) : '')}${oTt(h, 'truong', 'Trường', h.truong)}` : h.lienHe.ten || h.lienHe.sdt ? `<p>${e([`${h.lienHe.qh} ${h.lienHe.ten}`.trim(), h.lienHe.sdt].filter(Boolean).join(', '))}</p>` : '<p class="vang">Thiếu phụ huynh</p>'}${DL.laFt(L) && Q.thi ? thiTt(h) : ''}`);
  const thiTt = (h) => h.thi.tt === 'cho-kq' || h.thi.tt === 'co-kq' ? `<div class="lb-tto" data-khu="lich-thi"><span>Thi thật</span><span>${B.ngay(h.thi.ngay)}, ${chuThi(h)}</span></div>` : `<div data-khu="lich-thi">${oTt(h, 'thi', 'Ngày thi', h.thi.ngay ? B.ngay(h.thi.ngay) : '')}</div>`;
  const ghiRieng = (h) => la('tvv') ? muc('Ghi chú riêng', `<textarea class="lb-o" rows="3" data-lam="ghiRieng" data-arg="${h.id}" placeholder="Chỉ TVV thấy" aria-label="Ghi chú riêng">${e(h.ghiChuTvv)}</textarea>`) : '';
  /* Đường điểm một kỹ năng: đường liền là điểm, nét đứt là kỳ vọng. */
  function duong(h, k) {
    const ls = L.luots.filter((l) => l.tt === 'xong'), ft = DL.laFt(L), so = (l) => { const v = k === 'O' ? DL.overall(h, l.ma) : DL.diemKy(h, l.ma, k); return typeof v === 'number' ? v : Array.isArray(v) ? v[0] / v[1] * 100 : null; };
    const v = ls.map(so), c = ls.map((l) => DL.kyVong(h, l.ma, k)), tat = [...v, ...c].filter((x) => x !== null), a = Math.min(...tat) - (ft ? .5 : 8), z = Math.max(...tat) + (ft ? .5 : 8), W = 400, H = 84, x = (i) => 24 + i * (W - 48) / Math.max(1, ls.length - 1), y = (n) => H - 6 - (n - a) / (z - a) * (H - 26);
    const d = (m) => m.map((n, i) => n === null ? null : [x(i), y(n)]).filter(Boolean).map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('');
    return `<div class="lb-duong"><b>${k === 'O' ? 'Overall' : e(DL.tenKy(k, L))}</b><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${e(v.map((n, i) => `${ls[i].ma} ${n === null ? 'chưa có' : so1(n)}`).join(', '))}"><path d="${d(c)}" class="cho"/><path d="${d(v)}" class="co"/>${v.map((n, i) => n === null ? '' : `<circle cx="${x(i)}" cy="${y(n)}" r="4" class="${n >= c[i] ? 'dat' : 'duoi'}"/><text x="${x(i)}" y="${y(n) - 9}" text-anchor="middle">${ft ? so1(n) : Math.round(n)}</text>`).join('')}</svg></div>`;
  }

  /* ---------- khung một HV theo tab ---------- */
  function paneHv(h, D) {
    const i = D.phang.findIndex((x) => x.h.id === h.id), n = D.phang.length, vt = (j) => D.phang[(j + n) % n]?.h.id, t = tt.tab, ft = DL.laFt(L);
    const nutGhi = !L.kt && la('cx') && t === 'hoc-vien' ? `${h.chuyenDi ? '' : B.nut('Chuyển lớp', { co: 'vua', icon: 'chuyen', lam: 'motHv', arg: `${h.id}|chuyen` })}${h.tt === 'hoc' ? B.nut('Tạm dừng', { co: 'vua', lam: 'motHv', arg: `${h.id}|dung` }) : ''}` : L.kt || la('cx') || !['hoc-vien', 'y-thuc'].includes(t) ? '' : `${t === 'hoc-vien' && Q.caseKy.length && !(la('leader') && tt.mat === 'ca-hai') ? B.nut('+ Case', { co: 'vua', di: 'v=moi-case' }) : ''}${Q.vp ? B.nut('+ Vi phạm', { co: 'vua', di: 'v=moi-vp' }) : ''}${Q.goi ? B.nut('Trao đổi PH', { co: 'vua', di: 'v=goi' }) + B.nut('Hỏi GVCN', { co: 'vua', di: 'v=hoi' }) : ''}`;
    const than = L.kt && t !== 'thong-tin' ? paneKt(h) : t === 'bao-cao' ? paneBc(h) : t === 'tren-lop' ? paneTd(h) : t === 'y-thuc' ? paneYt(h) : t === 'cuoi-khoa' ? paneCk(h) : t === 'phan-tich' ? panePt(h) : t === 'thong-tin' ? `<div class="lb-1cot">${thongTin(h)}${ghiRieng(h)}${lichSuHv(h)}</div>` : paneViec(h);
    return `<div class="lb-pane-dau"><div class="hang"><h2 class="lb-hv">${e(h.ten)}</h2>${la('cx') ? '' : cuaSos(h)}${h.tt === 'tam-dung' ? B.chip('Tạm dừng') : ''}<span class="day hang" style="gap:4px">${B.nut('Hồ sơ', { co: 'vua', loai: 'tron', lam: 'hoSo', arg: h.id })}${B.nut('', { icon: 'ba', co: 'vua', loai: 'tron', ten: 'Thao tác HV', lam: 'menuHv', arg: h.id })}${n > 1 ? `<span class="lb-qua">${B.nut('', { icon: 'len', co: 'vua', loai: 'tron', ten: 'HV trước', di: `hv=${vt(i - 1)}&v=` })}<span class="so phu">${i < 0 ? '–' : i + 1}/${n}</span>${B.nut('HV tiếp', { co: 'vua', di: `hv=${vt(i + 1)}&v=` })}</span>` : ''}</span></div>
      <div class="hang lb-pp"><span>Target <b class="so">${ft ? so1(h.target.O) : e(h.target.chu)}</b></span>${ft && !L.kt ? `<span>Thi <b class="so">${chuThi(h)}</b>${h.thi.tt === 'da-chot' && DL.conNgay(h.thi.ngay) >= 0 && DL.conNgay(h.thi.ngay) <= 7 ? ` <span class="vang">${DL.chuNgay(h.thi.ngay)}</span>` : ''}</span>` : ''}${h.loTrinh ? `<span>Lộ trình <b>${e(h.loTrinh)}</b></span>` : ''}<span>TVV ${e(ngan(h.tvv))}</span>${nutGhi ? `<span class="day hang" style="gap:6px">${nutGhi}</span>` : ''}</div></div>
      <div class="lb-pane-than" data-cuon="pane">${than}</div>`;
  }
  function paneViec(h) {
    const v = khoiViec(h), yen = v ? '' : `<p class="lb-yen">${e(tamKq(h) || 'Chưa có điểm Test')}</p>`;
    if (la('leader')) return `<div class="lb-2cot"><div>${v || yen}${khoiCase(h)}${buocSos(h)}</div><div>${phoiHop(h)}${bangDiem(h)}${lichSuHv(h)}</div></div>`;
    if (la('tvv')) return `<div class="lb-2cot"><div>${v || yen}${v ? '' : phoiHop(h)}</div><div>${bangDiem(h)}${thongTin(h)}${ghiRieng(h)}${lichSuHv(h)}</div></div>`;
    if (la('cx')) return `<div class="lb-2cot"><div>${v}${thongTin(h)}</div><div>${lichSuHv(h)}</div></div>`;
    return `<div class="lb-2cot"><div>${v || yen}${khoiCase(h)}</div><div>${bangDiem(h)}${buocSos(h)}${phoiHop(h)}${lichSuHv(h)}</div></div>`;
  }
  const phanDang = (h) => { const m = phanCuaToi(); return L.baoCao.phans.includes(tt.p) ? tt.p : m.find((p) => !bcXong(h, p)) || m[0] || 'Chung'; };
  function paneBc(h) {
    if (!hocBc(h)) return '<p class="lb-yen">HV đang tạm dừng, không có báo cáo đợt này</p>';
    const cua = phanCuaToi(), tomMuc = (b, p) => (DL.TIEU_CHI[p] || []).map((c, i) => b?.muc?.[i] ? `${c}: ${DL.MUC_BC.find((x) => x.ma === b.muc[i]).ten}` : null).filter(Boolean);
    const xem = (p) => { const b = h.baoCao[p]; return `<section class="lb-muc"><h3 class="h3">${p === 'Chung' ? 'Chung' : e(DL.tenKy(p, L))} <span class="phu">${e(ngan(p === 'Chung' ? L.gvcn : L.gv[p]))}</span></h3>${b?.xong ? `<p>${e(b.nx)}</p><p class="phu">${e(tomMuc(b, p).join(' · '))}</p>` : `<p class="mo">${b?.khong ? 'Không báo cáo' : 'Chưa viết'}</p>`}</section>`; };
    if (la('tvv')) return `<div class="lb-1cot"><div class="lb-nut">${nutLuu('Chép để gửi PH', 'chepBc', h.id, { icon: 'chat' })}${B.nut('Xuất', { icon: 'tai', lam: 'xuatBc', arg: h.id })}</div>${L.baoCao.phans.map(xem).join('')}</div>`;
    const p = phanDang(h), b = h.baoCao[p] || { muc: {}, nx: '' }, tc = DL.TIEU_CHI[p] || DL.TIEU_CHI.W2, sua = cua.includes(p);
    const seg = (i, chon, ten) => `<span class="lb-mucs" role="group" aria-label="${e(ten)}">${DL.MUC_BC.map((m) => `<button type="button" aria-pressed="${chon === m.ma}" data-lam="mucBc" data-arg="${h.id}|${p}|${i}|${m.ma}">${e(m.ten)}</button>`).join('')}</span>`;
    return `<div class="lb-2cot"><div><div class="tabs lb-phan" role="tablist">${L.baoCao.phans.map((x) => `<button type="button" role="tab" aria-selected="${x === p}" data-di="p=${x}">${x}${bcXong(h, x) ? `<span class="xanh">${B.icon('tich', 14)}</span>` : ''}</button>`).join('')}</div>
      ${!sua ? xem(p) : `<div class="lb-tc"><div class="lb-tcd dau"><span>Tất cả</span>${seg('*', null, 'Đặt mọi tiêu chí')}</div>${tc.map((c, i) => `<div class="lb-tcd"><span>${e(c)}</span>${seg(i, b.muc[i], c)}</div>`).join('')}</div>${go(`g${h.id}-bc${p}`, 'Nhận xét', b.nx, { dong: 4 })}<div class="lb-nut">${nutLuu('Lưu, HV tiếp', 'luuBc', `${h.id}|${p}`)}${B.nut('Không báo cáo', { lam: 'khongBc', arg: `${h.id}|${p}` })}</div>`}</div>
      <div>${bangDiem(h)}${muc('Trên lớp', kyTd().filter((k) => p === 'Chung' || k === p).map((k) => { const w = Object.keys(h.tienDo).sort().at(-1), x = doTd(h, w, k) || doTd(L, DL.cong(DL.thuHaiNay, -7), k); return x ? `<p><b>${k}</b> ${e(x.chu)}</p>` : ''; }).join('') || '<p class="mo">Chưa ghi</p>')}${muc('Ý thức', `<p>${DL.viPhamCua(h).slice(0, 3).map((v) => `${e(v.ten)} ${B.ngay(v.ngay)}`).join('<br>') || 'Không có vi phạm'}</p>`)}</div></div>`;
  }
  function paneTd(h) {
    const w = tuanDang(), tr = DL.cong(w, -7);
    return `<div class="lb-1cot">${kyTd().map((k) => { const sua = ghiTd(k), v = doTd(h, w, k), c = doTd(L, w, k), x = doTd(h, tr, k); return `<section class="lb-muc"><h3 class="h3">${e(DL.tenKy(k, L))}</h3>${c ? `<p class="mo">Cả lớp: ${e(c.chu)}</p>` : ''}${sua ? go(`g${h.id}-td${k}${w}`, `${goiTen(h)} tuần này`, v?.chu || '', { ten: DL.tenKy(k, L) }) : `<p>${v ? e(v.chu) : '<span class="mo">Chưa ghi</span>'}</p>`}${x ? `<p class="phu">${tuanChu(tr)}: ${e(x.chu)}</p>` : ''}</section>`; }).join('')}${kyTd().some(ghiTd) ? `<div class="lb-nut">${nutLuu('Lưu, HV tiếp', 'luuTd', `${h.id}|${w}`)}</div>` : ''}</div>`;
  }
  function paneYt(h) {
    const vs = DL.viPhamCua(h), mo = vs.filter((v) => !DL.vpLichSu(v)), cu = vs.filter(DL.vpLichSu), th = DL.tinhHinhCua(h), TT = { cho: ['Chờ GVCN', 'soon'], 'bao-ph': ['Chờ TVV', 'soon'], 'ghi-nhan': ['Ghi nhận', ''], xong: ['Xong', 'ok'] };
    const d = (v) => `<div class="lb-vp"><span class="so mo">${B.ngay(v.ngay)}</span><span class="lb-gian"><b>${e(v.ten)}</b>${v.moTa ? `<br><span class="mo">${e(v.moTa)}</span>` : ''}</span>${v.bac ? B.chip(v.bac) : ''}${B.chip(DL.vpQuaCu(v) ? 'Quá cũ' : TT[v.tt][0], TT[v.tt][1])}${Q.xuLy && v.tt !== 'cho' && v.tt !== 'bao-ph' ? B.nut('Mở lại', { co: 'nho', loai: 'tron', lam: 'moVp', arg: `${h.id}|${v.id}` }) : ''}${Q.xuLy || v.ai === toi().id ? B.nut('', { icon: 'sai', co: 'nho', loai: 'tron', ten: `Xoá vi phạm ${v.ten}`, lam: 'xoaVp', arg: `${h.id}|${v.id}` }) : ''}</div>`;
    return `<div class="lb-2cot"><div>${khoiViec(h, ['xu-ly', 'tra-loi', 'goi', 'bao-ph', 'bao-lai', 'nhac-gv'])}${muc('Vi phạm', mo.map(d).join('') || '<p class="mo">Không có</p>')}${cu.length ? `<details class="lb-cu"><summary>Lịch sử ${cu.length}</summary>${cu.map(d).join('')}</details>` : ''}</div>
      <div>${muc('PH hỏi, GVCN trả lời', th.map((t) => `<div class="lb-hoi">${t.hoi ? `<p><span class="mo">${B.ngay(t.ngay)} ${e(ngan(t.ai))}</span><br>${e(t.hoi)}</p>` : ''}${t.traLoi ? `<p class="lb-tra"><span class="mo">${B.ngay(t.traLoi.ngay)} ${e(ngan(t.traLoi.ai))}</span><br>${e(t.traLoi.chu)}</p>` : '<p class="vang">Chờ GVCN</p>'}</div>`).join('') || '<p class="mo">Chưa có câu hỏi</p>')}</div></div>`;
  }
  function paneCk(h) {
    paMoO = 0; const c = h.cuoiKhoa || {}, b = c.buoc || DL.goiYCuoi(h) || '', sua = Q.chot && c.tt !== 'chot', id = h.id, ten = DL.BUOC_CUOI.find((x) => x.ma === c.buoc)?.ten;
    return `<div class="lb-2cot"><div>${sua ? `<section class="lb-viec" data-khu="chi-tiet"><h3 class="h2">Bước tiếp</h3>${DL.goiYCuoi(h) === null ? '<p class="vang">Final còn thiếu điểm</p>' : ''}<div class="lb-chonb" role="group" aria-label="Bước tiếp">${DL.BUOC_CUOI.map((x) => `<button type="button" class="loc" aria-pressed="${x.ma === b}" data-lam="ckBuocNut" data-arg="${id}|${x.ma}">${e(x.ten)}</button>`).join('')}</div>
      ${canLop(b) ? `<div class="lb-hai">${B.nhan('Lớp mới', B.chon([{ ma: '', ten: 'Chọn lớp' }, ...lopChoBuoc(b)], c.lopMoi || lopGoiY(b), { doi: 'ckLop', arg: id }))}${B.nhan('Từ tuần', sel(`g${id}-cktu`, tuanSau.slice(2).map((x) => ({ ma: x.ma, ten: tuanChu(x.ma) })), c.tu, 'Từ tuần'))}</div>` : ''}${b === 'xem-lai' ? B.nhan('Tuần xem lại', sel(`g${id}-cktu`, tuanSau.slice(2).map((x) => ({ ma: x.ma, ten: tuanChu(x.ma) })), c.tu, 'Tuần xem lại')) : ''}${b === 'hoc-lai' || b === 'ket-thuc' || b === 'tam-dung' ? B.nhan('Lý do', oChu(`g${id}-ckly`, 'Lý do', c.lyDo || '')) : ''}${go(`g${id}-cknx`, 'Nhận xét', c.nhanXet || '')}
      <div class="hang xuong">${`<label class="tich"><input type="checkbox" id="g${id}-ckbt" ${c.boTro ? 'checked' : ''}><span>Bổ trợ</span></label><label class="tich"><input type="checkbox" id="g${id}-ckbg" ${c.banGiao === false ? '' : 'checked'}><span>Bàn giao cho GV mới</span></label>`}</div><div class="lb-nut">${nutLuu('Chốt, HV tiếp', 'ckLuu', `${id}|chot`)}${B.nut('Lưu nháp', { lam: 'ckLuu', arg: `${id}|nhap` })}</div></section>` : `<section class="lb-viec"><h3 class="h2">${e(ten || 'Chưa quyết định')}</h3>${c.lopMoi ? `<p>Vào ${e(c.lopMoi)} từ ${tuanChu(c.tu)}</p>` : c.buoc === 'xem-lai' ? `<p>Xem lại tuần ${tuanChu(c.tu)}</p>` : ''}${c.lyDo ? `<p>${e(c.lyDo)}</p>` : ''}${c.nhanXet ? `<p>${e(c.nhanXet)}</p>` : ''}${c.tt === 'chot' && Q.chot ? `<div class="lb-nut">${B.nut('Sửa quyết định', { lam: 'ckHuy', arg: id })}</div>` : ''}</section>`}${khoiCase(h)}</div>
      <div>${bangDiem(h)}${muc('Ý thức', `<p>${DL.viPhamCua(h).slice(0, 3).map((v) => `${e(v.ten)} ${B.ngay(v.ngay)}`).join('<br>') || 'Không có vi phạm'}</p>`)}${phoiHop(h)}</div></div>`;
  }
  const panePt = (h) => (paMoO = 0, `<div class="lb-duongs">${['O', ...DL.KY].map((k) => duong(h, k)).join('')}</div>${khoiCase(h)}`);
  function paneKt(h) {
    if (la('cx')) return `<div class="lb-1cot"><p class="lb-ket">${e(huong(h))}</p>${h.cuoiKhoa?.lopMoi ? `<p>${e(h.cuoiKhoa.lopMoi)}</p>` : ''}</div>`;
    const ft = DL.laFt(L), k = h.thi.kq, dv = h.dauVao || {}, d = (ten, f) => `<tr><th>${ten}</th>${[...DL.KY, 'O'].map((x) => `<td>${f(x) ?? '–'}</td>`).join('')}</tr>`;
    const ket = ft ? (k ? `${k.O >= h.target.O ? (k.O > h.target.O ? 'Vượt Target' : 'Đạt Target') : 'Chưa đạt Target'}, Overall ${so1(k.O)}` : 'Không thi thật') : `Final ${DL.overall(h, 'Final')}%`;
    return `<div class="lb-1cot"><p class="lb-ket">${ket}</p><p>${e(huong(h))}${h.cuoiKhoa?.lopMoi ? `, ${e(h.cuoiKhoa.lopMoi)}` : ''}${h.cuoiKhoa?.nhanXet ? `. ${e(h.cuoiKhoa.nhanXet)}` : ''}${!k && h.thi.ghiChu ? `. ${e(h.thi.ghiChu)}` : ''}</p>${ft ? `<table class="lb-diem to"><thead><tr><th></th>${DL.KY.map((x) => `<th>${DL.tenKy(x, L)}</th>`).join('')}<th>Overall</th></tr></thead><tbody>${d('Đầu vào', (x) => so1(dv[x] ?? 4))}${d('Target', (x) => so1(h.target[x]))}${k ? d('Thi thật', (x) => B.diem(k[x], { dat: k[x] >= h.target[x], khongDau: true })) : ''}</tbody></table>` : ''}</div><div class="lb-duongs">${['O', ...DL.KY].map((x) => duong(h, x)).join('')}</div>`;
  }

  /* ---------- chọn nhiều ---------- */
  function paneNhieu() {
    const hs = [...chonNhieu].map((i) => DL.hv(i)).filter((h) => h?.lop === L.id), n = hs.length, viec = ['chuyen', 'dung', 'ket'].includes(tt.v) ? tt.v : 'chuyen', dc = hs.filter((h) => h.chuyenDi);
    const den = DL.lops.filter((x) => !x.kt && x.id !== L.id && x.loai === L.loai).map((x) => ({ ma: x.id, ten: `${x.ma} · ${DL.hvLop(x.id).length} HV · GVCN ${ngan(x.gvcn)}` }));
    return `<div class="lb-pane-dau"><h2 class="lb-hv">${n ? `${n} HV đã chọn` : 'Chọn HV ở danh sách'}</h2>${Q.dung ? B.doan([{ ma: 'chuyen', ten: 'Chuyển lớp', di: 'v=chuyen' }, { ma: 'dung', ten: 'Tạm dừng', di: 'v=dung' }, { ma: 'ket', ten: 'Kết thúc học', di: 'v=ket' }], viec) : ''}</div>
      <div class="lb-pane-than" data-cuon="pane" data-khu="hang-loat"><div class="lb-1cot" ${viec === 'chuyen' ? 'data-khu="chuyen-lop"' : ''}>${viec === 'chuyen' ? `<div class="lb-hai">${B.nhan('Lớp mới', sel('gn-lop', den, nhap['gn-lop'] || den[0].ma, 'Lớp mới'))}${B.nhan('Từ tuần', sel('gn-tu', [4, 11, 18].map((x) => ({ ma: `2027-01-${String(x).padStart(2, '0')}`, ten: tuanChu(`2027-01-${String(x).padStart(2, '0')}`) })), nhap['gn-tu'] || '', 'Từ tuần'))}</div><label class="tich"><input type="checkbox" id="gn-bg" checked><span>Bàn giao cho GVCN lớp mới</span></label>
      ${hs.map((h) => `<div class="lb-bg"><span class="lb-gian"><b>${e(h.ten)}</b><br><span class="mo">${e(tamKq(h))}</span></span>${oChu(`gn-bg${h.id}`, 'Dặn GVCN mới', '', { ten: `Dặn GVCN mới về ${h.ten}` })}</div>`).join('')}<div class="lb-nut">${n ? nutLuu(`Chuyển ${n} HV`, 'nhieuChuyen', '') : ''}${dc.length ? B.nut(`Huỷ chuyển ${dc.length} HV`, { lam: 'nhieuHuy' }) : ''}</div>`
      : `${viec === 'dung' ? B.nhan('Học lại từ', oChu('gn-den', 'dd/mm/yy', B.ngay(DL.cong(NAY, 28)))) : ''}${B.nhan('Lý do', oChu('gn-ly', 'Lý do'))}<div class="lb-nut">${n ? nutLuu(`${viec === 'dung' ? 'Tạm dừng' : 'Kết thúc học'} ${n} HV`, 'nhieuDung', viec) : ''}</div>`}</div></div>`;
  }

  /* ---------- thao tác ---------- */
  const CAP_KE = { BE: 'ELE', ELE: 'FOU', FOU: 'FT' }, BUOC_TG = ['5.0', '5.5', '6.0', '6.5', '7.0', '7.5', '8.0'];
  const soDt = (x) => { const n = String(x).replace(/[\s.]/g, ''); return !n ? '' : /^0\d{9}$/.test(n) ? n.replace(/^(\d{4})(\d{3})(\d{3})$/, '$1 $2 $3') : null; };   // null = sai
  const LOI_SDT = '10 số, bắt đầu bằng 0';
  const tach = (s) => String(s).split('|');
  const thieuMt = (h) => DL.KY.map((k) => `g${h.id}-ct${k}`).find((i) => o1(`#${i}`) && !doc(i) && doc(i.replace('-ct', '-pl')));
  const luuCase = (h) => { for (const k of DL.KY) { const mt = doc(`g${h.id}-ct${k}`), pl = doc(`g${h.id}-pl${k}`), han = doc(`g${h.id}-ph${k}`), c0 = caseMo(h).find((c) => c.ky === k); if (!mt && !pl) continue; const c = c0 || DL.lam.themCase(h, { ky: k, moTa: mt, ai: toi().id }); if (pl) DL.lam.themPa(c.id, { loai: pl, han, ai: toi().id }); } };
  const boLoi = (x) => { x.removeAttribute('aria-invalid'); if (x.nextElementSibling?.matches('.lb-loi')) x.nextElementSibling.remove(); };
  const loiEl = (x, chu) => { boLoi(x); x.setAttribute('aria-invalid', 'true'); x.insertAdjacentHTML('afterend', `<span class="lb-loi" role="alert">${e(chu)}</span>`); };
  const loiO = (id, chu = 'Cần điền') => { const x = o1(`#${CSS.escape(id)}`); if (x) { loiEl(x, chu); x.focus(); } return false; };
  const hop = (neo, html, o) => KHUNG.hop(neo, `<div class="lop-b-hop"><div class="h3">${e(o.ten)}</div>${html}</div>`, o);
  const taiO = (h) => `[data-tai="${h.id ?? h}"]`;
  const lam = {
    tab() {}, hoSo: (a) => KHUNG.moHoSo(+a),
    luot: (a, el) => KHUNG.di({ l: el.value === DL.luotMoi(L)?.ma ? null : el.value }),
    ghiDiem(a, el) { const [id, l, k] = tach(a), h = DL.hv(+id), ft = DL.laFt(L), s = el.value.trim().replace(',', '.'); let v = null;
      if (s) { const n = Number(s); if (!Number.isFinite(n) || n < 0 || (ft ? n > 9 || n * 2 % 1 : n > TONG[k] || n % 1)) { nhap[`d${a}`] = s; loiEl(el, luatDiem(k)); return; } v = ft ? n : [n, TONG[k]]; }
      delete nhap[`d${a}`]; boLoi(el);
      setTimeout(() => { if (JSON.stringify(DL.oDiem(DL.hv(h.id), l, k)) === JSON.stringify(v)) return;   /* Enter rồi rời ô báo đổi hai lần */
        const m0 = DL.sos(DL.hv(h.id)).muc || 0; KHUNG.doi(() => { DL.lam.nhapDiem(h.id, l, k, v); const m = DL.sos(DL.hv(h.id)).muc || 0; if (m > m0) sosMoi[a] = m; else delete sosMoi[a]; }, '', { tai: taiO(h) }); }); },
    ghiTienDo(a, el) { const [id, k] = tach(a), v = el.value.trim(), w = tuanDang(); setTimeout(() => KHUNG.doi(() => DL.lam.ghiTienDo(L.id, +id || null, w, k, v, toi().id), +id ? '' : 'Đã lưu cho cả lớp', +id ? { tai: taiO(+id) } : {})); },
    suaTt(a, el) { const [id, k] = tach(a), s = el.value.trim(); let v = s; if (k === 'ns' || k === 'thi') { v = s ? docNgay(s) : null; if (s && !v) { loiEl(el, 'dd/mm/yy'); return; } boLoi(el); }
      if (k === 'sdt' || k === 'sdtPh') { v = soDt(s); if (v === null) return loiEl(el, LOI_SDT); boLoi(el); }
      setTimeout(() => KHUNG.doi(() => k === 'thi' ? DL.lam.lichThi(+id, { ngay: v, tt: v ? 'da-chot' : 'chua-chot' }) : DL.lam.suaHv(+id, k === 'ph' ? { lienHe: { ten: v } } : k === 'sdtPh' ? { lienHe: { sdt: v } } : { [k]: v }), '', { tai: taiO(+id) })); },
    ghiRieng(a, el) { const v = el.value; setTimeout(() => KHUNG.doi(() => DL.lam.ghiChuTvv(+a, v), '', { tai: taiO(+a) })); },
    xongPa(a) { const [id, pa, kq] = tach(a), h = DL.hv(+id), t = doc(`g${id}-pa${pa}`); luu(h, () => DL.lam.xongPa(+pa, t ? `${kq}. ${t}` : kq), 'đã ghi kết quả PA'); },
    hanPa(a) { const [id, pa] = tach(a), h = DL.hv(+id); luu(h, () => { for (const c of DL.caseCua(h)) for (const p of c.pas) if (p.id === +pa) p.han = DL.cong(NAY, 7); lichSu(h, 'Gia hạn PA 1 tuần'); }, `gia hạn tới ${B.ngay(DL.cong(NAY, 7))}`); },
    chonBuoc(a) { const h = DL.hv(+a), chon = DL.BUOC_SOS.map((b) => b.ma).filter((m) => o1(`#g${a}-b${m}`)?.checked), ly = doc(`g${a}-ly`), gan = h.thi.ngay && DL.conNgay(h.thi.ngay) <= 21; if (chon.length < 3 && !ly) return loiO(`g${a}-ly`, 'Cần lý do'); if (thieuMt(h)) return loiO(thieuMt(h), 'Cần vấn đề'); const con = thieuPa(h).filter((k) => !doc(`g${a}-pl${k}`)); luu(h, () => { luuCase(h); DL.lam.chonBuoc(h.id, chon, ly, toi().id); if (gan && chon.length === 2 && !chon.includes('hop')) DL.hv(h.id).buoc.tt = 'mo'; }, chon.length < 3 && !(gan && !chon.includes('hop') && chon.length === 2) ? 'đã gửi Head duyệt' : `đã mở phối hợp SOS${con.length ? `, còn PA ${con.join(', ')}` : ''}`); },
    luuCase(a) { const h = DL.hv(+a); if (thieuMt(h)) return loiO(thieuMt(h), 'Cần vấn đề'); luu(h, () => luuCase(h), 'đã lưu Case', { sang: true }); },
    moiCase(x) { const [a, ky] = tach(x), h = DL.hv(+a), mt = doc(`g${a}-ct`), pl = doc(`g${a}-pl`), k = doc(`g${a}-ck${ky}`); if (!mt) return loiO(`g${a}-ct`); luu(h, () => { const c = DL.lam.themCase(h.id, { ky: k, moTa: mt, ai: toi().id }); if (pl) DL.lam.themPa(c.id, { loai: pl, han: doc(`g${a}-ph`), ai: toi().id }); }, `đã thêm Case ${DL.tenKy(k, L)}`, { di: { hv: h.id } }); },
    moiVp(a) { const [id, nhom, ten] = tach(a), h = DL.hv(+id), mt = doc(`g${id}-vm`); if (!ten && !mt) return loiO(`g${id}-vm`); luu(h, () => DL.lam.ghiViPham(h.id, { nhom, ten: ten || mt, moTa: ten ? mt : '', ai: toi().id }), `đã ghi ${thuong(ten || mt)}`, { di: { hv: h.id } }); },
    danThi(a) { luu(DL.hv(+a), () => { DL.lam.lichThi(+a, { dan: NAY }); lichSu(DL.hv(+a), 'Đã dặn HV trước khi thi'); }, 'đã dặn HV trước khi thi'); },
    xongViec(a) { const [id, k, chu] = tach(a), h = DL.hv(+id); luu(h, () => { (DL.hv(+id)._xong ||= {})[k] = NAY; lichSu(h, chu); }, chu.toLowerCase()); },
    traLoi(a) { const [id, t] = tach(a), chu = doc(`g${id}-tl${t}`); if (!chu) return loiO(`g${id}-tl${t}`); luu(DL.hv(+id), () => DL.lam.traLoi(+t, chu, toi().id), 'đã gửi TVV', { chu: true }); },
    xuLy(a) { const [id, v, k] = tach(a), b = doc(`g${id}-bac${v}`) || k; luu(DL.hv(+id), () => DL.lam.xuLyViPham(+v, { bac: b, ai: toi().id }), `${b}, chờ TVV báo PH`); },
    ghiNhan(a) { const [id, v] = tach(a); luu(DL.hv(+id), () => DL.lam.ghiNhanViPham(+v), 'chỉ ghi nhận'); },
    moVp(a) { const [, v] = tach(a); KHUNG.doi(() => { Object.assign(DL.viPhams.find((x) => x.id === +v), { tt: 'cho', bac: null, xuLy: null, baoPh: null }); }, 'Đã mở lại vi phạm'); },
    xoaVp(a) { const [, v] = tach(a); KHUNG.doi(() => DL.lam.xoaViPham(+v), 'Đã xoá vi phạm'); },
    xongBuoc(a) { const [id, b] = tach(a), h = DL.hv(+id), t = doc(`g${id}-${b === 'hv' ? 'mh' : 'mp'}`); luu(h, () => { DL.lam.xongBuoc(h.id, b); lichSu(h, `${b === 'hv' ? 'Meeting với HV' : 'Họp CX / GĐCN'}${t ? `: ${t}` : ''}`); }, 'đã ghi kết quả'); },
    duyet(a) { luu(DL.hv(+a), () => DL.lam.duyetBuoc(+a, toi().id), 'đã duyệt'); }, traBuoc(a) { luu(DL.hv(+a), () => { DL.hv(+a).buoc = null; }, 'đã trả lại GVCN'); },
    docBg(a) { luu(DL.hv(+a), () => DL.lam.docBanGiao(+a), 'đã đọc bàn giao'); }, huyChuyen(a) { KHUNG.doi(() => DL.lam.huyChuyen([+a]), 'Đã huỷ chuyển lớp'); }, hocLai(a) { KHUNG.doi(() => DL.lam.hocLai(+a), `${goiTen(DL.hv(+a))}: đã quay lại học`); },
    nhac(a) { const [id, k, ai, chu] = tach(a), h = DL.hv(+id); luu(h, () => { DL.lam.nhac(h.id, ai, chu); const x = DL.hv(+id); if (la('leader')) (x._nhac ||= {})[k] = NAY; else (x._xong ||= {})[k] = NAY; }, `đã nhắc ${ngan(ai)}`); },
    hoi(a) { const t = doc(`g${a}-hoi`); if (!t) return loiO(`g${a}-hoi`); luu(DL.hv(+a), () => DL.lam.hoiTinhHinh(+a, t, toi().id), `đã hỏi ${ngan(L.gvcn)}`, { di: { hv: +a } }); },
    goi(a) { const [id, kq] = tach(a), h = DL.hv(+id), noi = dieuNoi(h), chua = noi.filter((x) => o1(`#g${id}-n${x[2]}`)?.checked === false).map((x) => x[2]), nd = [...noi.filter((x) => !chua.includes(x[2])).map((x) => x[0]), doc(`g${id}-goi`)].filter(Boolean).join('. ') || 'Đã gọi', hen = kq === 'Hẹn gọi lại' ? docNgay(doc(`g${id}-hen`)) : null; if (kq === 'Hẹn gọi lại' && !hen) return loiO(`g${id}-hen`, 'dd/mm/yy'); if (hen && hen < NAY) return loiO(`g${id}-hen`, 'Ngày đã qua');
      luu(h, () => { const x = DL.hv(+id); if (hen || kq === 'Không nghe máy') { DL.lam.traoDoi(x.id, { noiDung: doc(`g${id}-goi`) || kq, kq, ai: toi().id, hen }); x._goi = hen ? `Hẹn gọi lại ${B.ngay(hen)}` : `Không nghe máy, gọi lại ${B.ngay(ngayMai)}`; } else { DL.lam.traoDoi(x.id, { noiDung: nd, kq, ai: toi().id }); x._goi = ''; /* điều chưa tích thì vẫn còn phải nói */ for (const c of chua) { if (c === 'sos') { const b = x.buoc.ds.find((y) => y.ma === 'ph'); b.xong = null; } if (/^vp/.test(c)) Object.assign(DL.viPhams.find((y) => y.id === +c.slice(2)), { tt: 'bao-ph', baoPh: null }); if (/^th/.test(c) && c !== 'thi') DL.tinhHinhs.find((y) => y.id === +c.slice(2)).daBao = false; } x._conThi = chua.includes('thi'); x._conKq = chua.includes('kq'); } }, hen ? `hẹn gọi lại ${B.ngay(hen)}` : kq === 'Không nghe máy' ? 'không nghe máy' : 'đã trao đổi với PH'); },
    boSung(a) { const h = DL.hv(+a), g = (k) => doc(`g${a}-${k}`), ns = g('tb'); if (ns && !docNgay(ns)) return loiO(`g${a}-tb`, 'dd/mm/yy'); if (soDt(g('ts')) === null) return loiO(`g${a}-ts`, LOI_SDT); const v = { lienHe: {} }; if (g('tn')) v.lienHe.ten = g('tn'); if (g('ts')) v.lienHe.sdt = soDt(g('ts')); if (ns) v.ns = docNgay(ns); if (g('tt')) v.truong = g('tt'); luu(h, () => DL.lam.suaHv(h.id, v), 'đã lưu thông tin'); },
    kqThi(a) { const k = {}; for (const x of ['L', 'R', 'W', 'S', 'O']) { const n = Number(doc(`g${a}-k${x}`).replace(',', '.')); if (!doc(`g${a}-k${x}`) || !(n >= 0 && n <= 9)) return loiO(`g${a}-k${x}`, '0–9'); k[x] = n; } luu(DL.hv(+a), () => DL.lam.ghiKqThi(+a, { ...k, lan: 1 }), `Overall ${so1(k.O)}`); },
    themPa(a, el) { const [id, c] = tach(a); hop(el, `<div class="cot">${B.nhan('PA', sel(`gh${c}-l`, DL.LOAI_PA, '', 'PA'))}${B.nhan('Hạn', sel(`gh${c}-h`, tuanSau, DL.cong(NAY, 14), 'Hạn'))}<div class="lb-nut">${nutLuu('Lưu', 'luuPa', a)}</div></div>`, { rong: 280, phai: true, ten: 'Thêm PA', lam: { luuPa() { const l = doc(`gh${c}-l`), h2 = doc(`gh${c}-h`); xoaNhap(`gh${c}-`); KHUNG.dongHop(); KHUNG.doi(() => DL.lam.themPa(+c, { loai: l, han: h2, ai: toi().id }), `${goiTen(DL.hv(+id))}: đã thêm ${l}`); } } }); },
    dongCase(a, el) { const [id, c] = tach(a); hop(el, `<div class="cot">${B.nhan('Kết quả', go(`gh${c}-k`, '', '', { ten: 'Kết quả' }))}<div class="lb-nut">${nutLuu('Đóng Case', 'luuDong', a)}</div></div>`, { rong: 300, phai: true, ten: 'Đóng Case', lam: { luuDong() { const t = doc(`gh${c}-k`); luuHop(`gh${c}-`, () => DL.lam.dongCase(+c, t), `${goiTen(DL.hv(+id))}: đã đóng Case`); } } }); },
    /* Báo cáo PH */
    mucBc(a) { const [id, p, i, m] = tach(a), h = DL.hv(+id), mm = { ...h.baoCao[p]?.muc }; if (i === '*') (DL.TIEU_CHI[p] || DL.TIEU_CHI.W2).forEach((_, j) => { mm[j] = m; }); else mm[i] = m; DL.lam.vietBaoCao(h.id, p, { muc: mm }); KHUNG.ve(); },
    luuBc(a) { const [id, p] = tach(a), nx = doc(`g${id}-bc${p}`); keBc(+id, p, () => DL.lam.vietBaoCao(+id, p, { nx, xong: true, khong: false }), `đã lưu ${p}`); },
    khongBc(a) { const [id, p] = tach(a); keBc(+id, p, () => DL.lam.vietBaoCao(+id, p, { khong: true }), `không báo cáo ${p}`); },
    chepBc(a) { const h = DL.hv(+a), s = [`Báo cáo ${L.baoCao.dot}, ${h.ten}`, ...L.baoCao.phans.filter((p) => h.baoCao[p]?.xong).map((p) => `${p === 'Chung' ? 'Chung' : DL.tenKy(p, L)}: ${h.baoCao[p].nx}`)].join('\n'); (navigator.clipboard?.writeText(s) || Promise.reject()).then(() => KHUNG.toast('Đã chép báo cáo'), () => KHUNG.toast('Máy không cho chép, hãy bôi đen để chép')); },
    datNhanh(a, el) { const ps = phanCuaToi(), so = (p) => DL.hvLop(L).filter((h) => hocBc(h) && !h.baoCao[p]).length; hop(el, `<div class="cot">${B.nhan('Phần', sel('gh-p', ps.map((p) => ({ ma: p, ten: `${p}, ${so(p)} HV trống` })), ps.find(so), 'Phần'))}${B.nhan('Mức cho HV còn trống', sel('gh-m', DL.MUC_BC.map((m) => ({ ma: m.ma, ten: m.ten })), 'kha', 'Mức'))}<div class="lb-nut">${nutLuu('Đặt', 'datLuu', '')}</div></div>`, { rong: 300, phai: true, ten: 'Đặt nhanh', lam: { datLuu() { const p = doc('gh-p'), m = doc('gh-m'), n = so(p); KHUNG.dongHop(); KHUNG.doi(() => { for (const h of DL.hvLop(L)) if (hocBc(h) && !h.baoCao[p]) DL.lam.vietBaoCao(h.id, p, { muc: Object.fromEntries((DL.TIEU_CHI[p] || DL.TIEU_CHI.W2).map((_, i) => [i, m])) }); }, `Đã đặt nháp ${p} cho ${n} HV`); } } }); },
    xuatBc(a, el) { const mot = +a ? DL.hv(+a) : null, ten = mot ? mot.ten : L.ma; hop(el, `<div class="cot"><label class="tich"><input type="checkbox" id="gh-d" checked><span>Ghi điểm</span></label><label class="tich"><input type="checkbox" id="gh-en"><span>Chỉ tiếng Anh</span></label><div class="lb-nut">${nutLuu('PDF', 'pdf', '')}${B.nut('Excel', { lam: 'excel' })}</div></div>`, { rong: 240, phai: true, ten: mot ? `Xuất báo cáo ${goiTen(mot)}` : 'Xuất báo cáo cả lớp', lam: {
      pdf() { const en = o1('#gh-en').checked; KHUNG.dongHop(); KHUNG.toast(`Đã tạo báo cáo ${ten}${en ? ' (EN)' : ''}.${mot ? 'pdf' : 'zip'}`); },
      excel() { const ps = L.baoCao.phans, d = o1('#gh-d').checked, en = o1('#gh-en').checked, l = luotDang()?.ma; KHUNG.dongHop(); taiCsv(`bao-cao-${mot ? mot.id : L.id}${en ? '-EN' : ''}`, [[en ? 'Student' : 'HV', ...(d ? [...DL.KY, 'Overall'] : []), ...ps.map((x) => en ? `${x === 'Chung' ? 'General' : x} comment` : `Nhận xét ${x}`)], ...(mot ? [mot] : DL.hvLop(L).filter(hocBc)).map((h) => [h.ten, ...(d ? [...DL.KY.map((k) => [].concat(DL.diemKy(h, l, k) ?? '').join('/')), DL.overall(h, l) ?? ''] : []), ...ps.map((p) => h.baoCao[p]?.khong ? en ? 'No report' : 'Không báo cáo' : h.baoCao[p]?.nx || '')])]); } } }); },
    luuTd(a) { const [id, w] = tach(a), h = DL.hv(+id), v = kyTd().map((k) => [k, o1(`#g${id}-td${k}${w}`) ? doc(`g${id}-td${k}${w}`) : null]).filter((x) => x[1] !== null); luu(h, () => { for (const [k, x] of v) if (x !== (doTd(h, w, k)?.chu || '')) DL.lam.ghiTienDo(L.id, h.id, w, k, x, toi().id); }, 'đã lưu', { sang: true, chu: true }); },
    /* Cuối khoá */
    ckBuoc(a, el) { const b = el.value; KHUNG.doi(() => DL.lam.luuCuoiKhoa(+a, { buoc: b || null, lopMoi: lopGoiY(b) }), '', { tai: taiO(+a) }); }, ckBuocNut(a) { const [id, b] = tach(a); DL.lam.luuCuoiKhoa(+id, { buoc: b, lopMoi: lopGoiY(b) }); KHUNG.ve(); },
    ckLop(a, el) { const v = el.value, h = DL.hv(+a); KHUNG.doi(() => DL.lam.luuCuoiKhoa(+a, { buoc: h.cuoiKhoa?.buoc || DL.goiYCuoi(h), lopMoi: v }), '', { tai: taiO(+a) }); },
    ckChot(a) { const h = DL.hv(+a); if (!ckSan(h)) return KHUNG.toast('Chọn lớp mới trước'); KHUNG.doi(() => chotCk([h]), `${goiTen(h)}: đã chốt`); },
    ckChotHet(a, el) { const hs = DL.hvLop(L).filter(ckLoat), con = DL.hvLop(L).filter((h) => h.cuoiKhoa?.tt !== 'chot' && !ckLoat(h)), b = (h) => h.cuoiKhoa?.buoc || DL.goiYCuoi(h); hop(el, `<div class="cot">${DL.BUOC_CUOI.map((x) => [x.ten, hs.filter((h) => b(h) === x.ma)]).filter((x) => x[1].length).map(([t, ds]) => `<div><b>${e(t)} <span class="so">${ds.length}</span></b><br><span class="mo">${e(ds.map(goiTen).join(', '))}</span></div>`).join('')}${con.length ? `<div><b class="vang">Để lại <span class="so">${con.length}</span></b><br><span class="mo">${e(con.map(goiTen).join(', '))}</span></div>` : ''}<div class="lb-nut">${nutLuu(`Chốt ${hs.length} HV`, 'chotHet', '')}</div></div>`, { rong: 380, phai: true, ten: 'Chốt cuối khoá', lam: { chotHet() { KHUNG.dongHop(); KHUNG.doi(() => chotCk(hs), `Đã chốt ${hs.length} HV`); } } }); }, ckHuy(a) { KHUNG.doi(() => DL.lam.huyCuoiKhoa(+a), 'Đã mở lại quyết định'); },
    ckLuu(a) { const [id, k] = tach(a), h = DL.hv(+id), b = h.cuoiKhoa?.buoc || DL.goiYCuoi(h), lm = h.cuoiKhoa?.lopMoi || lopGoiY(b); if (k === 'chot' && (!b || canLop(b) && !lm)) return KHUNG.toast(b ? 'Chọn lớp mới trước' : 'Chọn bước tiếp trước'); const v = { buoc: b, lopMoi: canLop(b) ? lm : '', tu: doc(`g${id}-cktu`) || '2027-01-04', lyDo: doc(`g${id}-ckly`), nhanXet: doc(`g${id}-cknx`), boTro: !!o1(`#g${id}-ckbt`)?.checked, banGiao: !!o1(`#g${id}-ckbg`)?.checked, ai: toi().id }; luu(h, () => { DL.lam.luuCuoiKhoa(+id, v); if (k === 'chot') DL.lam.chotCuoiKhoa([+id], toi().id); }, k === 'chot' ? 'đã chốt' : 'đã lưu nháp', k === 'chot' ? {} : { di: { hv: +id } }); },
    /* Lớp */
    gv(a, el) { const ks = Object.keys(L.gv), sua = la('leader') && !L.kt, gvs = DL.nguois.filter((x) => x.vai === 'gv'), d = (k) => { const cho = L.choDoi.find((c) => c.ky === k), ai = k === 'GVCN' ? L.gvcn : L.gv[k]; return `<div class="lb-gv"><span>${k === 'GVCN' ? 'GVCN' : e(DL.tenKy(k, L))}</span><span>${sua ? B.chon([{ ma: '', ten: 'Chưa có' }, ...gvs.map((g) => ({ ma: g.id, ten: g.ten }))], ai || '', { doi: 'doiGv', arg: k, ten: k }) : ai ? e(DL.tenNguoi(ai)) : '<span class="vang">Chưa có</span>'}${cho ? `<br><span class="phu">${e(DL.tenNguoi(cho.gv))} từ ${tuanChu(cho.tu)}</span>` : ''}</span></div>`; };
      const xl = la('leader', 'cx') && !L.kt; const dx = `<div class="lb-gv"><span>Xếp lịch</span><span>${xl ? B.chon([{ ma: '', ten: 'Chưa có' }, { ma: 'duong', ten: DL.tenNguoi('duong') }], L.xepLich || '', { doi: 'doiXl', ten: 'Người xếp lịch' }) : e(DL.tenNguoi(L.xepLich) || 'Chưa có')}</span></div>`, dg = ['GVCN', ...ks].map(d).join(''); hop(el, `${la('cx') ? dx + dg : dg + dx}${L.lich ? `<div class="lb-gv"><span>Lịch học</span><span>${e(L.lich)}, ${e(L.phong)}</span></div>` : ''}`, { rong: 380, ten: 'GV của lớp', lay: false, lam: { doiGv(k, o) { const v = o.value || null; KHUNG.dongHop(); KHUNG.doi(() => DL.lam.phanCong(L.id, k, v), v ? `${k}: ${DL.tenNguoi(v)}` : `${k}: bỏ GV`); }, doiXl(_, o) { const v = o.value || null; KHUNG.dongHop(); KHUNG.doi(() => DL.lam.xepLich(L.id, v), 'Đã đổi người xếp lịch'); } } }); },
    /* + Task của web: đang mở HV nào thì ghi luôn cho HV đó, chưa thì chọn HV trước. */
    menuTask(a, el) { const mo = (v) => () => { const di = (id) => KHUNG.di({ tab: null, nhap: null, nhieu: null, xem: null, hv: id, v }); if (tt.hv) return di(tt.hv); setTimeout(() => hop(el, `<div class="cot">${B.nhan('HV', B.chon([{ ma: '', ten: 'Chọn HV' }, ...hsCua().filter((h) => h.tt === 'hoc').map((h) => ({ ma: h.id, ten: h.ten }))], '', { id: 'gh-task', ten: 'HV' }))}<div class="lb-nut">${nutLuu('Tiếp', 'tiep', '')}</div></div>`, { rong: 300, phai: true, ten: MOI[v], lam: { tiep() { const id = +doc('gh-task'); if (!id) return loiO('gh-task', 'Cần chọn HV'); KHUNG.dongHop(); xoaNhap('gh-task'); di(id); } } })); };
      KHUNG.menu(el, [Q.caseKy.length && { ten: 'Case', lam: mo('moi-case') }, Q.vp && { ten: 'Vi phạm / Nhắc nhở', lam: mo('moi-vp') }, la('gv', 'gvbm', 'leader') && { ten: 'Tình hình học tập', lam: mo('bao') }, Q.goi && { ten: 'Hỏi tình hình học tập', lam: mo('hoi') }].filter(Boolean), { phai: true }); },
    baoTvv(a) { const h = DL.hv(+a), t = doc(`g${a}-bao`); if (!t) return loiO(`g${a}-bao`); luu(h, () => { const q = DL.lam.hoiTinhHinh(h.id, '', h.tvv); DL.lam.traLoi(q.id, t, toi().id); }, `đã báo ${ngan(h.tvv)}`, { di: { hv: h.id } }); },
    menuLop(a, el) { KHUNG.menu(el, [Q.lop && !L.kt && { ten: 'Thêm HV', lam: () => setTimeout(() => lam.themHv('', el)) }, { ten: 'Xuất Excel', lam: () => taiCsv(L.id, [['HV', 'Target', ...DL.KY, 'Overall', 'Thi'], ...DL.hvLop(L).map((h) => { const l = luotDang().ma; return [h.ten, h.target.O || h.target.chu, ...(la('cx') ? DL.KY.map(() => '') : DL.KY.map((k) => [].concat(DL.diemKy(h, l, k) ?? '').join('/'))), la('cx') ? '' : DL.overall(h, l) ?? '', h.thi.ngay || '']; })]) }, { ten: 'Lịch sử lớp', lam: () => setTimeout(() => hop(el, `<ul class="lb-ls">${DL.lichSu.filter((x) => x.lop === L.id).sort((x, y) => y.ngay.localeCompare(x.ngay)).filter((x, i) => i < 12 || x.hvCu && Q.lop).map((x) => `<li><span class="so mo">${B.ngay(x.ngay)}</span><span>${x.hv ? `<b>${e(DL.hv(x.hv)?.ten || '')}</b> ` : ''}${e(x.viec)}</span>${x.hvCu && Q.lop ? B.nut('Khôi phục', { co: 'nho', lam: 'khoiPhuc', arg: x.id }) : `<span class="mo">${e(ngan(x.ai))}</span>`}</li>`).join('') || '<li>Chưa có</li>'}</ul>`, { rong: 460, phai: true, lay: false, ten: 'Lịch sử lớp', lam: { khoiPhuc(i) { const cu = DL.lichSu.find((y) => y.id === +i).hvCu; luuHop('gh-', () => { DL.hvs.push(cu); DL.lichSu.find((y) => y.id === +i).hvCu = null; lichSu(DL.hv(cu.id), 'Khôi phục HV'); }, `Đã khôi phục ${cu.ten}`, { hv: null, v: null }, { hv: cu.id, v: null }); } } })) },
      Q.lop && !L.kt && { ten: 'Kết thúc lớp', nguy: true, lam: () => { const id = L.id; KHUNG.doi(() => DL.lam.ketThucLop(id), `${L.ma} đã kết thúc`); } }, Q.lop && L.kt && { ten: 'Mở lại lớp', icon: 'hoan', lam: () => { const id = L.id; KHUNG.doi(() => DL.lam.moLaiLop(id), `${L.ma} đang học lại`); } }, Q.lop && { ten: 'Xoá lớp', nguy: true, tat: !!DL.hvLop(L).length, vi: DL.hvLop(L).length ? 'Chỉ lớp trống' : '', lam: () => lam.xoaLop() }], { phai: true }); },
    menuHv(a, el) {
      const h = DL.hv(+a), hoc = !L.kt, ft = DL.laFt(L), sauHop = (k) => () => setTimeout(() => lam[k](a, el));
      const nhom = [['Lớp', [
        hoc && Q.chuyen && !h.chuyenDi && { ten: 'Chuyển lớp', lam: () => lam.motHv(`${h.id}|chuyen`) }, hoc && la('gv') && { ten: 'Đề xuất chuyển lớp', lam: sauHop('dxChuyen') },
        hoc && Q.dung && h.tt === 'hoc' && { ten: 'Tạm dừng', lam: () => lam.motHv(`${h.id}|dung`) }, hoc && h.tt === 'tam-dung' && (Q.dung || la('tvv')) && { ten: 'Quay lại học', lam: () => lam.hocLai(h.id) }]],
      ['Thi thật', [
        hoc && Q.thi && ft && ['cho-kq', 'da-chot'].includes(h.thi.tt) && { ten: 'Ghi KQ thi', lam: () => KHUNG.di({ tab: null, v: 'kq-thi' }) },
        hoc && Q.thi && ft && !['khong-thi', 'co-kq'].includes(h.thi.tt) && { ten: 'Không thi', lam: () => KHUNG.doi(() => DL.lam.lichThi(h.id, { ngay: null, tt: 'khong-thi' }), `${goiTen(h)}: không thi`) }]],
      ['Hồ sơ', [
        hoc && !la('cx') && { ten: 'Lịch sử điểm', lam: () => KHUNG.di({ tab: 'phan-tich', v: null }) }, Q.thongTin && { ten: 'Sửa thông tin', lam: () => KHUNG.di({ tab: 'thong-tin', v: null }) },
        hoc && ft && la('leader', 'tvv') && { ten: 'Lộ trình FT', lam: sauHop('loTrinh') }, hoc && la('gv') && { ten: 'Đề xuất sửa', lam: sauHop('deXuat') }, tt.tab === 'bao-cao' && hocBc(h) && { ten: 'Xuất báo cáo', lam: sauHop('xuatBc') }, hoc && Q.lop && { ten: 'Xoá HV', nguy: true, lam: () => lam.xoaHv(a) }]]].map(([t, m]) => [t, m.filter(Boolean)]).filter((x) => x[1].length);
      KHUNG.menu(el, nhom.length > 1 ? nhom.flatMap(([t, m]) => [t, ...m]) : nhom.flatMap((x) => x[1]), { phai: true });
    },
    xoaHv(a) { const h = DL.hv(+a), ke = keTiep(h.id); KHUNG.doi(() => { lichSu(null, `Xoá HV ${h.ten}`); DL.lichSu[0].hvCu = h; DL.hvs.splice(DL.hvs.findIndex((x) => x.id === h.id), 1); }, `Đã xoá ${h.ten}`); const ht = nutHt(); KHUNG.di({ hv: ke, v: null }); ht?.addEventListener('click', () => KHUNG.di({ trang: 'lop', pa: 'lop-b', lop: h.lop, hv: +a, v: null })); },
    dxChuyen(a, el) { const g = `gh${a}-c`, ds = DL.lops.filter((x) => !x.kt && x.id !== L.id && x.loai === L.loai).map((x) => ({ ma: x.ma, ten: x.ma })); hop(el, `<div class="cot">${B.nhan('Lớp mới', sel(`${g}l`, ds, ds[0].ma, 'Lớp mới'))}${B.nhan('Lý do', oChu(`${g}y`, '', '', { ten: 'Lý do' }))}<div class="lb-nut">${nutLuu('Gửi Head', 'guiCh', a)}</div></div>`, { rong: 300, phai: true, ten: 'Đề xuất chuyển lớp', lam: { guiCh() { const l = doc(`${g}l`), y = doc(`${g}y`); luuHop(g, () => lichSu(DL.hv(+a), `Đề xuất chuyển sang ${l}${y ? `: ${y}` : ''}`), `${goiTen(DL.hv(+a))}: đã gửi Head`); } } }); },
    loTrinh(a, el) { const h = DL.hv(+a); hop(el, `<div class="cot">${B.chon([{ ma: '', ten: 'Chưa chọn' }, ...['LT1', 'LT2', 'LT3'].map((x) => ({ ma: x, ten: x }))], h.loTrinh || '', { id: `gh${a}-lt`, ten: 'Lộ trình FT' })}<div class="lb-nut">${nutLuu('Lưu', 'luuLt', a)}</div></div>`, { rong: 240, phai: true, ten: 'Lộ trình FT', lam: { luuLt() { const v = doc(`gh${a}-lt`); luuHop(`gh${a}-lt`, () => { DL.hv(+a).loTrinh = v; }, `${goiTen(h)}: ${v || 'bỏ lộ trình'}`); } } }); },
    deXuat(a, el) {
      const g = `gh${a}-s`, h = DL.hv(+a), ft = DL.laFt(L), oGt = (m) => m === 'Target' ? sel(`${g}t`, ft ? BUOC_TG : Object.values(CAP_KE), ft ? so1(h.target.O) : h.target.chu, 'Giá trị mới') : m === 'Lộ trình FT' ? sel(`${g}l`, [{ ma: '', ten: 'Chọn' }, 'LT1', 'LT2', 'LT3'].map((x) => x.ma === '' ? x : { ma: x, ten: x }), h.loTrinh || '', 'Giá trị mới') : oChu(`${g}v`, 'Ngày sinh 12/03/11', '', { ten: 'Giá trị mới' }), m0 = nhap[`${g}m`] || 'Target';
      hop(el, `<div class="cot">${B.nhan('Sửa', sel(`${g}m`, ['Target', ...(ft ? ['Lộ trình FT'] : []), 'Thông tin'], 'Target', 'Sửa'))}<label class="nhan"><span>Giá trị mới</span><span class="lb-gt">${oGt(m0)}</span></label>${B.nhan('Lý do', oChu(`${g}y`, '', '', { ten: 'Lý do' }))}<div class="lb-nut">${nutLuu('Gửi Head', 'guiDx', a)}</div></div>`, { rong: 300, phai: true, ten: 'Đề xuất sửa', lam: { guiDx() {
        const m = doc(`${g}m`), o = { Target: 't', 'Lộ trình FT': 'l' }[m] || 'v', v = doc(g + o), y = doc(`${g}y`); if (!v) return loiO(g + o); if (v === { Target: ft ? so1(h.target.O) : h.target.chu, 'Lộ trình FT': h.loTrinh }[m]) return loiO(g + o, 'Đang là giá trị này');
        luuHop(g, () => lichSu(DL.hv(+a), `Đề xuất ${m} ${v}${y ? `: ${y}` : ''}`), `${goiTen(DL.hv(+a))}: đã gửi Head`); } } });
      o1(`#${g}m`)?.addEventListener('change', (ev) => { o1('.lop-b-hop .lb-gt').innerHTML = oGt(ev.target.value); });
    },
    themHv(a, el) {
      const ft = DL.laFt(L); g = `gh${L.id}-`; let trung = '';
      hop(el, `<div class="cot">${B.nhan('Họ tên', oChu(`${g}t`, '', '', { ten: 'Họ tên' }))}${B.nhan('SĐT PH', oChu(`${g}s`, '', '', { ten: 'SĐT PH' }))}${ft ? B.nhan('Target', sel(`${g}tg`, BUOC_TG, '6.5', 'Target')) : ''}${B.nhan('TVV', sel(`${g}tv`, DL.nguois.filter((x) => x.vai === 'tvv').map((x) => ({ ma: x.id, ten: x.ten })), '', 'TVV'))}<div class="lb-nut">${nutLuu('Thêm', 'luuHv', '')}</div></div>`, { rong: 300, phai: true, ten: 'Thêm HV', lam: { luuHv() {
        const t = doc(`${g}t`), so = soDt(doc(`${g}s`)), tvv = doc(`${g}tv`), O = ft ? Number(doc(`${g}tg`)) : 0; if (!t) return loiO(`${g}t`); if (so === null) return loiO(`${g}s`, LOI_SDT);
        if (trung !== t && DL.hvLop(L).some((h) => DL.khong(h.ten) === DL.khong(t))) { trung = t; return loiO(`${g}t`, 'Trùng tên, Thêm lần nữa để tạo'); }
        const id = Math.max(...DL.hvs.map((h) => h.id)) + 1, target = ft ? { O, L: O, R: O, W: O, S: O } : { chu: CAP_KE[L.ct] };
        luuHop(g, () => { DL.hvs.push({ id, ten: t, lop: L.id, tvv, target, dauVao: null, ns: null, truong: '', sdt: '', lienHe: { ten: '', qh: '', sdt: so }, tt: 'hoc', vao: NAY, diem: {}, thi: { ngay: null, thang: null, tt: 'chua-chot', ghiChu: '', kq: null }, buoc: null, chuyenTu: null, chuyenDi: null, tamDung: null, tienDo: {}, baoCao: {}, cuoiKhoa: null, ghiChuTvv: '', huongTiep: '' }); lichSu(DL.hv(id), 'Thêm HV'); }, `Đã thêm ${t}`, { hv: null }, { hv: id, v: null }); } } });
    },
    xoaLop() { const id = L.id, ma = L.ma; KHUNG.doi(() => { DL.lops.splice(DL.lops.findIndex((x) => x.id === id), 1); }, `Đã xoá ${ma}`); const ht = nutHt(); KHUNG.di({ trang: 'ds', lop: null }); ht?.addEventListener('click', () => KHUNG.di({ trang: 'lop', pa: 'lop-b', lop: id })); },
    /* Chọn nhiều */
    motHv(a) { const [id, v] = tach(a); chonNhieu = new Set([+id]); motTu = +id; KHUNG.di({ nhieu: 1, hv: null, v }); },
    tichHv(a) { chonNhieu.has(+a) ? chonNhieu.delete(+a) : chonNhieu.add(+a); KHUNG.ve(); }, tichHet() { const p = dungDs().phang.map((x) => x.h.id); p.every((i) => chonNhieu.has(i)) ? chonNhieu.clear() : p.forEach((i) => chonNhieu.add(i)); KHUNG.ve(); }, thoiNhieu() { xongNhieu(); },
    nhieuChuyen() { const c = chupO(), ids = [...chonNhieu], l = doc('gn-lop'), tu = doc('gn-tu'), bg = !!o1('#gn-bg')?.checked, ma = DL.lop(l).ma, dan = ids.map((i) => [i, doc(`gn-bg${i}`)]); KHUNG.doi(() => { DL.lam.chuyenLop(ids, { lop: l, tu, banGiao: bg, ai: toi().id }); for (const [i, c] of dan) DL.hv(i).chuyenDi.dan = c; }, `Chuyển ${ids.length} HV sang ${ma} từ ${tuanChu(tu)}`); xongNhieu(c); },
    nhieuHuy() { const ids = [...chonNhieu].filter((i) => DL.hv(i).chuyenDi); KHUNG.doi(() => DL.lam.huyChuyen(ids), `Đã huỷ chuyển ${ids.length} HV`); },
    nhieuDung(k) { const c = chupO(), ids = [...chonNhieu], ly = doc('gn-ly'), den = k === 'dung' ? docNgay(doc('gn-den')) : null; if (k === 'dung' && !den) return loiO('gn-den', 'dd/mm/yy'); if (den && den < NAY) return loiO('gn-den', 'Ngày đã qua'); KHUNG.doi(() => { DL.lam.tamDung(ids, { den, lyDo: ly || 'Không ghi', ai: toi().id }); if (k === 'ket') for (const i of ids) { DL.hv(i).tamDung = null; DL.hv(i).tt = 'xong'; } }, k === 'dung' ? `Tạm dừng ${ids.length} HV` : `Kết thúc học ${ids.length} HV`); xongNhieu(c); },
  };
  /* Rời chọn nhiều: đi từ một HV thì về HV đó. */
  function xongNhieu(c) { const ve1 = motTu && chonNhieu.size === 1 && chonNhieu.has(motTu) ? motTu : null, ht = c && nutHt(); xoaNhap('gn-'); chonNhieu.clear(); motTu = 0; KHUNG.di({ nhieu: null, v: null, xem: ve1 ? KHUNG.tt.xem || null : null, hv: ve1 }); ht?.addEventListener('click', () => traO(c)); }
  function chotCk(hs) { for (const h of hs) { const b = h.cuoiKhoa?.buoc || DL.goiYCuoi(h); DL.lam.luuCuoiKhoa(h.id, { buoc: b, lopMoi: canLop(b) ? h.cuoiKhoa?.lopMoi || lopGoiY(b) : '' }); } DL.lam.chotCuoiKhoa(hs.map((h) => h.id), toi().id); }
  /* Báo cáo PH: lưu xong thì sang HV kế cùng phần; hết phần thì sang phần kế. */
  function keBc(id, p, fn, chu) {
    const c = chupO(); delete nhap[`g${id}-bc${p}`]; const ds = dungDs().phang.map((x) => x.h).filter(hocBc); KHUNG.doi(fn, `${goiTen(DL.hv(id))}: ${chu}`);
    const i = ds.findIndex((h) => h.id === id), vong = [...ds.slice(i + 1), ...ds.slice(0, i + 1)].map((h) => DL.hv(h.id)); let ke = vong.find((h) => !bcXong(h, p)), q = p; if (!ke) for (q of phanCuaToi()) { ke = vong.find((h) => !bcXong(h, q)); if (ke) break; }
    gocNhom = 1; veChu = true; const ht = nutHt(); KHUNG.di({ hv: ke ? ke.id : null, p: ke ? q : null }); ht?.addEventListener('click', () => traO(c));
  }
  function taiCsv(ten, hang) { const s = `﻿${hang.map((r) => r.map((x) => `"${String(x ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n')}`, a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([s], { type: 'text/csv;charset=utf-8' })); a.download = `${ten}.csv`; a.click(); URL.revokeObjectURL(a.href); KHUNG.toast('Đã tải tệp Excel'); }

  /* ---------- vẽ ---------- */
  function ve(goc, t0) {
    const l2 = DL.lop(t0.lop) || DL.lops[0]; if (L && L.id !== l2.id) { chonNhieu.clear(); dong = null; } L = l2; tt = { ...t0 }; Q = quyen(); tinhViec();
    const tabs = dsTab(); if (!tabs.some((x) => x.ma === tt.tab)) tt.tab = tabs[0].ma; if (la('cx', 'tvv') || L.kt || tt.tab !== 'hoc-vien' || !Q.diem.length) tt.nhap = null; if (L.kt || !Q.chuyen) tt.nhieu = null;
    const h = tt.hv ? DL.hv(tt.hv) : null, hv = h && h.lop === L.id && !tt.nhieu ? h : null; tt.hv = hv ? hv.id : null; if (hv) tt.nhap = null;
    const D = dungDs(), cot = hv || tt.nhieu ? null : cotLop(), luoi = cot ? `style="--cot:${cot.map((c) => `minmax(0,${c.rong || '1fr'})`).join(' ')}"` : '';
    goc.innerHTML = `<div class="lop-b-goc${cot ? ' ca' : ''}${tt.nhap ? ' nhap' : ''}" ${luoi}>${dauTrang()}<div class="lb-tabs">${B.tabs(tabs.map((x, i) => ({ ...x, di: `tab=${i ? x.ma : ''}&xem=&v=&nhap=&p=` })), tt.tab)}</div>
      <div class="lb-than"><div class="lb-trai" data-khu="lua-hv">${dauDs(D)}</div>${cot ? `<div class="lb-dai">${daiLop()}</div><div class="lb-cots">${cot.map((c) => `<div class="lb-c ${c.kieu || ''}${c.bat ? ' bat' : ''}">${e(c.ten)}${c.phu ? ` <span class="mo">${e(c.phu)}</span>` : ''}</div>`).join('')}</div>` : ''}${danhSach(D, cot)}
      ${cot ? '' : `<section class="lb-pane" aria-label="Chỗ làm">${hv ? paneHv(hv, D) : paneNhieu()}</section>`}</div></div>`;
  }
  document.addEventListener('khung-ve-xong', (ev) => {
    if (ev.detail.tt.pa !== 'lop-b') return; const g = o1('.lop-b-goc'); if (!g) return;
    const c = o1('[data-chon]', g); if (c) { const ds = c.closest('.lb-ds'), a = c.getBoundingClientRect(), b = ds.getBoundingClientRect(); if (a.top < b.top + 90) ds.scrollTop -= b.top + 90 - a.top; else if (a.bottom > b.bottom - 8) ds.scrollTop += a.bottom - b.bottom + 8; }
    if (gocNhom && c) { const x = veChu && o1('.lb-pane-than textarea', g) || o1('.lb-ten', c); x.focus({ preventScroll: true }); o1('.lb-pane-than', g).scrollTop = 0; } gocNhom = 0; veChu = false;
  });
  document.addEventListener('click', (ev) => {
    if (KHUNG.tt.pa !== 'lop-b') return; const t = ev.target;
    if (t.closest?.('[data-k="phim"]')) { const x = o1('.k-hop'); if (x) { x.setAttribute('aria-label', 'Trợ giúp'); const m = { '↑ ↓': 'HV trước, HV sau', Enter: 'Mở HV, sang ô trống', Esc: 'Đóng hộp, về cả lớp' }; for (const d of x.querySelectorAll('.hang')) { const k = d.querySelector('b')?.textContent; d.querySelector('b').style.cssText = 'width:84px;flex:none'; if (m[k]) d.querySelector('span').textContent = m[k]; }
      x.insertAdjacentHTML('beforeend', [['Ctrl Enter', 'Lưu, tới nút kết quả'], ['', 'Từ viết tắt'], ['SOS tạm', 'Còn thiếu điểm'], ['RP', 'Báo PH về vi phạm'], ['WL', 'Thư cảnh báo'], ['+ M', 'Kèm meeting CX/GĐCN'], ['PA', 'Phương án']].map(([a, b]) => !a ? `<div class="h3" style="margin:10px 0 4px">${b}</div>` : `<div class="hang" style="min-height:30px"><b style="width:84px;flex:none">${a}</b><span>${b}</span></div>`).join('')); } return; }
    const o = t.closest?.('.lop-b-goc.ca:not(.nhap) .lb-dong:not(.ca-lop) > .lb-c'); if (!o || t.closest('button, input, select, textarea, a, label') || String(getSelection())) return;
    KHUNG.di({ hv: +o1('[data-muc]', o.parentElement).dataset.muc, v: null });
  });
  document.addEventListener('focusin', (ev) => { if (ev.target.matches?.('.lb-pane :is(input, textarea)[id]')) oCuoi = ev.target.id; });
  document.addEventListener('change', (ev) => { if (ev.target.matches?.('.lop-b-hop select[id], .lb-pane select[id]')) nhap[ev.target.id] = ev.target.value; }, true);
  /* Enter trong ô của bảng: ô trống kế cùng cột. Ctrl Enter: nút chính của chỗ làm. Esc: về cả lớp. */
  document.addEventListener('keydown', (ev) => {
    const g = o1('.lop-b-goc'); if (!g || KHUNG.tt.pa !== 'lop-b') return; const t = ev.target;
    if (ev.key === 'Enter' && t.closest?.('.lop-b-hop') && (ev.ctrlKey || ev.metaKey || t.matches('input:not([type=checkbox])'))) { ev.preventDefault(); o1('.nut.chinh', t.closest('.lop-b-hop'))?.click(); return; }
    if (ev.key === 'Escape' && t.matches?.('input[aria-invalid]') && t.dataset.lam) { ev.preventDefault(); ev.stopPropagation(); if (t.dataset.lam === 'ghiDiem') delete nhap[`d${t.dataset.arg}`]; boLoi(t); t.value = t.defaultValue; KHUNG.ve(); return; }
    if (ev.key === 'Escape' && t.matches?.('input[data-lam]') && t.value !== t.defaultValue) { ev.preventDefault(); ev.stopPropagation(); t.value = t.defaultValue; return; }
    if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey)) { const n = o1('.lb-pane .nut.chinh', g); ev.preventDefault(); if (n) n.click(); else o1('.lb-viec .lb-nut .nut', g)?.focus(); return; }
    if ((ev.key === 'Enter' || ev.key === 'Tab' && !ev.shiftKey && t.dataset?.lam === 'ghiDiem') && t.matches?.('input[data-cot]')) {
      const diem = t.dataset.lam === 'ghiDiem', all = [...g.querySelectorAll('input[data-cot]')], cot = all.filter((x) => x.dataset.cot === t.dataset.cot), i = cot.indexOf(t), sau = all.slice(all.indexOf(t) + 1), trong = (x) => !x.value && x.placeholder !== 'Huỷ' && x !== t;
      if (diem && t.value !== t.defaultValue) { t.dispatchEvent(new Event('change', { bubbles: true })); if (t.hasAttribute('aria-invalid')) { if (ev.key === 'Enter') { ev.preventDefault(); t.select(); } return; } }
      const n = ev.shiftKey ? cot[i - 1] : !diem ? cot[i + 1] : ev.key === 'Tab' ? sau.find(trong) || all.find(trong) : cot.slice(i + 1).find(trong) || sau.find(trong) || all.find(trong);
      if (!n && ev.key === 'Tab') return; ev.preventDefault(); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } else t.blur(); return; }
    if (ev.key === 'Escape' && !o1('.k-hop, .k-panel, .k-phu') && KHUNG.tt.hv) { if (t.matches?.('textarea, input')) o1('[data-chon] .lb-ten', g)?.focus(); else KHUNG.di({ hv: null, v: null }); }
  }, true);
  PA.them({ ma: 'lop-b', trang: 'lop', ten: 'B · Bàn làm việc', loi: 'Danh sách đứng yên bên trái, làm xong một HV tự sang HV kế', troGiup: {
    gv: [['Làm ngay', 'HV gấp lên đầu, dưới tên là lý do.'], ['Lưu, HV tiếp', 'Lưu rồi mở HV gấp kế; Hoàn tác đưa về HV cũ.']],
    gvbm: [['Nhập điểm', 'Chỉ mở ô kỹ năng của bạn; Enter sang ô trống kế.'], ['+ Task', 'Thêm Case, vi phạm hoặc báo tình hình cho TVV.']],
    tvv: [['Cần nói', 'Bỏ tích điều chưa nói, việc đó vẫn còn.'], ['Hẹn gọi lại', 'Sửa ngày rồi bấm; HV chuyển sang nhóm chờ.']],
    leader: [['Lệch nhịp', 'Một bên đã xong, bên kia chưa làm.'], ['Làm thay', 'Mở đúng ô của người đang giữ việc.']],
    cx: [['Chuyển lớp', 'Chọn một HV, hoặc Chọn nhiều.']] }, doiLuat: [
    { ma: 'B1', khu: 'chi-tiet', nay: 'Lưu xong thì ở lại đúng chỗ, tự bấm sang HV khác', doi: 'Lưu xong, HV hết việc gấp thì tự mở HV kế, có Hoàn tác', viSao: 'Làm hết danh sách không phải tìm lại từng HV' },
    { ma: 'B2', khu: 'bang', nay: 'TVV mở lớp thấy mọi HV', doi: 'Mở ra là HV của mình, HV của TVV khác sau một lần bấm', viSao: 'TVV mở lớp để gọi PH của mình' },
    { ma: 'B3', khu: 'can-chu-y', nay: 'Khối Việc cần làm riêng, đếm theo loại việc', doi: 'Việc nằm trong danh sách HV, HV gấp lên đầu kèm lý do', viSao: 'Một HV nhiều việc chỉ gặp một lần' }], ve, lam, go: { nhap: (v, o) => { nhap[o.id] = v; if (o.hasAttribute('aria-invalid')) boLoi(o); } } });
})();
