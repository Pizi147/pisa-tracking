/* v31 · ĐỒNG BỘ HỒ SƠ LỚP + HỒ SƠ HV VỚI PANEL VIỆC v30
   Chạy SAU ../v30/v30.js: dùng lại nguyên dữ liệu, khung panel (khungPanel), khối Tuyến (khoiTuyen), thân Case (PN.case), lịch sử (Back).
   Chỉ thêm: trang hồ sơ lớp (S.trang = 'lop') + hồ sơ HV (S.trang = 'hv') và ghi chú đề xuất ngoài giao diện. Không màu / phông mới. */

/* ---------- dữ liệu thêm (tuyến đã xong, chờ Head duyệt, lượt SOS cũ) — cùng khuôn TUYEN của v30 ---------- */
TUYEN.sos1.luot = 'MT2 · W4 NOV';
Object.assign(TUYEN, {
  vp4: { loai: 'Vi phạm', ten: 'Vi phạm · ' + HV_DAI, lop: 'MB FT 101', hv: HV_DAI, theo: ['vy'], xong: '20/11/2026', buoc: [
    ['xong', 'Ghi vi phạm', '1 lần', 'khoa', '12/11/2026', '', '', [['12/11/2026', 'Thiếu bài tập · Writing']]],
    ['xong', 'Xử lý vi phạm', 'Report 1', 'ha', '13/11/2026', '', '', [['Bậc', 'Report 1 · kế tiếp']]],
    ['xong', 'Trao đổi với PH', 'Vi phạm · Report 1', 'mai', '20/11/2026', '', '', [['Kết quả', 'Đã gọi mẹ HV, mẹ nhắc HV nộp bù.']]],
  ] },
  vp5: { loai: 'Vi phạm', ten: 'Vi phạm · Trần Bảo Long', lop: 'MB FT 101', hv: 'Trần Bảo Long', theo: ['vy', 'ha'], buoc: [
    ['xong', 'Ghi vi phạm', '3 lần / 2 tuần', 'khoa', '27/11/2026', '', '', [['27/11/2026', 'Không làm bài · Writing'], ['23/11/2026', 'Đi muộn'], ['20/11/2026', 'Đi muộn']]],
    ['xong', 'Xử lý vi phạm', 'Không nâng · Report 2', 'ha', '28/11/2026', '', '', [['Bậc', 'Không nâng · giữ Report 2'], ['Lý do', 'HV ốm 2 buổi, có giấy.']]],
    ['dang', 'Head duyệt', '', 'vy', '01/12/2026', 'gan', ''],
    ['cho', 'Trao đổi với PH', 'sau khi Head duyệt', 'mai', ''],
  ] },
  sos0: { luot: 'MT1 · W3 OCT', loai: 'Phối hợp SOS', ten: 'SOS · Ngô Bảo Châu', lop: 'MB FT 101', hv: 'Ngô Bảo Châu', theo: ['ha'], xong: '30/10/2026', buoc: [
    ['xong', 'Lên SOS 2', 'W3 OCT · MT1', 'máy', '22/10/2026', '', '', [['Điểm', 'Overall 5.0 · kỳ vọng MT1 5.5']]],
    ['xong', 'Trao đổi ngắn với HV', '', 'ha', '23/10/2026', '', '', [['Ghi chú', 'HV hứa làm đủ bài Reading.']]],
    ['xong', 'Trao đổi với PH', 'Trao đổi gia đình', 'mai', '30/10/2026', '', '', [['Kết quả', 'Bố HV nắm tình hình, đồng ý theo dõi bài về nhà.']]],
  ] },
});
const NHAN_TN = { vp1: '', vp2: 'WL 2', vp3: 'WL 1', vp4: 'Report 1', vp5: 'Report 2', sos1: 'S3', sos0: 'S2', th1: '' };
const MUC_TN = { 'Vi phạm': ['vp1', 'vp2', 'vp3', 'vp5'], 'Phối hợp SOS': ['sos1'], 'Trao đổi với PH': ['th1'] };
const XONG_TN = ['vp4', 'sos0'];
const HV_LOP = ['Nguyễn Minh An', 'Trần Bảo Long', 'Phạm Gia Hân', 'Lê Hoàng Anh', 'Ngô Bảo Châu', HV_DAI];
/* tên bước NGẮN ở dòng (cùng tên việc trên dòng Công việc — N112) */
Object.assign(VAI_BUOC, { 'Đã thực hiện': 'GVCN thực hiện xử lý', 'GVCN trả lời': 'GVCN trả lời tình hình', 'TVV hỏi': 'TVV hỏi tình hình' });
VIEC.find((v) => v.id === 'y5').viecTen = 'Trả lời tình hình';
VIEC.find((v) => v.id === 'sos1a').ct = 'Trao đổi với HV'; /* [XM-7] tên việc là động từ, không danh từ "Tình hình học" */
const BUOC_NGAN = { 'Xử lý vi phạm': 'Xử lý', 'Đã thực hiện': 'Thực hiện xử lý', 'Vi phạm bị trả lại': 'Sửa vi phạm', 'GVCN trả lời': 'Trả lời tình hình', 'Trao đổi ngắn với HV': 'Trao đổi với HV', 'Kết quả meeting': 'Kết quả họp' };
VAI.gvbm = { nguoi: 'khoa', nhan: 'GVBM', pv: ['toi'] };
Object.assign(MAC_DINH, { cuonPn: false, tepThem31: false, noi31: false, sub: 'yt', cuaToi: false, phXong: false, duyet: null, chuoi: null, tab: 'yt', lsMo: false, lsLoai: 'tat', pvLs: 'lt', tim: '', hvTen: 'Ngô Bảo Châu', moCase: null });

