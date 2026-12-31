/**
 * BÀI TRÊN LỚP (SV-BAI-LOP, V5 C11 / T18) — hồ sơ HV ghi Tiến độ trên lớp. SV-BAI-LOP-2 (M5, mockup `thiet-ke/v7/ho-so-hv.html` form Ghi tiến độ):
 * KHÔNG bắt buộc nhận xét (chủ SP 27/10: "chỉ cần điểm thôi") — cần ít nhất một trong: nhận xét · điểm / thang của bài (7 / 10) · band (0–9, bước 0.5);
 * tên bài tuỳ chọn.
 * Tuỳ chọn: không sinh việc, không nhắc, KHÔNG vào bảng điểm MT, Overall, chỉ số hay KPI (bảng riêng `bai_tren_lop`).
 *
 * QUYỀN (máy chủ, mỗi lần ghi / sửa / xoá): cùng cột với Góp ý tuần (`cotCua`) — GV dạy kỹ năng ở lớp → kỹ năng đó (N263: FT ghi W1 / W2 riêng, GV Writing chung cả hai); GVCN → mọi kỹ năng;
 * Quản lý / Quản trị (`class.edit` của lớp) → mọi kỹ năng. Đọc = quyền xem hồ sơ HV (`student.view`). Lịch sử: `audit_logs` bai_tren_lop.*.
 */
import { db, tx } from '../db.ts';
import { BAI_LOP_NHAN_XET_TOI_DA, BAI_LOP_TEN_TOI_DA, BAI_LOP_THANG_TOI_DA, PERMISSIONS, THANG_BAND_TRONG, kieuBai, kiemBand, tuanLich } from '../../../shared/domain/index.ts';
import { demoToday } from '../demoConfig.ts';
import { badRequest, chuTuDo, isIsoDate, notFound, nowIso, toInt, loi } from '../util.ts';
import { napTruocPhamVi, require_, type Principal } from '../permissions.ts';
import { writeAudit } from '../platform/audit.ts';
import { mondayOf } from '../platform/week.ts';
import { cotCua, docLop, gvCuaLopGopY } from '../classes/gopYTuan.ts';

type Dong = { id: number; student_id: number; class_id: number; skill: string; ten_bai: string | null; diem: number | null; thang: number | null; band: number | null; tuan: string; nhan_xet: string | null; bai_chung_id: number | null; khong_lam: number };

const coLop = (sid: number, classId: number) =>
  !!db().prepare('SELECT 1 AS c FROM enrollments WHERE student_id = ? AND class_id = ? LIMIT 1').get(sid, classId);

/** Kỹ năng người xem ghi được ở lớp (rỗng = chỉ đọc). */
function kyNangGhi(p: Principal, classId: number, today: string) {
  const c = docLop(classId);
  return { c, cot: cotCua(p, c, today, true) };
}

const lopCuaEm = (sid: number): number[] => (db().prepare('SELECT DISTINCT class_id FROM enrollments WHERE student_id = ? ORDER BY class_id').all(sid) as { class_id: number }[])
    .map((r) => r.class_id);
/** K5-L16: lớp HV đã rời → tuần cuối (thứ Hai) còn ghi được cho lớp đó. Lớp còn học, Tạm dừng thì không có trong bảng. */
const tuanCuoiLopCu = (sid: number): Map<number, string> => new Map((db().prepare(`SELECT class_id, substr(MAX(ended_at), 1, 10) AS roi FROM enrollments WHERE student_id = ?
    GROUP BY class_id HAVING SUM(status IN ('active', 'paused')) = 0 AND MAX(ended_at) IS NOT NULL`).all(sid) as { class_id: number; roi: string }[]).map((r) => [r.class_id, mondayOf(r.roi)]));
