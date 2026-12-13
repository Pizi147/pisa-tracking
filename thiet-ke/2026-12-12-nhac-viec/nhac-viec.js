/* 2026-12-12 · Nhắc việc + Thông báo — dữ liệu mẫu + dựng khung. Hôm nay = 12/12/2026 (W2 DEC). Người xem: Trần Ngọc Hà (GV, GVCN MB FT 101).
   Sửa 13/12 theo chủ SP: nút tròn chỉ biểu tượng · nền Công việc đúng web hiện tại (KHÔNG đổi) · hạn dd/mm/yy · gọt chữ, tách trường bằng "·". */
const HOM_NAY = '12/12/2026';
const ic = (id, cls = 'ic') => `<svg class="${cls}" aria-hidden="true"><use href="#${id}"/></svg>`;
const yy = (d) => d.slice(0, 6) + d.slice(8); // 12/12/2026 → 12/12/26
/* hạn: chỉ màu CHỮ — đỏ quá hạn · vàng hôm nay → còn ≤ 2 ngày · thường còn xa */
function mucHan(d) {
  const [a, b, c] = d.split('/').map(Number), [x, y, z] = HOM_NAY.split('/').map(Number);
  const n = Math.round((Date.UTC(c, b - 1, a) - Date.UTC(z, y - 1, x)) / 864e5);
  return n < 0 ? 'qua' : n <= 2 ? 'nay' : '';
}
const han = (d) => `<span class="han ${mucHan(d)}">${yy(d)}</span>`;
const f = (s, cls = '') => (s ? `<span class="m${cls ? ' ' + cls : ''}">${s}</span>` : ''); // một trường, các trường nối bằng "·"
/* "n HV: tên, tên, tên +k" — tối đa 3 tên (đủ tên ở panel) */
const gomHv = (ds) => `${ds.length} HV: ${ds.slice(0, 3).join(', ')}${ds.length > 3 ? ` +${ds.length - 3}` : ''}`;

/* ---------- VIỆC (bản /my-work App đã tải) — tên việc ngắn, trường tách ---------- */
const V = {
  goiPh:   { t: 'Gọi PH báo vắng 3 buổi', ai: 'Đỗ Hải Yến', lop: 'MB FT 101', han: '12/12/2026', khan: true },
  sos3:    { t: 'Chọn Phương án SOS 3', ai: 'Vũ Minh Thư', lop: 'MB FT 101', han: '11/12/2026', khan: true },
  suaPa:   { t: 'Sửa Phương án', ai: 'Lê Minh Khoa', lop: 'MB FT 102', ky: 'W', han: '13/12/2026', tra: true },
  ghiPh:   { t: 'Ghi kết quả trao đổi PH', ai: 'Nguyễn Gia Bảo', lop: 'MB FOU 21', han: '14/12/2026', tra: true },
  pa3:     { t: 'Ghi Phương án', hv: ['Thiên', 'Hà Linh', 'Minh'], lop: 'MB FT 102', ky: 'S', han: '16/12/2026', khan: true },
  diemW:   { t: 'Nhập điểm MT3', hv: ['Thiên', 'Hà Linh', 'Minh', 'Quốc An'], lop: 'MB FT 101', ky: 'W', han: '12/12/2026' },
  nxS:     { t: 'Chấm chéo MT3', ai: 'Trần Bảo Ngọc', lop: 'MB FT 104', ky: 'S', han: '12/12/2026' },
  banGiao: { t: 'Xác nhận bàn giao', ai: 'Lê Minh Phúc', lop: 'MB FT 101', han: '12/12/2026' },
  loTrinh: { t: 'Chốt lộ trình sau Final', ai: 'Phạm Thu Trang', lop: 'MB FOU 21', han: '12/12/2026' },
  traoPh:  { t: 'Trao đổi với PH', ai: 'Đặng Quang Huy', lop: 'MB FT 101', han: '12/12/2026' },
  diemR:   { t: 'Nhập điểm MT2', hv: ['Đức Anh', 'Mai Chi'], lop: 'MB FT 102', ky: 'R', han: '09/12/2026' },
  caseS:   { t: 'Ghi Mô tả Case', ai: 'Hoàng Tuấn Kiệt', lop: 'MB FT 101', ky: 'S', han: '10/12/2026' },
  traoHv:  { t: 'Trao đổi ngắn với HV', ai: 'Ngô Thảo Vy', lop: 'MB FOU 21', han: '08/12/2026' },
  nxW:     { t: 'Nhận xét Progress', ai: 'Bùi Khánh Linh', lop: 'MB FOU 21', ky: 'W', han: '10/12/2026' },
  kqPa:    { t: 'Ghi kết quả Phương án', ai: 'Đỗ Hải Yến', lop: 'MB FT 101', han: '05/12/2026' },
  lichMt:  { t: 'Xếp lịch MT0', ai: 'Cả lớp', lop: 'MB FT 104', han: '07/12/2026' },
  // Head (GĐCN Cẩm Phả) — thẻ Chờ bạn duyệt của chi nhánh mình (N210)
  duyet1:  { t: 'Duyệt dời lịch MT3', ai: '3 yêu cầu', lop: 'CP FT 07', han: '12/12/2026' },
  duyet2:  { t: 'Duyệt đổi GV', ai: 'Nguyễn Văn Tú → Lê Thị Hoa', lop: 'CP FT 09', ky: 'R', han: '12/12/2026' },
};
/* thứ tự trong tab = theo hạn, gấp nhất trên; cùng hạn → Khẩn trước */
const TAB = {
  qt: ['sos3', 'goiPh', 'suaPa', 'ghiPh', 'pa3'],
  nay: ['goiPh', 'diemW', 'nxS', 'banGiao', 'loTrinh', 'traoPh'],
  muon: ['kqPa', 'lichMt', 'traoHv', 'diemR', 'caseS', 'nxW', 'sos3'],
};
const TEN_TAB = { qt: 'Quan trọng', nay: 'Hôm nay', muon: 'Muộn' };
const soKhac = (tabs) => new Set(Object.values(tabs).flat()).size; // một việc ở 2 tab đếm 1
const NHAN = { khan: `<span class="chip nhan-khan">${ic('i-khan')}Khẩn</span>`, tra: `<span class="chip nhan-tra">${ic('i-tra')}Bị trả lại</span>` };

