/**
 * BẢNG VẬN HÀNH (Phân tích — spec `2026-12-02-tuyen-qua-han-design.md` mục 6 + 8, mockup v32, N122 · N123 · N92 · N88).
 * MỘT nguồn: sổ nghĩa vụ `nghia_vu` (bài + việc, mọi vai). Trạng thái tính như `trangThai` (demNghiaVu.ts) — cùng luật với Phân tích GV / hồ sơ GV;
 * việc đã xong không bao giờ là trễ hôm nay. Người = `nguoi` của dòng (người giữ lúc hạn); vai = vai NGƯỜI GIỮ việc đó (N83 / XM-3).
 * Trang: `lamMoiViec` (0 câu khi sổ mới) + MỘT câu gộp theo (chi nhánh, người, loại, kiểu) + MỘT câu tên / vai người. Panel người nạp khi mở.
 */
import { DS_JSON, db } from '../db.ts';
import { demoToday } from '../demoConfig.ts';
import { scopeFor, type Principal } from '../permissions.ts';
import { tenChiNhanhNho } from '../platform/mocHeThong.ts';
import { badRequest, forbidden } from '../util.ts';
import { COT_DOC, trangThai, xem, type DongDoc } from './demNghiaVu.ts';
import { dongPanelSo } from './giaoVien.ts';
import { lamMoiViec, MOC_TINH_TRE } from './soNghiaVu.ts';
import type { MetricRow } from '../worklist/metrics.ts';
import { PERMISSIONS, soTenViet, type DongViecHan, type BangVanHanhKq, type HangVh, type SoVh, type VaiVh, type ViecVh } from '../../../shared/domain/index.ts';

export type LocVh = { cn: number | null; tu: string; den: string };

/** Vai thường giữ từng kiểu việc (thứ tự ưu tiên) — vai thật = vai đầu mà người có; không có vai nào → vai cao nhất người đang có (Head giữ thay khi lùi). */
const VAI_KIEU: Record<string, readonly VaiVh[]> = {
  xac_nhan_pa: ['Head', 'GV'],
  ban_giao: ['GVCN'], yt_xu_ly: ['GVCN'], yt_thuc_hien: ['GVCN'], yt_hoi_tinh_hinh: ['GVCN'], yt_tra_lai: ['GVCN'], phoi_hop_sos: ['GVCN'], thi_that: ['GVCN'], khai_bac: ['GVCN'],
  bao_ph_yt: ['TVV'], phoi_hop_tvv: ['TVV'], bo_sung_ho_so: ['TVV'],
  meeting_xep_lich: ['BPXL', 'TVV'], nhan_tin: ['BPXL', 'TVV'],
  meeting_ket_qua: ['CX', 'GĐCN'],
  buoc_tiep: ['Head'], bc_ph_qua_han: ['Head'],
};
/** Bài chấm + việc học thuật (Case, PA, Mini test…) → GV. */
const vaiKieu = (loai: string, kieu: string): readonly VaiVh[] => (loai === 'bai' ? ['GV'] : VAI_KIEU[kieu] ?? ['GV']);
const ROLE_VAI: Record<string, VaiVh> = { manager: 'Head', system_admin: 'Head', branch_director: 'GĐCN', cx: 'CX', consultant: 'TVV', lead_consultant: 'TVV', scheduler: 'BPXL', teacher: 'GV' };
const THU_TU_LUI: readonly VaiVh[] = ['Head', 'GĐCN', 'CX', 'TVV', 'BPXL', 'GV'];
const CO_VAI: Record<VaiVh, VaiVh> = { GV: 'GV', GVCN: 'GV', TVV: 'TVV', BPXL: 'BPXL', CX: 'CX', 'GĐCN': 'GĐCN', Head: 'Head' };

