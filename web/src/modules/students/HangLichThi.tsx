import { NutKhongThi } from './NutKhongThi.tsx';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useApi } from '../../lib/useApi.ts';
import { ONgay } from '../../ui/ONgay.tsx';
import { HaiBan } from '../../ui/HaiBan.tsx';
import { Bang, type CotBang } from '../../ui/Bang.tsx';
import { LoiTaiNho, TargetText } from '../../ui/ui.tsx';
import { ChipSos } from '../../ui/ChipSos.tsx';
import { NhanS } from '../../ui/Nhan.tsx';
import { lucNgan } from '../../ui/LichSuThayDoi.tsx';
import { fmtBand, skillShort } from '../../lib/format.ts';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { lopMuc } from '../../ui/TyLe.tsx';
import { chuPhanTram, mucDiemThuong,
  GIAI_THICH_KCK, KCK,
  NHAN_SAU_THI, boLichTuONgay, datKv, duongDotTest, laThangIso, ngayNgan, nhanThang, shortDate, tenMonNgan, tuanLich, thaoTacLichThi,
  type BuocLichThi, type ExamPlan, type KetLuanLichThi, type KetQuaVao, type LichThi, type ThaoTacLichThi, type TrangThaiSauThi,
} from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';

/**
 * Các ô của MỘT hàng HV ở Danh sách học sinh › Lịch thi (Đợt 40c-2, khung v75 `c-1-lich.js`), dùng chung cho bảng (≥ 640 px) và thẻ. Nơi thi, Lịch thi, Ghi chú sửa ngay tại ô;
 * nút KQ mở khung Nhập KQ. `HopLich` (hộp một hàng) chỉ còn hồ sơ HV dùng.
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
  /** Đợt 40c-2: đã ghi một phần KQ thi thật — kỹ năng còn thiếu. */ conKn: string[];
  chiTiet: {
    kn: Kn | null; mtTuan: string | null; truoc: { nhan: string; ovr: number | null; kn: Kn } | null;
    sapToi: { luot: string; tuan: string } | null; caseMo: CaseMoHang[]; lichSu: DongLichSu[]; soLichSu: number;
  };
};
/** Ô sửa được ngay trên hàng. */
export type OSua = 'lich' | 'noi' | 'ghi';
/** `trung` = người khác vừa đổi đúng ô này, chờ chọn (Đợt 71a). `gui` = bản vừa gõ mà chưa lưu xong: ô vẽ và mở lại bằng bản này. `cu` = giá trị lúc mở ô, gửi kèm để máy chủ so. */
export type TrangThaiLuu = {
  kieu: 'luu' | 'xong' | 'loi' | 'trung'; loi?: string; lai?: () => void; hoanTac?: () => void; gui?: LuuBody; cu?: string;
  trung?: { bao: string; kia: string | null; onGiu: () => void; onDung: () => void };
};
/** Hàng đang hiện: dữ liệu máy chủ + việc làm tại chỗ. `ngoai` = HV vừa đổi lịch ra khỏi khoảng đang xem: vẫn ở lại, trong mục tháng mới, tới khi tải lại. */
export type HangHien = Hang & {
  ngoai?: boolean; /** Theo từng ô: lưu lỗi ở Ghi chú không mất khi sửa tiếp Nơi thi. */ tt?: Partial<Record<OSua, TrangThaiLuu>>;
  /** Vừa lưu tại chỗ: nhật ký có dòng mới → "Lịch sử" chưa biết số, mở thì đọc đủ (một lần). */
  lsCu?: boolean;
};
export type LuuBody = { ketLuan?: KetLuanLichThi; ngay?: string; thang?: string; ghiChu?: string; boLich?: boolean; noiThi?: string; /** Hoàn tác về tuần dự kiến (Thứ Hai). */ tuan?: string };
/** Nơi thi: chữ ngắn — cùng trần máy chủ `NOI_THI_TOI_DA`. */
export const NOI_THI_TOI_DA = 40;

/** Lọc trạng thái thi ([XM-1] chủ SP duyệt lời 37): "Chưa chốt ngày" = có tháng, chưa ngày; "Có KQ" = chờ bước tiếp + xong.
 * N493: "Chưa có lịch" là ô riêng (trước gộp vào "Chưa chốt ngày") — tổng các ô vẫn = mọi HV (AUDIT-2111 B2-04). */
