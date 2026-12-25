/**
 * N154 PR2 (chủ SP 08/12, PTA chốt): ĐỔI NGƯỜI PHỤ TRÁCH việc TÍNH LÚC ĐỌC (không có dòng việc): Khai bậc · Kỳ vọng đầu ra · Báo cáo PH · BC PH quá hạn ·
 * Nhập MT cũ · Xếp lại MT trùng tuần · Xếp lại lịch (dời do vắng) · MT sau ngày thi · Nhập dự kiến thi.
 *  · Khoá việc = khoá dòng Công việc (`WorkItem.key`). Ghi đè lưu ở `viec_khoa (loai, khoa)` (bảng id việc tính khi đọc — PR Theo dõi việc): `phu_trach_id`
 *    + `branch_id` + người / lúc giao. Có ghi đè → đọc ghi đè; không → người theo luật như cũ. Đổi phân công lớp KHÔNG xoá ghi đè.
 *    Ghi đè chỉ hiệu lực khi người được giao còn làm việc (còn vai ở BẤT KÌ chi nhánh nào — `CON_LAM`, PR-83) — hết → việc về người theo luật (đọc), dòng giữ.
 *  · Ai đổi: Head / GĐCN / Quản trị chi nhánh việc (N142); Báo cáo PH thêm Admin chi nhánh (N359 ②). Người được giao: BẤT KÌ AI còn làm việc (N287 ③, PR-83); người ĐÃ làm được việc theo quyền sẵn có
 *    (`lamDuoc`) lên đầu ô chọn (`ungVien`).
 *  · Lịch sử: `viec_giao_lan` (truong 'phu_trach', ref_id = id `viec_khoa`) + nhật ký + chuông người mới / người mất việc. Hoàn tác = đổi lại người cũ.
 *  · Đọc (`/my-work`): MỘT câu mỗi request (`ghiDeHieuLuc`, nhớ theo request). Việc giao cho tôi mà lượt của tôi không sinh → tính lại từ góc Head chi nhánh
 *    ("Tất cả", chỉ nhóm đó + lớp đó) — chỉ khi có dòng giao cho tôi.
 */
import { db, tx } from '../db.ts';
import { nhoTheoBang } from '../platform/nguCanhRequest.ts';
import { PERMISSIONS, VAI_GDCN, tinRutViec } from '../../../shared/domain/index.ts';
import { bangLop, can, isCoreTeacherOf, loadPrincipal, teachesClass, type Principal } from '../permissions.ts';
import { HttpError, badRequest, forbidden, notFound, nowIso } from '../util.ts';
import { notify, writeAudit, type NhomTin } from '../platform/audit.ts';
import { quyenBc } from '../classes/baoCaoPh.ts';
import { doiDongViec, hoanTacDongViec, viecCuaNguoi } from '../classes/nguoiVietBc.ts';
import { CN_EM, CON_LAM, conLam } from './hieuLuc.ts';
import { chotTruocDoiNguoi } from '../phanTich/viecDaXong.ts';
import { headCua } from './nguoiNhan.ts';
import { ghiNhanKhoa, trangThaiNhac } from './theoDoiViec.ts';
import type { WorkGroupKey, WorkItem } from './mywork.ts';

export const LOAI_GHI_DE = ['khai_bac', 'ky_vong', 'bc_ph', 'bc_ph_qh', 'mt_cu', 'mt_trung', 'xep_lai_vang', 'mt_thi', 'du_kien_thi', 'cham'] as const;
export type LoaiGhiDe = (typeof LOAI_GHI_DE)[number];

