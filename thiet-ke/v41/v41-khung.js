/* v41 · các khung. Lô demo theo ảnh chủ SP 17/12: Chuyển lớp MB FOU 25 → MB BE 05 · 4 HV, Head Nguyễn Khánh Vy ra quyết định 02/09/26,
   vào lớp mới W3 SEP (14/09/26). Bàn giao = MỘT việc con (GVCN) chứa bước con Bàn giao chung + từng môn (N240). Hôm nay 07/09/26. */

const LO = 'Chuyển lớp · MB FOU 25 → MB BE 05 · 4 HV';
const EM4 = [['Giang Thảo My', 'HV2561'], ['Bùi Đức Anh', 'HV2548'], ['Phan Ngọc Hân', 'HV2570'], ['Trịnh Gia Huy', 'HV2533']];

/* tuyến lô — v: { nay (khoá bước việc này), ban (khoá bước của người xem, ≠ nay), mo (bung bước con Bàn giao), xong (mọi bước xong — xem lại) } */
function buocCL(v = {}) {
  const X = v.xong;
  const B = [
    { k: 'lenh', ten: 'Quyết định chuyển lớp', ai: 'Nguyễn Khánh Vy', vai: 'Head', ct: `${v.hv ?? 4} HV`, moc: 1, st: 'xong', ngay: '02/09/26' },
    'Cùng lúc · 4 bước',
    { k: 'bg', ten: 'GVCN bàn giao', ai: 'Lê Minh Khoa', vai: 'GVCN', ct: X ? '5/5 việc con xong' : '2/5 việc con xong', st: X ? 'xong' : 'dang', ...(X ? { ngay: '10/09/26' } : { han: ['11/09/26'] }) },
    ...(v.mo ? [
      { k: 'bg_chung', ten: 'GVCN bàn giao chung', ai: 'Lê Minh Khoa', vai: 'GVCN', ct: '2/4 HV', st: 'dang', han: ['11/09/26'], chau: 1 },
      { k: 'mon_L', ten: 'Bàn giao môn L', ai: 'Phạm Thu Trang', vai: 'GVBM', ct: '4/4 HV', st: 'xong', ngay: '04/09/26', chau: 1 },
      { k: 'mon_R', ten: 'Bàn giao môn R', ai: 'Phạm Thu Trang', vai: 'GVBM', ct: '1/4 HV', st: 'dang', han: ['11/09/26'], chau: 1 },
      { k: 'mon_W', ten: 'Bàn giao môn W', ai: 'Trần Ngọc Hà', vai: 'GVBM', ct: '4/4 HV', st: 'xong', ngay: '04/09/26', chau: 1 },
      { k: 'mon_S', ten: 'Bàn giao môn S', ai: 'Ngô Bảo Nam', vai: 'GVBM', ct: '0/4 HV', st: 'dang', han: ['11/09/26'], chau: 1 },
    ] : []),
    { k: 'ph_tvv', ten: 'Trao đổi với PH', ai: 'Đặng Minh Châu', vai: 'TVV', ct: X ? '3/3 HV' : '2/3 HV', st: X ? 'xong' : 'dang', ...(X ? { ngay: '08/09/26' } : { han: ['10/09/26'] }) },
    { k: 'ph_head', ten: 'Trao đổi với PH', ai: 'Nguyễn Khánh Vy', vai: 'Head', ct: X ? '1/1 HV' : '0/1 HV', st: X ? 'xong' : 'dang', ...(X ? { ngay: '08/09/26' } : { han: ['10/09/26'] }) },
    { k: 'nhan', ten: 'Nhận thông tin', ai: 'Lương Thu Trang', vai: 'BPXL', ct: v.ctNhan ?? '4 HV', st: X || v.nhanXong ? 'xong' : 'dang', ...(X || v.nhanXong ? { ngay: '08/09/26' } : { han: ['20/09/26'] }) },
    { k: 'vao', ten: 'Vào lớp mới', ai: 'Hệ thống', ct: X ? 'đã tự chuyển' : 'từ W3 SEP · tự chuyển', st: X ? 'xong' : 'cho', ngay: '14/09/26', lk: false },
  ];
  /* đã xong cả tuyến: bước con cũng xong */
  const B2 = X ? B.map((b) => (b.chau ? { ...b, ct: '4/4 HV', st: 'xong', ngay: '10/09/26', han: undefined } : b)) : B;
  return B2.map((b) => (typeof b === 'string' ? b : { ...b, nay: b.k === v.nay, xem: v.xem && b.k === v.nay, ban: v.ban?.includes(b.k) && b.k !== v.nay }));
}
const tuyenCL = (v, ten = LO) => khoiTuyen(ten, buocCL(v));

