/**
 * TIẾN ĐỘ TRÊN LỚP Ở HỒ SƠ LỚP (S12, mockup `thiet-ke/v37/tien-do-lop.html`, chủ SP 09/12) — cách xem thứ tư của tab Học viên.
 * KHÔNG BẮT BUỘC: không sinh việc, không nhắc, không đếm "chưa ghi", không vào MT / Overall / KPI.
 *  · Ô của LỚP (bảng `tien_do_lop`): mỗi lớp × kỹ năng × tuần một ô chữ; chữ rỗng = xoá. Nhật ký `tien_do_lop.ghi / .xoa` (entity lớp, Lịch sử loai=lop).
 *  · Ô của EM = `bai_tren_lop` (đường cũ của hồ sơ HV, không đổi).
 * Quyền ghi = `cotCua(…, tach)` (N263: FT W1 · W2 riêng; GV kỹ năng → cột mình; GVCN, Quản lý / Quản trị → mọi cột) — cùng luật với bài của em. Đọc = xem lớp (`attempt.view`).
 */
import { db, tx } from '../db.ts';
import { BAI_LOP_NHAN_XET_TOI_DA, PERMISSIONS, gioVnHm, tuanLich } from '../../../shared/domain/index.ts';
import { demoToday } from '../demoConfig.ts';
import { addDays, badRequest, chuTuDo, isIsoDate, loi, nowIso } from '../util.ts';
import { require_, type Principal } from '../permissions.ts';
import { writeAudit } from '../platform/audit.ts';
import { mondayOf } from '../platform/week.ts';
import { cotCua, docLop } from './gopYTuan.ts';

/** GET /classes/:id/tien-do?tuan=YYYY-MM-DD — một tuần (mặc định / tương lai → tuần này): cột, ô lớp, bài của các em, tuần gần nhất có ghi khi tuần rỗng. */
export function tienDoLop(p: Principal, classId: number, tuan?: string | null) {
  require_(p, PERMISSIONS.ATTEMPT_VIEW, { classId }, 'Lớp này nằm ngoài phạm vi bạn được xem.');
  const c = docLop(classId);
  const today = demoToday();
  const nay = mondayOf(today);
  const xem = isIsoDate(tuan) && mondayOf(tuan) < nay ? mondayOf(tuan) : nay;
  const cot = cotCua(p, c, today, true);
  const ghi = new Set(cot.filter((k) => k.ghiDuoc).map((k) => k.skill));
  const conn = db();
  const lop = (conn.prepare(
    `SELECT t.id, t.skill, t.noi_dung, g.full_name AS ghi_ten, t.ghi_luc, s.full_name AS sua_ten, t.sua_luc FROM tien_do_lop t
       LEFT JOIN users g ON g.id = t.ghi_boi LEFT JOIN users s ON s.id = t.sua_boi WHERE t.class_id = ? AND t.tuan = ?`,
  ).all(classId, xem) as any[]).map((r) => ({
    id: r.id as number, skill: r.skill as string, noiDung: r.noi_dung as string, ghiBoi: (r.ghi_ten ?? null) as string | null, ghiLuc: r.ghi_luc as string,
    suaBoi: (r.sua_ten ?? null) as string | null, suaLuc: (r.sua_luc ?? null) as string | null,
  }));
  const bai = (conn.prepare(
    `SELECT b.id, b.student_id, b.skill, b.ten_bai, b.diem, b.thang, b.band, b.nhan_xet, g.full_name AS ghi_ten, b.ghi_luc, s.full_name AS sua_ten, b.sua_luc
       FROM bai_tren_lop b LEFT JOIN users g ON g.id = b.ghi_boi LEFT JOIN users s ON s.id = b.sua_boi
      WHERE b.class_id = ? AND b.tuan = ? ORDER BY b.id`,
  ).all(classId, xem) as any[]).map((r) => ({
    id: r.id as number, studentId: r.student_id as number, skill: r.skill as string,
    tenBai: (r.ten_bai ?? null) as string | null, diem: (r.diem ?? null) as number | null, thang: (r.thang ?? null) as number | null, band: (r.band ?? null) as number | null,
    nhanXet: (r.nhan_xet ?? null) as string | null, ghiBoi: (r.ghi_ten ?? null) as string | null, ghiLuc: r.ghi_luc as string,
    suaBoi: (r.sua_ten ?? null) as string | null, suaLuc: (r.sua_luc ?? null) as string | null, sua: ghi.has(r.skill),
  }));
  /* Tuần rỗng → tuần gần nhất trước đó có ghi (link nhỏ "Xem W2 DEC" — K5); không đếm, không chữ "chưa có". */
  const gan = lop.length || bai.length ? null : conn.prepare(
    `SELECT MAX(tuan) AS tuan FROM (SELECT MAX(tuan) AS tuan FROM tien_do_lop WHERE class_id = ?1 AND tuan < ?2
       UNION ALL SELECT MAX(tuan) FROM bai_tren_lop WHERE class_id = ?1 AND tuan < ?2)`,
  ).get(classId, xem) as { tuan: string | null } | undefined;
  return {
    tuan: xem, code: tuanLich(xem, today), truoc: addDays(xem, -7), sau: xem < nay ? addDays(xem, 7) : null,
    cot, lop, bai,
    ganNhat: gan?.tuan ? { weekStart: gan.tuan, code: tuanLich(gan.tuan, today) } : null,
  };
}

