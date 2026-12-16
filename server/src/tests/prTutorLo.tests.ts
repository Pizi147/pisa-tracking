/**
 * PHÉP KIỂM TUTOR (góp ý GV 03/12 mục B): việc "Ghi kết quả PA" của PA Tutor (không phải kết quả cuối, nháp gọn một dòng) ghi nhanh được (`ghiNhanh`);
 * nháp nhiều dòng Tutor → không. N266 (chủ SP 17/12): bỏ ghi gộp lô ở panel nhóm — phần lô (`ket-qua-lo`) đã gỡ.
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrTutorLoTests(t: YThucTestKit) {
  const { check, assert, conn, P, TODAY } = t as any;
  const d: any = await import('../../../shared/domain/index.ts');
  const cases: any = await import('../cases/cases.ts');
  const mywork: any = await import('../worklist/mywork.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  console.log('\nTUTOR-LO · Kết quả PA Tutor theo lô');

  check('TL-1 · hàm thuần: PA Tutor ghi nhanh được (không lần cuối, nháp gọn)', () => {
    assert(d.loTutorDuoc({ kind: 'tutor', lanCuoi: false }, null), 'PA Tutor không nháp phải tick được');
    assert(!d.loTutorDuoc({ kind: 'tutor', lanCuoi: true }, null), 'kết quả cuối Tutor không lô');
    assert(!d.loTutorDuoc({ kind: 'tutor', lanCuoi: false }, [{ tutor: 'A', nhanXet: 'x', soBuoi: 1 }, { tutor: 'B', nhanXet: 'y', soBuoi: 1 }]), 'nháp hai dòng Tutor không lô');
    assert(!d.loTutorDuoc({ kind: 'self_study', lanCuoi: false }, null), 'không phải Tutor');
  });

  /* Ba HV MB FT 101, mỗi em một Case Writing + PA Tutor đang chạy, tới kỳ hôm nay. */
  const NOW = new Date().toISOString();
  const mb = (conn.prepare(`SELECT id FROM branches WHERE code = 'MB'`).get() as any).id as number;
  const lop = (conn.prepare(`SELECT id FROM classes WHERE code = 'MB FT 101'`).get() as any).id as number;
  let so = 0;
  const taoPa = (kind = 'tutor') => {
    const i = ++so;
    const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?, ?, ?, ?, 'active', ?)`)
      .run(`PISA-TLO-${i}`, `Học viên Tutor lô ${i}`, `hoc vien tutor lo ${i}`, mb, NOW).lastInsertRowid);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', '2026-07-27', ?)`).run(sid, lop, NOW);
    conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, started_at, status, created_at) VALUES (?, 1, 'LT1', '2026-07-27', 'active', ?)`).run(sid, NOW);
    const c = cases.reportIssue(P.lrTeacher, { studentId: sid, topic: 'listening', title: `Nghe chi tiết còn yếu (Tutor lô ${i})`, summary: 'HV bỏ sót số và tên riêng ở Section 2.',
      primaryCode: d.issuesForTopic('listening')[0].code, idempotencyKey: `tlo-${i}` }) as any;
    const r = cases.recordIntervention(P.lrTeacher, c.id, kind === 'tutor'
      ? { kind: 'tutor', description: `Tutor Listening 2 buổi / tuần (lô ${i})`, performerName: 'Tutor ngoài', status: 'started', startedDate: TODAY }
      : { kind, description: `Tự học Listening — nghe chép (lô ${i})`, performerSelf: true, status: 'started', startedDate: TODAY }) as any;
    const id = r.interventions.find((x: any) => x.kind === kind).id as number;
    conn.prepare('UPDATE case_interventions SET action_due = ? WHERE id = ?').run(TODAY, id);
    return id;
  };

  check('TL-2 · Công việc: việc Ghi kết quả PA Tutor tick lô được (`ghiNhanh`); nháp hai dòng Tutor → không', () => {
    conn.exec('BEGIN IMMEDIATE');
    try {
      const [a, b] = [taoPa(), taoPa()];
      conn.prepare('UPDATE case_interventions SET nhap_ket_qua = ? WHERE id = ?').run(JSON.stringify({ outcome: '', note: '', luc: NOW, boi: 'x', soBuoi: 2,
        buoi: [{ tutor: 'A', nhanXet: 'Nội dung một', soBuoi: 1 }, { tutor: 'B', nhanXet: 'Nội dung hai', soBuoi: 1 }] }), b);
      xoaNho();
      const viec = (mywork.myWork(P.lrTeacher).items as any[]).flatMap((x) => [x, ...(x.con ?? [])]).filter((x) => x.paId === a || x.paId === b);
      assert(viec.find((x) => x.paId === a)?.ghiNhanh === true, `PA Tutor không nháp: ${JSON.stringify(viec.map((x) => [x.paId, x.ghiNhanh]))}`);
      assert(viec.find((x) => x.paId === b)?.ghiNhanh === false, 'PA Tutor nháp hai dòng phải không tick được');
    } finally { conn.exec('ROLLBACK'); xoaNho(); }
  });
}
