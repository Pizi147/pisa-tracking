/* Nhóm A · đồ dùng chung: HV, trạng thái của từng tuyến, bộ dựng khung việc. Một khung việc chạy được ở hai chỗ: cột phải trang Công việc và panel mở trên trang khác.
   Mỗi thao tác đổi ST[ten] rồi vẽ lại; Hoàn tác = trả ST về bản chụp trước đó. */
const A = (CHUNG.A = {});
A.KN = { L: 'Listening', R: 'Reading', W1: 'Writing Task 1', W2: 'Writing Task 2', S: 'Speaking' };
A.han = { chon: '15/09/26', viec: '20/09/26', hop: '27/09/26', duyet: '17/09/26' };
/* người theo lớp */
const VINH = 'Lâm Quang Vinh', HUONG = 'Đỗ Thu Hương', DUYEN = 'Võ Mỹ Duyên', QUAN = 'Đặng Thanh Quân', lopGv = (gvcn, L, R, W1, W2, S) => ({ gvcn, L, R, W1, W2, S, tvv: MAI });
const LOP = (A.LOP = { 'MB FT 101': lopGv(HA, HA, HA, KHOA, LINH, THUTRANG), 'MB FT 102': lopGv(LINH, LINH, HA, KHOA, KHOA, THUTRANG), 'MB FT 103': lopGv(LINH, LINH, '', KHOA, LINH, ''), 'MB FT 104': lopGv(LINH, LINH, LINH, KHOA, KHOA, THUTRANG), 'MB FT 105': lopGv(VINH, HUONG, HUONG, VY, DUYEN, VINH), 'MB FT RF 12': lopGv(KHOA, HA, KHOA, KHOA, LINH, THUTRANG), 'CP FT 05': { ...lopGv(QUAN, QUAN, QUAN, QUAN, LINH, QUAN), tvv: 'Đỗ Minh Trang' } });
A.nguoi = (lop) => LOP[lop] || LOP['MB FT 101'];
/* buoc: ph = Trao đổi với PH, gap = GVCN gặp HV, hop = họp CX / GĐCN (sinh hai việc: xếp lịch, kết quả) */
A.BUOC = { ph: 'Trao đổi với PH', gap: 'GVCN gặp HV', hop: 'Meeting CX / GĐCN' };
const SOS_CU = (m, luot, tuan) => ({ m, luot, tuan });
A.HV = {
  'Hồ Minh Quân': { lop: 'MB FT 105', m: 2, luot: 'MT1', tuan: 'W2 SEP', ovr: '5.0', ovrL: '−0.5', kv: '5.5', ke: 'MT2 · W3 OCT', keKv: '6.0', tg: '6.0', buoc: ['ph', 'gap'], kn: { L: ['5.0', '−0.5'], S: ['4.5', '−1.0'] }, dat: ['Reading', 'Writing'] },
  'Kiều Thu Trang': { lop: 'MB FT 105', m: 3, luot: 'MT2', tuan: 'W2 SEP', ovr: '5.5', ovrL: '−0.5', kv: '6.0', ke: 'MT3 · W2 NOV', keKv: '6.5', tg: '6.5', buoc: ['ph', 'gap', 'hop'], kn: { L: ['5.5', '−0.5'], R: ['5.0', '−1.0'], W2: ['5.0', '−1.0'] }, dat: ['Speaking'], truoc: SOS_CU(2, 'MT1', 'W3 JUL') },
  'Đinh Gia Huy': { m: 1, luot: 'MT1', tuan: 'W2 SEP', ovr: '5.0', ovrL: '−0.5', kv: '5.5', ke: 'MT2 · W3 OCT', keKv: '6.0', tg: '6.5', buoc: ['ph'], kn: { R: ['4.0', '−1.5'] }, dat: ['Listening', 'Writing', 'Speaking'] },
  'Đặng Quốc Bảo': { lop: 'MB FT RF 12', tvv: 'Lê Thu', m: 2, luot: 'MT1', tuan: 'W2 SEP', ovr: '6.0', ovrL: '−0.5', kv: '6.5', ke: 'MT2 · W3 OCT', keKv: '6.5', tg: '6.5', buoc: ['ph', 'gap'], kn: { L: ['5.5', '−1.0'], R: ['5.5', '−1.0'] }, dat: ['Writing', 'Speaking'] },
  'Trương Khánh An': { lop: 'MB FOU 11', mini: 1, m: 0, luot: 'Final', tuan: 'W4 AUG', ovr: '', ovrL: '', kv: '70 %', ke: 'Mini Test', keKv: '', tg: '6.5', buoc: [], kn: { L: ['56 %', '−14 %'] }, dat: [] },
  'Quách Thành Nam': { lop: 'MB FT 103', m: 1, luot: 'MT1', tuan: 'W3 AUG', ovr: '5.0', ovrL: '−0.5', kv: '5.5', ke: 'MT2 · W4 SEP', keKv: '6.0', tg: '6.0', buoc: ['ph'], kn: { R: ['4.5', '−1.0'], S: ['4.5', '−1.0'] }, dat: ['Listening', 'Writing'] },
};
Object.keys(A.HV).forEach((t) => { const h = A.HV[t]; h.ten = t; h.lop ||= DL.hv[t]?.lop || 'MB FT 101'; });
/* HV khác trong DL: dựng tuyến mặc định để nhóm B, C gọi được */
const goc0 = (k) => (k === 'W' ? 'W2' : k);
A.hv = (ten, k) => { k = goc0(k); const h = A.HV[ten]; if (h) { if (k && !h.kn[k]) h.kn[k] = A.diemKn?.(ten, k) || ['5.5', '−0.5']; return h; }
  const d = DL.hv[ten] || {}, hc = CHUNG.c?.hv(ten), ds = [...new Set([...(d.kn || []).map(goc0), ...(k ? [k] : [])])]; return (A.HV[ten] = { ten, lop: d.lop || hc?.lop || 'MB FT 101', m: d.sos || (hc ? hc.sos?.[0] || 0 : 1), luot: d.mt || 'MT2', tuan: 'W2 SEP', ovr: d.diem || '5.5', ovrL: '−0.5', kv: d.kyVong || '6.0', ke: d.mtKe || 'MT3 · W2 NOV', keKv: '6.0', tg: d.target || '6.5', buoc: ['ph'], kn: Object.fromEntries((ds.length ? ds : ['R']).map((x) => [x, ['5.5', '−0.5']])), dat: [], macDinh: !ds.length }); };
