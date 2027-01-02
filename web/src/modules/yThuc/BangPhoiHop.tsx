import { MuiTenMo } from '../../ui/HangNhom.tsx';
import { NutDichGop, useDichGop } from '../../ui/ChuDich.tsx';
import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, invalidate } from '../../lib/api.ts';
import { useApi } from '../../lib/useApi.ts';
import { DaiChoBo } from './DaiChoBo.tsx';
import { useToast } from '../../ui/Toast.tsx';
import { ChipSos } from '../../ui/ChipSos.tsx';
import { MenuDong } from '../../ui/MenuDong.tsx';
import { DauQuaHan, GioHan, LOP_MUC_HAN, Nhan } from '../../ui/Nhan.tsx';
import { DongHan } from '../../ui/DongHan.tsx';
import { HanBam } from '../../ui/HanBam.tsx';
import { ODiem } from '../../ui/ODiem.tsx';
import { ONgay } from '../../ui/ONgay.tsx';
import { ChonNguoi } from '../../ui/PeoplePicker.tsx';
import { BangChung } from '../../ui/BangChung.tsx';
import { ChuNhe } from '../../ui/ChuDinhDang.tsx';
import { OLyDoBo, useDongLyDo } from '../../ui/OLyDoBo.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { kemGio } from '../../../../shared/domain/hienThiNgay.ts';
import {
  COORDINATION_USER_REMOVE_REASONS, GHI_CHU_MEETING_TOI_THIEU, LY_DO_CHO_DUYET_BO, LY_DO_THI_GAN, boTheoThe, chuDiem, laMeetingCx, loiLyDoBo,
  mucHan, ngay as ngayHien, hoanTacXacNhanDuoc, datTheSos, mucDiem, nhanDocTheSos, chuBiHuy, type NguoiChon, soTenViet, HIEN_PH } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';
import type { CoordAction, CoordTurn } from './kieuPhoiHop.ts';
import { ChuoiCham } from './KhoiTuyen.tsx';
import type { TomTuyen, Tuyen } from './kieu.ts';
import { KhoiGiaoViec, useGiaoViec } from '../congViec/KhoiGiaoViec.tsx';
import { MucViecCon, TuyenViec } from '../congViec/MucViecCon.tsx';
import { KhoiCasePa } from '../congViec/KhoiCasePa.tsx';
import { OGanTvv, useGanTvv, type GanTvv } from '../congViec/OGanTvv.tsx';
import { ErrorState, Skeleton } from '../../ui/ui.tsx';

/**
 * PHOI-HOP-V2 (chủ SP 11/11, mockup `thiet-ke/2026-11-11-phoi-hop-sos-v2` K1–K3): BẢNG ① Học viên → ② Đã làm → ③ Kết quả, mỗi em một dòng.
 * `gvcn` (khoa = một loại việc): nút Xác nhận ở chính ô ② (ngày sẽ hiện ở đó), form tại dòng — Ngày + MỘT ô Nội dung (+ Tệp, Người thực hiện); Hoàn tác 10 s.
 * `tvv`: việc sau Meeting CX — ② GVCN đã xác nhận (ngày, nội dung gửi TVV), ③ Kết quả · Ngày · Nội dung như Trao đổi với PH về ý thức (`/y-thuc/bao-ph/ghi`).
 * Dữ liệu: MỘT request khi mở panel (`/classes/:id/phoi-hop-sos`, việc TVV đã nạp theo lô ở máy chủ); SĐT phụ huynh chỉ đọc khi mở form TVV.
 */
export const HOAN_TAC_PHOI_HOP_MS = 10_000;
type Dong = { luot: CoordTurn; a: CoordAction };

/**
 * Rà chủ SP 12/11 ("các trường thông tin dưới tên HV… chưa phân loại rõ"): dòng phụ dưới tên em CHIA LOẠI, một thành phần cho panel Công việc,
 * tab hồ sơ lớp, hồ sơ HV — thẻ LƯỢT (nền nhạt) · "Overall" mờ + số ✓ / ✗ ba màu (`ODiem`) + "/ kỳ vọng" · "Trượt" mờ + chip kỹ năng. Mỗi khối không ngắt
 * dòng bên trong; thiếu chỗ thì xuống dòng GIỮA các khối — không cắt "…".
 */
function DiemMotDong({ th }: { th: CoordTurn['the'] }) {
  const pt = !!th.pt;
  return (
    <span role="img" aria-label={nhanDocTheSos(th)} className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] leading-snug">
      <span aria-hidden className="inline-flex h-5 items-center whitespace-nowrap rounded-md px-1.5 text-xs font-semibold text-dim" style={{ background: 'var(--surface-2)' }}>{th.luot}</span>
      {th.ovr != null && (
        <span aria-hidden className="inline-flex items-baseline gap-1 whitespace-nowrap">
          <span className="text-xs font-medium text-faint">{pt ? t('Tổng') : t('Overall')}</span>
          <ODiem so={chuDiem(th.ovr, pt)} kq={mucDiem(datTheSos(th), th.ovr, th.moc)} />
          {th.moc != null && <span className="tabular-nums text-dim">/ {chuDiem(th.moc, pt)}</span>}
          {th.tam && <span className="text-xs text-faint">{t('tạm')}</span>}
        </span>
      )}
      {th.truot.length > 0 && (
        <span aria-hidden className="inline-flex flex-wrap items-center gap-1">
          <span className="mr-0.5 text-xs font-medium text-faint">{t('Trượt')}</span>
          {th.truot.map((k) => (
            <span key={k} className="inline-flex h-5 min-w-5 items-center justify-center whitespace-nowrap rounded border px-1 text-xs font-semibold text-late" style={{ borderColor: 'var(--line-strong)' }}>{k}</span>
          ))}
        </span>
      )}
      {th.huy?.length ? (   // N314: kỹ năng bị huỷ — cùng dáng khối "Trượt", chip trung tính, rê thấy lý do
        <span aria-hidden className="inline-flex flex-wrap items-center gap-1" title={chuBiHuy(th.huy)}>
          <span className="mr-0.5 text-xs font-medium text-faint">{t('Bị huỷ')}</span>
          {th.huy.map((k) => (
            <span key={k.kn} className="inline-flex h-5 min-w-5 items-center justify-center whitespace-nowrap rounded border px-1 text-xs font-semibold text-dim" style={{ borderColor: 'var(--line-strong)' }}>{k.kn}</span>
          ))}
        </span>
      ) : null}
    </span>
  );
}

