/**
 * KIỂU DỮ LIỆU Ý THỨC v4 phía giao diện (PR-YT4) — khớp JSON của `server/src/yThuc/xuLy.ts` (`yThucHocVien`, `xemXuLy`) và
 * `board.ts` (`bangYThucLop`). Một chỗ khai, mọi thành phần trong `modules/yThuc/` đọc từ đây.
 */
import { invalidate, invalidateDung } from '../../lib/api.ts';
/* Đường tương đối (không `@shared`): phép kiểm máy chủ nạp tệp này (R3-T5, `prCache.tests.ts`). */
import type { NhomEm, PaKy, TheYeuCauDto, TrangThaiVp, ViecSeGiao } from '../../../../shared/domain/index.ts';
import type { ChuKhoa } from '../../../../shared/i18n/index.ts';

export type ViPhamV4 = {
  id: number; studentId: number; studentName: string; classCode: string | null; chuongTrinh?: string | null; cycleId: number | null;
  category: string; categoryLabel: string; skill: string | null; skillLabel: string | null;
  /** N82: mọi nhóm / kỹ năng; nhãn ở trên đã ghép. */ categories: string[]; skills: string[];
  occurredOn: string; reportedOn: string; reportedBy: number; reportedByName: string | null;
  /** PR-LUI-a1: `ten` = Vi phạm (dòng chính), `moTa` = Mô tả (có thể rỗng). */
  ten: string; moTa: string; description: string; /** Nhắc nhở (không tính bậc). */ chiNhac?: boolean;
  trangThai: TrangThaiVp; nhanTrangThai: string; han: string | null; quaHanNgay: number | null; lyDoQuaHan: 'xu-ly' | 'xem' | null;
  ghiNhanLuc: string | null; ghiNhanBoiName: string | null; /** N451: nhãn "Quá cũ". */ quaCu?: true;
  /** LG-12 / GD-19: người ghi yêu cầu GVCN xử lý · GVCN "Không xử lý" (null = chưa / đã Hoàn tác). Máy chủ cũ không trả → undefined. */
  yeuCauXuLy?: boolean; khongXuLy?: { luc: string; lyDo: string; boiName: string | null } | null;
  /** Lưu trữ (26/11): vi phạm Dừng (trước lần quay lại học) — không đếm "Trong 2 tuần", khớp `soBatBuoc` máy chủ. */
  dung?: boolean;
  /** Đợt 40b: người ghi đề xuất nâng bậc (máy chủ chỉ gửi khi chưa xử lý). */
  deXuatNangBac?: true;
  /** UI-3: số tệp bằng chứng (chỉ tab HV — `yThucHocVien`). */
  soTep?: number;
  /** N205 A04: phiên bản (`updatedAt ?? createdAt`) gửi kèm khi sửa — lệch → 409. */
  createdAt: string; updatedAt: string | null;
};

/**
 * Sau mọi thay đổi vi phạm / lần xử lý: làm mới các danh sách đọc dữ liệu Ý thức (`pham`: xem `lamMoiYThucTheo`). S5 [NGHI] 2: + `/my-work` — ghi vi phạm
 * đổi dòng việc "Xử lý Ý thức" của lớp (số em, quá hạn); trước đây Công việc giữ dòng cũ tới 5 phút. PR-48 ④: + `/giao-viec` — khối Phụ trách · Hạn của panel
 * việc đang mở (thu hồi / hoàn tác đổi hạn, người giữ); chỉ khối đang gắn tải lại.
 */
export const lamMoiYThuc = (pham: PhamViYThuc = null) => lamMoiYThucTheo(['/violations', '/measures', '/classes', '/students', '/y-thuc', '/my-work', '/giao-viec'], pham);

/**
 * S5 (chỗ 2): đường của MỘT lớp có thể đọc Ý thức — mọi `GET /classes/:id/…` TRỪ phần điểm / người dạy (`diem-theo-luot`, `cham`,
 * `ky-vong`, `teachers`: không đọc bảng Ý thức). Đường lớp mới đọc Ý thức → thêm vào đây.
 */
