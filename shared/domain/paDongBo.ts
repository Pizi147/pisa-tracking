/**
 * PR-PA (§8): MỘT mẫu PA cho mọi đường (tay, quy chế SOS, bổ trợ, tutor kỳ vọng). Luật thuần — web và máy chủ cùng gọi.
 * Số buổi chỉ với Tutor, Tự học, Bổ trợ, Bổ trợ miễn phí; không bắt buộc; số nguyên 1–60. Tự học không có ô người.
 */
import { dsLoi, type LoiTruong } from './loiForm.ts';
import { nguoiThanhPayload, nguoiThieu, type NguoiChon } from './nguoiThucHien.ts';
import type { DongBai } from './baiLam.ts';
import { MAU_KET_QUA_PA, MAU_MO_TA_CASE, MAU_NOI_DUNG_PA, chuThat, type Mau } from './mauNhan.ts';
import { kiemTenPa, moTaPa, tenKhac } from './khac.ts';
import { TRAN_CHU, TRAN_CHU_DAI } from './nhanXet.ts';
import { CASE_OUTCOMES, CHU_TOI_THIEU_CASE, INTERVENTION_KINDS, INTERVENTION_KIND_LABEL, isProposalKind, mucPaCua } from './cases.ts';
import { kyGhiKetQua, ngayTheoGioVN } from './display.ts';
import { tuanLich } from './hienThiNgay.ts';
import { addDaysIso } from './sos.ts';
import { soNgayKyCuaHan, type PaKy } from './week.ts';
import { ENTRY_SKILL_SHORT } from './skills.ts';
import { t } from '../i18n/index.ts';

export const LOAI_CO_SO_BUOI = ['tutor', 'self_study', 'bo_tro', 'bo_tro_mien_phi'] as const;
const LOAI_NGUOI_DAY = new Set(['tutor', 'bo_tro', 'bo_tro_mien_phi']);
export const SO_BUOI_TOI_DA = 60;

/* CAU-HINH-CASE-SOS: PA Quản trị thêm mang cờ "Đếm số buổi" / "Có người dạy" của cấu hình (mã gốc giữ luật cũ). */
export const coSoBuoi = (kind: string): boolean => (LOAI_CO_SO_BUOI as readonly string[]).includes(kind) || mucPaCua(kind)?.soBuoi === true;
export const nhanNguoiDay = (kind: string): 'Người dạy' | 'Người thực hiện' => (LOAI_NGUOI_DAY.has(kind) || mucPaCua(kind)?.nguoiDay === true ? 'Người dạy' : 'Người thực hiện');
/**
 * Ô người trên web (Thêm · Sửa · Xác nhận PA, Người dạy kỳ này): chỉ loại có NGƯỜI DẠY (Bổ trợ, Bổ trợ miễn phí, mục cấu hình "Có người dạy").
 * TU1 (chủ SP 19/11): PA Tutor không phân công người dạy — ai dạy ghi ở ô Tutor của Kết quả. N273 c6 (chủ SP 18/12): bỏ ô "Người thực hiện" — người = chủ Case (`nguoiLaChuCase`).
 */
export const coNguoiDay = (kind: string): boolean => kind !== 'tutor' && nhanNguoiDay(kind) === 'Người dạy';
/** Máy chủ: loại có cột người (mọi loại trừ Tự học) — TU1: vẫn nhận người dạy PA Tutor mà web cũ gửi (cột giữ, chỉ thôi hiện). */
export const coNguoiPa = (kind: string): boolean => kind !== 'self_study';
/** N273 c6: loại "Người thực hiện" — máy chủ ghi người = chủ Case lúc tạo (`chenPa`), người gửi kèm bị bỏ qua (PA cũ giữ người cũ, Q8). */
export const nguoiLaChuCase = (kind: string): boolean => coNguoiPa(kind) && nhanNguoiDay(kind) === 'Người thực hiện';

/** Ô trống (null, '', khoảng trắng) → null; còn lại → số (có thể NaN / không nguyên — hàm kiểm quyết). */
export function soBuoiTu(v: unknown): number | null {
  if (v === null || v === undefined || String(v).trim() === '') return null;
  return Number(String(v).trim());
}
const nguyenTrong = (n: number, tu: number) => Number.isInteger(n) && n >= tu && n <= SO_BUOI_TOI_DA;

/** Số buổi của PA: trống được; 1–60 nguyên; không nhỏ hơn số buổi đã dạy. → câu lỗi | null. */
export function kiemSoBuoiPa(v: unknown, daDay = 0): string | null {
  const n = soBuoiTu(v);
  if (n === null) return null;
  if (!nguyenTrong(n, 1)) return t('Từ 1 đến 60 buổi, hoặc để trống');
  if (n < daDay) return t('Đã dạy {daDay} buổi — Số buổi từ {daDay2} trở lên, hoặc để trống', { daDay, daDay2: daDay });
  return null;
}

/** Số buổi kỳ này (Kết quả có ô số buổi — `coSoBuoiKy`): N339 trống được; có gõ thì số nguyên 0–60 (0 = HV nghỉ). → câu lỗi | null. */
export function kiemSoBuoiTuan(v: unknown): string | null {
  const n = soBuoiTu(v);
  return n === null || nguyenTrong(n, 0) ? null : t('Từ 0 đến 60 buổi');
}

/** Số buổi kỳ "a / b" (TU2, TU11): a = đã học, nguyên 0–60 · b = dự kiến, nguyên 1–60 · N339: cả hai trống được · không ràng buộc a ≤ b. */
export function kiemSoBuoiKy(a: unknown, b: unknown): string | null {
  const loiA = kiemSoBuoiTuan(a);
  if (loiA) return loiA;
  const nb = soBuoiTu(b);
  return nb === null || nguyenTrong(nb, 1) ? null : t('Dự kiến từ 1 đến 60 buổi, hoặc để trống');
}

/** Mốc quy chế SOS của PA Tutor máy gán (`case_interventions.moc_quy_che`). */
export const MOC_QUY_CHE_SOS = ['until_exam', 'until_next_mt'] as const;
/**
 * TU11: PA có đếm "Đã học x / tổng" không — `so_buoi` của PA từ nay là Tổng số buổi, chỉ đếm với PA KHÔNG có mốc quy chế SOS (PA quy chế: giá trị cũ
 * nhập dưới nhãn "/ 2 tuần" chỉ để điền sẵn "b" kỳ đầu). Thay các chỗ coi `soBuoi != null` là có tổng.
 */
export const coTongBuoi = (pa: { kind: string; soBuoi?: number | null; mocQuyChe?: string | null }): boolean =>
  coSoBuoi(pa.kind) && pa.soBuoi != null && !(MOC_QUY_CHE_SOS as readonly (string | null | undefined)[]).includes(pa.mocQuyChe);

/** Đếm buổi: đã dạy / tổng · còn · chưa đủ | đủ | vượt (đủ / vượt chỉ gợi ý "Kết thúc PA"). */
export function demBuoi(daDay: number, tong: number): { da: number; tong: number; con: number; tt: 'chua' | 'du' | 'vuot' } {
  return { da: daDay, tong, con: Math.max(0, tong - daDay), tt: daDay < tong ? 'chua' : daDay === tong ? 'du' : 'vuot' };
}

