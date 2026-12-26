/* 3 · Trang Test. MỌI đường vào (menu, Công việc, Hồ sơ, Tổng quan, các màn ô chấm) đều vẽ bằng C.veTest: cùng một trang đầy đủ, chỉ khác lớp nào mở sẵn và cuộn tới.
   Ba tầng: tên mục (chữ trên nền trang) · hàng lớp (nền rất nhạt, tên đậm, vạch trái khi mở) · danh sách HV (nền trắng, thụt nhẹ, chữ thường). */
const C = CHUNG.c, B = CHUNG.b, NHO = {}, TRUOC = 'W2 SEP', QUAN = 'Đặng Thanh Quân', F1 = 'MB FT 101', TEN_CN = { MB: 'Monbay', CP: 'Cẩm Phả' };
const V1 = '<svg class="c-tich1" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M2.5 6.2l2.3 2.3 4.7-4.9" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>';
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
C.nutCn = (cns, cn, f) => {
  const b = html(`<button type="button" class="o-cn ${cn ? 'o-cn-loc' : ''}" aria-haspopup="menu" aria-label="Chi nhánh: ${TEN_CN[cn] || 'Mọi chi nhánh'}"><svg aria-hidden="true" viewBox="0 0 16 16" class="o-cn-ic h-[15px] w-[15px]" stroke-width="1.6"><path d="M8 14.2s4.8-4.1 4.8-7.7a4.8 4.8 0 1 0-9.6 0c0 3.6 4.8 7.7 4.8 7.7z"/><circle cx="8" cy="6.4" r="1.7"/></svg><span>${TEN_CN[cn] || 'Mọi chi nhánh'}</span>${C.mui}</button>`);
  b.addEventListener('click', () => C.chon(b, 'Chi nhánh', [['', 'Mọi chi nhánh'], ...cns.map((x) => [x, TEN_CN[x]])], cn, f)); return b;
};