/* một dòng việc: tên (đậm) ....... hạn / HV · lớp + chip kỹ năng + nhãn (≤ 2 chip). Lý do trả lại chỉ ở panel. */
function dongViec(k, o = {}) {
  const v = V[k];
  const p = f(v.hv ? gomHv(v.hv) : v.ai, 'ai') + f(v.lop);
  const chip = (v.ky ? `<span class="chip ky">${v.ky}</span>` : '') + (v.khan ? NHAN.khan : v.tra ? NHAN.tra : '');
  return `<li><button type="button" class="nv-dong${o.chon === k ? ' chon' : ''}${o.xong === k ? ' xong' : ''}" data-viec="${k}">
    <span class="t">${v.t}</span>${o.xong === k ? `<span class="han ok">✓ Đã xong</span>` : han(v.han)}
    <span class="p">${p}${chip}</span></button></li>`;
}

/* hộp Nhắc việc. o: { tab, tabs (đè dữ liệu), chon, xong, cat } */
function hopNhacViec(o = {}) {
  const tabs = o.tabs ?? TAB;
  const tab = o.tab ?? (Object.keys(tabs).find((t) => tabs[t].length) || 'qt');
  const tong = soKhac(tabs);
  const tabHtml = Object.keys(TEN_TAB).map((t) => {
    const n = tabs[t].length;
    return `<button type="button" class="tab" role="tab" aria-selected="${t === tab}" data-tab="${t}">${TEN_TAB[t]}${n ? `<span class="bd${t === 'muon' ? ' do' : ''} so">${n}</span>` : ''}</button>`;
  }).join('');
  const ds = tabs[tab];
  const than = !tong
    ? `<div class="nv-rong">${ic('i-check')}<b>Không còn việc gấp</b></div>`
    : !ds.length
      ? `<div class="nv-rong nho">${ic('i-check')}<span>Không có việc</span></div>`
      : `<ul class="nv-ds" role="tabpanel">${ds.map((k) => dongViec(k, o)).join('')}</ul>`;
  return `<div class="nv-hop${o.cat ? ' cat-hop' : ''}" role="dialog" aria-label="Nhắc việc">
    <div class="nv-dau"><h2>Nhắc việc</h2>${tong ? `<span class="bd so">${tong}</span>` : ''}
      <button type="button" class="vuong" aria-label="Đóng">${ic('i-x')}</button></div>
    <div class="tabs" role="tablist">${tabHtml}</div>
    ${than}
    <div class="nv-chan"><a class="nut nut-ma" href="#">Mở Công việc ${ic('i-chev')}</a></div>
  </div>`;
}

