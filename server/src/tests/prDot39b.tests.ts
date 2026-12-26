/**
 * ĐỢT 39b (chủ SP 26/12, N479, N494): nhãn mẫu chỉ có nhãn thì chưa lưu · tên phương án "Khác" · dòng "Bài / dạng bài + kết quả" trong Kết quả PA.
 */
import fs from 'node:fs';
import type { YThucTestKit } from './yThuc.tests.ts';
import { emailThu } from '../seed/emailThu.ts';

export async function runPrDot39bTests(t: YThucTestKit) {
  const { check, assert, conn, P, classId } = t;
  const d: any = await import('../../../shared/domain/index.ts');
  const cases: any = await import('../cases/cases.ts');
  const intake: any = await import('../classes/intake.ts');
  const { demoToday } = await import('../demoConfig.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  console.log('\nĐợt 39b · nhãn mẫu · tên phương án · bài đã làm');

  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} (mong ${JSON.stringify(b)})`);
  const thu = <T>(fn: () => T): T => { conn.exec('BEGIN IMMEDIATE'); try { return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  /** Chạy `fn`, trả lỗi (null = lưu được). */
  const loiCua = (fn: () => unknown): { status?: number; message: string } | null => { try { fn(); return null; } catch (e: any) { return e; } };
  const chan400 = (fn: () => unknown, ten: string, chu?: RegExp) => { const e = loiCua(fn); assert(e?.status === 400 && (!chu || chu.test(e.message)), `${ten}: ${e ? `${e.status} ${e.message}` : 'không chặn'}`); };
  const dong = (bangSql: string, id: number) => conn.prepare(`SELECT * FROM ${bangSql} WHERE id = ?`).get(id) as any;
  let seq = 0;
  const hvMoi = () => {
    const ten = `D39B HV ${++seq}`;
    intake.commitIntake(P.admin, { classId: classId('MB FT 101'), rows: [{ fullName: ten, target: 6.5, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `d39b-${seq}` });
    return (conn.prepare('SELECT id FROM students WHERE full_name = ?').get(ten) as any).id as number;
  };
  const baoCase = (o: any = {}) => cases.reportIssue(o.p ?? P.lrTeacher, { studentId: o.sid ?? hvMoi(), topic: o.topic ?? 'listening', primaryCode: d.issuesForTopic(o.topic ?? 'listening')[0].code,
    title: 'Listening · thử', summary: o.summary ?? 'HV bỏ sót số ở Section 2.', idempotencyKey: `d39b-c-${++seq}` });
  const themPa = (caseId: number, o: any = {}) => {
    cases.recordIntervention(P.lrTeacher, caseId, { kind: 'self_study', description: 'Tự học nghe chép 15 phút', status: 'started', startedDate: demoToday(), ...o });
    return (conn.prepare('SELECT MAX(id) id FROM case_interventions WHERE case_id = ?').get(caseId) as any).id as number;
  };
  const caseMotPa = (o: any = {}) => { const caseId = baoCase(o).id as number; return { caseId, ivId: themPa(caseId, o.pa) }; };
  const ghi = (ivId: number, o: any = {}) => {
    cases.updateResult(o.p ?? P.lrTeacher, ivId, { decision: 'keep', outcome: 'partial', note: 'HV nghe số đúng nhiều hơn', ...o }, { boQuaKy: true });
    return (conn.prepare('SELECT MAX(id) id FROM case_followups WHERE intervention_id = ?').get(ivId) as any).id as number;
  };

  const { MAU_KET_QUA_PA: KQ, MAU_NOI_DUNG_PA: ND, MAU_MO_TA_CASE: MT } = d;

  // ---------------------------------------------------------------- Việc 1 · nhãn mẫu, đếm chữ thật
  check('39b-1a · nhãn mẫu: đếm chữ thật, điền, gọn, so', () => {
    bang(d.chuThat('**Tiến bộ:** \nVấn đề tồn đọng: ', KQ), '', 'chỉ có nhãn');
    bang(d.chuThat('Tập trung: Nghe chép', ND), 'Nghe chép', 'bỏ nhãn');
    bang(d.chuThat('Sai ở bài Ví dụ: 3', MT), 'Sai ở bài Ví dụ: 3', 'chữ giữa dòng không bị cắt');
    bang(d.chuThat(null, MT), '', 'null');
    bang(d.dienMau('', KQ), 'Tiến bộ: \nVấn đề tồn đọng: ', 'ô trống');
    bang(d.dienMau('Học Tutor', ND), 'Tập trung: Học Tutor\nLưu ý: ', 'chữ cũ vào nhãn đầu');
    bang(d.dienMau('- nghe chép\n- đọc to', ND), 'Tập trung:\n- nghe chép\n- đọc to\nLưu ý: ', 'danh sách vẫn là danh sách');
    bang(d.dienMau('Lưu ý: ngủ sớm', ND), 'Lưu ý: ngủ sớm', 'đã có nhãn: giữ nguyên');
    bang(d.gonMau('Tập trung: Nghe chép\nLưu ý: ', ND), 'Tập trung: Nghe chép', 'bỏ nhãn trống');
    bang(d.gonMau('Tiến bộ:\n- đúng 4/7\nVấn đề tồn đọng:', KQ), 'Tiến bộ:\n- đúng 4/7', 'nhãn có chữ ở dòng dưới thì giữ');
    bang(d.gonMau('Tập trung: \nLưu ý: ', ND), '', 'chỉ có nhãn: trống');
    bang([d.giongMau('Học Tutor', 'Tập trung: Học Tutor\nLưu ý: ', ND), d.giongMau('Học Tutor', 'Tập trung: Học nhóm', ND)], [true, false], 'so hai bản');
  });

  check('39b-1b · máy chủ: chỉ có nhãn thì 400 ở mọi cửa; đủ chữ thật thì lưu bản đã gọn; chữ cũ ngắn gửi lại y nguyên vẫn lưu', () => thu(() => {
    const TRONG = (mau: string[]) => mau.map((x) => `${x}: `).join('\n');
    chan400(() => baoCase({ summary: TRONG(MT) }), 'reportIssue');
    const { caseId, ivId } = caseMotPa({ summary: 'Phần cần cải thiện: nghe số nhà\nNguyên nhân: \nVí dụ: ' });
    bang(dong('sos_cases', caseId).summary, 'Phần cần cải thiện: nghe số nhà', 'Mô tả lưu bản gọn');
    chan400(() => themPa(caseId, { description: TRONG(ND) }), 'recordIntervention');
    chan400(() => cases.suaPa(P.lrTeacher, ivId, { description: TRONG(ND) }), 'suaPa');
    chan400(() => cases.suaCase(P.lrTeacher, caseId, { summary: TRONG(MT) }), 'suaCase');
    chan400(() => ghi(ivId, { note: TRONG(KQ) }), 'updateResult');
    chan400(() => ghi(ivId, { decision: 'adjust', decisionNote: 'đổi nội dung', adjust: { description: TRONG(ND) } }), 'Điều chỉnh');
    cases.suaPa(P.lrTeacher, ivId, { description: 'Tập trung: Nghe chép\nLưu ý: ' });
    bang(dong('case_interventions', ivId).description, 'Tập trung: Nghe chép', 'Nội dung PA lưu bản gọn');
    const f = ghi(ivId, { note: 'Tiến bộ: đúng 4/7\nVấn đề tồn đọng: ' });
    bang(dong('case_followups', f).note, 'Tiến bộ: đúng 4/7', 'Nhận xét lưu bản gọn');
    chan400(() => cases.suaKetQua(P.lrTeacher, f, { decision: 'keep', outcome: 'partial', note: TRONG(KQ) }), 'suaKetQua, chỉ sửa chữ');
    conn.prepare('UPDATE case_followups SET note = ? WHERE id = ?').run('Tốt 1', f);
    for (const outcome of ['partial', 'improved']) cases.suaKetQua(P.lrTeacher, (conn.prepare('SELECT MAX(id) id FROM case_followups WHERE intervention_id = ?').get(ivId) as any).id,
      { decision: 'keep', outcome, note: 'Tốt 1', remainingIssue: 'nghe số nhà' });
    bang((conn.prepare('SELECT note, outcome FROM case_followups WHERE intervention_id = ?').all(ivId) as any[]).map((x) => ({ ...x })), [{ note: 'Tốt 1', outcome: 'improved' }], 'chữ cũ 5 ký tự');
  }));
  void fs;
}