const LOP_DOC_Y_THUC = ['roster', 'overview', 'ho-so', 'y-thuc', 'violations', 'phoi-hop-sos', 'viec-theo-em', 'bao-cao-ph', 'chu-da-ghi', 'issue-board',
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
      /** v31: số tệp (📎). */ soTep?: number; viPham: string; trangThai: TrangThaiVp; nhanTrangThai: string; han: string | null; nguoiGhi: string | null; nguoiGhiId: number;
      /** Đợt 40b (N504): đang bị trả lại, chờ GV sửa. */ traLai?: { lyDo: string; nguoi: string | null };
      /** UI-2 (mockup K6): ai / lúc "Đã xem". */
      xemBoi: string | null; xemLuc: string | null; trongChuoi?: boolean; /** N126 ⑤: mã lớp lúc ghi của dòng ngoài chuỗi. */ lopCu?: string;
      /** LG-12 / GD-19: "Không xử lý" (ngày, lý do, người). */
      khongXuLy?: { luc: string; lyDo: string; boiName: string | null } | null;
      /** Lưu trữ (26/11): vi phạm Dừng. */ dung?: boolean;
      /** Y-THUC-V2: mã môn (chip) + mô tả cắt ngắn (hộp rê). */
      skill: string | null; moTa: string;
      /** TINH-HINH: "Chỉ nhắc nhở" (ngoài luật, không việc). N125: `rutLuc` = máy rút vì GV không phản hồi trả lại (không tính). */
      chiNhac?: boolean; rutLuc?: string; /** Đợt 40b: người xem khôi phục được. */ coTheKhoiPhuc?: true; /** N301: việc Trao đổi với PH của nhắc nhở (TVV); không có = chưa vào việc / đã rời việc. `ngay` = ngày đã báo PH. */ nhacPh?: { trangThai: 'mo' | 'xong' | 'bo'; ngay: string | null }; /** PR-D: dòng ở "Vi phạm đang chờ" (máy chủ gắn, `viPhamDangCho`). */ dangCho?: true; /** Đợt 40b. */ deXuatNangBac?: true }
  | { loai: 'xu-ly'; id: number; studentId: number; ten: string; ngay: string; nhan: string; kind: string; status: string;
      statusLabel: string; soViPham: number; nguoi: string | null; soTep: number;
      /** UI-3 (mockup K6): tên vi phạm của lần · Trao đổi với PH của lần (null = không có việc). */
      tenViPham: string[]; baoPh: BaoPhLan | null; trongChuoi?: boolean;
      /** PR-E (N298): lần đã thu hồi người xem khôi phục được · kết quả họp của lần. */
      coTheKhoiPhuc?: true; ketQuaHop?: { ngay: string | null; noiDung: string; nguoi: string | null };
      /** G3-14: lần đã thu hồi — việc "Báo lại PH" của TVV (`baoPh` giữ việc gốc). */
      baoLai?: BaoPhLan | null;
      /** Y-THUC-V2: vi phạm của lần (một lần = một khối dòng). */
      viPhamIds: number[]; /** PR-D: như trên · lần còn phần Meeting chưa xong. */ dangCho?: true; hopMo?: true };

/** Y-THUC-V2 — việc Trao đổi với PH của ĐÚNG lần xử lý (khớp `BaoPhLan` ở `server/src/yThuc/board.ts`). `lan` = lần ghi mới nhất của TVV. */
export type BaoPhLan = {
  id: number; trangThai: 'mo' | 'xong' | 'bo'; ngay: string | null; han: string; quaHan: boolean; daChinh: boolean; coTheGhi: boolean; coTheSuaHan?: boolean;
  soLan: number; lan: { ketQua: string; ngay: string; noiDung: string | null } | null;
};

