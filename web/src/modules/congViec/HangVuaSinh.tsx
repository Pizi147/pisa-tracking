import { useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { MoCaseTaiCho } from './KhoiCasePa.tsx';
import { bacDu, gopViecSinh, khoaViecSinh, type ViecSinh } from '@shared/domain/index.ts';
import { dich, dichDu, t } from '@shared/i18n/index.ts';
import { useToast } from '../../ui/Toast.tsx';
import { MoViecBuoc } from '../yThuc/moViecBuoc.ts';
import { laDongCua } from '../yThuc/viecCuaBuoc.ts';
import { datVuaSinh, khungDangMo, moViecSinh, mucVuaSinh, nhanCho, useMucVuaSinh, type MucVuaSinh } from './khoVuaSinh.ts';

export const cuaMuc = (m: MucVuaSinh | null, khoa: string) => !!m?.ds.some((v) => laDongCua(khoa, v));
/** Chữ người giữ của máy chủ khi HV chưa có TVV: không phải tên người, không ghi "Đã giao cho". */
const coNguoi = (v: ViecSinh) => !!v.nguoi && v.nguoi !== 'Chưa có TVV' && v.nguoi !== 'TVV đã nghỉ';

/**
 * Hàng đầu khung (khung v75 `.c-vg`): "✓ Đã giao cho {tên}" · Hoàn tác, nhiều việc thì lưới các việc. `dang` = khoá dòng của khung đang mở; trống = khung đang đứng không phải việc
 * vừa sinh (lần vừa xử lý, việc chính SOS): một việc cũng có ô để bấm mở. N409: cùng tên việc của nhiều HV đứng một ô "n HV", bấm ra từng HV.
 */
export function HangVuaSinh({ m, dang = null, onHet }: { m: MucVuaSinh; dang?: string | null; /** Hoàn tác xong. */ onHet?: () => void }) {
  const moTai = useContext(MoViecBuoc), moCase = useContext(MoCaseTaiCho), toast = useToast();
  const nhom = gopViecSinh(m.ds), nay = dang ? m.ds.find((v) => laDongCua(dang, v)) ?? null : null;
  const [moNhom, setMoNhom] = useState<string | null>(() => (nay ? nhom.find((g) => g.ds.includes(nay))?.ten ?? null : null));
  const [ban, setBan] = useState(false);
  const [het, setHet] = useState(false);
  useEffect(() => {
    setHet(false);
    if (!m.het) return undefined;
    const h = setTimeout(() => setHet(true), Math.max(0, m.het - Date.now()));
    return () => clearTimeout(h);
  }, [m.het]);
  const nhieu = m.ds.length > 1, n = m.so || (nhieu ? m.ds.length : 0), v0 = m.ds.length ? m.ds[0] : null;
  const moViec = (v: ViecSinh) => {
    if (v === nay) return;
    if (v.loai === 'case' && !dang && moCase) { moCase(v.id); return; }   // Kỹ năng của tuyến đang đứng: Case mở ngay trong khung SOS, như bấm ở Tuyến
    moViecSinh(m, v, moTai, (chu) => toast.push('error', chu));
  };
  const hoan = async () => {
    setBan(true);
    try { if (await m.hoan!() !== false) (onHet ?? m.onHet)?.(); } finally { setBan(false); }
  };
  const o = (k: string, ten: string, phu: string, chon: boolean, bam: () => void) => (
    <button key={k} type="button" aria-current={chon || undefined} title={ten} onClick={bam}><b>{ten}</b><span>{phu}</span></button>);
  const ten = (v: ViecSinh) => dich(bacDu(v.ten)), ai = (v: ViecSinh) => (v.laToi ? t('Bạn') : v.nguoi ? dichDu(v.nguoi) : '–');
  const nhieuHv = new Set(m.ds.map((v) => v.em?.id)).size > 1;
  const tung = nhom.length === 1 ? nhom[0] : nhom.find((g) => g.ten === moNhom && g.ds.length > 1);
  const luoi = (ds: ReactNode[], nhan: string) => <div className="c-vg-ds" role="group" aria-label={nhan} data-n={ds.length}>{ds}</div>;
  /* Vừa lưu ở giữa khung dài (Thu hồi, Đổi bước): đưa hàng này vào tầm nhìn. Bước mới do tải lại (không có Hoàn tác) thì không giật khung. */
  const goc = useRef<HTMLDivElement>(null);
  useEffect(() => { if (m.hoan) goc.current?.scrollIntoView({ block: 'nearest' }); }, [m.hoan]);
  return <div ref={goc} className="c-vg-khoi">
    <div className="c-vg" role="status">
      <b>✓ {!v0 ? m.chu : m.xong ?? (n ? t('Đã giao {n} việc', { n }) : !coNguoi(v0) ? t('Đã tạo việc') : t('Đã giao cho {ten}', { ten: v0.laToi ? t('bạn') : v0.nguoi! }))}</b>
      {v0 && !m.xong && !n && !coNguoi(v0) && v0.nguoi && <span>{dichDu(v0.nguoi)}</span>}
      {m.them && <span>{m.them}</span>}
      {m.hoan && !het && <button type="button" className="link-nho" disabled={ban} onClick={() => void hoan()}>{t('Hoàn tác')}</button>}
    </div>
    {nhom.length > 1 && luoi(nhom.map((g) => (g.ds.length > 1
      ? o(khoaViecSinh(g.ds[0]), ten(g.ds[0]), t('{n} HV', { n: g.ds.length }), g.ten === moNhom, () => setMoNhom(g.ten === moNhom ? null : g.ten))
      : o(khoaViecSinh(g.ds[0]), ten(g.ds[0]), [ai(g.ds[0]), nhieuHv && g.ds[0].em?.ten].filter(Boolean).join(' · '), g.ds[0] === nay, () => moViec(g.ds[0])))), t('Việc vừa giao'))}
    {tung && (tung.ds.length > 1 ? luoi(tung.ds.map((v) => o(khoaViecSinh(v), v.em?.ten ?? ten(v), ai(v), v === nay, () => moViec(v))), ten(tung.ds[0]))
      : !nay && v0 && luoi([o('mot', ten(v0), ai(v0), false, () => moViec(v0))], t('Việc vừa giao')))}
  </div>;
}

/** Khung việc `khoa` đang mở có thuộc mục vừa sinh không. Mục mở trong khung sẵn có thì hết khi khung cuối của nó đóng (chỗ mở chung tự xoá). */
let soKhung = 0;
export function useVuaSinhCua(khoa: string): MucVuaSinh | null {
  const m = useMucVuaSinh(), co = cuaMuc(m, khoa);
  useLayoutEffect(() => nhanCho((c) => cuaMuc(c, khoa)), [khoa]);
  useEffect(() => { khungDangMo.push(khoa); return () => { khungDangMo.splice(khungDangMo.lastIndexOf(khoa), 1); }; }, [khoa]);
  useEffect(() => {
    if (!co) return undefined;
    soKhung++;
    return () => { soKhung--; const cu = mucVuaSinh(); setTimeout(() => { if (!soKhung && cu && !cu.w && mucVuaSinh() === cu) datVuaSinh(null); }, 0); };
  }, [co]);
  return co ? m : null;
}
