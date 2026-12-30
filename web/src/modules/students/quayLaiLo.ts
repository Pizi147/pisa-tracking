import { ROUTE_KHAC, canHoiTarget, docOTarget, hanNhanTin, type MucTieuLenh, type ViecSeGiao, type ViecSinh } from '../../../../shared/domain/index.ts';
import { t } from '../../../../shared/i18n/index.ts';

/**
 * QUAY LẠI HỌC: lựa chọn của hộp → lỗi tại ô + thân gửi đi, chung cho hộp một HV (`QuayLaiHoc.tsx`) và hộp nhiều HV (`QuayLaiNhieu.tsx`, Đợt 65d câu 4).
 * Thuần (không React) để phép kiểm máy chủ chạy được; `goi` = `api` của web.
 */
export type LopDich = { id: number; code: string; ft: boolean; route: string | null; tenChuongTrinh: string | null; branchCode: string; siSo?: number;
  /** N224 ⑦: lớp FT khi em từ lớp thường — Target sẵn có (null → hỏi ô Target). */ targetSan?: MucTieuLenh | null };
export type Cach = 'hoc_tiep' | 'lo_trinh_moi';
export type ThongTin = {
  lopCu: { id: number; code: string; daKetThuc: boolean } | null;
  /** Lộ trình có Bước tiếp chờ chọn → cả hai cách làm ở panel Bước tiếp. */ cycleId: number | null;
  /** Lớp cũ đã kết thúc (hoặc chưa có) → chọn lớp. */ chonLop: boolean; lop: LopDich[]; goiYId: number | null;
  tamDung: boolean;
  /** N224 ⑦: lớp cũ là FT — chọn lớp FT không cần Target. */ nguonFt?: boolean;
  /** Đợt 53c: false = người này không đặt được KCK (ẩn ô KCK, như Chuyển lớp). */ datKck?: boolean;
  /** N224 ⑧: lộ trình gần nhất — mặc định Kỹ năng học (môn) + Lộ trình (gợi ý như Bước tiếp). `route` null = lớp thường. */
  loTrinhCuoi?: { route: string | null; mon: string[] | null; routeGoiY: string };
  /** N224 ⑥: từng cách làm được không (cùng cổng POST) + lý do khi không. */
  hocTiep: { duoc: boolean; lyDo: string | null }; loTrinhMoi: { duoc: boolean; lyDo: string | null };
  duoc: boolean; lyDo: string | null;
  /** Đợt 13 (N367): việc sẽ giao nếu Lộ trình mới ngay hôm nay, theo lớp. */ viecMoi?: Record<number, ViecSeGiao[]>;
  /** N539 ⑪: ngày bắt đầu nghỉ, chỉ khi người xem xếp được MT thêm cho lộ trình Fast Track này. */ nghiTu?: string | null;
  /** N224 ⑩: nhóm xử lý — ô Lớp chọn được lớp khác (Quay lại học + Chuyển lớp); không → chỉ lớp cũ. */ doiLop?: boolean;
  /** N273 c1: em Tạm dừng còn quyết định chuyển lớp chờ — quay lại từ tuần `tuan` trở đi thì vào `lopMa`. */
  lenhCho?: { tuan: string; lopMa: string; lopId: number } | null;
  /** N224 ⑩: hẹn đang chờ (tuần sau) — hộp mở lại đúng lựa chọn đã hẹn. */
  hen?: { tuan: string; cach: Cach; lopMoiId?: number; /** Rà #2939 ⑩-2: mã lớp đã hẹn (người xem có thể không có lớp đó trong `lop`). */ lopMa?: string | null; mucTieu?: number | string | null; thiTiep?: string | null; monDangKy?: string[] | null; route?: string; routeTen?: string; taoViec?: boolean } | null;
};
/** Một lần chọn trong hộp. `lopId` trống = lớp mặc định của HV (lớp cũ còn mở, không thì lớp gợi ý), null = đã bỏ chọn. `tuan` null = tuần này (N394: qua nửa đêm vẫn là làm ngay). */
export type LuaChon = { cach: Cach; lopId?: number | null; tuan: string | null; mucTieu: string; thi: string; mon?: string[] | null; route?: string; ten: string };

