/**
 * LUẬT MT0 (PR-MT0, đặc tả T5, T5b) — lượt Mock số 0 cho em lớp thường FOU/BE/ELE được ghi hướng Lên FT.
 * MT0 = một dòng `assessment_attempts` `kind = 'mt0'`, `attempt_no = 0`, ở tuần sau khi HV thi xong Final (N335; lớp Final trước 04/01/2027: ở tuần Final); chấm band;
 * SOS chỉ để nhìn (không tín hiệu / Case / PA / Phối hợp). Chốt ở Chuyển tiếp lớp thì thành mốc đầu vào của lộ trình FT mới.
 * Thuần: không đọc DB, ngày truyền vào.
 */
import { hanTai, lechTuThuHai } from './hanMacDinh.ts';
import { mondayOfDate } from './week.ts';
import { tuanLich } from './hienThiNgay.ts';
import { addDaysIso } from './sos.ts';
import type { ProgrammeCode } from './normal.ts';
import type { Huong } from './lenLop.ts';
import { ASSESSED_SKILLS, type AssessedSkill } from './skills.ts';
import { goiYKyVong } from './cuoiKhoa.ts';
import { t } from '../i18n/index.ts';
import { fmtBand } from './display.ts';
import { daHuyThat } from './fasttrack.ts';

/** Chương trình có MT0 (không Pre FOU). */
export const MT0_CHUONG_TRINH: readonly ProgrammeCode[] = ['FOU', 'BE', 'ELE'];
/** Band ≤ Target − 2.0 thì chip SOS. */
export const MT0_SOS_CACH = 2.0;

export const laMt0 = (a: { kind?: string | null }): boolean => a.kind === 'mt0';

/**
 * MT THÊM (Đợt 44, A6; N478 câu 19): MT4.1 xen giữa hai MT chính của HV Fast Track = một dòng `assessment_attempts` `kind = 'mtp'`, `attempt_no = 4.1`. Chấm, hạn, vắng,
 * dời như MT; KHÔNG vào Overall, MT gần nhất, số MT, kỳ vọng, SOS, Case, Phân tích, xuất điểm, Báo cáo PH.
 */
export const laMtThem = (a: { kind?: string | null }): boolean => a.kind === 'mtp';
/** MT của lộ trình Fast Track (MT chính lẫn MT thêm): gọi "MTn", vắng, dời, nhập bù như nhau. */
export const laMtFt = (a: { kind?: string | null }): boolean => a.kind === 'mock' || laMtThem(a);
/** Lượt không so kỳ vọng, không ra SOS: MT0 và MT thêm. */
export const khongKyVong = (a: { kind?: string | null }): boolean => laMt0(a) || laMtThem(a);
/** Câu đọc điểm chính bỏ MT thêm (alias `a` = assessment_attempts). */
export const BO_MT_THEM_SQL = (a: string) => `${a}.kind != 'mtp'`;

export const coMt0 = (ma: ProgrammeCode | string | null, huong: Huong | string): boolean =>
  huong === 'fast_track' && !!ma && (MT0_CHUONG_TRINH as readonly string[]).includes(ma);

/** Hạn chấm MT0 = thứ Tư tuần sau tuần thi (= luật lớp thường, đặc tả §1; PR-CT2). Tính khi đọc nên không migrate. */
const hanTheoTuanThi = (ma: 'cham_test' | 'cham_final_len_ft', tuanThi: string): string => { const t2 = mondayOfDate(tuanThi.slice(0, 10)); return addDaysIso(t2, lechTuThuHai(hanTai(ma, t2))); };
export const hanChamMt0 = (tuanThi: string): string => hanTheoTuanThi('cham_test', tuanThi);   // QTV2-HAN (gốc +9)
/** N335: hạn chấm Final của lớp có HV lên FT = thứ Hai tuần sau tuần thi. */
export const hanChamFinalLenFt = (tuanThi: string): string => hanTheoTuanThi('cham_final_len_ft', tuanThi);

/** N335 (chủ SP 22/12): lớp có tuần Final từ mốc này → thi Final xong, tuần sau mới MT0 + bổ trợ. Lớp Final trước mốc giữ cách cũ. */
export const MOC_FINAL_ROI_MT0 = '2027-01-04';
/** N350: tuần vào FT điền sẵn = tuần Final + mấy tuần (BE, ELE: tuần 12); Head chọn tuần khác được. */
export const TUAN_VAO_FT_SAU_FINAL = 2;
/** N345: trượt nhiều kỹ năng ở mức 50–59 % → tối đa mấy buổi bổ trợ trong tuần sau Final. */
export const TRAN_BUOI_BO_TRO_LEN_FT = 6;

