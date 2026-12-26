/**
 * MÃ TUẦN — "W1 SEP 2026", và đây là NƠI DUY NHẤT định nghĩa nó.
 *
 * Tuần chạy thứ Hai → Chủ nhật. Một tuần thuộc về THÁNG CHỨA NGÀY THỨ NĂM của nó, và các
 * tuần cùng tháng được đánh số từ W1 theo thứ tự thời gian.
 *
 * MÃ TUẦN LUÔN CÓ NĂM. "W1 SEP" lặp lại mỗi năm, mà lịch MT và kế hoạch thi hay rơi sang
 * năm sau — thiếu năm là người đọc hiểu nhầm. Khoá thật vẫn luôn là ngày thứ Hai.
 *
 * Để ở `shared/` vì cả máy chủ lẫn giao diện đều cần dựng mã tuần: máy chủ khi lưu kỳ báo
 * cáo, giao diện khi vẽ trục thời gian của hành trình. Hai bản cài đặt cho một quy ước là
 * cách chắc chắn nhất để hai chỗ gọi cùng một tuần bằng hai cái tên.
 */
import { hanTai } from './hanMacDinh.ts';

const MONTH_CODE = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const DAY_MS = 86_400_000;

const ms = (iso: string) => Date.parse(`${iso.slice(0, 10)}T00:00:00Z`);
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);

/** Thứ Hai của tuần chứa ngày này. */
export function mondayOfDate(date: string): string {
  const t = ms(date);
  const dow = new Date(t).getUTCDay();          // 0 = Chủ nhật
  return iso(t + (dow === 0 ? -6 : 1 - dow) * DAY_MS);
}

/**
 * OV-12a: Thứ Hai ĐẦU KỲ (hai tuần) mà hạn `han` (thứ Ba / thứ Năm) đòi ghi — hai tuần trước tuần chứa hạn. MỘT hàm cho chữ kỳ ở Cần xử lý
 * (`tuanCuaHanGhiKetQua`), tiêu đề form Ghi kết quả (`nhanTuanGhiKetQua`) và nhật ký PA.
 */
export function tuanKetQuaCuaHan(han: string): string {
  return iso(ms(mondayOfDate(han)) - 14 * DAY_MS);
}

/**
 * HẠN GHI KẾT QUẢ PA (OV-12a, chủ SP 14/10): hai tuần một lần, hết THỨ BA (N325: PA bắt đầu từ ngày áp dụng → thứ Năm, `ghi_kq_pa.thu`). Kỳ tính từ tuần (T2→CN) chứa ngày BẮT ĐẦU PA: kỳ k = 14 ngày từ
 * Thứ Hai tuần bắt đầu + 14(k−1), hạn kỳ k = Thứ Hai đó + 14k + (thu − 2). Ví dụ bắt đầu T5 17/09/2026: kỳ 1 = 14/09–27/09 hạn 29/09, kỳ 2 hạn 13/10.
 * Không `sau` → hạn kỳ 1 (lúc PA bắt đầu); có → hạn kỳ đầu tiên > `sau`. `soBuoi` = TỔNG số buổi của PA (N131 ①: = 1 → kỳ 1 tuần) — MỌI nơi tính
 * hạn kỳ của một PA truyền `so_buoi` của PA (rà #2561), không tự suy.
 */
/**
 * SỐ NGÀY MỘT KỲ Kết quả PA — MỘT hàm cho hạn kỳ (`hanKyGhiKetQua`, `hanKe`), N90 (`hanKqPaHieuLuc`) và sổ nghĩa vụ (`obligations` — L-1, PTA 02/12):
 * QTV2-HAN chu kỳ theo bản tại ngày bắt đầu PA (gốc 14 ngày); N131 ① PA tổng 1 buổi → 7 ngày.
 */
export function soNgayKyKqPa(batDau: string, soBuoi?: number | string | null): number {
  return 7 * (Number(soBuoi) === 1 ? 1 : hanTai('ghi_kq_pa', batDau).kyTuan);
}

