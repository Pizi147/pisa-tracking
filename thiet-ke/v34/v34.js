/* v34 · Công việc — tra cứu: bộ chọn người (N141) + Đã hoàn thành cuối mỗi nhóm, tìm / lọc lớp / ngày (N142).
   Chạy SAU ../v30/v30.js: dùng lại khung danh sách, panel, Tuyến, toast; chỉ thay đầu trang + thanh lọc + danh sách + thêm phần việc đã xong.
   Trạng thái thêm: nguoi (đang xem việc của ai) · q (tìm) · lopLoc · dxMo (nhóm đang mở Đã hoàn thành) · tu / den (ngày hoàn thành) · dxTrang · dxTt (tai | loi). */
const TRANG_DX = 6; /* mockup: 6 dòng một lượt (máy chủ: 20) */
const MAC34 = { nguoi: null, q: '', lopLoc: null, chonNg: false, chonLop: false, tqNg: '', dxMo: [], tu: null, den: null, dxTrang: 1, dxTt: null, mau: 'toi', ltTrang: 1, ltTt: null };
Object.assign(MAC_DINH, MAC34); Object.assign(S, MAC34);

/* ---------- người + vai thêm ---------- */
Object.assign(NG, {
  qt:    { ten: 'Phạm Quốc Huy',   vai: 'Quản trị hệ thống' },
  hoa:   { ten: 'Đinh Thu Hoà',    vai: 'TVV' },
  hang:  { ten: 'Mai Thu Hằng',    vai: 'Lead BPXL' },
  phong: { ten: 'Trịnh Văn Phong', vai: 'BPXL' },
  lan:   { ten: 'Đỗ Thu Lan',      vai: 'GVBM', ghi: 'GV Grammar MB BE 03' },
});
NG.khoa.ghi = 'GV Writing MB FT 101'; NG.hth.ghi = 'GV Speaking'; NG.mai.ghi = 'TVV MB FT 101 · 102'; NG.trang.ghi = 'BPXL Monbay';
Object.assign(VAI, {
  qt:   { nguoi: 'qt',   nhan: 'QT hệ thống', pv: ['toi', 'gv', 'tat'], tao: '+ Giao việc', ql: true, duyet: true },
  ltvv: { nguoi: 'tung', nhan: 'Lead TVV',    pv: ['toi'] },
  lbp:  { nguoi: 'hang', nhan: 'Lead BPXL',   pv: ['toi'] },
});
/* ai được chọn xem (máy chủ kiểm lại cả khi gõ thẳng ?nguoi=): Head / GĐCN — GV trong phạm vi · QT — mọi nhân sự · Lead — đội mình */
const GV_CN = ['ha', 'khoa', 'hth', 'ninh', 'lan'];
const DS_NG = {
  head: [['GV', GV_CN]],
  gdcn: [['GV', GV_CN], ['Head', ['vy']]],
  qt:   [['GV', GV_CN], ['TVV', ['mai', 'hoa', 'tung']], ['BPXL', ['trang', 'phong', 'hang']], ['Quản lý', ['vy', 'binh', 'tam']]],
  ltvv: [['Đội TVV', ['mai', 'hoa']]],
  lbp:  [['Đội BPXL', ['trang', 'phong']]],
};
const NHAN_CHON = { head: 'Chọn GV', gdcn: 'Chọn GV', qt: 'Chọn người', ltvv: 'Chọn TVV', lbp: 'Chọn BPXL' };
const xemDuoc = (k) => (DS_NG[S.vai] || []).some(([, ds]) => ds.includes(k));

