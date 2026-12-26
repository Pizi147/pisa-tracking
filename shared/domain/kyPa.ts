/**
 * KỲ GHI KẾT QUẢ CỦA MỘT PA (Đợt 33b, N469): từ dòng `case_interventions` ra thông tin tính kỳ, và hạn mới khi mốc PA đổi. Hàm thuần, 0 câu SQL — nơi gọi
 * đã có dòng PA. Lưới hạn và mốc gộp: `week.ts`.
 */
import { MOC_DAT_KY_VONG } from './sosV4.ts';
import { addDaysIso } from './sos.ts';
import { hanTai } from './hanMacDinh.ts';
import { hanCuoiCuaPa, hanDaKhep, hanKyGhiKetQua, hanTuNgay, kyDai, mondayOfDate, nhanMocLuoi, soNgayKyCuaHan, soNgayKyKqPa, type PaKy } from './week.ts';

/** Các cột của `case_interventions` mà kỳ ghi cần; thiếu cột nào thì tính như PA chưa có thông tin đó — trừ `ky_4_tuan_tu`: thiếu là `paKyCua` ném lỗi. */
export type DongPaKy = {
  action_due?: string | null; started_date?: string | null; cycle_started_on?: string | null; so_buoi?: number | null;
  followup_due?: string | null; preset?: number | null; closed_reason?: string | null; moc_quy_che?: string | null; kind?: string | null;
  /** M: Đợt 35a — hạn của lần đang nợ, sau đó kỳ 4 tuần; Đợt 39b-3 — thứ Hai tuần HV đổi lớp / quay lại học; NULL = lưới theo ngày bắt đầu PA. */ ky_4_tuan_tu?: string | null;
};

/** Mốc chỉ tính khi tới mốc PA khép bằng Kết quả cuối (`laLanGhiCuoi`): PA quy chế, PA được thay còn nợ. PA của GV chỉ bị kéo mốc thì ghi tiếp theo lưới. */
export function paKyCua(iv: DongPaKy): PaKy {
  if (iv.ky_4_tuan_tu === undefined) throw new Error('paKyCua: câu đọc PA thiếu cột ky_4_tuan_tu (PA cũ sẽ bị tính 2 tuần).');
  const thay = iv.closed_reason === 'superseded';
  return {
    batDau: (iv.started_date ?? iv.cycle_started_on ?? iv.action_due ?? '').slice(0, 10), dauKy: iv.cycle_started_on?.slice(0, 10) ?? null, soBuoi: iv.so_buoi ?? null,
    moc: iv.preset === 1 || thay ? iv.followup_due?.slice(0, 10) ?? null : null, chot: thay || iv.moc_quy_che === MOC_DAT_KY_VONG,
    ky4Tu: iv.ky_4_tuan_tu,
  };
}

/** PA có hạn đầu tiên SAU ngày lên bản mà kỳ tại ngày bắt đầu còn 2 tuần (tạo đúng ngày lên bản, lùi ngày bắt đầu) → M = hạn đó. Bản hạn mới nhất không phải 4 tuần → không đổi kỳ. */
export const canKy4Tuan = (kind: string, batDau: string, soBuoi?: number | string | null): boolean =>
  kind !== 'bo_tro_mien_phi' && soNgayKyKqPa(batDau, soBuoi) === 14 && hanTai('ghi_kq_pa', '9999-12-31').kyTuan === 4;

/**
 * Đợt 39b-3 (N499 ⑤): HV đổi lớp / quay lại học ngày `ngay` → hạn kế đủ 4 tuần từ tuần đó và lưới các kỳ SAU cũng đếm từ đó (`ky4Tu` = thứ Hai tuần đó). Null = PA giữ
 * lưới của nó: PA 1 buổi, PA quy chế (theo mốc quy chế), Bổ trợ miễn phí, PA đã được thay, PA chưa tới ngày bắt đầu, kỳ không phải 4 tuần.
 */
export function kyMoiTuNgay(iv: DongPaKy & { kind: string }, ngay: string): { han: string; ky4Tu: string } | null {
  const pa = paKyCua(iv);
  if (iv.kind === 'bo_tro_mien_phi' || iv.preset === 1 || iv.closed_reason === 'superseded' || pa.batDau > ngay || !nhanMocLuoi(pa.batDau, pa.soBuoi)
    || !(kyDai(pa.batDau, pa.soBuoi, pa.ky4Tu) || canKy4Tuan(iv.kind, pa.batDau, pa.soBuoi))) return null;
  const ky4Tu = mondayOfDate(ngay);
  return { han: hanTuNgay(ngay, { ...pa, ky4Tu }), ky4Tu };
}

/**
 * Hạn ghi kết quả khi mốc PA đổi (`cu` → `moi`: hai bản của một dòng PA, trước và sau). Kỳ đã tới hạn / quá hạn → giữ; PA kỳ 1–2 tuần, PA không hạn → giữ.
 * Hạn mới không lùi về kỳ đã ghi hay về quá khứ.
 */
export function hanKhiDoiMoc(cu: DongPaKy, moi: DongPaKy, homNay: string): string | null {
  const h = cu.action_due?.slice(0, 10) ?? null;
  const a = paKyCua(cu), b = paKyCua(moi);
  if (!h || h <= homNay || a.moc === b.moc || soNgayKyCuaHan(b, h) <= 14) return h;
  const khep = hanDaKhep(b);
  let sau = homNay;
  for (const x of [khep, b.ky4Tu && h > b.ky4Tu ? b.ky4Tu : null]) if (x && x > sau) sau = x;
  const luoi = h === hanCuoiCuaPa(a) ? hanKyGhiKetQua(b.batDau, sau, b.soBuoi, null, b.ky4Tu) : h;   // hạn đang có là hạn gộp theo mốc cũ → về lưới trước
  const cuoi = hanCuoiCuaPa(b);
  if (!cuoi) return luoi;
  if (cuoi <= sau) return h;
  return b.moc! < addDaysIso(luoi, soNgayKyCuaHan(b, h) / 2) ? cuoi : luoi;
}

/**
 * Hạn Kết quả cuối khi HV đạt / MT kế chốt HÔM NAY (`paSangKetQuaCuoi`) = muộn hơn giữa hạn đang có và hôm nay + 2. Kỳ GIỮA đang nợ giữ hạn (không để việc quá hạn
 * thành chưa tới hạn); hạn cuối theo mốc mà MT chốt trễ thì dời theo ngày chốt.
 */
export function hanKhiDat(iv: DongPaKy, homNay: string): string | null {
  const h = iv.action_due?.slice(0, 10) ?? null;
  const pa = paKyCua(iv);
  if (!h || soNgayKyCuaHan(pa, h) <= 14 || (h <= homNay && (!pa.moc || h <= pa.moc))) return h;
  const toi = addDaysIso(homNay, 2);
  return toi > h ? toi : h;
}
