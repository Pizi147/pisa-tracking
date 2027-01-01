import { Suspense, useContext, useEffect, useRef, useState, type RefObject } from 'react';
import { lazyHop } from '../../ui/lazyHop.tsx';
import { lazyTai } from '../../lib/taiLaiManh.ts';
import { useSearchParams } from 'react-router-dom';
import { useApi } from '../../lib/useApi.ts';
import { api, invalidate } from '../../lib/api.ts';
import { BoLocDoan, ErrorState, LoiTaiNho, Skeleton } from '../../ui/ui.tsx';
import { HopNeo } from '../../ui/HopNeo.tsx';
import { IconGap } from '../../ui/BieuTuong.tsx';
import { ChipSos } from '../../ui/ChipSos.tsx';
import { useToast } from '../../ui/Toast.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { HO_SO_TAB_LABEL, conXuLyDuoc, dauCuaSoLuat3, docThamSoHoSo, ngayNgan, ngayTheoGioVN, soHanGio, tangCuaDong, type BadgeTab } from '@shared/domain/index.ts';
import { usePanelYThuc } from './panelYThuc.tsx';
import { ChiTietViPham } from './ChiTietViPham.tsx';
import type { CoordTurn } from './kieuPhoiHop.ts';
import { HopTinhHinh, NoiDungTinhHinh, daXuLyTinhHinh, type CheDoHop } from './TinhHinh.tsx';
import { badgeCho } from './DongYt31.tsx';
import { ChuBuoc, DongYtHv, Noi, NutBuoc } from './DongYtHv.tsx';
import { DauCan, DauCho, DongCan, DongDangCho, LichSuVp, NutCan, NutDongLs, TangVp, cauPhai, tenBac, useChiGhiNhan, viPhamTheoId, type LuatCho, type VpDongTg, type XuLyDong } from './TangViPham.tsx';
import { MoViecBuoc } from './KhoiTuyen.tsx';
import { useSession } from '../../lib/session.tsx';
import type { WorkItem } from '../worklist/WorkList.tsx';
import { PanelViec } from '../congViec/PanelViecLuoi.tsx';
import { NganCase } from '../students/NganCaseLuoi.tsx';
import { viecCuaBuoc } from './viecCuaBuoc.ts';
import type { BangSosCu as BangSosCuGoc } from './BangSosLop.tsx';
import { duongYThucHv, lamMoiYThuc, lamMoiYThucCua, type BaoPhLan, type DongThoiGianYt, type TinhHinhView, type TomTuyen, type YThucHocVien } from './kieu.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { HanNgan } from '../../ui/hanNgan.ts';
import { moBuocChung } from './moBuocChung.ts';
import { xoaViPham } from './DeleteViolationConfirm.tsx';
import { useKhoiPhucLan } from './khoiPhucLan.ts';
const BangSosCu = lazyTai(() => import('./BangSosLop.tsx').then((x) => ({ default: x.BangSosCu })));   // chỉ tải khi mở thanh
const PanelBaoPhTvv = lazyHop(() => import('../congViec/PanelBaoPhTvv.tsx').then((x) => x.PanelBaoPhTvv));

/** Lọc lịch sử theo loại — Vi phạm (đã ghi nhận, lần xử lý, thu hồi) · Nhắc nhở. Tình hình có bảng riêng ở tab 2 (PR-D). */
type LocLs = 'tat-ca' | 'vi-pham' | 'nhac-nho';
const LINK = 'link inline-flex min-h-[30px] appearance-none items-center border-0 bg-transparent p-0 text-[13px] font-medium max-sm:min-h-[44px]';
/** Số trên tab: có dòng tới hạn → badge màu, không thì viên mờ. */
const soTab = (so: number, badge: BadgeTab | null) => (badge ? { badge } : { so: so || null });
/** Số chờ của hai tab, đọc từ `/y-thuc` trang đã nạp (tuyến Phối hợp cũng ở đó): 0 request thêm. Ý thức chỉ đếm tầng Cần xử lý (41c). */
export function soTabYThuc(d: YThucHocVien | null | undefined, homNay: string) {
  if (!d) return { yThuc: {}, tinhHinh: {} };
  const can = d.dongThoiGian.filter((x) => tangCuaDong(x) === 'can').length;
  const mo = (d.chuoiTuyen ?? []).filter((x) => (x.loai === 'tinh_hinh' ? d.tinhHinh.some((y) => y.trangThai === 'mo' && String(y.id) === x.khoa) : x.loai === 'phoi_hop' && !x.ketThuc));
  return { yThuc: soTab(can, badgeCho(can, [{ han: d.han ?? d.hanXem }], homNay)), tinhHinh: soTab(mo.length, badgeCho(mo.length, mo.map((x) => x.dangO), homNay)) };
}

