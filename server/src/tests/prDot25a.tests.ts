/**
 * PHÉP KIỂM ĐỢT 25a — vi phạm, Case, điểm, số SOS (docs/superpowers/specs/2026-12-24-dot-25-sua-cuoi/ke-hoach.md; N405–N408).
 * Phần máy chủ chạy hàm thật trên DB phép kiểm; phần web đọc nguồn (mẫu `prDot24b`).
 */
import fs from 'node:fs';
import path from 'node:path';

export async function runPrDot25aTests(t: { check: any; checkAsync: any; assert: any; conn: any; P: any; TODAY: string; addDays: (d: string, n: number) => string }) {
  const { check, assert, conn, P, TODAY, addDays } = t;
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const chay = (sql: string, ...a: unknown[]) => conn.prepare(sql).run(...a);
  const thu = <T>(fn: () => T): T => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const loiCua = (fn: () => unknown): any => { try { fn(); } catch (e) { return e; } return null; };
  const doc = (f: string) => fs.readFileSync(path.join(process.cwd(), f), 'utf8');
  const cases: any = await import('../cases/cases.ts');
  const dm: any = await import('../../../shared/domain/index.ts');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const util: any = await import('../util.ts');
  const quyen: any = await import('../permissions.ts');
  const MB = get(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  const NOW = new Date().toISOString();
  const T2 = week.mondayOf(TODAY) as string;
  const start = addDays(T2, -28);
  let so = 0;
  const nguoi = () => accounts.createAccount(P.admin, { email: `d25a.${++so}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d25a', fullName: `Thử D25A ${so}`, roles: [{ role: 'teacher', branches: ['MB'] }] }).userId as number;
  /** Người đăng nhập của một tài khoản. */
  const vai = (id: number) => { xoaNho(); return quyen.loadPrincipal(id); };
  const lopFt = (code: string, o: Record<string, number>) => {
    const id = intake.createClass(P.admin, { code, branchId: MB, kind: 'FT', isFastTrack: true, route: 'LT1', startDate: start, startPeriodId: week.ensurePeriod(start).id }).id as number;
    for (const [k, u] of Object.entries(o)) chay(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?,'2026-01-01','active',?)`, u, id, k === 'gvcn' ? null : k, k === 'gvcn' ? 1 : 0, NOW);
    return id;
  };
  const hvMoi = (lop: number, target: number | null = 6.5) => {
    const ten = `Thử D25A HV ${++so}`;
    const sid = Number(chay(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`, `PISA-D25A-${so}`, ten, util.normalizeName(ten), MB, NOW).lastInsertRowid);
    chay(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`, sid, lop, start, NOW);
    chay(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, start_period_id, started_at, status, created_at) VALUES (?,1,'LT1','FT',?,?,?, 'active', ?)`, sid, target, week.ensurePeriod(start).id, start, NOW);
    return sid;
  };
  const caseMoi = (sid: number, category: string | null, owner: number | null, tam = 0) => Number(chay(
    `INSERT INTO sos_cases (student_id, category, topic, owner_user_id, status, created_at, origin_kind, tam) VALUES (?,?,?,?, 'open', ?, 'teacher_report', ?)`, sid, category, category, owner, NOW, tam).lastInsertRowid);

  /* ------------------------------------------------------------------ a1 · hai người cùng sửa Mô tả Case */
  console.log('\nĐỢT 25a — a1: hai người cùng sửa Mô tả Case');
  check('D25a-1a · người lưu sau: 409 kèm chữ người kia vừa lưu + mốc mới, giờ Việt Nam; gửi lại mốc mới là lưu đè được', () => thu(() => {
    const [A, B] = [nguoi(), nguoi()];
    const lop = lopFt('MB D25A-1', { gvcn: A, listening: A });
    const id = caseMoi(hvMoi(lop), 'listening', A);
    const luc0 = cases.caseDetail(vai(A), id).capNhatLuc;
    const nhom = [dm.issuesForTopic('listening', 'FT')[0].code];
    const vao = (chu: string, luc: unknown) => ({ summary: chu, luc, nhom });
    cases.suaCase(P.mbManager, id, vao('Người thứ nhất viết trước.', luc0));
    chay(`UPDATE sos_cases SET updated_at = '2026-12-24T20:15:00.000Z' WHERE id = ?`, id);
    const e = loiCua(() => cases.suaCase(vai(A), id, vao('Người thứ hai viết sau.', luc0)));
    bang([e?.status, e?.details?.luc, e?.details?.moTa, e?.details?.nhom?.length], [409, '2026-12-24T20:15:00.000Z', 'Người thứ nhất viết trước.', 1], '409');
    assert(/03:15/.test(e.message), `giờ trong câu báo phải là giờ Việt Nam: ${e.message}`);
    bang(get('SELECT summary FROM sos_cases WHERE id = ?', id).summary, 'Người thứ nhất viết trước.', '409 không ghi');
    cases.suaCase(vai(A), id, vao('Người thứ hai viết sau.', e.details.luc));
    bang(get('SELECT summary FROM sos_cases WHERE id = ?', id).summary, 'Người thứ hai viết sau.', 'lưu đè');
    bang(loiCua(() => cases.suaCase(vai(B), id, vao('Người ngoài lớp.', luc0)))?.details?.moTa, undefined, 'người không có quyền không được đọc chữ qua câu lỗi');
  }));
  check('D25a-1b · web: ô Mô tả + Nguyên nhân có "Lưu đè" và "Lấy bản mới", lưu đè gửi mốc máy chủ vừa báo, không tự gửi lại khi chưa chọn', () => {
    const o = doc('web/src/modules/cases/TaiCho.tsx'), c = doc('web/src/modules/cases/CasePanel.tsx');
    assert(/t\('Lưu đè'\)/.test(o) && /t\('Lấy bản mới'\)/.test(o), 'hai nút');
    assert((c.match(/luc: luc \?\? data\.capNhatLuc/g) ?? []).length === 2, 'hai chỗ lưu nhận mốc mới');
  });
}