/* ---------- dữ liệu: việc đã hoàn thành (ngayXong · xongBoi · kqLuu · sua = sửa sau khi xong) ---------- */
(() => {
  const X = (o) => ({ xong: 1, ...o });
  VIEC.push(
    /* Trần Ngọc Hà (GVCN MB FT 101) */
    X({ id: 'x-c1', ma: 'C1', n: 'cham', m: 'Mock Test', lop: 'MB FT 101', hv: ['Nguyễn Minh An', 'Trần Bảo Long', 'Phạm Gia Hân', 'Lê Hoàng Anh', 'Ngô Bảo Châu', 'Lê Minh Phúc'], sl: 12, ct: 'W3 NOV · MT1 · L R', giu: 'ha', han: '2026-11-20', pn: 'luoi', ngayXong: '2026-11-19' }),
    X({ id: 'x-c2', ma: 'C5', n: 'cham', m: 'Speaking', lop: 'MB FT 102', hv: ['Bùi Khánh Linh', 'Lê Hoàng Sơn', 'Lê Quang Huy'], sl: 3, ct: 'W3 NOV · MT1 · S', giu: 'ha', han: '2026-11-21', pn: 'luoi', ngayXong: '2026-11-22' }),
    X({ id: 'x-c3', ma: 'C1', n: 'cham', m: 'Mock Test', lop: 'MB FT 102', hv: ['Bùi Khánh Linh', 'Lê Hoàng Sơn', 'Lê Quang Huy', 'Lê Minh Khang'], sl: 4, ct: 'W4 OCT · MT1 · R', giu: 'ha', han: '2026-10-30', pn: 'luoi', ngayXong: '2026-10-28' }),
    X({ id: 'x-k1', ma: 'K2', n: 'case', m: 'Mô tả Case', lop: 'MB FT 101', hv: 'Trần Bảo Long', kn: 'Reading', ct: 'W3 NOV · MT1', giu: 'ha', han: '2026-11-24', pn: 'case', buoc: 'mo-ta', ngayXong: '2026-11-23' }),
    X({ id: 'x-k2', ma: 'K4', n: 'case', m: 'Phương án', lop: 'MB FT 101', hv: 'Lê Hoàng Anh', kn: 'Listening', ct: 'W2 NOV · MT1', viecTen: 'Xác nhận PA', giu: 'ha', han: '2026-11-13', pn: 'case', buoc: 'xn-pa', ngayXong: '2026-11-12' }),
    X({ id: 'x-k3', ma: 'K7', n: 'case', m: 'Kết quả PA', lop: 'MB FT 101', hv: 'Ngô Bảo Châu', kn: 'Writing', ct: 'Tăng cường bài tập · kỳ 1', giu: 'ha', han: '2026-11-06', pn: 'case', buoc: 'ket-qua', ngayXong: '2026-11-05' }),
    X({ id: 'x-sos', ma: 'N91', n: 'ythuc', m: 'Phối hợp SOS', lop: 'MB FT 101', hv: 'Phạm Gia Hân', sos: 2, ct: 'W3 NOV · MT1', giu: 'ha', han: '2026-11-27', pn: 'sos-cha', laCha: 1, tuyen: 'xsos', ngayXong: '2026-11-25',
      kqLuu: '<p>Đã trao đổi với HV và PH. HV nhận thiếu bài Writing, hẹn nộp bù 2 bài / tuần tới MT2.</p>' }),
    X({ id: 'x-sos-a', ma: 'B4', n: 'ythuc', m: 'Trao đổi với PH', lop: 'MB FT 101', hv: 'Phạm Gia Hân', sos: 2, ct: 'Phối hợp SOS', giu: 'mai', han: '2026-11-26', pn: 'bao-ph', cha: 'x-sos', tuyen: 'xsos', bph: 1, giao: 'ha', ngayXong: '2026-11-24', kqLuu: '<p>PH đã nắm, sẽ nhắc HV làm bài buổi tối.</p>' }),
    { id: 'x-sos-b', ma: 'M2', n: 'ythuc', m: 'Phối hợp SOS', viecTen: 'Xếp lịch họp', lop: 'MB FT 101', hv: 'Phạm Gia Hân', sos: 2, ct: '', giu: 'trang', han: '2026-12-03', pn: 'xep-lich', cha: 'x-sos', tuyen: 'xsos' },
    X({ id: 'x-y1', ma: 'Y2', n: 'ythuc', m: 'Vi phạm', viecTen: 'Thực hiện xử lý', lop: 'MB FT 101', hv: 'Lê Hoàng Anh', bac: 'WL 1', ct: '', giu: 'ha', han: '2026-11-19', pn: 'da-thuc-hien', giao: 'vy', ngayXong: '2026-11-18',
      kqLuu: '<p>Đã nhắc HV trước lớp. HV nộp bù 2 bài, cam kết nộp đúng hạn.</p>',
      sua: { ngay: '2026-11-26', ai: 'vy', truoc: 'Đã nhắc HV trước lớp.', sau: 'Đã nhắc HV trước lớp. HV nộp bù 2 bài, cam kết nộp đúng hạn.', truong: 'Ghi chú' } }),
    X({ id: 'x-y2', ma: 'Y5', n: 'ythuc', m: 'Trao đổi với PH', viecTen: 'Tình hình học', lop: 'MB FT 101', hv: 'Nguyễn Minh An', ct: '', giu: 'ha', han: '2026-11-11', pn: 'tinh-hinh', giao: 'mai', ngayXong: '2026-11-10', kqLuu: '<p>HV nghỉ ốm 2 buổi, đã học bù Listening.</p>' }),
    X({ id: 'x-h1', ma: 'T1', n: 'hoso', m: 'Lịch MT', lop: 'MB FT 101', hv: 'Nguyễn Minh An', ct: 'MT2', giu: 'ha', han: '2026-11-16', pn: 'lich-mt', ngayXong: '2026-11-13' }),
    X({ id: 'x-v1', ma: 'V1', n: 'vanhanh', m: 'Khác', lop: 'MB FT 101', hv: 'Chuẩn bị đề MT2 Listening', ten: 'Chuẩn bị đề MT2 Listening', ct: '', giu: 'ha', han: '2026-11-17', pn: 'tay', giao: 'vy', ngayXong: '2026-11-16', kqLuu: '<p>Đã gửi đề + đáp án cho Admin in.</p>' }),
    /* GV cũ Dương Ngọc Ánh — phụ trách lúc xong ≠ hiện nay (F05) */
    X({ id: 'x-a1', ma: 'Y5', n: 'ythuc', m: 'Trao đổi với PH', viecTen: 'Tình hình học', lop: 'MB FT 101', hv: 'Lê Minh Phúc', ct: '', giu: 'anh', giuNay: 'ha', han: '2026-11-14', pn: 'tinh-hinh', giao: 'mai', ngayXong: '2026-11-13', kqLuu: '<p>HV hay nghỉ buổi Reading thứ Tư vì trùng lịch học thêm; đã báo TVV hẹn PH đổi lịch.</p>' }),
    /* Bùi Thu Ninh (GVCN MB BE 03) */
    X({ id: 'x-n1', ma: 'K7', n: 'case', m: 'Kết quả PA', lop: 'MB BE 03', hv: 'Hoàng Bảo Ngọc', kn: 'Grammar', ct: 'Bổ trợ miễn phí · kỳ 1', giu: 'ninh', han: '2026-11-21', pn: 'case', buoc: 'ket-qua', ngayXong: '2026-11-20' }),
    X({ id: 'x-n2', ma: 'Y1', n: 'ythuc', m: 'Vi phạm', viecTen: 'Xử lý', lop: 'MB BE 03', hv: 'Nguyễn Hà My', bac: 'WL 1', ct: '', giu: 'ninh', han: '2026-11-16', pn: 'xu-ly', ngayXong: '2026-11-15' }),
    /* Đỗ Thu Lan (GVBM) — không còn việc đang làm */
    X({ id: 'x-l1', ma: 'C2', n: 'cham', m: 'Progress / Final', lop: 'MB BE 03', hv: ['Hoàng Bảo Ngọc', 'Dương Minh Quân', 'Tô Gia Hân', 'Nguyễn Hà My'], sl: 4, ct: 'W4 NOV · Progress · Grammar', giu: 'lan', han: '2026-11-27', pn: 'luoi', ngayXong: '2026-11-26' }),
    X({ id: 'x-l2', ma: 'K2', n: 'case', m: 'Mô tả Case', lop: 'MB BE 03', hv: 'Dương Minh Quân', kn: 'Grammar', ct: 'Progress', giu: 'lan', han: '2026-11-19', pn: 'case', buoc: 'mo-ta', ngayXong: '2026-11-18' }),
    /* TVV: Phan Mai + Đinh Thu Hoà */
    X({ id: 'x-m1', ma: 'B2', n: 'ythuc', m: 'Trao đổi với PH', lop: 'MB BE 03', hv: 'Nguyễn Hà My', ct: 'Vi phạm', giu: 'mai', han: '2026-11-17', pn: 'bao-ph', bph: 1, ngayXong: '2026-11-16', kqLuu: '<p>PH đã nắm lần xử lý WL 1.</p>' }),
    X({ id: 'x-m2', ma: 'B5', n: 'ythuc', m: 'Trao đổi với PH', lop: 'MB FT 102', hv: 'Bùi Khánh Linh', ct: 'Kết quả MT1', giu: 'mai', han: '2026-11-04', pn: 'bao-ph', bph: 1, ngayXong: '2026-11-03', kqLuu: '<p>PH hỏi lịch MT2, đã gửi.</p>' }),
    { id: 'o-h1', ma: 'B5', n: 'ythuc', m: 'Trao đổi với PH', lop: 'MB FT 102', hv: 'Lê Quang Huy', ct: 'Kết quả MT1', giu: 'hoa', han: '2026-12-01', pn: 'bao-ph', bph: 1 },
    { id: 'o-h2', ma: 'B3', n: 'ythuc', m: 'Trao đổi với PH', lop: 'MB FT 104', hv: 'Lý Minh Khang', ct: 'Tình hình học tập', giu: 'hoa', han: '2026-11-28', pn: 'bao-ph', bph: 1 },
    X({ id: 'x-o1', ma: 'B2', n: 'ythuc', m: 'Trao đổi với PH', lop: 'MB FT 104', hv: 'Lý Minh Khang', ct: 'Vi phạm', giu: 'hoa', han: '2026-11-20', pn: 'bao-ph', bph: 1, ngayXong: '2026-11-19', kqLuu: '<p>Chưa liên hệ được lần 1, gọi lại 19/11 PH đã nắm.</p>' }),
    /* BPXL: Trịnh Văn Phong */
    { id: 'o-p1', ma: 'M2', n: 'ythuc', m: 'Phối hợp SOS', viecTen: 'Xếp lịch họp', lop: 'MB FT 104', hv: 'Lý Minh Khang', sos: 3, ct: '', giu: 'phong', han: '2026-12-02', pn: 'xep-lich' },
  );
  const NGAY_CU = { sos1c: '2026-11-29', m2: '2026-11-28', 'v1a2': '2026-11-26', v1c: '2026-11-27' };
  VIEC.forEach((v) => { if (v.xong && !v.ngayXong) v.ngayXong = NGAY_CU[v.id] || '2026-11-27'; if (v.xong && !v.xongBoi) v.xongBoi = v.giu; });
  TUYEN.xsos = { loai: 'Phối hợp SOS', ten: 'SOS · Phạm Gia Hân', lop: 'MB FT 101', hv: 'Phạm Gia Hân', theo: ['vy', 'ha', 'mai'], buoc: [
    ['xong', 'Lên SOS 2', 'W3 NOV · MT1 · Overall 5.0', 'máy', '20/11/2026', '', '', [['Thiếu', 'Writing −1.0 · Reading −0.5']]],
    ['xong', 'Trao đổi với PH', 'Trao đổi gia đình', 'mai', '24/11/2026', '', 'x-sos-a'],
    ['dang', 'Xếp lịch họp', 'Meeting CX / GĐCN', 'trang', '03/12/2026', '', 'x-sos-b'],
  ] };
})();

/* ---------- tìm + lọc (máy chủ làm thật; mockup lọc trên dữ liệu mẫu) ---------- */
const boDau = (s) => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
const maHv = (t) => 'PIS' + (1000 + [...t].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9000, 7));
const khopQ = (v) => { if (!S.q.trim()) return true; const q = boDau(S.q.trim()); return boDau([mang(v).join(' '), mang(v).map(maHv).join(' '), v.lop, tenViec(v), v.m, v.ct, v.ten].join(' ')).includes(q); };
const khopLop = (v) => !S.lopLoc || v.lop === S.lopLoc;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/* phạm vi: một người = đúng "Của tôi" của người đó · Của GV = việc GẤP (quá hạn / tới hạn ≤ 2 ngày / Khẩn) của mọi GV (viecGapCuaGv) */
const trongPhamViV30 = trongPhamVi;
trongPhamVi = function (v) {
  if (v.xong && v.giuNay && v.giuNay === (S.nguoi || (S.pv === 'toi' ? toi() : null))) return true; /* XM-2: việc đã xong của HV nay người này phụ trách — sửa / mở lại được nên cũng thấy */
  if (S.nguoi) return !v.cn && !v.chung && v.giu === S.nguoi;
  if (S.pv === 'gv' && !v.xong && trongPhamViV30(v)) return !!v.khan || ['qua', 'gan'].includes(mucHan(v.han));
  return trongPhamViV30(v);
};
/* N135: Khẩn → hạn sớm (quá hạn lên đầu) → cùng hạn theo lớp → HV */
const thuTu135 = (a, b) => (XONG.has(a.id) - XONG.has(b.id)) || (!!b.khan - !!a.khan) || (a.han || '9').localeCompare(b.han || '9') || (a.lop || '').localeCompare(b.lop || '', 'vi', { numeric: true }) || String(mang(a)[0]).localeCompare(String(mang(b)[0]), 'vi');
/* N139 (+ N137 việc con = bước Tuyến): KHÔNG dòng việc con lồng dưới việc chính — việc chính cùng có trong danh sách thì việc con chỉ là bước trong Tuyến;
   người chỉ giữ việc con (việc chính không ở danh sách của họ) thấy việc con đứng riêng một dòng */
