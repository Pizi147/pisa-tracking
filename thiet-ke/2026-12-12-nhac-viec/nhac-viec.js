/* 2026-12-12 · Nhắc việc + Thông báo — dữ liệu mẫu + dựng khung. Hôm nay = 12/12/2026 (W2 DEC). Người xem: Trần Ngọc Hà (GV, GVCN MB FT 101). */
const HOM_NAY = '12/12/2026';
const ic = (id, cls = 'ic') => `<svg class="${cls}" aria-hidden="true"><use href="#${id}"/></svg>`;
/* hạn: chỉ màu CHỮ (NH4) — đỏ quá hạn · vàng hôm nay → còn ≤ 2 ngày · thường còn xa */
function mucHan(d) {
  const [a, b, c] = d.split('/').map(Number), [x, y, z] = HOM_NAY.split('/').map(Number);
  const n = Math.round((Date.UTC(c, b - 1, a) - Date.UTC(z, y - 1, x)) / 864e5);
  return n < 0 ? 'qua' : n <= 2 ? 'nay' : '';
}
const han = (d) => `<span class="han ${mucHan(d)}">${d}</span>`;
const hanC = (d) => `<span class="nw">hạn ${han(d)}</span>`; // trong câu: "hạn" + ngày không tách dòng
/* "n HV: tên, tên, tên +k" — tối đa 3 tên, còn lại "+k" (đủ tên ở panel) */
const gomHv = (ds) => `<span class="ai m">${ds.length} HV: ${ds.slice(0, 3).join(', ')}${ds.length > 3 ? ` +${ds.length - 3}` : ''}</span>`;

