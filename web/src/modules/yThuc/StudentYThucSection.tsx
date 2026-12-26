import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { lazyHop } from '../../ui/lazyHop.tsx';
import { useSearchParams } from 'react-router-dom';
import { useApi } from '../../lib/useApi.ts';
import { api, invalidate } from '../../lib/api.ts';
import { BoLocDoan, ErrorState, LoiTaiNho, Skeleton } from '../../ui/ui.tsx';
import { HopNeo } from '../../ui/HopNeo.tsx';
import { ChipSos } from '../../ui/ChipSos.tsx';
import { useToast } from '../../ui/Toast.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { TEN_GHI_NHAN_XU_LY, VIOLATION_CATEGORIES, VIOLATION_CATEGORY_LABEL, bacDu, docThamSoHoSo, laDongLs, ngayNgan, ngayTheoGioVN, quaHanChiXem, type BadgeTab, type ViolationCategory } from '@shared/domain/index.ts';
import { usePanelYThuc } from './panelYThuc.tsx';
import { ChiTietViPham, conXuLyDuoc } from './ChiTietViPham.tsx';
import type { CoordTurn } from './PhoiHopSosSection.tsx';
import { HopTinhHinh, NoiDungTinhHinh, daXuLyTinhHinh, type CheDoHop } from './TinhHinh.tsx';
import { ChipBacNho, DaThuHoi, KetQuaHopDong, NutKhoiPhucLan, NutKhoiPhucRut, badgeCho, nhanLanCho, vpOCua, type VpO } from './DongYt31.tsx';
import { BacYt, ChuBuoc, DongYtHv, Noi, NutBuoc, TenVp } from './DongYtHv.tsx';
import type { WorkItem } from '../worklist/WorkList.tsx';
import { PanelViec } from '../congViec/PanelViecLuoi.tsx';
import { viecCuaBuoc } from './viecCuaBuoc.ts';
import { TabNho } from './BangLan.tsx';
import { duongYThucHv, lamMoiYThuc, lamMoiYThucCua, type BaoPhLan, type DongThoiGianYt, type TinhHinhView, type TomTuyen, type ViPhamV4, type YThucHocVien } from './kieu.ts';
import { dich, dichDu, t } from '@shared/i18n/index.ts';
import { HanNgan } from '../../ui/hanNgan.ts';
import { moBuocChung } from './moBuocChung.ts';
import { useKhoiPhucLan } from './khoiPhucLan.ts';
import { BadgeDuKien } from '../../ui/BadgeDuKien.tsx';
const PanelBaoPhTvv = lazyHop(() => import('../congViec/PanelBaoPhTvv.tsx').then((x) => x.PanelBaoPhTvv));

/** Lọc lịch sử theo loại — Vi phạm (đã ghi nhận, lần xử lý, thu hồi) · Nhắc nhở. Tình hình có bảng riêng ở tab 2 (PR-D). */
type LocLs = 'tat-ca' | 'vi-pham' | 'nhac-nho';
type XuLyDong = Extract<DongThoiGianYt, { loai: 'xu-ly' }>;
/** Vi phạm còn chờ GVCN (không tính đang trong đề xuất chờ QL). */
const CHO_GV = new Set(['moi', 'can_xu_ly', 'qua_han']);
const LINK = 'link inline-flex min-h-[30px] appearance-none items-center border-0 bg-transparent p-0 text-[13px] font-medium max-sm:min-h-[44px]';
/** N126 ③: nhãn bậc ngắn RP1 · WL1 · RP4+M — một hàm chung (`bacNgan`). */
const tenBac = (n: string) => bacDu(dich(n));
/** Người của một vi phạm đã khép ở bước ghi: nhắc nhở → người ghi; ghi nhận → người bấm Chỉ ghi nhận (GVCN tự ghi → người ghi). */
const nguoiVp = (x: Extract<DongThoiGianYt, { loai: 'vi-pham' }>) => (x.chiNhac ? x.nguoiGhi : x.xemBoi ?? x.nguoiGhi);
/** Số trên tab con: có dòng tới hạn → badge màu, không thì viên mờ. */
const soTab = (so: number, badge: BadgeTab | null) => (badge ? { badge } : { so: so || null });

/**
 * TAB `Ý THỨC & PHỐI HỢP` CỦA HỒ SƠ HV — PR-D (mockup `thiet-ke/v44` D1–D5, N280 ④ + N289): hai tab con, đúng tên hồ sơ lớp.
 *   "Vi phạm": Cấp bậc · VI PHẠM ĐANG CHỜ (mọi dòng có cờ `dangCho` của máy chủ; bấm dòng bung Tuyến) · LỊCH SỬ VI PHẠM (phần còn lại,
 *     xem HẾT — dòng lớp / lộ trình cũ mờ + nhãn lớp, N126 ㉖b). Một vi phạm chỉ hiện một nơi; đã vào lần xử lý thì ở dòng của lần.
 *   "Tình hình học tập": TÌNH HÌNH ĐANG MỞ (nút Hỏi / Báo ở đầu thẻ) · PHỐI HỢP SOS (một dòng một lượt + Tuyến, N91) · LỊCH SỬ TÌNH HÌNH.
 * Tên bước mở panel việc 60 % (danh sách "Việc cần làm" của hồ sơ — `MoViecBuoc`); không trong danh sách người xem → panel Ý thức sẵn có theo quyền (giữ nút cũ).
 * Thông báo / việc mở `?tab=y-thuc&mo=xu-ly` → panel Xác nhận xử lý; `&sub=tinh-hinh` / `&sub=phoi-hop` → tab con Tình hình học tập.
 */
