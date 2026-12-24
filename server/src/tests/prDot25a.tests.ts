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

  /* ------------------------------------------------------------------ a2 · Hoàn tác kết quả PA Tutor */
  console.log('\nĐỢT 25a — a2: Hoàn tác kết quả PA Tutor giữ đủ ô');
  const paTutor = () => {
    const A = nguoi();
    const id = caseMoi(hvMoi(lopFt(`MB D25A-${++so}`, { gvcn: A, listening: A })), 'listening', A);
    cases.suaCase(vai(A), id, { summary: 'Section 1–2 sai 6/20 câu điền số.', nhom: [dm.issuesForTopic('listening', 'FT')[0].code] });
    const r = cases.recordIntervention(vai(A), id, { kind: 'tutor', description: 'Tutor Listening 1-1', status: 'started', startedDate: addDays(TODAY, -7) });
    return { A, id, ivId: Math.max(...r.interventions.map((i: any) => i.id)) as number };
  };
  const ghiTutor = (x: ReturnType<typeof paTutor>, o: Record<string, unknown>) => {
    cases.updateResult(vai(x.A), x.ivId, { decision: 'keep', outcome: 'partial', note: 'Đúng thêm 3 câu', observedOn: TODAY, ...o });
    cases.hoanTacKetQua(vai(x.A), get('SELECT MAX(id) id FROM case_followups WHERE intervention_id = ?', x.ivId).id);
    return cases.caseDetail(vai(x.A), x.id).interventions.find((i: any) => i.id === x.ivId).nhapKetQua;
  };
  check('D25a-2a · hai dòng Tutor, đủ a / b, hình thức, đánh giá → Hoàn tác: form mở lại đủ từng ô như trước khi lưu', () => thu(() => {
    const n = ghiTutor(paTutor(), { soBuoi: 3, buoiDuKien: 4, buoi: [
      { tutor: 'Ms Lan', nhanXet: 'Chữa Section 3 điền bảng', soBuoi: 2, hinhThuc: 'online', chuanBi: true, taiLieu: false, feedbackGv: true, danhGia: 4, nhanXetTutor: 'Dạy kỹ' },
      { tutor: 'Ms Mai', nhanXet: 'Nghe số và tên riêng', soBuoi: 1 }] });
    bang([n?.outcome, n?.note, n?.soBuoi, n?.buoiDuKien], ['partial', 'Đúng thêm 3 câu', 3, 4], 'mức, ghi chú, a / b');
    bang(n?.buoi?.map((b: any) => [b.tutor, b.nhanXet, b.soBuoi, b.hinhThuc, b.chuanBi, b.taiLieu, b.feedbackGv, b.danhGia, b.nhanXetTutor]),
      [['Ms Lan', 'Chữa Section 3 điền bảng', 2, 'online', true, false, true, 4, 'Dạy kỹ'], ['Ms Mai', 'Nghe số và tên riêng', 1, null, null, null, null, null, null]], 'dòng Tutor');
  }));
  check('D25a-2b · một dòng: số buổi của dòng để trống như form (= a) · số buổi trống vẫn giữ Tutor và Nội dung', () => thu(() => {
    const mot = [{ tutor: 'Ms Lan', nhanXet: 'Chữa Section 3 điền bảng' }];
    const n = ghiTutor(paTutor(), { soBuoi: 2, buoiDuKien: 2, buoi: [{ ...mot[0], soBuoi: 2 }] });
    bang([n?.soBuoi, n?.buoi?.length, n?.buoi?.[0]?.soBuoi, n?.buoi?.[0]?.nhanXet], [2, 1, null, 'Chữa Section 3 điền bảng'], 'một dòng');
    const m = ghiTutor(paTutor(), { soBuoi: null, buoiDuKien: null, buoi: mot });
    bang([m?.soBuoi, m?.buoi?.[0]?.tutor, m?.buoi?.[0]?.nhanXet], [undefined, 'Ms Lan', 'Chữa Section 3 điền bảng'], 'số buổi trống');
  }));
}
