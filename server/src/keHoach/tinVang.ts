/**
 * "VẮNG TUẦN NÀY" (N38, N57 — BPXL-2): MỘT luật cho số "Vắng · n em" của hàng lớp (`danhSachLop`), cờ hàng lưới (`luoiFT`) và tin chuông BPXL.
 * Em vắng tuần T = có ô điểm Mock mang dấu "-" ĐÃ CHỐT của tuần thi T (máy đã dời lần 1 / huỷ lần 2), trừ MT cũ "Không dự thi" (`no_show_cu`).
 * Chỉ là thông tin — không số / nhãn / việc "xếp lại" (chủ SP 20/11).
 */
import { db } from '../db.ts';
import { nowIso } from '../util.ts';
import { tuanLich } from '../../../shared/domain/index.ts';
import { cvxlCuaLop, nhomVaiCn } from '../worklist/nguoiNhan.ts';
import { COT_LOAI, cotLoai, DAT_LOAI } from '../platform/audit.ts';
import { nhoTheoBang } from '../platform/nguCanhRequest.ts';

/** Điều kiện SQL trên ô điểm `sc`; một tham số `?` = thứ Hai tuần thi (`YYYY-MM-DD`). */
export const VANG_TUAN_SQL = (sc: string) =>
  `(${sc}.no_show_settled_at IS NOT NULL AND ${sc}.no_show_cu = 0 AND ${sc}.no_show_period_id = (SELECT id FROM report_periods WHERE week_start = ?))`;

/** Cùng luật trên dòng điểm đã nạp (`diemCuaLuot` có `no_show_week_start`). */
export const laVangTuan = (s: { no_show_settled_at?: string | null; no_show_cu?: number | null; no_show_week_start?: string | null }, tuan: string) =>
  !!s.no_show_settled_at && !s.no_show_cu && String(s.no_show_week_start ?? '').slice(0, 10) === tuan;

/**
 * Đợt 26 (N410) — LỚP THƯỜNG: dấu "-" của tuần T và môn đang giữ ở tuần SAU T (K5-05: dấu muộn hơn tuần môn là dấu cũ của lịch trước, bỏ qua). Không cần
 * `no_show_settled_at`: lớp thường ghi "-" là dời ngay. `tuanMon` = biểu thức `week_start` của tuần môn. Hai tham số `?` = cùng thứ Hai. Không có tin chuông.
 */
export const VANG_TUAN_THUONG_SQL = (sc: string, tuanMon: string) =>
  `(${sc}.no_show_cu = 0 AND ${sc}.no_show_period_id = (SELECT id FROM report_periods WHERE week_start = ?) AND ${tuanMon} > ?)`;

/** Cùng luật trên dòng điểm + tuần môn đã nạp. */
export const laVangTuanThuong = (o: { cu: boolean; tuanDau: string | null; tuanMon: string | null }, tuan: string): boolean =>
  !o.cu && o.tuanDau === tuan && !!o.tuanMon && o.tuanMon > tuan;

/**
 * B5-08: tuần các dấu "-" ĐÃ CHỐT (tính vào tin vắng) của các ô — đọc TRƯỚC khi xếp lại / khôi phục xoá dấu, rồi `capNhatTinVang(…, false, …)`
 * từng tuần để tin gộp bớt em (hết em → xoá).
 */
export const tuanDauVang = (attemptId: number, skills: string[]): string[] =>
  (db().prepare(
    `SELECT DISTINCT rp.week_start AS w FROM assessment_scores sc JOIN report_periods rp ON rp.id = sc.no_show_period_id
      WHERE sc.attempt_id = ? AND sc.skill IN (${skills.map(() => '?').join(',')}) AND sc.no_show_settled_at IS NOT NULL AND sc.no_show_cu = 0`,
  ).all(attemptId, ...skills) as Array<{ w: string }>).map((r) => r.w.slice(0, 10));

/** Một HV trong tin (web dựng chữ từ đây). `luot` = lượt Test; tin trước Đợt 92 không có. */
export type EmVang = { ten: string; mt: number; kn: string[]; huy: boolean; tuanMoi: string | null; luc: string | null; luot?: number };
type Than = { soEm: number; lop: string; tuan: string; em: EmVang[] };
type DongVang = { luot: number; sid: number; ten: string; mt: number; kn: string; sit: string; huy: number | null; tuan_moi: string | null; luc: string | null };

