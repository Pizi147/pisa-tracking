import { useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import { lazyHop } from '../../ui/lazyHop.tsx';
import { Link, useSearchParams } from 'react-router-dom';
import { useApi } from '../../lib/useApi.ts';
import { api } from '../../lib/api.ts';
import { Empty, ErrorState, LoiTaiNho, Skeleton } from '../../ui/ui.tsx';
import { MenuDong } from '../../ui/MenuDong.tsx';
import { useToast } from '../../ui/Toast.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { bacDu, dauCuaSoLuat3, dongTab, laDongLs, laViecChamCheo, laViecYThucLop, mucHan, ngayNgan, soHanGio, type NhomEm } from '@shared/domain/index.ts';
import { DauHan, LOP_MUC_HAN } from '../../ui/Nhan.tsx';
import { usePanelYThuc } from './panelYThuc.tsx';
import { ChiTietViPham, conXuLyDuoc } from './ChiTietViPham.tsx';
import type { CoordTurn } from './PhoiHopSosSection.tsx';
import { ThangYThuc } from './ThangYThuc.tsx';
import { ChipLoc } from './khoiYThuc.tsx';
import { HopNeo } from '../../ui/HopNeo.tsx';
import { NutLichSuGap } from '../../ui/LichSuThayDoi.tsx';
import { ChipSos } from '../../ui/ChipSos.tsx';
import { ChipBac, TabNho, type VpDong } from './BangLan.tsx';
import { BangLs31, DaThuHoi, KetQuaHopDong, NutKhoiPhucLan, NutKhoiPhucRut, BuocGon, OVanDe, badgeCho, nhanLanCho, vpOCua, type DongLs31, type HanGio, type VpO } from './DongYt31.tsx';
import { CauLuat, ChipLuot, DauCotCho, DauCotDang, DongCho, DongDang, DongKhac, DongLuot, DongSos, HanO, KhungLsEm, NhomLop, type VpCho } from './NhomYThucLop.tsx';
import { useViecLop } from '../classes/ThanhViecLop.tsx';
import { PanelViec } from '../congViec/PanelViecLuoi.tsx';
import { khopBuoc, moCaDong } from '../congViec/lamTaiCho.ts';
import { viecCuaBuoc } from './viecCuaBuoc.ts';
import { MoViecBuoc } from './KhoiTuyen.tsx';
import { HopTinhHinh, NoiDungTinhHinh, type CheDoHop } from './TinhHinh.tsx';
import { duongYThucHv, lamMoiYThucCua, type BangLo, type BangYThucLop, type BaoPhLan, type DongEm, type DongThoiGianYt, type TinhHinhView, type TomTuyen, type XuLyView, type YThucHocVien } from './kieu.ts';
import { OChon, ThanhChonNhieu, useChonNhieu } from '../students/chonNhieuHocVien.tsx';
import type { WorkItem } from '../worklist/WorkList.tsx';
import { dich, dichDu, t } from '@shared/i18n/index.ts';
import { HanNgan } from '../../ui/hanNgan.ts';
import { moBuocChung, type EmTuyen } from './moBuocChung.ts';
import { useKhoiPhucLan } from './khoiPhucLan.ts';
import { BadgeDuKien } from '../../ui/BadgeDuKien.tsx';
import { QuayLaiPanel } from '../../ui/KhungPanel.tsx';
import { tenBoEm } from '../congViec/DanhSachViec.tsx';
const KhaiBacLoPanel = lazyHop(() => import('./KhaiBacLoPanel.tsx').then((x) => x.KhaiBacLoPanel));
const PanelDuyet = lazyHop(() => import('../duyet/HopChoDuyet.tsx').then((x) => x.PanelDuyet));
const PanelBaoPhTvv = lazyHop(() => import('../congViec/PanelBaoPhTvv.tsx').then((x) => x.PanelBaoPhTvv));

/** Việc thuộc tab con "Tình hình học tập" (còn lại thuộc "Vi phạm"): Hỏi tình hình · Phối hợp SOS + việc con · Meeting · Trao đổi với PH của lượt Báo tình hình. */
const NHOM_TINH_HINH: ReadonlySet<string> = new Set(['yt_hoi_tinh_hinh', 'phoi_hop_sos', 'phoi_hop', 'phoi_hop_tvv', 'meeting_xep_lich', 'meeting_ket_qua']);

/**
 * TAB `Ý THỨC` CỦA HỒ SƠ LỚP — N246 · mockup `thiet-ke/v42/v42.html` (chủ SP duyệt 16/12; nền YT-a + v31 a1).
 *
 *   Hai tab con theo VIỆC: "Vi phạm" · "Tình hình học tập" — số = số HV đang chờ (PR-D).
 *   Vi phạm: nhóm "Chờ bạn …" (bước đang ở người xem) → "Chờ bạn quyết" / "Chờ GVCN quyết" (Chỉ ghi nhận · Xử lý trên dòng; bấm dòng = panel việc "Vi phạm · {em}")
 *   → "Vi phạm đang chờ" (PR-D · v44 D6: một HV một dòng — Vi phạm · Hạn · Bước đang làm) → "Các HV khác" (một dòng). Nhóm rỗng không vẽ (U5).
 *   Tình hình: lượt Báo / Hỏi tình hình + dòng SOS theo em; lượt chờ người xem lên đầu. Báo tình hình / Hỏi tình hình ở tab này.
 *
 * Việc / thông báo mở `?tab=y-thuc&hv={id}&mo=xu-ly` (hoặc `mo=khai`, `mo=da-thuc-hien&xl={id}` — link cũ, mở xem lần xử lý, `mo=cap-bac&em=…`) → cuộn tới em + panel (một lần);
 * `?sub=tinh-hinh` mở tab Tình hình (link cũ `sub=phoi-hop` cũng về đây). Nút theo quyền máy chủ (canManage · canRecord · coTheBao · coTheHoi).
 */
/** `thuong`: lớp thường — lượt SOS ghi đợt ("Giữa khoá") thay "SOS n · MTx". */
export function ClassYThucCard({ classId, thuong = false }: { classId: number; thuong?: boolean }) {
  const { homNay } = useNgayNghiepVu();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const board = useApi<BangYThucLop>(`/classes/${classId}/y-thuc`, [classId], { giuCu: true });
  /* S5 PR B: roster chỉ cho ô chọn em + cờ xem hồ sơ — dùng bản trang lớp đã nạp (không đọc lại khi bản > 10 s); lần ghi vô hiệu bản lưu, khối khác tải thì nhận bản mới. */
  const roster = useApi<any[]>(`/classes/${classId}/roster`, [], { dungBanLuu: true, chiNghe: true });   // R3-T5: chỉ lấy tên — không tải lại sau mỗi thao tác Ý thức
  /* Tab con ghi vào địa chỉ (`sub`) — sang hồ sơ em rồi Quay lại về đúng chỗ. */
  const phan: 'vi-pham' | 'tinh-hinh' = params.get('sub') === 'tinh-hinh' || params.get('sub') === 'phoi-hop' ? 'tinh-hinh' : 'vi-pham';
  const setPhan = (p: 'vi-pham' | 'tinh-hinh') => {
    const q = new URLSearchParams(params);
    if (p === 'tinh-hinh') q.set('sub', 'tinh-hinh'); else q.delete('sub');
    setParams(q, { replace: true });
  };
  /* Lượt SOS chỉ đọc khi mở tab Tình hình (mọi lượt, cả đã xong — "✓ xong dd/mm" là một lối vào tuyến). */
  const coord = useApi<{ rows: CoordTurn[]; pendingCount: number; chuoiTuyen?: Record<number, TomTuyen> }>(phan === 'tinh-hinh' ? `/classes/${classId}/phoi-hop-sos?includeDone=1` : null, [classId, phan]);
  const [locEm, setLocEm] = useState<'tat-ca' | 'cua-toi'>('tat-ca');
  const [tim, setTim] = useState('');
  /* Em đang mở lịch sử tại chỗ. */
  const [moLs, setMoLs] = useState<ReadonlySet<number>>(new Set());
  const [moHv, setMoHv] = useState<number | null>(() => Number(params.get('hv')) || null);
  /* v31 a2b: hộp mô tả + tệp của MỘT vi phạm (bấm dòng vi phạm) · panel việc của bước (danh sách việc lớp của người xem — `useViecLop`, bản đã tải). */
  const [vpMo, setVpMo] = useState<{ id: number; neo: RefObject<HTMLElement | null>; /** Dòng vừa bấm ở Lịch sử (có thể chưa nằm trong bảng lớp). */ dong?: DongThoiGianYt } | null>(null);
  const [viecMo, setViecMo] = useState<WorkItem | null>(null);
  const [truocLop, setTruocLop] = useState<WorkItem | null>(null);   // KC-3 (critique P2-1): "‹" về việc trước
  const viecLop = useViecLop(classId);
  const chonN = useChonNhieu();
  const lo = useApi<BangLo>(chonN.bat ? `/classes/${classId}/y-thuc/lo` : null, [chonN.bat, classId]);
  const [loMo, setLoMo] = useState<{ ids: number[] | null } | null>(null);   // Xác nhận / sửa cấp bậc: HV đã chọn, null = cả lớp
  const [baoPh, setBaoPh] = useState<{ viecId: number; studentId: number; ten: string; han: string } | null>(null);
  const [duyet, setDuyet] = useState<{ id: number; thuHoi: boolean; moSan: 'duyet' | 'tu-choi' } | null>(null);
  /* TINH-HINH: hộp nhỏ Báo / Hỏi tình hình · Sửa — neo nút vừa bấm. */
  const [hop, setHop] = useState<{ che: CheDoHop; neo: RefObject<HTMLElement | null> } | null>(null);
  const neoBao = useRef<HTMLButtonElement>(null);
  const neoHoi = useRef<HTMLButtonElement>(null);
  /* Em đang "Chỉ ghi nhận" (một bấm trên dòng) — khoá nút tới khi máy chủ trả. */
  const [dangGn, setDangGn] = useState<number | null>(null);

  const lamMoi = () => { board.reload(); lo.reload(); };
  const khoiPhucLan = useKhoiPhucLan(() => lamMoi());
  const [dangKp, setDangKp] = useState(false);
  const { mo, panels } = usePanelYThuc({
    maLop: board.data?.classCode ?? null, classId,
    onDone: () => { lamMoi(); viecLop.reload(); },
    roster: (roster.data ?? []).map((r: any) => ({ id: r.id, name: r.fullName, code: r.studentCode ?? null, dob: r.dob ?? null })),
  });

  /* Việc / thông báo: `?hv=` cuộn tới em, `?mo=` mở panel đúng một lần rồi gỡ khỏi địa chỉ (quay lại không mở lại). */
  useEffect(() => {
    const hv = Number(params.get('hv')) || null;
    const moGi = params.get('mo');
    if (hv) setMoHv(hv);
    if (hv && moGi === 'xu-ly') mo({ loai: 'xu-ly', studentId: hv });
    if (hv && moGi === 'khai') mo({ loai: 'khai', studentId: hv });   // PR-VAI-a (K1-15): việc "Xác nhận cấp bậc vi phạm HV cũ"
    const xl = Number(params.get('xl')) || null;
    if (moGi === 'da-thuc-hien' && xl) mo({ loai: 'xem', id: xl });   // N278 ② (PR-70): link cũ "Đã thực hiện" → xem lần xử lý
    /* Rà #408 (5): đúng các em của việc "Xác nhận cấp bậc" (em mới vào web) — không phải mọi em chưa xác nhận của lớp. */
    if (moGi === 'cap-bac') {
      /* KHAI-BAC-LO: không kèm `em` → mọi em của lớp (⋯ "Xác nhận / sửa cấp bậc"). */
      const em = (params.get('em') ?? '').split(',').map(Number).filter((x) => x > 0);
      setLoMo({ ids: em.length ? em : null });
    }
    if (moGi || params.get('loc')) {
      const p = new URLSearchParams(params); p.delete('mo'); p.delete('xl'); p.delete('loc'); p.delete('em');
      setParams(p, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.get('hv'), params.get('mo')]);

  const d = board.data;
  /* Mở từ việc: cuộn tới em khi bảng đã có. */
  const daCuon = useRef(false);
  useEffect(() => {
    if (!d || daCuon.current) return;
    daCuon.current = true;
    if (moHv) cuonToi(document.getElementById(`yt-em-${moHv}`));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [d]);

  /* Dữ liệu đã nạp → bản đồ tra (không thêm request). */
  const tra = useMemo(() => {
    if (!d) return null;
    const vp = vpTu(d.dongThoiGian);
    const xl = new Map<number, XuLyDong>();
    for (const x of d.dongThoiGian) if (x.loai === 'xu-ly') xl.set(x.id, x);
    const em = new Map<number, DongEm>();
    for (const ds of [...Object.values(d.nhom), d.choBaoPh, d.choThuHoi]) for (const x of ds) em.set(x.studentId, x);
    const soTep = new Map<number, number>();
    for (const x of d.dongThoiGian) if (x.loai === 'vi-pham' && x.soTep) soTep.set(x.id, x.soTep);
    return { vp, xl, em, soTep };
  }, [d]);
  if (board.error && !d) return <ErrorState message={board.error.message} hint={board.error.hint} status={board.error.status} onRetry={board.reload} />;
  if (!d || !tra) return <Skeleton rows={4} />;

  /* OV-13d: em chưa xác nhận cấp bậc (em mới vào web) — ô chọn hiện khi Chọn nhiều. */
  const soCapBac = (lo.data?.em ?? []).filter((x) => chonN.chon.has(x.studentId) && x.capBac.duoc).length;
  const batLs = (sid: number) => setMoLs((c) => { const n = new Set(c); if (n.has(sid)) n.delete(sid); else n.add(sid); return n; });
  /* "Lịch sử của em ›" (hộp thang): mở lịch sử của em tại chỗ rồi cuộn tới dòng em. */
  const moLichSu = (sid: number) => { setMoLs((c) => new Set(c).add(sid)); requestAnimationFrame(() => cuonToi(document.getElementById(`yt-em-${sid}`))); };

  const khongMo = new Set((roster.data ?? []).filter((r: any) => r.xemHoSo === false).map((r: any) => r.id as number));
  const emLop = new Map(d.emLop.map((e) => [e.studentId, e]));
  const tenEm = (sid: number) => emLop.get(sid)?.ten ?? tra.em.get(sid)?.ten ?? '';
  const vpCua = (ids: readonly number[], du?: DongEm['viPhamCho'], vpm: Map<number, VpDong> = tra.vp) => ids.map((id): VpDong => vpm.get(id)
    ?? (() => { const v = du?.find((u) => u.id === id); return { id, ngay: v?.ngay ?? '', ten: v?.ten ?? '', skill: null, nhom: null, nguoiGhi: null, moTa: '' }; })());
  const xemXl = (id: number) => mo({ loai: 'xem', id });
  const khoiPhuc = async (x: Extract<DongThoiGianYt, { loai: 'xu-ly' }>) => { setDangKp(true); try { await khoiPhucLan({ id: x.id, studentId: x.studentId, nhan: x.nhan }); } finally { setDangKp(false); } };
  const ghiBaoPh = (sid: number, b: BaoPhLan) => setBaoPh({ viecId: b.id, studentId: sid, ten: tenEm(sid), han: b.han });

  /* ---------------- Việc của người xem ở lớp (CÙNG nguồn số tab lớn — `ClassOverviewPage`), chia hai tab con ---------------- */
  const laVaoViec = (w: WorkItem) => w.classId === classId;
  const dongYt = dongTab((viecLop.data?.dongToi ?? []).filter((x) => !laViecChamCheo(x) && laViecYThucLop(x)), moCaDong)
    .filter((x) => laVaoViec(x) || !!x.con?.some(laVaoViec));
  const baoPhTh = new Set(d.tinhHinh.flatMap((x) => (x.baoPh ? [x.baoPh.id] : [])));
  /* N282: Meeting của lần xử lý vi phạm (`xuLyId`) thuộc tab Vi phạm, không phải Tình hình học tập. */
  const laTh = (w: WorkItem) => (NHOM_TINH_HINH.has(w.group) && !w.xuLyId) || (w.group === 'bao_ph_yt' && baoPhTh.has(Number(/^bao-ph:(\d+)$/.exec(w.key)?.[1])));
  const dongTh = dongYt.filter((x) => laTh(x.con?.[0] ?? x));
  const dongVp = dongYt.filter((x) => !laTh(x.con?.[0] ?? x));
  const la = (ds: readonly WorkItem[]) => ds.flatMap((x) => (x.con?.length ? x.con : [x]));
  const emCua = (ds: readonly WorkItem[]) => new Set(la(ds).flatMap((x) => (x.studentId ? [x.studentId] : [])));
  const khoaToi = new Set(la(dongYt).map((x) => x.key));

  /* ---------------- Lịch sử: dữ liệu đã nạp (bảng lớp cắt 150 dòng → `/students/:id/y-thuc` khi bấm) ---------------- */
  /* N158 · N246: Lịch sử em = lần xử lý (xong / thu hồi) + vi phạm Đã ghi nhận / Chờ GVCN quyết. Tình hình học tập ở tab riêng (không lặp ở đây). */
  const lsDaNap = (sid: number) => d.dongThoiGian.filter((x) => x.studentId === sid && laDongLs(x));
  const thXong = (sid: number) => d.tinhHinh.filter((x) => x.studentId === sid && x.trangThai !== 'mo').length;   // máy chủ đếm cả tình hình đã khép vào `soLs`
  const soLsEm = (sid: number) => Math.max(0, (emLop.get(sid)?.soLs ?? 0) - thXong(sid));
  const thieuLs = (sid: number) => d.catLs && lsDaNap(sid).length < soLsEm(sid);
  /*
   * Bấm tên bước (v31 a3): việc trong danh sách việc lớp của người xem → panel việc 60 % (`PanelViec`, khung N113); việc NGƯỜI KHÁC mà người xem có quyền
   * (PR4: Xác nhận xử lý · Đã thực hiện · Trả lời tình hình) → CÙNG panel việc v30, dòng dựng từ dữ liệu đã tải (`viecCuaBuoc`, 0 request) · Trao đổi với PH:
   * panel Trao đổi với PH (v30). Không quyền → tên là chữ thường.
   */
  const moRieng = (v: { loai: string; id: number; han?: string | null }, em?: EmTuyen): (() => void) | null => {
    const w = viecLop.data?.cuaToi?.find((y) => khopBuoc(v, y));
    if (w) return () => setViecMo(w);
    const moViec = (sid: number, cauHoi?: string) => () => setViecMo(viecCuaBuoc<WorkItem>(v, { em: { id: sid, ten: tenEm(sid) }, lop: { id: classId, code: d.classCode }, cauHoi }));
    if (v.loai === 'xu_ly') return d.canManage ? moViec(v.id) : null;
    if (v.loai === 'bao_ph') {
      const x = d.dongThoiGian.find((y): y is XuLyDong => y.loai === 'xu-ly' && (y.baoPh?.id === v.id || y.baoLai?.id === v.id));
      const b = x ? (x.baoPh?.id === v.id ? x.baoPh : x.baoLai) : null;
      return x && b && (b.coTheGhi || b.coTheSuaHan) ? () => ghiBaoPh(x.studentId, b) : null;
    }
    if (v.loai === 'tinh_hinh') {
      const x = d.tinhHinh.find((y) => y.id === v.id);
      if (x?.coTheTraLoi) return moViec(x.studentId, x.noiDung);
      if (x?.baoPh?.coTheGhi) return () => setBaoPh({ viecId: x.baoPh!.id, studentId: x.studentId, ten: tenEm(x.studentId), han: x.han ?? homNay });
    }
    /* KC-3 (N126 ①): loại khác (Meeting · Trả lại · Nhận thông tin · Phối hợp) → CÙNG panel việc từ bước (quyền máy chủ). Bốn loại trên giữ luật quyền sẵn có. */
    if (!em || v.loai === 'xu_ly' || v.loai === 'da_thuc_hien' || v.loai === 'bao_ph' || v.loai === 'tinh_hinh') return null;
    return moBuocChung(v, { ...em, ten: em.ten || tenEm(em.id), lop: em.lop ?? d.classCode },
      (w) => { if (viecMo && viecMo.key !== w.key) setTruocLop(viecMo); setViecMo(w); }, (chu) => toast.push('error', chu));
  };
  const moVp = (v: { id: number }, nut: HTMLElement, dong?: DongThoiGianYt) => setVpMo((c) => (c?.id === v.id ? null : { id: v.id, neo: { current: nut }, dong }));

  /* ---------------- Ô Học viên (tên · chip bậc · "Lịch sử · n" — v31 a1) ---------------- */
  const tenBac = (n: string) => bacDu(dich(n));   // N126 ③: nhãn ngắn RP1 · WL1 · RP4+M — một hàm
  const hvEm = (sid: number, khoa = sid) => {
    const e = emLop.get(sid);
    const ten = tenEm(sid);
    const soLs = thieuLs(sid) ? soLsEm(sid) : lsDaNap(sid).length;
    return (
      <span className="flex min-w-0 items-start gap-2">
        {chonN.bat && <OChon chon={chonN} id={sid} ten={ten} />}
        {/* v44 D6: bậc cạnh tên, "Lịch sử · n ›" là chữ bấm được ở dòng dưới. */}
        <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 max-sm:w-full">
          {/* GV-CU-BO-TRO [XM-2]: người dạy bổ trợ chỉ xem lớp — em không mở được hồ sơ (roster `xemHoSo: false`) là chữ thường, không link tới 403. */}
          {khongMo.has(sid)
            ? <span className="block text-[14px] font-bold text-slate-100">{ten}</span>
            : <Link className="block text-[14px] font-bold text-slate-100 no-underline hover:text-[color:var(--accent)] hover:underline max-sm:inline-flex max-sm:min-h-[44px] max-sm:items-center" to={`/hoc-vien/${sid}?tab=y-thuc`}>{ten}</Link>}
          {/* v31 a1: chip bậc gọn ("RP1" · "WL2" đỏ) — chưa có bậc thì không chip; bấm → thang + Xác nhận / sửa cấp bậc. */}
          {e && e.bac > 0 && <ChipBac bac={e.bac} ten={ten} ngan={tenBac(e.bacNhan ?? '')}>{(dong) => <ThangEm sid={sid} ten={ten} homNay={homNay} onKhai={() => { dong(); mo({ loai: 'khai', studentId: sid }); }} onLichSu={() => { dong(); moLichSu(sid); }} />}</ChipBac>}
          {soLs > 0 && <span className="basis-full max-sm:hidden"><NutLichSuGap gon so={soLs} mo={moLs.has(khoa)} nhan={ten} onClick={() => batLs(khoa)} /></span>}
        </span>
      </span>
    );
  };

  /* ---------------- Dữ liệu "Vi phạm đang chờ" (PR-D · N280 ④.2): máy chủ gắn cờ `dangCho`, cùng luật hồ sơ HV ---------------- */
  const toms = d.chuoiTuyen ?? [];
  const tomCua = (loai: string, khoa: string) => toms.find((x) => x.loai === loai && x.khoa === khoa) ?? null;
  const vpO = (ids: readonly number[], du?: DongEm['viPhamCho']): VpO[] => vpCua(ids, du).map((v) => vpOCua({ ...v, soTep: tra.soTep.get(v.id) }));
  /* Khay duyệt của Head (v31 a5–a7): Từ chối… · Duyệt — cùng panel duyệt của Hộp duyệt (`PanelDuyetXuLy`). */
  const khayDuyet = (id: number, thuHoi: boolean, ten: string) => (
    <span className="flex flex-wrap gap-2 px-4 pb-2 pt-1 max-sm:px-3">
      <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-[30px]" aria-label={`${t('Từ chối…')} · ${ten}`} onClick={() => setDuyet({ id, thuHoi, moSan: 'tu-choi' })}>{t('Từ chối…')}</button>
      <button type="button" className="btn btn-sm btn-primary min-h-[44px] sm:min-h-[30px]" aria-label={`${thuHoi ? t('Duyệt thu hồi') : t('Duyệt')} · ${ten}`} onClick={() => setDuyet({ id, thuHoi, moSan: 'duyet' })}>{thuHoi ? t('Duyệt thu hồi') : t('Duyệt')}</button>
    </span>
  );
  const thuHoiCho = new Set([...d.nhom.da_xu_ly.filter((x) => x.thuHoi?.cho), ...d.choThuHoi].map((x) => x.thuHoi!.id));
  type DongV = { key: string; sid: number; moc: string; nhom: { nhan: string; chua?: boolean; ds: VpO[] }[]; tom: TomTuyen | null; han?: string | null; phu?: ReactNode; xl?: number; cuoi?: ReactNode };
  const theoNgay = (ds: VpO[]) => ds.sort((a, b) => a.ngay.localeCompare(b.ngay));

  /* ---------------- Chờ quyết (N246): em có vi phạm chờ GVCN quyết / bắt buộc / quá hạn, chưa có đề xuất cho chúng ---------------- */
  const tuHaiTuan = dauCuaSoLuat3(homNay);   // MỘT hàm cửa sổ luật 3 vi phạm / 2 tuần (shared)
  const laVp = (x: DongThoiGianYt): x is VpDongTg => x.loai === 'vi-pham' && !x.chiNhac && !x.dung && !x.rutLuc;
  const CHO_TT: ReadonlySet<string> = new Set(['moi', 'can_xu_ly', 'qua_han']);
  const emChoQuyet = new Map<number, DongEm | null>();
  for (const k of ['qua_han', 'bat_buoc', 'moi'] as NhomEm[]) for (const x of d.nhom[k]) if (x.viPhamCho.some((v) => CHO_TT.has(v.trangThai))) emChoQuyet.set(x.studentId, x);
  for (const x of d.dongThoiGian) if (laVp(x) && x.trangThai === 'moi' && !emChoQuyet.has(x.studentId)) emChoQuyet.set(x.studentId, null);
  const choQuyet = [...emChoQuyet].map(([sid, em]) => {
    const tg = d.dongThoiGian.filter((x): x is VpDongTg => laVp(x) && x.studentId === sid);
    const choIds = em ? em.viPhamCho.filter((v) => CHO_TT.has(v.trangThai)).map((v) => v.id) : tg.filter((x) => x.trangThai === 'moi').map((x) => x.id);
    const dx = new Set(tg.filter((x) => x.deXuatNangBac).map((x) => x.id));
    const cho: VpCho[] = vpO(choIds, em?.viPhamCho).map((v) => ({ ...v, deXuat: dx.has(v.id) })).sort((a, b) => a.ngay.localeCompare(b.ngay));
    /* Đã ghi nhận / Không xử lý trong 2 tuần — vẫn đếm luật 3, đưa được vào lần xử lý (mờ, "· ✓ Đã ghi nhận"). */
    const ghi: VpCho[] = tg.filter((x) => !choIds.includes(x.id) && x.ngay >= tuHaiTuan && (x.trangThai === 'da_ghi_nhan' || !!x.khongXuLy))
      .sort((a, b) => a.ngay.localeCompare(b.ngay)).map((x) => ({ ...vpO([x.id])[0], deXuat: dx.has(x.id), ghi: x.khongXuLy ? t('Không xử lý') : t('Đã ghi nhận') }));
    const batBuoc = em ? em.soBatBuoc > 0 : false;
    const soHai = cho.filter((v) => v.ngay >= tuHaiTuan).length + ghi.length;
    /* Hạn gần nhất của vi phạm chờ (việc "Vi phạm · {em}" — 5 ngày); em chỉ quá hạn chờ quyết dùng hạn xem. */
    const han = em?.han ?? em?.hanXem ?? tg.filter((x) => choIds.includes(x.id)).map((x) => x.han).filter((h): h is string => !!h).sort()[0] ?? null;
    return { sid, em, cho, ghi, han, /* Bắt buộc (máy chủ `soBatBuoc`): đủ 3 / 2 tuần → câu luật; lý do khác (quá hạn xử lý…) → "Phải xử lý" — như panel. */
      luat: batBuoc ? (soHai >= 3 ? 'phai' as const : 'phai-khac' as const) : soHai === 2 ? 'them1' as const : null };
  }).filter((x) => x.cho.length).sort((a, b) => (a.han && b.han ? a.han.localeCompare(b.han) : a.han ? -1 : b.han ? 1 : 0));
  /* Một lần xử lý một khối; ghi nhận / nhắc nhở gộp một khối cuối. Vi phạm chờ quyết: người có quyền quyết có nhóm riêng ở trên, người khác thấy "Chưa xử lý" ở đây. */
  const kDang: DongV[] = d.canManage ? [] : choQuyet.map((x) => ({ key: `cho${x.sid}`, sid: x.sid, moc: x.cho[x.cho.length - 1].ngay, nhom: [{ nhan: t('Chờ xử lý'), chua: true, ds: x.cho }], tom: tomCua('vi_pham', `em${x.sid}`), han: x.han, phu: <CauLuat luat={x.luat} /> }));
  const ghiEm = new Map<number, { ghi: number[]; nhac: number[]; ph: number[] }>();
  /* Mỗi vi phạm một nơi: đã ghi nhận mà dòng "Chờ bạn quyết" đang kèm thì không lặp ở đây. */
  const oChoQuyet = new Set(d.canManage ? choQuyet.flatMap((x) => x.ghi.map((v) => v.id)) : []);
  for (const x of d.dongThoiGian) {
    if (!x.dangCho) continue;
    if (x.loai === 'xu-ly') {
      const nhan = tenBac(x.nhan), xin = thuHoiCho.has(x.id);
      kDang.push({ key: `xl${x.id}`, sid: x.studentId, moc: x.ngay, nhom: [{ nhan: nhanLanCho(x), ds: theoNgay(vpO(x.viPhamIds)) }], tom: tomCua('vi_pham', String(x.id)), xl: x.id,
        phu: xin ? t('Xin thu hồi {nhan} · chờ Head', { nhan }) : x.status === 'cho_duyet' ? <BadgeDuKien nhan={x.nhan} /> : x.status === 'da_duyet' ? t('Head đã duyệt {nhan}', { nhan }) : x.status === 'thu_hoi' ? <DaThuHoi onMo={() => xemXl(x.id)} khoiPhuc={x.coTheKhoiPhuc && <NutKhoiPhucLan nhan={tenBac(x.nhan)} busy={dangKp} onClick={() => void khoiPhuc(x)} />} /> : null,
        cuoi: d.coTheDuyet && (xin || x.status === 'cho_duyet') ? khayDuyet(x.id, xin, tenEm(x.studentId)) : undefined });
    } else if (x.trangThai === 'da_ghi_nhan' && !oChoQuyet.has(x.id)) {
      const g = ghiEm.get(x.studentId) ?? ghiEm.set(x.studentId, { ghi: [], nhac: [], ph: [] }).get(x.studentId)!;
      (!x.chiNhac ? g.ghi : x.nhacPh ? g.ph : g.nhac).push(x.id);
    }
  }
  for (const [sid, g] of ghiEm) {
    const nhom = [{ nhan: t('Đã ghi nhận'), nhat: true, ds: theoNgay(vpO(g.ghi)) }, { nhan: t('Nhắc nhở'), nhat: true, ds: theoNgay(vpO(g.nhac)) }, { nhan: t('Đang trao đổi PH'), nhat: true, ds: theoNgay(vpO(g.ph)) }].filter((x) => x.ds.length);
    kDang.push({ key: `gn${sid}`, sid, moc: nhom.flatMap((x) => x.ds.map((v) => v.ngay)).sort().pop()!, nhom, tom: null,
      /* PR-F (N295 ①): ghi nhận rồi vẫn xử lý được — mở form Xử lý, tích sẵn. */
      cuoi: d.canManage && g.ghi.length ? (
        <span className="flex flex-wrap gap-2 px-4 pb-2 pt-1 max-sm:px-3">
          <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-[30px]" aria-label={`${t('Xử lý')} · ${tenEm(sid)}`} onClick={() => mo({ loai: 'xu-ly', studentId: sid, tick: g.ghi })}>{t('Xử lý')}</button>
        </span>
      ) : undefined });
  }
  const hanK = (r: DongV): { han: string | null; gio?: string | null } => (r.tom?.dangO?.han ? r.tom.dangO : { han: r.han ?? null });
  /* Bấm dòng: việc "Vi phạm · {em}" của người xem (Công việc) → panel việc; không phải việc của mình mà có quyền → cùng panel Xác nhận xử lý. */
  const viecVp = (sid: number) => la(viecLop.data?.cuaToi ?? []).find((w) => w.group === 'yt_xu_ly' && w.studentId === sid);
  const moDongCho = (sid: number): (() => void) | null => { const w = viecVp(sid); return w ? () => setViecMo(w) : d.canManage ? () => mo({ loai: 'xu-ly', studentId: sid }) : null; };
  /** N246 (2) · v42 a6: "Chỉ ghi nhận" ngay trên dòng — mọi vi phạm chờ quyết của em → Đã ghi nhận, việc xong; Hoàn tác trên thông báo (máy chủ kiểm quyền + 60 s). */
  const chiGhiNhan = async (sid: number) => {
    const moi = () => { lamMoiYThucCua({ classId }); lamMoi(); viecLop.reload(); };
    setDangGn(sid);
    try {
      const r = await api.post<{ ids: number[] }>(`/students/${sid}/y-thuc/ghi-nhan`);
      moi();
      toast.hoanTac(t('Đã ghi nhận · {n} vi phạm · {ten}', { n: r.ids.length, ten: tenEm(sid) }),
        () => void api.post(`/students/${sid}/y-thuc/ghi-nhan/hoan-tac`).then(moi, (e) => toast.push('error', e?.message ?? t('Chưa hoàn tác được — thử lại.'))), { key: `ghi-nhan-${sid}` });
    } catch (e: any) { toast.push('error', e?.message ?? t('Không lưu được')); } finally { setDangGn(null); }
  };
  const nutCho = (x: (typeof choQuyet)[number]) => {
    const ten = tenEm(x.sid);
    return <>
      {x.luat !== 'phai' && x.luat !== 'phai-khac' && <button type="button" className="btn h-9 max-sm:h-11" disabled={dangGn === x.sid} aria-label={`${t('Chỉ ghi nhận')} · ${ten}`} onClick={() => void chiGhiNhan(x.sid)}>{t('Chỉ ghi nhận')}</button>}
      <button type="button" className="btn btn-primary h-9 max-sm:h-11" aria-label={`${t('Xử lý')} · ${ten}`} onClick={() => mo({ loai: 'xu-ly', studentId: x.sid, tick: [...x.cho, ...(x.luat === 'phai' || x.luat === 'phai-khac' ? x.ghi : [])].map((v) => v.id) })}>{t('Xử lý')}</button>
    </>;
  };

  /* ---------------- Lịch sử của em — bảng 4 cột Ngày · Vi phạm · Kết quả · Trao đổi với PH (v42 a8) ---------------- */
  const gopTen = (ds: readonly string[]) => [...ds.map(dichDu).reduce((m, x) => m.set(x, (m.get(x) ?? 0) + 1), new Map<string, number>())].map(([k, n]) => (n > 1 ? `${k} ×${n}` : k)).join(', ');
  const NUT_LS = 'appearance-none border-0 bg-transparent p-0 text-left text-[13px] font-medium text-[color:var(--text)] hover:text-[color:var(--accent)] max-sm:min-h-11';
  const ketQuaVp = (x: VpDongTg): ReactNode => x.rutLuc ? <><span className="text-dim">{t('Đã rút · GV không phản hồi')} · {ngayNgan(x.rutLuc)}</span>{x.coTheKhoiPhuc && <NutKhoiPhucRut id={x.id} ten={x.viPham} onXong={lamMoi} />}</>
    : x.chiNhac ? <span className="text-dim">{t('Chỉ nhắc nhở')}</span>
    : x.khongXuLy ? <span className="text-dim" title={`${ngayNgan(x.khongXuLy.luc)} · «${x.khongXuLy.lyDo}»`}>{t('Không xử lý')}</span>
    /* N308 (chủ SP 21/12): bỏ "○"; chỉ NGÀY hạn tô màu theo mức. */
    : x.trangThai === 'moi' ? <span className="font-semibold">{t('Chờ xử lý')}{x.han ? <> · {t('hạn')} <span className={LOP_MUC_HAN[mucHan(x.han, homNay)]}><DauHan muc={mucHan(x.han, homNay)} />{ngayNgan(x.han)}</span></> : null}</span>
    : <span><span className="text-ok">✓ {t('Đã ghi nhận')}</span>{[x.xemBoi, x.xemLuc ? ngayNgan(x.xemLuc).slice(0, 5) : null].filter(Boolean).map((s) => ` · ${s}`).join('')}</span>;
  const dongLs = (rows: DongThoiGianYt[], vpm: Map<number, VpDong>): DongLs31[] => rows.filter((x) => laDongLs(x)).map((x): DongLs31 => {
    if (x.loai === 'vi-pham') {
      const ten = [dichDu(x.nhom || x.viPham), x.mon].filter(Boolean).join(' · ');
      return { key: `v${x.id}`, ngay: x.ngay, baoPh: x.nhacPh?.trangThai === 'xong' && x.nhacPh.ngay ? { ngay: x.nhacPh.ngay } : null, cu: x.trongChuoi === false ? x.lopCu ?? '' : undefined,
        viPham: <button type="button" className={NUT_LS} aria-expanded={vpMo?.id === x.id} onClick={(e) => moVp(x, e.currentTarget, x)}>{ten}</button>,
        daXuLy: ketQuaVp(x) };
    }
    const b = x.baoPh;
    return { key: `x${x.id}`, ngay: x.ngay, cu: x.trongChuoi === false ? rows.flatMap((y) => (y.loai === 'vi-pham' && x.viPhamIds.includes(y.id) && y.lopCu ? [y.lopCu] : []))[0] ?? '' : undefined,
      viPham: <button type="button" className={NUT_LS} title={t('Xem lần xử lý')} onClick={() => xemXl(x.id)}>{gopTen(x.viPhamIds.length ? vpCua(x.viPhamIds, undefined, vpm).map((v) => v.nhom || v.ten) : x.tenViPham) || t('{n} vi phạm', { n: x.soViPham })}</button>,
      /* N423 (chủ SP 24/12): bậc là badge bấm mở lần xử lý (tuyến, N238), không lặp ngày của cột Ngày; đã thu hồi: `DaThuHoi` (N313 ②). */
      bac: x.status === 'thu_hoi' ? null : tenBac(x.nhan), moBac: () => xemXl(x.id),
      daXuLy: x.status === 'thu_hoi' ? <DaThuHoi onMo={() => xemXl(x.id)} khoiPhuc={x.coTheKhoiPhuc && <NutKhoiPhucLan nhan={tenBac(x.nhan)} busy={dangKp} onClick={() => void khoiPhuc(x)} />} />
        : <>{!!x.soTep && <span className="text-dim">{t('{soTep} tệp', { soTep: x.soTep })}</span>}{x.ketQuaHop && <KetQuaHopDong kq={x.ketQuaHop} />}</>,
      baoPh: b?.trangThai === 'xong' && b.ngay ? { ngay: b.ngay } : b?.trangThai === 'mo' ? t('chưa báo') : null };
  }).sort((a, b) => b.ngay.localeCompare(a.ngay));
  /* v42 ma1: ở 375 nút "Lịch sử" nằm CUỐI thẻ em (dưới nút) — ≥ 640 vẫn dưới tên (`hvEm`). */
  const khungLs = (sid: number, khoa = sid) => {
    const soLs = thieuLs(sid) ? soLsEm(sid) : lsDaNap(sid).length;
    return <>
      {soLs > 0 && <div className="hidden px-3 pb-3 max-sm:block"><NutLichSuGap gon so={soLs} mo={moLs.has(khoa)} nhan={tenEm(sid)} onClick={() => batLs(khoa)} /></div>}
      {moLs.has(khoa) && (
        <KhungLsEm>
          {thieuLs(sid) ? <LsTai sid={sid} ve={(rows) => <BangLs31 dong={dongLs(rows, vpTu(rows))} />} /> : <BangLs31 dong={dongLs(lsDaNap(sid), tra.vp)} />}
        </KhungLsEm>
      )}
    </>;
  };
  /* "Các HV khác": lần gần nhất · kết quả (dữ liệu đã nạp). */
  const ganNhat = (sid: number): { gan: ReactNode; kq: ReactNode } | null => {
    const x = lsDaNap(sid).sort((a, b) => b.ngay.localeCompare(a.ngay))[0];
    if (!x) return null;
    if (x.loai === 'vi-pham') return { gan: `${ngayNgan(x.ngay).slice(0, 5)} · ${x.chiNhac ? `${t('Nhắc nhở')}: ` : ''}${dichDu(x.nhom || x.viPham)}`, kq: ketQuaVp(x) };
    return { gan: [ngayNgan(x.ngay).slice(0, 5), gopTen(x.viPhamIds.length ? vpCua(x.viPhamIds).map((v) => v.nhom || v.ten) : x.tenViPham)].filter(Boolean).join(' · '),
      kq: x.status === 'thu_hoi' ? <DaThuHoi onMo={() => xemXl(x.id)} khoiPhuc={x.coTheKhoiPhuc && <NutKhoiPhucLan nhan={tenBac(x.nhan)} busy={dangKp} onClick={() => void khoiPhuc(x)} />} /> : `${tenBac(x.nhan)} · ${ngayNgan(x.ngay).slice(0, 5)}` };
  };

  /* ---------------- Nhóm tab Vi phạm ---------------- */
  const timChu = tim.trim().toLocaleLowerCase('vi');
  const cuaToiVp = emCua(dongVp), cuaToiTh = emCua(dongTh);
  const hien = (sid: number, cuaToi: ReadonlySet<number>) => (!timChu || tenEm(sid).toLocaleLowerCase('vi').includes(timChu)) && (locEm === 'tat-ca' || cuaToi.has(sid));
  const hienVp = (sid: number) => hien(sid, cuaToiVp);
  /* Bước đang ở người xem (nhãn "Bạn" ở chuỗi chấm) → nhóm đầu "Chờ bạn …" (v42 a3, PTA chốt 16/12). */
  const cuaBan = (r: DongV) => !!r.tom?.dangO?.laToi;
  /* Bước của bạn trước, rồi hạn gần trước (không hạn xuống cuối), rồi mới nhất trước — cả khối trong dòng lẫn dòng trong nhóm. */
  const truoc = (a: DongV, b: DongV) => Number(cuaBan(b)) - Number(cuaBan(a)) || soHanGio(hanK(a).han, hanK(a).gio, hanK(b).han, hanK(b).gio) || Number(!a.xl) - Number(!b.xl) || b.moc.localeCompare(a.moc);
  kDang.sort(truoc);
  const dangTheoEm = (ds: DongV[]) => { const m = new Map<number, DongV[]>(); for (const r of ds) m.set(r.sid, [...(m.get(r.sid) ?? []), r]); return [...m].filter(([sid]) => hienVp(sid)); };
  const emBan = new Set(kDang.filter(cuaBan).map((r) => r.sid));
  const nhomBan = dangTheoEm(kDang.filter((r) => emBan.has(r.sid)));
  const nhomDang = dangTheoEm(kDang.filter((r) => !emBan.has(r.sid)));
  const choHien = d.canManage ? choQuyet.filter((x) => hienVp(x.sid)) : [];
  const emCho = new Set(choHien.map((x) => x.sid));   // HV có cả dòng chờ quyết lẫn dòng đang chờ: mã dòng + Lịch sử riêng (khoá âm)
  const daCo = new Set([...emBan, ...choQuyet.map((x) => x.sid), ...kDang.map((r) => r.sid)]);
  const khac = d.emLop.filter((e) => !daCo.has(e.studentId) && hienVp(e.studentId));
  const tieuBan = kDang.filter(cuaBan).every((r) => r.tom?.dangO?.viec?.loai === 'bao_ph') ? t('Chờ bạn trao đổi với PH') : t('Chờ bạn');
  const veDang = ([sid, ds]: [number, DongV[]]) => {
    const khoa = emCho.has(sid) ? -sid : sid;
    return (
      <DongDang key={sid} id={khoa < 0 ? `yt-em-dang-${sid}` : `yt-em-${sid}`} ten={tenEm(sid)} hv={hvEm(sid, khoa)} homNay={homNay} mo={moHv === sid} cuoi={khungLs(sid, khoa)}
        khoi={ds.map((r) => ({ key: r.key, han: hanK(r).han, gio: hanK(r).gio, cuoi: r.cuoi, buoc: r.tom ? <BuocGon tom={r.tom} /> : null, onMo: r.xl ? () => xemXl(r.xl!) : null,
          vp: <OVanDe nhom={r.nhom} dangMo={vpMo?.id ?? null} onMo={moVp} phu={r.phu ? <span className="text-[13px] text-dim">{r.phu}</span> : undefined} /> }))} />
    );
  };
  /* Số trên tab con = số HV đang chờ (cả lớp, mọi người xem thấy cùng số); màu theo hạn gần nhất. */
  const soHv = (ds: readonly number[], han: HanGio[]) => { const so = new Set(ds).size, badge = badgeCho(so, han, homNay); return badge ? { badge } : { so: so || null }; };
  const soVp = soHv([...choQuyet.map((x) => x.sid), ...kDang.map((r) => r.sid)], [...choQuyet, ...kDang.map(hanK)]);
  const lopRongVp = !choQuyet.length && !kDang.length && d.emLop.every((e) => soLsEm(e.studentId) === 0);

  /* ---------------- Nhóm tab Tình hình học tập ---------------- */
  const laCuaToiTh = (x: TinhHinhView) => x.trangThai === 'mo' && (khoaToi.has(`yt_hoi_tinh_hinh:${x.id}`) || (!!x.baoPh && x.baoPh.trangThai === 'mo' && khoaToi.has(`bao-ph:${x.baoPh.id}`)));
  const sosRows = coord.data?.rows ?? [];
  const tomSos = (r: CoordTurn) => coord.data?.chuoiTuyen?.[r.attemptId] ?? null;
  const rutTh = (x: TinhHinhView) => { const moi = () => { lamMoiYThucCua({ classId }); lamMoi(); };
    void api.post(`/tinh-hinh/${x.id}/rut`, {}).then(() => { toast.hoanTac(t('Đã rút'), () => void api.post(`/tinh-hinh/${x.id}/rut/hoan-tac`, {}).then(moi, (e) => toast.push('error', e.message)), { key: `rut-th-${x.id}` }); moi(); }, (e) => toast.push('error', e.message)); };
  const tenLink = (sid: number, ten: string, sub?: string) => khongMo.has(sid) ? <span>{ten}</span>
    : <Link className="text-[color:var(--text)] no-underline hover:text-[color:var(--accent)] hover:underline max-sm:inline-flex max-sm:min-h-11 max-sm:items-center" to={`/hoc-vien/${sid}?tab=y-thuc${sub ? `&sub=${sub}` : ''}`}>{ten}</Link>;
  const LINK_NHO = 'link min-h-[30px] appearance-none border-0 bg-transparent p-0 text-left text-[13px] font-semibold max-sm:min-h-[44px]';
  const phaiTh = (x: TinhHinhView): ReactNode => {
    const hoi = x.chieu === 'tvv_gvcn';
    if (x.trangThai === 'mo') {
      if (laCuaToiTh(x)) {
        const lam = moRieng({ loai: 'tinh_hinh', id: x.id, han: x.han });
        return <>{x.han && <span className="text-dim">{t('hạn')} <HanO han={x.han} gio={x.gio} homNay={homNay} /></span>}
          {lam && <button type="button" className="btn btn-primary h-9 justify-center max-sm:h-11" onClick={lam}>{x.coTheTraLoi ? t('Ghi kết quả') : t('Ghi kết quả báo PH')}</button>}</>;
      }
      const ai = hoi ? d.gvcn : x.baoPh?.tvv ?? emLop.get(x.studentId)?.tvv ?? null;
      return <>
        <span className="text-faint">○ {hoi ? t('Chờ GVCN') : t('Chờ TVV')}{ai && <> <b className="font-semibold text-dim">{ai}</b></>}</span>
        {x.han && <span className="text-dim">{t('hạn')} <HanO han={x.han} gio={x.gio} homNay={homNay} /></span>}
        {x.coTheSua && <span className="flex gap-4">
          <button type="button" className={LINK_NHO} onClick={(e) => setHop({ che: { loai: 'sua', x }, neo: { current: e.currentTarget } })}>{t('Sửa')}</button>
          <button type="button" className={LINK_NHO} onClick={() => rutTh(x)}>{t('Rút')}</button>
        </span>}
      </>;
    }
    if (x.trangThai === 'rut') return <span className="text-dim">{t('Đã rút')}</span>;
    if (x.trangThai === 'bo') return <span className="text-dim">{t('TVV bỏ việc')}</span>;
    const l = x.baoPh?.lan;
    if (!hoi && l) return <><span className="text-sm font-semibold text-ok">✓ {l.ketQua === 'da_bao' ? t('Đã báo PH · {ngay}', { ngay: ngayNgan(l.ngay).slice(0, 5) }) : t('Chưa liên hệ được · {ngay}', { ngay: ngayNgan(l.ngay).slice(0, 5) })}</span>
      {l.noiDung && <span className="whitespace-pre-line break-words text-[color:var(--text)]">{l.noiDung}</span>}</>;
    if (hoi && x.traLoi) return <><span className="text-sm font-semibold text-ok">✓ {t('Đã trả lời · {ngay}', { ngay: ngayNgan(x.traLoiLuc).slice(0, 5) })}</span>
      <span className="whitespace-pre-line break-words text-dim">{x.traLoi}</span></>;
    return <span className="text-dim">{t('Xong')}</span>;
  };
  const veTh = (x: TinhHinhView) => (
    <DongLuot key={`th${x.id}`} ten={tenLink(x.studentId, tenEm(x.studentId))}
      giua={<><ChipLuot hoi={x.chieu === 'tvv_gvcn'} /><span className="text-[14px] text-[color:var(--text)]"><NoiDungTinhHinh chu={x.noiDung} /></span>
        <span className="text-xs text-faint">{[x.nguoiGui, ngayNgan(x.taoLuc).slice(0, 5)].filter(Boolean).join(' · ')}</span></>}
      phai={phaiTh(x)} />
  );
  const veSos = (r: CoordTurn) => {
    const tom = tomSos(r);
    const chip = !thuong && r.sosLevel !== null ? <ChipSos muc={r.sosLevel} kyNang={r.kyNangNgan} hienKyNang={false} dot={`MT${r.attemptNo}`} ten={r.studentName} tinh /> : <span className="text-xs font-semibold text-dim">{r.nhanDot ?? `MT${r.attemptNo}`}{r.ketQua ? ` · ${r.ketQua.chinh}` : ''}</span>;
    return tom ? <DongSos key={`sos${r.attemptId}`} ten={tenLink(r.studentId, r.studentName, 'phoi-hop')} chip={chip} tom={tom} />
      : <DongLuot key={`sos${r.attemptId}`} ten={tenLink(r.studentId, r.studentName, 'phoi-hop')} giua={<>{chip}<span className="text-[13px] text-dim">{t('{label} việc xong', { label: r.summary.label })}</span></>} phai={null} />;
  };
  const hienTh = (sid: number) => hien(sid, cuaToiTh);
  const thMo = d.tinhHinh.filter((x) => hienTh(x.studentId));
  const sosCuaToi = (r: CoordTurn) => !!tomSos(r)?.dangO?.laToi && !tomSos(r)?.ketThuc;
  const thToi = thMo.filter(laCuaToiTh), sosToi = sosRows.filter((r) => hienTh(r.studentId) && sosCuaToi(r));
  const thKhac = thMo.filter((x) => !laCuaToiTh(x));
  const sosKhac = sosRows.filter((r) => hienTh(r.studentId) && !sosCuaToi(r));
  const sosXong = (r: CoordTurn) => !!tomSos(r)?.ketThuc || r.summary.complete;
  /* Thứ tự "Các lượt khác" (v42 b1): lượt đang mở → SOS đang đi → lượt đã khép → SOS đã xong. */
  const dsKhac: ReactNode[] = [...thKhac.filter((x) => x.trangThai === 'mo').map(veTh), ...sosKhac.filter((r) => !sosXong(r)).map(veSos),
    ...thKhac.filter((x) => x.trangThai !== 'mo').map(veTh), ...sosKhac.filter(sosXong).map(veSos)];
  const tieuToi = sosToi.length ? t('Chờ bạn') : thToi.every((x) => !x.coTheTraLoi) ? t('Chờ bạn báo PH') : t('Chờ bạn trả lời');
  const coLuot = new Set([...d.tinhHinh.map((x) => x.studentId), ...sosRows.map((r) => r.studentId)]);
  const chuaCoLuot = d.emLop.filter((e) => !coLuot.has(e.studentId) && hienTh(e.studentId));
  const thDangMo = d.tinhHinh.filter((x) => x.trangThai === 'mo');
  const soThMo = soHv([...thDangMo.map((x) => x.studentId), ...d.sosMo.map((x) => x.hv)], toms.filter((x) => x.loai !== 'vi_pham').map((x) => x.dangO));
  const lopRongTh = !d.tinhHinh.length && coord.data !== null && !sosRows.length;

  /* ---------------- Thanh: lọc (chỉ khi người xem có việc ở tab — U5) · Tìm HV · nút theo vai ---------------- */
  const cuaToiTab = phan === 'vi-pham' ? cuaToiVp : cuaToiTh;
  const lopRong = phan === 'vi-pham' ? lopRongVp : lopRongTh;
  const nutGhi = d.canRecord && <button type="button" className="btn btn-primary h-9 max-sm:order-first max-sm:h-11 max-sm:flex-1" onClick={() => mo({ loai: 'ghi', studentId: 0 })}>{t('+ Vi phạm')}</button>;
  const datLai = () => { setLocEm('tat-ca'); setTim(''); };
  const rongLoc = (
    <div className="p-4">
      <Empty title={locEm === 'cua-toi' && !timChu ? t('Không có việc Ý thức nào của bạn ở lớp này') : t('Không HV nào khớp')}
        action={<button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" onClick={datLai}>{t('Xem tất cả {n} HV', { n: d.emLop.length })}</button>} />
    </div>
  );
  const CAU_RONG = 'm-0 mb-4 mt-1 rounded-khung border px-4 py-3.5 text-sm text-dim';

  return (
    /* PTA rà #3047: Ý thức dd/mm/yy như Công việc — cả Tuyến bung trong dòng (`useNgayHan`). */
    <HanNgan.Provider value>
    <MoViecBuoc.Provider value={moRieng}>
    <section className="[container-type:inline-size]">
      <h2 className="sr-only">{t('Ý thức')}</h2>
      <TabNho value={phan} onChange={setPhan}
        muc={[{ key: 'vi-pham', nhan: t('Vi phạm'), ...soVp }, { key: 'tinh-hinh', nhan: t('Tình hình học tập'), ...soThMo }]} />
      <div className="flex flex-wrap items-center gap-2.5 py-3">
        {cuaToiTab.size > 0 && (
          <ChipLoc ariaLabel={t('Lọc học viên')} value={locEm} onChange={setLocEm}
            muc={[{ key: 'tat-ca', nhan: t('Tất cả'), so: d.emLop.length }, { key: 'cua-toi', nhan: t('Việc của tôi'), so: cuaToiTab.size }]} />
        )}
        {d.emLop.length > 0 && !lopRong && <input type="search" className="field h-9 w-[200px] py-1 max-sm:h-11 max-sm:w-full" aria-label={t('Tìm HV')} placeholder={t('Tìm HV')} autoComplete="off" value={tim} onChange={(e) => setTim(e.target.value)} />}
        <span className="ml-auto flex flex-wrap items-center gap-2 max-sm:order-first max-sm:ml-0 max-sm:w-full">
          {phan === 'tinh-hinh' ? (
            <>
              {/* TINH-HINH: GV / QL báo tình hình cho TVV; TVV hỏi GVCN. */}
              {d.coTheBao && <button ref={neoBao} type="button" className="btn btn-primary h-9 max-sm:h-11 max-sm:flex-1"
                onClick={() => setHop({ neo: neoBao, che: { loai: 'bao', em: [], chonThem: d.emLop.map((e) => ({ id: e.studentId, ten: e.ten, tvv: e.tvv })) } })}>{t('Báo tình hình')}</button>}
              {d.coTheHoi && !d.coTheBao && <button ref={neoHoi} type="button" className="btn btn-primary h-9 max-sm:h-11 max-sm:flex-1"
                onClick={() => setHop({ neo: neoHoi, che: { loai: 'hoi', em: null, ds: d.emLop.map((e) => ({ id: e.studentId, ten: e.ten })), gvcn: d.gvcn } })}>{t('Hỏi tình hình')}</button>}
            </>
          ) : (
            <>
              {chonN.bat && <span className="text-[13px] font-semibold text-[color:var(--accent)]">✓ {t('Chọn nhiều')}</span>}
              {nutGhi}
              {/* ⋯ Xác nhận / sửa cấp bậc · Chọn nhiều — menu neo ngay dưới nút (N250). */}
              {d.canManage && (
                <MenuDong lopNut="btn h-9 min-w-[36px] max-sm:h-11 max-sm:min-w-[44px]" muc={[
                  { key: 'cap-bac', nhan: t('Xác nhận / sửa cấp bậc'), onChon: () => setLoMo({ ids: null }) },
                  { key: 'chon-nhieu', nhan: chonN.bat ? t('Tắt chọn nhiều') : t('Chọn nhiều'), onChon: chonN.batTat },
                ]} />
              )}
            </>
          )}
        </span>
      </div>

      {!d.emLop.length ? (
        <div className="p-4"><Empty title={t('Lớp chưa có học viên')} /></div>
      ) : phan === 'tinh-hinh' ? (
        coord.error ? <LoiTaiNho chu={t('Không tải được lượt SOS.')} onRetry={coord.reload} className="px-4 py-3" />
        : !coord.data ? <Skeleton rows={3} />
        : lopRongTh ? <p className={CAU_RONG} style={{ borderColor: 'var(--line)', background: 'var(--surface)' }}>{t('Lớp chưa có lượt Báo / Hỏi tình hình hay SOS nào.')}</p>
        : !thToi.length && !sosToi.length && !dsKhac.length ? rongLoc
        : (
          <div className="pb-4">
            {(thToi.length > 0 || sosToi.length > 0) && <NhomLop tieu={tieuToi} dem={t('{n} lượt', { n: thToi.length + sosToi.length })}>{thToi.map(veTh)}{sosToi.map(veSos)}</NhomLop>}
            {dsKhac.length > 0 && <NhomLop tieu={thToi.length || sosToi.length ? t('Các lượt khác') : t('Các lượt')} dem={t('{n} lượt', { n: dsKhac.length })}>{dsKhac}</NhomLop>}
            {chuaCoLuot.length > 0 && <p className="m-0 mt-3 px-0.5 text-[13px] text-dim"><span className="text-faint">{t('Chưa có lượt:')}</span> {chuaCoLuot.map((e) => e.ten).join(', ')}</p>}
          </div>
        )
      ) : lopRongVp ? (
        <p className={CAU_RONG} style={{ borderColor: 'var(--line)', background: 'var(--surface)' }}>{t('Lớp chưa có vi phạm nào.')}</p>
      ) : !nhomBan.length && !choHien.length && !nhomDang.length && !khac.length ? rongLoc : (
        <div className="pb-4">
          {nhomBan.length > 0 && <NhomLop tieu={tieuBan} dem={t('{n} HV', { n: nhomBan.length })} dauCot={<DauCotDang />}>{nhomBan.map(veDang)}</NhomLop>}
          {choHien.length > 0 && (
            <NhomLop tieu={t('Chờ xử lý')} dem={t('{n} HV', { n: choHien.length })} dauCot={<DauCotCho lam={d.canManage} />}>
              {choHien.map((x) => (
                <DongCho key={x.sid} id={`yt-em-${x.sid}`} ten={tenEm(x.sid)} hv={hvEm(x.sid)} cho={x.cho} ghi={x.ghi} luat={x.luat} han={x.han} homNay={homNay}
                  phu={x.em?.tuChoi ? <span className="mt-1 text-[13px] text-late">{t('Head từ chối')} {tenBac(x.em.tuChoi.nhan)}</span> : undefined}
                  lam={d.canManage} nut={nutCho(x)} mo={moHv === x.sid} onMo={moDongCho(x.sid)} dangMoVp={vpMo?.id ?? null} onMoVp={moVp} cuoi={khungLs(x.sid)} />
              ))}
            </NhomLop>
          )}
          {nhomDang.length > 0 && <NhomLop tieu={t('Vi phạm đang chờ')} dem={t('{n} HV', { n: nhomDang.length })} dauCot={<DauCotDang />}>{nhomDang.map(veDang)}</NhomLop>}
          {khac.length > 0 && (
            <NhomLop tieu={nhomBan.length || choHien.length || nhomDang.length ? t('Các HV khác') : t('Các HV')} dem={t('{n} HV', { n: khac.length })}>
              {khac.map((e) => { const g = ganNhat(e.studentId); return (
                <DongKhac key={e.studentId} id={`yt-em-${e.studentId}`} hv={hvEm(e.studentId)} gan={g?.gan ?? (soLsEm(e.studentId) ? '' : null)} kq={g?.kq} mo={moHv === e.studentId} cuoi={khungLs(e.studentId)} />
              ); })}
            </NhomLop>
          )}
        </div>
      )}

      <ThanhChonNhieu chon={chonN}
        viec={[{ key: 'cap-bac', nhan: t('Xác nhận cấp bậc · {n}', { n: soCapBac }), chinh: true, tat: !soCapBac }]}
        onViec={() => setLoMo({ ids: [...chonN.chon] })} />
      {vpMo && (
        <HopNeo neo={vpMo.neo} nhan={t('Chi tiết vi phạm')} onNgoai={() => setVpMo(null)}>
          {(() => {
            /* v31 a2b: đầu hộp — vi phạm · môn, ngày · người ghi, ✕ (Esc / bấm ngoài cũng đóng). */
            const v = tra.vp.get(vpMo.id);
            return (
              <div className="flex items-start gap-2">
                <span className="grid min-w-0 gap-0.5">
                  <b className="text-sm font-bold text-[color:var(--text)]">{v?.ten ?? ''}</b>
                  <span className="text-xs text-dim">{[v?.ngay ? ngayNgan(v.ngay) : null, v?.nguoiGhi].filter(Boolean).join(' · ')}</span>
                </span>
                <button type="button" className="btn btn-sm ml-auto h-8 w-8 shrink-0 justify-center p-0 max-sm:h-11 max-sm:w-11" aria-label={t('Đóng')} onClick={() => setVpMo(null)}>✕</button>
              </div>
            );
          })()}
          <ChiTietViPham violationId={vpMo.id} onSua={(vv) => { setVpMo(null); mo({ loai: 'sua', v: vv, studentName: tra.vp.get(vpMo.id)?.ten ?? '' }); }}
            onDaXoa={() => { setVpMo(null); lamMoi(); }} onMoXuLy={(id) => { setVpMo(null); xemXl(id); }}
            onXuLy={(() => {
              const x = vpMo.dong ?? d.dongThoiGian.find((y) => y.loai === 'vi-pham' && y.id === vpMo.id);
              return d.canManage && x && conXuLyDuoc([x], vpMo.id) ? () => { setVpMo(null); mo({ loai: 'xu-ly', studentId: x.studentId, tick: [x.id] }); } : undefined;
            })()} />
        </HopNeo>
      )}
      {loMo && (
        <KhaiBacLoPanel classId={classId} lop={d.classCode} studentIds={loMo.ids}
          onClose={() => setLoMo(null)} onDone={lamMoi} />
      )}
      {baoPh && (
        /* Trao đổi với PH tại chỗ (TVV / QL ghi; GVCN sửa hạn) — cùng panel với Công việc. */
        <PanelBaoPhTvv key={baoPh.viecId}
          it={{ viecId: baoPh.viecId, studentId: baoPh.studentId, studentName: baoPh.ten, due: baoPh.han, classCode: d.classCode } as WorkItem}
          onDong={() => setBaoPh(null)} onDaLam={() => { lamMoi(); viecLop.reload(); }} onTiep={null} />
      )}
      {viecMo && <QuayLaiPanel.Provider value={truocLop ? { nhan: tenBoEm(truocLop), khoa: truocLop.key, onClick: () => { setViecMo(truocLop); setTruocLop(null); } } : null}>
        <PanelViec key={viecMo.key} it={viecMo} onDong={() => { setViecMo(null); setTruocLop(null); }} onDaLam={() => { viecLop.reload(); lamMoi(); }} onTiep={null} /></QuayLaiPanel.Provider>}
      {hop && <HopTinhHinh neo={hop.neo} che={hop.che} homNay={homNay} onDong={() => setHop(null)} onXong={() => { lamMoi(); viecLop.reload(); }} />}
      {duyet && <PanelDuyetXuLy {...duyet} onDong={() => setDuyet(null)} onXong={(chu) => { if (chu) toast.push('ok', dich(chu)); setDuyet(null); lamMoiYThucCua({ classId }); lamMoi(); }} />}
      {panels}
    </section>
    </MoViecBuoc.Provider>
    </HanNgan.Provider>
  );
}

type VpDongTg = Extract<DongThoiGianYt, { loai: 'vi-pham' }>;


type XuLyDong = Extract<DongThoiGianYt, { loai: 'xu-ly' }>;
/** Vi phạm trên dòng — từ dòng thời gian đã nạp (bảng lớp hoặc hồ sơ em), không thêm request. */
const vpTu = (rows: readonly DongThoiGianYt[]) => {
  const m = new Map<number, VpDong>();
  for (const x of rows) if (x.loai === 'vi-pham') m.set(x.id, { id: x.id, ngay: x.ngay, ten: x.viPham, skill: x.skill ?? null, skills: x.skills, nhom: x.nhom, nguoiGhi: x.nguoiGhi, moTa: x.moTa ?? '', nhanTrangThai: x.nhanTrangThai });
  return m;
};

/** Lịch sử em khi bảng lớp bị cắt 150 dòng: đọc `/students/:id/y-thuc` (đường có sẵn) CHỈ khi mở. */
function LsTai({ sid, ve }: { sid: number; ve: (rows: DongThoiGianYt[]) => ReactNode }) {
  /* Cùng URL đầu hồ sơ HV (xem hết, `trongChuoi` + `lopCu`) — mở hồ sơ sau đó không gọi lại. */
  const { data, error, reload } = useApi<YThucHocVien>(duongYThucHv(sid), [sid]);
  if (error) return <LoiTaiNho chu={t('Không tải được lịch sử.')} onRetry={reload} className="px-4 py-3" />;
  if (!data) return <div className="px-4 py-3"><Skeleton rows={3} /></div>;
  return <>{ve(data.dongThoiGian.filter(laDongLs))}</>;
}

/** Cuộn tới hàng — không trượt khi người dùng tắt chuyển động. */
const cuonToi = (el: Element | null | undefined) =>
  el?.scrollIntoView({ block: 'start', behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });

/** Hộp thang của một em (chip bậc): đọc `/students/:id/y-thuc` CHỈ khi mở. */
function ThangEm({ sid, ten, homNay, onKhai, onLichSu }: { sid: number; ten: string; homNay: string; onKhai: () => void; onLichSu: () => void }) {
  const { data: hv, error, reload } = useApi<YThucHocVien>(duongYThucHv(sid), [sid]);   // ㉖b: cùng URL hồ sơ HV
  return (
    <>
      {/* NHẸ HƠN PR-6 (v23 ⑧ Y2): hộp thang = thanh bước 7 ô + các lần xử lý (gập khi > 3). */}
      {error ? <LoiTaiNho chu={error.message} onRetry={reload} className="px-0 py-1" /> : !hv ? <Skeleton rows={2} /> : <ThangYThuc d={hv} homNay={homNay} phu={ten} lanXuLy khung={false} />}
      <span className="flex items-center justify-between gap-3">
        <button type="button" className="link min-h-[30px] appearance-none border-0 bg-transparent p-0 text-[13px] font-semibold max-sm:min-h-[44px]" onClick={onLichSu}>{t('Lịch sử của HV ›')}</button>
        {/* Giao diện đi cùng quyền máy chủ: khai / sửa bậc theo quyền GỐC (`coTheKhai` / `canSuaKhai`), không theo `canManage` (gồm người giữ việc — RC03 a). */}
        {(hv?.coTheKhai || hv?.canSuaKhai) && <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" onClick={onKhai}>{t('Xác nhận / sửa cấp bậc')}</button>}
      </span>
    </>
  );
}

/**
 * K4: QL Duyệt / Từ chối đề xuất hoặc xin thu hồi NGAY tab lớp — cùng panel duyệt của Hộp duyệt (`PanelDuyet`); thẻ lấy từ lần xử lý
 * (`GET /y-thuc/xu-ly/:id` — `the` = đề xuất, `thuHoi` = xin thu hồi). Máy chủ kiểm quyền duyệt.
 */
function PanelDuyetXuLy({ id, thuHoi, moSan, onDong, onXong }: { id: number; thuHoi: boolean; moSan: 'duyet' | 'tu-choi'; onDong: () => void; onXong: (chu?: string) => void }) {
  const { data, error } = useApi<XuLyView>(`/y-thuc/xu-ly/${id}`, [id]);
  const toast = useToast();
  const yc = thuHoi ? data?.thuHoi : data?.the;
  useEffect(() => {
    if (error) { toast.push('error', error.message); onDong(); }
    else if (data && (!yc || yc.trangThai !== 'cho')) { toast.push('info', t('Yêu cầu này đã được xử lý.')); onXong(); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [error, data]);
  if (!yc || yc.trangThai !== 'cho') return null;
  return <PanelDuyet yc={yc} moSan={moSan} onDong={onDong} onXong={(_id, chu) => onXong(chu)} />;
}
