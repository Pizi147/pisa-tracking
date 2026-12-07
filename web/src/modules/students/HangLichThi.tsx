import { NutKhongThi } from './NutKhongThi.tsx';
import { NhanSauThi } from './HopGiaHan.tsx';
import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useApi } from '../../lib/useApi.ts';
import { ONgay } from '../../ui/ONgay.tsx';
import { TargetText } from '../../ui/ui.tsx';
import { ChipSos } from '../../ui/ChipSos.tsx';
import { DsLichSu, LichSuGap, lucNgan } from '../../ui/LichSuThayDoi.tsx';
import { fmtBand, skillShort } from '../../lib/format.ts';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import {
  GIAI_THICH_KCK, KCK,
  NHAN_SAU_THI, boLichTuONgay, datKv, laThangIso, nhanThang, nhanThangDuKien, shortDate, tenMonNgan, tuanLich, thaoTacLichThi,
  type BuocLichThi, type ExamPlan, type KetLuanLichThi, type KetQuaVao, type LichThi, type NguCanhDs, type ThaoTacLichThi, type TrangThaiSauThi,
} from '@shared/domain/index.ts';
import { t } from '@shared/i18n/index.ts';

/**
 * GD-13b (mockup v21 ⑥ K4 · K5 · K8b, lời 35 / 37 / 38 / 40 / 42) — các ô của MỘT hàng em ở Học viên & Lớp › Lịch thi, dùng chung cho bảng (≥ 640 px) và thẻ 375.
 * Tab là THÔNG TIN: không cột việc, không "Đặt lịch ▾". Ô lịch thi MỘT dòng; người có quyền BẤM THẲNG giá trị để sửa (hộp dưới hàng / panel Sau thi có sẵn).
 * Phần mở dưới hàng đổi theo TRẠNG THÁI THI (lời 40): chưa thi → MT gần nhất · Hỗ trợ · Test sắp tới; chờ KQ → Kỳ thi · KQ "Chưa có"; có KQ → KQ so Target · Kỳ thi.
 * Mở hàng KHÔNG gọi request; chỉ mở "Lịch sử · n" khi có hơn 3 dòng mới đọc đủ (một lần).
 */

/** Một hàng của `GET /hoc-vien-lop/lich-thi` (server/src/classes/lichThi.ts → HangLichThi). */
export type Luu = { ketLuan: KetLuanLichThi | null; thang: string | null; ghiChu: string | null; ai: string | null; luc: string };
export type Kn = Record<'L' | 'R' | 'W1' | 'W2' | 'S', number | null>;
export type KqThiThat = {
  ovr: number | null; dat: boolean | null; khongThi: boolean;
  kn: { L: number | null; R: number | null; W: number | null; S: number | null } | null; ngayKq: string | null;
};
export type CaseMoHang = { id: number; kyNang: string | null; sos: number | null; soPa: number };
export type DongLichSu = { luc: string; ai: string | null; ketLuan: string | null; ngay: string | null; ghiChu: string | null; kq?: string | null; noiThi?: string | null };
export type Hang = {
  studentId: number; cycleId: number | null; ten: string; ma: string; classId: number; classCode: string; thuong: boolean; gvcn: string | null; tvv: string | null;
  target: number | null; kck: boolean; standing: KetQuaVao | null;
  duKien: ExamPlan; coNgay: boolean; thangDuKien: string | null; chuaCo: boolean; ketLuan: KetLuanLichThi | null; luu: Luu | null; coTheSua: boolean;
  lichThi: LichThi; buoc: BuocLichThi; sauThi: TrangThaiSauThi; kq: KqThiThat | null; buocTiep: string | null;
  chot: { luc: string; ai: string | null } | null;
  /** LICH-THI-NOI-THI (⑥ K4): nơi thi thật, chữ ngắn; null = chưa ghi. */
  noiThi: string | null;
  chiTiet: {
    kn: Kn | null; mtTuan: string | null; truoc: { nhan: string; ovr: number | null; kn: Kn } | null;
    sapToi: { luot: string; tuan: string } | null; caseMo: CaseMoHang[]; lichSu: DongLichSu[]; soLichSu: number;
  };
};
export type TrangThaiLuu = { kieu: 'luu' | 'xong' | 'loi'; loi?: string; lai?: () => void; hoanTac?: () => void };
/** Hàng đang hiện: dữ liệu máy chủ + việc làm tại chỗ. Em vừa dời tháng ra khỏi khoảng đang xem vẫn ở lại tới khi rời trang ("Đã dời sang 11/2026"). */
export type HangHien = Hang & {
  doiSang: { sang: string; truoc: string | null } | null; tt?: TrangThaiLuu;
  /** Vừa lưu tại chỗ: nhật ký có dòng mới → "Lịch sử" chưa biết số, mở thì đọc đủ (một lần). */
  lsCu?: boolean;
};
export type LuuBody = { ketLuan?: KetLuanLichThi; ngay?: string; thang?: string; ghiChu?: string; boLich?: boolean; noiThi?: string };
/** Nơi thi: chữ ngắn — cùng trần máy chủ `NOI_THI_TOI_DA`. */
export const NOI_THI_TOI_DA = 40;

