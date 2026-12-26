/**
 * PHÉP KIỂM ĐỢT 53c (`docs/superpowers/specs/2026-12-26-dot-53/ke-hoach.md`, việc 10 đến 12 và các ý "PTA thêm"). Mỗi ca ghi trong một giao dịch rồi cuộn lại (`thu`).
 */
export async function runPrDot53cTests(t: any) {
  const { check, assert, conn, P, TODAY, addDays, classId } = t;
  console.log('\nĐợt 53c · Trả lại, cột Lớp thường, các ý treo, Báo cáo tháng theo môn');
  const { loadPrincipal } = await import('../permissions.ts');
  const { xoaNho, soCauSql, chayTrongRequest } = await import('../platform/nguCanhRequest.ts');
  const bang = (a: unknown, b: unknown, ten: string) => assert(JSON.stringify(a) === JSON.stringify(b), `${ten}: ${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const chay = (sql: string, ...a: unknown[]) => conn.prepare(sql).run(...a);
  const them = (sql: string, ...a: unknown[]) => Number(chay(sql, ...a).lastInsertRowid);
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };

  // ---------------------------------------------------------------- Việc 10 · Trả lại của lộ trình cũ
  const baoPh: any = await import('../yThuc/baoPhTvv.ts');
  const tl: any = await import('../yThuc/traLai.ts');
  /** Lộ trình đang học của HV thành lộ trình cũ: kết thúc, mở lộ trình mới tách chuỗi (Reset bậc). */
  const sangLoTrinhMoi = (sid: number) => {
    const c = one(`SELECT * FROM learning_cycles WHERE student_id = ? AND status = 'active'`, sid);
    chay(`UPDATE learning_cycles SET status = 'abandoned' WHERE id = ?`, c.id);
    const { id: _, ...con } = { ...c, seq: c.seq + 1 }, cot = Object.keys(con);
    them(`INSERT INTO learning_cycles (${cot.join(', ')}) VALUES (${cot.map(() => '?').join(', ')})`, ...Object.values(con)); xoaNho();
  };
  /** Việc Trao đổi với PH còn mở của một HV đang học: từ lần xử lý (`measure_id`) hoặc nhắc nhở (`nhac_nho_id`). */
  const viecVp = (nhac: boolean) => {
    const v = one(`SELECT b.id, b.student_id AS sid, m.cycle_id AS cy, s.consultant_user_id AS tvv FROM viec_bao_ph b JOIN discipline_measures m ON m.id = b.measure_id JOIN students s ON s.id = b.student_id
      JOIN learning_cycles c ON c.id = m.cycle_id AND c.status = 'active' WHERE b.trang_thai = 'mo' AND b.tra_lai_id IS NULL AND m.status = 'done' AND s.status = 'active' AND s.consultant_user_id IS NOT NULL ORDER BY b.id LIMIT 1`);
    assert(v, 'dữ liệu mẫu không có việc Trao đổi với PH từ lần xử lý');
    if (nhac) {
      const vp = one('SELECT id FROM violations WHERE student_id = ? AND cycle_id = ? ORDER BY id LIMIT 1', v.sid, v.cy).id;
      chay('UPDATE viec_bao_ph SET measure_id = NULL, nhac_nho_id = ? WHERE id = ?', vp, v.id);
    }
    return { ...v, p: loadPrincipal(v.tvv) };
  };
  for (const nhac of [false, true]) check(`53c-10 · việc Trao đổi với PH ${nhac ? 'của nhắc nhở' : 'của lần xử lý'}: lộ trình đang học trả lại được, thành lộ trình cũ thì hết nút (panel, thẻ nội dung); yêu cầu đã gửi vẫn rút được`, thu(() => {
    const v = viecVp(nhac), xem = () => { xoaNho(); return baoPh.xemViecBaoPh(v.p, v.id); };
    const the = () => { xoaNho(); return [...baoPh.noiDungCacEm(v.p, [v.sid], TODAY, {}, new Set([baoPh.khoaNd(v.sid, 'vi_pham'), baoPh.khoaNd(v.sid, 'nhac_nho')])).values()].flat().find((x: any) => x.id === v.id)?.coTheTraLai; };
    bang([xem().coTheTraLai, the()], [true, true], 'lộ trình đang học');
    const y = tl.traLai(v.p, { lyDo: 'Ghi rõ HV thiếu bài nào', ...(nhac ? { violationId: xem().nhacNhoId } : { measureId: xem().measureId }) }).id;
    sangLoTrinhMoi(v.sid);
    const x = xem();
    bang([x.coTheTraLai, x.nhanTraLai, x.traLai.map((r: any) => r.coTheRut)], [false, null, [true]], 'lộ trình cũ');
    tl.rutTraLai(v.p, y);
    bang([xem().coTheTraLai, the()], [false, false], 'lộ trình cũ, sau khi rút');
  }));

  // ---------------------------------------------------------------- Việc 12 · cột bảng Lớp thường
  const d: any = await import('../../../shared/domain/index.ts');
  check('53c-12 · tắt nhóm "Kết quả" ở Fast Track: bảng và Excel Lớp thường vẫn đủ cột, Fast Track giữ lựa chọn', () => {
    const chon = d.cotHienDaLuu(JSON.stringify(['ky-nang', 'xu-ly']), null);
    const cot = (ct: string) => d.cotTongHopFor(ct).filter((c: any) => d.nhomCotHien(ct, chon).has(c.nhom)).map((c: any) => c.khoa);
    bang(cot('thuong'), d.cotTongHopFor('thuong').map((c: any) => c.khoa), 'bảng Lớp thường');
    bang(cot('ft'), d.cotTongHopFor('ft').filter((c: any) => chon.has(c.nhom)).map((c: any) => c.khoa), 'bảng Fast Track');
    const dauExcel = (hien: any) => d.bangXuatTongHop({ theo: 'tuan', ct: 'thuong', cot: [], hang: [], tong: {} }, hien, 'x')[3];
    bang(dauExcel(d.nhomCotHien('thuong', chon)), dauExcel(new Set(d.NHOM_COT)), 'Excel Lớp thường');
  });
}
