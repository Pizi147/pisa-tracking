/* Nguồn của khung việc: HV, mức SOS, kỹ năng, tên việc, hạn lấy từ danh sách vừa bấm (CHUNG.b, CHUNG.c), không ghi cứng ở nhóm A.
   A.dung(ten) dựng HV và tuyến từ các dòng việc của HV đó ; A.dongBo(ten) đưa thay đổi trong khung trở lại danh sách. */
const A = CHUNG.A, GOC = (A.GOC = structuredClone(A.HV)), NAY = '14/09/26', THU = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'], BA_MON = { L: 'Listening', R: 'Reading', W: 'Writing', S: 'Speaking' };
const ngay = (t) => { const [d, m, y] = t.split('/').map(Number); return new Date(2000 + y, m - 1, d); }, chuNgay = (d) => [d.getDate(), d.getMonth() + 1, d.getFullYear() % 100].map((x) => String(x).padStart(2, '0')).join('/');
const cong = (t, n) => { const d = ngay(t); d.setDate(d.getDate() + n); return chuNgay(d); }, so = (t) => +t.split('/').reverse().join(''), daQua = (t) => (so(t) > so(NAY) ? NAY : t);
/* tuần chứa ngày đó, tính theo thứ Năm ; thứ Sáu của một tuần */
A.tuanCua = (t) => { const d = ngay(t); d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7)); return `W${Math.ceil(d.getDate() / 7)} ${THU[d.getMonth()]}`; };
const thuSau = (w) => { const d = new Date(2026, THU.indexOf(w.slice(3)), 1); d.setDate(1 + ((11 - d.getDay()) % 7) + 7 * (+w[1] - 1) + 1); return chuNgay(d); };
/* Chủ nhật của tuần thứ n kể từ tuần có ngày t */
const chuNhat = (t, n = 0) => cong(t, ((7 - ngay(t).getDay()) % 7) + 7 * n);
/* kỳ Kết quả PA kế: 4 tuần từ tuần này, gặp tuần MT kế thì dừng ở đó ; hạn thứ Năm tuần sau */
A.kyMoi = (h) => { const dau = A.tuanCua(NAY), m = (h?.ke || '').match(/W\d [A-Z]{3}/)?.[0], t4 = cong(thuSau(dau), 21), het = m && so(thuSau(m)) >= so(NAY) && so(thuSau(m)) < so(t4) ? thuSau(m) : t4, w = A.tuanCua(het); return { ky: w === dau ? dau : `${dau} – ${w}`, han: cong(het, 6), tt: 'cho' }; };
/* Case mở ở lượt nào thì tính từ tuần của lượt đó */
A.ngayLuot = (h) => (h.tuan ? daQua(thuSau(h.tuan)) : NAY);
const ngoai = () => !['4', '5', '11'].includes(String(Y[yDang].so));
/* mỗi lần vào một màn của nhóm khác: dựng lại từ danh sách, rời màn thì trả */
let nap = false; const daGhi = {};
A.vao = () => { if (!ngoai() || nap) return; nap = true; A.datLai(); khiRoi(() => { nap = false; A.datLai(); }); };
/* các dòng việc của một HV */
const dongCua = (ten) => [...(CHUNG.b?.viec || []).filter((v) => !v.cho && ['case', 'sos', 'bg', 'ph'].includes(v.mo) && v.hv.some(([t]) => t === ten)).map((v) => ({ viec: v.viec, kn: v.kn, han: v.han, ai: v.ai })), ...Object.entries(CHUNG.c?.VIEC || {}).flatMap(([ai, ds]) => ds.filter((v) => /^mo(Case|Tuyen|BanGiao)$/.test(v.goi) && !v.xong && v.ds.includes(ten)).map((v) => ({ viec: v.viec, kn: v.kn || [], han: v.han, ai, luot: v.luot })))];
const BUOC_VIEC = { chon: 'Chọn bước SOS', ph: 'Trao đổi với PH', gap: 'GVCN gặp HV', lich: 'Xếp lịch họp', hop: 'Kết quả họp' }, laCase = (v) => /^(Mô tả Case|Xác nhận PA|Thêm PA|Kết quả PA)$/.test(v.viec);
/* PA ghi ở Hồ sơ HV ; ngày mở của tuyến cũ */
const nd2 = A.ghepNd, PA_HS = { 'Lê Quang Huy': { L: [nd2('Nghe lại một bài mỗi tuần', 'Chép lại đoạn sai'), '08/10/26'], W2: [nd2('Mỗi tuần viết một dàn ý', 'Nộp chữa trước buổi học')] }, 'Lý Minh Châu': { R: [nd2('Đọc có bấm giờ từng passage', 'Passage 3 không quá 20 phút')] }, 'Vũ Ngọc Lan': { L: [nd2('Nghe chép 15 phút mỗi buổi', 'Viết đúng chính tả')] }, 'Phạm Như Ngọc': { L: [nd2('Nghe chép 15 phút mỗi buổi', 'Viết đúng chính tả'), '01/10/26'] } }, MO_CU = { 'Lê Quang Huy': '09/07/26', 'Vũ Ngọc Lan': '25/08/26', 'Kiều Thu Trang': '14/09/26', 'Đặng Thu Hà': '20/07/26' };
const XIN_BO = (A.XIN_BO = { ten: 'Kiều Thảo Nhi', gap: 'Tuần trước đã gặp HV và mẹ, có biên bản', S: 'Thiếu 0.5, HV vừa đổi GV Speaking, đợi MT3' });
const lech = (d, kv) => (!d ? '' : +d < +kv ? '−' + (kv - d).toFixed(1) : 'Đạt');
const luotCua = (ten) => { const B = CHUNG.b, b = B?.HV[ten]; return b && (B.moiNhat(b) || b.luot[0]); };
const b0 = (ten) => (CHUNG.b?.HV[ten] ? ['–', ''] : undefined); /* HV chưa có lượt nào */
A.diemKn = (ten, k) => { const l = luotCua(ten); return l ? [l.kn[k]?.diem || '–', lech(l.kn[k]?.diem, l.kv)] : b0(ten); };
/* điểm và MT kế của HV, không dựng tuyến */
A.hvGoc = (ten, k) => { const l = luotCua(ten), ds = CHUNG.b?.HV[ten]?.luot, ke = l && ds[ds.indexOf(l) + 1]; return l ? { luot: l.mt, tuan: l.tuan, kv: l.kv, ke: ke ? `${ke.mt} · ${ke.tuan}` : '', kn: { [k]: A.diemKn(ten, k) } } : { luot: '', tuan: '', kv: '', ke: '', kn: { [k]: ['', ''] } }; };
/* BPXL đã xếp lịch: đúng một ô chữ, ghi tự do */
const LICH_HOP = (A.LICH_HOP = 'Họp chiều 18/09, 15:00, phòng 3. PH và HV đều nhận lời.');
const BUOC_MUC = (m) => ['ph', 'gap', 'hop'].slice(0, m);
A.dung = (ten, k) => {
  if (GOC[ten]) A.HV[ten] = structuredClone(GOC[ten]);
  const B = CHUNG.b, C1 = CHUNG.c, b = B?.HV[ten], c = C1?.hv?.(ten), goc1 = GOC[ten], ds = dongCua(ten), dinh = ten === 'Đinh Gia Huy';
  if (goc1?.koTvv && !goc1.m) return false; if (dinh && !ngoai()) return false; if (!b && !(c && (ds.length || (c.sos && !goc1)))) return false;
  k = k === 'W' ? 'W2' : k; const viecCs = ds.filter(laCase), chon = ds.some((v) => v.viec === BUOC_VIEC.chon); let h;
  if (b && goc1 && !b.sos) { h = A.HV[ten]; if (k) h.kn[k] ||= A.diemKn(ten, k) || ['5.5', '−0.5']; }
  else if (b) {
    const l = luotCua(ten) || { mt: '', tuan: '', kv: '', ov: '', kn: { W1: {}, W2: {} } }, ke = b.luot[b.luot.indexOf(l) + 1], duoi = (x) => l.kn[x]?.diem && +l.kn[x].diem < +l.kv, coW = viecCs.flatMap((v) => v.kn).filter((x) => x[0] === 'W'), w = coW.length ? coW : ['W1', 'W2'].filter(duoi);
    const kn = [...new Set([...b.sosKn.flatMap((x) => (x === 'W' ? (w.length ? w : ['W2']) : [x])), ...viecCs.flatMap((v) => v.kn), ...Object.keys(PA_HS[ten] || {}), ...(dinh ? ['R'] : []), ...(k ? [k] : [])])].sort((x, y) => 'LRWS'.indexOf(x[0]) - 'LRWS'.indexOf(y[0]) || x.localeCompare(y));
    h = { ten, lop: B.lopCua(ten), m: b.sos, luot: l.mt, tuan: l.tuan, ovr: l.ov, ovrL: lech(l.ov, l.kv), kv: l.kv, ke: ke ? `${ke.mt} · ${ke.tuan}` : goc1?.ke || `MT${+(l.mt[2] || 0) + 1}`, keKv: ke?.kv || (goc1 && !ke ? goc1.keKv : ''), tg: b.tg, buoc: BUOC_MUC(b.sos), kn: Object.fromEntries(kn.map((x) => [x, A.diemKn(ten, x)])), dat: Object.keys(BA_MON).filter((x) => !kn.some((y) => y[0] === x) && +(x === 'W' ? B.W(l) : l.kn[x]?.diem) >= +l.kv).map((x) => BA_MON[x]) };
    if (ten === 'Trịnh Bảo Ngọc') h.buoc = ['ph'];
  } else { h = goc1 ? A.HV[ten] : { ...A.hv(ten, k), macDinh: 0 }; if (ngoai()) h.koTvv = 0; h.lop = c.lop || h.lop; h.m = c.sos?.[0] || goc1?.m || 0; if (!goc1) h.buoc = BUOC_MUC(h.m); const l = !goc1 && c.sos && CHUNG.c.luotSos?.(c), kv = l?.kv || Math.max(...Object.values(l?.kn || {}).filter((x) => x?.v && !x.dat).map((x) => x.v)) + 0.5, tb = l && (l.kn.L.v + l.kn.R.v + Math.floor(((l.kn.W1.v + 2 * l.kn.W2.v) / 3) * 2) / 2 + l.kn.S.v) / 4, ov = l && (Math.round(tb * 2) / 2).toFixed(1); if (l) { Object.assign(h, { luot: l.dot, tuan: l.tuan, kv: kv.toFixed(1), ovr: ov, ovrL: lech(ov, kv), ke: C1.lop(h.lop).test, keKv: '', tg: c.target, kn: {} }); }
    (c.sos?.[1] || []).concat(viecCs.flatMap((v) => v.kn), k || []).forEach((x) => { x = x === 'W' ? 'W2' : x; h.kn[x] ||= l?.kn[x]?.v ? [l.kn[x].v.toFixed(1), lech(l.kn[x].v, kv)] : ['5.5', '−0.5']; }); if (l) h.dat = Object.keys(BA_MON).filter((x) => !Object.keys(h.kn).some((y) => y[0] === x)).map((x) => BA_MON[x]); }
  A.HV[ten] = h;
  const tim = (y) => ds.find((v) => v.viec.startsWith(BUOC_VIEC[y])), moi = ds.filter((v) => v.viec === 'Mô tả Case' || v.viec === BUOC_VIEC.gap), moNgay = MO_CU[ten] || (chon ? NAY : moi.length ? cong(moi.map((v) => v.han).sort((x, y) => so(x) - so(y))[0], -6) : h.tuan ? daQua(thuSau(h.tuan)) : NAY);
  const s = (A.ST[ten] = { mo: !chon, b: Object.fromEntries(h.buoc.map((x) => [x, true])), k: {}, ly: {}, xong: {}, kq: {}, duyet: '', theo: null, bl: [], nk: [], tep: [], c: {}, moNgay, hanB: { chon: ds.find((v) => v.viec === BUOC_VIEC.chon)?.han } });
  if (b) s.tvv = b.tvv || undefined; else if ((ngoai() || !goc1) && c.tvv != null) s.tvv = c.tvv; if (dinh) s.cl = { tich: 1, khop: 1 };
  /* bước không còn dòng việc = đã xong ; họp thì xét theo hạn của tuyến */
  if (!chon) ['ph', 'gap', 'lich', 'hop'].filter((y) => h.buoc.includes(y === 'lich' ? 'hop' : y)).forEach((y) => { const v = tim(y), han = v?.han || chuNhat(moNgay, y === 'hop' ? 1 : 0); s.hanB[y] = han; if (v) return; if (y !== 'hop' || so(han) < so(NAY)) s.xong[y] = daQua(B.daXong.find((x) => x.viec === 'Trao đổi với PH · SOS' && y === 'ph' && x.hv[0][0] === ten)?.han || cong(moNgay, { ph: 3, gap: 2, lich: 1, hop: 11 }[y])); });
  if (h.buoc.includes('hop') && s.xong.lich) s.kq.lichChu = LICH_HOP;
  Object.keys(h.kn).forEach((x) => {
    const v = viecCs.find((y) => y.kn.includes(x)), hs = PA_HS[ten]?.[x], cu = v ? v.viec !== 'Mô tả Case' : b ? !chon && (b.sosKn.includes(x[0]) || !!hs || dinh) : !chon && ((c.sos?.[1] || []).includes(x[0]) || viecCs.some((y) => y.viec === 'Kết quả PA')), cs = A.caseMoi(cu ? 'chay' : 'mota', x, h.ke), p = cs.pa[0];
    s.k[x] = true; s.c[x] = cs; if ((x === k && !v && !cu) || (v && /^(Mô tả Case|Thêm PA)$/.test(v.viec))) cs.moNgay = A.ngayLuot(h); if (v) { cs.han = v.han; cs.gv = v.ai; } if (hs) { p.nd = hs[0]; if (hs[1]) p.ky = [{ ky: 'Kỳ đang chạy', han: hs[1], tt: 'cho' }]; }
    if (v?.viec === 'Kết quả PA') { const den = A.tuanCua(cong(v.han, -7)), tu = A.tuanCua(cong(v.han, -28)); p.ky = [{ ky: `${so(thuSau(h.tuan)) < so(cong(v.han, -7)) && so(thuSau(h.tuan)) > so(cong(v.han, -28)) && MO_CU[ten] == null ? h.tuan : tu} – ${den}`, han: v.han, tt: 'no' }];
      /* Case mở từ lượt trước, MT vừa rồi đã đạt: chỉ còn ghi Kết quả cuối */
      if (b && !b.sos && parseFloat(h.kn[x][0]) >= +h.kv) { p.den = `${h.luot} · ${h.tuan}`; h.cuoi = { luot: p.den, diem: h.kn[x][0], kv: h.kv }; p.ky = [{ ky: 'Kết quả cuối', han: v.han, tt: 'no', cuoi: 1 }]; } }
    if (v?.viec === 'Xác nhận PA') { cs.tt = 'pa'; p.tt = 'cho'; } if (v?.viec === 'Thêm PA') { cs.tt = 'pa'; Object.assign(p, { tt: 'cho', loai: '', nd: '', quyChe: 0 }); }
    if (dinh) { cs.tu = HA; p.ky = [{ ky: h.tuan, tt: 'chuyen', ct: 'Chuyển lớp' }]; }
  });
  /* GVCN đã xin bỏ hai phần này, đang chờ Head: cùng một yêu cầu với thẻ ở màn Duyệt */
  if (ten === XIN_BO.ten) Object.assign(s, { mo: true, duyet: 'cho', b: { ...s.b, gap: false }, k: { ...s.k, S: false }, ly: { bgap: XIN_BO.gap, kS: XIN_BO.S } });
  daGhi[ten] = canLam(ten); return true;
};
/* việc còn phải làm của HV theo khung ; so với lần ghi trước thì biết dòng nào xong, dòng nào mới */
const canLam = A.canLam = (ten) => { const h = A.HV[ten], s = A.ST[ten]; if (!h || !s) return []; const d = (viec, ai, han, mo, k = '') => ({ viec, ai, han, mo, k, ma: [viec, k].join('|') }), gvcn = A.nguoi(h.lop).gvcn;
  if (s.cl?.khop) return s.bg && A.bgXong(ten, HA) ? [] : [d('Bàn giao sang MB FT RF 12', HA, '20/09/26', 'bg')]; if (h.m && !s.mo) return [d(BUOC_VIEC.chon, gvcn, A.hanSos(ten), 'sos')];
  return [...h.buoc.filter((y) => s.b[y]).flatMap((y) => (y === 'hop' ? ['lich', 'hop'] : [y])).filter((y) => !s.xong[y]).map((y) => d(y === 'ph' ? 'Trao đổi với PH · SOS' : BUOC_VIEC[y], (y !== 'ph' && s.ngB?.[y]) || { ph: A.tvv(ten) || 'Chưa có TVV', gap: gvcn, lich: XEPLICH, hop: BINH }[y], A.hanB(ten, y), y === 'ph' ? 'ph' : 'sos')), ...Object.keys(h.kn).filter((k) => s.k[k] && A.viecDs(ten, k)[2] === 'lam').map((k) => d(A.viecDs(ten, k)[0], A.gv(ten, k), A.viecDs(ten, k)[1], 'case', k))]; };