/** Tiền tố khoá Công việc → loại + nhóm. `bc-ph-qh:` đứng trước `bc-ph:` (tiền tố dài hơn khớp trước). */
const TIEN_TO: readonly (readonly [string, LoaiGhiDe, WorkGroupKey])[] = [
  ['khai_bac:', 'khai_bac', 'khai_bac'], ['kyvong:', 'ky_vong', 'ky_vong_dau_ra'], ['bc-ph-qh:', 'bc_ph_qh', 'bc_ph_qua_han'], ['bc-ph:', 'bc_ph', 'bao_cao_ph'],
  ['lich-su:', 'mt_cu', 'missing_data'], ['mt-trung:', 'mt_trung', 'missing_data'], ['xep-lai-vang:', 'xep_lai_vang', 'missing_data'],
  ['mt-thi:', 'mt_thi', 'missing_data'], ['moc:', 'du_kien_thi', 'missing_data'],
  /* Đợt 7 · Việc 2: Nhập điểm (lớp · bài · tuần thi · người giữ theo luật) — dòng `viec_khoa` loai `cham` dùng chung với Theo dõi Nhập điểm. */
  ['score:', 'cham', 'score'],
];
const NHOM: Record<LoaiGhiDe, WorkGroupKey> = Object.fromEntries(TIEN_TO.map(([, l, g]) => [l, g])) as Record<LoaiGhiDe, WorkGroupKey>;
export const TEN: Record<LoaiGhiDe, string> = {
  khai_bac: 'Xác nhận cấp bậc vi phạm', ky_vong: 'Kỳ vọng đầu ra', bc_ph: 'Viết Báo cáo PH', bc_ph_qh: 'Báo cáo PH quá hạn', mt_cu: 'Nhập điểm MT cũ',
  mt_trung: 'Xếp lại MT trùng tuần', xep_lai_vang: 'Xếp lại lịch', mt_thi: 'MT sau ngày thi', du_kien_thi: 'Nhập dự kiến thi', cham: 'Nhập điểm',
};
/** Khoá Nhập điểm giao được: theo đợt, không chấm chéo (`|cc`), không khoá lượt chưa xếp tuần. Nhóm: lớp · bài · đợt · người giữ theo luật (0 = chưa có). */
export const KHOA_CHAM_GIAO = /^score:(\d+)\|([a-z0-9_]+)\|p(\d+)\|u(\d+)$/;

/** Đợt 8: loại ghi đè theo tiền tố khoá (không xét nhóm dòng) — tra ghi đè của một khoá mở bằng link. */
export const loaiTheoKhoa = (khoa: string): LoaiGhiDe | null => TIEN_TO.find(([tt]) => khoa.startsWith(tt))?.[1] ?? null;
/** Loại ghi đè của một dòng Công việc (null = không thuộc PR này). `moc:` chỉ "Nhập dự kiến thi" — "Xếp lịch MT" đã có khung `xep_lich_mt`. */
export function loaiCua(it: Pick<WorkItem, 'key' | 'group' | 'kind'>): LoaiGhiDe | null {
  const t = TIEN_TO.find(([tt]) => it.key.startsWith(tt));
  if (!t || t[2] !== it.group) return null;
  if (t[1] === 'du_kien_thi' && it.kind !== 'thi') return null;
  if (t[1] === 'cham' && !KHOA_CHAM_GIAO.test(it.key)) return null;
  return t[1];
}

