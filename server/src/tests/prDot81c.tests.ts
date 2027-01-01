/**
 * PHÉP KIỂM ĐỢT 81c (N598): Bảng vận hành, trang GV, thêm HV, chuyển lớp, tên môn, nhật ký chương trình.
 */
import { readFileSync } from 'node:fs';
import { moDomGia } from './domGia.ts';

const TREO = new Promise<never>(() => {});

export async function runPrDot81cTests(t: any) {
  const { check, checkAsync, assert, conn, P, TODAY, addDays, classId } = t;
  console.log('\nĐợt 81c · Báo cáo, trang GV, thêm HV, chuyển lớp, tên gọi (N598)');
  const d: any = await import('../../../shared/domain/index.ts');
  const { xoaNho }: any = await import('../platform/nguCanhRequest.ts');
  const sysconfig: any = await import('../platform/sysconfig.ts'), { hoanTacChuongTrinh }: any = await import('../platform/apChuongTrinh.ts');
  const { nhatKyQuanTri }: any = await import('../platform/nhatKyQuanTri.ts'), { clearScoringModeCache }: any = await import('../fasttrack/skillSchedule.ts');
  const vh: any = await import('../phanTich/vanHanh.ts'), gv: any = await import('../phanTich/giaoVien.ts'), mywork: any = await import('../worklist/mywork.ts');
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); clearScoringModeCache(); } };
  const doc = (f: string) => readFileSync(f, 'utf8');
  const nhu = (a: unknown, b: unknown, ma: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ma}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
  const FT = classId('MB FT 101') as number, FOU = classId('MB FOU 12') as number;

  /* ================================================================ Mục 1, 2 */
  check('D81c-1 · trang GV: dải Quá hạn ghi "việc" (sổ gồm cả vi phạm, họp, bàn giao), không ghi "PA"', () => {
    const s = doc('web/src/modules/giaoVien/HoSoGiaoVienPage.tsx');
    assert(/'viec-dung-han', t\('việc'\)/.test(s) && !/'viec-dung-han', t\('PA'\)/.test(s), 'đơn vị dải Việc');
  });
  await checkAsync('D81c-2 · Bảng vận hành: "Chưa xong", "Quá hạn" dưới "Tổng · gồm việc cũ", chỉ "% quá hạn" dưới "Trong khung"; màn và Excel một cách chia; đơn vị "việc, bài"', async () => {
    const khoang = { kieu: 'tuy-chon', tu: '2026-12-21', den: '2027-01-03' };
    const data = { cn: 1, tenChiNhanh: 'Monbay', tu: khoang.tu, den: khoang.den, homNay: '2026-12-30',
      hang: [{ id: 1, ten: 'GV Một Giả', laGv: true, vai: { GV: { dung: 0, muon: 0, chua: 1, quaHan: 3, nhom: { ...d.nhomRong(), 'case-hoc-thuat': { chua: 3, quaHan: 3 } } } } }],
      chuaGiu: { quaHan: 0, chuaLam: 0, cu: 0, nhom: d.nhomRong() } };
    const g = await moDomGia(`export { BangVanHanh } from './modules/phanTich/BangVanHanh.tsx';`, { api: (_m: any, url: string) => (url.startsWith('/phan-tich/van-hanh') ? data : TREO) } as any);
    await g.ve('BangVanHanh', { branchId: 1, khoang });
    const th = (g.doc.body.querySelectorAll('th') as any[]).map((x) => [x.textContent, Number(x.getAttribute('colspan') ?? 1)]);
    const nhom = th.filter(([c]) => /^(Tổng|Trong khung)/.test(c as string));
    nhu(nhom, [['Tổng · gồm việc cũ', 2], ['Trong khung', 1]], 'hàng nhóm cột');
    assert(!g.chu().includes('PA, bài') && (g.chu().match(/việc, bài/g) ?? []).length >= 4, 'đơn vị');
    await g.het();
    const s = doc('web/src/modules/phanTich/BangVanHanh.tsx').replace(/\s+/g, ' ');
    assert(s.includes("`${NHOM_T} · ${DV}`, null, `${NHOM_K} · ${nhanKhung} · ${DV}`, null, null]"), 'Excel: hai cột đầu nhóm Tổng, ba cột sau Trong khung');
  });

  /* ================================================================ Mục 3: khoá cách đếm */
  check('D81c-3 · bài quá 30 ngày vẫn tính ở Phân tích (N81 ③): Bảng vận hành và trang GV cùng số bài khi kỳ đủ rộng', thu(() => {
        const tu = d.mondayOfDate(addDays(TODAY, -140)), tuanNay = d.mondayOfDate(TODAY), den = addDays(tuanNay, 6), cn = conn.prepare('SELECT branch_id b FROM classes WHERE id = ?').get(FT).b as number;
    const hang = vh.bangVanHanh(P.mbManager, { cn, tu, den }).hang.filter((h: any) => h.laGv);
    let cu = 0, coBai = 0;
    for (const h of hang) {
      const o = vh.viecVanHanh(P.mbManager, { cn, tu, den, nguoi: h.id }).rows.filter((r: any) => /^bai:/.test(r.khoa) && r.trangThai === 'chua');
      const trang = gv.oChiSoHoSoGv(P.mbManager, h.id, { tu, den: tuanNay, ct: null, cot: 'cham-diem' }).rows.filter((r: any) => r.dongViec?.trangThai === 'chua' && !r.dongViec.sChung);
      nhu(trang.length, o.length, `${h.ten}: trang GV và Bảng`);
      coBai += o.length; cu += o.filter((r: any) => r.han < addDays(TODAY, -30)).length;
    }
    assert(coBai > 0 && cu > 0, `không đủ bài để so: ${coBai} bài, ${cu} bài quá 30 ngày`);
  }));

  /* ================================================================ Mục 4 */
  await checkAsync('D81c-4 · thêm HV: Email trống không đỏ "Thiếu" (N365: không bắt buộc), ô SĐT HV đủ rộng cho "0912 345 679"', async () => {
    const intake: any = await import('../classes/intake.ts');
    const l = conn.prepare('SELECT id, code, programme_code, branch_id, start_date, route FROM classes WHERE id = ?').get(FOU) as any;
    const g = await moDomGia(`export { IntakePanel } from './modules/students/IntakePanel.tsx';`, { nhanh: 50, api: (_m: any, u: string, b: any) => {
      xoaNho();
      return u === '/ref/classes' ? [{ ...l, scoring_mode: 'ratio' }] : u === '/intake/preview' ? JSON.parse(JSON.stringify({ ...intake.xemTruocNhap(P.admin, b), viec: [] })) : null;
    } } as any);
    await g.ve('IntakePanel', { defaultClass: { id: FOU, code: l.code }, onClose: () => {}, onDone: () => {} }); await g.yen(60);
    const o = (nhan: string) => g.doc.body.querySelectorAll('input').find((x: any) => x.getAttribute('aria-label') === nhan) as any;
    await g.go(o('Họ và tên dòng 1'), 'Thử Email'); await g.yen(80);
    const email = o('Email dòng 1');
    assert(email && email.getAttribute('placeholder') !== 'Thiếu' && !/text-late/.test(email.getAttribute('class') ?? ''), `ô Email: ${email?.getAttribute('placeholder')}`);
    await g.het();
    const rong = [...doc('web/src/modules/students/IntakePanel.tsx').matchAll(/phone: (\d+)/g)].map((x) => Number(x[1]));
    assert(rong.length === 2 && rong.every((x) => x >= 126), `bề rộng cột SĐT: ${rong}`);
  });

  /* ================================================================ Mục 5 */
  const V = (viec: string, vai: string, nguoi: string, han: string) => ({ viec, vai, nguoi: [nguoi], han }), NT = d.TEN_VIEC_NHAN_TIN.chuyen_lop, H1 = '2026-09-17', H2 = '2026-09-20';
  const G = (them: object = {}) => ({ banGiao: 'Lan', banGiaoGvcn: true, banGiaoXong: false, banGiaoMon: [], baoPh: { ten: 'Mai', vai: 'TVV' }, nhanTin: 'Huy', tinNgay: 'Huy', hanNhanTin: H2, han: H1, ...them });
  const BON = [V('Bàn giao', 'GVCN', 'Lan', H1), V('Trao đổi với PH', 'TVV', 'Mai', H2), V(NT, 'BPXL', 'Huy', H2), V(NT, 'Admin', 'Yến', H2)];
  const veSe = async (p: object) => {
    const g = await moDomGia(`export { SeGiao } from './modules/students/ChuyenLopPanel.tsx';`, { api: () => TREO } as any);
    await g.ve('SeGiao', { ngayNay: false, tao: true, onTao: () => {}, ...p });
    const o = (the: string) => (g.doc.body.querySelectorAll(the) as any[]).map((x) => x.textContent as string), dd = o('dd');
    const hang = o('dt').map((v, i) => [v, dd[i * 2], dd[i * 2 + 1]].join(' | ')); await g.het(); return hang;
  };
  await checkAsync('D81c-5 · chuyển lớp: khung "việc tự giao" kể đúng từng dòng của hộp xác nhận (có việc của Admin); tắt Bàn giao, nhiều HV, chuyển hôm nay cũng cùng nguồn', async () => {
    const mot = await veSe({ ds: [{ g: G(), viec: BON, baoLai: [] }] });
    nhu(mot, ['Bàn giao | GVCN Lan | hạn 17/09/26', 'Trao đổi với PH | TVV Mai | hạn 20/09/26', `${NT} | CVXL Huy | hạn 20/09/26`, `${NT} | Admin Yến | hạn 20/09/26`], 'một HV');
    nhu(mot.length, d.gopViecSeGiao(BON).length, 'bằng số việc ở hộp');
    nhu(await veSe({ tao: false, ds: [{ g: G(), viec: BON, baoLai: [] }] }), ['Bàn giao | Không tạo | ', 'Trao đổi với PH | Chỉ báo tin: TVV Mai | ', `${NT} | Chỉ báo tin: CVXL Huy | `], 'tắt Bàn giao');
    nhu(await veSe({ tao: false, ds: [{ g: G(), viec: BON, baoLai: [BON[1]] }] }), ['Bàn giao | Không tạo | ', 'Trao đổi với PH | TVV Mai | hạn 20/09/26', `${NT} | Chỉ báo tin: CVXL Huy | `], 'tắt Bàn giao, PH vẫn phải báo lại');
    nhu(await veSe({ ngayNay: true, ds: [{ g: G(), viec: [BON[0]], baoLai: [] }] }), ['Bàn giao | GVCN Lan | hạn 17/09/26', `${NT} | Chỉ báo tin: CVXL Huy | `], 'chuyển hôm nay');
    const hai = [...BON.slice(1), V('Bàn giao', '', 'GV Nga', H2), V('Bàn giao', 'GVCN', 'Lan', H1)];
    const nhieu = await veSe({ ds: [{ g: G(), viec: BON, baoLai: [] }, { g: G(), viec: hai, baoLai: [] }, { g: G(), viec: BON, baoLai: [], tat: true }] });
    nhu(nhieu, ['Bàn giao | GVCN Lan | hạn 17/09/26', 'Bàn giao | GV Nga | hạn 20/09/26', 'Bàn giao | Không tạo (1 HV) | ', 'Trao đổi với PH | TVV Mai | hạn 20/09/26', `${NT} | CVXL Huy | hạn 20/09/26`, `${NT} | Admin Yến | hạn 20/09/26`,
      'Trao đổi với PH | Chỉ báo tin: TVV Mai | ', `${NT} | Chỉ báo tin: CVXL Huy | `], 'ba HV, một HV đã tắt Bàn giao');
    nhu((await veSe({ ds: [{ g: G({ banGiaoXong: true }), viec: BON.slice(1), baoLai: [] }] }))[0], 'Bàn giao | GVCN Lan · đã xác nhận | ', 'phiếu đã xác nhận');
  });

  /* ================================================================ Mục 6, 7 */
  check('D81c-6 · việc Nhập điểm ghi W1, W2 riêng (việc Case vẫn W); Công việc thật: dòng chấm không còn "W" ở lớp Fast Track', thu(() => {
    nhu([d.kyHieuCham('FT', 'writing2', 'speaking', 'writing1', 'listening'), d.kyHieuKyNang('FT', 'writing2', 'writing1')], [['L', 'W1', 'W2', 'S'], ['W']], 'ký hiệu');
    nhu(d.tenKyNangViec({ kyNang: ['W1', 'W2'] }), 'Writing Task 1 + Writing Task 2', 'tên đầy đủ');
    const dong = (mywork.myWork(P.mbManager, { nguoi: 'tat-ca' }).dong as any[]).flatMap((x) => [x, ...(x.con ?? [])]).filter((x) => x.group === 'score' && x.kns?.some((k: string) => /^writing[12]$/.test(k)) && x.kyNang);
    assert(dong.length > 0, 'không có việc chấm W1 / W2');
    assert(dong.every((x) => !x.kyNang.includes('W') && x.kns.every((k: string) => !/^writing[12]$/.test(k) || x.kyNang.includes(d.tenMonNgan(null, k)))), JSON.stringify(dong.map((x) => x.kyNang)));
  }));
  check('D81c-7 · Foundation một bộ tên môn: việc chấm, Case, Báo cáo PH ghi G+V, P như bảng điểm; tệp PDF, Excel gửi PH giữ chữ của mẫu (N234)', () => {
    nhu([d.kyHieuCham('FOU', 'speaking', 'writing', 'reading'), d.kyHieuKyNang('FOU', 'writing', 'speaking'), d.kyHieuKyNang('BE', 'writing', 'speaking')], [['R', 'G+V', 'P'], ['G+V', 'P'], ['W', 'S']], 'ô kỹ năng');
    const fou = d.boPhanBc('FOU').filter((p: any) => p.khoa !== 'chung');
    nhu(fou.map((p: any) => [p.ngan, p.ten]), fou.map((p: any) => [d.tenMonNgan('FOU', p.khoa), d.tenMon('FOU', p.khoa)]), 'phần báo cáo = tên môn');
    nhu(fou.find((p: any) => p.khoa === 'writing').excelEn, 'Writing Teacher', 'tệp Excel');
    assert(/'G\+V': \['PREP - WRITING TASK', null\]/.test(doc('shared/domain/pdfBaoCaoPh.ts')), 'tên khối ở PDF');
  });

  /* ================================================================ Mục 8 */
  check('D81c-8 · nhật ký chương trình: mỗi lần sửa chỉ kể ô đổi; Hoàn tác ghi rõ ô nào về đâu, áp cho lớp nào', thu(() => {
    const dong = () => nhatKyQuanTri(P.admin, { muc: 'chuong-trinh' }).dong[0];
    const r = sysconfig.listProgrammes(P.admin).find((x: any) => x.code === 'FOU'), moc = (k: string) => r.checkpoints?.find((c: any) => c.kind === k)?.studyWeek;
    const luu = (them: object) => { const kq = sysconfig.saveProgramme(P.admin, { code: 'FOU', name: r.name, weeks: r.weeks, progressWeek: moc('progress'), finalWeek: moc('final'), nguongDat: r.nguongDat, status: r.status, skills: r.skills, lapMoiTuan: r.lapMoiTuan, ...them }); xoaNho(); clearScoringModeCache(); return kq; };
    const cu = `${r.nguongDat}\u00a0%`;
    const a = luu({ nguongDat: 61, apCho: 'chay', o: 'nguong' });
    const ap = dong().truong.find((x: any) => x.ten === 'Áp cho')?.moi;
    assert(/^Cả \d+ lớp đang chạy$/.test(ap ?? ''), `Áp cho: ${ap}`);
    nhu(dong().truong, [{ ten: 'Đạt từ', cu, moi: '61\u00a0%' }, { ten: 'Áp cho', cu: null, moi: ap }], 'lần sửa');
    hoanTacChuongTrinh(P.admin, a.dao); xoaNho(); clearScoringModeCache();
    const h = dong();
    nhu([h.viec, h.truong], ['programme_undone', [{ ten: 'Đạt từ', cu: '61\u00a0%', moi: cu }, { ten: 'Áp cho', cu: null, moi: ap }]], 'lần Hoàn tác');
    nhu(d.nhanHanhDongNhatKy(h.viec), 'Hoàn tác sửa chương trình', 'tên việc');
    luu({ name: 'Foundation mới' });
    nhu(dong().truong, [{ ten: 'Tên', cu: r.name, moi: 'Foundation mới' }], 'chỉ đổi tên');
    /* Chương trình Quản trị tạo, chưa có lớp: đi đường khác nhưng nhật ký cùng luật. */
    const moi = { code: 'D81C', name: 'Thử 81c', skills: ['listening', 'reading'], weeks: 10, progressWeek: 5, finalWeek: 10, nguongDat: 70, status: 'active' };
    sysconfig.saveProgramme(P.admin, { ...moi, taoMoi: true }); xoaNho();
    sysconfig.saveProgramme(P.admin, { ...moi, nguongDat: 75 }); xoaNho();
    nhu(dong().truong, [{ ten: 'Đạt từ', cu: '70\u00a0%', moi: '75\u00a0%' }], 'chưa có lớp');
  }));
}
