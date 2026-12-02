/**
 * KIỂU DỮ LIỆU Ý THỨC v4 phía giao diện (PR-YT4) — khớp JSON của `server/src/yThuc/xuLy.ts` (`yThucHocVien`, `xemXuLy`) và
 * `board.ts` (`bangYThucLop`). Một chỗ khai, mọi thành phần trong `modules/yThuc/` đọc từ đây.
 */
import { invalidate, invalidateDung } from '../../lib/api.ts';
/* Đường tương đối (không `@shared`): phép kiểm máy chủ nạp tệp này (R3-T5, `prCache.tests.ts`). */
import type { NhomEm, TheSosLuot, TheYeuCauDto, TrangThaiVp } from '../../../../shared/domain/index.ts';
import type { ChuKhoa } from '../../../../shared/i18n/index.ts';

export type ViPhamV4 = {
  id: number; studentId: number; studentName: string; classCode: string | null; cycleId: number | null;
  category: string; categoryLabel: string; skill: string | null; skillLabel: string | null;
  /** N82: mọi nhóm / kỹ năng; nhãn ở trên đã ghép. */ categories: string[]; skills: string[];
  occurredOn: string; reportedOn: string; reportedBy: number; reportedByName: string | null;
  /** PR-LUI-a1: `ten` = Vi phạm (dòng chính), `moTa` = Mô tả (có thể rỗng). */
  ten: string; moTa: string; description: string;
  trangThai: TrangThaiVp; nhanTrangThai: string; han: string | null; quaHanNgay: number | null; lyDoQuaHan: 'xu-ly' | 'xem' | null;
  ghiNhanLuc: string | null; ghiNhanBoiName: string | null;
  /** LG-12 / GD-19: người ghi yêu cầu GVCN xử lý · GVCN "Không xử lý" (null = chưa / đã Hoàn tác). Máy chủ cũ không trả → undefined. */
  yeuCauXuLy?: boolean; khongXuLy?: { luc: string; lyDo: string; boiName: string | null } | null;
  /** Lưu trữ (26/11): vi phạm Dừng (trước lần quay lại học) — không đếm "Trong 2 tuần", khớp `soBatBuoc` máy chủ. */
  dung?: boolean;
  /** UI-3: số tệp bằng chứng (chỉ tab HV — `yThucHocVien`). */
  soTep?: number;
};

/**
 * Sau mọi thay đổi vi phạm / lần xử lý: làm mới các danh sách đọc dữ liệu Ý thức (`pham`: xem `lamMoiYThucTheo`). S5 [NGHI] 2: + `/my-work` — ghi vi phạm
 * đổi dòng việc "Xử lý Ý thức" của lớp (số em, quá hạn); trước đây Công việc giữ dòng cũ tới 5 phút.
 */
export const lamMoiYThuc = (pham: PhamViYThuc = null) => lamMoiYThucTheo(['/violations', '/measures', '/classes', '/students', '/y-thuc', '/my-work'], pham);

/**
 * S5 (chỗ 2): đường của MỘT lớp có thể đọc Ý thức — mọi `GET /classes/:id/…` TRỪ phần điểm / người dạy (`diem-theo-luot`, `cham`, `chu-da-ghi`,
 * `ky-vong`, `teachers`: không đọc bảng Ý thức). Đường lớp mới đọc Ý thức → thêm vào đây.
 */
const LOP_DOC_Y_THUC = ['roster', 'overview', 'ho-so', 'y-thuc', 'violations', 'phoi-hop-sos', 'viec-theo-em', 'bao-cao-ph', 'issue-board',
  'danh-gia-dau-ra', 'can-ho-tro', 'phan-tich-lop', 'ket-qua-dau-ra', 'gop-y', 'progress', 'tong-ket', 'transition', 'xoa-ket-thuc', 'sua-ca-lop'] as const;
