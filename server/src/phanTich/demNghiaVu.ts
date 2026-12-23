/**
 * ĐẾM SỔ NGHĨA VỤ (spec `2026-11-09-so-nghia-vu-design.md` mục 1.3 · 1.6 · 1.7): mọi nơi (Phân tích GV, hồ sơ GV, Tổng quan — PR-2) đọc 3 số
 * Đúng hạn · Làm muộn · Chưa làm qua các hàm này. `xong_luc` là ngày; làm trễ GIỜ trong ngày hạn thì kèm giờ (`YYYY-MM-DD HH:MM`, N326). Trạng thái tính lúc đọc từ `han` / `han_goc` / `tuan` / `xong_luc`; mốc W4 OCT CHỈ áp ở `trangThai`.
 */
import { db } from '../db.ts';
import { demoToday } from '../demoConfig.ts';
import { truocMoc } from './soNghiaVu.ts';
import { laPhanGv, nguoiVai, vaiCua } from './vaiNghiaVu.ts';

export type So3 = { dung: number; muon: number; chua: number };
export type TrangThaiNv = 'dung' | 'muon' | 'chua' | 'chua-toi';
/**
 * `chiNhanh`: một chi nhánh · nhiều (hồ sơ GV: phạm vi người xem) · null = mọi chi nhánh. `khung` (Phân tích GV): bài / việc của lớp khung đó; việc không
 * gắn lớp theo lớp cuối của HV (`KHUNG_SQL`, một khung); vắng = mọi khung. `nguoi`: chỉ dòng của người đó (+ bài S chéo chung của chi nhánh) — đọc theo chỉ mục (nguoi, han).
 */
type Q = { chiNhanh: number | readonly number[] | null; tu: string; den: string; loai: 'bai' | 'viec'; homNay: string; khung?: 'ft' | 'thuong' | null; nguoi?: number };

const ngayCach = (tu: string, den: string) => Math.round((Date.parse(`${den.slice(0, 10)}T00:00:00Z`) - Date.parse(`${tu.slice(0, 10)}T00:00:00Z`)) / 86_400_000);

/**
 * Bốn ô (spec 1.3): xong ≤ hạn hiện tại → Đúng hạn; xong sau → Làm muộn; chưa xong và hôm nay > hạn → Chưa làm; còn lại → Chưa tới hạn.
 * Mốc (spec 1.6): đã xong mà hạn gốc (bài: Thứ Hai tuần thi) trước thứ Hai W4 OCT 2026 → Đúng hạn. Chưa xong thì mốc không cứu.
 */
export function trangThai(d: { han: string | null; hanGoc?: string | null; tuan?: string | null; xongLuc: string | null }, homNay: string): TrangThaiNv {
  if (!d.han) return 'chua-toi';
  if (d.xongLuc) return d.xongLuc <= d.han || truocMoc(d.tuan ?? d.hanGoc ?? d.han) ? 'dung' : 'muon';
  return homNay > d.han ? 'chua' : 'chua-toi';
}

export type DongDoc = { khoa: string; loai: string; kieu: string; chi_nhanh: number; lop: number | null; hoc_vien: number | null; nguoi: number | null; s_cheo: number;
  pc_nhap_sau: number; han_goc: string | null; han: string | null; tuan: string | null; xong_luc: string | null; nguoi_lam: number | null };
export const COT_DOC = 'khoa, loai, kieu, chi_nhanh, lop, hoc_vien, nguoi, s_cheo, pc_nhap_sau, han_goc, han, tuan, xong_luc, nguoi_lam';
const tt = (r: DongDoc, homNay: string) => trangThai({ han: r.han, hanGoc: r.han_goc, tuan: r.tuan, xongLuc: r.xong_luc }, homNay);

