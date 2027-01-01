import { useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { api, invalidate } from '../../lib/api.ts';
import { useToast } from '../../ui/Toast.tsx';
import { useApi } from '../../lib/useApi.ts';
import { taoGopSua, type TinGop } from '../../lib/luuChac.ts';
import { LichSuThayDoi } from '../../ui/LichSuThayDoi.tsx';
import { KhungPanel, NutTiep } from '../../ui/KhungPanel.tsx';
import { ChipHan } from '../../ui/Nhan.tsx';
import { CanLam, ChuLuu, LOP_DA_LUU, NutChu, NutHoanTac, TrangThaiLuu, TruongDoc, dauViec, type DaLuuPanel, type TtLuu } from '../../ui/KhuonViec.tsx';
import { useNgayHan } from '../../ui/hanNgan.ts';
import { CoHangXong } from '../congViec/KhungViecChung.tsx';
import { gioVnNay } from '../congViec/gioVn.ts';
import { DongDangDoi, LuaChonRadio } from '../congViec/PanelBaoPhTvv.tsx';
import { HOC_TIEP_TRONG, KhoiDung, KhoiHocTiep, KhoiLoTrinhDaLuu, PanelLoTrinhMoi, duongViecHocTiep, loiHocTiep, loiSoMtCua, loiTargetCua, chiChonSauThi, thanHocTiep, tinHocTiep, viecHocTiep, type GiaTriDung, type GiaTriHocTiep, type LopTin, type SeGiaoO } from './PanelLoTrinhMoi.tsx';
import { kemGiao, useHopGiaoViec } from '../../ui/HopGiaoViec.tsx';
import { ErrorState, Skeleton } from '../../ui/ui.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { O_TRONG, CHU_DA_XONG, HUONG_SAU_THI, NHAN_HUONG_SAU_THI, NHAN_SAU_THI, ROUTE_KHAC, chuMon, giuHocTiep, kemGio, tenRoute, tuanLich, type HuongSauThi, type LuaChonSauThi, type ViecSeGiao, type ViecSinh } from '@shared/domain/index.ts';
import { useViecVuaSinh } from '../congViec/khoVuaSinh.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { HopGiaHan } from './HopGiaHan.tsx';
import { NutVeLoTrinhCu } from './NutVeLoTrinhCu.tsx';
import { HanBam } from '../../ui/HanBam.tsx';

/** `GET /cycles/:id/buoc-tiep` (máy chủ `trangThaiBuocTiep`). */
export type TrangThaiBuocTiep = {
  chon: LuaChonSauThi | null; luc: string | null; boi: string | null; coTheChon: boolean;
  /** N295 ⑮ (Đợt 3): không chọn được → người sẽ chọn (TVV của HV, không TVV → Head). */
  nguoiChon?: string | null;
  /** Em đang ở Lưu trữ (N224: chọn / đổi như em đang học — `coTheChon` đã tính). */
  luuTru?: boolean;
  /** P7: gợi ý hướng (Đạt Target → Tạm dừng / Kết thúc học; chưa đạt / Không thi → Lộ trình mới). */
  goiY?: HuongSauThi | null;
  daXong: string; han: string; hen: string | null; henLop: string | null; lopNay: { id: number; code: string } | null; target: string; ngayThi: string | null;
  studentId: number; cycleId: number; ketLuan: string | null; hoanTacDuoc: boolean;
  /** Đợt 36b: đã đổi lớp ngay mà còn Hoàn tác được → mã cho đường `hoan-tac-doi-lop`; null = hết hạn / đã đổi tiếp / không có quyền. */
  daoDoiLop?: string | null;
  /** N558: Lộ trình mới đã chạy, về lại lộ trình này được · mã Hoàn tác của lần vừa về (`NutVeLoTrinhCu`). */
  veCu?: boolean; daoVeCu?: string | null;
  /** OV-13q: hạn đã gia hạn · nút Gia hạn. */
  daGiaHan: boolean; coTheGiaHan: boolean; gio?: string | null;
  /** SUA-LUU-TRU (việc 5): kết quả thi thật đổi sau khi chọn — dòng nhắc nhẹ. */
  kqDaDoi?: boolean;
  /** N50 (12): đã đạt Target → Target gợi ý (+1.0) cho Lộ trình mới; null = giữ Target. */
  targetGoiY?: string | null;
  /** N51: Học tiếp làm được (em đang học chính lộ trình này) — false: lựa chọn tắt kèm lý do. */
  hocTiepDuoc?: boolean;
  /** N126 ⑫: môn đăng ký đang học (null = đủ môn) — ô "Môn học" của Học tiếp. */
  monDangKy?: string[] | null;
  /** PR-06 (B2-05): mã lộ trình — `KhoiHocTiep` / `KhoiDung` như panel Công việc. */
  route?: string | null; routeTen?: string | null;
  /** N254: Số lượng MT của lộ trình — ô Học tiếp điền sẵn (null = mặc định). */
  soMt?: number | null;
  /** Rà PTA #1839: Học tiếp mà lần thi sau đã có dữ liệu — Hoàn tác / Đổi giữ phần đó (nhãn nhóm: "lịch thi", "KQ thi"…). */
  lanSauGiu?: string[];
  /** N251 (chủ SP 16/12): chi tiết đã lưu — hiện dưới lựa chọn sáng; `suaDuoc` → sửa tại chỗ (gửi lại `vao` + ô mới, `sua: true`), không thì chỉ đọc. */
  chiTiet?: {
    vao: Record<string, unknown> | null; suaDuoc: boolean;
    loTrinh?: string | null; target?: string | null; mon?: string[] | null; lop?: string | null; tuan?: string | null; soMt?: number | null; ngay?: string | null; lyDo?: string | null;
  } | null;
};
type Chon = HuongSauThi;
/** `hoi` (N367): lần sửa này có thể giao việc cho người khác → hỏi máy chủ việc sẽ giao; có việc thì hiện hộp trước khi lưu; đóng hộp / lỗi → `huy` trả ô về như cũ. */
type SuaO = (o: string, them: Record<string, unknown>, hoi?: () => Promise<SeGiaoO>, huy?: () => void) => void;

/** N251: "Tạm dừng / Kết thúc học" đã lưu — cùng ô `KhoiDung`; ngày / ô "Có thể quay lại học" lưu ngay, Lý do lưu khi rời ô. */
function KhoiSuaDung({ bt, onSua, tat }: { bt: TrangThaiBuocTiep; onSua: SuaO; tat: boolean }) {
  const ct = bt.chiTiet!;
  const [v, setV] = useState<GiaTriDung>({ ngay: ct.ngay ?? '', lyDo: ct.lyDo ?? '', quayLai: bt.chon === 'tam_dung' });
  const than = (m: GiaTriDung): Record<string, unknown> => ({ chon: m.quayLai ? 'tam_dung' : 'ket_thuc', date: m.ngay || undefined, lyDo: m.lyDo.trim() || undefined });
  const daGui = useRef(than(v));
  const gui = (m: GiaTriDung) => { const moi = than(m), cu = daGui.current; daGui.current = moi; onSua('dung', Object.fromEntries(Object.entries(moi).filter(([k, x]) => x !== cu[k]))); };   // chỉ ô vừa đổi
  const doi = (m: GiaTriDung) => { setV(m); if ((m.ngay !== v.ngay && m.ngay) || m.quayLai !== v.quayLai) gui(m); };
  return <div onBlur={() => { if (v.lyDo.trim() !== (ct.lyDo ?? '')) gui(v); }}><KhoiDung v={v} onChange={doi} loTrinh={tenRoute(bt)} disabled={tat} daLuu /></div>;
}
/** N251: Học tiếp đã lưu — cùng ô `KhoiHocTiep`; lớp / kỹ năng / thi tiếp / Bắt đầu lưu ngay, Target / Số lượng MT lưu khi rời ô.
 *  N254: còn hẹn tuần → ô điền từ lựa chọn đã lưu (lộ trình chưa đổi gì); đã áp → điền từ lộ trình. */
function KhoiSuaHocTiep({ bt, onSua, tat }: { bt: TrangThaiBuocTiep; onSua: SuaO; tat: boolean }) {
  const ct = bt.chiTiet!;
  const vao = ct.vao ?? {};
  const [v, setV] = useState<GiaTriHocTiep>(() => ({
    ...HOC_TIEP_TRONG, thi: typeof vao.thiTiep === 'string' ? vao.thiTiep : '', batDau: bt.hen ?? 'ngay',
    ...(bt.hen ? {
      tg: vao.mucTieu != null ? String(vao.mucTieu) : null, lopKhac: !!vao.lopMoiId, lopMoiId: (vao.lopMoiId as number | undefined) ?? null,
      ...(vao.monDangKy !== undefined ? { mon: vao.monDangKy as string[] | null } : {}), ...(vao.soMt !== undefined ? { soMt: vao.soMt == null ? '' : String(vao.soMt) } : {}),
    } : {}),
  }));
  const [lan, setLan] = useState(0);   // đóng hộp → vẽ lại ô, danh sách lớp không tự mở
  /* Chỉ gửi ô vừa đổi, máy chủ nhận các ô còn lại từ `vao`: ô khác đang sai hay bị từ chối không kéo lần này hỏng theo. Ô bỏ (Giữ lớp, Ngay bây giờ) gửi `undefined`. */
  const than = (m: GiaTriHocTiep): Record<string, unknown> => ({ lopMoiId: undefined, batDau: undefined, ...thanHocTiep({ ...m, ...(loiTargetCua(m.tg) ? { tg: null } : {}), ...(loiSoMtCua(m.soMt) ? { soMt: undefined } : {}) }) });
  const daGui = useRef<Record<string, unknown>>(than(v));
  const gui = (m: GiaTriHocTiep, hoi?: () => Promise<SeGiaoO>, huy?: () => void) => {
    /* Target gõ về đúng số đang có sau một lần gửi: gửi số đó để thay lần trước (kể cả lần bị từ chối). */
    const cu = daGui.current, moi = { ...(m.tg === null && cu.mucTieu !== undefined && bt.target ? { mucTieu: bt.target } : {}), ...than(m) };
    daGui.current = { ...cu, ...moi };
    onSua('hoc_tiep', Object.fromEntries(Object.entries(moi).filter(([k, x]) => k !== 'chon' && JSON.stringify(x) !== JSON.stringify(cu[k]))), hoi, huy && (() => { daGui.current = cu; huy(); }));
  };
  const doi = (m: GiaTriHocTiep) => {
    /* N367: sang lớp khác = giao việc → qua hộp; đóng hộp thì ô về như cũ. Chỉ dời tuần của hẹn: việc đã giao đổi theo, không hỏi lại (N543). */
    if (m.lopKhac && m.lopMoiId && m.lopMoiId !== v.lopMoiId) {
      setV(m);
      gui(m, () => api.get<{ viec?: ViecSeGiao[]; lop?: LopTin[] }>(duongViecHocTiep(bt.cycleId!, m) ?? `/students/${bt.studentId}/hoc-lai/lop-dich?hocTiep=1`).then((r) => ({ viec: r.viec ?? [], tin: tinHocTiep(m, r.lop) })), () => { setV(v); setLan((n) => n + 1); });
      return;
    }
    setV(m);
    if ((m.lopKhac && m.lopMoiId && m.lopMoiId !== v.lopMoiId) || (!m.lopKhac && v.lopKhac && v.lopMoiId) || (m.thi !== v.thi && m.thi) || (m.mon !== v.mon && m.mon?.length !== 0)
      || m.batDau !== v.batDau) gui(m);
  };
  const roiO = (e: { target: EventTarget }) => {
    const o = (e.target as HTMLElement).getAttribute('aria-label');
    if ((o === 'Target' || (o === t('Số lượng MT') && v.soMt !== undefined)) && !loiHocTiep(v, bt).length) gui(v);   // N254: Target / Số MT sai → báo tại ô, không gửi
  };
  return <div onBlur={roiO}><KhoiHocTiep key={lan} bt={bt} v={v} onChange={doi} loTrinh={bt.route ?? null} disabled={tat} daBatDau={bt.hen ? null : ct.tuan ?? null} /></div>;
}

/** Đợt 62h: bản đang vẽ của lựa chọn đã lưu. `tho` = bản `useApi` đã xét; `lan` đổi → dựng lại các ô (bản mới không phải do chính các ô này lưu). */
type BanVe = { tho: TrangThaiBuocTiep; bt: TrangThaiBuocTiep; lan: number };
const khoaVe = (b: TrangThaiBuocTiep) => `${b.chon}|${b.luc}|${b.hen}|${JSON.stringify(b.chiTiet)}|${b.target}|${b.lopNay?.id}|${JSON.stringify(b.monDangKy)}`;
/** Lựa chọn đã lưu + các ô vừa bấm chưa tới máy chủ (`phu`): ô hiện đúng cái người bấm, lần bấm sau tính tiếp từ đó. */
const kemPhu = (b: TrangThaiBuocTiep, phu: Record<string, unknown>): TrangThaiBuocTiep => (!b.chiTiet?.vao || !Object.keys(phu).length ? b : {
  ...b, chiTiet: { ...b.chiTiet, vao: { ...b.chiTiet.vao, ...phu },
    ...('monDangKy' in phu ? { mon: phu.monDangKy as string[] | null } : {}), ...('mucTieu' in phu ? { target: phu.mucTieu == null ? b.chiTiet.target : String(phu.mucTieu) } : {}),
    ...('soMt' in phu ? { soMt: (phu.soMt as number | null | undefined) ?? null } : {}), ...('lyDo' in phu ? { lyDo: (phu.lyDo as string | undefined) ?? null } : {}) },
});

const LAM_MOI = ['/students', '/classes', '/hoc-vien-lop', '/cases', '/lo-trinh', '/my-work', '/cycles', '/tong-quan'];
const lamMoi = () => LAM_MOI.forEach((k) => invalidate(k));
const gio = gioVnNay;

/**
 * SUA-LUU-TRU (chủ SP 07/11): trả kết quả thi thật về bản trước của lần lưu `auditId` — toast Hoàn tác sau lưu (`hoanTac`: đã có người sửa sau → máy chủ 409, không đè)
 * và "Khôi phục bản trước" ở Lịch sử. Xong → toast Hoàn tác chính lần khôi phục. Lỗi ném cho nơi gọi báo.
 */
export function useKhoiPhucThiThat(cycleId: number, sau?: () => void) {
  const toast = useToast();
  const kp = async (auditId: number, hoanTac = false): Promise<void> => {
    const r = await api.post<{ khoiPhucId: number }>(`/cycles/${cycleId}/thi-that/khoi-phuc`, { auditId, hoanTac });
    lamMoi(); sau?.();
    toast.hoanTac(hoanTac ? t('Đã hoàn tác kết quả thi thật') : t('Đã khôi phục bản trước'),
      () => { kp(r.khoiPhucId, true).catch((e: any) => toast.push('error', e?.message ?? t('Không lưu được'))); }, { key: `thi-that-kp:${cycleId}` });
  };
  return kp;
}

/**
 * BƯỚC TIẾP SAU THI (OV-13m, mockup `mockup-ov13-buoc-tiep-2026-10-15.html` §1–3) — panel v3: đầu "Bước tiếp · Hạn …", kết quả thi một dòng "✓ Đã xong · OVR … · Sửa",
 * P7 (N12, mockup V6 `trang-thai-hv.html` k4) + N51: BA nút lớn không chọn sẵn — "Tạm dừng / Kết thúc học" (hộp N11 ngay trong panel, ô "Có thể quay lại học"
 * tắt sẵn) · "Học tiếp" (`KhoiHocTiep` ngay trong panel: chọn là xong, Target / Lớp tuỳ chọn) · "Lộ trình mới" (nội dung panel đổi thành `PanelLoTrinhMoi`, ‹ Bước tiếp). Gia hạn 1 tuần, Lịch sử, Hoàn tác, Huỷ hẹn giữ. Đã chọn → khối trạng thái + Huỷ hẹn / Hoàn tác (Tạm dừng: Quay lại học = Lộ trình mới). GVCN / người
 * không chọn được: chỉ đọc. Dùng ở panel Kết quả thi thật (đổi tại chỗ), ngăn Tổng kết, hồ sơ (`?buoc-tiep=`), Công việc.
 */
/** `key`: đổi lộ trình = panel mới; lần gửi đang chờ của lộ trình cũ vẫn gửi xong vào đúng lộ trình đó. */
export function PanelBuocTiep(x: Parameters<typeof PanelMotLoTrinh>[0]) { return <PanelMotLoTrinh key={x.cycleId} {...x} />; }
function PanelMotLoTrinh({ cycleId, hocVien, lop, quayLai, chonSan, onSuaKetQua, onClose, onDone, onTiep }: {
  cycleId: number; hocVien: { id: number; ten: string } | null; lop?: string | null;
  quayLai?: { nhan: string; onClick: () => void };
  /** Mở sẵn một lựa chọn — "Quay lại học" của em Tạm dừng sau thi mở sẵn Lộ trình mới. */
  chonSan?: Chon;
  /** "Sửa" ở dòng kết quả thi — về form Kết quả thi thật (nơi gọi). */
  onSuaKetQua?: () => void;
  onClose: () => void; onDone?: () => void; onTiep?: (() => void) | null;
}) {
  const { homNay } = useNgayNghiepVu();
  const { data: btTai, error, reload } = useApi<TrangThaiBuocTiep>(`/cycles/${cycleId}/buoc-tiep`, [cycleId]);
  const [chon, setChon] = useState<Chon | null>(chonSan ?? null);
  const [dung, setDung] = useState<GiaTriDung>({ ngay: '', lyDo: '', quayLai: false });
  const [hocTiep, setHocTiep] = useState<GiaTriHocTiep>(HOC_TIEP_TRONG);
  const [bamHt, setBamHt] = useState(false);
  const [tt, setTt] = useState<'dang' | 'loi' | null>(null);
  const [loi, setLoi] = useState<string | null>(null);
  const [daLuu, setDaLuu] = useState<{ x: DaLuuPanel; luc: string } | null>(null);
  const [giaHan, setGiaHan] = useState(false);
  const hop = useHopGiaoViec(), moVuaSinh = useViecVuaSinh();
  const viecHen = useRef<ViecSeGiao[]>([]);   // việc sẽ giao của Học tiếp hẹn sang lớp khác, đã hỏi lúc bấm Lưu
  const [lichSu, setLichSu] = useState(false);   // OV-15g: Lịch sử thay nội dung panel, ← Bước tiếp
  const ngayHan = useNgayHan();
  const [luuO, setLuuO] = useState<{ o: string; tt: TtLuu; loi?: string | null; luc?: string; hoanTac?: () => Promise<void> } | null>(null);
  const coHangXong = useContext(CoHangXong);
  const khoiPhuc = useKhoiPhucThiThat(cycleId, () => { reload(); onDone?.(); });
  /* Đợt 62h (ý 4): các ô của lựa chọn đã lưu gửi lần lượt, bấm tiếp lúc đang lưu vẫn nhận (`taoGopSua`). Bản tải lại về giữa chừng không đè lên ô vừa bấm. */
  type KqSua = TrangThaiBuocTiep & { dao?: number; /** Gửi đúng cái máy chủ đang có: không có gì để lùi. */ nhuCu?: boolean };
  const oSua = useRef(''), toast = useToast();
  const conMo = useRef(true);
  useEffect(() => { conMo.current = true; return () => { conMo.current = false; }; }, []);
  const [khoaO, setKhoaO] = useState(false);   // hộp giao việc / đang Hoàn tác: không nhận bấm
  const ve = useRef<BanVe | null>(null), taiCuoi = useRef(btTai);
  taiCuoi.current = btTai;
  const goiSua = useRef<{ gui: (phu: Record<string, unknown>) => Promise<KqSua>; bao: (x: TinGop<KqSua>) => void }>(null!);
  const [hang] = useState(() => taoGopSua<KqSua>((phu) => goiSua.current.gui(phu), (x) => goiSua.current.bao(x)));
  if (btTai && btTai !== ve.current?.tho && !hang.dangGui()) {
    const cu = ve.current, moi = btTai, cungVe = !!cu && cu.bt.cycleId === moi.cycleId && khoaVe(cu.bt) === khoaVe(moi);
    /* Còn ô lưu lỗi mà vẫn là lựa chọn đó: giữ ô, chỉ thay nền; lựa chọn đã khác thì theo bản mới. */
    const giuO = !!cu && cu.bt.cycleId === moi.cycleId && cu.bt.chon === moi.chon && Object.keys(hang.phu()).length > 0;
    if (!cungVe && !giuO) hang.tra(null);
    ve.current = { tho: moi, bt: moi, lan: (cu?.lan ?? 0) + (cungVe || giuO ? 0 : 1) };
  }
  const bt = btTai && ve.current ? ve.current.bt : null;

  const tieuDe = t('Bước tiếp');
  const em = hocVien ?? (bt ? { id: bt.studentId, ten: '' } : null);
  const dau = dauViec({
    han: bt && !bt.chon && bt.coTheChon ? <ChipHan loai="sau-thi" han={bt.han} gio={bt.gio} /> : null,
    em: em?.ten ? em : null, lop: lop ?? bt?.lopNay?.code ?? null,   // N251: không "· Đã xong" ở đầu — trạng thái chỉ MỘT dòng (lựa chọn sáng + dòng ngày · người)
  });
  if (lichSu) {
    return <LichSuThayDoi loai="thi-that" id={cycleId} dong2={[em?.ten || null, lop ?? bt?.lopNay?.code ?? null]} quayLai={{ nhan: tieuDe, onClick: () => setLichSu(false) }} onClose={onClose} khoiPhuc={khoiPhuc} />;
  }
  if (error) return <KhungPanel hd="sau-thi" tieuDe={tieuDe} dau={dau} quayLai={quayLai} onDong={onClose}><ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} /></KhungPanel>;
  if (!bt) return <KhungPanel hd="sau-thi" tieuDe={tieuDe} dau={dau} quayLai={quayLai} onDong={onClose}><div className="pt-3"><Skeleton rows={4} /></div></KhungPanel>;

  const hn = homNay ?? '';
  const gui = async (fn: () => Promise<unknown>, x: DaLuuPanel, /** Lưu từ hộp báo giao việc: lỗi hiện ở hộp. */ tuHop = false, so = 0) => {
    setTt('dang'); setLoi(null);
    try {
      const r = await fn() as { thongBao?: string | null; viecSinh?: ViecSinh[]; khongDoi?: boolean } | undefined;
      /* P7: câu phụ theo trạng thái thật máy chủ trả (không tự nói "đã vào Lưu trữ"). */
      const phu = r?.thongBao ? dich(r.thongBao) : x.phu;
      lamMoi(); setTt(null); setDaLuu({ x: { ...x, phu, ...(r?.khongDoi ? { hoanTac: undefined } : {}) }, luc: gio() });   // người khác vừa chọn đúng bước này: không phải lần lưu của mình để gỡ
      setChon(null); reload(); onDone?.();
      moVuaSinh(r?.viecSinh, { chu: x.chu, so, hoan: x.hoanTac, tai: true, dong: onClose });
    } catch (e: any) {
      if (tuHop) { setTt(null); throw e; }
      setTt('loi'); setLoi(e?.message ?? null);
    }
  };
  /* SUA-LUU-TRU (việc 3): đang chọn lại (đã có lựa chọn) — chữ "Đã đổi sang …"; Hoàn tác (máy chủ) về đúng lựa chọn cũ. */
  const daChonTruoc = !!bt.chon;
  const daLuuK: Chon | null = !bt.chon ? null : bt.chon === 'tam_dung' || bt.chon === 'ket_thuc' ? 'dung' : bt.chon === 'hoc_tiep' ? 'hoc_tiep' : 'lo_trinh_moi';   // như PanelSauThi: `hoc_lai` cũ = Lộ trình mới
  const boChon = () => api.del(`/cycles/${cycleId}/buoc-tiep`).then(() => { lamMoi(); reload(); onDone?.(); });
  /* "Tạm dừng / Kết thúc học": ô bật → `tam_dung`, tắt → `ket_thuc` (máy chủ ghi như cũ), ngày + lý do của hộp. */
  const luuDung = () => {
    const chonMay: LuaChonSauThi = dung.quayLai ? 'tam_dung' : 'ket_thuc';
    void gui(() => api.post(`/cycles/${cycleId}/buoc-tiep`, { chon: chonMay, date: dung.ngay || undefined, lyDo: dung.lyDo.trim() || undefined }),
      { chu: daChonTruoc ? t('Đã đổi sang {chon}', { chon: NHAN_SAU_THI[chonMay] }) : t('Đã chọn {chon}', { chon: NHAN_SAU_THI[chonMay] }), hoanTac: boChon });
  };
  /* N51: Học tiếp — thân POST từ hai ô tuỳ chọn. R2 C6: lớp khác (đã chuyển ngay) → máy chủ trả `dao`, Hoàn tác = em về lớp cũ, lựa chọn về chờ chọn. */
  const luuHocTiep = async (giao?: boolean): Promise<void> => {
    setBamHt(true);
    if (tt === 'dang' || loiHocTiep(hocTiep, bt).length) return;
    const duong = hocTiep.lopKhac ? duongViecHocTiep(cycleId, hocTiep) : null;
    let viec = viecHocTiep(hocTiep);
    if (duong && giao === undefined) {
      setTt('dang'); setLoi(null);
      try { viec = viecHen.current = (await api.get<{ viec: ViecSeGiao[] }>(duong)).viec; setTt(null); } catch (e: any) { setTt('loi'); setLoi(e?.message ?? null); return; }
    } else if (duong) viec = viecHen.current;
    if (viec.length && giao === undefined) {
      hop.mo({ tieuDe: t('Học tiếp và giao {n} việc', { n: viec.length }), viec, tin: tinHocTiep(hocTiep), chi: t('Chỉ lưu'), chinh: t('Lưu và giao việc'), luu: async (g) => { await luuHocTiep(g); } });
      return;
    }
    /* N254: hẹn tuần = HV chưa đổi gì → Hoàn tác = Huỷ hẹn. */
    const hen = hocTiep.batDau !== 'ngay' ? hocTiep.batDau : null;
    const doiLop = hocTiep.lopKhac && !!hocTiep.lopMoiId && !hen;
    let dao: number | undefined;
    const hoanTacDoiLop = () => (dao ? api.post(`/cycles/${cycleId}/buoc-tiep/hoan-tac-doi-lop`, { dao }).then(() => { lamMoi(); reload(); onDone?.(); }) : boChon());
    return gui(async () => { const r = await api.post<{ dao?: number }>(`/cycles/${cycleId}/buoc-tiep`, { ...thanHocTiep(hocTiep), ...(giao === false ? { taoViec: false } : {}) }); dao = r?.dao; return r; },
      { chu: kemGiao(hen ? t('Đã hẹn {lt}', { lt: `${NHAN_SAU_THI.hoc_tiep} · ${tuanLich(hen, hn)}` }) : daChonTruoc ? t('Đã đổi sang {chon}', { chon: NHAN_SAU_THI.hoc_tiep }) : t('Đã chọn {chon}', { chon: NHAN_SAU_THI.hoc_tiep }), giao ? viec.length : 0),
        hoanTac: doiLop ? hoanTacDoiLop : boChon }, giao !== undefined, giao ? viec.length : 0);
  };
  /* N251 (chủ SP 16/12): sửa một ô của lựa chọn đã lưu = gửi lại lựa chọn + ô mới (máy chủ gỡ cũ, áp mới một giao dịch; `sua` → không đi thẳng). Hoàn tác = về đúng lựa chọn trước
     (đổi lớp ngay: bản chụp `dao`). "✓ Đã lưu · Hoàn tác" ngay dưới ô vừa sửa. */
  const xongSua = () => { lamMoi(); reload(); onDone?.(); };
  /** Phản hồi của máy chủ là bản mới nhất: vẽ luôn, không chờ tải lại. `dungLai` (Hoàn tác, vừa đổi lớp): các ô điền lại từ bản đó. */
  const nhanBan = (r: KqSua | null, dungLai: boolean) => { if (r && 'chon' in r && ve.current) ve.current = { tho: taiCuoi.current ?? ve.current.tho, bt: r, lan: ve.current.lan + (dungLai ? 1 : 0) }; };
  goiSua.current = {
    /* Hộp trả lời cho lần đổi này thay lựa chọn "Chỉ lưu" cũ trong `vao`. Học tiếp đã áp: Target / kỹ năng / Số MT có thể đã sửa ở hồ sơ, gửi số đang hiện. */
    gui: (phu) => { const b = ve.current!.bt; return api.post<KqSua>(`/cycles/${cycleId}/buoc-tiep`, { ...b.chiTiet?.vao, ...giuHocTiep(b), ...phu, sua: true }); },
    bao: (x) => {
      if (x.tt === 'dang') return setLuuO({ o: oSua.current, tt: 'dang' });
      /* Mỗi lần lưu được đều làm mới các màn: lần sau có lỗi thì lần này vẫn đã vào máy chủ. */
      if (x.tt === 'luu') { if (x.r && !x.r.dao && JSON.stringify(x.r.chiTiet?.vao) === JSON.stringify(ve.current?.bt.chiTiet?.vao)) x.r.nhuCu = true; nhanBan(x.r, x.r?.lopNay?.id !== ve.current?.bt.lopNay?.id); return xongSua(); }
      if (x.tt === 'da') { const ds = x.ds.filter((r) => !r?.nhuCu); return setLuuO(x.ds.length ? { o: x.o!.split('.')[0], tt: 'da', luc: gio(), ...(ds.length ? { hoanTac: () => luiHet(ds) } : {}) } : null); }
      if (!conMo.current) toast.push('error', t('{ten} · Bước tiếp chưa lưu: {loi}', { ten: em?.ten || (lop ?? ''), loi: (x.loi as Error)?.message ?? '' }));   // panel đã đóng: báo chung
      if (x.tt === 'loi') setLuuO({ o: oSua.current, tt: 'loi', loi: (x.loi as Error)?.message ?? null });
    },
  };
  /** Hoàn tác về trước cả loạt bấm liền nhau: lùi từng lần lưu, mới nhất trước; vướng giữa chừng thì bấm lại lùi tiếp phần còn. */
  const luiHet = async (ds: KqSua[]) => {
    setKhoaO(true);
    try {
      while (ds.length) {
        const dao = ds.at(-1)?.dao;
        nhanBan(await (dao ? api.post<KqSua>(`/cycles/${cycleId}/buoc-tiep/hoan-tac-doi-lop`, { dao }) : api.del<KqSua>(`/cycles/${cycleId}/buoc-tiep?sua=1`)), true);
        ds.pop();
      }
    } finally { xongSua(); setKhoaO(false); }
  };
  /** Học tiếp, Dừng: mỗi ô một mục (`hoc_tiep.mucTieu`), để ô bị từ chối không kéo ô khác. Lần đổi có hộp giao việc thì đi cùng nhau. */
  const guiO = (o: string, them: Record<string, unknown>, chung = false) => {
    if (chung || !(o === 'hoc_tiep' || o === 'dung')) return hang.sua(o, them);
    return Promise.all(Object.entries(them).map(([k, x]) => hang.sua(`${o}.${k}`, { [k]: x }))).then(() => {});
  };
  const suaO: SuaO = (o, them, hoi, huy) => {
    if (!bt.chiTiet?.vao || !Object.keys(them).length) return;
    const oTruoc = oSua.current;
    oSua.current = o; setDaLuu(null);
    if (!hoi) { void guiO(o, them).catch(() => { /* báo tại ô (`taoGopSua`) */ }); return; }
    setKhoaO(true); setLuuO({ o, tt: 'dang' });
    (async () => {
      await hang.xong();
      const { viec, tin } = await hoi();
      if (!viec.length) return void await guiO(o, them, true).catch(() => { /* báo tại ô */ });
      const truoc = hang.chup();
      setLuuO(null);
      hop.mo({ tieuDe: daLuuK === 'hoc_tiep' ? t('Học tiếp và giao {n} việc', { n: viec.length }) : t('Lộ trình mới và giao {n} việc', { n: viec.length }), viec, tin, chi: t('Chỉ lưu'), chinh: t('Lưu và giao việc'),
        luu: (giao) => guiO(o, { ...them, taoViec: giao ? undefined : false }, true),
        /* Ô trước đó còn lưu lỗi: đóng hộp thì vẫn báo ở ô đó. */
        huy: () => { hang.tra(truoc); oSua.current = oTruoc; setLuuO(truoc.cho.length ? { o: oTruoc, tt: 'loi' } : null); huy?.(); } });
    })().catch((e: any) => { huy?.(); setLuuO({ o, tt: 'loi', loi: e?.message ?? null }); }).finally(() => setKhoaO(false));
  };
  const TEN_O: Record<string, string> = { mucTieu: 'Target', monDangKy: t('Môn học'), soMt: t('Số lượng MT'), lopMoiId: t('Lớp'), batDau: t('Bắt đầu'), thiTiep: t('Thi tiếp'), date: t('Từ ngày'), lyDo: t('Lý do') };
  const nutThuLai = (o?: string) => <button type="button" className="link min-h-[44px] appearance-none border-0 bg-transparent p-0 font-semibold sm:min-h-0" onClick={() => void hang.thuLai(o).catch(() => { /* báo tại ô */ })}>{t('Thử lại')}</button>;
  const LOP_DONG_O = 'm-0 flex flex-wrap items-center gap-2 text-[13px]';
  const dongO = (o: string) => <>
    {hang.hong().filter(([k]) => k.split('.')[0] === o).map(([k, x]) => {
      const ten = TEN_O[k.split('.')[1]], loiO = (x.loi as Error)?.message ?? '';
      return <p key={k} className={LOP_DONG_O}><ChuLuu tt="loi" loi={ten && !loiO.startsWith(ten) ? `${ten}: ${loiO}` : loiO} />{nutThuLai(k)}</p>;
    })}
    {luuO?.o === o && <p className={LOP_DONG_O}><ChuLuu tt={luuO.tt} loi={luuO.loi} luc={luuO.luc} />{luuO.tt === 'da' && <NutHoanTac hoanTac={luuO.hoanTac} onHoanTac={() => setLuuO(null)} />}
      {luuO.tt === 'loi' && hang.coCho() && nutThuLai()}</p>}
  </>;
  const ct = bt.chiTiet ?? null;
  const suaTaiCho = !!ct?.suaDuoc && bt.coTheChon;
  const tatSua = khoaO || tt === 'dang';   // Đợt 62h: đang lưu ô khác vẫn bấm, gõ được
  const btO = kemPhu(bt, hang.phu());
  const chiTietDoc: [string, ReactNode][] = !ct ? [] : daLuuK === 'dung'
    ? [[t('Từ ngày'), ct.ngay ? ngayHan(ct.ngay) : null], [t('Lý do'), ct.lyDo], [t('Có thể quay lại học'), bt.chon === 'tam_dung' ? t('Có') : t('Không')]]
    : daLuuK === 'hoc_tiep'
      /* N254: còn hẹn → Target / lớp sẽ áp (lựa chọn đã lưu); Bắt đầu = tuần hẹn / tuần đã áp; Số lượng MT của lộ trình. */
      ? [['Target', (bt.hen && ct.vao?.mucTieu != null ? String(ct.vao.mucTieu) : bt.target) || null], [t('Số lượng MT'), bt.route === ROUTE_KHAC ? null : ct.soMt ?? null],
        [t('Bắt đầu'), ct.tuan ? tuanLich(ct.tuan, hn) : t('Ngay bây giờ')], [t('Lớp'), (bt.hen ? bt.henLop : bt.lopNay?.code) ?? null], [t('Môn học'), dich(chuMon(bt.monDangKy ?? null))]]
      : [[t('Lộ trình'), ct.loTrinh], ['Target', ct.target], [t('Môn học'), dich(chuMon(ct.mon ?? null))], [t('Lớp'), ct.lop], [t('Bắt đầu'), ct.tuan ? tuanLich(ct.tuan, hn) : null],
        [t('Số lượng MT'), ct.vao?.route === ROUTE_KHAC ? null : ct.soMt ?? null]];
  const khoiChiTiet = !ct || ((chon === 'dung' || chon === 'hoc_tiep') && chon !== daLuuK) ? null : suaTaiCho ? (
    <div key={ve.current!.lan} className="mt-3 flex flex-col gap-1.5">
      {daLuuK === 'dung' && <><KhoiSuaDung bt={btO} onSua={suaO} tat={tatSua} />{dongO('dung')}</>}
      {daLuuK === 'hoc_tiep' && <><KhoiSuaHocTiep bt={btO} onSua={suaO} tat={tatSua} />{dongO('hoc_tiep')}</>}
      {daLuuK === 'lo_trinh_moi' && <KhoiLoTrinhDaLuu bt={btO} onSua={suaO} dong={dongO} tat={tatSua} />}
    </div>
  ) : <div className="mt-3"><TruongDoc dong={chiTietDoc} /></div>;
  const viecTiep = onTiep ? <NutTiep onClick={onTiep} /> : undefined;

  const dongKetQua = (
    <div className="m-0 flex flex-wrap items-center gap-x-2 gap-y-1 pt-3 text-[14px]">
      {/* N251: kết quả thi — bỏ "✓ Đã xong" (trạng thái việc đã ở dòng riêng), ngày dd/mm/yy (K7). */}
      <span className="font-semibold text-slate-100">{dich(bt.daXong).split(' · ').filter((x, i) => i || x !== CHU_DA_XONG).join(' · ')}</span>
      {bt.ngayThi && <span className="text-slate-400">· {t('thi {ngay}', { ngay: ngayHan(bt.ngayThi) })}</span>}
      {/* OV-13q + chủ SP 26/11: bấm ngày hạn → hộp gia hạn nhỏ đè panel này (không đóng panel); không còn nút "Gia hạn". */}
      {!bt.chon && bt.coTheGiaHan && bt.han && <HanBam ten={kemGio(ngayHan(bt.han), bt.gio)} onClick={() => setGiaHan(true)} className="text-slate-400">{t('hạn {ngay}', { ngay: kemGio(ngayHan(bt.han), bt.gio) })}</HanBam>}
      <span className="flex-1" />
      {onSuaKetQua && bt.chon !== 'hoc_tiep' && <button type="button" className="link min-h-[44px] appearance-none border-0 bg-transparent p-0 font-semibold sm:min-h-0" onClick={onSuaKetQua}>{t('Sửa')}</button>}
      <button type="button" className="link min-h-[44px] appearance-none border-0 bg-transparent p-0 sm:min-h-0" onClick={() => setLichSu(true)}>{t('Lịch sử')}</button>
      {giaHan && <HopGiaHan x={{ cycleId, han: bt.han, gio: bt.gio, daGiaHan: bt.daGiaHan }} hocVien={em?.ten || null} lop={lop ?? bt.lopNay?.code ?? null}
        onClose={() => setGiaHan(false)} onDone={() => { reload(); onDone?.(); }} />}
    </div>
  );

  /* N251 (chủ SP duyệt 16/12, như panel Thi thật): LUÔN ba lựa chọn — cái đã lưu sáng lên; bấm cái khác mở phần của nó ngay dưới (Lộ trình mới: form riêng),
     lưu = đổi luôn (máy chủ gỡ lựa chọn cũ + áp mới, một giao dịch), chân "✓ Đã đổi · Hoàn tác". Không nút "Đổi", không màn "Đã lưu" thay nội dung. */
  if (chon === 'lo_trinh_moi' && chon !== daLuuK && bt.coTheChon) {
    return (
      <PanelLoTrinhMoi bt={bt} hocVien={em?.ten ? em : null} lop={lop} dau={dau} onClose={onClose}
        quayLai={{ nhan: tieuDe, onClick: () => setChon(null), cung: true }}   // N251 ③: bước của chính việc — giữ khung chung
        onSaved={(x, so, ds) => {
          const moi = { ...x, chu: daChonTruoc ? t('Đã đổi sang {chon}', { chon: NHAN_SAU_THI.lo_trinh_moi }) : x.chu, hoanTac: x.hoanTac && !x.khongDoi ? () => (x.hoanTac as () => Promise<void>)().then(() => { lamMoi(); reload(); onDone?.(); }) : undefined };
          lamMoi(); setDaLuu({ x: moi, luc: gio() }); setChon(null); reload(); onDone?.();
          moVuaSinh(ds, { chu: moi.chu, so, hoan: moi.hoanTac, tai: true, dong: onClose });
        }} />
    );
  }
  const moChon = (chon === 'dung' || chon === 'hoc_tiep') && chon !== daLuuK;
  const nut = chon === 'dung'
    ? <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" onClick={luuDung} disabled={tt === 'dang'}>{dung.quayLai ? NHAN_SAU_THI.tam_dung : NHAN_SAU_THI.ket_thuc}</button>
    : chon === 'hoc_tiep'
      ? <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" onClick={() => void luuHocTiep()} disabled={tt === 'dang' || bt.hocTiepDuoc === false}>
        {t('Lưu')}</button>
      : undefined;
  const luuChon = chon === 'hoc_tiep' ? () => void luuHocTiep() : luuDung;
  /* Đợt 36b: mở lại panel sau khi đổi lớp → đường đảo của máy chủ; hết hạn giữa chừng thì hiện lý do và tải lại (nút tự ẩn). */
  const boChonCu = () => {
    setTt('dang'); setLoi(null); setDaLuu(null);
    (bt.daoDoiLop ? api.post(`/cycles/${cycleId}/buoc-tiep/hoan-tac-doi-lop`, { dao: bt.daoDoiLop }).then(xongSua) : boChon())
      .then(() => setTt(null), (e: any) => { setTt('loi'); setLoi(e?.message ?? null); if (bt.daoDoiLop) reload(); });
  };
  const nutVeCu = <NutVeLoTrinhCu b={bt} ten={em?.ten || (lop ?? '')} className="btn min-h-[44px] sm:min-h-0" onXong={xongSua} />;
  const hienHoanTac = !bt.veCu && (bt.hoanTacDuoc || !!bt.daoDoiLop) && !daLuu && luuO?.tt !== 'da';
  /* N254 (K5): Huỷ hẹn có Hoàn tác — gửi lại đúng lựa chọn đã lưu (hẹn = chưa đổi gì nên đặt lại là đủ). */
  const vaoHen = bt.hen ? bt.chiTiet?.vao : null;
  const boChonBam = () => vaoHen ? void gui(() => api.del(`/cycles/${cycleId}/buoc-tiep`),
    { chu: t('Đã huỷ hẹn'), hoanTac: () => api.post(`/cycles/${cycleId}/buoc-tiep`, vaoHen).then(() => { lamMoi(); reload(); onDone?.(); }) }) : boChonCu();
  /* Một dòng trạng thái: hẹn bắt đầu (lớp mới) · hoặc ngày + người chọn — bỏ khi khung đã có hàng "Hoàn thành" (mở từ Đã hoàn thành). */
  const dongChon = bt.hen ? t('Hẹn bắt đầu {tuan} · {lop}', { tuan: tuanLich(bt.hen, hn), lop: bt.henLop ?? O_TRONG })
    : bt.chon && !coHangXong ? [bt.luc ? ngayHan(bt.luc) : null, bt.boi].filter(Boolean).join(' · ') || null : null;
  const chan = daLuu && !moChon ? {
    trai: <span role="status" className="flex flex-wrap items-center gap-2"><span className={`font-semibold ${LOP_DA_LUU}`}>✓ {daLuu.x.chu} <span className="tabular-nums">{daLuu.luc}</span></span>
      {/* N254: key — lần lưu mới (Đã hẹn → Đã huỷ hẹn) là nút mới, 10 giây đếm lại (không mang trạng thái hết giờ của lần trước). */}
      <NutHoanTac key={daLuu.luc + daLuu.x.chu} hoanTac={daLuu.x.hoanTac} onHoanTac={() => { setDaLuu(null); reload(); }} /></span>, chinh: viecTiep,
  /* N254 (PTA 16/12): nút Lưu dính chân panel ở mọi cỡ màn (chân v3 đặt nút trong thân ≥ 640 px → phải cuộn mới thấy). */
  } : moChon ? { daSua: true, chiChon: chiChonSauThi(chon, hocTiep, dung), chinh: nut, trai: <TrangThaiLuu tt={tt ?? 'nhap'} loi={loi} onThuLai={luuChon} /> }
    : { v3: true, dongTren: tt ? <TrangThaiLuu tt={tt} loi={loi} /> : undefined };
  return (
    <KhungPanel hd="sau-thi" tieuDe={tieuDe} dau={dau} quayLai={quayLai} onDong={onClose} chan={chan}>
      {hop.hop}
      {dongKetQua}
      <div className="pt-3">
        <CanLam>
          <LuaChonRadio doan deu ten={`bt-doi-${cycleId}`} nhan={tieuDe} value={chon ?? daLuuK} disabled={!bt.coTheChon || tt === 'dang'}
            muc={HUONG_SAU_THI.map((k) => [k, k === 'dung' ? t('Kết thúc') : NHAN_HUONG_SAU_THI[k]] as const)}
            onChange={(k) => { setChon(k === daLuuK ? null : k); setTt(null); setLoi(null); }} />
          {/* N251: lựa chọn đã lưu là Tạm dừng → nói rõ (nhóm nút chỉ có "Kết thúc"); dòng ngày · người chọn / hẹn — MỘT dòng. */}
          {(bt.chon === 'tam_dung' || dongChon) && (
            <p className="m-0 mt-1.5 flex flex-wrap items-center gap-x-2 text-[13px] text-slate-400">
              {bt.chon === 'tam_dung' && <span className="font-semibold text-slate-200">{NHAN_SAU_THI.tam_dung}</span>}
              {dongChon && <span className="tabular-nums">{bt.chon === 'tam_dung' ? '· ' : ''}{dongChon}</span>}
            </p>
          )}
          {!moChon && bt.goiY && !bt.chon && <p className="m-0 mt-1.5 text-[13px] text-slate-400">{t('gợi ý')}: {bt.goiY === 'dung' ? t('Kết thúc') : NHAN_HUONG_SAU_THI[bt.goiY]}</p>}
          {moChon && bt.chon && <div className="mt-1.5"><DongDangDoi tu={NHAN_SAU_THI[bt.chon]} onGiu={() => { setChon(null); setTt(null); setLoi(null); }} /></div>}
          {/* SUA-LUU-TRU (việc 5): kết quả thi thật đổi sau khi chọn — nhắc nhẹ, không chặn. */}
          {bt.chon && bt.kqDaDoi && <p className="m-0 mt-2 text-sm text-soon">{t('Kết quả đã đổi — xem lại bước tiếp?')}</p>}
          {bt.chon === 'hoc_tiep' && !!bt.lanSauGiu?.length && <p className="m-0 mt-2 text-sm text-slate-400">{t('Đã có dữ liệu lần thi sau ({ds}) — Hoàn tác / Đổi giữ nguyên phần này.', { ds: bt.lanSauGiu.map((x) => dich(x)).join(', ') })}</p>}
          {/* N224 (chủ SP 15/12): Lưu trữ không khoá Bước tiếp — chỉ người không chọn được (vai) thấy lý do. */}
          {!bt.coTheChon && <p className="m-0 mt-2 text-[13px] text-slate-400">{t('Chỉ xem')}</p>}   {/* N254 (K6): chỉ xem — một nhãn, không câu kể vai */}
          {!moChon && !bt.chon && !!bt.daoVeCu && <div className="mt-3">{nutVeCu}</div>}
          {khoiChiTiet}
          {moChon && chon === 'dung' && <div className="mt-3"><KhoiDung v={dung} onChange={setDung} loTrinh={tenRoute(bt)} disabled={tt === 'dang'} /></div>}
          {moChon && chon === 'hoc_tiep' && <div className="mt-3"><KhoiHocTiep bt={bt} v={hocTiep} onChange={setHocTiep} loTrinh={bt.route ?? null} bamLuu={bamHt} disabled={tt === 'dang'} /></div>}
          {!moChon && bt.chon && bt.coTheChon && (bt.chon === 'tam_dung' || bt.hen || hienHoanTac || bt.veCu) && (
            <div className="mt-3 flex flex-wrap items-center gap-2 [&>.btn-ghost:first-child]:-ml-[calc(0.85rem+1px)]">
              {bt.chon === 'tam_dung' && <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-0" onClick={() => setChon('lo_trinh_moi')}>{t('Quay lại học')}</button>}
              {(bt.hen || hienHoanTac) && <NutChu onClick={boChonBam} disabled={tt === 'dang'}>{bt.hen ? t('Huỷ hẹn') : t('Hoàn tác')}</NutChu>}
              {bt.veCu && nutVeCu}
            </div>
          )}
        </CanLam>
      </div>
    </KhungPanel>
  );
}
