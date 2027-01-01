/**
 * PHÉP KIỂM ĐỢT 79b (sửa lỗi bấm thử nhóm Điểm, Hồ sơ, Báo cáo). Ca Báo cáo PH quá hạn ở `prN234.tests.ts` (D79b-1).
 */
import { readFileSync } from 'node:fs';

export async function runPrDot79bTests(t: any) {
  const { check, assert, conn, P, TODAY, addDays, classId } = t;
  console.log('\nĐợt 79b · lỗi bấm thử: hồ sơ, báo cáo');
  const { xoaNho }: any = await import('../platform/nguCanhRequest.ts');
  const perms: any = await import('../permissions.ts');
  const { studentProfile }: any = await import('../students/profile.ts');
  const one = (sql: string, ...a: unknown[]) => conn.prepare(sql).get(...a) as any;
  const chay = (sql: string, ...a: unknown[]) => conn.prepare(sql).run(...a);
  const doc = (f: string) => readFileSync(f, 'utf8');

  const d: any = await import('../../../shared/domain/index.ts');
  const cc: any = await import('../../../web/src/modules/classes/chenCau.ts');
  check('D79b-10a · Tổng quan gọi buổi họp SOS đúng tên như dòng việc ở Công việc, không gom vào "Phối hợp SOS"', () => {
    for (const [group, ten] of [['meeting_ket_qua', 'Kết quả meeting với HV'], ['meeting_xep_lich', 'Xếp lịch meeting với HV'], ['phoi_hop_sos', 'Phối hợp SOS']] as const) {
      const k = d.loaiTq({ group, key: `${group}:1` });
      assert(d.nhanLoaiTq(k) === ten, `${group} → ${k} / ${d.nhanLoaiTq(k)}`);
    }
  });
  check('D79b-10b · Chèn câu tham khảo thiếu dấu kết câu thì thêm dấu chấm; Hoàn tác trả đúng chữ cũ', () => {
    const ap = (v: string, l: { a: number; b: number; chu: string }) => v.slice(0, l.a) + l.chu + v.slice(l.b);
    for (const [cau, mong] of [['Đi học đều', 'Đi học đều.'], ['Đi học đều!', 'Đi học đều!'], ['Con nói "được".', 'Con nói "được".']] as const) {
      const l = cc.lenhChen('Sẵn có.', 7, cau), sau = ap('Sẵn có.', l);
      assert(sau === `Sẵn có. ${mong}`, sau);
      assert(cc.conChen(sau, l.nho, cau) && ap(sau, cc.lenhGo(sau, l.nho)) === 'Sẵn có.', 'Hoàn tác');
    }
  });
  check('D79b-10c · Đợt "Không báo cáo" xếp chung một danh sách theo thời gian, không dồn xuống đáy', () => {
    const s = doc('web/src/modules/classes/TabBaoCaoPh.tsx');
    assert(!/optgroup label=\{t\('Không báo cáo'\)\}/.test(s) && /data\.dsBo\.map[^\n]*sort\(/.test(s), 'còn nhóm riêng');
    assert(/const dsBo = [^\n]*mo: x\.mo/.test(doc('server/src/classes/baoCaoPh.ts')), 'đợt bỏ thiếu ngày mở');
  });

  check('D79b-2 · Sửa thông tin: sang panel Đề xuất (nút đề xuất / Sửa đề xuất) phải hỏi khi còn chữ chưa lưu', () => {
    const s = doc('web/src/modules/students/StudentManagePanel.tsx');
    assert(!/onClick=\{onDeXuatSua\}/.test(s) && !/onClick=\{\(\) => setSuaDx\(true\)\}/.test(s), 'còn nút đổi panel thẳng, không hỏi');
    assert(/sangDeXuat = [^\n]*boChuRoi\(/.test(s), 'phải dùng hộp hỏi bỏ chữ sẵn có');
  });

  check('D79b-7 · khối Công việc ở Hồ sơ HV: ghi vai thật của người giữ (BPXL giữ việc không thành "GV bộ môn", Admin không thành "TVV")', () => {
    conn.exec('BEGIN IMMEDIATE');
    try {
      xoaNho();
      const lop = classId('MB FT 101') as number, cn = one('SELECT branch_id AS b FROM classes WHERE id = ?', lop).b as number;
      const GVCN = P.coreTeacher;
      /* Mỗi em một người giữ việc Trao đổi với PH (N223) → hai người thử dùng hai em. */
      const [sid, sid2] = (conn.prepare(`SELECT e.student_id AS s FROM enrollments e JOIN students s ON s.id = e.student_id AND s.status = 'active' WHERE e.class_id = ? AND e.status = 'active' AND e.ended_at IS NULL ORDER BY e.id LIMIT 2`).all(lop) as any[]).map((r) => r.s as number);
      const taoNguoi = (ten: string, vai: string) => {
        const id = Number(chay(`INSERT INTO users (code, email, full_name, status, password_hash, password_salt, created_at) SELECT ?, ?, ?, 'active', password_hash, password_salt, created_at FROM users WHERE id = ?`,
          `79b-${ten}`, `79b-${ten}@thu.vn`, `Người thử ${ten}`, P.mbManager.userId).lastInsertRowid);
        chay(`INSERT INTO user_roles (user_id, role_id, branch_id, status, created_at) SELECT ?, id, ?, 'active', ? FROM roles WHERE key = ?`, id, cn, `${TODAY}T00:00:00Z`, vai);
        return id;
      };
      const viec = (em: number, ai: number) => Number(chay(`INSERT INTO viec_bao_ph (student_id, nhan, han, trang_thai, phu_trach_id, tao_luc) VALUES (?, 'Phối hợp 79b', ?, 'mo', ?, ?)`, em, addDays(TODAY, 2), ai, `${TODAY}T00:00:00Z`).lastInsertRowid);
      const admin = taoNguoi('admin', 'office_admin'), bpxl = taoNguoi('bpxl', 'scheduler');
      const a = viec(sid, admin), b = viec(sid2, bpxl);
      xoaNho();
      const cua = (em: number, id: number) => { const r = studentProfile(perms.loadPrincipal(GVCN.userId), em).dauHoSo.viec; return [...r.cuaBan, ...r.nguoiKhac].find((v: any) => v.viecId === id) as any; };
      const va = cua(sid, a), vb = cua(sid2, b);
      assert(va?.nguoi.id === admin && vb?.nguoi.id === bpxl, 'thiếu việc thử: ' + JSON.stringify([va?.nguoi, vb?.nguoi]));
      assert(va.vaiTang === 'Admin', `Admin giữ: ${va.tang} / ${va.vaiTang}`);
      assert(vb.vaiTang === 'CVXL', `BPXL giữ: ${vb.tang} / ${vb.vaiTang}`);
    } finally { conn.exec('ROLLBACK'); xoaNho(); }
  });
}