/**
 * HAI TAB CỦA HỒ SƠ HV: `Ý thức - Vi phạm` và `Tình hình học tập - SOS` (Đợt 43a; trước là hai tab con của một tab, PR-D N280 ④, N289). `phan` = tab đang mở.
 *   "Vi phạm" (Đợt 40b, N494): Bậc · Cần xử lý · Đang chờ · Lịch sử, cùng tầng và cùng dòng với hồ sơ lớp (`TangViPham.tsx`, `tangCuaDong`). Bấm dòng
 *     đang chờ bung Tuyến; Lịch sử xem HẾT, dòng lớp / lộ trình cũ mờ + mã lớp (N126 ㉖b). Một vi phạm chỉ hiện một nơi; đã vào lần xử lý thì ở dòng của lần.
 *   "Tình hình học tập - SOS": PHỐI HỢP SOS (một dòng một lượt + Tuyến, N91), cuối thẻ là thanh gập SOS CÁC ĐỢT TRƯỚC · TÌNH HÌNH ĐANG MỞ (nút Hỏi / Báo ở đầu thẻ) rồi lịch sử.
 * Tên bước mở panel việc 60 % (danh sách "Việc cần làm" của hồ sơ — `MoViecBuoc`); không trong danh sách người xem → panel Ý thức sẵn có theo quyền (giữ nút cũ).
 * Thông báo / việc mở `?tab=y-thuc&mo=xu-ly` → panel Xác nhận xử lý; `&sub=tinh-hinh` / `&sub=phoi-hop` → tab Tình hình học tập - SOS (`docThamSoHoSo`).
 */
/** N63 ⑤: BPXL không xem Ý thức — tab hồ sơ chỉ còn Phối hợp (việc Xếp lịch họp Meeting của BPXL ở đây). */
export function PhoiHopHocVien({ studentId, thuong }: { studentId: number; thuong: boolean }) {
  const coord = useApi<{ rows: CoordTurn[]; pendingCount: number; chuoiTuyen?: Record<number, TomTuyen> }>(`/students/${studentId}/phoi-hop-sos`, [studentId]);
  return <KhoiPhoiHop coord={coord} ten={thuong ? t('Phối hợp') : t('Phối hợp SOS')} />;
}

