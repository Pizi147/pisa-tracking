/* v33 · Góp ý GV 03/12 — C (form Xác nhận PA / Kết quả PA gọn) + E (Case/PA trong việc chính SOS).
   Chạy SAU ../v30/v30.js: dùng lại khung panel, danh sách, lịch sử; chỉ thay thân Case (thanCase), panel SOS cha và thêm vài thao tác.
   gx = biến thể của mục lục · ve2 = việc để "‹" quay về (Case ↔ SOS). */
Object.assign(MAC_DINH, { gx: null, ve2: null });

/* ---------- dữ liệu thêm (HV Nguyễn Minh An · SOS 3 · MT2 W4 NOV: R −1.5 · W −1.0 · L −0.5) ---------- */
(() => {
  const k2 = VIEC.find((v) => v.id === 'k2'); k2.hv = k2.hv.filter((h) => h !== 'Nguyễn Minh An'); delete k2.rieng['Nguyễn Minh An'];
  const k7 = VIEC.find((v) => v.id === 'k7'); k7.ct = 'Học Tutor · kỳ 2';
  VIEC.push(
    { id: 'g-r', ma: 'K4', n: 'case', m: 'Phương án', lop: 'MB FT 101', hv: 'Nguyễn Minh An', sos: 3, kn: 'Reading', ct: 'W4 NOV · MT2', giu: 'ha', han: '2026-12-02', pn: 'case', buoc: 'xn-pa',
      pa: [{ loai: 'Học Tutor', qc: 1, moc: 'đến MT3', tt: 'xn' }] },
    { id: 'g-w', ma: 'K2', n: 'case', m: 'Mô tả Case', lop: 'MB FT 101', hv: 'Nguyễn Minh An', sos: 3, kn: 'Writing', ct: 'W4 NOV · MT2', giu: 'khoa', han: '2026-12-02', pn: 'case', buoc: 'mo-ta' },
    { id: 'g-t', ma: 'K6', n: 'case', m: 'Phương án', lop: 'MB FT 101', hv: 'Lê Hoàng Anh', kn: 'Listening', ct: 'Case tạo tay', nguon: 'tạo tay 27/11/2026', giu: 'ha', han: '2026-12-04', pn: 'case', buoc: 'them-pa' },
    { id: 'g-c', ma: 'K7', n: 'case', m: 'Kết quả PA', lop: 'MB FT 101', hv: 'Trần Bảo Long', sos: 2, kn: 'Reading', ct: 'Học Tutor · kết quả cuối', giu: 'ha', han: '2026-12-02', pn: 'case', buoc: 'kq-cuoi', nguon: 'MT1 · W4 OCT',
      pa: [{ loai: 'Học Tutor', qc: 1, nd: 'Học Tutor Reading 1–1, 2 buổi / tuần, đến MT2.', moc: 'đến MT2', buoi: '9 / 10', tt: 'dang', kq: [['Kỳ 1', '03/11/2026', 'Tiến bộ một phần', 'Đọc nhanh hơn, còn sai T/F/NG.'], ['Kỳ 2', '17/11/2026', 'Tiến bộ rõ', 'Làm đúng 11/13 câu T/F/NG.']] }] },
  );
  /* C3: dòng mục "Phương án" mở đầu bằng việc cần làm */
  VIEC.forEach((v) => { if (v.n === 'case') v.viecTen = { 'xn-pa': 'Xác nhận PA', 'them-pa': 'Thêm PA', 'chon-pa': 'Chọn PA' }[v.buoc] || ''; });
})();

