/**
 * S3 D1 (`docs/chuyen-giao-lms/luat-cong-viec.md` L01 L02 L03 L04 L07 · L30 L31 L32 L34 — PTA chốt 09/12): VIỆC CHÍNH của tuyến = một việc giao tay (`tasks`)
 * do máy tạo, nối tuyến bằng (`tuyen_loai`, `tuyen_khoa`) — đi chung khung việc giao tay (sửa hạn / người / theo dõi, Khẩn, việc con, Thùng rác, Dừng hẳn).
 *  · Người giao = người phụ trách = người bấm thao tác khởi đầu tuyến (L01). Hạn = hạn muộn nhất của việc con lúc tạo, lưu một lần (L03).
 *  · Theo dõi lúc tạo: Head + GĐCN chi nhánh · GV của lớp · người giữ việc con, trừ người phụ trách (L04, L04a) — một câu cho cả lô.
 *  · Tự xong khi việc con cuối xong (lịch sử `tu_xong`, người NULL); việc con mở lại → việc chính tự xong mở lại. Việc con = bước có việc của tuyến
 *    (`viecMoCuaTuyen` — CÙNG cách dựng tuyến) + việc con giao tay (`parent_task_id`).
 *  · Nơi khởi đầu dừng tuyến (lệnh huỷ / chuyển ngay / bỏ "Cần bàn giao") → Dừng hẳn (`he_thong`); tuyến sinh việc lại → mở lại.
 * Mọi hàm chạy TRONG tx của nơi gọi, theo LÔ; không có việc chính → một câu đọc theo chỉ mục `idx_task_tuyen`.
 */
import { DS_JSON, chenNhieuDong, db } from '../db.ts';
import { demoToday } from '../demoConfig.ts';
import { writeAuditLo } from '../platform/audit.ts';
import { nowIso, padCode } from '../util.ts';
import { HOAT_DONG_O } from './hieuLuc.ts';
import { baoTheoDoiLo, type TinTheoDoi } from './giaoViec.ts';
import { headGdcnO } from './nguoiNhan.ts';
import { viecMoCuaTuyen, type LoaiTuyen } from '../yThuc/tuyen.ts';

/** Tuyến dựng sẵn (`yThuc/tuyen.ts`): việc con = bước của tuyến. Còn lại (L32 / L34 — `tuyenLe.ts`): việc con = việc giao tay con (`parent_task_id`). */
export type LoaiTuyenDung = 'chuyen_lop' | 'doi_gv';
export type LoaiTuyenLe = 'hv_moi' | 'lo_trinh_moi' | 'quay_lai' | 'tam_dung' | 'lop_moi';
export type LoaiTuyenChinh = LoaiTuyenDung | LoaiTuyenLe;
export const coTuyenDung = (l: string): l is LoaiTuyenDung => l === 'chuyen_lop' || l === 'doi_gv';
/** Hạng mục của việc chính (`MUC_CV`). [XM] HV mới / lộ trình mới / quay lại / tạm dừng / lớp mới chưa có mục riêng — tạm "Chuyển lớp" / "Phân công", hỏi PTA. */
const HANG_MUC: Record<LoaiTuyenChinh, string> = { chuyen_lop: 'chuyen-lop', doi_gv: 'phan-cong', hv_moi: 'chuyen-lop', lo_trinh_moi: 'chuyen-lop',
  quay_lai: 'chuyen-lop', tam_dung: 'chuyen-lop', lop_moi: 'phan-cong' };
/** Lý do trong `task_history.reason` của thay đổi do máy. */
export const LY_DO_TU_XONG = 'tu_xong';
const LY_DO_MO_LAI = 'mo_lai_theo_con';
const LY_DO_HE_THONG = 'he_thong';
const J = (x: unknown) => JSON.stringify(x);
const MO = `progress NOT IN ('done', 'stopped')`;

export type ViecChinhMoi = {
  khoa: number; boi: number; tieuDe: string; moTa: string; cn: number | null; lop: number | null; hv: number[];
  /** Hạn khi tuyến không có bước dựng sẵn (L32 / L34: việc con giao tay tạo sau). */ han?: string | null;
  /** Người giữ việc con giao tay (L32 / L34) — theo dõi như người giữ bước của tuyến dựng sẵn (L04). */ giu?: readonly number[];
};
export type DongChinh = { id: number; l: LoaiTuyenChinh; k: number; progress: string; title?: string; ly_do: string | null; con_mo: number; con_tong: number;
  /** Lần đổi tiến độ cuối = NGƯỜI mở lại việc đã xong (từ 'done', không lý do máy) — máy không tự đóng lại (rà PTA #2777 (3)). */ mo_tay: number | null };

