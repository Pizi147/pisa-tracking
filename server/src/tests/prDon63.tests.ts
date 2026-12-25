/**
 * PHÉP KIỂM PR-63 (đợt dọn sau N273, máy chủ) — mọi ca ghi chạy trong giao dịch cuộn lại:
 *  ý 2  em Kết thúc học theo lớp kết thúc → việc Ý thức của đợt cũ giữ GVCN lớp gốc (trước: Head — ghi danh `completed` không có `ended_at`)
 *  ý 3  lớp đã kết thúc: đợt Báo cáo PH mở trước ngày kết thúc vẫn liệt kê HV kết thúc cùng lớp (trước: "0/0 HV")
 *  ý 4  tin "đã khôi phục" tới CÙNG người nhận tin thu hồi (người lập) + người đã thu hồi, trừ người bấm
 */
import { emailThu } from '../seed/emailThu.ts';

export async function runPrDon63Tests(t: any) {
  const { check, assert, conn, TODAY, P, addDays, classId } = t;
  console.log('\nPR-63 · đợt dọn N273: người giữ Ý thức khi lớp kết thúc · Báo cáo PH lớp kết thúc · tin khôi phục');
  const intake: any = await import('../classes/intake.ts');
  const week: any = await import('../platform/week.ts');
  const util: any = await import('../util.ts');
  const xu: any = await import('../yThuc/xuLy.ts');
  const viol: any = await import('../yThuc/violations.ts');
  const bc: any = await import('../classes/baoCaoPh.ts');
  const { nguoiGiuLanXuLy } = await import('../yThuc/access.ts');
  const { roiLop } = await import('../cases/lucHan.ts');
  const { boLichTuTao } = await import('./luotThu.ts');
  const { getConfig, setConfig } = await import('../demoConfig.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const hanMd: any = await import('../../../shared/domain/index.ts');
  const csGoc: any = await import('../../../shared/domain/cauHinhCaseSos.ts');
  const csSv: any = await import('../platform/cauHinhCaseSos.ts');
  const { mocHan }: any = await import('../platform/cauHinh.ts');
  const web = { hanMd: (await import('node:fs')).readFileSync(new URL('../../../../web/src/modules/platform/HanMacDinhAdmin.tsx', import.meta.url), 'utf8') };
  if (!conn) return;
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const run = (sql: string, ...a: unknown[]) => conn.prepare(sql).run(...a);
  const NGAY_GOC = getConfig('demo_date');
  const thu = (homNay: string | null, fn: () => void) => () => {
    conn.exec('BEGIN IMMEDIATE');
    try { if (homNay) setConfig('demo_date', homNay); xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); setConfig('demo_date', NGAY_GOC); xoaNho(); }
  };
  const NOW = new Date().toISOString();
  /* Kết thúc lớp như `ketThucLop` + `doiTrangThai` finished: em finished + Lưu trữ, ghi danh `completed` KHÔNG `ended_at`, lớp finished. */
  const ketThucLop = (lop: number, ngay: string, ems: number[]) => {
    for (const sid of ems) {
      run(`UPDATE students SET status = 'finished', finished_at = ?, archived_at = ? WHERE id = ?`, ngay, NOW, sid);
      run(`UPDATE enrollments SET status = 'completed', end_kind = 'ket_thuc' WHERE student_id = ? AND class_id = ? AND status IN ('active', 'paused')`, sid, lop);
    }
    run(`UPDATE classes SET status = 'finished', finished_at = ? WHERE id = ?`, ngay, lop);
    xoaNho();
  };

  check('PR-63 ý 2 · lớp kết thúc (em Kết thúc học cùng lớp) → lần xử lý đã xong vẫn do GVCN lớp gốc giữ, không nhảy về Head', thu('2026-11-25', () => {
    const MB = one(`SELECT id FROM branches WHERE code = 'MB'`).id as number;
    const A = (one(`SELECT ur.user_id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id
       WHERE r.key = 'teacher' AND ur.status = 'active' AND ur.branch_id = ? AND u.status = 'active' AND u.deleted_at IS NULL ORDER BY ur.user_id LIMIT 1`, MB)).user_id as number;
    const X = (intake.createClass(P.admin, { code: `MB D63-${Math.random().toString(36).slice(2, 6)}`, branchId: MB, kind: 'FT', isFastTrack: true, route: 'LT1',
      startDate: '2026-09-07', startPeriodId: week.ensurePeriod('2026-09-07').id }) as any).id as number;
    run(`INSERT INTO teacher_assignments (user_id, class_id, skill, is_core, effective_from, status, created_at) VALUES (?,?, NULL, 1, '2026-09-01', 'active', ?)`, A, X, NOW);
    const ten = `Thử D63 ${Math.random().toString(36).slice(2, 6)}`;
    const sid = Number(run(`INSERT INTO students (student_code, full_name, normalized_name, branch_id, status, created_at) VALUES (?,?,?,?, 'active', ?)`,
      `PISA-D63-${ten.slice(-4)}`, ten, util.normalizeName(ten), MB, NOW).lastInsertRowid);
    run(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?,?, 'active', '2026-09-07', ?)`, sid, X, NOW);
    const v = Number(run(`INSERT INTO violations (student_id, class_id, category, occurred_on, reported_on, reported_by, description, yeu_cau_xu_ly, han_xu_ly, created_at)
        VALUES (?, ?, 'homework', '2026-11-10', '2026-11-10', ?, '', 1, '2026-11-14', ?)`, sid, X, A, NOW).lastInsertRowid);
    const m = Number(run(`INSERT INTO discipline_measures (student_id, kind, status, performed_on, created_at, created_by) VALUES (?, 'report_1', 'done', '2026-11-12', ?, ?)`,
      sid, NOW, A).lastInsertRowid);
    run(`INSERT INTO measure_violations (measure_id, violation_id, added_by, added_at) VALUES (?,?,?,?)`, m, v, A, NOW);
    ketThucLop(X, '2026-11-20', [sid]);
    assert(roiLop([[sid, X]]).get(`${sid}:${X}`)?.roi === '2026-11-20', `ngày rời = ngày kết thúc học: ${JSON.stringify([...roiLop([[sid, X]])])}`);
    assert(nguoiGiuLanXuLy(m, sid) === A, `GVCN lớp gốc giữ: ${nguoiGiuLanXuLy(m, sid)} (A = ${A})`);
    /* Hoàn tác Kết thúc học (ghi danh về active, em active) → lại "chưa rời" như cũ. */
    run(`UPDATE students SET status = 'active', finished_at = NULL, archived_at = NULL WHERE id = ?`, sid);
    run(`UPDATE enrollments SET status = 'active', end_kind = NULL WHERE student_id = ? AND class_id = ?`, sid, X);
    xoaNho();
    assert(!roiLop([[sid, X]]).has(`${sid}:${X}`), 'Hoàn tác Kết thúc học: không còn ngày rời');
  }));

  check('PR-63 ý 3 · lớp đã kết thúc: đợt Báo cáo PH mở trước ngày kết thúc vẫn có HV kết thúc cùng lớp; HV kết thúc học trước đó vẫn không có', thu(null, () => {
    const c = one(`SELECT c.* FROM classes c WHERE c.programme_code IS NOT NULL AND c.status = 'active' AND c.branch_id = (SELECT id FROM branches WHERE code = 'MB')
        AND (SELECT COUNT(*) FROM enrollments e JOIN students s ON s.id = e.student_id WHERE e.class_id = c.id AND e.status = 'active' AND s.status = 'active' AND s.archived_at IS NULL) >= 2
      ORDER BY c.id LIMIT 1`);
    assert(!!c, 'nền: có lớp MB có chương trình, ≥ 2 HV');
    const tr0 = bc.trangBaoCaoPh(P.admin, c.id);
    assert(!!tr0.dot && tr0.em.length >= 2, `nền: đợt đang mở có HV: ${tr0.dot} ${tr0.em.length}`);
    const ems = all(`SELECT e.student_id AS id FROM enrollments e JOIN students s ON s.id = e.student_id WHERE e.class_id = ? AND e.status = 'active' AND s.status = 'active'`, c.id)
      .map((r) => r.id as number);
    const coTruoc = tr0.em.map((e: any) => e.id as number);
    const truoc = coTruoc[0];
    /* một em Kết thúc học từ hôm qua (không cùng lớp kết thúc) */
    run(`UPDATE students SET status = 'finished', finished_at = ?, archived_at = ? WHERE id = ?`, addDays(TODAY, -1), NOW, truoc);
    run(`UPDATE enrollments SET status = 'completed', end_kind = 'ket_thuc' WHERE student_id = ? AND class_id = ?`, truoc, c.id);
    ketThucLop(c.id, TODAY, ems.filter((id) => id !== truoc));
    const tr1 = bc.trangBaoCaoPh(P.admin, c.id, tr0.dot);
    const ids = new Set(tr1.em.map((e: any) => e.id));
    assert(coTruoc.slice(1).every((id: number) => ids.has(id)), `HV kết thúc cùng lớp còn trong đợt: ${tr1.em.length}/${coTruoc.length - 1}`);
    assert(!ids.has(truoc), 'HV kết thúc học trước ngày lớp kết thúc: không có');
  }));

  const moiEm = (): number => {
    const ten = `D63 HV ${Math.random().toString(36).slice(2, 8)}`;
    intake.commitIntake(P.admin, { classId: classId('MB FT 101'), rows: [{ fullName: ten, target: 7, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `d63-${ten}` });
    const st = one('SELECT id FROM students WHERE full_name = ?', ten);
    boLichTuTao(conn, one("SELECT id FROM learning_cycles WHERE student_id = ? AND status = 'active'", st.id).id);
    return st.id as number;
  };
  const tin = (uid: number, khoa: string) => one('SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND dedup_key = ?', uid, khoa).n as number;

  check('PR-63 ý 4 · tin "đã khôi phục" tới người lập (cùng người nhận tin thu hồi) + người đã thu hồi, trừ người bấm', thu(null, () => {
    const sid = moiEm();
    const v = viol.recordViolation(P.w1Teacher, { studentId: sid, category: 'homework', ten: 'Không làm bài', occurredOn: addDays(TODAY, -1) }).violation.id;
    const id = xu.xacNhanXuLy(P.coreTeacher, sid, { violationIds: [v], performedOn: TODAY, performerName: 'Cô Thu', note: 'Đã gọi điện và gửi report cho gia đình' }).id as number;
    const GVCN = P.coreTeacher.userId, HEAD = P.mbManager.userId, LAP = P.w1Teacher.userId;
    /* Người lập khác GVCN hiện tại (vd GVCN cũ): đổi người lập. */
    run('UPDATE discipline_measures SET created_by = ? WHERE id = ?', LAP, id);
    xoaNho(); xu.thuHoiXuLy(P.mbManager, id, { lyDo: 'Ghi nhầm học viên' });
    assert(tin(LAP, `yt-thu-hoi:${id}`) === 1, 'nền: tin thu hồi cho người lập');
    xoaNho(); xu.khoiPhucThuHoi(P.mbManager, id);
    const k = `yt-khoi-phuc:${id}`;
    assert(tin(LAP, k) === 1 && tin(GVCN, k) === 0 && tin(HEAD, k) === 0, `Head khôi phục → người lập nhận, GVCN hôm nay + Head không: ${tin(LAP, k)} ${tin(GVCN, k)} ${tin(HEAD, k)}`);
    /* Head thu hồi lại, GVCN (người sửa được) tự khôi phục → Head (người thu hồi) + người lập nhận. */
    xoaNho(); xu.thuHoiXuLy(P.mbManager, id, { lyDo: 'Ghi nhầm học viên' });
    xoaNho(); xu.khoiPhucThuHoi(P.coreTeacher, id);
    assert(tin(HEAD, k) === 1 && tin(LAP, k) === 1 && tin(GVCN, k) === 0, `GVCN khôi phục → Head + người lập nhận: ${tin(HEAD, k)} ${tin(LAP, k)} ${tin(GVCN, k)}`);
    xoaNho(); xu.hoanTacKhoiPhucThuHoi(P.coreTeacher, id);
    assert(tin(HEAD, k) === 0 && tin(LAP, k) === 0, 'Hoàn tác khôi phục gỡ mọi tin khôi phục');
  }));
  check('PR-63 ý 1 · Xếp lịch họp + Kết quả họp (tạo trước mốc N430, Đợt 35c): hạn theo dòng Meeting CX ở Case & SOS (N91); phần tạo trước mốc lên bản giữ Hạn mặc định cũ (5 / 14)', () => {
    const hp = hanMd.hanPhanMeeting;
    assert(hp('xep_lich', '2026-09-14') === '2026-09-20', 'N430: DB mới → Chủ nhật tuần giao');
    hanMd.datMocHanBpxl(() => '2026-12-28'); hanMd.datMocHanDot35(() => '2026-12-28');
    assert(hp('xep_lich', '2026-09-14') === '2026-09-18' && hp('ket_qua', '2026-09-14') === '2026-09-18', `bản gốc 5 ngày, tính cả ngày tạo: ${hp('xep_lich', '2026-09-14')} ${hp('ket_qua', '2026-09-14')}`);
    const goc = csGoc.cauHinhGoc().moc_sos;
    const ban = { du_lieu: { ...goc, viec: goc.viec.map((v: any) => (hanMd.laMeetingCx(v.ma) ? { ...v, hanNgay: 7 } : v)) } };
    try {
      csGoc.datNguonCauHinh({ hienTai: (l: string) => (l === 'moc_sos' ? { id: 999, du_lieu: ban.du_lieu } : csSv.cauHinhDangDung(l)), theoPb: csSv.cauHinhTheoId });
      assert(hp('xep_lich', '2026-09-14') === '2026-09-20' && hp('ket_qua', '2026-09-14') === '2026-09-20', 'Quản trị đặt 7 ngày ở Case & SOS → cả hai phần 7 ngày');
      hanMd.datMocHanMeeting(() => '2026-10-01');
      assert(hp('xep_lich', '2026-09-30') === '2026-10-04' && hp('ket_qua', '2026-09-30') === '2026-10-13', 'tạo trước mốc → Hạn mặc định cũ 5 / 14');
      assert(hp('xep_lich', '2026-10-01') === '2026-10-07' && hp('ket_qua', '2026-10-01') === '2026-10-07', 'tạo từ mốc → Case & SOS');
    } finally {
      csGoc.datNguonCauHinh({ hienTai: csSv.cauHinhDangDung, theoPb: csSv.cauHinhTheoId });
      hanMd.datMocHanMeeting(() => mocHan(hanMd.KHOA_HAN_MEETING));
      hanMd.datMocHanBpxl(() => mocHan(hanMd.KHOA_HAN_BPXL)); hanMd.datMocHanDot35(() => mocHan(hanMd.KHOA_HAN_DOT35));
    }
    assert(!web.hanMd.includes("'meeting_xep_lich'") && !web.hanMd.includes("'meeting_ket_qua'"), 'màn Hạn mặc định không còn hai dòng Meeting');
  });
}