/* ---------- VIỆC (bản /my-work App đã tải) ---------- */
const V = {
  goiPh:   { t: 'Gọi PH báo vắng 3 buổi liền', ai: 'Đỗ Hải Yến', lop: 'MB FT 101', han: '12/12/2026', khan: true },
  sos3:    { t: 'Xử lý SOS 3 · chọn Phương án', ai: 'Vũ Minh Thư', lop: 'MB FT 101', han: '11/12/2026', khan: true },
  suaPa:   { t: 'Sửa Phương án Writing', ai: 'Lê Minh Khoa', lop: 'MB FT 102', ky: 'W', han: '13/12/2026', tra: ['Phan Mai', 'thiếu bằng chứng bài viết'] },
  ghiPh:   { t: 'Ghi lại kết quả trao đổi PH', ai: 'Nguyễn Gia Bảo', lop: 'MB FOU 21', han: '14/12/2026', tra: ['Lê Thu Hà', 'chưa ghi PH hẹn ngày nào'] },
  pa3:     { t: 'Ghi Phương án Speaking', hv: ['Thiên', 'Hà Linh', 'Minh'], lop: 'MB FT 102', ky: 'S', han: '16/12/2026', khan: true },
  diemW:   { t: 'Nhập điểm Writing', hv: ['Thiên', 'Hà Linh', 'Minh', 'Quốc An'], lop: 'MB FT 101', ky: 'W', tuan: 'MT3 · W2 DEC', han: '12/12/2026' },
  nxS:     { t: 'Nhận xét Speaking (chấm chéo)', ai: 'Trần Bảo Ngọc', lop: 'MB FT 104', ky: 'S', tuan: 'MT3 · W2 DEC', han: '12/12/2026' },
  banGiao: { t: 'Xác nhận bàn giao', ai: 'Lê Minh Phúc', lop: 'MB FT 101', han: '12/12/2026' },
  loTrinh: { t: 'Chốt lộ trình sau Final Test', ai: 'Phạm Thu Trang', lop: 'MB FOU 21', han: '12/12/2026' },
  traoPh:  { t: 'Trao đổi với PH', ai: 'Đặng Quang Huy', lop: 'MB FT 101', han: '12/12/2026' },
  diemR:   { t: 'Nhập điểm Reading', hv: ['Đức Anh', 'Mai Chi'], lop: 'MB FT 102', ky: 'R', tuan: 'MT2 · W1 DEC', han: '09/12/2026' },
  caseS:   { t: 'Ghi Mô tả Case Speaking', ai: 'Hoàng Tuấn Kiệt', lop: 'MB FT 101', ky: 'S', han: '10/12/2026' },
  traoHv:  { t: 'Trao đổi ngắn với HV', ai: 'Ngô Thảo Vy', lop: 'MB FOU 21', han: '08/12/2026' },
  nxW:     { t: 'Nhận xét Writing Progress Test', ai: 'Bùi Khánh Linh', lop: 'MB FOU 21', ky: 'W', han: '10/12/2026' },
  kqPa:    { t: 'Ghi kết quả PA “Tăng cường bài tập · kỳ 1”', ai: 'Đỗ Hải Yến', lop: 'MB FT 101', han: '05/12/2026' },
  lichMt:  { t: 'Cập nhật xếp lịch MT0', ai: 'Cả lớp', lop: 'MB FT 104', tuan: 'MT0 · W3 DEC', han: '07/12/2026' },
  // Head (GĐCN Cẩm Phả) — thẻ Chờ bạn duyệt của chi nhánh mình (N210)
  duyet1:  { t: 'Duyệt dời lịch MT3', ai: '3 yêu cầu', lop: 'CP FT 07', han: '12/12/2026' },
  duyet2:  { t: 'Duyệt đổi GV Reading', ai: 'Nguyễn Văn Tú → Lê Thị Hoa', lop: 'CP FT 09', han: '12/12/2026' },
};
/* thứ tự trong tab = theo hạn, gấp nhất trên; cùng hạn → Khẩn trước */
const TAB = {
  qt: ['sos3', 'goiPh', 'suaPa', 'ghiPh', 'pa3'],
  nay: ['goiPh', 'diemW', 'nxS', 'banGiao', 'loTrinh', 'traoPh'],
  muon: ['kqPa', 'lichMt', 'traoHv', 'diemR', 'caseS', 'nxW', 'sos3'],
};
const TEN_TAB = { qt: 'Quan trọng', nay: 'Hôm nay', muon: 'Muộn' };
const soKhac = (tabs) => new Set(Object.values(tabs).flat()).size; // một việc ở 2 tab đếm 1

function dongViec(k, o = {}) {
  const v = V[k];
  const ai = v.hv ? gomHv(v.hv) : `<span class="ai m">${v.ai}</span>`;
  const p = [ai, `<span class="m">${v.lop}</span>`, v.tuan ? `<span class="m nw">${v.tuan}</span>` : ''].join('');
  const ky = v.ky ? `<span class="chip ky">${v.ky}</span>` : '';
  const co = v.khan ? `<span class="co khan">${ic('i-khan')}Khẩn</span>`
    : v.tra ? `<span class="co tra">${ic('i-tra')}<b>Bị trả lại</b><span class="ly">${v.tra[0]}: ${v.tra[1]}</span></span>` : '';
  return `<li><button type="button" class="nv-dong${o.chon === k ? ' chon' : ''}${o.xong === k ? ' xong' : ''}" data-viec="${k}">
    <span class="t">${v.t}</span>${o.xong === k ? `<span class="han">✓ Đã xong</span>` : han(v.han)}
    <span class="p">${p}${ky}</span>${co}</button></li>`;
}