/* nút tròn: chỉ biểu tượng + số; tên "Nhắc việc" ở aria-label + tooltip khi rê */
function nutNhacViec(o = {}) {
  const tabs = o.tabs ?? TAB;
  const n = soKhac(tabs), muon = tabs.muon.length;
  const sr = n ? `Nhắc việc, ${n} việc${muon ? `, ${muon} muộn` : ''}` : 'Nhắc việc, không có việc gấp';
  return `<button type="button" class="nv-nut${o.tren ? ' tren-thanh' : ''}" aria-expanded="${!!o.mo}" aria-label="${sr}" title="Nhắc việc">
    ${ic('i-nv')}${n ? `<span class="nv-so${muon ? ' do' : ''}">${n}</span>` : ''}</button>${o.goiY ? `<span class="nv-goi-y" role="tooltip">Nhắc việc</span>` : ''}`;
}

/* ---------- TIN (chuông) — chỉ tin liên quan tới mình. Một tin = nhãn loại · giờ / một dòng trường: (ai) · việc · HV · lớp · hạn ---------- */
const LOAI = {
  moi:   ['Việc mới', 'i-viec', ''],
  tra:   ['Bị trả lại', 'i-tra', 'tra'],
  khan:  ['Khẩn', 'i-khan', 'khan'],
  sos:   ['SOS', 'i-canh', 'khan'],
  tag:   ['Nhắc tên bạn', 'i-tag', ''],
  td:    ['Theo dõi', 'i-mat', ''],
  xong:  ['Đã xong', 'i-check', 'ok'],
  duyet: ['Được duyệt', 'i-check', 'ok'],
  tuchoi:['Từ chối', 'i-x', 'tra'],
};
/* trường: ai (người làm, nếu có) · v (việc, đậm) · hv · lop · han / them (đích đổi) */
const T = [
  { id: 1, l: 'moi', g: '10:24', n: 'hn', chua: true, v: 'Ghi Phương án', ky: 'S', hv: gomHv(['Thiên', 'Hà Linh', 'Minh']), lop: 'MB FT 102', han: '16/12/2026' },
  { id: 2, l: 'tra', g: '09:50', n: 'hn', chua: true, ai: 'Phan Mai', v: 'Sửa Phương án', ky: 'W', hv: 'Lê Minh Khoa', lop: 'MB FT 102', han: '13/12/2026' },
  { id: 3, l: 'khan', g: '09:12', n: 'hn', chua: true, v: 'Gọi PH báo vắng 3 buổi', hv: 'Đỗ Hải Yến', lop: 'MB FT 101', han: '12/12/2026' },
  { id: 4, l: 'tag', g: '08:30', n: 'hn', ai: 'Lê Thu Hà', v: 'Trao đổi với PH', hv: 'Nguyễn Gia Bảo', lop: 'MB FOU 21' },
  { id: 5, l: 'xong', g: '17:40', n: 'hq', ai: 'Lê Thu Hà', v: 'Trao đổi với PH', hv: 'Đặng Quang Huy', lop: 'MB FT 101' },
  { id: 6, l: 'duyet', g: '15:02', n: 'hq', ai: 'Head Cẩm Phả', v: 'Dời lịch MT3', lop: 'MB FT 102', them: '→ W3 DEC' },
  { id: 7, l: 'sos', g: '11:15', n: 'hq', v: 'SOS 3 · chọn Phương án', hv: 'Vũ Minh Thư', lop: 'MB FT 101', han: '11/12/2026' },
  { id: 8, l: 'td', g: '16:20', n: 'tn', ngay: '10/12', v: 'Case', ky: 'S', hv: 'Hoàng Tuấn Kiệt', lop: 'MB FT 101' },
  { id: 9, l: 'tuchoi', g: '14:05', n: 'tn', ngay: '10/12', ai: 'Head Cẩm Phả', v: 'Đổi GV', ky: 'R', lop: 'MB FT 104' },
  { id: 10, l: 'moi', g: '09:00', n: 'tn', ngay: '09/12', v: 'Nhập điểm MT2', ky: 'R', hv: gomHv(['Đức Anh', 'Mai Chi']), lop: 'MB FT 102', han: '09/12/2026' },
  { id: 11, l: 'xong', g: '18:10', n: 'tr', ngay: '05/12', ai: 'Phan Mai', v: 'Meeting CX / GĐCN', hv: 'Vũ Minh Thư', lop: 'MB FT 101' },
  { id: 12, l: 'duyet', g: '10:30', n: 'tr', ngay: '04/12', ai: 'Head Cẩm Phả', v: 'Chuyển lớp', hv: 'Lê Minh Phúc', lop: 'MB FT 101', them: '→ MB FT 102' },
];
const NHOM = { hn: 'Hôm nay', hq: 'Hôm qua', tn: 'Tuần này', tr: 'Trước đó' };
/* tin = 3 hàng trường: loại · ai ....... giờ / việc + chip / HV · lớp · hạn (không câu văn) */
const aiTin = (x) => (x.ai ? `<span class="tb-ai">${x.ai}</span>` : '');
const ndTin = (x) => `<div class="tb-v"><b>${x.v}</b>${x.ky ? `<span class="chip ky">${x.ky}</span>` : ''}</div>`
  + `<div class="tb-p">${f(x.hv) + f(x.lop) + f(x.them) + (x.han ? f(han(x.han)) : '')}</div>`;

