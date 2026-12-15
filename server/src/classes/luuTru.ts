import { db, theoLo } from '../db.ts';
import { LOP_GAN_NHAT_ORDER } from '../yThuc/access.ts';
import { PERMISSIONS, chuanHoaMaLop, soSanhLopLuuTru, tenRoute, type ProgrammeCode, soTenViet } from '../../../shared/domain/index.ts';
import { boLopCu, can, classScopeSql, hoanTacDuoc, napTruocPhamVi, nhomXuLy, quyenTrangThai, scopeFor, type Principal } from '../permissions.ts';
import { VIEC_CUOI_SQL, type LoaiHoanTac } from '../students/tamDung.ts';

/**
 * KHU LƯU TRỮ (PR-LT, Q16/Q22 — chủ sản phẩm 23/09) — lớp đã kết thúc · học viên đã lưu trữ,
 * ẩn khỏi `/hoc-vien-lop` mặc định nhưng vẫn tra cứu được ở đây, chỉ xem.
 */

export type LopLuuTru = {
  id: number; code: string; ma: ProgrammeCode | null; tenChuongTrinh: string | null;
  chiNhanh: string; gvcn: string | null; soHvTungHoc: number; finishedAt: string | null;
  /** GD-16 (mockup ⑩ L1): chia dải theo chi nhánh. */
  branchId: number;
  /** PR-LUI-b: nút "Mở lại" cuối dòng (Quản lý của lớp / Quản trị — `class.edit`). */
  coTheMoLai: boolean;
  /** Chủ SP 12/11: nhóm Fast Track (true) · Lớp thường (false) — `classes.is_fast_track`. */
  ft: boolean;
};
export type HocVienLuuTru = {
  id: number; studentCode: string; fullName: string; lopCuoi: string | null; chiNhanh: string | null; archivedAt: string;
  /** GD-16 (mockup ⑩ L2): dải lớp cuối (mã lớp là link) trong dải chi nhánh; em chưa học lớp nào → chi nhánh của hồ sơ em. */
  lopCuoiId: number | null; branchId: number | null;
  /** P7 (N11, k5): em Tạm dừng (giữ chỗ lớp, "Tạm dừng · Có thể quay lại") hay Kết thúc học — cả hai ở Lưu trữ. */
  trangThai: 'tam-dung' | 'ket-thuc';
  /** Lộ trình gần nhất ("LT1" · tên lộ trình Khác) — dòng phụ "MB FT 101 · FT LT1 · từ 14/09". */
  loTrinh: string | null;
  /** P7 · N224 ⑥: một nút "Quay lại học" — `quyenTrangThai`, như nhau với em Tạm dừng / Kết thúc học; từng cách (Học tiếp / Lộ trình mới) GET `quay-lai` trả `duoc` + lý do. */
  coTheQuayLai: boolean;
  /** N224 lệch 8: "Tạm dừng / Kết thúc học" ở dòng Lưu trữ (`quyenTrangThai`). */
  coTheDoiTrangThai: boolean;
  /** SUA-NHO-QUYEN → SUA-LUU-TRU (07/11): nút "Sửa thông tin" (trường không đụng lộ trình) cho em đã lưu trữ — cùng cổng `updateStudent` (`student.edit` / `edit_info`). */
  coTheSuaThongTin: boolean;
  /** PR-TK: lộ trình đã đóng GẦN NHẤT của em (có bản chụp) — nút "Tổng kết" mở ngăn của lộ trình này; không có → không nút. */
  cycleIdCuoi: number | null;
  /** N224 ⑦ (bấm nhầm): nút "Hoàn tác" cố định — việc vào Lưu trữ còn đảo được + người xem được hoàn tác (`loaiHoanTac` · `quyenHoanTac`); không → null. */
  hoanTac: LoaiHoanTac | null;
  /** N224 ⑩: hẹn Quay lại học tới tuần (Thứ Hai) — chữ "Hẹn quay lại · W3 DEC" dưới trạng thái; null = không hẹn. Cột của câu đọc sẵn (0 câu thêm). */
  henQuayLai: string | null;
};

