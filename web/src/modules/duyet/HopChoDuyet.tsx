import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useSearchParams } from 'react-router-dom';
import { ApiError, api, invalidate } from '../../lib/api.ts';
import { useApi } from '../../lib/useApi.ts';
import { toastDaHuyQd } from '../../lib/huyQuyetDinh.ts';
import { useToast } from '../../ui/Toast.tsx';
import { BoLocDoan, Empty, ErrorState, Skeleton } from '../../ui/ui.tsx';
import { MenuDong } from '../../ui/MenuDong.tsx';
import { BangDaXuLy } from './BangDaXuLy.tsx';
import { NutLuat } from '../../ui/NutLuat.tsx';
import { ChipHan } from '../../ui/Nhan.tsx';
import { ChipSos } from '../../ui/ChipSos.tsx';
import { ChonLop } from '../../ui/ChonLop.tsx';
import { KhungPanel, boChuRoi } from '../../ui/KhungPanel.tsx';
import { HopBoChu } from '../../ui/Drawer.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { NganCase } from '../students/NganCaseLuoi.tsx';
import { useSession } from '../../lib/session.tsx';
import { TheYeuCau, dongPhuYc } from './TheYeuCau.tsx';
import { DsDuyet, catHien, theoNhom, type LenhDong } from './DsDuyet.tsx';
import { useManHinh } from '../../ui/TheDong.tsx';
import { LichSuYeuCau } from './LichSuYeuCau.tsx';
import { useViecVuaSinh } from '../congViec/khoVuaSinh.ts';
import {
  LOAI_YC_META, PHAN_LOAI_CAN_QUYET, PHAN_LOAI_LABEL, TRAN_HANG_LOAT, chiaLo, chonHet, chonMot, laPhanLoai, tomTatKetQuaHangLoat, tuChoiChungDuoc, laDaXuLy, tenTheYc, theDangXem, theKeTiep, locTimYeuCau, loiLyDoTuChoi, nhanThe, ngayNgan,
  type KhoaChip, type LoaiYeuCau, type TheYeuCauDto, type ViecSinh,
} from '@shared/domain/index.ts';
import { NutXemThem } from '../../ui/PhanTrang.tsx';

type Hop = { the: TheYeuCauDto[]; theDaXuLy?: TheYeuCauDto | null; dem: Record<KhoaChip, number>; demBiet: number; homNay: string; lopDangLoc?: { id: number; code: string } | null; khacChiNhanh?: number };

/** `?the=12` → cuộn tới thẻ, viền nhấn 2 giây. Dùng chung hộp và Yêu cầu của tôi. */
const KHONG: TheYeuCauDto[] = [];
/** PR-LUI-a2: Từ chối nhiều gửi theo lô (mỗi thẻ ~16 câu SQL) — một request ≤ 200 câu. */
const LO_TU_CHOI = 6;

export function useTheNhanManh(ds: TheYeuCauDto[] | undefined, theGoc?: number | null): number | null {
  const [params] = useSearchParams();
  const the = theGoc !== undefined ? theGoc : Number(params.get('the')) || null;
  const [nhan, setNhan] = useState<number | null>(null);
  useEffect(() => {
    if (!the || !ds?.some((x) => x.id === the)) return;
    document.getElementById(`the-${the}`)?.scrollIntoView({ block: 'center' });
    setNhan(the);
    const t = setTimeout(() => setNhan(null), 2000);
    return () => clearTimeout(t);
  }, [the, ds]);
  return nhan;
}

/**
 * CÔNG VIỆC › CHỜ BẠN DUYỆT (PR-DUYET, M8, Q27-3 → AUDIT-UI B6, chủ SP 08/11: MỘT nơi làm việc — trang "Chờ duyệt" riêng đã bỏ, hộp là tab của Công việc).
 * 42c (khung v75 màn 5): hàng lọc một dòng (tìm · loại · lớp · Chờ duyệt | Đã xử lý). Bộ lọc trên URL (`xem` · `phan` · `lop` · `qua-han`; `cn` = chi nhánh của
 * Công việc), chữ tìm thì không; link cũ `/cong-viec/cho-duyet?…` giữ nguyên nghĩa. Dưới hàng lọc: danh sách trái, thẻ đang xem bên phải; Đã xử lý là một bảng.
 * Duyệt hàng loạt (PR-GVb D01/Q-B): chỉ ở Chờ duyệt, cùng MỘT loại `hangLoat`, tối đa `TRAN_HANG_LOAT`; kết quả một câu.
 */
