import { useCallback, useContext, useSyncExternalStore, type ContextType } from 'react';
import type { ViecSinh } from '@shared/domain/index.ts';
import { batHoanTac, nkVuaTuXong } from '../../lib/api.ts';
import { boChuRoi, khiOLai } from '../../ui/khungPanelChung.ts';
import { useToast } from '../../ui/Toast.tsx';
import { t } from '@shared/i18n/index.ts';
import type { WorkItem } from '../worklist/WorkList.tsx';
import { MoViecBuoc } from '../yThuc/moViecBuoc.ts';
import { moBuocChung } from '../yThuc/moBuocChung.ts';

/**
 * Đợt 42e (N494 mục 8 ②): việc vừa sinh của MỘT lần lưu. Kho giữ đúng một mục: lần lưu mới thay mục cũ, đóng khung thì xoá. `w` = việc đang mở ở chỗ mở chung (`KhungVuaSinh`, App);
 * mở tại chỗ trong khung đang đứng thì nơi mở của khung đó giữ, `w` trống.
 */
export type MucVuaSinh = { ds: ViecSinh[]; /** Một câu ngắn cạnh dòng ✓. */ them?: string;
  /** Đợt 61: câu ở dòng ✓ khi lần lưu chỉ sửa, không giao việc mới ("Đã đổi ngày"). */ xong?: string;
  /** Đợt 43c: số việc lần lưu này giao, kể cả việc con chỉ kể ở khung việc chính. Trống = số việc trong `ds`. */ so?: number;
  /** Trả lại cả lần lưu; `false` = không hoàn tác được (đã tự báo lỗi) → khung ở lại. */ hoan?: () => Promise<boolean | void>; /** Máy chủ thôi nhận Hoàn tác từ mốc này (ms) → gỡ nút. */ het?: number; /** Lần lưu không sinh việc đang chạy nào mà vẫn Hoàn tác được. */ chu?: string;
  /** Hoàn tác xong ở khung không phải việc vừa sinh. */ onHet?: () => void; /** 43c: Kỹ năng vừa mở của tuyến SOS (id Case), vào lưới "Đã giao" cùng các bước. */ kyNang?: readonly number[]; /** Mở tại chỗ từ khung việc này (khoá dòng): Hoàn tác xong thì về lại đó. */ tu?: string; w?: WorkItem | null };
let muc: MucVuaSinh | null = null;
/** Khoá các khung việc đang gắn, khung mở sau đứng cuối (`useVuaSinhCua` ghi). */
export const khungDangMo: string[] = [];
const nghe = new Set<() => void>();
export const mucVuaSinh = (): MucVuaSinh | null => muc;
export function datVuaSinh(m: MucVuaSinh | null): void { muc = m; for (const f of nghe) f(); }
/** Mục chờ khung mở tại chỗ: vào kho lúc khung của nó mở thật (`nhanCho`). Ở lại, mở khung khác, đổi trang hoặc quá hạn Hoàn tác thì bỏ. */
let cho: (MucVuaSinh & { bo: number }) | null = null, dot = 0;
khiOLai.f = () => { cho = null; };
export function nhanCho(cua: (m: MucVuaSinh) => boolean): void {
  const c = cho; cho = null;
  if (c && Date.now() < c.bo && cua(c)) { const { bo: _, ...m } = c; datVuaSinh({ ...m, w: muc?.w ?? null }); }   // đang ở chính chỗ mở chung: giữ khung, nó tự đổi việc
}
/** Đổi trang, đổi người, đổi góc nhìn, đăng xuất: hết mọi mục, kể cả mục đang chờ tải. */
export function boVuaSinh(): void { dot++; cho = null; if (muc) datVuaSinh(null); }
const theoDoi = (f: () => void) => { nghe.add(f); return () => { nghe.delete(f); }; };
export const useMucVuaSinh = (): MucVuaSinh | null => useSyncExternalStore(theoDoi, mucVuaSinh);

