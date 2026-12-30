/**
 * N223 (chủ SP 15/12) nay theo N572 (chủ SP 30/12): em có nhiều hàng Trao đổi với PH đang mở thì mỗi hàng là MỘT việc: dòng riêng, khung riêng, tự ghi, tự Hoàn thành, người giữ riêng.
 * Câu logic [M] (docs/pta/cau-hoi-logic.md): A4 · C2 · C3 · C4 · D1 · E4 · E5 · F1 · H1 + 3 ca biên (việc mới theo người giữ · Lead không chốt việc sau · bấm đôi).
 */
export async function runPrN223Tests(t: { check: any; assert: any; conn: any; P: any }) {
  const { check, assert, conn } = t;
  console.log('\nN223 → N572 — Trao đổi với PH: mỗi hàng một việc');
  if (!conn) return;
  const { migratePrN223, TRIGGER_BAO_PH_EM } = await import('../migrate/prN223.ts');
  const { xemViecBaoPh, nguoiGiuBaoPh, boViecBaoPh, khoiPhucViecBaoPh, chotLeadBaoPh } = await import('../yThuc/baoPhTvv.ts');
  const { hoanThanhViec, suaKhoiChu } = await import('../worklist/hoanThanh.ts');
  const { loadPrincipal } = await import('../permissions.ts');
  const { myWork } = await import('../worklist/mywork.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts') as any;
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const thu = (fn: () => void) => () => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const tt = (id: number) => get('SELECT trang_thai t FROM viec_bao_ph WHERE id = ?', id).t;

  /** Em có một việc vi phạm đang mở + 2 việc thêm (Báo PH bổ sung — `bao_lai_cua`, không trùng `measure_id`), tạo SAU. */
  const dung = () => {
    const a = get(`SELECT id, student_id, nguoi_luat, measure_id FROM viec_bao_ph v WHERE trang_thai = 'mo' AND measure_id IS NOT NULL AND phoi_hop_id IS NULL AND tinh_hinh_id IS NULL
      AND NOT EXISTS (SELECT 1 FROM viec_bao_ph o WHERE o.student_id = v.student_id AND o.trang_thai = 'mo' AND o.id != v.id) ORDER BY id LIMIT 1`);
    assert(a, 'seed cần một em có đúng một việc Trao đổi với PH vi phạm đang mở');
    const cot = (conn.prepare('PRAGMA table_info(viec_bao_ph)').all() as any[]).map((c) => c.name).filter((c: string) => c !== 'id').join(', ');
    const ban = () => {
      const id = Number(conn.prepare(`INSERT INTO viec_bao_ph (${cot}) SELECT ${cot.replace('measure_id', 'NULL').replace('tao_luc', "'2099-01-01T00:00:00Z'")} FROM viec_bao_ph WHERE id = ?`).run(a.id).lastInsertRowid);
      conn.prepare('UPDATE viec_bao_ph SET bao_lai_cua = ? WHERE id = ?').run(a.measure_id, id);   // người giữ: trigger chép từ việc mở cũ nhất
      return id;
    };
    const b = ban(), c = ban();
    const tvv = loadPrincipal(nguoiGiuBaoPh(a.student_id, a.nguoi_luat)[0]);
    return { a, b, c, tvv };
  };
  const cuaEm = (p: any, sid: number) => { xoaNho(); return ((myWork(p, {}) as any).items as any[]).filter((x) => x.studentId === sid && x.key.startsWith('bao-ph:')); };

  check('C3 · D1 · H1: /my-work — 3 việc của em = BA dòng, mỗi dòng khoá + viecId của mình, không "n nội dung" · mở việc nào ra đúng việc đó', thu(() => {
    const { a, b, c, tvv } = dung();
    const ds = cuaEm(tvv, a.student_id);
    assert(ds.map((x) => x.viecId).sort((m, n) => m - n).join() === [a.id, b, c].join() && ds.every((x) => x.key === `bao-ph:${x.viecId}`), `ba dòng: ${JSON.stringify(ds.map((x) => [x.key, x.viecId]))}`);
    assert(ds.every((x) => !('noiDung' in x) && !('_em' in x) && !/nội dung/.test(x.phu)), `không gom: ${JSON.stringify(ds.map((x) => x.phu))}`);
    for (const id of [a.id, b, c]) assert(xemViecBaoPh(tvv, id).id === id, `panel ${id}`);
  }));

  check('E4 · E5 · F1: Hoàn thành một việc → hai việc kia còn mở, nhật ký một dòng của người bấm · bấm đôi trả `daCo` · Hoàn tác đúng việc đó', thu(() => {
    const { a, b, c, tvv } = dung();
    suaKhoiChu(tvv, 'bao_ph', a.id, { khoi: 'ket_qua', noiDung: 'Đã gọi PH, PH nắm', noiDungCu: '' });
    hoanThanhViec(tvv, 'bao_ph', a.id, { xong: true });
    assert(tt(a.id) === 'xong' && tt(b) === 'mo' && tt(c) === 'mo', `xong: ${tt(a.id)} ${tt(b)} ${tt(c)}`);
    assert(get(`SELECT COUNT(*) n FROM viec_bao_ph_lan WHERE viec_id IN (?, ?, ?) AND ket_qua = 'da_bao' AND ghi_boi = ?`, a.id, b, c, tvv.userId).n === 1, 'E4 nhật ký của người bấm');
    assert(cuaEm(tvv, a.student_id).map((x) => x.viecId).sort((m, n) => m - n).join() === [b, c].join(), 'còn hai dòng');
    assert(hoanThanhViec(tvv, 'bao_ph', a.id, { xong: true }).daCo === true, 'bấm đôi');
    hoanThanhViec(tvv, 'bao_ph', a.id, { xong: false });
    assert(tt(a.id) === 'mo' && cuaEm(tvv, a.student_id).length === 3, 'Hoàn tác');
  }));

  check('C4 · E5: Bỏ một việc rồi Khôi phục: hai việc kia không đổi', thu(() => {
    const { a, b, c, tvv } = dung();
    boViecBaoPh(tvv, a.id, { lyDo: 'other', lyDoKhac: 'PH đã biết qua GVCN' });
    assert(tt(a.id) === 'bo' && tt(b) === 'mo' && tt(c) === 'mo', `bỏ: ${tt(a.id)} ${tt(b)} ${tt(c)}`);
    khoiPhucViecBaoPh(tvv, a.id);
    assert(tt(a.id) === 'mo' && tt(b) === 'mo' && tt(c) === 'mo', 'Khôi phục');
  }));

  check('Biên: trigger — việc mới chép người giữ của việc mở cũ nhất cùng loại · đổi Phụ trách một việc không lan · Lead TVV không chốt việc sau', thu(() => {
    const { a, b, c } = dung();
    const u = get(`SELECT id FROM users WHERE status = 'active' AND id NOT IN (SELECT COALESCE(phu_trach_id, 0) FROM viec_bao_ph WHERE id = ?) ORDER BY id LIMIT 1`, a.id).id;
    conn.prepare('UPDATE viec_bao_ph SET phu_trach_id = ?, giao_boi = ?, giao_luc = ? WHERE id = ?').run(u, u, '2026-12-15T00:00:00Z', a.id);
    const pt = (id: number) => get('SELECT phu_trach_id p FROM viec_bao_ph WHERE id = ?', id).p;
    assert(pt(b) !== u && pt(c) !== u, `không lan: ${pt(b)} ${pt(c)}`);
    const cot = (conn.prepare('PRAGMA table_info(viec_bao_ph)').all() as any[]).map((x) => x.name).filter((x: string) => x !== 'id').join(', ');
    const d = Number(conn.prepare(`INSERT INTO viec_bao_ph (${cot}) SELECT ${cot.replace('measure_id', 'NULL').replace('phu_trach_id', 'NULL')} FROM viec_bao_ph WHERE id = ?`).run(c).lastInsertRowid);
    assert(pt(d) === u, `việc mới chép người giữ: ${pt(d)}`);
    conn.prepare(`UPDATE viec_bao_ph SET nguoi_luat = NULL WHERE student_id = ?`).run(a.student_id);
    chotLeadBaoPh([d]);
    assert(get('SELECT nguoi_luat n FROM viec_bao_ph WHERE id = ?', d).n == null, 'Lead không chốt riêng việc sau');
  }));


  check('A4 · I1: migrate — thiếu trigger thì tạo đủ hai, người giữ khác nhau giữa các việc của em GIỮ NGUYÊN · chạy lại không đổi gì', thu(() => {
    const { b } = dung();
    for (const ten of Object.keys(TRIGGER_BAO_PH_EM)) conn.exec(`DROP TRIGGER IF EXISTS ${ten}`);
    conn.prepare('UPDATE viec_bao_ph SET phu_trach_id = ? WHERE id = ?').run(get(`SELECT id FROM users WHERE status = 'active' ORDER BY id DESC LIMIT 1`).id, b);
    const anh = () => JSON.stringify(conn.prepare('SELECT * FROM viec_bao_ph ORDER BY id').all()), truoc = anh();
    const a1: string[] = [], a2: string[] = [];
    migratePrN223(conn, a1);
    assert(a1.length === 1 && anh() === truoc, `lần một: ${a1.join(' | ')}`);
    assert(Object.keys(TRIGGER_BAO_PH_EM).every((ten) => get(`SELECT 1 c FROM sqlite_master WHERE type = 'trigger' AND name = ?`, ten)), 'đủ trigger');
    migratePrN223(conn, a2);
    assert(a2.length === 0 && anh() === truoc, `chạy lại: ${a2.join(' | ')}`);
  }));
}