/** TUYEN-0 (`server/src/yThuc/tuyen.ts`) — chỉ phần web đọc (khối Tuyến `KhoiTuyen.tsx`). */
export type TrangThaiBuoc = 'xong' | 'dang' | 'cho' | 'bo' | 'tam_dung';
/** Khớp `HtBuoc` ở `server/src/worklist/htBuoc.ts`: `kq` còn thiếu Kết quả · `pb` bản việc giao tay đang xem · `cb` việc giao tay chưa bắt đầu. */
export type HtBuoc = { kq?: true; pb?: string | null; cb?: true };
export type BuocTuyen = {
  khoa: string; ten: string; trangThai: TrangThaiBuoc; chiTiet: string | null; nguoi: string | null; laToi: boolean;
  ngay: string | null; han: string | null; /** N326: giờ của hạn. */ gio?: string | null; cha: string | null; cungLuc: boolean; coNoiDung: boolean; khongQuyen: boolean; noiDung?: string;
  /** N434: không tính vào "Xong a/b". */ khongDem?: true;
  /** Đợt 74 (N574): có = người xem bấm ô tròn để Hoàn thành / Mở lại (máy chủ tính, `htBuoc.ts`). */ ht?: HtBuoc;
  /** L14 (mockup c1): nhãn của `noiDung` theo loại bước — khớp `NhanNd` ở máy chủ; không có = "Nội dung". */
  nhanNd?: 'ket_qua' | 'ghi_chu' | 'ly_do' | 'tra_loi' | 'vi_pham';
  /** Việc lưu sẵn của bước (máy chủ `ViecBuoc`) — TUYEN-3: panel Đang theo dõi mở nội dung việc đang ở. N152: `xem` = chỉ xem qua tuyến này (panel chỉ đọc). */
  viec?: { loai: string; id: number; xem?: string; /** N204 H3: Bàn giao môn (id = lớp nguồn). */ mon?: string; /** N212: bước gộp nhiều việc — id mọi việc. */ cung?: number[] } | null;
  /** S11 (mockup v35 c1): trường riêng theo loại bước — khớp `TruongBuoc` ở `server/src/yThuc/tuyen.ts`. */
  them?: {
    diem?: { overall: number | null; kyVong: number | null; mt: number; target: number | null; tam: boolean };
    thieu?: { kn: string; x: number }[];
    /** N314: kỹ năng bị huỷ — chữ qua `chuBiHuy`. */
    huy?: { kn: string; ma: number }[];
    lichHop?: { ngayGio: string; doi: { tu: string | null; luc: string } | null };
    /** N434: bước GVCN bỏ lúc mở tuyến, chờ duyệt — thẻ · hạn duyệt · lý do · người gửi. */ choBo?: { yc: number; han: string | null; lyDo: string; xin: number };
  };
};
export type BuocDoi = { id: number; ten: string; trangThai: 'mo' | 'xong' | 'bo' | 'cho'; lyDo: string | null; /** Hạn Head duyệt của phần đang chờ. */ han: string | null; /** Tích / bỏ tích được. */ sua: boolean; /** Bỏ thẳng, không qua Head. */ thang: boolean };
export type Tuyen = {
  loai: string; khoa: string; tieuDe: string; /** null = tuyến của lớp (Chuyển lớp nhiều HV, Đổi GV). */ em: { id: number; ten: string; lop: string | null } | null;
  buoc: BuocTuyen[]; xong: number; tong: number; soDang: number; ketThuc: boolean;
  /** Tên một Head chi nhánh em (`headCua`, N74) — tuyến "đang chờ xử lý". */ head?: string | null;
  /** PR-47 (b): id người có bước trong tuyến — chỉ `GET /tuyen/:loai/:khoa`; ô người phụ trách "+ Việc con" đưa họ lên đầu. */ nguoiIds?: number[];
  /** TUYEN-3 (mockup v27 T9): "Lần trước: {bậc} · {ngày} · đã báo PH {ngày}" — tuyến Vi phạm, người xem được Ý thức em. */ lanTruoc?: string;
  /** Đợt 42a: bước ở khung "Đổi bước" — chỉ người sửa được việc chính (`BuocDoi` ở `server/src/yThuc/tuyen.ts`). */ doiBuoc?: BuocDoi[];
  /** Đợt 41b: kỹ năng GVCN bỏ lúc chọn; `cho` = chờ Head duyệt (thẻ `yc`, hạn duyệt, người gửi). BPXL không nhận. */
  kyNangBo?: { caseId: number; chonId: number; ten: string; trangThai: 'cho' | 'bo'; lyDo: string; han: string | null; yc: number | null; xin: number | null; khoiPhuc: boolean }[];
  /** N91: việc chính "SOS · {HV}" của tuyến Phối hợp SOS (chỉ đường đọc một tuyến). */ cha?: ChaSos | null;
  /** PR-20b (N242): việc chính (khung Vận hành) của tuyến một lần chuyển lớp. */ khung?: { id: number; ten: string } | null;
  /** Việc con không vẽ trong Tuyến: việc Admin của HV đã huỷ chuyển lớp (khung còn HV khác). */ conBo?: number[];
};
/** E1 (mockup v33 e1): Case của lượt theo kỹ năng — khớp `CaseLuot` ở `server/src/yThuc/sosCha.ts`. */
export type CaseLuot = { id: number; kyNang: string; ct: string | null; band: number | null; kyVong: number | null; nguyenNhan: string | null; moTa: string | null;
  /** N278 ⑥: id `case_issues` của Mô tả (nút Dịch). */ mtId: number | null; /** N331: mọi PA đang chạy + PA chờ (`cho`). */ cacPa: { loai: string; cho: boolean; ten?: string }[];
  trangThai: 'cho_mo_ta' | 'cho_pa' | 'cho_xac_nhan' | 'cho_chon' | 'dang' | 'cho_ket' | 'xong'; /** N636: đang chạy mà PA tới kỳ ghi, chưa ghi: "Chờ kết quả". */ choKq?: true;
  /** Đợt 42a: Case đã đi tiếp sang MT này (khác lượt của tuyến) — dòng xong, "Tiếp ở MT{n}". */ tiepMt: number | null;
  /** Đợt 6 (N317 ①): người giữ Case. */ nguoiGiu?: string | null; nguoiGiuId?: number | null;
  /** XM #2660 (e1b): "MT trước" = điểm cùng kỹ năng ở lượt Mock liền trước. */ truoc: number | null;
  /** XM #2660 (e1b): việc kế · người · hạn (chỉ panel việc chính). */ viecTiep?: { chu: string; han: string | null; loaiHan: string | null; quaHan: boolean; nguoi: string | null; paId: number | null; paMoTa: string | null; ky?: PaKy } | null };