/* hộp Nhắc việc. o: { tab, tabs (đè dữ liệu), chon, xong, rong, cat } */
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
    ? `<div class="nv-rong">${ic('i-check')}<b>Không còn việc gấp</b><span>Không có việc Khẩn, bị trả lại, hạn hôm nay hay muộn.</span></div>`
    : !ds.length
      ? `<div class="nv-rong nho">${ic('i-check')}<span>${{ qt: 'Không có việc Khẩn hay bị trả lại.', nay: 'Không có việc hạn hôm nay.', muon: 'Không có việc muộn.' }[tab]}</span></div>`
      : `<ul class="nv-ds" role="tabpanel">${ds.map((k) => dongViec(k, o)).join('')}</ul>`;
  return `<div class="nv-hop${o.cat ? ' cat-hop' : ''}" role="dialog" aria-label="Nhắc việc">
    <div class="nv-dau"><h2>Nhắc việc</h2>${tong ? `<span class="tom"><b>${tong}</b> việc</span>` : ''}
      <button type="button" class="vuong" aria-label="Đóng">${ic('i-x')}</button></div>
    <div class="tabs" role="tablist">${tabHtml}</div>
    ${than}
    <div class="nv-chan"><a class="nut nut-ma" href="#">Mở Công việc ${ic('i-chev')}</a></div>
  </div>`;
}

function nutNhacViec(o = {}) {
  const tabs = o.tabs ?? TAB;
  const n = soKhac(tabs), muon = tabs.muon.length;
  const sr = n ? `Nhắc việc, ${n} việc${muon ? `, ${muon} muộn` : ''}` : 'Nhắc việc, không có việc gấp';
  return `<button type="button" class="nv-nut${n ? '' : ' rong'}${o.tren ? ' tren-thanh' : ''}" aria-expanded="${!!o.mo}" aria-label="${sr}">
    ${ic('i-nv')}<span class="nv-chu">Nhắc việc</span>${n ? `<span class="nv-so${muon ? ' do' : ''}">${n}</span>` : ''}</button>`;
}

/* ---------- TIN (chuông) — chỉ tin liên quan tới mình; câu: [loại] · tên em · lớp · việc · (hạn) ---------- */
const LOAI = {
  moi:   ['Việc mới', 'i-viec', ''],
  tra:   ['Bị trả lại', 'i-tra', 'tra'],
  khan:  ['Khẩn', 'i-khan', 'khan'],
  sos:   ['SOS', 'i-canh', 'khan'],
  tag:   ['Nhắc tên bạn', 'i-tag', ''],
  td:    ['Thêm vào theo dõi', 'i-mat', ''],
  xong:  ['Đã xong', 'i-check', 'ok'],
  duyet: ['Được duyệt', 'i-check', 'ok'],
  tuchoi:['Từ chối', 'i-x', 'tra'],
};
const T = [
  { id: 1, l: 'moi', g: '10:24', n: 'hn', chua: true, nd: `<b>Ghi Phương án Speaking</b> · 3 HV: Thiên, Hà Linh, Minh · MB FT 102 · ${hanC('16/12/2026')}` },
  { id: 2, l: 'tra', g: '09:50', n: 'hn', chua: true, nd: `Phan Mai trả lại <b>Phương án Writing</b> · Lê Minh Khoa · MB FT 102 — “thiếu bằng chứng bài viết” · ${hanC('13/12/2026')}` },
  { id: 3, l: 'khan', g: '09:12', n: 'hn', chua: true, nd: `<b>Gọi PH báo vắng 3 buổi liền</b> · Đỗ Hải Yến · MB FT 101 · ${hanC('12/12/2026')}` },
  { id: 4, l: 'tag', g: '08:30', n: 'hn', nd: `Lê Thu Hà nhắc bạn trong bình luận <b>Trao đổi với PH</b> · Nguyễn Gia Bảo · MB FOU 21: “Cô Hà gọi giúp em lúc 17h nhé”` },
  { id: 5, l: 'xong', g: '17:40', n: 'hq', nd: `Lê Thu Hà đã xong <b>Trao đổi với PH</b> · Đặng Quang Huy · MB FT 101 (việc bạn giao)` },
  { id: 6, l: 'duyet', g: '15:02', n: 'hq', nd: `Head Cẩm Phả duyệt <b>dời lịch MT3</b> · MB FT 102 → W3 DEC` },
  { id: 7, l: 'sos', g: '11:15', n: 'hq', nd: `<b>Vũ Minh Thư</b> · MB FT 101 lên <b>SOS 3</b> — chọn Phương án · ${hanC('11/12/2026')}` },
  { id: 8, l: 'td', g: '16:20', n: 'tn', ngay: '10/12', nd: `Bạn được thêm theo dõi <b>Case Speaking</b> · Hoàng Tuấn Kiệt · MB FT 101` },
  { id: 9, l: 'tuchoi', g: '14:05', n: 'tn', ngay: '10/12', nd: `Head Cẩm Phả từ chối <b>đổi GV Reading</b> · MB FT 104 — “trùng lịch dạy thứ 5”` },
  { id: 10, l: 'moi', g: '09:00', n: 'tn', ngay: '09/12', nd: `<b>Nhập điểm Reading</b> · 2 HV: Đức Anh, Mai Chi · MB FT 102 · MT2 · ${hanC('09/12/2026')}` },
  { id: 11, l: 'xong', g: '18:10', n: 'tr', ngay: '05/12', nd: `Phan Mai đã xong <b>Meeting CX / GĐCN</b> · Vũ Minh Thư · MB FT 101 (bạn theo dõi)` },
  { id: 12, l: 'duyet', g: '10:30', n: 'tr', ngay: '04/12', nd: `Head Cẩm Phả duyệt <b>chuyển lớp</b> · Lê Minh Phúc → MB FT 102 từ W2 DEC` },
];
const NHOM = { hn: `Hôm nay`, hq: `Hôm qua`, tn: `Tuần này`, tr: `Trước đó` };

