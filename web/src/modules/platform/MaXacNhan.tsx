/** Đợt 15 (N361, khung v59 `dk` · `qmk`): các mảnh dùng chung của đăng nhập, đăng ký, quên mật khẩu — dòng ô nhập, ô mật khẩu, bước nhập mã 6 số. */
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { ApiError } from '../../lib/api.ts';
import { t } from '@shared/i18n/index.ts';

/**
 * Câu lỗi đọc được khi bấm Đăng nhập / Nhận mã. Lỗi mạng, ≥ 500, hoặc câu trả về là HTML ở bất kỳ mã nào (trang lỗi/404 của
 * Netlify — không in ra) → một câu chung; câu máy chủ có chủ ý ("Có lỗi · mã …" của AN-3, "Chưa gửi được thư…") thì giữ.
 */
export function cauLoiDeDoc(x: unknown): string {
  if (x instanceof ApiError && !/^\s*</.test(x.message) && (x.status < 500 || x.details?.ma || x.details?.code)) return x.message;
  return t('Chưa kết nối được hệ thống dữ liệu. Thử lại sau ít phút.');
}

export const maLoi = (x: unknown): string | undefined => (x instanceof ApiError ? x.details?.code : undefined);

/** Xin mã. Vừa gửi chưa đủ 60 giây thì mã cũ vẫn dùng được: sang bước nhập mã với số giây còn lại, không báo lỗi. */
export async function xinMa(goi: () => Promise<{ choGiay: number }>): Promise<number> {
  try { return (await goi()).choGiay; } catch (x) {
    if (maLoi(x) === 'CHO_GUI_LAI') return Number((x as ApiError).details.choGiay);
    throw x;
  }
}

/** Nhãn + ô + gợi ý / lỗi. `Field` bọc `<label>` nên không đặt được nút (Quên mật khẩu?, hiện mật khẩu, link trong câu lỗi) — dòng này nối nhãn bằng `htmlFor`. */
export function DongO({ nhan, phai, goi, loi, children }: {
  nhan: string; phai?: ReactNode; goi?: string; loi?: ReactNode; children: (id: string, sai: { 'aria-invalid'?: true; 'aria-describedby'?: string }) => ReactNode;
}) {
  const id = useId();
  return (
    <div className="min-w-0">
      <div className="flex items-baseline justify-between gap-3"><label className="label" htmlFor={id}>{nhan}</label>{phai}</div>
      {children(id, loi ? { 'aria-invalid': true, 'aria-describedby': `${id}-loi` } : {})}
      {goi && !loi && <span className="mt-1 block text-[13px] leading-5 text-faint">{goi}</span>}
      {loi && <p id={`${id}-loi`} role="alert" className="m-0 mt-1 text-[13px] leading-5 text-late">{loi}</p>}
    </div>
  );
}

export function OMatKhau({ nhan, value, onChange, moi, phai, tuFocus }: {
  nhan: string; value: string; onChange: (v: string) => void; /** Đặt mật khẩu (không phải nhập mật khẩu đang có). */ moi?: boolean; phai?: ReactNode; tuFocus?: boolean;
}) {
  const [hien, setHien] = useState(false);
  return (
    <DongO nhan={nhan} phai={phai} goi={moi ? t('Ít nhất 6 ký tự') : undefined}>
      {(id) => (
        <div className="relative">
          <input id={id} className="field w-full pr-11 [&::-ms-reveal]:hidden" type={hien ? 'text' : 'password'} autoComplete={moi ? 'new-password' : 'current-password'}
            autoFocus={tuFocus} autoCapitalize="none" spellCheck={false} value={value} onChange={(e) => onChange(e.target.value)} />
          <button type="button" aria-label={hien ? t('Ẩn mật khẩu') : t('Hiện mật khẩu')} title={hien ? t('Ẩn mật khẩu') : t('Hiện mật khẩu')} onClick={() => setHien(!hien)}
            className="bam absolute right-0.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-dim">
            <svg aria-hidden width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
              <path d="M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8Z" /><circle cx="8" cy="8" r="2" />{hien && <path d="M2.5 13.5l11-11" />}
            </svg>
          </button>
        </div>
      )}
    </DongO>
  );
}

const phutGiay = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

/**
 * NHẬP MÃ 6 SỐ. Một ô nhập thật (trong suốt) nằm trên sáu khung chỉ để nhìn: dán, xoá lùi, tự điền mã của máy đều là của trình duyệt.
 * Đủ 6 số là gửi. Sai thì số vẫn ở đó: xoá lùi để sửa, hoặc gõ / dán tiếp là mã mới.
 */