/** N636: kỹ năng chưa đạt mà Case đã xoá — khớp `CaseXoa` ở `server/src/yThuc/sosCha.ts`. */
export type CaseXoa = { kyNang: string; ct: string | null; band: number; kyVong: number; luc: string; nguoi: string | null; lyDo: string | null; thungRacId: number | null; khoiPhuc: boolean };
/** N91 (máy chủ `yThuc/sosCha.ts`). */
export type ChaSos = {
  caseXoa?: CaseXoa[];
  /** E1: chỉ khi panel việc chính + người xem được Case. */ cases?: CaseLuot[];
  /** L17: số MT · cấp SOS · tuần thi của lượt (máy chủ `chaCuaLuot`). */ attemptNo?: number | null; sos?: number | null; tuanThi?: string | null;
  attemptId: number; studentId: number; ten: string; phuTrach: { id: number; ten: string | null } | null;
  han: string | null; /** N326: giờ của hạn. */ gio?: string | null; hanMacDinh: string | null; hanChon: string | null; trangThai: 'mo' | 'xong' | 'tu_xong'; xongLuc: string | null; xongBoi: string | null;
  /** N273 c9: khép vì lượt SOS mới (số MT) · c19: Head đổi người phụ trách (người theo luật, quyền đổi). */
  thay?: number | null; phuTrachTay?: boolean; phuTrachLuat?: { id: number; ten: string | null } | null; coTheDoiPhuTrach?: boolean;
  moTa: string | null; moTaTuDong: boolean; conMo: number; coTheSua: boolean;
  /** Đợt 42a: số Case của lượt chưa xong (người không xem được Case: không có) · tuyến đã đóng = hết bước và hết Case. */ conCase?: number; dong: boolean;
  /** N541: SOS về tạm nên việc đã rút, không còn việc con nào mở (không phải Hoàn thành). */ veTam?: true;
  /** Đợt 42a: lượt MT liền trước cùng lộ trình có tuyến — dòng gập "SOS trước". */ truoc?: { attemptId: number; mt: number; sos: number | null; tuan: string | null };
  /** CV-M2b: Kết quả / ghi chú việc chính (`PUT /giao-viec/sos/:lượt/chu`). */ ketQua?: { noiDung: string; suaBoi: string | null; suaLuc: string | null } | null;
  lichSu: { truong: string; cu: string | null; moi: string | null; nguoi: string | null; luc: string; ten?: string | null; cuTen?: string | null; moiTen?: string | null }[];
  /** PR SOS-chính: chi nhánh HV · người theo dõi · việc con tay · quyền thêm việc con. */
  branchId?: number | null; theoDoi?: { id: number; ten: string | null }[];
  viecCon?: { id: number; ten: string; nguoi: string | null; han: string | null; tienDo: string }[]; quanViecCon?: boolean;
  /** N434: lượt chưa chọn bước — id dòng "Chọn bước SOS". */ viecChon?: number | null;
};