/** Việc đang làm tại chỗ + hành động của hàng (nơi gọi — `GocLichThi` — giữ trạng thái). */
export type Hanh = {
  hop: { id: number; nut: ThaoTacLichThi } | null; panel: { id: number; nut: ThaoTacLichThi } | null;
  bam: (r: HangHien, nut: ThaoTacLichThi) => void;
  moCase?: (studentId: number, caseId: number) => void; ds?: NguCanhDs;
};

/** Trạng thái thi của em — quyết định phần mở dưới hàng (lời 40). */
export type GiaiDoanThi = 'chua-thi' | 'cho-kq' | 'co-kq';
export const giaiDoanThi = (r: Hang): GiaiDoanThi => (r.buoc === 'cho-kq' ? 'cho-kq' : r.buoc === 'cho-buoc-tiep' || r.buoc === 'xong' ? 'co-kq' : 'chua-thi');
/** Lọc trạng thái thi ([XM-1] chủ SP duyệt lời 37): "Chưa chốt ngày" = có tháng, chưa ngày; "Có KQ" = chờ bước tiếp + xong.
 * AUDIT-2111 B2-04 (N63): em chưa có lịch cũng vào "Chưa chốt ngày" (chưa có ngày) — tổng các chip = "Tất cả". */
export type LocThi = 'chua-chot' | 'da-chot' | 'cho-kq' | 'co-kq';
export const locThiCua = (r: Hang): LocThi => (r.buoc === 'da-chot-ngay' ? 'da-chot' : r.buoc === 'cho-kq' ? 'cho-kq'
  : r.buoc === 'cho-buoc-tiep' || r.buoc === 'xong' ? 'co-kq' : 'chua-chot');

const MO_HOP: ThaoTacLichThi[] = ['chot-ngay', 'doi-thang', 'dat-thang', 'sua-ngay'];
export const laHop = (nut: ThaoTacLichThi) => MO_HOP.includes(nut);
/**
 * Bấm giá trị lịch thi làm gì (thay cột Việc tiếp + "Đặt lịch ▾", lời 35): việc lịch (tháng / ngày) → hộp dưới hàng, mở sẵn đoạn hợp trạng thái
 * ("Chưa chốt ngày" / "Thi …" / đã thi → Ngày thi; còn lại → Tháng dự kiến); không có việc lịch → việc Sau thi (Ghi KQ · Bước tiếp · Sửa KQ → panel). Không quyền → null.
 */
export function viecGiaTri(r: HangHien): ThaoTacLichThi | null {
  if (!r.coTheSua || !r.cycleId) return null;
  const { chinh, phu } = thaoTacLichThi(r.buoc, !r.thuong);
  /* Có KQ → Bước tiếp / Sửa KQ (panel Sau thi). Chờ KQ: giá trị là NGÀY thi → hộp sửa ngày; Ghi kết quả ở "Làm tiếp" (PTA rà #1704: một thao tác một chỗ). */
  if (chinh && !laHop(chinh) && r.buoc !== 'cho-kq') return chinh;
  const ds = [chinh, ...phu].filter((x): x is ThaoTacLichThi => !!x);
  if (ds.some(laHop)) return r.buoc === 'chua-chot-ngay' || r.buoc === 'da-chot-ngay' || r.buoc === 'cho-kq' ? (r.coNgay ? 'sua-ngay' : 'chot-ngay') : r.lichThi.thang ? 'doi-thang' : 'dat-thang';
  return ds[0] ?? null;
}
/** Nút chính ở "Làm tiếp" (chỉ khi việc đó tới lúc — lời 40): chờ KQ → Ghi kết quả · có KQ chưa chọn → Chọn bước tiếp. */
const nutLamTiep = (r: HangHien): ThaoTacLichThi | null => {
  if (!r.coTheSua || !r.cycleId) return null;
  const c = thaoTacLichThi(r.buoc, !r.thuong).chinh;
  return c === 'ghi-kq' || c === 'buoc-tiep' ? c : null;
};