/** Số ngày từ thứ Hai của tuần hạn tới hạn kỳ — theo bản tại ngày bắt đầu PA, giữ tới hết PA. */
const lechHanKqPa = (batDau: string) => hanTai('ghi_kq_pa', batDau).thu - 2;

/**
 * ĐỢT 35a (chủ SP 25/12): PA kỳ 2 tuần đang chạy lúc lên bản sang 4 tuần sau lần đang nợ. `ky4Tu` = M = hạn của lần đang nợ (`case_interventions.ky_4_tuan_tu`):
 * hạn ≤ M theo lưới 2 tuần cũ, hạn > M = thứ Năm, 4 tuần một lần kể từ tuần chứa M. PA 1 buổi và PA vốn đã 4 tuần thì bỏ qua M đó.
 * Đợt 39b-3 (N499 ⑤): HV đổi lớp / quay lại học thì M = THỨ HAI của tuần đó (`tinhLai`), cả với PA vốn 4 tuần: chính M không phải hạn, hạn đầu là thứ Năm sau đủ 4 tuần.
 */
const doiKy = (batDau: string, soBuoi: number | string | null | undefined, ky4Tu: string | null | undefined): ky4Tu is string => !!ky4Tu && (soNgayKyKqPa(batDau, soBuoi) === 14 || (tinhLai(ky4Tu) && nhanMocLuoi(batDau, soBuoi)));
/** PA mà lưới kỳ tính lại được từ một tuần khác: kỳ gốc 2 hoặc 4 tuần (kỳ Quản trị tự đặt khác đi, PA 1 buổi: không). */
export const nhanMocLuoi = (batDau: string, soBuoi?: number | string | null): boolean => { const ky = soNgayKyKqPa(batDau, soBuoi); return ky === 14 || ky === KY_SAU_M; };
/** M do đổi lớp / quay lại học đặt (thứ Hai) — khác M của Đợt 35a (một hạn, thứ Ba hoặc thứ Năm). */
export const tinhLai = (ky4Tu: string | null | undefined): boolean => !!ky4Tu && ky4Tu === mondayOfDate(ky4Tu);
const KY_SAU_M = 28, LECH_SAU_M = 3;
/**
 * Lưới vừa tính lại thì mốc trước đó (M của Đợt 35a, lần tính lại trước) không còn: hạn `h` ≤ M thuộc kỳ 4 tuần khi PA gốc 4 tuần, hoặc PA cũ đã sang 4 tuần — hạn 2 tuần kế
 * của nó rơi vào bản 4 tuần (đúng ngày lên bản Đợt 35a). Nhờ vậy số kỳ ở sổ nghĩa vụ của các hạn đã qua không đổi.
 */
const cuBonTuan = (pa: PaKy, h: string): boolean => tinhLai(pa.ky4Tu) && h <= pa.ky4Tu! && nhanMocLuoi(pa.batDau, pa.soBuoi)
  && (soNgayKyKqPa(pa.batDau, pa.soBuoi) === KY_SAU_M || hanTai('ghi_kq_pa', iso(ms(h) + 14 * DAY_MS)).kyTuan === 4);

/** N469: chỉ PA kỳ dài hơn hai tuần (PA bắt đầu từ ngày áp dụng Đợt 33b, hoặc PA cũ có M) mới gộp kỳ cuối theo mốc — PA kỳ 1–2 tuần tính đúng như trước. */
export const kyDai = (batDau: string, soBuoi?: number | string | null, ky4Tu?: string | null) => soNgayKyKqPa(batDau, soBuoi) > 14 || doiKy(batDau, soBuoi, ky4Tu);

/** N469: hạn Kết quả cuối theo mốc = thứ hạn của tuần SAU tuần chứa mốc (mốc trước ngày bắt đầu coi như ở tuần bắt đầu). */
const cuoiTheoMoc = (batDau: string, moc: string, lech: number) => ms(mondayOfDate(moc > batDau ? moc : batDau)) + (7 + lech) * DAY_MS;

