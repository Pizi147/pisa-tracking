/**
 * PHÉP KIỂM #3 bản rà 11/11 — Kết thúc PA cuối = ô tick "Chốt Case" trong form đang mở (G2-04, G2-05, G2-07; chủ SP "chỉ để 'Hoàn thành case',
 * không có dấu '?'"): luồng máy chủ form gọi (Kết thúc PA → Chốt Case với kết luận = Nhận xét; Hoàn tác = Mở lại Case rồi bỏ lần ghi) + mã web.
 */
import fs from 'node:fs';
import type { YThucTestKit } from './yThuc.tests.ts';
import { emailThu } from '../seed/emailThu.ts';

export async function runPrHoanThanhCaseTests(t: YThucTestKit) {
  const { check, assert, conn, P, classId } = t;
  const d: any = await import('../../../shared/domain/index.ts');
  const cases: any = await import('../cases/cases.ts');
  const intake: any = await import('../classes/intake.ts');
  const { demoToday } = await import('../demoConfig.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  console.log('\n#3 HOÀN THÀNH CASE · ô tick khi kết thúc PA cuối · kết luận điền sẵn · "n PA xong · chờ Hoàn thành"');

  const thu = <T>(fn: () => T): T => { conn.exec('BEGIN IMMEDIATE'); try { return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const web = (f: string) => fs.readFileSync(`web/src/modules/${f}`, 'utf8');
  let seq = 0;
  const caseMotPa = () => {
    const ten = `HTCASE HV ${++seq}`;
    intake.commitIntake(P.admin, { classId: classId('MB FT 101'), rows: [{ fullName: ten, target: 6.5, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `htcase-${seq}` });
    const sid = (conn.prepare('SELECT id FROM students WHERE full_name = ?').get(ten) as any).id as number;
    const c = cases.reportIssue(P.lrTeacher, { studentId: sid, topic: 'listening', primaryCode: d.issuesForTopic('listening')[0].code, title: 'Listening · thử',
      summary: 'HV bỏ sót số ở Section 2.', idempotencyKey: `htcase-c-${seq}` });
    const iv = cases.recordIntervention(P.lrTeacher, c.id, { kind: 'self_study', description: 'Tự học nghe chép 15 phút', performerSelf: true, status: 'started', startedDate: demoToday() });
    return { caseId: c.id as number, ivId: (iv.interventions ?? iv).find?.((x: any) => x.kind === 'self_study')?.id ?? iv.id };
  };

  check('HTC-1 · Kết thúc PA cuối rồi Chốt Case (mức theo Tiến triển, kết luận = Nhận xét) cùng lần bấm; Hoàn tác: Mở lại Case → bỏ lần ghi → PA chạy lại', () => thu(() => {
    const { caseId, ivId } = caseMotPa();
    const ct = cases.updateResult(P.mbManager, ivId, { decision: 'end', outcome: 'improved', note: 'HV nghe số đúng hết' });
    const f = (ct.followups ?? []).find((x: any) => x.interventionId === ivId);
    const muc = d.CASE_OUTCOMES.find((x: string) => d.CASE_OUTCOME_LABEL[x] === d.outcomeLabelFor('improved'));
    assert(muc === 'much_better', `mức theo Tiến triển: ${muc}`);
    cases.closeCaseOutcome(P.lrTeacher, caseId, { outcome: muc, note: 'HV nghe số đúng hết' });
    assert((conn.prepare('SELECT status, outcome FROM sos_cases WHERE id = ?').get(caseId) as any).status === 'done', 'Case xong');
    cases.moLaiCase(P.lrTeacher, caseId);
    cases.hoanTacKetQua(P.lrTeacher, f.id);
    const sau = conn.prepare('SELECT c.status cs, i.status ps FROM sos_cases c JOIN case_interventions i ON i.case_id = c.id WHERE c.id = ? AND i.id = ?').get(caseId, ivId) as any;
    assert(sau.cs !== 'done' && (sau.ps === 'started' || sau.ps === 'planned'), JSON.stringify(sau));
  }));

  check('HTC-2 · Đợt 39b (N494): lần cuối của PA cuối chọn Chốt Case · Tiếp tục theo dõi trong form, MỘT lần lưu; Hoàn tác đảo cả lần ghi; form Chốt Case ở Kết luận vẫn điền sẵn kết luận', () => {
    const c = web('cases/CapNhatTuan.tsx'), p = web('cases/CasePanel.tsx');
    assert(/const coCuoi = lanCuoi && !ketThucVang && pa\.kind !== 'bo_tro_mien_phi' && !pa\.gvCuCuoi && \(sua \? !!g\?\.cuoi : !!caseCuoi\)/.test(c), 'điều kiện hiện hai nút');
    /* Đợt 39b-5: mở nháp thì không tự chọn thay người dùng (`luaChonHien`, phép 39b-12d). */
    assert(/const luaChon = luaChonHien\(\{ chon, coCuoi, lanCuoi, tuNhap, vangMt: !!caseCuoi\?\.vangMt \}\)/.test(c), 'chọn sẵn Chốt Case');
    assert(!/\/outcome`/.test(c) && !/mo-lai`/.test(c), 'không gọi thêm lần thứ hai');
    assert(/caseCuoi=\{paCuoiHoanThanh\(data, iv\.id\) \? caseCuoi : null\}/.test(p) && /ketLuanSan=/.test(p), 'CasePanel truyền PA cuối + kết luận sẵn');
    assert(/useState\(giu\?\.current\?\.note \?\? dien\?\.note \?\? chuTron\(ketLuanSan\)\)/.test(web('cases/ThaoTacCase.tsx')), 'Chốt Case điền sẵn kết luận (G2-07)');
  });

  check('HTC-3 · dòng Case (G2-04): mọi PA đã khép, Case chưa xong → "n PA xong · chờ Hoàn thành" ở hồ sơ HV + hồ sơ lượt Mock (không "Chưa có PA")', () => {
    assert(/\{n\} PA xong · chờ Hoàn thành/.test(web('students/CotCaseHv.tsx')) && /\{n\} PA xong · chờ Hoàn thành/.test(web('fasttrack/PhieuMt.tsx')), 'chữ mới');
  });
  check('HTC-4 · Đợt 39b (N494): "Kết thúc sớm…" chỉ kết thúc PA, không kèm ô chốt Case; Hoàn tác mở lại PA', () => {
    const p = web('cases/CasePanel.tsx');
    const k = p.slice(p.indexOf('function KetThucSom('), p.indexOf('/** Mockup `.ket`'));
    assert(!/outcome`|type="checkbox"/.test(k), 'còn ô chốt Case');
    assert(k.indexOf('/ket-thuc`') > 0 && k.indexOf('/hoan-tac-ket-thuc`') > k.indexOf('/ket-thuc`'), 'thứ tự gọi');
  });
}
