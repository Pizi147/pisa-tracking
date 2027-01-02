import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApi } from '../../lib/useApi.ts';
import { KhungPanel } from '../../ui/KhungPanel.tsx';
import { dauViec } from '../../ui/KhuonViec.tsx';
import { ErrorState, Skeleton } from '../../ui/ui.tsx';
import { O_TRONG, BUOC_CL, duongHoSoHocVien, tenBuocTuyen, tenMon, tuanLich } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { duongGiaoViec, useHn, type KhoiGv } from './KhoiGiaoViec.tsx';
import { ThanViec, chanViec } from './KhungViecChung.tsx';
import { chiXemAi } from './KhoiEmBaoPh.tsx';
import { DauMuc } from '../../ui/DauMuc.tsx';
import type { Tuyen } from '../yThuc/kieu.ts';
import type { WorkItem } from '../worklist/WorkList.tsx';
/** `GET /giao-viec/nhan_tin/:id` — khối giao việc + bảng em / cặp GV (`xemNhanTin`, máy chủ LPB-0) + tuyến (Đổi GV: một tuyến · Chuyển lớp: tuyến LÔ qua khung việc chính — PR-28 RC01). */
type DongEm = { lenhId: number; studentId: number; ten: string; ma?: string; lopCu: { id: number; code: string }; lopMoi: { id: number; code: string } | null; tuan: string;
  trangThai: 'cho' | 'da_chuyen' | 'huy' | 'roi' };
type GvLopMoi = { lop: { id: number; code: string }; gv: { mon: string; ten: string }[] };
type DongDoi = { doiId: number; khoa: string; ct: string | null; gvCu: string | null; gvMoi: string | null; hieuLuc: string; trangThai: string };
type NhanTin = { id: number; loai: 'chuyen_lop' | 'doi_gv'; lop: { id: number; code: string }; trangThai: 'mo' | 'xong' | 'bo';
  xong: { nguoi: string | null; luc: string } | null; coTheXacNhan: boolean; coTheMoLai: boolean; em: DongEm[]; gvLopMoi?: GvLopMoi[]; doi: DongDoi[] };
/* Loại khối `nhan_tin` chưa có trong `LoaiGiao` của web (TabTheoDoi — PR TUYEN-3 đang mở) — đường đi qua `DUONG`. */
const DUONG = (id: number) => duongGiaoViec('nhan_tin' as KhoiGv['loai'], id);
type KhoiNhanTin = KhoiGv & { nhanTin: NhanTin; tuyen?: Tuyen | null };

/** N249 (chủ SP 16/12): BPXL chỉ cần GV lớp mới + HV vào khi nào — bảng Học viên · Vào tuần (bỏ cột lịch). */
/* PTA 16/12: cột thứ hai của hai bảng (GV lớp mới · Học viên) cùng một mốc ~40 % bề ngang — không dồn hai mép; 375: mốc 50 % (tên HV / GV không xuống dòng). */
const LUOI_EM = 'grid-cols-2 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]';
const LUOI_GV = LUOI_EM;
const LUOI_3 = 'sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_max-content]';

/**
 * NHẬN THÔNG TIN (LPB-2a — N73 ① ②, N77; mockup v28 L3a–L3f · L4a–L4b): việc BPXL "Nhận thông tin · Chuyển lớp" (một việc mỗi LỚP ĐÍCH) / "· Đổi GV" (một lần lưu × lớp).
 * Khuôn chung (`ThanViec`), phần riêng: GV lớp mới + bảng em (Học viên · Vào tuần — N249) hoặc bảng cặp GV (Đổi GV).
 * Máy chủ quyết mọi cờ (`coTheXacNhan`, `coTheMoLai`, quyền khối) — web không tự suy.
 */