/** Lý do thay đổi tiến độ gần nhất của việc (câu con theo `idx` của task_history). */
const LY_DO_CUOI = (t: string) => `(SELECT h.reason FROM task_history h WHERE h.task_id = ${t}.id AND h.field = 'progress' ORDER BY h.id DESC LIMIT 1)`;
const MO_TAY = (t: string) => `(SELECT h.old_value = 'done' AND h.reason IS NULL FROM task_history h WHERE h.task_id = ${t}.id AND h.field = 'progress' ORDER BY h.id DESC LIMIT 1)`;
const COT_CHINH = `t.id, t.title, t.tuyen_loai AS l, t.tuyen_khoa AS k, t.progress, ${LY_DO_CUOI('t')} AS ly_do, ${MO_TAY('t')} AS mo_tay,
  (SELECT COUNT(*) FROM tasks c WHERE c.parent_task_id = t.id AND c.${MO}) AS con_mo, (SELECT COUNT(*) FROM tasks c WHERE c.parent_task_id = t.id) AS con_tong`;

/** Việc chính đã có của các khoá (một câu theo chỉ mục). */
export function docViecChinh(loai: LoaiTuyenChinh, khoas: readonly number[]): Map<number, DongChinh> {
  if (!khoas.length) return new Map();
  return new Map((db().prepare(`SELECT ${COT_CHINH} FROM tasks t WHERE t.tuyen_loai = ? AND t.tuyen_khoa IN (${DS_JSON}) ORDER BY t.id`)   // cùng khoá nhiều việc (L34): việc mới nhất
    .all(loai, J([...new Set(khoas)])) as DongChinh[]).map((r) => [r.k, r]));
}

/** Mã việc `CV-…` cho `n` việc mới: số lớn nhất + 1… (MỘT câu). Rà PTA #2777 (1): lấy MAX theo SỐ — thứ tự chữ xếp 'CV-9999' trên 'CV-10000'.
 * Mã sau số lớn nhất luôn trống (mã có số lớn hơn đã là MAX) → không cần dò. ponytail: MAX quét các mã `CV-` theo chỉ mục — một lần mỗi lô tạo việc. */
export function maMoi(n: number): string[] {
  const max = (db().prepare("SELECT MAX(CAST(substr(code, 4) AS INTEGER)) AS n FROM tasks WHERE code GLOB 'CV-[0-9]*'").get() as { n: number | null }).n ?? 0;
  return Array.from({ length: n }, (_, i) => padCode('CV', max + 1 + i, 4));
}

/**
 * TRONG tx: tạo việc chính cho các tuyến VỪA sinh việc con (đã có thì bỏ qua — chạy lặp không đổi; L32 / L34: chỉ bỏ qua khi việc cùng khoá còn mở — HV tạm dừng lần hai
 * sau khi lần trước đã xong thì có việc mới). Tuyến dựng sẵn (Chuyển lớp, Đổi GV) không còn việc con mở → không tạo. Trả id theo khoá của việc vừa tạo. Câu: đọc đã có · dựng tuyến (một lô) · GV lớp · mã · ghi việc · đọc id · học viên · theo dõi · audit.
 */
