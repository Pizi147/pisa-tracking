import { useEffect, useRef, useState } from 'react';
import { getChung, gopKhiVoHieu, taiTruocGop } from '../../../lib/useApi.ts';
import type { LuoiFTData } from './kieu.ts';

/** N201: ≤ 8 lớp mỗi GET lô `/ke-hoach-test/ft?phan=` (~11 câu mỗi lớp — dưới trần 100 câu một request của `tocDo`). */
const LO = 8;
const duongLuoi = (id: number) => `/ke-hoach-test/ft/${id}`;
/** Các bó (mỗi bó một GET lô) cho `taiTruocGop` / `gopKhiVoHieu` — khoá = id lớp, giá trị = đường lẻ mà khối / hook đọc. */
const boLuoi = (ids: number[]) => {
  const bo: Record<string, string>[] = [];
  for (let i = 0; i < ids.length; i += LO) bo.push(Object.fromEntries(ids.slice(i, i + LO).map((id) => [String(id), duongLuoi(id)])));
  return bo;
};

/**
 * N201: tải trước lưới FT của NHIỀU lớp bằng GET lô (trước: mỗi lớp một GET — "Mở tất cả lớp" 12 lớp = 12 request). Mỗi đường lẻ nhận phần của nó như
 * lời gọi đang bay → `useApi` của từng lớp gắn sau dùng lại; lớp lỗi tự gọi lẻ (lỗi hiện tại lớp như cũ). Gọi TRƯỚC khi đổi state mở lớp.
 */
export function taiTruocLuoiFT(ids: number[]): void {
  for (const b of boLuoi(ids)) if (Object.keys(b).length >= 2) taiTruocGop('/ke-hoach-test/ft', b);
}

/** N201: lớp FT đang mở cùng lúc — ghi xong (`invalidate('/ke-hoach-test')`) các lớp đang gắn tải lại bằng GET lô, không mỗi lớp một GET. */
export function useGopTaiLaiLuoiFT(ids: number[]): void {
  useEffect(() => (ids.length >= 2 ? gopKhiVoHieu('/ke-hoach-test/ft', boLuoi(ids)) : undefined), [ids.join(',')]);   // eslint-disable-line react-hooks/exhaustive-deps
}

/**
 * N201: lưới FT của các lớp đang chọn (ngăn Xếp lịch MT — theo tuần / theo học viên): lớp còn thiếu tải bằng GET lô (`taiTruocLuoiFT`). Chọn thêm lớp chỉ
 * tải lớp MỚI, bỏ chọn không tải gì; `taiLai` đổi (sau lưu) = tải lại hết. Map chỉ giữ lớp đang chọn.
 */
export function useLuoiNhieuLop(lopChon: number[], taiLai: number, baoLoi: (e: { message?: string }) => void): Map<number, LuoiFTData> {
  const [luoi, setLuoi] = useState<Map<number, LuoiFTData>>(new Map());
  const daTaiLan = useRef(taiLai);
  useEffect(() => {
    let huy = false;
    const lamMoi = daTaiLan.current !== taiLai;
    const thieu = lamMoi ? lopChon : lopChon.filter((id) => !luoi.has(id));
    taiTruocLuoiFT(thieu);
    Promise.all(thieu.map((id) => getChung<LuoiFTData>(duongLuoi(id)).then((d) => [id, d] as const)))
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