// ------------------------------------------------------------------ Kết quả tuần (web: GhiKetQuaPanel — khối đếm buổi, mockup §7)

/** Số buổi tuần này đã gõ: hợp lệ → số; trống / sai → 0 (khối đếm vẫn vẽ, lỗi nói riêng). */
const soTuan = (tuan: string): number => (kiemSoBuoiTuan(tuan) ? 0 : soBuoiTu(tuan) ?? 0);

/** "Đã dạy 3/10 → sau khi lưu 5/10 · còn 5 | đủ buổi | vượt n buổi": `truoc` = đã dạy, phần còn lại = `demBuoi` SAU khi lưu. */
export function demSauKetQua(daDay: number, tong: number, tuan: string) {
  const sau = demBuoi(daDay + soTuan(tuan), tong);
  return { ...sau, truoc: daDay, vuot: Math.max(0, sau.da - tong) };
}

/**
 * Kết quả có ô "Số buổi kỳ này" (0–60, N339 không bắt buộc): PA có Số buổi, MỌI PA Tutor, Bổ trợ và loại cấu hình "Đếm số buổi" (kể cả không có Số buổi
 * lúc tạo). Tự học chỉ khi PA có Số buổi. `cu`: sửa lần ghi CŨ của Tutor chưa từng có số buổi lẫn dòng Tutor — giữ như trước (không hỏi).
 */
export type PaKetQua = { kind: string; soBuoi?: number | null; cu?: boolean };
export const coSoBuoiKy = (pa: PaKetQua): boolean => pa.soBuoi != null || (pa.kind === 'tutor' ? !pa.cu : pa.kind !== 'self_study' && coSoBuoi(pa.kind));
/**
 * OV-13b (mockup OV-13 §1): GHI NHANH trên dòng (Tiến triển + Nhận xét, Tiếp tục) — chỉ PA không đếm buổi, không phải lần ghi cuối, không Mini Test.
 * Còn lại (Tutor n buổi, Số buổi kỳ này, Kết quả cuối, Bổ trợ miễn phí) luôn mở panel. Công việc (máy chủ) và Case / panel một em (web) cùng hàm.
 */
export const ghiNhanhDuoc = (pa: { kind: string; soBuoi?: number | null; lanCuoi?: boolean }): boolean =>
  !pa.lanCuoi && pa.kind !== 'bo_tro_mien_phi' && pa.kind !== 'tutor' && pa.soBuoi == null;
/** Góp ý GV 03/12 B: PA Tutor ghi nhanh được (Công việc `ghiNhanh`) — không phải kết quả cuối, nháp (nếu có) gọn một dòng Tutor (`nhapGonLuoi`). */
export const loTutorDuoc = (pa: { kind: string; lanCuoi?: boolean }, nhapBuoi: readonly BuoiTutor[] | null | undefined): boolean =>
  pa.kind === 'tutor' && !pa.lanCuoi && nhapGonLuoi(nhapBuoi);
/** PR-45 (chủ SP 16/12): HV có ≥ 2 PA trong cùng Case (cùng kỹ năng) → MỘT nút kỹ năng ở panel nhóm (`CaseLo`). Khoá = HV + Case. */
export const khoaCaseLo = (x: { key: string; studentId?: number | null; caseId?: number | null }): string => `${x.studentId ?? -1}|${x.caseId ?? x.key}`;
const hangKyNang = (x: { kyNang?: readonly string[] | null; kn?: string | null }): number => {
  const i = 'LRWS'.indexOf(((x.kyNang?.[0] ?? x.kn ?? '')[0] ?? '').toUpperCase());
  return i < 0 ? 9 : i;
};
/** Gom việc theo `khoaCaseLo` (mục đầu của nhóm = PA tới trước trong danh sách); nhóm xếp theo kỹ năng L → R → W → S (PTA 16/12), cùng hạng giữ thứ tự xuất hiện. */
export function gomTheoCase<T extends { key: string; studentId?: number | null; caseId?: number | null; kyNang?: readonly string[] | null; kn?: string | null }>(ds: readonly T[]): T[][] {
  const m = new Map<string, T[]>();
  for (const x of ds) { const k = khoaCaseLo(x); const g = m.get(k); if (g) g.push(x); else m.set(k, [x]); }
  return [...m.values()].sort((a, b) => hangKyNang(a[0]) - hangKyNang(b[0]));
}
/**
 * N151 (chủ SP 07/12): ngày MỞ ghi kết quả của kỳ đang đòi — "mở từ {ngày}" tại nút + lý do 409 của máy chủ. = hạn − 2; PA 4 tuần có mốc (N469): sớm hơn
 * giữa hạn − 2 và mốc + 1, MT kế đã chốt / PA được thay thì mở ngay từ ngày mốc.
 */
export function moGhiKqTu(actionDue: string, pa?: PaKy | null): string {
  const mo = addDaysIso(actionDue, -2);
  if (!pa?.moc || soNgayKyCuaHan(pa, actionDue) <= 14) return mo;
  const theoMoc = addDaysIso(pa.moc, pa.chot ? 0 : 1);
  return theoMoc < mo ? theoMoc : mo;
}
/** OV-13b: PA tới kỳ ghi kết quả — cùng ngưỡng việc "Ghi kết quả" hiện ở Công việc (mywork 2b): từ ngày mở. */
export const toiKyGhi = (actionDue: string | null | undefined, homNay: string, pa?: PaKy | null): boolean => !!actionDue && moGhiKqTu(actionDue, pa) <= homNay;

/** Lỗi khối đếm: Số buổi kỳ này (`coSoBuoiKy`, 0–60) · Người dạy tuần này (Tự học không có; PR-CT2: không bắt buộc, chỉ kiểm tên ngoài). */
export function loiKetQuaTuan(pa: PaKetQua, tuan: string, nguoi: NguoiChon | null): LoiTruong[] {
  const loi: LoiTruong[] = [];
  const sb = coSoBuoiKy(pa) ? kiemSoBuoiTuan(tuan) : null;
  if (sb) loi.push({ khoa: 'so-buoi-tuan', nhan: t('Số buổi kỳ này'), lyDo: sb });
  const ng = coNguoiDay(pa.kind) ? nguoiThieu(nguoi, false) : null;
  if (ng) loi.push({ khoa: 'nguoi-day', nhan: t('Người dạy tuần này'), lyDo: ng });
  return loi;
}

/**
 * Một DÒNG Tutor của Kết quả PA Tutor (TU3, chủ SP 19/11: một dòng gộp cả kỳ; thêm dòng khi khác tutor / nội dung). Bắt buộc: Nội dung (`nhanXet`).
 * Tuỳ chọn: tutor (CRM 29/11 — danh bạ → `tutorId`; GV → `gvId`; "Tutor khác" → chỉ tên; để trống được), (TU5) 3 ô Có / Không, hình thức, đánh giá 1–5, nhận xét về tutor.
 * `soBuoi`: số buổi của dòng (thiếu = 1 — thân web cũ mỗi buổi một dòng).
 */
