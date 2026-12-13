/**
 * S3 L32 / L34 (`docs/chuyen-giao-lms/luat-cong-viec.md`, PTA chốt 09/12 D3): thao tác đổi HV / lớp có ô "Tạo việc".
 *  · Tích → việc chính "{Sự kiện} · {HV / lớp}" (người giao = người bấm, `tuyenChinh.ts`) + việc con giao tay: GVCN nhận thông tin · BPXL nhận thông tin
 *    (hạn L33 `hanChuNhat`). Người nhận chính là người bấm → bỏ việc con đó; không còn việc con → không tạo gì.
 *  · Không tích → chỉ chuông cho cùng người nhận.
 *  · Mặc định: L32 (HV mới, lộ trình mới) BẬT · L34 (quay lại, tạm dừng, lớp mới) TẮT — đổi = sửa `TAO_VIEC_MAC_DINH`.
 *  · N177 (chủ SP 08/12): Kết thúc học GIỮA CHỪNG (`dung_hoc`, chưa thi thật) — việc con khác: TVV báo PH · BPXL gỡ lịch MT còn lại; mặc định TẮT.
 *    Không tích → không gọi (chuông Kết thúc học của `ghiKetThucHoc` đã báo). Nơi gọi: `trangThaiHv.ts` `doiTrangThai`.
 * Chạy TRONG tx của nơi gọi. Câu: lớp + GVCN (một) · BPXL (một) · [tạo: việc chính ~8 · mã + chèn con + id + HV + tin] · [không: chuông].
 */
import { DS_JSON, chenNhieuDong, db } from '../db.ts';
import { duongHoSoHocVien, hanChuNhat } from '../../../shared/domain/index.ts';
import { demoToday } from '../demoConfig.ts';
import { notify, notifyLo, writeAuditLo } from '../platform/audit.ts';
import { badRequest, nowIso } from '../util.ts';
import type { Principal } from '../permissions.ts';
import { boChonNhanTin, cvxlCacLop, phuTrachChinh } from '../classes/lienPhongBan.ts';
import { baoTheoDoi } from './giaoViec.ts';
import { headCua } from './nguoiNhan.ts';
import { leadTvvCua, tvvConVai } from './viecTvv.ts';
import { dungViecChinh, maMoi, taoViecChinh, type DongChinh, type LoaiTuyenLe } from './tuyenChinh.ts';

/** PTA 09/12 (D3): L32 BẬT, L34 TẮT. Chủ SP đổi ý → sửa ở đây. */
export const TAO_VIEC_MAC_DINH: Record<LoaiTuyenLe, boolean> = { hv_moi: true, lo_trinh_moi: true, quay_lai: false, tam_dung: false, lop_moi: false, dung_hoc: false };
/** Ô "Tạo việc" từ thân yêu cầu — không gửi (web cũ) = mặc định; giá trị lạ → 400 (không lặng lẽ thành mặc định). */
export function docTaoViec(loai: LoaiTuyenLe, v: unknown): boolean {
  if (v == null) return TAO_VIEC_MAC_DINH[loai];
  if (typeof v !== 'boolean') throw badRequest('Ô "Tạo việc": giá trị không hợp lệ.');
  return v;
}

const TEN: Record<LoaiTuyenLe, string> = { hv_moi: 'HV mới', lo_trinh_moi: 'Lộ trình mới', quay_lai: 'Quay lại học', tam_dung: 'Tạm dừng', lop_moi: 'Lớp mới', dung_hoc: 'Kết thúc học' };
const J = (x: unknown) => JSON.stringify(x);
/**
 * PR-TB2 (XM-3, PTA 12/12): sự kiện HV khi KHÔNG tạo việc = nhật ký (xem ở hồ sơ HV, thiết kế 4.2) → `bo`; chỉ giữ `biet` khi người nhận (GVCN / BPXL)
 * phải đổi việc đang làm: HV mới / quay lại / tạm dừng đổi sĩ số + lịch thi của lớp. Lộ trình mới, lớp mới: không đổi việc đang làm.
 */
const NHOM_KHONG_VIEC: Record<LoaiTuyenLe, 'biet' | 'bo'> = { hv_moi: 'biet', quay_lai: 'biet', tam_dung: 'biet', lo_trinh_moi: 'bo', lop_moi: 'bo', dung_hoc: 'bo' };