/* ---------- trang nền theo vai ---------- */
const NEN = {
  head: { ten: 'Nguyễn Khánh Vy', dem: 9, tabs: [['Tất cả', 9, 1], ['Chuyển lớp', 2], ['Vi phạm', 3, 1], ['SOS', 2], ['Duyệt', 2]], tab: 'Chuyển lớp',
    nhom: [['Chuyển lớp', [['MB FOU 25', 'Chuyển lớp · 4 HV', '→ MB BE 05 · từ W3 SEP', '', 1], ['MB FOU 25', 'Trao đổi với PH · 1 HV', 'Trịnh Gia Huy', '10/09/26']]]] },
  gvcn: { ten: 'Lê Minh Khoa', dem: 6, tabs: [['Tất cả', 6], ['Bàn giao', 2], ['Điểm', 2], ['Báo cáo PH', 2]], tab: 'Bàn giao',
    nhom: [['Bàn giao', [['MB FOU 25', 'GVCN bàn giao · 4 HV', '→ MB BE 05 · 2/5 việc con xong', '11/09/26', 1], ['MB FOU 22', 'GVCN bàn giao · 2 HV', '→ MB FT 101 · 0/3 việc con xong', '18/09/26']]]] },
  gvbm: { ten: 'Phạm Thu Trang', dem: 5, tabs: [['Tất cả', 5], ['Bàn giao', 1], ['Điểm', 3], ['Báo cáo PH', 1]], tab: 'Bàn giao',
    nhom: [['Bàn giao', [['MB FOU 25', 'Bàn giao môn R', '1/4 HV', '11/09/26', 1]]]] },
  tvv: { ten: 'Đặng Minh Châu', dem: 7, tabs: [['Tất cả', 7], ['Trao đổi PH', 4], ['Tư vấn', 3]], tab: 'Trao đổi PH',
    nhom: [['Trao đổi với PH', [['MB FOU 25', 'Trao đổi với PH · 3 HV', 'Chuyển lớp → MB BE 05', '10/09/26', 1], ['MB FT 101', 'Trao đổi với PH', 'Vi phạm · WL 2 · Ngô Bảo Châu', '09/09/26']]]] },
  bpxl: { ten: 'Lương Thu Trang', dem: 8, tabs: [['Tất cả', 8], ['Nhận thông tin', 3], ['Lịch thi', 5]], tab: 'Nhận thông tin',
    nhom: [['Nhận thông tin', [['MB BE 05', 'Nhận thông tin · 4 HV', 'từ MB FOU 25 · W3 SEP', '20/09/26', 1], ['MB BE 05, 09', 'Nhận thông tin · 6 HV', 'từ MB FOU 26 · W3 SEP', '20/09/26'], ['MB FT 104', 'Nhận thông tin', 'Đổi GV · Reading', '15/09/26']]]] },
};
const nen = (r, chon = 0) => thanhTren({ ten: NEN[r].ten, so: NEN[r].dem }) + trangCv({ ...NEN[r], nhom: NEN[r].nhom.map(([t, d]) => [t, d.map((x, i) => [...x.slice(0, 4), i === chon ? 1 : 0])]) });
/* xem lại việc đã xong: dòng đã chọn ở danh sách cũng báo xong (không còn hạn chờ) */
const nenXong = (r, dong) => thanhTren({ ten: NEN[r].ten, so: NEN[r].dem - 1 }) + trangCv({ ...NEN[r], dem: NEN[r].dem - 1, tabs: NEN[r].tabs.map((t) => (t[0] === NEN[r].tab || t[0] === 'Tất cả' ? [t[0], t[1] - 1, ...t.slice(2)] : t)), nhom: NEN[r].nhom.map(([t, d]) => [t, [[...dong, 1], ...d.slice(1).map((x) => [...x.slice(0, 4), 0])]]) });
const khung = (r, panel, dt) => (dt ? thanhTrenDt() + panel({ dt: 1 }) : nen(r) + panel({}));

/* =========================================================== A1 · Head — việc chính */
const pnHead = (o) => panelViec({ ...o, ten: 'Chuyển lớp · 4 HV', meta: ['MB FOU 25 → MB BE 05', 'từ W3 SEP (14/09/26)'],
  vt: khoiVt({ lam: 'Theo dõi các việc chuyển lớp tới khi em vào lớp mới. Việc của bạn: <a class="tb-lk" href="#">Trao đổi với PH · Trịnh Gia Huy</a>.',
    tu: { a: 0, b: 4, don: 'việc con xong', phu: 'tự xong khi đủ' }, thuoc: [['Phụ trách', 'Bạn'], ['Theo dõi', '2 người']] }),
  than: `<section class="muc"><div class="muc-dau"><h3>Học viên</h3><span class="nh">4 HV · cùng vào MB BE 05</span></div>
    <p class="em-mot">${EM4.map(([t]) => `<a class="ten" href="#">${t}</a>`).join('<span class="cham">·</span>')}</p></section>`,
  tuyen: tuyenCL({ ban: ['lenh', 'ph_head'] }), nk: 3 });

/* =========================================================== A2 · GVCN — Bàn giao (việc con, chứa bước con) */
const pnGvcn = (o, xong) => panelViec({ ...o, ten: 'GVCN bàn giao · 4 HV', con: LO, meta: ['Chuyển lớp · MB FOU 25 → MB BE 05', 'GVCN'],
  vt: khoiVt({ lam: 'Ghi bàn giao chung từng HV rồi Xác nhận. Phần môn do GVBM ghi.',
    tu: xong ? { a: 5, b: 5, du: 1, don: 'việc con xong', phu: 'đủ HV, đủ môn' } : { a: 2, b: 5, don: 'việc con xong', phu: 'còn: chung 2 HV · môn R, S' },
    thuoc: xong ? [['Phụ trách', 'Lê Minh Khoa'], ['Hạn', '11/09/26']] : [['Phụ trách', 'Bạn', 1], ['Hạn', '11/09/26', 1]] }),
  than: xong ? thanGvcnXong() : `<section class="muc"><div class="muc-dau"><h3>GVCN bàn giao chung</h3><span class="nh">bấm HV để ghi</span></div>
    <div class="bg2"><div class="ds-em">${EM4.map(([t], i) => `<button type="button" aria-current="${i === 2}"><span role="img" class="dau-em${i < 2 ? ' xong' : i === 2 ? ' nhap' : ''}" aria-label="${i < 2 ? 'Đã xác nhận' : i === 2 ? 'Có nháp' : 'Chưa ghi'}">${i < 2 ? ic('i-check') : ''}</span>${t}<small>${['L R W S · 4/4 môn', 'L W · 2/4 môn', 'L W · 2/4 môn', 'L W · 2/4 môn'][i]}</small></button>`).join('')}</div>
    <div class="phieu"><div class="p-dau"><b>Phan Ngọc Hân</b><span class="nh">HV2570 · → MB BE 05 · từ W3 SEP</span></div>
      <div class="p-truong"><span class="k">Tình hình chung</span><div class="o-nx nhap">Em chăm, hay ngại hỏi; cần GV mới gọi phát biểu sớm để em quen lớp.</div><span class="luu">Nháp · đã lưu 09:42</span></div>
      <div class="p-truong"><span class="k">Lưu ý cho GVCN mới</span><div class="o-nx trong">Ghi điều GVCN lớp mới cần biết (không bắt buộc)</div></div>
      <div class="p-truong"><span class="k">Phần môn (GVBM ghi)</span><div class="p-mon"><span class="xong">${ic('i-check')}<b>L</b> Phạm Thu Trang</span><span class="cho"><b>R</b> Phạm Thu Trang</span><span class="xong">${ic('i-check')}<b>W</b> Trần Ngọc Hà</span><span class="cho"><b>S</b> Ngô Bảo Nam</span></div></div>
      <div class="p-chan"><button class="nut nut-chinh">Xác nhận bàn giao · Phan Ngọc Hân</button><span class="nh">sau em này còn Trịnh Gia Huy</span></div></div></div></section>`,
  tuyen: tuyenCL(xong ? { nay: 'bg', mo: 1, xong: 1 } : { nay: 'bg', mo: 1, ban: ['bg_chung'] }), bl: 1, nk: xong ? 9 : 4,
  chan: xong ? {} : { chinh: 'Xác nhận · Phan Ngọc Hân' } });