function dongTin(x, o = {}) {
  const [ten, icId, cls] = LOAI[x.l];
  const chua = o.daXem ? false : x.chua;
  const gio = x.ngay && o.ngay ? `${x.ngay} · ${x.g}` : x.g;
  return `<li class="tb-dong${chua ? ' chua' : ''}" tabindex="0"><span class="c" aria-hidden="true"></span>
    <div class="tb-than"><div class="tb-tren"><span class="tb-loai ${cls}">${ic(icId)}${ten}</span>${chua ? '<span class="sr">chưa đọc</span>' : ''}<time>${gio}</time></div>
    <div class="tb-nd">${x.nd}</div></div>
    <button type="button" class="vuong xem" aria-label="Đánh dấu đã xem">${ic('i-check')}</button></li>`;
}

/* hộp chuông. o: { tatCa, rong, tai, loi, daXem, hoanTac, ds } */
function hopChuong(o = {}) {
  const ds = o.ds ?? T;
  const chua = o.daXem || o.tai || o.loi ? 0 : ds.filter((x) => x.chua).length;
  let than;
  if (o.tai) than = `<div class="tb-tai" aria-busy="true"><i></i><i></i><i></i><i></i><i></i><i></i></div>`;
  else if (o.loi) than = `<div class="tb-loi">${ic('i-canh')}<span>Không tải được thông báo.</span><button type="button" class="nut nut-nho">Thử lại</button></div>`;
  else if (!ds.length) than = `<div class="nv-rong">${ic('i-check')}<b>Chưa có thông báo</b><span>Việc mới giao, bị trả lại, Khẩn, nhắc tên bạn… sẽ báo ở đây.</span></div>`;
  else {
    const gom = {};
    (o.tatCa ? ds : ds.slice(0, 6)).forEach((x) => (gom[x.n] ??= []).push(x));
    than = `<ul class="tb-ds">${Object.keys(NHOM).filter((k) => gom[k]).map((k) =>
      `<li class="tb-nhom" role="presentation"><b>${NHOM[k]}</b>${k === 'hn' ? ` · ${HOM_NAY.slice(0, 5)}` : k === 'hq' ? ' · 11/12' : ''}</li>${gom[k].map((x) => dongTin(x, { ...o, ngay: o.tatCa && (k === 'tn' || k === 'tr') })).join('')}`).join('')}</ul>`;
  }
  const dau = o.tatCa
    ? `<div class="tb-dau"><button type="button" class="vuong quay" aria-label="Về thông báo mới">${ic('i-lui')}</button><h2>Tất cả thông báo</h2>${chua ? `<span class="dem"><b class="so">${chua}</b> chưa đọc</span>` : ''}
        <span class="phai">${chua ? `<button type="button" class="nut nut-ma nut-nho">Đã xem hết</button>` : ''}<button type="button" class="vuong" aria-label="Đóng">${ic('i-x')}</button></span></div>`
    : `<div class="tb-dau"><h2>Thông báo</h2>${chua ? `<span class="dem"><b class="so">${chua}</b> chưa đọc</span>` : ''}
        <span class="phai">${chua ? `<button type="button" class="nut nut-ma nut-nho">Đã xem hết</button>` : ''}<button type="button" class="vuong" aria-label="Đóng">${ic('i-x')}</button></span></div>`;
  const ht = o.hoanTac ? `<div class="hoan-tac" role="status">${ic('i-check')}<span>Đã xem hết 3 tin</span><button type="button" class="nut nut-ma">Hoàn tác</button></div>` : '';
  const chan = o.tatCa || o.tai || o.loi || !ds.length ? '' : `<div class="tb-chan"><span class="lb">${ds.length > 6 ? `${ds.length - 6} tin cũ hơn` : ''}</span><button type="button" class="nut nut-ma" data-tatca>Xem tất cả ${ic('i-chev')}</button></div>`;
  const day = o.day ? `<div class="tb-day">${ic('i-chuong')}<span>Nhận thông báo cả khi không mở PISA</span><button type="button" class="nut nut-nho">Bật</button><button type="button" class="vuong" aria-label="Ẩn gợi ý">${ic('i-x')}</button></div>` : '';
  return `<div class="tb-hop${o.tatCa ? ' tat-ca' : ' gon'}${o.cat ? ' cat-hop' : ''}" role="dialog" aria-label="Thông báo">${dau}${ht}${than}${chan}${day}</div>`;
}

