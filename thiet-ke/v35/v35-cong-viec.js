/* v35 · CÔNG VIỆC (S4) — dựng trên khung v30 + v34 đã duyệt; chỉ đổi phần luật mới (luat-cong-viec.md):
   L19 / L19a / L10 đầu trang + lọc gọn (nửa màn: Tìm + Lọc · n) · L15 bỏ ⓘ, trợ giúp = nút ? đầu trang ·
   L21 Chưa hoàn thành (mặc định) · Đã hoàn thành · Tất cả · L20 hoàn thành tại chỗ (nền xanh nhạt + ✓, cuối đúng mục) ·
   L22 xong hơn 1 tuần → cụm cuối trang chia mục · L24 Lưu trữ gộp · L13 / L16 việc con: khối mô tả việc chính nổi + nút Quay lại việc chính ·
   L14 / L18 Tuyến chỉ ghi điều mới · L17 tiêu đề SOS · L05 menu ⋯ một kiểu · XM-2 mở lại 5 khung · Bàn giao xoá từng môn · N157 tối đa 3 PA ·
   L30 / L31 / L32 tuyến Chuyển lớp · Đổi GV · HV mới. Panel vi phạm ở vi-pham.html (bộ B). */

const MAC35 = { ttLoc: 'chua', locMo: false, cumMo: false, xong35: [], moLai: [], monBo: [], htMau: false, sosBo: [], sosXn: false, sosThem: false };
Object.assign(MAC_DINH, MAC35); Object.assign(S, MAC35);
const MOC7 = cong(HOM_NAY, -7);

