import { MuiChev } from './HangNhom.tsx';
import { BadgeMo } from './Nhan.tsx';
import { Fragment, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { DauMuc } from './DauMuc.tsx';
import { api } from '../lib/api.ts';
import { useApi } from '../lib/useApi.ts';
import { BaoMucDau, KhungPanel } from './KhungPanel.tsx';
import { HanNgan } from './hanNgan.ts';
import { BoLocDoan, Empty, ErrorState, Skeleton } from './ui.tsx';
import { fmtDateGioVn, ngayNgan } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';

export type LoaiLichSu = 'hv' | 'lop' | 'phan-cong' | 'gop-y' | 'nhap-hv' | 'thi-that' | 'o';
export type Truong = { ten: string; cu: string | null; moi: string | null; doiTuong?: string; heThong?: true };
type Muc = { id: number | string; luc: string; nguoi: string; nguon: string | null; lyDo: string | null; truong: Truong[]; khoiPhuc?: true };
type Trang = { dong: Muc[]; tiep: number | null; nhom: { key: string; nhan: string }[]; batDau: string | null };

/** Chữ dài hơn mức này hiện gọn "đã sửa …" + Xem (C22: không buộc đọc hai đoạn dài cạnh nhau). */
const DAI = 120;
/** Nhãn hệ thống (máy chủ đánh `heThong`) dịch theo tiếng của trang; chữ người gõ giữ nguyên. */
const giaTri = (x: Truong, v: string | null) => (v === null ? <i>{t('trống')}</i> : x.heThong ? dich(v) : v);

/** "15/10/26 14:02" giờ Việt Nam (PR-14: một hàm chung `fmtDateGioVn`). */
export const lucNgan = (iso: string): string => fmtDateGioVn(iso);
const ngayVn = ngayNgan;

/** Một trường "trước → sau"; chữ dài → "đã sửa {tên}" + Xem mở hai bản. */
function DongTruong({ x }: { x: Truong }) {
  const [mo, setMo] = useState(false);
  const ten = dich(x.ten);
  if ((x.cu?.length ?? 0) > DAI || (x.moi?.length ?? 0) > DAI) {
    return (
      <li className="break-words">
        <span className="text-slate-400">{ten}:</span>{' '}
        <span className="text-slate-200">{t('đã sửa')}</span>{' '}
        <button type="button" className="link min-h-[44px] appearance-none border-0 bg-transparent p-0 text-sm sm:min-h-0" aria-expanded={mo} onClick={() => setMo(!mo)}>
          {mo ? t('Ẩn') : t('Xem')}
        </button>
        {mo && (
          <div className="mt-1.5 grid gap-1.5 sm:grid-cols-2">
            {([[t('Trước'), x.cu], [t('Sau'), x.moi]] as const).map(([nhan, v]) => (
              <div key={nhan} className="rounded-md border px-2.5 py-2 text-sm" style={{ borderColor: 'var(--line)' }}>
                <div className="text-xs text-slate-500">{nhan}</div>
                <div className={nhan === t('Sau') ? 'text-slate-100' : 'text-slate-400'}>{v ?? <i>{t('trống')}</i>}</div>
              </div>
            ))}
          </div>
        )}
      </li>
    );
  }
  /* OV-15i1: dòng tóm tắt không có trước / sau (vd "Sửa cả lớp · 3 em" — em bạn không được xem chi tiết). */
  if (x.cu === null && x.moi === null) return <li className="break-words text-slate-300">{ten}</li>;
  return (
    <li className="break-words">
      <span className="text-slate-400">{ten}:</span>{' '}
      <span className="text-slate-400">{giaTri(x, x.cu)}</span>
      <span className="sr-only">{t('thành')}</span><span aria-hidden className="px-1 text-slate-500">→</span>
      <span className="font-medium text-slate-100">{giaTri(x, x.moi)}</span>
    </li>
  );
}

/** Lô / Excel / sửa cả lớp: MỘT mục, gọn "n học viên · Xem", mở ra từng em. Một em: tên em đứng đầu các trường. */
export function CacTruong({ ds }: { ds: Truong[] }) {
  const [mo, setMo] = useState(false);
  const nhom = new Map<string, Truong[]>();
  for (const x of ds) nhom.set(x.doiTuong ?? '', [...(nhom.get(x.doiTuong ?? '') ?? []), x]);
  const ds_ = [...nhom];
  const lo = ds_.filter(([k]) => k).length > 1;
  const ve = (ten: string, tr: Truong[]) => (
    <Fragment key={ten}>
      {ten && <div className="mt-1 text-sm font-semibold text-slate-200">{ten}</div>}
      <ul className="m-0 list-none space-y-0.5 p-0 text-sm">{tr.map((x, i) => <DongTruong key={`${x.ten}-${i}`} x={x} />)}</ul>
    </Fragment>
  );
  if (!lo) return <div className="mt-1">{ds_.map(([k, tr]) => ve(k, tr))}</div>;
  return (
    <div className="mt-1">
      <button type="button" className="link min-h-[44px] appearance-none border-0 bg-transparent p-0 text-sm sm:min-h-0" aria-expanded={mo} onClick={() => setMo(!mo)}>
        {t('{n} học viên', { n: ds_.filter(([k]) => k).length })} · {mo ? t('Ẩn') : t('Xem')}
      </button>
      {mo && <div className="mt-1 space-y-1 border-l pl-3" style={{ borderColor: 'var(--line)' }}>{ds_.map(([k, tr]) => ve(k, tr))}</div>}
    </div>
  );
}

/** GD-4c (H4) — MỘT DÒNG LỊCH SỬ: giờ · người · việc · cũ → mới (+ dòng phụ: lý do, tệp, ghi chú) · ô phải (Khôi phục khi có). */
export type DongLs = {
  key: string | number; gio: string; ai: string | null; viec: ReactNode;
  cu?: string | null; moi?: string | null; phu?: (string | null | undefined)[];
  /** Ô phải (vd "Khôi phục bản trước"). */ cuoi?: ReactNode;
};

/** MỘT KIỂU LỊCH SỬ (GD-4c, H4): danh sách dòng `DongLs`, mới nhất trước; `gioiHan` mở sẵn n dòng + "Xem hết n". */
export function DsLichSu({ dong, gioiHan, rong }: { dong: DongLs[]; gioiHan?: number; rong?: string }) {
  const [het, setHet] = useState(false);
  /* S8 (N176 ②): trong Công việc Nhật ký ghi ngày dd/mm/yy như hạn — trang khác giữ dd/mm/yyyy. */
  const ngan = useContext(HanNgan);
  if (!dong.length) return <p className="ls-rong">{rong ?? t('Chưa có thay đổi nào.')}</p>;
  const hien = het || !gioiHan ? dong : dong.slice(0, gioiHan);
  return (
    <>
      <ul className="ls-ds">
        {hien.map((d) => (
          <li key={d.key}>
            <time>{ngan ? d.gio.replace(/\b(\d{2}\/\d{2}\/)\d{2}(\d{2})\b/, '$1$2') : d.gio}</time>
            <span className="min-w-0 break-words">
              {d.ai && <><span className="ai">{d.ai}</span> </>}{d.viec}
              {(d.cu || d.moi) && ' '}
              {d.cu && <span className="cu">{d.cu}</span>}
              {d.cu && d.moi && <><span className="sr-only">{t('thành')}</span><span aria-hidden> → </span></>}
              {d.moi && <span className="moi">{d.moi}</span>}
              {d.phu?.filter(Boolean).map((x, i) => <span key={i} className="phu">{x}</span>)}
            </span>
            <span>{d.cuoi}</span>
          </li>
        ))}
      </ul>
      {gioiHan !== undefined && dong.length > gioiHan && (
        <div className="ls-them">
          <button type="button" className="link min-h-[44px] appearance-none border-0 bg-transparent p-0 text-[13px] sm:min-h-0" onClick={() => setHet((v) => !v)}>
            {het ? t('Thu gọn') : t('Xem hết {length}', { length: dong.length })}
          </button>
        </div>
      )}
    </>
  );
}

/**
 * GẬP "Lịch sử · n" (GD-4c, H4) — vỏ chung quanh `DsLichSu`. `so` = 0: không vẽ (lời 40); `null` = chưa biết số (đọc khi mở) → chỉ "Lịch sử".
 * `onMo`: báo mở / gập (nơi đọc lười gọi API khi mở).
 */
export function LichSuGap({ so, tieuDe, phu, moSan, onMo, menu, muc, className, children }: {
  so: number | null; tieuDe?: string; /** chữ mờ sau tên (CV-2 v30: "Người giao · Theo dõi · Lịch sử") */ phu?: string; moSan?: boolean; onMo?: (mo: boolean) => void; className?: string; children: ReactNode;
  /** L05 (mockup v35 c4): thêm "Lịch sử" vào ⋯ đầu panel — chọn = mở khối này + cuộn tới. Một khối mỗi panel. */ menu?: boolean;
  /** N196: Nhật ký là MỘT MỤC của panel việc — tiêu đề mục chung (`DauMuc`), không viền hộp. */ muc?: boolean;
}) {
  const ref = useRef<HTMLDetailsElement>(null);
  const baoMucDau = useContext(BaoMucDau);
  const coMenu = !!menu && !!baoMucDau && so !== 0;
  useEffect(() => {
    if (!coMenu) return undefined;
    baoMucDau!('lich-su', { key: 'lich-su', nhan: t('Lịch sử'), onChon: () => {
      const el = ref.current; if (!el) return;
      el.open = true; el.scrollIntoView({ block: 'start', behavior: 'smooth' }); el.querySelector('summary')?.focus({ preventScroll: true });
    } });
    return () => baoMucDau!('lich-su', null);
  }, [coMenu, baoMucDau]);
  if (so === 0) return null;
  const ten = tieuDe ?? t('Lịch sử');
  return (
    <details ref={ref} className={`ls${muc ? ' muc-pn' : ''}${className ? ` ${className}` : ''}`} open={moSan} onToggle={onMo ? (e) => onMo(e.currentTarget.open) : undefined}>
      <summary>{muc
        ? <><DauMuc cap="span" chu={ten} so={so} />{phu && <span className="truncate text-[13px] font-normal text-faint">{phu}</span>}
          <MuiChev noi mo={false} cl="ls-chev" /></>
        : <DauLs chu={ten} so={so} phu={phu} />}</summary>
      {children}
    </details>
  );
}
const DauLs = ({ chu, so, phu, mo = false }: { chu: string; /** N590: số = viên tròn; `null` = chưa biết. */ so: number | null; phu?: string; /** chỉ `NutLichSuGap`; trong `<summary>` CSS tự xoay. */ mo?: boolean }) => <>
  <svg className="ls-ic" viewBox="0 0 16 16" aria-hidden><circle cx="8" cy="8" r="5.5" /><path d="M8 5v3l2 1.5" /></svg>
  <span>{chu}</span>{so !== null && <BadgeMo so={so} />}{phu && <span className="truncate text-[13px] font-normal text-faint">{phu}</span>}
  <MuiChev noi nho mo={mo} cl="ls-chev" />
</>;

/**
 * Đầu gập "Lịch sử · n" dạng NÚT (GD-6) — cùng dáng `LichSuGap` khi phần thân phải nằm chỗ khác (tab Ý thức: thân mở dưới cả dòng em, rộng hết bảng).
 * `mo` do nơi gọi giữ; `so` null = chưa biết số (đọc khi mở).
 */
export function NutLichSuGap({ so, mo, nhan, tieuDe, gon = false, onClick }: { /** v44 D6: chữ bấm được, không khung, không biểu tượng đồng hồ. */ gon?: boolean; so: number | null; mo: boolean; nhan: string; tieuDe?: string; onClick: () => void }) {
  const ten = tieuDe ?? t('Lịch sử');
  return (
    <span className={`ls nut-ls ${gon ? 'gon' : ''}`} data-mo={mo ? '' : undefined}>
      <button type="button" aria-expanded={mo} aria-label={`${ten} · ${nhan}`} onClick={onClick}><DauLs mo={mo} chu={ten} so={so} /></button>
    </span>
  );
}

/**
 * OV-15g — LỊCH SỬ THAY ĐỔI (C22, mẫu OV-13j): một panel cho mọi đối tượng (`GET /lich-su?loai=&id=`). Mới nhất trước, mỗi lần lưu một mục:
 * "18/10 14:32 · Người · Nguồn: … · Lý do: …" rồi từng trường trước → sau. Chỉ xem — trừ SUA-LUU-TRU (chủ SP 07/11): Lịch sử thi thật có
 * "Khôi phục bản trước" ở mục máy chủ đánh `khoiPhuc` (nơi gọi truyền `khoiPhuc`; khôi phục xong có toast Hoàn tác).
 * Lọc nhóm trường khi danh sách dài; "Xem thêm" nối trang sau (con trỏ `tiep`); trang cuối báo "Lịch sử bắt đầu ghi từ …" khi đối tượng có trước mốc ghi.
 * Mở từ một panel khác: truyền `quayLai` — panel này THAY nội dung panel đó (không panel chồng panel), ← về đúng panel cũ. 375: toàn màn (KhungPanel).
 */
export function LichSuThayDoi({ loai, id, dong2, quayLai, onClose, khoiPhuc }: {
  loai: LoaiLichSu; id: number; dong2: (string | null | undefined)[];
  quayLai?: { nhan: string; onClick: () => void }; onClose: () => void;
  /** SUA-LUU-TRU: trả về bản trước của mục (id nhật ký) — chỉ Lịch sử thi thật. */
  khoiPhuc?: (auditId: number) => Promise<void>;
}) {
  const [loc, setLoc] = useState('');
  const goc = `/lich-su?loai=${loai}&id=${id}${loc ? `&loc=${loc}` : ''}`;
  const { data, error, loading, reload } = useApi<Trang>(goc, [goc]);
  /* OV-15i1: trang "Xem thêm" gắn bộ lọc đã đọc ra chúng — đổi bộ lọc thì trang cũ (và `tiep` cũ) không còn tính, kể cả trang về muộn. */
  const [themGoc, setThem] = useState<{ goc: string; ds: Trang[] }>({ goc, ds: [] });
  const them = themGoc.goc === goc ? themGoc.ds : [];
  const gocNay = useRef(goc);
  gocNay.current = goc;
  /* `data` ngay sau khi đổi bộ lọc còn là của bộ lọc cũ (useApi đổi ở lần vẽ sau) — chỉ tự đọc tiếp khi `data` đã thuộc bộ lọc này. */
  const dataCua = useRef<string | null>(null);
  useEffect(() => { dataCua.current = goc; }, [data]);   // eslint-disable-line react-hooks/exhaustive-deps
  const [dangTai, setDangTai] = useState(false);
  const [loiThem, setLoiThem] = useState<string | null>(null);
  const [dangKp, setDangKp] = useState<number | string | null>(null);
  const [loiKp, setLoiKp] = useState<{ id: number | string; loi: string } | null>(null);
  const bamKp = async (mid: number | string) => {
    setDangKp(mid); setLoiKp(null);
    try { await khoiPhuc!(Number(mid)); setThem({ goc, ds: [] }); reload(); }
    catch (e) { setLoiKp({ id: mid, loi: (e as Error).message }); } finally { setDangKp(null); }
  };
  useEffect(() => { setLoiThem(null); }, [goc]);

  const ds = [...(data?.dong ?? []), ...them.flatMap((x) => x.dong)];
  const cuoi = them.length ? them[them.length - 1] : data;
  const tiep = cuoi?.tiep ?? null;
  const xemThem = async () => {
    const g = goc;
    if (tiep === null || dataCua.current !== g) return;
    setDangTai(true); setLoiThem(null);
    try {
      const kq = await api.get<Trang>(`${g}&tiep=${tiep}`);
      if (gocNay.current === g) setThem((cu) => ({ goc: g, ds: cu.goc === g ? [...cu.ds, kq] : [kq] }));
    } catch (e) { if (gocNay.current === g) setLoiThem((e as Error).message); } finally { setDangTai(false); }
  };
  /* OV-15i1: đang lọc mà các trang đầu trống nhưng còn trang sau → tự đọc tiếp (tối đa 5 lần, sau đó để nút "Xem thêm") — không báo "Chưa có" sai. */
  useEffect(() => {
    if (data && dataCua.current === goc && !ds.length && tiep !== null && !dangTai && !loiThem && them.length < 5) void xemThem();
  }, [data, themGoc, dangTai]);   // eslint-disable-line react-hooks/exhaustive-deps
  /* Lọc chỉ khi dài (hơn 5 mục, hoặc còn trang sau) hoặc đang lọc — danh sách ngắn đọc thẳng. */
  const nhom = data?.nhom ?? [];
  const coLoc = nhom.length > 1 && (!!loc || ds.length > 5 || tiep !== null);

  return (
    <KhungPanel tieuDe={t('Lịch sử')} quayLai={quayLai} onDong={onClose} dau={{ dong2: dong2.filter(Boolean) }}>
      <div data-hd="lich-su-thay-doi">
        {coLoc && (
          <div className="pt-3">
            <BoLocDoan muc={[{ key: '', nhan: t('Tất cả') }, ...nhom.map((x) => ({ key: x.key, nhan: dich(x.nhan) }))]} value={loc} onChange={setLoc}
              ariaLabel={t('Lọc lịch sử')} />
          </div>
        )}
        {error ? <div className="pt-3"><ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} /></div>
          : loading && !data ? <div className="pt-3"><Skeleton rows={5} /></div>
          : !ds.length ? (tiep === null ? <Empty title={t('Chưa có thay đổi nào')} /> : dangTai ? <div className="pt-3"><Skeleton rows={3} /></div> : null)
          : (
            <ul className="ls-ds -mx-3 mt-3">
              {ds.map((d) => (
                <li key={d.id}>
                  <time>{lucNgan(d.luc)}</time>
                  <div className="min-w-0 break-words">
                    <span className="ai">{dich(d.nguoi)}</span>
                    {d.nguon && <span className="phu">{t('Nguồn')}: {dich(d.nguon)}</span>}
                    {d.lyDo && <span className="phu">{t('Lý do')}: {d.lyDo}</span>}
                    <CacTruong ds={d.truong} />
                    {loiKp?.id === d.id && <span className="mt-1 block text-sm text-bad" role="alert">{loiKp.loi}</span>}
                  </div>
                  <span>
                    {khoiPhuc && d.khoiPhuc && (
                      <button type="button" className="link min-h-[44px] appearance-none border-0 bg-transparent p-0 text-[13px] sm:min-h-0" disabled={dangKp !== null} onClick={() => void bamKp(d.id)}>
                        {dangKp === d.id ? t('Đang lưu…') : t('Khôi phục bản trước')}
                      </button>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          )}
        {loiThem && <p className="mt-2 text-sm text-bad" role="alert">{loiThem}</p>}
        {tiep !== null && (ds.length > 0 || !dangTai) && !error && (
          <div className="py-3">
            <button type="button" className="btn btn-sm min-h-[44px] w-full sm:min-h-0 sm:w-auto" disabled={dangTai} onClick={() => void xemThem()}>
              {dangTai ? t('Đang tải') : t('Xem thêm')}
            </button>
          </div>
        )}
        {tiep === null && cuoi?.batDau && !error && (
          <p className="m-0 border-t py-3 text-[13px] text-slate-500" style={{ borderColor: 'var(--line)' }}>
            {t('Lịch sử bắt đầu ghi từ {ngay}', { ngay: ngayVn(cuoi.batDau) })}
          </p>
        )}
      </div>
    </KhungPanel>
  );
}
