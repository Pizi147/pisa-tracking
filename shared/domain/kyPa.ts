/**
 * KỲ GHI KẾT QUẢ CỦA MỘT PA (Đợt 33b, N469): từ dòng `case_interventions` ra thông tin tính kỳ, và hạn mới khi mốc PA đổi. Hàm thuần, 0 câu SQL — nơi gọi
 * đã có dòng PA. Lưới hạn và mốc gộp: `week.ts`.
 */
import { MOC_DAT_KY_VONG } from './sosV4.ts';
import { addDaysIso } from './sos.ts';
import { hanCuoiCuaPa, hanDaKhep, hanKyGhiKetQua, kyDai, soNgayKyKqPa, type PaKy } from './week.ts';

/** Các cột của `case_interventions` mà kỳ ghi cần; thiếu cột nào thì tính như PA chưa có thông tin đó. */
export type DongPaKy = {
  action_due?: string | null; started_date?: string | null; cycle_started_on?: string | null; so_buoi?: number | null;
  followup_due?: string | null; preset?: number | null; closed_reason?: string | null; moc_quy_che?: string | null; kind?: string | null;
};

/** Mốc chỉ tính khi tới mốc PA khép bằng Kết quả cuối (`laLanGhiCuoi`): PA quy chế, PA được thay còn nợ. PA của GV chỉ bị kéo mốc thì ghi tiếp theo lưới. */
export function paKyCua(iv: DongPaKy): PaKy {
  const thay = iv.closed_reason === 'superseded';
  return {
    batDau: (iv.started_date ?? iv.cycle_started_on ?? iv.action_due ?? '').slice(0, 10), dauKy: iv.cycle_started_on?.slice(0, 10) ?? null, soBuoi: iv.so_buoi ?? null,
    moc: iv.preset === 1 || thay ? iv.followup_due?.slice(0, 10) ?? null : null, chot: thay || iv.moc_quy_che === MOC_DAT_KY_VONG,
  };
}

/**
 * Hạn ghi kết quả khi mốc PA đổi (`cu` → `moi`: hai bản của một dòng PA, trước và sau). Kỳ đã tới hạn / quá hạn → giữ; PA kỳ 1–2 tuần, PA không hạn → giữ.
 * Hạn mới không lùi về kỳ đã ghi hay về quá khứ.
 */
export function hanKhiDoiMoc(cu: DongPaKy, moi: DongPaKy, homNay: string): string | null {
  const h = cu.action_due?.slice(0, 10) ?? null;
  const a = paKyCua(cu), b = paKyCua(moi);
  if (!h || h <= homNay || a.moc === b.moc || !kyDai(b.batDau, b.soBuoi)) return h;
  const khep = hanDaKhep(b);
  const sau = khep && khep > homNay ? khep : homNay;
  const luoi = h === hanCuoiCuaPa(a) ? hanKyGhiKetQua(b.batDau, sau, b.soBuoi) : h;   // hạn đang có là hạn gộp theo mốc cũ → về lưới trước
  const cuoi = hanCuoiCuaPa(b);
  if (!cuoi) return luoi;
  if (cuoi <= sau) return h;
  return b.moc! < addDaysIso(luoi, soNgayKyKqPa(b.batDau, b.soBuoi) / 2) ? cuoi : luoi;
}

/**
 * Hạn Kết quả cuối khi HV đạt / MT kế chốt HÔM NAY (`paSangKetQuaCuoi`) = muộn hơn giữa hạn đang có và hôm nay + 2. Kỳ GIỮA đang nợ giữ hạn (không để việc quá hạn
 * thành chưa tới hạn); hạn cuối theo mốc mà MT chốt trễ thì dời theo ngày chốt.
 */
export function hanKhiDat(iv: DongPaKy, homNay: string): string | null {
  const h = iv.action_due?.slice(0, 10) ?? null;
  const pa = paKyCua(iv);
  if (!h || !kyDai(pa.batDau, pa.soBuoi) || (h <= homNay && (!pa.moc || h <= pa.moc))) return h;
  const toi = addDaysIso(homNay, 2);
  return toi > h ? toi : h;
}
