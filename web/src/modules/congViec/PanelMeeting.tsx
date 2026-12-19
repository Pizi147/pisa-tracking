import { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../../lib/api.ts';
import { KhoiTuyen } from '../yThuc/KhoiTuyen.tsx';
import { useApi } from '../../lib/useApi.ts';
import { useSession } from '../../lib/session.tsx';
import { KhungPanel, useBaoDangSua } from '../../ui/KhungPanel.tsx';
import { boChuRoi } from '../../ui/khungPanelChung.ts';
import { BoiCanh } from '../../ui/KhuonViec.tsx';
import { dauTuViec } from './dauPanelViec.tsx';
import { ChipSos } from '../../ui/ChipSos.tsx';
import { ONgay } from '../../ui/ONgay.tsx';
import { DsLichSu, LichSuGap } from '../../ui/LichSuThayDoi.tsx';
import { useToast } from '../../ui/Toast.tsx';
import { ErrorState, Skeleton } from '../../ui/ui.tsx';
import { HIEN_PH, TRAN_CHU_DAI } from '@shared/domain/index.ts';
import { useNgayHan } from '../../ui/hanNgan.ts';
import { t } from '@shared/i18n/index.ts';
import { MenuDong } from '../../ui/MenuDong.tsx';
import { NUT_DONG } from '../../ui/KhungPanel.tsx';
import { BaoDoiViec, DongTheoDoi, KhoiGiaoViec, dongLichSuGiao, duongGiaoViec, lamMoiGiaoViec, thaoTacChung, useGiaoViec, useHn, type KhoiGv, type ThaoTacKhoi } from './KhoiGiaoViec.tsx';
import { lucVn } from './gioVn.ts';
import type { WorkItem } from '../worklist/WorkList.tsx';
import type { Tuyen } from '../yThuc/kieu.ts';
import { MucViecCon, TuyenViec } from './MucViecCon.tsx';
import { ChuNhe, OSoan } from '../../ui/ChuDinhDang.tsx';
import { boAnhVuaDan, useAnhO } from '../../ui/HangAnh.tsx';

import { BinhLuanViec } from './BinhLuanViec.tsx';
/** `GET /phoi-hop-sos/:id/meeting` — hai phần (Xếp lịch họp · Kết quả meeting) + id việc Trao đổi với PH sau Meeting của TVV. */
export type MeetingBaPhan = { phoiHopId: number | null; xuLyId?: number | null; phan: KhoiGv[]; baoPhId: number | null;
  /** Bối cảnh đầu panel (G8a): SOS của lượt · ngày + GVCN xác nhận · ghi chú GVCN · PH (null = người xem không được thấy liên hệ). */
  boiCanh: { sos: number | null; ngay: string | null; gvcn: string | null; ghiChu: string | null; phuHuynh: { ten: string | null; quanHe: string | null; sdt: string | null } | null };
  /** TUYEN-0: tuyến Phối hợp SOS của em × lượt (Meeting: GVCN xác nhận → Xếp lịch họp → Kết quả meeting cuối). */ tuyen?: Tuyen | null };
/** "0903 118 260" — chỉ để đọc (N126 ⑱: số PH là chữ, không nút / link gọi). */
const sdtDoc = (s: string) => s.replace(/\D/g, '').replace(/^(\d{4})(\d{3})(\d+)$/, '$1 $2 $3');
export const duongMeeting = (phoiHopId: number) => `/phoi-hop-sos/${phoiHopId}/meeting`;
/** N282: dòng Meeting → đường panel (Meeting vi phạm theo lần xử lý). */
const duongCua = (it: WorkItem) => (it.xuLyId ? `/y-thuc/xu-ly/${it.xuLyId}/meeting` : it.phoiHopId ? duongMeeting(it.phoiHopId) : null);

/** "18/09 · 15:00" từ `YYYY-MM-DD[ HH:MM]`. */
const ngayGioDoc = (s: string, f: (d: string) => string) => `${f(s.slice(0, 10))}${s.length > 10 ? ` · ${s.slice(11, 16)}` : ''}`;

/**
 * PANEL MEETING CX / GĐCN (GV-2, B2; mockup v22 G8a / G8c / G8d / G8f) — dòng "Xếp lịch họp" (BPXL) và "Kết quả meeting" (CX) mở panel này: ba khối XẾP DỌC
 * cùng kiểu, không thứ tự, không chữ "chờ" — phần của mình mở để làm (khối Phụ trách · Hạn + ô + Hoàn thành), phần người khác gọn một dòng trạng thái.
 * Trao đổi với PH (TVV) chỉ một dòng ở đây (form ở panel Trao đổi với PH của TVV). Theo dõi: MỘT dòng cho cả việc (thêm / bỏ ở mọi phần). Lịch sử gộp ba phần.
 */
export function PanelMeeting({ it, onDong, onDaLam, onTiep }: { it: WorkItem; onDong: () => void; onDaLam: () => void; onTiep: (() => void) | null }) {
  const ngayHan = useNgayHan();
  const hn = useHn();
  const { data, error, reload } = useApi<MeetingBaPhan>(duongCua(it), [it.phoiHopId, it.xuLyId]);
  const [ban, setBan] = useState<KhoiGv[] | null>(null);
  useEffect(() => setBan(null), [data]);
  const phan = ban ?? data?.phan ?? null;
  const bp = useGiaoViec('bao_ph', data?.baoPhId);
  const bc = data?.boiCanh;
  /* Mockup G8a: em · lớp · chip SOS của lượt (đầu panel). */
  /* N287: mở từ chuông / link — dòng không mang HV, lớp → lấy từ tuyến của lượt (cùng request). */
  const em = data?.tuyen?.em;
  const dau = dauTuViec(it.studentName || !em ? it : { ...it, studentId: em.id, studentName: em.ten, classCode: it.classCode ?? em.lop ?? null }, bc?.sos ? <ChipSos muc={bc.sos} tinh /> : null);   // R4 P4: + hạn / "quá hạn n ngày"
  /* TUYEN-2 (mockup v27 T6a / T6b): panel là PHẦN CỦA NGƯỜI MỞ (dòng Xếp lịch họp → phần Xếp lịch; Kết quả meeting → phần Kết quả) — phần kia, GVCN xác nhận,
     Trao đổi với PH nằm trong khối Tuyến (một khối thay ba khối riêng). */
  const cuaToi = it.group === 'meeting_ket_qua' ? 'ket_qua' : 'xep_lich';
  const toiPhan = data?.phan.find((g) => g.meeting?.phan === cuaToi) ?? null;
  const tieuDe = toiPhan?.meeting?.ten ?? t('Meeting CX/GĐCN');
  /* A3-08 (AUDIT-2111): chân như mọi panel — Đóng trước, "Việc tiếp ›" sau. */
  /* TUYEN-2 (mockup v27 T6, PTA chốt): phần của mình đang mở → "Hoàn thành" là nút CHÍNH ở chân (nhất quán chân lưu); "Việc tiếp ›" phụ. */
  const [nutPhan, setNutPhan] = useState<NutPhan | null>(null);
  const toast = useToast();
  const baoHop = useBaoHop();
  /* Lỗi cẩm nang 03/12 (#2606 lệch 6, 9 — N100 / N113): Xếp lịch họp như Kết quả meeting — MỘT nút trạng thái ở khối đầu, MỘT ô Kết quả (khung chung; chữ ô cũ
     `meeting_phan.ket_qua` máy chủ đổ vào ô này khi trống — không mất). Hoàn thành gửi kèm Ngày giờ họp đang gõ ở "phần của bạn" + chữ Kết quả khung chung. */
  const ngayGio = useRef({ ngay: '', gio: '' });
  const thaoTacXep = useMemo<ThaoTacKhoi>(() => ({ ...thaoTacChung, hoanThanh: async (g, xong) => {
    if (!xong) return api.post<KhoiGv>(`${duongGiaoViec('meeting', g.id)}/mo-lai`);
    const { ngay, gio } = ngayGio.current;
    if (gio && !ngay) throw new Error(t('Chọn ngày họp trước khi ghi giờ.'));
    return api.post<KhoiGv>(`${duongGiaoViec('meeting', g.id)}/xong`, { ngayGio: ngay ? `${ngay}${gio ? ` ${gio}` : ''}` : null, ketQua: g.ketQua?.noiDung?.trim() || null });
  } }), []);
  /* RC09 (PR-36): nút chính khi đứng một mình ở chân (việc đã xong); chân panel tự hạ xuống nút phụ khi việc chưa xong. */
  const nutTiep = (chinh: boolean) => (onTiep ? <button type="button" className={`btn${chinh ? ' btn-primary' : ''} min-h-[44px] sm:min-h-[36px]`} onClick={() => boChuRoi(onTiep)}>{t('Việc tiếp ›')}</button> : undefined);
  const viecTiep = nutTiep(true);
  const chan = nutPhan?.mo
    ? { huy: { nhan: t('Đóng'), onClick: onDong }, phu: nutTiep(false), trai: nutPhan.loi ? <span className="text-bad">⚠ {nutPhan.loi}</span> : undefined,
        chinh: <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-[36px]" disabled={nutPhan.dang} onClick={nutPhan.lam}>{nutPhan.dang ? t('Đang lưu…') : t('Hoàn thành')}</button> }
    : { huy: { nhan: t('Đóng'), onClick: onDong }, chinh: viecTiep };
  if (error) return <KhungPanel hd="phoi-hop-sos" tieuDe={tieuDe} dau={dau} onDong={onDong}><ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} /></KhungPanel>;
  if (!phan) return <KhungPanel hd="phoi-hop-sos" tieuDe={tieuDe} dau={dau} onDong={onDong}><div className="pt-3"><Skeleton rows={6} /></div></KhungPanel>;
  /* KC-1 (N126 ⑨): đổi thuộc tính (Khẩn · hạn · theo dõi) không phải "xong" — `onDaLam` chỉ khi đổi trạng thái (`onDaDoi` của khối). */
  const datPhan = (g: KhoiGv, doiTrangThai = false) => { setBan(phan.map((x) => (x.id === g.id ? g : x))); if (doiTrangThai) onDaLam(); };
  const lichSu = [...phan.flatMap((g) => dongLichSuGiao(g, hn, g.meeting?.ten)), ...dongLichSuGiao(bp.g, hn, t('Trao đổi với PH'))].sort((a, b) => b.luc.localeCompare(a.luc));
  const tuyen = data?.tuyen ?? null;
  const minh = toiPhan ? phan.find((g) => g.id === toiPhan.id) ?? toiPhan : null;
  /* CV-2 (N100, N105, N113): Kết quả meeting = khối "Kết quả / ghi chú" + nút trạng thái ở khối đầu (không form + nút Hoàn thành riêng). Xếp lịch họp giữ ô ngày giờ. */
  const htMoi = !!minh?.hoanThanh;
  const xepMinh = minh?.meeting?.phan === 'xep_lich';
  const coHuy = xepMinh && !!minh?.meeting?.coTheHuy;
  const dauMenu = coHuy ? { ...dau, ghim: <MenuDong giuMenu nhan={t('Thao tác phụ')} lopNut={NUT_DONG} muc={[{ key: 'huy-hop', nhan: t('Huỷ họp'), onChon: () => { if (minh) void huyHopNgay(minh, baoHop(datPhan), reload, toast); } }]} /> } : dau;
  /* N137: ghi chú của bước GVCN xác nhận (họp vì sao) vào Mô tả việc con điền sẵn — Tuyến không mở sẵn bước đó (không lặp Mô tả). */
  const lyDoHop = tuyen?.buoc.find((b) => b.coNoiDung && b.noiDung && tuyen.buoc.some((c) => c.cha === b.khoa && c.ten !== 'Trao đổi với PH'))?.noiDung ?? (minh?.meeting?.xuLyId ? bc?.ghiChu : null) ?? null;   // N282: vi phạm = ghi chú lần xử lý
  /* Chủ SP 03/12: "xếp lịch họp với HV thôi nhé không phải với PH" — câu theo loại Meeting (`cx_meeting_student` = HV · `cx_meeting_family` = HV / PH). */
  const coPh = !!minh?.meeting?.coPh;
  const moTaHop = [minh?.meeting?.xuLyId ? (xepMinh ? t('Xếp lịch họp CX/GĐCN với **HV / PH** về vi phạm.') : t('Họp CX/GĐCN với **HV / PH** về vi phạm — *ghi kết quả họp*.'))   // N282
    : xepMinh ? (coPh ? t('Xếp lịch họp CX/GĐCN với **HV / PH** sau Mock.') : t('Xếp lịch họp CX/GĐCN với **HV** sau Mock.'))
    : coPh ? t('Họp CX/GĐCN với **HV / PH** sau Mock — *ghi kết quả họp*.') : t('Họp CX/GĐCN với **HV** sau Mock — *ghi kết quả họp*.'),
    lyDoHop ? `**${t('Ghi chú GVCN')}:** ${lyDoHop}` : null].filter(Boolean).join('\n');
  if (tuyen && minh) return (
    <KhungPanel hd="phoi-hop-sos" tieuDe={tieuDe} dau={dauMenu} onDong={onDong} chan={htMoi ? { huy: { nhan: t('Đóng'), onClick: onDong }, chinh: viecTiep } : chan}>
      <div className="flex flex-col gap-4 pt-4">
        {/* PTA 03/12: Ngày giờ họp là ô làm việc chính — ngay dưới khối đầu (trên Mô tả việc chính), khung viền rõ. */}
        <KhoiGiaoViec tenHv={it.studentName} g={minh} dat={datPhan} reload={reload} onDaDoi={onDaLam} thaoTac={xepMinh ? thaoTacXep : undefined}
          sauDau={htMoi && xepMinh ? <PhanMeeting g={minh} dat={datPhan} reload={reload} trongPanel huyNgoai={coHuy}
            chiNgayGio={(ngay, gio) => { ngayGio.current = { ngay, gio }; }} /> : undefined} moTaMacDinh={moTaHop} />
        {/* Bước GVCN xác nhận (cha của hai phần) mở sẵn: nội dung gửi — họp vì sao. */}
        {/* Chủ SP 03/12: việc con không lặp khối "Việc chính" — giữ "Mô tả việc chính" gập + link "SOS · HV ›" đầu panel (mở việc chính để gia hạn / Hoàn thành). */}
        <TuyenViec g={minh} tuyen={tuyen} anCha />
        {/* Chủ SP 03/12: việc con SOS không dòng Phụ huynh / SĐT (hồ sơ HV vẫn có). */}
        {!htMoi && <PhanMeeting g={minh} dat={datPhan} reload={reload} trongPanel baoChan={setNutPhan} huyNgoai={coHuy} />}
        <MucViecCon g={minh} onDoi={reload} coTuyen />
        <BinhLuanViec loai={minh.loai} id={minh.id} />
        <LichSuGap menu muc so={lichSu.length || null} tieuDe={t('Nhật ký')} phu={t('Người giao · Theo dõi · Lịch sử')}>
          <DsLichSu dong={lichSu.map((l, i) => ({ key: i, gio: lucVn(l.luc), ai: l.nguoi, viec: l.tieu, phu: l.phu }))} />
        </LichSuGap>
      </div>
    </KhungPanel>
  );
  return (
    <KhungPanel hd="phoi-hop-sos" tieuDe={tieuDe} dau={dau} onDong={onDong} chan={chan}>
      <div className="flex flex-col gap-3 pt-4">
        {/* NHẸ HƠN PR-2b (chủ SP 22/11 mục 6.4): Theo dõi chung của cả việc Meeting lên ĐẦU thân panel. */}
        <DongTheoDoi rieng ds={bp.g ? [...phan, bp.g] : phan} reload={reload}
          dat={(ds) => { setBan(ds.filter((x) => x.loai === 'meeting')); const b = ds.find((x) => x.loai === 'bao_ph'); if (b) bp.dat(b); }} />
        {/* Mockup G8a: họp vì sao (SOS · ngày · GVCN · ghi chú) + liên hệ ai (PH · SĐT bấm gọi) — dữ liệu đi cùng GET panel. */}
        {bc && <BoiCanh dong={[
          [bc.sos ? t('Lên SOS {n}', { n: bc.sos }) : t('GVCN xác nhận'), [bc.ngay ? ngayHan(bc.ngay) : null, bc.gvcn ? t('GVCN {ten}', { ten: bc.gvcn }) : null, bc.ghiChu].filter(Boolean).join(' · ') || null],
          [t('Phụ huynh'), HIEN_PH && (bc.phuHuynh?.ten || bc.phuHuynh?.sdt) ? <span className="flex flex-wrap items-center gap-x-1.5">{bc.phuHuynh.ten}{bc.phuHuynh.ten && bc.phuHuynh.quanHe ? ` (${bc.phuHuynh.quanHe})` : ''}
            {bc.phuHuynh.sdt && <>{bc.phuHuynh.ten ? ' · ' : ''}<span className="tabular-nums">{sdtDoc(bc.phuHuynh.sdt)}</span></>}</span> : null],
        ]} />}
        {phan.map((g) => <PhanMeeting key={g.id} g={g} dat={datPhan} reload={reload} />)}
        {bp.g && <DongBaoPh g={bp.g} />}
        {/* PR-38c (N251 mục 10): người xem không có phần nào (Head / QL xem) vẫn thấy Tuyến của lượt — cùng dữ liệu GET panel, 0 request thêm. */}
        {tuyen && <KhoiTuyen tuyen={tuyen} anCha />}
        {it.phoiHopId ? <BinhLuanViec loai="phoi_hop" id={it.phoiHopId} /> : toiPhan ? <BinhLuanViec loai="meeting" id={toiPhan.id} /> : null}
        <LichSuGap menu muc so={lichSu.length || null} tieuDe={t('Nhật ký')} phu={t('Người giao · Theo dõi · Lịch sử')}>
          <DsLichSu dong={lichSu.map((l, i) => ({ key: i, gio: lucVn(l.luc), ai: l.nguoi, viec: l.tieu, phu: l.phu }))} />
        </LichSuGap>
      </div>
    </KhungPanel>
  );
}

/** Dòng gọn phần Trao đổi với PH (TVV) trong panel Meeting — trạng thái · người · hạn (mockup G8a). */
function DongBaoPh({ g }: { g: KhoiGv }) {
  const hn = useHn();
  const ngayHan = useNgayHan();
  return (
    <section className="flex min-h-[44px] flex-wrap items-center gap-x-2.5 gap-y-1 rounded-[10px] border px-3 py-2" style={{ borderColor: 'var(--line)', background: g.mo ? 'var(--surface)' : 'var(--surface-2)' }}
      aria-label={t('Trao đổi với PH')}>
      <h3 className="m-0 text-[14px] font-bold">{t('Trao đổi với PH')}</h3>
      <TheTrangThai xong={!g.mo} chu={g.mo ? t('Chưa xong') : t('Đã báo PH')} />
      <span className="text-[13px] text-dim">{[g.phuTrach.map((x) => x.ten).filter(Boolean).join(', ') || null, g.mo && g.han ? t('hạn {ngay}', { ngay: ngayHan(g.han) }) : null].filter(Boolean).join(' · ')}</span>
    </section>
  );
}

const TheTrangThai = ({ xong, chu }: { xong: boolean; chu: string }) => (
  <span className={`inline-flex h-[22px] items-center whitespace-nowrap rounded-md border px-2 text-xs font-semibold ${xong ? 'border-ok-line bg-ok-bg text-ok' : 'text-dim'}`}
    style={xong ? undefined : { borderColor: 'var(--line-strong)', background: 'var(--surface-2)' }}>{xong ? `✓ ${chu}` : chu}</span>
);

/**
 * MỘT PHẦN MEETING (G8): đầu "Tên · trạng thái · ai · lúc" · phần của mình (máy chủ `coTheLam`) chưa xong → khối Phụ trách · Hạn + ô (Xếp lịch: Ngày giờ họp
 * tuỳ chọn = ô ngày gõ được + lịch + ô giờ, Kết quả tuỳ chọn; Kết quả meeting: Kết quả tuỳ chọn) + Hoàn thành. Người bấm không phải người phụ trách (TVV nhập hộ
 * CX) → dòng "Phụ trách {tên}" (bcph 30/11). Xong → dải "✓ {phần} · Xong · Hoàn tác" 10 giây; đã xong vẫn sửa thẳng ô — "Lưu" khi đổi + Hoàn tác (XM SVX A2; lưu = sửa, có lịch sử). Phần đã bỏ (Meeting đưa về Cần xử lý) chỉ đọc.
 */
/** N168 (chủ SP 08/12): Huỷ họp như Xoá việc — huỷ NGAY (không ô lý do), thông báo "Đã huỷ họp · Hoàn tác" (= Khôi phục họp, máy chủ giữ trạng thái cũ). */
type DatPhan = (g: KhoiGv, doiTrangThai?: boolean) => void;
/** Huỷ / khôi phục họp: danh sách tải lại một lần, đầu panel thôi ghi "Hoàn thành {ngày}" (việc mở từ Đã hoàn thành) — cùng đường "mở lại". */
function useBaoHop(): (dat: DatPhan) => DatPhan {
  const baoDoi = useContext(BaoDoiViec);
  return (dat) => (g) => { dat(g); baoDoi?.({ loai: 'meeting', id: g.id, han: g.han, moLai: true, taiLai: true }); };
}
async function huyHopNgay(g: KhoiGv, dat: DatPhan, reload: () => void, toast: ReturnType<typeof useToast>): Promise<void> {
  try {
    dat(await api.post<KhoiGv>(`${duongGiaoViec('meeting', g.id)}/huy-hop`, { lyDo: null })); lamMoiGiaoViec(g.studentId); reload();
    toast.hoanTac(t('Đã huỷ họp'), () => { void khoiPhucHop(g, dat, reload, toast); }, { key: `huy-hop:${g.id}` });
  } catch (e: any) { toast.push('error', e?.message ?? t('Không lưu được')); reload(); }
}
async function khoiPhucHop(g: KhoiGv, dat: DatPhan, reload: () => void, toast: ReturnType<typeof useToast>): Promise<void> {
  try { dat(await api.post<KhoiGv>(`${duongGiaoViec('meeting', g.id)}/khoi-phuc-hop`)); lamMoiGiaoViec(g.studentId); reload(); toast.push('ok', t('Đã khôi phục họp')); }
  catch (e: any) { toast.push('error', e?.message ?? t('Không lưu được')); reload(); }
}
/** TUYEN-2: nút Hoàn thành của phần đang mở — panel vẽ ở chân. */
type NutPhan = { mo: boolean; dang: boolean; loi: string | null; lam: () => void };
export function PhanMeeting({ g, dat, reload, trongPanel, baoChan, huyNgoai, chiNgayGio }: { g: KhoiGv; /** KC-1: `doiTrangThai` = Hoàn thành / mở lại. Huỷ / khôi phục họp không phải "xong" → không báo (dòng không ✓). */ dat: (g: KhoiGv, doiTrangThai?: boolean) => void; reload: () => void;
  /** CV-2 (N97, PTA chốt XM-5): Huỷ họp ở ⋯ đầu panel — phần họp không vẽ nút riêng. */ huyNgoai?: boolean;
  /** TUYEN-2 (T6a): panel một phần — khối Phụ trách · Hạn đã ở đầu panel; đầu khối "{phần} · phần của bạn", không khung viền. */ trongPanel?: boolean;
  /** TUYEN-2 (T6, PTA chốt): báo nút Hoàn thành lên chân panel — không vẽ nút trong khối. */ baoChan?: (n: NutPhan | null) => void;
  /** Lỗi cẩm nang 03/12 (N100 / N113): Xếp lịch họp dùng nút trạng thái + ô Kết quả của khối đầu — phần chỉ còn ô Ngày giờ họp, báo giá trị đang gõ lên panel. */
  chiNgayGio?: (ngay: string, gio: string) => void }) {
  const hn = useHn();
  const ngayHan = useNgayHan();
  const { session } = useSession();
  const toast = useToast();
  const m = g.meeting!;
  const xep = m.phan === 'xep_lich';
  const baoHop = useBaoHop();
  const [ngay, setNgay] = useState(m.ngayGio?.slice(0, 10) ?? '');
  const [gio, setGio] = useState(m.ngayGio?.slice(11, 16) ?? '');
  const [kq, setKq] = useState(m.ketQua ?? '');
  /* N244: ảnh Kết quả phần họp (`gv_meeting`) — tải ngay (tệp đi cùng khối `g.tep`). */
  const anh = useAnhO({ ownerType: 'gv_meeting', ownerId: g.id, khoi: 'ket_qua', tenO: t('Kết quả'), tep: g.tep, onDoi: reload });
  const [dang, setDang] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const [vuaXong, setVuaXong] = useState<number | null>(null);
  useEffect(() => {
    if (!vuaXong) return undefined;
    const h = setTimeout(() => setVuaXong(null), Math.max(0, vuaXong - Date.now()));
    return () => clearTimeout(h);
  }, [vuaXong]);
  const xong = m.trangThai === 'xong';
  /* XM SVX A2 (chủ SP 09/12 "bấm vào chỗ nào thì sửa chỗ đấy"): phần đã xong sửa THẲNG ô (không nút "Sửa" / "Huỷ sửa") — "Lưu" hiện khi đổi, Hoàn tác về bản trước. */
  const suaXong = xong && m.coTheLam;
  const mo = m.coTheLam && (m.trangThai === 'mo' || suaXong);
  const doi = (!chiNgayGio && kq.trim() !== (m.ketQua ?? '').trim()) || ngay !== (m.ngayGio?.slice(0, 10) ?? '') || gio !== (m.ngayGio?.slice(11, 16) ?? '');
  /* C-1 (bảng kê 25/11): Kết quả / ngày giờ họp gõ chưa lưu → Đóng panel / đổi việc hỏi "Bỏ chữ đang gõ?" (cùng cách `KhoiGiaoViec`, B3-05). */
  useBaoDangSua(!!mo && doi);
  const laPt = g.phuTrach.some((x) => x.id === session?.user?.id);
  const tenPt = g.phuTrach.map((x) => x.ten).filter(Boolean).join(', ') || t('Head chi nhánh');
  const hoanThanh = async () => {
    if (gio && !ngay) { setLoi(t('Chọn ngày họp trước khi ghi giờ.')); return; }
    setDang(true); setLoi(null);
    const cu = { ngayGio: m.ngayGio ?? null, ketQua: m.ketQua ?? null };
    try {
      const moi = await api.post<KhoiGv>(`${duongGiaoViec('meeting', g.id)}/xong`, { ngayGio: xep && ngay ? `${ngay}${gio ? ` ${gio}` : ''}` : null, ketQua: (chiNgayGio ? g.ketQua?.noiDung : kq)?.trim() || null });   // panel kiểu mới: Kết quả ở ô Kết quả / ghi chú của panel
      dat(moi, true); lamMoiGiaoViec(g.studentId); if (!xep && !xong) reload();   // N67: Xếp lịch họp tự xong theo Kết quả
      const anhVua = anh.chot();
      if (!xong) setVuaXong(Date.now() + 10_000);
      else toast.hoanTac(t('Đã lưu'), async () => {
        try {
          await boAnhVuaDan(anhVua);   // N244 ③: Hoàn tác lần lưu gỡ cả ảnh dán trong lần sửa đó
          dat(await api.post<KhoiGv>(`${duongGiaoViec('meeting', g.id)}/xong`, cu), true);
          setNgay(cu.ngayGio?.slice(0, 10) ?? ''); setGio(cu.ngayGio?.slice(11, 16) ?? ''); setKq(cu.ketQua ?? ''); lamMoiGiaoViec(g.studentId);
        } catch (e: any) { toast.push('error', e?.message ?? t('Không lưu được')); reload(); }
      });
    } catch (e: any) { setLoi(e?.message ?? t('Không lưu được')); if (e?.status === 409) reload(); } finally { setDang(false); }
  };
  /* TUYEN-2: chân panel giữ nút Hoàn thành — báo hàm lưu MỚI NHẤT (đọc ô đang gõ) mỗi lần ô / trạng thái đổi. */
  const lamRef = useRef(hoanThanh);
  lamRef.current = hoanThanh;
  useEffect(() => { baoChan?.({ mo: !!mo && !xong, dang, loi, lam: () => void lamRef.current() }); }, [mo, xong, dang, loi]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => baoChan?.(null), []);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { chiNgayGio?.(ngay, gio); }, [ngay, gio]);   // eslint-disable-line react-hooks/exhaustive-deps
  const hoanTac = async () => {
    setVuaXong(null);
    try { dat(await api.post<KhoiGv>(`${duongGiaoViec('meeting', g.id)}/mo-lai`), true); lamMoiGiaoViec(g.studentId); if (!xep) reload(); toast.push('ok', t('Đã hoàn tác')); }
    catch (e: any) { toast.push('error', e?.message ?? t('Không lưu được')); reload(); }
  };
  const ai = m.huy ? [t('Huỷ họp'), m.huy.lyDo, m.huy.nguoi, lucVn(m.huy.luc)].filter(Boolean).join(' · ')
    : xong ? [m.xongBoi ?? (xep ? t('Tự xong theo Kết quả') : null), m.xongLuc ? lucVn(m.xongLuc) : null].filter(Boolean).join(' · ')
    : m.trangThai === 'bo' ? (m.xuLyId ? (m.hetHieuLuc ? t('Lần xử lý không còn hiệu lực') : null) : t('Meeting đã đưa về Cần xử lý')) : [tenPt, g.han ? t('hạn {ngay}', { ngay: ngayHan(g.han) }) : null].filter(Boolean).join(' · ');
  return (
    <section className={trongPanel && !chiNgayGio ? 'grid gap-3' : `grid gap-3 rounded-[10px] border ${mo ? 'p-3' : 'px-3 py-2'}`} aria-label={m.ten}
      style={trongPanel && !chiNgayGio ? undefined : { borderColor: mo ? 'var(--line-strong)' : 'var(--line)', background: xong && !mo ? 'var(--surface-2)' : 'var(--surface)' }}>
      {vuaXong && (
        <div role="status" className="flex min-h-[40px] items-center gap-2.5 rounded-lg border border-ok-line bg-ok-bg py-1.5 pl-3 pr-2 text-sm">
          <b className="font-bold text-ok" aria-hidden>✓</b><span className="min-w-0 flex-1">{t('{phan} · Xong', { phan: m.ten })}</span>
          <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-[30px]" onClick={() => void hoanTac()}>{t('Hoàn tác')}</button>
        </div>
      )}
      <div className="flex min-h-[28px] flex-wrap items-center gap-x-2.5 gap-y-1">
        <h3 className="m-0 text-[14px] font-bold">{trongPanel && mo && !xong && laPt ? t('{phan} · phần của bạn', { phan: m.ten }) : m.ten}</h3>
        {!(trongPanel && mo && !xong) && <TheTrangThai xong={xong} chu={xong ? t('Hoàn thành') : m.huy ? t('Huỷ họp') : m.trangThai === 'bo' ? t('Đã bỏ') : t('Chưa xong')} />}
        {(!mo || xong) && ai && <span className="min-w-0 text-[13px] text-dim">{ai}{xong && xep && m.ngayGio ? <> · {t('họp')} <b className="font-semibold text-[color:var(--text)]">{ngayGioDoc(m.ngayGio, ngayHan)}</b></> : null}</span>}
        {(xep && m.coTheHuy && !huyNgoai) || m.coTheKhoiPhuc ? <span className="ml-auto flex flex-wrap gap-2">
          {xep && m.coTheHuy && !huyNgoai && <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-[30px]" onClick={() => void huyHopNgay(g, baoHop(dat), reload, toast)}>{t('Huỷ họp')}</button>}
          {m.coTheKhoiPhuc && <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-[30px]" onClick={() => void khoiPhucHop(g, baoHop(dat), reload, toast)}>{t('Khôi phục họp')}</button>}
        </span> : null}
      </div>
      {xong && !mo && m.ketQua && !chiNgayGio && <div className="m-0 whitespace-pre-line break-words text-sm"><ChuNhe chu={m.ketQua} /></div>}
      {mo && <>
        {/* Người phụ trách / Head · QT · CX: khối Phụ trách · Hạn. TVV ghi Kết quả meeting của CX: dòng "Phụ trách {tên}" (bcph 30/11: không nhãn nhập hộ; lịch sử ghi người làm thật — xong_boi). */}
        {trongPanel && (laPt || g.coTheDoiNguoi) ? null : laPt || g.coTheDoiNguoi ? <KhoiGiaoViec g={g} dat={dat} reload={reload} gon anTheoDoi /> : (
          <div className="flex min-h-[40px] flex-wrap items-center gap-x-1.5 rounded-lg px-3 py-1.5 text-sm text-dim" style={{ background: 'var(--surface-2)' }}>
            {t('Phụ trách')} <b className="font-semibold text-[color:var(--text)]">{tenPt}</b>
          </div>
        )}
        <div className={xep ? 'grid gap-3 sm:grid-cols-[minmax(0,330px)_minmax(0,1fr)]' : 'grid'}>
          {xep && (
            <div className="grid gap-1.5">
              <span className="text-sm font-bold">{t('Ngày giờ họp')} <span className="font-normal text-faint text-[13px]">{t('tuỳ chọn')}</span></span>
              <div className="flex gap-2">
                <div className="min-w-0 flex-1"><ONgay kieu="ngay" value={ngay || null} onChange={setNgay} ariaLabel={t('Ngày họp')} /></div>
                <input type="time" className="field w-[124px] shrink-0 tabular-nums max-sm:h-11" value={gio} onChange={(e) => setGio(e.target.value)} aria-label={t('Giờ họp')} />
              </div>
            </div>
          )}
          {!chiNgayGio && (xep ? <label className="grid gap-1.5">
            <span className="text-sm font-bold">{t('Kết quả')} <span className="font-normal text-faint text-[13px]">{t('tuỳ chọn')}</span></span>
            <input className="field" name="ket-qua" autoComplete="off" value={kq} placeholder={t('Ghi chú nếu cần')} onChange={(e) => setKq(e.target.value)} />
          </label> : <div className="grid gap-1.5">   {/* N188: ô soạn không nằm trong <label> (nhãn bấm hộ nút B) */}
            <span className="text-sm font-bold">{t('Kết quả')} <span className="font-normal text-faint text-[13px]">{t('tuỳ chọn')}</span></span>
            <OSoan anh={{ o: anh, coTheGo: () => m.coTheLam }} toiDa={TRAN_CHU_DAI} thap ariaLabel={t('Kết quả')} value={kq} onChange={setKq} />
          </div>)}
        </div>
        {loi && <p role="alert" className="m-0 text-[13px] text-bad">⚠ {loi}</p>}
        {(xong ? doi : !baoChan && !chiNgayGio) && <span className="flex flex-wrap gap-2 max-sm:grid">
          <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-[36px]" disabled={dang} onClick={() => void hoanThanh()}>{dang ? t('Đang lưu…') : xong ? t('Lưu') : t('Hoàn thành')}</button>
        </span>}
      </>}
    </section>
  );
}

/**
 * Hai phần Meeting (Xếp lịch họp · Kết quả meeting) trong panel Trao đổi với PH sau Meeting của TVV (mockup G8b) — Trao đổi với PH là form chính của panel đó.
 * Trả `phan` để panel gộp Theo dõi + Lịch sử.
 */
export function useMeeting(phoiHopId: number | null | undefined) {
  const { data, error, reload } = useApi<MeetingBaPhan>(phoiHopId ? duongMeeting(phoiHopId) : null, [phoiHopId]);
  const [ban, setBan] = useState<KhoiGv[] | null>(null);
  useEffect(() => setBan(null), [data]);
  return { phan: ban ?? data?.phan ?? null, error, reload, dat: setBan };
}