/* đã xong (N238): cùng khung, phiếu chỉ đọc của em đang chọn, không nút */
function thanGvcnXong() {
  return `<div class="bao-xong" role="status">${ic('i-check')}<span><b>Đã hoàn thành</b> · tự xong khi đủ 4 HV, đủ 4 môn · 10/09/26 16:20</span></div>
  <section class="muc"><div class="muc-dau"><h3>GVCN bàn giao chung</h3><span class="nh">bấm HV để xem</span></div>
    <div class="bg2"><div class="ds-em">${EM4.map(([t], i) => `<button type="button" aria-current="${i === 2}"><span role="img" class="dau-em xong" aria-label="Đã xác nhận">${ic('i-check')}</span>${t}<small>L R W S · 4/4 môn</small></button>`).join('')}</div>
    <div class="phieu"><div class="p-dau"><b>Phan Ngọc Hân</b><span class="nh">HV2570 · → MB BE 05 · từ W3 SEP</span></div>
      <div class="p-truong"><span class="k">Tình hình chung</span><div class="o-nx">Em chăm, hay ngại hỏi; cần GV mới gọi phát biểu sớm để em quen lớp.</div></div>
      <div class="p-truong"><span class="k">Lưu ý cho GVCN mới</span><div class="o-nx">PH muốn GV gọi lại sau buổi đầu.</div></div>
      <div class="p-truong"><span class="k">Phần môn (GVBM ghi)</span><div class="p-mon">${[['L', 'Phạm Thu Trang'], ['R', 'Phạm Thu Trang'], ['W', 'Trần Ngọc Hà'], ['S', 'Ngô Bảo Nam']].map(([m, g]) => `<span class="xong">${ic('i-check')}<b>${m}</b> ${g}</span>`).join('')}</div></div>
      <div class="p-chan"><span class="luu da">${ic('i-check')}Đã xác nhận · 09/09/26</span><span class="nh">sửa được: bấm vào ô</span></div></div></div></section>`;
}

/* =========================================================== A3 · GVBM — Bàn giao môn R (bước con của Bàn giao) */
const NX_R = [['Đọc nhanh, hay bỏ sót câu hỏi True/False/Not Given — nhắc đọc kỹ đề.', 'xong'], ['', 'dang'], ['', ''], ['Đọc chậm nhưng chắc; nên luyện skimming.', 'loi']];
const pnGvbm = (o) => panelViec({ ...o, ten: 'Bàn giao môn R · 4 HV', con: 'GVCN bàn giao · 4 HV', meta: ['Chuyển lớp · MB FOU 25 → MB BE 05', 'GVBM Reading'],
  vt: khoiVt({ lam: 'Ghi một câu nhận xét Reading cho từng HV để GV lớp mới nắm. Tự lưu khi rời ô.',
    tu: { a: 1, b: 4, don: 'HV đã ghi', phu: 'tự xong khi đủ' }, thuoc: [['Phụ trách', 'Bạn'], ['Hạn', '11/09/26', 1]] }),
  than: `<section class="muc"><div class="muc-dau"><h3>Học viên</h3><span class="nh">4 HV</span></div>
    <div class="be gvbm"><div class="be-h"><span></span><span>Học viên</span><span>Nhận xét Reading</span></div>
    ${EM4.map(([t, ma], i) => `<div class="be-r"><span role="img" class="dau-em${NX_R[i][1] === 'xong' ? ' xong' : ''}" aria-label="${NX_R[i][1] === 'xong' ? 'Đã ghi' : 'Chưa ghi'}">${NX_R[i][1] === 'xong' ? ic('i-check') : ''}</span>
      <span><a class="ten" href="#">${t}</a><br><span class="nh">${ma}</span></span>
      <span><div class="o-nx${NX_R[i][0] ? '' : ' trong'}${NX_R[i][1] === 'dang' ? ' dang' : ''}">${NX_R[i][0] || (NX_R[i][1] === 'dang' ? 'Hay đoán khi gặp từ mới|' : 'Một câu về Reading của em')}</div>${NX_R[i][1] === 'xong' ? '<div class="luu">Đã lưu 05/09 · 20:14</div>' : NX_R[i][1] === 'dang' ? '<div class="luu">Đang gõ · tự lưu khi rời ô</div>' : NX_R[i][1] === 'loi' ? '<div class="luu loi">Chưa lưu được · mất mạng <button class="nut nut-nho">Thử lại</button></div>' : ''}</span></div>`).join('')}</div></section>`,
  tuyen: tuyenCL({ nay: 'mon_R', mo: 1, ban: ['mon_L'] }), nk: 2 });