const SO = /^\d+$/;
/** Ngữ cảnh của khoá: lớp / HV / chi nhánh. Khoá sai dạng → 400; không thấy → 404. Tối đa một câu (việc theo HV). */
type NguCanh = { loai: LoaiGhiDe; khoa: string; classId: number | null; studentId: number | null; branchId: number | null; gv: number | null };
export function nguCanh(loaiVao: unknown, khoaVao: unknown): NguCanh {
  const loai = String(loaiVao ?? '') as LoaiGhiDe;
  const khoa = String(khoaVao ?? '');
  const t = TIEN_TO.find(([, l]) => l === loai);
  if (!t || !khoa.startsWith(t[0]) || khoa.length > 200) throw badRequest('Khoá việc không hợp lệ.');
  if (loai === 'cham') {
    const m = KHOA_CHAM_GIAO.exec(khoa);
    if (!m) throw badRequest('Khoá việc không hợp lệ.');
    const l = bangLop().get(Number(m[1]));
    if (!l) throw notFound('Không tìm thấy lớp của việc.');
    return { loai, khoa, classId: Number(m[1]), studentId: null, branchId: l.branchId, gv: Number(m[4]) || null };
  }
  const phan = khoa.slice(t[0].length).split(':');
  const so = (i: number) => { if (!SO.test(phan[i] ?? '')) throw badRequest('Khoá việc không hợp lệ.'); return Number(phan[i]); };
  const theoLop = (classId: number, gv: number | null = null): NguCanh => {
    const l = bangLop().get(classId);
    if (!l) throw notFound('Không tìm thấy lớp của việc.');
    return { loai, khoa, classId, studentId: null, branchId: l.branchId, gv };
  };
  const theoEm = (sql: string, id: number): NguCanh => {
    const r = db().prepare(`SELECT x.sid, ${CN_EM('x.sid')} AS cn FROM (${sql}) x`).get(id) as { sid: number | null; cn: number | null } | undefined;
    if (!r?.sid) throw notFound('Không tìm thấy việc.');
    return { loai, khoa, classId: null, studentId: r.sid, branchId: r.cn ?? null, gv: null };
  };
  switch (loai) {
    case 'khai_bac': case 'ky_vong': case 'mt_cu': return theoLop(so(0));
    case 'bc_ph': return theoLop(so(1), so(0));
    case 'bc_ph_qh': return theoLop(so(0));
    case 'mt_trung': return theoEm('SELECT id AS sid FROM students WHERE id = ?', so(0));
    case 'xep_lai_vang': return theoEm('SELECT student_id AS sid FROM assessment_attempts WHERE id = ?', so(0));
    case 'mt_thi': return theoEm('SELECT student_id AS sid FROM learning_cycles WHERE id = ?', so(0));
    case 'du_kien_thi': return theoEm(`SELECT COALESCE(sc.student_id, a.student_id) AS sid FROM case_interventions iv JOIN sos_cases sc ON sc.id = iv.case_id
      LEFT JOIN assessment_attempts a ON a.id = sc.attempt_id WHERE iv.id = ?`, so(0));
  }
}

/** Người `q` làm được đúng việc này theo quyền SẴN CÓ (cùng điều kiện các đường ghi / dựng việc). 0 câu ngoài quyền đã nạp (Báo cáo PH: vai chi nhánh). */
export function lamDuoc(q: Principal, c: NguCanh): boolean {
  switch (c.loai) {
    case 'khai_bac': return can(q, PERMISSIONS.DISCIPLINE_MANAGE, { classId: c.classId! });
    case 'ky_vong': return can(q, PERMISSIONS.REQUEST_APPROVE, { classId: c.classId! });
    case 'bc_ph': return q.userId === c.gv || quyenBc(q, { id: c.classId!, branch_id: c.branchId! }).qlViec;
    case 'bc_ph_qh': return quyenBc(q, { id: c.classId!, branch_id: c.branchId! }).qlViec;
    case 'mt_cu': return isCoreTeacherOf(q, c.classId!) || can(q, PERMISSIONS.PLAN_WEEK, { classId: c.classId! });
    case 'cham': return q.userId === c.gv || teachesClass(q, c.classId) || can(q, PERMISSIONS.SCORE_EDIT, { classId: c.classId! });   // người giữ theo luật, GV của lớp, Head
    default: return can(q, PERMISSIONS.CASE_APPROVE, { studentId: c.studentId! });
  }
}

/** Hai loại Báo cáo PH: Admin chi nhánh cũng đổi được người (N359 ②, chủ SP 23/12) — loại khác và người theo dõi vẫn theo N142, N234 ④. */
const laBaoCaoPh = (loai?: LoaiGhiDe): boolean => loai === 'bc_ph' || loai === 'bc_ph_qh';
/** Ai đổi được (N142): Head / GĐCN / Quản trị của chi nhánh việc; có `loai` Báo cáo PH: thêm Admin chi nhánh. 0 câu. */
export const doiDuoc = (p: Principal, branchId: number | null, loai?: LoaiGhiDe): boolean =>
  p.grants.some((g) => (g.roleKey === 'manager' || g.roleKey === 'system_admin' || (laBaoCaoPh(loai) && g.roleKey === 'office_admin')) && (g.branchId === null || g.branchId === branchId));   // GĐCN mang roleKey 'manager' (VAI-0)
/** Cổng chung của hộp đổi người và lượt lưu. */
function congDoi(p: Principal, c: NguCanh): void {
  if (!doiDuoc(p, c.branchId, c.loai)) throw forbidden(laBaoCaoPh(c.loai) ? 'Chỉ Head, GĐCN, Admin hoặc Quản trị đổi được người phụ trách việc này.' : 'Chỉ Head, GĐCN hoặc Quản trị đổi được người phụ trách việc này.');
}

