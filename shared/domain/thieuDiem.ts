/**
 * THIẾU ĐIỂM (Đợt 40a, N484, N494): máy chủ trả danh sách phẳng, web gập ra hai góc Theo lớp / Theo GV. Đổi góc không gọi lại máy chủ.
 */
import { t } from '../i18n/index.ts';

export type HvThieu = { id: number; ten: string; /** Lớp HV đang học khi khác lớp của bài (N475). */ lopNay?: string; /** Đợt của HV này ở bài ("MT3"), chỉ khi hỏi một lớp. */ dot?: string };
/** Một dòng = lớp × tuần thi × bài × kỹ năng nhập (W1, W2 riêng) × người giữ. MT2 và MT3 của lớp cùng tuần là một dòng, `dot` = "MT3, MT2". */
export type DongThieu = {
  classId: number; lop: string; cn: number | null; khung: 'ft' | 'thuong'; tuan: string; periodId: number;
  bai: string; dot: string; kn: string; ct: string | null; gvId: number | null; gv: string | null;
  /** Speaking Mock chưa ai nhận. */ chung: boolean;
  han: string | null; /** HV của nhóm phải thi kỹ năng này. */ tong: number; hv: HvThieu[];
};
/** Một ô quá 30 ngày chưa chấm (`GET /cham/qua-30-ngay?rows=1`). `thuong` = nhập số câu đúng · `chung` = Speaking chấm chéo · `sua` = người xem chấm được · `suaLai` = chấm xong vẫn sửa được (GV cũ thì không). */
export type DongQuaHan30 = { attemptId: number; skill: string; studentId: number; ten: string; classId: number; lop: string; luot: string; tuan: string; ct: string | null;
  thuong: boolean; khung: 'ft' | 'thuong'; gvId: number | null; gv: string | null; chung: boolean; sua: boolean; suaLai: boolean;
  /** N560 ⑰: nhóm bài (lớp × môn × tuần thi) người xem đổi được người chấm; không có = tên chữ trơn. */
  doi?: { kn: string; ten: string; tuan: string; lucThi: { id: number; ten: string }; dangDay: { id: number; ten: string }; theoDangDay: boolean } };
type NguoiGiu = { gvId: number | null; ten: string; chung: boolean };
type LuotThieu = Pick<DongThieu, 'classId' | 'lop' | 'tuan' | 'periodId' | 'bai' | 'dot' | 'ct' | 'han'> & { key: string; so: number };
export type HangThieuLop = LuotThieu & { thieu: (NguoiGiu & { kn: string[] })[] };
export type HangThieuGv = NguoiGiu & { key: string; lop: string[]; so: number; chua: number; nua: number; /** Speaking tuần này. */ nay: number; han: string | null;
  luot: (LuotThieu & { kn: string[]; hv: HvThieu[] })[] };

const khoaLuot = (d: DongThieu) => `${d.classId}|${d.tuan}|${d.bai}`;
const khoaGiu = (d: DongThieu) => (d.gvId != null ? `u${d.gvId}` : d.chung ? 'chung' : 'chua-co');
const giuCua = (d: DongThieu): NguoiGiu => ({ gvId: d.gvId, chung: d.gvId == null && d.chung,
  ten: d.gvId != null ? d.gv ?? '' : d.chung ? t('Speaking chưa ai nhận') : t('Chưa có GV') });
const luotCua = (d: DongThieu): LuotThieu => ({ key: khoaLuot(d), classId: d.classId, lop: d.lop, tuan: d.tuan, periodId: d.periodId, bai: d.bai, dot: d.dot, ct: d.ct, han: null, so: 0 });
const som = (a: string | null, b: string | null) => (!a || (b && b < a) ? b : a);
const soHan = (a: string | null, b: string | null) => (a ?? '9999').localeCompare(b ?? '9999');
const nhom = <T>(ds: readonly T[], khoa: (x: T) => string): T[][] => {
  const m = new Map<string, T[]>();
  for (const x of ds) (m.get(khoa(x)) ?? m.set(khoa(x), []).get(khoa(x))!).push(x);
  return [...m.values()];
};
const cong = (ds: readonly DongThieu[]) => ds.reduce((n, d) => n + d.hv.length, 0);
const hanSom = (ds: readonly DongThieu[]) => ds.reduce<string | null>((h, d) => som(h, d.han), null);
const hvCua = (ds: readonly DongThieu[]) => [...new Map(ds.flatMap((d) => d.hv.map((h) => [h.id, h] as const))).values()];