A.tvv = (ten) => { const s = A.ST[ten], h = A.HV[ten]; return s?.tvv ?? (h?.koTvv ? '' : h?.tvv || A.nguoi(h?.lop).tvv); };
A.gv = (ten, k) => { const h = A.HV[ten], c = A.ST[ten]?.c?.[k]; return c?.gv || A.nguoi(h.lop)[k] || THUTRANG; };
/* ---- trạng thái ---- */
A.ST = {};
const MT_CU = { L: ['Section 3, điền bảng, đúng 4/10', 'nghe được từ khoá nhưng không kịp ghi', '"accommodation" viết sai 2 lần'], R: ['Passage 3, Matching Headings, đúng 2/7', 'đọc chậm, đoán theo từ giống', 'câu 31, 33 bỏ trống'], W1: ['thân bài chỉ kể số, chưa so sánh', 'chưa biết chọn số nổi bật', 'viết đủ 12 số của bảng'], W2: ['thân bài 2 chưa có ví dụ', 'chưa lập dàn ý, câu phức sai', '"people is", lặp "important" 5 lần'], S: ['Part 2 nói được 50 giây', 'thiếu ý, hay dừng để sửa', '"he go", bỏ đuôi -s'] };
/* Nội dung PA: một chuỗi chữ trơn hai dòng "Tập trung: …", "Lưu ý: …" ; chuỗi cũ không nhãn thì là Tập trung */
A.ND_MAU = ['Tập trung', 'Lưu ý']; A.ghepNd = (...d) => A.ND_MAU.map((t, i) => (d[i]?.trim() ? `${t}: ${d[i].trim()}` : '')).filter(Boolean).join('\n');
A.tachNd = (nd = '') => { const [a, b = ''] = nd.split(/\s*Lưu ý:\s*/); return [a.replace(/^\s*Tập trung:\s*/, '').trim(), b.trim()]; };
A.bb = (ds, lop = '') => `<dl class="a-bb ${lop}">${ds.filter((x) => x && x[1]).map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl>`;
A.bangNd = (nd) => A.bb(A.tachNd(nd).map((x, i) => [A.ND_MAU[i], A.thoat(x)]));
A.dongNd = (nd) => A.tachNd(nd).map((x, i) => (x ? `<small><b>${A.ND_MAU[i]}</b> ${A.thoat(x)}</small>` : '')).join('');
A.PA_ND = { L: A.ghepNd('Nghe chép hai đoạn Section 3 mỗi tuần', 'GV chữa lỗi chính tả'), R: A.ghepNd('Hai bài Matching Headings mỗi tuần', 'GV chữa ngay trên lớp'), W1: A.ghepNd('Viết một đoạn so sánh số liệu mỗi tuần', 'Chọn số nổi bật trước khi viết'), W2: A.ghepNd('Viết một dàn ý Task 2 mỗi tuần', 'Mỗi thân bài có một ví dụ'), S: A.ghepNd('Ghi âm một đề Part 2 mỗi tuần', 'Nói đủ 90 giây, không dừng để sửa') };
A.ND_KEM = A.ghepNd('Kèm 1-1 mỗi tuần 30 phút', 'Chữa bài trên lớp trước');
const caseMoi = (A.caseMoi = (tt, k, ke) => ({ tt, nhom: tt === 'mota' ? [] : ['Kỹ năng làm bài'], mt: tt === 'mota' ? ['', '', ''] : [...MT_CU[k]], pa: [{ loai: 'Xếp tự học', nd: A.PA_ND[k], den: ke, tt: tt === 'mota' ? 'cho' : 'chay', quyChe: 1, ky: [] }] }));
A.moi = (ten, k) => {
  A.vao?.(); if (!A.ST[ten] && A.dung?.(ten, k)) return A.ST[ten];
  const h = A.hv(ten, k); if (A.ST[ten]) { if (k && !A.ST[ten].c[goc0(k)]) { A.ST[ten].c[goc0(k)] = { ...caseMoi('mota', goc0(k), h.ke), moNgay: A.ngayLuot(h) }; A.ST[ten].k[goc0(k)] = true; } return A.ST[ten]; }
  const s = (A.ST[ten] = { mo: ten !== 'Hồ Minh Quân', b: Object.fromEntries(h.buoc.map((x) => [x, true])), k: {}, ly: {}, xong: {}, kq: {}, duyet: '', theo: null, bl: [], nk: [], tep: [], c: {} });
  Object.keys(h.kn).forEach((x) => { s.k[x] = true; s.c[x] = caseMoi(h.kn[x][2] === 'chay' ? 'chay' : 'mota', x, h.ke); });
  if (ten === 'Trương Khánh An') { s.moNgay = '30/08/26'; s.c.L = caseMoi('chay', 'L', 'Mini Test'); Object.assign(s.c.L.pa[0], { loai: 'Bổ trợ miễn phí', quyChe: 0, den: 'Mini Test · W2 SEP', nd: A.ghepNd('Hai buổi: Section 3 điền bảng, Section 4 điền từ', 'HV mang vở ghi từ vựng'), ky: [{ ky: 'Buổi cuối · W2 SEP', han: '17/09/26', tt: 'no', mini: 1, cuoi: 1 }] }); }
  if (ten === 'Đinh Gia Huy') { s.xong = { ph: '14/09/26' }; s.moNgay = '11/09/26'; s.c.R = caseMoi('chay', 'R', h.ke); s.c.R.pa[0].ky = [{ ky: 'W2 SEP', tt: 'chuyen', ct: 'Chuyển lớp' }]; s.c.R.tu = HA; }
  if (ten === 'Quách Thành Nam') { s.xong = { ph: '28/08/26' }; s.moNgay = '24/08/26'; [['R', HA], ['S', THUTRANG]].forEach(([x, g]) => { s.c[x] = caseMoi('chay', x, h.ke); s.c[x].gv = g; s.c[x].choGv = 1; }); }
  if (k && !s.c[goc0(k)]) s.c[goc0(k)] = caseMoi('mota', goc0(k), h.ke);
  return s;
};
A.datLai = () => { Object.keys(A.ST).forEach((t) => delete A.ST[t]); };
/* ---- mảnh hình dùng chung ---- */
A.pill = (m) => !m ? '' : `<span class="inline-flex h-[22px] items-center whitespace-nowrap rounded px-2 text-[13px] font-semibold ${S_LOP[m]}">SOS ${m}</span>`;
/* chênh so với kỳ vọng: dưới kỳ vọng mới đỏ, đạt thì màu đạt */
A.lech = (t) => (t ? `<i class="${String(t).startsWith('−') ? '' : 'dat'}">${t}</i>` : '');
A.la = (n, toi) => (n === toi ? 'Bạn' : n);
A.thoat = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
A.luuY = (lop, t) => `<span class="tt-luu ${lop}">${t}</span>`;
A.moTa = (h, coDiem = true) => { const so = (t) => parseFloat(t.replace('−', '-')) || 0, g = []; Object.entries(h.kn).forEach(([k, v]) => { const t = A.KN[k].replace(/ Task \d/, ''); if (!g.some((x) => x[0] === t)) g.push([t, v[1]]); }); const nho = Math.min(...g.map((x) => so(x[1])));
  return `<span class="block"><b>${h.ten}</b> đang ở trạng thái <b>SOS ${h.m}</b> sau <b>${h.luot} · ${h.tuan}</b>.</span>${coDiem ? `<ul class="chu-ds"><li class="chu-o-diem"><span>Overall <b>${h.ovr}${A.lech(h.ovrL)}</b> <small>Kỳ vọng ${h.kv}</small></span>${g.map(([t, l]) => `<span class="${so(l) === nho && nho < 0 ? 'nang' : ''}">${t} <b>${l}</b></span>`).join('')}${h.dat.map((t) => `<span>${t} <b><i class="dat">Đạt</i></b></span>`).join('')}</li><li>${h.keKv ? `Kỳ vọng tiếp theo: ${h.ke} · <b>${h.keKv}</b> · ` : ''}Target <b>${h.tg}</b></li></ul>` : ''}`; };
