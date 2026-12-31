import { useEffect, useState, type MutableRefObject } from 'react';
import { api, invalidate } from '../../../lib/api.ts';
import { useApi } from '../../../lib/useApi.ts';
import { ErrorState, Skeleton } from '../../../ui/ui.tsx';
import { Link } from 'react-router-dom';
import { MuiTenMo } from '../../../ui/HangNhom.tsx';
import { CHIP_TRON } from '../../../ui/Nhan.tsx';
import { useToast } from '../../../ui/Toast.tsx';
import { LuoiKeHoach } from './LuoiKeHoach.tsx';
import { KhungPanel } from '../../../ui/KhungPanel.tsx';
import { PhanLichTest } from '../../classes/ClassProgressPanel.tsx';
import { XepLichLop } from '../../classes/XepLichLop.tsx';
import { baoXepCoHoanTac, lamMoiLich } from './hoanTacXep.ts';
import type { LopKH, LuoiFTData, LuoiThuongData, SoLoc } from './kieu.ts';
import { GvcnLop } from '../../../ui/GvcnLop.tsx';
import { dich, t } from '@shared/i18n/index.ts';
import { loiXepTheoLyDo } from '@shared/domain/index.ts';

/**
 * MỘT LỚP TRONG KẾ HOẠCH TEST — hàng lớp TÁCH TRƯỜNG (U05, mockup V11 `.hl-kh`, 10.2 #9): ▸ · mã (→ hồ sơ lớp) · n HV · GVCN · đợt đang chạy
 * ("MT3 đang làm bài" / lớp thường "đang tuần 8/8") · ô số "Chưa đủ lịch MT · n em" + "Vắng · n em" (BPXL-2, mockup v22; bấm = lọc lớp đó) hoặc
 * "Chỉ xem"; đang lọc theo một số thì chỉ còn ô số đó; rồi lưới HV × đợt khi mở
 * (tải khi mở). Lớp thường còn em chưa có bài → nút nhỏ `Xếp cả lớp theo đề xuất`. Lớp liên tục (N557): công tắc `Tự xếp Checkpoint`, bật tắt ngay tại hàng.
 */
