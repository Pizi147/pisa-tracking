/**
 * CUỐI KHOÁ LỚP THƯỜNG — luật thuần (T47, T48, T49, T54, §6.3, §6.4, PF3, M-05, M-21).
 *
 * MỘT nơi ra: % tổng → dải → hướng gợi ý → bổ trợ miễn phí nếu lên. Máy chủ (`normal/cuoiKhoa.ts`), lưới, hồ sơ HV,
 * Hành trình, Excel, việc, Case sau chuyển và màn Chuyển tiếp lớp (PR-CT) đều đọc hàm ở đây — không nơi nào gõ lại
 * con số 50 / 60 / 70.
 *
 * Dải xét trên tỷ lệ CHƯA làm tròn: 0.595 là 50–59, 0.6 là 60–69, 0.6999 là 60–69, 0.7 là Pass. Làm tròn chỉ để hiện.
 * Hướng gợi ý KHÔNG lưu (sửa điểm thì gợi ý đổi theo); Quản lý quyết ở màn Chuyển lớp (Q30-3: không còn thẻ duyệt).
 */
import { mocThuong } from './sos.ts';
import { HAN_HANG, hanTai, lechTuThuHai } from './hanMacDinh.ts';
import { CHUONG_TRINH_KHONG_CHIA_MON, RATIO_PASS_THRESHOLD, REGULAR_SKILLS, laChuongTrinhGoc, programmeOf, tenMonNgan, type RegularSkill } from './normal.ts';
import { roundToHalf } from './tongKetLoTrinh.ts';
import { NORMAL_LADDER } from './fasttrack.ts';
import type { ProgrammeCode } from './normal.ts';
import { kyHieuLop } from './tenLop.ts';
import { ngay } from './hienThiNgay.ts';
import type { MucSo } from './display.ts';
import { mondayOfDate } from './week.ts';
import { nguongMiniTest, nguongThuongTai } from './bandNguong.ts';
import { TRAN_BUOI_BO_TRO_LEN_FT, finalRoiMt0 } from './mt0.ts';
import { dich as dichChuoi, dichChu, kem, t, type ChuKhoa } from '../i18n/index.ts';
import { chuPhanTram, O_TRONG } from './display.ts';

/** Đợt 35d (chủ SP 25/12): "Chốt" ở trang Cuối khoá chỉ gửi HV sẵn sàng (có hướng, đủ ô) MÀ ĐƯỢC TÍCH — không tích ai thì không gửi ai. */
export const locSeChot = <T extends { e: { id: number } }>(guiDuoc: readonly T[], chon: ReadonlySet<number>): T[] => guiDuoc.filter((r) => chon.has(r.e.id));

export type DaiCuoiKhoa = 'duoi_50' | '50_59' | '60_69' | 'dat';
/**
 * Ngưỡng Pass là ngưỡng đạt của LỚP (OV-6b1, mặc định `RATIO_PASS_THRESHOLD`). Hai ngưỡng dưới (Học lại · Lên) — QTV2-BAND: bản "Ngưỡng lớp thường"
 * tại `moc` = ngày nhập điểm Final đầu tiên (`mocNguong` của `evaluateRegular`); thiếu = bản mới nhất. Mini Test: `nguongMiniTest(ngày làm)`.
 * Mã dải (`50_59`, `60_69`) giữ tên cũ — chữ trên màn đọc `nguongThuongHienTai()`.
 */
export function daiCuoiKhoa(tyLe: number, nguong: number = RATIO_PASS_THRESHOLD, moc?: string | null): DaiCuoiKhoa {
  const n = nguongThuongTai(moc);
  if (tyLe >= nguong) return 'dat';
  if (tyLe >= n.len) return '60_69';
  return tyLe >= n.hocLai ? '50_59' : 'duoi_50';
}
/**
 * N590: MÀU điểm HV lớp thường (cả bài hay từng môn) — xanh từ "Đạt từ" của lớp (`nguong`), đỏ dưới "Học lại dưới", giữa để chữ thường (N594); cùng dải với Cuối khoá.
 * So trên tỉ lệ CHƯA làm tròn: 69,6 % hiện "70 %" vẫn mức giữa. `moc` = `created_at` của lượt, để lấy đúng bản ngưỡng (như `daiCuoiKhoa`).
 * Ngưỡng 0 = chương trình chỉ ghi điểm, không xét đạt (Đợt 50a): không có mốc, không tô.
 */
