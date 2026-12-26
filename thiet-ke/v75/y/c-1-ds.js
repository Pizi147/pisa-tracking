/* 1 · Danh sách Học Viên: đầu trang, ba trang con, cột ô tích bên trái. Lịch thi: c-1-lich.js ; Đang SOS: c-1-sos.js */
const C = CHUNG.c, NHO = {}, TEN_CN = { MB: 'Monbay', CP: 'Cẩm Phả' }, CHUA_TVV = '-';
/* nhãn việc = đúng tên ở Công việc: tên việc + đầu việc chính in đậm (C.tenViec) */
const tenV = (v, ten) => C.tenViec(v, ten || undefined).slice(0, 2).filter(Boolean), chuV = (v, ten) => tenV(v, ten).join(' ');
/* bề ngang chữ, để cột Việc của bạn vừa nhãn dài nhất và không nhãn nào bị cắt */
const but = document.createElement('canvas').getContext('2d'), doChu = (t, dam) => { but.font = `${dam || 500} 14px "Be Vietnam Pro", system-ui, sans-serif`; return but.measureText(t).width; };
const rongChip = (v, ten) => { const [a, b] = tenV(v, ten); return Math.ceil(doChu(a, C.qua(v.han) ? 600 : 500) + (b ? doChu(b, 700) + 4 : 0)) + 19; };
/* bậc ý thức: màu của thang ở Hồ sơ HV (RP vàng, WL đỏ). Lần xử lý còn bất kì bước nào chưa xong (xử lý, Head duyệt, xếp lịch, họp, báo PH) thì hiện bậc sắp lên, viền nét đứt.
   Nguồn: khung vi phạm của nhóm B (lớp MB FT 101, Quan Hải Đăng), của nhóm A (HV lớp khác) và danh sách việc */