type GhiDe = { id: number; loai: LoaiGhiDe; khoa: string; pt: number; ten: string | null; giaoBoi: string | null; branchId: number | null };
/** Mọi ghi đè CÒN hiệu lực — MỘT câu mỗi request (chỉ mục một phần `phu_trach_id`). Khoá `loai|khoa`. */
export function ghiDeHieuLuc(): Map<string, GhiDe> {
  /* Nhớ cả request ghi (quyền từng ô hỏi lại — K18); quên khi ghi `viec_khoa` / tài khoản / vai. */
  return nhoTheoBang(['viec_khoa', 'users', 'user_roles'], 'n154:ghi-de', () => new Map((db().prepare(
    `SELECT k.id, k.loai, k.khoa, k.phu_trach_id AS pt, u.full_name AS ten, g.full_name AS giao_boi, k.branch_id
       FROM viec_khoa k JOIN users u ON u.id = k.phu_trach_id LEFT JOIN users g ON g.id = k.giao_boi
      WHERE k.phu_trach_id IS NOT NULL AND ${CON_LAM('k.phu_trach_id')}`,
  ).all() as any[]).map((r) => [`${r.loai}|${r.khoa}`, { id: r.id, loai: r.loai, khoa: r.khoa, pt: r.pt, ten: r.ten ?? null, giaoBoi: r.giao_boi ?? null, branchId: r.branch_id ?? null }])));
}

/**
 * Áp ghi đè lên danh sách Công việc (cuối `myWork`, sau lọc nhóm, TRƯỚC lọc "Của tôi"): việc có ghi đè đứng tên người được giao — người khác chỉ còn thấy ở
 * "Tất cả" (`tatCa`). `sinhLai`: thêm việc giao cho tôi mà lượt của tôi không sinh (tính từ góc Head chi nhánh — lượt lồng `boGiao`, không sinh lại tiếp).
 * Gắn `doiNguoi` (loại + khoá) cho dòng người xem đổi được người — web vẽ tên bấm được. 0 câu khi không có ghi đè và người xem không đổi được việc nào.
 */
export function apDungGhiDe(p: Principal, items: WorkItem[], o: { tatCa: boolean; sinhLai: ((loai: LoaiGhiDe, g: GhiDe) => WorkItem | null) | null }): void {
  const m = ghiDeHieuLuc();
  const coDong = new Set<string>();
  for (let i = items.length - 1; i >= 0; i--) {
    const it = items[i];
    const loai = loaiCua(it);
    if (!loai) continue;
    coDong.add(`${loai}|${it.key}`);
    const cn = it.classId ? bangLop().get(it.classId)?.branchId ?? null : null;
    const g = m.get(`${loai}|${it.key}`);
    if (g) {
      if (g.pt !== p.userId && !o.tatCa) { items.splice(i, 1); continue; }
      it.ownerId = g.pt; it.owner = g.ten; it.mine = g.pt === p.userId; it.giaoBoi = g.giaoBoi;
      if (loai === 'cham') delete it.doiCham;   // Đợt 7: đã giao người — không đổi GV lúc thi ↔ đang dạy (đổi người giữ theo luật làm khoá giao lệch)
      if (doiDuoc(p, g.branchId, loai)) it.doiNguoi = { loai, khoa: it.key };
    } else if (it.classId ? doiDuoc(p, cn, loai) : p.grants.some((x) => x.roleKey === 'manager' || x.roleKey === 'system_admin')) {
      /* Việc theo HV (không lớp): cờ thô theo vai — máy chủ kiểm lại đúng chi nhánh khi mở hộp / lưu. */
      it.doiNguoi = { loai, khoa: it.key };
    }
  }
  if (!o.sinhLai) return;
  for (const g of m.values()) {
    if (g.pt !== p.userId || coDong.has(`${g.loai}|${g.khoa}`)) continue;
    const it = o.sinhLai(g.loai, g);
    if (!it) continue;
    items.push({ ...it, ownerId: p.userId, owner: g.ten, mine: true, giaoBoi: g.giaoBoi, ...(doiDuoc(p, g.branchId, g.loai) ? { doiNguoi: { loai: g.loai, khoa: g.khoa } } : {}),
      ...(it.group === 'missing_data' && it.studentId && !can(p, PERMISSIONS.STUDENT_VIEW, { studentId: it.studentId }) ? { ngoaiHv: true as const } : {}) });
  }
}
/** Nhóm Công việc + lớp của khoá — lượt lồng sinh lại việc chỉ dựng nhóm đó, lớp đó. */
export const nhomCua = (loai: LoaiGhiDe): WorkGroupKey => NHOM[loai];
/** Người xem "Tất cả" để sinh lại việc: Head chi nhánh việc (lùi Quản trị — `headCua`). */
export const nguoiXemGoc = (branchId: number | null): number | null => headCua(branchId);

