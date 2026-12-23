/**
 * CHỌN PA khi MT mới còn SOS mà Case còn PA đang chạy (N331, N341) — luật thuần: chọn sẵn ô nào, PA nào đã tới mốc, khi nào Giữ phải qua Head.
 * So PA cũ với PA quy chế mới, không theo mức SOS tăng hay giảm.
 */
import { MOC_DAT_KY_VONG } from './sosV4.ts';

export type LuaChonPa = 'them' | 'thay' | 'giu';
export const LUA_CHON_PA: readonly LuaChonPa[] = ['them', 'thay', 'giu'];
export type PaChay = { id: number; loai: string; quyChe: boolean; mocQuyChe: string | null; mocNgay: string | null };
export type QuyCheMoi = { loai: string; mocQuyChe: string };

/** PA đã hết ở MT mới: quy chế "1 tháng" / "đến MTn" (K3-16), PA đang chờ Kết quả cuối vì MT trước đạt; PA của GV theo ngày mốc. "Đến lúc thi" không hết ở MT nào (PA-TRUNG). */
export function daToiMoc(pa: PaChay, homNay: string): boolean {
  if (pa.mocQuyChe === 'one_month' || pa.mocQuyChe === 'until_next_mt' || pa.mocQuyChe === MOC_DAT_KY_VONG) return true;
  return !pa.quyChe && !!pa.mocNgay && pa.mocNgay <= homNay;
}

/** Ô chọn sẵn (`null` = đủ 3 PA, chưa PA nào tới mốc: GV tự chọn) + PA tick sẵn cho ô Thay, luôn tính dù ô nào được chọn. */
export function chonSanPa(pa: readonly PaChay[], q: QuyCheMoi, homNay: string, toiDa = 3): { chon: LuaChonPa | null; thayIds: number[] } {
  const toiMoc = pa.filter((x) => daToiMoc(x, homNay)), quyChe = pa.filter((x) => x.quyChe);
  const thayIds = (toiMoc.length ? toiMoc : quyChe.length ? quyChe : pa).map((x) => x.id);
  if (quyChe.some((x) => x.mocQuyChe === 'until_exam' && q.mocQuyChe === 'until_exam' && x.loai === q.loai)) return { chon: 'giu', thayIds };
  if (quyChe.length) return { chon: 'thay', thayIds };
  if (pa.some((x) => x.loai === q.loai)) return { chon: 'giu', thayIds };
  if (pa.length < toiDa) return { chon: 'them', thayIds };
  return { chon: toiMoc.length ? 'thay' : null, thayIds };
}

/** Giữ phải qua Head khi không PA đang chạy nào cùng loại quy chế mới (N334). */
export const canHeadDuyetGiu = (pa: readonly PaChay[], q: QuyCheMoi): boolean => !pa.some((x) => x.loai === q.loai);

/** Sửa điểm cùng MT: chỉ Tự học → Tutor là nặng lên, phải hỏi lại. */
export const quyCheNangHon = (moi: string | null, cu: string | null): boolean => moi === 'tutor' && cu === 'self_study';
