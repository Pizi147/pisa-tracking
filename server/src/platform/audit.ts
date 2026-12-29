import { randomBytes } from 'node:crypto';
import { chenNhieuDong, db } from '../db.ts';
import { nowIso } from '../util.ts';
import { chuTron } from '../../../shared/domain/chuDinhDang.ts';
import { duongThongBao } from '../../../shared/domain/duongHoSo.ts';
import { xepTin, type TinXep } from '../../../shared/domain/tinChuong.ts';
import { choDay, type TinDay } from './dayTin.ts';
import { nguoiLam } from './nguCanhRequest.ts';
import type { Principal } from '../permissions.ts';

/** OV-13j: nguồn của lần ghi (vd "Sửa cả lớp MB FT 101") — `voiNguon` đặt trong lúc chạy `fn` (đồng bộ), `writeAudit` ghi kèm `_nguon` vào `after_json`. */
let nguonHienTai: string | null = null;
export function voiNguon<T>(nguon: string, fn: () => T): T {
  const cu = nguonHienTai;
  nguonHienTai = nguon;
  try { return fn(); } finally { nguonHienTai = cu; }
}
const kemNguon = (after: unknown, nguon = nguonHienTai) =>
  nguon ? { ...(after && typeof after === 'object' ? after : {}), _nguon: nguon } : after;

/**
 * Đợt 62h: HỆ THỐNG THI HÀNH LỊCH HẸN (Bước tiếp hẹn tuần, quyết định chuyển lớp, hẹn Quay lại học, lịch đổi phân công). Trong lúc chạy `fn` (đồng bộ) mọi dòng nhật ký giữ
 * `actor_user_id` thật và thêm `_theoHen` = [khoá của lượt, người hẹn, việc]: Lịch sử ghi "Hệ thống · theo hẹn của …", các dòng cùng lượt gộp một khối. Quyền không đổi.
 */
type LuotHen = { luot: string; viec: string; nguoi?: number };
let luotHen: LuotHen | null = null;
function trongLuotHen<T>(l: LuotHen | null, fn: () => T): T {
  const cu = luotHen;
  luotHen = l;
  try { return fn(); } finally { luotHen = cu; }
}
export const theoHen = <T>(viec: string, fn: () => T): T => trongLuotHen({ luot: randomBytes(16).toString('hex'), viec }, fn);
/** Một lượt gồm quyết định của nhiều người: dòng nhật ký trong `fn` ghi đúng người hẹn của dòng đó. Ngoài lượt hẹn thì không đổi gì. */
export const cuaNguoiHen = <T>(nguoi: number, fn: () => T): T => trongLuotHen(luotHen && { ...luotHen, nguoi }, fn);
const HE_THONG = 'Hệ thống', THEO_HEN = ' · theo hẹn của ';
/** Người thực hiện dùng cho tin trong lượt hẹn ("Hệ thống · theo hẹn của … đã …"); quyền, id giữ nguyên. Ngoài lượt hẹn trả đúng `p`. */
export const vaiTheoHen = (p: Principal, ten = p.fullName): Principal => (luotHen ? { ...p, fullName: ten && ten !== HE_THONG ? `${HE_THONG}${THEO_HEN}${ten}` : HE_THONG } : p);
/** Người của dòng nhật ký `a` (nối bảng `users u`) và tên hiện ở Lịch sử. */
export const NGUOI_NK = `COALESCE(json_extract(a.after_json, '$._theoHen[1]'), a.actor_user_id)`;
export const TEN_NK = `CASE WHEN json_extract(a.after_json, '$._theoHen') IS NULL THEN u.full_name ELSE '${HE_THONG}' || COALESCE('${THEO_HEN}' || u.full_name, '') END`;

type DongAudit = {
  actorUserId: number | null; action: string; entityType: string;
  entityId?: number | null; entityLabel?: string | null; before?: unknown; after?: unknown;
};
const cotAudit = (a: DongAudit, luc: string) => {
  const goc = kemNguon(a.after);
  const after = luotHen ? { ...(goc && typeof goc === 'object' ? goc : {}), _theoHen: [luotHen.luot, luotHen.nguoi ?? a.actorUserId, luotHen.viec] } : goc;
  return [a.actorUserId, a.action, a.entityType, a.entityId ?? null, a.entityLabel ?? null,
    a.before === undefined ? null : JSON.stringify(a.before), after === undefined ? null : JSON.stringify(after), luc];
};
const DAU_AUDIT = 'INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, entity_label, before_json, after_json, created_at)';

