/**
 * MENU ⋮ Ở HỒ SƠ HỌC VIÊN (PR-UX3, Q10) — luật thuần: mục nào hiện, theo quyền và tình trạng. Web (`StudentManagePanel.tsx`) chỉ vẽ menu thả
 * và mở THẲNG panel của mục được chọn. Ẩn một mục không phải là chặn nó: máy chủ vẫn kiểm quyền.
 */
import { t } from '../i18n/index.ts';
/* P7 SV-LO-TRINH (N11): một mục "Tạm dừng / Kết thúc học" thay Tạm dừng / Thôi học + Lưu trữ + Bỏ lưu trữ + Học lại; "Quay lại học" cho em tạm dừng
   và em đã kết thúc (đường `hocLai` cũ). API cũ (`archive`, `unarchive`, `hoc-lai`) giữ ở máy chủ cho dữ liệu cũ — web không bày. */
export type ViecQuanLy = 'info' | 'lo-trinh-tiep' | 'lo-trinh' | 'buoc-tiep' | 'chuyen-lop' | 'outcome' | 'tam-dung-ket-thuc' | 'quay-lai'
  | 'xoa-hoc-vien' | 'de-xuat-sua' | 'de-xuat-chuyen-lop' | 'lich-su-sua';

export const NHAN_VIEC_QUAN_LY: Record<ViecQuanLy, string> = {
  info: t('Sửa thông tin'),
  'lo-trinh-tiep': t('Cuối khoá…'),
  'lo-trinh': t('Lịch MT'),   // #9 (G4-03): mục mở lịch MT hệ thống đề xuất — "Lộ trình" (LT1 · LT2 · RF) đổi ở Sửa thông tin
  'buoc-tiep': t('Bước tiếp…'),
  'chuyen-lop': t('Chuyển lớp…'),
  'de-xuat-chuyen-lop': t('Đề xuất chuyển lớp…'),
  outcome: t('Kết quả thi thật'),
  'tam-dung-ket-thuc': t('Tạm dừng / Kết thúc học'),
  'quay-lai': t('Quay lại học'),
  'xoa-hoc-vien': t('Xoá học viên'),
  'de-xuat-sua': t('Đề xuất sửa thông tin…'),
  'lich-su-sua': t('Lịch sử'),   // OV-15g: một tên cho mọi nơi (thuật ngữ A-043)
};

/**
 * RKC (chủ SP 07/11 "không chặn cứng", mở Q-B1 "hồ sơ Lưu trữ khoá"): em đã lưu trữ sửa được hồ sơ, lộ trình, Target, điểm, Case như em đang học. Chỉ
 * còn việc CẦN LỚP đi đường có chọn lớp — hai câu chỉ đường dưới (không phải chặn: đường kia làm được ngay).
 */
export const CAU_LO_TRINH_MOI_LUU_TRU = 'HV đang ở Lưu trữ — mở lộ trình mới bằng Quay lại học (chọn lớp) hoặc Bước tiếp › Lộ trình mới.';
export const CAU_KET_THUC_CHUYEN_LOP = 'HV đã kết thúc học — chuyển lớp bằng Quay lại học (chọn lớp mới).';

export type LopHocQuyen = {
  ghiLoTrinhTiep: boolean; chuyenLop: boolean; /** PR-CT: GVCN đề xuất; Quản lý (`chuyenLop`) ra lệnh. */ deXuatChuyenLop?: boolean; tamDung: boolean; quayLai: boolean;
  ketThuc: boolean; luuTru: boolean; boLuuTru: boolean;
  /** PR-LUI-b: Quản lý / Quản trị cho em đã kết thúc học quay lại (về lớp cũ hoặc sang lớp mới). */
  hocLai?: boolean;
  /** N224 ⑦ (bấm nhầm): nút "Hoàn tác" cố định — việc trạng thái cuối còn đảo được + người xem được hoàn tác (máy chủ `hoanTacDuoc`). */
  hoanTac?: 'tam_dung' | 'ket_thuc' | 'quay_lai' | null;
};

/** P7 (N11): hộp "Tạm dừng / Kết thúc học" — `tamDung` = Tạm dừng được (em đang học; N224: cả em Kết thúc học → Tạm dừng, hộp `chiTamDung`);
 * `ketThuc` = Kết thúc học được (chưa kết thúc). Cả hai false → không có mục. Máy chủ vẫn kiểm. */