/** N63 ⑤: BPXL không xem Ý thức — tab hồ sơ chỉ còn Phối hợp (việc Xếp lịch họp Meeting của BPXL ở đây). */
export function PhoiHopHocVien({ studentId, thuong }: { studentId: number; thuong: boolean }) {
  const coord = useApi<{ rows: CoordTurn[]; pendingCount: number; chuoiTuyen?: Record<number, TomTuyen> }>(`/students/${studentId}/phoi-hop-sos`, [studentId]);
  return <KhoiPhoiHop coord={coord} ten={thuong ? t('Phối hợp') : t('Phối hợp SOS')} />;
}

/** PHỐI HỢP SOS (mockup v57): mỗi lượt một dòng, bung Tuyến ngay dưới; hiện cả lượt đã xong, nút "Chỉ lượt chưa xong" để lọc. */
function KhoiPhoiHop({ coord, ten }: {
  coord: { data?: { rows: CoordTurn[]; chuoiTuyen?: Record<number, TomTuyen> } | null; error?: { message: string } | null; reload: () => void };
  ten: string;
}) {
  const [xong, setXong] = useState(true);
  const rows = coord.data?.rows ?? [];
  const coXong = rows.some((r) => r.summary.complete);
  const ds = rows.filter((r) => xong || !r.summary.complete);
  const ngayXong = (r: CoordTurn, dung: (a: CoordTurn['actions'][number]) => boolean) => r.actions.find((a) => a.status === 'done' && dung(a))?.performedOn;
  const dongLuot = (r: CoordTurn) => {
    const tom = coord.data!.chuoiTuyen?.[r.attemptId] ?? null;
    const lan = r.actions.find((a) => a.tvv?.lan)?.tvv?.lan, hv = ngayXong(r, (a) => a.kind === 'talk_student' || a.kind === 'gvcn_meeting');
    const vi = r.ketQua ? [r.ketQua.chinh, r.ketQua.phu].filter(Boolean).join(', ') : r.the.truot.length ? `${r.the.truot.join(', ')} ${t('dưới kỳ vọng')}` : '';
    const xong = r.summary.complete || tom?.ketThuc;
    return (
      <DongYtHv key={r.attemptId} tom={tom}
        cuoi={!tom ? <span>{t('{label} việc xong', { label: r.summary.label })}</span>
          : xong ? <span>{lan ? t('Đã báo PH {ngay}', { ngay: ngayNgan(lan.ngay) }) : <ChuBuoc tom={tom} dau />}</span>
          : <><span><ChuBuoc tom={tom} dau /></span><NutBuoc tom={tom} /></>}>
        <b>{r.nhanDot ?? `Mock Test ${r.attemptNo}`}</b>
        <span className="hs-yt-hai">
          <span className="inline-flex flex-wrap items-center gap-x-2.5 gap-y-1">{vi}{r.sosLevel !== null && <ChipSos muc={r.sosLevel} kyNang={r.kyNangNgan} hienKyNang={false} dot={`MT${r.attemptNo}`} ten={r.studentName} tinh />}</span>
          {lan?.ghiChu && <em>{t('Kết quả: {x}', { x: lan.ghiChu })}</em>}
        </span>
        <span>{hv ? t('Đã trao đổi với HV {ngay}', { ngay: ngayNgan(hv) }) : ''}</span>
      </DongYtHv>
    );
  };
  return (
    <section className="card hs-the" aria-label={ten}>
      <div className="hs-the-dau">
        <h2>{ten}</h2>
        {coXong && <span className="hs-the-nut"><button type="button" className="btn hs-nut" aria-pressed={xong} onClick={() => setXong((x) => !x)}>{xong ? t('Chỉ lượt chưa xong') : t('Hiện lượt đã xong')}</button></span>}
      </div>
      {coord.error ? <LoiTaiNho chu={t('Không tải được Phối hợp.')} onRetry={coord.reload} />
        : !coord.data ? <Skeleton rows={3} />
        : !ds.length ? <p className="m-0 text-sm text-dim">{rows.length ? t('Không có lượt nào chưa xong.') : ten === t('Phối hợp') ? t('Chưa có lượt Phối hợp.') : t('Chưa có lượt Phối hợp SOS.')}</p>
        : <ul className="hs-yt-ds" data-kieu="sos">{ds.map(dongLuot)}</ul>}
    </section>
  );
}