export function LopKeHoach({ lop, mo, onToggle, onHienDien, loc = null, hvChon = null, cuonLop, onLocLop }: {
  lop: LopKH; mo: boolean; onToggle: () => void; onHienDien: (open: boolean) => void;
  /** Số đang lọc (`?so=`): lưới chỉ còn em khớp ("chua-xep" thiếu MT · "vang" vắng tuần này). */
  loc?: SoLoc | null;
  /** Ô số "Chưa đủ lịch MT · n em" / "Vắng · n em" — bật lọc số đó cho lớp này. */
  onLocLop?: (so: 'chua-xep' | 'vang') => void;
  /** OV-15c (C18): em vừa chọn ở ô tìm (thuộc lớp này) — lưới cuộn tới hàng em. */
  hvChon?: number | null;
  /** Mở trang bằng link `?classId=` (id lớp đó): lưới tải xong thì đưa hàng lớp lên đầu màn MỘT lần rồi quên — lọc / bỏ lọc vẽ lại hàng cũng không nhảy nữa. */
  cuonLop?: MutableRefObject<number | null>;
}) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const coCp = lop.cpTuDong != null;
  const xepCaLop = async () => {
    if (busy) return;
    setBusy(true);
    try {
      if (coCp) {
        const r = await api.post<{ daLuu: number; dao?: number; dong: { ten: string; loi: string | null }[] }>('/ke-hoach-test/cp-ca-lop', { classId: lop.id });
        const loi = loiXepTheoLyDo(r.dong).map((x) => `${x.ten}: ${dich(x.loi)}`).join(' · ');
        baoXepCoHoanTac(toast, [r.dao], loi && !r.daLuu ? 'error' : 'ok', [(r.daLuu || !loi) && t('Đã xếp {n} HV.', { n: r.daLuu }), loi].filter(Boolean).join(' '), () => {});
        lamMoiLich();
        return;
      }
      const r = await api.post<{ created: number; dao?: number }>(`/regular/classes/${lop.id}/plan`, {});
      baoXepCoHoanTac(toast, [r.dao], 'ok', t('Đã tạo {n} bài', { n: r.created }), () => {});
      lamMoiLich();
    } catch (e: any) {
      toast.push('error', e.message ?? t('Không tạo được — thử lại.'));
    } finally {
      setBusy(false);
    }
  };
  const datTuXep = async (bat: boolean, dao?: number) => {
    if (busy) return;
    setBusy(true);
    const key = `cp-tu-dong-${lop.id}`;
    try {
      const r = await api.put<{ daXep: number; dao?: number }>('/ke-hoach-test/cp-tu-dong', { classId: lop.id, bat, dao });
      if (dao) toast.push('ok', t('Đã hoàn tác'), { key });
      else toast.hoanTac(!bat ? t('Đã tắt Tự xếp Checkpoint') : r.daXep ? t('Đã bật Tự xếp Checkpoint, xếp {n} HV', { n: r.daXep }) : t('Đã bật Tự xếp Checkpoint'), () => void datTuXep(!bat, r.dao), { key });
      lamMoiLich();
    } catch (e: any) {
      toast.push('error', e?.message ?? t('Không lưu được — thử lại.'), { key });
    } finally {
      setBusy(false);
    }
  };
  const nutXep = lop.loai === 'thuong' && lop.hvChuaCoLich > 0 && !lop.chiXem ? (
    <button type="button" className="btn btn-sm min-h-[28px] font-normal" disabled={busy} onClick={(e) => { e.stopPropagation(); void xepCaLop(); }}
      title={coCp ? t('{n} HV chưa có Checkpoint', { n: lop.hvChuaCoLich }) : t('{n} HV chưa có Progress Test / Final Test', { n: lop.hvChuaCoLich })}>
      {busy ? t('Đang tạo…') : t('Xếp cả lớp theo đề xuất')}
    </button>
  ) : null;

  return (
    <section id={`kht-lop-${lop.id}`} aria-label={t('lớp {ma}', { ma: lop.code })}>
      <div className={`hl-kh ${mo ? 'mo-lop' : ''}`} onClick={onToggle}>
        <MuiTenMo mo={mo} onMo={onToggle} nhan={t('lớp {ma}', { ma: lop.code })} />
        {lop.xemHoSo === false ? <span className="text-[14px] font-bold">{lop.code}</span>
          : <Link to={`/hoc-vien/lop/${lop.id}`} className="ten-ho-so text-[14px] font-bold" onClick={(e) => e.stopPropagation()}>{lop.code}</Link>}
        <span className="hl-kh-phu"><b className="tabular-nums">{lop.soHv}</b> {t('{n} HV', { n: lop.soHv }).replace(/^\d+\s*/, '')}</span>
        <span className="hl-kh-phu">{lop.gvcn ? <GvcnLop name={lop.gvcn} /> : t('Chưa có GVCN')}</span>
        <span className="hl-kh-phu">{lop.dotChay ? dich(lop.dotChay) : lop.loai === 'thuong' ? dich(lop.tomTat) : ''}</span>
        <span className="flex min-w-0 flex-wrap items-center gap-2">
          {lop.chiXem ? <span className={`${CHIP_TRON} !border-[var(--line-strong)] bg-[var(--surface)] text-dim`}>{t('Chỉ xem')}</span>
            : lop.loai === 'ft' && lop.chuaCoLichTiep > 0 && (!loc || loc === 'chua-xep') ? (
              <button type="button" className="o-so" onClick={(e) => { e.stopPropagation(); onLocLop?.('chua-xep'); }}>{t('Chưa đủ lịch MT · {n} HV', { n: lop.chuaCoLichTiep })}</button>
            ) : null}
          {lop.vangTuanNay > 0 && (!loc || loc === 'vang') && (
            /* BPXL-2 (N38), Đợt 26 (cả lớp thường): em vắng tuần này — chỉ thông tin (đã dời / đã huỷ); bấm = lọc em vắng của lớp. */
            <button type="button" className="o-so" onClick={(e) => { e.stopPropagation(); onLocLop?.('vang'); }}>{t('Vắng · {n} HV', { n: lop.vangTuanNay })}</button>
          )}
          {coCp && !lop.chiXem && (
            <label className="inline-flex items-center gap-2 whitespace-nowrap text-[13px]" onClick={(e) => e.stopPropagation()}>
              <button type="button" role="switch" aria-checked={!!lop.cpTuDong} className="day-cong-tac !m-0" disabled={busy} onClick={() => void datTuXep(!lop.cpTuDong)} />
              {t('Tự xếp Checkpoint')}
            </label>
          )}
          {nutXep}
        </span>
        {/* VAI-1 (N77, mockup v29 K1): BPXL nhận / bỏ / nhận lại lớp — vai khác: tên chữ trơn. */}
        <XepLichLop classId={lop.id} code={lop.code} xepLich={lop.xepLich ?? null} dong onDoi={() => invalidate('/ke-hoach-test/lop')} />
      </div>
      {mo && <NoiDungLop lop={lop} onHienDien={onHienDien} loc={loc} hvChon={hvChon} cuonLop={cuonLop} />}
    </section>
  );
}