const btnLink = 'link appearance-none border-0 bg-transparent p-0';
const kqChu = (kq: KqThiThat | null): ReactNode => {
  if (!kq) return t('Có KQ');
  if (kq.khongThi) return t('Không thi');
  return <span className={`lt-kq ${kq.dat === true ? 'dat' : kq.dat === false ? 'duoi' : ''}`}>{fmtBand(kq.ovr!)}</span>;
};

/** Chữ MỘT dòng của ô Lịch thi (lời 37: không dòng phụ — nơi thi, hạn bước tiếp, lịch sử ở phần mở). */
function chuLich(r: HangHien, homNay: string): ReactNode {
  const l = r.lichThi;
  if (r.doiSang) return t('Đã dời sang {thang}', { thang: nhanThang(r.doiSang.sang) });
  switch (r.buoc) {
    case 'chua-co': return t('Chưa có lịch');
    case 'du-kien': return nhanThangDuKien(l.thang!);
    case 'chua-chot-ngay': return t('Chưa chốt ngày');
    case 'da-chot-ngay': return t('Thi {ngay}', { ngay: shortDate(l.ngay, homNay) });
    /* N153 (PTA 08/12, một khái niệm một tên): cùng chữ `chuSauThi` với đầu hồ sơ / panel / bảng HV — ngày thi + KQ ở phần mở (Kỳ thi · KQ thi thật), không nhét vào nhãn. */
    case 'cho-kq': return <NhanSauThi s={{ giaiDoan: 'da_thi_cho_kq', quaHan: r.sauThi?.quaHan ?? false }} />;
    /* PTA 08/12: có KQ → điểm Overall (màu đạt / chưa đạt) ngay trước badge — KQ thi thật là đầu ra chính. */
    case 'cho-buoc-tiep': return <>{r.kq && !r.kq.khongThi && r.kq.ovr != null && kqChu(r.kq)}<NhanSauThi s={{ giaiDoan: 'cho_buoc_tiep', quaHan: r.sauThi?.quaHan ?? false }} /></>;
    default: return <>{kqChu(r.kq)} · {(r.buocTiep && NHAN_SAU_THI[r.buocTiep as keyof typeof NHAN_SAU_THI]) || t('Xong')}</>;
  }
}

/**
 * Ô Lịch thi: MỘT dòng. Có quyền → nút (viền nhạt + gạch chấm, nhận ra cả khi không rê — 375 không có rê); không quyền → chữ thường (K5).
 * Phản hồi lưu nằm NGAY ô (dòng dưới): "Đang lưu…" · "✓ Đã lưu · Hoàn tác" (10 giây) · "⚠ Không lưu được · Thử lại" (khi hộp đã đóng; hộp mở thì lỗi ở hộp, chữ giữ).
 */
export function CotLich({ r, hanh }: { r: HangHien; hanh: Hanh }) {
  const { homNay } = useNgayNghiepVu();
  const viec = viecGiaTri(r);
  const lop = `lt-gt ${r.buoc === 'chua-co' && !r.doiSang ? 'lt-mo3' : ''} ${r.buoc === 'xong' && !r.doiSang ? 'lt-xong' : ''} ${(r.buoc === 'cho-kq' || r.buoc === 'cho-buoc-tiep') && !r.doiSang ? 'lt-gt-badge' : ''}`;
  const s1 = <span className="lt-s1">{chuLich(r, homNay)}</span>;
  const dangMo = (hanh.hop?.id === r.studentId) || (hanh.panel?.id === r.studentId);
  const phanHoi = r.tt?.kieu === 'luu' ? <span className="lt-luu dang" role="status">{t('Đang lưu…')}</span>
    : r.tt?.kieu === 'xong' ? <span className="lt-luu" role="status">✓ {t('Đã lưu')}{r.tt.hoanTac && <button type="button" className="btn btn-sm nut-nho lt-nut-ph" onClick={r.tt.hoanTac}>{t('Hoàn tác')}</button>}</span>
    : r.tt?.kieu === 'loi' && hanh.hop?.id !== r.studentId ? <span className="lt-luu loi" role="alert">⚠ {t('Không lưu được')}<button type="button" className="btn btn-sm nut-nho lt-nut-ph" onClick={r.tt.lai}>{t('Thử lại')}</button></span>
    : null;
  if (!viec || phanHoi) return <span className={`${lop} lt-gt-chu`}>{s1}{phanHoi}</span>;
  /* Tên truy cập = chữ thấy + "sửa lịch thi · tên em" (WCAG 2.5.3: nhãn chứa chữ hiện trên nút). */
  const nut = <button type="button" className={`${lop} lt-gt-nut`} aria-expanded={dangMo} onClick={() => hanh.bam(r, viec)}>{s1}<span className="sr-only"> · {t('Sửa lịch thi {ten}', { ten: r.ten })}</span></button>;
  /* SAU-THI-GON (chủ SP 21/11): đã thi, chưa KQ (em Fast Track, người xem nhập được) → "Không thi" bấm ngay cạnh ô — một bấm, toast Hoàn tác. */
  if (r.buoc !== 'cho-kq' || r.thuong || !r.cycleId) return nut;
  return <span className="inline-flex flex-wrap items-center gap-1.5" onClick={(e) => e.stopPropagation()}>{nut}<NutKhongThi cycleId={r.cycleId} className="btn btn-sm nut-nho min-h-[44px] whitespace-nowrap sm:min-h-0" /></span>;
}

