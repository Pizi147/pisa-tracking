/**
 * PHÉP KIỂM CV-M2b (kế hoạch `docs/superpowers/plans/2026-12-01-cong-viec-v30.md` mục 4 — từng họ việc; N103 · N106 · N108):
 *  · mô tả lập sẵn việc chính SOS: + kỳ vọng tiếp theo + việc từng vai (một câu cho mọi lượt, không theo số lượt);
 *  · "Vừa xong 7 ngày" (đường riêng, chỉ gọi khi mở mục): việc của tôi xong trong 7 ngày;
 *  · Ghi nhanh Kết quả PA lô: điều web (CV-2) dựa vào ở đường ghi một PA — nhận xét 8–200, PA lỗi không chặn PA khác, sửa riêng sau.
 * Mọi ghi trong giao dịch huỷ (không đổi dữ liệu cho tệp sau).
 */
import nodeFs from 'node:fs';
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrCvM2bTests(t: YThucTestKit) {
  const { check, checkAsync, assert, conn, P, TODAY } = t as any;
  const domain: any = await import('../../../shared/domain/index.ts');
  const cases: any = await import('../cases/cases.ts');
  const ph: any = await import('../yThuc/phoiHop.ts');
  const gvMod: any = await import('../worklist/giaoViec.ts');
  const vxMod: any = await import('../phanTich/viecDaXong.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { TRAN_VUA_XONG, TRAN_HOAN_THANH } = await import('./tocDoDuong.ts');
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
    assert(/^- Kỳ vọng tiếp theo: MT\d+ · (W\d [A-Z]{3} · )?\*\*\d/m.test(s), `thiếu kỳ vọng tiếp theo:\n${s}`);
    assert(/^- \*\*(GVCN|TVV|CX\/GĐCN):\*\* \S/m.test(s), `thiếu dòng việc theo vai:\n${s}`);
    /* Chủ SP 03/12: ĐÚNG mẫu mockup v30 `MO_TA_SOS` — câu đầu "**HV** đang ở trạng thái **SOS n** sau **MTn · W…**." + danh sách (Overall: từng kỹ năng −thiếu / đạt kỳ vọng). */
    assert(/^\*\*[^*]+\*\* đang ở trạng thái \*\*SOS \d( \(tạm\))?\*\* sau \*\*MT\d+( · W\d [A-Z]{3})?\*\*\.$/m.test(s), `câu đầu sai mẫu:\n${s}`);
    assert(/^- Overall \*\*[\d.—]+:\*\* .*(\*\*−\d|đạt kỳ vọng)/m.test(s), `dòng Overall sai mẫu:\n${s}`);
    assert(!/Thiếu: |\(thiếu /.test(s), `còn kiểu cũ:\n${s}`);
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
  /** Lúc chuyển chủ SAU lần ghi vừa rồi (PTA rà #2907 (5): so thời điểm, không so ngày) — cách 1 giây để không trùng mili giây. */
  const sauGhi = () => new Date(Date.now() + 1000).toISOString();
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

  check(`CVM2b-3 · Ghi nhanh: nhận xét ≥ ${domain.CHU_TOI_THIEU_CASE} · ≤ trần kỹ thuật (N138) kiểm ở máy chủ (sai → 400, không ghi); không quyền → 403 từng PA`, () => thu(() => {
    const a = taoPa(3);
    assert(domain.CHU_TOI_THIEU_CASE === 8, `tối thiểu ${domain.CHU_TOI_THIEU_CASE}`);
    assert(ghi(P.lrTeacher, a, 'partial', 'Ngắn 7c') === 400, 'nhận xét < 8 ký tự');
    assert(ghi(P.lrTeacher, a, 'partial', 'x'.repeat(domain.TRAN_CHU_DAI + 1)) === 400, 'nhận xét > trần kỹ thuật');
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

  /* VX-DU (PTA 02/12): "Vừa xong 7 ngày" đủ loại — Kết quả PA (kỳ đã ghi), việc chấm (lớp × tuần × người, xong khi đủ ô), việc tay Hoàn thành. */
  const vxCua = (p: any) => dem(() => vxMod.vuaXongCuaToi(p) as any[]);
  const khongAiKhac = (key: string, uid: number) => {
    for (const [ten, q] of Object.entries(P) as [string, any][]) {
      if (q.userId === uid) continue;
      assert(!vxCua(q).x.some((v: any) => v.key === key), `${ten} thấy việc vừa xong của người khác (${key})`);
    }
  };
  check('CVM2b-7 · Vừa xong: kỳ Kết quả PA đã ghi → dòng `action:{PA}` nhóm Kết quả PA của người giữ việc; người khác không thấy', () => thu(() => {
    const a = taoPa(7);
    assert(!vxCua(P.lrTeacher).x.some((v: any) => v.key === `action:${a}`), 'chưa ghi mà đã vừa xong');
    assert(ghi(P.lrTeacher, a, 'partial', CHUNG) === 200, 'ghi Kết quả PA');
    const { x, n } = vxCua(P.lrTeacher);
    const d = x.find((v: any) => v.key === `action:${a}`);
    assert(d && d.group === 'ghi_ket_qua_pa' && d.ownerId === P.lrTeacher.userId && d.xong === TODAY && /^Ghi kết quả PA/.test(d.tieuDe) && d.studentId != null && d.paId === a && d.caseId != null,
      `thiếu dòng Kết quả PA: ${JSON.stringify(d ?? x.map((v: any) => v.key))}`);
    assert(domain.nhomViecCua(d.group) === 'case-hoc-thuat', `nhóm ${domain.nhomViecCua(d.group)}`);
    assert(n <= TRAN_VUA_XONG, `${n} câu > ${TRAN_VUA_XONG}`);
    khongAiKhac(`action:${a}`, P.lrTeacher.userId);
  }));

  check('CVM2b-7b · A3 T10: A ghi kỳ rồi Case sang GV B (đổi GV + mốc chuyển sau hạn kỳ) → "Vừa xong" của A có dòng, của B không (F05)', () => thu(() => {
    const a = taoPa(71);
    conn.prepare('UPDATE case_interventions SET action_due = ? WHERE id = ?').run(domain.addDaysIso(TODAY, -3), a);
    assert(ghi(P.lrTeacher, a, 'partial', CHUNG) === 200, 'A ghi Kết quả PA');
    const B = [P.sTeacher, P.w1Teacher, P.w2Teacher].find((q: any) => q.userId !== P.lrTeacher.userId);
    const caseId = (conn.prepare('SELECT case_id FROM case_interventions WHERE id = ?').get(a) as any).case_id as number;
    /* đổi GV Listening lớp sang B (người giữ hôm nay = B) + B nhận Case (chủ + mốc `chuyen_lop:moc` hôm nay, như `giaoChuCase`) */
    conn.prepare(`UPDATE teacher_assignments SET user_id = ? WHERE class_id = ? AND skill = 'listening'`).run(B.userId, lop);
    conn.prepare('UPDATE sos_cases SET owner_user_id = ? WHERE id = ?').run(B.userId, caseId);
    conn.prepare('UPDATE case_interventions SET performer_user_id = ? WHERE id = ?').run(B.userId, a);
    conn.prepare(`INSERT INTO viec_han_lan (loai, viec_id, han_cu, han_moi, mac_dinh, boi, luc, nguoi_cu, ngay) VALUES ('chuyen_lop:moc', ?, NULL, ?, 0, NULL, ?, ?, ?)`)
      .run(caseId, TODAY, sauGhi(), P.lrTeacher.userId, TODAY);
    xoaNho();
    assert(vxCua(P.lrTeacher).x.some((v: any) => v.key === `action:${a}`), 'A mất dòng kỳ A đã ghi');
    assert(!vxCua(B).x.some((v: any) => v.key === `action:${a}`), 'B thấy kỳ A đã ghi');
  }));

  check('CVM2b-7e · N219 A2 (PTA 14/12): A ghi kỳ TRƯỚC hạn rồi Case sang B cũng trước hạn (chủ lúc hạn = B) → "Vừa xong" của A còn dòng, B không nhận công', () => thu(() => {
    const a = taoPa(73);
    conn.prepare('UPDATE case_interventions SET action_due = ? WHERE id = ?').run(domain.addDaysIso(TODAY, 3), a);
    assert(ghi(P.lrTeacher, a, 'partial', CHUNG) === 200, 'A ghi Kết quả PA');
    const B = [P.sTeacher, P.w1Teacher, P.w2Teacher].find((q: any) => q.userId !== P.lrTeacher.userId);
    const caseId = (conn.prepare('SELECT case_id FROM case_interventions WHERE id = ?').get(a) as any).case_id as number;
    conn.prepare(`UPDATE teacher_assignments SET status = 'ended', effective_to = ? WHERE class_id = ? AND skill = 'listening' AND status = 'active'`).run(domain.addDaysIso(TODAY, -1), lop);
    conn.prepare(`INSERT INTO teacher_assignments (class_id, user_id, skill, is_core, status, effective_from, created_at) VALUES (?, ?, 'listening', 0, 'active', ?, ?)`).run(lop, B.userId, TODAY, NOW);
    conn.prepare('UPDATE sos_cases SET owner_user_id = ? WHERE id = ?').run(B.userId, caseId);
    conn.prepare('UPDATE case_interventions SET performer_user_id = ? WHERE id = ?').run(B.userId, a);
    conn.prepare(`INSERT INTO viec_han_lan (loai, viec_id, han_cu, han_moi, mac_dinh, boi, luc, nguoi_cu, ngay) VALUES ('chuyen_lop:moc', ?, NULL, ?, 0, NULL, ?, ?, ?)`)
      .run(caseId, TODAY, sauGhi(), P.lrTeacher.userId, TODAY);
    xoaNho();
    assert(vxCua(P.lrTeacher).x.some((v: any) => v.key === `action:${a}`), 'A mất dòng kỳ A đã ghi trước hạn');
    assert(!vxCua(B).x.some((v: any) => v.key === `action:${a}`), 'B nhận công kỳ A đã ghi');
  }));

  check('CVM2b-7f · PTA rà #2907 (5): Case sang B SÁNG, B ghi kỳ CHIỀU cùng ngày, rồi Case sang C → kỳ của B (chủ lúc ghi theo thời điểm), A / C không nhận', () => thu(() => {
    const a = taoPa(74);
    conn.prepare('UPDATE case_interventions SET action_due = ? WHERE id = ?').run(domain.addDaysIso(TODAY, 3), a);
    const B = [P.sTeacher, P.w1Teacher, P.w2Teacher].find((q: any) => q.userId !== P.lrTeacher.userId);
    const caseId = (conn.prepare('SELECT case_id FROM case_interventions WHERE id = ?').get(a) as any).case_id as number;
    conn.prepare(`UPDATE teacher_assignments SET status = 'ended', effective_to = ? WHERE class_id = ? AND skill = 'listening' AND status = 'active'`).run(domain.addDaysIso(TODAY, -1), lop);
    conn.prepare(`INSERT INTO teacher_assignments (class_id, user_id, skill, is_core, status, effective_from, created_at) VALUES (?, ?, 'listening', 0, 'active', ?, ?)`).run(lop, B.userId, TODAY, NOW);
    conn.prepare('UPDATE sos_cases SET owner_user_id = ? WHERE id = ?').run(B.userId, caseId);
    conn.prepare('UPDATE case_interventions SET performer_user_id = ? WHERE id = ?').run(B.userId, a);
    conn.prepare(`INSERT INTO viec_han_lan (loai, viec_id, han_cu, han_moi, mac_dinh, boi, luc, nguoi_cu, ngay) VALUES ('chuyen_lop:moc', ?, NULL, ?, 0, NULL, ?, ?, ?)`)
      .run(caseId, TODAY, new Date(Date.now() - 1000).toISOString(), P.lrTeacher.userId, TODAY);
    xoaNho();
    assert(ghi(loadPrincipal(B.userId), a, 'partial', CHUNG) === 200, 'B ghi Kết quả PA');
    const C = [P.sTeacher, P.w1Teacher, P.w2Teacher].find((q: any) => q.userId !== P.lrTeacher.userId && q.userId !== B.userId);
    conn.prepare('UPDATE sos_cases SET owner_user_id = ? WHERE id = ?').run(C.userId, caseId);
    conn.prepare('UPDATE case_interventions SET performer_user_id = ? WHERE id = ?').run(C.userId, a);
    conn.prepare(`UPDATE teacher_assignments SET user_id = ? WHERE class_id = ? AND skill = 'listening' AND status = 'active'`).run(C.userId, lop);
    conn.prepare(`INSERT INTO viec_han_lan (loai, viec_id, han_cu, han_moi, mac_dinh, boi, luc, nguoi_cu, ngay) VALUES ('chuyen_lop:moc', ?, NULL, ?, 0, NULL, ?, ?, ?)`)
      .run(caseId, TODAY, sauGhi(), B.userId, TODAY);
    xoaNho();
    assert(vxCua(B).x.some((v: any) => v.key === `action:${a}`), 'B mất dòng kỳ B ghi sau lúc chuyển cùng ngày');
    assert(![P.lrTeacher, C].some((q: any) => vxCua(q).x.some((v: any) => v.key === `action:${a}`)), 'A / C nhận công kỳ B ghi');
  }));

  check('CVM2b-7c · F05:PA người giữ KHÁC chủ Case (GVBM C) — Case chuyển X→B sau kỳ C đã ghi → "Vừa xong" của C vẫn có dòng, X không (mốc chuyển chỉ cho PA theo chủ)', () => thu(() => {
    const a = taoPa(72);
    conn.prepare('UPDATE case_interventions SET action_due = ? WHERE id = ?').run(domain.addDaysIso(TODAY, -3), a);
    assert(ghi(P.lrTeacher, a, 'partial', CHUNG) === 200, 'C ghi Kết quả PA');
    const [B, X] = [P.sTeacher, P.w1Teacher, P.w2Teacher].filter((q: any) => q.userId !== P.lrTeacher.userId);
    const caseId = (conn.prepare('SELECT case_id FROM case_interventions WHERE id = ?').get(a) as any).case_id as number;
    /* GVBM Listening vẫn là C (người giữ PA); chỉ chủ Case đổi X → B, mốc hôm nay */
    conn.prepare('UPDATE sos_cases SET owner_user_id = ? WHERE id = ?').run(B.userId, caseId);
    conn.prepare(`INSERT INTO viec_han_lan (loai, viec_id, han_cu, han_moi, mac_dinh, boi, luc, nguoi_cu, ngay) VALUES ('chuyen_lop:moc', ?, NULL, ?, 0, NULL, ?, ?, ?)`)
      .run(caseId, TODAY, NOW, X.userId, TODAY);
    xoaNho();
    assert(vxCua(P.lrTeacher).x.some((v: any) => v.key === `action:${a}`), 'C (người giữ PA) mất dòng kỳ đã ghi');
    assert(!vxCua(X).x.some((v: any) => v.key === `action:${a}`), 'chủ cũ X nhận dòng PA không theo chủ');
  }));

  check('CVM2b-8 · Vừa xong: việc chấm (lớp × tuần × người) xong khi ĐỦ ô, ngày xong = ô cuối; còn một ô trống → không; người khác không thấy', () => thu(() => {
    const ids = new Set((Object.values(P) as any[]).map((q) => q.userId));
    const g = (conn.prepare(`SELECT n.nguoi, a.class_id AS lop, n.tuan, COUNT(*) AS so FROM nghia_vu n JOIN assessment_attempts a ON a.id = CAST(substr(n.khoa, 5, instr(substr(n.khoa, 5), ':') - 1) AS INTEGER)
        WHERE n.loai = 'bai' AND n.khong_tinh IS NULL AND n.s_cheo = 0 AND n.nguoi IS NOT NULL AND n.tuan IS NOT NULL GROUP BY 1, 2, 3 HAVING COUNT(*) >= 2 ORDER BY COUNT(*) DESC`).all() as any[])
      .find((r) => ids.has(r.nguoi));
    assert(g, 'seed: không có việc chấm ≥ 2 ô của tài khoản kiểm');
    const p = (Object.values(P) as any[]).find((q) => q.userId === g.nguoi);
    const o = `n.loai = 'bai' AND n.khong_tinh IS NULL AND n.s_cheo = 0 AND n.nguoi = ? AND n.tuan = ?
      AND (SELECT a.class_id FROM assessment_attempts a WHERE a.id = CAST(substr(n.khoa, 5, instr(substr(n.khoa, 5), ':') - 1) AS INTEGER)) = ?`;
    conn.prepare(`UPDATE nghia_vu AS n SET han = ?, xong_luc = ? WHERE ${o}`).run(TODAY, domain.addDaysIso(TODAY, -2), g.nguoi, g.tuan, g.lop);
    conn.prepare(`UPDATE nghia_vu SET xong_luc = ? WHERE id = (SELECT MAX(n.id) FROM nghia_vu n WHERE ${o})`).run(TODAY, g.nguoi, g.tuan, g.lop);
    const lay = () => vxCua(p).x.filter((v: any) => v.group === 'score' && v.classId === g.lop && v.tuanThi === g.tuan);
    const ds = lay();
    assert(ds.length === 1 && ds[0].key.startsWith(`score:${g.lop}|`) && ds[0].key.endsWith(`|u${g.nguoi}`) && ds[0].ownerId === g.nguoi && ds[0].xong === TODAY
      && /^Nhập điểm /.test(ds[0].tieuDe) && ds[0].soBai === g.so, `dòng chấm: ${JSON.stringify(ds)}`);
    assert(domain.nhomViecCua(ds[0].group) === 'case-hoc-thuat', 'nhóm Học thuật');
    khongAiKhac(ds[0].key, g.nguoi);
    conn.prepare(`UPDATE nghia_vu SET xong_luc = NULL WHERE id = (SELECT MIN(n.id) FROM nghia_vu n WHERE ${o})`).run(g.nguoi, g.tuan, g.lop);
    assert(lay().length === 0, 'còn ô trống mà đã vừa xong');
  }));

  check('CVM2b-9 · Vừa xong: việc tay Hoàn thành → dòng `mgmt:{id}` (hạng mục giữ); mở lại / ngoài 7 ngày → không; người khác không thấy', () => thu(() => {
    const t0 = (conn.prepare(`SELECT id, assignee_user_id AS u FROM tasks WHERE kind = 'branch_ops' AND progress NOT IN ('done', 'stopped') AND assignee_user_id IS NOT NULL ORDER BY id`).all() as any[])
      .find((r) => (Object.values(P) as any[]).some((q) => q.userId === r.u));
    assert(t0, 'seed: không có việc tay giao cho tài khoản kiểm');
    const p = (Object.values(P) as any[]).find((q) => q.userId === t0.u);
    conn.prepare(`UPDATE tasks SET progress = 'done', completed_at = ?, hang_muc = 'bc-ph' WHERE id = ?`).run(`${TODAY}T03:00:00.000Z`, t0.id);
    const d = vxCua(p).x.find((v: any) => v.key === `mgmt:${t0.id}`);
    assert(d && d.group === 'mgmt' && d.ownerId === t0.u && d.xong === TODAY && d.hangMuc === 'bc-ph', `dòng việc tay: ${JSON.stringify(d)}`);
    khongAiKhac(`mgmt:${t0.id}`, t0.u);
    conn.prepare(`UPDATE tasks SET completed_at = ? WHERE id = ?`).run(`${domain.addDaysIso(TODAY, -9)}T03:00:00.000Z`, t0.id);
    assert(!vxCua(p).x.some((v: any) => v.key === `mgmt:${t0.id}`), 'xong 9 ngày trước vẫn hiện');
    conn.prepare(`UPDATE tasks SET progress = 'doing', completed_at = NULL WHERE id = ?`).run(t0.id);
    assert(!vxCua(p).x.some((v: any) => v.key === `mgmt:${t0.id}`), 'mở lại vẫn hiện');
  }));

  /* VX-WEB (PTA 02/12): mục "Vừa xong" của Công việc gọi `GET /my-work/vua-xong` CHỈ khi mở mục, giữ việc vừa xong trong phiên chưa có ở máy chủ. */
  await checkAsync('CVM2b-10 · web Vừa xong: gộp việc trong phiên (trước) + máy chủ đúng tab, không trùng khoá; chỉ gọi khi mở mục; dùng lại bản đã tải; mọi cách xem (N274)', async () => {
    const fs = await import('node:fs');
    const nguon = (f: string) => fs.readFileSync(new URL(`../../../../${f}`, import.meta.url), 'utf8');
    const { gopVuaXong } = await import('../../../web/src/modules/congViec/vuaXong.ts');
    const d = (key: string, group: string) => ({ key, group }) as any;
    const g = gopVuaXong([d('a:1', 'score')], [d('a:1', 'score'), d('action:2', 'ghi_ket_qua_pa'), d('mgmt:3', 'mgmt')], (x: any) => x.group !== 'mgmt');
    assert(g.map((x: any) => x.key).join() === 'a:1,action:2', `gộp: ${g.map((x: any) => x.key)}`);
    assert(gopVuaXong([d('a:1', 'score')], null, () => true).length === 1, 'chưa tải: chỉ việc trong phiên');
    const ds = nguon('web/src/modules/congViec/DanhSachViec.tsx');
    /* N142 (v34): "Vừa xong 7 ngày" → "Đã hoàn thành" 30 ngày (`/my-work/da-xong`) — vẫn chỉ gọi khi mở mục / đang tìm, một người (tôi / người đang xem). */
    assert(/gopVuaXong\(phien, dx\.tai\.ds, dx\.loc\)/.test(ds) || /gopVuaXong\(vuaXong\.filter/.test(nguon('web/src/modules/congViec/HoTroHocVienTab.tsx')),
      'việc trong phiên đứng đầu, gộp với máy chủ');   // v35 L22: ghép ở trang (`ganDay`) — việc xong ≤ 7 ngày vào cuối đúng mục
    assert(/path\.startsWith\('\/my-work\/da-xong'\)/.test(nguon('web/src/lib/useApi.ts')), 'bản vừa tải dùng lại như /my-work (5 phút, ghi thì vô hiệu)');
    const tab = nguon('web/src/modules/congViec/HoTroHocVienTab.tsx');
    /* v35 L21: không còn mục gập — chỉ gọi khi lọc Đã hoàn thành / Tất cả hoặc đang tìm; Chưa hoàn thành: null. */
    assert(/useDaXong\(coMucDx && taiXong \? /.test(tab) && tab.includes("const taiXong = xemXong || (dangTim && ttChon === 'chua');"), 'chỉ gọi khi lọc có việc xong / đang tìm (Chưa hoàn thành: null)');
    /* N274 (PR-59, thay "chỉ danh sách của một người"): mọi cách xem có Đã hoàn thành — quản lý xem nhiều người gửi `nguoi` (máy chủ trả theo phạm vi); Admin (tab Admin) vẫn có. */
    assert(!/coDaXong/.test(tab) && /qsDx\.set\('nguoi', nguoi\)/.test(tab) && /if \(chiChamDiem\) qsDx\.set\('tabAdmin', '1'\)/.test(tab), 'Đã hoàn thành mọi cách xem (N274); Admin (tab Admin) có Đã hoàn thành');
    assert(/ngoai\.current\.set\(x\.key, x\)/.test(tab), 'bấm dòng máy chủ trả (không có trong /my-work) vẫn mở panel');
  });

  /* Chủ SP 03/12: "xếp lịch họp với HV thôi nhé không phải với PH" — N509: cả hai mã họp SOS đều gặp HV, ở Mô tả SOS + việc Meeting. */
  check('CVM2b-12 · Meeting CX/GĐCN theo loại: Mô tả SOS "CVXL xếp lịch để GĐCN/CX meeting với HV", cả mã cũ (N509); việc Meeting mang cờ `coPh`; web không còn câu cứng "HV / PH"', () => {
    const gv: any = gvMod;
    for (const [kind, voi, coPh] of [['cx_meeting_student', 'HV', false], ['cx_meeting_family', 'HV', false]] as const) {   // N509
      const x = conn.prepare(`SELECT x.id, x.attempt_id FROM sos_coordination_actions x JOIN students s ON s.id = x.student_id AND s.archived_at IS NULL
          WHERE x.kind = ? AND x.status != 'removed' ORDER BY x.id LIMIT 1`).get(kind) as any;
      if (!x) continue;
      xoaNho();
      const s = ph.moTaSosTuDong([x.attempt_id]).get(x.attempt_id) as string;
      assert(s.includes(`- **GĐCN/CX:** meeting với ${voi} để nắm nguyện vọng`) && s.includes(`- **CVXL:** xếp lịch để GĐCN/CX meeting với ${voi}.`), `${kind}: dòng meeting sai:\n${s}`);
      const m = conn.prepare('SELECT id FROM meeting_phan WHERE phoi_hop_id = ? ORDER BY id LIMIT 1').get(x.id) as any;
      if (m) assert(gv.xemGiaoViec(P.admin, 'meeting', m.id).meeting?.coPh === coPh, `${kind}: coPh phải ${coPh}`);
    }
    const web = nodeFs.readFileSync('web/src/modules/congViec/PanelMeeting.tsx', 'utf8');
    assert(!web.includes('HV / PH'), 'PanelMeeting: không câu cứng (N296: câu meeting đọc ở Mô tả việc chính)');
  });

  check('CVM2b-11 · web Vừa xong (PTA chốt XM): cột Hạn dòng xong = NGÀY XONG (✓ một lần ở đầu tên — v34 b2) (dd/mm/yy — N176, không chữ "Đã lưu"); tab hết việc mở vẫn có mục Vừa xong 7 ngày', () => {
    const fs = nodeFs;
    const ds = fs.readFileSync(new URL('../../../../web/src/modules/congViec/DanhSachViec.tsx', import.meta.url), 'utf8');
    const han = ds.slice(ds.indexOf('export function HanA'), ds.indexOf('const MuiDi'));
    assert(/if \(daXong\) return .*ngayHan\(it\.xong \?\? homNay/.test(han) && !/Đã lưu/.test(han), 'HanA: dòng xong ghi ngày xong, không "Đã lưu"');
    const tab = fs.readFileSync(new URL('../../../../web/src/modules/congViec/HoTroHocVienTab.tsx', import.meta.url), 'utf8');
    /* v35 L21 · L22: lọc có việc xong (Đã hoàn thành / Tất cả) mà hết việc mở vẫn vẽ danh sách (cụm "Hoàn thành hơn 1 tuần"). */
    assert(/\(mucHien\.length > 0 \|\| \(coMucDx && tt !== 'chua'\) \|\|/.test(tab), 'tab rỗng vẫn vẽ danh sách (việc đã hoàn thành) dưới trạng thái rỗng');
  });

  /* CV-M2b (PTA 02/12): khối Kết quả / ghi chú của việc chính SOS (`sos`) + việc tay (`van_hanh`) — cùng `PUT /giao-viec/:loai/:id/chu`, đọc cùng câu sẵn có. */
  const ht: any = await import('../worklist/hoanThanh.ts');
  const sc: any = await import('../yThuc/sosCha.ts');
  const mg: any = await import('../worklist/mgmttasks.ts');
  const ma = (fn: () => unknown): number => { try { fn(); return 200; } catch (e: any) { return e?.status ?? 500; } };
  check('CVM2b-5 · Kết quả việc chính SOS: GVCN / Head ghi, đọc lại trong việc chính + khối việc con, lịch sử; 409 chữ cũ; người khác 403; khối khác 400', () => thu(() => {
    const ids = (conn.prepare(`SELECT DISTINCT attempt_id AS id FROM sos_coordination_actions WHERE status != 'removed' ORDER BY attempt_id`).all() as any[]).map((r) => r.id as number);
    let nguoi: any = null; let aid = 0;
    for (const p of Object.values(P) as any[]) { const c = [...sc.chaCuaLuot(ids, p).values()].find((x: any) => x.coTheSua); if (c) { nguoi = p; aid = c.attemptId; break; } }
    assert(nguoi, 'seed: không ai sửa được việc chính SOS');
    assert(sc.chaCuaLuot([aid], nguoi).get(aid).ketQua === null, 'chưa có Kết quả');
    const { x: r, n } = dem(() => ht.suaKetQuaRieng(nguoi, 'sos', aid, { khoi: 'ket_qua', noiDung: '  Đã gọi PH, hẹn meeting thứ Năm  ', noiDungCu: '' }));
    assert(r.ketQua?.noiDung === 'Đã gọi PH, hẹn meeting thứ Năm' && r.lichSuMoi.length === 1, JSON.stringify(r));
    assert(n <= TRAN_HOAN_THANH.chuRieng, `ghi Kết quả SOS ${n} câu > ${TRAN_HOAN_THANH.chuRieng}`);
    const c = sc.chaCuaLuot([aid], nguoi).get(aid);
    assert(c.ketQua?.noiDung === 'Đã gọi PH, hẹn meeting thứ Năm' && c.lichSu.some((l: any) => l.truong === 'ket_qua'), 'đọc lại + lịch sử');
    assert(ma(() => ht.suaKetQuaRieng(nguoi, 'sos', aid, { khoi: 'ket_qua', noiDung: 'Khác', noiDungCu: '' })) === 409, 'chữ cũ lệch → 409');
    assert(ma(() => ht.suaKetQuaRieng(nguoi, 'sos', aid, { khoi: 'mo_ta', noiDung: 'x', noiDungCu: '' })) === 400, 'khối khác → 400');
    const ngoai = (Object.values(P) as any[]).find((p) => !sc.chaCuaLuot([aid], p).get(aid)?.coTheSua);
    assert(ngoai && ma(() => ht.suaKetQuaRieng(ngoai, 'sos', aid, { khoi: 'ket_qua', noiDung: 'x', noiDungCu: 'Đã gọi PH, hẹn meeting thứ Năm' })) === 403, 'người không sửa được → 403');
    const xoa = ht.suaKetQuaRieng(nguoi, 'sos', aid, { khoi: 'ket_qua', noiDung: '', noiDungCu: 'Đã gọi PH, hẹn meeting thứ Năm' });
    assert(xoa.ketQua === null && sc.chaCuaLuot([aid], nguoi).get(aid).ketQua === null, 'xoá chữ → không còn Kết quả');
    console.log(`    ghi Kết quả việc chính SOS: ${n} câu`);
  }));

  check('CVM2b-6 · Kết quả việc tay: người được giao ghi, chi tiết việc trả `ketQua` + lịch sử; người không cập nhật được → 403', () => thu(() => {
    const ds = conn.prepare(`SELECT id, assignee_user_id AS u FROM tasks WHERE progress NOT IN ('done', 'stopped') AND assignee_user_id IS NOT NULL ORDER BY id`).all() as any[];
    let nguoi: any = null; let tid = 0;
    for (const t of ds) { const p = (Object.values(P) as any[]).find((x) => x.userId === t.u); if (p && mg.mgmtTaskDetail(p, t.id).coTheSuaKetQua) { nguoi = p; tid = t.id; break; } }
    assert(nguoi, 'seed: không có việc tay giao cho tài khoản kiểm');
    const { x: r, n } = dem(() => ht.suaKetQuaRieng(nguoi, 'van_hanh', tid, { khoi: 'ket_qua', noiDung: 'Đã nộp bảng tổng hợp cho Head', noiDungCu: null }));
    assert(r.ketQua?.noiDung === 'Đã nộp bảng tổng hợp cho Head', JSON.stringify(r));
    assert(n <= TRAN_HOAN_THANH.chuRieng, `ghi Kết quả việc tay ${n} câu > ${TRAN_HOAN_THANH.chuRieng}`);
    const d = mg.mgmtTaskDetail(nguoi, tid);
    assert(d.ketQua?.noiDung === 'Đã nộp bảng tổng hợp cho Head' && d.lichSu.some((l: any) => l.truong === 'ket_qua'), 'chi tiết đọc lại + lịch sử');
    const ngoai = (Object.values(P) as any[]).find((p) => { try { return !mg.ketQuaVh(p, tid).coThe; } catch { return true; } });
    assert(ngoai && ma(() => ht.suaKetQuaRieng(ngoai, 'van_hanh', tid, { khoi: 'ket_qua', noiDung: 'x', noiDungCu: 'Đã nộp bảng tổng hợp cho Head' })) === 403, 'người không cập nhật được → 403');
    console.log(`    ghi Kết quả việc tay: ${n} câu`);
  }));

  check('S8 · chuông việc tay: người phụ trách mở `?viec=mgmt:<id>`, người theo dõi / người giao mở `?theo-doi=van_hanh:<id>` (không "đã xong hoặc không còn")', () => thu(() => {
    const v = conn.prepare(`SELECT id, assignee_user_id AS u FROM tasks WHERE assignee_user_id IS NOT NULL AND cha_loai IS NULL ORDER BY id LIMIT 1`).get() as any;
    assert(v, 'seed: không có việc tay có người phụ trách');
    const khac = (Object.values(P) as any[]).find((p) => p.userId !== v.u)!.userId;
    const ra = gvMod.baoTheoDoiLo('van_hanh', [{ id: v.id, suKien: 'xong', tieuDe: 'S8', khoa: 's8', them: [khac] }], 0).get(v.id);
    assert(ra?.has(v.u) && ra.has(khac), `người nhận: ${JSON.stringify([...(ra ?? [])])}`);
    const duong = (u: number) => (conn.prepare(`SELECT duong FROM notifications WHERE user_id = ? AND dedup_key = ?`).get(u, `gv:van_hanh:${v.id}:xong:s8`) as any)?.duong;
    assert(duong(v.u) === `/cong-viec?viec=mgmt:${v.id}`, `người phụ trách: ${duong(v.u)}`);
    assert(duong(khac) === `/cong-viec?theo-doi=van_hanh:${v.id}`, `người khác: ${duong(khac)}`);
  }));
}
