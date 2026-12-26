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
  const duyet: any = await import('../duyet/yeuCau.ts');
  const hanhTrinh: any = await import('../students/hanhTrinh.ts');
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

  // ---------------------------------------------------------------- Việc 2 · tên phương án khi chọn "Khác"
  const DAI = 'Học nhóm tối thứ Ba với hai bạn cùng lớp ở chi nhánh Mỹ Đình';   // 60 ký tự, PA cũ trước trần 40
  const paKhac = (o: any = {}) => {
    const { caseId } = caseMotPa();
    return { caseId, ivId: themPa(caseId, { kind: 'other_proposal', description: 'Tập trung: nghe chép theo cặp', ghiRoKhac: 'Học nhóm tối thứ Ba', status: undefined, startedDate: undefined, ...o }) };
  };
  check('39b-2a · PA "Khác": tên 3 đến 40 ký tự, tách khỏi mô tả; tên cũ dài hơn vẫn sửa được mô tả', () => thu(() => {
    const { caseId, ivId } = paKhac();
    const iv = dong('case_interventions', ivId);
    bang([d.tenKhac(iv), d.moTaPa(iv)], ['Học nhóm tối thứ Ba', 'Tập trung: nghe chép theo cặp'], 'tên, mô tả');
    bang([d.tenKhac({ kind: 'tutor', description: 'A — B' }), d.moTaPa({ kind: 'tutor', description: 'A — B' }), d.tenKhac({ kind: 'other_proposal', description: 'Không có tên' })], [null, 'A — B', null], 'loại khác, PA cũ không tên');
    chan400(() => paKhac({ ghiRoKhac: 'x'.repeat(41) }), 'tên 41', /41/);
    chan400(() => paKhac({ ghiRoKhac: '  ' }), 'tên trống');
    chan400(() => paKhac({ description: 'Tập trung: \nLưu ý: ' }), 'tên đủ, mô tả chỉ có nhãn');
    bang(d.tenKhac(dong('case_interventions', paKhac({ ghiRoKhac: 'Học nhóm — tối' }).ivId)), 'Học nhóm - tối', 'gạch dài trong tên');
    chan400(() => cases.updateResult(P.lrTeacher, themPa(caseId), { decision: 'replace', outcome: 'partial', note: 'HV nghe số đúng nhiều hơn', decisionNote: 'đổi cách học',
      newPlan: { kind: 'other_proposal', description: 'nghe chép theo cặp', ghiRoKhac: 'y'.repeat(41) } }, { boQuaKy: true }), 'Thay PA, tên 41', /41/);
    bang(DAI.length, 60, 'tên mẫu');
    conn.prepare("UPDATE case_interventions SET description = ?, approval_state = 'approved', status = 'started' WHERE id = ?").run(`${DAI} — mô tả cũ của PA`, ivId);
    cases.suaPa(P.lrTeacher, ivId, { description: 'Tập trung: đọc to mỗi tối', ghiRoKhac: DAI });
    bang([d.tenKhac(dong('case_interventions', ivId)), d.moTaPa(dong('case_interventions', ivId))], [DAI, 'Tập trung: đọc to mỗi tối'], 'tên 60 ký tự còn đủ');
  }));

  check('39b-2b · Sửa PA "Khác": đổi mô tả giữ tên; web cũ gửi cả chuỗi không lặp tên; `ghiRoKhac` đổi tên; mô tả chỉ có nhãn thì 400', () => thu(() => {
    const { ivId } = paKhac();
    conn.prepare("UPDATE case_interventions SET approval_state = 'approved', status = 'started' WHERE id = ?").run(ivId);
    const xem = () => { const iv = dong('case_interventions', ivId); return [d.tenKhac(iv), d.moTaPa(iv)]; };
    cases.suaPa(P.lrTeacher, ivId, { description: 'Tập trung: Part 2 đủ 90 giây' });
    bang(xem(), ['Học nhóm tối thứ Ba', 'Tập trung: Part 2 đủ 90 giây'], 'chỉ gửi mô tả');
    cases.suaPa(P.lrTeacher, ivId, { description: 'Học nhóm tối thứ Ba — Tập trung: Part 3 đủ ý' });
    bang(xem(), ['Học nhóm tối thứ Ba', 'Tập trung: Part 3 đủ ý'], 'web cũ gửi cả chuỗi');
    cases.suaPa(P.lrTeacher, ivId, { ghiRoKhac: 'Học nhóm tối thứ Tư' });
    bang(xem(), ['Học nhóm tối thứ Tư', 'Tập trung: Part 3 đủ ý'], 'đổi tên');
    chan400(() => cases.suaPa(P.lrTeacher, ivId, { ghiRoKhac: 'z'.repeat(41) }), 'tên mới 41', /41/);
    chan400(() => cases.suaPa(P.lrTeacher, ivId, { description: 'Tập trung: \nLưu ý: ' }), 'chỉ có nhãn, tên không được tính vào 8 ký tự');
    ghi(ivId, { decision: 'adjust', decisionNote: 'đổi nội dung', adjust: { description: 'Tập trung: Part 1 và 2' } });
    bang(xem(), ['Học nhóm tối thứ Tư', 'Tập trung: Part 1 và 2'], 'Điều chỉnh giữ tên');
    const g = d.giaTriCuaPa({ kind: 'other_proposal', description: dong('case_interventions', ivId).description });
    bang([g.ghiRo, g.description], xem(), 'form Sửa PA tách tên');
    bang(d.thanSuaPa({ ...g, ghiRo: 'Học đôi' }, g, { moi: '', cu: null }), { ghiRoKhac: 'Học đôi' }, 'thân gửi khi chỉ đổi tên');
    bang(d.loiFormPa({ ...g, ghiRo: 'a'.repeat(41) }, { goc: g }).map((x: any) => x.khoa), ['ghi-ro'], 'form báo tên quá 40');
    bang(d.loiFormPa({ ...g, ghiRo: DAI }, { goc: { ...g, ghiRo: DAI } }), [], 'tên cũ dài không đổi thì không báo');
  }));

  check('39b-2c · nơi hiện PA "Khác" dùng tên phương án: Case, thẻ duyệt, Hành trình, lịch sử', () => thu(() => {
    const { caseId, ivId } = paKhac();
    const sid = dong('sos_cases', caseId).student_id as number;
    const iv = cases.caseDetail(P.lrTeacher, caseId).interventions.find((x: any) => x.id === ivId);
    bang(d.tenKhac(iv), 'Học nhóm tối thứ Ba', 'Case');
    const yc = conn.prepare("SELECT * FROM yeu_cau_duyet WHERE loai = 'de_xuat_pa' AND doi_tuong_id = ?").get(ivId) as any;
    conn.prepare('UPDATE yeu_cau_duyet SET ly_do = NULL WHERE id = ?').run(yc.id);
    const the = JSON.stringify(duyet.hopChoDuyet(P.admin, {}));
    assert(the.includes('Học nhóm tối thứ Ba') && !/đề xuất[^"]*“Khác”/.test(the), `thẻ duyệt: ${the.slice(0, 600)}`);
    conn.prepare("UPDATE case_interventions SET approval_state = 'approved', status = 'started', started_date = ? WHERE id = ?").run(demoToday(), ivId);
    xoaNho();
    const ht = JSON.stringify(hanhTrinh.hanhTrinhHocVien(P.admin, sid, null));
    assert(ht.includes('"Học nhóm tối thứ Ba"') && !ht.includes('"ten":"Khác"') && !ht.includes('Học nhóm tối thứ Ba — '), `Hành trình: ${ht.slice(0, 1200)}`);
    ghi(ivId);
    const sk = JSON.stringify(cases.caseDetail(P.lrTeacher, caseId));
    assert(!sk.includes('"kindLabel":"Khác"'), 'caseDetail còn nhãn Khác');
  }));
  void fs;
}