const THANG = ['RP 1.1', 'RP 1.2', 'WL1', 'RP 2.1 + M', 'RP 2.2', 'WL2', 'RP 3.1', 'RP 3.2', 'RP 3.3'], bacKe = (b) => THANG[THANG.indexOf(b) + 1];
const viecYt = () => { const r = {}; Object.keys(C.VIEC).flatMap((ai) => C.viec(ai)).forEach((v) => { const x = v.viec === 'Xử lý vi phạm'; if (x || C.tenViec(v)[1] === 'Vi phạm') v.ds.forEach((t) => (r[t] ||= x ? 'xl' : 'sau')); }); return r; };
const yThuc = (h, viec) => {
  const x = CHUNG.b?.vpCua?.(h.ten), n = CHUNG.A?.vpNgoai?.(h.ten), k = viec[h.ten];
  if (x?.vp.length && !x.gn) return { dang: 1, b: !x.xong ? bacKe(h.bac) : /^Không nâng/.test(x.xong.dich) ? h.bac : x.xong.dich };
  if (n) return { dang: !!(n.duyet || !n.ph || (n.hop && !CHUNG.A.ST[h.ten]?.xong.hop)), b: n.dich || n.bac };
  return { dang: !!k, b: k === 'xl' ? bacKe(h.bac) : h.bac };
};
const la = (h) => C.lop(h.lop).loai === 'ft';
/* mỗi trang con một bộ ô tích: [mã, tên nhóm, [[mã ô, chữ, điều kiện]]] ; cùng nhóm là "hoặc", khác nhóm là "và" */
const nhomLoc = (tab, viecHv, vai) => {
  const S = [3, 2, 1].map((m) => [String(m), `SOS ${m}`, (h) => h.sos?.[0] === m]), pa = (t) => (h) => C.sosDs.doc(h)[t], tt = (t) => (h) => C.lich.tinh(h.ten) === t;
  const viec = ['viec', 'Việc của bạn', [['co', 'Có việc', (h) => viecHv(h).length], ['qh', 'Quá hạn', (h) => viecHv(h).some((v) => C.qua(v.han))]]];
  if (tab === 'sos') return [['chuy', 'Mức SOS', S], ...(vai === 'BPXL' ? [] : [['pa', 'Phương án', [['chua', 'Chưa có PA', pa('chua')], ['qua', 'PA quá hạn', pa('qua')]]]]), viec];
  if (tab === 'lich-thi') return [['tt', 'Trạng thái', [['chot', 'Đã chốt', tt('chot')], ['chua', 'Chưa chốt ngày', tt('chua')], ['trong', 'Chưa có lịch', tt('trong')], ['cho', 'Thi xong, chờ KQ', tt('cho')], ['kq', 'Có KQ', tt('kq')]]]];
  return [['chuy', 'Cần chú ý', [...S, ...(vai === 'BPXL' ? [] : [['yt', 'Ý thức', (h) => h.yt.b]])]], viec,
    ['thi', 'Thi thật', [['thang', 'Thi tháng này', (h) => la(h) && C.lich.thang(h.thi) === C.lich.THANG_NAY], ['cho', 'Thi xong, chờ KQ', (h) => la(h) && C.lich.tinh(h.ten) === 'cho'], ['chua', 'Chưa có lịch', (h) => la(h) && !h.thi]]]];
};
function veDs(goc, bu, { id, vai, toi, tab = 'tat-ca', cn }) {
  const Lt = C.lich, pg = $('main .page', goc), vung = $('#hvl-vung', pg), quanLy = /Head|GĐCN|Admin|BPXL/.test(vai), tvv = vai === 'TVV', bpxl = vai === 'BPXL';
  const viecHv = (h) => C.viec(toi).filter((v) => v.ds.includes(h.ten) && v.lops.includes(h.lop));
  const lopVai = C.LOP.filter((l) => quanLy || tvv || l.gvcn === toi || Object.values(l.day).includes(toi)), cuaTvv = (h) => h.tvv === toi, cnTvv = tvv && C.HV.find(cuaTvv)?.lop.slice(0, 2);
  const st = (NHO[id] ??= { loai: 'tat', tab, tim: '', lop: '', tvv: '', cn: cn ?? (tvv ? 'toi' : bpxl ? 'MB' : ''), tich: new Set(), mo: new Set(['m' + Lt.THANG_NAY]), gap: new Set(), xo: new Set(), xep: 'ten', tu: '', den: '', vua: null, dau: true });
  st.vua = null;
  if (bu?.tab) { Object.assign(st, { tab: bu.tab, loai: 'tat', lop: '', tvv: '', tim: bu.tim || '', tich: new Set(bu.tich) }); st.gap.clear(); }
  if (bu?.lop) st.mo.add(bu.lop);
  if (bu?.tim) khiRoi(() => { st.tim = ''; });

  /* ---- hàng 1: tên trang, chi nhánh, nút ; "+ Thêm học viên" ngoài cùng bên phải ---- */
  const hang1 = pg.firstElementChild, nutPhai = $('.ml-auto', hang1); hang1.classList.add('c-dau1'); $('.doan', hang1)?.remove();
  const luuTru = $('.lk-trang', nutPhai); luuTru.className = 'btn h-9 c-luu-tru k-moi'; if (!$('.so', luuTru)) luuTru.firstChild.after(html('<span class="so tabular-nums">4</span>'));
  $$('button', nutPhai).forEach((b) => { const chu1 = b.textContent.trim(); if (bpxl && chu1[0] === '+') b.remove(); else if (/Thêm học viên/.test(chu1)) nutPhai.append(b); });
  C.nhuCu(hang1, '.ml-auto > *');
  const tabs = $$('[role=tab]', pg); $('[role=tablist]', pg)?.classList.add('c-tabs', 'k-moi');
  if (!lopVai.length) {
    $('[role=tablist]', pg)?.remove(); nutPhai.remove();
    vung.innerHTML = '<div class="c-rong"><p>Chưa có lớp nào</p><button type="button" class="btn btn-primary h-9">Công việc ›</button></div>'; $('button', vung).addEventListener('click', () => CHUNG.moCongViec()); return;
  }
  if (bpxl) tabs.find((t) => t.dataset.tab === 'phan-cong')?.remove();
  const cns = [...new Set(lopVai.map((l) => l.cn))], oCn = (tvv || (quanLy && cns.length > 1)) && html('<button type="button" aria-haspopup="menu" class="o-cn k-moi"></button>'); if (oCn) $('h1', hang1).after(oCn);
  const mucCn = () => (tvv ? [['toi', 'HV của tôi'], [cnTvv, `Mọi HV ${TEN_CN[cnTvv]}`]] : [...cns.map((c) => [c, TEN_CN[c]]), ...(st.tab === 'phan-cong' ? [] : [['', 'Mọi chi nhánh']])]);
  const HINH_CN = '<svg aria-hidden="true" viewBox="0 0 16 16" class="o-cn-ic h-[15px] w-[15px]" stroke-width="1.6"><path d="M8 14.2s4.8-4.1 4.8-7.7a4.8 4.8 0 1 0-9.6 0c0 3.6 4.8 7.7 4.8 7.7z"/><circle cx="8" cy="6.4" r="1.7"/></svg>', HINH_TOI = '<svg aria-hidden="true" viewBox="0 0 16 16" class="o-cn-ic h-[15px] w-[15px]" stroke-width="1.6"><circle cx="8" cy="5.2" r="2.7"/><path d="M2.8 13.6c.6-2.8 2.6-4.2 5.2-4.2s4.6 1.4 5.2 4.2"/></svg>';
  oCn && oCn.addEventListener('click', () => C.chon(oCn, tvv ? 'Phạm vi' : 'Chi nhánh', mucCn(), st.cn, (x) => { Object.assign(st, { cn: x, lop: '', tvv: '' }); ve(); oCn.focus(); }));

  /* ---- ai trong danh sách ---- */
  const lops = () => lopVai.filter((l) => (st.cn === 'toi' ? C.trong(l.ma).some(cuaTvv) : !st.cn || l.cn === st.cn)), daydu = (k, t = st.tab) => lops().filter((l) => (t === 'lich-thi' ? l.loai === 'ft' : k === 'tat' || l.loai === k)); /* Lịch thi chỉ có HV Fast Track */
  const trongPv = (h) => st.cn !== 'toi' || cuaTvv(h);
  const cuaLop = (l) => C.trong(l.ma).filter((h) => trongPv(h) && (!st.tvv || (st.tvv === CHUA_TVV ? !h.tvv : h.tvv === st.tvv)));
  const trongKhoang = (h) => { const t = Lt.khoa(Lt.thang(h.thi) || '0/0'); return !h.thi || (t >= Lt.khoa(st.tu) && t <= Lt.khoa(st.den)); };
  const vuaSua = (h) => st.vua?.ten === h.ten; /* HV vừa sửa ở lại dù không còn khớp ô tích */
  const cuaTab = (t, ds) => (t === 'sos' ? ds.filter((h) => h.sos) : t === 'lich-thi' ? ds.filter((h) => la(h) && trongKhoang(h)) : ds);
  let nhom = [], yt = {};
  const them = (h) => Object.defineProperty(h, 'yt', { configurable: true, get: () => yThuc(h, yt) });
  C.HV.forEach(them);
  const datKhoang = () => { const ms = lops().flatMap(cuaLop).filter((h) => la(h) && h.thi).map((h) => Lt.thang(h.thi)).concat(Lt.THANG_NAY).sort((a, b) => Lt.khoa(a) - Lt.khoa(b)); st.tu ||= Lt.THANG_NAY; st.den ||= ms.at(-1); };
  const nopLoc = (h, tru) => nhom.every(([ma, , o]) => { if (ma === tru) return true; const d = o.filter(([k]) => st.tich.has(ma + ':' + k)); return !d.length || d.some(([, , f]) => f(h)); });
  const coBan = () => { const q = st.tim.trim().toLowerCase(); return cuaTab(st.tab, daydu(st.loai).filter((l) => !st.lop || l.ma === st.lop).flatMap(cuaLop)).filter((h) => !q || (h.ten + ' ' + h.lop).toLowerCase().includes(q)); };
  const loc = () => coBan().filter((h) => nopLoc(h) || vuaSua(h));
  const dangLoc = () => st.tich.size || st.tim.trim() || st.lop || st.tvv;
  const boLoc = () => { st.tich.clear(); st.gap.clear(); Object.assign(st, { tim: '', lop: '', tvv: '', loai: 'tat' }); ve(); };
  /* đang lọc hay ở Đang SOS: mọi đầu mục khớp mở sẵn, gập lại được */
  const tuMo = () => st.tab === 'sos' || !!(st.tich.size || st.tim.trim()), dangMo = (ma) => (tuMo() ? !st.gap.has(ma) : st.mo.has(ma)), datMo = (ma, m) => (tuMo() ? st.gap[m ? 'delete' : 'add'](ma) : st.mo[m ? 'add' : 'delete'](ma));
  /* sửa lịch thi: Head, GĐCN, Admin mọi HV ; GVCN lớp mình ; TVV HV mình phụ trách */
  const suaDuoc = (h) => (quanLy ? !bpxl : tvv ? cuaTvv(h) : C.lop(h.lop).gvcn === toi);
  const uuTien = (h) => (viecHv(h).some((v) => C.qua(v.han)) ? 100 : 0) + (h.sos?.[0] || 0) * 10 + (!bpxl && h.yt.b ? 5 : 0) + Math.min(viecHv(h).length, 4);

  /* ---- từng ô ---- */
  const rongBang = () => pg.clientWidth - 200, demO = () => (rongBang() < 1150 ? 8 : 12);
  const chip = (v, ten, i, ma = 'v') => { const [a, b] = tenV(v, ten); return `<button type="button" class="c-chip ${C.qua(v.han) ? 'qua' : ''}" data-${ma}="${i}" title="hạn ${v.han}"><span>${a}</span>${b ? `<b>${b}</b>` : ''}</button>`; };
  /* bao nhiêu việc thì vừa ô ; còn lại vào "+n". Đang lọc theo việc thì hiện hết, để đếm được đúng số vừa bấm */
  const oViec = (h, rong) => {
    const v = viecHv(h), het = [...st.tich].some((k) => k.startsWith('viec:')); let n = 0, con = rong;
    for (const x of v) { const w = rongChip(x, h.ten); if (!het && n && con - w < (n + 1 < v.length ? 44 : 0)) break; con -= w + 8; n++; }
    return `<span class="c-hang ${het ? 'c-du-chip' : ''}">${v.slice(0, n).map((x, i) => chip(x, h.ten, `${h.ten}|${i}`)).join('')}${v.length > n ? `<button type="button" class="c-chip nua" data-nua="${h.ten}" aria-label="Thêm ${v.length - n} việc của ${h.ten}">+${v.length - n}</button>` : ''}</span>`;
  };
  const oBac = (h) => { const { b, dang } = h.yt; return b ? `<button type="button" class="c-bac ${/^RP/.test(b) ? 'rp' : 'wl'} ${dang ? 'dang' : ''}" data-bac="${h.ten}" aria-label="${b}${dang ? ', đang xử lý' : ''} · ${h.ten}">${b.replace(/^(Đình chỉ).*/, '$1')}</button>` : ''; };
  const oSos = (h, dai = true) => (!h.sos ? '' : bpxl ? C.sos(h.sos[0]) : `<button type="button" data-sos="${h.ten}" class="c-sos ${S_LOP[h.sos[0]]}">SOS ${h.sos[0]}${dai ? ` · ${h.sos[1].join(', ')}` : ''}</button>`);
  const oTen = (h, phu) => `<button type="button" class="c-ten" data-hv="${h.ten}">${h.ten}</button>${phu ? `<small>${phu}</small>` : ''}`;
  const oMo = (h) => `<button type="button" class="c-mo" data-xo="${h.ten}" aria-expanded="${st.xo.has(h.ten)}" aria-label="${st.xo.has(h.ten) ? 'Thu gọn' : 'Mở'} dòng ${h.ten}">${C.muiTen(st.xo.has(h.ten))}</button>`;
  /* cột: [đầu cột, bề ngang chữ rộng nhất, lớp, ô]. VIEC: vừa nhãn dài nhất đang có ; phần dư chia đều mọi cột, riêng Lịch thi dồn cho Ghi chú */
  const VIEC = -1, GIAN = -2;
  const cotViec = ['Việc của bạn', VIEC, '', (h, r) => oViec(h, r)];
  const oThem = (h) => (bpxl ? `<button type="button" class="c-lk c-tuy" data-tuy="${h.ten}" aria-label="Việc tuỳ chỉnh · ${h.ten}">Việc tuỳ chỉnh</button>` : `<button type="button" class="ba-cham" data-menu="${h.ten}" aria-haspopup="menu" aria-label="Thao tác · ${h.ten}">⋯</button>`);
  const COT = {
    /* màn hẹp: bỏ ngày sinh (web nay cũng không có ở đây) để cột việc đủ chỗ */
    'tat-ca': () => [['Học viên', demO() < 12 ? 138 : 208, '', (h) => `<span class="c-hang">${oTen(h, demO() < 12 ? '' : h.ns)}</span>`], ['Đầu vào', 54, 'so', (h) => h.vao], ['Target', 44, 'so', (h) => h.target], ['Dự kiến thi', 72, 'so', (h) => h.thi], ...(st.cn === 'toi' ? [] : [['TVV', st.cn === 'MB' ? 97 : 106, '', (h) => h.tvv || '<span class="c-mo-nhat">Chưa có TVV</span>']]),
      ...(bpxl ? [] : [['Ý thức', 84, '', oBac]]), ['SOS', bpxl ? 60 : 128, '', (h) => oSos(h)], cotViec, ['', 0, 'c-td-menu', oThem]],
    sos: () => (bpxl ? [['Học viên', 140, '', (h) => oTen(h)], ['Lớp', 100, '', (h) => h.lop], cotViec]
      : [['Học viên', 164, '', (h) => `<span class="c-ten-mo">${oMo(h)}<span class="c-2d">${oTen(h, h.lop)}</span></span>`], ['Kỹ năng yếu', 94, '', (h) => kn(...h.sos[1])], ['Từ tuần', 66, '', (h, r, d) => `<span class="c-2d">${d.tuan}<small>${d.luot}</small></span>`],
        ['Overall / kỳ vọng', 128, '', (h, r, d) => `<span class="c-2d"><span>${d.ov ? Lt.diem(d.ov, d.kv) : '<span class="c-mo-nhat">Chưa đủ điểm</span>'} / ${d.kv.toFixed(1)}</span>${d.ke ? `<small>→ ${d.ke.split(' · ')[0]} kỳ vọng ${d.keKv}</small>` : ''}</span>`],
        ['Case · PA', 114, '', (h, r, d) => `<span class="c-2d"><button type="button" class="c-lk" data-xo="${h.ten}" aria-expanded="${st.xo.has(h.ten)}">${d.ca.length ? `${d.ca.length} Case · ${d.soPa} PA` : 'Chưa mở Case'}</button><small class="c-tt-pa ${d.tt}">${d.chu}</small></span>`],
        ['Phối hợp', 60, 'so', (h, r, d) => (d.mo && d.ph[1] ? `<b class="c-ph ${d.ph[0] === d.ph[1] ? 'du' : ''}">${d.ph[0]}/${d.ph[1]}</b>` : '<span class="c-mo-nhat">–</span>')], cotViec]),
    'lich-thi': () => { const o = (h) => ({ sua: suaDuoc(h), bpxl, vua: vuaSua(h) && st.vua }); return [['Học viên', 164, '', (h) => `<span class="c-ten-mo">${oMo(h)}${oTen(h)}</span>`], ['Lớp', 94, '', (h) => h.lop], ['Target', 44, 'so', (h) => h.target], ...(bpxl ? [] : [['MT gần nhất', 98, '', (h) => Lt.oMt(h)]]), ['SOS', bpxl ? 60 : 128, '', (h) => oSos(h)],
      ['Nơi thi', 54, 'c-td-noi', (h) => Lt.oChu(h, 'noi', o(h))], ['Lịch thi', 138, 'c-td-lich', (h) => Lt.oLich(h, o(h))], ['Ghi chú', GIAN, 'c-td-ghi', (h) => Lt.oChu(h, 'ghi', o(h))]]; },
  };
  let rongViec = 0; /* tính một lần cho cả danh sách, để cột các lớp thẳng hàng */
  const tinhViec = (ds) => { rongViec = Math.max(86, ...ds.map((h) => { const v = viecHv(h); return v.length ? rongChip(v[0], h.ten) + (v.length > 1 ? 46 : 0) : 0; })); };
  const chiaCot = () => {
    const cot = COT[st.tab](), W = rongBang(), p = demO(), r = cot.map(([, n], i) => (n === GIAN ? 0 : (n === VIEC ? rongViec : n || (bpxl ? 100 : 32)) + (n ? 2 * p : 12) + (i ? 0 : 16 - p) + (n && i === cot.length - 1 ? 16 - p : 0)));
    const du = W - r.reduce((s, x) => s + x, 0), g = cot.findIndex((c) => c[1] === GIAN), nhan = cot.map((c, i) => (g >= 0 ? i === g : !!c[1])), k = nhan.filter(Boolean).length; /* cột ⋯ đứng yên */
    return cot.map((c, i) => [...c, r[i] + (nhan[i] ? du / k : 0)]);
  };
  const bang = (ds) => {
    const cot = chiaCot(), W = rongBang(), p = demO(), sos = st.tab === 'sos' && !bpxl, xo = st.tab !== 'tat-ca' && !(st.tab === 'sos' && bpxl);
    return `<table class="c-bang ${xo ? 'c-cao' : ''}" style="--dem:${p}px"><colgroup>${cot.map((c) => `<col style="width:${((c[4] / W) * 100).toFixed(3)}%">`).join('')}</colgroup><thead><tr>${cot.map((c) => `<th class="${c[2]}">${c[0]}</th>`).join('')}</tr></thead><tbody>${ds.map((h) => { const d = sos && C.sosDs.doc(h), mo1 = xo && st.xo.has(h.ten); return `<tr data-dong="${h.ten}" class="${mo1 ? 'mo' : ''} ${vuaSua(h) ? 'vua' : ''}">${cot.map((c) => `<td class="${c[2]}">${c[3](h, c[4] - 2 * p, d)}</td>`).join('')}</tr>${mo1 ? `<tr class="c-xo"><td colspan="${cot.length}">${sos ? C.sosDs.dongMo(h) : Lt.phuLich(h, { sua: suaDuoc(h), bpxl })}</td></tr>` : ''}`; }).join('')}</tbody></table>`;
  };

  /* ---- đầu mục: lớp, mức SOS, tháng thi: cùng một dáng, cùng gập mở ---- */
  const viecCl = (x) => C.viec(toi).filter((v) => v.ds.includes(x.ten) && v.lops.includes(x.lop) && C.hv(x.ten).lop !== x.lop);
  /* việc cả lớp (không gắn HV) và HV đang chuyển lớp: một dải ngay dưới đầu lớp, nên số ở đầu lớp luôn bằng số việc nhìn thấy */
  const viecLop = (l) => C.viec(toi).filter((v) => !v.ds.length && v.muc !== 'cham-diem' && v.lops.includes(l.ma)), clCua = (l) => (st.tvv ? [] : CHUNG.A?.chuyen() || []).filter((x) => x.lop === l.ma && trongPv(C.hv(x.ten)));
  const khopViec = (ds) => { const k = [...st.tich]; return !k.length || (k.every((x) => x.startsWith('viec:')) && (k.includes('viec:co') ? !!ds.length : ds.some((v) => C.qua(v.han)))); };
  const khopTim = (t) => t.toLowerCase().includes(st.tim.trim().toLowerCase());
  const daiCua = (l) => ({ ca: khopTim(l.ma) ? viecLop(l).filter((v) => khopViec([v])) : [], cl: clCua(l).filter((x) => khopTim(x.ten) && khopViec(viecCl(x))) });
  const nutNv = (ma, chu, qua, bat) => `<button type="button" class="c-nviec ${qua ? 'qua' : ''}" data-nv="${ma}" aria-pressed="${!!bat}">${chu}</button>`;
  /* thẻ chờ duyệt của từng lớp, đọc từ chính màn Duyệt (như Tổng quan) */
  const theLop = {};
  if (C.duocDuyet(vai)) { const m = Y.find((y) => y.so === '5')?.man.find((x) => x.vai === 'Head' && /duyệt/i.test(x.ten)), A = CHUNG.A; if (m && A) { const g = document.createElement('div'), cu = { ...A.ST }, nghe = [A.sauVe, A.daDong]; g.innerHTML = $(`#nen-${m.nen}`).innerHTML; m.ve(g); A.datLai(); Object.assign(A.ST, cu); [A.sauVe, A.daDong] = nghe; $$('[data-d^="mo:"]', g).forEach((b) => (theLop[$('.dyc-lop', b)?.textContent.trim()] ||= []).push(b.dataset.d)); } }
  function dauLop(l, em, cl) {
    const viec = [...viecLop(l), ...cuaLop(l).flatMap(viecHv), ...clCua(l).flatMap(viecCl)], qh = viec.filter((v) => C.qua(v.han)).length, n = C.tongCham(toi, l.ma), testQua = C.conCham(toi).some((x) => x.lop === l.ma && C.qua(x.han)), tong = C.trong(l.ma).length, thieu = Object.entries(l.day).filter(([, g]) => !g).map(([k]) => k), bat = (k) => st.lop === l.ma && st.tich.size === 1 && st.tich.has('viec:' + k), the = theLop[l.ma];
    return `<button type="button" class="c-ten c-ma" data-hsl="${l.ma}">${l.ma}</button><span class="c-si">${st.tich.size || st.tim.trim() ? `${em.length + cl.length} HV` : em.length < tong ? `${em.length}/${tong} HV` : `${em.length} HV`}</span><span class="c-cn"><i>GVCN</i> ${l.gvcn}</span><span class="c-hang">${[3, 2, 1].map((m) => [m, em.filter((h) => h.sos?.[0] === m).length]).filter((x) => x[1]).map(([m, x]) => `<button type="button" class="c-sosl" data-sosl="${m}|${l.ma}" aria-label="SOS ${m}: ${x} HV · ${l.ma}">${C.sos(m)}<span class="c-x">${x}</span></button>`).join('')}</span>
      <span class="c-hang c-cuoi">${quanLy && !bpxl && thieu.length ? `<button type="button" class="c-thieu-gv" data-pc="${l.ma}">Thiếu GV ${thieu.join(', ')}</button>` : ''}${viec.length ? nutNv(`viec:co|${l.ma}`, `${viec.length} việc`, 0, bat('co')) : ''}${qh ? nutNv(`viec:qh|${l.ma}`, `${qh} quá hạn`, 1, bat('qh')) : ''}${the ? `<button type="button" class="c-nviec" data-duyet="${the[0]}">Chờ duyệt ${the.length} ›</button>` : ''}${n ? `<button type="button" class="c-cham ${testQua ? 'qua' : ''}" data-cham="${l.ma}">Chấm Test ${n} ›</button>` : ''}</span>${bpxl ? '' : `<button type="button" class="ba-cham" data-ml="${l.ma}" aria-haspopup="menu" aria-label="Thao tác · ${l.ma}">⋯</button>`}`;
  }
  const dai = (l, { ca, cl }) => (ca.length || cl.length ? `<div class="c-dlop">${ca.length ? `<span><b>Cả lớp</b>${ca.map((v) => chip(v, '', `${l.ma}|${viecLop(l).indexOf(v)}`, 'vlop')).join('')}</span>` : ''}${[...new Set(cl.map((x) => x.nhan))].map((nh) => `<span><b>${nh}</b>${cl.filter((x) => x.nhan === nh).map((x) => `<button type="button" class="a-hl-hv" data-phieu="${x.ten}"><span>${x.ten}</span><span>${x.chu} ›</span></button>${viecCl(x).map((v, i) => chip(v, x.ten, `${x.ten}|${x.lop}|${i}`, 'vcl')).join('')}`).join('')}</span>`).join('')}</div>` : '');
  function nhomDong(ds) {
    if (st.tab === 'sos') return [3, 2, 1].map((m) => { const em = ds.filter((h) => h.sos[0] === m).sort((a, b) => uuTien(b) - uuTien(a)), t = bpxl ? [] : em.map(C.sosDs.doc), dem = (k) => t.filter((x) => x[k]).length, bat = (k) => st.tich.size === 2 && st.tich.has('chuy:' + m) && st.tich.has('pa:' + k); return { ma: 'sos' + m, ten: `SOS ${m}`, em, dau: `<b class="c-ma"><span class="c-sos ${S_LOP[m]}">SOS ${m}</span></b><span class="c-si">${em.length} HV</span><span></span><span class="c-hang c-cuoi">${dem('qua') ? nutNv(`pa:qua|${m}`, `${dem('qua')} PA quá hạn`, 1, bat('qua')) : ''}${dem('chua') ? nutNv(`pa:chua|${m}`, `${dem('chua')} chưa có PA`, 0, bat('chua')) : ''}</span>` }; }).filter((g) => g.em.length);
    if (st.tab === 'lich-thi') {
      const ms = [...new Set(ds.map((h) => Lt.thang(h.thi)))].sort((a, b) => (a ? Lt.khoa(a) : 1e9) - (b ? Lt.khoa(b) : 1e9));
      return ms.map((m) => { const em = ds.filter((h) => Lt.thang(h.thi) === m).sort((a, b) => Lt.thuTu(a.thi) - Lt.thuTu(b.thi) || a.lop.localeCompare(b.lop)), dem = (k) => em.filter((h) => Lt.tinh(h.ten) === k).length; return { ma: 'm' + m, ten: m ? `Tháng ${m}` : 'Chưa có lịch', em, dau: `<b class="c-ma">${m ? `Tháng ${m}` : 'Chưa có lịch'}</b><span class="c-si">${em.length} HV</span><span></span><span class="c-dem-thi">${m ? [[dem('cho'), 'chờ KQ'], [dem('chua'), 'chưa chốt ngày']].filter((x) => x[0]).map((x) => `<span>${x.join(' ')}</span>`).join('') : ''}</span>` }; });
    }
    const xep = (a) => (st.xep === 'ten' ? a : [...a].sort((x, y) => uuTien(y) - uuTien(x)));
    return daydu(st.loai).filter((l) => !st.lop || l.ma === st.lop).map((l) => { const em = xep(ds.filter((h) => h.lop === l.ma)), d = daiCua(l); return { ma: l.ma, ten: l.ma, em, d, lop: 1, dau: dauLop(l, em, d.cl), truoc: dai(l, d), rong: d.ca.length || d.cl.length ? '' : '<p class="c-trong">Chưa có HV</p>' }; }).filter((g) => !dangLoc() || g.em.length || g.d.ca.length || g.d.cl.length);
  }
  let dsNhom = [];
  /* số dòng trong dải (HV chuyển lớp, "Cả lớp") có việc loại k, khi không lọc gì khác */
  const demDai = (k) => { if (st.tab !== 'tat-ca' || [...st.tich].some((x) => !x.startsWith('viec:'))) return 0; const co = (ds) => ds.some((v) => k === 'co' || C.qua(v.han)); return daydu(st.loai).filter((l) => !st.lop || l.ma === st.lop).reduce((s, l) => s + (khopTim(l.ma) && co(viecLop(l)) ? 1 : 0) + clCua(l).filter((x) => khopTim(x.ten) && co(viecCl(x))).length, 0); };
  const oTich = () => { const g = coBan(); return nhom.map(([ma, ten, o]) => { const co = o.map(([k, chu1, f]) => [k, chu1, g.filter((h) => nopLoc(h, ma) && f(h)).length + (ma === 'viec' ? demDai(k) : 0), st.tich.has(ma + ':' + k)]).filter((x) => x[2] || x[3]); return co.length ? `<fieldset><legend>${ten}</legend>${co.map(([k, chu1, n, bat]) => `<label class="c-tich"><input type="checkbox" data-t="${ma}:${k}" ${bat ? 'checked' : ''}><span>${chu1}</span><b>${n}</b></label>`).join('')}</fieldset>` : ''; }).join('')
    + (st.tab === 'tat-ca' ? `<fieldset><legend>Xếp HV</legend>${[['ten', 'Theo tên'], ['chuy', 'Cần chú ý trước']].map(([k, t]) => `<label class="c-tich"><input type="radio" name="c-xep" data-xep="${k}" ${st.xep === k ? 'checked' : ''}><span>${t}</span></label>`).join('')}</fieldset>` : ''); };
  const tomLoc = () => { const lop = dsNhom.filter((g) => g.d?.ca.length && st.tich.size).length, hv = loc().length + dsNhom.reduce((s, g) => s + (st.tich.size && g.d ? g.d.cl.length : 0), 0); return [hv || !lop ? `${hv} HV` : '', lop ? `${lop} lớp` : ''].filter(Boolean).join(' · '); };
  function veCot() { const o = $('.c-cot', vung); if (!o) return; o.innerHTML = `<header role="status">${dangLoc() ? `<b>${tomLoc()}</b><button type="button" class="c-lk" data-bo-loc>Bỏ lọc</button>` : '<b>Lọc</b>'}</header>${oTich()}`; }
  function veBang() {
    yt = viecYt(); const ds = loc(); if (st.tab !== 'lich-thi') tinhViec(ds); const hop = $('.c-ds-bang', vung); dsNhom = nhomDong(ds);
    /* lần đầu vào Lịch thi mà tháng này không có ai: mở tháng gần nhất */
    if (st.tab === 'lich-thi' && st.dau) { st.dau = false; if (dsNhom.length && !dsNhom.some((g) => st.mo.has(g.ma))) st.mo.add(dsNhom[0].ma); }
    hop.innerHTML = dsNhom.length ? dsNhom.map((g) => { const m = dangMo(g.ma); return `<section aria-label="${g.ten}"><div class="c-lop ${g.lop ? '' : 'c-don'}" data-nhom="${g.ma}"><button type="button" class="c-mo" aria-expanded="${m}" aria-label="${m ? 'Thu gọn' : 'Mở'} ${g.ten}">${C.muiTen(m)}</button>${g.dau}</div>${m ? (g.truoc || '') + (g.em.length ? bang(g.em) : g.rong) : ''}</section>`; }).join('') : `<div class="c-rong"><p>Không HV nào khớp</p>${dangLoc() || st.loai !== 'tat' ? '<button type="button" class="btn h-9" data-bo-loc>Bỏ lọc</button>' : ''}</div>`;
    const nutMo = $('[data-mo-het]', vung); if (nutMo) { nutMo.textContent = dsNhom.every((g) => dangMo(g.ma)) ? 'Thu gọn tất cả' : 'Mở tất cả'; nutMo.disabled = !dsNhom.length; }
    veCot(); veSo();
  }
  function veSo() {
    const co = lops().flatMap((l) => C.trong(l.ma)).filter(trongPv), so = { 'tat-ca': co.length, sos: co.filter((h) => h.sos).length, 'lich-thi': co.filter(la).length }; /* số của cả phạm vi, không đổi theo bộ lọc */
    tabs.forEach((t) => { const bat = t.dataset.tab === st.tab; t.setAttribute('aria-selected', bat); t.tabIndex = bat ? 0 : -1; let s = $('span', t); if (t.dataset.tab in so) { s ||= t.appendChild(document.createElement('span')); s.className = ''; s.removeAttribute('style'); s.textContent = so[t.dataset.tab]; } });
  }

  /* ---- sửa tại dòng ở Lịch thi ---- */
  const dongCua = (ten) => $(`tr[data-dong="${CSS.escape(ten)}"]`, vung);
  /* vẽ lại rồi đưa mắt về đúng dòng vừa sửa, dù HV đã sang mục tháng khác */
  const veDen = (ten, o) => { veBang(); const r = dongCua(ten), m = $('main', goc); if (!r) return; const a = r.getBoundingClientRect(), b = m.getBoundingClientRect(); if (a.top < b.top + 96 || a.bottom > b.bottom - 16) r.scrollIntoView({ block: 'center' }); $({ ghi: '[data-sg]', noi: '[data-sn]' }[o] || '[data-sl]', r)?.focus({ preventScroll: true }); };
  /* im: vừa bấm sang chỗ khác nên không kéo mắt về dòng này */
  const luuO = (ten, o, moi, chu1, im) => {
    const cuMo = new Set(st.mo), cuGap = new Set(st.gap), cu = [st.tu, st.den], hoan = Lt.doiO(ten, moi, chu1);
    if ('thi' in moi) { const m = Lt.thang(moi.thi); if (m && Lt.khoa(m) < Lt.khoa(st.tu)) st.tu = m; if (m && Lt.khoa(m) > Lt.khoa(st.den)) st.den = m; datMo('m' + m, true); veKhoang(); }
    st.vua = { ten, o, hoan: () => { hoan(); st.mo = cuMo; st.gap = cuGap; [st.tu, st.den] = cu; veKhoang(); datMo('m' + Lt.thang(Lt.lay(ten).thi), true); st.vua = { ten, o }; veDen(ten, o); } }; im ? veBang() : veDen(ten, o);
  };
  const veKhoang = () => { const k = $('.c-khoang', vung); if (k) [k.querySelector('[data-tu]').value, k.querySelector('[data-den]').value] = [st.tu, st.den]; };
  const datKhoangO = (k, v) => { const m = Lt.docO(v); if (!m || Lt.laNgay(m)) { bao('Gõ tháng, ví dụ 10/2026'); return veKhoang(); } st[k] = m; if (Lt.khoa(st.tu) > Lt.khoa(st.den)) st[k === 'tu' ? 'den' : 'tu'] = m; st.vua = null; veKhoang(); veBang(); };

  /* ---- ⋯ của HV và của lớp: đủ mục web nay theo từng vai. Mục chưa vẽ thì báo ---- */
  const nhuWeb = (t) => [t, () => bao('Mở như web đang dùng')];
  const menuNhom = (neo, nhom1) => { const ds = nhom1.flatMap(([, x]) => x); let i = 0; const h = hopNho(neo, { nhan: 'Thao tác', rong: 236, than: `<div class="c-menu c-menu-nhom" role="menu">${nhom1.filter(([, x]) => x.length).map(([ten, x, ma]) => `<div role="group" class="${ma || ''}" ${ten ? `aria-label="${ten}"` : ''}>${ten ? `<i>${ten}</i>` : ''}${x.map(([t]) => `<button type="button" role="menuitem" data-i="${i++}">${t}</button>`).join('')}</div>`).join('')}</div>` }); h.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) { h.dong(); ds[b.dataset.i][1](); } }); };
  const themCase = (neo, ten) => C.chon(neo, 'Kỹ năng', [['L', 'Listening'], ['R', 'Reading'], ['W1', 'Writing Task 1'], ['W2', 'Writing Task 2'], ['S', 'Speaking']], '', (k) => goi('moCase', { ten, kn: k, vai, toi, moi: true }));
  function menuHv(b, h) {
    const l = C.lop(h.lop), ft = la(h), cn = l.gvcn === toi, minh = tvv && cuaTvv(h), i = (t) => t.hv.indexOf(h.ten), test = tvv ? null : C.TEST.find((t) => t.lop === h.lop && C.daThi(t) && i(t) >= 0 && C.KN(l).some((k) => l.day[k] === toi && C.oTrong(t, i(t), k)));
    const cl = (t) => [t, () => goi('moChuyenLop', { ten: h.ten, lop: h.lop, vai, toi })], sua = nhuWeb('Sửa thông tin'), tam = nhuWeb('Tạm dừng / Kết thúc học'), lich = ft ? [nhuWeb('Lịch MT')] : [], kq = ft ? [nhuWeb('Kết quả thi thật')] : [], ls = nhuWeb('Lịch sử');
    menuNhom(b, [['+ Task', [nhuWeb('Việc tuỳ chỉnh'), ...(tvv ? (minh ? [nhuWeb('Hỏi tình hình học tập')] : []) : [['Case', () => themCase(b, h.ten)], ['Vi phạm', () => goi('moVp', { ten: h.ten, vai, toi, moi: true })], nhuWeb('Tình hình học tập')])]],
      ['', test ? [[`Chấm Test ${C.dotHv(test, i(test))}`, () => C.moTest({ lop: h.lop, tuan: test.tuan })]] : []],
      ['', quanLy ? [sua, cl('Chuyển lớp…'), tam, ...lich, ...kq, ls] : tvv ? (minh ? [sua, tam, ...kq, ls] : []) : cn ? [sua, tam, ...lich, cl('Đề xuất chuyển lớp…'), ...kq, ls] : [nhuWeb('Đề xuất sửa thông tin…')]],
      ['', tvv ? [['Mở hồ sơ', () => C.moHv(h.ten)]] : quanLy ? [nhuWeb('Xoá học viên')] : [], quanLy ? 'xoa' : '']]);
  }
  /* Phân công GV là màn web nay ; tên GV và sĩ số đọc cùng nguồn với danh sách */
  const dongBoPc = () => $$('tr', vung).forEach((r) => {
    const l = C.lop($('.pc-ten-lop', r)?.textContent.trim()), phu = $('.pc-phu', r); if (!l) return; if (phu) phu.textContent = phu.textContent.replace(/\d+ HV/, `${C.trong(l.ma).length} HV`);
    $$('.pc-o-gv', r).forEach((o) => { const k = o.getAttribute('aria-label').split(' ')[0], g = k === 'GVCN' ? l.gvcn : l.day[k]; if (g === undefined) return; o.classList.toggle('trong', !g); o.classList.toggle('binh-thuong', !!g); $('.truncate', o).textContent = g || 'Chưa có'; o.title = g || ''; o.setAttribute('aria-label', `${k} ${l.ma}: ${g || 'Chưa có'}`); });
  });
  function noi(hop) {
    hop.addEventListener('click', (e) => {
      const b = e.target.closest('button'), d = b?.dataset || {}, moCuaHv = (t) => { st.xo.has(t) ? st.xo.delete(t) : st.xo.add(t); veBang(); $('.c-mo', dongCua(t))?.focus({ preventScroll: true }); };
      if ('boLoc' in d) return boLoc(); if ('hoan' in d) return st.vua.hoan(); if ('tiep' in d) return bao('Mở như web đang dùng');
      if (d.xo) return moCuaHv(d.xo); if (d.sl) return Lt.suaLich(b, { ten: d.sl, lui: () => $(`[data-sl="${d.sl}"]`, hop)?.focus(), doi: (v, im) => { const cu = Lt.lay(d.sl).thi; luuO(d.sl, 'lich', { thi: v }, !v ? 'bỏ lịch thi' : `${Lt.laNgay(v) ? (Lt.laNgay(cu) ? 'đổi ngày' : 'chốt ngày') : 'dời sang'} ${v}`, im); } });
      if (d.sg || d.sn) { const ten = d.sg || d.sn, o = d.sg ? 'ghi' : 'noi'; return Lt.suaChu(b, { ten, o, lui: () => { veBang(); $(`[data-s${o[0]}="${ten}"]`, hop)?.focus({ preventScroll: true }); }, doi: (v, im) => luuO(ten, o, { [o]: v }, o === 'noi' && (v ? `nơi thi ${v}` : 'bỏ nơi thi'), im) }); }
      if (d.kq) return Lt.hopKq(b, C.hv(d.kq), (v) => luuO(d.kq, 'lich', { kq: v }, v === 'khong' ? 'ghi Không thi' : 'ghi KQ')); if (d.khong) return luuO(d.khong, 'lich', { kq: 'khong' }, 'ghi Không thi');
      if (d.case) { const [ten, k] = d.case.split('|'); return goi('moCase', { ten, kn: k, vai, toi }); }
      if (d.them) return themCase(b, d.them);
      if (d.phieu) return CHUNG.A.moKhung({ loai: 'phieu', ten: d.phieu, toi, vai }); if (d.hv) return C.moHv(d.hv); if (d.hsl) return C.moLop(d.hsl); if (d.cham) return C.moTest({ lop: d.cham, tuan: C.conCham(toi).find((x) => x.lop === d.cham).tuan });
      if (d.sos) return goi('moTuyen', { ten: d.sos, vai }); if (d.bac) return goi('moVp', { ten: d.bac, vai });
      if (d.vcl) { const [ten, lop, i] = d.vcl.split('|'); return C.mo(viecCl({ ten, lop })[i], ten, veBang); }
      if (d.vlop) { const [ma, i] = d.vlop.split('|'); return C.mo(viecLop(C.lop(ma))[i], '', veBang); }
      if (d.duyet) return C.moDuyet(d.duyet); if (d.tuy) return bao('Mở như web đang dùng');
      if (d.sosl) { const [m, ma] = d.sosl.split('|'); Object.assign(st, { tab: 'sos', loai: 'tat', lop: ma, tim: '', tich: new Set(['chuy:' + m]) }); st.gap.clear(); return ve(); }
      if (d.v) { const [ten, i] = d.v.split('|'); return C.mo(viecHv(C.hv(ten))[i], ten, veBang); }
      if (d.nua) return C.menu(b, 'Việc của bạn', viecHv(C.hv(d.nua)).map((v) => [`${chuV(v, d.nua)} · ${v.han}`, () => C.mo(v, d.nua, veBang)]));
      if (d.menu) return menuHv(b, C.hv(d.menu));
      if (d.ml) return menuNhom(b, [['', [['Hồ sơ Lớp', () => C.moLop(d.ml)], ...(tvv ? [] : [['Chấm Test', () => C.moTest({ lop: d.ml })]]), ...(quanLy || tvv || C.lop(d.ml).gvcn === toi ? [nhuWeb('+ Học viên')] : [])]]]);
      if (d.pc) { const l = C.lop(d.pc); if (st.cn && st.cn !== l.cn) st.cn = l.cn; Object.assign(st, { tab: 'phan-cong', loai: 'tat' }); $('main', goc).scrollTop = 0; ve(); return $('.pc-o-gv.trong', $$('tr', vung).find((r) => $('.pc-ten-lop', r)?.textContent === l.ma))?.focus(); }
      /* số ở đầu mục: lọc ngay tại chỗ, thấy đúng chừng đó việc ; bấm lại thì bỏ */
      if (d.nv) {
        const [k, ma] = d.nv.split('|'); if (b.getAttribute('aria-pressed') === 'true') return boLoc();
        if (k.startsWith('pa:')) st.tich = new Set(['chuy:' + ma, k]);
        else { st.tich = new Set([k]); Object.assign(st, { lop: ma, tim: '' }); }
        st.gap.clear(); ve(); return $(`[data-nv="${d.nv}"]`, vung)?.focus();
      }
      if (b && !b.matches('.c-mo')) return; if (e.target.closest('input,textarea,.c-xo')) return;
      const l = e.target.closest('[data-nhom]'); if (l) { const ma = l.dataset.nhom, m = !dangMo(ma); datMo(ma, m); veBang(); const o = $(`[data-nhom="${CSS.escape(ma)}"]`, hop); $('.c-mo', o)?.focus({ preventScroll: true }); if (!m) o?.scrollIntoView({ block: 'nearest' }); }
    });
  }
  const HINH_TIM = '<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><circle cx="6" cy="6" r="4.4" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M9.4 9.4L13 13" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>';
  function ve() {
    st.vua = null; if (st.tab === 'phan-cong' && !st.cn) st.cn = cns[0]; datKhoang();
    if (oCn) { const c = mucCn().find((x) => x[0] === st.cn); oCn.innerHTML = `${st.cn === 'toi' ? HINH_TOI : HINH_CN}<span>${c[1]}</span>${C.mui}`; oCn.classList.toggle('o-cn-loc', !!st.cn && st.cn !== 'toi'); oCn.setAttribute('aria-label', `${tvv ? 'Phạm vi' : 'Chi nhánh'}: ${c[1]}`); }
    if (st.tab === 'phan-cong') { vung.replaceChildren(...$('#hvl-vung', NEN('b-ds-pc')).childNodes); dongBoPc(); C.nhuCu(vung, 'button, a'); return veSo(); }
    nhom = nhomLoc(st.tab, viecHv, vai); const co = new Set(nhom.flatMap(([ma, , o]) => o.map(([k]) => ma + ':' + k))); [...st.tich].forEach((k) => co.has(k) || st.tich.delete(k));
    const loai = [['tat', 'Tất cả'], ['ft', 'Fast Track'], ['th', 'Lớp thường']].filter(([k]) => daydu(k).length), dsTvv = [...new Set(lops().flatMap((l) => C.trong(l.ma)).map((h) => h.tvv))];
    vung.className = ''; vung.innerHTML = `<div class="c-hang-loc"><label class="c-tim">${HINH_TIM}<input class="field h-9" aria-label="Tìm học viên, lớp" placeholder="Tìm học viên, lớp" value="${st.tim}"></label>${loai.length > 2 && st.tab !== 'lich-thi' ? `<span role="group" aria-label="Loại lớp" class="doan k-moi">${loai.map(([k, t]) => `<button type="button" data-l="${k}" aria-pressed="${st.loai === k}">${t}<b class="tabular-nums">${daydu(k).length}</b></button>`).join('')}</span>` : ''}
      <button type="button" class="btn h-9 c-nut ${st.lop ? 'dang' : ''}" data-lop1 aria-haspopup="menu">${st.lop || 'Mọi lớp'}${C.mui}</button>${st.cn === 'toi' ? '' : `<button type="button" class="btn h-9 c-nut ${st.tvv ? 'dang' : ''}" data-tvv1 aria-haspopup="menu">${st.tvv === CHUA_TVV ? 'Chưa có TVV' : st.tvv || 'Mọi TVV'}${C.mui}</button>`}
      ${st.tab === 'lich-thi' ? `<span class="c-khoang" role="group" aria-label="Tháng thi">${Lt.oNgay({ gt: st.tu, nhan: 'Từ tháng', goiY: 'mm/yyyy', ma: 'data-tu' })}<span aria-hidden="true">→</span>${Lt.oNgay({ gt: st.den, nhan: 'Đến tháng', goiY: 'mm/yyyy', ma: 'data-den' })}</span>` : ''}<button type="button" class="btn h-9 c-nut c-phai" data-mo-het></button></div><div class="c-hai"><aside class="card c-cot k-moi" aria-label="Lọc"></aside><div class="card c-ds-bang"></div></div>`;
    const o = $('.c-tim input', vung); o.addEventListener('input', () => { st.tim = o.value; st.gap.clear(); st.vua = null; veBang(); });
    $$('[data-l]', vung).forEach((b) => b.addEventListener('click', () => { st.loai = b.dataset.l; st.lop = ''; ve(); $(`[data-l="${st.loai}"]`, vung)?.focus(); }));
    $('[data-lop1]', vung).addEventListener('click', (e) => C.chon(e.currentTarget, 'Lớp', [['', 'Mọi lớp'], ...daydu(st.loai).map((l) => [l.ma, l.ma])], st.lop, (x) => { st.lop = x; if (x) st.mo.add(x); ve(); }));
    $('[data-tvv1]', vung)?.addEventListener('click', (e) => C.chon(e.currentTarget, 'TVV', [['', 'Mọi TVV'], ...dsTvv.filter(Boolean).map((t) => [t, t]), ...(dsTvv.some((t) => !t) ? [[CHUA_TVV, 'Chưa có TVV']] : [])], st.tvv, (x) => { st.tvv = x; ve(); }));
    [['tu', 'data-tu'], ['den', 'data-den']].forEach(([k, ma]) => { const i = $(`[${ma}]`, vung); if (!i) return; i.addEventListener('change', () => datKhoangO(k, i.value)); i.nextElementSibling.addEventListener('click', (e) => { const h = $('.k-hop', goc); h ? h.dong() : Lt.moLich(e.currentTarget, { gt: st[k], chiThang: true, chon: (v) => datKhoangO(k, v) }); }); });
    $('[data-mo-het]', vung).addEventListener('click', () => { const het = dsNhom.every((g) => dangMo(g.ma)); dsNhom.forEach((g) => datMo(g.ma, !het)); veBang(); });
    const cot = $('.c-cot', vung); cot.addEventListener('click', (e) => { if (e.target.closest('[data-bo-loc]')) boLoc(); });
    cot.addEventListener('change', (e) => { const i = e.target, k = i.dataset.t; if (k) i.checked ? st.tich.add(k) : st.tich.delete(k); else st.xep = i.dataset.xep; st.gap.clear(); st.vua = null; veBang(); $(k ? `[data-t="${k}"]` : `[data-xep="${st.xep}"]`, cot)?.focus(); });
    noi($('.c-ds-bang', vung)); veBang();
  }
  tabs.forEach((t) => t.addEventListener('click', () => { st.tab = t.dataset.tab; st.loai = 'tat'; st.gap.clear(); $('main', goc).scrollTop = 0; ve(); }));
  /* mở sẵn lớp đầu tiên có việc của mình */
  if (![...st.mo].some((m) => C.lop(m))) { const ds = lops(), m = C.viec(toi).flatMap((v) => v.lops).find((x) => ds.some((l) => l.ma === x)) || ds[0]?.ma; if (m) st.mo.add(m); }
  ve(); if (bu?.lop) $(`[data-nhom="${CSS.escape(bu.lop)}"]`, vung)?.scrollIntoView({ block: 'start' }); C.nghe(vung, () => $('.c-ds-bang', vung) && veBang());
  /* phông tải xong thì đo lại bề ngang nhãn */
  if (!document.fonts.check('700 14px "Be Vietnam Pro"')) document.fonts.load('700 14px "Be Vietnam Pro"').then(() => vung.isConnected && $('.c-ds-bang', vung) && !$('.c-sl,.c-sg', vung) && veBang());
}
const man = (id, ten, vai, toi, o) => ({ id, ten, vai, trang: 'ds', toi, ve: (g, bu) => veDs(g, bu, { id, vai, toi, ...o }) });
MAN('1', [
  { ...man('gvcn', 'Tất cả', 'GVCN', HA), nen: 'a-ds-gvcn-mo' }, { ...man('gvcn-sos', 'Đang SOS', 'GVCN', HA, { tab: 'sos' }), nen: 'a-ds-gvcn-mo' }, { ...man('gvcn-thi', 'Lịch thi', 'GVCN', HA, { tab: 'lich-thi' }), nen: 'a-ds-gvcn-mo' },
  { ...man('gv', 'GV bộ môn', 'GV', LINH), nen: 'a-ds-lrw' }, { ...man('gvs', 'GV Speaking', 'GV', THUTRANG), nen: 'a-ds-gvs' }, { ...man('gv-moi', 'GV chưa có lớp', 'GV', 'Mạc Thùy Linh'), nen: 'a-ds-lrw' },
  { ...man('tvv', 'HV của tôi', 'TVV', MAI), nen: 'a-ds-tvv' }, { ...man('tvv-cn', 'Mọi HV chi nhánh', 'TVV', MAI, { cn: 'MB' }), nen: 'a-ds-tvv' },
  { ...man('head', 'Tất cả', 'Head', VY), nen: 'a-ds-head' }, { ...man('head-thi', 'Lịch thi, tháng đông', 'Head', VY, { tab: 'lich-thi' }), nen: 'a-ds-head' }, { ...man('gdcn', 'Tất cả', 'GĐCN / CX', BINH), nen: 'a-ds-head' },
  { ...man('bpxl', 'Tất cả', 'BPXL', XEPLICH), nen: 'a-ds-bpxl' }, { ...man('admin', 'Tất cả', 'Admin', 'Đặng Thanh Tùng'), nen: 'a-ds-head' },
]);
