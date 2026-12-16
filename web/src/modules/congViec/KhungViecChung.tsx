import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, invalidate, onInvalidate } from '../../lib/api.ts';
import { BocThanPanel } from '../../ui/KhungPanel.tsx';
import { DsLichSu, LichSuGap } from '../../ui/LichSuThayDoi.tsx';
import { KhoiGiaoViec, dongLichSuGiao, useGiaoViec, useHn, type KhoiGv, type LoaiKhung } from './KhoiGiaoViec.tsx';
import { MucViecCon } from './MucViecCon.tsx';
import { lucVn } from './gioVn.ts';
import { useNgayHan } from '../../ui/hanNgan.ts';
import { KhoiPtHan } from '../../ui/KhoiPtHan.tsx';
import type { DeadlineKind } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';

import { BinhLuanViec } from './BinhLuanViec.tsx';
/**
 * LPB-3 (N73 ⑤, mockup v28 L6a–L6d): KHUNG VIỆC CHUNG trên panel SẴN CÓ của việc TVV (Chốt ngày thi · Bước tiếp · KQ thi thật), Bàn giao (lớp · môn · đổi GV) và
 * việc Head (Chốt lộ trình · Xét lại · Xếp lịch MT). Dòng Công việc mang `khungViec` (máy chủ LPB-1) → `BocThan` → `KhungPanel` bọc thân panel chính:
 * khối Phụ trách · Hạn · Theo dõi trên cùng, thân panel giữ nguyên, rồi Việc con + Lịch sử giao. N189: hồ sơ lớp (dải Bàn giao) bọc cùng khung; phiếu chỉ đọc thì không.
 * Bàn giao môn chưa có dòng (`id` null) → `POST /giao-viec/ban_giao_mon/mo` một lần khi mở (máy chủ kiểm quyền; lỗi → không vẽ khối, thân panel vẫn dùng được).
 */
/** Khe cuối khung: phần cuối riêng của panel (link Lịch sử của panel) nằm SAU Việc con (mockup L6a: Việc con → Lịch sử). */
const KheCuoi = createContext<((n: ReactNode) => void) | null>(null);
/** Trong khung: đưa `children` xuống khe cuối; ngoài khung (hồ sơ HV / lớp): vẽ tại chỗ như cũ. */
export function CuoiThan({ children }: { children: ReactNode }) {
  const veCuoi = useContext(KheCuoi);
  useEffect(() => { if (veCuoi === null) return undefined; veCuoi(children); return () => veCuoi(null); });
  return veCuoi ? null : <>{children}</>;
}

export type KhungCuaViec = { loai: LoaiKhung; id: number | null; lopId?: number | null; mon?: string | null };
/** PR-38c (N251, chủ SP 16/12 chỉ xem): việc chưa có bản ghi giao việc — Phụ trách · Hạn (· Theo dõi) chỉ xem từ dòng Công việc, + Bình luận / Nhật ký khi có. */
export type ChiXem = { pt: ReactNode; han: string | null; loaiHan: DeadlineKind; bl?: { loai: string; id: number } | null; theoDoi?: ReactNode; nhatKy?: ReactNode };

/** N153 ③: `onXoa` — việc vừa xoá: đóng panel (danh sách Công việc tải lại khi đóng, T8). */
/** `dau`: hàng đầu thân panel, trên khối Phụ trách (XM-2: hàng Hoàn thành của việc đã xong) — có cả khi việc không có khung chung. */
/** `xem`: việc không có khung giao (`k` null) — khung chỉ xem cùng bố cục (`KhungChiXem`). */
export function BocThan({ k, xem = null, onXoa, dau = null, children }: { k: KhungCuaViec | null; xem?: ChiXem | null; onXoa?: () => void; dau?: ReactNode; children: ReactNode }) {
  const boc = useMemo(() => (k ? (than: ReactNode) => <>{dau}<KhungViecChung k={k} onXoa={onXoa}>{than}</KhungViecChung></>
    : xem ? (than: ReactNode) => <>{dau}<KhungChiXem x={xem}>{than}</KhungChiXem></>
    : dau ? (than: ReactNode) => <>{dau}{than}</> : null), [k, xem, onXoa, dau]);
  return <CoKhoiHan.Provider value={!!(k || xem)}><CoHangXong.Provider value={!!dau}><BocThanPanel.Provider value={boc}>{children}</BocThanPanel.Provider></CoHangXong.Provider></CoKhoiHan.Provider>;
}
/** PR-38c: panel được bọc khung có khối Phụ trách · Hạn → không lặp chip hạn ở dòng phụ tiêu đề. */
const CoKhoiHan = createContext(false);
export const useTrongKhung = () => useContext(CoKhoiHan);
/** N251 (một dòng trạng thái): khung đã vẽ hàng "Hoàn thành" (việc mở từ Đã hoàn thành) — panel bỏ dòng ngày · người của riêng nó. */
export const CoHangXong = createContext(false);

/**
 * XM-2 (mockup v34 `.ht-tin`, v35 D): panel mở từ Đã hoàn thành — "Hoàn thành dd/mm · người lúc xong" + "Phụ trách nay {người}" khi việc nay người khác giữ.
 * Mở lại / Hoàn tác giữ ở chỗ cũ trong từng panel (Bàn giao "Mở lại", Sau thi "Hoàn tác", Kết quả PA "Sửa") — không vẽ nút trùng.
 */
