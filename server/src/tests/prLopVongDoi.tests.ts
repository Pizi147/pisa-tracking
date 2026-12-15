/**
 * PR-02 (rà toàn web 16/12): vòng đời lớp.
 *  · xoaLopSauHuyHetQuyetDinh (B2-10): lớp mở tại chỗ rồi huỷ hết quyết định chuyển lớp → xoá được; còn quyết định chờ / đã thi hành thì vẫn chặn.
 *  · tuDongLopDungNgay (K10-07): lớp FT trống đúng 14 ngày đóng ngay hôm đó dù ngày rời lớp ghi dạng ISO có giờ.
 */
export async function runPrLopVongDoiTests(t: { check: any; assert: any; assertThrows: any; conn: any; P: any; TODAY: string; addDays: (d: string, n: number) => string }) {
  const { check, assert, assertThrows, conn, P, TODAY, addDays } = t;
  const xk: any = await import('../classes/xoaKetThucLop.ts');
  const require_classes: any = await import('../classes/classes.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  console.log('\nPR-02 — vòng đời lớp: xoá lớp sau huỷ quyết định · tự đóng đúng ngày');
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const thu = <T>(fn: () => T): T => {
    conn.exec('BEGIN IMMEDIATE');
    try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); }
  };
  let so = 0;
  const lopMoi = (): number => {
    so += 1;
    const b = get('SELECT id FROM branches ORDER BY id LIMIT 1').id;
    return Number(conn.prepare(`INSERT INTO classes (code, branch_id, kind, status, created_at) VALUES (?, ?, 'FOU', 'active', ?)`).run(`PR02-XOA ${so}`, b, TODAY).lastInsertRowid);
  };
  const lenh = (dich: number, trangThai: string) => {
    const e = get('SELECT student_id, class_id FROM enrollments LIMIT 1');
    conn.prepare(`INSERT INTO lenh_chuyen_lop (student_id, lop_nguon_id, lop_dich_id, huong, tuan_bat_dau, boi_canh, trang_thai, nguoi_ra_lenh, ngay_ra_lenh, tao_luc)
      VALUES (?, ?, ?, 'len_lop', ?, 'giua-khoa', ?, ?, ?, ?)`).run(e.student_id, e.class_id, dich, addDays(TODAY, 7), trangThai, P.admin.userId, TODAY, TODAY);
  };
  const dem = (id: number) => get('SELECT COUNT(*) n FROM classes WHERE id = ?', id).n;

  check('PR02-3a · xoaLopSauHuyHetQuyetDinh: mọi quyết định chuyển ĐẾN lớp đã huỷ → coTheXoa, xoá được vào Thùng rác', () => thu(() => {
    const id = lopMoi();
    lenh(id, 'huy');
    const tt = xk.xemXoaKetThuc(P.admin, id);
    assert(tt.coTheXoa === true && tt.coDuLieu === false, JSON.stringify(tt));
    const r = xk.xoaLop(P.admin, id);
    assert(r.thungRacId && dem(id) === 0, 'lớp còn sau khi xoá');
    assert(get('SELECT COUNT(*) n FROM lenh_chuyen_lop WHERE lop_dich_id = ?', id).n === 0, 'lệnh huỷ còn trỏ về lớp đã xoá');
  }));

  check('PR02-3b · còn quyết định CHỜ hoặc đã thi hành tới lớp → vẫn chặn (không mất dữ liệu)', () => thu(() => {
    for (const tth of ['cho', 'da_chuyen']) {
      const id = lopMoi();
      lenh(id, tth);
      assert(xk.xemXoaKetThuc(P.admin, id).coTheXoa === false, `${tth}: vẫn xoá được`);
      assertThrows(() => xk.xoaLop(P.admin, id), /Kết thúc lớp/, tth);
    }
  }));

  check('PR02-4 · tuDongLopDungNgay: lớp FT trống, em cuối rời lớp đúng hôm nay − 14 (ngày ISO có giờ) → đóng hôm nay, 13 ngày chưa đóng', () => thu(() => {
    const id = get(`SELECT c.id FROM classes c WHERE c.status = 'active' AND (c.is_fast_track = 1 OR c.programme_code = 'FT') AND EXISTS (SELECT 1 FROM enrollments e WHERE e.class_id = c.id) LIMIT 1`).id;
    conn.prepare(`UPDATE enrollments SET status = 'transferred' WHERE class_id = ? AND status IN ('active', 'paused')`).run(id);
    conn.prepare(`UPDATE lenh_chuyen_lop SET trang_thai = 'huy' WHERE lop_dich_id = ? AND trang_thai = 'cho'`).run(id);
    conn.prepare(`UPDATE lo_trinh_tiep_theo SET da_ap_dung_luc = ? WHERE lop_du_kien_id = ? AND da_ap_dung_luc IS NULL`).run(TODAY, id);
    conn.prepare(`UPDATE learning_cycles SET buoc_tiep_hen = NULL WHERE buoc_tiep_hen IS NOT NULL`).run();
    conn.prepare(`UPDATE learning_cycles SET thi_that_khong_thi = 0, thi_that_l = NULL, thi_that_r = NULL, thi_that_w = NULL, thi_that_s = NULL, outcome_score = NULL, outcome = 'unknown'
      WHERE student_id IN (SELECT student_id FROM enrollments WHERE class_id = ?)`).run(id);
    conn.prepare('UPDATE enrollments SET ended_at = ? WHERE class_id = ?').run(`${addDays(TODAY, -13)}T09:30:00.000Z`, id);
    xk.dongLopTrong(TODAY);
    assert(get('SELECT status FROM classes WHERE id = ?', id).status === 'active', '13 ngày đã đóng');
    conn.prepare('UPDATE enrollments SET ended_at = ? WHERE class_id = ?').run(`${addDays(TODAY, -14)}T09:30:00.000Z`, id);
    xk.dongLopTrong(TODAY);
    assert(get('SELECT status FROM classes WHERE id = ?', id).status === 'finished', 'đủ 14 ngày (ISO có giờ) vẫn chưa đóng — so chuỗi ngày với dấu thời gian');
  }));

  check('PR02-2 · lớp đã kết thúc: nút Nhập điểm chỉ cho người sửa được sau hoàn tất (Quản lý / Quản trị), GV thì không (HL-10 / Q4)', () => thu(() => {
    const { classOverview } = require_classes;
    const id = get(`SELECT id FROM classes WHERE status = 'active' ORDER BY id LIMIT 1`).id;
    assert(classOverview(P.admin, id).viewer.coTheSuaDiemKetThuc === false, 'lớp đang chạy phải false');
    conn.prepare(`UPDATE classes SET status = 'finished', finished_at = ? WHERE id = ?`).run(TODAY, id);
    xoaNho();
    assert(classOverview(P.admin, id).viewer.coTheSuaDiemKetThuc === true, 'QT phải true');
    assert(classOverview(P.coreTeacher, id).viewer.coTheSuaDiemKetThuc === false, 'GV phải false');
  }));
}