/* ---------- câu mẫu Nội dung theo loại PA (sửa được) ---------- */
const MAU_PA = {
  'Học Tutor': (kn, moc) => `Học Tutor ${kn} 1–1, 2 buổi / tuần, ${moc || 'đến MT kế'}.`,
  'Xếp tự học': (kn) => `Tự học ${kn} theo lộ trình, nộp bài hằng tuần cho GV.`,
  'Tăng cường bài tập': (kn) => `Thêm 2 bài ${kn} / tuần, GV chữa trên lớp.`,
  'Điều chỉnh cách dạy': () => '', /* không có mẫu đủ nghĩa → GV tự viết (critique P1) */
  'Hỗ trợ học thuật': () => '',
  Khác: () => '',
};
const GOI_Y = { 'Điều chỉnh cách dạy': 'Ví dụ: thêm 10 phút skimming đầu giờ cho HV', 'Hỗ trợ học thuật': 'Ví dụ: Head dự giờ, góp ý cách học Writing', Khác: 'Ghi rõ phương án' };
const LOAI_GV = ['Tăng cường bài tập', 'Điều chỉnh cách dạy', 'Xếp tự học', 'Học Tutor', 'Hỗ trợ học thuật', 'Khác'];
const CAN_DUYET = ['Hỗ trợ học thuật', 'Khác'];
const CASE_HV = { /* Case từng kỹ năng của HV SOS (một nguồn cho panel Case + khối Case & PA của SOS) */
  'g-r': { kn: 'Reading', thieu: '−1.5', diem: '4.0', ky: '5.5', truoc: '4.5', nn: 'Kỹ năng làm bài', mt: 'Đọc chậm, chưa quen dạng True / False / Not Given.', nx: 'Bỏ trống 4 câu cuối Passage 3.' },
  'g-w': { kn: 'Writing', thieu: '−1.0', diem: '4.5', ky: '5.5', truoc: '5.0', nn: '', mt: '', nx: 'Task 2 thiếu ví dụ, sai mạo từ.' },
  k7: { kn: 'Listening', thieu: '−0.5', diem: '5.0', ky: '5.5', truoc: '4.5', nn: 'Tư duy và kỹ năng làm bài', mt: 'Nghe sót ý ở đoạn nói nhanh, chưa quen ghi chú.', nx: 'Section 3 sai 5 / 10.' },
};
const caseCua = (v, hv) => CASE_HV[v.id] || { kn: v.kn, thieu: v.sos ? '−1.0' : '', diem: '4.5', ky: '5.5', truoc: '5.0', nn: NN[v.kn][1], mt: MT_CASE[v.kn], nx: '' };

/* ① Case gập một dòng: "SOS 3 · R −1.5 · Xem Case" — bấm bung tại chỗ (không đổi trang) */
function caseGon(v, hv, mo) {
  const c = caseCua(v, hv); const kt = KN_TAT[c.kn] || c.kn;
  const sos = v.sos ? `<span class="chip sos${v.sos}">SOS ${v.sos}</span>` : '<span class="chip">Case</span>';
  const tom = [c.thieu ? `<b class="so chua">${kt} ${c.thieu}</b>` : `<b>${c.kn}</b>`, c.nn ? `<span>${c.nn}</span>` : '<span class="cho-mt">chưa mô tả</span>'].join('');
  const than = `${canCu(c.thieu ? [['Điểm', c.diem, 'chua'], ['Kỳ vọng', c.ky], ['Thiếu', c.thieu, 'chua'], ['MT trước', c.truoc]] : [['Nguồn', v.nguon || v.ct]])}`
    + (c.nn ? `<div class="nguon"><span class="lb">Nguyên nhân</span><span class="gt"><b>${c.nn}</b></span></div>` : '')
    + vb('Mô tả', c.mt, !RO, 'Chưa mô tả')
    + (c.nx ? `<div class="nguon"><span class="lb">Nhận xét GV</span><span class="gt">${c.nx}</span></div>` : '')
    + `<div class="bang-chung"><span class="lb">Bằng chứng</span><span class="dim">chưa có</span>${RO ? '' : `<button type="button" class="nut nut-ma nut-nho" data-a="toast" data-t="Mở chọn tệp (không bắt buộc — N117)">+ Tệp</button><button type="button" class="nut nut-ma nut-nho" data-a="toast" data-t="Mở ô dán liên kết">+ Liên kết</button>`}</div>`;
  return `<details class="case-gon"${mo ? ' open' : ''}><summary>${sos}<span class="cg-tom">${tom}</span><span class="cg-xem">Xem Case${chev('')}</span></summary><div class="cg-than">${than}</div></details>`;
}

/* dòng "Bắt đầu" gọn + "Thêm chi tiết" (Người dạy / Số buổi) */
const ngayGon = () => `<div class="hang-bd"><span class="lb">Bắt đầu</span>${oNgay(fmt(HOM_NAY), 'Bắt đầu')}</div>`;
function themCt(loai, mo) {
  const coNguoi = !/Tự học|Tutor/.test(loai); const coBuoi = !/Tutor/.test(loai);
  if (!coNguoi && !coBuoi) return '';
  const nhanNg = loai === 'Điều chỉnh cách dạy' || loai === 'Tăng cường bài tập' ? 'Người thực hiện' : 'Người dạy';
  const tom = [coNguoi ? nhanNg : '', coBuoi ? 'Số buổi' : ''].filter(Boolean).map((x) => `<span>${x}</span>`).join('');
  return `<details class="gap them-ct"${mo ? ' open' : ''}><summary><span class="ten-gap">Thêm chi tiết</span><span class="tom">${tom}</span>${chev('')}</summary><div class="gap-than"><div class="hang-sat">${coNguoi ? tr(nhanNg, oChon('Trần Ngọc Hà')) : ''}${coBuoi ? tr('Số buổi', oChu('1–60', { lop: 'ngan' })) : ''}</div></div></details>`;
}
const oNoiDung = (gt, loi, ph = 'Ví dụ: Tự học theo lộ trình, nộp bài hằng tuần') => tr(`Nội dung${gt && !loi ? ' <span class="mau" data-mau>mẫu · sửa được</span>' : ''}`, oDai(ph, 'nd', { lop: loi ? 'loi' : '', toi: 'nd', gt: loi ? '' : gt }),
  { bb: 1, duoi: `<span class="duoi">${loi ? '<span class="loi-chu">Ghi nội dung PA, ít nhất 8 ký tự</span>' : ''}<span class="dem-kt">0 / 200</span></span>` });

