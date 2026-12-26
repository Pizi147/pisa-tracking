/* 1 · Danh sách Học Viên › Lịch thi: ngày thi, ghi chú, KQ thi thật của từng HV ; sửa ngay tại dòng. Đầu mục là tháng, do c-1-ds.js vẽ */
const C = CHUNG.c, B = CHUNG.b, NAY_SO = C.so(DL.nay);
/* HV | dd/mm/yy hoặc mm/yyyy | ghi chú | nơi thi | KQ: L R W S. HV không có ở đây thì giữ ngày có sẵn, chưa có thì "Chưa có lịch" */
const L = Object.fromEntries(`
Trương Gia Bảo|05/09/26||IDP|6.5 7.0 6.0 6.5
Đặng Thu Vân|05/09/26|HV thi lại lần hai, lần trước 5.0|BC|5.5 6.0 5.0 5.5
Đoàn Khánh Chi|12/09/26|Thi máy, có KQ khoảng 16/09|IDP
Phan Gia Hân|12/09/26||IDP
Hồ Thu Trang|12/09/26||BC
Mạc Đức Thắng|12/09/26|PH nhắn khi có KQ|IDP
Tạ Minh Quân|19/09/26|HV muốn thi buổi sáng|IDP
Quách Thành Nam|19/09/26||IDP
Lâm Bảo Ngọc|19/09/26||BC
Chu Minh Hiếu|19/09/26|Đã đóng phí|IDP
Đặng Thu Hà|24/09/26|PH đã đóng phí|IDP
Tô Gia Hân|24/09/26||IDP
Trịnh Gia Bảo|26/09/26|Đăng ký cùng Võ Minh Triết|IDP
Võ Minh Triết|26/09/26||IDP
Lương Bảo Anh|26/09/26||BC
Bùi Minh Châu|26/09/26||IDP
Vũ Đức Anh|26/09/26|PH muốn địa điểm gần nhà, hỏi lại IDP về phòng thi máy ở Hạ Long trước khi đóng phí|IDP
Tạ Khánh Vy|26/09/26||BC
Hồ Minh Quân|26/09/26|Hỏi lại GVCN trước 18/09|IDP
Bùi Thảo Vy|09/2026|Đợi điểm Speaking MT3 rồi chốt
Chu Nhật Minh|14/11/26|HV đổi sớm hơn hai tháng|IDP
Hà Gia Bình|09/2026
Kiều Thu Trang|09/2026|Họp xong mới chốt
Lê Hoàng Anh|09/2026
Trương Gia Huy|09/2026
Tạ Thu Quỳnh|09/2026
Lý Minh Châu|17/10/26|Đăng ký IDP trước 25/09|IDP
La Khánh Chi|24/10/26||IDP
Đỗ Minh Khôi|10/2026
Hoàng Lan Ngọc|10/2026
Phạm Khánh Linh|14/11/26||BC
Vũ Ngọc Lan|11/2026
Lý Thanh Tâm|12/2026
Vương Đức Anh|12/2026|Nộp hồ sơ du học tháng 1
Trần Hữu Phúc||PH chưa trả lời`.trim().split('\n').map((d) => { const [ten, thi, ghi = '', noi = '', kq] = d.split('|'); return [ten, { thi, ghi, noi, kq: kq ? kq.split(' ') : null }]; }));
const lay = (ten) => (L[ten] ??= { thi: C.hv(ten)?.thi || '', ghi: '', noi: '', kq: null });
/* ngày thi ở Hồ sơ HV, Hồ sơ Lớp đọc từ nhóm B: đổi ở đây thì bên đó thấy ngay, B dựng lại dữ liệu cũng giữ */
const dua = (ten) => { const h = B?.HV[ten]; if (h) h.thi = L[ten].thi; else { const c = C.hv(ten); if (c) c.thi = L[ten].thi; } };
C.HV.forEach((h) => lay(h.ten)); const duaHet = () => Object.keys(L).forEach(dua); duaHet();
if (B) { const lai0 = B.datLai; B.datLai = (...a) => { lai0(...a); duaHet(); }; }