export function BuocMa({ email, choGiay, hetHan: hetHanDau = false, onDoi, onGuiLai, onDu, chan }: {
  email: string; choGiay: number; hetHan?: boolean; onDoi: () => void; onGuiLai: () => Promise<number>; onDu: (ma: string) => Promise<void>; chan?: ReactNode;
}) {
  const [ma, setMa] = useState('');
  const [loi, setLoi] = useState<string | null>(hetHanDau ? t('Mã đã hết hạn') : null);
  const [hetHan, setHetHan] = useState(hetHanDau);
  const [dang, setDang] = useState(false);
  const [thuLai, setThuLai] = useState(false);
  const [den, setDen] = useState(() => Date.now() + choGiay * 1000);
  const [con, setCon] = useState(choGiay);
  const o = useRef<HTMLInputElement>(null);
  const khoa = useRef(false);   // chặn gửi hai lần trong cùng một nhịp vẽ

  useEffect(() => { if (!hetHan) o.current?.focus(); }, [hetHan]);
  useEffect(() => {
    const dem = () => setCon(Math.max(0, Math.ceil((den - Date.now()) / 1000)));
    dem();
    const h = setInterval(dem, 500);
    return () => clearInterval(h);
  }, [den]);

  const chay = async (viec: () => Promise<void>, laGuiMa = false) => {
    if (khoa.current) return;
    khoa.current = true; setDang(true); setLoi(null); setThuLai(false);
    try { await viec(); } catch (x) {
      setLoi(cauLoiDeDoc(x));
      if (maLoi(x) === 'MA_HET_HAN') setHetHan(true);
      setThuLai(laGuiMa && x instanceof ApiError && (x.status === 0 || x.status >= 500));   // mất mạng lúc đủ 6 số: không bắt gõ lại số cuối
    } finally { khoa.current = false; setDang(false); }
  };
  const nhan = (so: string) => {
    if (khoa.current) return;
    setMa(so); setLoi(null);
    if (so.length === 6) void chay(() => onDu(so), true);
  };
  const guiLai = () => void chay(async () => {
    const cho = await onGuiLai();
    setDen(Date.now() + cho * 1000); setMa(''); setHetHan(false); o.current?.focus();
  });

  const khung = hetHan ? 'border-[color:var(--line)] text-faint' : loi ? 'border-late' : 'border-[color:var(--o-nhap-vien)]';
  return (
    <>
      <div>
        <h2 className="m-0 text-base font-semibold text-[color:var(--text)]">{t('Nhập mã')}</h2>
        <p className="m-0 flex flex-wrap items-center gap-x-2 text-[13px] leading-5 text-dim">
          <span className="min-w-0 [overflow-wrap:anywhere]">{t('Đã gửi tới {email}', { email })}</span>
          <button type="button" className="link-nho" onClick={onDoi}>{t('Đổi')}</button>
        </p>
      </div>
      <div className="relative grid grid-cols-6 gap-2">
        <input ref={o} className="peer absolute inset-0 h-full w-full cursor-text opacity-0" aria-label={t('Mã 6 số')} inputMode="numeric" autoComplete="one-time-code"
          value={ma} readOnly={dang} disabled={hetHan} aria-invalid={loi ? true : undefined}
          onChange={(e) => { const so = e.target.value.replace(/\D/g, ''); nhan(so.length > 6 ? so.slice(ma.length === 6 ? 6 : 0).slice(0, 6) : so); }}
          onPaste={(e) => { const so = e.clipboardData.getData('text').replace(/\D/g, ''); if (so.length >= 6) { e.preventDefault(); nhan(so.slice(0, 6)); } }}
          onSelect={(e) => { const i = e.currentTarget; if (i.selectionStart === i.selectionEnd && i.selectionStart !== i.value.length) i.setSelectionRange(i.value.length, i.value.length); }} />
        {[0, 1, 2, 3, 4, 5].map((k) => (
          <span key={k} aria-hidden className={`grid h-14 place-items-center rounded-lg border bg-[color:var(--o-nhap-nen)] text-2xl font-semibold tabular-nums ${khung} ${
            k === Math.min(ma.length, 5) ? 'peer-focus:outline peer-focus:outline-2 peer-focus:outline-offset-1 peer-focus:outline-[color:var(--accent)]' : ''}`}>{ma[k] ?? ''}</span>
        ))}
      </div>
      <p role="status" aria-live="polite" className={`m-0 text-[13px] leading-5 ${loi ? 'text-late' : 'text-dim'} ${loi || dang ? '' : 'sr-only'}`}>
        {loi ?? (dang ? t('Đang kiểm tra…') : '')}{thuLai && <> <button type="button" className="link-nho" onClick={() => nhan(ma)}>{t('Thử lại')}</button></>}
      </p>
      {hetHan ? (
        <button type="button" className="btn btn-primary w-full justify-center tabular-nums" disabled={dang || con > 0} onClick={guiLai}>
          {con > 0 ? t('Gửi lại sau {gio}', { gio: phutGiay(con) }) : t('Gửi lại mã')}
        </button>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3 text-[13px] leading-5 tabular-nums text-dim">
          {con > 0 ? <span>{t('Gửi lại sau {gio}', { gio: phutGiay(con) })}</span> : <button type="button" className="link-nho" disabled={dang} onClick={guiLai}>{t('Gửi lại mã')}</button>}
          <span>{t('Xem cả mục Thư rác')}</span>
        </div>
      )}
      {chan}
    </>
  );
}
