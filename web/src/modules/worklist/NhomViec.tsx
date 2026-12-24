import { useEffect, useRef, useState, type RefObject } from 'react';
import { api } from '../../lib/api.ts';
import { useSession } from '../../lib/session.tsx';
import { useApi } from '../../lib/useApi.ts';
import { useBamNgoai } from '../../ui/useBamNgoai.ts';
import { HopNeo } from '../../ui/HopNeo.tsx';
import { NUT_DONG } from '../../ui/KhungPanel.tsx';
import { useToast } from '../../ui/Toast.tsx';
import { chuanHangMuc, lonCuaHangMuc, mucNhoCua, NHOM_VIEC_LABEL, tenNoiNho, type NhomViec as NhomCv } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';

/** Mục tự thêm (`task_groups`). */
export type NhomViec = { id: number; ten: string; thuTu: number; an: boolean; branchId: number | null; khoa: string | null; coTheSua: boolean;
  /** `hang_muc` lưu ở việc thuộc mục này (null = Vận hành). */ hangMuc: string | null; /** Tên chi nhánh của mục riêng chi nhánh. */ tenCn: string | null };

/** Chỗ một việc tay nằm (N427): `hangMuc` + `groupId` (mục tự thêm) — gửi CẢ hai; cả hai null = Vận hành › Khác. */
export type Noi = { hangMuc: string | null; groupId: number | null; tenLoai: string | null };
/** Thứ tự năm hạng mục lớn (mockup v69): hộp chọn và Quản trị. */
export const NHOM_HM: readonly NhomCv[] = ['van-hanh', 'y-thuc', 'ho-so', 'cham-diem', 'case-hoc-thuat'];
/** `/mgmt-tasks/nhom?dem=1`: `dem` = số việc giao tay đang mở theo khoá của `mucNhoCua`; vai không xem bảng Vận hành thì không có. */
export type DsNhom = { rows: NhomViec[]; dem?: Record<string, number> };
/** ▲ ▼ còn mục để đổi chỗ không — cùng luật với máy chủ (`suaNhom`): cùng hạng mục lớn, cùng phạm vi, cùng lớp (khởi đầu / tự thêm), đang hiện. */
export const coKe = (ds: readonly NhomViec[], g: NhomViec, huong: -1 | 1): boolean => (huong < 0 ? ds.slice(0, ds.indexOf(g)) : ds.slice(ds.indexOf(g) + 1))
  .some((x) => x.an === g.an && x.branchId === g.branchId && !x.khoa === !g.khoa && lonCuaHangMuc(x.hangMuc) === lonCuaHangMuc(g.hangMuc));
export const MuiTen = ({ h }: { h: 'len' | 'xuong' }) => <svg aria-hidden viewBox="0 0 16 16" className="h-4 w-4 fill-none stroke-current" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round"><path d={h === 'len' ? 'M4 10l4-4 4 4' : 'M4 6l4 4 4-4'} /></svg>;