export type BuoiTutor = {
  tutorId?: number | null; gvId?: number | null; soBuoi?: number | null; tutor: string; nhanXet: string; hinhThuc?: HinhThuc | null;
  chuanBi?: boolean | null; taiLieu?: boolean | null; feedbackGv?: boolean | null;
  danhGia?: number | null; nhanXetTutor?: string | null;
};
export type HinhThuc = 'offline' | 'online';
/** Ba tiêu chí "Tutor buổi này" (Q3) — thứ tự hiện trên form, lịch sử, trang Tutor. */
export const TIEU_CHI_TUTOR = [
  { k: 'chuanBi', nhan: t('Có chuẩn bị bài'), ngan: t('Chuẩn bị bài') },   // TU2-3 (mockup Ⓣ1 C1): chữ ngắn ở lịch sử
  { k: 'taiLieu', nhan: t('Xin tài liệu đúng hạn'), ngan: t('Tài liệu đúng hạn') },
  { k: 'feedbackGv', nhan: t('Gửi feedback về HV cho GV'), ngan: t('Feedback cho GV') },
] as const;
/** MỌI PA Tutor → Kết quả có dòng Tutor (a = 0 không dòng). Chỉ sửa lần ghi cũ chưa có số buổi lẫn dòng (`cu`) là không hỏi. */
export const canBuoiTutor = (pa: PaKetQua): boolean => pa.kind === 'tutor' && !pa.cu;
const laCoKhong = (v: unknown) => v === true || v === false;
const soDuong = (v: unknown) => v == null || (Number.isInteger(v) && (v as number) > 0);
/**
 * TU3, TU5, TU6: a = 0 → không dòng; a ≥ 1 → 1…a dòng, Σ (soBuoi ?? 1) = a; a trống (N339) → 1…60 dòng, không tính tổng; mỗi dòng có tutor (tên / `tutorId` / `gvId`) + Nội dung. 3 ô Có / Không
 * tuỳ chọn (`true` | `false` | trống), có gửi thì đúng kiểu. → câu lỗi | null (web và máy chủ cùng gọi; máy chủ kiểm thêm `tutorId` / `gvId` có thật).
 */
export function kiemBuoiTutor(a: number | null, buoi: unknown, chuCu?: ReadonlySet<string>): string | null {
  if (!Array.isArray(buoi)) return t('dòng Tutor không hợp lệ');
  if (a === 0) return buoi.length ? t('0 buổi thì không có dòng Tutor') : null;
  if (!buoi.length || buoi.length > (a ?? SO_BUOI_TOI_DA)) return t('cần 1 đến {n} dòng Tutor', { n: a ?? SO_BUOI_TOI_DA });
  let tong = 0;
  for (const [i, b] of buoi.entries()) {
    const x = i + 1;
    const tutor = String(b?.tutor ?? '').trim(), nhanXet = String(b?.nhanXet ?? '').trim();
    if (!soDuong(b?.tutorId)) return t('dòng {x}: tutor không hợp lệ', { x });
    if (!soDuong(b?.gvId)) return t('dòng {x}: GV không hợp lệ', { x });
    if (!soDuong(b?.soBuoi)) return t('dòng {x}: số buổi là số nguyên từ 1', { x });
    /* CRM 29/11 (6): tên Tutor TUỲ CHỌN — dòng không tutor / GV / tên vẫn hợp lệ. */
    if (!nhanXet) return t('dòng {x} chưa có Nội dung', { x });
    /* TU6 (rà #1872 P2-14): Nội dung ≥ 8 ký tự ở máy chủ như web — trừ chữ của lần ghi đang sửa giữ nguyên (`chuCu`: lần ghi cũ trước luật không bị chặn). */
    if (nhanXet.length < CHU_TOI_THIEU_CASE && !chuCu?.has(nhanXet)) return t('dòng {x}: Nội dung ít nhất {n} ký tự', { x, n: CHU_TOI_THIEU_CASE });
    /* B-4 (N35 / N54, chủ SP 25/11): Nội dung mỗi dòng Tutor ≤ 200 (= Nội dung PA); chữ cũ dài hơn của lần ghi đang sửa giữ nguyên đến khi người dùng sửa chính dòng đó (`chuCu`, như N35). */
    if (tutor.length > 100 || (nhanXet.length > TRAN_CHU.noiDungPa && !chuCu?.has(nhanXet))) return t('dòng {x} quá dài (tên ≤ 100, nội dung ≤ {n} ký tự)', { x, n: TRAN_CHU.noiDungPa });
    for (const { k } of TIEU_CHI_TUTOR) if (b[k] != null && !laCoKhong(b[k])) return t('dòng {x}: "Tutor buổi này" là Có, Không hoặc để trống', { x });
    if (b.hinhThuc != null && b.hinhThuc !== 'offline' && b.hinhThuc !== 'online') return t('dòng {x}: hình thức là Offline hoặc Online', { x });
    if (b.danhGia != null && !(Number.isInteger(b.danhGia) && b.danhGia >= 1 && b.danhGia <= 5)) return t('dòng {x}: đánh giá từ 1 đến 5, hoặc để trống', { x });
    if (String(b.nhanXetTutor ?? '').length > TRAN_CHU_DAI) return t('dòng {x}: nhận xét về tutor tối đa {n} ký tự', { x, n: TRAN_CHU_DAI });
    tong += b.soBuoi ?? 1;
  }
  return a === null || tong === a ? null : t('tổng số buổi các dòng là {tong}, cần bằng số buổi đã học ({a})', { tong, a });
}
/**
 * T1 (rà #1872): nháp phần Tutor mà lưới Kết quả PA ghi được không mất gì — lưới chỉ có a / b + MỘT Tutor + Nội dung. Nháp nhiều dòng, có 3 nút, đánh giá,
 * nhận xét tutor hay hình thức (ghi ở form đầy đủ) → dòng lưới thành "Mở đầy đủ"; máy chủ chặn lưới ghi đè (`tuLuoi`).
 */
export const nhapGonLuoi = (buoi: readonly BuoiTutor[] | null | undefined): boolean => !buoi || (buoi.length <= 1
  && buoi.every((b) => TIEU_CHI_TUTOR.every(({ k }) => b[k] == null) && b.danhGia == null && !b.nhanXetTutor && b.hinhThuc == null));
/**
 * Nháp máy chủ kèm theo 409 của lưu nháp / lưu chốt (lưới nhận làm bản gốc mới): `nhapMoi` (phiên khác vừa lưu — `null` = vừa XOÁ, vẫn là bản mới) hoặc
 * `moDay` (`nhap`, T1). `undefined` = 409 / lỗi không mang nháp (không đổi bản gốc). Rà #1875: không dùng `??` — `null` của `nhapMoi` phải giữ.
 */
export function nhapTheo409<T>(e: { status?: number; details?: { nhapMoi?: T | null; moDay?: boolean; nhap?: T | null } } | null | undefined): T | null | undefined {
  if (e?.status !== 409 || !e.details) return undefined;
  if ('nhapMoi' in e.details) return e.details.nhapMoi ?? null;
  return e.details.moDay ? e.details.nhap ?? null : undefined;
}

