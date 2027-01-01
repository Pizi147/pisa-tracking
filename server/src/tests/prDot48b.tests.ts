/**
 * PHÉP KIỂM ĐỢT 48 LƯỢT 2 — đọc ít bước hơn, kết quả giữ nguyên:
 *  (1) "Đã xong" của một lớp: chỉ đọc HV của lớp = đọc cả chi nhánh rồi lọc theo lớp — mọi lớp, mọi GVCN + Quản trị, có HV đổi lớp và việc lớp cũ.
 *  (2) lịch kỹ năng theo lô (`loadSkillRows`) = đọc thẳng bảng, đủ mọi cột.
 *  (3) việc "Xếp lịch MT" / "MT trùng tuần" của một lớp (`chiLop`) = Công việc cả chi nhánh rồi lọc theo lớp.
 *  (4) số ô phải thi ở Quá hạn chấm = đếm từng ô kỹ năng (cách cũ), kể cả HV tạm dừng rồi quay lại.
 *  (5) người viết báo cáo PH + quãng học đổi lớp đọc chung một câu = đọc riêng từng lớp.
 *  (6) HV của báo cáo PH nhớ theo lớp: hỏi tập nhỏ rồi tập lớn trong một request = hỏi riêng.
 *  (7) Kỹ năng và phương án đọc điểm gọn = đọc điểm đủ cột.
 */