export type LocThi = 'chua-chot' | 'da-chot' | 'chua-lich' | 'cho-kq' | 'co-kq';
export const locThiCua = (r: Hang): LocThi => (r.buoc === 'da-chot-ngay' ? 'da-chot' : r.buoc === 'cho-kq' ? 'cho-kq'
  : r.buoc === 'cho-buoc-tiep' || r.buoc === 'xong' ? 'co-kq' : r.buoc === 'chua-co' ? 'chua-lich' : 'chua-chot');

/** Sửa được ô Lịch thi: HV có lộ trình, người xem có quyền và chưa có KQ (có KQ rồi thì ngày thi sửa ở khung KQ). */
const MO_LICH: ThaoTacLichThi[] = ['chot-ngay', 'doi-thang', 'dat-thang', 'sua-ngay'];
const suaLichDuoc = (r: HangHien): boolean => {
  if (!r.coTheSua || !r.cycleId) return false;
  const { chinh, phu } = thaoTacLichThi(r.buoc, !r.thuong);
  return [chinh, ...phu].some((x) => !!x && MO_LICH.includes(x));
};
const suaChuDuoc = (r: HangHien) => r.coTheSua && !!r.cycleId;

const KN5 = ['L', 'R', 'W1', 'W2', 'S'] as const;
const btnLink = 'link appearance-none border-0 bg-transparent p-0';

/** "✓ Đã lưu · Hoàn tác" (10 giây), "Đang lưu…", "Không lưu được · Thử lại" ngay dưới ô vừa sửa. Cột Nơi thi hẹp (`gon`): chỉ còn dấu và nút, câu đủ cho máy đọc màn hình. */
function BaoLuu({ tt, gon }: { tt: TrangThaiLuu | undefined; gon?: boolean }) {
  if (!tt || tt.kieu === 'trung') return null;
  const chu = (x: string) => (gon ? <span className="sr-only">{x} </span> : x), cham = gon ? null : ' · ';
  if (tt.kieu === 'luu') return <span className="lt-luu dang" role="status">{t('Đang lưu…')}</span>;
  if (tt.kieu === 'loi') return <span className="lt-luu loi" role="alert" title={tt.loi}>{chu(t('Không lưu được'))}{cham}<button type="button" className={btnLink} onClick={tt.lai}>{t('Thử lại')}</button></span>;
  return <span className="lt-luu" role="status">✓ {chu(t('Đã lưu'))}{tt.hoanTac && <>{cham}<button type="button" className={btnLink} onClick={tt.hoanTac}>{t('Hoàn tác')}</button></>}</span>;
}
/** Hàng còn chữ chưa lưu (đang gửi, lỗi, chờ chọn): danh sách tải lại hay đổi bộ lọc vẫn phải giữ. `cho` = chỉ đếm ô người dùng còn phải xử lý. */
export const oChuaLuu = (r: HangHien, cho?: boolean) => Object.values(r.tt ?? {}).filter((x) => x && x.kieu !== 'xong' && !(cho && x.kieu === 'luu')).length;
/** Chưa lưu được: lỗi, hoặc chờ chọn giữa hai bản. */
const chuaLuu = (tt: TrangThaiLuu | undefined) => (tt?.kieu === 'loi' || tt?.kieu === 'trung' ? 'loi' : '');

/** Ô Lịch thi: ngày in đậm; chưa có ngày thì "Chưa chốt ngày" (tuần dự kiến ở dòng dưới) — tháng đã ở đầu mục. Bấm là gõ ngay tại ô (`OGoLich`). */
export function OLich({ r, dangSua, onSua }: { r: HangHien; dangSua: boolean; onSua: () => void }) {
  const { homNay } = useNgayNghiepVu();
  const l = r.lichThi, tt = r.tt?.lich, g = tt?.gui;
  const ngay = g ? g.ngay : l.ngay, thang = g ? g.thang : l.thang;
  const chu = ngay ? ngayNgan(ngay) : !thang ? t('Chưa có lịch') : g ? nhanThang(thang) : t('Chưa chốt ngày');
  const nd = ngay ? <b>{chu}</b> : <span className={thang ? '' : 'text-faint'}>{chu}</span>;
  return (
    <span className={`hvl-2d ${dangSua ? 'invisible' : ''}`}>
      {suaLichDuoc(r) ? <button type="button" className={`lt-o lt-o-lich ${chuaLuu(tt)}`} disabled={!!tt?.trung} onClick={onSua}>{nd}<span className="sr-only"> · {t('Sửa lịch thi {ten}', { ten: r.ten })}</span></button> : <span className="lt-o-lich">{nd}</span>}
      {tt ? <BaoLuu tt={tt} /> : !l.ngay && l.tuan ? <small>{tuanLich(l.tuan, homNay)}</small> : null}
    </span>
  );
}