/** Hình thức tự chọn (mục 5.2, 13): nơi dạy = chi nhánh lớp của em → Offline; chi nhánh khác / Chỉ online → Online; chưa có nơi dạy / "Tutor khác" → trống. */
export function hinhThucTuSuy(tutor: { noiDayBranchId: number | null; chiOnline: number | boolean } | null, branchIdLop: number | null): HinhThuc | null {
  if (!tutor) return null;
  if (tutor.chiOnline) return 'online';
  if (tutor.noiDayBranchId == null) return null;
  return tutor.noiDayBranchId === branchIdLop ? 'offline' : 'online';
}
/** Kỹ năng tutor (mã ngắn, thứ tự cố định — `ENTRY_SKILL_SHORT`, chủ SP 20/10 có W1 / W2). */
export const KN_TUTOR = ['L', 'R', 'W1', 'W2', 'S'] as const;
/** TU4: kỹ năng hồ sơ GV (`user_skills`, mã nhập điểm) → mã tutor, thứ tự `KN_TUTOR` ("L,R,W2"). */
export const knTutorCuaKyNang = (skills: string | null | undefined): string => {
  const co = new Set(String(skills ?? '').split(',').map((k) => (ENTRY_SKILL_SHORT as Record<string, string>)[k]).filter(Boolean));
  return KN_TUTOR.filter((k) => co.has(k)).join(',');
};
/** Kỹ năng PA lấy từ topic của Case → kỹ năng tutor khớp (đủ một là được). Writing → W1 hoặc W2 (mục 13.1). Rỗng = không lọc theo kỹ năng. */
export function knTutorCuaTopic(topic: string | null | undefined): string[] {
  if (topic === 'listening') return ['L'];
  if (topic === 'reading') return ['R'];
  if (topic === 'speaking' || topic === 'pronunciation') return ['S'];
  if (topic && /writing/.test(topic)) return ['W1', 'W2'];
  return [];
}

/** Phần thân `POST /interventions/:id/result` của khối đếm: `soBuoi` khi có ô Số buổi kỳ này (`coSoBuoiKy`); `nguoiDay` chỉ khi loại có người. */
export function thanKetQuaTuan(pa: PaKetQua, tuan: string, nguoi: NguoiChon | null) {
  return {
    ...(coSoBuoiKy(pa) ? { soBuoi: soBuoiTu(tuan) } : {}),
    ...(coNguoiDay(pa.kind) ? { nguoiDay: nguoiThanhPayload(nguoi) } : {}),
  };
}

// ------------------------------------------------------------------ form PA (web: FormPa — Thêm · Sửa · Thay · Xác nhận PA)

/** Giá trị form PA. Số buổi giữ dạng chữ người gõ; `ghiRo` = Tên phương án, chỉ với PA "Khác" (`description` khi đó là phần mô tả sau tên). */
/** `quyCheSos` (rà #1872 P2-17): PA có mốc quy chế SOS — PA Tutor không có ô "Tổng số buổi" (`so_buoi` cũ là số buổi / 2 tuần, chỉ điền sẵn "b"). */
export type GiaTriPa = { kind: string; description: string; soBuoi: string; nguoi: NguoiChon | null; ghiRo: string; quyCheSos?: boolean };

/** Người mặc định theo Loại: Người dạy → trống; Người thực hiện → "Tôi"; Tự học không có người. */
export const nguoiMacDinh = (kind: string): NguoiChon | null => (!coNguoiDay(kind) || nhanNguoiDay(kind) === 'Người dạy' ? null : { kieu: 'toi' });
export const paMoi = (kind: string): GiaTriPa => ({ kind, description: '', soBuoi: '', nguoi: nguoiMacDinh(kind), ghiRo: '' });
/**
 * Đợt 8 · N321 (chủ SP 22/12, thay XM-1 v33): Nội dung PA do GV tự ghi — bỏ câu mẫu điền sẵn. Nháp trên máy còn nguyên câu mẫu cũ
 * ("Học Tutor … 1–1, 2 buổi / tuần, …" · "Tự học … theo lộ trình…" · "Thêm 2 bài … / tuần…") → mở ra ô trống.
 */
export const laCauMauPaCu = (s: string): boolean =>
  /^(Học Tutor .*1–1, 2 buổi \/ tuần, .+\.|Tự học .*theo lộ trình, nộp bài hằng tuần cho GV\.|Thêm 2 bài .*\/ tuần, GV chữa trên lớp\.)$/.test(s.trim());

/** Người hiện tại của PA thành giá trị ô chọn người: tài khoản nếu có, người ngoài nếu chỉ có tên, không có → `null`. */
export function nguoiCuaPa(pa: { performerUserId?: number | null; performer?: string | null }): NguoiChon | null {
  if (pa.performerUserId) return { kieu: 'tai_khoan', id: pa.performerUserId, ten: pa.performer ?? `#${pa.performerUserId}` };
  if (pa.performer) return { kieu: 'ngoai', ten: pa.performer };
  return null;
}
/** Giá trị form của PA hiện có (Sửa PA, Điều chỉnh trong Kết quả). */
export const giaTriCuaPa = (pa: { kind: string; description?: string | null; soBuoi?: number | null; performerUserId?: number | null; performer?: string | null; mocQuyChe?: string | null }): GiaTriPa =>
  ({ kind: pa.kind, description: moTaPa(pa), soBuoi: pa.soBuoi == null ? '' : String(pa.soBuoi), nguoi: nguoiCuaPa(pa), ghiRo: tenKhac(pa) ?? '',
    ...((MOC_QUY_CHE_SOS as readonly (string | null | undefined)[]).includes(pa.mocQuyChe) ? { quyCheSos: true } : {}) });
export function khacNguoi(a: NguoiChon | null, b: NguoiChon | null): boolean {
  if (!a || !b) return a !== b;
  if (a.kieu !== b.kieu) return true;
  return a.kieu === 'tai_khoan' ? a.id !== (b as typeof a).id : a.kieu === 'ngoai' ? a.ten.trim() !== (b as typeof a).ten.trim() : false;
}

/** Lỗi của form PA. `tienTo`: khoá ô riêng khi form nằm trong panel khác (Thay PA trong Kết quả: 'moi-'). `goc` (Sửa PA): ô KHÔNG đổi thì không kiểm — PA vượt buổi (Số buổi < đã dạy), mô tả cũ ngắn vẫn sửa được ô khác. */
export function loiFormPa(v: GiaTriPa, o: { toiThieu?: number; daDay?: number; goc?: GiaTriPa; tienTo?: string } = {}): LoiTruong[] {
  const { goc } = o;
  const tien = o.tienTo ?? '';
  const doi = (k: 'description' | 'soBuoi') => !goc || v[k].trim() !== goc[k].trim();
  const tenSai = v.kind === 'other_proposal' && !(goc && v.ghiRo.trim() === goc.ghiRo.trim()) ? kiemTenPa(v.ghiRo) : null;
  const loi: LoiTruong[] = [...(tenSai ? [{ khoa: `${tien}ghi-ro`, nhan: t('Tên phương án'), lyDo: tenSai }] : []), ...dsLoi([
    ...(doi('description') ? [{ khoa: `${tien}noi-dung`, nhan: t('Nội dung'), toiThieu: o.toiThieu ?? CHU_TOI_THIEU_CASE, toiDa: TRAN_CHU.noiDungPa }] : []),   // N35
  ], { [`${tien}noi-dung`]: chuThat(v.description, MAU_NOI_DUNG_PA) })];
  /* TU11: Xác nhận PA Tutor thôi bắt Số buổi — Số buổi (Tổng số buổi) luôn tuỳ chọn. */
  const sb = coSoBuoi(v.kind) && doi('soBuoi') ? kiemSoBuoiPa(v.soBuoi, o.daDay ?? 0) : null;
  if (sb) loi.push({ khoa: `${tien}so-buoi`, nhan: t('Số buổi'), lyDo: sb });
  const ng = coNguoiDay(v.kind) ? nguoiThieu(v.nguoi, false) : null;
  if (ng) loi.push({ khoa: `${tien}nguoi`, nhan: nhanNguoiDay(v.kind), lyDo: ng });
  return loi;
}