/* =========================================================== A4 · TVV — Trao đổi với PH (lô 3 HV) */
const PH = [['Giang Thảo My', 'xong', 'Đã báo mẹ 05/09 · đồng ý, hỏi giờ học mới'], ['Bùi Đức Anh', 'xong', 'Đã báo bố 05/09 · không ý kiến'], ['Phan Ngọc Hân', 'mo', '']];
const pnTvv = (o) => panelViec({ ...o, ten: 'Trao đổi với PH · 3 HV', con: LO, meta: ['Chuyển lớp · MB FOU 25 → MB BE 05', 'từ W3 SEP'],
  vt: khoiVt({ lam: 'Báo PH việc em chuyển sang MB BE 05 từ W3 SEP (14/09/26); ghi PH nói gì vào Kết quả từng HV.',
    tu: { a: 2, b: 3, don: 'HV xong', phu: 'tự xong khi đủ' }, thuoc: [['Phụ trách', 'Bạn', 1], ['Hạn', '10/09/26', 1]] }),
  than: `<section class="muc"><div class="muc-dau"><h3>Học viên</h3><span class="nh">bấm HV để ghi Kết quả</span></div>
    <div class="be ph"><div class="be-h"><span></span><span>Học viên</span><span>PH</span><span>Kết quả</span></div>
    ${PH.map(([t, st, kq], i) => `<div class="be-r${st === 'mo' ? ' mo-r' : ''}"><span role="img" class="dau-em${st === 'xong' ? ' xong' : ''}" aria-label="${st === 'xong' ? 'Xong' : 'Chưa xong'}">${st === 'xong' ? ic('i-check') : ''}</span>
      <a class="ten" href="#">${t}</a><span class="nh">${['Mẹ · 0912 *** 418', 'Bố · 0903 *** 552', 'Mẹ · 0988 *** 207'][i]}</span><span class="nh">${kq || (st === 'mo' ? '' : '—')}</span>
      ${st === 'mo' ? `<div class="be-mo"><div class="o-nx dang">PH ghi nhận, muốn GV mới gọi lại sau buổi đầu|</div><div class="hang-nut"><button class="nut nut-chinh">${ic('i-check')}Xong · Phan Ngọc Hân</button><span class="nh">Kết quả tự lưu</span></div></div>` : ''}</div>`).join('')}</div></section>`,
  tuyen: tuyenCL({ nay: 'ph_tvv' }), nk: 3 });

/* =========================================================== A7 · GVCN bấm bước "Trao đổi với PH" (TVV) trong tuyến → mở xem tại chỗ (RC02, N152) */
const pnTvvXem = (o) => panelViec({ ...o, ten: 'Trao đổi với PH · 3 HV', ve: 'GVCN bàn giao · 4 HV', chiXem: 1, meta: ['Chuyển lớp · MB FOU 25 → MB BE 05', 'TVV Đặng Minh Châu'],
  vt: khoiVt({ lam: 'TVV báo PH việc em chuyển sang MB BE 05 từ W3 SEP; ghi PH nói gì vào Kết quả từng HV.',
    tu: { a: 2, b: 3, don: 'HV xong', phu: 'tự xong khi đủ' }, thuoc: [['Phụ trách', 'Đặng Minh Châu'], ['Hạn', '10/09/26']] }),
  than: `<section class="muc"><div class="muc-dau"><h3>Học viên</h3><span class="nh">3 HV</span></div>
    <div class="be ph xem"><div class="be-h"><span></span><span>Học viên</span><span>Kết quả</span></div>
    ${PH.map(([t, st, kq]) => `<div class="be-r"><span role="img" class="dau-em${st === 'xong' ? ' xong' : ''}" aria-label="${st === 'xong' ? 'Xong' : 'Chưa xong'}">${st === 'xong' ? ic('i-check') : ''}</span>
      <a class="ten" href="#">${t}</a><span class="nh">${kq || '—'}</span></div>`).join('')}</div></section>`,
  tuyen: tuyenCL({ nay: 'ph_tvv', xem: 1, ban: ['bg'] }), nk: 3, chan: { tiep: false } });

/* =========================================================== A5 · BPXL — Nhận thông tin (một lớp đích) */
const LICH = [['MT2 · W4 SEP', 'di', 'đi theo HV'], ['MT2 · W4 SEP', 'di', 'đi theo HV'], ['MT2 · W4 SEP', 'o-lai', 'ở lại lớp cũ, cần xếp'], ['MT2 · W5 SEP', 'di', 'đi theo HV']];
const bangBpxl = (ds) => `<div class="be bpxl"><div class="be-h"><span>Học viên</span><span>Vào tuần</span><span>Lịch đã xếp</span></div>${ds}</div>`;
const dongBpxl = ([t, ma], i, tuan = i === 3 ? 'W4 SEP' : 'W3 SEP', xong) => `<div class="be-r"><span><a class="ten" href="#">${t}</a><br><span class="nh">${ma}</span></span><span>${tuan}</span>
  <span class="lich"><span><b>${LICH[i][0].split(' · ')[0]}</b> · ${LICH[i][0].split(' · ')[1]} · ${LICH[i][1] === 'o-lai' && xong ? '<span class="di">đã xếp lại ở lớp mới</span>' : `<span class="${LICH[i][1]}">${LICH[i][2]}</span>`}</span>${LICH[i][1] === 'o-lai' && !xong ? '<a class="nut nut-nho xep" href="#">Xếp lịch ›</a>' : ''}</span></div>`;
const pnBpxl = (o, xong) => panelViec({ ...o, ten: 'Nhận thông tin · MB BE 05 · 4 HV', meta: ['Chuyển lớp · từ MB FOU 25', '4 HV vào MB BE 05'],
  vt: khoiVt({ lam: xong ? 'Đã xem lịch thi của HV chuyển vào và xếp lại bài còn ở lớp cũ.' : 'Xem lịch thi của HV chuyển vào; xếp lại bài còn ở lớp cũ rồi bấm Hoàn thành.', ht: xong ? 'xong' : 'chua', nhac: xong ? '' : 'còn 1 bài cần xếp',
    thuoc: [['Phụ trách', xong ? 'Lương Thu Trang' : 'Bạn', !xong], ['Hạn', '20/09/26', !xong]] }),
  than: `${xong ? `<div class="bao-xong" role="status">${ic('i-check')}<span><b>Đã hoàn thành</b> · Lương Thu Trang · 08/09/26 10:15</span></div>` : ''}
    <section class="muc"><div class="muc-dau"><h3>Học viên</h3><span class="nh">4 HV</span></div>${bangBpxl(EM4.map((e, i) => dongBpxl(e, i, undefined, xong)).join(''))}</section>`,
  tuyen: tuyenCL(xong ? { nay: 'nhan', xong: 1 } : { nay: 'nhan' }), nk: xong ? 5 : 2 });