export function taoViecChinh(loai: LoaiTuyenChinh, ds: readonly ViecChinhMoi[]): Map<number, number> {
  if (!ds.length) return new Map();
  const co = docViecChinh(loai, ds.map((d) => d.khoa));
  const dung = coTuyenDung(loai);
  const daCo = (k: number) => { const c = co.get(k); return !!c && (dung || (c.progress !== 'done' && c.progress !== 'stopped')); };
  let moi = ds.filter((d, i) => !daCo(d.khoa) && ds.findIndex((x) => x.khoa === d.khoa) === i);
  const tuyen = dung ? viecMoCuaTuyen(moi.map((d) => ({ loai: loai as LoaiTuyen, khoa: String(d.khoa) }))) : new Map<string, { mo: number; han: string | null; giu: number[] }>();
  if (dung) moi = moi.filter((d) => (tuyen.get(`${loai}:${d.khoa}`)?.mo ?? 0) > 0);
  if (!moi.length) return new Map();
  const homNay = demoToday();
  const luc = nowIso();
  /* GV của lớp (mọi phân công đang hiệu lực) — theo dõi việc về HV / lớp (L04a). */
  const gvLop = new Map<number, number[]>();
  const lops = [...new Set(moi.map((d) => d.lop).filter((x): x is number => x != null))];
  if (lops.length) {
    for (const r of db().prepare(`SELECT class_id AS c, user_id AS u FROM teacher_assignments WHERE class_id IN (${DS_JSON}) AND status = 'active'
        AND effective_from <= ?2 AND (effective_to IS NULL OR effective_to >= ?2)`).all(J(lops), homNay) as { c: number; u: number }[]) {
      (gvLop.get(r.c) ?? gvLop.set(r.c, []).get(r.c)!).push(r.u);
    }
  }
  const ma = maMoi(moi.length);
  chenNhieuDong(`INSERT INTO tasks (code, title, kind, task_type, branch_id, assignee_user_id, due_date, progress, note, source_type, created_by, created_at,
      hang_muc, class_id, tuyen_loai, tuyen_khoa)`, moi.map((d, i) => [ma[i], d.tieuDe, 'branch_ops', 'long_term', d.cn, d.boi,
    d.han ?? tuyen.get(`${loai}:${d.khoa}`)?.han ?? null, 'not_started', d.moTa, 'tuyen', d.boi, luc, HANG_MUC[loai], d.lop, loai, d.khoa]));
  const id = new Map((db().prepare(`SELECT id, tuyen_khoa AS k FROM tasks WHERE tuyen_loai = ? AND tuyen_khoa IN (${DS_JSON}) ORDER BY id`)
    .all(loai, J(moi.map((d) => d.khoa))) as { id: number; k: number }[]).map((r) => [r.k, r.id]));
  chenNhieuDong('INSERT OR IGNORE INTO task_students (task_id, student_id, created_at)', moi.flatMap((d) => d.hv.map((s) => [id.get(d.khoa), s, luc])));
  /* Theo dõi (L04): Head + GĐCN chi nhánh · GV lớp · người giữ việc con — trừ người phụ trách; người phải còn vai ở chi nhánh việc (như `themTheoDoiDong` loại van_hanh). */
  const hg = new Map<number | null, number[]>();   // Head + GĐCN một lần mỗi chi nhánh (ngoài request / request ghi `giuVai` không nhớ)
  const hgO = (cn: number | null) => hg.get(cn) ?? hg.set(cn, headGdcnO(cn).map((x) => x.u)).get(cn)!;
  const theo = moi.flatMap((d) => [...new Set([...hgO(d.cn), ...(d.lop != null ? gvLop.get(d.lop) ?? [] : []),
    ...(tuyen.get(`${loai}:${d.khoa}`)?.giu ?? []), ...(d.giu ?? [])])].filter((u) => u !== d.boi).map((u) => [id.get(d.khoa), u, d.cn, d.boi]));
  if (theo.length) {
    db().prepare(`INSERT INTO viec_theo_doi (loai, ref_id, user_id, nguon, them_boi, luc)
        SELECT 'van_hanh', json_extract(j.value, '$[0]'), json_extract(j.value, '$[1]'), 'tay', json_extract(j.value, '$[3]'), ?2 FROM json_each(?1) j
         WHERE ${HOAT_DONG_O("json_extract(j.value, '$[1]')", "COALESCE(json_extract(j.value, '$[2]'), ur_.branch_id)")}
        ON CONFLICT(loai, ref_id, user_id) DO NOTHING`).run(J(theo), luc);
  }
  writeAuditLo(moi.map((d) => ({ actorUserId: d.boi, action: 'mgmt_task.create', entityType: 'task', entityId: id.get(d.khoa)!, entityLabel: d.tieuDe })));
  return new Map(moi.map((d) => [d.khoa, id.get(d.khoa)!]));
}

/** TRONG tx: ghi tiến độ do máy cho các việc chính (một câu sửa + một câu lịch sử cho cả lô). */
let dangGom: { boi: number; tin: TinTheoDoi[] }[] | null = null;
/**
 * S5 (L44): chạy `fn` (nhiều giao dịch nhỏ, vd huỷ từng quyết định chuyển lớp) rồi gửi chuông việc chính của CẢ lượt một lần — một câu đọc người nhận
 * + một câu chèn, không theo số giao dịch. ponytail: giao dịch hỏng giữa chừng vẫn giữ tin đã gom của nó (chỉ là chuông thừa, dữ liệu không sai).
 */