/** Rà #2939 ⑩-2: nhóm xử lý mà lớp đã hẹn không còn mở → ô trống, chọn lại (không âm thầm về lớp cũ). */
const henMatLopCua = (tt: ThongTin) => !!tt.hen?.lopMoiId && !!tt.doiLop && !tt.lop.some((l) => l.id === tt.hen!.lopMoiId);
export function luaChonDau(tt: ThongTin): LuaChon {
  const h = tt.hen;
  return { cach: h?.cach ?? (tt.hocTiep.duoc ? 'hoc_tiep' : 'lo_trinh_moi'), lopId: henMatLopCua(tt) ? null : h?.lopMoiId, tuan: h?.tuan ?? null,
    mucTieu: h?.mucTieu != null ? String(h.mucTieu) : '', thi: h?.thiTiep ?? '', mon: h?.monDangKy, route: h?.route, ten: h?.routeTen ?? '' };
}

/** Lựa chọn `v` với HV `tt`: các ô hiện ra, lỗi từng ô, thân gửi đi. `loi` = lý do chưa lưu được (dòng của HV trong hộp nhiều HV). */
export function tinhQuayLai(tt: ThongTin, v: LuaChon, homNay: string) {
  const tuan = v.tuan ?? homNay, ngay = tuan === homNay;
  const lopCuMo = !tt.chonLop && tt.lopCu ? tt.lopCu : null;
  /* Hẹn sang lớp khác: người không đổi được lớp chỉ xem (máy chủ 403). */
  const khoaHen = !!tt.hen?.lopMoiId && !tt.doiLop, henMatLop = henMatLopCua(tt);
  const lopId = v.lopId === undefined ? (tt.chonLop ? tt.goiYId : lopCuMo?.id ?? null) : v.lopId;
  /** Lớp ĐẾN khi khác lớp cũ (null = về lớp cũ). */
  const lop = tt.lop.find((l) => l.id === lopId) ?? null;
  const thieuLop = (tt.chonLop || henMatLop) && !lopId;
  const tenLop = lop?.code ?? (khoaHen ? tt.hen?.lopMa ?? '' : thieuLop ? '' : tt.lopCu?.code ?? '');
  /* Đợt 61: tuần đã chọn tới tuần của quyết định chuyển lớp → HV vào lớp của quyết định (vẫn gửi như về lớp cũ: máy chủ thi hành quyết định). */
  const lenh = lopCuMo && tt.lenhCho && tuan >= tt.lenhCho.tuan ? tt.lenhCho : null;
  const theoLenh = !lop && !thieuLop && tt.lenhCho && tuan >= tt.lenhCho.tuan ? tt.lenhCho.lopMa : null;
  /* N224 ⑦ (bấm nhầm): lớp thường → lớp FT mà em chưa có Target → hỏi Target ngay trong hộp (như Chuyển lớp); có sẵn thì máy chủ dùng Target đó. */
  const hoiTarget = !!lop && canHoiTarget(!!tt.nguonFt, lop.ft, lop.targetSan ?? null), coKck = tt.datKck !== false;
  const oTarget = hoiTarget ? docOTarget(v.mucTieu, coKck) : null;
  const moi = v.cach === 'lo_trinh_moi';
  const ft = moi ? (lop ? lop.ft : !tt.chonLop && !!tt.nguonFt) : tt.loTrinhCuoi?.route != null;
  const route = v.route ?? tt.loTrinhCuoi?.routeGoiY ?? 'LT1', khac = moi && ft && route === ROUTE_KHAC;
  const loiTen = khac && !v.ten.trim() ? t('Ghi tên lộ trình "Khác".') : null;
  const loiMon = ft && v.mon?.length === 0 ? t('Chọn ít nhất một môn.') : null;
  /** Đợt 13 (N367): Học tiếp không giao việc → không hộp. N543: hẹn tuần sau cũng giao ngay lúc lưu, hạn theo tuần đó. */
  const viec = ((moi && tt.viecMoi?.[(!ngay && !lop && lenh?.lopId) || (lopId ?? tt.lopCu?.id ?? 0)]) || []).map((x) => ({ ...x, han: hanNhanTin(x.vai, tuan, homNay) }));
  const cach = moi ? tt.loTrinhMoi : tt.hocTiep;
  const loi = !tt.duoc ? tt.lyDo ?? 'Bạn không có quyền cho học viên này quay lại học.'
    : tt.cycleId ? 'Lộ trình cũ đã có kết quả thi thật — làm tiếp ở Bước tiếp.'
    : khoaHen || (lopId && !lop && lopId !== lopCuMo?.id && !tt.doiLop) ? 'Chỉ quản lý, TVV, CX hoặc Admin cho HV quay lại học ở lớp khác.'
    : !cach.duoc ? cach.lyDo
    : thieuLop ? 'Chưa chọn lớp.' : lopId && !lop && lopId !== lopCuMo?.id ? 'Lớp không còn nhận HV, chọn lại lớp.'
    : oTarget?.loi ? 'Target chưa điền hoặc chưa đúng.' : loiTen ?? loiMon;
  const body = {
    cach: v.cach, tuan, ...(lop ? { lopMoiId: lop.id } : {}), ...(oTarget?.giaTri !== undefined ? { mucTieu: oTarget.giaTri } : {}),
    ...(v.thi ? { thiTiep: v.thi } : {}), ...(ft && v.mon !== undefined ? { monDangKy: v.mon } : {}), ...(moi && ft ? { route, ...(khac ? { routeTen: v.ten.trim() } : {}) } : {}),
  };
  return { tuan, ngay, lopCuMo, khoaHen, henMatLop, lopId, lop, thieuLop, tenLop, lenh, theoLenh, hoiTarget, coKck, oTarget, moi, ft, route, khac, loiTen, loiMon, viec, loi, body };
}