/** MT gần nhất: Overall ✓ / ✗ so kỳ vọng của lượt + "MT3 · W2 SEP" (lời 42: MỌI em, kể cả đã thi). */
export function CotMt({ r }: { r: HangHien }) {
  const { homNay } = useNgayNghiepVu();
  const st = r.standing;
  if (st?.overall == null) return <span className="text-faint">—</span>;
  const dat = datKv(st.overall, st.expectation, r.kck);
  const phu = [st.attemptLabel, r.chiTiet.mtTuan ? tuanLich(r.chiTiet.mtTuan, homNay) : null].filter(Boolean).join(' · ');
  return <><span className={`lt-diem ${dat === true ? 'dat' : dat === false ? 'duoi' : ''}`}>{fmtBand(st.overall)}</span>{phu && <span className="lt-diem-phu">{phu}</span>}</>;
}
/* AUDIT-UI HSL2 (G6): KCK không gạch chấm; chưa có Target thì chỉ "KCK"; nghĩa ở title. */
export const CotTarget = ({ r }: { r: HangHien }) => (r.kck
  ? <span className="whitespace-nowrap" title={GIAI_THICH_KCK}>{r.target != null && <>{fmtBand(r.target)} · </>}{KCK}</span>
  : <TargetText band={r.target} kck={false} />);
/** SOS: CÙNG nguồn với cột Hỗ trợ tab Tất cả (`standing.sosLevel` + kỹ năng dưới kỳ vọng) — dữ liệu đã nạp. */
export function CotSos({ r }: { r: HangHien }) {
  const st = r.standing;
  if (!st?.sosLevel || st.sosLevel <= 0) return <span className="text-faint">—</span>;
  return <ChipSos muc={st.sosLevel} tam={st.provisional} ten={r.ten} kyNang={(st.belowSkills ?? []).map((b) => skillShort(b.skill))} />;
}

/** Mục đích của ghi chú lịch thi (N121) — ⓘ / gợi ý ở cột và ô sửa. */
export const MUC_DICH_GHI_CHU = t('Ghi chú về lịch / nơi thi của HV (vd đăng ký IDP trước 30/10) — mỗi HV một ghi chú, người phụ trách cùng thấy.');
/** Ghi chú lịch thi — MỘT chỗ (N121): bấm chữ là sửa (N97) → ô tại chỗ (Enter / rời ô lưu · Esc huỷ). Chữ gạch chân chấm như ô lịch; trống: "+ Ghi chú" mờ. Không quyền: chữ trơn / "—". */
export function CotGhi({ r, khoa, sua, onSua, onLuu, hienNhan }: {
  r: HangHien; khoa: boolean; sua: boolean; onSua: (bat: boolean) => void; onLuu: (ghiChu: string) => void; hienNhan?: boolean;
}) {
  const { homNay } = useNgayNghiepVu();
  const gc = r.luu?.ghiChu ?? '';
  const [chu, setChu] = useState(gc);
  const [dang, setDang] = useState(false);
  if (sua && !dang) { setDang(true); setChu(gc); }
  if (!sua && dang) setDang(false);
  const dong = (luu: boolean) => {
    if (!sua) return;
    onSua(false);
    if (luu && chu.trim() !== gc.trim()) onLuu(chu.trim());
  };
  if (sua) {
    /* Rà 25/11 (việc 6): ghi chú ≤ 500 — ô sửa nhiều dòng (thấy đủ chữ); Enter vẫn lưu, Esc bỏ. */
    return <textarea autoFocus className="field lt-ghi-o" placeholder={t('Ghi chú về lịch / nơi thi')} title={MUC_DICH_GHI_CHU} rows={Math.min(5, Math.max(1, Math.ceil(chu.length / 60)))} maxLength={500} aria-label={t('Ghi chú {ten}', { ten: r.ten })} value={chu}
      onChange={(e) => setChu(e.target.value)} onBlur={() => dong(true)}
      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); dong(true); } else if (e.key === 'Escape') { e.stopPropagation(); dong(false); } }} />;
  }
  if (!gc) {
    if (khoa || !r.coTheSua) return hienNhan ? null : <span className="text-faint">—</span>;
    /* PTA 02/12: ô trống phải nhìn ra bấm được — "+ Ghi chú" mờ, gạch chấm như ô lịch (không "—"). Tên đọc = chữ thấy + "Sửa ghi chú lịch thi · tên" (WCAG 2.5.3). */
    return <button type="button" className="lt-ghi lt-ghi-them" title={MUC_DICH_GHI_CHU} onClick={() => onSua(true)}>
      <span>{`+ ${t('Ghi chú')}`}</span><span className="sr-only"> · {t('Sửa ghi chú lịch thi {ten}', { ten: r.ten })}</span></button>;
  }
  const tip = [r.luu?.ai, r.luu?.luc ? shortDate(r.luu.luc, homNay) : null].filter(Boolean).join(' · ');
  const chuGhi = hienNhan ? <><b className="lt-ghi-nh">{t('Ghi chú')}:</b> {gc}</> : gc;
  if (khoa || !r.coTheSua) return <span className="lt-ghi" style={{ cursor: 'default' }} title={gc}><span>{chuGhi}</span></span>;
  return <button type="button" className="lt-ghi" title={[gc, tip].filter(Boolean).join(' — ')} onClick={() => onSua(true)}><span>{chuGhi}</span><span className="sr-only"> · {t('Sửa ghi chú lịch thi {ten}', { ten: r.ten })}</span></button>;
}