/**
 * Vai của một dòng: vai đầu trong `vaiKieu` mà người có (GVCN = có vai giáo viên); không khớp → vai cao nhất của người (lùi về Head…); người không còn vai → vai thường.
 * ponytail: vai đọc theo HIỆN TẠI (`user_roles` không có lịch sử) — người đã rời vai thì việc cũ tính theo vai thường của kiểu việc.
 */
export function vaiDong(loai: string, kieu: string, co: ReadonlySet<VaiVh>): VaiVh {
  const ds = vaiKieu(loai, kieu);
  return ds.find((v) => co.has(CO_VAI[v])) ?? THU_TU_LUI.find((v) => co.has(v)) ?? ds[0];
}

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

/** Tên + vai (theo chi nhánh trong phạm vi, grant toàn hệ thống tính) của các người — một câu. */
function nguoiVai(ids: readonly number[], cns: readonly number[]): Map<number, { ten: string; co: Set<VaiVh> }> {
  if (!ids.length) return new Map();
  const rows = db().prepare(`SELECT u.id, u.full_name AS ten,
      (SELECT json_group_array(r.key) FROM user_roles ur JOIN roles r ON r.id = ur.role_id
        WHERE ur.user_id = u.id AND ur.status = 'active' AND (ur.branch_id IS NULL OR ur.branch_id IN (SELECT value FROM json_each(?)))) AS vai
     FROM users u WHERE u.id IN (${DS_JSON})`).all(JSON.stringify(cns), JSON.stringify(ids)) as any[];
  return new Map(rows.map((r) => [r.id as number, { ten: String(r.ten ?? ''), co: new Set((JSON.parse(r.vai ?? '[]') as string[]).map((k) => ROLE_VAI[k]).filter(Boolean)) }]));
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
  const rows = db().prepare(`SELECT nguoi, loai, kieu,
      SUM(trong AND tt = 'dung') AS dung, SUM(trong AND tt = 'muon') AS muon, SUM(trong AND tt = 'chua') AS chua,
      SUM(CASE WHEN trong AND tt = 'muon' THEN julianday(substr(xong_luc, 1, 10)) - julianday(substr(han, 1, 10))
               WHEN trong AND tt = 'chua' THEN julianday(?1) - julianday(substr(han, 1, 10)) ELSE 0 END) AS ngay,
      SUM(tt = 'chua') AS qua_han
    FROM (SELECT n.nguoi, n.loai, n.kieu, n.han, n.xong_luc, ${TT_SQL} AS tt, (n.han BETWEEN ?4 AND ?5) AS trong FROM nghia_vu n WHERE ${DK_SQL})
    GROUP BY nguoi, loai, kieu`).all(homNay, MOC_TINH_TRE.ngay, JSON.stringify(cns), f.tu, f.den) as any[];
  const ai = nguoiVai([...new Set(rows.filter((r) => r.nguoi != null).map((r) => r.nguoi as number))], cns);
  const hang = new Map<number, HangVh>();
  let chuaGiu = 0;
  for (const r of rows) {
    if (r.nguoi == null) { chuaGiu += r.qua_han; continue; }
    const u = ai.get(r.nguoi);
    const h = hang.get(r.nguoi) ?? hang.set(r.nguoi, { id: r.nguoi, ten: u?.ten ?? '', laGv: !!u?.co.has('GV'), vai: {} }).get(r.nguoi)!;
    const v = vaiDong(r.loai, r.kieu, u?.co ?? new Set());
    const s: SoVh = h.vai[v] ?? (h.vai[v] = { dung: 0, muon: 0, chua: 0, ngayTre: 0, quaHan: 0 });
    s.dung += r.dung; s.muon += r.muon; s.chua += r.chua; s.ngayTre += Math.round(r.ngay); s.quaHan += r.qua_han;
  }
  /* Người chỉ có việc chưa tới hạn (mọi số 0) vẫn là người của chi nhánh trong khung — bỏ: bảng là người có việc đến hạn / quá hạn. */
  const ds = [...hang.values()].filter((h) => Object.values(h.vai).some((s) => s!.dung + s!.muon + s!.chua + s!.quaHan > 0)).sort((a, b) => soTenViet(a.ten, b.ten) || a.id - b.id);
  return { cn: f.cn, tenChiNhanh: f.cn != null ? tenChiNhanhNho(f.cn) ?? null : null, tu: f.tu, den: f.den, homNay, hang: ds, chuaGiu: { quaHan: chuaGiu } };
}