const laNgay = (t) => t.length === 8, thang = (t) => (!t ? '' : laNgay(t) ? `${t.slice(3, 5)}/20${t.slice(6)}` : t), khoa = (m) => +m.split('/').reverse().join('');
const THANG_NAY = thang(DL.nay), hai = (n) => String(n).padStart(2, '0');
/* xếp trong tháng: có ngày trước, chỉ có tháng đứng cuối */
const thuTu = (t) => (laNgay(t) ? C.so(t) : 999999), daThi = (t) => laNgay(t) && C.so(t) < NAY_SO;
/* mỗi HV đúng một trạng thái */
const tinh = (ten) => { const x = lay(ten); return x.kq ? 'kq' : daThi(x.thi) ? 'cho' : laNgay(x.thi) ? 'chot' : x.thi ? 'chua' : 'trong'; };
/* gõ dd/mm/yyyy (dd/mm/yy cũng được) hoặc mm/yyyy ; sai thì null */
const docO = (s) => {
  s = s.trim().replace(/[-.\s]+/g, '/'); if (!s) return ''; let m = /^(\d\d?)\/(\d\d?)\/(?:20)?(\d\d)$/.exec(s);
  if (m) { const [d, t, n] = m.slice(1).map(Number), x = new Date(2000 + n, t - 1, d); return x.getMonth() === t - 1 && x.getDate() === d ? `${hai(d)}/${hai(t)}/${hai(n)}` : null; }
  m = /^(\d\d?)\/(20\d\d)$/.exec(s); return m && +m[1] >= 1 && +m[1] <= 12 ? `${hai(m[1])}/${m[2]}` : null;
};
const ghiO = (t) => (laNgay(t) ? `${t.slice(0, 6)}20${t.slice(6)}` : t);

/* ---- ô ngày: gõ được + nút lịch ---- */
const HINH_LICH = '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="3" width="12" height="11" rx="2" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M2 6.5h12M5.5 1.5v3M10.5 1.5v3" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>';
const oNgay = ({ gt, nhan, goiY, ma = '' }) => `<span class="c-on"><input class="field" ${ma} aria-label="${nhan}" value="${gt}" placeholder="${goiY}" autocomplete="off"><button type="button" data-lich aria-label="Mở lịch" aria-haspopup="dialog">${HINH_LICH}</button></span>`;
/* chiThang: chỉ chọn tháng ; còn lại: chọn ngày, hoặc cả tháng ở chân lịch */
function moLich(neo, { gt, chiThang, chon }) {
  const g = thang(gt) || THANG_NAY; let t = +g.slice(0, 2), n = +g.slice(3), xong = false;
  const h = hopNho(neo, { nhan: 'Lịch', rong: chiThang ? 248 : 288, than: '<div class="c-lich"></div>' }), v = $('.c-lich', h), dong0 = h.dong;
  h.dong = () => { dong0(); if (!xong) $('input', neo.closest('.c-on'))?.focus(); };
  const ve = () => {
    const dau = new Date(n, t - 1, 1), lui = (dau.getDay() + 6) % 7, so = new Date(n, t, 0).getDate();
    const than = chiThang ? `<div class="c-lich-t">${Array.from({ length: 12 }, (_, i) => { const m = `${hai(i + 1)}/${n}`; return `<button type="button" data-c="${m}" class="${m === THANG_NAY ? 'nay' : ''}" aria-pressed="${m === gt}">Th ${i + 1}</button>`; }).join('')}</div>`
      : `<div class="c-lich-n"><i>T2</i><i>T3</i><i>T4</i><i>T5</i><i>T6</i><i>T7</i><i>CN</i>${'<span></span>'.repeat(lui)}${Array.from({ length: so }, (_, i) => { const d = `${hai(i + 1)}/${hai(t)}/${hai(n % 100)}`; return `<button type="button" data-c="${d}" class="${d === DL.nay ? 'nay' : ''}" aria-pressed="${d === gt}">${i + 1}</button>`; }).join('')}</div>`;
    v.innerHTML = `<div class="c-lich-d"><button type="button" data-l="-1" aria-label="Lùi">‹</button><b>${chiThang ? n : `Tháng ${hai(t)}/${n}`}</b><button type="button" data-l="1" aria-label="Tới">›</button></div>${than}${chiThang || khoa(`${hai(t)}/${n}`) < khoa(THANG_NAY) ? '' : `<button type="button" class="btn h-9 c-lich-ca" data-c="${hai(t)}/${n}">Cả tháng ${hai(t)}/${n}</button>`}`;
  };
  h.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.l) { const x = +b.dataset.l; if (chiThang) n += x; else { t += x; if (t < 1 || t > 12) { n += x; t = t < 1 ? 12 : 1; } } ve(); return $(`[data-l="${b.dataset.l}"]`, h).focus(); } xong = true; h.dong(); chon(b.dataset.c); });
  ve(); ($('[aria-pressed=true]', h) || $('.nay', h) || $('[data-l="1"]', h)).focus(); return h;
}

