import { useCallback, useContext, useSyncExternalStore, type ContextType } from 'react';
import type { ViecSinh } from '@shared/domain/index.ts';
import { batHoanTac, nkVuaTuXong } from '../../lib/api.ts';
import { boChuRoi } from '../../ui/khungPanelChung.ts';
import { useToast } from '../../ui/Toast.tsx';
import type { WorkItem } from '../worklist/WorkList.tsx';
import { MoViecBuoc } from '../yThuc/moViecBuoc.ts';
import { moBuocChung } from '../yThuc/moBuocChung.ts';

/**
 * Đợt 42e (N494 mục 8 ②): việc vừa sinh của MỘT lần lưu. Kho giữ đúng một mục: lần lưu mới thay mục cũ, đóng khung thì xoá. `w` = việc đang mở ở chỗ mở chung (`KhungVuaSinh`, App);
 * mở tại chỗ trong khung đang đứng thì nơi mở của khung đó giữ, `w` trống.
 */
export type MucVuaSinh = { ds: ViecSinh[]; /** Việc nhiều hơn số hiện được. */ so?: number; /** Một câu ngắn cạnh dòng ✓. */ them?: string;
  /** Trả lại cả lần lưu; `false` = không hoàn tác được (đã tự báo lỗi) → khung ở lại. */ hoan?: () => Promise<boolean | void>; /** Máy chủ thôi nhận Hoàn tác từ mốc này (ms) → gỡ nút. */ het?: number; /** Lần lưu không sinh việc đang chạy nào mà vẫn Hoàn tác được. */ chu?: string;
  /** Hoàn tác xong ở khung không phải việc vừa sinh. */ onHet?: () => void; /** Mở tại chỗ từ khung việc này (khoá dòng): Hoàn tác xong thì về lại đó. */ tu?: string; w?: WorkItem | null };
let muc: MucVuaSinh | null = null;
/** Khoá các khung việc đang gắn, khung mở sau đứng cuối (`useVuaSinhCua` ghi). */
export const khungDangMo: string[] = [];
const nghe = new Set<() => void>();
export const mucVuaSinh = (): MucVuaSinh | null => muc;
export function datVuaSinh(m: MucVuaSinh | null): void { muc = m; for (const f of nghe) f(); }
const theoDoi = (f: () => void) => { nghe.add(f); return () => { nghe.delete(f); }; };
export const useMucVuaSinh = (): MucVuaSinh | null => useSyncExternalStore(theoDoi, mucVuaSinh);

const buocCua = (v: ViecSinh): Parameters<typeof moBuocChung>[0] => ({ loai: v.loai, id: v.id, xem: v.xem, han: v.han, ten: v.ten });
/** Mở một việc của mục: `tai` = nơi mở của khung đang đứng; không có thì chỗ mở chung. */
export function moViecSinh(m: MucVuaSinh, v: ViecSinh, tai: MoTai, loi: (chu: string) => void): boolean {
  const f = tai?.({ ...buocCua(v), gio: v.gio, nguoi: v.nguoi }, v.em ?? undefined);
  if (f) { datVuaSinh({ ...m, tu: m.tu ?? khungDangMo.at(-1), w: muc?.w ?? null }); f(); return true; }   // đang ở chính chỗ mở chung: giữ khung, nó tự đổi việc
  const g = moBuocChung(buocCua(v), v.em, (w) => datVuaSinh({ ...m, w }), loi);
  if (g) setTimeout(() => boChuRoi(g), 0);   // form vừa đóng ở lời gọi trước chưa gỡ khỏi `panelDangSua`: chờ React vẽ xong, kẻo hỏi bỏ chữ trong form đã đóng
  return !!g;
}
type MoTai = ContextType<typeof MoViecBuoc>;

/**
 * Nơi vừa lưu gọi, SAU khi đóng form của mình: có việc thì mở khung việc đầu tiên và trả `true` (nơi gọi bỏ thông báo cũ); danh sách rỗng → `false`.
 * `tai`: đang đứng trong một khung việc → mở tại chỗ, có "‹ Quay lại".
 */
export function useViecVuaSinh() {
  const moTai = useContext(MoViecBuoc), toast = useToast();
  return useCallback((ds: ViecSinh[] | undefined, o: Omit<MucVuaSinh, 'ds' | 'w' | 'chu' | 'tu'> & { /** Câu báo cũ, dùng khi không mở được khung. */ chu: string; tai?: boolean }): boolean => {
    if (!ds?.length) return false;
    const { chu, tai, ...m } = o, hoan = m.hoan && kemViecChinh(m.hoan);
    return moViecSinh({ ...m, hoan, ds }, ds[0], tai ? moTai : null, () => (hoan ? toast.hoanTac(chu, () => void hoan()) : toast.push('ok', chu)));
  }, [moTai, toast]);
}
/** Lần lưu làm việc chính tự xong → Hoàn tác trả cả việc chính (như nút của `Toast.tsx`). */
export function kemViecChinh(hoan: () => Promise<boolean | void>): () => Promise<boolean | void> {
  const nk = nkVuaTuXong();
  return () => { batHoanTac(nk); return hoan(); };
}
