import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, invalidate } from '../../lib/api.ts';
import { useApi } from '../../lib/useApi.ts';
import { useToast } from '../../ui/Toast.tsx';
import { ChipSos } from '../../ui/ChipSos.tsx';
import { NutChon } from '../../ui/ui.tsx';
import { MenuDong } from '../../ui/MenuDong.tsx';
import { DauQuaHan, LOP_MUC_HAN, Nhan } from '../../ui/Nhan.tsx';
import { HanBam } from '../../ui/HanBam.tsx';
import { ODiem } from '../../ui/ODiem.tsx';
import { ONgay } from '../../ui/ONgay.tsx';
import { ChonNguoi } from '../../ui/PeoplePicker.tsx';
import { BangChung } from '../../ui/BangChung.tsx';
import { OKhac } from '../../ui/OKhac.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import {
  COORDINATION_REMOVE_REASON_LABEL, COORDINATION_USER_REMOVE_REASONS, GHI_CHU_MEETING_TOI_THIEU, chuDiem, kiemGhiRoKhac, laMeetingCx,
  reasonNeedsText, mucHan, ngay as ngayHien, hoanTacXacNhanDuoc, datTheSos, mucDiem, nhanDocTheSos, type NguoiChon } from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';
import type { CoordAction, CoordTurn } from './kieu.ts';

/**
 * MỘT VIỆC CON PHỐI HỢP SOS (N91 + YT-3 — panel `phoi_hop_viec:{id}` của Công việc / hồ sơ HV / bước Tuyến): thẻ HV (tên · SOS · một dòng điểm) · trạng thái ·
 * Kết quả · ⋯ (Bỏ việc / Đưa lại / Khôi phục). Hoàn thành ở nút trạng thái đầu panel (khung chung, N113); Sửa nội dung đã xác nhận: form tại dòng (Ngày + Nội dung
 * + Tệp, Người thực hiện), Hoàn tác 10 s. Dọn N91 (03/12): bỏ bảng nhiều HV của một lớp (lô "Xác nhận n HV", cột Tuyến, khay, chế độ TVV) — không còn lối vào.
 */
const HOAN_TAC_PHOI_HOP_MS = 10_000;

/**
 * Rà chủ SP 12/11 ("các trường thông tin dưới tên HV… chưa phân loại rõ"): dòng phụ dưới tên em CHIA LOẠI, một thành phần cho panel Công việc,
 * tab hồ sơ lớp, hồ sơ HV — thẻ LƯỢT (nền nhạt) · "Overall" mờ + số ✓ / ✗ ba màu (`ODiem`) + "/ kỳ vọng" · "Trượt" mờ + chip kỹ năng. Mỗi khối không ngắt
 * dòng bên trong; thiếu chỗ thì xuống dòng GIỮA các khối — không cắt "…". `anLuot`: ô đã ghi lượt (hồ sơ HV).
 */
function DiemMotDong({ th, anLuot = false }: { th: CoordTurn['the']; anLuot?: boolean }) {
  const pt = !!th.pt;
  return (
    <span role="img" aria-label={nhanDocTheSos(th)} className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] leading-snug">
      {!anLuot && <span aria-hidden className="inline-flex h-5 items-center whitespace-nowrap rounded-md px-1.5 text-xs font-semibold text-dim" style={{ background: 'var(--surface-2)' }}>{th.luot}</span>}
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
    </span>
  );
}

/** Lưới Học viên · Trạng thái + Kết quả · ⋯ (375: xếp dọc). */
const HANG = 'grid grid-cols-[minmax(0,1fr)_240px_92px] max-sm:grid-cols-[minmax(0,1fr)_auto]';
const O = 'min-w-0 px-2.5 py-2.5 max-sm:col-span-2 max-sm:px-0 max-sm:py-1';