export function mucDiemThuong(tyLe: number | null | undefined, nguong: number | null | undefined, moc?: string | null): MucSo | null {
  if (tyLe == null || !Number.isFinite(tyLe) ) return null;
  return mucTuDai(daiCuoiKhoa(tyLe, nguong ?? RATIO_PASS_THRESHOLD, moc), nguong);
}
/** Chỗ máy chủ đã trả sẵn dải (`dai`): đổi thẳng ra mức, không tính lại. Phải kèm ngưỡng của lớp: ngưỡng 0 thì dải luôn là `dat`, không tô. */
export const mucTuDai = (dai: DaiCuoiKhoa, nguong: number | null | undefined): MucSo | null => (nguong === 0 ? null : dai === 'dat' ? 'ok' : dai === 'duoi_50' ? 'late' : 'soon');

/**
 * SV-LOP (V5 `08` R3a): ĐÁNH GIÁ ĐẦU RA lớp thường — CHỈ khi bài Final đủ điểm mọi môn (`du`); trước đó `cho-final` ("Chờ Final"), không Đạt / Chưa đạt
 * tạm. Đủ thì Đạt khi % tổng (chưa làm tròn) ≥ ngưỡng của lớp — cùng ngưỡng với dải Cuối khoá. Lớp FT không qua hàm này (luật hiện có).
 */
export type DanhGiaDauRa = { trangThai: 'cho-final' | 'dat' | 'chua-dat'; tyLe: number | null; scored: number; required: number };
export function danhGiaDauRa(e: { du: boolean; tyLe: number | null; scored: number; required: number; nguong: number | null } | null | undefined): DanhGiaDauRa {
  if (!e || !e.du || e.tyLe === null) return { trangThai: 'cho-final', tyLe: null, scored: e?.scored ?? 0, required: e?.required ?? 0 };
  return { trangThai: e.tyLe >= (e.nguong ?? RATIO_PASS_THRESHOLD) ? 'dat' : 'chua-dat', tyLe: e.tyLe, scored: e.scored, required: e.required };
}

/** "46 %" — làm tròn XUỐNG (tỷ lệ chưa làm tròn 0.4996 vẫn là "dưới 50 %"; ô Final ở Chuyển lớp nhiều em). */
export const chuTyLeXetLai = (tyLe: number): string => `${Math.floor(tyLe * 100 + 1e-9)}\u00a0%`;

export type BoTroMienPhi = { soBuoi: number; soTuan: number; theoMon: boolean; mon: string[] /* ô chuẩn của lớp CŨ */;
  /** N335: số buổi của CHÍNH từng môn (song song `mon`) — chỉ bộ bổ trợ trong tuần sau Final của HV lên FT; `soBuoi` là tổng. */ buoiMon?: number[] };
/** 'len' = lên bậc kế hoặc sang FT; null = 50–59, Quản lý cân nhắc. */
export type HuongGoiY = 'hoc_lai' | 'len' | null;
export type GoiYCuoiKhoa = {
  dai: DaiCuoiKhoa; tyLe: number; huong: HuongGoiY;
  /** 50–59%: chip "Quản lý cân nhắc" ở màn Chuyển lớp, bắt chọn trước khi gửi. */
  canQuanLy: boolean;
  boTroNeuLen: BoTroMienPhi | null;     // 50–59 (nếu Quản lý cho lên) và 60–69
  /** Bổ trợ nếu lên FT (N335: trong tuần sau Final; lớp Final trước mốc: BE, ELE không, FOU như lên BE). Đọc qua `boTroKhiLen`. */
  boTroLenFt: BoTroMienPhi | null;
  baoPhTvv: boolean;                    // < 50 (50–59 mà Quản lý chọn học lại thì máy chủ tự thêm — Q6)
  nhan: string;
  /** PR-EN-c: khoá của `nhan` (máy chủ dựng, web dịch bằng `nhanGoiY`). */
  nhanK?: ChuKhoa;
  nhanNgan: string;
  /** Chữ ô "Hướng gợi ý" ở Excel: `Học lại FOU` · `QL cân nhắc` · `Lên BE + bổ trợ` · `Pass`. */
  nhanExcel: string;
  /** PR-S5F-a (mockup 20, cột "Hệ thống gợi ý" của màn Chuyển lớp): HƯỚNG — `Lên BE` · `Lên BE + bổ trợ` · `Học lại FOU` · `Quản lý cân nhắc`. */
  nhanHuong: string;
};