/** GV-2: panel một việc có khối Phụ trách · Hạn · Theo dõi — "Sửa hạn" ở ⋯ của dòng ẩn (một chỗ sửa hạn). */
const AnHan = createContext(false);
/** TUYEN-2: chuỗi chấm từng lượt (attemptId → tóm tuyến) — panel Công việc GVCN. */
const ChuoiCuaLuot = createContext<Record<number, TomTuyen> | null>(null);
export function BangPhoiHop({ turns, che, onChanged, chiEm, lop, anHan = false, chuoi }: {
  /** TUYEN-2 (mockup v27 T5): `chuoiTuyen` của GET Phối hợp lớp — cột Tuyến (chuỗi chấm + Đang ở) + khay mở Tuyến · khối việc · Việc con dưới em. */
  chuoi?: Record<number, TomTuyen> | null;
  /** GV-2: hạn sửa ở khối giao việc đầu panel — bỏ "Sửa hạn" của dòng. */
  anHan?: boolean;
  turns: CoordTurn[]; che: { loai: 'gvcn'; khoa: string; /** YT-3: panel MỘT việc con — lọc đúng việc (khoá dòng không mang loại việc). */ viecId?: number } | { loai: 'tvv' };
  onChanged: () => void;
  /** Mã lớp — câu "Xong việc này ở {lớp}" khi hết em cần làm. */
  lop?: string;
  /** Bấm chip tên em ở Công việc: dòng em đó lên đầu, viền nhấn. */
  chiEm?: number | null;
}) {
  /* Dòng vừa lưu đứng nguyên chỗ (nền xanh nhạt, Hoàn tác) tới khi đóng panel. YT-b (mockup v19 B1–B2, chủ SP duyệt XM-1): panel Công việc CHỈ còn em
     cần làm — bỏ nhóm "Đã làm / Đã báo"; việc đã làm xem / sửa ở hồ sơ lớp › Phối hợp SOS (link chân panel). */
  const [vuaLuu, setVuaLuu] = useState<ReadonlySet<number>>(new Set());
  const khop = (a: CoordAction) => (a.kind === 'other' ? `other:${encodeURIComponent(a.customName ?? '')}` : a.kind);
  const { can: canCho, tat } = useMemo(() => {
    const ds: Dong[] = turns.flatMap((luot) => luot.actions.map((a) => ({ luot, a })))
      .filter(({ a }) => (che.loai === 'tvv' ? !!a.tvv && a.tvv.trangThai !== 'bo' : (che.viecId ? a.id === che.viecId : khop(a) === che.khoa) && a.status !== 'removed'));
    const cho = (d: Dong) => vuaLuu.has(d.a.id) || (che.loai === 'tvv' ? d.a.tvv!.trangThai === 'mo' : d.a.status === 'pending');
    const hanCua = (d: Dong) => (che.loai === 'tvv' ? d.a.tvv!.han : d.a.han) ?? '9999';
    const sap = (x: Dong, y: Dong) => Number(y.luot.studentId === chiEm) - Number(x.luot.studentId === chiEm) || hanCua(x).localeCompare(hanCua(y))
      || soTenViet(x.luot.studentName, y.luot.studentName);
    return { can: ds.filter(cho).sort(sap), tat: [...ds].sort(sap) };
  }, [turns, che.loai, che.loai === 'gvcn' ? `${che.khoa}|${che.viecId ?? ''}` : '', chiEm, vuaLuu]);   // eslint-disable-line react-hooks/exhaustive-deps
  const tvv = che.loai === 'tvv';
  /* N251 (chủ SP 16/12): hết HV cần làm → vẫn CÙNG bảng, các dòng đã làm (Sửa / Hoàn tác ở dòng) + MỘT dòng trạng thái — không màn "Xong việc này" thay nội dung. */
  const xong = !canCho.length;
  const can = xong ? tat : canCho;
  if (!can.length) return <p role="status" className="m-0 pt-1 text-sm text-slate-400">{t('Không còn HV nào cần làm')}</p>;
  /* GVCN: hai cột Học viên · Cần làm (Nội dung ghi ngay trong form Xác nhận — mockup B1). TVV: Học viên · GVCN gửi · Trao đổi với PH (B2). */
  return (
    <AnHan.Provider value={anHan}><ChuoiCuaLuot.Provider value={tvv ? null : chuoi ?? null}>
    {xong && <p role="status" className="m-0 mb-2 text-sm font-semibold text-ok">✓ {lop ? t('Xong việc này ở {lop}', { lop }) : t('Xong')}</p>}
    <div role="table" className="text-sm" aria-label={tvv ? t('Trao đổi với PH · kết quả') : t('Cần làm')}>
      {/* YT-3: panel MỘT việc con (`anHan`) — thẻ HV gọn, không hàng tiêu đề "Học viên · Cần làm" (cột Cần làm trống). */}
      {!anHan && <div role="row" className={`${tvv ? HANG : !tvv && chuoi ? HANG_TUYEN : HANG_GOP} h-10 items-center border-b text-[13px] font-semibold text-dim max-sm:hidden`} style={{ borderColor: 'var(--line)' }}>
        <span role="columnheader" className="pr-2.5">{t('Học viên')}</span>
        {!tvv && chuoi && <span role="columnheader" className="px-2.5">{t('Tuyến')}</span>}
        <span role="columnheader" className="px-2.5">{tvv ? t('GVCN gửi') : t('Cần làm')}</span>
        {tvv && <span role="columnheader" className="px-2.5">{t('Trao đổi với PH')}</span>}
        <span role="columnheader"><span className="sr-only">{t('Thao tác khác')}</span></span>
      </div>}
      {can.map((d) => <DongPhoiHop key={d.a.id} d={d} tvv={tvv} gop={!tvv} noi={d.luot.studentId === chiEm} vua={vuaLuu.has(d.a.id)} onChanged={onChanged}
        onVua={(co) => setVuaLuu((x) => { const n = new Set(x); if (co) n.add(d.a.id); else n.delete(d.a.id); return n; })} />)}
    </div>
    </ChuoiCuaLuot.Provider></AnHan.Provider>
  );
}