export function gomChuongViecChinh<T>(fn: () => T): T {
  if (dangGom) return fn();
  const gom: { boi: number; tin: TinTheoDoi[] }[] = (dangGom = []);
  try { return fn(); } finally {
    dangGom = null;
    for (const boi of new Set(gom.map((g) => g.boi))) baoTheoDoiLo('van_hanh', gom.filter((g) => g.boi === boi).flatMap((g) => g.tin), boi);
  }
}
function ghiTienDo(ds: readonly DongChinh[], moi: 'done' | 'not_started' | 'stopped', lyDo: string, chu: string | null = null, boi: number | null = 0): void {
  if (!ds.length) return;
  /* S5 (L44): người phụ trách + người theo dõi việc chính biết tuyến tự xong / Dừng hẳn / mở lại — MỘT câu đọc người nhận + MỘT câu chèn tin cho cả lô; trừ người thao tác.
     `boi = null`: Hoàn tác — trả về như trước, không chuông. */
  const luc0 = nowIso();
  if (boi !== null) {
    const tin = ds.filter((d) => d.title).map((d) => ({ id: d.id, tieuDe: d.title!, khoa: luc0,
      suKien: moi === 'done' ? 'xong' as const : moi === 'stopped' ? 'dung' as const : 'tien_do' as const,
      chiTiet: moi === 'done' ? 'Tự xong theo việc con' : moi === 'stopped' ? chu : 'Mở lại theo việc con' }));
    if (dangGom) dangGom.push({ boi, tin }); else baoTheoDoiLo('van_hanh', tin, boi);
  }
  const luc = nowIso();
  db().prepare(`UPDATE tasks SET progress = ?, stop_reason = ?, completed_at = ?, review_on = NULL, help_user_id = NULL, help_name = NULL, updated_at = ?
      WHERE id IN (${DS_JSON})`).run(moi, moi === 'stopped' ? chu : null, moi === 'done' ? demoToday() : null, luc, J(ds.map((d) => d.id)));
  chenNhieuDong('INSERT INTO task_history (task_id, field, old_value, new_value, reason, actor_user_id, created_at)',
    ds.map((d) => [d.id, 'progress', d.progress, moi, lyDo, null, luc]));
}

/** TRONG tx: nơi khởi đầu dừng tuyến → việc chính đang mở Dừng hẳn (hệ thống, `chu` = lý do hiện ở việc). */
export function dungViecChinh(ds: readonly DongChinh[], chu: string, boi: number | null = 0): void {
  ghiTienDo(ds.filter((d) => d.progress !== 'done' && d.progress !== 'stopped'), 'stopped', LY_DO_HE_THONG, chu, boi);
}
/** TRONG tx: việc chính Chuyển lớp còn mở của các lệnh (câu con `lenhSql`, tham số `args`) → Dừng hẳn (máy) — xoá HV xoá lệnh của HV (rà PTA #2777 (2)). */
export function dungViecChinhLenh(lenhSql: string, chu: string, ...args: unknown[]): void {
  dungViecChinh(db().prepare(`SELECT ${COT_CHINH} FROM tasks t WHERE t.tuyen_loai = 'chuyen_lop' AND t.tuyen_khoa IN (${lenhSql}) AND t.${MO}`).all(...args) as DongChinh[], chu);
}
/** TRONG tx: tuyến sinh việc lại → việc chính máy đã Dừng hẳn mở lại (người dừng tay: giữ). */
export function moLaiViecChinh(ds: readonly DongChinh[], boi: number | null = 0): DongChinh[] {
  const lai = ds.filter((d) => d.progress === 'stopped' && d.ly_do === LY_DO_HE_THONG);
  ghiTienDo(lai, 'not_started', LY_DO_HE_THONG, null, boi);
  return lai.map((d) => ({ ...d, progress: 'not_started', ly_do: LY_DO_HE_THONG, mo_tay: 0 }));
}

/** Việc con vừa đổi (id theo loại) — tìm việc chính của nó. */
export type ConDoi = { lenh?: readonly number[]; baoPh?: readonly number[]; nhanTin?: readonly number[]; banGiaoGv?: readonly number[]; task?: readonly number[];
  /** Id việc chính trực tiếp (việc con vừa bị xoá — không còn dòng để tìm cha). */ cha?: readonly number[];
  /** S5: người thao tác — không nhận chuông tự xong / mở lại của chính lần này (0 = máy). */ boi?: number | null };

