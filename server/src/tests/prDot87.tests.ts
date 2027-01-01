import fs from 'node:fs';
import { moDomGia } from './domGia.ts';

/** PHÉP KIỂM ĐỢT 87 (N611): việc nhỏ còn lại sau bấm thử Đợt 85. Mã ca = mã mục ở `docs/superpowers/specs/2027-01-01-dot-87/ke-hoach.md`. Máy chủ chạy trong giao dịch rồi cuộn lại; tên HV ở phần web là tên giả. */
export async function runPrDot87Tests(t: any) {
  const { check, checkAsync, assert, conn, P, TODAY, addDays, classId } = t;
  console.log('\nĐợt 87 · Việc nhỏ còn lại sau bấm thử');
  const regular: any = await import('../normal/regular.ts'), signals: any = await import('../cases/signals.ts'), sos: any = await import('../cases/sos.ts');
  const intake: any = await import('../classes/intake.ts'), week: any = await import('../platform/week.ts'), mgmt: any = await import('../worklist/mgmttasks.ts'), tuyen: any = await import('../yThuc/tuyen.ts');
  const ss: any = await import('../fasttrack/skillSchedule.ts'), { xoaNho }: any = await import('../platform/nguCanhRequest.ts'), { chayHenNgay }: any = await import('../db.ts');
  const { emailThu }: any = await import('../seed/emailThu.ts');
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[], one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const bang = (co: unknown, can: unknown, ten = '') => assert(JSON.stringify(co) === JSON.stringify(can), `${ten}: có ${JSON.stringify(co)}, cần ${JSON.stringify(can)}`);
  const lam = <T>(fn: () => T): T => { xoaNho(); try { return fn(); } finally { xoaNho(); } };
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const HEAD = P.mbManager, NOW = new Date().toISOString();

  // ---------------------------------------------------------------- A7 · tin Case chưa đọc khi Case hết hiệu lực
  const HV_CON_HOC = `JOIN students s ON s.id = a.student_id AND s.status = 'active' AND s.archived_at IS NULL JOIN enrollments e ON e.student_id = s.id AND e.class_id = a.class_id AND e.status = 'active'`;
  const dungProgress = () => {
    const aid = one(`SELECT a.id FROM assessment_attempts a ${HV_CON_HOC} WHERE a.class_id = ? AND a.kind = 'progress' AND a.status != 'cancelled' ORDER BY a.id LIMIT 1`, classId('MB FOU 12')).id as number, tuan = week.ensurePeriod(week.mondayOf(TODAY)).id;
    ss.ensureSkillRows(aid);
    for (const b of ['assessment_scores', 'skill_move_requests', 'attempt_skill_skips', 'ket_qua_huy']) conn.prepare(`DELETE FROM ${b} WHERE attempt_id = ?`).run(aid);
    conn.prepare(`UPDATE attempt_skills SET planned_period_id = ?, sit_status = 'scheduled', required = 1, absence_move_count = 0, huy_vang = 0, absent_from_no_show = 0, deadline_override = NULL, bo_task = NULL WHERE attempt_id = ?`).run(tuan, aid);
    conn.prepare(`UPDATE assessment_attempts SET status = 'planned', planned_period_id = ?, deadline_override = NULL WHERE id = ?`).run(tuan, aid);
    xoaNho();
    return { aid, mon: all('SELECT skill FROM attempt_skills WHERE attempt_id = ? ORDER BY id', aid).map((x) => x.skill as string) };
  };
  const luu = (aid: number, k: string, score: number | null) => lam(() => { const r = regular.saveRegularScore(HEAD, aid, k, { score, total: score === null ? null : 40 }, TODAY); chayHenNgay(); return r; });
  const caseCua = (aid: number) => one(`SELECT sc.id, sc.status, sc.owner_user_id AS u FROM sos_cases sc JOIN case_signals g ON g.case_id = sc.id AND g.attempt_id = ? ORDER BY sc.id DESC LIMIT 1`, aid);
  const tinCase = (id: number) => all(`SELECT title, body, read_at IS NULL AS moi FROM notifications WHERE dedup_key = ?`, `sos-case:${id}`);
  check('87-A7a · Progress: xoá điểm trượt thì Case đóng, tin "Xác nhận Case" CHƯA đọc được gỡ; nhập lại vẫn trượt thì đúng Case đó mở lại và có lại đúng tin cũ', thu(() => {
    const { aid, mon } = dungProgress(); mon.slice(1).forEach((k) => luu(aid, k, 36)); luu(aid, mon[0], 8);
    const c = caseCua(aid), cu = tinCase(c.id); assert(c.u && c.status !== 'done', `dựng: Case có người giữ ${JSON.stringify(c)}`); bang(cu.length, 1, 'dựng: một tin');
    luu(aid, mon[0], null);
    bang([caseCua(aid).status, tinCase(c.id).length], ['done', 0], 'xoá điểm');
    luu(aid, mon[0], 9);
    bang([caseCua(aid).id, caseCua(aid).status !== 'done', tinCase(c.id)], [c.id, true, cu], 'nhập lại');
  }));
  check('87-A7b · Progress: tin ĐÃ đọc thì giữ nguyên, nhập lại điểm trượt không báo lần nữa', thu(() => {
    const { aid, mon } = dungProgress(); mon.slice(1).forEach((k) => luu(aid, k, 36)); luu(aid, mon[0], 8);
    const c = caseCua(aid); conn.prepare('UPDATE notifications SET read_at = ? WHERE dedup_key = ?').run(NOW, `sos-case:${c.id}`); const cu = tinCase(c.id);
    luu(aid, mon[0], null); bang(tinCase(c.id), cu, 'xoá điểm'); luu(aid, mon[0], 9); bang([caseCua(aid).status !== 'done', tinCase(c.id)], [true, cu], 'nhập lại');
  }));
  check('87-A7c · MT: Case cuối cùng của HV ở lượt hết hiệu lực thì HV ra khỏi tin "Việc mới · Case SOS" chưa đọc; HV khác trong tin giữ, tin đã đọc giữ', thu(() => {
    const c = one(`SELECT sc.id, sc.owner_user_id AS u, a.id AS aid, a.class_id AS lop, a.attempt_no AS so, a.student_id AS sid FROM sos_cases sc JOIN assessment_attempts a ON a.id = sc.attempt_id AND a.kind = 'mock' JOIN learning_cycles cy ON cy.id = a.cycle_id AND cy.status = 'active'
        WHERE sc.status != 'done' AND sc.tam = 0 AND sc.owner_user_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM sos_cases k WHERE k.attempt_id = a.id AND k.id != sc.id AND k.status != 'done' AND k.owner_user_id = sc.owner_user_id) ORDER BY sc.id LIMIT 1`);
    assert(c, 'dựng: Case MT đang mở'); const khac = one('SELECT id FROM students WHERE id != ? ORDER BY id LIMIT 1', c.sid).id, khoa = `case-mt:${c.lop}:${c.so}`;
    const dat = (hv: number[], doc: string | null) => { conn.prepare('DELETE FROM notifications WHERE dedup_key = ?').run(khoa);
      conn.prepare(`INSERT INTO notifications (user_id, kind, title, dedup_key, created_at, hv, read_at) VALUES (?, 'giao_viec', 'Việc mới · Case SOS', ?, ?, ?, ?)`).run(c.u, khoa, NOW, JSON.stringify(hv), doc); };
    const con = () => all('SELECT hv FROM notifications WHERE dedup_key = ?', khoa).map((x) => JSON.parse(x.hv));
    for (const [hv, doc, can] of [[[c.sid], null, []], [[c.sid, khac], null, [[khac]]], [[c.sid], NOW, [[c.sid]]]] as [number[], string | null, number[][]][]) {
      conn.exec('SAVEPOINT a7'); dat(hv, doc); lam(() => signals.retireCaseForCorrectedScore(HEAD, c.id, 'L')); bang([one('SELECT status FROM sos_cases WHERE id = ?', c.id).status, con()], ['done', can], JSON.stringify([hv, doc])); conn.exec('ROLLBACK TO a7'); xoaNho();
    }
    assert(typeof sos.traChuCase === 'function', 'đường báo lại khi Case mở lại');
  }));

  check('87-A5 · tin, mô tả việc Chuyển lớp của CVXL, GVCN, GV lớp cũ, Admin không lưu chữ "Ngay hôm nay" (hôm sau đọc sai); chữ đúng ở 67b-1, 67b-4, N367', () => {
    for (const f of ['lienPhongBan', 'viecGvcnMoi', 'tinLuotChuyen', '../worklist/viecAdmin']) assert(!/Ngay hôm nay/.test(fs.readFileSync(`server/src/classes/${f}.ts`, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')), f);
  });

  // ---------------------------------------------------------------- A3 · CVXL khi nói về người (N592 ⑦)
  check('87-A3 · HV mới: việc đã lưu tên "BPXL nhận thông tin" đọc ra khung việc, Tuyến, việc chính đều là "CVXL nhận thông tin"; dữ liệu giữ nguyên', thu(() => {
    const bat = week.mondayOf(addDays(TODAY, -21)), lop = intake.createClass(P.admin, { code: 'MB-D87', branchId: one(`SELECT id FROM branches WHERE code = 'MB'`).id, kind: 'FOU', isFastTrack: false, route: null, startDate: bat, startPeriodId: week.ensurePeriod(bat).id }).id as number;
    const bpxl = one(`SELECT ur.user_id u FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE r.key = 'scheduler' AND ur.status = 'active' ORDER BY ur.user_id LIMIT 1`).u as number;
    conn.prepare('INSERT OR REPLACE INTO lop_xep_lich (class_id, user_id, gan_luc) VALUES (?,?,?)').run(lop, bpxl, NOW); xoaNho();
    const r = lam(() => intake.commitIntake(HEAD, { classId: lop, rows: [{ fullName: 'Dot Bay', email: emailThu(), dob: '2010-01-01', target: 6.5 }] }));
    const cha = one(`SELECT id FROM tasks WHERE tuyen_loai = 'hv_moi' AND tuyen_khoa = ?`, r.nhap).id as number, con = one(`SELECT id, title FROM tasks WHERE parent_task_id = ? AND title LIKE 'BPXL nhận thông tin%'`, cha);
    assert(con, 'dựng: có việc của CVXL');
    const chu = JSON.stringify([lam(() => mgmt.mgmtTaskDetail(P.admin, con.id)), lam(() => mgmt.mgmtTaskDetail(P.admin, cha)), lam(() => tuyen.dungTuyenLo(P.admin, [{ loai: 'hv_moi', khoa: String(r.nhap) }]))]);
    bang([/BPXL nhận thông tin/.test(chu), /CVXL nhận thông tin/.test(chu)], [false, true], (chu.match(/.{60}BPXL nhận thông tin/g) ?? []).join(' ## ')); bang(one('SELECT title FROM tasks WHERE id = ?', con.id).title, con.title, 'dữ liệu');
  }));

  // ---------------------------------------------------------------- phần web
  await checkAsync('87-A1 · Kết thúc lớp chỉ hẹn được (HV đều đã chốt đi): thông báo nói đã hẹn, không "Đã Kết thúc học 0 HV"; có HV kết thúc thì giữ câu cũ', async () => {
    for (const [kt, can] of [[[], /Đã hẹn kết thúc lớp FT 1, tự vào Lưu trữ khi 2 HV chuyển đi/], [[5], /Đã Kết thúc học 1 HV — lớp FT 1 tự vào Lưu trữ khi 2 HV chuyển đi/]] as [number[], RegExp][]) {
      const g = await moDomGia(`export { KetThucLopPanel } from './modules/classes/XoaKetThucLopPanel.tsx';`, { api: (m) => (m === 'POST' ? { ketThucHoc: kt, hen: true, conCho: 2 } : { chan: null, hocVien: [], emDangHoc: 2, daChot: 2 }) });
      await g.ve('KetThucLopPanel', { classId: 1, classCode: 'FT 1', onClose: () => {}, onDone: () => {} }); await g.yen(20); await g.bam('Kết thúc lớp'); await g.yen(20);
      assert(can.test(g.chu()), g.chu().slice(-400)); await g.het();
    }
  });
  await checkAsync('87-A2 · dải Sắp chuyển: mọi HV "Không cần" bàn giao thì không ghi "Đã bàn giao"; có phiếu đã xong thì ghi; còn phiếu chờ thì "n chờ bàn giao"', async () => {
    const g = await moDomGia(`export { DaiSapChuyen } from './modules/classes/DaiChuyenLop.tsx';`);
    const hv = (o: object) => ({ lenhId: 1, studentId: 1, ten: 'HV Mẫu', chieu: 'di', lop: 'FT 2', tuan: '2027-01-04', phieu: null, nghi: false, cho: [], ...o });
    for (const [ds, co, no] of [[[hv({})], false, false], [[hv({}), hv({ lenhId: 2, phieu: { id: 1 } })], true, false], [[hv({ phieu: { id: 1 }, cho: [{ ten: 'GV Mẫu' }] })], false, true]] as [any[], boolean, boolean][]) {
      await g.ve('DaiSapChuyen', { dai: { sapChuyen: ds, viewer: {} }, maLop: 'FT 1', homNay: '2026-12-30', onBanGiao: () => {}, onDoc: () => {} });
      bang([/Đã bàn giao/.test(g.chu()), /chờ bàn giao/.test(g.chu())], [co, no], JSON.stringify(ds.map((x) => [x.phieu, x.cho.length])));
    }
    await g.het();
  });
  await checkAsync('87-A4 · khung thi thật, Bước tiếp đã hẹn Học tiếp: ghi lớp đến; hẹn ở chính lớp đang học thì không lặp', async () => {
    for (const [lop, co] of [['MB FT 2', true], ['MB FT 1', false]] as [string, boolean][]) {
      const g = await moDomGia(`import { KhungThiThat } from './modules/students/hoSo/KhungThiThat.tsx';
        const cy = { id: 1, seq: 1, route: 'LT1', status: 'active', startedAt: '2026-10-05', tuanDau: '2026-10-05', monDangKy: null, baseline: null, target: 6.5 };
        export const Thu = () => <KhungThiThat cy={cy} mo="tong-ket" hv={{ id: 5, ten: 'HV Mẫu' }} d={undefined} attempts={[]} rows={[]} lopQua={[]} loTrinhs={[cy]} ketThuc={null} tenLt="Fast Track LT1" lop="MB FT 1" gvcn={null} yThuc={null} nhapDuoc={false} sau={null} onSau={() => {}} onClose={() => {}} onDoi={() => {}} />;`, {
        api: (_m, url) => {
          if (url.startsWith('/cycles/1/buoc-tiep?')) return { cycleId: 1, studentId: 5, chon: 'hoc_tiep', hen: '2027-01-04', henLop: lop, coTheChon: true, hoanTacDuoc: true, hocTiepDuoc: true, target: '6.5', goiY: null, lanSauGiu: [], daoDoiLop: null, lopNay: { id: 3, code: 'MB FT 1' }, route: 'LT1', chiTiet: { vao: { chon: 'hoc_tiep' } } };
          return url === '/cycles/1' ? { id: 1, student_id: 5, route: 'LT1', status: 'active', started_at: '2026-10-05', target_score: 6.5, thi_that_l: 6, thi_that_r: 6, thi_that_w: 6, thi_that_s: 6, thi_that_ngay: '2026-12-20', outcome_score: 6, thi_that_nhap_luc: '2026-12-21T00:00:00Z' } : null;
        } });
      await g.ve('Thu'); await g.yen(20);
      const dong = g.go1('.hs-tk-da'); assert(dong && /Bắt đầu/.test(dong.textContent), g.chu().slice(-300)); bang(dong.textContent.includes(lop), co, `${lop}: ${dong.textContent}`); await g.het();
    }
  });
  await checkAsync('87-B5b · khung thi thật: gõ Ghi chú ở Bước tiếp, đóng rồi mở lại thì lựa chọn và chữ vẫn còn', async () => {
    const g = await moDomGia(`import { KhungThiThat } from './modules/students/hoSo/KhungThiThat.tsx';
      const cy = { id: 7, seq: 1, route: 'LT1', status: 'active', startedAt: '2026-10-05', tuanDau: '2026-10-05', monDangKy: null, baseline: null, target: 6.5 };
      export const Thu = ({ mo }) => mo ? <KhungThiThat cy={cy} mo="tong-ket" hv={{ id: 5, ten: 'HV Mẫu' }} d={undefined} attempts={[]} rows={[]} lopQua={[]} loTrinhs={[cy]} ketThuc={null} tenLt="Fast Track LT1" lop="MB FT 1" gvcn={null} yThuc={null} nhapDuoc={false} sau={null} onSau={() => {}} onClose={() => {}} onDoi={() => {}} /> : null;`, {
      api: (_m, url) => {
        if (url.startsWith('/cycles/7/buoc-tiep?')) return { cycleId: 7, studentId: 5, chon: null, hen: null, henLop: null, coTheChon: true, hoanTacDuoc: false, hocTiepDuoc: true, target: '6.5', goiY: null, lanSauGiu: [], daoDoiLop: null, lopNay: { id: 3, code: 'MB FT 1' }, route: 'LT1', chiTiet: null };
        return url === '/cycles/7' ? { id: 7, student_id: 5, route: 'LT1', status: 'active', started_at: '2026-10-05', target_score: 6.5, thi_that_l: 6, thi_that_r: 6, thi_that_w: 6, thi_that_s: 6, thi_that_ngay: '2026-12-20', outcome_score: 6, thi_that_nhap_luc: '2026-12-21T00:00:00Z' } : null;
      } });
    const o = () => g.doc.body.querySelectorAll('input').find((x: any) => x.getAttribute('placeholder') === 'Tuỳ chọn');
    await g.ve('Thu', { mo: true }); await g.yen(20); await g.bam(/Học tiếp/); assert(o(), g.chu().slice(-400)); await g.go(o(), 'PH xin học buổi tối');
    await g.ve('Thu', { mo: false }); await g.ve('Thu', { mo: true }); await g.yen(20);
    bang(o()?.value, 'PH xin học buổi tối', 'mở lại'); await g.het();
  });
  await checkAsync('87-A8 · Tuyến: khối chứa đã có tiêu đề thì không lặp chữ "Tuyến", vẫn có "Xong a/b"; khung cấp bậc mang tên nút đã bấm', async () => {
    const g = await moDomGia(`export { KhoiTuyen } from './modules/yThuc/KhoiTuyen.tsx';`);
    const tuyenGia = { loai: 'hv_moi', khoa: 1, tieuDe: 'HV mới', xong: 1, tong: 2, buoc: [{ khoa: 'a', ten: 'GVCN nhận thông tin', trangThai: 'xong', nguoi: 'GV Mẫu' }, { khoa: 'b', ten: 'CVXL nhận thông tin', trangThai: 'dang', nguoi: 'CV Mẫu' }] };
    for (const anTen of [false, true]) { await g.ve('KhoiTuyen', { tuyen: tuyenGia, anTen }); bang([g.doc.body.querySelectorAll('h3').filter((x: any) => x.textContent === 'Tuyến').length, /Xong\s*1\/2/.test(g.chu())], [anTen ? 0 : 1, true], `anTen ${anTen}`); }
    await g.het();
    for (const f of ['classes/BanGiaoPanel.tsx', 'duyet/TheYeuCau.tsx']) assert(/<KhoiTuyen [^>]*\banTen\b/.test(fs.readFileSync(`web/src/modules/${f}`, 'utf8')), f);
    const k = await moDomGia(`export { KhaiBacPanel } from './modules/yThuc/KhaiBacPanel.tsx'; export { KhaiBacLoPanel } from './modules/yThuc/KhaiBacLoPanel.tsx';`, { api: () => new Promise(() => {}) });
    await k.ve('KhaiBacLoPanel', { classId: 1, lop: 'FT 1', studentIds: null, onClose() {} }); assert(k.chu().includes('Khai cấp bậc'), k.chu().slice(0, 200));
    await k.ve('KhaiBacPanel', { studentId: 1, onClose() {} }); assert(k.chu().includes('Khai cấp bậc'), k.chu().slice(0, 200));
    await k.ve('KhaiBacPanel', { studentId: 1, sua: true, onClose() {} }); assert(k.chu().includes('Sửa cấp bậc'), k.chu().slice(0, 200));
    await k.ve('KhaiBacPanel', { studentId: 1, dau: { dong2: [] }, onClose() {} }); assert(k.chu().includes('Xác nhận cấp bậc vi phạm HV cũ'), `mở từ việc: ${k.chu().slice(0, 200)}`);
    await k.het();
  });
  check('87-A6, A9 · khôi phục môn đã xoá có Hoàn tác, gửi lại lý do cũ; "Lớp tiếp" ở Chấm Speaking đặt con trỏ vào ô trống đầu (mã nguồn; bấm thật ở bàn giao)', () => {
    const ph = fs.readFileSync('web/src/modules/fasttrack/PhieuMt.tsx', 'utf8').split('const khoiPhucKn')[1].slice(0, 1400), sp = fs.readFileSync('web/src/modules/congViec/PanelChamSpeaking.tsx', 'utf8');
    assert(/toast\.hoanTac\(t\('Đã khôi phục \{x\}'/.test(ph) && /skipped: true, reason: lyDoCu/.test(ph), 'Hoàn tác');
    assert(/setConTro\(l\.classId\)/.test(sp) && /datConTro=\{conTro === hien\.classId\}/.test(sp) && /\[data-trong\]/.test(sp), 'con trỏ');
  });
  await checkAsync('87-B5 · Bước tiếp: mới chọn hướng, lớp, tuần thì hỏi "Bỏ thay đổi?"; đã gõ Target, Số MT, Lý do thì "Bỏ chữ đang gõ?"', async () => {
    const g = await moDomGia(`export { chiChonSauThi, HOC_TIEP_TRONG } from './modules/students/PanelLoTrinhMoi.tsx';`), { chiChonSauThi: f, HOC_TIEP_TRONG: h } = g.m, d = { ngay: '', lyDo: '', quayLai: false };
    bang([f('hoc_tiep', { ...h, lopKhac: true, lopMoiId: 3, batDau: '2027-01-04' }, d), f('hoc_tiep', { ...h, tg: '7' }, d), f('hoc_tiep', { ...h, soMt: '4' }, d), f('tam_dung', h, d), f('tam_dung', h, { ...d, lyDo: 'bận' }), f('lo_trinh_moi', h, d)], [true, false, false, true, false, false]);
  });

  // ---------------------------------------------------------------- N613 · ba điều chủ SP chốt (02/01/2027)
  const { standingFor }: any = await import('../students/standing.ts'), { classRoster }: any = await import('../classes/classes.ts');
  const kqThuong = (lop: number) => JSON.parse(JSON.stringify(lam(() => classRoster(HEAD, lop))));
  const buoc: Record<string, any> = {}; let maLop = 0;
  check('87-B2a · lớp thường: mới chấm một phần Final thì máy chủ trả kèm kết quả Progress Test; đủ điểm Final thì thôi; cột Kết quả vẫn nói Final', thu(() => {
    maLop = classId('MB FOU 12');
    const hv = all(`SELECT a.student_id AS sid, MAX(CASE WHEN a.kind = 'progress' THEN a.id END) AS p, MAX(CASE WHEN a.kind = 'final' THEN a.id END) AS f FROM assessment_attempts a ${HV_CON_HOC} WHERE a.class_id = ? AND a.status != 'cancelled' AND a.kind IN ('progress', 'final')
        GROUP BY a.student_id HAVING p IS NOT NULL AND f IS NOT NULL ORDER BY a.student_id`, maLop); assert(hv.length >= 2, 'dựng: HV có Progress và Final');
    const tuan = week.ensurePeriod(week.mondayOf(TODAY)).id, mon = (aid: number) => all('SELECT skill FROM attempt_skills WHERE attempt_id = ? ORDER BY id', aid).map((x) => x.skill as string);
    for (const { p, f } of hv) for (const aid of [p, f]) {
      ss.ensureSkillRows(aid);
      for (const b of ['assessment_scores', 'skill_move_requests', 'attempt_skill_skips', 'ket_qua_huy']) conn.prepare(`DELETE FROM ${b} WHERE attempt_id = ?`).run(aid);
      conn.prepare(`UPDATE attempt_skills SET planned_period_id = ?, sit_status = 'scheduled', required = 1, absence_move_count = 0, huy_vang = 0, absent_from_no_show = 0, deadline_override = NULL, bo_task = NULL WHERE attempt_id = ?`).run(tuan, aid);
      conn.prepare(`UPDATE assessment_attempts SET status = 'planned', planned_period_id = ? WHERE id = ?`).run(tuan, aid);
    }
    for (const { p } of hv) mon(p).forEach((k) => luu(p, k, 36));
    buoc.dau = kqThuong(maLop);
    const x = hv[0], m = mon(x.f); assert(m.length >= 2, 'dựng: Final nhiều môn'); luu(x.f, m[0], 36); buoc.motMon = kqThuong(maLop);
    const st = () => lam(() => standingFor([x.sid], undefined, true)).get(x.sid), a = st(); bang([a.attemptKind, a.scored, a.progressTruoc?.attemptKind, a.progressTruoc?.sosLevel, a.progressTruoc?.scored === a.progressTruoc?.required], ['final', 1, 'progress', 0, true], 'Final chấm một môn');
    m.slice(1).forEach((k) => luu(x.f, k, 36)); buoc.du = kqThuong(maLop); bang([st().attemptKind, st().progressTruoc], ['final', undefined], 'đủ điểm Final'); buoc.n = hv.length;
    for (const k of ['dau', 'motMon', 'du']) buoc[k] = buoc[k].filter((r: any) => hv.some((h) => h.sid === r.id));   // HV khác của lớp mẫu có điểm riêng
  }));
  await checkAsync('87-B2b · đầu hồ sơ lớp: ô "Đạt Progress Test" giữ n/n khi một HV mới chấm một môn Final, dòng HV đó ghi điểm Progress', async () => {
    for (const k of ['dau', 'motMon', 'du']) {
      const g = await moDomGia(`import { useTomTatLop } from './modules/classes/DauTrangLop.tsx';
        export const Thu = ({ data }) => { const x = useTomTatLop(data, '2026-12-30'); return <pre>{JSON.stringify(x && { nhan: x.dat?.nhan, so: x.dat?.so, tong: x.dat?.tong, luot: x.dat?.dong.map((d) => d.diemHv?.luot ?? null) })}</pre>; };`,
      { api: (_m, url) => (url.includes('/roster') ? buoc[k] : { luot: [] }) });
      await g.ve('Thu', { data: { id: maLop, code: 'FOU', isFastTrack: false, khongCoTest: false, viewer: { coTheXemDiem: true } } }); await g.yen(20); const x = JSON.parse(g.chu().match(/\{.*\}/)![0]); await g.het();
      bang([x.nhan, x.so, x.tong], [k === 'du' ? 'Đạt Test gần nhất' : 'Đạt Progress Test', buoc.n, buoc.n], k); if (k === 'motMon') bang(new Set(x.luot).size, 1, `điểm ở dòng: ${JSON.stringify(x.luot)}`);
    }
  });
  const phieu: [string, any, boolean][] = [];
  check('87-B6 (dựng) · phiếu Progress Test: đủ 70 % mà trượt một môn · dưới 70 %', thu(() => {
    for (const [ten, diem, co] of [['đủ ngưỡng, trượt một môn', (i: number) => (i ? 38 : 20), false], ['dưới ngưỡng', (i: number) => (i ? 20 : 10), true], ['đạt hết', () => 36, false]] as [string, (i: number) => number, boolean][]) {
      conn.exec('SAVEPOINT b6'); const { aid, mon } = dungProgress(); mon.forEach((k, i) => luu(aid, k, diem(i)));
      phieu.push([ten, JSON.parse(JSON.stringify(lam(() => regular.regularAttemptDetail(HEAD, aid)))), co]); conn.exec('ROLLBACK TO b6'); xoaNho();
    }
  }));
  await checkAsync('87-B6 · cạnh số %: đủ ngưỡng mà trượt một môn thì không ✗, chip môn đạt vẫn có; dưới ngưỡng thì vẫn ✗', async () => {
    bang(phieu.length, 3, 'dựng');
    for (const [ten, d, co] of phieu) {
      const g = await moDomGia(`export { LuotThuong } from './modules/fasttrack/LuotThuongPage.tsx';`, { api: (_m, url) => (url.startsWith('/regular/attempts/') ? d : { rows: [] }) });
      await g.ve('LuotThuong', { id: d.dong.attemptId, kn: null, onDoiLuot() {}, panel: { viTri: 0, tong: 1, truoc: null, sau: null, onDong() {}, onDoi() {} } }); await g.yen(20);
      const so = g.doc.body.querySelectorAll('span').find((x: any) => /text-\[26px\]/.test(x.getAttribute('class') ?? '')); assert(so && /\d+\s*%/.test(so.textContent), `${ten}: ${g.chu().slice(0, 400)}`);
      bang(so.textContent.includes('✗'), co, `${ten}: ${so.textContent}`); assert(/môn đạt|Đạt/.test(g.chu()), `${ten}: chip`); await g.het();
    }
  });
}
