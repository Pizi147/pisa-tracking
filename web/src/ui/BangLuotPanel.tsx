import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import { KhungPanel } from './KhungPanel.tsx';
import { BangSoPanel, type CotSo } from './BangSoPanel.tsx';
import { useDienThoai } from './TheDong.tsx';
import { lopKq } from './BieuTuong.tsx';
import { NutLuat } from './NutLuat.tsx';
import { Bang } from './Bang.tsx';
import { ODiem } from './ODiem.tsx';
import { OTuanDay } from './TuanDayGv.tsx';
import { HangTab } from './HangTab.tsx';
import { XemThem, useXemThem } from './PhanTrang.tsx';
import { ErrorState, Skeleton } from './ui.tsx';
import { BadgeMo, OHuyTheoMa, OTrong, CHIP_SOS, DauQuaHan, LOP_MUC_HAN } from './Nhan.tsx';
import { ChipSos } from './ChipSos.tsx';
import { Han } from './Han.tsx';
import { useNgayNghiepVu } from './ngayNghiepVu.ts';
import { useSession } from '../lib/session.tsx';
import { fmtBand } from '../lib/format.ts';
import type { ApiError } from '../lib/api.ts';
import {
  KN_LUOT_BANG, O_TRONG, bacDu, chuPhanTram, tiSo, NHAN_KN_LUOT, OUTCOME_MARK, TAB_VIEC_HAN, TAB_VIEC_HAN_LABEL, OUTCOME_TONE, dongTieuChi, duongDotTest, duongHoSoHocVien, khoangTuUrl, mucHan, nhanKhoang, ngay, NHOM_SO_TRUOC, nhomSoTruoc, outcomeLabelFor, tuanLich,
  type DinhNghiaCot, type DongBaiThuong, type DongPa, type DongViecHan, type TabViecHan, type DongViPham, type DongViPhamEm, type DongViPhamLop, type TrangThaiVp, type DongLuotDiem, type DongTangGiam, type DongThiThatBang, type KnThiBang, type EntrySkill, type KieuBangLuot, type KnLuot, type NhomSoTruoc, type ODiemLuot, type DongSoTruoc,
} from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { chuLamMuon } from '@shared/i18n/chuTre.ts';
import { KhungGiuHop, NutDiemMt, OChuaChamMt } from '../modules/fasttrack/NutDiemMt.tsx';

/** Cột bảng lượt → ô `assessment_scores` (N120: mở hộp chấm). */
const O_KY_NANG: Record<KnLuot, string> = { l: 'listening', r: 'reading', w1: 'writing1', w2: 'writing2', s: 'speaking' };

export type { DongLuotDiem, DongTangGiam, ODiemLuot } from '@shared/domain/index.ts';
type DongBang = {
  id: number; luotDiem?: DongLuotDiem; tangGiam?: DongTangGiam; baiThuong?: DongBaiThuong; thiThat?: DongThiThatBang; ketQua?: 'dat' | 'chua';
  viPham?: DongViPham; viPhamEm?: DongViPhamEm; viPhamLop?: DongViPhamLop; pa?: DongPa; dongViec?: DongViecHan; soTruoc?: DongSoTruoc;
};
export type DuLieuBangLuot = {
  n: number; rows: DongBang[]; bangLuot?: boolean; kieu?: KieuBangLuot; knNhan?: string | null; cachTinh?: string | null;
  /** `bai-thuong`: ngưỡng đạt chung (%) — đầu panel "đạt từ 70 % mỗi môn"; null = các lớp khác ngưỡng. */
  nguong?: number | null;
  /** Có khoá mà null = mọi chi nhánh; KHÔNG có khoá (hồ sơ GV, Tổng quan) = không ghi chi nhánh. */
  chiNhanh?: string | null;
  /** THI-THAT (C3): dòng đếm do máy chủ ghi ("6 / 11 HV Fail · 55 % theo tuần dạy") thay "n HV". */
  dem?: string | null;
};

const KN = Object.keys(NHAN_KN_LUOT) as KnLuot[];

/**
 * NHÓM DÒNG TRONG PANEL (chủ SP 29/11): danh sách có điểm theo LỚP, việc theo LOẠI VIỆC… — dòng nhóm là dòng giả của `Bang` (`hang-nhom-lop`, không bấm).
 * Sắp theo nhóm TRƯỚC khi cắt "Xem thêm" (nhóm không bị chẻ), chèn dòng nhóm SAU khi cắt (đếm trên cả tập). Chỉ có một nhóm → không dòng nhóm (trừ `luon`).
 */
type NhomLop = { nhomLop: string; n: number; don: string; id: string };
const laNhom = (h: unknown): h is NhomLop => typeof h === 'object' && h !== null && 'nhomLop' in h;
const SO_LOP = (a: string, b: string) => a.localeCompare(b, 'vi', { numeric: true });
function nhomHoa<H>(ds: H[], khoa: (h: H) => string, nhan: (k: string) => string, don: (n: number) => string, thuTu: (a: string, b: string) => number = SO_LOP, luon = false) {
  const dem = new Map<string, number>();
  for (const h of ds) dem.set(khoa(h), (dem.get(khoa(h)) ?? 0) + 1);
  const co = luon || dem.size > 1;
  const xep = co ? [...ds].sort((a, b) => thuTu(khoa(a), khoa(b))) : ds;   // sort ổn định: trong nhóm giữ thứ tự máy chủ
  const chen = (hang: H[]): (H | NhomLop)[] => (!co ? hang : hang.flatMap((h, i) => {
    const k = khoa(h);
    return i > 0 && khoa(hang[i - 1]) === k ? [h] : [{ nhomLop: nhan(k), n: dem.get(k)!, don: don(dem.get(k)!), id: `nhom:${k}` }, h];
  }));
  return { xep, chen, co };
}
const nhanNhomLop = (h: NhomLop) => <span className="whitespace-nowrap text-[13px] font-bold text-[color:var(--text)]">{h.nhomLop} <span className="font-medium text-faint">· {h.don}</span></span>;
/** Phần chung của `Bang` cho dòng nhóm: ô đầu ghi nhãn, ô khác trống, không dòng phụ, không bấm. */
const phuNhom = <H,>(cot0: string, o?: (h: H, c: DinhNghiaCot) => ReactNode, phu?: (h: H, c: DinhNghiaCot) => ReactNode) => ({
  oCua: (h: H | NhomLop, c: DinhNghiaCot): ReactNode => (laNhom(h) ? (c.key === cot0 ? nhanNhomLop(h) : null) : o?.(h, c)),
  phuCua: (h: H | NhomLop, c: DinhNghiaCot): ReactNode => (laNhom(h) || phu === undefined ? null : phu(h, c)),
  lopHang: (h: H | NhomLop) => (laNhom(h) ? 'hang-nhom-lop' : ''),
  khoa: (h: H | NhomLop): string | number => (laNhom(h) ? h.id : (h as unknown as { id: number }).id),
});
/** Link chữ thường (U08-6): rê / focus mới báo. */
const LINK = 'rounded-sm text-[color:var(--text)] di-trang';
/** Nền nhấn của ô kỹ năng GV phụ trách (dòng Đạt kỳ vọng Test của Phân tích GV — như viền `.dd .k.cua` của panel cũ). */
const CUA = 'inline-block rounded border-2 border-[color:var(--accent)] bg-[color:var(--accent-soft)] px-1';

/** Chữ hộp chi tiết của một ô: W / S "TA 5.5 · CC 5 · … → 5.5" (`dongTieuChi`, U03); L / R "17/40 câu". Không có → null (ô không bấm). */
function chuChiTiet(kn: KnLuot, o: ODiemLuot): string | null {
  if (!o) return null;
  const tc = dongTieuChi(KN_LUOT_BANG[kn] as EntrySkill, o.tc);
  if (tc) return `${tc.map(([k, v]) => `${k} ${v}`).join(' · ')} → ${fmtBand(o.v)}`;
  return o.raw ? t('{a}/{b} câu', { a: o.raw[0], b: o.raw[1] }) : null;
}

/**
 * Ô điểm bấm được (mockup v13 A1 — điện thoại: vùng bấm nới ra ≥ 44 px bằng `::after`, không đổi bố cục) `.o-d` / `.hop-tc`): ô có tiêu chí / số câu là `button aria-expanded`; bấm mở hộp nhỏ ngay dưới ô (portal, không bị khung cuộn
 * của bảng cắt). Esc / bấm ra ngoài / cuộn → đóng; Esc không đóng panel (`preventDefault`). Ô chỉ có band → chỉ số, không nút.
 */
function ODiemO({ kn, o, nhan }: { kn: KnLuot; o: ODiemLuot; nhan: string }) {
  const [cho, setCho] = useState<CSSProperties | null>(null);
  const nut = useRef<HTMLButtonElement>(null);
  const hop = useRef<HTMLSpanElement>(null);
  const idHop = useId();
  useEffect(() => {
    if (!cho) return;
    const ngoai = (e: Event) => { if (!nut.current?.contains(e.target as Node) && !hop.current?.contains(e.target as Node)) setCho(null); };
    const cuon = (e: Event) => { if (!hop.current?.contains(e.target as Node)) setCho(null); };
    document.addEventListener('pointerdown', ngoai);
    window.addEventListener('scroll', cuon, true);
    return () => { document.removeEventListener('pointerdown', ngoai); window.removeEventListener('scroll', cuon, true); };
  }, [cho]);
  const diem = <ODiem so={o ? fmtBand(o.v) : null} kq={o?.kq ?? null} nhan={nhan} />;
  const chu = chuChiTiet(kn, o);
  if (!chu) return diem;
  const mo = () => {
    if (cho) { setCho(null); return; }
    const r = nut.current!.getBoundingClientRect();
    setCho({ top: r.bottom + 8, left: Math.max(8, Math.min(r.left - 6, window.innerWidth - 328)) });
  };
  return (
    <>
      <button ref={nut} type="button" aria-expanded={!!cho} aria-controls={cho ? idHop : undefined} aria-label={`${nhan} ${fmtBand(o!.v)} · ${o!.raw && !o!.tc ? t('số câu') : t('điểm thành phần')}`}
        onClick={mo} onKeyDown={(e) => { if (e.key === 'Escape' && cho) { e.preventDefault(); setCho(null); } }}
        className="relative -mx-1.5 -my-0.5 cursor-pointer appearance-none after:absolute after:-inset-x-1 after:-inset-y-3 after:content-[''] sm:after:hidden rounded-md border border-transparent bg-transparent px-1.5 py-0.5 hover:border-[color:var(--line-strong)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--accent)] aria-expanded:border-[color:var(--accent)] aria-expanded:bg-[color:var(--surface)] aria-expanded:shadow-[0_0_0_1px_var(--accent)]">
        {diem}
      </button>
      {cho && createPortal(
        <span ref={hop} id={idHop} role="dialog" aria-label={nhan} style={cho}
          className="fixed z-[60] max-w-[320px] whitespace-nowrap rounded-lg border bg-[color:var(--surface)] px-3 py-2 text-left text-[13px] font-semibold tabular-nums text-[color:var(--text)] shadow-xl [border-color:var(--line-strong)]">
          {chu}
        </span>,
        document.body,
      )}
    </>
  );
}

