import { Suspense, useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { api, invalidate, invalidateGop } from '../../lib/api.ts';
import { useToast } from '../../ui/Toast.tsx';
import { quenBanXem, useApi } from '../../lib/useApi.ts';
import { fmtBand } from '../../lib/format.ts';
import { lazyTai } from '../../lib/taiLaiManh.ts';
import { taoHangLuu } from '../../lib/luuChac.ts';
import { bamCa, bamMuc, dungBanMoiBc, formDauBc, giuCuaToiBc, jsonBc, luiNhapBc, nhanKiaBc, phimDai, roiHvBc, rongBc, suaNhapBc, type NhapBc } from '../../lib/nhapBc.ts';
import { HangTab } from '../../ui/HangTab.tsx';
import { ErrorState, Skeleton } from '../../ui/ui.tsx';
import { HaiBan } from '../../ui/HaiBan.tsx';
import { ChonNguoi } from '../../ui/PeoplePicker.tsx';
import { ChuLuu, type TtLuu } from '../../ui/KhuonViec.tsx';
import { ODiem } from '../../ui/ODiem.tsx';
import { NgaySinh } from './TenEm.tsx';
import { tenViet } from './NguoiVietBc.tsx';
import { useDienThoai } from '../../ui/TheDong.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { useSession } from '../../lib/session.tsx';
import { ghiQuyCheMo } from '../../lib/hdNgCanh.ts';
import { ChuDich } from '../../ui/ChuDich.tsx';
import { CacTruong, LichSuGap, lucNgan, type Truong } from '../../ui/LichSuThayDoi.tsx';
import {
  INTERVENTION_KIND_LABEL, MUC_BC, DIEM_CHU_TOI_DA, chuBc, chuCuaPhan, docDiemSua, gioVnHm, kqDiemBc, nhanCachXuLy, nhanMucBc, nhanOChu, oTrongBc, phanDu, tenOTrong, thieuBc, quyCheBaoCaoPh, thangCuaDot, tieuChiPhan, trongBc, tuanLich,
  type BanGhiBc, type ChuDaGhi, type ChuDaGhiEm, type DiemGocBc, type DuLieuChuDaGhi, type InterventionKind, type MucBc, type NguoiViet, type PhanBc,
} from '@shared/domain/index.ts';
import { boDau } from '@shared/huongDan/kieu.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { KhungPanel } from '../../ui/KhungPanel.tsx';
import { NganCase } from '../students/NganCaseLuoi.tsx';
import { CumThamKhao, type ChuThamKhaoBc } from './CumThamKhao.tsx';

const YThucHv = lazyTai(() => import('../yThuc/StudentYThucSection.tsx').then((m) => ({ default: m.StudentYThucSection })));

export type OBc = 'du' | 'nhap' | null;
export type EmPhan = { id: number; ten: string; dob?: string | null; banGhi: BanGhiBc | null; du: boolean; mucTruoc: Record<string, MucBc> | null; goc: DiemGocBc | null; sua: { ten: string | null; luc: string } | null;
  /** Đợt 32b: người viết riêng HV này (null = theo cột) · người xem viết được ô này. */ nguoi: NguoiViet | null; viet: boolean;
  /** N588: số đếm cho dòng gập cụm Tham khảo (không có dữ liệu / không được xem điểm lớp = không gửi). */ tk?: { tuan: number; mt: string | null } };
export type DuLieuPhan = { lop: { id: number; ma: string }; dot: { ma: string; nhan: string; han: string }; dotTruoc: string | null; phan: string; viet: boolean; vietHo: boolean; ft: boolean; em: EmPhan[] };

type Form = BanGhiBc;

/** N172: lý do form khoá (người không viết được phần đó) — cùng luật quyền máy chủ `luuBaoCaoPh`. */
export const LY_DO_CHI_DOC = () => t('Chỉ GV phụ trách, Head hoặc Admin viết được báo cáo này.');

/**
 * Đợt 42d-2: RUỘT VIẾT BÁO CÁO PH, một bản cho tab Báo cáo của lớp và khung ở Công việc / Theo dõi (`PanelVietBc`). `useVietBc` giữ form từng HV, gộp lưu 1,5 s,
 * mốc so-và-đổi (409), đẩy lưu khi đổi HV hoặc ẩn trang, Hoàn tác về bản lúc mở HV; `RuotVietBc` vẽ danh sách HV, form, lịch sử. Tệp này là nơi DUY NHẤT gửi bài (`api.put`).
 */
export function useVietBc({ lopId, dot, phan, emDau, cua = () => true, chiDoc: chiDocPhan, onDoi }: {
  lopId: number; dot: string; phan: PhanBc; /** 0 = HV đầu còn thiếu. */ emDau: number; /** HV thuộc việc đang mở (HV người khác viết riêng không đếm, không nhảy tới). */ cua?: (id: number) => boolean;
  /** Người xem không viết được phần này: lý do; không lưu. */ chiDoc?: string; onDoi: (sid: number, o: OBc) => void;
}) {
  const { homNay } = useNgayNghiepVu();
  const { data, loading, error, reload } = useApi<DuLieuPhan>(`/classes/${lopId}/bao-cao-ph/phan?dot=${encodeURIComponent(dot)}&phan=${encodeURIComponent(phan.khoa)}`, [lopId, dot, phan.khoa]);
  const toast = useToast();
  const [chon, setChon] = useState<number | null>(emDau || null);
  const [xong, setXong] = useState(false);
  const [, ve] = useState(0);
  /* Mỗi em: form đang sửa + hàng lưu riêng (đổi em không mất chữ / lần lưu đang chạy). */
  const hang = useState(() => taoHangLuu(() => ve((x) => x + 1)))[0];
  /* PR-11 (K10-01): `moc` = `sua_luc` bản đang thấy — gửi kèm mỗi lần lưu (so-và-đổi); `xd` = máy chủ báo người khác vừa lưu ô này (409): chữ giữ, không tự lưu tiếp đè. */
  const ban = useRef(new Map<number, NhapBc & { o: ReturnType<typeof hang.o>; luc: string | null }>());
  const song = useRef(true);
  useEffect(() => { song.current = true; return () => { song.current = false; }; }, []);
  const lay = (e: EmPhan) => {
    let b = ban.current.get(e.id);
    if (!b) {
      const dau = formDauBc(e);
      const moi = { form: dau, daLuu: e.banGhi ?? rongBc(), tt: 'idle', loi: '', luc: null, moc: e.sua?.luc ?? null, xd: false, kia: null, goc: null, vuaLui: false, o: null as any } as NhapBc & { o: ReturnType<typeof hang.o>; luc: string | null };
      moi.o = hang.o(String(e.id), jsonBc(dau), async (v) => {
        const f: Form = JSON.parse(v ?? jsonBc(rongBc()));
        if (moi.xd) return moi.loi;   // đã biết người khác vừa lưu: không gửi lại (vẫn 409) — chữ giữ, chờ chọn bản nào
        try {
          const duTruoc = phanDu(phan, moi.daLuu);
          const r = await api.put<{ du: boolean; suaLuc: string }>(`/classes/${lopId}/bao-cao-ph`, { dot, phan: phan.khoa, studentId: e.id, ...f, suaLuc: moi.moc });
          moi.daLuu = f; moi.luc = r.suaLuc; moi.moc = r.suaLuc; moi.xd = false;
          /* RA-LOI-0611: quên bản vừa xem của tab + panel — mở lại panel trong 10 s không dựng form từ bản cũ (lưu tiếp sẽ xoá chữ vừa lưu). Không tải lại. */
          quenBanXem(`/classes/${lopId}/bao-cao-ph`);
          /* PTA 30/11: em vừa đủ / hết đủ → số việc "Viết Báo cáo PH" đổi — badge / Công việc đánh dấu cũ (gộp, 0 request lúc lưu; tải lại khi đổi trang / ≥ 60 s). */
          if (r.du !== duTruoc) invalidateGop('/my-work');
          onDoi(e.id, r.du ? 'du' : trongBc(f) ? null : 'nhap');
          return null;
        } catch (err: any) {
          moi.xd = err?.status === 409;
          if (moi.xd) { taiLaiSau.current.add(e.id); quenBanXem(`/classes/${lopId}/bao-cao-ph`); }   // đọc lại (finally) để hiện cả hai bản
          /* Đã rời tab mà lần gửi cuối hỏng: không còn ô nào giữ chữ, nên nói ra kèm chữ. */
          if (!song.current && f.chu.trim() !== moi.daLuu.chu.trim()) toast.push('error', `${e.ten} · ${t('Không lưu được')}: ${f.chu}`, { ms: 15_000 });
          return err?.message ?? '';
        } finally {
          /* Lưu được thì `quenBanXem` bỏ luôn GET đang bay; bản mới đang chờ phải gọi lại, không thì mốc cũ còn mãi và lần tải sau mới dựng lại form. */
          if (song.current && taiLaiSau.current.size) reload();
        }
      }, (tt, lyDo) => { moi.tt = tt; moi.loi = lyDo; ve((x) => x + 1); });
      ban.current.set(e.id, moi);
      b = moi;
    }
    return b;
  };
  /* BC-GOP-HANG (PTA 30/11, giảm compute): thay đổi của MỘT HV gom lại, gửi MỘT PUT cả hàng — sau 1,5 s không gõ · khi rời ô chữ · đổi HV · đóng panel · rời trang.
     `hen` = hẹn giờ chờ gửi theo HV. Ô đang chờ hẹn KHÔNG tính "chưa lưu" cho hộp "Bỏ chữ, đóng" (đóng sẽ đẩy ngay, không bỏ chữ). */
  const hen = useRef(new Map<number, ReturnType<typeof setTimeout>>());
  const henLuu = (id: number) => { clearTimeout(hen.current.get(id)); hen.current.set(id, setTimeout(() => void luuNgayEm(id), 1500)); };
  const luuNgayEm = (id: number) => { clearTimeout(hen.current.get(id)); hen.current.delete(id); return ban.current.get(id)?.o.luu() ?? Promise.resolve(); };
  /* K5-L02: sau 409 đọc lại để có bản người kia (`kia`); form đang gõ giữ nguyên tới khi người viết chọn. */
  const taiLaiSau = useRef(new Set<number>());
  const taiLaiEm = (id: number) => {
    taiLaiSau.current.add(id);
    quenBanXem(`/classes/${lopId}/bao-cao-ph`);
    reload();
  };
  useEffect(() => {
    if (!data || !taiLaiSau.current.size) return;
    taiLaiSau.current.forEach((id) => { const e = data.em.find((x) => x.id === id), b = ban.current.get(id); if (e && b?.xd) nhanKiaBc(b, e); });
    taiLaiSau.current.clear();
    ve((x) => x + 1);
  }, [data]);   // eslint-disable-line react-hooks/exhaustive-deps -- chỉ dùng ref
  const xaHet = () => { for (const id of [...hen.current.keys()]) void luuNgayEm(id); };
  const chuaLuu = [...ban.current.entries()].some(([id, b]) => b.tt !== 'dang' && ((b.o.chuaLuu() && !hen.current.has(id)) || b.tt === 'loi'));
  /* Đổi HV (`chon`) / đóng panel (gỡ) → đẩy ngay phần chờ; ẩn tab / rời trang → đẩy ngay, và nếu còn đang gửi / chưa lưu thì để trình duyệt hỏi (không mất chữ). */
  useEffect(() => () => { xaHet(); for (const b of ban.current.values()) roiHvBc(b); }, [chon]);   // eslint-disable-line react-hooks/exhaustive-deps -- chỉ dùng ref
  useEffect(() => {
    const an = () => { if (document.visibilityState === 'hidden') xaHet(); };
    const roi = (ev: BeforeUnloadEvent) => { xaHet(); if ([...ban.current.values()].some((b) => b.tt === 'dang' || b.tt === 'loi' || b.o.chuaLuu())) ev.preventDefault(); };
    /* Đợt 61 (ý 59): có mạng lại → gửi lại mọi bài còn chữ chưa lưu (409 thì `gui` tự giữ nguyên, chờ "Tải lại"). */
    const lai = () => { for (const [id, b] of ban.current) if (b.o.chuaLuu()) void luuNgayEm(id); };
    document.addEventListener('visibilitychange', an); window.addEventListener('beforeunload', roi); window.addEventListener('online', lai);
    return () => { document.removeEventListener('visibilitychange', an); window.removeEventListener('beforeunload', roi); window.removeEventListener('online', lai); };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps -- chỉ dùng ref
  /* RA-LOI-0611: còn ô lưu lỗi → về em đó + nói rõ (trước chỉ vẽ lại, bấm như không có tác dụng). ✕ / Esc / Quay lại đã qua hộp "Bỏ chữ, đóng" → `nut` = false. */
  const baoChuaLuu = (n: number) => {
    const k = [...hang.chuaLuu.keys()][0];
    if (k) { setXong(false); setChon(Number(k)); }
    toast.push('error', t('Còn {n} ô chưa lưu được — chữ vẫn giữ. Rời ô để lưu lại; bấm Đóng lần nữa thì chữ ở ô lỗi sẽ mất.', { n }));
  };
  const duCua = (e: EmPhan) => phanDu(phan, ban.current.get(e.id)?.daLuu ?? e.banGhi);
  /* HV chưa viết lên trước; thứ tự chốt lúc mở phần, viết xong không nhảy chỗ. */
  const thuTu = useRef<number[] | null>(null);
  if (data && !thuTu.current) thuTu.current = [...data.em.filter((e) => !duCua(e)), ...data.em.filter(duCua)].map((e) => e.id);
  const cho = (id: number) => { const i = thuTu.current!.indexOf(id); return i < 0 ? Infinity : i; };
  const ds = data ? [...data.em].sort((a, b) => cho(a.id) - cho(b.id) || 0) : [];
  /* Đợt 32b: đếm HV người xem viết được trong việc này; cả panel chỉ đọc thì đếm mọi HV. */
  const dsViet = ds.filter((e) => cua(e.id) && (chiDocPhan || e.viet));
  const soDu = dsViet.filter(duCua).length;
  const con = dsViet.length - soDu;
  if (chon === null && ds.length) setChon((dsViet.find((e) => !duCua(e)) ?? ds[0]).id);
  const em = ds.find((e) => e.id === chon) ?? ds[0];
  const chiDoc = chiDocPhan ?? (em && !em.viet ? LY_DO_CHI_DOC() : undefined);   // cột của mình, HV này đã giao người khác viết riêng
  const b = em ? lay(em) : null;
  const i = em ? ds.indexOf(em) : -1;
  /* Em kế tiếp còn thiếu (sau em này, vòng lại); hết → thẻ "Đã xong phần của bạn". */
  const keTiep = em ? [...ds.slice(i + 1), ...ds.slice(0, i)].find((e) => dsViet.includes(e) && !duCua(e)) ?? null : null;

  /* Đổi theo bản MỚI NHẤT của form (bấm nhanh nhiều mức liên tiếp không ghi đè nhau). */
  const doiForm = (doi: (f: Form) => Form) => {
    if (!b || !em || chiDoc) return;
    suaNhapBc(b, doi); ve((x) => x + 1);
    henLuu(em.id);
  };
  const hoanTac = b?.goc && !chiDoc ? () => {
    luiNhapBc(b); ve((x) => x + 1); void luuNgayEm(em!.id);
  } : null;
  /** Hai người cùng viết: giữ bản của mình (lưu đè, Hoàn tác được) hay dùng bản người kia (chữ mình còn ở Hoàn tác). */
  const chonBan = (cuaToi: boolean) => {
    if (!b?.kia || !em) return;
    if (cuaToi) { giuCuaToiBc(b); void luuNgayEm(em.id); } else {
      b.luc = b.kia.sua?.luc ?? null; dungBanMoiBc(b);
      onDoi(em.id, phanDu(phan, b.form) ? 'du' : trongBc(b.form) ? null : 'nhap'); invalidateGop('/my-work');
    }
    ve((x) => x + 1);
  };
  /** Còn bài đang chờ gửi, đang gửi hoặc gửi hỏng: rời tab lúc này phải chờ kết quả. */
  const chuaChac = [...ban.current.values()].some((x) => x.tt === 'dang' || x.tt === 'loi' || x.o.chuaLuu());
  const dayHet = async () => { xaHet(); await hang.xong(); return !hang.chuaLuu.size; };
  /** Rời phần / đợt ở tab: đẩy lưu rồi chờ xong. Còn ô lỗi thì về HV đó và ở lại (chữ còn trong ô). */
  const roi = async (): Promise<boolean> => {
    await dayHet();
    const k = [...hang.chuaLuu.keys()][0];
    if (k) { setChon(Number(k)); toast.push('error', t('Còn {n} HV chưa lưu được. Chữ vẫn giữ trong ô.', { n: hang.chuaLuu.size })); }
    return !k;
  };
  /* Không khoá nút khi đang lưu: rời ô chữ (bấm nút) đã bắt đầu lưu — khoá thì cú bấm bị nuốt. Lưu xếp lượt nên bấm hai lần không gửi trùng. */
  const luuTiep = async () => {
    if (!b || !em) return;
    await luuNgayEm(em.id);
    if (b.tt === 'loi') return;  // V12 ②: lỗi → ở lại em này, chữ còn
    /* Hết em thiếu khác → thẻ "Xong phần của bạn", hoặc "Còn n HV" khi HV vừa lưu chưa đủ (Phần tiếp › · Đóng) — PTA 06/11: không đứng im. */
    if (keTiep) setChon(keTiep.id); else setXong(true);
  };
  const tt: TtLuu | null = !b ? null : b.tt === 'dang' ? 'dang' : b.tt === 'loi' ? 'loi' : b.o.chuaLuu() ? 'nhap' : b.luc ? 'da' : null;
  const gio = b?.luc ? gioVnHm(b.luc) : null;
  /* GD-4b Q37–Q40: theo đợt / phần đã nạp; thẻ "Xong phần" không có dòng. L15 (chủ SP 07/12, PTA #2781): không ⓘ trong panel — câu quy chế vào "?" Hướng dẫn (nổi cạnh panel). */
  const qc = data && em && !xong && !chiDoc ? quyCheBaoCaoPh({ ft: data.ft, chung: phan.khoa === 'chung', dot: dich(data.dot.nhan), han: data.dot.han, homNay }) : null;
  useEffect(() => (qc ? ghiQuyCheMo(qc) : undefined), [qc?.chu]);   // eslint-disable-line react-hooks/exhaustive-deps -- chỉ đổi theo câu
  return { chuaChac, dayHet, chon, hoanTac, roi, data, loading, error, reload, homNay, ban: ban.current, hang, ds, dsViet, soDu, con, em, b, i, setChon, xong, chiDoc, duCua, keTiep, chuaLuu, tt, gio, doiForm, luuNgayEm, luuTiep, taiLaiEm, chonBan, xaHet, baoChuaLuu };
}
export type VietBc = ReturnType<typeof useVietBc>;

/**
 * THAM KHẢO khi viết (N498 ④, N500 ④): bậc Ý thức, vi phạm và xử lý trong kỳ, điểm bài Test, Case. MỘT lần đọc cho cả lớp × đợt, khai ở đây, gọi ở nơi mở
 * (tab, panel Công việc, Theo dõi) nên đổi HV hay đổi phần không gọi lại. Người viết hộ qua khoá việc không đọc được (403): không vẽ gì, form vẫn viết như thường.
 */
export function useThamKhao(lopId: number, dot: string | null | undefined): ThamKhao | null {
  const { data } = useApi<DuLieuChuDaGhi>(dot ? `/classes/${lopId}/chu-da-ghi?dot=${encodeURIComponent(dot)}` : null, [lopId, dot]);
  return useMemo(() => data && { yThuc: data.yThuc, khoang: data.khoang, em: new Map(data.em.map((e) => [e.id, e])) }, [data]);
}
export type ThamKhao = { yThuc: boolean; khoang: { tu: string; den: string }; em: Map<number, ChuDaGhiEm> };
/** Mở từ một dòng tham khảo: Case hoặc vi phạm của HV đang viết. */
export type MoThamKhao = { loai: 'case'; id: number; ten: string } | { loai: 'vi-pham'; em: number; ten: string };

/** Khung mở từ dòng tham khảo. Đang trong một khung khác (Công việc) thì nơi gọi bọc `QuayLaiPanel` và thay ruột khung đó. */
export function KhungThamKhao({ lopId, mo, onDong }: { lopId: number; mo: MoThamKhao; onDong: () => void }) {
  const [phan, setPhan] = useState<'vi-pham' | 'tinh-hinh'>('vi-pham');
  if (mo.loai === 'case') return <NganCase caseId={mo.id} hocVien={mo.ten} onClose={onDong} onChanged={() => invalidate(`/classes/${lopId}/chu-da-ghi`)} />;
  return (
    <KhungPanel tieuDe={t('Ý thức · {ten}', { ten: mo.ten })} rong="bang" onDong={onDong} dau={{ dong2: [] }} chan={{ huy: { nhan: t('Đóng'), onClick: onDong } }}>
      <HangTab className="mb-4" ariaLabel={t('Ý thức')} value={phan} onChange={setPhan} tabs={[{ key: 'vi-pham', label: t('Vi phạm') }, { key: 'tinh-hinh', label: t('Tình hình học tập') }]} />
      <Suspense fallback={<Skeleton rows={5} />}><YThucHv studentId={mo.em} phan={phan} /></Suspense>
    </KhungPanel>
  );
}

const ngayNgan = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
/** Chip bậc: màu theo thang như Danh sách Học Viên (RP vàng, WL đỏ). */
const ChipBac = ({ bac }: { bac: string }) => <span className={`chip-bac ${/^(RP|REPARATION)/i.test(bac) ? 'rp' : /^(WL|WARNING|Đình chỉ)/i.test(bac) ? 'wl' : ''}`}>{dich(bac)}</span>;

function HangThamKhao({ phan, em, tk, ky, bo, onMo }: { phan: PhanBc; em: EmPhan; tk: ThamKhao; ky: string; /** Tên ngắn từng phần (hàng điểm). */ bo: ReadonlyMap<string, string>; onMo: (m: MoThamKhao) => void }) {
  const x = tk.em.get(em.id);
  if (phan.khoa !== 'chung') {
    const ca = chuCuaPhanLoai(x, phan.khoa, 'case');
    return ca.length > 0 && (
      <div className="bbc-hang"><span>Case</span>
        <ul>{ca.map((c) => <li key={c.id}><button type="button" className="bbc-tk" onClick={() => onMo({ loai: 'case', id: c.id, ten: em.ten })}>
          <b>{c.chu || t('Chưa mô tả')}</b>{c.pa && <span className="phu">{INTERVENTION_KIND_LABEL[c.pa.kind as InterventionKind] ?? dich(c.pa.kind)}</span>}</button></li>)}</ul>
      </div>
    );
  }
  const vp = x?.chung.filter((c) => c.loai === 'vi-pham') ?? [], xl = x?.chung.filter((c) => c.loai === 'xu-ly') ?? [];
  /* Điểm theo từng lượt thi: các kỹ năng cùng lượt một hàng. */
  const luot = new Map<string, [string, DiemGocBc][]>();
  for (const [k, ten] of bo) { const g = x?.diem?.[k]; if (g) luot.set(g.luot, [...(luot.get(g.luot) ?? []), [ten, g]]); }
  return (
    <>
      {tk.yThuc && <div className="bbc-hang"><span>{t('Ý thức')}</span><div className="bbc-dd">{x?.bac ? <ChipBac bac={x.bac} /> : <span>{t('Không có bậc')}</span>}</div></div>}
      {tk.yThuc && (
        <div className="bbc-hang"><span>{ky ? t('Vi phạm {ky}', { ky }) : t('Vi phạm')}</span>
          {vp.length ? <ul>{vp.map((v) => {
            const kq = nhanCachXuLy(v);
            return <li key={v.id}><button type="button" className="bbc-tk vp" title={v.chu} onClick={() => onMo({ loai: 'vi-pham', em: em.id, ten: em.ten })}>
              <span className="d">{ngayNgan(v.ngay)}</span><b>{v.chu}</b>{v.ngay < tk.khoang.tu && v.xuLy?.ngay && <span className="phu">{t('xử lý {ngay}', { ngay: ngayNgan(v.xuLy.ngay) })}</span>}{kq.bac ? <ChipBac bac={kq.nhan} /> : <span className={kq.cho ? 'text-soon' : 'phu'}>{kq.nhan}</span>}</button></li>;
          })}</ul> : <div className="bbc-dd"><span className="text-dim">{t('Không có')}</span></div>}
        </div>
      )}
      {xl.length > 0 && <div className="bbc-hang"><span>{t('Xử lý')}</span><div className="bbc-xl">{xl.map((v) => <p key={v.id}><span className="d">{ngayNgan(v.ngay)}</span> {v.chu}</p>)}</div></div>}
      {[...luot].map(([ten, ds]) => <div key={ten} className="bbc-hang"><span>{ten}</span><div className="bbc-dd">{ds.map(([k, g]) => <span key={k}>{k} <b>{g.tong == null ? fmtBand(g.so) : `${g.so}/${g.tong}`}</b></span>)}</div></div>)}
    </>
  );
}
const chuCuaPhanLoai = (x: ChuDaGhiEm | undefined, khoa: string, loai: ChuDaGhi['loai']) => chuCuaPhan(x && { ...x, kyNang: Object.fromEntries(Object.entries(x.kyNang).map(([k, ds]) => [k, ds.filter((c) => c.loai === loai)])) }, khoa);

/** HV không phải viết phần đang mở (tab): vẫn ở cuối danh sách, chọn thì thấy lý do và nút Khôi phục. */
export type EmKhong = { id: number; ten: string; dob?: string | null; nhan: string; than: ReactNode };
const TIM_HV = <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden><circle cx="7" cy="7" r="4.5" /><path d="M10.5 10.5L14 14" /></svg>;

/** Đợt 65b câu 13: HV đã viết mà còn trống ô — mỗi HV một dòng: tên, các ô. Bấm tên về đúng bài. Người viết (dưới form) và Head (dưới bảng lớp) dùng chung. */
export function ConTrongBc({ ds, onMo }: { ds: readonly { id: number; ten: string; o: string }[]; onMo?: (id: number) => void }) {
  return !ds.length ? null : (
    <section className="bbc-trong" aria-label={t('Đã viết, còn trống')}>
      <h4>{t('Đã viết, còn trống')} <span>{t('{n} HV', { n: ds.length })}</span></h4>
      <ul>{ds.map((e) => <li key={e.id}>{onMo ? <button type="button" className="link-nho" onClick={() => onMo(e.id)}>{e.ten}</button> : <b>{e.ten}</b>}<span>{e.o}</span></li>)}</ul>
    </section>
  );
}

/** Danh sách HV + form một HV + lịch sử ô — phần thân giống nhau ở tab và khung. */
export function RuotVietBc({ v, lopId, dot, phan, nguoiCua, tenPhan, tk = null, onMo, khong = [], oTick, laTab = false, chan }: {
  v: VietBc; lopId: number; dot: string; phan: PhanBc; /** "X viết" ở đầu form. */ nguoiCua: (em: EmPhan) => ReactNode; /** Phần → tên ngắn, theo thứ tự (hàng điểm). */ tenPhan: ReadonlyMap<string, string>;
  tk?: ThamKhao | null; onMo: (m: MoThamKhao) => void;
  /** Chỉ ở tab: HV không cần viết · ô tích · tên HV là link hồ sơ, trạng thái lưu dưới ô chữ · chân form. */ khong?: readonly EmKhong[]; oTick?: (e: { id: number; ten: string }) => ReactNode; laTab?: boolean; chan?: ReactNode;
}) {
  const dt = useDienThoai();
  const toiId = useSession().session?.user?.id ?? null;
  const [tim, setTim] = useState('');
  /* N588: mở cụm Tham khảo một lần thì sang HV kế vẫn mở; chữ tải từ lần mở đầu, một lần cho cả lớp × đợt. */
  const [moTk, setMoTk] = useState(false), [daMoTk, setDaMoTk] = useState(false);
  const chuTk = useApi<ChuThamKhaoBc>(daMoTk ? `/classes/${lopId}/bao-cao-ph/tham-khao?dot=${encodeURIComponent(dot)}` : null, [lopId, dot, daMoTk]);
  const { data, homNay, ban, ds, em, b, i, setChon, chiDoc, duCua, doiForm, luuNgayEm, tt, gio, hoanTac, taiLaiEm, chonBan } = v;
  if (!data) return null;
  const kh = khong.find((e) => e.id === v.chon) ?? (em ? undefined : khong[0]);
  const chu = boDau(tim.trim().toLowerCase()), khop = (e: { ten: string }) => boDau(e.ten.toLowerCase()).includes(chu);
  const hien = ds.filter(khop), hienKhong = khong.filter(khop);
  const o = (e: { id: number; ten: string; dob?: string | null }, phu: ReactNode, nhan: string, rieng?: NguoiViet | null) => (
    <li key={e.id}>
      {oTick?.(e)}
      <button type="button" aria-current={e.id === (kh?.id ?? em?.id) || undefined} aria-label={[e.ten, nhan].filter(Boolean).join(' · ')} onClick={() => setChon(e.id)}>
        <span className="ten"><b>{e.ten}</b><NgaySinh dob={e.dob} />{rieng && <span className="bc-rieng">{t('{ten} viết', { ten: tenViet(rieng, toiId) })}</span>}</span>{phu}
      </button>
    </li>
  );
  const danhSach = dt && em ? (
    <div className="mb-3 flex items-center gap-2">
      <button type="button" className="btn h-11 w-11 justify-center" aria-label={t('HV trước')} disabled={i <= 0} onClick={() => setChon(ds[i - 1].id)}>‹</button>
      {/* GD-5 (R5.2 #48): đi tới em bằng ô chọn có tìm — em chưa viết xong lên trước, "Xong" sau; giữ ‹ › hai bên. */}
      <div className="min-w-0 flex-1">
        <ChonNguoi key={em.id} value={{ kieu: 'tai_khoan', id: em.id, ten: em.ten, phu: t('HV {n}', { n: i + 1 }) }} nhom="nhan_vien" choToi={false} choNgoai={false}
          ariaLabel={t('Học viên')} placeholder={t('Gõ tên HV…')} onChange={(x) => { if (x?.kieu === 'tai_khoan') setChon(x.id); }}
          ds={[...ds.map((e, k) => ({ e, k })).filter((x) => !duCua(x.e)), ...ds.map((e, k) => ({ e, k })).filter((x) => duCua(x.e))]
            .map(({ e, k }) => ({ id: e.id, ten: e.ten, phu: t('HV {n}', { n: k + 1 }), nhom: duCua(e) ? t('Xong') : t('Chưa xong') }))} />
      </div>
      <button type="button" className="btn h-11 w-11 justify-center" aria-label={t('HV sau')} disabled={i >= ds.length - 1} onClick={() => setChon(ds[i + 1].id)}>›</button>
    </div>
  ) : (
    <div className="bbc-ds">
      <label className="bbc-tim">{TIM_HV}<input type="search" placeholder={t('Tìm HV')} aria-label={t('Tìm HV')} value={tim} onChange={(ev) => setTim(ev.target.value)} /></label>
      <ul aria-label={t('Học viên')}>
        {hien.map((e) => {
          /* K9-L14: lưu hỏng thì nói "Chưa lưu", không lẫn với bài viết dở; bài viết dở ghi thiếu gì. */
          const bb = ban.get(e.id), du = duCua(e), hong = bb?.tt === 'loi', thieu = hong ? null : thieuBc(phan, bb?.form ?? e.banGhi);
          return o(e, <span aria-hidden className={hong ? 'text-bad' : 'text-soon'}>{hong ? t('Chưa lưu') : thieu}{du && !hong && <span className="text-ok"> ✓</span>}</span>, [hong ? t('Chưa lưu') : du && t('Đủ'), thieu].filter(Boolean).join(' · '), e.nguoi);
        })}
        {hienKhong.map((e) => o(e, <span aria-hidden className="phu">{e.nhan}</span>, e.nhan))}
        {!hien.length && !hienKhong.length && <li className="px-2.5 py-2 text-sm text-dim">{t('Không có HV nào')}</li>}
      </ul>
    </div>
  );
  const thuTu = em ? v.dsViet.indexOf(em) : -1;   // K3-L17: đếm trên HV mình viết, cùng mẫu với "còn n / m HV"
  const tenHv = (e: { id: number; ten: string; dob?: string | null }) => <h3>{laTab ? <Link className="ten-ho-so" to={`/hoc-vien/${e.id}`}>{e.ten}</Link> : e.ten}<NgaySinh dob={e.dob} /></h3>;
  const kia = b?.kia ?? null;
  /** Bản người kia khác bản đang gõ ở những ô nào. */
  const chuKia = () => {
    const ds = doiBc(phan, { ...b!.form, boDiem: !!b!.form.boDiem, du: true }, { ...kia!.ban, boDiem: !!kia!.ban.boDiem, du: true });
    return ds.length === 1 && ds[0].ten === nhanOChu(phan) ? ds[0].moi : ds.map((x) => `\n${x.ten}: ${x.moi ?? t('để trống')}`).join('');
  };
  return (
    <div className="bbc-cq"><div className="bbc-hai">
      {danhSach}
      <section className="bbc-form" aria-label={t('Báo cáo của {ten}', { ten: (kh ?? em)?.ten ?? '' })}>
        {kh ? <><header>{tenHv(kh)}</header>{kh.than}</> : em && b && <>
          <header>{tenHv(em)}{thuTu >= 0 && <span className="tabular-nums text-dim">{thuTu + 1}/{v.dsViet.length}</span>}<span className="flex-1" />{nguoiCua(em)}</header>
          <div className="bbc-ruot">
            {laTab && chiDoc && <p className="mb-3 mt-0 text-[13px] text-slate-400">{chiDoc}</p>}
            <FormEm key={em.id} chiDoc={!!chiDoc} em={em} phan={phan} form={b.form} dotTruoc={data.dotTruoc && dich(data.dotTruoc)} thang={data.ft} homNay={homNay} onDoi={doiForm} onRoiChu={() => void luuNgayEm(em.id)}
              thamKhao={tk && <HangThamKhao phan={phan} em={em} tk={tk} ky={data.ft ? thangCuaDot(data.dot.ma) : ''} bo={tenPhan} onMo={(m) => { v.xaHet(); onMo(m); }} />}
              cum={em.tk && <CumThamKhao so={em.tk} mo={moTk} onMo={() => { setMoTk((x) => !x); setDaMoTk(true); }} data={chuTk.data} loi={chuTk.error?.message} onTaiLai={chuTk.reload}
                emId={em.id} phan={phan.khoa} chu={b.form.chu} oId={`bc-chu-${em.id}`} khoa={`${lopId}:${dot}:${em.id}:${phan.khoa}`} homNay={homNay} />}
              luu={kia ? (
                <HaiBan bao={kia.sua?.ten ? t('{nguoi} vừa sửa lúc {luc}', { nguoi: kia.sua.ten, luc: gioVnHm(kia.sua.luc) }) : t('Người khác vừa sửa')} kia={chuKia()} onGiu={() => chonBan(true)} onDung={() => chonBan(false)} />
              ) : laTab && !chiDoc && (
                <div className="bbc-luu" aria-live="polite">
                  {b.xd ? <span role="alert" className="font-semibold text-bad">⚠ {b.loi} <button type="button" className="link-nho" onMouseDown={(ev) => ev.preventDefault()} onClick={() => taiLaiEm(em.id)}>{t('Tải lại')}</button></span>
                    : tt && <ChuLuu tt={tt} loi={b.loi} luc={gio} />}
                  {tt === 'loi' && !b.xd && <button type="button" className="link-nho" onClick={() => void luuNgayEm(em.id)}>{t('Thử lại')}</button>}
                  {tt === 'da' && hoanTac && <button type="button" className="link-nho" onClick={hoanTac}>{t('Hoàn tác')}</button>}
                </div>
              )} />
            <LichSuO key={`${phan.khoa}:${em.id}`} lopId={lopId} dot={dot} phan={phan} emId={em.id} luc={b.luc} />
          </div>
          {chan}
        </>}
      </section>
    </div>
      <ConTrongBc ds={ds.map((e) => ({ id: e.id, ten: e.ten, o: tenOTrong(phan, oTrongBc(phan, ban.get(e.id)?.form ?? e.banGhi)).join(' · ') })).filter((e) => e.o)} onMo={setChon} />
    </div>
  );
}

/** Dải nút chọn một (cùng dáng hàng Mức `.thang-bc`): radio, roving tabindex, ← → chuyển. "Cả n tiêu chí" ở bài một HV. */
function DaiChon({ nhan, ds, chon, onChon }: { nhan: string; ds: { k: string; chu: string; ten: string }[]; chon: string; onChon: (k: string) => void }) {
  const ref = useRef<HTMLSpanElement>(null);
  const phim = (ev: KeyboardEvent<HTMLSpanElement>) => {
    if (/^Arrow/.test(ev.key)) ev.preventDefault();
    const j = phimDai(ds.length, ds.findIndex((x) => x.k === chon), ev.key);
    if (j === null) return;
    onChon(ds[j].k);
    ref.current?.querySelectorAll<HTMLElement>('[role="radio"]')[j]?.focus();
  };
  return (
    <span ref={ref} role="radiogroup" aria-labelledby={nhan} onKeyDown={phim} className="thang-bc">
      {ds.map((x) => (
        <button key={x.k} type="button" role="radio" aria-checked={x.k === chon} tabIndex={x.k === chon || (!chon && x.k === ds[0].k) ? 0 : -1} title={x.ten} aria-label={x.ten} data-chu={x.chu} onClick={() => onChon(x.k)}>{x.chu}</button>
      ))}
    </span>
  );
}

/** Form MỘT em: Điểm → tiêu chí → ô chữ (ghi chú mockup mục 5). */
function FormEm({ em, phan, form, dotTruoc, thang, homNay, onDoi, onRoiChu, thamKhao, cum, luu, chiDoc = false }: {
  em: EmPhan; phan: PhanBc; form: Form; dotTruoc: string | null; thang: boolean; homNay: string; /** Hàng tham khảo trên các tiêu chí. */ thamKhao?: ReactNode; /** N587: cụm Tham khảo ngay trên ô nhận xét. */ cum?: ReactNode; /** Trạng thái lưu dưới ô chữ. */ luu?: ReactNode;
  /** N172: form khoá — mọi ô `disabled` (fieldset gốc), nhận xét là chữ đọc; không "Cả n tiêu chí". */ chiDoc?: boolean;
  onDoi: (doi: (f: Form) => Form) => void; onRoiChu: () => void;
}) {
  const chonMuc = (k: string, m: MucBc) => onDoi((f) => bamMuc(f, k, m, em.mucTruoc));
  /* Chủ SP 15/11: "Cả n tiêu chí" — một bấm đặt mọi tiêu chí của em này một mức (một lần lưu), rồi sửa lẻ từng hàng như cũ.
     Ghi đè mức đã chọn khác → toast Hoàn tác trả đúng bản trước (`onDoi` giữ bản ghi của em này kể cả khi đã sang em khác). */
  const toast = useToast();
  const tc = tieuChiPhan(phan);
  const mot = tc.length && tc.every((x) => form.muc[x.khoa] === form.muc[tc[0].khoa]) ? form.muc[tc[0].khoa] ?? '' : '';
  const datCa = (m: MucBc) => {
    const truoc = { muc: form.muc, datSan: form.datSan };
    onDoi((f) => bamCa(f, tc.map((x) => x.khoa), m, em.mucTruoc));
    if (tc.some((x) => truoc.muc[x.khoa] && truoc.muc[x.khoa] !== m)) {
      toast.hoanTac(t('Đã đặt cả {n} tiêu chí {muc} · {ten}', { n: tc.length, muc: nhanMucBc(m), ten: em.ten }),
        () => onDoi((f) => ({ ...f, muc: truoc.muc, datSan: truoc.datSan })), { key: `bc-ca-em:${em.id}` });
    }
  };
  /* Người chỉ đọc mở bài chưa viết: không vẽ mức đặt sẵn, kẻo tưởng đã chấm. */
  const chuaViet = chiDoc && !em.banGhi;
  /* "Như tháng 8": nhận các mức đặt sẵn (viền đứt) và điền ô còn trống theo đợt trước; mức đã chọn giữ. */
  const cu = em.mucTruoc, nhuTruoc = !!cu && !!dotTruoc && tc.some((x) => cu[x.khoa] && (!form.muc[x.khoa] || form.datSan.includes(x.khoa)));
  return (
    <>
      {thamKhao}
      <fieldset disabled={chiDoc} className="m-0 min-w-0 border-0 p-0">
      {phan.coDiem && <DongDiem goc={em.goc} thang={thang} diemSua={form.diemSua} homNay={homNay} onDoi={(v) => onDoi((f) => ({ ...f, diemSua: v }))}
        boDiem={!!form.boDiem} onBoDiem={(v) => onDoi((f) => ({ ...f, boDiem: v }))} chiDoc={chiDoc} />}
      {tc.length > 0 && (
        <div className="bbc-tc">
          {tc.length > 1 && !chiDoc && (
            <div className="ca">
              <span id={`ca-em-${em.id}`} className="ten">{t('Cả {n} tiêu chí', { n: tc.length })}</span>
              {nhuTruoc && <button type="button" className="nhu" onClick={() => onDoi((f) => ({ ...f, muc: { ...cu, ...f.muc }, datSan: [] }))}>{t('Như {dot}', { dot: dotTruoc!.replace(/^T(?=háng)/, 't') })}</button>}
              <DaiChon nhan={`ca-em-${em.id}`} ds={MUC_BC.map((m) => ({ k: m, chu: nhanMucBc(m), ten: nhanMucBc(m) }))} chon={mot} onChon={(k) => datCa(k as MucBc)} />
            </div>
          )}
          {phan.nhom.map((n, gi) => (
            <div key={gi} role={n.vi ? 'group' : undefined} aria-label={n.vi ? chuBc(n) : undefined}>
              {n.ds.map((x) => <HangThang key={x.khoa} ten={chuBc(x)} muc={chuaViet ? null : form.muc[x.khoa] ?? null} san={form.datSan.includes(x.khoa)} dotTruoc={dotTruoc} onChon={(m) => chonMuc(x.khoa, m)} />)}
            </div>
          ))}
        </div>
      )}
      </fieldset>
      {!chiDoc && cum}
      <div className="bbc-viet">
        <label htmlFor={`bc-chu-${em.id}`}>{t('Nhận xét cho PH')}</label>
        {chiDoc ? <p id={`bc-chu-${em.id}`} className={form.chu ? '' : 'text-dim'}>{form.chu || t('Chưa viết')}</p>
          : <textarea id={`bc-chu-${em.id}`} className="field w-full" rows={4} value={form.chu} placeholder={phan.khoa === 'chung' ? t('Tình hình chung, gia đình cần giúp gì') : t('Cần cải thiện gì, ở nhà giúp thế nào')}
              onChange={(ev) => { const chu = ev.target.value; onDoi((f) => ({ ...f, chu })); }} onFocus={(ev) => { ev.target.dataset.tro = '1'; }} onBlur={onRoiChu} />}
        {luu}
        {/* N120: nút Dịch cho chữ ĐÃ LƯU (máy chủ đọc chữ trong DB) — đang gõ khác bản lưu thì ẩn, không dịch chữ cũ. */}
        {em.banGhi?.id && form.chu === em.banGhi.chu && (
          <div className="mt-1 text-sm text-slate-300"><ChuDich anGoc chu={em.banGhi.chu} nguon={{ bang: 'bao_cao_ph', id: em.banGhi.id, cot: 'chu' }} /></div>
        )}
      </div>
    </>
  );
}

/** Hàng một tiêu chí: tên + nhóm radio 5 mức (roving tabindex; ← → / phím 1–5; bấm lại mức đang chọn thì bỏ chọn, N535). Đặt sẵn = viền đứt; còn trống = chấm vàng + viền nhóm vàng. */
function HangThang({ ten, muc, san, dotTruoc, onChon }: { ten: string; muc: MucBc | null; san: boolean; dotTruoc: string | null; onChon: (m: MucBc) => void }) {
  const ref = useRef<HTMLSpanElement>(null);
  const phim = (ev: KeyboardEvent<HTMLSpanElement>) => {
    const muiTen = /^Arrow/.test(ev.key);
    if (muiTen) ev.preventDefault();
    const j = muiTen || !ev.repeat ? phimDai(MUC_BC.length, muc ? MUC_BC.indexOf(muc) : -1, ev.key, true) : null;   // giữ phím số không được bật tắt liên tục
    if (j === null) return;
    ev.preventDefault();
    onChon(MUC_BC[j]);
    ref.current?.querySelectorAll<HTMLElement>('[role="radio"]')[j]?.focus();
  };
  const id = useRef(`tc-${Math.random().toString(36).slice(2)}`).current;
  return (
    /* CV-6 (mockup v30 d14): tên tiêu chí TRÊN, dải 5 mức hết bề ngang dưới. */
    <div className="hang-thang grid gap-1.5 py-1.5">
      {/* BC-PH-KY-NANG (chủ SP 28/11 "không cần chữ 'nên chọn', có dấu vàng ở đầu là được"): mức không bắt buộc — ô chưa chọn chỉ có chấm vàng đầu dòng
          (nhãn đọc màn hình + title "nên chọn", không chỉ bằng màu); không đỏ, không chặn lưu. */}
      <span id={id} className="ten text-sm leading-[1.45] text-slate-100">{!muc && <span role="img" aria-label={t('nên chọn')} title={t('nên chọn')} className="mr-1.5 align-[2px] text-[12px] leading-none text-soon">●</span>}{ten}</span>
      <span ref={ref} role="radiogroup" aria-labelledby={id} onKeyDown={phim} className={`thang-bc rong${muc ? '' : ' trong'}`}>
        {MUC_BC.map((m, k) => {
          const on = muc === m;
          return (
            <button key={m} type="button" role="radio" aria-checked={on} tabIndex={on || (!muc && k === 0) ? 0 : -1} aria-keyshortcuts={String(k + 1)}
              className={on && san ? 'san' : undefined} aria-description={on && san && dotTruoc ? t('như {dot}', { dot: dotTruoc }) : undefined}
              data-chu={nhanMucBc(m)} onClick={() => onChon(m)}>{nhanMucBc(m)}</button>
          );
        })}
      </span>
    </div>
  );
}

/** Dòng Điểm: "✓ 6.5 · MT4 · W3 NOV · Sửa"; đã sửa: "✗ 6.0 · đã sửa · gốc 6.5 · Về điểm gốc"; ô sửa tại chỗ (Enter / rời ô lưu, sai thì viền đỏ, không lưu). */
/** BCPH-PDF: FT sửa được thành CHỮ tự do ("6.5 - 7.0", như mẫu PDF) — in nguyên chữ, không tô ✓ / ✗; chữ số vẫn kiểm band. */
/** BC-PH-KY-NANG (chủ SP 28/11 "lựa chọn không ghi / để lại điểm"): ô tick "Ghi điểm vào báo cáo" ở mép phải dòng Điểm — bỏ tick thì tệp xuất để trống ô điểm em này. */
function DongDiem({ goc, thang, diemSua, homNay, onDoi, boDiem, onBoDiem, chiDoc = false }: {
  goc: DiemGocBc | null; thang: boolean; diemSua: number | string | null; homNay: string; onDoi: (v: number | string | null) => void; boDiem: boolean; onBoDiem: (v: boolean) => void; chiDoc?: boolean;
}) {
  const [sua, setSua] = useState(false);
  const [chu, setChu] = useState('');
  const [loi, setLoi] = useState<string | null>(null);
  const tong = goc?.tong ?? null;
  /* RA-LOI-0611: chưa có điểm gốc → theo loại đợt (lớp thường không có điểm bài thì máy chủ không cho sửa tay — trước hiện "Sửa", lưu là lỗi mãi). */
  const ft = goc ? goc.tong == null : thang;
  const laChu = typeof diemSua === 'string';
  const so = laChu ? null : diemSua ?? goc?.so ?? null;
  const chuSo = (v: number) => (ft ? fmtBand(v) : String(v));
  const xong = () => {
    const { gt, loi: l } = docDiemSua(chu, ft, tong);
    if (l) { setLoi(l); return; }
    setSua(false); setLoi(null);
    onDoi(gt === goc?.so ? null : gt);
  };
  const coTheSua = thang || tong != null;   // RA-LOI-0611: đúng luật máy chủ (đợt tháng, hoặc có tổng điểm bài)
  return (
    <div className="bbc-hang">
      <span title={goc?.tuan ? tuanLich(goc.tuan, homNay) : undefined}>{t('Điểm')}{goc ? ` ${goc.luot}` : ''}</span>
      <div className="bbc-dd diem">
        {sua ? (
          <span className="inline-flex flex-col">
            <span className="inline-flex items-center gap-1.5">
              <input autoFocus className={`field h-8 tabular-nums ${ft ? 'w-28' : 'w-20'} ${loi ? '!border-bad' : ''}`} inputMode={ft ? 'text' : 'decimal'} aria-label={t('Điểm')} aria-invalid={!!loi}
                maxLength={ft ? DIEM_CHU_TOI_DA : 6} placeholder={ft ? '6.5 - 7.0' : undefined}
                value={chu} onChange={(ev) => { setChu(ev.target.value); setLoi(null); }} onBlur={xong}
                onKeyDown={(ev) => { if (ev.key === 'Enter') { ev.preventDefault(); xong(); } if (ev.key === 'Escape') { ev.stopPropagation(); setSua(false); setLoi(null); } }} />
              {!ft && <span className="text-sm text-dim">/{tong}</span>}
            </span>
            {loi && <span role="alert" className="mt-0.5 text-[12px] font-semibold leading-4 text-bad">{loi}</span>}
          </span>
        ) : laChu ? <ODiem kieu="doc" so={diemSua as string} kq={null} nhan={t('Điểm')} />
          : so == null ? <span className="text-dim">{t('Chưa có điểm')}</span>
          : <ODiem kieu={ft ? 'doc' : 'ti-le'} so={chuSo(so)} tong={tong ?? undefined} kq={kqDiemBc(so, goc)} nhan={t('Điểm')} />}
        {!sua && diemSua != null && goc && <span className="text-dim">{t('gốc {so}', { so: chuSo(goc.so) })}</span>}
        {!sua && coTheSua && !chiDoc && <>
          {diemSua != null && goc && <button type="button" className="link-nho" onClick={() => onDoi(null)}>{t('Về điểm gốc')}</button>}
          <button type="button" className="link-nho" onClick={() => { setChu(laChu ? diemSua as string : so == null ? '' : chuSo(so)); setSua(true); }}>{t('Sửa')}</button>
        </>}
        <label className="bbc-tich"><input type="checkbox" checked={!boDiem} onChange={(ev) => onBoDiem(!ev.target.checked)} />{t('Ghi điểm vào báo cáo')}</label>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- lịch sử một ô

/** Ảnh một ô máy chủ ghi ở `bao_cao_ph_ls` (null = chưa có / đã xoá dòng). */
type AnhBc = { muc: Record<string, MucBc>; chu: string; diemSua: number | string | null; boDiem: boolean; du: boolean } | null;
type DongLsBc = { id: number; luc: string; nguoi: string | null; kieu: 'luu' | 'dat_nhanh' | 'hoan_dat_nhanh'; truoc: AnhBc; sau: AnhBc };

/** Hai ảnh → các trường đổi "trước → sau" (tiêu chí · điểm · ghi điểm · ô chữ · đủ / nháp); không đổi gì → []. */
function doiBc(phan: PhanBc, a: AnhBc, b: AnhBc): Truong[] {
  const out: Truong[] = [];
  const them = (ten: string, cu: string | null, moi: string | null) => { if (cu !== moi) out.push({ ten, cu, moi }); };
  for (const x of tieuChiPhan(phan)) {
    const m = (v: AnhBc) => (v?.muc[x.khoa] ? nhanMucBc(v.muc[x.khoa]) : null);
    them(chuBc(x), m(a), m(b));
  }
  if (phan.coDiem) {
    /* Chưa có bài = mặc định (điểm gốc, có ghi điểm) — dòng đầu chỉ hiện cái người viết đổi khỏi mặc định. */
    const d = (v: AnhBc) => (v?.diemSua == null ? t('điểm gốc') : String(v.diemSua));
    them(t('Điểm'), d(a), d(b));
    them(t('Ghi điểm vào báo cáo'), a?.boDiem ? t('Không') : t('Có'), b?.boDiem ? t('Không') : t('Có'));
  }
  them(nhanOChu(phan), a?.chu.trim() ? a.chu : null, b?.chu.trim() ? b.chu : null);
  const tt = (v: AnhBc) => (!v ? t('Chưa viết') : v.du ? t('Đủ') : t('Thiếu nhận xét'));
  them(t('Trạng thái'), tt(a), tt(b));
  return out;
}

/**
 * N172 (chủ SP 08/12 "vẫn cần phải có phần lịch sử"): lịch sử MỘT ô (đợt, em, phần) dưới form — gập "Lịch sử" (cùng khuôn `LichSuGap` · `.ls-ds` · `CacTruong`),
 * CHỈ nạp khi mở (danh sách / mở panel 0 request thêm); đang mở mà vừa lưu (`luc` đổi) thì đọc lại.
 */
function LichSuO({ lopId, dot, phan, emId, luc }: { lopId: number; dot: string; phan: PhanBc; emId: number; luc: string | null }) {
  const [mo, setMo] = useState(false);
  const { data, error, reload } = useApi<{ dong: DongLsBc[] }>(
    mo ? `/classes/${lopId}/bao-cao-ph/lich-su?dot=${encodeURIComponent(dot)}&phan=${encodeURIComponent(phan.khoa)}&em=${emId}` : null, [mo, luc]);
  const dong = (data?.dong ?? []).map((d) => ({ ...d, truong: doiBc(phan, d.truoc, d.sau) })).filter((d) => d.truong.length);
  return (
    <LichSuGap so={null} onMo={setMo}>
      {error ? <div className="px-3 py-2"><ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} /></div>
        : !data ? <div className="px-3 py-2"><Skeleton rows={2} /></div>
        : !dong.length ? <p className="ls-rong">{t('Chưa có thay đổi nào.')}</p>
        : (
          <ul className="ls-ds">
            {dong.map((d) => (
              <li key={d.id}>
                <time>{lucNgan(d.luc)}</time>
                <div className="min-w-0 break-words">
                  <span className="ai">{d.nguoi ?? '—'}</span>
                  {d.kieu !== 'luu' && <span className="phu">{d.kieu === 'dat_nhanh' ? t('Đặt nhanh') : t('Hoàn tác đặt nhanh')}</span>}
                  <CacTruong ds={d.truong} />
                </div>
                <span />
              </li>
            ))}
          </ul>
        )}
    </LichSuGap>
  );
}