/**
 * GV có kỹ năng S (hồ sơ GV) có vai giáo viên ở chi nhánh — TẠI NGÀY HẠN (lịch sử `user_skill_lich_su`, chủ SP 10/11; người chưa có dòng lịch sử nào:
 * kỹ năng hiện tại). Bỏ S → bài hạn sau ngày bỏ không còn tính cho người đó; bài đã quá hạn trước vẫn tính. Một câu cho mọi chi nhánh của các dòng.
 * ponytail: vai giáo viên ở chi nhánh đọc theo HIỆN TẠI (`user_roles` không có lịch sử) — GV rời chi nhánh thôi bị tính bài S chéo cũ; cần lịch sử vai thì thêm.
 */
function nhomS(cns: readonly number[]): (cn: number, ngay: string) => number[] {
  if (!cns.length) return () => [];
  /* 2.5 (chủ SP 13/11): MỘT định nghĩa GV Speaking (N7, `laGvSpeaking`) — thêm người đang dạy S một lớp FT ở ngày hạn (`pc` = 1; `den` của phân công
     tính cả ngày đó), không chỉ kỹ năng hồ sơ. */
  const rows = db().prepare(`SELECT ur.branch_id AS cn, ur.user_id AS gv, l.tu AS tu, l.den AS den, (us.user_id IS NOT NULL) AS hien_co, 0 AS pc
      FROM user_roles ur JOIN roles r ON r.id = ur.role_id AND r.key = 'teacher'
      LEFT JOIN user_skill_lich_su l ON l.user_id = ur.user_id AND l.skill = 'speaking'
      LEFT JOIN user_skills us ON us.user_id = ur.user_id AND us.skill = 'speaking'
     WHERE ur.status = 'active' AND ur.branch_id IN (SELECT value FROM json_each(?))
    UNION ALL SELECT ur.branch_id, ur.user_id, ta.effective_from, ta.effective_to, 0, 1
      FROM user_roles ur JOIN roles r ON r.id = ur.role_id AND r.key = 'teacher'
      JOIN teacher_assignments ta ON ta.user_id = ur.user_id AND ta.skill = 'speaking' AND ta.status IN ('active', 'ended')
      JOIN classes c ON c.id = ta.class_id AND c.is_fast_track = 1
     WHERE ur.status = 'active' AND ur.branch_id IN (SELECT value FROM json_each(?))`).all(JSON.stringify([...new Set(cns)]), JSON.stringify([...new Set(cns)])) as any[];
  const co = (r: any, ngay: string) => (r.pc ? r.tu <= ngay && (!r.den || r.den >= ngay) : r.tu != null ? r.tu <= ngay && (!r.den || r.den > ngay) : !!r.hien_co);
  return (cn, ngay) => [...new Set(rows.filter((r) => r.cn === cn && co(r, ngay)).map((r) => r.gv as number))];
}

/**
 * Dòng đang tính (không `khong_tinh`) có hạn trong kỳ — một câu. Theo chỉ mục (chi_nhanh, han): mọi chi nhánh = `chi_nhanh IN (mọi chi nhánh)` (không quét
 * cả bảng). Có `nguoi`: hai nhánh UNION ALL theo chỉ mục (nguoi, han) — dòng của người đó + dòng S chéo chưa ai nhận (`nguoi IS NULL`).
 */
