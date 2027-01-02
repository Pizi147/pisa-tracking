/**
 * PHÉP KIỂM ĐỢT 71m (`docs/superpowers/specs/2026-12-30-dot-71-sua-loi-ra/ke-hoach.md`, nhóm 21 Quản trị và Phân tích, nhóm 22 hạn N480 ① và mức SOS):
 * không mất chữ ở ô Quản trị (K10-L04, L05) · nhớ mục đang sửa bằng mã (L10) · tab bị chặn (L14) · quyền phân công (L15) · thẻ Bảng vận hành (L06) ·
 * thẻ Giáo viên theo bộ lọc (L07) · Ý thức so kỳ trước (L08) · Đã xoá › Việc (L09) · hạn Chủ nhật tối thiểu 4 ngày (K10-L12) · mức SOS ở dòng việc (L2-L07).
 * Phần web chạy component thật trên DOM giả (`domGia.ts`), dữ liệu giả. Tên trong ca là tên giả.
 */
import { moDomGia } from './domGia.ts';
import { tieuChiThu } from '../seed/tieuChiThu.ts';
import { emailThu } from '../seed/emailThu.ts';

/** Máy chủ giả chưa trả lời — khối gọi nó đứng ở khung xương, không ảnh hưởng ca đang kiểm. */
const TREO = new Promise<never>(() => {});