/**
 * Panel: việc của MỘT người (`nguoi` > 0), của dòng không người giữ (`nguoi = 0`), hoặc Đang quá hạn cả phạm vi (`nguoi` vắng). Cùng điều kiện + trạng thái với bảng
 * (`trangThai` — cùng hàm sổ). Đọc theo chỉ mục (nguoi, han) khi có người. Tên việc / HV / lớp / đường mở = `dongPanelSo` của tab Giáo viên.
 */
export function viecVanHanh(p: Principal, f: LocVh & { nguoi: number | null }): { rows: ViecVh[] } {
  const cns = phamVi(p, f.cn);
  const homNay = demoToday();
  const motNguoi = f.nguoi != null && f.nguoi > 0;
  const docRows = db().prepare(`SELECT ${COT_DOC.split(', ').map((c) => `n.${c}`).join(', ')} FROM nghia_vu n WHERE ${DK_SQL}
      ${motNguoi ? 'AND n.nguoi = ?6' : f.nguoi === 0 ? 'AND n.nguoi IS NULL' : `AND n.xong_luc IS NULL AND n.han < ?1`}`)
    .all(homNay, MOC_TINH_TRE.ngay, JSON.stringify(cns), f.tu, f.den, ...(motNguoi ? [f.nguoi] : [])) as DongDoc[];
  const ds = docRows.flatMap((r) => { const t = trangThai({ han: r.han, hanGoc: r.han_goc, tuan: r.tuan, xongLuc: r.xong_luc }, homNay); return t === 'chua-toi' ? [] : [{ r, x: xem(r, t, homNay) }]; });
  if (!ds.length) return { rows: [] };
  const ai = nguoiVai([...new Set(ds.map((d) => d.r.nguoi).filter((x): x is number => x != null))], cns);
  const panel = dongPanelSo(ds.map((d) => d.x), cns.length > 1);
  const rows: ViecVh[] = ds.map(({ r, x }, i) => {
    const dv = (panel[i].row as MetricRow & { dongViec: DongViecHan }).dongViec;
    /* Bài: "Chấm L" · đợt (mockup "Chấm L · MT2 ›"); việc: tên nhóm việc. */
    const [dot, mon] = r.loai !== 'bai' ? [null, null] : dv.ten.includes(' · ') ? dv.ten.split(' · ') : [null, dv.ten];
    return {
      khoa: x.khoa, vai: r.nguoi == null ? null : vaiDong(r.loai, r.kieu, ai.get(r.nguoi)?.co ?? new Set()), nguoi: r.nguoi, nguoiTen: r.nguoi == null ? null : ai.get(r.nguoi)?.ten ?? null,
      ten: mon ? `Chấm ${mon}` : dv.ten, phu: dot, href: dv.href, hocVien: dv.em ?? null, lop: dv.lop?.ma ?? null,
      han: x.han, xongLuc: x.xongLuc, treNgay: x.soNgay ?? 0, trangThai: x.trangThai, trongKhung: x.han >= f.tu && x.han <= f.den,
    };
  });
  /* Chưa xong (trễ nhất trước) → xong muộn → đúng hạn; cùng nhóm theo hạn. */
  const TT = { chua: 0, muon: 1, dung: 2 } as const;
  return { rows: rows.sort((a, b) => TT[a.trangThai] - TT[b.trangThai] || b.treNgay - a.treNgay || a.han.localeCompare(b.han)) };
}