/**
 * TRONG tx, sau khi việc con đổi: việc chính tự xong khi không còn việc con mở; đã tự xong mà việc con mở lại → mở lại. Việc chính người dùng tự xong / dừng / mở lại: giữ.
 * Một câu tìm việc chính (thường 0 dòng → dừng) + một câu dựng tuyến khi có + câu ghi.
 */
export function dongBoViecChinh(c: ConDoi): void {
  const a = (x?: readonly number[]) => J(x ?? []);
  if (!c.lenh?.length && !c.baoPh?.length && !c.nhanTin?.length && !c.banGiaoGv?.length && !c.task?.length && !c.cha?.length) return;
  const rows = db().prepare(`WITH k(l, k) AS (
        SELECT 'chuyen_lop', value FROM json_each(?1)
        UNION SELECT 'chuyen_lop', lenh_chuyen_id FROM viec_bao_ph WHERE id IN (SELECT value FROM json_each(?2)) AND lenh_chuyen_id IS NOT NULL
        UNION SELECT 'chuyen_lop', d.lenh_id FROM viec_nhan_tin_dong d WHERE d.viec_id IN (SELECT value FROM json_each(?3)) AND d.lenh_id IS NOT NULL
        UNION SELECT 'doi_gv', id FROM viec_nhan_tin WHERE id IN (SELECT value FROM json_each(?3)) AND loai = 'doi_gv'
        UNION SELECT 'doi_gv', d.viec_id FROM ban_giao_gv_mon m JOIN viec_nhan_tin_dong d ON d.doi_id = m.doi_id WHERE m.ban_giao_id IN (SELECT value FROM json_each(?4))
        UNION SELECT p.tuyen_loai, p.tuyen_khoa FROM tasks p WHERE p.id IN (SELECT parent_task_id FROM tasks WHERE id IN (SELECT value FROM json_each(?5))) AND p.tuyen_loai IS NOT NULL
        UNION SELECT p.tuyen_loai, p.tuyen_khoa FROM tasks p WHERE p.id IN (SELECT value FROM json_each(?6)) AND p.tuyen_loai IS NOT NULL)
      SELECT ${COT_CHINH} FROM tasks t JOIN k ON t.tuyen_loai = k.l AND t.tuyen_khoa = k.k`)
    .all(a(c.lenh), a(c.baoPh), a(c.nhanTin), a(c.banGiaoGv), a(c.task), a(c.cha)) as DongChinh[];
  datTheoCon(rows, c.boi ?? 0);
}

/** Lõi tự xong / mở lại theo việc con (đã đọc dòng việc chính). L32 / L34 không còn việc con nào (xoá hết) → giữ mở: xoá không phải xong, người giao tự xử lý. */
export function datTheoCon(rows: readonly DongChinh[], boi: number | null = 0): void {
  const can = rows.filter((r) => (r.progress !== 'done' && r.progress !== 'stopped' && !r.mo_tay) || (r.progress === 'done' && r.ly_do === LY_DO_TU_XONG));
  if (!can.length) return;
  const tuyen = viecMoCuaTuyen(can.filter((r) => coTuyenDung(r.l)).map((r) => ({ loai: r.l as LoaiTuyen, khoa: String(r.k) })));
  const mo = (r: DongChinh) => r.con_mo + (tuyen.get(`${r.l}:${r.k}`)?.mo ?? 0);
  ghiTienDo(can.filter((r) => r.progress !== 'done' && mo(r) === 0 && (coTuyenDung(r.l) || r.con_tong > 0)), 'done', LY_DO_TU_XONG, null, boi);
  ghiTienDo(can.filter((r) => r.progress === 'done' && mo(r) > 0), 'not_started', LY_DO_MO_LAI, null, boi);
}

/** Hàm đêm (lưới an toàn): việc chính đang mở — tự xong theo việc con (đường ghi nào lỡ không gọi `dongBoViecChinh`). */
export function quetViecChinh(): void {
  datTheoCon(db().prepare(`SELECT ${COT_CHINH} FROM tasks t WHERE t.tuyen_loai IS NOT NULL AND t.${MO}`).all() as DongChinh[]);
}