const THANH = $('.vb-thanh', NEN('panel-case-mota')).outerHTML;
const LENH = { Đậm: 'bold', Nghiêng: 'italic', 'Gạch chân': 'underline', 'Danh sách': 'insertUnorderedList', 'Danh sách số': 'insertOrderedList' };
/* ô soạn có thanh định dạng. ma: tên ô ; mau: nhãn mẫu [[nhãn, ví dụ]] ; dong: chữ đã có */
A.soan = (ma, nhan, { goiY = '', html: h = '', phai = '' } = {}) => `<div class="vb-soan thap"><div role="textbox" aria-multiline="true" aria-label="${nhan}" contenteditable="true" tabindex="0" class="vb-soan-o ${h ? '' : 'trong'}" data-soan="${ma}" data-goi-y="${goiY}">${h}</div>${phai ? THANH.replace(/<\/div>\s*$/, `<span class="vb-thanh-phai">${phai}</span></div>`) : THANH}</div>`;
/* chữ thật trong một ô có nhãn mẫu, bỏ nhãn. "Lưu không" = còn dưới 8 ký tự. */
A.chuThat = (o, m) => { let t = [...o.childNodes].map((n) => n.textContent.replaceAll('\u00a0', ' ').trim()).join('\n'); m.forEach(([a]) => (t = t.replace(a + ':', ''))); return t.replace(/\s+/g, ' ').trim(); };
A.TOI_THIEU = 8;
/* ruột ô Theo dõi. ng: người phụ trách, không lặp lại ở đây */
A.theoChinh = (ten, k) => ({ rieng: ((A.ST[ten].theoC ||= {})[k] ||= []), get theo() { return A.ST[ten].theo; } });
/* đầu cột của các khối danh sách trong khung việc (N496 ⑨) */
A.dauCot = (...c) => `<li class="a-cot">${c.map((x) => `<span>${x}</span>`).join('')}</li>`;
/* chinh: người theo dõi của việc chính SOS, không bỏ được ở đây ; theo = người thêm riêng cho việc này. Ô chỉ hiện người, không ghi nguồn */
const anhTheo = (l, ng) => { const ds = [...new Set(l)].filter((n) => n && n !== ng); return ds.length ? dsAnh(ds) : '<span class="text-faint">Thêm người</span>'; };
A.oTheo = (theo, ng, chinh = []) => `<span class="kgv-nhan">Theo dõi</span><span class="kgv-gt"><button type="button" class="o-bam" data-a="theo" aria-haspopup="dialog">${anhTheo([...chinh, ...theo], ng)}<span aria-hidden="true" class="mui">▾</span></button></span>`;
/* doiNg, doiHan, khan: người giao việc (và Head với việc lớp) sửa ngay ở khối đầu */
A.nguoiViec = (v, ng, han, { ht, doiHan, doiNg, khan = null, dong, qua = '', chinh, koTheo, trong = 'Chờ phân công GV' } = {}) => { const s = A.ST[v.ten], h = A.HV[v.ten], theo = s.theo || (s.theo = [...new Set([A.nguoi(h.lop).gvcn, ...Object.keys(h.kn).filter((k) => s.k[k]).map((k) => A.gv(v.ten, k)), A.tvv(v.ten), VY])].filter(Boolean));
  return `<div class="kgv mt-4 ${ht != null ? 'co-ht' : ''}">${ht != null ? `<span class="kgv-ht"><button type="button" class="nut-ht" data-a="xong" aria-pressed="${!!ht}">${ht ? '<svg class="vong vong-xong" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' + (dong ? 'Đã đóng' : 'Hoàn thành') : '<i aria-hidden="true" class="vong"></i>Chưa hoàn thành'}</button></span>` : ''}<div class="kgv-o kgv-pt"><span class="kgv-nhan">Phụ trách</span><span class="kgv-gt">${doiNg ? `<button type="button" class="o-bam" data-a="doiNg" aria-haspopup="menu" aria-label="Đổi người phụ trách: ${ng}">` : '<span class="min-w-0">'}${ng ? anh(ng, 1) : '<span class="text-soon font-semibold">' + trong + '</span>'}${ng === v.toi ? '<span class="ban"> (bạn)</span>' : ''}${doiNg ? '<span aria-hidden="true" class="mui">▾</span></button>' : '</span>'}</span></div>${koTheo ? '' : `<div class="kgv-o kgv-theo">${chinh ? A.oTheo(chinh.rieng, ng, chinh.theo || theo) : A.oTheo(theo, ng)}</div>`}<div class="kgv-o kgv-han"><span class="kgv-nhan">Hạn</span><span class="kgv-gt">${((mauH, o) => (doiHan ? `<button type="button" class="o-bam han" data-a="doiHan" aria-label="Sửa hạn ${han}">${o}</button>` : o))(0, `<span class="text-sm font-medium tabular-nums ${qua || (!ht && han && { qua: 'text-late', sap: 'text-soon' }[CHUNG.c?.mauHan(han)]) || 'text-dim'}">${han}</span>`)}${khan == null ? '' : `<button type="button" class="nut-khan" data-a="khan" aria-pressed="${!!khan}"><svg aria-hidden="true" viewBox="0 0 12 12" width="12" height="12"><path d="M6.9 1 2.7 6.8h3l-.7 4.2 4.4-6H6.4z" fill="currentColor"/></svg>Khẩn cấp</button>`}</span></div></div>`; };
