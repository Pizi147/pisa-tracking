/**
 * N35 (chủ SP 03/11) — TRẦN CHỮ GV NHẬP, máy chủ chặn ở mọi đường ghi. N138 (chủ SP 03/12): Mô tả / Kết quả của việc + Mô tả Case · Nội dung PA ·
 * Nhận xét / Kết luận kết quả PA KHÔNG giới hạn chữ — chỉ còn trần kỹ thuật `TRAN_CHU_DAI` (10 000) chống lạm dụng; tối thiểu cũ (≥ 8) giữ.
 * Nhận xét MT từng kỹ năng giữ ≤ 500 (không thuộc N138). Đúng trần lưu được, +1 → 400; chữ cũ đã dài GỬI LẠI NGUYÊN VĂN (sửa ô khác) vẫn lưu.
 * Mọi ca chạy trong giao dịch rồi cuộn lại.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { emailThu } from '../seed/emailThu.ts';

export async function runPrN35Tests(t: any) {
  const { check, assert, conn, P, TODAY, classId } = t;
  const d: any = await import('../../../shared/domain/index.ts');
  const cases: any = await import('../cases/cases.ts');
  const intake: any = await import('../classes/intake.ts');
  const attempts: any = await import('../fasttrack/attempts.ts');
  const mg: any = await import('../worklist/mgmttasks.ts');
  const ht: any = await import('../worklist/hoanThanh.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  console.log('\nN35 + N138 · trần chữ GV nhập (Mô tả / Kết quả việc + Case / PA: trần kỹ thuật 10 000 · nhận xét MT 500)');

  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const thu = (fn: () => void) => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const maLoi = (fn: () => unknown): { status: number | null; msg: string } => {
    try { fn(); return { status: null, msg: 'không ném' }; } catch (e: any) { return { status: e?.status ?? null, msg: String(e?.message ?? e) }; }
  };
  const chu = (n: number) => 'HV sai phần ' + 'x'.repeat(n - 12);   // đúng n ký tự, đủ dài cho trần tối thiểu
  const LOP = classId('MB FT 101');
  let so = 0;
  const caseThu = (summary = 'Case dựng cho phép kiểm N35 — nghe chép.') => {
    const ten = `N35 ${++so}`;
    intake.commitIntake(P.admin, { classId: LOP, rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `n35-${so}` });
    const sid = get('SELECT id FROM students WHERE full_name = ?', ten).id;
    return cases.reportIssue(P.lrTeacher, { title: `N35 thử ${so}`, primaryCode: 'student.listening.technique', studentId: sid, topic: 'listening',
      summary, idempotencyKey: `n35-case-${so}`, parallel: true }).id as number;
  };
  const paThu = (c: number, description = 'Đổi cách chữa bài nghe phần 3') => {
    const dto = cases.recordIntervention(P.lrTeacher, c, { kind: 'teaching_adjust', description, performerSelf: true, status: 'started', startedDate: TODAY });
    return Math.max(...dto.interventions.map((x: any) => x.id)) as number;
  };
  const tran = (r: { status: number | null; msg: string }) => r.status === 400 && /tối đa \d+ ký tự/i.test(r.msg);
  const DAI = d.TRAN_CHU_DAI as number;

  check('N35-0 · hằng một chỗ (shared/domain): N138 Mô tả Case · Nội dung PA · KQ PA = TRAN_CHU_DAI (10 000) · nhận xét MT 500; vuotTran giữ chữ cũ nguyên văn', () => {
    assert(DAI === 10_000, `TRAN_CHU_DAI = ${DAI}`);
    assert(JSON.stringify(d.TRAN_CHU) === JSON.stringify({ moTaCase: DAI, noiDungPa: DAI, ketQuaPa: DAI, nhanXetMt: 500 }), JSON.stringify(d.TRAN_CHU));
    assert(!d.vuotTran(chu(200), 200) && d.vuotTran(chu(201), 200), 'biên 200 / 201');
    const cu = chu(250);
    assert(!d.vuotTran(` ${cu} `, 200, cu) && d.vuotTran(cu + 'y', 200, cu), 'chữ cũ dài nguyên văn → giữ; đổi mà vẫn dài → chặn');
    /* Web dùng cùng luật: ô báo lỗi tại chỗ (kiemTruong.toiDa); form PA chỉ kiểm khi nội dung ĐÃ ĐỔI (Sửa PA cũ dài vẫn sửa ô khác). */
    assert(d.kiemTruong({ khoa: 'x', nhan: 'x', toiDa: 200 }, chu(200)) === null && /200/.test(d.kiemTruong({ khoa: 'x', nhan: 'x', toiDa: 200 }, chu(201)) ?? ''), 'kiemTruong toiDa');
    const pa = { ...d.paMoi('teaching_adjust'), description: chu(DAI + 50) };
    assert(!d.loiFormPa(pa, { goc: pa }).some((l: any) => l.khoa === 'noi-dung'), 'Sửa PA giữ nội dung cũ dài → không lỗi');
    assert(d.loiFormPa({ ...pa, description: pa.description + 'y' }, { goc: pa }).some((l: any) => l.khoa === 'noi-dung'), 'đổi nội dung mà vẫn quá trần kỹ thuật → lỗi tại ô');
    assert(!d.loiFormPa({ ...pa, description: chu(2000) }, { goc: { ...pa, description: '' } }).some((l: any) => l.khoa === 'noi-dung'), 'N138: Nội dung PA 2 000 ký tự → không lỗi');
    /* N171 ①: ô chữ việc (OChu) so bằng vuotTran với chữ máy điền — mô tả máy dựng từ nhận xét GV tiếng Anh dài (kể cả quá trần kỹ thuật) mở ra KHÔNG báo "Quá"; sửa mà vẫn dài mới chặn. */
    const nx = '**Listening:** Student often misses key details in Part 3 when speakers paraphrase; needs to predict answers before listening and check spelling of names. '
      + '**Writing:** Task 2 essays lack a clear position and topic sentences; ideas are listed rather than developed with examples. Practise planning for five minutes. ';
    const may = nx.repeat(Math.ceil((DAI + 362) / nx.length));
    assert(may.length > DAI && !d.vuotTran(may, DAI, may) && !d.vuotTran(` ${may}\n`, DAI, may), 'chữ máy dài giữ nguyên → không quá trần');
    assert(d.vuotTran(may + ' ok', DAI, may) && !d.vuotTran(nx.repeat(5), DAI, null), 'sửa chữ máy mà vẫn quá trần → chặn; 5 đoạn nhận xét (~1 600 ký tự) → không chặn');
  });

  check('N35-1 · N138 Mô tả Case: tạo 2 000 lưu · 10 000 lưu / 10 001 → 400; tối thiểu cũ vẫn chặn; Sửa Case chỉ đổi tên giữ mô tả cũ quá trần', () => thu(() => {
    caseThu(chu(2000));
    caseThu(chu(DAI));
    assert(tran(maLoi(() => caseThu(chu(DAI + 1)))), 'tạo Case quá trần kỹ thuật phải 400');
    assert(maLoi(() => caseThu('ngắn')).status === 400, 'Mô tả dưới tối thiểu vẫn 400');
    const c = caseThu();
    conn.prepare('UPDATE sos_cases SET summary = ? WHERE id = ?').run(chu(DAI + 100), c);
    const doiTen = maLoi(() => cases.suaCase(P.lrTeacher, c, { title: 'N35 đổi tên' }));
    assert(!tran(doiTen), `chỉ đổi tên mà bị chặn vì mô tả cũ: ${doiTen.msg}`);
    assert(get('SELECT summary FROM sos_cases WHERE id = ?', c).summary.length === DAI + 100, 'chữ cũ dài phải giữ nguyên, không cắt');
    assert(tran(maLoi(() => cases.suaCase(P.lrTeacher, c, { summary: chu(DAI + 100) + 'y' }))), 'đổi mô tả mà vẫn quá trần phải 400');
    cases.suaCase(P.lrTeacher, c, { summary: chu(2000) });
    assert(get('SELECT summary FROM sos_cases WHERE id = ?', c).summary.length === 2000, 'sửa về 2 000 thì lưu');
  }));

  check('N35-2 · N138 Nội dung PA: thêm 2 000 lưu / quá trần kỹ thuật → 400; dưới 8 ký tự vẫn 400; Sửa PA gửi lại nguyên văn PA cũ không bị chặn', () => thu(() => {
    const c = caseThu();
    const iv2000 = paThu(c, chu(2000));
    assert(get('SELECT description FROM case_interventions WHERE id = ?', iv2000).description.length === 2000, 'PA 2 000 ký tự phải lưu đủ');
    assert(tran(maLoi(() => paThu(c, chu(DAI + 1)))), 'thêm PA quá trần kỹ thuật phải 400');
    assert(maLoi(() => paThu(c, 'ngắn')).status === 400, 'Nội dung PA dưới tối thiểu vẫn 400');
    const iv = paThu(c);
    conn.prepare('UPDATE case_interventions SET description = ? WHERE id = ?').run(chu(DAI + 50), iv);
    const giu = maLoi(() => cases.suaPa(P.lrTeacher, iv, { description: chu(DAI + 50) }));
    assert(!tran(giu), `gửi lại nguyên văn bị chặn: ${giu.msg}`);
    assert(tran(maLoi(() => cases.suaPa(P.lrTeacher, iv, { description: chu(DAI + 50) + 'y' }))), 'sửa PA vẫn quá trần phải 400');
  }));

  check('N35-3 · N138 Nhận xét kết quả PA: 2 000 lưu / quá trần kỹ thuật → 400, không ghi dòng kết quả', () => thu(() => {
    const iv = paThu(caseThu());
    const KQ = { decision: 'keep', outcome: 'partial' };
    assert(tran(maLoi(() => cases.updateResult(P.lrTeacher, iv, { ...KQ, note: chu(DAI + 1) }))), 'kết quả quá trần phải 400');
    assert(get('SELECT COUNT(*) AS n FROM case_followups WHERE intervention_id = ?', iv).n === 0, 'lỗi mà vẫn ghi kết quả');
    cases.updateResult(P.lrTeacher, iv, { ...KQ, note: chu(2000) });
    assert(get('SELECT note FROM case_followups WHERE intervention_id = ?', iv).note.length === 2000, 'kết quả 2 000 ký tự phải lưu');
  }));

  check('N138-1 · Mô tả việc tay + Kết quả / ghi chú việc: 2 000 lưu / quá trần kỹ thuật → 400', () => thu(() => {
    const mb = get(`SELECT id FROM branches WHERE code = 'MB'`).id;
    assert(tran(maLoi(() => mg.createMgmtTask(P.admin, { title: 'N138 quá trần', group: 'teacher', branchId: mb, note: chu(DAI + 1) }))), 'Mô tả việc quá trần phải 400');
    const tk = mg.createMgmtTask(P.admin, { title: 'N138 mô tả dài', group: 'teacher', branchId: mb, note: chu(2000) });
    const id = tk.id as number;
    assert(get('SELECT note FROM tasks WHERE id = ?', id).note.length === 2000, 'Mô tả việc 2 000 ký tự phải lưu đủ');
    assert(tran(maLoi(() => ht.suaKetQuaRieng(P.admin, 'van_hanh', id, { khoi: 'ket_qua', noiDung: chu(DAI + 1), noiDungCu: '' }))), 'Kết quả quá trần phải 400');
    const r = ht.suaKetQuaRieng(P.admin, 'van_hanh', id, { khoi: 'ket_qua', noiDung: chu(2000), noiDungCu: '' });
    assert(r.ketQua?.noiDung.length === 2000, 'Kết quả 2 000 ký tự phải lưu đủ');
  }));

  check('N138-2 · không còn trần nhỏ sót ở ô Mô tả / Kết quả / ghi chú của việc + Case / PA (web, máy chủ); Trao đổi với PH không cắt ngầm chữ', () => {
    const doc = (f: string) => readFileSync(join(process.cwd(), f), 'utf8');
    const sot: string[] = [];
    const khong = (f: string, mau: RegExp) => { if (mau.test(doc(f))) sot.push(`${f} ${mau}`); };
    khong('server/src/worklist/giaoViec.ts', /TRAN_MO_TA = 500|'Kết quả', 2000/);
    khong('server/src/worklist/hoanThanh.ts', /TRAN_KET_QUA = 1000/);
    khong('server/src/worklist/mgmttasks.ts', /TRAN_MO_TA_VH = 500|'Mô tả việc', nt === \(t\.note \?\? null\) \? 2000|'Ghi chú', 2000/);
    khong('server/src/yThuc/baoPhTvv.ts', /slice\(0, 1000\)|'Nội dung', 2000/);
    khong('server/src/yThuc/phoiHop.ts', /capText\(input\.note, 1000/);
    khong('server/src/yThuc/tinhHinh.ts', /TOI_DA = 500/);
    khong('server/src/yThuc/sosCha.ts', /'Mô tả', 2000/);
    khong('server/src/cases/cases.ts', /'Kết luận', 2000|remainingIssue\.length > 500|'Ghi chú', 2000/);
    khong('web/src/modules/congViec/KhoiGiaoViec.tsx', /TRAN_MO_TA = 500|tran=\{(1000|2000)\}/);
    if (!/const qua = vuotTran\(nhap, tran, chu \?\? macDinh\)/.test(doc('web/src/modules/congViec/KhoiGiaoViec.tsx'))) sot.push('KhoiGiaoViec OChu: qua phải = vuotTran(nhap, tran, chu ?? macDinh) (N171 ①)');
    khong('web/src/modules/congViec/PanelViec.tsx', /tran=\{(1000|2000)\}/);
    khong('web/src/modules/congViec/MucViecCon.tsx', /toiDa=\{500\}/);
    /* PTA 03/12: N138 gồm cả Mô tả xử lý / vi phạm, Ghi chú Bước tiếp / Thi thật, Nhận xét Tutor (Lý do giữ trần). */
    khong('server/src/yThuc/xuLy.ts', /MO_TA_TOI_DA = 500/);
    khong('server/src/yThuc/violations.ts', /'Mô tả vi phạm', 2000|'Mô tả riêng', 2000/);
    khong('server/src/loTrinh/buocTiep.ts', /chuTuDo\(input\.ghiChu, 'Ghi chú', 2000\)/);
    khong('server/src/loTrinh/thiThat.ts', /chuTuDo\(input\.ghiChu, 'Ghi chú', 1000\)/);
    khong('server/src/cases/cases.ts', /chu\(b\.nhanXetTutor, 1000\)/);
    khong('shared/domain/paDongBo.ts', /nhanXetTutor \?\? ''\)\.length > 1000/);
    khong('server/src/tutors/trang.ts', /noiDung\.length > 1000/);
    khong('web/src/modules/yThuc/XacNhanXuLyPanel.tsx', /MO_TA_TOI_DA = 500|\{moTa\.trim\(\)\.length\} \/ \{MO_TA_TOI_DA\}/);
    khong('web/src/modules/yThuc/RecordViolationPanel.tsx', /maxLength=\{2000\}/);
    khong('web/src/modules/congViec/PanelTraLai.tsx', /name="mo-ta" rows=\{3\} maxLength=\{2000\}/);
    khong('web/src/modules/congViec/PanelSauThi.tsx', /maxLength=\{2000\}[^\n]*value=\{ghiChu\}/);
    khong('web/src/modules/cases/BuoiTutorO.tsx', /maxLength=\{1000\} value=\{b\.nhanXetTutor/);
    khong('web/src/modules/tutor/PanelTutor.tsx', /toiDa: 1000|maxLength=\{1000\}/);
    khong('web/src/modules/worklist/MgmtTasksPage.tsx', /TRAN_MO_TA = 500|tran=\{1000\}|maxLength=\{2000\} value=\{note\}/);
    khong('web/src/modules/congViec/PanelBaoPhTvv.tsx', /toiDa=\{2000\}/);
    khong('web/src/modules/congViec/PanelMeeting.tsx', /toiDa=\{2000\}|maxLength=\{2000\}/);
    khong('web/src/modules/yThuc/KhoiViecChinh.tsx', /toiDa=\{2000\}/);
    khong('web/src/modules/yThuc/TinhHinh.tsx', /TOI_DA = 500|\{chu\.length\} \/ \{TOI_DA\}/);
    khong('web/src/modules/congViec/CaseLo.tsx', /\{n\} \/ \{TRAN_CHU\.ketQuaPa\}/);
    khong('web/src/modules/cases/CasePanel.tsx', /maxLength=\{500\} value=\{noteHt\}|maxLength=\{2000\} value=\{note\}/);
    /* Bộ đếm "n / trần" ở ô Case / PA: không truyền trần N138 vào `dem` của Truong. */
    for (const f of ['web/src/modules/cases/CapNhatTuan.tsx', 'web/src/modules/cases/FormPa.tsx', 'web/src/modules/cases/QuickReport.tsx', 'web/src/modules/congViec/XacNhanPaLo.tsx', 'web/src/modules/yThuc/CaseSosControls.tsx']) {
      khong(f, /dem=\{\{[^}]*toiDa: TRAN_CHU\.(moTaCase|noiDungPa|ketQuaPa)/);
    }
    assert(!sot.length, `còn trần nhỏ: ${sot.join(' · ')}`);
  });

  /* Lượt MT của MB FT 101 đã tới tuần thi L (cùng cách chọn của prOv15b). */
  const luotMt = () => (conn.prepare(`SELECT a.id FROM assessment_attempts a
      JOIN attempt_skills k ON k.attempt_id = a.id AND k.skill = 'listening' AND k.required = 1 AND k.sit_status NOT IN ('cancelled','absent')
      JOIN report_periods pr ON pr.id = k.planned_period_id AND pr.week_start <= ?
      WHERE a.class_id = ? AND a.kind = 'mock' AND a.status <> 'cancelled' AND COALESCE(a.lich_su, 0) = 0 ORDER BY a.id LIMIT 2`).all(TODAY, LOP) as any[]).map((r) => r.id as number);

  check('N35-4 · Nhận xét MT: 500 lưu / 501 → 400; nhận xét cũ 600 ký tự gửi lại nguyên văn vẫn lưu (vd sửa điểm)', () => thu(() => {
    const [a] = luotMt();
    assert(a, 'cần một lượt MT ở MB FT 101');
    attempts.saveScore(P.lrTeacher, a, 'listening', { rawScore: 30, nhanXet: chu(500) }, TODAY);
    assert(tran(maLoi(() => attempts.saveScore(P.lrTeacher, a, 'listening', { nhanXet: chu(501) }, TODAY))), 'nhận xét 501 phải 400');
    conn.prepare(`UPDATE assessment_scores SET comment = ? WHERE attempt_id = ? AND skill = 'listening'`).run(chu(600), a);
    const giu = maLoi(() => attempts.saveScore(P.lrTeacher, a, 'listening', { rawScore: 31, nhanXet: chu(600) }, TODAY));
    assert(!tran(giu), `nhận xét cũ gửi lại bị chặn: ${giu.msg}`);
    assert(get(`SELECT comment FROM assessment_scores WHERE attempt_id = ? AND skill = 'listening'`, a).comment.length === 600, 'chữ cũ giữ nguyên');
  }));

  check('N35-6 · chủ SP 25/11: không còn giới hạn CHỮ 300 sót ở web / máy chủ / shared (đã nâng 500; ngoại lệ: slice(0, 300) cắt câu lỗi, tiêu đề thông báo, mô tả bộ lọc xuất — không phải ô gõ)', () => {
    const mau = [/maxLength=\{300\}/, /length\s*>\s*300\b/, /TOI_DA\s*=\s*300\b/, /toiDa:\s*300\b/, /(moTaCase|nhanXetMt):\s*300\b/, /tối đa 300 ký tự/i, /≤ 300/, /\(300\)/, /, 300, 'Lý do'/];
    const sot: string[] = [];
    const quet = (dir: string) => {
      for (const e of readdirSync(dir, { withFileTypes: true })) {
        const f = join(dir, e.name);
        if (e.isDirectory()) { if (e.name !== 'tests' && e.name !== 'node_modules') quet(f); continue; }
        if (!/\.(ts|tsx)$/.test(e.name)) continue;
        readFileSync(f, 'utf8').split(/\r?\n/).forEach((dong, i) => { if (mau.some((m) => m.test(dong))) sot.push(`${f}:${i + 1}`); });
      }
    };
    for (const d0 of ['web/src', 'server/src', 'shared']) quet(join(process.cwd(), d0));
    assert(!sot.length, `còn giới hạn 300: ${sot.join(' · ')}`);
  });

}
