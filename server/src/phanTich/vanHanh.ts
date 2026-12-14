/**
 * BẢNG VẬN HÀNH (Phân tích — spec `2026-12-02-tuyen-qua-han-design.md` mục 6 + 8, mockup v32, N122 · N123 · N92 · N88).
 * MỘT nguồn: sổ nghĩa vụ `nghia_vu` (bài + việc, mọi vai). Trạng thái tính như `trangThai` (demNghiaVu.ts) — cùng luật với Phân tích GV / hồ sơ GV;
 * việc đã xong không bao giờ là trễ hôm nay. Người = `nguoi` của dòng (người giữ lúc hạn); vai = vai NGƯỜI GIỮ việc đó (N83 / XM-3).
 * Trang: `lamMoiViec` (0 câu khi sổ mới) + MỘT câu gộp theo (chi nhánh, người, loại, kiểu) + MỘT câu tên / vai người. Panel người nạp khi mở.
 */
import { db } from '../db.ts';
import { demoToday } from '../demoConfig.ts';
import { scopeFor, type Principal } from '../permissions.ts';
import { tenChiNhanhNho } from '../platform/mocHeThong.ts';
import { badRequest, forbidden } from '../util.ts';
import { COT_DOC, trangThai, xem, type DongDoc } from './demNghiaVu.ts';
import { dongPanelSo } from './giaoVien.ts';
import { lamMoiViec, MOC_TINH_TRE } from './soNghiaVu.ts';
import { nguoiVai, vaiCua } from './vaiNghiaVu.ts';
export { vaiDong } from './vaiNghiaVu.ts';
import type { MetricRow } from '../worklist/metrics.ts';
import { NHOM_VIEC, PERMISSIONS, nhomRong, nhomVh, soTenViet, type DongViecHan, type BangVanHanhKq, type HangVh, type SoVh, type ViecVh } from '../../../shared/domain/index.ts';

export type LocVh = { cn: number | null; tu: string; den: string };


/** Phạm vi chi nhánh: như tab Giáo viên (Head, GĐCN, Quản trị — `analysis.view_teacher`). `cn = null` = mọi chi nhánh trong phạm vi. */
function phamVi(p: Principal, cn: number | null): number[] {
  const scope = scopeFor(p, PERMISSIONS.ANALYSIS_VIEW_TEACHER);
  if (scope.none) throw forbidden('Bảng vận hành dành cho Head, GĐCN và Quản trị hệ thống.');
  if (cn != null) {
    if (!scope.all && !scope.branchIds.includes(cn)) throw forbidden('Chi nhánh này nằm ngoài phạm vi bạn được xem.');
    return [cn];
  }
  return scope.all ? (db().prepare('SELECT id FROM branches').all() as any[]).map((r) => r.id as number) : [...scope.branchIds];
}


/* Trạng thái như `trangThai`: xong ≤ hạn hoặc hạn gốc trước mốc W4 OCT → đúng; xong sau → muộn; chưa xong, hôm nay > hạn → chưa (quá hạn). `?1` = hôm nay · `?2` = mốc. */
const TT_SQL = `CASE WHEN n.xong_luc IS NOT NULL THEN CASE WHEN n.xong_luc <= n.han OR (?2 <> '' AND substr(COALESCE(n.tuan, n.han_goc, n.han), 1, 10) < ?2) THEN 'dung' ELSE 'muon' END
  WHEN ?1 > n.han THEN 'chua' ELSE 'toi' END`;
/** Dòng đang tính của các chi nhánh: hạn trong khung, HOẶC chưa xong đã qua hạn (Đang quá hạn hôm nay, không theo khung — N81 (3)). Theo chỉ mục (chi_nhanh, han). */
const DK_SQL = `n.khong_tinh IS NULL AND n.chi_nhanh IN (SELECT value FROM json_each(?3)) AND (n.han BETWEEN ?4 AND ?5 OR (n.xong_luc IS NULL AND n.han < ?1))`;