export async function runPrDot48bTests(t: any) {
  const { check, assert, conn, TODAY, P, addDays } = t;
  const vx: any = await import('../phanTich/viecDaXong.ts');
  const mw: any = await import('../worklist/mywork.ts');
  const ss: any = await import('../fasttrack/skillSchedule.ts');
  const cham: any = await import('../cham/canCham.ts');
  const bc: any = await import('../classes/baoCaoPh.ts');
  const xbc: any = await import('../classes/xuatBaoCaoPh.ts');
  const kn: any = await import('../phanTich/kyNangPa.ts');
  const { batDiemGon } = await import('../fasttrack/attempts.ts') as any;
  const { LUOT_HIEN_TAI_SQL, QUAY_LAI_SQL, oConNoKhiDung } = await import('../students/tamDung.ts') as any;
  const { LUOT_TINH_NO_SQL } = await import('../../../shared/domain/index.ts') as any;
  const { loadPrincipal } = await import('../permissions.ts');
  const { xoaNho, chayTrongRequest } = await import('../platform/nguCanhRequest.ts') as any;
  console.log('\nĐỢT 48 LƯỢT 2 · đọc ít bước, kết quả giữ nguyên');

  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const run = (sql: string, ...a: unknown[]) => conn.prepare(sql).run(...a);
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const js = (x: unknown) => JSON.stringify(x);
  const lops = all('SELECT id FROM classes ORDER BY id').map((r) => r.id as number);
  const nguoi = all('SELECT id FROM users ORDER BY id').flatMap((u) => { try { return [loadPrincipal(u.id)]; } catch { return []; } });
  /** HV đang học chuyển sang lớp khác (ghi danh cũ kết thúc), lượt và việc cũ vẫn ở lớp cũ. */
  const doiLop = (ngay = addDays(TODAY, -3)) => {
    const ds = all(`SELECT e.id, e.student_id sid, e.class_id lop FROM enrollments e WHERE e.status = 'active' AND e.student_id % 5 = 0 ORDER BY e.id`);
    for (const e of ds) {
      run(`UPDATE enrollments SET status = 'transferred', ended_at = ? WHERE id = ?`, ngay, e.id);
      run(`INSERT INTO enrollments (student_id, class_id, status, started_at, created_at) VALUES (?, ?, 'active', ?, ?)`, e.sid, lops[(lops.indexOf(e.lop) + 1) % lops.length], ngay, ngay);
    }
    return ds.length;
  };

  check('ĐỢT 48b (1) · "Đã xong" của một lớp: đọc HV của lớp = đọc cả chi nhánh rồi lọc — mọi lớp, HV đổi lớp', thu(() => {
    const doi = doiLop(), w = { tu: addDays(TODAY, -30), den: TODAY }, moi = nguoi.map((p) => p.userId);
    const sai: string[] = []; const nhom = new Set<string>(); let n = 0;
    for (const [p, ai] of [[P.admin, moi], ...nguoi.map((p) => [p, [p.userId]])] as [any, number[]][]) {
      xoaNho(); const du = vx.viecXongCua(p, w, ai) as any[];
      for (const lop of lops) {
        const em = new Set(all(`SELECT student_id id FROM enrollments WHERE class_id = ? AND status = 'active'`, lop).map((r) => r.id));
        const loc = (ds: any[]) => ds.filter((v) => v.classId === lop || (v.classId == null && v.studentId != null && em.has(v.studentId))).map(js).sort();
        const a = loc(du); xoaNho(); const b = loc(vx.viecXongCua(p, w, ai, lop));
        n += a.length;
        if (js(a) !== js(b)) sai.push(`u${p.userId} lớp ${lop}: cả chi nhánh ${a.length}, một lớp ${b.length}: ${(a.find((x) => !b.includes(x)) ?? b.find((x) => !a.includes(x)) ?? 'khác số lần')}`.slice(0, 400));
      }
      for (const v of du) nhom.add(v.group);
    }
    console.log(`      (đo: ${n} việc · ${doi} HV đổi lớp · nhóm ${[...nhom].join(' ')})`);
    assert(!sai.length, `${sai.length} lần lệch: ${sai.slice(0, 3).join('\n   ')}`);
    assert(n > 100 && doi > 3 && nhom.size >= 4, `phải đủ dữ liệu để so: ${n} việc, ${doi} HV đổi lớp, ${nhom.size} nhóm`);
  }));

  check('ĐỢT 48b (2) · lịch kỹ năng theo lô = đọc thẳng bảng, đủ cột, đúng thứ tự', () => {
    const cu = all('SELECT * FROM attempt_skills ORDER BY id'), ids = [...new Set(cu.map((r) => r.attempt_id as number))];
    xoaNho(); const moi = new Map([...(ss.loadSkillRows(ids) as Map<number, any[]>).values()].flat().map((r) => [r.id, r]));
    const sai = cu.filter((r) => { const m = moi.get(r.id); return !m || Object.keys(r).some((k) => k in m && js(m[k]) !== js(r[k])); });
    const m = moi.get(cu[0].id)!, thieu = ['id', 'attempt_id', 'skill', 'required', 'planned_period_id', 'sit_status', 'deadline_override'].filter((k) => !(k in m));
    assert(cu.length > 100 && moi.size === cu.length && !sai.length && !thieu.length, `${moi.size}/${cu.length} dòng, lệch ${sai.length}, thiếu cột ${thieu}`);
  });

  check('ĐỢT 48b (3) · việc Xếp lịch MT của một lớp = Công việc cả chi nhánh rồi lọc theo lớp', thu(() => {
    const tuan = all('SELECT id FROM report_periods WHERE week_start > ? ORDER BY week_start LIMIT 1', addDays(TODAY, 7))[0];
    run(`UPDATE attempt_skills SET planned_period_id = ? WHERE attempt_id IN (SELECT id FROM assessment_attempts WHERE kind = 'mock' AND status = 'planned' AND student_id % 3 = 0)`, tuan.id);
    run(`UPDATE learning_cycles SET so_mt = 9 WHERE status = 'active' AND id % 2 = 0`);
    doiLop();
    const loc = (o: object, lop: number) => { xoaNho(); return (mw.myWork(P.admin, { nguoi: 'tat-ca', ...o }).items as any[]).filter((i) => /^(mt-trung|thieu-mt):/.test(i.key) && i.classId === lop).map((i) => `${i.key} ${i.tieuDe} ${i.phu}`).sort(); };
    let trung = 0, thieu = 0; const sai: string[] = [];
    for (const lop of lops) {
      const a = loc({}, lop), b = loc({ chiLop: lop, classIds: [lop] }, lop);
      trung += a.filter((x) => x.startsWith('mt-trung')).length; thieu += a.filter((x) => x.startsWith('thieu-mt')).length;
      if (js(a) !== js(b)) sai.push(`lớp ${lop}: ${a.length} ≠ ${b.length}`);
    }
    assert(!sai.length && trung > 0 && thieu > 0, `trùng tuần ${trung}, thiếu MT ${thieu}, lệch: ${sai.slice(0, 4).join(' | ')}`);
  }));

  check('ĐỢT 48b (4) · Quá hạn chấm: số ô phải thi = đếm từng ô kỹ năng, kể cả HV tạm dừng rồi quay lại', thu(() => {
    /* Một phần tư HV quay lại sau tạm dừng: ô thi trước ngày đó không tính. */
    const luot = all(`SELECT a.id, a.student_id sid FROM assessment_attempts a WHERE a.status != 'cancelled' AND a.student_id % 4 = 0`);
    const nam = all('SELECT id FROM report_periods WHERE week_start < ? ORDER BY week_start DESC LIMIT 8', addDays(TODAY, -14)).map((r) => r.id);
    for (const [i, a] of all(`SELECT id FROM assessment_attempts WHERE status != 'cancelled' ORDER BY id`).entries()) {
      if (i % 3) continue;
      run(`UPDATE attempt_skills SET planned_period_id = ?, sit_status = 'scheduled', required = 1 WHERE attempt_id = ?`, nam[i % nam.length], a.id);
      run('UPDATE assessment_attempts SET o_cho_tu = ? WHERE id = ?', addDays(TODAY, -60), a.id);
    }
    for (const sid of new Set(luot.map((a) => a.sid))) run(`INSERT INTO journey_events (student_id, event_type, event_date, title, created_at) VALUES (?, 'resume', ?, 'Quay lại', ?)`, sid, addDays(TODAY, -21), TODAY);
    xoaNho();
    const cu = new Map<string, number>();
    for (const r of all(`SELECT a.class_id || ':' || a.kind || ':' || COALESCE(a.attempt_no, 0) || ':' || rp.id AS key, rp.week_start AS tuan, ${QUAY_LAI_SQL('s.id')} AS ql,
          CASE WHEN k.skill = 'writing' AND COALESCE(k.bo_task, '') = '' AND a.kind IN ('mock', 'mt0', 'mtp') THEN 2 ELSE 1 END AS n
        FROM assessment_attempts a JOIN attempt_skills k ON k.attempt_id = a.id AND k.required = 1 AND k.sit_status IN ('scheduled', 'sat')
          JOIN report_periods rp ON rp.id = COALESCE(k.planned_period_id, a.planned_period_id) JOIN students s ON s.id = a.student_id AND ${LUOT_HIEN_TAI_SQL('a', 's')}
       WHERE a.status != 'cancelled' AND ${LUOT_TINH_NO_SQL('a')}`)) if (oConNoKhiDung(null, r.tuan, r.ql)) cu.set(r.key, (cu.get(r.key) ?? 0) + r.n);
    const f = { classIds: null, lopCuaToi: new Set() };
    const a = cham.noQuaHan(P.admin, f, TODAY, () => cu).dong, b = cham.noQuaHan(P.admin, f, TODAY).dong;
    const boQl = all(`SELECT COUNT(*) n FROM journey_events WHERE event_type = 'resume'`)[0].n;
    assert(a.length > 2 && boQl > 3 && js(a) === js(b), `${a.length} dòng, ${boQl} lần quay lại; ${js(a.find((x: any, i: number) => js(x) !== js(b[i])))?.slice(0, 300)}`);
  }));

  check('ĐỢT 48b (5) · người viết báo cáo PH + quãng học đổi lớp đọc chung một câu = đọc riêng từng lớp', thu(() => {
    assert(doiLop('2026-12-10') > 3, 'phải có HV đổi lớp');   // luật theo HV tính từ tháng 12/2026 (mốc của bộ kiểm), sau ngày của bộ demo
    const u = nguoi.map((p) => p.userId), dot = `thang:${TODAY.slice(0, 7)}`;
    for (const [i, lop] of lops.entries()) run('INSERT INTO bao_cao_ph_nguoi (class_id, dot, phan, student_id, user_id, luc) VALUES (?, ?, ?, NULL, ?, ?)', lop, dot, 'nhan_xet_chung', u[i % u.length], TODAY);
    const nua = lops.slice(0, 2), rieng = new Map<number, string>(lops.map((l) => [l, js(chayTrongRequest('GET', () => bc.docNguoiViet([l]).get(l) ?? []))]));
    const cuMoi = chayTrongRequest('GET', () => lops.map((l) => [bc.kemLopCu([l]), bc.lopHvSang([l])]));
    chayTrongRequest('GET', () => {
      const m = bc.docNguoiVietCua(nua, [u[3 % u.length]]) as Map<number, any[]>;
      for (const [id, ds] of m) assert(js(ds) === rieng.get(id), `lớp ${id}: ${js(ds).slice(0, 200)} ≠ ${rieng.get(id)?.slice(0, 200)}`);
      assert(nua.every((l) => m.has(l)), 'thiếu lớp được hỏi');
      const sau = lops.map((l) => [bc.kemLopCu([l]), bc.lopHvSang([l])]);
      assert(sau.some(([a]) => a.length > 1), 'phải có lớp kèm lớp cũ để so');
      assert(js(sau) === js(cuMoi), `quãng học đổi lớp lệch: ${js(sau).slice(0, 200)}`);
    });
  }));

  check('ĐỢT 48b (6) · HV của báo cáo PH nhớ theo lớp: hỏi một chi nhánh rồi mọi chi nhánh trong một request = hỏi riêng', thu(() => {
    doiLop();
    const cns = all('SELECT id FROM branches ORDER BY id').map((r) => r.id as number), bat = addDays(TODAY, -60);
    const doc = (ds: number[]) => xbc.dotBcTheoDoi(ds, TODAY, bat);
    const rieng = js(chayTrongRequest('GET', () => doc(cns))), mot = js(chayTrongRequest('GET', () => doc([cns[0]])));
    chayTrongRequest('GET', () => {
      assert(js(doc([cns[0]])) === mot, 'một chi nhánh lệch');
      assert(js(doc(cns)) === rieng && rieng.length > 10, `mọi chi nhánh sau một chi nhánh lệch (${rieng.length} ký tự)`);
    });
  }));

  check('ĐỢT 48b (7) · Kỹ năng và phương án: đọc điểm gọn = đọc điểm đủ cột', () => {
    for (const ct of ['ft', 'thuong']) for (const p of nguoi) {
      const lam = (gon: boolean) => { try { return js(chayTrongRequest('GET', () => { if (gon) batDiemGon(); return kn.kyNangPa(p, { ct, soTuan: 26 }); })); } catch (e: any) { return `lỗi ${e.message}`; } };
      const a = lam(false), b = lam(true);
      assert(a === b, `u${p.userId} ${ct}: ${a.slice(0, 200)} ≠ ${b.slice(0, 200)}`);
    }
  });
}