/** Nút mở dải (mũi tên xuống, mở = lật lên; không dùng "›" vì "›" = đổi trang). */
export function NutMo({ r, mo, onMo }: { r: HangHien; mo: boolean; onMo: () => void }) {
  return (
    <button type="button" className="lt-mo-ct" aria-expanded={mo} aria-label={mo ? t('Thu gọn {ten}', { ten: r.ten }) : t('Chi tiết {ten}', { ten: r.ten })} onClick={onMo}>
      <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 8l5 5 5-5" /></svg>
    </button>
  );
}

/**
 * Hộp làm tại chỗ dưới hàng (mockup K4 `.hop-dong`): MỘT hàng — Lịch thi · MỘT ô (`ONgay` ngày-hoặc-tháng, N121) · Nơi thi · Đóng · nút chính.
 * Gõ dd/mm/yyyy = chốt ngày, mm/yyyy = tháng dự kiến (`boLichTuONgay`); em đã thi (chờ KQ): chỉ ngày. Ghi chú KHÔNG ở đây — một chỗ là cột Ghi chú. Lỗi: hộp ở lại, giữ chữ.
 */
export function HopLich({ r, onHuy, onLuu, the }: { r: HangHien; onHuy: () => void; onLuu: (b: LuuBody) => void; the?: boolean }) {
  const { homNay } = useNgayNghiepVu();
  const cu = r.lichThi.ngay ?? r.lichThi.thang ?? null;
  const [v, setV] = useState<string | null>(cu);
  const [noiThi, setNoiThi] = useState(r.noiThi ?? '');
  const khoa = r.tt?.kieu === 'luu';
  const daThi = r.buoc === 'cho-kq';
  const lich = boLichTuONgay(v, homNay);
  const doiNoi = noiThi.trim() !== (r.noiThi ?? '');
  /* Không đổi gì → nút chính tắt (không ghi nhật ký rỗng). Nơi thi chỉ gửi khi đổi. */
  const body: LuuBody | null = lich && (v !== cu || doiNoi) ? { ...lich, ...(doiNoi ? { noiThi: noiThi.trim() } : {}) } : null;
  const gui = () => { if (body && !khoa) onLuu(body); };
  const quaThang = laThangIso(v) && v < homNay.slice(0, 7);
  const nhanNut = !lich ? t('Lưu') : lich.ketLuan === 'chot-ngay' ? (r.coNgay ? t('Lưu ngày') : t('Chốt ngày')) : (r.lichThi.thang ? t('Dời tháng') : t('Đặt tháng'));
  const nhan = daThi ? t('Ngày thi') : t('Lịch thi');
  const o = <ONgay kieu={r.buoc === 'cho-kq' ? 'ngay' : 'ngay-hoac-thang'} value={v} ariaLabel={nhan} invalid={quaThang || undefined}
    goiY={daThi ? undefined : t('dd/mm/yyyy hoặc mm/yyyy')} onChange={(x) => setV(x || null)} />;
  /* LICH-THI-NOI-THI (⑥ K4 "Nơi thi IDP / BC"): ô chữ ngắn — tuỳ chọn, Enter lưu. */
  const oNoiThi = (
    <span className="lt-hop-noi"><span className="lt-hop-nh">{t('Nơi thi')}</span>
      <input className="field w-full" maxLength={NOI_THI_TOI_DA} placeholder="IDP / BC" aria-label={t('Nơi thi')} value={noiThi} autoComplete="off"
        onChange={(e) => setNoiThi(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') gui(); }} /></span>
  );
  const loi = quaThang ? <span className="lt-hop-loi" role="alert">⚠ {t('Không được trước {moc}', { moc: t('tháng {thang}', { thang: nhanThang(homNay.slice(0, 7)) }) })}</span>
    : r.tt?.kieu === 'loi' && (
      <span className="lt-hop-loi" role="alert">⚠ {r.tt.loi} {t('Chữ vẫn giữ.')} <button type="button" className={btnLink} onClick={r.tt.lai}>{t('Thử lại')}</button></span>
    );
  return (
    <div role="group" aria-label={`${t('Sửa lịch thi')} · ${r.ten}`} className={`lt-hop ${the ? 'the' : ''}`} onKeyDown={(e) => { if (e.key === 'Escape') onHuy(); }}>
      <span className="lt-hop-nh">{nhan}</span>
      <span className="lt-hop-o">{o}</span>
      {oNoiThi}
      <span className="lt-hop-chan">
        <button type="button" className="btn btn-sm nut-nho" onClick={onHuy}>{t('Đóng')}</button>
        <button type="button" className="btn btn-sm nut-nho btn-primary" disabled={!body || khoa} onClick={gui}>{khoa ? t('Đang lưu…') : nhanNut}</button>
      </span>
      {loi}
    </div>
  );
}

const CHU_KET_LUAN: Record<string, string> = {
  'chot-ngay': t('chốt ngày'), 'chuyen-thang': t('dời tháng'), 'ghi-kq': t('ghi KQ'), 'giu-thang': t('giữ tháng'), 'can-xac-nhan': t('chưa kết luận'), 'bo-lich': t('bỏ tháng thi'),
};
const mocLs = (x: DongLichSu, homNay: string) => (x.ngay ? (x.ngay.length === 7 ? nhanThang(x.ngay) : shortDate(x.ngay, homNay)) : null);

/** ↑0.5 · ↓1.0 · = so với MT trước (không có lượt trước / thiếu điểm → không dòng). */
const doiDiem = (v: number | null, p: number | null | undefined): string | null =>
  v == null || p == null ? null : v === p ? '=' : `${v > p ? '↑ ' : '↓ '}${fmtBand(Math.abs(v - p))}`;

/** Ô % một môn lớp thường (cùng dáng ô kỹ năng FT): ✓ đạt ngưỡng · ✗ chưa đạt · không dấu = chưa chấm / không xét. */
function OPt({ nhan, v, dat }: { nhan: string; v: number | null; dat: boolean | null }) {
  const so = v == null ? '—' : `${Math.round(v)}%`;
  return (
    <span className="lt-okn" role="img" aria-label={[nhan, so, dat === false ? t('Chưa đạt') : null].filter(Boolean).join(' ')}>
      <span className="okn-t">{nhan}</span>
      <span className={`lt-okn-so ${dat === true ? 'dat' : dat === false ? 'duoi' : ''}`}>{so}</span>
    </span>
  );
}

function OKn({ nhan, v, kv, kck, dl, ovr }: { nhan: string; v: number | null; kv: number | null; kck: boolean; dl: string | null; ovr?: boolean }) {
  const dat = datKv(v, kv, kck);
  return (
    <span className={`lt-okn ${ovr ? 'ovr' : ''}`} role="img" aria-label={[nhan, v == null ? '—' : fmtBand(v), dat === false ? t('Dưới kỳ vọng') : null, dl].filter(Boolean).join(' ')}>
      <span className="okn-t">{nhan}</span>
      <span className={`lt-okn-so ${dat === true ? 'dat' : dat === false ? 'duoi' : ''}`}>{v == null ? '—' : fmtBand(v)}</span>
      {dl && <span className={`lt-okn-dl ${dl === '=' ? 'bang' : ''}`}>{dl}</span>}
    </span>
  );
}

const Khoi = ({ tieuDe, children, lam }: { tieuDe: ReactNode; children?: ReactNode; lam?: boolean }) => (
  <div className={`lt-dai-k ${lam ? 'lam' : ''}`}>{tieuDe && <span className="lt-dai-t">{tieuDe}</span>}{children}</div>
);
const Cap = ({ ds }: { ds: [string, ReactNode][] }) => <dl className="lt-dai-gv">{ds.map(([k, v]) => <span key={k} className="contents"><dt>{k}</dt><dd>{v}</dd></span>)}</dl>;

/**
 * PHẦN MỞ DƯỚI HÀNG theo trạng thái thi (lời 40 — PHẦN MỞ của em đã thi KHÔNG có MT gần nhất / Test sắp tới; trên hàng vẫn có MT — lời 42):
 * chưa thi → MT gần nhất (5 ô, kỳ vọng, ↑↓) · Hỗ trợ đang mở · Test sắp tới · Phụ trách · Làm tiếp ·
 * chờ KQ → Kỳ thi · KQ thi thật "Chưa có" · Phụ trách · Làm tiếp (Ghi kết quả) ·
 * có KQ → KQ thi thật so Target · Kỳ thi · Phụ trách · Làm tiếp (Chọn bước tiếp khi chưa chọn). Luôn có "Lịch sử · n" (ghi chú: một chỗ là cột Ghi chú — N121).
 * Dữ liệu đã nạp cùng danh sách — không request khi mở; "Lịch sử · n" > 3 dòng đọc đủ khi mở (một lần).
 */
export function DaiMo({ r, hanh }: { r: HangHien; hanh: Hanh }) {
  const { homNay } = useNgayNghiepVu();
  const c = r.chiTiet;
  const st = r.standing;
  const gd = giaiDoanThi(r);
  const [moLs, setMoLs] = useState(false);
  const canDu = moLs && (r.lsCu || c.soLichSu > c.lichSu.length) && !!r.cycleId;
  const day = useApi<{ dong: DongLichSu[] }>(canDu ? `/hoc-vien-lop/lich-thi/${r.cycleId}/lich-su` : null, [canDu, r.cycleId]);
  const ls = canDu && day.data ? day.data.dong : c.lichSu;
  const trong = (s = t('Không có')) => <span className="lt-dai-trong">{s}</span>;
  const nutChinh = nutLamTiep(r);
  const ngayThi = r.sauThi.ngayThi ?? r.lichThi.ngay;

  const khoiMt = () => {
    const kv = st?.expectation ?? null;
    const tr = c.truoc;
    const mon: [string, { v: number | null; dat: boolean | null }][] = st?.mode !== 'ratio' || !st.attemptId ? []
      : st.khongChiaMon ? (st.tyLeTong != null ? [['', { v: st.tyLeTong * 100, dat: null }]] : [])
        : Object.entries(st.skills ?? {}).map(([k, x]) => [k, { v: x.v, dat: x.evaluable ? !x.under : null }]);
    const tieuDe = <>{[st?.attemptLabel, c.mtTuan ? tuanLich(c.mtTuan, homNay) : null].filter(Boolean).join(' · ') || t('MT gần nhất')}
      {c.kn && kv != null && <> · <b>{t('kỳ vọng {kv}', { kv: fmtBand(kv) })}</b></>}{c.kn && tr && <> · {t('↑↓ so {mt}', { mt: tr.nhan })}</>}</>;
    return (
      <Khoi tieuDe={tieuDe}>
        {c.kn ? (
          <span className="lt-okn-h">
            <OKn ovr nhan="Overall" v={st?.overall ?? null} kv={kv} kck={r.kck} dl={doiDiem(st?.overall ?? null, tr?.ovr)} />
            {(['L', 'R', 'W1', 'W2', 'S'] as const).map((k) => <OKn key={k} nhan={k} v={c.kn![k]} kv={kv} kck={r.kck} dl={doiDiem(c.kn![k], tr?.kn[k])} />)}
          </span>
        ) : mon.length ? (
          <span className="lt-okn-h">{mon.map(([k, x]) => <OPt key={k} nhan={k === '' ? t('Tổng') : tenMonNgan(st!.chuongTrinh, k)} v={x.v} dat={x.dat} />)}</span>
        ) : trong(t('Chưa có MT'))}
      </Khoi>
    );
  };
  const khoiKq = () => {
    const kq = r.kq;
    const tieuDe = gd === 'co-kq' && r.target != null && !r.kck ? <>{t('KQ thi thật')} · {t('so')} <b>Target {fmtBand(r.target)}</b></> : t('KQ thi thật');
    if (!kq || kq.khongThi || kq.ovr == null) return <Khoi tieuDe={tieuDe}>{trong(kq?.khongThi ? t('Không thi') : t('Chưa có'))}</Khoi>;
    return (
      <Khoi tieuDe={tieuDe}>
        <span className="lt-okn-h">
          <OKn ovr nhan="Overall" v={kq.ovr} kv={r.target} kck={r.kck} dl={r.target != null && !r.kck ? `Target ${fmtBand(r.target)}` : null} />
          {kq.kn && (['L', 'R', 'W', 'S'] as const).map((k) => <OKn key={k} nhan={k} v={kq.kn![k]} kv={null} kck={r.kck} dl={null} />)}
        </span>
      </Khoi>
    );
  };
  const khoiKyThi = () => (
    <Khoi tieuDe={t('Kỳ thi')}>
      <Cap ds={[[t('Ngày thi'), ngayThi ? shortDate(ngayThi, homNay) : '—'], ...(r.noiThi ? [[t('Nơi thi'), r.noiThi] as [string, ReactNode]] : []),
        ...(gd === 'co-kq' && r.kq?.ngayKq ? [[t('Ghi KQ'), shortDate(r.kq.ngayKq, homNay)] as [string, ReactNode]] : [])]} />
    </Khoi>
  );
  const khoiHoTro = () => (
    <Khoi tieuDe={t('Hỗ trợ đang mở')}>
      {c.caseMo.length ? (
        <span className="lt-dai-ho">
          {c.caseMo.map((x) => (
            <span key={x.id}>
              {hanh.moCase
                ? <button type="button" className={`${btnLink} font-semibold`} onClick={() => hanh.moCase!(r.studentId, x.id)}>{x.kyNang ?? 'Case'}</button>
                : <b>{x.kyNang ?? 'Case'}</b>}
              {' · '}{[x.sos != null ? t('Case SOS {n}', { n: x.sos }) : null, t('{n} PA', { n: x.soPa })].filter(Boolean).join(' · ')}
            </span>
          ))}
        </span>
      ) : trong()}
    </Khoi>
  );
  const khoiSapToi = () => (
    <Khoi tieuDe={t('Test sắp tới')}>{c.sapToi ? <span className="lt-dai-gt">{`${c.sapToi.luot} · ${tuanLich(c.sapToi.tuan, homNay)}`}</span> : trong()}</Khoi>
  );
  const khoiPhuTrach = () => <Khoi tieuDe={t('Phụ trách')}><Cap ds={[['GVCN', r.gvcn ?? '—'], ['TVV', r.tvv ?? '—']]} /></Khoi>;
  const khoiLam = () => (
    /* N153 ① (chủ SP 08/12): không hạn chọn bước tiếp ở đây — hạn ở việc trong Công việc. */
    <Khoi lam tieuDe={nutChinh ? t('Làm tiếp') : null}>
      {nutChinh && (
        <span className="lt-lam-n">
          <button type="button" className="btn btn-sm nut-nho btn-primary" onClick={() => hanh.bam(r, nutChinh)}>{nutChinh === 'ghi-kq' ? t('Ghi kết quả') : t('Chọn bước tiếp')}</button>
        </span>
      )}
      <LichSuGap so={r.lsCu ? null : c.soLichSu} onMo={setMoLs}>
        {canDu && day.loading ? <p className="ls-rong">{t('Đang tải')}…</p> : (
          <DsLichSu dong={ls.map((x, i) => ({
            key: i, gio: lucNgan(x.luc), ai: x.ai,
            viec: x.ketLuan ? CHU_KET_LUAN[x.ketLuan] ?? x.ketLuan : t('đổi lịch'), moi: x.kq ?? mocLs(x, homNay),
            phu: [x.noiThi !== undefined ? (x.noiThi ? t('nơi thi {noi}', { noi: x.noiThi }) : t('bỏ nơi thi')) : null, x.ghiChu ? `“${x.ghiChu}”` : null],
          }))} />
        )}
      </LichSuGap>
    </Khoi>
  );
  return (
    <div className={`lt-dai ${gd !== 'chua-thi' ? 'da-thi' : ''}`}>
      {gd === 'chua-thi' && <>{khoiMt()}{khoiHoTro()}{khoiSapToi()}</>}
      {gd === 'cho-kq' && <>{khoiKyThi()}{khoiKq()}</>}
      {gd === 'co-kq' && <>{khoiKq()}{khoiKyThi()}</>}
      {khoiPhuTrach()}
      {(nutChinh || r.lsCu || c.soLichSu > 0) && khoiLam()}
    </div>
  );
}

/** Tên em: link hồ sơ. */
export function TenEm({ r, ds }: { r: HangHien; ds?: NguCanhDs }) {
  return <Link className="ten-hv ten-ho-so khong-mui lt-ten" to={`/hoc-vien/${r.studentId}`} state={ds ? { ds } : undefined}>{r.ten}</Link>;
}

/** Dải nhóm lớp (mockup `.ltt-lop`): mã lớp (link hồ sơ lớp) · n em — tab thông tin, không đếm việc (lời 35). */
export function ChuLop({ lop, classId, n }: { lop: string; classId: number; n: number }) {
  return <><Link className="lt-lop-ma" to={`/hoc-vien/lop/${classId}`}>{lop}</Link> <span className="lt-lop-n">· {t('{n} HV', { n })}</span></>;
}