/** Trả id dòng nhật ký (SUA-LUU-TRU: Hoàn tác / Khôi phục bản trước trỏ đúng lần lưu). */
export function writeAudit(a: DongAudit): number {
  return Number(chenAudit(a).lastInsertRowid);
}
const chenAudit = (a: DongAudit) => db().prepare(`${DAU_AUDIT} VALUES (?,?,?,?,?,?,?,?)`).run(...cotAudit(a, nowIso()));
/** Như `writeAudit`, chưa hỏi id — giao dịch gộp (Đợt 21) gửi câu này cùng lượt mạng kế tiếp; đọc `lastInsertRowid` sau lượt đó thì không tốn thêm lượt. */
export const ghiNhatKy = (a: DongAudit): { lastInsertRowid: number | bigint } => chenAudit(a);

/** OV-13j: nhiều dòng audit MỘT câu (ghi theo lô — nhập Excel, chuyển / tạm dừng cả lớp). */
export function writeAuditLo(ds: DongAudit[]) {
  const luc = nowIso();
  chenNhieuDong(DAU_AUDIT, ds.map((a) => cotAudit(a, luc)));
}

/**
 * Ghi một sự kiện vào HÀNH TRÌNH HỌC của học viên.
 *
 * `eventDate` là NGÀY SỰ VIỆC XẢY RA, khác `created_at` là lúc ghi vào hệ thống — ghi bù
 * một buổi tuần trước thì hai mốc này khác nhau, và người đọc cần thấy mốc thứ nhất.
 *
 * `dedupKey` để lưu/thử lại nhiều lần chỉ để lại MỘT sự kiện. Không có khoá thì mỗi lần
 * bấm lưu lại thêm một dòng và hành trình biến thành nhật ký kỹ thuật.
 */
export const addJourney = (e: SuKien): number => Number(chenSuKien(e).lastInsertRowid);
/** Như `addJourney`, không trả id (như `ghiNhatKy`). */
export function ghiHanhTrinh(e: SuKien): void { chenSuKien(e); }
type SuKien = {
  studentId: number; eventType: string; eventDate: string; title: string;
  cycleId?: number | null;
  detail?: string | null; refTable?: string | null; refId?: number | null; createdBy?: number | null;
  dedupKey?: string | null;
};
function chenSuKien(e: SuKien) {
  return db()
    .prepare(
      `INSERT INTO journey_events (student_id, cycle_id, event_type, event_date, title, detail,
                                   ref_table, ref_id, dedup_key, created_by, created_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?)
       -- Chỉ số dedup là chỉ số MỘT PHẦN nên mệnh đề WHERE phải khớp đúng, nếu không
       -- SQLite không nhận đây là đích xử lý trùng.
       ON CONFLICT(dedup_key) WHERE dedup_key IS NOT NULL DO NOTHING`,
    )
    .run(e.studentId, e.cycleId ?? null, e.eventType, e.eventDate, e.title, e.detail ?? null,
         e.refTable ?? null, e.refId ?? null, e.dedupKey ?? null, e.createdBy ?? null, nowIso());
}

/** Chủ SP 09/12 trưa: chuông "A đã sửa … · việc" gộp 30 phút (`baoSuaXong`, khoá `gv:…:sua:…`) — lần sửa sau đưa chuông lên đầu + về chưa đọc.
 * `case-mt:` có HV mới; `vp-…:` id vi phạm được dùng lại sau khi xoá nên trùng khoá vẫn là tin khác;
 * `nhan_case:` chỉ gửi lại khi có HV mới sang (43b);
 * `yt-bat-buoc:` chỉ gửi lúc HV vừa thành bắt buộc, trùng khoá = trong ngày đã xoá bớt rồi lại đủ 3 vi phạm. */
const MOI_LAI = `(excluded.dedup_key GLOB 'gv:*:sua:*' OR excluded.dedup_key GLOB 'lam_lai_ban_giao:*' OR excluded.dedup_key GLOB 'bl:cx:*' OR excluded.dedup_key GLOB 'case-mt:*' OR excluded.dedup_key GLOB 'nhan_case:*' OR excluded.dedup_key GLOB 'vp-*:*' OR excluded.dedup_key GLOB 'yt-bat-buoc:*')`;
const LAM_MOI = `, created_at = CASE WHEN ${MOI_LAI} THEN excluded.created_at ELSE notifications.created_at END,
       read_at = CASE WHEN ${MOI_LAI} THEN NULL ELSE notifications.read_at END`;