export function PanelNhanTin({ it, onDong, onDaLam, onTiep }: { it: WorkItem; onDong: () => void; onDaLam: () => void; onTiep: (() => void) | null }) {
  const hn = useHn();
  const id = Number(it.key.slice(it.key.lastIndexOf(':') + 1)) || null;
  const { data, error, reload } = useApi<KhoiNhanTin>(id ? DUONG(id) : null, [id]);
  const [ban, setBan] = useState<KhoiNhanTin | null>(null);
  useEffect(() => setBan(null), [data]);
  const g = ban ?? data ?? null;
  const nt = g?.nhanTin;
  const loaiChu = nt ? (nt.loai === 'doi_gv' ? t('Đổi GV') : t('Chuyển lớp')) : null;
  /* PR-28 (v41 A5 / A6, N240): lớp đích lấy từ bảng em (một việc có thể gộp hai lớp đích cùng BPXL); "Từ lớp" lên dòng meta, không còn cột. */
  const cacLop = (k: 'lopCu' | 'lopMoi') => [...new Set((nt?.em ?? []).map((e) => e[k]?.code).filter(Boolean))].join(', ');
  const lopDich = nt ? (nt.loai === 'chuyen_lop' && cacLop('lopMoi')) || nt.lop.code : null;
  const ngCanh = nt ? (nt.loai === 'doi_gv'
    ? [t('{n} môn', { n: nt.doi.length }), nt.doi[0] ? t('từ {tuan}', { tuan: tuanLich(nt.doi[0].hieuLuc, hn) }) : null].filter(Boolean).join(' · ')
    : [cacLop('lopCu') ? t('từ {lop}', { lop: cacLop('lopCu') }) : null, t('{n} HV', { n: nt.em.length })].filter(Boolean).join(' · ')) : null;
  /* PR-28 RC08: Chuyển lớp — lớp + số HV đã ở tiêu đề → dòng phụ chỉ "Chuyển lớp · từ {lớp cũ}"; tuần vào ở bảng HV (N493). */
  const laCl = nt?.loai === 'chuyen_lop';
  const dau = dauViec({ lop: laCl ? null : lopDich ?? it.classCode, ngCanh: (laCl
    ? [loaiChu, cacLop('lopCu') ? t('từ {lop}', { lop: cacLop('lopCu') }) : null]
    : [loaiChu, ngCanh]).filter(Boolean).join(' · ') || null });

  /* KC-1: ghép lên bản đang hiện (lần đổi đầu `ban` còn null — trước đây mất, được che bởi tải lại khi đổi thuộc tính). */
  const datKhoi = (k: KhoiGv) => setBan((cu) => { const goc = cu ?? data; return goc ? { ...goc, ...k } : goc; });

  /* PR-28 RC08 (một khái niệm một tên): tiêu đề = tên bước "Nhận thông tin" trong Tuyến + lớp + số HV (mockup v41 A5 / A6). */
  const soLopDich = new Set((nt?.em ?? []).map((e) => e.lopMoi?.id).filter(Boolean)).size;
  /* PR-28 RC08: tiêu đề = tên bước trong Tuyến (`tenBuocTuyen`, cùng hàm máy chủ) · lớp · n HV (mỗi cụm một dòng ở 375: "CP FT 150", "13 HV"). */
  const duoiCl = laCl ? [soLopDich > 1 ? t('{n} lớp', { n: soLopDich }) : lopDich, t('{n} HV', { n: nt!.em.length })].filter(Boolean).map((x) => x!.replace(/ /g, '\u00a0')) : [];
  const tieuDe = laCl ? [dich(tenBuocTuyen(BUOC_CL.bpxl)).replace(/ /g, '\u00a0'), ...duoiCl].join(' · ') : t('Nhận thông tin');
  if (error) return <KhungPanel tieuDe={tieuDe} dau={dau} onDong={onDong}><ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} /></KhungPanel>;
  if (!g || !nt) return <KhungPanel tieuDe={tieuDe} dau={dau} onDong={onDong}><div className="pt-3"><Skeleton rows={6} /></div></KhungPanel>;

  const dong = nt.trangThai === 'bo' ? `${t('Việc đã đóng')} · ${nt.loai === 'doi_gv' ? t('lịch đổi GV đã huỷ') : t('không còn HV chuyển vào lớp')}` : null;
  return (
    <KhungPanel tieuDe={tieuDe} dau={laCl ? { ...dau, ten: dich(tenBuocTuyen(BUOC_CL.bpxl)), duoiTen: <span>{duoiCl.map((x) => `· ${x}`).join(' ')}</span> } : dau} onDong={onDong} chan={chanViec({ onDong, onTiep, xem: dong ?? (g.hoanThanh?.coThe ? null : chiXemAi(g)) })}>
      <div className="pt-4">
        <ThanViec gv={{ g, reload, dat: datKhoi }} mo={nt.trangThai === 'mo'} onDaDoi={() => { reload(); onDaLam(); }}
          rieng={nt.loai === 'doi_gv' ? <BangDoi doi={nt.doi} hn={hn} /> : <><BangGvMoi ds={nt.gvLopMoi ?? []} /><BangEm em={nt.em} hn={hn} /></>} />
      </div>
    </KhungPanel>
  );
}