const bo139 = (ds) => ds.filter((v) => !(v.cha && ds.some((c) => c.id === v.cha)));
tapViec = function (boNhom) {
  if (S.tt === 'rong') return [];
  return bo139(VIEC.filter((v) => trongPhamVi(v) && (!v.xong || XONG.has(v.id)) && khopLoc(v) && khopQ(v) && khopLop(v) && (boNhom || S.loc || v.n === nhomDang()))).sort(thuTu135);
};
/* N139: ô chi tiết dòng việc chính "MT2 W4 NOV · 1/4" (như web #2663) — bỏ chữ "việc con" */
const dongViecV30 = dongViec;
dongViec = function (v, ds, coPt, laCon) { return dongViecV30(v, ds, coPt, laCon).replace(/<span class="nw">(\d+\/\d+) việc con<\/span>/, '<span class="nw">$1</span>'); };
/* phần đã xong: chỉ tải khi mở; lọc theo NGÀY HOÀN THÀNH + cùng tìm / lớp / người / phạm vi */
/* XM-5 (chủ SP 07/12): Công việc › Đã hoàn thành = 30 ngày gần nhất; việc xong cũ hơn ở Lưu trữ › Công việc (cu = true, lọc thêm Từ – Đến của Lưu trữ) */
const MOC30 = cong(HOM_NAY, -30);
const daXongCua = (nhom, cu) => bo139(VIEC.filter((v) => v.xong && !XONG.has(v.id) && v.ngayXong && (S.nguoi || S.pv !== 'gv' ? trongPhamVi(v) : trongPhamViV30(v)) && khopQ(v) && khopLop(v) && (!nhom || v.n === nhom)
  && (cu ? v.ngayXong < MOC30 && (!S.tu || v.ngayXong >= S.tu) && (!S.den || v.ngayXong <= S.den) : v.ngayXong >= MOC30))).sort((a, b) => b.ngayXong.localeCompare(a.ngayXong));


/* ---------- đầu trang + thanh lọc ---------- */
const demMo = (k) => bo139(VIEC.filter((v) => v.giu === k && !v.xong && !v.cn && !v.chung)).filter((v) => !v.chaXong && !XONG.has(v.id)); /* G7: cùng số với tiêu đề "Công việc của X" (N139 không đếm việc con khi việc chính cũng của người đó) */
function boChon() {
  const t = boDau(S.tqNg.trim());
  const nhom = (DS_NG[S.vai] || []).map(([ten0, ds]) => [ten0, ds.filter((k) => !t || boDau(NG[k].ten).includes(t))]).filter(([, ds]) => ds.length);
  const dong = (k) => { const m = demMo(k); const q = m.filter(quaHan).length; return `<button type="button" role="option" aria-selected="${S.nguoi === k}" data-a34="ng" data-k="${k}"><span class="t"><b>${NG[k].ten}</b><small>${NG[k].ghi || NG[k].vai}</small></span><span class="sl">${m.length ? `<b>${m.length}</b> việc` : 'Hết việc'}${q ? ` · <span class="qua">${q} quá hạn</span>` : ''}</span></button>`; };
  const lead = /^l/.test(S.vai) ? `<p class="cuoi">Chỉ người trong ${S.vai === 'ltvv' ? 'đội TVV' : 'đội BPXL'} của bạn.</p>` : '';
  return `<div class="noi menu bo-chon" role="dialog" aria-label="Chọn người để xem việc"><span class="o tim-o">${ic('tim')}<input data-tq placeholder="Tìm tên" value="${esc(S.tqNg)}" aria-label="Tìm tên"></span>
    <div class="ds-ng" role="listbox" aria-label="Người">${nhom.length ? nhom.map(([ten0, ds]) => `<span class="noi-nhom">${ten0}</span>${ds.map(dong).join('')}`).join('') : `<p class="rong">Không có ai tên “${esc(S.tqNg)}” trong phạm vi của bạn.</p>`}</div>${lead}</div>`;
}
function boLop() {
  const ds = [...new Set(VIEC.filter((v) => v.lop && trongPhamVi(v) && khopQ(v)).map((v) => v.lop))].sort((a, b) => a.localeCompare(b, 'vi', { numeric: true }));
  return `<div class="noi menu bo-lop" role="listbox" aria-label="Lớp"><button type="button" role="option" aria-selected="${!S.lopLoc}" data-a34="lop" data-k="">Mọi lớp</button>${ds.map((l) => `<button type="button" role="option" aria-selected="${S.lopLoc === l}" data-a34="lop" data-k="${l}">${l}</button>`).join('')}</div>`;
}
veCongViec = function (dt) {
  const V = VAI[S.vai]; const ng = S.nguoi; const chan = ng && !xemDuoc(ng);
  const tat = chan ? [] : tapViec(true); const qua = tat.filter(quaHan).length; const coChon = !!DS_NG[S.vai];
  const tenPv = { toi: 'Của tôi', gv: 'Của GV', tat: 'Tất cả' };
  const giaiThich = ng ? `Danh sách đầy đủ của ${ten(ng)} — đúng như họ thấy ở “Của tôi”. Bạn mở và làm theo quyền của BẠN; nhật ký ghi tên bạn, không ghi thay ${tenNgan(ng)}.`
    : S.pv === 'gv' ? 'Của GV: chỉ việc quá hạn, tới hạn trong 2 ngày hoặc Khẩn của mọi GV. Muốn xem hết việc của một người: bấm Chọn GV.'
    : 'Nhãn đỏ Khẩn ở cột hạn: việc khẩn cấp · ✓ đã xong · vòng vàng nét đứt: có nháp.';
  const tieu = ng && !chan ? `Công việc <span class="cua">của ${ten(ng)}</span>` : 'Công việc';
  const dau = `<div class="dau-trang"><h1>${tieu}</h1>${!chan && S.xem === 'viec' && S.tt !== 'tai' ? `<span class="dem">${S.pv === 'gv' && !ng ? 'Việc gấp · ' : ''}${S.loc === 'khan' ? 'Khẩn cấp · ' : ''}${S.q.trim() || S.lopLoc ? `Khớp: <b>${demDong(tat)}</b> đang làm · <b>${daXongCua(null).length}</b> đã hoàn thành` : `<b>${demDong(tat)}</b> việc đang làm${qua ? ` · <span class="qua"><b>${qua}</b> quá hạn</span>` : ''}`}</span>${ii(giaiThich)}` : ''}${V.tao ? `<span class="phai"><button type="button" class="nut nut-chinh" data-a="tao">${V.tao}</button></span>` : ''}</div>`;
  const dsPv = V.pv.length > 1 || coChon ? V.pv : [];
  const pv = dsPv.length ? `<span class="doan" role="group" aria-label="Phạm vi">${dsPv.map((p) => `<button type="button" class="${!ng && S.pv === p ? 'on' : ''}" aria-pressed="${!ng && S.pv === p}" data-pv="${p}">${tenPv[p]}</button>`).join('')}</span>` : '';
  const chon = coChon ? `<span class="bo-chon-o"><button type="button" class="o-chon nut-ng ${ng ? 'on' : ''}" data-a34="chon-ng" aria-haspopup="dialog" aria-expanded="${S.chonNg}">${ic('nguoi')}${ng ? `<b>${ten(ng)}</b>` : NHAN_CHON[S.vai]}</button>${ng ? `<button type="button" class="vuong bo-ng" data-a34="bo-ng" aria-label="Thôi xem việc của ${ten(ng)}">${ic('x')}</button>` : ''}${S.chonNg ? boChon() : ''}</span>` : '';
  const nKhan = demDong(VIEC.filter((v) => trongPhamVi(v) && v.khan && !v.xong));
  const loc = nKhan ? `<button type="button" class="nut-chon ${S.loc === 'khan' ? 'on' : ''}" aria-pressed="${S.loc === 'khan'}" data-loc="khan">${khanIc()}<span class="chu">Khẩn cấp</span><span class="so">${nKhan}</span></button>` : '';
  const cn = S.vai === 'gdcn' ? `<button type="button" class="o-chon" data-a="menu-gia" aria-label="Chi nhánh">Monbay</button>` : '';
  const tim = `<span class="o tim34">${ic('tim')}<input data-q34 placeholder="Tìm HV, mã HV, lớp, tên việc" value="${esc(S.q)}" aria-label="Tìm việc đang làm và đã hoàn thành">${S.q ? `<button type="button" class="vuong" data-a34="xoa-q" aria-label="Xoá chữ tìm">${ic('x')}</button>` : ''}</span>`;
  const lop = `<span class="bo-lop-o"><button type="button" class="o-chon ${S.lopLoc ? 'on' : ''}" data-a34="chon-lop" aria-haspopup="listbox" aria-expanded="${S.chonLop}" aria-label="Lớp: ${S.lopLoc || 'mọi lớp'}">${S.lopLoc || 'Mọi lớp'}</button>${S.chonLop ? boLop() : ''}</span>`;
  const dk = S.xem === 'viec' && !chan ? `<div class="hang-dk hang34">${pv || chon ? `<span class="cum cum-ai">${pv}${chon}</span>` : ''}<span class="cum cum-loc">${tim}${lop}${loc}${cn}</span></div>` : '';
  let than;
  if (chan) than = `<div class="cvx"><div class="trai"><div class="het-viec chan34" role="alert">${ic('canh')}<b>Không xem được việc của ${ten(ng)}</b><span>${ten(ng)} không thuộc ${S.vai === 'ltvv' ? 'đội TVV' : S.vai === 'lbp' ? 'đội BPXL' : 'phạm vi'} của bạn.</span><button type="button" class="nut" data-a34="bo-ng">Về việc của tôi</button></div></div></div>`;
  else if (S.tt === 'tai') than = `<div class="cvx" data-cuon="cvx"><div class="trai"><div class="xuong" aria-busy="true" aria-label="Đang tải việc của ${ng ? ten(ng) : 'bạn'}">${'<i class="ngan"></i><i></i><i></i><i></i>'.repeat(2)}</div></div></div>`;
  else if (S.xem === 'theo') than = `<div class="cvx" data-cuon="cvx"><div class="trai kA" data-cuon="td">${veTheoDoi()}</div></div>`;
  else if (S.xem === 'duyet') than = `<div class="cvx" data-cuon="cvx"><div class="trai kY" data-cuon="cd">${veChoDuyet()}</div></div>`;
  else {
    const phai = !dt && !S.viec && !S.loc && !ng && !S.q && !S.lopLoc && (S.vai === 'gv' || S.vai === 'tvv') && tat.length;
    than = `<div class="cvx ${phai ? 'co-phai' : ''}" data-cuon="cvx"><div class="trai kA" data-cuon="ds">${veDanhSach()}</div>${phai ? `<div class="phai-cot">${S.vai === 'gv' ? lopCuaToi() : hvCuaToi()}</div>` : ''}</div>`;
  }
  return dau + (chan || S.tt === 'tai' ? '' : veTabs()) + dk + than;
};
/* tab: khi đang tìm / lọc lớp, số trên tab = số việc KHỚP (đang làm + đã xong) → biết ngay nhóm nào có kết quả */
veTabs = function () {
  const loc = !!(S.q.trim() || S.lopLoc);
  const co = S.tt === 'rong' ? [] : loc ? NHOM.filter((n) => VIEC.some((v) => v.n === n.id && trongPhamVi(v))) : nhomCo(); const dang = S.xem === 'viec' && !S.loc ? nhomDang() : null;
  const o = (chon, data, ten0, n, q, lop = '', tat = false) => `<button type="button" class="tab ${lop}" role="tab" aria-selected="${chon}" ${data}${tat ? ' aria-disabled="true"' : ''}><span class="ten">${ten0}</span><span class="bd ${q ? 'do' : ''}">${n || ''}</span></button>`;
  const tabs = co.map((n) => { const ds = bo139(VIEC.filter((v) => v.n === n.id && trongPhamVi(v) && !v.xong && khopLoc(v) && khopQ(v) && khopLop(v))); const sl = demDong(ds) + (loc ? daXongCua(n.id).length : 0); return o(n.id === dang, `data-nhom="${n.id}"`, n.ten, sl, ds.some(quaHan), loc && !sl ? 'rong34' : '', loc && !sl); });
  const g = tabs.length;
  const xem = [o(S.xem === 'theo', 'data-xem="theo"', 'Đang theo dõi', tuyenCuaToi().filter(([, t]) => !t.xong).length, false, 'xem')];
  if (VAI[S.vai].duyet && !S.nguoi) xem.push(o(S.xem === 'duyet', 'data-xem="duyet"', 'Chờ duyệt', DUYET.length, true, 'xem'));
  const n = g + xem.length; const n2 = n <= 4 ? n : Math.ceil(n / 2);
  const con = (c) => { const r = c - (g % c) || c; return r < xem.length ? c : r; };
  const du = (c) => { const r = c - (g % c) || c; return r < xem.length ? r + 1 : 1; };
  return `<div class="o-nhom"><div class="tabs" role="tablist" aria-label="Nhóm việc" style="--n:${n};--n2:${n2};--k:${xem.length};--sx:${n <= 4 ? xem.length : con(n2)};--sx3:${con(3)};--dg:${n <= 4 ? 1 : du(n2)};--dg3:${du(3)}">${tabs.join('')}<span class="cap-xem" role="presentation">${xem.join('')}</span></div></div>`;
};

