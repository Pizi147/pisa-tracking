/**
 * PHÉP KIỂM GIAM-DOC-TURSO (26/12) — đọc ít dòng hơn, kết quả giữ nguyên:
 *  (1) Đã hoàn thành: đọc đúng khoảng ngày xong = đọc mọi ngày rồi lọc ở JS — mọi người dùng × ba khoảng, kể cả mốc giờ sát ranh ngày VN.
 *  (2) HV có hai MT cùng tuần: câu gom trước = tính lại từng HV từ dữ liệu gốc.
 *  (3) log mỗi lời gọi có lượt mạng, ms chờ và dòng Turso đã đọc.
 *  (4) lượt quét nền gọi trong lúc gom câu đọc (`docTruoc`) không bị tính là đã quét.
 *  (5) danh sách Case chỉ đọc Case đang mở = đọc hết rồi bỏ Case đã xong.
 */
import { moTursoGia } from './prDot19.tests.ts';
import { tepDbDangDung } from './banSaoDb.ts';

export async function runPrGiamDocTursoTests(t: any) {
  const { check, checkAsync, assert, conn, TODAY, P, addDays } = t;
  const vx: any = await import('../phanTich/viecDaXong.ts');
  const mw: any = await import('../worklist/mywork.ts');
  const cs: any = await import('../cases/cases.ts');
  const dbMod: any = await import('../db.ts');
  const { HV_DANG_HOC_SQL } = await import('../students/tamDung.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { TUAN_BAN_KN_SQL, TUAN_BAN_LUOT_SQL } = await import('../fasttrack/skillSchedule.ts');
  const { xoaNho, chayTrongRequest, datMoc, demHienTai, tursoLog } = await import('../platform/nguCanhRequest.ts');
  console.log('\nGIAM-DOC-TURSO · đọc ít dòng, kết quả giữ nguyên');

  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const run = (sql: string, ...a: unknown[]) => conn.prepare(sql).run(...a);
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const nguoi = all(`SELECT id FROM users ORDER BY id`).flatMap((u) => { try { return [loadPrincipal(u.id)]; } catch { return []; } });

  check('GIAM-DOC-TURSO (1) · Đã hoàn thành: đọc đúng khoảng ngày xong = đọc hết rồi lọc — mọi người × 3 khoảng, mốc giờ sát ranh ngày VN', thu(() => {
    /* Rải ngày xong quanh hai đầu khoảng: 16:59 / 17:00 / 17:01 giờ UTC = trước / đúng / sau nửa đêm VN. */
    const moc = [TODAY, addDays(TODAY, -1), addDays(TODAY, -7), addDays(TODAY, -8), addDays(TODAY, -30), addDays(TODAY, -31)]
      .flatMap((d) => ['16:59:59.000', '17:00:00.000', '17:01:00.000', '03:00:00.000'].map((g) => `${d}T${g}Z`));
    const js = JSON.stringify(moc), n = moc.length;
    const chon = (id: string) => `(SELECT j.value FROM json_each('${js}') j WHERE j.key = ${id} % ${n})`;   // `id` phải kèm tên bảng: json_each cũng có cột `id`
    run(`UPDATE sos_cases SET mo_ta_luc = ${chon('sos_cases.id')} WHERE mo_ta_luc IS NOT NULL OR id % 2 = 0`);
    run(`UPDATE case_interventions SET created_at = ${chon('case_interventions.id')}, confirmed_at = CASE WHEN confirmed_at IS NOT NULL THEN ${chon('(case_interventions.id + 5)')} END`);
    run(`INSERT INTO viec_bao_ph (student_id, nhan, han, trang_thai, tao_luc) SELECT id, 'Thử', ?, 'xong', ? FROM students WHERE status = 'active' LIMIT 60`, TODAY, `${addDays(TODAY, -40)}T01:00:00.000Z`);
    run(`INSERT INTO viec_bao_ph_lan (viec_id, ngay, ket_qua, ghi_boi, ghi_luc) SELECT id, substr(${chon('viec_bao_ph.id')}, 1, 10), 'da_bao', ?, ${chon('viec_bao_ph.id')} FROM viec_bao_ph WHERE trang_thai = 'xong'`, P.admin.userId);
    run(`UPDATE ban_giao_mon SET ghi_luc = ${chon('ban_giao_mon.id')}`);
    run(`UPDATE ban_giao_gv SET xong_luc = ${chon('ban_giao_gv.id')} WHERE xong_luc IS NOT NULL`);
    run(`UPDATE lenh_chuyen_lop SET xac_nhan_luc = ${chon('lenh_chuyen_lop.id')} WHERE xac_nhan_luc IS NOT NULL`);
    run(`UPDATE nghia_vu SET xong_luc = ${chon('nghia_vu.rowid / 3')} WHERE loai = 'bai' AND xong_luc IS NOT NULL`);   // ô cùng nhóm gần nhau: có nhóm xong hết, có nhóm lệch ngày
    const doc = (p: any, w: any, ai: number[], du: boolean) => { vx.docDuKhiKiem.bat = du; try { xoaNho(); return vx.viecXongCua(p, w, ai) as any[]; } finally { vx.docDuKhiKiem.bat = false; } };
    const sap = (ds: any[]) => ds.map((x) => JSON.stringify(x)).sort();
    const sai: string[] = [], coNhom = new Map<string, number>();
    const moiNguoi = nguoi.map((p) => p.userId);
    /* Việc giữ lúc xong mà nay người khác giữ: dòng chốt của một phần ba số việc trỏ sang người khác. */
    for (const v of doc(P.admin, { tu: addDays(TODAY, -31), den: TODAY }, moiNguoi, true).filter((_, i) => i % 3 === 0)) {
      run(`INSERT OR REPLACE INTO viec_xong_nguoi (khoa, xong, cn, nguoi) VALUES (?, ?, (SELECT MIN(id) FROM branches), ?)`, v.key, v.xong, moiNguoi[(v.ownerId ?? 0) % moiNguoi.length]);
    }
    for (const w of [{ tu: addDays(TODAY, -30), den: TODAY }, { tu: addDays(TODAY, -7), den: addDays(TODAY, -1) }, { tu: TODAY, den: TODAY }]) {
      for (const [p, ai] of [...nguoi.map((p) => [p, [p.userId]]), [P.admin, moiNguoi]] as [any, number[]][]) {
        const cu = doc(p, w, ai, true), moi = doc(p, w, ai, false);
        const [a, b] = [sap(cu), sap(moi)];
        if (JSON.stringify(a) !== JSON.stringify(b)) sai.push(`u${p.userId} (${ai.length} người) ${w.tu}…${w.den}: đủ ${a.length}, mới ${b.length}, ví dụ ${a.find((x) => !b.includes(x)) ?? b.find((x) => !a.includes(x))}`.slice(0, 400));
        for (const x of cu) coNhom.set(x.group, (coNhom.get(x.group) ?? 0) + 1);
      }
    }
    console.log(`      (đo: ${[...coNhom].map(([k, v]) => `${k} ${v}`).join(' · ')})`);
    assert(!sai.length, `${sai.length} lần lệch: ${sai.slice(0, 3).join('\n   ')}`);
    assert(['score', 'no_plan', 'bao_ph_yt', 'ban_giao'].every((g) => coNhom.has(g)), `phải có đủ loại việc để so: ${[...coNhom.keys()]}`);
  }));

  check('GIAM-DOC-TURSO (2) · MT trùng tuần: mọi HV trong lớp của Head, gom trước = câu cũ (tra từng ô kỹ năng)', thu(() => {
    /* Dồn MT của một phần tư lộ trình đang chạy vào cùng tuần: có HV hai lượt, ba lượt, và lượt chỉ dồn một kỹ năng. */
    const tuan = all(`SELECT id, week_start w FROM report_periods WHERE week_start > ? ORDER BY week_start LIMIT 2`, addDays(TODAY, 7));
    run(`UPDATE attempt_skills SET planned_period_id = ? WHERE attempt_id IN (SELECT a.id FROM assessment_attempts a WHERE a.kind = 'mock' AND a.status = 'planned' AND a.student_id % 4 = 0)`, tuan[0].id);
    run(`UPDATE attempt_skills SET planned_period_id = ? WHERE skill = 'reading' AND attempt_id IN (SELECT a.id FROM assessment_attempts a WHERE a.kind = 'mock' AND a.status = 'planned' AND a.student_id % 4 = 1)`, tuan[1].id);
    xoaNho();
    const cu = all(`SELECT a.student_id sid, pr.week_start w, GROUP_CONCAT(DISTINCT a.attempt_no) mt, COUNT(DISTINCT a.id) n
        FROM report_periods pr CROSS JOIN attempt_skills ask ON ask.planned_period_id = pr.id AND ${TUAN_BAN_KN_SQL('ask')}
        JOIN assessment_attempts a ON a.id = ask.attempt_id JOIN students s ON s.id = a.student_id AND ${HV_DANG_HOC_SQL('s')}
       WHERE ${TUAN_BAN_LUOT_SQL('a')} AND pr.week_start >= date(?, 'weekday 0', '-6 days')
         AND EXISTS (SELECT 1 FROM enrollments e WHERE e.student_id = s.id AND e.status = 'active')
       GROUP BY a.student_id, pr.week_start HAVING COUNT(DISTINCT a.id) > 1`, TODAY);
    const so = (r: any) => String(r.mt).split(',').map(Number).sort((x, y) => x - y).map((x) => `MT${x}`).join(' · ');
    const mong = cu.map((r) => `mt-trung:${r.sid}:${r.w} ${so(r)}`).sort();
    const co = (mw.myWork(P.admin, { nguoi: 'tat-ca' }).items as any[]).filter((i) => i.key.startsWith('mt-trung:')).map((i) => `${i.key} ${i.phu.replace(/ · [^·]*$/, '')}`).sort();
    assert(mong.length >= 3 && cu.some((r) => r.n > 2), `phải có HV trùng hai và ba lượt: ${mong.length}`);
    assert(JSON.stringify(mong) === JSON.stringify(co), `câu cũ ${mong.length}, Công việc ${co.length}: ${mong.find((x) => !co.includes(x))} | ${co.find((x) => !mong.includes(x))}`);
  }));

  await checkAsync('GIAM-DOC-TURSO (3) · log mỗi lời gọi có số lượt mạng, ms chờ, dòng Turso đã đọc; không đi Turso thì không ghi', async () => {
    const gia = await moTursoGia(tepDbDangDung());
    try {
      const c = dbMod.moKetNoiTurso(gia.url, 'ma-thu');
      chayTrongRequest('GET', () => {
        assert(tursoLog(demHienTai() ?? undefined) === '', 'chưa đọc: không ghi gì');
        c.prepare('SELECT 1 AS a UNION ALL SELECT 2').all(); c.prepare('SELECT 3 AS a').get();
        const t = demHienTai()!.turso!;
        assert(t.luot === 2 && t.doc === 3 && t.ms > 0, `2 lượt, 3 dòng: ${JSON.stringify(t)}`);
        assert(/^ · Turso 2 lượt \d+ ms 3 đọc$/.test(tursoLog(demHienTai()!)), tursoLog(demHienTai()!));
      });
    } finally { gia.dong(); }
  });

  await checkAsync('GIAM-DOC-TURSO (4) · lượt quét gọi trong lúc gom câu đọc: không báo lỗi thừa, không đánh dấu đã quét — lần chạy thật vẫn quét', async () => {
    const moc: any = await import('../platform/mocHeThong.ts');
    const gia = await moTursoGia(tepDbDangDung());
    const log = console.error; const loi: unknown[] = [];
    try {
      const c = dbMod.moKetNoiTurso(gia.url, 'ma-thu');
      dbMod.datKetNoiChoPhepKiem(c);
      conn.prepare("UPDATE moc_he_thong SET luc = NULL, ngay = NULL WHERE khoa = 'quet:lenh'").run();
      console.error = (...a: unknown[]) => { loi.push(a); };
      let quet = 0;
      chayTrongRequest('GET', () => {
        datMoc(moc.docMoc(JSON.stringify({ 'quet:lenh': [null, null, null] })));
        const lam = () => moc.quetGop([{ khoa: 'quet:lenh', chay: () => { quet++; } }], TODAY);
        dbMod.docTruoc([lam, () => c.prepare('SELECT 1 AS a').get(), () => c.prepare('SELECT 2 AS a').get()]);
        assert(quet === 0 && !loi.length, `lúc gom: quét ${quet}, lỗi ghi log ${loi.length}`);
        lam();
      });
      assert(quet === 1, `lần chạy thật quét ${quet} lần`);
    } finally { console.error = log; dbMod.datKetNoiChoPhepKiem(conn); gia.dong(); }
  });

  check('GIAM-DOC-TURSO (5) · chỉ đọc Case đang mở (`chiMo`) = đọc hết rồi bỏ Case đã xong — mọi người × mọi chi nhánh, cùng thứ tự', thu(() => {
    run(`UPDATE sos_cases SET status = 'done' WHERE id % 3 = 0`);
    const cns = [undefined, ...all('SELECT id FROM branches ORDER BY id').map((r) => r.id as number)];
    const sai: string[] = []; let mo = 0, xong = 0;
    for (const p of nguoi) for (const branchId of cns) {
      xoaNho(); const du = cs.listCases(p, { branchId, anSauThi: true }).rows as any[];
      xoaNho(); const chi = cs.listCases(p, { branchId, anSauThi: true, chiMo: true }).rows as any[];
      const mong = du.filter((c) => c.status !== 'done');
      mo += mong.length; xong += du.length - mong.length;
      if (JSON.stringify(mong) !== JSON.stringify(chi)) sai.push(`u${p.userId} cn ${branchId}: ${mong.length} ≠ ${chi.length}`);
    }
    assert(!sai.length && mo > 0 && xong > 0, `mở ${mo}, xong ${xong}, lệch: ${sai.slice(0, 4).join(' | ')}`);
  }));
}
