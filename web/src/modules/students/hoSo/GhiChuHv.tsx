import { useEffect, useRef, useState, type KeyboardEvent, type RefObject } from 'react';
import { api } from '../../../lib/api.ts';
import { lamMoiSuaHoSo } from '../../../lib/lamMoiSauLuu.ts';
import { IconGap } from '../../../ui/BieuTuong.tsx';
import { HopNeo } from '../../../ui/HopNeo.tsx';
import { useChanRoiNhap } from '../../../ui/chanRoiNhap.tsx';
import { t } from '@shared/i18n/index.ts';
import { useVuaLuu } from '../TienDoTrenLop.tsx';
import { LOP_NUT_DAU } from './NutLienHe.tsx';

const cungHoSo = (tu: { pathname: string }, toi: { pathname: string }) => tu.pathname === toi.pathname;

/**
 * NÚT GHI CHÚ ở đầu hồ sơ (N412, mockup v66): lộ trình TVV đã tư vấn, thường rất dài. Chỉ TVV và Lead TVV của HV có nút (`viewer.ghiChu`, máy chủ quyết).
 * Hộp mở ra là ô gõ được ngay, đọc và sửa cùng một ô. Lưu xong hộp vẫn mở. Chữ chưa lưu thì bấm ra ngoài hay Esc không đóng. `phai`: khối có mép phải để canh hộp.
 */
export function GhiChuHv({ studentId, note, phai }: { studentId: number; note: string | null; phai: RefObject<HTMLElement | null> }) {
  const duong = `/students/${studentId}`;
  const { xong, bao } = useVuaLuu(duong, () => lamMoiSuaHoSo({ id: studentId }, ['note'], false));
  /* Chữ vừa ghi, dùng ngay trong lúc hồ sơ tải lại. */
  const [tam, setTam] = useState<string | null | undefined>(undefined);
  useEffect(() => setTam(undefined), [note]);
  const nay = (tam === undefined ? note : tam) ?? '';
  const [mo, setMo] = useState(false);
  const [goc, setGoc] = useState(''), [chu, setChu] = useState('');   // goc = chữ đang lưu lúc mở (hoặc lần lưu gần nhất)
  const [loi, setLoi] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const nut = useRef<HTMLButtonElement>(null), o = useRef<HTMLTextAreaElement>(null), dang = useRef(false);
  /* Mở ra là gõ được ngay, đọc từ dòng đầu. */
  useEffect(() => { if (mo) { o.current?.focus({ preventScroll: true }); o.current?.setSelectionRange(0, 0); o.current?.scrollTo(0, 0); } }, [mo]);
  const daSua = mo && chu.trim() !== goc.trim();
  useChanRoiNhap(daSua, t('Thay đổi hồ sơ chưa lưu — rời đi sẽ mất.'), cungHoSo);
  const moRa = () => { setGoc(nay); setChu(nay); setLoi(null); setMo(true); };
  const dong = () => { if (!dang.current) setMo(false); };
  const dongNeuDuoc = () => { if (!daSua) dong(); };
  /* Đợt 61 ý 84: `cu` = chữ lúc mở; người khác vừa sửa thì 409, chữ đang gõ còn, Lưu lần nữa (so với chữ của họ) là thay. */
  const ghi = async (v: string, cu: string) => {
    try { await api.patch(duong, { note: v || null, cu: { note: cu } }); }
    catch (e: any) { if (e?.status === 409 && e.details?.truong === 'note') setGoc(e.details.hien ?? ''); throw e; }
    setTam(v || null); setGoc(v);
  };
  const luu = async () => {
    if (dang.current) return;
    if (!daSua) { dong(); return; }
    const truoc = goc, moi = chu.trim();
    dang.current = true; setBusy(true); setLoi(null);
    try {
      await ghi(moi, truoc);
      xong({ id: null, chu: t('Đã lưu'), hoanTac: async () => { await ghi(truoc, moi); setChu((x) => (x.trim() === moi ? truoc : x)); } });
    } catch (e: any) { setLoi(e?.message ?? t('Không lưu được')); } finally { dang.current = false; setBusy(false); }
  };
  const phim = (e: KeyboardEvent) => {
    if (!e.nativeEvent.isComposing && e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); void luu(); }
  };
  return <>
    <button ref={nut} type="button" className={LOP_NUT_DAU} aria-haspopup="dialog" aria-expanded={mo} onClick={() => (mo ? dongNeuDuoc() : moRa())}>
      {nay.trim() ? <>{t('Ghi chú')} <IconGap mo={mo} /></> : t('+ Ghi chú')}
    </button>
    {mo && <HopNeo neo={nut} phai={phai} nhan={t('Ghi chú')} rong={720} onNgoai={dongNeuDuoc} lop="hs-ghi-chu">
      <div onKeyDown={phim}>
        <textarea ref={o} className="field w-full" rows={12} aria-label={t('Ghi chú')} value={chu} readOnly={busy} onChange={(e) => setChu(e.target.value)} />
        {loi && <p className="m-0 mt-2 text-[13px] text-bad" role="alert">{loi}</p>}
        <div className="chan">
          {!daSua && bao}
          <button type="button" className="btn" disabled={busy} onClick={dong}>{daSua ? t('Huỷ thay đổi') : t('Đóng')}</button>
          {(daSua || !bao) && <button type="button" className="btn btn-primary" aria-busy={busy} onClick={() => void luu()}>{busy ? t('Đang lưu…') : t('Lưu')}</button>}
        </div>
      </div>
    </HopNeo>}
  </>;
}
