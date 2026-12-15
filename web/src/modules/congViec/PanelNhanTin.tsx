import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api.ts';
import { useApi } from '../../lib/useApi.ts';
import { KhungPanel } from '../../ui/KhungPanel.tsx';
import { dauViec } from '../../ui/KhuonViec.tsx';
import { DsLichSu, LichSuGap } from '../../ui/LichSuThayDoi.tsx';
import { useToast } from '../../ui/Toast.tsx';
import { ErrorState, Skeleton } from '../../ui/ui.tsx';
import { BUOC_CL, duongHoSoHocVien, tenBuocTuyen, tenMon, tuanLich } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { KhoiGiaoViec, dongLichSuGiao, duongGiaoViec, useHn, type KhoiGv } from './KhoiGiaoViec.tsx';
import { MucViecCon } from './MucViecCon.tsx';
import { lucVn } from './gioVn.ts';
import { DauMuc } from '../../ui/DauMuc.tsx';
import type { Tuyen } from '../yThuc/kieu.ts';
import type { WorkItem } from '../worklist/WorkList.tsx';

import { BinhLuanViec } from './BinhLuanViec.tsx';
/** `GET /giao-viec/nhan_tin/:id` — khối giao việc + bảng em / cặp GV (`xemNhanTin`, máy chủ LPB-0) + tuyến (Đổi GV: một tuyến · Chuyển lớp: tuyến LÔ qua khung việc chính — PR-28 RC01). */
type DongEm = { lenhId: number; studentId: number; ten: string; ma?: string; lopCu: { id: number; code: string }; lopMoi: { id: number; code: string } | null; tuan: string;
  trangThai: 'cho' | 'da_chuyen' | 'huy' | 'roi' };
type GvLopMoi = { lop: { id: number; code: string }; gv: { mon: string; ten: string }[] };
type DongDoi = { doiId: number; khoa: string; gvCu: string | null; gvMoi: string | null; hieuLuc: string; trangThai: string };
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
 * Khối Phụ trách · Hạn · Theo dõi (`KhoiGiaoViec`) → GV lớp mới + bảng em (Học viên · Vào tuần — N249) hoặc bảng cặp GV (Đổi GV) → Việc con → Lịch sử. Chân: một nút "Xác nhận đã nhận" (không ô nhập); xong → "Đã xác nhận · ai · lúc" + Hoàn tác ở toast.
 * Máy chủ quyết mọi cờ (`coTheXacNhan`, `coTheMoLai`, quyền khối) — web không tự suy.
 */