/* pop-up: một tin, hoặc nhiều tin cùng lúc → một ô */
function popup(o = {}) {
  if (o.nhieu) return `<div class="pu${o.chay ? ' chay' : ''}${o.tren ? ' tren-thanh' : ''}" role="status" tabindex="0">
    <div><div class="pu-so">${ic('i-chuong')}<span><span class="so">5</span> tin mới</span></div>
    <div class="tom-pu"><span>2 việc mới</span><span>1 bị trả lại</span><span>1 Khẩn</span><span>1 đã xong</span></div>
    <span class="lk-pu">Mở thông báo ${ic('i-chev')}</span></div>
    <button type="button" class="vuong" aria-label="Đóng">${ic('i-x')}</button><span class="dem-gio" aria-hidden="true"></span></div>`;
  const x = o.tin ?? T[0];
  const [ten, icId, cls] = LOAI[x.l];
  return `<div class="pu${o.chay ? ' chay' : ''}${o.giu ? ' giu' : ''}${o.tren ? ' tren-thanh' : ''}" role="status" tabindex="0">
    <div><div class="loai"><span class="tb-loai ${cls}">${ic(icId)}${ten}</span><time>· vừa xong</time></div>
    <div class="nd">${x.nd}</div></div>
    <button type="button" class="vuong" aria-label="Đóng">${ic('i-x')}</button><span class="dem-gio" aria-hidden="true"></span></div>`;
}