export type SuKienLe = {
  /** Khoá việc chính: HV (quay lại, tạm dừng) · lộ trình (lộ trình mới) · lô nhập (HV mới) · lớp (lớp mới). */
  khoa: number;
  lop: number;
  hv: readonly { id: number; ten: string }[];
  /** Dòng mô tả (N156, mỗi dòng bắt đầu "- "). */
  dong: readonly string[];
  tao: boolean;
  /** TVV của em (N177 `dung_hoc`: việc con TVV báo PH). */
  tvv?: number | null;
};

/** Dữ liệu demo (`runSeed`) là HV / lớp đã có từ trước — như bản chính: không việc, không chuông. Chỉ seed tắt. */
export const TUYEN_LE = { bat: true };

/** Trả người nhận việc con vừa tạo ([] = không tạo việc). */
export function tuyenLe(p: Principal, loai: LoaiTuyenLe, e: SuKienLe): number[] {
  if (!TUYEN_LE.bat) return [];
  const lop = db().prepare('SELECT id, code, branch_id FROM classes WHERE id = ?').get(e.lop) as { id: number; code: string; branch_id: number | null } | undefined;
  if (!lop) return [];
  const bpxl = boChonNhanTin(cvxlCacLop([lop.id]))(lop.id, lop.branch_id);
  /* N203 #5: em chưa có TVV / TVV hết vai → Lead TVV chi nhánh lớp → Head (như mọi việc TVV — `nguoiGiuBaoPh`), không mất việc báo PH. */
  const tvv = loai !== 'dung_hoc' ? null : e.tvv && tvvConVai(e.tvv, lop.branch_id) ? e.tvv : leadTvvCua(lop.branch_id) ?? headCua(lop.branch_id);
  const vai: [string, number | null][] = loai === 'dung_hoc' ? [['TVV báo PH', tvv], ['BPXL gỡ lịch MT còn lại', bpxl]]
    : [['GVCN nhận thông tin', phuTrachChinh([lop.id]).get(lop.id)?.id ?? null], ['BPXL nhận thông tin', bpxl]];
  const con: [string, number][] = [];
  for (const [ten, u] of vai) {
    if (u != null && u !== p.userId && !con.some((c) => c[1] === u)) con.push([ten, u]);   // một người giữ cả hai vai → một việc
  }
  if (loai === 'hv_moi') baoGvLop(p, lop, e, con.map((c) => c[1]));
  if (!con.length) return [];
  const ai = e.hv.length === 1 ? e.hv[0].ten : e.hv.length ? `${lop.code} · ${e.hv.length} HV` : lop.code;
  const tieuDe = `${TEN[loai]} · ${ai}`;
  const han = hanChuNhat(demoToday());
  const moTa = [e.hv.length ? `**${ai}** · ${lop.code}` : `**${lop.code}**`, ...e.dong].join('\n');
  const cha = e.tao ? taoViecChinh(loai, [{ khoa: e.khoa, boi: p.userId, tieuDe, moTa, cn: lop.branch_id, lop: lop.id, hv: e.hv.map((h) => h.id), han }]).get(e.khoa) : undefined;
  if (!cha) {   // không tích, hoặc việc cùng khoá còn mở (không tạo lần hai) → chuông để người nhận vẫn biết lần này (dừng học: chuông Kết thúc học đã báo)
    if (loai !== 'dung_hoc') for (const [, u] of con) notify({ nhom: NHOM_KHONG_VIEC[loai], userId: u, kind: 'giao_viec', title: tieuDe, body: `${lop.code} · ${e.tao ? 'việc cùng tuyến đang mở' : 'không tạo việc'}`,
      entityType: 'class', entityId: lop.id, dedupKey: `tuyen-le:${loai}:${e.khoa}:${u}:${demoToday()}` });
    return [];
  }
  const luc = nowIso();
  const ma = maMoi(con.length);
  chenNhieuDong(`INSERT INTO tasks (code, title, kind, task_type, branch_id, assignee_user_id, due_date, progress, note, source_type, created_by, created_at, hang_muc, class_id, parent_task_id)`,
    con.map(([ten, u], i) => [ma[i], `${ten} · ${ai}`, 'branch_ops', 'long_term', lop.branch_id, u, han, 'not_started', moTa, 'tuyen', p.userId, luc, null, lop.id, cha]));
  const ids = db().prepare(`SELECT id, title FROM tasks WHERE code IN (${DS_JSON})`).all(J(ma)) as { id: number; title: string }[];
  if (e.hv.length) chenNhieuDong('INSERT OR IGNORE INTO task_students (task_id, student_id, created_at)', ids.flatMap((t) => e.hv.map((h) => [t.id, h.id, luc])));
  writeAuditLo(ids.map((t) => ({ actorUserId: p.userId, action: 'mgmt_task.create', entityType: 'task', entityId: t.id, entityLabel: t.title })));
  for (const t of ids) baoTheoDoi('van_hanh', t.id, p.userId, { suKien: 'giao', tieuDe: t.title, chiTiet: `hạn ${han.slice(8, 10)}/${han.slice(5, 7)}`, khoa: t.id });
  return con.map((c) => c[1]);
}