/* việc khác của HV (hàm của nhóm B) ; việc đã nằm trong Tuyến của khung thì không lặp */
const TRONG_TUYEN = /^(Chọn bước SOS|GVCN gặp HV|Trao đổi với PH · SOS|Mô tả Case|Xác nhận PA|Thêm PA|Kết quả PA)/, KHUNG_TUYEN = ['case', 'sos', 'ph', 'gap', 'lich', 'hop'];
A.viecKhac = (v) => { const t = CHUNG.b?.HV[v.ten] && CHUNG.b.viecKhac?.(v.ten, KHUNG_TUYEN.includes(v.loai) ? { mo: 'sos' } : { mo: 'bg' }, { vai: v.vai, toi: v.toi }); if (!t) return ''; const d = html(t); if (KHUNG_TUYEN.includes(v.loai)) $$('li', d).filter((x) => TRONG_TUYEN.test($('.b-viec', x).textContent.trim())).forEach((x) => x.remove()); const n = $$('li', d).length; $('summary', d).firstChild.data = `Việc khác với HV này · ${n}`; return n ? d.outerHTML : ''; };
A.duoi = (v) => { const s = A.ST[v.ten]; return `<div class="a-vk" data-khac>${A.viecKhac(v)}</div><div class="a-duoi"><section class="bl"><h4 class="muc-h">Bình luận</h4>${s.bl.length ? `<ul class="a-bl">${s.bl.map((b, i) => `<li><span class="anh-nguoi" data-co="24" aria-hidden="true">${b.ng.split(' ').slice(-2).map((x) => x[0]).join('')}</span><div><b>${b.ng}</b> <small>${b.luc}</small><p>${A.thoat(b.chu)}</p></div>${b.ng === v.toi ? `<button type="button" class="link-nho" data-a="xoaBl:${i}">Xoá</button>` : ''}</li>`).join('')}</ul>` : ''}<div class="bl-o">${A.soan('bl', 'Viết bình luận', { goiY: 'Viết bình luận…', phai: '<button type="button" class="btn btn-primary btn-sm" data-a="guiBl" disabled>Gửi</button>' })}</div></section></div>
  <div class="a-bc"><div class="flex flex-wrap items-center gap-x-3 gap-y-1"><span>Bằng chứng · ${s.tep.length || 'chưa có'}</span>${s.tep.map((t, i) => `<span class="a-tep">${A.thoat(t)}<button type="button" data-a="xoaTep:${i}" aria-label="Bỏ ${A.thoat(t)}">✕</button></span>`).join('')}<label class="link-nho a-nut-tep">+ Tệp<input type="file" multiple class="sr-only" data-tep></label><button type="button" class="link-nho" data-a="lienKet">+ Liên kết</button></div></div>
  <div class="pt-3"><details class="ls muc-pn" ${v.moNk ? 'open' : ''}><summary><span class="muc-h">Nhật ký</span><svg class="ls-chev" viewBox="0 0 12 12"><path d="M3 4.5l3 3 3-3"/></svg></summary>${s.nk.length ? `<ul class="a-nk">${s.nk.map((n) => `<li><span>${n.luc}</span><b>${n.ng}</b><span>${n.chu}</span></li>`).join('')}</ul>` : '<p class="ls-rong">Chưa có thay đổi nào.</p>'}</details></div>`; };