export async function runPrDot71mTests({ check, checkAsync, assert, conn, P, TODAY, addDays, classId }: any) {
  console.log('\nĐợt 71m · Quản trị, Phân tích, hạn N480 ①, mức SOS');
  const dm: any = await import('../../../shared/domain/index.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];

  /* ================================================================ Nhóm 22 */
  const cauHinh: any = await import('../platform/cauHinh.ts');
  check('71m-1 · K10-L12: hạn Mô tả / Xác nhận = Chủ nhật tuần mở tuyến, tối thiểu 4 ngày, mọi mức; trước mốc giữ 5 / 3 ngày; hạn Nhận Case giữ cách cũ', () => {
    const { mocHan } = cauHinh;
    try {
      dm.datMocHanDot35(() => '2026-01-01');
      /* 14/09/2026 là thứ Hai. */
      for (const [mo, han] of [['14', '20'], ['15', '20'], ['16', '20'], ['17', '21'], ['18', '22'], ['19', '23'], ['20', '24']]) {
        for (const muc of [{ sosLevel: 1 }, { sosLevel: 3 }, { urgency: 'urgent' }, { thuong: true }]) {
          assert(dm.hanXacNhan(`2026-09-${mo}`, muc) === `2026-09-${han}`, `mở ${mo}/09 ${JSON.stringify(muc)} → ${dm.hanXacNhan(`2026-09-${mo}`, muc)}, phải ${han}/09`);
        }
      }
      assert(dm.hanNhanCase('2026-09-14', { sosLevel: 1 }) === '2026-09-18' && dm.hanNhanCase('2026-09-14', { sosLevel: 3 }) === '2026-09-16', 'hạn Nhận Case không đổi (N480 ① không nêu)');
      dm.datMocHanDot35(() => '2026-10-01');
      assert(dm.hanXacNhan('2026-09-14', { sosLevel: 1 }) === '2026-09-18' && dm.hanXacNhan('2026-09-14', { sosLevel: 3 }) === '2026-09-16', 'Case mở trước mốc giữ cách cũ');
    } finally { dm.datMocHanDot35(() => mocHan(dm.KHOA_HAN_DOT35, '9999-12-31')); }
  });

  check('71m-2 · K10-L12: dòng hạn "Xác nhận Case" hết tác dụng → ẩn ở Hạn mặc định, giữ số trong dữ liệu', () => {
    assert(dm.truongHanHien('xac_nhan_case').length === 0, 'không còn ô nào hiện');
    const cu = { ngay: 5, ngayGap: 3 };
    assert(JSON.stringify(dm.ghepHanHien('xac_nhan_case', cu, {})) === JSON.stringify(cu), 'bản lưu giữ số đang có');
  });

  const attempts: any = await import('../fasttrack/attempts.ts');
  const skillSchedule: any = await import('../fasttrack/skillSchedule.ts');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');

  check('71m-3 · L2-L07: mức SOS của lượt lên / xuống mà không thêm kỹ năng rớt → tín hiệu còn hiệu lực theo mức của lượt (dòng việc = Mô tả)', thu(() => {
    const WS = '2026-11-02';
    const W = week.ensurePeriod(WS).id as number;
    const sid = intake.commitIntake(P.admin, { classId: classId('MB FT 101'), rows: [{ fullName: 'HV Mức SOS Giả', target: 7, email: emailThu(), dob: '2010-01-01' }],
      idempotencyKey: 'dot71m-muc-sos' }).studentIds[0] as number;
    const aid = all(`SELECT id FROM assessment_attempts WHERE student_id = ? AND kind = 'mock' ORDER BY attempt_no`, sid).at(-1).id as number;
    skillSchedule.ensureSkillRows(aid);
    const a = one('SELECT * FROM assessment_attempts WHERE id = ?', aid);
    conn.prepare(`UPDATE attempt_skills SET planned_period_id = ?, sit_status = 'scheduled', required = 1 WHERE attempt_id = ?`).run(W, aid);
    conn.prepare(`UPDATE assessment_attempts SET status = 'planned', lich_su = 0, planned_period_id = ?, target_at_attempt = ? WHERE id = ?`)
      .run(W, 6.5 + dm.expectationDelta(a.attempt_no, attempts.routeCuaLuot(a)), aid);
    xoaNho();
    const diem = (s: string, band: number | null) => {
      const so = s === 'listening' || s === 'reading' ? { band } : { criteria: band === null ? [null, null, null, null] : tieuChiThu(band) };
      attempts.saveScore(P.mbManager, aid, s, { ...so, ...(band !== null ? { nhanXet: `Nhận xét ${s}: làm chậm.` } : {}),
        ...(band !== null && band < 6.5 ? { nhomNguyenNhan: dm.issuesForTopic(s).filter((i: any) => !dm.laKhac(i.code)).slice(0, 1).map((i: any) => i.code) } : {}) }, '2026-11-04');
      xoaNho();
    };
    const muc = () => all(`SELECT skill, sos_level FROM case_signals WHERE attempt_id = ? AND status != 'withdrawn'`, aid);
    diem('listening', 3); diem('reading', 7); diem('writing1', 7); diem('writing2', 7); diem('speaking', 7);
    assert(muc().length === 1 && muc()[0].sos_level === 1, `chốt SOS 1: ${JSON.stringify(muc())}`);
    diem('speaking', null); diem('reading', 3); diem('writing1', 3); diem('writing2', 3);
    assert(muc().length >= 1 && muc().every((x) => x.sos_level === 3), `lượt SOS 3 → tín hiệu SOS 3: ${JSON.stringify(muc())}`);
    diem('reading', 7); diem('writing1', 7); diem('writing2', 7);
    assert(muc().every((x) => x.sos_level === 1), `Hoàn tác điểm thì mức về theo: ${JSON.stringify(muc())}`);
  }));

  /* ================================================================ Nhóm 21 · máy chủ */
  const { yThucPhanTich }: any = await import('../phanTich/yThucPhanTich.ts');

  check('71m-4 · K10-L08: Toàn bộ thì không so kỳ trước; kỳ đang chạy so cùng số ngày đã qua', thu(() => {
    const thuHai = dm.mondayOfDate(TODAY), from = addDays(thuHai, -7), to = addDays(from, 27);
    const bo = yThucPhanTich(P.admin, { ct: null, from: dm.TU_TOAN_BO, to: addDays(thuHai, 6) });
    assert(bo.soVoiTruoc === null && [...bo.lop, ...(bo.gom?.hang ?? [])].every((x: any) => x.soVoiTruoc === null && (x.con ?? []).every((c: any) => c.soVoiTruoc === null)), `Toàn bộ: ${bo.soVoiTruoc}`);
    const ids = all(`SELECT v.id FROM violations v JOIN classes c ON c.id = v.class_id WHERE v.chi_nhac = 0 LIMIT 3`).map((r) => r.id);
    assert(ids.length === 3, 'cần 3 vi phạm mẫu');
    conn.prepare(`UPDATE violations SET occurred_on = '2025-01-01'`).run();
    const dat = (id: number, ngay: string) => conn.prepare('UPDATE violations SET occurred_on = ? WHERE id = ?').run(ngay, id);
    dat(ids[0], from); dat(ids[1], addDays(from, -28)); dat(ids[2], addDays(from, -1));
    xoaNho();
    const kq = yThucPhanTich(P.admin, { ct: null, from, to });
    assert(kq.soVoiTruoc === 0, `1 vi phạm kỳ này − 1 vi phạm cùng số ngày của kỳ trước = 0, đang ${kq.soVoiTruoc}`);
  }));

  const rac: any = await import('../platform/khoiPhucRac.ts');
  const mg: any = await import('../worklist/mgmttasks.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const { loadPrincipal } = await import('../permissions.ts');

  check('71m-5 · K10-L09: Đã xoá không hiện việc tự giao của người khác kể cả với Quản trị; số tab = số dòng; dòng nào hiện cũng khôi phục được', thu(() => {
    const tk = (ten: string) => loadPrincipal(accounts.createAccount(P.admin, { email: `71m.${ten}${accounts.EMAIL_SUFFIX}`, password: `matkhau-71m-${ten}`, fullName: `71M ${ten}`,
      roles: [{ role: 'consultant', branches: ['MB'] }] }).userId as number);
    const ai = (u: any) => { xoaNho(); return loadPrincipal(u.userId); };
    const a = tk('a'), b = tk('b');
    const rieng = mg.createMgmtTask(a, { title: 'Việc tự giao 71m', assigneeUserId: a.userId, due: addDays(TODAY, 4) });
    const giao = mg.createMgmtTask(a, { title: 'Việc giao người khác 71m', assigneeUserId: b.userId, due: addDays(TODAY, 4) });
    const racRieng = mg.xoaViec(ai(a), rieng.id).thungRacId, racGiao = mg.xoaViec(ai(a), giao.id).thungRacId;
    const kiem = (buoc: string) => {
      xoaNho();
      const ds = rac.danhSachRac(P.admin, ['hoc_vien', 'viec']);
      assert(!ds.some((m: any) => m.id === racRieng) && ds.some((m: any) => m.id === racGiao), `${buoc}: Quản trị thấy việc giao người khác, không thấy việc tự giao`);
      assert(rac.demRac(P.admin, ['hoc_vien', 'viec']).n === ds.length, `${buoc}: số tab ${rac.demRac(P.admin, ['hoc_vien', 'viec']).n} ≠ ${ds.length} dòng`);
    };
    kiem('đã xoá');
    assert(rac.danhSachRac(ai(a), ['viec']).some((m: any) => m.id === racRieng && m.khoiPhucDuoc), 'người tạo vẫn thấy và khôi phục được');
    rac.khoiPhucRac(ai(a), racRieng);
    kiem('đã khôi phục (dòng lịch sử)');
    /* Đợt 96 (N637): Quản trị xoá được việc tự giao của người khác → chính Quản trị thấy lại để khôi phục. */
    xoaNho(); const racQt = mg.xoaViec(P.admin, rieng.id).thungRacId; xoaNho();
    const dsQt = rac.danhSachRac(P.admin, ['hoc_vien', 'viec']);
    assert(dsQt.some((m: any) => m.id === racQt && m.khoiPhucDuoc) && rac.demRac(P.admin, ['hoc_vien', 'viec']).n === dsQt.length, 'Quản trị không thấy việc mình vừa xoá');
  }));

  const vanHanh: any = await import('../phanTich/vanHanh.ts');

  check('71m-6 · K10-L06: hàng chưa có người giữ báo riêng số việc quá hạn từ trước khoảng (`cu`); cách đếm quá hạn không đổi', thu(() => {
    const tu = addDays(TODAY, -6), den = addDays(TODAY, 7);
    const kq = vanHanh.bangVanHanh(P.admin, { cn: null, tu, den });
    const dem = one(`SELECT COUNT(*) AS n FROM nghia_vu WHERE nguoi IS NULL AND khong_tinh IS NULL AND xong_luc IS NULL AND han < ?`, tu).n as number;
    assert(kq.chuaGiu.cu === dem && kq.chuaGiu.cu <= kq.chuaGiu.quaHan, `cu = ${kq.chuaGiu.cu}, sổ có ${dem}; quá hạn ${kq.chuaGiu.quaHan}`);
  }));

  check('71m-7 · K10-L15: quyền "Phân công giáo viên" nói rõ kèm sửa kỹ năng giáo viên', () => {
    assert(/kỹ năng/i.test(dm.MO_TA_QUYEN['class.assign'].moTa), dm.MO_TA_QUYEN['class.assign'].moTa);
  });

  /* ================================================================ Nhóm 21 · web */
  const goiTen = (g: any, ten: string) => g.tim('button', ten)[0];
  const coHoi = (g: any) => g.chu().includes('Chưa lưu thay đổi') && !!goiTen(g, 'Ở lại') && !!goiTen(g, 'Bỏ thay đổi');
  const nhap = (g: any) => g.doc.body.querySelectorAll('input');
  /** Bộ chặn rời trang của app: đổi `?tab=` có bị giữ lại không. */
  const giuTab = (g: any) => !!g.m.khoRoiNhap.giu({ pathname: '/quan-tri', search: '?tab=han' }, { pathname: '/quan-tri', search: '?tab=band' }, 'PUSH');

  await checkAsync('71m-8 · K10-L04: Hạn mặc định — đang sửa mà bấm hạn khác thì hỏi; Ở lại giữ số, Bỏ thì mở hạn kia; đổi tab bị giữ', async () => {
    const d = { id: 1, han: dm.HAN_MAC_DINH_GOC, goc: dm.HAN_MAC_DINH_GOC, suaDuoc: true };
    const g = await moDomGia(`export { khoRoiNhap } from './ui/chanRoiNhap.tsx'; export { HanMacDinhAdmin } from './modules/platform/HanMacDinhAdmin.tsx';`,
      { api: (_m, url) => (url.startsWith('/admin/cau-hinh/han') ? d : TREO) });
    await g.ve('HanMacDinhAdmin');
    const o = () => g.tim('button', /^Sửa /);
    await g.bam(/^Sửa /, 0);
    assert(nhap(g).length === 0 && g.doc.body.querySelectorAll('select').length > 0, 'hạn đầu là ô chọn');
    assert(!giuTab(g), 'chưa đổi gì thì đổi tab đi thẳng');
    const chon = g.doc.body.querySelector('select');
    await g.go(chon, chon.value === '3' ? '4' : '3');
    assert(giuTab(g), 'đã đổi thì đổi tab bị giữ lại để hỏi');
    const moi = chon.value, ten = o().at(-1).getAttribute('aria-label');
    await g.bam(ten);
    assert(coHoi(g), 'bấm hạn khác phải hỏi');
    await g.bam('Ở lại');
    assert(!coHoi(g) && g.doc.body.querySelector('select').value === moi, 'Ở lại: giữ số đang sửa');
    await g.bam(ten);
    await g.bam('Bỏ thay đổi');
    assert(!coHoi(g) && !goiTen(g, ten) && !giuTab(g), 'Bỏ: mở hạn kia, hết giữ');
    assert(!g.chu().includes('Xác nhận Case'), 'dòng hạn đã hết tác dụng không còn hiện');
    await g.het();
  });

  await checkAsync('71m-9 · K10-L04: Band & ngưỡng — đang gõ kỳ vọng mà bấm ô khác cùng khối thì hỏi', async () => {
    const v = { mt1: 1, mt2: 0.5, mt3: 0, rf: 0 };
    const g = await moDomGia(`export { khoRoiNhap } from './ui/chanRoiNhap.tsx'; export { KyVongNguongAdmin } from './modules/platform/KyVongNguongAdmin.tsx';`,
      { api: (_m, url) => (url.startsWith('/admin/cau-hinh/ky-vong-ft') ? { id: 1, v, goc: v, suaDuoc: true } : TREO) });
    await g.ve('KyVongNguongAdmin');
    await g.bam('Sửa MT1');
    await g.go(nhap(g)[0], '2');
    assert(giuTab(g), 'đổi tab bị giữ');
    await g.bam('Sửa MT2');
    assert(coHoi(g) && nhap(g)[0].value === '2', 'phải hỏi, chữ còn nguyên');
    await g.bam('Bỏ thay đổi');
    assert(!coHoi(g) && !!goiTen(g, 'Sửa MT1') && !goiTen(g, 'Sửa MT2'), 'Bỏ: chuyển sang MT2');
    await g.het();
  });

  const TRANG_DS = `
    import { BangDanhSach } from './modules/platform/cauHinh/BangDanhSach.tsx';
    export const luu = [];
    export const Trang = () => {
      const [muc, setMuc] = R.useState([{ ma: 'a.m1', ten: 'Mục Một' }, { ma: 'a.m2', ten: 'Mục Hai' }, { ma: 'a.m3', ten: 'Mục Ba' }]);
      return <BangDanhSach nhom={[{ key: 'a', ten: 'Nhóm A', muc, themChu: 'Thêm mục' }]} dangDung={{}} donVi="Case" chiXem={false} phu={() => null} coDinh={() => true}
        moi={() => ({ ma: '', ten: '' })} luu={async (_k, ds) => { luu.push(ds.map((m) => m.ten)); setMuc(ds); return true; }} />;
    };
    import * as R from 'react';`;

  await checkAsync('71m-10b · K10-L04: đang sửa tên nhóm, đổi Fast Track sang Lớp thường rồi Bỏ → ô sửa đóng, không mang chữ sang loại lớp kia', async () => {
    const v = (du_lieu: object) => ({ id: 1, du_lieu });
    const nn = { ft: { listening: [{ ma: 'listening.m1', ten: 'Nhóm bên FT' }] }, thuong: { listening: [{ ma: 'listening.m1', ten: 'Nhóm bên thường' }] } };
    const d = { nguyen_nhan: v(nn), phuong_an: v({ muc: [] }), moc_sos: v({ ft: {}, thuong: {}, viec: [] }), nhatKy: [], dangDung: {}, suaDuoc: true };
    const g = await moDomGia(`export { khoRoiNhap } from './ui/chanRoiNhap.tsx'; export { CauHinhCaseSos } from './modules/platform/CauHinhCaseSos.tsx';`, { api: () => d });
    await g.ve('CauHinhCaseSos');
    await g.yen(20);
    await g.bam('Nhóm bên FT');
    await g.go(nhap(g)[0], 'Nhóm bên FT sửa');
    await g.bam('Lớp thường');
    assert(coHoi(g), 'phải hỏi');
    await g.bam('Bỏ thay đổi');
    assert(nhap(g).length === 0 && g.chu().includes('Nhóm bên thường'), `ô sửa còn mở với: ${nhap(g).map((x: any) => x.value).join()}`);
    await g.het();
  });

  await checkAsync('71m-10 · K10-L04: danh sách Case & SOS — bấm mục khác, Esc, Đóng đều hỏi khi tên đã đổi', async () => {
    const g = await moDomGia(`export { khoRoiNhap } from './ui/chanRoiNhap.tsx';${TRANG_DS}`);
    await g.ve('Trang');
    await g.bam('Mục Hai');
    await g.go(nhap(g)[0], 'Mục Hai sửa');
    for (const [ten, lam] of [['bấm mục khác', () => g.bam('Mục Ba')], ['Esc', () => g.phat(nhap(g)[0], 'keydown', { key: 'Escape' })], ['Đóng', () => g.bam('Đóng')], ['+ Thêm', () => g.bam('+ Thêm mục')]] as const) {
      await lam();
      assert(coHoi(g), `${ten}: phải hỏi`);
      await g.bam('Ở lại');
      assert(nhap(g)[0].value === 'Mục Hai sửa', `${ten}: Ở lại giữ chữ`);
    }
    await g.bam('Mục Ba');
    await g.bam('Bỏ thay đổi');
    assert(nhap(g)[0].value === 'Mục Ba' && !coHoi(g), 'Bỏ: mở mục Ba');
    await g.bam('Đóng');
    assert(nhap(g).length === 0 && !coHoi(g), 'chưa đổi gì thì Đóng ngay');
    await g.het();
  });

  await checkAsync('71m-11 · K10-L10: đang sửa một mục, dời mục khác qua rồi lưu → ghi đúng mục đang sửa', async () => {
    const g = await moDomGia(`export { khoRoiNhap } from './ui/chanRoiNhap.tsx';${TRANG_DS}`);
    await g.ve('Trang');
    await g.bam('Mục Hai');
    await g.go(nhap(g)[0], 'Mục Hai sửa');
    const hang = () => g.doc.body.querySelectorAll('tr').filter((x: any) => x.getAttribute('draggable') === 'true');
    await g.phat(hang()[0], 'dragstart');
    await g.phat(hang().at(-1), 'drop');
    await g.bam('Lưu');
    assert(JSON.stringify(g.m.luu.at(-1)) === JSON.stringify(['Mục Hai sửa', 'Mục Ba', 'Mục Một']), JSON.stringify(g.m.luu));
    await g.het();
  });

  await checkAsync('71m-12 · K10-L04: Mốc SOS — đã tick việc mà bấm ô khác thì hỏi', async () => {
    const o = () => ({ pa: null, viec: [] as string[] });
    const ft = Object.fromEntries(dm.HANG_FT.map((h: string) => [h, { 1: o(), 2: o(), 3: o() }]));
    const duLieu = { moc_sos: { du_lieu: { ft, thuong: {}, viec: [{ ma: 'talk_student', ten: 'Nói chuyện', ghiChu: 'khong', hanNgay: null }] } }, phuong_an: { du_lieu: { muc: [] } }, dangDung: {} };
    const g = await moDomGia(`export { khoRoiNhap } from './ui/chanRoiNhap.tsx'; export { MocSosFt } from './modules/platform/cauHinh/BangMoc.tsx';`);
    await g.ve('MocSosFt', { duLieu, chiXem: false, luuDs: async () => true });
    await g.bam('MT1 · SOS 1');
    const tick = () => g.doc.body.querySelectorAll('input').filter((x: any) => x.getAttribute('type') === 'checkbox')[0];
    await g.tich(tick());
    assert(giuTab(g), 'đổi tab bị giữ');
    await g.bam('MT1 · SOS 2');
    assert(coHoi(g), 'phải hỏi');
    await g.bam('Bỏ thay đổi');
    assert(!coHoi(g) && !giuTab(g), 'Bỏ: sang ô kia');
    await g.het();
  });

  await checkAsync('71m-13 · K10-L05: Quyền theo vai — gạt công tắc thì đổi tab bị giữ để hỏi', async () => {
    const mt = { vai: [{ key: 'manager', ten: 'Head', soNguoi: 1 }], quyen: [{ key: 'class.assign', ten: 'Phân công giáo viên' }], co: { manager: [] }, suyRaGv: [], khoa: [] };
    const g = await moDomGia(`export { khoRoiNhap } from './ui/chanRoiNhap.tsx'; export { QuyenTheoVai } from './modules/platform/QuyenTheoVai.tsx';`, { api: () => mt });
    await g.ve('QuyenTheoVai', { onDaLuu: () => {} });
    assert(!giuTab(g), 'chưa gạt: đi thẳng');
    const cong = g.doc.body.querySelectorAll('button').filter((x: any) => x.getAttribute('role') === 'switch')[0];
    await g.phat(cong, 'click');
    assert(giuTab(g), 'đã gạt: bị giữ');
    await g.het();
  });

  const TRANG = (nhap: string, ten: string) => `
    import { useNavigate } from 'react-router-dom';
    import { SessionCtx } from './lib/session.tsx';
    ${nhap}
    export const o = {};
    const PHIEN = { session: { demoDate: '2026-12-30', user: { id: 7 } }, can: () => false, reload: async () => {} };
    export const Trang = () => { o.di = useNavigate(); return <SessionCtx.Provider value={PHIEN}><${ten} /></SessionCtx.Provider>; };`;

  await checkAsync('71m-14 · K10-L14: gõ thẳng địa chỉ tab không có quyền (Quản trị, Phân tích) → cùng một câu báo', async () => {
    for (const [nhapTrang, ten, duong] of [
      [`import AdminPage from './modules/platform/AdminPage.tsx';`, 'AdminPage', '/quan-tri?tab=accounts'],
      [`import { PhanTich } from './modules/phanTich/PhanTich.tsx';`, 'PhanTich', '/phan-tich?goc=van-hanh'],
    ]) {
      const g = await moDomGia(TRANG(nhapTrang, ten), { api: () => TREO });
      await g.ve('Trang');
      g.m.o.di(duong);
      await g.yen(30);
      assert(g.chu().includes('Không xem được tab này — đang mở '), `${duong}: ${g.chu().slice(0, 200)}`);
      await g.het();
    }
  });

  const khoang = { kieu: 'tuy-chon', tu: '2026-12-21', den: '2027-01-03' };

  await checkAsync('71m-15 · K10-L06: thẻ Quá hạn ghi "gồm việc cũ" và số việc từ trước khoảng', async () => {
    const data = { cn: 1, tenChiNhanh: 'Monbay', tu: khoang.tu, den: khoang.den, homNay: '2026-12-30',
      hang: [{ id: 1, ten: 'GV Một Giả', laGv: true, vai: { GV: { dung: 0, muon: 0, chua: 1, quaHan: 3, nhom: { ...dm.nhomRong(), 'case-hoc-thuat': { chua: 3, quaHan: 3 } } } } }],
      chuaGiu: { quaHan: 2, chuaLam: 2, cu: 2, nhom: { ...dm.nhomRong(), 'case-hoc-thuat': { chua: 2, quaHan: 2 } } } };
    const g = await moDomGia(`export { BangVanHanh } from './modules/phanTich/BangVanHanh.tsx';`, { api: (_m, url) => (url.startsWith('/phan-tich/van-hanh') ? data : TREO) });
    await g.ve('BangVanHanh', { branchId: 1, khoang });
    assert(g.chu().includes('Quá hạn · gồm việc cũ'), 'chữ thẻ');
    assert(g.chu().includes('4 từ trước khoảng này'), '2 việc của GV + 2 việc chưa có người giữ');
    await g.het();
  });

  await checkAsync('71m-16 · K10-L07: tìm một GV thì thẻ số bằng đúng hàng của GV đó, ẩn "+ n bài S chéo chung", panel Chưa làm chỉ người đó', async () => {
    const so = (dung: number, chua: number, sChung = 0) => ({ k: 'so', dung, muon: 0, chua, sChung });
    const gv = (id: number, ten: string, dung: number, chua: number) => ({ id, ten, phu: '', mon: '', lopCn: [], dangDay: { lop: 1, hv: 1 }, hvChuY: 0, casePa: { k: 'na' }, ghiKetQuaPa: { k: 'na' }, ketQua: {},
      chamDiem: so(dung, chua, 5), viecDungHan: so(dung, chua) });
    const data = { cn: 1, tenChiNhanh: 'Monbay', hang: [gv(1, 'GV Minh Giả', 2, 1), gv(2, 'GV Lan Giả', 7, 6)], chuaPhanCong: null };
    const dong = (gvId: number, gvTen: string) => ({ id: gvId, gv: gvTen, gvId, dongViec: { trangThai: 'chua', tab: 'cham', ten: 'MT1 · L', lop: { ma: 'MB FT 101' }, treNgay: 1 } });
    const g = await moDomGia(`export { PhanTichGiaoVien } from './modules/phanTich/PhanTichGiaoVien.tsx';`,
      { api: (_m, url) => (url.startsWith('/phan-tich/giao-vien/danh-sach') ? { rows: [dong(1, 'GV Minh Giả'), dong(2, 'GV Lan Giả')] } : url.startsWith('/phan-tich/giao-vien?') ? data : TREO) });
    await g.ve('PhanTichGiaoVien', { branchId: 1, ct: 'ft', khoang });
    assert(g.chu().includes('9/16 bài') && g.chu().includes('bài S chéo chung'), 'chưa tìm: thẻ cộng mọi GV');
    await g.bam(/Tìm GV/);
    const oTim = g.doc.body.querySelectorAll('input').filter((x: any) => x.getAttribute('aria-label') === 'Tìm GV')[0];
    await g.go(oTim, 'Minh');
    await g.phat(oTim, 'keydown', { key: 'Enter' });
    assert(g.chu().includes('2/3 bài') && g.chu().includes('2/3 việc') && !g.chu().includes('bài S chéo chung'), `thẻ theo GV đang tìm: ${g.chu().slice(0, 300)}`);
    await g.bam('1 bài quá hạn — xem theo GV');
    await g.yen(30);
    assert(g.chu().includes('1 bài · 1 GV'), 'panel Quá hạn khớp số trên thẻ');
    await g.het();
  });
}