/**
 * S5 L44: HV mới vào lớp → GV khác của lớp (GV bộ môn; GVCN / BPXL đã nhận việc hoặc chuông ở trên) biết — MỘT chuông mỗi người cho cả lô, không tạo việc.
 * Một câu đọc GV lớp (còn hoạt động) + một câu chèn tin.
 */
function baoGvLop(p: Principal, lop: { id: number; code: string }, e: SuKienLe, daNhan: readonly number[]): void {
  if (!e.hv.length) return;
  const gv = (db().prepare(`SELECT DISTINCT ta.user_id AS u FROM teacher_assignments ta JOIN users u ON u.id = ta.user_id
      WHERE ta.class_id = ? AND ta.status = 'active' AND u.status = 'active' AND u.deleted_at IS NULL`).all(lop.id) as { u: number }[])
    .map((r) => r.u).filter((u) => u !== p.userId && !daNhan.includes(u));
  const ten = e.hv.length === 1 ? e.hv[0].ten : `${e.hv.length} HV`;
  notifyLo(gv.map((userId) => ({ nhom: 'biet', userId, kind: 'hv_moi', title: `HV mới · ${ten} · ${lop.code}`, body: e.hv.length > 1 ? e.hv.map((h) => h.ten).join(', ').slice(0, 160) : null,
    entityType: 'class', entityId: lop.id, dedupKey: `hv-moi:${e.khoa}:${lop.id}`, duong: `/hoc-vien/lop/${lop.id}` })));
}

/** Sự kiện của MỘT HV (quay lại, tạm dừng, lộ trình mới): lớp = ghi danh đang học / tạm dừng mới nhất. Một câu. `tao` = ô từ thân yêu cầu. */
export function tuyenLeHv(p: Principal, loai: LoaiTuyenLe, sid: number, khoa: number, dong: readonly string[], tao: unknown): void {
  const r = db().prepare(`SELECT s.full_name AS ten, (SELECT e.class_id FROM enrollments e WHERE e.student_id = s.id AND e.status IN ('active', 'paused')
      ORDER BY e.status = 'active' DESC, e.id DESC LIMIT 1) AS lop FROM students s WHERE s.id = ?`).get(sid) as { ten: string; lop: number | null } | undefined;
  if (r?.lop) tuyenLe(p, loai, { khoa, lop: r.lop, hv: [{ id: sid, ten: r.ten }], dong, tao: docTaoViec(loai, tao) });
}

/**
 * TRONG tx: Hoàn tác thao tác khởi đầu → việc chính + việc con còn mở Dừng hẳn (hệ thống). Không có việc → một câu.
 * `tu` = lúc ghi thao tác đang hoàn tác: khoá theo HV (tạm dừng, quay lại) dùng lại qua nhiều lần — chỉ dừng việc tạo từ lần này.
 */
export function dungTuyenLe(loai: LoaiTuyenLe, khoa: number, chu: string, tu = '', boi = 0): void {
  const c = db().prepare(`SELECT id, title, progress FROM tasks WHERE tuyen_loai = ? AND tuyen_khoa = ? AND created_at >= ? AND progress NOT IN ('done', 'stopped')
      ORDER BY id DESC LIMIT 1`).get(loai, khoa, tu) as DongChinh | undefined;
  if (!c) return;
  const con = db().prepare(`SELECT id, title, progress FROM tasks WHERE parent_task_id = ? AND progress NOT IN ('done', 'stopped')`).all(c.id) as DongChinh[];
  dungViecChinh([...con, c], chu, boi);
}