export function coTheTamDungKetThuc(quyen: Pick<LopHocQuyen, 'tamDung' | 'ketThuc'> | null | undefined, status?: string): { tamDung: boolean; ketThuc: boolean } {
  return { tamDung: !!quyen?.tamDung && (status === 'active' || status === 'finished'), ketThuc: !!quyen?.ketThuc && (status === 'active' || status === 'inactive') };
}

/**
 * Các mục của menu ⋯ hồ sơ HV (PR-OV2b, mockup overhaul-2 §6; P7 mockup V6 trang-thai-hv k1): Sửa thông tin · Chuyển lớp · Tạm dừng / Kết thúc học trước; các mục
 * khác giữ điều kiện cũ, xếp sau một vạch (Lộ trình tiếp theo, Lộ trình FT, Đề xuất…, Kết quả thi thật, Quay lại học);
 * Xoá học viên CUỐI, vạch đỏ, chỉ Quản trị hệ thống. `suaThongTin`: Admin / TVV / CX (`student.edit_info`) — mục Sửa thông tin. OV-8b: `suaThem`
 * (TVV / CX, `student.edit_more`) thêm Kết quả thi thật; Tạm dừng / Kết thúc học / Quay lại học theo cờ `lopHoc.quyen` của máy chủ.
 * Không có mục nào → nơi gọi không vẽ ⋯. Ẩn một mục không phải là chặn nó: máy chủ vẫn kiểm quyền.
 */
export function mucQuanLyHocVien({ canEdit, suaThongTin, suaThem, nhapThiThat, lopHoc, cycle, status, coTheXoa, deXuatSua, buocTiep }: {
  canEdit: boolean;
  /** PR-OV2b: có `student.edit_info` (không cần `student.edit`). */
  suaThongTin?: boolean;
  /** OV-8b: có `student.edit_more` (TVV / CX) — Kết quả thi thật. */
  suaThem?: boolean;
  /** SUA-LUU-TRU (chủ SP 07/11): hồ sơ đã lưu trữ — Kết quả thi thật theo `viewer.coTheNhapThiThat` (máy chủ `coTheNhapThiThat`). */
  nhapThiThat?: boolean;
  lopHoc?: { quyen: LopHocQuyen; chiXem?: boolean } | null;
  /** P13: `kyThi` (KET / PET) — lớp thường có Kết quả thi thật theo điểm Cambridge. */
  cycle: { ratio?: boolean; kyThi?: unknown } | null;
  status?: string;
  /** PR-XOA: chỉ Quản trị hệ thống. */
  coTheXoa?: boolean;
  /** PR-DUYET (T44): GV của lớp KHÔNG có `cycle.edit` (`viewer.coTheDeXuatSua`) — GVBM nay có ⋮ với đúng mục này. */
  deXuatSua?: boolean;
  /** #9 (G4-10): đã chọn Bước tiếp sau thi + người xem đổi được (`buocTiep.chon && coTheChon`) — xem / đổi / Hoàn tác ngay từ ⋯. */
  buocTiep?: boolean;
}): { key: ViecQuanLy; nhan: string; phu?: string; nguyHiem?: boolean; keTruoc?: boolean | 'dam' | 'do' }[] {
  const quyen = lopHoc?.quyen;
  /* Hồ sơ Lưu trữ (`chiXem`): việc CẦN LỚP (Chuyển lớp, Lộ trình tiếp theo) đi qua Quay lại học. RKC (mở Q-B1): Lộ trình FT, Kết quả thi thật,
     Sửa thông tin sửa được như em đang học. */
  const chiXem = !!lopHoc?.chiXem;
  const ratio = !!cycle?.ratio;
  const dangHoc = status === 'active';
  const dau: ViecQuanLy[] = [];
  const sau: ViecQuanLy[] = [];
  if (canEdit || suaThongTin) dau.push('info');
  if (quyen?.chuyenLop && !chiXem) dau.push('chuyen-lop');
  const td = coTheTamDungKetThuc(quyen, status);
  if (td.tamDung || td.ketThuc) dau.push('tam-dung-ket-thuc');
  if (quyen?.ghiLoTrinhTiep && !chiXem) sau.push('lo-trinh-tiep');
  if (buocTiep) sau.push('buoc-tiep');
  if (canEdit && cycle && !ratio) sau.push('lo-trinh');
  /* OV-11d (HV-15): GVCN (`canEdit`) gửi đề xuất Target ngay ở Sửa thông tin — không thêm cửa thứ hai; GVBM giữ mục này. */
  if (deXuatSua && !canEdit) sau.push('de-xuat-sua');   // RKC-3b: mọi trạng thái — máy chủ cờ `coTheDeXuatSua` theo GV lớp ghi danh gần nhất
  if (quyen?.deXuatChuyenLop && dangHoc) sau.push('de-xuat-chuyen-lop');
  /* SUA-LUU-TRU: em đã lưu trữ vẫn sửa được kết quả thi thật (máy chủ đã cho từ OV-13h) — theo cờ quyền của máy chủ. */
  if (cycle && (!ratio || !!cycle.kyThi) && (chiXem ? !!nhapThiThat : canEdit || suaThem || !!nhapThiThat)) sau.push('outcome');   // RA-2511 Q4: + Admin (`nhapThiThat`)
  /* P7: Quay lại học — em tạm dừng (`quayLai`) hoặc em đã kết thúc (`hocLai`, Quản lý). */
  if ((quyen?.quayLai && status === 'inactive') || (quyen?.hocLai && status === 'finished')) sau.push('quay-lai');
  /* OV-13j: ai sửa được thông tin em thì xem được lịch sử sửa (cả khi hồ sơ đã Lưu trữ — chỉ xem). */
  if (canEdit || suaThongTin) sau.push('lich-su-sua');
  if (coTheXoa) sau.push('xoa-hoc-vien');
  return [...dau, ...sau].map((key, i) => ({
    key, nhan: NHAN_VIEC_QUAN_LY[key],
    ...(PHU_VIEC[key] ? { phu: PHU_VIEC[key] } : {}),
    ...(key === 'xoa-hoc-vien' ? { nguyHiem: true, keTruoc: 'do' as const } : i === dau.length && i > 0 ? { keTruoc: 'dam' as const } : {}),
  }));
}

