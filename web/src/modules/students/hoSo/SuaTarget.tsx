import { useRef, useState, type FocusEvent, type KeyboardEvent, type ReactNode } from 'react';
import { chuTargetKck, docTargetKyThi, fmtBand, tachKck, type KyThi } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { api, invalidate } from '../../../lib/api.ts';
import { lamMoiSuaHoSo } from '../../../lib/lamMoiSauLuu.ts';
import { laBand } from '../StudentPlanPanel.tsx';

/**
 * BẤM VÀO TARGET LÀ SỬA (N585, N586, mockup `thiet-ke/v80/ho-so-hv.html`): ô số + ô Lý do (để trống vẫn lưu) ngay tại chỗ; Enter hoặc rời cả cụm là lưu,
 * Esc bỏ. Người `viewer.doiTarget` lưu thẳng: máy chủ `target-revision` kiểm quyền, KCK, trận đã thi.
 * Đợt 80b (N596): người chỉ được đề xuất dùng cùng ô (`deXuat`), Lý do bắt buộc, gửi Head bằng nút Gửi hoặc Enter; rời ô thì KHÔNG gửi. Đang chờ: "chờ duyệt 6.0 · Rút"
 * cạnh số, bấm số mở panel như cũ. Đường gửi, rút, hoàn tác rút: `de-xuat-sua`, `/yeu-cau/:id/rut`.
 */
export type SuaTargetProps = { cycleId: number; studentId: number; target: number | null; kck: boolean; kyThi?: KyThi | null; onDaLuu: () => void;
  deXuat?: { /** Đề xuất đang chờ Head. */ cho: { id: number; moi: string; cuaToi: boolean } | null } };

/** Giá trị đề xuất Target ("7" · "6.5 KCK" · "KCK") → chữ hiện "7.0" · "6.5 · KCK". */
export function chuDeXuat(moi: string): string {
  const k = tachKck(moi);
  const so = k.so === '' || k.so == null ? null : Number(k.so);
  return [so != null && Number.isFinite(so) ? fmtBand(so) : null, k.kck ? 'KCK' : null].filter(Boolean).join(' · ') || moi;
}

export function useSuaTarget(p: SuaTargetProps | undefined) {
  const [mo, setMo] = useState(false);
  const [so, setSo] = useState('');
  const [lyDo, setLyDo] = useState('');
  const [loi, setLoi] = useState<string | null>(null);
  const [dao, setDao] = useState<number | null>(null);
  /** Đề xuất vừa rút, còn Hoàn tác được. */ const [daRut, setDaRut] = useState<number | null>(null);
  const [dang, setDang] = useState(false);
  const dangGui = useRef(false), dangMo = useRef(false), veNut = useRef(false);
  /* Đóng bằng bàn phím thì con trỏ về lại nút Target. */
  const nutRef = (el: HTMLButtonElement | null) => { if (el && veNut.current) { veNut.current = false; el.focus({ preventScroll: true }); } };

  const moO = () => {
    if (!p) return;
    dangMo.current = true; setSo(p.target == null ? '' : fmtBand(p.target)); setLyDo(''); setLoi(null); setDao(null); setDaRut(null); setMo(true);
  };
  const dong = (phim: boolean) => { dangMo.current = false; veNut.current = phim; setLoi(null); setMo(false); };
  const dx = p?.deXuat, cho = dx?.cho ?? null;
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
    if (dx && !lyDo.trim()) return setLoi(t('Ghi lý do'));
    /* KCK là dấu riêng: đổi số thì gửi kèm dấu, không làm mất. */
    const gui = (x: number | null) => (!kt && p.kck ? chuTargetKck(x, true) : x);
    dangGui.current = true; setDang(true);
    try {
      if (dx) {
        await api.post(`/students/${p.studentId}/de-xuat-sua`, { truong: 'target', moi: gui(moi), lyDo: lyDo.trim() });
        invalidate('/yeu-cau'); dong(phim); p.onDaLuu(); return;
      }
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

  const rut = async (id: number, hoan: boolean) => {
    if (!p || dangGui.current) return;
    dangGui.current = true; setDang(true); setLoi(null);
    try {
      const r = await api.post<{ coTheHoanTac?: boolean }>(`/yeu-cau/${id}/rut${hoan ? '/hoan-tac' : ''}`);
      setDaRut(!hoan && r?.coTheHoanTac ? id : null);
    } catch (e: any) { setLoi(dich(String(e?.message ?? e))); }   // Head vừa duyệt: câu của máy chủ, rồi tải lại
    finally { dangGui.current = false; setDang(false); invalidate('/yeu-cau'); p.onDaLuu(); }
  };

  const oLyDo = (
    <input className={`field${dx ? '' : ' hs-go-ly'}`} maxLength={2000} autoComplete="off" aria-label={t('Lý do đổi Target')} placeholder={t('Lý do')} readOnly={dang} aria-required={!!dx || undefined}
      aria-invalid={(!!dx && !!loi && !lyDo.trim()) || undefined} value={lyDo} onChange={(e) => { setLyDo(e.target.value); if (dx) setLoi(null); }} />
  );
  const roi = () => { if (!dx) void ghi(false); else if (!lyDo.trim() && so.trim() === (p?.target == null ? '' : fmtBand(p.target))) dong(false); };
  const o: ReactNode = mo ? (
    <span className="hs-go-cum" onBlur={(e: FocusEvent) => { if (document.hasFocus() && !e.currentTarget.contains(e.relatedTarget as Node | null)) roi(); }}
      onKeyDown={(e: KeyboardEvent) => {
        if (e.nativeEvent.isComposing) return;
        if (e.key === 'Enter') { e.preventDefault(); void ghi(true); }
        else if (e.key === 'Escape' && !dangGui.current) { e.preventDefault(); e.stopPropagation(); dong(true); }
      }}>
      <input className="field hs-go" inputMode="decimal" autoComplete="off" aria-label="Target" aria-invalid={!!loi} autoFocus readOnly={dang}
        value={so} onFocus={(e) => e.target.select()} onChange={(e) => { setSo(e.target.value); setLoi(null); }} />
      {dx ? <span className="hs-go-ly hs-go-dx">{oLyDo}<button type="button" className="btn btn-primary" disabled={dang} onClick={() => void ghi(true)}>{t('Gửi')}</button></span> : oLyDo}
      {loi && <span className="hs-goloi" role="alert">{loi}</span>}
    </span>
  ) : null;

  const daLuu: ReactNode = !mo && dx ? ((cho || daRut != null || loi) && (
    <span className="hs-luu hs-cho" role="status">
      {loi ? <span className="text-bad">{loi}</span> : cho ? <span className="text-soon">{t('chờ duyệt {x}', { x: p?.kyThi ? cho.moi : chuDeXuat(cho.moi) })}</span> : <>✓ {t('Đã rút')}</>}
      {cho ? cho.cuaToi && <button type="button" disabled={dang} aria-label={t('Rút đề xuất')} onClick={() => void rut(cho.id, false)}>{t('Rút')}</button>
        : daRut != null && <button type="button" disabled={dang} onClick={() => void rut(daRut, true)}>{t('Hoàn tác')}</button>}
    </span>
  )) : !mo && (dao != null || loi) ? (
    <span className="hs-luu" role="status">
      {loi ? <span className="text-bad">{loi}</span> : <>✓ {t('Đã lưu')}</>}
      {dao != null && <button type="button" disabled={dang} onClick={() => void hoanTac()}>{t('Hoàn tác')}</button>}
    </span>
  ) : null;

  return { duocSua: !!p && !cho, o, daLuu, mo: moO, nutRef };
}