/** N249: GV lớp mới — GVCN rồi từng môn, mỗi người một dòng "môn · tên"; nhiều lớp đích → một nhóm mỗi lớp. */
function BangGvMoi({ ds }: { ds: GvLopMoi[] }) {
  if (!ds.length) return null;
  const nhieu = ds.length > 1;
  return (
    <section className="flex flex-col gap-2" aria-label={t('GV lớp mới')}>
      <DauMuc chu={t('GV lớp mới')} />
      <div role="table" aria-label={t('GV lớp mới')} className="overflow-hidden rounded-khung border text-sm" style={{ borderColor: 'var(--line)' }}>
        {ds.map((l, i) => (
          <div key={l.lop.id} role="rowgroup" aria-label={l.lop.code}>
            {nhieu && <div role="row" className={`flex min-h-[36px] items-center px-3.5 text-[13px] font-bold ${i ? 'border-t' : ''}`} style={{ borderColor: 'var(--line)', background: 'color-mix(in srgb, var(--surface-2) 60%, transparent)' }}><span role="cell">{l.lop.code}</span></div>}
            {l.gv.length ? l.gv.map((g, j) => (
              <div key={`${g.mon}:${g.ten}`} role="row" className={`grid min-h-[44px] items-center gap-x-4 px-3.5 py-1.5 ${LUOI_GV} ${i || j || nhieu ? 'border-t' : ''}`} style={{ borderColor: 'var(--line)' }}>
                <span role="cell" className="font-semibold">{dich(g.mon)}</span><span role="cell" className="min-w-0 break-words">{g.ten}</span>
              </div>
            )) : <div role="row" className={`flex min-h-[44px] items-center px-3.5 text-dim ${i || nhieu ? 'border-t' : ''}`} style={{ borderColor: 'var(--line)' }}><span role="cell">{t('Lớp chưa có GV')}</span></div>}
          </div>
        ))}
      </div>
    </section>
  );
}

/**
 * Bảng em chuyển vào (PR-28 + N249): Học viên (mã HV dưới tên; gộp nhiều lớp cũ → thêm "từ lớp") · Vào tuần. Hai lớp đích cùng BPXL (N240) → nhóm theo lớp đích ("MB BE 05 · 4 HV").
 */
