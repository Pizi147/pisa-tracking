import { MuiChev } from '../../ui/HangNhom.tsx';
import { Fragment, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { LOP_DA_LUU } from '../../ui/KhuonViec.tsx';
import { api, invalidate, invalidateGop } from '../../lib/api.ts';
import { useApi } from '../../lib/useApi.ts';
import { useToast } from '../../ui/Toast.tsx';
import { ErrorState, Skeleton } from '../../ui/ui.tsx';
import { Nhan } from '../../ui/Nhan.tsx';
import { KhungPanel, Truong } from '../../ui/KhungPanel.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { ChuDich } from '../../ui/ChuDich.tsx';
import { chuThieuBg, denHvBg, DongQuaHan, HangHvBanGiao, OChonBg, TuDienEm, baoXacNhanNhom, useDoiChon, useHangLuu, useXepThieuDau } from './banGiaoChung.tsx';
import { dongSauKhiLuu, theoLuot, type HangLuu } from '../../lib/luuChac.ts';
import { BUOC_CL, tenBuocTuyen, CHU_CHUYEN_LOP, NHAN_XET_TOI_THIEU, TRAN_CHU_DAI, chuDiem, dauDiem, mucDiem, luuRoiTiep, nhanDocDiem, quyCheBanGiao, tuanLich, gopCase, viecDoNgoaiLe, type DiemHv, type PhieuBanGiaoDto, type PhieuEm } from '@shared/domain/index.ts';
import { lopKq } from '../../ui/BieuTuong.tsx';
import { dich, t } from '@shared/i18n/index.ts';
import { KhoiTuyen } from '../yThuc/KhoiTuyen.tsx';
import type { Tuyen } from '../yThuc/kieu.ts';
import { useNgayHan } from '../../ui/hanNgan.ts';
import { BaoDoiViec } from '../congViec/KhoiGiaoViec.tsx';
import { useTrongKhung } from '../congViec/KhungViecChung.tsx';
import { DongHan } from '../../ui/DongHan.tsx';
import { hoanTacXoa } from '../../lib/thungRac.ts';

/**
 * BÀN GIAO (PR-CT, §3.1f Q30-2, mockup 20 màn F · G · đọc bàn giao) — MỘT panel, ba dạng theo người mở:
 *   F  GVCN lớp cũ (hoặc Quản lý xác nhận thay): mỗi em một hàng gập mở kèm trạng thái (43b, khung v75 màn 11), trong hàng là phiếu — Hệ thống tự điền (chỉ đọc),
 *      mỗi môn một câu của GVBM (Điền thay; OV-12h bỏ Nhắc), Nhận xét chung (bắt buộc ≥ 15 ký tự) → Xác nhận bàn giao.
 *   G  GVBM của môn: bảng mỗi em một câu, lưu khi rời ô.
 *   PR-B: danh sách em + tự điền dùng khung chung (`banGiaoChung.tsx`, cùng panel bàn giao đổi GV); nhận xét chung lưu nháp khi rời ô (Xác nhận vẫn
 *   kiểm ≥ 15 ký tự). Chủ SP 30/10: môn ở lớp mới vẫn đúng GV cũ dạy → "Cùng GV · không cần bàn giao"; GVCN cùng người → nhận xét chung tuỳ chọn.
 *   Đọc trước (N532): GV lớp mới mở từ dải Sắp chuyển khi phiếu chưa xác nhận — phần môn đã ghi, phần còn lại "Chờ {tên}", không phần tự điền.
 *   Quyền theo NGƯỜI, không theo cửa mở (N540 ③): lớp cũ, lớp mới, hồ sơ HV hay Công việc đều viết / sửa hạn / bỏ như nhau; không có quyền nào thì chỉ đọc, hiện "Xác nhận bởi …".
 * Lối vào: Công việc › việc Bàn giao · hồ sơ lớp › dải Bàn giao / Sắp nhận · hồ sơ học viên › dải Sắp chuyển (mở thẳng em đó — `lenhId`).
 * BAN-GIAO-NHAN (chủ SP 05/11): `docLenh` — hồ sơ HV (dải Đã chuyển, thẻ chương, chuông) mở MỘT phiếu theo lệnh, không cần quyền xem lớp cũ.
 */
export function BanGiaoPanel({ classId, docLenh, dich, sap, mon, lenhId, chiDot, onClose, onDone, quayLai, onTiep = null }: {
  /** N261: `dich` = mở từ lớp đích (dải Đã nhận / Sắp nhận — `sap`) — máy chủ chỉ trả em vào lớp này, đúng dải. */
  classId?: number; docLenh?: number; dich?: number | null; sap?: boolean; mon?: string | null; lenhId?: number | null; /** Đợt 71g: việc đã xong — chỉ HV của lần chuyển chứa `lenhId`. */ chiDot?: boolean; onClose: () => void; onDone: () => void;
  /** Việc kế ở danh sách Công việc (GD-4d) — GVCN: "Xác nhận · việc tiếp ›" ở em cuối; GVBM: "Việc tiếp ›". */
  onTiep?: (() => void) | null;
  /** OV-15h1: mở thay panel Lộ trình ở Tổng quan — "‹ Lộ trình" về lại panel đó. */
  quayLai?: { nhan: string; onClick: () => void };
}) {
  const { data, loading, error, reload } = useApi<PhieuBanGiaoDto>(
    /* BAN-GIAO-DOT: `lenh` — em mở thẳng (Cuối khoá, hồ sơ HV) thuộc đợt đã xong vẫn có trong panel (máy chủ thêm đúng đợt đó). */
    docLenh ? `/lenh-chuyen/${docLenh}/ban-giao` : `/lenh-chuyen/ban-giao?lop=${classId}${dich ? `&dich=${dich}${sap ? '&sap=1' : ''}` : ''}${mon ? `&mon=${encodeURIComponent(mon)}` : ''}${lenhId ? `&lenh=${lenhId}${chiDot ? '&dot=1' : ''}` : ''}`, [docLenh, classId, dich, sap, mon, lenhId, chiDot]);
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
  const nx = data.nguoiXem, monToi = nx.monGhi;
  /*
   * G: GVBM mở kèm môn của mình. GOPY-BG (góp ý GV 03/12, N80 · N128 ② mỗi người một việc): mở từ việc "Bàn giao môn" (`mon`) mà người xem ghi được
   * môn đó → LUÔN bảng môn (✓ / thứ tự theo môn mình) — kể cả Head / GVCN lớp khác kiêm dạy môn: trước đây rơi vào phiếu GVCN, HV chỉ ✓ khi GVCN
   * xác nhận và xếp theo đủ mọi môn → GV đã ghi xong môn mình vẫn thấy "chưa xong" vì GV môn khác chưa ghi.
   */
  const monViec = (mon ?? '').split(',').filter((m) => monToi.includes(m));
  const cheDoG = !docLenh && !dich && data.nguoiXem.xemTuNguon && (monViec.length > 0 || (!data.nguoiXem.gvcn && !data.nguoiXem.xacNhan && monToi.length > 0));
  return cheDoG
    ? <BangGvbm dto={data} mons={monMo(mon, monToi)} lenhId={lenhId ?? null} onClose={onClose} onDone={onDone} reload={reload} quayLai={quayLai} onTiep={onTiep} />
    : <MasterDetail dto={data} lenhId={docLenh ?? lenhId ?? null} chiDoc={!(nx.xacNhan || nx.ql || nx.suaPhieu || monToi.length)} dsHv={!docLenh && !(dich && lenhId)} laMon={!!mon} onClose={onClose} onDone={onDone} reload={reload}
      quayLai={quayLai} onTiep={docLenh ? null : onTiep} />;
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

/** N532: máy chủ gửi `choGvcn` khi GV lớp mới đọc trước (chưa xác nhận): chỉ phần môn đã ghi, phần còn lại "Chờ {tên}". */
type EmDoc = PhieuEm & { choGvcn?: string };
/** Mã lớp không gãy giữa ("MB BE / 05" ở 375). */
const nbsp = (s: string) => s.replace(/ /g, String.fromCharCode(160));


type Chung = { dto: PhieuBanGiaoDto; lenhId: number | null; chiDoc?: boolean; onClose: () => void; onDone: () => void; reload: () => void; quayLai?: { nhan: string; onClick: () => void }; onTiep?: (() => void) | null };

// ==================================================================== F · GVCN

function MasterDetail({ dto, lenhId, chiDoc, dsHv = true, laMon = false, onClose, onDone, reload, quayLai, onTiep = null }: Chung & { laMon?: boolean; dsHv?: boolean }) {
  const ngayHan = useNgayHan();
  const toast = useToast();
  const baoDoi = useContext(BaoDoiViec);
  const { homNay } = useNgayNghiepVu();
  const [chon, setChon] = useState<number | null>(lenhId ?? dto.ds.find((e) => !e.xacNhan)?.lenhId ?? dto.ds[0]?.lenhId ?? null);
  const mot = dto.ds.length === 1;
  const em = chon === null && !mot ? null : dto.ds.find((e) => e.lenhId === chon) ?? dto.ds[0] ?? null;   // null = mọi hàng đang gập
  const [nhanXet, setNhanXet] = useState<Record<number, string>>({});
  const [daBam, setDaBam] = useState(false);
  const [busy, setBusy] = useState(false);
  /* Đợt 71h: HV kế sau Xác nhận; đợi danh sách tải lại (HV vừa xác nhận đổi chỗ) rồi mới cuộn. */
  const [den, setDen] = useState<number | null>(null);
  useEffect(() => { if (den !== null) { denHvBg(den); setDen(null); } }, [dto]); // eslint-disable-line react-hooks/exhaustive-deps
  /* OV-7a: phiếu đã xác nhận — "Sửa" mở lại ô nhận xét (tới ngày thi hành lệnh; sau đó chỉ Quản lý). Câu từng môn sửa tại ô (N126 ⑩). */
  /* XM SVX A2 (chủ SP 09/12 "bấm vào chỗ nào thì sửa chỗ đấy"): phiếu đã xác nhận sửa THẲNG ô nhận xét — tự lưu khi rời ô + Hoàn tác, bỏ chế độ "Sửa" / "Huỷ thay đổi". */
  const [nxLuu, setNxLuu] = useState<'yen' | 'luu' | 'da' | 'loi'>('yen');
  const ghi = !chiDoc && dto.nguoiXem.xemTuNguon && dto.nguoiXem.xacNhan;   // được viết nhận xét + xác nhận (GVCN, hoặc Quản lý thay)
  const suaPhieu = !!em?.xacNhan && em.suaDuoc && !chiDoc && (ghi || dto.nguoiXem.ql);
  const docThoi = !ghi && !suaPhieu;
  const choGvcn = (em as EmDoc | null)?.choGvcn;

  useEffect(() => { setDaBam(false); setNxLuu('yen'); }, [chon]);
  const nhap = em ? nhanXet[em.lenhId] ?? em.nhanXetChung ?? '' : '';
  /* Chủ SP 30/10 [PTA đoán]: GVCN lớp mới cũng là GVCN lớp cũ → nhận xét chung không bắt buộc. */
  const canNx = !!em && !em.gvcnCung;
  const thieu = canNx && nhap.trim().length < NHAN_XET_TOI_THIEU;
  const oNx = useRef(new Map<number, ReturnType<HangLuu['o']>>()).current;
  const oMon = useRef(new Map<string, ReturnType<HangLuu['o']>>()).current;
  const daLuuMon = useRef(new Map<string, string>()).current;   // câu môn máy chủ vừa nhận (phiếu không tải lại khi lưu — DOC-THUA)
  /* 6c (lỗi 5): nhận xét hoặc câu môn đã gõ khác bản đã lưu. */
  const daSuaNx = [...oMon.values()].some((o) => o.chuaLuu()) || dto.ds.some((e) => nhanXet[e.lenhId] !== undefined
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
  const luuNhapNx = () => {
    if (!em || em.xacNhan || !ghi || nhanXet[em.lenhId] === undefined) return;
    void oCua(em).luu();
  };
  /* N252 ②: nhận xét đủ dài → chép sang các HV CHƯA xác nhận, cần nhận xét, ô còn trống (kể cả chữ đang gõ). Xác nhận vẫn từng HV. */
  const chuaGhi = ghi && em && !em.xacNhan && canNx && nhap.trim().length >= NHAN_XET_TOI_THIEU
    ? dto.ds.filter((e) => e.lenhId !== em.lenhId && !e.xacNhan && !e.gvcnCung && !(nhanXet[e.lenhId] ?? e.nhanXetChung ?? '').trim()) : [];
  const ghiNhieu = (ds: PhieuEm[], v: string) => {
    setNhanXet((m) => ({ ...m, ...Object.fromEntries(ds.map((e) => [e.lenhId, v])) }));
    return theoLuot(ds, 3, (e) => { const o = oCua(e); o.go(v); return o.luu(); }).then(() => ds.filter((e) => !oCua(e).chuaLuu()));
  };
  const chepNx = async () => {
    const v = nhap.trim();
    const ds = chuaGhi;
    setBusy(true);
    try {
      const ok = await ghiNhieu(ds, v);
      if (ok.length < ds.length) toast.push('error', t('{n} HV chưa lưu được nhận xét — mở HV đó để ghi.', { n: ds.length - ok.length }));
      /* Hoàn tác chỉ xoá ô còn đúng chữ vừa chép (ô đã gõ lại thì giữ). */
      if (ok.length) toast.hoanTac(t('Đã chép nhận xét · {n} HV', { n: ok.length }), () => void ghiNhieu(ok.filter((e) => oCua(e).nhap().trim() === v), ''));
    } finally { setBusy(false); }
  };

  const xacNhan = async (): Promise<boolean> => {
    if (!em) return false;
    setDaBam(true);
    if (thieu) return false;
    setBusy(true);
    try {
      await hang.xong();
      await api.post(`/lenh-chuyen/${em.lenhId}/xac-nhan`, { nhanXetChung: nhap.trim() });
      invalidate('/lenh-chuyen'); invalidate('/classes'); invalidate('/my-work'); invalidate('/students'); invalidate('/yeu-cau'); invalidate('/giao-viec'); invalidate('/tuyen');
      /* K5 (bấm thử N261): Hoàn tác = Mở lại (cùng đường nút "Mở lại", giữ nhận xét làm nháp). */
      const id = em.lenhId;
      toast.hoanTac(t('Đã xác nhận bàn giao {ten}', { ten: em.ten }), async () => {
        try { await api.post(`/lenh-chuyen/${id}/mo-lai`, {}); invalidate('/lenh-chuyen'); invalidate('/classes'); invalidate('/my-work'); invalidate('/students'); invalidate('/giao-viec'); invalidate('/tuyen'); setChon(id); reload(); toast.push('ok', t('Đã hoàn tác')); }
        catch (e: any) { toast.push('error', e.message); }
      });
      const con = conViec.filter((e) => e.lenhId !== em.lenhId);
      /* Bấm thử N261: còn HV chờ thì việc chưa xong — không báo "vừa làm" cho dòng Công việc. */
      if (!con.length) onDone();
      reload();
      if (con.length) { setChon(con[0].lenhId); setDen(con[0].lenhId); }
      return true;
    } catch (e: any) { toast.push('error', e.message); return false; } finally { setBusy(false); }
  };
  /* N577: từ hai HV chưa xác nhận đã có nhận xét (đúng điều kiện máy chủ) → một nút cho cả nhóm, bỏ chọn được từng HV; ít hơn thì nút như cũ. */
  const duNx = (e: PhieuEm) => e.gvcnCung || (nhanXet[e.lenhId] ?? e.nhanXetChung ?? '').trim().length >= NHAN_XET_TOI_THIEU;
  const doiChon = useDoiChon();
  const daChon = (e: PhieuEm) => doiChon.doi.has(e.lenhId) === e.cuaGvcnCu;   // phần của GVCN cũ (N83): không tick sẵn
  const sanXn = ghi ? dto.ds.filter((e) => !e.xacNhan && e.xacNhanDuoc && e.trangThaiLenh !== 'huy' && !!e.hanGvcn && duNx(e)) : [];
  const nhom = sanXn.length > 1, chonXn = nhom ? sanXn.filter(daChon) : [];
  const conViec = dto.ds.filter((e) => !e.xacNhan && e.xacNhanDuoc && (!e.cuaGvcnCu || daChon(e)));   // phần còn lại của việc người xem: phần GVCN cũ chỉ tính khi đã tick
  const xacNhanNhom = async (): Promise<boolean> => {
    if (!chonXn.length) return false;
    setBusy(true);
    try {
      await theoLuot(chonXn.filter((e) => oNx.get(e.lenhId)?.chuaLuu()), 3, (e) => oCua(e).luu());
      await hang.xong();
      /* Ô nhận xét hoặc ô môn lưu lỗi: HV đó ở lại, chữ còn nguyên. */
      const loi = chonXn.filter((e) => oNx.get(e.lenhId)?.chuaLuu() || e.mon.some((m) => oMon.get(kMon(e, m.ma))?.chuaLuu()));
      if (loi.length) { toast.push('error', t('{n} HV chưa lưu được nhận xét — mở HV đó để ghi.', { n: loi.length })); setChon(loi[0].lenhId); }
      const ids = chonXn.filter((e) => !loi.includes(e)).map((e) => e.lenhId);
      if (!ids.length) return false;
      const url = `/classes/${dto.lop.id}/ban-giao/xac-nhan`;
      const r = await api.post<{ xacNhan: number[]; thieu: number; daXong: number; luc: string }>(url, { ids });
      const lamMoi = () => { lamMoiViec(); invalidate('/yeu-cau'); };
      lamMoi();
      const con = conViec.filter((e) => !r.xacNhan.includes(e.lenhId)), thieuNx = con.filter((e) => !duNx(e));
      baoXacNhanNhom(toast, r, thieuNx.length + r.thieu ? t('còn {n} HV thiếu nhận xét', { n: thieuNx.length + r.thieu }) : null, async () => {
        const ht = await api.post<{ traLai: number; giu: number }>(`${url}/hoan-tac`, { ids: r.xacNhan, luc: r.luc });
        lamMoi(); reload();
        return ht;
      });
      /* Còn câu môn chưa lưu được (kể cả của HV khác): ở lại phiếu. */
      const het = con.length === r.daXong && ![...oMon.values()].some((o) => o.chuaLuu());
      if (het) onDone();
      reload();
      const ke = loi[0] ?? thieuNx[0] ?? con.find((e) => !ids.includes(e.lenhId));
      setChon(ke?.lenhId ?? null);
      if (ke) setDen(ke.lenhId);
      return het;
    } catch (e: any) { toast.push('error', e.message); reload(); return false; } finally { setBusy(false); }
  };
  /* GD-4d (lời 36, dòng 40c ⓪): em CUỐI chưa xác nhận + còn việc kế → Xác nhận · "Xác nhận · việc tiếp ›"; em khác còn chờ thì Xác nhận tự sang em kế trong panel. */
  const gopTiep = !!onTiep && ghi && !!em && !em.xacNhan && em.xacNhanDuoc && conViec.every((e) => e === em);
  const nhomTiep = !!chonXn.length && !!onTiep && chonXn.length === conViec.length;   // nhóm là phần còn lại của việc
  /* Chưa tick HV nào: nút của HV đang mở như cũ. */
  const nutNhom = chonXn.length > 0 && <button type="button" className={`btn ${nhomTiep ? '' : 'btn-primary '}min-h-[44px] sm:min-h-0`} onClick={() => void xacNhanNhom()} disabled={busy}>{t('Xác nhận {n} HV', { n: chonXn.length })}</button>;
  /* XM SVX A2: ô nhận xét phiếu đã xác nhận khác bản đã lưu. */
  const doiNx = suaPhieu && !!em && nhanXet[em.lenhId] !== undefined && nhanXet[em.lenhId].trim() !== (em.nhanXetChung ?? '').trim();
  const dangLuuSua = useRef(false);   // rời ô rồi bấm "Lưu" cùng lượt: một lần PUT
  const luuSua = async () => {
    if (!em || dangLuuSua.current) return;
    setDaBam(true);
    if (thieu) return;
    setBusy(true);
    dangLuuSua.current = true;
    try {
      const { lenhId: id, ten } = em, cu = em.nhanXetChung ?? '';
      const datLai = (v: string) => api.put(`/lenh-chuyen/${id}/ban-giao`, { nhanXetChung: v });
      await datLai(nhap.trim());
      invalidate('/lenh-chuyen'); invalidate('/students');
      /* Không nút Huỷ (chủ SP 07/12): đường lui = Hoàn tác ngắn về đúng bản trước. */
      toast.hoanTac(t('Đã lưu bàn giao {ten}', { ten }), async () => {
        try { await datLai(cu); setNhanXet((m) => ({ ...m, [id]: cu })); invalidate('/lenh-chuyen'); reload(); } catch (e: any) { toast.push('error', e.message); }
      });
      setDaBam(false); reload();
    } catch (e: any) { toast.push('error', e.message); } finally { setBusy(false); dangLuuSua.current = false; }
  };
  /* ④c (PTA 03/12): mở lại phiếu đã xác nhận — về chưa xác nhận, nhận xét giữ làm nháp; xác nhận lại bằng nút Xác nhận như thường (không hộp hỏi: lui được ngay). */
  const moLai = async () => {
    if (!em) return;
    setBusy(true);
    try {
      const id = em.lenhId;
      /* Agent PR-38c · Cần thiết 3: khối Phụ trách · Hạn · Tuyến của khung (`/giao-viec`) đọc lại — việc mở lại thì Hạn + Tuyến về đang làm. */
      const lamMoi = () => { invalidate('/lenh-chuyen'); invalidate('/classes'); invalidate('/my-work'); invalidate('/students'); invalidate('/giao-viec'); invalidate('/tuyen'); };   // + khối Tuyến (agent bấm thử N268)
      await api.post(`/lenh-chuyen/${id}/mo-lai`, {});
      lamMoi();
      baoDoi?.({ loai: 'ban_giao', id: dto.lop.id, han: null, moLai: true });   // dòng vừa giấu như "đã xong" hiện lại (như Hoàn thành → mở lại)
      /* Rà PTA #2578 ⑤: Hoàn tác ngắn — trả lại đúng bản đã xác nhận. */
      toast.hoanTac(t('Đã mở lại bàn giao {ten} — sửa xong thì Xác nhận lại', { ten: em.ten }), async () => {
        try { await api.post(`/lenh-chuyen/${id}/mo-lai/hoan-tac`, {}); lamMoi(); onDone(); reload(); } catch (e: any) { toast.push('error', e.message); }
      });
      setDaBam(false); reload();
    } catch (e: any) { toast.push('error', e.message); } finally { setBusy(false); }
  };
  const nutMoLai = <button type="button" className="btn min-h-[44px] sm:min-h-0" onClick={() => void moLai()} disabled={busy} title={t('Về chưa xác nhận — nhận xét giữ nguyên; việc GVBM không mở lại')}>{t('Mở lại')}</button>;
  /*
   * L05 c7 (PTA chốt 09/12): GVCN lớp nguồn / QL bỏ (✕) môn chưa ghi khỏi bàn giao của em — cả phiếu đã xác nhận. Lui = Hoàn tác ngắn hoặc dòng mờ "Khôi phục"
   * (câu đã ghi giữ nguyên). Việc GVBM của môn đó tự bớt em (hết em thì hết việc) — máy chủ tính lại, không chuông.
   */
  /* N540 ③: hạn và cả phiếu của MỘT HV (HV khác của lớp cũ không đổi). Trong khung việc thì hạn cả lớp ở khối đầu — không vẽ thêm. */
  const trongKhung = useTrongKhung();
  const suaPhieuCua = (e: PhieuEm) => dto.nguoiXem.suaPhieu && e.trangThaiLenh !== 'huy' && !!e.hanGvcn;
  const lamMoiViec = () => { for (const k of ['/lenh-chuyen', '/classes', '/my-work', '/students', '/giao-viec', '/tuyen']) invalidate(k); };
  const luuHan = async (e: PhieuEm, han: string | null, hanCu: string | null, hoanTac: number | null) => {
    const r = await api.put<{ lan: number | null }>(`/lenh-chuyen/${e.lenhId}/han-ban-giao`, { han, hanCu: hanCu ?? e.hanMacDinh, hoanTac });
    lamMoiViec(); reload();
    return r.lan;
  };
  const boPhieu = async (e: PhieuEm) => {
    setBusy(true);
    try {
      await hang.xong();   // chữ vừa gõ lưu xong rồi mới bỏ: Hoàn tác trả đủ
      const r = await api.del<{ thungRacId?: number }>(`/giao-viec/ban_giao_lenh/${e.lenhId}`);
      hoanTacXoa(toast, r?.thungRacId, t('Đã bỏ bàn giao {ten}', { ten: e.ten }), () => { lamMoiViec(); reload(); });
      lamMoiViec();
      if (dto.ds.length > 1) { if (chon === e.lenhId) setChon(null); reload(); } else onClose();
    } catch (er: any) { toast.push('error', er.message); } finally { setBusy(false); }
  };
  const boDuoc = !chiDoc && (ghi || dto.nguoiXem.ql) && !!em && em.trangThaiLenh !== 'huy';
  const boMon = async (e: PhieuEm, m: { ma: string; ngan: string }, bo: boolean) => {
    setBusy(true);
    try { await boMonPhieu(toast, e, m, bo, reload); } finally { setBusy(false); }
  };
  /*
   * N126 ⑩ · N128 ② (chủ SP 02/12): câu từng môn = ô bấm là viết, tự lưu khi rời ô (như Bàn giao môn) — bỏ "Viết" + Lưu + Đóng. GVCN / Head viết thay phần GVBM
   * được: máy chủ ghi đúng người viết (`nguoi_ghi`, `dien_thay`, nhật ký) và việc GVBM tính xong (đếm theo câu đã có). Ô rỗng không lưu (máy chủ đòi một câu).
   */
  const [chuMon, setChuMon] = useState<Record<string, string>>({});
  const [ttMon, setTtMon] = useState<Record<string, { tt: 'idle' | 'go' | 'dang' | 'xong' | 'loi'; loi?: string }>>({});
  const kMon = (e: PhieuEm, m: string) => `${e.lenhId}|${m}`;
  const oMonCua = (e: PhieuEm, m: PhieuEm['mon'][number]) => {
    const kk = kMon(e, m.ma);
    let o = oMon.get(kk);
    if (!o) {
      o = hang.o(`mon|${kk}`, m.noiDung ?? '',
        (v) => api.put(`/lenh-chuyen/${e.lenhId}/ban-giao-mon`, { mon: m.ma, noiDung: v ?? '' })
          .then(() => { daLuuMon.set(kk, v ?? ''); daDoiPhieu(); invalidateGop('/my-work', '/classes'); return null; }, (er: any) => er?.message ?? ''),
        (moi, lyDo) => setTtMon((x) => ({ ...x, [kk]: moi === 'loi' ? { tt: 'loi', loi: lyDo || t('Không lưu được — chữ vẫn giữ, thử lại khi rời ô.') } : { tt: moi === 'idle' && o!.chuaLuu() ? 'go' : moi } })));
      oMon.set(kk, o);
    }
    return o;
  };
  const roiOMon = (e: PhieuEm, m: PhieuEm['mon'][number]) => {
    const kk = kMon(e, m.ma);
    /* Rà #2545 ③: xoá hết chữ rồi rời ô — máy chủ đòi một câu → trả lại câu ĐÃ LƯU (không báo "chưa lưu" giả), nói lý do ngay dưới ô. */
    if (!(chuMon[kk] ?? m.noiDung ?? '').trim()) {
      const cu = daLuuMon.get(kk) ?? m.noiDung ?? '';
      oMonCua(e, m).go(cu);
      setChuMon((x) => ({ ...x, [kk]: cu }));
      setTtMon((x) => ({ ...x, [kk]: cu ? { tt: 'loi', loi: t('Cần một câu — đã giữ câu đã lưu.') } : { tt: 'idle' } }));
      return;
    }
    void oMonCua(e, m).luu();
  };
  /* OV-3b: phiếu cần làm lại — lưu lại đúng chữ cũ cũng là xác nhận lại. */
  const giuMon = async (e: PhieuEm, m: PhieuEm['mon'][number]) => {
    const kk = kMon(e, m.ma);
    try {
      const v = (chuMon[kk] ?? m.noiDung ?? '').trim();
      await api.put(`/lenh-chuyen/${e.lenhId}/ban-giao-mon`, { mon: m.ma, noiDung: v });
      oMonCua(e, m).nhanGoc(v);   // rà #2545 ④: mốc ô = bản vừa lưu (không báo chưa lưu giả, không lưu đè lần nữa)
      setTtMon((x) => ({ ...x, [kk]: { tt: 'xong' } }));
      invalidate('/lenh-chuyen'); invalidateGop('/my-work', '/classes'); reload();
    } catch (er: any) { setTtMon((x) => ({ ...x, [kk]: { tt: 'loi', loi: er.message } })); }
  };
  /* GVCN / Head (ghi được phiếu) viết mọi môn; GVBM chỉ môn mình; Quản lý sửa sau xác nhận. Khoá khi lệnh huỷ / không quyền (`suaDuoc`). */
  const vietMon = (e: PhieuEm, m: PhieuEm['mon'][number]) => !chiDoc && !(e.xacNhan && !e.suaDuoc) && (ghi || dto.nguoiXem.monGhi.includes(m.ma) || (!!e.xacNhan && dto.nguoiXem.ql));

  /* CV-5b (d17): tiêu đề "lớp cũ → lớp mới" khi cả đợt cùng lớp đích. */
  const dsDich = [...new Set(dto.ds.map((e) => e.lopDich?.code).filter(Boolean))];
  /* Chưa làm → thiếu môn → đủ môn chờ xác nhận → đã xác nhận (thay gợi ý "↑↓ đi từng HV"). */
  const dsXep = useXepThieuDau(dto.ds, (e) => e.lenhId, (e: PhieuEm) => (e.xacNhan ? 3 : e.phieu.khoa === 'chua-lam' ? 0 : e.soMonDaGhi < e.soMon ? 1 : 2));
  const lopDich = dsDich.length === 1 ? dsDich[0] : null;
  /* N126 ⑩ (trái bớt chữ): dòng phụ dưới tên CHỈ khi HV khác phần đông của đợt (lớp đích / tuần chuyển khác) — cả lô giống nhau đã nói ở tiêu đề. */
  const tuanChung = (() => { const d = new Map<string, number>(); for (const e of dto.ds) d.set(e.tuan, (d.get(e.tuan) ?? 0) + 1); return [...d].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null; })();
  const phuEm = (e: PhieuEm) => {
    const khacDich = !lopDich && !!e.lopDich;
    const khacTuan = e.tuan !== tuanChung && dto.dot.length <= 1;
    return khacDich || khacTuan ? `${e.lopDich ? `→ ${e.lopDich.code} · ` : ''}${tuanLich(e.tuan, homNay)}` : null;
  };
  const quaHan = (e: PhieuEm) => !e.xacNhan && !!e.hanGvcn && !!homNay && e.hanGvcn < homNay;
  /* 43b (thay viền vàng nháp N98): trạng thái ở đầu hàng HV, chữ mờ; quá hạn thì đỏ. Môn GVBM chưa ghi không chặn Xác nhận, vẫn kể. */
  const ttEm = (e: PhieuEm) => {
    if (e.xacNhan) return { chu: t('✓ Xong {ngay}', { ngay: ngayHan(e.xacNhan.luc) }), tone: 'xong' as const };
    const con = [...e.mon.filter((m) => !m.cungGv && (!m.noiDung || m.lamLai) && ttMon[kMon(e, m.ma)]?.tt !== 'xong'),
      ...(!e.gvcnCung && (nhanXet[e.lenhId] ?? e.nhanXetChung ?? '').trim().length < NHAN_XET_TOI_THIEU ? [{ ten: t('Nhận xét'), ngan: t('Nhận xét') }] : [])];
    return { chu: con.length ? chuThieuBg(con) : t('Đủ, chưa xác nhận'), tone: quaHan(e) ? 'qua' as const : 'thieu' as const };
  };
  /* d17 "Cần lưu ý chỉ ngoại lệ" (v30 mục 7 #22): không việc dở, không Case → không hiện khối. Case cùng đầu ("Final Test FOU · L không đạt", "… · R không đạt") gộp một dòng. */
  const viecDo = em?.tuDien && viecDoNgoaiLe(em.tuDien.viecConDo);
  const caseMo = em?.tuDien?.caseMo ?? [], caseGon = gopCase(caseMo.filter((c) => c.ten !== 'Case').map((c) => dich(c.ten)));   // Case chưa có tên: nhãn "Case" là đủ
  /* Môn cùng GV ở lớp mới gộp MỘT hàng ("L + S · Cùng GV ở lớp mới"); môn còn lại mỗi môn một hàng (Viết / Sửa tại hàng). */
  const monCungGv = em ? em.mon.filter((m) => m.cungGv && !m.noiDung) : [];

  return (
    <KhungPanel hd="ban-giao" quayLai={quayLai} loai={ghi ? t('Việc · Bàn giao') : t('Bàn giao · đọc')} tieuDe={`${dich(tenBuocTuyen(BUOC_CL.gvcn))} · ${!dsHv && em ? em.ten : t('{n} HV', { n: dto.tong })}`} onDong={onClose}   /* N268 ③ (agent bấm thử): mở theo lệnh = một HV → tên HV, không "1 HV" */
      quyChe={ghi && em && !em.xacNhan ? quyCheBanGiao(true, em.hanGvcn, homNay) : null}
      /* CV-5b (mockup v30 d17): dòng phụ "GVCN · a/b HV đã xác nhận"; Phụ trách · Theo dõi · Hạn ở khối đầu của khung việc chung (Công việc, LPB-3) — không lặp ở đây. */
      /* N126 ⑩ (d17): dòng phụ CHỈ "GVCN · a/b HV đã xác nhận" — hạn ở khối đầu (không lặp tên HV + hạn). */
      /* VH3 (d17 · d18): dòng phụ qua `dau.dong2` — cùng cỡ + thẳng mép tiêu đề như mọi panel việc (ngCanh 12 px lệch trái). */
      /* PR-28 RC08 (một khái niệm một tên): tiêu đề = tên bước "GVCN bàn giao" trong Tuyến + số HV; lớp cũ → mới xuống dòng phụ (mockup v41 A2). */
      dau={{ dong2: [<span key="lop">{t('Chuyển lớp')} · {nbsp(dto.lop.code)}{lopDich ? ` → ${nbsp(lopDich)}` : ''}</span>, ...(chiDoc ? [] : [<span key="xn" className="tabular-nums">{t('GVCN')} · <b className="font-semibold text-slate-200">{t('{a}/{b} HV đã xác nhận', { a: dto.daXacNhan, b: dto.tong })}</b></span>])] }}
      chan={{
        tuLuu: true, daSua: daSuaNx,
        /* CV-5b (d17): "Tự lưu khi rời ô" ở chân trái; "Môn còn trống: GVBM vẫn ghi sau xác nhận" vào ⓘ (bỏ chú thích tĩnh). */
        /* PTA rà #2449 (v30 mục 7 dòng 21): nút không mờ câm — bấm khi thiếu thì lý do ở chân + "Tới ô". */
        trai: daBam && thieu && em && (ghi || suaPhieu) ? (
          <span className="text-[13px] font-semibold text-late" role="status">{t('Thiếu nhận xét')} · <button type="button" className="border-0 bg-transparent p-0 font-semibold text-[color:var(--accent)] tai-cho"
            onClick={() => { const o = document.getElementById('o-nhan-xet'); o?.scrollIntoView({ block: 'center' }); o?.focus(); }}>{t('Tới ô')}</button></span>
        ) : (ghi && em && !em.xacNhan) || suaPhieu ? <span className="text-[13px] text-dim">{t('Tự lưu khi rời ô')}</span> : undefined,
        phu: nhomTiep ? <>{suaPhieu && nutMoLai}{nutNhom}</> : gopTiep ? <button type="button" className="btn min-h-[44px] sm:min-h-0" onClick={() => void xacNhan()} disabled={busy}>{dich(CHU_CHUYEN_LOP.banGiao)}</button>
          : suaPhieu ? nutMoLai : undefined,
        chinh: nutNhom && !(suaPhieu && doiNx) ? (nhomTiep && onTiep ? (
          <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" onClick={() => void luuRoiTiep(xacNhanNhom, onTiep)} disabled={busy}>{t('Xác nhận · việc tiếp ›')}</button>
        ) : nutNhom) : gopTiep && onTiep ? (
          <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" onClick={() => void luuRoiTiep(xacNhan, onTiep)} disabled={busy}>{t('Xác nhận · việc tiếp ›')}</button>
        ) : ghi && em && !em.xacNhan && em.xacNhanDuoc ? (
          <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" onClick={xacNhan} disabled={busy} title={dich(CHU_CHUYEN_LOP.banGiao)}>{t('Xác nhận · {n} HV', { n: 1 })}</button>
        ) : suaPhieu && doiNx ? (
          <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" onClick={luuSua} disabled={busy}>{busy ? t('Đang lưu…') : t('Lưu')}</button>
        ) : undefined,
      }}>
      {dto.ds.length === 0 && <p className="mt-3 text-sm text-slate-400">{t('Không có HV nào cần bàn giao.')}</p>}
      <div className="bg-hv-ds">
        {dsXep.map((e, i) => {
          /* BAN-GIAO-DOT (PTA rà #2249): nhiều đợt còn chờ → mỗi đợt một khối theo mã tuần chuyển, đợt mới trên cùng, "a/b đã xác nhận" từng đợt. */
          const d = dto.dot.length > 1 && dsXep[i - 1]?.dot !== e.dot ? dto.dot.find((x) => x.tuan === e.dot) : null;
          const mo = e.lenhId === em?.lenhId;
          return (
          <Fragment key={e.lenhId}>
          {d && <p className="bg-ds-nhom m-0 tabular-nums">{tuanLich(d.tuan, homNay)} · {d.daXacNhan}/{d.tong}</p>}
          <HangHvBanGiao id={e.lenhId} ten={e.ten} phu={phuEm(e)} tt={ttEm(e)} mo={mo} mot={mot} onMo={() => setChon(mo ? null : e.lenhId)}
            onBo={suaPhieuCua(e) && !e.xacNhan ? () => void boPhieu(e) : undefined} khoaBo={busy}
            chon={nhom && <OChonBg ten={e.ten} co={sanXn.includes(e)} chon={daChon(e)} khoa={busy} onDoi={() => doiChon.bam(e.lenhId)} />}>
          {em && mo && <>
            {!trongKhung && suaPhieuCua(em) && !em.xacNhan && (
              <p className="bg-hv-han m-0"><span className="text-slate-400">{t('Hạn')}</span>
                <DongHan key={em.lenhId} gon han={em.hanGvcn} hanMacDinh={em.hanMacDinh} hanChon={em.hanGvcn === em.hanMacDinh ? null : em.hanGvcn} suaDuoc
                  onLuu={(han, hanCu, _ht, _gio, _gioCu, dau) => luuHan(em, han, hanCu, dau ?? null)} onTaiLai={reload} /></p>
            )}
            {quaHan(em) && homNay && <DongQuaHan ds={[{ tuDien: em.tuDien, tu: em.tuan }]} homNay={homNay} />}
            {/* d17 + v30 mục 7 #22: "Cần lưu ý" CHỈ khi có ngoại lệ (việc dở / Case đang mở) — còn lại ở "Chi tiết" gập dưới. */}
            {(viecDo || caseMo.length > 0) && (
              <section aria-label={t('Cần lưu ý')}>
                <p className="cs-nhan !mt-0">{t('Cần lưu ý')}</p>
                <div className="bg-luu-y">
                  {viecDo && <span><span className="bg-nhan">{t('Việc dở')}</span> {dich(viecDo)}</span>}
                  {caseMo.length > 0 && <span><span className="bg-nhan">{t('Case')}</span> {caseGon.join(' · ') || t('chưa có tên')}</span>}
                </div>
              </section>
            )}

            <section aria-label={t('Thông tin bàn giao của GVBM')}>
              <p className="cs-nhan !mt-0">{t('Phần môn (GVBM ghi)')}</p>
              {/* d17: lưới hai cột — ô môn (đủ rộng cho "L + R + G+V + P" một dòng) | câu; hàng thẳng nhau. */}
              <ul className="bg-mon bg-mon-luoi m-0 list-none p-0">
                {monCungGv.length > 0 && (
                  <li className="bg-mon-hang">
                    <b>{monCungGv.map((m) => m.ngan).join(' + ')}</b>
                    <span className="text-faint">{t('Cùng GV ở lớp mới · không cần bàn giao')}</span>
                  </li>
                )}
                {em.mon.filter((m) => !(m.cungGv && !m.noiDung)).map((m) => {
                  const kk = kMon(em, m.ma);
                  const s0 = ttMon[kk];
                  const viet = vietMon(em, m);
                  const ai = m.noiDung && s0?.tt !== 'go' ? `${m.nguoiGhi}${m.dienThay ? ` · ${t('viết thay')}` : ''} · ${ngayHan(m.ghiLuc)}${em.xacNhan && m.ghiLuc && m.ghiLuc > em.xacNhan.luc ? ` · ${t('bổ sung')}` : ''}` : null;
                  const cho = choGvcn ? t('Chờ {ai}', { ai: m.gvbm.join(', ') }) : `${m.gvbm.length ? t('{ten} chưa ghi', { ten: m.gvbm.join(', ') }) : t('Chưa ghi')}${em.xacNhan || !em.hanGvbm ? '' : ` · ${ngayHan(em.hanGvbm)}`}`;
                  return (
                    <li key={m.ma} className="bg-mon-hang">
                      {/* PR-28 [XM④] (mockup v41 A2): ô môn — đã ghi = ✓ viền liền · chưa ghi = viền nét đứt; chữ "chưa ghi · ngày" cạnh ô vẫn nói trạng thái (không chỉ hình). */}
                      <span className={`bg-mon-o ${m.noiDung && !m.lamLai ? 'xong' : 'cho'}`}>{m.noiDung && !m.lamLai && <svg aria-hidden viewBox="0 0 16 16"><path d="M3.5 8.5 6.5 11.5 12.5 4.5" /></svg>}<abbr title={m.ten} className="no-underline">{m.ngan}</abbr></span>
                      <div className="min-w-0">
                        {viet ? (
                          <textarea id={`o-mon-${kk}`} rows={1} className="field block w-full resize-none overflow-hidden leading-normal sm:text-[14px]" maxLength={TRAN_CHU_DAI} autoComplete="off"
                            ref={(el) => { if (el) { el.style.height = 'auto'; el.style.height = `${el.scrollHeight + 2}px`; } }}
                            onKeyDown={(ev) => { if (ev.key === 'Enter') ev.preventDefault(); }}
                            aria-label={t('Bàn giao môn {mon} của {ten}', { mon: m.ngan, ten: em.ten })} aria-invalid={s0?.tt === 'loi'}
                            placeholder={t('Viết một câu…')} value={chuMon[kk] ?? m.noiDung ?? ''}
                            onChange={(ev) => { setChuMon((x) => ({ ...x, [kk]: ev.target.value })); oMonCua(em, m).go(ev.target.value); setTtMon((x) => ({ ...x, [kk]: { tt: x[kk]?.tt === 'dang' ? 'dang' : 'go' } })); }}
                            onBlur={() => roiOMon(em, m)} />
                        ) : m.noiDung ? (
                          <span className="text-slate-200"><ChuDich chu={m.noiDung} nguon={m.id && !choGvcn ? { bang: 'ban_giao_mon', id: m.id, cot: 'noi_dung' } : null} /></span>
                        ) : <span className="text-faint">{cho}</span>}
                        {/* P14 DICH: dịch câu ĐÃ LƯU (chưa gõ đổi) — bản dịch dưới ô. */}
                        {viet && m.noiDung && m.id && (chuMon[kk] ?? m.noiDung) === m.noiDung && (
                          <span className="mt-0.5 block text-[13px] text-slate-300"><ChuDich chu={m.noiDung} nguon={{ bang: 'ban_giao_mon', id: m.id, cot: 'noi_dung' }} anGoc /></span>
                        )}
                        {s0?.tt === 'loi' ? <span role="alert" className="mt-0.5 block text-xs font-semibold text-late">{s0.loi}</span>
                          : s0?.tt === 'go' ? <span aria-live="polite" className="mt-0.5 block text-xs text-slate-400">{t('● Đang gõ · lưu khi rời ô')}</span>
                          : s0?.tt === 'dang' ? <span aria-live="polite" className="mt-0.5 block text-xs text-slate-400">{t('Đang lưu…')}</span>
                          : s0?.tt === 'xong' ? <span aria-live="polite" className={`mt-0.5 block text-xs ${LOP_DA_LUU}`}>{t('✓ Đã lưu')}</span>
                          : (ai || (viet && !(chuMon[kk] ?? m.noiDung ?? '').trim())) && <span className="mt-0.5 block text-xs text-faint">{ai ?? cho}</span>}
                        {m.lamLai && s0?.tt !== 'xong' && (
                          <span className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                            <Nhan tone="soon">{t('Cần làm lại')}</Nhan>
                            {viet && <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" onClick={() => void giuMon(em, m)}>{t('Giữ và lưu')}</button>}
                          </span>
                        )}
                      </div>
                      {/* Đang có chữ thì không có ✕: Tab đi thẳng sang ô môn kế, không rơi vào nút sắp mất khi lưu xong. */}
                      {boDuoc && !(m.noiDung && !m.lamLai) && !m.cungGv && s0?.tt !== 'xong' && !(chuMon[kk] ?? '').trim() && (
                        <button type="button" className="btn btn-sm btn-ghost bg-mon-bo-nut" disabled={busy} title={t('Bỏ môn này khỏi bàn giao')}
                          aria-label={t('Bỏ môn {mon} khỏi bàn giao {ten}', { mon: m.ngan, ten: em.ten })} onClick={() => void boMon(em, m, true)}>✕</button>
                      )}
                    </li>
                  );
                })}
                {em.monBo.map((m) => (
                  <li key={`bo-${m.ma}`} className="bg-mon-hang bg-mon-da-bo">
                    <abbr title={m.ten} className="no-underline">{m.ngan}</abbr>
                    <span className="text-faint">{t('Đã bỏ khỏi bàn giao')}{boDuoc && <> · <button type="button" className="border-0 bg-transparent p-0 font-semibold text-[color:var(--accent)] disabled:opacity-60 tai-cho"
                      disabled={busy} aria-label={t('Khôi phục môn {mon} vào bàn giao {ten}', { mon: m.ngan, ten: em.ten })} onClick={() => void boMon(em, m, false)}>{t('Khôi phục')}</button></>}</span>
                  </li>
                ))}
                {em.writingCu && (
                  <li className="bg-mon-hang">
                    <span className="text-slate-500">W</span>
                    <span className="min-w-0 text-slate-400">{em.writingCu.noiDung} <span className="text-faint">— {em.writingCu.nguoiGhi}, {ngayHan(em.writingCu.ghiLuc)} · {t('Writing · cũ, trước khi tách W1 / W2')}</span></span>
                  </li>
                )}
              </ul>
            </section>

            {/* Chỉ đọc: chữ, không ô nhập. N261: GVCN chưa nhận xét → không vẽ ô trống. */}
            {docThoi ? (choGvcn || nhap.trim()) && (
              <section aria-label={t('Nhận xét')}>
                <p className="cs-nhan !mt-0">{t('Nhận xét')}</p>
                {choGvcn ? <p className="m-0 text-sm text-faint">{t('Chờ {ai}', { ai: choGvcn })}</p>
                  : <p className="m-0 whitespace-pre-wrap break-words text-sm text-slate-200"><ChuDich chu={nhap} nguon={{ bang: 'lenh_chuyen_lop', id: em.lenhId, cot: 'nhan_xet_chung' }} /></p>}
              </section>
            ) : <Truong nhan={t('Nhận xét')} batBuoc={canNx && ((ghi && !em.xacNhan) || suaPhieu)} dem={canNx && ((ghi && !em.xacNhan) || suaPhieu) ? { co: nhap.trim().length, can: NHAN_XET_TOI_THIEU } : undefined}
              loi={daBam && thieu && (ghi || suaPhieu) ? t('Cần ít nhất {n} ký tự', { n: NHAN_XET_TOI_THIEU }) : null}>
              <textarea id="o-nhan-xet" className="field !min-h-[132px] w-full leading-normal" rows={3} readOnly={!!em.xacNhan && !suaPhieu} aria-invalid={daBam && thieu && (ghi || suaPhieu)}
                value={nhap} placeholder={t('Ví dụ: HV chăm, ngại nói trước lớp. Mẹ theo sát, liên hệ qua Zalo.')}
                onChange={(e) => { setNhanXet((m) => ({ ...m, [em.lenhId]: e.target.value })); if (!em.xacNhan) oCua(em).go(e.target.value); }} onBlur={suaPhieu ? () => { if (doiNx) void luuSua(); } : luuNhapNx} />
            </Truong>}
            {ghi && !em.xacNhan && (nxLuu !== 'yen' || !canNx) && (
              <p className="m-0 -mt-2 text-xs text-slate-500" aria-live="polite">
                {nxLuu === 'luu' ? t('Đang lưu…') : nxLuu === 'da' ? <span className={LOP_DA_LUU}>{t('✓ Đã lưu')}</span> : nxLuu === 'loi' ? <span className="text-late">{t('Không lưu được — chữ vẫn giữ, thử lại khi rời ô.')}</span> : null}
                {!canNx && nxLuu === 'yen' && t('GVCN lớp mới là bạn — nhận xét chung không bắt buộc.')}
              </p>
            )}
            {(chuaGhi.length > 0 || (nutNhom && sanXn.includes(em))) && (
              <div className="-mt-2 flex flex-wrap gap-2">
                {chuaGhi.length > 0 && <button type="button" className="btn btn-ghost min-h-[44px] sm:min-h-0" onClick={() => void chepNx()} disabled={busy}>{t('Dùng cho {n} HV chưa ghi', { n: chuaGhi.length })}</button>}
                {nutNhom && sanXn.includes(em) && <button type="button" className="btn btn-ghost min-h-[44px] sm:min-h-0" onClick={() => void xacNhan()} disabled={busy}>{t('Chỉ xác nhận HV này')}</button>}
              </div>
            )}
            {/* P14 DICH: dịch nhận xét ĐÃ LƯU (chưa gõ đổi) — bản dịch hiện dưới ô, không vào ô; ngoài <label> để nút không bấm nhầm vào ô. */}
            {!docThoi && em.nhanXetChung && nhap === em.nhanXetChung && (
              <p className="m-0 -mt-2 whitespace-pre-wrap break-words text-[13px] text-slate-300"><ChuDich chu={em.nhanXetChung} nguon={{ bang: 'lenh_chuyen_lop', id: em.lenhId, cot: 'nhan_xet_chung' }} anGoc /></p>
            )}
            {em.xacNhan ? (
              <p className="m-0 text-xs text-slate-400">
                {t('Xác nhận bởi {ai}', { ai: em.xacNhan.boi ?? t('GVCN') })} · {ngayHan(em.xacNhan.luc)}
              </p>
            ) : !ghi && nhap.trim() && <p className="m-0 text-xs text-slate-400">{t('Đang sửa · chưa xác nhận')}</p>}   {/* K8 (PTA 17/12): người đọc không nhầm nháp là bản chốt */}
            {/* CV-5b (d17): "Chi tiết" gập — phần tự điền đủ (kết quả khoá, ý thức…) + Tuyến chuyển lớp của HV (LPB-3), giữ nguyên nội dung cũ. */}
            {!choGvcn && <details className="bg-chi-tiet">
              <summary><b>{t('Chi tiết')}</b> <span className="text-dim">{t('Kết quả khoá · Ý thức')}</span><MuiChev noi mo={false} cl="ml-auto" /></summary>
              <div className="flex flex-col gap-3 pt-3">
                <TuDienEm tuDien={em.tuDien} daChup={em.tuDienDaChup} />
                <TuyenEm lenhId={em.lenhId} />
              </div>
            </details>}
          </>}
          </HangHvBanGiao>
          </Fragment>
          );
        })}
      </div>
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

/** L05 c7: bỏ / khôi phục MỘT môn khỏi bàn giao của em, Hoàn tác ngắn — phiếu GVCN và bảng Bàn giao môn (N192) dùng chung. */
async function boMonPhieu(toast: ReturnType<typeof useToast>, e: PhieuEm, m: { ma: string; ngan: string }, bo: boolean, reload: () => void) {
  const goi = (b: boolean) => api.post(`/lenh-chuyen/${e.lenhId}/ban-giao-mon/bo`, { mon: m.ma, bo: b });
  const lamMoi = () => { invalidate('/lenh-chuyen'); invalidate('/classes'); invalidate('/my-work'); invalidate('/students'); reload(); };
  try {
    await goi(bo);
    lamMoi();
    if (bo) toast.hoanTac(t('Đã bỏ môn {mon} khỏi bàn giao {ten}', { mon: m.ngan, ten: e.ten }), async () => {
      try { await goi(false); lamMoi(); } catch (x: any) { toast.push('error', x.message); }
    });
  } catch (x: any) { toast.push('error', x.message); }
}

function BangGvbm({ dto, mons, lenhId, onClose, onDone, reload, quayLai, onTiep = null }: Chung & { mons: string[] }) {
  const ngayHan = useNgayHan();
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
  /* PR-39 (chủ SP 16/12): cờ máy chủ `canGhi` = tập em của việc GVBM / Tuyến (bỏ cả em đã nghỉ, phiếu trước mốc…) — "a/b HV đã ghi" khớp "n HV chưa ghi". */
  const can = (e: PhieuEm, m: string) => !!oMon(e, m)?.canGhi;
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
  /* N192 (chủ SP 10/12): GVCN lớp nguồn / QL bỏ (✕) từng môn chưa ghi ngay trong bảng Bàn giao môn — cùng đường L05 c7 của phiếu GVCN; lui = Hoàn tác / "Khôi phục". */
  const boDuoc = (e: PhieuEm) => ((dto.nguoiXem.xemTuNguon && dto.nguoiXem.xacNhan) || dto.nguoiXem.ql) && e.trangThaiLenh !== 'huy';
  const [boBan, setBoBan] = useState(false);
  const boMon = async (e: PhieuEm, m: { ma: string; ngan: string }, bo: boolean) => {
    setBoBan(true);
    try { await boMonPhieu(toast, e, m, bo, reload); } finally { setBoBan(false); }
  };
  const conThieu = dem.filter((x) => x.can > x.da);
  /* B3-09 (rà 16/12): ô cuối vừa lưu (hết ô thiếu) → Tuyến của khối việc (`/giao-viec/ban_giao_mon`) và tuyến mở nơi khác đọc lại — không còn "chưa ghi · Bạn". Một lần, chỉ lúc chuyển sang đủ. */
  const du = conThieu.length === 0, duTruoc = useRef(du);
  useEffect(() => { if (du && !duTruoc.current) { invalidate('/giao-viec'); invalidate('/tuyen'); } duTruoc.current = du; }, [du]);
  /* PTA rà #2449: HV còn ô trống lên đầu (thay "Còn n HV ↑"). */
  const dsHang = useXepThieuDau(dto.ds, (e) => e.lenhId, (e) => Number(mons.every((m) => !can(e, m) || daCo(e, m))));
  const ngan = (m: string) => dto.lop.mon.find((y) => y.ma === m)?.ngan ?? m;
  /* GD-20b (chủ SP duyệt #1745): Kết quả gọn (hai dòng), Thông tin bàn giao đủ rộng. */
  /* CV-5b (mockup v30 d18): mỗi HV một hàng — tên + kết quả gọn bên trái, các ô môn xếp dọc bên phải (chữ môn ở đầu ô). */
  const cot = 'sm:grid-cols-[220px_minmax(0,1fr)]';
  const dsDichMon = [...new Set(dto.ds.map((e) => e.lopDich?.code).filter(Boolean))];
  /* N261 (PTA 16/12): HV đi nhiều lớp đích → một việc, chia khối "→ <lớp đích>"; khối có HV còn thiếu lên trước (giữ thứ tự thiếu-đầu trong khối). */
  const theoDich = dsDichMon.length > 1, dichCua = (e: (typeof dsHang)[number]) => e.lopDich?.code ?? '';
  const thuTuDich = new Map<string, number>();
  dsHang.forEach((e, i) => { if (!thuTuDich.has(dichCua(e))) thuTuDich.set(dichCua(e), i); });
  const dsKhoi = theoDich ? [...dsHang].sort((a, b) => thuTuDich.get(dichCua(a))! - thuTuDich.get(dichCua(b))!) : dsHang;
  /* PR-20b (N242): không HV cần ghi → không ô "0/0". K2-10 (rà 16/12): mẫu số = HV cần ghi môn này (bỏ em không học / cùng GV) — cùng số "n HV" của dòng Công việc và "n HV chưa ghi" ở Tuyến. */
  /* PR-39: đếm theo HV (một HV có hai lệnh = một HV, như `emIds` của việc / Tuyến). */
  const canEm = [...new Set(dto.ds.filter((e) => mons.some((m) => can(e, m))).map((e) => e.studentId))];
  /* Đợt 61 ý 64: hết HV cần ghi (lớp đã kết thúc) thì đầu panel đếm HV có bàn giao môn này ở bảng dưới, không "0 HV". */
  const nDau = canEm.length || new Set(dto.ds.filter((e) => mons.some((m) => oMon(e, m)?.noiDung)).map((e) => e.studentId)).size;
  const daCoDu = canEm.length - new Set(dto.ds.filter((e) => mons.some((m) => can(e, m) && !daCo(e, m))).map((e) => e.studentId)).size;
  const dsQuaHan = dto.ds.filter((e) => e.hanGvbm && e.hanGvbm < (homNay ?? dto.homNay) && mons.some((m) => can(e, m) && !daCo(e, m)));
  const oTrong = (chuO: string) => (
    <span className="flex min-h-[44px] items-center rounded-lg border border-dashed px-2.5 text-[13px] text-slate-500 sm:min-h-[40px]" style={{ borderColor: 'var(--line-strong)' }}>{chuO}</span>
  );
  const nhanTt: Record<TtO, string> = { idle: '', go: t('● Đang gõ · lưu khi rời ô'), dang: t('Đang lưu…'), xong: t('✓ Đã lưu'), loi: '' };

  return (
    <KhungPanel hd="ban-giao" quayLai={quayLai} loai={t('Việc · Bàn giao')} onDong={dong}
      quyChe={conThieu.length ? quyCheBanGiao(false, han, homNay) : null}
      /* PR-28 RC08: tên bước "GVBM bàn giao môn R" trong Tuyến (`tenBuocTuyen`) + số HV cần ghi; lớp cũ → mới xuống dòng phụ (mockup v41 A3). */
      tieuDe={`${dich(tenBuocTuyen(BUOC_CL.mon(mDs.map((x) => x.ngan).join(' + ')), 'GVBM', true))}${nDau ? ` · ${t('{n} HV', { n: nDau })}` : ''}`}
      dau={{ dong2: [<span key="mon" className="tabular-nums">{t('Chuyển lớp')} · {dto.lop.code}{dsDichMon.length === 1 ? ` → ${dsDichMon[0]}` : ''}{canEm.length > 0 && <> · <b className="font-semibold text-slate-200">{t('{a}/{b} HV đã ghi', { a: daCoDu, b: canEm.length })}</b></>}</span>] }}
      /* d18: dòng phụ không lặp hạn (hạn ở khối đầu); Đóng / ✕ chờ ô đang lưu. */
      chan={{
        tuLuu: true, daSua, huy: { nhan: t('Đóng'), onClick: dong },   // ô tự lưu: không "Huỷ thay đổi"
        /* GD-4d: ô tự lưu khi rời ô — còn việc kế thì "Việc tiếp ›" (chờ ô đang lưu như Đóng). GD-20b (mockup ⑫ B1 · E2, PTA rà #1745): luôn là nút chính, phải. */
        chinh: onTiep ? <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" onClick={dongSauKhiLuu(hang, () => { onDone(); onTiep(); }, baoChuaLuu, true)}>{t('Việc tiếp ›')}</button> : undefined,
        trai: (
          <span className="flex flex-wrap items-center gap-x-3 text-[13px] text-slate-400">
            <span>{t('Tự lưu khi rời ô')}</span>
          </span>
        ),
      }}>
      {/* PTA 16/12: `!pt-0` — luật khối `.than-rieng >` đệm 20px trên làm dải rỗng trong khung bảng. */}
      <DongQuaHan ds={dsQuaHan.map((e) => ({ tuDien: e.tuDien, tu: e.tuan }))} homNay={homNay ?? dto.homNay} />
      <div className="bg-mon mt-4 divide-y !pt-0" style={{ borderColor: 'var(--line)' }} role="table" aria-label={t('Bàn giao môn {mon}', { mon: mDs.map((x) => x.ngan).join(' · ') })}>
        {dsKhoi.map((e, iHang) => {
          const khoa = !!e.xacNhan && !e.suaDuoc;
          const dauKhoi = theoDich && (iHang === 0 || dichCua(dsKhoi[iHang - 1]) !== dichCua(e));   // OV-13h: đã xác nhận vẫn sửa được, cả sau ngày chuyển lớp (khoá chỉ khi lệnh huỷ / không quyền)
          return (
            <Fragment key={e.lenhId}>
            {/* PTA 16/12: đầu khối ra dáng đầu nhóm — chữ đậm màu chính, nền, kèm số HV. */}
            {dauKhoi && <div role="row" className={`px-3.5 py-2.5 text-sm font-semibold text-slate-100 tabular-nums ${iHang === 0 ? 'rounded-t-[9px]' : ''}`} style={{ background: 'var(--surface-2)' }}>
              <span role="cell">→ {e.lopDich?.code ?? '–'} · <span className="text-slate-400">{t('{n} HV', { n: new Set(dsKhoi.filter((x) => dichCua(x) === dichCua(e)).map((x) => x.studentId)).size })}</span></span></div>}
            <div role="row" className={`grid gap-x-4 gap-y-2 px-3.5 py-3 text-sm ${cot}`}>
              <span role="cell" className="ten-hv min-w-0 pt-2 font-semibold text-slate-100">{e.ten}
                {theoDich && <span className="block text-xs font-semibold text-slate-500">{tuanLich(e.tuan, homNay)}</span>}
                {/* Mockup v11 (GD-20b, chủ SP duyệt #1745): kết quả gọn — giữ, nằm dưới tên (CV-5b: bảng không còn cột riêng). */}
                <span className="mt-1 block text-[12px] font-normal text-slate-400">{e.diemMon ? <KetQuaBanGiao d={e.diemMon} monBanGiao={mDs.map((x) => x.ngan)} /> : e.tuDien?.ketQua ? dich(e.tuDien.ketQua) : null}</span>
              </span>
              <span role="cell" className="flex min-w-0 flex-col gap-2">
              {mons.map((m, i) => {
                const om = oMon(e, m);
                const cu = om?.noiDung ?? '';
                const s0 = tt[k(e, m)];
                return (
                  <span key={m} className="min-w-0">
                    {!om && e.monBo.some((x) => x.ma === m) ? (
                      <span className="flex min-h-[44px] items-center gap-1 rounded-lg border border-dashed px-2.5 text-[13px] text-slate-500 sm:min-h-[40px]" style={{ borderColor: 'var(--line-strong)' }}>
                        <s className="mr-1 font-semibold">{mDs[i].ngan}</s>{t('Đã bỏ khỏi bàn giao')}
                        {boDuoc(e) && <> · <button type="button" className="min-h-[44px] border-0 bg-transparent p-0 font-semibold text-[color:var(--accent)] disabled:opacity-60 sm:min-h-0 tai-cho"
                          disabled={boBan} aria-label={t('Khôi phục môn {mon} vào bàn giao {ten}', { mon: mDs[i].ngan, ten: e.ten })} onClick={() => void boMon(e, mDs[i], false)}>{t('Khôi phục')}</button></>}
                      </span>
                    ) : !om ? oTrong(`${mDs[i].ngan}  ${t('Không học {mon} · không cần bàn giao', { mon: mDs[i].ngan })}`)
                      : om.cungGv && !cu ? oTrong(`${mDs[i].ngan}  ${t('Cùng GV · không cần bàn giao')}`)
                      /* PR-39 (người dùng bấm thử): ô ngoài tập việc (`canGhi`) không gõ được — cùng số "a/b HV" ở đầu panel. */
                      : !om.canGhi && !cu ? oTrong(`${mDs[i].ngan}  ${t('Không cần bàn giao')}`) : <>
                      <span className="bg-o-mon"><span className="bg-o-mon-nhan" aria-hidden>{mDs[i].ngan}</span>
                      {/* GD-20b (chủ SP duyệt #1745): ô tự giãn theo chữ, xuống dòng — không cắt câu. Một câu: Enter không xuống dòng. */}
                      <textarea id={idO(e.lenhId, m)} rows={1} className="field block w-full resize-none overflow-hidden leading-normal sm:text-[14px]" maxLength={TRAN_CHU_DAI} readOnly={khoa} autoComplete="off"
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
                      {boDuoc(e) && !khoa && !(cu && !om.lamLai) && s0?.tt !== 'xong' && !(chu[k(e, m)] ?? '').trim() && (
                        <button type="button" className="btn btn-sm btn-ghost bg-o-mon-bo" disabled={boBan} title={t('Bỏ môn này khỏi bàn giao')}
                          aria-label={t('Bỏ môn {mon} khỏi bàn giao {ten}', { mon: mDs[i].ngan, ten: e.ten })} onClick={() => void boMon(e, mDs[i], true)}>✕</button>
                      )}</span>
                      {e.writingCu && !cu && (
                        <span className="mt-0.5 block text-xs text-slate-500">
                          <b className="font-semibold text-slate-400">{t('Writing · cũ')}:</b> {e.writingCu.noiDung}{e.writingCu.nguoiGhi ? ` — ${e.writingCu.nguoiGhi}, ${ngayHan(e.writingCu.ghiLuc)}` : ''}
                        </span>
                      )}
                      {s0?.tt === 'loi' ? <span id={`${idO(e.lenhId, m)}-loi`} role="alert" className="mt-0.5 block text-xs font-semibold text-late">{s0.loi}</span>
                        : s0 && nhanTt[s0.tt] && <span aria-live="polite" className={`mt-0.5 block text-xs font-semibold ${s0.tt === 'xong' ? 'text-done' : 'text-slate-400'}`}>{nhanTt[s0.tt]}</span>}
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
              </span>
            </div>
            </Fragment>
          );
        })}
      </div>
    </KhungPanel>
  );
}
