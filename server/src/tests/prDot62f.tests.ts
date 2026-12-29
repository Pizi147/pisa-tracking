/**
 * PHÉP KIỂM Đợt 62f (N540, chủ SP 29/12): rời lớp thường giữa chừng — hạn bàn giao theo tuần chuyển, bài chưa tới của lớp cũ bỏ đi, phiếu bàn giao
 * cùng quyền ở mọi cửa. Mọi ca chạy trong giao dịch cuộn lại.
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrDot62fTests(t: YThucTestKit) {
  const { check, assert, conn, TODAY, P, addDays } = t;
  const d: any = await import('../../../shared/domain/index.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const bg: any = await import('../classes/banGiao.ts');
  const lenh: any = await import('../classes/lenhChuyen.ts');
  const sch: any = await import('../classes/schedule.ts');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  console.log('\nĐỢT 62f · Rời lớp thường giữa chừng, bàn giao (N540)');

  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);

  const T2 = d.mondayOfDate(TODAY) as string;
  const MB = get(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  const GV = all(`SELECT DISTINCT ur.user_id FROM user_roles ur JOIN roles r ON r.id = ur.role_id
     WHERE r.key = 'teacher' AND ur.status = 'active' AND ur.branch_id = ? ORDER BY ur.user_id LIMIT 4`, MB).map((r) => loadPrincipal(r.user_id));
  let seq = 0;
  const lop = (kind: string, tuanHienTai: number, ft = false) => {
    seq += 1;
    const bat = d.mondayOfDate(addDays(TODAY, -7 * (tuanHienTai - 1)));
    return intake.createClass(P.admin, { code: `MB-D62F${seq}`, branchId: MB, kind, isFastTrack: ft, route: null, startDate: bat, startPeriodId: week.ensurePeriod(bat).id }).id as number;
  };
  const gan = (l: number, u: number, skill: string | null, core: boolean) => conn.prepare(
    `INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?, '2026-01-01', 'active', ?)`,
  ).run(u, l, skill, core ? 1 : 0, new Date().toISOString());
  const em = (l: number, ma = 'BE') => {
    seq += 1;
    const now = new Date().toISOString(), vao = addDays(TODAY, -21);
    const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`)
      .run(`PISA-D62F${seq}`, `Hoc vien D62F${seq}`, `hoc vien d62f${seq}`, MB, now).lastInsertRowid);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`).run(sid, l, vao, now);
    const cyc = Number(conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, started_at, status, created_at) VALUES (?, 1, NULL, ?, 5.5, ?, 'active', ?)`).run(sid, ma, vao, now).lastInsertRowid);
    return { sid, cyc };
  };
  const ra = (nguon: number, dongs: { sid: number; dich: number; tuan: string; huong?: string }[], boiCanh = 'cuoi-khoa') => {
    const r = lenh.raLenh(P.mbManager, { lopNguonId: nguon, boiCanh, tuanChung: null, dongs: dongs.map((x) => ({ studentId: x.sid, huong: x.huong ?? 'fast_track', toClassId: x.dich, tuan: x.tuan, mucTieu: 5.5, lyDo: 'Đủ trình độ' })) });
    assert(r.ok.length === dongs.length, JSON.stringify(r.failed)); xoaNho();
  };
  const lenhCua = (sid: number) => get('SELECT * FROM lenh_chuyen_lop WHERE student_id = ? ORDER BY id DESC LIMIT 1', sid);

  // ------------------------------------------------------------------ ý 1 · hạn
  check('62f-1a · hanBanGiaoLenh: "Từ tuần" → Chủ nhật trước tuần vào, "Ngay hôm nay" → Chủ nhật tuần đó; tuần Final trước / cùng / sau không đổi gì (sáu ca)', () => {
    const vao = addDays(T2, 14);
    for (const tuanFinal of [addDays(T2, -7), T2, vao, addDays(vao, 42)]) {
      const o = { nguonFt: false, boiCanh: 'cuoi-khoa', tuanFinal, ngay: TODAY };   // tham số cũ: có gửi cũng không còn nghĩa
      bang([d.hanBanGiaoLenh({ ...o, tuanVao: vao }), d.hanBanGiaoLenh({ ...o, tuanVao: TODAY })].map((h) => [h.gvcn, h.gvbm]),
        [[addDays(vao, -1), addDays(vao, -1)], [d.hanChuNhat(TODAY), d.hanChuNhat(TODAY)]], `Final ${tuanFinal}`);
    }
  });
  check('62f-1b · lệnh thật ở lớp thường còn 7 tuần mới Final: hạn lưu theo tuần chuyển; dời Final của lớp không đổi hạn, kể cả hạn người đã đặt sớm hơn', thu(() => {
    const nguon = lop('BE', 3), dich = lop('FT', 1, true), [a, b, c] = [em(nguon), em(nguon), em(nguon)], vao = addDays(T2, 14);
    gan(nguon, GV[0].userId, null, true); xoaNho();
    ra(nguon, [{ sid: a.sid, dich, tuan: vao }, { sid: b.sid, dich, tuan: TODAY }, { sid: c.sid, dich, tuan: vao }]);
    const han = () => { xoaNho(); return [a, b, c].map((x) => lenhCua(x.sid).han_gvcn); };
    bang(han(), [addDays(vao, -1), d.hanChuNhat(TODAY), addDays(vao, -1)], 'hạn lưu');
    conn.prepare('UPDATE lenh_chuyen_lop SET han_gvcn = ?, han_gvbm = ? WHERE id = ?').run(addDays(T2, 5), addDays(T2, 5), lenhCua(c.sid).id);
    const cu = sch.classProgress(nguon).finalWeekStart;
    sch.setClassProgress(P.mbManager, nguon, { finalWeek: 8 });
    assert(sch.classProgress(nguon).finalWeekStart !== cu, 'Final chưa dời');
    bang(han(), [addDays(vao, -1), d.hanChuNhat(TODAY), addDays(T2, 5)], 'sau khi dời Final');
  }));
}