/**
 * Ô GÕ LỊCH THI đè đúng ô cũ (N493): gõ ngày = chốt ngày, gõ tháng = tháng dự kiến, xoá trắng = chưa có lịch (`boLich`); Enter, chọn ở lịch nhỏ hay rời ô là lưu, Esc bỏ.
 * Gõ sai thì ô ở lại, chữ còn nguyên, lời báo ngay dưới. HV đã thi: chỉ nhận ngày. `im` = lưu vì rời ô — không kéo mắt về dòng này.
 */
export function OGoLich({ r, onDong, onLuu }: { r: HangHien; onDong: () => void; onLuu: (b: LuuBody, im: boolean) => void }) {
  const { homNay } = useNgayNghiepVu();
  const khung = useRef<HTMLSpanElement>(null);
  const [loi, setLoi] = useState<string | null>(null);
  const [dau] = useState(() => { const g = r.tt?.lich?.gui, l = r.lichThi; return (g ? g.ngay ?? g.thang : l.ngay ?? l.thang) ?? null; });   // bản tải lại giữa chừng không thay chữ đang gõ
  const o = () => khung.current?.querySelector('input') ?? null;
  useEffect(() => { o()?.focus(); o()?.select(); }, []);
  const dong = useRef(onDong); dong.current = onDong;
  /* Rời ô: `ONgay` tự chốt chữ trước (blur), rồi ô đóng — trừ khi đang mở lịch nhỏ hoặc chữ gõ sai. */
  const roi = () => setTimeout(() => {
    const k = khung.current, a = document.activeElement;
    if (!k || k.contains(a) || a?.closest('[role="dialog"]') || k.querySelector('[data-loi-o]') || k.querySelector('[aria-expanded="true"]')) return;
    dong.current();
  });
  const chot = (iso: string) => {
    setLoi(null);
    const im = document.activeElement === document.body;
    if (!iso) { if (!o()?.value.trim()) onLuu({ boLich: true }, im); return; }   // '' còn do gõ sai: `ONgay` giữ chữ + báo lỗi
    const lich = boLichTuONgay(iso, homNay);
    if (lich) onLuu(lich, im); else setLoi(t('Tháng này đã qua'));
  };
  return (
    <span ref={khung} className="lt-sua" onBlur={roi} onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); onDong(); } }}>
      <ONgay kieu={r.buoc === 'cho-kq' ? 'ngay' : 'ngay-hoac-thang'} nutTrong khongPhu value={dau} goiY="dd/mm/yyyy" invalid={!!loi || undefined}
        ariaLabel={`${t('Lịch thi')} · ${r.ten}`} onChange={chot} />
      {loi && <span data-loi-o role="alert">{loi}</span>}
    </span>
  );
}

