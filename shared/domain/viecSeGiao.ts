import { coPhieu, hanBanGiaoLenh, canLopDich, type HuongLenh } from './chuyenLop.ts';
import { hanNhanTin, hanTruocTuanVao } from './baoPhTvv.ts';
import { mondayOfDate } from './week.ts';

/**
 * Đợt 13 (N367, khung v58): việc một thao tác SẼ giao nếu lưu — máy chủ dựng từ đúng hàm sinh việc, web chỉ vẽ trong hộp báo.
 * `vai` đứng trước tên ("TVV Lan"); `nguoi` thêm GV bộ môn ở dòng Bàn giao ("GV Lan"); `han` = ngày ISO.
 */
export type ViecSeGiao = { viec: string; vai: string; nguoi: string[]; han: string };
/** N401 ⑧, N493: tên việc BPXL nhận thông tin, một chỗ cho hộp báo giao việc, chuông và tiêu đề việc — cùng chữ với danh sách Công việc (`tenViecDu`). */
export const TEN_VIEC_NHAN_TIN = { chuyen_lop: 'Nhận thông tin · Chuyển lớp', doi_gv: 'Nhận thông tin · Đổi GV' } as const;

/** Nhiều HV / nhiều thao tác → một bảng: cùng việc + vai + hạn là một dòng, tên không lặp. Số việc ghi ở tiêu đề hộp = số dòng. */
export function gopViecSeGiao(ds: readonly ViecSeGiao[]): ViecSeGiao[] {
  const theo = new Map<string, ViecSeGiao>();
  for (const v of ds) {
    const k = `${v.viec}|${v.vai}|${v.han}`, co = theo.get(k);
    if (co) co.nguoi = [...new Set([...co.nguoi, ...v.nguoi])]; else theo.set(k, { ...v, nguoi: [...new Set(v.nguoi)] });
  }
  return [...theo.values()];
}

/** Đợt 25b b12: khối "việc tự giao" ở panel — mỗi hạn một dòng kèm đúng người. Một HV mà việc có nhiều hạn thì lấy người theo từng việc; một hạn thì giữ `ai`. */
export function chiaTheoHan(ds: readonly { viec: readonly ViecSeGiao[]; ai: string | null; han: string | null }[], ten: (v: ViecSeGiao) => string): { han: string | null; ai: (string | null)[] }[] {
  const dong = ds.flatMap(({ viec, ai, han }) => {
    const cac = [...new Set(viec.map((v) => v.han))];
    return cac.length > 1 ? cac.map((h) => ({ han: h as string | null, ai: viec.filter((v) => v.han === h).map(ten).join(', ') as string | null })) : [{ han: cac[0] ?? han, ai }];
  });
  return [...new Set(dong.map((x) => x.han))].sort((a, b) => (a ?? '9').localeCompare(b ?? '9')).map((h) => ({ han: h, ai: dong.filter((x) => x.han === h).map((x) => x.ai) }));
}

/** Thứ tự dòng trong hộp: các việc giữ nguyên thứ tự, cùng một việc thì hạn sớm đứng trên. */
export function xepViecSeGiao(ds: readonly ViecSeGiao[]): ViecSeGiao[] {
  const thu = [...new Set(ds.map((v) => v.viec))];
  return [...ds].sort((a, b) => thu.indexOf(a.viec) - thu.indexOf(b.viec) || a.han.localeCompare(b.han));
}

/** N390: mỗi người nhận một dòng, vai tách khỏi tên. Tên đã mang vai của mình ("GV Lan", "GVCN Lan", "Head Lan") thì giữ vai đó; còn lại theo `vai` của việc. */
export function nguoiNhan(v: Pick<ViecSeGiao, 'vai' | 'nguoi'>): { vai: string; ten: string }[] {
  return v.nguoi.map((x) => {
    const m = /^(GVCN|GV|Head) (?!chi nhánh$)(.+)$/.exec(x);
    return m ? { vai: m[1], ten: m[2] } : { vai: v.vai, ten: x };
  });
}

/** Dòng Bàn giao: GVCN + GV bộ môn cùng hạn đứng một dòng; GV khác hạn (Quản lý đặt hạn riêng cho phiếu GVCN, HV vào lớp mới khác tuần) thì dòng riêng. `gv`: [tên, hạn]. */
export function dongBanGiao(vai: string, nguoi: readonly string[], han: string, gv: readonly (readonly [string, string])[]): ViecSeGiao[] {
  const ra: ViecSeGiao[] = nguoi.length ? [{ viec: 'Bàn giao', vai, nguoi: [...nguoi], han }] : [];
  for (const [ten, h] of gv) {
    const co = ra.find((v) => v.han === h);
    if (co) co.nguoi.push(`GV ${ten}`); else ra.push({ viec: 'Bàn giao', vai: '', nguoi: [`GV ${ten}`], han: h });
  }
  return ra;
}

/** N563: BPXL của các HV chuyển "Ngay hôm nay" ở lần Chốt này: chỉ có tin, không việc.
 *  ponytail: lớp chưa có người nhận thì ghi BPXL ít việc nhất (`n.tinNgay`); trong cùng lần Chốt có HV hẹn tuần sang chính lớp đó thì tin về người vừa nhận việc ấy, có thể khác tên. */
export const tinChotLop = (n: Pick<NguonChotLop, 'tinNgay'>, dongs: readonly { huong: HuongLenh; tuan: string; lop: { nhanTin?: NhanTinLop | null } | null }[], homNay: string): string[] =>
  [...new Set(dongs.filter((d) => d.tuan <= homNay && canLopDich(d.huong) && d.lop).map((d) => (d.lop!.nhanTin?.nguoi ? d.lop!.nhanTin.tinNgay : n.tinNgay)).filter((x): x is string => !!x))];

