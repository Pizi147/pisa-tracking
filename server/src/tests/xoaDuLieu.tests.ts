/**
 * PHÉP KIỂM PR-XOA — lưu trữ tự động khi thôi học, xoá học viên, xoá tài khoản (chỉ Quản trị hệ thống).
 * Harness (`check`, `assert`, dữ liệu demo) do `run.ts` sở hữu và truyền vào.
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runXoaDuLieuTests(t: YThucTestKit) {
  const { check, assert, conn, P, TODAY, addDays, seedMax } = t;

  const fsMod = await import('node:fs');
  const pathMod = await import('node:path');
  const { fileURLToPath } = await import('node:url');
  const { default: SqliteDb } = await import('libsql');
  const migrateMod = await import('../migrate.ts');
  const week = await import('../platform/week.ts');
  const intake = await import('../classes/intake.ts');
  const studentsSvc = await import('../students/students.ts');
  const transitionSvc = await import('../classes/transition.ts');
  const luuTruSvc = await import('../classes/luuTru.ts');
  const loTrinhTiepSvc = await import('../classes/loTrinhTiep.ts');
  const REPO = pathMod.resolve(fileURLToPath(new URL('../../../../', import.meta.url)));
  const SCHEMA = fsMod.readFileSync(pathMod.join(REPO, 'server/src/schema.sql'), 'utf8');

  const MB = (conn.prepare(`SELECT id FROM branches WHERE code = 'MB'`).get() as any).id as number;
  const thuHai = week.mondayOf(TODAY);
  let seq = 0;

  /** Lớp thường FOU của MB, tuần hiện tại = `tuan` (9 = đã hết chương trình 8 tuần). */
  function taoLop(tuan: number): number {
    seq += 1;
    const batDau = addDays(thuHai, -7 * (tuan - 1));
    const r = intake.createClass(P.admin, {
      code: `MB-XOA-${seq}`, branchId: MB, kind: 'FOU', isFastTrack: false,
      startDate: batDau, startPeriodId: week.ensurePeriod(batDau).id,
    }) as any;
    return r.id as number;
  }
  function taoHV(clsId: number): number {
    seq += 1;
    const now = new Date().toISOString();
    const sid = Number(conn.prepare(
      `INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`,
    ).run(`PISA-XOA-${seq}`, `Hoc vien Xoa ${seq}`, `hoc vien xoa ${seq}`, MB, now).lastInsertRowid);
    conn.prepare(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`)
      .run(sid, clsId, TODAY, now);
    conn.prepare(
      `INSERT INTO learning_cycles (student_id, seq, route, programme_code, started_at, status, created_at)
       VALUES (?, 1, NULL, 'FOU', ?, 'active', ?)`,
    ).run(sid, TODAY, now);
    return sid;
  }
  const hv = (sid: number) => conn.prepare('SELECT status, finished_at, archived_at FROM students WHERE id = ?').get(sid) as any;

  // ==================================================================== Task 1 — lưu trữ tự động (§2) + migrate

  console.log('\nPR-XOA (1) · Học viên thôi học tự vào Lưu trữ; migrate users.deleted_at + đưa HV đã thôi học vào Lưu trữ (một lần)');

  check('PR-XOA L1 · setStudentStatus(finished, ngày) → archived_at = ngày đó, HV có ở khu Lưu trữ', () => {
    const sid = taoHV(taoLop(3));
    const ngay = addDays(TODAY, -2);
    studentsSvc.setStudentStatus(P.mbManager, sid, 'finished', ngay, 'Nghỉ hẳn');
    const s = hv(sid);
    assert(s.status === 'finished' && s.finished_at === ngay && s.archived_at === ngay, JSON.stringify(s));
    assert(luuTruSvc.danhSachLuuTru(P.mbManager, {}).hocVien.some((h) => h.id === sid && h.archivedAt === ngay),
      'HV vừa thôi học phải có ở khu Lưu trữ');
    const audit = conn.prepare(`SELECT after_json FROM audit_logs WHERE action = 'student.status' AND entity_id = ? ORDER BY id DESC LIMIT 1`)
      .get(sid) as any;
    assert(JSON.parse(audit.after_json).archivedAt === ngay, `audit student.status thiếu archivedAt: ${audit.after_json}`);
  });

  check('PR-XOA L2 → P7 (N11) · Tạm dừng (inactive) VÀO Lưu trữ; Quay lại học ra khỏi Lưu trữ', () => {
    const sid = taoHV(taoLop(3));
    studentsSvc.setStudentStatus(P.mbManager, sid, 'inactive', TODAY, 'Ốm');
    assert(hv(sid).archived_at === TODAY, `Tạm dừng phải vào Lưu trữ: ${JSON.stringify(hv(sid))}`);
    studentsSvc.setStudentStatus(P.mbManager, sid, 'active', TODAY);
    assert(hv(sid).archived_at === null, 'Quay lại học ra khỏi Lưu trữ');
  });

  check('PR-XOA L3 · Chuyển tiếp lớp › Dừng học hẳn → HV thôi học và đã ở Lưu trữ', () => {
    const cls = taoLop(9);
    const sid = taoHV(cls);
    const r = transitionSvc.applyTransition(P.mbManager, {
      fromClassId: cls, effectiveDate: TODAY, dongs: [{ studentId: sid, huong: 'dung_hoc', lyDo: 'Chuyển trường' }],
    }) as any;
    assert(r.failed.length === 0, JSON.stringify(r.failed));
    const s = hv(sid);
    assert(s.status === 'finished' && s.archived_at === TODAY, `Dừng học hẳn phải lưu trữ: ${JSON.stringify(s)}`);
  });

  /** Database kiểu cũ: schema hiện tại, gỡ `users.deleted_at`; hai em đã thôi học mà chưa lưu trữ, một em đang học. */
  const dbCu = () => {
    const m = new SqliteDb(':memory:');
    m.exec(SCHEMA);
    m.exec('ALTER TABLE users DROP COLUMN deleted_at');
    const them = m.prepare(
      `INSERT INTO students (student_code, full_name, normalized_name, status, finished_at, archived_at, created_at)
       VALUES (?,?,?,?,?,NULL,?)`,
    );
    them.run('PISA-C1', 'Cu Mot', 'cu mot', 'finished', '2026-05-01', '2026-01-01T00:00:00.000Z');
    them.run('PISA-C2', 'Cu Hai', 'cu hai', 'finished', null, '2026-02-03T00:00:00.000Z');
    them.run('PISA-C3', 'Cu Ba', 'cu ba', 'active', null, '2026-02-03T00:00:00.000Z');
    return m;
  };
  const archivedOf = (m: any) => Object.fromEntries((m.prepare('SELECT student_code, archived_at FROM students ORDER BY id').all() as any[])
    .map((r) => [r.student_code, r.archived_at]));

  check('PR-XOA L4 · migrateXoaDuLieu trên DB cũ: thêm users.deleted_at, 2 HV đã thôi học vào Lưu trữ, HV đang học giữ nguyên', () => {
    const m = dbCu();
    const applied: string[] = [];
    migrateMod.migrateXoaDuLieu(m, applied);
    const cols = (m.prepare('PRAGMA table_info(users)').all() as any[]).map((c) => c.name);
    assert(cols.includes('deleted_at'), 'users thiếu deleted_at');
    const a = archivedOf(m);
    assert(a['PISA-C1'] === '2026-05-01' && a['PISA-C2'] === '2026-02-03' && a['PISA-C3'] === null, JSON.stringify(a));
    assert(applied.length === 1 && /PR-XOA/.test(applied[0]) && /2 học viên/.test(applied[0]), applied.join(' | '));
  });

  check('PR-XOA L5 · chạy lại migrate sau khi Bỏ lưu trữ một HV → HV đó VẪN không lưu trữ, không báo gì', () => {
    const m = dbCu();
    migrateMod.migrateXoaDuLieu(m, []);
    m.prepare(`UPDATE students SET archived_at = NULL WHERE student_code = 'PISA-C1'`).run();   // như unarchiveStudent
    const applied: string[] = [];
    migrateMod.migrateXoaDuLieu(m, applied);
    assert(archivedOf(m)['PISA-C1'] === null, 'HV đã Bỏ lưu trữ bị lưu trữ lại');
    assert(applied.length === 0, `Lần hai không được báo gì: ${applied.join(' | ')}`);
  });

  check('PR-XOA L6 · DB mới (schema.sql + seed): có users.deleted_at; không HV nào của bộ demo thôi học mà chưa lưu trữ', () => {
    const cols = (conn.prepare('PRAGMA table_info(users)').all() as any[]).map((c) => c.name);
    assert(cols.includes('deleted_at'), 'schema.sql thiếu users.deleted_at');
    /* PR-TK (TK-L): em FT đã Kết thúc học mà lộ trình còn "Chờ kết quả thi thật" thì CHƯA lưu trữ — tự vào Lưu trữ khi GVCN nhập kết quả / "Không thi". */
    const sot = conn.prepare(`SELECT student_code FROM students s WHERE status = 'finished' AND archived_at IS NULL AND id <= ?
        AND NOT EXISTS (SELECT 1 FROM learning_cycles c WHERE c.student_id = s.id AND c.route IS NOT NULL AND c.thi_that_khong_thi = 0
                          AND (c.thi_that_l IS NULL OR c.thi_that_r IS NULL OR c.thi_that_w IS NULL OR c.thi_that_s IS NULL))`)
      .all(seedMax.students ?? 0) as any[];
    assert(sot.length === 0, `HV demo thôi học chưa lưu trữ: ${sot.map((r) => r.student_code).join(', ')}`);
    assert((conn.prepare(`SELECT COUNT(*) n FROM students WHERE status = 'finished' AND id <= ?`).get(seedMax.students ?? 0) as any).n > 0,
      'Tiền đề: bộ demo phải có HV thôi học');
  });

  check('PR-XOA L7 · Hồ sơ HV vừa Kết thúc học: chỉ xem, ⋮ chỉ còn Tạm dừng (N224) + Bỏ lưu trữ + Học lại (QL; Học lại: PR-LUI-b)', () => {
    const sid = taoHV(taoLop(3));
    studentsSvc.setStudentStatus(P.mbManager, sid, 'finished', TODAY, 'Nghỉ hẳn');
    const l = loTrinhTiepSvc.lopHocCua(P.mbManager, sid, null);
    const bat = Object.entries(l.quyen).filter(([, v]) => v).map(([k]) => k);
    /* N224 (chủ SP 15/12): em Kết thúc học → Tạm dừng được (TD ↔ KT, có Hoàn tác) — cờ `tamDung` bật thêm; ⑥ Quay lại học như nhau TD / KT — `quayLai`. */
    /* N224 ⑦: QL vừa Kết thúc học → nút Hoàn tác cố định (`hoanTac` = 'ket_thuc'). */
    assert(l.chiXem === true && bat.join() === 'tamDung,quayLai,boLuuTru,hocLai,hoanTac' && l.quyen.hoanTac === 'ket_thuc', `chiXem=${l.chiXem}, cờ bật: ${bat.join()}`);
  });

  // ==================================================================== Task 2 — xoá học viên + phép kiểm "không sót"

  console.log('\nPR-XOA (2) · Máy chủ: xoá học viên — mọi dòng gắn HV trong MỘT giao dịch; phép kiểm "không sót" dựng từ PRAGMA foreign_key_list');

  const xoaHV = await import('../students/xoaHocVien.ts');
  const khoTepMod = await import('../platform/khoTep.ts');
  const hanGio = await import('../platform/hanGio.ts');
  const profileSvc = await import('../students/profile.ts');
  const { OWNER_TYPES } = await import('../platform/attachments.ts');

  type Canh = { bang: string; cot: string; toi: string };
  const CANH = conn.prepare(
    `SELECT m.name AS bang, f."from" AS cot, f."table" AS toi
       FROM sqlite_master m JOIN pragma_foreign_key_list(m.name) f WHERE m.type = 'table'`,
  ).all() as Canh[];
  const MOI_BANG = (conn.prepare(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'`).all() as any[])
    .map((r) => r.name as string);
  const laCanhNull = (c: Canh) => xoaHV.CANH_NULL.includes(`${c.bang}.${c.cot}`);

  /** (2) Bao đóng LƯỢC ĐỒ: bảng nào có cạnh FK (không kể cạnh đặt NULL) trỏ — trực tiếp hay qua bảng trung gian — tới `students`. */
  function baoDongLuocDo(): Set<string> {
    const tap = new Set(['students']);
    for (let doi = true; doi;) {
      doi = false;
      for (const c of CANH) if (!laCanhNull(c) && tap.has(c.toi) && !tap.has(c.bang)) { tap.add(c.bang); doi = true; }
    }
    return tap;
  }

  /** (3) Dòng của một em theo DỮ LIỆU: đi theo đúng các cạnh của (2) cho tới khi không bảng nào thêm dòng. Khoá = rowid (= id). */
  type DongEm = Map<string, Set<number>>;
  function dongCua(sid: number): DongEm {
    const so: DongEm = new Map([['students', new Set([sid])]]);
    for (let doi = true; doi;) {
      doi = false;
      for (const c of CANH) {
        if (laCanhNull(c)) continue;
        const ids = so.get(c.toi);
        if (!ids?.size) continue;
        const rows = conn.prepare(`SELECT rowid AS r FROM "${c.bang}" WHERE "${c.cot}" IN (${[...ids].join(',')})`).all() as any[];
        let tap = so.get(c.bang);
        if (!tap) { tap = new Set(); so.set(c.bang, tap); }
        for (const r of rows) if (!tap.has(r.r)) { tap.add(r.r); doi = true; }
      }
    }
    return so;
  }

  /** (4) Liên kết mềm (không có FK): tệp theo `owner_type/owner_id`, thông báo theo `entity_type/entity_id`. */
  const MEM_TEP: [string, string][] = [
    ['sos_case', 'sos_cases'], ['case_intervention', 'case_interventions'], ['violation', 'violations'],
    ['discipline_measure', 'discipline_measures'], ['sos_coordination_action', 'sos_coordination_actions'],
  ];
  const MEM_THONG_BAO: [string, string][] = [
    ['student', 'students'], ['assessment_attempt', 'assessment_attempts'], ['sos_case', 'sos_cases'], ['case_signal', 'case_signals'],
    ['discipline_measure', 'discipline_measures'], ['skill_move_requests', 'skill_move_requests'], ['case_intervention', 'case_interventions'],
    ['violation', 'violations'], ['sos_coordination_action', 'sos_coordination_actions'], ['yeu_cau_duyet', 'yeu_cau_duyet'],
  ];
  function lienKetMem(so: DongEm): { tep: number[]; thongBao: number[] } {
    const lay = (bang: string, cotLoai: string, cotId: string, cap: [string, string][]) => cap.flatMap(([loai, chu]) => {
      const ids = [...(so.get(chu) ?? [])];
      if (!ids.length) return [];
      return (conn.prepare(`SELECT id FROM ${bang} WHERE ${cotLoai} = ? AND ${cotId} IN (${ids.join(',')})`).all(loai) as any[]).map((r) => r.id as number);
    });
    return { tep: lay('attachments', 'owner_type', 'owner_id', MEM_TEP), thongBao: lay('notifications', 'entity_type', 'entity_id', MEM_THONG_BAO) };
  }

  const demBang = (): Record<string, number> =>
    Object.fromEntries(MOI_BANG.map((b) => [b, (conn.prepare(`SELECT COUNT(*) AS n FROM "${b}"`).get() as any).n as number]));
  const soLoiFk = () => (conn.prepare('PRAGMA foreign_key_check').all() as any[]).length;
  const demTruyVan = (fn: () => void): number => {
    let n = 0;
    const goc = conn.prepare.bind(conn);
    (conn as any).prepare = (sql: string) => { n += 1; return goc(sql); };
    try { fn(); } finally { (conn as any).prepare = goc; }
    return n;
  };
  const maLoi = (fn: () => unknown): number | string => {
    try { fn(); return 'không ném'; } catch (e: any) { return e?.status ?? String(e?.message ?? e); }
  };

  /** Kho tệp giả: ghi lại khoá bị xoá và lúc đó còn trong giao dịch không. */
  const tepDaXoa: { khoa: string; trongGiaoDich: boolean }[] = [];
  const khoGia = {
    async ghi() { /* không dùng */ },
    async doc() { return null; },
    async xoa(khoa: string) { tepDaXoa.push({ khoa, trongGiaoDich: !!conn.inTransaction }); },
  };

  const FT = t.classId('MB FT 101');
  const KY = (conn.prepare('SELECT id FROM report_periods ORDER BY id LIMIT 1').get() as any).id as number;
  const U = P.admin.userId;
  let xSeq = 0;
  const ins = (sql: string, ...a: unknown[]) => Number(conn.prepare(sql).run(...a).lastInsertRowid);

  /**
   * FIXTURE: một em mới ở MB FT 101 có ≥ 1 dòng ở MỌI bảng của bao đóng — 2 lộ trình, 2 (+`soLuotThem`) lượt Test, Case có PA + ghi kết quả +
   * điều chỉnh PA + mốc + nguồn + lịch sử + tín hiệu, vi phạm + lịch sử + PA xử lý + dòng nối, Phối hợp SOS, xin dời lịch, ước lượng,
   * hành trình, Lộ trình tiếp theo, `task_students`, `task_case_links`; 5 tệp (mỗi `owner_type` một), 10 thông báo (mỗi `entity_type` một).
   */
  function taoHocVienDuDuLieu(o: { soLuotThem?: number } = {}) {
    xSeq += 1;
    const now = new Date().toISOString();
    const ma = `PISA-XOA2-${xSeq}`;
    const ten = `Hoc vien Xoa Hai ${xSeq}`;
    const sid = ins(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`,
      ma, ten, ten.toLowerCase(), MB, now);
    ins(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', ?, ?)`, sid, FT, TODAY, now);
    const y1 = ins(`INSERT INTO learning_cycles (student_id, seq, route, started_at, status, created_at) VALUES (?, 1, 'LT1', ?, 'completed', ?)`, sid, TODAY, now);
    const y2 = ins(`INSERT INTO learning_cycles (student_id, seq, route, started_at, status, created_at) VALUES (?, 2, 'LT2', ?, 'active', ?)`, sid, TODAY, now);
    const a1 = ins(`INSERT INTO assessment_attempts (cycle_id, student_id, class_id, attempt_no, created_at) VALUES (?,?,?,1,?)`, y1, sid, FT, now);
    const a2 = ins(`INSERT INTO assessment_attempts (cycle_id, student_id, class_id, attempt_no, created_at) VALUES (?,?,?,1,?)`, y2, sid, FT, now);
    for (let i = 0; i < (o.soLuotThem ?? 0); i += 1) {
      const ax = ins(`INSERT INTO assessment_attempts (cycle_id, student_id, class_id, attempt_no, created_at) VALUES (?,?,?,?,?)`, y2, sid, FT, i + 2, now);
      ins(`INSERT INTO assessment_scores (attempt_id, skill) VALUES (?, 'reading')`, ax);
    }
    conn.prepare('UPDATE learning_cycles SET baseline_attempt_id = ?, outcome_attempt_id = ? WHERE id = ?').run(a1, a1, y1);
    ins(`INSERT INTO assessment_scores (attempt_id, skill) VALUES (?, 'reading')`, a1);
    ins(`INSERT INTO attempt_skills (attempt_id, skill, created_at) VALUES (?, 'reading', ?)`, a1, now);
    ins(`INSERT INTO attempt_skill_skips (attempt_id, skill, created_at) VALUES (?, 'speaking', ?)`, a1, now);
    ins(`INSERT INTO attempt_schedule_history (attempt_id, action, created_at) VALUES (?, 'planned', ?)`, a1, now);
    const r1 = ins(`INSERT INTO skill_move_requests (attempt_id, skill, move_no, to_period_id, requested_on, decide_by, created_at)
                    VALUES (?, 'reading', 1, ?, ?, ?, ?)`, a1, KY, TODAY, TODAY, now);
    ins(`INSERT INTO cycle_target_revisions (cycle_id, effective_from, created_at) VALUES (?,?,?)`, y1, TODAY, now);
    ins(`INSERT INTO teacher_estimates (student_id, cycle_id, skill, band, assessed_on, created_at) VALUES (?,?, 'reading', 6, ?, ?)`, sid, y1, TODAY, now);
    ins(`INSERT INTO journey_events (student_id, cycle_id, event_type, event_date, title, created_at) VALUES (?,?, 'note', ?, 'Ghi chú', ?)`, sid, y1, TODAY, now);
    ins(`INSERT INTO lo_trinh_tiep_theo (student_id, class_id, huong, created_at, updated_at) VALUES (?,?, 'chua_ro', ?, ?)`, sid, FT, now, now);
    ins(`INSERT INTO lo_trinh_nhap (student_id, class_id, huong, sua_luc) VALUES (?,?, 'len_lop', ?)`, sid, FT, now);   // OV-3b
    const c1 = ins(`INSERT INTO sos_cases (student_id, attempt_id, cycle_id, created_at) VALUES (?,?,?,?)`, sid, a1, y1, now);
    const i1 = ins(`INSERT INTO case_interventions (case_id, kind, created_at) VALUES (?, 'lesson', ?)`, c1, now);
    const f1 = ins(`INSERT INTO case_followups (case_id, intervention_id, evidence_attempt_id, observed_on, created_at) VALUES (?,?,?,?,?)`, c1, i1, a1, TODAY, now);
    ins(`INSERT INTO case_followup_buoi (followup_id, buoi_so, tutor_ten, nhan_xet) VALUES (?, 1, 'Ms Lan', 'Luyện số đếm')`, f1);   // OV-12h
    ins(`INSERT INTO case_intervention_revisions (intervention_id, case_id, followup_id, source, reason, effective_on, created_at)
         VALUES (?,?,?, 'followup', 'Đổi PA', ?, ?)`, i1, c1, f1, TODAY, now);
    ins(`INSERT INTO case_issues (case_id, taxonomy_code, created_at) VALUES (?, 'R-01', ?)`, c1, now);
    ins(`INSERT INTO case_milestones (case_id, attempt_id, kind, occurred_on, created_at) VALUES (?,?, 'opened', ?, ?)`, c1, a1, TODAY, now);
    ins(`INSERT INTO case_sources (case_id, source_type, source_id, created_at) VALUES (?, 'attempt', ?, ?)`, c1, a1, now);
    ins(`INSERT INTO sos_case_history (case_id, field, created_at) VALUES (?, 'status', ?)`, c1, now);
    const g1 = ins(`INSERT INTO case_signals (student_id, case_id, attempt_id, cycle_id, detected_on, raised_on, verify_due, created_at)
                    VALUES (?,?,?,?,?,?,?,?)`, sid, c1, a1, y1, TODAY, TODAY, TODAY, now);
    const v1 = ins(`INSERT INTO violations (student_id, cycle_id, category, occurred_on, reported_on, reported_by, description, created_at)
                    VALUES (?,?, 'attendance', ?, ?, ?, 'Đi muộn', ?)`, sid, y1, TODAY, TODAY, U, now);
    ins(`INSERT INTO violation_history (violation_id, field, created_at) VALUES (?, 'status', ?)`, v1, now);
    const m1 = ins(`INSERT INTO discipline_measures (student_id, cycle_id, kind, created_at, created_by) VALUES (?,?, 'warning', ?, ?)`, sid, y1, now, U);
    conn.prepare('INSERT INTO measure_violations (measure_id, violation_id, added_at) VALUES (?,?,?)').run(m1, v1, now);
    /* SV-YT-TVV: việc Trao đổi với PH của lần xử lý + một lần ghi (người ghi / người bỏ U — dấu vết) */
    const bp1 = ins(`INSERT INTO viec_bao_ph (measure_id, student_id, nhan, han, bo_boi, tao_luc) VALUES (?,?, 'RP 1.1', ?, ?, ?)`, m1, sid, TODAY, U, now);
    ins(`INSERT INTO viec_bao_ph_lan (viec_id, ket_qua, ngay, ghi_boi, ghi_luc) VALUES (?, 'chua_lien_he', ?, ?, ?)`, bp1, TODAY, U, now);
    const x1 = ins(`INSERT INTO sos_coordination_actions (attempt_id, student_id, kind, created_at) VALUES (?,?, 'parent_call', ?)`, a1, sid, now);
    ins(`INSERT INTO meeting_phan (phoi_hop_id, phan, tao_luc, xong_boi, nhap_ho_boi, phu_trach_id, giao_boi, student_id) VALUES (?, 'ket_qua', ?, ?, ?, ?, ?, ?)`, x1, now, U, U, U, U, sid);   // GV-1
    conn.prepare(`INSERT INTO viec_sos_cha (attempt_id, han_chon, xong_luc, xong_boi) VALUES (?, ?, ?, ?)`).run(a1, TODAY, now, U);   // N91: việc chính SOS (người Hoàn thành U — dấu vết)
    /* TL-1: trả lại một vi phạm + cả lần xử lý (người trả / nhận / xử lý / giao = U — dấu vết) */
    ins(`INSERT INTO vi_pham_tra_lai (student_id, violation_id, ly_do, nguoi_tra, tra_luc, han, nguoi_nhan, trang_thai, xong_boi, phu_trach_id, giao_boi) VALUES (?,?, 'Thử trả lại', ?, ?, ?, ?, 'xong', ?, ?, ?)`, sid, v1, U, now, TODAY, U, U, U, U);
    ins(`INSERT INTO vi_pham_tra_lai (student_id, measure_id, ly_do, nguoi_tra, tra_luc, han, trang_thai) VALUES (?,?, 'Thử trả lại cả lần', ?, ?, ?, 'mo')`, sid, m1, U, now, TODAY);
    ins(`INSERT INTO y_thuc_khai_bac (student_id, chuoi_cycle_id, bac, ghi_chu, khai_luc) VALUES (?,?, 2, 'Khai thử', ?)`, sid, y1, TODAY);
    ins(`INSERT INTO mini_test (student_id, cycle_id, tu_attempt_id, nhom_bo_tro, so_buoi, ngay_du_kien, han) VALUES (?,?,?, 'mt:x', 2, ?, ?)`, sid, y1, a1, TODAY, TODAY);
    /* PR-TK: bản chụp lộ trình của em (+ một dòng lượt) */
    const bc1 = ins(`INSERT INTO ban_chup_lo_trinh (cycle_id, student_id, lan, ly_do, dong_ngay, nguon, so_luot, created_at) VALUES (?,?, 1, 'ket_thuc', ?, 'luc_dong', 1, ?)`, y1, sid, TODAY, now);
    ins(`INSERT INTO ban_chup_luot (ban_chup_id, attempt_id, ky_nang) VALUES (?,?, 'listening')`, bc1, a1);
    ins(`INSERT INTO thi_that_lich_su (cycle_id, student_id, cot_json, chon_luc, chon_boi, created_at) VALUES (?,?, '{}', ?, ?, ?)`, y1, sid, TODAY, U, now);   // HOC-TIEP — người chọn U (dấu vết)
    /* PR-OV12g: góp ý hàng tuần của em — người ghi U (dấu vết) */
    ins(`INSERT INTO gop_y_tuan (student_id, class_id, period_id, skill, noi_dung, ghi_boi, ghi_luc) VALUES (?,?,?, 'listening', 'Góp ý thử', ?, ?)`, sid, FT, KY, U, now);
    /* SV-BAI-LOP: bài trên lớp của em — người ghi / sửa U (dấu vết) */
    ins(`INSERT INTO bai_tren_lop (student_id, class_id, skill, ten_bai, diem, thang, tuan, ghi_boi, ghi_luc, sua_boi, sua_luc) VALUES (?,?, 'reading', 'Bài thử', 7, 10, '2026-09-07', ?, ?, ?, ?)`, sid, FT, U, now, U, now);
    ins(`INSERT INTO s_expert (student_id, tuan, diem, cham_boi, cham_luc, them_boi, them_luc, sua_boi, sua_luc) VALUES (?, '2026-09-07', 6.5, ?, ?, ?, ?, ?, ?)`, sid, U, now, U, now, U, now);   // SV-S-EXPERT
    ins(`INSERT INTO danh_gia_dau_ra (student_id, class_id, nhan_xet, de_xuat, sua_boi, sua_luc) VALUES (?, ?, 'Thử', 'len_lop', ?, ?)`, sid, FT, U, now);   // UI-HO-SO-LOP
    ins(`INSERT INTO bao_cao_ph (class_id, dot, student_id, phan, chu, sua_boi, sua_luc) VALUES (?, 'thang:2026-09', ?, 'chung', 'Thử', ?, ?)`, FT, sid, U, now);   // BAO-CAO-PH
    ins(`INSERT INTO bao_cao_ph_bo_em (student_id, dot, class_id, nguoi, luc) VALUES (?, 'thang:2026-09', ?, ?, ?)`, sid, FT, U, now);   // BO-BAO-CAO-PH
    ins(`INSERT INTO bao_cao_ph_nguoi (class_id, dot, phan, student_id, user_id, giao_boi, luc) VALUES (?, 'thang:2026-09', 'chung', ?, ?, ?, ?)`, FT, sid, U, U, now);   // Đợt 32b
    conn.prepare('INSERT INTO hv_tvv_da_giu (student_id, user_id, tu_luc) VALUES (?, ?, ?) ON CONFLICT DO NOTHING').run(sid, U, now);   // Đợt 76a: TVV đã từng phụ trách
    ins(`INSERT INTO bao_cao_ph_ls (class_id, dot, student_id, phan, nguoi, luc, kieu, truoc, sau) VALUES (?, 'thang:2026-09', ?, 'chung', ?, ?, 'sua', NULL, '{}')`, FT, sid, U, now);   // N172
    ins(`INSERT INTO tinh_hinh_hoc_tap (student_id, class_id, chieu, noi_dung, nguoi_gui, tao_luc, tra_loi_boi, rut_boi) VALUES (?, ?, 'gv_tvv', 'Thử tình hình', ?, ?, ?, ?)`, sid, FT, U, now, U, U);   // TINH-HINH
    ins(`INSERT INTO viec_xu_ly (id, student_id, trang_thai, phu_trach_id, giao_boi, tao_luc) VALUES (?, ?, 'mo', ?, ?, ?)`, sid, sid, U, U, now);   // BAOPH-0 (4.6)
    /* OV-15c: ghi chú lịch thi của em × MT1 — người ghi U (dấu vết) */
    ins(`INSERT INTO ghi_chu_lich_thi (class_id, student_id, cycle_id, dot, noi_dung, created_by, created_at) VALUES (?,?,?, 'mt1', 'Ghi chú thử', ?, ?)`, FT, sid, y1, U, now);
    /* PR-MTa: kết quả MT đã huỷ do dời vượt — người huỷ U (dấu vết) */
    ins(`INSERT INTO ket_qua_huy (attempt_id, vuot_boi_attempt_id, diem_json, lich_json, so_diem, ly_do, huy_boi, huy_luc) VALUES (?,?, '[]', '[]', 0, 'x', ?, ?)`, a1, a1, U, now);
    const q1 = ins(`INSERT INTO yeu_cau_duyet (loai, phan_loai, doi_tuong_loai, doi_tuong_id, hoc_vien_id, lop_id, nguoi_xin, tao_luc)
                    VALUES ('de_xuat_pa', 'hoc-thuat', 'intervention', ?, ?, ?, ?, ?)`, i1, sid, FT, U, now);
    /* PR-CT: quyết định chuyển lớp của em (trỏ thẻ Chờ duyệt q1) + một dòng bàn giao môn */
    const l1 = ins(`INSERT INTO lenh_chuyen_lop (student_id, lop_nguon_id, huong, boi_canh, tuan_bat_dau, nguoi_ra_lenh, ngay_ra_lenh, tu_yeu_cau_id, tao_luc)
                    VALUES (?,?, 'bao_luu', 'giua-khoa', '2026-10-05', ?, ?, ?, ?)`, sid, FT, U, TODAY, q1, now);
    ins(`INSERT INTO ban_giao_mon (lenh_id, mon, noi_dung, nguoi_ghi, ghi_luc) VALUES (?, 'reading', 'Thử', ?, ?)`, l1, U, now);
    ins(`INSERT INTO xet_lai_lo_trinh (student_id, lenh_id, lop_id, quyet_dinh, lenh_moi_id, nguoi_id, luc) VALUES (?,?,?, 'hoc_lai', ?, ?, ?)`, sid, l1, FT, l1, U, now);   // P9a XET-LAI
    /* PR-B: góp ý bàn giao đổi GV của em (việc của lớp giữ khi xoá em) */
    const bgGv = ins(`INSERT INTO ban_giao_gv (class_id, nguoi_cu, nguoi_lam, hieu_luc, han, trang_thai, tao_luc, tao_boi) VALUES (?,?,?,?,?, 'mo', ?, ?)`, FT, U, U, TODAY, TODAY, now, U);
    ins(`INSERT INTO ban_giao_gv_em (ban_giao_id, student_id, mon, noi_dung, nguoi_ghi, ghi_luc) VALUES (?,?, 'listening', 'Thử', ?, ?)`, bgGv, sid, U, now);
    const task = ins(`INSERT INTO tasks (code, title, created_at) VALUES (?, 'Việc thử xoá', ?)`, `CV-XOA2-${xSeq}`, now);
    ins(`INSERT INTO task_students (task_id, student_id, case_id, intervention_id, created_at) VALUES (?,?,?,?,?)`, task, sid, c1, i1, now);
    conn.prepare('INSERT INTO task_case_links (task_id, case_id, created_at) VALUES (?,?,?)').run(task, c1, now);
    /* Đợt 98: em có trong một việc lặp (khung của người khác giữ khi xoá em) */
    const khungLap = ins(`INSERT INTO khung_lap (kieu, ngay, bat_dau, gio, tao_boi, tao_luc) VALUES ('tuan', '1', ?, '07:00', ?, ?)`, TODAY, U, now);
    conn.prepare('INSERT INTO khung_lap_hv (viec_id, student_id) VALUES (?, ?)').run(ins(`INSERT INTO khung_lap_viec (khung_id, chinh, title) VALUES (?, 1, 'Việc lặp thử xoá')`, khungLap), sid);
    const tep: string[] = [];
    for (const [loai, id] of [['sos_case', c1], ['case_intervention', i1], ['violation', v1], ['discipline_measure', m1], ['sos_coordination_action', x1]] as [string, number][]) {
      const khoa = `xoa2-${xSeq}-${loai}.txt`;
      tep.push(khoa);
      ins(`INSERT INTO attachments (owner_type, owner_id, kind, url, display_name, uploaded_by, created_at) VALUES (?,?, 'file', ?, ?, ?, ?)`,
        loai, id, khoa, `${loai}.txt`, U, now);
    }
    for (const [loai, id] of [['student', sid], ['assessment_attempt', a1], ['sos_case', c1], ['case_signal', g1], ['discipline_measure', m1],
      ['skill_move_requests', r1], ['case_intervention', i1], ['violation', v1], ['sos_coordination_action', x1], ['yeu_cau_duyet', q1]] as [string, number][]) {
      ins(`INSERT INTO notifications (user_id, kind, title, entity_type, entity_id, dedup_key, created_at) VALUES (?, 'thu', 'Thử', ?, ?, ?, ?)`,
        U, loai, id, `xoa2:${xSeq}:${loai}`, now);
    }
    return { sid, ma, ten, y1, y2, a1, a2, c1, i1, f1, g1, v1, m1, x1, r1, task, tep };
  }

  check('PR-XOA X1 · Bao đóng theo PRAGMA foreign_key_list BẰNG ĐÚNG BANG_CUA_HOC_VIEN (60 bảng — Đợt 98 thêm khung_lap_hv, Đợt 76a thêm hv_tvv_da_giu, Đợt 32b thêm bao_cao_ph_nguoi, N172 thêm bao_cao_ph_ls, BO-BAO-CAO-PH thêm bao_cao_ph_bo_em, TL-1 thêm vi_pham_tra_lai, GV-1 thêm meeting_phan, HOC-TIEP thêm thi_that_lich_su, TINH-HINH thêm tinh_hinh_hoc_tap, BAO-CAO-PH thêm bao_cao_ph, PR-B thêm ban_giao_gv_em, P9a XET-LAI thêm xet_lai_lo_trinh, UI-HO-SO-LOP thêm danh_gia_dau_ra, SV-S-EXPERT thêm s_expert, SV-YT-TVV thêm viec_bao_ph, viec_bao_ph_lan, SV-BAI-LOP thêm bai_tren_lop, OV-15c thêm ghi_chu_lich_thi, OV-12g thêm gop_y_tuan, OV-12h thêm case_followup_buoi, OV-3b thêm lo_trinh_nhap, PR-YT4 thêm y_thuc_khai_bac, PR-LT2b thêm mini_test, PR-CT thêm lenh_chuyen_lop, ban_giao_mon, PR-MTa thêm ket_qua_huy, PR-TK thêm ban_chup_lo_trinh, ban_chup_luot)', () => {
    const tap = baoDongLuocDo();
    const coDinh = new Set(xoaHV.BANG_CUA_HOC_VIEN);
    const thieu = [...tap].filter((b) => !coDinh.has(b));
    const thua = [...coDinh].filter((b) => !tap.has(b));
    assert(!thieu.length, thieu.map((b) => `Bảng ${b} trỏ tới học viên mà xoaHocVien chưa xoá`).join('; '));
    assert(!thua.length, `BANG_CUA_HOC_VIEN có bảng không trỏ tới học viên: ${thua.join(', ')}`);
    assert(tap.size === 60, `Bao đóng đổi cỡ (${tap.size}) — cập nhật bảng tham chiếu của kế hoạch`);
  });

  check('PR-XOA X2 · Mỗi cạnh FK vào bao đóng có câu trong CAU_XOA_HOC_VIEN (DELETE theo cột, hoặc UPDATE … = NULL cho CANH_NULL); đủ owner_type tệp', () => {
    const tap = baoDongLuocDo();
    const vao = CANH.filter((c) => tap.has(c.toi));
    assert(vao.length === 101, `Số cạnh vào bao đóng đổi (${vao.length})`);   // Đợt 98: +1 (khung_lap_hv.student_id)   // Đợt 76a: +1 (hv_tvv_da_giu.student_id)   // Đợt 32b: +1 (bao_cao_ph_nguoi.student_id)   // Đợt 11: +1 (case_interventions.moc_tu_luot)   // Đợt 3 · Việc 7: +1 (viec_khoa.hv_id, cạnh đặt NULL)   // N159 x4: +1 (discipline_measures.thay_cho)   // N172: +1 (bao_cao_ph_ls.student_id)   // N91: +1 (viec_sos_cha.attempt_id); BO-BAO-CAO-PH: +1 (bao_cao_ph_bo_em.student_id); BAOPH-0: +2 (viec_xu_ly.id, .student_id); TL-1: +3 (vi_pham_tra_lai.student_id, .violation_id, .measure_id); GV-1: +1 (meeting_phan.phoi_hop_id); HOC-TIEP: +2 (thi_that_lich_su.cycle_id, .student_id); TINH-HINH: +1 (tinh_hinh_hoc_tap.student_id); YT-BAO-PH: +1 (viec_bao_ph.bao_lai_cua); BAO-CAO-PH: +1 (bao_cao_ph.student_id); PR-B: +1 (ban_giao_gv_em.student_id); P9a XET-LAI: +3 (xet_lai_lo_trinh.student_id, .lenh_id, .lenh_moi_id); UI-HO-SO-LOP: +1 (danh_gia_dau_ra.student_id); SV-S-EXPERT: +1 (s_expert.student_id); SV-YT-TVV: +3 (viec_bao_ph.student_id, .measure_id, viec_bao_ph_lan.viec_id); SV-BAI-LOP: +1 (bai_tren_lop.student_id); OV-15c: +2 (ghi_chu_lich_thi.student_id, .cycle_id); OV-12g: +1 (gop_y_tuan.student_id); OV-12h: +1 (case_followup_buoi.followup_id); OV-3b: +1 (lo_trinh_nhap.student_id); PR-MTa: +2 (ket_qua_huy.attempt_id, vuot_boi_attempt_id); PR-TK: +3 (ban_chup_lo_trinh.cycle_id, .student_id, ban_chup_luot.ban_chup_id)
    const sot: string[] = [];
    for (const c of vao) {
      const ok = laCanhNull(c)
        ? xoaHV.CAU_XOA_HOC_VIEN.some((q) => q.bang === c.bang && new RegExp(`^UPDATE ${c.bang} SET ${c.cot} = NULL`).test(q.sql))
        : xoaHV.CAU_XOA_HOC_VIEN.some((q) => q.bang === c.bang && q.sql.includes(c.cot));
      if (!ok) sot.push(`${c.bang}.${c.cot} → ${c.toi}`);
    }
    assert(!sot.length, `Cạnh chưa có câu xoá/đặt NULL: ${sot.join(', ')}`);
    const cauTep = xoaHV.CAU_XOA_HOC_VIEN.find((q) => q.bang === 'attachments')?.sql ?? '';
    const thieuLoai = OWNER_TYPES.filter((o) => o !== 'unit_report' && o !== 'task' && o !== 'khung_viec' && !cauTep.includes(`'${o}'`));
    assert(!thieuLoai.length, `Câu xoá tệp thiếu owner_type: ${thieuLoai.join(', ')}`);
    for (const [loai] of MEM_THONG_BAO) {
      assert(xoaHV.CAU_XOA_HOC_VIEN.some((q) => q.bang === 'notifications' && q.sql.includes(`'${loai}'`)), `Câu xoá thông báo thiếu entity_type ${loai}`);
    }
  });

  let S: ReturnType<typeof taoHocVienDuDuLieu>;
  let T: ReturnType<typeof taoHocVienDuDuLieu>;
  let taskChung = 0;
  let dongS: DongEm = new Map();
  let memS = { tep: [] as number[], thongBao: [] as number[] };

  check('PR-XOA X3 · Fixture phủ: HV S có ≥ 1 dòng ở MỌI bảng của bao đóng, đủ 5 tệp và 10 thông báo; HV T cùng lớp nối chéo', () => {
    S = taoHocVienDuDuLieu();
    T = taoHocVienDuDuLieu();
    const now = new Date().toISOString();
    conn.prepare('UPDATE sos_cases SET previous_case_id = ? WHERE id = ?').run(S.c1, T.c1);
    conn.prepare('UPDATE case_followups SET evidence_attempt_id = ? WHERE id = ?').run(S.a1, T.f1);
    conn.prepare('INSERT INTO measure_violations (measure_id, violation_id, added_at) VALUES (?,?,?)').run(T.m1, S.v1, now);
    taskChung = ins(`INSERT INTO tasks (code, title, source_sos_case_id, created_at) VALUES (?, 'Việc chung', ?, ?)`, `CV-XOA2-CHUNG-${xSeq}`, S.c1, now);
    ins('INSERT INTO task_students (task_id, student_id, created_at) VALUES (?,?,?)', taskChung, S.sid, now);
    ins('INSERT INTO task_students (task_id, student_id, created_at) VALUES (?,?,?)', taskChung, T.sid, now);
    dongS = dongCua(S.sid);
    memS = lienKetMem(dongS);
    const trong = [...baoDongLuocDo()].filter((b) => !(dongS.get(b)?.size));
    assert(!trong.length, `Fixture chưa phủ bảng: ${trong.join(', ')}`);
    assert(memS.tep.length === 5 && memS.thongBao.length === 10, `tệp ${memS.tep.length}, thông báo ${memS.thongBao.length}`);
  });

  check('PR-XOA X13 · xemXoaHocVien khớp fixture; viewer.coTheXoa chỉ Quản trị hệ thống', () => {
    const x = xoaHV.xemXoaHocVien(P.admin, S.sid);
    const so = Object.fromEntries(x.mat.map((m) => [m.khoa, m.so]));
    assert(x.ma === S.ma && x.ten === S.ten && x.lop === 'MB FT 101' && x.dangHoc === true, JSON.stringify({ ...x, mat: undefined }));
    assert(so.luotTest === 2 && so.diem === 1 && so.caseHocThuat === 1 && so.paHocThuat === 1 && so.ghiKetQua === 1 && so.tinHieu === 1
      && so.viPham === 1 && so.paXuLy === 1 && so.phoiHop === 1 && so.tep === 5 && so.thongBao === 10 && so.lopTungHoc === 1, JSON.stringify(so));
    assert(x.mat.every((m) => m.so > 0 && m.nhan), 'mat chỉ gồm loại > 0, có nhãn');
    assert(x.congViecGoLienKet === 2, `congViecGoLienKet = ${x.congViecGoLienKet}`);
    assert(profileSvc.studentProfile(P.admin, S.sid).viewer.coTheXoa === true, 'QT phải có coTheXoa');
    assert(profileSvc.studentProfile(P.mbManager, S.sid).viewer.coTheXoa === true, 'QL của HV có coTheXoa (OV-12a)');
    assert(profileSvc.studentProfile(P.coreTeacher, S.sid).viewer.coTheXoa === false, 'GVCN không được có coTheXoa');
  });

  check('PR-XOA X9 · Quyền: QL chi nhánh khác, GVCN → 403 cả xem và xoá, không dòng nào mất; id lạ → 404 (rà 11/11 G5-12: xoá một HV không gõ mã)', () => {
    for (const [ten, p] of [['Head chi nhánh khác', P.cpManager], ['GVCN', P.coreTeacher]] as const) {   // OV-12a: QL của em xoá được
      assert(maLoi(() => xoaHV.xemXoaHocVien(p, S.sid)) === 403, `${ten} xem phải 403`);
      assert(maLoi(() => xoaHV.xoaHocVien(p, S.sid, { maXacNhan: S.ma })) === 403, `${ten} xoá phải 403`);
    }
    const truoc = demBang();
    maLoi(() => xoaHV.xoaHocVien(P.coreTeacher, S.sid, {}));
    assert(JSON.stringify(demBang()) === JSON.stringify(truoc), '403 mà vẫn mất dòng');
    assert(maLoi(() => xoaHV.xemXoaHocVien(P.admin, 99_999_999)) === 404, 'id lạ xem phải 404');
    assert(maLoi(() => xoaHV.xoaHocVien(P.admin, 99_999_999, { maXacNhan: 'x' })) === 404, 'id lạ xoá phải 404');
  });

  check('PR-XOA X10 · Số câu SQL: xoá ≤ 77 (VH-1b +1; TL-1 +1; GV-1 +5; Q-RL2b thùng rác: chụp bằng DELETE … RETURNING, chỉ bảng có con CASCADE / SET NULL thêm câu SELECT trước — 58 → 66; P9a XET-LAI thêm 1 câu xoá xét lại; SV-S-EXPERT thêm 1 câu xoá lượt S Expert; SV-BAI-LOP thêm 1 câu xoá bài trên lớp; OV-15c thêm 1 câu xoá ghi chú lịch thi; OV-12g thêm 1 câu xoá góp ý tuần; OV-12h thêm 1 câu xoá buổi Tutor; OV-3b thêm 1 câu xoá nháp; PR-CT thêm 2 câu; PR-TK thêm 2 câu xoá bản chụp; PR-LUI-a1 thêm 1 câu kiểm tệp dùng chung) và KHÔNG đổi theo số lượt Test (2 lượt vs 7 lượt); xem trước ≤ 3', () => {
    const it = taoHocVienDuDuLieu();
    const nhieu = taoHocVienDuDuLieu({ soLuotThem: 5 });
    const xemIt = demTruyVan(() => { xoaHV.xemXoaHocVien(P.admin, it.sid); });
    const xemNhieu = demTruyVan(() => { xoaHV.xemXoaHocVien(P.admin, nhieu.sid); });
    assert(xemIt <= 3 && xemNhieu === xemIt, `xem trước: ${xemIt} / ${xemNhieu}`);
    khoTepMod.datKhoTepChoKiemThu(khoGia);
    try {
      const nIt = demTruyVan(() => { xoaHV.xoaHocVien(P.admin, it.sid, { maXacNhan: it.ma }); });
      const nNhieu = demTruyVan(() => { xoaHV.xoaHocVien(P.admin, nhieu.sid, { maXacNhan: nhieu.ma }); });
      assert(nIt <= 114, `xoá tốn ${nIt} câu (> 114)`);   // Đợt 98 +3: HV trong việc lặp (`khung_lap_hv`), việc con tự lặp của việc bị gỡ (`donViec` × 2)   // Đợt 76a +1: TVV đã từng phụ trách HV (`hv_tvv_da_giu`)   // Đợt 32b +1: người viết Báo cáo PH riêng của em   // Đợt 14 (N360) +1: chụp cảm xúc của bình luận trước khi xoá   // Đợt 10 (N326) +1 giờ hạn của việc   // Đợt 3 · Việc 7 +2 (chụp + bỏ HV ở viec_khoa) · PR-88 +1 (gỡ dòng HV khỏi tin một lượt chuyển lớp) · PR-79 (N295 ㉑): 102 → 104, lần lưu đổi trạng thái việc con +2 câu đọc theo khoá (mốc trước ghi + lượt SOS vừa tự xong, `xetTuXongSos`)   // N204 C (H1): +2 câu (chụp + dời neo khung Chuyển lớp sang lệnh khác của lô)   // N203 (C): +3 câu (chụp việc Nhận thông tin hết em · chụp + Dừng hẳn việc tay chỉ gắn em)   // N194: +1 câu xoá bình luận việc của em (viec_binh_luan)   // N167: +1 câu xoá tên ghi đè việc của em (viec_ten)   // N172: +1 câu xoá lịch sử báo cáo PH (bao_cao_ph_ls)   // Rà PTA #2777 (2): +3 câu (việc chính Chuyển lớp của lệnh em: đọc để Dừng hẳn · chụp + gỡ khoá tuyến)   // CV-M2: +1 câu xoá khối Kết quả việc (viec_ket_qua)   // N91: +1 câu xoá việc chính SOS (viec_sos_cha) của lượt của HV   // KHAN (N84): +1 câu (cờ Khẩn cấp của việc của em)   // LPB-1: +7 câu (việc con — chụp + gỡ · bảng phụ khung việc của em (Chốt ngày thi · Bước tiếp · KQ thi thật · Bổ sung hồ sơ · Xếp lịch MT)   // LPB-0: +2 câu (đóng việc BPXL hết em · xoá dòng em trong việc Nhận thông tin)   // BO-BAO-CAO-PH: +1 câu xoá đợt em không cần báo cáo PH (bao_cao_ph_bo_em) · BAOPH-0: +1 câu xoá khối giao việc Xử lý vi phạm (viec_xu_ly)   // VH-1b: +1 câu xoá mô tả việc; TL-1: +1 câu xoá yêu cầu trả lại; GV-1: +5 câu (người theo dõi · lịch sử giao · lịch sử hạn · bản ghi đảo giao việc · phần Meeting của việc của em); UI-HO-SO-LOP: +1 câu xoá đánh giá đầu ra; P9a XET-LAI: +1 câu xoá xét lại
      assert(nNhieu === nIt, `số câu đổi theo số lượt: ${nIt} → ${nNhieu}`);
    } finally { khoTepMod.datKhoTepChoKiemThu(null); tepDaXoa.length = 0; }
  });

  check('PR-XOA X11 · Còn < 6 000 ms của lời gọi → 503 "chưa xoá gì", mọi bảng như trước', () => {
    const w = taoHocVienDuDuLieu();
    const truoc = demBang();
    let loi: any = null;
    try { hanGio.chayVoiHan(Date.now() + 5_000, () => xoaHV.xoaHocVien(P.admin, w.sid, { maXacNhan: w.ma })); } catch (e) { loi = e; }
    assert(loi?.status === 503 && /chưa xoá gì/.test(loi.message), `phải 503 chưa xoá gì: ${loi?.status} ${loi?.message}`);
    assert(JSON.stringify(demBang()) === JSON.stringify(truoc), 'hết giờ mà vẫn mất dòng');
  });

  check('PR-XOA X8 · Tất cả hoặc không: câu xoá cuối hỏng → ném, mọi bảng như trước, kho tệp KHÔNG bị gọi', () => {
    const z = taoHocVienDuDuLieu();
    const truoc = demBang();
    conn.exec(`CREATE TEMP TRIGGER chan_xoa_hv BEFORE DELETE ON students BEGIN SELECT RAISE(ABORT, 'thu'); END`);
    khoTepMod.datKhoTepChoKiemThu(khoGia);
    tepDaXoa.length = 0;
    let nem = false;
    try { xoaHV.xoaHocVien(P.admin, z.sid, { maXacNhan: z.ma }); } catch { nem = true; } finally {
      conn.exec('DROP TRIGGER IF EXISTS temp.chan_xoa_hv');
      khoTepMod.datKhoTepChoKiemThu(null);
    }
    assert(nem, 'phải ném lỗi');
    assert(JSON.stringify(demBang()) === JSON.stringify(truoc), 'lỗi giữa chừng mà vẫn mất dòng');
    assert(tepDaXoa.length === 0, `kho tệp bị gọi ${tepDaXoa.length} lần dù giao dịch lui`);
    assert(!conn.inTransaction, 'giao dịch còn mở');
  });

  check('PR-XOA X15 · HV chỉ có hồ sơ (chưa xếp lớp, chưa có gì): xem trước rỗng, "Chưa xếp lớp"; xoá được, tập rỗng không làm hỏng câu nào', () => {
    const now = new Date().toISOString();
    const sid = ins(`INSERT INTO students (student_code, full_name, normalized_name, status, created_at) VALUES ('PISA-XOA-RONG', 'HV Rong', 'HV rong', 'active', ?)`, now);
    const x = xoaHV.xemXoaHocVien(P.admin, sid);
    assert(x.mat.length === 0 && x.lop === null && x.dangHoc === false && x.congViecGoLienKet === 0, JSON.stringify(x));
    const truoc = demBang();
    const r = xoaHV.xoaHocVien(P.admin, sid, { maXacNhan: 'PISA-XOA-RONG' });
    const sau = demBang();
    assert(r.ok && !conn.prepare('SELECT 1 FROM students WHERE id = ?').get(sid), 'HV rỗng phải xoá được');
    const lech = MOI_BANG.filter((b) => sau[b] !== truoc[b] - (b === 'students' ? 1 : 0) + (b === 'audit_logs' || b === 'thung_rac' ? 1 : 0));   // Q-RL2b: +1 mục thùng rác
    assert(!lech.length, `bảng khác bị đổi: ${lech.join(', ')}`);
  });

  let truocXoa: Record<string, number> = {};
  let dongTTruoc: DongEm = new Map();
  let fkTruoc = 0;
  let ketQua: any = null;

  check('PR-XOA X4 · Sau xoaHocVien(QT, S, mã đúng): 0 dòng ở mọi bảng thuộc S, 0 tệp/thông báo gắn S; foreign_key_check không thêm dòng', () => {
    dongTTruoc = dongCua(T.sid);
    truocXoa = demBang();
    fkTruoc = soLoiFk();
    khoTepMod.datKhoTepChoKiemThu(khoGia);
    tepDaXoa.length = 0;
    try { ketQua = xoaHV.xoaHocVien(P.admin, S.sid, { maXacNhan: `  ${S.ma} ` }); } finally { khoTepMod.datKhoTepChoKiemThu(null); }
    assert(ketQua?.ok === true && ketQua.ma === S.ma, JSON.stringify(ketQua));
    const con: string[] = [];
    for (const [bang, ids] of dongS) {
      const n = (conn.prepare(`SELECT COUNT(*) AS n FROM "${bang}" WHERE rowid IN (${[...ids].join(',')})`).get() as any).n;
      if (n) con.push(`${bang}: ${n}`);
    }
    assert(!con.length, `Còn dòng của S: ${con.join(', ')}`);
    const conMem = (bang: string, ids: number[]) => (conn.prepare(`SELECT COUNT(*) AS n FROM ${bang} WHERE id IN (${ids.join(',')})`).get() as any).n;
    assert(conMem('attachments', memS.tep) === 0 && conMem('notifications', memS.thongBao) === 0, 'Còn tệp/thông báo gắn S');
    assert(soLoiFk() <= fkTruoc, `foreign_key_check tăng: ${fkTruoc} → ${soLoiFk()}`);
  });

  check('PR-XOA X5 · HV T cùng lớp không mất dòng nào; ba liên kết của T tới S thành NULL; dòng nối PA xử lý của T ↔ vi phạm của S mất', () => {
    const dongTSau = dongCua(T.sid);
    const lech: string[] = [];
    for (const bang of new Set([...dongTTruoc.keys(), ...dongTSau.keys()])) {
      const mongDoi = [...(dongTTruoc.get(bang) ?? [])].filter((r) => !dongS.get(bang)?.has(r)).sort();
      const thuc = [...(dongTSau.get(bang) ?? [])].sort();
      if (JSON.stringify(mongDoi) !== JSON.stringify(thuc)) lech.push(`${bang}: ${mongDoi.length} → ${thuc.length}`);
    }
    assert(!lech.length, `Dòng của T đổi: ${lech.join(', ')}`);
    assert((conn.prepare('SELECT previous_case_id AS v FROM sos_cases WHERE id = ?').get(T.c1) as any)?.v === null, 'Case của T: previous_case_id phải NULL');
    assert((conn.prepare('SELECT evidence_attempt_id AS v FROM case_followups WHERE id = ?').get(T.f1) as any)?.v === null, 'Ghi kết quả của T: evidence_attempt_id phải NULL');
    assert(!!conn.prepare('SELECT 1 FROM discipline_measures WHERE id = ?').get(T.m1), 'PA xử lý của T phải còn');
    assert(!conn.prepare('SELECT 1 FROM measure_violations WHERE measure_id = ? AND violation_id = ?').get(T.m1, S.v1), 'Dòng nối PA của T ↔ vi phạm của S phải mất');
    assert(!!conn.prepare('SELECT 1 FROM measure_violations WHERE measure_id = ? AND violation_id = ?').get(T.m1, T.v1), 'Dòng nối của chính T phải còn');
    const viec = conn.prepare('SELECT source_sos_case_id AS v FROM tasks WHERE id = ?').get(taskChung) as any;
    assert(!!viec && viec.v === null, `Công việc chung phải còn, bỏ liên kết Case: ${JSON.stringify(viec)}`);
    assert(!!conn.prepare('SELECT 1 FROM task_students WHERE task_id = ? AND student_id = ?').get(taskChung, T.sid), 'task_students của T phải còn');
    assert(!!conn.prepare('SELECT 1 FROM tasks WHERE id = ?').get(S.task), 'Công việc nối Case của S giữ lại (Q3)');
  });

  check('PR-XOA X6 · Tổng từng bảng: sau = trước − dòng của S; audit_logs +1; tasks bằng nhau', () => {
    const sau = demBang();
    const lech: string[] = [];
    for (const b of MOI_BANG) {
      let mongDoi = truocXoa[b] - (dongS.get(b)?.size ?? 0);
      if (b === 'audit_logs' || b === 'thung_rac') mongDoi += 1;   // Q-RL2b: +1 mục thùng rác
      if (b === 'attachments') mongDoi -= memS.tep.length;
      if (b === 'notifications') mongDoi -= memS.thongBao.length;
      if (sau[b] !== mongDoi) lech.push(`${b}: ${truocXoa[b]} → ${sau[b]} (mong ${mongDoi})`);
    }
    assert(!lech.length, lech.join('; '));
    assert(sau.tasks === truocXoa.tasks, 'tasks phải giữ nguyên');
  });

  await t.checkAsync('PR-XOA X7 · Kho tệp (Q-RL2b): xoá HV GIỮ tệp (thùng rác 30 ngày); dọn thùng rác quá hạn → đúng 5 khoá tệp của S bị xoá, ngoài giao dịch', async () => {
    await khoTepMod.choViecNenKhoTep();
    assert(tepDaXoa.length === 0, `xoá HV mà kho mất tệp: ${tepDaXoa.map((x) => x.khoa).join(', ')}`);
    conn.prepare(`UPDATE thung_rac SET xoa_luc = '2000-01-01T00:00:00.000Z' WHERE loai = 'hoc_vien' AND doi_tuong_id = ?`).run(S.sid);
    khoTepMod.datKhoTepChoKiemThu(khoGia);
    try { (await import('../platform/thungRac.ts')).donThungRac(); await khoTepMod.choViecNenKhoTep(); } finally { khoTepMod.datKhoTepChoKiemThu(null); }
    const khoa = tepDaXoa.map((x) => x.khoa).sort();
    assert(JSON.stringify(khoa) === JSON.stringify([...S.tep].sort()), `khoá bị xoá: ${khoa.join(', ')}`);
    assert(tepDaXoa.every((x) => !x.trongGiaoDich), 'xoá tệp lúc giao dịch còn mở');
    tepDaXoa.length = 0;
  });

  check('PR-XOA X12 · audit student.delete đúng một dòng: tên · mã, soDong.luotTest = 2, soTep = 5', () => {
    const rows = conn.prepare(`SELECT actor_user_id, entity_label, after_json FROM audit_logs WHERE action = 'student.delete' AND entity_id = ?`).all(S.sid) as any[];
    assert(rows.length === 1, `số dòng audit: ${rows.length}`);
    const after = JSON.parse(rows[0].after_json);
    assert(rows[0].entity_label === `${S.ten} · ${S.ma}` && rows[0].actor_user_id === P.admin.userId, JSON.stringify(rows[0]));
    assert(after.soDong?.luotTest === 2 && after.soTep === 5, rows[0].after_json);
  });

  // ==================================================================== Task 3 — ⋮ Hồ sơ HV › Xoá học viên

  console.log('\nPR-XOA (3) · Giao diện: ⋮ Hồ sơ HV › Xoá học viên (cuối menu, sau đường kẻ, chữ đỏ)');

  const d = await import('../../../shared/domain/index.ts');
  /** Nguồn web đã bỏ chú thích — để quét "không có X" không vấp chữ trong chú thích. */
  const docNguon = (rel: string) => fsMod.readFileSync(pathMod.join(REPO, rel), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');
  const quyenDu = { ghiLoTrinhTiep: true, chuyenLop: true, tamDung: true, quayLai: false, ketThuc: true, luuTru: false, boLuuTru: false };

  check('PR-XOA (3) · mucQuanLyHocVien + coTheXoa: "Xoá học viên" là mục CUỐI, nguyHiem + keTruoc; mục khác không có cờ', () => {
    const ds = d.mucQuanLyHocVien({ canEdit: true, lopHoc: { quyen: quyenDu }, cycle: { ratio: false }, status: 'active', coTheXoa: true });
    const cuoi = ds[ds.length - 1];
    /* PR-VAI-b (K3-48): vạch trước Xoá là vạch ĐỎ (`keTruoc: 'do'`); PR-OV2b: một vạch đậm (`dam`) tách bốn mục chính với các mục còn lại. */
    assert(cuoi.key === 'xoa-hoc-vien' && cuoi.nhan === 'Xoá học viên' && cuoi.nguyHiem === true && cuoi.keTruoc === 'do', JSON.stringify(cuoi));
    assert(ds.slice(0, -1).every((m) => !m.nguyHiem && m.keTruoc !== 'do') && ds.filter((m) => m.keTruoc === 'dam').length <= 1, 'chỉ mục Xoá mới đỏ và có vạch đỏ');
  });

  check('PR-XOA (3) · không coTheXoa → không có mục Xoá; GVBM (không mục nào) + coTheXoa false → menu rỗng', () => {
    const ds = d.mucQuanLyHocVien({ canEdit: true, lopHoc: { quyen: quyenDu }, cycle: null, status: 'active', coTheXoa: false });
    assert(!ds.some((m) => m.key === 'xoa-hoc-vien'), 'QL/GVCN không được thấy Xoá học viên');
    assert(d.mucQuanLyHocVien({ canEdit: false, lopHoc: null, cycle: null, status: 'active', coTheXoa: false }).length === 0, 'GVBM phải rỗng');
    /* Em đã lưu trữ (chỉ xem) vẫn xoá được — QT dọn dữ liệu thử. */
    const chiXem = d.mucQuanLyHocVien({ canEdit: true, lopHoc: { quyen: { ...quyenDu, ghiLoTrinhTiep: false, chuyenLop: false, tamDung: false, ketThuc: false, boLuuTru: true } },
      cycle: null, status: 'finished', coTheXoa: true }).map((m) => m.key);
    assert(chiXem.join() === 'info,lich-su-sua,xoa-hoc-vien', chiXem.join());   // OV-13j: Lịch sử sửa cả khi chỉ xem; P7: không còn Bỏ lưu trữ
  });

  check('PR-XOA (3) · XoaHocVienPanel theo khuôn: KhungPanel, nút đỏ (rà 11/11 G5-12: không ô gõ XOÁ), xoá xong về hồ sơ lớp; không SectionNote/fmtDate/Modal', () => {
    const pn = docNguon('web/src/modules/students/XoaHocVienPanel.tsx');
    assert(/<KhungPanel\b/.test(pn) && /btn btn-danger/.test(pn) && /disabled=\{busy \|\| !d\}/.test(pn) && !/CHU_XAC_NHAN_XOA/.test(pn), 'thiếu khuôn / nút đỏ, hoặc còn ô gõ XOÁ');
    assert(pn.includes('navigate(d.lopId ? `/hoc-vien/lop/${d.lopId}`'), 'xoá xong phải về hồ sơ lớp của HV');
    /* PR-N1 A7: không lộ lệnh npm trên màn hình — câu nhắc sao lưu nói với người dùng, không nói lệnh. */
    assert(pn.includes('Khôi phục được trong 30 ngày ở Lưu trữ › Đã xoá.'), 'thiếu dòng nhắc khôi phục (Q-RL2b)');
    assert(!/SectionNote|fmtDate\(|<Modal\b/.test(pn), 'panel xoá HV dùng thứ bị cấm');
    assert(/tabular-nums/.test(pn), 'cột số phải tabular-nums');
    const trang = docNguon('web/src/modules/students/StudentDetailPage.tsx');
    assert(/coTheXoa: !!data\.viewer\.coTheXoa/.test(trang) && /nguyHiem: m\.nguyHiem/.test(trang) && /menuHvTheoTang\(mucMenu\)/.test(trang), 'Hồ sơ HV chưa nối cờ Xoá vào ⋮');
    assert(/keTruoc\?: boolean/.test(docNguon('web/src/ui/MenuDong.tsx')), 'MenuDong thiếu keTruoc');   // GD-4c: Menu gộp vào MenuDong
  });

  // ==================================================================== Task 4 — xoá tài khoản

  console.log('\nPR-XOA (4) · Máy chủ: xoá tài khoản — xoá hẳn nếu chưa có dấu vết, xoá mềm nếu có; chặn và cảnh báo');

  const xoaTK = await import('../platform/xoaTaiKhoan.ts');
  const accounts = await import('../platform/accounts.ts');
  const auth = await import('../auth.ts');
  const timNguoiSvc = await import('../platform/timNguoi.ts');
  const classesSvc = await import('../classes/classes.ts');
  const casesSvc = await import('../cases/cases.ts');
  const { loadPrincipal } = await import('../permissions.ts');

  const COT_USERS = CANH.filter((x) => x.toi === 'users').map((x) => `${x.bang}.${x.cot}`);
  const demTro = (uid: number) => COT_USERS.reduce((s, k) => {
    const [bang, cot] = k.split('.');
    return s + (conn.prepare(`SELECT COUNT(*) AS n FROM ${bang} WHERE ${cot} = ?`).get(uid) as any).n;
  }, 0);
  const demDauVetThat = (uid: number) => xoaTK.COT_TRO_TAI_KHOAN.filter((x) => x.loai === 'dau_vet')
    .reduce((s, x) => s + (conn.prepare(`SELECT COUNT(*) AS n FROM ${x.bang} WHERE ${x.cot} = ?`).get(uid) as any).n, 0);
  const user = (uid: number) => conn.prepare('SELECT * FROM users WHERE id = ?').get(uid) as any;
  let tkSeq = 0;
  const taoTK = (ten: string, matKhau = 'matkhau-cu') => {
    tkSeq += 1;
    const email = `thu.xoa${tkSeq}.${ten}.pisa@gmail.com`;
    const { userId } = accounts.createAccount(P.admin, {
      email, password: matKhau, fullName: `Thu Xoa ${ten} ${tkSeq}`, roles: [{ role: 'teacher', branches: ['MB'] }],
    }) as { userId: number };
    return { id: userId, email, ten: `Thu Xoa ${ten} ${tkSeq}` };
  };

  check('PR-XOA T1 · COT_TRO_TAI_KHOAN (204 — Đợt 98 thêm 4 (khung_lap.tao_boi · dung_boi, khung_lap_viec.assignee_user_id, khung_lap_nguoi.user_id), Đợt 42d-1 thêm 2 (bai_chung.ghi_boi · sua_boi), Đợt 32b thêm 2 (bao_cao_ph_nguoi.user_id · giao_boi), N360 thêm 1 (viec_binh_luan_cam_xuc.nguoi_id), Đợt 15 thêm 1 thiết lập (thu_nhac.user_id), N326 thêm 1 (viec_han_gio.boi), N273 PR-57 thêm 1 (viec_sos_cha.phu_trach_id), N225 PR-32 thêm 1 (doi_nguoi_cham.tao_boi), N194 thêm 1 (viec_binh_luan.nguoi_id), S12 thêm 2 (tien_do_lop.ghi_boi · sua_boi), S5 PR 2 thêm 1 (push_dang_ky.user_id), N167 thêm 1 (viec_ten.sua_boi), N172 thêm 1 (bao_cao_ph_ls.nguoi), XM-2 N142 thêm 1 (viec_xong_nguoi.nguoi), N154 PR2 thêm 2 (viec_khoa.phu_trach_id · giao_boi), KC-1b thêm 1 (viec_khan_dong.boi), CV-M2 thêm 1 (viec_ket_qua.sua_boi), KHAN thêm 1 (viec_khan.boi), LPB-1 thêm 20 (phu_trach_id · giao_boi × 9 bảng phụ khung việc + ban_giao_gv), BO-BAO-CAO-PH thêm 1 (bao_cao_ph_bo_em.nguoi), TUYEN-0 thêm 1 thiết lập (tuyen_bo_theo_doi.user_id), VH-1b thêm 1 (viec_mo_ta.sua_boi), VH-1 thêm 1 (task_groups.tao_boi), TL-1 thêm 5 (vi_pham_tra_lai.nguoi_tra, nguoi_nhan, xong_boi, phu_trach_id, giao_boi), GV-1 thêm 13 (phu_trach_id · giao_boi × 4 bảng, meeting_phan.xong_boi · nhap_ho_boi, viec_theo_doi.user_id · them_boi, viec_giao_lan.boi), TU2-1 thêm 1 (tutors.user_id), HOC-TIEP thêm 1 (thi_that_lich_su.chon_boi), LG-12 thêm 1 (violations.khong_xu_ly_boi), LG-5c thêm 2 thiết lập (gv_cham_cot.user_id, examiner_user_id), TINH-HINH thêm 3 (tinh_hinh_hoc_tap.nguoi_gui, tra_loi_boi, rut_boi), QTV2-HAN thêm 1 (cau_hinh_phien_ban.nguoi_id), BC-DOT-QL thêm 1 (bao_cao_ph_dot.nguoi), BAO-CAO-PH thêm 1 (bao_cao_ph.sua_boi), HAN-BAO-PH thêm 1 (viec_han_lan.boi), PR-B thêm 5 (ban_giao_gv.nguoi_cu, nguoi_lam, tao_boi, ban_giao_gv_mon.nguoi_moi, ban_giao_gv_em.nguoi_ghi), PC-GV-A thêm 3 (doi_phan_cong.nguoi_cu, nguoi_moi, tao_boi), BAND-QUY-DOI thêm 1 (bang_quy_doi.nguoi_id), P9a XET-LAI thêm 1 (xet_lai_lo_trinh.nguoi_id), UI-HO-SO-LOP thêm 1 (danh_gia_dau_ra.sua_boi), SV-LOP thêm 1 (s_expert.xoa_boi), SV-S-EXPERT thêm 3, SV-YT-TVV thêm 2, SV-BAI-LOP thêm 2, TU-a thêm 3, OV-15c thêm 1, OV-13k thêm 1, OV-12g thêm 1, OV-3b thêm 2, PR-YT4 thêm 3, PR-HSM thêm 1, PR-LT2b thêm 2, PR-CT thêm 4, PR-MTa thêm 2, PR-LUI-a2 thêm 1, PR-OV2a thêm 1) BẰNG ĐÚNG tập cột FK trỏ users; đúng 12 cột thiết lập', () => {
    const coDinh = xoaTK.COT_TRO_TAI_KHOAN.map((x) => `${x.bang}.${x.cot}`);
    const thieu = COT_USERS.filter((k) => !coDinh.includes(k));
    const thua = coDinh.filter((k) => !COT_USERS.includes(k));
    assert(!thieu.length, thieu.map((k) => `Phân loại cột ${k} (dấu vết hay thiết lập)`).join('; '));
    /* BAOPH-0: +4 (discipline_measures.phu_trach_id · giao_boi, viec_xu_ly.phu_trach_id · giao_boi). TUYEN-0: +1 (tuyen_bo_theo_doi.user_id). BO-BAO-CAO-PH: +1 (bao_cao_ph_bo_em.nguoi). */
    /* VAI-0: +4 (meeting_phan.nguoi_luat, viec_bao_ph.nguoi_luat, lop_xep_lich.gan_boi dấu vết · lop_xep_lich.user_id thiết lập). */
    /* LPB-0: +5 dấu vết (viec_nhan_tin.phu_trach_id · giao_boi · nguoi_luat · tao_boi · xong_boi). N91: +1 dấu vết (viec_sos_cha.xong_boi). */
    assert(!thua.length && coDinh.length === 204 && new Set(coDinh).size === 204, `thừa/trùng: ${thua.join(', ')} · ${coDinh.length}`);
    const tl = xoaTK.COT_TRO_TAI_KHOAN.filter((x) => x.loai === 'thiet_lap').map((x) => `${x.bang}.${x.cot}`).sort();
    assert(JSON.stringify(tl) === JSON.stringify(['demo_sessions.user_id', 'gv_cham_cot.examiner_user_id', 'gv_cham_cot.user_id', 'lop_xep_lich.user_id', 'notifications.user_id', 'push_dang_ky.user_id', 'task_followers.user_id', 'teacher_assignments.user_id', 'thu_nhac.user_id', 'tuyen_bo_theo_doi.user_id',
      'user_emails.user_id', 'user_permissions.user_id', 'user_prefs.user_id', 'user_roles.user_id', 'user_skills.user_id']), tl.join());
  });

  /* Rà 11/11 G5-10: không còn xoá hẳn — tài khoản chưa làm gì cũng xoá mềm (khôi phục được), và không phải gõ lại email. */
  check('PR-XOA T2 · Tài khoản mới, chưa làm gì → cach "mem", không gõ lại (goLai null); xoá xong: deleted, phiên mất; Khôi phục được', () => {
    const a = taoTK('han');
    auth.createSession(a.id);
    const x = xoaTK.xemXoaTaiKhoan(P.admin, a.id);
    assert(x.cach === 'mem' && x.soDauVet === 0 && x.chan === null && x.email === a.email, JSON.stringify(x));
    const r = xoaTK.xoaTaiKhoan(P.admin, a.id);
    assert(r.cach === 'mem' && user(a.id)?.status === 'deleted', JSON.stringify([r, user(a.id)?.status]));
    assert(!(conn.prepare('SELECT 1 FROM demo_sessions WHERE user_id = ?').get(a.id)), 'còn phiên');
    xoaTK.khoiPhucTaiKhoan(P.admin, a.id);
    assert(user(a.id)?.status === 'active' && user(a.id)?.email === a.email, `khôi phục: ${JSON.stringify(user(a.id))}`);
  });

  /* GVBM thử: có điểm đã nhập + Case báo và đang phụ trách + dạy Reading MB FT 101; có phiên đang mở. */
  let gv = { id: 0, email: '', ten: '' };
  let tokenGv = '';
  let caseGv = 0;
  let dauVetTruoc = 0;

  check('PR-XOA T3 · GVBM có điểm đã nhập → cach "mem"; xoá xong: deleted, deleted_at, tên (đã xoá), email giải phóng, không mật khẩu/phiên/vai/phân công; dấu vết giữ nguyên', () => {
    gv = taoTK('gvbm');
    conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at)
                  VALUES (?, ?, 'reading', 0, '2026-01-01', 'active', ?)`).run(gv.id, FT, new Date().toISOString());
    const diem = conn.prepare('SELECT id FROM assessment_scores ORDER BY id LIMIT 1').get() as any;
    conn.prepare('UPDATE assessment_scores SET entered_by = ? WHERE id = ?').run(gv.id, diem.id);
    caseGv = (conn.prepare(`SELECT id FROM sos_cases WHERE status != 'done' ORDER BY id LIMIT 1`).get() as any).id;
    conn.prepare('UPDATE sos_cases SET reported_by = ?, owner_user_id = ? WHERE id = ?').run(gv.id, gv.id, caseGv);
    tokenGv = auth.createSession(gv.id);
    const x = xoaTK.xemXoaTaiKhoan(P.admin, gv.id);
    assert(x.cach === 'mem' && x.soDauVet >= 3 && x.chan === null, JSON.stringify(x));
    assert(x.chiTiet.some((c) => c.nhan === 'điểm đã nhập' && c.so === 1) && x.chiTiet.some((c) => c.nhan === 'Case'), JSON.stringify(x.chiTiet));
    dauVetTruoc = demDauVetThat(gv.id);
    const r = xoaTK.xoaTaiKhoan(P.admin, gv.id);
    assert(r.cach === 'mem', JSON.stringify(r));
    const u = user(gv.id);
    assert(u.status === 'deleted' && !!u.deleted_at && u.full_name === `${gv.ten} (đã xoá)` && u.email === `da-xoa-${gv.id}@invalid`
      && u.password_hash !== null, JSON.stringify(u));   // #1418: mật khẩu GIỮ (đăng nhập chặn theo status) — Hoàn tác đăng nhập lại được
    const dem = (sql: string) => (conn.prepare(sql).get(gv.id) as any).n;
    assert(dem('SELECT COUNT(*) AS n FROM demo_sessions WHERE user_id = ?') === 0, 'còn phiên');
    assert(dem(`SELECT COUNT(*) AS n FROM user_roles WHERE user_id = ? AND status = 'active'`) === 0, 'còn vai active');
    assert(dem(`SELECT COUNT(*) AS n FROM teacher_assignments WHERE user_id = ? AND status = 'active'`) === 0, 'còn phân công active');
    const ta = conn.prepare('SELECT status, effective_to FROM teacher_assignments WHERE user_id = ?').get(gv.id) as any;
    assert(ta.status === 'ended' && ta.effective_to === TODAY, JSON.stringify(ta));
    /* N69: Case người nghỉ đứng tên chuyển về người theo luật (lớp có người) → dấu vết owner_user_id bớt; mọi dấu vết khác giữ. */
    const caseChuyen = (conn.prepare(`SELECT owner_user_id o FROM sos_cases WHERE id = ?`).get(caseGv) as any).o !== gv.id ? 1 : 0;
    assert(demDauVetThat(gv.id) === dauVetTruoc - caseChuyen, `dấu vết đổi: ${dauVetTruoc} → ${demDauVetThat(gv.id)} (Case chuyển ${caseChuyen})`);
  });

  check('PR-XOA T4 · Tạo lại tài khoản ĐÚNG email cũ được; đăng nhập email cũ + mật khẩu cũ → "Email hoặc mật khẩu không đúng."', () => {
    const { userId } = accounts.createAccount(P.admin, {
      email: gv.email, password: 'matkhau-moi', fullName: 'Nguoi Moi Cung Email', roles: [{ role: 'teacher', branches: ['MB'] }],
    }) as { userId: number };
    assert(userId !== gv.id, 'phải là tài khoản mới');
    t.assertThrows(() => accounts.login(gv.email, 'matkhau-cu'), /Email hoặc mật khẩu không đúng\./, 'mật khẩu cũ vẫn vào được');
    assert(accounts.login(gv.email, 'matkhau-moi').userId === userId, 'tài khoản mới đăng nhập được');
  });

  check('PR-XOA T5 · Người đã xoá ẩn khỏi mọi ô chọn: /ref/nguoi, /ref/users, /ref/teachers, ứng viên phân công; phiên cũ hết', () => {
    const q = 'Thu Xoa gvbm';
    /* Đối chứng: một GV còn hoạt động cùng tên gần giống PHẢI hiện — để "không thấy" dưới đây không phải vì ô tìm trả rỗng. */
    const conDung = taoTK('gvbm');
    assert(timNguoiSvc.timNguoi(P.admin, { q }).some((r) => r.id === conDung.id), 'đối chứng: timNguoi không thấy GV còn hoạt động');
    assert(classesSvc.classTeachers(P.admin, FT).candidates.some((r: any) => r.id === conDung.id), 'đối chứng: ứng viên phân công');
    assert(!timNguoiSvc.timNguoi(P.admin, { q }).some((r) => r.id === gv.id), 'timNguoi còn người đã xoá');
    assert(!classesSvc.classTeachers(P.admin, FT).candidates.some((r: any) => r.id === gv.id), 'ứng viên phân công còn người đã xoá');
    /* /ref/users viết thẳng trong routes — khẳng định câu lọc người còn hoạt động. /ref/teachers (PR-QU: `giaoVienPhanCong`) kiểm hành vi. */
    const routes = docNguon('server/src/routes/index.ts');
    const khoi = (duong: string) => routes.slice(routes.indexOf(`api.get('${duong}'`), routes.indexOf(`api.get('${duong}'`) + 1200);
    assert(/status\s*=\s*'active'/.test(khoi('/ref/users')), '/ref/users không lọc active');
    const refGv = classesSvc.giaoVienPhanCong(P.admin, {}) as any[];
    assert(refGv.some((r) => r.id === conDung.id) && !refGv.some((r) => r.id === gv.id), '/ref/teachers còn người đã xoá');
    assert(auth.resolveSession(tokenGv) === null, 'phiên cũ vẫn dùng được');
  });

  check('PR-XOA T6 · Lịch sử giữ tên kèm "(đã xoá)": Case người đó từng báo', () => {
    const d6 = casesSvc.caseDetail(P.admin, caseGv) as any;
    assert(typeof d6.reportedBy === 'string' && d6.reportedBy.endsWith(' (đã xoá)'), `reportedBy = ${d6.reportedBy}`);
  });

  check('PR-XOA T7 · Chặn: tự xoá mình; Quản trị hệ thống cuối cùng; GVCN lớp đang học ("Đổi GVCN lớp … trước.") — không gì đổi', () => {
    const tuXoa = xoaTK.xemXoaTaiKhoan(P.admin, P.admin.userId);
    assert(tuXoa.chan === 'Không tự xoá tài khoản của chính mình.', String(tuXoa.chan));
    assert(maLoi(() => xoaTK.xoaTaiKhoan(P.admin, P.admin.userId)) === 400, 'tự xoá phải 400');
    /* QT thứ hai xoá QT gốc: được khi còn QT khác; hết QT khác (vai QT thứ hai tạm kết thúc) → chặn. */
    const q2 = accounts.createAccount(P.admin, {
      email: `thu.xoa.qt${Date.now() % 100000}.pisa@gmail.com`, password: 'matkhau-qt', fullName: 'Thu Xoa QT', roles: [{ role: 'system_admin', branches: [] }],
    }) as { userId: number };
    const pQ2 = loadPrincipal(q2.userId);
    assert(xoaTK.xemXoaTaiKhoan(pQ2, P.admin.userId).chan === null, 'còn QT khác thì không chặn "QT cuối"');
    conn.prepare(`UPDATE user_roles SET status = 'ended' WHERE user_id = ?`).run(q2.userId);
    try {
      assert(xoaTK.xemXoaTaiKhoan(pQ2, P.admin.userId).chan === 'Đây là Quản trị hệ thống cuối cùng.', 'phải chặn QT cuối');
    } finally { conn.prepare(`UPDATE user_roles SET status = 'active' WHERE user_id = ?`).run(q2.userId); }
    const gvcnId = P.normalCoreTeacher.userId;
    const truoc = JSON.stringify(user(gvcnId));
    const x = xoaTK.xemXoaTaiKhoan(P.admin, gvcnId);
    /* RKC-6: GVCN không còn chặn — cảnh báo "sẽ thiếu GVCN" + hỏi lúc xoá (409, chưa đổi gì). */
    assert(x.chan === null && x.canhBao.some((c: string) => /^Lớp .*MB FOU 12.* sẽ thiếu GVCN/.test(c)), JSON.stringify(x));
    assert(maLoi(() => xoaTK.xoaTaiKhoan(P.admin, gvcnId)) === 409, 'GVCN phải hỏi (409)');
    assert(JSON.stringify(user(gvcnId)) === truoc, 'chưa đồng ý mà vẫn đổi');
  });

  check('6C-NHO · B1-11 (thay RKC-6): tài khoản có dấu vết, chưa có email → xoá thẳng (không gõ lại họ tên), xoá mềm', () => {
    const k = accounts.createAccount(P.admin, {
      email: `thu.xoa.ko.email${Date.now() % 100000}.pisa@gmail.com`, password: 'matkhau-ko-email', fullName: 'Thu Xoa Khong Email', roles: [{ role: 'teacher', branches: ['MB'] }],
    }) as { userId: number };
    conn.prepare('UPDATE users SET email = NULL WHERE id = ?').run(k.userId);
    conn.prepare(`INSERT INTO audit_logs (actor_user_id, action, entity_type, created_at) VALUES (?, 'thu', 'thu', ?)`).run(k.userId, new Date().toISOString());   // G5-10: có dấu vết mới phải gõ lại
    const x = xoaTK.xemXoaTaiKhoan(P.admin, k.userId);
    assert(x.chan === null && x.soDauVet > 0 && !('goLai' in x), JSON.stringify(x));
    xoaTK.xoaTaiKhoan(P.admin, k.userId);
    assert(user(k.userId)?.status === 'deleted', 'xoá thẳng → deleted');
  });

  check('PR-XOA T8 · Cảnh báo: GVBM → "Lớp … sẽ thiếu GV môn …"; việc đang giao có số', () => {
    const g = taoTK('canhbao');
    conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at)
                  VALUES (?, ?, 'reading', 0, '2026-01-01', 'active', ?)`).run(g.id, FT, new Date().toISOString());
    const cs = conn.prepare(`SELECT id FROM sos_cases WHERE status != 'done' AND id != ? ORDER BY id DESC LIMIT 2`).all(caseGv) as any[];
    for (const r of cs) conn.prepare('UPDATE sos_cases SET owner_user_id = ? WHERE id = ?').run(g.id, r.id);
    const x = xoaTK.xemXoaTaiKhoan(P.admin, g.id);
    assert(x.canhBao.includes('Lớp MB FT 101 sẽ thiếu GV môn Reading.'), x.canhBao.join(' | '));
    /* Cùng môn ở lớp thứ hai → vẫn MỘT dòng, gộp mã lớp. */
    conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at)
                  VALUES (?, ?, 'reading', 0, '2026-01-01', 'active', ?)`).run(g.id, t.classId('MB FOU 12'), new Date().toISOString());
    const x2 = xoaTK.xemXoaTaiKhoan(P.admin, g.id);
    /* PR-UXF-a U1: lớp sắp theo `soSanhLop` (không theo chữ cái). */
    assert(x2.canhBao.includes('Lớp MB FT 101, MB FOU 12 sẽ thiếu GV môn Reading.') && x2.canhBao.filter((c) => /thiếu GV môn/.test(c)).length === 1,
      x2.canhBao.join(' | '));
    assert(x.viec.tong >= 1 && !x.canhBao.some((c) => /Case\/việc/.test(c)), JSON.stringify(x.viec));   // Đợt 65b: bảng số việc thay câu cảnh báo
  });

  check('PR-XOA T9 · Quyền: QL → 403 cả xem và xoá; xoá lần hai → 400 "Tài khoản đã xoá."', () => {
    const a = taoTK('quyen');
    conn.prepare(`INSERT INTO audit_logs (actor_user_id, action, entity_type, created_at) VALUES (?, 'thu', 'thu', ?)`).run(a.id, new Date().toISOString());   // G5-10: có dấu vết mới phải gõ lại
    assert(maLoi(() => xoaTK.xemXoaTaiKhoan(P.mbManager, a.id)) === 403, 'QL xem phải 403');
    assert(maLoi(() => xoaTK.xoaTaiKhoan(P.mbManager, a.id)) === 403, 'QL xoá phải 403');
    assert(!!user(a.id) && user(a.id).status !== 'deleted', 'QL 403 mà vẫn xoá');
    t.assertThrows(() => xoaTK.xoaTaiKhoan(P.admin, gv.id), /Tài khoản đã xoá — bấm Khôi phục/, 'xoá lần hai');
    t.assertThrows(() => xoaTK.xemXoaTaiKhoan(P.admin, gv.id), /Tài khoản đã xoá — bấm Khôi phục/, 'xem tài khoản đã xoá');
  });

  check('PR-XOA T10 · listAccounts có dòng đã xoá kèm deletedAt; setRoles / resetPassword / quyền riêng trên tài khoản đã xoá → 400', () => {
    const row = accounts.listAccounts(P.admin).find((r) => r.id === gv.id);
    assert(!!row && row.status === 'deleted' && !!row.deletedAt, JSON.stringify(row));
    t.assertThrows(() => accounts.setRoles(P.admin, gv.id, [{ role: 'teacher', branches: ['MB'] }]), /Tài khoản đã xoá — bấm Khôi phục/, 'setRoles');
    t.assertThrows(() => accounts.resetPassword(P.admin, gv.id, 'matkhau-xyz'), /Tài khoản đã xoá — bấm Khôi phục/, 'resetPassword');
    t.assertThrows(() => accounts.setUserPermissions(P.admin, gv.id, []), /Tài khoản đã xoá — bấm Khôi phục/, 'setUserPermissions');
    /* RKC-6 (PTA 8): Khôi phục tài khoản xoá mềm — QL 403; Quản trị khôi phục → đang dùng, tên bỏ "(đã xoá)", vai trả lại; khôi phục lần hai 400. */
    assert(maLoi(() => xoaTK.khoiPhucTaiKhoan(P.mbManager, gv.id)) === 403, 'QL khôi phục phải 403');
    conn.exec('BEGIN IMMEDIATE');
    try {
      const kp = xoaTK.khoiPhucTaiKhoan(P.admin, gv.id);
      const u2 = user(gv.id);
      assert(kp.ok && u2.status === 'active' && !/\(đã xoá\)/.test(u2.full_name) && (!String(u2.email).endsWith('@invalid') || kp.canhBao.some((c: string) => /đã có tài khoản khác/.test(c))), JSON.stringify({ kp, u2 }));   // email cũ đã có người dùng → giữ, báo
      assert(maLoi(() => xoaTK.khoiPhucTaiKhoan(P.admin, gv.id)) === 400, 'khôi phục lần hai phải 400');
    } finally { conn.exec('ROLLBACK'); }
  });

  /* #1418 (PTA): Hoàn tác xoá phải trả ĐỦ — phân công, quyền riêng, email phụ, đăng nhập bằng mật khẩu cũ. */
  check('PR-XOA T13 · xoá → Khôi phục (Hoàn tác): phân công lớp, quyền riêng, email phụ trả lại; đăng nhập mật khẩu cũ được; lớp đã có GVCN khác → cảnh báo, không chen', () => {
    conn.exec('BEGIN IMMEDIATE');
    try {
      const a = taoTK('hoantac');
      const nay = new Date().toISOString();
      const pcMon = Number(conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?, ?, 'listening', 0, '2026-01-01', 'active', ?)`)
        .run(a.id, FT, nay).lastInsertRowid);
      conn.prepare(`UPDATE teacher_assignments SET status = 'ended' WHERE class_id = ? AND skill = 'listening' AND status = 'active' AND user_id != ?`).run(FT, a.id);
      const quyen = (conn.prepare('SELECT id FROM permissions ORDER BY id LIMIT 1').get() as any).id;
      conn.prepare(`INSERT INTO user_permissions (user_id, permission_id, branch_id, note, granted_by, created_at) VALUES (?, ?, NULL, 'thử', ?, ?)`).run(a.id, quyen, P.admin.userId, nay);
      conn.prepare(`INSERT INTO user_emails (user_id, email, created_at) VALUES (?, ?, ?)`).run(a.id, `phu.${a.id}.pisa@gmail.com`, nay);
      conn.prepare(`INSERT INTO audit_logs (actor_user_id, action, entity_type, created_at) VALUES (?, 'thu', 'thu', ?)`).run(a.id, nay);   // có dấu vết
      xoaTK.xoaTaiKhoan(P.admin, a.id);
      assert(user(a.id).status === 'deleted', 'tiền đề: đã xoá');
      const kp = xoaTK.khoiPhucTaiKhoan(P.admin, a.id);
      const pc = conn.prepare('SELECT status, effective_to FROM teacher_assignments WHERE id = ?').get(pcMon) as any;
      assert(pc.status === 'active' && pc.effective_to === null, `phân công: ${JSON.stringify(pc)}`);
      assert(!!conn.prepare('SELECT 1 FROM user_permissions WHERE user_id = ? AND permission_id = ?').get(a.id, quyen), 'quyền riêng');
      assert(!!conn.prepare('SELECT 1 FROM user_emails WHERE user_id = ?').get(a.id), 'email phụ');
      assert(accounts.login(a.email, 'matkhau-cu').userId === a.id, 'đăng nhập mật khẩu cũ');
      assert(!kp.canhBao.some((c: string) => /Đặt lại mật khẩu/.test(c)), `không cần đặt lại mật khẩu: ${kp.canhBao}`);
      /* Lớp đã có người khác giữ môn đó lúc khôi phục → không chen, cảnh báo. */
      xoaTK.xoaTaiKhoan(P.admin, a.id);
      const b = taoTK('cho-cu');
      conn.prepare(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?, ?, 'listening', 0, '2026-01-01', 'active', ?)`).run(b.id, FT, nay);
      const kp2 = xoaTK.khoiPhucTaiKhoan(P.admin, a.id);
      assert((conn.prepare('SELECT status FROM teacher_assignments WHERE id = ?').get(pcMon) as any).status === 'ended' && kp2.canhBao.some((c: string) => /đã có người khác/.test(c)), JSON.stringify(kp2));
    } finally { conn.exec('ROLLBACK'); }
  });

  check('PR-XOA T11 · Số câu SQL: xem trước ≤ 34, xoá mềm (có / chưa có dấu vết) ≤ 96 (Đợt 79c +39: đọc lại hộp chuyển để gom tin, cố định theo số HV, lớp · Đợt 71f +2 câu Case người đó giữ ở lớp đã thôi dạy · Đợt 71k +1 câu việc Trao đổi với PH người đó giữ · S5 PR 2 +1 câu xoá đăng ký đẩy · LPB-1 +1 câu việc Head hết quyền · LPB-0 +1 câu chốt lại việc Nhận thông tin của người hết vai · #1418: +3 câu chụp email phụ / quyền / phân công · N69 +1 câu đọc việc đứng tên)', () => {
    const han = taoTK('demhan');
    const mem = taoTK('demmem');
    conn.prepare(`INSERT INTO audit_logs (actor_user_id, action, entity_type, created_at) VALUES (?, 'thu', 'thu', ?)`).run(mem.id, new Date().toISOString());
    const nXem = demTruyVan(() => { xoaTK.xemXoaTaiKhoan(P.admin, mem.id); });
    const nMem = demTruyVan(() => { xoaTK.xoaTaiKhoan(P.admin, mem.id); });
    const nHan = demTruyVan(() => { xoaTK.xoaTaiKhoan(P.admin, han.id); });
    assert(user(mem.id)?.status === 'deleted' && user(han.id)?.status === 'deleted', 'tiền đề: cả hai xoá mềm (G5-10)');
    /* XOA-b: câu đếm dấu vết chia nhóm ≤ 20 vế cho Turso — mỗi nhóm thêm là một câu (xem/xoá đều đếm dấu vết một lần). */
    const them = xoaTK.CAU_DAU_VET.length - 1;
    /* Đợt 65b câu 12: +một lượt đọc Công việc của người bị xoá (~25 câu, thao tác hiếm của Quản trị); không có việc thì không mô phỏng, không báo Head. */
    /* Đợt 71f: +2 câu — lượt đọc Công việc đó gồm Case người bị xoá đang giữ ở lớp đã thôi dạy (N140). */
    assert(nXem <= 34 + them && nMem <= 96 + them && nHan <= 96 + them,   // 62i (N543): +1 câu tra hẹn chưa tới tuần theo người hết vai (`xetLaiHen`) · N203 (C): +1 câu HV người này là TVV (đặt trống, nhớ để Khôi phục) · PR-B: +1 câu người viết Bàn giao đổi GV hết vai (`banGiaoGvHetVai`) · LPB-1: +1 câu việc Head giao cho người hết quyền chốt / xếp lịch (`khungHetQuyen`)
      `xem ${nXem}, mềm ${nMem}, chưa dấu vết ${nHan} (thêm ${them} câu vì chia nhóm)`);
  });

  check('PR-XOA T12 · audit user.delete đúng một dòng mỗi lần xoá (tên cũ, cách xoá, số dấu vết)', () => {
    /* Lọc theo tên cũ: SQLite cấp lại id của tài khoản đã xoá HẲN ở T2 cho tài khoản tạo sau (xem X14). */
    const rows = conn.prepare(`SELECT actor_user_id, entity_label, after_json FROM audit_logs WHERE action = 'user.delete' AND entity_id = ? AND entity_label = ?`)
      .all(gv.id, gv.ten) as any[];
    assert(rows.length === 1, `số dòng: ${rows.length}`);
    const a = JSON.parse(rows[0].after_json);
    assert(rows[0].entity_label === gv.ten && rows[0].actor_user_id === P.admin.userId && a.cach === 'mem' && a.soDauVet === dauVetTruoc,
      JSON.stringify(rows[0]));
  });

  const attemptsSvc = await import('../fasttrack/attempts.ts');
  check('PR-XOA X14 · Id lượt Test của HV đã xoá được cấp lại cho lượt mới → lịch sử điểm của lượt mới KHÔNG lẫn nhật ký cũ (Q1 giữ nhật ký)', () => {
    const e = taoHocVienDuDuLieu();
    conn.prepare(`INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, entity_label, after_json, created_at)
                  VALUES (?, 'score.edit', 'assessment_attempt', ?, 'cũ', '{}', ?)`).run(U, e.a2, new Date().toISOString());
    assert(attemptsSvc.scoreHistoryOf(e.a2).length === 1, 'tiền đề: lượt cũ có một dòng lịch sử điểm');
    xoaHV.xoaHocVien(P.admin, e.sid, { maXacNhan: e.ma });
    const moi = taoHV(taoLop(3));
    const cy = (conn.prepare('SELECT id FROM learning_cycles WHERE student_id = ?').get(moi) as any).id;
    conn.prepare(`INSERT INTO assessment_attempts (id, cycle_id, student_id, attempt_no, created_at) VALUES (?,?,?,1,?)`)
      .run(e.a2, cy, moi, new Date(Date.now() + 1_000).toISOString());
    assert(attemptsSvc.scoreHistoryOf(e.a2).length === 0, 'lượt mới hiện lịch sử điểm của HV đã xoá');
  });

  // ==================================================================== Task 5 — Tài khoản › ⋯ › Xoá tài khoản

  console.log('\nPR-XOA (5) · Giao diện: Quản trị hệ thống › Tài khoản › ⋯ › Xoá tài khoản, nút lọc Đang dùng / Đã xoá');

  check('PR-XOA (5) · XoaTaiKhoanPanel theo khuôn: KhungPanel, nút đỏ chỉ tắt khi bị chặn (B1-11: không gõ lại email), Hoàn tác = Khôi phục; không SectionNote/fmtDate/Modal', () => {
    const vo = docNguon('web/src/modules/platform/XoaTaiKhoanPanel.tsx'), hop = docNguon('web/src/modules/platform/HopChuyenNguoi.tsx'), pn = vo + hop;   // Đợt 77e: thân hộp dùng chung bốn cửa
    assert(/<KhungPanel\b/.test(pn) && /nguy \? 'btn-danger'/.test(hop) && /nguy=\{xoa\}/.test(hop) && /tat=\{!!x\.chan \|\| \(doi && !giao\)\}/.test(hop) && !/khop|Gõ lại email/.test(pn), 'thiếu khuôn / nút đỏ / còn ô gõ lại');
    assert(/toast\.hoanTac\(/.test(pn) && pn.includes('/khoi-phuc`'), 'G5-10: Hoàn tác sau xoá phải gọi Khôi phục');
    /* PR-23 K8-14 (rà 16/12): câu thường nêu hậu quả + đường khôi phục; chữ trên màn không còn "dấu vết" / lưu ý tĩnh sao lưu. */
    assert(pn.includes('Khoá đăng nhập, ẩn khỏi danh sách; lịch sử vẫn giữ tên. Khôi phục được ở Tài khoản › Đã xoá.') && !/t\('[^']*(dấu vết|sao lưu)/.test(pn), 'thiếu câu hậu quả / còn chữ kỹ thuật');
    assert(!/SectionNote|fmtDate\(|<Modal\b/.test(pn), 'panel xoá tài khoản dùng thứ bị cấm');
  });

  check('PR-XOA (5) · AccountsAdmin: ⋯ "Xoá tài khoản" chữ đỏ; nút lọc "Đang dùng" / "Đã xoá"; dòng đã xoá không có Sửa/⋯', () => {
    const ad = docNguon('web/src/modules/platform/AccountsAdmin.tsx');
    assert(/nhan: t\('Xoá tài khoản'\), nguyHiem: true/.test(ad) && /nhan: t\('Đang dùng'\), so: /.test(ad) && /nhan: t\('Đã xoá'\), so: /.test(ad), 'thiếu mục Xoá / nút lọc');   // EN-SOT: chữ qua t()
    assert(/u\.status === 'deleted' \? \([\s\S]{0,120}\{t\('Đã xoá \{ngay\}', \{ ngay: ngay\(u\.deletedAt\) \}\)\}[\s\S]{0,200}t\('Khôi phục'\)/.test(ad), 'dòng đã xoá phải ghi "Đã xoá {ngày}" + nút Khôi phục (RKC-6) thay cho Sửa/⋯');
    assert(/nguyHiem\?: boolean/.test(docNguon('web/src/ui/MenuDong.tsx')), 'MenuDong thiếu nguyHiem');
  });

  // ==================================================================== Task 6 — lệnh kiểm chỉ đọc

  /* PR-DEPLOY (Task 4): `kiem-sau-xoa` hết việc (dữ liệu thử đã dọn, DB reset) → thay bằng `kiem-sau-init`, cùng luật CHỈ ĐỌC. */
  console.log('\nPR-XOA (6) · npm run kiem-sau-init (thay kiem-sau-xoa, PR-DEPLOY) — CHỈ ĐỌC');

  check('PR-XOA (6) · kiemSauInit.ts (bỏ chú thích) không có .run( / .exec( / INSERT / UPDATE / DELETE; package.json có lệnh, không còn kiem-sau-xoa', () => {
    const nguon = docNguon('server/src/ops/kiemSauInit.ts');
    const cam = ['.run(', '.exec(', 'INSERT', 'UPDATE', 'DELETE'].filter((x) => nguon.includes(x));
    assert(!cam.length, `lệnh chỉ đọc có câu ghi: ${cam.join(', ')}`);
    assert(/prepare\('PRAGMA foreign_key_check'\)/.test(nguon) && nguon.includes('DEFAULT_ADMIN_PASSWORD'), 'thiếu mục khoá ngoại hoặc mật khẩu demo');
    const pkg = JSON.parse(fsMod.readFileSync(pathMod.join(REPO, 'package.json'), 'utf8'));
    assert(/ops\/kiemSauInit\.js$/.test(pkg.scripts?.['kiem-sau-init'] ?? ''), 'package.json thiếu kiem-sau-init');
    assert(!pkg.scripts?.['kiem-sau-xoa'] && !fsMod.existsSync(pathMod.join(REPO, 'server/src/ops/kiemSauXoa.ts')), 'kiem-sau-xoa phải xoá hẳn');
  });
}
