/* 1 · Danh sách Học Viên › Lịch thi: ngày thi, ghi chú, KQ thi thật của từng HV ; sửa ngay tại dòng. Đầu mục là tháng, do c-1-ds.js vẽ */
const C = CHUNG.c, B = CHUNG.b, NAY_SO = C.so(DL.nay);
/* HV | dd/mm/yy hoặc mm/yyyy | ghi chú | nơi thi | KQ: L R W S | đã chọn Lộ trình mới nào. HV không có ở đây thì giữ ngày có sẵn, chưa có thì "Chưa có lịch" */
const TRONG = { thi: '', ghi: '', noi: '', kq: null, tep: [], buoc: null, viec: null }; /* tep: bảng điểm ; buoc: bước tiếp đã chọn ; viec: việc Chọn bước tiếp đang chờ */
const L = Object.fromEntries(`
Trương Gia Bảo|05/09/26||IDP|6.5 7.0 6.0 6.5|LT2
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
Trần Hữu Phúc||PH chưa trả lời`.trim().split('\n').map((d) => { const [ten, thi, ghi = '', noi = '', kq, lt] = d.split('|'); return [ten, { ...TRONG, thi, ghi, noi, kq: kq ? kq.split(' ') : null, buoc: lt ? { k: 'lt', lt, tg: '7.0', lop: '', tuan: 'W4 SEP' } : null }]; }));
const lay = (ten) => (L[ten] ??= { ...TRONG, thi: C.hv(ten)?.thi || '' });
/* ngày thi ở Hồ sơ HV, Hồ sơ Lớp đọc từ nhóm B: đổi ở đây thì bên đó thấy ngay, B dựng lại dữ liệu cũng giữ */
const dua = (ten) => { const h = B?.HV[ten]; if (h) h.thi = L[ten].thi; else { const c = C.hv(ten); if (c) c.thi = L[ten].thi; } };
C.HV.forEach((h) => lay(h.ten)); const duaHet = () => Object.keys(L).forEach(dua); duaHet();
if (B) { const lai0 = B.datLai; B.datLai = (...a) => { lai0(...a); duaHet(); }; }

const laNgay = (t) => t.length === 8, thang = (t) => (!t ? '' : laNgay(t) ? `${t.slice(3, 5)}/20${t.slice(6)}` : t), khoa = (m) => +m.split('/').reverse().join('');
const THANG_NAY = thang(DL.nay), hai = (n) => String(n).padStart(2, '0');
/* xếp trong tháng: có ngày trước, chỉ có tháng đứng cuối */
const thuTu = (t) => (laNgay(t) ? C.so(t) : 999999), daThi = (t) => laNgay(t) && C.so(t) < NAY_SO;
/* mỗi HV đúng một trạng thái */
const duKq = (kq) => kq === 'khong' || !!kq?.every(Boolean);
const tinh = (ten) => { const x = lay(ten); return duKq(x.kq) ? 'kq' : daThi(x.thi) ? 'cho' : laNgay(x.thi) ? 'chot' : x.thi ? 'chua' : 'trong'; };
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
function moLich(neo, { gt, chiThang, chiNgay, chon }) {
  const g = thang(gt) || THANG_NAY; let t = +g.slice(0, 2), n = +g.slice(3), xong = false;
  const h = hopNho(neo, { nhan: 'Lịch', rong: chiThang ? 248 : 288, than: '<div class="c-lich"></div>' }), v = $('.c-lich', h), dong0 = h.dong;
  h.dong = () => { dong0(); if (!xong) $('input', neo.closest('.c-on'))?.focus(); };
  const ve = () => {
    const dau = new Date(n, t - 1, 1), lui = (dau.getDay() + 6) % 7, so = new Date(n, t, 0).getDate();
    const than = chiThang ? `<div class="c-lich-t">${Array.from({ length: 12 }, (_, i) => { const m = `${hai(i + 1)}/${n}`; return `<button type="button" data-c="${m}" class="${m === THANG_NAY ? 'nay' : ''}" aria-pressed="${m === gt}">Th ${i + 1}</button>`; }).join('')}</div>`
      : `<div class="c-lich-n"><i>T2</i><i>T3</i><i>T4</i><i>T5</i><i>T6</i><i>T7</i><i>CN</i>${'<span></span>'.repeat(lui)}${Array.from({ length: so }, (_, i) => { const d = `${hai(i + 1)}/${hai(t)}/${hai(n % 100)}`; return `<button type="button" data-c="${d}" class="${d === DL.nay ? 'nay' : ''}" aria-pressed="${d === gt}">${i + 1}</button>`; }).join('')}</div>`;
    v.innerHTML = `<div class="c-lich-d"><button type="button" data-l="-1" aria-label="Lùi">‹</button><b>${chiThang ? n : `Tháng ${hai(t)}/${n}`}</b><button type="button" data-l="1" aria-label="Tới">›</button></div>${than}${chiThang || chiNgay || khoa(`${hai(t)}/${n}`) < khoa(THANG_NAY) ? '' : `<button type="button" class="btn h-9 c-lich-ca" data-c="${hai(t)}/${n}">Cả tháng ${hai(t)}/${n}</button>`}`;
  };
  h.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.l) { const x = +b.dataset.l; if (chiThang) n += x; else { t += x; if (t < 1 || t > 12) { n += x; t = t < 1 ? 12 : 1; } } ve(); return $(`[data-l="${b.dataset.l}"]`, h).focus(); } xong = true; h.dong(); chon(b.dataset.c); });
  ve(); ($('[aria-pressed=true]', h) || $('.nay', h) || $('[data-l="1"]', h)).focus(); return h;
}

