import { useEffect, useState } from 'react';
import { api } from '../../lib/api.ts';
import { useApi } from '../../lib/useApi.ts';
import type { WorkItem } from '../worklist/WorkList.tsx';

/**
 * VX-WEB (PTA 02/12): mục "Vừa xong" = việc vừa xong TRONG PHIÊN (dải đã hết, trước — mới nhất) + việc máy chủ trả (chỉ khi mở mục)
 * thuộc đúng tab (`loc`), bỏ khoá đã có — việc vừa lưu chưa kịp vào bản máy chủ không biến mất / nhấp nháy. `may` null = chưa tải.
 */
export function gopVuaXong<T extends { key: string }>(phien: readonly T[], may: readonly T[] | null, loc: (x: T) => boolean): T[] {
  const co = new Set(phien.map((x) => x.key));
  return [...phien, ...(may ?? []).filter((x) => !co.has(x.key) && loc(x))];
}

/** N142: một lượt `GET /my-work/da-xong` — dòng gọn (khoá, nhóm, tên, lớp, HV, `xong`), `dem` số khớp theo nhóm (tab), `tiep` con trỏ lượt sau. */
type TrangDx = { ds: Partial<WorkItem>[]; dem: Record<string, number>; tiep: string | null };
export type DaXongTai = { ds: WorkItem[] | null; dem: Record<string, number> | null; tiep: string | null; loi: boolean; dangThem: boolean; xemThem: () => void; reload: () => void };

/**
 * N142 (mockup v34 b1–b8): Đã hoàn thành 30 ngày. `duong` null = chưa tải (mục gập, không tìm) — không gọi máy chủ khi vào trang.
 * "Xem thêm" nối lượt sau (`sau=`); đổi tab / tìm / lớp / người = đường khác → về lượt đầu.
 */
export function useDaXong(duong: string | null): DaXongTai {
  const dau = useApi<TrangDx>(duong, [duong]);
  const [them, setThem] = useState<{ duong: string; ds: Partial<WorkItem>[]; tiep: string | null } | null>(null);
  const [dangThem, setDangThem] = useState(false);
  useEffect(() => { setThem(null); }, [duong, dau.data]);
  const cuaDuong = them && them.duong === duong ? them : null;
  const tiep = cuaDuong ? cuaDuong.tiep : dau.data?.tiep ?? null;
  /* Máy chủ trả dòng gọn — trường dòng mở (lý do, nhãn trạng thái, Case…) để trống. */
  const ds = dau.data ? [...dau.data.ds, ...(cuaDuong?.ds ?? [])].map((x) => ({ attemptId: null, attemptNo: null, caseId: null, level: null, reason: '', owner: null, mine: true, statusLabel: '', ...x }) as WorkItem) : null;
  const xemThem = () => {
    if (!duong || !tiep || dangThem) return;
    setDangThem(true);
    api.get<TrangDx>(`${duong}${duong.includes('?') ? '&' : '?'}sau=${encodeURIComponent(tiep)}`)
      .then((r) => setThem((c) => ({ duong, ds: [...(c && c.duong === duong ? c.ds : []), ...r.ds], tiep: r.tiep })))
      .catch(() => { /* lỗi lượt sau: nút Xem thêm còn đó, bấm lại */ })
      .finally(() => setDangThem(false));
  };
  return { ds, dem: dau.data?.dem ?? null, tiep, loi: !!dau.error, dangThem, xemThem, reload: dau.reload };
}
