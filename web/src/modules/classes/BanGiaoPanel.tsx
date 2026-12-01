import { useEffect, useMemo, useRef, useState } from 'react';
import { LOP_DA_LUU, NutDongPanel } from '../../ui/KhuonViec.tsx';
import { api, invalidate, invalidateGop } from '../../lib/api.ts';
import { useApi } from '../../lib/useApi.ts';
import { useToast } from '../../ui/Toast.tsx';
import { ErrorState, Skeleton } from '../../ui/ui.tsx';
import { Han } from '../../ui/Han.tsx';
import { Nhan, QuaHan } from '../../ui/Nhan.tsx';
import { KhungPanel, Truong } from '../../ui/KhungPanel.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { ChuDich } from '../../ui/ChuDich.tsx';
import { DsEmBanGiao, TuDienEm, useHangLuu } from './banGiaoChung.tsx';
import { dongSauKhiLuu, type HangLuu } from '../../lib/luuChac.ts';
import { CHU_CHUYEN_LOP, NHAN_XET_TOI_THIEU, chenHan, chuDiem, dauDiem, mucDiem, deadlineView, luuRoiTiep, ngay, nhanDocDiem, quyCheBanGiao, shortDate, tuanLich, addDaysIso, cauBanGiao, chuCuaPhan, nguonChuDaGhi, type DiemHv, type DuLieuChuDaGhi, type PhieuBanGiaoDto, type PhieuEm } from '@shared/domain/index.ts';
import { lopKq } from '../../ui/BieuTuong.tsx';
import { DaiChenLo, DuoiOChu, KhoiDaGhi, useChen, useChenLo } from '../../ui/KhoiDaGhi.tsx';
import { useSession } from '../../lib/session.tsx';
import { dich, t } from '@shared/i18n/index.ts';
import { KhoiTuyen } from '../yThuc/KhoiTuyen.tsx';
import type { Tuyen } from '../yThuc/kieu.ts';

/**
 * BÀN GIAO (PR-CT, §3.1f Q30-2, mockup 20 màn F · G · đọc bàn giao) — MỘT panel, ba dạng theo người mở:
 *   F  GVCN lớp cũ (hoặc Quản lý xác nhận thay): trái danh sách em + trạng thái phiếu, phải phiếu của em đang chọn — Hệ thống tự điền (chỉ đọc), mỗi môn một câu của
 *      GVBM (Điền thay; OV-12h bỏ Nhắc), Nhận xét chung (bắt buộc ≥ 15 ký tự) → Xác nhận bàn giao. ↑/↓ đi từng em. Dưới 820 px: danh sách trên, phiếu dưới.
 *   G  GVBM của môn: bảng mỗi em một câu, lưu khi rời ô.
 *   PR-B: danh sách em + tự điền dùng khung chung (`banGiaoChung.tsx`, cùng panel bàn giao đổi GV); nhận xét chung lưu nháp khi rời ô (Xác nhận vẫn
 *   kiểm ≥ 15 ký tự). Chủ SP 30/10: môn ở lớp mới vẫn đúng GV cũ dạy → "Cùng GV · không cần bàn giao"; GVCN cùng người → nhận xét chung tuỳ chọn.
 *   Đọc: GV / Quản lý lớp mới, hoặc bất kỳ ai không ghi được — cùng bố cục F, chỉ đọc, hiện "Xác nhận bởi …".
 * Lối vào: Công việc › việc Bàn giao · hồ sơ lớp › dải Bàn giao / Sắp nhận · hồ sơ học viên › dải Sắp chuyển (mở thẳng em đó — `lenhId`).
 * BAN-GIAO-NHAN (chủ SP 05/11): `docLenh` — hồ sơ HV (dải Đã chuyển, thẻ chương, chuông) đọc MỘT phiếu theo lệnh, chỉ đọc, không cần quyền xem lớp cũ.
 */
export function BanGiaoPanel({ classId, docLenh, mon, lenhId, onClose, onDone, quayLai, onTiep = null }: {
  classId?: number; docLenh?: number; mon?: string | null; lenhId?: number | null; onClose: () => void; onDone: () => void;
  /** Việc kế ở danh sách Công việc (GD-4d) — GVCN: "Xác nhận · việc tiếp ›" ở em cuối; GVBM: "Việc tiếp ›". */
  onTiep?: (() => void) | null;
  /** OV-15h1: mở thay panel Lộ trình ở Tổng quan — "‹ Lộ trình" về lại panel đó. */
  quayLai?: { nhan: string; onClick: () => void };
}) {
  const { data, loading, error, reload } = useApi<PhieuBanGiaoDto>(
    /* BAN-GIAO-DOT: `lenh` — em mở thẳng (Cuối khoá, hồ sơ HV) thuộc đợt đã xong vẫn có trong panel (máy chủ thêm đúng đợt đó). */
    docLenh ? `/lenh-chuyen/${docLenh}/ban-giao` : `/lenh-chuyen/ban-giao?lop=${classId}${mon ? `&mon=${mon}` : ''}${lenhId ? `&lenh=${lenhId}` : ''}`, [docLenh, classId, mon, lenhId]);
  if (error) {
    return (
      <KhungPanel hd="ban-giao" quayLai={quayLai} tieuDe={t('Bàn giao')} onDong={onClose} chan={{ huy: { nhan: t('Đóng'), onClick: onClose } }}>
        <ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} />
      </KhungPanel>
    );
  }
  if (loading || !data) {
    return <KhungPanel hd="ban-giao" quayLai={quayLai} tieuDe={t('Bàn giao')} onDong={onClose}><Skeleton rows={6} /></KhungPanel>;
  }
  const monToi = data.nguoiXem.monGhi;
  /* G: chỉ GVBM (không GVCN, không Quản lý thay) mở kèm môn của mình. */
  const cheDoG = !docLenh && !data.nguoiXem.gvcn && !data.nguoiXem.xacNhan && data.nguoiXem.xemTuNguon && monToi.length > 0;
  return cheDoG
    ? <BangGvbm dto={data} mons={monMo(mon, monToi)} lenhId={lenhId ?? null} onClose={onClose} onDone={onDone} reload={reload} quayLai={quayLai} onTiep={onTiep} />
    : <MasterDetail dto={data} lenhId={docLenh ?? lenhId ?? null} chiDoc={!!docLenh} laMon={!!mon} onClose={onClose} onDone={onDone} reload={reload} quayLai={quayLai} onTiep={docLenh ? null : onTiep} />;
}

/*
 * DOC-THUA (05/11): tự lưu một ô KHÔNG tải lại phiếu đang mở (chữ + trạng thái ô đã ở tại chỗ) — chỉ đánh dấu; phiếu (`/lenh-chuyen`)
 * làm mới một lần khi panel đóng. Lưu xong sau khi panel đã đóng → làm mới ngay.
 */
function useLamMoiPhieuKhiDong() {
  const r = useRef({ song: true, doi: false });
  useEffect(() => {
    r.current.song = true;
    return () => { r.current.song = false; if (r.current.doi) { r.current.doi = false; invalidate('/lenh-chuyen'); } };
  }, []);
  return () => { if (r.current.song) r.current.doi = true; else invalidate('/lenh-chuyen'); };
}

