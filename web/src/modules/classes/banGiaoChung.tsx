import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Nhan, type ToneNhan } from '../../ui/Nhan.tsx';
import { useBaoDangSua } from '../../ui/KhungPanel.tsx';
import type { useToast } from '../../ui/Toast.tsx';
import { tuanLich, type TuDien } from '@shared/domain/index.ts';
import { MuiChev } from '../../ui/HangNhom.tsx';
import { dich, t } from '@shared/i18n/index.ts';
import { taoHangLuu, type HangLuu, type TrangThaiO } from '../../lib/luuChac.ts';

/** PTA rà #2449 (ghi chú v30 mục 7): HV còn thiếu lên đầu — xếp MỘT lần khi mở, không nhảy hàng khi vừa lưu / xác nhận. */
export function useXepThieuDau<T>(ds: T[], id: (x: T) => number, hang: (x: T) => number): T[] {
  const thuTu = useRef<Map<number, number> | null>(null);
  if (!thuTu.current) thuTu.current = new Map([...ds].sort((a, b) => hang(a) - hang(b)).map((x, i) => [id(x), i]));
  const m = thuTu.current;
  return [...ds].sort((a, b) => (m.get(id(a)) ?? ds.length) - (m.get(id(b)) ?? ds.length));
}

/**
 * KHUNG BÀN GIAO DÙNG CHUNG (PR-B, đặc tả phân công GV mục 2.8): bàn giao chuyển lớp (`BanGiaoPanel`, mẫu F) và bàn giao khi đổi GV
 * (`BanGiaoGvPanel`) cùng ba thành phần: hàng HV gập mở, phần tự điền chỉ đọc, ô góp ý lưu khi rời ô (không mất chữ).
 */

/** 43b (khung v75 màn 11 `.a-bg-hv`): một HV một hàng, bấm tên thì mở phiếu ngay dưới. `mot` = phiếu một HV: luôn mở, không nút. `onBo` (N540 ③): ✕ bỏ bàn giao của HV. */
export function HangHvBanGiao({ id, ten, phu, tt, mo, mot, onMo, onBo, khoaBo, chon, children }: {
  id: number; ten: string; phu?: ReactNode; tt?: { chu: string; tone: 'xong' | 'thieu' | 'qua' } | null; mo: boolean; mot: boolean; onMo: () => void; onBo?: () => void; khoaBo?: boolean; /** N577: ô chọn HV ({@link OChonBg}), khi phiếu có nút Xác nhận {n} HV. */ chon?: ReactNode; children: ReactNode;
}) {
  const tenEl = <><b className="ten-hv">{ten}</b>{phu && <span className="bg-hv-phu">{phu}</span>}</>;
  return (
    <section className="bg-hv" aria-label={ten}>
      <div className="bg-hv-dau">
        {chon}
        {mot ? <span id={idHvBg(id)} tabIndex={-1} className="bg-hv-ten">{tenEl}</span>
          : <button type="button" id={idHvBg(id)} className="bg-hv-ten" aria-expanded={mo} onClick={onMo}><MuiChev noi mo={mo} />{tenEl}</button>}
        {tt && <span className="bg-hv-tt" data-tone={tt.tone}>{tt.chu}</span>}
        {onBo && <button type="button" className="btn btn-sm btn-ghost bg-hv-bo" disabled={khoaBo} title={t('Bỏ bàn giao')} aria-label={t('Bỏ bàn giao {ten}', { ten })} onClick={onBo}>✕</button>}
      </div>
      {mo && <div className="bg-hv-than">{children}</div>}
    </section>
  );
}
/** N577: ô chọn đầu hàng (kiểu ô chọn của việc nhiều HV). HV chưa xác nhận được thì để trống chỗ, tên vẫn thẳng cột. */
export const OChonBg = ({ ten, co, chon, khoa, onDoi }: { ten: string; co: boolean; chon: boolean; khoa: boolean; onDoi: () => void }) => (co
  ? <label className="bg-hv-chon"><input type="checkbox" className="lo-chon" checked={chon} disabled={khoa} onChange={onDoi} aria-label={t('Chọn {ten}', { ten })} /></label>
  : <span className="bg-hv-chon" aria-hidden="true" />);