/* =========================================================== A6 · BPXL — hai lớp đích, cùng một BPXL → một việc (N240) */
const EM6 = [...EM4, ['Hồ Minh Khôi', 'HV2575'], ['Đoàn Tuệ Lâm', 'HV2580']];
const LO6 = 'Chuyển lớp · MB FOU 25 → MB BE 05, MB BE 09 · 6 HV';
const pnBpxl2 = (o) => panelViec({ ...o, ten: 'Nhận thông tin · 2 lớp · 6 HV', meta: ['Chuyển lớp · từ MB FOU 25', 'MB BE 05 · MB BE 09'],
  vt: khoiVt({ lam: 'Xem lịch thi của HV chuyển vào hai lớp; xếp lại bài còn ở lớp cũ rồi bấm Hoàn thành.', ht: 'chua', nhac: 'còn 1 bài cần xếp', thuoc: [['Phụ trách', 'Bạn', 1], ['Hạn', '20/09/26', 1]] }),
  than: `<section class="muc"><div class="muc-dau"><h3>Học viên</h3><span class="nh">6 HV · 2 lớp</span></div>${bangBpxl(
    `<div class="be-nhom">MB BE 05 <span class="nh">4 HV</span></div>${EM4.map((e, i) => dongBpxl(e, i)).join('')}
     <div class="be-nhom">MB BE 09 <span class="nh">2 HV</span></div>${EM6.slice(4).map((e, i) => dongBpxl(e, i, 'W3 SEP')).join('')}`)}</section>`,
  tuyen: khoiTuyen(LO6, buocCL({ nay: 'nhan', ctNhan: '6 HV · 2 lớp', hv: 6 })), nk: 2 });

/* A6: danh sách chỉ một dòng cho cả lô 6 HV (đã gộp) */
const nenA6 = () => thanhTren({ ten: NEN.bpxl.ten, so: 7 }) + trangCv({ ...NEN.bpxl, dem: 7, tabs: [['Tất cả', 7], ['Nhận thông tin', 2], ['Lịch thi', 5]],
  nhom: [['Nhận thông tin', [['MB BE 05, 09', 'Nhận thông tin · 6 HV', 'từ MB FOU 25 · W3 SEP', '20/09/26', 1], ['MB FT 104', 'Nhận thông tin', 'Đổi GV · Reading', '15/09/26', 0]]]] });

/* =========================================================== C1 · Vi phạm — TVV Trao đổi với PH (việc con) */
const BUOC_VP = [
  { ten: 'Xử lý vi phạm', ai: 'Trần Ngọc Hà', vai: 'GVCN', ct: 'WL 2 · nâng bậc', st: 'xong', ngay: '25/11/26' },
  { ten: 'Head duyệt', ai: 'Nguyễn Khánh Vy', vai: 'Head', ct: 'Duyệt WL 2', st: 'xong', ngay: '27/11/26' },
  'Cùng lúc · 2 bước',
  { ten: 'Đã thực hiện', ai: 'Trần Ngọc Hà', vai: 'GVCN', st: 'dang', han: ['09/09/26', 'gan'] },
  { ten: 'Trao đổi với PH', ai: 'Đặng Minh Châu', vai: 'TVV', ct: 'Vi phạm · WL 2', st: 'dang', han: ['09/09/26', 'gan'], nay: 1 },
];
const pnVp = (o) => panelViec({ ...o, ten: 'Trao đổi với PH · Ngô Bảo Châu', con: 'Vi phạm · Ngô Bảo Châu · WL 2', meta: ['MB FT 101', 'Vi phạm · WL 2'],
  vt: khoiVt({ lam: 'Báo PH em lên WL 2 (thiếu bài tập lặp lại); ghi PH nói gì vào Kết quả rồi bấm Hoàn thành.', ht: 'chua', nhac: 'chưa ghi Kết quả',
    thuoc: [['Phụ trách', 'Bạn', 1], ['Hạn', '09/09/26 · còn 2 ngày', 1]] }),
  than: `<section class="muc"><div class="muc-dau"><h3>Kết quả</h3><span class="nh">Mẹ · 0912 *** 330</span></div><div class="o-nx trong" style="min-height:72px">Ghi PH nói gì, hẹn gì</div></section>`,
  tuyen: khoiTuyen('Vi phạm · Ngô Bảo Châu · WL 2', BUOC_VP), bl: 2, nk: 4 });

/* =========================================================== C2 · SOS — GVCN Trao đổi ngắn với HV */
const BUOC_SOS = [
  { ten: 'Lên SOS 3', ai: 'Hệ thống', ct: 'MT2 · Overall 4.5', st: 'xong', ngay: '31/08/26', lk: false },
  'Cùng lúc · 3 bước',
  { ten: 'Trao đổi ngắn với HV', ai: 'Trần Ngọc Hà', vai: 'GVCN', st: 'dang', han: ['09/09/26', 'gan'], nay: 1 },
  { ten: 'Trao đổi với PH', ai: 'Phan Mai', vai: 'TVV', ct: 'Trao đổi gia đình', st: 'dang', han: ['09/09/26', 'gan'] },
  { ten: 'Xếp lịch họp', ai: 'Lương Thu Trang', vai: 'BPXL', ct: 'Họp CX / GĐCN', st: 'xong', ngay: '03/09/26' },
  'Sau khi xếp lịch họp',
  { ten: 'CX ghi kết quả họp', ai: 'Lê Thanh Bình', vai: 'CX', st: 'dang', han: ['11/09/26'] },
];
const pnSos = (o) => panelViec({ ...o, ten: 'Trao đổi ngắn với HV · Nguyễn Minh An', con: 'SOS · Nguyễn Minh An', meta: ['MB FT 101', 'SOS 3'],
  vt: khoiVt({ lam: 'Nói chuyện ngắn với em về điểm MT2 thấp (Overall 4.5, kỳ vọng 5.5); ghi em nói gì vào Kết quả rồi bấm Hoàn thành.', ht: 'chua', nhac: 'chưa ghi Kết quả',
    thuoc: [['Phụ trách', 'Bạn', 1], ['Theo dõi', '4 người'], ['Hạn', '09/09/26 · còn 2 ngày', 1]] }),
  than: `<section class="muc"><div class="muc-dau"><h3>Kết quả</h3></div><div class="o-nx trong" style="min-height:72px">Ghi em nói gì, hẹn gì</div></section>`,
  tuyen: khoiTuyen('SOS · Nguyễn Minh An', BUOC_SOS), bl: 1, nk: 3 });

