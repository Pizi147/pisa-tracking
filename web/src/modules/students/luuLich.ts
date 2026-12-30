import { useRef, useState } from 'react';
import { t } from '@shared/i18n/index.ts';
import { api, cauHoanTacTrung } from '../../lib/api.ts';
import { useToast } from '../../ui/Toast.tsx';
import type { Hang, LuuBody } from './HangLichThi.tsx';

/** Lịch và nơi thi của một lộ trình: một hàng Lịch thi, `nay` của `/lich-su`, và hàng máy chủ trả khi lưu đều có đủ. */
export type LichNay = Pick<Hang, 'lichThi' | 'coNgay' | 'noiThi'>;
/** Một ô Lịch thi viết gọn để máy chủ so (`cu.lich`), cùng cách viết với `oLich` của máy chủ. */
export const oLich = (r: LichNay): string => r.lichThi.ngay ?? r.lichThi.tuan ?? r.lichThi.thang ?? '';
/** Cái cần PUT để trả lịch / nơi thi về `r` sau khi đã lưu `da`: đúng ô vừa đổi (ngày · tháng kèm tuần · chưa có lịch → `boLich`). */
export const bodyVe = ({ lichThi: l, coNgay, noiThi }: LichNay, da: LuuBody): LuuBody => ({
  ...(da.noiThi !== undefined ? { noiThi: noiThi ?? '' } : {}),
  ...(!da.ketLuan && !da.boLich ? {} : coNgay && l.ngay ? { ketLuan: 'chot-ngay', ngay: l.ngay } : l.thang ? { ketLuan: 'chuyen-thang', thang: l.thang, ...(l.tuan ? { tuan: l.tuan } : {}) } : { boLich: true }),
});

/**
 * LƯU LỊCH THI ngoài bảng Lịch thi (hồ sơ HV, khung Chốt ngày thi; Đợt 71a): gửi kèm bản lúc mở (`nay`), người khác vừa đổi thì `trung` để nơi gọi vẽ `HaiBan`.
 * Đã thấy bản kia thì `nay` là bản đó: bấm lưu lần nữa = giữ của mình. "Dùng bản mới": bỏ ô đó khỏi thân, còn ô khác thì lưu tiếp. Lưu xong có Hoàn tác, không đè người sửa sau.
 * `onXong`: `ai` = 'minh' vừa lưu · 'kia' nhận bản của họ (`luc` = giờ họ lưu) · 'hoan-tac'.
 */
export function useLuuLich(cycleId: number, nay: LichNay | null, lamMoi: () => void, onXong: (nay: LichNay, ai: 'minh' | 'kia' | 'hoan-tac', luc?: string) => void) {
  const toast = useToast(), goc = useRef<LichNay | null>(null);
  goc.current ??= nay;
  const [dang, setDang] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const [trung, setTrung] = useState<{ bao: string; kia: string | null; onDung: () => void } | null>(null);
  const put = (body: LuuBody, r: LichNay) => api.put<LichNay>(`/hoc-vien-lop/lich-thi/${cycleId}`, { ...body, cu: { lich: oLich(r), noiThi: r.noiThi ?? '' } });
  const xong: typeof onXong = (r, ai, luc) => { goc.current = r; lamMoi(); onXong(r, ai, luc); };
  const luu = async (body: LuuBody): Promise<boolean> => {
    const truoc = goc.current!;
    setDang(true); setLoi(null); setTrung(null);
    try {
      const sau = await put(body, truoc);
      setDang(false);
      toast.hoanTac(t('Đã lưu'), () => {
        put(bodyVe(truoc, body), sau).then((r) => xong(r, 'hoan-tac'), (e) => { toast.push('error', cauHoanTacTrung(e)); const moi = e?.status === 409 && e.details?.moi; if (moi) xong(moi, 'kia', e.details.luc); });
      }, { key: `lich-thi-${cycleId}` });
      xong(sau, 'minh');
      return true;
    } catch (e: any) {
      setDang(false);
      const d = e?.status === 409 ? e.details : null, moi: LichNay | undefined = d?.moi;
      if (!moi) { setLoi(e?.message ?? t('Không lưu được')); return false; }
      const laNoi = d.truong === 'noiThi', { noiThi, ...lich } = body;
      goc.current = laNoi ? { ...truoc, noiThi: moi.noiThi } : { ...moi, noiThi: truoc.noiThi };
      setTrung({ bao: `${laNoi ? t('Nơi thi') : t('Lịch thi')} · ${e.message}`, kia: d.hien ? d.chu : null,
        onDung: () => { const con: LuuBody = laNoi ? lich : noiThi !== undefined ? { noiThi } : {}; if (Object.keys(con).length) void luu(con); else { setTrung(null); xong(moi, 'kia', d.luc); } } });
      return false;
    }
  };
  return { luu, dang, loi, trung, nay: goc.current };
}