const O_CHU = { ghi: { nhan: t('Ghi chú'), them: t('Thêm ghi chú'), goiY: t('Hạn đăng ký, PH dặn'), dai: 500 }, noi: { nhan: t('Nơi thi'), them: t('Thêm'), goiY: 'IDP', dai: 40 } } as const;
const chuCua = (r: HangHien, o: 'ghi' | 'noi') => { const g = r.tt?.[o]?.gui; return (o === 'ghi' ? (g ? g.ghiChu : r.luu?.ghiChu) : g ? g.noiThi : r.noiThi) ?? ''; };
/** Ô chữ (Ghi chú, Nơi thi) — bấm là sửa ngay tại ô; trống thì chữ mời chỉ hiện khi rê hoặc khi có con trỏ bàn phím ở hàng. Không quyền: chữ trơn. */
export function OChu({ r, o, sua, onSua, onDong, onLuu }: { r: HangHien; o: 'ghi' | 'noi'; sua: boolean; onSua: () => void; onDong: () => void; onLuu: (v: string, im: boolean) => void }) {
  const { homNay } = useNgayNghiepVu();
  const v = chuCua(r, o), m = O_CHU[o];
  if (sua) return <OGoChu r={r} o={o} onDong={onDong} onLuu={onLuu} />;
  const dan = o === 'ghi' && v && !r.tt?.ghi?.gui ? [v, [r.luu?.ai, r.luu?.luc ? shortDate(r.luu.luc, homNay) : null].filter(Boolean).join(' · ')].filter(Boolean).join(' — ') : undefined;
  return (
    <span className="hvl-2d">
      {suaChuDuoc(r) ? <button type="button" className={`lt-o lt-o-chu ${v ? '' : 'trong'} ${chuaLuu(r.tt?.[o])}`} disabled={!!r.tt?.[o]?.trung} title={dan} onClick={onSua}>{v || m.them}<span className="sr-only"> · {o === 'ghi' ? t('Sửa ghi chú lịch thi {ten}', { ten: r.ten }) : t('Sửa nơi thi {ten}', { ten: r.ten })}</span></button>
        : v ? <span className="lt-o-chu" title={dan}>{v}</span> : null}
      <BaoLuu tt={r.tt?.[o]} gon={o === 'noi'} />
    </span>
  );
}
function OGoChu({ r, o, onDong, onLuu }: { r: HangHien; o: 'ghi' | 'noi'; onDong: () => void; onLuu: (v: string, im: boolean) => void }) {
  const m = O_CHU[o];
  const [dau] = useState(() => chuCua(r, o));   // chữ lúc mở: không gõ gì thì không gửi, kể cả khi danh sách vừa tải lại
  const [chu, setChu] = useState(dau);
  const het = useRef(false), ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { const x = ref.current; if (x) { x.focus(); x.setSelectionRange(x.value.length, x.value.length); } }, []);
  useEffect(() => { const x = ref.current; if (x) { x.style.height = 'auto'; x.style.height = `${x.scrollHeight + 2}px`; } }, [chu]);
  const xong = (giu: boolean, im = false) => {
    if (het.current) return;
    het.current = true;
    const v = chu.trim().replace(/\s*\n\s*/g, ' ');
    onDong();
    if (giu && v !== dau.trim()) onLuu(v, im);
  };
  return <textarea ref={ref} className={`field lt-ghi-o ${o === 'noi' ? 'lt-noi' : ''}`} rows={1} maxLength={m.dai} placeholder={m.goiY} aria-label={`${m.nhan} · ${r.ten}`} value={chu}
    onChange={(e) => setChu(e.target.value)} onBlur={() => xong(true, true)}
    onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); xong(true); } else if (e.key === 'Escape') { e.stopPropagation(); xong(false); } }} />;
}

/** Điểm Overall ✓ / ✗ so mốc (`kv`). */
const OvrDau = ({ v, dat }: { v: number; dat: boolean | null }) => <b className={`lt-diem ${dat === true ? 'dat' : dat === false ? 'duoi' : ''}`}>{fmtBand(v)}</b>;
/** MT gần nhất: Overall ✓ / ✗ so kỳ vọng của lượt, dòng dưới "MT3 · W2 SEP" (lời 42: MỌI HV, kể cả đã thi). */
export function OMt({ r }: { r: HangHien }) {
  const { homNay } = useNgayNghiepVu();
  const st = r.standing;
  if (st?.overall == null) return <span className="whitespace-nowrap text-sm text-faint">{st?.attemptId && st.mode !== 'ratio' ? t('Chưa đủ điểm') : '–'}</span>;
  return <span className="hvl-2d"><OvrDau v={st.overall} dat={datKv(st.overall, st.expectation, r.kck)} /><small>{st.attemptId ? <Link className="link" to={duongDotTest({ id: st.attemptId, kind: st.attemptKind, classId: st.attemptClassId })}>{st.attemptLabel}</Link> : st.attemptLabel}{r.chiTiet.mtTuan ? ` · ${tuanLich(r.chiTiet.mtTuan, homNay)}` : ''}</small></span>;
}
/* AUDIT-UI HSL2 (G6): KCK không gạch chấm; chưa có Target thì chỉ "KCK"; nghĩa ở title. */
export const OTarget = ({ r }: { r: HangHien }) => (r.kck
  ? <span className="whitespace-nowrap" title={GIAI_THICH_KCK}>{r.target != null && <>{fmtBand(r.target)} · </>}{KCK}</span>
  : <TargetText band={r.target} kck={false} />);