const CAU_DONG = (loc: string) => `SELECT a.id AS luot, a.student_id AS sid, s.full_name AS ten, a.attempt_no AS mt, k.skill AS kn, k.sit_status AS sit, k.huy_vang AS huy, rp.week_start AS tuan_moi, MAX(sc.no_show_at) AS luc
       FROM assessment_attempts a
       JOIN assessment_scores sc ON sc.attempt_id = a.id AND ${VANG_TUAN_SQL('sc')}
       JOIN attempt_skills k ON k.attempt_id = a.id AND k.skill = CASE WHEN sc.skill IN ('writing1', 'writing2') THEN 'writing' ELSE sc.skill END
       JOIN students s ON s.id = a.student_id
       LEFT JOIN report_periods rp ON rp.id = k.planned_period_id
      WHERE ${loc} AND a.kind IN ('mock', 'mtp') AND a.status != 'cancelled'
      GROUP BY a.id, k.skill
      ORDER BY a.student_id, a.attempt_no, k.skill`;
/** Các kỹ năng vắng (của một tin) → mỗi HV một dòng, HV vừa ghi trước. */
function emCua(dong: readonly DongVang[], tuan: string): EmVang[] {
  const em = new Map<number, EmVang>();
  for (const r of dong) {
    const e = em.get(r.luot) ?? em.set(r.luot, { ten: r.ten, mt: r.mt, kn: [], huy: false, tuanMoi: null, luc: null, luot: r.luot }).get(r.luot)!;
    e.kn.push(r.kn);
    if (r.sit === 'cancelled' && r.huy) e.huy = true;
    else if (r.tuan_moi && r.tuan_moi !== tuan) e.tuanMoi = e.tuanMoi && e.tuanMoi > r.tuan_moi ? e.tuanMoi : r.tuan_moi;
    if (r.luc && (!e.luc || r.luc > e.luc)) e.luc = r.luc;
  }
  return [...em.values()].sort((x, y) => (y.luc ?? '').localeCompare(x.luc ?? ''));
}
const chuTin = (dong: readonly DongVang[], ma: string, tuan: string, today: string): [title: string, body: string, hv: number[]] => {
  const hv = [...new Set(dong.map((r) => r.sid))];
  return [`${hv.length} HV vắng · ${ma} · ${tuanLich(tuan, today)}`, JSON.stringify({ soEm: hv.length, lop: ma, tuan, em: emCua(dong, tuan) } satisfies Than), hv];
};

/**
 * TIN CHUÔNG "HV vắng · lớp · tuần" cho BPXL của chi nhánh lớp. N629: MỖI LẦN ghi vắng một tin; "-" gõ từng ô của cùng một HV khi tin còn chưa đọc thì thêm kỹ năng vào đúng tin đó.
 * Không vào "Việc cần làm", không nhắc lại. Chi nhánh không có BPXL → dừng sau một câu (người giữ vai nhớ trong request). Khoá: `vang_lop:{lớp}:{tuần}:{lượt Test}:{kỹ năng}`, thêm giờ khi khoá đó đã là một tin đã đọc.
 */
