import {
  KY_NANG_KE_HOACH, gomChip, tenMonNgan, tuanLich,
  type KyNangKH, type OKyNang, nhanBai } from '@shared/domain/index.ts';

/** Kiểu dữ liệu của Kế hoạch Test phía web — khớp `server/src/keHoach/keHoachTest.ts`. */

export type KnO = Partial<Record<KyNangKH, OKyNang>>;

export type LopKH = {
  id: number; code: string; loai: 'ft' | 'thuong'; chiNhanh: string; chuongTrinh: string | null; soHv: number;
  chuaCoLichTiep: number; hvChuaCoLich: number; tomTat: string;
  /** BPXL-2 (N57): em vắng tuần thi này (đã dời / đã huỷ — `tinVang.ts`), chỉ thông tin. */
  vangTuanNay: number;
  /** U05 (mockup V11 hàng lớp tách trường): GVCN · đợt đang chạy ("MT3 đang làm bài" / "MT1 đã xong"; lớp thường = tiến độ khoá). */
  gvcn?: string | null; dotChay?: string | null;
  /** Chủ SP 28/10: lớp GV dạy mà không xếp được (không `plan.week`) — chỉ xem. */
  chiXem?: boolean;
  /** KIEM-TAY-1011: người xem mở được hồ sơ lớp (máy chủ `attempt.view` theo lớp) — không thì mã lớp là chữ thường. */
  xemHoSo?: boolean;
  /** VAI-0 / VAI-1 (N77): CVXL đã nhận lớp (null = chưa ai). */
  xepLich?: { userId: number; ten: string } | null;
  /** N557: công tắc "Tự xếp Checkpoint" của lớp liên tục; null = lớp không có Checkpoint. */
  cpTuDong?: boolean | null;
};
export type DanhSachLop = { tieuDe: string; lop: LopKH[] };
/** BPXL-2: số đang lọc danh sách lớp (`?so=`) — dải số lặng của BPXL; "chua-xep" cũng là chip của vai khác. */
export type SoLoc = 'chua-xep' | 'vang' | 'bai' | 'luot';

/** `do`: có kỹ năng xong và còn kỹ năng phải thi (◐) · `huyPhan`: có phần thi đã huỷ (PR-XLMT). */
/** `huy` (PR-OV4a): số MT chỉ có lượt đã huỷ (id) — ô "MT2 · Đã huỷ"; `attemptId` vẫn null. */
export type DotFT = {
  attemptId: number | null; trangThaiDot: string | null; kn: KnO; lichSu?: boolean; do?: boolean; huyPhan?: boolean; huy?: number;
  /** UI-CHAM-TEST: đợt xong — Overall + kỳ vọng của lượt. */
  ovr?: number; kyVong?: number | null;
  /** N204 ①: Thứ Hai tuần gốc của lượt. */
  goc?: string | null;
};
/** SV-S-EXPERT: một lượt S Expert của em (`server/src/cham/sExpert.ts` › `DongSEx`) — `sua` đổi ngày / xoá (QL / Admin), `cham` nhập điểm. */
export type DongSEx = {
  id: number; tuan: string; ngay: string | null; diem: number | null; nhanXet: string | null;
  nguoiCham: string | null; themBoi: string | null; sua: boolean; cham: boolean;
};
/** N340: MT0 của HV như một đợt; đã huỷ → `attemptId` null + `huy`. `khongDung`: HV không còn lên FT. */
export type DotMt0 = DotFT & { khongDung: boolean };
/** `deXuat` = tuần MT0 của lớp thường (null ở lớp FT); `tuanFinalLop` để tính tuần điền sẵn theo Final của từng HV. */
export type CotMt0 = { deXuat: string | null; tuanFinalLop?: string | null };
/** `soKeTiep` (PR-MT, K4-08): chỉ ô MT này có "+ xếp" — số MT liền mạch. */
/** OV-15c (C21): ghi chú lịch thi hiện tại — chữ · ai · lúc. Khoá theo `khoaDot` (`mt4`, `progress`…). */
export type GhiChuLich = { noiDung: string; ai: string | null; luc: string };
export type HangFT = {
  studentId: number; ten: string; /** Đợt 71e: người chỉ xem lịch không có. */ dob?: string | null; ma: string; cycleId?: number | null; vaoMuon: boolean; dot: Record<number, DotFT>; soKeTiep: number;
  /** XEP-MT-NHAC (chủ SP 07/11): lộ trình thiếu MT (`thieuMt` máy chủ) — lọc "Chưa đủ MT". */
  thieuMt?: boolean;
  /** N239: tuần hoàn thành các MT không tăng dần (dữ liệu trước luật chặn) — nhãn "Lệch thứ tự MT" dưới tên. */
  lechThuTu?: boolean;
  /** BPXL-2: em vắng tuần thi này — lọc "Vắng tuần này" (cùng luật số "Vắng · n em"). */
  vangTuan?: boolean;
  /** MT0-THEO-EM, N340: MT0 của lộ trình — cột riêng trước MT1. */
  mt0?: DotMt0 | null;
  ghiChu?: Record<string, GhiChuLich>;
  sEx?: DongSEx[];
  /** Đợt 44: MT thêm (MT4.1) — hàng nhỏ dưới HV, không thành cột; `soThem` = số của MT thêm kế (null: hết 9 số / chưa có lộ trình). */
  mtThem?: (DotFT & { attemptId: number; attemptNo: number })[]; soThem?: number | null;
};
export type LuoiFTData = { classId: number; classCode: string; chiXem?: boolean; /** N340: lớp có HV có MT0 → cột MT0 trước MT1. */ cotMt0?: CotMt0 | null; /** RA-2511 (N57): false = chỉ xếp lịch nhờ vai BPXL ở lớp này — không Vắng / Huỷ điểm / thi lại / xoá MT có điểm (cờ theo lớp, không theo vai). */ diem: boolean; huy: boolean; han: boolean; cot: number[]; hang: HangFT[]; ghiChuLop?: GhiChuLich | null };