/* Lưới 4 cột ① ② ③ ⋯ (mockup `.pht`) — div lưới (danh sách việc có form tại dòng, không phải bảng số liệu). 375: xếp dọc. */
const HANG = 'grid grid-cols-[32%_23%_minmax(0,1fr)_92px] max-sm:grid-cols-[minmax(0,1fr)_auto]';
/** YT-b: panel Công việc vai GVCN — Học viên · Cần làm (Kết quả gộp vào ô Cần làm) · ⋯. */
const HANG_GOP = 'grid grid-cols-[minmax(0,1fr)_240px_92px] max-sm:grid-cols-[minmax(0,1fr)_auto]';
const O = 'min-w-0 px-2.5 py-2.5 max-sm:col-span-2 max-sm:px-0 max-sm:py-1';
/** TUYEN-2 (mockup v27 T5): Học viên · Tuyến (chuỗi chấm + Đang ở) · Cần làm · ⋯. */
const HANG_TUYEN = 'grid grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)_160px_92px] max-sm:grid-cols-[minmax(0,1fr)_auto]';

/**
 * Hạn — luật hạn NHẸ HƠN (chủ SP 22/11): dd/mm/yyyy tô theo `mucHan` (chữ phụ · vàng còn ≤ 2 ngày · đỏ + nền đỏ nhạt quá hạn, không ⚠).
 */
function HanEm({ han, gio, onSua }: { han: string; gio?: string | null; /** Chủ SP 26/11: có quyền sửa hạn → bấm ngày mở ô sửa (không mục "Sửa hạn…" ở ⋯). */ onSua?: () => void }) {
  const { homNay, gioNay } = useNgayNghiepVu();
  if (!homNay) return null;
  const muc = mucHan(han, homNay, gio, gioNay);
  const ve = <>{muc === 'qua' && <DauQuaHan />}{ngayHien(han)}<GioHan gio={gio} /></>;
  return (
    <span className={`mt-1 block whitespace-nowrap text-[13px] tabular-nums ${LOP_MUC_HAN[muc]}`}>
      {onSua ? <HanBam ten={kemGio(ngayHien(han), gio)} onClick={onSua}>{ve}</HanBam> : ve}
    </span>
  );
}

/** Trạng thái chung một việc (panel Công việc + hồ sơ): form đang mở, Hoàn tác, Đưa lại. */
function useViec(a: CoordAction, onVua: (co: boolean) => void, onChanged: () => void) {
  const toast = useToast();
  const [mo, setMo] = useState<null | 'xac-nhan' | 'ghi' | 'gan' | 'bo' | 'han'>(null);
  const [du, setDu] = useState(false);
  const doi = () => { invalidate('/classes'); invalidate('/students'); invalidate('/my-work'); onChanged(); };
  const moLai = async () => {
    try { await api.post(`/phoi-hop-sos/${a.id}/mo-lai`); onVua(false); doi(); } catch (e: any) { toast.push('error', e.message); }
  };
  /* Rà PTA (1–2): Hoàn tác (= Đưa lại) chỉ khi lần lưu chuyển Cần xử lý → Xong; Sửa việc đã xong / TVV ghi kết quả: chỉ báo Đã lưu. */
  const daLuu = (truoc: string, laGhiTvv: boolean) => {
    setMo(null); onVua(true); doi();
    if (hoanTacXacNhanDuoc(truoc, laGhiTvv)) toast.hoanTac(t('Đã lưu'), () => void moLai(), { key: `phoi-hop:${a.id}`, ms: HOAN_TAC_PHOI_HOP_MS });
    else toast.push('ok', t('Đã lưu'));
  };
  /* N147 (chủ SP 07/12): phản hồi "✓ Đã lưu · Hoàn tác" tại chỗ trong DongHan — không toast, không đóng cụm hạn. */
  const luuHan = async (h: string | null, hanCu: string | null, _ht: boolean, gio: string | null, gioCu: string | null) => { await api.post(`/phoi-hop-sos/${a.id}/han`, { han: h, hanCu, gio, gioCu }); doi(); };
  return { mo, setMo, du, setDu, doi, moLai, daLuu, luuHan };
}