/** Bảng: mỗi người một dòng, số thô mỗi vai; hàng Chưa có người giữ. ≤ 3 câu (+ `lamMoiViec` khi sổ việc cũ). */
export function bangVanHanh(p: Principal, f: LocVh): BangVanHanhKq {
  const cns = phamVi(p, f.cn);
  const homNay = demoToday();
  if (f.tu > f.den) throw badRequest('Ngày đầu phải trước ngày cuối.');
  lamMoiViec(cns, homNay);   // ghi lại sổ việc nếu có lần ghi mới — TRƯỚC câu đọc (như tab Giáo viên)
  const rows = db().prepare(`SELECT nguoi, chi_nhanh, loai, kieu,
      SUM(trong AND tt = 'dung') AS dung, SUM(trong AND tt = 'muon') AS muon, SUM(trong AND tt = 'chua') AS chua,
      SUM(CASE WHEN trong AND tt = 'muon' THEN julianday(substr(xong_luc, 1, 10)) - julianday(substr(han, 1, 10))
               WHEN trong AND tt = 'chua' THEN julianday(?1) - julianday(substr(han, 1, 10)) ELSE 0 END) AS ngay,
      SUM(tt = 'chua') AS qua_han, SUM(tt IN ('chua', 'toi')) AS chua_lam
    FROM (SELECT n.nguoi, n.chi_nhanh, n.loai, n.kieu, n.han, n.xong_luc, ${TT_SQL} AS tt, (n.han BETWEEN ?4 AND ?5) AS trong FROM nghia_vu n WHERE ${DK_SQL})
    GROUP BY nguoi, chi_nhanh, loai, kieu`).all(homNay, MOC_TINH_TRE.ngay, JSON.stringify(cns), f.tu, f.den) as any[];
  const ai = nguoiVai([...new Set(rows.filter((r) => r.nguoi != null).map((r) => r.nguoi as number))], cns);
  const hang = new Map<number, HangVh>();
  const chuaGiu = { quaHan: 0, chuaLam: 0, nhom: nhomRong() };
  for (const r of rows) {
    const k = nhomVh(r.loai, r.kieu);   // N234 PR-B: nhóm việc trên dòng đã gộp theo (loai, kieu) — không câu thêm
    if (r.nguoi == null) { chuaGiu.quaHan += r.qua_han; chuaGiu.chuaLam += r.chua_lam; chuaGiu.nhom[k].chua += r.chua_lam; chuaGiu.nhom[k].quaHan += r.qua_han; continue; }
    const u = ai.get(r.nguoi);
    const h = hang.get(r.nguoi) ?? hang.set(r.nguoi, { id: r.nguoi, ten: u?.ten ?? '', laGv: !!u?.moi.has('GV'), vai: {} }).get(r.nguoi)!;
    const v = vaiCua(ai, r.nguoi, r.chi_nhanh, r.loai, r.kieu);
    const s: SoVh = h.vai[v] ?? (h.vai[v] = { dung: 0, muon: 0, chua: 0, ngayTre: 0, quaHan: 0, nhom: nhomRong() });
    s.dung += r.dung; s.muon += r.muon; s.chua += r.chua; s.ngayTre += Math.round(r.ngay); s.quaHan += r.qua_han;
    s.nhom[k].chua += r.chua_lam; s.nhom[k].quaHan += r.qua_han;
  }
  /* N234 PR-B: người có việc chưa làm trong khung (kể cả chưa tới hạn) cũng có dòng — bảng đếm việc đang tồn; người không còn số nào thì bỏ. */
  const coSo = (s: SoVh) => s.dung + s.muon + s.chua + NHOM_VIEC.reduce((a, k) => a + s.nhom[k].chua, 0) > 0;
  const ds = [...hang.values()].filter((h) => Object.values(h.vai).some((s) => coSo(s!))).sort((a, b) => soTenViet(a.ten, b.ten) || a.id - b.id);
  return { cn: f.cn, tenChiNhanh: f.cn != null ? tenChiNhanhNho(f.cn) ?? null : null, tu: f.tu, den: f.den, homNay, hang: ds, chuaGiu };
}