function docKy(q: Omit<Q, 'loai'> & { loai: Q['loai'] | 'bai-viec' }): DongDoc[] {
  const cn = q.chiNhanh == null ? null : JSON.stringify(typeof q.chiNhanh === 'number' ? [q.chiNhanh] : q.chiNhanh);
  /* GIAM-DOC-HSGV: 'bai-viec' = bài + việc một câu (hồ sơ GV, Phân tích GV đọc cả hai số) — tách theo `loai` sau khi đọc.
     N234 (chủ SP 16/12): Báo cáo PH (`bcph`) là một VIỆC — đọc cùng 'viec' (dòng sổ vẫn loại riêng: không vào quá hạn / tự đóng 30 ngày của việc). */
  const dk = `${q.loai === 'bai-viec' ? `n.loai IN ('bai', 'viec', 'bcph')` : q.loai === 'viec' ? `n.loai IN ('viec', 'bcph')` : 'n.loai = ?'} AND n.khong_tinh IS NULL AND n.han BETWEEN ? AND ?
    AND n.chi_nhanh IN (${cn ? 'SELECT value FROM json_each(?)' : 'SELECT id FROM branches'})
    ${q.khung ? `AND ${KHUNG_SQL}` : ''}`;
  const tham = [...(q.loai === 'bai' ? [q.loai] : []), q.tu, q.den, ...(cn ? [cn] : []), ...(q.khung ? [q.khung === 'ft' ? 1 : 0] : [])];
  if (q.nguoi == null) return phanGv(db().prepare(`SELECT ${COT_DOC} FROM nghia_vu n WHERE ${dk}`).all(...tham) as DongDoc[]);
  return phanGv(db().prepare(`SELECT ${COT_DOC} FROM nghia_vu n WHERE n.nguoi = ? AND ${dk}
      UNION ALL SELECT ${COT_DOC} FROM nghia_vu n WHERE n.nguoi IS NULL AND n.s_cheo = 1 AND ${dk}`).all(q.nguoi, ...tham, ...tham) as DongDoc[]);
}
/**
 * Khung của dòng (PTA 02/12 B): lớp của dòng; việc không lớp → lớp cuối của HV (ghi danh mới nhất) — một việc một khung, không đếm ở cả FT lẫn thường.
 * Không lớp, không HV → FT. Tham số `?` = 1 (FT) / 0 (thường).
 */
const KHUNG_SQL = `COALESCE((SELECT k.is_fast_track FROM classes k WHERE k.id = COALESCE(n.lop,
    (SELECT e.class_id FROM enrollments e WHERE e.student_id = n.hoc_vien ORDER BY e.id DESC LIMIT 1))), 1) = ?`;
/**
 * Phần GV (PTA 02/12 A · C): dòng có người chỉ tính khi vai của dòng (`vaiCua` — CHÍNH hàm cột vai của Bảng vận hành) là GV / GVCN; việc của người ở vai khác
 * (Head xác nhận PA, TVV báo PH…) thuộc Bảng vận hành, không vào tab Giáo viên / hồ sơ GV. Dòng không người (S chéo chung, Chưa phân công) giữ. +1 câu khi có dòng việc.
 */
function phanGv(rows: DongDoc[]): DongDoc[] {
  const viec = rows.filter((r) => r.loai !== 'bai' && r.nguoi != null);
  if (!viec.length) return rows;
  const ai = nguoiVai([...new Set(viec.map((r) => r.nguoi!))], [...new Set(viec.map((r) => r.chi_nhanh))]);
  return rows.filter((r) => r.loai === 'bai' || r.nguoi == null || laPhanGv(vaiCua(ai, r.nguoi, r.chi_nhanh, r.loai, r.kieu)));
}

/** Người chịu dòng (spec 1.2): người đã ghi; S chéo chưa ai nhận → mọi GV có S của chi nhánh tại ngày hạn; chưa phân công → không ai. */
function nguoiCua(rows: readonly DongDoc[]): (r: DongDoc) => number[] {
  const s = nhomS(rows.some((r) => r.s_cheo && r.nguoi == null) ? rows.filter((r) => r.s_cheo && r.nguoi == null).map((r) => r.chi_nhanh) : []);
  return (r) => (r.nguoi != null ? [r.nguoi] : r.s_cheo ? s(r.chi_nhanh, r.han!) : []);
}
/** Dòng S chéo chưa ai nhận — đếm riêng ("+ n S chéo chung", chủ SP 10/11), không cộng vào 3 số riêng. */
const sChung = (r: DongDoc) => !!r.s_cheo && r.nguoi == null;

/**
 * 3 số RIÊNG của mỗi người trong kỳ + `sChung` = số bài S chéo chung chưa làm (mọi GV có S cùng số; hiển thị dòng phụ). `chiNhanh = null` → mọi chi nhánh,
 * một người một dòng (tổng). ≤ 2 câu.
 */