/** Ý thức đổi ở đâu: `classId` = một lớp; `studentIds` = các em. Thiếu (lô nhiều lớp, không rõ lớp) → làm mới rộng như cũ. */
export type PhamViYThuc = { classId?: number | null; studentIds?: readonly (number | null | undefined)[] } | null;
/**
 * Làm mới `duong` sau một thao tác Ý thức, thu hẹp `/classes` → phần đọc Ý thức của đúng lớp (+ danh sách lớp, HV & Lớp) và `/students` → hồ sơ đúng em
 * (cả đường con của em). Không có phạm vi → đúng như cũ.
 */
export function lamMoiYThucTheo(duong: readonly string[], pham: PhamViYThuc) {
  const ids = (pham?.studentIds ?? []).filter((x): x is number => !!x);
  for (const p of duong) {
    if (p === '/classes' && pham?.classId) {
      invalidateDung('/classes'); invalidate('/hoc-vien-lop');
      for (const x of LOP_DOC_Y_THUC) invalidate(`/classes/${pham.classId}/${x}`);
    } else if (p === '/students' && ids.length) {
      for (const s of ids) { invalidateDung(`/students/${s}`); invalidate(`/students/${s}/`); }
    } else invalidate(p);
  }
}

export type BacThangDong = { kind: string; nhan: string; trangThai: 'qua' | 'khai' | 'lan-nay' | 'sau' };

export type DongThoiGianYt =
  | { loai: 'vi-pham'; id: number; studentId: number; ten: string; ngay: string; nhom: string; category: string; mon: string | null; /** N82 */ skills?: string[]; categories?: string[];
      /** v31: số tệp (📎). */ soTep?: number; viPham: string; trangThai: TrangThaiVp; nhanTrangThai: string; han: string | null; nguoiGhi: string | null;
      /** UI-2 (mockup K6): ai / lúc "Đã xem". */
      xemBoi: string | null; xemLuc: string | null; trongChuoi?: boolean; /** N126 ⑤: mã lớp lúc ghi của dòng ngoài chuỗi. */ lopCu?: string;
      /** LG-12 / GD-19: "Không xử lý" (ngày, lý do, người). */
      khongXuLy?: { luc: string; lyDo: string; boiName: string | null } | null;
      /** Lưu trữ (26/11): vi phạm Dừng. */ dung?: boolean;
      /** Y-THUC-V2: mã môn (chip) + mô tả cắt ngắn (hộp rê). */
      skill: string | null; moTa: string;
      /** TINH-HINH: "Chỉ nhắc nhở" (ngoài luật, không việc). N125: `rutLuc` = máy rút vì GV không phản hồi trả lại (không tính). */
      chiNhac?: boolean; rutLuc?: string }
  | { loai: 'xu-ly'; id: number; studentId: number; ten: string; ngay: string; nhan: string; kind: string; status: string;
      statusLabel: string; soViPham: number; nguoi: string | null; soTep: number;
      /** UI-3 (mockup K6): tên vi phạm của lần · Trao đổi với PH của lần (null = không có việc). */
      tenViPham: string[]; baoPh: BaoPhLan | null; trongChuoi?: boolean;
      /** G3-14: lần đã thu hồi — việc "Báo lại PH" của TVV (`baoPh` giữ việc gốc). */
      baoLai?: BaoPhLan | null;
      /** Y-THUC-V2: vi phạm của lần (một lần = một khối dòng). */
      viPhamIds: number[] };

/** Y-THUC-V2 — việc Trao đổi với PH của ĐÚNG lần xử lý (khớp `BaoPhLan` ở `server/src/yThuc/board.ts`). `lan` = lần ghi mới nhất của TVV. */
export type BaoPhLan = {
  id: number; trangThai: 'mo' | 'xong' | 'bo'; ngay: string | null; han: string; quaHan: boolean; daChinh: boolean; coTheGhi: boolean; coTheSuaHan?: boolean;
  soLan: number; lan: { ketQua: string; ngay: string; noiDung: string | null } | null;
};