/** Hạn đầu tiên > `sau` của lưới `ky` ngày kể từ tuần chứa `goc`; có `moc` thì gộp kỳ cuối. */
function hanLuoi(goc: string, ky: number, lech: number, sau: string | null | undefined, moc: string | null | undefined): string {
  const t2 = ms(mondayOfDate(goc));
  const k = sau ? Math.max(1, Math.floor((ms(sau) - t2 - lech * DAY_MS) / (ky * DAY_MS)) + 1) : 1;
  const luoi = t2 + (ky * k + lech) * DAY_MS;
  if (!moc) return iso(luoi);
  const cuoi = cuoiTheoMoc(goc, moc, lech);
  if (sau && ms(sau) >= cuoi) return iso(cuoi + ky * (Math.floor((ms(sau) - cuoi) / (ky * DAY_MS)) + 1) * DAY_MS);
  return iso(ms(moc) - luoi < (ky / 2) * DAY_MS ? cuoi : luoi);
}

/** `moc` = mốc PA (`followup_due`). N469: hạn lưới mà còn dưới nửa kỳ là tới mốc → chỉ ghi một lần ở hạn cuối. LUÔN trả ngày > `sau` (N90 lặp trên hàm này). */
export function hanKyGhiKetQua(batDau: string, sau?: string | null, soBuoi?: number | string | null, moc?: string | null, ky4Tu?: string | null): string {
  const lech = lechHanKqPa(batDau);
  if (!doiKy(batDau, soBuoi, ky4Tu)) return hanLuoi(batDau, soNgayKyKqPa(batDau, soBuoi), lech, sau, kyDai(batDau, soBuoi) ? moc : null);
  if (tinhLai(ky4Tu) || (sau && sau >= ky4Tu)) return hanLuoi(ky4Tu, KY_SAU_M, LECH_SAU_M, sau, moc && moc > ky4Tu ? moc : null);
  const cu = hanLuoi(batDau, 14, lech, sau, null);
  return cu < ky4Tu ? cu : ky4Tu;
}

/**
 * Hạn kế sau một lần ghi (OV-12a) — hạn CỐ ĐỊNH theo lịch PA: ghi khi kỳ đang đòi chưa bắt đầu (trước thứ Hai đầu kỳ) → giữ hạn; không thì
 * hạn kỳ đầu tiên > max(hạn hiện tại, ngày ghi) — ghi sớm, muộn hay bù nhiều kỳ đều khép tới đó. `hanHienTai` null = như lúc mới bắt đầu.
 */
export function hanKe(batDau: string, hanHienTai: string | null, ngayGhi: string, soBuoi?: number | string | null, moc?: string | null, ky4Tu?: string | null): string {
  if (hanHienTai) {
    const sauM = doiKy(batDau, soBuoi, ky4Tu) && hanHienTai > ky4Tu;
    if (ngayGhi < iso(ms(hanHienTai) - (sauM ? KY_SAU_M + LECH_SAU_M : soNgayKyKqPa(batDau, soBuoi) + lechHanKqPa(batDau)) * DAY_MS)) return hanHienTai;
  }
  return hanKyGhiKetQua(batDau, hanHienTai && hanHienTai > ngayGhi ? hanHienTai : ngayGhi, soBuoi, moc, ky4Tu);
}

/**
 * N469 — thông tin một PA để tính kỳ: chữ kỳ, ngày mở, "ghi bù n kỳ". `paKyCua` (kyPa.ts) dựng từ dòng DB, máy chủ gửi sẵn trong DTO, web chỉ truyền lại.
 * `dauKy` = lần ghi gần nhất (`cycle_started_on`) · `hanTruoc` = hạn kỳ vừa bị bỏ (N90) · `moc` chỉ có khi tới mốc PA khép bằng Kết quả cuối · `chot` = đã chốt / được thay.
 * `ky4Tu` = M của PA cũ (Đợt 35a), hoặc tuần đổi lớp / quay lại học (Đợt 39b-3).
 */
export type PaKy = { batDau: string; dauKy?: string | null; hanTruoc?: string | null; soBuoi?: number | string | null; moc?: string | null; chot?: boolean; ky4Tu?: string | null };