/** Nhãn đầu panel theo nơi gọi (mockup v13: "SỐ · TEST + SOS", "SỐ · BÁO CÁO HV"). */
export function loaiBangLuot(nguon: string): string {
  if (nguon.startsWith('/phan-tich/tong-hop')) return t('Số · Test + SOS');
  if (nguon.startsWith('/phan-tich/bao-cao')) return t('Số · Báo cáo HV');
  if (nguon.startsWith('/phan-tich/giao-vien')) return t('Số · Phân tích GV');
  if (nguon.startsWith('/phan-tich/y-thuc')) return t('Số · Ý thức');
  if (nguon.startsWith('/phan-tich/hieu-qua-pa')) return t('Số · Hiệu quả PA');
  if (nguon.startsWith('/phan-tich/ky-nang-pa')) return t('Số · Kỹ năng và phương án');
  if (nguon.startsWith('/tong-quan/chi-nhanh-v2')) return t('Số · Chi nhánh');
  if (nguon.startsWith('/phan-tich/thi-that')) return /[?&]o=gv:/.test(nguon) ? t('Số · Thi thật · theo GV') : t('Số · Thi thật');
  return t('Báo cáo · chỉ đọc');
}

/**
 * PANEL BẢNG CÓ ĐIỂM (U08-2 → PT-PANEL, mockup v13 A1 / A1m / A2). Chỉ đọc. Đầu: loại · tiêu đề ô · "chi nhánh · Fast Track · dữ liệu đến dd/mm" → "n lượt · m HV" →
 * (tab Chưa đạt · Đạt khi dòng có kết luận) → bảng; "Cách tính" = ⓘ ở dòng tiêu đề.
 *   · `luot`: Học viên · Lớp · MT · L R W1 W2 S · OVR · Kỳ vọng — ô ✓ / ✗ (`ODiem`), ô có tiêu chí / số câu bấm mở hộp; cột `knNhan` nền nhấn.
 *   · `tang-giam`: Học viên · Lớp · (Kỹ năng) · Trước · Sau · Chênh · Kỳ vọng.
 *   · `so-truoc` (N426, khung v68): Học viên · MT trước · SOS · OVR · Kỳ vọng · Thiếu, chia nhóm (`NHOM_SO_TRUOC`).
 *   · `thi-that` (v13 C2 / C3): Học viên · Lớp · Ngày thi · L R W S · OVR · Target (+ Tuần dạy ở panel GV) — ô so Target overall, chỉ band (không hộp);
 *     kỹ năng lấy lại khi thi lại một kỹ năng: mờ "↺".
 * < 640 px: thẻ (A1m) — tên + "Kỳ vọng x" phải · lớp · MT · lưới 6 ô điểm.
 */
/** Sổ nghĩa vụ (PR-2): 3 trạng thái của dòng việc / bài — thứ tự tab (Chưa làm đầu). */
const TT_VIEC = ['chua', 'muon', 'dung'] as const;
type TrangThaiViec = (typeof TT_VIEC)[number];
const ttViec = (v: Pick<DongViecHan, 'trangThai' | 'mo' | 'dung'>): TrangThaiViec => v.trangThai ?? (v.mo ? 'chua' : v.dung ? 'dung' : 'muon');

