import { useRef, useState, type FocusEvent, type KeyboardEvent, type ReactNode } from 'react';
import { chuTargetKck, docTargetKyThi, fmtBand, type KyThi } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { api } from '../../../lib/api.ts';
import { lamMoiSuaHoSo } from '../../../lib/lamMoiSauLuu.ts';
import { laBand } from '../StudentPlanPanel.tsx';

/**
 * BẤM VÀO TARGET LÀ SỬA (N585, N586, mockup `thiet-ke/v80/ho-so-hv.html`): ô số + ô Lý do (để trống vẫn lưu) ngay tại chỗ; Enter hoặc rời cả cụm là lưu,
 * Esc bỏ. Chỉ cho người `viewer.doiTarget`; người chỉ được đề xuất vẫn đi panel như cũ. Máy chủ `target-revision` kiểm quyền, KCK, trận đã thi.
 */
export type SuaTargetProps = { cycleId: number; studentId: number; target: number | null; kck: boolean; kyThi?: KyThi | null; onDaLuu: () => void };

export function useSuaTarget(p: SuaTargetProps | undefined) {
  const [mo, setMo] = useState(false);
  const [so, setSo] = useState('');
  const [lyDo, setLyDo] = useState('');
  const [loi, setLoi] = useState<string | null>(null);
  const [dao, setDao] = useState<number | null>(null);
  const [dang, setDang] = useState(false);
  const dangGui = useRef(false), dangMo = useRef(false), veNut = useRef(false);
  /* Đóng bằng bàn phím thì con trỏ về lại nút Target. */
  const nutRef = (el: HTMLButtonElement | null) => { if (el && veNut.current) { veNut.current = false; el.focus({ preventScroll: true }); } };

  const moO = () => {
    if (!p) return;
    dangMo.current = true; setSo(p.target == null ? '' : fmtBand(p.target)); setLyDo(''); setLoi(null); setDao(null); setMo(true);
  };
  const dong = (phim: boolean) => { dangMo.current = false; veNut.current = phim; setLoi(null); setMo(false); };
  const lamMoi = () => { lamMoiSuaHoSo({ id: p!.studentId }, [], true); p!.onDaLuu(); };

  const ghi = async (phim: boolean) => {
    if (!p || !dangMo.current || dangGui.current) return;
    const s = so.trim().replace(',', '.'), kt = p.kyThi, cu = p.target;
    const saiThang = () => setLoi(t('Số nguyên {min}–{max}', { min: kt!.min, max: kt!.max }));
    /* Số giữ nguyên mà đã gõ Lý do: giữ ô và nói ra, không đóng cho mất chữ (Esc thì bỏ). */
    const khongDoi = () => (lyDo.trim() ? setLoi(t('Chưa đổi Target')) : dong(phim));
    if (!s) return cu == null ? khongDoi() : kt ? saiThang() : setLoi(t('Ghi Target từ 0 đến 9'));
    let moi: number;
    if (kt) { const d = docTargetKyThi(kt, s); if ('loi' in d) return saiThang(); moi = d.so!; }
    else if (laBand(s)) moi = Number(s);
    else return setLoi(t('Từ 0 đến 9, bước 0.5'));
    if (moi === cu) return khongDoi();
    /* KCK là dấu riêng: đổi số thì gửi kèm dấu, không làm mất. */
    const gui = (x: number | null) => (!kt && p.kck ? chuTargetKck(x, true) : x);
    dangGui.current = true; setDang(true);
    try {
      const r = await api.post<{ dao?: number }>(`/cycles/${p.cycleId}/target-revision`, { newTarget: gui(moi), reason: lyDo.trim(), cu: { target: gui(cu) } });
      dong(phim); setDao(r?.dao ?? null); lamMoi();
    } catch (e: any) {
      setLoi(dich(String(e?.message ?? e))); p.onDaLuu();   // người khác vừa đổi (409): tải lại số mới, chữ đang gõ giữ nguyên
    } finally { dangGui.current = false; setDang(false); }
  };

  const hoanTac = async () => {
    if (!p || dao == null || dangGui.current) return;
    dangGui.current = true; setDang(true);
    try { await api.post(`/cycles/${p.cycleId}/target-revision/hoan-tac`, { dao }); setDao(null); setLoi(null); veNut.current = true; lamMoi(); }
    catch (e: any) { setLoi(dich(String(e?.message ?? e))); }
    finally { dangGui.current = false; setDang(false); }
  };

  const o: ReactNode = mo ? (
    <span className="hs-go-cum" onBlur={(e: FocusEvent) => { if (document.hasFocus() && !e.currentTarget.contains(e.relatedTarget as Node | null)) void ghi(false); }}
      onKeyDown={(e: KeyboardEvent) => {
        if (e.nativeEvent.isComposing) return;
        if (e.key === 'Enter') { e.preventDefault(); void ghi(true); }
        else if (e.key === 'Escape' && !dangGui.current) { e.preventDefault(); e.stopPropagation(); dong(true); }
      }}>
      <input className="field hs-go" inputMode="decimal" autoComplete="off" aria-label="Target" aria-invalid={!!loi} autoFocus readOnly={dang}
        value={so} onFocus={(e) => e.target.select()} onChange={(e) => { setSo(e.target.value); setLoi(null); }} />
      <input className="field hs-go-ly" maxLength={2000} autoComplete="off" aria-label={t('Lý do đổi Target')} placeholder={t('Lý do')} readOnly={dang}
        value={lyDo} onChange={(e) => setLyDo(e.target.value)} />
      {loi && <span className="hs-goloi" role="alert">{loi}</span>}
    </span>
  ) : null;

  const daLuu: ReactNode = !mo && (dao != null || loi) ? (
    <span className="hs-luu" role="status">
      {loi ? <span className="text-bad">{loi}</span> : <>✓ {t('Đã lưu')}</>}
      {dao != null && <button type="button" disabled={dang} onClick={() => void hoanTac()}>{t('Hoàn tác')}</button>}
    </span>
  ) : null;

  return { duocSua: !!p, o, daLuu, mo: moO, nutRef };
}