function dongTin(x, o = {}) {
  const [ten, icId, cls] = LOAI[x.l];
  const chua = o.daXem ? false : x.chua;
  const gio = x.ngay && o.ngay ? `${x.ngay} · ${x.g}` : x.g;
  return `<li class="tb-dong${chua ? ' chua' : ''}" tabindex="0"><span class="c" aria-hidden="true"></span>
    <div class="tb-than"><div class="tb-tren"><span class="tb-loai ${cls}">${ic(icId)}${ten}</span>${aiTin(x)}${chua ? '<span class="sr">chưa đọc</span>' : ''}<time>${gio}</time></div>
    <div class="tb-nd">${ndTin(x)}</div></div>
    <button type="button" class="vuong xem" aria-label="Đánh dấu đã xem">${ic('i-check')}</button></li>`;
}

/* hộp chuông. o: { tatCa, tai, loi, daXem, hoanTac, ds, day } */
function hopChuong(o = {}) {
  const ds = o.ds ?? T;
  const chua = o.daXem || o.tai || o.loi ? 0 : ds.filter((x) => x.chua).length;
  let than;
  if (o.tai) than = `<div class="tb-tai" aria-busy="true"><i></i><i></i><i></i><i></i><i></i><i></i></div>`;
  else if (o.loi) than = `<div class="tb-loi">${ic('i-canh')}<span>Không tải được</span><button type="button" class="nut nut-nho">Thử lại</button></div>`;
  else if (!ds.length) than = `<div class="nv-rong">${ic('i-check')}<b>Chưa có thông báo</b></div>`;
  else {
    const gom = {};
    (o.tatCa ? ds : ds.slice(0, 6)).forEach((x) => (gom[x.n] ??= []).push(x));
    than = `<ul class="tb-ds">${Object.keys(NHOM).filter((k) => gom[k]).map((k) =>
      `<li class="tb-nhom" role="presentation"><b>${NHOM[k]}</b>${k === 'hn' ? ' · 12/12' : k === 'hq' ? ' · 11/12' : ''}</li>${gom[k].map((x) => dongTin(x, { ...o, ngay: o.tatCa && (k === 'tn' || k === 'tr') })).join('')}`).join('')}</ul>`;
  }
  const dem = chua ? `<span class="bd so xanh" aria-label="${chua} chưa đọc">${chua}</span>` : '';
  const phai = `<span class="phai">${chua ? `<button type="button" class="nut nut-ma nut-nho">Đã xem hết</button>` : ''}<button type="button" class="vuong" aria-label="Đóng">${ic('i-x')}</button></span>`;
  const dau = o.tatCa
    ? `<div class="tb-dau"><button type="button" class="vuong quay" aria-label="Về thông báo mới">${ic('i-lui')}</button><h2>Tất cả thông báo</h2>${dem}${phai}</div>`
    : `<div class="tb-dau"><h2>Thông báo</h2>${dem}${phai}</div>`;
  const ht = o.hoanTac ? `<div class="hoan-tac" role="status">${ic('i-check')}<span>Đã xem hết 3 tin</span><button type="button" class="nut nut-ma">Hoàn tác</button></div>` : '';
  const chan = o.tatCa || o.tai || o.loi || !ds.length ? '' : `<div class="tb-chan"><span class="lb">${ds.length > 6 ? `+${ds.length - 6} tin cũ` : ''}</span><button type="button" class="nut nut-ma" data-tatca>Xem tất cả ${ic('i-chev')}</button></div>`;
  const day = o.day ? `<div class="tb-day">${ic('i-chuong')}<span>Nhận thông báo cả khi không mở PISA</span><button type="button" class="nut nut-nho">Bật</button><button type="button" class="vuong" aria-label="Ẩn gợi ý">${ic('i-x')}</button></div>` : '';
  return `<div class="tb-hop${o.tatCa ? ' tat-ca' : ' gon'}${o.cat ? ' cat-hop' : ''}" role="dialog" aria-label="Thông báo">${dau}${ht}${than}${chan}${day}</div>`;
}