/** Tuần sau khi HV rời lớp: không ghi thêm được. Hoàn tác của chính người vừa xoá / sửa dòng ở tuần đó thì vẫn trả về được (nhật ký có bản cũ). */
function kiemTuanLopCu(p: Principal, sid: number, c: { id: number; code: string }, tuan: string, today: string) {
  const cuoi = tuanCuoiLopCu(sid).get(c.id);
  if (!cuoi || tuan <= cuoi) return;
  if (db().prepare(`SELECT 1 FROM audit_logs WHERE entity_type = 'student' AND action IN ('bai_tren_lop.xoa', 'bai_tren_lop.sua') AND entity_id = ? AND actor_user_id = ? AND json_extract(before_json, '$.tuan') = ? LIMIT 1`).get(sid, p.userId, tuan)) return;
  throw loi(400, 'HV rời lớp {lop} từ {tuan}, chỉ ghi được tới tuần đó.', { lop: c.code, tuan: tuanLich(cuoi, today) });
}
const cauBai = (sid: number) => (db().prepare(
    `SELECT b.*, c.code AS lop, g.full_name AS ghi_ten, s.full_name AS sua_ten FROM bai_tren_lop b JOIN classes c ON c.id = b.class_id
       LEFT JOIN users g ON g.id = b.ghi_boi LEFT JOIN users s ON s.id = b.sua_boi
      WHERE b.student_id = ? ORDER BY b.tuan DESC, b.id DESC`,
  ).all(sid) as any[]);
const cauGopY = (sid: number) => (db().prepare(
    `SELECT g.id, g.class_id, c.code AS lop, g.skill, g.noi_dung, rp.week_start, u.full_name AS ghi_ten, g.ghi_luc
       FROM gop_y_tuan g JOIN classes c ON c.id = g.class_id JOIN report_periods rp ON rp.id = g.period_id LEFT JOIN users u ON u.id = g.ghi_boi
      WHERE g.student_id = ? ORDER BY rp.week_start DESC, g.id DESC`,
  ).all(sid) as any[]);
const cauLopGhi = (lopIds: readonly number[]) => (db().prepare(
    `SELECT t.id, t.class_id, c.code AS lop, t.skill, t.tuan, t.noi_dung, COALESCE(s.full_name, g.full_name) AS nguoi FROM tien_do_lop t JOIN classes c ON c.id = t.class_id
       LEFT JOIN users g ON g.id = t.ghi_boi LEFT JOIN users s ON s.id = t.sua_boi
      WHERE t.class_id IN (${lopIds.map(() => '?').join(',')}) ORDER BY t.tuan DESC, t.id DESC`,
  ).all(...lopIds) as any[]);
/** Quyền xem HV (403) — cũng là cổng `docTruocSauCong` của `GET /students/:id/bai-tren-lop`. */
export function cuaBaiTrenLop(p: Principal, studentId: number): void {
  napTruocPhamVi([studentId]);
  require_(p, PERMISSIONS.STUDENT_VIEW, { studentId }, 'Học viên này nằm ngoài phạm vi bạn được xem.');
}
/** Đợt 28b (`docTruocSauCong`): câu đọc của `dsBaiTrenLop` không chờ nhau, khai sau khi qua `cuaBaiTrenLop`. ponytail: bốn lớp đầu của HV, lớp thứ năm trở đi đọc lẻ như cũ. */
export function docBaiTrenLop(p: Principal, sid: number): (() => unknown)[] {
  const today = demoToday();
  return [() => dsBaiTrenLop(p, sid), () => cauBai(sid), () => cauGopY(sid), () => tuanCuoiLopCu(sid), () => { const l = lopCuaEm(sid); if (l.length) cauLopGhi(l); },
    ...[0, 1, 2, 3].flatMap((i) => [() => { const l = lopCuaEm(sid)[i]; if (l) docLop(l); }, () => { const l = lopCuaEm(sid)[i]; if (l) gvCuaLopGopY(l, today); }])];
}