/**
 * Panel: việc của MỘT người (`nguoi` > 0), của dòng không người giữ (`nguoi = 0`), hoặc việc chưa làm cả phạm vi (`nguoi` vắng — N234 PR-B, web chia tab Chưa làm · Quá hạn). Cùng điều kiện + trạng thái với bảng
 * (`trangThai` — cùng hàm sổ). Đọc theo chỉ mục (nguoi, han) khi có người. Tên việc / HV / lớp / đường mở = `dongPanelSo` của tab Giáo viên.
 */
export function viecVanHanh(p: Principal, f: LocVh & { nguoi: number | null }): { rows: ViecVh[] } {
  const cns = phamVi(p, f.cn);
  const homNay = demoToday();
  const motNguoi = f.nguoi != null && f.nguoi > 0;
  const docRows = db().prepare(`SELECT ${COT_DOC.split(', ').map((c) => `n.${c}`).join(', ')} FROM nghia_vu n WHERE ${DK_SQL}
      ${motNguoi ? 'AND n.nguoi = ?6' : f.nguoi === 0 ? 'AND n.nguoi IS NULL' : 'AND n.xong_luc IS NULL'}`)
    .all(homNay, MOC_TINH_TRE.ngay, JSON.stringify(cns), f.tu, f.den, ...(motNguoi ? [f.nguoi] : [])) as DongDoc[];
  /* N234 PR-B: việc chưa tới hạn (hạn trong khung — DK_SQL) vào tab Chưa làm; tên / đường mở dựng như việc chưa xong. */
  const ds = docRows.map((r) => { const t = trangThai({ han: r.han, hanGoc: r.han_goc, tuan: r.tuan, xongLuc: r.xong_luc }, homNay); return { r, toi: t === 'chua-toi', x: xem(r, t === 'chua-toi' ? 'chua' : t, homNay) }; });
  if (!ds.length) return { rows: [] };
  const ai = nguoiVai([...new Set(ds.map((d) => d.r.nguoi).filter((x): x is number => x != null))], cns);
  const panel = dongPanelSo(ds.map((d) => d.x), cns.length > 1);
  const rows: ViecVh[] = ds.map(({ r, x, toi }, i) => {
    const dv = (panel[i].row as MetricRow & { dongViec: DongViecHan }).dongViec;
    /* Bài: "Chấm L" · đợt (mockup "Chấm L · MT2 ›"); việc: tên nhóm việc. */
    const [dot, mon] = r.loai !== 'bai' ? [null, null] : dv.ten.includes(' · ') ? dv.ten.split(' · ') : [null, dv.ten];
    return {
      khoa: x.khoa, vai: r.nguoi == null ? null : vaiCua(ai, r.nguoi, r.chi_nhanh, r.loai, r.kieu), nguoi: r.nguoi, nguoiTen: r.nguoi == null ? null : ai.get(r.nguoi)?.ten ?? null,
      ten: mon ? `Chấm ${mon}` : dv.ten, phu: dot, href: dv.href, hocVien: dv.em ?? null, lop: dv.lop?.ma ?? null,
      han: x.han, xongLuc: x.xongLuc, treNgay: x.soNgay ?? 0, trangThai: toi ? 'toi' : x.trangThai, trongKhung: x.han >= f.tu && x.han <= f.den, nhom: nhomVh(r.loai, r.kieu),
    };
  });
  /* Quá hạn (trễ nhất trước) → chưa tới hạn (gần hạn trước) → xong muộn → đúng hạn; cùng nhóm theo hạn. */
  const TT = { chua: 0, toi: 1, muon: 2, dung: 3 } as const;
  return { rows: rows.sort((a, b) => TT[a.trangThai] - TT[b.trangThai] || b.treNgay - a.treNgay || a.han.localeCompare(b.han)) };
}
