/**
 * PR-09 (rà toàn web 16/12 — `docs/superpowers/specs/2026-12-16-ra-toan-web/02-ke-hoach-sua.md`): thao tác lô — Hoàn tác đúng đối tượng (B4-02 · B4-03 · B4-04),
 * lô lỗi một phần / em đã ở đích (B4-08 · B4-12), chuông gộp + thu chuông khi Hoàn tác (B4-01 · B4-09 · B2-04), Sửa cả lớp có em rời lớp (B4-06),
 * câu Hoàn tác không lộ tên bảng (B1-18 · B4-10). Mỗi ca ghi trong giao dịch rồi cuộn lại.
 */
export async function runPrRaPr09Tests(t: { check: any; assert: any; conn: any; P: any; TODAY: string }) {
  const { check, assert, conn, P, TODAY } = t;
  const students: any = await import('../students/students.ts');
  const thv: any = await import('../students/trangThaiHv.ts');
  const hl: any = await import('../students/hangLoat.ts');
  const suaCaLop: any = await import('../classes/suaCaLop.ts');
  const gd: any = await import('../platform/ghiDao.ts');
  const { xoaNho } = await import('../platform/nguCanhRequest.ts');
  console.log('\nPR-09 · Thao tác lô: Hoàn tác đúng đối tượng · lỗi theo em · chuông gộp + thu chuông · Sửa cả lớp em rời lớp · câu Hoàn tác không lộ tên bảng');

  const get = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const thu = (fn: () => void) => { conn.exec('BEGIN IMMEDIATE'); try { xoaNho(); fn(); } finally { conn.exec('ROLLBACK'); xoaNho(); } };
  const tt = (sid: number) => get('SELECT status FROM students WHERE id = ?', sid).status as string;
  /** Em đang học MB FT 101 (GVCN = `P.coreTeacher`). */
  const emFt = (n: number): number[] => (conn.prepare(`SELECT s.id FROM students s JOIN enrollments e ON e.student_id = s.id AND e.status = 'active'
      JOIN classes c ON c.id = e.class_id AND c.code = 'MB FT 101' WHERE s.status = 'active' AND s.archived_at IS NULL ORDER BY s.id LIMIT ?`).all(n) as any[]).map((x) => x.id);
  const A = P.mbManager, B = P.admin;
  const lo = (p: any, viec: string, ids: number[], o: Record<string, unknown> = {}) => { xoaNho(); const r = hl.chay(p, { viec, studentIds: ids, huyLenh: true, ...o }); xoaNho(); return r; };
  const chuong = (glob: string) => (conn.prepare('SELECT user_id AS u, dedup_key AS k FROM notifications WHERE dedup_key GLOB ?').all(glob) as { u: number; k: string }[]);

  check('PR09-1 · B4-02/B4-03: toast Hoàn tác (chiCuaToi) KHÔNG đảo lần người khác làm sau; nút Hoàn tác cố định (không chiCuaToi) vẫn đảo', () => thu(() => {
    const [x] = emFt(1);
    assert(lo(A, 'ket-thuc', [x]).ok.join() === String(x), 'A Kết thúc');
    assert(lo(B, 'hoan-tac-ket-thuc', [x]).ok.length === 1 && lo(B, 'ket-thuc', [x]).ok.length === 1, 'B Hoàn tác rồi Kết thúc lại');
    const r = lo(A, 'hoan-tac-ket-thuc', [x], { chiCuaToi: true });
    assert(!r.ok.length && r.failed[0]?.message === 'Không hoàn tác — người khác đã đổi trạng thái HV này sau lần bạn làm.' && tt(x) === 'finished', JSON.stringify(r));
    assert(lo(B, 'hoan-tac-ket-thuc', [x], { chiCuaToi: true }).ok.length === 1 && tt(x) === 'active', 'B hoàn tác lần của B');
  }));

  check('PR09-2 · chuỗi KT → HT → KT → HT cùng người: mỗi lần Hoàn tác đúng lần vừa làm', () => thu(() => {
    const [x] = emFt(1);
    for (let i = 0; i < 2; i++) {
      assert(lo(A, 'ket-thuc', [x]).ok.length === 1 && tt(x) === 'finished', `KT lần ${i + 1}`);
      const r = lo(A, 'hoan-tac-ket-thuc', [x], { chiCuaToi: true });
      assert(r.ok.length === 1 && tt(x) === 'active', `HT lần ${i + 1}: ${JSON.stringify(r)}`);
    }
  }));

  check('PR09-3 · B4-04: TD (A) → KT (B) → HT KT (B) → HT TD (A) — em về đang học', () => thu(() => {
    const [x] = emFt(1);
    assert(lo(A, 'tam-dung', [x]).ok.length === 1 && tt(x) === 'inactive', 'A Tạm dừng');
    assert(lo(B, 'ket-thuc', [x]).ok.length === 1 && tt(x) === 'finished', 'B Kết thúc');
    assert(lo(B, 'hoan-tac-ket-thuc', [x], { chiCuaToi: true }).ok.length === 1 && tt(x) === 'inactive', 'B hoàn tác về Tạm dừng');
    assert(get(`SELECT action FROM audit_logs WHERE entity_type = 'student' AND entity_id = ? ORDER BY id DESC LIMIT 1`, x).action === 'student.finish_undo_td', 'nhật ký finish_undo_td');
    const r = lo(A, 'hoan-tac-tam-dung', [x], { chiCuaToi: true });
    assert(r.ok.length === 1 && tt(x) === 'active', JSON.stringify(r));
  }));

  check('PR09-4 · B4-08/B4-12: em đã ở đích → khongDoi (không failed, không ok); các em khác vẫn làm; một em đã ở đích → doiTrangThai khongDoi', () => thu(() => {
    const [x, y] = emFt(2);
    lo(B, 'ket-thuc', [x]);
    const r = lo(A, 'ket-thuc', [x, y]);
    assert(r.ok.join() === String(y) && !r.failed.length && r.khongDoi?.length === 1 && r.khongDoi[0].studentId === x && r.khongDoi[0].message === thv.KHONG_DOI, JSON.stringify(r));
    const m = thv.doiTrangThai(A, y, { status: 'finished', date: TODAY, huyLenh: true });
    assert(m.khongDoi === true && m.thongBao === thv.KHONG_DOI, JSON.stringify(m));
    assert(lo(A, 'tam-dung', [x]).failed.length === 1, 'Tạm dừng em đã Kết thúc: vẫn là lỗi (không phải đã ở đích)');
  }));

  check('PR09-5 · B4-12: Xoá lô có em vừa bị xoá → khongDoi "Học viên đã bị xoá.", em còn lại xoá được', () => thu(() => {
    const [x, y] = emFt(2);
    lo(A, 'xoa', [x], { xacNhan: 'XOÁ' });
    const r = lo(A, 'xoa', [x, y], { xacNhan: 'XOÁ' });
    assert(r.ok.join() === String(y) && !r.failed.length && r.khongDoi?.[0]?.studentId === x && r.khongDoi[0].message === 'Học viên đã bị xoá.', JSON.stringify(r));
  }));

  check('PR09-6 · B4-01: Tạm dừng lô 5 em → MỘT chuông gộp mỗi người nhận, không chuông riêng từng em; Hoàn tác cả lô → chuông thu lại (B4-09)', () => thu(() => {
    const ids = emFt(5);
    assert(lo(A, 'tam-dung', ids).ok.length === 5, 'lô 5 em');
    const g = chuong('tam-dung-lo:*');
    const theoNguoi = new Map<number, number>(); for (const n of g) theoNguoi.set(n.u, (theoNguoi.get(n.u) ?? 0) + 1);
    assert(g.length > 0 && [...theoNguoi.values()].every((n) => n === 1) && theoNguoi.has(P.coreTeacher.userId) && !theoNguoi.has(A.userId), JSON.stringify(g));
    assert(ids.every((id) => g[0].k.includes(`,${id},`)), 'khoá chuông có đủ em');
    assert(!ids.some((id) => chuong(`tuyen-le:tam_dung:${id}:*`).length), 'không chuông riêng từng em');
    const conEm = g.filter((n) => n.k.includes(`,${ids[4]},`)).length;   // N539 ⑳: TVV chỉ nhận tin của HV mình, HV đó hoàn tác hết thì tin thu lại
    assert(lo(A, 'hoan-tac-tam-dung', ids.slice(0, 4), { chiCuaToi: true }).ok.length === 4 && chuong('tam-dung-lo:*').length === conEm, 'còn một em Tạm dừng → chuông gộp giữ');
    assert(lo(A, 'hoan-tac-tam-dung', ids.slice(4), { chiCuaToi: true }).ok.length === 1 && !chuong('tam-dung-lo:*').length, 'em cuối hoàn tác → chuông gộp thu lại');
  }));

  check('PR09-7 · B4-09/B2-04: Hoàn tác một em thu chuông của lần đó — Tạm dừng (chuông tuyến) · Kết thúc học (chuông gộp)', () => thu(() => {
    const [x, y] = emFt(2);
    thv.doiTrangThai(A, x, { status: 'inactive', date: TODAY, huyLenh: true, reason: 'PR09' });
    assert(chuong(`tuyen-le:tam_dung:${x}:*`).length > 0, 'có chuông Tạm dừng');
    xoaNho(); students.hoanTacTamDung(A, x, { chiCuaToi: true }); xoaNho();
    assert(!chuong(`tuyen-le:tam_dung:${x}:*`).length, 'Hoàn tác Tạm dừng thu chuông');
    thv.doiTrangThai(A, y, { status: 'finished', date: TODAY, huyLenh: true, reason: 'PR09' });
    const kt = chuong('ket-thuc-hoc:*').filter((n) => n.k.includes(`,${y},`));
    assert(kt.length > 0, 'có chuông Kết thúc học');
    xoaNho(); students.hoanTacKetThuc(A, y, { chiCuaToi: true }); xoaNho();
    assert(!chuong('ket-thuc-hoc:*').some((n) => n.k.includes(`,${y},`)), 'Hoàn tác Kết thúc học thu chuông');
  }));

  check('PR09-8 · B1-18/B4-10: câu 409 Hoàn tác nói tên HV, không lộ tên bảng; không tìm được HV → câu không tên', () => thu(() => {
    const [x] = emFt(1);
    const cy = get(`SELECT id FROM learning_cycles WHERE student_id = ? ORDER BY seq DESC LIMIT 1`, x).id;
    const ten = get('SELECT full_name FROM students WHERE id = ?', x).full_name as string;
    const loiDao = (bang: string, dk: string, id: number, sua: string) => {
      const g = new gd.GhiDao(conn); g.sua(bang, dk, id);
      conn.prepare(sua).run(id);
      const gid = gd.luuGhiDao(conn, { loai: 'pr09', bang, id, nguoi: A.userId, ghi: g });
      conn.prepare(sua.replace('PR09 a', 'PR09 b')).run(id);   // người khác đổi tiếp
      try { gd.daoLai(conn, get('SELECT * FROM ghi_dao WHERE id = ?', gid), A.userId); return null; } catch (e: any) { return e; }
    };
    const e1 = loiDao('learning_cycles', 'id = ?', cy, `UPDATE learning_cycles SET route_ten = 'PR09 a' WHERE id = ?`);
    assert(e1?.status === 409 && e1.message.includes(ten) && !e1.message.includes('learning_cycles'), e1?.message);
    const lop = get(`SELECT id FROM classes WHERE code = 'MB FT 101'`).id;
    const e2 = loiDao('classes', 'id = ?', lop, `UPDATE classes SET kind = 'PR09 a' WHERE id = ?`);
    assert(e2?.status === 409 && e2.message === 'Không hoàn tác được: đã có thay đổi sau thao tác này — sửa trực tiếp ở màn đó.', e2?.message);
  }));

  check('PR09-9 · B4-06: Sửa cả lớp có em rời lớp → dòng đó báo lỗi theo tên (xem trước) / boQua (lưu); em khác vẫn lưu', () => thu(() => {
    const lop = get(`SELECT id FROM classes WHERE code = 'MB FT 101'`).id;
    const [x, y] = emFt(2);
    const tenY = get('SELECT full_name FROM students WHERE id = ?', y).full_name as string;
    lo(B, 'tam-dung', [y]);
    const rows = [{ studentId: x, fullName: 'PR09 Tên mới' }, { studentId: y, fullName: 'PR09 Rời lớp' }];
    xoaNho();
    const xt = suaCaLop.xemTruocSuaCaLop(A, lop, { rows });
    assert(JSON.stringify(xt).includes('Không còn học lớp này'), JSON.stringify(xt).slice(0, 400));
    xoaNho();
    const r = suaCaLop.luuSuaCaLop(A, lop, { rows });
    assert(r.daSua === 1 && r.boQua?.length === 1 && r.boQua[0].studentId === y && r.boQua[0].ten === tenY, JSON.stringify(r));
    assert(get('SELECT full_name FROM students WHERE id = ?', x).full_name === 'PR09 Tên mới' && get('SELECT full_name FROM students WHERE id = ?', y).full_name === tenY, 'chỉ em còn trong lớp được ghi');
    /* Em CHƯA TỪNG học lớp → vẫn 400 cả lô như cũ (không thành dòng "rời lớp", không lộ tên). */
    const ngoai = get('SELECT id FROM students WHERE id NOT IN (SELECT student_id FROM enrollments WHERE class_id = ?) LIMIT 1', lop).id;
    xoaNho();
    let loi: any = null;
    try { suaCaLop.xemTruocSuaCaLop(A, lop, { rows: [{ studentId: x, fullName: 'PR09 Tên mới' }, { studentId: ngoai, fullName: 'PR09 Ngoài' }] }); } catch (e) { loi = e; }
    assert(loi?.status === 400 && /không thuộc lớp này/.test(loi.message), String(loi?.message));
  }));
}