/** TUYEN-0 (`server/src/yThuc/tuyen.ts`) — chỉ phần web đọc (khối Tuyến `KhoiTuyen.tsx`). */
export type TrangThaiBuoc = 'xong' | 'dang' | 'cho' | 'bo' | 'tam_dung';
export type BuocTuyen = {
  khoa: string; ten: string; trangThai: TrangThaiBuoc; chiTiet: string | null; nguoi: string | null; laToi: boolean;
  ngay: string | null; han: string | null; cha: string | null; cungLuc: boolean; coNoiDung: boolean; khongQuyen: boolean; noiDung?: string;
  /** Việc lưu sẵn của bước (máy chủ `ViecBuoc`) — TUYEN-3: panel Đang theo dõi mở nội dung việc đang ở. */ viec?: { loai: string; id: number } | null;
};
export type Tuyen = {
  loai: string; khoa: string; tieuDe: string; em: { id: number; ten: string; lop: string | null };
  buoc: BuocTuyen[]; xong: number; tong: number; soDang: number; ketThuc: boolean;
  /** Tên một Head chi nhánh em (`headCua`, N74) — tuyến "đang chờ xử lý". */ head?: string | null;
  /** TUYEN-3 (mockup v27 T9): "Lần trước: {bậc} · {ngày} · đã báo PH {ngày}" — tuyến Vi phạm, người xem được Ý thức em. */ lanTruoc?: string;
  /** N91: việc chính "SOS · {HV}" của tuyến Phối hợp SOS (chỉ đường đọc một tuyến). */ cha?: ChaSos | null;
};
/** N91 (máy chủ `yThuc/sosCha.ts`). */
export type ChaSos = {
  attemptId: number; studentId: number; ten: string; phuTrach: { id: number; ten: string | null } | null;
  han: string | null; hanMacDinh: string | null; hanChon: string | null; trangThai: 'mo' | 'xong' | 'tu_xong'; xongLuc: string | null; xongBoi: string | null;
  moTa: string | null; moTaTuDong: boolean; conMo: number; coTheSua: boolean;
  /** CV-M2b: Kết quả / ghi chú việc chính (`PUT /giao-viec/sos/:lượt/chu`). */ ketQua?: { noiDung: string; suaBoi: string | null; suaLuc: string | null } | null;
  lichSu: { truong: string; cu: string | null; moi: string | null; nguoi: string | null; luc: string; ten?: string | null }[];
  /** PR SOS-chính: chi nhánh HV · người theo dõi · việc con tay · quyền thêm việc con. */
  branchId?: number | null; theoDoi?: { id: number; ten: string | null }[];
  viecCon?: { id: number; ten: string; nguoi: string | null; han: string | null; tienDo: string }[]; quanViecCon?: boolean;
};

/** TUYEN-0 `tomTat` — chuỗi chấm một tuyến (bảng nhiều em, hồ sơ). */
export type TomTuyen = { loai: string; khoa: string; tieuDe: string; em: number; xong: number; tong: number; soDang: number;
  dangO: { ten: string; nguoi: string | null; han: string | null; viec?: { loai: string; id: number } | null; laToi?: boolean; /** N84 / N102: việc của bước đang Khẩn cấp. */ khan?: boolean; /** XM KC-3: bước ngoài quyền xem nội dung → không link. */ khongQuyen?: boolean } | null; ketThuc: boolean; chuoi: TrangThaiBuoc[];
  /** TUYEN-4: ngày tuyến xong ("Xong {ngày}" ở hồ sơ). */ ketThucLuc?: string | null };