// ---------------------------------------------------------------- Hộp Đổi người

type Nguoi = { id: number; ten: string | null };
/** `ungVien` = người liên quan (đã làm được việc) — ô chọn đưa lên đầu; chọn được mọi tài khoản còn làm việc (`/ref/nguoi`, `branchId` xếp thứ tự). */
/** `macDinh`: người theo luật khi khoá mang người (Nhập điểm · Báo cáo PH) — web vẽ lại tên ngay sau "Về mặc định"; null = không biết từ khoá. */
export type HopGhiDe = { loai: LoaiGhiDe; khoa: string; tieuDe: string; duoc: boolean; phuTrach: Nguoi | null; macDinh: Nguoi | null; ungVien: Nguoi[]; branchId: number | null;
  /** Báo cáo PH (Đợt 32b): id lượt vừa đổi — Hoàn tác gửi lại; `khoa` ở phản hồi là khoá mới (khoá mang người đang viết). */ luot?: number | null };

/** Người liên quan: tài khoản hoạt động có vai ở chi nhánh việc (vai làm được loại đó) VÀ làm được đúng việc (`lamDuoc`). Một câu + nạp vai từng người (vài người). */
function ungVienCua(c: NguCanh): Nguoi[] {
  const vai = c.loai === 'bc_ph' || c.loai === 'khai_bac' || c.loai === 'mt_cu' || c.loai === 'cham' ? ['teacher', 'manager', 'system_admin', VAI_GDCN] : ['manager', 'system_admin', VAI_GDCN];
  /* GV: chỉ GV có phân công ở lớp việc (GV lớp khác không qua `lamDuoc`) — khỏi nạp vai cả chi nhánh. */
  const ds = db().prepare(
    `SELECT DISTINCT u.id, u.full_name AS ten FROM users u JOIN user_roles ur ON ur.user_id = u.id AND ur.status = 'active' JOIN roles r ON r.id = ur.role_id
      WHERE u.status = 'active' AND u.deleted_at IS NULL AND r.key IN (SELECT value FROM json_each(?1)) AND (ur.branch_id IS NULL OR ur.branch_id = ?2)
        AND (r.key != 'teacher' OR u.id IS ?4 OR EXISTS (SELECT 1 FROM teacher_assignments ta WHERE ta.user_id = u.id AND ta.class_id = ?3 AND ta.status = 'active'))
      ORDER BY u.full_name LIMIT 60`,
  ).all(JSON.stringify(vai), c.branchId, c.classId, c.gv ?? null) as Nguoi[];   // ?4: người giữ theo luật của việc Nhập điểm (GV lúc thi — phân công đã kết thúc)
  return ds.filter((u) => lamDuoc(loadPrincipal(u.id), c));
}

const dotCua = (c: NguCanh): string => c.khoa.split(':').slice(3).join(':');   // khoá `bc-ph:{người}:{lớp}:{đợt}`
function dongCua(c: NguCanh): { id: number; pt: number | null } | undefined {
  return db().prepare('SELECT id, phu_trach_id AS pt FROM viec_khoa WHERE loai = ? AND khoa = ?').get(c.loai, c.khoa) as any;
}
/** Người phụ trách hiện hiệu lực (ghi đè còn hiệu lực), null = theo luật. */
function ptHieuLuc(c: NguCanh): number | null {
  return ghiDeHieuLuc().get(`${c.loai}|${c.khoa}`)?.pt ?? null;
}