export function gomThieuDiem(ds: readonly DongThieu[], tuanNay: string): { hv: number; bai: number; lop: HangThieuLop[]; gv: HangThieuGv[] } {
  const truoc = ds.filter((d) => d.tuan < tuanNay && d.hv.length > 0);
  const sNay = ds.filter((d) => d.tuan === tuanNay && d.kn === 'speaking' && d.hv.length > 0);   // L R W tuần này còn trong hạn: không hiện
  const lop = nhom(truoc, khoaLuot).map((g): HangThieuLop => ({ ...luotCua(g[0]), so: cong(g), han: hanSom(g),
    thieu: nhom(g, khoaGiu).map((x) => ({ ...giuCua(x[0]), kn: [...new Set(x.map((d) => d.kn))] })) }))
    .sort((a, b) => soHan(a.han, b.han) || b.so - a.so);
  const cuoi = (x: NguoiGiu) => (x.gvId != null ? 0 : x.chung ? 1 : 2);
  const gv = nhom([...truoc, ...sNay], khoaGiu).map((g): HangThieuGv => {
    const cu = g.filter((d) => d.tuan < tuanNay);
    return {
      ...giuCua(g[0]), key: khoaGiu(g[0]), lop: [...new Set(g.map((d) => d.lop))], han: hanSom(g),
      so: cong(cu), chua: cong(cu.filter((d) => d.hv.length >= d.tong)), nua: cong(cu.filter((d) => d.hv.length < d.tong)), nay: cong(g.filter((d) => d.tuan === tuanNay)),
      luot: nhom(g, khoaLuot).map((x) => ({ ...luotCua(x[0]), so: cong(x), han: hanSom(x), kn: [...new Set(x.map((d) => d.kn))], hv: hvCua(x) }))
        .sort((a, b) => soHan(a.han, b.han) || b.so - a.so),
    };
  }).sort((a, b) => cuoi(a) - cuoi(b) || b.so - a.so || b.nay - a.nay);
  return { hv: hvCua(truoc).length, bai: cong(truoc), lop, gv };
}

/** Dòng "Thiếu điểm" ở hồ sơ Lớp: HV còn thiếu ở các tuần trước, từng đợt (`periodId` = tuần gần nhất của đợt, đợt mới đứng trước), HV thiếu từ hai đợt. */
export function tomTatThieuLop(ds: readonly DongThieu[], tuanNay: string): { hv: number; /** Trong đó: HV nay học lớp khác. */ chuyen: number; tu2: number; dot: { dot: string; hv: number; periodId: number }[] } {
  const dot = new Map<string, { periodId: number; hv: Set<number> }>(), dem = new Map<number, Set<string>>(), chuyen = new Set<number>();
  for (const d of ds.filter((x) => x.tuan < tuanNay).sort((a, b) => b.tuan.localeCompare(a.tuan))) for (const h of d.hv) {
    const ten = h.dot ?? d.dot;
    (dot.get(ten) ?? dot.set(ten, { periodId: d.periodId, hv: new Set() }).get(ten)!).hv.add(h.id);
    if (h.lopNay) chuyen.add(h.id);
    (dem.get(h.id) ?? dem.set(h.id, new Set()).get(h.id)!).add(ten);
  }
  return { hv: dem.size, chuyen: chuyen.size, tu2: [...dem.values()].filter((x) => x.size > 1).length, dot: [...dot].map(([ten, x]) => ({ dot: ten, hv: x.hv.size, periodId: x.periodId })) };
}