const NEN_C = {
  tvv: { ...NEN.tvv, nhom: [['Trao đổi với PH', [['MB FT 101', 'Trao đổi với PH', 'Vi phạm · WL 2 · Ngô Bảo Châu', '09/09/26', 1], ['MB FOU 25', 'Trao đổi với PH · 3 HV', 'Chuyển lớp → MB BE 05', '10/09/26']]]] },
  gvcn: { ten: 'Trần Ngọc Hà', dem: 7, tabs: [['Tất cả', 7], ['SOS', 2], ['Vi phạm', 2], ['Điểm', 3]], tab: 'SOS', nhom: [['SOS', [['MB FT 101', 'Trao đổi ngắn với HV', 'Nguyễn Minh An · SOS 3', '09/09/26', 1], ['MB FT 101', 'Đã thực hiện', 'Ngô Bảo Châu · WL 2', '09/09/26']]]] },
};
const nenC = (r) => thanhTren({ ten: NEN_C[r].ten, so: NEN_C[r].dem }) + trangCv(NEN_C[r]);

/* ---------------- ghi chú chung ---------------- */
const G_KHUNG = `<p><b>Khung một kiểu cho mọi việc trong tuyến</b> (đọc từ trên xuống = 3 câu hỏi của người mở):</p>
<ol style="margin:0;padding-left:18px"><li><b>Tôi đang ở việc nào?</b> Đầu panel: tên việc + dòng phụ (lô / lớp). Việc con có nút "‹ Quay lại việc chính" (L16, N242).</li>
<li><b>Tôi phải làm gì, xong bằng gì?</b> Khối "Việc của tôi" ngay dưới đầu: câu "Việc cần làm" máy điền + <b>nút Hoàn thành</b> (bật / tắt) hoặc <b>tiến độ tự xong</b> (n / m HV) + Phụ trách · Hạn. Luôn trong màn đầu, không cuộn.</li>
<li><b>Làm ở đâu?</b> Nội dung làm của bước này (bảng em CHỈ cột bước này cần) — trước Tuyến.</li>
<li><b>Mọi người tới đâu?</b> MỘT khối Tuyến việc; bước của việc đang mở tô "Việc này".</li></ol>
<p>Rồi Bình luận · Nhật ký (gập). Chân: Đóng · Việc tiếp ›.</p>`;
const G_TUYEN = `<p><b>Đánh dấu trong Tuyến</b> (không chỉ bằng màu):</p><ul>
<li><b>Việc này</b>: vạch trái + nền nhạt + dấu vòng-trong-vòng to hơn + chip chữ "Việc này" + tên đậm, không link (đọc màn: aria-current="step").</li>
<li>Đang làm của người khác: vòng viền + chấm nhỏ, <b>không nền, chữ thường</b> (web nay mọi bước đang làm đều nền + đậm → "cùng một kiểu").</li>
<li>Bước của bạn ở chỗ khác: người = "<b>Bạn</b>", tên bước là link mở việc đó. ✓ xong · ○ nét đứt chưa tới.</li></ul>`;