/* ---- bộ dựng: VE[loai](v) → { ten, phu, phai, than, chan, sau(pn) } ---- */
A.VE = {}; A.LAM = {};
const ruot = (kq) => `<header class="flex min-h-[52px] shrink-0 flex-wrap items-start gap-x-3.5 border-b py-2 pl-5 pr-2" style="border-color:var(--line)"><div class="min-w-0 flex-1">${kq.quay ? '<div class="flex"><button type="button" data-a="chinh" class="a-quay"><span aria-hidden="true">‹</span>Quay lại việc chính</button></div>' : ''}<h2 class="a-h2">${kq.ten}</h2>${kq.phu ? `<div class="a-phu">${kq.phu.filter(Boolean).map((x) => `<span>${x}</span>`).join('')}</div>` : ''}</div><span class="ml-auto flex shrink-0 items-center gap-1">${kq.menu ? '<button type="button" data-a="menu" aria-label="Thao tác phụ" aria-haspopup="menu" class="grid h-9 w-9 shrink-0 cursor-pointer place-items-center rounded-lg border-0 bg-transparent p-0 text-[16px] leading-none text-dim hover:text-[color:var(--text)]">⋯</button>' : ''}<button type="button" data-dong data-a="dong" aria-label="Đóng" class="grid h-9 w-9 shrink-0 cursor-pointer place-items-center rounded-lg border-0 bg-transparent p-0 text-[16px] leading-none text-dim hover:text-[color:var(--text)]">✕</button></span></header><div class="pn-than a-than min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-6">${kq.than}</div>${kq.chan ? `<footer class="shrink-0 border-t" style="border-color:var(--line);background:var(--surface)"><div class="flex min-h-[52px] flex-wrap items-center gap-2 px-5 py-2">${kq.chan}</div></footer>` : ''}`;
const tieuDiem = (pn) => { const e = document.activeElement; if (!pn.contains(e)) return null; const k = ['data-a', 'data-soan', 'data-o'].find((x) => e.hasAttribute(x)); return k ? `[${k}="${e.getAttribute(k)}"]${e.dataset.ten ? `[data-ten="${e.dataset.ten}"]` : ''}` : null; };
A.hien = (pn, v, dau) => {
  const td = !dau && tieuDiem(pn); if (v.ten) A.moi(v.ten, v.kn); if (v.kn) v.kn = goc0(v.kn); const cu = $('.pn-than', pn)?.scrollTop || 0, kq = A.VE[v.loai](v); pn._v = v; pn._kq = kq; pn.setAttribute('aria-label', kq.ten.replace(/<[^>]+>/g, '')); pn.innerHTML = ruot(kq);
  if (!pn._nghe) nghe(pn); $('.pn-than', pn).scrollTop = dau ? 0 : cu; kq.sau?.(pn); if (td) $(td, pn)?.focus({ preventScroll: true });
  if (v.loai === 'manh') return; pn.closest('.k-pn')?.setAttribute('aria-label', pn.getAttribute('aria-label')); A.roiTa?.(v); if (v.ten) A.dongBo?.(v.ten); A.sauVe?.(v);
};
/* một mảnh của nhóm A gắn vào khung nhóm B: có trạng thái, tự nghe, tự vẽ lại trong phần của nó */
A.VE.manh = (v) => ({ ten: '', than: v.ve(v), sau: (o) => { o.removeAttribute('aria-label'); o.replaceChildren(...$('.pn-than', o).childNodes); } });
/* việc không phải SOS: trạng thái để riêng theo khoá của việc, không lẫn vào tuyến SOS của HV */
A.stViec = (khoa, lop, theo, nk = []) => { A.HV[khoa] ||= { ten: khoa, lop, m: 0, luot: '', tuan: '', buoc: [], kn: {}, dat: [], macDinh: 1 }; const s = A.moi(khoa); if (!s.theo) { s.theo = [...new Set(theo.filter(Boolean))]; s.nk.push(...nk); } return s; };
/* đang giữ chuột thì đợi thả xong mới vẽ lại, để không nuốt mất cú bấm */
let bam = false; document.addEventListener('mousedown', () => (bam = true), true); document.addEventListener('mouseup', () => (bam = false), true);
A.sauBam = (f) => (bam ? document.addEventListener('mouseup', () => setTimeout(f, 40), { once: true }) : setTimeout(f, 0));
A.lai = (pn) => A.hien(pn, pn._v);
A.sang = (pn, v) => A.hien(pn, { toi: pn._v.toi, vai: pn._v.vai, ...v }, true);
/* đổi trạng thái có Hoàn tác thật. chuBao rỗng thì không hiện hộp báo (đã có "✓ Đã lưu · Hoàn tác" tại ô) */
A.doi = (pn, chuBao, f, nk) => {
  const v = pn._v, ten = v.ten, cu = structuredClone(A.ST[ten]), giu = { ...v }, sang = f(A.ST[ten]); if (nk) A.ST[ten].nk.unshift({ luc: '14/09/26', ng: v.toi, chu: nk });
  const lui = () => { A.ST[ten] = cu; Object.keys(v).forEach((k) => k in giu || delete v[k]); Object.assign(v, giu); if (pn.isConnected) A.hien(pn, v); else { A.dongBo?.(ten); A.sauVe?.(v); } }; A.lui = lui; if (sang) A.sang(pn, sang); else A.lai(pn); if (chuBao) bao('✓ ' + chuBao, lui); return lui;
};
function nghe(pn) {
  pn._nghe = 1;
  /* Trao đổi với PH · SOS ở Việc khác: cùng một khung với bước trong Tuyến */
  pn.addEventListener('click', (e) => { const b = e.target.closest('[data-vk]'); if (/^Trao đổi với PH (· )?SOS/.test(b?.textContent || '')) { e.stopPropagation(); A.sang(pn, { loai: 'ph', ten: pn._v.hv || pn._v.ten }); } });
  pn.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) { const [ten, ...r] = b.dataset.a.split(':'); (pn._kq.lam?.[ten] || A.LAM[ten])?.(pn, r.join(':'), b, e); return; } const t = e.target.closest('.vb-thanh button'); if (t) { const o = $('.vb-soan-o', t.closest('.vb-soan')), l = LENH[t.getAttribute('aria-label')]; if (!o.contains(getSelection().anchorNode)) o.focus(); if (l) document.execCommand(l); else hopLink(t, o); o.dispatchEvent(new Event('input', { bubbles: true })); } });
  pn.addEventListener('mousedown', (e) => { if (e.target.closest('.vb-thanh button')) e.preventDefault(); });
  pn.addEventListener('input', (e) => { const t = e.target; if (t.matches('.vb-soan-o')) t.classList.toggle('trong', !t.classList.contains('o-mau') && !t.textContent.trim()); if (t.dataset?.soan === 'bl') $('[data-a=guiBl]', pn).disabled = !t.textContent.trim(); pn._kq.go?.(pn, t); });
  pn.addEventListener('change', (e) => { const t = e.target; if (t.matches('[data-tep]') && t.files.length) { const ten = [...t.files].map((f) => f.name); return void A.doi(pn, `Đã thêm ${ten.length} tệp`, (s) => { s.tep.push(...ten); }, 'Thêm bằng chứng'); } if (t.matches('.vb-nut-anh input') && t.files[0]) { const o = $('.vb-soan-o', t.closest('.vb-soan')); o.append(Object.assign(new Image(), { src: URL.createObjectURL(t.files[0]), alt: t.files[0].name, className: 'a-anh' })); o.dispatchEvent(new Event('input', { bubbles: true })); return; } pn._kq.doi?.(pn, t); });
  pn.addEventListener('focusout', (e) => pn._kq.roi?.(pn, e.target, e));
}
function hopLink(neo, o) { const s = getSelection(), r = s.rangeCount && o.contains(s.anchorNode) ? s.getRangeAt(0).cloneRange() : null, h = A.hop(neo, { nhan: 'Liên kết', rong: 340, than: '<div class="flex gap-2 p-3"><input class="field min-w-0 flex-1" placeholder="Dán liên kết" aria-label="Liên kết"><button type="button" class="btn btn-primary btn-sm" disabled>Thêm</button></div>' }), i = $('input', h), b = $('button', h); i.addEventListener('input', () => (b.disabled = !/^https?:\/\/\S+\.\S+/.test(i.value.trim()))); b.addEventListener('click', () => { h.dong(); o.focus(); if (r) { s.removeAllRanges(); s.addRange(r); } document.execCommand('insertHTML', false, `<a href="${A.thoat(i.value.trim())}" target="_blank" rel="noreferrer">${A.thoat(i.value.trim())}</a>&nbsp;`); }); }
A.hop = hopNho;
/* hộp hỏi lý do: dùng cho bỏ, xin xoá, từ chối. Nút luôn bấm được, thiếu chữ thì nói ngay cần gì */
A.hoiLyDo = (neo, ten, nut, f, { nhan = 'Lý do', do: mauDo, phu = '' } = {}) => { const h = A.hop(neo, { nhan: ten, rong: 360, than: `<div class="flex flex-col gap-3 p-4"><b class="text-[15px]">${ten}</b>${phu ? `<p class="m-0 text-[14px] text-dim">${phu}</p>` : ''}<label class="block"><span class="mb-1.5 block text-[14px] font-semibold">${nhan}<span class="text-bad" aria-hidden="true"> *</span></span><textarea class="field w-full" rows="2"></textarea></label><p class="a-can" role="alert" hidden></p><div class="flex justify-end gap-2"><button type="button" class="btn" data-dong-hop>Huỷ</button><button type="button" class="btn ${mauDo ? 'btn-danger' : 'btn-primary'}" data-ok>${nut}</button></div></div>` }), i = $('textarea', h), b = $('[data-ok]', h), can = $('.a-can', h); i.addEventListener('input', () => (can.hidden = true)); b.addEventListener('click', () => { const t = i.value.trim(); if (t.length < 3) { can.textContent = t ? 'Ghi rõ hơn, từ 3 ký tự' : 'Cần ghi lý do'; can.hidden = false; return i.focus(); } h.dong(); f(t); }); return h; };
A.thucDon = (neo, muc) => { const h = A.hop(neo, { nhan: 'Thao tác phụ', rong: 260, than: `<ul class="a-menu" role="menu">${muc.map(([t, , d], i) => `<li role="none"><button type="button" role="menuitem" data-i="${i}" class="${d ? 'do' : ''}">${t}</button></li>`).join('')}</ul>` }); $$('[data-i]', h).forEach((b) => b.addEventListener('click', () => { h.dong(); muc[+b.dataset.i][1](neo); })); return h; };
Object.assign(A.LAM, {
  chinh: (pn) => A.sang(pn, { loai: 'sos', ten: pn._v.ten }),
  theo: (pn, _, b) => { const s = A.ST[pn._v.ten], { theo: san = [], rieng } = pn._kq?.theoC || {}, tich = () => rieng || s.theo, ds = [...new Set([...san, ...tich(), HA, KHOA, LINH, THUTRANG, MAI, VY, BINH])];
    A.hop(b, { nhan: 'Theo dõi', rong: 280, than: `<ul class="a-tich">${ds.map((n) => `<li><label><input type="checkbox" value="${n}" ${san.includes(n) ? 'checked disabled' : tich().includes(n) ? 'checked' : ''}>${n}</label></li>`).join('')}</ul>` }).addEventListener('change', (e) => { const n = e.target.value;
      if (rieng) e.target.checked ? rieng.push(n) : rieng.splice(rieng.indexOf(n), 1); else s.theo = e.target.checked ? [...s.theo, n] : s.theo.filter((x) => x !== n);
      $('[data-a=theo]', pn).firstElementChild.outerHTML = anhTheo([...san, ...tich()], $('.kgv-pt b', pn)?.textContent); }); },
  guiBl: (pn) => { const chuBl = $('[data-soan=bl]', pn).innerText.trim(); A.doi(pn, 'Đã gửi bình luận', (s) => { s.bl.push({ ng: pn._v.toi, luc: '14/09/26', chu: chuBl }); }); },
  xoaBl: (pn, i) => A.doi(pn, 'Đã xoá bình luận', (s) => { s.bl.splice(+i, 1); }),
  xoaTep: (pn, i) => A.doi(pn, 'Đã bỏ bằng chứng', (s) => { s.tep.splice(+i, 1); }, 'Bỏ bằng chứng'),
  lienKet: (pn, _, b) => { const h = A.hop(b, { nhan: 'Thêm liên kết', rong: 340, than: '<div class="flex gap-2 p-3"><input class="field min-w-0 flex-1" placeholder="Dán liên kết" aria-label="Liên kết"><button type="button" class="btn btn-primary btn-sm" disabled>Thêm</button></div>' }), i = $('input', h), n = $('button', h); i.addEventListener('input', () => (n.disabled = !/^https?:\/\/\S+\.\S+/.test(i.value.trim()))); n.addEventListener('click', () => { h.dong(); A.doi(pn, 'Đã thêm liên kết', (s) => { s.tep.push(i.value.trim().replace(/^https?:\/\//, '')); }, 'Thêm bằng chứng'); }); },
  hoanTac: () => { A.lui?.(); A.lui = null; },
});
/* mở trên màn bất kỳ ; ở trang Công việc thì khung tự ghim bên phải */
A.moKhung = (v) => { const pn = $('[data-pn]', moPanel({ ten: '…', than: '' })); A.hien(pn, v, true); pn.focus(); return pn; };
/* khung nhóm A đang ghim sẵn thì đổi ruột tại chỗ */
A.cotPhai = (g, v) => { const pn = $('.k-ghim [data-pn]', g); if (!pn?._v) return A.moKhung(v); A.hien(pn, v, true); return pn; };
goc.addEventListener('dongkhung', () => { $$('.cvA-v.dang-chon, .c-con .dang-chon', goc).forEach((x) => x.classList.remove('dang-chon')); A.daDong?.(); });
const nguoiVai = (v, h) => { const n = A.nguoi(h.lop); return { GV: null, GVCN: n.gvcn, TVV: MAI }[v]; };
const chonToi = A.chonToi = (vai, ten, k) => { const o = manNay(), h = A.hv(ten, k); vai = vai || o?.vai || 'GVCN'; return { vai, toi: o?.vai === vai ? o.toi || TOI[vai] : nguoiVai(vai, h) || (vai === 'GV' && k ? A.gv(ten, goc0(k)) : TOI[vai]) }; };
/* danh sách nghe khung việc: gỡ khi rời màn, để màn sau không vẽ vào chỗ đã mất */
A.datVe = (sauVe, daDong = null) => { A.sauVe = sauVe; A.daDong = daDong; khiRoi(() => { A.sauVe = null; A.daDong = null; }); };