type Chung = { dto: PhieuBanGiaoDto; lenhId: number | null; chiDoc?: boolean; onClose: () => void; onDone: () => void; reload: () => void; quayLai?: { nhan: string; onClick: () => void }; onTiep?: (() => void) | null };

// ==================================================================== F · GVCN

function MasterDetail({ dto, lenhId, chiDoc, laMon = false, onClose, onDone, reload, quayLai, onTiep = null }: Chung & { laMon?: boolean }) {
  const toast = useToast();
  const { homNay } = useNgayNghiepVu();
  const [chon, setChon] = useState<number | null>(lenhId ?? dto.ds.find((e) => !e.xacNhan)?.lenhId ?? dto.ds[0]?.lenhId ?? null);
  const em = dto.ds.find((e) => e.lenhId === chon) ?? dto.ds[0] ?? null;
  const [nhanXet, setNhanXet] = useState<Record<number, string>>({});
  const [daBam, setDaBam] = useState(false);
  const [busy, setBusy] = useState(false);
  const [dienThay, setDienThay] = useState<{ lenhId: number; mon: string; chu: string } | null>(null);
  /* OV-7a: phiếu đã xác nhận — "Sửa" mở lại ô nhận xét + câu từng môn (tới ngày thi hành lệnh; sau đó chỉ Quản lý). */
  const [dangSua, setDangSua] = useState(false);
  const [nxLuu, setNxLuu] = useState<'yen' | 'luu' | 'da' | 'loi'>('yen');
  const ghi = !chiDoc && dto.nguoiXem.xemTuNguon && dto.nguoiXem.xacNhan;   // được viết nhận xét + xác nhận (GVCN, hoặc Quản lý thay)
  const suaPhieu = !!em?.xacNhan && dangSua;
  const docThoi = !ghi && !suaPhieu;

  useEffect(() => { setDaBam(false); setDienThay(null); setDangSua(false); setNxLuu('yen'); }, [chon]);
  const nhap = em ? nhanXet[em.lenhId] ?? em.nhanXetChung ?? '' : '';
  /* Chủ SP 30/10 [PTA đoán]: GVCN lớp mới cũng là GVCN lớp cũ → nhận xét chung không bắt buộc. */
  const canNx = !!em && !em.gvcnCung;
  const thieu = canNx && nhap.trim().length < NHAN_XET_TOI_THIEU;
  const dsXn = dto.ds.filter((e) => !e.xacNhan).length;
  const oNx = useRef(new Map<number, ReturnType<HangLuu['o']>>()).current;
  /* 6c (lỗi 5): nhận xét đã gõ khác bản đã lưu, hoặc ô điền thay đang mở. */
  const daSuaNx = !!dienThay || dto.ds.some((e) => nhanXet[e.lenhId] !== undefined
    && (oNx.get(e.lenhId)?.chuaLuu() ?? nhanXet[e.lenhId].trim() !== (e.nhanXetChung ?? '').trim()));

  /*
   * PR-B: nhận xét chung lưu NHÁP khi rời ô (chưa xác nhận) — không mất chữ khi đóng panel / đổi em. F01 (audit 03/11): mỗi em một ô xếp lượt
   * (`taoOLuu`) — gõ tiếp khi đang lưu thì phản hồi bản cũ không báo "Đã lưu"; Xác nhận chờ lần lưu nháp đang chạy (máy chủ từ chối nháp sau xác nhận).
   */
  const hang = useHangLuu();
  const daDoiPhieu = useLamMoiPhieuKhiDong();
  const chonRef = useRef(chon);
  chonRef.current = em?.lenhId ?? null;
  const oCua = (e: PhieuEm) => {
    let o = oNx.get(e.lenhId);
    if (!o) {
      o = hang.o(String(e.lenhId), e.nhanXetChung ?? '',
        /* DOC-THUA: lưu nháp không tải lại phiếu đang mở — làm mới khi đóng panel. */
        (v) => api.put(`/lenh-chuyen/${e.lenhId}/nhan-xet-nhap`, { nhanXetChung: v ?? '' }).then(() => { daDoiPhieu(); return null; }, (er: any) => er?.message ?? ''),
        (tt) => { if (chonRef.current === e.lenhId) setNxLuu(tt === 'dang' ? 'luu' : tt === 'xong' ? 'da' : tt === 'loi' ? 'loi' : 'yen'); });
      oNx.set(e.lenhId, o);
    }
    return o;
  };
  /* GD-20b (H2, mockup ⑫ B3): "Bạn đã ghi" phần Chung (vi phạm · xử lý · tình hình) 30 ngày gần nhất — MỘT lần khi mở panel. Khối cạnh Nhận xét chung (nháp);
     "Chèn cho n em" đầu danh sách cho em còn trống nhận xét (tự lưu nháp + Hoàn tác 10 giây); em được chèn mang chip "Đã chèn" tới khi GV mở em đó. Vẫn bấm Xác nhận. */
  const toiId = useSession().session?.user?.id ?? null;
  const daGhi = useApi<DuLieuChuDaGhi>(ghi ? `/classes/${dto.lop.id}/chu-da-ghi?tu=${addDaysIso(dto.homNay, -30)}&den=${dto.homNay}` : null, [dto.lop.id, ghi]);
  const emDaGhi = (e: PhieuEm) => daGhi.data?.em.find((x) => x.id === e.studentId);
  const datNx = (e: PhieuEm, v: string) => { setNhanXet((m) => ({ ...m, [e.lenhId]: v })); oCua(e).go(v); return oCua(e).luu(); };
  const chenMot = useChen(nhap, (v) => { if (em) void datNx(em, v); }, homNay, toiId, em?.lenhId);
  const [daChenEm, setDaChenEm] = useState<ReadonlySet<number>>(new Set());
  useEffect(() => { if (chon != null) setDaChenEm((s) => { if (!s.has(chon)) return s; const m = new Set(s); m.delete(chon); return m; }); }, [chon]);
  const loNx = useChenLo<{ e: PhieuEm; cau: string }>((c) => datNx(c.e, c.cau), async (c) => {
    await oCua(c.e).luu();
    if (oCua(c.e).nhap().trim() === c.cau.trim()) await datNx(c.e, '');
  });
  const choChenNx = !ghi ? [] : dto.ds.flatMap((e) => {
    if (e.xacNhan || (nhanXet[e.lenhId] ?? e.nhanXetChung ?? '').trim()) return [];
    const x = cauBanGiao(emDaGhi(e), 'chung');
    return x ? [{ e, cau: x.chu }] : [];
  });
  const luuNhapNx = () => {
    if (!em || em.xacNhan || !ghi || nhanXet[em.lenhId] === undefined) return;
    void oCua(em).luu();
  };

  const xacNhan = async (): Promise<boolean> => {
    if (!em) return false;
    setDaBam(true);
    if (thieu) return false;
    setBusy(true);
    try {
      await hang.xong();
      await api.post(`/lenh-chuyen/${em.lenhId}/xac-nhan`, { nhanXetChung: nhap.trim() });
      invalidate('/lenh-chuyen'); invalidate('/classes'); invalidate('/my-work'); invalidate('/students'); invalidate('/yeu-cau');
      toast.push('ok', t('Đã xác nhận bàn giao {ten}', { ten: em.ten }));
      const con = dto.ds.filter((e) => !e.xacNhan && e.lenhId !== em.lenhId);
      onDone(); reload();
      if (con.length) setChon(con[0].lenhId);
      return true;
    } catch (e: any) { toast.push('error', e.message); return false; } finally { setBusy(false); }
  };
  /* GD-4d (lời 36, dòng 40c ⓪): em CUỐI chưa xác nhận + còn việc kế → "Đóng" · Xác nhận · "Xác nhận · việc tiếp ›"; em khác còn chờ thì Xác nhận tự sang em kế trong panel. */
  const gopTiep = !!onTiep && ghi && !!em && !em.xacNhan && dsXn === 1;
  const luuSua = async () => {
    if (!em) return;
    setDaBam(true);
    if (thieu) return;
    setBusy(true);
    try {
      await api.put(`/lenh-chuyen/${em.lenhId}/ban-giao`, { nhanXetChung: nhap.trim() });
      invalidate('/lenh-chuyen'); invalidate('/students');
      toast.push('ok', t('Đã lưu bàn giao {ten}', { ten: em.ten }));
      setDangSua(false); setDaBam(false); reload();
    } catch (e: any) { toast.push('error', e.message); } finally { setBusy(false); }
  };
  const luuDienThay = async () => {
    if (!dienThay || !dienThay.chu.trim()) return;
    try {
      await api.put(`/lenh-chuyen/${dienThay.lenhId}/ban-giao-mon`, { mon: dienThay.mon, noiDung: dienThay.chu.trim() });
      invalidate('/lenh-chuyen'); invalidate('/my-work');
      setDienThay(null); reload();
    } catch (er: any) { toast.push('error', er.message); }
  };

  const chuaMon = em ? em.mon.filter((m) => (!m.noiDung || m.lamLai) && !m.cungGv) : [];   // môn "Cùng GV" không chờ (chủ SP 30/10)
  /* Lỗi chủ SP 30/10: số ngày quá hạn bàn giao của từng em (null = chưa quá / đã xác nhận). */
  const quaHan = (e: { hanGvcn: string | null; xacNhan: unknown }) => {
    const v = !e.xacNhan && e.hanGvcn ? deadlineView({ kind: 'viec-van-hanh', due: e.hanGvcn, today: homNay }) : null;
    return v?.tone === 'overdue' ? v.daysOverdue : null;
  };
  const quaHanSom = quaHan({ hanGvcn: dto.hanGvcn, xacNhan: null });
  /* CV-5b (d17): tiêu đề "lớp cũ → lớp mới" khi cả đợt cùng lớp đích. */
  const dsDich = [...new Set(dto.ds.map((e) => e.lopDich?.code).filter(Boolean))];
  const lopDich = dsDich.length === 1 ? dsDich[0] : null;
  /* Môn cùng GV ở lớp mới gộp MỘT hàng ("L + S · Cùng GV ở lớp mới"); môn còn lại mỗi môn một hàng (Viết / Sửa tại hàng). */
  const monCungGv = em ? em.mon.filter((m) => m.cungGv && !m.noiDung) : [];

  return (
    <KhungPanel hd="ban-giao" quayLai={quayLai} rong="vua" loai={ghi ? t('Việc · Bàn giao') : t('Bàn giao · đọc')} tieuDe={`${t('Bàn giao')} · ${dto.lop.code}${lopDich ? ` → ${lopDich}` : ''}`} onDong={onClose}
      quyChe={ghi && em && !em.xacNhan ? quyCheBanGiao(true, dto.hanGvcn, homNay) : null}
      /* CV-5b (mockup v30 d17): dòng phụ "GVCN · a/b HV đã xác nhận"; Phụ trách · Theo dõi · Hạn ở khối đầu của khung việc chung (Công việc, LPB-3) — không lặp ở đây. */
      ngCanh={chiDoc ? undefined : <span className="tabular-nums">{t('GVCN')} · <b className="font-semibold text-slate-200">{t('{a}/{b} HV đã xác nhận', { a: dto.daXacNhan, b: dto.tong })}</b>{quaHanSom != null && <> · {dto.hanGvcnEm} <QuaHan ngay={quaHanSom} /></>}</span>}
      chan={{
        daSua: daSuaNx,
        huy: gopTiep ? null : suaPhieu
          ? { nhan: t('Huỷ thay đổi'), disabled: busy, onClick: () => { setDangSua(false); setDaBam(false); setDienThay(null); setNhanXet((m) => { const { [em!.lenhId]: _, ...con } = m; return con; }); } }
          : { nhan: t('Đóng'), onClick: onClose },
        /* CV-5b (d17): "Tự lưu khi rời ô" ở chân trái; "Môn còn trống: GVBM vẫn ghi sau xác nhận" vào ⓘ (bỏ chú thích tĩnh). */
        trai: ghi && em && !em.xacNhan ? <span className="text-[13px] text-dim">{t('Tự lưu khi rời ô')}</span> : undefined,
        phu: gopTiep ? <><NutDongPanel busy={busy} /><button type="button" className="btn min-h-[44px] sm:min-h-0" onClick={() => void xacNhan()} disabled={busy || (canNx && !nhap.trim())} title={canNx && !nhap.trim() ? t('Viết nhận xét chung trước khi xác nhận') : undefined}>{dich(CHU_CHUYEN_LOP.banGiao)}</button></> : undefined,
        chinh: gopTiep && onTiep ? (
          <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" onClick={() => void luuRoiTiep(xacNhan, onTiep)} disabled={busy || (canNx && !nhap.trim())} title={canNx && !nhap.trim() ? t('Viết nhận xét chung trước khi xác nhận') : undefined}>{t('Xác nhận · việc tiếp ›')}</button>
        ) : ghi && em && !em.xacNhan ? (
          <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" onClick={xacNhan} disabled={busy || (canNx && !nhap.trim())} title={canNx && !nhap.trim() ? t('Viết nhận xét chung trước khi xác nhận') : dich(CHU_CHUYEN_LOP.banGiao)}>{t('Xác nhận · {n} HV', { n: 1 })}</button>
        ) : suaPhieu ? (
          <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" onClick={luuSua} disabled={busy}>{busy ? t('Đang lưu…') : t('Lưu')}</button>
        ) : !chiDoc && em?.xacNhan && em.suaDuoc && (ghi || dto.nguoiXem.ql) ? (
          <button type="button" className="btn min-h-[44px] sm:min-h-0" onClick={() => setDangSua(true)}>{t('Sửa')}</button>
        ) : undefined,
        conThieu: daBam && thieu && em && (ghi || suaPhieu) ? [{ nhan: t('Nhận xét chung'), oId: 'o-nhan-xet' }] : undefined,
      }}>
      {dto.ds.length === 0 && <p className="mt-3 text-sm text-slate-400">{t('Không có HV nào cần bàn giao.')}</p>}
      {em && (
        <div className={`grid gap-4 pt-3 ${chiDoc ? '' : 'md:grid-cols-[236px_minmax(0,1fr)]'}`}>
          {!chiDoc && <DsEmBanGiao nhan={t('Học viên cần bàn giao')} ds={dto.ds.map((e) => ({ ...e, id: e.lenhId }))} chon={em.lenhId} onChon={setChon}
            /* BAN-GIAO-DOT (PTA rà #2249): nhiều đợt còn chờ → mỗi đợt một khối theo mã tuần chuyển, đợt mới trên cùng, "a/b đã xác nhận" từng đợt. */
            nhom={dto.dot.length > 1 ? { khoa: (e) => e.dot, nhan: (k) => { const d = dto.dot.find((x) => x.tuan === k); return d ? <>{tuanLich(d.tuan, homNay)} · {t('{a}/{b} đã xác nhận', { a: d.daXacNhan, b: d.tong })}</> : null; } } : undefined}
            dau={loNx.vua ? <DaiChenLo n={loNx.vua.length} onHoanTac={() => { void loNx.hoanTac(); setDaChenEm(new Set()); }} />
              : choChenNx.length >= 2 ? <button type="button" className="btn btn-sm min-h-[44px] justify-center sm:min-h-0"
                onClick={() => { void loNx.chenLo(choChenNx); setDaChenEm(new Set(choChenNx.map((c) => c.e.lenhId))); }}>{t('Chèn cho {n} HV', { n: choChenNx.length })}</button> : undefined}
            trangThai={(e) => daChenEm.has(e.lenhId) && !e.xacNhan ? { khoa: 'thieu', nhan: t('Đã chèn') }
              : { khoa: e.phieu.khoa === 'da-xac-nhan' ? 'du' : e.phieu.khoa === 'mon' ? 'thieu' : 'muted', nhan: dich(e.phieu.nhan) }}
            phu={(e) => (
              <>
                <span className="min-w-0 truncate">{e.lopDich ? `→ ${e.lopDich.code} · ${tuanLich(e.tuan, homNay)}` : e.huong === 'bao_luu' ? `${t('Tạm dừng học (bảo lưu)')}${e.ngayXemLai ? ` · ${t('xem lại {tuan}', { tuan: tuanLich(e.ngayXemLai, homNay) })}` : ''}` : tuanLich(e.tuan, homNay)}</span>
                {quaHan(e) != null && <QuaHan ngay={quaHan(e)} />}
              </>
            )} />}

          <div className="min-w-0 space-y-4">
            {/* CV-5b (d17): trạng thái HV chỉ khi đáng nói (đã xác nhận / chờ môn) — tên HV đã ở danh sách bên trái. */}
            {(em.xacNhan || (!em.xacNhan && chuaMon.length > 0)) && (
              <div className="flex flex-wrap items-center gap-2">
                {!em.xacNhan && chuaMon.length > 0 && <Nhan tone="soon">{t('Chờ môn {ds}', { ds: chuaMon.map((m) => m.ngan).join(', ') })}</Nhan>}
                {em.xacNhan && <Nhan tone="ok">{t('Đã xác nhận')}</Nhan>}
              </div>
            )}

            {/* CV-5b (d17): "Cần lưu ý" — việc còn dở + Case đang mở (chi tiết kết quả khoá, ý thức, Tuyến ở "Chi tiết" gập dưới). */}
            <section aria-label={t('Cần lưu ý')}>
              <p className="cs-nhan !mt-0">{t('Cần lưu ý')}</p>
              <div className="bg-luu-y">
                {em.tuDien ? <>
                  <span><span className="bg-nhan">{t('Việc dở')}</span> {dich(em.tuDien.viecConDo)}</span>
                  <span><span className="bg-nhan">{t('Case')}</span> {em.tuDien.caseMo.length ? em.tuDien.caseMo.map((c) => dich(c.ten)).join(' · ') : t('Không có')}</span>
                </> : <span className="text-faint">{t('Chưa có dữ liệu tự điền.')}</span>}
              </div>
            </section>

            <section aria-label={t('Thông tin bàn giao của GVBM')}>
              <p className="cs-nhan !mt-0">{t('Môn cần bàn giao')}{ghi && !em.xacNhan && em.mon.some((m) => !dto.nguoiXem.monDay?.includes(m.ma) && !m.cungGv) && <span className="ml-2 font-normal text-faint">{t('GVCN viết được')}</span>}</p>
              <ul className="bg-mon m-0 list-none p-0">
                {monCungGv.length > 0 && (
                  <li className="bg-mon-hang">
                    <b>{monCungGv.map((m) => m.ngan).join(' + ')}</b>
                    <span className="text-dim">{t('Cùng GV ở lớp mới · không cần bàn giao')}</span>
                  </li>
                )}
                {em.mon.filter((m) => !(m.cungGv && !m.noiDung)).map((m) => (
                  <li key={m.ma} className="bg-mon-hang">
                    <abbr title={m.ten} className="font-bold text-slate-100 no-underline">{m.ngan}</abbr>
                    <div className="min-w-0">
                      {m.noiDung ? (
                        <span className="text-slate-200"><ChuDich chu={m.noiDung} nguon={m.id ? { bang: 'ban_giao_mon', id: m.id, cot: 'noi_dung' } : null} /> <span className="text-slate-500">— {m.nguoiGhi}, {ngay(m.ghiLuc, homNay)}{em.xacNhan && m.ghiLuc && m.ghiLuc > em.xacNhan.luc ? ` · ${t('bổ sung')}` : ''}{m.lamLai ? '' : ' ✓'}</span>
                          {m.lamLai && <> <Nhan tone="soon">{t('Cần làm lại')}</Nhan></>}</span>
                      ) : em.xacNhan ? (
                        <span className="text-slate-500">{t('GVBM chưa bàn giao')}</span>
                      ) : (
                        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className="text-slate-400">{t('Chưa có')}{m.gvbm.length ? ` · ${m.gvbm.join(', ')}` : ''}, <Han loai="viec-van-hanh" han={em.hanGvbm} /></span>
                          {/* #8 (G4-07): môn của chính người xem (GVCN dạy luôn L, R) → "Viết", không "Điền thay". */}
                          {ghi && <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" aria-label={`${t('Viết')} ${m.ngan} · ${em.ten}`} onClick={() => setDienThay({ lenhId: em.lenhId, mon: m.ma, chu: '' })}>{t('Viết')}</button>}
                        </span>
                      )}
                      {suaPhieu && (dto.nguoiXem.monGhi.includes(m.ma) || dto.nguoiXem.ql) && !(dienThay?.lenhId === em.lenhId && dienThay.mon === m.ma) && (
                        <button type="button" className="link ml-2 border-0 bg-transparent p-0 text-xs" onClick={() => setDienThay({ lenhId: em.lenhId, mon: m.ma, chu: m.noiDung ?? '' })}>
                          {m.noiDung ? t('Sửa') : t('Viết')}
                        </button>
                      )}
                      {dienThay && dienThay.lenhId === em.lenhId && dienThay.mon === m.ma && (
                        <span className="mt-1 flex flex-wrap items-center gap-1.5">
                          <input className="field min-w-[14rem] flex-1" autoFocus maxLength={500} aria-label={t('{viec} môn {mon}', { viec: m.noiDung ? t('Sửa') : t('Viết'), mon: m.ngan })} value={dienThay.chu}
                            placeholder={t('Viết một câu…')} onChange={(e) => setDienThay({ ...dienThay, chu: e.target.value })}
                            onKeyDown={(e) => { if (e.key === 'Enter') void luuDienThay(); if (e.key === 'Escape') { e.stopPropagation(); setDienThay(null); } }} />
                          <button type="button" className="btn btn-sm btn-primary" disabled={!dienThay.chu.trim()} onClick={luuDienThay}>{t('Lưu')}</button>
                          <button type="button" className="btn btn-sm" onClick={() => setDienThay(null)}>{t('Đóng')}</button>
                        </span>
                      )}
                    </div>
                  </li>
                ))}
                {em.writingCu && (
                  <li className="bg-mon-hang">
                    <span className="font-bold text-slate-500">W</span>
                    <span className="min-w-0 text-slate-400">{em.writingCu.noiDung} <span className="text-slate-500">— {em.writingCu.nguoiGhi}, {ngay(em.writingCu.ghiLuc, homNay)} · {t('Writing · cũ, trước khi tách W1 / W2')}</span></span>
                  </li>
                )}
              </ul>
            </section>

            <Truong nhan={t('Nhận xét')} batBuoc={canNx && ((ghi && !em.xacNhan) || suaPhieu)} dem={canNx && ((ghi && !em.xacNhan) || suaPhieu) ? { co: nhap.trim().length, can: NHAN_XET_TOI_THIEU } : undefined}
              loi={daBam && thieu && (ghi || suaPhieu) ? t('Cần ít nhất {n} ký tự', { n: NHAN_XET_TOI_THIEU }) : null}>
              {/* GD-20b (B3): khối "Bạn đã ghi tháng này" bên phải ô (chỉ khi đang viết nháp); không có câu → ô rộng như cũ. */}
              <div className={`viet-ghi${ghi && !em.xacNhan && chuCuaPhan(emDaGhi(em), 'chung').length ? '' : ' mot'}`}>
                <div className="o-chu">
                  <textarea id="o-nhan-xet" className="field w-full" rows={3} readOnly={docThoi || (!!em.xacNhan && !suaPhieu)} aria-invalid={daBam && thieu && (ghi || suaPhieu)}
                    value={nhap} placeholder={docThoi ? undefined : t('Ví dụ: HV chăm, ngại nói trước lớp. Mẹ theo sát, liên hệ qua Zalo.')}
                    onChange={(e) => { setNhanXet((m) => ({ ...m, [em.lenhId]: e.target.value })); oCua(em).go(e.target.value); }} onBlur={luuNhapNx} />
                  {ghi && !em.xacNhan && <DuoiOChu tai={daGhi.loading} loi={!!daGhi.error} onThuLai={daGhi.reload} chen={chenMot.gan} onHoanTac={chenMot.hoanTac} />}
                </div>
                {ghi && !em.xacNhan && <KhoiDaGhi nhan={t('Bạn đã ghi tháng này')} ds={chuCuaPhan(emDaGhi(em), 'chung')} toiId={toiId} homNay={dto.homNay}
                  daChen={chenMot.daChen} onChen={chenMot.chen} gapDau={!!nhap.trim()} chu={nhap} key={em.lenhId} />}
              </div>
            </Truong>
            {ghi && !em.xacNhan && (nxLuu !== 'yen' || !canNx) && (
              <p className="m-0 -mt-2 text-xs text-slate-500" aria-live="polite">
                {nxLuu === 'luu' ? t('Đang lưu…') : nxLuu === 'da' ? <span className={LOP_DA_LUU}>{t('✓ Đã lưu')}</span> : nxLuu === 'loi' ? <span className="text-late">{t('Không lưu được — chữ vẫn giữ, thử lại khi rời ô.')}</span> : null}
                {!canNx && nxLuu === 'yen' && t('GVCN lớp mới là bạn — nhận xét chung không bắt buộc.')}
              </p>
            )}
            {/* P14 DICH: dịch nhận xét ĐÃ LƯU (chưa gõ đổi) — bản dịch hiện dưới ô, không vào ô; ngoài <label> để nút không bấm nhầm vào ô. */}
            {em.nhanXetChung && nhap === em.nhanXetChung && (
              <p className="m-0 -mt-2 whitespace-pre-wrap break-words text-[13px] text-slate-300"><ChuDich chu={em.nhanXetChung} nguon={{ bang: 'lenh_chuyen_lop', id: em.lenhId, cot: 'nhan_xet_chung' }} anGoc /></p>
            )}
            {em.xacNhan && (
              <p className="m-0 text-xs text-slate-400">
                {t('Xác nhận bởi {ai}', { ai: em.xacNhan.boi ?? t('GVCN') })} · {ngay(em.xacNhan.luc, homNay)}
              </p>
            )}
            {!ghi && !em.xacNhan && dto.nguoiXem.xemTuNguon && <p className="m-0 text-xs text-slate-400">{chenHan(t('GVCN lớp cũ xác nhận · hạn {han:ban_giao_chuyen_lop} · Head xác nhận được'))}</p>}
            {/* CV-5b (d17): "Chi tiết" gập — phần tự điền đủ (kết quả khoá, ý thức…) + Tuyến chuyển lớp của HV (LPB-3), giữ nguyên nội dung cũ. */}
            <details className="bg-chi-tiet">
              <summary><b>{t('Chi tiết')}</b> <span className="text-dim">{t('Kết quả khoá · Ý thức')}</span></summary>
              <div className="flex flex-col gap-3 pt-3">
                <TuDienEm tuDien={em.tuDien} daChup={em.tuDienDaChup} />
                <TuyenEm lenhId={em.lenhId} />
              </div>
            </details>
          </div>
        </div>
      )}
      {!chiDoc && dsXn === 0 && dto.ds.length > 0 && <p className="mt-4 text-xs text-slate-400">{t('Đã xác nhận đủ {n} HV.', { n: dto.tong })}</p>}
    </KhungPanel>
  );
}

// ==================================================================== G · GVBM

/**
 * Cột "Kết quả" của bảng GVBM (GD-20b, chủ SP duyệt #1745: "cho điểm xuống dòng và làm rõ"): dòng 1 lượt + tổng (Overall / %) đậm, ✓ / ✗ màu như ô điểm;
 * dòng 2 điểm từng kỹ năng lưới hai cột, chữ số đều, kỹ năng đang bàn giao đậm hơn. Cùng nguồn `diemMon` (FT: kỹ năng bàn giao; lớp thường: mọi môn).
 */
/**
 * LPB-3 [XM-2] (mockup v28 L6b): Tuyến Chuyển lớp của em đang xem — tuyến tính theo LỆNH (một em), việc Bàn giao GVCN là của cả lớp nên khối giao việc không mang tuyến;
 * tải khi chọn em (`GET /tuyen/chuyen_lop/:lệnh`, quyền = xem Ý thức em). Không xem được / lỗi → không vẽ (phần bàn giao vẫn dùng được).
 */
function TuyenEm({ lenhId }: { lenhId: number }) {
  const { data } = useApi<Tuyen>(`/tuyen/chuyen_lop/${lenhId}`, [lenhId]);
  return <KhoiTuyen tuyen={data} />;
}

function KetQuaBanGiao({ d, monBanGiao }: { d: DiemHv; monBanGiao: readonly string[] }) {
  const pt = d.soVoi?.nhan === 'ngưỡng' || d.donVi === '%';
  const datTong = d.overall === null || !d.soVoi ? null : d.overall >= d.soVoi.v;
  const doc = [d.luot, d.overall === null ? null : `${dauDiem(datTong) ?? ''} ${chuDiem(d.overall, pt)}`.trim(), ...d.kn.map((kn) => nhanDocDiem(kn, d.soVoi))].filter(Boolean).join(' · ');
  return (
    <span className="grid gap-1" aria-label={doc}>
      <span aria-hidden="true" className="text-[14px] font-semibold text-slate-100">
        {d.luot}{d.tam ? ` · ${t('tạm')}` : ''}
        {d.overall !== null && <> <b className={`tabular-nums ${datTong === null ? '' : lopKq(mucDiem(datTong, d.overall, d.soVoi?.v))}`}>{dauDiem(datTong) ? `${dauDiem(datTong)} ` : ''}{chuDiem(d.overall, pt)}</b></>}
      </span>
      <span aria-hidden="true" className="grid grid-cols-[repeat(2,max-content)] gap-x-4 gap-y-0.5 text-[13px] tabular-nums">
        {d.kn.map((kn) => {
          const dang = monBanGiao.includes(kn.k);
          return (
            <span key={kn.k} className={dang ? 'font-semibold text-slate-100' : 'text-slate-400'}>
              {kn.k}{' '}
              {kn.v === null ? '—' : <span className={kn.dat === null ? '' : lopKq(mucDiem(kn.dat, kn.v, d.soVoi?.v))}>{dauDiem(kn.dat) ? `${dauDiem(kn.dat)} ` : ''}{chuDiem(kn.v, pt)}</span>}
            </span>
          );
        })}
      </span>
    </span>
  );
}

/** Ô GVBM được mở cùng: GV dạy cả W1 + W2 → hai cột cùng bảng (chủ SP 03/11, mockup v11 đã duyệt); `mon` có thể là "writing1,writing2". */
function monMo(mon: string | null | undefined, monToi: readonly string[]): string[] {
  const xin = (mon ?? '').split(',').filter((m) => monToi.includes(m));
  const ds = xin.length ? xin : monToi.slice(0, 1);
  const w = ['writing1', 'writing2'];
  return ds.some((m) => w.includes(m)) && w.every((m) => monToi.includes(m)) ? [...ds.filter((m) => !w.includes(m)), ...w] : ds;
}

type TtO = 'idle' | 'go' | 'dang' | 'xong' | 'loi';

function BangGvbm({ dto, mons, lenhId, onClose, onDone, reload, quayLai, onTiep = null }: Chung & { mons: string[] }) {
  const toast = useToast();
  const { homNay } = useNgayNghiepVu();
  const hai = mons.length > 1;
  const mDs = mons.map((m) => dto.lop.mon.find((x) => x.ma === m)!);
  const k = (e: PhieuEm, m: string) => `${e.lenhId}|${m}`;
  const [chu, setChu] = useState<Record<string, string>>({});
  const [tt, setTt] = useState<Record<string, { tt: TtO; loi?: string }>>({});
  const oMon = (e: PhieuEm, m: string) => e.mon.find((x) => x.ma === m);
  /* Em không học môn (N13) không có dòng môn đó; "Cùng GV" → không cần câu (chủ SP 30/10). AUDIT-1611 A1-22: cùng tập với dải hồ sơ lớp và việc
     "Bàn giao môn" (`viecBanGiao`, `daiLop`: bỏ em cùng GV) — một số ở ba nơi. Ô của em cùng GV vẫn vẽ, vẫn sửa được. */
  const can = (e: PhieuEm, m: string) => !!oMon(e, m) && !oMon(e, m)!.cungGv;
  const daCo = (e: PhieuEm, m: string) => (!!oMon(e, m)?.noiDung && !oMon(e, m)?.lamLai) || tt[k(e, m)]?.tt === 'xong';
  const dem = mons.map((m) => ({ m, can: dto.ds.filter((e) => can(e, m)).length, da: dto.ds.filter((e) => can(e, m) && daCo(e, m)).length }));
  const han = useMemo(() => mons.map((m) => dto.theoMon.find((x) => x.ma === m)?.han).filter((x): x is string => !!x).sort()[0] ?? null, [dto, mons]);
  /* F01 (audit 03/11): mỗi ô một lượt lưu (`taoOLuu`) — gõ tiếp khi đang lưu thì phản hồi bản cũ không báo "Đã lưu"; Đóng chờ lần lưu đang chạy. */
  const hang = useHangLuu();
  const daDoiPhieu = useLamMoiPhieuKhiDong();
  const chuRef = useRef(chu);
  chuRef.current = chu;
  const oO = useRef(new Map<string, ReturnType<HangLuu['o']>>()).current;
  const oCua = (e: PhieuEm, m: string) => {
    let o = oO.get(k(e, m));
    if (!o) {
      o = hang.o(k(e, m), oMon(e, m)?.noiDung ?? '',
        (v) => api.put(`/lenh-chuyen/${e.lenhId}/ban-giao-mon`, { mon: m, noiDung: v ?? '' })
          .then(() => { daDoiPhieu(); invalidateGop('/my-work', '/classes'); return null; }, (er: any) => er?.message ?? ''),
        (moi, lyDo) => setTt((x) => ({ ...x, [k(e, m)]: moi === 'loi'
          ? { tt: 'loi', loi: lyDo || t('Không lưu được — chữ vẫn giữ, thử lại khi rời ô.') }
          : { tt: moi === 'idle' && o!.chuaLuu() ? 'go' : moi } })));
      oO.set(k(e, m), o);
    }
    return o;
  };
  /* Ô có chữ khác bản máy chủ (lưu lỗi / chưa rời ô) → ✕ / Esc hỏi trước khi đóng. */
  const daSua = Object.keys(chu).some((kk) => oO.get(kk)?.chuaLuu());
  const dongHan = () => { onDone(); onClose(); };
  const baoChuaLuu = (n: number) => toast.push('error', t('Còn {n} ô chưa lưu được — chữ vẫn giữ. Rời ô để lưu lại; bấm Đóng lần nữa thì chữ ở ô lỗi sẽ mất.', { n }));
  const dong = dongSauKhiLuu(hang, dongHan, baoChuaLuu);
  const idO = (lenh: number, m: string) => `o-bg-${lenh}-${m}`;

  /* GD-20b (H2, mockup ⑫ B1 · B2): "Bạn đã ghi" 30 ngày gần nhất của lớp nguồn — MỘT lần khi mở bảng. Ô trống (không "Cùng GV", không khoá) có gợi ý → dòng
     "nguồn · câu" + Chèn dưới ô; ≥ 2 ô như thế → "Chèn cho n em" (MT gần nhất, không có thì Case), tự lưu như gõ + Hoàn tác 10 giây. */
  const toiId = useSession().session?.user?.id ?? null;
  const daGhi = useApi<DuLieuChuDaGhi>(`/classes/${dto.lop.id}/chu-da-ghi?tu=${addDaysIso(dto.homNay, -30)}&den=${dto.homNay}`, [dto.lop.id]);
  const goiY = (e: PhieuEm, m: string) => cauBanGiao(daGhi.data?.em.find((x) => x.id === e.studentId), m);
  const oTrongChen = (e: PhieuEm, m: string) => {
    const om = oMon(e, m);
    return !!om && !(om.cungGv && !om.noiDung) && !(e.xacNhan && !e.suaDuoc) && !(chu[k(e, m)] ?? om.noiDung ?? '').trim();
  };
  const datO = (e: PhieuEm, m: string, v: string) => {
    setChu((x) => ({ ...x, [k(e, m)]: v }));
    oCua(e, m).go(v);
    return oCua(e, m).luu();
  };
  /* Hoàn tác: chờ lần lưu, rồi gỡ câu nếu ô vẫn đúng câu vừa chèn (máy chủ không nhận câu rỗng — đường `go-chen`). */
  const goO = async (e: PhieuEm, m: string, cau: string) => {
    const o = oCua(e, m);
    await o.luu();
    if (o.nhap().trim() !== cau.trim()) return;
    try {
      const r = await api.post<{ ok: boolean }>(`/lenh-chuyen/${e.lenhId}/ban-giao-mon/go-chen`, { mon: m, noiDung: cau });
      if (!r.ok) return;
      o.nhanGoc('');
      setChu((x) => ({ ...x, [k(e, m)]: '' }));
      setTt((x) => ({ ...x, [k(e, m)]: { tt: 'idle' } }));
    } catch (er: any) { toast.push('error', er?.message ?? t('Không lưu được — chữ vẫn giữ, thử lại khi rời ô.')); }
  };
  const lo = useChenLo<{ e: PhieuEm; m: string; cau: string }>((c) => datO(c.e, c.m, c.cau), (c) => goO(c.e, c.m, c.cau));
  const choChen = dto.ds.flatMap((e) => mons.flatMap((m) => { const x = oTrongChen(e, m) ? goiY(e, m) : null; return x ? [{ e, m, cau: x.chu }] : []; }));
  const hoanTacLo = async () => { await lo.hoanTac(); daDoiPhieu(); invalidateGop('/my-work', '/classes'); reload(); };

  useEffect(() => {
    if (lenhId == null) return;
    const el = document.getElementById(idO(lenhId, mons[0]));
    el?.scrollIntoView({ block: 'center' });
    el?.focus();
  }, [lenhId]);   // eslint-disable-line react-hooks/exhaustive-deps

  /** `giu`: phiếu cần làm lại (OV-3b) — lưu lại đúng chữ cũ cũng là xác nhận lại. */
  const ghi = async (e: PhieuEm, m: string, giu = false) => {
    const v = (chuRef.current[k(e, m)] ?? oMon(e, m)?.noiDung ?? '').trim();
    if (!v) return;
    if (!giu) { void oCua(e, m).luu(); return; }
    try {
      await api.put(`/lenh-chuyen/${e.lenhId}/ban-giao-mon`, { mon: m, noiDung: v });
      setTt((x) => ({ ...x, [k(e, m)]: { tt: 'xong' } }));
      invalidate('/lenh-chuyen'); invalidate('/my-work'); invalidate('/classes');
      reload();
    } catch (er: any) { setTt((x) => ({ ...x, [k(e, m)]: { tt: 'loi', loi: er.message } })); }
  };
  /* "Còn … ↑": tới ô còn trống đầu tiên (theo thứ tự em, rồi cột). */
  const conThieu = dem.filter((x) => x.can > x.da);
  const denThieu = () => {
    for (const e of dto.ds) for (const m of mons) if (can(e, m) && !daCo(e, m)) { document.getElementById(idO(e.lenhId, m))?.focus(); return; }
  };
  const ngan = (m: string) => dto.lop.mon.find((y) => y.ma === m)?.ngan ?? m;
  /* GD-20b (chủ SP duyệt #1745): Kết quả gọn (hai dòng), Thông tin bàn giao đủ rộng. */
  const cot = hai ? 'sm:grid-cols-[170px_150px_minmax(0,1fr)_minmax(0,1fr)]' : 'sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,2.2fr)]';
  const oTrong = (chuO: string) => (
    <span className="flex min-h-[44px] items-center rounded-lg border border-dashed px-2.5 text-[13px] text-slate-500 sm:min-h-[40px]" style={{ borderColor: 'var(--line-strong)' }}>{chuO}</span>
  );
  const nhanTt: Record<TtO, string> = { idle: '', go: t('● Đang gõ · lưu khi rời ô'), dang: t('Đang lưu…'), xong: t('✓ Đã lưu'), loi: '' };

  return (
    <KhungPanel hd="ban-giao" quayLai={quayLai} rong={hai ? 'vua' : 'rong'} loai={t('Việc · Bàn giao')} onDong={dong}
      quyChe={conThieu.length ? quyCheBanGiao(false, han, homNay) : null}
      tieuDe={hai ? t('Bàn giao môn {mon} · {lop}', { mon: mDs.map((x) => x.ngan).join(' · '), lop: dto.lop.code }) : t('Bàn giao môn {mon} ({ten})', { mon: mDs[0].ngan, ten: mDs[0].ten })}
      ngCanh={<span className="tabular-nums">{!hai && <>{dto.lop.code} · </>}{t('{n} HV', { n: dto.tong })}{han && <> · <Han loai="viec-van-hanh" han={han} /></>} · {hai ? t('mỗi HV một câu mỗi task') : t('mỗi HV một câu')}</span>}
      chan={{
        daSua,
        huy: { nhan: t('Đóng'), onClick: dongSauKhiLuu(hang, dongHan, baoChuaLuu, true) },
        /* GD-4d: ô tự lưu khi rời ô — còn việc kế thì "Việc tiếp ›" (chờ ô đang lưu như Đóng). GD-20b (mockup ⑫ B1 · E2, PTA rà #1745): luôn là nút chính, phải. */
        chinh: onTiep ? <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" onClick={dongSauKhiLuu(hang, () => { onDone(); onTiep(); }, baoChuaLuu, true)}>{t('Việc tiếp ›')}</button> : undefined,
        trai: (
          <span className="flex flex-wrap items-center gap-x-3 text-[13px] text-slate-400">
            <span className="tabular-nums">{hai ? null : t('{a}/{b} HV đã có', { a: dem[0].da, b: dem[0].can })}</span>
            {conThieu.length > 0 && (
              <button type="button" className="min-h-[44px] border-0 bg-transparent p-0 text-[13px] font-semibold text-soon hover:underline sm:min-h-0" onClick={denThieu}
                title={t('Tới HV còn thiếu')}>
                {hai ? t('Còn {ds} ↑', { ds: conThieu.map((x) => t('{mon}: {n} HV', { mon: ngan(x.m), n: x.can - x.da })).join(' · ') })
                  : t('Còn {n} HV ↑', { n: conThieu[0].can - conThieu[0].da })}
              </button>
            )}
          </span>
        ),
      }}>
      {/* GD-20b (B1 · B2): dải trên bảng — số em đã có · "Chèn cho n em"; sau chèn: "✓ Đã chèn n em · Hoàn tác" (10 giây). */}
      {(choChen.length >= 2 || lo.vua) && (
        <div className="mt-3 grid gap-2">
          {!lo.vua && (
            <div className="flex items-center gap-2.5 text-[13px] text-slate-400">
              {!hai && <span className="tabular-nums">{t('{a}/{b} HV đã có', { a: dem[0].da, b: dem[0].can })}</span>}
              <button type="button" className="btn btn-sm ml-auto min-h-[44px] sm:min-h-0" onClick={() => void lo.chenLo(choChen)}>{t('Chèn cho {n} HV', { n: choChen.length })}</button>
            </div>
          )}
          {lo.vua && <DaiChenLo n={new Set(lo.vua.map((c) => c.e.lenhId)).size} onHoanTac={() => void hoanTacLo()} />}
        </div>
      )}
      <div className="surface-2 mt-3 divide-y rounded-lg" style={{ borderColor: 'var(--line)' }} role="table" aria-label={t('Bàn giao môn {mon}', { mon: mDs.map((x) => x.ngan).join(' · ') })}>
        <div role="row" className={`hidden gap-3.5 px-3.5 py-2 text-[12px] font-semibold text-slate-500 sm:grid ${cot}`}>
          <span role="columnheader">{t('Học viên')}</span><span role="columnheader">{t('Kết quả')}</span>
          {hai ? dem.map((x, i) => (
            <span key={x.m} role="columnheader">{mDs[i].ngan} · {mDs[i].ten} <span className="font-normal tabular-nums">· {t('{a}/{b} HV đã có', { a: x.da, b: x.can })}</span></span>
          )) : <span role="columnheader">{t('Thông tin bàn giao')}</span>}
        </div>
        {dto.ds.map((e) => {
          const khoa = !!e.xacNhan && !e.suaDuoc;   // OV-13h: đã xác nhận vẫn sửa được, cả sau ngày chuyển lớp (khoá chỉ khi lệnh huỷ / không quyền)
          return (
            <div key={e.lenhId} role="row" className={`grid gap-x-3.5 gap-y-1.5 px-3.5 py-2.5 text-sm ${cot}`}>
              <span role="cell" className="ten-hv min-w-0 font-semibold text-slate-100">{e.ten}
                {e.lopDich && <span className="block text-xs font-semibold text-slate-500">→ {e.lopDich.code} · {tuanLich(e.tuan, homNay)}</span>}</span>
              <span role="cell" className="min-w-0 text-[13px] text-slate-400">
                {/* Mockup v11: FT — lượt mới nhất + điểm từng cột của bảng (W1 · W2 riêng), ✓ / ✗ so kỳ vọng của lượt; không có thì câu tự điền như cũ. */}
                {e.diemMon ? <KetQuaBanGiao d={e.diemMon} monBanGiao={mDs.map((x) => x.ngan)} /> : e.tuDien?.ketQua ? dich(e.tuDien.ketQua) : '—'}
              </span>
              {mons.map((m, i) => {
                const om = oMon(e, m);
                const cu = om?.noiDung ?? '';
                const s0 = tt[k(e, m)];
                return (
                  <span key={m} role="cell" className="min-w-0">
                    {hai && <span className="mb-1 flex items-center gap-1.5 text-[13px] font-bold text-slate-400 sm:hidden"><span className="rounded bg-[color:var(--accent-soft)] px-1.5 text-[12px] font-bold text-[color:var(--accent)]">{mDs[i].ngan}</span>{mDs[i].ten}</span>}
                    {!om ? oTrong(hai ? t('Không học {mon}', { mon: mDs[i].ngan }) : t('Không học {mon} · không cần bàn giao', { mon: mDs[i].ngan }))
                      : om.cungGv && !cu ? oTrong(t('Cùng GV · không cần bàn giao')) : <>
                      {/* GD-20b (chủ SP duyệt #1745): ô tự giãn theo chữ, xuống dòng — không cắt câu. Một câu: Enter không xuống dòng. */}
                      <textarea id={idO(e.lenhId, m)} rows={1} className="field block w-full resize-none overflow-hidden leading-normal sm:text-[14px]" maxLength={500} readOnly={khoa} autoComplete="off"
                        ref={(el) => { if (el) { el.style.height = 'auto'; el.style.height = `${el.scrollHeight + 2}px`; } }}
                        onKeyDown={(ev) => { if (ev.key === 'Enter') ev.preventDefault(); }}
                        aria-label={hai ? `${mDs[i].ngan} · ${e.ten}` : t('Bàn giao môn {mon} của {ten}', { mon: mDs[i].ngan, ten: e.ten })}
                        aria-invalid={s0?.tt === 'loi'} aria-describedby={s0?.tt === 'loi' ? `${idO(e.lenhId, m)}-loi` : undefined}
                        placeholder={t('Viết một câu…')} value={chu[k(e, m)] ?? cu}
                        onChange={(ev) => {
                          setChu((x) => ({ ...x, [k(e, m)]: ev.target.value }));
                          oCua(e, m).go(ev.target.value);
                          setTt((x) => ({ ...x, [k(e, m)]: { tt: x[k(e, m)]?.tt === 'dang' ? 'dang' : 'go' } }));
                        }}
                        onBlur={() => void ghi(e, m)} />
                      {!khoa && oTrongChen(e, m) && (() => {
                        const x = goiY(e, m);
                        if (!x) return null;
                        const n = nguonChuDaGhi(x, toiId, dto.homNay, m);
                        return (
                          <span className="goi-bg">
                            <span className="t" title={x.chu}><b>{n.dau}</b> · {x.chu}</span>
                            <button type="button" className="nut-chen" aria-label={t('Chèn câu {nguon}', { nguon: [n.dau, ...n.phu].join(' · ') })} onClick={() => void datO(e, m, x.chu)}>{t('Chèn')}</button>
                          </span>
                        );
                      })()}
                      {e.writingCu && !cu && (
                        <span className="mt-0.5 block text-xs text-slate-500">
                          <b className="font-semibold text-slate-400">{t('Writing · cũ')}:</b> {e.writingCu.noiDung}{e.writingCu.nguoiGhi ? ` — ${e.writingCu.nguoiGhi}, ${ngay(e.writingCu.ghiLuc, homNay)}` : ''}
                        </span>
                      )}
                      {s0?.tt === 'loi' ? <span id={`${idO(e.lenhId, m)}-loi`} role="alert" className="mt-0.5 block text-xs font-semibold text-late">{s0.loi}</span>
                        : s0 && nhanTt[s0.tt] && <span aria-live="polite" className={`mt-0.5 block text-xs font-semibold ${s0.tt === 'xong' ? 'text-done' : s0.tt === 'go' ? 'text-soon' : 'text-slate-400'}`}>{nhanTt[s0.tt]}</span>}
                      {!khoa && om.lamLai && s0?.tt !== 'xong' && (
                        <span className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                          <Nhan tone="soon">{t('Cần làm lại')}</Nhan><span className="text-slate-400">{t('Lộ trình đã đổi — sửa hoặc giữ câu cũ')}</span>
                          <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" onClick={() => void ghi(e, m, true)}>{t('Giữ và lưu')}</button>
                        </span>
                      )}
                    </>}
                  </span>
                );
              })}
            </div>
          );
        })}
      </div>
    </KhungPanel>
  );
}