/* ---------- thân Case v33 ---------- */
const thanCaseV30 = thanCase;
thanCase = function (v, hv, lo, daHv) {
  const b = v.buoc;
  const chiXemMt = b === 'mo-ta' && RO && CASE_HV[v.id]; /* Case chưa mô tả, người xem không phải chủ Case (vd GVCN mở từ SOS) */
  if (!/^(xn-pa|them-pa|ket-qua|kq-cuoi|mini)$/.test(b) && !chiXemMt) return thanCaseV30(v, hv, lo, daHv);
  const xong = daHv || XONG.has(v.id) || S.gx === 'da-xn'; const lam = !RO && !xong; const loi = S.gx === 'loi' || S.tt === 'loi-o';
  const pas = paCua(v); const kn = v.kn;
  const nutC = (cls, dau) => `<span class="cn-c" aria-hidden="true">${cls === 'xong' ? '<svg><use href="#i-check"/></svg>' : dau}</span>`;
  const dauPa = (p, tt) => `<div class="pa-dau"><b>${p.loai}</b>${p.qc ? '<span class="pa-qc">theo quy chế</span>' : ''}<span class="pa-phu">${[p.moc, p.day, p.buoi ? 'đã học ' + p.buoi : ''].filter(Boolean).join(' · ')}</span><span class="pa-tt">${tt}</span></div>`;
  const kqDs = (p) => ((p.kq || []).length ? `<ul class="kq-ds" aria-label="Kết quả đã ghi">${p.kq.map(([k, n, m, nx]) => `<li><span class="ky">${k}</span><time>${n}</time><span><b>${m}</b> · ${nx}</span></li>`).join('')}</ul>` : '');
  let c2;
  if (chiXemMt) c2 = pas.map((p) => `<div class="pa cho">${dauPa(p, 'chờ mô tả Case')}</div>`).join('');
  else if (b === 'xn-pa') {
    const p = pas.find((x) => x.tt === 'xn') || pas[0];
    c2 = xong
      ? `<div class="pa dang vua">${dauPa(p, `Đang chạy · từ ${fmt(HOM_NAY)}`)}<p class="pa-nd">${MAU_PA[p.loai](kn, p.moc)}</p><div class="pa-ke"><span class="lb">Kết quả kỳ 1</span><span class="hn">${fmt(cong(HOM_NAY, 14))}</span><span class="dim">· ${ten(v.giu)}</span></div></div>`
      : `<div class="pa mo">${dauPa(p, 'Chờ xác nhận')}${lam ? `<div class="pa-form gon">${oNoiDung(MAU_PA[p.loai](kn, p.moc), loi)}${ngayGon()}${themCt(p.loai, S.gx === 'them-ct')}</div>` : ''}</div>`;
  } else if (b === 'them-pa') {
    const loai = (NHAP[v.id] || {}).loai || 'Tăng cường bài tập';
    c2 = xong ? `<div class="pa dang vua">${dauPa({ loai, day: ten(v.giu) }, `Đang chạy · từ ${fmt(HOM_NAY)}`)}<p class="pa-nd">${MAU_PA[loai](kn)}</p></div>`
      : `<div class="pa mo"><div class="pa-form gon" style="border:0;padding:0">${tr('Loại PA', `<span class="doan loai-pa" role="group" data-doan>${LOAI_GV.map((l) => `<button type="button" class="${l === loai ? 'on' : ''}" aria-pressed="${l === loai}">${l}${CAN_DUYET.includes(l) ? ' · Head duyệt' : ''}</button>`).join('')}</span>`, { bb: 1 })}${oNoiDung(MAU_PA[loai](kn), loi, GOI_Y[loai])}${ngayGon()}${themCt(loai, S.gx === 'them-ct')}</div></div>`;
  } else {
    const dangO = v.paDang || 0; const cuoi = b !== 'ket-qua'; const p0 = pas[dangO];
    const tutor = /Tutor/.test(p0.loai);
    const formTutor = () => `<div class="hang-sat">${tr('Buổi đã học', `<span class="ab"><span class="o ngan"><input inputmode="numeric" aria-label="Số buổi đã học kỳ này" data-nhap="a"></span><button type="button" class="ab-b" data-a="toast" data-t="Bấm để sửa số buổi dự kiến">/ ${cuoi ? 1 : 2}<small>dự kiến</small></button></span>`, { bb: 1 })}${tr('Tutor', `<span class="tutor-o">${oChon('Phạm Thanh Xuân')}<button type="button" class="nut nut-ma nut-nho" data-a="toast" data-t="Thêm dòng Tutor khác (khác tutor / nội dung)">+ Tutor khác</button></span>`, { i: 'Điền từ kỳ trước. Để trống được.' })}</div>`
      + tr('Nội dung', oDai('HV học được gì, còn yếu gì', 'nx'), { bb: 1, duoi: '<span class="duoi"><span class="dem-kt">0 / 200</span></span>' });
    const danhGia = () => `<details class="gap dg-tutor"${S.gx === 'dg' ? ' open' : ''}><summary><span class="ten-gap">Đánh giá tutor</span><span class="tom"><span>tuỳ chọn</span></span>${chev('')}</summary><div class="gap-than dg-than"><div class="dg-dau"><span>Về <b>Phạm Thanh Xuân</b></span><button type="button" class="nut nut-ma nut-nho" data-g="ca3">Cả 3 Có</button></div>${['Có chuẩn bị bài', 'Xin tài liệu đúng hạn', 'Gửi feedback về HV cho GV'].map((x) => `<div class="dg-h"><span>${x}</span>${doan(['Có', 'Không'])}</div>`).join('')}<div class="dg-h"><span>Đánh giá</span><span class="sao" role="group" aria-label="Số sao">${[1, 2, 3, 4, 5].map((s) => `<button type="button" aria-label="${s} sao">★</button>`).join('')}</span></div>${oDai('Nhận xét về tutor', 'nxt')}</div></details>`;
    const formMini = () => `<div class="hang-sat">${tr('Mini Test', `<span class="ab"><span class="o ngan"><input inputmode="numeric" aria-label="Số câu đúng" data-g-mt="d"></span><span class="ab-g">/</span><span class="o ngan"><input inputmode="numeric" aria-label="Tổng số câu" value="20" data-g-mt="t"></span><b class="mt-pt" data-mt-pt>– %</b></span>`, { bb: 1, i: 'Từ 70 %: mọi Case của nhóm bổ trợ tự hoàn thành. Dưới 70 %: Head xét lại lộ trình.' })}${tr('Ngày làm', oNgay(fmt(HOM_NAY), 'Ngày làm Mini Test'), { bb: 1 })}</div>`;
    const form = `<div class="pa-form"><h4>${cuoi ? 'Kết quả cuối' : 'Kỳ ' + (v.ky || 1)} · hạn ${fmt(v.han)}</h4>${tr('Tiến triển', doan(cuoi ? TIEN.slice(0, 4) : TIEN), { bb: 1 })}`
      + (tutor ? formTutor() : `${tr('Nhận xét', oDai('HV học được gì, còn yếu gì', 'nx'), { bb: 1, duoi: '<span class="duoi"><span class="dem-kt">0 / 200</span></span>' })}<div class="hang-sat">${tr('Số buổi kỳ này', oChu('0', { lop: 'ngan', gt: b === 'mini' ? '2' : '' }), { bb: 1 })}</div>`)
      + (b === 'mini' ? formMini() : '')
      + (cuoi ? `<label class="tick-hang"><input type="checkbox" class="tick" data-ht-case ${b === 'mini' ? '' : 'checked'}> Lưu xong thì hoàn thành Case</label>` : tr('Quyết định', doan(['Giữ nguyên', 'Điều chỉnh', 'Xin hỗ trợ Head'], 0), { bb: 1 }))
      + (tutor ? danhGia() : b === 'mini' ? `<details class="gap them-ct"><summary><span class="ten-gap">Thêm chi tiết</span><span class="tom"><span>Người dạy · ${p0.day}</span></span>${chev('')}</summary><div class="gap-than">${tr('Người dạy', oChon(p0.day))}</div></details>` : '')
      + '</div>';
    c2 = pas.map((p, i) => `<div class="pa ${p.tt} ${i === dangO && !xong && !RO ? 'mo' : ''}">${dauPa(p, xong && i === dangO ? '✓ Đã ghi' : p.tt === 'xong' ? 'Xong' : 'Đang chạy')}${p.nd ? `<p class="pa-nd">${p.nd}</p>` : ''}${kqDs(p)}${i === dangO && lam ? form : ''}</div>`).join('');
  }
  const c3 = b === 'xn-pa' || b === 'them-pa' ? '<span class="dim">sau kết quả PA</span>' : '';
  return `<ol class="tuyen-case gon" aria-label="Tuyến của Case">
    <li class="cn ${chiXemMt ? 'dang' : 'xong'}">${nutC(chiXemMt ? 'dang' : 'xong', 1)}<div class="cn-than">${caseGon(v, hv, S.gx === 'case-mo' || chiXemMt)}</div></li>
    <li class="cn dang">${nutC('dang', 2)}<div class="cn-dau"><h3>Phương án${pas.length > 1 ? ' · ' + pas.length : ''}</h3></div><div class="cn-than">${c2}</div></li>
    <li class="cn cho">${nutC('cho', 3)}<div class="cn-dau"><h3>Kết luận</h3>${c3}</div></li>
  </ol>`;
};

