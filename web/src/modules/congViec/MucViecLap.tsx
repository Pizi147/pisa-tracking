import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { api, invalidate } from '../../lib/api.ts';
import { useApi } from '../../lib/useApi.ts';
import { Card, Empty, ErrorState, Skeleton } from '../../ui/ui.tsx';
import { useToast } from '../../ui/Toast.tsx';
import { DauKhan } from '../../ui/BieuTuong.tsx';
import { TenGon } from './TenGon.tsx';
import { chuLich, thuNgay } from '../worklist/LapLai.tsx';
import { boDauPc, ngay, ngayTheoGioVN, type LichLap } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';
import { DaiNhom } from './DanhSachViec.tsx';

type DongLap = { id: number; title: string; khan: boolean; lich: LichLap; lanToi: string | null; dung: boolean; dungLuc: string | null; dungLuot: string | null; nguoi: string | null; nghi: boolean; coNghi: boolean; lop: string | null };
type Ds = { rows: DongLap[] };

/**
 * Mục "Việc lặp" ở Công việc (N640, mockup v83): mọi việc lặp CHÍNH MÌNH tạo, mỗi việc một dòng, bấm dòng là mở form sửa. Việc hiện ra nằm ở đúng hạng mục, không lặp lại ở đây.
 * Đang lặp xếp theo lần tới; Tạm dừng: dừng gần đây đứng trước. Một request khi mở mục.
 */