/** Thân gửi máy chủ của PA mới (Thêm PA, Thay PA) — cũng dùng cho Xác nhận PA. N339: Số buổi, người để trống thì KHÔNG gửi (Xác nhận PA: số máy gán còn nguyên). */
export function paPayload(v: GiaTriPa) {
  return {
    kind: v.kind, description: v.description.trim(), ...(coSoBuoi(v.kind) && v.soBuoi.trim() ? { soBuoi: soBuoiTu(v.soBuoi) } : {}),
    ...(coNguoiDay(v.kind) ? nguoiThanhPayload(v.nguoi) : {}),
    ...(v.kind === 'other_proposal' ? { ghiRoKhac: v.ghiRo.trim() } : {}),
  };
}

/** Đặt lại người của PA (Sửa PA, Xác nhận PA): đủ ba khoá — máy chủ thấy khoá là đặt lại, cả ba trống = xoá người. */
export const datLaiNguoi = (v: NguoiChon | null) => ({ performerSelf: false, performerUserId: null, performerName: null, ...nguoiThanhPayload(v) });

/**
 * Thân `PATCH /interventions/:id` (Sửa PA): CHỈ ô đã đổi — ô không đổi không gửi, nên máy chủ không kiểm lại (người cũ đã nghỉ, PA vượt
 * buổi). Đổi người → gửi đủ ba khoá người (cả ba trống = xoá người). Số buổi xoá trắng → `null`. `{}` = chưa sửa gì.
 */
export function thanSuaPa(v: GiaTriPa, goc: GiaTriPa, ngay: { moi: string; cu: string | null }): Record<string, unknown> {
  const body: Record<string, unknown> = {};
  if (v.description.trim() !== goc.description.trim()) body.description = v.description.trim();
  if (v.kind === 'other_proposal' && v.ghiRo.trim() !== goc.ghiRo.trim()) body.ghiRoKhac = v.ghiRo.trim();
  if (v.soBuoi.trim() !== goc.soBuoi.trim()) body.soBuoi = soBuoiTu(v.soBuoi);
  if (khacNguoi(v.nguoi, goc.nguoi)) Object.assign(body, datLaiNguoi(v.nguoi));
  if (ngay.moi && ngay.moi !== (ngay.cu ?? '')) body.startedDate = ngay.moi;
  return body;
}

// ------------------------------------------------------------------ Quyết định ở form Kết quả PA (Đợt 39b, khung v75)

/** Lựa chọn trên form. 'dieu_chinh' = đã mở Điều chỉnh mà chưa chọn cách; 'de_xuat' = Thay PA của PA quy chế (Head duyệt, PA cũ chạy tới khi duyệt). */
export type LuaChonKq = 'tiep_tuc' | 'dieu_chinh' | 'thay' | 'de_xuat' | 'xin_ho_tro' | 'ket_thuc_pa' | 'ket_thuc_case' | 'theo_doi';
export type FormKetQua = {
  /** '' = chưa chọn · null = lần ghi không có Quyết định. */
  luaChon: LuaChonKq | '' | null;
  outcome: string;
  /** null = không có ô Nhận xét chung, hoặc ô đó không bắt buộc. */
  nhanXet: string | null;
  /** Nội dung PA đang chạy · nội dung cho đợt tới. */
  noiDungPa: string; huong: string;
  lyDo: string;
  /** Chốt Case khi "Chưa đủ dữ liệu". */
  muc: string;
  moTa: string; luc?: string | null;
  /** `kind` trống = chưa chọn loại. */
  paMoi: GiaTriPa;
  /** Sửa lần ghi cũ: giá trị lúc mở (ô không đổi thì không kiểm lại) · `dc` = lần Điều chỉnh cũ: PA sau và trước lần đó. */
  cu?: { luaChon: LuaChonKq | null; nhanXet: string; huong: string; lyDo: string; moTa: string; paMoi: GiaTriPa; dc?: { v: GiaTriPa; goc: GiaTriPa } | null } | null;
};
/** Lựa chọn của một lần đã ghi; Điều chỉnh cũ hiện là Tiếp tục. */
export const luaChonDaGhi = (g: { decision: string | null; cuoi?: { ket: string } | null }): LuaChonKq | null => (g.cuoi ? (g.cuoi.ket === 'ket_thuc' ? 'ket_thuc_case' : 'theo_doi')
  : ({ keep: 'tiep_tuc', adjust: 'tiep_tuc', replace: 'thay', ask_manager: 'xin_ho_tro', end: 'ket_thuc_pa', xin_ket_thuc: 'ket_thuc_pa' } as Record<string, LuaChonKq>)[g.decision ?? ''] ?? null);
/**
 * Lựa chọn hiện trên form. Lần cuối mở mới thì chọn sẵn Chốt Case; mở từ nháp (`tuNhap`) thì chỉ hiện cái người đó đã chọn; HV vắng MT
 * (`vangMt`, Đợt 62b, N539 ⑤) thì để trống, người ghi phải tự chọn. Lựa chọn của kỳ thường
 * không mang sang lần cuối, và ngược lại (nháp lưu trước khi PA thành PA cuối).
 */
export function luaChonHien(x: { chon: LuaChonKq | ''; coCuoi: boolean; lanCuoi: boolean; tuNhap: boolean; vangMt?: boolean }): LuaChonKq | '' | null {
  const cuaCuoi = x.chon === 'ket_thuc_case' || x.chon === 'theo_doi';
  if (x.coCuoi) return cuaCuoi ? x.chon : x.tuNhap || x.vangMt ? '' : 'ket_thuc_case';
  return x.lanCuoi ? null : cuaCuoi ? '' : x.chon;
}

/** Ô ít dùng của form, chỉ có khoá khi khác giá trị điền sẵn. Chữ người gõ, chưa kiểm. */
const O_KHAC_NHAP = ['ngay', 'tuan', 'mtDung', 'mtTong', 'mtNgay', 'khongLam', 'lyDoKhongLam'] as const;
/** Đợt 39b-5: phần Quyết định của nháp Kết quả PA, đủ mọi ô đã chọn, đã gõ. `chon` trống = chưa chọn; `lucCase` = mốc bản mô tả đang sửa; `nguoiDay` null = đã bỏ trống. */
export type NhapQd = { chon: LuaChonKq | ''; lyDo: string; muc: string; moTa: string; lucCase: string | null; paMoi: GiaTriPa | null;
  khac: Partial<Record<(typeof O_KHAC_NHAP)[number], string>> & { nguoiDay?: NguoiChon | null } };