/** Tên hiện của chương trình đích: lớp kế theo bậc, ELE → FT. */
export const tenBacKe = (ct: ProgrammeCode): string => {
  const ke = NORMAL_LADDER[ct];
  return ke ? kyHieuLop(ke, null) ?? ke : 'FT';
};
const tenBac = (ct: ProgrammeCode): string => kyHieuLop(ct, null) ?? ct;

/** "L, G+V": tên ngắn các môn trượt theo chương trình cũ. */
export const chuMonTruot = (ct: string, mon: readonly string[]): string => mon.map((m) => tenMonNgan(ct, m)).join(', ');

/**
 * PF3 / §6.3 / V: Pre FOU không chia môn — 4 buổi (50–59) hoặc 2 buổi (60–69) một ô Tổng hợp.
 * FOU/BE: PR-CT2 (§8) — mỗi môn trượt (< 70%) 1 buổi/tuần: 50–59 → 2 buổi/môn · 2 tuần, 60–69 → 1 buổi/môn · 1 tuần.
 * Lên FT (kể cả ELE) thì theo `boTroLenFt` của `goiYCuoiKhoa`.
 */
function boTro(ct: ProgrammeCode, dai: '50_59' | '60_69', monTruot: readonly string[]): BoTroMienPhi | null {
  /* CAU-HINH-CASE-SOS: số tuần (× môn trượt) và buổi Pre FOU Quản trị đặt (bản gốc 2 / 1 tuần, Pre FOU 4 / 2 buổi). */
  const m = dai === '50_59' ? mocThuong().final5059Len : mocThuong().final6069;
  const soTuan = m.tuan;
  if (CHUONG_TRINH_KHONG_CHIA_MON.includes(ct)) return { soBuoi: m.preFou, soTuan, theoMon: false, mon: ['tong_hop'] };
  return monTruot.length ? { soBuoi: monTruot.length * soTuan, soTuan, theoMon: true, mon: [...monTruot] } : null;
}

/**
 * N335: số buổi từng môn khi lên FT theo luật mới — 1 buổi (60–69 %) hoặc 2 buổi (50–59 %) mỗi môn, tổng ≤ `TRAN_BUOI_BO_TRO_LEN_FT`. Vượt trần thì bớt ở
 * môn điểm cao trước (môn điểm thấp giữ 2 buổi), mỗi môn còn ít nhất 1; bằng điểm thì môn đứng trước giữ. Số buổi mỗi môn theo Mốc SOS › Lớp thường.
 */
export function buoiBoTroLenFt(mon: readonly { ma: string; tyLe: number | null }[], dai: '50_59' | '60_69'): number[] {
  const buoi = mon.map(() => (dai === '50_59' ? mocThuong().final5059Len : mocThuong().final6069).tuan);
  const bot = mon.map((_, i) => i).sort((a, b) => (mon[b].tyLe ?? 0) - (mon[a].tyLe ?? 0) || b - a);
  const tong = () => buoi.reduce((a, b) => a + b, 0);
  while (tong() > TRAN_BUOI_BO_TRO_LEN_FT && buoi.some((n) => n > 1)) for (const i of bot) if (buoi[i] > 1 && tong() > TRAN_BUOI_BO_TRO_LEN_FT) buoi[i] -= 1;
  return buoi;
}

/** `null` khi chưa đủ điểm (không gợi ý, không đoán) hoặc không phải lớp thường. `monTruot` = ô chuẩn của lớp cũ dưới ngưỡng; `nguong` = ngưỡng đạt của lớp.
 * `tuanFinalLop` = tuần Final của LỚP (N335 — bỏ trống = luật trước mốc); `mon` = tỷ lệ từng môn, để chia buổi khi vượt trần. */