/* ---------- danh sách: phần đang làm (trên) + Đã hoàn thành (cuối nhóm, gập) ---------- */
veDanhSach = function () {
  const ds = tapViec(); const coPt = !S.nguoi && S.pv !== 'toi'; const timLoc = !!(S.q.trim() || S.lopLoc);
  const muc = [...new Set(ds.map((v) => v.m))]; const thuTu = NHOM.flatMap((n) => n.muc); muc.sort((a, b) => thuTu.indexOf(a) - thuTu.indexOf(b));
  let gap = {}; try { gap = JSON.parse(localStorage.getItem('v30-gap') || '{}'); } catch (e) {}
  const khoi = muc.map((m) => {
    const vs = ds.filter((v) => v.m === m); const goc = vs.filter((v) => !laLong(v, ds)); const q = vs.filter(quaHan).length;
    const laBai = DON_VI[m]; const tong = laBai ? vs.reduce((s, v) => s + (v.sl || 1), 0) : new Set(vs.flatMap(mang)).size; const n = demDong(vs);
    const don = !laBai && tong > n && !vs.some((v) => v.pn === 'tay') ? ` · <b>${tong}</b> HV` : ''; const g = gap[S.vai + m] && !timLoc;
    return `<section class="ds ${g ? 'gap' : ''}" aria-label="${m}"><div class="ds-dau"><button type="button" class="gap-nut" data-gap="${m}" aria-expanded="${!g}" aria-label="Gập / mở ${m}">${chev('')}</button><h3>${m}</h3>${n ? `<span class="don"><b>${n}</b> việc</span>${don}` : ''}${q ? `<span class="qua-chu">${q} quá hạn</span>` : ''}</div>${goc.filter((v) => gopCua(v)[0].id === v.id).map((v) => { const g2 = gopCua(v); return dongViec(g2.length > 1 ? dongGop(g2) : v, ds, coPt); }).join('')}</section>${m === 'Speaking' && !S.loc && !S.nguoi && !timLoc ? cnKhac(coPt) : ''}`;
  }).join('');
  const rong = ds.length ? '' : timLoc
    ? `<div class="het-viec rong34" role="status"><b>Không có việc đang làm khớp${S.q.trim() ? ` “${esc(S.q.trim())}”` : ''}${S.lopLoc ? ` ở ${S.lopLoc}` : ''}</b><span class="nut-hang"><button type="button" class="nut" data-a34="xoa-loc">Bỏ tìm và lọc</button></span></div>`
    : `<div class="het-viec">${ic('check')}<b>${S.loc ? 'Không có việc khớp' : S.nguoi ? `${ten(S.nguoi)} không còn việc đang làm` : 'Hết việc của bạn'}</b></div>`;
  return `<div class="lg lg5 ${coPt ? 'co-pt' : ''}">${ds.length ? `<div class="cot-dau" aria-hidden="true">${ds.every((v) => v.pn === 'tay') ? '<span>Việc</span><span></span>' : '<span>Lớp</span><span>HV</span>'}<span>Chi tiết</span>${coPt ? '<span>Phụ trách</span>' : ''}<span>Hạn</span></div>` : ''}${khoi}${rong}${S.loc ? '' : veDaXong(coPt)}</div>`;
};
const dongXong = (v, coPt) => dongViec(v, [v], coPt).replace(/<span class="hn[^"]*">.*?<\/span><\/div>$/, `<span class="hn xn"><span class="sr">hoàn thành ngày </span>${fmt(v.ngayXong)}</span></div>`);
function veDaXong(coPt) {
  const nh = nhomDang(); if (!nh) return '';
  const mo = S.dxMo.includes(nh) || !!S.q.trim(); /* đang tìm → tự mở để thấy cả việc cũ */
  const ds = mo ? daXongCua(nh) : []; const xem = ds.slice(0, S.dxTrang * TRANG_DX);
  const cu = daXongCua(nh, true).length; /* máy chủ trả kèm số khớp ở Lưu trữ (cùng câu GROUP BY) */
  const dau = `<div class="ds-dau phu-dau dx-dau"><button type="button" class="gap-nut" data-a34="dx" aria-expanded="${mo}" aria-label="Gập / mở Đã hoàn thành">${chev('')}</button><h3>Đã hoàn thành</h3>${mo && !S.dxTt ? `<span class="don"><b>${ds.length}</b> việc</span>` : ''}<span class="goi">${S.lopLoc ? `${S.lopLoc} · ` : ''}30 ngày gần nhất</span></div>`;
  if (!mo) return `<section class="ds dx gap" aria-label="Đã hoàn thành">${dau}</section>`;
  const sangLt = (chu) => `<button type="button" class="dx-cu" data-a34="lt">${chu}<span class="mui" aria-hidden="true">›</span></button>`;
  let than;
  if (S.dxTt === 'tai') than = `<div class="xuong dx-xuong" aria-busy="true" aria-label="Đang tải việc đã hoàn thành"><i class="ngan"></i><i></i><i></i></div>`;
  else if (S.dxTt === 'loi') than = `<div class="bao loi dx-bao" role="alert">${ic('canh')}<div><b>Chưa tải được việc đã hoàn thành</b><span>Việc đang làm ở trên vẫn dùng được.</span></div><button type="button" class="nut nut-nho" data-a34="dx-thu">Thử lại</button></div>`;
  else if (!ds.length) than = `<div class="dx-rong" role="status"><span>Không có việc hoàn thành trong 30 ngày${S.q.trim() ? ` khớp “${esc(S.q.trim())}”` : ''}.</span>${cu && (S.q.trim() || S.lopLoc) ? `<button type="button" class="nut nut-nho" data-a34="lt">Tìm trong Lưu trữ · ${cu} việc<span aria-hidden="true">›</span></button>` : ''}</div>`;
  else {
    const muc = [...new Set(xem.map((v) => v.m))]; const thuTu = NHOM.flatMap((n) => n.muc); muc.sort((a, b) => thuTu.indexOf(a) - thuTu.indexOf(b));
    const con = ds.length - xem.length;
    than = muc.map((m, i) => `<div class="dx-muc"><span class="t">${m}<b>${ds.filter((v) => v.m === m).length}</b></span>${i ? '' : '<span class="c">Hoàn thành</span>'}</div>${xem.filter((v) => v.m === m).map((v) => dongXong(v, coPt)).join('')}`).join('')
      + (con ? `<button type="button" class="nut nut-nho xem-them" data-a34="dx-them">Xem thêm ${Math.min(con, TRANG_DX)} / ${con} việc</button>` : '');
  }
  const chan = S.dxTt ? '' : `<div class="dx-chan">${sangLt(`${cu ? `<b>${cu}</b> việc cũ hơn` : 'Việc cũ hơn'} 30 ngày ở Lưu trữ`)}</div>`;
  return `<section class="ds dx" aria-label="Đã hoàn thành">${dau}${than}${ds.length || !cu || !(S.q.trim() || S.lopLoc) ? chan : ''}</section>`;
}