function DongPhoiHop({ d, tvv, noi, vua, onVua, onChanged, gop = false }: {
  d: Dong; tvv: boolean; noi: boolean; vua: boolean; onVua: (co: boolean) => void; onChanged: () => void;
  /** YT-b: ô Kết quả nằm trong ô Cần làm (panel Công việc vai GVCN). */
  gop?: boolean;
}) {
  const { luot, a } = d;
  const anHan = useContext(AnHan);
  const lam = a.lamDuoc ?? luot.canAct;   // GV-2: cờ theo từng việc (người được giao)
  const { mo, setMo, du, setDu, doi, moLai, daLuu, luuHan } = useViec(a, onVua, onChanged);
  const cho = tvv ? a.tvv!.trangThai === 'mo' : a.status === 'pending';
  const han = tvv ? (cho ? a.tvv!.han : null) : cho && !a.deNghiBo ? a.han : null;   // N179 ①: tạm dừng chờ Head — không hiện hạn tạm
  const nen = vua ? 'bg-[rgb(var(--ok-bg-rgb)/0.7)]' : mo === 'xac-nhan' || mo === 'ghi' || mo === 'gan' ? 'bg-[color:var(--accent-soft)]' : noi ? 'shadow-[inset_3px_0_0_var(--accent)]' : '';
  const ngoiLam = a.performerName ?? null;
  const tom = useContext(ChuoiCuaLuot)?.[luot.attemptId] ?? null;
  const [khay, setKhay] = useState(false);
  return (
    <div role="row" className={`${gop ? tom ? HANG_TUYEN : HANG_GOP : HANG} border-b ${nen}`} style={{ borderColor: 'var(--line)' }}>
      <span role="cell" className="min-w-0 py-2.5 pr-2.5 max-sm:pb-1">
        <span className="flex flex-wrap items-center gap-2">
          <Link to={`/hoc-vien/${luot.studentId}?tab=y-thuc&sub=phoi-hop`} className="text-[14px] font-semibold text-[color:var(--text)] max-sm:inline-flex max-sm:min-h-[44px] max-sm:items-center di-trang">{luot.studentName}</Link>
          {tom && <MuiTenMo mo={khay} onMo={() => setKhay((x) => !x)} nhan={luot.studentName} doc={khay ? t('Thu gọn tuyến {ten}', { ten: luot.studentName }) : t('Mở tuyến {ten}', { ten: luot.studentName })} />}
          {luot.sosLevel !== null && <ChipSos muc={luot.sosLevel} kyNang={luot.kyNangNgan} hienKyNang={false} dot={`MT${luot.attemptNo}`} ten={luot.studentName} tinh />}
        </span>
        <DiemMotDong th={luot.the} />
        {/* TUYEN-2 (mockup v27 T5): có cột Tuyến → hạn nằm ở khối Phụ trách · Hạn trong khay em (bấm ngày để sửa), dòng không lặp ngày. */}
        {han && !tom && !anHan && <HanEm han={han} gio={tvv ? a.tvv?.gio : a.gio} onSua={!tvv && a.status === 'pending' && a.hanMacDinh && lam && !anHan ? () => setMo('han') : undefined} />}
      </span>
      {tom && gop && <span role="cell" className={`${O} grid content-center gap-1`}><ChuoiCham chuoi={tom.chuoi} />
        {tom.dangO && <span className="text-[13px] text-dim">{tom.dangO.nguoi === null ? tom.dangO.ten : <>{tom.dangO.ten} · {tom.dangO.nguoi}</>}</span>}</span>}
      {mo === 'xac-nhan' ? (
        <span role="cell" className={`${O} ${gop ? 'col-span-2' : 'col-span-3'} max-sm:col-span-2`}><FormXacNhan a={a} onDong={() => setMo(null)} onLuu={() => daLuu(a.status, false)} onTaiLai={doi} /></span>
      ) : (
        <>
          <span role="cell" className={`${O} max-sm:order-3`}>
            {a.status === 'removed' && !tvv ? (
              <span className="grid justify-items-start gap-0.5 text-[13px] text-dim"><span className="font-semibold">{a.removeReasonCode === LY_DO_CHO_DUYET_BO ? t('Tạm dừng') : t('Đã bỏ')}</span>{a.removeReasonLabel && <span>{a.removeReasonLabel}</span>}</span>
            ) : tvv || a.status === 'done' ? (
              <span className="grid justify-items-start gap-0.5">
                <span className="whitespace-nowrap text-sm font-semibold tabular-nums text-ok">✓ {a.performedOn ? ngayHien(a.performedOn) : ''}{vua && !tvv ? ` · ${t('Bạn')}` : ''}</span>
                {ngoiLam && <span className="text-[13px] text-dim">{ngoiLam}</span>}
                {/* Rà 25/11 (việc 6): ghi chú ≤ 500 — 2 dòng, mở đủ theo "Xem đủ" của dòng; Meeting CX (ô kết quả hiện phần TVV, không hiện ghi chú này) có nút riêng. */}
                {tvv && a.note && <ChuKep chu={a.note} id={a.id} cot="note" du={du} cl="text-[13px] text-dim" />}
                {tvv && a.note && a.note.length > 90 && laMeetingCx(a.kind) && a.tvv && (
                  <button type="button" className="link appearance-none border-0 bg-transparent p-0 text-[13px] font-semibold" aria-expanded={du} onClick={() => setDu((x) => !x)}>{du ? t('Thu gọn') : t('Xem đủ')}</button>
                )}
                {!tvv && lam && <button type="button" className="link min-h-[44px] appearance-none border-0 bg-transparent p-0 text-[13px] font-semibold sm:min-h-0" onClick={() => setMo('xac-nhan')}>{t('Sửa')}</button>}
              </span>
            ) : lam && !anHan ? (
              <button type="button" className={`btn btn-primary btn-sm min-h-[44px] max-sm:w-full sm:min-h-[30px] ${gop ? 'w-full justify-center' : ''}`} onClick={() => setMo('xac-nhan')}>{t('Xác nhận')}</button>
            ) : lam ? null   /* YT-3 (N113): panel MỘT việc con — Hoàn thành ở nút trạng thái đầu panel (cùng `confirmCoordination`), không nút thứ hai */
            : <span className="text-[13px] text-dim">{t('Chờ GVCN')}</span>}
            {gop && <span className="mt-1.5 block empty:hidden"><OKetQua a={a} tvv={false} du={du} onDu={() => setDu((v) => !v)} onGhi={() => setMo(moGhi(a))} /></span>}
          </span>
          {mo === 'ghi' || mo === 'gan' ? (
            <span role="cell" className={`${O} col-span-2 max-sm:order-4`}>{mo === 'gan' ? <GanTaiDong a={a} studentId={luot.studentId} onDong={() => setMo(null)} onGhi={() => setMo('ghi')} /> : <FormTvv a={a} onDong={() => setMo(null)} onLuu={() => daLuu(a.status, true)} />}</span>
          ) : (
            <>
              {!gop && <span role="cell" className={`${O} max-sm:order-4`}><OKetQua a={a} tvv={tvv} du={du} onDu={() => setDu((v) => !v)} onGhi={() => setMo(moGhi(a))} /></span>}
              <span role="cell" className="relative py-2.5 text-right max-sm:col-start-2 max-sm:row-start-1 max-sm:pb-1">
                <Menu3 a={a} tvv={tvv} canAct={lam} onBo={() => setMo('bo')} onMoLai={() => void moLai()} />
              </span>
            </>
          )}
        </>
      )}
      {mo === 'han' && a.han && a.hanMacDinh && (
        <span role="cell" className="col-span-full pb-3">
          <DongHan gon moSan onDong={() => setMo(null)} han={a.han} gio={a.gio ?? null} hanMacDinh={a.hanMacDinh} hanChon={a.hanChon ?? null} suaDuoc onTaiLai={doi}
            onLuu={luuHan} />
        </span>
      )}
      {mo === 'bo' && (
        <span role="cell" className="col-span-full pb-3">
          <FormBo id={a.id} tvv={tvv ? a.tvv!.viecId : null} deNghi={a.boThang === false && (!tvv || deNghiTvv(a))} onDong={() => setMo(null)} onXong={() => { setMo(null); doi(); }} />
        </span>
      )}
      {a.deNghiBo && a.status === 'pending' && <span role="cell" className="col-span-full pb-3"><TheDeNghiBo a={a} onXong={doi} /></span>}
      {khay && tom && <span role="cell" className="col-span-full pb-3"><KhayEm a={a} attemptId={luot.attemptId} onChanged={doi} /></span>}
    </div>
  );
}