/** Ô chung của cả nhóm = hộp một HV với thông tin gộp: cách nào có HV làm được thì mở, lớp nào có HV vào được thì có, lý do riêng nằm ở dòng từng HV. */
export function gopThongTin(ds: readonly ThongTin[]): ThongTin {
  const lam = ds.filter((x) => x.duoc && !x.cycleId), co = lam.length ? lam : ds;
  const giong = <T>(f: (x: ThongTin) => T): boolean => new Set(co.map((x) => JSON.stringify(f(x) ?? null))).size <= 1;
  const cungLop = giong((x) => x.lopCu), cungLt = giong((x) => x.loTrinhCuoi);
  const lop = new Map<number, LopDich>();
  for (const x of co) for (const l of x.lop) {
    const cu = lop.get(l.id), hoi = canHoiTarget(!!x.nguonFt, l.ft, l.targetSan ?? null);
    lop.set(l.id, { ...(cu ?? l), targetSan: hoi || (cu && cu.targetSan === null) ? null : undefined });
  }
  const mot = (k: 'hocTiep' | 'loTrinhMoi') => ({ duoc: co.some((x) => x[k].duoc), lyDo: null });
  return {
    lopCu: cungLop ? co[0]?.lopCu ?? null : { id: LOP_CU_TUNG_HV, code: t('Lớp cũ của từng HV'), daKetThuc: false },
    cycleId: null, chonLop: co.every((x) => x.chonLop), goiYId: giong((x) => x.goiYId) ? co[0]?.goiYId ?? null : null, lop: [...lop.values()], tamDung: false,
    /* Có HV từ lớp thường thì lớp FT mới hỏi Target (`targetSan` null); không thì khỏi. */
    nguonFt: ![...lop.values()].some((l) => l.targetSan === null) && co.some((x) => x.nguonFt), datKck: co.every((x) => x.datKck !== false),
    loTrinhCuoi: cungLt ? co[0]?.loTrinhCuoi : { route: co.some((x) => x.loTrinhCuoi?.route != null) ? '' : null, mon: null, routeGoiY: giong((x) => x.loTrinhCuoi?.routeGoiY) ? co[0]?.loTrinhCuoi?.routeGoiY ?? '' : '' },
    hocTiep: mot('hocTiep'), loTrinhMoi: mot('loTrinhMoi'), duoc: lam.length > 0, lyDo: null, doiLop: co.some((x) => x.doiLop),
  };
}
/** Dòng "Lớp cũ của từng HV" trong ô Lớp chung → `LuaChon.lopId` để trống. */
export const LOP_CU_TUNG_HV = -1;