export function xemHopGhiDe(p: Principal, loai: unknown, khoa: unknown): HopGhiDe {
  const c = nguCanh(loai, khoa);
  congDoi(p, c);
  const pt = ptHieuLuc(c);
  const tenCua = (id: number) => (db().prepare('SELECT full_name FROM users WHERE id = ?').get(id) as any)?.full_name ?? null;
  if (c.loai === 'bc_ph') {   // Đợt 32b: đổi theo ô — hộp nêu mọi ô người trong khoá đang giữ; `phuTrach` chỉ khi có ô do đổi mà có (mở "Về mặc định")
    const v = viecCuaNguoi(p, c.gv!, c.classId!, dotCua(c));
    return { loai: c.loai, khoa: c.khoa, tieuDe: v.ten ? `${TEN[c.loai]} · ${v.ten}` : TEN[c.loai], duoc: true, phuTrach: v.daDoi ? { id: c.gv!, ten: tenCua(c.gv!) } : null, macDinh: v.macDinh, ungVien: ungVienCua(c), branchId: c.branchId };
  }
  return { loai: c.loai, khoa: c.khoa, tieuDe: TEN[c.loai], duoc: true, phuTrach: pt ? { id: pt, ten: tenCua(pt) } : null,
    macDinh: c.gv ? { id: c.gv, ten: tenCua(c.gv) } : null, ungVien: ungVienCua(c), branchId: c.branchId };
}

/**
 * Đổi người (`userId` null = Về mặc định). `phuTrachCu` = người được giao lúc mở hộp (null = theo luật) — người khác vừa đổi → 409.
 * Hoàn tác (web) = gọi lại với người cũ + `hoanTac: true` → gỡ tin CHƯA ĐỌC của lượt vừa đổi, người vừa được gỡ không nhận thêm tin (N401 ⑪); người đã đọc nhận câu `tinRutViec` (N405 ⑩).
 */