export function HopChoDuyet({ phamVi, khuLoc, gon, dau, onDem }: {
  /** AUDIT-UI B6: ô hàng lọc hết bề ngang dưới hàng tab của Công việc (không có → vẽ ngay trên danh sách). */
  khuLoc?: HTMLElement | null;
  /** Không còn dùng (v24 H1: duyệt mở TẠI DÒNG, không panel phải) — giữ để chỗ gọi cũ không đổi. */
  khuPanel?: HTMLElement | null;
  /** PR-05 (B1-01): phạm vi (`usePhamViDuyet` / `phamViChoDuyet`) — '' mọi chi nhánh trong quyền · `branchId=n` · `cuaToi=1`; CÙNG tham số với số trên tab / ô Tổng quan. */
  phamVi: string;
  /** PANEL TỔNG QUAN (chủ SP 25/11): CHÍNH danh sách này trong panel — chỉ thẻ đang chờ, không hàng lọc, không đọc / ghi bộ lọc trên địa chỉ trang; `dau` = thẻ mở sẵn. */
  gon?: boolean;
  dau?: number | null;
  /** 42c: số của đúng danh sách đang lọc, cho đầu trang; `null` = chưa tải xong. */
  onDem?: (d: { n: number; quaHan: number; daXuLy: boolean } | null) => void;
}) {
  const toast = useToast(), moVuaSinh = useViecVuaSinh();
  const [params, setParams] = useSearchParams();
  const thamXem = gon ? null : params.get('xem');
  /* N206 Q1: bỏ thẻ Báo Head — link cũ `?xem=de-biet` về Chờ duyệt. */
  const xem = thamXem === 'da-xu-ly' ? thamXem : 'cho';
  /* Phân loại lọc ở Chờ duyệt và Đã xử lý; Báo QL chỉ có một phân loại. */
  const phan = !gon && laPhanLoai(params.get('phan')) && params.get('phan') !== 'bao-len' ? (params.get('phan') as KhoaChip) : 'tat-ca';
  /* PR-S4F #5: `?lop=` — từ badge "n chờ duyệt" của một lớp, hoặc ô "Lớp ▾". */
  const lopId = gon ? null : Number(params.get('lop')) || null;
  /* PR-VAI-a (Q17): `?qua-han=1` — từ số "k quá hạn" của dải Chờ duyệt ở Tổng quan. */
  const quaHan = !gon && params.get('qua-han') === '1' && xem !== 'da-xu-ly';
  /* C-2 (bảng kê 25/11): đổi bộ lọc làm `url` đổi → gập mọi dòng, bỏ chọn, xoá lý do Từ chối nhiều. Còn ô lý do đang mở thì HỎI trước ("Bỏ chữ đang gõ?"), không mất chữ âm thầm. */
  const [choDoi, setChoDoi] = useState<{ chay: () => void; nut: string } | null>(null);
  const [lanBo, setLanBo] = useState(0);   // bỏ chữ rồi thì thẻ bên phải dựng lại, dù danh sách mới vẫn còn thẻ đó
  const hoiTruocKhiDoi = (chay: () => void, nut = t('Bỏ chữ, đổi bộ lọc')) => { if (dangChu.size > 0 || !!lyDoTc?.trim()) setChoDoi({ chay: () => { setDangO(new Set()); setDangChu(new Set()); setLanBo((n) => n + 1); chay(); }, nut }); else { if (dangO.size) setDangO(new Set()); chay(); } };   // K7-L08: hỏi khi có chữ, ô còn trống thì đi luôn
  const setParam = (k: string, v: string | null) => hoiTruocKhiDoi(() => {
    const next = new URLSearchParams(params);
    if (v) next.set(k, v); else next.delete(k);
    next.delete('the');
    setParams(next, { replace: true });
  });
  /* Một chip đổi `xem` (+ `phan`): Báo QL không chia loại. */
  const chonLoc = (x: typeof xem, p: KhoaChip | null) => hoiTruocKhiDoi(() => {
    const next = new URLSearchParams(params);
    if (x === 'cho') next.delete('xem'); else next.set('xem', x);
    if (p && p !== 'tat-ca') next.set('phan', p); else next.delete('phan');
    next.delete('the');
    setParams(next, { replace: true });
  });
  /* Link cũ `?phan=bao-len` / `?xem=de-biet` (thông báo cũ) → Chờ duyệt, không gãy (N206 Q1 bỏ thẻ Báo Head). */
  useEffect(() => {
    if (params.get('phan') !== 'bao-len' && params.get('xem') !== 'de-biet') return;
    const next = new URLSearchParams(params); if (params.get('phan') === 'bao-len') next.delete('phan'); next.delete('xem');
    setParams(next, { replace: true });
  }, [params, setParams]);

  const qs = new URLSearchParams({ hop: 'cho-duyet' });
  if (phan !== 'tat-ca') qs.set('phanLoai', phan);
  if (xem !== 'cho') qs.set('xem', xem);
  for (const [k, v] of new URLSearchParams(phamVi)) qs.set(k, v);
  if (lopId) qs.set('lop', String(lopId));
  if (quaHan) qs.set('quaHan', '1');
  /* DUYET-QL: dòng mở ra xin chip SOS + dòng điểm + số Lịch sử (PANEL-MC, +1 câu `latestAttempts`, Lịch sử đếm trong câu đọc thẻ). */
  qs.set('boiCanh', '1');
  const theTuLink = gon ? dau ?? null : Number(params.get('the')) || null;
  if (theTuLink && xem === 'cho') qs.set('the', String(theTuLink));   // N305 ⑤: thẻ đã xử lý → máy chủ trả trạng thái (`theDaXuLy`)
  const url = `/yeu-cau?${qs}`;
  const { data, loading, error, reload } = useApi<Hop>(url, [url]);
  /* Mở từ chuông (`?the=12`) mà thẻ không còn trong danh sách đang xem (đã có người xử lý / tự đóng / khác chi nhánh đang lọc). */
  const theMo = theTuLink ? data?.the.find((x) => x.id === theTuLink) ?? null : null;

  /* Hàng loạt: một loại một lúc (luật ở `chonMot` / `chonHet`). */
  const [chon, setChon] = useState<Set<number>>(new Set());
  const [busy, setBusy] = useState(false);
  /* PR-LUI-a2: Từ chối nhiều — hàng lý do chung mở ngay trong thanh chọn. `null` = đang đóng. */
  const [lyDoTc, setLyDoTc] = useState<string | null>(null);
  const [tcDaBam, setTcDaBam] = useState(false);
  /* Lỗi 7: thẻ lỗi của lần gửi lô gần nhất (id → lý do, hiện ngay dưới dòng) · `canDoiSoat` = lô trước lỗi (một phần / mạng): lần gửi kế tiếp đọc lại
     trạng thái máy chủ TRƯỚC (`idsGui`). Không khoá nút chờ tải lại — tải lại lỗi (mất mạng) thì nút vẫn bấm được (PTA rà #2144 ①). */
  const [loiThe, setLoiThe] = useState<ReadonlyMap<number, string>>(new Map());
  const canDoiSoat = useRef(false);
  useEffect(() => { setChon(new Set()); setLoiThe(new Map()); }, [url]);
  useEffect(() => { if (!chon.size) { setLyDoTc(null); setTcDaBam(false); } }, [chon.size]);
  /* 42c: ô tìm lọc trên danh sách đã tải, 0 request. */
  const [tim, setTim] = useState('');
  /* Mở thẻ khác từ chuông: chữ tìm cũ không được che thẻ đó. */
  useEffect(() => { if (theTuLink) setTim(''); }, [theTuLink]);
  const dsTai = data?.the ?? KHONG;
  const ds = useMemo(() => locTimYeuCau(dsTai, tim), [dsTai, tim]);
  /* Dòng đã tích mà bị tìm khuất thì bỏ tích: không gửi thứ không nhìn thấy. */
  useEffect(() => { setChon((s) => { const con = new Set([...s].filter((id) => ds.some((y) => y.id === id))); return con.size === s.size ? s : con; }); }, [ds]);
  const nQua = data ? ds.filter((y) => y.trangThai === 'cho' && !!y.hanDuyet && y.hanDuyet < data.homNay).length : 0;
  useEffect(() => { onDem?.(data ? { n: ds.length, quaHan: nQua, daXuLy: xem === 'da-xu-ly' } : null); }, [data, ds.length, nQua, xem]);   // eslint-disable-line react-hooks/exhaustive-deps
  /* C-6: sau khi danh sách tải lại (lô lỗi mạng giữa chừng, người khác vừa xử lý) chỉ giữ thẻ CÒN chờ — không để id ma trong thanh chọn. */
  useEffect(() => {
    if (!data) return;
    const cho = new Set(data.the.filter((x) => x.trangThai === 'cho').map((x) => x.id));
    setChon((s) => { const con = new Set([...s].filter((id) => cho.has(id))); return con.size === s.size ? s : con; });
    canDoiSoat.current = false;   // lỗi 7: đã đối soát với máy chủ — thẻ người khác vừa xử lý đã rời lựa chọn
  }, [data]);
  const macDinh = gon ? 5 : 20;
  const [soHien, setSoHien] = useState(macDinh);
  const loaiChon = useMemo(() => (ds.find((x) => chon.has(x.id))?.loai ?? null) as LoaiYeuCau | null, [ds, chon]);
  /* CV-LOI (A1-14): "Chọn hết" chỉ lấy thẻ ĐANG HIỆN — không duyệt thẻ chưa đọc sau "Xem thêm". */
  const dsChonHet = useMemo(() => catHien(ds, soHien), [ds, soHien]);   // PR-05 (B1-11): = thẻ đang hiện
  const tcDuoc = useMemo(() => tuChoiChungDuoc(ds.filter((x) => chon.has(x.id))), [ds, chon]);   // N362 mục 11: Đề xuất PA từ chối chung khi cùng kỹ năng + lớp
  const nHet = loaiChon ? chonHet(dsChonHet, loaiChon).size : 0;
  /* Đã xử lý không chia nhóm: cắt thẳng theo thời gian. */
  const cat = (n: number) => (xem === 'cho' ? catHien(ds, n) : ds.slice(0, n));
  const dsHien = xem === 'cho' ? dsChonHet : cat(soHien);
  const biCatTran = !!loaiChon && ds.filter((x) => x.loai === loaiChon && x.hangLoat && x.trangThai === 'cho').length > TRAN_HANG_LOAT;
  const choHangLoat = xem === 'cho';
  const [ngan, setNgan] = useState<number | null>(null);
  /* v24 H1: dòng nào đang mở tại chỗ · dòng nào có ô lý do / trả lời đang mở (khoá nút, không gập — không mất chữ đang gõ) · lệnh vừa bấm ở nút của dòng. */
  const [mo, setMo] = useState<ReadonlySet<number>>(new Set());
  const [dangO, setDangO] = useState<ReadonlySet<number>>(new Set());
  const [lenh, setLenh] = useState<LenhDong | null>(null);
  const soLenh = useRef(0);
  useEffect(() => { setMo(new Set()); setLenh(null); setChonThe(null); }, [url]);
  const [dangChu, setDangChu] = useState<ReadonlySet<number>>(new Set());   // Đợt 71c: dòng có chữ chưa gửi (kể cả ô vừa Esc)
  const doiTap = (id: number, d: boolean) => (s: ReadonlySet<number>) => { if (s.has(id) === d) return s; const n = new Set(s); if (d) n.add(id); else n.delete(id); return n; };
  const datO = (id: number, d: boolean, chu: boolean) => { setDangO(doiTap(id, d)); setDangChu(doiTap(id, chu)); };
  const [dangGui, setDangGui] = useState<ReadonlySet<number>>(new Set());
  const { session } = useSession();
  const nhanId = useTheNhanManh(data?.the, gon ? dau ?? null : undefined);
  const boMo = (id: number) => { setMo((s) => { const n = new Set(s); n.delete(id); return n; }); setLenh((l) => (l?.id === id ? null : l)); };
  /* `?the=` từ chuông / Tổng quan: mở sẵn đúng dòng (kể cả thẻ nằm sau "Xem thêm"). */
  useEffect(() => {
    if (!theTuLink || !data) return;
    const i = data.the.findIndex((x) => x.id === theTuLink);
    if (i < 0) return;
    setSoHien((n) => Math.max(n, i + 1));
    setMo((s) => (s.has(theTuLink) ? s : new Set(s).add(theTuLink)));
  }, [theTuLink, data]);

  const xong = () => { reload(); invalidate('/yeu-cau/dem'); };
  /* 42c (khung v75 màn 5): rộng ≥ 1100 px → danh sách trái, MỘT thẻ mở bên phải. Đang gõ dở thì không đổi kiểu khi kéo cửa sổ (gắn lại thẻ là mất chữ). */
  const rong = useManHinh('(min-width: 1100px)'), kieu = useRef(rong);
  if (!dangO.size && !dangChu.size) kieu.current = rong;   // chữ vừa Esc cũng nằm trong thẻ
  const haiCot = !gon && xem === 'cho' && kieu.current;
  const thuTu = useMemo(() => theoNhom(dsHien), [dsHien]);
  /* Thẻ đang xem (`theDangXem`): đang gõ dở hay mở panel con thì giữ nguyên; danh sách tải lại nền không đổi thẻ còn trong danh sách. */
  const [chonThe, setChonThe] = useState<number | null>(null);
  const [khoaNut, setKhoaNut] = useState(false);
  const theGiu = useRef<TheYeuCauDto | null>(null), choVe = useRef<number | null>(null), henKhoa = useRef<number | undefined>(undefined);
  const theXem = !haiCot ? null : theDangXem({ giu: !!theGiu.current && (dangO.has(theGiu.current.id) || dangChu.has(theGiu.current.id)), cu: theGiu.current, chon: chonThe, link: theTuLink, ds, dau: thuTu[0] ?? null, daXuLy: data?.theDaXuLy });
  if (theXem) theGiu.current = theXem;
  useEffect(() => () => window.clearTimeout(henKhoa.current), []);
  const khoaMotNhip = () => { setKhoaNut(true); window.clearTimeout(henKhoa.current); henKhoa.current = window.setTimeout(() => setKhoaNut(false), 500); };
  /* Thẻ đổi mà không phải do bấm dòng (thẻ cũ rời danh sách, Hoàn tác, chuông): khoá nút nửa giây, trước khi vẽ — cú bấm đang dở không rơi vào HV khác. */
  const idHien = useRef<number | null>(null), vuaBam = useRef<number | null>(null);
  useLayoutEffect(() => {
    const cu = idHien.current, nay = theXem?.id ?? null;
    idHien.current = nay;
    if (cu != null && nay != null && cu !== nay && vuaBam.current !== nay) {
      khoaMotNhip();
      if (chonThe != null) setChonThe(nay);   // thẻ cũ có về lại danh sách cũng không nhảy ngược
    }
    vuaBam.current = null;
  }, [theXem?.id]);   // eslint-disable-line react-hooks/exhaustive-deps
  /* Thẻ mới chen lên đầu đẩy thẻ đang xem quá "Xem thêm": dòng của nó vẫn hiện bên trái. */
  useEffect(() => { const i = theXem ? ds.findIndex((y) => y.id === theXem.id) : -1; if (i >= 0) setSoHien((n) => Math.max(n, i + 1)); }, [data, theXem?.id]);   // eslint-disable-line react-hooks/exhaustive-deps
  /* Quyết xong một hay nhiều thẻ: mở thẻ kế, con trỏ bàn phím về DÒNG của nó, khoá nút nửa giây (bấm đúp không duyệt luôn thẻ kế). */
  const sangTheKe = (vuaXong: readonly number[]) => {
    if (!theXem || !vuaXong.includes(theXem.id)) return;
    const ke = theKeTiep(thuTu.map((y) => y.id), vuaXong);
    setChonThe(ke); khoaMotNhip();
    setTimeout(() => document.querySelector<HTMLElement>(`#the-${ke} .dyc2-mo`)?.focus({ preventScroll: true }), 0);
  };
  const doiCho = (id: number, ve: boolean) => { if (ve) choVe.current = id; else sangTheKe([id]); };
  /* Hoàn tác: thẻ về danh sách thì mở lại đúng thẻ đó (chữ tìm đang che thì xoá chữ tìm). Chỉ tính lần tải đầu sau Hoàn tác, lần sau không kéo trang về nữa. */
  useEffect(() => {
    const id = choVe.current;
    choVe.current = null;
    if (id == null || dangO.size || !dsTai.some((y) => y.id === id)) return;
    if (!ds.some((y) => y.id === id)) setTim('');
    setChonThe(id);
  }, [data]);   // eslint-disable-line react-hooks/exhaustive-deps
  const bamCot = (y: TheYeuCauDto) => { if (y.id !== theXem?.id) hoiTruocKhiDoi(() => { setDangO(new Set()); setDangChu(new Set()); setChonThe(y.id); vuaBam.current = y.id; }, t('Bỏ chữ, mở thẻ này')); };
  const lamMoi = () => { invalidate('/yeu-cau'); invalidate('/my-work'); invalidate('/cases'); invalidate('/tong-quan'); };
  /* Quyết ở phần mở (TheYeuCau đã báo toast): gập dòng, tải lại danh sách. */
  const xongDong = (id: number) => { boMo(id); xong(); };
  const bamDong = (y: TheYeuCauDto) => {
    if (dangO.has(y.id)) return;   // đang soạn lý do: gập sẽ mất chữ — Huỷ / Gửi / Esc trước
    if (mo.has(y.id)) { if (dangChu.has(y.id)) setChoDoi({ chay: () => boMo(y.id), nut: t('Bỏ chữ, đóng') }); else boMo(y.id); } else setMo((s) => new Set(s).add(y.id));
  };
  /* Huỷ quyết định vừa bấm (loại máy chủ cho huỷ — cùng đường "Huỷ quyết định" của Đã xử lý). */
  const huyQd = async (id: number) => {
    if (dangGui.has(id)) return false;
    setDangGui((s) => new Set(s).add(id));
    try {
      await api.post(`/yeu-cau/${id}/huy-quyet-dinh`);
      lamMoi();
      doiCho(id, true);
      toastDaHuyQd(toast, id, xong);   // thay toast "Hoàn tác (n)" của cùng yêu cầu
      xong();
      return true;
    } catch (e: any) {
      toast.push('error', e instanceof ApiError ? e.message : t('Mất kết nối, chưa huỷ được. Kiểm tra mạng rồi bấm lại.'));
      return false;
    } finally { setDangGui((s) => { const x = new Set(s); x.delete(id); return x; }); }
  };
  /* Nút "Duyệt" trơn của dòng: quyết ngay tại dòng; toast "✓ Đã duyệt · … · Hoàn tác" (loại cho huỷ — cờ `coTheHuy` của máy chủ). */
  const duyetNgay = async (y: TheYeuCauDto) => {
    if (dangGui.has(y.id)) return;   // chặn theo TỪNG dòng: bấm Duyệt hai dòng liền nhau thì cả hai được gửi
    setDangGui((s) => new Set(s).add(y.id));
    try {
      const kq = await api.post<{ coTheHuy?: boolean; viecSinh?: ViecSinh[] }>(`/yeu-cau/${y.id}/duyet`, {});
      lamMoi();
      const chu = t('Đã duyệt: {tieuDe}', { tieuDe: y.tieuDe });
      if (moVuaSinh(kq?.viecSinh, { chu, hoan: kq?.coTheHuy ? () => huyQd(y.id) : undefined })) return;
      if (kq?.coTheHuy) toast.hoanTac(chu, () => { void huyQd(y.id); }, { key: `yc-${y.id}` }); else toast.push('ok', chu);
    } catch (e: any) {
      /* Chủ SP 07/11 (mục 7): thẻ đã xử lý / chết — báo trung tính, danh sách làm mới (`xong`). */
      if (laDaXuLy(e)) { toast.push('info', e.message); lamMoi(); return; }   // PR-05 (B1-16): câu máy chủ ghi ai đã quyết, quyết gì, lúc nào
      toast.push('error', e instanceof ApiError ? e.message : t('Mất kết nối, chưa lưu gì. Kiểm tra mạng rồi bấm lại.'));
    } finally { setDangGui((s) => { const x = new Set(s); x.delete(y.id); return x; }); xong(); }
  };
  /* Nút Từ chối / Duyệt / Trả lời của dòng. Dòng đang mở: gửi lệnh cho phần mở (cùng đường cũ, giữ tick "Nhờ TVV báo lại PH"). Dòng đóng: Duyệt trơn quyết ngay,
     còn lại mở dòng ra với ô / bước tương ứng. */
  const bamNut = (y: TheYeuCauDto, loai: LenhDong['loai']) => {
    const lenhMoi = { id: y.id, loai, n: ++soLenh.current };
    if (mo.has(y.id)) return setLenh(lenhMoi);
    const coBuoc = y.loai === 'lich_thi' || !!y.duLieu?.canGhiChu || !!y.duLieu?.moPanelChuyenLop;
    if (loai === 'duyet' && !coBuoc) return void duyetNgay(y);
    setMo((s) => new Set(s).add(y.id));
    setLenh(lenhMoi);
  };
  /* Lỗi 7: một câu tổng (toast) + lý do TỪNG thẻ ngay dưới dòng; thẻ lỗi GIỮ trong lựa chọn (cùng chữ lý do Từ chối) để "Thử lại" chỉ gửi chúng.
     Chủ SP 07/11 (mục 7): thẻ đã được xử lý (người khác / tự đóng) và thẻ không còn (404) không phải lỗi — chỉ đếm trong câu tổng, rời lựa chọn.
     Trước lần gửi kế tiếp: danh sách tải lại (`xong` → effect `data`); chưa về / tải lỗi thì `idsGui` tự đọc lại một lần lúc bấm. */
  /* Đợt 61 ý 67: Hoàn tác cả lô = Huỷ quyết định từng thẻ, thẻ quyết sau huỷ trước. */
  const huyNhieu = async (ids: number[], tong: number) => {
    let n = 0, loi = '';
    for (const id of [...ids].reverse()) {
      try { await api.post(`/yeu-cau/${id}/huy-quyet-dinh`); n++; } catch (e: any) { loi ||= e instanceof ApiError ? e.message : t('Mất kết nối, chưa huỷ được. Kiểm tra mạng rồi bấm lại.'); }
    }
    lamMoi(); xong();
    toast.push(loi ? 'error' : 'ok', [t('Đã hoàn tác {ok}/{n}', { ok: n, n: tong }), loi].filter(Boolean).join(' · '));
  };
  const baoKetQua = (viec: 'duyet' | 'tu-choi', ok: number, loi: { id: number; loi: string; ma: number }[], huy: number[]) => {
    const giu = loi.filter((l) => l.ma !== 404 && !laDaXuLy({ status: l.ma, message: l.loi }));
    const cau = tomTatKetQuaHangLoat(viec, ok, loi), hoan = () => { void huyNhieu(huy, ok); };
    if (huy.length && !loi.length) toast.hoanTac(cau, hoan);
    else toast.push(giu.length ? 'error' : loi.length ? 'info' : 'ok', cau, huy.length ? { hanhDong: { nhan: t('Hoàn tác'), onBam: hoan }, ms: 7000 } : undefined);
    setLoiThe(new Map(giu.map((l) => [l.id, dich(l.loi)])));
    setChon(new Set(giu.map((l) => l.id)));
    if (giu.length) canDoiSoat.current = true;
  };
  /** Id gửi lô: bình thường = lựa chọn; sau lô lỗi mà danh sách chưa tải lại được → đọc trạng thái máy chủ, chỉ gửi thẻ CÒN chờ. `null` = không đọc được (đã báo). */
  const idsGui = async (): Promise<number[] | null> => {
    if (!canDoiSoat.current) return [...chon];
    try {
      const m = await api.get<Hop>(url);
      const cho = new Set(m.the.filter((x) => x.trangThai === 'cho').map((x) => x.id));
      const con = [...chon].filter((id) => cho.has(id));
      canDoiSoat.current = false;
      if (con.length !== chon.size) setChon(new Set(con));
      return con;
    } catch (e: any) {
      toast.push('error', e instanceof ApiError ? e.message : t('Không đọc lại được danh sách — kiểm tra mạng rồi bấm lại.'));
      return null;
    }
  };
  const duyetNhieu = async () => {
    if (busy || !chon.size) return;
    setBusy(true);
    try {
      const ids = await idsGui();
      if (!ids?.length) return;
      const r = await api.post<{ ok: number[]; loi: { id: number; loi: string; ma: number }[]; huyDuoc: number[] }>('/yeu-cau/duyet-nhieu', { ids });
      invalidate('/yeu-cau'); invalidate('/my-work'); invalidate('/cases'); invalidate('/tong-quan');   // SL1 (A7-14): số "Chờ duyệt n" + dải
      baoKetQua('duyet', r.ok.length, r.loi, r.huyDuoc);
      sangTheKe(r.ok);
      xong();
    } catch (e: any) {
      toast.push('error', e instanceof ApiError ? e.message : t('Mất kết nối giữa chừng — danh sách đã làm mới để thấy thẻ nào đã xong.'));
      invalidate('/yeu-cau'); invalidate('/my-work'); invalidate('/cases'); invalidate('/tong-quan');
      canDoiSoat.current = true; xong();
    } finally { setBusy(false); }
  };
  const tuChoiNhieu = async () => {
    setTcDaBam(true);
    if (busy || !chon.size || loiLyDoTuChoi(lyDoTc)) return;
    setBusy(true);
    try {
      /* Lô 6 thẻ mỗi request (~21 câu SQL mỗi thẻ, Case nhiều PA nhiều hơn → ≤ 200 câu, kịp trần 10 s). Lô lỗi mạng giữa chừng: báo, làm mới để thấy thẻ nào đã xong. */
      const ids = await idsGui();
      if (!ids?.length) return;
      const r = { ok: [] as number[], loi: [] as { id: number; loi: string; ma: number }[], huyDuoc: [] as number[] };
      for (const lo of chiaLo(ids, LO_TU_CHOI)) {
        const k = await api.post<typeof r>('/yeu-cau/tu-choi-nhieu', { ids: lo, lyDo: (lyDoTc ?? '').trim() });
        r.ok.push(...k.ok); r.loi.push(...k.loi); r.huyDuoc.push(...k.huyDuoc);
        /* Lô sau lỗi mạng: thẻ của lô đã xong rời lựa chọn ngay — bấm lại chỉ gửi phần chưa gửi (chữ lý do giữ nguyên). */
        setChon((s) => { const n = new Set(s); for (const id of k.ok) n.delete(id); return n; });
      }
      invalidate('/yeu-cau'); invalidate('/my-work'); invalidate('/cases'); invalidate('/tong-quan');
      baoKetQua('tu-choi', r.ok.length, r.loi, r.huyDuoc);
      sangTheKe(r.ok);
      xong();
    } catch (e: any) {
      toast.push('error', e instanceof ApiError ? e.message : t('Mất kết nối giữa chừng — danh sách đã làm mới để thấy thẻ nào đã xong.'));
      invalidate('/yeu-cau'); invalidate('/my-work'); invalidate('/cases'); invalidate('/tong-quan');
      canDoiSoat.current = true; xong();
    } finally { setBusy(false); }
  };
  const dem = data?.dem;
  /* Thẻ ở cột phải giữ được chữ đang gõ khi bị tìm khuất; mở tại dòng hay lý do Từ chối nhiều thì không, phải hỏi trước. */
  const doiTim = (v: string) => { if ((!haiCot && dangChu.size > 0) || !!lyDoTc?.trim()) hoiTruocKhiDoi(() => setTim(v)); else setTim(v); };
  const chonCua = (y: TheYeuCauDto) => (choHangLoat && y.hangLoat && y.trangThai === 'cho' ? {
    checked: chon.has(y.id), onChange: (v: boolean) => setChon((s) => chonMot(ds, s, y.id, v)),
  } : null);
  /* "Lớp ▾": lớp có trong danh sách đã nạp (không gọi thêm) + lớp đang lọc. */
  const dsLop = useMemo(() => {
    const m = new Map<number, string>();
    for (const y of dsTai) if (y.lopId != null && y.lop) m.set(y.lopId, y.lop);
    if (lopId && data?.lopDangLoc) m.set(data.lopDangLoc.id, data.lopDangLoc.code);
    return [...m].sort((a, b) => a[1].localeCompare(b[1], 'vi', { numeric: true }));
  }, [dsTai, lopId, data]);
  const xemDaXuLy = () => chonLoc('da-xu-ly', null);
  const coLoc = !!tim.trim() || phan !== 'tat-ca' || !!lopId || quaHan;
  const boLoc = () => hoiTruocKhiDoi(() => {
    setTim('');
    const next = new URLSearchParams(params);
    for (const k of ['phan', 'lop', 'qua-han', 'the']) next.delete(k);
    setParams(next, { replace: true });
  });
  /* 42c (khung v75 màn 5): một hàng: ô tìm · Mọi loại ▾ · Mọi lớp ▾ · Chờ duyệt | Đã xử lý. */
  const hangLoc = (
    <div role="group" aria-label={t('Lọc yêu cầu')} data-hd="cd-loc" className="flex flex-wrap items-center gap-2">
      <label className="cv-tim dyc-tim relative w-[240px]">
        <span className="sr-only">{t('Tìm HV, lớp, yêu cầu')}</span>
        <svg aria-hidden viewBox="0 0 16 16" className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 fill-none stroke-current text-dim" strokeWidth={1.6} strokeLinecap="round"><circle cx="7" cy="7" r="4.5" /><path d="m10.5 10.5 3 3" /></svg>
        <input type="search" value={tim} onChange={(e) => doiTim(e.target.value)} placeholder={t('Tìm HV, lớp, yêu cầu')} className="field h-9 w-full pl-8 text-[14px]"
          onKeyDown={(e) => { if (e.key === 'Escape' && tim) { e.preventDefault(); doiTim(''); } }} />
      </label>
      {/* K3-23 (PR-20a): phân loại số 0 ẩn, trừ loại đang chọn (luật "ít bộ lọc"). */}
      <MenuDong canhTrai chu={phan === 'tat-ca' ? t('Mọi loại') : PHAN_LOAI_LABEL[phan]} lopNut={`btn h-9 ${phan === 'tat-ca' ? '' : 'nut-loc-dang'}`}
        muc={[{ key: 'tat-ca' as KhoaChip, nhan: t('Mọi loại') }, ...PHAN_LOAI_CAN_QUYET.map((k) => ({ key: k as KhoaChip, nhan: PHAN_LOAI_LABEL[k] }))]
          .filter((c) => c.key === 'tat-ca' || phan === c.key || dem?.[c.key] !== 0)
          .map((c) => ({ ...c, dangChon: phan === c.key, so: dem?.[c.key], onChon: () => chonLoc(xem, c.key) }))} />
      {(dsLop.length > 0 || lopId) && (
        /* GD-5 (R5.2 #50): ô lọc có tìm — lớp có thẻ trong danh sách (suy từ dòng đã nạp + lớp đang lọc, không gọi thêm). */
        <ChonLop className="w-[130px] shrink-0" gon ariaLabel={t('Lọc theo lớp')} macDinhTrong={t('Mọi lớp')} value={lopId ? Number(lopId) : null}
          onChange={(v) => setParam('lop', v ? String(v) : null)}
          ds={dsLop.map(([id, ma]) => { const n = dsTai.filter((y) => y.lopId === id && y.trangThai === 'cho').length; return { id, ma, ...(n ? { phu: t('{n} thẻ chờ', { n }) } : {}) }; })} />
      )}
      {quaHan && (
        <button type="button" className="nut-loc nut-loc-dang" title={t('Bỏ lọc quá hạn')} onClick={() => setParam('qua-han', null)}>
          {t('Quá hạn')} · <span className="tabular-nums">{ds.length}</span> <span aria-hidden>✕</span>
        </button>
      )}
      <span className="ml-auto"><BoLocDoan v8 ariaLabel={t('Trạng thái')} value={xem} onChange={(k) => chonLoc(k, phan)}
        muc={[{ key: 'cho' as const, nhan: t('Chờ duyệt') }, { key: 'da-xu-ly' as const, nhan: t('Đã xử lý') }]} /></span>
    </div>
  );
  /* v24 H1: thanh chọn nhiều — "Đã chọn n · Bỏ chọn · Duyệt n yêu cầu" (tick đầu = chọn / bỏ hết thẻ cùng loại đang hiện).
     Đợt 71c (K7-L20): thanh nằm đè lên đề mục đầu danh sách (cao 0), tích ô đầu thì các dòng đứng yên; đang ghi lý do chung mới chiếm chỗ. */
  const thanhChon = chon.size > 0 && (
    <div className="dyc-thanh" data-ly-do={lyDoTc !== null || undefined}>
        <div className="dyc-lo shadow-lg">
          <input type="checkbox" aria-label={t('Chọn tất cả')} disabled={busy} checked={!!loaiChon && chon.size === nHet} ref={(el) => { if (el) el.indeterminate = chon.size > 0 && chon.size < nHet; }}
            onChange={(e) => setChon(e.target.checked && loaiChon ? chonHet(dsChonHet, loaiChon) : new Set())} />
          <span className="min-w-0 flex-1 truncate tabular-nums">
            {t('Đã chọn {n}', { n: chon.size })}{(biCatTran || loaiChon) && <span className="text-dim"> · {biCatTran ? t('Tối đa {n} một lần', { n: TRAN_HANG_LOAT }) : LOAI_YC_META[loaiChon!]?.nhan ?? ''}</span>}
          </span>
          <span className="dyc-phai">
            <button type="button" className="btn btn-sm" onClick={() => setChon(new Set())} disabled={busy}>{t('Bỏ chọn')}</button>
            {loaiChon && LOAI_YC_META[loaiChon]?.kieuNut === 'duyet-tu-choi' && (
              <button type="button" className="btn btn-sm" aria-pressed={lyDoTc !== null} disabled={busy} aria-label={t('Từ chối {n} yêu cầu', { n: chon.size })}
                onClick={() => { if (!tcDuoc && lyDoTc === null) { toast.push('info', t('Từ chối chung: cùng kỹ năng, cùng lớp')); return; } setLyDoTc(lyDoTc === null ? '' : null); setTcDaBam(false); }}>{t('Từ chối')}</button>
            )}
            <button type="button" className="btn btn-sm btn-primary" onClick={duyetNhieu} disabled={busy || lyDoTc !== null} aria-label={t('Duyệt {n} yêu cầu', { n: chon.size })}>
              {busy && lyDoTc === null ? t('Đang duyệt…') : t('Duyệt')}
            </button>
          </span>
          {lyDoTc !== null && (
            <div className="w-full space-y-1.5 border-t py-2.5" style={{ borderColor: 'var(--line)' }}>
              <label className="block">
                <span className="mb-1.5 block text-[13px] font-semibold text-[color:var(--text)]">{t('Lý do từ chối (người gửi sẽ đọc)')}<span aria-hidden className="text-bad"> *</span></span>
                <textarea className="field w-full max-w-[640px]" rows={3} maxLength={2000} autoFocus aria-label={t('Lý do từ chối')} value={lyDoTc} aria-invalid={tcDaBam && !!loiLyDoTuChoi(lyDoTc)}
                  onChange={(e) => setLyDoTc(e.target.value)} />
              </label>
              {tcDaBam && loiLyDoTuChoi(lyDoTc) && <span className="block text-xs text-late">{loiLyDoTuChoi(lyDoTc)}</span>}
              <div className="flex gap-2">
                <button type="button" className="btn" disabled={busy} onClick={() => { setLyDoTc(null); setTcDaBam(false); }}>{t('Huỷ')}</button>
                <button type="button" className="btn btn-primary" disabled={busy || !tcDuoc} onClick={() => void tuChoiNhieu()}>
                  {busy ? t('Đang từ chối…') : t('Gửi từ chối {n}', { n: chon.size })}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
  );
  if (error) return <ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} />;
  return (
    <div className={`space-y-3${gon ? ' dyc-panel pt-3' : ''}`}>
      {gon ? null : khuLoc ? createPortal(hangLoc, khuLoc) : hangLoc}

      {/* Thẻ mở từ chuông không còn trong danh sách đang xem (đã xử lý / tự đóng / khác bộ lọc). */}
      {theTuLink && data && !theMo && !(haiCot && data.theDaXuLy) && (
        <div className="card flex flex-wrap items-center gap-2 px-4 py-3 text-sm text-slate-300" role="status">
          <span className="min-w-0 flex-1">{data.theDaXuLy ? [data.theDaXuLy.trangThai === 'tu_choi' ? t('Đã từ chối') : nhanThe(data.theDaXuLy).chu, data.theDaXuLy.nguoiDuyet, data.theDaXuLy.xuLyLuc ? ngayNgan(data.theDaXuLy.xuLyLuc) : null].filter(Boolean).join(' · ')
            : t('Yêu cầu vừa mở không còn trong danh sách này.')}</span>
          {xem !== 'da-xu-ly' && <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-[32px]" onClick={xemDaXuLy}>{t('Xem ở Đã xử lý')}</button>}
          <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-[32px]" onClick={() => setParam('the', null)}>{t('Đóng')}</button>
        </div>
      )}
      {loading && !data && <div className="card px-4 py-3"><Skeleton rows={4} /></div>}
      {data && ds.length === 0 && (
        <div className="card px-4 py-6">
          <Empty title={coLoc ? t('Không có yêu cầu nào khớp') : xem === 'cho' ? t('Đã duyệt hết') : t('Chưa có yêu cầu nào được xử lý trong 30 ngày')}
            action={coLoc && !gon ? <button type="button" className="btn" onClick={boLoc}>{t('Bỏ lọc')}</button> : undefined} />
        </div>
      )}
      <div className={haiCot ? 'dyc2' : 'space-y-3'}>
      <div className="min-w-0 space-y-3">
      {thanhChon}
      {dsHien.length > 0 && xem === 'da-xu-ly' && (
        <BangDaXuLy ds={dsHien} mo={mo} dangHuy={dangGui} nhanId={nhanId} onBam={bamDong} onHuy={(id) => void huyQd(id)} onXong={xongDong} onO={datO} />
      )}
      {dsHien.length > 0 && xem === 'cho' && (
        <DsDuyet dangXem={haiCot ? theXem?.id ?? null : undefined} ds={dsHien} tatCa={ds} mo={mo} dangO={dangO} nhanId={nhanId} lenh={lenh} dangGui={dangGui} toi={session?.user?.id ?? null} chon={chonCua} loi={loiThe}
          onBam={haiCot ? bamCot : bamDong} onNut={bamNut} onXong={(id) => xongDong(id)} onThemPa={setNgan}
          onO={datO} />
      )}
      {data && (ds.length > dsHien.length || dsHien.length > cat(macDinh).length || (!!data.khacChiNhanh && !gon)) && (
        /* V8-CV: chân danh sách — Xem thêm · n ở chi nhánh khác · Xem › (AUDIT-UI B6: bỏ "Mở hộp duyệt ›" — hộp là chính tab này). */
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-1 text-[13px]">
          {(ds.length > dsHien.length || dsHien.length > cat(macDinh).length) && (
            <NutXemThem gon n={cat(soHien + 10).length - dsHien.length} mo={ds.length <= dsHien.length} donVi={t('yêu cầu')}
              onBam={() => setSoHien((n) => (ds.length > dsHien.length ? n + 10 : macDinh))} />
          )}
          {!!data.khacChiNhanh && !gon && (
            <span className="text-dim">{t('{n} yêu cầu ở chi nhánh khác', { n: data.khacChiNhanh })} · <button type="button"
              className="link appearance-none border-0 bg-transparent p-0 font-semibold max-sm:inline-block max-sm:py-3" onClick={() => setParam('cn', 'tat-ca')}>{t('Xem ›')}</button></span>
          )}
        </div>
      )}
      </div>
      {theXem && (
        <div className="dyc2-phai">
          <TheYeuCau key={`${theXem.id}:${lanBo}`} cot yc={theXem} khoa={khoaNut} onXong={xong} onDoiCho={doiCho} onThemPa={setNgan} onO={(d, c) => datO(theXem.id, d, c)} />
          {theXem.trangThai !== 'cho' && <button type="button" className="btn btn-sm mt-3" onClick={xemDaXuLy}>{t('Xem ở Đã xử lý')}</button>}
          {(theXem.soLichSu ?? 0) > 0 && <LichSuYeuCau id={theXem.id} n={theXem.soLichSu ?? 0} />}
        </div>
      )}
      </div>

      {ngan && <NganCase caseId={ngan} viec="them-pa" onClose={() => setNgan(null)} onChanged={xong} />}
      {choDoi && <HopBoChu viec={t('Lý do')} nut={choDoi.nut} onO={() => setChoDoi(null)} onBo={() => { const f = choDoi.chay; setChoDoi(null); f(); }} />}
    </div>
  );
}

type MoSan = 'duyet' | 'tu-choi' | 'tra-loi';

/** PANEL DUYỆT ở tab Ý thức của lớp: tên thẻ ở đầu panel, thân là thẻ (N241: trang phía sau mờ tối, bấm ra ngoài thì đóng; 42c: cùng khối nút · Người gửi · Hạn và khung với cột phải của trang Duyệt). */
export function PanelDuyet({ yc, moSan, onDong, onXong, onThemPa }: {
  yc: TheYeuCauDto; moSan?: MoSan; onDong: () => void; onXong: (id: number, chu?: string, huy?: boolean, soLichSu?: number) => void; onThemPa?: (caseId: number) => void;
}) {
  return (
    <KhungPanel hd="duyet" tieuDe={[dich(tenTheYc(yc)[0]), yc.hocVien].filter(Boolean).join(' · ')} dau={{ dong2: dongPhuYc(yc) }} onDong={onDong}>
      <TheYeuCau yc={yc} panel moSan={moSan} onXong={onXong} onThemPa={onThemPa} />
      <LichSuYeuCau id={yc.id} n={yc.soLichSu ?? 0} />
    </KhungPanel>
  );
}
