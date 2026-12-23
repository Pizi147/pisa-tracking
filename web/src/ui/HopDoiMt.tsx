import { useEffect, useRef, useState, type ReactNode } from 'react';
import { tuanLich } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';
import { Modal } from './Drawer.tsx';
import { useNgayNghiepVu } from './ngayNghiepVu.ts';

/** N351: một MT sẽ dời nếu chọn "Dời MT theo" (máy chủ `mtSeDoi`). `tuanCu` null = chưa có tuần. `giu` (N365): MT xếp tay, đứng yên. */
export type MtSeDoi = { studentId: number; mt: number; tuanCu: string | null; tuan: string; giu?: true };
const KHOA_GIAY = 5;

/** Gộp theo (MT, tuần cũ, tuần mới) — nhiều HV cùng một lần dời là một dòng. */
function gopMt(ds: readonly MtSeDoi[]) {
  const m = new Map<string, { mt: number; tuanCu: string | null; tuan: string; hv: number }>();
  for (const x of ds) {
    const k = `${String(x.mt).padStart(3, '0')}|${x.tuanCu ?? ''}|${x.tuan}`;
    const c = m.get(k);
    if (c) c.hv += 1; else m.set(k, { mt: x.mt, tuanCu: x.tuanCu, tuan: x.tuan, hv: 1 });
  }
  return [...m].sort(([a], [b]) => (a < b ? -1 : 1)).map(([khoa, x]) => ({ khoa, ...x }));
}

/** "MT2, MT3" của các MT xếp tay, đứng yên; rỗng = không có. */
const tenMtGiu = (ds: readonly MtSeDoi[]) => [...new Set(ds.filter((x) => x.giu).map((x) => x.mt))].sort((a, b) => a - b).map((n) => `MT${n}`).join(', ');

/**
 * N351 (khung `thiet-ke/v56/doi-mt-theo.html`): đổi Tuần bắt đầu LT / khai giảng lớp FT mà có MT dời theo → hỏi TRƯỚC khi gửi.
 * "Không dời" = nút chính, nhận focus; "Dời MT theo" khoá đủ 5 giây. ✕ / Esc / nền = chưa lưu gì.
 */
function HopDoiMt({ ds, onChon }: { ds: readonly MtSeDoi[]; onChon: (doi: boolean | null) => void }) {
  const { homNay } = useNgayNghiepVu();
  const khong = useRef<HTMLButtonElement>(null);
  const [con, setCon] = useState(KHOA_GIAY);
  useEffect(() => {
    khong.current?.focus();   // sau effect giữ focus của Modal
    const het = Date.now() + KHOA_GIAY * 1000;   // mốc giờ, không trừ dần: tab bị ẩn vẫn đúng
    const id = setInterval(() => {
      const s = Math.max(0, Math.ceil((het - Date.now()) / 1000));
      setCon(s);
      if (!s) clearInterval(id);
    }, 200);
    return () => clearInterval(id);
  }, []);
  const dong = gopMt(ds.filter((x) => !x.giu));
  const giu = tenMtGiu(ds), hvGiu = new Set(ds.filter((x) => x.giu).map((x) => x.studentId)).size;
  const nhieu = new Set(ds.map((x) => x.studentId)).size > 1;
  return (
    <Modal open onClose={() => onChon(null)} title={t('Dời MT theo?')} width="max-w-[420px]" z="z-[70]"
      footer={<>
        <button type="button" className="btn hop-doi-mt-nut" disabled={con > 0} onClick={() => onChon(true)}>{t('Dời MT theo')}{con > 0 ? ` (${con})` : ''}</button>
        <button ref={khong} type="button" className="btn btn-primary" onClick={() => onChon(false)}>{t('Không dời')}</button>
      </>}>
      <div className="-m-5 max-h-[318px] overflow-y-auto px-5 py-3" {...(dong.length > 8 ? { tabIndex: 0, role: 'group', 'aria-label': t('MT sẽ dời') } : {})}>
        <ul className="text-sm tabular-nums">
          {dong.map((x) => (
            <li key={x.khoa} className="grid h-9 items-center whitespace-nowrap text-dim" style={{ gridTemplateColumns: `56px 112px 32px minmax(0, 1fr)${nhieu ? ' 64px' : ''}` }}>
              <b className="font-semibold text-[color:var(--text)]">MT{x.mt}</b>
              <span><span className="sr-only">{t('Đang xếp')} </span>{x.tuanCu ? tuanLich(x.tuanCu, homNay) : '—'}</span>
              <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M2 8h12M10 4l4 4-4 4" /></svg>
              <b className="font-semibold text-[color:var(--text)]"><span className="sr-only">{t('Dời sang')} </span>{tuanLich(x.tuan, homNay)}</b>
              {nhieu && <span className="justify-self-end">{t('{n} HV', { n: x.hv })}</span>}
            </li>
          ))}
          {giu && (
            <li className="flex min-h-9 items-center justify-between gap-3 text-dim">
              <span>{t('{ds} xếp tay, giữ nguyên', { ds: giu })}</span>
              {nhieu && <span className="whitespace-nowrap">{t('{n} HV', { n: hvGiu })}</span>}
            </li>
          )}
        </ul>
      </div>
    </Modal>
  );
}

/**
 * Hỏi "Dời MT theo?" trong một luồng lưu: `await hoi(lấy danh sách)` → `true` dời · `false` không dời (cả khi không MT nào dời: không hỏi) · `null` đóng hộp, đừng gửi gì.
 * `cauGiu()` sau `hoi`: "MT2, MT3 giữ nguyên" khi KHÔNG hỏi vì mọi MT đều xếp tay — nối vào câu "Đã lưu" (N365); còn lại null.
 * Lỗi xem trước ném ra cho nơi gọi. Đóng hộp thì trả focus về nút Lưu (nút bị khoá lúc chờ xem trước nên `useGiuFocus` không nhớ được).
 */
export function useHoiDoiMt(): { hoi: (lay: () => Promise<readonly MtSeDoi[]> | readonly MtSeDoi[]) => Promise<boolean | null>; cauGiu: () => string | null; hop: ReactNode } {
  const [dang, setDang] = useState<{ ds: readonly MtSeDoi[]; tra: (x: boolean | null) => void } | null>(null);
  const giu = useRef('');
  const hoi = async (lay: () => Promise<readonly MtSeDoi[]> | readonly MtSeDoi[]) => {
    const nut = document.activeElement as HTMLElement | null;
    giu.current = '';
    const ds = await lay();
    if (ds.every((x) => x.giu)) { giu.current = tenMtGiu(ds); return false; }
    const chon = await new Promise<boolean | null>((tra) => { setDang({ ds, tra }); });
    if (chon === null) setTimeout(() => nut?.focus({ preventScroll: true }));
    return chon;
  };
  return { hoi, cauGiu: () => (giu.current ? t('{ds} giữ nguyên', { ds: giu.current }) : null), hop: dang && <HopDoiMt ds={dang.ds} onChon={(x) => { setDang(null); dang.tra(x); }} /> };
}
