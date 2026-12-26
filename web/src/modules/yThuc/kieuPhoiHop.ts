/** KIỂU DỮ LIỆU PHỐI HỢP SOS phía giao diện — khớp JSON của `server/src/yThuc/phoiHop.ts` (`coordinationOfClass`, `coordinationOfStudent`). */
import type { TheSosLuot } from '@shared/domain/index.ts';

export type CoordAction = {
  /** GV-2: làm được việc này (người quản lý Ý thức, hoặc người được giao) — nút từng việc theo cờ này. */
  lamDuoc?: boolean;
  id: number; kind: string; kindLabel: string; customName: string | null; name: string;
  preset: boolean; status: 'pending' | 'done' | 'removed'; statusLabel: string;
  performedOn: string | null; performerName: string | null; note: string | null;
  removeReasonCode: string | null; removeReasonLabel: string | null; removeReasonText: string | null; attachmentCount: number;
  /** L3-web: bản đã thấy — gửi lại khi xác nhận; người khác vừa lưu → 409, form giữ chữ đang gõ. */
  updatedAt?: string | null;
  /** OV-12h: hạn xác nhận (meeting CX / GĐCN: ngày tạo + 5) — null với việc khác. */
  han?: string | null; /** N326: giờ của hạn. */ gio?: string | null;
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
    viecId: number; trangThai: 'mo' | 'xong' | 'bo'; han: string; gio?: string | null; hanMacDinh: string; hanChon: string | null; quaHan: boolean; tvv: string | null;
    lan: { ketQua: string; nhan: string; ngay: string; ghiChu: string | null; nguoi: string | null } | null; soLan: number; coTheGhi: boolean; coTheSuaHan: boolean; toiThieu?: number;
    /** Đợt 36c: HV chưa có TVV, Head giữ việc → chỉ mời "Gán TVV". */ ganTvv?: boolean;
  } | null;
  /** NHẸ HƠN PR-6 (N58): hai phần Xếp lịch · Kết quả của Meeting CX/GĐCN đã xác nhận (máy chủ nạp theo lô). */
  meeting?: { xepLich: PhanMeetingTom | null; ketQua: PhanMeetingTom | null } | null;
  /** N170: đề nghị bỏ đang chờ Head (còn hạn) — việc vẫn mở. Khớp `DeNghiBo` ở `phoiHop.ts`. */
  deNghiBo?: { id: number; han: string | null; lyDo: string | null; nguoiXin: number | null } | null;
  /** N170: người xem bỏ thẳng được; false = việc hệ thống sinh, chỉ "Đề nghị bỏ" (Head duyệt). */
  boThang?: boolean;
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