export function goiYCuoiKhoa(x: { ct: string | null; tyLe: number | null; monTruot: readonly string[]; nguong?: number; moc?: string | null;
  tuanFinalLop?: string | null; mon?: readonly { skill: string; ratio: number | null }[] }): GoiYCuoiKhoa | null {
  /* OV-6b2: chỉ chương trình có bậc kế (FOU/BE/ELE/Pre FOU) — chương trình Quản trị tạo không có luật % Cuối khoá. */
  const ct = programmeOf(x.ct) as ProgrammeCode | null;
  if (!ct || ct === 'FT' || !laChuongTrinhGoc(ct) || x.tyLe === null || !Number.isFinite(x.tyLe)) return null;
  const dai = daiCuoiKhoa(x.tyLe, x.nguong, x.moc);   // QTV2-BAND: `moc` = ngày nhập điểm Final đầu (`mocNguong`)
  const ke = tenBacKe(ct);
  const chung = { dai, tyLe: x.tyLe };
  const dong = (huong: HuongGoiY, canQuanLy: boolean, bo: BoTroMienPhi | null, baoPhTvv: boolean, nhanK: ChuKhoa, nhanNgan: string, nhanExcel: string, boFt: BoTroMienPhi | null = null): GoiYCuoiKhoa => ({
    ...chung, huong, canQuanLy, boTroNeuLen: bo, boTroLenFt: boFt, baoPhTvv, nhan: dichChu(nhanK), nhanK, nhanNgan: dichChuoi(nhanNgan), nhanExcel,
    nhanHuong: canQuanLy ? 'Head cân nhắc' : huong === 'hoc_lai' ? `Học lại ${tenBac(ct)}` : `Lên ${ke}${dai === '60_69' && bo ? ' + bổ trợ' : ''}`,
  });
  if (dai === 'dat') return dong('len', false, null, false, { chu: 'Pass' }, '→ Pass', 'Pass');
  if (dai === 'duoi_50') return dong('hoc_lai', false, null, true, kem('Học lại {bac}', { bac: tenBac(ct) }), '→ học lại', `Học lại ${tenBac(ct)}`);
  const boKe = boTro(ct, dai, x.monTruot);
  const buoiMon = boKe?.theoMon && finalRoiMt0(x.tuanFinalLop) ? buoiBoTroLenFt(boKe.mon.map((ma) => ({ ma, tyLe: x.mon?.find((m) => m.skill === ma)?.ratio ?? null })), dai) : null;
  const boFt = buoiMon ? { ...boKe!, soBuoi: buoiMon.reduce((a, b) => a + b, 0), soTuan: 1, buoiMon } : coBoTroFinal(ct, true) ? boKe : null;
  const bo = ct === 'ELE' ? boFt : boKe;   // PR-CT2 (§8): ELE lên = FT
  const chuBo: ChuKhoa = !bo ? { chu: '' } : bo.theoMon
    ? kem(' + bổ trợ miễn phí {n} buổi ({mon}) · {tuan} tuần · Mini Test sau buổi cuối', { n: bo.soBuoi, mon: chuMonTruot(ct, bo.mon), tuan: bo.soTuan })
    : kem(' + bổ trợ miễn phí {n} buổi · {tuan} tuần · Mini Test sau buổi cuối', { n: bo.soBuoi, tuan: bo.soTuan });
  if (dai === '50_59') {
    return dong(null, true, bo, false, kem('Head cân nhắc: học lại {bac} hoặc lên {ke}{bo}', { bac: tenBac(ct), ke, bo: chuBo }), '→ Head cân nhắc', 'Head cân nhắc', boFt);
  }
  return dong('len', false, bo, false, kem('Lên {ke}{bo}', { ke, bo: chuBo }), bo ? '→ lên + bổ trợ' : '→ lên', bo ? `Lên ${ke} + bổ trợ` : `Lên ${ke}`, boFt);
}