export type DotThuong = { attemptId: number | null; /** N564: tên bài theo số của HV, chỉ khi khác cột ("Checkpoint 4" ở cột Checkpoint 1). */ nhanHv?: string; kn: KnO };
/** `progress` | `final`; OV-6b2 lớp liên tục: `cp{n}` = Checkpoint n. */
export type KindThuong = string;
export type CotThuong = { kind: KindThuong; nhan: string; /** Đợt 50b: tên riêng của bài. */ tenBai?: string; deXuat: string | null; nhanDeXuat: string | null; /** Đợt 50b-2: bài không còn trong lịch lớp, HV cũ còn lượt. */ bo?: true };
export type HangThuong = {
  studentId: number; ten: string; /** Đợt 71e: người chỉ xem lịch không có. */ dob?: string | null; ma: string; dot: Partial<Record<KindThuong, DotThuong>>;
  /** PR-MT0, N340: MT0 của HV — cột riêng sau Final. */
  mt0?: DotMt0 | null;
  /** Đợt 26 (N410): HV vắng tuần này — cùng luật số "Vắng · n HV" của hàng lớp. */
  vangTuan?: boolean;
  ghiChu?: Record<string, GhiChuLich>;
};
export type LuoiThuongData = {
  classId: number; classCode: string; chiXem?: boolean; /** N340: FOU, BE, ELE → cột MT0 sau Final. */ cotMt0?: CotMt0 | null; /** RA-2511 (N57): false = chỉ xếp lịch nhờ vai BPXL ở lớp này — không Vắng / Huỷ điểm / thi lại / xoá MT có điểm (cờ theo lớp, không theo vai). */ diem: boolean; huy: boolean; han: boolean; chuongTrinh: string | null; khaiGiang: string | null; tongTuan: number | null;
  tuanHienTai: string | null; hvChuaCoLich: number; cot: CotThuong[]; hang: HangThuong[];
  /** Bộ môn của chương trình lớp (K4-16): FOU/BE/ELE 4 môn, Pre FOU `tong_hop`. */
  boMon: KyNangKH[];
  ghiChuLop?: GhiChuLich | null;
  /** Lớp liên tục: ô Checkpoint / Test HV chưa có là nút "Xếp {tuần}". */
  cpTay?: boolean;
  /** B' 6b: GV Speaking chỉ thấy ô MT0 (chấm chéo) — Giữa / Cuối khoá "—", không ghi chú theo đợt. */
  chiMt0?: boolean;
};