/** PR-18 (K4-02): một điều kiện chi nhánh cho danh sách em đã lưu trữ VÀ số "Lưu trữ N ›" (`demLuuTru`) — hai tham số cùng branchId. */
const HV_THEO_CN = `(s.branch_id = ? OR EXISTS (SELECT 1 FROM enrollments e2 JOIN classes c2 ON c2.id = e2.class_id
      WHERE e2.student_id = s.id AND c2.branch_id = ?))`;

/** GET /hoc-vien-lop/luu-tru — cùng phạm vi lớp với `/hoc-vien-lop` chính (ATTEMPT_VIEW); HV theo đúng luật STUDENT_VIEW. */
export function danhSachLuuTru(p: Principal, f: { branchId?: number | null; q?: string | null } = {}): {
  lop: LopLuuTru[]; hocVien: HocVienLuuTru[]; phamVi: { chiNhanh: number | null };
} {
  const conn = db();
  const q = (f.q ?? '').trim();

  // ---------------------------------------------------------------- lớp đã kết thúc
  const scope = scopeFor(p, PERMISSIONS.ATTEMPT_VIEW);
  const cs = classScopeSql(scope);
  const whereLop: string[] = [cs.sql, `c.status = 'finished'`];
  const paramsLop: unknown[] = [...cs.params];
  if (f.branchId) { whereLop.push('c.branch_id = ?'); paramsLop.push(f.branchId); }

  const lopRows = scope.none ? [] : conn
    .prepare(
      `SELECT c.id, c.code, c.branch_id, c.is_fast_track, c.programme_code, pg.name AS programme_name, b.name AS branch_name, c.finished_at,
              (SELECT COUNT(DISTINCT student_id) FROM enrollments WHERE class_id = c.id) AS so_hv_tung_hoc,
              (SELECT u.full_name FROM teacher_assignments ta JOIN users u ON u.id = ta.user_id
                WHERE ta.class_id = c.id AND ta.is_core = 1 AND ta.status = 'active' ORDER BY ta.id LIMIT 1) AS gvcn
         FROM classes c JOIN branches b ON b.id = c.branch_id LEFT JOIN programmes pg ON pg.code = c.programme_code
        WHERE ${whereLop.join(' AND ')} ORDER BY c.id`,
    )
    .all(...paramsLop) as any[];
  /* T2: tìm theo mã chuẩn hoá (nhận `MB-FT 101`, `ft101`). Chủ SP 12/11: Fast Track → Lớp thường, trong nhóm số lớp lớn nhất đứng đầu (`soSanhLopLuuTru`). */
  const qMa = chuanHoaMaLop(q);
  const lop: LopLuuTru[] = lopRows
    .filter((r) => !q || (!!qMa && chuanHoaMaLop(r.code).includes(qMa)))
    .sort((a, b) => soSanhLopLuuTru(sapLop(a), sapLop(b)) || a.id - b.id)
    .map((r) => ({
    id: r.id, code: r.code, ma: (r.programme_code ?? null) as ProgrammeCode | null, tenChuongTrinh: r.programme_name ?? null,
    chiNhanh: r.branch_name, branchId: r.branch_id, gvcn: r.gvcn ?? null, soHvTungHoc: r.so_hv_tung_hoc, finishedAt: r.finished_at ?? null,
    coTheMoLai: can(p, PERMISSIONS.CLASS_EDIT, { classId: r.id }),
    ft: !!r.is_fast_track,
  }));

  // ---------------------------------------------------------------- học viên đã lưu trữ
  const whereHv: string[] = [`s.archived_at IS NOT NULL`];
  const paramsHv: unknown[] = [];
  if (f.branchId) { whereHv.push(HV_THEO_CN); paramsHv.push(f.branchId, f.branchId); }
  if (q) {
    whereHv.push('(s.full_name LIKE ? OR s.normalized_name LIKE ? OR s.student_code LIKE ?)');
    paramsHv.push(`%${q}%`, `%${q.toLowerCase()}%`, `%${q.toUpperCase()}%`);
  }
  const archived = conn
    .prepare(`SELECT s.id, s.student_code, s.full_name, s.archived_at, s.status, s.branch_id, s.hen_quay_lai_tuan, (SELECT b.name FROM branches b WHERE b.id = s.branch_id) AS branch_name,
       (SELECT cy.route FROM learning_cycles cy WHERE cy.student_id = s.id ORDER BY cy.seq DESC LIMIT 1) AS route,
       (SELECT cy.route_ten FROM learning_cycles cy WHERE cy.student_id = s.id ORDER BY cy.seq DESC LIMIT 1) AS route_ten,
       ${VIEC_CUOI_SQL('s.id')} AS viec_tt_cuoi
       FROM students s WHERE ${whereHv.join(' AND ')} ORDER BY s.archived_at DESC`)
    .all(...paramsHv) as any[];

  let hocVien: HocVienLuuTru[] = [];
  if (archived.length) {
    const ids = archived.map((s) => s.id as number);
    // Lớp cuối (ghi danh mới nhất) của từng em — chỉ để HIỂN THỊ, không dùng để tính phạm vi. P7: theo lô (Turso ≤ 900 tham số — em Tạm dừng cũng vào Lưu trữ).
    const enrRows: any[] = [];
    theoLo(ids, (lo, ph) => {
      enrRows.push(...conn.prepare(
        `SELECT e.student_id, c.id AS class_id, c.code AS class_code, c.branch_id, c.is_fast_track, c.status AS class_status, b.name AS branch_name, e.started_at, e.id
           FROM enrollments e JOIN classes c ON c.id = e.class_id JOIN branches b ON b.id = c.branch_id
          WHERE e.student_id IN (${ph}) ORDER BY e.student_id, ${LOP_GAN_NHAT_ORDER}`,   // N219 A3 (N214): cùng thứ tự `lopGanNhat`
      ).all(...lo) as any[]);
    });
    const lopCuoiCua = new Map<number, { id: number; code: string; branchName: string; branch_id: number; is_fast_track: number; dong: boolean }>();
    const lopCuaGhiDanh = new Map<number, number>(enrRows.map((r) => [r.id as number, r.class_id as number]));   // N224 ⑦: lớp mà lần Kết thúc đóng (`quyenHoanTac`)
    for (const r of enrRows) if (!lopCuoiCua.has(r.student_id)) lopCuoiCua.set(r.student_id, { id: r.class_id, code: r.class_code, branchName: r.branch_name, branch_id: r.branch_id, is_fast_track: r.is_fast_track, dong: r.class_status === 'finished' });

    /*
     * PHẠM VI ĐÚNG LUẬT `can(STUDENT_VIEW, {studentId})` (không viết lại `grantCovers` — nạp trước
     * chi nhánh/lớp của cả lô bằng `napTruocPhamVi` rồi gọi thẳng `can()`, để trong một request GET
     * (`chayTrongRequest`, PR-TD) đây vẫn là công đã nạp một lần, không N+1 dù gọi theo từng em).
     */
    const cycleCuoi = new Map<number, number>();
    theoLo(ids, (lo, ph2) => {
      for (const r of conn.prepare(`SELECT student_id, cycle_id FROM ban_chup_lo_trinh WHERE student_id IN (${ph2}) ORDER BY id`).all(...lo) as any[]) cycleCuoi.set(r.student_id, r.cycle_id);
    });
    napTruocPhamVi(ids);
    /* Chủ SP 12/11: theo lớp học cuối (cùng thứ tự bảng lớp), trong lớp theo tên; em chưa từng học lớp nào cuối cùng. Khoá id để thứ tự ổn định. */
    const lopA = (s: any) => { const l = lopCuoiCua.get(s.id); return l ? sapLop(l) : null; };
    hocVien = archived
      .filter((s) => can(boLopCu(p), PERMISSIONS.STUDENT_VIEW, { studentId: s.id }))   // N48: lớp cũ không vào danh sách Lưu trữ
      .sort((a, b) => {
        const x = lopA(a); const y = lopA(b);
        return (x && y ? soSanhLopLuuTru(x, y) : Number(!x) - Number(!y)) || soTenViet(a.full_name, b.full_name) || a.id - b.id;
      })
      .map((s) => ({
        id: s.id, studentCode: s.student_code, fullName: s.full_name,
        lopCuoi: lopCuoiCua.get(s.id)?.code ?? null, lopCuoiId: lopCuoiCua.get(s.id)?.id ?? null,
        chiNhanh: lopCuoiCua.get(s.id)?.branchName ?? s.branch_name ?? null, branchId: lopCuoiCua.get(s.id)?.branch_id ?? s.branch_id ?? null,
        archivedAt: s.archived_at,
        trangThai: s.status === 'inactive' ? 'tam-dung' as const : 'ket-thuc' as const,
        henQuayLai: (s.hen_quay_lai_tuan ?? null) as string | null,
        loTrinh: tenRoute(s),
        /* N224 ⑥: như nhau với em TD / KT (cùng cờ hồ sơ). ④: lớp cũ đã kết thúc (hoặc chưa có lớp) → phải chọn lớp — chỉ nhóm xử lý; GV không thấy nút. */
        coTheQuayLai: quyenTrangThai(p, s.id) && (lopCuoiCua.get(s.id)?.dong === false || nhomXuLy(p, s.id)),
        /* N224 lệch 8: "Tạm dừng / Kết thúc học" (Tạm dừng → Kết thúc · Kết thúc → Tạm dừng) như ⋯ hồ sơ — `setStudentStatus` kiểm `quyenTrangThai`. */
        coTheDoiTrangThai: quyenTrangThai(p, s.id),
        /* Chủ SP 30/10 (#729): GVCN ở Lưu trữ vẫn có nút (ẩn Liên hệ — QUYEN-LIEN-HE máy chủ chặn GV). SUA-LUU-TRU (07/11): cả em Kết thúc học — cùng cổng
           `updateStudent` (`student.edit` / `edit_info`, phạm vi như máy chủ: GV theo lớp của em — N224 lệch 11 giữ luật). */
        coTheSuaThongTin: can(p, PERMISSIONS.STUDENT_EDIT, { studentId: s.id }) || can(p, PERMISSIONS.STUDENT_EDIT_INFO, { studentId: s.id }),
        cycleIdCuoi: cycleCuoi.get(s.id) ?? null,
        hoanTac: hoanTacDuoc(p, s, (id) => lopCuaGhiDanh.get(id)),
      }));
  }

  return { lop, hocVien, phamVi: { chiNhanh: f.branchId ?? null } };
}