export function MucViecLap({ chon, onMo, onTao, onDem }: { chon: number | null; onMo: (id: number) => void; onTao: () => void; onDem: (d: { dang: number; dung: number } | null) => void }) {
  const toast = useToast();
  const { data, error, loading, reload, setData } = useApi<Ds>('/viec-lap');
  const [tim, setTim] = useState(''), [gap, setGap] = useState<Record<string, boolean>>({});
  const ds = data?.rows ?? [], dang = ds.filter((x) => !x.dung), dung = ds.filter((x) => x.dung).sort((a, b) => (b.dungLuc ?? '').localeCompare(a.dungLuc ?? ''));
  useEffect(() => { onDem(data ? { dang: dang.length, dung: dung.length } : null); }, [data]);   // eslint-disable-line react-hooks/exhaustive-deps
  /* Mở khung phải thì mọi dòng cao lên: danh sách dài, dòng vừa bấm trôi khỏi màn. */
  const goc = useRef<HTMLDivElement>(null), coDs = !!data;
  useEffect(() => { goc.current?.querySelector('.dang-chon')?.scrollIntoView({ block: 'nearest' }); }, [chon, coDs]);
  const goi = async (b: object) => { const r = await api.post<Ds>('/viec-lap/dung', b); setData(r, true); invalidate('/viec-lap/'); return r; };
  const luotCuoi = (rows: readonly DongLap[]) => rows.map((x) => x.dungLuot).filter((x): x is string => !!x).sort().pop() ?? null;
  const luot = luotCuoi(dung), cungLuot = dung.filter((x) => luot && x.dungLuot === luot);
  const key = 'viec-lap-dung-het';
  const lam = async (chu: string, lam1: () => Promise<Ds>, dao: (r: Ds) => object) => {
    try {
      const r = await lam1();
      toast.hoanTac(chu, () => { goi(dao(r)).then(() => toast.push('ok', t('Đã hoàn tác'), { key }), (e: any) => toast.push('error', e?.message ?? t('Chưa hoàn tác được — thử lại.'), { key })); }, { key });
    } catch (e: any) { toast.push('error', e?.message ?? t('Không lưu được'), { key }); }
  };
  if (error) return <Card><ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} /></Card>;
  if (loading && !data) return <Card><Skeleton rows={6} /></Card>;
  if (!ds.length) return <Card><Empty title={t('Chưa có việc lặp')} hint={t('Giao việc rồi chọn Lặp lại. Mẫu nằm ở đây để sửa, việc hiện ra ở đúng hạng mục.')} action={<button type="button" className="btn btn-sm" onClick={onTao}>{t('Tạo việc lặp')}</button>} /></Card>;
  const q = boDauPc(tim), khop = (x: DongLap) => !q || boDauPc([x.title, x.nguoi, chuLich(x.lich), x.lop].filter(Boolean).join(' ')).includes(q);
  const nhom = [{ k: 'dang', nhan: t('Đang lặp'), ds: dang.filter(khop) }, { k: 'dung', nhan: t('Tạm dừng'), ds: dung.filter(khop) }].filter((x) => x.ds.length);
  return (
    <div ref={goc} className="space-y-3">
      <div className="flex items-center gap-2">
        <label className="cv-tim relative min-w-[200px] grow-0 basis-[300px]">
          <svg aria-hidden viewBox="0 0 16 16" className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 fill-none stroke-current text-dim" strokeWidth={1.6} strokeLinecap="round"><circle cx="7" cy="7" r="4.5" /><path d="m10.5 10.5 3 3" /></svg>
          <input type="search" className="field h-9 w-full text-ellipsis pl-8 pr-2 text-[14px]" value={tim} placeholder={t('Tìm việc, người, lớp')} aria-label={t('Tìm việc, người, lớp')} onChange={(e) => setTim(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Escape' && tim) { e.preventDefault(); setTim(''); } }} />
        </label>
        <span className="ml-auto flex items-center gap-2">
          {cungLuot.length > 0 && <button type="button" className="btn btn-primary h-9" onClick={() => void lam(t('Đã tiếp tục {n} việc lặp', { n: cungLuot.length }), () => goi({ dung: false, luot }), () => ({ dung: true, chi: cungLuot.map((x) => x.id) }))}>{t('Tiếp tục {n} việc', { n: cungLuot.length })}</button>}
          {dang.length > 1 && <button type="button" className="btn h-9" onClick={() => void lam(t('Đã tạm dừng {n} việc lặp · việc đang mở giữ nguyên', { n: dang.length }), () => goi({ dung: true }), (r) => ({ dung: false, luot: luotCuoi(r.rows), hoanTac: true }))}>{t('Tạm dừng tất cả')}</button>}
        </span>
      </div>
      {!nhom.length ? <Card><Empty title={t('Không có việc lặp nào khớp')} action={<button type="button" className="btn btn-sm" onClick={() => setTim('')}>{t('Xoá tìm')}</button>} /></Card> : (
        <div className="cvA-cq"><div className="cvA co-pt cvA-mot kl-ds" style={{ '--lop-ch': Math.max(3, ...ds.map((x) => x.lop?.length ?? 0)) } as CSSProperties}>
          <div className="cv-cot-dau" aria-hidden><span>{t('Lớp')}</span><span>{t('Việc')}</span><span>{t('Lịch')}</span><span>{t('Phụ trách')}</span><span>{t('Lần tới')}</span></div>
          {nhom.map((n) => (
            <section key={n.k} className="card cvA-sub overflow-clip p-0" aria-label={n.nhan}>
              <DaiNhom nhan={n.nhan} so={n.ds.length} mo={!gap[n.k]} onMo={() => setGap((g) => ({ ...g, [n.k]: !g[n.k] }))} dieuKhien={gap[n.k] ? undefined : `lap-${n.k}`} />
              {!gap[n.k] && <ul id={`lap-${n.k}`} className="cvA-sub">{n.ds.map((x) => { const nghi = x.coNghi && (x.nghi ? t('đã nghỉ') : t('việc con có người nghỉ')); return (
                <li key={x.id} className="cvA-sub"><div onClick={() => onMo(x.id)} className={`cvA-v ${x.id === chon ? 'dang-chon' : ''}`}>
                  <span className="cvA-lop">{x.lop}</span>
                  <span className="cvA-ai"><button type="button" className="cvA-ten" title={x.title} aria-current={x.id === chon ? 'true' : undefined} onClick={(e) => { e.stopPropagation(); onMo(x.id); }}><span>{x.title}</span></button>{x.khan && <DauKhan />}</span>
                  <span className="cvA-ct" title={`${chuLich(x.lich)} ${x.lich.gio}`}><span className="cv-kt"><span className="cv-ten-viec">{chuLich(x.lich)}</span> <span className="tabular-nums">{x.lich.gio}</span></span></span>
                  <span className="cvA-pt" title={[x.nguoi, nghi].filter(Boolean).join(' · ') || undefined}>{nghi && <><span className="kl-nghi">{nghi}</span> </>}<TenGon ten={x.nguoi ?? ''} /></span>
                  <span className="cvA-hn"><span className={x.dung ? 'font-normal text-dim' : undefined}>{x.dung ? t('dừng {ngay}', { ngay: ngay(ngayTheoGioVN(x.dungLuc)) }) : x.lanToi && thuNgay(x.lanToi)}</span></span>
                </div></li>); })}</ul>}
            </section>
          ))}
        </div></div>
      )}
    </div>
  );
}