/** Kèm `ky` vào dòng việc gửi web CHỈ khi PA kỳ dài — chữ kỳ của PA 1–2 tuần không cần (JSON như trước). */
export const kemKy = (ky: PaKy | undefined): { ky?: PaKy } => (ky && kyDai(ky.batDau, ky.soBuoi, ky.ky4Tu) ? { ky } : {});

/** Số ngày của kỳ mà hạn `han` đòi: PA cũ có M thì hạn ≤ M là 14, sau M là 28; PA khác theo ngày bắt đầu. */
export const soNgayKyCuaHan = (pa: PaKy, han: string): number => ((doiKy(pa.batDau, pa.soBuoi, pa.ky4Tu) && han.slice(0, 10) > pa.ky4Tu) || cuBonTuan(pa, han.slice(0, 10)) ? KY_SAU_M : soNgayKyKqPa(pa.batDau, pa.soBuoi));

/** Hạn cuối theo mốc của PA kỳ dài; PA kỳ 1–2 tuần, chưa có mốc, hoặc mốc không muộn hơn M → null. */
export function hanCuoiCuaPa(pa: PaKy): string | null {
  if (!pa.moc) return null;
  if (doiKy(pa.batDau, pa.soBuoi, pa.ky4Tu)) return pa.moc > pa.ky4Tu ? iso(cuoiTheoMoc(pa.ky4Tu, pa.moc, LECH_SAU_M)) : null;
  return kyDai(pa.batDau, pa.soBuoi) ? iso(cuoiTheoMoc(pa.batDau, pa.moc, lechHanKqPa(pa.batDau))) : null;
}

/**
 * Hạn kỳ tính lại TỪ NGÀY `ngay` cho một PA đang chạy (HV quay lại học, SOS chốt, đổi GV): đủ một kỳ kể từ tuần của ngày đó. Số tuần theo ngày bắt đầu của
 * CHÍNH PA (N469: PA cũ có M: bốn tuần, cả khi lần đang nợ chưa tới — Đợt 35a), thứ hạn theo `ngay` như trước. PA kỳ dài còn mốc phía trước thì gộp kỳ cuối.
 */
export function hanTuNgay(ngay: string, pa: PaKy): string {
  const ky = doiKy(pa.batDau, pa.soBuoi, pa.ky4Tu) ? KY_SAU_M : soNgayKyKqPa(pa.batDau, pa.soBuoi);
  const luoi = ms(mondayOfDate(ngay)) + (ky + lechHanKqPa(ngay)) * DAY_MS;
  const cuoi = hanCuoiCuaPa(pa);
  return cuoi && cuoi > ngay && ms(pa.moc!) - luoi < (ky / 2) * DAY_MS ? cuoi : iso(luoi);
}

/** Hạn lưới mà lần ghi gần nhất (`dauKy`) đã khép: ghi mở từ hạn − 2 nên lấy hạn lưới cuối cùng ≤ lần ghi + 2 và trước `truoc`; chưa ghi kỳ nào → null. */
export function hanDaKhep(pa: PaKy, truoc?: string | null): string | null {
  const ky = soNgayKyKqPa(pa.batDau, pa.soBuoi);
  const goc = ms(mondayOfDate(pa.batDau)) + lechHanKqPa(pa.batDau) * DAY_MS;
  let toi = ms(pa.dauKy ?? pa.batDau) + 2 * DAY_MS;
  if (tinhLai(pa.ky4Tu) && (!truoc || truoc > pa.ky4Tu!)) toi = Math.max(toi, ms(pa.ky4Tu!));   // kỳ sau tuần tính lại đếm từ tuần đó, không từ lần ghi trước lúc nghỉ
  if (truoc) toi = Math.min(toi, ms(truoc) - DAY_MS);
  if (doiKy(pa.batDau, pa.soBuoi, pa.ky4Tu) && toi >= ms(pa.ky4Tu)) {
    const k = Math.floor((toi - ms(mondayOfDate(pa.ky4Tu)) - LECH_SAU_M * DAY_MS) / (KY_SAU_M * DAY_MS));
    return k > 0 ? iso(ms(mondayOfDate(pa.ky4Tu)) + (k * KY_SAU_M + LECH_SAU_M) * DAY_MS) : pa.ky4Tu;
  }
  const k = Math.floor((toi - goc) / (ky * DAY_MS));
  return k > 0 ? iso(goc + k * ky * DAY_MS) : null;
}