export function ViecPhoiHop({ turns, viecId, onChanged, lop }: {
  /** `GET /students/:id/phoi-hop-sos` của HV. */ turns: CoordTurn[];
  viecId: number; onChanged: () => void;
  /** Mã lớp — câu "Xong việc này ở {lớp}" khi việc đã xong / bỏ. */ lop?: string;
}) {
  /* Việc vừa lưu đứng nguyên chỗ (nền xanh nhạt, Hoàn tác) tới khi đóng panel. */
  const [vua, setVua] = useState(false);
  const d = useMemo(() => {
    for (const luot of turns) for (const a of luot.actions) if (a.id === viecId && a.status !== 'removed' && (vua || a.status === 'pending')) return { luot, a };
    return null;
  }, [turns, viecId, vua]);
  if (!d) {
    return (
      <div role="status" className="grid justify-items-center gap-2.5 px-4 pb-6 pt-12 text-center">
        <span aria-hidden className="grid h-11 w-11 place-items-center rounded-full border text-xl font-bold text-ok bg-ok-bg border-ok-line">✓</span>
        <b className="text-[16px] font-bold text-[color:var(--text)]">{lop ? t('Xong việc này ở {lop}', { lop }) : t('Không còn HV nào cần làm')}</b>
      </div>
    );
  }
  return <DongPhoiHop d={d} vua={vua} onVua={setVua} onChanged={onChanged} />;
}

/** Trạng thái chung một việc: form đang mở, Hoàn tác, Đưa lại. */
function useViec(a: CoordAction, onVua: (co: boolean) => void, onChanged: () => void) {
  const toast = useToast();
  const [mo, setMo] = useState<null | 'xac-nhan' | 'ghi' | 'bo'>(null);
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
  return { mo, setMo, du, setDu, doi, moLai, daLuu };
}

function DongPhoiHop({ d, vua, onVua, onChanged }: { d: { luot: CoordTurn; a: CoordAction }; vua: boolean; onVua: (co: boolean) => void; onChanged: () => void }) {
  const { luot, a } = d;
  const lam = a.lamDuoc ?? luot.canAct;   // GV-2: cờ theo từng việc (người được giao)
  const { mo, setMo, du, setDu, doi, moLai, daLuu } = useViec(a, onVua, onChanged);
  const nen = vua ? 'bg-[rgb(var(--ok-bg-rgb)/0.7)]' : mo === 'xac-nhan' || mo === 'ghi' ? 'bg-[color:var(--accent-soft)]' : '';
  return (
    <div role="row" className={`${HANG} border-b ${nen}`} style={{ borderColor: 'var(--line)' }}>
      <span role="cell" className="min-w-0 py-2.5 pr-2.5 max-sm:pb-1">
        <span className="flex flex-wrap items-center gap-2">
          <Link to={`/hoc-vien/${luot.studentId}?tab=y-thuc&sub=phoi-hop`} className="text-[14px] font-semibold text-[color:var(--text)] no-underline hover:text-[color:var(--accent)] hover:underline max-sm:inline-flex max-sm:min-h-[44px] max-sm:items-center">{luot.studentName}</Link>
          {luot.sosLevel !== null && <ChipSos muc={luot.sosLevel} kyNang={luot.kyNangNgan} hienKyNang={false} dot={`MT${luot.attemptNo}`} ten={luot.studentName} tinh />}
        </span>
        <DiemMotDong th={luot.the} />
      </span>
      {mo === 'xac-nhan' ? (
        <span role="cell" className={`${O} col-span-2`}><FormXacNhan a={a} onDong={() => setMo(null)} onLuu={() => daLuu(a.status, false)} onTaiLai={doi} /></span>
      ) : mo === 'ghi' ? (
        <span role="cell" className={`${O} col-span-2`}><FormTvv a={a} onDong={() => setMo(null)} onLuu={() => daLuu(a.status, true)} /></span>
      ) : (
        <>
          <span role="cell" className={`${O} max-sm:order-3`}>
            {a.status === 'done' ? (
              <span className="grid justify-items-start gap-0.5">
                <span className="whitespace-nowrap text-sm font-semibold tabular-nums text-ok">✓ {a.performedOn ? ngayHien(a.performedOn) : ''}{vua ? ` · ${t('Bạn')}` : ''}</span>
                {a.performerName && <span className="text-[13px] text-dim">{a.performerName}</span>}
                {lam && <button type="button" className="link min-h-[44px] appearance-none border-0 bg-transparent p-0 text-[13px] font-semibold sm:min-h-0" onClick={() => setMo('xac-nhan')}>{t('Sửa')}</button>}
              </span>
            ) : lam ? null   /* YT-3 (N113): Hoàn thành ở nút trạng thái đầu panel (cùng `confirmCoordination`), không nút thứ hai */
            : <span className="text-[13px] text-dim">{t('Chờ GVCN')}</span>}
            <span className="mt-1.5 block empty:hidden"><OKetQua a={a} du={du} onDu={() => setDu((v) => !v)} onGhi={() => setMo('ghi')} /></span>
          </span>
          <span role="cell" className="relative py-2.5 text-right max-sm:col-start-2 max-sm:row-start-1 max-sm:pb-1">
            <Menu3 a={a} canAct={lam} onBo={() => setMo('bo')} onMoLai={() => void moLai()} />
          </span>
        </>
      )}
      {mo === 'bo' && (
        <span role="cell" className="col-span-full pb-3">
          <FormBo id={a.id} onDong={() => setMo(null)} onXong={() => { setMo(null); doi(); }} />
        </span>
      )}
    </div>
  );
}