const LUA_CHON_KQ: readonly LuaChonKq[] = ['tiep_tuc', 'dieu_chinh', 'thay', 'de_xuat', 'xin_ho_tro', 'ket_thuc_pa', 'ket_thuc_case', 'theo_doi'];
const chuoi = (v: unknown): string => (typeof v === 'string' ? v : '');
function docNguoi(v: any): NguoiChon | null {
  if (v?.kieu === 'toi') return { kieu: 'toi' };
  if (v?.kieu === 'tai_khoan' && Number.isInteger(v.id)) return { kieu: 'tai_khoan', id: v.id, ten: chuoi(v.ten) };
  return v?.kieu === 'ngoai' && chuoi(v.ten).trim() ? { kieu: 'ngoai', ten: v.ten } : null;
}
/** Đọc và gọn phần Quyết định của nháp; web (so "đã lưu") và máy chủ (lưu) dùng chung nên thứ tự khoá cố định. Không có gì → null. */
export function docNhapQd(v: unknown): NhapQd | null {
  if (!v || typeof v !== 'object') return null;
  const x = v as any, p = x.paMoi, kh = x.khac && typeof x.khac === 'object' ? x.khac : {};
  const kind = p && ((INTERVENTION_KINDS as readonly string[]).includes(p.kind) || mucPaCua(p.kind)) ? p.kind as string : '';
  const paMoiGon: GiaTriPa | null = p && (kind || chuoi(p.description).trim()) ? { kind, description: chuoi(p.description).trim(), soBuoi: chuoi(p.soBuoi), nguoi: docNguoi(p.nguoi), ghiRo: chuoi(p.ghiRo).trim() } : null;
  const khac: NhapQd['khac'] = {};
  for (const k of O_KHAC_NHAP) if (chuoi(kh[k])) khac[k] = kh[k];
  if (kh.nguoiDay !== undefined) khac.nguoiDay = docNguoi(kh.nguoiDay);
  const moTa = chuoi(x.moTa).trim();
  const n: NhapQd = { chon: LUA_CHON_KQ.includes(x.chon) ? x.chon : '', lyDo: chuoi(x.lyDo).trim(), muc: (CASE_OUTCOMES as readonly string[]).includes(x.muc) ? x.muc : '',
    moTa, lucCase: moTa ? chuoi(x.lucCase) || null : null, paMoi: paMoiGon, khac };
  return n.chon || n.lyDo || n.muc || n.moTa || n.paMoi || Object.keys(khac).length ? n : null;
}
export const LY_DO_KQ_TOI_DA = 1000;
/** Ô quá trần trong nháp: [tên ô, trần, số ký tự]; null = lưu được. */
export function nhapQdQuaTran(n: NhapQd | null): [string, number, number] | null {
  if (!n) return null;
  const o: [string, string, number][] = [['Lý do', n.lyDo, LY_DO_KQ_TOI_DA], ['Mô tả', n.moTa, TRAN_CHU.moTaCase], ['Nội dung', n.paMoi?.description ?? '', TRAN_CHU.noiDungPa],
    ['Tên phương án', n.paMoi?.ghiRo ?? '', 200], ...Object.values(n.khac).map((v): [string, string, number] => ['Ô khác', typeof v === 'string' ? v : v && 'ten' in v ? v.ten : '', 500])];
  const q = o.find(([, chu, tran]) => chu.length > tran);
  return q ? [q[0], q[2], q[1].length] : null;
}
/** TU2: "a / b buổi" (b trống → "a buổi"), không gãy dòng ở mọi ngôn ngữ. */
export const abBuoi = (a: number, b: number | null | undefined): string => (b != null ? t('{a} / {b} buổi', { a, b }) : t('{n} buổi', { n: a })).replace(/ /g, '\u00a0');
/** "1/4 buổi" (đã học / tổng) của PA có tổng số buổi, không gãy dòng như `abBuoi`. */
export const daTongBuoi = (da: number, tong: number): string => t('{da}/{tong} buổi', { da, tong }).replace(/ /g, '\u00a0');

const dongPaMoi = (x: LuaChonKq | '' | null) => x === 'thay' || x === 'de_xuat' || x === 'theo_doi';

/** Ô có nhãn mẫu: tối thiểu đếm chữ thật, trần đếm chữ gửi đi; giữ nguyên chữ cũ (`cu`) thì không kiểm. */
function loiOMau(khoa: string, nhan: string, chu: string, mau: Mau, toiDa: number, cu?: string): LoiTruong[] {
  if (cu !== undefined && chu.trim() === cu.trim()) return [];
  const ngan = dsLoi([{ khoa, nhan, toiThieu: CHU_TOI_THIEU_CASE }], { [khoa]: chuThat(chu, mau) });
  return ngan.length ? ngan : dsLoi([{ khoa, nhan, toiDa }], { [khoa]: chu });
}

/** Ô còn thiếu của form Kết quả PA, theo thứ tự trên form (Mini Test, số buổi, dòng Tutor kiểm riêng). */
export function loiChonKetQua(x: FormKetQua): LoiTruong[] {
  const cu = x.cu && x.cu.luaChon === x.luaChon ? x.cu : null;
  const loi = dsLoi([{ khoa: 'ket-qua', nhan: t('Tiến triển'), chon: true }], { 'ket-qua': x.outcome });
  if (x.nhanXet !== null) loi.push(...loiOMau('tien-trien', t('Nhận xét'), x.nhanXet, MAU_KET_QUA_PA, TRAN_CHU.ketQuaPa, x.cu?.nhanXet));
  if (x.luaChon === '') loi.push(...dsLoi([{ khoa: 'quyet-dinh', nhan: t('Quyết định'), chon: true }], {}));
  if (x.luaChon === 'dieu_chinh') loi.push(...dsLoi([{ khoa: 'cach', nhan: t('Cách điều chỉnh'), chon: true }], {}));
  if (x.luaChon === 'tiep_tuc') loi.push(...loiOMau('huong', t('Hướng cải thiện'), x.huong, MAU_NOI_DUNG_PA, TRAN_CHU.noiDungPa, cu?.huong));
  if (x.luaChon === 'ket_thuc_case' && x.outcome === 'insufficient') loi.push(...dsLoi([{ khoa: 'muc-case', nhan: t('Kết quả của Case'), chon: true }], { 'muc-case': x.muc }));
  if (x.luaChon === 'theo_doi') loi.push(...loiOMau('mo-ta', t('Mô tả Case'), x.moTa, MAU_MO_TA_CASE, TRAN_CHU.moTaCase, cu?.moTa));
  if (dongPaMoi(x.luaChon)) {
    loi.push(...(x.paMoi.kind ? loiFormPa(x.paMoi, { tienTo: 'moi-', goc: cu?.paMoi.kind === x.paMoi.kind ? cu.paMoi : undefined })
      : dsLoi([{ khoa: 'moi-loai', nhan: t('Phương án mới'), chon: true }], {})));
  }
  const toiThieu = x.luaChon === 'thay' ? 1 : x.luaChon === 'de_xuat' || x.luaChon === 'xin_ho_tro' || x.luaChon === 'ket_thuc_pa' ? CHU_TOI_THIEU_CASE : 0;
  if (toiThieu && !(cu && x.lyDo.trim() === cu.lyDo.trim())) {
    loi.push(...dsLoi([{ khoa: 'ly-do', nhan: x.luaChon === 'xin_ho_tro' ? t('Cần Head giúp gì') : t('Lý do'), toiThieu }], { 'ly-do': x.lyDo }));
  }
  return loi;
}