/** TUYEN-0 `tomTat` — chuỗi chấm một tuyến (bảng nhiều em, hồ sơ). */
export type TomTuyen = { loai: string; khoa: string; tieuDe: string; em: number; xong: number; tong: number; soDang: number;
  dangO: { ten: string; nguoi: string | null; han: string | null; gio?: string | null; viec?: { loai: string; id: number; xem?: string } | null; laToi?: boolean; /** N84 / N102: việc của bước đang Khẩn cấp. */ khan?: boolean; /** XM KC-3: bước ngoài quyền xem nội dung → không link. */ khongQuyen?: boolean; /** N487 ⑥: HV chưa có TVV, người xem chỉ gán TVV. */ ganTvv?: true } | null; ketThuc: boolean; chuoi: TrangThaiBuoc[];
  /** Đợt 81b: tab hồ sơ HV, số việc còn chờ ngoài `dangO` (đếm như khung SOS). */ conCho?: number;
  /** TUYEN-4: ngày tuyến xong ("Xong {ngày}" ở hồ sơ). */ ketThucLuc?: string | null };

export type YThucHocVien = {
  studentId: number; ten: string; maHv: string; homNay: string;
  /** TUYEN-0: tuyến "đang chờ xử lý" của em (panel Xử lý vi phạm). */
  tuyen?: Tuyen | null;
  /** TUYEN-4 (mockup v27 T10a): chuỗi chấm mọi tuyến của em (lần xử lý, lượt Phối hợp…) — khối Vi phạm hồ sơ HV. */
  chuoiTuyen?: TomTuyen[];
  canManage: boolean; canRecord: boolean; canSuaKhai: boolean; coTheKhai: boolean;
  /** N406 ②: vi phạm đã xoá mà người xem khôi phục được (30 ngày). */
  daXoa?: { thungRacId: number; ngay: string; nhom: string; categories: string[]; mon: string | null; /** Đợt 61: tên vi phạm. */ viPham: string; chiNhac: boolean; xoaBoi: string | null; xoaLuc: string }[];
  /** N304: lộ trình cũ — chỉ đọc. */
  chiXem?: boolean;
  /** N363: lộ trình cũ — người xem thêm / sửa được vi phạm, nhắc nhở của nó. */
  suaViPhamCu?: boolean;
  /** MA-QL-VIEC: QL / Quản trị áp thẳng cách khác Nâng 1 bậc (máy chủ `yThucHocVien`). */
  qlApThang?: boolean;
  /** N70: người xem sửa bậc đã khai thì gửi Head duyệt (GVCN) — Head / Quản trị áp ngay. */
  suaKhaiCanDuyet?: boolean;
  /** N70: người xem có hộp Chờ duyệt (Head / Quản trị) — hiện liên kết "Mở Chờ duyệt ›" ở dải yêu cầu chờ. */
  moHopDuyet?: boolean;
  chuoi: { nhan: string; cycleIds: number[]; soXuLy: number };
  bac: number; bacNhan: string | null; keTiep: { kind: string; nhan: string; bac: number };
  /** N568: HV theo thang bậc của lộ trình RF. */ rf: boolean;
  dongThang: BacThangDong[];
  /** `thang`: 'YYYY-MM' hoặc 'YYYY-MM-DD' (N70). `cho`: yêu cầu sửa bậc đang chờ Head — bậc ở đây vẫn là bậc cũ. */
  khai: { bac: number; thang: string | null; ghiChu: string; boi: string | null; luc: string; coTheSua: boolean;
    /** N580: chưa khai thật, chỉ đang chờ Head duyệt lần khai đầu. */ giuCho?: boolean;
    cho?: { id: number; bac: number; thang: string | null; ghiChu: string; han: string | null; nguoiXin: number | null } | null } | null;
  nhom: NhomEm | null; han: string | null; hanXem: string | null; soBatBuoc: number; /** N524 ⑤: đủ 3 vi phạm / 2 tuần (máy chủ). */ duBa?: boolean; soMoi: number; quaHanNgay: number | null;
  deXuat: { id: number; nhan: string; status: 'cho_duyet' | 'da_duyet'; han: string | null; quaHan: boolean } | null;
  /** N184: lần xử lý đang đi — có thì "Xử lý vi phạm" mở lần này, vi phạm mới gộp vào (không tạo lần mới). Máy chủ cũ không trả → undefined. */
  lanDangDi?: { id: number; nhan: string; status: 'cho_duyet' | 'da_duyet' } | null;
  /** N384, N386: lần xử lý còn dở (mới nhất chưa đủ 8 mục) — có thì bấm xử lý hỏi đưa vào lần đó hay tạo lần mới. */
  lanDo?: LanDo | null;
  /** PTA rà #3047 (K8): em ở Lưu trữ — dòng trạng thái việc đã đóng. Máy chủ cũ không trả → undefined. */
  luuTru?: { luc: string; ketThuc: boolean } | null;
  daBaoQl: boolean;
  /** UI-3: GVCN lớp em đang học — "Người xử lý" cho người chỉ xem. */
  gvcn: string | null;
  phamVi: 'chuoi' | 'tat-ca';
  viPham: ViPhamV4[];
  macDinh: { tick: number[]; cuHon: number[] };
  dongThoiGian: DongThoiGianYt[];
  demCuoi: { tong: number; theoNhom: { nhom: string; so: number }[] };
  hang: Pick<DongEm, 'xuLyGanNhat' | 'thuHoi' | 'baoPh'> & {
    /** N279 ⑤: Head từ chối mà chưa gửi lại — lý do hiện ngay trong panel Xử lý vi phạm. */
    tuChoi: { id: number; nhan: string; lyDo: string | null; nguoi: string | null; luc: string | null } | null };
  /** TINH-HINH: tình hình học tập GV ↔ TVV của em · nút Báo / Hỏi tình hình (máy chủ kiểm lại). */
  tinhHinh: TinhHinhView[]; coTheBao: boolean; coTheHoi: boolean; tvv: string | null;
};