function NoiDungLop({ lop, onHienDien, loc, hvChon, cuonLop }: { lop: LopKH; onHienDien: (open: boolean) => void; loc: SoLoc | null; hvChon: number | null; cuonLop?: MutableRefObject<number | null> }) {
  const ft = useApi<LuoiFTData>(lop.loai === 'ft' ? `/ke-hoach-test/ft/${lop.id}` : null);
  const th = useApi<LuoiThuongData>(lop.loai === 'thuong' ? `/ke-hoach-test/thuong/${lop.id}` : null);
  /* B3-15: lớp thường — "Sửa lịch lớp" (tuần khai giảng / Progress / Final) mở panel tại chỗ (cùng phần Lịch Test của Thông tin lớp), không đổi trang. */
  const [suaLich, setSuaLich] = useState(false);
  const s = lop.loai === 'ft' ? ft : th;
  useEffect(() => {
    if (!s.data || cuonLop?.current !== lop.id) return;
    cuonLop.current = null;
    document.getElementById(`kht-lop-${lop.id}`)?.scrollIntoView({ block: 'start' });
  }, [!!s.data]);   // eslint-disable-line react-hooks/exhaustive-deps
  if (s.error) return <div className="p-3"><ErrorState message={s.error.message} hint={s.error.hint} status={s.error.status} onRetry={s.reload} /></div>;
  if (s.loading || !s.data) return <div className="p-3"><Skeleton rows={4} /></div>;
  const coSua = lop.loai === 'thuong' && !lop.chiXem;
  return (
    <>
      {coSua && (
        <div className="flex justify-end px-3 pt-2">
          <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-[28px]" onClick={() => setSuaLich(true)}>{t('Sửa lịch lớp')}</button>
        </div>
      )}
      <LuoiKeHoach loai={lop.loai} data={s.data} onReload={s.reload} onHienDien={onHienDien} loc={loc} hvChon={hvChon} chiLich={lop.xemHoSo === false} />
      {coSua && suaLich && (
        <KhungPanel tieuDe={t('Lịch Test của lớp')} lop={lop.code} onDong={() => setSuaLich(false)}>
          <PhanLichTest classId={lop.id} tieuDe={t('Lịch Test của lớp')} suaDuoc onDone={() => { invalidate('/ke-hoach-test'); s.reload(); }} />
        </KhungPanel>
      )}
    </>
  );
}