/**
 * Hạn — luật hạn NHẸ HƠN (chủ SP 22/11): dd/mm/yyyy tô theo `mucHan` (chữ phụ · vàng còn ≤ 2 ngày · đỏ + nền đỏ nhạt quá hạn, không ⚠).
 * `soNgay`: dòng việc panel Công việc thêm "quá hạn n ngày"; hồ sơ HV / lớp chỉ tô màu ngày.
 */
function HanEm({ han, soNgay = true, onSua }: { han: string; soNgay?: boolean; /** Chủ SP 26/11: có quyền sửa hạn → bấm ngày mở ô sửa (không mục "Sửa hạn…" ở ⋯). */ onSua?: () => void }) {
  const { homNay } = useNgayNghiepVu();
  if (!homNay) return null;
  const muc = mucHan(han, homNay);
  const ve = <>{muc === 'qua' && <DauQuaHan />}{ngayHien(han)}</>;
  return (
    <span className={`mt-1 block whitespace-nowrap text-[13px] tabular-nums ${LOP_MUC_HAN[muc]}`}>
      {onSua ? <HanBam ten={ngayHien(han)} onClick={onSua}>{ve}</HanBam> : ve}
    </span>
  );
}

/** Ô ③: Nội dung GVCN ghi (2 dòng + Xem đủ); Meeting CX: TVV báo gì — chờ / chưa liên hệ được / đã báo; người có quyền thấy nút Ghi kết quả. */
function OKetQua({ a, du, onDu, onGhi, anHan = false }: { a: CoordAction; du: boolean; onDu: () => void; onGhi: () => void;
  /** Hồ sơ: hạn Trao đổi với PH đã ở cột hạn, nút Ghi kết quả / Sửa ở cột nút của dòng. */ anHan?: boolean }) {
  const { homNay } = useNgayNghiepVu();
  const v = a.tvv;
  const chu = (s: string | null) => s ? (
    <>
      <p className={`m-0 text-sm leading-normal text-[color:var(--text)] ${du ? '' : 'line-clamp-2'}`}>{s}</p>
      {s.length > 90 && <button type="button" className="link mt-1 appearance-none border-0 bg-transparent p-0 text-[13px] font-semibold" aria-expanded={du} onClick={onDu}>{du ? t('Thu gọn') : t('Xem đủ')}</button>}
    </>
  ) : null;
  /* Rà PTA (3): Meeting xác nhận trước PR không có việc TVV — hiện ghi chú GVCN như việc khác. */
  if (laMeetingCx(a.kind) && a.status === 'done' && v) {
    const ten = v.tvv ? t('TVV {ten}', { ten: v.tvv }) : t('GVCN');
    return (
      <span className="grid justify-items-start gap-1">
        {v.trangThai === 'xong' ? <Nhan tone="ok">{t('Đã báo PH')}{v.lan ? ` · ${ngayHien(v.lan.ngay)}` : ''}</Nhan>
          : v.lan ? <Nhan tone="soon">{t('Chưa liên hệ được · lần {n}', { n: v.soLan })}</Nhan>
          : <Nhan tone="doing">{v.coTheGhi ? t('Chờ bạn báo PH') : v.tvv ? t('Chờ {ten}', { ten }) : t('Chưa có TVV — GVCN báo')}</Nhan>}
        {v.trangThai === 'mo' && !anHan && <HanEm han={v.han} />}
        {chu(v.lan?.ghiChu ?? null)}
        {!anHan && v.coTheGhi && v.trangThai === 'mo' && <button type="button" className="btn btn-primary btn-sm mt-1 min-h-[44px] sm:min-h-[30px]" onClick={onGhi}>{t('Ghi kết quả')}</button>}
        {!anHan && v.coTheGhi && v.trangThai === 'xong' && <button type="button" className="link appearance-none border-0 bg-transparent p-0 text-[13px] font-semibold" onClick={onGhi}>{t('Sửa')}</button>}
      </span>
    );
  }
  if (a.status !== 'done') return null;
  if (!a.note) return <span className="text-[13px] text-faint">{t('Chưa ghi kết quả')}</span>;
  return <span className="block">{chu(a.note)}</span>;
}