/* ---------- dữ liệu thêm ---------- */
(() => {
  const goc = (id) => VIEC.find((x) => x.id === id);
  const X = (o) => ({ xong: 1, xongBoi: o.giu, ...o });
  NHOM.find((n) => n.id === 'hoso').muc.splice(1, 0, 'Đổi GV', 'HV mới');
  VIEC.push(
    /* XM-2 · 5 khung việc đã xong: phụ trách lúc xong (Hà / Mai) mở lại được dù HV nay do người khác phụ trách */
    X({ ...goc('x-k1'), id: 'x2-k1', hv: 'Tô Gia Hân', kn: 'Reading', ct: 'W3 NOV · MT1', han: '2026-11-25', ngayXong: '2026-11-24', giuNay: 'ninh', pa: [{ loai: 'Xếp tự học', qc: 1, moc: '1 tháng', tt: 'dang', kq: [] }] }),
    X({ ...goc('x-k3'), id: 'x2-k3', hv: 'Tô Gia Hân', kn: 'Listening', ct: 'Học Tutor · kỳ 1', han: '2026-11-20', ngayXong: '2026-11-19', giuNay: 'ninh', ky: 1,
      pa: [{ loai: 'Học Tutor', nd: 'Nghe đoạn nói nhanh, ghi chú theo khung.', moc: 'kỳ 1', day: 'Phạm Thanh Xuân', buoi: '4 / 8', tt: 'dang', kq: [['Kỳ 1', '19/11/2026', 'Tiến bộ một phần', 'Nghe đoạn nói nhanh khá hơn, còn sót số liệu.']] }] }),
    X({ ...goc('k9'), id: 'x2-mt', lop: 'MB FT 101', hv: 'Dương Minh Quân', giu: 'ha', giuNay: 'ninh', han: '2026-11-22', ngayXong: '2026-11-21',
      pa: [{ ...goc('k9').pa[0], kq: [['Kỳ 1', '10/11/2026', 'Tiến bộ một phần', 'Nắm thì hiện tại, còn nhầm quá khứ.'], ['Kỳ 2', '17/11/2026', 'Tiến bộ rõ', 'Làm đúng 8/10 bài câu điều kiện.'], ['Mini Test', '20/11/2026', '78 %', 'đạt mốc 70 %']] }] }),
    X({ ...goc('h1'), id: 'x2-bg', giu: 'ha', giuNay: 'ninh', han: '2026-11-28', ngayXong: '2026-11-27' }),
    X({ ...goc('h7'), id: 'x2-t1', hv: 'Lê Hoàng Sơn', ct: '21/11/2026 · Overall 6.0', giu: 'mai', giuNay: 'hoa', han: '2026-11-26', ngayXong: '2026-11-25' }),
    /* N157: Case có đủ 3 PA đang chạy */
    { ...goc('k7'), id: 'k7p', hv: 'Lê Hoàng Anh', sos: undefined, kn: 'Reading', ct: 'Tăng cường bài tập · kỳ 1', han: '2026-12-04',
      pa: [...goc('k7').pa, { loai: 'Điều chỉnh cách dạy', nd: 'Đọc lướt có hướng dẫn 10 phút đầu giờ.', moc: 'đến MT3', day: 'Trần Ngọc Hà', tt: 'dang', kq: [] }] },
    /* L30 · Chuyển lớp: việc chính (Head) + 3 việc con */
    { id: 's3-cl', ma: 'V1', n: 'hoso', m: 'Chuyển lớp', lop: 'MB FT 101', hv: 'Lê Minh Phúc', ten: '→ MB FT 102 · từ W2 DEC', ct: '', giu: 'vy', giao: 'vy', han: '2026-12-04', pn: 'tay', laCha: 1, s3: 'cl', tuyen: 's3cl' },
    { id: 's3-cl1', ma: 'V1', n: 'hoso', m: 'Chuyển lớp', lop: 'MB FT 101', hv: 'Lê Minh Phúc', ten: 'GV bàn giao', ct: '', giu: 'ha', giao: 'vy', han: '2026-12-04', pn: 'ban-giao', cha: 's3-cl', s3: 'cl', tuyen: 's3cl' },
    { id: 's3-cl2', ma: 'V1', n: 'hoso', m: 'Chuyển lớp', lop: 'MB FT 101', hv: 'Lê Minh Phúc', ten: 'BPXL cập nhật xếp lịch', ct: '', giu: 'trang', giao: 'vy', han: '2026-12-03', pn: 'tay', cha: 's3-cl', s3: 'cl', tuyen: 's3cl' },
    /* L31 · Đổi GV: 2 việc con, không có việc TVV */
    { id: 's3-dg', ma: 'V1', n: 'hoso', m: 'Đổi GV', lop: 'MB FT 104', hv: 'Reading', ten: 'Dương Ngọc Ánh → Lê Minh Khoa', ct: '', giu: 'vy', giao: 'vy', han: '2026-12-04', pn: 'tay', laCha: 1, s3: 'dg', tuyen: 's3dg' },
    { id: 's3-dg1', ma: 'V1', n: 'hoso', m: 'Đổi GV', lop: 'MB FT 104', hv: 'Reading', ten: 'GV bàn giao', ct: '', giu: 'anh', giao: 'vy', han: '2026-12-04', pn: 'tay', cha: 's3-dg', s3: 'dg', tuyen: 's3dg' },
    { id: 's3-dg2', ma: 'V1', n: 'hoso', m: 'Đổi GV', lop: 'MB FT 104', hv: 'Reading', ten: 'BPXL cập nhật xếp lịch', ct: '', giu: 'trang', giao: 'vy', han: '2026-12-03', pn: 'tay', cha: 's3-dg', s3: 'dg', tuyen: 's3dg' },
    /* L32 · HV mới: TVV thêm HV, chọn tạo tuyến · 2 việc con */
    { id: 's3-hv', ma: 'V1', n: 'hoso', m: 'HV mới', lop: 'MB FT 102', hv: 'Vũ Minh Thư', ten: 'bắt đầu W2 DEC', ct: '', giu: 'mai', giao: 'mai', han: '2026-12-04', pn: 'tay', laCha: 1, s3: 'hv', tuyen: 's3hv' },
    { id: 's3-hv1', ma: 'V1', n: 'hoso', m: 'HV mới', lop: 'MB FT 102', hv: 'Vũ Minh Thư', ten: 'GVCN nhận thông tin', ct: '', giu: 'ha', giao: 'mai', han: '2026-12-04', pn: 'tay', cha: 's3-hv', s3: 'hv', tuyen: 's3hv' },
    { id: 's3-hv2', ma: 'V1', n: 'hoso', m: 'HV mới', lop: 'MB FT 102', hv: 'Vũ Minh Thư', ten: 'BPXL nhận thông tin', ct: '', giu: 'trang', giao: 'mai', han: '2026-12-03', pn: 'tay', cha: 's3-hv', s3: 'hv', tuyen: 's3hv' },
    /* N160 · SOS vừa chốt: việc chính chỉ có bước GVCN "Chọn phối hợp" */
    { id: 'sos9', ma: 'N91', n: 'ythuc', m: 'Phối hợp SOS', lop: 'MB FT 101', hv: 'Đỗ Hải Yến', sos: 3, ct: 'W1 DEC · MT2', giu: 'ha', han: '2026-12-04', pn: 'sos-cha', laCha: 1, tuyen: 'sos9', n160: 1 },
    /* L24 · việc xong cũ (Lưu trữ) để thấy cách gộp */
    X({ id: 'l-y4', ma: 'Y1', n: 'ythuc', m: 'Vi phạm', viecTen: 'Xử lý', lop: 'MB FT 101', hv: 'Trần Bảo Long', bac: 'WL2', ct: '', giu: 'ha', han: '2026-09-26', pn: 'xu-ly', ngayXong: '2026-09-25' }),
    X({ id: 'l-y5', ma: 'Y1', n: 'ythuc', m: 'Vi phạm', viecTen: 'Xử lý', lop: 'MB FT 102', hv: 'Lê Quang Huy', bac: 'WL1', ct: '', giu: 'ha', han: '2026-10-09', pn: 'xu-ly', ngayXong: '2026-10-08' }),
    X({ id: 'l-s1', ma: 'N91', n: 'ythuc', m: 'Phối hợp SOS', lop: 'MB FT 101', hv: 'Trần Bảo Long', sos: 2, ct: 'W3 SEP · MT0', giu: 'ha', han: '2026-10-01', pn: 'sos-cha', laCha: 1, ngayXong: '2026-09-30' }),
    X({ id: 'l-s2', ma: 'N91', n: 'ythuc', m: 'Phối hợp SOS', lop: 'MB FT 101', hv: 'Trần Bảo Long', sos: 3, ct: 'W3 OCT · MT1', giu: 'ha', han: '2026-10-25', pn: 'sos-cha', laCha: 1, ngayXong: '2026-10-24' }),
    X({ id: 'l-k3', ma: 'K2', n: 'case', m: 'Mô tả Case', lop: 'MB FT 101', hv: 'Lê Hoàng Anh', kn: 'Reading', ct: 'W4 SEP · MT0', giu: 'ha', han: '2026-10-02', pn: 'case', buoc: 'mo-ta', ngayXong: '2026-10-01' }),
    X({ id: 'l-k4', ma: 'K7', n: 'case', m: 'Kết quả PA', lop: 'MB FT 101', hv: 'Lê Hoàng Anh', kn: 'Listening', ct: 'Học Tutor · kỳ 1', giu: 'ha', han: '2026-10-24', pn: 'case', buoc: 'ket-qua', ngayXong: '2026-10-23' }),
    X({ id: 'l-h2', ma: 'H7', n: 'hoso', m: 'Chuyển lớp', viecTen: 'Bàn giao', lop: 'MB FOU 21', hv: ['Đỗ Gia Huy', 'Lý Bảo Anh', 'Mai Thu Hà'], ct: '→ MB BE 02', giu: 'ha', han: '2026-09-29', pn: 'ban-giao', ngayXong: '2026-09-28' }),
    X({ id: 'l-h3', ma: 'H7', n: 'hoso', m: 'Chuyển lớp', viecTen: 'Bàn giao', lop: 'MB FOU 21', hv: 'Phạm Minh Đức', ct: '→ MB BE 02', giu: 'ha', han: '2026-10-14', pn: 'ban-giao', ngayXong: '2026-10-13' }),
    X({ id: 'l-h4', ma: 'H2', n: 'hoso', m: 'Chốt lộ trình', lop: 'MB FOU 21', hv: ['Đỗ Gia Huy', 'Lý Bảo Anh', 'Mai Thu Hà'], ct: '', giu: 'ha', han: '2026-09-25', pn: 'chot-lo-trinh', ngayXong: '2026-09-24' }),
    X({ id: 'l-v2', ma: 'V1', n: 'vanhanh', m: 'Khác', lop: 'MB FT 101', hv: 'In đề MT0', ten: 'In đề MT0', ct: '', giu: 'ha', han: '2026-09-15', pn: 'tay', giao: 'vy', ngayXong: '2026-09-14' }),
  );
  /* rà A c7 / e5: Đổi GV đã có tuyến riêng (L31) — bỏ hai dòng cũ nằm nhầm nhóm Chuyển lớp · bước BPXL của Chuyển lớp một tên theo L30 */
  ['h1c', 'y10b'].forEach((id) => { const i = VIEC.findIndex((x) => x.id === id); if (i >= 0) VIEC.splice(i, 1); });
  goc('y10a').viecTen = 'Cập nhật xếp lịch'; TUYEN.cl1.buoc[2][1] = 'BPXL cập nhật xếp lịch';
  Object.assign(TUYEN, {
    sos9: { loai: 'Phối hợp SOS', ten: 'SOS · Đỗ Hải Yến', lop: 'MB FT 101', hv: 'Đỗ Hải Yến', theo: ['vy', 'cx', 'mai'], buoc: [] },
    s3cl: { loai: 'Chuyển lớp', ten: 'Chuyển lớp · Lê Minh Phúc', lop: 'MB FT 101', hv: 'Lê Minh Phúc', theo: ['vy', 'binh', 'ha', 'mai', 'trang'], buoc: [
      ['xong', 'Head chuyển lớp', '→ MB FT 102 · cần bàn giao', 'vy', '30/11/2026'],
      ['dang', 'GV bàn giao', '', 'ha', '04/12/2026', '', 's3-cl1'],
      ['dang', 'BPXL cập nhật xếp lịch', '', 'trang', '03/12/2026', '', 's3-cl2'],
      ['cho', 'TVV báo HV', '', 'mai', ''], /* N78: việc TVV chỉ sinh khi BPXL xếp lịch xong */
    ] },
    s3dg: { loai: 'Đổi GV', ten: 'Đổi GV · MB FT 104 · Reading', lop: 'MB FT 104', hv: '', theo: ['vy', 'binh', 'anh', 'khoa', 'trang'], buoc: [
      ['xong', 'Head đổi GV', 'Reading · cần bàn giao', 'vy', '30/11/2026'],
      ['dang', 'GV bàn giao', '', 'anh', '04/12/2026', '', 's3-dg1'],
      ['dang', 'BPXL cập nhật xếp lịch', '', 'trang', '03/12/2026', '', 's3-dg2'],
    ] },
    s3hv: { loai: 'HV mới', ten: 'HV mới · Vũ Minh Thư', lop: 'MB FT 102', hv: 'Vũ Minh Thư', theo: ['vy', 'binh', 'ha', 'trang'], buoc: [
      ['xong', 'TVV thêm HV', 'MB FT 102 · W2 DEC', 'mai', '30/11/2026'],
      ['dang', 'GVCN nhận thông tin', '', 'ha', '04/12/2026', '', 's3-hv1'],
      ['dang', 'BPXL nhận thông tin', '', 'trang', '03/12/2026', '', 's3-hv2'],
    ] },
  });
})();