/* ---- điểm MT gần nhất đã đủ Overall ---- */
const KN = ['L', 'R', 'W1', 'W2', 'S'];
const mtGan = (h) => {
  const b = B?.HV[h.ten]; if (b) { const l = b.luot.filter((x) => B.daDen(x) && x.ov).at(-1); return l && { mt: l.mt, tuan: l.tuan, ov: +l.ov, kv: +l.kv || 0, kn: Object.fromEntries(KN.map((k) => [k, +l.kn[k].diem || 0])) }; }
  const l = C.luotSos?.(h); if (!l || KN.some((k) => !l.kn[k]?.v)) return; const v = (k) => l.kn[k].v, yeu = KN.filter((k) => !l.kn[k].dat), ov = Math.round(((v('L') + v('R') + Math.floor(((v('W1') + 2 * v('W2')) / 3) * 2) / 2 + v('S')) / 4) * 2) / 2;
  return { mt: l.dot, tuan: l.tuan, ov, kv: l.kv || (yeu.length ? Math.max(...yeu.map(v)) + 0.5 : ov), kn: Object.fromEntries(KN.map((k) => [k, v(k)])) };
};
const mtSau = (h) => { const b = B?.HV[h.ten]; if (!b) return C.lop(h.lop).test; const l = b.luot.find((x) => x.so >= B.NAY && !x.ov); return l ? `${l.mt} · ${l.tuan}` : ''; };
const diem = (v, kv) => `<b class="c-d ${!kv ? '' : v >= kv ? 'dat' : 'duoi'}">${kv ? `<span aria-hidden="true">${v >= kv ? '✓' : '✗'}</span> ` : ''}${v.toFixed(1)}</b>`;
const oMt = (h) => { const m = mtGan(h); return m ? `<span class="c-2d">${diem(m.ov, m.kv)}<small>${m.mt} · ${m.tuan}</small></span>` : `<span class="c-mo-nhat">${h.sos || B?.HV[h.ten]?.luot.some((l) => B.daDen(l) && KN.some((k) => l.kn[k].diem)) ? 'Chưa đủ điểm' : 'Chưa có'}</span>`; };
const ovKq = (kq) => Math.round((kq.reduce((a, x) => a + +x, 0) / 4) * 2) / 2;
const chuKq = (h, kq) => (kq === 'khong' ? 'Không thi' : `KQ ${diem(ovKq(kq), +h.target || 0)}`);