/**
 * Thứ Hai ĐẦU KỲ mà hạn `han` đòi ghi = tuần của hạn trước, chưa có hạn trước = tuần bắt đầu PA. Tính từ lần ghi gần nhất, không trừ ngược từ hạn: kỳ cuối
 * gộp dài / ngắn khác lưới, mốc đổi thì hạn rời lưới. Kỳ dài hơn mức gộp tối đa (HV nghỉ rồi quay lại) → đúng một kỳ trước hạn. PA kỳ 1–2 tuần: như cũ.
 */
export function dauKyKqPa(han: string, pa?: PaKy | null): string {
  const ky = pa ? soNgayKyCuaHan(pa, han) : 14;
  if (!pa || ky <= 14) return tuanKetQuaCuaHan(han);
  const dau = mondayOfDate(pa.hanTruoc ?? hanDaKhep(pa, han) ?? pa.batDau);
  const mot = iso(ms(mondayOfDate(han)) - ky * DAY_MS);
  return ms(mondayOfDate(han)) - ms(dau) > (ky * 1.5 + 7) * DAY_MS ? mot : dau;
}

/** Các hạn một lần ghi ở ngày `den` khép: `han` rồi mọi hạn kỳ sau ≤ `den` — "ghi bù n kỳ" = độ dài. MỘT hàm cho form ghi, sổ nghĩa vụ, Phân tích. */
export function hanGhiBu(han: string, den: string, pa: PaKy): string[] {
  const ra = [han.slice(0, 10)];
  const ky = soNgayKyKqPa(pa.batDau, pa.soBuoi), M = doiKy(pa.batDau, pa.soBuoi, pa.ky4Tu) ? pa.ky4Tu : null;
  for (;;) {
    const h = ra[ra.length - 1];
    let ke = cuBonTuan(pa, h) ? hanLuoi(h, KY_SAU_M, LECH_SAU_M, h, null) : ky > 14 ? hanKyGhiKetQua(pa.batDau, h, pa.soBuoi, pa.moc) : iso(ms(h) + ky * DAY_MS);
    if (M && ke > M) ke = hanKyGhiKetQua(pa.batDau, h > M ? h : M, pa.soBuoi, pa.moc, M);   // hạn ≤ M cộng 14 ngày như trước để sổ nghĩa vụ cũ không đổi dòng nào
    if (ke > den) return ra;
    ra.push(ke);
  }
}

/** Tháng sở hữu tuần = tháng chứa ngày thứ Năm. */
export function owningMonthOf(weekStart: string): { year: number; month: number } {
  const th = new Date(ms(weekStart) + 3 * DAY_MS);
  return { year: th.getUTCFullYear(), month: th.getUTCMonth() + 1 };
}

/** Thứ tự tuần trong tháng sở hữu, đếm các thứ Hai có cùng tháng sở hữu. */
/* RA-2711: hàm thuần gọi cho từng ô / mã tuần (~0,4 s CPU trên bộ đo 245 đường) — nhớ theo ngày (vài nghìn khoá, cả tiến trình / trang). */
const SO_TUAN = new Map<string, number>();
export function weekNumberInMonthOf(weekStart: string): number {
  let n = SO_TUAN.get(weekStart);
  if (n === undefined) { n = demTuanTrongThang(weekStart); SO_TUAN.set(weekStart, n); }
  return n;
}
function demTuanTrongThang(weekStart: string): number {
  const { year, month } = owningMonthOf(weekStart);
  let cursor = weekStart;
  let n = 1;
  for (;;) {
    const prev = iso(ms(cursor) - 7 * DAY_MS);
    const om = owningMonthOf(prev);
    if (om.year !== year || om.month !== month) break;
    cursor = prev;
    n += 1;
    if (n > 6) break;                            // chặn vòng lặp bất thường
  }
  return n;
}




export { MONTH_CODE };