/* pop-up: một tin (cùng khuôn dòng tin), hoặc nhiều tin cùng lúc → một ô */
function popup(o = {}) {
  const cls = `pu${o.chay ? ' chay' : ''}${o.giu ? ' giu' : ''}${o.tren ? ' tren-thanh' : ''}`;
  if (o.nhieu) return `<div class="${cls}" role="status" tabindex="0">
    <div><div class="pu-so">${ic('i-chuong')}<span><span class="so">5</span> tin mới</span></div>
    <div class="tom-pu"><span>2 Việc mới</span><span>1 Bị trả lại</span><span>1 Khẩn</span><span>1 Đã xong</span></div></div>
    <button type="button" class="vuong" aria-label="Đóng">${ic('i-x')}</button><span class="dem-gio" aria-hidden="true"></span></div>`;
  const x = o.tin ?? T[0];
  const [ten, icId, lc] = LOAI[x.l];
  return `<div class="${cls}" role="status" tabindex="0">
    <div><div class="loai"><span class="tb-loai ${lc}">${ic(icId)}${ten}</span>${aiTin(x)}<time>vừa xong</time></div>
    <div class="nd">${ndTin(x)}</div></div>
    <button type="button" class="vuong" aria-label="Đóng">${ic('i-x')}</button><span class="dem-gio" aria-hidden="true"></span></div>`;
}

