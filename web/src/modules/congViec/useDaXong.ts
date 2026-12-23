import { useCallback, useEffect, useRef, useState } from 'react';
import { api, khopTienTo, onInvalidate } from '../../lib/api.ts';
import { taiVaNho, useApi } from '../../lib/useApi.ts';
import { taoKhoDx } from './vuaXong.ts';
import type { WorkItem } from '../worklist/WorkList.tsx';

/** N142: một lượt `GET /my-work/da-xong` — dòng gọn (khoá, nhóm, tên, lớp, HV, `xong`), `dem` số khớp theo nhóm (tab), `tiep` con trỏ lượt sau. */
type TrangDx = { ds: Partial<WorkItem>[]; dem: Record<string, number>; /** đang lọc hạn: số khớp cả hạn (`dem` thì chưa áp) */ demLoc?: Record<string, number>; tiep: string | null };
export type DaXongTai = { ds: WorkItem[] | null; dem: Record<string, number> | null; demLoc: Record<string, number> | null; tiep: string | null; loi: boolean; dangThem: boolean;
  /** N203 (P3): lượt "Xem thêm" lỗi — báo ngay dưới nút (toast che mất nút ở cuối trang); bấm lại / đổi đường thì xoá. */ loiThem: boolean; xemThem: () => void; reload: () => void;
  /** N377: việc của phiên mà `dem` đã đếm (chỉ khi truyền `phien`). */ daCo: ReadonlySet<string> };

/** N377: trang Công việc — `xong` việc vừa xong trong phiên, `moDaXong` đang mở một việc đã xong (sửa / mở lại nó làm bản đã tải sai). */
type PhienDx = { xong: ReadonlySet<string>; moDaXong: boolean };
const DUONG = '/my-work/da-xong';
const kho = taoKhoDx<TrangDx>();
onInvalidate((p) => { if (p === null) kho.xoa(); });   // đổi tài khoản
const KHONG: ReadonlySet<string> = new Set();

/**
 * N377: Tất cả là mặc định nên lượt này tải mỗi lần mở trang. Lưu một việc vô hiệu `/my-work` (trúng cả đường này) — ở đây KHÔNG tải lại: việc vừa xong đã có
 * trong phiên. Chỉ tải lại khi bản đang có sai: hoàn tác việc của phiên, sửa việc đã xong, hoặc nơi gọi bảo (`reload`).
 */
function useKhoDx(duong: string | null, phien: PhienDx) {
  const [lan, setLan] = useState(0);
  const [loi, setLoi] = useState<string | null>(null);
  useState(() => kho.vaoTrang(Date.now()));
  const xongNay = useRef(phien.xong);
  const daMo = useRef(false);
  const reload = useCallback(() => { daMo.current = false; kho.taiLai(); setLan((n) => n + 1); }, []);
  useEffect(() => { if (phien.moDaXong) daMo.current = true; }, [phien.moDaXong]);
  useEffect(() => onInvalidate((p) => {
    if (p !== null && !khopTienTo(DUONG, p)) return;
    if (p === null || daMo.current || p.startsWith(DUONG)) reload(); else kho.danhDauCu();
  }), [reload]);
  useEffect(() => {
    const truoc = xongNay.current;
    xongNay.current = phien.xong;
    if ([...truoc].some((k) => !phien.xong.has(k))) reload();
  }, [phien.xong, reload]);
  useEffect(() => {
    if (!duong || !kho.canTai(duong)) return undefined;
    let huy = false;
    const daCo = xongNay.current;
    setLoi(null);
    taiVaNho<TrangDx>(duong).then((r) => {
      if (r) kho.cat(duong, r.d, daCo, Date.now());
      if (!huy) setLan((n) => n + 1);   // vẽ bản mới; `null` = có lần lưu giữa chừng → tải lại
    }, () => { if (!huy) setLoi(duong); });
    return () => { huy = true; };
  }, [duong, lan]);
  const ban = duong ? kho.lay(duong) : null;
  return { data: ban?.trang ?? null, daCo: ban?.daCo ?? KHONG, error: !!duong && loi === duong, reload };
}

/**
 * N142 (mockup v34 b1–b8): Đã hoàn thành 30 ngày. `duong` null = chưa tải (mục gập, không tìm) — không gọi máy chủ khi vào trang.
 * "Xem thêm" nối lượt sau (`sau=`); đổi tab / tìm / lớp / người = đường khác → về lượt đầu.
 */
export function useDaXong(duong: string | null, phien?: PhienDx): DaXongTai {
  const goi = useApi<TrangDx>(phien ? null : duong, [duong]);
  const giu = useKhoDx(phien ? duong : null, phien ?? { xong: KHONG, moDaXong: false });
  const dau = phien ? giu : goi;
  const [them, setThem] = useState<{ duong: string; ds: Partial<WorkItem>[]; tiep: string | null } | null>(null);
  const [dangThem, setDangThem] = useState(false);
  const [loiThem, setLoiThem] = useState(false);
  useEffect(() => { setThem(null); setLoiThem(false); }, [duong, dau.data]);
  const cuaDuong = them && them.duong === duong ? them : null;
  const tiep = cuaDuong ? cuaDuong.tiep : dau.data?.tiep ?? null;
  /* Máy chủ trả dòng gọn — trường dòng mở (lý do, nhãn trạng thái, Case…) để trống. */
  const ds = dau.data ? [...dau.data.ds, ...(cuaDuong?.ds ?? [])].map((x) => ({ attemptId: null, attemptNo: null, caseId: null, level: null, reason: '', owner: null, mine: true, statusLabel: '', ...x }) as WorkItem) : null;
  const xemThem = () => {
    if (!duong || !tiep || dangThem) return;
    setDangThem(true); setLoiThem(false);
    api.get<TrangDx>(`${duong}${duong.includes('?') ? '&' : '?'}sau=${encodeURIComponent(tiep)}`)
      .then((r) => setThem((c) => ({ duong, ds: [...(c && c.duong === duong ? c.ds : []), ...r.ds], tiep: r.tiep })))
      .catch(() => setLoiThem(true))
      .finally(() => setDangThem(false));
  };
  return { ds, dem: dau.data?.dem ?? null, demLoc: dau.data?.demLoc ?? dau.data?.dem ?? null, tiep, loi: !!dau.error, dangThem, loiThem, xemThem, reload: dau.reload, daCo: giu.daCo };
}