/** Phần Quyết định của thân `POST /interventions/:id/result` và `/followups/:id/sua`. Kết thúc PA gửi `xin_ket_thuc` ở mọi vai; máy chủ khép ngay khi người gửi có quyền duyệt. */
export function thanGuiKetQua(x: FormKetQua): Record<string, unknown> {
  const lyDo = x.lyDo.trim() || undefined;
  switch (x.luaChon) {
    case 'tiep_tuc': {
      /* Lần Điều chỉnh cũ: giữ số buổi, người đã ghi, nội dung đang gõ. */
      const dc = x.cu?.dc, adjust = dc ? thanSuaPa({ ...dc.v, description: x.huong }, dc.goc, { moi: '', cu: null }) : {};
      return Object.keys(adjust).length ? { decision: 'adjust', adjust, decisionNote: x.cu!.lyDo.trim() || undefined } : { decision: 'keep', noiDung: x.huong.trim() };
    }
    case 'thay': return { decision: 'replace', newPlan: paPayload(x.paMoi), decisionNote: lyDo };
    /* Gửi nội dung đang chạy: không gửi thì máy chủ lấy Hướng cải thiện còn trong nháp. */
    case 'de_xuat': return { decision: 'keep', noiDung: x.noiDungPa, deXuatPa: { ...paPayload(x.paMoi), lyDo } };
    case 'xin_ho_tro': return { decision: 'ask_manager', decisionNote: lyDo };
    case 'ket_thuc_pa': return { decision: 'xin_ket_thuc', decisionNote: lyDo };
    case 'ket_thuc_case': return { cuoi: { ket: 'ket_thuc', ...(x.outcome === 'insufficient' ? { muc: x.muc } : {}) } };
    case 'theo_doi': return { cuoi: { ket: 'theo_doi', moTa: x.moTa.trim(), luc: x.luc, paMoi: paPayload(x.paMoi) } };
    default: return {};
  }
}

/** Lựa chọn này có gửi thẻ cho Head không: chữ nút và chữ báo sau khi lưu dùng chung. */
export const guiHeadDuyet = (x: { luaChon: LuaChonKq | '' | null; kindMoi: string; duyetDuoc: boolean }): boolean =>
  x.luaChon === 'de_xuat' || (x.luaChon === 'ket_thuc_pa' && !x.duyetDuoc) || ((x.luaChon === 'thay' || x.luaChon === 'theo_doi') && isProposalKind(x.kindMoi));
/** `conPaChay` (Đợt 54): Case còn PA khác đang chạy → người không có quyền duyệt chỉ xin chốt Case, Head duyệt. */
export const nutLuuKetQua = (x: { luaChon: LuaChonKq | '' | null; kindMoi: string; duyetDuoc: boolean; conPaChay?: boolean }): string =>
  guiHeadDuyet(x) ? t('Lưu, gửi Head duyệt') : x.luaChon === 'ket_thuc_case' ? (x.conPaChay && !x.duyetDuoc ? t('Lưu, xin chốt Case') : t('Lưu, chốt Case')) : x.luaChon === 'theo_doi' ? t('Lưu và chạy PA mới') : t('Lưu');

// ------------------------------------------------------------------ Nhật ký PA (Sửa PA; dòng PA — "Nhật ký PA (n)")

type MatNhatKy = { description: string | null; performer: string | null; soBuoi?: number | null; startedDate?: string | null };
export type PaNhatKy = {
  id: number; kind: string; soBuoi?: number | null; performer: string | null; startedDate?: string | null;
  createdAt?: string | null; recordedBy?: string | null; nguonTao?: string | null;
  revisions?: readonly { id: number; on: string; source: string; by: string | null; reason: string; before: MatNhatKy; after: MatNhatKy }[];
};
export type KetQuaNhatKy = {
  id: number; interventionId: number; observedOn: string; observerName?: string | null; cycleDue?: string | null; /** N469: kỳ của lần ghi, PA 4 tuần. */ ky?: PaKy;
  soBuoi?: number | null; buoiDuKien?: number | null; nguoiDay?: string | null;
};
/** Một dòng: `ngay` ISO, `ai` (đậm cùng ngày), `chu` phần sau. */
export type DongNhatKyPa = { khoa: string; ngay: string; ai: string; chu: string };

const NGUON_SUA_PA: Record<string, string> = { adjust: t('Điều chỉnh'), confirm_edit: t('Sửa khi xác nhận PA'), sua_pa: t('Sửa PA'), tiep_tuc: t('Nội dung đợt tới') };

/**
 * NHẬT KÝ PA (mockup pa-dong-bo §6), mới nhất lên trên: dòng Tạo (giá trị LÚC TẠO = bản cũ của lần sửa đầu) · mỗi lần Kết quả
 * ("Kết quả W1–W2 OCT · dạy 3 buổi", OV-12a: kỳ của hạn) · mỗi lần Sửa PA / Điều chỉnh (cũ → mới, chỉ ô đổi).
 */
