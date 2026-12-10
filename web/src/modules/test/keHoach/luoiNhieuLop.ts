import { useEffect, useRef, useState } from 'react';
import { api } from '../../../lib/api.ts';
import type { LuoiFTData } from './kieu.ts';

/**
 * N201: lưới `/ke-hoach-test/ft/:id` của các lớp đang chọn (ngăn Xếp lịch MT — theo tuần / theo học viên). Chọn thêm lớp chỉ tải lớp MỚI, bỏ chọn
 * không tải gì (trước: mỗi lần đổi chọn tải lại MỌI lớp đã chọn); `taiLai` đổi (sau lưu) = tải lại hết. Map chỉ giữ lớp đang chọn.
 */
export function useLuoiNhieuLop(lopChon: number[], taiLai: number, baoLoi: (e: { message?: string }) => void): Map<number, LuoiFTData> {
  const [luoi, setLuoi] = useState<Map<number, LuoiFTData>>(new Map());
  const daTaiLan = useRef(taiLai);
  useEffect(() => {
    let huy = false;
    const lamMoi = daTaiLan.current !== taiLai;
    const thieu = lamMoi ? lopChon : lopChon.filter((id) => !luoi.has(id));
    Promise.all(thieu.map((id) => api.get<LuoiFTData>(`/ke-hoach-test/ft/${id}`).then((d) => [id, d] as const)))
      .then((ds) => {
        if (huy) return;
        daTaiLan.current = taiLai;   // chỉ khi tải xong — lượt bị huỷ giữa chừng thì lượt sau vẫn tải lại hết
        setLuoi((m) => {
          const n = new Map(lamMoi ? [] : [...m].filter(([id]) => lopChon.includes(id)));
          for (const [id, d] of ds) n.set(id, d);
          return n;
        });
      })
      .catch((e) => { if (!huy) baoLoi(e); });
    return () => { huy = true; };
  }, [lopChon.join(','), taiLai]);   // eslint-disable-line react-hooks/exhaustive-deps
  return luoi;
}
