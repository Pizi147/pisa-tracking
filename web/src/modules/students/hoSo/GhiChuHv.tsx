import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { api } from '../../../lib/api.ts';
import { lamMoiSuaHoSo } from '../../../lib/lamMoiSauLuu.ts';
import { useChanRoiNhap } from '../../../ui/chanRoiNhap.tsx';
import { t } from '@shared/i18n/index.ts';
import { useVuaLuu } from '../TienDoTrenLop.tsx';

const cungHoSo = (tu: { pathname: string }, toi: { pathname: string }) => tu.pathname === toi.pathname;

/**
 * GHI CHÚ của HV ở đầu hồ sơ (N407 ⑤): có chữ thì một dòng, không có thì không vẽ gì (thêm mới ở hộp Sửa thông tin). `suaDuoc` = đúng quyền ô Ghi chú của hộp đó:
 * bấm vào dòng là sửa. Người khác chỉ đọc; chữ dài bị rút gọn thì bấm để xem đủ.
 */
export function GhiChuHv({ studentId, note, suaDuoc }: { studentId: number; note: string | null; suaDuoc: boolean }) {
  const duong = `/students/${studentId}`;
  const { xong, bao } = useVuaLuu(duong, () => lamMoiSuaHoSo({ id: studentId }, ['note'], false));
  /* Chữ vừa ghi, hiện ngay trong lúc hồ sơ tải lại (không để "Đã lưu" đứng cạnh chữ cũ). */
  const [tam, setTam] = useState<string | null | undefined>(undefined);
  useEffect(() => setTam(undefined), [note]);
  const nay = tam === undefined ? note : tam;
  const [chu, setChu] = useState<string | null>(null);   // null = đang đọc
  const [mo, setMo] = useState(false), [tran, setTran] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const o = useRef<HTMLTextAreaElement>(null), doc = useRef<HTMLSpanElement>(null), dong1 = useRef<HTMLButtonElement>(null), dang = useRef(false), vuaDong = useRef(false);
  const cu = nay?.trim() ?? '';
  const dangSua = chu !== null, daSua = dangSua && chu.trim() !== cu;
  useChanRoiNhap(daSua, t('Thay đổi hồ sơ chưa lưu — rời đi sẽ mất.'), cungHoSo);
  useEffect(() => {
    if (dangSua) { const x = o.current; x?.focus(); x?.setSelectionRange(x.value.length, x.value.length); }
    else if (vuaDong.current) { vuaDong.current = false; dong1.current?.focus({ preventScroll: true }); }
  }, [dangSua]);
  /* Người chỉ đọc: chỉ thành nút khi chữ thật sự bị rút gọn. */
  useEffect(() => {
    const x = doc.current;
    if (!x || mo) return undefined;
    const do_ = () => setTran(x.scrollWidth > x.clientWidth || cu.includes('\n'));
    do_();
    const theoDoi = new ResizeObserver(do_);
    theoDoi.observe(x);
    return () => theoDoi.disconnect();
  }, [cu, mo, dangSua]);
  if (!cu && !dangSua) return bao ? <div className="hs-ghi-chu">{bao}</div> : null;
  const dong = () => { vuaDong.current = true; setChu(null); setLoi(null); };
  const ghi = async (v: string | null) => { await api.patch(duong, { note: v }); setTam(v); };
  const luu = async () => {
    if (dang.current) return;
    if (!daSua) { dong(); return; }
    dang.current = true; setBusy(true); setLoi(null);
    try {
      await ghi(chu!.trim() || null);
      xong({ id: null, chu: t('Đã lưu'), hoanTac: () => ghi(nay) });
      dong();
    } catch (e: any) { setLoi(e?.message ?? t('Không lưu được')); } finally { dang.current = false; setBusy(false); }
  };
  const phim = (e: KeyboardEvent) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === 'Escape' && !busy && !daSua) { e.preventDefault(); dong(); }
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); void luu(); }
  };
  const chuDoc = <span ref={doc} className={mo ? 'chu mo-het' : 'chu'}>{cu}</span>;
  return (
    <div className="hs-ghi-chu">
      <u>{t('Ghi chú')}</u>
      {dangSua ? (
        <div className="o-mo grid min-w-0 flex-1 gap-2" onKeyDown={phim}>
          <textarea ref={o} className="field w-full" aria-label={t('Ghi chú')} value={chu} disabled={busy} onChange={(e) => setChu(e.target.value)} />
          {loi && <p className="m-0 text-[13px] text-bad" role="alert">{loi}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" className="btn" disabled={busy} onClick={dong}>{daSua ? t('Huỷ thay đổi') : t('Đóng')}</button>
            <button type="button" className="btn btn-primary" aria-busy={busy} onClick={() => void luu()}>{busy ? t('Đang lưu…') : t('Lưu')}</button>
          </div>
        </div>
      ) : suaDuoc ? <button ref={dong1} type="button" className="bam" title={t('Sửa')} onClick={() => setChu(nay ?? '')}>{chuDoc}</button>
        : tran || mo ? <button type="button" className="bam" aria-expanded={mo} onClick={() => setMo(!mo)}>{chuDoc}</button> : chuDoc}
      {!dangSua && bao}
    </div>
  );
}
