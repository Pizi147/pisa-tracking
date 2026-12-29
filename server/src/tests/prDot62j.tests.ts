/**
 * PHÉP KIỂM ĐỢT 62j (N546, chủ SP 29/12): việc hẹn tới tuần gặp lúc máy chủ bận hoặc rớt mạng thì lượt quét sau làm lại NGAY trong ngày — không ghi lỗi, không bỏ cả ngày,
 * không mất hẹn. Lỗi luật vẫn ghi như cũ (`prPhanCongGv`, `prCt`).
 */
export async function runPrDot62jTests(t: any) {
  const { check, assert, conn, P, TODAY, classId } = t;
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
  /** Câu mở giao dịch đầu tiên rớt mạng, các câu sau chạy được. */
  const rotMang = (fn: () => unknown) => {
    const c = db() as any, rieng = Object.getOwnPropertyDescriptor(c, 'exec'), goc = c.exec;
    let lan = 0;
    c.exec = function (s: string) { if (/^BEGIN/.test(s) && !lan++) throw new Error('Hrana(Http("connection closed before message completed"))'); return goc.call(this, s); };
    try { fn(); } finally { if (rieng) Object.defineProperty(c, 'exec', rieng); else delete c.exec; xoaNho(); }
    assert(lan > 0, 'chưa mở giao dịch nào');
  };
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
}