const sapLop = (r: { code: string; branch_id: number; is_fast_track: number }) => ({ code: r.code, branchId: r.branch_id, ft: !!r.is_fast_track });

/**
 * N201: chỉ hai số đếm của menu ⋯ Học viên & Lớp — CÙNG phạm vi `danhSachLuuTru(p, {})` (phép kiểm PR-LT (9) so hai đường), không đọc phần hiển thị
 * (cột lớp, ghi danh, bản chụp lộ trình): lớp một dòng đếm thay mọi lớp đã kết thúc, em chỉ đọc id rồi lọc theo `can`.
 */
export function demLuuTru(p: Principal, branchId: number | null = null): { lop: number; hv: number } {
  const conn = db();
  const scope = scopeFor(p, PERMISSIONS.ATTEMPT_VIEW);
  const cs = classScopeSql(scope);
  /* PR-18 (K4-02): cùng chi nhánh trang đích nhận qua `?cn=` — trước đếm mọi chi nhánh trong phạm vi (Head 3 CN: 112 so với 82 ở Lưu trữ Monbay). */
  const cn = branchId ? { lop: ' AND c.branch_id = ?', hv: ` AND ${HV_THEO_CN}`, ts: [branchId], tsHv: [branchId, branchId] } : { lop: '', hv: '', ts: [], tsHv: [] };
  const lop = scope.none ? 0 : (conn.prepare(`SELECT COUNT(*) AS n FROM classes c JOIN branches b ON b.id = c.branch_id
      WHERE ${cs.sql} AND c.status = 'finished'${cn.lop}`).get(...cs.params, ...cn.ts) as { n: number }).n;
  const ids = (conn.prepare(`SELECT id FROM students s WHERE s.archived_at IS NOT NULL${cn.hv}`).all(...cn.tsHv) as { id: number }[]).map((r) => r.id);
  if (!ids.length) return { lop, hv: 0 };
  napTruocPhamVi(ids);
  return { lop, hv: ids.filter((id) => can(boLopCu(p), PERMISSIONS.STUDENT_VIEW, { studentId: id })).length };
}
