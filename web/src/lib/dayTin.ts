/**
 * S5 PR 2 — thông báo đẩy (Web Push) theo TỪNG trình duyệt (mockup thiet-ke/2026-12-08-thong-bao-day). Chuông vẫn là nguồn; đẩy chỉ là bản sao.
 * Một kho trạng thái chung cho dòng gợi ý trong hộp chuông và công tắc ở Hồ sơ cá nhân — bật ở chỗ này thì chỗ kia đổi theo.
 * `an` = máy chủ chưa có khoá VAPID hoặc trình duyệt không hỗ trợ → không hiện gì.
 */
import { useEffect, useSyncExternalStore } from 'react';
import { api, cachedGet } from './api.ts';
import { boDangKyMay } from './boDangKy.ts';

export type TrangThaiDay = 'an' | 'ios' | 'chan' | 'chua' | 'dang' | 'bat' | 'loi';

const KHOA_AN_GOI_Y = 'pisa-day-an-goi-y';
const KHOA_UID = 'pisa-day-uid';   // trình duyệt đã đăng ký cho người nào — đổi người trên cùng máy thì gửi lại để máy chủ chuyển chủ

let trangThai: TrangThaiDay = 'an';
let khoaCong: string | null = null;
let xetCho: number | null = null;
const nghe = new Set<() => void>();
const dat = (v: TrangThaiDay) => { trangThai = v; nghe.forEach((f) => f()); };

const coHoTro = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
/* iPhone / iPad chỉ có đẩy khi mở PISA từ Màn hình chính (Safari thường không có PushManager). iPad mới tự xưng Mac. */
const laIos = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const docMay = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const ghiMay = (k: string, v: string | null) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* chế độ riêng tư */ } };

const dangKyHienCo = () => navigator.serviceWorker.getRegistration('/').then((r) => r?.pushManager.getSubscription() ?? null).catch(() => null);

async function guiDangKy(dk: PushSubscription, uid: number) {
  await api.post('/push/dang-ky', dk.toJSON());
  ghiMay(KHOA_UID, String(uid));
}

async function xet(uid: number) {
  const k = await cachedGet<{ khoa: string | null }>('/push/khoa').catch(() => ({ khoa: null }));
  khoaCong = k.khoa;
  if (!khoaCong) return dat('an');
  if (!coHoTro()) return dat(laIos() ? 'ios' : 'an');
  if (Notification.permission === 'denied') return dat('chan');
  const dk = Notification.permission === 'granted' ? await dangKyHienCo() : null;
  if (!dk) return dat('chua');
  if (docMay(KHOA_UID) !== String(uid)) {
    try { await guiDangKy(dk, uid); } catch { return dat('chua'); }
  }
  dat('bat');
}

/** Trạng thái đẩy của trình duyệt này; xét một lần cho mỗi người đăng nhập (1 GET khoá, đã nhớ theo tài khoản). */
export function useDayTin(uid: number | undefined): TrangThaiDay {
  const v = useSyncExternalStore((f) => { nghe.add(f); return () => { nghe.delete(f); }; }, () => trangThai);
  useEffect(() => {
    if (!uid || xetCho === uid) return;
    xetCho = uid;
    void xet(uid);
  }, [uid]);
  return v;
}

const khoaByte = (s: string) => {
  const b = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (s.length % 4)) % 4));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
};

/** Gọi NGAY trong cú bấm (Safari đòi xin quyền từ thao tác người dùng). Trả trạng thái sau lần bật (`chua` = người dùng đóng hộp xin quyền). */
export async function batDay(uid: number): Promise<TrangThaiDay> {
  if (!khoaCong || !coHoTro()) return trangThai;
  const xin = Notification.requestPermission();
  dat('dang');
  try {
    const q = await xin;
    if (q !== 'granted') { dat(q === 'denied' ? 'chan' : 'chua'); return trangThai; }
    await navigator.serviceWorker.register('/sw.js');
    const r = await navigator.serviceWorker.ready;
    const dk = (await r.pushManager.getSubscription()) ?? await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: khoaByte(khoaCong) });
    await guiDangKy(dk, uid);
    dat('bat');
  } catch {
    dat('loi');
  }
  return trangThai;
}

/**
 * Tắt ở trình duyệt này. Bỏ đăng ký tại máy là đủ chặn tin; báo máy chủ xoá dòng (lỗi mạng thì lần gửi sau máy chủ tự xoá khi dịch vụ đẩy trả 410).
 * N205 A08: bỏ tại máy lỗi → trả false, giữ "đang bật" + dấu người đăng ký (máy vẫn nhận tin — nơi gọi báo "chưa tắt được").
 */
export async function tatDay(): Promise<boolean> {
  if (!(await boDangKyMay(await dangKyHienCo(), (endpoint) => api.post('/push/huy', { endpoint })))) return false;
  ghiMay(KHOA_UID, null);
  dat('chua');
  return true;
}

/** Đăng xuất: máy dùng chung không được nhận tiếp chuông của người vừa ra. Chỉ bỏ tại máy — không thêm request. */
export async function boDayKhiDangXuat(): Promise<void> {
  if (!coHoTro()) return;
  const dk = await dangKyHienCo();
  await dk?.unsubscribe().catch(() => false);
  ghiMay(KHOA_UID, null);
  xetCho = null;
  dat('an');
}

export const daAnGoiY = () => docMay(KHOA_AN_GOI_Y) === '1';
export const anGoiY = () => ghiMay(KHOA_AN_GOI_Y, '1');