/** N384: lần xử lý còn dở, khớp `EmYThuc.lanDo` máy chủ. `soMuc` đếm cả vi phạm lẫn nhắc nhở. */
export type LanDo = { id: number; nhan: string; status: 'cho_duyet' | 'da_duyet' | 'done'; choHead: boolean; tuan: string; soMuc: number };
/** N384: mục vừa ghi đã tự vào lần xử lý này. */
export type VaoLan = { id: number; nhan: string };

/** TINH-HINH — khớp `server/src/yThuc/tinhHinh.ts` `TinhHinhView`. `gv_tvv` = GV báo TVV · `tvv_gvcn` = TVV hỏi GVCN, GVCN trả lời thì TVV báo PH. */
export type TinhHinhView = {
  id: number; studentId: number; chieu: 'gv_tvv' | 'tvv_gvcn'; noiDung: string;
  nguoiGuiId: number; nguoiGui: string | null; taoLuc: string; suaLuc: string | null;
  han: string | null; /** N326 */ gio: string | null; quaHan: boolean; /** `bo`: TVV bỏ việc — đã khép, không phải xong. */ trangThai: 'mo' | 'xong' | 'rut' | 'bo';
  traLoi: string | null; traLoiBoi: string | null; traLoiLuc: string | null;
  baoPh: { id: number; trangThai: 'mo' | 'xong' | 'bo'; tvv: string | null; lan: { ketQua: string; ngay: string; noiDung: string | null } | null; coTheGhi: boolean } | null;
  coTheSua: boolean; coTheTraLoi: boolean; hoanTacDuoc: boolean;
  /** Đợt 42e: chờ GVCN trả lời, hay tới việc báo PH của TVV (chiều TVV hỏi: từ khi GVCN trả lời). */
  buoc: 'tra_loi' | 'bao_ph';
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
  status: string; statusLabel: string; bac: number; note: string | null; /** N313 ① */ moTaMay?: string | null; /** N313 ③ */ lopCu?: string | null;
  performedOn: string | null; nguoi: string | null; quyetLuc: string | null; createdAt: string; /** Người lưu / gửi lần này. */ taoBoi: string | null;
  nguoiId: number | null; nguoiNgoai: string | null;
  viPham: ViPhamV4[]; soTep: number; canManage: boolean; the: TheYeuCauDto | null;
  /** TEP-XU-LY (N116 ③): id tệp vi phạm trong đợt đã bỏ khỏi khối Tệp (`KhoiTepXuLy`). */
  tepBo: number[];
  /** PR-LUI-a1: Sửa vi phạm · LUAT-5: Thu hồi… (quyền do máy chủ tính). `lanSau` = tên lần sau (còn thì chưa thu hồi được); `bacVe` = bậc sau khi thu hồi. */
  /** N304: lần của lộ trình cũ — chỉ đọc. */ chiXem?: true;
  coTheSua: boolean; coTheKhoiPhuc?: boolean; coTheThuHoi: boolean; lanSau: string | null; bacVe: number | null; bacVeNhan: string | null;
  /** N303: vi phạm chưa vào lần nào + nhắc nhở, cùng lộ trình; `dangCho` = đang ở "Vi phạm đang chờ". */ chuaXuLy: (ViPhamV4 & { dangCho?: true })[];
  /** N159 x4: đề xuất đổi bậc của lần này đang chờ Head — vi phạm, mô tả khoá tới khi Head quyết. */ thayThe: { id: number; nhan: string } | null;
  /** LUAT-5: thẻ thu hồi mới nhất — chờ QL / QL từ chối (lý do) / đã thu hồi (ai · lúc · lý do). */
  thuHoi: TheYeuCauDto | null;
  /** K5: mọi lần Đã thu hồi · Đã khôi phục (cũ trước) — dòng Nhật ký. */
  nhatKyThuHoi: { viec: 'thu_hoi' | 'khoi_phuc'; luc: string; nguoi: string | null; lyDo: string | null }[];
  /** LUAT-5: máy chủ tính — người xem thu hồi thẳng (QL trong phạm vi em) hay gửi QL. */
  thuHoiThang: boolean;
  /** YT-BAO-PH: TVV đã báo PH lần này — hộp Thu hồi (QL thẳng) hiện ô "Nhờ TVV báo lại PH". */
  daBaoPh?: boolean;
  /** N367: việc Báo lại PH sẽ giao nếu thu hồi. */ viecBaoLai?: ViecSeGiao | null;
  /** N159: mốc sửa gần nhất — gửi lại khi Sửa cả lần (`PUT /discipline-measures/:id/lan`); lệch → 409. */
  capNhatLuc: string;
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
  viPhamCho: { id: number; ngay: string; ten: string; trangThai: TrangThaiVp; /** GD-19: được yêu cầu xử lý (chưa "Không xử lý") — người ghi. */ yeuCau?: string | null; /** Đợt 40b. */ deXuatNangBac?: true }[];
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
  emLop: { studentId: number; ten: string; bac: number; bacNhan: string | null; /** Tên bậc kế, theo thang của HV (N568). */ bacKe: string; tvv: string | null; soLs: number }[];
  catLs: boolean;
  /** TINH-HINH: tình hình học tập các em (mới nhất trước) · nút Báo tình hình (GV / QL) · Hỏi tình hình (TVV / QL). */
  tinhHinh: TinhHinhView[]; /** PR-D: lượt SOS chưa xong (số + màu trên tab con). */ sosMo: { hv: number; luot: number }[]; coTheBao: boolean; coTheHoi: boolean;
  /** N71, N550: lớp đã kết thúc — HV từng học, dữ liệu của lớp, chỉ xem. */ daKetThuc?: true;
};