/** N577: câu báo sau khi xác nhận cả nhóm (đã xác nhận mấy HV, còn mấy HV thiếu) + một Hoàn tác cho cả lần bấm. */
export function baoXacNhanNhom(toast: ReturnType<typeof useToast>, r: { xacNhan: readonly number[]; daXong: number }, thieu: string | null, lui: () => Promise<{ traLai: number; giu: number }>) {
  const duoi = [thieu, r.daXong ? t('{n} HV đã được xác nhận trước đó', { n: r.daXong }) : null].filter(Boolean).map((x) => ` · ${x}`).join('');
  if (!r.xacNhan.length) { toast.push('info', `${t('Chưa xác nhận HV nào')}${duoi}`); return; }
  toast.hoanTac(`${t('Đã xác nhận {n} HV', { n: r.xacNhan.length })}${duoi}`, async () => {
    try {
      const { traLai, giu } = await lui();
      toast.push(giu ? 'info' : 'ok', giu ? t('Đã hoàn tác {a} HV · {b} HV vừa có thay đổi nên giữ nguyên', { a: traLai, b: giu }) : t('Đã hoàn tác'));
    } catch (e: any) { toast.push('error', e.message); }
  });
}
/** N577: HV người dùng đã bấm đổi ô chọn so với lúc mở phiếu (mặc định: tick sẵn). */
export function useDoiChon() {
  const [doi, dat] = useState<ReadonlySet<number>>(new Set());
  return { doi, bam: (id: number) => dat((x) => { const m = new Set(x); if (!m.delete(id)) m.add(id); return m; }) };
}
const idHvBg = (id: number) => `bg-hv-${id}`;
/** Sang HV khác bằng nút (Xác nhận, "Còn n HV…"): tên HV vừa mở nằm đầu khung, con trỏ vào ô còn trống đầu tiên. Nơi gọi chạy sau khi hàng cũ đã gập. */
export const denHvBg = (id: number) => requestAnimationFrame(() => {
  const dau = document.getElementById(idHvBg(id)), hang = dau?.closest('.bg-hv'), dangGo = document.activeElement;
  if (dangGo?.tagName === 'TEXTAREA' && hang?.contains(dangGo)) return;   // đã tự sang gõ ở HV này trong lúc danh sách tải lại
  const o = [...(hang?.querySelectorAll('textarea') ?? [])].find((x) => !x.readOnly && !x.disabled && !x.value.trim());
  (o ?? dau)?.focus({ preventScroll: true });
  hang?.scrollIntoView({ block: 'start' });
});

/** Trạng thái ở đầu hàng: tối đa hai mục thì đủ tên, nhiều hơn thì mã môn. */
export const chuThieuBg = (ds: readonly { ten: string; ngan: string }[]) => t('Còn thiếu {ds}', { ds: ds.map((x) => (ds.length > 2 ? x.ngan : x.ten)).join(', ') });

/** 43b: bàn giao quá hạn mà Case của HV đã sang GV mới (`tu` = ngày chuyển của HV). */
export function DongQuaHan({ ds, homNay }: { ds: readonly { tuDien: TuDien | null; tu: string }[]; homNay: string }) {
  const sang = ds.flatMap((e) => (e.tuDien?.caseMo ?? []).flatMap((c) => (c.sang && c.sang.tu >= e.tu ? [c.sang] : [])));
  if (!sang.length) return null;
  return <p className="cs-dong canh"><b className="text-late">{t('Quá hạn')}</b>
    <span>{t('Case đã sang {ten} từ {tuan}', { ten: [...new Set(sang.map((x) => x.ten))].join(', '), tuan: tuanLich(sang.map((x) => x.tu).sort()[0], homNay) })}</span></p>;
}

const TONE: Record<'du' | 'thieu' | 'chua' | 'muted', ToneNhan> = { du: 'ok', thieu: 'muted', chua: 'muted', muted: 'muted' };

/**
 * Danh sách em bên trái (mockup v30 `.ds-hv`, việc Bổ sung hồ sơ): hộp có đầu "HV · n"; mỗi em một dòng tên + chip `trangThai`. ↑ / ↓ đi từng em, focus theo em đang chọn.
 */