/* ---------- một dòng = một tuyến (một lần xử lý / một lượt SOS / một lần hỏi) ---------- */
const DAU_CC = { xong: 'x', dang: 'd', cho: 'c', tam: 't', bo: 'b' };
const ccHtml = (t) => { const dem = (k) => t.buoc.filter((b) => b[0] === k).length; return `<span class="cc" role="img" aria-label="${dem('xong')} xong, ${dem('dang')} đang làm${dem('cho') ? `, ${dem('cho')} chưa tới lượt` : ''}">${t.buoc.map((b) => `<i class="${DAU_CC[b[0]] || 'c'}"></i>`).join('')}</span>`; };
const tuyenXem = (tid) => { const t = TUYEN[tid]; if (tid !== 'vp5' || S.duyet !== 'da') return t; return { ...t, buoc: t.buoc.map((b) => (b[1] === 'Head duyệt' ? ['xong', b[1], 'Duyệt', b[3], '30/11/2026', '', '', [['Quyết định', 'Duyệt Không nâng · giữ Report 2']]] : b[1] === 'Trao đổi với PH' ? ['dang', b[1], 'Vi phạm · Report 2', b[3], '03/12/2026', '', ''] : b)) }; };
function dangO(tid) {
  const t = tuyenXem(tid); if (t.xong) return `<span class="dim">Xong ${t.xong}</span>`;
  const dg = t.buoc.filter((b) => b[0] === 'dang'); const cua = dg.find((b) => b[3] === toi()) || dg[0]; if (!cua) return '';
  const tenB = BUOC_NGAN[cua[1]] || cua[1]; const ng = cua[3] === toi() ? '<b class="ban">Bạn</b>' : ten(cua[3]);
  const lk = cua[6] ? `<button type="button" class="tb-lk" data-mo="${cua[6]}">${tenB}</button>` : cua[1] === 'Head duyệt' && S.vai === 'head' ? `<button type="button" class="tb-lk" data-ytb="${tid}" data-luon="1">${tenB}</button>` : `<span>${tenB}</span>`;
  return `<span class="dang-o">${lk}<span class="ng">· ${ng}</span>${dg.length > 1 ? `<span class="them-b">+${dg.length - 1} bước</span>` : ''}</span>`;
}
function hanTn(t) {
  if (t.xong) return '<span class="hn"></span>';
  const dg = t.buoc.filter((b) => b[0] === 'dang'); const cua = dg.find((b) => b[3] === toi()) || dg[0]; if (!cua || !cua[4]) return '<span class="hn"></span>';
  const vt = cua[6] && VIEC.find((x) => x.id === cua[6]); const kh = vt && vt.khan;
  return `<span class="hn ${cua[5] || ''} ${kh ? 'khan-o' : ''}">${kh ? '<b>Khẩn</b>' : ''}${cua[5] === 'qua' ? '<span class="sr">quá hạn </span>' : ''}${cua[4]}</span>`;
}
function khayDuyet() {
  if (S.duyet === 'da') return `<div class="yc-nut-tn da"><span class="luu da">✓ Đã duyệt Không nâng · giữ Report 2</span><button type="button" class="nut nut-nho" data-duyet31="">Hoàn tác</button></div>`;
  if (S.duyet === 'tu-choi') return `<div class="yc-nut-tn tc"><span class="dim">GVCN đề nghị Không nâng · giữ Report 2</span><span class="o o-ly"><input placeholder="Lý do từ chối" aria-label="Lý do từ chối" data-toi="ly"></span><button type="button" class="nut nut-nho" data-duyet31="">Huỷ</button><button type="button" class="nut nut-nho nut-chinh" data-a="toast" data-t="Đã từ chối · GVCN nhận lại việc Xử lý · Hoàn tác">Gửi từ chối</button></div>`;
  return `<div class="yc-nut-tn"><span class="dim">GVCN đề nghị Không nâng · giữ Report 2</span><button type="button" class="nut nut-nho" data-duyet31="tu-choi">Từ chối</button><button type="button" class="nut nut-nho nut-chinh" data-duyet31="da">Duyệt</button></div>`;
}
function dongTn(tid, cot1) {
  const t = tuyenXem(tid); const mo = S.mo.includes('y-' + tid); const nh = NHAN_TN[tid];
  const chip = nh ? ` <span class="chip ${/^S\d/.test(nh) ? 'sos' + nh[1] : 'bac'}">${nh}</span>` : '';
  const c1 = cot1 === 'hv' ? `<a href="#" class="ten-hv" data-a="toast" data-t="Mở hồ sơ ${t.hv}">${t.hv}</a>${chip}` : `<span class="lan">${t.luot || t.buoc[0][4]}</span>${chip}`;
  const cuaToi = !t.xong && t.buoc.some((b) => b[0] === 'dang' && b[3] === toi());
  const chon = S.viec && t.buoc.some((b) => b[6] === S.viec);
  const duyet = mo && tid === 'vp5' && S.vai === 'head' ? khayDuyet() : '';
  return `<div class="v vt ${mo ? 'mo' : ''} ${chon ? 'chon' : ''} ${cuaToi ? 'cua-toi' : ''} ${t.xong ? 'xong-tn' : ''}" role="button" tabindex="0" data-ytb="${tid}" aria-expanded="${mo}"><span class="ai">${c1}</span><span class="cc-o">${ccHtml(t)}</span><span class="ct">${dangO(tid)}</span>${hanTn(t)}<span class="mo-tn" aria-hidden="true">${chev('')}</span></div>${mo ? `<div class="khay-tn">${duyet}${khoiTuyen(tid, null, true)}</div>` : ''}`;
}
const thuTuTn = (a, b) => { const h = (tid) => { const t = TUYEN[tid]; const dg = t.buoc.filter((x) => x[0] === 'dang'); return dg.some((x) => (VIEC.find((v) => v.id === x[6]) || {}).khan) ? 0 : dg.some((x) => x[5] === 'qua') ? 1 : dg.some((x) => x[3] === toi()) ? 2 : 3; }; return h(a) - h(b); };
function mucTn(ten, ds, cot1, i, phai) {
  if (!ds.length && !phai) return '';
  const q = ds.filter((tid) => TUYEN[tid].buoc.some((b) => b[0] === 'dang' && b[5] === 'qua')).length;
  let gap = {}; try { gap = JSON.parse(localStorage.getItem('v31-gap') || '{}'); } catch (e) {}
  const g = gap[ten];
  return `<section class="ds ${g ? 'gap' : ''}" aria-label="${ten}"><div class="ds-dau"><button type="button" class="gap-nut" data-gap31="${ten}" aria-expanded="${!g}" aria-label="Gập / mở ${ten}">${chev('')}</button><h3>${ten}</h3><span class="don"><b>${ds.length}</b> ${ten === 'Phối hợp SOS' ? 'lượt' : cot1 === 'hv' ? 'tuyến' : 'lần'}</span>${q ? `<span class="qua-chu">${q} quá hạn</span>` : ''}${i ? ii(i) : ''}${phai ? `<span class="phai-dk">${phai}</span>` : ''}</div>${[...ds].sort(thuTuTn).map((tid) => dongTn(tid, cot1)).join('')}</section>`;
}
const LS_LE = [ /* bản ghi không thành tuyến: nhắc nhở, vi phạm đã xem (không xử lý), tình hình đã trả lời */
  ['nn', 'Lê Hoàng Anh', 'Nhắc nhở · Đi muộn', '18/11/2026 · Lê Minh Khoa'],
  ['vp', 'Phạm Gia Hân', 'Vi phạm · đã xem, không xử lý', '16/11/2026 · Trần Ngọc Hà'],
  ['th', 'Trần Bảo Long', 'Tình hình học · đã trả lời', '10/11/2026 · Trần Ngọc Hà'],
];
function mucXong(cot1, ds, hv) {
  const mo = S.lsMo; const loai = S.lsLoai || 'tat';
  const le = LS_LE.filter((r) => (!hv || r[1] === hv) && (loai === 'tat' || r[0] === loai));
  const tn = loai === 'tat' || loai === 'vp' ? ds : [];
  const chip = `<span class="cum-ls"><span class="doan doan-nho" role="group" aria-label="Loại">${[['tat', 'Tất cả'], ['vp', 'Vi phạm'], ['nn', 'Nhắc nhở'], ['th', 'Tình hình']].map(([k, n]) => `<button type="button" class="${loai === k ? 'on' : ''}" aria-pressed="${loai === k}" data-lsloai="${k}">${n}</button>`).join('')}</span><span class="doan doan-nho" role="group" aria-label="Phạm vi"><button type="button" class="${S.pvLs === 'lt' ? 'on' : ''}" aria-pressed="${S.pvLs === 'lt'}" data-pvls="lt">Lộ trình</button><button type="button" class="${S.pvLs === 'tat' ? 'on' : ''}" aria-pressed="${S.pvLs === 'tat'}" data-pvls="tat">Cả lịch sử</button></span></span>`;
  const n = tn.length + le.length + (S.pvLs === 'tat' && tn.length ? 1 : 0);
  if (!n && loai === 'tat') return '';
  const dongLe = ([, h, nd, ai]) => `<div class="v vt xong-tn le"><span class="ai">${cot1 === 'hv' ? `<a href="#" class="ten-hv" data-a="toast" data-t="Mở hồ sơ ${h}">${h}</a>` : `<span class="lan">${ai.split(' · ')[0]}</span>`}</span><span class="cc-o"></span><span class="ct"><span>${nd}</span><span class="ng dim">· ${cot1 === 'hv' ? ai : ai.split(' · ')[1]}</span></span><span class="hn"></span><span class="mo-tn"></span></div>`;
  return `<section class="ds ${mo ? '' : 'gap'}" aria-label="Lịch sử"><div class="ds-dau phu-dau"><button type="button" class="gap-nut" data-lsmo aria-expanded="${mo}" aria-label="Gập / mở Lịch sử">${chev('')}</button><h3>Lịch sử</h3><span class="don"><b>${n}</b></span></div>${mo ? `<div class="loc-ls">${chip}</div>` : ''}${[...tn.map((tid) => [TUYEN[tid].xong, dongTn(tid, cot1)]), ...le.map((r) => [r[3].split(' · ')[0], dongLe(r)])].sort((a, b) => b[0].split('/').reverse().join('').localeCompare(a[0].split('/').reverse().join(''))).map((x) => x[1]).join('')}${mo && S.pvLs === 'tat' && tn.length ? `<div class="v vt xong-tn"><span class="ai">${cot1 === 'hv' ? '<a href="#" class="ten-hv">Lê Hoàng Anh</a>' : '<span class="lan">MB BE 01</span>'} <span class="chip bac">Report 1</span></span><span class="cc-o"><span class="cc" role="img" aria-label="3 xong"><i class="x"></i><i class="x"></i><i class="x"></i></span></span><span class="ct"><span class="dim">Xong 14/08/2026 · lộ trình cũ</span></span><span class="hn"></span><span class="mo-tn"></span></div>` : ''}${mo && !tn.length && !le.length ? '<p class="chua-co" style="padding:10px 20px">Chưa có gì.</p>' : ''}</section>`;
}
const bangTn = (cot1, khoi) => `<div class="lg lgy ${cot1 === 'lan' ? 'lgy-hv' : ''}"><div class="cot-dau" aria-hidden="true"><span>${cot1 === 'hv' ? 'HV' : 'Lần'}</span><span>Tuyến</span><span>Đang ở</span><span>Hạn</span><span></span></div>${khoi}</div>`;

