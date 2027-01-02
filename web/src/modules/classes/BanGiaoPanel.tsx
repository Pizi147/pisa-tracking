import { MuiChev } from '../../ui/HangNhom.tsx';
import { Fragment, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { api, invalidate, invalidateGop } from '../../lib/api.ts';
import { useApi } from '../../lib/useApi.ts';
import { useToast } from '../../ui/Toast.tsx';
import { ErrorState, Skeleton } from '../../ui/ui.tsx';
import { Nhan } from '../../ui/Nhan.tsx';
import { lopMuc } from '../../ui/TyLe.tsx';
import { KhungPanel } from '../../ui/KhungPanel.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { ChuDich } from '../../ui/ChuDich.tsx';
import { DauO, DaXnBg, denHvBg, denOBg, DongQuaHan, HangHvBanGiao, hvThieuKe, ID_NUT_BG, KetQuaBg, KhoiBg, LuuBg, OChonBg, phimTabBg, toiHvBg, toiNutBg, TruongBg, baoXacNhanNhom, useDaLuu, useDoiChon, useHangLuu, useXepThieuDau, type KieuDau, type NhomBg } from './banGiaoChung.tsx';
import { XungDotCase } from '../cases/TaiCho.tsx';
import { dongSauKhiLuu, theoLuot, type HangLuu } from '../../lib/luuChac.ts';
import { O_TRONG, BUOC_CL, tenBuocTuyen, NHAN_XET_TOI_THIEU, TRAN_CHU_DAI, chuDiem, dauDiem, mucDiem, mucTienDo, luuRoiTiep, nhanDocDiem, quyCheBanGiao, tuanLich, type DiemHv, type PhieuBanGiaoDto, type PhieuEm } from '@shared/domain/index.ts';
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
 *   F  GVCN lớp cũ (hoặc Quản lý xác nhận thay): HV xếp ba nhóm Thiếu nhận xét · Chờ xác nhận · Đã xác nhận (Đợt 77c, mẫu `thiet-ke/v80/ban-giao.html`), mỗi HV một hàng
 *      gập mở, trong hàng: Kết quả khoá (chỉ đọc), mỗi môn một câu của GVBM (Điền thay; OV-12h bỏ Nhắc), Nhận xét (bắt buộc ≥ 15 ký tự). Tab ở ô Nhận xét sang HV thiếu kế.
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
 * làm mới một lần khi panel đóng. Lưu xong sau khi panel đã đóng → làm mới ngay. Đợt 85: kèm hồ sơ HV đang mở (thẻ "Bàn giao chuyển lớp").
 */
const lamMoiPhieu = () => { invalidate('/lenh-chuyen'); invalidate('/students'); };
function useLamMoiPhieuKhiDong() {
  const r = useRef({ song: true, doi: false });
  useEffect(() => {
    r.current.song = true;
    return () => { r.current.song = false; if (r.current.doi) { r.current.doi = false; lamMoiPhieu(); } };
  }, []);
  return () => { if (r.current.song) r.current.doi = true; else lamMoiPhieu(); };
}

/** N532: máy chủ gửi `choGvcn` khi GV lớp mới đọc trước (chưa xác nhận): chỉ phần môn đã ghi, phần còn lại "Chờ {tên}". */
type EmDoc = PhieuEm & { choGvcn?: string };
/** Máy chủ thấy câu đã đổi nên không gỡ: xử lý như 409. */
const loiTrung = () => Object.assign(new Error(t('Bàn giao vừa đổi — tải lại rồi thử lại.')), { status: 409 });
type ODangGo = ReturnType<HangLuu['o']>;
/** Ô về `chu` sau Hoàn tác; `false` = người dùng đã gõ tiếp trong lúc chờ, giữ chữ đang gõ. */
const veChu = (o: ODangGo, chu: string): boolean => { const go = o.chuaLuu(); if (!go) o.go(chu); o.nhanGoc(chu); return !go; };
/** Phiếu tải lại: ô nhận bản máy chủ `chu`; `true` = chữ trong ô phải đổi theo. */
const nhanChu = (o: ODangGo | undefined, chu: string): boolean => { if (!o) return false; const cu = o.nhap().trim(); return o.nhanGoc(chu) !== null && cu !== chu.trim(); };
/** Mã lớp không gãy giữa ("MB BE / 05" ở 375). */
const nbsp = (s: string) => s.replace(/ /g, String.fromCharCode(160));


type Chung = { dto: PhieuBanGiaoDto; lenhId: number | null; chiDoc?: boolean; onClose: () => void; onDone: () => void; reload: () => void; quayLai?: { nhan: string; onClick: () => void }; onTiep?: (() => void) | null };

// ==================================================================== F · GVCN

function MasterDetail({ dto, lenhId, chiDoc, dsHv = true, laMon = false, onClose, onDone, reload, quayLai, onTiep = null }: Chung & { laMon?: boolean; dsHv?: boolean }) {
  const ngayHan = useNgayHan();
  const toast = useToast();
  const baoDoi = useContext(BaoDoiViec);
  const { homNay } = useNgayNghiepVu();
  const mot = dto.ds.length === 1;
  /* HV đủ nhận xét theo bản đã lưu (lúc mở phiếu); GV lớp mới đọc trước thì chưa biết, tính là chờ. */
  const duLuu = (e: EmDoc) => e.gvcnCung || !!e.choGvcn || (e.nhanXetChung ?? '').trim().length >= NHAN_XET_TOI_THIEU;
  const [chon, setChon] = useState<number | null>(() => lenhId ?? (mot ? dto.ds[0] : dto.ds.find((e) => !e.xacNhan && !duLuu(e) && (!dto.nguoiXem.xacNhan || (e.xacNhanDuoc && !e.cuaGvcnCu))))?.lenhId ?? null);
  const em = mot ? dto.ds[0] : dto.ds.find((e) => e.lenhId === chon) ?? null;   // null = mọi hàng đang gập
  const [nhanXet, setNhanXet] = useState<Record<number, string>>({});
  const [daBam, setDaBam] = useState(false);
  const [busy, setBusy] = useState(false);
  /* Đợt 71h: HV kế sau Xác nhận; đợi danh sách tải lại (HV vừa xác nhận đổi chỗ) rồi mới cuộn. */
  const [den, setDen] = useState<number | null>(null);
  useEffect(() => { if (den !== null) { denHvBg(den); setDen(null); } }, [dto]); // eslint-disable-line react-hooks/exhaustive-deps
  /* OV-7a: phiếu đã xác nhận — "Sửa" mở lại ô nhận xét (tới ngày thi hành lệnh; sau đó chỉ Quản lý). Câu từng môn sửa tại ô (N126 ⑩). */
  /* XM SVX A2 (chủ SP 09/12 "bấm vào chỗ nào thì sửa chỗ đấy"): phiếu đã xác nhận sửa THẲNG ô nhận xét — tự lưu khi rời ô + Hoàn tác, bỏ chế độ "Sửa" / "Huỷ thay đổi". */
  const [nxLuu, setNxLuu] = useState<'yen' | 'luu' | 'da' | 'loi'>('yen');
  /* Lần lưu gần nhất: HV, ô ('nx' hoặc mã môn), chữ trước đó, chữ vừa lưu: "✓ Đã lưu · Hoàn tác" tại ô, hoặc ở hàng HV đó khi đã sang HV khác (K5). Người khác đã sửa ô đó thì hết. */
  const [vuaGhi, setVua] = useState<{ id: number; o: string; cu: string; moi: string } | null>(null);
  const dangLui = useRef(false), daLuu = useDaLuu();
  /* Chữ đang có trên máy chủ (phiếu không tải lại khi lưu — DOC-THUA), theo bản phiếu mới nhất. */
  const dtoRef = useRef(dto);
  dtoRef.current = dto;
  const kMon = (e: PhieuEm, m: string) => `${e.lenhId}|${m}`;
  const hvMoi = (e: PhieuEm) => dtoRef.current.ds.find((x) => x.lenhId === e.lenhId) ?? e;
  const nxLuuRoi = (e: PhieuEm) => { const goc = hvMoi(e).nhanXetChung ?? ''; return daLuu.nay(`nx|${e.lenhId}`, goc) ?? goc; };
  const monGoc = (e: PhieuEm, ma: string) => hvMoi(e).mon.find((x) => x.ma === ma);
  const monVuaLuu = (e: PhieuEm, ma: string) => { const m = monGoc(e, ma); return daLuu.nay(kMon(e, ma), m?.noiDung ?? '', m?.ghiLuc); };
  const monLuuRoi = (e: PhieuEm, ma: string) => monVuaLuu(e, ma) ?? monGoc(e, ma)?.noiDung ?? '';
  const emVua = vuaGhi && dto.ds.find((e) => e.lenhId === vuaGhi.id);
  const vua = vuaGhi && emVua && (vuaGhi.o === 'nx' ? nxLuuRoi(emVua) : monLuuRoi(emVua, vuaGhi.o)) === vuaGhi.moi ? vuaGhi : null;
  const ghi = !chiDoc && dto.nguoiXem.xemTuNguon && dto.nguoiXem.xacNhan;   // được viết nhận xét + xác nhận (GVCN, hoặc Quản lý thay)
  const suaPhieu = !!em?.xacNhan && em.suaDuoc && !chiDoc && (ghi || dto.nguoiXem.ql);
  const docThoi = !ghi && !suaPhieu;
  const choGvcn = (em as EmDoc | null)?.choGvcn;

  useEffect(() => { setDaBam(false); setNxLuu(chon !== null && hang.chuaLuu.has(String(chon)) ? 'loi' : 'yen'); }, [chon]);   // mở lại HV lưu lỗi: còn câu báo
  const nhap = em ? nhanXet[em.lenhId] ?? em.nhanXetChung ?? '' : '';
  /* Chủ SP 30/10 [PTA đoán]: GVCN lớp mới cũng là GVCN lớp cũ → nhận xét chung không bắt buộc. */
  const canNx = !!em && !em.gvcnCung;
  const thieu = canNx && nhap.trim().length < NHAN_XET_TOI_THIEU;
  const oNx = useRef(new Map<number, ReturnType<HangLuu['o']>>()).current;
  const oMon = useRef(new Map<string, ReturnType<HangLuu['o']>>()).current;
  /* 6c (lỗi 5): nhận xét hoặc câu môn đã gõ khác bản đã lưu. */
  const daSuaNx = [...oMon.values()].some((o) => o.chuaLuu()) || dto.ds.some((e) => nhanXet[e.lenhId] !== undefined
    && (oNx.get(e.lenhId)?.chuaLuu() ?? nhanXet[e.lenhId].trim() !== (e.nhanXetChung ?? '').trim()));

  const baoLui = (e: any) => { toast.push('error', e?.message ?? ''); if (e?.status === 409) { setVua(null); reload(); } };   // người khác đã sửa: hiện chữ mới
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
        (v) => { const cu = nxLuuRoi(e); return hang.nen.gui(`nx|${e.lenhId}`, cu, v ?? '', (vuaLuu) => api.put(`/lenh-chuyen/${e.lenhId}/nhan-xet-nhap`, { nhanXetChung: v ?? '', vuaLuu })).then(() => { if (!dangLui.current) setVua({ id: e.lenhId, o: 'nx', cu, moi: v ?? '' }); datNx(e, v ?? ''); return null; }, (er: any) => { boVua(e, 'nx'); return er?.message ?? ''; }); },
        (tt) => { if (chonRef.current === e.lenhId) setNxLuu(tt === 'dang' ? 'luu' : tt === 'xong' ? 'da' : tt === 'loi' ? 'loi' : 'yen'); });
      oNx.set(e.lenhId, o);
    }
    return o;
  };
  const boVua = (e: PhieuEm, o: string) => setVua((v) => (v?.id === e.lenhId && v.o === o ? null : v));   // ô vừa lưu lỗi: hết "Đã lưu" của lần trước
  const datNx = (e: PhieuEm, chu: string) => { daLuu.dat(`nx|${e.lenhId}`, chu, hvMoi(e).nhanXetChung ?? ''); daDoiPhieu(); };
  /* Hoàn tác nhận xét nháp: gửi kèm chữ mình vừa lưu, máy chủ thấy khác (người khác đã sửa) thì 409, giữ chữ mới. Đi thẳng, không qua lượt lưu của ô: lỗi thì chữ cũ không nằm chờ lưu lại. */
  const luiNx = async (e: PhieuEm, cu: string, moi: string) => {
    await api.put(`/lenh-chuyen/${e.lenhId}/nhan-xet-nhap`, { nhanXetChung: cu, vuaLuu: moi });
    hang.nen.nhan(`nx|${e.lenhId}`);
    datNx(e, cu);
    if (veChu(oCua(e), cu)) setNhanXet((x) => ({ ...x, [e.lenhId]: cu }));
  };
  const luuNhapNx = () => {
    if (!em || em.xacNhan || !ghi || nhanXet[em.lenhId] === undefined) return;
    void oCua(em).luu();
  };
  /* N252 ②: nhận xét đủ dài → chép sang các HV CHƯA xác nhận, cần nhận xét, ô còn trống (kể cả chữ đang gõ). Xác nhận vẫn từng HV. */
  const chuaGhi = ghi && em && !em.xacNhan && canNx && nhap.trim().length >= NHAN_XET_TOI_THIEU
    ? dto.ds.filter((e) => e.lenhId !== em.lenhId && !e.xacNhan && !e.gvcnCung && !(nhanXet[e.lenhId] ?? e.nhanXetChung ?? '').trim()) : [];
  const ghiNhieu = (ds: PhieuEm[], v: string) => {
    dangLui.current = true;   // cả lượt có Hoàn tác riêng
    setNhanXet((m) => ({ ...m, ...Object.fromEntries(ds.map((e) => [e.lenhId, v])) }));
    return theoLuot(ds, 3, (e) => { const o = oCua(e); o.go(v); return o.luu(); }).then(() => ds.filter((e) => !oCua(e).chuaLuu())).finally(() => { dangLui.current = false; });
  };
  const chepNx = async () => {
    const v = nhap.trim();
    const ds = chuaGhi;
    setBusy(true);
    try {
      const ok = await ghiNhieu(ds, v);
      if (ok.length < ds.length) toast.push('error', t('{n} HV chưa lưu được nhận xét — mở HV đó để ghi.', { n: ds.length - ok.length }));
      /* Hoàn tác chỉ xoá ô còn đúng chữ vừa chép (ô đã gõ lại thì giữ). */
      if (ok.length) toast.hoanTac(t('Đã chép nhận xét · {n} HV', { n: ok.length }), async () => {
        const loi = (await theoLuot(ok.filter((e) => oCua(e).nhap().trim() === v), 3, (e) => luiNx(e, '', v))).flatMap((r) => (r.status === 'rejected' ? [r.reason] : []));
        if (loi.length) baoLui(loi[0]);
      });
    } finally { setBusy(false); }
  };

  const xacNhan = async (): Promise<boolean> => {
    if (!em) return false;
    setDaBam(true);
    if (thieu) return false;
    setBusy(true);
    try {
      await hang.xong();
      if (hang.nen.khac(`nx|${em.lenhId}`)) return false;   // người khác vừa sửa nhận xét: chọn bản nào ở dưới ô rồi mới xác nhận
      await hang.nen.gui(`nx|${em.lenhId}`, nxLuuRoi(em), nhap.trim(), (vuaLuu) => api.post(`/lenh-chuyen/${em.lenhId}/xac-nhan`, { nhanXetChung: nhap.trim(), vuaLuu }));
      invalidate('/lenh-chuyen'); invalidate('/classes'); invalidate('/my-work'); invalidate('/students'); invalidate('/yeu-cau'); invalidate('/giao-viec'); invalidate('/tuyen');
      setVua(null);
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
      const ke = con.find((e) => !duNx(e)) ?? con[0];
      if (ke) { setChon(ke.lenhId); setDen(ke.lenhId); }
      return true;
    } catch (e: any) { if (!hang.nen.khac(`nx|${em.lenhId}`)) toast.push('error', e.message); return false; } finally { setBusy(false); }
  };
  /* N577: một nút cho mọi HV đã có nhận xét (đúng điều kiện máy chủ); phiếu nhiều HV thì chọn được từng HV (Đợt 89: chỗ ô chọn luôn chừa sẵn, hàng không xô ngang). */
  const duNx = (e: PhieuEm) => e.gvcnCung || (nhanXet[e.lenhId] ?? e.nhanXetChung ?? '').trim().length >= NHAN_XET_TOI_THIEU;
  const doiChon = useDoiChon();
  const daChon = (e: PhieuEm) => doiChon.doi.has(e.lenhId) === e.cuaGvcnCu;   // phần của GVCN cũ (N83): không tick sẵn
  const xnDuoc = (e: PhieuEm) => ghi && !e.xacNhan && e.xacNhanDuoc && e.trangThaiLenh !== 'huy' && !!e.hanGvcn;
  const sanXn = dto.ds.filter((e) => xnDuoc(e) && duNx(e)), thieuNxDs = dto.ds.filter((e) => xnDuoc(e) && !e.cuaGvcnCu && !duNx(e));
  const coChon = !mot, chonXn = coChon ? sanXn.filter(daChon) : sanXn;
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
      lamMoi(); setVua(null);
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
  /* Đợt 77c: một nút chính "Xác nhận {n} HV". Chưa tick HV nào: nút của HV đang mở như cũ; không HV nào đủ: bấm thì tới HV thiếu. */
  const xnEm = !!em && !chonXn.length && sanXn.includes(em);
  const nhomTiep = !!onTiep && chonXn.length > 0 && chonXn.length === conViec.length;   // phần còn lại của việc: thêm "Xác nhận · việc tiếp ›" (GD-4d)
  const denThieu = () => { const e = xep.find((x) => thieuNxDs.includes(x)); if (e) { setChon(e.lenhId); denHvBg(e.lenhId); } };
  const bamXn = async (): Promise<boolean> => {
    if (xnEm || (chonXn.length === 1 && chonXn[0] === em)) return xacNhan();
    if (chonXn.length) return xacNhanNhom();
    if (em && thieuNxDs.includes(em)) return xacNhan();   // "Thiếu nhận xét · Tới ô"
    denThieu();
    return false;
  };
  const nutXn = ghi && (conViec.length > 0 || sanXn.length > 0) && <button type="button" id={nhomTiep ? undefined : ID_NUT_BG} className={`btn ${nhomTiep ? '' : 'btn-primary '}tabular-nums min-h-[44px] sm:min-h-0`} onClick={() => void bamXn()} disabled={busy}
    aria-disabled={!chonXn.length && !xnEm}>{chonXn.length ? t('Xác nhận {n} HV', { n: chonXn.length }) : xnEm ? t('Xác nhận · {n} HV', { n: 1 }) : t('Xác nhận')}</button>;
  const chiHv = coChon && !!em && sanXn.includes(em) && !xnEm && !(chonXn.length === 1 && chonXn[0] === em);   // nút chính đang là của đúng HV này thì không lặp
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
      const moi = nhap.trim(), datLai = (v: string, vuaLuu?: string) => api.put(`/lenh-chuyen/${id}/ban-giao`, { nhanXetChung: v, vuaLuu });
      await hang.nen.gui(`nx|${id}`, cu, moi, (vuaLuu) => datLai(moi, vuaLuu));
      invalidate('/lenh-chuyen'); invalidate('/students');
      /* Không nút Huỷ (chủ SP 07/12): đường lui = Hoàn tác ngắn về đúng bản trước. */
      toast.hoanTac(t('Đã lưu bàn giao {ten}', { ten }), async () => {
        try { await datLai(cu, moi); hang.nen.nhan(`nx|${id}`); setNhanXet((m) => ({ ...m, [id]: cu })); invalidate('/lenh-chuyen'); reload(); } catch (e: any) { baoLui(e); }
      });
      setDaBam(false); reload();
    } catch (e: any) { if (!hang.nen.khac(`nx|${em.lenhId}`)) toast.push('error', e.message); } finally { setBusy(false); dangLuuSua.current = false; }
  };
  /* Đợt 79c: người khác vừa sửa nhận xét của HV đang mở. */
  const khacNx = em ? hang.nen.khac(`nx|${em.lenhId}`) : null;
  const deNx = () => { if (!em) return; hang.nen.de(`nx|${em.lenhId}`); void (em.xacNhan ? luuSua() : oCua(em).luu()); };
  const layNx = () => {
    if (!em || !khacNx) return;
    const x = khacNx.moTa ?? '', o = oCua(em);
    hang.nen.nhan(`nx|${em.lenhId}`); hang.nen.go(`nx|${em.lenhId}`, x); o.nhanGoc(x); o.go(x); datNx(em, x); setNhanXet((m) => ({ ...m, [em.lenhId]: x })); setNxLuu('yen'); reload();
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
  const nutMoLai = <button type="button" className="btn btn-ghost min-h-[44px] sm:min-h-0" onClick={() => void moLai()} disabled={busy} title={t('Về chưa xác nhận — nhận xét giữ nguyên; việc GVBM không mở lại')}>{t('Mở lại')}</button>;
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
  const datMon = (e: PhieuEm, ma: string, chu: string) => { const m = monGoc(e, ma); daLuu.dat(kMon(e, ma), chu, m?.noiDung ?? '', m?.ghiLuc); daDoiPhieu(); invalidateGop('/my-work', '/classes'); };
  const oMonCua = (e: PhieuEm, m: PhieuEm['mon'][number]) => {
    const kk = kMon(e, m.ma);
    let o = oMon.get(kk);
    if (!o) {
      o = hang.o(`mon|${kk}`, m.noiDung ?? '',
        (v) => { const cu = monLuuRoi(e, m.ma); return hang.nen.gui(kk, cu, v ?? '', (vuaLuu) => api.put(`/lenh-chuyen/${e.lenhId}/ban-giao-mon`, { mon: m.ma, noiDung: v ?? '', vuaLuu }))
          .then(() => { setVua({ id: e.lenhId, o: m.ma, cu, moi: v ?? '' }); datMon(e, m.ma, v ?? ''); return null; }, (er: any) => { boVua(e, m.ma); return er?.message ?? ''; }); },
        (moi, lyDo) => setTtMon((x) => ({ ...x, [kk]: moi === 'loi' ? { tt: 'loi', loi: lyDo || t('Không lưu được — chữ vẫn giữ, thử lại khi rời ô.') } : { tt: moi === 'idle' && o!.chuaLuu() ? 'go' : moi } })));
      oMon.set(kk, o);
    }
    return o;
  };
  const roiOMon = (e: PhieuEm, m: PhieuEm['mon'][number]) => {
    const kk = kMon(e, m.ma);
    /* Rà #2545 ③: xoá hết chữ rồi rời ô — máy chủ đòi một câu → trả lại câu ĐÃ LƯU (không báo "chưa lưu" giả), nói lý do ngay dưới ô. */
    if (!(chuMon[kk] ?? m.noiDung ?? '').trim()) {
      const cu = oMonCua(e, m).dangGui() ?? monLuuRoi(e, m.ma);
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
      await hang.nen.gui(kk, m.noiDung ?? '', v, (vuaLuu) => api.put(`/lenh-chuyen/${e.lenhId}/ban-giao-mon`, { mon: m.ma, noiDung: v, vuaLuu }));
      oMonCua(e, m).nhanGoc(v);   // rà #2545 ④: mốc ô = bản vừa lưu (không báo chưa lưu giả, không lưu đè lần nữa)
      setTtMon((x) => ({ ...x, [kk]: { tt: 'xong' } }));
      invalidate('/lenh-chuyen'); invalidateGop('/my-work', '/classes'); reload();
    } catch (er: any) { setTtMon((x) => ({ ...x, [kk]: { tt: 'loi', loi: er.message } })); }
  };
  /* Đợt 79c: người khác vừa ghi câu môn này: lưu đè, hoặc lấy câu của họ. */
  const deMon = (e: PhieuEm, m: PhieuEm['mon'][number]) => { hang.nen.de(kMon(e, m.ma)); void oMonCua(e, m).luu(); };
  const layMon = (e: PhieuEm, m: PhieuEm['mon'][number]) => {
    const kk = kMon(e, m.ma), x = hang.nen.khac(kk)?.moTa ?? '', o = oMonCua(e, m);
    hang.nen.nhan(kk); hang.nen.go(kk, x); o.nhanGoc(x); o.go(x); datMon(e, m.ma, x); setChuMon((y) => ({ ...y, [kk]: x })); setTtMon((y) => ({ ...y, [kk]: { tt: 'idle' } })); reload();
  };
  /* Hoàn tác lần lưu gần nhất ở một ô (K5). Câu môn viết lần đầu: máy chủ gỡ câu (đường Hoàn tác "Chèn"), vì câu môn không lưu rỗng. */
  const luiO = async () => {
    const e = vua && dto.ds.find((x) => x.lenhId === vua.id);
    if (!vua || !e) return;
    const { o: k, cu, moi } = vua, m = e.mon.find((x) => x.ma === k), kk = kMon(e, k);
    try {
      if (k === 'nx') await luiNx(e, cu, moi);
      else if (m) {
        if (cu) await api.put(`/lenh-chuyen/${e.lenhId}/ban-giao-mon`, { mon: k, noiDung: cu, vuaLuu: moi });
        else if (!(await api.post<{ ok: boolean }>(`/lenh-chuyen/${e.lenhId}/ban-giao-mon/go-chen`, { mon: k, noiDung: moi })).ok) throw loiTrung();
        hang.nen.nhan(kk);
        datMon(e, k, cu);
        if (veChu(oMonCua(e, m), cu)) { setChuMon((x) => ({ ...x, [kk]: cu })); setTtMon((x) => ({ ...x, [kk]: { tt: 'idle' } })); }
      }
      setVua(null); toiHvBg(e.lenhId);
    } catch (er: any) { baoLui(er); }
  };
  /* Phiếu tải lại: ô chưa gõ dở nhận chữ máy chủ (người khác vừa sửa); ô gõ dở giữ chữ. */
  const dtoTruoc = useRef(dto);
  useLayoutEffect(() => {
    const boNx: number[] = [], boMon: string[] = [];
    for (const e of dto.ds) {
      const go = nhanXet[e.lenhId], o = oNx.get(e.lenhId), chuO = o?.nhap().trim(), truoc = dtoTruoc.current.ds.find((y) => y.lenhId === e.lenhId)?.nhanXetChung ?? '';
      /* Phiếu đã xác nhận: chữ gõ sau đó không qua ô nháp `o`, nên chỉ bỏ khi chữ trên màn đúng là chữ `o` đã lưu xong, hoặc đúng bản phiếu trước. */
      const nhan = nhanChu(o, nxLuuRoi(e));
      if (go !== undefined && (e.xacNhan ? go.trim() === truoc.trim() || (nhan && go.trim() === chuO) : nhan)) boNx.push(e.lenhId);
      for (const m of e.mon) if (nhanChu(oMon.get(kMon(e, m.ma)), monLuuRoi(e, m.ma))) boMon.push(kMon(e, m.ma));
    }
    dtoTruoc.current = dto;
    for (const id of boNx) hang.nen.nhan(`nx|${id}`);
    for (const kk of boMon) hang.nen.nhan(kk);
    if (boNx.length) setNhanXet((x) => Object.fromEntries(Object.entries(x).filter(([k]) => !boNx.includes(Number(k)))));
    if (boMon.length) { setChuMon((x) => Object.fromEntries(Object.entries(x).filter(([k]) => !boMon.includes(k)))); setTtMon((x) => ({ ...x, ...Object.fromEntries(boMon.map((k) => [k, { tt: 'idle' as const }])) })); }
  }, [dto]);   // eslint-disable-line react-hooks/exhaustive-deps
  /* GVCN / Head (ghi được phiếu) viết mọi môn; GVBM chỉ môn mình; Quản lý sửa sau xác nhận. Khoá khi lệnh huỷ / không quyền (`suaDuoc`). */
  const vietMon = (e: PhieuEm, m: PhieuEm['mon'][number]) => !chiDoc && !(e.xacNhan && !e.suaDuoc) && (ghi || dto.nguoiXem.monGhi.includes(m.ma) || (!!e.xacNhan && dto.nguoiXem.ql));

  /*
   * Đợt 89 (N618, mẫu `thiet-ke/v81/ban-giao.html`): một khối mỗi lớp mới và tuần vào lớp. Trong khối HV thiếu nhận xét đứng trước, xếp MỘT lần lúc mở: hàng không nhảy khi vừa lưu hay xác nhận.
   * `khac` = chờ người khác xác nhận (không có ô chọn, không tính vào "Còn n HV thiếu").
   */
  const cuaKhac = (e: EmDoc) => ghi && (!xnDuoc(e) || e.cuaGvcnCu);
  const nhomCua = (e: EmDoc): NhomBg => (e.xacNhan ? 'xong' : cuaKhac(e) ? 'khac' : e.choGvcn || duNx(e) ? 'cho' : 'thieu');
  const xepHv = useXepThieuDau(dto.ds, (e) => e.lenhId, (e) => ['thieu', 'cho', 'khac', 'xong'].indexOf(nhomCua(e)));
  const khoaLop = (e: PhieuEm) => `${e.lopDich?.code ?? ''}|${e.tuan}`;
  const dsLop = [...new Set(xepHv.map(khoaLop))].map((k) => xepHv.filter((e) => khoaLop(e) === k)), xep = dsLop.flat();
  const sangKe = (e: PhieuEm) => {
    const ke = hvThieuKe(xep, e, (x) => thieuNxDs.includes(x));
    if (ke) { setChon(ke.lenhId); denHvBg(ke.lenhId); } else toiNutBg();
  };
  const choAi = (e: PhieuEm) => (e.choTen ? t('Chờ {ten} xác nhận', { ten: e.choTen }) : t('Chờ GVCN xác nhận'));
  const quaHan = (e: PhieuEm) => !e.xacNhan && !!e.hanGvcn && !!homNay && e.hanGvcn < homNay;
  /* Câu môn đang có trên máy chủ (phiếu không tải lại khi lưu — DOC-THUA). */
  const cauMon = (e: PhieuEm, m: PhieuEm['mon'][number]) => monVuaLuu(e, m.ma) ?? (m.lamLai ? '' : m.noiDung ?? '');
  /* Cột dấu: mỗi môn của đợt một cột, cuối cùng là Nhận xét. */
  const cot = mot ? [] : [...new Map(dto.ds.flatMap((e) => e.mon).map((m) => [m.ma, m])).values()];
  const dauMon = (e: EmDoc, ma: string): [KieuDau, string] => {
    const m = e.mon.find((x) => x.ma === ma);
    if (!m) return ['trong', ''];
    if (hang.chuaLuu.has(`mon|${kMon(e, ma)}`)) return ['loi', t('Không lưu được')];
    if (cauMon(e, m)) return ['co', t('đã viết')];
    if (m.cungGv) return ['cung', t('Cùng GV ở lớp mới')];
    return dto.nguoiXem.monDay.includes(ma) ? ['toi', t('bạn chưa viết')] : ['cho', m.gvbm.length ? t('chờ {ds}', { ds: m.gvbm.join(', ') }) : t('chưa viết')];
  };
  const dauNx = (e: EmDoc): [KieuDau, string] => {
    if (hang.chuaLuu.has(String(e.lenhId))) return ['loi', t('Không lưu được')];
    if (e.choGvcn) return ['cho', t('chờ {ds}', { ds: e.choGvcn })];
    if (duNx(e)) return e.gvcnCung && !(nhanXet[e.lenhId] ?? e.nhanXetChung ?? '').trim() ? ['cung', t('Cùng GVCN ở lớp mới')] : ['co', t('đã viết')];
    return dto.nguoiXem.gvcn && !cuaKhac(e) && ghi ? ['toi', t('bạn chưa viết')] : ['cho', e.choTen ? t('chờ {ds}', { ds: e.choTen }) : t('chưa viết')];
  };
  const denO = (e: PhieuEm, o: string) => { setChon(e.lenhId); denOBg(e.lenhId, o); };
  const daXn = (e: PhieuEm) => e.xacNhan && t('{ten} xác nhận · {ngay}', { ten: e.xacNhan.boi ?? t('GVCN'), ngay: ngayHan(e.xacNhan.luc) });
  /* Cuối phần mở của HV: ai đã xác nhận, hoặc đang chờ ai khác xác nhận. */
  const cauCuoi = em && (daXn(em) || (!choGvcn && em.trangThaiLenh !== 'huy' && (!ghi || cuaKhac(em)) ? choAi(em) : null));
  /* Môn cùng GV ở lớp mới gộp MỘT hàng ("L + S · Cùng GV ở lớp mới"); môn còn lại mỗi môn một hàng (Viết / Sửa tại hàng). */
  const monCungGv = em ? em.mon.filter((m) => m.cungGv && !m.noiDung) : [];

  return (
    <KhungPanel hd="ban-giao" quayLai={quayLai} loai={ghi ? t('Việc · Bàn giao') : t('Bàn giao · đọc')} tieuDe={`${dich(tenBuocTuyen(BUOC_CL.gvcn))}${!dsHv && em ? ` · ${em.ten}` : dto.tong ? ` · ${t('{n} HV', { n: dto.tong })}` : ''}`} onDong={onClose}   /* N268 ③ (agent bấm thử): mở theo lệnh = một HV → tên HV, không "1 HV" */
      quyChe={ghi && em && !em.xacNhan ? quyCheBanGiao(true, em.hanGvcn, homNay) : null}
      /* CV-5b (mockup v30 d17): dòng phụ "GVCN · a/b HV đã xác nhận"; Phụ trách · Theo dõi · Hạn ở khối đầu của khung việc chung (Công việc, LPB-3) — không lặp ở đây. */
      /* N126 ⑩ (d17): dòng phụ CHỈ "GVCN · a/b HV đã xác nhận" — hạn ở khối đầu (không lặp tên HV + hạn). */
      /* VH3 (d17 · d18): dòng phụ qua `dau.dong2` — cùng cỡ + thẳng mép tiêu đề như mọi panel việc (ngCanh 12 px lệch trái). */
      /* PR-28 RC08 (một khái niệm một tên): tiêu đề = tên bước "GVCN bàn giao" trong Tuyến + số HV; lớp cũ → mới xuống dòng phụ (mockup v41 A2). */
      dau={{ ten: dich(tenBuocTuyen(BUOC_CL.gvcn)), duoiTen: !dsHv && em ? <span>· {em.ten}</span> : dto.tong ? <span>· {t('{n} HV', { n: dto.tong })}</span> : null,
        dong2: [<span key="lop">{t('Chuyển lớp')} · {nbsp(dto.lop.code)}</span>, ...(chiDoc || !dto.tong ? [] : [<span key="xn" className="tabular-nums"><b className={`font-semibold ${lopMuc(mucTienDo(dto.daXacNhan, dto.tong, dto.ds.some(quaHan))) || 'text-slate-200'}`}>{t('{a}/{b} HV đã xác nhận', { a: dto.daXacNhan, b: dto.tong })}</b></span>])] }}
      chan={{
        tuLuu: true, daSua: daSuaNx,
        /* PTA rà #2449 (v30 mục 7 dòng 21): nút không mờ câm — bấm khi thiếu thì lý do ở chân + "Tới ô". */
        trai: daBam && thieu && em && (ghi || suaPhieu) ? (
          <span className="text-[13px] font-semibold text-late" role="status">{t('Thiếu nhận xét')} · <button type="button" className="border-0 bg-transparent p-0 font-semibold text-[color:var(--accent)] tai-cho"
            onClick={() => { const o = document.getElementById('o-nhan-xet'); o?.scrollIntoView({ block: 'center' }); o?.focus(); }}>{t('Tới ô')}</button></span>
        ) : thieuNxDs.length > 0 ? <button type="button" className="chan-thieu" onClick={denThieu}>{t('Còn {n} HV thiếu', { n: thieuNxDs.length })}</button> : undefined,
        phu: nhomTiep ? nutXn : undefined,
        chinh: nhomTiep && onTiep ? (
          <button type="button" id={ID_NUT_BG} className="btn btn-primary min-h-[44px] sm:min-h-0" onClick={() => void luuRoiTiep(bamXn, onTiep)} disabled={busy}>{t('Xác nhận · việc tiếp ›')}</button>
        ) : nutXn || (ghi && onTiep && dto.ds.length > 0 ? <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" onClick={dongSauKhiLuu(hang, onTiep, (n) => toast.push('error', t('{n} HV chưa lưu được nhận xét — mở HV đó để ghi.', { n })), true)}>{t('Việc tiếp ›')}</button> : undefined),
      }}>
      {dto.ds.length === 0 && <p className="mt-3 text-sm text-slate-400">{t('Không có HV cần bàn giao')}</p>}
      <div className="bg-hv-ds" style={{ '--mon': cot.length } as CSSProperties}>
        {cot.length > 0 && <div className="bn-cot" aria-hidden="true"><span>{t('HV')}</span>{cot.map((m) => <span key={m.ma} title={m.ten}>{m.ngan}</span>)}<span>{t('Nhận xét')}</span></div>}
        {dsLop.map((ds) => { const lop = ds[0].lopDich?.code, tuan = tuanLich(ds[0].tuan, homNay); return (
        <section key={khoaLop(ds[0])} className="bn-lop" aria-label={[lop, tuan].filter(Boolean).join(' · ')}>
        <h3 className="bn-dau">{lop && <span>→{'\u00a0 '}{nbsp(lop)}</span>}<span className="tuan">{tuan}</span>{dsLop.length > 1 && <b className="so">{ds.length}</b>}</h3>
        {ds.map((e) => {
          const mo = e.lenhId === em?.lenhId;
          return (
          <HangHvBanGiao key={e.lenhId} id={e.lenhId} ten={e.ten} ngaySinh={e.ngaySinh} nhom={nhomCua(e)} mo={mo} mot={mot} onMo={() => setChon(mo ? null : e.lenhId)}
            vua={vua?.id === e.lenhId && <button type="button" className="link-nho lui" title={t('✓ Đã lưu')} onClick={() => void luiO()}>{t('Hoàn tác')}</button>}
            dau={mot ? undefined : <>{cot.map((m) => { const [k, noi] = dauMon(e, m.ma); return <DauO key={m.ma} k={k} ten={e.ten} mon={m.ten} noi={noi} onDen={() => denO(e, m.ma)} />; })}
              {(([k, noi]) => <DauO k={k} ten={e.ten} mon={t('Nhận xét')} noi={noi} onDen={() => denO(e, 'nx')} />)(dauNx(e))}</>}
            chon={mot ? undefined : e.xacNhan ? <DaXnBg chu={`${daXn(e)}`} /> : <OChonBg ten={e.ten} co={sanXn.includes(e)} chon={daChon(e)} khoa={busy} onDoi={() => doiChon.bam(e.lenhId)} />}>
          {em && mo && <>
            {!trongKhung && suaPhieuCua(em) && !em.xacNhan && (
              <KhoiBg ten={t('Hạn')} an><TruongBg nhan={t('Hạn')}>
                <DongHan key={em.lenhId} gon han={em.hanGvcn} hanMacDinh={em.hanMacDinh} hanChon={em.hanGvcn === em.hanMacDinh ? null : em.hanGvcn} suaDuoc
                  onLuu={(han, hanCu, _ht, _gio, _gioCu, dau) => luuHan(em, han, hanCu, dau ?? null)} onTaiLai={reload} /></TruongBg></KhoiBg>
            )}
            {quaHan(em) && homNay && <DongQuaHan ds={[{ tuDien: em.tuDien, tu: em.tuan }]} homNay={homNay} />}
            {!choGvcn && <KetQuaBg ten={t('Kết quả khoá')} tuDien={em.tuDien} daChup={em.tuDienDaChup} />}
            {(em.mon.length > 0 || em.monBo.length > 0 || em.writingCu) && <KhoiBg ten={t('Kỹ năng')}>
              {monCungGv.length > 0 && <TruongBg o={monCungGv.map((m) => m.ma).join(' ')} nhan={monCungGv.length > 1 ? monCungGv.map((m) => m.ngan).join(', ') : monCungGv[0].ten}><span className="chua">{t('Cùng GV ở lớp mới')}</span></TruongBg>}
              {em.mon.filter((m) => !(m.cungGv && !m.noiDung)).map((m) => {
                const kk = kMon(em, m.ma), s0 = ttMon[kk], viet = vietMon(em, m), cau = cauMon(em, m), moi = monVuaLuu(em, m.ma) !== undefined, nay = chuMon[kk] ?? m.noiDung ?? '';
                const boX = boDuoc && !cau && !m.cungGv && !(chuMon[kk] ?? '').trim();
                return (
                  <TruongBg key={m.ma} o={m.ma} nhan={m.ten} ai={<>
                    {(cau && !moi ? m.nguoiGhi : m.gvbm.length > 0) && <b>{cau && !moi ? m.nguoiGhi : m.gvbm.join(', ')}</b>}
                    {s0?.tt === 'dang' ? <span role="status">{t('Đang lưu…')}</span> : moi && cau && nay.trim() === cau ? <LuuBg onLui={vua?.id === em.lenhId && vua.o === m.ma ? () => void luiO() : null} />
                      : <span>{cau ? <>{ngayHan(m.ghiLuc)}{m.dienThay ? ` · ${t('viết thay')}` : ''}{em.xacNhan && m.ghiLuc && m.ghiLuc > em.xacNhan.luc ? ` · ${t('bổ sung')}` : ''}</>
                        : <><span className={dto.nguoiXem.monDay.includes(m.ma) ? 'can' : undefined}>{t('chưa viết')}</span>{em.xacNhan || !em.hanGvbm || em.hanGvbm === em.hanGvcn ? '' : ` · ${ngayHan(em.hanGvbm)}`}</>}</span>}
                    {boX && <button type="button" className="btn btn-sm btn-ghost" disabled={busy} title={t('Bỏ môn này khỏi bàn giao')}
                      aria-label={t('Bỏ môn {mon} khỏi bàn giao {ten}', { mon: m.ngan, ten: em.ten })} onClick={() => void boMon(em, m, true)}>✕</button>}
                  </>}>
                    {viet ? (
                      <textarea id={`o-mon-${kk}`} rows={1} className="field" maxLength={TRAN_CHU_DAI} autoComplete="off"
                        ref={(el) => { if (el) { el.style.height = 'auto'; el.style.height = `${el.scrollHeight + 2}px`; } }}
                        onKeyDown={(ev) => { if (ev.key === 'Enter') ev.preventDefault(); }}
                        aria-label={t('Bàn giao môn {mon} của {ten}', { mon: m.ngan, ten: em.ten })} aria-invalid={s0?.tt === 'loi'}
                        placeholder={t('Viết một câu…')} value={nay}
                        onChange={(ev) => { hang.nen.go(kk, monLuuRoi(em, m.ma)); setChuMon((x) => ({ ...x, [kk]: ev.target.value })); oMonCua(em, m).go(ev.target.value); setTtMon((x) => ({ ...x, [kk]: { tt: x[kk]?.tt === 'dang' ? 'dang' : 'go' } })); }}
                        onBlur={() => roiOMon(em, m)} />
                    ) : m.noiDung ? <ChuDich chu={m.noiDung} nguon={m.id && !choGvcn ? { bang: 'ban_giao_mon', id: m.id, cot: 'noi_dung' } : null} />
                      : <span className="chua">{t('Chưa viết')}</span>}
                    {/* P14 DICH: dịch câu ĐÃ LƯU (chưa gõ đổi) — bản dịch dưới ô. */}
                    {viet && m.noiDung && m.id && nay === m.noiDung && <span className="dich"><ChuDich chu={m.noiDung} nguon={{ bang: 'ban_giao_mon', id: m.id, cot: 'noi_dung' }} anGoc /></span>}
                    {hang.nen.khac(kk) ? <XungDotCase ban={hang.nen.khac(kk)!} onDe={() => deMon(em, m)} onLay={() => layMon(em, m)} /> : s0?.tt === 'loi' && <span role="alert" className="loi">{s0.loi}</span>}
                    {m.lamLai && !moi && s0?.tt !== 'xong' && (
                      <span className="lam-lai"><Nhan tone="soon">{t('Cần làm lại')}</Nhan>
                        {viet && <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" onClick={() => void giuMon(em, m)}>{t('Giữ và lưu')}</button>}</span>
                    )}
                  </TruongBg>
                );
              })}
              {em.monBo.map((m) => (
                <TruongBg key={`bo-${m.ma}`} nhan={m.ten} bo>
                  <span className="chua">{t('Đã bỏ khỏi bàn giao')}{boDuoc && <> · <button type="button" className="link-nho" disabled={busy}
                    aria-label={t('Khôi phục môn {mon} vào bàn giao {ten}', { mon: m.ngan, ten: em.ten })} onClick={() => void boMon(em, m, false)}>{t('Khôi phục')}</button></>}</span>
                </TruongBg>
              ))}
              {em.writingCu && <TruongBg nhan={t('Writing · cũ')} ai={<><b>{em.writingCu.nguoiGhi}</b><span>{ngayHan(em.writingCu.ghiLuc)}</span></>}><span title={t('Writing · cũ, trước khi tách W1 / W2')}>{em.writingCu.noiDung}</span></TruongBg>}
            </KhoiBg>}

            <section className="bg-kh" data-o="nx" aria-label={t('Nhận xét')}>
              {docThoi ? <div className="bg-o"><span className="bg-lb"><span>{t('Nhận xét')}</span></span>
                {choGvcn ? <p className="nd chua">{t('Chờ {ai}', { ai: choGvcn })}</p>
                  : nhap.trim() ? <p className="nd"><ChuDich chu={nhap} nguon={{ bang: 'lenh_chuyen_lop', id: em.lenhId, cot: 'nhan_xet_chung' }} /></p> : <p className="nd chua">{t('Chưa viết')}</p>}</div>
              : <div className="bg-o">
                <label className="block min-w-0"><span className="bg-lb"><span>{t('Nhận xét')}</span>{canNx && <><span aria-hidden="true" className="text-bad">*</span><span className="sr-only">{t('(bắt buộc)')}</span></>}
                  {thieu && nhap.trim() && <span className="dem">{nhap.trim().length}/{NHAN_XET_TOI_THIEU}</span>}</span>
                  <textarea id="o-nhan-xet" data-nx className="field w-full" rows={3} aria-required={canNx} aria-invalid={daBam && thieu}
                    value={nhap} placeholder={t('Ví dụ: HV chăm, ngại nói trước lớp. Mẹ theo sát, liên hệ qua Zalo.')}
                    onChange={(e) => { hang.nen.go(`nx|${em.lenhId}`, nxLuuRoi(em)); setNhanXet((m) => ({ ...m, [em.lenhId]: e.target.value })); if (!em.xacNhan) oCua(em).go(e.target.value); }} onBlur={suaPhieu ? () => { if (doiNx) void luuSua(); } : luuNhapNx}
                    onKeyDown={em.xacNhan ? undefined : phimTabBg(() => { luuNhapNx(); sangKe(em); })} />
                </label>
                {daBam && thieu && <span role="alert" className="loi">{t('Cần ít nhất {n} ký tự', { n: NHAN_XET_TOI_THIEU })}</span>}
                {/* P14 DICH: dịch nhận xét ĐÃ LƯU (chưa gõ đổi) — bản dịch hiện dưới ô, không vào ô; ngoài <label> để nút không bấm nhầm vào ô. */}
                {em.nhanXetChung && nhap === em.nhanXetChung && <span className="dich"><ChuDich chu={em.nhanXetChung} nguon={{ bang: 'lenh_chuyen_lop', id: em.lenhId, cot: 'nhan_xet_chung' }} anGoc /></span>}
                {khacNx && <XungDotCase ban={khacNx} onDe={deNx} onLay={layNx} />}
                {(chuaGhi.length > 0 || (suaPhieu && doiNx) || chiHv || nxLuu === 'luu' || nxLuu === 'loi' || (vua?.id === em.lenhId && vua.o === 'nx')) && <div className="bg-hang-nut">
                  {chuaGhi.length > 0 && <button type="button" className="btn btn-ghost min-h-[44px] sm:min-h-0" onClick={() => void chepNx()} disabled={busy}>{t('Dùng cho {n} HV chưa ghi', { n: chuaGhi.length })}</button>}
                  {chiHv && <button type="button" className="btn btn-ghost min-h-[44px] sm:min-h-0" onClick={() => void xacNhan()} disabled={busy}>{t('Chỉ xác nhận HV này')}</button>}
                  {suaPhieu && doiNx && <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" onClick={luuSua} disabled={busy}>{busy ? t('Đang lưu…') : t('Lưu')}</button>}
                  {em.xacNhan ? null : nxLuu === 'luu' ? <span role="status" className="nx-luu text-dim">{t('Đang lưu…')}</span> : khacNx ? null : nxLuu === 'loi' ? <span role="alert" className="nx-luu text-late">{t('Không lưu được — chữ vẫn giữ, thử lại khi rời ô.')}</span>
                    : vua?.id === em.lenhId && vua.o === 'nx' && nhap.trim() === vua.moi && <LuuBg onLui={() => void luiO()} />}
                </div>}
              </div>}
              {(cauCuoi || (suaPhieuCua(em) && !em.xacNhan)) && <p className="bg-cuoi"><span>{cauCuoi}</span>
                {suaPhieuCua(em) && !em.xacNhan && <button type="button" className="btn btn-ghost min-h-[44px] sm:min-h-0" disabled={busy} onClick={() => void boPhieu(em)}>{t('Bỏ bàn giao')}</button>}{suaPhieu && nutMoLai}</p>}
            </section>
            {!choGvcn && <TuyenEm key={em.lenhId} lenhId={em.lenhId} />}
          </>}
          </HangHvBanGiao>
          );
        })}
        </section>
        ); })}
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
  const [mo, setMo] = useState(false);
  const { data } = useApi<Tuyen>(mo ? `/tuyen/chuyen_lop/${lenhId}` : null, [lenhId, mo]);   // Đợt 77c: chỉ tải khi mở
  return <details className="bg-kh bg-tuyen" onToggle={(e) => setMo(e.currentTarget.open)}><summary><MuiChev noi mo={mo} /><b>{t('Tuyến')}</b></summary><KhoiTuyen tuyen={data} anTen /></details>;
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
              {kn.v === null ? O_TRONG : <span className={kn.dat === null ? '' : lopKq(mucDiem(kn.dat, kn.v, d.soVoi?.v))}>{dauDiem(kn.dat) ? `${dauDiem(kn.dat)} ` : ''}{chuDiem(kn.v, pt)}</span>}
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
  const daLuu = useDaLuu(), dtoRef = useRef(dto);
  dtoRef.current = dto;
  /** Câu đã lưu của ô (vừa lưu, hoặc bản phiếu mới nhất). */
  const monDaLuu = (e: PhieuEm, m: string) => { const x = dtoRef.current.ds.find((y) => y.lenhId === e.lenhId)?.mon.find((y) => y.ma === m); return daLuu.nay(k(e, m), x?.noiDung ?? '', x?.ghiLuc) ?? x?.noiDung ?? ''; };
  /* Phiếu tải lại: ô chưa gõ dở nhận câu người khác vừa sửa. */
  useLayoutEffect(() => {
    const bo = dto.ds.flatMap((e) => mons.filter((m) => { const x = oMon(e, m); return nhanChu(oO.get(k(e, m)), daLuu.nay(k(e, m), x?.noiDung ?? '', x?.ghiLuc) ?? x?.noiDung ?? ''); }).map((m) => k(e, m)));
    for (const kk of bo) hang.nen.nhan(kk);
    if (bo.length) { setChu((x) => Object.fromEntries(Object.entries(x).filter(([kk]) => !bo.includes(kk)))); setTt((x) => ({ ...x, ...Object.fromEntries(bo.map((kk) => [kk, { tt: 'idle' as const }])) })); }
  }, [dto]);   // eslint-disable-line react-hooks/exhaustive-deps
  const oCua = (e: PhieuEm, m: string) => {
    let o = oO.get(k(e, m));
    if (!o) {
      o = hang.o(k(e, m), oMon(e, m)?.noiDung ?? '',
        (v) => hang.nen.gui(k(e, m), monDaLuu(e, m), v ?? '', (vuaLuu) => api.put(`/lenh-chuyen/${e.lenhId}/ban-giao-mon`, { mon: m, noiDung: v ?? '', vuaLuu }))
          .then(() => { const x = dtoRef.current.ds.find((y) => y.lenhId === e.lenhId)?.mon.find((y) => y.ma === m); daLuu.dat(k(e, m), v ?? '', x?.noiDung ?? '', x?.ghiLuc); daDoiPhieu(); invalidateGop('/my-work', '/classes'); return null; }, (er: any) => er?.message ?? ''),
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

  /** Đợt 79c: lấy câu người khác vừa ghi. */
  const layMon = (e: PhieuEm, m: string) => {
    const kk = k(e, m), x = hang.nen.khac(kk)?.moTa ?? '', o = oCua(e, m);
    hang.nen.nhan(kk); hang.nen.go(kk, x); o.nhanGoc(x); o.go(x); setChu((y) => ({ ...y, [kk]: x })); setTt((y) => ({ ...y, [kk]: { tt: 'idle' } })); reload();
  };
  /** `giu`: phiếu cần làm lại (OV-3b) — lưu lại đúng chữ cũ cũng là xác nhận lại. */
  const ghi = async (e: PhieuEm, m: string, giu = false) => {
    const v = (chuRef.current[k(e, m)] ?? oMon(e, m)?.noiDung ?? '').trim();
    if (!v) return;
    if (!giu) { void oCua(e, m).luu(); return; }
    try {
      await hang.nen.gui(k(e, m), monDaLuu(e, m), v, (vuaLuu) => api.put(`/lenh-chuyen/${e.lenhId}/ban-giao-mon`, { mon: m, noiDung: v, vuaLuu }));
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
  const tuanKhoi = (d: string) => { const ds = [...new Set(dto.ds.filter((e) => dichCua(e) === d).map((e) => tuanLich(e.tuan, homNay)))]; return ds.length === 1 ? ds[0] : null; };   // N627: cả khối cùng tuần thì ghi ở đầu khối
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
      dau={{ ten: dich(tenBuocTuyen(BUOC_CL.mon(mDs.map((x) => x.ngan).join(' + ')), 'GVBM', true)), duoiTen: nDau ? <span>· {t('{n} HV', { n: nDau })}</span> : null, dong2: [<span key="mon" className="tabular-nums">{t('Chuyển lớp')} · {dto.lop.code}{dsDichMon.length === 1 ? ` → ${dsDichMon[0]}` : ''}{canEm.length > 0 && <> · <b className={`font-semibold ${lopMuc(mucTienDo(daCoDu, canEm.length, dsQuaHan.length > 0)) || 'text-slate-200'}`}>{t('{a}/{b} HV đã ghi', { a: daCoDu, b: canEm.length })}</b></>}</span>] }}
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
              <span role="cell">→ {e.lopDich?.code ?? '–'} · <span className="text-slate-400">{tuanKhoi(dichCua(e)) && `${tuanKhoi(dichCua(e))} · `}{t('{n} HV', { n: new Set(dsKhoi.filter((x) => dichCua(x) === dichCua(e)).map((x) => x.studentId)).size })}</span></span></div>}
            <div role="row" className={`grid gap-x-4 gap-y-2 px-3.5 py-3 text-sm ${cot}`}>
              <span role="cell" className="ten-hv min-w-0 pt-2 font-semibold text-slate-100">{e.ten}
                {theoDich && !tuanKhoi(dichCua(e)) && <span className="block text-xs font-semibold text-slate-500">{tuanLich(e.tuan, homNay)}</span>}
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
                          hang.nen.go(k(e, m), monDaLuu(e, m));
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
                      {hang.nen.khac(k(e, m)) ? <XungDotCase ban={hang.nen.khac(k(e, m))!} onDe={() => { hang.nen.de(k(e, m)); void oCua(e, m).luu(); }} onLay={() => layMon(e, m)} />
                        : s0?.tt === 'loi' ? <span id={`${idO(e.lenhId, m)}-loi`} role="alert" className="mt-0.5 block text-xs font-semibold text-late">{s0.loi}</span>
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