/* ---- hai ô sửa được ---- */
const luu = (vua, o) => (vua?.o === o ? `<span class="c-dl" role="status">${vua.hoan ? '✓ Đã lưu · <button type="button" class="c-lk" data-hoan>Hoàn tác</button>' : 'Đã trả lại'}</span>` : '');
function oLich(h, { sua, bpxl, vua }) {
  const x = lay(h.ten), tt = tinh(h.ten), chu = !x.thi ? '<span class="c-mo-nhat">Chưa có lịch</span>' : laNgay(x.thi) ? `<b>${x.thi}</b>` : '<span>Chưa chốt ngày</span>', kq = bpxl ? 'Có KQ' : x.kq && chuKq(h, x.kq);
  const nay = tt === 'cho' ? (sua ? `<span class="c-kq"><button type="button" class="c-lk" data-kq="${h.ten}">Nhập KQ</button><button type="button" class="c-lk" data-khong="${h.ten}">Không thi</button></span>` : '<small>Chờ KQ</small>') : tt === 'kq' ? (sua && !bpxl ? `<button type="button" class="c-sua-kq" data-kq="${h.ten}">${kq}</button>` : `<small>${kq}</small>`) : '';
  /* Hoàn tác xong thì nút của dòng (Nhập KQ · Không thi) có lại ngay */
  const l = luu(vua, 'lich') || luu(vua, 'noi'), duoi = vua?.hoan ? nay + l : nay || l;
  return `<span class="c-2d">${sua ? `<button type="button" class="c-ol" data-sl="${h.ten}" aria-label="Sửa lịch thi · ${h.ten}${x.thi ? ` · ${x.thi}` : ''}">${chu}</button>` : `<span class="c-ol doc">${chu}</span>`}${duoi}</span>`;
}
/* ô chữ: o = 'ghi' (Ghi chú) hoặc 'noi' (Nơi thi) */
const O_CHU = { ghi: ['Ghi chú', 'Thêm ghi chú', 'Hạn đăng ký, PH dặn', 500], noi: ['Nơi thi', 'Thêm', 'IDP', 40] };
const oChu = (h, o, { sua, vua }) => { const x = lay(h.ten)[o]; return `<span class="c-2d">${sua ? `<button type="button" class="c-og ${x ? '' : 'trong'}" data-s${o[0]}="${h.ten}" aria-label="Sửa ${O_CHU[o][0].toLowerCase()} · ${h.ten}">${x || O_CHU[o][1]}</button>` : `<span class="c-og doc">${x}</span>`}${o === 'ghi' ? luu(vua, 'ghi') : ''}</span>`; };
/* rời ô đang gõ thì lưu. Rời bằng chuột: chờ hết cú bấm rồi mới lưu và vẽ lại, sau đó bấm tiếp đúng nút vừa bấm, nên một lần bấm là vào. ghi(im) trả false khi chưa lưu được */
let chuot = false; document.addEventListener('pointerdown', () => { chuot = true; }, true); document.addEventListener('pointerup', () => setTimeout(() => { chuot = false; }), true);
function roi(k, ghi) {
  let cho = false; const con = () => k.isConnected && !k.contains(document.activeElement) && !$('.k-hop', goc);
  k.addEventListener('focusout', (e) => {
    if (cho || k.contains(e.relatedTarget)) return; if (!chuot) return void setTimeout(() => con() && ghi());
    cho = true; const xong = (x) => {
      document.removeEventListener('click', xong, true); clearTimeout(het); cho = false; if (!k.isConnected || (x && k.contains(x.target)) || $('.k-hop', goc)) return;
      const b = x?.target.closest('button,input,textarea,label,[data-nhom]'), n = b?.matches('label') ? $('input', b) : b?.matches('.c-lop .c-mo') ? b.closest('[data-nhom]') : b, [ma, gt] = Object.entries(n?.dataset || {})[0] || [];
      if (ghi(!!b) === false) { x?.stopPropagation(); return; } if (!x || x.target.isConnected) return;
      x.stopPropagation(); if (ma) $(`[data-${ma.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase())}="${CSS.escape(gt)}"]`, goc)?.click();
    }, het = setTimeout(() => xong(), 900); document.addEventListener('click', xong, true);
  });
}
/* bấm ô lịch: ô gõ hiện đúng chỗ đó. Enter hay rời ô là lưu, Esc là bỏ, gõ sai thì ô ở lại kèm lời báo */
function suaLich(nut, { ten, lui, doi }) {
  const td = nut.closest('td'), cu = lay(ten).thi, k = html(`<span class="c-sl">${oNgay({ gt: ghiO(cu), nhan: `Lịch thi · ${ten}`, goiY: 'dd/mm/yyyy' })}<small role="alert"></small></span>`), o = $('input', k), loi = $('small', k);
  td.append(k); o.focus(); o.select(); let het = false; const dong = () => { het = true; k.remove(); };
  const ghi = (s, im) => {
    if (het) return; const v = docO(s), loiV = v == null ? 'Gõ ngày 26/09/2026 hoặc tháng 10/2026' : v && !laNgay(v) && khoa(v) < khoa(THANG_NAY) ? 'Tháng này đã qua' : '';
    if (loiV) { loi.textContent = loiV; o.setAttribute('aria-invalid', 'true'); o.focus(); return false; } dong(); v === cu ? im || lui() : doi(v, im);
  };
  o.addEventListener('input', () => { loi.textContent = ''; o.removeAttribute('aria-invalid'); });
  o.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); ghi(o.value); } else if (e.key === 'Escape') { e.stopPropagation(); dong(); lui(); } });
  roi(k, (im) => ghi(o.value, im));
  $('[data-lich]', k).addEventListener('click', (e) => { const h = $('.k-hop', goc); if (h) return h.dong(); if (innerHeight - td.getBoundingClientRect().bottom < 340) td.scrollIntoView({ block: 'center' }); /* đủ chỗ cho lịch, không che ô đang gõ */ moLich(e.currentTarget, { gt: docO(o.value) || '', chon: (v) => { o.value = ghiO(v); ghi(v); } }); });
}
function suaChu(nut, { ten, o: ma, lui, doi }) {
  const [nhan, , goiY, dai] = O_CHU[ma], cu = lay(ten)[ma], o = html(`<textarea class="field c-sg" rows="1" maxlength="${dai}" aria-label="${nhan} · ${ten}" placeholder="${goiY}"></textarea>`); let het = false;
  o.value = cu; nut.replaceWith(o); o.focus(); o.setSelectionRange(cu.length, cu.length); const cao = () => { o.style.height = 'auto'; o.style.height = o.scrollHeight + 2 + 'px'; }; cao(); o.addEventListener('input', cao);
  const xong = (giu, im) => { if (het) return; het = true; const v = o.value.trim().replace(/\s*\n\s*/g, ' '); giu && v !== cu ? doi(v, im) : lui(); };
  o.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); xong(true); } else if (e.key === 'Escape') { e.stopPropagation(); xong(false); } }); roi(o, (im) => xong(true, im));
}
/* KQ thi thật: bốn kỹ năng, Overall máy tự tính (.25 và .75 làm tròn lên) */
function hopKq(nut, h, doi) {
  const x = lay(h.ten), cu = Array.isArray(x.kq) ? x.kq : ['', '', '', ''];
  const p = hopNho(nut, { nhan: `KQ thi thật · ${h.ten}`, rong: 336, than: `<form class="c-nkq"><header><b>KQ thi thật · ${h.ten}</b><span>${x.thi}${x.noi ? ` · ${x.noi}` : ''}</span></header><div>${['L', 'R', 'W', 'S'].map((k, i) => `<label>${k}<input class="field" inputmode="decimal" value="${cu[i]}" autocomplete="off"></label>`).join('')}<label>Overall<output>–</output></label></div><p role="alert"></p><footer><button type="submit" class="btn btn-primary h-9">Lưu</button><button type="button" class="btn h-9" data-k>Không thi</button></footer></form>` });
  const os = $$('input', p), ra = $('output', p), doc = () => os.map((o) => o.value.trim().replace(',', '.')), hop = (v) => v !== '' && +v >= 0 && +v <= 9 && +v * 2 === Math.round(+v * 2), tinhO = () => { const v = doc(); ra.textContent = v.every(hop) ? ovKq(v).toFixed(1) : '–'; };
  os.forEach((o) => o.addEventListener('input', () => { $('p', p).textContent = ''; tinhO(); })); tinhO();
  $('form', p).addEventListener('submit', (e) => { e.preventDefault(); const v = doc(), sai = v.findIndex((d) => !hop(d)); if (sai >= 0) { $('p', p).textContent = v[sai] ? 'Điểm từ 0 đến 9, lẻ 0.5' : 'Điền đủ bốn kỹ năng'; return os[sai].focus(); } p.dong(); doi(v.map((d) => (+d).toFixed(1))); });
  $('[data-k]', p).addEventListener('click', () => { p.dong(); doi('khong'); });
}