export function BangLuotPanel({ tieuDe, loai = t('Số · Test + SOS'), data, loading, error, reload, onDong, nguon }: {
  tieuDe: string; loai?: string; data: DuLieuBangLuot | null; loading: boolean; error: ApiError | null; reload: () => void; onDong: () => void;
  /** Đường đọc của panel — biết panel là của GV nào (`gv=` / `/giao-vien/:id/`). */
  nguon?: string;
}) {
  const { homNay } = useNgayNghiepVu();
  const dienThoai = useDienThoai();
  const { session } = useSession();
  const navigate = useNavigate();
  /* KIEM-TAY-1011: QL mở số của GV khác — nhóm Chưa làm ghi "Bài của GV"; "Bài của bạn" chỉ khi panel là của chính người xem. */
  const gvPanel = Number((nguon && (/[?&]gv=(\d+)/.exec(nguon) ?? /^\/giao-vien\/(\d+)\//.exec(nguon))?.[1]) ?? NaN);
  const nhanBaiRieng = Number.isFinite(gvPanel) && gvPanel !== session?.user?.id ? t('Bài của GV') : t('Bài của bạn');
  const tg = data?.kieu === 'tang-giam';
  const tt = data?.kieu === 'thi-that';
  const bt = data?.kieu === 'bai-thuong';
  const vpk = data?.kieu === 'vi-pham', pak = data?.kieu === 'pa';
  const knNhan = data?.knNhan ?? null;
  /* PT-a (XM-1): `sc=1` = hàng chân "S chéo chung" của Phân tích › Giáo viên — chỉ dòng S chéo chung của nguồn (cùng tập với số ở ô). */
  const chiSc = new URLSearchParams(nguon?.split('?')[1] ?? '').get('sc') === '1';
  const goc = (data?.rows ?? []).filter((r) => !chiSc || r.dongViec?.sChung);
  const soChua = goc.filter((r) => r.ketQua === 'chua').length, soDat = goc.filter((r) => r.ketQua === 'dat').length;
  const coTab = !tt && soChua > 0 && soDat > 0;   // SO-720: thi thật không tab — một bảng, Chưa đạt lên đầu
  const [tabChon, setTab] = useState<'chua' | 'dat' | null>(null);
  /* Mở sẵn tab của CON SỐ vừa bấm (chủ SP / v24 mục 4): ô "Đạt …" (% Đạt MT, Đạt kỳ vọng) → tab Đạt; còn lại → Chưa đạt. */
  const tab = tabChon ?? (/^Đạt/.test(tieuDe) && soDat > 0 ? 'dat' : 'chua');
  /*
   * DEM-QUA-HAN b (chủ SP 06/11, chốt: "việc đang quá hạn ưu tiên hiện lên, còn việc đã làm rồi cho hẳn sang 1 tab"): tab loại / tuyến việc CHỈ chứa việc còn mở
   * đang quá hạn (số tab = số quá hạn, rỗng ẩn) + tab cuối "Đã làm n" (mọi việc đã làm trong kỳ). Mặc định: tab loại đầu tiên có việc quá hạn, không có thì "Đã làm".
   * Panel Chấm Test: "Quá hạn chưa chấm n" · "Đã nhập n".
   */
  /*
   * SỔ NGHĨA VỤ (PR-2, spec 1.7): 3 tab theo trạng thái — Chưa làm · Làm muộn · Đúng hạn (rỗng ẩn), mặc định tab đầu có dòng (Chưa làm trước). Thay tab loại việc +
   * "Đã làm" (DEM-QUA-HAN b): loại việc ghi ở dòng phụ. Dòng không có `trangThai` (panel cũ) suy từ `mo` / `dung`.
   */
  const vk = data?.kieu === 'viec';
  /* PTA rà #1292: luôn đủ 3 tab (tab 0 mờ, cùng vị trí mọi GV); mặc định tab đầu có dòng. */
  const tabsViec: readonly TrangThaiViec[] = vk && goc.length ? TT_VIEC : [];
  const [tabViecChon, setTabViec] = useState<TrangThaiViec | null>(null);
  /* PT-SO-LOI: ô số của một trạng thái (`tt=` trong nguồn — Phân tích › Giáo viên; % đúng hạn ở Tổng quan / hồ sơ GV) mở thẳng tab đó khi tab có dòng
     (% 0 → không mở tab rỗng); không thì tab đầu có dòng. */
  const coDong = (k: TrangThaiViec) => goc.some((r) => r.dongViec && ttViec(r.dongViec) === k);
  const ttNguon = new URLSearchParams(nguon?.split('?')[1] ?? '').get('tt') as TrangThaiViec | null;
  const tabDau = ttNguon && tabsViec.includes(ttNguon) && coDong(ttNguon) ? ttNguon : null;
  const tabViec = tabViecChon && tabsViec.includes(tabViecChon) ? tabViecChon
    : tabDau ?? tabsViec.find(coDong) ?? tabsViec[0] ?? null;
  const loc = vk ? goc.filter((r) => r.dongViec && ttViec(r.dongViec) === tabViec)
    : coTab ? goc.filter((r) => r.ketQua === tab) : goc;
  /* B13 (audit-ui 08/11, thay phân trang 10 / 20 / 50): 20 dòng đầu + "Xem thêm" cuối bảng — cắt trên dữ liệu đã nạp, không gọi thêm máy chủ.
     Số "n lượt · m HV" tính trên cả tab. */
  const pt = useXemThem(loc.length, `${tieuDe}|${tab}|${tabViec ?? ''}`);

  /* DEM-QUA-HAN: dòng việc cả lớp (Bàn giao, Phối hợp SOS…) không có em — tên trơn. */
  const lkHv = (id: number, ten: string) => (id ? <Link className={`font-semibold ${LINK}`} to={duongHoSoHocVien(id)}>{ten}</Link> : <b className="font-semibold">{dich(ten)}</b>);
  const lkLop = (classId: number | null, lop: string) => (classId ? <Link className="rounded-sm text-dim di-trang" to={`/hoc-vien/lop/${classId}`}>{lop}</Link> : <span className="text-dim">{lop}</span>);
  const lkMt = (attemptId: number, mt: number, dam = true) => <Link className={`${dam ? 'font-semibold' : ''} ${LINK}`} to={duongDotTest({ id: attemptId, kind: 'mock' })}>MT{mt}</Link>;
  const kv = (v: number | null) => <span className="tabular-nums text-dim">{v === null ? O_TRONG : fmtBand(v)}</span>;

  /* ---------- kiểu 'luot' ---------- */
  const tatL = loc.flatMap((r) => (r.luotDiem ? [{ id: r.id, ...r.luotDiem }] : []));
  type HL = (typeof tatL)[number];
  const nhL = nhomHoa(tatL, (h) => h.lop || O_TRONG, (k) => k, (n) => t('{n} lượt', { n }));   // điểm MT: nhóm theo LỚP
  const hangL = nhL.chen(pt.cat(nhL.xep));
  const cotL: DinhNghiaCot[] = [
    /* Rộng cột theo mockup v13 A1 (panel 820, ô 14 — `day`, thang lưới điểm G13). */
    { key: 'ten', nhan: t('Học viên'), kieu: 'ten', rong: 170 }, { key: 'mt', nhan: 'MT', kieu: 'chu', rong: 104 },
    ...KN.map((k): DinhNghiaCot => (NHAN_KN_LUOT[k] === knNhan ? { key: k, nhan: NHAN_KN_LUOT[k], kieu: 'noi-bat', rong: 58, sang: true } : { key: k, nhan: NHAN_KN_LUOT[k], kieu: 'diem', rong: 58 })),
    { key: 'ovr', nhan: 'OVR', kieu: 'diem', rong: 62, tach: true }, { key: 'kv', nhan: t('Kỳ vọng'), kieu: 'so', rong: 72 },
  ];
  const oDiemL = (h: HL, k: KnLuot) => {
    /* N120 (chủ SP 02/12): ô có điểm mở CÙNG hộp chấm MT (điểm thành phần, nhận xét + Dịch; sửa nếu có quyền) — thay hộp nhỏ chỉ có điểm thành phần. */
    const v = h.kn[k];
    const o = v
      ? <NutDiemMt attemptId={h.attemptId} skill={O_KY_NANG[k]} nhan={`MT${h.mt} · ${NHAN_KN_LUOT[k]} ${fmtBand(v.v)}`}><ODiem so={fmtBand(v.v)} kq={v.kq} nhan={NHAN_KN_LUOT[k]} /></NutDiemMt>
      : h.huyKn?.[k] === 3 ? <OChuaChamMt attemptId={h.attemptId} skill={O_KY_NANG[k]} nhan={`MT${h.mt} · ${NHAN_KN_LUOT[k]}`} />   // N484
      : h.huyKn?.[k] !== undefined ? <OHuyTheoMa ma={h.huyKn[k]} />   // N314
      : <ODiemO kn={k} o={v} nhan={NHAN_KN_LUOT[k]} />;
    return h.knCua?.includes(k) ? <span className={CUA}>{o}</span> : o;
  };
  const oL = (h: HL, c: DinhNghiaCot): ReactNode => {
    if (c.key === 'ten') return lkHv(h.studentId, h.ten);
    if (c.key === 'lop') return lkLop(h.classId, h.lop);
    if (c.key === 'mt') return lkMt(h.attemptId, h.mt);   // mã tuần ở dòng phụ dưới MTn (`phuL`) — đọc đủ "W4 AUG", không cắt "…" (PTA rà #976)
    if (c.key === 'ovr') return <ODiem so={h.ovr ? fmtBand(h.ovr.v) : null} kq={h.ovr?.kq ?? null} nhan="OVR" />;
    if (c.key === 'kv') return kv(h.kyVong);
    return oDiemL(h, c.key as KnLuot);
  };
  /* A1m: thẻ 375 — tên + Kỳ vọng phải; lớp · MT; lưới L R W1 W2 S OVR (cột đang xét nền nhấn). */
  const theL = (h: HL) => (
    <div className="grid gap-1.5">
      <div className="flex items-baseline gap-2 text-[14px]">{lkHv(h.studentId, h.ten)}
        <span className="ml-auto whitespace-nowrap text-[13px] text-dim">{t('Kỳ vọng')} <b className="text-[14px] font-semibold tabular-nums text-[color:var(--text)]">{h.kyVong === null ? O_TRONG : fmtBand(h.kyVong)}</b></span>
      </div>
      <div className="flex flex-wrap gap-x-3 text-[14px]">{lkLop(h.classId, h.lop)}<span className="whitespace-nowrap">{lkMt(h.attemptId, h.mt)} <span className="text-[13px] text-faint">{tuanLich(h.tuan, homNay)}</span></span></div>
      <div className="mt-1 grid grid-cols-6 gap-x-1.5">
        {[...KN, 'ovr' as const].map((k) => (
          <span key={k} className={`grid gap-0.5 ${NHAN_KN_LUOT[k as KnLuot] === knNhan ? '-mx-1 -my-0.5 rounded-md bg-[color:var(--accent-soft)] px-1 py-0.5' : ''}`}>
            <span className="text-[13px] font-medium text-slate-400">{k === 'ovr' ? 'OVR' : NHAN_KN_LUOT[k]}</span>
            {k === 'ovr' ? oL(h, cotL[cotL.length - 2]) : oDiemL(h, k)}
          </span>
        ))}
      </div>
    </div>
  );

  /* ---------- kiểu 'tang-giam' ---------- */
  const tatT = loc.flatMap((r) => (r.tangGiam ? [{ id: r.id, ...r.tangGiam }] : []));
  /* SO-720: Tiến bộ → tab Tăng · Giữ · Giảm, mở sẵn tab của CON SỐ ("↑ Tăng" · "Giảm" ở tiêu đề; ô % tiến bộ → Tăng). Số ở đầu panel vẫn là cả tập. */
  const huongT = (h: { chenh: number }) => (h.chenh > 0 ? 'tang' : h.chenh < 0 ? 'giam' : 'giu') as 'tang' | 'giu' | 'giam';
  const soT = { tang: tatT.filter((h) => huongT(h) === 'tang').length, giu: tatT.filter((h) => huongT(h) === 'giu').length, giam: tatT.filter((h) => huongT(h) === 'giam').length };
  const coTabT = tg && (Object.values(soT).filter((n) => n > 0).length > 1);
  const [tabTChon, setTabT] = useState<'tang' | 'giu' | 'giam' | null>(null);
  const tabT0 = /Giảm/.test(tieuDe) ? 'giam' : /Giữ/.test(tieuDe) ? 'giu' : 'tang';
  const tabT = tabTChon ?? (soT[tabT0] > 0 ? tabT0 : soT.tang ? 'tang' : soT.giu ? 'giu' : 'giam');
  const tatTHien = coTabT ? tatT.filter((h) => huongT(h) === tabT) : tatT;
  type HT = (typeof tatT)[number];
  const nhT = nhomHoa(tatTHien, (h) => h.lop || O_TRONG, (k) => k, (n) => t('{n} lượt', { n }));   // Tiến bộ: nhóm theo LỚP
  const hangT = nhT.chen(pt.cat(nhT.xep));
  const cotT: DinhNghiaCot[] = [
    { key: 'ten', nhan: t('Học viên'), kieu: 'ten', rong: 190 },
    ...(knNhan ? [] : [{ key: 'kn', nhan: t('Kỹ năng'), kieu: 'chu', rong: 80 } as DinhNghiaCot]),
    { key: 'truoc', nhan: t('Trước'), kieu: 'chu', rong: 110 }, { key: 'sau', nhan: t('Sau'), kieu: 'chu', rong: 130 },
    { key: 'chenh', nhan: t('Chênh'), kieu: 'so', rong: 76 }, { key: 'kv', nhan: t('Kỳ vọng'), kieu: 'so', rong: 76 },
  ];
  const chenh = (v: number) => (
    <span className={`font-semibold tabular-nums ${v > 0 ? 'text-ok' : v < 0 ? 'text-bad' : 'text-dim'}`}>{v > 0 ? `+${fmtBand(v)}` : v < 0 ? `−${fmtBand(-v)}` : '0'}</span>
  );
  const tenT = (h: HT) => lkHv(h.xemHoSo === false ? 0 : h.studentId, h.ten);
  const oT = (h: HT, c: DinhNghiaCot): ReactNode => {
    if (c.key === 'ten') return tenT(h);
    if (c.key === 'lop') return lkLop(h.classId, h.lop);
    if (c.key === 'kn') return <b className="font-semibold">{h.kn}</b>;
    if (c.key === 'truoc') return <span className="whitespace-nowrap">{h.xemHoSo === false ? <span className="text-dim">MT{h.truoc.mt}</span> : lkMt(h.truoc.attemptId, h.truoc.mt, false)} <b className="ml-1 font-semibold tabular-nums">{fmtBand(h.truoc.v)}</b></span>;
    if (c.key === 'sau') return <span className="inline-flex items-baseline gap-2 whitespace-nowrap">{lkMt(h.attemptId, h.sau.mt, false)}<ODiem so={fmtBand(h.sau.v)} kq={h.sau.kq} nhan={h.kn} /></span>;
    if (c.key === 'chenh') return chenh(h.chenh);
    return kv(h.kyVong);
  };
  const theT = (h: HT) => (
    <div className="grid gap-1">
      <div className="flex items-baseline gap-2 text-[14px]">{tenT(h)}
        <span className="ml-auto whitespace-nowrap text-[13px] text-dim">{t('Kỳ vọng')} <b className="text-[14px] font-semibold tabular-nums text-[color:var(--text)]">{h.kyVong === null ? O_TRONG : fmtBand(h.kyVong)}</b></span>
      </div>
      <div className="text-[14px]">{lkLop(h.classId, h.lop)}{!knNhan && <> · <b className="font-semibold">{h.kn}</b></>}</div>
      <div className="flex flex-wrap items-baseline gap-x-2 text-[14px]">{oT(h, { key: 'truoc', nhan: '', kieu: 'chu' })}<span aria-hidden className="text-faint">→</span>{oT(h, { key: 'sau', nhan: '', kieu: 'chu' })}<span className="ml-auto">{chenh(h.chenh)}</span></div>
    </div>
  );

  /* ---------- kiểu 'so-truoc' (N426, khung v68): MT này so với MT liền trước, chia nhóm theo mức SOS ---------- */
  const st = data?.kieu === 'so-truoc';
  const tatS = loc.flatMap((r) => (r.soTruoc && r.luotDiem ? [{ ...r.luotDiem, id: r.id, truoc: r.soTruoc, nhom: nhomSoTruoc(r.soTruoc, r.luotDiem.ovr?.v ?? null) }] : []));
  type HTruoc = (typeof tatS)[number];
  const thuTuS = Object.keys(NHOM_SO_TRUOC);
  const nhS = nhomHoa(tatS, (h) => h.nhom, (k) => dich(NHOM_SO_TRUOC[k as NhomSoTruoc]), String, (a, b) => thuTuS.indexOf(a) - thuTuS.indexOf(b), true);
  /* Rộng cột do `.bang-st` đặt (index.css); số ở đây chỉ là bề rộng tối thiểu, chừa chỗ cho thanh cuộn của panel. */
  const cotS: DinhNghiaCot[] = [
    { key: 'ten', nhan: t('Học viên'), kieu: 'ten', rong: 168 }, { key: 'mt', nhan: t('MT trước'), kieu: 'chu', rong: 112 }, { key: 'sos', nhan: 'SOS', kieu: 'chu', rong: 156 },
    { key: 'ovr', nhan: 'OVR', kieu: 'chu', rong: 127 }, { key: 'kv', nhan: t('Kỳ vọng'), kieu: 'so', rong: 74 }, { key: 'thieu', nhan: t('Thiếu'), kieu: 'so', rong: 64 },
  ];
  const mucS = (muc: number) => (muc ? <ChipSos muc={muc} tinh /> : <span className={`${CHIP_SOS} border border-kq-vuot/60 text-kq-vuot`}>{t('Đạt')}</span>);
  const oS = (h: HTruoc, c: DinhNghiaCot): ReactNode => {
    if (c.key === 'ten') return lkHv(h.studentId, h.ten);
    if (c.key === 'mt') return lkMt(h.truoc.attemptId, h.truoc.mt);
    if (c.key === 'sos') return h.truoc.muc === h.truoc.mucSau ? mucS(h.truoc.muc)
      : <span className="inline-flex items-center gap-[7px]">{mucS(h.truoc.muc)}<span className="text-faint">→</span>{mucS(h.truoc.mucSau)}</span>;
    const sau = h.ovr?.v ?? null, cu = h.truoc.ovr;
    if (c.key === 'ovr') {
      const lech = sau !== null && cu !== null ? sau - cu : null;
      return (
        <span className="whitespace-nowrap tabular-nums">
          <span className="text-dim">{cu === null ? O_TRONG : fmtBand(cu)} →</span>{' '}
          <Link className={`font-bold ${LINK}`} to={duongDotTest({ id: h.attemptId, kind: 'mock' })} title={`MT${h.mt} · ${tuanLich(h.tuan, homNay)}`}>{sau === null ? O_TRONG : fmtBand(sau)}</Link>
          {lech !== null && <span className={`ml-1.5 font-semibold ${lech > 0 ? 'text-kq-vuot' : lech < 0 ? 'text-kq-duoi' : 'text-faint'}`}>{lech > 0 ? '+' : lech < 0 ? '−' : ''}{lech ? fmtBand(Math.abs(lech)) : '0'}</span>}
        </span>
      );
    }
    if (c.key === 'kv') return kv(h.kyVong);
    if (sau === null || h.kyVong === null) return <OTrong />;
    return h.kyVong > sau ? <span className="font-bold tabular-nums text-kq-duoi">{fmtBand(h.kyVong - sau)}</span> : <span className="text-faint">0</span>;
  };
  const nhanS = (h: NhomLop) => <span className="whitespace-nowrap text-[14px] font-semibold text-[color:var(--text)]">{h.nhomLop}<span className="ml-2 tabular-nums text-[color:var(--accent)]">{h.n}</span></span>;
  const theS = (h: HTruoc) => (
    <div className="grid gap-1 text-[14px]">
      <div className="flex items-baseline gap-2">{lkHv(h.studentId, h.ten)}<span className="ml-auto whitespace-nowrap">{oS(h, cotS[3])}</span></div>
      <div className="flex flex-wrap gap-x-3">{lkLop(h.classId, h.lop)}<span className="whitespace-nowrap"><span className="text-dim">{t('MT trước')}</span> {lkMt(h.truoc.attemptId, h.truoc.mt)} <span className="text-[13px] text-faint">{tuanLich(h.truoc.tuan, homNay)}</span></span></div>
      <div className="flex flex-wrap items-center gap-x-3">{oS(h, cotS[2])}<span className="ml-auto text-dim">{t('Kỳ vọng')} {kv(h.kyVong)} · {t('Thiếu')} {oS(h, cotS[5])}</span></div>
    </div>
  );

  /* ---------- kiểu 'thi-that' ---------- */
  const tatH = loc.flatMap((r) => (r.thiThat ? [{ id: r.id, ...r.thiThat }] : []));
  type HH = (typeof tatH)[number];
  const hangH = pt.cat(tatH);
  const coTuan = tatH.some((h) => h.tuan);
  const KN4 = ['l', 'r', 'w', 's'] as const;
  /* "W1" / "W2" (panel GV) tô cột W — thi thật chỉ có một band Writing. */
  const xetH = (k: KnThiBang) => knNhan?.[0]?.toLowerCase() === k;
  const cotH: DinhNghiaCot[] = [
    { key: 'ten', nhan: t('Học viên'), kieu: 'ten', rong: coTuan ? 140 : 170 }, { key: 'lop', nhan: t('Lớp'), kieu: 'chu', rong: 90 }, { key: 'ngay', nhan: t('Ngày thi'), kieu: 'chu', rong: 104 },
    ...KN4.map((k): DinhNghiaCot => (xetH(k) ? { key: k, nhan: k.toUpperCase(), kieu: 'noi-bat', rong: 58, sang: true } : { key: k, nhan: k.toUpperCase(), kieu: 'diem', rong: 58 })),
    { key: 'ovr', nhan: 'OVR', kieu: 'diem', rong: 62, tach: true }, { key: 'tg', nhan: 'Target', kieu: 'so', rong: 66 },
    ...(coTuan ? [{ key: 'tuan', nhan: t('Tuần dạy'), kieu: 'so', rong: 104 } as DinhNghiaCot] : []),
  ];
  const oDiemH0 = (h: HH, k: KnThiBang | 'ovr') => {
    const o = k === 'ovr' ? h.ovr : h.kn[k];
    if (k !== 'ovr' && h.layLai.includes(k) && o) return <span className="whitespace-nowrap tabular-nums text-faint" title={t('lấy từ lần thi trước')}><span aria-hidden>↺ </span><span className="sr-only">{t('lấy từ lần thi trước')} </span>{fmtBand(o.v)}</span>;
    return <ODiem so={o ? fmtBand(o.v) : null} kq={o?.kq ?? null} nhan={k === 'ovr' ? 'OVR' : k.toUpperCase()} />;
  };  /* TL-GV (v20): điểm kỹ năng thi thật = ô hộp → hộp Tuần dạy (GV · số tuần · %), cả ô "↺" (tính tới lần thi có điểm đó). */
  const oDiemH = (h: HH, k: KnThiBang | 'ovr') => (k === 'ovr' || !h.kn[k] ? oDiemH0(h, k)
    : <OTuanDay kn={k} cycleId={h.cycleId} ten={h.ten} target={h.target} nhan={`${k.toUpperCase()} ${fmtBand(h.kn[k]!.v)}`}
      diem={{ l: h.kn.l?.v ?? null, r: h.kn.r?.v ?? null, w: h.kn.w?.v ?? null, s: h.kn.s?.v ?? null, ovr: h.ovr?.v ?? null }}>{oDiemH0(h, k)}</OTuanDay>);

  /* Phân tích V2 (đặc tả 5.2): panel ô "Tổng thể" có chip KCK / WL 2 ở từng em. */
  const chipKckH = (h: HH) => (h.wl2 ? <span className="inline-flex h-[22px] items-center rounded border border-soon-line bg-soon-bg px-[7px] text-xs font-semibold text-soon">WL2</span>
    : h.kck ? <span className="inline-flex h-[22px] items-center rounded border px-[7px] text-xs font-semibold text-dim" style={{ borderColor: 'var(--line-strong)' }}>KCK</span> : null);
  /* 2.1b: đầu panel chia sẵn theo lớp (không phải bấm thêm). */
  const chiaLopH = (() => { const m = new Map<string, number>(); for (const h of tatH) m.set(h.lop || O_TRONG, (m.get(h.lop || O_TRONG) ?? 0) + 1); return m.size > 1 ? [...m] : []; })();
  const tuanH = (h: HH) => (h.tuan ? <span className="whitespace-nowrap tabular-nums text-dim">{chuPhanTram(h.tuan.tong ? (100 * h.tuan.day) / h.tuan.tong : 0)} · {tiSo(h.tuan.day, h.tuan.tong)}</span> : null);
  const oH = (h: HH, c: DinhNghiaCot): ReactNode => {
    if (c.key === 'ten') return <span className="inline-flex items-center gap-1.5">{lkHv(h.studentId, h.ten)}{chipKckH(h)}</span>;
    if (c.key === 'lop') return lkLop(h.classId, h.lop);
    if (c.key === 'ngay') return <span className="tabular-nums text-dim">{h.ngay ? ngay(h.ngay, homNay) : O_TRONG}</span>;
    if (c.key === 'tg') return <span className="tabular-nums text-dim">{h.kck ? 'KCK' : h.target === null ? O_TRONG : fmtBand(h.target)}</span>;
    if (c.key === 'tuan') return tuanH(h);
    return oDiemH(h, c.key as KnThiBang | 'ovr');
  };
  const theH = (h: HH) => (
    <div className="grid gap-1.5">
      <div className="flex items-baseline gap-2 text-[14px]">{lkHv(h.studentId, h.ten)}{chipKckH(h)}
        <span className="ml-auto whitespace-nowrap text-[13px] text-dim">Target <b className="text-[14px] font-semibold tabular-nums text-[color:var(--text)]">{h.kck ? 'KCK' : h.target === null ? O_TRONG : fmtBand(h.target)}</b></span>
      </div>
      <div className="flex flex-wrap gap-x-3 text-[14px]">{lkLop(h.classId, h.lop)}<span className="tabular-nums text-dim">{h.ngay ? ngay(h.ngay, homNay) : O_TRONG}</span>{tuanH(h)}</div>
      <div className="mt-1 grid grid-cols-5 gap-x-1.5">
        {[...KN4, 'ovr' as const].map((k) => (
          <span key={k} className={`grid gap-0.5 ${k !== 'ovr' && xetH(k) ? '-mx-1 -my-0.5 rounded-md bg-[color:var(--accent-soft)] px-1 py-0.5' : ''}`}>
            <span className="text-[13px] font-medium text-slate-400">{k === 'ovr' ? 'OVR' : k.toUpperCase()}</span>{oDiemH(h, k)}
          </span>
        ))}
      </div>
    </div>
  );

  /* ---------- kiểu 'bai-thuong' (PT-LOP-THUONG, mockup v13 A3) ---------- */
  const tatB = loc.flatMap((r) => (r.baiThuong ? [{ id: r.id, ...r.baiThuong }] : []));
  type HB = (typeof tatB)[number];
  /* Mỗi chương trình một bảng (môn khác nhau: BE / ELE L R W S · FOU L R G+V P) — thứ tự xuất hiện. */
  const nhomB = [...new Set(pt.cat(tatB).map((h) => h.chuongTrinh))].map((ct) => ({ ct, hang: pt.cat(tatB).filter((h) => h.chuongTrinh === ct) }));
  const coBai = new Set(tatB.map((h) => `${h.nhanBai}|${h.tuan}`)).size > 1;   // bài / tuần khác nhau (ô Bài kiểm tra, ô Tổng) → cột Bài
  const cotB = (hang: HB[]): DinhNghiaCot[] => {
    const mon = [...new Set(hang.flatMap((h) => Object.keys(h.mon)))];
    return [
      /* Panel 820: tên 150 · lớp 96 · bài 124 · 4 môn × 76 · Tổng 80 = 754 (vừa thân 788, không cuộn ngang). */
      { key: 'ten', nhan: t('Học viên'), kieu: 'ten', rong: 150 }, { key: 'lop', nhan: t('Lớp'), kieu: 'chu', rong: 96 },
      ...(coBai ? [{ key: 'bai', nhan: t('Bài'), kieu: 'chu', rong: 124 } as DinhNghiaCot] : []),
      ...mon.map((m): DinhNghiaCot => ({ key: `mon:${m}`, nhan: m, kieu: 'diem-ti-le', rong: 76 })),
      ...(hang.some((h) => h.tong !== null) ? [{ key: 'tong', nhan: t('Tổng'), kieu: 'diem', rong: 80, tach: true } as DinhNghiaCot] : []),
    ];
  };
  /** Tổng phổ biến của cột môn — mẫu số khác = "đề khác" (vàng), như lưới điểm. */
  const tongCot = (hang: HB[], m: string) => {
    const dem = new Map<number, number>();
    for (const h of hang) { const o = h.mon[m]; if (o) dem.set(o.tong, (dem.get(o.tong) ?? 0) + 1); }
    return [...dem].sort((a, b) => b[1] - a[1])[0]?.[0];
  };
  const oB = (hang: HB[]) => (h: HB, c: DinhNghiaCot): ReactNode => {
    if (c.key === 'ten') return lkHv(h.studentId, h.ten);
    if (c.key === 'lop') return lkLop(h.classId, h.lop);
    if (c.key === 'bai') return <span className="whitespace-nowrap"><Link className={`font-semibold ${LINK}`} to={duongDotTest({ id: h.attemptId, kind: h.bai })}>{dich(h.nhanBai)}</Link></span>;
    if (c.key === 'tong') return h.tong === null ? <OTrong /> : <ODiem so={`${h.tong}\u00a0%`} kq={h.datTong === null ? null : h.datTong ? 'bang' : 'duoi'} nhan={t('Tổng')} />;
    const m = c.key.slice(4), o = h.mon[m];
    const d = <ODiem kieu="ti-le" so={o ? String(o.dung) : null} tong={o?.tong} tongCot={tongCot(hang, m)} kq={!o || o.dat === null ? null : o.dat ? 'bang' : 'duoi'} nhan={m} />;
    return h.monCua?.includes(m) ? <span className={CUA}>{d}</span> : d;
  };
  const theB = (hang: HB[]) => (h: HB) => (
    <div className="grid gap-1.5">
      <div className="flex items-baseline gap-2 text-[14px]">{lkHv(h.studentId, h.ten)}
        {h.tong !== null && <span className="ml-auto whitespace-nowrap text-[13px] text-dim">{t('Tổng')} {oB(hang)(h, { key: 'tong', nhan: '', kieu: 'diem' })}</span>}
      </div>
      <div className="flex flex-wrap gap-x-3 text-[14px]">{lkLop(h.classId, h.lop)}<span className="whitespace-nowrap">{dich(h.nhanBai)} <span className="text-[13px] text-faint">{tuanLich(h.tuan, homNay)}</span></span></div>
      <div className="mt-1 grid grid-cols-4 gap-x-1.5">
        {Object.keys(h.mon).map((m) => (
          <span key={m} className="grid gap-0.5"><span className="text-[13px] font-medium text-slate-400">{m}</span>{oB(hang)(h, { key: `mon:${m}`, nhan: m, kieu: 'diem-ti-le' })}</span>
        ))}
      </div>
    </div>
  );

  /* ---------- kiểu 'vi-pham' (PT-VP-PA, mockup v13 A4 · P-VP): vi phạm · theo em · theo lớp ---------- */
  const ddmm = (iso: string | null | undefined) => ngay(iso);
  const mo = (x: ReactNode) => <span className="text-faint">{x}</span>;
  const tatV = loc.flatMap((r) => (r.viPham ? [{ ...r.viPham, id: r.id }] : []));
  const tatVe = loc.flatMap((r) => (r.viPhamEm ? [{ ...r.viPhamEm, id: r.id }] : []));
  const tatVl = loc.flatMap((r) => (r.viPhamLop ? [{ ...r.viPhamLop, id: r.id }] : []));
  type HV = (typeof tatV)[number]; type HVe = (typeof tatVe)[number]; type HVl = (typeof tatVl)[number];
  const cotV: DinhNghiaCot[] = [
    /* Panel 820, ô 14 (`day`): 140 + 96 + 70 + Vi phạm (phần còn lại ≈ 192, mô tả cắt một dòng có title) + 150 + 140 — tên Người ghi đọc đủ (PTA rà #984). */
    /* SO-720 (B4): Học viên (+ lớp dưới tên) · Ngày · Vi phạm · Trạng thái — bỏ cột Lớp lặp và Người ghi; vừa 720 không cắt chữ.
       SUA-GOP-2511 (Việc để sau 25/11): thêm "Hạn xử lý" THẬT (`han` = `violations.han_xu_ly`) — hai cột ngày cùng bề rộng, căn giữa (NH9); cột Xử lý cuối sát phải. */
    { key: 'ten', nhan: t('Học viên'), kieu: 'ten', rong: 168 }, { key: 'ngay', nhan: t('Ngày'), kieu: 'so', rong: 104 },
    { key: 'vp', nhan: t('Vi phạm'), kieu: 'chu', linhHoat: true }, { key: 'han', nhan: t('Hạn xử lý'), kieu: 'so', rong: 104 },
    { key: 'tt', nhan: t('Xử lý'), kieu: 'chu', rong: 136 },
  ];
  /* B5: panel của MỘT em — tên em đã ở đầu panel → bỏ cột Học viên (+ lớp dưới tên). Panel lớp (B4) giữ. */
  const motEm = tatV.length > 0 && new Set(tatV.map((h) => h.studentId)).size === 1;
  const cotVHien = motEm ? cotV.filter((c) => c.key !== 'ten') : cotV;
  /* Vi phạm nhiều lớp → nhóm theo LỚP (mới nhất trước trong lớp); panel một em / một lớp không nhóm. */
  const nhV = nhomHoa(tatV, (h) => h.lop || O_TRONG, (k) => k, (n) => t('{n} vi phạm', { n }));
  /* Chủ SP 24/11 (NH4): hạn chỉ là NGÀY tô màu — hạn thật ở cột "Hạn xử lý" (`Han` dùng chung, màu `mucHan`, trình đọc màn nghe "quá hạn").
     N126 ㉕ (chủ SP 02/12 "badge xấu quá sửa đi"): hạn đã đỏ thì BỎ badge "Quá hạn" lặp; cột Xử lý = trạng thái bằng DẤU NHÌN như N98, không khung / nền:
     ○ trống = chưa xử lý (Mới · Cần xử lý; quá hạn cũng "Cần xử lý" — hạn đỏ đã nói) · ◌ vàng nét đứt = đang chờ duyệt · ✓ = đã xong (xanh: đã xử lý + bậc ngắn RP1; mờ: Đã xem). */
  const hanV = (h: HV): ReactNode => (h.han ? <Han loai="xu-ly-vi-pham" han={h.han} trongBang mo={h.trangThaiT === 'da_xu_ly'} /> : <OTrong />);
  /* Ô dấu 12 px + khe 6 px; vòng 10 px vẽ bằng viền (◌ nét đứt không phụ thuộc phông), đáy vòng trên đường chữ như ✓. */
  const O_DAU = 'mr-1.5 inline-block w-3 text-center';
  const VONG = 'ml-px mr-[7px] inline-block h-2.5 w-2.5 rounded-full';
  const ttV = (h: HV): ReactNode => {
    const tt = h.trangThaiT as TrangThaiVp | null | undefined;
    if (!tt) return mo(dich(h.trangThai));
    const [dau, chu, lop] = tt === 'da_xu_ly' ? [<span key="d" aria-hidden className={`${O_DAU} font-bold text-ok`}>✓</span>, bacDu(dich(h.trangThai).replace(/^Đã xử lý\s*·\s*/, '')) || t('Đã xử lý'), 'text-dim']
      /* K7-01 · K7-13: chữ = nhãn máy chủ (`trangThaiViPham` — một hàm cho mọi panel): "Chờ Head duyệt" / "Đã duyệt · chờ thực hiện", "Không xử lý" / "Đã ghi nhận" / "Dừng…" (N246). */
      : tt === 'da_ghi_nhan' ? [<span key="d" aria-hidden className={`${O_DAU} font-bold text-faint`}>✓</span>, dich(h.trangThai), 'text-dim']
      : tt === 'cho_duyet' ? [<span key="d" aria-hidden className={VONG} style={{ border: '1.5px dashed rgb(var(--soon-rgb))' }} />, dich(h.trangThai), 'text-[color:var(--text)]']
      : [<span key="d" aria-hidden className={`${VONG} border-[1.5px] border-current text-faint`} />, tt === 'moi' ? t('Mới') : t('Cần xử lý'), 'text-[color:var(--text)]'];
    /* Hộp rộng cố định, chữ căn trái trong ô cuối (ô sát phải) — dấu ○ ◌ ✓ của mọi dòng thẳng một cột. */
    return <span className={`inline-block whitespace-nowrap text-left text-[13px] ${lop}`} style={{ minWidth: 124 }}>{dau}{chu}</span>;
  };
  const oV = (h: HV, c: DinhNghiaCot): ReactNode => {
    if (c.key === 'ten') return lkHv(h.studentId, h.ten);
    if (c.key === 'lop') return lkLop(h.classId, h.lop);
    if (c.key === 'ngay') return <span className="tabular-nums">{ddmm(h.ngay)}</span>;
    if (c.key === 'vp') return <b className="cat-2d font-semibold" title={dich(h.nhom)}>{dich(h.nhom)}</b>;
    if (c.key === 'nguoi') return h.nguoiGhi ?? <OTrong />;
    if (c.key === 'han') return hanV(h);
    return ttV(h);
  };
  const theV = (h: HV) => (
    <div className="grid gap-1">
      <div className="flex items-baseline gap-2 text-[14px]">{lkHv(h.studentId, h.ten)}<span className="ml-auto">{ttV(h)}</span></div>
      <div className="text-[14px]">{lkLop(h.classId, h.lop)} · <span className="tabular-nums">{ddmm(h.ngay)}</span>{h.nguoiGhi && <> · {h.nguoiGhi}</>}{h.han && <> · <span className="whitespace-nowrap"><span className="text-dim">{t('Hạn xử lý')}</span> {hanV(h)}</span></>}</div>
      <div className="text-[14px]"><b className="font-semibold">{dich(h.nhom)}</b>{h.moTa && <span className="block text-[13px] text-dim">{h.moTa}</span>}</div>
    </div>
  );
  const cotVe: DinhNghiaCot[] = [
    { key: 'ten', nhan: t('Học viên'), kieu: 'ten', rong: 170 }, { key: 'lop', nhan: t('Lớp'), kieu: 'chu', rong: 100 },
    { key: 'vp', nhan: t('Vi phạm'), kieu: 'so', rong: 80 }, { key: 'chua', nhan: t('Chưa xử lý'), kieu: 'so', rong: 90 },
    { key: 'bac', nhan: t('Bậc hiện tại'), kieu: 'chu', rong: 130 }, { key: 'lan', nhan: t('Lần xử lý gần nhất'), kieu: 'chu', linhHoat: true },
  ];
  const oVe = (h: HVe, c: DinhNghiaCot): ReactNode => {
    if (c.key === 'ten') return lkHv(h.studentId, h.ten);
    if (c.key === 'lop') return h.lop ?? <OTrong />;
    if (c.key === 'vp') return <span className="tabular-nums">{h.viPham}</span>;
    if (c.key === 'chua') return <span className={`tabular-nums ${h.chuaXuLy ? 'font-semibold text-bad' : 'text-faint'}`}>{h.chuaXuLy}</span>;
    if (c.key === 'bac') return h.bac ? bacDu(dich(h.bac)) : mo(t('Chưa xử lý lần nào'));
    return h.lanXuLy ? bacDu(dich(h.lanXuLy)) : <OTrong />;
  };
  const cotVl: DinhNghiaCot[] = [
    { key: 'lop', nhan: t('Lớp'), kieu: 'ten', rong: 150 }, { key: 'gvcn', nhan: 'GVCN', kieu: 'chu', linhHoat: true },
    { key: 'hv', nhan: t('HV có vi phạm'), kieu: 'so', rong: 120 }, { key: 'vp', nhan: t('Vi phạm'), kieu: 'so', rong: 90 }, { key: 'chua', nhan: t('Chưa xử lý'), kieu: 'so', rong: 100 },
  ];
  const oVl = (h: HVl, c: DinhNghiaCot): ReactNode => {
    if (c.key === 'lop') return h.classId ? <Link className={`font-semibold ${LINK}`} to={`/hoc-vien/lop/${h.classId}`}>{h.lop}</Link> : <b className="font-semibold">{dich(h.lop)}</b>;
    if (c.key === 'gvcn') return h.gvcn ?? <OTrong />;
    if (c.key === 'hv') return <span className="tabular-nums">{h.hvViPham}{h.siSo != null && <span className="text-faint">/{h.siSo}</span>}</span>;
    if (c.key === 'vp') return <span className="tabular-nums">{h.viPham}</span>;
    return <span className={`tabular-nums ${h.chuaXuLy ? 'font-semibold text-bad' : 'text-faint'}`}>{h.chuaXuLy}</span>;
  };

  /* ---------- kiểu 'pa' (P-PA): PA · nghĩa vụ ghi kết quả (đợt, hạn, ngày ghi, đúng hạn) ---------- */
  const tatP = loc.flatMap((r) => (r.pa ? [{ ...r.pa, id: r.id }] : []));
  type HP = (typeof tatP)[number];
  const nhP = nhomHoa(tatP, (h) => h.lop ?? O_TRONG, (k) => k, (n) => (tatP.some((h) => h.dot !== undefined) ? t('{n} việc', { n }) : t('{n} PA', { n })));   // PA: nhóm theo LỚP
  const nghiaVu = tatP.some((h) => h.dot !== undefined);
  const MAU_KQ: Record<string, string> = { ok: 'text-ok', warn: 'text-soon', danger: 'text-bad', muted: 'text-faint' };
  const cotP: DinhNghiaCot[] = [
    /* Panel 820, ô 14 (`day`). Tuần bắt đầu PA = dòng phụ dưới Lớp ("từ W3 JUL"). Nghĩa vụ (Phân tích GV, một GV): bỏ cột Người phụ trách — luôn là chính GV đang xem. */
    /* PTA 25/11 (panel 720 không đủ 6 cột): Lớp (+ "từ tuần") xuống dòng phụ dưới tên HV, không còn cột riêng. */
    { key: 'ten', nhan: t('Học viên'), kieu: 'ten', rong: 140 }, { key: 'case', nhan: 'Case', kieu: 'chu', rong: 60 },
    { key: 'pa', nhan: 'PA', kieu: 'chu', linhHoat: true },
    ...(nghiaVu
      ? [{ key: 'han', nhan: t('Hạn'), kieu: 'chu', rong: 104 }, { key: 'ghi', nhan: t('Ngày ghi'), kieu: 'chu', rong: 104 }, { key: 'dung', nhan: t('Đúng hạn'), kieu: 'chu', rong: 124 }] as DinhNghiaCot[]
      : [{ key: 'kq', nhan: t('Kết quả'), kieu: 'chu', rong: 164 }, { key: 'nguoi', nhan: t('Phụ trách'), kieu: 'chu', rong: 140 }] as DinhNghiaCot[]),
  ];
  const oP = (h: HP, c: DinhNghiaCot): ReactNode => {
    if (c.key === 'ten') return lkHv(h.studentId, h.ten);
    if (c.key === 'lop') return lkLop(h.classId, h.lop);
    if (c.key === 'case') return h.kyNang ? <b className="font-semibold">{dich(h.kyNang)}</b> : <OTrong />;
    if (c.key === 'pa') return <span>{dich(h.loaiPa)}{h.dot !== undefined && <span className="text-faint"> · {t('Đợt {n}', { n: h.dot })}</span>}</span>;
    if (c.key === 'bd') return h.batDau ? tuanLich(h.batDau, homNay) : <OTrong />;
    if (c.key === 'kq') return h.ketQua
      ? <span className={`font-semibold ${MAU_KQ[OUTCOME_TONE[h.ketQua] ?? 'muted']}`}><span aria-hidden>{OUTCOME_MARK[h.ketQua]} </span>{dich(outcomeLabelFor(h.ketQua))}</span>
      : mo(t('Chờ kết quả'));
    if (c.key === 'han') return <span className="tabular-nums">{ddmm(h.han)}</span>;
    if (c.key === 'ghi') return h.ngayGhi ? <span className="tabular-nums">{ddmm(h.ngayGhi)}</span> : mo(t('Chưa ghi'));
    if (c.key === 'dung') return h.dungHan ? <span className="font-semibold text-ok">✓ {t('Đúng hạn')}</span>
      : <span className="font-semibold text-late">{t('Quá hạn')}</span>;
    return h.nguoiPhuTrach ?? <OTrong />;
  };
  const theP = (h: HP) => (
    <div className="grid gap-1">
      <div className="flex items-baseline gap-2 text-[14px]">{lkHv(h.studentId, h.ten)}<span className="ml-auto text-[14px]">{oP(h, { key: nghiaVu ? 'dung' : 'kq', nhan: '', kieu: 'chu' })}</span></div>
      <div className="text-[14px]">{lkLop(h.classId, h.lop)}{h.kyNang && <> · <b className="font-semibold">{dich(h.kyNang)}</b></>} · {oP(h, { key: 'pa', nhan: '', kieu: 'chu' })}</div>
      <div className="text-[13px] text-dim">{nghiaVu ? <>{t('Hạn')} {ddmm(h.han)}{h.ngayGhi && <> · {t('Ngày ghi')} {ddmm(h.ngayGhi)}</>}</> : h.batDau ? tuanLich(h.batDau, homNay) : null}{h.nguoiPhuTrach && <> · {h.nguoiPhuTrach}</>}</div>
    </div>
  );

  /* ---------- kiểu 'viec' (DEM-QUA-HAN b): việc / bài có hạn trong kỳ — đang quá hạn trước (máy chủ xếp), bấm tên việc mở đúng việc ---------- */
  const tatVc = loc.flatMap((r) => (r.dongViec ? [{ ...r.dongViec, id: r.id, studentId: r.dongViec.em?.id }] : []));
  type HVc = (typeof tatVc)[number];
  const laBai = vk && goc.every((r) => r.dongViec?.tab === 'cham');
  const nhomChung = !chiSc && tabViec === 'chua' && tatVc.some((h) => h.sChung);
  const nhanTabViec = (k: TrangThaiViec) => (k === 'chua' ? t('Quá hạn') : k === 'muon' ? t('Làm muộn') : t('Đúng hạn'));
  const cotVc: DinhNghiaCot[] = [
    /* PT-a (mockup v19 khung 2a): Học viên đầu dòng, rồi Bài / Việc. RA-GD-0711: Lớp 120 — "MB FT RF 12", "MB Pre FOU 03" không cắt. */
    { key: 'ten', nhan: t('Học viên'), kieu: 'ten', rong: 140 }, { key: 'viec', nhan: laBai ? t('Bài') : t('Việc'), kieu: 'chu', linhHoat: true },
    { key: 'lop', nhan: t('Lớp'), kieu: 'chu', rong: 120 },
    { key: 'han', nhan: t('Hạn'), kieu: 'chu', rong: 104 }, { key: 'tt', nhan: t('Trạng thái'), kieu: 'chu', rong: 176 },
  ];
  /* Chủ SP 06/11: MỘT chữ "Quá hạn" (bỏ "Trễ") — việc mở và việc làm sau hạn cùng nhãn; dòng phụ "đã làm / nhập dd/mm" phân biệt. */
  const ttVc = (h: HVc) => {
    const k = ttViec(h);
    return k === 'dung' ? <span className="font-semibold text-ok">✓ {t('Đúng hạn')}</span>
      : k === 'muon' ? <span className="font-semibold text-late">{chuLamMuon(h.treNgay)}</span>
      : <span className="font-semibold text-late">{t('Quá hạn')}</span>;   // chủ SP 24/11: quá hạn nói bằng NGÀY tô đỏ ở cột Hạn, không "quá n ngày"
  };
  const ngayLam = (h: HVc) => (h.ngayXong ? (laBai ? t('nhập {ngay}', { ngay: ddmm(h.ngayXong) }) : t('đã làm {ngay}', { ngay: ddmm(h.ngayXong) })) : null);
  const oVc = (h: HVc, c: DinhNghiaCot): ReactNode => {
    if (c.key === 'viec') return <Link className={`font-semibold ${LINK}`} to={h.href}>{dich(h.ten)}</Link>;
    if (c.key === 'ten') return h.em ? lkHv(h.em.id, h.em.ten) : <OTrong />;
    if (c.key === 'lop') return h.lop ? lkLop(h.lop.id, h.lop.ma) : <OTrong />;
    /* Hạn = ngày dd/mm/yyyy tô màu (24/11): quá hạn đỏ · còn ≤ 2 ngày vàng; việc làm muộn đỏ; đúng hạn màu thường. */
    if (c.key === 'han') return <span className={`tabular-nums ${ttViec(h) === 'chua' && homNay ? LOP_MUC_HAN[mucHan(h.han ?? '', homNay)] : ttViec(h) === 'muon' ? 'text-late' : ''}`}>{h.han && ttViec(h) === 'chua' && homNay && mucHan(h.han, homNay) === 'qua' && <DauQuaHan />}{h.han ? ngay(h.han, homNay) : O_TRONG}</span>;
    return ttVc(h);
  };
  /* Dòng phụ: kỹ năng / tuần Test dưới tên việc; ngày làm (nhập điểm / ghi kết quả) dưới tình trạng. */
  /* Tab "Đã làm": dòng phụ ghi loại việc (các loại chung một tab). */
  /* Chủ SP 09/11: tab Đã làm chỉ ghi loại việc khi có nhiều loại — một loại thì không lặp "Case – PA – Kết quả" trên mọi dòng. */
  /* Sổ nghĩa vụ: dòng phụ Việc — loại việc (nhiều loại) · tuần · chi nhánh (xem tổng) · "phân công nhập sau"; Hạn — "hạn gốc …" khi đã đặt lại hạn. */
  const phuVc = (h: HVc, c: DinhNghiaCot) => (c.key === 'viec'
    ? ([h.phu ? dich(h.phu) : null, h.chiNhanh ?? null, h.pcNhapSau ? t('phân công nhập sau') : null].filter(Boolean).join(' · ') || null)
    : c.key === 'han' ? ([h.hanGoc ? t('hạn gốc {ngay}', { ngay: ddmm(h.hanGoc) }) : null, ttViec(h) === 'muon' ? ngayLam(h) : null].filter(Boolean).join(' · ') || null) : c.key === 'tt' ? ngayLam(h) : null);
  const COT_VIEC = cotVc.find((c) => c.key === 'viec')!;
  /*
   * PT-a (mockup v19 khung 2a, PTA rà #1486): panel BÀI chấm chia theo lớp ("MB FT 101 · 5 bài") — bỏ cột Lớp. Nhóm theo thứ tự xuất hiện: máy chủ đã xếp quá hạn
   * lâu nhất trước → nhóm đầu là nhóm có bài quá hạn lâu nhất; trong nhóm giữ thứ tự đó. Dòng nhóm là dòng giả của `Bang` (`hang-nhom-lop`, không bấm).
   */
  type DongVc = HVc | NhomLop;
  /* Chủ SP 29/11: việc (không phải bài chấm) nhóm theo LOẠI VIỆC (thứ tự Case · Bàn giao · Ý thức · Trao đổi với PH · Khác) — loại việc nay ở dòng nhóm, không lặp ở dòng phụ. */
  const loaiVc = (g: boolean | null) => nhomHoa(tatVc.filter((h) => g === null || !!h.sChung === g), (h) => h.tab, (k) => dich(TAB_VIEC_HAN_LABEL[k as TabViecHan]), (n) => t('{n} việc', { n }),
    (a, b) => TAB_VIEC_HAN.indexOf(a as TabViecHan) - TAB_VIEC_HAN.indexOf(b as TabViecHan));
  const vcXep = laBai ? tatVc : loaiVc(null).xep;   // sắp theo nhóm trước khi cắt "Xem thêm"
  const theoLop = (ds: HVc[], g: boolean | null): DongVc[] => {
    if (!laBai) return loaiVc(g).chen(ds) as DongVc[];
    const m = new Map<string, HVc[]>();
    for (const h of ds) { const k = h.lop?.ma ?? O_TRONG; (m.get(k) ?? m.set(k, []).get(k)!).push(h); }
    return [...m].flatMap(([lop, xs]): DongVc[] => [{ nhomLop: lop, n: xs.length, don: t('{n} bài', { n: xs.length }), id: `nhom:${lop}` }, ...xs]);
  };
  /* Cột Trạng thái là HẰNG SỐ (mỗi panel một loại: tên số đã nói) → bỏ; khuôn C1 = Học viên · Bài (+ tuần) · Hạn. */
  const cotVcHien = cotVc.filter((c) => c.key !== 'tt' && !(laBai && c.key === 'lop'));
  const theVc = (h: HVc) => (
    <div className="grid gap-1">
      <div className="flex items-baseline gap-2 text-[14px]">{oVc(h, COT_VIEC)}<span className="ml-auto whitespace-nowrap text-[14px]">{ttVc(h)}</span></div>
      {(h.em || h.lop) && <div className="text-[14px]">{h.em && lkHv(h.em.id, h.em.ten)}{h.em && h.lop && ' · '}{h.lop && lkLop(h.lop.id, h.lop.ma)}</div>}
      <div className="text-[13px] text-dim">{t('Hạn')} {ddmm(h.han)}{h.hanGoc && <> ({t('hạn gốc {ngay}', { ngay: ddmm(h.hanGoc) })})</>}{h.ngayXong && <> · {ngayLam(h)}</>}{phuVc(h, COT_VIEC) && <> · {phuVc(h, COT_VIEC)}</>}</div>
    </div>
  );

  /* ---------- kiểu 'thi-that' · khuôn 720 (SO-720, mockup v24 B1 / B2 / M1) ---------- */
  /* Kỹ năng của ô vừa bấm ("L", "W1" → w); không có (Tổng thể, Đạt Target…) → bảng L R W S · OVR. */
  const knK = /^[LRWS]\d?$/.test(knNhan ?? '') ? (knNhan![0].toLowerCase() as KnThiBang) : null;
  const lechH = (h: HH) => (knK && h.kn[knK] && h.target != null && !h.kck ? Math.round((h.kn[knK]!.v - h.target) * 10) / 10 : null);
  const phanTramTuan = (h: HH) => (h.tuan && h.tuan.tong ? h.tuan.day / h.tuan.tong : -1);
  /* Xếp: panel GV (có Tuần dạy) → % tuần dạy cao trước; còn lại → Chưa đạt (lệch thấp nhất) lên đầu, rồi ngày thi cũ trước. */
  const hangH720 = [...tatH].sort((a, b) => (coTuan ? phanTramTuan(b) - phanTramTuan(a)
    : (lechH(a) ?? 99) - (lechH(b) ?? 99) || (a.ngay ?? '').localeCompare(b.ngay ?? '')));
  const hang720 = pt.cat(hangH720);
  const diemSo = (h: HH, k: KnThiBang | 'ovr', kyHieu: boolean) => {
    const o = k === 'ovr' ? h.ovr : h.kn[k];
    if (!o) return <OTrong />;
    if (k !== 'ovr' && h.layLai.includes(k)) return <span className="whitespace-nowrap text-faint" title={t('lấy từ lần thi trước')}><span aria-hidden>↺ </span><span className="sr-only">{t('lấy từ lần thi trước')} </span>{fmtBand(o.v)}</span>;
    const kq = h.kck && o.kq === 'duoi' ? null : o.kq;
    return <span className={`whitespace-nowrap font-semibold ${kq === 'duoi' ? 'text-kq-duoi' : kyHieu ? lopKq(kq) : ''}`}>{kyHieu && kq ? `${kq === 'duoi' ? '✗' : '✓'} ` : ''}{fmtBand(o.v)}</span>;
  };
  const tgChu = (h: HH) => (h.kck ? 'KCK' : h.target === null ? O_TRONG : fmtBand(h.target));
  const cot720: CotSo[] = [
    /* Bảng 8 cột (Tổng thể): cột tên 176 + cột ngày 104 vừa "15/08/2026", sáu cột còn lại chia đều — không để ngày đè sang ô L. */
    { key: 'ten', nhan: t('Học viên'), rong: !dienThoai && !knK ? 176 : undefined },
    ...(dienThoai ? [] : [{ key: 'ngay', nhan: t('Ngày thi'), rong: knK ? undefined : 104 } as CotSo]),
    ...(knK ? [{ key: knK, nhan: knK.toUpperCase(), nen: true } as CotSo]
      : [...KN4.map((k): CotSo => ({ key: k, nhan: k.toUpperCase() })), { key: 'ovr', nhan: 'OVR', nen: true } as CotSo]),
    ...(!dienThoai || knK ? [{ key: 'tg', nhan: 'Target' } as CotSo] : []),
    ...(coTuan && knK ? [{ key: 'tuan', nhan: t('Tuần dạy') } as CotSo] : knK ? [{ key: 'lech', nhan: t('Lệch') } as CotSo] : []),
  ];
  const o720 = (h: HH, c: CotSo): ReactNode => {
    if (c.key === 'ten') {
      const phu = [h.lop && lkLop(h.classId, h.lop), dienThoai && h.ngay ? ngay(h.ngay, homNay) : null, dienThoai && !knK && `Target ${tgChu(h)}`].filter(Boolean);
      return (
        <span className="grid min-w-0 gap-px">
          <span className="inline-flex flex-wrap items-center gap-x-1.5">{lkHv(h.studentId, h.ten)}{chipKckH(h)}</span>
          {phu.length > 0 && <span className="text-[12px] text-dim">{phu.map((x, i) => <span key={i}>{i > 0 && <span aria-hidden className="mx-1 text-faint">·</span>}{x}</span>)}</span>}
        </span>
      );
    }
    if (c.key === 'ngay') return <span className="text-dim">{h.ngay ? ngay(h.ngay, homNay) : O_TRONG}</span>;
    if (c.key === 'tg') return <span className="text-dim">{tgChu(h)}</span>;
    if (c.key === 'tuan') return tuanH(h) ?? <OTrong />;
    if (c.key === 'lech') {
      const l = lechH(h);
      return l === null ? <OTrong /> : <span className={`font-semibold ${l < 0 ? 'text-kq-duoi' : l > 0 ? 'text-kq-vuot' : ''}`}>{l > 0 ? '+' : l < 0 ? '−' : ''}{fmtBand(Math.abs(l))}</span>;
    }
    return diemSo(h, c.key as KnThiBang | 'ovr', c.nen === true);
  };

  const tat = (vk ? tatVc.filter((h) => chiSc || !h.sChung) :   /* K7-05: số đầu panel = số ô (S chéo chung là khối riêng, không cộng) */
    tt ? tatH : bt ? tatB : tg ? tatT : st ? tatS : vpk ? [...tatV, ...tatVe, ...tatVl] : pak ? tatP : tatL) as { studentId?: number }[];
  const soDong = tat.length;
  const soHv = new Set(tat.map((h) => h.studentId).filter((x) => x !== undefined)).size;
  const dem = vk ? (laBai ? t('{n} bài', { n: soDong }) : t('{n} việc', { n: soDong }))
    : vpk ? (tatVl.length ? t('{n} lớp', { n: soDong }) : tatVe.length ? t('{n} HV', { n: soDong }) : `${t('{n} vi phạm', { n: soDong })} · ${t('{n} HV', { n: soHv })}`)
    : pak ? `${nghiaVu ? t('{n} việc', { n: soDong }) : t('{n} PA', { n: soDong })} · ${t('{n} HV', { n: soHv })}`
    : (tg || tt || st) && soDong === soHv ? t('{n} HV', { n: soHv })
    : `${bt ? t('{n} bài', { n: soDong }) : t('{n} lượt', { n: soDong })} · ${t('{n} HV', { n: soHv })}`;
  const dong2 = [data && 'chiNhanh' in data ? data.chiNhanh ?? t('Tất cả chi nhánh') : null, tt ? t('Thi thật') : bt ? t('Lớp thường') : vpk || pak || vk ? null : 'Fast Track',
    bt && data?.nguong != null ? t('đạt từ {n} % mỗi môn', { n: data.nguong }) : null, vpk && tatV.length ? t('mới nhất trước') : null,
    tg ? t('so mốc MT trước') : t('dữ liệu đến {ngay}', { ngay: ngay(homNay) }), tt && /^W[12]$/.test(knNhan ?? '') ? t('{kn} tính nửa W', { kn: knNhan! }) : null].filter(Boolean).join(' · ');
  /* Phạm vi của panel 720: chương trình · kỳ · chi nhánh (kỳ lấy từ chính đường nguồn — cùng bộ lọc của trang). */
  const phamVi720 = tt ? [t('Thi thật'), (() => { try { return nhanKhoang(khoangTuUrl(new URLSearchParams(nguon?.split('?')[1] ?? ''), homNay)).chinh; } catch { return null; } })(),
    data && 'chiNhanh' in data ? data.chiNhanh ?? t('Tất cả chi nhánh') : null,
    /^W[12]$/.test(knNhan ?? '') ? t('{kn} tính nửa W', { kn: knNhan! }) : null].filter(Boolean).join(' · ') : dong2.split(' · ').filter((x) => !/^(dữ liệu đến|data to)/i.test(x)).join(' · ');
  return (
    /* Đợt 83c: chấm bù xong thì panel tải lại (ô phía sau hết "chưa chấm"); hộp do panel giữ nên vẫn ở lại. */
    <KhungGiuHop onDaLuu={reload}>
    <KhungPanel tieuDe={tieuDe} rong="so720" onDong={onDong} loai={loai}
      dau={{
        /* SO-720 (B0): ĐẦU MỘT DÒNG — tên số · tổng + đơn vị (nhấn) · phạm vi (mờ) │ ⓘ ✕; không "dữ liệu đến", không chân "Đóng". */
        dong2: [],
        ghim: <>{data?.cachTinh ? <NutLuat label={t('Cách tính')}>{dich(data.cachTinh)}</NutLuat> : null}
          {/* PT-a: panel sổ nghĩa vụ của một GV → "Hồ sơ GV ›" (đổi trang) ở đầu thay chân. */}
          {vk && !chiSc && gvPanel > 0 && !nguon?.startsWith('/giao-vien/') ? <Link to={`/giao-vien/${gvPanel}`} className="mx-1 whitespace-nowrap text-sm font-semibold text-[color:var(--accent)] di-trang">{t('Hồ sơ GV')} ›</Link> : null}</>,
        tieu: <><span className="min-w-0">{tieuDe}</span>{data && <span className="text-[14px] font-semibold tabular-nums text-[color:var(--accent)]">{data.dem ?? dem}</span>}
          {phamVi720 && <span className="text-[13px] font-normal text-dim">{phamVi720}</span>}</>,
      }}>
      {error ? <div className="pt-3"><ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} /></div>
        : loading || !data ? <div className="pt-3"><Skeleton rows={4} /></div>
          : (
            <div className={tt ? '' : 'pn-bang grid gap-3 pb-4'}>
              {false && vk && tabsViec.length > 0 && (
                /* Sổ nghĩa vụ: 3 tab trạng thái (Chưa làm số đỏ, tab 0 mờ) — cùng dáng tab Chưa đạt · Đạt. */
                /* GD-4c (H1): tab con trong panel = `HangTab`, badge mờ chỉ đếm (0 → không badge); bài S chéo chung "+n" mờ riêng sau badge. */
                <HangTab ariaLabel={t('Trạng thái')} value={tabViec} onChange={setTabViec} className="px-5 max-sm:px-4"
                  tabs={tabsViec.map((k) => {
                    /* Sổ nghĩa vụ: số tab = 3 số riêng (như ô bảng); bài S chéo chung ghi "+n" mờ riêng. */
                    const n = goc.filter((r) => r.dongViec && ttViec(r.dongViec) === k && (chiSc || !r.dongViec.sChung)).length;
                    const chung = chiSc ? 0 : goc.filter((r) => r.dongViec && ttViec(r.dongViec) === k && r.dongViec.sChung).length;
                    /* PTA Plan quyết [XM-T2] (V22): tab "Chưa làm" có dòng quá hạn → badge ĐỎ (số = số dòng); không có → badge thường (mờ). */
                    const q = k === 'chua' ? goc.filter((r) => r.dongViec && ttViec(r.dongViec) === 'chua' && (chiSc || !r.dongViec.sChung) && (r.dongViec.treNgay ?? 0) > 0).length : 0;
                    return { key: k, label: nhanTabViec(k), ...(q > 0 ? { badge: { so: n, n, quaHan: q, ganHan: 0, ...(chiSc || laBai ? { bai: { n, quaHan: q } } : {}) } } : { so: n }),   /* AUDIT-1611 A2-16: S chéo / Chấm Test đếm "bài" */
                      phu: chung > 0 && <span className="tabular-nums font-normal text-dim" title={t('+ {n} S chéo chung', { n: chung })}>+{chung}<span className="sr-only"> {t('S chéo chung')}</span></span> };
                  })} />
              )}
              {coTabT && (
                <HangTab ariaLabel={t('Tiến bộ')} value={tabT} onChange={setTabT} className="px-5 max-sm:px-4"
                  tabs={[{ key: 'tang', label: `↑ ${t('Tăng')}`, so: soT.tang }, { key: 'giu', label: t('Giữ nguyên'), so: soT.giu }, { key: 'giam', label: `↓ ${t('Giảm')}`, so: soT.giam }]} />
              )}
              {coTab && (
                /* Giữ hai tab Chưa đạt · Đạt của panel cũ (chủ SP 05/11) — cùng dáng tab `NganDanhSach`. */
                <HangTab ariaLabel={t('Kết quả')} value={tab} onChange={setTab} className="px-5 max-sm:px-4"
                  tabs={[{ key: 'chua', label: t('Chưa đạt'), so: soChua }, { key: 'dat', label: t('Đạt'), so: soDat }]} />
              )}
              {/* PTA rà #1292: tab Chưa làm chia nhóm → mỗi nhóm có số riêng, bỏ dòng tổng (lẫn với số nhóm). */}
              
              {vk
                /* Sổ nghĩa vụ: tab Chưa làm có bài S chéo chung → hai nhóm "Bài của bạn" / "S chéo chung · chưa ai nhận" (máy chủ xếp nhóm riêng sau). */
                ? (nhomChung ? [[nhanBaiRieng, false], [t('S chéo chung · chưa ai nhận'), true]] as const : [[null, null]] as const).map(([nhom, chung]) => {
                  const hang = pt.cat(vcXep).filter((h) => chung === null || !!h.sChung === chung);
                  /* PTA rà #1292: "Bài của bạn 0" vẫn hiện (một dòng) để GV thấy 0 là của mình. */
                  if (!hang.length && chung !== false) return null;
                  return (
                    <section key={String(chung)} className="grid gap-1.5" aria-label={nhom ?? tieuDe}>
                      {nhom && <h3 className="m-0 text-[14px] font-semibold text-dim">{nhom} <BadgeMo so={tatVc.filter((h) => !!h.sChung === chung).length} /></h3>}
                      {hang.length || !nhom ? <Bang<DongVc> deu day ten={nhom ? `${tieuDe} · ${nhom}` : tieuDe} cot={cotVcHien} hang={theoLop(hang, chung)} khoa={(h) => h.id}
                          oCua={(h, c) => (laNhom(h) ? (c.key === 'ten' ? nhanNhomLop(h) : null) : oVc(h, c))} phuCua={(h, c) => (laNhom(h) ? null : phuVc(h, c))}
                          lopHang={(h) => (laNhom(h) ? 'hang-nhom-lop' : '')} khung={false} theRieng={(h) => (laNhom(h) ? nhanNhomLop(h) : theVc(h))}
                          /* KIEM-TAY-1011 (4): bấm cả dòng = bấm tên việc / bài (cùng `href`, mở đúng chỗ chấm / làm việc); link em, lớp giữ đích riêng. */
                          onHang={(h) => { if (!laNhom(h)) navigate(h.href); }} />
                        : <p className="m-0 text-[14px] text-dim">{t('Không có bài quá hạn.')}</p>}
                    </section>
                  );
                })
              : tt
                /* SO-720: bỏ hàng chip lớp (lớp nằm dưới tên); một bảng, cột đúng lý do. */
                ? hang720.length ? <BangSoPanel ten={tieuDe} cot={cot720} hang={hang720} khoa={(h) => h.id} o={o720} /> : <p className="m-0 p-5 text-sm text-dim">{t('Không có mục nào')}</p>
              : vpk ? (tatVl.length ? <Bang deu day ten={tieuDe} cot={cotVl} hang={pt.cat(tatVl)} khoa={(h) => h.id} oCua={oVl} khung={false} />
                : tatVe.length ? <Bang deu day ten={tieuDe} cot={cotVe} hang={pt.cat(tatVe)} khoa={(h) => h.id} oCua={oVe} khung={false} />
                : <Bang deu day ten={tieuDe} cot={cotVHien} hang={nhV.chen(pt.cat(nhV.xep))} {...phuNhom<HV>(cotVHien[0].key, oV, (h, c) => (c.key === 'vp' && h.moTa ? h.moTa : c.key === 'ten' && !nhV.co ? lkLop(h.classId, h.lop) : null))} khung={false} theRieng={(h) => (laNhom(h) ? nhanNhomLop(h) : theV(h))} />)
              : pak ? <Bang deu day ten={tieuDe} cot={cotP} hang={nhP.chen(pt.cat(nhP.xep))} {...phuNhom<HP>('ten', oP, (h, c) => (c.key === 'pa' && h.moTa ? h.moTa : c.key === 'ten' ? <>{!nhP.co && lkLop(h.classId, h.lop)}{h.batDau && !nghiaVu && <>{!nhP.co && ' · '}{t('từ {tuan}', { tuan: tuanLich(h.batDau, homNay) })}</>}</> : null))} khung={false} theRieng={(h) => (laNhom(h) ? nhanNhomLop(h) : theP(h))} />
              : bt ? nhomB.map((g) => (
                /* A3: tên chương trình (khi panel có hơn một) trên mỗi bảng. */
                <section key={g.ct} className="grid gap-1.5" aria-label={g.ct}>
                  {nhomB.length > 1 && <h3 className="m-0 text-[14px] font-semibold text-dim">{dich(g.ct)}</h3>}
                  <Bang deu day ten={`${tieuDe} · ${g.ct}`} cot={cotB(g.hang)} hang={g.hang} khoa={(h) => h.id} oCua={oB(g.hang)}
                    phuCua={(h, c) => (c.key === 'bai' ? tuanLich(h.tuan, homNay) : null)} khung={false} theRieng={theB(g.hang)} />
                </section>
              ))
              : st
                ? <div className={`bang-st ${tatS.every((h) => h.truoc.muc === h.truoc.mucSau) ? 'bang-st-giu' : ''}`}>
                  <Bang deu day ten={tieuDe} cot={cotS} hang={nhS.chen(pt.cat(nhS.xep))} khoa={(h) => h.id} khung={false} lopHang={(h) => (laNhom(h) ? 'hang-nhom-lop' : '')}
                    oCua={(h, c) => (laNhom(h) ? (c.key === 'ten' ? nhanS(h) : null) : oS(h, c))}
                    phuCua={(h, c) => (laNhom(h) ? null : c.key === 'ten' ? lkLop(h.classId, h.lop) : c.key === 'mt' ? tuanLich(h.truoc.tuan, homNay) : null)}
                    theRieng={(h) => (laNhom(h) ? nhanS(h) : theS(h))} />
                </div>
              : tg
                ? <Bang deu ten={tieuDe} cot={cotT} hang={hangT} {...phuNhom<HT>('ten', oT, (h, c) => (c.key === 'ten' && !nhT.co ? lkLop(h.classId, h.lop) : null))} khung={false} theRieng={(h) => (laNhom(h) ? nhanNhomLop(h) : theT(h))} />
                : <Bang deu day ten={tieuDe} cot={cotL} hang={hangL} {...phuNhom<HL>('ten', oL, (h, c) => (c.key === 'mt' ? tuanLich(h.tuan, homNay) : c.key === 'ten' && !nhL.co ? lkLop(h.classId, h.lop) : null))} khung={false} theRieng={(h) => (laNhom(h) ? nhanNhomLop(h) : theL(h))} />}
              {tt ? <div className="px-5 pb-3"><XemThem {...pt} donVi={t('mục')} /></div> : <div className="px-4"><XemThem {...pt} donVi={t('mục')} /></div>}
            </div>
          )}
    </KhungPanel>
    </KhungGiuHop>
  );
}
