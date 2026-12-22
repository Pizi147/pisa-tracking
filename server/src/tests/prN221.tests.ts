/**
 * N221 (chủ SP 14/12, MB FT 572): sửa Tuần bắt đầu lộ trình FT — ⓐ MT tự xếp chưa điểm KHÔNG dời về tuần đã qua (mọi vai, kể cả Quản trị);
 * ⓑ Tuần bắt đầu không sớm hơn tuần lộ trình trước kết thúc (vai khác Quản trị: 400 `TUAN_TRUOC_LO_TRINH_TRUOC`; Quản trị bỏ qua + nhật ký).
 * Ca dựng: em lớp ELE lên FT (MB FT 101) 4 tuần trước → lộ trình ELE kết thúc tuần đó. Mỗi ca ghi trong giao dịch rồi cuộn lại.
 */
import type { YThucTestKit } from './yThuc.tests.ts';
import { emailThu } from '../seed/emailThu.ts';

export async function runPrN221Tests(t: YThucTestKit) {
  const { check, assert, conn, P, TODAY, addDays } = t as any;
  const intake: any = await import('../classes/intake.ts');
  const luatLoTrinh: any = await import('../classes/luatLoTrinh.ts');
  const cycles: any = await import('../fasttrack/cycles.ts');
  const suaCaLop: any = await import('../classes/suaCaLop.ts');
  const week: any = await import('../platform/week.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  console.log('\nN221 · Tuần bắt đầu lộ trình FT: MT không về tuần đã qua · không sớm hơn lộ trình trước (Quản trị bỏ qua)');

  const thu = <T>(fn: () => T): T => {
    conn.exec('BEGIN IMMEDIATE');
    try { return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); }
  };
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const MB = one(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  const FT101 = one(`SELECT id FROM classes WHERE code = 'MB FT 101'`).id as number;
  const tuanNay = week.mondayOf(TODAY);
  const tuan = (n: number) => addDays(tuanNay, 7 * n);
  let so = 221;

  /** Em ELE vào 20 tuần trước, lên FT (MB FT 101 — GVCN `P.coreTeacher`) 4 tuần trước. */
  const dung = () => {
    const ele = intake.createClass(P.admin, { code: `MB ELE ${so++}`, branchId: MB, kind: 'ELE', route: null, isFastTrack: false,
      startDate: tuan(-20), startPeriodId: week.ensurePeriod(tuan(-20)).id }) as any;
    const r = intake.commitIntake(P.admin, { classId: ele.id, rows: [{ fullName: `N221 Em ${so}`, target: 6.5, startWeek: tuan(-20), email: emailThu(), dob: '2010-01-01' }] });
    assert(r.added === 1, JSON.stringify(r.failed));
    const sid = r.studentIds[0] as number;
    luatLoTrinh.apDungMotDong(P.admin, { sid, toClassId: FT101, ngay: tuan(-4), mucTieu: 6.5, lyDo: 'N221', boiCanh: 'cuoi-khoa' });
    xoaNho();
    const cy = one(`SELECT * FROM learning_cycles WHERE student_id = ? AND status = 'active'`, sid);
    assert(cy.route && week.periodById(cy.start_period_id).weekStart === tuan(-4), `tiền đề: FT bắt đầu ${tuan(-4)}`);
    const truoc = one(`SELECT ended_at FROM learning_cycles WHERE student_id = ? AND seq < ? ORDER BY seq DESC LIMIT 1`, sid, cy.seq);
    assert(truoc?.ended_at?.slice(0, 10) === tuan(-4), `tiền đề: lộ trình ELE kết thúc ${tuan(-4)}: ${JSON.stringify(truoc)}`);
    return { sid, cy: cy.id as number };
  };
  const lich = (cy: number) => all(
    `SELECT a.id, a.attempt_no AS no, p.week_start AS tuan FROM assessment_attempts a JOIN report_periods p ON p.id = a.planned_period_id
      WHERE a.cycle_id = ? AND a.kind = 'mock' AND a.status = 'planned' ORDER BY a.attempt_no`, cy);
  const tuanQua = (cy: number) => lich(cy).filter((x) => x.tuan < tuanNay);
  const sua = (p: any, cy: number, w: string) => { const r = cycles.updateCycle(p, cy, { startWeek: w, doiMt: true }); xoaNho(); return r; };
  const loi = (fn: () => unknown) => { try { fn(); return null; } catch (e: any) { return e; } };

  check('N221-1 · lùi Tuần bắt đầu 10 tuần → không MT nào về tuần đã qua', () => thu(() => {
    const { cy } = dung();
    const truoc = lich(cy);
    assert(truoc.length >= 3 && truoc.every((x) => x.tuan >= tuanNay), `tiền đề: MT tương lai ${JSON.stringify(truoc)}`);
    sua(P.admin, cy, tuan(-14));
    assert(!tuanQua(cy).length, `MT về tuần đã qua: ${JSON.stringify(tuanQua(cy))}`);
  }));

  check('N221-2 · tiến Tuần bắt đầu 2 tuần → MT tương lai vẫn dời theo (+2 tuần)', () => thu(() => {
    const { cy } = dung();
    const truoc = lich(cy);
    sua(P.mbManager, cy, tuan(-2));
    const sau = lich(cy);
    assert(JSON.stringify(sau.map((x) => x.tuan)) === JSON.stringify(truoc.map((x) => addDays(x.tuan, 14))), `${JSON.stringify(truoc)} → ${JSON.stringify(sau)}`);
  }));

  check('N221-3 · GVCN / Head gõ sớm hơn lộ trình trước → 400 TUAN_TRUOC_LO_TRINH_TRUOC, không lưu; Sửa cả lớp báo tại ô', () => thu(() => {
    const { sid, cy } = dung();
    const bd0 = one('SELECT start_period_id s FROM learning_cycles WHERE id = ?', cy).s;
    for (const p of [P.coreTeacher, P.mbManager]) {
      const e = loi(() => sua(p, cy, tuan(-6)));
      assert(e?.status === 400 && e?.details?.ma === 'TUAN_TRUOC_LO_TRINH_TRUOC', `phải chặn: ${e?.status} ${e?.message}`);
      assert(/sớm nhất gõ được .*nhờ Quản trị/.test(e.message) && e.message.startsWith('Tuần bắt đầu LT: '), e.message);
    }
    assert(one('SELECT start_period_id s FROM learning_cycles WHERE id = ?', cy).s === bd0, 'không được lưu');
    /* Đúng tuần lộ trình trước kết thúc → được. */
    assert(!loi(() => sua(P.coreTeacher, cy, tuan(-4))), 'gõ lại đúng tuần không bị chặn');
    const xt = suaCaLop.xemTruocSuaCaLop(P.mbManager, FT101, { rows: [{ studentId: sid, startWeek: tuan(-6) }] });
    const is = xt.rows.find((r: any) => r.studentId === sid)?.issues ?? [];
    assert(is.some((x: any) => x.field === 'startWeek' && /nhờ Quản trị/.test(x.message)), `xem trước Sửa cả lớp: ${JSON.stringify(is)}`);
  }));

  check('N221-4 · Quản trị gõ sớm hơn → được, nhật ký ghi rõ, MT vẫn không về tuần đã qua', () => thu(() => {
    const { cy } = dung();
    sua(P.admin, cy, tuan(-6));
    assert(week.periodById(one('SELECT start_period_id s FROM learning_cycles WHERE id = ?', cy).s).weekStart === tuan(-6), 'Quản trị phải lưu được');
    const a = one(`SELECT after_json f FROM audit_logs WHERE entity_type = 'learning_cycle' AND entity_id = ? AND action = 'cycle.update' ORDER BY id DESC LIMIT 1`, cy);
    const f = JSON.parse(a.f);
    assert(f._somHonLoTrinhTruoc === tuan(-4) && /sớm hơn lộ trình trước/.test(f._nguon), `nhật ký: ${a.f.slice(0, 300)}`);
    assert(!tuanQua(cy).length, `MT về tuần đã qua: ${JSON.stringify(tuanQua(cy))}`);
  }));

  check('N221-5 · gõ nhầm rồi gõ lại đúng tuần → MT tự xếp chưa điểm về đúng chỗ (lúc nhầm không MT nào về tuần đã qua)', () => thu(() => {
    const { cy } = dung();
    const truoc = JSON.stringify(lich(cy));
    sua(P.admin, cy, tuan(-14));
    assert(!tuanQua(cy).length, `lúc nhầm: ${JSON.stringify(tuanQua(cy))}`);
    sua(P.admin, cy, tuan(-4));
    assert(JSON.stringify(lich(cy)) === truoc, `${truoc} → ${JSON.stringify(lich(cy))}`);
  }));

  check('N221-6 · lượt đã có điểm hoặc xếp tay (manual) đứng yên khi đổi tuần', () => thu(() => {
    const { cy } = dung();
    const [m1, m2, m3] = lich(cy);
    conn.prepare(`INSERT INTO assessment_scores (attempt_id, skill, band) VALUES (?, 'listening', 6)`).run(m2.id);
    conn.prepare(`UPDATE assessment_attempts SET plan_source = 'manual' WHERE id = ?`).run(m3.id);
    sua(P.admin, cy, tuan(-2));
    const sau = lich(cy);
    assert(sau.find((x) => x.id === m1.id).tuan === addDays(m1.tuan, 14), `MT1 (auto) phải dời: ${JSON.stringify(sau)}`);
    assert(sau.find((x) => x.id === m2.id).tuan === m2.tuan && sau.find((x) => x.id === m3.id).tuan === m3.tuan, `MT có điểm / xếp tay phải đứng yên: ${JSON.stringify(sau)}`);
  }));
}