/* ---------- HỒ SƠ LỚP ---------- */
const TAB_LOP = [['hv', 'Học viên'], ['yt', 'Ý thức & Phối hợp'], ['pt', 'Phân tích lớp'], ['bc', 'Báo cáo PH']];
const CHIP_NHOM = { case: 'Case', ythuc: 'Ý thức', vanhanh: 'Vận hành', hoso: 'Hồ sơ & lộ trình' };
const viecLop = () => VIEC.filter((v) => v.lop === 'MB FT 101' && v.giu === toi() && !v.xong && !XONG.has(v.id) && v.n !== 'cham').sort((a, b) => (a.han || '9').localeCompare(b.han || '9'));
/* dải "Việc cần làm" (giữ chỗ + chip như web; bấm chip mở panel việc 60 % — cùng khung Công việc) */
function daiViecLop() {
  const ds = viecLop(); if (!ds.length) return '';
  const q = ds.filter(quaHan).length; const nhom = [...new Set(ds.map((v) => v.n))];
  return `<div class="dai-viec"><span class="lb">Việc cần làm</span><span class="dem"><b>${ds.length}</b> việc${q ? ` · <span class="qua"><b>${q}</b> quá hạn</span>` : ''}</span><span class="viec-c">${nhom.map((n) => { const vs = ds.filter((v) => v.n === n); const qn = vs.some(quaHan); return `<button type="button" class="chip ${qn ? 'do' : ''}" data-chuoi31="${[...vs.filter(quaHan), ...vs.filter((v) => !quaHan(v))].map((v) => v.id).join(',')}">${CHIP_NHOM[n]}<b>${vs.length}</b></button>`; }).join('')}</span></div>`;
}
function dauLop() {
  const tabs = TAB_LOP.filter(([k]) => !(S.vai === 'bpxl' && k === 'yt'));
  const nYt = VIEC.filter((v) => v.lop === 'MB FT 101' && v.n === 'ythuc' && v.giu === toi() && !v.xong && /qua|gan/.test(mucHan(v.han))).length;
  return `<div class="hs-dau"><h1>MB FT 101</h1><div class="phu"><span>FT · 6 HV</span><span>tuần 9/16</span><span>GVCN ${S.vai === 'gv' ? 'Bạn' : 'Trần Ngọc Hà'}</span></div><span class="phai">${S.vai === 'gv' || S.vai === 'head' ? `<button type="button" class="nut" data-a="toast" data-t="Đổi trang · cuộn tới lưới điểm (giữ như cũ)">Nhập điểm</button>` : ''}<button type="button" class="nut" data-a="toast" data-t="Mở + Task (giữ như cũ)">+ Task</button><button type="button" class="vuong" data-a="toast" data-t="Mở ⋯ hồ sơ lớp (giữ như cũ)" aria-label="Thao tác khác">${ic('them')}</button></span></div>${daiViecLop()}
  <div class="tabs hs-tabs" role="tablist" aria-label="Hồ sơ lớp">${tabs.map(([k, n]) => `<button type="button" class="tab" role="tab" aria-selected="${S.tab === k}" data-tab31="${k}">${n}${k === 'yt' && nYt ? `<span class="bd do" aria-label="${nYt} việc gấp">${nYt}</span>` : k === 'bc' && S.vai !== 'bpxl' && S.vai !== 'tvv' ? '<span class="bd do">1</span>' : ''}</button>`).join('')}</div>`;
}

/* ---------- HỒ SƠ HV ---------- */
const TAB_HV = [['ht', 'Học thuật'], ['yt', 'Ý thức & Phối hợp'], ['lt', 'Lộ trình & lớp']];
const HVD = {
  'Ngô Bảo Châu': { sos: 0, tvv: 'Phan Mai', target: '6.5', muc: { 'Vi phạm': ['vp2'], 'Phối hợp SOS': [], 'Trao đổi với PH': [] }, xong: ['sos0'], bac: 'WL 2', ke: 'Report 7', viec: ['y2', 'k4', 'k7'] },
  'Nguyễn Minh An': { sos: 3, tvv: 'Phan Mai', target: '6.5', muc: { 'Vi phạm': [], 'Phối hợp SOS': ['sos1'], 'Trao đổi với PH': [] }, xong: [], bac: '', ke: 'Report 1', viec: ['sos1', 'sos1a', 'k7'] },
};
function daiViecHv() {
  const h = HVD[S.hvTen]; const ds = h.viec.map((id) => VIEC.find((v) => v.id === id)).filter((v) => v && v.giu === toi() && !XONG.has(v.id)); if (!ds.length) return '';
  return `<section class="ds dv-hv" aria-label="Việc cần làm"><div class="ds-dau"><h3>Việc cần làm</h3><span class="don"><b>${ds.length}</b> việc</span></div>${ds.map((v, i) => `<div class="v vt" role="button" tabindex="0" data-chuoi31="${[...ds.slice(i), ...ds.slice(0, i)].map((x) => x.id).join(',')}"><span class="ai">${v.pn === 'case' ? `Case ${v.kn}` : tenViec(v)}</span><span class="ct">${v.pn === 'case' ? v.m : v.ct || ''}</span><span class="hn ${hanLop(v)}">${fmt(v.han)}</span></div>`).join('')}</section>`;
}
function dauHv() {
  const h = HVD[S.hvTen]; const tabs = S.vai === 'bpxl' ? [['yt', 'Phối hợp SOS']] : TAB_HV;
  return `<div class="hs-dau"><h1>${S.hvTen}</h1>${h.sos ? `<span class="chip sos${h.sos}">SOS ${h.sos}</span>` : ''}<span class="phai"><button type="button" class="nut" data-a="toast" data-t="Mở + Task (giữ như cũ)">+ Task</button><button type="button" class="vuong" data-a="toast" data-t="Mở ⋯ hồ sơ HV (giữ như cũ)" aria-label="Thao tác khác">${ic('them')}</button></span><div class="phu" style="flex-basis:100%"><a href="#" data-a="toast" data-t="Mở hồ sơ lớp MB FT 101">MB FT 101</a><span>Target ${h.target}</span><span>GVCN ${S.vai === 'gv' ? 'Bạn' : 'Trần Ngọc Hà'}</span><span>TVV ${S.vai === 'tvv' ? 'Bạn' : h.tvv}</span><span>Ý thức ${h.bac || '–'}</span></div></div>${S.vai === 'gv' ? daiViecHv() : ''}
  <div class="tabs hs-tabs" role="tablist" aria-label="Hồ sơ HV">${tabs.map(([k, n]) => `<button type="button" class="tab" role="tab" aria-selected="${S.tab === k}" data-tab31="${k}">${n}</button>`).join('')}</div>`;
}
const THANG = ['Report 1', 'Report 2', 'WL 1', 'Report 4', 'Report 5', 'WL 2', 'Report 7'];
/* Học thuật › Case & PA: mỗi Case một dòng (kỹ năng · chặng · đang ở · hạn); bấm → panel việc với CÙNG thân Case như Công việc */
const CASE_HV = { 'Ngô Bảo Châu': ['k7', 'k4', 'k5'], 'Nguyễn Minh An': ['k7', 'k2'] };
const CHANG = { 'mo-ta': 'Mô tả Case', 'xac-nhan': 'Mô tả Case', 'xn-pa': 'Phương án · chờ xác nhận', 'chon-pa': 'Phương án · chọn PA', 'them-pa': 'Phương án', 'ket-qua': 'Kết quả PA' };
function thanHtHv() {
  const ds = CASE_HV[S.hvTen].map((id) => VIEC.find((v) => v.id === id));
  const dong = (v) => { const dx = XONG.has(v.id); const c = v.buoc === 'ket-qua' ? 3 : /pa$/.test(v.buoc) ? 2 : 1; return `<div class="v vt vc31 ${S.viec === v.id ? 'chon' : ''}" role="button" tabindex="0" data-mo-viec="${v.id}"><span class="ai"><span class="kn" title="${v.kn}">${KN_TAT[v.kn]}</span>${v.kn}</span><span class="cc-o"><span class="cc" role="img" aria-label="Chặng ${c} / 3: Case, Phương án, Kết quả PA"><i class="${c === 1 ? 'd' : 'x'}"></i><i class="${c === 2 ? 'd' : c > 2 ? 'x' : 'c'}"></i><i class="${c === 3 ? 'd' : 'c'}"></i></span></span><span class="ct"><span class="dang-o"><span class="${dx ? '' : 'gach'}">${dx ? 'Đã lưu' : CHANG[v.buoc]}${v.ky ? ` · kỳ ${v.ky}` : ''}</span><span class="ng">· ${v.giu === toi() ? '<b class="ban">Bạn</b>' : ten(v.giu)}</span></span><span class="mt">${MT_CASE[v.kn]}</span></span><span class="hn ${dx ? '' : hanLop(v)}">${dx ? '' : fmt(v.han)}</span><span class="mo-tn"></span></div>`; };
  return `<div class="hang-dk"><span class="doan" role="group" aria-label="Kỹ năng">${['Overall', 'L', 'R', 'W', 'S'].map((k, i) => `<button type="button" class="${i === 0 ? 'on' : ''}" aria-pressed="${i === 0}" data-a="toast" data-t="Đổi kỹ năng (giữ như cũ)">${k}</button>`).join('')}</span></div>
  <div class="ht-luoi"><section class="ds" aria-label="Mock Test"><div class="ds-dau"><h3>Mock Test</h3></div><p class="dim giu">Giữ như web.</p></section>
  <div class="lg lgy lgy-case"><div class="cot-dau" aria-hidden="true"><span>Kỹ năng</span><span>Chặng</span><span>Đang ở · mô tả</span><span>Hạn</span><span></span></div><section class="ds" aria-label="Case & PA"><div class="ds-dau"><h3>Case & PA</h3><span class="don"><b>${ds.length}</b> Case đang mở</span><span class="phai-dk"><button type="button" class="nut nut-nho" data-a="toast" data-t="Mở + Case (giữ như cũ)">+ Case</button></span></div>${ds.map(dong).join('')}</section></div>
  <section class="ds" aria-label="Tiến độ trên lớp"><div class="ds-dau"><h3>Tiến độ trên lớp</h3></div><p class="dim giu">Giữ như web (v26 phương án A).</p></section></div>`;
}
/* thân Case mở từ hồ sơ HV: CHỈ HV đang xem (không danh sách HV bên trái), tab kỹ năng vẫn đổi được trong panel */
const PN_CASE30 = PN.case;
PN.case = (v) => PN_CASE30(S.trang === 'hv' && Array.isArray(v.hv) && v.hv.includes(S.hvTen) ? { ...v, hv: S.hvTen, daHv: [], sos: HVD[S.hvTen].sos || undefined } : v);

