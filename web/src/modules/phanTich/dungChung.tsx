import { createContext, useContext, useId, useState, type ReactNode, type SelectHTMLAttributes } from 'react';
import { createPortal } from 'react-dom';
import { useSearchParams } from 'react-router-dom';
import { OSo } from '../../ui/OSo.tsx';
import { NUT_DONG } from '../../ui/KhungPanel.tsx';
import { t } from '@shared/i18n/index.ts';
import type { ChuongTrinh, KhoangNgay } from '@shared/domain/index.ts';

/**
 * `OSo` trong ô bảng căn phải: ngăn danh sách (KhungPanel) nằm ngay dưới ô nên thừa hưởng `text-align: right` — bọc `text-left` để chữ trong
 * ngăn căn trái như mọi ngăn khác.
 */
export function SoO(props: Parameters<typeof OSo>[0]) {
  return <span className="inline-block text-left"><OSo {...props} /></span>;
}

/** Props chung của các góc nhìn của Phân tích — cùng bộ lọc chi nhánh · chương trình · khoảng thời gian (OV-15e, C29) · lớp (PhanTich.tsx). */
export type PhamViPhanTich = { branchId: number | null; ct: ChuongTrinh | null; khoang: KhoangNgay; classId: number | null };

/** Chuỗi tham số bộ lọc chung gửi máy chủ — khoảng LUÔN ghi rõ `kieu`/`tu`/`den` (máy chủ không tự đoán mặc định). */
export function thamSoLoc(p: PhamViPhanTich, them: Record<string, string> = {}): string {
  const qs = new URLSearchParams();
  if (p.branchId) qs.set('branchId', String(p.branchId));
  if (p.ct) qs.set('ct', p.ct);   // null = khối gộp (Ý thức)
  qs.set('kieu', p.khoang.kieu); qs.set('tu', p.khoang.tu); qs.set('den', p.khoang.den);
  if (p.classId) qs.set('lop', String(p.classId));
  for (const [k, v] of Object.entries(them)) qs.set(k, v);
  return qs.toString();
}

/**
 * Cột đầu của hàng lớn/hàng con DÍNH TRÁI khi bảng cuộn ngang (375px, G-11). `HangNhom`/`HangCon` (UX0) không có `sticky-col`
 * nên đặt bằng biến thể `td:first-child`; nền của `td` đã do CSS `.hang-lon`/`.hang-con` tô đặc nên không lộ chữ phía sau.
 */
export const DINH_TRAI = '[&>td:first-child]:sticky [&>td:first-child]:left-0 [&>td:first-child]:z-[5]';



/** `↑3` đỏ (nhiều hơn) · `↓1` xanh lá (ít hơn) · `=` xám — cùng luật với `nhanSoVoiTruoc` của luật thuần. */
export const MAU_SO_VOI_TRUOC = { bad: 'text-bad', ok: 'text-ok', muted: 'text-faint' } as const;

/* ------------------------------------------------------------------ V8-PT (mockup `thiet-ke/v8/phan-tich.html`, chủ SP duyệt 29/10) */

/** Ô đoạn của hàng lọc (`.doan`): cao 36 (375: 44, hết bề rộng), chữ 14, viền ô nhập; mục đang chọn nền nhấn nhạt + chữ đậm + viền nhấn 1 px bốn cạnh (N589). */
export const DOAN = 'inline-flex h-9 shrink-0 overflow-hidden rounded-lg border border-[color:var(--o-nhap-vien)] max-sm:h-[46px] max-sm:w-full';
export const doanNut = (bat: boolean) => `focus-visible:!outline-offset-[-2px] inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap border-0 px-3 text-sm [&+button]:border-l [&+button]:border-[color:var(--o-nhap-vien)] max-sm:flex-1 max-sm:px-1.5 max-sm:text-[14px] ${
  bat ? 'bg-[color:var(--accent-soft)] font-bold text-[color:var(--text)] shadow-[inset_0_0_0_1px_var(--accent)]' : 'bg-[color:var(--o-nhap-nen)] font-medium text-[color:var(--text-dim)] hover:text-[color:var(--text)]'}`;

/** Ô chọn thường (⑤ A6) — chuyển sang `ui/OChonThuong.tsx` (GD-17: Quản trị dùng chung); giữ tên `OChon` ở Phân tích. */
export { OChonThuong as OChon } from '../../ui/OChonThuong.tsx';

/** V8-PT: số trong chip Đạt / SOS không gạch chân, mang màu chip (chip đã là ô bấm — mockup `.chip-so`). */
export const SO_TRONG_CHIP = '!text-inherit !font-semibold';