/* ---------- khung trang ---------- */
function thanhTren(o = {}) {
  const so = o.chuong ?? 3;
  return `<header class="tt"><span class="logo"><b>PISA</b><span>TRACKING</span></span>
    <span class="m">Tổng quan</span><span class="m">Học viên &amp; Lớp</span><span class="m">Test</span><span class="m${o.trang === 'cv' ? ' dang' : ''}">Công việc</span><span class="m">Phân tích</span><span class="m">Tutor</span>
    <span class="phai"><span class="tim-tt">${ic('i-tim')}Tìm HV, lớp, GV <span style="margin-left:auto;opacity:.7">/</span></span>
    <span class="nut-tt${o.moChuong ? ' mo' : ''}" aria-label="Thông báo, ${so} chưa đọc">${ic('i-chuong')}${so ? `<span class="so-ve">${so}</span>` : ''}</span>
    <span class="ten-tt"><span class="av-tt">TH</span>Trần Ngọc Hà</span></span></header>`;
}
function thanhTrenDt(o = {}) {
  const so = o.chuong ?? 3;
  return `<header class="tt"><span class="logo"><b>PISA</b><span>TRACKING</span></span>
    <span class="nut-tt">${ic('i-tim')}</span>
    <span class="nut-tt${o.moChuong ? ' mo' : ''}" aria-label="Thông báo, ${so} chưa đọc">${ic('i-chuong')}${so ? `<span class="so-ve">${so}</span>` : ''}</span>
    <span class="nut-tt">${ic('i-menu')}</span></header>`;
}
/* trang Công việc nền (rút gọn từ v23/v35): đầu trang + danh sách */
function trangCongViec(o = {}) {
  const rows = ['kqPa', 'lichMt', 'traoHv', 'diemR', 'caseS', 'nxW', 'sos3', 'goiPh', 'diemW', 'nxS', 'banGiao', 'suaPa'].map((k) => {
    const v = V[k];
    return `<div class="dong${o.chon === k ? ' chon' : ''}"><div class="chu"><span class="t">${v.t}</span><span class="p"><span class="cat">${v.hv ? v.hv.length + ' HV: ' + v.hv.join(', ') : v.ai} · ${v.lop}${v.tuan ? ' · ' + v.tuan : ''}</span>${v.ky ? `<span class="chip ky">${v.ky}</span>` : ''}</span></div>${han(v.han)}<span class="n"><span class="nut nut-nho">Mở</span></span></div>`;
  }).join('');
  if (o.dt) return `<main class="noi-dung"><div class="dau-trang"><h1>Công việc</h1><span class="dem"><b>24</b> việc · <span class="qua"><b>7</b> quá hạn</span></span></div>
    <div class="tabs"><button class="tab" aria-selected="true">Của tôi</button><button class="tab">Chấm chéo</button><button class="tab">Ý thức</button></div>
    <div class="ds">${rows}</div></main>`;
  return `<main class="noi-dung"><div class="dau-trang"><h1>Công việc</h1><span class="dem"><b>24</b> việc · <span class="qua"><b>7</b> quá hạn</span></span>
    <span class="phai"><span class="vuong" aria-label="Trợ giúp" style="border:1px solid var(--line-strong);width:28px;height:28px;border-radius:50%;font-size:14px;font-weight:600">?</span></span></div>
    <div class="tabs"><button class="tab" aria-selected="true">Học thuật <span class="bd do so">7</span></button><button class="tab">Chấm chéo</button><button class="tab">Ý thức</button><button class="tab">Lớp &amp; HV</button></div>
    <div class="ds"><div class="ds-dau"><b>Việc của tôi</b><span class="so">24</span><span class="phai">Xếp theo hạn</span></div>${rows}</div></main>`;
}
/* panel việc (cùng panel Công việc, rút gọn) — mở tại chỗ từ Nhắc việc */
function panelViec(o = {}) {
  const v = V[o.k ?? 'diemR'];
  return `<aside class="pn" aria-label="Việc">
    <div class="pn-dau">${o.dt ? `<button class="vuong quay" aria-label="Quay lại Nhắc việc">${ic('i-lui')}</button>` : ''}<h2>${v.t}</h2>
      <span class="meta"><a href="#">${v.lop}</a><span>${v.tuan ?? ''}</span><span>hạn ${han(v.han)}</span></span>
      <span class="goc">${o.dt ? '' : `<button class="vuong" aria-label="Thêm">${ic('i-them')}</button>`}<button class="vuong" aria-label="Đóng">${ic('i-x')}</button></span></div>
    <div class="pn-than">
      <div class="kv-pn"><span class="lb">Phụ trách</span><span>Trần Ngọc Hà</span><span class="lb">Theo dõi</span><span>Phan Mai · Head Cẩm Phả</span></div>
      <div class="muc-h">Học viên <span class="chip so">2</span></div>
      <div class="em-ds"><div><a href="#">Đức Anh</a><span class="o" style="min-height:36px">Điểm R</span></div><div><a href="#">Mai Chi</a><span class="o" style="min-height:36px">Điểm R</span></div></div>
      <div class="muc-h">Bình luận</div>
      <div class="o o-pa">Viết bình luận…</div>
    </div>
    <div class="pn-chan"><span class="luu">Chưa lưu</span><span class="phai"><button class="nut">Vắng</button><button class="nut nut-chinh">Lưu · việc tiếp ${ic('i-chev')}</button></span></div>
  </aside>`;
}
/* trang Nhập điểm 375 có thanh nút dưới (chân lưu cố định) */
function trangNhapDiemDt() {
  return `<main class="noi-dung"><div class="dau-trang"><h1>Nhập điểm MT3</h1><span class="dem">MB FT 101 · W2 DEC</span></div>
    <div class="ds">${['Thiên', 'Hà Linh', 'Minh', 'Quốc An', 'Bảo Ngọc', 'Gia Huy', 'Thảo Vy', 'Khánh Linh'].map((t) => `<div class="dong"><div class="chu"><span class="t">${t}</span><span class="p">Writing · Task 1 + 2</span></div><span class="o" style="width:72px;min-height:40px">—</span></div>`).join('')}</div></main>
    <div class="pn-chan" style="position:absolute;left:0;right:0;bottom:0;height:64px;background:var(--surface);z-index:5"><span class="luu da">✓ Đã lưu 3 bài</span><span class="phai"><button class="nut">Vắng</button><button class="nut nut-chinh">Lưu · bài tiếp</button></span></div>`;
}