/** Làm mới mọi dữ liệu Ý thức sau một thao tác ghi (tab lớp, tab HV, việc, hộp, số liệu). */
export const DUONG_LAM_MOI_Y_THUC = ['/violations', '/classes', '/students', '/y-thuc', '/my-work', '/yeu-cau', '/tong-quan', '/metrics'] as const;
/** R3-T5 (rà 24/11): như `DUONG_LAM_MOI_Y_THUC` nhưng `/classes` / `/students` thu về đúng lớp / em (`lamMoiYThucTheo`) — trước mỗi "Đã xem" tải lại cả hồ sơ lớp đang mở. */
/** N126 ㉖b (PTA rà #2541): MỘT URL Ý thức của HV (xem hết lịch sử) cho đầu hồ sơ, tab Ý thức, panel Xác nhận xử lý, Khai bậc, hộp thang — cùng bản đã tải, không thêm lượt `yThucHocVien`. */
/** `loTrinh` (N304): lộ trình hồ sơ đang mở trên địa chỉ — lộ trình cũ thì máy chủ trả chỉ đọc (`chiXem`). */
export const duongYThucHv = (id: number | string, loTrinh?: number | null) => `/students/${id}/y-thuc?pham-vi=tat-ca${loTrinh ? `&lo-trinh=${loTrinh}` : ''}`;
export const lamMoiYThucCua = (pham: PhamViYThuc) => lamMoiYThucTheo(DUONG_LAM_MOI_Y_THUC, pham);