/** PT-GON (M7): khung rỗng của Phân tích — MỘT câu ở đầu khung (không căn giữa khung cao, không câu phụ) + nút (Xem Toàn bộ). */
export function RongDau({ chu, nut, goi }: { chu: string; nut?: ReactNode;
  /** N234 PR-B (mockup v40 `.rong-the`): có câu gợi ý → khối giữa thẻ, tiêu đề 16 / 600 + gợi ý mờ + nút. Không truyền = một dòng như cũ. */ goi?: string }) {
  if (goi) return (
    <div role="status" className="grid justify-items-center gap-2 border-t px-6 pb-14 pt-12 text-center" style={{ borderColor: 'var(--line)' }}>
      <h4 className="m-0 text-base font-semibold text-[color:var(--text)]">{chu}</h4>
      <p className="m-0 max-w-[56ch] text-sm text-[color:var(--text-dim)]">{goi}</p>
      {nut && <div className="flex flex-wrap justify-center gap-2">{nut}</div>}
    </div>
  );
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3">
      <p className="m-0 text-sm text-[color:var(--text-dim)]">{chu}</p>{nut}
    </div>
  );
}

/** V8-PT (D2): rỗng → một bấm sang "Toàn bộ" (cùng tham số khoảng chung với ô Thời gian); đang Toàn bộ thì không vẽ. */
export function NutXemToanBo() {
  const [params, setParams] = useSearchParams();
  if (params.get('kieu') === 'toan-bo') return null;
  const xem = () => {
    const next = new URLSearchParams(params);
    next.set('kieu', 'toan-bo'); next.delete('tu'); next.delete('den');
    setParams(next, { replace: false });
  };
  return <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" onClick={xem}>{t('Xem Toàn bộ')}</button>;
}

/** Nút Xuất Excel cuối hàng lọc (mockup `XUAT`); 375: nút vuông 44 chỉ biểu tượng, chữ đầy đủ ở aria-label (khung C2). */
export function NutXuat({ nhan, onClick, tat, title }: { nhan: string; onClick: () => void; tat?: boolean; title?: string }) {
  return (
    <button type="button" className="btn h-9 text-sm font-semibold max-sm:h-11 max-sm:w-11 max-sm:justify-center max-sm:px-0" onClick={onClick} disabled={tat} title={title ?? nhan} aria-label={nhan}>
      <svg aria-hidden width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M8 2.5v8M4.5 7.5L8 11l3.5-3.5M3 13.5h10" /></svg>
      <span className="max-sm:hidden">{nhan}</span>
    </button>
  );
}

/** Ba khe của hàng lọc chung (`PhanTich`): `dau` = ô đoạn đầu hàng thay chương trình (Kết quả Test: Mock Test | Thi thật), `giua` = ô riêng của tab
 *  sau Mọi lớp (Theo tuần ▾, Mọi kết quả ▾, Gọn | Đầy đủ, Tìm GV, chip GV ✕), `phai` = cuối hàng (Xuất Excel · In · ⋯). */
export type KheLoc = 'dau' | 'giua' | 'phai';
export const KheHangLoc = createContext<Record<KheLoc, HTMLElement | null> | null>(null);
/** Đưa ô của tab lên hàng lọc chung; ngoài Phân tích (không có khe) thì vẽ tại chỗ. */
export function VaoHangLoc({ o = 'giua', children }: { o?: KheLoc; children: ReactNode }) {
  const khe = useContext(KheHangLoc);
  if (!khe) return <>{children}</>;
  const el = khe[o];
  return el ? createPortal(children, el) : null;
}

/** Một thẻ chỉ số (`.chi-so`): tên 13 · "trong kỳ" mờ · số 28 / 700 (số trơn hoặc `SoO` bấm được) · chữ nhỏ cạnh số · dòng mẫu 12 mờ. */
export type ChiSo = { ten: ReactNode; ky?: ReactNode; gt: ReactNode; nho?: ReactNode; mau?: ReactNode; rong2?: boolean };
const COT_CHI_SO: Record<number, string> = { 1: 'lg:grid-cols-1', 2: 'lg:grid-cols-2', 3: 'lg:grid-cols-3', 4: 'lg:grid-cols-4', 5: 'lg:grid-cols-5', 6: 'lg:grid-cols-6' };
/** DẢI THẺ CHỈ SỐ đầu tab (V8-PT, G7: cùng hàm với dòng Tổng / bảng). 1440: một hàng đều cột; 375: hai cột, thẻ `rong2` trải hai cột. */
export function DaiChiSo({ ds, cot, ba375 = false }: { ds: ChiSo[]; /** Số cột 1440 khi khác số thẻ (PT-LOP-THUONG mockup v13 B: 2 thẻ trên lưới 5 như FT). */ cot?: number;
  /** N234 PR-B (mockup v40 ma1 `.dt .kpi`): 375 ba thẻ một hàng — đệm 8 · 10, số 20 px. Mặc định giữ hai cột. */ ba375?: boolean }) {
  return (
    <div className={`grid ${ba375 ? 'grid-cols-3' : 'grid-cols-2'} gap-2 sm:gap-3 ${COT_CHI_SO[cot ?? ds.length] ?? 'lg:grid-cols-5'}`}>
      {ds.map((c, i) => (
        <div key={i} className={`flex min-w-0 flex-col gap-0.5 rounded-xl border ${ba375 ? 'px-2.5 pb-2.5 pt-2' : 'px-3 pb-3 pt-2.5'} sm:px-4 sm:pb-3.5 sm:pt-3 ${c.rong2 ? 'max-lg:col-span-2' : ''}`}
          style={{ background: 'var(--surface)', borderColor: 'var(--line)' }}>
          <span className="text-[13px] font-medium text-[color:var(--text-dim)] sm:whitespace-nowrap">
            {c.ten}{c.ky && <i className="font-normal not-italic text-[color:var(--text-faint)] max-sm:block"><span className="max-sm:hidden"> · </span>{c.ky}</i>}
          </span>
          <span className={`chi-so-gt flex flex-wrap items-baseline gap-x-2 ${ba375 ? 'text-xl' : 'text-[26px]'} font-bold leading-tight sm:text-[26px] tabular-nums text-[color:var(--text)] [font-family:var(--phong-so,inherit)]`}>
            {c.gt}{c.nho && <small className="text-[13px] font-medium text-[color:var(--text-dim)]">{c.nho}</small>}
          </span>
          {c.mau && <span className="text-xs text-[color:var(--text-faint)]">{c.mau}</span>}
        </div>
      ))}
    </div>
  );
}