/* ===== Ý THỨC THEO HV (chủ SP 02/12: GIỮ khung cũ — danh sách HV, HV có việc lên đầu, lịch sử vi phạm từng HV rõ ràng; chỉ đồng bộ phần làm việc với v30) =====
   Mỗi HV một khối (như KhoiEm của web): cột Học viên · Vấn đề · Đã xử lý · Bước đang làm. Bước đang làm = chuỗi chấm + TÊN BƯỚC (bấm → panel việc 60 %) + người + hạn; ˅ = bung Tuyến tại chỗ. */
const EM = {
  'Phạm Gia Hân': { bac: 'WL 1', lan: [{ tid: 'vp3', ngay: '22/11/2026', van: 'Thiếu bài tập · Writing', gv: ['GVCN', 'WL 1 · 24/11/2026'], tvv: ['TVV', 'Trả lại · chờ GV sửa'] }],
    ls: [['10/11/2026', 'Đi muộn ×3', 'Report 2 · Trần Ngọc Hà', 'Đã báo PH 12/11/2026'], ['21/10/2026', 'Thiếu bài tập · Reading', 'Report 1 · Trần Ngọc Hà', 'Đã báo PH 23/10/2026'], ['16/11/2026', 'Nói chuyện riêng', 'Đã xem, không xử lý', '–']] },
  'Lê Hoàng Anh': { bac: '', lan: [{ tid: 'vp1', ngay: '19–26/11/2026', van: '3 vi phạm / 2 tuần', chiTiet: ['26/11/2026 · Thiếu bài tập · Writing · Lê Minh Khoa', '24/11/2026 · Đi muộn · Trần Ngọc Hà', '19/11/2026 · Thiếu bài tập · Reading · Trần Ngọc Hà'], gv: ['GVCN', 'Lần này: Report 1'], tvv: null }],
    ls: [['18/11/2026', 'Nhắc nhở · Đi muộn', 'Nhắc nhở · Lê Minh Khoa', '–']] },
  'Ngô Bảo Châu': { bac: 'WL 2', lan: [{ tid: 'vp2', ngay: '18–24/11/2026', van: 'Thiếu bài tập · Writing ×3', gv: ['GVCN', 'WL 2 · 25/11/2026'], tvv: ['TVV', 'chưa báo PH'] }],
    ls: [['05/11/2026', 'Thiếu bài tập ×3', 'WL 1 · Trần Ngọc Hà · Head duyệt', 'Đã báo PH 07/11/2026'], ['20/10/2026', 'Đi muộn ×3', 'Report 2 · Trần Ngọc Hà', 'Đã báo PH 22/10/2026'], ['08/10/2026', 'Thiếu bài tập · Reading', 'Report 1 · Trần Ngọc Hà', 'Đã báo PH 09/10/2026']] },
  'Trần Bảo Long': { bac: 'Report 2', lan: [
    { tid: 'vp5', ngay: '20–27/11/2026', van: 'Không làm bài · Writing · Đi muộn ×2', gv: ['GVCN', 'Không nâng · giữ Report 2'], tvv: null },
    { tid: 'th1', ngay: '28/11/2026', van: 'Tình hình học tập · PH hỏi vì sao Listening MT2 giảm', gv: null, tvv: ['TVV', 'Phan Mai hỏi 28/11/2026'] }],
    ls: [['30/10/2026', 'Đi muộn ×3', 'Report 2 · Trần Ngọc Hà', 'Đã báo PH 01/11/2026'], ['12/10/2026', 'Thiếu bài tập', 'Report 1 · Trần Ngọc Hà', 'Đã báo PH 13/10/2026']] },
  [HV_DAI]: { bac: 'Report 1', lan: [], ls: [['12/11/2026', 'Thiếu bài tập · Writing', 'Report 1 · Trần Ngọc Hà', 'Đã báo PH 20/11/2026']] },
  'Nguyễn Minh An': { bac: '', lan: [], ls: [] },
};
const cuaToiLan = (l) => { const t = tuyenXem(l.tid); return !t.xong && t.buoc.some((b) => b[0] === 'dang' && b[3] === toi()); };
const hangEm = (ten) => { const e = EM[ten]; if (!e.lan.length) return 9; const dg = e.lan.flatMap((l) => tuyenXem(l.tid).buoc.filter((b) => b[0] === 'dang')); return dg.some((b) => (VIEC.find((v) => v.id === b[6]) || {}).khan) ? 0 : dg.some((b) => b[5] === 'qua') ? 1 : e.lan.some(cuaToiLan) ? 2 : 3; };
function dongLan(l, cot1) {
  const t = tuyenXem(l.tid); const mo = S.mo.includes('y-' + l.tid); const moVp = S.mo.includes('vp-' + l.tid);
  const chon = S.viec && t.buoc.some((b) => b[6] === S.viec);
  const o = (x) => (x ? `<span class="xl"><span class="lb">${x[0]}</span>${x[1]}</span>` : '');
  const van = l.chiTiet ? `<button type="button" class="tb-lk van-lk" data-vp31="${l.tid}" aria-expanded="${moVp}">${l.van}</button>` : `<span>${l.van}</span>`;
  const duyet = mo && l.tid === 'vp5' && S.vai === 'head' ? khayDuyet() : '';
  return `<div class="lan31 ${mo ? 'mo' : ''} ${chon ? 'chon' : ''} ${cuaToiLan(l) ? 'cua-toi' : ''}" role="button" tabindex="0" data-ytb="${l.tid}" aria-expanded="${mo}">${cot1 ? `<span class="ngay">${l.ngay}</span>` : ''}<span class="van">${van}</span><span class="dxl">${o(l.gv)}${o(l.tvv)}${!l.gv && !l.tvv ? '–' : ''}</span><span class="bdl">${ccHtml(t)}${dangO(l.tid)}</span>${hanTn(t)}<span class="mo-tn" aria-hidden="true">${chev('')}</span></div>${moVp ? `<ul class="vp-ct">${l.chiTiet.map((x) => `<li>${x}<span class="phai-dk"><button type="button" class="nut-ma nut-nho" data-a="toast" data-t="Mở form Sửa vi phạm (giữ như cũ)">Sửa</button><button type="button" class="nut-ma nut-nho" data-a="toast" data-t="Đã xoá vi phạm · Hoàn tác">Xoá</button></span></li>`).join('')}</ul>` : ''}${mo ? `<div class="khay-tn">${duyet}${khoiTuyen(l.tid, null, true)}</div>` : ''}`;
}
function bangLs(ds, khongTieuDe) {
  const pv = `<span class="doan doan-nho" role="group" aria-label="Phạm vi lịch sử"><button type="button" class="${S.pvLs === 'lt' ? 'on' : ''}" aria-pressed="${S.pvLs === 'lt'}" data-pvls="lt">Lộ trình</button><button type="button" class="${S.pvLs === 'tat' ? 'on' : ''}" aria-pressed="${S.pvLs === 'tat'}" data-pvls="tat">Cả lịch sử</button></span>`;
  const them = S.pvLs === 'tat' ? [['14/08/2026', 'Đi muộn ×3', 'Report 1 · MB BE 01 (lộ trình cũ)', 'Đã báo PH 15/08/2026']] : [];
  const r = [...ds, ...them];
  return `<div class="ls31"><div class="ls31-dau">${khongTieuDe ? '' : '<b>Lịch sử vi phạm</b>'}<span class="dim">${r.length} lần</span>${pv}</div>${r.length ? `<table class="bang ls31-b"><thead><tr><th>Ngày</th><th>Vi phạm</th><th>Đã xử lý</th><th>Báo PH</th></tr></thead><tbody>${r.map(([n, v, x, p]) => `<tr><td><span class="nw">${n}</span></td><td>${v}</td><td>${/^(Report|WL)/.test(x) ? `<span class="chip ${/^WL/.test(x) ? 'chua' : 'bac'}">${x.split(' · ')[0]}</span> ${x.split(' · ').slice(1).join(' · ')}` : x}</td><td>${/^Đã báo/.test(p) ? `<span class="ok-dau" aria-hidden="true">✓</span> ${p.replace('Đã báo PH ', '')}` : p}</td></tr>`).join('')}</tbody></table>` : '<p class="dim" style="margin:0">Chưa có vi phạm.</p>'}</div>`;
}
function khoiEm(ten) {
  const e = EM[ten]; const moLs = S.mo.includes('ls-' + ten);
  const chip = e.bac ? ` <button type="button" class="chip ${/^WL/.test(e.bac) ? 'chua' : 'bac'} chip-bam" data-a="toast" data-t="Mở thang xử lý của ${ten} (giữ như cũ)" aria-label="Bậc ${e.bac} · xem thang">${e.bac}</button>` : '';
  const nutLs = `<button type="button" class="nut-ls" data-mo31="ls-${ten}" aria-expanded="${moLs}">Lịch sử · ${e.ls.length}${chev('')}</button>`;
  const than = e.lan.length ? e.lan.map((l) => dongLan(l)).join('') : `<div class="lan31 gon"><span class="van dim">${e.ls.length ? '✓ Không có vi phạm chờ' : '✓ Chưa có vi phạm'}</span></div>`;
  return `<section class="khoi-em ${e.lan.length ? '' : 'gon'}" aria-label="${ten}"><div class="em-ten"><a href="#" class="ten-hv" data-a="toast" data-t="Mở hồ sơ ${ten}">${ten}</a>${chip}${e.ls.length ? nutLs : ''}</div><div class="em-lan">${than}</div>${moLs ? `<div class="em-ls">${bangLs(e.ls)}</div>` : ''}</section>`;
}
const dauCotEm = (c1) => `<div class="cot-em" aria-hidden="true"><span>${c1}</span><span>Vấn đề</span><span>Đã xử lý</span><span>Bước đang làm</span><span class="phai-c">Hạn</span><span></span></div>`;
function tabNho() {
  const nPh = S.vai === 'bpxl' ? 1 : 1;
  return `<div class="tab-nho" role="tablist" aria-label="Ý thức & Phối hợp">${[['yt', '<span class="dai">Tình hình học tập / Ý thức</span><span class="ngan">Tình hình / Ý thức</span>'], ['ph', 'Phối hợp SOS']].map(([k, n]) => `<button type="button" role="tab" aria-selected="${S.sub === k}" data-sub31="${k}">${n}${k === 'ph' ? `<span class="bd">${nPh}</span>` : ''}</button>`).join('')}</div>`;
}
function thanYtLop() {
  if (S.tt === 'tai') return tabNho() + `<div class="xuong" aria-busy="true" aria-label="Đang tải">${'<i class="ngan"></i><i></i><i></i>'.repeat(2)}</div>`;
  if (S.tt === 'loi-tai') return tabNho() + `<div class="ds"><div class="het-viec"><b>Chưa tải được Ý thức & Phối hợp</b><span>Mạng chậm hoặc máy chủ bận.</span><button type="button" class="nut" data-a="toast" data-t="Đang tải lại">Thử lại</button></div></div>`;
  if (S.sub === 'ph') {
    const ds = MUC_TN['Phối hợp SOS']; const xong = S.phXong ? ['sos0'] : [];
    return tabNho() + `<div class="lg lgy">${mucTn('Phối hợp SOS', ds.concat(xong), 'hv', '', `<button type="button" class="nut nut-nho" data-phxong31>${S.phXong ? 'Chỉ lượt chưa xong' : 'Hiện lượt đã xong'}</button>`)}</div>`;
  }
  const ro = S.vai === 'gvbm';
  const tatCa = Object.keys(EM); const cuaToi = tatCa.filter((h) => EM[h].lan.some(cuaToiLan));
  const loc = `<span class="doan" role="group" aria-label="Lọc học viên"><button type="button" class="${!S.cuaToi ? 'on' : ''}" aria-pressed="${!S.cuaToi}" data-cuatoi31="">Tất cả<span class="bd">${tatCa.length}</span></button><button type="button" class="${S.cuaToi ? 'on' : ''}" aria-pressed="${!!S.cuaToi}" data-cuatoi31="1">Việc của tôi<span class="bd">${cuaToi.length}</span></button></span>`;
  const tim = `<span class="o o-tim"><input type="search" placeholder="Tìm HV" aria-label="Tìm HV" value="${S.tim}" data-tim31></span>`;
  const nut = `<span class="cum phai-dk">${S.vai === 'tvv' ? `<button type="button" class="nut" data-a="toast" data-t="Mở hộp Hỏi tình hình (giữ như cũ)">Hỏi tình hình</button>` : `<button type="button" class="nut nut-bao-th" data-a="toast" data-t="Mở hộp Báo tình hình (giữ như cũ)">Báo tình hình</button>`}<button type="button" class="nut ${ro || S.vai === 'tvv' ? '' : 'nut-chinh'}" data-a="toast" data-t="Mở form + Vi phạm / Nhắc nhở (giữ như cũ)">+ Vi phạm / Nhắc nhở</button>${S.vai === 'gv' || S.vai === 'head' ? `<button type="button" class="vuong" data-a="toast" data-t="Mở ⋯: Xác nhận / sửa cấp bậc · Chọn nhiều" aria-label="Thao tác khác: cấp bậc, chọn nhiều">${ic('them')}</button>` : ''}</span>`;
  if (S.tt === 'rong') return tabNho() + `<div class="hang-dk">${tim}${nut}</div><div class="ds"><div class="het-viec">${ic('check')}<b>Lớp chưa có HV</b></div></div>`;
  let ds = tatCa.filter((h) => !S.tim || h.toLowerCase().includes(S.tim.toLowerCase())); if (S.cuaToi) ds = ds.filter((h) => cuaToi.includes(h));
  const cho = ds.filter((h) => EM[h].lan.length).sort((a, b) => hangEm(a) - hangEm(b)); const khac = ds.filter((h) => !EM[h].lan.length);
  const nhom = (ten, so, html, i) => `<div class="nhom-em"><h3>${ten}</h3><span class="dim">${so} HV</span>${i ? ii(i) : ''}</div>${html}`;
  const rong = !ds.length ? `<div class="ds"><div class="het-viec"><b>${S.cuaToi && !S.tim ? 'Không có việc Ý thức nào của bạn ở lớp này' : `Không HV nào khớp “${S.tim}”`}</b><button type="button" class="nut" data-tim-xoa>Xem tất cả ${tatCa.length} HV</button></div></div>` : '';
  return tabNho() + `<div class="hang-dk">${loc}${tim}${nut}</div>` + (rong || `<div class="bang-em">${dauCotEm('Học viên')}${cho.length ? nhom('Chưa xong', cho.length, cho.map(khoiEm).join(''), 'HV còn bước chưa xong lên đầu: khẩn, quá hạn, việc của bạn, rồi chờ người khác.') : ''}${khac.length ? nhom('Các HV khác', khac.length, khac.map(khoiEm).join('')) : ''}</div>`);
}
/* ---------- hồ sơ HV: giữ khung cũ (thang trái · Đang chờ phải · Phối hợp SOS + Vi phạm · Lịch sử) ---------- */
function thanYtHv() {
  const h = HVD[S.hvTen]; const e = EM[S.hvTen]; const toiIdx = THANG.indexOf(h.bac);
  if (S.vai === 'bpxl') return bangTn('lan', mucTn('Phối hợp SOS', h.muc['Phối hợp SOS'], 'lan') || '<div class="het-viec nho"><b>Chưa có lượt Phối hợp SOS</b></div>');
  const thang = `<div class="thang31 doc" role="img" aria-label="Thang xử lý: đã tới ${h.bac || 'chưa có'}; bậc kế ${h.ke}">${THANG.map((m, i) => `<span class="moc ${i <= toiIdx ? 'da' : ''} ${/^WL/.test(m) ? 'wl' : ''} ${i === toiIdx + 1 ? 'ke' : ''}" title="${m}">${m}</span>`).join('')}</div>`;
  const trai = `<section class="ds the-bac" aria-label="Cấp bậc"><div class="ds-dau"><h3>Cấp bậc</h3>${S.vai === 'gv' || S.vai === 'head' ? `<span class="phai-dk"><button type="button" class="nut nut-nho" data-a="toast" data-t="Mở Xác nhận / Sửa cấp bậc (giữ như cũ)">Sửa cấp bậc</button></span>` : ''}</div><div class="bac-than"><div class="dai-bac2"><span class="cum"><span class="lb">Đã tới</span><b>${h.bac || '–'}</b></span><span class="cum"><span class="lb">Bậc kế</span><b>${h.ke}</b></span></div>${thang}<div class="hang-nut-bac">${S.vai === 'tvv' ? `<button type="button" class="nut" data-a="toast" data-t="Mở hộp Hỏi tình hình (giữ như cũ)">Hỏi tình hình</button>` : `<button type="button" class="nut" data-a="toast" data-t="Mở hộp Báo tình hình (giữ như cũ)">Báo tình hình</button>`}<button type="button" class="nut ${S.vai === 'tvv' ? '' : 'nut-chinh'}" data-a="toast" data-t="Mở form + Vi phạm / Nhắc nhở (giữ như cũ)">+ Vi phạm / Nhắc nhở</button></div></div></section>`;
  const cho = e.lan.length ? `<div class="bang-em hv1">${dauCotEm('Ngày')}<section class="khoi-em mot" aria-label="Đang chờ"><div class="em-lan">${e.lan.map((l) => dongLan(l, true)).join('')}</div></section></div>` : `<p class="rong-nho">✓ Không có vi phạm hay tình hình chờ</p>`;
  const phai = `<section class="ds the-cho" aria-label="Ý thức đang chờ"><div class="ds-dau"><h3>Ý thức đang chờ</h3><span class="don"><b>${e.lan.length}</b> việc</span></div>${cho}</section>`;
  const coXong = h.xong.some((x) => /^sos/.test(x));
  const dsSos = h.muc['Phối hợp SOS'].concat(S.phXong ? h.xong.filter((x) => /^sos/.test(x)) : []);
  const sos = `<div class="lg lgy lgy-hv">${mucTn('Phối hợp SOS', dsSos, 'lan', '', coXong ? `<button type="button" class="nut nut-nho" data-phxong31>${S.phXong ? 'Chỉ lượt chưa xong' : 'Hiện lượt đã xong'}</button>` : ' ')}${dsSos.length ? '' : ''}</div>`;
  const ls = `<section class="ds the-ls" aria-label="Lịch sử"><div class="ds-dau"><h3>Lịch sử vi phạm</h3></div><div class="em-ls">${bangLs(e.ls, true)}</div></section>`;
  return `<div class="yt-hv"><div class="yt-hv-tren">${trai}${phai}</div>${sos}${ls}</div>`;
}

