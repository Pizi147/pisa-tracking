/**
 * BẢNG VẬN HÀNH (Phân tích — spec `2026-12-02-tuyen-qua-han-design.md` mục 6, mockup v32, N122 · N123 · N92). Kiểu dữ liệu máy chủ ↔ web + phép cộng số theo vai.
 * Máy chủ trả số THÔ mỗi (người, vai); web cộng theo vai đang lọc, tính Trễ / % / Ngày trễ TB — đổi vai / xếp cột không gọi lại máy chủ.
 */
import { NHOM_VIEC, nhomCuaViec, type NhomViec } from './tongQuan.ts';

export const VAI_VH = ['GV', 'GVCN', 'TVV', 'BPXL', 'CX', 'GĐCN', 'Head'] as const;
export type VaiVh = (typeof VAI_VH)[number];

/** N234 PR-B: số của một nhóm việc (`NHOM_VIEC`) — `chua` = việc chưa xong theo khung (hạn trong khung + quá hạn từ trước khung còn mở), `quaHan` = phần đã qua hạn. */
export type SoNhomVh = { chua: number; quaHan: number };
/**
 * Số thô của một (người, vai). `dung` · `muon` · `chua` = dòng sổ có hạn TRONG khung (`chua` = quá hạn trong khung); `ngayTre` = Σ ngày trễ của muộn + chưa;
 * `quaHan` = mọi việc quá hạn còn mở (không theo khung); `nhom` = chưa làm / quá hạn theo 5 nhóm việc.
 */
export type SoVh = { dung: number; muon: number; chua: number; ngayTre: number; quaHan: number; nhom: Record<NhomViec, SoNhomVh> };
/** `laGv`: có vai giáo viên — tên là link hồ sơ GV (hồ sơ chỉ mở cho GV); người khác tên chữ thường. */
export type HangVh = { id: number; ten: string; laGv: boolean; vai: Partial<Record<VaiVh, SoVh>> };
export type BangVanHanhKq = {
  cn: number | null; tenChiNhanh: string | null; tu: string; den: string; homNay: string;
  hang: HangVh[];
  /** Dòng sổ không có người giữ (chưa phân công, S chéo chưa ai nhận): chưa làm · quá hạn theo nhóm (N234 PR-B). */
  chuaGiu: { quaHan: number; chuaLam: number; nhom: Record<NhomViec, SoNhomVh> };
};

/** Một dòng việc trong panel (người / Đang quá hạn cả chi nhánh). */
export type ViecVh = {
  khoa: string; vai: VaiVh | null; nguoi: number | null; nguoiTen: string | null;
  ten: string; phu: string | null; href: string;
  hocVien: { id: number; ten: string } | null; lop: string | null;
  han: string; xongLuc: string | null;
  /** Ngày trễ: xong muộn → hạn tới ngày xong; chưa xong → hạn tới hôm nay; đúng hạn → 0; chưa tới hạn (`toi`) → −số ngày còn lại. */
  treNgay: number;
  /** `toi` = chưa xong, chưa tới hạn (hạn trong khung) — tab Chưa làm (N234 PR-B). */
  trangThai: 'dung' | 'muon' | 'chua' | 'toi';
  nhom: NhomViec;
  /** Hạn trong khung đang xem (tab Trễ / Đã xong); false = chỉ thuộc Đang quá hạn. */
  trongKhung: boolean;
};

export type SoVhGop = SoVh & { tre: number; xong: number; denHan: number; /** Σ chưa làm 5 nhóm. */ chuaLam: number };
export const nhomRong = (): Record<NhomViec, SoNhomVh> => Object.fromEntries(NHOM_VIEC.map((k) => [k, { chua: 0, quaHan: 0 }])) as Record<NhomViec, SoNhomVh>;
/** Nhóm của một dòng sổ — CÙNG `nhomCuaViec` của tab Công việc: bài → Chấm bài; việc / Báo cáo PH theo `kieu` (= `group`; `bao_cao_ph` → Vận hành).
 *  ponytail: sổ không lưu `nhomChuyenLop` — "Trao đổi với PH · Chuyển lớp" tính ở Ý thức thay vì Hồ sơ; thêm cột sổ nếu cần tách. */
export const nhomVh = (loai: string, kieu: string): NhomViec => (loai === 'bai' ? 'cham-diem' : nhomCuaViec({ group: kieu }));

/** Cộng số các vai (`loc` = một vai; null = mọi vai). Trễ = muộn + chưa · Đã xong = đúng + muộn · Đến hạn = đúng + muộn + chưa. */
export function gopVh(h: Pick<HangVh, 'vai'>, loc: VaiVh | null = null): SoVhGop | null {
  const ds = (Object.entries(h.vai) as [VaiVh, SoVh][]).filter(([v]) => !loc || v === loc).map(([, s]) => s);
  if (!ds.length) return null;
  const s = ds.reduce((a, x) => ({ dung: a.dung + x.dung, muon: a.muon + x.muon, chua: a.chua + x.chua, ngayTre: a.ngayTre + x.ngayTre, quaHan: a.quaHan + x.quaHan,
    nhom: Object.fromEntries(NHOM_VIEC.map((k) => [k, { chua: a.nhom[k].chua + (x.nhom?.[k]?.chua ?? 0), quaHan: a.nhom[k].quaHan + (x.nhom?.[k]?.quaHan ?? 0) }])) as Record<NhomViec, SoNhomVh> }),
  { dung: 0, muon: 0, chua: 0, ngayTre: 0, quaHan: 0, nhom: nhomRong() } as SoVh);
  return { ...s, tre: s.muon + s.chua, xong: s.dung + s.muon, denHan: s.dung + s.muon + s.chua, chuaLam: NHOM_VIEC.reduce((a, k) => a + s.nhom[k].chua, 0) };
}
/** % quá hạn (N234 ③, đặc tả mục 5): (làm muộn + đang quá hạn, hạn trong khung) ÷ việc tới hạn trong khung; không có việc tới hạn → null ("—"). */
export const ptQuaHan = (s: Pick<SoVhGop, 'tre' | 'denHan'>): number | null => (s.denHan ? s.tre / s.denHan : null);

/** Ngày trễ TB (N122 ②): Σ ngày trễ ÷ số lần trễ; không trễ → null. */
export const ngayTreTb = (s: Pick<SoVhGop, 'ngayTre' | 'tre'>): number | null => (s.tre ? s.ngayTre / s.tre : null);
/** Một số lẻ, dấu phẩy ("3,8"). */
export const so1Phay = (x: number): string => x.toFixed(1).replace('.', ',');   // band-ok: ngày trễ TB, không phải band
/** Vai của người theo thứ tự cột (vai có trong sổ). */
export const vaiCua = (h: Pick<HangVh, 'vai'>, loc: VaiVh | null = null): VaiVh[] => VAI_VH.filter((v) => h.vai[v] && (!loc || v === loc));