/** Một đợt của lớp: FT = MT{n} (MT0 = số 0), lớp thường = Giữa khoá / Cuối khoá / `mt0`. */
export type DotChon = { loai: 'ft'; attemptNo: number } | { loai: 'thuong'; kind: KindThuong; tenBai?: string };

export const nhanDot = (d: DotChon): string => (laDotMt0(d) ? 'MT0' : d.loai === 'ft' ? `MT${d.attemptNo}` : d.tenBai ?? nhanBai(khoaBaiThuong(d.kind)));
/** N340: đợt này là MT0 — khung như MT (4 kỹ năng, band) ở cả lớp thường. */
export const laDotMt0 = (d: DotChon): boolean => khoaDot(d) === 'mt0';
/** `kind` của lượt ở đợt này — trang lượt (`duongDotTest`). */
export const kindDot = (d: DotChon): string => (laDotMt0(d) ? 'mt0' : d.loai === 'ft' ? (Number.isInteger(d.attemptNo) ? 'mock' : 'mtp') : khoaBaiThuong(d.kind));
/** Khoá cột Kế hoạch (`cp2`) → khoá bài của máy chủ (`checkpoint:2`); Progress / Final giữ nguyên. */
export const khoaBaiThuong = (kind: string): string => kind.replace(/^cp(\d+)$/, 'checkpoint:$1');
export const khoaDot = (d: DotChon): string => (d.loai === 'ft' ? `mt${d.attemptNo}` : d.kind);
/** Phần định danh đợt trong body gửi máy chủ (`/xep-moi`, `/hang-loat`). */
export const thanDot = (d: DotChon) => (d.loai === 'ft' ? { attemptNo: d.attemptNo } : { kind: d.kind });

export const KY = KY_NANG_KE_HOACH;

/** Đợt của một em ở một cột. */
export function dotCuaEm(
  data: { loai: 'ft'; luoi: LuoiFTData; hang: HangFT } | { loai: 'thuong'; luoi: LuoiThuongData; hang: HangThuong },
  d: DotChon,
): { attemptId: number | null; nhanHv?: string; kn: KnO; lichSu?: boolean; do?: boolean } {
  if (laDotMt0(d)) return data.hang.mt0 ?? { attemptId: null, kn: {} };
  if (data.loai === 'ft' && d.loai === 'ft') return data.hang.dot[d.attemptNo] ?? data.hang.mtThem?.find((x) => x.attemptNo === d.attemptNo) ?? { attemptId: null, kn: {} };
  if (data.loai === 'thuong' && d.loai === 'thuong') return data.hang.dot[d.kind] ?? { attemptId: null, kn: {} };
  return { attemptId: null, kn: {} };
}

/** Em đã xong đợt này (đủ điểm mọi kỹ năng phải thi). */
export const emXongDot = (o: { attemptId: number | null; kn: KnO }): boolean => o.attemptId !== null && gomChip(o.kn).xong;

/** Tình trạng hiện có của một em bằng chữ: `L R W S · W4 OCT` (nhiều nhóm thì nối bằng " · "). */
export function chuTinhTrang(kn: KnO, ct: string | null = null): string {
  const g = gomChip(kn);
  if (g.xong) return g.tuanXong ? `Xong · ${tuanLich(g.tuanXong)}` : 'Xong';
  return g.chip.map((c) => `${c.kyNang.map((k) => tenMonNgan(ct, k)).join(' ')} · ${c.tuan ? tuanLich(c.tuan) : 'chưa xếp'}`).join(' · ');
}

/** K5-14: lớp đã chọn của ngăn Xếp nhiều MT — một state, hai tab (theo tuần / theo học viên) dùng chung. */
export type LopDaChon = [number[], import('react').Dispatch<import('react').SetStateAction<number[]>>];