/**
 * KHAY MỘT EM (TUYEN-2, mockup v27 T5): khối Phụ trách · Hạn · Theo dõi của việc này + Tuyến cả lượt (GET /tuyen/phoi_hop/{lượt} — chỉ khi mở) + Việc con.
 * Không khối chung đầu panel (đặc tả 4.6: panel nhiều em — khối của TỪNG em trong khay).
 */
function KhayEm({ a, attemptId, onChanged }: { a: CoordAction; attemptId: number; onChanged: () => void }) {
  const gv = useGiaoViec('phoi_hop', a.id);
  const { data: tuyen } = useApi<Tuyen>(`/tuyen/phoi_hop/${attemptId}`, [attemptId]);
  return (
    <div className="grid gap-3 rounded-khung px-3 py-3" style={{ background: 'color-mix(in srgb, var(--accent-soft) 38%, var(--surface))' }}>
      {gv.g && <KhoiGiaoViec g={gv.g} dat={gv.dat} reload={gv.reload} onDaDoi={onChanged} />}
      {!!(tuyen?.cha?.cases?.length || tuyen?.cha?.caseXoa?.length) && <KhoiCasePa cases={tuyen.cha.cases ?? []} xoa={tuyen.cha.caseXoa} nhanLuot={null} gapSan />}
      <TuyenViec g={gv.g} tuyen={tuyen} anCha />   {/* chủ SP 03/12: việc con không lặp khối Việc chính */}
      {gv.g && <MucViecCon g={gv.g} onDoi={gv.reload} coTuyen={!!tuyen} />}
    </div>
  );
}

/** Ghi chú hai dòng của bảng, nút Dịch đứng ngoài phần kẹp. */
function ChuKep({ chu, id, cot, du, cl }: { chu: string; id: number; cot: 'note' | 'tvv'; du: boolean; cl: string }) {
  const d = useDichGop([{ chu, nguon: { bang: 'sos_coordination_actions', id, cot } }]);
  return <><div className={`${du ? '' : 'line-clamp-2'} ${cl}`}><ChuNhe chu={d.chu(0)} /></div><NutDichGop d={d} /></>;
}

/** Ô ③: Nội dung GVCN ghi (2 dòng + Xem đủ); Meeting CX: TVV báo gì — chờ / chưa liên hệ được / đã báo; người có quyền thấy nút Ghi kết quả. */
function OKetQua({ a, tvv, du, onDu, onGhi }: { a: CoordAction; tvv: boolean; du: boolean; onDu: () => void; onGhi: () => void }) {
  const v = a.tvv;
  const chu = (s: string | null, cot: 'note' | 'tvv' = 'note') => s ? (
    <>
      <ChuKep chu={s} id={a.id} cot={cot} du={du} cl="m-0 text-sm leading-normal text-[color:var(--text)]" />
      {s.length > 90 && <button type="button" className="link mt-1 appearance-none border-0 bg-transparent p-0 text-[13px] font-semibold" aria-expanded={du} onClick={onDu}>{du ? t('Thu gọn') : t('Xem đủ')}</button>}
    </>
  ) : null;
  /* Rà PTA (3): Meeting xác nhận trước PR không có việc TVV — hiện ghi chú GVCN như việc khác. */
  if (laMeetingCx(a.kind) && (tvv || a.status === 'done') && v) {
    const ten = v.tvv ? t('TVV {ten}', { ten: v.tvv }) : t('GVCN');
    return (
      <span className="grid justify-items-start gap-1">
        {v.trangThai === 'xong' ? <Nhan tone="ok">{t('Đã báo PH')}{v.lan ? ` · ${ngayHien(v.lan.ngay)}` : ''}</Nhan>
          : v.lan ? <Nhan tone="soon">{t('Chưa liên hệ được · lần {n}', { n: v.soLan })}</Nhan>
          : <Nhan tone="doing">{v.ganTvv ? t('Chưa có TVV') : v.coTheGhi ? t('Chờ bạn báo PH') : v.tvv ? t('Chờ {ten}', { ten }) : t('Chưa có TVV')}</Nhan>}
        {v.trangThai === 'mo' && <HanEm han={v.han} gio={v.gio} />}
        {chu(v.lan?.ghiChu ?? null, 'tvv')}
        {v.coTheGhi && v.trangThai === 'mo' && <button type="button" className="btn btn-primary btn-sm mt-1 min-h-[44px] sm:min-h-[30px]" onClick={onGhi}>{v.ganTvv ? t('Gán TVV') : t('Ghi kết quả')}</button>}
        {v.coTheGhi && v.trangThai === 'xong' && <button type="button" className="link appearance-none border-0 bg-transparent p-0 text-[13px] font-semibold" onClick={onGhi}>{t('Sửa')}</button>}
      </span>
    );
  }
  if (a.status !== 'done') return null;
  if (!a.note) return <span className="text-[13px] text-faint">{t('Chưa ghi kết quả')}</span>;
  return <span className="block">{chu(a.note)}</span>;
}

