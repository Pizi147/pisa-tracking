import { Fragment, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Nhan, type ToneNhan } from '../../ui/Nhan.tsx';
import { useBaoDangSua } from '../../ui/KhungPanel.tsx';
import { type ChuDaGhi, type TuDien } from '@shared/domain/index.ts';
import { DuoiOChu, KhoiDaGhi, useChen } from '../../ui/KhoiDaGhi.tsx';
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
 * (`BanGiaoGvPanel`) cùng ba thành phần — danh sách em (listbox ↑/↓), phần tự điền chỉ đọc, ô góp ý lưu khi rời ô (không mất chữ).
 */

const TONE: Record<'du' | 'thieu' | 'chua' | 'muted', ToneNhan> = { du: 'ok', thieu: 'soon', chua: 'muted', muted: 'muted' };

/**
 * Danh sách em bên trái (mockup v30 `.ds-hv`): hộp có đầu "HV · n"; mỗi em một dòng tên. `dauNhin` (N98, N126 ⑩): ✓ = xong, viền vàng nét đứt = nháp —
 * không chữ trạng thái; không có thì chip chữ `trangThai` (bàn giao đổi GV, bổ sung hồ sơ). ↑ / ↓ đi từng em, focus theo em đang chọn.
 */
export function DsEmBanGiao<T extends { id: number; ten: string }>({ ds, chon, onChon, trangThai, dauNhin, nhanPhai, phu, nhan, dau, nhom }: {
  ds: T[]; chon: number; onChon: (id: number) => void;
  trangThai?: (e: T) => { khoa: 'du' | 'thieu' | 'chua' | 'muted'; nhan: string } | null;
  dauNhin?: (e: T) => 'xong' | 'nhap' | null;
  /** d26: chữ mờ căn phải cùng dòng tên (trường còn thiếu) — ẩn khi đã ✓. */
  nhanPhai?: (e: T) => string | null;
  phu?: (e: T) => ReactNode; nhan: string;
  /** GD-20b (mockup ⑫ B3): nút / dải ngay trên danh sách ("Chèn cho n em", "✓ Đã chèn n em · Hoàn tác"). */
  dau?: ReactNode;
  /** BAN-GIAO-DOT: chia khối (đợt bàn giao theo tuần chuyển) — dòng đầu khối khi `khoa` đổi; `ds` đã xếp theo khối. */
  nhom?: { khoa: (e: T) => string; nhan: (khoa: string) => ReactNode };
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
        {ds.map((e, i) => {
          const dn = dauNhin?.(e) ?? null;
          const tt = dauNhin ? null : trangThai?.(e) ?? null;
          const k = nhom?.khoa(e);
          const p = phu?.(e);
          return (
            <Fragment key={e.id}>
            {nhom && k !== undefined && (i === 0 || nhom.khoa(ds[i - 1]) !== k) && (
              <li role="presentation" className="bg-ds-nhom tabular-nums">{nhom.nhan(k)}</li>
            )}
            <li role="option" aria-selected={e.id === chon} tabIndex={e.id === chon ? 0 : -1}
              onClick={() => onChon(e.id)} onFocus={() => onChon(e.id)}
              className={`bg-ds-hv${e.id === chon ? ' dang' : ''}${dn === 'nhap' ? ' nhap' : ''}`}>
              <span className="flex items-center justify-between gap-2">
                <span className="ten-hv min-w-0">{e.ten}</span>
                {dn === 'xong' && <><span className="text-ok" aria-hidden>✓</span><span className="sr-only">{t('Xong')}</span></>}
                {dn === 'nhap' && <span className="sr-only">{t('nháp')}</span>}
                {dn !== 'xong' && nhanPhai?.(e) && <span className="shrink-0 text-right text-[12px] font-semibold text-faint">{nhanPhai(e)}</span>}
                {tt && <Nhan tone={TONE[tt.khoa]}>{tt.nhan}</Nhan>}
              </span>
              {p && <span className="flex items-center justify-between gap-2 text-xs font-normal text-slate-500">{p}</span>}
            </li>
            </Fragment>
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
export function OGopY({ id, nhan, ky, batBuoc, giaTri, docThoi, aiGhi, placeholder, rows = 5, hang, khoa = '', onLuu, goiY }: {
  id?: string; nhan: string; ky?: string; batBuoc: boolean; giaTri: string; docThoi?: boolean; aiGhi?: string | null; placeholder?: string; rows?: number;
  hang?: HangLuu; khoa?: string;
  onLuu: (chu: string) => Promise<void>;
  /**
   * GD-20b (mockup ⑫ B4): khối "Bạn đã ghi" bên phải ô + Chèn (tự lưu như gõ) / Hoàn tác chèn. `onGoRong`: Hoàn tác đưa ô về rỗng — máy chủ không nhận góp ý
   * rỗng nên nơi gọi gỡ câu vừa chèn bằng đường riêng (true = đã gỡ).
   */
  goiY?: { ds: readonly ChuDaGhi[]; nhan: string; toiId: number | null; homNay: string; mon?: string | null; tai: boolean; loi: boolean; thuLai: () => void; onGoRong: (cau: string) => Promise<boolean> };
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
  useBaoDangSua(tt !== 'dang' && chuaLuu);
  const go = (v: string) => { setChu(v); o.go(v); };
  const chen = useChen(chu, (v, cauHoanTac) => {
    if (cauHoanTac !== undefined && !v.trim() && goiY) {
      void (async () => { await o.luu(); if (await goiY.onGoRong(cauHoanTac)) { o.nhanGoc(''); setChu(''); setTt('idle'); } })();
      return;
    }
    go(v);
    void o.luu();
  }, goiY?.homNay ?? '', goiY?.toiId ?? null);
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
  const oChu = (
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
  if (!goiY) return oChu;
  /* GD-20b (B4): ô + khối cạnh nhau (khối ngoài <label> — nút không lồng trong nhãn ô); không có câu → ô rộng như cũ. */
  return (
    <div className={`viet-ghi${goiY.ds.length ? '' : ' mot'}`}>
      <div className="o-chu">
        {oChu}
        <DuoiOChu tai={goiY.tai} loi={goiY.loi} onThuLai={goiY.thuLai} chen={chen.gan} onHoanTac={chen.hoanTac} />
      </div>
      <KhoiDaGhi nhan={goiY.nhan} ds={goiY.ds} toiId={goiY.toiId} homNay={goiY.homNay} mon={goiY.mon} daChen={chen.daChen} onChen={chen.chen} gapDau={!!chu.trim()} chu={chu} />
    </div>
  );
}