export type YThucHocVien = {
  studentId: number; ten: string; maHv: string; homNay: string;
  /** TUYEN-0: tuyến "đang chờ xử lý" của em (panel Xử lý vi phạm). */
  tuyen?: Tuyen | null;
  /** TUYEN-4 (mockup v27 T10a): chuỗi chấm mọi tuyến của em (lần xử lý, lượt Phối hợp…) — khối Vi phạm hồ sơ HV. */
  chuoiTuyen?: TomTuyen[];
  canManage: boolean; canRecord: boolean; canSuaKhai: boolean; coTheKhai: boolean;
  /** MA-QL-VIEC: QL / Quản trị áp thẳng cách khác Nâng 1 bậc (máy chủ `yThucHocVien`). */
  qlApThang?: boolean;
  /** N70: người xem sửa bậc đã khai thì gửi Head duyệt (GVCN) — Head / Quản trị áp ngay. */
  suaKhaiCanDuyet?: boolean;
  /** N70: người xem có hộp Chờ duyệt (Head / Quản trị) — hiện liên kết "Mở Chờ duyệt ›" ở dải yêu cầu chờ. */
  moHopDuyet?: boolean;
  chuoi: { nhan: string; cycleIds: number[]; soXuLy: number };
  bac: number; bacNhan: string | null; keTiep: { kind: string; nhan: string; bac: number };
  dongThang: BacThangDong[];
  /** `thang`: 'YYYY-MM' hoặc 'YYYY-MM-DD' (N70). `cho`: yêu cầu sửa bậc đang chờ Head — bậc ở đây vẫn là bậc cũ. */
  khai: { bac: number; thang: string | null; ghiChu: string; boi: string | null; luc: string; coTheSua: boolean;
    cho?: { id: number; bac: number; thang: string | null; ghiChu: string; han: string | null; nguoiXin: number | null } | null } | null;
  nhom: NhomEm | null; han: string | null; hanXem: string | null; soBatBuoc: number; soMoi: number; quaHanNgay: number | null;
  deXuat: { id: number; nhan: string; status: 'cho_duyet' | 'da_duyet'; han: string | null; quaHan: boolean } | null;
  daBaoQl: boolean;
  /** UI-3: GVCN lớp em đang học — "Người xử lý" cho người chỉ xem. */
  gvcn: string | null;
  phamVi: 'chuoi' | 'tat-ca';
  viPham: ViPhamV4[];
  macDinh: { tick: number[]; cuHon: number[] };
  dongThoiGian: DongThoiGianYt[];
  demCuoi: { tong: number; theoNhom: { nhom: string; so: number }[] };
  hang: Pick<DongEm, 'xuLyGanNhat' | 'tuChoi' | 'thuHoi' | 'baoPh'>;
  /** TINH-HINH: tình hình học tập GV ↔ TVV của em · nút Báo / Hỏi tình hình (máy chủ kiểm lại). */
  tinhHinh: TinhHinhView[]; coTheBao: boolean; coTheHoi: boolean; tvv: string | null;
};

/** TINH-HINH — khớp `server/src/yThuc/tinhHinh.ts` `TinhHinhView`. `gv_tvv` = GV báo TVV · `tvv_gvcn` = TVV hỏi GVCN. */
export type TinhHinhView = {
  id: number; studentId: number; chieu: 'gv_tvv' | 'tvv_gvcn'; noiDung: string;
  nguoiGuiId: number; nguoiGui: string | null; taoLuc: string; suaLuc: string | null;
  han: string | null; quaHan: boolean; /** `bo`: TVV bỏ việc — đã khép, không phải xong. */ trangThai: 'mo' | 'xong' | 'rut' | 'bo';
  traLoi: string | null; traLoiBoi: string | null; traLoiLuc: string | null;
  baoPh: { id: number; trangThai: 'mo' | 'xong' | 'bo'; tvv: string | null; lan: { ketQua: string; ngay: string; noiDung: string | null } | null; coTheGhi: boolean } | null;
  coTheSua: boolean; coTheTraLoi: boolean; hoanTacDuoc: boolean;
};

/** TEP-XU-LY (N116 ③): một tệp / liên kết (như `AttachmentRow` máy chủ). `href` = đường tải có kiểm quyền hoặc URL liên kết. */
export type TepDinhKem = {
  id: number; ownerType: string; ownerId: number; kind: 'file' | 'link'; displayName: string; href: string;
  mimeType: string | null; sizeBytes: number | null; uploadedBy: number; uploadedByName: string | null; createdAt: string;
};
/**
 * Khối "Tệp đính kèm" của lần xử lý — `GET /y-thuc/xu-ly/:id?kemTep=1` trả thêm hai trường này:
 *  · `tep` = tệp riêng (thêm: POST /attachments ownerType `discipline_measure`; gỡ: DELETE /attachments/:id);
 *  · `tepGop` = tệp các vi phạm trong đợt (tham chiếu), `bo` = đã bỏ khỏi lần xử lý.
 * Bỏ / lấy lại: `PATCH /discipline-measures/:id/tep-bo { tepBo: number[] }` (gửi CẢ danh sách; Hoàn tác = gửi lại danh sách cũ) → `{ tepBo, tep, tepGop }`.
 * Panel tạo (chưa có id): `GET /students/:id/y-thuc/tep-vi-pham?ids=1,2` → `TepDinhKem[]`; lưu gửi `tepBo` trong POST /students/:id/y-thuc/xu-ly.
 */