export function PanelNhanTin({ it, onDong, onDaLam, onTiep }: { it: WorkItem; onDong: () => void; onDaLam: () => void; onTiep: (() => void) | null }) {
  const hn = useHn();
  const toast = useToast();
  const id = Number(it.key.slice(it.key.lastIndexOf(':') + 1)) || null;
  const { data, error, reload } = useApi<KhoiNhanTin>(id ? DUONG(id) : null, [id]);
  const [ban, setBan] = useState<KhoiNhanTin | null>(null);
  useEffect(() => setBan(null), [data]);
  const g = ban ?? data ?? null;
  const [dang, setDang] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const nt = g?.nhanTin;
  const loaiChu = nt ? (nt.loai === 'doi_gv' ? t('Đổi GV') : t('Chuyển lớp')) : null;
  const tuanVao = nt?.loai === 'chuyen_lop' ? [...new Set(nt.em.filter((e) => e.trangThai !== 'huy').map((e) => e.tuan))] : [];
  /* PR-28 (v41 A5 / A6, N240): lớp đích lấy từ bảng em (một việc có thể gộp hai lớp đích cùng BPXL); "Từ lớp" lên dòng meta, không còn cột. */
  const cacLop = (k: 'lopCu' | 'lopMoi') => [...new Set((nt?.em ?? []).map((e) => e[k]?.code).filter(Boolean))].join(', ');
  const lopDich = nt ? (nt.loai === 'chuyen_lop' && cacLop('lopMoi')) || nt.lop.code : null;
  const ngCanh = nt ? (nt.loai === 'doi_gv'
    ? [t('{n} môn', { n: nt.doi.length }), nt.doi[0] ? t('từ {tuan}', { tuan: tuanLich(nt.doi[0].hieuLuc, hn) }) : null].filter(Boolean).join(' · ')
    : [cacLop('lopCu') ? t('từ {lop}', { lop: cacLop('lopCu') }) : null, t('{n} HV', { n: nt.em.length }), tuanVao.length === 1 ? t('vào {tuan}', { tuan: tuanLich(tuanVao[0], hn) }) : null].filter(Boolean).join(' · ')) : null;
  /* N137: Mô tả điền sẵn = thông tin cần nắm (việc đơn: Mô tả + xác nhận đã nắm). */
  const moTaNt = nt ? t('Nắm thông tin {loai} của **{lop}**: {chi}.', { loai: loaiChu!.toLowerCase(), lop: lopDich ?? '', chi: ngCanh ?? '' }) : null;
  /* PR-28 RC08: Chuyển lớp — lớp + số HV đã ở tiêu đề → dòng phụ chỉ "Chuyển lớp · từ {lớp cũ} · vào {tuần}" (mockup v41 A5). */
  const laCl = nt?.loai === 'chuyen_lop';
  const dau = dauViec({ lop: laCl ? null : lopDich ?? it.classCode, ngCanh: (laCl
    ? [loaiChu, cacLop('lopCu') ? t('từ {lop}', { lop: cacLop('lopCu') }) : null, tuanVao.length === 1 ? t('vào {tuan}', { tuan: tuanLich(tuanVao[0], hn) }).replace(/ /g, '\u00a0') : null]
    : [loaiChu, ngCanh]).filter(Boolean).join(' · ') || null });

  /* KC-1: ghép lên bản đang hiện (lần đổi đầu `ban` còn null — trước đây mất, được che bởi tải lại khi đổi thuộc tính). */
  const datKhoi = (k: KhoiGv) => setBan((cu) => { const goc = cu ?? data; return goc ? { ...goc, ...k } : goc; });
  const hoanTac = async () => {
    try { setBan(await api.post<KhoiNhanTin>(`${DUONG(id!)}/mo-lai`)); onDaLam(); toast.push('ok', t('Đã hoàn tác')); }
    catch (e: any) { toast.push('error', e?.message ?? t('Không lưu được')); reload(); }
  };
  const xacNhan = async () => {
    setDang(true); setLoi(null);
    try {
      const moi = await api.post<KhoiNhanTin>(`${DUONG(id!)}/xac-nhan`);
      setBan({ ...moi, tuyen: g?.tuyen });
      onDaLam();
      toast.push('ok', t('Đã xác nhận · {lop} · {ngCanh}', { lop: moi.nhanTin.lop.code, ngCanh: ngCanh ?? '' }), { hanhDong: { nhan: t('Hoàn tác'), onBam: () => void hoanTac() } });
    } catch (e: any) { setLoi(e?.message ?? t('Không lưu được')); if (e?.status === 409) reload(); } finally { setDang(false); }
  };

  /* PR-28 RC08 (một khái niệm một tên): tiêu đề = tên bước "Nhận thông tin" trong Tuyến + lớp + số HV (mockup v41 A5 / A6). */
  const soLopDich = new Set((nt?.em ?? []).map((e) => e.lopMoi?.id).filter(Boolean)).size;
  /* PR-28 RC08: tiêu đề = tên bước trong Tuyến (`tenBuocTuyen`, cùng hàm máy chủ) · lớp · n HV (mỗi cụm một dòng ở 375: "CP FT 150", "13 HV"). */
  const tieuDe = laCl ? [dich(tenBuocTuyen(BUOC_CL.bpxl)), soLopDich > 1 ? t('{n} lớp', { n: soLopDich }) : lopDich, t('{n} HV', { n: nt!.em.length })].filter(Boolean).map((x) => x!.replace(/ /g, '\u00a0')).join(' · ') : t('Nhận thông tin');
  if (error) return <KhungPanel tieuDe={tieuDe} dau={dau} onDong={onDong}><ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} /></KhungPanel>;
  if (!g || !nt) return <KhungPanel tieuDe={tieuDe} dau={dau} onDong={onDong}><div className="pt-3"><Skeleton rows={6} /></div></KhungPanel>;

  const viecTiep = onTiep ? <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-[36px]" onClick={onTiep}>{t('Việc tiếp ›')}</button> : undefined;
  /* CV-2 (N105, N113): Nhận thông tin có nút trạng thái ở khối đầu (Đang làm ⇄ Hoàn thành = xác nhận / mở lại) — chân chỉ còn Đóng · Việc tiếp. */
  const chan = g.hoanThanh ? { huy: { nhan: t('Đóng'), onClick: onDong }, chinh: viecTiep }
    : nt.trangThai === 'mo' && nt.coTheXacNhan
    ? { huy: { nhan: t('Đóng'), onClick: onDong },
        trai: loi ? <span className="text-bad" role="alert">⚠ {loi} · {t('bấm lại')}</span> : undefined,
        chinh: <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-[36px]" disabled={dang} onClick={() => void xacNhan()}>{dang ? t('Đang lưu…') : t('Xác nhận đã nhận')}</button> }
    : nt.trangThai === 'xong'
      ? { huy: { nhan: t('Đóng'), onClick: onDong }, chinh: viecTiep,
          trai: <span className="text-ok">✓ {t('Đã xác nhận')}{nt.xong?.nguoi ? ` · ${nt.xong.nguoi}` : ''}{nt.xong?.luc ? ` · ${lucVn(nt.xong.luc)}` : ''}</span> }
      : { huy: { nhan: t('Đóng'), onClick: onDong }, chinh: viecTiep };
  const lichSu = dongLichSuGiao(g, hn).sort((a, b) => b.luc.localeCompare(a.luc));
  return (
    <KhungPanel tieuDe={tieuDe} dau={dau} onDong={onDong} chan={chan}>
      <div className="flex flex-col gap-4 pt-4">
        {nt.trangThai === 'bo' && (
          <div role="status" className="flex min-h-[40px] items-center rounded-lg px-3 py-1.5 text-sm" style={{ background: 'var(--surface-2)' }}>
            <b className="font-semibold">{t('Việc đã đóng')}</b><span className="text-dim">&nbsp;· {nt.loai === 'doi_gv' ? t('lịch đổi GV đã huỷ') : t('không còn HV chuyển vào lớp')}</span>
          </div>
        )}
        <KhoiGiaoViec g={g} mo={nt.trangThai === 'mo'} dat={datKhoi} moTaMacDinh={moTaNt} reload={reload} onDaDoi={() => { reload(); onDaLam(); }} />
        {/* PR-28 ([XM]① N247, mockup v41): nội dung làm (bảng em / cặp GV) TRƯỚC Tuyến; Tuyến = MỘT khối (chuyển lớp: tuyến lô của khung việc chính, bước Nhận thông tin = "Việc này"). */}
        {nt.loai === 'doi_gv'
          ? <BangDoi doi={nt.doi} hn={hn} />
          : <><BangGvMoi ds={nt.gvLopMoi ?? []} /><BangEm em={nt.em} hn={hn} /></>}
        <MucViecCon g={g} onDoi={reload} />
        <BinhLuanViec loai={g.loai} id={g.id} />
        <LichSuGap menu muc so={lichSu.length || null} tieuDe={t('Nhật ký')} phu={t('Người giao · Theo dõi · Lịch sử')}>
          <DsLichSu dong={lichSu.map((l, i) => ({ key: i, gio: lucVn(l.luc), ai: l.nguoi, viec: l.tieu, phu: l.phu }))} />
        </LichSuGap>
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
      <div role="table" aria-label={t('GV lớp mới')} className="overflow-hidden rounded-[10px] border text-sm" style={{ borderColor: 'var(--line)' }}>
        {ds.map((l, i) => (
          <div key={l.lop.id} role="rowgroup" aria-label={l.lop.code}>
            {nhieu && <div role="row" className={`flex min-h-[36px] items-center px-3.5 text-[13px] font-bold ${i ? 'border-t' : ''}`} style={{ borderColor: 'var(--line)', background: 'color-mix(in srgb, var(--surface-2) 60%, transparent)' }}><span role="cell">{l.lop.code}</span></div>}
            {l.gv.length ? l.gv.map((g, j) => (
              <div key={`${g.mon}:${g.ten}`} role="row" className={`grid min-h-[44px] items-center gap-x-4 px-3.5 py-1.5 ${LUOI_GV} ${i || j || nhieu ? 'border-t' : ''}`} style={{ borderColor: 'var(--line)' }}>
                <span role="cell" className="font-semibold">{g.mon}</span><span role="cell" className="min-w-0 break-words">{g.ten}</span>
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
  const nhom = [...em.reduce((m, e) => m.set(e.lopMoi?.code ?? '—', [...(m.get(e.lopMoi?.code ?? '—') ?? []), e]), new Map<string, DongEm[]>())];
  const nhieuLopCu = new Set(em.map((e) => e.lopCu.id)).size > 1;
  const dong = (e: DongEm) => (
    <div key={e.lenhId} role="row" className={`grid min-h-[52px] items-center gap-x-4 gap-y-1 border-t px-3.5 py-1.5 ${LUOI_EM} ${e.trangThai === 'huy' || e.trangThai === 'roi' ? 'opacity-60' : ''}`} style={{ borderColor: 'var(--line)' }}>
      <span role="cell" className="grid min-w-0 gap-0.5">
        <Link to={duongHoSoHocVien(e.studentId)} className="ten-hv min-w-0 break-words font-semibold text-[color:var(--text)] no-underline hover:underline max-sm:inline-flex max-sm:min-h-[44px] max-sm:items-center">{e.ten}</Link>
        {(e.ma || nhieuLopCu) && <small className="text-[13px] text-dim">{[e.ma, nhieuLopCu ? t('từ {lop}', { lop: e.lopCu.code }) : null].filter(Boolean).join(' · ')}</small>}
      </span>
      <span role="cell" className="text-[14px] tabular-nums max-sm:text-[13px]">
        {e.trangThai === 'huy' ? <span className="text-dim">{t('đã huỷ chuyển')}</span> : e.trangThai === 'roi' ? <span className="text-dim">{t('đã đổi lớp chuyển đến')}</span>
          : tuanLich(e.tuan, hn)}
      </span>
    </div>
  );
  return (
    <section className="flex flex-col gap-2" aria-label={t('Học viên')}>
      <DauMuc chu={t('Học viên')} phai={<span className="text-[13px] font-medium text-dim">{nhom.length > 1 ? t('{n} HV · {l} lớp', { n: em.length, l: nhom.length }) : t('{n} HV', { n: em.length })}</span>} />
      <div role="table" aria-label={t('Học viên chuyển lớp')} className="overflow-hidden rounded-[10px] border text-sm" style={{ borderColor: 'var(--line)' }}>
        <div role="row" className={`grid h-9 items-center gap-x-4 px-3.5 text-xs font-semibold text-faint ${LUOI_EM}`}>
          <span role="columnheader">{t('Học viên')}</span><span role="columnheader">{t('Vào tuần')}</span>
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
  return (
    <div role="table" aria-label={t('Giáo viên đổi')} className="overflow-hidden rounded-[10px] border text-sm" style={{ borderColor: 'var(--line)' }}>
      <div role="row" className={`grid h-9 items-center gap-x-4 px-3.5 text-xs font-semibold text-faint max-sm:hidden ${LUOI_3}`}>
        <span role="columnheader">{t('Môn / kỹ năng')}</span><span role="columnheader">{t('Giáo viên')}</span><span role="columnheader" className="justify-self-end">{t('Hiệu lực')}</span>
      </div>
      {doi.map((d) => (
        <div key={d.doiId} role="row" className={`grid min-h-[48px] grid-cols-[minmax(0,1fr)_max-content] items-center gap-x-4 gap-y-0.5 border-t px-3.5 py-1.5 ${LUOI_3}`} style={{ borderColor: 'var(--line)' }}>
          <span role="cell" className="font-semibold">{d.khoa === 'gvcn' ? 'GVCN' : tenMon(null, d.khoa)}</span>
          <span role="cell" className="min-w-0 max-sm:col-span-2 max-sm:row-start-2">{d.gvCu ?? '—'} <span aria-hidden className="text-dim">→</span><span className="sr-only">{t('sang')}</span> <b className="font-semibold">{d.gvMoi ?? '—'}</b></span>
          <span role="cell" className="justify-self-end tabular-nums max-sm:col-start-2 max-sm:row-start-1">{d.trangThai === 'huy' ? t('đã huỷ') : tuanLich(d.hieuLuc, hn)}</span>
        </div>
      ))}
    </div>
  );
}