const buocCua = (v: ViecSinh): Parameters<typeof moBuocChung>[0] => ({ loai: v.loai, id: v.id, xem: v.xem, han: v.han, ten: v.ten, khoa: v.khoa });
/** Mở một việc của mục: `tai` = nơi mở của khung đang đứng; không có thì chỗ mở chung. */
export function moViecSinh(m: MucVuaSinh, v: ViecSinh, tai: MoTai, loi: (chu: string) => void, oLai?: () => void, /** Khung đang đứng: đóng khi mở ở chỗ chung, kẻo khung chồng khung. */ dong?: () => void): boolean {
  const f = tai?.({ ...buocCua(v), gio: v.gio, nguoi: v.nguoi }, v.em ?? undefined);
  const d = dot;
  if (f) { cho = { ...m, tu: m.tu ?? khungDangMo.at(-1), bo: m.het ?? Date.now() + 60_000 }; f(); return true; }
  const g = moBuocChung(buocCua(v), v.em, (w) => { if (d === dot) datVuaSinh({ ...m, w }); }, loi);
  if (g) dong?.();
  if (g) setTimeout(() => boChuRoi(g, undefined, oLai), 0);   // form vừa đóng ở lời gọi trước chưa gỡ khỏi `panelDangSua`: chờ React vẽ xong, kẻo hỏi bỏ chữ trong form đã đóng
  return !!g;
}
type MoTai = ContextType<typeof MoViecBuoc>;

/**
 * Nơi vừa lưu gọi, SAU khi đóng form của mình: có việc thì mở khung việc đầu tiên và trả `true` (nơi gọi bỏ thông báo cũ); danh sách rỗng → `false`.
 * `tai`: đang đứng trong một khung việc → mở tại chỗ, có "‹ Quay lại"; khung đó không có nơi mở tại chỗ thì `dong` đóng nó rồi mở ở chỗ chung (`true` = nơi gọi đã tự đóng, chỉ chờ vẽ lại).
 */
export function useViecVuaSinh() {
  const moTai = useContext(MoViecBuoc), toast = useToast();
  return useCallback((ds: ViecSinh[] | undefined, o: Omit<MucVuaSinh, 'ds' | 'w' | 'chu' | 'tu'> & { /** Câu báo cũ, dùng khi không mở được khung. */ chu: string; tai?: boolean; dong?: true | (() => void) }): boolean => {
    if (!ds?.length) return false;
    const { chu, tai, dong, ...m } = o, tra = m.hoan && kemViecChinh(m.hoan);
    const hoan = tra && (() => tra().catch((e: any) => { toast.push('error', e?.message ?? t('Không hoàn tác được')); return false; }));
    const baoCu = () => (hoan ? toast.hoanTac(chu, () => void hoan()) : toast.push('ok', chu));
    const mo = () => moViecSinh({ ...m, hoan, ds }, ds[0], tai ? moTai : null, baoCu, baoCu, dong === true ? undefined : dong);
    if (!dong) return mo();
    setTimeout(() => { if (!mo()) baoCu(); }, 100);   // khung đang đứng vừa dọn ô xong: chờ vẽ lại, kẻo hỏi bỏ chữ đã lưu
    return true;
  }, [moTai, toast]);
}
/** 43c: nút "Xem việc" của thông báo (N494 mục 8 ②: chỗ đang làm dở thì không bật khung). Hoàn tác vẫn ở thông báo. Không có việc xem được thì không nút. */
export function useXemViec() {
  const moVuaSinh = useViecVuaSinh();
  return useCallback((ds: ViecSinh[] | undefined) => (ds?.length ? { nhan: t('Xem việc'), onBam: () => { moVuaSinh(ds, { chu: '', tai: true }); } } : undefined), [moVuaSinh]);
}
/** Lần lưu làm việc chính tự xong → Hoàn tác trả cả việc chính (như nút của `Toast.tsx`). */
export function kemViecChinh(hoan: () => Promise<boolean | void>): () => Promise<boolean | void> {
  const nk = nkVuaTuXong();
  return () => { batHoanTac(nk); return hoan(); };
}