/* ---------- panel việc đã hoàn thành: lúc xong · ai làm · phụ trách lúc đó · nhật ký sửa ---------- */
const khungPanelV30 = khungPanel;
khungPanel = function () {
  let h = khungPanelV30();
  const v = !S.tao && !S.td && S.viec && VIEC.find((x) => x.id === S.viec);
  if (!v || !v.ngayXong || !v.xong) return h;
  const sua = suaDuoc(v);
  const tin = `<div class="ht-tin"><span class="cum"><span class="lb">Hoàn thành</span><b>${fmt(v.ngayXong)}</b><span class="dim">· ${ten(v.xongBoi)}</span></span>${v.giuNay ? `<span class="cum"><span class="lb">Phụ trách nay</span><b>${ten(v.giuNay)}</b>${ii(`Lúc hoàn thành, ${ten(v.giu)} phụ trách. Việc đã xong giữ người lúc đó; người phụ trách mới không nhận lại việc cũ.`)}</span>` : ''}</div>`;
  h = h.replace('<div class="pn-than"', tin + '<div class="pn-than"');
  h = h.replace('aria-label="Hoàn thành — bấm để mở lại"', 'aria-label="Hoàn thành — bấm để mở lại" title="Bấm để mở lại việc này"');
  const chuKq = (v.kqLuu || '').replace(/<[^>]+>/g, '');
  h = h.replace(/(<input placeholder="dd\/mm\/yyyy" inputmode="numeric" value=")(")/, `$1${fmt(v.ngayXong)}$2`).replace(/(<textarea[^>]*>)(<\/textarea>)/, `$1${chuKq}$2`);
  if (v.kqLuu) h = h.replace(/(<h4>Kết quả \/ ghi chú<\/h4><\/div>)<div class="vb-nd trong([^"]*)"([^>]*)>[^<]*<\/div>/, `$1<div class="vb-nd$2"$3>${v.kqLuu}</div>`);
  const nk = [
    v.sua ? `<li><time>${fmt(v.sua.ngay)} 09:12</time><span>${ten(v.sua.ai)} sửa ${v.sua.truong || 'Kết quả'} sau khi hoàn thành<span class="ts"><s>${v.sua.truoc}</s><span>→ ${v.sua.sau}</span></span></span></li>` : '',
    `<li><time>${fmt(v.ngayXong)} 16:40</time><span>${ten(v.xongBoi)} hoàn thành${v.giuNay ? ` · phụ trách lúc đó ${ten(v.giu)}` : ''}</span></li>`,
    v.giao ? `<li><time>${fmt(cong(v.han, -5))}</time><span>${ten(v.giao)} giao cho ${ten(v.giu)} · hạn ${fmt(v.han)}</span></li>` : `<li><time>${fmt(cong(v.han, -5))}</time><span>Máy tạo việc theo luật · hạn ${fmt(v.han)}</span></li>`,
  ].join('');
  h = h.replace(/<details class="gap" data-nho="ct">[\s\S]*?<\/details>/, `<details class="gap" data-nho="ct34" open><summary><span class="ten-gap">Nhật ký</span><span class="tom"><span>${v.sua ? '1 lần sửa sau khi xong' : 'Lịch sử'}</span></span>${chev('')}</summary><div class="gap-than"><div class="kv3"><span>Người giao</span><span>${v.giao ? ten(v.giao) : 'Máy · theo luật'}</span><span>Người làm</span><span>${ten(v.xongBoi)}</span></div><ul class="ls">${nk}</ul></div></details>`);
  if (!sua) h = h.replace(/<span class="luu">Chỉ xem · [^<]*<\/span>/, `<span class="luu">Chỉ xem · ${[ten(v.giu), v.giao ? ten(v.giao) : '', 'Head', 'GĐCN'].filter(Boolean).join(', ')} sửa được</span>`);
  return h;
};
/* bấm lại Hoàn thành = mở lại ĐÚNG việc đó; việc chính mở lại không đụng việc con (Q04b) */
const hanhDongV30 = hanhDong;
hanhDong = function (a, b, e) {
  const v = VIEC.find((x) => x.id === S.viec); const truoc = v && (v.xong || XONG.has(v.id));
  hanhDongV30(a, b, e);
  if (a === 'ht' && v && truoc && HT && /^Đã mở lại/.test(HT.chu)) {
    const con = moiCon(v.id); const xong = con.filter((c) => c.xong).length;
    HT.chu = `Đã mở lại · ${tenViec(v)} · về danh sách đang làm${con.length ? ` · việc con giữ nguyên (${xong} xong · ${con.length - xong} đang làm)` : ''}`; ve();
  }
};