export function HangHoanThanh({ xong, nguoi, nay }: { xong: string; nguoi?: string | null; nay?: string | null }) {
  const ngayHan = useNgayHan();
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-1.5 border-b pb-2.5 pt-3 text-[14px]" style={{ borderColor: 'var(--line)' }}>
      <span className="inline-flex items-center gap-2"><span className="text-[12px] font-semibold text-[color:var(--text-faint)]">{t('Hoàn thành')}</span>
        <b className="font-semibold tabular-nums">{ngayHan(xong)}</b>{nguoi && <span className="text-[color:var(--text-dim)]">· {nguoi}</span>}</span>
      {nay && <span className="inline-flex items-center gap-2"><span className="text-[12px] font-semibold text-[color:var(--text-faint)]">{t('Phụ trách nay')}</span><b className="font-semibold">{nay}</b></span>}
    </div>
  );
}

/**
 * PR-21 (K6-03, log 24h: 7 cặp POST `/mo`, lần hai chạy SAU khi lần đầu đã tạo dòng): id khung của lớp × môn nhớ trong phiên — POST một lần, khung gắn lại
 * (danh sách tải lại, panel + dải hồ sơ lớp) dùng lại. Id dòng không đổi (`ON CONFLICT(lop_id, mon)`); lỗi thì quên để lần mở sau thử lại; đổi tài khoản / vô hiệu cả `/classes` (xoá lớp kết thúc gỡ dòng) thì quên.
 */
const daMo = new Map<string, Promise<{ id: number }>>();
onInvalidate((prefix) => { if (prefix === null || prefix === '/classes') daMo.clear(); });
function moBanGiaoMon(lopId: number, mon: string): Promise<{ id: number }> {
  const khoa = `${lopId}|${mon}`;
  let p = daMo.get(khoa);
  if (!p) {
    p = api.post<{ id: number }>('/giao-viec/ban_giao_mon/mo', { lopId, mon });
    daMo.set(khoa, p);
    p.catch(() => { if (daMo.get(khoa) === p) daMo.delete(khoa); });
  }
  return p;
}

function KhungViecChung({ k, onXoa, children }: { k: KhungCuaViec; onXoa?: () => void; children: ReactNode }) {
  const [idMo, setIdMo] = useState<number | null>(null);
  const [cuoi, setCuoi] = useState<ReactNode>(null);
  const canMo = k.id === null && k.loai === 'ban_giao_mon' && !!k.lopId && !!k.mon;
  useEffect(() => {
    if (!canMo) return;
    let huy = false;
    moBanGiaoMon(k.lopId!, k.mon!).then((r) => { if (!huy) setIdMo(r.id); }).catch(() => undefined);
    return () => { huy = true; };
  }, [canMo, k.lopId, k.mon]);
  const gv = useGiaoViec(k.loai, k.id ?? idMo);
  const g = gv.g;
  if (!g) return <KheCuoi.Provider value={null}>{children}</KheCuoi.Provider>;
  return (
    <>
      <div className="pt-4"><KhoiGiaoViec g={g} dat={gv.dat} reload={gv.reload} onDaDoi={() => invalidate('/my-work')} onXoa={onXoa} /></div>
      {/* N196: thân riêng của panel — khối nào chưa là mục (`.muc-pn`) vẫn được kẻ ngăn như một mục. */}
      <div className="than-rieng"><KheCuoi.Provider value={setCuoi}>{children}</KheCuoi.Provider></div>
      {/* N194: Bình luận luôn có (ô viết) → khối dưới luôn vẽ. */}
      <div className="flex flex-col gap-4 pt-4">
        <MucViecCon g={g} onDoi={gv.reload} mon={k.mon} />
        <BlNhatKy g={g} />
        {cuoi}
      </div>
    </>
  );
}

/** PR-38c: cùng ba tầng của `KhungViecChung` — khối đầu chỉ xem · thân panel · Bình luận / Nhật ký / phần cuối riêng. */
function KhungChiXem({ x, children }: { x: ChiXem; children: ReactNode }) {
  const [cuoi, setCuoi] = useState<ReactNode>(null);
  return (
    <>
      <div className="pt-4"><KhoiPtHan pt={x.pt} han={x.han} loaiHan={x.loaiHan} theoDoi={x.theoDoi} /></div>
      <div className="than-rieng"><KheCuoi.Provider value={setCuoi}>{children}</KheCuoi.Provider></div>
      {(x.bl || x.nhatKy || cuoi) && (
        <div className="flex flex-col gap-4 pt-4">
          {x.bl && <BinhLuanViec loai={x.bl.loai} id={x.bl.id} />}
          {x.nhatKy}
          {cuoi}
        </div>
      )}
    </>
  );
}

/** N251: Bình luận + Nhật ký (người giao · theo dõi · lịch sử) của một việc có khối giao — cuối mọi panel việc (khung chung và panel tự dựng khối). */
export function BlNhatKy({ g }: { g: KhoiGv }) {
  const hn = useHn();
  const lichSu = dongLichSuGiao(g, hn).sort((a, b) => b.luc.localeCompare(a.luc));
  return <>
    <BinhLuanViec loai={g.loai} id={g.id} />
    <LichSuGap menu muc so={lichSu.length || null} tieuDe={t('Nhật ký')} phu={t('Người giao · Theo dõi · Lịch sử')}>
      <DsLichSu dong={lichSu.map((l, i) => ({ key: i, gio: lucVn(l.luc), ai: l.nguoi, viec: l.tieu, phu: l.phu }))} />
    </LichSuGap>
  </>;
}
