/**
 * PHÉP KIỂM ĐỢT 53b (`docs/superpowers/specs/2026-12-26-dot-53/ke-hoach.md`, việc 3 đến 7): năm lỗi treo. Mỗi ca ghi trong một giao dịch rồi cuộn lại (`thu`).
 */
export async function runPrDot53bTests(t: any) {
  const { check, assert, conn, P, TODAY, addDays, classId } = t;
  console.log('\nĐợt 53b · năm lỗi treo');
  const { loadPrincipal } = await import('../permissions.ts');
  const { xoaNho, soCauSql, chayTrongRequest } = await import('../platform/nguCanhRequest.ts');
  const { tx } = await import('../db.ts');
  const accounts: any = await import('../platform/accounts.ts');
  const lenh: any = await import('../classes/lenhChuyen.ts');

  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const thu = (fn: () => void) => () => {
    conn.exec('BEGIN IMMEDIATE');
    try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); }
  };
  const CUON = new Error('cuộn lại');
  /** Chạy trong savepoint rồi cuộn lại; lỗi thì ném tiếp. */
  const cuon = (fn: () => void): void => { xoaNho(); try { tx(() => { fn(); throw CUON; }); } catch (e) { if (e !== CUON) throw e; } finally { xoaNho(); } };
  let so = 0;
  const nguoi = (role: string, cn = 'MB') => loadPrincipal(accounts.createAccount(P.admin, { email: `d53b.${++so}${accounts.EMAIL_SUFFIX}`, password: 'matkhau-dot53', fullName: `Thử D53b ${so}`, roles: [{ role, branches: [cn] }] }).userId);

  // ---------------------------------------------------------------- Việc 3
  const CHAN = 'Head hoặc TVV đặt KCK';
  const ft = classId('MB FT 101');
  /** Lớp thường MB có từ 3 HV đang học, lộ trình chưa có KCK, chưa có quyết định chuyển lớp. */
  const nguonKck = () => {
    const ds = conn.prepare(`SELECT e.class_id lop, s.id sid, cy.id cy FROM enrollments e JOIN classes c ON c.id = e.class_id AND c.status = 'active' AND c.is_fast_track = 0 AND c.kind IN ('FOU', 'PRE', 'ELE', 'BE', 'IE')
        JOIN students s ON s.id = e.student_id AND s.status = 'active' AND s.archived_at IS NULL JOIN learning_cycles cy ON cy.student_id = s.id AND cy.status = 'active' AND cy.khong_cam_ket = 0
      WHERE e.status = 'active' AND c.branch_id = (SELECT id FROM branches WHERE code = 'MB') AND NOT EXISTS (SELECT 1 FROM lenh_chuyen_lop l WHERE l.student_id = s.id AND l.trang_thai = 'cho') ORDER BY e.class_id, s.id`).all() as any[];
    const lop = [...new Set(ds.map((x) => x.lop))].find((l) => ds.filter((x) => x.lop === l).length >= 3);
    assert(lop, 'không có lớp thường đủ ba HV để thử');
    return { lop, hv: ds.filter((x) => x.lop === lop).slice(0, 3) };
  };
  const thuHai = (k: number) => { const d = new Date(`${TODAY}T00:00:00Z`).getUTCDay(); return addDays(TODAY, (((8 - d) % 7) || 7) + 7 * (k - 1)); };
  const lenFt = (p: any, lop: number, ds: [number, string | number | null][], tuan: string) => {
    xoaNho();
    return lenh.raLenh(p, { lopNguonId: lop, boiCanh: 'giua-khoa', tuanChung: tuan, dongs: ds.map(([studentId, mucTieu]) => lenh.dongTuBody({ studentId, huong: 'fast_track', toClassId: ft, lyDo: 'D53b', mucTieu })) });
  };
  const kckLenh = (sid: number) => one(`SELECT khong_cam_ket k FROM lenh_chuyen_lop WHERE student_id = ? AND trang_thai = 'cho'`, sid)?.k ?? null;
  const kckHv = (sid: number) => one(`SELECT khong_cam_ket k FROM learning_cycles WHERE student_id = ? AND status = 'active'`, sid)?.k ?? null;

  check('D53b-3 · chuyển lên FT, gõ "6.5 KCK" hoặc "KCK": Admin thì dòng đó báo, HV khác cùng lô vẫn chuyển; Head, GĐCN, TVV, CX, Quản trị đặt được (từ tuần sau và Ngay hôm nay)', thu(() => {
    const { lop, hv: [a, b] } = nguonKck();
    for (const [vai, p, duoc] of [['QT', P.admin, true], ['Head', P.mbManager, true], ['GĐCN', nguoi('branch_director'), true], ['TVV', nguoi('consultant'), true], ['CX', nguoi('cx'), true], ['Admin', nguoi('office_admin'), false]] as const)
      for (const chu of ['6.5 KCK', 'KCK']) for (const tuan of [thuHai(1), TODAY]) cuon(() => {
        const ten = `${vai} "${chu}" ${tuan === TODAY ? 'hôm nay' : 'tuần sau'}`;
        const r = lenFt(p, lop, [[a.sid, chu], [b.sid, 6.5]], tuan);
        const loi = r.failed.map((f: any) => `${f.studentId === a.sid ? 'A' : 'B'} ${f.message}`).join();
        assert(loi === (duoc ? '' : `A ${CHAN}`) && r.ok.join() === (duoc ? [a.sid, b.sid] : [b.sid]).join(), `${ten}: ok ${r.ok} · lỗi "${loi}"`);
        const doc = tuan === TODAY ? kckHv : kckLenh;
        assert(doc(a.sid) === (duoc ? 1 : tuan === TODAY ? 0 : null) && doc(b.sid) === 0, `${ten}: KCK A ${doc(a.sid)} · B ${doc(b.sid)}`);
      });
  }));

  check('D53b-3 · KCK đã có thì Admin không bị chặn: đổi tuần quyết định Head đặt KCK, HV sẵn KCK gửi lại ô cũ, bỏ trống Target để máy điền; lệnh máy ra khi thẻ tự duyệt', thu(() => {
    const { lop, hv: [a, b, c] } = nguonKck(), ad = nguoi('office_admin');
    lenFt(P.mbManager, lop, [[a.sid, '6.5 KCK']], thuHai(1));
    const id = one(`SELECT id FROM lenh_chuyen_lop WHERE student_id = ? AND trang_thai = 'cho'`, a.sid).id;
    xoaNho(); lenh.suaLenh(ad, id, { tuan: thuHai(2) });
    const l = one('SELECT tuan_bat_dau t, khong_cam_ket k FROM lenh_chuyen_lop WHERE id = ?', id);
    assert(l.t === thuHai(2) && l.k === 1, `Admin đổi tuần: ${JSON.stringify(l)}`);
    conn.prepare('UPDATE learning_cycles SET khong_cam_ket = 1, target_score = 6.5 WHERE id IN (?, ?)').run(b.cy, c.cy);
    const r = lenFt(ad, lop, [[b.sid, '6.5 KCK'], [c.sid, null]], thuHai(1));
    assert(!r.failed.length && kckLenh(b.sid) === 1 && kckLenh(c.sid) === 1, `HV sẵn KCK: ${JSON.stringify(r.failed)}`);
    cuon(() => {
      conn.prepare(`DELETE FROM lenh_chuyen_lop WHERE student_id = ?`).run(b.sid);
      conn.prepare('UPDATE learning_cycles SET khong_cam_ket = 0 WHERE id = ?').run(b.cy);
      const may = { ...ad, userId: null };
      const m = lenh.raLenh(may, { lopNguonId: lop, boiCanh: 'giua-khoa', tuanChung: thuHai(1), nguoiRaLenh: ad.userId, dongs: [lenh.dongTuBody({ studentId: b.sid, huong: 'fast_track', toClassId: ft, mucTieu: '6.5 KCK' })] });
      assert(!m.failed.length && kckLenh(b.sid) === 1, `lệnh máy: ${JSON.stringify(m.failed)}`);
    });
  }));

  check('D53b-3 · số câu: không gửi KCK, hoặc người được đặt KCK, thì không thêm câu; Admin gửi KCK thêm đúng một câu cho cả lô', thu(() => {
    const { lop, hv } = nguonKck(), ad = nguoi('office_admin');
    conn.prepare(`UPDATE learning_cycles SET khong_cam_ket = 1, target_score = 6.5 WHERE id IN (${hv.map((x: any) => x.cy).join()})`).run();   // sẵn KCK: hai lượt cùng đi hết đường ghi
    const dem = (p: any, chu: string | number) => { let n = 0; cuon(() => chayTrongRequest('POST', () => { const d = soCauSql(); lenFt(p, lop, hv.map((x: any) => [x.sid, chu]), thuHai(1)); n = soCauSql() - d; })); return n; };
    const [adSo, adKck, hSo, hKck] = [dem(ad, 6.5), dem(ad, '6.5 KCK'), dem(P.mbManager, 6.5), dem(P.mbManager, '6.5 KCK')];
    console.log(`      (đo, ba HV một lô: Admin ${adSo} → ${adKck} câu · Head ${hSo} → ${hKck} câu)`);
    assert(adKck - adSo === 1 && hKck === hSo, `Admin ${adSo} → ${adKck} · Head ${hSo} → ${hKck}`);
  }));
}