/** ⋯ — việc ít dùng: Bỏ việc… · Đưa lại Cần xử lý (việc đã làm). TVV: Bỏ việc… của việc báo PH. */
function Menu3({ a, tvv, canAct, onBo, onMoLai }: {
  a: CoordAction; tvv: boolean; canAct: boolean; onBo: () => void; onMoLai: () => void;
}) {
  const khoiPhuc = khoiPhucDuoc(a);
  const bo = nhanBo(a);
  const muc: [string, () => void][] = tvv
    ? (!a.tvv?.coTheGhi || a.tvv.trangThai !== 'mo' ? [] : !deNghiTvv(a) ? [[t('Bỏ việc…'), onBo]] : a.deNghiBo ? [] : [[t('Đề nghị bỏ…'), onBo]])
    : !canAct ? [] : a.status === 'done' ? [[t('Đưa lại Cần xử lý'), onMoLai], ...(bo ? [[bo, onBo] as [string, () => void]] : [])]
    : a.status === 'removed' ? (khoiPhuc ? [[t('Khôi phục'), onMoLai]] : [])
    : bo ? [[bo, onBo]] : [];
  /* GD-4c: một menu thả = MenuDong (trước: role="menu" tự viết, không phím ↑ ↓ / Esc). */
  return <MenuDong lopNut="btn btn-sm min-h-[44px] min-w-[44px] sm:min-h-[30px] sm:min-w-[30px]" muc={muc.map(([nhan, f]) => ({ key: nhan, nhan, onChon: f }))} />;
}

/** Xác nhận tại dòng (GVCN / QL): Ngày + MỘT ô Nội dung (bắt buộc; Meeting CX: "Nội dung gửi TVV" tuỳ chọn) · + Tệp · Người thực hiện. Sửa: điền sẵn. */
function FormXacNhan({ a, onDong, onLuu, onTaiLai }: { a: CoordAction; onDong: () => void; onLuu: () => void; onTaiLai: () => void }) {
  const toast = useToast();
  const { homNay } = useNgayNghiepVu();
  const meeting = laMeetingCx(a.kind);
  const [ngay, setNgay] = useState(a.performedOn ?? homNay);
  const [nd, setNd] = useState(a.note ?? '');
  const [nguoi, setNguoi] = useState<NguoiChon | null>(a.performerName ? { kieu: 'ngoai', ten: a.performerName } : { kieu: 'toi' });
  const [doiNguoi, setDoiNguoi] = useState(!!a.performerName);
  const [tep, setTep] = useState(false);
  const [busy, setBusy] = useState(false);
  const [daBam, setDaBam] = useState(false);
  /* CAU-HINH-CASE-SOS: số ký tự tối thiểu máy chủ gửi theo bản chụp của việc (bản gốc: việc GVCN 1, Meeting CX 0 — gửi TVV tuỳ chọn). */
  const toiThieu = a.toiThieuGhiChu ?? (meeting ? 0 : 1);
  const loi = toiThieu > 0 && nd.trim().length < toiThieu
    ? (toiThieu > 1 ? t('Nội dung ít nhất {n} ký tự.', { n: toiThieu }) : t('Ghi Nội dung: đã làm gì, HV / gia đình phản hồi gì.')) : null;
  const luu = async () => {
    setDaBam(true);
    if (loi || !ngay) return;
    setBusy(true);
    try {
      await api.post(`/phoi-hop-sos/${a.id}/confirm`, { performedOn: ngay, note: nd.trim() || undefined, updatedAt: a.updatedAt ?? null, performerName: !nguoi || nguoi.kieu === 'toi' ? undefined : nguoi.ten.trim() });
      onLuu();
    } catch (e: any) {
      toast.push('error', e.message);
      if (e?.status === 409) onTaiLai();   // L3-web: người khác vừa lưu — tải bản mới, form (chữ đang gõ) giữ nguyên, bấm lại là lưu trên bản mới
    } finally { setBusy(false); }
  };
  const idLoi = `xn-loi-${a.id}`;
  return (
    <div className="grid gap-2.5 text-left">
      <span className="flex flex-wrap items-center gap-x-3 gap-y-2"><span className="text-sm font-bold">{t('Ngày')} <span className="text-late">*</span></span>
        <span className="block w-[11.5rem]"><ONgay kieu="ngay" value={ngay} onChange={setNgay} toiDa={homNay} ariaLabel={t('Ngày')} /></span></span>
      <label className="grid gap-1.5 text-sm font-bold">
        <span>{toiThieu > 0 ? <>{t('Nội dung')} <span className="text-late">*</span></>
          : <>{meeting ? t('Nội dung gửi TVV') : t('Nội dung')} <span className="font-normal text-faint">{t('tuỳ chọn')}</span></>}</span>
        <textarea className="field min-h-[76px] w-full font-normal" rows={3} value={nd} onChange={(e) => setNd(e.target.value)} aria-invalid={daBam && !!loi} aria-describedby={daBam && loi ? idLoi : undefined}
          placeholder={meeting ? t('Cần báo gia đình gì') : t('Đã trao đổi gì, HV / gia đình phản hồi gì, hẹn gì')} />
      </label>
      {daBam && loi && <span id={idLoi} className="text-[13px] text-late">{loi}</span>}
      {tep && <BangChung ownerType="sos_coordination_action" ownerId={a.id} canEdit tieuDe="" />}
      {doiNguoi && <ChonNguoi nhom="nhan_vien" value={nguoi} onChange={setNguoi} />}
      <span className="flex flex-wrap items-center gap-x-3 gap-y-2">
        {!tep && <button type="button" className="link appearance-none border-0 bg-transparent p-0 text-[13px] font-semibold" onClick={() => setTep(true)}>{t('+ Tệp')}</button>}
        {!doiNguoi && <span className="text-[13px] text-dim">{t('Người thực hiện')} <b className="text-[color:var(--text)]">{t('Tôi')}</b> <button type="button" className="link appearance-none border-0 bg-transparent p-0 font-semibold" onClick={() => setDoiNguoi(true)}>{t('Đổi')}</button></span>}
        <span className="flex-1" />
        <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-[30px]" disabled={busy} onClick={onDong}>{t('Đóng')}</button>
        <button type="button" className="btn btn-primary btn-sm min-h-[44px] sm:min-h-[30px]" disabled={busy || !ngay} onClick={() => void luu()}>{busy ? t('Đang lưu…') : t('Lưu')}</button>
      </span>
    </div>
  );
}

