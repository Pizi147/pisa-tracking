import { createContext, useContext, type ReactNode } from 'react';
import { dongThiHocVien, type DinhNghiaCot } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';
import { skillShort } from '../../lib/format.ts';
import { useSession } from '../../lib/session.tsx';

/** Chỉ Test › Điểm theo lớp bật (`DiemTheoLop`): dưới mã học viên thêm dòng tuần thi. Nhập điểm / Lịch Test không có dòng này. */
export const DongThiContext = createContext(false);

/**
 * LICH-TEST-GON (chủ SP 19/11: "chữ MT# nhìn rối"): Lịch Test — ĐỢT CHÍNH của lớp (vd "MT3") ghi MỘT lần ở hàng lớp; lưới bên dưới không lặp "MT3 ›" ở mọi em,
 * chỉ em KHÁC đợt chính có một link phụ ở dòng phụ dưới tên. `null` = nơi khác (Điểm theo lớp, panel việc, hồ sơ…): giữ như cũ.
 */
export const LuotChinhContext = createContext<string | null>(null);

/** GV của từng cột lưới (máy chủ `gvTheoCot`): `null` = chưa có GV; thiếu khoá = các hàng khác người, hoặc Speaking chấm chéo. */
export type GvCot = Record<string, { id: number; ten: string } | null>;
/** 40a-1 (khung v75 màn 3): chỉ ở trang Test, dưới tên kỹ năng ở đầu cột là GV của cột ("Bạn" nếu là mình) — `phuDau` của `Bang`, giữ tổng số câu "/40". */
export function useTenGvCot(gvCot: GvCot | undefined): ((c: DinhNghiaCot) => ReactNode) | undefined {
  const toi = useSession().session?.user?.id, trangTest = useContext(LuotChinhContext) !== null;
  if (!trangTest || !gvCot) return undefined;
  return (c) => {
    const gv = gvCot[c.key];
    if (gv === undefined) return undefined;
    return <>{c.phu && <span className="bang-chu-thich"> {c.phu}</span>}<small className="lt-gv" data-toi={(gv && gv.id === toi) || undefined} title={gv?.ten}>{!gv ? t('Chưa có GV') : gv.id === toi ? t('Bạn') : gv.ten}</small></>;
  };
}

/** Lịch Test › "Còn trống": lưới chỉ hiện em có ô chưa có điểm của đúng tuần đang xem (`oTrongTuanFt`). Nơi khác không bật. */
export const ChiOTrongContext = createContext(false);

/** "W1 OCT" (lệch kỹ năng: "W1 OCT · S W2 OCT"; chưa có: "Chưa xếp tuần") — chữ nhỏ xám, không tô đậm / màu. OV-4b: `tienTo` "MT2 · W2 OCT". */
export function DongThi({ muc, tienTo }: { muc: { nhan: string; weekStart: string | null }[]; tienTo?: string }) {
  if (!useContext(DongThiContext)) return null;
  return <div className="text-xs text-slate-500 tabular-nums">{tienTo ? `${tienTo} · ` : ''}{dongThiHocVien(muc)}</div>;
}

/** Nhãn kỹ năng của lớp Fast Track trong dòng thi: Writing 1/2 gộp "W", còn lại chữ ngắn (như `LuoiFT`). */
export const nhanKyNangFt = (skill: string) => (skill.startsWith('writing') ? 'W' : skillShort(skill));
