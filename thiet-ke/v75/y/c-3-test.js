/* 3 · Trang Test. MỌI đường vào (menu, Công việc, Hồ sơ, Tổng quan, các màn ô chấm) đều vẽ bằng C.veTest: cùng một trang đầy đủ, chỉ khác lớp nào mở sẵn và cuộn tới.
   Ba tầng: tên mục (chữ trên nền trang) · hàng lớp (nền cha, tên đậm, vạch trái khi mở) · danh sách HV (nền con lõm xuống, chữ thường). */
const C = CHUNG.c, B = CHUNG.b, NHO = {}, TRUOC = 'W2 SEP', QUAN = 'Đặng Thanh Quân', F1 = 'MB FT 101', TEN_CN = { MB: 'Monbay', CP: 'Cẩm Phả' };
const V1 = '<svg class="c-tich1" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M2.5 6.2l2.3 2.3 4.7-4.9" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>';
/* tuần theo cách của web: mã theo tháng chứa thứ Năm ; ngày tính theo UTC cho khỏi lệch giờ */
const NG = 864e5, MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'], HNAY = Date.UTC(2026, 8, 14), so2 = (x) => String(x).padStart(2, '0');
const thu2 = (d) => d - ((new Date(d).getUTCDay() + 6) % 7) * NG, thangCua = (t2) => { const d = new Date(t2 + 3 * NG); return [d.getUTCFullYear(), d.getUTCMonth()]; };
const maTuan = (t2) => { const d = new Date(t2 + 3 * NG), y = d.getUTCFullYear(); return `W${Math.ceil(d.getUTCDate() / 7)} ${MON[d.getUTCMonth()]}${y === 2026 ? '' : ` ${y % 100}`}`; };
const tuanThang = (y, m) => { const ra = []; for (let t = thu2(Date.UTC(y, m, 1)); t < Date.UTC(y, m + 1, 1); t += 7 * NG) if (thangCua(t)[1] === m) ra.push(t); return ra; };
const tuMa = (s) => { const m = s.trim().toUpperCase().match(/^W([1-5]) ?([A-Z]{3})(?: ?(\d{2}))?$/), i = m ? MON.indexOf(m[2]) : -1; return i < 0 ? undefined : tuanThang(m[3] ? 2000 + +m[3] : 2026, i)[m[1] - 1]; };
const ngayCo = (d, nam = 1) => { const x = new Date(d); return `${so2(x.getUTCDate())}/${so2(x.getUTCMonth() + 1)}${nam ? `/${x.getUTCFullYear() % 100}` : ''}`; };
/* chọn tuần của web (WeekPicker gọn + lịch tuần LichNho): ‹ · mã tuần và khoảng ngày · › · Tuần này */
const thanhTuan = (tuan) => { const t = tuMa(tuan), nut = 'btn btn-sm h-9 flex-none', ben = (n, chu, dau) => `<button type="button" class="${nut} w-9 justify-center !px-0" data-di="${n}" aria-label="${chu} · ${maTuan(t + n * 7 * NG)}" title="${chu} · ${maTuan(t + n * 7 * NG)}">${dau}</button>`; return `<div class="k-moi flex min-w-0 items-center gap-2">${ben(-1, 'Tuần trước', '‹')}<button type="button" aria-haspopup="dialog" aria-expanded="false" data-chon-tuan class="field inline-flex h-9 w-auto min-w-0 items-baseline gap-2.5 !px-3 tabular-nums"><b class="whitespace-nowrap font-bold text-slate-100">${tuan}</b><span class="whitespace-nowrap text-xs text-slate-500">${ngayCo(t, 0)} – ${ngayCo(t + 6 * NG)}</span></button>${ben(1, 'Tuần sau', '›')}<button type="button" class="${nut} whitespace-nowrap" data-nay ${t === HNAY ? 'disabled' : ''}>Tuần này</button></div>`; };
const lichTuan = (neo, tuan, f) => {
  let [y, m] = thangCua(tuMa(tuan)); const DAU = 'btn btn-sm flex-none justify-center px-0 min-h-[32px] min-w-[32px]', mui = (lui) => `<svg aria-hidden="true" viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.75"><path d="${lui ? 'M10 4l-4 4 4 4' : 'M6 4l4 4-4 4'}"/></svg>`;
  const h = hopNho(neo, { nhan: 'Chọn tuần', rong: 320, than: `<div class="p-3"><div class="mb-2"><label class="label" for="c3-go">Gõ tuần hoặc ngày</label><input id="c3-go" class="field tabular-nums" autocomplete="off" placeholder="W4 SEP hoặc 28/09"><span class="mt-1 block text-xs text-late" role="alert" hidden></span></div><div class="mb-2 flex items-center justify-between gap-2"><button type="button" class="${DAU}" data-thang="-1" aria-label="Tháng trước">${mui(1)}</button><span class="text-[13px] font-semibold tabular-nums text-slate-200" aria-live="polite" data-ten></span><button type="button" class="${DAU}" data-thang="1" aria-label="Tháng sau">${mui()}</button></div><div data-ds role="group" class="flex flex-col gap-0.5"></div><div class="mt-2 flex flex-wrap items-center gap-1 border-t pt-2" style="border-color:var(--line)"><span class="mb-0.5 w-full text-xs font-semibold text-slate-500">Gần đây</span>${['Tuần này', 'Tuần trước', '2 tuần trước'].map((x, i) => `<button type="button" class="btn btn-sm tabular-nums" data-t="${HNAY - i * 7 * NG}" aria-pressed="${maTuan(HNAY - i * 7 * NG) === tuan}">${x}</button>`).join('')}</div></div>` });
  const ve = () => { $('[data-ten]', h).textContent = `Tháng ${m + 1}/${y}`; $('[data-ds]', h).innerHTML = tuanThang(y, m).map((t) => { const ma = maTuan(t), c = ma === tuan; return `<button type="button" data-t="${t}" aria-pressed="${c}" class="flex items-center justify-between gap-2 rounded-md border px-2.5 text-left text-[13px] tabular-nums min-h-[34px] ${c ? 'border-[color:var(--accent)] bg-[color:var(--accent-soft)] font-semibold text-slate-100' : 'border-transparent text-slate-200 bam'}"><span>${ma}${t === HNAY ? '<span class="font-semibold text-[color:var(--hong-chu)]"> · tuần này</span>' : ''}</span><span class="text-xs text-slate-500">${ngayCo(t)}</span></button>`; }).join(''); };
  const go = $('input', h), loi = $('[role=alert]', h), chon = (t) => { h.dong(); f(maTuan(t)); }; h.tuan = 1; neo.setAttribute('aria-expanded', 'true');
  go.addEventListener('input', () => { loi.hidden = true; }); go.addEventListener('keydown', (e) => { if (e.key !== 'Enter') return; e.preventDefault(); const n = go.value.trim().match(/^(\d{1,2})\/(\d{1,2})(?:\/(?:20)?(\d{2}))?$/), d = n && Date.UTC(n[3] ? 2000 + +n[3] : 2026, n[2] - 1, n[1]), t = n ? (new Date(d).getUTCMonth() === n[2] - 1 ? thu2(d) : undefined) : tuMa(go.value); if (t !== undefined) return chon(t); loi.textContent = 'Gõ như W4 SEP hoặc 28/09'; loi.hidden = false; });
  h.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.t) return chon(+b.dataset.t); m += +b.dataset.thang; if (m < 0) { m = 11; y--; } if (m > 11) { m = 0; y++; } ve(); });
  h.addEventListener('keydown', (e) => { const ds = $$('[data-ds] button', h), i = ds.indexOf(document.activeElement), n = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (i < 0 || !n) return; e.preventDefault(); if (ds[i + n]) return ds[i + n].focus(); $(`[data-thang="${n}"]`, h).click(); $$('[data-ds] button', h).at(n > 0 ? 0 : -1).focus(); });
  ve();
};
CHUNG.tuanUi = { thanh: thanhTuan, lich: lichTuan, them: (ma, n) => maTuan(tuMa(ma) + n * 7 * NG) }; /* Hồ sơ Lớp › Tiến độ dùng chung */
const lop = (t) => C.lop(t.lop), khoa = (t) => t.lop + t.tuan;
/* GV dạy cả Speaking lẫn kỹ năng khác: một người, thêm lượt thi tuần này của lớp mình để thấy mục Speaking đứng dưới */
C.TEST.push({ lop: 'CP FT 05', tuan: DL.tuan, dot: 'MT2', hv: ['Đặng Thu Vân', 'Mạc Đức Thắng'], thieu: { L: 2, R: 2, W1: 2, W2: 2, S: 2 }, han: C.TUAN[DL.tuan][1] });
C.VIEC[QUAN] ??= []; Object.defineProperty(SO_VIEC, QUAN, { enumerable: true, configurable: true, get: () => { const d = C.viec(QUAN); return [C.dem(d), C.dem(d.filter((v) => C.qua(v.han)))]; } });
/* tuần cũ của MB FT 101 để xem lại: đọc thẳng hồ sơ nhóm B. Không vào số đếm nào */
const HAN_CU = { 'W2 AUG': '19/08/26', 'W3 AUG': '26/08/26' }, TUAN_XEM = [...Object.keys(HAN_CU), ...C.ds];
const TEST_CU = !B ? [] : TUAN_XEM.filter((w) => !C.TEST.some((t) => t.lop === F1 && t.tuan === w)).flatMap((w) => {
  const ds = Object.values(B.HV).filter((h) => B.lopCua(h.ten) === F1).map((h) => [h.ten, h.luot.find((l) => l.tuan === w)?.mt]).filter((x) => x[1]).sort((a, b) => b[1].localeCompare(a[1])), khac = ds.findIndex((x) => x[1] !== ds[0][1]);
  return ds.length ? [{ lop: F1, tuan: w, dot: ds[0][1], hv: ds.map((x) => x[0]), thieu: {}, han: C.TUAN[w]?.[1] || HAN_CU[w], xem: 1, qua30: B.soTuan(w) <= B.QUA_30, ...(khac > 0 ? { dot2: ds[khac][1], tu2: khac } : {}) }] : [];
});
/* điểm đang có của một ô, đủ câu đúng, nhận xét, lịch sử ; phần hộp chấm vừa ghi giữ ở NHO_O */
const NHO_O = {}, khoaO = (...a) => a.join('|');
C.nhoO = (l, tuan, ten, k, d) => { NHO_O[khoaO(l, tuan, ten, k)] = d; };
C.o1 = (l, tuan, ten, k) => {
  const o = B?.HV[ten]?.luot.find((x) => x.tuan === tuan)?.kn[k], n = NHO_O[khoaO(l, tuan, ten, k)], them = (d) => (d && n && (n.v ?? null) === (d.v ?? null) ? { ...d, nx: n.nx, ls: n.ls, td: n.td, doi: n.doi, dl: n.dl, ng: n.ng } : d);
  const ls = (v) => [[/AUG/.test(tuan) ? '13/08/26' : '10/09/26', C.lop(l)?.day[k] || 'GV', `Nhập điểm ${v.toFixed(1)}`]];
  if (o) return them(o.diem || o.tt ? { v: o.diem ? +o.diem : undefined, cau: o.cau ? +o.cau : undefined, tt: o.tt || undefined, nx: o.nx, ls: o.diem ? ls(+o.diem) : [] } : null);
  const t = C.TEST.find((x) => x.lop === l && x.tuan === tuan), i = t ? t.hv.indexOf(ten) : -1, d = i < 0 ? null : C.diem(t, i, k); if (!d) return null;
  return them(d.vang ? { tt: /Vắng/.test(d.chu) ? 'vang' : /huỷ/.test(d.chu) ? 'huy' : 'xoa', ls: [] } : { v: d.v, cau: +(d.chu.match(/(\d+)\/40/) || [])[1] || undefined, ls: ls(d.v) });
};
/* nút chi nhánh: một dáng .o-cn cho mọi trang (css ở c-1-ds.css). cn '' = mọi chi nhánh */
const NGUOI = '<svg aria-hidden="true" viewBox="0 0 12 12" width="14" height="14"><circle cx="6" cy="4" r="2.1" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M1.9 10.6c.5-2.1 2.1-3.3 4.1-3.3s3.6 1.2 4.1 3.3" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>';
const nutTvv = (ds, nay, f) => { const b = html(`<button type="button" class="o-cn o-tvv k-moi ${nay ? 'o-cn-loc' : ''}" aria-haspopup="menu" aria-label="TVV: ${nay || 'Tất cả HV'}">${NGUOI}<span>${nay || 'Tất cả HV'}</span>${C.mui}</button>`); b.addEventListener('click', () => C.chon(b, 'TVV', [['', 'Tất cả HV'], ...ds.map((x) => [x, x])], nay, f)); return b; };
/* mẫu cho ba chỗ của web: bài chờ duyệt dời, MT cũ chưa nhập, lượt S Expert trong tuần */
const CHO_DOI = { 'MB FT 101W3 SEP': 1 }, MT_CU = { lop: F1, luot: [['MT1', 4], ['MT3', 1]] }, S_EX = { 'MB FT 105W3 SEP': [{ ten: 'Chu Minh Hiếu', ngay: '17/09', gv: THUTRANG, v: null }], 'MB FT 101W2 SEP': [{ ten: 'Trịnh Gia Bảo', ngay: '10/09', gv: THUTRANG, v: '7.0' }] };
C.nutCn = (cns, cn, f) => {
  const b = html(`<button type="button" class="o-cn ${cn ? 'o-cn-loc' : ''}" aria-haspopup="menu" aria-label="Chi nhánh: ${TEN_CN[cn] || 'Tất cả chi nhánh'}"><svg aria-hidden="true" viewBox="0 0 16 16" class="o-cn-ic h-[15px] w-[15px]" stroke-width="1.6"><path d="M8 14.2s4.8-4.1 4.8-7.7a4.8 4.8 0 1 0-9.6 0c0 3.6 4.8 7.7 4.8 7.7z"/><circle cx="8" cy="6.4" r="1.7"/></svg><span>${TEN_CN[cn] || 'Tất cả chi nhánh'}</span>${C.mui}</button>`);
  b.addEventListener('click', () => C.chon(b, 'Chi nhánh', [['', 'Tất cả chi nhánh'], ...cns.map((x) => [x, TEN_CN[x]])], cn, f)); return b;
};