type Goi = { get: <T>(u: string) => Promise<T>; post: <T>(u: string, b: unknown) => Promise<T> };
/** Thông tin từng HV; HV đọc lỗi → dòng của HV đó ghi lỗi, HV khác vẫn làm được. Bốn HV một lúc. */
export async function docNhieu(ids: readonly number[], goi: Pick<Goi, 'get'>): Promise<Record<number, ThongTin>> {
  const ra: Record<number, ThongTin> = {}, con = [...ids], khong = { duoc: false, lyDo: null };
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let id = con.shift(); id !== undefined; id = con.shift()) {
      try { ra[id] = await goi.get<ThongTin>(`/students/${id}/quay-lai`); }
      catch (e: any) { ra[id] = { lopCu: null, cycleId: null, chonLop: false, lop: [], goiYId: null, tamDung: false, hocTiep: khong, loTrinhMoi: khong, duoc: false, lyDo: e?.message || 'Mất kết nối' }; }
    }
  }));
  return ra;
}

/** `loi` trống mà chưa `xong` = người dùng đóng hộp xác nhận của HV đó. */
export type KetQuaEm = { id: number; xong: boolean; hen: boolean; loi?: string; luc?: string; viecSinh?: ViecSinh[] };
/** Một lần bấm Lưu: từng HV một yêu cầu, HV lỗi không chặn HV sau. N539 ⑳: cả lần bấm = một `luot`, mỗi người nhận một tin "n HV". */
export async function luuNhieu(ds: readonly { id: number; body: { tuan: string } }[], goi: Pick<Goi, 'post'>, them: { taoViec?: false } = {}): Promise<KetQuaEm[]> {
  const luot = ds.length > 1 ? { luot: `ql-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}` } : {}, ra: KetQuaEm[] = [];
  for (const { id, body } of ds) {
    try {
      const k = await goi.post<{ hen?: string; luc?: string; viecSinh?: ViecSinh[] } | null>(`/students/${id}/quay-lai`, { ...body, ...them, ...luot });
      ra.push({ id, xong: true, hen: !!k?.hen, luc: k?.luc, viecSinh: k?.viecSinh });
    } catch (e: any) { ra.push({ id, xong: false, hen: false, ...(e?.huy ? {} : { loi: e?.message || 'Mất kết nối' }) }); }
  }
  return ra;
}
/** Hoàn tác cả lần bấm, ngược thứ tự lưu. */
export async function hoanTacNhieu(kq: readonly KetQuaEm[], goi: Pick<Goi, 'post'>): Promise<{ ok: number; loi: string }> {
  let ok = 0, loi = '';
  for (const k of kq.filter((x) => x.xong).reverse()) {
    try { await (k.hen ? goi.post(`/students/${k.id}/hen-quay-lai`, { lam: 'hoan_tac', luc: k.luc }) : goi.post(`/students/${k.id}/hoan-tac-quay-lai`, {})); ok++; }
    catch (e: any) { loi ||= e?.message || 'Mất kết nối'; }
  }
  return { ok, loi };
}
