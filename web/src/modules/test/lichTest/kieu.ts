import type { LoaiNhanLop, LuoiNoLop, LuotNo, PhamViLichTest } from '@shared/domain/index.ts';
import type { DongSEx } from '../keHoach/kieu.ts';

/** Trả lời của `GET /cham/lich-test` (`lichTest` ở server/src/cham/canCham.ts). */
export type LuiLich = {
  kyNang: string; hv: string[];
  tuTuan: string | null; sangTuan: string | null; tuTuanStart: string | null; sangTuanStart: string | null;
  /** Dời do vắng lần mấy (PR-MT) — `null` khi lùi lịch không vì vắng. */
  lanVang: number | null;
};
export type DongNo = {
  key: string; classId: number; classCode: string; mode: 'ielts_band' | 'ratio';
  chuongTrinh: string | null;
  kind: string; attemptNo: number | null; dotLabel: string;
  periodId: number | null; weekStart: string | null;
  kyNang: string[]; kyNangLabel: string;
  conBai: number; soHv: number; attemptIds: number[];
  /** Tiến độ: ô phải thi · ô đã có điểm của lớp ở đợt, tuần đó. */
  tong: number; daCham: number;
  han: string | null; quaHan: boolean; luiLich: LuiLich | null;
  cuaToi: boolean; duocCham: boolean; coDayLop: boolean; hrefDayDu: string;
  /** PR-VAI-a (UX-B5): tên GV đang nợ, sắp theo tên; rồi `GV chấm chéo` (Speaking Mock, T18); môn chưa phân công → "chưa phân công". */
  gvNo: string[];
  /** GD-11a: tên GV → môn nhập còn nợ ("còn chờ: GV (môn)"); người có phân công không thấy phần của chính mình. */
  gvMon: Record<string, string[]>;
  /** OV-11e (TE-7): phần của người có phân công như khối 2; `null` với Quản lý / Quản trị. `quaHan` khi có `phan` = ô của chính họ. */
  phan: PhanCuaBan | null;
};
/** LT-GON: một hàng khối Quá hạn = một lớp (`gopNoTheoLop`) — `luoi` là các lưới mở dưới hàng, `soDong` số dòng nợ đã gộp. */
export type DongNoLop = DongNo & { luoi: LuoiNoLop[]; soDong: number; luot: LuotNo[] };
/** Hàng Quá hạn chấm đang mở. `tuHang` (N602 ②): bấm từ hàng tuần của lớp → lưới thêm HV đã chấm của tuần đó, con trỏ vào ô đầu cần nhập; `lan` = bấm lần nữa. */
export type DongMo = { d: DongNoLop; viTri: number; conTro: boolean; tuHang?: LopLichTest; lan?: number };
/** OV-1b (3.5) "Phần của bạn" (kỹ năng L R W S; W1 + W2 cùng người gộp "W"). */
export type PhanCuaBan = {
  toi: { kyNang: string[]; con: number } | null;
  /** K5-11 (T18): `chamCheo` — còn lại chỉ S Mock chấm chéo, người xem là GV Speaking lớp. */
  khac: { kyNang: string[]; con: number; quaHanNgay: number | null; chamCheo?: true } | null;
};
export type LopLichTest = {
  key: string; classId: number; classCode: string; mode: 'ielts_band' | 'ratio'; branchName: string;
  /** Mã chương trình lớp + bộ môn (máy chủ, MH2) — thay danh sách 4 môn cố định. */
  chuongTrinh: string | null; boMon: string[];
  kind: string | null; dotLabel: string; kyNangTuan: string[];
  /** UI-LICH-TUAN: số em làm bài trong tuần + tách theo lượt của từng em (`MT3` 20 · `MT2` 1), lượt đông em trước. */
  soHv: number; luot: { dot: string; soHv: number; attemptId: number }[];
  tong: number; daCham: number; conBai: number; conBaiCuaToi: number;
  /** OV-11e: số bài của người xem trong hàng (có `phan`) — dải số cộng phần này thay `tong`. */
  tongCuaToi: number;
  /** OV-1b (3.5): GV — chỉ ô của chính họ quá hạn; Quản lý / Quản trị — mọi ô. */
  han: string | null; quaHan: boolean;
  /** OV-1b (3.5) "Phần của bạn" (kỹ năng L R W S); `null` với Quản lý / Quản trị — họ thấy toàn bộ qua `nhan`. */
  phan: PhanCuaBan | null;
  nhan: { loai: LoaiNhanLop; chu: string };
  moSan: boolean; hrefDayDu: string;
  /** Số bài vắng tuần này đang chờ Quản lý duyệt dời (PR-MT). */
  choDuyetDoi: number;
  /** GD-11a (⑦ A3): "Còn chờ: GV (môn)" — ô còn chờ theo người phụ trách, bỏ phần của người xem. */
  gvMon: Record<string, string[]>;
  /** PR-LT3: tuần thi của hàng — lưới mở tại chỗ đúng tuần này (khối 2 có hàng của nhiều tuần). */
  periodId: number; weekStart: string;
};
/** Dải số (UI-LICH-TUAN): đã chấm / còn phải chấm của tuần đang xem (khối 3) · quá hạn chấm = khối 1. */
/** OV-11e (TE-7): người có phân công — số của CHÍNH họ; `khac` = bài của GV khác (ghi nhạt). */
export type TongQuanLich = { daCham: number; tong: number; conPhaiCham: number; no: { bai: number; lop: number }; khac: { con: number; no: number } };
export type LichTest = {
  scopeEmpty: boolean;
  tuan: { id: number; weekStart: string; weekEnd: string } | null;
  /** Tuần đang xem = tuần của hôm nay (chỉ khi đó có khối 2). */
  laTuanNay: boolean;
  phamVi: PhamViLichTest; coPhamViRong: boolean; coPhanCong: boolean;
  lopDangLoc: { id: number; code: string } | null;
  tongQuan: TongQuanLich;
  /** Cùng dải số tách theo khung (MH4) — công tắc Fast Track · Lớp thường. */
  tongQuanKhung: Record<'ft' | 'thuong', TongQuanLich>;
  /** Khối 1 "Test quá hạn chấm" — theo hôm nay, không theo tuần đang xem. */
  no: DongNo[];
  /** Khối 3 "Lịch Test" — tuần đang xem. */
  lop: LopLichTest[];
  /** PR-MT (K2-32): MT lịch sử chưa nhập theo lớp — dòng nhắc mờ cuối trang. */
  /** SV-S-EXPERT: lượt S Ex của tuần đang xem (không vào dải số / nợ) — cột S Ex của lưới FT. */
  sEx: (DongSEx & { studentId: number; ten: string; classId: number | null })[];
  nhacLichSu: { classId: number; classCode: string; soEm: number; href: string; luot: { so: number; soEm: number; href: string }[] }[];
  /** LOC-TVV (chủ SP 28/11): TVV đang lọc (`dang`, null = mọi em) · `ds` ô chọn TVV (Head / Quản trị / CX); `null` = vai không có bộ lọc này. */
  tvv: { dang: number | null; ds: { id: number; ten: string }[] | null } | null;
  /** 40a-1: có lớp ở khối Thiếu điểm → gọi `/cham/thieu-diem`. */
  coThieuDiem: boolean;
  /** 40a-1 (N475), khi vào bằng một lớp: lớp khác còn giữ bài của HV đang học ở lớp đó. */
  lopCuCua: number[];
  /** N557: lớp liên tục chưa từng xếp Checkpoint; `xepDuoc` = người xem xếp được. */
  chuaXepCp: { classId: number; code: string; xepDuoc: boolean }[];
  /** Hàng lớp của tuần trước (và ô có hạn dời riêng) — chỉ khi xem tuần này. */
  chamTuanNay: LopLichTest[] | null;
};

/** Khoá một hàng lớp trên màn (nhớ mở/thu, React key): khối 2 có thể có hai hàng cùng lớp ở hai tuần thi khác nhau. */
export const khoaHang = (l: { key: string; periodId: number }) => `${l.periodId}:${l.key}`;