/** Chip "Hạng mục" (N427, mockup v69): bấm → hộp hai cột (năm hạng mục lớn │ mục nhỏ). Bấm cột trái chỉ đổi cột phải; bấm mục nhỏ là chọn và đóng. Mục tự thêm đọc khi mở hộp (một GET). */
export function ChipHangMuc({ noi, onDoi, branchId }: { noi: Noi; onDoi: (v: Noi) => void; /** Việc đã có chi nhánh: chỉ mục dùng chung + của chi nhánh đó. */ branchId?: number | null }) {
  const [mo, setMo] = useState(false);
  const [lon, setLon] = useState<NhomCv>('van-hanh');
  const goc = useRef<HTMLDivElement>(null);
  const nut = useRef<HTMLButtonElement>(null);
  const { branchCount } = useSession();
  useBamNgoai(mo, () => setMo(false), goc);
  const dong = () => { setMo(false); nut.current?.focus(); };   // trả focus về chip
  const nhom = useApi<{ rows: NhomViec[] }>(mo ? `/mgmt-tasks/nhom${branchId ? `?branchId=${branchId}` : ''}` : null, [mo, branchId]);
  const dang = noi.groupId !== null ? `nhom:${noi.groupId}` : noi.hangMuc ? chuanHangMuc(noi.hangMuc) : 'khac';
  const muc = mucNhoCua(lon, (nhom.data?.rows ?? []).filter((g) => !g.an || g.id === noi.groupId));
  return (
    <div ref={goc} className="vt-hm relative" onKeyDownCapture={(e) => { if (e.key === 'Escape' && mo) { e.stopPropagation(); dong(); } }}>
      <button ref={nut} type="button" className="vt-chip" aria-haspopup="dialog" aria-expanded={mo} title={t('Hạng mục')} onClick={() => { setLon(lonCuaHangMuc(noi.hangMuc)); setMo(!mo); }}>
        <span className="sr-only">{t('Hạng mục')}: </span><b>{NHOM_VIEC_LABEL[lonCuaHangMuc(noi.hangMuc)]}</b><span aria-hidden className="vt-cham">·</span>{tenNoiNho(noi.hangMuc, noi.tenLoai)}<span aria-hidden className="vt-mui">▾</span>
      </button>
      {mo && (
        <div role="dialog" aria-label={t('Hạng mục')} className="vt-noi-hm">
          <div className="vt-cot"><span className="vt-noi-dau">{t('Hạng mục')}</span>
            {NHOM_HM.map((n) => (
              <button key={n} type="button" aria-pressed={lon === n} className="vt-noi-muc" onClick={() => setLon(n)}><span className="truncate">{NHOM_VIEC_LABEL[n]}</span>{lon === n && <span aria-hidden>›</span>}</button>
            ))}
          </div>
          <div className="vt-cot"><span className="vt-noi-dau">{NHOM_VIEC_LABEL[lon]}</span>
            {nhom.loading && !nhom.data ? <span className="px-2.5 py-2 text-[13px] text-dim">{t('Đang tải…')}</span> : (
              <div className="vt-cuon">
                {muc.map((m) => (
                  <button key={m.khoa} type="button" aria-pressed={m.khoa === dang} className="vt-noi-muc" onClick={() => { onDoi({ hangMuc: m.hangMuc, groupId: m.nhom?.id ?? null, tenLoai: m.nhom?.ten ?? null }); dong(); }}>
                    <span className="truncate">{dich(m.ten)}{branchCount > 1 && m.nhom?.tenCn && <span className="font-normal text-faint"> · {m.nhom.tenCn}</span>}</span>{m.khoa === dang && <span aria-hidden>✓</span>}</button>
                ))}
                {nhom.error && <button type="button" className="link px-2.5 py-2 text-left text-[13px]" onClick={nhom.reload}>{t('Chưa tải được — thử lại')}</button>}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * HỘP "HẠNG MỤC CỦA VẬN HÀNH" (V4 / V4b, N427): neo dưới nút "Hạng mục…". Đổi tên tại dòng (Enter lưu, Esc huỷ) · ▲ ▼ (bấm phím được) · Ẩn / Hiện (không xoá — việc cũ giữ mục)
 * · + Thêm hạng mục (dòng gõ cuối danh sách). Mỗi thao tác lưu ngay + Hoàn tác 10 giây. Máy chủ trả lại danh sách → vẽ ngay; bảng tải lại khi đóng hộp (nếu đã đổi).
 * Chỉ mục của Vận hành (`hangMuc` null); mục của hạng mục lớn khác sửa ở Quản trị › Hạng mục.
 */
export function HopNhomViec({ neo, nhom: dau, dem = {}, branchId, onDong }: {
  neo: RefObject<HTMLElement | null>; nhom: readonly NhomViec[]; dem?: DsNhom['dem']; branchId: number | null;
  /** `doi`: có thay đổi → bảng tải lại một lần. */ onDong: (doi: boolean) => void;
}) {
  const toast = useToast();
  const [tatCa, setDs] = useState<readonly NhomViec[]>(dau);
  const ds = tatCa.filter((g) => !g.hangMuc);
  const [sua, setSua] = useState<{ id: number | 'moi'; ten: string } | null>(null);
  const [dang, setDang] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const daDoi = useRef(false);
  const o = useRef<HTMLInputElement>(null);
  useEffect(() => { if (sua) o.current?.focus(); }, [sua?.id]);   // eslint-disable-line react-hooks/exhaustive-deps

  const goi = async (f: () => Promise<{ rows: NhomViec[] }>, hoanTac?: { chu: string; f: () => Promise<{ rows: NhomViec[] }> }) => {
    setDang(true); setLoi(null);
    try {
      setDs((await f()).rows); daDoi.current = true; setSua(null);
      if (hoanTac) toast.hoanTac(hoanTac.chu, () => { void hoanTac.f().then((r) => setDs(r.rows)).catch((e) => toast.push('error', e?.message ?? t('Không lưu được'))); }, { ms: 10_000 });
      return true;
    } catch (e: any) { setLoi(e?.message ?? t('Không lưu được')); return false; } finally { setDang(false); }
  };
  const patch = (id: number, b: object) => () => api.patch<{ rows: NhomViec[] }>(`/mgmt-tasks/nhom/${id}`, { ...b, branchId });
  const luuTen = () => {
    if (!sua || dang) return;
    const ten = sua.ten.trim();
    if (!ten) { setLoi(t('Hạng mục phải có tên.')); return; }
    if (sua.id === 'moi') {
      void goi(() => api.post<{ rows: NhomViec[] }>('/mgmt-tasks/nhom', { ten, branchId }));
      return;
    }
    const g = ds.find((x) => x.id === sua.id);
    if (!g || g.ten === ten) { setSua(null); return; }
    void goi(patch(g.id, { ten }), { chu: t('Đã đổi tên hạng mục'), f: patch(g.id, { ten: g.ten }) });
  };
  /* Mục ẩn gom cuối; trong mỗi phần giữ thứ tự máy chủ. ▲▼ chỉ đổi chỗ trong cùng phạm vi (máy chủ) — mép phần tắt nút. */
  const hien = [...ds.filter((g) => !g.an), ...ds.filter((g) => g.an)];
  const dangDung = ds.filter((g) => !g.an).length;
  const NUT = 'btn btn-sm justify-center min-h-[44px] sm:min-h-[30px]';
  const VUONG = `${NUT} min-w-[44px] px-0 sm:w-[30px] sm:min-w-[30px]`;
  const oSua = (id: number | 'moi') => sua?.id === id && (
    <input ref={o} className="field h-[34px] min-h-0 py-1 text-sm" maxLength={60} value={sua.ten} aria-label={t('Tên hạng mục')} disabled={dang}
      onChange={(e) => setSua({ id, ten: e.target.value })}
      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); luuTen(); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setSua(null); setLoi(null); } }} />
  );
  const DONG = 'grid min-h-[48px] grid-cols-[minmax(0,1fr)_64px_auto] items-center gap-1.5 border-t py-1.5 pl-3 pr-2 text-sm first:border-t-0 sm:grid-cols-[minmax(0,1fr)_64px_72px_30px_30px_auto]';
  return (
    <HopNeo neo={neo} nhan={t('Hạng mục của Vận hành')} rong={520} onNgoai={() => onDong(daDoi.current)} lop="grid gap-3 p-0">
      <div className="flex items-start gap-3 border-b px-4 py-3" style={{ borderColor: 'var(--line)' }}>
        <div className="grid min-w-0 flex-1 gap-0.5">
          <b className="text-[14px] font-bold">{t('Hạng mục của Vận hành')}</b>
          <span className="text-[13px] text-dim">{t('{n} hạng mục đang dùng', { n: dangDung })}</span>
        </div>
        <button type="button" className={`${NUT_DONG} -mr-1`} aria-label={t('Đóng')} onClick={() => onDong(daDoi.current)}>✕</button>
      </div>
      <div className="grid gap-3 px-4 pb-4">
        <div className="grid overflow-clip rounded-khung border" style={{ borderColor: 'var(--line)' }}>
          {hien.map((g) => {
            const dangSua = sua?.id === g.id;
            return (
              <div key={g.id} className={DONG} style={{ borderColor: 'var(--line)' }}>
                {dangSua ? oSua(g.id) : (
                  <span className={`min-w-0 truncate ${g.an ? 'font-medium text-faint' : 'font-semibold'}`}>
                    {g.ten}{g.an && <span className="ml-2 rounded border px-1.5 text-xs font-medium text-dim" style={{ borderColor: 'var(--line-strong)' }}>{t('đã ẩn')}</span>}
                  </span>
                )}
                <span className="whitespace-nowrap text-right text-xs tabular-nums text-faint">{t('{n} việc', { n: dem[`nhom:${g.id}`] ?? 0 })}</span>
                {!g.coTheSua ? <span className="text-right text-xs text-faint sm:col-span-4">{t('dùng chung · Quản trị sửa')}</span> : g.an ? (
                  <><span className="max-sm:hidden" /><span className="max-sm:hidden" /><span className="max-sm:hidden" />
                    <button type="button" className={NUT} disabled={dang} onClick={() => void goi(patch(g.id, { an: false }))}>{t('Hiện')}</button></>
                ) : (
                  <span className="contents max-sm:col-span-3 max-sm:col-start-1 max-sm:flex max-sm:flex-wrap max-sm:justify-end max-sm:gap-1.5">
                    {dangSua
                      ? <button type="button" className={`${NUT} btn-primary`} disabled={dang} onClick={luuTen}>{t('Lưu')}</button>
                      : <button type="button" className={NUT} disabled={dang || !!sua} onClick={() => { setLoi(null); setSua({ id: g.id, ten: g.ten }); }}>{t('Đổi tên')}</button>}
                    <button type="button" className={VUONG} aria-label={t('Lên: {ten}', { ten: g.ten })} disabled={dang || !coKe(hien, g, -1)}
                      onClick={() => void goi(patch(g.id, { doi: -1 }), { chu: t('Đã đổi thứ tự'), f: patch(g.id, { doi: 1 }) })}><MuiTen h="len" /></button>
                    <button type="button" className={VUONG} aria-label={t('Xuống: {ten}', { ten: g.ten })} disabled={dang || !coKe(hien, g, 1)}
                      onClick={() => void goi(patch(g.id, { doi: 1 }), { chu: t('Đã đổi thứ tự'), f: patch(g.id, { doi: -1 }) })}><MuiTen h="xuong" /></button>
                    {dangSua
                      ? <button type="button" className={NUT} disabled={dang} onClick={() => { setSua(null); setLoi(null); }}>{t('Huỷ đổi tên')}</button>
                      : <button type="button" className={`${NUT} min-w-[50px]`} disabled={dang || !!sua} onClick={() => void goi(patch(g.id, { an: true }), { chu: t('Đã ẩn {ten}', { ten: g.ten }), f: patch(g.id, { an: false }) })}>{t('Ẩn')}</button>}
                  </span>
                )}
              </div>
            );
          })}
          {sua?.id === 'moi' && (
            <div className={DONG} style={{ borderColor: 'var(--line)' }}>
              {oSua('moi')}
              <span className="text-right text-xs text-faint">{t('mới')}</span>
              <span className="contents max-sm:col-span-3 max-sm:flex max-sm:justify-end max-sm:gap-1.5">
                <button type="button" className={`${NUT} btn-primary`} disabled={dang} onClick={luuTen}>{t('Thêm')}</button>
                <span className="max-sm:hidden" /><span className="max-sm:hidden" />
                <button type="button" className={NUT} disabled={dang} onClick={() => { setSua(null); setLoi(null); }}>{t('Huỷ')}</button>
              </span>
            </div>
          )}
        </div>
        {loi && <p role="alert" className="m-0 text-[13px] text-bad">⚠ {loi}</p>}
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className={NUT} disabled={dang || !!sua} onClick={() => { setLoi(null); setSua({ id: 'moi', ten: '' }); }}>{t('+ Thêm hạng mục')}</button>
          <span className="ml-auto text-[13px] text-faint">{t('Khác · luôn cuối')}</span>
        </div>
      </div>
    </HopNeo>
  );
}

/**
 * N128 ④ (chủ SP 02/12 — bỏ trang "Bảng giao việc"): nút "Hạng mục…" (quản lý hạng mục của Vận hành) chuyển sang đầu tab Vận hành của Công việc — CÙNG hộp `HopNhomViec`.
 * Đọc khi bấm (một GET `/mgmt-tasks/nhom`, không đọc lúc mở trang). Chi nhánh: đang lọc; "mọi chi nhánh" mà người dùng chỉ có MỘT chi nhánh → chi nhánh đó (như bảng cũ).
 */
export function NutNhomViec({ branchId, cnMot, onDoi }: { branchId: number | null; cnMot: number | null; onDoi: () => void }) {
  const nut = useRef<HTMLButtonElement>(null);
  const [mo, setMo] = useState<DsNhom | null>(null);
  const [dang, setDang] = useState(false);
  const toast = useToast();
  const cn = branchId ?? cnMot;
  const moHop = async () => {
    setDang(true);
    try { setMo(await api.get<DsNhom>(`/mgmt-tasks/nhom?dem=1${cn ? `&branchId=${cn}` : ''}`)); }
    catch (e: any) { toast.push('error', e?.message ?? t('Không tải được hạng mục — thử lại.')); }
    finally { setDang(false); }
  };
  return (
    <>
      <button ref={nut} type="button" className="btn h-9 px-3.5 text-[14px] max-sm:min-h-[44px]" aria-haspopup="dialog" aria-expanded={!!mo} aria-busy={dang || undefined}
        disabled={dang} onClick={() => void moHop()}>{t('Hạng mục…')}</button>
      {mo && <HopNhomViec neo={nut} nhom={mo.rows} dem={mo.dem} branchId={cn} onDong={(doi) => { setMo(null); nut.current?.focus(); if (doi) onDoi(); }} />}
    </>
  );
}