/* ---------- vẽ trang ---------- */
const veCongViec30 = veCongViec;
window.veCongViec = function (dt) {
  if (S.trang !== 'lop' && S.trang !== 'hv') return veCongViec30(dt);
  let than;
  if (S.trang === 'lop') than = dauLop() + (S.tab === 'yt' ? thanYtLop() : `<div class="ds"><div class="het-viec"><b>${{ hv: 'Học viên', bc: 'Báo cáo PH', pt: 'Phân tích lớp' }[S.tab]}</b><span>Giữ như web.</span></div></div>`);
  else than = dauHv() + (S.tab === 'yt' ? thanYtHv() : S.tab === 'ht' ? thanHtHv() : `<div class="ds"><div class="het-viec"><b>Giữ như web</b></div></div>`);
  return `<div class="cvx" data-cuon="cvx"><div class="trai hs31" data-cuon="hs31">${than}</div></div>`;
};

/* ---------- ghi chú NGOÀI giao diện: thêm Hiện trạng (ảnh chữ) · Đề xuất · Lý do · Số bước ---------- */
const veBen30 = veBen;
window.veBen = function () {
  veBen30();
  const m = MUC_LUC.flatMap((g) => g[1]).find((x) => x.id === S.mk); if (!m || !m.ht) return;
  $('#ghi-chu').insertAdjacentHTML('beforeend', `<h3>Hiện trạng (web)</h3><pre class="anh-chu">${m.ht}</pre>${m.dx ? `<h3>Đề xuất</h3><p>${m.dx}</p>` : ''}${m.ly ? `<h3>Lý do</h3><p>${m.ly}</p>` : ''}${m.buoc ? `<h3>Số bước · đổi trang</h3><p>${m.buoc}</p>` : ''}`);
};

