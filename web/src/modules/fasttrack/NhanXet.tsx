/**
 * NHẬN XÉT (PR-HSM, YC-13.5; OV-4b: cả L/R). ≤ 1000 ký tự; không phải điểm — lưu không hỏi lý do, không đổi "Nhập bởi". Lưu qua đúng
 * đường ghi điểm (`save(k, { nhanXet })` → `PUT /attempts/:id/scores/:skill`). Nhập cùng điểm: hộp nhập điểm.
 * OV-12b → LUAT-NX-MT: ô MT có điểm — nhận xét NÊN có (`nenCo`: thiếu / ngắn vẫn lưu, chỉ nhắc vàng); dưới kỳ vọng → chip nhóm nguyên nhân.
 *
 *   ONhanXet    Nằm ở: Test › một lượt MT (hồ sơ Mock) → khối "Nhận xét" (Listening · Reading · Writing Task 1 · Task 2 · Speaking).
 *   ChonNhom    Hàng chip "Nhóm nguyên nhân" (`issuesForTopic`; W1/W2 bộ Writing) — chọn nhiều, chip đã chọn mang số thứ tự (1 = chính).
 *   NhomTaiCho  Chip tại chỗ của hồ sơ MT: bấm là lưu (bỏ chip cuối cũng lưu — LUAT-NX-MT).
 */
import { useEffect, useRef, useState } from 'react';
import { CAU_THIEU_NHAN_XET, MAU_MO_TA_CASE, chuThat, dienMau, gonMau, type Mau, NHAN_XET_MT_TOI_THIEU, NHAN_XET_TOI_DA, issueLabel, issuesForTopic } from '@shared/domain/index.ts';
import { NutChon } from '../../ui/ui.tsx';
import { veNhanDau } from '../../ui/OMau.tsx';
import { DemChu, useBaoDangSua } from '../../ui/KhungPanel.tsx';
import { dich, t } from '@shared/i18n/index.ts';
import { HaiBan } from '../../ui/HaiBan.tsx';
import { laTrungChu } from './ScoreEntry.tsx';

/** OV-14b: chữ gợi ý ô nhận xét đúng kỹ năng — vấn đề HỌC THUẬT, không ý thức / chuyện ngoài bài (LUAT-NX-MT); hồ sơ Mock, hộp chấm, Case MT. */
export function viDuNhanXet(kyNang: string | null | undefined): string {
  if (kyNang === 'listening') return t('Ví dụ: Nghe phần 3 còn chậm, cần luyện thêm dạng điền bảng');
  if (kyNang === 'reading') return t('Ví dụ: Sai nhiều câu True/False/Not Given, đọc chậm passage 3');
  if (kyNang === 'writing1') return t('Ví dụ: Thiếu câu tổng quan, chưa so sánh số liệu');
  if (kyNang?.startsWith('writing')) return t('Ví dụ: Task 2 thiếu ví dụ cụ thể, câu phức còn sai ngữ pháp');
  if (kyNang === 'speaking') return t('Ví dụ: Part 2 chưa nói đủ 2 phút, phát âm đuôi -s còn sai');
  return t('Vấn đề học thuật của kỹ năng — không ghi ý thức, chuyện ngoài bài');
}

/**
 * Ô nhận xét tại chỗ của hồ sơ Mock: tự cao theo chữ, lưu khi rời ô hoặc Ctrl+Enter, trạng thái lưu nhỏ bên phải nhãn.
 * Lỗi mạng: giữ chữ đã gõ, hiện "Chưa lưu — thử lại" (bấm để gửi lại).
 */
/**
 * Đợt 71e (K8-L01): nhận xét LÚC MỞ ô (`mo`, gửi kèm khi lưu) và bản người khác vừa ghi (`trung`, 409) — dùng chung cho hộp nhập điểm MT, hộp Nhận xét lớp thường
 * và ô nhận xét ở hồ sơ. `nhan()` = đã xem bản mới (giữ chữ mình hay lấy chữ họ đều tính từ bản đó).
 */
export function useChuLucMo(giaTri: string | null | undefined) {
  const mo = useRef<string | null>(giaTri ?? null);
  const [trung, setTrung] = useState<{ bao: string; kia: string | null } | null>(null);
  return {
    mo, trung,
    bat: (e: any): boolean => { if (!laTrungChu(e)) return false; setTrung({ bao: e.message, kia: e.details.hien ?? null }); return true; },
    nhan: (): string => { const kia = trung?.kia ?? null; mo.current = kia; setTrung(null); return kia ?? ''; },
  };
}