C.veTest = (goc, bu, { vai, toi, het = false, ma }) => {
  const pg = $('main .page', goc), vung = $('#test-vung', pg), xem = /GĐCN/.test(vai), quanLy = /Head|GĐCN|Admin/.test(vai), chamHet = /Head|Admin/.test(vai);
  const dayS = (l) => l.day.S === toi, dayKhac = (l) => Object.entries(l.day).some(([k, ai]) => ai === toi && !/^(S|P)$/.test(k)), laS = C.LOP.some(dayS) || toi === 'Mạc Thùy Linh', chiS = laS && !C.LOP.some(dayKhac);
  const ho = C.LOP.filter((l) => quanLy || l.gvcn === toi || Object.values(l.day).includes(toi)), chuNhiem = C.LOP.filter((l) => l.gvcn === toi).map((l) => l.ma), cns = [...new Set(ho.map((l) => l.cn))];
  /* GV L R W, G+V và quản lý: tuần trước (đợt đang chấm) ; GV chỉ dạy Speaking: tuần này */
  const MAC_DINH = !quanLy && chiS ? DL.tuan : TRUOC, st = (NHO[ma] ??= { tuan: MAC_DINH, loai: 'tat', cn: '', tab: 0, mo: null, dong: new Set(), thieu: {} });
  const hopL = (l) => ho.includes(l) && (st.loai === 'tat' || l.loai === st.loai) && (!st.cn || l.cn === st.cn);
  const T = (t) => (het && C.daThi(t) ? { ...t, het: 1 } : t), thieuT = (t) => (het && C.daThi(t) ? 0 : C.con1(t));
  /* no: phần còn phải chấm của người đang xem (quản lý: của cả lớp) */
  const no = (t) => (t.qua30 ? 0 : quanLy ? thieuT(t) : dayS(lop(t)) && !C.daThi(t) ? C.n(t, 'S') : het ? 0 : C.con1(t, toi));
  const xepLop = (ds) => [...ds].sort((a, b) => !!no(b) - !!no(a)); /* lớp còn bài đứng trước, còn lại giữ thứ tự */

  /* các mục của trang: [khoá, tên, danh sách lượt, quá hạn] */
  const cacMuc = () => {
    const ds = C.TEST.filter((t) => hopL(lop(t))), qua = ds.filter((t) => C.qua(t.han) && no(t)), conLai = [...ds, ...TEST_CU.filter((t) => hopL(lop(t)))].filter((t) => !qua.includes(t)), cua = (w) => conLai.filter((t) => t.tuan === w);
    const ten = (w) => (w === DL.tuan ? `Tuần này · ${w}` : w === TRUOC ? `Tuần trước · ${w}` : w), macDinh = st.tuan === MAC_DINH && !quanLy;
    const phu = !macDinh || !laS ? null : chiS ? ['phu', ten(TRUOC), cua(TRUOC).filter(no)] : ['phu', `Speaking · ${ten(DL.tuan)}`, cua(DL.tuan).filter((t) => dayS(lop(t)))];
    return [...(qua.length ? [['qua', 'Quá hạn chấm', qua, 1]] : []), ...(ho.length ? [['chinh', ten(st.tuan), xepLop(cua(st.tuan))]] : []), ...(phu?.[2].length ? [phu] : [])];
  };
  const chamDuoc = (t, i, k) => !xem && (chamHet || lop(t).day[k] === toi || (laS && C.laChung(t, i, k)));

  /* hàng lớp */
  const dauLop = (t) => {
    const m = st.mo.has(khoa(t)), n = thieuT(t), tong = t.hv.length * C.KN(lop(t)).length, cua = quanLy ? 0 : no(t), n1 = t.dot2 ? t.tu2 : t.hv.length;
    return `<button type="button" class="c-mo" aria-expanded="${m}" aria-label="${m ? 'Thu gọn' : 'Mở'} ${t.lop}">${C.muiTen(m)}</button><button type="button" class="c-ten c3-ma" data-hsl="${t.lop}">${t.lop}</button><span class="c3-dot">${t.dot} · ${n1} HV${t.dot2 ? `<span>${t.dot2} · ${t.hv.length - t.tu2} HV</span>` : ''}</span><span>Hạn <b class="c-han ${n && !t.qua30 ? C.mauHan(t.han) : ''}">${t.han}</b></span><span class="c3-tien"><span>${tong - n} / ${tong} bài</span><i style="--p:${Math.round((100 * (tong - n)) / tong)}%"></i></span><span class="c3-con">${!n ? `<b class="c3-du">${V1} Đã chấm đủ</b>` : t.qua30 ? `Quá 30 ngày · ${n} bài` : cua ? `<b class="c-con">Bạn · ${cua} bài</b>` : quanLy ? `<b>Còn ${n} bài</b>` : `GV khác · ${n} bài`}</span>`;
  };
  function luoiFt(t0) {
    const t = T(t0), l = lop(t), ks = C.KN(l);
    return `<table class="c3-bang"><colgroup><col style="width:21%">${ks.map(() => '<col>').join('')}<col style="width:8%"><col style="width:8%"><col style="width:13%"></colgroup><thead><tr><th>Học viên</th>${ks.map((k) => `<th class="so ${l.day[k] === toi ? 'c-cua-toi' : ''}">${k}<small>${l.day[k] === toi ? 'Bạn' : k === 'S' && t.chung ? 'Chưa ai nhận' : l.day[k] || 'Chưa có GV'}</small></th>`).join('')}<th class="so">Kỳ vọng</th><th class="so">Overall</th><th>Kết quả</th></tr></thead><tbody>${t.hv.map((ten, i) => {
      const kv = C.kyVong(t, i), ds = ks.map((k) => C.diem(t, i, k)), o = ks.map((k, j) => {
        const d = ds[j], bam = chamDuoc(t, i, k), kh = `data-o="${t.lop}|${t.tuan}|${i}|${k}"`; if (!d) return `<td class="so">${bam ? `<button type="button" class="c-o trong" ${kh} aria-label="Chấm ${k} · ${ten}">${t.qua30 ? 'GV chưa chấm' : 'Chấm'}</button>` : t.qua30 ? '<span class="c-mo-nhat c3-nho">GV chưa chấm</span>' : '<span class="c-chua" aria-label="Chưa có điểm">–</span>'}</td>`;
        const doi = d.vang && NHO_O[khoaO(t.lop, t.tuan, ten, k)]?.doi, lopD = `c-diem ${d.vang ? '' : d.dat ? 'dat' : 'duoi'}`, chuD = `${d.dat && !d.vang ? V1 : ''}${d.chu}${doi ? `<small>→ ${doi}</small>` : ''}`;
        return `<td class="so">${bam ? `<button type="button" class="${lopD} c3-sua" ${kh} aria-label="Sửa ${k} · ${ten}">${chuD}</button>` : `<span class="${lopD}">${chuD}</span>`}</td>`;
      });
      const du = ds.every((d) => d && (!d.vang || d.bo)), co = ds.every((d) => d && !d.vang), yeu = [...new Set(ks.filter((k, j) => ds[j] && !ds[j].dat).map((k) => k[0]))], w = co ? Math.round(([ds[0].v, ds[1].v, Math.floor(((ds[2].v + 2 * ds[3].v) / 3) * 2) / 2, ds[4].v].reduce((s, x) => s + x, 0) / 4) * 2) / 2 : 0, h = C.hv(ten);
      const kq = !du ? (yeu.length ? '<span class="c-sos c-tam">SOS tạm</span>' : C.daThi(t) || t.xem ? '<span class="c-mo-nhat">Chưa đủ điểm</span>' : '') : kv == null ? '' : !yeu.length || (co && w >= kv) ? '<span class="c-dat">Đạt</span>' : C.sos((!t.xem && h.sos?.[0]) || Math.min(yeu.length, 3), (!t.xem && h.sos?.[1]) || yeu);
      return `<tr><td><span class="c-hang"><button type="button" class="c-ten" data-hv="${ten}">${ten}</button>${t.dot2 && i >= t.tu2 ? `<small>${t.dot2}</small>` : ''}</span></td>${o.join('')}<td class="so">${kv?.toFixed(1) || ''}</td><td class="so">${co ? `<b>${w.toFixed(1)}</b>` : ''}</td><td>${kq}</td></tr>`;
    }).join('')}</tbody></table>`;
  }
  const luoi = (t) => (lop(t).loai === 'ft' ? luoiFt(t) : `<div data-thuong="${khoa(t)}"></div>`);
  const hangLop = (t) => `<article class="c3-lk ${st.mo.has(khoa(t)) ? 'mo' : ''}" aria-label="${t.lop} · ${t.tuan}"><div class="c3-lop" data-l="${khoa(t)}">${dauLop(t)}</div>${st.mo.has(khoa(t)) ? `<div class="c3-lom">${luoi(t)}</div>` : ''}</article>`;
  const demMuc = (ds) => { const n = ds.reduce((s, t) => s + (C.daThi(t) || quanLy || dayS(lop(t)) ? no(t) : 0), 0); return `${new Set(ds.map((t) => t.lop)).size} lớp${n ? ` · còn ${n} bài` : ''}`; };
  const muc = ([k, ten, ds, qua]) => { const dong = st.dong.has(k); return `<section class="c3-muc" aria-label="${ten}"><h2 class="c3-muc-h ${qua ? 'qua' : ''}"><button type="button" class="c-gap" data-kh="${k}" aria-expanded="${!dong}">${C.muiTen(!dong)}${ten}</button><span data-dem="${k}">${demMuc(ds)}</span></h2>${dong ? '' : ds.length ? `<div class="c3-ds k-moi">${ds.map(hangLop).join('')}</div>` : '<p class="c-trong c3-rong">Không có Test</p>'}</section>`; };
  /* Speaking chưa ai nhận: cùng dáng hàng lớp */
  const mucChung = () => {
    const ds = C.chung(), nhom = Object.values(ds.reduce((o, x) => { (o[khoa(x.t)] ??= { t: x.t, hv: [] }).hv.push(x); return o; }, {}));
    return `<section class="c3-muc" aria-label="Speaking chung"><h2 class="c3-muc-h"><button type="button" class="c-gap" data-kh="chung" aria-expanded="${!st.dong.has('chung')}">${C.muiTen(!st.dong.has('chung'))}Speaking chưa ai nhận</button><span>${ds.length ? `${ds.length} bài` : ''}</span></h2>${st.dong.has('chung') ? '' : !ds.length ? `<p class="c3-du">${V1} Đã chấm đủ</p>` : `<div class="c3-ds k-moi">${nhom.map(({ t, hv }) => { const kh = 'chung' + khoa(t), m = st.mo.has(kh); return `<article class="c3-lk ${m ? 'mo' : ''}"><div class="c3-lop" data-l="${kh}"><button type="button" class="c-mo" aria-expanded="${m}" aria-label="${m ? 'Thu gọn' : 'Mở'} ${t.lop}">${C.muiTen(m)}</button><button type="button" class="c-ten c3-ma" data-hsl="${t.lop}">${t.lop}</button><span class="c3-dot">${t.dot} · ${hv.length} HV</span><span>Hạn <b class="c-han ${C.mauHan(t.han)}">${t.han}</b></span><span></span><span class="c3-con"><b class="c-con">${hv.length} bài</b></span></div>${m ? `<div class="c3-lom"><table class="c3-bang"><colgroup><col style="width:32%"><col style="width:26%"><col></colgroup><thead><tr><th>Học viên</th><th>Đợt</th><th class="so">S</th></tr></thead><tbody>${hv.map((x) => `<tr><td><button type="button" class="c-ten" data-hv="${x.ten}">${x.ten}</button></td><td>${x.dot}</td><td class="so"><button type="button" class="c-o trong" data-o="${t.lop}|${t.tuan}|${t.hv.indexOf(x.ten)}|S" aria-label="Chấm S · ${x.ten}">Chấm</button></td></tr>`).join('')}</tbody></table></div>` : ''}</article>`; }).join('')}</div>`}</section>`;
  };

  const oThieu = () => { const cua = C.LOP.filter(hopL).map((l) => l.ma).filter((m) => quanLy || chuNhiem.includes(m)), cho = $('.c3-thieu-cho', vung); cho.replaceChildren(...(cua.length ? [C.khoiThieu({ het, lops: cua, cuaMinh: !quanLy, nho: st.thieu, toi: toiLop })] : [])); };
  const ve = () => {
    tabs.forEach((x, i) => { const b = st.tab === i; x.setAttribute('aria-selected', b); ['border-[color:var(--accent)]', 'text-[color:var(--text)]'].forEach((c) => x.classList.toggle(c, b)); x.classList.toggle('border-transparent', !b); });
    if (st.tab === 1) { const n = quanLy ? NEN('test-head-kehoach') : laS ? NEN('test-gv-s-kehoach') : NEN('test-gv-lrw-kehoach'); vung.replaceChildren(...$('#test-vung', n).childNodes); C.nhuCu(vung, 'button, a'); return; }
    const ds = cacMuc(), hai = new Set(ho.map((l) => l.loai)).size > 1;
    st.mo ??= new Set(quanLy ? [] : [ds.flatMap((x) => x[2]).find(no)].filter(Boolean).map(khoa).concat(ho.length ? [] : C.chung().slice(0, 1).map((x) => 'chung' + khoa(x.t))));
    vung.innerHTML = `<div class="c3-thieu-cho"></div>${ho.length ? `<div class="c-hang-loc c3-loc"><button type="button" class="btn c-nut" data-chon-tuan aria-haspopup="menu" aria-label="Tuần: ${st.tuan}"><b>${st.tuan}</b>${C.mui}</button>${hai ? doan('Loại lớp', ['Tất cả', 'Fast Track', 'Lớp thường'], ['tat', 'ft', 'th'].indexOf(st.loai), 'loai') : ''}</div>` : ''}${ds.map(muc).join('')}${laS && !quanLy ? mucChung() : ''}`;
    if (cns.length > 1) $('.c3-loc', vung).prepend(C.nutCn(cns, st.cn, (x) => { st.cn = x; ve(); $('.o-cn', vung).focus(); }));
    $$('[data-thuong]', vung).forEach((o) => { const t = C.TEST.find((x) => khoa(x) === o.dataset.thuong); CHUNG.luoiThuong(o, { t: T(t), toi, vai, xem, doi: () => capSo(t) }); });
    oThieu();
  };
  /* vừa lưu một ô gõ thẳng: chỉ đổi các con số, không vẽ lại lưới đang gõ */
  const capSo = (t) => { const o = $(`.c3-lop[data-l="${khoa(t)}"]`, vung); if (o) o.innerHTML = dauLop(t); cacMuc().forEach(([k, , ds]) => { const x = $(`[data-dem="${k}"]`, vung); if (x) x.textContent = demMuc(ds); }); oThieu(); C.soDau(); };
  const giuCuon = (f) => { const m = $('main', goc), y = m?.scrollTop; f(); if (m) m.scrollTop = y; };
  /* xuống đúng lớp, đúng tuần: mở sẵn, tô sáng một nhịp */
  const sang = (kh) => { st.dong.clear(); st.mo = new Set([kh]); ve(); const o = $(`.c3-lop[data-l="${kh}"]`, vung); if (!o) return; o.parentElement.classList.add('c3-sang'); o.parentElement.scrollIntoView({ block: 'start' }); $('.c-mo', o).focus({ preventScroll: true }); const g = setTimeout(() => o.parentElement?.classList.remove('c3-sang'), 2600); khiRoi(() => clearTimeout(g)); };
  function toiLop(ma1, tuan) {
    const ds = [...C.TEST, ...TEST_CU].filter((t) => t.lop === ma1 && hopL(lop(t))), t = ds.find((x) => x.tuan === tuan) || ds.find(no) || ds.find((x) => x.tuan === st.tuan) || ds[0]; if (!t) return ve();
    if (!cacMuc().some(([, , x]) => x.includes(t))) st.tuan = t.tuan; sang(khoa(t));
  }
  const tabs = $$('[role=tab]', pg); tabs.forEach((x, i) => x.addEventListener('click', () => { st.tab = i; ve(); }));
  C.nhuCu(pg, '[data-hd=test-xuat]');
  vung.addEventListener('click', (e) => {
    if (st.tab) return; const g = (s) => e.target.closest(s), b = g('button'), d = b?.dataset || {}; if (g('.c3-thieu') || g('.o-cn')) return;
    if ('chonTuan' in d) return C.chon(b, 'Tuần', [...TUAN_XEM].reverse().map((w) => [w, `${w}${w === DL.tuan ? ' · Tuần này' : w === TRUOC ? ' · Tuần trước' : ''}`]), st.tuan, (w) => { st.tuan = w; st.mo = null; ve(); $('[data-chon-tuan]', vung).focus(); });
    if (d.loai) { st.loai = ['tat', 'ft', 'th'][d.loai]; ve(); return $(`[data-loai="${d.loai}"]`, vung)?.focus(); }
    if (d.kh) { st.dong.has(d.kh) ? st.dong.delete(d.kh) : st.dong.add(d.kh); giuCuon(ve); return $(`[data-kh=${d.kh}]`, vung)?.focus({ preventScroll: true }); }
    if (d.hsl) return C.moLop(d.hsl); if (d.hv) return C.moHv(d.hv);
    if (d.o) { const [l, tu, i, k] = d.o.split('|'), t = [...C.TEST, ...TEST_CU].find((x) => x.lop === l && x.tuan === tu); return C.cham(b, t, +i, k, () => { if (vung.isConnected) giuCuon(ve); }); }
    const o = g('.c3-lop'); if (o) { const kh = o.dataset.l; st.mo.has(kh) ? st.mo.delete(kh) : st.mo.add(kh); giuCuon(ve); $(`.c3-lop[data-l="${kh}"] .c-mo`, vung)?.focus({ preventScroll: true }); }
  });
  if (bu?.lop || bu?.chung) Object.assign(st, { tab: 0, loai: 'tat', cn: '', tuan: MAC_DINH, mo: null });
  if (bu?.lop) return toiLop(bu.lop, bu.tuan); if (bu?.chung && C.chung().length) return sang('chung' + khoa(C.chung()[0].t));
  ve();
};
const man = (id, ten, vai, nen, toi, o) => ({ id, ten, vai, nen, trang: 'test', toi, ve: (g, bu) => C.veTest(g, bu, { vai, toi, ma: id, ...o }) });
MAN('3', [
  { ...man('gvcn', 'Lớp chủ nhiệm còn thiếu', 'GVCN', '', HA), nen: 'v-lrw-truoc' }, { ...man('gv', 'GV dạy hai chi nhánh', 'GV', '', LINH), nen: 'v-lrw-truoc' }, { ...man('gvs', 'GV Speaking', 'GV', '', THUTRANG), nen: 'v-lrw-truoc' }, { ...man('gv-hai', 'GV dạy cả Speaking', 'GV', '', QUAN), nen: 'v-lrw-truoc' }, { ...man('gv-xong', 'GV đã chấm hết', 'GV', '', 'Võ Mỹ Duyên'), nen: 'v-lrw-truoc' }, { ...man('gv-moi', 'GV chưa có lớp', 'GV', '', 'Mạc Thùy Linh'), nen: 'v-lrw-truoc' },
  { ...man('head', 'Cả chi nhánh', 'Head', '', VY), nen: 'v-head-nay' }, { ...man('head-xong', 'Đã chấm đủ', 'Head', '', VY, { het: true }), nen: 'v-head-nay' }, { ...man('gdcn', 'Chỉ xem', 'GĐCN / CX', '', BINH), nen: 'v-head-nay' }, { ...man('admin', 'Cả chi nhánh', 'Admin', '', 'Đặng Thanh Tùng'), nen: 'v-head-nay' },
]);