/**
 * PR-TB2 (N209, thiết kế 2026-12-11 mục 4.4): nhóm của MỖI chỗ gửi — `viec` việc cho mình (chuông + đẩy) · `biet` để biết cần thiết (chỉ chuông) ·
 * `bo` nhật ký / đã ở Nhắc việc (không ghi tin). Bảng chỗ gửi → nhóm: `docs/superpowers/specs/2026-12-11-thong-bao-nhac-viec/khop-khac-tb2.md`.
 */
export type NhomTin = 'viec' | 'biet' | 'bo';
/**
 * Đợt 23 (N397): năm cột ghi lúc gửi — người làm (máy tự làm → null), loại, của bạn, khoá gộp, HV của tin nhiều HV. Mọi câu ghi thẳng vào `notifications` dùng cùng ba tên này.
 * `hv` chỉ truyền khi tin nói về nhiều HV (tin một HV đã có `entity_id`).
 */
export type TinCoLoai = TinXep & { hv?: readonly number[] };
export const COT_LOAI = 'boi, loai, cua_ban, gop, hv';
export const DAT_LOAI = 'boi = excluded.boi, loai = excluded.loai, cua_ban = excluded.cua_ban, gop = excluded.gop, hv = excluded.hv';
export const cotLoai = (n: TinCoLoai): [number | null, string, 0 | 1, string | null, string | null] => {
  const x = xepTin(n);
  return [x.loai === 'sap_gio' ? null : nguoiLam(), x.loai,   /* N397 Việc 6: tin do đồng hồ, không phải ai làm */
    x.cua_ban, x.gop, n.hv?.length ? JSON.stringify(n.hv) : null];
};
/** Thông báo có dedup theo (user, dedup_key) nên render lại không tạo bản sao. N126 ②: thân tin = chữ trơn (Mô tả / Kết quả có định dạng bỏ ký hiệu — `chuTron`). */
export function notify(n: {
  nhom: NhomTin;
  userId: number; kind: string; title: string; body?: string | null;
  entityType?: string | null; entityId?: number | null; dedupKey: string;
  /** PR-DUYET (K5-12): đường mở riêng — Nhắc trỏ đúng dòng việc. Không có thì chuông suy từ `entityType`. */
  duong?: string | null;
  /** SL1 (N1): hạn của việc mà thông báo trỏ tới — Cần làm sắp theo hạn. */
  han?: string | null;
  /** Đợt 23: người giao tay · gửi đích danh dù để biết · khoá gộp riêng · HV của tin nhiều HV — xem `TinXep`, `cotLoai`. */
  tay?: boolean; cuaBan?: boolean; gop?: string; hv?: readonly number[];
}) {
  if (n.nhom === 'bo') return;
  db()
    .prepare(
      `INSERT INTO notifications (user_id, kind, title, body, entity_type, entity_id, dedup_key, created_at, duong, han, ${COT_LOAI})
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
       ON CONFLICT(user_id, dedup_key) DO UPDATE SET title = excluded.title, body = excluded.body, duong = excluded.duong, han = excluded.han, ${DAT_LOAI}${LAM_MOI}`,   /* OV-15d: thông báo cũ mở đúng việc mới */
    )
    .run(n.userId, n.kind, n.title, n.body ? chuTron(n.body) : null, n.entityType ?? null, n.entityId ?? null, n.dedupKey, nowIso(), n.duong ?? null, n.han ?? null, ...cotLoai(n as TinCoLoai));
  choDay(tinDayViec([n]));
}

/** S5 PR 2: bản đẩy của một thông báo — mở đúng chỗ chuông mở (không đủ dữ liệu thì về trang đầu). */
const tinDay = (n: TinMoi): TinDay => ({
  userId: n.userId, title: n.title, dedupKey: n.dedupKey,
  url: duongThongBao({ entity_type: n.entityType ?? '', entity_id: n.entityId ?? 0, kind: n.kind, student_id: null, attempt_id: null, duong: n.duong }) ?? '/',
});

