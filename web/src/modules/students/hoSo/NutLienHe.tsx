import { useRef, useState, type ReactNode } from 'react';
import { HIEN_PH, bacDu, chuPhuHuynh, ngay, ngayNgan, type LienHe } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { IconGap } from '../../../ui/BieuTuong.tsx';
import { HopNeo } from '../../../ui/HopNeo.tsx';
import { useToast } from '../../../ui/Toast.tsx';
import type { BaoPhLan, YThucHocVien } from '../../yThuc/kieu.ts';

/** Nút chữ ở cuối dòng thông tin đầu hồ sơ (Ghi chú, Liên hệ). */
export const LOP_NUT_DAU = 'inline-flex min-h-[28px] appearance-none items-center gap-1 rounded border-0 bg-transparent p-0 font-medium text-[color:var(--accent)] hover:underline';

export type BaoGanNhat = { ngay: string; viec: string; ketQua: string | null };

/** Lần báo PH thành công mới nhất, đọc từ `/y-thuc` đã nạp: lần xử lý (báo, báo lại) và tình hình GV báo TVV. */
export function baoPhGanNhat(yt: Pick<YThucHocVien, 'dongThoiGian' | 'tinhHinh'>): BaoGanNhat | null {
  const ds: BaoGanNhat[] = [];
  const them = (b: Pick<BaoPhLan, 'lan'> | null | undefined, viec: string) => { if (b?.lan?.ketQua === 'da_bao') ds.push({ ngay: b.lan.ngay, viec, ketQua: b.lan.noiDung }); };
  for (const x of yt.dongThoiGian) if (x.loai === 'xu-ly') { const viec = `${t('Vi phạm')}, ${bacDu(dich(x.nhan))}`; them(x.baoPh, viec); them(x.baoLai, viec); }
  for (const x of yt.tinhHinh) them(x.baoPh, t('Tình hình học tập'));
  return ds.sort((a, b) => b.ngay.localeCompare(a.ngay))[0] ?? null;
}

/**
 * NÚT LIÊN HỆ ở dòng thông tin đầu hồ sơ (N354, mockup v57 `.lien`): mọi vai, chỉ đọc. HV và số điện thoại (bấm để chép), lần trao đổi với PH gần nhất, email, ngày sinh.
 * `bao`: undefined = người xem không có tab Ý thức, ẩn hàng; null = chưa báo lần nào. `onSua` = mở Sửa thông tin (người có quyền).
 */
export function NutLienHe({ l, ten, email, dob, bao, onSua }: { l: LienHe | null | undefined; ten: string; email?: string | null; dob?: string | null; bao?: BaoGanNhat | null; onSua?: () => void }) {
  const [mo, setMo] = useState(false);
  const neo = useRef<HTMLButtonElement>(null);
  const toast = useToast();
  const chep = (so: string) => void navigator.clipboard.writeText(so).then(() => toast.push('ok', t('Đã chép {so}', { so })), () => toast.push('error', t('Không chép được — bôi đen rồi nhấn Ctrl + C')));
  const sdt = (so: string | null | undefined) => so && <button type="button" className="hs-tu shrink-0 tabular-nums" title={t('Bấm để chép')} onClick={() => chep(so)}>{so}</button>;
  const hang: [string, ReactNode][] = [
    [t('HV'), <><span>{ten}</span>{sdt(l?.phone)}</>],
    ...(HIEN_PH ? [[t('Phụ huynh'), <><span>{chuPhuHuynh(l) || t('chưa có')}</span>{sdt(l?.parentPhone)}</>] as [string, ReactNode]] : []),
    ...(bao !== undefined ? [[t('Trao đổi với PH'), bao ? <><b>{ngayNgan(bao.ngay)}</b><em>{bao.viec}{bao.ketQua && <><br />{t('Kết quả: {x}', { x: bao.ketQua })}</>}</em></> : <span className="text-dim">{t('Chưa có')}</span>] as [string, ReactNode]] : []),
    ...(email ? [['Email', <span className="break-all">{email}</span>] as [string, ReactNode]] : []),
    ...(dob ? [[t('Ngày sinh'), <span className="tabular-nums">{ngay(dob)}</span>] as [string, ReactNode]] : []),
  ];
  return <>
    <button ref={neo} type="button" className={LOP_NUT_DAU} aria-haspopup="dialog" aria-expanded={mo} onClick={() => setMo(!mo)}>{t('Liên hệ')}<IconGap mo={mo} className="h-3 w-3" /></button>
    {mo && <HopNeo neo={neo} nhan={t('Liên hệ')} rong={436} onNgoai={() => setMo(false)} lop="hs-lien">
      <dl>{hang.map(([n, g]) => <div key={n}><dt>{n}</dt><dd>{g}</dd></div>)}</dl>
      {onSua && <button type="button" className="btn hs-nut" onClick={() => { setMo(false); onSua(); }}>
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="m13.5 6.5 4 4" /></svg>{t('Sửa')}</button>}
    </HopNeo>}
  </>;
}