/* ---------- bấm (chạy TRƯỚC v30: bắt dòng tuyến, tab, gập) ---------- */
document.addEventListener('click', (e) => {
  const g = (s) => e.target.closest(s); let b;
  if ((b = g('[data-tab31]'))) { e.stopPropagation(); return day({ tab: b.dataset.tab31, viec: null, td: null, mo: [] }); }
  if ((b = g('[data-gap31]'))) { e.stopPropagation(); try { const o = JSON.parse(localStorage.getItem('v31-gap') || '{}'); o[b.dataset.gap31] = !o[b.dataset.gap31]; localStorage.setItem('v31-gap', JSON.stringify(o)); } catch (x) {} return ve(); }
  if ((b = g('[data-lsmo]'))) { e.stopPropagation(); return day({ lsMo: !S.lsMo }, true); }
  if ((b = g('[data-sub31]'))) { e.stopPropagation(); return day({ sub: b.dataset.sub31, mo: [] }); }
  if ((b = g('[data-cuatoi31]'))) { e.stopPropagation(); return day({ cuaToi: !!b.dataset.cuatoi31 }, true); }
  if ((b = g('[data-phxong31]'))) { e.stopPropagation(); return day({ phXong: !S.phXong }, true); }
  if ((b = g('[data-mo31]'))) { e.stopPropagation(); const k = b.dataset.mo31; return day({ mo: S.mo.includes(k) ? S.mo.filter((x) => x !== k) : [...S.mo, k] }, true); }
  if ((b = g('[data-vp31]'))) { e.stopPropagation(); const k = 'vp-' + b.dataset.vp31; return day({ mo: S.mo.includes(k) ? S.mo.filter((x) => x !== k) : [...S.mo, k] }, true); }
  if ((b = g('[data-duyet31]'))) { e.stopPropagation(); return day({ duyet: b.dataset.duyet31 || null }, true); }
  if ((b = g('[data-chuoi31]'))) { e.stopPropagation(); const ds = b.dataset.chuoi31.split(','); return moViec(ds[0], { them: { chuoi: ds } }); }
  if ((b = g('[data-tiep31]'))) { e.stopPropagation(); const i = S.chuoi.indexOf(S.viec); return moViec(S.chuoi[(i + 1) % S.chuoi.length], { them: { chuoi: S.chuoi } }); }
  if ((b = g('[data-lsloai]'))) { e.stopPropagation(); return day({ lsLoai: b.dataset.lsloai }, true); }
  if ((b = g('[data-pvls]'))) { e.stopPropagation(); return day({ pvLs: b.dataset.pvls }, true); }
  if ((b = g('[data-tim-xoa]'))) { e.stopPropagation(); return day({ tim: '' }, true); }
  if (g('.khay-tn') || g('.vp-ct') || g('.chip-bam') || g('[data-i]') || g('#noi') || g('.cs31-than')) return;                                   /* trong khối Tuyến: v30 tự lo (bung bước, mở việc) */
  if ((b = g('[data-ytb]')) && (!g('[data-mo]') && !g('a') || b.dataset.luon)) { e.stopPropagation(); const k = 'y-' + b.dataset.ytb; const mo = S.mo.includes(k); return day({ mo: b.dataset.luon && mo ? S.mo : mo ? S.mo.filter((x) => x !== k) : [...S.mo, k] }, true); }
}, true);
document.addEventListener('keydown', (e) => { const b = e.target.closest && e.target.closest('[data-ytb]'); if (b && (e.key === 'Enter' || e.key === ' ') && e.target === b) { e.preventDefault(); b.click(); } }, true);
document.addEventListener('input', (e) => { if (e.target.matches('[data-tim31]')) { S.tim = e.target.value; clearTimeout(window.tim31); window.tim31 = setTimeout(() => { ve(); const o = $('[data-tim31]'); if (o) { o.focus(); o.setSelectionRange(o.value.length, o.value.length); } }, 250); } });
/* đóng panel trên hồ sơ → focus về đúng chữ tên bước / dòng đã mở (không về chip đầu trang) */
const ve30 = ve;
window.ve = function () {
  const truoc = window.ve.truoc; ve30();
  if ((S.trang === 'lop' || S.trang === 'hv') && truoc && !S.viec && !S.td) { const f = document.querySelector(`.lgy [data-mo="${truoc}"], .lgy [data-mo-viec="${truoc}"], .dv-hv [data-mo-viec="${truoc}"]`); if (f) f.focus({ preventScroll: true }); }
};