/** PHỐI HỢP SOS (mockup v57): mỗi lượt một dòng, bung Tuyến ngay dưới; hiện cả lượt đã xong, nút "Chỉ lượt chưa xong" để lọc. */
function KhoiPhoiHop({ coord, ten, truoc }: {
  coord: { data?: { rows: CoordTurn[]; chuoiTuyen?: Record<number, TomTuyen> } | null; error?: { message: string } | null; reload: () => void };
  ten: string;
  /** Đợt 43a: SOS trước lượt mới nhất → thanh gập cuối thẻ; lượt cũ đã xong chỉ nằm ở đó. */
  truoc?: SosTruoc;
}) {
  const [xong, setXong] = useState(true), [moCu, setMoCu] = useState(false), [caseMo, setCaseMo] = useState<number | null>(null);
  const cu = truoc?.cu ?? [], daCu = new Set(cu.map((x) => x.attemptId));
  const rows = (coord.data?.rows ?? []).filter((r) => !r.summary.complete || !daCu.has(r.attemptId));
  const coXong = rows.some((r) => r.summary.complete);
  const ds = rows.filter((r) => xong || !r.summary.complete);
  const dongLuot = (r: CoordTurn) => {
    const tom = coord.data!.chuoiTuyen?.[r.attemptId] ?? null;
    const lan = r.actions.find((a) => a.tvv?.lan)?.tvv?.lan, hv = r.actions.find((a) => a.status === 'done' && (a.kind === 'talk_student' || a.kind === 'gvcn_meeting'));
    const vi = r.ketQua ? [r.ketQua.chinh, r.ketQua.phu].filter(Boolean).join(', ') : r.the.truot.length ? `${r.the.truot.join(', ')} ${t('dưới kỳ vọng')}` : '';
    const xong = r.summary.complete || tom?.ketThuc;
    return (
      <DongYtHv key={r.attemptId} tom={tom}
        cuoi={!tom ? <span>{t('{label} việc xong', { label: r.summary.label })}</span>
          : xong ? <span>{lan ? t('Đã báo PH {ngay}', { ngay: ngayNgan(lan.ngay) }) : <ChuBuoc tom={tom} dau />}</span>
          : <><span><ChuBuoc tom={tom} dau /></span><NutBuoc tom={tom} onCase={setCaseMo} /></>}>
        <b>{r.nhanDot ?? `MT${r.attemptNo}`}</b>
        <span className="hs-yt-hai">
          <span className="inline-flex flex-wrap items-center gap-x-2.5 gap-y-1">{vi}{r.sosLevel !== null && <ChipSos muc={r.sosLevel} kyNang={r.kyNangNgan} hienKyNang={false} dot={`MT${r.attemptNo}`} ten={r.studentName} tinh />}</span>
          {lan?.ghiChu && <em>{t('Kết quả: {x}', { x: lan.ghiChu })}</em>}
        </span>
        <span>{hv?.performedOn ? `${dich(hv.name)} ${ngayNgan(hv.performedOn)}` : ''}</span>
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
        : !ds.length ? <p className="m-0 text-sm text-dim">{rows.length ? t('Không có lượt nào chưa xong.') : truoc?.khongSos ? t('Không SOS') : ten === t('Phối hợp') ? t('Chưa có lượt Phối hợp.') : t('Chưa có lượt Phối hợp SOS.')}</p>
        : <ul className="hs-yt-ds" data-kieu="sos">{ds.map(dongLuot)}</ul>}
      {truoc && cu.length > 0 && coord.data && <div className="hs-sos-cu">
        <button type="button" aria-expanded={moCu} onClick={() => setMoCu(!moCu)}>{t('SOS các đợt trước')}<b>{cu.length}</b><IconGap mo={moCu} className="h-3 w-3" /></button>
        {moCu && <Suspense fallback={<div className="px-5 pb-4"><Skeleton rows={2} /></div>}><BangSosCu hv={truoc.hv} cu={cu} tuyen={coord.data.chuoiTuyen ?? {}} homNay={truoc.homNay} onTuyen={truoc.onTuyen} /></Suspense>}
      </div>}
      {caseMo != null && <NganCase caseId={caseMo} onClose={() => setCaseMo(null)} onChanged={coord.reload} />}
    </section>
  );
}