export function DsEmBanGiao<T extends { id: number; ten: string }>({ ds, chon, onChon, trangThai, nhanPhai, nhan, dau }: {
  ds: T[]; chon: number; onChon: (id: number) => void;
  trangThai?: (e: T) => { khoa: 'du' | 'thieu' | 'chua' | 'muted'; nhan: string } | null;
  /** d26: chữ mờ căn phải cùng dòng tên (trường còn thiếu) — ẩn khi đã ✓. */
  nhanPhai?: (e: T) => string | null;
  nhan: string;
  /** GD-20b (mockup ⑫ B3): nút / dải ngay trên danh sách ("Chèn cho n em", "✓ Đã chèn n em · Hoàn tác"). */
  dau?: ReactNode;
}) {
  const ref = useRef<HTMLUListElement>(null);
  const phim = (ev: KeyboardEvent<HTMLUListElement>) => {
    if (ev.key !== 'ArrowDown' && ev.key !== 'ArrowUp') return;
    ev.preventDefault();
    const i = ds.findIndex((x) => x.id === chon);
    const j = Math.max(0, Math.min(ds.length - 1, i + (ev.key === 'ArrowDown' ? 1 : -1)));
    onChon(ds[j].id);
    ref.current?.querySelectorAll<HTMLElement>('[role="option"]')[j]?.focus();
  };
  return (
    <div className="min-w-0">
      {dau && <div className="mb-2 grid gap-2">{dau}</div>}
      <ul ref={ref} role="listbox" aria-label={nhan} onKeyDown={phim} className="bg-ds m-0 list-none p-0">
        <li role="presentation" className="bg-ds-dau tabular-nums">{t('HV · {n}', { n: ds.length })}</li>
        {ds.map((e) => {
          const tt = trangThai?.(e) ?? null;
          return (
            <li key={e.id} role="option" aria-selected={e.id === chon} tabIndex={e.id === chon ? 0 : -1}
              onClick={() => onChon(e.id)} onFocus={() => onChon(e.id)}
              className={`bg-ds-hv${e.id === chon ? ' dang' : ''}`}>
              <span className="flex items-center justify-between gap-2">
                <span className="ten-hv min-w-0">{e.ten}</span>
                {nhanPhai?.(e) && <span className="shrink-0 text-right text-[12px] font-semibold text-faint">{nhanPhai(e)}</span>}
                {tt && <Nhan tone={TONE[tt.khoa]}>{tt.nhan}</Nhan>}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Phần "Tự điền · chỉ đọc" (kết quả, Case đang mở, ý thức, việc còn dở) — `daChup`: đọc bản chụp lúc xác nhận. */
export function TuDienEm({ tuDien, daChup }: { tuDien: TuDien | null; daChup: boolean }) {
  return (
    <section aria-label={t('Hệ thống tự điền')} className="surface-2 rounded-lg p-3">
      <h4 className="mb-2 mt-0 text-[12px] font-semibold text-slate-500">{t('Tự điền · chỉ đọc')}{daChup && ` · ${t('chụp lúc xác nhận')}`}</h4>
      {tuDien ? (
        <div className="grid grid-cols-[6.25rem_minmax(0,1fr)] gap-x-3 gap-y-1 text-sm">
          <span className="text-[13px] font-medium text-slate-500">{t('Kết quả')}</span><span className="text-slate-200">{dich(tuDien.ketQua)}</span>
          <span className="text-[13px] font-medium text-slate-500">{t('Case đang mở')}</span>
          {/* HAI-BEN (chủ SP 25/11): mỗi Case MỘT dòng (tên · người nhận gợi ý mờ) — không nối cả chuỗi thành một đoạn chữ chi chít. */}
          {tuDien.caseMo.length ? (
            <ul className="m-0 grid list-none gap-1 p-0 text-slate-200">
              {tuDien.caseMo.map((c) => (
                <li key={c.id}>{dich(c.ten)}{c.nguoiNhan && <span className="block text-[13px] text-slate-400">{t('người nhận gợi ý: {ten}', { ten: c.nguoiNhan })}</span>}</li>
              ))}
            </ul>
          ) : <span className="text-slate-200">{t('Không có')}</span>}
          <span className="text-[13px] font-medium text-slate-500">{t('Ý thức')}</span><span className="text-slate-200">{dich(tuDien.yThuc)}</span>
          <span className="text-[13px] font-medium text-slate-500">{t('Việc còn dở')}</span><span className="text-slate-200">{dich(tuDien.viecConDo)}</span>
        </div>
      ) : <p className="m-0 text-sm text-slate-400">{t('Chưa có dữ liệu tự điền.')}</p>}
    </section>
  );
}

/** F01 (audit 03/11): hàng lưu của MỘT phiếu (`taoHangLuu`) — nơi dùng vẽ lại khi có ô lưu lỗi / hết lỗi. */
export function useHangLuu(): HangLuu {
  const [, ve] = useState(0);
  return useState(() => taoHangLuu(() => ve((x) => x + 1)))[0];
}

const LOI_LUU = () => t('Không lưu được — chữ vẫn giữ, thử lại khi rời ô.');

/**
 * MỘT Ô GÓP Ý — lưu khi rời ô: "● Đang gõ · lưu khi rời ô" → "Đang lưu…" → "✓ Đã lưu"; lỗi giữ nguyên chữ + câu lỗi, rời ô lần sau thử lại.
 * F01: lưu xếp lượt theo ô (`taoOLuu`) — gõ tiếp khi đang lưu thì phản hồi bản cũ KHÔNG báo "Đã lưu" cho chữ mới; rời ô lần nữa lưu tiếp bản mới.
 * `hang` + `khoa`: ô thuộc phiếu nhiều ô (xem `useHangLuu`). `docThoi`: chỉ đọc (chữ + "— người, ngày"). Ô 44 px chữ 16 ở 375 do `.field` chung (index.css OV-14b).
 */
export function OGopY({ id, nhan, ky, batBuoc, giaTri, docThoi, aiGhi, placeholder, rows = 5, hang, khoa = '', onLuu }: {
  id?: string; nhan: string; ky?: string; batBuoc: boolean; giaTri: string; docThoi?: boolean; aiGhi?: string | null; placeholder?: string; rows?: number;
  hang?: HangLuu; khoa?: string;
  onLuu: (chu: string) => Promise<void>;
}) {
  const rieng = useHangLuu();
  const h = hang ?? rieng;
  const conLai = h.chuaLuu.get(khoa);   // ô này lưu lỗi lúc đã gỡ (đổi em) → mở lại với chữ chưa lưu
  const [chu, setChu] = useState(conLai ?? giaTri);
  const [tt, setTt] = useState<TrangThaiO>(conLai !== undefined ? 'loi' : 'idle');
  const [loi, setLoi] = useState<string | null>(conLai !== undefined ? LOI_LUU() : null);
  const goiLuu = useRef(onLuu);
  goiLuu.current = onLuu;
  const [o] = useState(() => {
    let san = false;
    const x = h.o(khoa, giaTri, (v) => goiLuu.current(v ?? '').then(() => null, (e: any) => e?.message ?? ''), (moi, lyDo) => {
      if (!san) return;
      setTt(moi);
      setLoi(moi === 'loi' ? lyDo || LOI_LUU() : null);
    });
    if (conLai !== undefined) x.go(conLai);
    san = true;
    return x;
  });
  /* Bản máy chủ đổi (vừa lưu / tải lại / người khác sửa) → nhận khi chưa gõ dở; đang gõ dở hoặc lưu lỗi thì giữ chữ. Đổi em: nơi gọi đặt `key`. */
  useEffect(() => { const moi = o.nhanGoc(giaTri); if (moi !== null) setChu(moi); }, [giaTri]); // eslint-disable-line react-hooks/exhaustive-deps
  const chuaLuu = o.chuaLuu() || (tt === 'loi');
  useBaoDangSua(chuaLuu);
  const go = (v: string) => { setChu(v); o.go(v); };
  const luu = () => {
    if (batBuoc && !chu.trim() && o.chuaLuu()) { setTt('loi'); setLoi(t('Viết góp ý cho HV này.')); return; }
    void o.luu();
  };
  const hienTt = tt === 'dang' ? 'luu' : tt === 'loi' ? 'loi' : chuaLuu ? 'go' : tt === 'xong' ? 'da' : 'yen';
  const nhanEl = (
    <span className="mb-1 flex flex-wrap items-baseline gap-x-2 text-sm font-semibold text-slate-200">
      {ky && <span className="rounded bg-[color:var(--surface-2)] px-1.5 text-[12px] font-bold text-slate-300">{ky}</span>}
      <span>{nhan}</span>
      {batBuoc && !docThoi && <><span aria-hidden="true" className="text-late">*</span><span className="text-[12px] font-normal text-slate-500">{t('bắt buộc')}</span></>}
    </span>
  );
  if (docThoi) {
    return (
      <div className="min-w-0">
        {nhanEl}
        {giaTri ? <p className="m-0 whitespace-pre-wrap break-words rounded-lg surface-2 px-3 py-2 text-sm text-slate-200">{giaTri}{aiGhi && <span className="mt-1 block text-xs text-slate-500">— {aiGhi}</span>}</p>
          : <p className="m-0 text-sm text-slate-500">{t('Chưa có')}</p>}
      </div>
    );
  }
  return (
    <label className="block min-w-0">
      {nhanEl}
      <textarea id={id} className="field w-full" rows={rows} value={chu} placeholder={placeholder}
        aria-invalid={hienTt === 'loi'} aria-required={batBuoc}
        onChange={(e) => go(e.target.value)} onBlur={luu} />
      <span className="mt-0.5 flex items-center justify-between gap-2 text-xs" aria-live="polite">
        <span className={hienTt === 'da' ? 'text-done' : hienTt === 'loi' ? 'text-late' : 'text-slate-500'}>
          {hienTt === 'go' ? t('● Đang gõ · lưu khi rời ô') : hienTt === 'luu' ? t('Đang lưu…') : hienTt === 'da' ? t('✓ Đã lưu') : hienTt === 'loi' ? loi : ''}
        </span>
        {aiGhi && hienTt !== 'go' && <span className="text-slate-500">— {aiGhi}</span>}
      </span>
    </label>
  );
}