/* ---------- dựng mọi khung có data-khung ---------- */
const KHUNG = {
  // 1440
  a: () => thanhTren({ trang: 'cv', chuong: 3 }) + trangCongViec() + popup({ chay: false }) + nutNhacViec(),
  b: () => thanhTren({ trang: 'cv' }) + trangCongViec() + hopNhacViec({ tab: 'qt' }) + nutNhacViec({ mo: true }),
  c: () => thanhTren({ trang: 'cv' }) + trangCongViec({ chon: 'diemR' }) + panelViec({ k: 'diemR' }) + hopNhacViec({ tab: 'muon', chon: 'diemR' }) + nutNhacViec({ mo: true }),
  d: () => thanhTren({ trang: 'cv', chuong: 8 }) + trangCongViec() + popup({ nhieu: true }) + nutNhacViec(),
  e: () => thanhTren({ trang: 'cv', moChuong: true }) + trangCongViec() + hopChuong({ day: true }) + nutNhacViec(),
  f: () => thanhTren({ trang: 'cv', moChuong: true }) + trangCongViec() + hopChuong({ tatCa: true }) + nutNhacViec(),
  g: () => { const r = { qt: [], nay: [], muon: [] }; return thanhTren({ trang: 'cv', chuong: 0 }) + trangCongViec() + hopNhacViec({ tabs: r }) + nutNhacViec({ tabs: r, mo: true }); },
  g2: () => { const r = { qt: [], nay: [], muon: [] }; return thanhTren({ trang: 'cv', chuong: 0, moChuong: true }) + trangCongViec() + hopChuong({ ds: [] }) + nutNhacViec({ tabs: r }); },
  // hộp cắt: các tab, trạng thái phụ
  hNay: () => hopNhacViec({ tab: 'nay', cat: true }),
  hMuon: () => hopNhacViec({ tab: 'muon', cat: true }),
  hXong: () => hopNhacViec({ tab: 'muon', xong: 'diemR', cat: true }),
  hRongTab: () => hopNhacViec({ tabs: { qt: [], nay: ['diemW', 'banGiao'], muon: [] }, tab: 'qt', cat: true }),
  hHead: () => hopNhacViec({ tabs: { qt: [], nay: ['duyet1', 'duyet2'], muon: [] }, tab: 'nay', cat: true }),
  cTai: () => hopChuong({ tai: true, cat: true }),
  cLoi: () => hopChuong({ loi: true, cat: true }),
  cHt: () => hopChuong({ daXem: true, hoanTac: true, cat: true }),
  pu1: () => popup({ chay: false }),
  puGiu: () => popup({ giu: true, tin: T[1] }),
  puN: () => popup({ nhieu: true }),
  // 375
  m1: () => thanhTrenDt() + trangCongViec({ dt: true }) + popup({ tin: T[2] }) + nutNhacViec(),
  m2: () => thanhTrenDt() + trangCongViec({ dt: true }) + '<div class="phu"></div>' + hopNhacViec({ tab: 'qt' }),
  m3: () => thanhTrenDt() + trangNhapDiemDt() + popup({ nhieu: true, tren: true }) + nutNhacViec({ tren: true }),
  m4: () => thanhTrenDt() + panelViec({ k: 'diemR', dt: true }),
  m5: () => thanhTrenDt({ moChuong: true }) + hopChuong({ day: true }),
  m6: () => thanhTrenDt({ moChuong: true }) + hopChuong({ tatCa: true }),
  m7: () => { const r = { qt: [], nay: [], muon: [] }; return thanhTrenDt({ chuong: 0 }) + trangCongViec({ dt: true }) + '<div class="phu"></div>' + hopNhacViec({ tabs: r }); },
  m8: () => thanhTrenDt() + trangCongViec({ dt: true }) + nutNhacViec(),
};
document.querySelectorAll('[data-khung]').forEach((el) => { el.innerHTML = KHUNG[el.dataset.khung](); });