export function demTheoNguoi(q: Q): Map<number, So3 & { sChung: number }> {
  return demDong(docKy(q), q);
}
type DemNguoi = Map<number, So3 & { sChung: number }>;
/** `demTheoNguoi` cho bài VÀ việc (+ Báo cáo PH — N234) — một câu đọc sổ (GIAM-DOC-HSGV), cùng luật đếm từng loại. */
export function demTheoNguoiHaiLoai(q: Omit<Q, 'loai'>): { bai: DemNguoi; viec: DemNguoi } {
  const rows = docKy({ ...q, loai: 'bai-viec' });
  return { bai: demDong(rows.filter((r) => r.loai === 'bai'), q), viec: demDong(rows.filter((r) => r.loai !== 'bai'), q) };
}
function demDong(rows: readonly DongDoc[], q: Pick<Q, 'homNay' | 'nguoi'>): Map<number, So3 & { sChung: number }> {
  const ai = nguoiCua(rows);
  const out = new Map<number, So3 & { sChung: number }>();
  for (const r of rows) {
    const t = tt(r, q.homNay);
    if (t === 'chua-toi') continue;
    for (const g of ai(r)) {
      if (q.nguoi != null && g !== q.nguoi) continue;
      const x = out.get(g) ?? out.set(g, { dung: 0, muon: 0, chua: 0, sChung: 0 }).get(g)!;
      if (sChung(r)) { if (t === 'chua') x.sChung += 1; } else x[t] += 1;
    }
  }
  return out;
}

export type DongNvXem = {
  khoa: string; loai: string; kieu: string; chiNhanh: number; lop: number | null; hocVien: number | null; sCheo: boolean; pcNhapSau: boolean;
  han: string; hanGoc: string | null; tuan: string | null; xongLuc: string | null; nguoiLam: number | null; trangThai: Exclude<TrangThaiNv, 'chua-toi'>;
  /** Bài S chéo chưa ai nhận (của cả nhóm GV có S — không vào 3 số riêng; panel nhóm riêng "S chéo chung"). */
  sChung: boolean;
  /** Làm muộn: số ngày muộn · Chưa làm: số ngày quá hạn. */
  soNgay: number | null;
};
export const xem = (r: DongDoc, t: Exclude<TrangThaiNv, 'chua-toi'>, homNay: string): DongNvXem => ({
  khoa: r.khoa, loai: r.loai, kieu: r.kieu, chiNhanh: r.chi_nhanh, lop: r.lop, hocVien: r.hoc_vien, sCheo: !!r.s_cheo, pcNhapSau: !!r.pc_nhap_sau,
  han: r.han!, hanGoc: r.han_goc && r.han_goc !== r.han ? r.han_goc : null, tuan: r.tuan, xongLuc: r.xong_luc?.slice(0, 10) ?? null, nguoiLam: r.nguoi_lam, trangThai: t, sChung: sChung(r),
  soNgay: t === 'muon' ? ngayCach(r.han!, r.xong_luc!) : t === 'chua' ? ngayCach(r.han!, homNay) : null,
});
const THU_TU: Record<string, number> = { chua: 0, muon: 1, dung: 2 };

/** Dòng của MỘT người trong kỳ (panel): Chưa làm trước (quá lâu nhất đầu), rồi Làm muộn, Đúng hạn. Cùng tập với `demTheoNguoi`. */
export function dongCuaNguoi(q: Q & { nguoi: number }): DongNvXem[] {
  const rows = docKy(q);
  const ai = nguoiCua(rows);
  const out: DongNvXem[] = [];
  for (const r of rows) {
    const t = tt(r, q.homNay);
    if (t !== 'chua-toi' && ai(r).includes(q.nguoi)) out.push(xem(r, t, q.homNay));
  }
  /* Trong Chưa làm: bài của người trước, bài S chéo chung sau (panel tách hai nhóm; cắt 20 dòng đầu không giấu bài của người). */
  return out.sort((a, b) => THU_TU[a.trangThai] - THU_TU[b.trangThai] || Number(a.sChung) - Number(b.sChung) || (b.soNgay ?? 0) - (a.soNgay ?? 0) || a.han.localeCompare(b.han));
}