export function ONhanXet({ nhan, phu, giaTri, onLuu, nenCo = false, kyNang = null, toiDa = NHAN_XET_TOI_DA, mau = null }: {
  /** Đợt 39b: ô MT dưới kỳ vọng — bấm vào ô trống thì điền nhãn; rời ô mà chỉ có nhãn thì về trống, không gửi. */
  mau?: Mau | null;
  /** N35: trần ký tự — nhận xét MT (FT) `TRAN_CHU.nhanXetMt` (500); lớp thường giữ `NHAN_XET_TOI_DA`. Quá trần: không gửi, chữ giữ trong ô. */
  toiDa?: number;
  nhan: string; phu?: string | null; giaTri: string | null;
  /** `lucMo` = chữ lúc bắt đầu gõ. Ném lỗi 409 (`laTrungChu`) → hiện hai bản. */ onLuu: (v: string | null, lucMo: string | null) => Promise<boolean>;
  /** OV-14b: kỹ năng của ô — chữ gợi ý đúng kỹ năng (`viDuNhanXet`). */
  kyNang?: string | null;
  /** LUAT-NX-MT: ô MT đã có điểm — xoá / dưới 10 ký tự vẫn lưu, chỉ nhắc: viền vàng + tooltip / tên đọc màn, không chữ dưới ô (V15, SUA-CHAM-LAI L7). */
  nenCo?: boolean;
}) {
  const [nhap, setNhap] = useState(giaTri ?? '');
  const [tt, setTt] = useState<'idle' | 'dang' | 'xong' | 'loi' | 'dai'>('idle');
  const o = useRef<HTMLTextAreaElement>(null);
  const sua = useRef(false);
  const cm = useChuLucMo(giaTri);
  useBaoDangSua(tt === 'loi' || tt === 'dai' || !!cm.trung);   // Đợt 42b: ở phiếu tại chỗ, chữ chưa lưu được thì sang HV khác / đóng phải hỏi
  useEffect(() => { if (!sua.current) { setNhap(giaTri ?? ''); cm.mo.current = giaTri; } }, [giaTri]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const el = o.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight + 2}px`;
  }, [nhap]);
  const gui = mau ? gonMau(nhap, mau) : nhap.trim();
  const luu = async () => {
    if (tt === 'dang' || cm.trung) return;
    if (!gui) setNhap('');
    const goc = cm.mo.current ?? '';
    if (gui === (mau ? gonMau(goc, mau) : goc.trim())) { sua.current = false; return; }
    if (gui.length > toiDa) { setTt('dai'); return; }   // N35 (chữ cũ dài không đổi đã thoát ở dòng trên)
    setTt('dang');
    let ok = false;
    try { ok = await onLuu(gui || null, cm.mo.current); } catch (e) { if (cm.bat(e)) { setTt('idle'); return; } }
    setTt(ok ? 'xong' : 'loi');
    if (ok) { sua.current = false; cm.mo.current = gui || null; }
  };
  /* "Giữ của tôi": lưu sau khi `trung` đã gỡ (cùng đường với rời ô). */
  const [luuLai, setLuuLai] = useState(false);
  useEffect(() => { if (luuLai) { setLuuLai(false); void luu(); } }, [luuLai]);   // eslint-disable-line react-hooks/exhaustive-deps
  const nhacNx = nenCo && chuThat(nhap, MAU_MO_TA_CASE).length < NHAN_XET_MT_TOI_THIEU;
  return (
    <div className="min-w-0">
    <label className="block min-w-0">
      <span className="flex items-baseline gap-2 text-xs text-slate-400">
        <span className="shrink-0 whitespace-nowrap font-medium text-slate-300">{nhan}</span>
        {phu && <span className="min-w-0 truncate text-slate-500" title={phu}>{phu}</span>}
        <span className="ml-auto flex items-baseline gap-2">
          <DemChu n={gui.length} toiDa={toiDa} />
          {tt === 'dai' && <span className="font-semibold text-bad">{t('Chưa lưu — tối đa {toiDa} ký tự', { toiDa })}</span>}
          {tt === 'dang' && <span className="text-slate-500">{t('Đang lưu…')}</span>}
          {tt === 'xong' && <span className="text-slate-500">{t('Đã lưu')}</span>}
          {tt === 'loi' && (
            <button type="button" className="tai-cho appearance-none border-0 bg-transparent p-0 text-xs font-semibold text-bad"
              onMouseDown={(e) => e.preventDefault()} onClick={() => void luu()}>{t('Chưa lưu — thử lại')}</button>
          )}
        </span>
      </span>
      <textarea ref={o} className="field mt-1 w-full resize-none text-sm leading-relaxed" rows={2} aria-invalid={tt === 'dai' || undefined}
        style={nhacNx ? { borderColor: 'rgb(var(--soon-rgb))' } : undefined}
        title={nhacNx ? CAU_THIEU_NHAN_XET['ghi-nhan-xet'] : undefined} aria-description={nhacNx ? CAU_THIEU_NHAN_XET['ghi-nhan-xet'] : undefined}
        value={nhap} placeholder={viDuNhanXet(kyNang)}
        onChange={(e) => { sua.current = true; setNhap(e.target.value); if (tt !== 'dang') setTt('idle'); }}
        onFocus={() => { if (mau && !nhap.trim()) { setNhap(dienMau('', mau)); veNhanDau(o.current); } }}
        onBlur={() => void luu()}
        onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); void luu(); } }} />
    </label>
    {cm.trung && <HaiBan {...cm.trung} onGiu={() => { cm.nhan(); setLuuLai(true); }} onDung={() => { sua.current = false; setNhap(cm.nhan()); }} />}
    </div>
  );
}

/** Hàng chip nhóm nguyên nhân — `value` theo thứ tự chọn; bỏ chip thì các chip sau lên một bậc (chip 1 = nguyên nhân chính). */
export function ChonNhom({ skill, ct = null, value, onChange, disabled, nhanId, moTa }: {
  skill: string; value: string[]; onChange: (v: string[]) => void; disabled?: boolean; nhanId?: string;
  /** Nhắc cho trình đọc màn (V15: không chữ trên màn). */ moTa?: string;
  /** OV-12c: chương trình lớp thường (FOU "G+V") — bộ nhóm theo chương trình, như Xác nhận Case. */
  ct?: string | null;
}) {
  return (
    <div role="group" aria-labelledby={nhanId} aria-description={moTa} data-chip-nhom className="flex flex-wrap gap-1.5">
      {issuesForTopic(skill, ct).map((i) => {
        const th = value.indexOf(i.code);
        return (
          <NutChon key={i.code} nho chon={th >= 0} dau={th + 1} disabled={disabled}
            title={th === 0 ? t('Nguyên nhân chính') : i.hint && dich(i.hint)}
            onClick={() => onChange(th >= 0 ? value.filter((x) => x !== i.code) : [...value, i.code])}>
            {dich(i.label)}{th >= 0 && <span className="sr-only">{t(', thứ')}{' '}{th + 1}{th === 0 ? t(' (chính)') : ''}</span>}
          </NutChon>
        );
      })}
    </div>
  );
}

/** Chip đọc (người không sửa được): nhóm theo thứ tự, chính trước. */
export function NhomTinh({ value }: { value: string[] }) {
  if (!value.length) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {value.map((c) => <span key={c} className="rounded-md border px-2 py-0.5 text-xs text-slate-300" style={{ borderColor: 'var(--line-strong)' }}>{issueLabel(c)}</span>)}
    </div>
  );
}

/** Chip tại chỗ của hồ sơ MT: bấm là lưu (lỗi → giữ lựa chọn, "Chưa lưu — thử lại"); bỏ chip cuối cũng lưu, chỉ nhắc (LUAT-NX-MT). */
export function NhomTaiCho({ skill, giaTri, onLuu }: { skill: string; giaTri: string[]; onLuu: (v: string[]) => Promise<boolean> }) {
  const [v, setV] = useState(giaTri);
  const [tt, setTt] = useState<'idle' | 'dang' | 'xong' | 'loi'>('idle');
  const khoa = giaTri.join();
  useEffect(() => { setV(giaTri); }, [khoa]);   // eslint-disable-line react-hooks/exhaustive-deps
  const luu = async (moi: string[]) => {
    setV(moi); setTt('dang');
    setTt((await onLuu(moi)) ? 'xong' : 'loi');
  };
  const id = `nhom-${skill}`;
  const nhac = !v.length && tt !== 'dang' && tt !== 'loi';
  return (
    <div>
      <span className="mb-1.5 flex items-baseline gap-2 text-xs">
        <span id={id} className="font-medium text-slate-300">{t('Nhóm nguyên nhân')}</span>
        <span className="ml-auto">
          {tt === 'dang' && <span className="text-slate-500">{t('Đang lưu…')}</span>}
          {tt === 'xong' && <span className="text-slate-500">{t('Đã lưu')}</span>}
          {tt === 'loi' && (
            <button type="button" className="tai-cho appearance-none border-0 bg-transparent p-0 text-xs font-semibold text-bad" onClick={() => void luu(v)}>
              {t('Chưa lưu — thử lại')}
            </button>
          )}
        </span>
      </span>
      {/* V15: thiếu nhóm → viền vàng quanh hàng chip + tooltip / tên đọc màn, không chữ. */}
      <div className="rounded-md" title={nhac ? CAU_THIEU_NHAN_XET['chon-nhom'] : undefined}
        style={nhac ? { outline: '1px solid rgb(var(--soon-rgb))', outlineOffset: 3 } : undefined}>
        <ChonNhom skill={skill} value={v} onChange={(x) => void luu(x)} disabled={tt === 'dang'} nhanId={id} moTa={nhac ? CAU_THIEU_NHAN_XET['chon-nhom'] : undefined} />
      </div>
    </div>
  );
}