type SosTruoc = Omit<Parameters<typeof BangSosCuGoc>[0], 'tuyen'> & { /** Lượt mới nhất đã đạt. */ khongSos: boolean };
export function StudentYThucSection({ studentId, phan, loTrinh, thuong: thuongVao, truoc }: {
  studentId: number;
  phan: 'vi-pham' | 'tinh-hinh';
  /** SOS trước lượt mới nhất của lộ trình đang xem. */
  truoc?: SosTruoc;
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
  const coord = useApi<{ rows: CoordTurn[]; pendingCount: number; chuoiTuyen?: Record<number, TomTuyen> }>(phan === 'tinh-hinh' ? `/students/${studentId}/phoi-hop-sos` : null, [studentId, phan]);
  const [loc, setLoc] = useState<LocLs>('tat-ca');
  const [nhomVp, setNhomVp] = useState('');
  const [baoPh, setBaoPh] = useState<{ viecId: number; han: string } | null>(null);
  /** PR4 (ĐB-1): việc người khác mà người xem có quyền — panel việc v30 (`viecCuaBuoc`). */
  const [viecMo, setViecMo] = useState<WorkItem | null>(null);
  const khoiPhucLan = useKhoiPhucLan(() => reload());
  const [dangKp, setDangKp] = useState(false);
  /* Hộp mô tả + tệp của MỘT vi phạm (v31 a2b) — neo ở dòng vi phạm vừa bấm. */
  const [vpMo, setVpMo] = useState<{ id: number; neo: RefObject<HTMLElement | null> } | null>(null);
  const toi = useSession().session?.user?.id ?? null;
  const moViecHs = useContext(MoViecBuoc);
  const { dang: dangGn, ghi: chiGhiNhan } = useChiGhiNhan(() => reload());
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
  if (error) return <ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} />;
  if (loading || !d) return <Skeleton rows={5} />;

  const lamMoi = () => { lamMoiYThucCua({ studentIds: [studentId] }); reload(); };

  const thuong = thuongVao ?? d.chuoi.nhan === 'lớp thường';
  const tenPhoiHop = thuong ? t('Phối hợp') : t('Phối hợp SOS');
  const tra = viPhamTheoId(d.dongThoiGian);
  const xemXl = (id: number) => mo({ loai: 'xem', id });
  const khoiPhuc = async (x: XuLyDong) => { setDangKp(true); try { await khoiPhucLan({ id: x.id, studentId, nhan: x.nhan }); } finally { setDangKp(false); } };
  /* N406 ②: khôi phục vi phạm đã xoá (Thùng rác 30 ngày) — xoá lại được như mọi vi phạm. */
  const khoiPhucVp = async (x: NonNullable<YThucHocVien['daXoa']>[number]) => {
    const moi = () => { lamMoiYThuc(); invalidate('/thung-rac'); };
    setDangKp(true);
    try {
      const { doiTuongId, xoaLaiDuoc } = await api.post<{ doiTuongId: number; xoaLaiDuoc?: boolean }>(`/thung-rac/${x.thungRacId}/khoi-phuc`);
      moi();
      if (!xoaLaiDuoc) { toast.push('ok', t('Đã khôi phục')); return; }
      toast.hoanTac(t('Đã khôi phục'), () => void xoaViPham(toast, doiTuongId, true, x.thungRacId)
        .then(() => { moi(); toast.push('ok', t('Đã hoàn tác')); }, (e: any) => toast.push('error', e?.message ?? t('Chưa hoàn tác được — thử lại.'))),
      { key: `khoi-phuc-vp-${doiTuongId}` });
    }
    catch (e: any) { toast.push('error', e?.message ?? t('Không lưu được')); }
    finally { setDangKp(false); }
  };
  const xls = d.dongThoiGian.filter((x): x is XuLyDong => x.loai === 'xu-ly');
  const moVp = (v: VpDongTg, nut: HTMLElement) => setVpMo((c) => (c?.id === v.id ? null : { id: v.id, neo: { current: nut } }));
  /** TVV đã báo PH / bỏ việc, trong khi lần xử lý còn bước khác. */
  const tvvLine = (b: BaoPhLan | null | undefined): string | null => !b || b.trangThai === 'mo' ? null
    : b.trangThai === 'xong' ? `${t('đã báo PH')} ${b.ngay ? ngayNgan(b.ngay) : ''}`.trim() : `TVV ${t('bỏ việc')}`;

  /* ---------------- Mở bước khi việc không trong "Việc cần làm" của người xem: PR4 — CÙNG panel việc v30 theo quyền (giữ nút cũ trong panel) ---------------- */
  const baoPhCua = new Map<number, BaoPhLan>([...xls.flatMap((x) => [x.baoPh, x.baoLai]).filter((b): b is BaoPhLan => !!b).map((b) => [b.id, b] as const)]);
  const thTheoId = new Map(d.tinhHinh.map((x) => [x.id, x]));
  const moRieng = (v: { loai: string; id: number; han?: string | null }): (() => void) | null => {
    const moViec = (cauHoi?: string) => () => setViecMo(viecCuaBuoc<WorkItem>(v, { em: { id: studentId, ten: d.ten }, lop: { id: null, code: null }, cauHoi }));
    if (v.loai === 'xu_ly') return d.canManage && !d.deXuat ? moViec() : null;
    if (v.loai === 'bao_ph') { const b = baoPhCua.get(v.id); if (b) return b.coTheGhi || b.coTheSuaHan ? () => setBaoPh({ viecId: b.id, han: b.han }) : null;
      const th = d.tinhHinh.find((x) => x.baoPh?.id === v.id); return th?.baoPh?.coTheGhi ? () => setBaoPh({ viecId: v.id, han: th.han ?? homNay }) : null; }
    if (v.loai === 'tinh_hinh') {
      const x = thTheoId.get(v.id);
      if (x?.coTheTraLoi) return moViec(x.noiDung);
    }
    /* KC-3 (N126 ①): loại khác (Trao đổi với PH · Meeting · Trả lại · Nhận thông tin · Phối hợp) → CÙNG panel việc từ bước (quyền máy chủ). */
    if (v.loai === 'xu_ly' || v.loai === 'da_thuc_hien' || v.loai === 'bao_ph' || v.loai === 'tinh_hinh') return null;
    return moBuocChung(v, { id: studentId, ten: d.ten, lop: null }, (w) => setViecMo(w), (chu) => toast.push('error', chu));
  };

  /* ---------------- Tầng 1 · Cần xử lý ---------------- */
  const toms = d.chuoiTuyen ?? [];
  const tomCua = (loai: string, khoa: string) => toms.find((x) => x.loai === loai && x.khoa === khoa) ?? null;
  const can = [...tra.values()].filter((x) => tangCuaDong(x) === 'can');
  const tomEm = tomCua('vi_pham', `em${studentId}`), viecEm = tomEm && !tomEm.ketThuc && tomEm.soDang > 0 ? tomEm : null;
  const tuHaiTuan = dauCuaSoLuat3(homNay);
  /* Đếm luật 3 như hồ sơ lớp: vi phạm chờ, đã ghi nhận, Không xử lý, đang trả lại trong 2 tuần. */
  const trong2 = [...tra.values()].filter((x) => !x.chiNhac && !x.dung && !x.rutLuc && x.trongChuoi !== false && x.ngay >= tuHaiTuan && (x.dangCho || x.trangThai === 'da_ghi_nhan' || !!x.khongXuLy));
  const luat: LuatCho = !d.soBatBuoc ? null : trong2.length >= 3 ? 'phai' : 'phai-khac';
  /* Nút cho GVCN / người giữ việc; Head khác bấm dòng để mở khung (như hồ sơ lớp). */
  const lamDuoc = d.canManage && !d.deXuat && (!d.qlApThang || !!viecEm?.dangO?.laToi);
  const moCan = (): (() => void) | null => {
    const o = viecEm?.dangO, v = o?.viec;
    return (v && (moViecHs?.(v, { id: studentId, ten: '', lop: null }) ?? moRieng({ ...v, han: o.han }))) || (d.canManage && !d.deXuat ? () => mo({ loai: 'xu-ly', studentId }) : null);
  };
  /* ---------------- Tầng 2 · Đang chờ: lần xử lý, bị trả lại, rồi đã ghi nhận (N451) ---------------- */
  const th = d.hang.thuHoi?.cho ? d.hang.thuHoi : null;
  const hangCho = (x: DongThoiGianYt) => (x.loai === 'xu-ly' ? 0 : x.traLai ? 1 : 2);
  const cho = d.dongThoiGian.filter((x) => tangCuaDong(x) === 'cho').map((x) => ({ x, tom: x.loai === 'xu-ly' ? tomCua('vi_pham', String(x.id)) : null }))
    .sort((a, b) => hangCho(a.x) - hangCho(b.x) || soHanGio(a.tom?.dangO?.han, a.tom?.dangO?.gio, b.tom?.dangO?.han, b.tom?.dangO?.gio) || b.x.ngay.localeCompare(a.x.ngay));
  const nutDong = (x: DongThoiGianYt) => <NutDongLs x={x} canManage={d.canManage} ban={dangKp} onKhoiPhucLan={(m) => void khoiPhuc(m)} onXong={lamMoi} onXuLy={(v) => mo({ loai: 'xu-ly', studentId, tick: [v.id] })} />;
  const soVp = can.length + cho.length;

  /* ---------------- Tình hình học tập (GV ↔ TVV) ---------------- */
  const dongTh = d.tinhHinh.filter((x) => x.trangThai === 'mo').map((x) => ({ x, tom: tomCua('tinh_hinh', String(x.id)) }));

  /* ---------------- Tầng 4 · Lịch sử. Lọc Nhắc nhở chỉ khi HV còn nhắc nhở cũ (N479) ---------------- */
  const laNhac = (x: { chiNhac?: boolean; rutLuc?: string }) => !!x.chiNhac && !x.rutLuc;
  const lsTat = d.dongThoiGian.filter((x) => tangCuaDong(x) === 'ls'), xoaTat = d.daXoa ?? [];
  const coNhac = lsTat.some((x) => x.loai === 'vi-pham' && laNhac(x)) || xoaTat.some(laNhac);
  const hopLoai = (nhac: boolean) => loc === 'tat-ca' || !coNhac || (loc === 'nhac-nho') === nhac;
  const daBaoPh = (b: { trangThai: string; ngay: string | null } | null | undefined) => (b?.trangThai === 'xong' && b.ngay ? t('Đã báo PH {ngay}', { ngay: ngayNgan(b.ngay) }) : '');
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
        <span>{sua || (x.trangThai === 'rut' ? t('Đã rút') : x.trangThai === 'bo' ? t('TVV bỏ việc') : x.traLoi && (dangMo || !lan) ? t('Đã trả lời {ngay}', { ngay: ngayNgan(x.traLoiLuc) }) : daBaoPh(lan && { trangThai: 'xong', ngay: lan.ngay }))}</span>
        {!dangMo && <span className="hs-yt-cuoi">{x.nguoiGui}</span>}
      </DongYtHv>
    );
  };
  const lsTh = d.tinhHinh.filter((x) => x.trangThai !== 'mo').sort((a, b) => b.taoLuc.localeCompare(a.taoLuc));
  const nutXoa = (x: NonNullable<YThucHocVien['daXoa']>[number]) => (
    <button type="button" className="btn btn-sm" disabled={dangKp} aria-label={t('Khôi phục vi phạm {ngay}', { ngay: ngayNgan(x.ngay) })} onClick={() => void khoiPhucVp(x)}>{t('Khôi phục')}</button>
  );

  /* ---------------- Cấp bậc ---------------- */
  const daToi = [...d.dongThang].reverse().find((b) => b.trangThai === 'qua' || b.trangThai === 'khai');

  return (
    <HanNgan.Provider value>{/* PTA rà #3047: Ý thức dd/mm/yy như Công việc — cả Tuyến bung trong dòng. */}
    <section ref={dauRef} className="hs-yt scroll-mt-24" aria-label={HO_SO_TAB_LABEL[phan === 'vi-pham' ? 'y-thuc' : 'tinh-hinh']}>
      {phan === 'vi-pham' && (d.khai?.cho || d.coTheKhai || (d.khai && d.canSuaKhai) || d.canRecord || d.suaViPhamCu) && <div className="vp4-thanh justify-end">
        {d.khai?.cho && <span className="text-[13px] text-dim">{t('chờ Head duyệt')}</span>}
        {d.coTheKhai ? <button type="button" className="btn" aria-label={d.bac > 0 ? t('Sửa cấp bậc') : undefined} onClick={() => mo({ loai: 'khai', studentId })}>{d.bac > 0 ? t('Sửa cấp bậc') : t('Khai cấp bậc')}</button>
          : d.khai && d.canSuaKhai ? <button type="button" className="btn" onClick={() => mo({ loai: 'khai', studentId, sua: true })}>{t('Sửa cấp bậc')}</button> : null}
        {(d.canRecord || d.suaViPhamCu) && <button type="button" className="btn btn-primary" onClick={() => mo({ loai: 'ghi', studentId, studentName: d.ten, cycleId: d.chiXem ? loTrinh : null })}>{t('+ Vi phạm')}</button>}
      </div>}
      {phan === 'tinh-hinh' ? <>
        <KhoiPhoiHop coord={coord} ten={tenPhoiHop} truoc={truoc} />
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
      </> : <>
      <div className="vp4-cac">
        <h2 className="sr-only">{t('Vi phạm')}</h2>
        <TangVp ten={t('Bậc')}>
          <p className="vp4-bac-to">{daToi ? <><b title={dich(daToi.nhan)}>{tenBac(daToi.nhan)}</b><span title={dich(d.keTiep.nhan)}>{t('Bậc kế')} {tenBac(d.keTiep.nhan)}</span></> : <b>{t('Chưa có bậc nào')}</b>}</p>
          <ol role="img" aria-label={t('Thang xử lý: đã tới {a}; bậc kế {b}', { a: daToi ? tenBac(daToi.nhan) : t('chưa có'), b: tenBac(d.keTiep.nhan) })} className="hs-yt-thang">
            {d.dongThang.map((b) => <li key={b.kind} title={dich(b.nhan)} data-bac={b.trangThai === 'qua' || b.trangThai === 'khai' ? (b.kind.startsWith('wl_') ? 'wl' : 'toi') : b.trangThai === 'lan-nay' ? 'ke' : undefined}>{tenBac(b.nhan)}</li>)}
          </ol>
        </TangVp>
        {can.length > 0 && <TangVp chinh ten={t('Cần xử lý')} so={can.length}><ul>
          <DauCan mot xem={!lamDuoc && !viecEm} />
          <DongCan ten={d.ten} vp={can} phai={cauPhai(luat, d.hang.tuChoi?.nhan)} han={d.han ?? d.hanXem ?? can.flatMap((x) => x.han ?? []).sort()[0] ?? null} choHead={d.deXuat?.status === 'cho_duyet'} homNay={homNay} toi={toi} xem={!lamDuoc && !viecEm} tom={viecEm}
            nut={lamDuoc && <NutCan ten={d.ten} luat={luat} ban={dangGn != null} onGhiNhan={() => void chiGhiNhan(studentId, d.ten)} onXuLy={() => mo({ loai: 'xu-ly', studentId, tick: [...can, ...(luat ? trong2.filter((x) => !x.traLai && !can.includes(x)) : [])].map((v) => v.id) })} />}
            onMo={moCan()} dangMo={vpMo?.id ?? null} onMoVp={moVp} />
        </ul></TangVp>}
        {cho.length > 0 && <TangVp ten={t('Đang chờ')} so={cho.length}><ul>
          <DauCho mot />
          {cho.map(({ x, tom }) => (
            <DongDangCho key={`${x.loai}${x.id}`} x={x} tra={tra} bac={d.bac} tom={tom} bung xin={x.loai === 'xu-ly' && th?.id === x.id} phu={x.loai === 'xu-ly' ? tvvLine(x.baoPh) : null} homNay={homNay} toi={toi}
              nut={<>{tom && <NutBuoc tom={tom} moRieng={moRieng} />}{nutDong(x)}</>} onMo={x.loai === 'xu-ly' ? () => xemXl(x.id) : null} onMoXl={xemXl} dangMo={vpMo?.id ?? null} onMoVp={moVp} />
          ))}
        </ul></TangVp>}
        {lsTat.length + xoaTat.length > 0 && <LichSuVp dong={lsTat.filter((x) => hopLoai(x.loai === 'vi-pham' && laNhac(x)))} daXoa={xoaTat.filter((x) => hopLoai(laNhac(x)))} nutXoa={nutXoa} tra={tra} nhomVp={nhomVp} onNhom={setNhomVp}
          canManage={d.canManage} nut={nutDong} dangMo={vpMo?.id ?? null} onMoVp={moVp} onMoXl={xemXl}
          loc={coNhac && <span className="hs-yt-loc"><BoLocDoan v8 ariaLabel={t('Lọc theo loại')} value={loc} onChange={(k) => setLoc(k)}
            muc={[{ key: 'tat-ca', nhan: t('Tất cả') }, { key: 'vi-pham', nhan: t('Vi phạm') }, { key: 'nhac-nho', nhan: t('Nhắc nhở') }]} /></span>} />}
        {!soVp && !lsTat.length && !xoaTat.length && <p className="card vp4-rong">{t('Chưa có vi phạm nào')}</p>}
      </div>
      </>}

      {vpMo && (
        <HopNeo neo={vpMo.neo} nhan={t('Chi tiết vi phạm')} onNgoai={() => setVpMo(null)}>
          {(() => {
            /* v31 a2b: đầu hộp — vi phạm · môn, ngày · người ghi, ✕ (Esc / bấm ngoài cũng đóng). */
            const v = tra.get(vpMo.id), o = d.viPham.find((x) => x.id === vpMo.id);
            return (
              <div className="flex items-start gap-2">
                <span className="grid min-w-0 gap-0.5">
                  <b className="text-sm font-bold text-[color:var(--text)]">{v?.viPham ?? o?.ten}{v?.mon ? ` · ${v.mon}` : ''}</b>
                  <span className="text-xs text-dim">{[v ? ngayNgan(v.ngay) : null, v?.nguoiGhi ?? o?.reportedByName].filter(Boolean).join(' · ')}</span>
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