/** Lớp theo luật N335 không — hỏi bằng tuần Final của LỚP (HV thi bù muộn không đổi luật). */
export const finalRoiMt0 = (tuanFinalLop: string | null | undefined): boolean => !!tuanFinalLop && mondayOfDate(tuanFinalLop.slice(0, 10)) >= MOC_FINAL_ROI_MT0;

const thuHai = (ngay: string): string => mondayOfDate(ngay.slice(0, 10));
/** N347: Head chọn vào FT không muộn hơn tuần Final của lớp = HV lên sớm (MT0 không chờ Final). Chưa có quyết định → không. */
export const lenFtSom = (tuanVao: string | null | undefined, tuanFinalLop: string): boolean => !!tuanVao && thuHai(tuanVao) <= thuHai(tuanFinalLop);

/**
 * Tuần MT0 mặc định. `tuanFinalCuoi` = tuần muộn nhất trong các kỹ năng Final còn thi của HV (chưa có bài Final → theo lớp). `tuanVao` = tuần vào FT Head chọn
 * (N347): MT0 ở tuần trước đó, vào ngay tuần sau Final thì cùng tuần; không trước tuần sau bài Final cuối, trừ HV lên sớm. Chưa có → tuần sau Final.
 */
export function tuanMt0(o: { tuanFinalLop: string | null; tuanFinalCuoi: string | null; tuanVao?: string | null }): string | null {
  if (!finalRoiMt0(o.tuanFinalLop)) return o.tuanFinalLop;
  const sauFinal = addDaysIso(thuHai(o.tuanFinalCuoi ?? o.tuanFinalLop!), 7);
  if (!o.tuanVao) return sauFinal;
  const vao = thuHai(o.tuanVao), tuan = vao === addDaysIso(thuHai(o.tuanFinalLop!), 7) ? vao : addDaysIso(vao, -7);
  return !lenFtSom(vao, o.tuanFinalLop!) && tuan < sauFinal ? sauFinal : tuan;
}

/** N340: tuần điền sẵn khi xếp tay MT0 — `tuan` = `tuanMt0` (lớp thường) hoặc tuần trước MT1 (FT); không có hoặc đã qua → tuần này (`nay` = thứ Hai). */
export const tuanMt0DienSan = (tuan: string | null | undefined, nay: string): string => (tuan && tuan.slice(0, 10) > nay ? tuan.slice(0, 10) : nay);

/**
 * Tuần vào lớp mới điền sẵn khi chuyển lớp ở Cuối khoá: tuần sau Final. N335: Lên FT có MT0 → Final + `TUAN_VAO_FT_SAU_FINAL` (tuần đó đã qua → tuần gần
 * nhất sau đó; Final còn xa quá danh sách → tuần cuối danh sách). `tuanChon` = các thứ Hai chọn được, tăng dần.
 */
export function tuanVaoLopMacDinh(o: { ma: string | null; huong: string; tuanFinal: string | null; tuanChon: readonly string[] }): string {
  const ds = o.tuanChon;
  if (!o.tuanFinal) return ds[0] ?? '';
  const sau = (n: number) => addDaysIso(mondayOfDate(o.tuanFinal!.slice(0, 10)), 7 * n);
  if (finalRoiMt0(o.tuanFinal) && coMt0(o.ma, o.huong)) return ds.find((w) => w >= sau(TUAN_VAO_FT_SAU_FINAL)) ?? ds[ds.length - 1] ?? '';
  return ds.includes(sau(1)) ? sau(1) : ds[0] ?? '';
}

/** Tuần muộn nhất của MT0: thứ Hai tuần 2 FT; chưa có tuần vào FT thì tuần Cuối khoá + 14 ngày. */
export function tuanMuonNhatMt0(o: { tuanBatDauFt: string | null; tuanCuoiKhoa: string | null }): string | null {
  if (o.tuanBatDauFt) return addDaysIso(mondayOfDate(o.tuanBatDauFt.slice(0, 10)), 7);
  if (o.tuanCuoiKhoa) return addDaysIso(mondayOfDate(o.tuanCuoiKhoa.slice(0, 10)), 14);
  return null;
}

/**
 * Tuần sớm nhất / muộn nhất của MT0 xếp ở lớp thường — một luật cho xếp một HV và xếp nhiều. `final` = tuần Final của chính HV (thi bù muộn thì tính từ đó);
 * `tuanVao` = tuần vào FT Head chọn: muộn nhất tuần sau tuần đó, HV lên sớm không có "sớm nhất" (N347). Luật cũ không xét tuần vào.
 */