/**
 * Dòng của MỌI người trong kỳ, bài + việc MỘT câu (Excel Giáo viên · sheet Danh sách) — cùng tập với `demTheoNguoiHaiLoai`.
 * Bài S chéo chưa ai nhận (S chéo chung, của cả nhóm GV có S) MỘT dòng `nguoi: null, sChung: true`; dòng không ai chịu (Chưa phân công) `nguoi: null`.
 */
export function dongMoiNguoi(q: Omit<Q, 'loai' | 'nguoi'>): (DongNvXem & { nguoi: number | null })[] {
  const rows = docKy({ ...q, loai: 'bai-viec' });
  const ai = nguoiCua(rows);
  const out: (DongNvXem & { nguoi: number | null })[] = [];
  for (const r of rows) {
    const t = tt(r, q.homNay);
    if (t === 'chua-toi') continue;
    const x = xem(r, t, q.homNay);
    const ds = x.sChung ? [] : ai(r);
    for (const n of ds.length ? ds : [null]) out.push({ ...x, nguoi: n });
  }
  return out.sort((a, b) => THU_TU[a.trangThai] - THU_TU[b.trangThai] || a.han.localeCompare(b.han));
}

/**
 * PTA rà #1414 — bảng GV V2 · Tất cả chi nhánh: sổ bài + việc MỘT câu cho mọi chi nhánh, đếm theo (chi nhánh, người) như `demDong` (cùng `nguoiCua`, `tt`,
 * `sChung`) + dòng Chưa phân công từng chi nhánh như `chuaPhanCong` (dòng không ai chịu). Không đọc lại sổ từng chi nhánh.
 */
export function demTheoCnNguoi(q: Omit<Q, 'loai' | 'nguoi'>): {
  dem: Map<number, { bai: DemNguoi; viec: DemNguoi }>; chuaPc: Map<number, DongNvXem[]>;
} {
  const rows = docKy({ ...q, loai: 'bai-viec' });
  const ai = nguoiCua(rows);
  const dem = new Map<number, { bai: DemNguoi; viec: DemNguoi }>();
  const chuaPc = new Map<number, DongNvXem[]>();
  for (const r of rows) {
    const t = tt(r, q.homNay);
    if (t === 'chua-toi') continue;
    const ds = ai(r);
    if (!ds.length) { (chuaPc.get(r.chi_nhanh) ?? chuaPc.set(r.chi_nhanh, []).get(r.chi_nhanh)!).push(xem(r, t, q.homNay)); continue; }
    const cn = dem.get(r.chi_nhanh) ?? dem.set(r.chi_nhanh, { bai: new Map(), viec: new Map() }).get(r.chi_nhanh)!;
    const m = r.loai === 'bai' ? cn.bai : cn.viec;   // N234: Báo cáo PH vào Việc
    for (const g of ds) {
      const x = m.get(g) ?? m.set(g, { dung: 0, muon: 0, chua: 0, sChung: 0 }).get(g)!;
      if (sChung(r)) { if (t === 'chua') x.sChung += 1; } else x[t] += 1;
    }
  }
  return { dem, chuaPc };
}

/**
 * Bài / việc không có người (spec 1.2 a, "Chưa phân công") của một chi nhánh trong kỳ — cho QL. Gồm bài S chéo chưa ai nhận mà chi nhánh không còn GV nào có
 * kỹ năng S tại ngày hạn (chủ SP 10/11).
 */
export function chuaPhanCong(chiNhanh: number, tu: string, den: string, homNay = demoToday(), khung?: 'ft' | 'thuong' | null): DongNvXem[] {
  const rows = db().prepare(`SELECT ${COT_DOC} FROM nghia_vu n WHERE chi_nhanh = ? AND han BETWEEN ? AND ? AND khong_tinh IS NULL AND nguoi IS NULL
      ${khung ? `AND ${KHUNG_SQL}` : ''}`)
    .all(chiNhanh, tu, den, ...(khung ? [khung === 'ft' ? 1 : 0] : [])) as DongDoc[];
  const ai = nguoiCua(rows);
  return rows.flatMap((r) => { const t = tt(r, homNay); return t === 'chua-toi' || ai(r).length ? [] : [xem(r, t, homNay)]; });
}