/** SOS: CÙNG nguồn với cột SOS tab Tất cả (`standing.sosLevel` + kỹ năng dưới kỳ vọng) — dữ liệu đã nạp. */
export function OSos({ r }: { r: HangHien }) {
  const st = r.standing;
  return st?.sosLevel && st.sosLevel > 0 ? <span className="block whitespace-normal [&_button]:!shrink [&_button]:min-w-0 [&_span]:!shrink [&_span]:!flex-wrap">{/* cột hẹp: ô kỹ năng xuống hàng, không cắt */}<ChipSos muc={st.sosLevel} tam={st.provisional} ten={r.ten} kyNang={(st.belowSkills ?? []).map((b) => skillShort(b.skill))} /></span> : null;
}

/**
 * Ô KQ: qua ngày thi chưa có KQ → "Nhập KQ" (+ "Không thi" một bấm, SAU-THI-GON); có KQ → Overall so Target, dưới là bước tiếp — bấm mở khung Nhập KQ (`onKq`); chưa thi → trống.
 * Lớp thường, người không sửa được: chỉ đọc. BPXL chỉ thấy "Có KQ".
 */
export function OKq({ r, bpxl, onKq }: { r: HangHien; bpxl: boolean; onKq: () => void }) {
  const sua = r.coTheSua && !!r.cycleId && !r.thuong;
  if (r.buoc === 'cho-kq') {
    const con = r.conKn.length ? <small>{t('Còn {ds}', { ds: r.conKn.join(', ') })}</small> : null;
    if (!sua) return <span className="hvl-2d"><span className="text-faint">{t('Chờ KQ')}</span>{con}</span>;
    return <span className="hvl-2d"><button type="button" className="btn lt-nhap-kq" onClick={onKq}>{t('Nhập KQ')}</button>{con ?? <NutKhongThi cycleId={r.cycleId!} className="lt-khong-thi" />}</span>;
  }
  if (r.buoc !== 'cho-buoc-tiep' && r.buoc !== 'xong') return null;
  if (bpxl) return <>{t('Có KQ')}</>;
  const k = r.kq, bt = r.buocTiep ? NHAN_SAU_THI[r.buocTiep as keyof typeof NHAN_SAU_THI] ?? r.buocTiep : null;
  const nd = <>
    <span className="lt-kq">{!k ? <b>{t('Có KQ')}</b> : k.khongThi || k.ovr == null ? <b>{t('Không thi')}</b> : <><OvrDau v={k.ovr} dat={k.dat} />{k.dat !== null && <span>{k.dat ? t('Đạt Target') : t('Chưa đạt')}</span>}</>}</span>
    {bt ? <small>{bt}</small> : r.thuong ? null : <small className={r.sauThi.quaHan ? 'text-late font-semibold' : sua ? 'lt-can' : ''}>{sua ? t('Chọn bước tiếp') : t('Chờ bước tiếp')}</small>}
  </>;
  return sua ? <button type="button" className="lt-o lt-o-kq hvl-2d" onClick={onKq}>{nd}<span className="sr-only"> · {t('KQ thi thật {ten}', { ten: r.ten })}</span></button> : <span className="hvl-2d">{nd}</span>;
}

/**
 * Hộp làm tại chỗ dưới hàng (mockup K4 `.hop-dong`): MỘT hàng — Lịch thi · MỘT ô (`ONgay` ngày-hoặc-tháng, N121) · Nơi thi · Đóng · nút chính.
 * Gõ dd/mm/yyyy = chốt ngày, mm/yyyy = tháng dự kiến (`boLichTuONgay`); em đã thi (chờ KQ): chỉ ngày. Ghi chú KHÔNG ở đây — một chỗ là cột Ghi chú. Lỗi: hộp ở lại, giữ chữ.
 */