/* ---------- PN.case: thêm dòng "SOS n · Phối hợp" (E2), ⋯ và nút chân panel (C1) ---------- */
const PN_CASE_V30 = PN.case;
const sosCua = (hv) => VIEC.find((x) => x.pn === 'sos-cha' && mang(x)[0] === hv);
PN.case = function (v) {
  const r = PN_CASE_V30(v); const hvs = mang(v); const lo = hvs.length > 1; const hv = lo ? (hvs.includes(S.hv) ? S.hv : hvs[0]) : hvs[0];
  const sos = sosCua(hv);
  if (sos) { const tc = tienCon(sos); const dong = `<button type="button" class="sos-dong" data-g="mo-viec" data-id="${sos.id}"><span class="chip sos${sos.sos}">SOS ${sos.sos}</span><span>${sos.ct}</span><span class="sd-ph">Phối hợp · Xong <b class="so">${tc.xong}/${tc.tong}</b></span>${chev('')}</button>`; const K = '<div class="khoi" style="display:grid;gap:14px">'; r.than = lo && r.than.includes(K) ? r.than.replace(K, K + dong) : dong + r.than; }
  if (/^(xn-pa|them-pa)$/.test(v.buoc)) {
    r.tieu = `${v.viecTen} · ${lo ? hvs.length + ' HV' : hv}`;
    r.ct = `${v.kn} · ${v.nguon || v.ct.split(' · ').reverse().join(' ')}`;
    if (v.buoc === 'xn-pa') r.menu = [['Ghi kết quả…', 'toast', 'Mở form Ghi kết quả (PA đã chạy từ trước)'], ['Đề xuất PA khác…', 'toast', 'Mở ô Đề xuất PA khác: loại + lý do → Head duyệt; PA quy chế chờ'], ['Không cần theo dõi…', 'toast', 'Mở lý do Không cần theo dõi → Head duyệt'], ['Đề nghị Head xoá Case…', 'toast', 'Mở lý do đề nghị xoá Case → Head duyệt']];
    if (lo) { const con = hvs.filter((h) => !(v.daHv || []).includes(h) && !(DA_HV[v.id] && DA_HV[v.id].has(h))).length; r.phu = `${con > 1 ? `<button type="button" class="nut" data-a="ca-lo">${S.tt === 'lo-loi' ? `Thử lại ${con} HV` : `Xác nhận cả ${con} HV`}</button>` : ''}<button type="button" class="nut nut-chinh" data-a="buoc-case">Xác nhận PA · HV tiếp ›</button>`; }
    else r.nut = v.buoc === 'xn-pa' ? 'Xác nhận PA' : 'Thêm PA';
    if (!lo && !XONG.has(v.id) && S.gx !== 'da-xn') r.luu = '<span class="luu" data-luu></span>';
  } else if (/^(ket-qua|kq-cuoi|mini)$/.test(v.buoc) && !lo) { r.tieu = `Kết quả PA · ${hv}`; r.nut = 'Lưu'; r.phu = '<button type="button" class="nut" data-a="luu-nhap">Lưu nháp</button>'; }
  else if (/^(ket-qua|kq-cuoi|mini)$/.test(v.buoc) && lo && !r.phu) r.phu = '<button type="button" class="nut" data-a="luu-nhap">Lưu nháp</button><button type="button" class="nut nut-chinh" data-a="buoc-case">Lưu · HV tiếp ›</button>';
  else if (lo && /^(ket-qua)$/.test(v.buoc)) r.phu = r.phu + '<button type="button" class="nut" data-a="luu-nhap">Lưu nháp</button><button type="button" class="nut nut-chinh" data-a="buoc-case">Lưu · HV tiếp ›</button>';
  VIEC.filter((x) => x.n === 'case' && x.viecTen && mang(x).includes(hv)).forEach((x) => { r.than = r.than.replace(new RegExp(`(data-mo-case="${x.id}"><b>[^<]*</b><span>)[^<]*`), `$1${x.viecTen}`); });
  r.i = 'Một Case một tuyến: Case → Phương án → Kết quả PA. Bấm dòng Case để xem điểm, nguyên nhân, mô tả.';
  return r;
};

