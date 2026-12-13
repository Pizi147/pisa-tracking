/**
 * N219 A5 — N206 (chủ SP 11/12, `plan.md` N206): Q1 bỏ thẻ Báo Head · Q2 họp CX chỉ sinh khi đã xếp lịch · Q3 SOS rời danh sách đang làm · Q4 một HV một việc
 * Trao đổi với PH · Q6 Case thiếu mô tả > 14 ngày vào Thùng rác · Q7 Kết quả Progress sau Báo cáo PH + migrate dọn.
 */
export async function runPrN219A5Tests(t: { check: any; assert: any; conn: any; P: any }) {
  const { check, assert, conn } = t;
  console.log('\nN219 A5 — N206 gọn tuyến việc vòng 2');
  const { DINH_NGHIA_LOAI } = await import('../duyet/loaiYeuCau.ts');
  const { migratePrN206, LY_DO_BO_BAO_HEAD } = await import('../migrate/prN206.ts');
  if (!conn) return;
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const tron = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { fn(); } finally { conn.exec('ROLLBACK'); } };

  check('Q1: không loại thẻ Báo Head nào còn đường tạo (quet)', () => {
    const con = DINH_NGHIA_LOAI.filter((d: any) => String(d.loai).startsWith('bao_len_') && d.quet).map((d: any) => d.loai);
    assert(con.length === 0, `còn quet: ${con.join(', ')}`);
  });
  check('Q1: migrate đóng thẻ Báo Head đang chờ có lý do (không xoá) · chạy lại không đổi gì', tron(() => {
    const hv = get(`SELECT id FROM students ORDER BY id LIMIT 1`).id;
    const id = conn.prepare(`INSERT INTO yeu_cau_duyet (loai, phan_loai, doi_tuong_loai, doi_tuong_id, hoc_vien_id, trang_thai, tao_luc)
      VALUES ('bao_len_y_thuc', 'bao-len', 'hoc_vien_y_thuc', ?, ?, 'cho', '2026-12-01T00:00:00Z')`).run(hv, hv).lastInsertRowid;
    const a1: string[] = [];
    migratePrN206(conn, a1);
    const y = get(`SELECT trang_thai, ly_do_dong FROM yeu_cau_duyet WHERE id = ?`, id);
    assert(y.trang_thai === 'tu_dong' && y.ly_do_dong === LY_DO_BO_BAO_HEAD, JSON.stringify(y));
    assert(get(`SELECT COUNT(*) n FROM yeu_cau_duyet WHERE loai LIKE 'bao_len_%' AND trang_thai = 'cho'`).n === 0, 'còn thẻ chờ');
    assert(a1.some((s) => s.startsWith('N206 Q1')), 'nhật ký migrate');
    const a2: string[] = [];
    migratePrN206(conn, a2);
    assert(a2.length === 0, 'chạy lại phải không đổi gì');
  }));
}
