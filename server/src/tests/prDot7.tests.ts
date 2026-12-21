/**
 * Đợt 7 (22/12, N287 ③ phần còn lại): giao / theo dõi được BẤT KÌ AI ở mọi loại việc — dòng nhắc MT có khuôn (Theo dõi · Mô tả · Nhật ký), Nhập điểm giao bất kì ai,
 * Nhập MT cũ, Bình luận Theo dõi BC đợt. Mỗi ca ghi trong một giao dịch rồi cuộn lại (`thu`).
 */
import type { YThucTestKit } from './yThuc.tests.ts';

export async function runPrDot7Tests(t: YThucTestKit) {
  const { check, assert, conn, P } = t as any;
  console.log('\nĐợt 7 · giao / theo dõi bất kì ai (phần còn lại)');
  const thu = <T>(fn: () => T): T => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const ma = (fn: () => unknown): number => { try { fn(); return 200; } catch (e: any) { if (e?.status) return e.status; throw e; } };
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const td: any = await import('../worklist/theoDoiViec.ts');
  const mw: any = await import('../worklist/mywork.ts');
  const { headCua } = await import('../worklist/nguoiNhan.ts');
  let so = 0;
  const taiKhoan = (ten: string, role: string, cn: string) => loadPrincipal(accounts.createAccount(P.admin, {
    email: `dot7.${ten}.${++so}${accounts.EMAIL_SUFFIX}`, password: `matkhau-dot7-${ten}`, fullName: `DOT7 ${ten.toUpperCase()} ${so}`, roles: [{ role, branches: [cn] }],
  }).userId as number);

  /* ---------------------------------------------------------------- Việc 1 · dòng nhắc MT có khuôn */
  const mot = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const lop = mot(`SELECT id FROM classes WHERE code = 'MB FT 101'`).id as number;
  const viecMt = (key: string) => { xoaNho(); return (mw.myWork(P.mbManager, { nguoi: 'tat-ca', chiNhom: new Set(['missing_data']) }).items as any[]).find((x) => x.key === key); };
  /* Một MT chưa thi có tuần (≥ tuần này) của HV đang học MB FT 101 — nền dựng dòng MT (như phép kiểm MT-QUA-THI). */
  const mtCo = () => mot(`SELECT a.id AS aid, a.cycle_id AS cy, a.student_id AS sid, rp.week_start AS w, rp.id AS per,
        (SELECT k.skill FROM attempt_skills k WHERE k.attempt_id = a.id AND k.required = 1 AND k.sit_status != 'cancelled' ORDER BY k.skill LIMIT 1) AS kn
      FROM assessment_attempts a JOIN report_periods rp ON rp.id = a.planned_period_id JOIN learning_cycles lc ON lc.id = a.cycle_id JOIN students s ON s.id = a.student_id
     WHERE a.class_id = ? AND a.kind = 'mock' AND a.status = 'planned' AND a.lich_su = 0 AND lc.route IS NOT NULL AND lc.status = 'active' AND s.status = 'active' AND s.archived_at IS NULL
       AND EXISTS (SELECT 1 FROM attempt_skills k WHERE k.attempt_id = a.id AND k.required = 1 AND k.sit_status != 'cancelled')
       AND EXISTS (SELECT 1 FROM assessment_attempts b WHERE b.cycle_id = a.cycle_id AND b.id != a.id AND b.kind = 'mock' AND b.status = 'planned')
     ORDER BY rp.week_start DESC, a.id LIMIT 1`, lop);
  /** Dựng một dòng của loại (trong giao dịch của ca) → khoá + lộ trình mong đợi; `mo` = dòng có ở Công việc của Head. */
  const DUNG: Record<string, () => { key: string; cy: number | null; mo: boolean }> = {
    mt_cu: () => ({ key: `lich-su:${mot(`SELECT id FROM classes WHERE id IN (SELECT class_id FROM assessment_attempts WHERE lich_su = 1) ORDER BY id LIMIT 1`)?.id ?? 3}`, cy: null, mo: true }),
    mt_thi: () => {
      const a = mtCo();
      conn.prepare(`UPDATE learning_cycles SET exam_date = date(?, '-1 day'), thi_that_ngay = NULL, thi_that_khong_thi = 0, outcome_score = NULL WHERE id = ?`).run(a.w, a.cy);
      return { key: `mt-thi:${a.cy}`, cy: a.cy, mo: true };
    },
    xep_lai_vang: () => {
      const a = mtCo();
      conn.prepare(`UPDATE attempt_skills SET planned_period_id = NULL, absence_move_count = 1, sit_status = 'scheduled' WHERE attempt_id = ? AND skill = ?`).run(a.aid, a.kn);
      return { key: `xep-lai-vang:${a.aid}:${a.kn}`, cy: a.cy, mo: true };
    },
    mt_trung: () => {
      const a = mtCo();
      const b = mot(`SELECT id FROM assessment_attempts WHERE cycle_id = ? AND id != ? AND kind = 'mock' AND status = 'planned' ORDER BY id LIMIT 1`, a.cy, a.aid).id;
      conn.prepare(`UPDATE attempt_skills SET planned_period_id = ? WHERE attempt_id = ? AND required = 1`).run(a.per, b);
      return { key: `mt-trung:${a.sid}:${a.w}`, cy: a.cy, mo: true };
    },
    /* Nhập dự kiến thi: dòng đã xong (không còn ở Công việc) — panel mở từ Đang theo dõi vẫn có lộ trình (K8). */
    du_kien_thi: () => {
      const iv = mot(`SELECT iv.id, a.cycle_id AS cy FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id JOIN assessment_attempts a ON a.id = sc.attempt_id
          WHERE a.cycle_id IS NOT NULL ORDER BY iv.id LIMIT 1`);
      return { key: `moc:${iv.id}`, cy: iv.cy, mo: false };
    },
  };

  check('Dot7-1 · dòng nhắc MT (5 loại): Head thêm người theo dõi chi nhánh khác → người đó thấy ở Đang theo dõi (mở panel của việc), khuôn chỉ xem, sửa Mô tả 403; người ngoài 403', () => {
    for (const [loai, dung] of Object.entries(DUNG)) thu(() => {
      const { key, cy, mo } = dung();
      const it = viecMt(key);
      assert(!mo || it, `${loai}: dựng xong mà Head không có dòng ${key}`);
      const head = P.mbManager;
      const xa = taiKhoan(`td${loai}`, 'teacher', 'CP'), ngoai = taiKhoan(`ng${loai}`, 'teacher', 'CP');
      const k0 = td.docKhoiKhoa(head, loai, key);
      assert(k0.coTheSuaTheoDoi && k0.coTheSuaMoTa && !k0.theoDoi.length && k0.ghiDe?.coThe === true, `${loai}: khuôn của Head sai: ${JSON.stringify(k0)}`);
      assert(ma(() => td.docKhoiKhoa(ngoai, loai, key)) === 403, `${loai}: người ngoài đọc được khuôn`);
      td.themTheoDoiKhoa(head, loai, key, { userIds: [xa.userId] });
      xoaNho();
      const kx = td.docKhoiKhoa(xa, loai, key);
      assert(!kx.coTheSuaMoTa && !kx.coTheSuaTheoDoi && kx.ghiDe?.coThe === false && kx.theoDoi.some((x: any) => x.id === xa.userId), `${loai}: người theo dõi phải chỉ xem: ${JSON.stringify(kx)}`);
      assert(ma(() => td.suaMoTaKhoa(xa, loai, key, { moTa: 'x', moTaCu: null })) === 403, `${loai}: người theo dõi sửa được Mô tả`);
      assert(ma(() => td.themTheoDoiKhoa(xa, loai, key, { userIds: [ngoai.userId] })) === 403, `${loai}: người theo dõi thêm được người khác`);
      const d = (td.nhomTheoDoiViec(xa) as any[]).flatMap((g) => [...g.mo, ...g.vuaXong]).find((x: any) => x.khoa === key);
      assert(d && d.loai === loai && d.tieuDe && d.trangThai === (mo ? 'mo' : 'xong'), `${loai}: Đang theo dõi sai: ${JSON.stringify(d)}`);
      /* Panel của việc mở từ Đang theo dõi: dòng Công việc của việc (Lịch MT cần lộ trình; Nhập MT cũ cần lớp). */
      assert(d.viec?.key === key && d.viec.group === 'missing_data' && d.viec.mine === false && (loai === 'mt_cu' ? !!d.viec.classId : d.viec.cycleId === cy && d.studentId),
        `${loai}: Đang theo dõi thiếu dòng việc để mở panel: ${JSON.stringify(d)}`);
      if (loai !== 'mt_cu') assert(!d.tieuDe.includes(d.studentName), `${loai}: tên việc lưu kèm tên HV: ${d.tieuDe}`);
      td.suaMoTaKhoa(head, loai, key, { moTa: 'Ghi chú Đợt 7', moTaCu: null });
      xoaNho();
      assert(td.docKhoiKhoa(xa, loai, key).moTa?.noiDung === 'Ghi chú Đợt 7', `${loai}: người theo dõi không thấy Mô tả`);
    });
  });
}