/* ---- điểm MT gần nhất đã đủ Overall ---- */
const KN = ['L', 'R', 'W1', 'W2', 'S'], KN4 = ['L', 'R', 'W', 'S'];
const mtGan = (h) => {
  const b = B?.HV[h.ten]; if (b) { const l = b.luot.filter((x) => B.daDen(x) && x.ov).at(-1); return l && { mt: l.mt, tuan: l.tuan, ov: +l.ov, kv: +l.kv || 0, kn: Object.fromEntries(KN.map((k) => [k, +l.kn[k].diem || 0])) }; }
  const l = C.luotSos?.(h); if (!l || KN.some((k) => !l.kn[k]?.v)) return; const v = (k) => l.kn[k].v, yeu = KN.filter((k) => !l.kn[k].dat), ov = Math.round(((v('L') + v('R') + Math.floor(((v('W1') + 2 * v('W2')) / 3) * 2) / 2 + v('S')) / 4) * 2) / 2;
  return { mt: l.dot, tuan: l.tuan, ov, kv: l.kv || (yeu.length ? Math.max(...yeu.map(v)) + 0.5 : ov), kn: Object.fromEntries(KN.map((k) => [k, v(k)])) };
};
const mtSau = (h) => { const b = B?.HV[h.ten]; if (!b) return C.lop(h.lop).test; const l = b.luot.find((x) => x.so >= B.NAY && !x.ov); return l ? `${l.mt} · ${l.tuan}` : ''; };
const diem = (v, kv) => `<b class="c-d ${!kv ? '' : v >= kv ? 'dat' : 'duoi'}">${kv ? `<span aria-hidden="true">${v >= kv ? '✓' : '✗'}</span> ` : ''}${v.toFixed(1)}</b>`;
const oMt = (h) => { const m = mtGan(h); return m ? `<span class="c-2d">${diem(m.ov, m.kv)}<small>${m.mt} · ${m.tuan}</small></span>` : `<span class="c-mo-nhat">${h.sos || B?.HV[h.ten]?.luot.some((l) => B.daDen(l) && KN.some((k) => l.kn[k].diem)) ? 'Chưa đủ điểm' : 'Chưa có'}</span>`; };
const ovKq = (kq) => Math.round((kq.reduce((a, x) => a + +x, 0) / 4) * 2) / 2;
/* ---- hai ô sửa được ---- */
const luu = (vua, o) => (vua?.o === o ? `<span class="c-dl" role="status">${vua.hoan ? '✓ Đã lưu · <button type="button" class="c-lk" data-hoan>Hoàn tác</button>' : 'Đã trả lại'}</span>` : '');
function oLich(h, { sua, vua }) {
  const x = lay(h.ten), chu = !x.thi ? '<span class="c-mo-nhat">Chưa có lịch</span>' : laNgay(x.thi) ? `<b>${x.thi}</b>` : '<span>Chưa chốt ngày</span>';
  return `<span class="c-2d">${sua ? `<button type="button" class="c-ol" data-sl="${h.ten}" aria-label="Sửa lịch thi · ${h.ten}${x.thi ? ` · ${x.thi}` : ''}">${chu}</button>` : `<span class="c-ol doc">${chu}</span>`}${luu(vua, 'lich') || luu(vua, 'noi')}</span>`;
}
/* Overall + đạt hay chưa đạt Target */
const chuKq = (h, kq) => { if (kq === 'khong') return '<b>Không thi</b>'; const v = ovKq(kq), t = +h.target || 0; return `<b class="c-d ${!t ? '' : v >= t ? 'dat' : 'duoi'}">${v.toFixed(1)}</b>${t ? `<span>${v >= t ? 'Đạt Target' : 'Chưa đạt'}</span>` : ''}`; };
const tenBuoc = (b) => (b.k === 'lt' ? (b.lt === 'Khác' ? b.ltTen || 'Lộ trình khác' : `Lộ trình mới ${b.lt}`) : b.k === 'ht' ? 'Học tiếp' : b.ql ? 'Tạm dừng' : 'Kết thúc');
/* cột KQ: qua ngày thi chưa có KQ thì nút Nhập KQ ; có rồi thì Overall, dưới là bước tiếp. Bấm vào đều mở một khung */
function oKq(h, { sua, bpxl, chon, vua }) {
  const x = lay(h.ten), tt = tinh(h.ten), l = luu(vua, 'kq'); if (tt !== 'cho' && tt !== 'kq') return l;
  if (tt === 'cho') { const con = x.kq ? KN4.filter((k, i) => !x.kq[i]) : []; return `<span class="c-2d">${sua ? `<button type="button" class="btn c-nkq" data-kq="${h.ten}">Nhập KQ</button>` : '<span class="c-mo-nhat">Chờ KQ</span>'}${l || (con.length ? `<small>Còn ${con.join(', ')}</small>` : '')}</span>`; }
  if (bpxl) return 'Có KQ'; const bt = x.buoc ? `<small>${tenBuoc(x.buoc)}</small>` : chon ? '<small class="c-kq-can">Chọn bước tiếp</small>' : '<small>Chờ bước tiếp</small>', nd = `<span class="c-kq">${chuKq(h, x.kq)}</span>${vua?.o === 'kq' && vua.hoan ? '' : bt}`;
  return `<span class="c-2d">${sua ? `<button type="button" class="c-kq-nut" data-kq="${h.ten}" aria-label="KQ thi thật, bước tiếp · ${h.ten}">${nd}</button>` : nd}${l}</span>`;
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
/* ---- dòng mở: điểm MT, test sắp tới, nơi thi, người phụ trách, lịch sử ---- */
const LS = {}, nhatKy = (ten) => (LS[ten] ??= (() => { const x = lay(ten), h = C.hv(ten), gv = C.lop(h.lop).gvcn; if (!x.thi) return []; return laNgay(x.thi) ? [['02/09/26', gv, `chốt ngày ${x.thi}`], ['20/08/26', h.tvv || gv, `dự kiến ${thang(x.thi)}`]] : [['20/08/26', h.tvv || gv, `dự kiến ${x.thi}`]]; })());
/* mỗi khối một bảng con có đầu cột riêng (mẫu: Phân tích › Kỹ năng và phương án) ; người phụ trách là dòng phụ dưới cùng */
function phuLich(h, { sua, bpxl, chon }) {
  const x = lay(h.ten), tt = tinh(h.ten), m = !bpxl && mtGan(h), nk = nhatKy(h.ten), co = tt === 'kq' && !bpxl, ca = h.sos && !bpxl ? C.sosDs.doc(h).ca : [];
  const bang = (ma, dau, dong) => `<table class="${ma}"><thead><tr>${dau.map((d) => (Array.isArray(d) ? `<th class="${d[1]}">${d[0]}</th>` : `<th>${d}</th>`)).join('')}</tr></thead><tbody>${dong}</tbody></table>`, trong = (chu, n) => `<tr><td colspan="${n}" class="c-nhat">${chu}</td></tr>`, so = (v, kv, ma = '') => `<td class="so ${ma} ${kv && v < kv ? 'c-do' : ''}">${v.toFixed(1)}</td>`, cotSo = (ds) => ds.map((k) => [k, 'so']);
  const diemB = co ? bang('diem', ['KQ thi thật', ...cotSo(['Overall', ...KN4])], x.kq === 'khong' ? trong('Không thi', 6) : `<tr><td class="c-nhat">${x.thi}</td><td class="so chinh">${diem(ovKq(x.kq), +h.target || 0)}</td>${x.kq.map((v) => so(+v)).join('')}</tr>${x.tep.length ? trong(`Bảng điểm: ${x.tep.map(A.thoat).join(', ')}`, 6) : ''}`)
    : m ? bang('diem', ['MT gần nhất', ...cotSo(['Kỳ vọng', 'Overall', ...KN])], `<tr><td class="ten-mt"><b>${m.mt}</b> <span class="c-nhat">${m.tuan}</span></td><td class="so c-nhat">${m.kv ? m.kv.toFixed(1) : '–'}</td><td class="so chinh">${diem(m.ov, m.kv)}</td>${KN.map((k) => so(m.kn[k], m.kv)).join('')}</tr>`) : '';
  const b = x.buoc, buocB = !co ? (bpxl ? '' : bang('case', ['Case đang mở', 'Bước', ''], ca.map((c) => `<tr data-case="${h.ten}|${c.k}" tabindex="0" role="button"><td><b>${C.sosDs.TEN_K[c.k]}</b></td><td>${c.pa ? c.tt : '<span class="c-do">Chưa có PA</span>'}</td><td class="so c-nhat" aria-hidden="true">›</td></tr>`).join('') || trong('Không có', 3)))
    : bang('buoc', ['Bước tiếp', ''], !b ? `<tr><td colspan="2" class="c-nhat">${chon ? 'Chưa chọn' : choAi(h)}</td></tr>`
      : (b.k === 'het' ? [[b.ql ? 'Tạm dừng' : 'Kết thúc', b.tu && `từ ${b.tu}`], ['Lý do', b.ly]] : [[b.k === 'ht' ? 'Học tiếp' : 'Lộ trình mới', b.k === 'ht' ? 'Giữ lộ trình' : b.lt === 'Khác' ? b.ltTen : b.lt], ['Target', b.tg], ['Lớp', b.lop || `Giữ ${h.lop}`], ['Tuần', b.tuan === 'Hôm nay' ? DL.tuan : b.tuan], ['Thi tiếp', b.tiep]]).filter(([, v]) => v).map(([n, v], i) => `<tr><td class="c-nhat">${n}</td><td>${i ? A.thoat(v) : `<b>${A.thoat(v)}</b>`}</td></tr>`).join(''));
  return `<div class="c-mo-lich k-moi"><div class="c-ml-khoi">${diemB}${buocB}${bang('ls', ['Ngày', 'Lịch sử thi', 'Người'], nk.map(([d, ai, v]) => `<tr><td class="c-nhat">${d}</td><td>${v[0].toUpperCase() + v.slice(1)}</td><td class="c-nhat">${ai}</td></tr>`).join('') || trong('Chưa có', 3))}</div>
    <dl><div><dt>GVCN</dt><dd>${C.lop(h.lop).gvcn}</dd></div><div><dt>TVV</dt><dd>${h.tvv || 'Chưa có'}</dd></div>${/^(trong|chua|chot)$/.test(tt) && mtSau(h) ? `<div><dt>Test sắp tới</dt><dd>${mtSau(h)}</dd></div>` : ''}</dl></div>`;
}
/* một lần đổi: ghi dữ liệu + nhật ký, trả hàm Hoàn tác */
function doiO(ten, moi, chu) { const x = lay(ten), cu = { ...x }, ls = nhatKy(ten), truoc = [...ls]; Object.assign(x, moi); if (chu) LS[ten] = [[DL.nay, C.toi(), chu], ...ls]; dua(ten); return () => { Object.assign(x, cu); LS[ten] = truoc; dua(ten); }; }

/* ---- Khung Thi thật: KQ và bước tiếp, lưu một lần. Lựa chọn, người chọn được theo useThiThat.ts, PanelBuocTiep.tsx: GVCN, TVV, Head ghi KQ ; Head, GĐCN và TVV của HV chọn bước tiếp ---- */
const A = CHUNG.A, HUONG = [['lt', 'Lộ trình mới'], ['ht', 'Học tiếp'], ['het', 'Kết thúc']], LT = ['LT1', 'LT2', 'LT3', 'RF', 'Khác'], TUAN_BD = [['Hôm nay', `${DL.tuan}, tuần này`], ['W4 SEP', 'W4 SEP'], ['W1 OCT', 'W1 OCT'], ['W2 OCT', 'W2 OCT']], NHAP = {};
const nguoiChon = (h) => h.tvv || VY, choAi = (h) => `Chờ ${h.tvv ? 'TVV' : 'Head'} <b>${nguoiChon(h)}</b> chọn`, band = (v) => /^\d(\.\d)?$/.test(v) && +v <= 9 && +v * 2 === Math.round(+v * 2), gonDiem = (s) => s.trim().replace(',', '.');
const gonBuoc = (b, h) => [tenBuoc(b), ...(b.k === 'het' ? [b.tu, b.ly] : [b.tg && `Target ${b.tg}`, b.lop || `Giữ ${h.lop}`, b.tuan === 'Hôm nay' ? DL.tuan : b.tuan, b.tiep && `Thi ${b.tiep}`])].filter(Boolean).map(A.thoat).join(' · ');
A.VE.thi = (p) => {
  const h = C.hv(p.hv), x = lay(h.ten), tg0 = +h.target || 0;
  const f = (p.f ??= NHAP[h.ten] ??= { kt: x.kq === 'khong', ngay: ghiO(laNgay(x.thi) ? x.thi : ''), d: Array.isArray(x.kq) ? [...x.kq] : ['', '', '', ''], tep: [...x.tep], k: '', lt: 'LT2', ltTen: '', tg: '', lop: '', tuan: 'Hôm nay', mon: [...KN], mt: '3', tiep: '', tao: 0, tich: 1, tu: ghiO(DL.nay), ly: '', ql: 0, ...x.buoc });
  const du = () => f.kt || f.d.every((v) => band(gonDiem(v))), ov = () => (!f.kt && du() ? ovKq(f.d.map(gonDiem)) : 0), dat = () => ov() && tg0 && ov() >= tg0, goiY = () => (!du() || (!f.kt && !tg0) ? '' : dat() ? 'Kết thúc' : 'Lộ trình mới');
  /* chưa sửa Target thì điền sẵn: đã đạt mà học lộ trình mới thì thêm 1.0 (N50), còn lại giữ Target */
  const tg = () => f.tg || (tg0 ? (f.k === 'lt' && dat() ? Math.min(9, tg0 + 1) : tg0).toFixed(1) : ''), hoc = () => f.k === 'lt' || f.k === 'ht', doiLop = () => hoc() && f.lop && f.lop !== x.buoc?.lop;
  const ly = () => `${f.k === 'lt' ? tenBuoc(f) : 'Học tiếp'} sau thi thật`, khungCl = (xong) => A.VE.cl({ loai: 'cl', ten: h.ten, lop: h.lop, toi: p.toi, vai: xong ? p.vai : 'Head', xong, f: { sang: f.lop, tuan: f.tuan, ly: ly(), tich: f.tich } });
  /* ô "Giao việc": tắt sẵn (N200). Lộ trình mới, Học tiếp giữ lớp: GVCN, BPXL nhận thông tin ; Tạm dừng: GVCN, BPXL nhận thông tin ; Kết thúc: TVV báo PH, BPXL gỡ lịch MT (web: tuyenLe.ts). Không giao cho chính người bấm */
  const dsGiao = () => (f.k === 'het' && !f.ql ? [['Trao đổi với PH', nguoiChon(h)], ['Gỡ lịch MT', XEPLICH]] : f.k && !doiLop() ? [['Nhận thông tin', C.lop(h.lop).gvcn], ['Nhận thông tin', XEPLICH]] : []).filter(([, n]) => n !== p.toi), henTuan = () => hoc() && f.tuan !== 'Hôm nay';
  /* hẹn tuần sau thì tới tuần đó mới giao (như web) ; KQ đủ mà chưa chọn bước tiếp thì việc về người chọn */
  const gui = () => {
    if (f.k) return !f.tao || henTuan() ? [] : dsGiao().map(([viec, nguoi]) => ({ viec, nguoi, dau: f.k === 'het' ? tenBuoc(f) : f.k === 'lt' ? 'Lộ trình mới' : 'Học tiếp', han: '20/09/26', mota: f.k === 'het' ? `<b>${h.ten}</b> ${f.ql ? 'tạm dừng' : 'kết thúc học'} từ ${f.tu}.${{ 'Gỡ lịch MT': ' Gỡ các lịch MT còn lại.', 'Trao đổi với PH': ' Báo PH.' }[viec] || ''}` : `<b>${h.ten}</b> ${f.k === 'lt' ? `vào <b>${tenBuoc(f)}</b>` : '<b>học tiếp</b>'} từ ${DL.tuan}, giữ lớp <b>${h.lop}</b>, Target <b>${tg()}</b>.` }));
    return du() && !x.viec && !x.buoc && nguoiChon(h) !== p.toi ? [{ viec: 'Chọn bước tiếp', nguoi: nguoiChon(h), dau: 'Thi thật', han: '20/09/26', mota: `<b>${h.ten}</b> ${f.kt ? 'không thi' : `thi thật Overall <b>${ov().toFixed(1)}</b>, Target <b>${h.target || 'chưa có'}</b>`}. Chọn bước tiếp cho HV.` }] : [];
  };
  const soViec = () => (doiLop() ? +(khungCl().chan.match(/giao (\d+) việc/)?.[1] || 0) : gui().length), nutLuu = () => { const n = soViec(); return `Lưu${n ? `, giao ${n} việc` : ''}`; };
  const oOv = () => `<b class="c-d ${!ov() || !tg0 ? '' : dat() ? 'dat' : 'duoi'}">${ov() ? ov().toFixed(1) : '–'}</b><small>${ov() && tg0 ? (dat() ? 'Đạt Target' : 'Chưa đạt') : ''}</small>`;
  const nutChon = (ma, ds, nay) => `<div class="c-thi-chon" role="group" aria-label="${ma[1]}">${ds.map(([v, t]) => `<button type="button" data-a="${ma[0]}:${v}" aria-pressed="${[].concat(nay).includes(v)}">${t}</button>`).join('')}</div>`, sel = (o, nhan, ds, nay) => `<select class="field w-full" data-o="${o}" aria-label="${nhan}">${ds.map(([v, t]) => `<option value="${v}" ${v === nay ? 'selected' : ''}>${t}</option>`).join('')}</select>`, oTxt = (o, nhan, gt, goi1 = '', them = '') => `<input class="field w-full" data-o="${o}" aria-label="${nhan}" value="${A.thoat(gt)}" placeholder="${goi1}" autocomplete="off" ${them}>`;
  const lopKhac = Object.keys(A.LOP).filter((l) => / FT /.test(l) && l !== h.lop && l.slice(0, 2) === h.lop.slice(0, 2) && (f.k !== 'lt' || (f.lt === 'RF') === / RF /.test(l)));
  const viec = !f.k ? '' : doiLop() ? $('.a-cl-viec', html(khungCl().than))?.outerHTML || '' : dsGiao().length ? `<div class="c-thi-tao k-moi"><label class="c-tich"><input type="checkbox" data-o="tao" ${f.tao ? 'checked' : ''}><b>Giao việc</b>${henTuan() ? `<span>khi vào ${f.tuan}</span>` : ''}</label><ul class="${f.tao ? '' : 'tat'}">${[...new Set(dsGiao().map((g) => g[0]))].map((v) => `<li><span>${v}</span><span>${dsGiao().filter((g) => g[0] === v).map((g) => g[1]).join(', ')}</span></li>`).join('')}</ul></div>` : '';
  const oHoc = () => `${f.k === 'lt' ? oNhan('Lộ trình', `<div class="c-thi-lt">${nutChon(['lt', 'Lộ trình'], LT.map((t) => [t, t]), f.lt)}${f.lt === 'Khác' ? oTxt('ltTen', 'Tên lộ trình', f.ltTen, 'Ví dụ: Speaking 1-1') : ''}</div>`) : ''}
    <div class="c-thi-3">${oNhan(f.k === 'lt' ? 'Target mới' : 'Target', oTxt('tg', 'Target', tg(), '6.5', 'inputmode="decimal"'))}${oNhan('Lớp', sel('lop', 'Lớp', [['', `Giữ ${h.lop}`], ...lopKhac.map((l) => [l, l])], f.lop))}${oNhan('Tuần bắt đầu', sel('tuan', 'Tuần bắt đầu', TUAN_BD, f.tuan))}</div>
    <div class="c-thi-3 mon k-moi">${oNhan('Môn học', nutChon(['mon', 'Môn học'], KN.map((k) => [k, k]), f.mon))}${f.k === 'lt' && f.lt === 'Khác' ? '' : oNhan('Số MT', oTxt('mt', 'Số MT', f.mt, '', 'inputmode="numeric"'))}${oNhan('Thi tiếp', oTxt('tiep', 'Thi tiếp', f.tiep, 'mm/yyyy'))}</div>${viec}`;
  const oHet = () => `<div class="c-thi-3 het">${oNhan('Từ ngày', oNgay({ gt: f.tu, nhan: 'Từ ngày', goiY: 'dd/mm/yyyy', ma: 'data-o="tu"' }))}${oNhan('Lý do', oTxt('ly', 'Lý do', f.ly))}</div><label class="c-tich"><input type="checkbox" data-o="ql" ${f.ql ? 'checked' : ''}><span>Có thể quay lại học</span></label>${viec}`;
  const veSo = (pn) => { $('.c-thi-ov output', pn).innerHTML = oOv(); const g = $('[data-goi]', pn), t = $('[data-o=tg]', pn); if (g) g.textContent = goiY() && `Gợi ý: ${goiY()}`; if (t && !f.tg && document.activeElement !== t) t.value = tg(); $('[data-a=luu]', pn).textContent = nutLuu(); $('[data-loi]', pn).textContent = ''; $$('[aria-invalid]', pn).forEach((i) => i.removeAttribute('aria-invalid')); };
  const loi = () => {
    if (!f.kt) { const i = f.d.findIndex((v) => v.trim() && !band(gonDiem(v))); if (i >= 0) return ['Điểm từ 0 đến 9, lẻ 0.5', `d${i}`]; const n = f.ngay && docO(f.ngay); if (f.ngay && !laNgay(n || '')) return ['Ngày thi gõ dd/mm/yyyy', 'ngay']; if (n && C.so(n) > NAY_SO) return ['Ngày thi không sau hôm nay', 'ngay'];
      const t = f.d.findIndex((v) => !v.trim()); if (f.k && !x.buoc && t >= 0) return ['Điền đủ bốn kỹ năng', `d${t}`]; if (!f.k && f.d.every((v) => !v.trim())) return ['Điền điểm hoặc tích Không thi', 'd0']; }
    if (hoc()) { if (tg() && !band(gonDiem(tg()))) return ['Target từ 0 đến 9, lẻ 0.5', 'tg']; if (f.k === 'lt' && f.lt === 'Khác' && !f.ltTen.trim()) return ['Điền tên lộ trình', 'ltTen']; if (!f.mon.length) return ['Chọn ít nhất một môn', 'mon']; if (f.tiep && !docO(f.tiep)) return ['Thi tiếp gõ mm/yyyy', 'tiep']; if (!/^([1-9]|1\d|20)$/.test(f.mt.trim())) return ['Số MT từ 1 đến 20', 'mt']; }
    if (f.k === 'het' && !laNgay(docO(f.tu) || '')) return ['Từ ngày gõ dd/mm/yyyy', 'tu'];
  };
  const luuHet = (pn) => {
    const l = loi(); if (l) { $('[data-loi]', pn).textContent = l[0]; const o = $(`[data-o=${l[1]}]`, pn); o?.setAttribute('aria-invalid', 'true'); return void (o || $('.c-thi-3.mon button', pn))?.focus(); }
    const v = f.d.map((d) => (d.trim() ? (+gonDiem(d)).toFixed(1) : '')), kq = f.kt ? 'khong' : v.some(Boolean) ? v : null, buoc = !f.k ? x.buoc : f.k === 'het' ? { k: 'het', tu: docO(f.tu), ly: f.ly.trim(), ql: f.ql } : { k: f.k, lt: f.lt, ltTen: f.ltTen.trim(), tg: tg() && (+gonDiem(tg())).toFixed(1), lop: f.lop, tuan: f.tuan, mon: [...f.mon], mt: f.mt, tiep: f.tiep && docO(f.tiep) };
    const ds = doiLop() ? [] : gui().map((g) => ({ ...g, ten: h.ten, lop: h.lop })), cu = structuredClone(A.ST[h.ten]), viecCu = f.k ? x.viec : null, giu = viecCu && Object.keys(C.VIEC).find((ai) => C.VIEC[ai].includes(viecCu));
    ds.forEach((d) => { d.v = { muc: 'ho-so', nhom: 'Lộ trình', lops: [h.lop], ds: [h.ten], viec: d.viec, luot: d.dau, han: d.han, mt: d.mota, ...(d.viec === 'Chọn bước tiếp' ? { them: f.kt ? 'Không thi' : `Overall ${ov().toFixed(1)}`, bam: () => C.moThi({ ten: h.ten }) } : {}) }; C.VIEC[d.nguoi]?.push(d.v); }); if (viecCu) C.boViec(viecCu);
    const moi = { thi: (!f.kt && f.ngay && docO(f.ngay)) || x.thi, kq, tep: [...f.tep], buoc, viec: ds.find((d) => d.viec === 'Chọn bước tiếp')?.v || (f.k ? null : x.viec) }, im = soViec() > 0, chu = [`${kq}` !== `${x.kq}` && (f.kt ? 'ghi Không thi' : `ghi KQ${ov() ? ` Overall ${ov().toFixed(1)}` : ''}`), f.k && `chọn ${tenBuoc(buoc)}`].filter(Boolean).join(', ') || 'sửa KQ'; delete NHAP[h.ten];
    /* Hoàn tác trả lại hết: KQ, bước tiếp, chuyển lớp, việc vừa giao */
    const ghi = () => p.ghi(moi, chu, () => { if (cu) A.ST[h.ten] = cu; ds.forEach((d) => C.boViec(d.v)); if (giu) C.VIEC[giu].push(viecCu); C.soDau(); $('.k-pn', goc)?.dong(); }, im);
    if (doiLop()) return void khungCl(ghi).lam.luuCl(pn); pn.closest('.k-pn').dong(); const lui = ghi(); if (ds.length) CHUNG.viecVuaGiao(ds, { hoan: lui, them: `Đã lưu KQ${f.k ? `, ${tenBuoc(buoc)}` : ''}` });
  };
  return { ten: `Thi thật · ${h.ten}`, phu: [h.lop, h.target && `Target ${h.target}`, x.noi],
    than: `<div class="c-thi"><section><header><h3>Kết quả thi thật</h3><label class="c-tich"><input type="checkbox" data-o="kt" ${f.kt ? 'checked' : ''}><span>Không thi</span></label></header><div class="c-thi-diem" ${f.kt ? 'hidden' : ''}>${oNhan('Ngày thi', oNgay({ gt: f.ngay, nhan: 'Ngày thi', goiY: 'dd/mm/yyyy', ma: 'data-o="ngay"' }))}${['Listening', 'Reading', 'Writing', 'Speaking'].map((t, i) => oNhan(t, `<input class="field so" data-o="d${i}" aria-label="${t}" inputmode="decimal" maxlength="4" value="${f.d[i]}" autocomplete="off">`)).join('')}<div class="c-thi-ov">${oNhan('Overall', `<output>${oOv()}</output>`)}</div></div>
      <div class="c-thi-tep" ${f.kt ? 'hidden' : ''}><b>Bảng điểm</b>${f.tep.map((t, i) => `<span class="a-tep">${A.thoat(t)}<button type="button" data-a="boTep:${i}" aria-label="Bỏ ${A.thoat(t)}">✕</button></span>`).join('')}<label class="link-nho a-nut-tep">+ Tệp<input type="file" multiple class="sr-only" data-o="tep" accept="image/*,.pdf"></label></div></section>
      <section><header><h3>Bước tiếp</h3>${p.chon ? `<span data-goi>${goiY() && `Gợi ý: ${goiY()}`}</span>` : ''}</header>${!p.chon ? `<p>${x.buoc ? gonBuoc(x.buoc, h) : choAi(h)}</p>` : `<div class="c-thi-huong" role="group" aria-label="Bước tiếp">${HUONG.map(([k, t]) => `<button type="button" data-a="huong:${k}" aria-pressed="${f.k === k}">${t}</button>`).join('')}</div>${hoc() ? oHoc() : f.k ? oHet() : ''}`}</section></div>`,
    chan: `<button type="button" class="btn" data-a="dong" data-dong>Đóng</button><span class="a-thieu do" data-loi role="alert"></span><button type="button" class="btn btn-primary" data-a="luu">${nutLuu()}</button>`,
    sau: (pn) => { $$('[data-lich]', pn).forEach((b) => b.addEventListener('click', () => { const i = $('input', b.parentElement), o = i.dataset.o; moLich(b, { gt: docO(f[o]) || DL.nay, chiNgay: 1, chon: (v) => { f[o] = i.value = ghiO(v); veSo(pn); } }); }));
      $('.c-thi-diem', pn).addEventListener('keydown', (e) => { if (e.key !== 'Enter' || !/^d\d$/.test(e.target.dataset.o)) return; e.preventDefault(); const i = +e.target.dataset.o[1]; (i < 3 ? $(`[data-o=d${i + 1}]`, pn) : $('.c-thi-huong button', pn) || $('[data-a=luu]', pn)).focus(); }); },
    go: (pn, t) => { const o = t.dataset?.o; if (!o || t.type === 'checkbox' || t.type === 'file' || t.matches('select')) return; if (/^d\d$/.test(o)) f.d[o[1]] = t.value; else f[o] = t.value; veSo(pn); },
    doi: (pn, t) => { const o = t.dataset?.o; if (t.type === 'file') { f.tep.push(...[...t.files].map((x1) => x1.name)); return A.lai(pn); } if (t.type === 'checkbox') f[o] = t.checked; else if (t.matches('select')) f[o] = t.value; else return; A.lai(pn); },
    lam: { huong: (pn, k) => { f.k = f.k === k ? '' : k; if (f.lop && !lopKhac.includes(f.lop)) f.lop = ''; A.lai(pn); }, boTep: (pn, i) => { f.tep.splice(+i, 1); A.lai(pn); },
      lt: (pn, k) => { f.lt = k; f.lop = ''; /* RF: chọn sẵn môn dưới Target */ const yeu = f.d.flatMap((v, i) => (band(gonDiem(v)) && +gonDiem(v) < tg0 ? [['L'], ['R'], ['W1', 'W2'], ['S']][i] : [])); f.mon = k === 'RF' && yeu.length && yeu.length < 5 ? yeu : [...KN]; A.lai(pn); },
      mon: (pn, k) => { f.mon = KN.filter((m) => (m === k) !== f.mon.includes(m)); A.lai(pn); }, luu: luuHet } };
};
/* mở từ Danh sách (ghi = lưu tại dòng) hay từ việc Chọn bước tiếp */
C.moThi = CHUNG.moThiThat = ({ ten, vai = manNay().vai, toi = C.toi(), ghi }) => { const h = C.hv(ten); return A.moKhung({ loai: 'thi', hv: ten, vai, toi, chon: duocChon(h, vai, toi), ghi: ghi || ((moi, chu, sau, im) => { const tra = doiO(ten, moi, chu), lui = () => { tra(); sau(); }; im || bao(`✓ Đã lưu · ${ten}`, lui); return lui; }) }); };
const duocChon = (h, vai, toi) => /Head|GĐCN/.test(vai) || (vai === 'TVV' && h.tvv === toi) || (vai === 'GVCN' && C.lop(h.lop)?.gvcn === toi); /* GVCN của lớp HV: N499 ② */

C.lich = { lay, tinh, thang, khoa, thuTu, laNgay, daThi, THANG_NAY, docO, ghiO, oNgay, moLich, mtGan, diem, oMt, oLich, oKq, oChu, suaLich, suaChu, duocChon, phuLich, doiO };