/** Người nhận việc Nhận thông tin của một lớp chuyển đến. `nguoi` null = chia lần lượt theo `NguonChotLop.xepLich`; `hanChon` = hạn BPXL tự chọn ở việc đang mở nhận lớp này (HV vào việc đó). */
export type NhanTinLop = { /** N569: Admin của chi nhánh lớp đến; `han` = hạn việc đang mở mà HV sẽ vào, `tay` = hạn người dùng đã sửa. */ admin?: { ten: string; han: string | null; tay: boolean } | null; nguoi: string | null; /** người có tin nếu chuyển ngay (N563) */ tinNgay?: string | null; hanChon: string | null; /** Lớp có việc đang mở: tuần vào sớm nhất của HV đang ở việc đó. */ tuanMo?: string | null; /** môn vẫn GV đó dạy ở lớp đến: không bàn giao */ monCungGv: string[] };
/** Trang Cuối khoá: người nhận máy chủ đã chọn cho cả lớp (`nguonChotLop`, một lần đọc theo lô). */
export type NguonChotLop = {
  banGiao: { vai: string; nguoi: string[]; /** môn → GV bộ môn có việc */ mon: Record<string, string[]> };
  /** `nguoi` null = HV chưa có TVV, chia lần lượt theo `leadTvv`. */ hv: Record<number, { vao: string; /** môn HV phải bàn giao */ mon: string[]; vai: string; nguoi: string | null; hanChon: string | null }>;
  leadTvv: string[]; xepLich: string[]; /** Lớp chưa có người nhận: BPXL có tin nếu chuyển ngay (N563). */ tinNgay?: string | null;
};
/**
 * Cuối khoá, bấm Chốt: việc sẽ giao cho các HV CHƯA có quyết định (sửa quyết định cũ không qua hộp). Cùng luật lúc sinh việc (`raLenh`, `dongBoBaoPh`, `dongBoNhanTinLenh`),
 * hạn từ cùng hàm `hanBanGiaoLenh` / `hanTruocTuanVao` / `hanNhanTin` (BPXL, N543: theo HV vào sớm nhất của lớp). `dongs` theo thứ tự gửi (chia lần lượt theo thứ tự đó).
 */
export function viecChotLop(n: NguonChotLop, dongs: readonly { sid: number; huong: HuongLenh; tuan: string; lop: { id: number; nhanTin?: NhanTinLop | null } | null }[], homNay: string): ViecSeGiao[] {
  const co = dongs.filter((d) => coPhieu(d.huong) && n.hv[d.sid] && mondayOfDate(n.hv[d.sid].vao.slice(0, 10)) !== mondayOfDate(d.tuan));   // rời lớp trong tuần vào lớp → không việc
  if (!co.length) return [];
  const hanBg = co.map((d) => hanBanGiaoLenh({ ngay: homNay, tuanVao: d.tuan }).gvcn);
  /* GV bộ môn: hạn theo HV vào sớm nhất trong các HV người đó phải ghi (môn cùng GV ở lớp đến thì bỏ). */
  const hanGv = new Map<string, string>();
  co.forEach((d, i) => { for (const m of n.hv[d.sid].mon) if (!d.lop?.nhanTin?.monCungGv.includes(m)) for (const x of n.banGiao.mon[m] ?? []) if (!(hanGv.get(x)! <= hanBg[i])) hanGv.set(x, hanBg[i]); });
  const ra = dongBanGiao(n.banGiao.vai, n.banGiao.nguoi, [...hanBg].sort()[0], [...hanGv]);
  const sau = co.filter((d) => d.tuan > homNay && canLopDich(d.huong) && d.lop);   // "Ngay hôm nay": chỉ Bàn giao
  let iLead = 0, iXep = 0;
  for (const d of sau) {
    const h = n.hv[d.sid], nguoi = h.nguoi ?? n.leadTvv[iLead++];
    if (nguoi) ra.push({ viec: 'Trao đổi với PH', vai: h.vai, nguoi: [nguoi], han: h.hanChon ?? hanTruocTuanVao(d.tuan, homNay) });
  }
  const lop = new Map<number, ViecSeGiao>();
  for (const d of sau) {
    if (lop.has(d.lop!.id)) continue;
    const nt = d.lop!.nhanTin, tuan = sau.reduce((t, x) => (x.lop!.id === d.lop!.id && x.tuan < t ? x.tuan : t), nt?.tuanMo ?? d.tuan), nguoi = nt?.nguoi ?? n.xepLich[iXep++];
    if (nguoi) lop.set(d.lop!.id, { viec: TEN_VIEC_NHAN_TIN.chuyen_lop, vai: 'BPXL', nguoi: [nguoi], han: nt?.hanChon ?? hanNhanTin('BPXL', tuan, homNay) });
  }
  /* N569: mỗi chi nhánh lớp đến một việc của Admin, hạn theo HV vào sớm nhất. */
  const admin = new Map<string, ViecSeGiao>();
  for (const d of [...sau].sort((a, b) => a.tuan.localeCompare(b.tuan))) {
    const a = d.lop!.nhanTin?.admin, h = hanNhanTin('Admin', d.tuan, homNay);
    if (a && !admin.has(a.ten)) admin.set(a.ten, { viec: TEN_VIEC_NHAN_TIN.chuyen_lop, vai: 'Admin', nguoi: [a.ten], han: a.han && (a.tay || a.han < h) ? a.han : h });
  }
  return gopViecSeGiao([...ra, ...lop.values(), ...admin.values()]);   // nhiều lớp đến, cùng người nhận → một dòng (N240)
}