export type KhoiTepXuLy = { tep: TepDinhKem[]; tepGop: (TepDinhKem & { bo: boolean })[] };

export type XuLyView = {
  id: number; studentId: number; ten: string; kind: string; nhan: string; customName: string | null;
  /** TUYEN-0: tuyến của lần xử lý này. */
  tuyen?: Tuyen | null;
  status: string; statusLabel: string; bac: number; note: string | null;
  performedOn: string | null; nguoi: string | null; quyetLuc: string | null; createdAt: string;
  nguoiId: number | null; nguoiNgoai: string | null;
  viPham: ViPhamV4[]; soTep: number; canManage: boolean; the: TheYeuCauDto | null;
  /** TEP-XU-LY (N116 ③): id tệp vi phạm trong đợt đã bỏ khỏi khối Tệp (`KhoiTepXuLy`). */
  tepBo: number[];
  /** PR-LUI-a1: Sửa vi phạm · LUAT-5: Thu hồi… (quyền do máy chủ tính). `lanSau` = tên lần sau (còn thì chưa thu hồi được); `bacVe` = bậc sau khi thu hồi. */
  coTheSua: boolean; coTheThuHoi: boolean; lanSau: string | null; bacVe: number | null; chuaXuLy: ViPhamV4[];
  /** LUAT-5: thẻ thu hồi mới nhất — chờ QL / QL từ chối (lý do) / đã thu hồi (ai · lúc · lý do). */
  thuHoi: TheYeuCauDto | null;
  /** LUAT-5: máy chủ tính — người xem thu hồi thẳng (QL trong phạm vi em) hay gửi QL. */
  thuHoiThang: boolean;
  /** YT-BAO-PH: TVV đã báo PH lần này — hộp Thu hồi (QL thẳng) hiện ô "Nhờ TVV báo lại PH". */
  daBaoPh?: boolean;
};

export type DongEm = {
  studentId: number; ten: string; maHv: string; bac: number; bacNhan: string | null;
  keTiep: { kind: string; nhan: string };
  soMo: number; soBatBuoc: number; soMoi: number; han: string | null; hanXem: string | null; quaHanNgay: number | null;
  moiTuoi: number | null;
  deXuat: { id: number; nhan: string; status: 'cho_duyet' | 'da_duyet'; han: string | null } | null;
  xuLyGanNhat: { id: number; nhan: string; ngay: string } | null;
  tuChoi: { id: number; nhan: string } | null;
  /** UI-Y-THUC-LOP — khớp `DongEm` ở `server/src/yThuc/board.ts`. */
  viPhamCho: { id: number; ngay: string; ten: string; trangThai: TrangThaiVp; /** GD-19: được yêu cầu xử lý (chưa "Không xử lý") — người ghi. */ yeuCau?: string | null }[];
  thuHoi: { id: number; nhan: string; cho: boolean } | null;
  baoPh: { id: number; nhan: string; han: string; trangThai: 'mo' | 'xong' | 'bo'; nhanTrangThai: string; quaHan: boolean; ngayXong: string | null; coTheGhi: boolean; daChinh: boolean } | null;
  /** UI-2: TVV của em (chỉ bảng lớp). */
  tvv: string | null;
  /** G3-14: người xem GIỮ việc Trao đổi với PH của em — chỉ bảng lớp. */
  giuBaoPh?: boolean;
};