/** Đợt 36c: Head giữ việc vì HV chưa có TVV → mở ô gán TVV, còn lại mở form ghi kết quả. */
const moGhi = (a: CoordAction) => (a.tvv?.ganTvv && a.tvv.trangThai === 'mo' ? 'gan' : 'ghi');
/**
 * Ô gán TVV tại dòng: danh sách TVV đọc lúc mở (`GET /y-thuc/bao-ph/:id`). Gán xong ô còn đó với "✓ Đã lưu · Hoàn tác" tới khi Đóng.
 * Mở mà việc không còn chờ gán (người khác vừa gán) hoặc chi nhánh chưa có TVV nào → form ghi kết quả như trước.
 */
function GanTaiDong({ a, studentId, onDong, onGhi }: { a: CoordAction; studentId: number; onDong: () => void; onGhi: () => void }) {
  const { data, error, reload } = useApi<{ ganTvv?: GanTvv | null }>(`/y-thuc/bao-ph/${a.tvv!.viecId}`, [a.tvv!.viecId]);
  const { gan, giuGan } = useGanTvv(data?.ganTvv);
  const khongGan = !!data && !gan?.headGiu;
  useEffect(() => { if (khongGan) onGhi(); }, [khongGan]);   // eslint-disable-line react-hooks/exhaustive-deps
  if (error) return <ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} />;
  if (!gan?.headGiu) return <Skeleton rows={1} />;
  return (
    <div className="flex items-start gap-2 text-left">
      <div className="min-w-0 max-w-[24rem] flex-1"><OGanTvv tuMo studentId={studentId} ds={gan.ds} onDoi={giuGan} /></div>
      <button type="button" className="btn min-h-[44px] sm:min-h-[38px]" onClick={onDong}>{t('Đóng')}</button>
    </div>
  );
}

/** Người giữ việc báo PH ghi kết quả như Trao đổi với PH về ý thức: Nội dung (≥ 10 ký tự; ngày = hôm nay) · Hoàn thành (N280 ④: không chọn "Đã báo PH"). SĐT phụ huynh đọc khi mở form. */
function FormTvv({ a, onDong, onLuu }: { a: CoordAction; onDong: () => void; onLuu: () => void }) {
  const toast = useToast();
  const v = a.tvv!;
  const { data } = useApi<{ lienHe: { ten: string | null; quanHe: string | null; sdt: string | null } }>(HIEN_PH ? `/y-thuc/bao-ph/${v.viecId}` : null, [v.viecId]);   // L42: GET này chỉ để đọc SĐT PH — tạm ẩn PH thì không gọi
  const [nd, setNd] = useState('');
  const [busy, setBusy] = useState(false);
  const [daBam, setDaBam] = useState(false);
  const khoa = useRef(`${v.viecId}-${Date.now()}`);
  const toiThieu = v.toiThieu ?? GHI_CHU_MEETING_TOI_THIEU;   // CAU-HINH-CASE-SOS: bước TVV của bản chụp
  const loi = nd.trim().length < toiThieu ? t('Nội dung ít nhất {n} ký tự.', { n: toiThieu }) : null;
  const luu = async () => {
    setDaBam(true);
    if (loi) return;
    setBusy(true);
    try { await api.post('/y-thuc/bao-ph/ghi', { viecIds: [v.viecId], ketQua: 'da_bao', ghiChu: nd.trim(), khoa: khoa.current }); onLuu(); }
    catch (e: any) { toast.push('error', e.message); } finally { setBusy(false); }
  };
  const lh = data?.lienHe;
  return (
    <div className="grid gap-2.5 text-left">
      {lh?.sdt && <span className="flex flex-wrap items-center gap-2 text-[13px] text-dim">{t('PH')} <b className="text-[color:var(--text)]">{[lh.ten, lh.quanHe && `(${lh.quanHe})`].filter(Boolean).join(' ')}</b>
        <span className="tabular-nums text-[color:var(--text)]">{lh.sdt}</span></span>}{/* N126 ⑱: số PH là chữ, không nút gọi */}
      <label className="grid gap-1.5 text-sm font-bold"><span>{t('Nội dung')} <span className="text-late">*</span></span>
        <textarea className="field min-h-[76px] w-full font-normal" rows={3} value={nd} onChange={(e) => setNd(e.target.value)} aria-invalid={daBam && !!loi}
          placeholder={t('Đã báo PH gì, PH nói gì, hẹn gì')} /></label>
      {daBam && loi && <span className="text-[13px] text-late">{loi}</span>}
      <span className="flex items-center justify-end gap-2">
        <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-[30px]" disabled={busy} onClick={onDong}>{t('Đóng')}</button>
        <button type="button" className="btn btn-primary btn-sm min-h-[44px] sm:min-h-[30px]" disabled={busy} onClick={() => void luu()}>{busy ? t('Đang lưu…') : t('Hoàn thành')}</button>
      </span>
    </div>
  );
}

