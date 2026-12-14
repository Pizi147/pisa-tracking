/**
 * N234 ④ (chủ SP 16/12, mockup v40-b): Admin THEO DÕI Báo cáo PH — tính khi đọc, không lưu. Một dòng = (chi nhánh, tên báo cáo, hạn): gom cả đợt mọi lớp;
 * lớp FT / Checkpoint có hạn sửa riêng → dòng riêng `hanRieng`; lớp thường gom theo tuần, hạn = ngày muộn nhất. Không nút Hoàn thành: dòng tự xong khi mọi lớp đủ (CÙNG luật "đủ" `emDuDot` với tab Báo cáo / việc GV).
 * Lớp đợt "Không cần báo cáo" (`dotCuaLop` đã bỏ) / không còn em trong đợt → không vào dòng.
 */
import { kieuLopBc, tenBaoCaoPh } from '../../../shared/domain/index.ts';
import { getConfig } from '../demoConfig.ts';
import { KHOA_MOC_BC_PH_VIEC_GV } from '../migrate/prBcPhViecGv.ts';
import { bangChiNhanhNho, nhoTheoGhi } from '../platform/mocHeThong.ts';
import type { Principal } from '../permissions.ts';
import { dotBcTheoDoi, ngayVn } from './xuatBaoCaoPh.ts';

export type LopTheoDoiBc = { id: number; ma: string; du: boolean };
/** `xong`: ngày (giờ VN) lớp cuối đủ — null khi còn lớp thiếu. */
export type DongBcPh = { key: string; chiNhanh: number; ten: string; han: string; hanRieng: boolean; lop: LopTheoDoiBc[]; thieu: number; xong: string | null };

/** Chi nhánh theo dõi của người xem theo vai (`office_admin` · "Tất cả": + Head / GĐCN / Quản trị); grant toàn hệ thống → mọi chi nhánh. */
export function cnTheoDoiBc(p: Principal, vai: readonly string[]): number[] {
  const gr = p.grants.filter((g) => vai.includes(g.roleKey));
  return gr.some((g) => g.branchId == null) ? bangChiNhanhNho().map((b) => b.id) : [...new Set(gr.map((g) => g.branchId as number))];
}
/** Trường chung của dòng ở Công việc và Đã hoàn thành: "n lớp thiếu" + tối đa 3 mã lớp thiếu "+k lớp" (chủ SP 16/12); đủ hết: "Đủ n / n lớp". */
export function truongDongBc(d: DongBcPh) {
  const thieu = d.lop.filter((l) => !l.du).map((l) => l.ma);
  return {
    key: d.key, group: 'bc_ph_dot' as const, urgency: 'normal' as const, studentId: null, studentName: `${d.lop.length} lớp`, classId: null, classCode: null,
    tieuDe: d.ten, href: '', actionLabel: '', cn: d.chiNhanh, due: d.han, count: d.lop.length,
    statusLabel: d.thieu ? `${d.thieu} lớp thiếu` : `Đủ ${d.lop.length} / ${d.lop.length} lớp`,
    contextLabel: thieu.length ? thieu.slice(0, 3).join(', ') + (thieu.length > 3 ? ` +${thieu.length - 3} lớp` : '') : null,
    ...(d.hanRieng ? { hanRieng: true as const } : {}),
  };
}

/**
 * Turso: tiến độ + tuỳ chỉnh đợt + em + bản ghi của lớp chi nhánh (`dotBcTheoDoi`); nhớ tới lần ghi kế tiếp (`nhoTheoGhi`) → badge / chuông gọi lại 0 câu.
 * ponytail: hạn chung của (chi nhánh, tên) = hạn nhiều lớp nhất (hoà: sớm nhất) — QL sửa hạn cho nửa số lớp thì dòng "chung" là nửa sớm hơn.
 * ponytail: `xong` = lần sửa cuối của lớp đủ muộn nhất (cả nháp sửa sau khi đủ) — lệch ngày chỉ khi GV sửa lại bài đã đủ.
 */
export function dongTheoDoiBcPh(cns: readonly number[], homNay: string): DongBcPh[] {
  if (!cns.length) return [];
  const batTu = getConfig(KHOA_MOC_BC_PH_VIEC_GV) || homNay;
  return nhoTheoGhi(`bc-ph-td:${[...cns].sort((a, b) => a - b).join(',')}:${batTu}`, homNay, () => {
    const nhom = new Map<string, { cn: number; ten: string; khoaTen: string; theoHan: Map<string, (LopTheoDoiBc & { luc: string; han: string })[]> }>();
    for (const { c, d, thieu, luc } of dotBcTheoDoi(cns, homNay, batTu)) {
      const kieu = kieuLopBc(c);
      const khoaTen = tenBaoCaoPh(d, kieu, d.han);   // khoá không đổi theo năm hôm nay ("Tháng 12" → "Tháng 12/2026" sang năm)
      const g = nhom.get(`${c.branch_id}|${khoaTen}`) ?? { cn: c.branch_id, ten: tenBaoCaoPh(d, kieu, homNay), khoaTen, theoHan: new Map() };
      nhom.set(`${c.branch_id}|${khoaTen}`, g);
      /* Lớp thường: gom theo tuần (tên), hạn dòng = ngày muộn nhất nhóm (kế hoạch PR-C C1); FT / Checkpoint: hạn khác → dòng riêng. */
      const ngan = kieu === 'thuong' ? '' : d.han;
      g.theoHan.set(ngan, [...(g.theoHan.get(ngan) ?? []), { id: c.id, ma: c.code, du: !thieu, luc, han: d.han }]);
    }
    const out: DongBcPh[] = [];
    for (const g of nhom.values()) {
      [...g.theoHan].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0])).forEach(([ngan, ds], i) => {
        const han = ngan || ds.reduce((a, l) => (l.han > a ? l.han : a), '');
        const thieu = ds.filter((l) => !l.du).length;
        out.push({
          key: `bc-dot:${g.cn}:${han}:${encodeURIComponent(g.khoaTen)}`, chiNhanh: g.cn, ten: g.ten, han, hanRieng: i > 0, thieu,
          lop: ds.sort((a, b) => Number(a.du) - Number(b.du) || a.ma.localeCompare(b.ma, 'vi', { numeric: true })).map(({ id, ma, du }) => ({ id, ma, du })),
          xong: thieu ? null : ngayVn(ds.reduce((a, l) => (l.luc > a ? l.luc : a), '') || `${han}T00:00:00Z`),
        });
      });
    }
    return out.sort((a, b) => a.han.localeCompare(b.han) || a.ten.localeCompare(b.ten, 'vi'));
  });
}
