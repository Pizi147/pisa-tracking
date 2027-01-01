import { t } from '@shared/i18n/index.ts';
import { type DeadlineKind, type LienHe, type NhomXuLy } from '@shared/domain/index.ts';

/** `GET /hoc-vien-lop?goc=sos` (server/src/classes/hocVienSos.ts → CaseTomTat / DongSos / TrangSos). */
export type CaseTomTat = {
  id: number; topic: string | null; kyNang: string | null; nguyenNhan: string | null; nhanXet: string | null; nhanXetId: number | null;
  pa: { id: number; ten: string; nguoi: string | null; choXacNhan: boolean; choDuyet: boolean; duocThay: boolean; xong: boolean; moTa: string | null }[];
  ketQua: string | null; ketQuaNgay: string | null; nhom: NhomXuLy; trangThai: string;
  viecTiep: { chu: string; han: string | null; loaiHan: DeadlineKind | null; quaHan: boolean; nguoi: string | null; paId: number | null; paMoTa: string | null } | null;
  attemptId: number | null; attemptNo: number | null; done: boolean;
  /** PR-30: kỹ năng gốc (`caseKn`) · người giữ Case · ngày mở · mã kết quả PA (`OUTCOME_TONE`). */
  category: string | null; ownerName: string | null; moNgay: string | null; ketQuaMa: string | null;
};
export type DongSos = {
  attemptId: number; studentId: number; ten: string; ma: string; classId: number; classCode: string; branchName: string | null; ft: boolean;
  luot: string; tuan: string; sosLevel: number; kyNang: string[]; /** Lượt chưa chốt điểm (SOS tạm). */ tam: boolean; /** Còn Case mở không hiện ở đây (Case tạm, Case ẩn sau thi thật): số Case. */ caseAn: number; cases: CaseTomTat[]; tvv: string | null; lienHe: LienHe;
  /** PR-30: lớp thường — mã chương trình + bộ môn (thẻ môn vùng mở rộng). FT: null. */
  ct: string | null; mon: readonly string[] | null;
  /** Đợt 40c-1: bước Phối hợp SOS đã xong / tổng của lượt; chưa có bước nào → null. */ phoiHop: { xong: number; tong: number } | null;
};
/** SL2: Đang SOS = SOS hiện tại — một em một dòng (lượt = đợt mới nhất hợp lệ), không lọc tuần. */
export type TrangSos = { rows: DongSos[] };

/** Case chưa có nguyên nhân: Case MT chưa mô tả → "Chờ mô tả Case" (máy chủ: `trangThaiCaseV4`), còn lại (Progress) "chưa xác nhận". */
export const chuChuaNguyenNhan = (c: CaseTomTat, dai = false) =>
  c.trangThai === 'Chờ mô tả Case' ? t('Chờ mô tả Case') : dai ? t('chưa xác nhận nguyên nhân') : t('chưa xác nhận');
