/* 9 · Phân tích › SOS: "Kỹ năng và phương án" thay "PA nào hiệu quả" */
const C = CHUNG.c, B = CHUNG.b;
/* Mọi số trên màn đếm từ một danh sách lượt MT thật sự có tên: số nào bấm ra cũng đúng bấy nhiêu dòng.
   MB FT 101 đọc điểm ở nhóm B, lượt gần đây của lớp khác đọc màn Test, lượt cũ hơn là số mẫu tính từ tên */
const KS = ['L', 'R', 'W1', 'W2', 'S'], TEN_K = { L: 'Listening', R: 'Reading', W1: 'Writing 1', W2: 'Writing 2', S: 'Speaking' }, KHONG = 'Không có PA', DS_PA = ['Kèm 1-1 với GV', 'Xếp tự học', 'GV tự thêm', KHONG];
const VD_W = ['Đáp ứng yêu cầu đề', 'Mạch lạc / liên kết', 'Từ vựng', 'Ngữ pháp', 'Khác'];
const VD = { L: ['Từ vựng / ngữ pháp', 'Tư duy và kỹ năng làm bài', 'Tâm lý và độ tập trung', 'Ngôn ngữ', 'Khác'], R: ['Từ vựng / ngữ pháp', 'Kỹ năng làm bài', 'Tư duy logic', 'Quản lý thời gian', 'Khác'], W1: VD_W, W2: VD_W, S: ['Trôi chảy / mạch lạc', 'Từ vựng', 'Ngữ pháp', 'Phát âm', 'Khác'] };
const TH_T = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'], soT = (w) => { const m = /^W([1-5]) ([A-Z]{3})$/.exec((w || '').trim().toUpperCase()), i = m ? TH_T.indexOf(m[2]) : -1; return i < 0 ? null : i * 4 + Math.min(+m[1], 4) - 1; }, tuanT = (n) => `W${(n % 4) + 1} ${TH_T[Math.floor(n / 4)]}`;
const bam = (x) => { let h = 2166136261; for (const c of x) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822507) >>> 0; return (h ^ (h >>> 13)) >>> 0; };
const chon = (ds, w, x) => { let n = bam(x) % w.reduce((a, b) => a + b, 0); return ds[w.findIndex((v) => (n -= v) < 0)]; };
const MUOI = 'c';   /* đổi chữ này thì số mẫu đổi theo */
const la = (h) => C.lop(h.lop).loai === 'ft';
/* một HV: các lượt MT theo thứ tự ; kn[k] = { v, dat } hoặc null (chưa có điểm) hoặc { vang } */
function luotCua(h) {
  if (B?.HV[h.ten]) return B.HV[h.ten].luot.filter((l) => l.so <= B.NAY).map((l) => ({ dot: l.mt, tuan: l.tuan, that: 1, kn: Object.fromEntries(KS.map((k) => [k, l.kn[k].diem ? { v: +l.kn[k].diem, dat: !l.kv || +l.kn[k].diem >= +l.kv } : l.kn[k].tt ? { vang: 1 } : null])), datMt: l.kv && l.ov ? +l.ov >= +l.kv : false }));
  const g = CHUNG.A?.GOC[h.ten], a = g?.m && g.tuan ? g : null, moi = C.TEST.flatMap((t) => { const i = t.hv.indexOf(h.ten); return i < 0 ? [] : [{ dot: C.dotHv(t, i), tuan: t.tuan, kv: C.kyVong(t, i), kn: Object.fromEntries(KS.map((k) => { const d = C.diem(t, i, k); return [k, d && (d.vang ? { vang: 1 } : { v: d.v, dat: d.dat })]; })) }]; });
  const cu = C.cu().filter((x) => x[0] === h.ten).map(([, , dot, tuan, k]) => ({ dot, tuan, k })), dau = moi[0], ra = [];
  /* lượt cũ: hai lượt trước lượt gần nhất, có thể thuộc khoá Fast Track trước */
  const LUI = dau ? [5, 10] : [0, 5, 10]; let n = dau ? +dau.dot[2] : 3, tu = dau ? soT(dau.tuan) : a ? soT(a.tuan) : soT('W3 AUG') + (bam(h.ten) % 2);
  LUI.forEach((l, i) => { n = !dau && !i ? +(a?.luot[2] || 2) : n > 1 ? n - 1 : 3; const c = cu.find((x) => x.dot === `MT${n}`), cuoi = !dau && !i; ra.unshift({ dot: `MT${n}`, tuan: c ? c.tuan : tuanT(tu - l), kn: Object.fromEntries(KS.map((k) => { const x = bam(h.ten + k + n + MUOI), yeu = cuoi ? !!h.sos?.[1].some((s) => s === k || (s === 'W' && k === (bam(h.ten) % 2 ? 'W1' : 'W2'))) : x % 100 < 62; const o = cuoi && a?.kn[k]; return [k, o ? { v: +o[0], dat: false } : c?.k === k ? null : { v: yeu ? 5 : 5.5 + (x % 2) / 2, dat: !yeu }]; })) }); });
  return [...ra, ...moi];
}
/* lượt mang SOS của HV ngoài lớp mẫu: khung việc nhóm A đọc cùng một lượt với màn này */
C.luotSos = (h) => luotCua(h).filter((l) => soT(l.tuan) < soT(DL.tuan) && KS.every((k) => l.kn[k])).at(-1);
function dungLuot() {
  const cho = Object.keys(C.VIEC).flatMap((ai) => C.viec(ai)).filter((v) => C.CHUA_PA.test(v.viec)), chuaPa = (ten, k) => cho.some((v) => v.ds.includes(ten) && (!v.kn?.length || v.kn.some((x) => x === k || x === k[0])));
  return C.HV.filter(la).flatMap((h) => {
    const ds = luotCua(h).filter((l) => soT(l.tuan) < soT(DL.tuan) ? KS.some((k) => !l.kn[k]?.vang) : KS.some((k) => l.kn[k]?.v)), du = (l) => KS.every((k) => l.kn[k]), cuoi = ds.filter(du).at(-1);
    return ds.map((l, i) => {
      const o = { ten: h.ten, lop: h.lop, dot: l.dot, tuan: l.tuan, so: soT(l.tuan), kn: l.kn, du: du(l) }, yeu = KS.filter((k) => l.kn[k]?.v && !l.kn[k].dat), tb = (x) => KS.reduce((s, k) => s + (x.kn[k]?.v || 0), 0), truoc = ds.slice(0, i).filter(du).at(-1);
      o.sos = !o.du ? 0 : l === cuoi ? h.sos?.[0] || 0 : l.datMt ? 0 : Math.min(yeu.length, 2);
      o.soVoi = !o.du || !truoc ? '' : l.that ? Math.sign(tb(l) - tb(truoc)) : [1, 1, 0, -1][bam(h.ten + l.dot) % 4];
      o.ca = !o.sos ? [] : yeu.map((k) => {
        const sau = ds.slice(i + 1).find((x) => x.kn[k]?.v), x = h.ten + k + l.dot, tang = !!sau && (l.that ? sau.kn[k].v > l.kn[k].v : bam(x + 't') % 100 < 58);
        return { ...o, k, vd: chon(VD[k], [46, 24, 15, 9, 6], x + 'vd'), sau: !!sau, tang, dat: tang && sau.kn[k].dat && (l.that || bam(x + 'd') % 3 > 0), pa: sau ? chon(DS_PA, tang ? [52, 28, 14, 6] : [30, 24, 8, 38], x + 'pa') : chuaPa(h.ten, k) ? KHONG : chon(DS_PA.slice(0, 3), [55, 33, 12], x + 'pa') };
      });
      return o;
    });
  });
}
const tyLe = (a, b) => Math.round((100 * a) / b), tl = (a, b) => (!b ? '' : b < 5 ? `<span class="c-mo-nhat">${a} / ${b}</span>` : `<b>${a}</b> · ${tyLe(a, b)} %`);
/* mỗi số giữ luôn danh sách đứng sau nó ; kho làm lại mỗi lần vẽ khối */
const KHO = (goc) => { const kho = []; return { nut: (ds, ten, lop = '') => (ds.length ? `<button type="button" class="so-bam c-so ${lop}" data-ds="${ten}" data-kho="${kho.push(ds) - 1}">${ds.length}</button>` : '<span class="c-mo-nhat">0</span>'), noi: () => $$('.c-so', goc).forEach((b) => b.addEventListener('click', () => moDs(b.dataset.ds, kho[b.dataset.kho]))) }; };
const moDs = (ten, ds) => {
  const hv = new Set(ds.map((o) => o.ten)).size, ca = ds.some((o) => o.pa), th = ds[0] && !la(C.hv(ds[0].ten)), xep = [...ds].sort((a, b) => b.so - a.so || a.lop.localeCompare(b.lop));
  const p = moPanel({ ten, phu: ds.length === hv ? `${hv} HV` : `${ds.length} ${ca ? 'Case' : 'lượt'} · ${hv} HV`, rong: 'lg:w-[720px]', than: `<table class="c-bang"><colgroup><col><col style="width:19%"><col style="width:20%">${th ? '' : '<col style="width:12%">'}${ca ? '<col style="width:24%">' : ''}</colgroup><thead><tr><th>Học viên</th><th>Lớp</th><th>${th ? 'Test' : 'MT'}</th>${th ? '' : '<th>SOS</th>'}${ca ? '<th>Phương án</th>' : ''}</tr></thead><tbody>${xep.map((o) => `<tr><td><button type="button" class="c-ten" data-hv="${o.ten}">${o.ten}</button></td><td>${o.lop}</td><td>${o.dot} · ${o.tuan}</td>${th ? '' : `<td>${o.sos ? C.sos(o.sos) : ''}</td>`}${ca ? `<td>${o.pa === KHONG ? `<span class="c-mo-nhat">${o.sau ? KHONG : 'Chưa chốt'}</span>` : o.pa}</td>` : ''}</tr>`).join('')}</tbody></table>` });
  $$('[data-hv]', p).forEach((b) => b.addEventListener('click', () => C.moHv(b.dataset.hv)));
};
/* Kỹ năng và phương án: dòng tổng đã đủ trả lời "yếu gì, vì sao, cách nào hiệu quả nhất" ; mở ra xem hết các cách */
function khoi() {
  const k = html('<section class="card c-khoi k-moi" aria-label="Kỹ năng và phương án"></section>'); let mo1 = '', ds = [];
  const nhomCa = (ca, ten, f) => ten.map((x) => { const d = ca.filter((c) => f(c) === x), s = d.filter((c) => c.sau); return { x, d, s: s.length, g: s.filter((c) => c.tang).length }; });
  const ve = () => {
    const K = KHO(k), dong = KS.map((m) => { const co = ds.filter((o) => o.kn[m]?.v), ca = ds.flatMap((o) => o.ca).filter((c) => c.k === m), sau = ca.filter((c) => c.sau), pa = nhomCa(ca, DS_PA, (c) => c.pa).filter((x) => x.d.length); return { m, ten: TEN_K[m], co, duoi: co.filter((o) => !o.kn[m].dat), ca, sau, tang: sau.filter((c) => c.tang), dat: sau.filter((c) => c.dat), pa, vd: nhomCa(ca, VD[m], (c) => c.vd).filter((x) => x.d.length).sort((a, b) => b.d.length - a.d.length), tot: pa.filter((x) => x.x !== KHONG && x.s >= 5).sort((a, b) => b.g / b.s - a.g / a.s)[0] }; });
    const con = (r) => `<tr class="c-phu"><td colspan="7"><div class="c-hai-bang">${[['Vấn đề', r.vd], ['Phương án', r.pa]].map(([dau, ds1]) => `<table class="c-bang"><colgroup><col><col style="width:18%"><col style="width:30%"></colgroup><thead><tr><th>${dau}</th><th class="so">Case</th><th class="so">Tăng điểm</th></tr></thead><tbody>${ds1.map((x) => `<tr class="${x.x === KHONG ? 'c-khong-pa' : ''}"><td>${x.x}</td><td class="so">${K.nut(x.d, `${r.ten} · ${x.x}`)}</td><td class="so">${tl(x.g, x.s)}</td></tr>`).join('')}</tbody></table>`).join('')}</div></td></tr>`;
    k.innerHTML = `<header><h2>Kỹ năng và phương án</h2></header><table class="c-bang"><colgroup><col style="width:13%"><col style="width:12%"><col><col style="width:22%"><col style="width:11%"><col style="width:12%"><col style="width:11%"></colgroup><thead><tr><th>Kỹ năng</th><th class="so">Dưới kỳ vọng</th><th class="c-cach">Vấn đề hay gặp · Case</th><th>Phương án tốt nhất</th><th class="so">Có điểm sau</th><th class="so">Tăng điểm</th><th class="so">Đạt kỳ vọng</th></tr></thead><tbody>${dong.map((r) => `<tr class="c-dong ${mo1 === r.ten ? 'mo' : ''}" data-ma="${r.ten}"><td><button type="button" class="c-mo" aria-expanded="${mo1 === r.ten}">${C.muiTen(mo1 === r.ten)}<b>${r.ten}</b></button></td><td class="so">${K.nut(r.duoi, `${r.ten} · dưới kỳ vọng`)}<span class="c-mo-nhat"> / ${r.co.length}</span></td><td class="c-cach">${r.vd[0] ? `${r.vd[0].x} <span class="c-mo-nhat">· ${r.vd[0].d.length} / ${r.ca.length}</span>` : ''}</td><td>${r.tot ? `<b>${r.tot.x}</b> · ${tyLe(r.tot.g, r.tot.s)} %` : r.ca.length ? '<span class="c-mo-nhat">Chưa đủ 5 Case</span>' : ''}</td><td class="so">${K.nut(r.sau, `${r.ten} · có điểm sau`)}</td><td class="so">${r.tang.length ? `${K.nut(r.tang, `${r.ten} · tăng điểm`)} <span class="c-pt100">${tyLe(r.tang.length, r.sau.length)} %</span>` : '<span class="c-mo-nhat">0</span>'}</td><td class="so">${K.nut(r.dat, `${r.ten} · đạt kỳ vọng`)}</td></tr>${mo1 === r.ten ? con(r) : ''}`).join('')}</tbody></table>`;
    $$('.c-dong', k).forEach((d) => d.addEventListener('click', (e) => { if (e.target.closest('.c-so')) return; mo1 = mo1 === d.dataset.ma ? null : d.dataset.ma; ve(); $(`[data-ma="${d.dataset.ma}"] .c-mo`, k).focus({ preventScroll: true }); })); K.noi();
  };
  k.dat = (d) => { ds = d; ve(); }; return k;
}
/* Lớp thường: Progress rồi Final của ba lớp FOU ; lớp chưa thi Final thì chưa có điểm sau */
const TH_K = { L: 'Listening', R: 'Reading', 'G+V': 'Grammar + Vocabulary', P: 'Presentation' }, TH_PT = { 'MB FOU 12': 'W2 SEP', 'MB FOU 14': 'W1 JUL', 'MB FOU 15': 'W2 JUL' };
const dungTh = () => C.HV.filter((h) => TH_PT[h.lop]).flatMap((h) => { const f = C.TEST.find((t) => t.lop === h.lop && /Final/.test(t.dot)), i = f?.hv.indexOf(h.ten); return Object.keys(TH_K).map((k) => { const x = bam(h.ten + k), sau = !!f && i >= 0 && !C.oTrong(f, i, k), duoi = x % 100 < 34, tang = sau && x % 5 > 1; return { ten: h.ten, lop: h.lop, dot: 'Progress', tuan: TH_PT[h.lop], so: soT(TH_PT[h.lop]), k, duoi, sau: duoi && sau, tang: duoi && tang, dat: duoi && tang && x % 3 > 0 }; }); });
const khoiTh = () => {
  const k = html('<section class="card c-khoi k-moi" aria-label="Môn và bổ trợ"></section>');
  k.dat = (ds) => { const K = KHO(k); k.innerHTML = `<header><h2>Môn và bổ trợ</h2><span class="c-dem">Progress › Final</span></header>${ds.length ? `<table class="c-bang"><colgroup><col><col style="width:18%"><col style="width:16%"><col style="width:18%"><col style="width:16%"></colgroup><thead><tr><th>Môn</th><th class="so">Dưới kỳ vọng</th><th class="so">Có Final</th><th class="so">Tăng điểm</th><th class="so">Đạt kỳ vọng</th></tr></thead><tbody>${Object.entries(TH_K).map(([m, t]) => { const d = ds.filter((o) => o.k === m), l = (f) => d.filter((o) => o[f]); return `<tr><td><b>${t}</b></td><td class="so">${K.nut(l('duoi'), `${t} · dưới kỳ vọng`)}<span class="c-mo-nhat"> / ${d.length}</span></td><td class="so">${K.nut(l('sau'), `${t} · có Final`)}</td><td class="so">${K.nut(l('tang'), `${t} · tăng điểm`)}</td><td class="so">${K.nut(l('dat'), `${t} · đạt kỳ vọng`)}</td></tr>`; }).join('')}</tbody></table>` : '<p class="c-luu">Chưa có điểm trong khoảng này.</p>'}`; K.noi(); };
  return k;
};
/* 17 cột của bảng, mỗi cột là danh sách lượt: lượt, SOS 1 · 2 · 3, thiếu điểm, tiến bộ · giữ · kém, L R W1 W2 S, HV có Case, Case, chưa chốt PA, đang xử lý */
function soLieu(ds) {
  const o = Array.from({ length: 17 }, () => []);
  ds.forEach((l) => {
    o[0].push(l); KS.forEach((k, j) => l.kn[k]?.v && !l.kn[k].dat && o[8 + j].push(l)); if (!l.du) return void o[4].push(l);
    if (l.soVoi !== '') o[6 - l.soVoi].push(l); if (l.sos) o[l.sos].push(l); if (l.ca.length) o[13].push(l);
    l.ca.forEach((c) => { o[14].push(c); if (!c.sau) o[c.pa === KHONG ? 15 : 16].push(c); });
  });
  return o;
}
function vePt(goc, vai) {
  const v = $('#pt-vung', goc), than = v.lastElementChild.previousElementSibling, bpxl = vai === 'BPXL', TAT = dungLuot(), TAT_TH = dungTh(), cu = $('#khoi-pa', goc), thay = khoi(), th = khoiTh(), the = $('.grid', than), bang = $('table', than), hangLoc = $('[data-hd=pt-hang-loc]', goc);
  cu.remove(); if (!bpxl) { the.after(thay); than.after(th); } th.hidden = true; than.classList.add('c-than-pt');
  if (bpxl) { the.lastElementChild.remove(); the.classList.replace('lg:grid-cols-6', 'lg:grid-cols-5'); const [h1, h2] = $$('thead tr', bang); h1.lastElementChild.remove(); [...h2.children].slice(-4).forEach((x) => x.remove()); $$('col', bang).slice(-4).forEach((x) => x.remove()); }
  /* phạm vi: chi nhánh mình phụ trách ; GĐCN, BPXL thêm Toàn hệ thống. BPXL mở ra ở chi nhánh của mình (N218) */
  const PV = /Head|Admin/.test(vai) ? 'Cả hai' : 'Toàn hệ thống', CNS = ['', 'MB', 'CP'], st = { cn: bpxl ? 1 : 0, tu: 'W3 JUN', den: DL.tuan, het: false, cach: 'Tuần' }, oPv = html('<span class="k-moi c-pv"></span>'); $(':scope > span.contents', hangLoc).replaceWith(oPv);
  const vePv = () => { oPv.innerHTML = doan('Phạm vi', [PV, 'MB', 'CP'], st.cn, 'pv'); $$('[data-pv]', oPv).forEach((b) => b.addEventListener('click', () => { st.cn = +b.dataset.pv; vePv(); veHet(); $(`[data-pv="${st.cn}"]`, oPv).focus(); })); };
  const [nTat, nKhoang] = $$('[data-hd=pt-thoi-gian] button[aria-pressed]', goc), oTu = $('input[aria-label="Tuần bắt đầu"]', goc), oDen = $('input[aria-label="Tuần kết thúc"]', goc), hopO = oTu.closest('.inline-flex'), LT = [nKhoang.className, nTat.className];
  const veTg = () => { [nTat, nKhoang].forEach((b, i) => { const bat = st.het === !i; b.className = LT[bat ? 0 : 1]; b.setAttribute('aria-pressed', bat); }); hopO.hidden = st.het; oTu.value = st.tu; oDen.value = st.den; [oTu, oDen].forEach((o) => o.removeAttribute('title')); };
  nTat.addEventListener('click', () => { st.het = true; veTg(); veHet(); }); nKhoang.addEventListener('click', () => { st.het = false; veTg(); veHet(); });
  /* gõ mã tuần ; gõ sai hoặc ngược thì trả lại tuần cũ */
  [[oTu, 'tu'], [oDen, 'den']].forEach(([o, k]) => o.addEventListener('change', () => { const n = soT(o.value), kia = soT(k === 'tu' ? st.den : st.tu); if (n == null || (k === 'tu' ? n > kia : n < kia)) bao(n == null ? 'Gõ mã tuần, ví dụ W1 AUG' : 'Tuần bắt đầu phải trước tuần kết thúc'); else st[k] = tuanT(n); veTg(); veHet(); }));
  const trong = (o) => (!st.cn || o.lop.startsWith(CNS[st.cn])) && (st.het || (o.so >= soT(st.tu) && o.so <= soT(st.den))), mo1 = new Set(), tb = $('tbody', bang), cot = (o) => (bpxl ? o.slice(0, 13) : o), VACH = [0, 5, 8, 13];
  const nutX = [...$$('button', than)].filter((b) => /^(Tuần|Đợt Test|Lớp)$/.test(b.textContent.trim())), demX = $$('span', than).find((s) => s.textContent.trim() === '2 tuần'), LX = nutX.map((b) => b.className), nhoThe = [...the.children].map((o) => o.lastElementChild), tenThe = [...the.children].map((o) => o.firstElementChild.textContent.replace(/ ·.*/, ''));
  const veHet = () => { const ds = TAT.filter(trong), tong = soLieu(ds), n = tong.map((x) => x.length), K = KHO(the);
    [0, 1, 2, 3, 4, 15].slice(0, the.children.length).forEach((c, i) => { const o = the.children[i], b = $('.chi-so-gt', o); b.innerHTML = `${n[c] ? K.nut(tong[c], tenThe[i], 'c-to') : '<span class="c-to0">0</span>'}${c > 0 && c < 4 && n[0] ? `<small class="text-[13px] font-medium text-[color:var(--text-dim)]">${tyLe(n[c], n[0])} %</small>` : ''}`; if (!i) nhoThe[i].textContent = `${new Set(ds.map((l) => l.ten)).size} HV`; if (i === 5) nhoThe[i].textContent = `trên ${n[14]} Case`; }); K.noi();
    thay.dat(ds); th.dat(TAT_TH.filter(trong)); veB(); };
  const veB = () => {
    const ds = TAT.filter(trong), K = KHO(tb), khoa = (l) => (st.cach === 'Lớp' ? l.lop : st.cach === 'Tuần' ? l.tuan : l.dot), ma = [...new Set(ds.map(khoa))].sort((a, b) => (st.cach === 'Tuần' ? soT(b) - soT(a) : a < b ? -1 : 1)), dauCot = $$('thead tr:last-child th', bang).map((x) => x.textContent.trim());
    const hang = (dau, d, lop, ma1) => `<tr class="${lop}" ${ma1 ? `data-tu="${ma1}"` : ''}><td>${dau}</td>${cot(soLieu(d)).map((x, i) => `<td class="${VACH.includes(i) ? 'vach' : ''} ${i === 4 && x.length ? 'can' : ''}">${K.nut(x, `${dauCot[i]} · ${dau.replace(/<[^>]+>/g, '').trim()}`)}</td>`).join('')}</tr>`;
    tb.innerHTML = ma.map((tu) => { const d = ds.filter((l) => khoa(l) === tu), m = mo1.has(tu); if (st.cach === 'Lớp') return hang(`<button type="button" class="c-ten" data-lop="${tu}">${tu}</button>`, d, ''); return hang(`<button type="button" class="c-mo" aria-expanded="${m}">${C.muiTen(m)}<b>${tu}</b></button>`, d, 'c-dong', tu) + (m ? [...new Set(d.map((l) => l.lop))].sort().map((x) => hang(`<button type="button" class="c-ten c-thut" data-lop="${x}">${x}</button>`, d.filter((l) => l.lop === x), 'c-con1')).join('') : ''); }).join('') + hang('<b>Tổng</b>', ds, 'c-tong');
    demX.textContent = `${ma.length} ${st.cach.toLowerCase().replace(' test', '')}`; $('thead th', bang).textContent = st.cach;
    $$('[data-tu]', tb).forEach((r) => r.addEventListener('click', (e) => { if (e.target.closest('.c-so, .c-ten')) return; mo1.has(r.dataset.tu) ? mo1.delete(r.dataset.tu) : mo1.add(r.dataset.tu); veB(); $(`[data-tu="${r.dataset.tu}"] .c-mo`, tb).focus({ preventScroll: true }); })); $$('[data-lop]', tb).forEach((b) => b.addEventListener('click', () => C.moLop(b.dataset.lop))); K.noi();
  };
  bang.classList.add('c-pt'); nutX.forEach((b, i) => b.addEventListener('click', () => { st.cach = b.textContent.trim(); nutX.forEach((x, j) => { x.className = LX[j === i ? 0 : 1]; x.setAttribute('aria-pressed', j === i); }); veB(); }));
  vePv(); veTg(); veHet(); C.nhuCu(than, 'button[aria-label^="Cách tính"]');
  /* Fast Track · Lớp thường */
  const cl = $$('[data-hd=pt-hang-loc] button', goc).filter((b) => /^(Fast Track|Lớp thường)$/.test(b.textContent.trim())); if (bpxl) cl[1]?.remove(); else cl.forEach((b, i) => b.addEventListener('click', () => { if (b.getAttribute('aria-pressed') === 'true') return; const kia = cl[1 - i], c = b.className; b.className = kia.className; kia.className = c; b.setAttribute('aria-pressed', 'true'); kia.setAttribute('aria-pressed', 'false'); than.hidden = !!i; th.hidden = !i; }));
  C.nhuCu(v, '[data-hd=pt-thoi-gian] button[aria-label="Mở lịch"], [data-hd=pt-hang-loc] .oc-bo, [data-hd=pt-hang-loc] .ml-auto button');
  C.nhuCu(goc, '[data-hd=pt-goc] [role=tab]:not([aria-selected=true])');
}
const man = (id, ten, vai, nen) => ({ id, ten, vai, nen, trang: 'pt', ve: (g) => vePt(g, vai) });
MAN('9', [{ ...man('head', 'Phân tích › SOS', 'Head', ''), nen: 'b-pt-sos' }, { ...man('gdcn', 'Phân tích › SOS', 'GĐCN / CX', ''), nen: 'b-pt-sos' }, { ...man('bpxl', 'Không thấy Case, phương án', 'BPXL', ''), nen: 'b-pt-sos' }, { ...man('admin', 'Phân tích › SOS', 'Admin', ''), nen: 'b-pt-sos' }]);