/** PR-EN-c: chữ gợi ý theo tiếng của trang — gợi ý máy chủ dựng mang `nhanK`. */
export function nhanGoiY(g: { nhan: string; nhanK?: ChuKhoa }): string {
  return g.nhanK ? dichChu(g.nhanK) : dichChuoi(g.nhan);
}

/** PR-CT2 (§8), lớp Final trước mốc N335: BE/ELE sang FT thì không bổ trợ Final (FT có lộ trình riêng); còn lại theo `goiYCuoiKhoa`. */
export const coBoTroFinal = (ct: string | null, toFt: boolean): boolean => !(toFt && (ct === 'BE' || ct === 'ELE'));

/** Bổ trợ Final của HV được cho LÊN — MỘT chỗ chọn: sang FT theo `boTroLenFt`, lên lớp kế theo `boTroNeuLen`. */
export const boTroKhiLen = (goiY: Partial<GoiYCuoiKhoa> | null | undefined, toFt: boolean): BoTroMienPhi | null =>
  (toFt ? goiY?.boTroLenFt : goiY?.boTroNeuLen) ?? null;

/** Lúc thi hành lệnh Cuối khoá: lên (lớp kế / FT) + bổ trợ (60–69 %, hoặc 50–59 % QL cho lên) → mỗi môn trượt một Case bổ trợ (`boTroKhiLen`). */
export const boTroKhiChot = (huong: string | null, goiY: GoiYCuoiKhoa | null, toFt: boolean): BoTroMienPhi | null =>
  (huong === 'len_lop' || huong === 'fast_track' ? boTroKhiLen(goiY, toFt) : null);
/** Trao đổi với PH về kết quả Test: Final < 50 % LUÔN (kể cả QL cho lên — PTA Plan 25/10), 50–59 % mà QL chọn học lại (Q6). Tạm dừng / Dừng học không qua đây. */
export const coBaoPhKhiChot = (huong: string | null, goiY: GoiYCuoiKhoa | null): boolean => viecKhiChot(huong, goiY).includes('bao_ph_tvv');
/**
 * CAU-HINH-CASE-SOS: việc phối hợp sinh khi thi hành Cuối khoá, theo dải Final + hướng (Quản trị đặt ở Mốc SOS › Lớp thường). Bản gốc = luật cũ:
 * < 50 % → Trao đổi với PH về kết quả Test (kể cả cho lên), 50–59 % học lại → Trao đổi với PH về kết quả Test, còn lại không việc. Tạm dừng / Dừng học không qua đây.
 */
export function viecKhiChot(huong: string | null, goiY: GoiYCuoiKhoa | null): readonly string[] {
  if (!goiY || !(huong === 'len_lop' || huong === 'fast_track' || huong === 'hoc_lai')) return [];
  const m = mocThuong();
  if (goiY.dai === 'duoi_50') return m.finalDuoi50.viec;
  if (goiY.dai === '50_59') return huong === 'hoc_lai' ? m.final5059HocLai.viec : m.final5059Len.viec;
  if (goiY.dai === '60_69' && huong !== 'hoc_lai') return m.final6069.viec;
  return [];
}

/**
 * TÓM TẮT CHÂN trang Cuối khoá (GPT 3, N17) — CÙNG luật máy chủ chạy lúc thi hành (`sauChuyenCuoiKhoa`: `boTroKhiChot`, `coBaoPhKhiChot`, Case Kỳ vọng).
 * Case Tutor = mỗi kỹ năng Không đạt Kỳ vọng do Trung tâm; Học viên = ghi phương án, không Case (N17).
 */
export type DongTacDong = { huong: string | null; goiY: GoiYCuoiKhoa | null; toFt: boolean;
  kyVong: { dat: boolean; nguyenNhan: 'trung_tam' | 'hoc_sinh' | null; mon: readonly string[] } | null;
  /** Đợt 83a: lượt Final đã có việc báo PH từ lần chốt trước, chốt lại không sinh thêm. */ daBaoPh?: boolean };