/**
 * PUT /classes/:id/tien-do { skill, tuan, noiDung, moc? } — ghi / sửa ô của lớp; chữ rỗng = xoá. Lưu lại y nguyên = không ghi.
 * N265: `moc` = mốc bản người gửi đang sửa (`suaLuc ?? ghiLuc`, null = ô trống). Ô đã bị đổi sau mốc đó → 409 `{ xungDot, o, nguoi, luc }`, không ghi.
 * Không gửi `moc` (Hoàn tác) = không so. Mốc đọc cùng câu đọc ô sẵn có (0 câu thêm); chỉ khi ô vừa bị XOÁ mới đọc nhật ký tìm người xoá.
 */
export function ghiTienDoLop(p: Principal, classId: number, body: Record<string, unknown>) {
  const today = demoToday();
  const c = docLop(classId);
  require_(p, PERMISSIONS.ATTEMPT_VIEW, { classId }, 'Lớp này nằm ngoài phạm vi bạn được xem.');   // PR-27 A8: phạm vi trước đầu vào (cùng cổng đọc)
  if (!isIsoDate(body.tuan)) throw badRequest('Tuần không hợp lệ.');
  const tuan = mondayOf(body.tuan);
  if (tuan > mondayOf(today)) throw badRequest('Chưa tới tuần này — chỉ ghi từ tuần này trở về trước.');
  if (typeof body.skill !== 'string') throw badRequest('Thiếu kỹ năng.');
  const k = cotCua(p, c, today, true).find((x) => x.skill === body.skill);
  if (!k) throw badRequest('Kỹ năng không thuộc lớp này.');
  if (!k.ghiDuoc) throw loi(403, 'Bạn không ghi được tiến độ {nhan} của lớp {code} — chỉ GV dạy {nhan2}, GVCN hoặc Head.', { nhan: k.nhan, code: c.code, nhan2: k.nhan });
  const conn = db();
  if (body.moc !== undefined && body.moc !== null && typeof body.moc !== 'string') throw badRequest('Mốc bản sửa không hợp lệ.');
  const cu = conn.prepare(
    `SELECT t.id, t.noi_dung, t.ghi_luc, t.sua_luc, g.full_name AS ghi_ten, s.full_name AS sua_ten FROM tien_do_lop t
       LEFT JOIN users g ON g.id = t.ghi_boi LEFT JOIN users s ON s.id = t.sua_boi WHERE t.class_id = ? AND t.skill = ? AND t.tuan = ?`,
  ).get(classId, k.skill, tuan) as { id: number; noi_dung: string; ghi_luc: string; sua_luc: string | null; ghi_ten: string | null; sua_ten: string | null } | undefined;
  const noiDung = chuTuDo(body.noiDung ?? null, 'Tiến độ trên lớp', BAI_LOP_NHAN_XET_TOI_DA, cu?.noi_dung);
  if ((noiDung ?? null) === (cu?.noi_dung ?? null)) return { doi: false };
  const nhan = `${tuanLich(tuan, today)} · ${k.nhan}`;
  if (body.moc !== undefined && (body.moc ?? null) !== (cu ? cu.sua_luc ?? cu.ghi_luc : null)) {
    const xoa = cu ? null : conn.prepare(
      `SELECT u.full_name AS ten, a.created_at AS luc FROM audit_logs a LEFT JOIN users u ON u.id = a.actor_user_id
        WHERE a.entity_type = 'class' AND a.entity_id = ? AND a.action = 'tien_do_lop.xoa' AND a.entity_label = ? ORDER BY a.id DESC LIMIT 1`,
    ).get(classId, nhan) as { ten: string | null; luc: string } | undefined;
    const nguoi = cu ? cu.sua_ten ?? cu.ghi_ten : xoa?.ten ?? null;
    const lucDoi = cu ? cu.sua_luc ?? cu.ghi_luc : xoa?.luc ?? null;
    const o = cu ? { id: cu.id, skill: k.skill, noiDung: cu.noi_dung, ghiBoi: cu.ghi_ten, ghiLuc: cu.ghi_luc, suaBoi: cu.sua_ten, suaLuc: cu.sua_luc } : null;
    throw loi(409, cu ? '{nguoi} vừa sửa lúc {luc}' : '{nguoi} vừa xoá lúc {luc}',
      { nguoi: nguoi ?? 'Người khác', luc: gioVnHm(lucDoi) }, { xungDot: true, o, nguoi, luc: lucDoi, moc: cu ? lucDoi : null });
  }
  const luc = nowIso();
  return tx(() => {
    let id = cu?.id ?? null;
    if (!noiDung) conn.prepare('DELETE FROM tien_do_lop WHERE id = ?').run(cu!.id);
    else if (cu) conn.prepare('UPDATE tien_do_lop SET noi_dung = ?, sua_boi = ?, sua_luc = ? WHERE id = ?').run(noiDung, p.userId, luc, cu.id);
    else id = Number(conn.prepare('INSERT INTO tien_do_lop (class_id, skill, tuan, noi_dung, ghi_boi, ghi_luc) VALUES (?,?,?,?,?,?)')
      .run(classId, k.skill, tuan, noiDung, p.userId, luc).lastInsertRowid);
    writeAudit({
      actorUserId: p.userId, action: noiDung ? 'tien_do_lop.ghi' : 'tien_do_lop.xoa', entityType: 'class', entityId: classId, entityLabel: nhan,
      before: cu ? { noiDung: cu.noi_dung } : null, after: noiDung ? { noiDung } : null,
    });
    return noiDung ? { doi: true, id, noiDung, nguoi: p.fullName, luc, moi: !cu } : { doi: true, id: null, noiDung: null };
  });
}
