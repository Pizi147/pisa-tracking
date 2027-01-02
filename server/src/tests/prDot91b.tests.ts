import { moDomGia } from './domGia.ts';

/** PHÉP KIỂM ĐỢT 91b (N627): trong một dòng, một panel, mỗi thông tin ghi một lần. Mã ca = số mục ở `docs/superpowers/specs/2027-01-02-dot-91/ke-hoach.md`. Tên HV là tên giả. */
export async function runPrDot91bTests(t: any) {
  const { checkAsync, assert } = t;
  console.log('\nĐợt 91b · Chữ lặp');
  const dem = (chu: string, x: string) => chu.split(x).length - 1;
  const bang = (co: unknown, can: unknown, ten = '') => assert(JSON.stringify(co) === JSON.stringify(can), `${ten}: có ${JSON.stringify(co)}, cần ${JSON.stringify(can)}`);

  // ---------------------------------------------------------------- 4 · panel Chấm Speaking
  const T1 = '2026-11-23', T2 = '2026-12-28';   // W4 NOV, W5 DEC
  let so = 0;
  const bai = (ten: string, o: any = {}) => {
    const id = ++so, { band = null, gv = null, cell = {}, ...khac } = o;
    const o1 = { skill: 'speaking', required: true, band, progress: band === null ? 'due' : 'scored', canEdit: true, editable: true, weekStart: khac.weekStart ?? T2, periodId: 5, periodCode: 'X', gvCham: gv && { id: 1, ten: gv }, ...cell };
    return { attemptId: id, studentId: o.hv ?? id, studentName: ten, studentCode: `HV${id}`, attemptNo: 0, status: 'planned', mt0Sos: [], classId: 9, classCode: 'BC BE 30', weekStart: T2, kyVong: null, cho: band === null,
      result: { required: ['speaking'], scoredRequired: band === null ? 0 : 1, sosLevel: null },
      cell: o1, cells: [o1], ...khac };
  };
  const mo = async (rows: any[]) => {
    const g = await moDomGia(`export { PanelChamSpeaking } from './modules/congViec/PanelChamSpeaking.tsx';`, { api: (_m, url) => (url.startsWith('/my-work/cham-speaking') ? { rows, soBai: rows.filter((r) => r.cho).length } : null) });
    await g.ve('PanelChamSpeaking', { onDong() {}, onDaLam() {}, lop: 9 }); await g.yen(20);
    const hang = g.doc.body.querySelectorAll('[data-phu-odiem]').filter((x: any) => x.closest('tr')).map((x: any) => x.textContent as string);
    const kq = { chu: g.chu(), hang, phieu: g.doc.body.querySelectorAll('tr a').filter((x: any) => /^MT\d/.test(x.textContent)).map((x: any) => x.getAttribute('href') as string) };
    await g.het();
    return kq;
  };
  const NAY = 'nay ở BC FT 63';
  await checkAsync('91b-4a · Chấm Speaking: hai HV cùng tuần, lớp mới thì đầu panel ghi một lần; dưới tên chỉ còn "MTn ›" mở phiếu của HV đó', async () => {
    const { chu, hang, phieu } = await mo([bai('HV Một', { lopNay: 'BC FT 63' }), bai('HV Hai', { lopNay: 'BC FT 63' })]);
    bang([dem(chu, NAY), dem(chu, 'W5 DEC')], [1, 1], chu);
    assert(chu.includes(`BC BE 30 · W5 DEC · ${NAY}`), chu);
    bang(hang.slice(0, 2).map((x: string) => x.trim()), ['MT0 ›', 'MT0 ›'], 'dưới tên'); bang(new Set(phieu).size, 2, `mỗi HV một phiếu: ${phieu}`);
  });
  await checkAsync('91b-4b · khác lớp mới, hoặc một HV chưa đổi lớp: ghi ở từng HV, mỗi HV một lần; đầu panel không ghi', async () => {
    const hai = await mo([bai('HV Một', { lopNay: 'BC FT 63' }), bai('HV Hai', { lopNay: 'BC FT 64' })]);
    bang([dem(hai.chu, NAY), dem(hai.chu, 'nay ở BC FT 64'), dem(hai.chu, `W5 DEC · ${NAY}`)], [1, 1, 0], hai.chu);
    const mot = await mo([bai('HV Một', { lopNay: 'BC FT 63' }), bai('HV Hai')]);
    bang([dem(mot.chu, NAY), dem(mot.chu, `W5 DEC · ${NAY}`)], [1, 0], mot.chu);
  });
  await checkAsync('91b-4c · hai tuần: từng HV ghi tuần của mình; bài đã có điểm ở tuần khác không làm bài chờ ghi lại tuần', async () => {
    const hai = await mo([bai('HV Một', { weekStart: T1 }), bai('HV Hai')]);
    assert(hai.hang.some((x: string) => x.includes('W4 NOV')) && hai.hang.some((x: string) => x.includes('W5 DEC')), JSON.stringify(hai.hang));
    const da = await mo([bai('HV Một'), bai('HV Hai', { weekStart: T1, band: 5 })]);
    assert(!/W5 DEC/.test(da.hang[0]), `bài chờ: ${da.hang[0]}`);
    assert(da.hang.some((x: string) => x.includes('W4 NOV')), `bài đã có điểm phải ghi tuần của nó: ${JSON.stringify(da.hang)}`);
  });
  await checkAsync('91b-4d · hai lượt cùng tuần: mỗi dòng ghi lượt của mình, không ghi lại tuần', async () => {
    const { hang } = await mo([bai('HV Một', { hv: 77 }), bai('HV Một', { hv: 77, attemptNo: 1, mt0Sos: undefined })]);
    bang([hang.filter((x: string) => x.includes('MT0')).length, hang.filter((x: string) => x.includes('MT1')).length, hang.filter((x: string) => x.includes('W5 DEC')).length], [1, 1, 0], JSON.stringify(hang));
  });
  await checkAsync('91b-4e · một HV vắng: dòng vắng vẫn còn, chỉ ở HV đó; lớp mới vẫn ở đầu panel', async () => {
    const { chu, hang } = await mo([bai('HV Một', { lopNay: 'BC FT 63', cell: { doiTu: T1 } }), bai('HV Hai', { lopNay: 'BC FT 63' })]);
    bang([dem(chu, NAY), hang.filter((x: string) => /vắng/i.test(x)).length], [1, 1], chu);
  });
  await checkAsync('91b-4f · "Đã có điểm": cùng người chấm thì ghi một lần cạnh số bài; khác người thì ghi từng dòng', async () => {
    const cung = await mo([bai('HV Một', { band: 5, gv: 'GV Mẫu' }), bai('HV Hai', { band: 6, gv: 'GV Mẫu' })]);
    bang([dem(cung.chu, 'GV Mẫu'), cung.chu.includes('Đã có điểm · 2 bài · GV chấm: GV Mẫu')], [1, true], cung.chu);
    const khac = await mo([bai('HV Một', { band: 5, gv: 'GV Mẫu' }), bai('HV Hai', { band: 6, gv: 'GV Khác' }), bai('HV Ba', { band: 6 })]);
    bang([dem(khac.chu, 'GV chấm: GV Mẫu'), dem(khac.chu, 'GV chấm: GV Khác'), khac.chu.includes('3 bài · GV chấm')], [1, 1, false], khac.chu);
  });

  // ---------------------------------------------------------------- 5 · dòng nhóm đã bung
  const o = (g: any, chon: string): string[] => g.doc.body.querySelectorAll(chon).map((x: any) => x.textContent as string);
  const HAN = '2027-01-08';
  await checkAsync('91b-5a · Công việc: dòng nhóm đã ghi kỹ năng, người phụ trách thì dòng từng HV không ghi lại; khác thì ghi; hạn vẫn ở từng dòng', async () => {
    const con = (id: number, x: any = {}) => ({ key: `pa:${id}`, group: 'ghi_ket_qua_pa', tieuDe: `Kết quả PA · MT2 · HV ${id}`, contextLabel: 'MT2', studentId: id, studentName: `HV ${id}`, classId: 9, classCode: 'UB FT 98', kyNang: ['S'], owner: 'Trần Thử Giữ', ownerId: 5, mine: false, urgency: 'normal', due: HAN, actionLabel: 'Ghi kết quả PA', reason: '', ...x });
    const nhom = (x: any, ds: any[]) => ({ ...con(0), studentId: null, studentName: '', key: 'gop:pa', gopHien: true, actionLabel: `${ds.length} HV`, con: ds, ...x });
    const g = await moDomGia(`export { DanhSachViec } from './modules/congViec/DanhSachViec.tsx';`);
    const ve = async (it: any) => {
      await g.ve('DanhSachViec', { muc: [{ key: 'han-tuan-nay', label: 'Tuần này', items: [it] }], dem: new Map(), soHien: 10, onOpen() {}, chon: null, xong: new Set(), moTrang: () => false, moCaDong: () => false, theoDoi: () => false, coPt: true, nhomXo: { mo: () => true, dat() {} } });
      return { kn: o(g, '.cv-kn'), pt: o(g, '.cvA-pt').map((x: string) => x.replace(/Trần Thử GiữThử Giữ/, 'Trần Thử Giữ')), han: o(g, '.cvA-v .cvA-hn').length };
    };
    const cung = await ve(nhom({}, [con(1), con(2)]));
    bang([cung.kn, cung.pt.filter((x: string) => x.includes('Giữ')).length, cung.han], [['S'], 1, 3], 'giống nhau');
    const khac = await ve(nhom({ kyNang: undefined, owner: undefined, ownerId: undefined }, [con(1), con(2, { kyNang: ['L'], owner: 'Lê Thử Khác', ownerId: 6 })]));
    bang([khac.kn, khac.pt.filter((x: string) => x.includes('Giữ')).length, khac.pt.filter((x: string) => x.includes('Khác')).length], [['S', 'L'], 1, 1], 'khác nhau');
    const doi = await ve(nhom({}, [con(1, { doiNguoi: { loai: 'ket_qua_pa', id: 1 } }), con(2)]));
    bang(doi.pt.length + o(g, '.cvA-con button').filter((x: string) => x.includes('Giữ')).length >= 2, true, 'nơi đổi được người vẫn còn tên để bấm');
    await g.het();
  });
  await checkAsync('91b-5b · Đang theo dõi: nhóm "n HV" ghi tên việc, người một lần; nhóm lớp nhiều loại việc thì từng dòng vẫn ghi việc của mình', async () => {
    const td = (id: number, ten: string, x: any = {}) => ({ loai: 'bao_ph', refId: id, tieuDe: `Trao đổi với PH · Vi phạm · HV ${id}`, studentId: id, studentName: `HV ${id}`, classCode: 'UB FT 98', phuTrach: ten, han: HAN, quaHan: false, trangThai: 'mo', nhanTrangThai: '', xongLuc: null, cn: null, ...x });
    const mo = async (ds: any[], theoLop: boolean) => {
      const g = await moDomGia(`export { DsTheoDoi } from './modules/congViec/TabTheoDoi.tsx';`, { api: (_m, url) => (url.startsWith('/my-work/theo-doi') ? { nhom: [{ loai: 'bao_ph', mo: ds, vuaXong: [] }], tuyen: [], lop: { 'UB FT 98': 9 } } : null) });
      await g.ve('DsTheoDoi', { chon: null, onMo() {}, onCo() {}, cn: null, khuLoc: null, onDem() {}, onXoaLoc() {}, theoLop }); await g.yen(20);
      if (!o(g, '.cvA-ten').includes('HV 1')) await g.bam(/2 HV/);
      const kq = { viec: o(g, '.cv-ten-viec'), pt: o(g, '.cvA-pt').filter(Boolean), ten: o(g, '.cvA-ten').filter((x: string) => /^HV \d/.test(x)), han: o(g, '.cvA-v .cvA-hn').length };
      await g.het();
      return kq;
    };
    const cung = await mo([td(1, 'TVV A'), td(2, 'TVV A')], false);
    bang([cung.viec.length, cung.pt, cung.ten, cung.han], [1, ['TVV A'], ['HV 1', 'HV 2'], 3], 'cùng người');
    const khac = await mo([td(1, 'TVV A'), td(2, 'TVV B')], false);
    bang(khac.pt, ['2 người', 'TVV A', 'TVV B'], 'khác người');
    const lop = await mo([td(1, 'TVV A'), td(2, 'TVV A')], true);
    bang([lop.viec.length, lop.pt], [1, ['TVV A']], 'theo lớp');
  });
  // ---------------------------------------------------------------- 6 · trong một panel
  await checkAsync('91b-6a · Trao đổi với PH nhiều HV: số HV, tuần vào lớp, tên HV, ngày báo và kết quả mỗi thứ một lần; bỏ chọn một HV thì vẫn thấy đã chọn mấy', async () => {
    const em = (id: number, x: any = {}) => ({ chuoi: null, trangThai: 'mo', ketQua: null, ketQuaCu: null, ngayBao: null, coThe: true, ten: `HV ${id}`, ma: `M-${id}`, emId: id, ptCu: 7, hanChon: null, lopCu: 'CP FT 97', lopMoi: 'CP FT 98', tuan: 'W1 JAN 2027',
      moTa: { cauDau: 'TVV báo PH: con chuyển sang lớp CP FT 98 từ W1 JAN 2027.', luot: '', chuaDat: false, datMon: null, dong: [{ nhan: 'Lớp', chu: '**CP FT 97 → CP FT 98**' }, { nhan: 'Vào lớp', chu: '**W1 JAN 2027**' }] }, ...x });
    const mo = async (lo: any) => {
      const g = await moDomGia(`export { PanelBaoPhNhieu } from './modules/congViec/PanelBaoPhNhieu.tsx';`, { api: (_m, url) => (url.startsWith('/y-thuc/bao-ph-lo') ? lo : null) });
      await g.ve('PanelBaoPhNhieu', { it: { key: 'gop:cl', group: 'bao_ph_yt', classCode: 'CP FT 98', tieuDe: '', con: Object.keys(lo).map((k) => ({ viecId: Number(k), studentId: Number(k), studentName: `HV ${k}`, due: HAN })) }, onDong() {}, onDaLam() {}, onTiep: null }); await g.yen(20);
      return g;
    };
    const phang = (g: any) => g.chu().replaceAll('\u00a0', ' ');
    const g = await mo({ 1: em(1), 2: em(2), 3: em(3) });
    bang([dem(phang(g), '3 HV'), dem(phang(g), 'đã chọn'), dem(phang(g), 'Còn '), dem(phang(g), 'vào W1 JAN 2027'), dem(phang(g), 'CP FT 98')], [3, 0, 0, 0, 2], phang(g));   // 3 HV: tiêu đề, câu Mô tả, nút Hoàn thành · lớp mới: dòng phụ, câu Mô tả
    await g.bam(/HV 1M-1/);
    bang([dem(phang(g), 'HV 1'), dem(phang(g), 'con chuyển sang lớp')], [1, 0], 'mở HV 1');
    const o1 = g.doc.body.querySelectorAll('textarea').find((x: any) => /HV 1/.test(x.getAttribute('aria-label') ?? ''));
    assert(!!o1, 'ô Kết quả vẫn đọc ra tên HV');
    await g.tich(g.doc.body.querySelectorAll('.lo-chon')[0]); assert(phang(g).includes('2/3 HV đã chọn'), phang(g)); await g.het();
    const k = await mo({ 1: em(1, { trangThai: 'xong', ketQua: 'PH đồng ý', ngayBao: '2026-12-12' }), 2: em(2, { tuan: 'W2 JAN 2027' }), 3: em(3, { lopCu: 'CP FT 96' }) });
    bang([dem(phang(k), 'vào W1 JAN 2027'), dem(phang(k), 'vào W2 JAN 2027')], [1, 1], 'khác tuần thì từng HV ghi');
    await k.bam(/HV 1M-1/);
    bang([dem(phang(k), 'Đã báo 12/12/26'), dem(phang(k), 'PH đồng ý')], [1, 1], phang(k)); await k.het();
  });
  /** Khối giao việc rỗng của máy chủ (`KhoiGv`): người xem chỉ xem. */
  const KHOI = { id: 5, tieuDe: '', studentId: 1, mo: true, phuTrach: [], macDinh: [], duocGiao: false, giaoBoi: null, giaoLuc: null, han: null, hanMacDinh: null, hanChon: null, coTheSuaHan: false, theoDoi: [], toiTheoDoi: false, coTheDoiNguoi: false, coTheSuaTheoDoi: false, hoanTacDuoc: false, moTa: null, coTheSuaMoTa: false, lichSu: [] };
  const veMot = async (ten: string, tep: string, p: any, api: (url: string) => any) => {
    const g = await moDomGia(`export { ${ten} } from './modules/${tep}.tsx';`, { api: (_m, url) => api(url) ?? null });
    await g.ve(ten, { onDong() {}, onDaLam() {}, onTiep: null, ...p }); await g.yen(20);
    return Object.assign(g, { phang: () => g.chu().replaceAll('\u00a0', ' ') });
  };
  await checkAsync('91b-6b · Theo dõi Báo cáo PH: số lớp, hạn, ngày xong một lần; vào một lớp thì hạn ở đầu panel, không dưới từng cột', async () => {
    const lop = (id: number, x: any = {}) => ({ id, ma: `CP FT ${id}`, du: false, dot: 'd', han: HAN, gvcn: null, duPhan: 1, tongPhan: 2, thieu: [{ khoa: 'writing1', ngan: 'W1', hv: 1, ai: ['GV Mẫu'] }], ...x }), du = { du: true, duPhan: 2, thieu: [] };
    const dot = { key: 'bc-dot:1', ten: 'Báo cáo tháng 12/2026', chiNhanh: 'Cẩm Phả', han: HAN, hanRieng: false, xong: null, thieu: 1, homNay: '2027-01-02', lop: [lop(97), lop(98, du)], suaHan: null };
    const phan = (khoa: string) => ({ khoa, ten: khoa, ngan: khoa, nguoi: [], gv: [], laToi: false });
    const mo = (d: any) => veMot('PanelTheoDoiBc', 'congViec/PanelTheoDoiBc', { it: { key: d.key, tieuDe: d.ten } }, (url) => (/\/lop\/97$/.test(url) ? { lop: { id: 97, ma: 'CP FT 97', ct: 'FT', bo: [] }, dot: 'd', dsDot: [], vietHo: false, phan: [phan('listening'), phan('reading')], em: [{ id: 1, ten: 'HV 1', dob: null, o: {}, khong: {} }] } : url.startsWith('/bao-cao-ph/theo-doi/') ? d : null));
    const a = await mo(dot);
    bang([dem(a.phang(), '2 lớp'), dem(a.phang(), '1/2'), a.phang().includes('Xong khi đủ lớp')], [0, 2, true], a.phang());   // 1/2: nhóm Thiếu, "đủ 1/2 phần"
    await a.bam(/CP FT 97/); await a.yen(20);
    bang([dem(a.phang().split('Học viên')[0], '08/01/27'), o(a, 'th').filter((x: string) => x.includes('08/01/27')).length], [1, 0], a.phang()); await a.het();
    const x = await mo({ ...dot, xong: '2027-01-01', lop: [lop(97, du), lop(98, du)] });
    bang([dem(x.phang(), '01/01/27'), o(x, '.so-dem')], [1, []], x.phang()); await x.het();
  });
  await checkAsync('91b-6c · Nhận thông tin: tuần chung ghi một lần; có HV huỷ hoặc khác tuần thì cột Vào tuần còn nguyên; Đổi GV cũng vậy', async () => {
    const em = (id: number, x: any = {}) => ({ lenhId: id, studentId: id, ten: `HV ${id}`, ma: `M-${id}`, lopCu: { id: 1, code: 'CP FT 97' }, lopMoi: { id: 2, code: 'CP FT 98' }, tuan: '2027-01-04', trangThai: 'cho', ...x });
    const doi = (id: number, x: any = {}) => ({ doiId: id, khoa: id === 1 ? 'listening' : 'reading', ct: 'FT', gvCu: 'GV A', gvMoi: 'GV B', hieuLuc: '2027-01-04', trangThai: 'hieu_luc', ...x });
    const mo = async (nt: any) => {
      const g = await veMot('PanelNhanTin', 'congViec/PanelNhanTin', { it: { key: 'nhan_tin:5', classCode: 'CP FT 98' } }, (url) => (/nhan_tin\/5$/.test(url) ? { ...KHOI, loai: 'nhan_tin', id: 5, nhanTin: { id: 5, loai: 'chuyen_lop', lop: { id: 2, code: 'CP FT 98' }, trangThai: 'mo', xong: null, coTheXacNhan: false, coTheMoLai: false, em: [], gvLopMoi: [], doi: [], ...nt } } : null));
      const kq = { hv: dem(g.phang(), '2 HV'), tuan: dem(g.phang(), 'W1 JAN 2027'), cot: o(g, '[role="columnheader"]') }; await g.het(); return kq;
    };
    bang(await mo({ em: [em(1), em(2)] }), { hv: 1, tuan: 1, cot: ['Học viên'] }, 'cùng tuần');
    bang((await mo({ em: [em(1), em(2, { trangThai: 'huy' })] })).cot, ['Học viên', 'Vào tuần'], 'có HV huỷ');
    bang(await mo({ em: [em(1), em(2, { tuan: '2027-01-11' })] }), { hv: 1, tuan: 1, cot: ['Học viên', 'Vào tuần'] }, 'khác tuần');
    bang(await mo({ loai: 'doi_gv', doi: [doi(1), doi(2)] }), { hv: 0, tuan: 1, cot: ['Môn / kỹ năng', 'Giáo viên'] }, 'đổi GV');
    bang((await mo({ loai: 'doi_gv', doi: [doi(1), doi(2, { trangThai: 'huy' })] })).cot, ['Môn / kỹ năng', 'Giáo viên', 'Hiệu lực'], 'đổi GV có dòng huỷ');
  });
  await checkAsync('91b-6d · Nhập điểm nhiều lớp: tuần và môn giống nhau ở đầu panel, khối lớp chỉ còn lượt, số bài; khác môn thì từng khối ghi', async () => {
    const c = (id: number, mt: string, phu: string) => ({ key: `score:${id}`, group: 'score', classId: id, classCode: `MB FT ${id}`, contextLabel: `${mt} · W5 DEC`, phu, reason: '', soBai: 3, kn: 'listening', kns: ['listening'], kind: 'mock', periodId: 5, tuanThi: T2, studentId: null, mine: true });
    const mo = async (con: any[]) => {
      const g = await veMot('PanelNhapDiemTuan', 'congViec/PanelNhapDiemTuan', { tuMo: true, it: { key: 'gop:diem', group: 'score', tuanThi: T2, mine: true, due: HAN, con } }, () => null);
      const kq = { tuan: dem(g.phang(), 'W5 DEC'), mon: dem(g.phang(), 'Listening'), khoi: o(g, '.pc-kl-meta') }; await g.het(); return kq;
    };
    bang(await mo([c(1, 'MT2', 'Listening'), c(2, 'MT3', 'Listening')]), { tuan: 1, mon: 1, khoi: ['MT23 bài', 'MT33 bài'] }, 'giống nhau');
    bang((await mo([c(1, 'MT2', 'Listening'), c(2, 'MT3', 'Reading')])).khoi, ['MT2Môn của bạn: Listening3 bài', 'MT3Môn của bạn: Reading3 bài'], 'khác môn');
  });
  await checkAsync('91b-6e · Báo cáo PH sắp mở: lớp mở cùng ngày ở tiêu đề thì không ghi lại ngày; khác ngày thì ghi', async () => {
    const d = (id: number, mo: string) => ({ classId: id, code: `CP BE ${id}`, dot: 'd', nhanDot: 'Progress', mo }), g = await veMot('BaoCaoPhSapMo', 'congViec/SapToi', { sapToi: { baoCaoPh: [d(1, '2027-01-04'), d(2, '2027-01-04'), d(3, '2027-01-06')] } }, () => null);
    await g.bam('3 lớp mở Báo cáo PH');
    bang(o(g, 'li').map((x: string) => x.replaceAll('\u00a0', ' ').trim()), ['CP BE 1 Progress', 'CP BE 2 Progress', 'CP BE 3 Progress · mở 06/01/27'], 'từng lớp'); await g.het();
  });
  await checkAsync('91b-6f · GV chấm quá hạn: mỗi dòng một chip hạn, chi tiết một dòng cũng một', async () => {
    const dong = { key: 'k1', classId: 9, lop: 'MB FT 98', luot: null, luotChu: 'MT2', tuan: T1, periodId: 5, kns: ['listening'], knChu: 'L', soBai: 2, han: '2026-12-09', em: [1], nhapHo: false };
    const g = await veMot('PanelGvTre', 'worklist/PanelGvTre', { nguon: '/tong-quan/gv-tre', tieuDe: 'GV chấm quá hạn', cauHinh: { loai: 'x', trong: '', cachTinh: '', theoGv: true } }, (url) => (url.startsWith('/tong-quan/gv-tre') ? { chiNhanh: null, soGv: 1, soBai: 2, soBaiChuaCoGv: 0, choCham: 0, nhom: [{ gvId: 3, ten: 'GV Mẫu', soBai: 2, dong: [dong] }] } : null));
    bang(dem(g.phang(), 'hạn 09/12/26'), dem(g.phang(), 'quá hạn 09/12/26'), 'danh sách chỉ còn chip');
    await g.bam(/MB FT 98/); await g.yen(20); bang([dem(g.phang(), '09/12/26'), g.phang().includes('thi W4 NOV')], [1, true], g.phang()); await g.het();
  });
  await checkAsync('91b-6g · Chuyển lớp nhiều HV: lớp đang ở chỉ ở tiêu đề, không thành một cột', async () => {
    const r = (id: number) => ({ id, fullName: `HV ${id}`, dob: null, lenhChuyen: null, mocChuyen: null }), g = await veMot('ChuyenLopNhieuEm', 'students/ChuyenLopPanel', { classId: 9, emIds: [1, 2], lop: { code: 'UB FT 98', branchId: 1 }, onClose() {} }, (url) => (/\/roster/.test(url) ? [r(1), r(2), r(3)] : null));
    bang([dem(g.phang(), 'UB FT 98'), dem(g.phang(), 'HV 1'), dem(g.phang(), 'HV 3')], [1, 1, 0], g.phang()); await g.het();
  });
  await checkAsync('91b-6h · Tuyến SOS có dải "Chờ Head duyệt bỏ": từng bước, từng kỹ năng chỉ còn lý do; kỹ năng đã bỏ vẫn ghi "Đã bỏ"; không có dải thì bước vẫn ghi', async () => {
    const cho = { yc: 3, han: HAN, lyDo: 'PH đã nắm', xin: 7 }, kn = (id: number, ten: string, x: any) => ({ caseId: id, chonId: 1, ten, lyDo: `Lý do ${ten}`, han: null, yc: null, xin: null, khoiPhuc: false, ...x });
    const tuyen = (x: any = {}) => ({ loai: 'phoi_hop', tieuDe: 'Phối hợp SOS · MT2', xong: 1, tong: 3, em: null, cha: null, buoc: [{ khoa: 'len_sos', ten: 'Hệ thống báo SOS 3', trangThai: 'xong', nguoi: null, ngay: T1 }, { khoa: 'b1', ten: 'GVCN meeting với HV', trangThai: 'bo', nguoi: 'GV Mẫu', them: { choBo: cho } }],
      kyNangBo: [kn(1, 'Listening', { trangThai: 'cho', yc: 3, xin: 7 }), kn(2, 'Reading', { trangThai: 'bo' })], ...x });
    const g = await veMot('KhoiTuyen', 'yThuc/KhoiTuyen', { tuyen: tuyen() }, () => null);
    const trong = (x: string) => o(g, '.tb-ct').filter((y: string) => y === x).length;
    bang([dem(g.phang(), 'Chờ Head duyệt bỏ'), trong('Đã bỏ'), dem(g.phang(), 'PH đã nắm'), dem(g.phang(), 'Lý do Listening')], [1, 1, 1, 1], g.phang());
    await g.ve('KhoiTuyen', { tuyen: tuyen({ buoc: tuyen().buoc.map((b: any) => (b.them ? { ...b, them: { choBo: { ...cho, yc: null } } } : b)), kyNangBo: [] }) });
    bang(trong('Chờ Head duyệt bỏ'), 1, 'thẻ không rút được, không có dải'); await g.het();
  });
  await checkAsync('91b-6i · Thiếu điểm ở đầu trang Lớp: một đợt thì số HV ghi một lần; nhiều đợt thì từng đợt ghi', async () => {
    const d = (dot: string, ...hv: number[]) => ({ dot, periodId: 5, tuan: T1, hv: hv.map((id) => ({ id })) });
    const g = await veMot('DongThieuDiem', 'classes/DauTrangLop', { classId: 9, ft: true }, () => ({ ds: [d('MT2', 1, 2)], tuanNay: T2 }));
    bang([dem(g.phang(), '2 HV'), g.phang().includes('MT2 ›')], [1, true], g.phang()); await g.het();
    const h = await veMot('DongThieuDiem', 'classes/DauTrangLop', { classId: 9, ft: true }, () => ({ ds: [d('MT2', 1, 2), d('MT1', 1)], tuanNay: T2 }));
    bang(h.phang().replaceAll('\u00a0', ' ').includes('MT2 · 2 HV ›'), true, h.phang()); await h.het();
  });
  await checkAsync('91b-6k · Xử lý vi phạm: bậc, ngày ở đầu panel; chờ Head, bị từ chối thì trạng thái một lần; không có gì để ghi thì không vẽ khung rỗng', async () => {
    const m = (x: any) => ({ id: 7, studentId: 1, ten: 'HV 1', nhan: 'WL1', statusLabel: 'Đã xử lý', status: 'done', performedOn: '2026-12-31', nguoi: 'GV Mẫu', taoBoi: 'GV Mẫu', createdAt: '2026-12-31T03:00:00.000Z', quyetLuc: null, note: null, moTaMay: null, soTep: 0, canManage: false, coTheSua: false, coTheThuHoi: false, coTheKhoiPhuc: false, lanSau: true, chiXem: true, viPham: [], chuaXuLy: [], nhatKyThuHoi: [], the: null, thuHoi: null, thayThe: null, tuyen: null, ...x });
    const mo = async (x: any) => {
      const g = await veMot('XuLyDaXong', 'yThuc/XuLyDaXong', { lan: 7, lop: 'MB FT 98', vpIds: [], onClose() {} }, (url) => (/discipline-measures|xu-ly/.test(url) ? m(x) : KHOI));
      const kq = [dem(g.phang().split('Nhật ký')[0], 'WL1'), dem(g.phang().split('Nhật ký')[0], '31/12/26'), dem(g.phang(), x.statusLabel ?? '~'), o(g, '.xl-the').length]; const chu = g.phang(); await g.het(); return [kq, chu] as const;
    };
    const the = { id: 3, trangThai: 'cho', taoLuc: '2026-12-31T03:00:00.000Z', nguoiXinId: 99, hanDuyet: null, lyDoTuChoi: null, nguoiDuyet: null };
    const a = await mo({}); bang(a[0], [1, 1, 0, 0], a[1]);
    const b = await mo({ status: 'cho_duyet', statusLabel: 'Chờ Head duyệt', performedOn: null, the }); bang(b[0], [1, 1, 1, 0], b[1]);
    const c = await mo({ status: 'tu_choi', statusLabel: 'Head từ chối', performedOn: null, the: { ...the, trangThai: 'tu_choi', nguoiDuyet: 'Head', lyDoTuChoi: 'chưa đủ' }, quyetLuc: '2027-01-02T03:00:00.000Z' }); bang(c[0].slice(0, 2), [1, 1], c[1]); assert(c[1].includes('Head từ chối 02/01/27'), c[1]);
  });
  await checkAsync('91b-7 · chỗ hẹp: người viết ở dải phần Báo cáo PH ghi tên gọn, đủ tên ở title; ô Phụ trách đủ chỗ cho tên bốn chữ', async () => {
    const { readFileSync } = await import('node:fs');
    const doc = (p: string) => readFileSync(`web/src/${p}`, 'utf8').replace(/\r/g, '');
    const tab = doc('modules/classes/TabBaoCaoPh.tsx');
    assert(/ten=\{tenO\} tenDu=\{tenDu\}/.test(tab) && /title=\{doi \? undefined : tenDu\}/.test(tab) && /tenGon\(g\.ten\)/.test(tab), 'dải phần: tên gọn, title đủ tên');
    const css = doc('index.css'), hep = /@container pn \(min-width: 640px\) and \(max-width: 799px\) \{([\s\S]*?)\n  \}/.exec(css)?.[1] ?? '';
    assert(/\.kgv-ht \{ padding-inline: 4px; \}/.test(hep), 'lề khối đầu panel 720');
    assert((css.match(/\.kgv\.co-ht \{ grid-template-columns: max-content minmax\(max-content, 1fr\) (?:auto|minmax\(0, 256px\)); \}/g) ?? []).length === 2, 'tên giữ chỗ trước ô Hạn');
  });
  await checkAsync('91b-8 · khung việc đang chờ Head duyệt bỏ: "Chờ duyệt bỏ" ở dưới nút Trạng thái, không ở ô Hạn; việc không có ô Trạng thái thì một dòng riêng trong ô Hạn; rút thì hết', async () => {
    const khoi = (x: any = {}) => ({ loai: 'bao_ph', id: 1, tieuDe: 'Trao đổi với PH', studentId: 1, phuTrach: [{ id: 7, ten: 'Nguyễn Trương Hoài Thư' }], macDinh: [], duocGiao: false, giaoBoi: null, giaoLuc: null, mo: true, han: '2027-01-05', gio: null, hanMacDinh: null, hanChon: null,
      coTheSuaHan: false, theoDoi: [], toiTheoDoi: false, coTheDoiNguoi: false, coTheSuaTheoDoi: false, hoanTacDuoc: false, moTa: null, coTheSuaMoTa: false, lichSu: [], choBo: true, hoanThanh: { xong: false, coThe: true }, ketQua: null, ...x });
    const mo = async (x: any) => { const g = await veMot('KhoiGiaoViec', 'congViec/KhoiGiaoViec', { g: khoi(x), dat() {}, reload() {}, anChu: true }, () => null); const kq = [o(g, '.kgv-ht').join(), o(g, '.kgv-han').join()].map((y) => dem(y, 'Chờ duyệt bỏ')); const chu = g.phang(); await g.het(); return [kq, chu] as const; };
    const a = await mo({}), b = await mo({ hoanThanh: null }), c = await mo({ choBo: undefined });
    bang([a[0], b[0], c[0]], [[1, 0], [0, 1], [0, 0]], [a[1], b[1], c[1]].join(' | '));
  });
}