/* ---------- E1: khối "Case & phương án" trong việc chính SOS ---------- */
const CPA = { /* id việc Case → PA + trạng thái (một bộ chữ N131: Chờ mô tả · Chờ xác nhận · Đang chạy · Xong) */
  'g-r': { pa: 'Học Tutor', tt: 'cho', ttc: 'Chờ xác nhận PA', ai: 'ha', han: '2026-12-02' },
  'g-w': { pa: 'Học Tutor', tt: 'cho', ttc: 'Chờ mô tả Case', ai: 'khoa', han: '2026-12-02' },
  k7: { pa: 'Học Tutor', tt: 'dang', ttc: 'Đang chạy · KQ kỳ 2', ai: 'ha', han: '2026-12-01', buoi: '3 / 10' },
};
function khoiCasePa(v) {
  const hv = mang(v)[0]; const ids = Object.keys(CPA).filter((id) => mang(VIEC.find((x) => x.id === id)).includes(hv));
  if (!ids.length) return '';
  const dau = { cho: '<i class="cp-dau cho" aria-hidden="true"></i>', dang: '<i class="cp-dau dang" aria-hidden="true"></i>', xong: `<svg class="cp-dau xong" aria-hidden="true"><use href="#i-check"/></svg>` };
  const dong = (id) => {
    const c = CASE_HV[id]; const p = CPA[id]; const x = VIEC.find((y) => y.id === id); const k = 'cp-' + id; const mo = S.mo.includes(k);
    const daXn = id === 'g-r' && XONG.has('g-r');
    const tt = daXn ? { tt: 'dang', ttc: 'Đang chạy · từ ' + fmt(HOM_NAY) } : p;
    const ct = mo ? `<div class="cp-ct">${canCu([['Điểm', c.diem, 'chua'], ['Kỳ vọng', c.ky], ['MT trước', c.truoc]])}<div class="cp-kv"><span class="lb">Mô tả</span><span>${c.mt || '<span class="dim">chưa mô tả</span>'}</span><span class="lb">Phương án</span><span>${p.pa} · theo quy chế${p.buoi ? ' · đã học ' + p.buoi : ''}</span>${id === 'k7' ? '<span class="lb">Kỳ 1</span><span>17/11/2026 · <b>Tiến bộ một phần</b> · Nghe được ý chính Section 1–2.</span>' : ''}<span class="lb">Việc tiếp</span><span>${daXn ? 'Kết quả kỳ 1' : tt.ttc} · ${ten(p.ai)} · <span class="hn ${mucHan(p.han)}">${fmt(daXn ? cong(HOM_NAY, 14) : p.han)}</span></span></div><button type="button" class="nut nut-nho" data-g="mo-viec" data-id="${id}">Mở Case ${c.kn} ›</button></div>` : '';
    return `<div class="cp-h ${mo ? 'mo' : ''}" role="button" tabindex="0" data-bung="${k}" aria-expanded="${mo}"><span class="cp-kn"><b>${c.kn}</b><b class="so chua">${c.thieu}</b></span><span class="cp-case">${c.nn || '<span class="dim">chưa mô tả</span>'}</span><span class="cp-pa">${p.pa}</span><span class="cp-tt ${tt.tt}">${dau[tt.tt]}${tt.ttc}</span>${chev('')}</div>${ct}`;
  };
  return `<section class="cpa" aria-label="Case và phương án"><div class="cpa-dau"><h4>Case &amp; phương án</h4><span class="dim">${ids.length} kỹ năng · ${v.ct.split(' · ').reverse().join(' ')}</span></div><div class="cpa-cot" aria-hidden="true"><span>Kỹ năng</span><span>Nguyên nhân</span><span>Phương án</span><span>Trạng thái</span><span></span></div>${ids.map(dong).join('')}</section>`;
}
const PN_SOS_V30 = PN['sos-cha'];
PN['sos-cha'] = function (v) {
  const r = PN_SOS_V30(v); const k = khoiCasePa(v);
  if (k) { const M = '<div class="vb" data-vb>'; const sau = r.than.indexOf(M, r.than.indexOf(M) + 5); r.than = sau > 0 ? r.than.slice(0, sau) + k + r.than.slice(sau) : k + r.than; }
  return r;
};