/** Khôi phục: việc NGƯỜI DÙNG bỏ + Meeting sinh sẵn "Đã bỏ · Thi thật trong 21 ngày" (N165: Khôi phục = thêm tay); việc hệ thống bỏ theo điểm không khôi phục tay. */
export const khoiPhucDuoc = (a: CoordAction): boolean => a.status === 'removed'
  && ((COORDINATION_USER_REMOVE_REASONS as readonly string[]).includes(a.removeReasonCode ?? '') || a.removeReasonCode === LY_DO_THI_GAN || a.removeReasonCode === 'system_thay_mt' || boTheoThe(a.removeReasonCode, a.removeReasonText));

/**
 * N170: mục bỏ của một việc GVCN — bỏ thẳng ("Bỏ việc…") hay chỉ "Đề nghị bỏ…" (việc hệ thống sinh, người không phải Head / QT); đang chờ Head hoặc việc đã xong
 * (Head duyệt chỉ bỏ việc còn mở) → không mục. null = không có mục bỏ.
 */
/** N237 ④: TVV (không duyệt được) bỏ Trao đổi với PH nguồn SOS hệ thống sinh → "Đề nghị bỏ…" trên dòng nguồn (Head duyệt). */
const deNghiTvv = (a: CoordAction): boolean => a.kind === 'talk_family' && a.boThang === false;

export const nhanBo = (a: CoordAction): string | null =>
  a.boThang !== false ? t('Bỏ việc…') : a.status === 'pending' && !a.deNghiBo ? t('Đề nghị bỏ…') : null;

/** N170: thẻ "Chờ Head duyệt bỏ · hết dd/mm · lý do" trên dòng việc (mẫu thẻ chờ xoá Case) — người gửi Rút lại (Hoàn tác ngắn). */
export function TheDeNghiBo({ a, onXong }: { a: CoordAction; onXong: () => void }) {
  const dn = a.deNghiBo;
  return dn ? <DaiChoBo yc={dn.id} han={dn.han} lyDo={dn.lyDo} xin={dn.nguoiXin} nhan={t('Tạm dừng · chờ Head duyệt bỏ')} onXong={onXong} /> : null;
}

/**
 * Bỏ việc (lý do gõ tay, N434) + Hoàn tác — việc GVCN (`/phoi-hop-sos/:id/remove`) hoặc việc TVV (`/y-thuc/bao-ph/:id/bo`).
 * N170 `deNghi`: việc hệ thống sinh — cùng hộp lý do, gửi "Đề nghị bỏ" (`/de-nghi-bo`, Head duyệt); Hoàn tác = Rút đề nghị.
 */
export function FormBo({ id, tvv, deNghi = false, onDong, onXong }: { id: number; tvv: number | null; deNghi?: boolean; onDong: () => void; onXong: () => void }) {
  const toast = useToast();
  const [chu, setChu] = useState('');
  const [busy, setBusy] = useState(false);
  const loi = loiLyDoBo(chu);
  const [dong, hopHoi] = useDongLyDo(chu, onDong);
  const bo = async () => {
    if (loi || busy) return;
    setBusy(true);
    try {
      const lyDo = { reasonCode: 'other', reasonText: chu.trim() };
      if (deNghi) {
        const v = await api.post<CoordAction>(`/phoi-hop-sos/${id}/de-nghi-bo`, lyDo);
        const yc = v?.deNghiBo?.id;
        invalidate('/yeu-cau'); invalidate('/my-work'); invalidate('/tuyen');
        if (yc) toast.hoanTac(t('Đã gửi đề nghị bỏ — chờ Head duyệt'), () => void api.post(`/yeu-cau/${yc}/rut`).then(() => { invalidate('/yeu-cau'); invalidate('/my-work'); invalidate('/tuyen'); onXong(); },
          (e: any) => toast.push('error', e?.message ?? t('Không lưu được'))), { key: `de-nghi-bo:${id}` });
        else toast.push('ok', t('Đã gửi đề nghị bỏ — chờ Head duyệt'));
        onXong();
        return;
      }
      if (tvv) await api.post(`/y-thuc/bao-ph/${tvv}/bo`, { lyDo: 'other', lyDoKhac: chu.trim() });
      else await api.post(`/phoi-hop-sos/${id}/remove`, lyDo);
      toast.hoanTac(t('Đã bỏ việc này'), () => {
        api.post(tvv ? `/y-thuc/bao-ph/${tvv}/khoi-phuc` : `/phoi-hop-sos/${id}/mo-lai`).then(() => { invalidate('/classes'); invalidate('/students'); invalidate('/my-work'); onXong(); },
          (e: any) => toast.push('error', e?.message ?? t('Không lưu được')));
      }, { key: `phoi-hop-bo:${tvv ? `t${tvv}` : id}` });
      onXong();
    } catch (e: any) { toast.push('error', e.message); } finally { setBusy(false); }
  };
  return (
    <div className="mt-1 grid gap-2 rounded-lg p-2.5" style={{ background: 'var(--surface-2)' }}>
      <OLyDoBo value={chu} onChange={setChu} onGui={() => void bo()} onDong={dong} />
      <span className="flex flex-wrap items-center justify-end gap-1.5">
        {deNghi && <span className="mr-auto text-[13px] text-dim">{t('Việc tạm dừng tối đa 3 ngày chờ Head duyệt')}</span>}
        <button type="button" className="btn btn-sm" onClick={dong} disabled={busy}>{t('Đóng')}</button>
        <button type="button" className="btn btn-sm btn-primary" disabled={busy || !!loi} title={loi ?? undefined} onClick={() => void bo()}>{deNghi ? t('Gửi đề nghị bỏ') : t('Bỏ việc này')}</button>
      </span>
      {hopHoi}
    </div>
  );
}