/**
 * F14 (chủ SP 06/12, N148 — thay OV-10b `mucDongTheoVai`): ⋯ DÒNG HV (hồ sơ lớp, Học viên & Lớp) = CÙNG bộ thao tác quản lý của ⋯ hồ sơ HV, mọi vai —
 * MỘT nguồn `mucQuanLyHocVien`. Đầu vào dựng từ cờ quyền LỚP máy chủ đã trả cho bảng (`viewer` của lớp: `student.edit` · `class.edit` · `student.edit_info` ·
 * `student.edit_more`; `cycle.edit` của phiên) — cùng quyền `lopHocCua` / `viewer` hồ sơ khi em học lớp này — và trạng thái dòng; 0 request thêm.
 * Máy chủ vẫn kiểm quyền khi lưu. Không có ở dòng: "Bước tiếp…" (chỉ khi em ĐÃ chọn bước tiếp — dữ liệu từng em; dòng có "Ghi KQ thi thật" dẫn tới Chọn bước tiếp).
 */
export type QuyenLopChoDong = {
  /** `student.edit` (GVCN, QL) */ suaHocVien: boolean; /** `class.edit` (QL ra lệnh) */ chuyenTiep: boolean;
  /** `student.edit_info` */ suaThongTin: boolean; /** `student.edit_more` (TVV, CX) */ suaThem: boolean;
  /** `cycle.edit` (QL, Quản trị): Quay lại học em đã kết thúc, Xoá */ suaLoTrinh: boolean; /** GV có phân công ở lớp (`hasAssignment` — như `laGvLopDangHoc` của hồ sơ): Đề xuất sửa */ gvLop: boolean;
  /** Admin chi nhánh (máy chủ `coTheNhapThiThat` em đang học = `laAdminCua`): Kết quả thi thật */ nhapThiThat?: boolean;
  /** N143: Chuyển lớp (ra / sửa / Huỷ quyết định) — máy chủ `duocChuyenLop` (`class.edit` hoặc Admin chi nhánh); không truyền = `chuyenTiep`. */ chuyenLop?: boolean;
  /** N143 · N224: Tạm dừng / Kết thúc học / Quay lại học — `cycle.edit` hoặc Admin chi nhánh. */ tamDung?: boolean;
};
export function mucQuanLyDong(q: QuyenLopChoDong, em: { status: string; ft: boolean; /** P13: khoá KET / PET. */ kyThi?: boolean }) {
  const trangThai = q.suaHocVien || q.suaThem;   // = máy chủ `suaTrangThai`
  const coLop = em.status === 'active';   // = máy chủ `lopHocCua`: Chuyển lớp / Lộ trình tiếp cần ghi danh đang học (`current`)
  const chuyen = q.chuyenLop ?? q.chuyenTiep;   // = máy chủ `lopHocCua.chuyenLop`
  const td = trangThai || !!q.tamDung;   // = máy chủ `quyenTrangThai` (nhóm xử lý ∨ `student.edit`) — `lopHocCua`
  const quyen: LopHocQuyen = {
    ghiLoTrinhTiep: coLop && !em.ft && q.chuyenTiep, chuyenLop: coLop && chuyen, deXuatChuyenLop: q.suaHocVien && !chuyen,
    /* N224 lệch 18: cùng cờ máy chủ cho em Lưu trữ — Quay lại học em TD `quyenTrangThai` (cả Admin), Học lại em KT nhóm xử lý (QL · TVV / CX · Admin). */
    tamDung: td, quayLai: td, ketThuc: td, luuTru: false, boLuuTru: false, hocLai: (q.suaLoTrinh || q.suaThem || !!q.tamDung) && em.status === 'finished',
  };
  return mucQuanLyHocVien({
    canEdit: q.suaHocVien, suaThongTin: q.suaThongTin, suaThem: q.suaThem, nhapThiThat: !!q.nhapThiThat, lopHoc: { quyen }, cycle: { ratio: !em.ft, kyThi: !!em.kyThi }, status: em.status,
    coTheXoa: q.suaLoTrinh, deXuatSua: q.gvLop && !q.suaLoTrinh && !q.suaThem,
  });
}

