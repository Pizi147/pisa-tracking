/**
 * Đợt 23 · Việc 6 (N397): trang đang mở báo máy chủ việc CỦA MÌNH còn không quá 1 giờ → máy chủ kiểm lại rồi ghi tin "Sắp tới giờ hạn" (`server/src/worklist/sapGio.ts`).
 * Đồng hồ là `lib/dongHo.ts` (giờ máy chủ, một hẹn giờ cho cả trang, tab ẩn thì nghỉ). Mỗi việc mỗi mốc giờ báo một lần trong phiên; hai tab cùng báo vẫn một tin (máy chủ).
 */
import { useEffect } from 'react';
import { laCuaDong } from '../../../../shared/domain/gopViec.ts';
import { daQuaHan } from '../../../../shared/domain/hienThiNgay.ts';
import { ApiError, api, invalidate } from '../../lib/api.ts';
import { gioNayCua, ngheMoc } from '../../lib/dongHo.ts';

type Dong = { key: string; group: string; mine: boolean; due?: string | null; gio?: string | null; choGvSua?: boolean; con?: readonly Dong[] | null };
type Phien = { userId: number; demoDate: string; ngayDemo?: boolean };
type Viec = { khoa: string; nhom: string; due: string; gio: string; nho: string };
/** Trần một lời gọi của máy chủ. */
const TOI_DA = 20;
const daBao = new Set<string>();
/** "2026-12-23 16:00" = `phut` phút trước hạn. */
const truoc = (v: Viec, phut: number) => new Date(Date.parse(`${v.due}T${v.gio}:00Z`) - phut * 60_000).toISOString().slice(0, 16).replace('T', ' ');

async function gui(ds: Viec[]): Promise<void> {
  try {
    const { n } = await api.post<{ n: number }>('/notifications/sap-gio', { viec: ds.map(({ khoa, nhom }) => ({ khoa, nhom })) });
    if (n) invalidate('/my-work');
  } catch (e) {
    /* 404 = có việc vừa xong / đổi người ở máy khác, máy chủ không ghi tin nào → báo từng việc một. Lỗi khác (mất mạng) → lần có danh sách mới thì báo lại. */
    if (!(e instanceof ApiError) || e.status !== 404) ds.forEach((v) => daBao.delete(v.nho));
    else if (ds.length > 1) for (const v of ds) await gui([v]);
  }
}

/** Báo ngay việc đã vào giờ cuối, hẹn các việc còn lại; trả hàm gỡ. Đang đặt ngày demo: không chạy. */
export function nhacGioHan(dong: readonly Dong[] | undefined, p: Phien): () => void {
  if (!dong || p.ngayDemo !== false) return () => { /* không hẹn */ };
  const viec = dong.flatMap((d) => laCuaDong(d)).flatMap((x): Viec[] => (x.mine && x.due && x.gio && !x.choGvSua
    ? [{ khoa: x.key, nhom: x.group, due: x.due.slice(0, 10), gio: x.gio, nho: `${p.userId}|${x.key}|${x.due.slice(0, 10)} ${x.gio}` }] : []));
  const xet = () => {
    const gio = gioNayCua(p.demoDate), nay = `${p.demoDate} ${gio}`;
    const toi = viec.filter((v) => truoc(v, 60) <= nay && !daQuaHan(v.due, v.gio, p.demoDate, gio) && !daBao.has(v.nho));
    toi.forEach((v) => daBao.add(v.nho));
    for (let i = 0; i < toi.length; i += TOI_DA) void gui(toi.slice(i, i + TOI_DA));
  };
  xet();
  /* `ngheMoc` gọi ở phút SAU mốc (giờ hạn vẫn còn kịp) → mốc lùi 61 phút để báo đúng lúc còn 60. */
  return ngheMoc(viec.map((v) => { const [due, gio] = truoc(v, 61).split(' '); return { due, gio }; }), xet);
}

/** Gắn một chỗ ở khung app (`App.tsx`), theo danh sách "Của tôi" App đã tải. */
export function useNhacGioHan(dong: readonly Dong[] | undefined, phien: { user?: { id: number }; demoDate: string; ngayDemo?: boolean } | null): void {
  const userId = phien?.user?.id, demoDate = phien?.demoDate, ngayDemo = phien?.ngayDemo;
  useEffect(() => (userId && demoDate ? nhacGioHan(dong, { userId, demoDate, ngayDemo }) : undefined), [dong, userId, demoDate, ngayDemo]);
}