/* đang tìm / lọc mà nhóm đang xem không có kết quả → sang nhóm đầu có kết quả (không bắt người dùng dò từng tab) */
function sangNhomKhop() {
  const lt = S.trang === 'lt'; /* Lưu trữ: chỉ việc xong cũ hơn 30 ngày · Công việc: đang làm + Đã hoàn thành (+ khớp ở Lưu trữ → có nút Tìm trong Lưu trữ) */
  const co = (id) => (lt ? 0 : VIEC.some((v) => v.n === id && trongPhamVi(v) && !v.xong && khopQ(v) && khopLop(v))) || daXongCua(id, true).length || (!lt && daXongCua(id).length);
  if (co(lt ? S.nhom : nhomDang())) return; const n = NHOM.find((x) => co(x.id)); if (n) S.nhom = n.id;
}
/* ---------- bấm / gõ (chạy TRƯỚC lõi v30) ---------- */
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-a34]');
  if (!b) {
    if ((S.chonNg && !e.target.closest('.bo-chon')) || (S.chonLop && !e.target.closest('.bo-lop'))) { S.chonNg = false; S.chonLop = false; ve(); }
    const p = e.target.closest('#khung [data-pv]'); if (p && S.nguoi) { e.stopPropagation(); day({ pv: p.dataset.pv, nguoi: null, lopLoc: null, viec: null }); }
    const t = e.target.closest('#khung [data-nhom]'); if (t && t.getAttribute('aria-disabled') === 'true') e.stopPropagation();
    return;
  }
  e.stopPropagation(); e.preventDefault();
  const a = b.dataset.a34; const nh = nhomDang();
  const tai = (p, k) => { day({ ...p, [k]: 'tai' }, true); setTimeout(() => { if (S[k] === 'tai') { S[k] = null; ve(); } }, 700); };
  ({
    'chon-ng': () => { S.chonNg = !S.chonNg; S.chonLop = false; S.tqNg = ''; ve(); const o = $('[data-tq]'); if (o) o.focus(); },
    ng: () => tai({ nguoi: b.dataset.k, chonNg: false, lopLoc: null, viec: null, xem: 'viec', dxMo: [], dxTrang: 1 }, 'tt'),
    'bo-ng': () => day({ nguoi: null, chonNg: false, lopLoc: null, viec: null }),
    'chon-lop': () => { S.chonLop = !S.chonLop; S.chonNg = false; ve(); },
    lop: () => { S.lopLoc = b.dataset.k || null; sangNhomKhop(); day({ chonLop: false, dxTrang: 1 }); },
    'xoa-q': () => { S.q = ''; ve(); const o = $('[data-q34]'); if (o) o.focus(); },
    'xoa-loc': () => day({ q: '', lopLoc: null }),
    dx: () => (S.dxMo.includes(nh) ? day({ dxMo: S.dxMo.filter((x) => x !== nh) }, true) : tai({ dxMo: [...S.dxMo, nh], dxTrang: 1 }, 'dxTt')),
    'dx-them': () => day({ dxTrang: S.dxTrang + 1 }, true),
    lt: () => day({ trang: 'lt', viec: null, td: null, chonNg: false, chonLop: false, pv: S.pv === 'gv' ? 'tat' : S.pv, nhom: nh, tu: null, den: null, ltTrang: 1 }),
    'lt-ve': () => day({ trang: 'cv', viec: null, chonLop: false, tu: null, den: null, dxMo: S.dxMo.includes(S.nhom) ? S.dxMo : [...S.dxMo, S.nhom] }),
    'lt-them': () => day({ ltTrang: S.ltTrang + 1 }, true),
    'lt-thu': () => tai({}, 'ltTt'),
    'lt-bo-loc': () => day({ q: '', lopLoc: null, tu: null, den: null, ltTrang: 1 }),
    'dx-thu': () => tai({}, 'dxTt'),
  })[a]();
}, true);
document.addEventListener('input', (e) => {
  const o = e.target;
  if ('q34' in o.dataset || 'tq' in o.dataset) { const k = 'q34' in o.dataset ? 'q' : 'tqNg'; S[k] = o.value; S.dxTrang = 1; if (k === 'q') sangNhomKhop(); const c = o.selectionStart; ve(); const n = $(k === 'q' ? '[data-q34]' : '[data-tq]'); if (n) { n.focus(); n.setSelectionRange(c, c); } }
});
document.addEventListener('change', (e) => {
  const o = e.target; if (!('ngay34' in o.dataset)) return;
  const m = o.value.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!o.value.trim()) { S[o.dataset.ngay34] = null; return ve(); }
  if (!m) { o.closest('.o').classList.add('loi'); o.setAttribute('aria-invalid', 'true'); return; }
  S[o.dataset.ngay34] = `${m[3]}-${m[2]}-${m[1]}`; S.dxTrang = 1; ve();
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && (S.chonNg || S.chonLop)) { S.chonNg = false; S.chonLop = false; ve(); } });


/* ---------- rà luật 03/12 (N126 ③ · N137 · N138 · N147) — chỗ khung v30 cũ đã đổi luật ---------- */
/* N126 ③ nhãn bậc ngắn: WL1 · WL2 · RP1 (không "WL 1", "Report 2") */
const bacNgan = (s) => s.replace(/\bWL (\d)/g, 'WL$1').replace(/\bReport (\d)/g, 'RP$1');
VIEC.forEach((v) => { if (v.bac) v.bac = bacNgan(v.bac); });
Object.values(TUYEN).forEach((t) => t.buoc.forEach((b) => b.forEach((x, i) => { if (typeof x === 'string') b[i] = bacNgan(x); else if (Array.isArray(x)) x.forEach((y) => y.forEach((z, j) => { if (typeof z === 'string') y[j] = bacNgan(z); })); })));
/* N137: MỌI việc có Tuyến — việc không có tuyến máy → "Giao việc / Tạo việc ✓ · Thực hiện"; việc con = bước thụt dưới, không khối "Việc con" riêng;
   "+ Việc con" là NÚT có viền, hàng riêng sau Tuyến, trước Nhật ký */
const KHONG_TUYEN = ['luoi', 'case']; /* lưới chấm + Case (Case → PA → KQ PA là tuyến riêng — N131) */
const tuyenDon = (v) => {
  const con = VIEC.filter((c) => c.cha === v.id); const id = 'don-' + v.id; const tre = (h) => (mucHan(h) === 'qua' ? 'qua' : mucHan(h) === 'sap' ? 'gan' : '');
  TUYEN[id] = { loai: tenViec(v), theo: [], xong: v.xong || XONG.has(v.id) ? (v.ngayXong ? fmt(v.ngayXong) : ' ') : 0, buoc: [
    ['xong', v.giao ? 'Giao việc' : 'Tạo việc', v.giao ? '' : 'theo luật', v.giao || 'máy', fmt(cong(v.han, -5))],
    [v.xong || XONG.has(v.id) ? 'xong' : 'dang', 'Thực hiện', '', v.giu, fmt(v.han), v.xong ? '' : tre(v.han), v.id],
    ...con.map((c) => [c.xong ? 'xong' : 'dang', tenViec(c), '', c.giu, fmt(c.han), c.xong ? '' : tre(c.han), c.id]),
  ] };
  let i = 0; return khoiTuyen(id, v.id).replace(/<li class="tb /g, (m) => (i++ >= 2 ? '<li class="tb con-tb ' : m));
};
const khungPanel34 = khungPanel;
khungPanel = function () {
  let h = bacNgan(khungPanel34());
  const v = !S.tao && !S.td && S.viec && VIEC.find((x) => x.id === S.viec);
  if (!v) return h;
  const nutCon = RO ? '' : `<div class="hang-con34"><button type="button" class="nut nut-nho" data-a="them-con">${ic('plus')}Việc con</button></div>`;
  const t = document.createElement('template'); t.innerHTML = h;
  t.content.querySelectorAll('.vc-them[data-a="them-con"], .vcon').forEach((x) => x.remove());
  const nk = t.content.querySelector('details[data-nho^="ct"]');
  if (nk && !KHONG_TUYEN.includes(v.pn)) nk.insertAdjacentHTML('beforebegin', (t.content.querySelector('section.tn') ? '' : tuyenDon(v)) + nutCon);
  h = t.innerHTML;
  return h;
};
/* N147: đổi hạn — chọn / gõ ngày là lưu, không nút "Lưu hạn" */
const hanhDong34 = hanhDong;
hanhDong = function (a, b, e) {
  hanhDong34(a, b, e);
  if (a === 'doi-han') { const n = $('#noi'); const l = n && n.querySelector('[data-a="luu-han"]'); if (l) { l.remove(); n.dataset.han34 = '1'; n.insertAdjacentHTML('beforeend', '<span class="goi-han34">Chọn hoặc gõ ngày · lưu ngay</span>'); } }
};
const luuHan34 = (o) => { const n = o.closest('#noi'); if (!n || !n.dataset.han34 || !n.isConnected) return; /* Enter rồi rời ô: chỉ lưu một lần */
  if (!/^\d{2}\/\d{2}\/\d{4}$/.test(o.value.trim())) return o.closest('.o').classList.add('loi'); delete n.dataset.han34; hanhDong34('luu-han', o); };
document.addEventListener('change', (e) => { if (e.target.closest('#noi[data-han34]')) luuHan34(e.target); });
document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.closest('#noi[data-han34]')) { e.preventDefault(); luuHan34(e.target); } });