export function HopLich({ r, onHuy, onLuu, the, trung }: { r: HangHien; onHuy: () => void; onLuu: (b: LuuBody) => void; the?: boolean; /** Người khác vừa đổi (`useLuuLich`): Giữ của tôi = lưu chữ đang có trong hộp. */ trung?: { bao: string; kia: string | null; onDung: () => void } | null }) {
  const { homNay } = useNgayNghiepVu();
  const cu = r.lichThi.ngay ?? r.lichThi.thang ?? null;
  const [v, setV] = useState<string | null>(cu);
  const [noiThi, setNoiThi] = useState(r.noiThi ?? '');
  const tt = r.tt?.lich, dang = tt?.kieu === 'luu', khoa = dang || !!trung;   // đang chờ chọn thì chỉ hai nút của `HaiBan` lưu được
  const daThi = r.buoc === 'cho-kq';
  const lich = boLichTuONgay(v, homNay);
  const doiNoi = noiThi.trim() !== (r.noiThi ?? '');
  /* Không đổi gì → nút chính tắt (không ghi nhật ký rỗng). Mỗi ô chỉ gửi khi đổi: chỉ sửa Nơi thi thì không ghi lại lịch người khác vừa đổi. */
  const doiLich = v !== cu, body: LuuBody | null = (doiLich ? lich : doiNoi) ? { ...(doiLich ? lich : {}), ...(doiNoi ? { noiThi: noiThi.trim() } : {}) } : null;
  const gui = () => { if (body && !dang) onLuu(body); };
  const quaThang = laThangIso(v) && v < homNay.slice(0, 7);
  const nhanNut = !lich || !doiLich ? t('Lưu') : lich.ketLuan === 'chot-ngay' ? (r.coNgay ? t('Lưu ngày') : t('Chốt ngày')) : (r.lichThi.thang ? t('Dời tháng') : t('Đặt tháng'));
  const nhan = daThi ? t('Ngày thi') : t('Lịch thi');
  const o = <ONgay kieu={r.buoc === 'cho-kq' ? 'ngay' : 'ngay-hoac-thang'} value={v} ariaLabel={nhan} invalid={quaThang || undefined}
    goiY={daThi ? undefined : t('dd/mm/yyyy hoặc mm/yyyy')} onChange={(x) => setV(x || null)} />;
  /* LICH-THI-NOI-THI (⑥ K4 "Nơi thi IDP / BC"): ô chữ ngắn — tuỳ chọn, Enter lưu. */
  const oNoiThi = (
    <span className="lt-hop-noi"><span className="lt-hop-nh">{t('Nơi thi')}</span>
      <input className="field w-full" maxLength={NOI_THI_TOI_DA} placeholder="IDP / BC" aria-label={t('Nơi thi')} value={noiThi} autoComplete="off"
        onChange={(e) => setNoiThi(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !khoa) gui(); }} /></span>
  );
  const loi = quaThang ? <span className="lt-hop-loi" role="alert">⚠ {t('Không được trước {moc}', { moc: t('tháng {thang}', { thang: nhanThang(homNay.slice(0, 7)) }) })}</span>
    : tt?.kieu === 'loi' && (
      <span className="lt-hop-loi" role="alert">⚠ {tt.loi} {t('Chữ vẫn giữ.')} <button type="button" className={btnLink} onClick={tt.lai}>{t('Thử lại')}</button></span>
    );
  return (
    <div role="group" aria-label={`${t('Sửa lịch thi')} · ${r.ten}`} className={`lt-hop ${the ? 'the' : ''}`} onKeyDown={(e) => { if (e.key === 'Escape') onHuy(); }}>
      <span className="lt-hop-nh">{nhan}</span>
      <span className="lt-hop-o">{o}</span>
      {oNoiThi}
      <span className="lt-hop-chan">
        <button type="button" className="btn btn-sm nut-nho" onClick={onHuy}>{t('Đóng')}</button>
        <button type="button" className="btn btn-sm nut-nho btn-primary" disabled={!body || khoa} onClick={gui}>{dang ? t('Đang lưu…') : nhanNut}</button>
      </span>
      {loi}
      {trung && <HaiBan {...trung} onGiu={gui} />}
    </div>
  );
}

const CHU_KET_LUAN: Record<string, string> = {
  'chot-ngay': t('chốt ngày'), 'chuyen-thang': t('dời tháng'), 'ghi-kq': t('ghi KQ'), 'giu-thang': t('giữ tháng'), 'can-xac-nhan': t('chưa kết luận'), 'bo-lich': t('bỏ tháng thi'),
};
const mocLs = (x: DongLichSu) => (x.ngay ? (x.ngay.length === 7 ? nhanThang(x.ngay) : ngayNgan(x.ngay)) : null);
const chuLs = (x: DongLichSu) => ([[x.ketLuan ? CHU_KET_LUAN[x.ketLuan] ?? x.ketLuan : x.noiThi === undefined && !x.ghiChu ? t('đổi lịch') : null, x.kq ?? mocLs(x)].filter(Boolean).join(' '),
  x.noiThi !== undefined ? (x.noiThi ? t('nơi thi {noi}', { noi: x.noiThi }) : t('bỏ nơi thi')) : null, x.ghiChu ? `“${x.ghiChu}”` : null].filter(Boolean).join(' · ').replace(/^./, (h) => h.toUpperCase()));