/**
 * ĐẦU THẺ BẢNG (`.the-dau`): tên 15 / 700 · chip đếm · phụ 13 · (phải) điều khiển + ⓘ Cách tính — ⓘ ra khỏi đầu cột (G9).
 * GD-12a (⑨ B5 / B6 / Y2, R9.2 — thay `title` rê chuột): ⓘ mở DẢI ngay dưới đầu thẻ (đẩy bảng xuống, không che cột), có ✕; Esc / ✕ / bấm ⓘ lần nữa đóng;
 * vùng chạm 44 ở 375.
 */
export function DauThe({ ten, doan, dem, phu, phai, cachTinh }: { ten: ReactNode; /** N426: ô đoạn đổi cách xếp, ngay sau tên. */ doan?: ReactNode; dem?: ReactNode; phu?: ReactNode; phai?: ReactNode; cachTinh?: ReactNode }) {
  const [mo, setMo] = useState(false);
  const id = useId();
  return (
    <>
    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 border-b px-4 py-3 max-sm:px-3" style={{ borderColor: 'var(--line)' }}>
      <h2 className="m-0 text-[14px] font-bold text-[color:var(--text)]">{ten}</h2>
      {doan}
      {dem != null && (
        <span className="inline-flex h-[22px] items-center whitespace-nowrap rounded border px-[7px] text-xs font-semibold tabular-nums text-[color:var(--text)]"
          style={{ borderColor: 'var(--line-strong)', background: 'var(--surface)' }}>{dem}</span>
      )}
      {phu && <span className="text-[13px] text-[color:var(--text-dim)]">{phu}</span>}
      {(phai || cachTinh) && (
        <span className="ml-auto flex items-center gap-2">
          {phai}
          {cachTinh && (
            <button type="button" aria-expanded={mo} aria-controls={id} aria-label={typeof ten === 'string' ? `${t('Cách tính')} · ${ten}` : t('Cách tính')} onClick={() => setMo((v) => !v)}
              className={`grid h-7 w-7 cursor-pointer place-items-center rounded-full border-0 bg-transparent p-0 text-sm leading-none max-sm:h-11 max-sm:w-11 ${mo ? 'text-[color:var(--accent)]' : 'text-slate-500 hover:text-slate-200'}`}>ⓘ</button>
          )}
        </span>
      )}
    </div>
    {cachTinh && mo && (
      /* Mockup ⑨ B5 `.hop-i`: hộp lồng dưới đầu thẻ (viền, bo 8), ✕ 32 cách mép 7 px (375: 44). */
      <div className="border-b px-4 py-3 max-sm:px-3" style={{ borderColor: 'var(--line)' }}>
        <div id={id} role="note" aria-label={t('Cách tính')} onKeyDown={(e) => { if (e.key === 'Escape') setMo(false); }}
          className="relative rounded-lg border py-2.5 pl-3 pr-11 text-[13px] leading-relaxed text-[color:var(--text-dim)] max-sm:pr-14" style={{ borderColor: 'var(--line-strong)', background: 'var(--surface-2)' }}>
          <div className="min-w-0 space-y-1.5">{cachTinh}</div>
          <button type="button" className={`${NUT_DONG} absolute right-[6px] top-[6px] !h-8 !w-8 max-sm:!h-11 max-sm:!w-11`} aria-label={t('Đóng')} onClick={() => setMo(false)} autoFocus>✕</button>
        </div>
      </div>
    )}
    </>
  );
}
