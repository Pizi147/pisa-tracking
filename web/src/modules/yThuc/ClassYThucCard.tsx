import { useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import { lazyHop } from '../../ui/lazyHop.tsx';
import { Link, useSearchParams } from 'react-router-dom';
import { useApi } from '../../lib/useApi.ts';
import { api } from '../../lib/api.ts';
import { BoLocDoan, Empty, ErrorState, LoiTaiNho, Skeleton } from '../../ui/ui.tsx';
import { MenuDong } from '../../ui/MenuDong.tsx';
import { NutLuat } from '../../ui/NutLuat.tsx';
import { useToast } from '../../ui/Toast.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { addDaysIso, bacNgan, chenHan, conTrongCuaSoLuat3, dauCuaSoLuat3, laDongLs, ngay, quaHanChiXem, type NhomEm } from '@shared/domain/index.ts';
import { usePanelYThuc, type PanelYThuc } from './panelYThuc.tsx';
import { ChiTietViPham } from './ChiTietViPham.tsx';
import type { CoordTurn } from './PhoiHopSosSection.tsx';
import { ThangYThuc } from './ThangYThuc.tsx';
import { ChipLoc } from './khoiYThuc.tsx';
import { HopNeo } from '../../ui/HopNeo.tsx';
import { NutLichSuGap } from '../../ui/LichSuThayDoi.tsx';
import { ChipSos } from '../../ui/ChipSos.tsx';
import { ChipBac, KhoiEm, TabNho, type VpDong } from './BangLan.tsx';
import { BangLs31, DauCot31, DongLuot31, DongYt31, OBuoc31, ODaXuLy31, OVanDe, vpOCua, type DongLs31, type VpO } from './DongYt31.tsx';
import { useViecLop } from '../classes/ThanhViecLop.tsx';
import { PanelViec } from '../congViec/PanelViecLuoi.tsx';
import { khopBuoc } from '../congViec/lamTaiCho.ts';
import { viecCuaBuoc } from './viecCuaBuoc.ts';
import { MoViecBuoc } from './KhoiTuyen.tsx';
import { HopTinhHinh, NoiDungTinhHinh, daXuLyTinhHinh, type CheDoHop } from './TinhHinh.tsx';
import { duongYThucHv, lamMoiYThucCua, type BangLo, type BangYThucLop, type BaoPhLan, type DongEm, type DongThoiGianYt, type KqEm, type TinhHinhView, type TomTuyen, type XuLyView, type YThucHocVien } from './kieu.ts';
import { CO_LO, LoYThucPanel, guiTheoLo, type ViecLo } from './LoYThucPanel.tsx';
import { OChon, ThanhChonNhieu, useChonNhieu } from '../students/chonNhieuHocVien.tsx';
import { gioVnNay, lucVn } from '../congViec/gioVn.ts';
import type { WorkItem } from '../worklist/WorkList.tsx';
import { NutChu } from '../../ui/KhuonViec.tsx';
import { dich, dichChu, t } from '@shared/i18n/index.ts';
import { moBuocChung, type EmTuyen } from './moBuocChung.ts';
import { QuayLaiPanel } from '../../ui/KhungPanel.tsx';
import { tenBoEm } from '../congViec/DanhSachViec.tsx';
const PanelDuyet = lazyHop(() => import('../duyet/HopChoDuyet.tsx').then((x) => x.PanelDuyet));
const PanelBaoPhTvv = lazyHop(() => import('../congViec/PanelBaoPhTvv.tsx').then((x) => x.PanelBaoPhTvv));

/**
 * TAB `Ý THỨC & PHỐI HỢP` CỦA HỒ SƠ LỚP — YT-a (mockup `thiet-ke/v19/y-thuc.html` A1–A6, chủ SP duyệt #1482 kể cả XM-2 XM-3; nền Y-THUC-V2).
 *
 *   Đầu thẻ: `Vi phạm | Phối hợp SOS` · lọc em `Tất cả | Việc của tôi` · Tìm em · phải: Khai / sửa cấp bậc · Chọn nhiều · + Vi phạm / Nhắc nhở.
 *   MỌI em của lớp (`emLop`): em còn bước chưa xong lên đầu (bắt buộc / quá hạn › mới › chờ QL › chờ TVV), MỘT em MỘT khối (`KhoiEm`), mỗi lần một dòng
 *   `Vi phạm · Đã xử lý (GVCN / TVV) · Bước đang làm` (`DongLan`, một nút đúng vai; không phải việc của mình thì "Chờ …"). Rồi các em khác theo tên,
 *   mỗi em một dòng gọn ("✓ Chưa có vi phạm" / "Không có vi phạm chờ"). Thanh "Xem lịch sử · n" mở tại chỗ: Đã xem · Đã xử lý · Đã thu hồi + phạm vi
 *   Lộ trình | Cả lịch sử (dữ liệu đã nạp; lớp > 150 dòng mà em thiếu dòng → `/students/:id/y-thuc` khi bấm).
 *   Bấm tên vi phạm → mở tại chỗ (mô tả, bằng chứng, Sửa · Xoá); rê → hộp thông tin. Bấm badge GVCN → Xem lần xử lý (Thu hồi… ở đó). Chip bậc → thang + Khai bậc.
 *   Phối hợp SOS: mọi lượt (không đổi).
 *
 * Việc / thông báo mở `?tab=y-thuc&hv={id}&mo=xu-ly` (hoặc `mo=khai`, `mo=da-thuc-hien&xl={id}`, `mo=cap-bac&em=…`) → cuộn tới em + panel (một lần);
 * `?sub=phoi-hop` mở phân đoạn Phối hợp. GVBM (K2-39): đọc được, không nút xử lý; vẫn có `+ Vi phạm / Nhắc nhở`.
 */
/** `thuong`: lớp thường — "Phối hợp" (không có chữ SOS); lớp FT: "Phối hợp SOS" (chủ sản phẩm 02/10). */
export function ClassYThucCard({ classId, thuong = false }: { classId: number; thuong?: boolean }) {
  const { homNay } = useNgayNghiepVu();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  /* Phạm vi Lịch sử (X08) lọc tại trình duyệt theo cờ `trongChuoi` — đổi không đọc lại bảng lớp. */
  const board = useApi<BangYThucLop>(`/classes/${classId}/y-thuc`, [classId], { giuCu: true });
  /* S5 PR B: roster chỉ cho ô chọn em + cờ xem hồ sơ — dùng bản trang lớp đã nạp (không đọc lại khi bản > 10 s); lần ghi vô hiệu bản lưu, khối khác tải thì nhận bản mới. */
  const roster = useApi<any[]>(`/classes/${classId}/roster`, [], { dungBanLuu: true, chiNghe: true });   // R3-T5: chỉ lấy tên — không tải lại sau mỗi thao tác Ý thức
  const [includeDone, setIncludeDone] = useState(false);
  const coord = useApi<{ rows: CoordTurn[]; pendingCount: number; chuoiTuyen?: Record<number, TomTuyen> }>(`/classes/${classId}/phoi-hop-sos${includeDone ? '?includeDone=1' : ''}`, [classId, includeDone]);
  /* Phân đoạn ghi vào địa chỉ (`sub`) — sang hồ sơ em rồi Quay lại về đúng chỗ. YT-a: bỏ `Cần làm | Lịch sử` (lịch sử mở trong khối em). */
  const phan: 'vi-pham' | 'phoi-hop' = params.get('sub') === 'phoi-hop' ? 'phoi-hop' : 'vi-pham';
  const setPhan = (p: 'vi-pham' | 'phoi-hop') => {
    const q = new URLSearchParams(params);
    if (p === 'phoi-hop') q.set('sub', 'phoi-hop'); else q.delete('sub');
    setParams(q, { replace: true });
  };
  const [locEm, setLocEm] = useState<'tat-ca' | 'cua-toi'>('tat-ca');
  const [tim, setTim] = useState('');
  /* Em đang mở lịch sử tại chỗ. */
  const [moLs, setMoLs] = useState<ReadonlySet<number>>(new Set());
  const [moHv, setMoHv] = useState<number | null>(() => Number(params.get('hv')) || null);
  /* v31 a2b: hộp mô tả + tệp của MỘT vi phạm (bấm dòng vi phạm) · panel việc của bước (danh sách việc lớp của người xem — `useViecLop`, bản đã tải). */
  const [vpMo, setVpMo] = useState<{ id: number; neo: RefObject<HTMLElement | null> } | null>(null);
  const [viecMo, setViecMo] = useState<WorkItem | null>(null);
  const [truocLop, setTruocLop] = useState<WorkItem | null>(null);   // KC-3 (critique P2-1): "‹" về việc trước
  const viecLop = useViecLop(classId);
  const chonN = useChonNhieu();
  const lo = useApi<BangLo>(chonN.bat ? `/classes/${classId}/y-thuc/lo` : null, [chonN.bat, classId]);
  const [loMo, setLoMo] = useState<{ viec: ViecLo; ids: number[] | null } | null>(null);
  const [ghiNhanKq, setGhiNhanKq] = useState<KqEm[] | null>(null);
  const [busyLo, setBusyLo] = useState(false);
  const [baoPh, setBaoPh] = useState<{ viecId: number; studentId: number; ten: string; han: string } | null>(null);
  const [duyet, setDuyet] = useState<{ id: number; thuHoi: boolean; moSan: 'duyet' | 'tu-choi' } | null>(null);
  /* TINH-HINH: hộp nhỏ Báo / Hỏi tình hình · Sửa · Ghi kết quả — neo nút vừa bấm. */
  const [hop, setHop] = useState<{ che: CheDoHop; neo: RefObject<HTMLElement | null> } | null>(null);
  const neoBao = useRef<HTMLButtonElement>(null);
  const neoHoi = useRef<HTMLButtonElement>(null);
  const [dangGhi, setDangGhi] = useState<number | null>(null);
  /* F03: em vừa "Đã xem" — hàng ở lại nhóm Mới (Hoàn tác · Xem lại), không chỉ toast. */
  const [vuaXem, setVuaXem] = useState<Record<number, { x: DongEm; ids: number[]; luc: string }>>({});
  /* Dòng Lịch sử vừa thao tác (đến từ "Xem lại") — sáng. */
  const [lsVua, setLsVua] = useState<number[]>([]);
  /* Em vừa Xác nhận xử lý: lần mới nhất của em sáng xanh. */
  const [vuaLuu, setVuaLuu] = useState<{ sid: number; luc: string } | null>(null);
  const dangXuLy = useRef<number | null>(null);

  const lamMoi = () => { board.reload(); lo.reload(); };
  const { mo: moPanel, panels } = usePanelYThuc({
    maLop: board.data?.classCode ?? null, classId,
    onDone: () => { if (dangXuLy.current) setVuaLuu({ sid: dangXuLy.current, luc: gioVnNay() }); lamMoi(); },
    roster: (roster.data ?? []).map((r: any) => ({ id: r.id, name: r.fullName, code: r.studentCode ?? null })),
  });
  /* Chỉ Xác nhận xử lý (không phải Đề xuất) làm lần mới sáng "vừa lưu". */
  const mo = (p: PanelYThuc) => { dangXuLy.current = p?.loai === 'xu-ly' && p.cheDo !== 'de-xuat' ? p.studentId : null; moPanel(p); };

  /* Việc / thông báo: `?hv=` cuộn tới em, `?mo=` mở panel đúng một lần rồi gỡ khỏi địa chỉ (quay lại không mở lại). */
  useEffect(() => {
    const hv = Number(params.get('hv')) || null;
    const moGi = params.get('mo');
    if (hv) setMoHv(hv);
    if (hv && moGi === 'xu-ly') mo({ loai: 'xu-ly', studentId: hv });
    if (hv && moGi === 'khai') mo({ loai: 'khai', studentId: hv });   // PR-VAI-a (K1-15): việc "Xác nhận cấp bậc vi phạm HV cũ"
    const xl = Number(params.get('xl')) || null;
    if (moGi === 'da-thuc-hien' && xl) mo({ loai: 'da-thuc-hien', id: xl });
    /* Rà #408 (5): đúng các em của việc "Xác nhận cấp bậc" (em mới vào web) — không phải mọi em chưa xác nhận của lớp. */
    if (moGi === 'cap-bac') {
      /* KHAI-BAC-LO: không kèm `em` → mọi em của lớp (nút "Khai / sửa cấp bậc"). */
      const em = (params.get('em') ?? '').split(',').map(Number).filter((x) => x > 0);
      setLoMo({ viec: 'cap-bac', ids: em.length ? em : null });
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

  /* OV-13d: em chưa xác nhận cấp bậc (em mới vào web) — YT-a: em nào cũng có dòng, ô chọn hiện khi Chọn nhiều. */
  const daChon = (lo.data?.em ?? []).filter((x) => chonN.chon.has(x.studentId));
  const dem = (v: ViecLo) => daChon.filter((x) => (v === 'xu-ly' ? x.xuLy : v === 'ghi-nhan' ? x.ghiNhan : x.capBac).duoc).length;
  /* Đã xem theo lô là việc ngắn: làm ngay từ thanh, không panel; Hoàn tác = Bỏ xem đúng các vi phạm vừa xem. */
  const ghiNhanLo = async () => {
    setBusyLo(true);
    const tatCa: KqEm[] = [];
    try {
      await guiTheoLo(daChon.filter((x) => x.ghiNhan.duoc).map((x) => x.studentId), CO_LO['ghi-nhan'],
        (lo) => api.post<{ em: KqEm[] }>(`/classes/${classId}/y-thuc/lo/ghi-nhan`, { studentIds: lo }), (em) => { tatCa.push(...em); setGhiNhanKq([...tatCa]); });
    } catch (e: any) { toast.push('error', e.message); } finally {
      setBusyLo(false);
      const loi = tatCa.filter((x) => !x.ok);
      if (loi.length) toast.push('error', loi.map((x) => `${x.ten}: ${x.loi ? dichChu(x.loi) : ''}`).join(' · '));
      lamMoiYThucCua({ classId, studentIds: tatCa.map((x) => x.studentId) });
      lamMoi();
    }
  };
  const hoanTacGhiNhan = async () => {
    const ok = (ghiNhanKq ?? []).filter((x) => x.ok && x.ids?.length);
    setBusyLo(true);
    const r = await Promise.allSettled(ok.map((x) => api.post(`/students/${x.studentId}/y-thuc/bo-ghi-nhan`, { violationIds: x.ids })));
    setBusyLo(false);
    if (r.some((x) => x.status === 'rejected')) toast.push('error', t('{n} HV chưa hoàn tác được — thử lại.', { n: r.filter((x) => x.status === 'rejected').length }));
    setGhiNhanKq(null);
    lamMoiYThucCua({ classId, studentIds: ok.map((x) => x.studentId) });
    lamMoi();
  };
  const okGhiNhan = (ghiNhanKq ?? []).filter((x) => x.ok);

  /* Đã xem / Bỏ xem (N34; OV-7a: bấm nhầm → vi phạm về Mới) — một hoặc nhiều vi phạm của MỘT em; nút của em đang gửi bị khoá. */
  const daXem = async (x: DongEm | null, studentId: number, ids: number[], bo = false) => {
    setDangGhi(studentId);
    try {
      await api.post(`/students/${studentId}/y-thuc/${bo ? 'bo-ghi-nhan' : 'ghi-nhan'}`, { violationIds: ids });
      lamMoiYThucCua({ classId, studentIds: [studentId] });
      setVuaXem((c) => {
        const { [studentId]: _cu, ...con } = c;
        return bo || !x ? con : { ...con, [studentId]: { x: { ...x, viPhamCho: x.viPhamCho.filter((v) => ids.includes(v.id)) }, ids, luc: gioVnNay() } };
      });
      if (bo) { toast.push('ok', t('Đã bỏ xem')); setLsVua((c) => c.filter((id) => !ids.includes(id))); }
      lamMoi();
    } catch (e: any) { toast.push('error', e.message); }
    finally { setDangGhi(null); }
  };
  const batLs = (sid: number) => setMoLs((c) => { const n = new Set(c); if (n.has(sid)) n.delete(sid); else n.add(sid); return n; });
  /* "Lịch sử của em ›" (hộp thang) · "Xem lại" (sau Đã xem): mở lịch sử của em tại chỗ rồi cuộn tới khối em. */
  const moLichSu = (sid: number) => { setMoLs((c) => new Set(c).add(sid)); requestAnimationFrame(() => cuonToi(document.getElementById(`yt-em-${sid}`))); };
  const xemLai = (sid: number, ids: number[]) => { setLsVua(ids); moLichSu(sid); };

  const khongMo = new Set((roster.data ?? []).filter((r: any) => r.xemHoSo === false).map((r: any) => r.id as number));
  const emLop = new Map(d.emLop.map((e) => [e.studentId, e]));
  const vpCua = (ids: readonly number[], du?: DongEm['viPhamCho'], vpm: Map<number, VpDong> = tra.vp) => ids.map((id): VpDong => vpm.get(id)
    ?? (() => { const v = du?.find((u) => u.id === id); return { id, ngay: v?.ngay ?? '', ten: v?.ten ?? '', skill: null, nhom: null, nguoiGhi: null, moTa: '' }; })());
  const xemXl = (id: number) => mo({ loai: 'xem', id });
  const ghiBaoPh = (sid: number, b: BaoPhLan) => setBaoPh({ viecId: b.id, studentId: sid, ten: emLop.get(sid)?.ten ?? '', han: b.han });

  /* ---------------- Lịch sử: dữ liệu đã nạp (bảng lớp cắt 150 dòng → `/students/:id/y-thuc` khi bấm) ---------------- */
  /* N126 ⑤ (đồng bộ ㉖b): Lịch sử xem HẾT — bỏ "Lộ trình | Cả lịch sử"; dòng ngoài chuỗi (`trongChuoi === false`) mờ + mã lớp (`lopCu`).
     N126 ㉖a: vi phạm "Đã xem" còn trong cửa sổ luật 3 vi phạm / 2 tuần ở khối chờ (dấu ✓) — không lặp ở Lịch sử. */
  const daXemCuaSo = (x: DongThoiGianYt) => x.loai === 'vi-pham' && x.trangThai === 'da_ghi_nhan' && !!x.xemLuc && !x.chiNhac && !x.rutLuc && !x.khongXuLy && !x.dung && conTrongCuaSoLuat3(x.ngay, homNay);
  const lsDaNap = (sid: number) => d.dongThoiGian.filter((x) => x.studentId === sid && laDongLs(x) && !daXemCuaSo(x));
  const thieuLs = (sid: number) => d.catLs && lsDaNap(sid).length < (emLop.get(sid)?.soLs ?? 0);
  const thLs = (sid: number) => d.tinhHinh.filter((x) => x.studentId === sid && x.trangThai !== 'mo');
  /*
   * Bấm tên bước (v31 a3): việc trong danh sách việc lớp của người xem → panel việc 60 % (`PanelViec`, khung N113); việc NGƯỜI KHÁC mà người xem có quyền
   * (PR4: Xác nhận xử lý · Đã thực hiện · Trả lời tình hình) → CÙNG panel việc v30, dòng dựng từ dữ liệu đã tải (`viecCuaBuoc`, 0 request) · Trao đổi với PH:
   * panel Trao đổi với PH (v30). Không quyền → tên là chữ thường.
   */
  const moRieng = (v: { loai: string; id: number; han?: string | null }, em?: EmTuyen): (() => void) | null => {
    const w = viecLop.data?.cuaToi?.find((y) => khopBuoc(v, y));
    if (w) return () => setViecMo(w);
    const moViec = (sid: number, cauHoi?: string) => () => setViecMo(viecCuaBuoc<WorkItem>(v, { em: { id: sid, ten: emLop.get(sid)?.ten ?? tra.em.get(sid)?.ten ?? '' }, lop: { id: classId, code: d.classCode }, cauHoi }));
    if (v.loai === 'xu_ly') return d.canManage ? moViec(v.id) : null;
    if (v.loai === 'da_thuc_hien') { const x = d.dongThoiGian.find((y): y is XuLyDong => y.loai === 'xu-ly' && y.id === v.id); return d.canManage && x ? moViec(x.studentId) : null; }
    if (v.loai === 'bao_ph') {
      const x = d.dongThoiGian.find((y): y is XuLyDong => y.loai === 'xu-ly' && (y.baoPh?.id === v.id || y.baoLai?.id === v.id));
      const b = x ? (x.baoPh?.id === v.id ? x.baoPh : x.baoLai) : null;
      return x && b && (b.coTheGhi || b.coTheSuaHan) ? () => ghiBaoPh(x.studentId, b) : null;
    }
    if (v.loai === 'tinh_hinh') {
      const x = d.tinhHinh.find((y) => y.id === v.id);
      if (x?.coTheTraLoi) return moViec(x.studentId, x.noiDung);
      if (x?.baoPh?.coTheGhi) return () => setBaoPh({ viecId: x.baoPh!.id, studentId: x.studentId, ten: emLop.get(x.studentId)?.ten ?? '', han: x.han ?? homNay });
    }
    /* KC-3 (N126 ①): loại khác (Meeting · Trả lại · Nhận thông tin · Phối hợp) → CÙNG panel việc từ bước (quyền máy chủ). Bốn loại trên giữ luật quyền sẵn có. */
    if (!em || v.loai === 'xu_ly' || v.loai === 'da_thuc_hien' || v.loai === 'bao_ph' || v.loai === 'tinh_hinh') return null;
    return moBuocChung(v, { ...em, ten: em.ten || (emLop.get(em.id)?.ten ?? tra.em.get(em.id)?.ten ?? ''), lop: em.lop ?? d.classCode },
      (w) => { if (viecMo && viecMo.key !== w.key) setTruocLop(viecMo); setViecMo(w); }, (chu) => toast.push('error', chu));
  };
  const moVp = (v: VpO, nut: HTMLElement) => setVpMo((c) => (c?.id === v.id ? null : { id: v.id, neo: { current: nut } }));

  /* ---------------- Ô Học viên (tên · chip bậc · "Lịch sử · n ˅" — v31 a1) ---------------- */
  /* Em chưa có vấn đề gì (không khối, không lịch sử, chưa bậc): dòng đã ghi "✓ Chưa có vi phạm" (chủ SP 12/11) — không thêm chip trùng ý (mockup v20 A1). */
  const theoEmCo = (sid: number) => d.tinhHinh.some((x) => x.studentId === sid) || d.dongThoiGian.some((x) => x.studentId === sid);
  const hvEm = (sid: number) => {
    const e = emLop.get(sid);
    const ten = e?.ten ?? tra.em.get(sid)?.ten ?? '';
    const soLs = thieuLs(sid) ? e?.soLs ?? 0 : lsDaNap(sid).length + thLs(sid).length;
    return (
      <span className="flex min-w-0 items-start gap-2">
        {chonN.bat && <OChon chon={chonN} id={sid} ten={ten} />}
        <span className="flex min-w-0 flex-col items-start gap-1.5 max-sm:w-full max-sm:flex-row max-sm:flex-wrap max-sm:items-center">
          {/* GV-CU-BO-TRO [XM-2]: người dạy bổ trợ chỉ xem lớp — em không mở được hồ sơ (roster `xemHoSo: false`) là chữ thường, không link tới 403. */}
          {khongMo.has(sid)
            ? <span className="block text-[14px] font-bold text-slate-100">{ten}</span>
            : <Link className="block text-[14px] font-bold text-slate-100 no-underline hover:text-[color:var(--accent)] hover:underline max-sm:inline-flex max-sm:min-h-[44px] max-sm:items-center" to={`/hoc-vien/${sid}?tab=y-thuc`}>{ten}</Link>}
          {/* Chủ SP 12/11: mốc viết hoa, không "Đã tới"; chưa có → "Chưa có vi phạm" — cùng `bac` với thang (TH-9). */}
          {/* v31 a1: chip bậc gọn ("RP1" · "WL2" đỏ) — chưa có bậc thì không chip (Khai bậc: ⋯ › Xác nhận / sửa cấp bậc). */}
          {e && e.bac > 0 && <ChipBac bac={e.bac} ten={ten} ngan={tenBac(e.bacNhan ?? '')}>{(dong) => <ThangEm sid={sid} ten={ten} homNay={homNay} onKhai={() => { dong(); mo({ loai: 'khai', studentId: sid }); }} onLichSu={() => { dong(); moLichSu(sid); }} />}</ChipBac>}
          {/* v31 a1: "Lịch sử · n ˅" dưới chip — cùng dáng đầu gập chung (`NutLichSuGap`). */}
          {(e?.soLs ?? 0) > 0 && <NutLichSuGap so={soLs} mo={moLs.has(sid)} nhan={ten} onClick={() => batLs(sid)} />}
        </span>
      </span>
    );
  };

  /* ---------------- Dòng Ý thức (v31 `DongYt31`, cùng dòng hồ sơ HV) ---------------- */
  type DongV = { key: string; sid: number; moc: string; nhom: { nhan: string; chua?: boolean; ds: VpO[] }[]; chu?: { nhan: string; noiDung: ReactNode };
    dxl: { nhan: string; chu: ReactNode }[]; tom: TomTuyen | null; buoc?: ReactNode; cuoi?: ReactNode };
  const toms = d.chuoiTuyen ?? [];
  const tomCua = (loai: string, khoa: string) => toms.find((x) => x.loai === loai && x.khoa === khoa) ?? null;
  const tenBac = (n: string) => bacNgan(dich(n));   // N126 ③: nhãn ngắn RP1 · WL1 · RP4+M — một hàm
  const daXemId = new Set(d.dongThoiGian.filter(daXemCuaSo).map((x) => x.id));
  const vpO = (ids: readonly number[], du?: DongEm['viPhamCho']): VpO[] => vpCua(ids, du).map((v) => ({ ...vpOCua({ ...v, soTep: tra.soTep.get(v.id) }), ...(daXemId.has(v.id) ? { daXem: true } : {}) }));
  const tvvLine = (b: BaoPhLan | null | undefined, baoLai = false): { nhan: string; chu: ReactNode } | null => !b ? null
    : { nhan: 'TVV', chu: <>{baoLai && <span className="text-dim">{t('Báo lại · đã thu hồi')} · </span>}{b.trangThai === 'xong' ? `${t('đã báo PH')} ${b.ngay ? ngay(b.ngay) : ''}`.trim() : b.trangThai === 'bo' ? t('bỏ việc') : t('chưa báo PH')}</> };
  /* Khay duyệt của Head (v31 a5–a7): Từ chối… · Duyệt — cùng panel duyệt của Hộp duyệt (`PanelDuyetXuLy`). */
  const khayDuyet = (id: number, thuHoi: boolean, ten: string) => (
    <span className="flex flex-wrap gap-2 px-4 pb-2.5 max-sm:px-3">
      <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-[30px]" aria-label={`${t('Từ chối…')} · ${ten}`} onClick={() => setDuyet({ id, thuHoi, moSan: 'tu-choi' })}>{t('Từ chối…')}</button>
      <button type="button" className="btn btn-sm btn-primary min-h-[44px] sm:min-h-[30px]" aria-label={`${thuHoi ? t('Duyệt thu hồi') : t('Duyệt')} · ${ten}`} onClick={() => setDuyet({ id, thuHoi, moSan: 'duyet' })}>{thuHoi ? t('Duyệt thu hồi') : t('Duyệt')}</button>
      <button type="button" className="link min-h-[44px] appearance-none border-0 bg-transparent px-1 text-[13px] font-semibold sm:min-h-[30px]" onClick={() => xemXl(id)}>{t('Xem')}</button>
    </span>
  );
  const nutXuLy = (sid: number, ten: string, ids?: number[], xem?: number[]) => d.canManage && (
    <span className="flex flex-wrap items-center gap-2 px-4 pb-2.5 max-sm:px-3">
      {!!xem?.length && <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-[30px]" disabled={dangGhi === sid} title={t('Đã xem, chưa cần xử lý')}
        onClick={() => void daXem(tra.em.get(sid) ?? null, sid, xem)}>{dangGhi === sid ? t('Đang lưu…') : t('Đã xem · {n}', { n: xem.length })}</button>}
      <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-[30px]" aria-label={`${t('Xác nhận xử lý')} · ${ten}`} onClick={() => mo({ loai: 'xu-ly', studentId: sid, ...(ids ? { tick: ids } : {}) })}>{t('Xác nhận xử lý')}</button>
    </span>
  );

  /* ---------------- Em còn bước chưa xong (thứ tự độ gấp: bắt buộc / quá hạn › mới › chờ QL › chờ TVV) ---------------- */
  const thuHoiCho = new Set<number>();
  const emThuHoi = [...d.nhom.da_xu_ly.filter((x) => x.thuHoi?.cho), ...d.choThuHoi];
  for (const x of emThuHoi) thuHoiCho.add(x.thuHoi!.id);
  const xls = d.dongThoiGian.filter((x): x is XuLyDong => x.loai === 'xu-ly');
  /* P1 G3-1: em chỉ quá hạn "xem" (không vi phạm bắt buộc) về nhóm Mới, giữ "Đã xem" — cùng việc "Xem vi phạm mới" của Công việc. */
  const nhomBb = [...d.nhom.qua_han.filter((x) => !quaHanChiXem('qua_han', x)).map((x) => ({ x, k: 'qua_han' as NhomEm })), ...d.nhom.bat_buoc.map((x) => ({ x, k: 'bat_buoc' as NhomEm }))];
  /* G3-14: việc Trao đổi với PH đang mở gắn với lần xử lý — cả việc "Báo lại PH" của lần đã thu hồi (cùng việc của TVV ở Công việc). */
  const phMo = (x: XuLyDong) => (x.status === 'thu_hoi' ? x.baoLai : x.baoPh) ?? null;
  const choTvv = xls.filter((x) => (x.status === 'done' || x.status === 'thu_hoi') && phMo(x)?.trangThai === 'mo' && !thuHoiCho.has(x.id));

  /*
   * Rà 11/11 G3-14: "Việc của tôi" = EM có việc của CHÍNH người xem (cùng tập Công việc "Của tôi" — dữ liệu đã nạp, không thêm request): GVCN của lớp
   * xử lý / xem / ghi Đã thực hiện · QL duyệt · người giữ Trao đổi với PH (TVV của em; em chưa có TVV → QL) ghi Trao đổi với PH.
   */
  const laGvcn = !!d.laGvcn;
  const giuPh = (sid: number, measureId: number | undefined) => { const x = measureId ? tra.xl.get(measureId) : undefined; return !!tra.em.get(sid)?.giuBaoPh && !!x && phMo(x)?.trangThai === 'mo'; };
  const viecDx = (x: (typeof d.nhom.cho_duyet)[number]) => !!x.deXuat && ((x.deXuat.status === 'cho_duyet' ? d.coTheDuyet : laGvcn) || giuPh(x.studentId, x.deXuat.id));
  const choDuyetDx = d.nhom.cho_duyet.filter((x) => x.deXuat);
  const cuaToi = new Set<number>([
    ...nhomBb.filter((o) => laGvcn && !o.x.deXuat).map((o) => o.x.studentId),   // GD-19: vi phạm Mới không còn là việc (LG-11)
    ...choDuyetDx.filter(viecDx).map((x) => x.studentId), ...emThuHoi.filter((x) => d.coTheDuyet || giuPh(x.studentId, x.thuHoi?.id)).map((x) => x.studentId),
    ...choTvv.filter((x) => giuPh(x.studentId, x.id)).map((x) => x.studentId),
    ...d.tinhHinh.filter((x) => x.trangThai === 'mo' && (x.chieu === 'tvv_gvcn' ? x.coTheTraLoi && laGvcn : !!x.baoPh?.coTheGhi && !!tra.em.get(x.studentId)?.giuBaoPh)).map((x) => x.studentId),
  ]);

  const kBb = nhomBb.map(({ x }): DongV => {
    const vp = x.viPhamCho.filter((v) => v.trangThai !== 'cho_duyet');
    /* GD-19 (mockup ⑪ K7a): bắt buộc CHỈ vì được yêu cầu → "{người} yêu cầu". */
    const yc = vp.length > 0 && vp.every((v) => v.yeuCau != null) ? [...new Set(vp.map((v) => v.yeuCau).filter(Boolean))].join(', ') : null;
    const gv = x.tuChoi ? <>{t('Head từ chối')} {tenBac(x.tuChoi.nhan)}</> : yc != null ? (yc ? t('{x} yêu cầu', { x: yc }) : t('Yêu cầu xử lý')) : <>{t('Lần này')}: <b className="font-semibold">{tenBac(x.keTiep.nhan)}</b></>;
    const tom = tomCua('vi_pham', `em${x.studentId}`);
    return { key: `bb${x.studentId}`, sid: x.studentId, moc: vp.map((v) => v.ngay).sort().pop() ?? '', nhom: [{ nhan: t('Chưa xử lý'), chua: true, ds: vpO(vp.map((v) => v.id), vp) }],
      dxl: [{ nhan: 'GVCN', chu: gv }], tom, cuoi: !tom && !x.deXuat ? nutXuLy(x.studentId, x.ten) : undefined };
  });
  const kChoQl: DongV[] = [
    ...choDuyetDx.map((x): DongV => {
      const dx = x.deXuat!;
      const xl = tra.xl.get(dx.id);
      const vpDx = x.viPhamCho.filter((v) => v.trangThai === 'cho_duyet');
      const gv = dx.status === 'da_duyet' ? t('Head đã duyệt {nhan}', { nhan: tenBac(dx.nhan) }) : t('Đề xuất {nhan} · chờ Head', { nhan: tenBac(dx.nhan) });
      const tl = tvvLine(xl?.baoPh);
      return { key: `dx${dx.id}`, sid: x.studentId, moc: xl?.ngay ?? vpDx.map((v) => v.ngay).sort().pop() ?? '', nhom: [{ nhan: t('Trong đợt xử lý'), ds: vpO(xl?.viPhamIds ?? vpDx.map((v) => v.id), x.viPhamCho) }],
        dxl: [{ nhan: 'GVCN', chu: gv }, ...(tl ? [tl] : [])], tom: tomCua('vi_pham', String(dx.id)),
        cuoi: dx.status === 'cho_duyet' && d.coTheDuyet ? khayDuyet(dx.id, false, x.ten) : undefined };
    }),
    ...emThuHoi.map((x): DongV => {
      const id = x.thuHoi!.id;
      const xl = tra.xl.get(id);
      const tl = tvvLine(xl?.baoPh);
      return { key: `th${id}`, sid: x.studentId, moc: xl?.ngay ?? '', nhom: [{ nhan: t('Trong đợt xử lý'), ds: vpO(xl?.viPhamIds ?? x.viPhamCho.map((v) => v.id), x.viPhamCho) }],
        dxl: [{ nhan: 'GVCN', chu: t('Xin thu hồi {nhan} · chờ Head', { nhan: tenBac(x.thuHoi!.nhan) }) }, ...(tl ? [tl] : [])], tom: tomCua('vi_pham', String(id)),
        cuoi: d.coTheDuyet ? khayDuyet(id, true, x.ten) : undefined };
    }),
  ];
  const kTvv = choTvv.map((x): DongV => {
    const tl = tvvLine(phMo(x), x.status === 'thu_hoi');
    return { key: `tvv${x.id}`, sid: x.studentId, moc: x.ngay, nhom: [{ nhan: t('Trong đợt xử lý'), ds: vpO(x.viPhamIds) }],
      dxl: [{ nhan: 'GVCN', chu: x.status === 'thu_hoi' ? t('Đã thu hồi') : <><b className="font-semibold">{tenBac(x.nhan)}</b> · {ngay(x.ngay)}</> }, ...(tl ? [tl] : [])],
      tom: tomCua('vi_pham', String(x.id)) };
  });
  /* TINH-HINH (mockup v20 A1 · v31 a1): tình hình còn chờ = một dòng trong khối em (cả hai chiều GV ↔ TVV); xong / rút vào lịch sử của em. */
  const thTheoEm = new Map<number, TinhHinhView[]>();
  for (const x of d.tinhHinh) (thTheoEm.get(x.studentId) ?? thTheoEm.set(x.studentId, []).get(x.studentId)!).push(x);
  const rutTh = (x: TinhHinhView) => { const moi = () => { lamMoiYThucCua({ classId }); lamMoi(); };
    void api.post(`/tinh-hinh/${x.id}/rut`, {}).then(() => { toast.hoanTac(t('Đã rút'), () => void api.post(`/tinh-hinh/${x.id}/rut/hoan-tac`, {}).then(moi, (e) => toast.push('error', e.message)), { key: `rut-th-${x.id}` }); moi(); }, (e) => toast.push('error', e.message)); };
  const dxlTh = (x: TinhHinhView) => {
    const xl = daXuLyTinhHinh(x, homNay);
    const ds: { nhan: string; chu: ReactNode }[] = [];
    if (xl.gv) ds.push({ nhan: 'GVCN', chu: xl.gv });
    if (xl.tvv) ds.push({ nhan: 'TVV', chu: xl.tvv });
    if (!ds.length) ds.push({ nhan: x.chieu === 'gv_tvv' ? 'GVCN' : 'TVV', chu: `${x.nguoiGui ?? ''} ${x.chieu === 'gv_tvv' ? t('báo') : t('hỏi')} ${ngay(x.taoLuc.slice(0, 10))}`.trim() });
    return ds;
  };
  const kTh = d.tinhHinh.filter((x) => x.trangThai === 'mo').map((x): DongV => {
    const tom = tomCua('tinh_hinh', String(x.id));
    return { key: `ti${x.id}`, sid: x.studentId, moc: x.taoLuc.slice(0, 10), nhom: [], chu: { nhan: t('Tình hình học tập'), noiDung: <NoiDungTinhHinh chu={x.noiDung} /> }, dxl: dxlTh(x), tom,
      buoc: <span className="grid gap-1">{tom ? <OBuoc31 tom={tom} moRieng={moRieng} /> : <span className="text-[13px] text-faint">–</span>}
        {x.coTheSua && <span className="flex gap-4">
          <button type="button" className="link min-h-[30px] appearance-none border-0 bg-transparent p-0 text-[13px] font-semibold max-sm:min-h-[44px]" onClick={(e) => { e.stopPropagation(); setHop({ che: { loai: 'sua', x }, neo: { current: e.currentTarget } }); }}>{t('Sửa')}</button>
          <button type="button" className="link min-h-[30px] appearance-none border-0 bg-transparent p-0 text-[13px] font-semibold max-sm:min-h-[44px]" onClick={(e) => { e.stopPropagation(); rutTh(x); }}>{t('Rút')}</button>
        </span>}</span> };
  });
  /* Nhắc nhở 7 ngày gần nhất: một dòng trong khối em (em đã có khối) — không việc, không hạn. */
  const tuNgay = addDaysIso(homNay, -6);
  const nhacGan = d.dongThoiGian.filter((x): x is Extract<DongThoiGianYt, { loai: 'vi-pham' }> => x.loai === 'vi-pham' && !!x.chiNhac && !x.rutLuc && x.ngay >= tuNgay);   // N125: vi phạm máy rút không phải nhắc nhở
  /*
   * GD-19 (PTA quyết XM-2) · v31 a1: vi phạm KHÔNG việc trong 2 tuần (Mới · "Không xử lý") — nhóm "Chưa xử lý" của lần đang mở mới nhất của em (Ngô Bảo Châu a1);
   * em không có dòng nào → một dòng riêng (+ "Trong 2 tuần: n / 3" · Đã xem · Xác nhận xử lý). Dữ liệu `dongThoiGian` đã nạp — không thêm câu.
   */
  const tuHaiTuan = dauCuaSoLuat3(homNay);   // MỘT hàm cửa sổ luật 3 vi phạm / 2 tuần (shared)
  const vpKhongViec = new Map<number, Extract<DongThoiGianYt, { loai: 'vi-pham' }>[]>();
  for (const x of d.dongThoiGian) {
    if (x.loai !== 'vi-pham' || x.chiNhac || x.dung || x.ngay < tuHaiTuan || !(x.trangThai === 'moi' || x.khongXuLy || daXemCuaSo(x))) continue;
    vpKhongViec.set(x.studentId, [...(vpKhongViec.get(x.studentId) ?? []), x]);
  }
  /* PTA rà #2541 (đồng bộ hồ sơ HV): "Chưa xử lý" (cần GVCN) tách "Đã xem trong 2 tuần" (✓, chỉ xem) — nút Đã xem / Xác nhận xử lý chỉ khi còn vi phạm cần GVCN. */
  const nhomKv = (kv: readonly Extract<DongThoiGianYt, { loai: 'vi-pham' }>[]) => {
    const cho = kv.filter((x) => !daXemCuaSo(x)), xem = kv.filter((x) => daXemCuaSo(x));
    return {
      nhom: [...(cho.length ? [{ nhan: t('Chưa xử lý'), chua: true, ds: vpO(cho.map((x) => x.id)) }] : []), ...(xem.length ? [{ nhan: t('Đã xem trong 2 tuần'), ds: vpO(xem.map((x) => x.id)) }] : [])],
      cho,
    };
  };
  const theoEm = new Map<number, DongV[]>();
  for (const r of [...kBb, ...kChoQl, ...kTvv, ...kTh]) { const ds = theoEm.get(r.sid); if (ds) ds.push(r); else theoEm.set(r.sid, [r]); }
  for (const [sid, ds] of theoEm) {
    const kv = vpKhongViec.get(sid);
    const lan = ds.filter((r) => r.nhom.length && !r.key.startsWith('bb')).sort((a, b) => b.moc.localeCompare(a.moc))[0];
    if (kv?.length && lan && !ds.some((r) => r.key.startsWith('bb'))) {
      const g = nhomKv(kv);
      lan.nhom.push(...g.nhom);
      if (g.cho.length) lan.cuoi = <>{lan.cuoi}{nutXuLy(sid, emLop.get(sid)?.ten ?? '', g.cho.map((x) => x.id), g.cho.filter((x) => x.trangThai === 'moi').map((x) => x.id))}</>;
      vpKhongViec.delete(sid);
    }
    for (const x of nhacGan.filter((n) => n.studentId === sid)) {
      ds.push({ key: `nn${x.id}`, sid, moc: x.ngay, nhom: [], chu: { nhan: t('Nhắc nhở'), noiDung: <span className="inline-flex items-center gap-1.5"><span className="text-xs tabular-nums text-dim">{ngay(x.ngay).slice(0, 5)}</span>{x.nhom || x.viPham}</span> },
        dxl: [], tom: null, buoc: <span className="text-[13px] text-dim">{t('Không cần làm gì')}</span> });
    }
  }
  const dongKhongViec = (sid: number): DongV | null => {
    const ds = vpKhongViec.get(sid);
    if (!ds?.length) return null;
    const kx = ds.find((x) => x.khongXuLy)?.khongXuLy ?? null;
    const soHai = d.dongThoiGian.filter((x) => x.loai === 'vi-pham' && x.studentId === sid && !x.chiNhac && !x.dung && x.ngay >= tuHaiTuan && x.trangThai !== 'da_xu_ly' && x.trangThai !== 'cho_duyet').length;
    const g = nhomKv(ds);
    return { key: `kv${sid}`, sid, moc: '', nhom: g.nhom,
      dxl: kx ? [{ nhan: 'GVCN', chu: <span className="text-dim">{t('Không xử lý · {ngay}', { ngay: ngay(kx.luc.slice(0, 10), homNay) })} · «{kx.lyDo}»</span> }] : [],
      tom: null, buoc: <span className="text-xs text-slate-400">{t('Trong 2 tuần:')} <b className="font-semibold tabular-nums text-slate-100">{soHai}</b> / 3</span>,
      cuoi: g.cho.length ? nutXuLy(sid, emLop.get(sid)?.ten ?? '', g.cho.map((x) => x.id), g.cho.filter((x) => x.trangThai === 'moi').map((x) => x.id)) || undefined : undefined };
  };
  const veDong = (r: DongV) => (
    <DongYt31 key={r.key} tom={r.tom} cuoi={r.cuoi}
      vanDe={<OVanDe nhom={r.nhom} dangMo={vpMo?.id ?? null} onMo={moVp} chu={r.chu} />}
      daXuLy={<ODaXuLy31 dong={r.dxl} />}
      buoc={r.buoc ?? (r.tom ? <OBuoc31 tom={r.tom} moRieng={moRieng} /> : <span className="text-[13px] text-faint">–</span>)} />
  );

  /* ---------------- Lịch sử của em — bảng 4 cột (v31 `.ls31`, cùng hồ sơ HV) ---------------- */
  const gopTen = (ds: readonly string[]) => [...ds.reduce((m, x) => m.set(x, (m.get(x) ?? 0) + 1), new Map<string, number>())].map(([k, n]) => (n > 1 ? `${k} ×${n}` : k)).join(', ');
  const NUT_LS = 'appearance-none border-0 bg-transparent p-0 text-left text-[13px] font-medium text-[color:var(--text)] underline-offset-2 hover:underline max-sm:min-h-11';
  const dongLs = (rows: DongThoiGianYt[], sid: number, vpm: Map<number, VpDong>): DongLs31[] => [
    ...rows.filter((x) => !daXemCuaSo(x)).map((x): DongLs31 => {
      if (x.loai === 'vi-pham') {
        const ten = x.mon ? `${x.nhom || x.viPham} · ${x.mon}` : x.nhom || x.viPham;
        return { key: `v${x.id}`, ngay: x.ngay, vua: lsVua.includes(x.id), baoPh: null, cu: x.trongChuoi === false ? x.lopCu ?? '' : undefined,
          viPham: <button type="button" className={NUT_LS} aria-expanded={vpMo?.id === x.id} onClick={(e) => moVp(vpOCua({ ...(vpm.get(x.id) ?? { id: x.id, ngay: x.ngay, ten: x.viPham, nhom: x.nhom, skill: null }), soTep: x.soTep }), e.currentTarget)}>{ten}</button>,
          daXuLy: x.rutLuc ? <span className="text-dim">{t('Đã rút · GV không phản hồi')} · {ngay(x.rutLuc.slice(0, 10))}</span>
            : x.chiNhac ? <span className="text-dim">{t('Nhắc nhở')}</span>
            : x.khongXuLy ? <span className="text-dim">{t('Không xử lý · {ngay}', { ngay: ngay(x.khongXuLy.luc.slice(0, 10)) })} · «{x.khongXuLy.lyDo}»</span>
            : x.trangThai === 'moi' ? <span className="text-dim">–</span>
            : <span className="text-dim">{x.xemBoi ? `${t('Đã xem')} · ${x.xemBoi}` : t('Đã xem')}</span> };
      }
      const b = x.baoPh;
      return { key: `x${x.id}`, ngay: x.ngay, cu: x.trongChuoi === false ? rows.flatMap((y) => (y.loai === 'vi-pham' && x.viPhamIds.includes(y.id) && y.lopCu ? [y.lopCu] : []))[0] ?? '' : undefined,
        viPham: <button type="button" className={NUT_LS} title={t('Xem lần xử lý')} onClick={() => xemXl(x.id)}>{gopTen(x.viPhamIds.length ? vpCua(x.viPhamIds, undefined, vpm).map((v) => v.nhom || v.ten) : x.tenViPham) || t('{n} vi phạm', { n: x.soViPham })}</button>,
        bac: x.status === 'thu_hoi' ? null : tenBac(x.nhan),
        daXuLy: <span>{x.status === 'thu_hoi' ? t('Đã thu hồi') : x.nguoi}{x.soTep ? <span className="text-dim"> · {t('{soTep} tệp', { soTep: x.soTep })}</span> : null}</span>,
        baoPh: b?.trangThai === 'xong' && b.ngay ? { ngay: b.ngay } : b?.trangThai === 'mo' ? t('chưa báo') : null };
    }),
    ...thLs(sid).map((x): DongLs31 => {
      const xl = daXuLyTinhHinh(x, homNay);
      return { key: `th${x.id}`, ngay: x.taoLuc.slice(0, 10), viPham: <span className="grid gap-0.5"><span className="text-xs font-semibold text-faint">{t('Tình hình học tập')}</span><NoiDungTinhHinh chu={x.noiDung} /></span>,
        daXuLy: <span className="inline-flex flex-wrap gap-1.5">{xl.gv}{xl.tvv}</span>, baoPh: x.baoPh?.trangThai === 'xong' && x.baoPh.lan ? { ngay: x.baoPh.lan.ngay } : null };
    }),
  ].sort((a, b) => b.ngay.localeCompare(a.ngay));
  const khungLs = (sid: number) => (
    <div className="border-t px-4 py-3 max-sm:px-3" style={{ borderColor: 'var(--line)', background: 'var(--bg)' }}>
      {thieuLs(sid) ? <LsTai sid={sid} ve={(rows) => <BangLs31 dong={dongLs(rows, sid, vpTu(rows))} />} />
        : <BangLs31 dong={dongLs(lsDaNap(sid), sid, tra.vp)} />}
    </div>
  );

  /* ---------------- Danh sách: em còn bước (khối) rồi các em khác theo tên (dòng gọn) ---------------- */
  const timChu = tim.trim().toLocaleLowerCase('vi');
  const hien = (sid: number) => (!timChu || (emLop.get(sid)?.ten ?? '').toLocaleLowerCase('vi').includes(timChu)) && (locEm === 'tat-ca' || cuaToi.has(sid));
  const emCho = [...theoEm.entries()].filter(([sid]) => hien(sid));
  const emKhac = d.emLop.filter((e) => !theoEm.has(e.studentId) && hien(e.studentId));
  const dauNhom = (chu: string, dem: string, i?: ReactNode) => (
    <div className="flex flex-wrap items-baseline gap-x-2.5 pb-2 pt-4">
      <h3 className="m-0 text-[14px] font-bold text-slate-100">{chu}</h3><span className="text-[13px] tabular-nums text-slate-400">{dem}</span>{i && <span className="-ml-1 self-center">{i}</span>}
    </div>
  );

  const tenPhoiHop = thuong ? t('Phối hợp') : t('Phối hợp SOS');
  const nutGhi = d.canRecord && <button type="button" className="btn btn-primary h-9 max-sm:order-first max-sm:h-11 max-sm:flex-1" onClick={() => mo({ loai: 'ghi', studentId: 0 })}>{t('+ Vi phạm / Nhắc nhở')}</button>;
  const batChon = () => { chonN.batTat(); setGhiNhanKq(null); };

  return (
    /* v31 a1: không thẻ bọc ngoài — tab con, thanh lọc, khối HV nằm thẳng trong tab lớn (như mockup). */
    <MoViecBuoc.Provider value={moRieng}>
    <section className="[container-type:inline-size]">
      <h2 className="sr-only">{t('Ý thức & Phối hợp')}</h2>
      {/* Mockup v20 A1 · v31 a1: MỘT tab lớn, hai tab nhỏ (chủ SP 12/11) — giữ khung cũ. */}
      <TabNho value={phan} onChange={setPhan}
        muc={[{ key: 'vi-pham', nhan: t('Tình hình học tập / Ý thức'), ngan: t('Tình hình / Ý thức') }, { key: 'phoi-hop', nhan: tenPhoiHop, so: coord.data?.pendingCount ?? null }]} />
      <div className="flex flex-wrap items-center gap-2.5 py-3">
        {phan === 'vi-pham' && (
          <>
            <ChipLoc ariaLabel={t('Lọc học viên')} value={locEm} onChange={setLocEm}
              muc={[{ key: 'tat-ca', nhan: t('Tất cả'), so: d.emLop.length }, { key: 'cua-toi', nhan: t('Việc của tôi'), so: cuaToi.size }]} />
            <input type="search" className="field h-9 w-[200px] py-1 max-sm:h-11 max-sm:w-full" aria-label={t('Tìm HV')} placeholder={t('Tìm HV')} autoComplete="off" value={tim} onChange={(e) => setTim(e.target.value)} />
          </>
        )}
        <span className="ml-auto flex flex-wrap items-center gap-2 max-sm:order-first max-sm:ml-0 max-sm:w-full">
          {phan === 'phoi-hop' ? (
            <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" aria-pressed={includeDone} onClick={() => setIncludeDone((v) => !v)}>
              {includeDone ? t('Chỉ lượt chưa xong') : t('Hiện lượt đã xong')}
            </button>
          ) : (
            <>
              {chonN.bat && <span className="text-[13px] font-semibold text-[color:var(--accent)]">✓ {t('Chọn nhiều')}</span>}
              {/* TINH-HINH: GV / QL báo tình hình cho TVV; TVV hỏi GVCN. */}
              {d.coTheBao && <button ref={neoBao} type="button" className="btn h-9 max-sm:h-11 max-sm:flex-1"
                onClick={() => setHop({ neo: neoBao, che: { loai: 'bao', em: [], chonThem: d.emLop.map((e) => ({ id: e.studentId, ten: e.ten, tvv: e.tvv })) } })}>{t('Báo tình hình')}</button>}
              {d.coTheHoi && !d.coTheBao && <button ref={neoHoi} type="button" className="btn h-9 max-sm:h-11 max-sm:flex-1"
                onClick={() => setHop({ neo: neoHoi, che: { loai: 'hoi', em: null, ds: d.emLop.map((e) => ({ id: e.studentId, ten: e.ten })), gvcn: d.gvcn } })}>{t('Hỏi tình hình')}</button>}
              {nutGhi}
              {/* Mockup v20: Khai / sửa cấp bậc · Chọn nhiều vào ⋯ (thao tác giữ nguyên). */}
              {d.canManage && (
                <MenuDong lopNut="btn h-9 min-w-[36px] max-sm:h-11 max-sm:min-w-[44px]" muc={[
                  { key: 'cap-bac', nhan: t('Xác nhận / sửa cấp bậc'), onChon: () => setLoMo({ viec: 'cap-bac', ids: null }) },
                  { key: 'chon-nhieu', nhan: chonN.bat ? t('Tắt chọn nhiều') : t('Chọn nhiều'), onChon: batChon },
                ]} />
              )}
            </>
          )}
        </span>
      </div>

      {phan === 'phoi-hop' ? (
        /* v31 a4 (Q2, N91): mỗi HV một dòng SOS · lượt + chuỗi chấm · Đang ở … · hạn — bấm dòng bung Tuyến (việc chính "SOS · {HV}" + việc con ghi ở panel); bỏ form tại dòng và lô Xác nhận. */
        <div className="overflow-clip rounded-[10px] border [&>*:first-child]:border-t-0" style={{ borderColor: 'var(--line)', background: 'var(--surface)' }}>
          {coord.error ? <LoiTaiNho chu={t('Không tải được Phối hợp.')} onRetry={coord.reload} className="px-4 py-3" />
            : !coord.data ? <div className="px-4 py-3"><Skeleton rows={3} /></div>
            : !coord.data.rows.length ? <p className="m-0 px-4 py-3 text-sm text-dim">{includeDone ? t('Chưa có lượt Phối hợp SOS.') : t('Không có lượt nào chưa xong.')}</p>
            : coord.data.rows.map((r) => {
              const tom = coord.data!.chuoiTuyen?.[r.attemptId];
              const ten = (
                /* N126 ⑤ (#41): tên một dòng, chip SOS + lượt dòng dưới — mọi HV cùng chỗ (trước: tên dài đẩy chip xuống, tên ngắn chip cạnh tên → lên xuống); như chip bậc dưới tên ở tab Ý thức. */
                <span className="grid justify-items-start gap-1">
                  {khongMo.has(r.studentId) ? <span>{r.studentName}</span> : <Link className="text-[color:var(--text)] no-underline hover:text-[color:var(--accent)] hover:underline" to={`/hoc-vien/${r.studentId}?tab=y-thuc&sub=phoi-hop`}>{r.studentName}</Link>}
                  <span className="inline-flex items-center gap-2">
                    {r.sosLevel !== null && <ChipSos muc={r.sosLevel} kyNang={r.kyNangNgan} hienKyNang={false} dot={`MT${r.attemptNo}`} ten={r.studentName} tinh />}
                    <span className="text-xs font-medium text-dim">{r.nhanDot ?? `MT${r.attemptNo}`}</span>
                  </span>
                </span>
              );
              return tom ? <DongLuot31 key={r.attemptId} ten={ten} tom={tom} />
                : <div key={r.attemptId} className="flex min-h-12 items-center gap-4 border-t px-4 py-2 text-sm max-sm:px-3" style={{ borderColor: 'var(--line)' }}><b className="font-semibold">{ten}</b><span className="text-[13px] text-dim">{t('{label} việc xong', { label: r.summary.label })}</span></div>;
            })}
        </div>
      ) : !d.emLop.length ? (
        <div className="p-4"><Empty title={t('Lớp chưa có học viên')} /></div>
      ) : !emCho.length && !emKhac.length ? (
        <div className="p-4">
          <Empty title={locEm === 'cua-toi' && !timChu ? t('Không có việc Ý thức nào của bạn ở lớp này') : t('Không HV nào khớp')}
            action={<button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" onClick={() => { setLocEm('tat-ca'); setTim(''); }}>{t('Xem tất cả {n} HV', { n: d.emLop.length })}</button>} />
        </div>
      ) : (
        <div className="pb-4">
          {/* v31 a1: đầu cột Học viên · Vấn đề · Đã xử lý ⓘ · Bước đang làm · Hạn (thẳng cột dòng trong khối HV). */}
          <div className="hidden pt-1 [@container(min-width:900px)]:grid [@container(min-width:900px)]:grid-cols-[200px_minmax(0,1fr)]">
            <span className="px-4 text-xs font-semibold text-faint">{t('Học viên')}</span>
            <span className="[container-type:inline-size]"><DauCot31 /></span>
          </div>
          {emCho.length > 0 && (
            <>
              {dauNhom(t('Chưa xong'), t('{n} HV', { n: emCho.length }),
                <NutLuat label={t('Thứ tự')}>{t('HV còn bước chưa xong lên trước: bắt buộc / quá hạn → mới → chờ Head → chờ TVV → tình hình. Còn lại theo tên.')}</NutLuat>)}
              <div className="grid gap-2.5">
                {emCho.map(([sid, ds]) => (
                  <KhoiEm key={sid} id={`yt-em-${sid}`} ten={emLop.get(sid)?.ten ?? ''} hv={hvEm(sid)} mo={moHv === sid}
                    cuoi={moLs.has(sid) && khungLs(sid)}>
                    {ds.map(veDong)}
                  </KhoiEm>
                ))}
              </div>
            </>
          )}
          {emKhac.length > 0 && (
            <>
              {dauNhom(emCho.length ? t('Các HV khác') : t('Các HV'), t('{n} HV · không có vi phạm chờ · theo tên', { n: emKhac.length }))}
              <div className="grid gap-2.5">
                {emKhac.map((e) => {
                  const kv = dongKhongViec(e.studentId);
                  return (
                    <KhoiEm key={e.studentId} id={`yt-em-${e.studentId}`} ten={e.ten} hv={hvEm(e.studentId)} mo={moHv === e.studentId} gon={!kv}
                      cuoi={moLs.has(e.studentId) && khungLs(e.studentId)}>
                      {kv ? veDong(kv) : (
                        <p className="m-0 flex min-h-12 items-center px-4 py-2.5 text-sm text-dim max-sm:px-3">
                          <span aria-hidden className="text-ok">✓&nbsp;</span>{e.soLs > 0 ? t('Không có vi phạm chờ') : t('Chưa có vi phạm')}
                          {nhacGan.some((x) => x.studentId === e.studentId) && <span className="ml-2">· {t('{n} nhắc nhở · không việc chờ', { n: nhacGan.filter((x) => x.studentId === e.studentId).length })}</span>}
                        </p>
                      )}
                    </KhoiEm>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}

      <ThanhChonNhieu chon={chonN}
        viec={[
          { key: 'xu-ly', nhan: t('Xác nhận xử lý · {n}', { n: dem('xu-ly') }), chinh: true, tat: !dem('xu-ly') },
          { key: 'cap-bac', nhan: t('Xác nhận cấp bậc · {n}', { n: dem('cap-bac') }), tat: !dem('cap-bac') },
        ]}
        onViec={(k) => (k === 'ghi-nhan' ? void ghiNhanLo() : setLoMo({ viec: k as ViecLo, ids: [...chonN.chon] }))}
        dongTren={okGhiNhan.length ? (
          <>
            <span className="font-semibold text-ok">✓ {t('Đã xem {so} vi phạm · {n} HV', { so: okGhiNhan.reduce((s, x) => s + (x.ids?.length ?? 0), 0), n: okGhiNhan.length })}</span>
            <span className="flex-1" />
            <NutChu disabled={busyLo} onClick={() => void hoanTacGhiNhan()}>{t('Hoàn tác')}</NutChu>
          </>
        ) : undefined} />
      {vpMo && (
        <HopNeo neo={vpMo.neo} nhan={t('Chi tiết vi phạm')} onNgoai={() => setVpMo(null)}>
          {(() => {
            /* v31 a2b: đầu hộp — vi phạm · môn, ngày · người ghi, ✕ (Esc / bấm ngoài cũng đóng). */
            const v = tra.vp.get(vpMo.id);
            return (
              <div className="flex items-start gap-2">
                <span className="grid min-w-0 gap-0.5">
                  <b className="text-sm font-bold text-[color:var(--text)]">{v?.ten ?? ''}</b>
                  <span className="text-xs text-dim">{[v?.ngay ? ngay(v.ngay) : null, v?.nguoiGhi].filter(Boolean).join(' · ')}</span>
                </span>
                <button type="button" className="btn btn-sm ml-auto h-8 w-8 shrink-0 justify-center p-0 max-sm:h-11 max-sm:w-11" aria-label={t('Đóng')} onClick={() => setVpMo(null)}>✕</button>
              </div>
            );
          })()}
          <ChiTietViPham violationId={vpMo.id} onSua={(vv) => { setVpMo(null); mo({ loai: 'sua', v: vv, studentName: tra.vp.get(vpMo.id)?.ten ?? '' }); }}
            onDaXoa={() => { setVpMo(null); lamMoi(); }} onMoXuLy={(id) => { setVpMo(null); xemXl(id); }} />
        </HopNeo>
      )}
      {loMo && (
        <LoYThucPanel classId={classId} lop={d.classCode} viec={loMo.viec} studentIds={loMo.ids}
          onClose={() => setLoMo(null)} onDone={lamMoi} />
      )}
      {baoPh && (
        /* Trao đổi với PH tại chỗ (TVV / QL ghi; GVCN sửa hạn) — cùng panel với Công việc. */
        <PanelBaoPhTvv key={baoPh.viecId}
          it={{ viecId: baoPh.viecId, studentId: baoPh.studentId, studentName: baoPh.ten, due: baoPh.han, classCode: d.classCode } as WorkItem}
          onDong={() => setBaoPh(null)} onDaLam={lamMoi} onTiep={null} />
      )}
      {viecMo && <QuayLaiPanel.Provider value={truocLop ? { nhan: tenBoEm(truocLop), khoa: truocLop.key, onClick: () => { setViecMo(truocLop); setTruocLop(null); } } : null}>
        <PanelViec key={viecMo.key} it={viecMo} onDong={() => { setViecMo(null); setTruocLop(null); }} onDaLam={() => { viecLop.reload(); lamMoi(); }} onTiep={null} /></QuayLaiPanel.Provider>}
      {hop && <HopTinhHinh neo={hop.neo} che={hop.che} homNay={homNay} onDong={() => setHop(null)} onXong={lamMoi} />}
      {duyet && <PanelDuyetXuLy {...duyet} onDong={() => setDuyet(null)} onXong={(chu) => { if (chu) toast.push('ok', dich(chu)); setDuyet(null); lamMoiYThucCua({ classId }); lamMoi(); }} />}
      {panels}
    </section>
    </MoViecBuoc.Provider>
  );
}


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
        {hv?.canManage && <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" onClick={onKhai}>{t('Xác nhận / sửa cấp bậc')}</button>}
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