/* ================= NỀN: trang Công việc ĐÚNG web hiện tại (main 12/12) — KHÔNG đổi ================= */
function thanhTren(o = {}) {
  const so = o.chuong ?? 3;
  return `<header class="tt"><span class="logo"><b>PISA</b><span>TRACKING</span></span>
    <span class="m dang">Công việc <span class="so-nav">13</span></span><span class="m">Học viên &amp; Lớp</span><span class="m">Test</span>
    <span class="phai"><span class="tim-tt">Tìm học viên, lớp…<kbd>Ctrl K</kbd></span>
    <span class="nut-tt hoi" aria-label="Trợ giúp">?</span>
    <span class="nut-tt${o.moChuong ? ' mo' : ''}" aria-label="Thông báo, ${so} chưa đọc">${ic('i-chuong')}${so ? `<span class="so-ve">${so}</span>` : ''}</span>
    <span class="ten-tt w-ten">Trần Ngọc Hà</span></span></header>`;
}
function thanhTrenDt(o = {}) {
  const so = o.chuong ?? 3;
  return `<header class="tt"><span class="logo"><b>PISA</b><span>TRACKING</span></span>
    <span class="nut-tt">${ic('i-tim')}</span><span class="nut-tt hoi" aria-label="Trợ giúp">?</span>
    <span class="nut-tt${o.moChuong ? ' mo' : ''}" aria-label="Thông báo, ${so} chưa đọc">${ic('i-chuong')}${so ? `<span class="so-ve">${so}</span>` : ''}</span>
    <span class="nut-tt"><span class="av-tt">H</span></span></header>`;
}
/* nhóm việc tab Chấm bài (dữ liệu tháng 12, khuôn đúng web: Lớp · HV · Chi tiết · Hạn; ● quá hạn · ○ sắp tới) */
const NHOM_CV = [
  { t: 'Mock Test', n: 4, qua: 3, ds: [
    ['MB FT 102', '2 HV', 'MT2', 'W1 DEC', ['R'], '09/12/2026'], ['MB FT 104', '3 HV', 'MT2', 'W1 DEC', ['L', 'R'], '10/12/2026'],
    ['MB FT 101', 'Hoàng Tuấn Kiệt', 'MT2', 'W1 DEC', ['S'], '11/12/2026'], ['MB FT 101', '4 HV', 'MT3', 'W2 DEC', ['W'], '12/12/2026']] },
  { t: 'Progress / Final', n: 5, qua: 1, ds: [
    ['MB FOU 21', 'Bùi Khánh Linh', 'Progress', 'W1 DEC', ['W'], '10/12/2026'], ['MB FOU 12', 'Âu Nhật Nam', 'Progress', 'W2 DEC', ['R'], '13/12/2026'],
    ['MB Pre FOU 03', 'Vũ Đức Anh', 'Final', 'W3 DEC', [], '19/12/2026'], ['MB FOU 12', '6 HV', 'Final', 'W3 DEC', ['L', 'R'], '19/12/2026'],
    ['MB FOU 22', 'Đinh Quốc Bảo', 'Final', 'W3 DEC', ['L'], '19/12/2026']] },
  { t: 'Checkpoint', n: 1, ds: [['MB PET 01', 'Tạ Khánh Vy', 'Checkpoint', 'W3 DEC', ['L', 'S'], '19/12/2026']] },
  { t: 'MT cũ', n: 1, hv: 4, ds: [['MB FT 101', '4 HV', '', '', [], '']] },
];
const hanCv = (d) => { if (!d) return `<span class="w-han">${ic('i-chev')}</span>`; const m = mucHan(d); return `<span class="w-han ${m}">${m === 'qua' ? '● ' : m === 'nay' ? '○ ' : ''}${yy(d)}</span>`; };
const kyCv = (ds) => ds.map((k) => `<span class="w-ky">${k}</span>`).join('');
function nhomCv(g, o = {}) {
  const dau = `<div class="w-nhom-dau">${ic('i-len')}<b>${g.t}</b><span>${g.n} việc${g.hv ? ` · ${g.hv} HV` : ''}</span>${g.qua ? `<span class="qua">${g.qua} quá hạn</span>` : ''}</div>`;
  const rows = g.ds.map((r, i) => o.the
    ? `<div class="w-the${o.chon && i === 0 && g.t === 'Mock Test' ? ' chon' : ''}"><span class="w-lop">${r[0]}</span><b>${r[1]}</b>${hanCv(r[5])}${r[2] ? `<span class="w-ct"><b>${r[2]}</b>${r[3]}${kyCv(r[4])}</span>` : ''}</div>`
    : `<div class="w-dong${o.chon && i === 0 && g.t === 'Mock Test' ? ' chon' : ''}"><span class="w-lop">${r[0]}</span><b>${r[1]}</b><span class="w-ct">${r[2] ? `<b>${r[2]}</b>${r[3]}${kyCv(r[4])}` : ''}</span>${hanCv(r[5])}</div>`).join('');
  return `<div class="w-nhom">${dau}${rows}</div>`;
}
const TAB_CV = [['Chấm bài', 11, 1], ['Case & phương án', 9, 1], ['Ý thức & phối hợp', 14], ['Hồ sơ & lộ trình', 1], ['Vận hành', 4]];
const tabCv = () => TAB_CV.map(([t, n, d], i) => `<span class="w-tab${i === 0 ? ' dang' : ''}">${t} <b class="${d ? 'do' : ''}">${n}</b></span>`).join('');
const LOP = [
  ['MB FT 101', 'GVCN · L R', 'MT3 · W2 DEC', [['Chấm bài', 3, 1], ['Case', 6, 1], ['Ý thức', 14]]],
  ['MB FT 102', 'GVCN · L R', 'MT2 · W1 DEC', [['Chấm bài', 1, 1], ['Vận hành', 1]]],
  ['MB FOU 21', 'GVCN · L R', 'Progress · W1 DEC', [['Chấm bài', 1, 1], ['Case', 2, 1]]],
  ['MB FOU 12', 'L R', 'Final · W3 DEC', [['Chấm bài', 2], ['Vận hành', 1]]],
  ['MB FT 104', 'L', 'MT2 · W1 DEC', [['Chấm bài', 1, 1]]],
  ['MB PET 01', 'GVCN · L S', 'Checkpoint · W3 DEC', [['Chấm bài', 1]]],
  ['MB Pre FOU 03', 'GVCN · Tổng hợp', 'Final · W3 DEC', [['Chấm bài', 1], ['Vận hành', 2]]],
];
function trangCongViec(o = {}) {
  const ds = NHOM_CV.map((g) => nhomCv(g, { the: o.hep || o.dt, chon: o.chon })).join('') + `<div class="w-nhom gon"><div class="w-nhom-dau">${ic('i-xuong')}<b>Yêu cầu của tôi</b></div></div>`;
  const hoi = `<span class="w-hoi" aria-label="Trợ giúp">?</span>`;
  if (o.dt) return `<main class="noi-dung w-cv">
    <div class="w-dau"><h1>Công việc</h1>${hoi}<button class="nut nut-chinh nut-nho w-task">+ Task</button></div>
    <div class="w-dau2"><span class="w-dem"><b>39</b> việc đang làm<br><span class="qua"><b>7</b> quá hạn</span></span><span class="w-td">Đang theo dõi</span></div>
    <div class="w-seg2"><span class="dang">Việc</span><span>Lớp của tôi</span></div>
    <div class="w-tabs boc">${tabCv()}</div>
    <div class="w-loc"><span class="w-tim">${ic('i-tim')}Tìm HV, mã HV, lớp, tên việc</span><span class="w-chon">Lọc ${ic('i-xuong')}</span></div>
    ${ds}</main>`;
  if (o.hep) return `<main class="noi-dung w-cv hep">
    <div class="w-dau"><h1>Công việc</h1>${hoi}<button class="nut nut-chinh nut-nho w-task">+ Task</button></div>
    <div class="w-dau2"><span class="w-dem"><b>39</b> việc đang làm<br><span class="qua"><b>7</b> quá hạn</span></span><span class="w-td">Đang theo dõi</span></div>
    <div class="w-tabs boc">${tabCv()}</div>${ds}</main>`;
  return `<main class="noi-dung w-cv">
    <div class="w-dau"><h1>Công việc</h1>${hoi}<span class="w-dem"><b>39</b> việc đang làm · <span class="qua"><b>7</b> quá hạn</span></span><button class="nut nut-chinh nut-nho w-task">+ Task</button></div>
    <div class="w-tabs">${tabCv()}<span class="w-td-l">${ic('i-mat')}Đang theo dõi</span></div>
    <div class="w-loc"><span class="w-tim">${ic('i-tim')}Tìm HV, mã HV, lớp, tên việc</span><span class="w-chon">Mọi lớp ${ic('i-xuong')}</span>
      <span class="w-seg"><span class="dang">Chưa hoàn thành</span><span>Đã hoàn thành</span><span>Tất cả</span></span></div>
    <div class="w-luoi"><div><div class="w-cot"><span>Lớp</span><span>HV</span><span>Chi tiết</span><span>Hạn</span></div>${ds}</div>
      <div class="w-lop-toi"><div class="w-lt-dau">Lớp của tôi</div><div class="w-lt-cot"><span>Lớp</span><span>Dạy</span><span>Test</span><span>Việc cần làm</span></div>
        ${LOP.map(([l, d, t, v]) => `<div class="w-lt-dong"><b>${l}</b><span>${d}</span><span>${t}</span><span class="w-lt-v">${v.map(([a, n, q]) => `<span class="w-vc${q ? ' qua' : ''}">${a} <b>${n}</b></span>`).join('')}</span></div>`).join('')}</div></div>
  </main>`;
}
const navDuoi = () => `<nav class="w-nav-duoi"><span class="dang">${ic('i-ds')}Công việc <b>13</b></span><span>${ic('i-hv')}Học viên</span><span>${ic('i-test')}Test</span></nav>`;
/* panel việc hiện có của Công việc (vẽ giản lược — KHÔNG đổi) */
function panelViec(o = {}) {
  return `<aside class="pn" aria-label="Việc">
    <div class="pn-dau">${o.dt ? `<button class="vuong quay" aria-label="Quay lại Nhắc việc">${ic('i-lui')}</button>` : ''}<h2>Nhập điểm MT2</h2>
      <span class="meta"><a href="#">MB FT 102</a><span>2 HV</span><span>W1 DEC</span>${han('09/12/2026')}</span>
      <span class="goc">${o.dt ? '' : `<button class="vuong" aria-label="Thêm">${ic('i-them')}</button>`}<button class="vuong" aria-label="Đóng">${ic('i-x')}</button></span></div>
    <div class="pn-than">
      <div class="kv-pn"><span class="lb">Phụ trách</span><b>Trần Ngọc Hà</b><span class="lb">Theo dõi</span><b>Phan Mai</b></div>
      <div class="muc-h">Học viên</div>
      <div class="em-ds"><div><span>Đức Anh</span><span class="o">R</span></div><div><span>Mai Chi</span><span class="o">R</span></div></div>
      <div class="muc-h">Bình luận</div><div class="o lon mo3">Viết bình luận…</div>
    </div>
    <div class="pn-chan"><span class="phai"><button class="nut">Đóng</button><button class="nut nut-chinh">Lưu · việc tiếp ${ic('i-chev')}</button></span></div></aside>`;
}

