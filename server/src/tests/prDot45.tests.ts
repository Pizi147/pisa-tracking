/** Đợt 45: các nghi vấn cũ dựng lại — sai so với luật đã có thì phép kiểm đỏ trước, sửa rồi xanh. Mỗi ca ghi trong giao dịch rồi cuộn lại. */
export async function runPrDot45Tests(t: any) {
  const { check, assert, conn, P, TODAY, addDays } = t;
  const thv: any = await import('../students/trangThaiHv.ts');
  const lenh: any = await import('../classes/lenhChuyen.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  const { tuanChonDuoc } = await import('../../../shared/domain/index.ts');
  console.log('\nĐợt 45 · Các nghi vấn cũ');

  const all = (sql: string, ...a: unknown[]) => conn.prepare(sql).all(...a) as any[];
  const one = (sql: string, ...a: unknown[]) => all(sql, ...a)[0];
  const thu = <T>(fn: () => T) => (): T => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const loiCua = (fn: () => unknown): any => { conn.exec('SAVEPOINT l45'); try { fn(); return null; } catch (e) { conn.exec('ROLLBACK TO l45'); return e; } finally { conn.exec('RELEASE l45'); xoaNho(); } };
  const bang = all(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'`).map((r) => r.name as string).filter((b) => b !== 'audit_logs' && b !== 'ghi_dao');
  const chup = () => new Map(bang.map((b) => [b, all(`SELECT rowid AS __r, * FROM "${b}" ORDER BY rowid`).map((d) => JSON.stringify(b === 'notifications' ? { ...d, read_at: 0, danh_dau: 0 } : d))]));
  const khac = (a: Map<string, string[]>, b: Map<string, string[]>) => bang.flatMap((x) => {
    const cu = new Set(a.get(x)), nay = new Set(b.get(x));
    return [...a.get(x)!.filter((d) => !nay.has(d)).map((d) => `${x} − ${d.slice(0, 260)}`), ...b.get(x)!.filter((d) => !cu.has(d)).map((d) => `${x} + ${d.slice(0, 260)}`)];
  });
  const nhuCu = (truoc: Map<string, string[]>, ten: string) => { const d = khac(truoc, chup()); assert(!d.length, `${ten}: còn khác sau Hoàn tác (${d.length}):\n      ${d.slice(0, 8).join('\n      ')}`); };
  const lop = (code: string) => one('SELECT id FROM classes WHERE code = ?', code).id as number;
  const emCua = (code: string) => one(`SELECT s.id FROM enrollments e JOIN students s ON s.id = e.student_id WHERE e.class_id = ? AND e.status = 'active' AND s.status = 'active' AND s.archived_at IS NULL
      AND NOT EXISTS (SELECT 1 FROM lenh_chuyen_lop l WHERE l.student_id = s.id AND l.trang_thai = 'cho')
    ORDER BY (SELECT COUNT(*) FROM sos_cases c WHERE c.student_id = s.id AND c.status != 'done') DESC, s.id LIMIT 1`, lop(code)).id as number;

  /* Ý 3 */
  for (const [tu, boiCanh] of [['MB FT 101', 'giua-khoa'], ['MB BE 03', 'cuoi-khoa']] as const) for (const huong of ['bao_luu', 'dung_hoc'] as const) for (const cach of ['hoc_tiep', 'lo_trinh_moi'] as const) {
    check(`45-3 · HV Tạm dừng giữ quyết định ${huong} (${boiCanh}) đã tới tuần, quay lại lớp cũ · ${cach} → Hoàn tác: Tạm dừng, quyết định lại chờ, mọi bảng như trước`, thu(() => {
      const sid = emCua(tu), [t1] = tuanChonDuoc(TODAY);
      const r = lenh.raLenh(P.admin, { lopNguonId: lop(tu), boiCanh, tuanChung: t1, dongs: [{ studentId: sid, huong, toClassId: null, lyDo: 'Thử 45', ngayXemLai: huong === 'bao_luu' ? addDays(TODAY, 30) : null }] }); xoaNho();
      const l = one(`SELECT id FROM lenh_chuyen_lop WHERE student_id = ? AND trang_thai = 'cho'`, sid);
      assert(l, `tiền đề: có quyết định chờ ${JSON.stringify(r.failed)}`);
      thv.doiTrangThai(P.mbManager, sid, { status: 'inactive', date: addDays(TODAY, -7), reason: 'Thử 45' });
      conn.prepare('UPDATE lenh_chuyen_lop SET tuan_bat_dau = ? WHERE id = ?').run(addDays(TODAY, -7), l.id); xoaNho();
      const soCase = one(`SELECT COUNT(*) AS n FROM thung_rac WHERE loai = 'case' AND id IN (SELECT value FROM json_each((SELECT json_extract(after_json, '$.dongLuuTru.thungRac') FROM audit_logs WHERE entity_type = 'student' AND entity_id = ? AND action = 'student.status' ORDER BY id DESC LIMIT 1)))`, sid).n as number;
      const truoc = chup();
      const ai = cach === 'hoc_tiep' && tu === 'MB FT 101' ? P.coreTeacher : P.mbManager;   // GVCN tự làm thì tự gỡ được (N224 ⑦)
      thv.quayLaiHoc(ai, sid, { cach }); xoaNho();
      assert(one('SELECT status FROM students WHERE id = ?', sid).status === (huong === 'bao_luu' ? 'inactive' : 'finished') && one('SELECT trang_thai FROM lenh_chuyen_lop WHERE id = ?', l.id).trang_thai === 'da_chuyen', 'tiền đề: quyết định đã thi hành');
      const e = loiCua(() => thv.hoanTacQuayLai(ai, sid)); xoaNho();
      assert(!e, `Hoàn tác bị từ chối: ${e?.status} ${e?.message}`);
      nhuCu(truoc, `${huong} ${cach}`);
      /* Lần Quay lại học sau vẫn khôi phục được Case trong Thùng rác (N276). */
      const rac = () => one('SELECT COUNT(*) AS n FROM sos_cases WHERE student_id = ?', sid).n as number;
      const caseCu = rac();
      thv.quayLaiHoc(P.mbManager, sid, { cach: 'hoc_tiep', lopMoiId: lop(tu === 'MB FT 101' ? 'MB FT 102' : 'MB BE 04') }); xoaNho();
      assert(rac() - caseCu === soCase, `Case về từ Thùng rác: ${rac() - caseCu}/${soCase}`);
    }));
  }
}
