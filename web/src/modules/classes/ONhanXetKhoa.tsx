import { useRef, useState } from 'react';
import { ApiError } from '../../lib/api.ts';
import { t } from '@shared/i18n/index.ts';
import { luuToiKhiHet, nhanXetKhac } from './dongKetQua.ts';

/**
 * Đợt 57a: ô Nhận xét GVCN ở một dòng Kết quả đầu ra. Rời ô là lưu, "✓ Đã lưu · Hoàn tác" ngay dưới ô, ô vẫn sửa tiếp được.
 * Chữ đang gõ do trang giữ (`chu`, `onChu`): lỗi mạng hay lọc dòng đều không mất, rời trang thì hỏi. Có người vừa lưu trước → hiện bản của họ, GVCN tự chọn.
 */
export function ONhanXetKhoa({ nhan, daLuu, chu, onChu, luu, taiLai }: {
  nhan: string; daLuu: string | null; chu: string | undefined; onChu: (v: string | undefined) => void;
  /** `luc` = mốc của bản người khác vừa lưu (bấm "Lưu đè"). */ luu: (v: string, luc?: string | null) => Promise<void>; taiLai: () => void;
}) {
  const [tt, setTt] = useState<'' | 'dang' | 'da' | 'lui' | 'loi'>('');
  const [loi, setLoi] = useState('');
  const [khac, setKhac] = useState<{ luc: string | null } | null>(null);
  const trongO = chu ?? daLuu ?? '';
  const moi = useRef(trongO);
  moi.current = trongO;
  const truoc = useRef('');
  const dang = useRef(false);

  const chay = async (viec: () => Promise<unknown>, xong: 'da' | 'lui') => {
    if (dang.current) return;
    dang.current = true; setTt('dang');
    try { await viec(); setKhac(null); setTt(xong); }
    catch (e: any) {
      if (e instanceof ApiError && e.status === 409) { setKhac({ luc: e.details?.luc ?? null }); taiLai(); }
      setLoi(e?.message ?? t('Không lưu được')); setTt('loi');
    } finally { dang.current = false; }
  };
  const gui = (de?: string | null) => {
    if (khac && de === undefined) return;   // chờ chọn "Lưu đè" / "Lấy bản mới"
    if (!nhanXetKhac(daLuu, moi.current)) { if (tt === 'loi') { setKhac(null); setTt(''); } return; }
    const cu = daLuu ?? '';
    let luc = de;
    void chay(async () => { await luuToiKhiHet(() => moi.current, (v) => { const l = luc; luc = undefined; return luu(v, l); }); truoc.current = cu; }, 'da');
  };
  return (
    <span className="grid min-w-0 gap-1">
      <textarea className={`field kqt-nx ${tt === 'loi' ? 'border-late' : ''}`} rows={1} maxLength={2000} placeholder={t('Nhận xét')} aria-label={nhan} value={trongO}
        onChange={(e) => { moi.current = e.target.value; onChu(e.target.value); if (!khac && tt !== 'dang') setTt(''); }} onBlur={() => gui()} />
      <span aria-live="polite" className="kqt-luu empty:hidden">
        {tt === 'dang' ? <span className="tt-luu dang">{t('Đang lưu…')}</span>
          : tt === 'da' ? <><span className="tt-luu da">✓ {t('Đã lưu')}</span><button type="button" className="link-nho" onClick={() => void chay(() => luu(truoc.current), 'lui')}>{t('Hoàn tác')}</button></>
          : tt === 'lui' ? <span className="tt-luu da">✓ {t('Đã hoàn tác')}</span>
          : khac ? (
            <>
              <span className="tt-luu loi">⚠ {t('Có người vừa sửa nhận xét này')}</span>
              {daLuu && <span className="w-full whitespace-pre-line break-words">{daLuu}</span>}
              <button type="button" className="link-nho" onClick={() => gui(khac.luc)}>{t('Lưu đè')}</button>
              <button type="button" className="link-nho" onClick={() => { onChu(undefined); setKhac(null); setTt(''); }}>{t('Lấy bản mới')}</button>
            </>
          )
          : tt === 'loi' ? <><span className="tt-luu loi">⚠ {loi}</span><button type="button" className="link-nho" onClick={() => gui()}>{t('Thử lại')}</button></> : null}
      </span>
    </span>
  );
}