/** OV-13d: chọn nhiều ở tab Ý thức lớp (`GET /classes/:id/y-thuc/lo`) — khớp `BangLo` / `KqEm` ở `server/src/yThuc/lo.ts`. */
export type EmLo = {
  studentId: number; ten: string; nhom: NhomEm | null;
  /** N568 */ rf: boolean; bac: number; bacNhan: string | null; keTiep: { nhan: string; bac: number };
  /** Bậc đã khai (0 = "Chưa có xử lý vi phạm"), null = chưa khai. */
  capBac: { duoc: boolean; lyDo: ChuKhoa | null; khai: number | null; luc: string | null; thang: string | null;
    /** N70: yêu cầu sửa bậc đang chờ Head (bậc xin · hạn). */ cho?: { id: number; bac: number; han: string | null } | null };
};
export type BangLo = { classId: number; classCode: string; canManage: boolean; laQl: boolean; em: EmLo[] };
export type KqEm = { studentId: number; ten: string; ok: boolean; loi?: ChuKhoa; nhan?: string; ids?: number[]; /** Mã HTTP của lỗi em (409 = người khác vừa sửa → nút Tải lại). */ ma?: number;
  /** KHAI-BAC-LO: bậc khai trước khi lưu (null = chưa khai) + bậc vừa lưu — để Hoàn tác cả lô. */
  truoc?: { bac: number; thang: string | null; ghiChu: string } | null; bac?: number;
  /** N70: em đã khai, GVCN sửa → đã gửi Head duyệt (chưa áp); Hoàn tác = rút thẻ `ycId`. */
  guiDuyet?: true; ycId?: number;
  /** Lần gửi ghi đè thẻ đang chờ từ trước — Hoàn tác khôi phục nội dung thẻ cũ (máy chủ giữ). */ ghiDe?: true };