/** GET /students/:id/bai-tren-lop — mọi bài của em (mới trước) + góp ý tuần cũ `gopY` (chỉ đọc) + ô của lớp `lopGhi` (chỉ đọc, S12) + lớp của em và kỹ năng người xem ghi được. */
export function dsBaiTrenLop(p: Principal, studentId: number) {
  cuaBaiTrenLop(p, studentId);
  const today = demoToday();
  const lopIds = lopCuaEm(studentId);
  const cuoi = tuanCuoiLopCu(studentId);
  const lop = lopIds.map((id) => {
    const { c, cot } = kyNangGhi(p, id, today);
    return { classId: id, code: c.code, ...(cuoi.has(id) ? { denTuan: cuoi.get(id)! } : {}), kyNang: cot.filter((k) => k.ghiDuoc).map((k) => k.skill), nhan: Object.fromEntries(cot.map((k) => [k.skill, k.nhan])) };
  });
  const ghi = new Map(lop.map((l) => [l.classId, new Set(l.kyNang)]));
  const bai = cauBai(studentId).map((r) => ({
    id: r.id as number, classId: r.class_id as number, lop: r.lop as string, skill: r.skill as string,
    tenBai: (r.ten_bai ?? null) as string | null, diem: (r.diem ?? null) as number | null, thang: (r.thang ?? null) as number | null, band: (r.band ?? null) as number | null,
    tuan: r.tuan as string, tuanMa: tuanLich(r.tuan, today), nhanXet: (r.nhan_xet ?? null) as string | null,
    khongLam: !!r.khong_lam, baiChungId: (r.bai_chung_id ?? null) as number | null,
    ghiBoi: (r.ghi_ten ?? null) as string | null, ghiLuc: r.ghi_luc as string, suaBoi: (r.sua_ten ?? null) as string | null, suaLuc: (r.sua_luc ?? null) as string | null,
    sua: ghi.get(r.class_id)?.has(r.skill) ?? false,
  }));
  /* SV-BAI-LOP-2: góp ý tuần cũ (chỉ đọc từ 27/10) của em ở mọi lớp — cột trái Tiến độ trên lớp hiện cùng, có mã lớp lúc ghi. */
  const gopY = cauGopY(studentId).map((r) => ({
    id: r.id as number, classId: r.class_id as number, lop: r.lop as string, skill: r.skill as string, noiDung: r.noi_dung as string,
    tuan: r.week_start as string, tuanMa: tuanLich(r.week_start, today), ghiBoi: (r.ghi_ten ?? null) as string | null, ghiLuc: r.ghi_luc as string,
  }));
  /* S12: ô Tiến độ trên lớp của LỚP (các lớp em học) — dòng "Cả lớp ›" chỉ đọc ở khối Tiến độ; sửa ở hồ sơ lớp. Một câu. */
  const lopGhi = lopIds.length ? cauLopGhi(lopIds).map((r) => ({
    id: r.id as number, classId: r.class_id as number, lop: r.lop as string, skill: r.skill as string, tuan: r.tuan as string, tuanMa: tuanLich(r.tuan, today),
    noiDung: r.noi_dung as string, nguoi: (r.nguoi ?? null) as string | null,
  })) : [];
  return { bai, gopY, lopGhi, lop: lop.map(({ nhan: _n, ...l }) => l) };
}

/** Đọc + kiểm thân yêu cầu (dùng cho thêm và sửa). Kết quả tuỳ chọn: điểm / thang của bài (không quy đổi band) HOẶC band; cần ít nhất một trong nhận xét / x/y / band / tên bài.
 * Đợt 42d-1: bài chỉ có tên = đã làm; `khongLam` = HV không làm. Hai loại này (và bài chưa chấm) không có điểm, `thang` giữ cách chấm (`kieuBai`). */