/* tương tác thử: đổi tab trong hộp, Xem tất cả, giả lập tin mới */
document.addEventListener('click', (e) => {
  const tab = e.target.closest('.nv-hop [data-tab]');
  if (tab) {
    const hop = tab.closest('.nv-hop'), khung = hop.parentElement;
    const tmp = document.createElement('div'); tmp.innerHTML = hopNhacViec({ tab: tab.dataset.tab, cat: hop.classList.contains('cat-hop') });
    hop.replaceWith(tmp.firstElementChild); return;
  }
  const tc = e.target.closest('[data-tatca]');
  if (tc) { const hop = tc.closest('.tb-hop'); const tmp = document.createElement('div'); tmp.innerHTML = hopChuong({ tatCa: true }); hop.replaceWith(tmp.firstElementChild); }
});
document.getElementById('mk-tin')?.addEventListener('click', () => {
  const man = document.querySelector('[data-khung="a"]');
  man.querySelector('.pu')?.remove();
  man.insertAdjacentHTML('beforeend', popup({ chay: true, tin: T[1] }));
});
document.getElementById('mk-nhieu')?.addEventListener('click', () => {
  const man = document.querySelector('[data-khung="a"]');
  man.querySelector('.pu')?.remove();
  man.insertAdjacentHTML('beforeend', popup({ chay: true, nhieu: true }));
});