C.veTest = (goc, bu, { vai, toi, het = false, ma }) => {
  const pg = $('main .page', goc), vung = $('#test-vung', pg), xem = /GĐCN/.test(vai), quanLy = /Head|GĐCN|Admin/.test(vai), chamHet = /Head|Admin/.test(vai);
  const dayS = (l) => l.day.S === toi, dayKhac = (l) => Object.entries(l.day).some(([k, ai]) => ai === toi && !/^(S|P)$/.test(k)), laS = C.LOP.some(dayS) || toi === 'Mạc Thùy Linh', chiS = laS && !C.LOP.some(dayKhac);
  const day = C.LOP.filter((l) => quanLy || l.gvcn === toi || Object.values(l.day).includes(toi)), rongDuoc = vai === 'GV' && laS && day.length > 0, chuNhiem = C.LOP.filter((l) => l.gvcn === toi).map((l) => l.ma);
  /* tuần mở sẵn như máy chủ (macDinhTest, N471): chỉ vai GV, có dạy mà không dạy Speaking → tuần trước ; mọi vai khác → tuần này */
  const MAC_DINH = vai === 'GV' && !laS && C.LOP.some(dayKhac) ? TRUOC : DL.tuan, st = (NHO[ma] ??= { tuan: MAC_DINH, loai: 'tat', cn: '', tab: 0, mo: null, dong: new Set(quanLy ? ['qua'] : []), thieu: {}, trong: false, tvv: '', rong: rongDuoc });
  /* GV Speaking chấm được Speaking của lớp khác: "Lớp tôi dạy | Mọi lớp", mở sẵn Mọi lớp (N471) */
  let ho; const datHo = () => { ho = !st.rong ? day : C.LOP.filter((l) => day.includes(l) || (l.loai === 'ft' && day.some((x) => x.cn === l.cn))); }; datHo();
  const cns = [...new Set(day.map((l) => l.cn))], tvvs = () => [...new Set(C.HV.filter((h) => ho.some((l) => l.ma === h.lop && (!st.cn || l.cn === st.cn))).map((h) => h.tvv).filter(Boolean))].sort();
  const hopL = (l) => ho.includes(l) && (st.loai === 'tat' || l.loai === st.loai) && (!st.cn || l.cn === st.cn);
  const T = (t) => (het && C.daThi(t) ? { ...t, het: 1 } : t), hien = (t, i) => !st.tvv || C.hv(t.hv[i])?.tvv === st.tvv, soHv = (t) => t.hv.filter((_, i) => hien(t, i)).length, trongHv = (t, i) => C.KN(lop(t)).some((k) => C.oTrong(t, i, k));
  const thieuT = (t) => (het && C.daThi(t) ? 0 : !st.tvv ? C.con1(t) : t.hv.reduce((s, _, i) => s + (hien(t, i) ? C.KN(lop(t)).filter((k) => C.oTrong(t, i, k)).length : 0), 0));
  /* no: phần còn phải chấm của người đang xem (quản lý: của cả lớp) */
  const no = (t) => (t.qua30 ? 0 : quanLy ? thieuT(t) : dayS(lop(t)) && !C.daThi(t) ? C.n(t, 'S') : het ? 0 : C.con1(t, toi));
  const xepLop = (ds) => [...ds].sort((a, b) => !!no(b) - !!no(a)); /* lớp còn bài đứng trước, còn lại giữ thứ tự */

  /* các mục của trang: [khoá, tên, danh sách lượt, quá hạn] */
  const cacMuc = () => {
    const ds = C.TEST.filter((t) => hopL(lop(t)) && soHv(t)), qua = ds.filter((t) => C.qua(t.han) && no(t)), conLai = [...ds, ...TEST_CU.filter((t) => hopL(lop(t)) && soHv(t))].filter((t) => !qua.includes(t)), cua = (w) => conLai.filter((t) => t.tuan === w);
    const ten = (w) => (w === DL.tuan ? `Tuần này · ${w}` : w === TRUOC ? `Tuần trước · ${w}` : w), macDinh = st.tuan === MAC_DINH && !quanLy;
    const phu = macDinh && MAC_DINH === DL.tuan ? ['phu', ten(TRUOC), cua(TRUOC).filter(no)] : null; /* mở ở tuần này: bài tuần trước còn phải chấm đứng dưới */
    return [...(qua.length ? [['qua', 'Quá hạn chấm', qua, 1]] : []), ...(ho.length ? [['chinh', ten(st.tuan), xepLop(cua(st.tuan)).filter((t) => !st.trong || thieuT(t))]] : []), ...(phu?.[2].length ? [phu] : [])];
  };
  const lopTrong = () => C.TEST.filter((t) => hopL(lop(t)) && t.tuan === st.tuan && soHv(t) && thieuT(t)), locTrong = (t) => st.trong && t.tuan === st.tuan;
  const chamDuoc = (t, i, k) => !xem && (chamHet || lop(t).day[k] === toi || (laS && C.laChung(t, i, k)));

  /* hàng lớp */
  const dauLop = (t) => {
    const m = st.mo.has(khoa(t)), n = thieuT(t), tong = soHv(t) * C.KN(lop(t)).length, cua = quanLy ? 0 : no(t), n2 = t.dot2 ? t.hv.filter((_, i) => i >= t.tu2 && hien(t, i)).length : 0, n1 = soHv(t) - n2, dotL = (d) => `<button type="button" class="lt-ma-dot c3-ld" data-dot title="Mở ${d}">${d}</button>`, doi = CHO_DOI[khoa(t)];
    return `<button type="button" class="c-mo" aria-expanded="${m}" aria-label="${m ? 'Thu gọn' : 'Mở'} ${t.lop}">${C.muiTen(m)}</button><button type="button" class="c-ten c3-ma" data-hsl="${t.lop}">${t.lop}${cns.length > 1 && !st.cn ? `<small class="k-moi">${TEN_CN[lop(t).cn]}</small>` : ''}</button><span class="c3-dot">${n1 ? `<span>${dotL(t.dot)} · ${n1} HV</span>` : ''}${n2 ? `<span>${dotL(t.dot2)} · ${n2} HV</span>` : ''}</span><b class="c-han ${n && !t.qua30 ? C.mauHan(t.han) : ''}">${t.han}</b><span class="c3-tdo"><span class="c3-tien"><span>${tong - n} / ${tong} bài</span><i style="--p:${Math.round((100 * (tong - n)) / tong)}%"></i></span>${doi ? `<span class="lt-tag-doi k-moi">${doi} bài chờ duyệt dời</span>` : ''}</span><span class="c3-con">${!n ? `<b class="c3-du">${V1} Đã chấm đủ</b>` : t.qua30 ? `Quá 30 ngày · ${n} bài` : cua ? `<b class="c-con">Bạn · ${cua} bài</b>` : quanLy ? `<b>Còn ${n} bài</b>` : `GV khác · ${n} bài`}</span>`;
  };
  function luoiFt(t0) {
    const t = T(t0), l = lop(t), ks = C.KN(l), sEx = (S_EX[khoa(t)] || []);
    return `<table class="c3-bang"><colgroup><col style="width:21%">${ks.map(() => '<col>').join('')}<col style="width:8%"><col style="width:8%"><col style="width:13%"></colgroup><thead><tr><th>Học viên</th>${ks.map((k) => `<th class="so ${l.day[k] === toi ? 'c-cua-toi' : ''}">${k}<small>${l.day[k] === toi ? 'Bạn' : k === 'S' && t.chung ? 'Chưa ai nhận' : l.day[k] || 'Chưa có GV'}</small></th>`).join('')}<th class="so">Kỳ vọng</th><th class="so">Overall</th><th>Kết quả</th></tr></thead><tbody>${t.hv.map((ten, i) => {
      if (!hien(t, i) || (locTrong(t) && !trongHv(t, i))) return '';
      const kv = C.kyVong(t, i), ds = ks.map((k) => C.diem(t, i, k)), o = ks.map((k, j) => {
        const d = ds[j], bam = chamDuoc(t, i, k), kh = `data-o="${t.lop}|${t.tuan}|${i}|${k}"`; if (!d) return `<td class="so">${bam ? `<button type="button" class="c-o trong" ${kh} aria-label="Chấm ${k} · ${ten}">${t.qua30 ? 'GV chưa chấm' : 'Chấm'}</button>` : t.qua30 ? '<span class="c-mo-nhat c3-nho">GV chưa chấm</span>' : '<span class="c-chua" aria-label="Chưa có điểm">–</span>'}</td>`;
        const doi = d.vang && NHO_O[khoaO(t.lop, t.tuan, ten, k)]?.doi, lopD = `c-diem ${d.vang ? '' : d.dat ? 'dat' : 'duoi'}`, chuD = `${d.dat && !d.vang ? V1 : ''}${d.chu}${doi ? `<small>→ ${doi}</small>` : ''}`;
        return `<td class="so">${bam ? `<button type="button" class="${lopD} c3-sua" ${kh} aria-label="Sửa ${k} · ${ten}">${chuD}</button>` : `<span class="${lopD}">${chuD}</span>`}</td>`;
      });
      const du = ds.every((d) => d && (!d.vang || d.bo)), co = ds.every((d) => d && !d.vang), yeu = [...new Set(ks.filter((k, j) => ds[j] && !ds[j].dat).map((k) => k[0]))], w = co ? Math.round(([ds[0].v, ds[1].v, Math.floor(((ds[2].v + 2 * ds[3].v) / 3) * 2) / 2, ds[4].v].reduce((s, x) => s + x, 0) / 4) * 2) / 2 : 0, h = C.hv(ten);
      const kq = !du ? (yeu.length ? '<span class="c-sos c-tam">SOS tạm</span>' : C.daThi(t) || t.xem ? '<span class="c-mo-nhat">Chưa đủ điểm</span>' : '') : kv == null ? '' : !yeu.length || (co && w >= kv) ? '<span class="c-dat">Đạt</span>' : C.sos((!t.xem && h.sos?.[0]) || Math.min(yeu.length, 3), (!t.xem && h.sos?.[1]) || yeu);
      return `<tr><td><span class="c-hang"><button type="button" class="c-ten" data-hv="${ten}">${ten}</button>${t.dot2 && i >= t.tu2 ? `<small>${t.dot2}</small>` : ''}</span></td>${o.join('')}<td class="so">${kv?.toFixed(1) || ''}</td><td class="so">${co ? `<b>${w.toFixed(1)}</b>` : ''}</td><td>${kq}</td></tr>${sEx.filter((x) => x.ten === ten).map((x) => `<tr class="c3-sex k-moi"><td><span class="inline-flex h-[22px] items-center whitespace-nowrap rounded border border-[color:var(--hong)] bg-[color:var(--hong-nen)] px-1.5 text-xs font-bold text-[color:var(--hong-chu)]">S Ex · ${x.ngay}</span></td><td colspan="${ks.length - 1}">${x.gv}</td><td class="so">${chamHet || x.gv === toi ? `<button type="button" class="${x.v ? 'c-diem c3-sua' : 'c-o trong'}" data-sex aria-label="Chấm S Ex · ${ten}">${x.v || 'Chấm'}</button>` : x.v ? `<b>${x.v}</b>` : '<span class="c-chua">–</span>'}</td><td colspan="3">${x.v ? 'không vào Overall' : ''}</td></tr>`).join('')}`;
    }).join('')}</tbody></table>`;
  }
  const luoi = (t) => (lop(t).loai === 'ft' ? luoiFt(t) : `<div data-thuong="${khoa(t)}"></div>`);
  const hangLop = (t) => `<article class="c3-lk ${st.mo.has(khoa(t)) ? 'mo' : ''}" aria-label="${t.lop} · ${t.tuan}"><div class="c3-lop" data-l="${khoa(t)}">${dauLop(t)}</div>${st.mo.has(khoa(t)) ? `<div class="c3-lom">${luoi(t)}</div>` : ''}</article>`;
  const dauCot = (c4) => `<div class="c3-dau k-moi"><span></span><span>Lớp</span><span>Đợt</span><span>Hạn chấm</span><span>${c4}</span><span>Còn lại</span></div>`;
  const demMuc = (ds) => { const n = ds.reduce((s, t) => s + (C.daThi(t) || quanLy || dayS(lop(t)) ? no(t) : 0), 0); return `${new Set(ds.map((t) => t.lop)).size} lớp${n ? ` · còn ${n} bài` : ''}`; };
  const muc = ([k, ten, ds, qua]) => { const dong = st.dong.has(k); return `<section class="c3-muc" aria-label="${ten}"><h2 class="c3-muc-h ${qua ? 'qua' : ''}"><button type="button" class="c-gap" data-kh="${k}" aria-expanded="${!dong}">${C.muiTen(!dong)}${ten}</button><span data-dem="${k}">${demMuc(ds)}</span></h2>${dong ? '' : ds.length ? `<div class="c3-ds">${dauCot('Tiến độ')}${ds.map(hangLop).join('')}${k === 'chinh' ? mtCu() : ''}</div>` : `<p class="c-trong c3-rong">Tuần ${st.tuan} ${st.trong ? 'không còn ô trống' : 'không có Test'}.</p>${k === 'chinh' ? mtCu() : ''}`}</section>`; };
  const mtCu = () => ((vai === 'Head' || chuNhiem.includes(MT_CU.lop)) && hopL(lop(MT_CU)) ? `<p class="c3-mtcu k-moi"><span>MT cũ chưa nhập · ${MT_CU.lop}:</span>${MT_CU.luot.map(([m, n], i) => ` <button type="button" class="link-nho" data-mtcu aria-label="Nhập ${m} cũ lớp ${MT_CU.lop}">${m} (${n} HV) ›</button>${i < MT_CU.luot.length - 1 ? ',' : ''}`).join('')}</p>` : '');
  /* Speaking chưa ai nhận: cùng dáng hàng lớp */
  const mucChung = () => {
    const ds = C.chung(), nhom = Object.values(ds.reduce((o, x) => { (o[khoa(x.t)] ??= { t: x.t, hv: [] }).hv.push(x); return o; }, {}));
    return `<section class="c3-muc" aria-label="Speaking chung"><h2 class="c3-muc-h"><button type="button" class="c-gap" data-kh="chung" aria-expanded="${!st.dong.has('chung')}">${C.muiTen(!st.dong.has('chung'))}Speaking chưa ai nhận</button><span>${ds.length ? `${ds.length} bài` : ''}</span></h2>${st.dong.has('chung') ? '' : !ds.length ? `<p class="c3-du">${V1} Đã chấm đủ</p>` : `<div class="c3-ds">${dauCot('')}${nhom.map(({ t, hv }) => { const kh = 'chung' + khoa(t), m = st.mo.has(kh); return `<article class="c3-lk ${m ? 'mo' : ''}"><div class="c3-lop" data-l="${kh}"><button type="button" class="c-mo" aria-expanded="${m}" aria-label="${m ? 'Thu gọn' : 'Mở'} ${t.lop}">${C.muiTen(m)}</button><button type="button" class="c-ten c3-ma" data-hsl="${t.lop}">${t.lop}</button><span class="c3-dot">${t.dot} · ${hv.length} HV</span><b class="c-han ${C.mauHan(t.han)}">${t.han}</b><span></span><span class="c3-con"><b class="c-con">${hv.length} bài</b></span></div>${m ? `<div class="c3-lom"><table class="c3-bang"><colgroup><col style="width:32%"><col style="width:26%"><col></colgroup><thead><tr><th>Học viên</th><th>Đợt</th><th class="so">S</th></tr></thead><tbody>${hv.map((x) => `<tr><td><button type="button" class="c-ten" data-hv="${x.ten}">${x.ten}</button></td><td>${x.dot}</td><td class="so"><button type="button" class="c-o trong" data-o="${t.lop}|${t.tuan}|${t.hv.indexOf(x.ten)}|S" aria-label="Chấm S · ${x.ten}">Chấm</button></td></tr>`).join('')}</tbody></table></div>` : ''}</article>`; }).join('')}</div>`}</section>`;
  };

  const oThieu = () => { const cua = C.LOP.filter(hopL).map((l) => l.ma).filter((m) => quanLy || chuNhiem.includes(m)), cho = $('.c3-thieu-cho', vung); cho.replaceChildren(...(cua.length ? [C.khoiThieu({ het, lops: cua, cuaMinh: !quanLy, nho: st.thieu, toi: toiLop })] : [])); };
  const moHet = (ds) => ds.every((t) => st.mo?.has(khoa(t)));
  const ve = () => {
    tabs.forEach((x, i) => { const b = st.tab === i; x.setAttribute('aria-selected', b); ['border-[color:var(--accent)]', 'text-[color:var(--text)]'].forEach((c) => x.classList.toggle(c, b)); x.classList.toggle('border-transparent', !b); });
    if (st.tab === 1) { const n = quanLy ? NEN('test-head-kehoach') : laS ? NEN('test-gv-s-kehoach') : NEN('test-gv-lrw-kehoach'); vung.replaceChildren(...$('#test-vung', n).childNodes); C.nhuCu(vung, 'button, a'); return; }
    const ds = cacMuc(), hai = new Set(ho.map((l) => l.loai)).size > 1;
    st.mo ??= new Set(quanLy ? [] : [ds.flatMap((x) => x[2]).find(no)].filter(Boolean).map(khoa).concat(ho.length ? [] : C.chung().slice(0, 1).map((x) => 'chung' + khoa(x.t))));
    const chinh = ds.find((x) => x[0] === 'chinh')?.[2] || [], nTrong = new Set(lopTrong().map((t) => t.lop)).size, coL = [...C.TEST, ...TEST_CU].filter((t) => ho.includes(lop(t)) && (!st.cn || lop(t).cn === st.cn) && soHv(t) && (t.tuan === st.tuan || (C.qua(t.han) && no(t)))), soLop = (m) => new Set(coL.filter((t) => lop(t).loai === m).map((t) => t.lop)).size;
    vung.innerHTML = `<div class="c3-thieu-cho"></div>${ho.length ? `<div class="c-hang-loc c3-loc">${thanhTuan(st.tuan)}${hai ? `<span class="k-moi">${doan('Khung lớp', ['Tất cả', ...[['Fast Track', 'ft'], ['Lớp thường', 'th']].map(([x, m]) => `${x} <small class="c3-so">${soLop(m)}</small>`)], ['tat', 'ft', 'th'].indexOf(st.loai), 'loai')}</span>` : ''}<button type="button" class="nut-loc k-moi" data-trong aria-pressed="${st.trong}" title="${nTrong} lớp · ${lopTrong().reduce((s, t) => s + thieuT(t), 0)} bài chưa có điểm trong tuần">Còn trống · ${nTrong}</button>${rongDuoc ? `<span class="k-moi">${doan('Lớp', ['Lớp tôi dạy', 'Mọi lớp'], st.rong ? 1 : 0, 'rong')}</span>` : ''}${vai === 'Head' && chinh.length ? `<button type="button" class="btn btn-sm k-moi c3-het" data-het aria-pressed="${moHet(chinh)}">${moHet(chinh) ? 'Thu gọn tất cả' : 'Mở tất cả lớp'}</button>` : ''}</div>` : ''}${ds.map(muc).join('')}${laS && !quanLy ? mucChung() : ''}`;
    const them = (b) => { const h = $('.c3-het', vung); h ? h.before(b) : $('.c3-loc', vung).append(b); };
    if (cns.length > 1) them(C.nutCn(cns, st.cn, (x) => { Object.assign(st, { cn: x, tvv: '' }); ve(); $('.o-cn', vung).focus(); }));
    if (quanLy) them(nutTvv(tvvs(), st.tvv, (x) => { st.tvv = x; ve(); $('.o-tvv', vung).focus(); }));
    $$('[data-thuong]', vung).forEach((o) => { const t = C.TEST.find((x) => khoa(x) === o.dataset.thuong); CHUNG.luoiThuong(o, { t: T(t), toi, vai, xem, an: (i) => !hien(t, i) || (locTrong(t) && !trongHv(t, i)), doi: () => capSo(t) }); });
    oThieu();
  };
  /* vừa lưu một ô gõ thẳng: chỉ đổi các con số, không vẽ lại lưới đang gõ */
  const capSo = (t) => { const o = $(`.c3-lop[data-l="${khoa(t)}"]`, vung); if (o) o.innerHTML = dauLop(t); cacMuc().forEach(([k, , ds]) => { const x = $(`[data-dem="${k}"]`, vung); if (x) x.textContent = demMuc(ds); }); oThieu(); C.soDau(); };
  const giuCuon = (f) => { const m = $('main', goc), y = m?.scrollTop; f(); if (m) m.scrollTop = y; };
  /* chấm hết phần của mình ở một lớp: hộp báo và nút sang lớp kế còn bài, như web */
  const hetPhan = (t) => {
    const o = $(`.c3-lop[data-l="${khoa(t)}"]`, vung), neo = o ? $('.c3-ma', o) : $('.c3-muc-h', vung); /* lớp quá hạn chấm xong thì rời mục, neo vào đầu mục */ if (!neo || $('.k-hop')) return; const ds = cacMuc().flatMap((x) => x[2]), i = ds.indexOf(t), ke = [...ds.slice(i + 1), ...ds.slice(0, i)].find((x) => x !== t && no(x) && (C.daThi(x) || quanLy || dayS(lop(x))));
    const h = hopNho(neo, { nhan: 'Đã xong phần của bạn', rong: 400, than: `<div class="k-moi grid gap-3 p-4"><p role="status" class="m-0 text-sm">Đã xong phần của bạn · ${t.lop}</p><div class="flex justify-end gap-2"><button type="button" class="btn" data-dong-hop>Đóng</button>${ke ? `<button type="button" class="btn btn-primary" data-ke>Lớp tiếp: ${ke.lop} ›</button>` : ''}</div></div>` });
    $('[data-ke]', h)?.addEventListener('click', () => { h.dong(); st.mo.delete(khoa(t)); toiLop(ke.lop, ke.tuan); }); ($('[data-ke]', h) || $('[data-dong-hop]', h)).focus();
  };
  /* xuống đúng lớp, đúng tuần: mở sẵn, tô sáng một nhịp */
  const sang = (kh) => { cacMuc().forEach(([k, , ds]) => ds.some((t) => khoa(t) === kh) && st.dong.delete(k)); st.dong.delete('chung'); st.mo = new Set([kh]); ve(); const o = $(`.c3-lop[data-l="${kh}"]`, vung); if (!o) return; o.parentElement.classList.add('c3-sang'); o.parentElement.scrollIntoView({ block: 'start' }); $('.c-mo', o).focus({ preventScroll: true }); const g = setTimeout(() => o.parentElement?.classList.remove('c3-sang'), 2600); khiRoi(() => clearTimeout(g)); };
  function toiLop(ma1, tuan) {
    const ds = [...C.TEST, ...TEST_CU].filter((t) => t.lop === ma1 && hopL(lop(t))), t = (st.trong = false, st.tvv = '', ds.find((x) => x.tuan === tuan)) || ds.find(no) || ds.find((x) => x.tuan === st.tuan) || ds[0]; if (!t) return ve();
    if (!cacMuc().some(([k, , x]) => k === 'qua' && x.includes(t))) st.tuan = t.tuan; /* ô tuần luôn nói đúng tuần vừa tới */ sang(khoa(t));
  }
  const tabs = $$('[role=tab]', pg); tabs.forEach((x, i) => x.addEventListener('click', () => { st.tab = i; ve(); }));
  C.nhuCu(pg, '[data-hd=test-xuat]');
  vung.addEventListener('click', (e) => {
    if (st.tab) return; const g = (s) => e.target.closest(s), b = g('button'), d = b?.dataset || {}; if (g('.c3-thieu') || g('.o-cn')) return;
    const doiTuan = (w, sel = '[data-chon-tuan]') => { st.tuan = w; st.mo = null; ve(); $(sel, vung).focus(); };
    if ('chonTuan' in d) { const h = $('.k-hop'); if (!h?.tuan) return lichTuan(b, st.tuan, doiTuan); h.dong(); return b.setAttribute('aria-expanded', 'false'); }
    if (d.di) return doiTuan(maTuan(tuMa(st.tuan) + d.di * 7 * NG), `[data-di="${d.di}"]`); if ('nay' in d) return doiTuan(DL.tuan);
    if ('trong' in d) { st.trong = !st.trong; if (st.trong) { st.dong.delete('chinh'); lopTrong().forEach((t) => st.mo.add(khoa(t))); } ve(); return $('[data-trong]', vung).focus(); }
    if (d.rong) { st.rong = d.rong === '1'; datHo(); st.mo = null; ve(); return $(`[data-rong="${d.rong}"]`, vung).focus(); }
    if ('het' in d) { const ds = cacMuc().find((x) => x[0] === 'chinh')[2], v = !moHet(ds); ds.forEach((t) => st.mo[v ? 'add' : 'delete'](khoa(t))); if (v) st.dong.delete('chinh'); ve(); return $('[data-het]', vung).focus(); }
    if ('dot' in d || 'mtcu' in d || 'sex' in d) return bao('Mở như web đang dùng');
    if (d.loai) { st.loai = ['tat', 'ft', 'th'][d.loai]; ve(); return $(`[data-loai="${d.loai}"]`, vung)?.focus(); }
    if (d.kh) { st.dong.has(d.kh) ? st.dong.delete(d.kh) : st.dong.add(d.kh); giuCuon(ve); return $(`[data-kh=${d.kh}]`, vung)?.focus({ preventScroll: true }); }
    if (d.hsl) return C.moLop(d.hsl); if (d.hv) return C.moHv(d.hv);
    if (d.o) { const [l, tu, i, k] = d.o.split('|'), t = [...C.TEST, ...TEST_CU].find((x) => x.lop === l && x.tuan === tu); const truoc = no(t); return C.cham(b, t, +i, k, () => { if (!vung.isConnected) return; giuCuon(ve); if (truoc && !no(t)) setTimeout(() => hetPhan(t), 0); }); }
    const o = g('.c3-lop'); if (o) { const kh = o.dataset.l; st.mo.has(kh) ? st.mo.delete(kh) : st.mo.add(kh); giuCuon(ve); $(`.c3-lop[data-l="${kh}"] .c-mo`, vung)?.focus({ preventScroll: true }); }
  });
  if (bu?.lop || bu?.chung) Object.assign(st, { tab: 0, loai: 'tat', cn: '', tuan: MAC_DINH, mo: null, trong: false, tvv: '' });
  if (bu?.lop) return toiLop(bu.lop, bu.tuan); if (bu?.chung && C.chung().length) return sang('chung' + khoa(C.chung()[0].t));
  ve();
};
const man = (id, ten, vai, nen, toi, o) => ({ id, ten, vai, nen, trang: 'test', toi, ve: (g, bu) => C.veTest(g, bu, { vai, toi, ma: id, ...o }) });
MAN('3', [
  { ...man('gvcn', 'Lớp chủ nhiệm còn thiếu', 'GVCN', '', HA), nen: 'v-lrw-truoc' }, { ...man('gv', 'GV dạy hai chi nhánh', 'GV', '', LINH), nen: 'v-lrw-truoc' }, { ...man('gvs', 'GV Speaking', 'GV', '', THUTRANG), nen: 'v-lrw-truoc' }, { ...man('gv-hai', 'GV dạy cả Speaking', 'GV', '', QUAN), nen: 'v-lrw-truoc' }, { ...man('gv-xong', 'GV đã chấm hết', 'GV', '', 'Võ Mỹ Duyên'), nen: 'v-lrw-truoc' }, { ...man('gv-moi', 'GV chưa có lớp', 'GV', '', 'Mạc Thùy Linh'), nen: 'v-lrw-truoc' },
  { ...man('head', 'Cả chi nhánh', 'Head', '', VY), nen: 'v-head-nay' }, { ...man('head-xong', 'Đã chấm đủ', 'Head', '', VY, { het: true }), nen: 'v-head-nay' }, { ...man('gdcn', 'Chỉ xem', 'GĐCN / CX', '', BINH), nen: 'v-head-nay' }, { ...man('admin', 'Cả chi nhánh', 'Admin', '', 'Đặng Thanh Tùng'), nen: 'v-head-nay' },
]);