export function nhatKyPa(pa: PaNhatKy, ketQua: readonly KetQuaNhatKy[], homNay: string): DongNhatKyPa[] {
  const revs = pa.revisions ?? [];
  const nhanNguoi = nhanNguoiDay(pa.kind);
  const tuan = (d: string | null | undefined) => (d ? tuanLich(d, homNay) : t('chưa đặt'));
  const dau = revs[0]?.before ?? { performer: pa.performer, soBuoi: pa.soBuoi ?? null };
  const nguoiTao = !coNguoiDay(pa.kind) ? null
    : nhanNguoi === 'Người dạy' ? (dau.performer ? t('dạy {performer}', { performer: dau.performer }) : t('người dạy trống')) : dau.performer ? t('thực hiện {performer}', { performer: dau.performer }) : null;
  const dong: (DongNhatKyPa & { hang: number; id: number })[] = [{
    khoa: `tao-${pa.id}`, ngay: ngayTheoGioVN(pa.createdAt) ?? pa.startedDate ?? '', ai: pa.nguonTao || !pa.recordedBy ? 'Web' : pa.recordedBy,
    chu: [t('Tạo "{x}"', { x: INTERVENTION_KIND_LABEL[pa.kind as keyof typeof INTERVENTION_KIND_LABEL] ?? pa.kind }),
      dau.soBuoi != null ? t('{soBuoi} buổi', { soBuoi: dau.soBuoi }) : null, nguoiTao].filter(Boolean).join(' · '),
    hang: 0, id: pa.id,
  }];
  for (const f of ketQua) {
    if (f.interventionId !== pa.id) continue;
    dong.push({
      khoa: `kq-${f.id}`, ngay: f.observedOn, ai: f.observerName ?? '—',
      chu: [t('Kết quả {x}', { x: f.cycleDue ? kyGhiKetQua(f.cycleDue, homNay, f.ky) : tuan(f.observedOn) }), f.soBuoi == null ? null : f.buoiDuKien != null ? t('dạy {a} / {b} buổi', { a: f.soBuoi, b: f.buoiDuKien }) : t('dạy {soBuoi} buổi', { soBuoi: f.soBuoi }),
        f.nguoiDay && f.nguoiDay !== f.observerName ? t('người dạy {nguoiDay}', { nguoiDay: f.nguoiDay }) : null].filter(Boolean).join(' · '),
      hang: 1, id: f.id,
    });
  }
  for (const r of revs) {
    const a = r.before; const b = r.after;
    const doi = [
      (a.soBuoi ?? null) !== (b.soBuoi ?? null) ? t('Số buổi {x} → {x2}', { x: a.soBuoi ?? t('trống'), x2: b.soBuoi ?? t('trống') }) : null,
      a.description !== b.description ? t('Nội dung đổi') : null,
      a.performer !== b.performer ? `${nhanNguoi} ${a.performer ?? t('trống')} → ${b.performer ?? t('trống')}` : null,
      (a.startedDate ?? null) !== (b.startedDate ?? null) ? t('Bắt đầu {tuan} → {tuan2}', { tuan: tuan(a.startedDate), tuan2: tuan(b.startedDate) }) : null,
      r.source !== 'sua_pa' && r.source !== 'tiep_tuc' && r.reason ? t('Lý do: {reason}', { reason: r.reason }) : null,
    ];
    dong.push({ khoa: `sua-${r.id}`, ngay: r.on, ai: r.by ?? 'Web', chu: [NGUON_SUA_PA[r.source] ?? t('Điều chỉnh'), ...doi].filter(Boolean).join(' · '), hang: 2, id: r.id });
  }
  /* Cùng ngày: Tạo trước Kết quả trước lần sửa (Điều chỉnh ghi cùng lúc Kết quả). */
  dong.sort((x, y) => (x.ngay !== y.ngay ? (x.ngay < y.ngay ? 1 : -1) : x.hang !== y.hang ? y.hang - x.hang : y.id - x.id));
  return dong.map(({ khoa, ngay, ai, chu }) => ({ khoa, ngay, ai, chu }));
}
/** Số dòng Nhật ký PA — "Nhật ký PA (n)" ở dòng PA (Task 6), cùng danh sách `nhatKyPa` vẽ. */
export const soDongNhatKyPa = (pa: PaNhatKy, ketQua: readonly KetQuaNhatKy[]): number =>
  1 + ketQua.filter((f) => f.interventionId === pa.id).length + (pa.revisions?.length ?? 0);

// ------------------------------------------------------------------ dòng PA ở panel Case (Task 6): nút Kết quả · ⋯ Sửa PA · Xoá PA

type PaDong = { kind: string; status: string; preset?: boolean; confirmedAt?: string | null; approvalState?: string | null; ghiDuoc?: boolean;
  /** N37: cờ máy chủ (`cachXoaPa`) — 'ngay' xoá vào Thùng rác · 'xin' gửi QL duyệt (PA theo quy chế) · null không quyền. */
  xoa?: 'ngay' | 'xin' | null;
  /** N273 c18: cờ máy chủ từng PA — người xem "Kết thúc sớm…" / Mở lại PA này (GV phụ trách · GVCN · Head · QT). */
  ketThucSom?: boolean;
  /** Đợt 39b: thẻ xin Kết thúc PA đang chờ Head → ẩn "Kết thúc sớm…"; Kết quả vẫn ghi được. */
  theKetThuc?: object | null };

/** PA đang chạy — cùng chặn với máy chủ (`chanPaChuaChay`): chưa khép, không chờ Quản lý duyệt, PA quy chế đã xác nhận. */
export const paDangChay = (pa: PaDong): boolean =>
  (pa.status === 'planned' || pa.status === 'started') && pa.approvalState !== 'pending' && !(pa.preset && !pa.confirmedAt);

/**
 * Nút trên dòng PA: `ketQua` (nút Kết quả) và `sua` (⋯ Sửa PA) cùng luật — người xem ghi được Kết quả của PA (`ghiDuoc`) và PA đang chạy.
 * `xoa` (⋯ Xoá PA, N37): theo cờ máy chủ `pa.xoa` — kể cả PA đã có kết quả, Case đã hoàn thành, PA quy chế (gửi QL duyệt).
 * `ketThuc` ("Kết thúc sớm…" ở thẻ PA — N273 c18, MỘT chỗ kết thúc PA sớm): PA theo quy chế đang chạy, người xem là GV phụ trách / GVCN / Head / QT
 * (`pa.ketThucSom`, PA cũ không cờ: `coTheKetThucPa` cấp Case). Bổ trợ miễn phí theo quy chế: người ghi được Kết quả — nút mở form Kết quả ở lần cuối
 * (Mini Test / "Không làm Mini Test"). Bổ trợ (nhóm) không có.
 */
export function nutDongPa(pa: PaDong, xem: { caseXong: boolean; coTheKetThucPa?: boolean }): { ketQua: boolean; sua: boolean; xoa: boolean; ketThuc: boolean } {
  const ghi = !!pa.ghiDuoc && paDangChay(pa);
  /* RKC-2b: ⋯ Sửa PA cả khi PA đã kết thúc (máy chủ `suaPa` mở) — chỉ PA chưa chạy / đã huỷ không sửa. */
  return {
    ketQua: ghi, sua: ghi || (!!pa.ghiDuoc && pa.status === 'completed'), xoa: !!pa.xoa,
    ketThuc: !xem.caseXong && !pa.theKetThuc && (!!pa.preset || pa.kind === 'bo_tro_mien_phi') && pa.kind !== 'bo_tro' && pa.status === 'started' && paDangChay(pa)
      && (pa.kind === 'bo_tro_mien_phi' ? ghi : !!(pa.ketThucSom ?? xem.coTheKetThucPa)),
  };
}

/**
 * #3 (G2-05): PA `paId` là PA cuối còn chạy của Case, Case chưa xong, người xem hoàn thành được Case (cùng điều kiện nút Chốt Case: `canClose`, không Case tạm).
 * `hoanThanh.an` (PA quy chế chưa khép) không xét: PA đó chính là PA đang ghi.
 */
export function paCuoiHoanThanh(data: { status: string; viewer: { canClose?: boolean }; sos?: { tam?: boolean } | null; interventions?: readonly { id: number; status: string }[] | null }, paId: number): boolean {
  if (data.status === 'done' || !data.viewer.canClose || data.sos?.tam) return false;
  return !(data.interventions ?? []).some((x) => x.id !== paId && (x.status === 'planned' || x.status === 'started'));
}
