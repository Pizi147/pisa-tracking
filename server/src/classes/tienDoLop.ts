/**
 * TIẾN ĐỘ TRÊN LỚP Ở HỒ SƠ LỚP (S12, mockup `thiet-ke/v37/tien-do-lop.html`, chủ SP 09/12) — cách xem thứ tư của tab Học viên.
 * KHÔNG BẮT BUỘC: không sinh việc, không nhắc, không đếm "chưa ghi", không vào MT / Overall / KPI.
 *  · Ô của LỚP (bảng `tien_do_lop`): mỗi lớp × kỹ năng × tuần một ô chữ; chữ rỗng = xoá. Nhật ký `tien_do_lop.ghi / .xoa` (entity lớp, Lịch sử loai=lop).
 *  · Ô của EM = `bai_tren_lop`, bài của cả lớp = `bai_chung` (Đợt 42d-1: ghi cả lớp một lần ở `ghiTienDo.ts`; đường cũ của hồ sơ HV vẫn dùng).
 * Quyền ghi = `cotCua(…, tach)` (N263: FT W1 · W2 riêng; GV kỹ năng → cột mình; GVCN, Quản lý / Quản trị → mọi cột) — cùng luật với bài của em. Đọc = xem lớp (`attempt.view`).
 */
import { db, tx } from '../db.ts';
import { BAI_LOP_NHAN_XET_TOI_DA, PERMISSIONS, gioVnHm, tuanLich, type KieuBai } from '../../../shared/domain/index.ts';
import { demoToday } from '../demoConfig.ts';
import { addDays, badRequest, chuTuDo, isIsoDate, loi, nowIso } from '../util.ts';
import { require_, type Principal } from '../permissions.ts';
import { writeAudit } from '../platform/audit.ts';
import { mondayOf } from '../platform/week.ts';
import { cotCua, docLop } from './gopYTuan.ts';

/** Dòng `bai_tren_lop` của lớp ở các tuần cho trước (kèm tên người ghi, sửa); `skill` = chỉ một kỹ năng (đường ghi của lưới). */
export const cauBaiLop = (classId: number, tuan: readonly string[], skill?: string) => db().prepare(
  `SELECT b.*, g.full_name AS ghi_ten, s.full_name AS sua_ten FROM bai_tren_lop b LEFT JOIN users g ON g.id = b.ghi_boi LEFT JOIN users s ON s.id = b.sua_boi
    WHERE b.class_id = ? AND b.tuan IN (${tuan.map(() => '?').join(', ')})${skill ? ' AND b.skill = ?' : ''} ORDER BY b.id`,
).all(classId, ...tuan, ...(skill ? [skill] : [])) as any[];
export const cauBaiChung = (classId: number, tuan: string, skill?: string) => db().prepare(
  `SELECT * FROM bai_chung WHERE class_id = ? AND tuan = ?${skill ? ' AND skill = ?' : ''} ORDER BY id`,
).all(classId, tuan, ...(skill ? [skill] : [])) as any[];
export const traBaiLop = (r: any, sua: boolean) => ({
  id: r.id as number, studentId: r.student_id as number, skill: r.skill as string,
  tenBai: (r.ten_bai ?? null) as string | null, diem: (r.diem ?? null) as number | null, thang: (r.thang ?? null) as number | null, band: (r.band ?? null) as number | null,
  baiChungId: (r.bai_chung_id ?? null) as number | null, khongLam: !!r.khong_lam,
  nhanXet: (r.nhan_xet ?? null) as string | null, ghiBoi: (r.ghi_ten ?? null) as string | null, ghiLuc: r.ghi_luc as string,
  suaBoi: (r.sua_ten ?? null) as string | null, suaLuc: (r.sua_luc ?? null) as string | null, sua,
});
export const traBaiChung = (r: any, sua: boolean) => ({
  id: r.id as number, skill: r.skill as string, ten: r.ten as string, kieu: r.kieu as KieuBai, thang: (r.thang ?? null) as number | null, moc: (r.sua_luc ?? r.ghi_luc) as string, sua,
});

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
  /* Đợt 42d-1: đọc kèm tuần trước (chữ nhạt ở dòng đang đứng) trong cùng câu; bài chung thêm đúng một câu. */
  const tuanTruoc = addDays(xem, -7);
  const lopHai = conn.prepare(
    `SELECT t.id, t.skill, t.tuan, t.noi_dung, g.full_name AS ghi_ten, t.ghi_luc, s.full_name AS sua_ten, t.sua_luc FROM tien_do_lop t
       LEFT JOIN users g ON g.id = t.ghi_boi LEFT JOIN users s ON s.id = t.sua_boi WHERE t.class_id = ? AND t.tuan IN (?, ?)`,
  ).all(classId, xem, tuanTruoc) as any[];
  const lop = lopHai.filter((r) => r.tuan === xem).map((r) => ({
    id: r.id as number, skill: r.skill as string, noiDung: r.noi_dung as string, ghiBoi: (r.ghi_ten ?? null) as string | null, ghiLuc: r.ghi_luc as string,
    suaBoi: (r.sua_ten ?? null) as string | null, suaLuc: (r.sua_luc ?? null) as string | null,
  }));
  const truocLop = lopHai.filter((r) => r.tuan === tuanTruoc).map((r) => ({ skill: r.skill as string, noiDung: r.noi_dung as string }));
  const baiHai = cauBaiLop(classId, [xem, tuanTruoc]);
  const bai = baiHai.filter((r) => r.tuan === xem).map((r) => traBaiLop(r, ghi.has(r.skill)));
  const truocBai = baiHai.filter((r) => r.tuan === tuanTruoc).map((r) => traBaiLop(r, false));
  const baiChung = cauBaiChung(classId, xem).map((r) => traBaiChung(r, ghi.has(r.skill)));
  /* Tuần rỗng → tuần gần nhất trước đó có ghi (link nhỏ "Xem W2 DEC" — K5); không đếm, không chữ "chưa có". */
  const gan = lop.length || bai.length || baiChung.length ? null : conn.prepare(
    `SELECT MAX(tuan) AS tuan FROM (SELECT MAX(tuan) AS tuan FROM tien_do_lop WHERE class_id = ?1 AND tuan < ?2
       UNION ALL SELECT MAX(tuan) FROM bai_tren_lop WHERE class_id = ?1 AND tuan < ?2)`,
  ).get(classId, xem) as { tuan: string | null } | undefined;
  return {
    tuan: xem, code: tuanLich(xem, today), truoc: tuanTruoc, truocCode: tuanLich(tuanTruoc, today), sau: xem < nay ? addDays(xem, 7) : null,
    cot, lop, bai, baiChung, truocBai, truocLop,
    ganNhat: gan?.tuan ? { weekStart: gan.tuan, code: tuanLich(gan.tuan, today) } : null,
  };
}