export function baoVangMoi(classId: number | null, tuan: string, luot: number, kn: string, today: string): void {
  if (!classId) return;
  const conn = db();
  const lop = conn.prepare('SELECT code, branch_id FROM classes WHERE id = ?').get(classId) as { code: string; branch_id: number } | undefined;
  if (!lop) return;
  /* VAI-0 (N74 / N77): MỘT người — CVXL đã nhận lớp → BPXL gán chi nhánh lớp đầu tiên (tin không phải việc: không đếm việc, ổn định); lead toàn hệ thống không nhận. */
  const nhan = nhoTheoBang(['user_roles', 'roles', 'users', 'lop_xep_lich'], `bpxl-lop:${classId}`, () => { const u = cvxlCuaLop(classId) ?? nhomVaiCn('scheduler', lop.branch_id)[0]; return u ? [u] : []; });
  if (!nhan.length) return;
  const dau = `vang_lop:${classId}:${tuan}:${luot}:`;
  const dong = conn.prepare(CAU_DONG('a.id = ?')).all(tuan, luot) as DongVang[];
  const daCo = conn.prepare(`SELECT user_id AS u, dedup_key AS k, body, read_at IS NOT NULL AS doc FROM notifications WHERE dedup_key >= ? AND dedup_key < ?`)
    .all(dau, dau.replace(/:$/, ';')) as { u: number; k: string; body: string; doc: number }[], cu = new Map(daCo.filter((r) => !r.doc).map((r) => [r.u, r]));
  const ghi = conn.prepare(
    `INSERT INTO notifications (user_id, kind, title, body, entity_type, entity_id, dedup_key, created_at, duong, ${COT_LOAI})
     VALUES (?, 'vang_lop', ?, ?, 'assessment_attempt', ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(user_id, dedup_key) DO UPDATE SET title = excluded.title, body = excluded.body, duong = excluded.duong, created_at = excluded.created_at, read_at = NULL, ${DAT_LOAI}`,
  );
  const luc = nowIso(), duong = `/test/ke-hoach?loai=ft&classId=${classId}&lop=${classId}&so=vang`;
  for (const u of nhan) {
    const t = cu.get(u), trong = new Set([...(t ? (JSON.parse(t.body) as Than).em.flatMap((e) => e.kn) : []), kn]);
    const ds = dong.filter((r) => trong.has(r.kn));
    if (!ds.length) continue;
    const k0 = `${dau}${kn}`, khoa = t?.k ?? (daCo.some((r) => r.u === u && r.k === k0) ? `${k0}:${Date.now()}` : k0), [title, body, hv] = chuTin(ds, lop.code, tuan, today);
    ghi.run(u, title, body, luot, khoa, luc, duong, ...cotLoai({ nhom: 'biet', kind: 'vang_lop', dedupKey: khoa, title, hv }));
  }
}

/** Dấu vắng của lớp × tuần vừa đổi (Bỏ vắng, xếp lại, nhập điểm, Hoàn tác) → các tin ĐÃ gửi bớt đúng HV, kỹ năng không còn vắng; hết thì gỡ. Lặng, không bật lại.
 * `tra` (Hoàn tác): các lượt vừa có lại dấu vắng — kỹ năng nào không còn nằm trong tin nào thì có lại tin. */
export function capNhatTinVang(classId: number | null, tuan: string, today: string, tra: readonly number[] = []): void {
  if (!classId) return;
  const conn = db(), khoa = `vang_lop:${classId}:${tuan}`;
  const tin = conn.prepare(`SELECT id, title, body, (SELECT code FROM classes WHERE id = ?1) AS ma FROM notifications WHERE dedup_key = ?2 OR (dedup_key >= ?2 || ':' AND dedup_key < ?2 || ';')`)
    .all(classId, khoa) as { id: number; title: string; body: string; ma: string }[];
  if (!tin.length && !tra.length) return;
  const dong = conn.prepare(CAU_DONG('a.class_id = ?')).all(tuan, classId) as DongVang[], het: number[] = [], co = new Set<DongVang>();
  for (const t of tin) {
    const em = (JSON.parse(t.body) as Than).em;
    const ds = dong.filter((r) => em.some((e) => (e.luot ? e.luot === r.luot : e.ten === r.ten && e.mt === r.mt) && e.kn.includes(r.kn)));
    for (const r of ds) co.add(r);
    if (!ds.length) { het.push(t.id); continue; }
    const [title, body, hv] = chuTin(ds, t.ma, tuan, today);
    if (body !== t.body || title !== t.title) conn.prepare('UPDATE notifications SET title = ?, body = ?, hv = ? WHERE id = ?').run(title, body, JSON.stringify(hv), t.id);
  }
  if (het.length) conn.prepare('DELETE FROM notifications WHERE id IN (SELECT value FROM json_each(?))').run(JSON.stringify(het));
  for (const r of dong) if (tra.includes(r.luot) && !co.has(r)) baoVangMoi(classId, tuan, r.luot, r.kn, today);
}