/* ---------- vòng 2 critique: hậu xử lý khối dùng chung của v30 (ghi cho session code sửa ở thành phần gốc) ---------- */
/* Tuyến: nhãn Khẩn ĐỨNG CẠNH HẠN (như dòng danh sách) · bước người xem không mở được thì không gạch chân (BPXL ↔ Trao đổi với PH, N63 ⑤) · Head đã duyệt */
const khoiTuyen30 = khoiTuyen;
window.khoiTuyen = function (tid, vHienTai, moDang) {
  const t0 = TUYEN[tid]; if (t0 && (S.trang === 'lop' || S.trang === 'hv')) TUYEN[tid] = tuyenXem(tid);
  let h = khoiTuyen30(tid, vHienTai, moDang); TUYEN[tid] = t0;
  h = h.replace(/(<li class="tb[^"]*"[^>]*>)([\s\S]*?)(<\/li>)/g, (m, a, giua, c) => {
    if (giua.includes('<span class="nhan-khan">Khẩn</span>')) giua = giua.replace(' <span class="nhan-khan">Khẩn</span>', '').replace(/(<span class="tb-ngay[^"]*">)/, '$1<span class="nhan-khan">Khẩn</span> ');
    if (S.vai === 'bpxl') giua = giua.replace(/<button type="button" class="tb-lk" data-mo="([^"]+)">([^<]+)<\/button>/g, (x, id, ten) => (/^bao-ph/.test((VIEC.find((v) => v.id === id) || {}).pn || '') ? ten : x));
    return a + giua + c;
  });
  return h;
};
/* tab kỹ năng trong panel Case: thứ tự L · R · W · S · G (N109) */
const TT_KN = ['Listening', 'Reading', 'Writing', 'Speaking', 'Grammar'];
const PN_CASE31 = PN.case;
PN.case = (v) => { const r = PN_CASE31(v); if (r.than) r.than = r.than.replace(/(<div class="kn-tabs"[^>]*>)([\s\S]*?)(<\/div>)/, (m, a, giua, c) => a + (giua.match(/<button[\s\S]*?<\/button>/g) || []).sort((x, y) => TT_KN.findIndex((k) => x.includes(`<b>${k}</b>`)) - TT_KN.findIndex((k) => y.includes(`<b>${k}</b>`))).join('') + c); return r; };
/* panel mở từ chip Việc cần làm: "i / n" ở đầu + "Việc tiếp ›" ở chân (giữ như web) */
const khungPanel30 = khungPanel;
window.khungPanel = function () {
  let h = khungPanel30();
  if (S.chuoi && S.chuoi.includes(S.viec) && S.chuoi.length > 1) {
    const i = S.chuoi.indexOf(S.viec) + 1;
    h = h.replace('<div class="meta">', `<div class="meta"><span class="dem-i">${i} / ${S.chuoi.length}</span>`).replace(/(<footer class="pn-chan[^"]*">[\s\S]*?<div class="phai">)/, `$1<button type="button" class="nut" data-tiep31>Việc tiếp ›</button>`).replace('pn-chan chi-luu', 'pn-chan');
  }
  return h;
};

/* ===== chủ SP 02/12 (lượt 3): ① Học thuật giữ như cũ (v26 phương án A), không thiên về Công việc · ② bảng Ý thức: vi phạm TRONG ĐỢT xử lý / CHƯA XỬ LÝ, rê / bấm ra mô tả + tệp · ③ xử lý gộp tệp của các vi phạm trong đợt + đính kèm thêm ===== */
/* vi phạm: [ngày, loại, môn, người ghi, mô tả, tệp[]] */
const VP_LAN = {
  vp1: { dot: [], chua: [
    ['26/11/2026', 'Thiếu bài tập', 'Writing', 'Lê Minh Khoa', 'Không nộp Task 1 lần 2, đã nhắc trên lớp.', ['vo-bai-tap-26-11.jpg']],
    ['24/11/2026', 'Đi muộn', '', 'Trần Ngọc Hà', 'Vào lớp muộn 20 phút, không báo trước.', []],
    ['19/11/2026', 'Thiếu bài tập', 'Reading', 'Trần Ngọc Hà', 'Chưa làm bài Reading Passage 2.', ['tin-nhan-nhac-19-11.png']]] },
  vp2: { dot: [
    ['24/11/2026', 'Thiếu bài tập', 'Writing', 'Lê Minh Khoa', 'Không nộp Task 2, lần thứ 3 trong 2 tuần.', ['task2-trong-24-11.jpg']],
    ['21/11/2026', 'Thiếu bài tập', 'Writing', 'Lê Minh Khoa', 'Nộp thiếu nửa bài Task 1.', []],
    ['18/11/2026', 'Thiếu bài tập', 'Writing', 'Lê Minh Khoa', 'Không nộp bài về nhà.', ['bang-nop-bai-18-11.pdf']]],
    chua: [['29/11/2026', 'Đi muộn', '', 'Trần Ngọc Hà', 'Muộn 15 phút buổi tối.', []]] },
  vp3: { dot: [['22/11/2026', 'Thiếu bài tập', 'Writing', 'Lê Minh Khoa', 'Thiếu bài tập Task 1 tuần 4.', ['anh-vo-22-11.jpg']]], chua: [] },
  vp5: { dot: [
    ['27/11/2026', 'Không làm bài', 'Writing', 'Lê Minh Khoa', 'Không làm bài trên lớp, nói mệt.', []],
    ['23/11/2026', 'Đi muộn', '', 'Trần Ngọc Hà', 'Muộn 25 phút.', []],
    ['20/11/2026', 'Đi muộn', '', 'Trần Ngọc Hà', 'Muộn 10 phút, có giấy khám bệnh.', ['giay-kham-20-11.jpg']]], chua: [] },
};
const KN1 = { Writing: 'W', Reading: 'R', Listening: 'L', Speaking: 'S', Grammar: 'G' };
const esc = (h) => h.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
const tepHtml = (ds, xoa) => ds.map((t) => `<span class="tep31">${ic('tep')}<span>${t}</span>${xoa ? `<button type="button" class="vuong nho" data-a="toast" data-t="Đã bỏ tệp ${t} khỏi lần xử lý · Hoàn tác" aria-label="Bỏ tệp ${t}">${ic('x')}</button>` : ''}</span>`).join('');
function dongVp([ngay, loai, mon, ng, mt, tep]) {
  const chiTiet = `<button type="button" class="vuong nho dong-noi" data-dong-noi aria-label="Đóng">${ic('x')}</button><b>${loai}${mon ? ' · ' + mon : ''}</b><span class="dim">${ngay} · ${ng}</span><p>${mt}</p>${tep.length ? `<div class="tep-ds">${tepHtml(tep)}</div>` : '<span class="dim">Không có tệp</span>'}<div class="hang-nut"><button type="button" class="nut nut-nho" data-a="toast" data-t="Mở form Sửa vi phạm (giữ như cũ)">Sửa</button><button type="button" class="nut nut-nho" data-a="toast" data-t="Đã xoá vi phạm · Hoàn tác">Xoá</button></div>`;
  return `<li><button type="button" class="vp31" data-i="${esc(chiTiet)}" aria-label="${loai} ${ngay}: xem mô tả và tệp"><span class="ngay-vp">${ngay.slice(0, 5)}</span><span>${loai}${mon ? ` · <span class="kn" title="${mon}">${KN1[mon]}</span>` : ''}</span>${tep.length ? `<svg class="ic tep-ic" role="img" aria-label="có tệp"><use href="#i-tep"/></svg>` : ''}</button></li>`;
}
function oViPham(l) {
  const d = VP_LAN[l.tid];
  if (!d) return `<span class="vd-lb">Tình hình học tập</span><span class="van-chu">${l.van.replace(/^Tình hình học tập · /, '')}</span>`;
  const nhom = (lb, ds, cls) => (ds.length ? `<div class="vd-nhom ${cls}"><span class="vd-lb">${lb} · ${ds.length}</span><ul>${ds.map(dongVp).join('')}</ul></div>` : '');
  return nhom('Trong đợt xử lý', d.dot, '') + nhom('Chưa xử lý', d.chua, 'chua');
}
/* ô "Vấn đề" → danh sách vi phạm phân hai nhóm; dòng chi tiết rời không còn (đã vào ô) */
const dongLan30 = dongLan;
dongLan = function (l, cot1) { const h = dongLan30({ ...l, chiTiet: null }, cot1); return h.replace(/<span class="van">[\s\S]*?<\/span><span class="dxl">/, `<span class="van">${oViPham(l)}</span><span class="dxl">`); };

/* PANEL XỬ LÝ: vi phạm trong đợt (mô tả + tệp) · bậc · mô tả lập sẵn từ các vi phạm · tệp gộp từ vi phạm + thêm tệp */
PN['xu-ly'] = function (v) {
  const d = VP_LAN[v.tuyen] || { dot: [], chua: [] }; const ds = d.dot.length ? d.dot : d.chua;
  const tep = ds.flatMap((x) => x[5]); const them = nhapCua(v.id).tepThem || S.tepThem31 ? ['bien-ban-trao-doi-30-11.pdf'] : [];
  const mt = `${ds.length} vi phạm trong 2 tuần: ${ds.map((x) => `${x[0].slice(0, 5)} ${x[1].toLowerCase()}${x[2] ? ' ' + x[2] : ''} (${x[4].replace(/\.$/, '')})`).join('; ')}.`;
  const vpDs = `<div class="khoi vp-dot"><h4>Vi phạm trong đợt · ${ds.length}</h4><ul class="vp-the">${ds.map(([ngay, loai, mon, ng, mo, tp]) => `<li><span class="vt-dau"><b>${loai}${mon ? ' · ' + mon : ''}</b><span class="dim">${ngay} · ${ng}</span></span><span class="vt-mt">${mo}</span>${tp.length ? `<span class="tep-ds">${tepHtml(tp)}</span>` : ''}</li>`).join('')}</ul></div>`;
  const oTep = `<div class="truong"><span class="lb">Tệp đính kèm${ii('Tệp của các vi phạm trong đợt tự gộp vào lần xử lý (bỏ được). Thêm tệp riêng của lần xử lý nếu cần.')}</span><div class="tep-o">${tep.length ? `<span class="tep-nguon">Từ vi phạm · ${tep.length}</span>${tepHtml(tep, true)}` : ''}${them.length ? `<span class="tep-nguon">Thêm</span>${tepHtml(them, true)}` : ''}<button type="button" class="nut nut-ma nut-nho" data-a="them-tep31">${ic('plus')}Thêm tệp</button></div></div>`;
  return { than: vpDs + tr('Bậc xử lý', doan(['Report 1 · kế tiếp', 'Nâng bậc', 'Không nâng'], 0), { i: 'Chọn khác bậc kế tiếp: Head duyệt trước khi báo PH.' }) + `<div class="hang2">${tr('Ngày', oNgay('30/11/2026'))}${tr('Người thực hiện', oChon('Trần Ngọc Hà'))}</div>` + tr('Mô tả', oDai('Ví dụ: Đã nhắc HV, hẹn nộp bù', 'mt', { gt: nhapCua(v.id).mt == null ? mt : '' })) + oTep + khoiTuyen(v.tuyen, v.id), nut: 'Lưu xử lý', i: 'Mô tả và tệp lập sẵn từ các vi phạm trong đợt; sửa, bỏ, thêm được. TVV đọc cùng nội dung khi trao đổi với PH.' };
};
document.addEventListener('click', (e) => { const b = e.target.closest('[data-a="them-tep31"]'); if (b) { e.stopPropagation(); if (S.viec) (NHAP[S.viec] = NHAP[S.viec] || {}).tepThem = 1; ve(); } }, true);

/* HỌC THUẬT: giữ khung v26 phương án A (Tiến độ trên lớp + Case & phương án); bấm Case mở NGAY DƯỚI dòng (như web), nội dung = thân Case dùng chung */
const TIEN_DO = [['L', 'W4 NOV', 'Part 3 đúng 6/10, nghe sót số liệu.'], ['R', 'W4 NOV', '<span class="chip-kq">7/13</span>True / False / Not Given còn chậm.'], ['W1', 'W4 NOV', 'Thiếu số liệu so sánh; mở bài chép lại đề.'], ['W2', 'W3 NOV', '<span class="chip-kq">Band 5.0</span>Ý chưa phát triển, câu ghép sai.'], ['S', 'W4 NOV', 'Part 2 nói được 1 phút, hay ngập ngừng.']];
const TRANG_PA = { 'ket-qua': ['Chờ KQ cuối', 'vang'], 'xn-pa': ['Chờ xác nhận PA', 'vang'], 'chon-pa': ['Chờ chọn PA', 'vang'], 'mo-ta': ['Chờ mô tả', 'vang'] };
const PA_TEN = { k7: 'PA Học Tutor Listening', k4: 'Xếp tự học Reading · theo quy chế', k5: 'Chưa có PA', k2: 'PA Học Tutor theo quy chế' };
thanHtHv = function () {
  const ds = CASE_HV[S.hvTen].map((id) => VIEC.find((v) => v.id === id));
  const td = `<section class="the31" aria-label="Tiến độ trên lớp"><div class="the-dau"><h3>Tiến độ trên lớp</h3>${ii('Ghi nhận gần nhất của GV từng kỹ năng trên lớp.')}</div><div class="td-luoi31">${TIEN_DO.map(([k, t, p]) => `<div class="td-o31"><div class="d1"><span class="ky">${k}</span><span class="tag">${t}</span></div><p>${p}</p></div>`).join('')}</div></section>`;
  const dong = (v) => { const mo = S.mo.includes('cs-' + v.id); const [tt, mau] = XONG.has(v.id) ? ['Đã lưu', ''] : TRANG_PA[v.buoc] || ['Đang làm', '']; return `<div class="cs31 ${mo ? 'mo' : ''}" role="button" tabindex="0" data-mo31="cs-${v.id}" aria-expanded="${mo}"><span class="ky">${KN_TAT[v.kn]}</span><span class="ten">${v.kn}${HVD[S.hvTen].sos ? ` <span class="chip sos${HVD[S.hvTen].sos}">SOS ${HVD[S.hvTen].sos}</span>` : ''}</span><span class="l2"><span class="trang-pa ${mau}">${tt}</span><span class="pa-t">${PA_TEN[v.id] || ''}</span></span><span class="duoi"><span class="ng">${v.giu === toi() ? 'Bạn' : ten(v.giu)}</span><span class="hn ${hanLop(v)}">${fmt(v.han)}</span></span>${chev('')}</div>${mo ? `<div class="cs31-than">${PN.case(v).than}</div>` : ''}`; };
  const cs = `<section class="the31" aria-label="Case & phương án"><div class="the-dau"><h3>Case &amp; phương án</h3><span class="dem">${ds.length}</span><span class="dim">đang mở</span><span class="phai-dk"><button type="button" class="nut nut-nho" data-a="toast" data-t="Mở + Case (giữ như cũ)">+ Case</button></span></div>${ds.map(dong).join('')}<button type="button" class="dong-dc31">${chev('')}1 Case đã đóng</button></section>`;
  return `<div class="hang-dk"><span class="doan" role="group" aria-label="Kỹ năng">${['Overall', 'L', 'R', 'W1', 'W2', 'S'].map((k, i) => `<button type="button" class="${i === 0 ? 'on' : ''}" aria-pressed="${i === 0}" data-a="toast" data-t="Đổi kỹ năng (giữ như cũ)">${k}</button>`).join('')}</span></div><section class="the31" aria-label="Mock Test"><div class="the-dau"><h3>Mock Test</h3></div><p class="dim giu">Bảng điểm theo lượt — giữ như web.</p></section>${td}${cs}`;
};
/* mục lục: mở sẵn hộp mô tả của vi phạm đầu (như khi rê / bấm) */
const ve31 = window.ve;
window.ve = function () { ve31(); if (S.noi31 && !S.viec) { const b = document.querySelector('.vp31'); if (b) { b.dataset.ghim = 1; moNoi(b, b.dataset.i); } } };
/* vòng 4 critique: một chỗ Hoàn thành Case (ô tick ở Kết quả cuối thì Kết luận không có nút thứ hai) — ghi cho thành phần v30 */
const PN_CASE4 = PN.case;
PN.case = (v) => { const r = PN_CASE4(v); if (r.than && r.than.includes('checked> Hoàn thành Case</label>')) r.than = r.than.replace('checked> Hoàn thành Case</label>', 'checked> Lưu xong thì hoàn thành Case</label>').replace(/<button type="button" class="nut" [^>]*data-t="Đã hoàn thành Case · Mở lại">Hoàn thành Case<\/button>(<span class="dim">[^<]*<\/span>)?/, '<span class="dim">Hoàn thành khi lưu Kết quả cuối</span>'); return r; };
/* hộp mô tả vi phạm: nút ✕ (điện thoại không có Esc) · cuộn panel tới khối Tệp cho mục lục */
document.addEventListener('click', (e) => { if (e.target.closest('[data-dong-noi]')) { e.stopPropagation(); const n = noiNeo; dongNoi(true); if (n) delete n.dataset.ghim; } }, true);
const ve4 = window.ve;
window.ve = function () { ve4(); if (S.cuonPn) { const t = document.querySelector('.pn .pn-than'); if (t) t.scrollTop = t.scrollHeight; } };
