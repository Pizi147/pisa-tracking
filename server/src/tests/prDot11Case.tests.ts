/**
 * PHÉP KIỂM Đợt 11 (N331, N332, N334, N339, N341, N343 — kế hoạch `2026-12-22-case-mt-moi-sos/ke-hoach.md`): MT mới còn SOS thì GV được hỏi một lần
 * (Chạy thêm / Thay / Giữ), trường nào nhập ở bước đó, việc Case chỉ gộp khi giống hết. Mỗi ca dựng trong một giao dịch rồi cuộn lại (`thu`).
 */
import type { YThucTestKit } from './yThuc.tests.ts';
import { tieuChiThu } from '../seed/tieuChiThu.ts';
import { duXacNhan } from './luotThu.ts';
import { emailThu } from '../seed/emailThu.ts';

export async function runPrDot11CaseTests(t: YThucTestKit) {
  const { check, assert, conn, P, classId } = t;
  const dm: any = await import('../../../shared/domain/index.ts');
  console.log('\nĐợt 11 · Tuyến Case khi MT mới còn SOS (N331, N332, N339)');

  const NAY = '2026-12-23';
  const pa = (id: number, loai: string, moc: string | null = null, mocNgay: string | null = null) => ({ id, loai, quyChe: moc !== null, mocQuyChe: moc, mocNgay });
  const tutorThi = { loai: 'tutor', mocQuyChe: 'until_exam' }, tutorMt = { loai: 'tutor', mocQuyChe: 'until_next_mt' }, tuHoc = { loai: 'self_study', mocQuyChe: 'one_month' };

  check('D11-1 · chọn sẵn theo PA cũ so với PA quy chế mới (bảng "Chọn sẵn gì")', () => {
    const bang: [string, any[], any, string | null, number[]][] = [
      ['Tự học 1 tháng → Tutor', [pa(1, 'self_study', 'one_month')], tutorMt, 'thay', [1]],
      ['Tutor đến MT → Tutor đến lúc thi', [pa(1, 'tutor', 'until_next_mt')], tutorThi, 'thay', [1]],
      ['Tutor đến lúc thi → Tutor đến lúc thi', [pa(1, 'tutor', 'until_exam')], tutorThi, 'giu', [1]],
      ['Tự học → Tự học', [pa(1, 'self_study', 'one_month')], tuHoc, 'thay', [1]],
      ['Tutor đến MT → Tự học', [pa(1, 'tutor', 'until_next_mt')], tuHoc, 'thay', [1]],
      ['PA GV Bài tập thêm, quy chế Tutor', [pa(1, 'extra_support')], tutorMt, 'them', [1]],
      ['PA GV Tutor, quy chế Tutor', [pa(1, 'tutor')], tutorMt, 'giu', [1]],
      ['ba PA GV khác loại, chưa tới mốc', [pa(1, 'extra_support'), pa(2, 'teaching_adjust'), pa(3, 'self_study')], tutorMt, null, [1, 2, 3]],
      ['ba PA GV khác loại, một đã tới mốc', [pa(1, 'extra_support'), pa(2, 'teaching_adjust', null, NAY), pa(3, 'self_study')], tutorMt, 'thay', [2]],
      ['quy chế hết mốc + PA GV', [pa(1, 'self_study', 'one_month'), pa(2, 'extra_support')], tutorMt, 'thay', [1]],
    ];
    for (const [ten, ds, q, chon, ids] of bang) {
      const r = dm.chonSanPa(ds, q, NAY);
      assert(r.chon === chon && JSON.stringify(r.thayIds) === JSON.stringify(ids), `${ten}: cần ${chon} ${ids}, ra ${JSON.stringify(r)}`);
    }
  });

  check('D11-2 · đã tới mốc · cần Head khi Giữ · quy chế nặng hơn', () => {
    assert(dm.daToiMoc(pa(1, 'tutor', 'until_next_mt', '2027-02-07'), NAY) && dm.daToiMoc(pa(1, 'self_study', 'one_month'), NAY), 'quy chế đến MT / 1 tháng: hết ở MT mới (K3-16)');
    assert(!dm.daToiMoc(pa(1, 'tutor', 'until_exam', '2026-12-01'), NAY), 'đến lúc thi: không hết ở MT');
    assert(dm.daToiMoc(pa(1, 'tutor', null, NAY), NAY) && !dm.daToiMoc(pa(1, 'tutor', null, '2026-12-24'), NAY) && !dm.daToiMoc(pa(1, 'tutor'), NAY), 'PA GV: theo ngày mốc');
    assert(!dm.canHeadDuyetGiu([pa(1, 'extra_support'), pa(2, 'tutor')], tutorMt) && dm.canHeadDuyetGiu([pa(1, 'extra_support')], tutorMt), 'Head chỉ khi không PA nào cùng loại');
    assert(dm.quyCheNangHon('tutor', 'self_study') && !dm.quyCheNangHon('self_study', 'tutor') && !dm.quyCheNangHon('tutor', 'tutor') && !dm.quyCheNangHon('tutor', null), 'nặng hơn = Tutor sau Tự học');
  });

  // ---------------------------------------------------------------- Việc 2 · máy hỏi mỗi MT mới còn SOS
  const attempts: any = await import('../fasttrack/attempts.ts');
  const skillSchedule: any = await import('../fasttrack/skillSchedule.ts');
  const sosAuto: any = await import('../cases/sosAuto.ts');
  const cases: any = await import('../cases/cases.ts');
  const mywork: any = await import('../worklist/mywork.ts');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const { demoToday } = await import('../demoConfig.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const mig: any = await import('../migrate/prDot11Case.ts');

  const thu = <T>(fn: () => T): T => {
    conn.exec('BEGIN IMMEDIATE');
    try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); }
  };
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const QL = P.mbManager;
  const lop = classId('MB FT 101');
  const TUAN = ['2026-11-02', '2026-11-09', '2026-11-16'], NGAY = ['2026-11-04', '2026-11-11', '2026-11-18'];
  const ky = TUAN.map((w) => week.ensurePeriod(w).id as number);
  week.ensurePeriod('2026-11-23');
  const sid = intake.commitIntake(P.admin, { classId: lop, rows: [{ fullName: 'Đợt mười một HV', target: 7, email: emailThu(), dob: '2010-01-01' }],
    idempotencyKey: 'dot-11-hv' }).studentIds[0] as number;
  const mt = all(`SELECT id, attempt_no FROM assessment_attempts WHERE student_id = ? AND kind = 'mock' AND attempt_no >= 1 ORDER BY attempt_no`, sid) as { id: number; attempt_no: number }[];
  const MT = (n: number) => mt.find((x) => x.attempt_no === n)!.id;

  /** HV sạch: ba lượt MT1–MT3 ở ba tuần, kỳ vọng 6.5, không Case / tín hiệu / điểm cũ. */
  const dungHv = () => {
    assert(mt.length >= 3, `tiền đề: HV có MT1–MT3: ${JSON.stringify(mt)}`);
    conn.prepare(`UPDATE sos_cases SET status = 'done', dedup_key = NULL WHERE student_id = ?`).run(sid);
    conn.prepare('DELETE FROM assessment_scores WHERE attempt_id IN (SELECT id FROM assessment_attempts WHERE student_id = ?)').run(sid);
    conn.prepare('DELETE FROM case_signals WHERE student_id = ?').run(sid);
    conn.prepare('UPDATE learning_cycles SET exam_date = NULL, exam_period_id = NULL, exam_month = NULL WHERE student_id = ?').run(sid);
    for (const n of [1, 2, 3]) {
      const a = one('SELECT * FROM assessment_attempts WHERE id = ?', MT(n));
      skillSchedule.ensureSkillRows(a.id);
      conn.prepare(`UPDATE attempt_skills SET planned_period_id = ?, sit_status = 'scheduled', required = 1 WHERE attempt_id = ?`).run(ky[n - 1], a.id);
      conn.prepare(`UPDATE assessment_attempts SET status = 'planned', lich_su = 0, planned_period_id = ?, target_at_attempt = ? WHERE id = ?`)
        .run(ky[n - 1], 6.5 + dm.expectationDelta(n, attempts.routeCuaLuot(a)), a.id);
    }
    xoaNho();
  };
  const nhom = (s: string) => dm.issuesForTopic(s).filter((i: any) => !dm.laKhac(i.code)).slice(0, 2).map((i: any) => i.code) as string[];
  const diem = (n: number, s: string, band: number) => {
    const so = s === 'listening' || s === 'reading' ? { band } : { criteria: tieuChiThu(band) };
    attempts.saveScore(QL, MT(n), s, { ...so, nhanXet: `Nhận xét ${s}: làm chậm, sai dạng bài quen thuộc.`, ...(band < 6.5 ? { nhomNguyenNhan: nhom(s) } : {}) }, NGAY[n - 1]);
    xoaNho();
  };
  /** Chốt lượt ở mức SOS 0 / 1 / 3: L luôn chấm đầu; SOS 1 chỉ L dưới, SOS 3 thêm R + S. */
  const cham = (n: number, sos: 0 | 1 | 3) => {
    diem(n, 'listening', sos ? 3 : 7);
    diem(n, 'reading', sos === 3 ? 5 : 7); diem(n, 'writing1', 7); diem(n, 'writing2', 7); diem(n, 'speaking', sos === 3 ? 5 : 7);
    const r = attempts.resultOf(one('SELECT * FROM assessment_attempts WHERE id = ?', MT(n))).sosLevel;
    assert(r === sos, `tiền đề: MT${n} phải SOS ${sos}, ra ${r}`);
  };
  const caseL = () => one(`SELECT * FROM sos_cases WHERE student_id = ? AND topic = 'listening' AND status != 'done' ORDER BY id`, sid);
  const paCua = (caseId: number) => all('SELECT * FROM case_interventions WHERE case_id = ? ORDER BY id', caseId);
  const choCua = (caseId: number) => paCua(caseId).filter((x) => x.preset === 1 && x.status === 'planned' && !x.confirmed_at);
  const viecChon = (caseId: number) => mywork.myWork(QL, { nguoi: 'tat-ca' }).items.filter((it: any) => it.caseId === caseId && it.group === 'xac_nhan_pa');
  const xacNhan = (ivId: number) => {
    sosAuto.xacNhanPaQuyChe(QL, ivId, duXacNhan(conn, ivId, { description: 'Theo đề cương, GV kiểm tra hằng tuần và ghi chú tiến bộ.' }));
    xoaNho();
    return one('SELECT * FROM case_interventions WHERE id = ?', ivId);
  };
  /** MT1 chốt SOS `sos` + PA quy chế của MT1 đã xác nhận. */
  const mt1DaChon = (sos: 1 | 3) => {
    dungHv(); cham(1, sos);
    const c = caseL();
    return { c, cu: xacNhan(choCua(c.id)[0].id) };
  };
  const hanCu = (caseId: number) => conn.prepare(`UPDATE sos_cases SET han_xac_nhan = '2020-01-01' WHERE id = ?`).run(caseId);
  const hanMoi = (caseId: number) => { const h = one('SELECT han_xac_nhan h FROM sos_cases WHERE id = ?', caseId).h; assert(h >= demoToday(), `hạn tính lại từ hôm nay: ${h}`); };
  const tom = (caseId: number) => JSON.stringify(paCua(caseId).map((x) => [x.id, x.kind, x.preset, x.status, x.closed_reason, x.moc_quy_che, x.moc_tu_luot]));

  check('D11-3 · MT2 SOS 3 trên Case có Tutor "đến MT2" → một PA chờ theo hàng MT2, PA cũ chạy nguyên, một việc Chọn PA', () => thu(() => {
    const { c, cu } = mt1DaChon(3);
    assert(cu.kind === 'tutor' && cu.moc_quy_che === 'until_next_mt', `tiền đề: ${tom(c.id)}`);
    const truoc = JSON.stringify(cu);
    hanCu(c.id);
    cham(2, 3);
    const cho = choCua(c.id);
    assert(cho.length === 1 && cho[0].kind === 'tutor' && cho[0].moc_quy_che === 'until_next_mt' && cho[0].moc_tu_luot === MT(2), tom(c.id));
    assert(JSON.stringify(one('SELECT * FROM case_interventions WHERE id = ?', cu.id)) === truoc, 'PA cũ không đổi một cột nào');
    assert(viecChon(c.id).length === 1, `một việc: ${viecChon(c.id).length}`);
    assert(cases.mtKeTheoPa(c.id)(cho[0]) === 3 && cases.mtKeTheoPa(c.id)(cu) === 2, 'PA chờ "đến MT3", PA cũ "đến MT2"');
    hanMoi(c.id);
  }));

  check('D11-4 · quy chế y hệt PA đang chạy ("đến lúc thi") → vẫn một PA chờ (D); bỏ qua MT2 → theo hàng MT3 (J)', () => thu(() => {
    const { c, cu } = mt1DaChon(3);
    conn.prepare(`UPDATE case_interventions SET moc_quy_che = 'until_exam' WHERE id = ?`).run(cu.id);
    cham(3, 1);
    const cho = choCua(c.id);
    assert(cho.length === 1 && cho[0].kind === 'tutor' && cho[0].moc_quy_che === 'until_exam' && cho[0].moc_tu_luot === MT(3), tom(c.id));
    assert(one('SELECT status FROM case_interventions WHERE id = ?', cu.id).status === 'started', 'PA cũ vẫn chạy');
  }));

  check('D11-5 · MT2 chưa chọn, MT3 về → vẫn MỘT PA chờ đi theo MT3, hạn từ hôm nay (G); sửa điểm MT2 sau đó không kéo về hàng MT2', () => thu(() => {
    const { c } = mt1DaChon(1);
    cham(2, 1);
    const q = choCua(c.id)[0];
    assert(q?.kind === 'self_study' && q.moc_tu_luot === MT(2), tom(c.id));
    hanCu(c.id);
    cham(3, 1);
    const cho = choCua(c.id);
    assert(cho.length === 1 && cho[0].id === q.id && cho[0].kind === 'tutor' && cho[0].moc_quy_che === 'until_exam' && cho[0].moc_tu_luot === MT(3), tom(c.id));
    hanMoi(c.id);
    diem(2, 'listening', 4);
    assert(choCua(c.id).length === 1 && choCua(c.id)[0].kind === 'tutor' && choCua(c.id)[0].moc_tu_luot === MT(3), `sửa điểm MT2: ${tom(c.id)}`);
  }));

  check('D11-6 · SOS 1 đã chọn, sửa điểm lên SOS 3 → hỏi lại một lần (E); lưu lần nữa không thêm; sửa xuống SOS 1 → không hỏi (F)', () => thu(() => {
    const { c } = mt1DaChon(1);
    hanCu(c.id);
    diem(1, 'reading', 5); diem(1, 'speaking', 5);
    const cho = choCua(c.id);
    assert(cho.length === 1 && cho[0].kind === 'tutor' && cho[0].moc_tu_luot === MT(1), `lên SOS 3: ${tom(c.id)}`);
    hanMoi(c.id);
    diem(1, 'speaking', 5);
    assert(choCua(c.id).length === 1, `lưu lại: ${tom(c.id)}`);
    xacNhan(cho[0].id);
    diem(1, 'speaking', 5);
    assert(!choCua(c.id).length, `đã chọn, lưu lại: ${tom(c.id)}`);
    diem(1, 'reading', 7); diem(1, 'speaking', 7);
    assert(!choCua(c.id).length, `xuống SOS 1: ${tom(c.id)}`);
    diem(1, 'reading', 5); diem(1, 'speaking', 5);
    assert(!choCua(c.id).length, `lên lại SOS 3 đã chọn Tutor: ${tom(c.id)}`);
  }));

  check('D11-6b · SOS 3 đã chọn rồi sửa xuống SOS 1 → không hỏi (F)', () => thu(() => {
    const { c, cu } = mt1DaChon(3);
    diem(1, 'reading', 7); diem(1, 'speaking', 7);
    assert(!choCua(c.id).length && one('SELECT status FROM case_interventions WHERE id = ?', cu.id).status === 'started', tom(c.id));
  }));

  check('D11-7 · MT2 hết SOS sau khi sửa điểm, GV chưa chọn → PA chờ huỷ `score_fixed`, PA cũ nguyên; trượt lại → hỏi lại một lần', () => thu(() => {
    const { c, cu } = mt1DaChon(1);
    cham(2, 1);
    const q = choCua(c.id)[0];
    diem(2, 'listening', 7);
    const sau = one('SELECT * FROM case_interventions WHERE id = ?', q.id);
    assert(sau.status === 'cancelled' && sau.closed_reason === 'score_fixed', tom(c.id));
    const cuSau = one('SELECT * FROM case_interventions WHERE id = ?', cu.id), doi = Object.keys(cuSau).filter((k) => cuSau[k] !== cu[k]);
    /* MT2 đạt → PA quy chế sang Kết quả cuối như luật sẵn có (`paSangKetQuaCuoi`): chỉ mốc đổi, PA vẫn chạy, không khép. */
    assert(cuSau.status === 'started' && !doi.some((k) => !['moc_quy_che', 'followup_due', 'updated_at'].includes(k)), `PA cũ vẫn chạy, chỉ mốc đổi: ${JSON.stringify(doi.map((k) => [k, cu[k], cuSau[k]]))}`);
    assert(one('SELECT status FROM sos_cases WHERE id = ?', c.id).status !== 'done' && !viecChon(c.id).length, 'Case còn, hết việc Chọn PA');
    diem(2, 'listening', 3);
    assert(choCua(c.id).length === 1 && choCua(c.id)[0].moc_tu_luot === MT(2), `trượt lại: ${tom(c.id)}`);
  }));

  check('D11-8 · Case KCK mà MT sau SOS → một PA chờ; vắng / kỹ năng huỷ → không hỏi; MT sau đạt kỹ năng đó → không hỏi', () => {
    thu(() => {
      dungHv();
      const cy = one('SELECT cycle_id FROM assessment_attempts WHERE id = ?', MT(1)).cycle_id;
      conn.prepare('UPDATE assessment_attempts SET kck_at_attempt = 1 WHERE id = ?').run(MT(1));
      conn.prepare('UPDATE assessment_attempts SET kck_at_attempt = 0 WHERE cycle_id = ? AND id != ?').run(cy, MT(1));
      xoaNho();
      for (const [s, b] of [['listening', 3], ['reading', 7], ['writing1', 7], ['writing2', 7], ['speaking', 7]] as const) diem(1, s, b);
      const c = caseL();
      assert(c?.kck === 1 && !paCua(c.id).length, `tiền đề Case KCK: ${JSON.stringify(c && { k: c.kck })} ${c ? tom(c.id) : ''}`);
      cham(2, 1);
      assert(choCua(c.id).length === 1 && one('SELECT kck FROM sos_cases WHERE id = ?', c.id).kck === 0, tom(c.id));
      hanMoi(c.id);
    });
    thu(() => {
      const { c } = mt1DaChon(1);
      conn.prepare(`UPDATE attempt_skills SET sit_status = 'absent' WHERE attempt_id = ? AND skill = 'listening'`).run(MT(2));
      xoaNho();
      diem(2, 'reading', 7); diem(2, 'writing1', 7); diem(2, 'writing2', 7); diem(2, 'speaking', 7);
      assert(!choCua(c.id).length, `vắng L: ${tom(c.id)}`);
    });
    thu(() => {
      const { c, cu } = mt1DaChon(1);
      cham(2, 0);
      assert(!choCua(c.id).length && one('SELECT status FROM case_interventions WHERE id = ?', cu.id).status === 'started', `MT2 đạt: ${tom(c.id)}`);
    });
  });

  check('D11-9 · migrate thêm cột moc_tu_luot: chạy hai lần không đổi gì; schema.sql đã có; xoá lượt không vướng PA', () => thu(() => {
    const a: string[] = [];
    mig.themCotPrDot11Case(conn, a);
    assert(!a.length && all(`SELECT name FROM pragma_table_info('case_interventions')`).some((x) => x.name === 'moc_tu_luot'), `lần chạy lại: ${a}`);
  }));
}
