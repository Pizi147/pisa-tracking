import { useEffect, useRef, useState, type ReactNode } from 'react';
import { tuanLich } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';
import { Modal } from './Drawer.tsx';
import { useNgayNghiepVu } from './ngayNghiepVu.ts';

/** N351: một MT sẽ dời nếu chọn "Dời MT theo" (máy chủ `mtSeDoi`). `tuanCu` null = chưa có tuần. */
export type MtSeDoi = { studentId: number; mt: number; tuanCu: string | null; tuan: string };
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
  const dong = gopMt(ds);
  const nhieu = new Set(ds.map((x) => x.studentId)).size > 1;
  return (
    <Modal open onClose={() => onChon(null)} title={t('Dời MT theo?')} width="max-w-[420px]" z="z-[70]"
      footer={<>
        <button type="button" className="btn hop-doi-mt-nut" disabled={con > 0} onClick={() => onChon(true)}>{t('Dời MT theo')}{con > 0 ? ` (${con})` : ''}</button>
        <button ref={khong} type="button" className="btn btn-primary" onClick={() => onChon(false)}>{t('Không dời')}</button>
      </>}>
      <div className="-m-5 max-h-[318px] overflow-y-auto px-5 py-3" {...(dong.length > 8 ? { tabIndex: 0, role: 'group', 'aria-label': t('MT sẽ dời') } : {})}>
        <table className="w-full table-fixed text-sm tabular-nums">
          <colgroup><col className="w-14" /><col className="w-28" /><col className="w-8" /><col />{nhieu && <col className="w-16" />}</colgroup>
          <thead className="sr-only"><tr><th>MT</th><th>{t('Đang xếp')}</th><th /><th>{t('Dời sang')}</th>{nhieu && <th>HV</th>}</tr></thead>
          <tbody>
            {dong.map((x) => (
              <tr key={x.khoa} className="h-9 whitespace-nowrap">
                <td className="p-0 font-semibold">MT{x.mt}</td>
                <td className="p-0 text-dim">{x.tuanCu ? tuanLich(x.tuanCu, homNay) : '—'}</td>
                <td className="p-0 text-dim">
                  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="block"><path d="M2 8h12M10 4l4 4-4 4" /></svg>
                </td>
                <td className="p-0 font-semibold">{tuanLich(x.tuan, homNay)}</td>
                {nhieu && <td className="p-0 text-right text-dim">{t('{n} HV', { n: x.hv })}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Modal>
  );
}

/**
 * Hỏi "Dời MT theo?" trong một luồng lưu: `await hoi(lấy danh sách)` → `true` dời · `false` không dời (cả khi không MT nào dời: không hỏi) · `null` đóng hộp, đừng gửi gì.
 * Lỗi xem trước ném ra cho nơi gọi. Đóng hộp thì trả focus về nút Lưu (nút bị khoá lúc chờ xem trước nên `useGiuFocus` không nhớ được).
 */
export function useHoiDoiMt(): { hoi: (lay: () => Promise<readonly MtSeDoi[]> | readonly MtSeDoi[]) => Promise<boolean | null>; hop: ReactNode } {
  const [dang, setDang] = useState<{ ds: readonly MtSeDoi[]; tra: (x: boolean | null) => void } | null>(null);
  const hoi = async (lay: () => Promise<readonly MtSeDoi[]> | readonly MtSeDoi[]) => {
    const nut = document.activeElement as HTMLElement | null;
    const ds = await lay();
    if (!ds.length) return false;
    const chon = await new Promise<boolean | null>((tra) => { setDang({ ds, tra }); });
    if (chon === null) setTimeout(() => nut?.focus({ preventScroll: true }));
    return chon;
  };
  return { hoi, hop: dang && <HopDoiMt ds={dang.ds} onChon={(x) => { setDang(null); dang.tra(x); }} /> };
}