/* ---------- dựng mọi khung có data-khung ---------- */
const R0 = { qt: [], nay: [], muon: [] };
const KHUNG = {
  // 1440
  a: () => thanhTren({ chuong: 3 }) + trangCongViec() + popup() + nutNhacViec(),
  b: () => thanhTren() + trangCongViec() + hopNhacViec({ tab: 'qt' }) + nutNhacViec({ mo: true }),
  c: () => thanhTren() + trangCongViec({ hep: true, chon: true }) + panelViec() + hopNhacViec({ tab: 'muon', chon: 'diemR' }) + nutNhacViec({ mo: true }),
  d: () => thanhTren({ chuong: 8 }) + trangCongViec() + popup({ nhieu: true }) + nutNhacViec(),
  e: () => thanhTren({ moChuong: true }) + trangCongViec() + hopChuong({ day: true }) + nutNhacViec(),
  f: () => thanhTren({ moChuong: true }) + trangCongViec() + hopChuong({ tatCa: true }) + nutNhacViec(),
  g: () => thanhTren({ chuong: 0 }) + trangCongViec() + hopNhacViec({ tabs: R0 }) + nutNhacViec({ tabs: R0, mo: true }),
  g2: () => thanhTren({ chuong: 0, moChuong: true }) + trangCongViec() + hopChuong({ ds: [] }) + nutNhacViec({ tabs: R0 }),
  // cắt: tab, trạng thái phụ
  hNay: () => hopNhacViec({ tab: 'nay', cat: true }),
  hMuon: () => hopNhacViec({ tab: 'muon', cat: true }),
  hXong: () => hopNhacViec({ tab: 'muon', xong: 'diemR', cat: true }),
  hRongTab: () => hopNhacViec({ tabs: { qt: [], nay: ['diemW', 'banGiao'], muon: [] }, tab: 'qt', cat: true }),
  hHead: () => hopNhacViec({ tabs: { qt: [], nay: ['duyet1', 'duyet2'], muon: [] }, tab: 'nay', cat: true }),
  cTai: () => hopChuong({ tai: true, cat: true }),
  cLoi: () => hopChuong({ loi: true, cat: true }),
  cHt: () => hopChuong({ daXem: true, hoanTac: true, cat: true }),
  pu1: () => popup(),
  puGiu: () => popup({ giu: true, tin: T[1] }),
  puN: () => popup({ nhieu: true }),
  nutGoiY: () => `<div class="cat-nut">${nutNhacViec({ goiY: true })}</div>`,
  nutRong: () => `<div class="cat-nut">${nutNhacViec({ tabs: R0 })}</div>`,
  // 375 (thanh nav dưới 56 px → nút + pop-up đứng trên thanh)
  m1: () => thanhTrenDt() + trangCongViec({ dt: true }) + navDuoi() + popup({ tin: T[2] }) + nutNhacViec(),
  m2: () => thanhTrenDt() + trangCongViec({ dt: true }) + navDuoi() + '<div class="phu"></div>' + hopNhacViec({ tab: 'qt' }),
  m3: () => thanhTrenDt({ chuong: 8 }) + trangCongViec({ dt: true }) + navDuoi() + popup({ nhieu: true }) + nutNhacViec(),
  m4: () => thanhTrenDt() + panelViec({ dt: true }),
  m5: () => thanhTrenDt({ moChuong: true }) + hopChuong({ day: true }),
  m6: () => thanhTrenDt({ moChuong: true }) + hopChuong({ tatCa: true }),
  m7: () => thanhTrenDt({ chuong: 0 }) + trangCongViec({ dt: true }) + navDuoi() + '<div class="phu"></div>' + hopNhacViec({ tabs: R0 }),
  m8: () => thanhTrenDt() + trangCongViec({ dt: true }) + navDuoi() + nutNhacViec(),
};
document.querySelectorAll('[data-khung]').forEach((el) => { el.innerHTML = KHUNG[el.dataset.khung](); });

/* tương tác thử: đổi tab trong hộp, Xem tất cả, giả lập tin mới */
document.addEventListener('click', (e) => {
  const tab = e.target.closest('.nv-hop [data-tab]');
  if (tab) {
    const hop = tab.closest('.nv-hop');
    const tmp = document.createElement('div'); tmp.innerHTML = hopNhacViec({ tab: tab.dataset.tab, cat: hop.classList.contains('cat-hop') });
    hop.replaceWith(tmp.firstElementChild); return;
  }
  const tc = e.target.closest('[data-tatca]');
  if (tc) { const hop = tc.closest('.tb-hop'); const tmp = document.createElement('div'); tmp.innerHTML = hopChuong({ tatCa: true }); hop.replaceWith(tmp.firstElementChild); }
});
for (const [id, o] of [['mk-tin', { chay: true, tin: T[1] }], ['mk-nhieu', { chay: true, nhieu: true }]]) {
  document.getElementById(id)?.addEventListener('click', () => {
    const man = document.querySelector('[data-khung="a"]');
    man.querySelector('.pu')?.remove();
    man.insertAdjacentHTML('beforeend', popup(o));
  });
}