/* ---- dòng mở: điểm MT, test sắp tới, nơi thi, người phụ trách, lịch sử ---- */
const LS = {}, nhatKy = (ten) => (LS[ten] ??= (() => { const x = lay(ten), h = C.hv(ten), gv = C.lop(h.lop).gvcn; if (!x.thi) return []; return laNgay(x.thi) ? [['02/09/26', gv, `chốt ngày ${x.thi}`], ['20/08/26', h.tvv || gv, `dự kiến ${thang(x.thi)}`]] : [['20/08/26', h.tvv || gv, `dự kiến ${x.thi}`]]; })());
function phuLich(h, { sua, bpxl }) {
  const x = lay(h.ten), tt = tinh(h.ten), m = !bpxl && mtGan(h), khoi = (t, s) => `<section><h4>${t}</h4>${s}</section>`, oDiem = (k, v, kv) => `<span>${k}${diem(v, kv)}</span>`;
  const kq = tt === 'kq' && !bpxl && khoi(`KQ thi thật${+h.target ? ` · Target ${h.target}` : ''}`, x.kq === 'khong' ? '<p>Không thi</p>' : `<div class="c-od">${oDiem('Overall', ovKq(x.kq), +h.target || 0)}${['L', 'R', 'W', 'S'].map((k, i) => oDiem(k, +x.kq[i], 0)).join('')}</div>`);
  return `<div class="c-mo-lich">${kq || (m ? khoi(`${m.mt} · ${m.tuan}${m.kv ? ` · kỳ vọng ${m.kv.toFixed(1)}` : ''}`, `<div class="c-od">${oDiem('Overall', m.ov, m.kv)}${KN.map((k) => oDiem(k, m.kn[k], m.kv)).join('')}</div>`) : '')}
    ${tt !== 'kq' && !bpxl ? khoi('Hỗ trợ đang mở', h.sos && C.sosDs.doc(h).ca.length ? `<ul>${C.sosDs.doc(h).ca.map((c) => `<li><button type="button" class="c-lk" data-case="${h.ten}|${c.k}">${C.sosDs.TEN_K[c.k]}</button><span>${c.pa ? c.tt : 'Chưa có PA'}</span></li>`).join('')}</ul>` : '<p>Không có</p>') : ''}
    ${/^(trong|chua|chot)$/.test(tt) ? khoi('Test sắp tới', `<p>${mtSau(h) || 'Không có'}</p>`) : tt === 'kq' && sua ? khoi('Bước tiếp', `<button type="button" class="btn h-9" data-tiep>Chọn bước tiếp</button>`) : ''}
    ${khoi('Phụ trách', `<p>GVCN ${C.lop(h.lop).gvcn}<br>TVV ${h.tvv || 'chưa có'}</p>`)}
    ${khoi('Lịch sử thi', nhatKy(h.ten).length ? `<ul>${nhatKy(h.ten).map(([d, ai, v]) => `<li><time>${d}</time><span>${ai} ${v}</span></li>`).join('')}</ul>` : '<p>Chưa có</p>')}</div>`;
}
/* một lần đổi: ghi dữ liệu + nhật ký, trả hàm Hoàn tác */
function doiO(ten, moi, chu) { const x = lay(ten), cu = { ...x }, ls = nhatKy(ten), truoc = [...ls]; Object.assign(x, moi); if (chu) LS[ten] = [[DL.nay, C.toi(), chu], ...ls]; dua(ten); return () => { Object.assign(x, cu); LS[ten] = truoc; dua(ten); }; }

C.lich = { lay, tinh, thang, khoa, thuTu, laNgay, daThi, THANG_NAY, docO, ghiO, oNgay, moLich, mtGan, diem, oMt, oLich, oChu, suaLich, suaChu, hopKq, phuLich, doiO };
