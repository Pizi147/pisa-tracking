/**
 * PHÉP KIỂM CV-M2b (kế hoạch `docs/superpowers/plans/2026-12-01-cong-viec-v30.md` mục 4 — từng họ việc; N103 · N106 · N108):
 *  · mô tả lập sẵn việc chính SOS: + kỳ vọng tiếp theo + việc từng vai (một câu cho mọi lượt, không theo số lượt);
 *  · "Vừa xong 7 ngày" (đường riêng, chỉ gọi khi mở mục): việc của tôi xong trong 7 ngày;
 *  · Ghi nhanh Kết quả PA lô: điều web (CV-2) dựa vào ở đường ghi một PA — nhận xét 8–200, PA lỗi không chặn PA khác, sửa riêng sau.
 * Mọi ghi trong giao dịch huỷ (không đổi dữ liệu cho tệp sau).
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrCvM2bTests(t: YThucTestKit) {
  const { check, assert, conn, P, TODAY } = t as any;
  const domain: any = await import('../../../shared/domain/index.ts');
  const cases: any = await import('../cases/cases.ts');
  const ph: any = await import('../yThuc/phoiHop.ts');
  const vxMod: any = await import('../phanTich/viecDaXong.ts');
  const { TRAN_VUA_XONG } = await import('./tocDoDuong.ts');
  const { xoaNho, soCauSql, trongBoNho } = await import('../platform/nguCanhRequest.ts');
  const dem = <T>(fn: () => T): { x: T; n: number } => { xoaNho(); const s0 = soCauSql(); const x = trongBoNho(fn); return { x, n: soCauSql() - s0 }; };   // như một request
  const thu = <T>(fn: () => T): T => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  console.log('\nCV-M2b · Công việc: mô tả SOS lập sẵn, Ghi nhanh Kết quả PA lô');

  check('CVM2b-1 · N103: mô tả lập sẵn SOS có "Kỳ vọng tiếp theo" + dòng việc từng vai; số câu không theo số lượt', () => {
    const ids = (conn.prepare(`SELECT DISTINCT x.attempt_id AS id FROM sos_coordination_actions x JOIN assessment_attempts a ON a.id = x.attempt_id
        WHERE x.status != 'removed' AND a.status != 'cancelled' AND a.target_at_attempt IS NOT NULL ORDER BY x.attempt_id LIMIT 3`).all() as any[]).map((r) => r.id as number);
    assert(ids.length >= 2, `seed có lượt SOS có việc con (${ids.length})`);
    const mot = dem(() => ph.moTaSosTuDong(ids.slice(0, 1)));
    const ca = dem(() => ph.moTaSosTuDong(ids));
    assert(ca.n <= mot.n, `số câu tăng theo số lượt: 1 lượt ${mot.n} → ${ids.length} lượt ${ca.n}`);
    const s = ca.x.get(ids[0]) as string;
    assert(/^Kỳ vọng tiếp theo: MT\d+ · \d/m.test(s), `thiếu kỳ vọng tiếp theo:\n${s}`);
    assert(/^(GVCN|TVV|CX\/GĐCN): \S/m.test(s), `thiếu dòng việc theo vai:\n${s}`);
    console.log(`    mô tả SOS: 1 lượt ${mot.n} câu · ${ids.length} lượt ${ca.n} câu`);
  });

  /* Ba em MB, mỗi em một Case Listening + PA Tự học (ghi nhanh được) — như prLuoiKq. */
  const NOW = new Date().toISOString();
  const mb = (conn.prepare(`SELECT id FROM branches WHERE code = 'MB'`).get() as any).id as number;
  const lop = (conn.prepare(`SELECT id FROM classes WHERE code = 'MB FT 101'`).get() as any).id as number;
  const taoPa = (i: number) => {
    const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?, ?, ?, ?, 'active', ?)`)
      .run(`PISA-GN-${i}`, `Học viên Ghi nhanh ${i}`, `hoc vien ghi nhanh ${i}`, mb, NOW).lastInsertRowid);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', '2026-07-27', ?)`).run(sid, lop, NOW);
    conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, started_at, status, created_at) VALUES (?, 1, 'LT1', '2026-07-27', 'active', ?)`).run(sid, NOW);
    const c = cases.reportIssue(P.lrTeacher, { studentId: sid, topic: 'listening', title: `Nghe chi tiết còn yếu (ghi nhanh ${i})`, summary: 'HV bỏ sót số và tên riêng ở Section 2.',
      primaryCode: domain.issuesForTopic('listening')[0].code, idempotencyKey: `ghi-nhanh-${i}` }) as any;
    const d = cases.recordIntervention(P.lrTeacher, c.id, { kind: 'self_study', description: `Tự học Listening — nghe chép (ghi nhanh ${i})`, performerSelf: true, status: 'started', startedDate: TODAY }) as any;
    const id = d.interventions.find((x: any) => x.kind === 'self_study').id as number;
    conn.prepare('UPDATE case_interventions SET action_due = ? WHERE id = ?').run(TODAY, id);
    return id;
  };
  const kq = (id: number) => conn.prepare('SELECT outcome, note FROM case_followups WHERE intervention_id = ? ORDER BY id').all(id) as any[];
  const CHUNG = 'Cả nhóm nghe số tốt hơn, còn sót tên riêng';

  /* Ghi nhanh = web chép MỘT Tiến triển + MỘT nhận xét vào từng PA, lưu lần lượt bằng `POST /interventions/:id/result` sẵn có (như lưới GD-20c) — không có đường lô:
     lô 3 PA đo 122 câu trong một request (~40 câu / PA), lô 100 PA ~4000 câu dễ quá thời gian. Khoá ở đây điều web dựa vào: 8–200 kiểm ở máy chủ, PA lỗi không chặn PA khác. */
  const ghi = (p: any, id: number, outcome: string, note: string) => { try { cases.updateResult(p, id, { decision: 'keep', outcome, note }); return 200; } catch (e: any) { return e?.status ?? 500; } };
  check('CVM2b-2 · Ghi nhanh: một Tiến triển + một nhận xét chép vào TỪNG PA; PA lỗi báo riêng, PA khác vẫn ghi; sửa riêng sau', () => thu(() => {
    const [a, b] = [taoPa(1), taoPa(2)];
    const ma3 = [a, 999999999, b].map((id) => ghi(P.lrTeacher, id, 'partial', CHUNG));
    assert(ma3.join() === '200,404,200', `mã từng PA: ${ma3}`);
    for (const id of [a, b]) { const x = kq(id); assert(x.length === 1 && x[0].outcome === 'partial' && x[0].note === CHUNG, `PA ${id}: ${JSON.stringify(x)}`); }
    assert(ghi(P.lrTeacher, a, 'improved', 'Riêng em này đã nghe đủ tên riêng') === 200 && kq(b).length === 1 && kq(b)[0].note === CHUNG, 'sửa riêng một PA không đụng PA kia');
  }));

  check(`CVM2b-3 · Ghi nhanh: nhận xét ${domain.CHU_TOI_THIEU_CASE}–200 kiểm ở máy chủ (sai → 400, không ghi); không quyền → 403 từng PA`, () => thu(() => {
    const a = taoPa(3);
    assert(domain.CHU_TOI_THIEU_CASE === 8, `tối thiểu ${domain.CHU_TOI_THIEU_CASE}`);
    assert(ghi(P.lrTeacher, a, 'partial', 'Ngắn 7c') === 400, 'nhận xét < 8 ký tự');
    assert(ghi(P.lrTeacher, a, 'partial', 'x'.repeat(201)) === 400, 'nhận xét > 200 ký tự');
    assert(ghi(P.cpManager, a, 'partial', CHUNG) === 403, 'QL chi nhánh khác');
    assert(kq(a).length === 0, 'lỗi không ghi gì');
  }));

  check('CVM2b-4 · "Vừa xong 7 ngày" (`GET /my-work/vua-xong`, chỉ gọi khi mở mục): việc CỦA TÔI xong trong 7 ngày, mới trước; số câu không theo vai', () => {
    const vx: any = vxMod;
    const tu7 = domain.addDaysIso(TODAY, -7);
    let co = 0; const cau: string[] = [];
    for (const [ten, p] of Object.entries(P) as [string, any][]) {
      const { x, n } = dem(() => vx.vuaXongCuaToi(p) as any[]);
      assert(x.every((v: any) => v.ownerId === p.userId && v.xong >= tu7 && v.xong <= TODAY), `${ten}: có việc người khác / ngoài 7 ngày`);
      assert(x.every((v: any, i: number) => !i || x[i - 1].xong >= v.xong), `${ten}: chưa xếp mới trước`);
      assert(n <= TRAN_VUA_XONG, `${ten}: ${n} câu > ${TRAN_VUA_XONG}`);
      if (x.length) co++;
      cau.push(`${ten} ${n}c/${x.length}`);
    }
    console.log(`    vừa xong: ${cau.join(' · ')}`);
    assert(co > 0, 'seed: không vai nào có việc vừa xong');
  });
}