export function tacDongChot(ds: readonly DongTacDong[]): { caseBoTro: number; baoPh: number; caseTutor: number; chuaHuong: number } {
  let caseBoTro = 0, baoPh = 0, caseTutor = 0, chuaHuong = 0;
  for (const d of ds) {
    if (!d.huong) { chuaHuong += 1; continue; }
    caseBoTro += boTroKhiChot(d.huong, d.goiY, d.toFt)?.mon.length ?? 0;
    if (!d.daBaoPh && coBaoPhKhiChot(d.huong, d.goiY)) baoPh += 1;
    if (d.huong === 'fast_track' && d.kyVong && !d.kyVong.dat && d.kyVong.nguyenNhan === 'trung_tam') caseTutor += d.kyVong.mon.length;
  }
  return { caseBoTro, baoPh, caseTutor, chuaHuong };
}

/** M-05, Q4: buổi cuối = Chủ nhật của tuần cuối PA (`batDau` là thứ Hai); Mini Test hạn +2 ngày LỊCH (không phải `hanTheoNgay`). */
export function lichBoTro(x: { batDau: string; soTuan: number }): { ngayMiniTest: string; hanMiniTest: string } {
  const cong = (d: string, n: number) => new Date(Date.parse(`${d.slice(0, 10)}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
  const ngayMiniTest = cong(x.batDau, 7 * x.soTuan - 1);
  return { ngayMiniTest, hanMiniTest: cong(ngayMiniTest, HAN_HANG.mini_test) };
}

/** M-21: lên FT thì Writing của lớp thường → Writing 2 (FT tách W1/W2); các ô khác giữ, `tong_hop` giữ. */
export const kyNangLopDich = (mon: string, denFt: boolean): string => (denFt && mon === 'writing' ? 'writing2' : mon);

/** PR-KV (đặc tả 08/10 §3): Đạt Kết quả đầu ra = Overall MT0 ≥ ngưỡng của chương trình lớp nguồn. OV-3b: FOU "Overall > 3.5" = ≥ 4 (Overall làm tròn 0.5). */
export const NGUONG_KY_VONG: Readonly<Record<string, number>> = { FOU: 4, BE: 4, ELE: 4.5 };
export type GoiYKyVong = { overall: number | null; dat: boolean; monTruot: RegularSkill[] };
/**
 * Gợi ý điền sẵn từ band MT0 (L R W S): Overall = trung bình các kỹ năng CÓ band, làm tròn 0.5 (cần ≥ 3/4 kỹ năng có band — chủ SP 10/10; W có band khi đủ W1 + W2);
 * `monTruot` chỉ gồm kỹ năng có band dưới ngưỡng — kỹ năng thiếu là "chưa thi", không tự thành trượt. Dưới 3 band / không BE-ELE → null.
 * KY-VONG-MT0 (chủ SP 14/11): Overall đạt mốc = Đạt, `monTruot: []` (không ghi SOS / bổ trợ). Có kỹ năng Đã huỷ (`huy`: kỹ năng `sit_status = 'cancelled'`,
 * W1 / W2 → W) → không Overall; mọi kỹ năng còn lại có band thì xét từng kỹ năng theo mốc, còn thiếu → null (Chờ MT0).
 */
export function goiYKyVong(ct: string | null | undefined, bands: Partial<Record<RegularSkill, number | null>>, huy: readonly string[] = []): GoiYKyVong | null {
  const nguong = NGUONG_KY_VONG[programmeOf(ct) ?? ''];
  if (nguong === undefined) return null;
  const daHuy = (k: RegularSkill) => huy.includes(k) || (k === 'writing' && (huy.includes('writing1') || huy.includes('writing2')));
  const con = REGULAR_SKILLS.filter((k) => !daHuy(k));
  const co = con.filter((k) => typeof bands[k] === 'number');
  const duoi = co.filter((k) => bands[k]! < nguong);
  if (con.length < REGULAR_SKILLS.length) return co.length && co.length === con.length ? { overall: null, dat: !duoi.length, monTruot: duoi } : null;
  if (co.length < 3) return null;
  const overall = roundToHalf(co.reduce((a, k) => a + bands[k]!, 0) / co.length);
  return overall >= nguong ? { overall, dat: true, monTruot: [] } : { overall, dat: false, monTruot: duoi };
}

/** NHẸ HƠN PR-5 (XM-14): tô màu ô điểm trang Cuối khoá — mốc THẬT, cùng luật `daiCuoiKhoa` (Final: ngưỡng đạt của lớp) và `goiYKyVong` (MT0: mốc chương trình). */
export const datFinalMon = (ratio: number, nguong: number | null | undefined): boolean => ratio >= (nguong ?? RATIO_PASS_THRESHOLD);
export const datMt0Mon = (band: number, ct: string | null | undefined): boolean => {
  const n = NGUONG_KY_VONG[programmeOf(ct) ?? ''];
  return n !== undefined && band >= n;
};

/** KY-VONG-MT0 (chủ SP 14/11): MT0 đạt mốc mà QL chưa chốt → tự Đạt — SUY RA khi đọc (không ghi DB), cùng dáng kết luận đã lưu. */
export function tuDatKyVong(goiY: GoiYKyVong | null | undefined): { dat: true; nguyenNhan: null; mon: string[]; ghiChu: null; tuDong: true } | null {
  return goiY?.dat ? { dat: true, nguyenNhan: null, mon: [], ghiChu: null, tuDong: true } : null;
}
/**
 * Kết luận hiệu lực: Đạt đã lưu giữ; MT0 đạt mốc → Đạt (kể cả "Không đạt" lưu trước khi điểm MT0 được sửa lên — "đạt rồi thì coi như đạt"); còn lại = đã lưu.
 * ponytail: Case Tutor tạo TRƯỚC khi điểm sửa lên không tự đóng (migrate `prKyVongTuDat` chỉ một lần) — GV tự đóng; nối `suaKyVongTuDat` vào lưu điểm MT0 nếu hay gặp.
 */
export function ketLuanKyVong<T extends { dat: boolean | null }>(daLuu: T | null, goiY: GoiYKyVong | null | undefined): T | NonNullable<ReturnType<typeof tuDatKyVong>> | null {
  return daLuu?.dat === true ? daLuu : tuDatKyVong(goiY) ?? daLuu;
}

/** FOU IELTS > 3.5 · BE IELTS 4.0 · ELE IELTS 4.5–5.0 (§6.4, OV-3b, quy chế lớp thường) — chỉ nhắc chữ, không lưu Placement. */
export const KY_VONG_DAU_RA: Readonly<Record<string, string>> = { FOU: 'FOU IELTS > 3.5', BE: 'BE IELTS 4.0', ELE: 'ELE IELTS 4.5–5.0' };

/**
 * P9b (N17): chữ cột "Kết quả đầu ra" máy ghi ở trang Cuối khoá — Pass · Lên BE + bổ trợ · Quản lý cân nhắc · Học lại FOU · Quản lý báo PH kết quả Test.
 * Không nút, không nguyên nhân; cùng dải `goiYCuoiKhoa`.
 */
export function chuDaiKetQua(g: GoiYCuoiKhoa): string {
  if (g.dai === 'dat') return 'Pass';
  if (g.dai === 'duoi_50') return t('{nhan} · Head báo PH kết quả Test', { nhan: dichChuoi(g.nhanHuong) });
  return dichChuoi(g.nhanHuong);
}

export type HopKetLuanVao = {
  /** Đợt 50b: tên riêng của bài cuối. */ tenBai?: string | null;
  ct: string | null; tyLe: number | null; scored: number; required: number;
  mon: readonly { skill: string; ratio: number | null }[];
  goiY: GoiYCuoiKhoa | null;
  quyetDinh: { huong: string; luc: string } | null;
  ketLuanFt: { dat: boolean | null; nguyenNhan: string | null; mon: readonly string[] } | null;
  homNay?: string | null;
  /** OV-11d (HV-17): em có lệnh / lộ trình Lên FT từ lớp này — chỉ khi đó có dòng Kỳ vọng. */
  lenFt?: boolean;
};
export type HopKetLuan = {
  /** Dòng 1, tầng 1: `Cuối khoá 64%` (thiếu môn: `Cuối khoá · 3/4 môn có điểm`). */
  chinh: string;
  /** Chữ phụ cạnh số: `L 70 · R 58 · G+V 66 · P 62`. */
  phu: string | null;
  /** Dòng 2: MỘT nhãn trạng thái/hướng; null khi chưa đủ điểm. */
  nhan: string | null;
  tone: 'ok' | 'warn' | 'bad' | 'muted';
  /** FOU/BE/ELE lên FT: dòng Kỳ vọng (T49, N22 ②) — null với chương trình khác. */
  kyVong: { nhan: string; trangThai: string; daDanhDau: boolean; /** PR-85 khung ⑥: mốc kỳ vọng trần (ô có nhãn). */ kv: string } | null;
  /** PR-85 khung ⑥: % Final trần (ô "Final Test"); null khi chưa đủ điểm. */
  pct?: string | null;
};

/** Chữ hộp "Kết luận khoá" ở hồ sơ HV (K3 §4b, K3-43) — MỘT hàm, sáu trạng thái: thiếu môn · Pass · lên + bổ trợ · QL cân nhắc · QL đã quyết · học lại. */
export function chuHopKetLuan(x: HopKetLuanVao): HopKetLuan {
  const ct = programmeOf(x.ct) as ProgrammeCode | null;   // có gợi ý (`x.goiY`) chỉ khi là chương trình gốc — xem `goiYCuoiKhoa`
  const kyVong = ct && KY_VONG_DAU_RA[ct] && x.lenFt
    ? {
      nhan: t('Kỳ vọng {kv}', { kv: KY_VONG_DAU_RA[ct] }), kv: KY_VONG_DAU_RA[ct],
      daDanhDau: x.ketLuanFt?.dat !== null && x.ketLuanFt?.dat !== undefined,
      trangThai: x.ketLuanFt?.dat === true ? t('Đạt')
        : x.ketLuanFt?.dat === false
          ? `${t('Không đạt')} · ${x.ketLuanFt.nguyenNhan === 'hoc_sinh' ? t('Học viên') : `${t('Trung tâm')}${x.ketLuanFt.mon.length ? ` · ${x.ketLuanFt.mon.map((m) => tenMonNgan(ct, m)).join(', ')}` : ''}`}`
          : t('Chưa đánh dấu'),
    }
    : null;
  const g = x.goiY;
  if (x.tyLe === null || !g || !ct) {
    return { chinh: `${x.tenBai ?? 'Final Test'} · ${x.required ? t('{a}/{b} môn có điểm', { a: x.scored, b: x.required }) : t('chưa có điểm')}`, phu: null, nhan: null, tone: 'muted', kyVong };
  }
  const phu = x.mon.map((m) => `${tenMonNgan(ct, m.skill)} ${m.ratio === null ? O_TRONG : Math.round(m.ratio * 100)}`).join(' · ');
  const chinh = `${x.tenBai ?? 'Final Test'} ${chuPhanTram(x.tyLe * 100)}`;
  const pct = chuPhanTram(x.tyLe * 100);
  if (g.dai === 'dat') return { chinh, pct, phu, nhan: 'Pass', tone: 'ok', kyVong };
  if (g.dai === '60_69') return { chinh, pct, phu, nhan: nhanGoiY(g), tone: 'warn', kyVong };
  if (g.dai === 'duoi_50') return { chinh, pct, phu, nhan: t('{nhan} · Head báo PH kết quả Test', { nhan: nhanGoiY(g) }), tone: 'bad', kyVong };
  /* 50–59%: chưa quyết → Quản lý cân nhắc; đã chuyển thì hiện điều Quản lý đã quyết (Q30-3, không còn thẻ). */
  if (!x.quyetDinh) return { chinh, pct, phu, nhan: t('Head cân nhắc: học lại hoặc lên (chọn khi chuyển lớp)'), tone: 'warn', kyVong };
  const ft = x.quyetDinh.huong === 'fast_track', bac = ft ? 'FT' : tenBacKe(ct);
  const dich = x.quyetDinh.huong === 'hoc_lai' ? t('Học lại {bac}', { bac: tenBac(ct) })
    : boTroKhiLen(g, ft) ? t('Lên {bac} + bổ trợ', { bac }) : t('Lên {bac}', { bac });
  return { chinh, pct, phu, nhan: t('Head đã quyết: {kl} · {ngay}', { kl: dich, ngay: ngay(x.quyetDinh.luc, x.homNay) }), tone: 'warn', kyVong };
}