export type BangYThucLop = {
  classId: number; classCode: string; homNay: string; canManage: boolean; canRecord: boolean;
  /** v31 a1: tóm tắt tuyến các dòng còn mở (cùng lời gọi — `chuoiYThucLop`). */
  chuoiTuyen?: TomTuyen[];
  nhom: Record<NhomEm, DongEm[]>;
  dongThoiGian: DongThoiGianYt[];
  choBaoPh: DongEm[];
  /** UI-2 (K4): em chỉ còn lần xử lý đang xin thu hồi. */
  choThuHoi: DongEm[];
  coTheDuyet: boolean;
  gvcn: string | null;
  /** G3-14: người xem là GVCN của lớp. */
  laGvcn?: boolean;
  /** YT-a: mọi em của lớp theo tên (`soLs` = số dòng lịch sử mọi lộ trình) · `catLs`: `dongThoiGian` bị cắt 150 dòng. */
  emLop: { studentId: number; ten: string; bac: number; bacNhan: string | null; tvv: string | null; soLs: number }[];
  catLs: boolean;
  /** TINH-HINH: tình hình học tập các em (mới nhất trước) · nút Báo tình hình (GV / QL) · Hỏi tình hình (TVV / QL). */
  tinhHinh: TinhHinhView[]; coTheBao: boolean; coTheHoi: boolean;
};

/** Làm mới mọi dữ liệu Ý thức sau một thao tác ghi (tab lớp, tab HV, việc, hộp, số liệu). */
export const DUONG_LAM_MOI_Y_THUC = ['/violations', '/classes', '/students', '/y-thuc', '/my-work', '/yeu-cau', '/tong-quan', '/metrics'] as const;
/** R3-T5 (rà 24/11): như `DUONG_LAM_MOI_Y_THUC` nhưng `/classes` / `/students` thu về đúng lớp / em (`lamMoiYThucTheo`) — trước mỗi "Đã xem" tải lại cả hồ sơ lớp đang mở. */
/** N126 ㉖b (PTA rà #2541): MỘT URL Ý thức của HV (xem hết lịch sử) cho đầu hồ sơ, tab Ý thức, panel Xác nhận xử lý, Khai bậc, hộp thang — cùng bản đã tải, không thêm lượt `yThucHocVien`. */
export const duongYThucHv = (id: number | string) => `/students/${id}/y-thuc?pham-vi=tat-ca`;
export const lamMoiYThucCua = (pham: PhamViYThuc) => lamMoiYThucTheo(DUONG_LAM_MOI_Y_THUC, pham);

/** OV-13d: chọn nhiều ở tab Ý thức lớp (`GET /classes/:id/y-thuc/lo`) — khớp `BangLo` / `KqEm` ở `server/src/yThuc/lo.ts`. */
export type EmLo = {
  studentId: number; ten: string; nhom: NhomEm | null;
  bac: number; bacNhan: string | null; keTiep: { nhan: string; bac: number };
  xuLy: { duoc: boolean; lyDo: ChuKhoa | null; soViPham: number; tomTat: string; /** id vi phạm trong đợt (khối Tệp). */ ids: number[] };
  ghiNhan: { duoc: boolean; lyDo: ChuKhoa | null; soMoi: number };
  /** Bậc đã khai (0 = "Chưa có xử lý vi phạm"), null = chưa khai. */
  capBac: { duoc: boolean; lyDo: ChuKhoa | null; khai: number | null; luc: string | null;
    /** N70: yêu cầu sửa bậc đang chờ Head (bậc xin · hạn). */ cho?: { id: number; bac: number; han: string | null } | null };
};
export type BangLo = { classId: number; classCode: string; canManage: boolean; laQl: boolean; em: EmLo[] };
export type KqEm = { studentId: number; ten: string; ok: boolean; loi?: ChuKhoa; nhan?: string; ids?: number[];
  /** KHAI-BAC-LO: bậc khai trước khi lưu (null = chưa khai) + bậc vừa lưu — để Hoàn tác cả lô. */
  truoc?: { bac: number; thang: string | null; ghiChu: string } | null; bac?: number;
  /** N70: em đã khai, GVCN sửa → đã gửi Head duyệt (chưa áp); Hoàn tác = rút thẻ `ycId`. */
  guiDuyet?: true; ycId?: number;
  /** Lần gửi ghi đè thẻ đang chờ từ trước — Hoàn tác khôi phục nội dung thẻ cũ (máy chủ giữ). */ ghiDe?: true };