function BangEm({ em, hn }: { em: DongEm[]; hn: string }) {
  if (!em.length) return <p className="m-0 text-sm text-dim">{t('Không còn HV nào trong việc này.')}</p>;
  const nhom = [...em.reduce((m, e) => m.set(e.lopMoi?.code ?? O_TRONG, [...(m.get(e.lopMoi?.code ?? O_TRONG) ?? []), e]), new Map<string, DongEm[]>())];
  /* Mọi HV cùng tuần, không ai huỷ / rời: tuần ở đầu bảng, không lặp từng dòng (N627). */
  const chung = em.every((e) => e.tuan === em[0].tuan && e.trangThai !== 'huy' && e.trangThai !== 'roi') ? em[0].tuan : null;
  const nhieuLopCu = new Set(em.map((e) => e.lopCu.id)).size > 1;
  const dong = (e: DongEm) => (
    <div key={e.lenhId} role="row" className={`grid min-h-[52px] items-center gap-x-4 gap-y-1 border-t px-3.5 py-1.5 ${LUOI_EM} ${e.trangThai === 'huy' || e.trangThai === 'roi' ? 'opacity-60' : ''}`} style={{ borderColor: 'var(--line)' }}>
      <span role="cell" className="grid min-w-0 gap-0.5">
        <Link to={duongHoSoHocVien(e.studentId)} className="ten-hv min-w-0 break-words font-semibold text-[color:var(--text)] di-trang no-underline max-sm:inline-flex max-sm:min-h-[44px] max-sm:items-center">{e.ten}</Link>
        {(e.ma || nhieuLopCu) && <small className="text-[13px] text-dim">{[e.ma, nhieuLopCu ? t('từ {lop}', { lop: e.lopCu.code }) : null].filter(Boolean).join(' · ')}</small>}
      </span>
      {!chung && <span role="cell" className="text-[14px] tabular-nums max-sm:text-[13px]">
        {e.trangThai === 'huy' ? <span className="text-dim">{t('đã huỷ chuyển')}</span> : e.trangThai === 'roi' ? <span className="text-dim">{t('đã đổi lớp chuyển đến')}</span>
          : tuanLich(e.tuan, hn)}
      </span>}
    </div>
  );
  return (
    <section className="flex flex-col gap-2" aria-label={t('Học viên')}>
      <DauMuc chu={t('Học viên')} phai={chung && <span className="text-[13px] font-medium text-dim">{t('vào {tuan}', { tuan: tuanLich(chung, hn) })}</span>} />
      <div role="table" aria-label={t('Học viên chuyển lớp')} className="overflow-hidden rounded-khung border text-sm" style={{ borderColor: 'var(--line)' }}>
        <div role="row" className={`grid h-9 items-center gap-x-4 px-3.5 text-xs font-semibold text-faint ${LUOI_EM}`}>
          <span role="columnheader">{t('Học viên')}</span>{!chung && <span role="columnheader">{t('Vào tuần')}</span>}
        </div>
        {nhom.length > 1 ? nhom.map(([lop, ds]) => (
          <div key={lop} role="rowgroup" aria-label={lop}>
            <div role="row" className="flex min-h-[36px] items-baseline gap-2 border-t px-3.5 pb-1.5 pt-2 text-[13px] font-bold" style={{ borderColor: 'var(--line)', background: 'color-mix(in srgb, var(--surface-2) 60%, transparent)' }}>
              <span role="cell">{lop} <span className="font-medium text-dim">· {t('{n} HV', { n: ds.length })}</span></span>
            </div>
            {ds.map(dong)}
          </div>
        )) : em.map(dong)}
      </div>
    </section>
  );
}

/** Bảng cặp GV đổi (mockup v28 L4a, 3 cột): Môn / kỹ năng · Giáo viên cũ → mới · Hiệu lực (một lần lưu một hiệu lực). */
function BangDoi({ doi, hn }: { doi: DongDoi[]; hn: string }) {
  if (!doi.length) return null;
  const anTuan = doi.every((d) => d.trangThai !== 'huy' && d.hieuLuc === doi[0].hieuLuc);   // tuần đã ở đầu panel
  return (
    <div role="table" aria-label={t('Giáo viên đổi')} className="overflow-hidden rounded-khung border text-sm" style={{ borderColor: 'var(--line)' }}>
      <div role="row" className={`grid h-9 items-center gap-x-4 px-3.5 text-xs font-semibold text-faint max-sm:hidden ${LUOI_3}`}>
        <span role="columnheader">{t('Môn / kỹ năng')}</span><span role="columnheader">{t('Giáo viên')}</span>{!anTuan && <span role="columnheader" className="justify-self-end">{t('Hiệu lực')}</span>}
      </div>
      {doi.map((d) => (
        <div key={d.doiId} role="row" className={`grid min-h-[48px] grid-cols-[minmax(0,1fr)_max-content] items-center gap-x-4 gap-y-0.5 border-t px-3.5 py-1.5 ${LUOI_3}`} style={{ borderColor: 'var(--line)' }}>
          <span role="cell" className="font-semibold">{d.khoa === 'gvcn' ? t('GVCN') : tenMon(d.ct, d.khoa)}</span>
          <span role="cell" className="min-w-0 max-sm:col-span-2 max-sm:row-start-2">{d.gvCu ?? O_TRONG} <span aria-hidden className="text-dim">→</span><span className="sr-only">{t('sang')}</span> <b className="font-semibold">{d.gvMoi ?? O_TRONG}</b></span>
          {!anTuan && <span role="cell" className="justify-self-end tabular-nums max-sm:col-start-2 max-sm:row-start-1">{d.trangThai === 'huy' ? t('đã huỷ') : tuanLich(d.hieuLuc, hn)}</span>}
        </div>
      ))}
    </div>
  );
}