export type TinMoi = Parameters<typeof notify>[0];
/** PR-TB2: chỉ tin nhóm `viec` được đẩy (push) — `biet` chỉ vào chuông. Người đang bấm (vd Hoàn tác, tin của mình về lại): không đẩy ra máy của chính họ. */
export const tinDayViec = (ds: readonly TinMoi[]): TinDay[] => ds.filter((n) => n.nhom === 'viec' && n.userId !== nguoiLam()).map(tinDay);
/** S5 (L44): nhiều thông báo trong MỘT câu (một thao tác nhiều người / nhiều việc) — cùng luật dedup, cùng chữ như `notify`. */
export function notifyLo(tat: readonly TinMoi[]): void {
  const ds = tat.filter((n) => n.nhom !== 'bo');
  if (ds.length <= 1) { if (ds[0]) notify(ds[0]); return; }
  const luc = nowIso();
  db().prepare(
    `INSERT INTO notifications (user_id, kind, title, body, entity_type, entity_id, dedup_key, created_at, duong, han, ${COT_LOAI})
     SELECT json_extract(j.value, '$[0]'), json_extract(j.value, '$[1]'), json_extract(j.value, '$[2]'), json_extract(j.value, '$[3]'), json_extract(j.value, '$[4]'),
            json_extract(j.value, '$[5]'), json_extract(j.value, '$[6]'), ?, json_extract(j.value, '$[7]'), json_extract(j.value, '$[8]'),
            json_extract(j.value, '$[9]'), json_extract(j.value, '$[10]'), json_extract(j.value, '$[11]'), json_extract(j.value, '$[12]'), json_extract(j.value, '$[13]') FROM json_each(?) j WHERE true
     ON CONFLICT(user_id, dedup_key) DO UPDATE SET title = excluded.title, body = excluded.body, duong = excluded.duong, han = excluded.han, ${DAT_LOAI}${LAM_MOI}`,
  ).run(luc, JSON.stringify(ds.map((n) => [n.userId, n.kind, n.title, n.body ? chuTron(n.body) : null, n.entityType ?? null, n.entityId ?? null, n.dedupKey, n.duong ?? null, n.han ?? null, ...cotLoai(n as TinCoLoai)])));
  choDay(tinDayViec(ds));
}

/** Quản lý chi nhánh của em (kể cả QL toàn hệ thống) — người nhận "để biết" (K5-16). */
export function quanLyCua(studentId: number): number[] {
  return (db().prepare(
    `SELECT DISTINCT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id
      WHERE r.key = 'manager' AND ur.status = 'active' AND u.deleted_at IS NULL
        AND (ur.branch_id IS NULL OR ur.branch_id = COALESCE(
          (SELECT c.branch_id FROM enrollments e JOIN classes c ON c.id = e.class_id WHERE e.student_id = ? AND e.status = 'active' ORDER BY e.id DESC LIMIT 1),
          (SELECT branch_id FROM students WHERE id = ?)))`,
  ).all(studentId, studentId) as any[]).map((r) => r.id as number);
}

/**
 * N508 (mở rộng N279 ②, N362): yêu cầu mới vào Chờ duyệt → mỗi người trả lời được một tin; chỉ `taoYeuCau` gọi. Thẻ hết chờ mà tin chưa đọc → chuông không hiện nữa (`thongBao.ts`).
 * Tin loại `giao_viec` như mọi "Việc mới": `duyet_moi` là loại đã bỏ chuông (N206). Số thẻ dùng lại sau khi xoá hẳn → gỡ tin của thẻ cũ trước.
 */
export function baoHeadDuyet(the: number, den: readonly number[], viec: string): void {
  db().prepare('DELETE FROM notifications WHERE dedup_key = ?').run(`duyet-yt:${the}`);
  notifyLo(den.map((u) => ({ nhom: 'viec' as const, userId: u, kind: 'giao_viec', title: `Việc mới · Duyệt ${viec}`.slice(0, 200), entityType: 'yeu_cau_duyet', entityId: the, dedupKey: `duyet-yt:${the}` })));
}

/** Quản lý của một chi nhánh (kể cả Quản lý toàn hệ thống) còn hoạt động — người nhận thông báo "để biết" (PR-QU: GVCN phân công, GV đóng Case). */
export const quanLyCuaChiNhanh = (branchId: number): number[] => nguoiVaiCuaChiNhanh(branchId, 'manager');
/** Người còn hoạt động có vai `vai` ở chi nhánh (kể cả vai toàn hệ thống). LG-3: Admin (`office_admin`) nhận tin lớp đủ báo cáo PH. */
export function nguoiVaiCuaChiNhanh(branchId: number, vai: string): number[] {
  return (db().prepare(
    `SELECT DISTINCT ur.user_id AS id FROM user_roles ur JOIN roles r ON r.id = ur.role_id JOIN users u ON u.id = ur.user_id
      WHERE r.key = ? AND ur.status = 'active' AND u.status = 'active' AND u.deleted_at IS NULL
        AND (ur.branch_id IS NULL OR ur.branch_id = ?)`,
  ).all(vai, branchId) as any[]).map((r) => r.id as number);
}