/** Một dòng hệ quả (mockup 24 B) — chỉ mục có hệ quả mới có. */
const PHU_VIEC: Partial<Record<ViecQuanLy, string>> = {
  'de-xuat-sua': t('Head duyệt rồi mới đổi'),
  'chuyen-lop': t('chọn lớp chuyển đến và tuần bắt đầu'),
  'quay-lai': t('hạn tính lại từ ngày quay lại'),
  'xoa-hoc-vien': t('khôi phục được trong 30 ngày'),
};

/** Tầng của menu ⋯ HV (Đợt 42b, khung v75): dòng HV ở hồ sơ Lớp, Danh sách Học Viên và ⋯ Hồ sơ HV cùng một cách chia. */
const TANG_MENU: readonly (readonly [string | null, readonly string[]])[] = [
  [t('+ Task'), ['viec-rieng', 'case', 'vi-pham', 'xu-ly-y-thuc', 'tinh-hinh']],
  [t('Học tập'), ['nhap-diem', 'lo-trinh', 'outcome', 'ghi-kq-thi', 'buoc-tiep', 'lo-trinh-tiep']],
  [t('Hồ sơ'), ['info', 'de-xuat-sua', 'tam-dung-ket-thuc', 'hoan-tac', 'quay-lai', 'tong-ket', 'ho-so']],
  [t('Lớp'), ['chuyen-lop', 'de-xuat-chuyen-lop']],
  [null, ['lich-su-sua']],
];
/** Tầng rỗng không có; khoá lạ vào cuối tầng Hồ sơ (không mất); mục nguy hiểm (Xoá) đứng riêng cuối cùng. `tang` null = không có tên tầng, chỉ vạch. */
export function tangMenuHv<T extends { key: string; nguyHiem?: boolean }>(muc: readonly T[]): { tang: string | null; muc: T[] }[] {
  const biet = new Set(TANG_MENU.flatMap(([, k]) => k)), thuong = muc.filter((m) => !m.nguyHiem);
  return [
    ...TANG_MENU.map(([tang, khoa]) => ({ tang, muc: [...khoa.flatMap((k) => thuong.filter((m) => m.key === k)), ...(khoa.includes('info') ? thuong.filter((m) => !biet.has(m.key)) : [])] })),
    { tang: null, muc: muc.filter((m) => m.nguyHiem) },
  ].filter((x) => x.muc.length > 0);
}