function docThan(body: Record<string, unknown>, today: string) {
  const tenBai = chuTuDo(body.tenBai ?? null, 'Tên bài', BAI_LOP_TEN_TOI_DA);
  const so = (v: unknown, ten: string) => {
    if (v === undefined || v === null) return null;
    if (typeof v !== 'number' || !Number.isFinite(v)) throw loi(400, '{ten} phải là số.', { ten });
    return v;
  };
  const diem = so(body.diem, 'Điểm');
  const thang = so(body.thang, 'Thang điểm');
  const band = so(body.band, 'Band');
  const khongLam = body.khongLam === true;
  if (khongLam && (diem !== null || band !== null)) throw badRequest('HV không làm bài thì không có điểm.');
  const chuaCham = diem === null && band === null && thang !== null && !!tenBai && thang >= THANG_BAND_TRONG && thang <= BAI_LOP_THANG_TOI_DA;
  if ((diem === null) !== (thang === null) && !chuaCham) throw badRequest('Điểm và thang điểm phải nhập cùng nhau.');
  if (diem !== null && thang !== null) {
    if (band !== null) throw badRequest('Chọn một kiểu kết quả: điểm / thang hoặc band.');
    if (thang <= 0 || thang > BAI_LOP_THANG_TOI_DA) throw loi(400, 'Thang điểm phải lớn hơn 0 và không quá {BAI_LOP_THANG_TOI_DA}.', { BAI_LOP_THANG_TOI_DA });
    if (diem < 0 || diem > thang) throw loi(400, 'Điểm phải từ 0 tới {thang}.', { thang });
  }
  if (band !== null) { const sai = kiemBand(band); if (sai) throw badRequest(sai); }
  if (!isIsoDate(body.tuan)) throw badRequest('Tuần không hợp lệ.');
  const tuan = mondayOf(body.tuan);
  if (tuan > mondayOf(today)) throw badRequest('Chưa tới tuần này — chỉ ghi bài từ tuần này trở về trước.');
  const nhanXet = chuTuDo(body.nhanXet ?? null, 'Nhận xét', BAI_LOP_NHAN_XET_TOI_DA);
  if (!nhanXet && !tenBai && diem === null && band === null) throw badRequest('Nhập nhận xét, tên bài hoặc kết quả (điểm / thang hoặc band).');
  if (typeof body.skill !== 'string') throw badRequest('Thiếu kỹ năng.');
  return { skill: body.skill, tenBai, diem, thang, band, tuan, nhanXet, ...(khongLam ? { khongLam: true } : {}) };
}
type Than = Omit<ReturnType<typeof docThan>, 'khongLam'> & { khongLam?: boolean };
/** Hoàn tác trả dòng về bài chung cũ (`body.baiChungId`): chỉ khi bài đó còn đúng tên, cách chấm, thang và HV chưa có dòng khác ở bài đó; không thì là bài riêng. */
function ganLai(id: unknown, classId: number, studentId: number, t: Than): number | null {
  if (typeof id !== 'number') return null;
  const kieu = kieuBai(t);
  return (db().prepare(`SELECT c.id FROM bai_chung c WHERE c.id = ? AND c.class_id = ? AND c.skill = ? AND c.tuan = ? AND c.ten IS ? AND c.kieu = ? AND (c.kieu <> 'diem' OR c.thang = ?)
      AND NOT EXISTS (SELECT 1 FROM bai_tren_lop b WHERE b.bai_chung_id = c.id AND b.student_id = ?)`).get(id, classId, t.skill, t.tuan, t.tenBai, kieu, t.thang, studentId) as { id: number } | undefined)?.id ?? null;
}

/** Kỹ năng phải là cột của lớp; người ghi phải được ghi kỹ năng đó. */
function kiemGhi(p: Principal, classId: number, skill: string, today: string) {
  const { c, cot } = kyNangGhi(p, classId, today);
  const k = cot.find((x) => x.skill === skill);
  if (!k) throw badRequest('Kỹ năng không thuộc lớp này.');
  if (!k.ghiDuoc) throw loi(403, 'Bạn không ghi được bài {nhan} của lớp {code} — chỉ GV dạy {nhan2}, GVCN hoặc Head.', { nhan: k.nhan, code: c.code, nhan2: k.nhan });
  return { c, nhan: k.nhan };
}

const tuDong = (d: Dong) => ({ skill: d.skill, tenBai: d.ten_bai, diem: d.diem, thang: d.thang, band: d.band, tuan: d.tuan, nhanXet: d.nhan_xet, ...(d.khong_lam ? { khongLam: true } : {}) });
const anh = ({ skill: _s, ...t }: Than, nhan: string) => ({ kyNang: nhan, ...t });
/** Ảnh một dòng cho nhật ký HV (dùng chung với lưới của lớp, `classes/ghiTienDo.ts`). */
export const anhBai = (d: Dong, nhan: string) => anh(tuDong(d), nhan);