export function khungTuanMt0(tuanFinalLop: string | null, final: { dau: string; cuoi: string } | null | undefined, tuanVao: string | null = null): { tuanSomNhat: string | null; tuanMuonNhat: string | null } {
  if (!finalRoiMt0(tuanFinalLop)) return { tuanSomNhat: final?.dau ?? tuanFinalLop, tuanMuonNhat: tuanMuonNhatMt0({ tuanBatDauFt: null, tuanCuoiKhoa: tuanFinalLop }) };
  const tuanSomNhat = lenFtSom(tuanVao, tuanFinalLop!) ? null : tuanMt0({ tuanFinalLop, tuanFinalCuoi: final?.cuoi ?? null });
  const muon = tuanMuonNhatMt0({ tuanBatDauFt: tuanVao, tuanCuoiKhoa: final && final.cuoi > tuanFinalLop! ? final.cuoi : tuanFinalLop });
  return { tuanSomNhat, tuanMuonNhat: tuanSomNhat && muon! < tuanSomNhat ? tuanSomNhat : muon };
}

/**
 * Kiểm tuần mới của MT0: không sớm hơn tuần Cuối khoá (N335: tuần sau Final; `tuanSomNhat`, so với tuần sớm nhất `tuanDau`), muộn nhất tuần 2 FT (so với
 * tuần muộn nhất `tuanMoi`), luôn trước MT1. Hợp lệ → null.
 */
export function kiemTuanMt0(o: {
  tuanMoi: string; tuanMuonNhat: string | null; tuanMt1: string | null; tuanDau?: string | null; tuanSomNhat?: string | null;
}): string | null {
  const moi = mondayOfDate(o.tuanMoi.slice(0, 10));
  if (o.tuanSomNhat && mondayOfDate((o.tuanDau ?? o.tuanMoi).slice(0, 10)) < mondayOfDate(o.tuanSomNhat.slice(0, 10))) {
    return t('MT0 sớm nhất {tuanLich}.', { tuanLich: tuanLich(o.tuanSomNhat) });
  }
  if (o.tuanMuonNhat && moi > o.tuanMuonNhat.slice(0, 10)) return t('MT0 muộn nhất {tuanLich}.', { tuanLich: tuanLich(o.tuanMuonNhat) });
  if (o.tuanMt1 && moi >= mondayOfDate(o.tuanMt1.slice(0, 10))) return t('MT0 phải trước MT1 ({tuanLich}).', { tuanLich: tuanLich(o.tuanMt1) });
  return null;
}

/**
 * Kỹ năng MT0 có band ≤ Target − 2.0 (chip SOS hiển thị). Target null → không SOS. KY-VONG-MT0 (chủ SP 14/11): em lớp thường (`ct` = chương trình
 * lớp của MT0) đạt mốc Kỳ vọng (`goiYKyVong`) → không SOS. `huy` = kỹ năng Đã huỷ (`kyNangHuy`).
 */
export function kyNangSosMt0(bands: Partial<Record<AssessedSkill, number | null>>, target: number | null, ct: string | null | undefined, huy: readonly string[] = []): { skill: AssessedSkill; band: number }[] {
  if (target === null || target === undefined) return [];
  if (goiYKyVong(ct, bands, huy)?.dat) return [];
  return ASSESSED_SKILLS.flatMap((skill) => {
    const band = huy.includes(skill) || (skill === 'writing' && (huy.includes('writing1') || huy.includes('writing2'))) ? null : bands[skill];   // kỹ năng Đã huỷ: không chip
    return band !== null && band !== undefined && band <= target - MT0_SOS_CACH ? [{ skill, band }] : [];
  });
}

/** Kỹ năng Đã huỷ của một lượt (`daHuyThat`) — dòng `attempt_skills` đã nạp hoặc chuỗi `GROUP_CONCAT(skill)`. */
export const kyNangHuy = (x: readonly { skill: string; sit_status?: string | null; huy_vang?: number | null }[] | string | null | undefined): string[] =>
  typeof x === 'string' ? x.split(',') : (x ?? []).filter(daHuyThat).map((r) => r.skill);

export type TrangThaiMt0 = 'cho' | 'dung' | 'khong_dung' | 'huy';

/** Suy ra, không lưu: huỷ › nằm ở lộ trình FT = dùng › khoá đã đóng hoặc đã chọn đường khác (`huongFt` = Lên FT hoặc chưa chọn, N340) = không dùng › chờ. */
export function trangThaiMt0(o: { status: string; trongLoTrinhFt: boolean; huongFt: boolean; khoaDaDong: boolean }): TrangThaiMt0 {
  if (o.status === 'cancelled') return 'huy';
  if (o.trongLoTrinhFt) return 'dung';
  if (o.khoaDaDong || !o.huongFt) return 'khong_dung';
  return 'cho';
}

export function nhanMt0(tt: TrangThaiMt0): string {
  return tt === 'khong_dung' ? t('MT0 · không dùng') : tt === 'huy' ? t('MT0 · huỷ') : 'MT0';
}

/** Chip SOS MT0: `W 4.0 SOS`. */
export const chipSosMt0 = (x: { skill: AssessedSkill; band: number }): string =>
  `${x.skill[0].toUpperCase()} ${fmtBand(x.band)} SOS`;