/* ---------- quyết định chủ SP 07/12 (#2675): XM-1 Lead làm thay · XM-2 phụ trách nay sửa được · XM-5 Lưu trữ › Công việc ---------- */
/* dữ liệu: việc xong CŨ HƠN 30 ngày (trước 31/10/2026) — chỉ ở Lưu trữ */
(() => {
  const X = (o) => ({ xong: 1, xongBoi: o.giu, ...o });
  VIEC.push(
    X({ id: 'l-c1', ma: 'C1', n: 'cham', m: 'Mock Test', lop: 'MB FT 101', hv: ['Nguyễn Minh An', 'Trần Bảo Long', 'Phạm Gia Hân', 'Lê Hoàng Anh', 'Ngô Bảo Châu', 'Lê Minh Phúc'], sl: 6, ct: 'W2 OCT · MT1 · L', giu: 'ha', han: '2026-10-16', pn: 'luoi', ngayXong: '2026-10-15' }),
    X({ id: 'l-c2', ma: 'C5', n: 'cham', m: 'Speaking', lop: 'MB FT 101', hv: ['Nguyễn Minh An', 'Trần Bảo Long', 'Phạm Gia Hân'], sl: 3, ct: 'W3 SEP · MT0 · S', giu: 'ha', han: '2026-09-20', pn: 'luoi', ngayXong: '2026-09-19' }),
    X({ id: 'l-c3', ma: 'C1', n: 'cham', m: 'Mock Test', lop: 'MB FT 102', hv: ['Bùi Khánh Linh', 'Lê Hoàng Sơn', 'Lê Quang Huy', 'Lê Minh Khang'], sl: 4, ct: 'W4 SEP · MT0 · R', giu: 'ha', han: '2026-09-28', pn: 'luoi', ngayXong: '2026-09-27' }),
    X({ id: 'l-k1', ma: 'K2', n: 'case', m: 'Mô tả Case', lop: 'MB FT 101', hv: 'Lê Hoàng Anh', kn: 'Listening', ct: 'W2 OCT · MT1', giu: 'ha', han: '2026-10-18', pn: 'case', buoc: 'mo-ta', ngayXong: '2026-10-17' }),
    X({ id: 'l-k2', ma: 'K7', n: 'case', m: 'Kết quả PA', lop: 'MB FT 102', hv: 'Bùi Khánh Linh', kn: 'Reading', ct: 'Xếp tự học · kỳ 2', giu: 'ha', han: '2026-10-10', pn: 'case', buoc: 'ket-qua', ngayXong: '2026-10-09' }),
    X({ id: 'l-y1', ma: 'Y1', n: 'ythuc', m: 'Vi phạm', viecTen: 'Xử lý', lop: 'MB FT 101', hv: 'Trần Bảo Long', bac: 'RP1', ct: '', giu: 'ha', han: '2026-10-21', pn: 'xu-ly', ngayXong: '2026-10-20' }),
    X({ id: 'l-y2', ma: 'Y5', n: 'ythuc', m: 'Trao đổi với PH', viecTen: 'Tình hình học', lop: 'MB FT 102', hv: 'Lê Quang Huy', ct: '', giu: 'ha', han: '2026-10-03', pn: 'tinh-hinh', giao: 'mai', ngayXong: '2026-10-02', kqLuu: '<p>HV đi làm thêm buổi tối, hay buồn ngủ trong lớp. Đã báo TVV trao đổi với PH.</p>' }),
    X({ id: 'l-y3', ma: 'B5', n: 'ythuc', m: 'Trao đổi với PH', lop: 'MB FT 101', hv: 'Nguyễn Minh An', ct: 'Kết quả MT1', giu: 'mai', han: '2026-10-23', pn: 'bao-ph', bph: 1, ngayXong: '2026-10-22', kqLuu: '<p>PH đã nắm kết quả MT1, hỏi thêm lớp bổ trợ Reading.</p>' }),
    X({ id: 'l-h1', ma: 'T1', n: 'hoso', m: 'Lịch MT', lop: 'MB FT 102', hv: 'Bùi Khánh Linh', ct: 'MT1', giu: 'ha', han: '2026-10-06', pn: 'lich-mt', ngayXong: '2026-10-05' }),
    X({ id: 'l-v1', ma: 'V1', n: 'vanhanh', m: 'Khác', lop: 'MB FT 101', hv: 'Nộp kế hoạch dạy tháng 10', ten: 'Nộp kế hoạch dạy tháng 10', ct: '', giu: 'ha', han: '2026-09-30', pn: 'tay', giao: 'vy', ngayXong: '2026-09-29', kqLuu: '<p>Đã nộp bản kế hoạch lên thư mục chung.</p>' }),
    X({ id: 'l-n1', ma: 'K2', n: 'case', m: 'Mô tả Case', lop: 'MB BE 03', hv: 'Tô Gia Hân', kn: 'Grammar', ct: 'Progress', giu: 'ninh', han: '2026-10-13', pn: 'case', buoc: 'mo-ta', ngayXong: '2026-10-12' }),
  );
})();

/* XM-1: Lead TVV / Lead BPXL LÀM THAY được việc của người trong đội (cả việc đã xong: sửa / mở lại); ngoài đội vẫn chặn (a11).
   XM-2: việc đã xong khi phụ trách đổi → cả phụ trách LÚC XONG lẫn phụ trách HIỆN NAY sửa / mở lại được (+ người giao, Head, GĐCN, QT) */
const doiCua = () => (S.vai === 'ltvv' || S.vai === 'lbp' ? DS_NG[S.vai][0][1] : []);
const lamThay = (v) => doiCua().includes(v.giu) && v.giu !== toi();
const suaDuocV30 = suaDuoc;
suaDuoc = function (v) { return lamThay(v) || (!!v.giuNay && v.giuNay === toi()) || suaDuocV30(v); };
const khungPanel07 = khungPanel;
khungPanel = function () {
  let h = khungPanel07();
  const v = !S.tao && !S.td && S.viec && VIEC.find((x) => x.id === S.viec);
  if (!v) return h;
  const t = toi();
  if (lamThay(v)) {
    const chu = `${ten(t)} (${VAI[S.vai].nhan}) làm thay ${ten(v.giu)}`;
    h = h.replace(`${ten(t)} mở việc · phụ trách vẫn là ${tenGiu(v)}`, `${chu} · lưu / Hoàn thành ghi tên ${tenNgan(t)}`)
      .replace(/<span class="luu" data-luu(?:="")?><\/span>/, `<span class="luu lam-thay">Làm thay ${ten(v.giu)} · nhật ký ghi tên bạn</span>`)
      .replace(/(<ul class="ls">)/, v.xong ? `$1<li><time>30/11/2026</time><span>${ten(t)} (${VAI[S.vai].nhan}) mở việc · làm thay ${ten(v.giu)}</span></li>` : '$1');
  }
  if (v.xong) h = h.replace(/( hỏi · )\d{2}\/\d{2}\/\d{4}/, `$1${fmt(cong(v.han, -5))}`); /* mô tả mẫu v30: ngày hỏi = ngày giao của chính việc này */
  if (v.xong && v.giuNay) h = h.replace(/(<span class="lb">Phụ trách nay<\/span><b>[^<]*<\/b>)<button[^>]*data-i="[^"]*"[^>]*>[\s\S]*?<\/button>/, `$1${ii(`Lúc hoàn thành, ${ten(v.giu)} phụ trách. Cả ${tenNgan(v.giu)} (lúc xong) và ${tenNgan(v.giuNay)} (hiện nay) sửa / mở lại được; nhật ký ghi rõ ai sửa.`)}`);
  return h;
};
/* Lead: nút ⓘ đầu trang nói đúng quyền mới */
const veCongViec07 = veCongViec;
veCongViec = function (dt) {
  if (S.trang === 'lt') return veLuuTru(dt);
  const h = veCongViec07(dt);
  return S.nguoi && doiCua().includes(S.nguoi) ? h.replace(/Bạn mở và làm theo quyền của BẠN; nhật ký ghi tên bạn, không ghi thay [^.]*\./, `Lead làm thay được mọi việc của người trong đội (cả sửa / mở lại việc đã xong); nhật ký ghi “làm thay ${tenNgan(S.nguoi)}”.`) : h;
};

