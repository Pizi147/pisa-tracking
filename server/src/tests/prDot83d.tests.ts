/** PHÉP KIỂM ĐỢT 83d: Huỷ hẹn kết thúc lớp (N602 ③) · phiếu tại chỗ cho mọi loại Test (N603). */
export async function runPrDot83dTests(t: any) {
  const { check, checkAsync, assert, conn, P, TODAY, addDays } = t;
  console.log('\nĐợt 83d · phiếu Test tại chỗ, Huỷ hẹn kết thúc lớp');
  void checkAsync; void addDays;
  const xk: any = await import('../classes/xoaKetThucLop.ts'), { xoaNho, voiXacNhan }: any = await import('../platform/nguCanhRequest.ts');
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const thu = (fn: () => void) => { conn.exec('BEGIN IMMEDIATE'); xoaNho(); try { fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const ma = (fn: () => unknown) => { try { fn(); return 200; } catch (e: any) { return e.status ?? e.message; } };
  const lam = <R>(fn: () => R): R => { xoaNho(); try { return voiXacNhan(fn); } finally { xoaNho(); } };

  /* ------------------------------------------------------------ Huỷ hẹn kết thúc lớp */
  const lop = get("SELECT id, branch_id FROM classes WHERE code = 'MB FOU 12'") as { id: number; branch_id: number };
  const dich = get("SELECT id FROM classes WHERE code != 'MB FOU 12' AND status = 'active' AND is_fast_track = 0 ORDER BY id LIMIT 1").id as number;
  const ql = () => lam(() => xk.xemXoaKetThuc(P.admin, lop.id));
  const tin = () => get("SELECT COUNT(*) AS n FROM notifications WHERE dedup_key LIKE ? AND read_at IS NULL", `ket-thuc-lop:${lop.id}:%`).n as number;
  const daHen = (fn: () => void) => thu(() => {
    const e = get("SELECT student_id AS id FROM enrollments WHERE class_id = ? AND status = 'active' ORDER BY student_id LIMIT 1", lop.id).id;
    conn.prepare(`INSERT INTO lenh_chuyen_lop (student_id, lop_nguon_id, lop_dich_id, tuan_bat_dau, trang_thai, nguoi_ra_lenh, huong, boi_canh, ngay_ra_lenh, tao_luc)
      VALUES (?, ?, ?, ?, 'cho', ?, 'len_lop', 'cuoi-khoa', ?, ?)`).run(e, lop.id, dich, addDays(TODAY, 21), P.admin.userId, TODAY, TODAY);
    const ad = get("SELECT id FROM users WHERE id != ? ORDER BY id LIMIT 1", P.admin.userId).id;
    const r = lam(() => xk.ketThucLop(P.admin, lop.id)) as any;
    assert(r.hen && r.conCho === 1, `tiền đề: lớp phải ở trạng thái hẹn: ${JSON.stringify(r)}`);
    if (!tin()) conn.prepare(`INSERT INTO notifications (user_id, kind, title, body, dedup_key, created_at) VALUES (?, 'giao_viec', 'Lớp sắp kết thúc', '', ?, ?)`).run(ad, `ket-thuc-lop:${lop.id}:x`, `${TODAY}T00:00:00.000Z`);
    fn();
  });
  const roiHet = () => conn.prepare("UPDATE enrollments SET status = 'transferred', ended_at = ? WHERE class_id = ? AND status IN ('active', 'paused')").run(TODAY, lop.id);
  const trongLop = () => { conn.prepare("UPDATE lenh_chuyen_lop SET trang_thai = 'huy' WHERE lop_nguon_id = ? OR lop_dich_id = ?").run(lop.id, lop.id); roiHet(); xoaNho(); };

  check('83d-1 · lớp đang hẹn kết thúc: đầu trang lớp biết còn mấy HV; Huỷ hẹn gỡ hẹn và tin chưa đọc của Admin, lớp trống thì lượt quét không đóng theo hẹn nữa', () => daHen(() => {
    assert(ql().hen?.conCho === 1, `đang hẹn: ${JSON.stringify(ql().hen)}`);
    assert(tin() > 0, 'tiền đề: có tin');
    lam(() => xk.huyHenKetThuc(P.admin, lop.id));
    assert(!ql().hen, 'huỷ rồi mà còn hẹn'); assert(tin() === 0, 'tin chưa đọc còn');
    trongLop();
    assert(!lam(() => xk.dongLopTrong(TODAY)).includes(lop.id), 'lượt quét vẫn đóng theo hẹn');
  }));
  check('83d-2 · Hoàn tác Huỷ hẹn: hẹn và tin về như trước, HV đi hết thì lớp tự đóng', () => daHen(() => {
    const n = tin(); lam(() => xk.huyHenKetThuc(P.admin, lop.id)); lam(() => xk.hoanTacHuyHen(P.admin, lop.id));
    assert(ql().hen?.conCho === 1 && tin() === n, `hoàn tác: ${JSON.stringify(ql().hen)}, ${tin()}/${n} tin`);
    trongLop();
    assert(lam(() => xk.dongLopTrong(TODAY)).includes(lop.id), 'hẹn trả lại mà lượt quét không đóng');
  }));
  check('83d-3 · Huỷ hẹn: người không kết thúc được lớp thì 403, lớp không hẹn thì 400, Hoàn tác khi lớp đã hẹn lại hoặc đã kết thúc thì 409', () => daHen(() => {
    assert(ma(() => lam(() => xk.huyHenKetThuc(P.normalSubjectTeacher, lop.id))) === 403, 'GV huỷ được hẹn');
    lam(() => xk.huyHenKetThuc(P.admin, lop.id));
    assert(ma(() => lam(() => xk.hoanTacHuyHen(P.normalSubjectTeacher, lop.id))) === 403, 'GV hoàn tác được');
    assert(ma(() => lam(() => xk.huyHenKetThuc(P.admin, lop.id))) === 400, 'huỷ hai lần');
    lam(() => xk.ketThucLop(P.admin, lop.id));
    assert(ma(() => lam(() => xk.hoanTacHuyHen(P.admin, lop.id))) === 409, 'đã hẹn lại mà vẫn hoàn tác');
  }));
}
