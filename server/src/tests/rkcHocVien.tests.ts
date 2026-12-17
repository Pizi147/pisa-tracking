/**
 * PHÉP KIỂM RKC-5 (chủ SP 07/11 "KHÔNG BAO GIỜ CHẶN CỨNG", PTA mở Q-B1 "hồ sơ Lưu trữ khoá"): em Lưu trữ (Kết thúc học) sửa được lộ trình (Target, dự kiến
 * thi) như em đang học — có nhật ký; em kết thúc CHƯA TỪNG có lớp Học lại sang lớp mới được (trước: "dùng Chuyển lớp" ↔ Chuyển lớp "Quay lại học trước").
 * Bảng: docs/ra-khoa-cung/bang.md.
 */
export async function runRkcHocVienTests(t: any) {
  const { check, assert } = t;
  if (!t.conn) return;
  const { conn, P, classId, TODAY } = t;
  const intake: any = await import('../classes/intake.ts');
  const students: any = await import('../students/students.ts');
  const cycles: any = await import('../fasttrack/cycles.ts');
  const { xoaNho, voiXacNhan } = await import('../platform/nguCanhRequest.ts');
  const { emailThu } = await import('../seed/emailThu.ts');
  const thv: any = await import('../students/trangThaiHv.ts');
  const hangLoat: any = await import('../students/hangLoat.ts');
  const lenhChuyen: any = await import('../classes/lenhChuyen.ts');
  const { mondayOf } = await import('../platform/week.ts');
  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const thu = <T>(fn: () => T): T => { conn.exec('BEGIN IMMEDIATE'); try { return fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const loi = (fn: () => unknown): any => { try { fn(); return null; } catch (e) { return e; } };
  const MB_FT = classId('MB FT 101');
  const QL = P.mbManager;
  let seq = 0;
  /** Em mới ở MB FT 101 rồi Kết thúc học (Lưu trữ). */
  const emKetThuc = () => {
    const ten = `RKC5 HV ${++seq}`;
    intake.commitIntake(P.admin, { classId: MB_FT, rows: [{ fullName: ten, target: 6.5, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `rkc5-${seq}` });
    const sid = get('SELECT id FROM students WHERE full_name = ?', ten).id as number;
    students.setStudentStatus(QL, sid, 'finished', TODAY, 'Thử RKC-5');
    xoaNho();
    return sid;
  };

  console.log('\nRKC-5 — hồ sơ Lưu trữ sửa được, Học lại không vòng lặp');

  check('RKC5-1 · HV Kết thúc học (Lưu trữ): đổi Target lộ trình → lưu + nhật ký (trước: 400 "Quay lại học trước")', () => thu(() => {
    const sid = emKetThuc();
    assert(!!get('SELECT archived_at FROM students WHERE id = ?', sid).archived_at, 'HV phải ở Lưu trữ');
    const cy = get('SELECT id FROM learning_cycles WHERE student_id = ? ORDER BY seq DESC LIMIT 1', sid).id as number;
    const truoc = get(`SELECT COUNT(*) n FROM audit_logs WHERE entity_id = ? AND action LIKE '%target%'`, cy).n;
    cycles.reviseTarget(QL, cy, { newTarget: 7, reason: 'HV đăng ký thi lại mục tiêu cao hơn' });
    assert(get('SELECT target_score FROM learning_cycles WHERE id = ?', cy).target_score === 7, 'Target phải đổi');
    assert(get(`SELECT COUNT(*) n FROM cycle_target_revisions WHERE cycle_id = ?`, cy).n >= 1 || get(`SELECT COUNT(*) n FROM audit_logs WHERE entity_id = ? AND action LIKE '%target%'`, cy).n > truoc, 'thiếu lịch sử đổi Target');
  }));

  check('RKC5-2 · HV Kết thúc học chưa từng có lớp: Học lại không lớp mới → câu chỉ đường; có lớp mới → đang học ở lớp đó + nhật ký', () => thu(() => {
    const sid = emKetThuc();
    conn.prepare('DELETE FROM enrollments WHERE student_id = ?').run(sid);
    xoaNho();
    const e = loi(() => students.hocLai(QL, sid, { date: TODAY }));
    assert(e?.status === 400 && /chọn lớp mới/.test(e.message), `không lớp mới: ${e?.status} ${e?.message}`);
    const dich = get(`SELECT id FROM classes WHERE status = 'active' AND is_fast_track = 1 AND branch_id = (SELECT branch_id FROM classes WHERE id = ?) AND id != ? ORDER BY id LIMIT 1`, MB_FT, MB_FT)?.id ?? MB_FT;
    students.hocLai(QL, sid, { date: TODAY, lopMoiId: dich, mucTieu: 6.5 });
    const s = get('SELECT status, archived_at FROM students WHERE id = ?', sid);
    assert(s.status === 'active' && !s.archived_at, `HV phải đang học: ${JSON.stringify(s)}`);
    assert(!!get(`SELECT 1 FROM enrollments WHERE student_id = ? AND class_id = ? AND status = 'active'`, sid, dich), 'thiếu ghi danh lớp mới');
    assert(!!get(`SELECT 1 FROM learning_cycles WHERE student_id = ? AND status = 'active'`, sid), 'phải có lộ trình đang chạy ở lớp mới');
    assert(!!get(`SELECT 1 FROM audit_logs WHERE entity_type = 'student' AND entity_id = ? AND action = 'student.status'`, sid), 'thiếu nhật ký');
  }));

  /** Em đang học ở MB FT 101 + quyết định chuyển lớp chờ 2 tuần nữa. */
  const emCoLenh = () => {
    const ten = `RKC5b HV ${++seq}`;
    intake.commitIntake(P.admin, { classId: MB_FT, rows: [{ fullName: ten, target: 6.5, email: emailThu(), dob: '2010-01-01' }], idempotencyKey: `rkc5b-${seq}` });
    const sid = get('SELECT id FROM students WHERE full_name = ?', ten).id as number;
    conn.prepare(`INSERT INTO lenh_chuyen_lop (student_id, lop_nguon_id, huong, boi_canh, tuan_bat_dau, nguoi_ra_lenh, ngay_ra_lenh, tao_luc) VALUES (?,?,'bao_luu','giua-khoa',?,?,?,?)`)
      .run(sid, MB_FT, mondayOf(new Date(Date.parse(TODAY) + 21 * 864e5).toISOString().slice(0, 10)), QL.userId, TODAY, new Date().toISOString());
    xoaNho();
    return sid;
  };
  const lenhCua = (sid: number) => get(`SELECT trang_thai FROM lenh_chuyen_lop WHERE student_id = ? ORDER BY id DESC LIMIT 1`, sid).trang_thai;

  for (const [ten, status, hoanTac] of [
    ['Tạm dừng → Hoàn tác (đường một HV)', 'inactive', (sid: number) => { students.hoanTacTamDung(QL, sid); thv.traLaiLenhDaHuy(QL, sid); }],
    ['Kết thúc học → Hoàn tác (hàng loạt)', 'finished', (sid: number) => hangLoat.chay(QL, { viec: 'hoan-tac-ket-thuc', studentIds: [sid] })],
  ] as const) {
    check(`RKC5b-1 · ${ten}: quyết định chuyển lớp huỷ cùng lúc được TRẢ LẠI`, () => thu(() => {
      const sid = emCoLenh();
      thv.doiTrangThai(QL, sid, { status, date: TODAY, huyLenh: true });
      /* N273 c1: Tạm dừng KHÔNG huỷ quyết định chuyển lớp (chỉ Kết thúc học huỷ). */
      assert(lenhCua(sid) === (status === 'inactive' ? 'cho' : 'huy'), `quyết định sau ${ten}: ${lenhCua(sid)}`);
      hoanTac(sid);
      assert(get('SELECT status FROM students WHERE id = ?', sid).status === 'active', 'HV phải đang học lại');
      assert(lenhCua(sid) === 'cho', `quyết định phải chờ lại: ${lenhCua(sid)}`);
    }));
  }

  check('RKC5b-2 · quyết định huỷ tay (không cùng Tạm dừng) → Hoàn tác Tạm dừng KHÔNG tự khôi phục nó', () => thu(() => {
    const sid = emCoLenh();
    const lid = get(`SELECT id FROM lenh_chuyen_lop WHERE student_id = ?`, sid).id;
    lenhChuyen.huyLenh(QL, lid, 'Phụ huynh đổi ý');
    thv.doiTrangThai(QL, sid, { status: 'inactive', date: TODAY });
    students.hoanTacTamDung(QL, sid); thv.traLaiLenhDaHuy(QL, sid);
    assert(lenhCua(sid) === 'huy', 'quyết định huỷ tay phải giữ huỷ');
  }));

  check('RKC5b-4 · Hoàn tác khi tuần bắt đầu của quyết định đã tới → HV vẫn đang học lại, quyết định giữ huỷ, có câu báo kèm bước tiếp (không im lặng)', () => thu(() => {
    const sid = emCoLenh();
    thv.doiTrangThai(QL, sid, { status: 'finished', date: TODAY, huyLenh: true });
    conn.prepare(`UPDATE lenh_chuyen_lop SET tuan_bat_dau = ? WHERE student_id = ?`).run(TODAY, sid);
    const r = hangLoat.chay(QL, { viec: 'hoan-tac-ket-thuc', studentIds: [sid] });
    assert(r.ok.length === 1 && get('SELECT status FROM students WHERE id = ?', sid).status === 'active', JSON.stringify(r));
    assert(lenhCua(sid) === 'huy' && /Chưa trả lại quyết định chuyển lớp.*Chuyển lớp/.test(r.canhBao?.[0]?.message ?? ''), JSON.stringify(r.canhBao));
  }));

  check('RKC5b-3 · hàng loạt Học lại: HV chưa từng có lớp — xem trước cờ chuaCoLop (không bỏ); "Về lớp cũ" → báo từng HV; "Sang lớp mới" → học lại', () => thu(() => {
    const sid = emKetThuc();
    conn.prepare('DELETE FROM enrollments WHERE student_id = ?').run(sid);
    xoaNho();
    const xem = hangLoat.xemTruoc(QL, { viec: 'hoc-lai', studentIds: [sid] });
    assert(xem.rows[0].lyDoBo === null && xem.rows[0].chuaCoLop === true, JSON.stringify(xem.rows[0]));
    const cu = hangLoat.chay(QL, { viec: 'hoc-lai', studentIds: [sid], moLaiLop: true });
    assert(cu.failed.length === 1 && /Sang lớp mới/.test(cu.failed[0].message), JSON.stringify(cu));
    const dich = get(`SELECT id FROM classes WHERE status = 'active' AND is_fast_track = 0 AND branch_id = (SELECT branch_id FROM classes WHERE id = ?) ORDER BY id LIMIT 1`, MB_FT)?.id;
    assert(!!dich, 'cần một lớp thường đang chạy ở MB');
    const moi = hangLoat.chay(QL, { viec: 'hoc-lai', studentIds: [sid], lopMoiId: dich });
    assert(moi.ok.length === 1, JSON.stringify(moi));
    assert(!!get(`SELECT 1 FROM enrollments WHERE student_id = ? AND class_id = ? AND status = 'active'`, sid, dich), 'phải đang học lớp mới');
  }));

  check('RKC4a-1 · khôi phục quyết định chuyển lớp có tuần bắt đầu đã qua (và huỷ hơn 24 giờ): hỏi → chờ lại, dời sang tuần sau', () => thu(() => {
    const sid = emCoLenh();
    const lid = get(`SELECT id FROM lenh_chuyen_lop WHERE student_id = ?`, sid).id;
    lenhChuyen.huyLenh(QL, lid, 'Phụ huynh đổi ý');
    conn.prepare(`UPDATE lenh_chuyen_lop SET tuan_bat_dau = ?, huy_luc = ? WHERE id = ?`).run(mondayOf(TODAY), new Date(Date.now() - 48 * 3600_000).toISOString(), lid);
    xoaNho();
    const e = loi(() => lenhChuyen.khoiPhucLenh(QL, [lid]));
    assert(e?.status === 409 && e.details?.canXacNhan, `phải hỏi: ${e?.status} ${e?.message}`);
    const r = voiXacNhan(() => lenhChuyen.khoiPhucLenh(QL, [lid]));
    const l = get(`SELECT trang_thai, tuan_bat_dau FROM lenh_chuyen_lop WHERE id = ?`, lid);
    assert(r.ok.length === 1 && l.trang_thai === 'cho' && l.tuan_bat_dau === mondayOf(new Date(Date.parse(TODAY) + 7 * 864e5).toISOString().slice(0, 10)), JSON.stringify({ r, l }));
  }));

  const xk: any = await import('../classes/xoaKetThucLop.ts');
  const ttl: any = await import('../classes/thongTinLop.ts');
  check('RKC4b-1 · Kết thúc lớp FT còn HV đang học: hỏi → Kết thúc học từng HV + lớp kết thúc; Hoàn tác Kết thúc học + Mở lại lớp được', () => thu(() => {
    const sid = emCoLenh();   // em có quyết định chờ → huỷ có dấu, Hoàn tác trả lại
    const n = get(`SELECT COUNT(*) n FROM enrollments WHERE class_id = ? AND status = 'active'`, MB_FT).n;
    const e = loi(() => xk.ketThucLop(QL, MB_FT));
    assert(e?.status === 409 && e.details?.canXacNhan && new RegExp(`Còn ${n} HV đang học`).test(e.message), `phải hỏi: ${e?.status} ${e?.message}`);
    const r = voiXacNhan(() => xk.ketThucLop(QL, MB_FT));
    assert(r.ketThucHoc.length === n && get('SELECT status FROM classes WHERE id = ?', MB_FT).status === 'finished', JSON.stringify({ k: r.ketThucHoc.length, n }));
    assert(get('SELECT status FROM students WHERE id = ?', sid).status === 'finished' && lenhCua(sid) === 'huy', 'HV kết thúc + quyết định huỷ');
    xk.moLaiLop(QL, MB_FT);
    hangLoat.chay(QL, { viec: 'hoan-tac-ket-thuc', studentIds: [sid] });
    assert(get('SELECT status FROM students WHERE id = ?', sid).status === 'active' && lenhCua(sid) === 'cho', 'Hoàn tác: HV học lại + quyết định chờ lại');
  }));

  check('RKC4b-2 · đổi chương trình lớp đã có HV / bài: hỏi nêu số HV + bài → đổi; lộ trình HV giữ', () => thu(() => {
    const lop = get(`SELECT c.id, c.programme_code ct FROM classes c WHERE c.status = 'active' AND c.is_fast_track = 0
      AND EXISTS (SELECT 1 FROM enrollments e WHERE e.class_id = c.id AND e.status = 'active') ORDER BY c.id LIMIT 1`);
    const moi = lop.ct === 'FOU' ? 'BE' : 'FOU';
    const em = get(`SELECT e.student_id sid FROM enrollments e WHERE e.class_id = ? AND e.status = 'active' LIMIT 1`, lop.id).sid;
    const lt = get(`SELECT id, route FROM learning_cycles WHERE student_id = ? ORDER BY seq DESC LIMIT 1`, em);
    const e = loi(() => ttl.capNhatThongTinLop(P.admin, lop.id, { programmeCode: moi }));
    assert(e?.status === 409 && /vẫn đổi chương trình/.test(e.message), `phải hỏi: ${e?.status} ${e?.message}`);
    voiXacNhan(() => ttl.capNhatThongTinLop(P.admin, lop.id, { programmeCode: moi }));
    assert(get('SELECT programme_code ct FROM classes WHERE id = ?', lop.id).ct === moi, 'lớp phải đổi chương trình');
    assert(JSON.stringify(get(`SELECT id, route FROM learning_cycles WHERE id = ?`, lt.id)) === JSON.stringify(lt), 'lộ trình HV giữ nguyên');
  }));

  check('RKC4b-3 · Mở lại lớp để thêm học viên (`deViec`): hỏi → mở', () => thu(() => {
    conn.prepare(`UPDATE classes SET status = 'finished', finished_at = ? WHERE id = ?`).run(TODAY, MB_FT);
    xoaNho();
    const e = loi(() => xk.moLaiLop(QL, MB_FT, { deViec: 'thêm học viên' }));
    assert(e?.status === 409 && /Mở lại lớp để thêm học viên/.test(e.message), `phải hỏi: ${e?.status} ${e?.message}`);
    voiXacNhan(() => xk.moLaiLop(QL, MB_FT, { deViec: 'thêm học viên' }));
    assert(get('SELECT status FROM classes WHERE id = ?', MB_FT).status === 'active', 'lớp phải mở lại');
  }));
}
