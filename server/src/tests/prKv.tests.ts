/**
 * PR-KV (đặc tả 08/10 §3, mockup cuối khoá 2 phần 3) — panel "Kỳ vọng đầu ra · lớp": MỘT việc QL mỗi lớp BE/ELE khi MT0 đủ điểm;
 * Đạt = Overall MT0 ≥ ngưỡng (BE 4.0, ELE 4.5); Không đạt → Trung tâm (mỗi kỹ năng một Case + PA Tutor 10 buổi, Người dạy GV cũ) hoặc Học viên
 * (lý do bắt buộc, Case không PA); Lưu một lần trong một tx, theo lô.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrKvTests(t: YThucTestKit) {
  const { check, assert, conn, P, TODAY } = t;
  const d: any = await import('../../../shared/domain/index.ts');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const lenh: any = await import('../classes/lenhChuyen.ts');
  const kv: any = await import('../normal/kyVong.ts');
  const ck: any = await import('../normal/cuoiKhoa.ts');
  const mywork: any = await import('../worklist/mywork.ts');
  const metrics: any = await import('../worklist/metrics.ts');
  const nguCanh: any = await import('../platform/nguCanhRequest.ts');
  const { getConfig, setConfig } = await import('../demoConfig.ts');
  console.log('\nPR-KV · Kỳ vọng đầu ra cả lớp');

  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const maLoi = (fn: () => unknown) => { try { fn(); return null; } catch (e: any) { return { status: e?.status, msg: String(e?.message) }; } };

  const MB = get(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
  const THU_HAI = (d.tuanChonDuoc(TODAY) as string[])[0];
  let seq = 0;
  const lopMoi = (kind: string, ft: boolean, tuanHienTai: number) => {
    seq += 1;
    const bat = d.mondayOfDate(t.addDays(TODAY, -7 * (tuanHienTai - 1)));
    return (intake.createClass(P.admin, {
      code: `MB-KV${seq}`, branchId: MB, kind, isFastTrack: ft, route: ft ? 'LT1' : null, startDate: bat, startPeriodId: week.ensurePeriod(bat).id,
    }) as any).id as number;
  };
  const GV = (all(`SELECT DISTINCT ur.user_id FROM user_roles ur JOIN roles r ON r.id = ur.role_id
     WHERE r.key = 'teacher' AND ur.status = 'active' AND ur.branch_id = ? ORDER BY ur.user_id LIMIT 4`, MB)).map((r) => r.user_id as number);
  const ganGv = (lop: number, userId: number, skill: string, core = 0) => conn.prepare(
    `INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?,?,?, '2026-01-01', 'active', ?)`,
  ).run(userId, lop, skill, core, new Date().toISOString());
  const hocVien = (lop: number, ma: string) => {
    seq += 1;
    const now = new Date().toISOString();
    const sid = Number(conn.prepare(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`)
      .run(`PISA-KV${seq}`, `Hoc vien KV${seq}`, `hoc vien kv${seq}`, MB, now).lastInsertRowid);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`).run(sid, lop, TODAY, now);
    conn.prepare(`INSERT INTO learning_cycles (student_id, seq, route, programme_code, target_score, started_at, status, created_at) VALUES (?, 1, NULL, ?, NULL, ?, 'active', ?)`)
      .run(sid, ma, TODAY, now);
    return sid;
  };
  /** Ra lệnh Lên FT cho cả nhóm; `thiHanh` → thi hành ở thứ Hai. */
  const lenFt = (nguon: number, sids: number[], dich: number, thiHanh: boolean) => {
    conn.prepare(`UPDATE lenh_chuyen_lop SET trang_thai = 'huy' WHERE trang_thai = 'cho'`).run();
    const r = lenh.raLenh(P.mbManager, { lopNguonId: nguon, boiCanh: 'cuoi-khoa', tuanChung: null,
      dongs: sids.map((studentId) => ({ studentId, huong: 'fast_track', toClassId: dich, tuan: THU_HAI, mucTieu: 6 })) });
    assert(r.ok.length === sids.length, `raLenh: ${JSON.stringify(r.failed)}`);
    if (!thiHanh) return;
    const cu = getConfig('demo_date');
    setConfig('demo_date', THU_HAI);
    try { lenh.thiHanhLenhDenHan(THU_HAI); } finally { setConfig('demo_date', cu); }
  };
  /** Điểm MT0 band (W ghi W1 = W2). */
  const diemMt0 = (sid: number, b: { L: number; R: number; W: number; S: number }) => {
    const a = get(`SELECT id FROM assessment_attempts WHERE student_id = ? AND kind = 'mt0' AND status != 'cancelled'`, sid);
    assert(!!a, `HV ${sid} chưa có MT0`);
    const now = new Date().toISOString();
    for (const [k, v] of [['listening', b.L], ['reading', b.R], ['writing1', b.W], ['writing2', b.W], ['speaking', b.S]] as const) {
      conn.prepare('INSERT INTO assessment_scores (attempt_id, skill, band, entered_at) VALUES (?,?,?,?)').run(a.id, k, v, now);
    }
  };
  const viecKv = (who: any) => (mywork.myWork(who, {}).items as any[]).filter((i) => i.group === 'ky_vong_dau_ra');
  const caseKv = (sid: number) => all(`SELECT * FROM sos_cases WHERE student_id = ? AND title LIKE 'Kỳ vọng đầu ra%' ORDER BY id`, sid);
  const paCua = (caseId: number) => all('SELECT * FROM case_interventions WHERE case_id = ?', caseId);

  check('KV1 · goiYKyVong: Overall = trung bình 4 kỹ năng làm tròn 0.5; ELE ≥ 4.5, BE ≥ 4.0; kỹ năng dưới ngưỡng; thiếu một kỹ năng → Overall trên kỹ năng có band; dưới 3 kỹ năng → null', () => {
    const a = d.goiYKyVong('ELE', { listening: 5, reading: 4.5, writing: 4.5, speaking: 5.5 });
    assert(a && a.overall === 5 && a.dat === true && a.monTruot.length === 0, JSON.stringify(a));
    const b = d.goiYKyVong('ELE', { listening: 4.5, reading: 4.5, writing: 3.5, speaking: 4 });
    assert(b && b.overall === 4 && b.dat === false && b.monTruot.join() === 'writing,speaking', JSON.stringify(b));
    const c = d.goiYKyVong('BE', { listening: 4, reading: 4, writing: 3.5, speaking: 4.5 });
    assert(c && c.overall === 4 && c.dat === true && c.monTruot.length === 0, `KY-VONG-MT0: đạt → không kỹ năng trượt ${JSON.stringify(c)}`);
    assert(d.goiYKyVong('ELE', { listening: 5, reading: 5, writing: null, speaking: 5 })?.overall === 5, 'thiếu W: Overall trên 3 kỹ năng có band');
    assert(d.goiYKyVong('ELE', { listening: 5, reading: 5, writing: null, speaking: null }) === null, '2 kỹ năng → null');
    assert(d.goiYKyVong('ELE', { writing: null }) === null, 'không band nào → null');
    assert(d.goiYKyVong('FOU', { listening: 5, reading: 5, writing: 5, speaking: 5 })?.dat === true, 'OV-3b: FOU có Kết quả đầu ra (Overall > 3.5)');
  });

  /* Lớp ELE + FT, 3 em Lên FT đã chuyển: A đạt, B trượt W S, C chưa có MT0. */
  const ele = lopMoi('ELE', false, 11), ft = lopMoi('FT', true, 1);
  ganGv(ele, GV[0], 'writing'); ganGv(ele, GV[1], 'speaking');
  ganGv(ft, GV[2], 'writing2'); ganGv(ft, GV[3], 'speaking');
  const [A, B, C] = [hocVien(ele, 'ELE'), hocVien(ele, 'ELE'), hocVien(ele, 'ELE')];
  const ma = get('SELECT code FROM classes WHERE id = ?', ele).code as string;

  /* KY-VONG-MT0 (chủ SP 14/11): em đã sang FT → việc theo lớp FT em đang học (bảng Kết quả đầu ra); em MT0 đạt mốc tự Đạt, không đếm. */
  const maFt = get('SELECT code FROM classes WHERE id = ?', ft).code as string;
  /* 28/11: việc Kỳ vọng không nằm nhóm Chốt lộ trình, không mở PanelChotLoTrinh (đi theo href máy chủ). */
  check('KV2b · web: Kỳ vọng nhóm riêng, không làm tại chỗ bằng panel Chốt lộ trình', () => {
    const doc = (f: string) => fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '../../../..', 'web/src/modules/congViec', f), 'utf8');
    /* CV-1 (N107): mục riêng "Xét kỳ vọng sau lên FT" ở bảng mục chung (`MUC_CUA_LOAI`), không nhóm con ở web. */
    assert(/ky_vong_dau_ra: 'ky-vong'/.test(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '../../../..', 'shared/domain/tongQuan.ts'), 'utf8')), 'nhóm Kỳ vọng chưa tách');
    assert(!/case 'chot_len_ft': case 'ky_vong_dau_ra'/.test(doc('PanelViec.tsx')) && !/ky_vong_dau_ra\W+return it\.classId/.test(doc('lamTaiCho.ts')) && !/case 'chot_len_ft': case 'ky_vong_dau_ra': return it\.classId/.test(doc('lamTaiCho.ts')), 'Kỳ vọng còn mở PanelChotLoTrinh');
    /* CV-5a (N107, mockup v30 d27a): Kỳ vọng mở panel RIÊNG tại chỗ theo lớp nguồn (`lopNguon`), GET / PUT /classes/:nguồn/ky-vong sẵn có. */
    assert(/case 'ky_vong_dau_ra':\s*return <PanelXetKyVong/.test(doc('PanelViec.tsx')) && /case 'ky_vong_dau_ra': return !!it\.lopNguon\?\.length/.test(doc('lamTaiCho.ts')), 'Kỳ vọng chưa mở panel tại chỗ');
    assert(/\/classes\/\$\{nguon\}\/ky-vong/.test(doc('PanelXetKyVong.tsx')), 'panel không đọc / lưu đường ky-vong của lớp nguồn');
  });
  check('KV2 · việc QL: chưa HV nào đủ MT0 → không dòng; đủ MT0 → MỘT dòng mỗi lớp FT "Kỳ vọng · lớp · n HV" (N22 ② đổi tên), không dòng mỗi HV; HV tự Đạt không đếm; chỉ số = HV chưa đánh dấu; GVCN không thấy', () => {
    lenFt(ele, [A, B, C], ft, true);
    assert(!viecKv(P.mbManager).some((i) => i.classId === ft), 'chưa có MT0 mà đã có việc');
    diemMt0(A, { L: 5, R: 4.5, W: 4.5, S: 5.5 });
    diemMt0(B, { L: 4.5, R: 4.5, W: 3.5, S: 4 });
    const v = viecKv(P.mbManager).filter((i) => i.classId === ft);
    assert(v.length === 1 && v[0].key === `kyvong:${ft}` && v[0].count === 3 && v[0].studentId === null && v[0].emIds.length === 2, JSON.stringify(v));
    assert(JSON.stringify(v[0].lopNguon) === JSON.stringify([ele]), `lopNguon (panel tại chỗ CV-5a): ${JSON.stringify(v[0].lopNguon)}`);
    assert(v[0].moTaMay === `Head chọn Đạt hay Không đạt kỳ vọng đầu ra cho 3 HV đã lên **${maFt}**, theo điểm MT0. 1 HV chờ điểm MT0.`, `N623 Mô tả: ${v[0].moTaMay}`);
    assert(v[0].tieuDe === `Xét kỳ vọng sau lên FT · ${ma} · 3 HV` && v[0].classCode === ma && v[0].href === `/hoc-vien/lop/${ft}?che-do=ket-qua` && v[0].reason === `lên ${maFt} · Chờ MT0 1 HV`, JSON.stringify(v[0]));
    assert(!viecKv(P.mbManager).some((i) => /^ky_vong:/.test(i.key)), 'còn dòng mỗi HV cũ');
    const ids = metrics.metricSet(P.mbManager, 'hv-len-ft-chua-ky-vong', {}).ids as number[];
    assert([B, C].every((x) => ids.includes(x)) && !ids.includes(A), `chỉ số: ${ids}`);
    assert(!viecKv(P.cpManager).some((i) => i.classId === ft), 'QL CP thấy việc MB');
  });

  check('KV3 · GET panel: ngưỡng ELE 4.5, điền sẵn A Đạt · B Không đạt Trung tâm W S · C Chờ MT0; GV cũ theo kỹ năng; lớp FT', () => {
    const r = kv.panelKyVong(P.mbManager, ele);
    assert(r.lop.code === ma && r.nguong === 4.5 && r.lopFt.join() === get('SELECT code FROM classes WHERE id = ?', ft).code, JSON.stringify(r.lop) + r.nguong + r.lopFt);
    const em = (sid: number) => r.em.find((x: any) => x.id === sid);
    assert(em(A).mt0.overall === 5 && em(A).goiY.dat === true && em(A).ketLuan?.tuDong === true, JSON.stringify(em(A)));   // KY-VONG-MT0: tự Đạt
    assert(em(B).mt0.overall === 4 && em(B).goiY.dat === false && em(B).goiY.monTruot.join() === 'writing,speaking', JSON.stringify(em(B)));
    assert(em(C).mt0 === null && em(C).goiY === null, JSON.stringify(em(C)));
    assert(r.gvCu.writing === get('SELECT full_name FROM users WHERE id = ?', GV[0]).full_name && r.gvCu.speaking, JSON.stringify(r.gvCu));
  });

  check('KV4 · Học viên thiếu lý do → 400, KHÔNG ghi gì (một tx); HV chưa đủ MT0 → 400; GVCN / QL chi nhánh khác → 403', () => {
    const truoc = all('SELECT student_id FROM lo_trinh_tiep_theo WHERE class_id = ? AND ky_vong_dat IS NOT NULL', ele).length;
    const e1 = maLoi(() => kv.luuKyVong(P.mbManager, ele, { dong: [
      { sid: A, dat: true }, { sid: B, dat: false, nguyenNhan: 'hoc_sinh', mon: ['writing'], lyDo: '  ' }] }));
    assert(e1?.status === 400 && /lý do/i.test(e1.msg), JSON.stringify(e1));
    const e2 = maLoi(() => kv.luuKyVong(P.mbManager, ele, { dong: [{ sid: C, dat: true }] }));
    assert(e2?.status === 400 && /MT0/.test(e2.msg), JSON.stringify(e2));
    const e3 = maLoi(() => kv.luuKyVong(P.mbManager, ele, { dong: [{ sid: B, dat: false, nguyenNhan: 'trung_tam', mon: [] }] }));
    assert(e3?.status === 400, `Trung tâm không kỹ năng: ${JSON.stringify(e3)}`);
    assert(all('SELECT student_id FROM lo_trinh_tiep_theo WHERE class_id = ? AND ky_vong_dat IS NOT NULL', ele).length === truoc, 'lỗi mà vẫn ghi');
    assert(maLoi(() => kv.luuKyVong(P.cpManager, ele, { dong: [{ sid: A, dat: true }] }))?.status === 403, 'QL CP');
    assert(maLoi(() => kv.panelKyVong(P.normalCoreTeacher, ele))?.status === 403, 'GVCN đọc panel');
  });

  check('KV5 · Lưu: A Đạt không tạo gì; B Trung tâm W S → 2 Case + PA Tutor 10 buổi (Người dạy GV cũ, chủ Case GVBM lớp FT); dòng việc còn 1 HV "Chờ MT0 1 HV"; lưu lại không nhân đôi', () => {
    const r = kv.luuKyVong(P.mbManager, ele, { dong: [{ sid: A, dat: true }, { sid: B, dat: false, nguyenNhan: 'trung_tam', mon: ['writing', 'speaking'] }] });
    assert(r.luu === 2 && r.taoCase === 2, JSON.stringify(r));
    assert(caseKv(A).length === 0, 'A đạt mà có Case');
    const cs = caseKv(B);
    assert(cs.length === 2, JSON.stringify(cs));
    const w = cs.find((c) => c.category === 'writing2'), s = cs.find((c) => c.category === 'speaking');
    assert(w?.owner_user_id === GV[2] && s?.owner_user_id === GV[3], `chủ Case: ${w?.owner_user_id} ${s?.owner_user_id}`);
    const pw = paCua(w.id), ps = paCua(s.id);
    assert(pw.length === 1 && pw[0].kind === 'tutor' && pw[0].so_buoi === 10 && pw[0].performer_user_id === GV[0], JSON.stringify(pw));
    assert(ps.length === 1 && ps[0].performer_user_id === GV[1], JSON.stringify(ps));
    const lt = get('SELECT * FROM lo_trinh_tiep_theo WHERE student_id = ? AND class_id = ?', B, ele);
    assert(lt.ky_vong_dat === 0 && lt.ky_vong_nguyen_nhan === 'trung_tam' && lt.ky_vong_mon === '["writing","speaking"]', JSON.stringify(lt));
    const v = viecKv(P.mbManager).filter((i) => i.classId === ft);
    assert(v.length === 1 && v[0].count === 3 && v[0].emIds.length === 1 && v[0].reason === `lên ${maFt} · Chờ MT0 1 HV`, JSON.stringify(v));
    const r2 = kv.luuKyVong(P.mbManager, ele, { dong: [{ sid: B, dat: false, nguyenNhan: 'trung_tam', mon: ['writing', 'speaking'] }] });
    assert(r2.taoCase === 0 && caseKv(B).length === 2, `lưu lại: ${JSON.stringify(r2)}`);
  });

  check('KV5b · VH3 #5: B Không đạt · TT (W S) → Đạt: Case W máy tạo chưa ghi nhận HUỶ (đóng `ky_vong_doi`, PA huỷ), Case S đã có ghi nhận GIỮ + báo; Hoàn tác `dao` trả DB y như trước; người khác 403', () => {
    const cs = caseKv(B);
    const w = cs.find((c) => c.category === 'writing2'), s = cs.find((c) => c.category === 'speaking');
    conn.prepare(`INSERT INTO case_milestones (case_id, kind, occurred_on, note, created_by, created_at) VALUES (?, 'ghi_chu', ?, 'GV đã gặp HV', ?, ?)`).run(s.id, '2026-09-14', GV[3], '2026-09-14T03:00:00Z');
    const BO = new Set(['audit_logs', 'ghi_dao', 'demo_config']);
    const bang = (all(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'`) as any[]).map((r) => r.name as string).filter((b) => !BO.has(b));
    const chup = () => new Map(bang.map((b) => [b, JSON.stringify(all(`SELECT rowid AS __r, * FROM "${b}" ORDER BY rowid`))]));
    const truoc = chup();
    const r: any = kv.voiHoanTacKyVong(P.mbManager, { bang: 'classes', id: ele }, [B], [ele], () => kv.luuKyVong(P.mbManager, ele, { dong: [{ sid: B, dat: true }] }));
    const w2 = get('SELECT status, system_close_reason FROM sos_cases WHERE id = ?', w.id), s2 = get('SELECT status FROM sos_cases WHERE id = ?', s.id);
    assert(r.huyCase === 1 && w2.status === 'done' && w2.system_close_reason === 'ky_vong_doi' && paCua(w.id).every((x: any) => x.status === 'cancelled'), `W huỷ: ${JSON.stringify([r, w2, paCua(w.id)])}`);
    assert(s2.status !== 'done' && /Còn 1 Case Kỳ vọng đã có ghi nhận/.test(r.luuY ?? ''), `S giữ + báo: ${JSON.stringify([s2, r.luuY])}`);
    assert(r.dao && maLoi(() => kv.hoanTacKyVong(P.cpManager, r.dao))?.status === 403, 'người khác 403');
    kv.hoanTacKyVong(P.mbManager, r.dao);
    const khac = bang.filter((b) => truoc.get(b) !== chup().get(b));
    assert(!khac.length, `Hoàn tác còn khác: ${khac.join(', ')}`);
    /* rà #2596 ①: Không đạt · TT → Đạt (huỷ) → Không đạt lại → tạo lại Case + PA Tutor (Case huỷ `ky_vong_doi` không chặn). */
    const r1: any = kv.luuKyVong(P.mbManager, ele, { dong: [{ sid: B, dat: true }] });
    assert(r1.huyCase === 1, `Đạt huỷ W: ${JSON.stringify(r1)}`);
    const r3: any = kv.luuKyVong(P.mbManager, ele, { dong: [{ sid: B, dat: false, nguyenNhan: 'trung_tam', mon: ['writing', 'speaking'] }] });
    const wMoi = caseKv(B).filter((c) => c.category === 'writing2' && c.status !== 'done');
    assert(r3.taoCase === 1 && wMoi.length === 1 && wMoi[0].id !== w.id && paCua(wMoi[0].id).length === 1 && paCua(wMoi[0].id)[0].kind === 'tutor', `Không đạt lại → Case W mới + PA Tutor: ${JSON.stringify([r3, wMoi])}`);
    conn.prepare(`DELETE FROM case_milestones WHERE case_id = ? AND kind = 'ghi_chu'`).run(s.id);
  });

  check('KV6 · C có MT0 trượt → Học viên có phương án, Tutor 0 buổi: KHÔNG Case (N17 · N163 0 rõ ràng); hết HV → dòng việc mất', () => {
    diemMt0(C, { L: 4, R: 4, W: 4, S: 4.5 });
    kv.luuKyVong(P.mbManager, ele, { dong: [{ sid: C, dat: false, nguyenNhan: 'hoc_sinh', mon: ['listening', 'reading'], lyDo: 'Nghỉ 5 buổi cuối khoá', tutor: 0 }] });
    assert(caseKv(C).length === 0, JSON.stringify(caseKv(C)));
    assert(get('SELECT ky_vong_ghi_chu FROM lo_trinh_tiep_theo WHERE student_id = ? AND class_id = ?', C, ele).ky_vong_ghi_chu === 'Nghỉ 5 buổi cuối khoá', 'lý do');
    assert(!viecKv(P.mbManager).some((i) => i.classId === ft), 'hết HV mà còn việc');
  });

  check('KV7 · lệnh chưa thi hành: lưu chỉ ghi kết luận; thi hành → Case Trung tâm có PA, Học viên Tutor 0 không Case (N17 · N163)', () => {
    const ele2 = lopMoi('ELE', false, 11), ft2 = lopMoi('FT', true, 1);
    ganGv(ele2, GV[0], 'reading');
    const [X, Y] = [hocVien(ele2, 'ELE'), hocVien(ele2, 'ELE')];
    lenFt(ele2, [X, Y], ft2, false);
    diemMt0(X, { L: 4.5, R: 3.5, W: 4, S: 4.5 });   // 4.125 → 4.0 < 4.5 (KY-VONG-MT0: đạt thì không ghi Không đạt được)
    diemMt0(Y, { L: 4, R: 4, W: 4, S: 4 });
    const r = kv.luuKyVong(P.mbManager, ele2, { dong: [
      { sid: X, dat: false, nguyenNhan: 'trung_tam', mon: ['reading'] }, { sid: Y, dat: false, nguyenNhan: 'hoc_sinh', mon: [], lyDo: 'Gia đình chuyển nhà', tutor: 0 }] });
    assert(r.taoCase === 0 && caseKv(X).length === 0 && caseKv(Y).length === 0, `chưa sang FT mà có Case: ${JSON.stringify(r)}`);
    const cu = getConfig('demo_date');
    setConfig('demo_date', THU_HAI);
    try { lenh.thiHanhLenhDenHan(THU_HAI); } finally { setConfig('demo_date', cu); }
    const cx = caseKv(X), cy = caseKv(Y);
    assert(cx.length === 1 && paCua(cx[0].id).length === 1 && paCua(cx[0].id)[0].performer_user_id === GV[0], JSON.stringify(cx));
    assert(cy.length === 0, JSON.stringify(cy));
  });

  check('KV8 · lớp 40 HV: Lưu một lần ≤ 200 câu SQL, mỗi HV Trung tâm 2 Case có PA', () => {
    const be = lopMoi('BE', false, 11), ft3 = lopMoi('FT', true, 1);
    ganGv(be, GV[0], 'writing'); ganGv(be, GV[1], 'speaking');
    const ds = Array.from({ length: 40 }, () => hocVien(be, 'BE'));
    lenFt(be, ds, ft3, true);
    for (const sid of ds) diemMt0(sid, { L: 4, R: 4, W: 3, S: 3.5 });
    const truoc = nguCanh.soCauSql();
    const r = kv.luuKyVong(P.mbManager, be, { dong: ds.map((sid) => ({ sid, dat: false, nguyenNhan: 'trung_tam', mon: ['writing', 'speaking'] })) });
    const n = nguCanh.soCauSql() - truoc;
    assert(r.taoCase === 80 && n <= 200, `câu SQL ${n}, Case ${r.taoCase}`);
    assert(all(`SELECT iv.id FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id WHERE sc.student_id IN (${ds.join(',')}) AND iv.kind = 'tutor' AND iv.so_buoi = 10`).length === 80, 'PA');
  });

  check('KV9 · KY-VONG-MT0: MT0 đạt mốc (không kỹ năng dưới ngưỡng) → Học viên / Trung tâm đều 400, không ghi, không Case; Đạt lưu được', () => {
    const ele3 = lopMoi('ELE', false, 11), ft4 = lopMoi('FT', true, 1);
    const D = hocVien(ele3, 'ELE');
    lenFt(ele3, [D], ft4, true);
    diemMt0(D, { L: 5, R: 5, W: 5, S: 5 });
    for (const x of [{ nguyenNhan: 'trung_tam' }, { nguyenNhan: 'hoc_sinh', lyDo: 'Phụ huynh xin học chậm' }, { nguyenNhan: 'hoc_sinh', mon: ['reading'], lyDo: 'x' }]) {
      const e = maLoi(() => kv.luuKyVong(P.mbManager, ele3, { dong: [{ sid: D, dat: false, ...x }] }));
      assert(e?.status === 400 && /đã đạt mốc/.test(e.msg), JSON.stringify(e));
    }
    assert(!get('SELECT 1 FROM lo_trinh_tiep_theo WHERE student_id = ? AND ky_vong_dat IS NOT NULL', D) && caseKv(D).length === 0, 'lỗi mà vẫn ghi');
    assert(kv.luuKyVong(P.mbManager, ele3, { dong: [{ sid: D, dat: true }] }).luu === 1, 'Đạt');
  });

  check('KV10 · hồ sơ HV (ghiKetLuanFt) xét theo MT0, không đòi bài Final: Học viên không gửi kỹ năng → kỹ năng MT0 dưới ngưỡng; không gửi số buổi → Case + PA Tutor mặc định 5 (N163, PTA chốt); MT0 đạt mốc → Không đạt 400 (KY-VONG-MT0); chưa đủ MT0 → 400', () => {
    const ele4 = lopMoi('ELE', false, 11), ft5 = lopMoi('FT', true, 1);
    const [E, F, G] = [hocVien(ele4, 'ELE'), hocVien(ele4, 'ELE'), hocVien(ele4, 'ELE')];
    lenFt(ele4, [E, F, G], ft5, true);
    assert(!get(`SELECT 1 FROM assessment_attempts WHERE student_id = ? AND kind = 'final'`, E), 'tiền đề: HV chưa có bài Final');
    diemMt0(E, { L: 4.5, R: 4.5, W: 3, S: 4.5 });   // 4.125 → 4.0 < 4.5 (4.25 → 4.5 = đạt, KY-VONG-MT0)
    diemMt0(F, { L: 5, R: 5, W: 5, S: 5 });
    const r = ck.ghiKetLuanFt(P.mbManager, E, { dat: false, nguyenNhan: 'hoc_sinh', ghiChu: 'Nghỉ nhiều buổi', mon: [] });
    const ce = caseKv(E);
    assert(r.taoCaseTutor === 1 && r.mon.join() === 'writing' && ce.length === 1 && paCua(ce[0].id)[0]?.so_buoi === d.tutorHvMacDinh() && d.tutorHvMacDinh() === 5,
      `${JSON.stringify(r)} · ${JSON.stringify(ce.map((c) => paCua(c.id)))}`);
    assert(get('SELECT ky_vong_tutor FROM lo_trinh_tiep_theo WHERE student_id = ? AND class_id = ?', E, ele4).ky_vong_tutor === 5, 'lưu số buổi mặc định');
    const r0 = ck.ghiKetLuanFt(P.mbManager, E, { dat: false, nguyenNhan: 'hoc_sinh', ghiChu: 'Nghỉ nhiều buổi', tutor: 0 });
    assert(r0.huyCase === 1 && caseKv(E).every((c) => c.status === 'done'), `gửi 0 rõ ràng → huỷ Case chưa ghi nhận: ${JSON.stringify(r0)}`);
    /* KY-VONG-MT0: F đạt mốc → Không đạt bị chặn. */
    const e1 = maLoi(() => ck.ghiKetLuanFt(P.mbManager, F, { dat: false, nguyenNhan: 'hoc_sinh', ghiChu: 'Nghỉ nhiều buổi' }));
    assert(e1?.status === 400 && /đã đạt mốc/.test(e1.msg) && caseKv(F).length === 0, JSON.stringify(e1));
    const e2 = maLoi(() => ck.ghiKetLuanFt(P.mbManager, G, { dat: true }));
    assert(e2?.status === 400 && /MT0/.test(e2.msg), JSON.stringify(e2));
  });
  check('R2-C11 · `dat: null` bỏ kết luận Kỳ vọng (Đạt / Không đạt → chưa kết luận), có thể đánh lại; Case đã tạo giữ nguyên', () => {
    const eleC = lopMoi('ELE', false, 11), ftC = lopMoi('FT', true, 1);
    const [E] = [hocVien(eleC, 'ELE')];
    lenFt(eleC, [E], ftC, true);
    diemMt0(E, { L: 4.5, R: 4.5, W: 3, S: 4.5 });
    const kv = () => get('SELECT ky_vong_dat d, ky_vong_nguyen_nhan n, ky_vong_ghi_chu g FROM lo_trinh_tiep_theo WHERE student_id = ?', E);
    ck.ghiKetLuanFt(P.mbManager, E, { dat: false, nguyenNhan: 'hoc_sinh', ghiChu: 'Nghỉ nhiều buổi', mon: [] });
    assert(kv()?.d === 0, 'tiền đề: Không đạt');
    const r = ck.ghiKetLuanFt(P.mbManager, E, { dat: null });
    assert(r.dat === null && kv().d === null && kv().n === null && kv().g === null, JSON.stringify(kv()));
    assert(ck.ghiKetLuanFt(P.mbManager, E, { dat: null }).dat === null, 'bỏ lần hai không lỗi');
    ck.ghiKetLuanFt(P.mbManager, E, { dat: false, nguyenNhan: 'hoc_sinh', ghiChu: 'Đánh lại', mon: [] });
    assert(kv().d === 0 && kv().g === 'Đánh lại', 'đánh lại được');
    assert(maLoi(() => ck.ghiKetLuanFt(P.coreTeacher, E, { dat: null }))?.status === 403, 'GVCN 403');
  });
  check('KV11 · HV đã chuyển FT → FT: chủ Case Kỳ vọng theo lớp FT HV ĐANG học, không theo lenh.lop_dich_id', () => {
    const ele5 = lopMoi('ELE', false, 11), ftA = lopMoi('FT', true, 1), ftB = lopMoi('FT', true, 1);
    ganGv(ele5, GV[0], 'writing'); ganGv(ftA, GV[2], 'writing2'); ganGv(ftB, GV[3], 'writing2');
    const H = hocVien(ele5, 'ELE');
    lenFt(ele5, [H], ftA, true);
    diemMt0(H, { L: 4, R: 4, W: 3, S: 4 });
    conn.prepare(`UPDATE enrollments SET status = 'transferred' WHERE student_id = ? AND class_id = ?`).run(H, ftA);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`).run(H, ftB, TODAY, new Date().toISOString());
    kv.luuKyVong(P.mbManager, ele5, { dong: [{ sid: H, dat: false, nguyenNhan: 'trung_tam', mon: ['writing'] }] });
    const cs = caseKv(H);
    assert(cs.length === 1 && cs[0].owner_user_id === GV[3], `chủ Case ${cs[0]?.owner_user_id}, cần GVBM lớp FT đang học ${GV[3]} (lớp cũ ${GV[2]})`);
  });

  check('KV12 · HV đang có Case mở cùng kỹ năng: Case kỳ vọng bị bỏ qua và luuKyVong trả boQua = số HV', () => {
    const ele6 = lopMoi('ELE', false, 11), ft6 = lopMoi('FT', true, 1);
    ganGv(ft6, GV[2], 'writing2'); ganGv(ft6, GV[3], 'speaking');
    const [J, K] = [hocVien(ele6, 'ELE'), hocVien(ele6, 'ELE')];
    lenFt(ele6, [J, K], ft6, true);
    diemMt0(J, { L: 4, R: 4, W: 3, S: 3 });
    diemMt0(K, { L: 4, R: 4, W: 3, S: 3 });
    const cyc = get(`SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active' AND route IS NOT NULL`, J).id as number;
    conn.prepare(`INSERT INTO sos_cases (student_id, cycle_id, topic, category, origin_kind, detected_at, status, dedup_key, title, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)`)
      .run(J, cyc, 'speaking', 'speaking', 'mock', TODAY, 'in_progress', d.caseDedupKey({ category: 'speaking', studentId: J, cycleId: cyc }), 'Case Mock đang mở', new Date().toISOString());
    const r = kv.luuKyVong(P.mbManager, ele6, { dong: [J, K].map((sid) => ({ sid, dat: false, nguyenNhan: 'trung_tam', mon: ['writing', 'speaking'] })) });
    assert(r.taoCase === 3 && r.boQua === 1, `taoCase/boQua: ${JSON.stringify(r)}`);
  });
  check('KV13 · MT0 thiếu kỹ năng (HV không thi W): Overall trên kỹ năng có band, kỹ năng thiếu không vào "trượt"; chỉ W1 = W chưa thi; < 3 kỹ năng → Chờ MT0; BE 4.0 / ELE 4.5', () => {
    const ele7 = lopMoi('ELE', false, 11), ft7 = lopMoi('FT', true, 1);
    const [M, N, Q, R, T] = [hocVien(ele7, 'ELE'), hocVien(ele7, 'ELE'), hocVien(ele7, 'ELE'), hocVien(ele7, 'ELE'), hocVien(ele7, 'ELE')];
    lenFt(ele7, [M, N, Q, R, T], ft7, true);
    const diemMot = (sid: number, b: Record<string, number>) => {
      const a = get(`SELECT id FROM assessment_attempts WHERE student_id = ? AND kind = 'mt0' AND status != 'cancelled'`, sid);
      for (const [k, v] of Object.entries(b)) conn.prepare('INSERT INTO assessment_scores (attempt_id, skill, band, entered_at) VALUES (?,?,?,?)').run(a.id, k, v, new Date().toISOString());
    };
    diemMot(M, { listening: 5, reading: 4.5, speaking: 5 });              // (a) 14.5/3 → 5.0 ≥ 4.5
    diemMot(N, { listening: 4, reading: 4.5, speaking: 4 });              // (b) 12.5/3 → 4.0 < 4.5
    diemMot(Q, { listening: 4.5, reading: 4.5, speaking: 4.5, writing1: 5 });   // (c) chỉ W1 → W chưa thi, 3 band
    diemMot(T, { listening: 5, speaking: 5, writing1: 5 });                     // (c') 2 band + W1 lẻ → Chờ MT0
    const em = (sid: number) => kv.panelKyVong(P.mbManager, ele7).em.find((x: any) => x.id === sid);
    assert(em(M).goiY?.dat === true && em(M).mt0.overall === 5 && em(M).mt0.writing === null && em(M).goiY.monTruot.length === 0, `(a) ${JSON.stringify(em(M))}`);
    assert(em(N).goiY?.dat === false && em(N).mt0.overall === 4 && em(N).goiY.monTruot.join() === 'listening,speaking', `(b) ${JSON.stringify(em(N))}`);
    assert(em(Q).mt0?.overall === 4.5 && em(Q).mt0.writing === null && em(Q).goiY.dat === true, `(c) ${JSON.stringify(em(Q))}`);
    assert(em(T).mt0 === null && em(T).goiY === null, `(c') 2 kỹ năng: ${JSON.stringify(em(T))}`);
    assert(em(R).mt0 === null && em(R).goiY === null, `(d) ${JSON.stringify(em(R))}`);
    const r = kv.luuKyVong(P.mbManager, ele7, { dong: [
      { sid: M, dat: true }, { sid: N, dat: false, nguyenNhan: 'hoc_sinh', lyDo: 'Không thi Writing' }, { sid: Q, dat: true }] });
    assert(r.luu === 3, JSON.stringify(r));
    assert(get('SELECT ky_vong_mon FROM lo_trinh_tiep_theo WHERE student_id = ? AND class_id = ?', N, ele7).ky_vong_mon === '["listening","speaking"]', '(b) kỹ năng trượt chỉ gồm môn có band');
    const e = maLoi(() => kv.luuKyVong(P.mbManager, ele7, { dong: [{ sid: R, dat: true }] }));
    assert(e?.status === 400 && /ít nhất 3 kỹ năng/.test(e.msg), `(d) ${JSON.stringify(e)}`);
    assert(maLoi(() => kv.luuKyVong(P.mbManager, ele7, { dong: [{ sid: T, dat: true }] }))?.status === 400, `(c') 2 kỹ năng không lưu được`);
    /* (e) cùng band, khác ngưỡng: 11.5/3 → 4.0 */
    const b3 = { listening: 4, reading: 4, writing: null, speaking: 3.5 };
    assert(d.goiYKyVong('BE', b3)?.dat === true && d.goiYKyVong('ELE', b3)?.dat === false && d.goiYKyVong('ELE', b3)?.monTruot.join() === 'listening,reading,speaking', '(e)');
  });

  check('N163 · Không đạt · Học viên có số buổi Tutor (mặc định 5, không quá mốc): vượt mốc / số lẻ / chữ → 400 không ghi; 0 → không Case; 3 → Case + PA Tutor 3 buổi mỗi kỹ năng trượt; về 0 → huỷ Case chưa ghi nhận; lệnh chưa thi hành → thi hành tạo Case 3 buổi', () => {
    const ele3 = lopMoi('ELE', false, 11), ft3 = lopMoi('FT', true, 1);
    const [X, Y, Z] = [hocVien(ele3, 'ELE'), hocVien(ele3, 'ELE'), hocVien(ele3, 'ELE')];
    lenFt(ele3, [X, Y], ft3, true);
    for (const s of [X, Y]) diemMt0(s, { L: 4.5, R: 4.5, W: 3.5, S: 4 });   // W S trượt
    const moc = d.mocThuong().khongDatKyVong.tutor as number;
    const hs = (sid: number, tutor: unknown) => ({ sid, dat: false, nguyenNhan: 'hoc_sinh', mon: [], lyDo: 'Nghỉ nhiều buổi', tutor });
    const lt = (sid: number) => get('SELECT * FROM lo_trinh_tiep_theo WHERE student_id = ? AND class_id = ?', sid, ele3);
    for (const sai of [moc + 1, -1, 2.5, '3']) {
      const e = maLoi(() => kv.luuKyVong(P.mbManager, ele3, { dong: [{ sid: X, dat: true }, hs(Y, sai)] }));
      assert(e?.status === 400 && /số buổi Kèm 1-1 với GV/.test(e.msg), `tutor ${JSON.stringify(sai)}: ${JSON.stringify(e)}`);
    }
    assert([X, Y].every((x) => (lt(x)?.ky_vong_dat ?? null) === null), 'lỗi mà vẫn ghi');
    const r0 = kv.luuKyVong(P.mbManager, ele3, { dong: [hs(X, 0)] });
    assert(r0.taoCase === 0 && caseKv(X).length === 0 && lt(X).ky_vong_tutor === 0, `0 buổi: ${JSON.stringify([r0, lt(X)])}`);
    const r3 = kv.luuKyVong(P.mbManager, ele3, { dong: [hs(Y, 3)] });
    const cy = caseKv(Y);
    assert(r3.taoCase === 2 && cy.length === 2 && cy.every((c) => paCua(c.id).length === 1 && paCua(c.id)[0].kind === 'tutor' && paCua(c.id)[0].so_buoi === 3), `3 buổi: ${JSON.stringify([r3, cy.map((c) => paCua(c.id))])}`);
    assert(lt(Y).ky_vong_tutor === 3 && lt(Y).ky_vong_ghi_chu === 'Nghỉ nhiều buổi', JSON.stringify(lt(Y)));
    assert(kv.panelKyVong(P.mbManager, ele3).em.find((x: any) => x.id === Y).ketLuan.tutor === 3, 'panel đọc lại số buổi');
    /* Chủ SP 08/12: mặc định 5 buổi (không quá mốc) — panel điền sẵn `tutorHvMacDinh()`. */
    assert(d.TUTOR_HV_MAC_DINH === 5 && d.tutorHvMacDinh() === Math.min(5, moc), `mặc định: ${d.tutorHvMacDinh()} / mốc ${moc}`);
    const doc = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '../../../..', 'web/src/modules/congViec/PanelXetKyVong.tsx'), 'utf8');
    assert(/tutorHvMacDinh\(\)/.test(doc), 'panel chưa điền sẵn số buổi mặc định');
    const r5 = kv.luuKyVong(P.mbManager, ele3, { dong: [hs(X, d.tutorHvMacDinh())] });
    assert(r5.taoCase === 2 && caseKv(X).every((c) => paCua(c.id)[0].so_buoi === d.tutorHvMacDinh()), `mặc định 5 buổi: ${JSON.stringify(r5)}`);
    kv.luuKyVong(P.mbManager, ele3, { dong: [hs(X, 0)] });
    const rMoc = kv.luuKyVong(P.mbManager, ele3, { dong: [hs(X, moc)] });
    assert(rMoc.taoCase === 2 && caseKv(X).filter((c) => c.status !== 'done').every((c) => paCua(c.id)[0].so_buoi === moc), `đúng mốc ${moc}: ${JSON.stringify(rMoc)}`);
    const rVe0 = kv.luuKyVong(P.mbManager, ele3, { dong: [hs(X, 0)] });
    assert(rVe0.huyCase === 2 && caseKv(X).every((c) => c.status === 'done'), `về 0 huỷ Case: ${JSON.stringify(rVe0)}`);
    lenFt(ele3, [Z], ft3, false);
    diemMt0(Z, { L: 4.5, R: 4.5, W: 3.5, S: 4 });
    assert(kv.luuKyVong(P.mbManager, ele3, { dong: [hs(Z, 3)] }).taoCase === 0 && caseKv(Z).length === 0, 'chưa sang FT mà có Case');
    const cu = getConfig('demo_date');
    setConfig('demo_date', THU_HAI);
    try { lenh.thiHanhLenhDenHan(THU_HAI); } finally { setConfig('demo_date', cu); }
    const cz = caseKv(Z);
    assert(cz.length === 2 && cz.every((c) => paCua(c.id)[0]?.so_buoi === 3), `thi hành → Case 3 buổi: ${JSON.stringify(cz.map((c) => paCua(c.id)))}`);
  });

  check('N178 · Không đạt kỳ vọng → MỘT việc lẻ "Trao đổi với PH · kết luận FT" cho TVV + chuông; chốt lại không trùng; Đạt / bỏ kết luận → Dừng hẳn (hệ thống), Không đạt lại → mở lại việc cũ; việc đã xong giữ; Hoàn tác xoá việc vừa sinh', () => {
    const eleN = lopMoi('ELE', false, 11), ftN = lopMoi('FT', true, 1);
    const [E, G] = [hocVien(eleN, 'ELE'), hocVien(eleN, 'ELE')];
    const TVV = get(`SELECT ur.user_id u FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users x ON x.id = ur.user_id
      WHERE r.key = 'consultant' AND ur.status = 'active' AND x.status = 'active' AND (ur.branch_id = ? OR ur.branch_id IS NULL) ORDER BY ur.user_id LIMIT 1`, MB).u as number;
    conn.prepare('UPDATE students SET consultant_user_id = ? WHERE id IN (?, ?)').run(TVV, E, G);
    lenFt(eleN, [E, G], ftN, true);
    diemMt0(E, { L: 4.5, R: 4.5, W: 3, S: 4.5 });
    diemMt0(G, { L: 4.5, R: 4.5, W: 3, S: 4.5 });
    const viec = (s: number) => all(`SELECT id, title, assignee_user_id u, progress, hang_muc, created_by FROM tasks WHERE tuyen_loai = 'ket_luan_ft' AND tuyen_khoa = ?`, s);
    const lyDo = (id: number) => get(`SELECT reason FROM task_history WHERE task_id = ? AND field = 'progress' ORDER BY id DESC LIMIT 1`, id)?.reason;
    ck.ghiKetLuanFt(P.mbManager, E, { dat: false, nguyenNhan: 'hoc_sinh', ghiChu: 'Nghỉ nhiều buổi', tutor: 0 });
    let v = viec(E);
    assert(v.length === 1 && v[0].title === `Trao đổi với PH · kết luận FT · ${get('SELECT full_name n FROM students WHERE id = ?', E).n}` && v[0].u === TVV
      && v[0].progress === 'not_started' && v[0].hang_muc === 'bao-ph' && v[0].created_by === P.mbManager.userId, `sinh việc: ${JSON.stringify(v)}`);
    assert(get(`SELECT 1 FROM task_students WHERE task_id = ? AND student_id = ?`, v[0].id, E), 'việc gắn HV');
    assert(get(`SELECT 1 FROM notifications WHERE user_id = ? AND entity_type = 'task' AND entity_id = ?`, TVV, v[0].id), 'chuông TVV');
    const id = v[0].id;
    ck.ghiKetLuanFt(P.mbManager, E, { dat: false, nguyenNhan: 'hoc_sinh', ghiChu: 'Sửa lý do', tutor: 0 });
    kv.luuKyVong(P.mbManager, eleN, { dong: [{ sid: E, dat: false, nguyenNhan: 'hoc_sinh', lyDo: 'Panel', tutor: 0 }] });
    assert(viec(E).length === 1, `chốt lại không trùng: ${JSON.stringify(viec(E))}`);
    ck.ghiKetLuanFt(P.mbManager, E, { dat: true });
    v = viec(E);
    assert(v.length === 1 && v[0].progress === 'stopped' && lyDo(id) === 'he_thong', `Đạt → dừng: ${JSON.stringify(v)}`);
    ck.ghiKetLuanFt(P.mbManager, E, { dat: false, nguyenNhan: 'hoc_sinh', ghiChu: 'Lại', tutor: 0 });
    v = viec(E);
    assert(v.length === 1 && v[0].id === id && v[0].progress === 'not_started', `Không đạt lại → mở lại việc cũ: ${JSON.stringify(v)}`);
    ck.ghiKetLuanFt(P.mbManager, E, { dat: null });
    assert(viec(E)[0].progress === 'stopped', 'bỏ kết luận → dừng');
    conn.prepare(`UPDATE tasks SET progress = 'done' WHERE id = ?`).run(id);
    ck.ghiKetLuanFt(P.mbManager, E, { dat: false, nguyenNhan: 'hoc_sinh', ghiChu: 'Lần 3', tutor: 0 });
    ck.ghiKetLuanFt(P.mbManager, E, { dat: true });
    assert(viec(E).length === 1 && viec(E)[0].progress === 'done', `việc đã xong giữ nguyên: ${JSON.stringify(viec(E))}`);
    const r: any = kv.voiHoanTacKyVong(P.mbManager, { bang: 'students', id: G }, [G], [], () => ck.ghiKetLuanFt(P.mbManager, G, { dat: false, nguyenNhan: 'hoc_sinh', ghiChu: 'x', tutor: 0 }));
    assert(viec(G).length === 1 && r.dao, 'tiền đề: G có việc');
    kv.hoanTacKyVong(P.mbManager, r.dao);
    assert(viec(G).length === 0 && !get(`SELECT 1 FROM notifications WHERE entity_type = 'task' AND title LIKE ?`, `%kết luận FT · ${get('SELECT full_name n FROM students WHERE id = ?', G).n}`), 'Hoàn tác xoá việc + chuông');
  });

  const { runPrKyVongMt0Tests } = await import('./prKyVongMt0.tests.ts');
  await runPrKyVongMt0Tests(t, { d, kv, ck, lopMoi, hocVien, lenFt, diemMt0, viecKv, caseKv, paCua, get, all, maLoi, ganGv, GV, mt0Mod: await import('../fasttrack/mt0.ts'), loadPrincipal: (await import('../permissions.ts')).loadPrincipal,
    thiHanh: () => { const cu = getConfig('demo_date'); setConfig('demo_date', THU_HAI); try { lenh.thiHanhLenhDenHan(THU_HAI); } finally { setConfig('demo_date', cu); } } });
}