/* XM-5: LƯU TRỮ › Công việc — khung trang Lưu trữ đang có (‹ nguồn · Lưu trữ · ô tìm · tab Lớp đã kết thúc · Học viên đã lưu trữ · Đã xoá) thêm tab Công việc.
   Xếp: bảng nhóm như Công việc (Chấm bài · Case · Ý thức · Hồ sơ · Vận hành, số khớp) → trong nhóm chia mục (loại việc) như Đã hoàn thành → mới → cũ theo ngày hoàn thành. */
function veLuuTru(dt) {
  const V = VAI[S.vai]; const ng = S.nguoi; const coPt = !ng && S.pv !== 'toi'; const timLoc = !!(S.q.trim() || S.lopLoc || S.tu || S.den);
  const dem = NHOM.map((n) => [n, daXongCua(n.id, true).length]);
  const nh = dem.some(([n, k]) => n.id === S.nhom && k) ? S.nhom : (dem.find(([, k]) => k) || dem[0])[0].id;
  const ds = daXongCua(nh, true); const xem = ds.slice(0, S.ltTrang * TRANG_DX); const tong = dem.reduce((a, [, k]) => a + k, 0);
  const tim = `<span class="o tim34 tim-lt">${ic('tim')}<input data-q34 placeholder="Tìm HV, mã HV, lớp, tên việc" value="${esc(S.q)}" aria-label="Tìm việc đã hoàn thành trong Lưu trữ">${S.q ? `<button type="button" class="vuong" data-a34="xoa-q" aria-label="Xoá chữ tìm">${ic('x')}</button>` : ''}</span>`;
  const dau = `<button type="button" class="nut nut-nho ve-nguon" data-a34="lt-ve">‹ Công việc</button><div class="dau-trang dau-lt"><h1>Lưu trữ</h1>${dt ? '' : `<span class="phai">${tim}</span>`}</div>${dt ? `<div class="hang-tim-lt">${tim}</div>` : ''}`;
  const tab = (t, n, chon, k) => `<button type="button" class="tab" role="tab" aria-selected="${chon}" ${chon ? '' : `data-a="toast" data-t="Đổi tab · ${t}"`}>${t}${n === null ? '' : ` <span class="bd mo">${n}</span>`}</button>`;
  const tabs = `<div class="tabs tabs-lt" role="tablist" aria-label="Lưu trữ">${tab('Lớp đã kết thúc', 12)}${tab('Học viên đã lưu trữ', 38)}${tab('Công việc', tong, true)}${tab('Đã xoá', 2)}</div>`;
  const tenPv = { toi: 'Của tôi', tat: 'Tất cả' }; const dsPv = V.pv.filter((p) => p !== 'gv');
  const pv = !ng && dsPv.length > 1 ? `<span class="doan" role="group" aria-label="Phạm vi">${dsPv.map((p) => `<button type="button" class="${S.pv === p ? 'on' : ''}" aria-pressed="${S.pv === p}" data-pv="${p}">${tenPv[p]}</button>`).join('')}</span>` : '';
  const nguoi = ng ? `<span class="chip-ng">${ic('nguoi')}<b>${ten(ng)}</b><button type="button" class="vuong" data-a34="bo-ng" aria-label="Thôi xem việc của ${ten(ng)}">${ic('x')}</button></span>` : '';
  const lop = `<span class="bo-lop-o"><button type="button" class="o-chon ${S.lopLoc ? 'on' : ''}" data-a34="chon-lop" aria-haspopup="listbox" aria-expanded="${S.chonLop}" aria-label="Lớp: ${S.lopLoc || 'mọi lớp'}">${S.lopLoc || 'Mọi lớp'}</button>${S.chonLop ? boLop() : ''}</span>`;
  const ngay = (k, t) => `<span class="o ngay"><input data-ngay34="${k}" placeholder="dd/mm/yyyy" inputmode="numeric" value="${S[k] ? fmt(S[k]) : ''}" aria-label="${t}"><button type="button" class="vuong" data-a="lich" aria-label="Mở lịch">${ic('cal')}</button></span>`;
  const loc = `<div class="hang-dk hang34 hang-lt">${pv || nguoi ? `<span class="cum cum-ai">${pv}${nguoi}</span>` : ''}<span class="cum cum-loc">${lop}<span class="lt-ngay"><span class="lb">Ngày hoàn thành${ii(`Lưu trữ giữ việc hoàn thành TRƯỚC ${fmt(MOC30)} (hơn 30 ngày). Việc gần hơn ở Công việc › Đã hoàn thành. Hai ô trống = mọi ngày trong Lưu trữ.`)}</span>${ngay('tu', 'Hoàn thành từ ngày')}<span class="gach">–</span>${ngay('den', 'Hoàn thành đến ngày')}</span></span></div>`;
  const bang = `<div class="o-nhom"><div class="tabs" role="tablist" aria-label="Nhóm việc" style="--n:5;--n2:3;--k:0;--sx:0;--sx3:0;--dg:1;--dg3:1">${dem.map(([n, k]) => `<button type="button" class="tab ${k ? '' : 'rong34'}" role="tab" aria-selected="${n.id === nh}" data-nhom="${n.id}"${k ? '' : ' aria-disabled="true"'}><span class="ten">${n.ten}</span><span class="bd">${k || ''}</span></button>`).join('')}</div></div>`;
  let than;
  if (S.ltTt === 'tai') than = `<div class="xuong" aria-busy="true" aria-label="Đang tải Lưu trữ">${'<i class="ngan"></i><i></i><i></i><i></i>'.repeat(2)}</div>`;
  else if (S.ltTt === 'loi') than = `<div class="bao loi" role="alert">${ic('canh')}<div><b>Chưa tải được việc trong Lưu trữ</b><span>Thử lại, hoặc về Công việc.</span></div><button type="button" class="nut nut-nho" data-a34="lt-thu">Thử lại</button></div>`;
  else if (!ds.length) than = timLoc
    ? `<div class="het-viec rong34" role="status"><b>Không có việc khớp${S.q.trim() ? ` “${esc(S.q.trim())}”` : ''}${S.lopLoc ? ` ở ${S.lopLoc}` : ''}${S.tu || S.den ? ` từ ${S.tu ? fmt(S.tu) : '…'} đến ${S.den ? fmt(S.den) : '…'}` : ''}</b><span class="nut-hang"><button type="button" class="nut" data-a34="lt-bo-loc">Bỏ tìm và lọc</button></span></div>`
    : `<div class="het-viec">${ic('check')}<b>Chưa có việc nào hoàn thành hơn 30 ngày</b><span>Việc xong gần đây ở Công việc › Đã hoàn thành.</span></div>`;
  else {
    const muc = [...new Set(xem.map((v) => v.m))]; const thuTu = NHOM.flatMap((n) => n.muc); muc.sort((a, b) => thuTu.indexOf(a) - thuTu.indexOf(b));
    const con = ds.length - xem.length;
    than = `<div class="lg lg5 ${coPt ? 'co-pt' : ''}"><div class="cot-dau" aria-hidden="true"><span>Lớp</span><span>HV</span><span>Chi tiết</span>${coPt ? '<span>Phụ trách</span>' : ''}<span>Hoàn thành</span></div>`
      + muc.map((m) => `<section class="ds ds-lt" aria-label="${m}"><div class="ds-dau"><h3>${m}</h3><span class="don"><b>${ds.filter((v) => v.m === m).length}</b> việc</span></div>${xem.filter((v) => v.m === m).map((v) => dongXong(v, coPt)).join('')}</section>`).join('')
      + (con ? `<button type="button" class="nut nut-nho xem-them" data-a34="lt-them">Xem thêm ${Math.min(con, TRANG_DX)} / ${con} việc</button>` : '') + '</div>';
  }
  return `<div class="luu-tru">${dau}${tabs}${loc}${bang}<div class="cvx" data-cuon="lt"><div class="trai kA">${than}</div></div></div>`;
}
/* 375 · Lưu trữ: dải tab cuộn ngang — mở ra thấy trọn tab trước + tab đang chọn (không cắt giữa chữ) */
const ve07 = ve;
ve = function () { ve07(); const t = $('.tabs-lt .tab[aria-selected="true"]'); if (t && t.previousElementSibling) { const p = t.parentElement; p.scrollLeft += t.previousElementSibling.getBoundingClientRect().left - p.getBoundingClientRect().left; } };