/* việc đã xong (cả việc xong trước phiên): bước Case hiện nội dung đã ghi, không hiện ô trống */
const thanCase0 = thanCase;
/* rà A d1: lý do chặn Hoàn thành Case nói đúng điều còn thiếu (PA chưa khép), không đòi lại mô tả đã ghi */
thanCase = function (v, hv, lo, daHv) {
  const h = thanCase0(v, hv, lo, daHv || !!v.xong); const con = paCua(v).filter((p) => p.tt === 'dang').length;
  return con ? h.replace(/<span class="dim">(cần mô tả và phương án trước|chưa có phương án chạy)<\/span>/, `<span class="dim">còn ${con} PA chưa khép</span>`) : h;
};

/* mô tả việc chính của tuyến S3: thông tin trình bày thành lưới (L30 · L31 · L32) */
const luoiTt = (ds) => `<dl class="s3-tt">${ds.map(([k, x]) => `<dt>${k}</dt><dd>${x}</dd>`).join('')}</dl>`;
const S3 = {
  cl: { tieu: 'Chuyển lớp · Lê Minh Phúc', mt: luoiTt([['HV', '<b>Lê Minh Phúc</b> · PIS3482'], ['Chuyển', 'MB FT 101 → <b>MB FT 102</b>'], ['Vào lớp mới', '<b>W2 DEC</b> · thứ Hai 07/12/2026'], ['Lý do', 'Trùng lịch học thêm tối thứ Tư'], ['GVCN mới', 'Nguyễn Khánh Vy']]) },
  dg: { tieu: 'Đổi GV · MB FT 104 · Reading', mt: luoiTt([['Lớp', '<b>MB FT 104</b> · 3 HV'], ['Môn', 'Reading'], ['GV', 'Dương Ngọc Ánh → <b>Lê Minh Khoa</b>'], ['Từ', '<b>W2 DEC</b> · thứ Hai 07/12/2026']]) },
  hv: { tieu: 'HV mới · Vũ Minh Thư', mt: luoiTt([['Họ tên', '<b>Vũ Minh Thư</b> · PIS3517'], ['Ngày sinh', '14/03/2010'], ['Phụ huynh', 'Vũ Thu Hằng (mẹ) · liên hệ qua Zalo'], ['Lớp', '<b>MB FT 102</b> · vào W2 DEC'], ['Đầu vào', '<b>Overall 4.5</b> · L 5.0 · R 4.5 · W 4.0 · S 4.5'], ['Target', '<b>6.5</b> · thi dự kiến 06/2027'], ['Ghi chú', 'Ngại nói trước lớp, cần khích lệ ở Speaking.']]) },
};
const tenChinh = (c) => (c.s3 ? S3[c.s3].tieu : tenViec(c));
const tay0 = PN.tay;
PN.tay = function (v) {
  if (!v.s3) return tay0(v);
  const c = S3[v.s3];
  if (v.laCha) return { tieu: c.tieu, ct: '', than: `<section class="vp-noi s3-noi" aria-label="Mô tả"><div class="vp-mt"><h4>Mô tả</h4></div><div class="vp-mt-nd">${c.mt}</div></section>` + KQ(v) + khoiTuyen(v.tuyen, v.id) };
  return { tieu: `${v.ten} · ${v.s3 === 'dg' ? 'MB FT 104' : mang(v)[0]}`, ct: '', than: vb('Mô tả việc con', '', !RO, 'Thêm mô tả') + KQ(v) + khoiTuyen(v.tuyen, v.id) };
};
/* rà A e2: việc con "GV bàn giao" của Chuyển lớp dùng khung Bàn giao (c7), một HV nên bỏ danh sách HV */
const bg35 = PN['ban-giao'];
PN['ban-giao'] = function (v) {
  if (!v.s3) return bg35(v);
  const r = bg35({ ...v, hv: Array(5).fill(v.hv) });
  const t = document.createElement('template'); t.innerHTML = r.than.replaceAll('MB BE 05', 'MB FT 102');
  const ds = t.content.querySelector('.ds-hv'); if (ds) ds.remove();
  const hai = t.content.querySelector('.hai-cot'); if (hai) hai.replaceWith(...hai.childNodes);
  return { ...r, tieu: `GV bàn giao · ${v.hv}`, ct: '', buoc: '', nut: 'Xác nhận bàn giao', than: t.innerHTML + khoiTuyen(v.tuyen, v.id) };
};
/* dòng việc con S3: ô Chi tiết ghi tên việc của mình (mục đã nói là Chuyển lớp / Đổi GV / HV mới) */
const dongViec34 = dongViec;
dongViec = function (v, ds, coPt, laCon) {
  let h = dongViec34(v, ds, coPt, laCon);
  if (v.s3 && v.cha) h = h.replace(/<span class="ct">[\s\S]*?<\/span>(?=<span class="(?:pt|hn))/, `<span class="ct">${v.ten}</span>`);
  if ((v.xong || XONG.has(v.id)) && !laCon) h = h.replace(/<span class="hn[^"]*">.*?<\/span><\/div>$/, `<span class="hn xn35"><svg class="ic" aria-hidden="true"><use href="#i-check"/></svg><span class="sr">Đã hoàn thành </span>${fmt(v.ngayXong || HOM_NAY)}</span></div>`);
  return h;
};

/* ---------- L21 · lọc trạng thái + L20 / L22 ---------- */
const xong7 = (v) => v.xong && !XONG.has(v.id) && !!v.ngayXong && v.ngayXong >= MOC7;
const daX = (v) => (v.xong || XONG.has(v.id) ? 1 : 0);
const thuTu35 = (a, b) => daX(a) - daX(b) || (daX(a) ? (b.ngayXong || '9').localeCompare(a.ngayXong || '9') : thuTu135(a, b));
const tapViec34 = tapViec;
tapViec = function (boNhom) {
  if (S.ttLoc === 'chua' || S.tt === 'rong') return tapViec34(boNhom).sort(thuTu35); /* L20: việc vừa xong xuống cuối mục */
  const hop = (v) => (S.ttLoc === 'da' ? xong7(v) || XONG.has(v.id) : !v.xong || XONG.has(v.id) || xong7(v));
  return bo139(VIEC.filter((v) => trongPhamVi(v) && hop(v) && khopLoc(v) && khopQ(v) && khopLop(v) && (boNhom || S.loc || v.n === nhomDang()))).sort(thuTu35);
};
const moCua = (nh) => bo139(VIEC.filter((v) => v.n === nh && trongPhamVi(v) && !v.xong && khopLoc(v) && khopQ(v) && khopLop(v))).filter((v) => !v.chaXong && !XONG.has(v.id)).length;
const demTab = moCua; /* rà A: số trên tab luôn là việc đang làm, không đổi nghĩa theo Trạng thái */

/* cụm "Hoàn thành hơn 1 tuần" cuối trang (thay phần "Đã hoàn thành" gập của v34) · ở Chưa hoàn thành: gợi ý việc xong khớp chữ tìm */
veDaXong = function (coPt) {
  const nh = nhomDang(); if (!nh || S.loc) return '';
  const tim = !!(S.q.trim() || S.lopLoc);
  if (S.ttLoc === 'chua') {
    if (!tim) return '';
    const n = daXongCua(nh).length; const cu = daXongCua(nh, true).length; /* rà A a4: nói đủ cả hai nơi còn việc khớp */
    return n || cu ? `<div class="dx-chan goi35">${n ? `<button type="button" class="dx-cu" data-a35="xem-xong">+ ${n} việc đã hoàn thành khớp · Xem</button>` : ''}${cu ? `<button type="button" class="dx-cu" data-a34="lt">Lưu trữ · ${cu} việc khớp<span class="mui" aria-hidden="true">›</span></button>` : ''}</div>` : '';
  }
  const ds = daXongCua(nh).filter((v) => v.ngayXong < MOC7); const cu = daXongCua(nh, true).length;
  const mo = S.ttLoc === 'da' || S.cumMo || !!S.q.trim();
  const chan = `<div class="dx-chan"><button type="button" class="dx-cu" data-a34="lt">${cu ? `<b>${cu}</b> việc cũ hơn` : 'Việc cũ hơn'} 30 ngày ở Lưu trữ<span class="mui" aria-hidden="true">›</span></button></div>`;
  const dau = `<div class="ds-dau phu-dau dx-dau"><button type="button" class="gap-nut" data-a35="cum" aria-expanded="${mo}" aria-label="Gập / mở Hoàn thành hơn 1 tuần">${chev('')}</button><h3>Hoàn thành hơn 1 tuần</h3>${mo ? `<span class="don"><b>${ds.length}</b> việc</span>` : ''}<span class="goi">8 – 30 ngày trước</span></div>`;
  if (!mo) return `<section class="ds dx cum35 gap" aria-label="Hoàn thành hơn 1 tuần">${dau}</section>`;
  let than;
  if (!ds.length) than = `<div class="dx-rong" role="status"><span>Không có việc hoàn thành 8 – 30 ngày trước${S.q.trim() ? ` khớp “${esc(S.q.trim())}”` : ''}.</span></div>`;
  else {
    const xem = ds.slice(0, S.dxTrang * TRANG_DX); const con = ds.length - xem.length;
    const muc = [...new Set(xem.map((v) => v.m))]; const thuTu = NHOM.flatMap((n) => n.muc); muc.sort((a, b) => thuTu.indexOf(a) - thuTu.indexOf(b));
    than = muc.map((m, i) => `<div class="dx-muc"><span class="t">${m}<b>${ds.filter((v) => v.m === m).length}</b></span>${i ? '' : '<span class="c">Hoàn thành</span>'}</div>${xem.filter((v) => v.m === m).map((v) => dongXong(v, coPt)).join('')}`).join('')
      + (con ? `<button type="button" class="nut nut-nho xem-them" data-a34="dx-them">Xem thêm ${Math.min(con, TRANG_DX)} / ${con} việc</button>` : '');
  }
  return `<section class="ds dx cum35" aria-label="Hoàn thành hơn 1 tuần">${dau}${than}${chan}</section>`;
};
const veDanhSach34 = veDanhSach;
veDanhSach = function () {
  const h = veDanhSach34();
  const t = document.createElement('template'); t.innerHTML = h;
  /* rà A a4: tab đang xem không có việc khớp → chỉ thẳng tab có việc (không bắt bỏ chữ đang tìm) */
  const r34 = t.content.querySelector('.rong34 .nut-hang');
  if (r34) {
    const kh = NHOM.filter((n) => n.id !== nhomDang() && moCua(n.id)); if (kh.length) r34.innerHTML = kh.map((n) => `<button type="button" class="nut" data-a35="sang" data-k="${n.id}">${moCua(n.id)} việc ở ${n.ten}<span class="mui" aria-hidden="true">›</span></button>`).join('');
    const goi = t.content.querySelector('.goi35'); if (goi) { r34.insertAdjacentHTML('afterend', `<span class="goi-rong">${goi.innerHTML}</span>`); goi.remove(); } /* việc đã xong / Lưu trữ khớp: ngay dưới, cùng cột giữa */
  }
  /* rà A a2: mục có cả việc xong (Tất cả / vừa xong) → đầu mục chỉ đếm việc chưa xong, ghi riêng số đã xong */
  t.content.querySelectorAll('section.ds:not(.dx)').forEach((sec) => {
    const don = sec.querySelector(':scope > .ds-dau .don'); const x = sec.querySelectorAll(':scope > .v .hn.xn35').length; if (!don || !x) return;
    const n = sec.querySelectorAll(':scope > .v').length - x; const q = sec.querySelectorAll(':scope > .v .hn.qua').length;
    while (don.nextSibling && (don.nextSibling.nodeType === 3 || don.nextSibling.nodeName === 'B')) don.nextSibling.remove(); /* bỏ "· n HV" (gồm cả HV việc đã xong) */
    don.innerHTML = `${n ? `<b>${n}</b> việc · ` : ''}<b>${x}</b> xong`; sec.querySelector(':scope > .ds-dau .qua-chu')?.remove();
    if (q) don.insertAdjacentHTML('afterend', `<span class="qua-chu">${q} quá hạn</span>`);
  });
  if (S.ttLoc !== 'da') return t.innerHTML;
  const cd = t.content.querySelector('.cot-dau > span:last-child'); if (cd) cd.textContent = 'Hoàn thành';
  const rong = t.content.querySelector('.het-viec');
  if (rong) rong.outerHTML = t.content.querySelector('.cum35 .v') ? '' : `<div class="het-viec">${ic('check')}<b>Chưa có việc hoàn thành trong 30 ngày</b><span>Việc cũ hơn ở Lưu trữ.</span></div>`;
  return t.innerHTML;
};
const veTabs34 = veTabs;
veTabs = function () {
  const t = document.createElement('template'); t.innerHTML = veTabs34();
  t.content.querySelectorAll('.tab[data-nhom]').forEach((b) => { const n = demTab(b.dataset.nhom); b.querySelector('.bd').textContent = n || ''; });
  return t.innerHTML;
};

/* ---------- L19 / L19a / L10 · L15: đầu trang + hàng lọc ---------- */
const TT_TEN = { chua: 'Chưa hoàn thành', da: 'Đã hoàn thành', tat: 'Tất cả' };
const doanTt = () => `<span class="doan tt35" role="group" aria-label="Trạng thái">${Object.entries(TT_TEN).map(([k, x]) => `<button type="button" class="${S.ttLoc === k ? 'on' : ''}" aria-pressed="${S.ttLoc === k}" data-a35="tt" data-k="${k}">${x}</button>`).join('')}</span>`;
troGiup35 = () => (S.trang === 'lt' ? `<li>Lưu trữ giữ việc hoàn thành trước ${fmt(MOC30)} (hơn 30 ngày), gộp theo cách bạn nhớ việc.</li>` : `<li><span class="khan-mau">Khẩn</span> nhãn đỏ ở cột hạn: việc khẩn cấp.</li><li><span class="xong-mau">✓</span> nền xanh nhạt: đã hoàn thành.</li><li><span class="nhap-mau"></span> vòng vàng nét đứt: có nháp.</li>
  <li>Việc xong hơn 1 tuần: cụm cuối trang. Hơn 30 ngày: Lưu trữ.</li>${S.pv === 'gv' && !S.nguoi ? '<li>Của GV: chỉ việc quá hạn, tới hạn trong 2 ngày hoặc Khẩn của mọi GV.</li>' : ''}${S.nguoi ? `<li>Đang xem đúng danh sách của ${ten(S.nguoi)}. Bạn làm theo quyền của bạn; nhật ký ghi tên bạn.</li>` : ''}`);
const demKhop = () => { const tt = S.ttLoc; S.ttLoc = 'chua'; const ds = tapViec(true); S.ttLoc = tt; return { mo: demDong(ds), qua: ds.filter(quaHan).length }; };
const soLoc = () => [S.pv !== VAI[S.vai].pv[0], !!S.nguoi, !!S.lopLoc, S.ttLoc !== 'chua', S.loc === 'khan'].filter(Boolean).length;
const veCongViec35 = veCongViec;
veCongViec = function (dt) {
  const h = veCongViec35(dt);
  const t = document.createElement('template'); t.innerHTML = h; const q = (s) => t.content.querySelector(s);
  if (S.trang === 'lt') { const o = q('[data-q34]'); if (o) o.setAttribute('placeholder', 'Tìm trong Lưu trữ…'); return t.innerHTML; }
  /* đầu trang: cả trang, chỉ việc đang làm (không tính việc đã xong) · có lọc khác mặc định → "Khớp:" và vẫn giữ quá hạn (rà A a7 / a8) */
  const dem = q('.dau-trang .dem');
  if (dem && S.ttLoc === 'da' && !S.q.trim() && !S.lopLoc) dem.innerHTML = `<b>${daXongCua(null).length}</b> việc đã hoàn thành · 30 ngày`;
  else if (dem) { const k = demKhop(); const loc = !!(soLoc() || S.q.trim()); dem.innerHTML = `${S.pv === 'gv' && !S.nguoi ? 'Việc gấp · ' : ''}${loc ? 'Khớp: ' : ''}<b>${k.mo}</b> ${loc ? '' : 'việc '}đang làm${k.qua ? ` · <span class="qua"><b>${k.qua}</b> quá hạn</span>` : ''}`; }
  const hang = q('.hang34'); if (!hang) return t.innerHTML;
  const gon = dt || !!(S.viec || S.td || S.tao) || S.kb === '1280';
  if (!gon) { const l = q('.cum-loc'); if (l) l.insertAdjacentHTML('beforeend', doanTt()); return t.innerHTML; }
  /* nửa màn / 1280 / 375: chỉ Tìm + Lọc · n; mọi bộ lọc khác vào hộp Lọc (cùng nút, cùng hành vi) */
  const lay = (s) => { const x = q(s); return x ? x.outerHTML : ''; };
  const n = soLoc(); const pv = lay('.cum-ai .doan'); const chon = lay('.bo-chon-o'); const khan = lay('.nut-chon[data-loc]'); const cn = lay('.cum-loc > .o-chon[data-a="menu-gia"]');
  const dong = (lb, x) => (x ? `<div class="loc35-dong"><span class="lb">${lb}</span><span class="gt">${x}</span></div>` : '');
  const hop = S.locMo ? `<div class="noi loc35" role="dialog" aria-label="Lọc việc">${dong('Phạm vi', pv)}${dong(S.vai === 'qt' ? 'Người' : /^l/.test(S.vai) ? 'Người trong đội' : 'GV', chon)}${dong('Lớp', lay('.bo-lop-o'))}${dong('Trạng thái', doanTt())}${dong('Khẩn', khan)}${dong('Chi nhánh', cn)}<div class="loc35-chan"><span class="dem35">${(() => { const k = demKhop(); return `<b>${k.mo}</b> việc khớp${k.qua ? ` · <span class="qua"><b>${k.qua}</b> quá hạn</span>` : ''}`; })()}</span>${n ? '<button type="button" class="nut nut-nho" data-a35="bo-loc">Bỏ lọc</button>' : ''}</div></div>` : '';
  hang.className = 'hang-dk hang34 hang35';
  hang.innerHTML = `${lay('.tim34')}<span class="loc35-o"><button type="button" class="o-chon loc35-nut ${n ? 'on' : ''}" data-a35="loc" aria-haspopup="dialog" aria-expanded="${S.locMo}">Lọc${n === 1 && S.ttLoc !== 'chua' ? `&nbsp;·&nbsp;<b>${TT_TEN[S.ttLoc]}</b>` : n ? `&nbsp;·&nbsp;<b>${n}</b>` : ''}</button>${hop}</span>`;
  return t.innerHTML;
};

/* ---------- L24 · Lưu trữ gộp: trong mỗi mục, gộp theo cách người dùng nhớ việc ---------- */
const GOP_LT = {
  cham: (v) => [(v.ct.match(/MT\d|Progress|Final|Checkpoint/) || ['Khác'])[0], ''],
  case: (v) => [mang(v)[0], v.kn || ''],
  ythuc: (v) => [mang(v)[0], v.m === 'Phối hợp SOS' ? (v.ct.match(/MT\d/) || [''])[0] : ''],
  hoso: (v) => [v.lop, ''],
  vanhanh: (v) => [`Tháng ${+v.ngayXong.slice(5, 7)}/${v.ngayXong.slice(0, 4)}`, ''],
};
const veLuuTru34 = veLuuTru;
veLuuTru = function (dt) {
  const h = veLuuTru34(dt);
  if (S.ltTt) return h;
  const dem = NHOM.map((n) => [n, daXongCua(n.id, true).length]);
  const nh = dem.some(([n, k]) => n.id === S.nhom && k) ? S.nhom : (dem.find(([, k]) => k) || dem[0])[0].id;
  const ds = daXongCua(nh, true); if (!ds.length) return h;
  const coPt = !S.nguoi && S.pv !== 'toi'; const gop = GOP_LT[nh];
  const muc = [...new Set(ds.map((v) => v.m))]; const thuTu = NHOM.flatMap((n) => n.muc); muc.sort((a, b) => thuTu.indexOf(a) - thuTu.indexOf(b));
  const than = `<div class="lg lg5 ${coPt ? 'co-pt' : ''}"><div class="cot-dau" aria-hidden="true"><span>Lớp</span><span>HV</span><span>Chi tiết</span>${coPt ? '<span>Phụ trách</span>' : ''}<span>Hoàn thành</span></div>`
    + muc.map((m) => {
      const vs = ds.filter((v) => v.m === m); const khoa = [...new Set(vs.map((v) => gop(v)[0]))];
      return `<section class="ds ds-lt" aria-label="${m}"><div class="ds-dau"><h3>${m}</h3><span class="don"><b>${vs.length}</b> việc</span></div>${khoa.map((k) => {
        const g = vs.filter((v) => gop(v)[0] === k).sort((a, b) => gop(a)[1].localeCompare(gop(b)[1], 'vi') || b.ngayXong.localeCompare(a.ngayXong));
        return `<div class="lt-nhom"><span class="t">${k}</span><span class="n"><b>${g.length}</b> việc</span></div>${g.map((v) => dongXong(v, coPt)).join('')}`;
      }).join('')}</section>`;
    }).join('') + '</div>';
  const i = h.indexOf('<div class="cvx" data-cuon="lt">');
  return h.slice(0, i) + `<div class="cvx" data-cuon="lt"><div class="trai kA">${than}</div></div></div>`;
};

/* ---------- panel: L15 · L13 / L16 · L14 / L18 · L17 · L05 · Khẩn · Bàn giao xoá môn · N157 · XM-2 mở lại ---------- */
const gonCt = (s) => s.replace(/^W\d [A-Z]{3} · MT\d · /, '').replace(/^(Trao đổi gia đình|Meeting CX \/ GĐCN|Phối hợp SOS|sau khi .*|xong khi .*)$/, '').replace(/^Vi phạm · /, '');
const noiCha = (c) => {
  const nd = c.pn === 'sos-cha' ? MO_TA_SOS(c) : c.s3 ? S3[c.s3].mt : MO_TA_TAY(c) || `<p>${tenViec(c)}${c.ct ? ' · ' + c.ct : ''}</p>`;
  return `<section class="vp-noi noi-cha" aria-label="Mô tả việc chính"><div class="vp-mt"><h4>Mô tả việc chính</h4><span class="ten-cha">${tenChinh(c)}</span></div><div class="vp-mt-nd vb-nd">${nd}</div></section>`;
};
const khungPanel35a = khungPanel;
khungPanel = function () {
  const v = !S.tao && !S.td && S.viec && VIEC.find((x) => x.id === S.viec);
  let h = khungPanel35a();
  if (!v) return h.replace(/<button type="button" class="nut-i"[\s\S]*?<\/button>/g, '');
  const t = document.createElement('template'); t.innerHTML = h; const q = (s) => t.content.querySelector(s); const qa = (s) => t.content.querySelectorAll(s);
  qa('.nut-i').forEach((x) => x.remove()); /* L15 */
  /* L14 / L18: Tuyến chỉ ghi điều mới — bỏ tên tuyến lặp và câu điều kiện; chi tiết bấm ˅ */
  qa('.tn .ten-tn').forEach((x) => x.remove());
  qa('.tn .tb-ct').forEach((x) => { x.textContent = gonCt(x.textContent); });
  qa('.tn .tb-phu2').forEach((x) => { const li = x.closest('.tb'); x.textContent = [$('.tb-ng', li)?.textContent, $('.tb-ct', li)?.textContent].filter(Boolean).join(' · '); }); /* dòng phụ ở 375 cùng gọn */
  const c = v.cha && VIEC.find((x) => x.id === v.cha);
  if (c) { /* L13 + L16: mọi việc con */
    qa('details[data-nho="mtc"]').forEach((x) => x.remove());
    const than = q('.pn-than'); if (than) than.insertAdjacentHTML('afterbegin', noiCha(c));
    const nav = q('nav.duong-cha'); if (nav) nav.outerHTML = `<button type="button" class="nut nut-nho quay-cha" data-mo="${c.id}">${ic('lui')}Quay lại việc chính</button>`;
    const lui = q('.pn-dau .quay'); if (lui) { lui.dataset.mo = c.id; lui.removeAttribute('data-a'); lui.setAttribute('aria-label', 'Quay lại việc chính'); lui.insertAdjacentHTML('beforeend', '<span class="quay-chu" aria-hidden="true">Việc chính</span>'); }
    qa('.hang-con34, .vc-them[data-a="them-con"]').forEach((x) => x.remove());
  }
  if (v.pn === 'sos-cha') { /* L17 */
    const mt = (v.ct.match(/MT\d/) || [''])[0]; const h2 = q('.pn-dau h2'); const a = h2 && h2.querySelector('a');
    if (h2 && a) { h2.innerHTML = `<span class="chip sos${v.sos} sos35">SOS ${v.sos}</span>${mt ? `${mt} – ` : ''}${a.outerHTML}`; q('.pn').setAttribute('aria-label', `SOS ${v.sos} · ${mt} – ${mang(v)[0]}`); }
    qa('.pn-dau .meta > span').forEach((x) => { if (x.textContent === v.ct) x.textContent = v.ct.replace(/ · MT\d$/, ''); });
    if (v.n160 && !S.sosXn) qa('.hang-con34, .vc-them[data-a="them-con"]').forEach((x) => x.remove()); /* N160: việc con chỉ có sau Xác nhận */
  }
  /* Khẩn cùng chỗ ở mọi việc (có cả Mini Test) — người giao / quản lý bật */
  const han = q('.kgv .c-han .gt');
  if (han && !q('.c-han .nut-khan') && !v.xong && v.n !== 'cham' && !RO && (v.giao === toi() || S.ql)) han.insertAdjacentHTML('beforeend', `<button type="button" class="nut-khan" aria-pressed="${!!v.khan}" data-a="khan">${khanIc()}Khẩn cấp</button>`);
  /* N157: tối đa 3 PA đang chạy */
  if (v.pa) {
    const dang = v.pa.filter((p) => p.tt === 'dang').length; const nut = q('.vc-them[data-t^="Mở form Thêm PA"]');
    if (nut && dang >= 3) nut.outerHTML = `<span class="pa-du"><button type="button" class="nut nut-ma nut-nho vc-them" disabled aria-describedby="pa-du">${ic('plus')}Thêm PA</button><span id="pa-du" class="goi">Đủ 3 PA đang chạy · khép một PA để thêm</span></span>`;
    else if (nut) nut.insertAdjacentHTML('afterend', `<span class="pa-dem">${dang} / 3 PA đang chạy</span>`);
  }
  /* Bàn giao: xoá riêng từng môn (Hoàn tác) */
  const mon = q('.mon-bg');
  if (mon && !RO && !v.xong) {
    mon.classList.add('co-xoa');
    [...mon.children].forEach((d) => { const m = d.firstElementChild.textContent; if (S.monBo.includes(m)) return d.remove(); d.insertAdjacentHTML('beforeend', `<span class="xoa-mon"><button type="button" class="vuong" data-a35="xoa-mon" data-k="${m}" aria-label="Xoá môn ${m} khỏi bàn giao">${ic('x')}</button></span>`); });
  }
  /* rà A b1: việc vừa Hoàn thành → bước của nó trong Tuyến sang ✓ + ngày xong, đầu Tuyến đếm lại */
  if (XONG.has(v.id) || v.xong) {
    const li = q('.tn .tb.dang[aria-current="step"]');
    if (li) {
      li.className = li.className.replace('dang', 'xong'); li.removeAttribute('aria-current');
      li.querySelector('.tb-dau').innerHTML = '<svg><use href="#i-check"/></svg>';
      const sr = li.querySelector('.tb-ten .sr'); if (sr) sr.textContent = 'Đã xong: ';
      const ng = li.querySelector('.tb-ngay'); if (ng) { ng.className = 'tb-ngay'; ng.textContent = fmt(v.ngayXong || HOM_NAY); }
      const tien = q('.tn .tien'); const con = qa('.tn .tb.dang').length; if (tien) tien.innerHTML = con ? `<b>${con}</b> bước đang làm` : `Xong ${fmt(v.ngayXong || HOM_NAY)}`;
    }
  }
  /* XM-2: 5 khung không có nút Hoàn thành → "Mở lại" ở hàng Hoàn thành */
  const tin = q('.ht-tin');
  if (tin && v.xong && !VIEC_HT.test(v.pn) && suaDuoc(v)) tin.insertAdjacentHTML('beforeend', `<button type="button" class="nut nut-nho mo-lai35" data-a35="mo-lai">Mở lại</button>`);
  /* L05: ⋯ cùng chỗ, cùng mục ở mọi loại việc */
  const goc = q('.pn-dau .goc');
  if (goc && !q('.goc [data-a="menu-viec"]')) goc.insertAdjacentHTML('afterbegin', `<button type="button" class="vuong" data-a="menu-viec" aria-haspopup="menu" aria-expanded="false" aria-label="Thao tác khác">${ic('them')}</button>`);
  const quyen = !RO && (v.giao === toi() || v.giu === toi() || S.ql);
  MENU_VIEC = MENU_VIEC.filter(([x]) => !/^(Bỏ việc|Xoá việc|Sửa nội dung|Lịch sử)$/.test(x))
    .concat(quyen ? [['Sửa nội dung', 'toast', 'Mở hộp Sửa nội dung · tên, mô tả, lớp / HV'], ['Xoá việc', 'xoa35']] : [], [['Lịch sử', 'ls35']]);
  return t.innerHTML;
};

/* ---------- N160 · SOS: GVCN chọn phối hợp → Xác nhận sinh việc con ---------- */
const PA_SOS = [
  { k: 'hv', ten: 'Trao đổi ngắn với HV', ai: 'GVCN · Trần Ngọc Hà', buoc: [['GVCN trao đổi ngắn với HV', 'ha']] },
  { k: 'ph', ten: 'Trao đổi với PH', ai: 'TVV · Phan Mai', buoc: [['TVV trao đổi với PH', 'mai']] },
  { k: 'hop', ten: 'Meeting CX / GĐCN', ai: 'BPXL xếp lịch họp → CX ghi kết quả', buoc: [['BPXL xếp lịch họp', 'trang'], ['CX ghi kết quả họp', 'binh']] },
];
const sosChon = () => PA_SOS.filter((p) => !S.sosBo.includes(p.k));
const tuyenSos9 = () => {
  const xn = S.sosXn; const han = '04/12/2026';
  TUYEN.sos9.buoc = [
    ['xong', 'Lên SOS 3', 'W1 DEC · MT2 · Overall 4.5', 'máy', '30/11/2026', '', '', [['Điểm', 'Overall 4.5 · kỳ vọng MT2 5.5 · Target 6.5'], ['Thiếu', 'Reading −1.5 · Writing −1.0']]],
    [xn ? 'xong' : 'dang', 'GVCN chọn phối hợp', xn ? `${sosChon().length} phối hợp` : '', 'ha', xn ? fmt(HOM_NAY) : han, '', 'sos9'],
    ...PA_SOS.flatMap((p) => { const co = !S.sosBo.includes(p.k); if (xn && !co) return []; /* đã xác nhận: phương án bỏ không hiện */
      return p.buoc.map(([t, ng], i) => [!co ? 'bo' : xn && i === 0 ? 'dang' : 'cho', t, '', ng, xn && i === 0 ? han : '']); }),
  ];
};
const khoiChonSos = (v) => {
  const ds = sosChon(); const nViec = ds.reduce((n, p) => n + 1, 0);
  if (S.sosXn) {
    const bo = PA_SOS.filter((p) => S.sosBo.includes(p.k));
    return `<section class="sos-chon da" aria-label="Phối hợp đã chọn"><div class="sc-dau"><h4>Phối hợp</h4><span class="sc-dem">${ds.length ? `<b>${ds.length}</b> phương án` : 'Không phối hợp'}</span></div>${ds.map((p) => `<div class="sc-dong"><span class="sc-dau-o">${ic('check')}</span><span class="sc-ten"><b>${p.ten}</b><span>${p.ai}</span></span></div>`).join('')}
      ${!RO && bo.length ? (S.sosThem ? `<div class="sc-them">${bo.map((p) => `<div class="sc-dong bo"><span class="sc-dau-o"></span><span class="sc-ten"><b>${p.ten}</b><span>${p.ai}</span></span><button type="button" class="nut nut-nho" data-a35="sos-them" data-k="${p.k}">Thêm</button></div>`).join('')}</div>` : `<button type="button" class="nut nut-ma nut-nho vc-them" data-a35="sos-mo-them" aria-expanded="false">${ic('plus')}Thêm phương án</button>`) : ''}</section>`;
  }
  const dong = (p) => { const co = !S.sosBo.includes(p.k);
    return RO ? `<div class="sc-dong ${co ? '' : 'bo'}"><span class="sc-dau-o">${co ? ic('check') : ''}</span><span class="sc-ten"><b>${p.ten}</b><span>${p.ai}</span></span><span class="sc-viec">${co ? `${p.buoc.length} việc` : 'bỏ'}</span></div>`
      : `<label class="sc-dong ${co ? '' : 'bo'}"><input type="checkbox" class="tick" ${co ? 'checked' : ''} data-a35="sos-tick" data-k="${p.k}"><span class="sc-ten"><b>${p.ten}</b><span>${p.ai}</span></span><span class="sc-viec">${co ? `${p.buoc.length} việc` : 'bỏ'}</span></label>`; };
  const nut = RO ? `<span class="luu">GVCN chưa xác nhận phối hợp</span>` : ds.length
    ? `<button type="button" class="nut nut-chinh" data-a35="sos-xn">Xác nhận · tạo ${ds.length} việc con</button>`
    : `<button type="button" class="nut nut-chinh" data-a35="sos-xn">Xác nhận · không phối hợp</button><span class="dim">xác nhận là xong việc SOS này</span>`;
  return `<section class="sos-chon" aria-label="Chọn phối hợp"><div class="sc-dau"><h4>Chọn phối hợp</h4><span class="sc-dem"><b>${ds.length}</b> / ${PA_SOS.length}</span></div>${PA_SOS.map(dong).join('')}<div class="hang-nut">${nut}</div></section>`;
};
const sosCha35 = PN['sos-cha'];
PN['sos-cha'] = function (v) {
  if (!v.n160) return sosCha35(v);
  tuyenSos9();
  const mt = `<p><b>${mang(v)[0]}</b> lên <b>SOS ${v.sos}</b> sau <b>MT2 · W1&nbsp;DEC</b>.</p><ul><li>Overall <b>4.5:</b> Reading <b>−1.5</b> · Writing <b>−1.0</b> · Listening, Speaking đạt kỳ vọng</li><li>Kỳ vọng tiếp theo: MT3 · W1&nbsp;JAN · <b>5.5</b> · Target <b>6.5</b></li></ul>`;
  return { ...sosCha35(v), than: vb('Mô tả việc chính', mt, !RO) + khoiChonSos(v) + (S.sosXn ? KQ(v) : '') + khoiTuyen(v.tuyen, v.id).replaceAll('<span class="sr">undefined: </span>', '<span class="sr">Đã bỏ: </span>') };
};

/* rà A (P0 d1 – d6): việc đã xong và việc mở lại giữ đúng nội dung đã ghi — ô có sẵn chữ cũ, không trống.
   Mở lại: kết quả cuối rời danh sách kết quả, vào lại ô để sửa. */
const dien = (r, s, gt) => { const o = r.querySelector(s); if (!o) return; if (o.tagName === 'TEXTAREA') o.textContent = gt; else o.setAttribute('value', gt); const d = o.closest('.truong')?.querySelector('.dem-kt'); if (d) d.textContent = d.textContent.replace(/^\d+/, gt.length); };
const bat = (r, s, i) => { const g = r.querySelector(s); if (g) [...g.children].forEach((b, j) => { b.classList.toggle('on', j === i); b.setAttribute('aria-pressed', j === i); }); };
const boKqCuoi = (r, mo) => { if (mo) r.querySelector('.kq-ds li:last-child')?.remove(); };
const DA_GHI = {
  'x2-k1': (r) => { bat(r, '.chon-hang', 1); dien(r, 'textarea[data-nhap="mt"]', MT_CASE.Reading); },
  'x2-k3': (r, mo) => { boKqCuoi(r, mo); bat(r, '.pa-form [data-doan]', 1); dien(r, '.pa-form textarea[data-nhap="nx"]', 'Nghe đoạn nói nhanh khá hơn, còn sót số liệu.'); },
  'x2-mt': (r, mo) => { boKqCuoi(r, mo); dien(r, '.pa-form input[aria-label="0–100"]', '78'); dien(r, '.pa-form .ngay input', '20/11/2026'); },
  'x2-bg': (r, mo) => {
    dien(r, 'textarea[data-nhap="nx"]', 'HV chăm, ngại nói trước lớp. Mẹ theo sát, liên hệ qua Zalo.');
    if (!mo) r.querySelectorAll('.ds-hv [data-a="chon-hv"]').forEach((b) => { b.querySelectorAll('span, svg').forEach((x) => x.remove()); b.insertAdjacentHTML('beforeend', dauTt(['x', '✓'])); });
  },
  'x2-t1': (r) => { bat(r, '[data-doan]', 1); dien(r, 'textarea[data-nhap="gc"]', 'PH muốn học tiếp lên 7.0, giữ lớp tối thứ Ba.'); },
};
const khungPanel35b = khungPanel;
khungPanel = function () {
  const v = !S.tao && !S.td && S.viec && VIEC.find((x) => x.id === S.viec); const mo = !!v && S.moLai.includes(v.id);
  if (v && v.n160 && !S.sosXn) { const t = document.createElement('template'); t.innerHTML = khungPanel35b(); const c = t.content.querySelector('.cum-ht'); if (c) { c.closest('.kgv').classList.remove('co-ht'); c.remove(); } return t.innerHTML; } /* N160: chưa chọn phối hợp thì chưa có Hoàn thành */
  if (!v || !DA_GHI[v.id] || !(v.xong || mo)) return khungPanel35b();
  const t = document.createElement('template'); t.innerHTML = khungPanel35b(); DA_GHI[v.id](t.content, mo); return t.innerHTML;
};

/* ---------- trạng thái phụ: việc vừa xong trong phiên (L20) · việc mở lại (XM-2) ---------- */
const DA_THEM = new Set(); const MO_LAI_GOC = {};
const ve35a = ve;
ve = function () {
  DA_THEM.forEach((id) => { if (!S.xong35.includes(id)) { XONG.delete(id); DA_THEM.delete(id); } });
  S.xong35.forEach((id) => { if (!XONG.has(id)) { XONG.add(id); DA_THEM.add(id); } });
  if (S.htMau && !HT) { const v = VIEC.find((x) => x.id === S.viec); S.htMau = false; HT = { chu: `✓ Hoàn thành · ${tenViec(v)}`, nut: 'Hoàn tác', lam: () => day({ xong35: [] }, true) }; } /* ảnh b1: thông báo ngay sau khi bấm */
  Object.keys(MO_LAI_GOC).forEach((id) => { if (!S.moLai.includes(id)) { Object.assign(VIEC.find((x) => x.id === id), MO_LAI_GOC[id]); delete MO_LAI_GOC[id]; } });
  S.moLai.forEach((id) => { const v = VIEC.find((x) => x.id === id); if (v && !MO_LAI_GOC[id]) { MO_LAI_GOC[id] = { xong: v.xong, ngayXong: v.ngayXong, giuNay: v.giuNay, _theo: v._theo }; const th = theoCua(v); Object.assign(v, { xong: 0, ngayXong: undefined, giuNay: undefined, _theo: v.giuNay && !th.includes(v.giuNay) ? [...th, v.giuNay] : th }); } }); /* XM-A1: phụ trách nay tự vào Theo dõi */
  ve35a();
};

/* ---------- bấm (chạy TRƯỚC lõi v30) ---------- */
document.addEventListener('click', (e) => {
  const m = e.target.closest('#noi [data-a="xoa35"], #noi [data-a="ls35"]');
  if (m) {
    e.stopPropagation(); e.preventDefault(); const n = $('#noi'); if (n) n.remove();
    const v = VIEC.find((x) => x.id === S.viec);
    if (m.dataset.a === 'ls35') { const d = $('.pn details[data-nho^="ct"]'); if (d) { d.open = true; d.scrollIntoView({ block: 'nearest' }); $('summary', d).focus(); } return; }
    return baoToast(`Đã xoá việc · ${tenViec(v)}${v.lop ? ' · ' + v.lop : ''}`, 'Hoàn tác', () => {});
  }
  const b = e.target.closest('[data-a35]');
  if (!b) {
    if (S.locMo && !e.target.closest('.loc35-o')) { S.locMo = false; ve(); }
    return;
  }
  e.stopPropagation(); e.preventDefault();
  const k = b.dataset.k;
  ({
    tt: () => day({ ttLoc: k, dxTrang: 1 }, true),
    sang: () => day({ nhom: k, dxTrang: 1 }, true),
    'sos-tick': () => day({ sosBo: S.sosBo.includes(k) ? S.sosBo.filter((x) => x !== k) : [...S.sosBo, k] }, true),
    'sos-mo-them': () => day({ sosThem: true }, true),
    'sos-them': () => { const p = PA_SOS.find((x) => x.k === k); day({ sosBo: S.sosBo.filter((x) => x !== k), sosThem: false }, true); baoToast(`Đã thêm ${p.ten} · tạo ${p.buoc.length > 1 ? 'việc ' + p.buoc[0][0] : 'việc con'}`, 'Hoàn tác', () => day({ sosBo: [...S.sosBo, k] }, true)); },
    'sos-xn': () => {
      const n = sosChon().length;
      if (!n) { day({ sosXn: true, xong35: [...S.xong35, S.viec] }, true); return baoToast('✓ Không phối hợp · đã xong việc SOS', 'Hoàn tác', () => day({ sosXn: false, xong35: S.xong35.filter((x) => x !== 'sos9') }, true)); }
      day({ sosXn: true }, true); baoToast(`✓ Đã tạo ${n} việc con · ${sosChon().map((p) => p.ten).join(' · ')}`, 'Hoàn tác', () => day({ sosXn: false }, true));
    },
    'xem-xong': () => day({ ttLoc: 'tat', dxTrang: 1 }, true),
    cum: () => day({ cumMo: !S.cumMo, dxTrang: 1 }, true),
    loc: () => { S.locMo = !S.locMo; S.troGiup = false; ve(); },
    'bo-loc': () => day({ pv: VAI[S.vai].pv[0], nguoi: null, lopLoc: null, ttLoc: 'chua', loc: null, locMo: false }),
    'xoa-mon': () => { day({ monBo: [...S.monBo, k] }, true); baoToast(`Đã xoá môn ${k} khỏi bàn giao`, 'Hoàn tác', () => day({ monBo: S.monBo.filter((x) => x !== k) }, true)); },
    'mo-lai': () => { const v = VIEC.find((x) => x.id === S.viec); const nay = v.giuNay; day({ moLai: [...S.moLai, v.id] }, true); baoToast(`Đã mở lại · ${tenViec(v)} · ${mang(v)[0]} · về danh sách đang làm của bạn${nay ? ` · ${ten(nay)} vào Theo dõi` : ''}`, 'Hoàn tác', () => day({ moLai: S.moLai.filter((x) => x !== v.id) }, true)); },
  })[b.dataset.a35]();
}, true);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && S.locMo) { S.locMo = false; ve(); } });
/* Hoàn thành tại chỗ (L20): panel giữ mở; dòng ở lại cuối mục — kể cả khi đang lọc Chưa hoàn thành, tới khi đổi bộ lọc */
const hanhDong35 = hanhDong;
hanhDong = function (a, b, e) {
  const id = S.viec; const truoc = id && XONG.has(id);
  hanhDong35(a, b, e);
  if (a === 'ht' && id && !truoc && XONG.has(id) && !S.xong35.includes(id)) { S.xong35 = [...S.xong35, id]; DA_THEM.add(id); }
  if (a === 'ht' && id && truoc && !XONG.has(id)) { S.xong35 = S.xong35.filter((x) => x !== id); DA_THEM.delete(id); }
};