/* PHỐI HỢP SOS — khớp `server/src/yThuc/phoiHop.ts` (`turnsOf`): GET `/classes/:id/phoi-hop-sos` · `/students/:id/phoi-hop-sos` (dọn N91 03/12: chuyển từ PhoiHopSosSection.tsx). */
export type CoordAction = {
  /** GV-2: làm được việc này (người quản lý Ý thức, hoặc người được giao) — nút từng việc theo cờ này. */
  lamDuoc?: boolean;
  id: number; kind: string; kindLabel: string; customName: string | null; name: string;
  preset: boolean; status: 'pending' | 'done' | 'removed'; statusLabel: string;
  performedOn: string | null; performerName: string | null; note: string | null;
  removeReasonCode: string | null; removeReasonLabel: string | null; attachmentCount: number;
  /** L3-web: bản đã thấy — gửi lại khi xác nhận; người khác vừa lưu → 409, form giữ chữ đang gõ. */
  updatedAt?: string | null;
  /** OV-12h: hạn xác nhận (meeting CX / GĐCN: ngày tạo + 5) — null với việc khác. */
  han?: string | null;
  /** HAN-BAO-PH (N34 ②): meeting CX — hạn mặc định (tạo + 5) · hạn người dùng chọn (null = mặc định). */
  hanMacDinh?: string | null; hanChon?: string | null;
  /** CAU-HINH-CASE-SOS: ghi chú tối thiểu theo bản chụp của việc (máy chủ tính). */
  toiThieuGhiChu?: number;
  /** Trao đổi với PH về kết quả Test (PR-LT2a): bốn nội dung GVCN chuyển cho TVV — null với việc khác. */
  noiDung?: string[] | null;
  /** PR-PHH: việc đã xong mà chưa lưu bản chụp (xác nhận trước PR-PHH) — `noiDung` là nội dung hiện tại. */
  noiDungLaHienTai?: boolean;
  /** PHOI-HOP-V2: việc TVV sau Meeting CX (máy chủ nạp theo lô). */
  tvv?: {
    viecId: number; trangThai: 'mo' | 'xong' | 'bo'; han: string; hanMacDinh: string; hanChon: string | null; quaHan: boolean; tvv: string | null;
    lan: { ketQua: string; nhan: string; ngay: string; ghiChu: string | null; nguoi: string | null } | null; soLan: number; coTheGhi: boolean; coTheSuaHan: boolean; toiThieu?: number;
  } | null;
  /** NHẸ HƠN PR-6 (N58): hai phần Xếp lịch · Kết quả của Meeting CX/GĐCN đã xác nhận (máy chủ nạp theo lô). */
  meeting?: { xepLich: PhanMeetingTom | null; ketQua: PhanMeetingTom | null } | null;
};
/** Khớp `PhanMeetingTom` ở `server/src/yThuc/phoiHop.ts`. */
export type PhanMeetingTom = { trangThai: string; ngayGio: string | null; xongLuc: string | null; nguoi: string | null; vai: string };
export type CoordTurn = {
  attemptId: number; attemptNo: number; studentId: number; studentName: string;
  classCode: string | null; sosLevel: number | null; skillLabels: string[];
  /** PHOI-HOP-SOS-INFO: thẻ kết quả (lượt · Overall so kỳ vọng · kỹ năng trượt) — cùng dựng với dòng việc. */
  the: TheSosLuot;
  /** Lớp thường (T58): `Giữa khoá` + `2/4 môn đạt` thay cho `MT2 · SOS 2`; null với lượt Mock FT. */
  nhanDot?: string | null; ketQua?: { chinh: string; phu: string | null } | null;
  summary: { done: number; active: number; label: string; complete: boolean };
  kyNangNgan?: string[];
  actions: CoordAction[]; canAct: boolean;
};