/* vừa gõ mô tả xong mà khung còn mở: danh sách giữ nguyên dòng Mô tả Case, rời khung mới đổi sang Xác nhận PA */
A.viecDs = (ten, k) => { const r = A.viecCase(ten, k); return A.ST[ten].c[k].vuaTa && r[0] === 'Xác nhận PA' ? ['Mô tả Case', r[1], r[2], r[3]] : r; };
A.roiTa = (v) => { const u = A.vua; if (!u || (v && v.ten === u.ten && v.kn === u.kn)) return; A.vua = null; const c = A.ST[u.ten]?.c[u.kn]; if (c?.vuaTa) { delete c.vuaTa; A.dongBo(u.ten); } };
document.addEventListener('dongkhung', () => A.roiTa(), true);
A.dongBo = (ten) => {
  if ((!ngoai() && !A.gan) || !daGhi[ten] || !A.ST[ten]) return; const cu = daGhi[ten], nay = canLam(ten), het = cu.filter((x) => !nay.some((y) => y.ma === x.ma)), moi = nay.filter((x) => !cu.some((y) => y.ma === x.ma)); if (!het.length && !moi.length) return; daGhi[ten] = nay;
  const B = CHUNG.b, h = A.HV[ten], coC = new Set(); /* việc trả lại đúng dòng có sẵn ở danh sách C thì không thêm dòng thứ hai */ Object.values(CHUNG.c?.VIEC || {}).flat().forEach((v) => { const nhom = v.ca || v.ds; if (!nhom.includes(ten)) return; const trung = (x) => x.viec.startsWith(v.viec) && (!x.k || v.kn?.includes(x.k)), x = het.some(trung), y = moi.some(trung); if (!x && !y) return; if (y) moi.filter(trung).forEach((o) => coC.add(o.ma)); /* dòng n HV: ai xong thì rút tên người đó */ if (nhom.length > 1) { v.ca = nhom; v.ds = nhom.filter((t) => (t === ten ? y : v.ds.includes(t))); v.xong = !v.ds.length; } else v.xong = x; });
  if (B?.HV[ten]) B.setViec((ds) => {
    ds = ds.flatMap((v) => { const cua = v.hv.find(([t]) => t === ten); if (!cua || v.cho) return [v]; const con = v.mo === 'case' ? v.kn.filter((k) => !het.some((x) => x.viec === v.viec && x.k === k)) : het.some((x) => x.viec === v.viec) ? null : v.kn; if (con && con.length === v.kn.length) return [v]; const khac = v.hv.filter((x) => x !== cua); return [...(khac.length ? [{ ...v, hv: khac }] : []), ...(con?.length ? [{ ...v, kn: con, hv: [cua] }] : [])]; });
    moi.filter((x) => !coC.has(x.ma)).forEach((x) => { const cung = (v) => !v.cho && v.viec === x.viec && v.ai === x.ai && v.han === x.han && v.luot === (x.mo === 'bg' ? '' : h.luot); let r = { cay: x.mo === 'ph' ? 'yt' : x.mo === 'bg' ? 'hs' : 'ht', viec: x.viec, luot: x.mo === 'bg' ? '' : h.luot, kn: x.k ? [x.k] : x.viec === BUOC_VIEC.chon ? [...new Set(Object.keys(h.kn).map((k) => k[0]))] : [], ai: x.ai, han: x.han, hv: [[ten, h.m]], mo: x.mo };
      const rieng = x.k && ds.find((v) => cung(v) && v.hv.length === 1 && v.hv[0][0] === ten); if (rieng) { ds = ds.filter((v) => v !== rieng); r = { ...rieng, kn: [...rieng.kn, x.k].sort() }; }
      const nhom = ds.find((v) => cung(v) && v.kn.join() === r.kn.join()); ds = nhom ? ds.map((v) => (v === nhom ? { ...v, hv: [...v.hv, ...r.hv] } : v)) : [...ds, r]; });
    return ds; });
  B?.veLai();
};
/* ---- cửa vào từ nhóm B, C ---- */
const toiCua = (x, vai, k) => { const o = A.chonToi(vai, x.ten, k); return x.toi ? { ...o, toi: x.toi } : o; };
const mo1 = (x, k) => { const co = A.ST[x.ten]?.c[k === 'W' ? 'W2' : k]; const s = A.moi(x.ten, k); if (ngoai()) { if (k && !co) daGhi[x.ten] = canLam(x.ten); /* TVV đã ghi xong ở khung của nhóm B */ if (CHUNG.b?.HV[x.ten] && s.mo && s.b.ph && !s.xong.ph && !CHUNG.b.viec.some((v) => v.mo === 'ph' && v.hv.some(([t]) => t === x.ten))) { s.xong.ph = NAY; daGhi[x.ten] = canLam(x.ten); } } return s; };
/* bấm dòng Case đã đóng ở Hồ sơ HV: đọc chính dòng đó, không mở Case mới */
const caseCu = (x) => { const r = !x.moi && window.event?.target?.closest?.('.hs-ca.xong'); if (!r) return null; const o = [...r.children], chuO = (e) => e?.textContent.trim() || '–'; A.moi(x.ten); return A.moKhung({ loai: 'caseCu', ten: x.ten, k: x.kn, khoang: chuO($('em', o[0])), ng: chuO(o[2].firstChild), pa: chuO(o[3]), kq: chuO($('.hs-ca-kq b', r)), ...toiCua(x, x.vai) }); };
CHUNG.moCase = (x) => { const cu = caseCu(x); if (cu) return cu; const s = mo1(x, x.kn), h = A.HV[x.ten]; if (x.moi && s.c[x.kn]?.tt === 'xong') s.c[x.kn] = { ...A.caseMoi('mota', x.kn, h.ke), moNgay: A.ngayLuot(h) }; if (h.m && !s.mo && ngoai()) return A.moKhung({ loai: 'sos', ten: x.ten, ...toiCua(x, x.vai) }); s.mo = true; const ks = Object.keys(s.c); if (!ks.length && !x.kn) return CHUNG.moCase({ ...x, kn: 'L' }); const t = toiCua(x, x.vai, x.kn), k = (x.kn === 'W' ? 'W2' : x.kn) || ks.find((y) => A.viecCase(x.ten, y)[2] === 'lam' && A.gv(x.ten, y) === t.toi) || ks.find((y) => A.viecCase(x.ten, y)[2] === 'lam') || ks[0]; return A.moKhung({ loai: 'case', ten: x.ten, kn: k, ...t }); };
CHUNG.moTuyen = (x) => { mo1(x); const h = A.HV[x.ten], s = A.ST[x.ten], t = toiCua(x, x.vai); if (!h.m) return CHUNG.moCase(x);
  /* bấm một dòng việc thì vào thẳng việc đó ; bấm tên tuyến thì vào cả tuyến */
  const caTuyen = window.event?.target?.closest?.('[data-tuyen],[data-mocmo]'), ds = x.viec || caTuyen || !x.toi ? [] : (CHUNG.b?.viec || []).filter((v) => v.mo === 'sos' && v.hv.some(([n]) => n === x.ten)), viec = x.viec || (ds.find((v) => v.ai === x.toi) || ds[0])?.viec, loai = s.mo && viec && Object.keys(BUOC_VIEC).find((y) => y !== 'chon' && viec.startsWith(BUOC_VIEC[y]) && h.buoc.includes(y === 'lich' ? 'hop' : y)); return A.moKhung({ loai: loai || 'sos', ten: x.ten, ...t }); };
