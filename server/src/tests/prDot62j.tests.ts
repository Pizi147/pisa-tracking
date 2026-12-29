/**
 * PHÉP KIỂM ĐỢT 62j (N546, chủ SP 29/12): việc hẹn tới tuần gặp lúc máy chủ bận hoặc rớt mạng thì lượt quét sau làm lại NGAY trong ngày — không ghi lỗi, không bỏ cả ngày,
 * không mất hẹn. Lỗi luật vẫn ghi như cũ (`prPhanCongGv`, `prCt`).
 */
export async function runPrDot62jTests(t: any) {
  const { check, checkAsync, assert, conn, P, TODAY, addDays, classId } = t;
  console.log('\nĐợt 62j · việc hẹn gặp lúc máy chủ bận');
  const pc: any = await import('../classes/phanCongGv.ts');
  const lenh: any = await import('../classes/lenhChuyen.ts');
  const bt: any = await import('../loTrinh/buocTiep.ts');
  const { chayVoiHan } = await import('../platform/hanGio.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const { db, tx } = await import('../db.ts');
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const DEN = '2020-01-06', LOP = classId('MB FT 101');
  /** Lời gọi còn 2 giây: `tx` không mở giao dịch, ném 503 "Máy chủ đang bận" (đúng lỗi chủ SP gặp). */
  const sapHetGio = (fn: () => unknown) => { chayVoiHan(Date.now() + 2_000, fn); xoaNho(); };
  /** `hong(câu, lần mở giao dịch thứ mấy)` đúng thì `exec` câu đó rớt mạng. */
  const voiLoi = (hong: (s: string, lan: number) => boolean, fn: () => unknown, cham = 0) => {
    const c = db() as any, rieng = Object.getOwnPropertyDescriptor(c, 'exec'), goc = c.exec, dem = { mo: 0, loi: 0 };
    c.exec = function (s: string) {
      if (/^(BEGIN|SAVEPOINT)/.test(s) && hong(s, /^BEGIN/.test(s) ? ++dem.mo : dem.mo)) { dem.loi++; for (const den = Date.now() + cham; Date.now() < den;); throw new Error('Hrana(Http("connection closed before message completed"))'); }
      return goc.call(this, s);
    };
    try { fn(); } finally { if (rieng) Object.defineProperty(c, 'exec', rieng); else delete c.exec; xoaNho(); }
    assert(dem.loi > 0, 'chưa rớt lần nào');
    return dem;
  };
  /** Nhóm đầu của lượt quét rớt mạng ở câu mở giao dịch, các nhóm sau chạy được. */
  const rotMang = (fn: () => unknown) => voiLoi((_s, lan) => lan === 1, fn);
  const BAN: [string, (fn: () => unknown) => void][] = [['sắp hết giờ', sapHetGio], ['rớt mạng', rotMang]];

  check('D62j-1 · lịch đổi GV: máy bận thì lượt quét sau trong ngày đổi luôn, không dòng lỗi', () => {
    for (const [ten, ban] of BAN) {
      const cu = one("SELECT user_id u FROM teacher_assignments WHERE class_id = ? AND skill = 'reading' AND status = 'active'", LOP).u as number;
      const moi = one("SELECT user_id u FROM teacher_assignments WHERE class_id = ? AND status = 'active' AND user_id != ? ORDER BY id LIMIT 1", LOP, cu).u as number;
      const id = Number(conn.prepare(`INSERT INTO doi_phan_cong (class_id, khoa, nguoi_cu, nguoi_moi, hieu_luc, trang_thai, tao_boi, tao_luc) VALUES (?, 'reading', ?, ?, ?, 'cho', ?, ?)`)
        .run(LOP, cu, moi, DEN, P.admin.userId, `${TODAY}T00:00:00.000Z`).lastInsertRowid);
      const d = () => one('SELECT trang_thai AS tt, loi, thu_ngay FROM doi_phan_cong WHERE id = ?', id);
      ban(() => pc.apDoiDenHan(TODAY));
      assert(d().tt === 'cho' && d().loi === null && d().thu_ngay === null, `${ten}: ${JSON.stringify(d())}`);
      pc.apDoiDenHan(TODAY); xoaNho();
      const nay = one("SELECT user_id u FROM teacher_assignments WHERE class_id = ? AND skill = 'reading' AND status = 'active'", LOP).u;
      assert(d().tt === 'da_ap' && nay === moi, `${ten}, quét lại: ${JSON.stringify(d())}, GV Reading ${nay}`);
    }
  });

  check('D62j-2 · quyết định chuyển lớp: máy bận thì vẫn chờ, không dòng lỗi', () => {
    const sid = one(`SELECT e.student_id s FROM enrollments e WHERE e.class_id = ? AND e.status = 'active' AND NOT EXISTS (SELECT 1 FROM lenh_chuyen_lop l WHERE l.student_id = e.student_id AND l.trang_thai = 'cho') LIMIT 1`, LOP).s;
    const id = Number(conn.prepare(`INSERT INTO lenh_chuyen_lop (student_id, lop_nguon_id, huong, boi_canh, tuan_bat_dau, nguoi_ra_lenh, ngay_ra_lenh, tao_luc) VALUES (?, ?, 'dung_hoc', 'giua-khoa', ?, ?, ?, ?)`)
      .run(sid, LOP, DEN, P.admin.userId, TODAY, TODAY).lastInsertRowid);
    try {
      for (const [ten, ban] of BAN) {
        /* Chỉ nhóm đầu gặp lỗi: các nhóm sau (dữ liệu của tệp khác) không được chạy lây. */
        ban(() => lenh.thiHanhLenhDenHan(DEN));
        const l = one('SELECT trang_thai AS tt, loi, thu_ngay FROM lenh_chuyen_lop WHERE id = ?', id);
        assert(l.tt === 'cho' && l.loi === null && l.thu_ngay === null, `${ten}: ${JSON.stringify(l)}`);
      }
    } finally { conn.prepare('DELETE FROM lenh_chuyen_lop WHERE id = ?').run(id); xoaNho(); }
  });

  check('D62j-3 · hẹn Lộ trình mới, Học tiếp: máy bận thì giữ hẹn, không trả về Chọn bước tiếp', () => {
    const cy = one("SELECT id FROM learning_cycles WHERE buoc_tiep IS NULL ORDER BY id LIMIT 1").id as number;
    const cu = one('SELECT buoc_tiep, buoc_tiep_hen, buoc_tiep_boi, buoc_tiep_json, buoc_tiep_luc FROM learning_cycles WHERE id = ?', cy);
    const nk = one("SELECT COALESCE(MAX(id), 0) m FROM audit_logs").m;
    try {
      for (const viec of ['lo_trinh_moi', 'hoc_tiep']) {
        conn.prepare(`UPDATE learning_cycles SET buoc_tiep = ?, buoc_tiep_hen = ?, buoc_tiep_boi = ?, buoc_tiep_json = '{}' WHERE id = ?`).run(viec, DEN, P.admin.userId, cy);
        for (const [ten, ban] of BAN) {
          ban(() => bt.batDauHenDenHan(DEN));
          const c = one('SELECT buoc_tiep AS b, buoc_tiep_hen AS h FROM learning_cycles WHERE id = ?', cy);
          assert(c.b === viec && c.h === DEN, `${viec}, ${ten}: ${JSON.stringify(c)}`);
        }
      }
      assert(one("SELECT COUNT(*) n FROM audit_logs WHERE id > ? AND action = 'cycle.buoc_tiep'", nk).n === 0, 'Lịch sử không có dòng hẹn hỏng');
    } finally {
      tx(() => conn.prepare('UPDATE learning_cycles SET buoc_tiep = ?, buoc_tiep_hen = ?, buoc_tiep_boi = ?, buoc_tiep_json = ?, buoc_tiep_luc = ? WHERE id = ?').run(cu.buoc_tiep, cu.buoc_tiep_hen, cu.buoc_tiep_boi, cu.buoc_tiep_json, cu.buoc_tiep_luc, cy));
      xoaNho();
    }
  });

  const themDoi = (lop: number, hieuLuc: string) => {
    const cu = one("SELECT user_id u FROM teacher_assignments WHERE class_id = ? AND skill = 'reading' AND status = 'active'", lop).u as number;
    const moi = one("SELECT user_id u FROM teacher_assignments WHERE class_id = ? AND status = 'active' AND user_id != ? ORDER BY id LIMIT 1", lop, cu).u as number;
    return Number(conn.prepare(`INSERT INTO doi_phan_cong (class_id, khoa, nguoi_cu, nguoi_moi, hieu_luc, trang_thai, tao_boi, tao_luc) VALUES (?, 'reading', ?, ?, ?, 'cho', ?, ?)`)
      .run(lop, cu, moi, hieuLuc, P.admin.userId, `${TODAY}T00:00:00.000Z`).lastInsertRowid);
  };
  const doi = (id: number) => one('SELECT trang_thai AS tt, loi, thu_ngay FROM doi_phan_cong WHERE id = ?', id);
  const themLenh = (sid: number, lop: number, huong: string, dich: number | null) => Number(conn.prepare(`INSERT INTO lenh_chuyen_lop (student_id, lop_nguon_id, lop_dich_id, huong, boi_canh, tuan_bat_dau, nguoi_ra_lenh, ngay_ra_lenh, tao_luc)
      VALUES (?, ?, ?, ?, 'giua-khoa', ?, ?, ?, ?)`).run(sid, lop, dich, huong, DEN, P.admin.userId, TODAY, TODAY).lastInsertRowid);
  const lenhCua = (id: number) => one('SELECT trang_thai AS tt, loi, thu_ngay FROM lenh_chuyen_lop WHERE id = ?', id);
  const hvCua = (lop: number) => one(`SELECT e.student_id s FROM enrollments e WHERE e.class_id = ? AND e.status = 'active' AND NOT EXISTS (SELECT 1 FROM lenh_chuyen_lop l WHERE l.student_id = e.student_id AND l.trang_thai = 'cho') LIMIT 1`, lop).s as number;
  /** Lớp FT khác còn đủ HV và hai GV. */
  const LOP2 = one(`SELECT c.id FROM classes c WHERE c.id != ? AND c.status = 'active' AND c.is_fast_track = 1 AND c.branch_id = (SELECT branch_id FROM classes WHERE id = ?)
      AND EXISTS (SELECT 1 FROM enrollments e WHERE e.class_id = c.id AND e.status = 'active') AND EXISTS (SELECT 1 FROM teacher_assignments t WHERE t.class_id = c.id AND t.skill = 'reading' AND t.status = 'active')
      AND (SELECT COUNT(DISTINCT user_id) FROM teacher_assignments t WHERE t.class_id = c.id AND t.status = 'active') > 1 ORDER BY c.id LIMIT 1`, LOP, LOP).id as number;

  check('D62j-4 · quyết định chuyển lớp: rớt mạng GIỮA lúc chuyển một HV thì cả nhóm vẫn chờ, không "Lỗi hệ thống", không tin "Chưa chuyển được"', () => {
    for (const huong of ['chuyen_lop', 'fast_track']) {
      const id = themLenh(hvCua(LOP), LOP, huong, LOP2);
      try {
        voiLoi((s) => /^SAVEPOINT/.test(s), () => lenh.thiHanhLenhDenHan(DEN));
        const l = lenhCua(id);
        assert(l.tt === 'cho' && l.loi === null && l.thu_ngay === null, `${huong}: ${JSON.stringify(l)}`);
        assert(!one('SELECT 1 x FROM notifications WHERE dedup_key = ?', `lenh_loi:${id}`), `${huong}: có tin Chưa chuyển được`);
      } finally { conn.prepare('DELETE FROM lenh_chuyen_lop WHERE id = ?').run(id); xoaNho(); }
    }
  });

  check('D62j-5 · nhóm đầu lần nào cũng mất giao dịch: nhóm sau vẫn thi hành, nhóm đầu còn hẹn (đổi GV, chuyển lớp, hẹn sau thi)', () => {
    const [lopDau, lopSau] = [LOP, LOP2].sort((a, b) => a - b);
    const d1 = themDoi(lopDau, DEN), d2 = themDoi(lopSau, DEN);
    for (let i = 0; i < 2; i++) rotMang(() => pc.apDoiDenHan(TODAY));
    assert(doi(d1).tt === 'cho' && doi(d1).loi === null && doi(d1).thu_ngay === null && doi(d2).tt === 'da_ap', `đổi GV: ${JSON.stringify([doi(d1), doi(d2)])}`);
    conn.prepare('DELETE FROM doi_phan_cong WHERE id = ?').run(d1);

    const l1 = themLenh(hvCua(lopDau), lopDau, 'chuyen_lop', lopSau), l2 = themLenh(hvCua(lopSau), lopSau, 'chuyen_lop', lopDau);
    for (let i = 0; i < 2; i++) rotMang(() => lenh.thiHanhLenhDenHan(DEN));
    const [a, b] = [lenhCua(l1), lenhCua(l2)];
    conn.prepare("DELETE FROM lenh_chuyen_lop WHERE id = ? AND trang_thai = 'cho'").run(l1);
    assert(a.tt === 'cho' && a.loi === null && a.thu_ngay === null && b.tt === 'da_chuyen', `chuyển lớp: ${JSON.stringify([a, b])}`);

    const cy = (conn.prepare('SELECT id FROM learning_cycles WHERE buoc_tiep IS NULL ORDER BY id LIMIT 2').all() as any[]).map((x) => x.id as number);
    const cu = cy.map((id) => one('SELECT buoc_tiep, buoc_tiep_hen, buoc_tiep_boi, buoc_tiep_json, buoc_tiep_luc FROM learning_cycles WHERE id = ?', id));
    try {
      for (const id of cy) conn.prepare(`UPDATE learning_cycles SET buoc_tiep = 'hoc_tiep', buoc_tiep_hen = ?, buoc_tiep_boi = ?, buoc_tiep_json = '{}' WHERE id = ?`).run(DEN, P.admin.userId, id);
      for (let i = 0; i < 2; i++) rotMang(() => bt.batDauHenDenHan(DEN));
      const hen = cy.map((id) => one('SELECT buoc_tiep_hen h FROM learning_cycles WHERE id = ?', id).h);
      assert(hen[0] === DEN && hen[1] === null, `hẹn sau thi: ${JSON.stringify(hen)}`);
    } finally {
      cy.forEach((id, i) => conn.prepare('UPDATE learning_cycles SET buoc_tiep = ?, buoc_tiep_hen = ?, buoc_tiep_boi = ?, buoc_tiep_json = ?, buoc_tiep_luc = ? WHERE id = ?').run(...['buoc_tiep', 'buoc_tiep_hen', 'buoc_tiep_boi', 'buoc_tiep_json', 'buoc_tiep_luc'].map((k) => cu[i][k]), id));
      xoaNho();
    }
  });

  await checkAsync('D62j-8 · trên Turso giả, luồng bị bỏ GIỮA lúc chuyển HV của nhóm đầu: hai lượt quét, nhóm đầu còn hẹn không dòng lỗi, nhóm sau chuyển xong đúng một lần', async () => {
    const { chepDbKiem } = await import('./banSaoDb.ts');
    const { moTursoGia } = await import('./prDot19.tests.ts');
    const dbMod: any = await import('../db.ts');
    const Database = (await import('libsql')).default;
    const [lopDau, lopSau] = [LOP, LOP2].sort((a, b) => a - b), ROT = 'rớt giữa chừng 62j';
    const l1 = themLenh(hvCua(lopDau), lopDau, 'chuyen_lop', lopSau), l2 = themLenh(hvCua(lopSau), lopSau, 'chuyen_lop', lopDau);
    conn.prepare('UPDATE lenh_chuyen_lop SET ly_do = ? WHERE id = ?').run(ROT, l1);
    const { tep } = chepDbKiem('62j');
    conn.prepare('DELETE FROM lenh_chuyen_lop WHERE id IN (?, ?)').run(l1, l2);
    const cu = db(), gia = await moTursoGia(tep), doc = new Database(tep), loi = console.error;
    const hs = (id: number) => (doc.prepare('SELECT (SELECT COUNT(*) FROM enrollments e WHERE e.student_id = l.student_id AND e.class_id = l.lop_dich_id) AS vao, l.trang_thai AS tt, l.loi, l.thu_ngay FROM lenh_chuyen_lop l WHERE l.id = ?').get(id) as any);
    let rot = 0;
    try {
      dbMod.datKetNoiChoPhepKiem(dbMod.moKetNoiTurso(gia.url, 'gia')); xoaNho();
      console.error = (...a: unknown[]) => { if (/lượt sau làm lại/.test(String(a[0]))) rot++; };
      for (let i = 1; i <= 2; i++) {
        await gia.cheDo({ boLuongKhiThay: ROT });   // rớt một lần mỗi lượt quét
        lenh.thiHanhLenhDenHan(DEN); xoaNho();
        if (i === 1) assert(hs(l2).tt === 'da_chuyen', `lượt đầu, nhóm sau: ${JSON.stringify(hs(l2))}`);
      }
      console.error = loi;
      const [a, b] = [hs(l1), hs(l2)];
      assert(rot === 2, `nhóm đầu rớt ${rot} lần`);
      assert(a.tt === 'cho' && a.loi === null && a.thu_ngay === null && a.vao === 0, `nhóm đầu: ${JSON.stringify(a)}`);
      assert(b.tt === 'da_chuyen' && b.vao === 1, `nhóm sau: ${JSON.stringify(b)}`);
      await gia.cheDo({});
      lenh.thiHanhLenhDenHan(DEN);
      assert(hs(l1).tt === 'da_chuyen' && hs(l1).vao === 1, `mạng lại bình thường: ${JSON.stringify(hs(l1))}`);
    } finally { console.error = loi; dbMod.datKetNoiChoPhepKiem(cu); xoaNho(); doc.close(); gia.dong(); }
  });

  check('D62j-6 · một lớp có hai lịch đổi GV tới hạn, lịch trước mất giao dịch: lịch sau của lớp đó đợi, không đổi ngược thứ tự', () => {
    const d1 = themDoi(LOP, DEN), d2 = themDoi(LOP, addDays(DEN, 7));
    try {
      rotMang(() => pc.apDoiDenHan(TODAY));
      assert(doi(d1).tt === 'cho' && doi(d2).tt === 'cho' && doi(d2).loi === null, JSON.stringify([doi(d1), doi(d2)]));
    } finally { conn.prepare(`DELETE FROM doi_phan_cong WHERE id IN (?, ?) AND trang_thai = 'cho'`).run(d1, d2); xoaNho(); }
  });

  check('D62j-7 · rớt mạng liên tục: lượt quét khi đọc dừng đúng hạn giờ, không thử hết mọi nhóm; mọi hẹn còn nguyên', () => {
    const cy = (conn.prepare('SELECT id FROM learning_cycles WHERE buoc_tiep IS NULL ORDER BY id LIMIT 5').all() as any[]).map((x) => x.id as number);
    const d = [themDoi(LOP, DEN), themDoi(LOP2, DEN)], l = [themLenh(hvCua(LOP), LOP, 'dung_hoc', null), themLenh(hvCua(LOP2), LOP2, 'dung_hoc', null)];
    try {
      for (const id of cy) conn.prepare(`UPDATE learning_cycles SET buoc_tiep = 'hoc_tiep', buoc_tiep_hen = ?, buoc_tiep_boi = ?, buoc_tiep_json = '{}' WHERE id = ?`).run(DEN, P.admin.userId, id);
      for (const [ten, quet] of [['đổi GV', () => pc.apDoiDenHan(TODAY, { ms: 50 })], ['chuyển lớp', () => lenh.thiHanhLenhDenHan(DEN, 50)], ['hẹn sau thi', () => bt.batDauHenDenHan(DEN, 50)]] as const) {
        const dem = voiLoi(() => true, quet, 80);
        assert(dem.mo === 1, `${ten}: thử ${dem.mo} nhóm`);
      }
      assert(d.every((id) => doi(id).tt === 'cho' && !doi(id).loi) && l.every((id) => lenhCua(id).tt === 'cho' && !lenhCua(id).loi)
        && cy.every((id) => one('SELECT buoc_tiep_hen h FROM learning_cycles WHERE id = ?', id).h === DEN), 'mất hẹn');
    } finally {
      for (const id of cy) conn.prepare('UPDATE learning_cycles SET buoc_tiep = NULL, buoc_tiep_hen = NULL, buoc_tiep_boi = NULL, buoc_tiep_json = NULL WHERE id = ?').run(id);
      for (const id of d) conn.prepare('DELETE FROM doi_phan_cong WHERE id = ?').run(id);
      for (const id of l) conn.prepare('DELETE FROM lenh_chuyen_lop WHERE id = ?').run(id);
      xoaNho();
    }
  });
}