MK.push(
  { id: 'a1', p: 'a', n: '1440', t: 'A1 · Head — việc chính Chuyển lớp', k: () => khung('head', pnHead), g: `${G_KHUNG}
    <p><b>Việc chính</b> không có nút Hoàn thành: tự xong khi đủ 4 việc con ("0 / 4 việc con xong"). Đầu Tuyến đếm cùng mẫu số ("0 / 4 việc xong": không đếm Quyết định, bước Hệ thống, bước con). Tuyến không có chip "Việc này": không bước nào là chính việc đang mở (RC06 "nếu có"); bước của Head là việc khác, bấm được → ghi "<b>Bạn</b>" đậm + link, các bước người khác chỉ ghi tên người (không "Đang ở bước này"); bước Head tự làm (Trao đổi với PH · 1 HV — em không có TVV) hiện "<b>Bạn</b>" + link.</p>
    <p>Học viên: 4 em cùng vào MB BE 05 → một dòng tên (không bảng nhiều cột lặp cùng giá trị).</p>${G_TUYEN}` },
  { id: 'a2', p: 'a', n: '1440', t: 'A2 · GVCN — Bàn giao (có bước con)', k: () => khung('gvcn', pnGvcn), g: `<p><b>Bàn giao = MỘT việc con, GVCN phụ trách</b> (N240), trong có bước con: GVCN bàn giao chung + từng môn (GVBM).</p>
    <ul><li>Khối việc của tôi: <b>2 / 5 việc con xong</b> · còn: chung 2 HV · môn R, S — cùng số với dòng tuyến (một bộ đếm). Nút làm = "Xác nhận bàn giao · tên HV" trong phiếu (mẫu F giữ nguyên) — thấy ngay màn đầu.</li>
    <li>Phiếu có ô "Phần môn (GVBM ghi)": ✓ môn đã ghi · khung nét đứt môn chưa ghi + tên GVBM — GVCN biết đang chờ ai.</li>
    <li>Tuyến: bước cha <b>GVCN bàn giao = Việc này</b> (chi tiết "2/5 việc con xong"), bước con thụt một bậc ngay dưới: GVCN bàn giao chung + từng môn. "Cùng lúc · 4 bước" không đếm bước con (PR-20b) (chỉ bung trong panel của nhánh này; panel khác thấy một dòng "GVCN bàn giao · 2/5 việc con xong").</li>
    <li>Bỏ: cột Tuyến chấm trong bảng em, tuyến thứ hai mở theo từng em.</li></ul>` },
  { id: 'a7', p: 'a', n: '1440', t: 'A7 · GVCN bấm bước TVV trong tuyến — mở xem tại chỗ', k: () => khung('gvcn', pnTvvXem), g: `<p><b>RC02</b> (web hiện: bấm bước "Trao đổi với PH" thì panel đóng, rơi về danh sách). Mong muốn (N152): <b>mở việc đó ngay trong panel, chỉ đọc</b>, có "‹ Quay lại" về đúng việc đang làm (GVCN bàn giao) — không đóng panel, không đổi trang.</p>
    <ul><li>Chip "Chỉ xem" cạnh Quay lại; không nút làm, không ô gõ, Phụ trách / Hạn là chữ thường (không ▾). Không có cột SĐT PH (không phải việc của GVCN).</li>
    <li>Tuyến: bước đang mở xem = "Việc này" (không ghi "Bạn" vì không phải việc của mình); bước của mình (GVCN bàn giao) = "Bạn" + link về.</li>
    <li>Không có quyền xem bước đó → tên bước là chữ thường (không link) + tên người, không đóng panel.</li></ul>` },
  { id: 'a3', p: 'a', n: '1440', t: 'A3 · GVBM — Bàn giao môn R (bước con)', k: () => khung('gvbm', pnGvbm), g: `<p>Việc con của GVCN bàn giao. "‹ Quay lại việc chính" về <b>GVCN bàn giao</b> (việc cha trực tiếp).</p>
    <ul><li>Bảng chỉ 2 cột cần: Học viên · Nhận xét Reading (ô gõ, tự lưu khi rời ô). Dấu ✓ đầu dòng = đã ghi.</li>
    <li>Không nút Hoàn thành: <b>1 / 4 HV đã ghi · tự xong khi đủ</b>. Trạng thái lưu từng ô: Đã lưu · Đang gõ · <b>Chưa lưu được + Thử lại</b> (chữ vẫn giữ, không mất).</li>
    <li>Tuyến: bước con "Bàn giao môn R" = Việc này; "Bàn giao môn L" cũng của chị Trang → "Bạn" + link.</li></ul>` },
  { id: 'a4', p: 'a', n: '1440', t: 'A4 · TVV — Trao đổi với PH (lô 3 HV)', k: () => khung('tvv', pnTvv), g: `<p>Lô Trao đổi với PH (N171, N243): mỗi HV một dòng — dấu ○ / ✓ · tên · PH · kết quả ngắn. <b>Không chữ "Chưa báo"</b> (N243 ①).</p>
    <ul><li>Lý do ("Chuyển lớp → MB BE 05 · W3 SEP") giống nhau cả lô → lên câu "Việc cần làm", không lặp thành cột.</li>
    <li>HV chưa xong đầu tiên mở sẵn: ô Kết quả + nút <b>Xong · tên HV</b> (Xong → HV kế tiếp tự mở, như web).</li>
    <li><b>2 / 3 HV xong · tự xong khi đủ</b>. Một lối vào tuyến: khối Tuyến việc (N243 ②) — bỏ link "Tuyến · Nhật ký ›" trên từng dòng.</li></ul>` },
  { id: 'a5', p: 'a', n: '1440', t: 'A5 · BPXL — Nhận thông tin (một lớp)', k: () => khung('bpxl', pnBpxl), g: `<p><b>Ảnh chủ SP chê</b>: tuyến lô ở đầu + bảng em có cột chấm Tuyến + mở em lại ra tuyến thứ hai, nút khuất. Sửa:</p>
    <ul><li>Nút <b>○ Hoàn thành</b> (viền xanh, đọc là nút cần bấm) ngay khối đầu. Web nay ghi "○ Đang làm" xám → đọc như trạng thái, lại bị cuộn khuất.</li>
    <li>"Từ lớp" cố định cả việc → lên dòng phụ đầu panel. Bảng chỉ: <b>Học viên · Vào tuần · Lịch đã xếp</b> (Vào tuần giữ cột: em trong cùng lô có thể khác tuần — Trịnh Gia Huy W4 SEP).</li>
    <li>Lịch: "đi theo HV" xanh · "ở lại lớp cũ — cần xếp" vàng + chữ (không chỉ màu).</li>
    <li>Bỏ cột Tuyến chấm, khay tuyến từng em. Tiến độ lô nằm ở Tuyến (GVCN bàn giao 2/5 việc con xong, TĐ PH 2/3 HV…).</li></ul>` },
  { id: 'a6', p: 'a', n: '1440', t: 'A6 · BPXL — hai lớp đích gộp một việc', k: () => nenA6() + pnBpxl2({}), g: `<p>Cùng lô, hai lớp đích, <b>cùng một BPXL → MỘT việc</b> (N240 "cho 1 task con thôi"). Rõ vì bảng chia nhóm theo lớp đích: dòng đầu nhóm "MB BE 05 · 4 HV" / "MB BE 09 · 2 HV". Một nút Hoàn thành cho cả hai lớp.</p>
    <p><b>Không gộp</b> (tách việc) khi: hai lớp đích khác BPXL, hoặc cùng lớp đích nhận em từ hai lô khác (khác Quyết định, khác tuyến) — gộp sẽ phải vẽ 2 tuyến trong một panel → rối (N245 ⑤). [XM]</p>` },
  { id: 'b1', p: 'b', n: '1440', t: 'B1 · Nhận thông tin đã xong — xem lại (hôm nay 15/09/26)', k: () => nenXong('bpxl', ['MB BE 05', 'Nhận thông tin · 4 HV', 'từ MB FOU 25 · W3 SEP', '✓ 08/09/26']) + pnBpxl({}, 1), g: `<p><b>N238</b>: xem lại việc đã xong = CÙNG khung lúc làm, gắn cố định với lần chuyển này.</p>
    <ul><li>Nút Hoàn thành ở trạng thái bật (xanh đặc ✓) — bấm lại = mở lại (như mọi việc, có Hoàn tác).</li><li>Dải "Đã hoàn thành · người · giờ". Dòng ở danh sách trái báo ✓ ngày xong, số việc đang làm giảm 1. HV đã xếp lại ghi "đã xếp lại ở lớp mới".</li>
    <li>Tuyến đủ bước, ai, ngày — các bước khác xong / còn mở vẫn hiện đúng; "Việc này" đổi dấu ✓ xanh, vẫn chip.</li>
    <li>Không khối rỗng (N242): không "Hạn: Chưa có hạn", không "Chờ xử lý 0".</li></ul>` },
  { id: 'b2', p: 'b', n: '1440', t: 'B2 · GVCN bàn giao đã xong — xem lại', k: () => nenXong('gvcn', ['MB FOU 25', 'GVCN bàn giao · 4 HV', '→ MB BE 05 · 5/5 việc con xong', '✓ 10/09/26']) + pnGvcn({}, 1), g: `<p>Việc con đã xong vẫn có <b>"‹ Quay lại việc chính"</b> (PR-20b, dữ liệu <code>khung</code>).</p>
    <ul><li>Tự xong: "4 / 4 HV đã xác nhận · đủ HV, đủ môn" + dải Đã hoàn thành. Không nút Hoàn thành (việc tự xong).</li>
    <li>Phiếu chỉ đọc theo em; bấm ô để sửa (lưu ngay, có Hoàn tác).</li>
    <li>Tuyến: bước cha "GVCN bàn giao · 5/5 việc con xong" = Việc này (dấu ✓ xanh, vẫn chip); bước con xong cả.</li></ul>` },
  { id: 'c1', p: 'c', n: '1440', t: 'C1 · Vi phạm — TVV Trao đổi với PH', k: () => nenC('tvv') + pnVp({}), g: `<p>Cùng khung ở tuyến Xử lý vi phạm (một lần xử lý = một việc chính, N238). Việc con của TVV: "‹ Quay lại việc chính" (N242) · Việc cần làm · nút Hoàn thành · ô Kết quả · Tuyến có "Việc này".</p>
    <p>"Đã thực hiện" của GVCN cũng đang làm → vòng + chấm, không nền — phân biệt rõ với "Việc này".</p>` },
  { id: 'c2', p: 'c', n: '1440', t: 'C2 · SOS — GVCN Trao đổi ngắn với HV', k: () => nenC('gvcn') + pnSos({}), g: '<p>Tuyến SOS 3: 3 việc đang cùng lúc, chỉ một dòng "Việc này". Lý do (điểm, kỳ vọng) vào câu Việc cần làm; chi tiết điểm mở ở bước "Lên SOS 3".</p>' },
  { id: 'm1', p: 'a', n: '375', t: 'a375-1 · Head — việc chính', k: () => khung('head', pnHead, 1), g: '<p>Panel toàn màn. Tuyến: tên bước một dòng, người + hạn dòng dưới (như web). Không nút Hoàn thành (tự xong).</p>' },
  { id: 'm2', p: 'a', n: '375', t: 'a375-2 · GVCN — Bàn giao', k: () => khung('gvcn', pnGvcn, 1), g: '<p>Danh sách em thành hàng chạm ngang trên phiếu; nút Xác nhận ngay dưới ô ghi.</p>' },
  { id: 'm3', p: 'a', n: '375', t: 'a375-3 · GVBM — Bàn giao môn R', k: () => khung('gvbm', pnGvbm, 1), g: '<p>Mỗi HV: tên + ô nhận xét bên dưới.</p>' },
  { id: 'm11', p: 'a', n: '375', t: 'a375-7 · GVCN mở xem bước TVV', k: () => khung('gvcn', pnTvvXem, 1), g: '<p>Như A7: Quay lại về GVCN bàn giao.</p>' },
  { id: 'm4', p: 'a', n: '375', t: 'a375-4 · TVV — Trao đổi với PH', k: () => khung('tvv', pnTvv, 1), g: '<p>Dòng HV: tên, PH, kết quả dưới; HV đang mở có ô Kết quả + nút Xong.</p>' },
  { id: 'm5', p: 'a', n: '375', t: 'a375-5 · BPXL — một lớp', k: () => khung('bpxl', pnBpxl, 1), g: '<p>Nút ○ Hoàn thành 44 px ngay dưới câu Việc cần làm — trong màn đầu.</p>' },
  { id: 'm6', p: 'a', n: '375', t: 'a375-6 · BPXL — hai lớp gộp', k: () => thanhTrenDt() + pnBpxl2({ dt: 1 }), g: '<p>Nhóm theo lớp đích giữ ở 375.</p>' },
  { id: 'm7', p: 'b', n: '375', t: 'b375 · Đã xong — xem lại', k: () => thanhTrenDt() + pnBpxl({ dt: 1 }, 1), g: '<p>Như B1.</p>' },
  { id: 'm10', p: 'b', n: '375', t: 'b375-2 · GVCN bàn giao đã xong', k: () => khung('gvcn', (o) => pnGvcn(o, 1), 1), g: '<p>Như B2.</p>' },
  { id: 'm8', p: 'c', n: '375', t: 'c375-1 · Vi phạm', k: () => thanhTrenDt() + pnVp({ dt: 1 }), g: '<p>Như C1.</p>' },
  { id: 'm9', p: 'c', n: '375', t: 'c375-2 · SOS', k: () => thanhTrenDt() + pnSos({ dt: 1 }), g: '<p>Như C2.</p>' },
);