/** ⋯ — việc ít dùng: Bỏ việc… · Đưa lại Cần xử lý (việc đã làm) · Khôi phục. */
function Menu3({ a, canAct, onBo, onMoLai }: { a: CoordAction; canAct: boolean; onBo: () => void; onMoLai: () => void }) {
  /* Khôi phục: chỉ việc NGƯỜI DÙNG bỏ (việc hệ thống bỏ theo điểm không khôi phục tay). */
  const khoiPhuc = a.status === 'removed' && (COORDINATION_USER_REMOVE_REASONS as readonly string[]).includes(a.removeReasonCode ?? '');
  const muc: [string, () => void][] = !canAct ? [] : a.status === 'done' ? [[t('Đưa lại Cần xử lý'), onMoLai], [t('Bỏ việc…'), onBo]]
    : a.status === 'removed' ? (khoiPhuc ? [[t('Khôi phục'), onMoLai]] : [])
    : [[t('Bỏ việc…'), onBo]];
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
          placeholder={meeting ? t('Cần báo gia đình gì, mời ai họp') : t('Đã trao đổi gì, HV / gia đình phản hồi gì, hẹn gì')} />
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

/** TVV (hoặc GVCN khi em chưa có TVV) ghi kết quả như Trao đổi với PH về ý thức: Kết quả · Ngày · Nội dung (≥ 10 ký tự). SĐT phụ huynh đọc khi mở form. */
function FormTvv({ a, onDong, onLuu }: { a: CoordAction; onDong: () => void; onLuu: () => void }) {
  const toast = useToast();
  const { homNay } = useNgayNghiepVu();
  const v = a.tvv!;
  const { data } = useApi<{ lienHe: { ten: string | null; quanHe: string | null; sdt: string | null } }>(`/y-thuc/bao-ph/${v.viecId}`, [v.viecId]);
  const [kq, setKq] = useState<'da_bao' | 'chua_lien_he'>('da_bao');
  const [ngay, setNgay] = useState(homNay);
  const [nd, setNd] = useState('');
  const [busy, setBusy] = useState(false);
  const [daBam, setDaBam] = useState(false);
  const khoa = useRef(`${v.viecId}-${Date.now()}`);
  const toiThieu = v.toiThieu ?? GHI_CHU_MEETING_TOI_THIEU;   // CAU-HINH-CASE-SOS: bước TVV của bản chụp
  const loi = kq === 'da_bao' && nd.trim().length < toiThieu ? t('Nội dung ít nhất {n} ký tự.', { n: toiThieu }) : null;
  const luu = async () => {
    setDaBam(true);
    if (loi) return;
    setBusy(true);
    try { await api.post('/y-thuc/bao-ph/ghi', { viecIds: [v.viecId], ketQua: kq, ngay, ghiChu: nd.trim(), khoa: khoa.current }); onLuu(); }
    catch (e: any) { toast.push('error', e.message); } finally { setBusy(false); }
  };
  const lh = data?.lienHe;
  return (
    <div className="grid gap-2.5 text-left">
      {lh?.sdt && <span className="flex flex-wrap items-center gap-2 text-[13px] text-dim">{t('PH')} <b className="text-[color:var(--text)]">{[lh.ten, lh.quanHe && `(${lh.quanHe})`].filter(Boolean).join(' ')}</b>
        <span className="tabular-nums text-[color:var(--text)]">{lh.sdt}</span></span>}{/* N126 ⑱: số PH là chữ, không nút gọi */}
      <span className="flex flex-wrap items-center gap-2"><span className="text-sm font-bold">{t('Kết quả')}</span>
        <NutChon nho chon={kq === 'da_bao'} onClick={() => setKq('da_bao')}>{t('Đã báo PH')}</NutChon></span>{/* CV-M2 (N100): bỏ "Chưa liên hệ được" */}
      <span className="flex flex-wrap items-center gap-x-3 gap-y-2"><span className="text-sm font-bold">{t('Ngày')} <span className="text-late">*</span></span>
        <span className="block w-[11.5rem]"><ONgay kieu="ngay" value={ngay} onChange={setNgay} toiDa={homNay} ariaLabel={t('Ngày')} /></span></span>
      <label className="grid gap-1.5 text-sm font-bold"><span>{t('Nội dung')} <span className="text-late">*</span></span>
        <textarea className="field min-h-[76px] w-full font-normal" rows={3} value={nd} onChange={(e) => setNd(e.target.value)} aria-invalid={daBam && !!loi}
          placeholder={t('Đã báo PH gì, hẹn họp ngày nào, kết quả buổi họp')} /></label>
      {daBam && loi && <span className="text-[13px] text-late">{loi}</span>}
      <span className="flex items-center justify-end gap-2">
        <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-[30px]" disabled={busy} onClick={onDong}>{t('Đóng')}</button>
        <button type="button" className="btn btn-primary btn-sm min-h-[44px] sm:min-h-[30px]" disabled={busy} onClick={() => void luu()}>{busy ? t('Đang lưu…') : t('Lưu')}</button>
      </span>
    </div>
  );
}

/** Bỏ việc (lý do chọn nhanh, "Khác" bắt chữ) + Hoàn tác — `/phoi-hop-sos/:id/remove`. */
function FormBo({ id, onDong, onXong }: { id: number; onDong: () => void; onXong: () => void }) {
  const toast = useToast();
  const [ly, setLy] = useState('');
  const [chu, setChu] = useState('');
  const [busy, setBusy] = useState(false);
  const loiChu = reasonNeedsText(ly) ? kiemGhiRoKhac(chu) : null;
  const bo = async () => {
    if (!ly || loiChu) return;
    setBusy(true);
    try {
      await api.post(`/phoi-hop-sos/${id}/remove`, { reasonCode: ly, reasonText: reasonNeedsText(ly) ? chu.trim() : undefined });
      toast.hoanTac(t('Đã bỏ việc này'), () => {
        api.post(`/phoi-hop-sos/${id}/mo-lai`).then(() => { invalidate('/classes'); invalidate('/students'); invalidate('/my-work'); onXong(); },
          (e: any) => toast.push('error', e?.message ?? t('Không lưu được')));
      }, { key: `phoi-hop-bo:${id}` });
      onXong();
    } catch (e: any) { toast.push('error', e.message); } finally { setBusy(false); }
  };
  return (
    <div className="mt-1 grid gap-2 rounded-lg p-2.5" style={{ background: 'var(--surface-2)' }}>
      <span className="flex flex-wrap gap-1.5">{COORDINATION_USER_REMOVE_REASONS.map((r) => <NutChon key={r} nho chon={ly === r} onClick={() => setLy(r)}>{COORDINATION_REMOVE_REASON_LABEL[r]}</NutChon>)}</span>
      <OKhac hien={reasonNeedsText(ly)} value={chu} onChange={setChu} goiY={t('Ví dụ: Gia đình xin dời sang tuần sau')} loi={loiChu} />
      <span className="flex justify-end gap-1.5">
        <button type="button" className="btn btn-sm" onClick={onDong} disabled={busy}>{t('Đóng')}</button>
        <button type="button" className="btn btn-sm btn-primary" disabled={busy || !ly || !!loiChu} title={!ly ? t('Chọn một lý do.') : loiChu ?? undefined} onClick={() => void bo()}>{t('Bỏ việc này')}</button>
      </span>
    </div>
  );
}