export function StudentYThucSection({ studentId, loTrinh, thuong: thuongVao }: {
  studentId: number;
  /** N304: lộ trình trên địa chỉ hồ sơ. */
  loTrinh?: number | null;
  /** Lớp thường: "Phối hợp" (không có chữ SOS); FT: "Phối hợp SOS". Không truyền thì tự biết từ chuỗi em đang học (panel Công việc). */
  thuong?: boolean;
}) {
  const { homNay } = useNgayNghiepVu();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  /* N126 ㉖b: xem HẾT lịch sử (bỏ "Lộ trình | Cả lịch sử") — dòng ngoài chuỗi hiện mờ + nhãn lớp. Cùng URL đầu hồ sơ (một request). */
  const { data: d, error, loading, reload } = useApi<YThucHocVien>(duongYThucHv(studentId, loTrinh), [studentId, loTrinh]);
  const coord = useApi<{ rows: CoordTurn[]; pendingCount: number; chuoiTuyen?: Record<number, TomTuyen> }>(`/students/${studentId}/phoi-hop-sos`, [studentId]);
  const [loc, setLoc] = useState<LocLs>('tat-ca');
  const [nhomVp, setNhomVp] = useState('');
  const [baoPh, setBaoPh] = useState<{ viecId: number; han: string } | null>(null);
  /** PR4 (ĐB-1): việc người khác mà người xem có quyền — panel việc v30 (`viecCuaBuoc`). */
  const [viecMo, setViecMo] = useState<WorkItem | null>(null);
  const khoiPhucLan = useKhoiPhucLan(() => reload());
  const [dangKp, setDangKp] = useState(false);
  /* Hộp mô tả + tệp của MỘT vi phạm (v31 a2b) — neo ở dòng vi phạm vừa bấm. */
  const [vpMo, setVpMo] = useState<{ id: number; neo: RefObject<HTMLElement | null> } | null>(null);
  const dauRef = useRef<HTMLElement>(null);
  const [hop, setHop] = useState<{ che: CheDoHop; neo: RefObject<HTMLElement | null> } | null>(null);
  const neoBao = useRef<HTMLButtonElement>(null);
  const neoHoi = useRef<HTMLButtonElement>(null);
  const { mo, panels } = usePanelYThuc({ onDone: () => reload() });

  useEffect(() => {
    const moGi = params.get('mo');
    if (!moGi) return;
    if (moGi === 'xu-ly') mo({ loai: 'xu-ly', studentId });
    const xl = Number(params.get('xl')) || null;
    if (moGi === 'da-thuc-hien' && xl) mo({ loai: 'xem', id: xl });   // N278 ② (PR-70): link cũ "Đã thực hiện" → xem lần xử lý
    const p = new URLSearchParams(params); p.delete('mo'); p.delete('xl');
    setParams(p, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.get('mo'), studentId]);
  /* Đợt 40b (N494): tin vi phạm mới (`?vp=`) → cuộn tới vi phạm (đã xử lý thì dòng lần xử lý) và mở chi tiết, một lần. Bản đang có chưa có vi phạm đó thì tải lại một lần. */
  const vpLink = docThamSoHoSo((k) => params.get(k)).vp ?? null;
  const daTaiVp = useRef<number | null>(null);
  useEffect(() => {
    if (!vpLink || !d || loading) return;
    const nut = document.querySelector<HTMLElement>(`[data-vp~="${vpLink}"]`);
    if (!nut && daTaiVp.current !== vpLink) { daTaiVp.current = vpLink; reload(); return; }
    if (nut) { nut.scrollIntoView({ block: 'center' }); setVpMo({ id: vpLink, neo: { current: nut } }); }
    const p = new URLSearchParams(params); p.delete('vp');
    setParams(p, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vpLink, d, loading]);
  /* PR-D: hai tab con như hồ sơ lớp; `sub=phoi-hop` (chuông, việc cũ) mở tab Tình hình học tập — Phối hợp SOS nằm ở đó. */
  const phan: 'vi-pham' | 'tinh-hinh' = params.get('sub') === 'tinh-hinh' || params.get('sub') === 'phoi-hop' ? 'tinh-hinh' : 'vi-pham';
  const setPhan = (k: 'vi-pham' | 'tinh-hinh') => {
    const q = new URLSearchParams(params);
    if (k === 'tinh-hinh') q.set('sub', k); else q.delete('sub');
    setParams(q, { replace: true });
  };

  if (error) return <ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} />;
  if (loading || !d) return <Skeleton rows={5} />;

  const lamMoi = () => { lamMoiYThucCua({ studentIds: [studentId] }); reload(); };

  const thuong = thuongVao ?? d.chuoi.nhan === 'lớp thường';
  const tenPhoiHop = thuong ? t('Phối hợp') : t('Phối hợp SOS');
  const vpO = (v: ViPhamV4): VpO => vpOCua({ ...v, ngay: v.occurredOn, nhom: v.categoryLabel });
  const vpTheoId = new Map<number, VpO>(d.viPham.map((v) => [v.id, vpO(v)]));
  for (const x of d.dongThoiGian) if (x.loai === 'vi-pham' && !vpTheoId.has(x.id)) vpTheoId.set(x.id, { ...vpOCua({ id: x.id, ngay: x.ngay, ten: x.viPham, nhom: x.nhom }), mon: x.mon ?? null });
  /* N126 ㉖b: lớp của vi phạm (dòng ngoài chuỗi hiện nhãn lớp). */
  /* Lịch sử ghi nhóm ("BTVN ×2"), đang chờ ghi đủ tên (v44 D1). */
  const nhomVpCua = new Map(d.viPham.map((v) => [v.id, v.categoryLabel || v.ten] as const));
  const lopVp = new Map(d.viPham.map((v) => [v.id, v.classCode] as const));
  const vpCua = (ids: readonly number[]) => ids.map((id) => vpTheoId.get(id)).filter((v): v is VpO => !!v).sort((a, b) => b.ngay.localeCompare(a.ngay));
  const xemXl = (id: number) => mo({ loai: 'xem', id });
  const khoiPhuc = async (x: XuLyDong) => { setDangKp(true); try { await khoiPhucLan({ id: x.id, studentId, nhan: x.nhan }); } finally { setDangKp(false); } };
  /* N406 ②: khôi phục vi phạm đã xoá (Thùng rác 30 ngày) — xoá lại được như mọi vi phạm. */
  const khoiPhucVp = async (x: NonNullable<YThucHocVien['daXoa']>[number]) => {
    setDangKp(true);
    try { await api.post(`/thung-rac/${x.thungRacId}/khoi-phuc`); lamMoiYThuc(); invalidate('/thung-rac'); toast.push('ok', t('Đã khôi phục')); }
    catch (e: any) { toast.push('error', e?.message ?? t('Không lưu được')); }
    finally { setDangKp(false); }
  };
  const xls = d.dongThoiGian.filter((x): x is XuLyDong => x.loai === 'xu-ly');
  const moVp = (v: VpO, nut: HTMLElement) => setVpMo((c) => (c?.id === v.id ? null : { id: v.id, neo: { current: nut } }));
  const khoangNgay = (ds: VpO[]) => {
    const n = ds.map((v) => v.ngay).sort();
    if (!n.length) return '';
    return n[0] === n[n.length - 1] ? ngayNgan(n[0]) : `${ngayNgan(n[0]).slice(0, 2)}–${ngayNgan(n[n.length - 1])}`;
  };
  /** TVV đã báo PH / bỏ việc, trong khi lần xử lý còn bước khác. */
  const tvvLine = (b: BaoPhLan | null | undefined): string | null => !b || b.trangThai === 'mo' ? null
    : b.trangThai === 'xong' ? `${t('đã báo PH')} ${b.ngay ? ngayNgan(b.ngay) : ''}`.trim() : `TVV ${t('bỏ việc')}`;

  /* ---------------- Mở bước khi việc không trong "Việc cần làm" của người xem: PR4 — CÙNG panel việc v30 theo quyền (giữ nút cũ trong panel) ---------------- */
  const baoPhCua = new Map<number, BaoPhLan>([...xls.flatMap((x) => [x.baoPh, x.baoLai]).filter((b): b is BaoPhLan => !!b).map((b) => [b.id, b] as const)]);
  const thTheoId = new Map(d.tinhHinh.map((x) => [x.id, x]));
  const moRieng = (v: { loai: string; id: number; han?: string | null }): (() => void) | null => {
    const moViec = (cauHoi?: string) => () => setViecMo(viecCuaBuoc<WorkItem>(v, { em: { id: studentId, ten: d.ten }, lop: { id: null, code: null }, cauHoi }));
    if (v.loai === 'xu_ly') return d.canManage && !d.deXuat ? moViec() : null;
    if (v.loai === 'bao_ph') { const b = baoPhCua.get(v.id); return b?.coTheGhi || b?.coTheSuaHan ? () => setBaoPh({ viecId: b.id, han: b.han }) : null; }
    if (v.loai === 'tinh_hinh') {
      const x = thTheoId.get(v.id);
      if (x?.coTheTraLoi) return moViec(x.noiDung);
      if (x?.baoPh?.coTheGhi) return () => setBaoPh({ viecId: x.baoPh!.id, han: x.han ?? homNay });
    }
    /* KC-3 (N126 ①): loại khác (Trao đổi với PH · Meeting · Trả lại · Nhận thông tin · Phối hợp) → CÙNG panel việc từ bước (quyền máy chủ). */
    if (v.loai === 'xu_ly' || v.loai === 'da_thuc_hien' || v.loai === 'bao_ph' || v.loai === 'tinh_hinh') return null;
    return moBuocChung(v, { id: studentId, ten: d.ten, lop: null }, (w) => setViecMo(w), (chu) => toast.push('error', chu));
  };

  /* ---------------- Vi phạm đang chờ: chờ GVCN quyết (một dòng) · mỗi lần xử lý còn việc · mỗi ghi nhận / nhắc nhở ---------------- */
  const toms = d.chuoiTuyen ?? [];
  const tomCua = (loai: string, khoa: string) => toms.find((x) => x.loai === loai && x.khoa === khoa) ?? null;
  /* P1 G3-1: chỉ quá hạn "xem" (không vi phạm bắt buộc) → như Mới (Đã xem). */
  const batBuoc = (d.nhom === 'bat_buoc' || d.nhom === 'qua_han') && !quaHanChiXem(d.nhom, d);
  const choVp = d.viPham.filter((v) => CHO_GV.has(v.trangThai)).map(vpO).sort((a, b) => b.ngay.localeCompare(a.ngay));
  const th = d.hang.thuHoi?.cho ? d.hang.thuHoi : null;
  type Dong = { key: string; ngay: string; ds: VpO[]; phu: ReactNode[]; tom: TomTuyen | null; nut?: ReactNode };
  const dong: Dong[] = [];
  if (choVp.length) {
    const tomEm = tomCua('vi_pham', `em${studentId}`);
    const coViec = !!tomEm && !tomEm.ketThuc && tomEm.soDang > 0;
    const nutXem = !coViec && d.canManage && !d.deXuat && !batBuoc && (
      <button type="button" className="btn btn-primary hs-nut" onClick={() => mo({ loai: 'xu-ly', studentId })}>{TEN_GHI_NHAN_XU_LY}</button>   /* N246: chỉ chờ GVCN quyết (`!batBuoc`) */
    );
    const chu = d.hang.tuChoi ? <>{t('Head từ chối')} {tenBac(d.hang.tuChoi.nhan)}</> : batBuoc ? <>{t('Lần này')}: <b className="font-medium text-[color:var(--text)]">{tenBac(d.keTiep.nhan)}</b></> : null;
    dong.push({ key: 'cho', ngay: khoangNgay(choVp), ds: choVp, phu: [chu, coViec ? <ChuBuoc key="b" tom={tomEm} dau={!chu} /> : t('Chờ xử lý')], tom: coViec ? tomEm : null, nut: nutXem || undefined });
  }
  for (const x of xls.filter((m) => m.dangCho)) {
    const tom = tomCua('vi_pham', String(x.id));
    dong.push({ key: `xl${x.id}`, ngay: ngayNgan(x.ngay), ds: vpCua(x.viPhamIds), tom, phu: [
      x.status === 'cho_duyet' ? <BadgeDuKien nhan={x.nhan} />
        : x.status === 'thu_hoi' ? <DaThuHoi onMo={() => xemXl(x.id)} khoiPhuc={x.coTheKhoiPhuc && <NutKhoiPhucLan nhan={tenBac(x.nhan)} busy={dangKp} onClick={() => void khoiPhuc(x)} />} />
        : <BacYt nhan={tenBac(x.nhan)} day={dich(x.nhan)} onMo={() => xemXl(x.id)} />,
      th?.id === x.id && t('xin thu hồi'), tvvLine(x.baoPh), tom ? <ChuBuoc tom={tom} /> : nhanLanCho(x).replace(/^(?!Head)./, (k) => k.toLowerCase())] });
  }
  for (const x of d.dongThoiGian) if (x.loai === 'vi-pham' && x.dangCho && x.trangThai === 'da_ghi_nhan') {
    dong.push({ key: `v${x.id}`, ngay: ngayNgan(x.ngay), ds: vpCua([x.id]), phu: [!x.chiNhac ? t('Đã ghi nhận') : x.nhacPh ? t('Đang trao đổi PH') : t('Nhắc nhở'), nguoiVp(x)], tom: null,
      /* PR-F (N295 ①): ghi nhận rồi vẫn xử lý được — mở form Xử lý, tích sẵn. */
      nut: d.canManage && !x.chiNhac && x.trongChuoi !== false ? <button type="button" className="btn hs-nut" aria-label={`${t('Xử lý')} · ${x.viPham}`} onClick={() => mo({ loai: 'xu-ly', studentId, tick: [x.id] })}>{t('Xử lý')}</button> : undefined });
  }
  /* ---------------- Tình hình học tập (GV ↔ TVV) ---------------- */
  const dongTh = d.tinhHinh.filter((x) => x.trangThai === 'mo').map((x) => ({ x, tom: tomCua('tinh_hinh', String(x.id)) }));
  const soLuotMo = (coord.data?.rows ?? []).filter((r) => !r.summary.complete).length;
  const soTh = dongTh.length + soLuotMo;
  const hanTom = (ds: readonly (TomTuyen | null | undefined)[]) => ds.map((x) => x?.dangO);

  /* ---------------- Lịch sử vi phạm (lọc loại · nhóm) ---------------- */
  const loaiCua = (x: DongThoiGianYt): Exclude<LocLs, 'tat-ca'> => (x.loai === 'vi-pham' && x.chiNhac && !x.rutLuc ? 'nhac-nho' : 'vi-pham');
  const dongLs = d.dongThoiGian.filter((x) => laDongLs(x) && (!nhomVp || (x.loai === 'vi-pham' && (x.categories ?? [x.category]).includes(nhomVp))));
  /* "Thiếu bài tập ×3" — tên vi phạm của lần gộp theo tên. */
  const gopTen = (ds: readonly string[]) => [...ds.map(dichDu).reduce((m, x) => m.set(x, (m.get(x) ?? 0) + 1), new Map<string, number>())].map(([k, n]) => (n > 1 ? `${k} ×${n}` : k)).join(', ');
  const dongLsHien = dongLs.filter((x) => loc === 'tat-ca' || loaiCua(x) === loc);
  const oNgay = (x: DongThoiGianYt, lop: string) => <span className="hs-yt-ngay">{ngayNgan(x.ngay)}{x.trongChuoi === false && <small>{lop || t('Lớp cũ')}</small>}</span>;
  const daBaoPh = (b: { trangThai: string; ngay: string | null } | null | undefined) => (b?.trangThai === 'xong' && b.ngay ? t('Đã báo PH {ngay}', { ngay: ngayNgan(b.ngay) }) : b?.trangThai === 'mo' ? t('chưa báo PH') : '');
  const ls = dongLsHien.map((x) => {
    const cu = x.trongChuoi === false;
    if (x.loai === 'vi-pham') return (
      <DongYtHv key={`v${x.id}`} cu={cu}>
        {oNgay(x, lopVp.get(x.id) ?? '')}
        <span className="hs-yt-hai">
          <TenVp ds={vpCua([x.id])} dangMo={vpMo?.id ?? null} onMo={moVp} />
          {x.khongXuLy ? <em>{t('Lý do: {lyDo}', { lyDo: x.khongXuLy.lyDo })}</em> : x.rutLuc ? <em>{t('Đã rút · GV không phản hồi')} {ngayNgan(x.rutLuc)}</em> : null}
        </span>
        <span className="text-[color:var(--text)]">{x.rutLuc ? x.coTheKhoiPhuc && <NutKhoiPhucRut id={x.id} ten={x.viPham} onXong={lamMoi} /> : x.khongXuLy ? `${t('Không xử lý')} ${ngayNgan(x.khongXuLy.luc)}` : x.chiNhac ? t('Nhắc nhở') : t('Đã ghi nhận')}</span>
        <span>{daBaoPh(x.nhacPh)}</span>
        <span className="hs-yt-cuoi">{nguoiVp(x)}</span>
      </DongYtHv>
    );
    const lan = x.baoPh?.lan;
    return (
      <DongYtHv key={`x${x.id}`} cu={cu} onMo={() => xemXl(x.id)}>
        {oNgay(x, x.viPhamIds.map((id) => lopVp.get(id)).find(Boolean) ?? '')}
        <span className="hs-yt-hai">
          <button type="button" className="hs-yt-vp" data-vp={x.viPhamIds.join(' ')} title={t('Xem lần xử lý')} onClick={() => xemXl(x.id)}>{gopTen(x.viPhamIds.length ? vpCua(x.viPhamIds).map((v) => nhomVpCua.get(v.id) ?? v.ten) : x.tenViPham) || t('{n} vi phạm', { n: x.soViPham })}</button>
          {x.ketQuaHop && <em><KetQuaHopDong kq={x.ketQuaHop} /></em>}
          {lan?.noiDung && <em>{t('Kết quả: {x}', { x: lan.noiDung })}</em>}
        </span>
        <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          {x.status === 'thu_hoi' ? <DaThuHoi onMo={() => xemXl(x.id)} khoiPhuc={x.coTheKhoiPhuc && <NutKhoiPhucLan nhan={tenBac(x.nhan)} busy={dangKp} onClick={() => void khoiPhuc(x)} />} />   /* N313 ② */
            : x.status === 'cho_duyet' ? <BadgeDuKien nhan={x.nhan} />   /* N304: lộ trình cũ — đề xuất chờ Head ở Lịch sử, như dòng đang chờ */
            : <><span className="flex" title={dich(x.nhan)}><ChipBacNho nhan={tenBac(x.nhan)} onMo={() => xemXl(x.id)} /></span>{x.coTheKhoiPhuc && <NutKhoiPhucLan nhan={tenBac(x.nhan)} busy={dangKp} onClick={() => void khoiPhuc(x)} />}</>}
          {!!x.soTep && <span>{t('{soTep} tệp', { soTep: x.soTep })}</span>}
        </span>
        <span>{daBaoPh(x.baoPh)}</span>
        <span className="hs-yt-cuoi">{x.status === 'thu_hoi' || x.status === 'done' ? x.nguoi : dich(x.statusLabel)}</span>
      </DongYtHv>
    );
  });
  const dongTinhHinh = (x: TinhHinhView, tom: TomTuyen | null) => {
    const hoi = x.chieu === 'tvv_gvcn', lan = x.baoPh?.lan, dangMo = x.trangThai === 'mo';
    const sua = x.coTheSua && <SuaRutTh x={x} onSua={(neo) => setHop({ che: { loai: 'sua', x }, neo })} onRut={() => void api.post(`/tinh-hinh/${x.id}/rut`, {}).then(() => { toast.hoanTac(t('Đã rút'), () => void api.post(`/tinh-hinh/${x.id}/rut/hoan-tac`, {}).then(lamMoi, (e) => toast.push('error', e.message)), { key: `rut-th-${x.id}` }); lamMoi(); }, (e) => toast.push('error', e.message))} />;
    return (
      <DongYtHv key={`th${x.id}`} tom={dangMo ? tom : null} cuoi={dangMo ? tom && <NutBuoc tom={tom} moRieng={moRieng} /> : undefined}>
        <span className="hs-yt-ngay">{ngayNgan(ngayTheoGioVN(x.taoLuc) ?? x.taoLuc.slice(0, 10))}</span>
        <b>{hoi ? t('TVV hỏi GVCN') : t('GV báo TVV')}</b>
        <span className="hs-yt-hai">
          <NoiDungTinhHinh chu={x.noiDung} />
          {x.traLoi && <em className="whitespace-pre-line">{x.traLoiBoi ? `${x.traLoiBoi}: ` : ''}{x.traLoi}</em>}
          {dangMo ? lan && daXuLyTinhHinh(x, homNay).tvv : lan?.noiDung && <em>{t('Kết quả: {x}', { x: lan.noiDung })}</em>}
          {dangMo && <em><Noi ds={[x.nguoiGui, tom && <ChuBuoc tom={tom} />]} /></em>}
        </span>
        <span>{sua || (x.trangThai === 'rut' ? t('Đã rút') : x.trangThai === 'bo' ? t('TVV bỏ việc') : x.traLoi ? t('Đã trả lời {ngay}', { ngay: ngayNgan(x.traLoiLuc) }) : daBaoPh(lan && { trangThai: 'xong', ngay: lan.ngay }))}</span>
        {!dangMo && <span className="hs-yt-cuoi">{x.nguoiGui}</span>}
      </DongYtHv>
    );
  };
  const lsTh = d.tinhHinh.filter((x) => x.trangThai !== 'mo').sort((a, b) => b.taoLuc.localeCompare(a.taoLuc));
  /* N406 ②: vi phạm đã xoá đứng đúng chỗ theo ngày, tên nhạt, không tính vào "n lần". */
  const lsXoa = (d.daXoa ?? []).filter((x) => (!nhomVp || x.categories.includes(nhomVp)) && (loc === 'tat-ca' || (x.chiNhac ? 'nhac-nho' : 'vi-pham') === loc)).map((x) => ({ ngay: x.ngay, dong: (
    <DongYtHv key={`r${x.thungRacId}`}>
      <span className="hs-yt-ngay">{ngayNgan(x.ngay)}</span>
      <span className="font-medium">{dichDu(x.nhom)}{x.mon ? ` ${x.mon}` : ''}</span>
      <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
        {t('Đã xoá {ngay}', { ngay: ngayNgan(ngayTheoGioVN(x.xoaLuc) ?? x.xoaLuc.slice(0, 10)) })}
        <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-[26px]" disabled={dangKp} aria-label={t('Khôi phục vi phạm {ngay}', { ngay: ngayNgan(x.ngay) })} onClick={() => void khoiPhucVp(x)}>{t('Khôi phục')}</button>
      </span>
      <span />
      <span className="hs-yt-cuoi">{x.xoaBoi}</span>
    </DongYtHv>
  ) }));
  const lsDong = lsXoa.length ? [...dongLsHien.map((x, i) => ({ ngay: x.ngay, dong: ls[i] })), ...lsXoa].sort((a, b) => b.ngay.localeCompare(a.ngay)).map((x) => x.dong) : ls;

  /* ---------------- Cấp bậc ---------------- */
  const daToi = [...d.dongThang].reverse().find((b) => b.trangThai === 'qua' || b.trangThai === 'khai');
  const ten = tenBac;

  return (
    <HanNgan.Provider value>{/* PTA rà #3047: Ý thức dd/mm/yy như Công việc — cả Tuyến bung trong dòng. */}
    <section ref={dauRef} className="hs-yt scroll-mt-24" aria-label={t('Ý thức & Phối hợp')}>
      <div className="hs-yt-tab"><TabNho value={phan} onChange={setPhan}
        muc={[{ key: 'vi-pham', nhan: t('Vi phạm'), ...soTab(dong.length, badgeCho(dong.length, hanTom(dong.map((x) => x.tom)), homNay)) },
          { key: 'tinh-hinh', nhan: t('Tình hình học tập'), ngan: t('Tình hình'), ...soTab(soTh, badgeCho(soTh, hanTom([...dongTh.map((x) => x.tom), ...(coord.data?.rows ?? []).filter((r) => !r.summary.complete).map((r) => coord.data?.chuoiTuyen?.[r.attemptId])]), homNay)) }]} /></div>
      {phan === 'tinh-hinh' ? <>
        <section className="card hs-the" aria-label={t('Tình hình học tập')}>
          <div className="hs-the-dau">
            <h2>{t('Tình hình học tập')}</h2>
            <span className="hs-the-nut">
              {d.coTheHoi && <button ref={neoHoi} type="button" className="btn hs-nut"
                onClick={() => setHop({ neo: neoHoi, che: { loai: 'hoi', em: { id: studentId, ten: d.ten }, gvcn: d.gvcn } })}>{t('Hỏi tình hình')}</button>}
              {d.coTheBao && <button ref={neoBao} type="button" className="btn hs-nut"
                onClick={() => setHop({ neo: neoBao, che: { loai: 'bao', em: [{ id: studentId, ten: d.ten, tvv: d.tvv }] } })}>{t('Báo tình hình')}</button>}
            </span>
          </div>
          {!dongTh.length && !lsTh.length ? <p className="m-0 text-sm text-dim">{t('Chưa có trao đổi nào')}</p>
            : <ul className="hs-yt-ds" data-kieu="th">{dongTh.map(({ x, tom }) => dongTinhHinh(x, tom))}{lsTh.map((x) => dongTinhHinh(x, null))}</ul>}
        </section>
        <KhoiPhoiHop coord={coord} ten={tenPhoiHop} />
      </> : <>
      <div className="hs-yt-2">
        <section className="card hs-the" aria-label={t('Cấp bậc')}>
          <div className="hs-the-dau">
            <h2>{t('Cấp bậc')}</h2>
            <span className="hs-the-nut">
              {d.khai?.cho && <span className="text-[13px] font-medium text-soon">{t('chờ Head duyệt')}</span>}
              {d.coTheKhai ? <button type="button" className="btn hs-nut" aria-label={d.bac > 0 ? t('Sửa cấp bậc') : undefined} onClick={() => mo({ loai: 'khai', studentId })}>{d.bac > 0 ? t('Sửa') : t('Khai cấp bậc')}</button>
                : d.khai && d.canSuaKhai ? <button type="button" className="btn hs-nut" aria-label={t('Sửa cấp bậc')} onClick={() => mo({ loai: 'khai', studentId, sua: true })}>{t('Sửa')}</button> : null}
            </span>
          </div>
          <p className="hs-yt-bac">{daToi
            ? <><span>{t('Đã tới')}</span><b className="hs-tu" title={dich(daToi.nhan)}>{ten(daToi.nhan)}</b><span>{t('Bậc kế')}</span><b className="hs-tu" title={dich(d.keTiep.nhan)}>{ten(d.keTiep.nhan)}</b></>
            : <b>{t('Chưa có bậc nào')}</b>}</p>
          <ol role="img" aria-label={t('Thang xử lý: đã tới {a}; bậc kế {b}', { a: daToi ? ten(daToi.nhan) : t('chưa có'), b: ten(d.keTiep.nhan) })} className="hs-yt-thang">
            {d.dongThang.map((b) => <li key={b.kind} title={dich(b.nhan)} data-bac={b.trangThai === 'qua' || b.trangThai === 'khai' ? (b.kind.startsWith('wl_') ? 'wl' : 'toi') : b.trangThai === 'lan-nay' ? 'ke' : undefined}>{ten(b.nhan)}</li>)}
          </ol>
          {(d.canRecord || d.suaViPhamCu) && <button type="button" className="btn hs-nut-ghi" onClick={() => mo({ loai: 'ghi', studentId, studentName: d.ten, cycleId: d.chiXem ? loTrinh : null })}>{t('+ Vi phạm')}</button>}
        </section>

        <section className="card hs-the" aria-label={t('Vi phạm đang chờ')}>
          <div className="hs-the-dau"><h2>{t('Vi phạm đang chờ')}</h2>{dong.length > 0 && <span className="hs-so-cho">{dong.length}</span>}</div>
          {!dong.length ? <p className="m-0 text-sm text-dim">{t('Không có vi phạm đang chờ')}</p> : (
            <ul className="hs-yt-ds" data-kieu="cho">{dong.map((x) => (
              <DongYtHv key={x.key} tom={x.tom} cuoi={x.nut ?? (x.tom && <NutBuoc tom={x.tom} moRieng={moRieng} />)}>
                <span className="hs-yt-ngay">{x.ngay}</span>
                <span className="hs-yt-hai"><TenVp ds={x.ds} dangMo={vpMo?.id ?? null} onMo={moVp} /><em><Noi ds={x.phu} /></em></span>
              </DongYtHv>
            ))}</ul>
          )}
        </section>
      </div>

      <section id={`yt-ls-${studentId}`} className="card hs-the scroll-mt-24" aria-label={t('Lịch sử vi phạm')}>
        <div className="hs-the-dau">
          <h2>{t('Lịch sử vi phạm')}</h2>
          <span className="hs-the-nut hs-yt-loc">
            <span className="text-[13px] tabular-nums text-dim">{t('{n} lần', { n: ls.length })}</span>
            <select className="field" aria-label={t('Nhóm vi phạm')} value={nhomVp} onChange={(e) => setNhomVp(e.target.value)}>
              <option value="">{t('Mọi nhóm')}</option>
              {VIOLATION_CATEGORIES.map((c) => <option key={c} value={c}>{dich(VIOLATION_CATEGORY_LABEL[c as ViolationCategory])}</option>)}
            </select>
            <BoLocDoan v8 ariaLabel={t('Lọc theo loại')} value={loc} onChange={(k) => setLoc(k)}
              /* Gọn một hàng (PTA rà #2450) — số dòng của lựa chọn ở "n lần" ngay cạnh. */
              muc={[{ key: 'tat-ca', nhan: t('Tất cả') }, { key: 'vi-pham', nhan: t('Vi phạm') }, { key: 'nhac-nho', nhan: t('Nhắc nhở') }]} />
          </span>
        </div>
        {lsDong.length ? <ul className="hs-yt-ds" data-kieu="ls">{lsDong}</ul>
          : <p className="m-0 text-sm text-dim">{loc === 'tat-ca' && !nhomVp ? t('Chưa có vi phạm nào') : t('Không có mục nào khớp')}</p>}
      </section>
      </>}

      {vpMo && (
        <HopNeo neo={vpMo.neo} nhan={t('Chi tiết vi phạm')} onNgoai={() => setVpMo(null)}>
          {(() => {
            /* v31 a2b: đầu hộp — vi phạm · môn, ngày · người ghi, ✕ (Esc / bấm ngoài cũng đóng). */
            const v = d.viPham.find((x) => x.id === vpMo.id), o = vpTheoId.get(vpMo.id);
            return (
              <div className="flex items-start gap-2">
                <span className="grid min-w-0 gap-0.5">
                  <b className="text-sm font-bold text-[color:var(--text)]">{v?.ten ?? o?.ten}{o?.mon ? ` · ${o.mon}` : ''}</b>
                  <span className="text-xs text-dim">{[o ? ngayNgan(o.ngay) : null, v?.reportedByName].filter(Boolean).join(' · ')}</span>
                </span>
                <button type="button" className="btn btn-sm ml-auto h-8 w-8 shrink-0 justify-center p-0 max-sm:h-11 max-sm:w-11" aria-label={t('Đóng')} onClick={() => setVpMo(null)}>✕</button>
              </div>
            );
          })()}
          <ChiTietViPham violationId={vpMo.id} chiXem={d.chiXem} onSua={(vv) => { setVpMo(null); mo({ loai: 'sua', v: vv, studentName: d.ten }); }}
            onDaXoa={() => { setVpMo(null); reload(); }} onMoXuLy={(id) => { setVpMo(null); xemXl(id); }}
            onXuLy={d.canManage && conXuLyDuoc(d.dongThoiGian, vpMo.id) ? () => { setVpMo(null); mo({ loai: 'xu-ly', studentId, tick: [vpMo.id] }); } : undefined} />
        </HopNeo>
      )}
      {baoPh && (
        /* Trao đổi với PH tại chỗ (TVV / QL ghi; GVCN sửa hạn) — cùng panel với Công việc và tab lớp. */
        <PanelBaoPhTvv key={baoPh.viecId}
          it={{ viecId: baoPh.viecId, studentId, studentName: d.ten, due: baoPh.han, classCode: null } as unknown as WorkItem}
          onDong={() => setBaoPh(null)} onDaLam={lamMoi} onTiep={null} />
      )}
      {viecMo && <PanelViec key={viecMo.key} it={viecMo} onDong={() => setViecMo(null)} onDaLam={lamMoi} onTiep={null} />}
      {hop && <HopTinhHinh neo={hop.neo} che={hop.che} homNay={homNay} onDong={() => setHop(null)} onXong={reload} />}
      {panels}
    </section>
    </HanNgan.Provider>
  );
}

/** Sửa · Rút tình hình (người hỏi / báo) — giữ thao tác cũ cạnh bước. */
function SuaRutTh({ x, onSua, onRut }: { x: TinhHinhView; onSua: (neo: RefObject<HTMLElement | null>) => void; onRut: () => void }) {
  const neo = useRef<HTMLButtonElement>(null);
  return (
    <span className="flex gap-4">
      <button ref={neo} type="button" className={LINK} aria-label={`${t('Sửa')} · ${t('Tình hình học tập')}`} onClick={(e) => { e.stopPropagation(); onSua(neo); }}>{t('Sửa')}</button>
      <button type="button" className={LINK} aria-label={`${t('Rút')} · ${t('Tình hình học tập')} ${x.id}`} onClick={(e) => { e.stopPropagation(); onRut(); }}>{t('Rút')}</button>
    </span>
  );
}
