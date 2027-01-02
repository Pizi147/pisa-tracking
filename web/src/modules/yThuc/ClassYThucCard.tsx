import { useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import { lazyHop } from '../../ui/lazyHop.tsx';
import { ChuDich } from '../../ui/ChuDich.tsx';
import { Link, useSearchParams } from 'react-router-dom';
import { useApi } from '../../lib/useApi.ts';
import { api } from '../../lib/api.ts';
import { Empty, ErrorState, LoiTaiNho, Skeleton } from '../../ui/ui.tsx';
import { useToast } from '../../ui/Toast.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { conXuLyDuoc, dauCuaSoLuat3, dongTab, laDongLs, laViecChamCheo, laViecTinhHinhLop, laViecYThucLop, ngayNgan, soHanGio, tangCuaDong } from '@shared/domain/index.ts';
import { boDau } from '@shared/huongDan/kieu.ts';
import { usePanelYThuc } from './panelYThuc.tsx';
import { ChiTietViPham } from './ChiTietViPham.tsx';
import type { CoordTurn } from './kieuPhoiHop.ts';
import { ThangYThuc } from './ThangYThuc.tsx';
import { ChipLoc } from './khoiYThuc.tsx';
import { HopNeo } from '../../ui/HopNeo.tsx';
import { NutLichSuGap } from '../../ui/LichSuThayDoi.tsx';
import { ChipSos } from '../../ui/ChipSos.tsx';
import { NutThangBac } from './BangLan.tsx';
import { BangSosLop, chiaSos, type MoTuyen } from './BangSosLop.tsx';
import { TuyenTaiHs } from './DongTuyenHs.tsx';
import { MoCaseTaiCho } from '../congViec/KhoiCasePa.tsx';
import { NganCase } from '../students/NganCaseLuoi.tsx';
import type { Hang } from '../classes/BangHoSoLop.tsx';
import { type HanGio } from './DongYt31.tsx';
import { ChipLuot, DongLuot, DongSos, HanO, NhomLop } from './NhomYThucLop.tsx';
import { DauCan, DauCho, DongCan, DongDangCho, DsLichSu, LichSuLop, NutCan, NutDongLs, TangVp, bamDong, cauPhai, tenBac, useChiGhiNhan, viPhamTheoId, type EmLs, type LuatCho, type VpDongTg, type XuLyDong } from './TangViPham.tsx';
import { MuiChev, MuiTenMo } from '../../ui/HangNhom.tsx';
import { useSession } from '../../lib/session.tsx';
import { useViecLop } from '../classes/ThanhViecLop.tsx';
import { PanelViec } from '../congViec/PanelViecLuoi.tsx';
import { khopBuoc, moCaDong } from '../congViec/lamTaiCho.ts';
import { viecCuaBuoc } from './viecCuaBuoc.ts';
import { MoViecBuoc } from './KhoiTuyen.tsx';
import { HopTinhHinh, NoiDungTinhHinh, type CheDoHop } from './TinhHinh.tsx';
import { duongYThucHv, lamMoiYThucCua, type BangLo, type BangYThucLop, type BaoPhLan, type DongEm, type DongThoiGianYt, type TinhHinhView, type TomTuyen, type XuLyView, type YThucHocVien } from './kieu.ts';
import { OChon, ThanhChonNhieu, useChonNhieu } from '../students/chonNhieuHocVien.tsx';
import type { WorkItem } from '../worklist/WorkList.tsx';
import { dich, t } from '@shared/i18n/index.ts';
import { HanNgan } from '../../ui/hanNgan.ts';
import { moBuocChung, type EmTuyen } from './moBuocChung.ts';
import { useKhoiPhucLan } from './khoiPhucLan.ts';
import { KhungPanel, QuayLaiPanel } from '../../ui/KhungPanel.tsx';
import { tenBoEm } from '../congViec/DanhSachViec.tsx';
import { BacVp } from '../../ui/BadgeDuKien.tsx';
const KhaiBacLoPanel = lazyHop(() => import('./KhaiBacLoPanel.tsx').then((x) => x.KhaiBacLoPanel));
const PanelDuyet = lazyHop(() => import('../duyet/HopChoDuyet.tsx').then((x) => x.PanelDuyet));
const PanelBaoPhTvv = lazyHop(() => import('../congViec/PanelBaoPhTvv.tsx').then((x) => x.PanelBaoPhTvv));

/**
 * TAB `Ý THỨC` CỦA HỒ SƠ LỚP — N246 · mockup `thiet-ke/v42/v42.html` (chủ SP duyệt 16/12; nền YT-a + v31 a1).
 *
 *   Đợt 42b (khung v75 màn 8): mỗi phần một tab lớn của hồ sơ lớp (`phan`): Ý thức - Vi phạm · Tình hình học tập - SOS.
 *   Vi phạm (Đợt 40b, N494, khung v75 màn 7): bốn tầng Cần xử lý → Đang chờ → Bậc của HV (gập sẵn) → Lịch sử, tầng của mỗi dòng do `tangCuaDong` quyết
 *   (`TangViPham.tsx`, chung với Hồ sơ HV). Tầng rỗng không vẽ (U5). Lịch sử chia theo từng HV (N641, `LichSuLop`).
 *   Tình hình: lượt Báo / Hỏi tình hình + dòng SOS theo em; lượt chờ người xem lên đầu. Báo tình hình / Hỏi tình hình ở tab này.
 *
 * Việc / thông báo mở `?tab=y-thuc&hv={id}&mo=xu-ly` (hoặc `mo=khai`, `mo=da-thuc-hien&xl={id}` — link cũ, mở xem lần xử lý, `mo=cap-bac&em=…`) → cuộn tới em + panel (một lần);
 * Link cũ `?tab=y-thuc&sub=tinh-hinh | phoi-hop` mở phần Tình hình (`tabMacDinhLop`). Nút theo quyền máy chủ (canManage · canRecord · coTheBao · coTheHoi).
 */
/** `thuong`: lớp thường — lượt SOS ghi đợt ("Giữa khoá") thay "SOS n · MTx". */
export function ClassYThucCard({ classId, phan, thuong = false }: { classId: number; phan: 'vi-pham' | 'tinh-hinh'; thuong?: boolean }) {
  const { homNay } = useNgayNghiepVu();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const board = useApi<BangYThucLop>(`/classes/${classId}/y-thuc`, [classId], { giuCu: true });
  /* S5 PR B: roster chỉ cho ô chọn em + cờ xem hồ sơ — dùng bản trang lớp đã nạp (không đọc lại khi bản > 10 s); lần ghi vô hiệu bản lưu, khối khác tải thì nhận bản mới. */
  const roster = useApi<Hang[]>(`/classes/${classId}/roster`, [], { dungBanLuu: true, chiNghe: true });   // R3-T5: chỉ lấy tên — không tải lại sau mỗi thao tác Ý thức
  /* Lượt SOS chỉ đọc khi mở tab Tình hình (mọi lượt, cả đã xong — "✓ xong dd/mm" là một lối vào tuyến). */
  const coord = useApi<{ rows: CoordTurn[]; pendingCount: number; chuoiTuyen?: Record<number, TomTuyen> }>(phan === 'tinh-hinh' ? `/classes/${classId}/phoi-hop-sos?includeDone=1` : null, [classId, phan]);
  const [locEm, setLocEm] = useState<'tat-ca' | 'cua-toi'>('tat-ca');
  const [tim, setTim] = useState('');
  /* Em đang mở lịch sử tại chỗ. */
  const [moLs, setMoLs] = useState<ReadonlySet<number>>(new Set());
  const [moHv, setMoHv] = useState<number | null>(() => Number(params.get('hv')) || null);
  /* v31 a2b: hộp mô tả + tệp của MỘT vi phạm (bấm dòng vi phạm) · panel việc của bước (danh sách việc lớp của người xem — `useViecLop`, bản đã tải). */
  const [vpMo, setVpMo] = useState<{ id: number; neo: RefObject<HTMLElement | null>; /** Dòng vừa bấm ở Lịch sử (có thể chưa nằm trong bảng lớp). */ dong?: VpDongTg } | null>(null);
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
  /* Đợt 42b: tuyến đang mở trong khung 720 (dòng SOS, dòng Tình hình); việc hoặc Case mở từ tuyến thay chỗ khung, đóng thì về lại tuyến. */
  const [tuyenMo, setTuyenMo] = useState<Parameters<MoTuyen>[0] | null>(null);
  const [caseMo, setCaseMo] = useState<number | null>(null);
  /* Đợt 40b: tầng Bậc và "n HV chưa có bậc" gập sẵn · nhóm đang lọc ở Lịch sử. */
  const [moBac, setMoBac] = useState(false);
  const [moKhong, setMoKhong] = useState(false);
  const [nhomVp, setNhomVp] = useState('');
  /* Đợt 63b: chọn TVV tại dòng xong, việc thôi là của Lead → bảng đọc lại từng đẩy dòng xuống dưới. Giữ thứ tự lúc chọn tới khi tải lại trang. */
  const giuCho = useRef(new Map<string, number>());
  const toi = useSession().session?.user?.id ?? null;

  const lamMoi = () => { board.reload(); lo.reload(); };
  const khoiPhucLan = useKhoiPhucLan(() => lamMoi());
  const [dangKp, setDangKp] = useState(false);
  const { dang: dangGn, ghi: chiGhiNhan } = useChiGhiNhan(() => { lamMoi(); viecLop.reload(); }, classId);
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
    if (phan === 'tinh-hinh' && moHv) {
      /* Đợt 60b: tab này còn chờ lượt SOS và danh sách HV; có đủ mới cuộn. Lượt Tình hình của HV trước, không có thì dòng SOS. */
      if (!(coord.data || coord.error) || !(roster.data || roster.error)) return;
      daCuon.current = true;
      cuonToi(document.querySelector(`[data-neo="th-${moHv}"]`) ?? document.querySelector(`[data-neo="sos-${moHv}"]`));
      return;
    }
    daCuon.current = true;
    if (!moHv) return;
    const el = document.getElementById(`yt-em-${moHv}`) ?? document.getElementById(`yt-ls-${moHv}`);   // N641: chỉ có lịch sử thì tới nhóm của HV ở tầng Lịch sử
    if (el) cuonToi(el); else moLichSu(moHv);   // không có gì cả: mở tầng Bậc
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [d, coord.data, coord.error, roster.data, roster.error]);

  /** Mở lịch sử của HV ở tầng Bậc rồi cuộn tới dòng đó. */
  const moLichSu = (sid: number) => { setMoBac(true); setMoKhong(true); setMoLs((c) => new Set(c).add(sid)); requestAnimationFrame(() => cuonToi(document.getElementById(`yt-bac-${sid}`))); };

  /* Dữ liệu đã nạp → bản đồ tra (không thêm request). */
  const tra = useMemo(() => {
    if (!d) return null;
    const vp = viPhamTheoId(d.dongThoiGian);
    const em = new Map<number, DongEm>();
    for (const ds of [...Object.values(d.nhom), d.choBaoPh, d.choThuHoi]) for (const x of ds) em.set(x.studentId, x);
    return { vp, em };
  }, [d]);
  if (board.error && !d) return <ErrorState message={board.error.message} hint={board.error.hint} status={board.error.status} onRetry={board.reload} />;
  if (!d || !tra) return <Skeleton rows={4} />;

  /* OV-13d: em chưa xác nhận cấp bậc (em mới vào web) — ô chọn hiện khi Chọn nhiều. */
  const soCapBac = (lo.data?.em ?? []).filter((x) => chonN.chon.has(x.studentId) && x.capBac.duoc).length;
  const batLs = (sid: number) => setMoLs((c) => { const n = new Set(c); if (n.has(sid)) n.delete(sid); else n.add(sid); return n; });

  const khongMo = new Set((roster.data ?? []).filter((r: any) => r.xemHoSo === false).map((r: any) => r.id as number));
  const emLop = new Map(d.emLop.map((e) => [e.studentId, e]));
  const tenEm = (sid: number) => emLop.get(sid)?.ten ?? tra.em.get(sid)?.ten ?? '';
  const xemXl = (id: number) => mo({ loai: 'xem', id });
  const khoiPhuc = async (x: XuLyDong) => { setDangKp(true); try { await khoiPhucLan({ id: x.id, studentId: x.studentId, nhan: x.nhan }); } finally { setDangKp(false); } };
  const ghiBaoPh = (sid: number, b: BaoPhLan) => setBaoPh({ viecId: b.id, studentId: sid, ten: tenEm(sid), han: b.han });

  /* ---------------- Việc của người xem ở lớp (CÙNG nguồn số tab lớn — `ClassOverviewPage`), chia hai tab ---------------- */
  const laVaoViec = (w: WorkItem) => w.classId === classId;
  const dongYt = dongTab((viecLop.data?.dongToi ?? []).filter((x) => !laViecChamCheo(x) && laViecYThucLop(x)), moCaDong)
    .filter((x) => laVaoViec(x) || !!x.con?.some(laVaoViec));
  const dongTh = dongYt.filter((x) => laViecTinhHinhLop(x.con?.[0] ?? x));
  const dongVp = dongYt.filter((x) => !laViecTinhHinhLop(x.con?.[0] ?? x));
  const la = (ds: readonly WorkItem[]) => ds.flatMap((x) => (x.con?.length ? x.con : [x]));
  const emCua = (ds: readonly WorkItem[]) => new Set(la(ds).flatMap((x) => (x.studentId ? [x.studentId] : [])));
  const khoaToi = new Set(la(dongYt).map((x) => x.key));

  /* ---------------- Lịch sử: dữ liệu đã nạp (bảng lớp cắt 150 dòng → `/students/:id/y-thuc` khi bấm) ---------------- */
  /* N158 · N246: Lịch sử em = lần xử lý (xong / thu hồi) + vi phạm Đã ghi nhận / Chờ GVCN quyết. Tình hình học tập ở tab riêng (không lặp ở đây). */
  const lsDaNap = (sid: number) => d.dongThoiGian.filter((x) => x.studentId === sid && laDongLs(x));
  const thXong = (sid: number) => d.tinhHinh.filter((x) => x.studentId === sid && x.trangThai !== 'mo').length;   // máy chủ đếm cả tình hình đã khép vào `soLs`
  const soLsEm = (sid: number) => Math.max(0, (emLop.get(sid)?.soLs ?? 0) - thXong(sid));
  const thieuLs = (sid: number) => (d.catLs ? Math.max(0, soLsEm(sid) - lsDaNap(sid).length) : 0);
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
      if (x && b) return b.coTheGhi || b.coTheSuaHan ? () => ghiBaoPh(x.studentId, b) : null;
      const th = d.tinhHinh.find((y) => y.baoPh?.id === v.id);
      return th?.baoPh?.coTheGhi ? () => setBaoPh({ viecId: v.id, studentId: th.studentId, ten: tenEm(th.studentId), han: th.han ?? homNay }) : null;
    }
    if (v.loai === 'tinh_hinh') {
      const x = d.tinhHinh.find((y) => y.id === v.id);
      if (x?.coTheTraLoi) return moViec(x.studentId, x.noiDung);
    }
    /* KC-3 (N126 ①): loại khác (Meeting · Trả lại · Nhận thông tin · Phối hợp) → CÙNG panel việc từ bước (quyền máy chủ). Bốn loại trên giữ luật quyền sẵn có. */
    if (!em || v.loai === 'xu_ly' || v.loai === 'da_thuc_hien' || v.loai === 'bao_ph' || v.loai === 'tinh_hinh') return null;
    return moBuocChung(v, { ...em, ten: em.ten || tenEm(em.id), lop: em.lop ?? d.classCode },
      (w) => { if (viecMo && viecMo.key !== w.key) setTruocLop(viecMo); setViecMo(w); }, (chu) => toast.push('error', chu));
  };
  const moVp = (v: VpDongTg, nut: HTMLElement) => setVpMo((c) => (c?.id === v.id ? null : { id: v.id, neo: { current: nut }, dong: v }));

  /* ---------------- Tên HV (link sang hồ sơ) · chip bậc (bấm: thang + Xác nhận / sửa cấp bậc) ---------------- */
  /* GV-CU-BO-TRO [XM-2]: người dạy bổ trợ chỉ xem lớp, HV không mở được hồ sơ (roster `xemHoSo: false`) là chữ thường, không link tới 403. */
  const tenHv = (sid: number) => (khongMo.has(sid) ? <span className="ten-hv">{tenEm(sid)}</span> : <Link className="di-trang ten-hv text-[color:inherit]" to={`/hoc-vien/${sid}?tab=y-thuc`}>{tenEm(sid)}</Link>);
  const chipBac = (sid: number) => { const e = emLop.get(sid); return !!e && e.bac > 0 && (d.daKetThuc ? <BacVp nho nhan={e.bacNhan ?? ''} /> : <NutThangBac ten={e.ten} nhan={e.bacNhan ?? ''}>{(dong) => <ThangEm sid={sid} ten={e.ten} homNay={homNay} onKhai={() => { dong(); mo({ loai: 'khai', studentId: sid }); }} onLichSu={() => { dong(); moLichSu(sid); }} />}</NutThangBac>); };

  const toms = d.chuoiTuyen ?? [];
  const tomCua = (khoa: string) => toms.find((x) => x.loai === 'vi_pham' && x.khoa === khoa) ?? null;
  /* Khay duyệt của Head (v31 a5–a7): Từ chối… · Duyệt — cùng panel duyệt của Hộp duyệt (`PanelDuyetXuLy`). */
  const khayDuyet = (id: number, thuHoi: boolean, ten: string) => (
    <span className="flex justify-end gap-2 px-4 pb-2.5">
      <button type="button" className="btn btn-sm" aria-label={`${t('Từ chối…')} · ${ten}`} onClick={() => setDuyet({ id, thuHoi, moSan: 'tu-choi' })}>{t('Từ chối…')}</button>
      <button type="button" className="btn btn-sm btn-primary" aria-label={`${thuHoi ? t('Duyệt thu hồi') : t('Duyệt')} · ${ten}`} onClick={() => setDuyet({ id, thuHoi, moSan: 'duyet' })}>{thuHoi ? t('Duyệt thu hồi') : t('Duyệt')}</button>
    </span>
  );
  const thuHoiCho = new Set([...d.nhom.da_xu_ly.filter((x) => x.thuHoi?.cho), ...d.choThuHoi].map((x) => x.thuHoi!.id));

  /* ---------------- Tầng 1 · Cần xử lý: một HV một dòng, hạn gần nhất trước ---------------- */
  const tuHaiTuan = dauCuaSoLuat3(homNay);   // MỘT hàm cửa sổ luật 3 vi phạm / 2 tuần (shared)
  const emCan = new Map<number, VpDongTg[]>();
  for (const x of tra.vp.values()) if (tangCuaDong(x) === 'can') emCan.set(x.studentId, [...(emCan.get(x.studentId) ?? []), x]);
  const can = [...emCan].map(([sid, vp]) => {
    const em = tra.em.get(sid), choIds = new Set(vp.map((v) => v.id));
    /* Đã ghi nhận / Không xử lý / đang trả lại trong 2 tuần: vẫn đếm luật 3. Hai loại đầu đưa sẵn vào lần xử lý khi bắt buộc. */
    const them = [...tra.vp.values()].filter((x) => x.studentId === sid && !choIds.has(x.id) && !x.chiNhac && !x.dung && !x.rutLuc && x.ngay >= tuHaiTuan);
    const ghi = them.filter((x) => !x.traLai && (x.trangThai === 'da_ghi_nhan' || !!x.khongXuLy));
    const soHai = vp.filter((v) => v.ngay >= tuHaiTuan).length + ghi.length + them.filter((x) => x.traLai).length;
    /* Hạn gần nhất của vi phạm chờ (việc "Vi phạm · {em}"); em chỉ quá hạn chờ quyết dùng hạn xem. */
    const han = em?.han ?? em?.hanXem ?? vp.flatMap((x) => x.han ?? []).sort()[0] ?? null;
    /* Bắt buộc (máy chủ `soBatBuoc`): đủ 3 / 2 tuần → câu luật; lý do khác (quá hạn xử lý…) → "Phải xử lý" — như panel. */
    const luat: LuatCho = !em?.soBatBuoc ? null : soHai >= 3 ? 'phai' : 'phai-khac';
    return { sid, em, vp, ghi, han, luat };
  }).sort((a, b) => (a.han && b.han ? a.han.localeCompare(b.han) : a.han ? -1 : b.han ? 1 : 0));

  /* ---------------- Tầng 2 · Đang chờ: việc của bạn trước, hạn gần trước; bị trả lại, rồi đã ghi nhận (N451) ở cuối ---------------- */
  const cho = d.dongThoiGian.filter((x) => tangCuaDong(x) === 'cho').map((x) => ({ x, sid: x.studentId, tom: x.loai === 'xu-ly' ? tomCua(String(x.id)) : null }));
  const hanK = (r: (typeof cho)[number]): HanGio => r.tom?.dangO ?? null;
  const cuaBan = (r: (typeof cho)[number]) => !!r.tom?.dangO?.laToi;
  const hangCho = (x: DongThoiGianYt) => (x.loai === 'xu-ly' ? 0 : x.traLai ? 1 : 2);
  const khoaCho = (r: (typeof cho)[number]) => `${r.x.loai}${r.x.id}`, choCu = (r: (typeof cho)[number]) => giuCho.current.get(khoaCho(r)) ?? cho.length;
  cho.sort((a, b) => choCu(a) - choCu(b) || hangCho(a.x) - hangCho(b.x) || Number(cuaBan(b)) - Number(cuaBan(a)) || soHanGio(hanK(a)?.han, hanK(a)?.gio, hanK(b)?.han, hanK(b)?.gio) || b.x.ngay.localeCompare(a.x.ngay));

  /* Bấm dòng: việc "Vi phạm · {em}" của người xem (Công việc) → panel việc; không phải việc của mình mà có quyền → cùng panel Xác nhận xử lý. */
  const viecVp = (sid: number) => la(viecLop.data?.cuaToi ?? []).find((w) => w.group === 'yt_xu_ly' && w.studentId === sid);
  const moDongCho = (sid: number): (() => void) | null => { const w = viecVp(sid); return w ? () => setViecMo(w) : d.canManage ? () => mo({ loai: 'xu-ly', studentId: sid }) : null; };
  /* Nút ở dòng cho GVCN, hoặc người đang giữ việc (lớp chưa có GVCN → Head). Head còn lại bấm dòng để mở khung. */
  const lamDuoc = (sid: number) => d.canManage && (d.laGvcn || !!viecVp(sid));
  const nutCho = (x: (typeof can)[number]) => <NutCan ten={tenEm(x.sid)} luat={x.luat} ban={dangGn === x.sid} onGhiNhan={() => void chiGhiNhan(x.sid, tenEm(x.sid))}
    onXuLy={() => mo({ loai: 'xu-ly', studentId: x.sid, tick: [...x.vp, ...(x.luat ? x.ghi : [])].map((v) => v.id) })} />;
  const nutDong = (x: DongThoiGianYt) => <NutDongLs x={x} canManage={d.canManage} ban={dangKp} onKhoiPhucLan={(m) => void khoiPhuc(m)} onXong={lamMoi} onXuLy={(v) => mo({ loai: 'xu-ly', studentId: v.studentId, tick: [v.id] })} />;

  /* ---------------- Lọc · tìm HV (bỏ dấu, cả bốn tầng). GV: "Tôi ghi" = vi phạm chính mình ghi ---------------- */
  const khongDau = (x: string) => boDau(x).toLowerCase();
  const timChu = khongDau(tim.trim());
  const laGv = d.canRecord && !d.canManage;
  const ghiBoiToi = (x: DongThoiGianYt, vp: ReadonlyMap<number, VpDongTg>) => (x.loai === 'vi-pham' ? x.nguoiGhiId === toi : x.viPhamIds.some((id) => vp.get(id)?.nguoiGhiId === toi));
  const toiGhi = (x: DongThoiGianYt) => ghiBoiToi(x, tra.vp);
  const cuaToiVp = laGv ? new Set(d.dongThoiGian.filter(toiGhi).map((x) => x.studentId)) : emCua(dongVp), cuaToiTh = emCua(dongTh);
  const hien = (sid: number, cuaToi: ReadonlySet<number>) => (!timChu || khongDau(tenEm(sid)).includes(timChu)) && (locEm === 'tat-ca' || cuaToi.has(sid));
  const hienVp = (sid: number) => hien(sid, cuaToiVp);
  const canHien = can.filter((x) => hienVp(x.sid) && (locEm === 'tat-ca' || !laGv || x.vp.some(toiGhi)));
  const choHien = cho.filter((r) => hienVp(r.sid) && (locEm === 'tat-ca' || !laGv || toiGhi(r.x)));
  /* N641: Lịch sử theo từng HV. Bảng lớp cắt 150 dòng thì HV thiếu dòng vẫn có nhóm, số theo `soLsEm`. */
  const lsHien = locEm === 'cua-toi' && !laGv ? [] : d.emLop.filter((e) => hienVp(e.studentId)).flatMap(({ studentId: sid, ten }): EmLs[] => {
    const dong = lsDaNap(sid).filter((x) => locEm === 'tat-ca' || toiGhi(x)), thieu = thieuLs(sid);
    return dong.length || thieu ? [{ sid, ten, dau: <>{tenHv(sid)}{chipBac(sid)}</>, dong, thieu, chon: moHv === sid }] : [];
  });

  /* ---------------- Tầng 3 · Bậc của HV: bậc cao trước ---------------- */
  const emHien = locEm === 'tat-ca' ? d.emLop.filter((e) => hienVp(e.studentId)) : [];
  const bacHien = emHien.filter((e) => e.bac > 0).sort((a, b) => b.bac - a.bac), khongBac = emHien.filter((e) => e.bac === 0);
  const bacMo = moBac || !!timChu || chonN.bat, khongMoRa = moKhong || !!timChu || chonN.bat;
  const ganNhat = (sid: number) => d.dongThoiGian.find((x): x is XuLyDong => x.loai === 'xu-ly' && x.status === 'done' && x.studentId === sid);
  /** Thang + lịch sử của một HV, mở dưới dòng. */
  const khungLs = (sid: number) => {
    const ve = (rows: DongThoiGianYt[], vp = tra.vp) => { const ds = rows.filter(laDongLs); return ds.length > 0 && <DsLichSu dong={ds} tra={vp} canManage={d.canManage} nut={nutDong} dangMo={vpMo?.id ?? null} onMoVp={moVp} onMoXl={xemXl} />; };
    return (
      <div className="vp4-mo">
        {/* Lớp đã kết thúc: thang của HV nay thuộc lớp mới, ở đây chỉ lịch sử của lớp. */}
        {!d.daKetThuc && <div className="vp4-trong"><ThangEm sid={sid} ten={tenEm(sid)} homNay={homNay} onKhai={() => mo({ loai: 'khai', studentId: sid })} /></div>}
        {thieuLs(sid) ? <LsTai sid={sid} ve={(rows) => ve(rows, viPhamTheoId(rows))} /> : ve(lsDaNap(sid))}
      </div>
    );
  };
  const veBac = (e: (typeof d.emLop)[number]) => {
    const l = ganNhat(e.studentId), dangMo = moLs.has(e.studentId);
    return (
      <li key={e.studentId} id={`yt-bac-${e.studentId}`} className="scroll-mt-24" data-chon={moHv === e.studentId || undefined}>
        <div className="vp4-bac" {...bamDong(() => batLs(e.studentId), t('Bậc và lịch sử · {ten}', { ten: e.ten }))} aria-expanded={dangMo}>
          <span className="flex min-w-0 items-center gap-2 font-semibold">{chonN.bat && <OChon chon={chonN} id={e.studentId} ten={e.ten} />}{tenHv(e.studentId)}</span>
          <span className="flex"><BacVp nho nhan={e.bacNhan ?? ''} /></span>
          <span>{tenBac(e.bacKe)}</span>
          <span className="tabular-nums">{l ? ngayNgan(l.ngay) : '–'}</span>
          <span className="flex items-center justify-between gap-2">{l?.baoPh?.trangThai === 'mo' ? t('Đang báo PH') : l?.baoPh?.trangThai === 'xong' ? t('Đã báo PH') : '–'}<MuiTenMo nho mo={dangMo} onMo={() => batLs(e.studentId)} nhan={e.ten} /></span>
        </div>
        {dangMo && khungLs(e.studentId)}
      </li>
    );
  };
  const lopRongVp = !can.length && !cho.length && d.emLop.every((e) => !e.bac && soLsEm(e.studentId) === 0);
  /* Neo `yt-em-{id}` (link từ việc, chuông): dòng đầu tiên của HV ở hai tầng đầu. */
  const daNeo = new Set(canHien.map((x) => x.sid));
  const neoCho = (sid: number) => { if (daNeo.has(sid)) return undefined; daNeo.add(sid); return `yt-em-${sid}`; };

  /* ---------------- Nhóm tab Tình hình học tập ---------------- */
  const laCuaToiTh = (x: TinhHinhView) => x.trangThai === 'mo' && (x.buoc === 'tra_loi' ? khoaToi.has(`yt_hoi_tinh_hinh:${x.id}`) : !!x.baoPh && khoaToi.has(`bao-ph:${x.baoPh.id}`));
  const sosRows = coord.data?.rows ?? [];
  const tomSos = (r: CoordTurn) => coord.data?.chuoiTuyen?.[r.attemptId] ?? null;
  const rutTh = (x: TinhHinhView) => { const moi = () => { lamMoiYThucCua({ classId }); lamMoi(); };
    void api.post(`/tinh-hinh/${x.id}/rut`, {}).then(() => { toast.hoanTac(t('Đã rút'), () => void api.post(`/tinh-hinh/${x.id}/rut/hoan-tac`, {}).then(moi, (e) => toast.push('error', e.message)), { key: `rut-th-${x.id}` }); moi(); }, (e) => toast.push('error', e.message)); };
  const tenLink = (sid: number, ten: string, sub?: string) => khongMo.has(sid) ? <span>{ten}</span>
    : <Link className="text-[color:var(--text)] di-trang no-underline max-sm:inline-flex max-sm:min-h-11 max-sm:items-center" to={`/hoc-vien/${sid}?tab=y-thuc${sub ? `&sub=${sub}` : ''}`}>{ten}</Link>;
  const LINK_NHO = 'link min-h-[30px] appearance-none border-0 bg-transparent p-0 text-left text-[13px] font-semibold max-sm:min-h-[44px]';
  const phaiTh = (x: TinhHinhView): ReactNode => {
    const choPh = x.buoc === 'bao_ph', l = x.baoPh?.lan;
    /* Chiều TVV hỏi: câu trả lời của GVCN đứng trên, kết quả báo PH đứng dưới (Đợt 42e). */
    const traLoi = x.traLoi && choPh && <><span className="text-sm font-semibold text-ok">✓ {t('Đã trả lời · {ngay}', { ngay: ngayNgan(x.traLoiLuc) })}</span>
      <span className="whitespace-pre-line break-words text-dim">{x.traLoi}</span></>;
    if (x.trangThai === 'mo') {
      if (laCuaToiTh(x)) {
        const lam = moRieng(choPh ? { loai: 'bao_ph', id: x.baoPh!.id, han: x.han } : { loai: 'tinh_hinh', id: x.id, han: x.han });
        return <>{traLoi}{x.han && <span className="text-dim">{t('hạn')} <HanO han={x.han} gio={x.gio} homNay={homNay} /></span>}
          {lam && <button type="button" className="btn btn-primary h-9 justify-center max-sm:h-11" onClick={lam}>{choPh ? t('Ghi kết quả báo PH') : t('Ghi kết quả')}</button>}</>;
      }
      const ai = choPh ? x.baoPh?.tvv ?? emLop.get(x.studentId)?.tvv ?? null : d.gvcn;
      return <>{traLoi}
        <span className="text-faint">○ {choPh ? t('Chờ TVV') : t('Chờ GVCN')}{ai && <> <b className="font-semibold text-dim">{ai}</b></>}</span>
        {x.han && <span className="text-dim">{t('hạn')} <HanO han={x.han} gio={x.gio} homNay={homNay} /></span>}
        {x.coTheSua && <span className="flex gap-4">
          <button type="button" className={LINK_NHO} onClick={(e) => setHop({ che: { loai: 'sua', x }, neo: { current: e.currentTarget } })}>{t('Sửa')}</button>
          <button type="button" className={LINK_NHO} onClick={() => rutTh(x)}>{t('Rút')}</button>
        </span>}
      </>;
    }
    if (x.trangThai === 'rut') return <span className="text-dim">{t('Đã rút')}</span>;
    if (x.trangThai === 'bo') return <>{traLoi}<span className="text-dim">{t('TVV bỏ việc')}</span></>;
    if (l) return <>{traLoi}<span className="text-sm font-semibold text-ok">✓ {l.ketQua === 'da_bao' ? t('Đã báo PH · {ngay}', { ngay: ngayNgan(l.ngay) }) : t('Chưa liên hệ được · {ngay}', { ngay: ngayNgan(l.ngay) })}</span>
      {l.noiDung && <span className="whitespace-pre-line break-words text-[color:var(--text)]"><ChuDich chu={l.noiDung} nguon={{ bang: 'viec_bao_ph_lan', id: x.baoPh!.id, cot: 'ghi_chu' }} /></span>}</>;
    if (x.traLoi) return <><span className="text-sm font-semibold text-ok">✓ {t('Đã trả lời · {ngay}', { ngay: ngayNgan(x.traLoiLuc) })}</span>
      <span className="whitespace-pre-line break-words text-dim">{x.traLoi}</span></>;
    return <span className="text-dim">{t('Xong')}</span>;
  };
  const moTuyenTh = (x: TinhHinhView) => setTuyenMo({ loai: 'tinh_hinh', khoa: String(x.id), tieuDe: t('Tình hình học tập'), hocVien: tenEm(x.studentId) });
  const veTh = (x: TinhHinhView) => (
    <DongLuot key={`th${x.id}`} neo={`th-${x.studentId}`} ten={tenLink(x.studentId, tenEm(x.studentId))} onMo={() => moTuyenTh(x)}
      giua={<><button type="button" aria-haspopup="dialog" className="sos-mo" aria-label={`${t('Tình hình học tập')} · ${tenEm(x.studentId)}`} onClick={() => moTuyenTh(x)}><ChipLuot hoi={x.chieu === 'tvv_gvcn'} /></button><span className="text-[14px] text-[color:var(--text)]"><NoiDungTinhHinh chu={x.noiDung} /></span>
        <span className="text-xs text-faint">{[x.nguoiGui, ngayNgan(x.taoLuc)].filter(Boolean).join(' · ')}</span></>}
      phai={phaiTh(x)} />
  );
  const veSos = (r: CoordTurn) => {
    const tom = tomSos(r);
    const chip = !thuong && r.sosLevel !== null ? <ChipSos muc={r.sosLevel} kyNang={r.kyNangNgan} hienKyNang={false} dot={`MT${r.attemptNo}`} ten={r.studentName} tinh /> : <span className="text-xs font-semibold text-dim">{r.nhanDot ?? `MT${r.attemptNo}`}{r.ketQua ? ` · ${r.ketQua.chinh}` : ''}</span>;
    return tom ? <DongSos key={`sos${r.attemptId}`} neo={`sos-${r.studentId}`} ten={tenLink(r.studentId, r.studentName, 'phoi-hop')} chip={chip} tom={tom} />
      : <DongLuot key={`sos${r.attemptId}`} neo={`sos-${r.studentId}`} ten={tenLink(r.studentId, r.studentName, 'phoi-hop')} giua={<>{chip}<span className="text-[13px] text-dim">{t('{label} việc xong', { label: r.summary.label })}</span></>} phai={null} />;
  };
  const hienTh = (sid: number) => hien(sid, cuaToiTh);
  const thMo = d.tinhHinh.filter((x) => hienTh(x.studentId));
  const sosCuaToi = (r: CoordTurn) => !!tomSos(r)?.dangO?.laToi && !tomSos(r)?.ketThuc;
  const thToi = thMo.filter(laCuaToiTh), sosToi = sosRows.filter((r) => hienTh(r.studentId) && sosCuaToi(r));
  const thKhac = thMo.filter((x) => !laCuaToiTh(x));
  const sosKhac = sosRows.filter((r) => hienTh(r.studentId) && !sosCuaToi(r));
  const sosXong = (r: CoordTurn) => !!tomSos(r)?.ketThuc || r.summary.complete;
  /* Đợt 42b, Fast Track: hai bảng SOS theo từng HV; lượt không nằm trong bảng nào (HV chưa đủ điểm để kết luận, không xét cam kết) vẫn còn dòng như cũ. */
  const bang = chiaSos((thuong ? [] : roster.data ?? []).filter((r) => (d.daKetThuc || !r.archived) && hienTh(r.id)));
  const trongBang = new Set([...bang.sos.flatMap((x) => [x.nay, ...x.cu]), ...bang.khong.flatMap((x) => x.dot)].map((x) => x.attemptId));
  const sosLe = sosRows.filter((r) => hienTh(r.studentId) && !trongBang.has(r.attemptId));
  const thXep = [...thToi, ...thKhac.filter((x) => x.trangThai === 'mo'), ...thKhac.filter((x) => x.trangThai !== 'mo')];
  /* Thứ tự "Các lượt khác" (v42 b1): lượt đang mở → SOS đang đi → lượt đã khép → SOS đã xong. */
  const dsKhac: ReactNode[] = [...thKhac.filter((x) => x.trangThai === 'mo').map(veTh), ...sosKhac.filter((r) => !sosXong(r)).map(veSos),
    ...thKhac.filter((x) => x.trangThai !== 'mo').map(veTh), ...sosKhac.filter(sosXong).map(veSos)];
  const tieuToi = sosToi.length ? t('Chờ bạn') : thToi.every((x) => x.buoc === 'bao_ph') ? t('Chờ bạn báo PH') : t('Chờ bạn trả lời');
  const coLuot = new Set([...d.tinhHinh.map((x) => x.studentId), ...sosRows.map((r) => r.studentId)]);
  const chuaCoLuot = d.emLop.filter((e) => !coLuot.has(e.studentId) && hienTh(e.studentId));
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
      <h2 className="sr-only">{phan === 'vi-pham' ? t('Vi phạm') : t('Tình hình học tập')}</h2>
      <div className="flex flex-wrap items-center gap-2.5 pb-3">
        {cuaToiTab.size > 0 && (
          <ChipLoc ariaLabel={t('Lọc học viên')} value={locEm} onChange={setLocEm}
            muc={[{ key: 'tat-ca', nhan: t('Tất cả'), so: d.emLop.length }, { key: 'cua-toi', nhan: laGv && phan === 'vi-pham' ? t('Tôi ghi') : t('Việc của tôi'), so: cuaToiTab.size }]} />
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
              {d.canManage && <button type="button" className="btn h-9 max-sm:h-11" onClick={() => setLoMo({ ids: null })}>{t('Khai cấp bậc')}</button>}
              {nutGhi}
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
        : (thuong ? !thToi.length && !sosToi.length && !dsKhac.length : !d.emLop.some((e) => hienTh(e.studentId))) ? rongLoc
        : !thuong ? (
          <div className="vp4-cac pb-4">
            <BangSosLop {...bang} tuyen={coord.data.chuoiTuyen ?? {}} homNay={homNay} lop={d.classCode} onTuyen={setTuyenMo} />
            {sosLe.length > 0 && <TangVp ten={t('Lượt SOS khác')} so={sosLe.length}>{sosLe.map(veSos)}</TangVp>}
            {thXep.length > 0 && <TangVp ten={t('Tình hình học tập')} so={thXep.length}>{thXep.map(veTh)}</TangVp>}
          </div>
        ) : (
          <div className="pb-4">
            {(thToi.length > 0 || sosToi.length > 0) && <NhomLop tieu={tieuToi} so={thToi.length + sosToi.length}>{thToi.map(veTh)}{sosToi.map(veSos)}</NhomLop>}
            {dsKhac.length > 0 && <NhomLop tieu={thToi.length || sosToi.length ? t('Các lượt khác') : t('Các lượt')} so={dsKhac.length}>{dsKhac}</NhomLop>}
            {chuaCoLuot.length > 0 && <p className="m-0 mt-3 px-0.5 text-[13px] text-dim"><span className="text-faint">{t('Chưa có lượt:')}</span> {chuaCoLuot.map((e) => e.ten).join(', ')}</p>}
          </div>
        )
      ) : lopRongVp ? (
        <p className={CAU_RONG} style={{ borderColor: 'var(--line)', background: 'var(--surface)' }}>{t('Lớp chưa có vi phạm nào.')}</p>
      ) : !canHien.length && !choHien.length && !emHien.length && !lsHien.length ? rongLoc : (
        <div className="vp4-cac pb-4">
          {canHien.length > 0 && (() => { const xem = !canHien.some((x) => lamDuoc(x.sid)); return (
            <TangVp chinh ten={t('Cần xử lý')} so={canHien.length}><ul>
              <DauCan xem={xem} />
              {canHien.map((x) => { const e = emLop.get(x.sid); return (
                <DongCan key={x.sid} id={`yt-em-${x.sid}`} ten={tenEm(x.sid)} vp={x.vp} phai={cauPhai(x.luat, x.em?.tuChoi?.nhan)} han={x.han} choHead={x.em?.deXuat?.status === 'cho_duyet'} homNay={homNay} toi={toi} xem={xem}
                  hv={<>{tenHv(x.sid)}<span className="vp4-len">{chipBac(x.sid) || t('Chưa có bậc')} <span aria-hidden>→</span> <span title={t('Bậc kế')}>{e ? tenBac(e.bacKe) : ''}</span></span></>}
                  nut={lamDuoc(x.sid) && nutCho(x)} onMo={moDongCho(x.sid)} dangMo={vpMo?.id ?? null} onMoVp={moVp} chon={moHv === x.sid} />
              ); })}
            </ul></TangVp>
          ); })()}
          {choHien.length > 0 && (
            <TangVp ten={t('Đang chờ')} so={choHien.length}><ul>
              <DauCho />
              {choHien.map(({ x, sid, tom }) => { const xin = x.loai === 'xu-ly' && thuHoiCho.has(x.id); return (
                <DongDangCho key={`${x.loai}${x.id}`} id={neoCho(sid)} x={x} tra={tra.vp} bac={emLop.get(sid)?.bac ?? 0} tom={tom} xin={xin} homNay={homNay} toi={toi} hv={<>{tenHv(sid)}{x.loai === 'xu-ly' && chipBac(sid)}</>}
                  nut={nutDong(x)} duoi={x.loai === 'xu-ly' && d.coTheDuyet && (xin || x.status === 'cho_duyet') ? khayDuyet(x.id, xin, tenEm(sid)) : undefined}
                  onGan={() => { giuCho.current = new Map(cho.map((r, i) => [khoaCho(r), i])); }}
                  onMo={x.loai === 'xu-ly' ? () => xemXl(x.id) : null} onMoXl={xemXl} dangMo={vpMo?.id ?? null} onMoVp={moVp} chon={moHv === sid} />
              ); })}
            </ul></TangVp>
          )}
          {emHien.length > 0 && (
            <TangVp id={`yt-bac-lop-${classId}`} ten={t('Bậc của HV')} so={bacHien.length} mo={bacMo} onMo={() => setMoBac(!bacMo)}
              dau={d.canManage && bacMo && <span className="vp4-tang-phai"><button type="button" className="btn btn-sm" aria-pressed={chonN.bat} onClick={chonN.batTat}>{chonN.bat ? t('Tắt chọn nhiều') : t('Chọn nhiều')}</button></span>}>
              {bacHien.length > 0 && <ul>
                <li aria-hidden className="vp4-bac vp4-dauc"><span>{t('Học viên')}</span><span>{t('Bậc nay')}</span><span>{t('Bậc kế')}</span><span>{t('Lần gần nhất')}</span><span>{t('PH')}</span></li>
                {bacHien.map(veBac)}
              </ul>}
              {khongBac.length > 0 && <>
                <button type="button" className="vp4-them" aria-expanded={khongMoRa} onClick={() => setMoKhong(!khongMoRa)}>{t('{n} HV chưa có bậc', { n: khongBac.length })}<MuiChev mo={khongMoRa} /></button>
                {khongMoRa && <div className="vp4-kc">{khongBac.map((e) => { const so = soLsEm(e.studentId); return (
                  <span key={e.studentId} id={`yt-bac-${e.studentId}`} className="scroll-mt-24">{chonN.bat && <OChon chon={chonN} id={e.studentId} ten={e.ten} />}{tenHv(e.studentId)}
                    {so > 0 && <NutLichSuGap gon so={so} mo={moLs.has(e.studentId)} nhan={e.ten} onClick={() => batLs(e.studentId)} />}</span>
                ); })}</div>}
                {khongMoRa && khongBac.filter((e) => moLs.has(e.studentId)).map((e) => <section key={e.studentId} aria-label={e.ten}><p className="m-0 px-4 pb-2 text-sm font-semibold text-[color:var(--text)]">{e.ten}</p>{khungLs(e.studentId)}</section>)}
              </>}
            </TangVp>
          )}
          {lsHien.length > 0 && <LichSuLop em={lsHien} tra={tra.vp} hopDong={locEm === 'cua-toi' ? ghiBoiToi : undefined} nhomVp={nhomVp} onNhom={setNhomVp} canManage={d.canManage} nut={nutDong} dangMo={vpMo?.id ?? null} onMoVp={moVp} onMoXl={xemXl} />}
        </div>
      )}

      <ThanhChonNhieu chon={chonN}
        viec={[{ key: 'cap-bac', nhan: t('Xác nhận cấp bậc · {n}', { n: soCapBac }), chinh: true, tat: !soCapBac }]}
        onViec={() => setLoMo({ ids: [...chonN.chon] })} />
      {vpMo && (
        <HopNeo neo={vpMo.neo} nhan={t('Chi tiết vi phạm')} onNgoai={() => setVpMo(null)}>
          {(() => {
            /* v31 a2b: đầu hộp — vi phạm · môn, ngày · người ghi, ✕ (Esc / bấm ngoài cũng đóng). */
            const v = vpMo.dong ?? tra.vp.get(vpMo.id);
            return (
              <div className="flex items-start gap-2">
                <span className="grid min-w-0 gap-0.5">
                  <b className="text-sm font-bold text-[color:var(--text)]">{v?.viPham ?? ''}</b>
                  <span className="text-xs text-dim">{[v?.ngay ? ngayNgan(v.ngay) : null, v?.nguoiGhi].filter(Boolean).join(' · ')}</span>
                </span>
                <button type="button" className="btn btn-sm ml-auto h-8 w-8 shrink-0 justify-center p-0 max-sm:h-11 max-sm:w-11" aria-label={t('Đóng')} onClick={() => setVpMo(null)}>✕</button>
              </div>
            );
          })()}
          <ChiTietViPham violationId={vpMo.id} onSua={(vv) => { setVpMo(null); mo({ loai: 'sua', v: vv, studentName: tra.vp.get(vpMo.id)?.ten ?? '' }); }}
            onDaXoa={() => { setVpMo(null); lamMoi(); }} onMoXuLy={(id) => { setVpMo(null); xemXl(id); }}
            onXuLy={(() => {
              const x = tra.vp.get(vpMo.id) ?? vpMo.dong;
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
      {tuyenMo && !viecMo && !baoPh && caseMo == null && (
        <KhungPanel tieuDe={tuyenMo.tieuDe} hocVien={tuyenMo.hocVien} lop={d.classCode} onDong={() => setTuyenMo(null)}>
          <div className="pt-3"><MoCaseTaiCho.Provider value={setCaseMo}><TuyenTaiHs key={`${tuyenMo.loai}${tuyenMo.khoa}`} loai={tuyenMo.loai} khoa={tuyenMo.khoa} /></MoCaseTaiCho.Provider></div>
        </KhungPanel>
      )}
      {tuyenMo && caseMo != null && <NganCase caseId={caseMo} hocVien={tuyenMo.hocVien} lop={d.classCode} onClose={() => setCaseMo(null)} onChanged={coord.reload} />}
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
function ThangEm({ sid, ten, homNay, onKhai, onLichSu }: { sid: number; ten: string; homNay: string; onKhai: () => void; /** Không truyền: đang ở tầng Bậc, lịch sử nằm ngay dưới. */ onLichSu?: () => void }) {
  const { data: hv, error, reload } = useApi<YThucHocVien>(duongYThucHv(sid), [sid]);   // ㉖b: cùng URL hồ sơ HV
  return (
    <>
      {/* NHẸ HƠN PR-6 (v23 ⑧ Y2): hộp thang = thanh bước 7 ô + các lần xử lý (gập khi > 3). */}
      {error ? <LoiTaiNho chu={error.message} onRetry={reload} className="px-0 py-1" /> : !hv ? <Skeleton rows={2} /> : <ThangYThuc d={hv} homNay={homNay} phu={ten} lanXuLy={!!onLichSu} khung={false} />}
      <span className="flex items-center justify-between gap-3">
        {onLichSu && <button type="button" className="link min-h-[30px] appearance-none border-0 bg-transparent p-0 text-[13px] font-semibold max-sm:min-h-[44px]" onClick={onLichSu}>{t('Lịch sử của HV ›')}</button>}
        {/* Giao diện đi cùng quyền máy chủ: khai / sửa bậc theo quyền GỐC (`coTheKhai` / `canSuaKhai`), không theo `canManage` (gồm người giữ việc — RC03 a). */}
        {(hv?.coTheKhai || hv?.canSuaKhai) && <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" onClick={onKhai}>{hv.coTheKhai && !hv.bac ? t('Khai cấp bậc') : t('Sửa cấp bậc')}</button>}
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