/**
 * S5 N177 (PTA 08/12): Kết thúc học bình thường KHÔNG tạo việc — chỉ chuông GVCN · TVV · BPXL lớp em vừa rời (trừ người bấm). Một chuông / người / lần bấm:
 * Kết thúc hàng loạt bọc cả lô trong `gomKetThucHoc` → một chuông liệt kê các em. Câu khi xả: HV + TVV (một) · GVCN (một–hai) · CVXL (một) · chèn tin (một).
 */
let dangGomKt: { boi: number; hv: { sid: number; lop: number }[]; bo: Set<number> } | null = null;
export function gomKetThucHoc<T>(boi: number, fn: () => T): T {
  if (dangGomKt) return fn();
  const g = (dangGomKt = { boi, hv: [], bo: new Set() });
  try { return fn(); } finally { dangGomKt = null; baoKetThucHoc(g.boi, g.hv, g.bo); }
}
/** N177: người vừa nhận VIỆC dừng học của lần bấm này — không nhận thêm chuông Kết thúc học (trong `gomKetThucHoc`). */
export function boChuongKetThuc(us: readonly number[]): void {
  for (const u of us) dangGomKt?.bo.add(u);
}
/** Gọi khi em vừa Kết thúc học khỏi lớp `lop` (ghi danh vừa đóng). Ngoài lô → báo ngay. */
export function ghiKetThucHoc(boi: number, sid: number, lop: number | null | undefined): void {
  if (!TUYEN_LE.bat || !lop) return;
  if (dangGomKt) dangGomKt.hv.push({ sid, lop }); else baoKetThucHoc(boi, [{ sid, lop }]);
}
function baoKetThucHoc(boi: number, ds: readonly { sid: number; lop: number }[], bo: ReadonlySet<number> = new Set()): void {
  if (!ds.length) return;
  /* Chỉ em ĐANG kết thúc (giao dịch của em nào lỗi thì đã cuộn lại — không báo em đó). */
  const hv = db().prepare(`SELECT s.id, s.full_name AS ten, (SELECT u.id FROM users u WHERE u.id = s.consultant_user_id AND u.status = 'active' AND u.deleted_at IS NULL) AS tvv,
      c.id AS lop, c.code, c.branch_id AS cn FROM json_each(?1) j JOIN students s ON s.id = json_extract(j.value, '$.sid') JOIN classes c ON c.id = json_extract(j.value, '$.lop')
      WHERE s.status = 'finished'`).all(J(ds)) as { id: number; ten: string; tvv: number | null; lop: number; code: string; cn: number | null }[];
  if (!hv.length) return;
  const lops = [...new Set(hv.map((h) => h.lop))];
  const gvcn = phuTrachChinh(lops);
  const bpxl = boChonNhanTin(cvxlCacLop(lops));
  const theoNguoi = new Map<number, typeof hv>();
  for (const h of hv) {
    for (const u of new Set([gvcn.get(h.lop)?.id ?? null, h.tvv, bpxl(h.lop, h.cn)])) {
      if (u == null || u === boi || bo.has(u)) continue;
      const m = theoNguoi.get(u) ?? []; if (!m.some((x) => x.id === h.id)) m.push(h); theoNguoi.set(u, m);
    }
  }
  const luc = nowIso();
  notifyLo([...theoNguoi].map(([userId, m]) => {
    const lop = new Set(m.map((h) => h.code));
    const motLop = lop.size === 1 ? m[0] : null;
    return { nhom: 'biet' as const, userId, kind: 'ket_thuc_hoc', title: `Kết thúc học · ${m.length === 1 ? m[0].ten : `${m.length} HV`}${motLop ? ` · ${motLop.code}` : ''}`.slice(0, 300),
      body: m.length > 1 ? m.map((h) => (motLop ? h.ten : `${h.ten} (${h.code})`)).join(', ').slice(0, 160) : null,
      entityType: m.length === 1 ? 'student' : 'class', entityId: m.length === 1 ? m[0].id : motLop?.lop ?? null,
      dedupKey: `ket-thuc-hoc:${boi}:${luc}`, duong: m.length === 1 ? duongHoSoHocVien(m[0].id) : motLop ? `/hoc-vien/lop/${motLop.lop}` : null };
  }));
}