/** POST /students/:id/bai-tren-lop { classId, skill, tuan, nhanXet, tenBai?, diem? + thang? | band? } — thêm một dòng. */
export function themBaiTrenLop(p: Principal, studentId: number, body: Record<string, unknown>) {
  const today = demoToday();
  const classId = toInt(body.classId);
  if (!classId) throw badRequest('Thiếu lớp.');
  const t = docThan(body, today);
  const { c, nhan } = kiemGhi(p, classId, t.skill, today);
  if (!coLop(studentId, classId)) throw badRequest('Học viên không học lớp này.');
  kiemTuanLopCu(p, studentId, { id: classId, code: c.code }, t.tuan, today);
  const luc = nowIso();
  return tx(() => {
    const id = Number(db().prepare(
      `INSERT INTO bai_tren_lop (student_id, class_id, skill, ten_bai, diem, thang, band, tuan, nhan_xet, ghi_boi, ghi_luc, bai_chung_id, khong_lam) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    ).run(studentId, classId, t.skill, t.tenBai, t.diem, t.thang, t.band, t.tuan, t.nhanXet, p.userId, luc, ganLai(body.baiChungId, classId, studentId, t), t.khongLam ? 1 : 0).lastInsertRowid);
    writeAudit({
      actorUserId: p.userId, action: 'bai_tren_lop.them', entityType: 'student', entityId: studentId,
      entityLabel: `${c.code} · ${tuanLich(t.tuan, today)} · ${nhan}`, before: null, after: { id, ...anh(t, nhan) },
    });
    return { id, ghiBoi: p.fullName, ghiLuc: luc };
  });
}

function docBai(id: number): Dong {
  const r = db().prepare('SELECT id, student_id, class_id, skill, ten_bai, diem, thang, band, tuan, nhan_xet, bai_chung_id, khong_lam FROM bai_tren_lop WHERE id = ?').get(id) as Dong | undefined;
  if (!r) throw notFound('Không tìm thấy tiến độ trên lớp.');
  return r;
}

/** PUT /bai-tren-lop/:id { skill, tuan, nhanXet, tenBai?, diem? + thang? | band? } — sửa (lớp giữ nguyên); phải ghi được cả kỹ năng cũ lẫn mới. Lưu lại y nguyên = không ghi. */
export function suaBaiTrenLop(p: Principal, id: number, body: Record<string, unknown>) {
  const today = demoToday();
  const cu = docBai(id);
  const cuK = kiemGhi(p, cu.class_id, cu.skill, today);
  const t = docThan(body, today);
  const { c, nhan } = t.skill === cu.skill ? cuK : kiemGhi(p, cu.class_id, t.skill, today);
  if (t.tuan !== cu.tuan) kiemTuanLopCu(p, cu.student_id, { id: cu.class_id, code: c.code }, t.tuan, today);
  const truoc = anh(tuDong(cu), cuK.nhan);
  const sau = anh(t, nhan);
  if (JSON.stringify(truoc) === JSON.stringify(sau)) return { id, doi: false };
  const luc = nowIso();
  /* Đợt 42d-1: đổi tên, cách chấm, thang, kỹ năng hoặc tuần của một dòng thuộc bài chung → thành bài riêng của HV; bài chung và HV khác không đổi. */
  const kieu = kieuBai(t);
  const conChung = t.skill === cu.skill && t.tuan === cu.tuan && t.tenBai === cu.ten_bai && kieu === kieuBai(cu) && (kieu !== 'diem' || t.thang === cu.thang);
  return tx(() => {
    db().prepare('UPDATE bai_tren_lop SET skill = ?, ten_bai = ?, diem = ?, thang = ?, band = ?, tuan = ?, nhan_xet = ?, sua_boi = ?, sua_luc = ?, bai_chung_id = ?, khong_lam = ? WHERE id = ?')
      .run(t.skill, t.tenBai, t.diem, t.thang, t.band, t.tuan, t.nhanXet, p.userId, luc, cu.bai_chung_id !== null && conChung ? cu.bai_chung_id : ganLai(body.baiChungId, cu.class_id, cu.student_id, t), t.khongLam ? 1 : 0, id);
    writeAudit({
      actorUserId: p.userId, action: 'bai_tren_lop.sua', entityType: 'student', entityId: cu.student_id,
      entityLabel: `${c.code} · ${tuanLich(t.tuan, today)} · ${nhan}`, before: { id, ...truoc }, after: { id, ...sau },
    });
    return { id, doi: true, suaBoi: p.fullName, suaLuc: luc };
  });
}

/** DELETE /bai-tren-lop/:id — xoá hẳn dòng; nhật ký giữ bản trước khi xoá. */
export function xoaBaiTrenLop(p: Principal, id: number) {
  const today = demoToday();
  const cu = docBai(id);
  const { c, nhan } = kiemGhi(p, cu.class_id, cu.skill, today);
  return tx(() => {
    db().prepare('DELETE FROM bai_tren_lop WHERE id = ?').run(id);
    writeAudit({
      actorUserId: p.userId, action: 'bai_tren_lop.xoa', entityType: 'student', entityId: cu.student_id,
      entityLabel: `${c.code} · ${tuanLich(cu.tuan, today)} · ${nhan}`, before: { id, ...anh(tuDong(cu), nhan) }, after: null,
    });
    return { id, xoa: true };
  });
}