const so = (v: number | null, dat: boolean | null = null) => <span className={dat === false ? 'text-bad' : ''}>{v == null ? '–' : fmtBand(v)}</span>;

/**
 * VÙNG MỞ DƯỚI HÀNG (Đợt 40c-2, khung v75 `phuLich`): mỗi khối một bảng con có đầu cột riêng, khối không có gì thì không vẽ —
 * điểm (MT gần nhất năm kỹ năng so kỳ vọng; đã thi thì KQ thi thật bốn kỹ năng so Target) · Case đang mở (bấm mở Case) · Lịch sử thi · dòng phụ GVCN, TVV, Test sắp tới.
 * Dữ liệu đã nạp cùng danh sách — không request khi mở; "Xem tất cả" đọc đủ lịch sử (một lần). BPXL: chỉ lịch sử + dòng phụ.
 */
export function VungMo({ r, bpxl, moCase }: { r: HangHien; bpxl: boolean; moCase?: (studentId: number, caseId: number) => void }) {
  const { homNay } = useNgayNghiepVu();
  const c = r.chiTiet, st = r.standing, coKq = r.buoc === 'cho-buoc-tiep' || r.buoc === 'xong';
  const [het, setHet] = useState(false);
  const canDu = het && (r.lsCu || c.soLichSu > c.lichSu.length) && !!r.cycleId;
  const day = useApi<{ dong: DongLichSu[] }>(canDu ? `/hoc-vien-lop/lich-thi/${r.cycleId}/lich-su` : null, [canDu, r.cycleId]);
  const ls = canDu && day.data ? day.data.dong : c.lichSu;
  const kv = st?.expectation ?? null;
  const mon = st?.mode !== 'ratio' || !st.attemptId ? [] : st.khongChiaMon ? (st.tyLeTong != null ? [{ k: t('Tổng'), v: st.tyLeTong * 100 as number | null }] : [])
    : Object.entries(st.skills ?? {}).map(([k, x]) => ({ k: tenMonNgan(st.chuongTrinh, k), v: x.v }));
  const tenMt = <><b>{st?.attemptLabel}</b>{c.mtTuan && <span className="text-dim"> {tuanLich(c.mtTuan, homNay)}</span>}</>;
  const kq = r.kq;
  const diem = bpxl ? null : coKq ? kq && !kq.khongThi && kq.ovr != null && (
    <Bang ten={t('KQ thi thật')} khung={false} the375={false} cot={[{ key: 'moc', nhan: t('KQ thi thật'), kieu: 'ten', rong: 96 }, ...['Overall', ...(kq.kn ? ['L', 'R', 'W', 'S'] : [])].map((k): CotBang => ({ key: k, nhan: k, kieu: 'so', rong: k === 'Overall' ? 72 : 44 }))]} deu
      hang={[kq]} khoa={() => 0} oCua={(_, x) => (x.key === 'moc' ? (r.sauThi.ngayThi ?? r.lichThi.ngay ? ngayNgan((r.sauThi.ngayThi ?? r.lichThi.ngay)!) : '–') : x.key === 'Overall' ? <OvrDau v={kq.ovr!} dat={kq.dat} /> : so(kq.kn![x.key as 'L']))} />
  ) : c.kn ? (
    <Bang ten={t('MT gần nhất')} khung={false} the375={false} deu cot={[{ key: 'moc', nhan: t('MT gần nhất'), kieu: 'ten', rong: 116 }, { key: 'kv', nhan: t('Kỳ vọng'), kieu: 'so', rong: 66 }, { key: 'Overall', nhan: 'Overall', kieu: 'so', rong: 72 },
      ...KN5.map((k): CotBang => ({ key: k, nhan: k, kieu: 'so', rong: 44 }))]}
      hang={[c.kn]} khoa={() => 0} oCua={(kn, x) => (x.key === 'moc' ? tenMt : x.key === 'kv' ? <span className="text-dim">{kv == null ? '–' : fmtBand(kv)}</span>
        : x.key === 'Overall' ? (st?.overall == null ? '–' : <OvrDau v={st.overall} dat={datKv(st.overall, kv, r.kck)} />) : so(kn[x.key as 'L'], datKv(kn[x.key as 'L'], kv, r.kck)))} />
  ) : mon.length > 0 && (
    <Bang ten={t('MT gần nhất')} khung={false} the375={false} deu cot={[{ key: 'moc', nhan: t('MT gần nhất'), kieu: 'ten', rong: 116 }, ...mon.map((m): CotBang => ({ key: m.k, nhan: m.k, kieu: 'so', rong: 60 }))]}
      hang={[mon]} khoa={() => 0} oCua={(ds, x) => { if (x.key === 'moc') return tenMt; const m = ds.find((y) => y.k === x.key)!; return <span className={lopMuc(mucDiemThuong(m.v == null ? null : m.v / 100, st?.nguong, st?.mocNguong))}>{chuPhanTram(m.v)}</span>; }} />
  );
  const cases = !bpxl && !coKq && c.caseMo.length > 0 && (
    <Bang ten={t('Case đang mở')} khung={false} the375={false} deu cot={[{ key: 'kn', nhan: t('Case đang mở'), kieu: 'ten', rong: 96 }, { key: 'pa', nhan: t('Phương án'), kieu: 'chu', rong: 90 }, ...(moCase ? [{ key: 'mo', nhan: '', kieu: 'nut', rong: 24 } as CotBang] : [])]}
      hang={c.caseMo} khoa={(x) => x.id} onHang={moCase && ((x) => moCase(r.studentId, x.id))}
      oCua={(x, k) => (k.key === 'kn' ? <><b>{x.kyNang ?? 'Case'}</b>{x.sos != null && <> <NhanS muc={x.sos} /></>}</> : k.key === 'pa' ? (x.soPa ? t('{n} PA', { n: x.soPa }) : <span className="text-bad">{t('Chưa có PA')}</span>) : <span aria-hidden className="text-dim">›</span>)} />
  );
  const lichSu = ls.length > 0 && (
    <div>
      <Bang ten={t('Lịch sử thi')} khung={false} the375={false} deu cot={[{ key: 'ngay', nhan: t('Ngày'), kieu: 'ten', rong: 82 }, { key: 'viec', nhan: t('Lịch sử thi'), kieu: 'chu', linhHoat: true }, { key: 'ai', nhan: t('Người'), kieu: 'chu', rong: 130 }]}
        hang={ls} khoa={(x) => ls.indexOf(x)} oCua={(x, k) => (k.key === 'ngay' ? <span className="text-dim" title={lucNgan(x.luc)}>{ngayNgan(x.luc)}</span> : k.key === 'viec' ? chuLs(x) : <span className="text-dim">{x.ai ?? '–'}</span>)} />
      {!canDu && (r.lsCu || c.soLichSu > ls.length) && <button type="button" className={`${btnLink} mt-2 text-sm`} onClick={() => setHet(true)}>{r.lsCu ? t('Xem tất cả') : t('Xem tất cả {n}', { n: c.soLichSu })}</button>}
      {canDu && day.loading && <p className="m-0 mt-2 text-sm text-dim">{t('Đang tải')}…</p>}
      {canDu && day.error && <LoiTaiNho chu={dich(day.error.message)} onRetry={day.reload} className="mt-2" />}
    </div>
  );
  const phu: [string, string][] = [[t('GVCN'), r.gvcn ?? t('Chưa có')], [t('TVV'), r.tvv ?? t('Chưa có')], ...(!coKq && r.buoc !== 'cho-kq' && c.sapToi ? [[t('Test sắp tới'), `${c.sapToi.luot} · ${tuanLich(c.sapToi.tuan, homNay)}`] as [string, string]] : [])];
  const khoi = [diem, cases, lichSu].filter(Boolean).length;
  return (
    <div className="hvl-mo lt-vung">
      {khoi > 0 && <div className="lt-khoi" data-so={khoi} data-kq={coKq || undefined}>{diem || null}{cases || null}{lichSu || null}</div>}
      <dl>{phu.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    </div>
  );
}
