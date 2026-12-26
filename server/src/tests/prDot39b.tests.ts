/**
 * ĐỢT 39b (chủ SP 26/12, N479, N494): nhãn mẫu chỉ có nhãn thì chưa lưu · tên phương án "Khác" · dòng "Bài / dạng bài + kết quả" trong Kết quả PA.
 */
import fs from 'node:fs';
import path from 'node:path';
import type { YThucTestKit } from './yThuc.tests.ts';
import { emailThu } from '../seed/emailThu.ts';

export async function runPrDot39bTests(t: YThucTestKit) {
  const { check, checkAsync, assert, conn, P, classId } = t as any;
  const d: any = await import('../../../shared/domain/index.ts');
  const cases: any = await import('../cases/cases.ts');
  const intake: any = await import('../classes/intake.ts');
  const duyet: any = await import('../duyet/yeuCau.ts');
  const doiPa: any = await import('../cases/doiPa.ts');
  const hanhTrinh: any = await import('../students/hanhTrinh.ts');
  const attempts: any = await import('../fasttrack/attempts.ts');
  const profile: any = await import('../students/profile.ts');
  const phoiHop: any = await import('../yThuc/phoiHop.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const khoiPhuc: any = await import('../platform/khoiPhucRac.ts');
  const { loadPrincipal } = await import('../permissions.ts');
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
  const themPa = (caseId: number, o: any = {}, p: any = P.lrTeacher) => {
    cases.recordIntervention(p, caseId, { kind: 'self_study', description: 'Tự học nghe chép 15 phút', status: 'started', startedDate: demoToday(), ...o });
    return (conn.prepare('SELECT MAX(id) id FROM case_interventions WHERE case_id = ?').get(caseId) as any).id as number;
  };
  const caseMotPa = (o: any = {}) => { const caseId = baoCase(o).id as number; return { caseId, ivId: themPa(caseId, o.pa, o.p) }; };
  const ghi = (ivId: number, o: any = {}) => {
    cases.updateResult(o.p ?? P.lrTeacher, ivId, { decision: 'keep', outcome: 'partial', note: 'HV nghe số đúng nhiều hơn', ...o }, { boQuaKy: true });
    return (conn.prepare('SELECT MAX(id) id FROM case_followups WHERE intervention_id = ?').get(ivId) as any).id as number;
  };

  /** Ảnh mọi bảng nghiệp vụ (bỏ nhật ký, bản ghi đảo). Đọc Case trước: đường đọc tự điền mốc. */
  const BO_ANH = new Set(['audit_logs', 'ghi_dao', 'demo_config', 'sqlite_sequence', 'moc_he_thong']);
  const anhMoi = (caseId: number): Record<string, string> => {
    xoaNho(); cases.caseDetail(P.admin, caseId); xoaNho();
    return Object.fromEntries((conn.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all() as any[]).filter((x) => !BO_ANH.has(x.name))
      .map((x) => [x.name, (conn.prepare(`SELECT * FROM ${x.name}`).all() as any[]).map((r) => JSON.stringify({ ...r, updated_at: undefined, loi_tu_duyet: undefined })).sort().join('\n')]));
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

  check('39b-1c · ô nhãn mẫu: mở ô trống thì điền nhãn, sau đó giữ đúng chữ người gõ (xoá được nhãn); nơi gọi chỉ nhận chữ trống khi chưa viết gì', () => {
    const NHAN = d.dienMau('', ND);
    bang(d.hienMau('', null, ND), NHAN, 'vừa mở');
    for (const go of ['', 'Tập trung: ', NHAN]) bang([d.raMau(go, ND), d.hienMau(d.raMau(go, ND), go, ND)], ['', go], `gõ ${JSON.stringify(go)}`);
    const co = 'Nghe chép\nLưu ý: ';
    bang([d.raMau(co, ND), d.hienMau(co, co, ND)], [co, co], 'có chữ thật');
    bang(d.hienMau('Bản khác', co, ND), 'Bản khác', 'chữ của nơi gọi thắng');
    bang(d.hienMau('', co, ND), NHAN, 'nơi gọi xoá ô: điền lại nhãn');
  });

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

  await checkAsync('39b-2d · nút Dịch nội dung PA "Khác" có tên: máy chủ băm đúng phần Nội dung đang hiện, không kèm tên; loại khác giữ nguyên văn', async () => {
    const crypto = await import('node:crypto');
    const dich: any = await import('../dich/dich.ts');
    const env0 = process.env.OPENAI_API_KEY;
    process.env.OPENAI_API_KEY = 'sk-test-39b';
    const gui: string[] = [];
    dich.datFetchDich(async (_u: string, init: any) => { gui.push(init.body); return new Response(JSON.stringify({ choices: [{ message: { content: 'EN' } }] })); });
    conn.exec('BEGIN IMMEDIATE');
    try {
      const { ivId } = paKhac();
      const thay = d.moTaPa(dong('case_interventions', ivId));
      const r = await dich.dich(P.lrTeacher, { bang: 'case_interventions', id: ivId, cot: 'description', den: 'en' });
      bang(r.gocBam, crypto.createHash('sha256').update(thay.trim()).digest('hex').slice(0, 16), 'gocBam');
      assert(gui.length === 1 && !gui[0].includes('Học nhóm tối thứ Ba'), 'gửi cả tên phương án đi dịch');
      conn.prepare("UPDATE case_interventions SET kind = 'tutor', description = 'A — B' WHERE id = ?").run(ivId);
      bang(dich.NGUON_DICH.case_interventions.doc(P.lrTeacher, ivId, 'description', null).chu, 'A — B', 'loại khác');
    } finally {
      conn.exec('ROLLBACK'); xoaNho(); dich.datFetchDich(null);
      if (env0 === undefined) delete process.env.OPENAI_API_KEY; else process.env.OPENAI_API_KEY = env0;
    }
  });

  check('39b-2e · sửa lần ghi "Thay PA" cũ có tên dài hơn 40: giữ tên thì lưu được, đổi sang tên dài khác thì chặn', () => thu(() => {
    const { ivId } = caseMotPa();
    const than = (o: any = {}) => ({ decision: 'replace', outcome: 'partial', note: 'HV nghe số đúng nhiều hơn', decisionNote: 'đổi cách học',
      newPlan: { kind: 'other_proposal', description: 'nghe chép theo cặp', ghiRoKhac: 'Học nhóm tối', ...o } });
    const f = ghi(ivId, than());
    const moi = () => conn.prepare('SELECT n.* FROM case_interventions c JOIN case_interventions n ON n.id = c.superseded_by WHERE c.id = ?').get(ivId) as any;
    conn.prepare('UPDATE case_interventions SET description = ? WHERE id = ?').run(`${DAI} — nghe chép theo cặp`, moi().id);
    cases.suaKetQua(P.lrTeacher, f, than({ ghiRoKhac: DAI, description: 'nghe chép và đọc to' }));
    bang([d.tenKhac(moi()), d.moTaPa(moi())], [DAI, 'nghe chép và đọc to'], 'giữ tên cũ, đổi nội dung');
    const cuoi = (conn.prepare('SELECT MAX(id) id FROM case_followups WHERE intervention_id = ?').get(ivId) as any).id;
    chan400(() => cases.suaKetQua(P.lrTeacher, cuoi, than({ ghiRoKhac: `${DAI}!` })), 'tên dài khác', /61/);
    const paDai = { ...d.paMoi('other_proposal'), ghiRo: 'T'.repeat(45), description: 'Hai bài điền bảng mỗi tuần' };
    const tenLoi = (ghiRo: string) => d.loiChonKetQua({ luaChon: 'thay', outcome: 'improved', nhanXet: null, noiDungPa: '', huong: '', lyDo: 'đổi cách', muc: '', moTa: '', paMoi: { ...paDai, ghiRo },
      cu: { luaChon: 'thay', nhanXet: '', huong: '', lyDo: 'đổi cách', moTa: '', paMoi: paDai } }).map((x: any) => x.nhan);
    bang([tenLoi(paDai.ghiRo), tenLoi('K'.repeat(45))], [[], ['Tên phương án']], 'form Thay PA so với bản cũ');
  }));

  check('39b-2f · bảng Trao đổi với PH: người chỉ có vai BPXL không thấy dòng Case; Admin thấy', () => thu(() => {
    const r = conn.prepare(`SELECT x.id ph, b.id cn FROM sos_coordination_actions x JOIN assessment_attempts a ON a.id = x.attempt_id AND COALESCE(a.kind, 'mock') = 'mock'
      JOIN classes c ON c.id = a.class_id JOIN branches b ON b.id = c.branch_id JOIN case_signals g ON g.attempt_id = x.attempt_id AND g.status != 'withdrawn' JOIN sos_cases s ON s.id = g.case_id AND s.tam = 0
      WHERE x.kind = 'talk_family' AND x.status != 'removed' ORDER BY x.id LIMIT 1`).get() as any;
    assert(r, 'bộ mẫu thiếu việc Trao đổi với PH có Case');
    const uid = accounts.createAccount(P.admin, { email: `d39b.bpxl${accounts.EMAIL_SUFFIX}`, password: 'matkhau-d39b', fullName: 'Thử BPXL D39b', roles: [{ role: 'scheduler', branches: [] }] }).userId;
    const co = (p: any) => { xoaNho(); return !!phoiHop.moTaBaoPhLo(p, [r.ph]).get(r.ph).dong.find((x: any) => x.nhan === 'Case'); };
    bang([co(P.admin), co(loadPrincipal(uid))], [true, false], 'dòng Case');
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

  // ---------------------------------------------------------------- Việc 3 · bài đã làm
  const BAI = [{ bai: 'Matching Headings', kq: '4/7, trước 2/7' }];
  check('39b-3a · dòng bài: lưu, đọc, sửa chữ, đổi lựa chọn, nháp, Hoàn tác đều không mất; không lẫn vào điểm tự chấm', () => thu(() => {
    const { caseId, ivId } = caseMotPa();
    const sid = dong('sos_cases', caseId).student_id as number;
    const xem = () => cases.caseDetail(P.lrTeacher, caseId).followups.find((x: any) => x.interventionId === ivId);
    const diemBieuDo = () => { xoaNho(); return profile.studentProfile(P.admin, sid, null).progress.skills.flatMap((s: any) => s.points).length; };
    const truoc = diemBieuDo();
    const f = ghi(ivId, { bai: [...BAI, { bai: ' ', kq: '' }] });
    bang([xem().bai, xem().metrics], [BAI, null], 'ghi rồi đọc lại');
    bang(diemBieuDo(), truoc, 'biểu đồ tiến bộ không thêm điểm');
    bang(cases.moSuaKetQua(P.lrTeacher, f).giaTri.bai, BAI, 'form Sửa điền sẵn');
    const goc = { decision: 'keep', outcome: 'partial', note: 'HV nghe số đúng nhiều hơn' };
    cases.suaKetQua(P.lrTeacher, f, { ...goc, note: 'HV nghe số và tên riêng khá hơn' });
    bang([xem().bai, xem().note], [BAI, 'HV nghe số và tên riêng khá hơn'], 'sửa nhận xét, không gửi bài');
    const HAI = [...BAI, { bai: 'True / False / Not Given', kq: '6/7' }];
    cases.suaKetQua(P.lrTeacher, f, { ...goc, bai: HAI });
    bang(xem().bai, HAI, 'chỉ đổi bài cũng lưu');
    cases.suaKetQua(P.lrTeacher, f, { ...goc, outcome: 'improved' });
    bang([xem().bai, xem().outcome], [HAI, 'improved'], 'đổi Tiến triển (đảo rồi ghi lại), không gửi bài');
    cases.suaKetQua(P.lrTeacher, xem().id, { ...goc, outcome: 'improved', bai: [] });
    bang(xem().bai, [], 'gửi danh sách trống là xoá');
    /* Lần ghi có điểm tự chấm: bài và điểm cùng cột, sửa phần này không mất phần kia. */
    const DIEM = [{ skill: 'reading', score: 32, total: 40 }];
    conn.prepare('UPDATE case_followups SET metrics = ? WHERE id = ?').run(JSON.stringify(DIEM), xem().id);
    bang([xem().metrics, xem().bai], [DIEM, []], 'lần ghi cũ có điểm');
    cases.suaKetQua(P.lrTeacher, xem().id, { ...goc, outcome: 'improved', bai: BAI });
    bang([xem().metrics, xem().bai], [DIEM, BAI], 'thêm bài giữ điểm');
    cases.suaKetQua(P.lrTeacher, xem().id, goc);
    bang([xem().metrics, xem().bai], [DIEM, BAI], 'đảo rồi ghi lại: giữ cả điểm lẫn bài');
    cases.hoanTacKetQua(P.lrTeacher, xem().id);
    bang(cases.docNhapKetQua(dong('case_interventions', ivId).nhap_ket_qua)?.bai, BAI, 'Hoàn tác: bài về nháp');
    chan400(() => ghi(ivId, { bai: [{ bai: 'x'.repeat(201), kq: '' }] }), 'ô 201 ký tự', /200/);
    chan400(() => ghi(ivId, { bai: Array.from({ length: 21 }, (_, i) => ({ bai: `Bài ${i}`, kq: '' })) }), '21 dòng', /20/);
    chan400(() => ghi(ivId, { bai: 'Matching' }), 'không phải danh sách');
  }));
  check('39b-3a · nháp: bài lưu cùng nháp; lưới không gửi bài thì giữ; chốt mà không gửi bài thì lấy từ nháp; phiên khác thêm bài vào nháp thì báo', () => thu(() => {
    const { ivId } = caseMotPa();
    const nhap = () => cases.docNhapKetQua(dong('case_interventions', ivId).nhap_ket_qua);
    const luc = cases.luuNhapKetQua(P.lrTeacher, ivId, { outcome: '', note: '', bai: BAI }).nhap.luc;
    bang(nhap().bai, BAI, 'chỉ có bài cũng là nháp');
    bang(cases.luuNhapKetQua(P.lrTeacher, ivId, { outcome: '', note: '', bai: BAI }).nhap.luc, luc, 'gửi lại y nguyên: không ghi thêm');
    cases.luuNhapKetQua(P.lrTeacher, ivId, { outcome: 'partial', note: 'nghe khá hơn' });
    bang(nhap().bai, BAI, 'web cũ, lưới không gửi bài');
    const cu = nhap().luc;
    cases.luuNhapKetQua(P.lrTeacher, ivId, { outcome: 'partial', note: 'Tiến bộ: nghe khá hơn\nVấn đề tồn đọng: ', bai: [...BAI, { bai: 'Section 2', kq: '7/10' }] });
    const e = loiCua(() => ghi(ivId, { note: 'Tiến bộ: nghe khá hơn\nVấn đề tồn đọng: ', bai: BAI, nhapCoSo: cu })) as any;
    bang([e?.status, e?.details?.nhapMoi?.bai?.length], [409, 2], 'nháp phiên khác có thêm bài');
    const f = ghi(ivId, { note: 'Tiến bộ: nghe khá hơn\nVấn đề tồn đọng: ', bai: undefined, nhapCoSo: cu });
    bang(d.docBai(dong('case_followups', f).metrics).length, 2, 'chốt không gửi bài: lấy từ nháp');
    bang(nhap(), null, 'chốt xong hết nháp');
    cases.suaKetQua(P.lrTeacher, f, { decision: 'keep', outcome: 'partial', note: 'Tiến bộ: nghe khá hơn', bai: BAI });
    cases.hoanTacSuaKetQua(P.lrTeacher, ivId);
    bang(d.docBai(dong('case_followups', f).metrics).length, 2, 'Hoàn tác lần sửa trả lại bài cũ');
  }));

  check('39b-3b · gợi ý bài: chữ của chính mình hoặc có ở từ hai HV, cùng kỹ năng; không trả kết quả; Case không xem được thì 403', () => thu(() => {
    const kho = (topic: string, p: any, bai: string, sid?: number) => {
      const { caseId, ivId } = caseMotPa({ topic, p: P.admin, sid });
      const f = ghi(ivId, { p: P.admin, bai: [{ bai, kq: 'KQ rieng' }] });
      conn.prepare('UPDATE case_followups SET observer_user_id = ? WHERE id = ?').run(p.userId, f);
      return caseId;
    };
    const caseId = kho('listening', P.admin, 'Cambridge 15 Test 2 HV An');
    kho('listening', P.admin, 'Map labelling'); kho('listening', P.admin, 'map Labelling');
    const motHv = hvMoi();
    for (let i = 0; i < 2; i++) conn.prepare("UPDATE sos_cases SET status = 'done' WHERE id = ?").run(kho('listening', P.admin, 'Sổ riêng của HV Bình', motHv));
    kho('listening', P.lrTeacher, 'Form completion của tôi');
    kho('reading', P.admin, 'Matching Headings'); kho('reading', P.admin, 'Matching Headings');
    const ds = cases.goiYBai(P.lrTeacher, caseId) as string[];
    bang([...ds].sort(), ['Form completion của tôi', 'map Labelling'], 'gợi ý');
    assert(!JSON.stringify(ds).includes('KQ rieng'), 'trả cả kết quả');
    for (let i = 0; i < 25; i++) kho('listening', P.lrTeacher, `Bài số ${i}`);
    bang(cases.goiYBai(P.lrTeacher, caseId).length, 20, 'tối đa 20');
    const e = loiCua(() => cases.goiYBai(P.cpManager, caseId));
    bang(e?.status, 403, 'không xem được Case');
  }));

  // ---------------------------------------------------------------- Việc 4 · Tiếp tục, nội dung cho đợt tới
  const [ND_A, ND_B] = ['Tập trung: Nghe chép 15 phút', 'Tập trung: Section 3, điền bảng\nLưu ý: không tua lại'];
  const revCua = (ivId: number) => conn.prepare('SELECT * FROM case_intervention_revisions WHERE intervention_id = ? ORDER BY id').all(ivId) as any[];
  const kyCua = (caseId: number, f: number) => cases.caseDetail(P.lrTeacher, caseId).followups.find((x: any) => x.id === f).noiDungKy;
  check('39b-4a · Tiếp tục đổi nội dung: PA mang nội dung mới, kỳ đã ghi giữ nội dung cũ; không gửi nội dung thì không ghi dòng nào', () => thu(() => {
    const { caseId, ivId } = caseMotPa({ pa: { description: ND_A } });
    const f1 = ghi(ivId, { noiDung: `${ND_B}\n` });
    const f2 = ghi(ivId);
    bang(dong('case_interventions', ivId).description, ND_B, 'nội dung PA');
    bang(revCua(ivId).map((r) => [r.source, r.followup_id, r.reason, r.old_description, r.new_description]), [['tiep_tuc', f1, 'Nội dung cho đợt tới', ND_A, ND_B]], 'lịch sử');
    bang([kyCua(caseId, f1), kyCua(caseId, f2)], [ND_A, ND_B], 'nội dung từng kỳ');
    bang(dong('case_followups', f1).next_step, 'continue', 'next_step');
    const nk = d.nhatKyPa(cases.caseDetail(P.lrTeacher, caseId).interventions.find((x: any) => x.id === ivId), [], demoToday()).map((x: any) => x.chu);
    assert(nk.some((x: string) => x === 'Nội dung đợt tới · Nội dung đổi'), `nhật ký: ${JSON.stringify(nk)}`);
    chan400(() => ghi(ivId, { noiDung: d.dienMau('', ND) }), 'chỉ có nhãn');
    chan400(() => ghi(ivId, { noiDung: 'x'.repeat(d.TRAN_CHU.noiDungPa + 1) }), 'quá dài');
    const k = paKhac();
    conn.prepare("UPDATE case_interventions SET approval_state = 'approved', status = 'started' WHERE id = ?").run(k.ivId);
    const fk = ghi(k.ivId, { noiDung: 'Tập trung: đọc to mỗi tối' });
    bang([d.tenKhac(dong('case_interventions', k.ivId)), d.moTaPa(dong('case_interventions', k.ivId)), kyCua(k.caseId, fk)], ['Học nhóm tối thứ Ba', 'Tập trung: đọc to mỗi tối', 'Tập trung: nghe chép theo cặp'], 'PA "Khác" giữ tên');
  }));
  check('39b-4b · Hoàn tác Tiếp tục: nội dung về cũ, chữ vừa gõ thành nháp; chỉ thêm nhãn trống thì không coi là đổi', () => thu(() => {
    const { ivId } = caseMotPa({ pa: { description: ND_A } });
    const nhap = () => cases.docNhapKetQua(dong('case_interventions', ivId).nhap_ket_qua);
    const f = ghi(ivId, { noiDung: ND_B });
    cases.hoanTacKetQua(P.lrTeacher, f);
    bang([dong('case_interventions', ivId).description, revCua(ivId).length, nhap()?.noiDung], [ND_A, 0, ND_B], 'sau Hoàn tác');
    ghi(ivId, { noiDung: `${ND_A}\nLưu ý: ` });
    bang([dong('case_interventions', ivId).description, revCua(ivId).length], [ND_A, 0], 'nhãn trống');
    cases.luuNhapKetQua(P.lrTeacher, ivId, { outcome: '', note: '', noiDung: ND_B });
    bang(nhap()?.noiDung, ND_B, 'chỉ có nội dung cũng là nháp');
    cases.luuNhapKetQua(P.lrTeacher, ivId, { outcome: 'partial', note: 'nghe khá hơn' });
    bang(nhap()?.noiDung, ND_B, 'web cũ không gửi thì giữ');
    ghi(ivId, { ky: undefined });
    bang([dong('case_interventions', ivId).description, nhap()], [ND_B, null], 'chốt không gửi nội dung: lấy từ nháp');
  }));
  check('39b-4c · thân cũ `adjust` vẫn lưu; sửa lần Tiếp tục: đổi nội dung, đổi Tiến triển đều giữ nội dung của kỳ', () => thu(() => {
    const { caseId, ivId } = caseMotPa({ pa: { kind: 'tutor', soBuoi: 10, description: ND_A } });
    const GHI = { soBuoi: 1, buoiDuKien: 2, buoi: [{ tutor: 'Tutor A', nhanXet: 'HV nghe số đúng nhiều hơn', soBuoi: 1 }] };
    ghi(ivId, { ...GHI, decision: 'adjust', decisionNote: 'thêm buổi', adjust: { soBuoi: 12, performerName: 'Tutor B' } });
    bang([dong('case_interventions', ivId).so_buoi, revCua(ivId)[0].source], [12, 'adjust'], 'Điều chỉnh của web cũ');
    const c2 = caseMotPa({ pa: { description: ND_A } });
    const goc = { decision: 'keep', outcome: 'partial', note: 'HV nghe số đúng nhiều hơn' };
    const f = ghi(c2.ivId, { noiDung: ND_B });
    const cuoi = () => (conn.prepare('SELECT MAX(id) id FROM case_followups WHERE intervention_id = ?').get(c2.ivId) as any).id as number;
    const xem = () => [dong('case_interventions', c2.ivId).description, kyCua(c2.caseId, cuoi()), revCua(c2.ivId).length];
    bang(cases.moSuaKetQua(P.lrTeacher, f).giaTri.noiDung, ND_B, 'form Sửa điền sẵn');
    bang(cases.moSuaKetQua(P.lrTeacher, f).giaTri.adjust, null, 'Tiếp tục không phải Điều chỉnh');
    cases.suaKetQua(P.lrTeacher, f, { ...goc, note: 'HV nghe tên riêng khá hơn' });
    bang([cuoi(), ...xem()], [f, ND_B, ND_A, 1], 'sửa nhận xét');
    cases.suaKetQua(P.lrTeacher, f, { ...goc, noiDung: 'Tập trung: Section 4 mỗi tối' });
    bang([cuoi(), ...xem()], [f, 'Tập trung: Section 4 mỗi tối', ND_A, 1], 'sửa nội dung đợt tới');
    cases.suaKetQua(P.lrTeacher, f, { ...goc, outcome: 'improved' });
    bang(xem(), ['Tập trung: Section 4 mỗi tối', ND_A, 1], 'đổi Tiến triển, web cũ không gửi nội dung');
    cases.suaKetQua(P.lrTeacher, cuoi(), { ...goc, outcome: 'improved', noiDung: ND_A });
    bang(xem(), [ND_A, ND_A, 0], 'trả về nội dung cũ');
    cases.suaKetQua(P.lrTeacher, cuoi(), { ...goc, outcome: 'improved', noiDung: ND_B });
    bang(xem(), [ND_B, ND_A, 1], 'lần ghi chưa có nội dung mới, nay thêm');
    const C = 'Tập trung: GV đổi ở thẻ PA';
    cases.suaPa(P.lrTeacher, c2.ivId, { description: C });
    const f1 = cuoi();
    cases.suaKetQua(P.lrTeacher, f1, { ...goc, outcome: 'improved', note: 'HV nghe tên riêng khá hơn' });
    bang([dong('case_interventions', c2.ivId).description, kyCua(c2.caseId, f1)], [C, ND_A], 'thẻ PA sửa sau đó: sửa nhận xét không kéo nội dung lùi');
    cases.suaKetQua(P.lrTeacher, f1, { ...goc });
    bang(dong('case_interventions', c2.ivId).description, C, 'đổi Tiến triển cũng không kéo lùi');
    const f2 = cuoi();
    ghi(c2.ivId, { noiDung: ND_B });
    cases.suaKetQua(P.lrTeacher, f2, { ...goc, note: 'HV nghe tên riêng tốt' });
    chan400(() => cases.suaKetQua(P.lrTeacher, f2, { ...goc, noiDung: ND_A }), 'lần ghi cũ: không đổi nội dung đợt tới', /Lần ghi cũ/);
    bang(dong('case_interventions', c2.ivId).description, ND_B, 'nội dung PA giữ');
  }));
  check('39b-4d · thẻ duyệt Đổi PA, PA khác quy chế: PA "Khác" hiện tên GV đặt, nội dung không lặp tên', () => thu(() => {
    const { caseId, ivId } = caseMotPa();
    conn.prepare("UPDATE case_interventions SET preset = 1, confirmed_at = created_at, moc_quy_che = 'next_mock' WHERE id = ?").run(ivId);
    const doiPa = { kind: 'other_proposal', ghiRoKhac: 'Học nhóm tối thứ Ba', description: 'Tập trung: nghe chép theo cặp', needsApproval: true, status: 'planned', startedDate: undefined, thayThe: true,
      doiPa: { thayPaId: ivId, lyDo: 'HV học nhóm tốt hơn', goc: { kind: 'self_study', chay: true } } };
    const moi = themPa(caseId, doiPa);
    const the = duyet.hopChoDuyet(P.admin, {}).the.find((x: any) => x.loai === 'de_xuat_pa' && x.doiTuongId === moi);
    const chu = JSON.stringify(the);
    assert(/→ Học nhóm tối thứ Ba/.test(chu) && chu.includes('“Tập trung: nghe chép theo cặp”') && /Học nhóm tối thứ Ba chạy từ ngày duyệt/.test(chu) && !chu.includes('Khác'), chu);
  }));

  // ---------------------------------------------------------------- Việc 5 · Kết thúc PA, Head duyệt
  const HEAD = P.mbManager;
  const LY_KT = 'HV đổi lịch, ngừng PA này.';
  const theKt = (ivId: number) => conn.prepare(`SELECT * FROM yeu_cau_duyet WHERE loai = 'ket_thuc_pa' AND doi_tuong_id = ? ORDER BY id`).all(ivId) as any[];
  const mocKt = (caseId: number) => (conn.prepare(`SELECT COUNT(*) n FROM case_milestones WHERE case_id = ? AND kind = 'ket_thuc_pa'`).get(caseId) as any).n as number;
  const xinKt = (ivId: number, o: any = {}) => ghi(ivId, { decision: 'xin_ket_thuc', decisionNote: LY_KT, ...o });
  const paIv = (ivId: number) => dong('case_interventions', ivId);
  /** PA theo quy chế đã xác nhận, mốc còn xa (`moc` = hôm qua thì lần ghi là lần cuối). */
  const quyChe = (o: any = {}) => {
    const x = caseMotPa({ pa: { description: ND_A, ...o.pa } });
    conn.prepare(`UPDATE case_interventions SET preset = 1, confirmed_at = ?, followup_due = ?, moc_quy_che = 'next_mock' WHERE id = ?`).run(new Date().toISOString(), o.moc ?? d.addDaysIso(demoToday(), 60), x.ivId);
    return x;
  };
  check('39b-5a · GV xin Kết thúc PA ở mọi mức: PA vẫn chạy, một thẻ chờ; Head thì khép ngay; thân cũ và người không đủ quyền bị chặn', () => thu(() => {
    for (const muc of ['partial', 'unchanged', 'worse', 'insufficient']) {
      bang(d.decisionBlockedReason(muc, 'xin_ket_thuc'), null, `${muc}: không mờ`);
      const { caseId, ivId } = caseMotPa({ pa: { description: ND_A } });
      const f = xinKt(ivId, { outcome: muc });
      bang([paIv(ivId).status, paIv(ivId).cycle_no, theKt(ivId).map((y) => [y.trang_thai, y.ly_do, JSON.parse(y.du_lieu).followupId])], ['started', 2, [['cho', LY_KT, f]]], muc);
      const ct = cases.caseDetail(P.lrTeacher, caseId).interventions.find((x: any) => x.id === ivId);
      bang([ct.theKetThuc.lyDo, ct.theKetThuc.cuaToi, d.nutDongPa(ct, { caseXong: false, coTheKetThucPa: true }).ketThuc], [LY_KT, true, false], 'thẻ PA');
    }
    const { ivId } = caseMotPa({ pa: { description: ND_A } });
    chan400(() => xinKt(ivId, { decisionNote: 'ngắn qu' }), 'lý do 7 ký tự');
    chan400(() => ghi(ivId, { decision: 'end', outcome: 'improved', decisionNote: LY_KT }), 'thân cũ decision end', /Head duyệt/);
    chan400(() => ghi(ivId, { decision: undefined, mode: 'end', nextStep: 'complete', outcome: 'improved' }), 'thân cũ mode end', /Head duyệt/);
    bang([paIv(ivId).status, paIv(ivId).cycle_no, theKt(ivId).length], ['started', 1, 0], 'bị chặn: PA không đổi');
    const q = quyChe();
    chan400(() => ghi(q.ivId, { decision: 'replace', decisionNote: LY_KT, newPlan: { kind: 'tutor', description: 'Học Tutor hai buổi' } }), 'GV thay PA quy chế');
    ghi(q.ivId, { decision: 'adjust', decisionNote: 'đổi cách học', adjust: { description: ND_B } });
    bang(paIv(q.ivId).description, ND_B, 'PA quy chế: thân cũ adjust vẫn lưu');
    const mp = caseMotPa({ pa: { description: ND_A } });
    conn.prepare("UPDATE case_interventions SET kind = 'bo_tro_mien_phi' WHERE id = ?").run(mp.ivId);
    for (const preset of [true, false]) assert(d.nutDongPa({ id: 1, kind: 'bo_tro_mien_phi', status: 'started', confirmedAt: '2026-01-01', preset, ghiDuoc: true } as any, { caseXong: false }).ketThuc, `Bổ trợ miễn phí có nút kết thúc ở thẻ PA, preset ${preset}`);
    chan400(() => xinKt(mp.ivId), 'Bổ trợ miễn phí', /Kết thúc sớm/);
    for (const x of [caseMotPa({ pa: { description: ND_A } }), quyChe()]) {
      const f = xinKt(x.ivId, { p: HEAD, outcome: 'worse' });
      bang([paIv(x.ivId).status, theKt(x.ivId).length, dong('case_followups', f).next_step], ['completed', 0, 'complete'], 'Head khép ngay');
    }
  }));
  check('39b-5b · thẻ Kết thúc PA: duyệt, huỷ quyết định, từ chối, quá hạn, rút', () => thu(() => {
    const moi = (o: any = {}) => { const x = caseMotPa({ pa: { description: ND_A } }); xinKt(x.ivId, { outcome: 'insufficient', ...o }); return { ...x, the: theKt(x.ivId)[0].id as number }; };
    const tt = (x: any) => [paIv(x.ivId).status, dong('yeu_cau_duyet', x.the).trang_thai];
    const a = moi();
    const the = duyet.hopChoDuyet(HEAD, {}).the.find((y: any) => y.id === a.the);
    assert(/^Kết thúc PA/.test(the.tieuDe) && JSON.stringify(the).includes(LY_KT) && JSON.stringify(the).includes('PA dừng từ ngày duyệt, Case còn mở') && JSON.stringify(the).includes('HV nghe số đúng nhiều hơn'), `thẻ: ${JSON.stringify(the)}`);
    bang(loiCua(() => duyet.duyetYeuCau(P.cpManager, a.the))?.status, 403, 'Head chi nhánh khác');
    bang(loiCua(() => duyet.duyetYeuCau(P.lrTeacher, a.the))?.status, 403, 'GV tự duyệt');
    const kq = duyet.duyetYeuCau(HEAD, a.the);
    bang([...tt(a), paIv(a.ivId).closed_reason, paIv(a.ivId).completed_date, mocKt(a.caseId), kq.coTheHuy], ['completed', 'duyet', 'ket_thuc_som', demoToday(), 1, true], 'duyệt');
    duyet.huyQuyetDinh(HEAD, a.the);
    bang([...tt(a), mocKt(a.caseId)], ['started', 'cho', 0], 'huỷ quyết định');
    const b = moi();
    duyet.tuChoiYeuCau(HEAD, b.the, 'Chạy thêm một kỳ nữa');
    const tin = conn.prepare("SELECT title FROM notifications WHERE user_id = ? AND entity_type = 'yeu_cau_duyet' AND entity_id = ?").all(P.lrTeacher.userId, b.the) as any[];
    assert(tt(b).join() === 'started,tu_choi' && tin.some((x) => x.title.includes('Chạy thêm một kỳ nữa')), `từ chối: ${tt(b)} ${JSON.stringify(tin)}`);
    const c = moi();
    conn.prepare("UPDATE yeu_cau_duyet SET han_duyet = NULL WHERE trang_thai = 'cho' AND id != ?").run(c.the);
    conn.prepare('UPDATE yeu_cau_duyet SET han_duyet = ? WHERE id = ?').run(d.addDaysIso(demoToday(), -1), c.the);
    conn.prepare("UPDATE moc_he_thong SET luc = NULL WHERE khoa = 'quet:yeu-cau'").run();
    xoaNho(); duyet.quetYeuCau(); xoaNho();
    bang([...tt(c), dong('yeu_cau_duyet', c.the).tra_loi, mocKt(c.caseId)], ['completed', 'duyet', d.LY_DO_TU_DUYET, 1], 'quá hạn');
    const e = moi();
    duyet.rutYeuCau(P.lrTeacher, e.the);
    bang(tt(e), ['started', 'tu_dong'], 'rút');
    duyet.boRutYeuCau(P.lrTeacher, e.the);
    bang(tt(e), ['started', 'cho'], 'hoàn tác rút');
    const g = moi();
    duyet.duyetYeuCau(HEAD, g.the);
    cases.closeCaseOutcome(HEAD, g.caseId, { outcome: 'improved', note: 'HV theo kịp lớp rồi' });
    const l = loiCua(() => duyet.huyQuyetDinh(HEAD, g.the));
    assert(l?.status === 409 && /Mở lại Case/.test(l.message) && paIv(g.ivId).status === 'completed', `Case đã hoàn thành: ${l?.message}`);
  }));
  check('39b-5c · thẻ Kết thúc PA đang chờ: Thay PA đóng thẻ ngay, bỏ Thay thì thẻ chờ lại; hoàn tác và sửa lần ghi đi cùng thẻ', () => thu(() => {
    const { ivId } = caseMotPa({ pa: { description: ND_A } });
    xinKt(ivId);
    const f2 = ghi(ivId, { decision: 'replace', decisionNote: 'đổi sang Tutor', newPlan: { kind: 'tutor', description: 'Học Tutor hai buổi mỗi tuần' } });
    const the = theKt(ivId)[0].id;
    bang([theKt(ivId)[0].trang_thai, paIv(ivId).closed_reason], ['tu_dong', 'superseded'], 'Thay PA');
    chan400(() => duyet.duyetYeuCau(HEAD, the), 'duyệt thẻ đã đóng');
    bang(paIv(ivId).closed_reason, 'superseded', 'PA không đổi');
    cases.hoanTacKetQua(P.lrTeacher, f2);
    bang([theKt(ivId)[0].trang_thai, paIv(ivId).status], ['cho', 'started'], 'hoàn tác Thay PA');
    const b = caseMotPa({ pa: { description: ND_A } });
    const f = xinKt(b.ivId);
    cases.suaKetQua(P.lrTeacher, f, { decision: 'xin_ket_thuc', outcome: 'partial', note: 'HV nghe số đúng nhiều hơn', decisionNote: 'HV xin dừng vì trùng lịch thi' });
    bang([theKt(b.ivId).map((y) => [y.trang_thai, y.ly_do]), f], [[['cho', 'HV xin dừng vì trùng lịch thi']], (conn.prepare('SELECT MAX(id) id FROM case_followups WHERE intervention_id = ?').get(b.ivId) as any).id], 'sửa lý do');
    cases.suaKetQua(HEAD, f, { decision: 'xin_ket_thuc', outcome: 'worse', note: 'HV nghe số đúng nhiều hơn', decisionNote: 'HV xin dừng vì trùng lịch thi' });
    const f3 = (conn.prepare('SELECT MAX(id) id FROM case_followups WHERE intervention_id = ?').get(b.ivId) as any).id as number;
    bang([paIv(b.ivId).status, theKt(b.ivId).map((y) => [y.trang_thai, JSON.parse(y.du_lieu).followupId])], ['started', [['cho', f3]]], 'Head sửa Tiến triển hộ: chưa duyệt gì');
    cases.suaKetQua(P.lrTeacher, f3, { decision: 'keep', outcome: 'worse', note: 'HV nghe số đúng nhiều hơn' });
    bang([paIv(b.ivId).status, theKt(b.ivId).map((y) => y.trang_thai)], ['started', ['tu_dong']], 'sửa về Tiếp tục');
    const c = caseMotPa({ pa: { description: ND_A } });
    const fc = xinKt(c.ivId);
    cases.hoanTacKetQua(P.lrTeacher, fc);
    bang([paIv(c.ivId).cycle_no, theKt(c.ivId).map((y) => y.trang_thai)], [1, ['tu_dong']], 'hoàn tác khi còn chờ');
    const e = caseMotPa({ pa: { description: ND_A } });
    const fe = xinKt(e.ivId);
    duyet.duyetYeuCau(HEAD, theKt(e.ivId)[0].id);
    chan400(() => cases.hoanTacKetQua(P.lrTeacher, fe), 'Head đã duyệt', /Huỷ quyết định/);
    chan400(() => { const g = caseMotPa({ pa: { description: ND_A } }); cases.xoaKetQuaPa(P.lrTeacher, xinKt(g.ivId)); }, 'xoá kết quả đang chờ Head');
  }));
  check('39b-5d · Kết thúc sớm ở thẻ PA quy chế: GV phụ trách, GVCN gửi Head; Head khép ngay; duyệt thì thẻ đổi PA đóng theo, huỷ trả đủ', () => thu(() => {
    const chuNhiem = P.coreTeacher;
    const q = quyChe();
    cases.ketThucPaQuyChe(chuNhiem, q.ivId, { lyDo: LY_KT });
    bang([paIv(q.ivId).status, theKt(q.ivId).map((y) => [y.trang_thai, JSON.parse(y.du_lieu ?? '{}').followupId ?? null]), mocKt(q.caseId)], ['started', [['cho', null]], 0], 'GVCN');
    cases.ketThucPaQuyChe(P.lrTeacher, q.ivId, { lyDo: 'HV nghỉ dài ngày' });
    assert(theKt(q.ivId).length === 1 && /Bổ sung/.test(theKt(q.ivId)[0].ly_do), `gửi lần hai: ${JSON.stringify(theKt(q.ivId))}`);
    const q2 = quyChe();
    const ngoai = [P.sTeacher, P.w1Teacher, P.w2Teacher].find((x: any) => ![chuNhiem.userId, P.lrTeacher.userId].includes(x.userId))!;
    bang([loiCua(() => cases.ketThucPaQuyChe(ngoai, q2.ivId, { lyDo: LY_KT }))?.status, theKt(q2.ivId).length], [403, 0], 'GV ngoài PA');
    chan400(() => cases.ketThucPaQuyChe(P.lrTeacher, q2.ivId, { lyDo: 'ngắn' }), 'lý do ngắn');
    cases.ketThucPaQuyChe(P.lrTeacher, q2.ivId, { lyDo: LY_KT });
    cases.ketThucPaQuyChe(HEAD, q2.ivId, { lyDo: LY_KT });
    bang([paIv(q2.ivId).closed_reason, theKt(q2.ivId).map((y) => y.trang_thai)], ['ket_thuc_som', ['tu_dong']], 'Head khép ngay, thẻ chờ đóng');
    cases.hoanTacKetThucPa(HEAD, q2.ivId);
    bang([paIv(q2.ivId).status, theKt(q2.ivId).map((y) => y.trang_thai)], ['started', ['cho']], 'Mở lại PA');
    const q3 = quyChe();
    doiPa.deXuatDoiPa(P.lrTeacher, q3.ivId, { kind: 'teaching_adjust', description: '3 bài Listening mỗi tuần trên lớp', performerSelf: true, lyDo: 'HV cần người kèm sát hơn' });
    const doi = conn.prepare(`SELECT * FROM yeu_cau_duyet WHERE loai = 'de_xuat_pa' AND json_extract(du_lieu, '$.thayPaId') = ?`).get(q3.ivId) as any;
    cases.ketThucPaQuyChe(P.lrTeacher, q3.ivId, { lyDo: LY_KT });
    const the = theKt(q3.ivId)[0].id;
    const truoc = anhMoi(q3.caseId);
    duyet.duyetYeuCau(HEAD, the);
    bang([dong('yeu_cau_duyet', doi.id).trang_thai, paIv(doi.doi_tuong_id).status, paIv(q3.ivId).status], ['tu_dong', 'cancelled', 'completed'], 'duyệt kết thúc');
    duyet.huyQuyetDinh(HEAD, the);
    const nay = anhMoi(q3.caseId);
    bang(Object.keys(truoc).filter((k) => truoc[k] !== nay[k]), [], 'huỷ quyết định: mọi bảng');
  }));

  // ---------------------------------------------------------------- Việc 6 · kết quả cuối trong một lần lưu
  /** PA quy chế đã tới mốc: lần ghi kế là lần cuối. */
  const toiMoc = (o: any = {}) => { const x = quyChe({ ...o, moc: d.addDaysIso(demoToday(), -1) }); conn.prepare("UPDATE case_interventions SET moc_quy_che = 'one_month', confirmed_by = ? WHERE id = ?").run(P.lrTeacher.userId, x.ivId); return x; };
  const cuoi = (ivId: number, c: any, o: any = {}) => ghi(ivId, { decision: undefined, outcome: 'improved', cuoi: c, ...o });
  const caseGoc = (id: number) => dong('sos_cases', id);
  const paCua = (caseId: number) => (conn.prepare('SELECT * FROM case_interventions WHERE case_id = ? ORDER BY id').all(caseId) as any[]);
  const soF = () => (conn.prepare('SELECT COUNT(*) n FROM case_followups').get() as any).n as number;
  const suaCuoi = (f: number, c: any, o: any = {}, p: any = P.lrTeacher) => {
    const iv = dong('case_followups', f).intervention_id;
    cases.suaKetQua(p, f, { outcome: 'improved', note: 'HV nghe số đúng nhiều hơn', cuoi: c, ...o });
    return (conn.prepare('SELECT MAX(id) id FROM case_followups WHERE intervention_id = ?').get(iv) as any).id as number;
  };
  /** Ảnh Case trước / sau, bỏ cột máy đổi và nháp (hoàn tác trả chữ thành nháp). */
  const anhCase = (caseId: number) => JSON.stringify(['sos_cases', 'case_issues', 'case_interventions'].map((b) => (conn.prepare(`SELECT * FROM ${b} WHERE ${b === 'sos_cases' ? 'id' : 'case_id'} = ? ORDER BY id`).all(caseId) as any[])
    .map((r) => ({ ...r, updated_at: null, nhap_ket_qua: null }))));
  const MT_MOI = 'Nghe được số, còn sót tên riêng ở Section 2.';
  const TUTOR = { kind: 'tutor', description: 'Học Tutor hai buổi mỗi tuần' };
  const theoDoi = (o: any = {}) => ({ ket: 'theo_doi', moTa: MT_MOI, paMoi: TUTOR, ...o });

  check('39b-6a · lần cuối Kết thúc Case trong một lần lưu: mức theo Tiến triển, quyền, sửa Tiến triển không hỏi mở lại, hoàn tác một lần', () => thu(() => {
    const { caseId, ivId } = toiMoc();
    const n = soF();
    cases.canCloseCase(P.sTeacher, cases.loadCase(caseId));
    chan400(() => ghi(caseMotPa({ pa: { description: ND_A } }).ivId, { cuoi: { ket: 'ket_thuc' } }), 'PA chưa tới lần cuối');
    chan400(() => cuoi(ivId, { ket: 'xong' }), 'lựa chọn lạ');
    chan400(() => cuoi(ivId, { ket: 'ket_thuc' }, { outcome: 'insufficient', decisionNote: 'HV nghỉ hai tuần' }), 'Chưa đủ dữ liệu không kèm mức');
    bang([soF(), paIv(ivId).status, caseGoc(caseId).status !== 'done'], [n, 'started', true], 'bị chặn: không ghi dòng nào');
    const f = cuoi(ivId, { ket: 'ket_thuc' });
    bang([caseGoc(caseId).status, caseGoc(caseId).outcome, caseGoc(caseId).outcome_note, paIv(ivId).closed_reason], ['done', 'much_better', 'HV nghe số đúng nhiều hơn', 'het_moc'], 'kết thúc');
    bang(cases.moSuaKetQua(P.lrTeacher, f).giaTri.cuoi, { ket: 'ket_thuc', muc: 'much_better' }, 'điền sẵn');
    const f2 = suaCuoi(f, { ket: 'ket_thuc' }, { outcome: 'partial' });
    bang([caseGoc(caseId).status, caseGoc(caseId).outcome], ['done', 'improved'], 'sửa Tiến triển');
    cases.hoanTacKetQua(P.lrTeacher, f2);
    bang([caseGoc(caseId).status !== 'done', paIv(ivId).status, (conn.prepare("SELECT COUNT(*) n FROM case_milestones WHERE case_id = ? AND kind IN ('closed', 'reopened')").get(caseId) as any).n], [true, 'started', 0], 'hoàn tác');
    const b = toiMoc();
    cuoi(b.ivId, { ket: 'ket_thuc', muc: 'unchanged' }, { outcome: 'insufficient', decisionNote: 'HV nghỉ hai tuần' });
    bang([caseGoc(b.caseId).status, caseGoc(b.caseId).outcome], ['done', 'unchanged'], 'Chưa đủ dữ liệu kèm mức');
  }));
  check('39b-6d · đã qua mốc mà lùi Ngày ghi về đúng mốc: vẫn là lần cuối, Kết thúc Case lưu và sửa được', () => thu(() => {
    const { caseId, ivId } = toiMoc(), moc = paIv(ivId).followup_due;
    conn.prepare('UPDATE case_interventions SET action_due = followup_due WHERE id = ?').run(ivId);
    const f = cuoi(ivId, { ket: 'ket_thuc' }, { observedOn: moc });
    bang([caseGoc(caseId).status, paIv(ivId).status, paIv(ivId).completed_date], ['done', 'completed', moc], 'lưu');
    suaCuoi(f, { ket: 'ket_thuc' }, { outcome: 'partial', observedOn: moc });
    bang([caseGoc(caseId).status, caseGoc(caseId).outcome], ['done', 'improved'], 'sửa');
  }));
  check('39b-6a · người ghi được kết quả mà không kết thúc được Case: 403, không ghi dòng nào', () => thu(() => {
    const { caseId, ivId } = toiMoc();
    const nguoi = [P.coreTeacher, P.sTeacher, P.w1Teacher, P.w2Teacher].find((x: any) => !cases.canCloseCase(x, cases.loadCase(caseId)));
    assert(nguoi, 'tiền đề: có GV không kết thúc được Case Listening');
    const n = soF(), truoc = anhCase(caseId);
    bang(loiCua(() => cuoi(ivId, { ket: 'ket_thuc' }, { p: nguoi }))?.status, 403, 'mã lỗi');
    bang([soF(), anhCase(caseId) === truoc], [n, true], 'không đổi gì');
  }));
  check('39b-6b · lần cuối Tiếp tục theo dõi bằng PA khác loại: mô tả mới, PA cũ hết mốc, một PA chạy; mô tả trống 400, Case vừa đổi 409; hoàn tác trả đủ', () => thu(() => {
    const { caseId, ivId } = toiMoc();
    const truoc = anhCase(caseId), n = soF();
    chan400(() => cuoi(ivId, theoDoi({ moTa: d.dienMau('', MT) })), 'mô tả chỉ có nhãn');
    chan400(() => cuoi(ivId, theoDoi({ paMoi: null })), 'chưa chọn PA');
    bang(loiCua(() => cuoi(ivId, theoDoi({ luc: '2020-01-01T00:00:00.000Z' })))?.status, 409, 'Case vừa đổi');
    bang([soF(), anhCase(caseId) === truoc], [n, true], 'bị chặn: không đổi gì');
    const f = cuoi(ivId, theoDoi({ luc: caseGoc(caseId).updated_at }));
    const ds = paCua(caseId);
    bang([caseGoc(caseId).summary, caseGoc(caseId).status !== 'done', ds.map((x) => [x.kind, x.status, x.closed_reason])],
      [MT_MOI, true, [['self_study', 'completed', 'het_moc'], ['tutor', 'started', null]]], 'theo dõi tiếp');
    const g = cases.moSuaKetQua(P.lrTeacher, f).giaTri.cuoi;
    bang([g.ket, g.moTa, g.paMoi.kind, g.paMoi.description], ['theo_doi', MT_MOI, 'tutor', TUTOR.description], 'điền sẵn');
    cases.hoanTacKetQua(P.lrTeacher, f);
    bang(anhCase(caseId), truoc, 'hoàn tác');
    const k = toiMoc();
    cuoi(k.ivId, theoDoi({ paMoi: { kind: 'other_proposal', ghiRoKhac: 'Gặp tâm lý', description: 'Gặp chuyên viên hai buổi' } }));
    bang(paCua(k.caseId).map((x) => [x.status, x.approval_state]), [['completed', null], ['planned', 'pending']], 'Khác: chờ Head');
  }));
  check('39b-6c · Tiếp tục theo dõi cùng loại: PA chạy tiếp, mốc mới, nội dung mới; Xoá kết quả trả mốc cũ; Case còn PA khác thì không hỏi kết thúc', () => thu(() => {
    const { caseId, ivId } = toiMoc();
    const truoc = anhCase(caseId), moc = paIv(ivId).followup_due;
    const cungLoai = theoDoi({ paMoi: { kind: 'self_study', description: ND_B } });
    const f = cuoi(ivId, cungLoai);
    const nay = paIv(ivId);
    bang([paCua(caseId).length, nay.status, nay.cycle_no, nay.description, nay.followup_due > moc, revCua(ivId).filter((r: any) => r.source === 'tiep_tuc').length], [1, 'started', 2, ND_B, true, 1], 'chạy tiếp');
    bang([dong('case_followups', f).next_step, cases.moSuaKetQua(P.lrTeacher, f).giaTri.cuoi.paMoi.description, cases.moSuaKetQua(P.lrTeacher, f).pa.lanCuoi], ['continue', ND_B, true], 'điền sẵn');
    cases.hoanTacKetQua(P.lrTeacher, f);
    bang(anhCase(caseId), truoc, 'hoàn tác');
    const f2 = cuoi(ivId, cungLoai);
    const r = cases.xoaKetQuaPa(HEAD, f2);
    bang([paIv(ivId).followup_due, paIv(ivId).description, paIv(ivId).cycle_no, caseGoc(caseId).summary], [moc, ND_A, 1, MT_MOI], 'xoá: mốc, nội dung về cũ, mô tả giữ');
    assert(r.thungRacId, 'vào Thùng rác');
    const g = toiMoc();
    const ct = cases.caseDetail(P.lrTeacher, g.caseId);
    themPa(g.caseId, TUTOR);
    bang([d.paCuoiHoanThanh(ct, g.ivId), d.paCuoiHoanThanh(cases.caseDetail(P.lrTeacher, g.caseId), g.ivId)], [true, false], 'còn PA khác');
    conn.prepare("UPDATE case_interventions SET moc_quy_che = 'dat_ky_vong' WHERE id = ?").run(ivId);
    conn.prepare("INSERT INTO sos_case_history (case_id, field, old_value, new_value, created_at) VALUES (?, 'pa_moc', 'one_month', 'dat_ky_vong', ?)").run(caseId, new Date().toISOString());
    cuoi(ivId, cungLoai);
    bang([paIv(ivId).moc_quy_che, paIv(ivId).followup_due > moc], ['one_month', true], 'kỹ năng đã đạt: về mốc quy chế trước đó');
  }));
  check('39b-6d · sửa lựa chọn lần cuối hai chiều; PA mới đã có kết quả thì chỉ sửa chữ; Head xoá lần ghi Thay PA rồi khôi phục', () => thu(() => {
    const { caseId, ivId } = toiMoc();
    const f = suaCuoi(cuoi(ivId, { ket: 'ket_thuc' }), theoDoi());
    bang([caseGoc(caseId).status !== 'done', caseGoc(caseId).summary, paCua(caseId).filter((x) => x.status === 'started').map((x) => x.kind)], [true, MT_MOI, ['tutor']], 'sang Tiếp tục theo dõi');
    const f2 = suaCuoi(f, { ket: 'ket_thuc' });
    bang([caseGoc(caseId).status, paCua(caseId).map((x) => x.kind)], ['done', ['self_study']], 'về Kết thúc Case');
    const f3 = suaCuoi(f2, theoDoi());
    const chu = suaCuoi(f3, theoDoi(), { note: 'HV nghe tên riêng đúng nhiều hơn' });
    bang([chu, dong('case_followups', chu).note], [f3, 'HV nghe tên riêng đúng nhiều hơn'], 'chỉ sửa chữ: giữ lần ghi');
    const pm = paCua(caseId).find((x) => x.kind === 'tutor')!.id;
    ghi(pm, { note: 'HV học Tutor buổi đầu tốt', soBuoi: 0 });
    chan400(() => suaCuoi(f3, { ket: 'ket_thuc' }), 'PA mới đã có kết quả', /chỉ sửa được chữ/);
    chan400(() => cases.xoaKetQuaPa(HEAD, f3), 'xoá khi PA mới đã có kết quả');
    bang(suaCuoi(f3, undefined, { note: 'HV nghe tên riêng rất tốt' }), f3, 'sửa Nhận xét vẫn lưu');
    for (const x of [caseMotPa({ pa: { description: ND_A } }), toiMoc()]) {
      const lanCuoi = dong('case_interventions', x.ivId).preset === 1;
      const g = lanCuoi ? cuoi(x.ivId, theoDoi()) : ghi(x.ivId, { decision: 'replace', decisionNote: 'đổi sang Tutor', newPlan: TUTOR });
      const anh = anhMoi(x.caseId);
      const rac = cases.xoaKetQuaPa(HEAD, g);
      bang([paCua(x.caseId).map((y) => [y.kind, y.status])], [[['self_study', 'started']]], 'xoá: PA mới rời Case, PA cũ chạy');
      khoiPhuc.khoiPhucRac(HEAD, rac.thungRacId);
      const nay = anhMoi(x.caseId);
      bang(Object.keys(anh).filter((k) => k !== 'thung_rac' && anh[k] !== nay[k]), [], `khôi phục, lần cuối ${lanCuoi}`);
    }
  }));

  // ---------------------------------------------------------------- Việc 7 · hoàn tác lần sửa
  const suaPa = (ivId: number, o: any, p: any = P.lrTeacher) => cases.suaKetQua(p, (conn.prepare('SELECT MAX(id) id FROM case_followups WHERE intervention_id = ?').get(ivId) as any).id,
    { decision: 'keep', outcome: 'partial', note: 'HV nghe số đúng nhiều hơn', ...o });
  const THAY = { decision: 'replace', decisionNote: 'đổi sang Tutor', newPlan: TUTOR };
  check('39b-7c · bấm Lưu khi sửa mà không đổi gì rồi Hoàn tác: lần sửa trước đó còn nguyên', () => thu(() => {
    const { ivId } = caseMotPa({ pa: { description: ND_A } });
    const f = ghi(ivId, {}), sua = (note: string) => cases.suaKetQua(P.lrTeacher, f, { decision: 'keep', outcome: dong('case_followups', f).outcome, note });
    sua('HV nghe tên riêng tốt hơn');
    sua('HV nghe tên riêng tốt hơn');
    cases.hoanTacSuaKetQua(P.lrTeacher, ivId);
    bang(dong('case_followups', f).note, 'HV nghe tên riêng tốt hơn', 'nhận xét');
  }));
  check('39b-5e · thẻ Kết thúc PA gửi trước: hoàn tác lần ghi nối vào nó thì thẻ chờ như cũ; xoá kết quả đã khép PA thì thẻ chờ lại, khôi phục thì đóng lại', () => thu(() => {
    const q = quyChe();
    cases.ketThucPaQuyChe(P.coreTeacher, q.ivId, { lyDo: LY_KT });
    const the = () => theKt(q.ivId).map((y) => [y.trang_thai, y.ly_do, y.nguoi_xin, JSON.parse(y.du_lieu ?? '{}').followupId ?? null]);
    const truoc = the();
    cases.hoanTacKetQua(P.lrTeacher, xinKt(q.ivId, { decisionNote: 'HV nghỉ dài ngày' }));
    bang(the(), truoc, 'hoàn tác');
    const b = caseMotPa({ pa: { description: ND_A } });
    xinKt(b.ivId);
    conn.prepare("UPDATE yeu_cau_duyet SET du_lieu = '{}' WHERE id = ?").run(theKt(b.ivId)[0].id);
    const f = ghi(b.ivId, { decision: 'replace', decisionNote: 'đổi sang Tutor', newPlan: { kind: 'tutor', description: 'Học Tutor hai buổi mỗi tuần' } });
    const chuong = () => (conn.prepare('SELECT COUNT(*) n FROM notifications WHERE dedup_key = ?').get(`duyet_ket_qua:${theKt(b.ivId)[0].id}`) as any).n;
    const dong0 = [theKt(b.ivId)[0].trang_thai, chuong()];
    const r = cases.xoaKetQuaPa(HEAD, f);
    bang([paIv(b.ivId).status, theKt(b.ivId)[0].trang_thai, chuong()], ['started', 'cho', 0], 'xoá');
    khoiPhuc.khoiPhucRac(HEAD, r.thungRacId);
    bang([paIv(b.ivId).status, theKt(b.ivId)[0].trang_thai, chuong()], ['completed', ...dong0], 'khôi phục');
  }));
  check('39b-7a · sửa kết quả PA kiểu nào cũng hoàn tác được: mọi bảng về như trước lần sửa', () => {
    const NHO = { decision: 'ask_manager', decisionNote: 'Nhờ Head gọi phụ huynh giúp' };
    const KT = { decision: 'xin_ket_thuc', decisionNote: 'HV xin dừng tự học hẳn' };
    const thuong: [string, any, any][] = [['sửa chữ', {}, { note: 'HV nghe tên riêng tốt hơn' }], ['đổi nội dung đợt tới', { noiDung: ND_B }, { noiDung: ND_A }], ['Tiếp tục sang Thay PA', {}, THAY], ['Thay PA sang Tiếp tục', THAY, {}],
      ['Tiếp tục sang Xin hỗ trợ', {}, NHO], ['Xin hỗ trợ sang Tiếp tục', NHO, {}], ['Tiếp tục sang Kết thúc PA', {}, KT], ['Kết thúc PA sang Thay PA', KT, THAY]];
    const cuoiSua: [string, any, any][] = [['Kết thúc Case sang Tiếp tục theo dõi', { ket: 'ket_thuc' }, theoDoi()], ['Tiếp tục theo dõi sang Kết thúc Case', theoDoi(), { ket: 'ket_thuc' }],
      ['theo dõi cùng loại sang khác loại', theoDoi({ paMoi: { kind: 'self_study', description: ND_B } }), theoDoi()]];
    const mot = (ten: string, moc: boolean, dau: any, sau: any) => thu(() => {
      const { caseId, ivId } = moc ? toiMoc() : caseMotPa({ pa: { description: ND_A } });
      ghi(ivId, dau);
      const pm = paIv(ivId).superseded_by;
      if (pm) conn.prepare("INSERT INTO attachments (owner_type, owner_id, kind, url, display_name, uploaded_by, created_at) VALUES ('case_intervention', ?, 'file', 'thu-39b7', 'de.pdf', ?, ?)").run(pm, P.lrTeacher.userId, new Date().toISOString());
      const truoc = anhMoi(caseId), khac = (a: any) => Object.keys(truoc).filter((k) => truoc[k] !== a[k]);
      suaPa(ivId, sau);
      assert(khac(anhMoi(caseId)).length > 0, `${ten}: tiền đề, lần sửa có đổi`);
      cases.hoanTacSuaKetQua(P.lrTeacher, ivId);
      bang(khac(anhMoi(caseId)), [], ten);
      return { caseId, ivId };
    });
    for (const [ten, a, b] of thuong) mot(ten, false, a, b);
    for (const [ten, a, b] of cuoiSua) mot(ten, true, { decision: undefined, outcome: 'improved', cuoi: a }, { decision: undefined, outcome: 'improved', cuoi: b });
    thu(() => {
      const { caseId, ivId } = toiMoc(), goc = anhCase(caseId);
      const f = cuoi(ivId, { ket: 'ket_thuc' });
      suaPa(ivId, { decision: undefined, outcome: 'improved', cuoi: theoDoi() });
      cases.hoanTacSuaKetQua(P.lrTeacher, ivId);
      bang(cases.moSuaKetQua(P.lrTeacher, f).giaTri.cuoi, { ket: 'ket_thuc', muc: 'much_better' }, 'lần ghi gốc còn nguyên bản đi kèm');
      cases.hoanTacKetQua(P.lrTeacher, f);
      bang(anhCase(caseId), goc, 'rồi hoàn tác luôn lần ghi gốc');
    });
  });
  check('39b-7b · hoàn tác lần sửa: người khác 403, quá hạn 409, lần hai 409, đã ghi kỳ sau 409; bị chặn thì không dòng nào đổi', () => thu(() => {
    const { caseId, ivId } = caseMotPa({ pa: { description: ND_A } });
    const lui = (p: any = P.lrTeacher) => loiCua(() => cases.hoanTacSuaKetQua(p, ivId))?.status;
    ghi(ivId);
    bang(lui(), 409, 'chưa sửa lần nào');
    suaPa(ivId, THAY);
    const anh = anhMoi(caseId);
    bang([lui(HEAD), loiCua(() => cases.hoanTacSuaKetQua(P.lrTeacher, 99_999_999))?.status], [403, 404], 'người khác, PA lạ');
    conn.prepare("UPDATE ghi_dao SET luc = '2020-01-01T00:00:00.000Z' WHERE loai = 'sua_ket_qua'").run();
    bang(lui(), 409, 'quá hạn');
    conn.prepare("UPDATE ghi_dao SET luc = ? WHERE loai = 'sua_ket_qua'").run(new Date().toISOString());
    const nay = anhMoi(caseId);
    bang(Object.keys(anh).filter((k) => anh[k] !== nay[k]), [], 'bị chặn: không đổi gì');
    bang([lui(), lui()], [undefined, 409], 'lần hai');
    suaPa(ivId, { outcome: 'unchanged' });
    suaPa(ivId, { outcome: 'improved' });
    bang([lui(), lui()], [undefined, 409], 'bấm hai lần không lùi thêm lần sửa trước');
    suaPa(ivId, { outcome: 'worse' });
    ghi(ivId, { note: 'HV giữ được nhịp học' });
    const sau = anhMoi(caseId);
    bang(lui(), 409, 'đã ghi kỳ sau');
    const het = anhMoi(caseId);
    bang(Object.keys(sau).filter((k) => sau[k] !== het[k]), [], 'đã ghi kỳ sau: không đổi gì');
  }));

  // ---------------------------------------------------------------- Rà độc lập lúc ghép (26/12)
  const cuoiF = (ivId: number) => (conn.prepare('SELECT MAX(id) id FROM case_followups WHERE intervention_id = ?').get(ivId) as any).id as number;
  const quetThe = () => { conn.prepare("UPDATE moc_he_thong SET luc = NULL WHERE khoa = 'quet:yeu-cau'").run(); xoaNho(); duyet.quetYeuCau(); xoaNho(); };
  const quaHanThe = (id: number) => conn.prepare('UPDATE yeu_cau_duyet SET han_duyet = ? WHERE id = ?').run(d.addDaysIso(demoToday(), -1), id);
  const DOI_PA = { kind: 'teaching_adjust', description: '3 bài Listening mỗi tuần trên lớp', performerSelf: true, lyDo: 'HV cần người kèm sát hơn' };
  check('39b-11a · sửa lần ghi không vượt được bước Head duyệt: gửi kèm cờ kết thúc sớm thì 400, trừ lần ghi vốn đã khép PA kiểu đó', () => thu(() => {
    const { caseId, ivId } = caseMotPa({ pa: { description: ND_A } });
    const f = ghi(ivId), than = { decision: 'keep', outcome: 'worse', note: 'HV nghe số đúng nhiều hơn', decisionNote: LY_KT, ketThucVang: true };
    chan400(() => cases.suaKetQua(P.lrTeacher, f, than), 'cờ kết thúc sớm', /Kết thúc sớm/);
    chan400(() => cases.suaKetQua(P.lrTeacher, f, { ...than, cuoi: { ket: 'ket_thuc' } }), 'kèm Kết thúc Case', /Kết thúc sớm/);
    bang([paIv(ivId).status, theKt(ivId).length, caseGoc(caseId).status !== 'done'], ['started', 0, true], 'PA, Case không đổi');
    conn.prepare("UPDATE case_followups SET next_step = 'complete' WHERE id = ?").run(f);
    conn.prepare("UPDATE case_interventions SET status = 'completed', closed_reason = 'ket_thuc_som', completed_date = ? WHERE id = ?").run(demoToday(), ivId);
    cases.suaKetQua(P.lrTeacher, f, { ...than, outcome: 'improved' });
    bang([paIv(ivId).status, paIv(ivId).closed_reason], ['completed', 'ket_thuc_som'], 'lần ghi cũ đã khép sớm: vẫn sửa được');
  }));
  check('39b-11b · thẻ chờ Head sống lại mà hạn cũ đã qua: có hạn mới, lượt quét sau không tự duyệt', () => {
    const THAY_PA = { decision: 'replace', decisionNote: 'đổi sang Tutor', newPlan: { kind: 'tutor', description: 'Học Tutor hai buổi mỗi tuần' } };
    const duong: [string, (x: any) => number][] = [
      ['Head Kết thúc sớm rồi Mở lại PA', (x) => { cases.ketThucPaQuyChe(P.lrTeacher, x.ivId, { lyDo: LY_KT }); const the = theKt(x.ivId)[0].id; quaHanThe(the); cases.ketThucPaQuyChe(HEAD, x.ivId, { lyDo: LY_KT }); cases.hoanTacKetThucPa(HEAD, x.ivId); return the; }],
      ['Thay PA rồi Hoàn tác', (x) => { xinKt(x.ivId); const the = theKt(x.ivId)[0].id; quaHanThe(the); const f = ghi(x.ivId, THAY_PA); cases.hoanTacKetQua(P.lrTeacher, f); return the; }],
      ['Thay PA rồi Head xoá kết quả', (x) => { xinKt(x.ivId); const the = theKt(x.ivId)[0].id; quaHanThe(the); const f = ghi(x.ivId, { ...THAY_PA, p: HEAD }); cases.xoaKetQuaPa(HEAD, f); return the; }],
      ['Head duyệt rồi huỷ quyết định, có thẻ đổi PA', (x) => { doiPa.deXuatDoiPa(P.lrTeacher, x.ivId, DOI_PA); cases.ketThucPaQuyChe(P.lrTeacher, x.ivId, { lyDo: LY_KT });
        const doi = (conn.prepare(`SELECT id FROM yeu_cau_duyet WHERE loai = 'de_xuat_pa' AND json_extract(du_lieu, '$.thayPaId') = ?`).get(x.ivId) as any).id as number, the = theKt(x.ivId)[0].id;
        quaHanThe(doi); duyet.duyetYeuCau(HEAD, the); duyet.huyQuyetDinh(HEAD, the); return doi; }],
    ];
    for (const [ten, lam] of duong) thu(() => {
      conn.prepare("UPDATE yeu_cau_duyet SET han_duyet = NULL WHERE trang_thai = 'cho'").run();
      const x = ten.startsWith('Thay PA') ? caseMotPa({ pa: { description: ND_A } }) : quyChe(), the = lam(x);
      quetThe();
      const y = dong('yeu_cau_duyet', the);
      bang([y.trang_thai, y.han_duyet >= demoToday(), paIv(x.ivId).status], ['cho', true, 'started'], ten);
    });
  });
  check('39b-11c · xin Kết thúc PA, sửa thành Thay PA rồi bỏ Thay: thẻ không sống lại khi không lần ghi nào còn xin', () => thu(() => {
    const THAY_PA = { decision: 'replace', decisionNote: 'đổi sang Tutor', newPlan: { kind: 'tutor', description: 'Học Tutor hai buổi mỗi tuần' } };
    const sua = (ivId: number, o: any) => cases.suaKetQua(P.lrTeacher, cuoiF(ivId), { outcome: 'partial', note: 'HV nghe số đúng nhiều hơn', ...o });
    const tt = (ivId: number) => theKt(ivId).map((y) => y.trang_thai);
    const a = caseMotPa({ pa: { description: ND_A } }); xinKt(a.ivId); sua(a.ivId, THAY_PA); sua(a.ivId, { decision: 'keep' });
    bang([paIv(a.ivId).status, tt(a.ivId)], ['started', ['tu_dong']], 'sửa tiếp thành Tiếp tục');
    const b = caseMotPa({ pa: { description: ND_A } }); xinKt(b.ivId); sua(b.ivId, THAY_PA); cases.hoanTacKetQua(P.lrTeacher, cuoiF(b.ivId));
    bang([paIv(b.ivId).status, tt(b.ivId)], ['started', ['tu_dong']], 'hoàn tác lần ghi');
    const c = caseMotPa({ pa: { description: ND_A } }); xinKt(c.ivId); sua(c.ivId, THAY_PA); cases.hoanTacSuaKetQua(P.lrTeacher, c.ivId);
    bang([paIv(c.ivId).status, tt(c.ivId)], ['started', ['cho']], 'hoàn tác lần sửa: lần ghi lại xin nên thẻ chờ');
  }));
  check('39b-11d · hai kỳ cùng xin Head: bỏ kỳ sau thì thẻ về đúng lần ghi trước, bỏ nốt kỳ trước thì thẻ đóng', () => {
    for (const [loai, xin] of [['ket_thuc_pa', { decision: 'xin_ket_thuc' }], ['xin_y_kien', { decision: 'ask_manager' }]] as [string, any][]) for (const cach of ['hoàn tác', 'sửa']) thu(() => {
      const { ivId } = caseMotPa({ pa: { description: ND_A } });
      const the = () => { const y = conn.prepare('SELECT * FROM yeu_cau_duyet WHERE loai = ? AND doi_tuong_id = ? ORDER BY id DESC LIMIT 1').get(loai, ivId) as any; return [y.trang_thai, y.ly_do, JSON.parse(y.du_lieu).followupId ?? null]; };
      const f1 = ghi(ivId, { ...xin, decisionNote: 'HV xin dừng ở kỳ thứ nhất' }), truoc = the();
      const f2 = ghi(ivId, { ...xin, decisionNote: 'HV xin dừng ở kỳ thứ hai' });
      bang(the()[2], f2, 'nối kỳ hai');
      if (cach === 'sửa') cases.suaKetQua(P.lrTeacher, f2, { decision: 'keep', outcome: 'partial', note: 'HV nghe số đúng nhiều hơn' }); else cases.hoanTacKetQua(P.lrTeacher, f2);
      bang(the(), truoc, `${loai}, ${cach} kỳ hai`);
      if (cach === 'sửa') return;
      cases.suaKetQua(P.lrTeacher, f1, { decision: 'keep', outcome: 'partial', note: 'HV nghe số đúng nhiều hơn' });
      bang(the()[0], 'tu_dong', `${loai}, bỏ ở kỳ một`);
    });
  });
  check('39b-11e · hoàn tác lần sửa khi đã có yêu cầu mới đang chờ: 409 có câu nói rõ, không đổi dòng nào', () => thu(() => {
    const { caseId, ivId } = quyChe();
    const f = xinKt(ivId);
    cases.suaKetQua(P.lrTeacher, f, { decision: 'keep', outcome: 'partial', note: 'HV nghe số đúng nhiều hơn' });
    cases.ketThucPaQuyChe(P.coreTeacher, ivId, { lyDo: LY_KT });
    const truoc = anhMoi(caseId), e = loiCua(() => cases.hoanTacSuaKetQua(P.lrTeacher, ivId)), nay = anhMoi(caseId);
    assert(e?.status === 409 && /yêu cầu mới đang chờ/.test(e.message), `${e?.status} ${e?.message}`);
    bang(Object.keys(truoc).filter((k) => truoc[k] !== nay[k]), [], 'không đổi gì');
  }));
  check('39b-11f · GV đã rút thẻ Kết thúc PA, Head sửa hộ Tiến triển: PA chạy tiếp, không sinh thẻ', () => thu(() => {
    const { ivId } = caseMotPa({ pa: { description: ND_A } });
    const f = xinKt(ivId);
    duyet.rutYeuCau(P.lrTeacher, theKt(ivId)[0].id);
    cases.suaKetQua(HEAD, f, { decision: 'xin_ket_thuc', outcome: 'worse', note: 'HV nghe số đúng nhiều hơn', decisionNote: LY_KT });
    bang([paIv(ivId).status, theKt(ivId).map((y) => y.trang_thai), dong('case_followups', cuoiF(ivId)).outcome], ['started', ['tu_dong'], 'worse'], 'sửa hộ');
  }));
  check('39b-11g · PA kết thúc qua thẻ Head duyệt: GV phụ trách, GVCN, Head mở lại được như PA kết thúc thẳng, thẻ không chờ lại', () => {
    const co = (p: any, x: any) => { xoaNho(); return cases.caseDetail(p, x.caseId).interventions.find((y: any) => y.id === x.ivId).coTheHoanTacKetThuc as boolean; };
    const xong = (tuDuyet: boolean) => { const x = quyChe(); xinKt(x.ivId); const the = theKt(x.ivId)[0].id as number;
      if (tuDuyet) { conn.prepare("UPDATE yeu_cau_duyet SET han_duyet = NULL WHERE trang_thai = 'cho'").run(); quaHanThe(the); quetThe(); } else duyet.duyetYeuCau(HEAD, the);
      bang(paIv(x.ivId).closed_reason, 'ket_thuc_som', 'tiền đề: đã kết thúc'); return { ...x, the }; };
    for (const [ten, p, tuDuyet] of [['GV phụ trách', P.lrTeacher, false], ['GVCN', P.coreTeacher, false], ['Head', HEAD, false], ['tự duyệt vì quá hạn', P.lrTeacher, true]] as [string, any, boolean][]) thu(() => {
      const x = xong(tuDuyet);
      bang(co(p, x), true, `${ten}: có nút`);
      conn.prepare("UPDATE notifications SET read_at = created_at WHERE dedup_key = ?").run(`duyet_ket_qua:${x.the}`);
      cases.hoanTacKetThucPa(p, x.ivId);
      const y = dong('yeu_cau_duyet', x.the);
      bang([paIv(x.ivId).status, y.trang_thai, y.nguoi_duyet, y.ly_do_dong, mocKt(x.caseId)], ['started', 'tu_dong', p.userId, 'PA đã được mở lại', 0], ten);
      if (p.userId !== P.lrTeacher.userId) assert((conn.prepare('SELECT COUNT(*) n FROM notifications WHERE user_id = ? AND dedup_key = ? AND read_at IS NULL').get(P.lrTeacher.userId, `duyet_ket_qua:${x.the}`) as any).n === 1, `${ten}: người gửi có tin mới`);
      quetThe();
      bang([paIv(x.ivId).status, co(p, x)], ['started', false], `${ten}: lượt quét sau không khép lại`);
      assert((conn.prepare("SELECT COUNT(*) n FROM audit_logs WHERE action = 'case.intervention.reopen' AND entity_id = ? AND actor_user_id = ?").get(x.ivId, p.userId) as any).n === 1 && loiCua(() => duyet.huyQuyetDinh(HEAD, x.the)), `${ten}: Lịch sử, không huỷ quyết định lần nữa`);
      assert(!loiCua(() => xinKt(x.ivId)), `${ten}: xin lại được`);
    });
    thu(() => {
      const x = xong(false), ngoai = [P.sTeacher, P.w1Teacher, P.w2Teacher].find((u: any) => ![P.coreTeacher.userId, P.lrTeacher.userId].includes(u.userId))!;
      bang(loiCua(() => cases.hoanTacKetThucPa(ngoai, x.ivId))?.status, 403, 'GV ngoài PA');
      conn.prepare("UPDATE case_interventions SET description = 'đổi sau khi kết thúc' WHERE id = ?").run(x.ivId);
      bang([co(HEAD, x), loiCua(() => cases.hoanTacKetThucPa(HEAD, x.ivId))?.status], [false, 409], 'PA đã đổi sau đó');
    });
  });
  check('39b-11h · Head duyệt Đổi PA khi thẻ Kết thúc PA còn chờ, rồi huỷ quyết định: thẻ Kết thúc PA chờ lại', () => thu(() => {
    const { ivId } = quyChe();
    doiPa.deXuatDoiPa(P.lrTeacher, ivId, DOI_PA);
    cases.ketThucPaQuyChe(P.lrTeacher, ivId, { lyDo: LY_KT });
    const doi = (conn.prepare(`SELECT id FROM yeu_cau_duyet WHERE loai = 'de_xuat_pa' AND json_extract(du_lieu, '$.thayPaId') = ?`).get(ivId) as any).id as number;
    duyet.duyetYeuCau(HEAD, doi); quetThe();
    bang(theKt(ivId).map((y) => y.trang_thai), ['tu_dong'], 'duyệt đổi');
    duyet.huyQuyetDinh(HEAD, doi); quetThe();
    bang([paIv(ivId).status, theKt(ivId).map((y) => y.trang_thai), dong('yeu_cau_duyet', doi).trang_thai], ['started', ['cho'], 'cho'], 'huỷ');
  }));
  check('39b-11i · việc đang gắn PA mới: sửa bỏ Thay PA rồi Hoàn tác thì việc gắn lại đúng PA', () => thu(() => {
    const { caseId, ivId } = caseMotPa({ pa: { description: ND_A } });
    ghi(ivId, { decision: 'replace', decisionNote: 'đổi sang Tutor', newPlan: { kind: 'tutor', description: 'Học Tutor hai buổi mỗi tuần' } });
    const pm = paIv(ivId).superseded_by as number, viec = (conn.prepare('SELECT MIN(id) id FROM tasks').get() as any).id, sid = (conn.prepare('SELECT student_id s FROM sos_cases WHERE id = ?').get(caseId) as any).s;
    conn.prepare('INSERT INTO task_students (task_id, student_id, case_id, intervention_id, created_at) VALUES (?, ?, ?, ?, ?)').run(viec, sid, caseId, pm, new Date().toISOString());
    const gan = () => (conn.prepare('SELECT intervention_id i FROM task_students WHERE task_id = ? AND student_id = ?').get(viec, sid) as any).i;
    cases.suaKetQua(P.lrTeacher, cuoiF(ivId), { decision: 'keep', outcome: 'partial', note: 'HV nghe số đúng nhiều hơn' });
    bang(gan(), null, 'bỏ Thay PA');
    cases.hoanTacSuaKetQua(P.lrTeacher, ivId);
    bang(gan(), pm, 'hoàn tác');
  }));
  check('39b-11k · form lần cuối, Case vừa bị người khác sửa: hiện bản mới, chọn Lưu đè hoặc Lấy bản mới, không kẹt 409', () => {
    const w = fs.readFileSync(path.join(process.cwd(), 'web/src/modules/cases/CapNhatTuan.tsx'), 'utf8');
    assert(/xungDotCase\(e\)/.test(w) && /<XungDotCase ban=\{caseKhac\}/.test(w) && /luc: lucDe \}/.test(w) && /void luu\(bam === 'tiep', undefined, caseKhac\.luc\)/.test(w) && /setMoTaGo\(\{ chu: caseKhac\.moTa \?\? '', luc: caseKhac\.luc \}\)/.test(w), 'chưa có hộp Case vừa đổi');
  });

  // ---------------------------------------------------------------- Việc 8 · form Kết quả PA theo khung v75
  check('39b-8 · form Kết quả PA: thân gửi đúng ở bảy lựa chọn (Kết thúc PA + "Không tiến bộ" → xin_ket_thuc); ô thiếu có Quyết định, Nhận xét chỉ có nhãn; chữ nút nói đúng việc sẽ xảy ra', () => {
    const nx = 'Tiến bộ: nghe được số điện thoại', nd = 'Tập trung: nghe chép hai đoạn mỗi tuần', LY = 'HV cần người kèm ở nhà';
    const f = (o: any = {}) => ({ luaChon: '', outcome: 'improved', nhanXet: nx, noiDungPa: nd, huong: nd, lyDo: '', muc: '', moTa: '', paMoi: d.paMoi(''), ...o });
    const paMoi = { ...d.paMoi('extra_homework'), description: 'Hai bài điền bảng mỗi tuần' };
    const than = (o: any) => d.thanGuiKetQua(f(o)), thieu = (o: any) => d.loiChonKetQua(f(o)).map((x: any) => x.nhan);
    bang(than({ luaChon: 'tiep_tuc', huong: 'Tập trung: đoán từ khoá trước khi nghe' }), { decision: 'keep', noiDung: 'Tập trung: đoán từ khoá trước khi nghe' }, 'Tiếp tục');
    bang(than({ luaChon: 'thay', paMoi, lyDo: LY }), { decision: 'replace', newPlan: { kind: 'extra_homework', description: 'Hai bài điền bảng mỗi tuần' }, decisionNote: LY }, 'Thay PA');
    bang(than({ luaChon: 'de_xuat', paMoi, lyDo: LY, huong: 'chữ gõ dở ở Tiếp tục' }), { decision: 'keep', noiDung: nd, deXuatPa: { kind: 'extra_homework', description: 'Hai bài điền bảng mỗi tuần', lyDo: LY } }, 'Thay PA quy chế');
    bang(than({ luaChon: 'xin_ho_tro', lyDo: LY }), { decision: 'ask_manager', decisionNote: LY }, 'Xin hỗ trợ Head');
    bang(than({ luaChon: 'ket_thuc_pa', outcome: 'unchanged', lyDo: LY }), { decision: 'xin_ket_thuc', decisionNote: LY }, 'Kết thúc PA khi Không tiến bộ');
    bang([than({ luaChon: 'ket_thuc_case' }), than({ luaChon: 'ket_thuc_case', outcome: 'insufficient', muc: 'unchanged' })], [{ cuoi: { ket: 'ket_thuc' } }, { cuoi: { ket: 'ket_thuc', muc: 'unchanged' } }], 'Kết thúc Case');
    bang(than({ luaChon: 'theo_doi', moTa: 'Nguyên nhân: đọc chậm ', luc: 'L1', paMoi }), { cuoi: { ket: 'theo_doi', moTa: 'Nguyên nhân: đọc chậm', luc: 'L1', paMoi: { kind: 'extra_homework', description: 'Hai bài điền bảng mỗi tuần' } } }, 'Tiếp tục theo dõi');
    /* Sửa lần Điều chỉnh cũ: vẫn là Điều chỉnh với số buổi đã ghi và nội dung đang gõ. */
    const goc = { ...d.paMoi('self_study'), description: nd, soBuoi: '4' }, v = { ...goc, soBuoi: '6' };
    const cu = { luaChon: 'tiep_tuc', nhanXet: nx, huong: nd, lyDo: 'đổi số buổi', moTa: '', paMoi: d.paMoi(''), dc: { v, goc } };
    bang(than({ luaChon: 'tiep_tuc', huong: 'Tập trung: chép chính tả', cu }), { decision: 'adjust', adjust: { description: 'Tập trung: chép chính tả', soBuoi: 6 }, decisionNote: 'đổi số buổi' }, 'sửa lần Điều chỉnh cũ');

    bang(thieu({}), ['Quyết định'], 'chưa chọn quyết định');
    bang(thieu({ luaChon: null }), [], 'lần ghi không có quyết định');
    bang(thieu({ luaChon: 'tiep_tuc', nhanXet: d.dienMau('', KQ) }), ['Nhận xét'], 'Nhận xét chỉ có nhãn');
    bang(thieu({ luaChon: 'tiep_tuc', huong: 'Tập trung: \nLưu ý: ' }), ['Hướng cải thiện'], 'Hướng cải thiện chỉ có nhãn');
    bang([thieu({ luaChon: 'dieu_chinh' }), thieu({ luaChon: 'thay' }), thieu({ luaChon: 'xin_ho_tro' })], [['Cách điều chỉnh'], ['Phương án mới', 'Lý do'], ['Cần Head giúp gì']], 'Điều chỉnh');
    bang([thieu({ luaChon: 'ket_thuc_case', outcome: 'insufficient' }), thieu({ luaChon: 'theo_doi' })], [['Kết quả của Case'], ['Mô tả Case', 'Phương án mới']], 'lần cuối');
    bang(thieu({ luaChon: 'tiep_tuc', nhanXet: 'ngắn', huong: 'cũ', cu: { ...cu, nhanXet: 'ngắn', huong: 'cũ' } }), [], 'sửa lần ghi cũ: chữ ngắn giữ nguyên thì không chặn');

    const nut = (luaChon: string, kindMoi = '', duyetDuoc = false) => d.nutLuuKetQua({ luaChon, kindMoi, duyetDuoc });
    bang([nut(''), nut('tiep_tuc'), nut('thay', 'tutor'), nut('thay', 'other_proposal'), nut('de_xuat', 'tutor'), nut('ket_thuc_pa'), nut('ket_thuc_pa', '', true), nut('ket_thuc_case'), nut('theo_doi', 'tutor'), nut('theo_doi', 'other_proposal')],
      ['Lưu', 'Lưu', 'Lưu', 'Lưu, gửi Head duyệt', 'Lưu, gửi Head duyệt', 'Lưu, gửi Head duyệt', 'Lưu', 'Lưu, kết thúc Case', 'Lưu và chạy PA mới', 'Lưu, gửi Head duyệt'], 'chữ nút');

    const cn = fs.readFileSync(path.join(process.cwd(), 'web/src/modules/cases/CapNhatTuan.tsx'), 'utf8'), cp = fs.readFileSync(path.join(process.cwd(), 'web/src/modules/cases/CasePanel.tsx'), 'utf8');
    assert(/\.\.\.thanGuiKetQua\(form\)/.test(cn) && /loiChonKetQua\(form\)/.test(cn) && /nutLuuKetQua\(/.test(cn), 'form dùng hàm chung');
    assert(!/Lưu xong thì hoàn thành Case/.test(cn + cp) && !/api\.post\(`\/cases\/\$\{[^}]+\}\/outcome`/.test(cn + cp), 'bỏ ô hoàn thành Case và lần gọi thứ hai');
  });

  // ---------------------------------------------------------------- Việc 9 · nhận xét MT, ô có nhãn trên web
  check('39b-9 · nhận xét MT chỉ có nhãn = chưa viết: nhắc như ô trống, máy chủ lưu NULL và Case MT vẫn chờ mô tả; có chữ thì bỏ nhãn trống; ô có chữ cũ không bị chèn nhãn', () => thu(() => {
    const chiNhan = d.dienMau('', MT);
    const o = (nhanXet: string) => d.thieuNhanXetMt({ nenCo: true, coDiem: true, band: 5, kyVong: 6, nhanXet, nhom: ['x'] });
    bang([o(chiNhan), o(`${chiNhan}ngắn`), o('Nguyên nhân: đọc chậm, đoán nghĩa')], ['ghi-nhan-xet', 'nhan-xet-ngan', null], 'nhắc');
    const luot = (conn.prepare(`SELECT a.id FROM assessment_attempts a JOIN students s ON s.id = a.student_id AND s.status = 'active' AND s.archived_at IS NULL
      WHERE a.class_id = ? AND a.kind = 'mock' AND a.status != 'cancelled' AND a.lich_su = 0 AND a.target_at_attempt IS NOT NULL ORDER BY a.id DESC LIMIT 1`).get(classId('MB FT 101')) as any).id as number;
    const cot = (k: string, c: string) => (conn.prepare(`SELECT ${c} v FROM assessment_scores WHERE attempt_id = ? AND skill = ?`).get(luot, k) as any)?.v ?? null;
    attempts.saveScore(P.admin, luot, 'listening', { nhanXet: chiNhan }, demoToday());
    bang(cot('listening', 'comment'), null, 'người chấm');
    attempts.saveScore(P.admin, luot, 'listening', { nhanXet: 'Phần cần cải thiện: Section 3\nNguyên nhân: \nVí dụ: ' }, demoToday());
    bang(cot('listening', 'comment'), 'Phần cần cải thiện: Section 3', 'bỏ nhãn trống');
    attempts.luuNhanXetPhuTrach(P.admin, luot, { nhanXetPhuTrach: chiNhan });
    bang(cot('speaking', 'nhan_xet_phu_trach'), null, 'GV phụ trách');
    const web = (f: string) => fs.readFileSync(path.join(process.cwd(), 'web/src', f), 'utf8');
    assert(/mau && !x\.trim\(\) \? dienMau\('', mau\) : x/.test(web('modules/cases/TaiCho.tsx')), 'OGoTuLuu chỉ điền ô trống');
    assert(/const hien = hienMau\(value, go, mau\);/.test(web('ui/OMau.tsx')) && /onChange\(raMau\(/.test(web('ui/OMau.tsx')), 'OMau chỉ điền nhãn lúc mở');
    assert(/if \(mau && !nhap\.trim\(\)\)/.test(web('modules/fasttrack/NhanXet.tsx')) && /if \(canNhom && !nx\.trim\(\)\)/.test(web('modules/fasttrack/HopNhapDiemHop.tsx')), 'nhận xét MT chỉ điền ô trống');
    assert(/if \(gui\.length > toiDa\)/.test(web('modules/fasttrack/NhanXet.tsx')) && /<DemChu n=\{gui\.length\}/.test(web('modules/fasttrack/NhanXet.tsx')), 'trần nhận xét phải đo chữ gửi đi');
  }));

  // ---------------------------------------------------------------- Việc 10 · dòng việc nói tên phương án; quyết định "Tiếp tục"
  await checkAsync('39b-10a · PA "Khác" ở Công việc: dòng việc, PA đang chạy, Việc đã xong mang tên GV đặt, không lặp mô tả; PA thường giữ như cũ', async () => {
    const [{ myWork }, tongQuan, { viecXongCua }] = await Promise.all([import('../worklist/mywork.ts'), import('../worklist/tongQuan.ts'), import('../phanTich/viecDaXong.ts')]);
    thu(() => {
      const { ivId } = paKhac(), { ivId: thuong } = caseMotPa({ pa: { description: 'Tập trung: nghe chép' } });
      conn.prepare("UPDATE case_interventions SET approval_state = 'approved', status = 'started', started_date = ? WHERE id = ?").run(demoToday(), ivId);
      const hen = (n: number) => { conn.prepare("UPDATE case_interventions SET action_due = date(?, ? || ' days') WHERE id IN (?, ?)").run(demoToday(), String(n), ivId, thuong); xoaNho(); };
      hen(10);
      const chay = new Map((tongQuan.sapToiCuaGv(P.lrTeacher).paDangChay as any[]).map((x) => [x.paId, x.tenPa]));
      bang([chay.get(ivId), chay.get(thuong)], ['Học nhóm tối thứ Ba', 'Tập trung: nghe chép'], 'PA đang chạy');
      hen(0);
      const viec = new Map((myWork(P.lrTeacher, {}) as any).items.map((x: any) => [x.key, x.reason]));
      bang([viec.get(`action:${ivId}`), viec.get(`action:${thuong}`)], ['Học nhóm tối thứ Ba', 'Tập trung: nghe chép'], 'dòng việc');
      ghi(ivId); ghi(thuong); xoaNho();
      const xong = new Map((viecXongCua(P.lrTeacher, { tu: demoToday(), den: demoToday() }) as any[]).map((x) => [x.key, x.ten]));
      bang([xong.get(`action:${ivId}`), xong.get(`action:${thuong}`)], ['Học nhóm tối thứ Ba', d.INTERVENTION_KIND_LABEL.self_study], 'Việc đã xong');
    });
    const web = fs.readFileSync(path.join(process.cwd(), 'web/src/modules/congViec/PaDangChay.tsx'), 'utf8');
    assert(/x\.kind === 'other_proposal' \? x\.tenPa/.test(web), 'khối PA đang chạy tách lại tên từ chuỗi máy chủ đã gọn');
  });
  check('39b-10b · quyết định PA gọi là "Tiếp tục" ở mọi chỗ; hướng dẫn nói đúng Head duyệt, lần cuối, Hoàn tác', () => {
    const doc = (f: string) => fs.readFileSync(path.join(process.cwd(), f), 'utf8');
    for (const f of ['shared/domain/quyChe.ts', 'server/src/cases/planRevisions.ts', 'shared/domain/cases.ts', 'shared/domain/paDongBo.ts', 'web/src/modules/cases/CapNhatTuan.tsx', 'web/src/modules/cases/CasePanel.tsx'])
      assert(!doc(f).includes('Giữ nguyên'), `${f} còn "Giữ nguyên"`);
    for (const f of ['shared/huongDan/gv.ts', 'shared/huongDan/ql.ts', 'docs/cam-nang/noi-dung/gv.mjs'])
      for (const cu of ['Lưu xong thì hoàn thành Case', 'Lưu kết quả cuối', 'chốt — không Hoàn tác', 'Tiến triển (2 tuần)']) assert(!doc(f).includes(cu), `${f} còn "${cu}"`);
  });

  // ---------------------------------------------------------------- 39b-5 · khớp khung v75, nháp giữ đủ ô
  const nguonWeb = (f: string) => fs.readFileSync(path.join(process.cwd(), 'web/src', f), 'utf8').replace(/\r\n/g, '\n');
  const QD = (o: any = {}) => ({ chon: '', lyDo: '', muc: '', moTa: '', lucCase: null, paMoi: null, khac: {}, ...o });
  const PA_THU = { ...d.paMoi('extra_homework'), description: 'Tập trung: hai bài điền bảng' };
  check('39b-12a · Lưu nháp giữ Quyết định, Lý do, Mô tả, PA mới và nội dung; web cũ không gửi thì giữ bản đang có; xoá hết thì bỏ', () => thu(() => {
    const { ivId } = caseMotPa();
    const nhap = (o: any) => cases.luuNhapKetQua(P.lrTeacher, ivId, { outcome: '', note: '', ...o }).nhap;
    const day = QD({ chon: 'thay', lyDo: 'HV cần người kèm', moTa: 'Nguyên nhân: đọc chậm', lucCase: 'L1', paMoi: PA_THU, khac: { ngay: '2026-09-12', mtDung: '7' } });
    const n1 = nhap({ quyetDinh: day });
    bang(n1.quyetDinh, d.docNhapQd(day), 'lưu đủ ô');
    bang(cases.caseDetail(P.lrTeacher, dong('case_interventions', ivId).case_id).interventions.find((x: any) => x.id === ivId).nhapKetQua.quyetDinh, d.docNhapQd(day), 'mở lại');
    bang(nhap({ quyetDinh: day }).luc, n1.luc, 'gửi lại y nguyên: không ghi thêm');
    bang(nhap({ outcome: 'partial' }).quyetDinh, d.docNhapQd(day), 'web cũ không gửi: giữ');
    bang(nhap({ quyetDinh: QD({ chon: 'tiep_tuc' }) }).quyetDinh.chon, 'tiep_tuc', 'đổi lựa chọn');
    bang(nhap({ quyetDinh: null }), null, 'xoá hết: bỏ nháp');
    chan400(() => nhap({ quyetDinh: QD({ lyDo: 'x'.repeat(1001) }) }), 'Lý do quá dài');
    chan400(() => nhap({ quyetDinh: QD({ paMoi: { ...PA_THU, description: 'x'.repeat(10_001) } }) }), 'Nội dung quá dài');
    bang(d.docNhapQd({ chon: 'la', lyDo: 5, paMoi: { kind: 'khong_co', description: 'chữ' }, khac: { la: '1' } })?.paMoi?.kind, '', 'dữ liệu lạ không vào nháp');
  }));
  check('39b-12b · chốt khi phiên khác vừa lưu nháp có Quyết định khác: báo bản nháp mới, không xoá im lặng', () => thu(() => {
    const { ivId } = caseMotPa();
    const goc = cases.luuNhapKetQua(P.lrTeacher, ivId, { outcome: 'partial', note: 'nghe khá hơn nhiều' }).nhap.luc;
    cases.luuNhapKetQua(P.lrTeacher, ivId, { outcome: 'partial', note: 'nghe khá hơn nhiều', quyetDinh: QD({ chon: 'xin_ho_tro', lyDo: 'cần tài liệu' }) });
    const e = loiCua(() => cases.updateResult(P.lrTeacher, ivId, { decision: 'keep', outcome: 'partial', note: 'nghe khá hơn nhiều', ky: 1, nhapCoSo: goc }, { boQuaKy: true })) as any;
    assert(e?.status === 409 && e.details?.nhapMoi?.quyetDinh?.lyDo === 'cần tài liệu', `${e?.status} ${JSON.stringify(e?.details)}`);
  }));
  check('39b-12c · Hoàn tác lần ghi trả lại lựa chọn, Lý do, nội dung PA mới, Mô tả vào nháp', () => thu(() => {
    const qdSau = (ivId: number) => { cases.hoanTacKetQua(P.lrTeacher, cuoiF(ivId)); return JSON.parse(dong('case_interventions', ivId).nhap_ket_qua).quyetDinh; };
    const LY = 'HV cần người kèm ở nhà', ndMoi = 'Tập trung: hai bài điền bảng\nLưu ý: chữa trên lớp';
    const a = caseMotPa().ivId;
    ghi(a, { decision: 'replace', decisionNote: LY, newPlan: { kind: 'extra_homework', description: ndMoi } });
    const qa = qdSau(a);
    bang([qa.chon, qa.lyDo, qa.paMoi.kind, qa.paMoi.description], ['thay', LY, 'extra_homework', ndMoi], 'Thay PA');
    const k = caseMotPa().ivId;
    ghi(k, { decision: 'replace', decisionNote: LY, newPlan: { kind: 'other_proposal', ghiRoKhac: 'Học nhóm tối thứ Ba', description: ndMoi } });
    const qk = qdSau(k);
    bang([qk.paMoi.kind, qk.paMoi.ghiRo, qk.paMoi.description], ['other_proposal', 'Học nhóm tối thứ Ba', ndMoi], 'PA Khác giữ tên');
    const b = caseMotPa().ivId; ghi(b, { decision: 'xin_ket_thuc', decisionNote: LY });
    bang([qdSau(b)].map((x: any) => [x.chon, x.lyDo]), [['ket_thuc_pa', LY]], 'Kết thúc PA');
    const c = caseMotPa().ivId; ghi(c, { decision: 'ask_manager', decisionNote: LY });
    bang([qdSau(c)].map((x: any) => [x.chon, x.lyDo]), [['xin_ho_tro', LY]], 'Xin hỗ trợ');
    const e = caseMotPa().ivId; ghi(e);
    bang(qdSau(e).chon, 'tiep_tuc', 'Tiếp tục');
  }));
  check('39b-12d · mở lại nháp: chỉ hiện đúng lựa chọn người đó đã chọn, không tự chọn Kết thúc Case', () => {
    const chon = (x: any) => d.luaChonHien({ chon: '', coCuoi: true, lanCuoi: true, tuNhap: false, ...x });
    bang([chon({}), chon({ tuNhap: true }), chon({ tuNhap: true, chon: 'theo_doi' }), chon({ tuNhap: true, chon: 'ket_thuc_case' })], ['ket_thuc_case', '', 'theo_doi', 'ket_thuc_case'], 'lần cuối');
    bang([chon({ tuNhap: true, chon: 'thay' }), chon({ coCuoi: false, chon: 'thay' })], ['', null], 'nháp chọn lúc chưa phải lần cuối');
    bang([chon({ coCuoi: false, lanCuoi: false, tuNhap: true, chon: 'ket_thuc_case' }), chon({ coCuoi: false, lanCuoi: false, chon: 'thay' })], ['', 'thay'], 'kỳ thường');
  });
  check('39b-12e · form: hộp "Có người vừa lưu" nhận tiêu điểm và chân nói rõ; nháp gửi đủ ô; "Kết thúc sớm…" giữ lý do trên máy', () => {
    const w = nguonWeb('modules/cases/CapNhatTuan.tsx'), cp = nguonWeb('modules/cases/CasePanel.tsx'), ng = nguonWeb('modules/students/NganCase.tsx');
    assert(/if \(!caseKhac\) return;[\s\S]{0,160}scrollIntoView\(\{ block: 'center' \}\)[\s\S]{0,80}focus\(/.test(w) && /: caseKhac \? <span role="alert"/.test(w), 'hộp Case vừa đổi chưa được đưa tới');
    assert(/quyetDinh: qdNhap/.test(w) && /trungNhap = [^\n]*qdNhap|quyetDinh: qdNhap \}\) === chupNhap/.test(w), 'nháp chưa gửi phần Quyết định');
    assert(/useNhap\(`ket-thuc-som:\$\{iv\.id\}`, ''\)/.test(cp), 'lý do kết thúc sớm chưa giữ nháp');
    assert(/<GiuNhapViec khoa=\{`case:\$\{/.test(ng), 'Case mở ngoài Công việc chưa có kho nháp');
  });
  check('39b-12f · khung: nhãn tách thành bảng Tập trung / Lưu ý; chữ cũ không nhãn một ô; ví dụ mờ cho Nhận xét', () => {
    bang(d.tachMau('Tập trung: nghe chép\nLưu ý: ', ND), [['Tập trung', 'nghe chép']], 'bỏ nhãn trống');
    bang(d.tachMau('Nghe lại bài trên lớp', ND), [[null, 'Nghe lại bài trên lớp']], 'chữ cũ');
    bang(d.tachMau('**Tập trung:** nghe **chép**\n- hai đoạn\nLưu ý: ngủ sớm', ND), [['Tập trung', 'nghe **chép**\n- hai đoạn'], ['Lưu ý', 'ngủ sớm']], 'nhãn đậm, danh sách');
    bang(d.tachMau('**Tập trung: nghe chép**', ND), [['Tập trung', 'nghe chép']], 'cả dòng đậm');
    bang([d.tachMau('', ND), d.tachMau(null, ND)], [[], []], 'trống');
    bang([d.viDuMau(KQ, 'listening').length, d.viDuMau(KQ, 'writing').length, d.viDuMau(KQ, null).length], [2, 2, 0], 'ví dụ Nhận xét');
  });
  check('39b-12g · ô soạn B / I / U: PA thêm có chữ đậm thì lưu và hiện đậm, đếm chữ bỏ ký hiệu; chỉ có nhãn (cả nhãn đậm) thì không lưu', () => thu(() => {
    const caseId = baoCase().id as number;
    const nd = 'Tập trung: **nghe chép** hai đoạn\nLưu ý: ';
    const id = themPa(caseId, { description: nd });
    bang(dong('case_interventions', id).description, 'Tập trung: **nghe chép** hai đoạn', 'lưu');
    bang(d.phanTichDong('**nghe chép** hai đoạn')[0].k, 'b', 'hiện đậm');
    chan400(() => themPa(caseId, { description: '**Tập trung:** \nLưu ý: ' }), 'chỉ có nhãn');
    bang(d.loiFormPa({ ...d.paMoi('self_study'), description: '**Tập trung:** **abc**' }).length, 1, 'form đếm chữ thật');
    const fp = nguonWeb('modules/cases/FormPa.tsx'), om = nguonWeb('ui/OMau.tsx'), w = nguonWeb('modules/cases/CapNhatTuan.tsx');
    assert(/<OMau mau=\{MAU_NOI_DUNG_PA\} soan=/.test(fp) && /<OSoan[^>]*viDu=/.test(om), 'FormPa chưa dùng ô soạn');
    for (const m of ['MAU_KET_QUA_PA', 'MAU_MO_TA_CASE', 'MAU_NOI_DUNG_PA']) assert(new RegExp(`<OMau mau=\\{${m}\\} soan=`).test(w), `${m} chưa dùng ô soạn`);
    assert(/<BangMau /.test(nguonWeb('modules/cases/CasePanel.tsx')), 'thẻ PA chưa hiện bảng Tập trung, Lưu ý');
  }));
  await checkAsync('39b-12h · "1 / 4 buổi" không gãy dòng, cả bản Anh', async () => {
    const { EN } = await import('../../../shared/i18n/en.ts') as any;
    bang([d.abBuoi(1, 4), d.abBuoi(3, null)], ['1\u00a0/\u00a04\u00a0buổi', '3\u00a0buổi'], 'chuỗi hiện');
    const nguon = fs.readFileSync(path.join(process.cwd(), 'shared/domain/paDongBo.ts'), 'utf8');
    assert(EN['{a} / {b} buổi'] === '{a} / {b} sessions' && /abBuoi = [^\n]*\(b != null \? t\([^\n]*\)\)\.replace\(\/ \/g, /.test(nguon), 'bản Anh: thay khoảng trắng sau khi dịch');
    assert(!/const abBuoi/.test(nguonWeb('modules/cases/CasePanel.tsx')), 'CasePanel dùng hàm chung');
  });
}
