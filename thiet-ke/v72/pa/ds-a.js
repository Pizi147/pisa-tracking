/* Học viên & Lớp. Phần 1: dùng chung cho A và B (window.DSC). Phần 2: phương án A "Một danh sách, ba cách xếp". */
(function () {
  const B = window.BP, e = B.esc;
  const so = (v) => typeof v === 'number' ? v.toFixed(1) : Array.isArray(v) ? `${v[0]}/${v[1]}` : v ?? '–';
  const ten = (id) => DL.nguoi(id)?.ngan || 'Chưa có';
  const toi = (tt) => DL.toi(tt.vai, tt.mat).id;
  const lopCua = (h) => DL.lop(h.lop);

  /* ---------- việc theo vai ---------- */
  const viecVai = (x, h, tt) => {
    const ai = toi(tt), l = lopCua(h);
    if (tt.vai === 'gv') return x.mat === 'hoc-thuat' && l.gvcn === ai;
    if (tt.vai === 'gvbm') return x.mat === 'hoc-thuat' && (x.ai === ai || x.ma === 'thi-hv' && Object.values(l.gv).includes(ai));
    if (tt.vai === 'tvv') return x.mat === 'kinh-doanh' && x.ai === ai;
    if (tt.vai === 'leader') return tt.mat === 'ca-hai' || x.mat === tt.mat;
    return ['chuyen-di', 'tam-dung', 'kq-thi', 'thi'].includes(x.ma);
  };
  const bangViec = (tt) => {
    let ds = DL.canChuY(tt.vai, undefined, { mat: tt.mat });
    if (tt.vai === 'cx') ds = ds.flatMap((x) => { const v = [x, ...x.them].filter((y) => y.ma !== 'ban-giao').map((y) => y.ma === 'thi' ? { ...y, viec: 'Lịch thi' } : y); return v.length ? [{ ...v[0], them: v.slice(1) }] : []; });
    const loc = dsLoc(tt).filter((k) => HOP[k]);
    if (loc.length) ds = ds.map((x) => dungViec(x, loc));
    if (loc.includes('han')) ds.sort(theoHan);
    return new Map(ds.map((x) => [x.hv, x]));
  };
  /* Đang lọc loại việc nào thì lý do và nút trên dòng là đúng việc đó; độ gấp của HV giữ nguyên. */
  const HOP = {
    goi: (y) => CAN_GOI.includes(y.ma), diem: (y) => y.ma === 'nhap-diem', han: (y) => y.han && y.han < DL.NAY, hoi: (y) => y.ma === 'tra-loi' || y.ma === 'nhac-gv',
    buoc: (y) => y.ma === 'chon-buoc', lau: (y) => y.ma === 'lau-ph', thi14: (y) => y.ma === 'thi' || y.ma === 'thi-hv', thieu: (y) => y.ma === 'thieu',
    dung: (y) => y.ma === 'tam-dung', chuyen: (y) => y.ma === 'chuyen-di' || y.ma === 'ban-giao', kq: (y) => y.ma === 'kq-thi',
  };
  const theoHan = (a, b) => (a.han || '9').localeCompare(b.han || '9');
  const dungViec = (x, loc) => {
    const ds = [x, ...x.them], tvv = DL.hv(x.hv).tvv;
    const y = loc.map((k) => (k === 'han' ? [...ds].sort(theoHan) : ds).find(HOP[k])).find(Boolean) || (loc.includes('lau') ? ds.find((z) => z.ai === tvv) : null);
    const r = !y || y === x ? x : { ...y, muc: x.muc, them: ds.filter((z) => z !== y) };
    return loc.includes('han') && HOP.han(r) && !r.lyDo.includes('quá hạn') ? { ...r, tre: -DL.conNgay(r.han) } : r;
  };
  /* CX mở việc "thi" là sắp lịch thi, không phải gọi phụ huynh. */
  const maForm = (ma, tt) => tt.vai === 'cx' && ma === 'thi' ? 'lich' : ma;
  /* v đã xếp sẵn theo loại việc và hạn: giữ đúng thứ tự đó, HV không có việc xuống cuối. */
  const theoViec = (v) => { const i = new Map([...v.keys()].map((k, n) => [k, n])); return (a, b) => (i.get(a.id) ?? 1e9) - (i.get(b.id) ?? 1e9); };
  const moiViec = (v) => v ? [v, ...v.them] : [];
  const cuaToiCo = (tt) => ['gv', 'gvbm', 'tvv'].includes(tt.vai);
  const laCuaToi = (h, tt) => { const l = lopCua(h), ai = toi(tt); return tt.vai === 'tvv' ? h.tvv === ai : tt.vai === 'gv' ? l.gvcn === ai : tt.vai === 'gvbm' ? Object.values(l.gv).includes(ai) : true; };
  const lopToi = (l, tt) => !cuaToiCo(tt) || DL.hvLop(l.id).some((h) => laCuaToi(h, tt));

  /* ---------- lọc ---------- */
  const tong = (h) => DL.overall(h, DL.luotCuaHv(h));
  const duoiTarget = (h) => DL.laFt(h) && typeof tong(h) === 'number' && tong(h) < h.target.O;
  const conThi = (h) => h.thi.tt === 'da-chot' && h.thi.ngay ? DL.conNgay(h.thi.ngay) : null;
  const CAN_GOI = ['thi', 'bao-ph', 'sos-ph', 'bao-lai', 'bao-kq', 'lau-ph'];
  const LOC = {
    goi: ['Cần gọi PH', (h, v) => moiViec(v).some((x) => CAN_GOI.includes(x.ma))],
    dagoi: ['Đã gọi hôm nay', (h, v, tt) => DL.traoDoiCua(h).some((t) => t.ngay === DL.NAY && (tt.vai !== 'tvv' || t.ai === toi(tt)))],
    buoc: ['Chưa chọn bước', (h) => DL.canChonBuoc(h)],
    diem: ['Thiếu điểm', (h, v) => moiViec(v).some((x) => x.ma === 'nhap-diem')],
    han: ['Quá hạn', (h, v) => moiViec(v).some((x) => x.han && x.han < DL.NAY)],
    hoi: ['PH hỏi', (h) => DL.tinhHinhCua(h).some((t) => !t.traLoi)],
    lau: ['Lâu chưa gọi', (h) => { const t = DL.lanCuoiPh(h); return !t || DL.ngayTu(t.ngay) > 30; }],
    thi14: ['Thi ≤ 14 ngày', (h) => { const n = conThi(h); return n !== null && n >= 0 && n <= 14; }],
    duoi: ['Dưới Target', duoiTarget],
    thieu: ['Thiếu thông tin', (h) => DL.thieu(h).length > 0],
    dung: ['Tạm dừng', (h) => h.tt === 'tam-dung'],
    chuyen: ['Chuyển lớp', (h) => !!h.chuyenDi || !!(h.chuyenTu && !h.chuyenTu.daDoc)],
    kq: ['Chờ KQ', (h) => h.thi.tt === 'cho-kq'],
    thieugv: ['Thiếu GV', (h) => Object.values(lopCua(h).gv).some((g) => !g)],
    xeplich: ['Chưa xếp lịch', (h) => !lopCua(h).xepLich],
  };
  const CHIP = {
    tvv: ['goi', 'dagoi', 'lau', 'thi14', 'duoi', 'thieu', 'dung'],
    gv: ['buoc', 'diem', 'han', 'hoi', 'thi14', 'duoi'],
    gvbm: ['diem', 'han', 'thi14', 'duoi'],
    leader: ['han', 'buoc', 'hoi', 'thi14', 'duoi', 'thieugv'],
    cx: ['xeplich', 'chuyen', 'dung', 'thi14', 'kq', 'thieu', 'thieugv'],
  };
  const dsLoc = (tt) => (tt.loc || '').split(',').filter((k) => LOC[k]);
  const apLoc = (ds, v, tt) => ds.filter((h) => dsLoc(tt).every((k) => LOC[k][1](h, v.get(h.id), tt)));
  /* Phạm vi: chi nhánh · loại · lớp · TVV · của tôi. */
  const phamVi = (ds, tt) => ds.filter((h) => { const l = lopCua(h);
    return (!tt.cn || l.cn === tt.cn) && (!tt.ld || l.loai === tt.ld) && (!tt.lc || h.lop === tt.lc) && (!tt.tv || h.tvv === tt.tv) && (!cuaToiCo(tt) || tt.pv === 'tat-ca' || laCuaToi(h, tt)); });
  const dangHoc = () => DL.hvs.filter((h) => !lopCua(h).kt);
  const timHv = (q) => { const k = DL.khong(q.trim()); return DL.hvs.filter((h) => DL.khong(`${h.ten} ${lopCua(h).ma}`).includes(k)); };

  /* ---------- mảnh giao diện dùng chung ---------- */
  const kinhDoanh = (tt) => tt.vai === 'leader' && tt.mat === 'kinh-doanh';
  const chipCua = (tt) => tt.vai !== 'leader' ? CHIP[tt.vai] : tt.mat === 'kinh-doanh' ? ['goi', 'lau', 'han', 'thi14', 'duoi'] : tt.mat === 'ca-hai' ? [...CHIP.leader, 'lau'] : CHIP.leader;
  const chipLoc = (ds, v, tt) => chipCua(tt).filter((k) => k !== tt.boChip).map((k) => {
    const bat = dsLoc(tt).includes(k), n = ds.filter((h) => LOC[k][1](h, v.get(h.id), tt)).length;
    if (!bat && !n && k !== 'thieugv' && k !== 'xeplich') return '';
    return B.loc(LOC[k][0], bat, { so: k === 'thieugv' || k === 'xeplich' ? DL.lops.filter((l) => !l.kt && (k === 'xeplich' ? !l.xepLich : Object.values(l.gv).some((g) => !g))).length : n, lam: 'loc', arg: k });
  }).join('');
  const locLop = (tt) => B.chon([{ ma: '', ten: 'Mọi lớp' }, ...DL.lops.filter((l) => !l.kt && (!tt.cn || l.cn === tt.cn) && (!tt.ld || l.loai === tt.ld) && (tt.pv === 'tat-ca' || lopToi(l, tt))).map((l) => ({ ma: l.id, ten: l.ma }))], tt.lc, { doi: 'locLop', ten: 'Lọc lớp' });
  const locTvv = (tt) => !['leader', 'cx'].includes(tt.vai) ? '' : B.chon([{ ma: '', ten: 'Mọi TVV' }, ...DL.nguois.filter((n) => n.vai === 'tvv').map((n) => ({ ma: n.id, ten: n.ten }))], tt.tv, { doi: 'locTvv', ten: 'Lọc TVV' });
  const locChung = (tt, gon) => `${B.chon([{ ma: '', ten: 'Cả 2 chi nhánh' }, { ma: 'MB', ten: 'MB' }, { ma: 'CP', ten: 'CP' }], tt.cn, { doi: 'locCn', ten: 'Chi nhánh' })}
    ${gon ? '' : `${B.doan([{ ma: '', ten: 'Tất cả', lam: 'locLd' }, { ma: 'ft', ten: 'Fast Track', lam: 'locLd' }, { ma: 'th', ten: 'Lớp thường', lam: 'locLd' }], tt.ld || '', { ten: 'Loại lớp' })}
    ${cuaToiCo(tt) ? B.doan([{ ma: '', ten: 'Của tôi', lam: 'locPv' }, { ma: 'tat-ca', ten: 'Mọi HV', lam: 'locPv' }], tt.pv || '', { ten: 'Phạm vi' }) : ''}`}`;
  const nutDau = (tt) => `${['leader', 'cx'].includes(tt.vai) && !kinhDoanh(tt) ? B.nut('Lớp', { icon: 'them', lam: 'themLop' }) : ''}${B.nut('Xuất Excel', { icon: 'tai', lam: 'xuat' })}${['leader', 'tvv', 'cx'].includes(tt.vai) ? B.nut('Thêm học viên', { icon: 'them', loai: 'chinh', lam: 'themHv' }) : ''}`;
  const thiChu = (h) => h.thi.tt === 'da-chot' && h.thi.ngay ? B.ngay(h.thi.ngay) : h.thi.tt === 'cho-kq' ? '<span class="vang">Chờ KQ</span>' : h.thi.tt === 'khong-thi' ? '<span class="mo">Không thi</span>' : DL.laFt(h) && h.thi.thang ? `<span class="mo">Tháng ${+h.thi.thang.slice(5)}</span>` : '<span class="mo">–</span>';
  const phGan = (h) => { const t = DL.lanCuoiPh(h); if (!t) return '<span class="vang">Chưa lần nào</span>'; const n = DL.ngayTu(t.ngay); return n === 0 ? `<span class="xanh">Hôm nay</span>` : `<span class="${n > 30 ? 'vang' : ''}">${n} ngày trước</span>`; };
  const oHv = (h, phu) => `<div class="hang" style="gap:10px">${B.avatar(h.ten)}<div style="min-width:0"><div class="mot-dong"><b>${e(h.ten)}</b></div>${phu ? `<div class="phu mot-dong">${phu}</div>` : ''}</div></div>`;
  /* Nút "bước tiếp" trên dòng: việc của mình thì làm, của người khác thì Leader nhắc. */
  const TEN_VAI = { gv: 'GV', gvbm: 'GV', tvv: 'TVV', leader: 'Leader', cx: 'CX' };
  /* Việc "nhắc GVCN" đứng tên TVV nhưng người được nhắc là GVCN. Đã nhắc: đọc chung nhật ký của nền. */
  const aiNhac = (h, x) => (x.ma === 'nhac-gv' ? lopCua(h).gvcn : x.ai);
  const daNhac = (h, x) => DL.daNhac(h, aiNhac(h, x), x);
  const nutNhac = (h, x, chu) => daNhac(h, x) ? '<span class="phu">Đã nhắc</span>' : B.nut(chu, { co: 'nho', lam: 'nhac', arg: `${h.id}:${x.ma}`, mo: `Nhắc ${ten(aiNhac(h, x))} · ${TEN_VAI[DL.nguois.find((n) => n.id === aiNhac(h, x))?.vai] || 'phụ trách'}` });
  const nutViec = (h, v, tt, coNguoi) => {
    if (!v) return '';
    if (tt.vai === 'leader' && v.ai !== toi(tt)) return nutNhac(h, v, coNguoi && aiNhac(h, v) === v.ai ? 'Nhắc' : `Nhắc ${ten(aiNhac(h, v)).split(' ').slice(-1)}`);
    return B.nut(v.viec, { co: 'nho', lam: 'lamViec', arg: `${h.id}:${v.ma}` });
  };
  /* Không có việc của mình chưa phải là ổn: cho thấy ai đang giữ việc gì. */
  const khongViec = (h) => { if (lopCua(h).kt) return '<span class="mo">–</span>'; const x = DL.viecCua(h)[0]; return x ? `<span class="mo">${e(ten(x.ai))}: ${e(x.lyDo)}</span>` : '<span class="mo">Không việc</span>'; };
  const lyDo = (v, cham = true, h) => !v ? khongViec(h) : `<div class="hang" style="gap:8px">${cham ? `<span class="ds-a-cham ${v.muc}"></span>` : ''}<span>${e(v.lyDo)}${v.tre ? ` <span class="do">· quá hạn ${v.tre} ngày</span>` : ''}</span>${v.them.length ? `<span class="chip" title="${e(v.them.map((x) => x.lyDo).join(' · '))}">+${v.them.length}</span>` : ''}</div>`;

  /* ---------- xem nhanh một HV: làm ngay tại đó ---------- */
  const nhap = new Map();   // chữ đang gõ, giữ qua lần vẽ lại
  let moViec = {};          // hv → mã việc đang mở
  let moLai = null;         // vừa rời sang Hồ sơ từ ô xem nhanh: quay lại thì mở lại đúng ô
  /* Đã bấm "Bỏ" phần đang viết thì bỏ thật, không hiện lại lần mở sau. */
  document.addEventListener('click', (ev) => { if (ev.target.closest?.('.k-hoi[aria-label="Bỏ phần đang viết?"] [data-v="1"]')) for (const k of [...nhap.keys()]) if (k.startsWith(`${xemId}:`)) nhap.delete(k); }, true);
  const o = (name, attr = '') => `<input class="o vua" name="${name}" ${attr}>`;
  const sel = (name, ds, gt) => `<select class="o vua" name="${name}">${ds.map((x) => `<option value="${e(x.ma ?? x)}"${(x.ma ?? x) === gt ? ' selected' : ''}>${e(x.ten ?? x)}</option>`).join('')}</select>`;
  /* Mọi ô ngày một kiểu: gõ dd/mm/yy hoặc bấm lịch. docO: '' = để trống, null = gõ chưa đúng. */
  let soNgay = 0;
  const oNgay = (name, iso, ten) => window.LICHTHI.oNgay(`ds-a-ng${++soNgay}`, window.LICHTHI.vn(iso || ''), { ten }).replace('class="o"', `class="o vua" name="${name}"`);
  const docO = (s) => (s ? window.LICHTHI.docNgay(s)?.ngay || null : ''), SAI_NGAY = 'Gõ dd/mm/yy';
  const vung = (name, goiY) => `<textarea class="o" name="${name}" placeholder="${e(goiY)}" aria-label="${e(goiY)}"></textarea>`;
  const luu = (chu, h, ma, i, phu = '') => `<div class="hang xuong" style="gap:8px">${B.nut(chu, { co: 'vua', loai: 'chinh', lam: 'luu', arg: `${h.id}:${ma}:${i}` })}${phu}</div>`;
  const noiGi = (h, x) => {
    if (x.ma === 'thi') return `Thi ${B.ngay(h.thi.ngay)}${duoiTarget(h) ? ` · Overall ${so(tong(h))} / Target ${so(h.target.O)}` : ''}`;
    if (x.ma === 'bao-ph') { const v = DL.viPhamCua(h).find((y) => y.id === x.vp); return v ? `${v.ten} · ${v.bac} · ${B.ngay(v.ngay)}` : x.lyDo; }
    if (x.ma === 'bao-lai') { const t = DL.tinhHinhCua(h).find((y) => y.id === x.th); return t ? `${ten(t.toi)}: “${t.traLoi.chu}”` : x.lyDo; }
    if (x.ma === 'sos-ph') { const s = DL.sos(h); return `SOS ${s.muc}: yếu ${s.ky.map((k) => DL.tenKy(k, h)).join(', ')} ở ${s.luot}`; }
    return x.lyDo;
  };
  const formPh = (h, x, i, tt) => `${tt.vai === 'tvv' || tt.vai === 'leader' ? `<div class="hang" style="gap:6px">${h.lienHe.sdt ? `${e(h.lienHe.ten)} (${e(h.lienHe.qh)}) · <button type="button" class="link so" data-lam="chepSdt" data-arg="${e(h.lienHe.sdt)}" aria-label="Chép SĐT ${e(h.lienHe.sdt)}">${e(h.lienHe.sdt)}</button>` : '<span class="do">Chưa có SĐT phụ huynh</span>'}</div>` : ''}
    <div class="ds-a-noi">${e(noiGi(h, x))}</div>
    <div class="ds-a-kq" role="radiogroup" aria-label="Kết quả">${DL.KQ_PH.map((k) => `<label class="tich"><input type="radio" name="kq" value="${e(k)}"><span>${e(k)}</span></label>`).join('')}</div>
    ${B.nhan('Kênh', sel('kenh', ['Gọi điện', 'Zalo', 'Gặp trực tiếp'], x.ma === 'thi' ? 'Zalo' : 'Gọi điện'))}
    ${vung('noiDung', 'PH nói gì')}${luu('Lưu trao đổi', h, x.ma, i)}`;
  const FORM = {
    'nhap-diem': (h, x, i) => `<div class="hang" style="align-items:flex-end">${B.nhan(`${DL.nganKy(x.ky, h)} · ${x.luot}`, o('diem', `inputmode="decimal" style="width:110px" placeholder="${DL.laFt(h) ? '0–9' : 'đúng/tổng'}"`))}${luu('Lưu điểm', h, x.ma, i)}</div>`,
    'tra-loi': (h, x, i) => { const t = DL.tinhHinhCua(h).find((y) => y.id === x.th); return `<div class="ds-a-noi">${e(ten(t.ai))} hỏi: “${e(t.hoi)}”</div>${vung('chu', 'Trả lời TVV')}${luu('Gửi trả lời', h, x.ma, i)}`; },
    'chon-buoc': (h, x, i) => `${DL.BUOC_SOS.map((b) => `<label class="tich"><input type="checkbox" name="b" value="${b.ma}" checked><span>${e(b.ten)}</span></label>`).join('')}${o('lyDo', 'placeholder="Lý do bỏ bước (nếu bỏ)" aria-label="Lý do bỏ bước"')}${luu('Chốt bước', h, x.ma, i)}`,
    pa: (h, x, i) => `${vung('ketQua', 'Kết quả PA')}${luu('Xong PA', h, x.ma, i)}`,
    'xu-ly': (h, x, i) => luu(`Xử lý ${DL.bacKe(h.id)}`, h, x.ma, i, B.nut('Chỉ ghi nhận', { co: 'vua', lam: 'luu', arg: `${h.id}:ghi-nhan:${i}` })),
    'them-pa': (h, x, i, tt) => `<div class="ds-a-hai">${B.nhan('Kỹ năng', sel('ky', kyCase(h, tt).map((k) => ({ ma: k, ten: DL.tenKy(k, h) }))))}${B.nhan('Phương án', sel('loai', DL.LOAI_PA))}</div>${B.nhan('Hạn', oNgay('han', DL.cong(DL.NAY, 7), 'Hạn'))}${vung('moTa', 'Vấn đề')}${luu('Tạo Case + PA', h, x.ma, i)}`,
    'sos-hv': (h, x, i) => luu('Đã meeting', h, x.ma, i),
    'sos-hop': (h, x, i) => luu('Đã họp', h, x.ma, i),
    'duyet-buoc': (h, x, i) => `<div class="ds-a-noi">${e(h.buoc.ds.filter((b) => !b.chon).map((b) => `Bỏ “${DL.BUOC_SOS.find((y) => y.ma === b.ma).ten}”: ${b.lyDo || 'không ghi lý do'}`).join(' · '))}</div>${luu('Duyệt bỏ bước', h, x.ma, i)}`,
    'ban-giao': (h, x, i) => `<div class="ds-a-noi">Từ ${e(h.chuyenTu.ma)}${h.chuyenTu.ghiChu ? ` · ${e(h.chuyenTu.ghiChu)}` : ''}</div>${luu('Đã đọc', h, x.ma, i)}`,
    'nhac-gv': (h, x, i) => luu(`Nhắc ${ten(lopCua(h).gvcn)}`, h, x.ma, i),
    thieu: (h, x, i) => `<div class="ds-a-hai">${!h.lienHe.sdt ? B.nhan('SĐT phụ huynh', o('sdt', 'inputmode="tel"')) : ''}${!h.ns ? B.nhan('Ngày sinh', oNgay('ns', '', 'Ngày sinh')) : ''}${!h.truong ? B.nhan('Trường', o('truong')) : ''}</div>${luu('Lưu', h, x.ma, i)}`,
    'kq-thi': (h, x, i) => `<div class="hang" style="gap:8px">${['L', 'R', 'W', 'S', 'O'].map((k) => B.nhan(k === 'O' ? 'Overall' : k, o(`kq${k}`, 'inputmode="decimal" style="width:64px"'))).join('')}</div>${luu('Lưu KQ thi', h, x.ma, i)}`,
    'chuyen-di': (h, x, i) => `<div class="ds-a-noi">Sang ${e(h.chuyenDi.ma)} từ ${DL.tuan(h.chuyenDi.tu)}</div>${luu('Huỷ chuyển', h, x.ma, i)}`,
    'tam-dung': (h, x, i) => `<div class="ds-a-noi">${e(h.tamDung.lyDo || 'Không ghi lý do')} · đến ${B.ngay(h.tamDung.den)}</div>${luu('Học lại', h, x.ma, i)}`,
    lich: (h, x, i) => `<div class="ds-a-hai">${B.nhan('Ngày thi', oNgay('ngay', h.thi.ngay, 'Ngày thi'))}${B.nhan('Trạng thái', sel('tt', Object.entries(DL.TT_THI).filter(([k]) => k !== 'co-kq').map(([ma, t]) => ({ ma, ten: t })), h.thi.tt))}</div>${luu('Lưu lịch thi', h, x.ma, i)}`,
    'vi-pham': (h, x, i) => `<div class="ds-a-hai">${B.nhan('Lỗi', `<select class="o vua" name="ten"><option value="">Chọn lỗi</option>${DL.NHOM_VP.map(({ ten: n, goiY }) => `<optgroup label="${e(n)}">${(goiY.length ? goiY : ['Lỗi khác']).map((t) => `<option value="${e(n)}|${e(t)}">${e(t)}</option>`).join('')}</optgroup>`).join('')}</select>`)}${B.nhan('Ngày', oNgay('ngay', DL.NAY, 'Ngày'))}</div>${luu('Ghi vi phạm', h, x.ma, i)}`,
    'hoi-gv': (h, x, i) => `${vung('hoi', `PH muốn biết gì (gửi ${ten(lopCua(h).gvcn)})`)}${luu('Gửi câu hỏi', h, x.ma, i)}`,
    'ghi-chu': (h, x, i) => `<textarea class="o" name="chu" aria-label="Ghi chú riêng TVV">${e(h.ghiChuTvv)}</textarea>${luu('Lưu ghi chú', h, x.ma, i)}`,
    sua: (h, x, i) => `<div class="ds-a-hai">${B.nhan('Tên phụ huynh', o('phTen', `value="${e(h.lienHe.ten)}"`))}${B.nhan('SĐT phụ huynh', o('sdt', `inputmode="tel" value="${e(h.lienHe.sdt)}"`))}${B.nhan('SĐT HV', o('sdtHv', `inputmode="tel" value="${e(h.sdt || '')}"`))}${B.nhan('Trường', o('truong', `value="${e(h.truong || '')}"`))}</div>${luu('Lưu', h, x.ma, i)}`,
  };
  for (const k of ['thi', 'bao-ph', 'sos-ph', 'bao-lai', 'bao-kq', 'lau-ph', 'ph']) FORM[k] = formPh;
  FORM['thi-hv'] = (h, x, i) => h.thi.dan ? `<p class="phu">Đã dặn ${B.ngay(h.thi.dan)}</p>` : `<div class="ds-a-noi">${e(x.lyDo)}</div>${luu('Đã dặn', h, x.ma, i)}`;
  FORM['dat-som'] = (h, x, i) => `<div class="ds-a-noi">${e(x.lyDo)}</div>${luu(`Báo ${ten(h.tvv)}`, h, x.ma, i)}`;
  const THEM = { gv: [['vi-pham', 'Vi phạm'], ['them-pa', 'Case']], gvbm: [['vi-pham', 'Vi phạm'], ['them-pa', 'Case']], tvv: [['ph', 'Trao đổi PH'], ['hoi-gv', 'Hỏi GVCN'], ['lich', 'Lịch thi'], ['sua', 'Sửa thông tin'], ['ghi-chu', 'Ghi chú']], leader: [['ph', 'Trao đổi PH'], ['vi-pham', 'Vi phạm'], ['them-pa', 'Case'], ['lich', 'Lịch thi'], ['sua', 'Sửa thông tin']], cx: [['lich', 'Lịch thi'], ['sua', 'Sửa thông tin']] };

  /* Kỹ năng được tạo Case: GV bộ môn chỉ kỹ năng mình dạy. */
  const kyCase = (h, tt) => { const g = lopCua(h).gv, ai = toi(tt); return DL.sos(h).ky.filter((k) => tt.vai !== 'gvbm' || (k === 'W' ? [g.W, g.W1, g.W2] : [g[k]]).includes(ai)); };

  function veXem(el, id, tt) {
    const h = DL.hv(id); if (!h) { el.innerHTML = B.rong('Không còn HV này'); return; }
    const l = lopCua(h), ft = DL.laFt(h), s = DL.sos(h), viec = l.kt ? [] : DL.viecCua(h);
    const minh = viec.filter((x) => viecVai(x, h, tt)), khac = viec.filter((x) => !minh.includes(x));
    /* Leader giữ cả việc của TVV, GV: không mở sẵn form của người khác. */
    const cuaNguoi = (x) => x.ai && x.ai !== toi(tt);
    let mo = moViec[id] === undefined ? (tt.vai === 'leader' ? minh.find((x) => !cuaNguoi(x)) : minh[0])?.ma || '' : moViec[id];
    const them = (THEM[tt.vai] || []).filter(([ma]) => (ma !== 'them-pa' || kyCase(h, tt).length) && !minh.some((x) => x.ma === ma || FORM[maForm(x.ma, tt)] === FORM[ma]));
    const dong = (x, i, tieu) => `<div class="ds-a-viec${mo === x.ma ? ' mo' : ''}" data-viec="${x.ma}">
      <button type="button" class="ds-a-viec-dau" data-lam="moViec" data-arg="${h.id}:${x.ma}" aria-expanded="${mo === x.ma}">${x.muc ? `<span class="ds-a-cham ${x.muc}"></span>` : ''}<span class="mot-dong">${e(tieu)}</span>${cuaNguoi(x) ? `<span class="phu ds-a-ai">${e(ten(x.ai))}</span>` : ''}<span class="day">${B.icon(mo === x.ma ? 'len' : 'xuong', 16)}</span></button>
      ${mo === x.ma ? `<div class="ds-a-viec-than">${FORM[maForm(x.ma, tt)]?.(h, x, i, tt) || ''}</div>` : ''}</div>`;
    const luot = s.luot, oK = luot && h.diem[luot] ? DL.KY : [];
    const vp = DL.viPhamCua(h).filter((v) => !DL.vpLichSu(v)), pa = DL.paMo(h), th = DL.tinhHinhCua(h)[0], lc = DL.traoDoiCua(h)[0];
    const hocThuat = tt.vai !== 'tvv' || tt.mat !== 'kinh-doanh';
    el.innerHTML = `<div class="ds-a-xem" data-hv-o="${h.id}">
      <div class="hang xuong" style="gap:8px 16px">${B.sos(s, h.id)}<button type="button" class="link" data-lam="moLop" data-arg="${h.id}" data-khu="mo-ho-so">${e(l.ma)} ›</button><span class="phu">TVV ${e(ten(h.tvv))} · Target ${ft ? so(h.target.O) : e(h.target.chu)}${ft ? ` · Thi ${thiChu(h)}` : ''}</span></div>
      <section class="cot" style="gap:8px">${minh.length ? minh.map((x, i) => dong(x, i, x.lyDo)).join('') : '<p class="mo">Không có việc của bạn</p>'}</section>
      ${oK.length && hocThuat ? `<section><div class="ds-a-dau">${e(luot)}</div><div class="ds-a-diem">${oK.map((k) => `<div><span class="phu">${DL.nganKy(k, h)}</span>${B.diem(DL.diemKy(h, luot, k), { dat: DL.dat(h, luot, k) })}</div>`).join('')}<div><span class="phu">${ft ? 'Overall' : 'Tổng'}</span>${B.diem(DL.overall(h, luot), { dat: DL.dat(h, luot, 'O'), pt: !ft })}</div></div></section>` : ''}
      ${pa.length || vp.length || th || lc || h.ghiChuTvv ? `<section class="ds-a-thong">
        ${pa.map((p) => `<p><span class="phu">PA ${p.ky}</span> ${e(p.loai)} · ${e(ten(p.ai))} · <span class="${p.han < DL.NAY ? 'do' : ''}">${B.ngay(p.han)}</span></p>`).join('')}
        ${vp.slice(0, 3).map((v) => `<p><span class="phu">${e(v.bac || 'Chờ xử lý')}</span> ${e(v.ten)} · ${B.ngay(v.ngay)}</p>`).join('')}
        ${th ? `<p><span class="phu">PH hỏi</span> ${e(th.hoi)}${th.traLoi ? ` → ${e(th.traLoi.chu)}` : ' <span class="vang">chưa trả lời</span>'}</p>` : ''}
        ${lc && tt.vai !== 'gvbm' ? `<p><span class="phu">PH ${B.ngay(lc.ngay)}</span> ${e([lc.kq, lc.noiDung].filter(Boolean).join(' · '))}</p>` : ''}
        ${h.ghiChuTvv && tt.vai === 'tvv' ? `<p><span class="phu">Ghi chú</span> ${e(h.ghiChuTvv)}</p>` : ''}</section>` : ''}
      ${them.length && !l.kt ? `<section class="cot" style="gap:8px"><div class="hang xuong" style="gap:8px">${them.map(([ma, t]) => B.nut(t, { co: 'nho', icon: ['lich', 'sua', 'ghi-chu'].includes(ma) ? undefined : 'them', lam: 'moViec', arg: `${h.id}:${ma}`, bat: mo === ma })).join('')}</div>
        ${them.some(([ma]) => ma === mo) ? `<div class="ds-a-viec mo" data-viec="${mo}"><div class="ds-a-viec-than">${FORM[mo](h, { ma: mo, lyDo: '' }, 'x', tt)}</div></div>` : ''}</section>` : ''}
      ${khac.length ? `<section class="ds-a-thong"><div class="ds-a-dau">Việc người khác</div>${khac.map((x) => `<p class="hang gian"><span class="mot-dong">${e(ten(x.ai))} · ${e(x.lyDo)}</span>${tt.vai === 'leader' ? nutNhac(h, x, 'Nhắc') : ''}</p>`).join('')}</section>` : ''}
    </div>`;
    $$(el, '[name]').forEach((f) => { const k = `${id}:${f.closest('[data-viec]')?.dataset.viec}:${f.name}:${f.type === 'checkbox' ? f.value : ''}`;
      if (nhap.has(k)) { if (f.type === 'checkbox') f.checked = nhap.get(k); else if (f.type === 'radio') f.checked = nhap.get(k) === f.value; else f.value = nhap.get(k); }
      f.addEventListener('input', () => nhap.set(k, f.type === 'checkbox' ? f.checked : f.value));
      if (f.tagName === 'INPUT' && f.type !== 'checkbox' && f.type !== 'radio') f.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); f.closest('[data-viec]')?.querySelector('[data-lam="luu"]')?.click(); } }); });
  }
  const $$ = (g, s) => [...g.querySelectorAll(s)];

  /* Lưu một việc. Trả chuỗi lỗi (ô đỏ) hoặc ghi vào DL. */
  /* Ghi trao đổi ở thẻ nào chỉ xong việc của thẻ đó (luật nay, N280 ②): nhắc giờ thi không tự đóng báo SOS, vi phạm, câu PH hỏi. */
  function ghiPh(h, x, d) {
    const vp = DL.viPhamCua(h).filter((y) => y.tt === 'bao-ph' && y.id !== x.vp), sos = x.ma !== 'sos-ph' && h.buoc?.ds.find((b) => b.ma === 'ph' && b.chon && !b.xong);
    const th = DL.tinhHinhCua(h).filter((t) => t.traLoi && !t.daBao && t.id !== x.th);
    DL.lam.traoDoi(h, d);
    for (const y of vp) { y.tt = 'bao-ph'; delete y.baoPh; }
    if (sos) sos.xong = null;
    for (const t of th) t.daBao = false;
  }
  function ghi(h, ma, x, f, tt) {
    ma = maForm(ma, tt);
    const ai = toi(tt), v = (n) => (f(n)?.value || '').trim(), sai = (n, chu) => { const i = f(n); i?.setAttribute('aria-invalid', 'true'); i?.focus(); const than = i?.closest('[data-viec]')?.querySelector('.ds-a-viec-than'); if (than) { if (!than.querySelector('[data-loi]')) (i.closest('.ds-a-kq') || than.lastElementChild).insertAdjacentHTML('afterend', '<p class="do" role="alert" data-loi></p>'); than.querySelector('[data-loi]').textContent = chu; } return false; };
    const xong = (fn, chu) => { KHUNG.doi(fn, chu, { giuPanel: false }); for (const k of [...nhap.keys()]) if (k.startsWith(`${h.id}:${ma}:`)) nhap.delete(k); delete moViec[h.id]; KHUNG.ve(); return true; };
    if (ma === 'nhap-diem') { const t = v('diem').replace(',', '.'); let d; if (DL.laFt(h)) { d = +t; if (!t || !(d >= 0 && d <= 9 && d * 2 % 1 === 0)) return sai('diem', 'Điểm 0–9, bước 0.5'); } else { const m = t.match(/^(\d+)\s*\/\s*(\d+)$/); if (!m || +m[1] > +m[2] || !+m[2]) return sai('diem', 'Nhập đúng/tổng, ví dụ 24/40'); d = [+m[1], +m[2]]; } return xong(() => DL.lam.nhapDiem(h, x.luot, x.ky, d), `Đã lưu điểm ${h.ten}`); }
    if (['thi', 'bao-ph', 'sos-ph', 'bao-lai', 'bao-kq', 'lau-ph', 'ph'].includes(ma)) { const kq = f('kq').closest('[data-viec]').querySelector('[name=kq]:checked')?.value; if (!kq) return sai('kq', 'Chọn kết quả'); return xong(() => ghiPh(h, x, { noiDung: v('noiDung'), kq, kenh: v('kenh'), ai }), kq === 'Không nghe máy' ? `Đã ghi: ${h.ten}, không nghe máy` : `Đã trao đổi với PH của ${h.ten}`); }
    if (ma === 'tra-loi') return v('chu') ? xong(() => DL.lam.traLoi(x.th, v('chu'), ai), 'Đã trả lời') : sai('chu', 'Chưa nhập câu trả lời');
    if (ma === 'chon-buoc') { const chon = $$(f('lyDo').closest('[data-viec]'), '[name=b]:checked').map((c) => c.value); if (chon.length < DL.BUOC_SOS.length && !v('lyDo')) return sai('lyDo', 'Bỏ bước thì ghi lý do'); return xong(() => DL.lam.chonBuoc(h, chon, v('lyDo'), ai), 'Đã chốt bước phối hợp'); }
    if (ma === 'pa') return v('ketQua') ? xong(() => DL.lam.xongPa(x.pa, v('ketQua')), 'Đã xong PA') : sai('ketQua', 'Chưa nhập kết quả');
    if (ma === 'xu-ly') return xong(() => DL.lam.xuLyViPham(x.vp, { ai }), 'Đã xử lý vi phạm');
    if (ma === 'ghi-nhan') return xong(() => DL.lam.ghiNhanViPham(x.vp), 'Đã ghi nhận');
    if (ma === 'them-pa') { const han = docO(v('han')); return han === null ? sai('han', SAI_NGAY) : v('moTa') ? xong(() => { const c = DL.lam.themCase(h, { ky: v('ky'), moTa: v('moTa'), ai }); DL.lam.themPa(c.id, { loai: v('loai'), han: han || DL.cong(DL.NAY, 7), ai }); }, 'Đã tạo Case + PA') : sai('moTa', 'Chưa nhập vấn đề'); }
    if (ma === 'sos-hv' || ma === 'sos-hop') return xong(() => DL.lam.xongBuoc(h, ma.slice(4)), 'Đã ghi kết quả');
    if (ma === 'duyet-buoc') return xong(() => DL.lam.duyetBuoc(h, ai), 'Đã duyệt bỏ bước');
    if (ma === 'ban-giao') return xong(() => DL.lam.docBanGiao(h), 'Đã đọc bàn giao');
    if (ma === 'nhac-gv') return xong(() => DL.lam.nhac(h, lopCua(h).gvcn, 'trả lời tình hình'), `Đã nhắc ${ten(lopCua(h).gvcn)}`);
    if (ma === 'thieu' || ma === 'sua') { const p = { lienHe: {} }; if (v('sdt')) p.lienHe.sdt = v('sdt'); if (v('phTen')) p.lienHe.ten = v('phTen'); const ns = docO(v('ns')); if (ns === null) return sai('ns', SAI_NGAY); if (ns) p.ns = ns; if (v('truong')) p.truong = v('truong'); if (v('sdtHv')) p.sdt = v('sdtHv'); return xong(() => DL.lam.suaHv(h, p), 'Đã lưu thông tin'); }
    if (ma === 'kq-thi') { const k = {}; for (const c of ['L', 'R', 'W', 'S', 'O']) { const d = +v(`kq${c}`).replace(',', '.'); if (!v(`kq${c}`) || !(d >= 0 && d <= 9 && d * 2 % 1 === 0)) return sai(`kq${c}`, 'Đủ 5 điểm 0–9, bước 0.5'); k[c] = d; } return xong(() => DL.lam.ghiKqThi(h, k), 'Đã lưu KQ thi'); }
    if (ma === 'chuyen-di') return xong(() => DL.lam.huyChuyen([h.id]), 'Đã huỷ chuyển lớp');
    if (ma === 'tam-dung') return xong(() => DL.lam.hocLai(h), `${h.ten} học lại`);
    if (ma === 'thi-hv') return xong(() => DL.lam.lichThi(h, { dan: DL.NAY }), `Đã dặn ${h.ten}`);
    if (ma === 'dat-som') return xong(() => DL.lam.nhac(h, h.tvv, 'bàn thi sớm'), `Đã báo ${ten(h.tvv)}`);
    if (ma === 'lich') { const ng = docO(v('ngay')); return ng === null ? sai('ngay', SAI_NGAY) : v('tt') === 'da-chot' && !ng ? sai('ngay', 'Đã chốt thì chọn ngày') : xong(() => DL.lam.lichThi(h, { ngay: ng || null, tt: v('tt') }), 'Đã lưu lịch thi'); }
    if (ma === 'vi-pham') { if (!v('ten')) return sai('ten', 'Chọn lỗi'); const [nhom, t] = v('ten').split('|'), ng = docO(v('ngay')); if (ng === null) return sai('ngay', SAI_NGAY); return xong(() => DL.lam.ghiViPham(h, { nhom, ten: t, ai, ngay: ng || DL.NAY }), 'Đã ghi vi phạm'); }
    if (ma === 'hoi-gv') return v('hoi') ? xong(() => DL.lam.hoiTinhHinh(h, v('hoi'), ai), `Đã gửi ${ten(lopCua(h).gvcn)}`) : sai('hoi', 'Chưa nhập câu hỏi');
    if (ma === 'ghi-chu') return xong(() => DL.lam.ghiChuTvv(h, v('chu')), 'Đã lưu ghi chú');
  }

  /* ---------- thao tác dùng chung ---------- */
  const chon = new Set(); let thuTu = [], dsPanel = [], xemId = null, dauLoc = '';
  /* Đổi lọc, cách xem thì bỏ chọn: không thao tác hàng loạt lên HV đang bị ẩn. */
  const giuChon = (tt) => { const d = [tt.q, tt.loc, tt.lc, tt.tv, tt.cn, tt.ld, tt.pv, tt.xem, tt.kn].join('|'); if (d !== dauLoc) chon.clear(); dauLoc = d; };
  const xemPanel = (id, ma) => {
    const h = DL.hv(id); xemId = +id; if (ma) moViec[id] = ma;
    KHUNG.di({ dong: id }, { thay: true });
    KHUNG.panel({ ten: () => DL.hv(xemId)?.ten || "", boNhap: true, ve: (el) => { el.dataset.xem = xemId; veXem(el, xemId, KHUNG.tt); }, lam: LAM,
      chan: () => { const i = dsPanel.indexOf(xemId); return `<span class="phu so" style="margin-right:auto">${i < 0 ? '' : `${i + 1} / ${dsPanel.length}`}</span>${B.nut('Trước', { icon: 'trai', co: 'vua', lam: 'ke', arg: '-1', tat: i <= 0 })}${B.nut('Sau', { icon: 'phai', co: 'vua', lam: 'ke', arg: '1', tat: i < 0 || i >= dsPanel.length - 1 })}${B.nut('Hồ sơ HV', { co: 'vua', lam: 'hoSo', arg: xemId, khu: 'mo-ho-so' })}`; } });
    return h;
  };
  const xoaLoc = { loc: null, q: null, lc: null, tv: null, cn: null, ld: null, kn: null };
  const nhac = (arg) => { const [id, ma] = String(arg).split(':'), h = DL.hv(+id), x = DL.viecCua(h).find((y) => y.ma === ma); if (x) KHUNG.doi(() => DL.lam.nhac(h, aiNhac(h, x), x), `Đã nhắc ${ten(aiNhac(h, x))}`, { giuPanel: true }); };
  function hopChon(neo, ds, lam) { KHUNG.menu(neo, ds.map((x) => ({ ten: x.ten, lam: () => lam(x.ma) }))); }
  const lopDang = () => DL.lops.filter((l) => !l.kt);
  function hopChuyen(ids) {
    const tuan = [1, 2, 3].map((i) => DL.cong(DL.thuHaiNay, 7 * i));
    KHUNG.panel({ ten: `Chuyển lớp · ${ids.length} HV`, rong: 480, ve: (el) => { el.innerHTML = `<div class="cot" style="gap:14px">${B.nhan('Lớp mới', sel('lop', [{ ma: '', ten: 'Chọn lớp' }, ...lopDang().filter((l) => !ids.every((i) => DL.hv(i).lop === l.id)).map((l) => ({ ma: l.id, ten: l.ma }))]))}${B.nhan('Từ tuần', sel('tu', tuan.map((d) => ({ ma: d, ten: DL.tuan(d) }))))}<label class="tich"><input type="checkbox" name="bg" checked><span>Bàn giao</span></label><ul class="cot" style="gap:4px">${ids.map((i) => `<li>${e(DL.hv(i).ten)} <span class="phu">${e(lopCua(DL.hv(i)).ma)}</span></li>`).join('')}</ul><p class="do" role="alert" data-loi></p></div>`; },
      chan: B.nut(`Chuyển ${ids.length} HV`, { loai: 'chinh', lam: 'chuyenOk' }),
      lam: { chuyenOk: (a, el) => { const g = el.closest('.k-panel'), q = (n) => g.querySelector(`[name=${n}]`); const lop = q('lop').value, tu = q('tu').value, bg = q('bg').checked;
        if (!lop) { g.querySelector('[data-loi]').textContent = 'Chọn lớp'; q('lop').setAttribute('aria-invalid', 'true'); return q('lop').focus(); }
        const di = ids.filter((i) => DL.hv(i).lop !== lop); KHUNG.dongPanel(true); chon.clear(); KHUNG.doi(() => DL.lam.chuyenLop(di, { lop, tu, banGiao: bg, ai: toi(KHUNG.tt) }), `Đã chuyển ${di.length} HV sang ${DL.lop(lop).ma}`); } } });
  }
  function hopDung(ids) {
    KHUNG.panel({ ten: `Tạm dừng · ${ids.length} HV`, rong: 480, ve: (el) => { el.innerHTML = `<div class="cot" style="gap:14px">${B.nhan('Học lại từ', oNgay('den', DL.cong(DL.NAY, 30), 'Học lại từ'))}${B.nhan('Lý do', vung('lyDo', 'Lý do'))}</div>`; },
      chan: B.nut(`Tạm dừng ${ids.length} HV`, { loai: 'chinh', lam: 'dungOk' }),
      lam: { dungOk: (a, el) => { const g = el.closest('.k-panel'), od = g.querySelector('[name=den]'), den = docO(od.value), lyDo = g.querySelector('[name=lyDo]').value.trim(); if (!den) return window.LICHTHI.loi(od, SAI_NGAY); KHUNG.dongPanel(true); chon.clear(); KHUNG.doi(() => DL.lam.tamDung(ids, { den, lyDo, ai: toi(KHUNG.tt) }), `Đã tạm dừng ${ids.length} HV`); } } });
  }
  function hopThemHv(lopId) {
    const tt = KHUNG.tt;
    KHUNG.panel({ ten: 'Thêm học viên', rong: 480, ve: (el) => { el.innerHTML = `<div class="cot" style="gap:14px">${B.nhan('Họ tên', o('ten', 'autocomplete="off"'))}<div class="ds-a-hai">${B.nhan('Lớp', sel('lop', lopDang().map((l) => ({ ma: l.id, ten: l.ma })), lopId || tt.lc || 'ft'))}${B.nhan('TVV', sel('tvv', DL.nguois.filter((n) => n.vai === 'tvv').map((n) => ({ ma: n.id, ten: n.ten })), tt.vai === 'tvv' ? toi(tt) : 'an'))}${B.nhan('Target', sel('tg', ['5.5', '6.0', '6.5', '7.0', '7.5'], '6.5'))}${B.nhan('SĐT phụ huynh', o('sdt', 'inputmode="tel"'))}</div><p class="do" role="alert" data-loi></p></div>`; },
      chan: B.nut('Thêm', { loai: 'chinh', lam: 'themOk' }),
      lam: { themOk: (a, el) => { const g = el.closest('.k-panel'), q = (n) => g.querySelector(`[name=${n}]`), t = q('ten').value.trim().replace(/\s+/g, ' '), l = DL.lop(q('lop').value);
        const loi = !t ? 'Chưa nhập họ tên' : DL.hvLop(l.id).some((h) => h.ten === t) ? `${l.ma} đã có ${t}` : '';
        if (loi) { g.querySelector('[data-loi]').textContent = loi; q('ten').setAttribute('aria-invalid', 'true'); return q('ten').focus(); }
        const O = +q('tg').value, id = Math.max(...DL.hvs.map((h) => h.id)) + 1;
        const moi = { id, ten: t, lop: l.id, tvv: q('tvv').value, ns: null, truong: '', sdt: '', lienHe: { ten: `Phụ huynh ${t.split(' ').slice(-1)}`, qh: 'Mẹ', sdt: q('sdt').value.trim() }, tt: 'hoc', vao: DL.NAY, diem: {}, thi: { ngay: null, thang: null, tt: 'chua-chot', ghiChu: '', kq: null }, target: l.loai === 'ft' ? { O, L: O, R: O, W: O - .5, S: O - .5 } : { chu: 'FT' }, buoc: null, chuyenTu: null, chuyenDi: null, tamDung: null, tienDo: {}, baoCao: {}, cuoiKhoa: null, ghiChuTvv: '', huongTiep: '' };
        KHUNG.dongPanel(true); KHUNG.doi(() => { DL.hvs.push(moi); }, `Đã thêm ${t} vào ${l.ma}`); KHUNG.di({ q: t, dong: id }, { thay: true }); } } });
  }
  function hopThemLop() {
    const ke = (cn, ct) => { const n = Math.max(900, ...DL.lops.filter((l) => l.cn === cn && l.ct === ct).map((l) => +l.ma.split(' ').pop() || 0)); return `${cn} ${ct} ${n + 1}`; };
    KHUNG.panel({ ten: 'Thêm lớp', rong: 480, ve: (el) => { el.innerHTML = `<div class="cot" style="gap:14px"><div class="ds-a-hai">${B.nhan('Chi nhánh', sel('cn', ['MB', 'CP'], KHUNG.tt.cn || 'MB'))}${B.nhan('Chương trình', sel('ct', ['FT', 'BE', 'ELE', 'FOU'], 'FT'))}</div>${B.nhan('Mã lớp', o('ma', `value="${ke(KHUNG.tt.cn || 'MB', 'FT')}"`))}<div class="ds-a-hai">${B.nhan('Khai giảng', oNgay('bd', DL.cong(DL.thuHaiNay, 14), 'Khai giảng'))}${B.nhan('GVCN', sel('gvcn', DL.nguois.filter((n) => n.vai === 'gv').map((n) => ({ ma: n.id, ten: n.ten }))))}</div>${B.nhan('Lịch học', o('lich', 'placeholder="Thứ 2 · 4 · 6, 18:00" autocomplete="off"'))}<p class="do" role="alert" data-loi></p></div>`;
        el.addEventListener('change', (ev) => { if (ev.target.name === 'cn' || ev.target.name === 'ct') el.querySelector('[name=ma]').value = ke(el.querySelector('[name=cn]').value, el.querySelector('[name=ct]').value); }); },
      chan: B.nut('Thêm', { loai: 'chinh', lam: 'themOk' }),
      lam: { themOk: (a, el) => { const g = el.closest('.k-panel'), q = (n) => g.querySelector(`[name=${n}]`).value.trim(), maL = q('ma'), ct = q('ct'), ft = ct === 'FT', bd = docO(q('bd'));
        if (!maL || !bd || DL.lops.some((l) => l.ma === maL)) { g.querySelector('[data-loi]').textContent = !maL ? 'Chưa nhập mã lớp' : !bd ? `Khai giảng: ${SAI_NGAY.toLowerCase()}` : `Đã có lớp ${maL}`; return; }
        const l = { id: maL.toLowerCase().replace(/\s+/g, '-'), ma: maL, loai: ft ? 'ft' : 'th', ct, cn: q('cn'), batDau: bd, ketThuc: DL.cong(bd, 14 * 7), gvcn: q('gvcn'), gv: ft ? { L: '', R: '', W1: '', W2: '', S: '' } : { L: '', R: '', W: '', S: '' }, kt: false, choDoi: [], xepLich: null, tienDo: {}, ghiChu: '', luots: [], lich: q('lich'), phong: '', tongTuan: 14, tuanThu: 1 };
        KHUNG.dongPanel(true); KHUNG.doi(() => { DL.lops.push(l); }, `Đã thêm lớp ${maL}`); } } });
  }
  const xuat = (n, chu) => KHUNG.toast(`Đã tải Excel: ${n} ${chu}`);

  /* Nút data-lam dùng chung cho trang, panel và dòng mở tại chỗ. */
  const veLaiCho = (el) => { const x = el.closest('[data-xem]'), q = `[data-lam="${el.dataset.lam}"][data-arg="${el.dataset.arg}"]`; if (!x) return KHUNG.ve(); veXem(x, +x.dataset.xem, KHUNG.tt); x.querySelector(q)?.focus({ preventScroll: true }); };
  const LAM = {
    moViec: (arg, el) => { const [id, ma] = arg.split(':'), dang = el.getAttribute('aria-expanded') === 'true' || el.getAttribute('aria-pressed') === 'true'; moViec[id] = dang ? '' : ma; veLaiCho(el); },
    luu: (arg, el) => { const [id, ma, i] = arg.split(':'), h = DL.hv(+id), tt = KHUNG.tt, viec = DL.viecCua(h).filter((x) => viecVai(x, h, tt)), x = (i === 'x' ? null : viec[+i]) || { ma, lyDo: '' };
      const g = el.closest('[data-viec]'); ghi(h, ma, x, (n) => g.querySelector(`[name="${n}"]`), tt); },
    nhac,
    ke: (d) => { const j = dsPanel.indexOf(xemId) + +d; if (dsPanel[j] !== undefined) xemPanel(dsPanel[j]); },
    chepSdt: (s) => { navigator.clipboard?.writeText(s).catch(() => {}); KHUNG.toast(`Đã chép ${s}`); },
    hoSo: (id) => { const tuO = !!document.querySelector('.k-panel'); KHUNG.di({ dong: id }, { thay: true }); KHUNG.moHoSo(+id); if (tuO) moLai = +id; },
    moLop: (id) => { const h = DL.hv(+id), tuO = !!document.querySelector('.k-panel'); KHUNG.di({ dong: id }, { thay: true }); KHUNG.moLop(h.lop, { hv: id }); if (tuO) moLai = +id; },
  };
  /* Phần lam của trang (lọc, chọn, thêm) — A và B dùng như nhau. */
  const LAM_TRANG = {
    ...LAM,
    loc: (k) => { const s = new Set(dsLoc(KHUNG.tt)); s.has(k) ? s.delete(k) : s.add(k); const doi = { loc: [...s].join(',') || null }; if (k === 'thieugv' && s.has(k)) doi.xep = 'lop'; KHUNG.di(doi, { thay: true }); },
    boLoc: () => KHUNG.di({ loc: null, lc: null, tv: null, kn: null }, { thay: true }),
    boTim: () => KHUNG.di({ q: null }, { thay: true }),
    locCn: (a, el) => { chon.clear(); KHUNG.di({ cn: el.value, lc: null }, { thay: true }); },
    locLd: (v) => KHUNG.di({ ld: v, lc: null }, { thay: true }),
    locPv: (v) => KHUNG.di({ pv: v, lc: null }, { thay: true }),
    locLop: (a, el) => KHUNG.di({ lc: el.value }, { thay: true }),
    locTvv: (a, el) => KHUNG.di({ tv: el.value }, { thay: true }),
    themHv: () => hopThemHv(), themLop: () => hopThemLop(),
    chonHet: (a, el) => { for (const c of el.closest('table').querySelectorAll('[data-lam="chonDong"]')) el.checked ? chon.add(+c.dataset.arg) : chon.delete(+c.dataset.arg); KHUNG.ve(); },
    xuat: () => { const t = KHUNG.tt; t.xem === 'lich-thi' ? KHUNG.toast('Đã tải Excel: Lịch thi') : t.xem === 'luu-tru' && !t.q ? KHUNG.toast('Đã tải Excel: Lưu trữ') : xuat(thuTu.length, 'HV'); },
    chonDong: (id, el) => { el.checked ? chon.add(+id) : chon.delete(+id); KHUNG.ve(); },
    boChon: () => { chon.clear(); KHUNG.ve(); },
    bChuyen: () => hopChuyen([...chon]), bDung: () => hopDung([...chon]),
    bTvv: (a, el) => hopChon(el, DL.nguois.filter((n) => n.vai === 'tvv').map((n) => ({ ma: n.id, ten: n.ten })), (t) => { const ids = [...chon]; chon.clear(); KHUNG.doi(() => DL.lam.doiTvv(ids, t), `Đã đổi TVV ${ids.length} HV sang ${ten(t)}`); }),
    bXuat: () => xuat(chon.size, 'HV đã chọn'),
    lamViec: (arg) => { const [id, ma] = arg.split(':'); dsPanel = [...thuTu]; xemPanel(+id, ma); },
  };
  /* ← → sang HV kế khi đang xem nhanh. */
  document.addEventListener('keydown', (ev) => { if ((ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') && !ev.target.closest?.('input, select, textarea') && document.querySelector('.k-panel [data-hv-o]')) { ev.preventDefault(); LAM.ke(ev.key === 'ArrowRight' ? 1 : -1); } });
  const thanhChon = (tt) => `<div class="ds-a-chon" role="region" aria-label="Đã chọn"><b class="so">${chon.size} HV</b>${['tvv', 'leader', 'cx'].includes(tt.vai) ? B.nut('Chuyển lớp', { co: 'vua', icon: 'chuyen', lam: 'bChuyen' }) : ''}${tt.vai === 'leader' ? `${B.nut('Tạm dừng', { co: 'vua', lam: 'bDung' })}${B.nut('Đổi TVV', { co: 'vua', lam: 'bTvv' })}` : ''}${B.nut('Xuất Excel', { co: 'vua', icon: 'tai', lam: 'bXuat' })}<span class="day"></span>${B.link('Bỏ chọn', { lam: 'boChon' })}</div>`;
  const oChon = (h) => `<label class="ds-a-o-chon"><input type="checkbox" data-lam="chonDong" data-arg="${h.id}"${chon.has(h.id) ? ' checked' : ''} aria-label="Chọn ${e(h.ten)}"></label>`;

  /* ---------- lịch thi, lưu trữ ---------- */
  const lichThi = (el, tt) => window.LICHTHI.ve(el, { ...tt, loc: tt.q || '' });
  function luuTru(el, tt) {
    const ds = DL.lops.filter((l) => l.kt && (!tt.cn || l.cn === tt.cn) && (!tt.ld || l.loai === tt.ld));
    el.innerHTML = `<div class="the">${ds.length ? B.bang([{ ten: 'Lớp' }, { ten: 'Chương trình', rong: '160px' }, { ten: 'Kết thúc', rong: '140px' }, { ten: 'HV', rong: '90px', kieu: 'giua' }, { ten: 'GVCN', rong: '180px' }, { an: 'Mở', rong: '150px', kieu: 'phai' }], ds.map((l) => ({ lam: 'moLopId', arg: l.id, o: [`<b>${e(l.ma)}</b>`, e(l.ct), B.ngay(l.ktNgay), DL.hvLop(l.id).length, e(ten(l.gvcn)), '<span class="link">Hồ sơ Lớp ›</span>'] })), { lop: 'ds-a-bang' }) : B.rong('Chưa có lớp kết thúc')}</div>`;
  }
  LAM_TRANG.nhanXepLich = (id) => KHUNG.doi(() => DL.lam.xepLich(id, toi(KHUNG.tt)), `Đã nhận xếp lịch ${DL.lop(id).ma}`);
  const nutXepLich = (l, tt) => tt.vai !== 'cx' || l.kt ? '' : l.xepLich ? `<span class="phu">Xếp lịch: ${e(ten(l.xepLich))}</span>` : B.nut('Nhận xếp lịch', { co: 'nho', lam: 'nhanXepLich', arg: l.id });
  LAM_TRANG.moLopId = (id) => KHUNG.moLop(id);

  window.DSC = { so, ten, toi, lopCua, lopDang, bangViec, theoViec, nutXepLich, kinhDoanh, moiViec, viecVai, cuaToiCo, laCuaToi, lopToi, tong, duoiTarget, conThi, LOC, dsLoc, apLoc, phamVi, dangHoc, timHv, chipLoc, locLop, locTvv, locChung, nutDau, thiChu, phGan, oHv, nutViec, lyDo, veXem, LAM_TRANG, chon, giuChon, thanhChon, oChon, lichThi, luuTru, hopThemHv, xoaLoc,
    thuTu: (x) => (x ? (thuTu = x) : thuTu), moLai: () => { const id = moLai; moLai = null; if (id) setTimeout(() => xemPanel(id)); }, moViec: (id, ma) => { moViec[id] = ma; } };
})();

/* ============ A · Một danh sách, ba cách xếp ============ */
(function () {
  const B = window.BP, e = B.esc, C = window.DSC;
  const mo = {};            // nhóm mở / gập (giữ khi rời trang rồi quay lại)
  const HET = {};           // nhóm đã bấm "Xem thêm"
  const GIOI = 30;

  const cotChk = { an: 'Chọn', rong: '44px' };
  const lopNut = (h) => `<button type="button" class="ds-a-lop-nut" data-lam="moLop" data-arg="${h.id}" data-khu="mo-ho-so">${e(C.lopCua(h).ma)} ›</button>`;

  /* Mỗi cách xếp một bộ cột; hàm ô trả đúng thứ tự cột. */
  const BO = {
    'chu-y': (tt) => ({
      cot: [cotChk, { ten: 'Học viên', rong: C.kinhDoanh(tt) ? '224px' : '244px' }, { ten: 'SOS', rong: C.kinhDoanh(tt) ? '96px' : '108px' }, { ten: 'Lý do' }, { ten: 'Thi', rong: '108px' }, ...(tt.vai === 'tvv' || C.kinhDoanh(tt) ? [{ ten: 'PH gần nhất', rong: '136px' }] : []), ...(tt.vai === 'leader' ? [{ ten: 'Phụ trách', rong: C.kinhDoanh(tt) ? '112px' : '128px' }] : []), { ten: 'Bước tiếp', rong: '176px', luat: tt.vai === 'leader' ? 'DL1' : null }],
      o: (h, v) => [C.oChon(h), C.oHv(h, lopNut(h)), B.sos(DL.sos(h), h.id), C.lyDo(v, false, h), C.thiChu(h), ...(tt.vai === 'tvv' || C.kinhDoanh(tt) ? [C.phGan(h)] : []), ...(tt.vai === 'leader' ? [v ? e(C.ten(v.ai)) : ''] : []), C.nutViec(h, v, tt, tt.vai === 'leader')],
    }),
    lop: (tt) => ({
      cot: [cotChk, { ten: 'Học viên', rong: '208px' }, { ten: 'SOS', rong: '100px' }, { ten: 'Điểm / Target', rong: '112px', kieu: 'giua' }, { ten: 'Lý do' }, { ten: 'Hỗ trợ · Ý thức', rong: '160px' }, { ten: 'Thi', rong: '96px' }, { ten: 'Bước tiếp', rong: '176px', luat: tt.vai === 'leader' ? 'DL1' : null }],
      o: (h, v) => { const p = DL.paMo(h)[0], vp = DL.viPhamCua(h).filter((x) => !DL.vpLichSu(x))[0], ft = DL.laFt(h);
        const theo = `${p ? `<div>${e(p.loai)}</div><div class="phu ${p.han < DL.NAY ? 'do' : ''}">${B.ngay(p.han)}</div>` : ''}${vp ? B.chip(vp.bac || 'Chờ xử lý', vp.bac ? 'soon' : 'bad') : ''}`;
        return [C.oChon(h), C.oHv(h, h.tt === 'tam-dung' ? 'Tạm dừng' : ''), B.sos(DL.sos(h), h.id), `${B.diem(C.tong(h), { pt: !ft, dat: C.duoiTarget(h) ? false : undefined })} <span class="phu so">/ ${ft ? C.so(h.target.O) : e(h.target.chu)}</span>`, C.lyDo(v, true, h), theo || '<span class="mo">–</span>', C.thiChu(h), C.nutViec(h, v, tt)]; },
    }),
    thi: (tt) => ({
      cot: [cotChk, { ten: 'Học viên', rong: '244px' }, { ten: 'Ngày thi', rong: '110px' }, { ten: 'Điểm', rong: '100px', kieu: 'giua' }, { ten: 'Target', rong: '84px', kieu: 'giua' }, { ten: 'Còn thiếu', rong: '100px', kieu: 'giua' }, { ten: 'Lý do' }, { ten: 'TVV', rong: '116px' }, { ten: 'Bước tiếp', rong: '176px' }],
      o: (h, v) => { const t = C.tong(h), ft = DL.laFt(h), thieu = C.duoiTarget(h) ? (h.target.O - t).toFixed(1) : '';
        return [C.oChon(h), C.oHv(h, lopNut(h)), C.thiChu(h), B.diem(t, { pt: !ft }), ft ? C.so(h.target.O) : e(h.target.chu), thieu ? `<span class="do so"><b>${thieu}</b></span>` : '<span class="mo">–</span>', C.lyDo(v, true, h), e(C.ten(h.tvv)), C.nutViec(h, v, tt)]; },
    }),
  };

  function nhomHang(tt, ds, v) {
    const uu = (h) => { const x = v.get(h.id); return x ? { gap: 0, som: 1, biet: 2 }[x.muc] : 3; };
    const theoUu = C.theoViec(v);
    if (tt.xep === 'lop') {
      const g = new Map(); for (const h of ds) (g.get(h.lop) || g.set(h.lop, []).get(h.lop)).push(h);
      const gap = (hs) => hs.filter((h) => uu(h) === 0).length, sos3 = (hs) => hs.filter((h) => DL.sos(h).muc === 3).length;
      const xep = [...g].sort((a, b) => gap(b[1]) - gap(a[1]) || sos3(b[1]) - sos3(a[1]) || DL.lop(a[0]).ma.localeCompare(DL.lop(b[0]).ma));
      const nho = ds.length <= 60;
      return xep.map(([id, hs], i) => ({ ma: `l-${id}`, lop: DL.lop(id), gap: gap(hs), hs: hs.sort(theoUu), dong: !(nho || i < 1) }));
    }
    if (tt.xep === 'thi') {
      const khoa = (h) => !DL.laFt(h) ? 'z-th' : h.thi.tt === 'cho-kq' ? 'a-kq' : h.thi.tt === 'da-chot' && h.thi.ngay ? (DL.conNgay(h.thi.ngay) < 0 ? 'a-qua' : `b-${DL.thuHai(h.thi.ngay)}`) : h.thi.tt === 'khong-thi' ? 'y-kt' : h.thi.tt === 'co-kq' ? 'x-co' : `c-${h.thi.thang || '9999'}`;
      const ten = (k) => k === 'a-kq' ? 'Chờ KQ' : k === 'a-qua' ? 'Quá ngày thi' : k === 'z-th' ? 'Lớp thường' : k === 'y-kt' ? 'Không thi' : k === 'x-co' ? 'Có KQ' : k === 'c-9999' ? 'Chưa rõ tháng' : k[0] === 'c' ? `Chưa chốt ngày · T${+k.slice(7)}/${k.slice(4, 6)}` : DL.tuan(k.slice(2));
      const g = new Map(); for (const h of ds) { const k = khoa(h); (g.get(k) || g.set(k, []).get(k)).push(h); }
      let moTuan = 0;
      return [...g].sort((a, b) => a[0].localeCompare(b[0])).map(([k, hs]) => ({ ma: `t-${k}`, ten: ten(k), hs: hs.sort((a, b) => (a.thi.ngay || '9').localeCompare(b.thi.ngay || '9') || theoUu(a, b)), dong: !(k[0] === 'a' || k[0] === 'b' && moTuan++ < 3) }));
    }
    const N = [['gap', 'Gấp'], ['som', 'Tuần này'], ['biet', 'Theo dõi'], ['', 'Không việc']];
    return N.map(([m, ten]) => ({ ma: `c-${m || 'on'}`, ten, muc: m, hs: ds.filter((h) => (v.get(h.id)?.muc || '') === m).sort(theoUu), dong: m === 'biet' || m === '' })).filter((n) => n.hs.length);
  }

  const dauLop = (n, tt) => {
    const l = n.lop, vl = DL.viecLop(l.id), thieu = vl.thieuGv;
    return `<b>${e(l.ma)}</b><span class="phu">${n.hs.length} HV · GVCN ${e(C.ten(l.gvcn))} · Tuần ${l.tuanThu}/${l.tongTuan}</span>${n.gap ? `<span class="do so">${n.gap} gấp</span>` : ''}${[3, 2, 1].map((m) => { const c = n.hs.filter((h) => DL.sos(h).muc === m).length; return c ? `<span class="sos m${m}">${c} SOS ${m}</span>` : ''; }).join('')}${thieu.length ? (tt.vai === 'leader' ? `<button type="button" class="chip bad" data-lam="ganGv" data-arg="${l.id}" data-khu="phan-cong">Thiếu GV ${thieu.join(', ')}</button>` : `<span class="chip bad">Thiếu GV ${thieu.join(', ')}</span>`) : ''}`;
  };

  function bang(tt, ds, v, { phang = false } = {}) {
    const bo = BO[tt.xep || 'chu-y'](tt), nhom = phang ? [{ ma: 'tim', hs: ds }] : nhomHang(tt, ds, v), n = bo.cot.length;
    const thu = [], thay = [];
    const hang = (h) => { thay.push(h.id); return `<tr data-muc="${h.id}" data-lam="xem" data-arg="${h.id}" tabindex="0" aria-selected="${+tt.dong === h.id || C.chon.has(h.id)}">${bo.o(h, v.get(h.id)).map((x, i) => `<td class="${bo.cot[i].kieu || ''}">${x ?? ''}</td>`).join('')}</tr>`; };
    const than = nhom.map((g) => {
      if (phang) { thu.push(...g.hs.map((h) => h.id)); return g.hs.map(hang).join(''); }
      const mở = mo[g.ma] ?? !g.dong; if (mở) thu.push(...g.hs.map((h) => h.id));
      const gioi = HET[g.ma] ? g.hs.length : GIOI, dau = g.lop ? dauLop(g, tt) : `${g.muc !== undefined && g.muc ? `<span class="ds-a-cham ${g.muc}"></span>` : ''}<b>${e(g.ten)}</b><span class="phu so">${g.hs.length}</span>`;
      return `<tr class="ds-a-nhom"><th colspan="${n}" scope="colgroup"><div class="hang"><button type="button" class="ds-a-mui" data-lam="moNhom" data-arg="${g.ma}:${mở ? 0 : 1}" aria-expanded="${mở}" aria-label="${mở ? 'Gập' : 'Mở'} ${e(g.lop?.ma || g.ten)}">${B.icon(mở ? 'xuong' : 'phai', 16)}</button>${dau}${g.lop ? `<span class="day"></span>${C.nutXepLich(g.lop, tt)}<button type="button" class="link" data-lam="moLopId" data-arg="${g.lop.id}" data-khu="mo-ho-so">Hồ sơ Lớp ›</button><button type="button" class="nut tron nho vuong" data-lam="menuLop" data-arg="${g.lop.id}" aria-label="Thêm thao tác ${e(g.lop.ma)}">${B.icon('ba', 16)}</button>` : ''}</div></th></tr>${mở ? g.hs.slice(0, gioi).map(hang).join('') + (g.hs.length > gioi ? `<tr class="ds-a-them"><td colspan="${n}">${B.link(`Xem thêm ${g.hs.length - gioi}`, { lam: 'xemThem', arg: g.ma })}</td></tr>` : '') : ''}`;
    }).join('');
    C.thuTu(thu);
    const chonHet = thay.length && thay.every((i) => C.chon.has(i));
    return `<div class="the"><table class="bang ds-a-bang"><colgroup>${bo.cot.map((c) => `<col${c.rong ? ` style="width:${c.rong}"` : ''}>`).join('')}</colgroup><thead><tr>${bo.cot.map((c, i) => `<th scope="col" class="${c.kieu || ''}"${c.luat ? ` data-doi-luat="${c.luat}"` : ''}>${i === 0 ? `<input type="checkbox" data-lam="chonHet"${chonHet ? ' checked' : ''} aria-label="Chọn tất cả đang hiện">` : e(c.ten || '')}</th>`).join('')}</tr></thead><tbody data-ds="1">${than}</tbody></table></div>`;
  }

  function bangSos(tt, ds, v) {
    const kn = tt.kn, hs = ds.filter((h) => DL.sos(h).muc && (!kn || DL.sos(h).ky.includes(kn))).sort((a, b) => C.theoViec(v)(a, b) || DL.sos(b).muc - DL.sos(a).muc);
    C.thuTu(hs.map((h) => h.id));
    if (!hs.length) return `<div class="the">${B.rong('Không có HV SOS', B.link('Bỏ lọc', { lam: 'boLoc' }))}</div>`;
    return `<div class="the">${B.bang([cotChk, { ten: 'Học viên', rong: '224px' }, { ten: 'SOS', rong: '96px' }, { ten: 'Kỹ năng yếu', rong: '172px' }, { ten: 'Lý do' }, { ten: 'Case · PA', rong: '176px' }, { ten: 'Bước phối hợp', rong: '120px' }, { ten: 'Bước tiếp', rong: '176px' }], hs.map((h) => { const s = DL.sos(h), c = DL.caseCua(h).filter((x) => x.tt === 'mo'), p = DL.paMo(h)[0];
      return { muc: h.id, lam: 'xem', arg: h.id, chon: +tt.dong === h.id || C.chon.has(h.id), o: [C.oChon(h), C.oHv(h, lopNut(h)), `${B.sos(s, h.id)}<div class="phu">${e(s.luot || '')}</div>`, s.ky.map((k) => `<span class="ds-a-ky"><span class="phu">${DL.nganKy(k, h)}</span> <b class="do so">${C.so(DL.diemKy(h, s.luot, k))}</b></span>`).join(''), C.lyDo(v.get(h.id), true, h), p ? `<div>${e(p.loai)}</div><div class="phu ${p.han < DL.NAY ? 'do' : ''}">${B.ngay(p.han)}</div>` : c.length ? '<span class="vang">Case chưa có PA</span>' : '<span class="vang">Chưa có Case</span>', h.buoc ? (h.buoc.tt === 'cho-duyet' ? B.chip('Chờ duyệt', 'soon') : `<span class="so">${h.buoc.ds.filter((b) => b.chon && b.xong).length}/${h.buoc.ds.filter((b) => b.chon).length} xong</span>`) : s.tam || !DL.laFt(h) ? '<span class="mo">–</span>' : '<span class="vang">Chưa chọn</span>', C.nutViec(h, v.get(h.id), tt)] }; }), { ds: '1', lop: 'ds-a-bang' })}</div>`;
  }

  function ve(goc, tt0) {
    C.moLai();
    const tt = { ...tt0 }; if (!BO[tt.xep]) tt.xep = 'chu-y'; if (tt.lc === 'tat') tt.lc = '';
    const xem = ['sos', 'lich-thi', 'luu-tru'].includes(tt.xem) ? tt.xem : '', v = C.bangViec(tt);
    const pham = C.phamVi(C.dangHoc(), tt), soSos = pham.filter((h) => DL.sos(h).muc).length;
    const tab = [['', 'Học viên', pham.length], ['sos', 'SOS', soSos], ['lich-thi', 'Lịch thi'], ['luu-tru', 'Lưu trữ']];
    let than = '', duoi = '';
    const tim = tt.q && xem !== 'lich-thi';
    C.giuChon(tt);
    if (tim) {
      const kq = C.timHv(tt.q);
      C.thuTu(kq.map((h) => h.id));
      const k = DL.khong(tt.q.trim()), lk = DL.lops.filter((l) => DL.khong(l.ma).includes(k)).slice(0, 12);
      than = (lk.length ? `<div class="hang xuong" style="gap:8px">${lk.map((l) => B.nut(`${l.ma} ›`, { co: 'vua', lam: 'moLopId', arg: l.id })).join('')}</div>` : '') + (kq.length ? bang({ ...tt, xep: 'chu-y' }, kq.slice(0, 40), v, { phang: true }) + (kq.length > 40 ? `<p class="phu so">40 / ${kq.length} HV</p>` : '') : `<div class="the">${B.rong(`Không thấy “${tt.q}”`, B.link('Bỏ tìm', { lam: 'boTim' }))}</div>`);
    } else if (xem === 'lich-thi') than = '<div data-lich></div>';
    else if (xem === 'luu-tru') than = '<div data-luu></div>';
    else {
      const ds = C.apLoc(pham, v, tt);
      duoi = C.chon.size ? C.thanhChon(tt) : `<div class="hang xuong" style="gap:8px">${xem === 'sos' ? `${C.chipLoc(pham.filter((h) => DL.sos(h).muc), v, tt)}${B.chon([{ ma: '', ten: 'Mọi kỹ năng' }, ...DL.KY.map((k) => ({ ma: k, ten: DL.TEN_KY[k] }))], tt.kn, { doi: 'locKn', ten: 'Kỹ năng yếu' })}` : C.chipLoc(pham, v, tt)}${C.dsLoc(tt).length || tt.lc || tt.tv || tt.kn ? B.link('Bỏ lọc', { lam: 'boLoc' }) : ''}</div>`;
      than = !ds.length ? `<div class="the">${B.rong('Không có HV khớp lọc', B.link('Bỏ lọc', { lam: 'boLoc' }))}</div>` : xem === 'sos' ? bangSos(tt, ds, v) : bang(tt, ds, v);
    }
    goc.innerHTML = `<div class="trang ds-a">
      <header class="ds-a-dau-trang" data-khu="dau-ds"><h1 class="h1">Học viên &amp; Lớp</h1>
        <nav class="tabs ds-a-xem-tab" role="tablist" aria-label="Cách xem">${tab.map(([m, t, n]) => `<button type="button" role="tab" aria-selected="${!tim && xem === m}" data-lam="doiXem" data-arg="${m}">${t}${n === undefined ? '' : `<span class="ds-a-so so">${n}</span>`}</button>`).join('')}</nav>
        <span class="day"></span>${['leader', 'cx'].includes(tt.vai) ? `<button type="button" class="link" data-di="trang=pc" data-khu="phan-cong">Phân công GV ›</button>` : ''}${C.nutDau(tt)}</header>
      <div class="ds-a-loc" data-khu="tim-loc"><div class="hang xuong" style="gap:10px">${B.oTim(tt.q || '', { go: 'q', goiY: 'Tìm HV, lớp' })}${tim ? '' : `${C.locChung(tt, xem === 'lich-thi')}${C.locLop(tt)}${C.locTvv(tt)}`}</div>${duoi ? `<div class="hang gian">${duoi}${!xem && !C.chon.size ? `<span class="ds-a-xep">${tt.xep === 'lop' ? `${B.link('Mở hết', { lam: 'moHet', arg: '1' })}${B.link('Gập hết', { lam: 'moHet', arg: '0' })}` : ''}<span class="phu">Xếp theo</span>${B.doan([{ ma: 'chu-y', ten: 'Cần chú ý', lam: 'doiXep' }, { ma: 'lop', ten: 'Lớp', lam: 'doiXep' }, { ma: 'thi', ten: 'Ngày thi', lam: 'doiXep' }], tt.xep)}</span>` : ''}</div>` : ''}</div>
      <div${xem === 'lich-thi' ? '' : ` data-khu="${xem === 'sos' ? 'sos' : 'danh-sach'}"`}>${than}</div></div>`;
    if (xem === 'lich-thi') C.lichThi(goc.querySelector('[data-lich]'), tt);
    if (xem === 'luu-tru' && !tim) C.luuTru(goc.querySelector('[data-luu]'), tt);
  }

  C.bangSos = bangSos;

  const lam = {
    ...C.LAM_TRANG,
    xem: (id) => { C.moViec(id, undefined); C.LAM_TRANG.lamViec(`${id}:`); },
    doiXem: (m) => { C.chon.clear(); KHUNG.di({ xem: m, q: null, loc: null, kn: null }); },
    doiXep: (x) => KHUNG.di({ xep: x }, { thay: true }),
    locKn: (a, el) => KHUNG.di({ kn: el.value }, { thay: true }),
    moNhom: (arg) => { const i = arg.lastIndexOf(':'); mo[arg.slice(0, i)] = arg.slice(i + 1) === '1'; KHUNG.ve(); },
    moHet: (v) => { for (const b of document.querySelectorAll('.k-than [data-lam="moNhom"]')) mo[b.dataset.arg.slice(0, b.dataset.arg.lastIndexOf(':'))] = v === '1'; KHUNG.ve(); },
    xemThem: (ma) => { HET[ma] = true; KHUNG.ve(); },
    ganGv: (id, el) => { const l = DL.lop(id), ky = Object.entries(l.gv).find(([, g]) => !g)?.[0]; if (!ky) return;
      KHUNG.menu(el, [`${DL.nganKy(ky, id)} · ${l.ma}`, ...DL.nguois.filter((n) => n.vai === 'gv').map((n) => ({ ten: `${n.ten} · ${DL.soLopGv(n.id)} lớp`, lam: () => KHUNG.doi(() => DL.lam.phanCong(id, ky, n.id), `Đã gán ${n.ten} dạy ${DL.nganKy(ky, id)} · ${l.ma}`) }))]); },
    menuLop: (id, el) => KHUNG.menu(el, [{ ten: 'Hồ sơ Lớp', lam: () => KHUNG.moLop(id) }, ['tvv', 'leader', 'cx'].includes(KHUNG.tt.vai) && { ten: 'Thêm học viên', lam: () => C.hopThemHv(id) }, { ten: 'Xuất Excel lớp', lam: () => KHUNG.toast(`Đã tải Excel: ${DL.lop(id).ma}`) }, ['leader', 'cx'].includes(KHUNG.tt.vai) && { ten: 'Phân công GV', lam: () => KHUNG.di({ trang: 'pc' }) }].filter(Boolean), { phai: true }),
  };

  PA.them({ ma: 'ds-a', trang: 'ds', ten: 'A · Một danh sách, ba cách xếp',
    loi: 'Mọi HV trong một danh sách; đổi cách xếp, không đổi trang.',
    doiLuat: [{ ma: 'DL1', khu: 'danh-sach', nay: 'Muốn nhắc phải mở từng việc rồi gõ @ trong Bình luận.', doi: 'Nút "Nhắc" gửi chuông cho người phải làm, ghi vào lịch sử HV.', viSao: 'Thấy chỗ lệch nhịp thì đẩy được ngay tại dòng.' }],
    lam, ve });
})();
