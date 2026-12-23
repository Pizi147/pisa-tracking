import { coPhieu, hanBanGiaoLenh, canLopDich, type HuongLenh } from './chuyenLop.ts';
import { hanTruocTuanVao } from './baoPhTvv.ts';
import { mondayOfDate } from './week.ts';

/**
 * Đợt 13 (N367, khung v58): việc một thao tác SẼ giao nếu lưu — máy chủ dựng từ đúng hàm sinh việc, web chỉ vẽ trong hộp báo.
 * `vai` đứng trước tên ("TVV Lan"); `nguoi` có thể kèm nhóm chung ('GV bộ môn'); `han` = ngày ISO.
 */
export type ViecSeGiao = { viec: string; vai: string; nguoi: string[]; han: string };

/** Nhiều HV / nhiều thao tác → một bảng: cùng việc + vai + hạn là một dòng, tên không lặp. Số việc ghi ở tiêu đề hộp = số dòng. */
export function gopViecSeGiao(ds: readonly ViecSeGiao[]): ViecSeGiao[] {
  const theo = new Map<string, ViecSeGiao>();
  for (const v of ds) {
    const k = `${v.viec}|${v.vai}|${v.han}`, co = theo.get(k);
    if (co) co.nguoi = [...new Set([...co.nguoi, ...v.nguoi])]; else theo.set(k, { ...v, nguoi: [...new Set(v.nguoi)] });
  }
  return [...theo.values()];
}

/** Người nhận việc Nhận thông tin của một lớp chuyển đến: `mo` = việc đang mở nhận lớp này (HV vào việc đó). `nguoi` null = chia lần lượt theo `NguonChotLop.xepLich`. */
export type NhanTinLop = { mo: number | null; nguoi: string | null; hanChon: string | null; han: string | null };
/** Trang Cuối khoá: người nhận máy chủ đã chọn cho cả lớp (`nguonChotLop`, một lần đọc theo lô). */
export type NguonChotLop = {
  banGiao: { vai: string; nguoi: string[]; hanTay: string | null; /** phiếu đang mở sớm nhất của lớp */ hanCho: string | null };
  nguonFt: boolean; tuanFinal: string | null;
  /** `nguoi` null = HV chưa có TVV, chia lần lượt theo `leadTvv`. */ hv: Record<number, { vao: string; vai: string; nguoi: string | null; hanChon: string | null }>;
  leadTvv: string[]; xepLich: string[];
};
/**
 * Cuối khoá, bấm Chốt: việc sẽ giao cho các HV CHƯA có quyết định (sửa quyết định cũ không qua hộp). Cùng luật lúc sinh việc (`raLenh`, `dongBoBaoPh`, `dongBoNhanTinLenh`),
 * hạn từ cùng hàm `hanBanGiaoLenh` / `hanTruocTuanVao`. `dongs` theo thứ tự gửi (chia lần lượt theo thứ tự đó).
 */
export function viecChotLop(n: NguonChotLop, dongs: readonly { sid: number; huong: HuongLenh; tuan: string; lop: { id: number; nhanTin?: NhanTinLop | null } | null }[], homNay: string): ViecSeGiao[] {
  const co = dongs.filter((d) => coPhieu(d.huong) && n.hv[d.sid] && mondayOfDate(n.hv[d.sid].vao.slice(0, 10)) !== mondayOfDate(d.tuan));   // rời lớp trong tuần vào lớp → không việc
  if (!co.length) return [];
  const hanBg = co.map((d) => hanBanGiaoLenh({ nguonFt: n.nguonFt, boiCanh: n.nguonFt ? 'giua-khoa' : 'cuoi-khoa', tuanFinal: n.tuanFinal, ngay: homNay, tuanVao: d.tuan }).gvcn);
  const ra: ViecSeGiao[] = n.banGiao.nguoi.length ? [{ viec: 'Bàn giao', vai: n.banGiao.vai, nguoi: n.banGiao.nguoi, han: n.banGiao.hanTay ?? [...hanBg, ...(n.banGiao.hanCho ? [n.banGiao.hanCho] : [])].sort()[0] }] : [];
  const sau = co.filter((d) => d.tuan > homNay && canLopDich(d.huong) && d.lop);   // "Ngay hôm nay": chỉ Bàn giao
  let iLead = 0, iXep = 0;
  for (const d of sau) {
    const h = n.hv[d.sid], nguoi = h.nguoi ?? n.leadTvv[iLead++];
    if (nguoi) ra.push({ viec: 'Trao đổi với PH', vai: h.vai, nguoi: [nguoi], han: h.hanChon ?? hanTruocTuanVao(d.tuan, homNay) });
  }
  const lop = new Map<number, { khoa: string; nguoi: string; nt?: NhanTinLop | null; han: string }>();
  for (const d of sau) {
    const han = hanTruocTuanVao(d.tuan, homNay), cu = lop.get(d.lop!.id), nt = d.lop!.nhanTin;
    if (cu) { if (han < cu.han) cu.han = han; continue; }
    const nguoi = nt?.nguoi ?? n.xepLich[iXep++];
    if (nguoi) lop.set(d.lop!.id, { khoa: nt?.mo ? `v${nt.mo}` : nguoi, nguoi, nt, han });
  }
  /* Nhiều lớp đến cùng lượt, cùng người nhận → một việc, hạn theo HV vào sớm nhất (N240, N333). */
  const viec = new Map<string, ViecSeGiao>();
  for (const x of lop.values()) {
    const som = [x.han, ...(x.nt?.mo && x.nt.han ? [x.nt.han] : [])].sort()[0], han = x.nt?.hanChon ?? (som > homNay ? som : homNay), v = viec.get(x.khoa);
    if (!v) viec.set(x.khoa, { viec: 'Nhận thông tin', vai: 'BPXL', nguoi: [x.nguoi], han }); else if (han < v.han) v.han = han;
  }
  return gopViecSeGiao([...ra, ...viec.values()]);
}