/* ---------- vẽ: sau khung v30 ---------- */
const BANG = [
  ['C1 · Xác nhận PA Tutor quy chế (1 HV)', 'Case 5 trường chỉ đọc (Điểm · Nguyên nhân · Mô tả · Nhận xét GV · Theo lượt) · Nội dung * (trống) · Bắt đầu * (ngày) · 3 lối (Ghi kết quả · Đề xuất PA khác · Không cần theo dõi) · nút', 'Case 1 dòng gập · Nội dung * (câu mẫu) · Bắt đầu (= hôm nay, một dòng) · ⋯ (3 lối) · nút', '2 ô + 4 nút', '1 ô (đã điền) + 1 nút', 'gõ nội dung (~40 ký tự) + chọn ngày + bấm = 3 việc', 'bấm Xác nhận PA = 1 bấm (nội dung mẫu đúng) · sửa mẫu khi cần'],
  ['C1 · Xác nhận PA có Người dạy / Số buổi (Xếp tự học, Bổ trợ)', 'Nội dung · Số buổi · Người dạy · Bắt đầu cùng lúc', 'Nội dung (mẫu) · Bắt đầu · "Thêm chi tiết" gập (Số buổi · Người dạy)', '4 ô', '1 ô + 1 dòng gập', '4 ô phải lướt qua', '1 bấm; mở Thêm chi tiết khi cần'],
  ['C1 · Lô 4 HV', 'mỗi HV: gõ Nội dung + ngày + nút', 'mỗi HV: nút (mẫu có sẵn) · hoặc "Xác nhận cả 4 HV"', '2 ô / HV', '1 ô đã điền / HV', '4 × 3 = 12', '1 bấm (cả 4) hoặc 4 bấm'],
  ['C1 · Thêm PA (PA GV tự tạo)', 'Loại (chip) · Nội dung (trống) · Số buổi · Người · Bắt đầu', 'Loại (chip) · Nội dung (mẫu theo loại) · Bắt đầu · Thêm chi tiết gập', '4 ô + chip', '1 ô + chip', 'chọn loại + gõ + ngày + bấm = 4', 'chọn loại + bấm = 2'],
  ['C2 · Kết quả PA Tutor kỳ thường', 'Tiến triển · Quyết định (chưa chọn) · Số buổi a / b · Tutor · Nội dung · 3 câu Có / Không luôn mở + Cả 3 Có · Đánh giá thêm (gập) · + Tutor khác · Lưu nháp · Lưu', 'Tiến triển · Buổi đã học a (b là chữ, bấm sửa) · Tutor (kỳ trước) + "+ Tutor khác" · Nội dung · Quyết định (Giữ nguyên chọn sẵn) · "Đánh giá tutor · tuỳ chọn" gập · Lưu nháp · Lưu', '7 ô / nhóm + 3 hàng Có / Không', '5 ô / nhóm, Đánh giá gập', 'Tiến triển + Quyết định + a + b + gõ nội dung + (Cả 3 Có) + Lưu ≈ 7', 'Tiến triển + a + gõ nội dung + Lưu = 4'],
  ['C2 · Kết quả cuối Tutor', 'như trên, không Quyết định, + tick hoàn thành Case', 'như trên; tick bật sẵn', '6 ô + 3 hàng', '4 ô + tick', '≈ 6', '4'],
  ['C2 · Kết quả cuối Bổ trợ miễn phí (Mini Test)', 'Tiến triển · Nhận xét · Số buổi · Người dạy · Mini Test đúng / tổng · Ngày làm (trống) · tick', 'Tiến triển · Nhận xét · Số buổi (điền) · Mini Test đúng / tổng (tổng điền) · Ngày làm = hôm nay · Thêm chi tiết (Người dạy) · tick tự bật ≥ 70 %', '7', '5 (+1 gập)', '≈ 8', '≈ 5'],
];
const veBang = () => `<div class="dm bang-tt"><p><b>Thao tác TRƯỚC → SAU</b> — đếm ở trường hợp thường (không lỗi). "Ô" = ô người dùng phải nhìn / điền. Không bỏ dữ liệu luật đòi: Nội dung, Bắt đầu, Tiến triển, Quyết định, Số buổi, Mini Test vẫn lưu đủ.</p><table><thead><tr><th>Màn</th><th>Trước (web 03/12)</th><th>Sau (v33)</th><th>Ô trước</th><th>Ô sau</th><th>Bấm trước</th><th>Bấm sau</th></tr></thead><tbody>${BANG.map((h) => `<tr>${h.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>
<p><b>Thao tác giữ (không mất):</b> Ghi kết quả… · Đề xuất PA khác… · Không cần theo dõi… (vào ⋯) · đổi Bắt đầu (bấm ngày) · Người dạy / Số buổi (Thêm chi tiết) · + Tutor khác · Đánh giá tutor (gập) · Lưu nháp · Xếp bù / Kết thúc PA khi HV vắng (giữ như web) · Ghi nhanh HV đã chọn (lô) · Xác nhận cả n HV.</p></div>`;

const VE_V30 = ve;
ve = function () {
  if (S.gx === 'da-xn' && !XONG.has('g-r')) { XONG.add('g-r'); HT = { chu: '✓ Đã xác nhận PA · Nguyễn Minh An', nut: 'Hoàn tác', lam: () => { XONG.delete('g-r'); S.gx = null; ve(); } }; }
  VE_V30();
  if (S.gx === 'bang') { $('#khung').innerHTML = veBang(); return; }
  const pn = $('.pn'); if (!pn) return;
  if (S.ve2 && S.viec !== S.ve2) { /* "‹" về việc vừa rời (SOS ↔ Case) */
    const q = $('.pn-dau .quay', pn); const ve2 = VIEC.find((x) => x.id === S.ve2);
    if (q && ve2) { q.removeAttribute('data-a'); q.dataset.g = 've2'; q.setAttribute('aria-label', `Về ${tenViec(ve2)}`); pn.classList.add('co-lui'); }
  }
  if (S.gx === 'menu' && !$('#noi')) setTimeout(() => { const m = $('.pn [data-a="menu-viec"]'); if (m && !$('#noi')) m.click(); }, 0);
};

/* ---------- bấm / gõ riêng v33 ---------- */
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-g]');
  if (b) {
    e.stopPropagation();
    const g = b.dataset.g;
    if (g === 'mo-viec') return day({ viec: b.dataset.id, ve2: S.viec, tt: null, gx: null, mo: [] });
    if (g === 've2') return day({ viec: S.ve2, ve2: null, tt: null, gx: null });
    if (g === 'ca3') { b.closest('.dg-than').querySelectorAll('.dg-h .doan').forEach((d) => d.querySelectorAll('button').forEach((x, i) => { x.classList.toggle('on', i === 0); x.setAttribute('aria-pressed', i === 0); })); return; }
  }
  const lp = e.target.closest('.loai-pa button');
  if (lp) { const loai = lp.textContent.replace(' · Head duyệt', ''); const v = VIEC.find((x) => x.id === S.viec); const o = $('.pn [data-nhap="nd"]'); (NHAP[v.id] = NHAP[v.id] || {}).loai = loai; if (o && $('.pn [data-mau]')) { o.value = MAU_PA[loai](v.kn); o.placeholder = GOI_Y[loai] || 'Ví dụ: Tự học theo lộ trình, nộp bài hằng tuần'; delete NHAP[v.id].nd; const t = o.closest('.truong'); const dem = t && $('.dem-kt', t); if (dem) dem.textContent = `${o.value.length} / 200`; if (!o.value) { const m = $('.pn [data-mau]'); if (m) m.hidden = true; } else { const m = $('.pn [data-mau]'); if (m) m.hidden = false; } } const ct = $('.pn .them-ct'); if (ct) ct.outerHTML = themCt(loai, ct.open); else { const hb = $('.pn .hang-bd'); if (hb) hb.insertAdjacentHTML('afterend', themCt(loai, false)); } return; }
  const sao = e.target.closest('.sao button');
  if (sao) { const ds = [...sao.parentElement.children]; const n = ds.indexOf(sao); ds.forEach((x, i) => x.classList.toggle('on', i <= n)); }
}, true);
document.addEventListener('input', (e) => {
  if (e.target.dataset.nhap === 'nd') { const m = $('.pn [data-mau]'); if (m) m.remove(); }
  if (e.target.dataset.gMt) { const d = parseFloat($('.pn [data-g-mt="d"]').value); const t = parseFloat($('.pn [data-g-mt="t"]').value); const pt = d >= 0 && t > 0 && d <= t ? Math.round((d / t) * 100) : null; const o = $('.pn [data-mt-pt]'); o.textContent = pt == null ? '– %' : pt + ' %'; o.className = 'mt-pt ' + (pt == null ? '' : pt >= 70 ? 'dat' : 'chua'); const h = $('.pn [data-ht-case]'); if (h && pt != null) h.checked = pt >= 70; }
});