/** Bản của ô lưu trong nhật ký (before) — đủ để Hoàn tác trả lại cả người + giờ. */
type BanO = { noiDung: string; ghiBoi?: number | null; ghiLuc?: string; suaBoi?: number | null; suaLuc?: string | null };

/**
 * PUT /classes/:id/tien-do { skill, tuan, noiDung, moc? } — ghi / sửa ô của lớp; chữ rỗng = xoá. Lưu lại y nguyên = không ghi.
 * N265: `moc` = mốc bản người gửi đang sửa (`suaLuc ?? ghiLuc`, null = ô trống). Ô đã bị đổi sau mốc đó → 409 `{ xungDot, o, nguoi, luc }`, không ghi.
 * Không gửi `moc` = không so. Mốc đọc cùng câu đọc ô sẵn có (0 câu thêm); chỉ khi ô vừa bị XOÁ mới đọc nhật ký tìm người xoá.
 * Người đổi ô chính là mình (hai thẻ) → "Bạn vừa sửa".
 * PR-44b `hoanTac: true` (kèm `moc`): trả ô về đúng bản trước lần ghi gần nhất của CHÍNH người gửi — chữ + người ghi / sửa + giờ (lấy từ nhật ký, không tin web); 1 câu đọc nhật ký.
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
  if (body.hoanTac !== undefined && (body.hoanTac !== true || body.moc === undefined)) throw badRequest('Hoàn tác không hợp lệ.');
  const cu = conn.prepare(
    `SELECT t.id, t.noi_dung, t.ghi_boi, t.ghi_luc, t.sua_boi, t.sua_luc, g.full_name AS ghi_ten, s.full_name AS sua_ten FROM tien_do_lop t
       LEFT JOIN users g ON g.id = t.ghi_boi LEFT JOIN users s ON s.id = t.sua_boi WHERE t.class_id = ? AND t.skill = ? AND t.tuan = ?`,
  ).get(classId, k.skill, tuan) as { id: number; noi_dung: string; ghi_boi: number | null; ghi_luc: string; sua_boi: number | null; sua_luc: string | null; ghi_ten: string | null; sua_ten: string | null } | undefined;
  const nhan = `${tuanLich(tuan, today)} · ${k.nhan}`;
  /* Hoàn tác: bản trước lần ghi gần nhất của chính mình ở ô này (before của nhật ký; null = ô trống). */
  let ban: BanO | null = null;
  if (body.hoanTac) {
    const a = conn.prepare(
      `SELECT before_json FROM audit_logs WHERE entity_type = 'class' AND entity_id = ? AND entity_label = ? AND actor_user_id = ?
        AND action IN ('tien_do_lop.ghi', 'tien_do_lop.xoa') ORDER BY id DESC LIMIT 1`,
    ).get(classId, nhan, p.userId) as { before_json: string | null } | undefined;
    if (!a) throw badRequest('Không còn gì để hoàn tác.');
    ban = a.before_json ? JSON.parse(a.before_json) as BanO : null;
  }
  const noiDung = chuTuDo(body.hoanTac ? ban?.noiDung ?? null : body.noiDung ?? null, 'Tiến độ trên lớp', BAI_LOP_NHAN_XET_TOI_DA, cu?.noi_dung);
  if ((noiDung ?? null) === (cu?.noi_dung ?? null)) return { doi: false };
  if (body.moc !== undefined && (body.moc ?? null) !== (cu ? cu.sua_luc ?? cu.ghi_luc : null)) {
    const xoa = cu ? null : conn.prepare(
      `SELECT a.actor_user_id AS uid, u.full_name AS ten, a.created_at AS luc FROM audit_logs a LEFT JOIN users u ON u.id = a.actor_user_id
        WHERE a.entity_type = 'class' AND a.entity_id = ? AND a.action = 'tien_do_lop.xoa' AND a.entity_label = ? ORDER BY a.id DESC LIMIT 1`,
    ).get(classId, nhan) as { uid: number | null; ten: string | null; luc: string } | undefined;
    const nguoi = cu ? cu.sua_ten ?? cu.ghi_ten : xoa?.ten ?? null;
    const toi = (cu ? cu.sua_boi ?? cu.ghi_boi : xoa?.uid ?? null) === p.userId;
    const lucDoi = cu ? cu.sua_luc ?? cu.ghi_luc : xoa?.luc ?? null;
    const o = cu ? { id: cu.id, skill: k.skill, noiDung: cu.noi_dung, ghiBoi: cu.ghi_ten, ghiLuc: cu.ghi_luc, suaBoi: cu.sua_ten, suaLuc: cu.sua_luc } : null;
    const bao = toi ? (cu ? 'Bạn vừa sửa lúc {luc}' : 'Bạn vừa xoá lúc {luc}') : cu ? '{nguoi} vừa sửa lúc {luc}' : '{nguoi} vừa xoá lúc {luc}';
    throw loi(409, bao, { nguoi: nguoi ?? 'Người khác', luc: gioVnHm(lucDoi) }, { xungDot: true, o, nguoi, luc: lucDoi, moc: cu ? lucDoi : null });
  }
  const luc = nowIso();
  /* Hoàn tác về bản có đủ người + giờ (nhật ký từ PR-44b) → ghi lại y nguyên; nhật ký cũ chỉ có chữ → như một lần sửa. */
  const nguyen = noiDung && ban?.ghiLuc ? ban : null;
  return tx(() => {
    let id = cu?.id ?? null;
    if (!noiDung) conn.prepare('DELETE FROM tien_do_lop WHERE id = ?').run(cu!.id);
    else if (nguyen && cu) conn.prepare('UPDATE tien_do_lop SET noi_dung = ?, ghi_boi = ?, ghi_luc = ?, sua_boi = ?, sua_luc = ? WHERE id = ?')
      .run(noiDung, nguyen.ghiBoi ?? null, nguyen.ghiLuc, nguyen.suaBoi ?? null, nguyen.suaLuc ?? null, cu.id);
    else if (nguyen) id = Number(conn.prepare('INSERT INTO tien_do_lop (class_id, skill, tuan, noi_dung, ghi_boi, ghi_luc, sua_boi, sua_luc) VALUES (?,?,?,?,?,?,?,?)')
      .run(classId, k.skill, tuan, noiDung, nguyen.ghiBoi ?? null, nguyen.ghiLuc, nguyen.suaBoi ?? null, nguyen.suaLuc ?? null).lastInsertRowid);
    else if (cu) conn.prepare('UPDATE tien_do_lop SET noi_dung = ?, sua_boi = ?, sua_luc = ? WHERE id = ?').run(noiDung, p.userId, luc, cu.id);
    else id = Number(conn.prepare('INSERT INTO tien_do_lop (class_id, skill, tuan, noi_dung, ghi_boi, ghi_luc) VALUES (?,?,?,?,?,?)')
      .run(classId, k.skill, tuan, noiDung, p.userId, luc).lastInsertRowid);
    writeAudit({
      actorUserId: p.userId, action: noiDung ? 'tien_do_lop.ghi' : 'tien_do_lop.xoa', entityType: 'class', entityId: classId, entityLabel: nhan,
      before: cu ? { noiDung: cu.noi_dung, ghiBoi: cu.ghi_boi, ghiLuc: cu.ghi_luc, suaBoi: cu.sua_boi, suaLuc: cu.sua_luc } : null, after: noiDung ? { noiDung } : null,
    });
    return noiDung ? { doi: true, id, noiDung, nguoi: p.fullName, luc, moi: !cu } : { doi: true, id: null, noiDung: null };
  });
}