export function doiGhiDe(p: Principal, loaiVao: unknown, body: { khoa?: unknown; userId?: unknown; phuTrachCu?: unknown; hoanTac?: unknown; luot?: unknown }): HopGhiDe {
  const c = nguCanh(loaiVao, body.khoa);
  congDoi(p, c);
  if (c.loai === 'bc_ph' && body.hoanTac === true) {
    const luot = hoanTacDongViec(p, c.classId!, dotCua(c), body.luot);
    return { ...xemHopGhiDe(p, c.loai, c.khoa), luot };
  }
  if (!('phuTrachCu' in body)) throw badRequest('Thiếu người phụ trách đang xem — mở lại việc rồi đổi.');
  const cu = body.phuTrachCu == null || body.phuTrachCu === '' ? null : Number(body.phuTrachCu);
  const moi = body.userId == null || body.userId === '' ? null : Number(body.userId);
  if (moi !== null && (!Number.isInteger(moi) || moi <= 0)) throw badRequest('Người phụ trách không hợp lệ.');
  if (c.loai === 'bc_ph') {
    if (cu !== (viecCuaNguoi(p, c.gv!, c.classId!, dotCua(c)).daDoi ? c.gv : null)) throw new HttpError(409, 'Người phụ trách vừa được người khác đổi — mở lại việc để xem.');
    const r = doiDongViec(p, c.gv!, c.classId!, dotCua(c), moi);
    return { ...xemHopGhiDe(p, c.loai, `bc-ph:${r.nguoi ?? c.gv}:${c.classId}:${dotCua(c)}`), luot: r.luot };
  }
  const ptNay = ptHieuLuc(c);
  if (cu !== ptNay) throw new HttpError(409, 'Người phụ trách vừa được người khác đổi — mở lại việc để xem.');
  if (moi === ptNay) return xemHopGhiDe(p, c.loai, c.khoa);
  if (moi !== null && !conLam(moi)) throw badRequest('Người này không còn làm việc — chọn người khác.');
  const tenMoi = moi === null ? null : (db().prepare('SELECT full_name FROM users WHERE id = ?').get(moi) as any)?.full_name ?? null;
  const viec = c.loai === 'cham' || c.loai === 'bc_ph_qh' ? trangThaiNhac(c.loai, c.khoa)?.it : undefined;
  tx(() => {
    const luc = nowIso();
    chotTruocDoiNguoi({ cns: [c.branchId] });   // XM-2 (rà PTA 3): việc tính lúc đọc vừa xong trước lượt ghi sổ giữ người lúc xong
    db().prepare(`INSERT INTO viec_khoa (loai, khoa, tao_luc, phu_trach_id, branch_id, giao_boi, giao_luc) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?3)
        ON CONFLICT(loai, khoa) DO UPDATE SET phu_trach_id = ?4, branch_id = ?5, giao_boi = ?6, giao_luc = ?3`)
      .run(c.loai, c.khoa, luc, moi, c.branchId, moi === null ? null : p.userId);
    ghiNhanKhoa(c.loai, c.khoa, { nhan: TEN[c.loai], lop: c.classId, hv: c.studentId });
    const id = dongCua(c)!.id;
    db().prepare(`INSERT INTO viec_giao_lan (loai, ref_id, truong, cu, moi, boi, luc) VALUES (?, ?, 'phu_trach', ?, ?, ?, ?)`)
      .run(c.loai, id, ptNay == null ? null : String(ptNay), moi == null ? null : String(moi), p.userId, luc);
    /* Chỉ khi lượt cuối đúng là lượt đang hoàn tác (đổi TỪ `moi`) — người khác đổi xen giữa thì là một lần đổi thường. */
    const luot = body.hoanTac !== true ? undefined : (db().prepare(`SELECT a.id FROM audit_logs a
        WHERE a.id = (SELECT MAX(id) FROM audit_logs WHERE entity_type = 'viec_khoa' AND action IN ('ghi_de.giao', 'ghi_de.mac_dinh') AND entity_id = ?1) AND json_extract(a.before_json, '$.phuTrach') IS ?2`)
      .get(id, moi) as { id: number } | undefined)?.id;
    const chuaBiet = new Set(!luot ? [] : (db().prepare('DELETE FROM notifications WHERE read_at IS NULL AND dedup_key = ? RETURNING user_id').all(`ghi-de:${id}:${luot}`) as { user_id: number }[]).map((r) => r.user_id));
    const aid = writeAudit({ actorUserId: p.userId, action: moi === null ? 'ghi_de.mac_dinh' : 'ghi_de.giao', entityType: 'viec_khoa', entityId: id,
      entityLabel: TEN[c.loai], before: { khoa: c.khoa, phuTrach: ptNay }, after: { khoa: c.khoa, phuTrach: moi } });
    /* Bấm thử Đợt 7: tin mở đúng việc (`?viec=` khoá) + mã lớp trong tiêu đề (người nhận biết việc nào). */
    const lop = c.classId ? (db().prepare('SELECT code FROM classes WHERE id = ?').get(c.classId) as any)?.code ?? null : null;
    /* Đợt 25c: bài chấm / Báo cáo PH nêu đủ kỹ năng hoặc phần · lượt · tuần hoặc đợt. */
    const ten = [viec?.tieuDe ?? TEN[c.loai], c.loai === 'cham' && viec?.luotNhan, viec?.contextLabel, lop].filter(Boolean).join(' · ');
    const tin = (uid: number, title: string, nhom: NhomTin, duong: string, tay = false) => {
      if (uid === p.userId || chuaBiet.has(uid)) return;
      notify({ nhom, userId: uid, kind: 'giao_viec', title, entityType: 'viec_khoa', entityId: id, dedupKey: `ghi-de:${id}:${aid}`, duong, tay, han: nhom === 'viec' ? viec?.due : null });
    };
    if (moi !== null) tin(moi, luot ? tinRutViec.veLai(ten) : `Việc mới · ${ten}`, 'viec', `/cong-viec?viec=${encodeURIComponent(c.khoa)}`, !luot);
    /* Đợt 8 · Việc 2: người vừa mất việc cũng mở thẳng việc (panel "Đã giao cho …"). Về mặc định (`moi` null) thì không còn ghi đè để mở theo khoá → trang Công việc như cũ. */
    if (ptNay !== null && ptNay !== moi) tin(ptNay, luot ? tinRutViec.hoanTac(ten) : `Việc chuyển sang ${tenMoi ?? 'người theo luật'}: ${ten}`, 'biet', moi !== null ? `/cong-viec?viec=${encodeURIComponent(c.khoa)}` : '/cong-viec');
  });
  return xemHopGhiDe(p, c.loai, c.khoa);
}
