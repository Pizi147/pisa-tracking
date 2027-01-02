import { TheChoGv } from '../yThuc/TraLai.tsx';
import { type CSSProperties, Fragment, type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ErrorState, Level } from '../../ui/ui.tsx';
import { DauHan, DemMuc, GioHan, NhanChoGv, NhanS, BadgeMo, BadgeTabSo } from '../../ui/Nhan.tsx';
import { useSession } from '../../lib/session.tsx';
import type { DaXongTai } from './useDaXong.ts';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { useNgayHan } from '../../ui/hanNgan.ts';
import { mucSosTheoNhan } from '../../lib/format.ts';
import { ChamSpeakingMuc } from './ChamSpeakingMuc.tsx';
import type { WorkItem } from '../worklist/WorkList.tsx';
import { tenBuocSos,
  CASE_CATEGORY_SHORT, CHAM_CHEO, chiaMucTab, dongCuaToi, mucCuaViec, gopLuuTru, KHOA_CHAM_SPEAKING, LOAI_HAN_CUA_VIEC, demPhamVi, donViDem, laChaSos, bacDu, nhanMucCv, deadlineView, hanHien, laCham, laKhan, laViecChamCheo, viecCaLop, mucHanDong, mucTienDo, tuanLich, type MucTab,
  mauMuc, sapKyHieu, tenMonNgan, tenViecDu, chuDuTen, type TenViecDu,
  TEN_GAN_TVV, tenGon,
} from '@shared/domain/index.ts';
import { kemGio } from '@shared/domain/hienThiNgay.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { OPtGhiDe } from './OPtGhiDe.tsx';
import { ODoiCham, nhomDoiCham } from './ODoiCham.tsx';
import { TenGon } from './TenGon.tsx';
import { MuiChev } from '../../ui/HangNhom.tsx';
import { NutXemThem } from '../../ui/PhanTrang.tsx';
import { BacVp } from '../../ui/BadgeDuKien.tsx';
import { lopMuc } from '../../ui/TyLe.tsx';



type ChungDong = {
  onOpen: (it: WorkItem) => void; chon: string | null; xong: ReadonlySet<string>;
  moTrang: (it: WorkItem) => boolean; moCaDong: (it: WorkItem) => boolean;
  /** Đợt 39a-2: dòng Chấm Test bấm là sang trang Test (`moSangTest`) — ghi "n bài", không xổ. */
  sangTest?: (it: WorkItem) => boolean;
  /** V5 (brief 7): việc của người khác — dòng không nút động từ; có nút (tên hành động như chủ việc — N64) khi máy chủ báo `lamThay`. */
  theoDoi: (it: WorkItem) => boolean;
  /** v12 S3: đang xem việc của MỘT GV (id) — dòng của GV đó không lặp tên (dải "Đang xem việc của…" đã nói). */
  nguoiAn?: number | null;
  /** NHẸ HƠN PR-2a (v23 ④ vòng 2): Admin — danh sách không ghi người phụ trách (người phụ trách ở panel lớp). */
  anNguoi?: boolean;
  /** CV-1 (mockup v30, XM-6): cột Phụ trách — Của GV / Tất cả; "Của tôi" ẩn (toàn là mình). */
  coPt?: boolean;
  /** CV-TAB b (mockup `.cn`): mã chi nhánh của dòng — chỉ khi GV có việc ở > 1 chi nhánh. */
  theCn?: (it: WorkItem) => string | null;
  /** Mục "Đã hoàn thành": dòng đã xong gạch tên, chữ mờ. Không có (danh sách việc) = L20: dòng vừa xong ở lại cuối mục, nền xanh lá nhạt, chữ giữ nguyên. */
  gach?: boolean;
  /** N175 ② (chủ SP 08/12): việc bấm xong TRONG PHIÊN — chỉ những dòng này nền xanh lá; việc xong từ trước (máy chủ, tải lại trang) nền thường, ✓ + ngày xanh. Không có = `xong`. */
  phien?: ReadonlySet<string>;
  /** N409: nhóm "n HV" (`gopHien`) nào đang xổ — nơi gọi giữ, để đổi tab / đóng panel / lưu không gập lại. */
  nhomXo?: { mo: (k: string) => boolean; dat: (k: string, mo: boolean) => void };
  /** KHUÔN A (25/11): tab Chấm Speaking — mỗi lớp một dòng; `lop` = lớp đang mở ở panel (`?lc=`), `mo` mở panel của một lớp. */
  chamS?: { lop: number | null; /** QL nhiều GV S: GV (id) của lớp đang mở. */ nguoi: number | null; mo: (it: WorkItem, classId: number) => void;
    /** Rỗng: "Còn: …" và "Việc tiếp ›". */ con: string | null; onTiep: (() => void) | null; /** N475: chữ ở ô tìm đầu trang (đã chuẩn hoá), lớp ở ô "Mọi lớp". */ tim: string; maLop: string | null };
};

/** Tên việc + thẻ mã chi nhánh nhỏ (mockup v17 `.cn`): thẻ dính chữ cuối của tên (không rơi một mình xuống dòng ở 375). */
/** AUDIT-2111 A2-07: cụm "Final Test 45%" / "Progress Test" không bị xuống dòng giữa chừng — chỉ ngắt ở " · ". */
const CUM_TEST = /((?:Progress|Final) Test(?: \d+ ?%)?)/;
const giuCum = (ten: string): ReactNode => (CUM_TEST.test(ten)
  ? ten.split(CUM_TEST).map((x, i) => (i % 2 ? <span key={i} className="whitespace-nowrap">{x}</span> : x)) : ten);
const TenCn = ({ ten, ma }: { ten: string; ma: string | null | undefined }) => {
  if (!ma) return <>{giuCum(ten)}</>;
  const i = ten.lastIndexOf(' ');
  return <>{ten.slice(0, i + 1)}<span className="whitespace-nowrap">{ten.slice(i + 1)}
    <span className="ml-1.5 inline-flex h-[18px] items-center rounded-[5px] border px-1.5 align-[2px] text-xs font-semibold text-dim" style={{ borderColor: 'var(--line-strong)' }}>{ma}</span></span></>;
};

/* AUDIT-UI B4 (mockup `.viec`): [tên + thẻ phụ | hạn 136 px | nút 112 px] từ 640 px — nút dài hơn ("Bàn giao môn P" 122 px, RA-GD-0711) nới cột, không cắt.
   B5 (V18): 375 [tên + phụ, hạn dưới | "›"] — chạm cả dòng, nút ẩn (trừ "n ▾", nút phụ Gia hạn / Bỏ qua / Xuất). */
export const COT_VIEC = 'grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[minmax(0,1fr)_136px_minmax(112px,auto)]';
export const DONG = `grid min-h-[44px] cursor-pointer items-center gap-x-3 gap-y-0.5 px-3.5 py-2.5 sm:min-h-[50px] sm:px-4 sm:py-1.5 ${COT_VIEC}`;
export const O_HAN = 'max-sm:col-start-1 max-sm:row-start-2';
export const O_NUT = 'o-nut max-sm:col-start-2 max-sm:row-span-2 max-sm:row-start-1 max-sm:self-center';
/* Nét cây (tầng 3 dưới tên em): dọc ở 30 px (375: 26), ngang 12 px vào giữa dòng; dòng cuối dừng ở giữa. */
export const NET_CAY = "relative before:absolute before:left-[26px] sm:before:left-[30px] before:top-0 before:bottom-0 before:w-px before:bg-[color:var(--line-strong)] before:content-[''] last:before:bottom-1/2 "
  + "after:absolute after:left-[26px] sm:after:left-[30px] after:top-1/2 after:h-px after:w-3 after:bg-[color:var(--line-strong)] after:content-['']";

/** Biểu tượng nét 16 px của nhóm việc (mockup `IC`) — nhóm phân biệt bằng tên + biểu tượng, một màu nhấn. */
const DUONG_IC: Record<string, ReactNode> = {
  'cham-diem': <><path d="M3 13l.9-3.3L10.6 3a1.4 1.4 0 0 1 2 0l.4.4a1.4 1.4 0 0 1 0 2L6.3 12.1z" /><path d="M9.5 4.1l2.4 2.4" /></>,
  'case-hoc-thuat': <><path d="M3.5 14V2.5" /><path d="M3.5 3h8.5l-1.8 2.7L12 8.5H3.5" /></>,
  'y-thuc': <path d="M8 2l5 2v4c0 3-2.2 5-5 6-2.8-1-5-3-5-6V4z" />,
  'van-hanh': <><rect x="3.5" y="2.5" width="9" height="11" rx="1.5" /><path d="M6 6h4M6 9h4" /></>,
  'cham-cheo': <><rect x="6" y="2" width="4" height="8" rx="2" /><path d="M4 8a4 4 0 0 0 8 0M8 12v2" /></>,
  'bao-ph': <path d="M4.2 2.5h2l1 3-1.4 1a7 7 0 0 0 3.7 3.7l1-1.4 3 1v2a1.5 1.5 0 0 1-1.6 1.5A10 10 0 0 1 2.7 4.1 1.5 1.5 0 0 1 4.2 2.5z" />,
  'sau-thi': <><rect x="2.5" y="3.5" width="11" height="10" rx="1.5" /><path d="M2.5 6.5h11M5.5 2v3M10.5 2v3" /></>,
  'chot-ngay-thi': <><rect x="2.5" y="3.5" width="11" height="10" rx="1.5" /><path d="M2.5 6.5h11M5.5 2v3M10.5 2v3" /></>,
  'bo-sung': <><path d="M4 2.5h5l3 3v8H4z" /><path d="M9 2.5v3h3" /></>,
  /* GD-4a (mockup ⑤ F1 `i-bao`): Tình hình học tập — bóng lời. */
  'tinh-hinh': <path d="M2.5 3.5h11v7h-6l-3 2.5v-2.5h-2z" />,
  /* GD-4a (mockup ⑤ `i-tim`): kính lúp đầu ô gõ tìm. */
  tim: <><circle cx="7" cy="7" r="4.5" /><path d="M10.5 10.5L14 14" /></>,
  duyet: <><circle cx="8" cy="8" r="5.5" /><path d="M5.6 8.2l1.7 1.7 3.2-3.4" /></>,
  /* BO-QUA-XEP-MT: "Đã bỏ qua" — mắt gạch. */
  'bo-qua': <><path d="M2 8s2.2-4 6-4 6 4 6 4-2.2 4-6 4-6-4-6-4z" /><circle cx="8" cy="8" r="1.8" /><path d="M3 13L13 3" /></>,
  /* U01 #3 (audit 03/11): dòng "Cả lớp" / dòng gộp — ô bảng (mockup `.av.vuong`), không số chồng. */
  'ca-lop': <><rect x="2.5" y="3" width="11" height="10" rx="1" /><path d="M2.5 7h11M6 3v10" /></>,
  /* AUDIT-UI CV6: "Lớp tôi dạy" — bảng lớp, không dùng biểu tượng người. */
  'lop-toi-day': <><rect x="2.5" y="2.5" width="11" height="8" rx="1" /><path d="M5 13.5l3-3 3 3M5.5 5.5h5M5.5 7.8h3" /></>,
  /* CV6 (mockup v18): "Yêu cầu của tôi" — phiếu gửi đi, không mượn biểu tượng người của lớp. */
  'yeu-cau': <><path d="M14 2L7 9" /><path d="M14 2l-4.5 12-2.5-5-5-2.5z" /></>,
  /* TU2-4: "PA đang chạy" — đồng hồ (chưa tới hạn). */
  'pa-chay': <><circle cx="8" cy="8" r="5.5" /><path d="M8 5v3.2l2 1.3" /></>,
  /* GV-2 (mockup v22 G5): tab "Đang theo dõi" — mắt ở dải mục / ô đầu dòng; "Vừa xong 7 ngày" — danh sách đã đánh dấu. */
  'theo-doi': <><path d="M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8z" /><circle cx="8" cy="8" r="2" /></>,
  'vua-xong': <><path d="M2.5 4.5l1.2 1.2 2.1-2.4M2.5 10.5l1.2 1.2 2.1-2.4" /><path d="M8 4.5h5.5M8 10.5h5.5" /></>,
  lop: <><circle cx="6" cy="6" r="2.2" /><circle cx="11.2" cy="6.6" r="1.7" /><path d="M2.5 13c.4-2.2 1.8-3.4 3.5-3.4s3.1 1.2 3.5 3.4M10.3 9.7c1.6 0 2.8 1 3.2 3" /></>,
};
export const docGap = (k: string | null): ReadonlySet<string> => {
  try { const v = k && JSON.parse(localStorage.getItem(k) ?? '[]'); return new Set(Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []); } catch { return new Set(); }
};
export const ghiGap = (k: string | null, s: ReadonlySet<string>) => {
  try { if (k) { if (s.size) localStorage.setItem(k, JSON.stringify([...s])); else localStorage.removeItem(k); } } catch { /* không lưu được: lần sau về mặc định mở */ }
};
export const IconNhom = ({ k }: { k: string }) => (
  <svg viewBox="0 0 16 16" aria-hidden className="h-4 w-4 shrink-0 fill-none stroke-current" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round">{DUONG_IC[k] ?? DUONG_IC.lop}</svg>
);
/**
 * GD-4a (mockup ⑤ B, `.av.vuong`): ô vuông 28 px biểu tượng đầu MỌI dòng việc (không có ở em trong khay) — dòng lớp / gộp: ô bảng; Chấm Speaking: micro;
 * Báo cáo PH: tờ giấy. Trang trí — trình đọc màn hình bỏ qua.
 */
/* NHẸ HƠN PR-2a (v23 `.dong`, 60-30-10): bỏ ô biểu tượng đầu dòng — loại việc đã ở đầu mục; mỗi dòng tối đa một điểm màu. */
const AvViec = (_: { it: WorkItem }) => null;
/** Chữ đầu tên em (vòng tròn tầng 2): hai từ cuối ("Vũ Hải Đăng" → "HĐ"). */
export const chuDau = (ten: string) => {
  const w = ten.trim().split(/\s+/);
  return (w.length > 1 ? w[w.length - 2][0] + w[w.length - 1][0] : w[0].slice(0, 2)).toUpperCase();
};

/**
 * CV-1 (N106, N109 ⑥, mockup v30 mục 3): MỘT mục một thẻ — không tách mục thành nhóm con theo loại việc nữa (mục đã theo chặng; tên ngắn của loại việc
 * nằm trên dòng — trường `ten` của máy chủ). Số đầu mục = `dem` (cùng đơn vị badge, `donViDem`).
 */
/** `khac`: mục có dòng của người khác, không đếm (Đợt 81b). */
type SoMuc = { n: number; quaHan: number; ganHan: number; khac?: boolean };
type NhomHien = { key: string; mk: string; label: string; items: WorkItem[]; d: SoMuc };
const tachNhom = (muc: readonly MucTab<WorkItem>[], dem: ReadonlyMap<string, SoMuc>): NhomHien[] =>
  muc.map((m) => ({ key: m.key, mk: m.key, label: m.label, items: m.items, d: dem.get(m.key) ?? { n: 0, quaHan: 0, ganHan: 0 } }));

/**
 * DANH SÁCH MỘT TAB — AUDIT-UI B4 (chủ SP 08/11, mockup `thiet-ke/2026-11-08-audit-ui-mockup.html` khu B4; thay CV-TAB "một thẻ, mục Quá hạn trên cùng"):
 * MỖI MỤC LOẠI VIỆC MỘT THẺ (`chiaMucTab`, mục rỗng ẩn), quá hạn lên đầu mục. Đầu thẻ = dải nhóm (`.dai-nhom`: nền `--surface-2`, vạch trái 3 px nhấn, 15 / 700)
 * · chip "n việc" · "n quá hạn" đỏ (375 cũng ghi đủ chữ — AU-GON A1-11). Dòng: tên = đối tượng 15 / 500 + thẻ phụ | hạn một dòng | nút. Dòng gộp giữ "n em ▾" + khay em.
 * Số đầu mục chỉ từ việc máy chủ trả (`dem`; dòng giữ chỗ vừa xong không đếm). Mỗi mục 10 dòng đầu + "Xem thêm".
 */
export function DanhSachViec({ muc, dem, soHien, dauPhai, luat, nho, cuoi, cum, cotHan, chan, moHet = false, ...dong }: ChungDong & {
  /** v35 L22 (mockup b2, a3): cụm "Hoàn thành hơn 1 tuần" cuối trang — chỉ khi lọc Trạng thái Đã hoàn thành / Tất cả. */
  cum?: DxMuc;
  /** v35 a3: lọc Đã hoàn thành — tiêu đề cột cuối "Hoàn thành". */
  cotHan?: string;
  /** v35 a4: dòng cuối danh sách (đang tìm ở Chưa xong: "+ n việc đã xong khớp · Xem"). */
  chan?: ReactNode;
  /** Khối nối sau mục cuối, CÙNG lưới cột (`.cvA`): "PA đang chạy" — thẳng cột với các mục trên. */
  cuoi?: ReactNode;
  /** GAP-MO (N60): khoá nhớ gập / mở ở trình duyệt = người + tab (vd `u7:bao-ph`); không có = không nhớ. Mục theo khoá mục; mặc định mở. */
  nho?: string;
  muc: readonly MucTab<WorkItem>[];
  dem: ReadonlyMap<string, SoMuc>;
  soHien: number;
  /** N337: đang tìm ở Mọi việc — mọi khoảng hạn mở. */
  moHet?: boolean;
  /** N427: nút "Hạng mục…" (Vận hành) — bên phải đầu mục ĐẦU TIÊN đang hiện; không có mục nào thì một dòng cuối danh sách. */
  dauPhai?: ReactNode;
  /** UI-CV-TVV (P1): luật của tab (vd hạn Trao đổi với PH) — ⓘ ở dải mục đầu, không thành câu trên màn. */
  luat?: ReactNode;
}) {
  const [them, setThem] = useState<Record<string, number>>({});
  /* GAP-MO: tập mục đang gập — đọc lại khi đổi người / tab (đặt state ngay lúc vẽ, không nháy "mở" rồi gập). */
  const khoaNho = nho ? `pisa.cv.gap.${nho}` : null;
  const [gapSt, setGapSt] = useState(() => ({ k: khoaNho, s: docGap(khoaNho) }));
  if (gapSt.k !== khoaNho) setGapSt({ k: khoaNho, s: docGap(khoaNho) });
  const gap = gapSt.s;
  const datGap = (mk: string, g: boolean) => {
    const s = new Set(gap); if (g) s.add(mk); else s.delete(mk);
    setGapSt({ k: khoaNho, s }); ghiGap(khoaNho, s);
  };
  /* N273 c5: Speaking chung gập sẵn; N337: Tuần sau, Sau đó gập sẵn (đang tìm thì mở hết) — mục gập sẵn nhớ lúc MỞ (`mo:`), mục mở sẵn nhớ lúc GẬP. */
  const gapSan = (k: string) => k === 'cham-cheo' || (!moHet && (k === 'han-tuan-sau' || k === 'han-sau'));
  const dangGap = (k: string) => (gapSan(k) ? !gap.has(`mo:${k}`) : gap.has(k));
  const doiGap = (k: string) => (gapSan(k) ? datGap(`mo:${k}`, dangGap(k)) : datGap(k, !dangGap(k)));
  /* Mở panel việc nằm trong mục đang gập (`?viec=`, "Việc tiếp ›") → mục tự mở; chỉ khi việc ĐỔI — người dùng vẫn gập được mục chứa việc đang mở. */
  const nhom = tachNhom(muc, dem);
  const mot = /^(?:han|xong)-/.test(nhom[0]?.key ?? '');
  /* N457: `CumXong` kiểu `chiCuoi` là chân của mục việc đã xong cuối cùng — mục đó đang gập thì không "Xem thêm", không dòng Lưu trữ; chưa tải xong / lỗi / không có mục nào thì vẫn vẽ. */
  const mucXongCuoi = nhom.filter((m) => m.key.startsWith('xong-')).at(-1);
  const soDong = (k: string) => soHien + (them[k] ?? 0);
  /* Đợt 80a câu 7: "Xem thêm" lần đầu thêm `soHien` dòng, từ lần hai mỗi lần 50. */
  const buoc = (da = 0) => (da ? 50 : soHien);
  const hienThem = (k: string) => setThem((s) => ({ ...s, [k]: (s[k] ?? 0) + buoc(s[k]) }));
  /* Một nút mỗi lúc: mục đó còn dòng chưa hiện ("Xem thêm n dòng") thì cụm cũng ẩn; đang tải thêm / tải thêm lỗi thì cụm chỉ còn chữ báo. */
  const conAn = !!cum?.chiCuoi && !!mucXongCuoi && mucXongCuoi.items.length > soDong(mucXongCuoi.key);
  const giauCum = !!cum?.chiCuoi && !!cum.tai.ds && !!mucXongCuoi && (dangGap(mucXongCuoi.key) || (conAn && !cum.tai.dangThem && !cum.tai.loiThem));
  /* Bấm "Xem thêm" của cụm: lượt vừa tải hiện ngay trong mục, không phải bấm thêm "Xem thêm n dòng". */
  const cumVe = cum?.chiCuoi && mucXongCuoi ? { ...cum, chiBao: conAn, tai: { ...cum.tai, xemThem: () => { hienThem(mucXongCuoi.key); cum.tai.xemThem(); } } } : cum;
  const daXo = useRef<string | null>(null);   // N409: việc đang mở nằm trong nhóm "n HV" → nhóm tự xổ, một lần mỗi việc mỗi nhóm; người dùng gập lại thì để yên
  const daMo = useRef<string | null>(null);   // việc đã xử lý — dữ liệu về muộn (`muc` đổi) vẫn tìm được mục, nhưng mỗi việc chỉ tự mở một lần
  useEffect(() => {
    if (!dong.chon) { daMo.current = null; daXo.current = null; return; }
    const m = nhom.find((x) => x.items.some((y) => y.key === dong.chon || y.con?.some((c) => c.key === dong.chon)));
    const hv = m?.items.find((y) => y.gopHien && y.con!.some((c) => c.key === dong.chon))?.key;
    if (hv && daXo.current !== `${dong.chon}|${hv}`) { daXo.current = `${dong.chon}|${hv}`; dong.nhomXo?.dat(hv, true); }
    if (!m || daMo.current === dong.chon) return;
    daMo.current = dong.chon;
    if (dangGap(m.key)) doiGap(m.key);
    const vt = m.key.startsWith('xong-') ? -1 : m.items.filter((x) => !dong.xong.has(x.key)).findIndex((y) => y.key === dong.chon || y.con?.some((c) => c.key === dong.chon));
    if (vt >= soDong(m.key)) setThem((s) => ({ ...s, [m.key]: vt + 1 - soHien }));   // việc đang mở nằm sau "Xem thêm n dòng"
  }, [dong.chon, nhom]);   // eslint-disable-line react-hooks/exhaustive-deps
  /* N495: mở việc / đổi việc thì dòng của nó luôn trong vùng nhìn. Nhóm "n HV" chưa xổ thì tới dòng nhóm trước, xổ xong tới dòng HV; mỗi dòng cuộn một lần nên dữ liệu tải lại không kéo màn. */
  const dongMo = dong.chon ? nhom.flatMap((x) => x.items).find((y) => y.key === dong.chon || y.con?.some((c) => c.key === dong.chon)) : undefined;
  const daCuon = useRef<string | null>(null);
  useLayoutEffect(() => {
    if (!dong.chon) { daCuon.current = null; return; }
    if (daCuon.current === dong.chon) return;
    const tim = (k?: string) => (k ? document.querySelector(`#noi-dung [data-khoa="${CSS.escape(k)}"]`) : null);
    const rieng = tim(dong.chon), hang = rieng ?? tim(dongMo?.key), khoa = rieng ? dong.chon : `${dong.chon}|${dongMo?.key}`;
    if (!hang || daCuon.current === khoa) return;
    daCuon.current = khoa;
    hang.scrollIntoView({ block: 'nearest' });
  }, [dong.chon, dongMo?.key, gapSt, them, dongMo ? dong.nhomXo?.mo(dongMo.key) : false]);   // eslint-disable-line react-hooks/exhaustive-deps
  /* KHUÔN A (24/11): bỏ vạch hạn "Quá hạn / Hạn đến… / Hạn sau…" — quá hạn lên đầu nhóm (máy chủ đã xếp), hạn là ngày tô màu ở mỗi dòng. */
  return (
    <div className="cvA-cq"><div className={`cvA ${dong.coPt ? 'co-pt' : ''} ${mot ? 'cvA-mot' : ''}`} style={{ '--lop-ch': lopCh(nhom.flatMap((m) => m.items)) } as CSSProperties}>
      {/* N337 (mockup v54): chia theo hạn / tuần xong → MỘT khung liền, tiêu đề cột trong khung (`cvA-mot`); chia theo loại việc → mỗi mục một thẻ. */}
      {/* CV-1 (mockup v30 `.cot-dau`): MỘT tiêu đề cột cho cả danh sách, dính đầu khi cuộn; < 720 px (dòng hai tầng) ẩn. */}
      {/* PTA 08/12 (v34 b6): không còn việc đang làm (chỉ còn Đã hoàn thành) → không tiêu đề cột trơ trọi. */}
      {nhom.length > 0 && <div className="cv-cot-dau" aria-hidden><span>{t('Lớp')}</span><span>{t('HV')}</span><span>{t('Việc')}</span>{dong.coPt && <span>{t('Phụ trách')}</span>}<span>{cotHan ?? t('Hạn')}</span></div>}
      {nhom.map((m, i) => {
        const n = soDong(m.key);
        const tatCa = m.items;
        /* L20: dòng vừa xong ở lại cuối mục — luôn hiện, không tính vào 10 dòng đầu / "Xem thêm" (trước đó dòng thứ 11 bị giấu sau Xem thêm). */
        const mucXong = m.key.startsWith('xong-');   // N337: mục việc đã xong — dòng xong là dòng thường, có "Xem thêm"
        const items = mucXong ? tatCa : tatCa.filter((x) => !dong.xong.has(x.key)), oLaiCuoi = mucXong ? [] : tatCa.filter((x) => dong.xong.has(x.key));
        /* N409: số ở đầu mục đếm từng HV, không đếm dòng nhóm. */
        const viecLe = tatCa.flatMap((x): WorkItem[] => (x.gopHien ? x.con! : [x])), soXong = mucXong ? 0 : viecLe.filter((x) => dong.xong.has(x.key)).length;
        /* N337: mục theo hạn / theo tuần xong trộn mọi loại — dòng ghi đủ tên việc; mục theo hạng mục thì bỏ phần đầu mục đã nói. */
        const ghiMuc = /^(?:han|xong)-/.test(m.key);
        const qua = m.key === 'han-qua';   // số = "n quá hạn" ở đầu trang (+ dòng theo dõi Báo cáo PH đã qua hạn: Đợt 25 c7)
        /* GD-1: mục Speaking là việc chung của nhóm GV Speaking — `ChamSpeakingMuc` (một lớp một dòng) khi là việc của MỘT người. CV-1: đếm việc như mục khác (N102). */
        const chung = m.mk === 'cham-cheo';
        const dongGap = dangGap(m.key), maMuc = `muc-${m.key.replace(':', '-')}`;
        const d = m.d, soMuc = qua ? d.quaHan : d.n, hv = ghiMuc || chung ? 0 : soHvMuc(d.khac ? dongCuaToi(viecLe) : viecLe);
        /* KHUÔN A (25/11): việc Chấm Speaking của MỘT người → mỗi lớp một dòng + ô tìm + Chi nhánh khác gập (`ChamSpeakingMuc`); nhiều người (QL "Tất cả") giữ dòng gộp cũ. */
        if (chung && dong.chamS && tatCa.length && tatCa.every((x) => x.key === KHOA_CHAM_SPEAKING)) {
          const cs = dong.chamS;
          return <Fragment key={m.key}>{tatCa.map((itCham, j) => (
            <ChamSpeakingMuc key={`${m.key}|${itCham.ownerId ?? ''}`} nguoi={itCham.mine ? null : itCham.ownerId ?? null} gv={tatCa.length > 1 ? itCham.owner ?? null : null} stt={j}
              moSan={dong.chon === itCham.key && (!cs.nguoi || cs.nguoi === itCham.ownerId)} lopChon={cs.lop} onMo={(id) => cs.mo(itCham, id)} con={cs.con} onTiep={cs.onTiep} timTren={cs.tim} maLop={cs.maLop} tieuDe={itCham.tieuDe}
              veDai={(o) => <DaiNhom k="cham-cheo" nhan={o.nhan} so={o.so} mo={o.mo} onMo={o.onMo} trungTinh chevSauTen dieuKhien={o.mo ? o.dk : undefined} phu={o.phu} luat={o.luat ?? (i === 0 && j === 0 && o.dk === 'muc-cham-cheo-0' ? luat : undefined)} />}
              han={(due) => (due ? <HanA it={{ due, group: 'score', key: itCham.key } as unknown as WorkItem} daXong={false} /> : <span className="cvA-hn" />)} />
          ))}</Fragment>;
        }
        return (
          <section key={m.key} data-muc={m.key} className="card cvA-sub overflow-clip p-0" aria-label={m.label}>
            {/* v35 (rà A a2 · a3): mục có việc xong — đầu mục đếm việc đang làm, ghi riêng "m xong"; mục chỉ còn việc xong (lọc Đã hoàn thành) chỉ "m xong", không quá hạn. */}
            <DaiNhom nhan={chung ? t('Speaking chung') : m.label} so={chung ? tatCa.reduce((a, x) => a + (x.soBai ?? 0), 0) : ghiMuc ? (mucXong ? `${m.items.length}${cum?.tai.tiep && i === nhom.length - 1 ? '+' : ''}` : d.khac && !soMuc ? undefined : soMuc) : (soXong && !(items.length && d.n)) || (d.khac && !d.n) ? undefined : d.n}
              kem={chung || ghiMuc ? undefined : soXong ? t('{x} xong', { x: soXong }) : hv > d.n ? t('{h} HV', { h: hv }) : undefined}
              mo={!dongGap} onMo={() => doiGap(m.key)} qua={qua} gan={m.key === 'han-hom-nay' && mauMuc(d) === 'vang'}
              phuPhai={i === 0 ? dauPhai : undefined} dieuKhien={dongGap ? undefined : maMuc} luat={i === 0 ? luat : undefined}
              phu={!ghiMuc && items.length && d.quaHan > 0 ? <BadgeTabSo b={{ so: d.quaHan, n: d.n, quaHan: d.quaHan, ganHan: 0 }} /> : null} />
            {!dongGap && <div id={maMuc} className="cvA-sub">
            <ul className="cvA-sub">
              {[...items.slice(0, n), ...oLaiCuoi].map((x) => (
                <li key={`${x.key}|${x.ownerId ?? ''}`} className="cvA-sub">
                  <DongA it={x} muc={ghiMuc ? null : m.label} {...dong} />
                </li>
              ))}
            </ul>
            {/* N589: hết dòng ẩn thì "Thu gọn"; mục còn lượt tải ở máy chủ (cụm `chiCuoi`) giữ nút của cụm, không thu. */}
            {(items.length > n || ((them[m.key] ?? 0) > 0 && items.length > soHien && !(cum?.chiCuoi && m.key === mucXongCuoi?.key && cum.tai.tiep))) && (
              <NutXemThem n={Math.min(buoc(them[m.key]), items.length - n)} mo={items.length <= n} donVi={t('dòng')}
                onBam={() => (items.length > n ? hienThem(m.key) : setThem((s) => ({ ...s, [m.key]: 0 })))} />
            )}
            </div>}
          </section>
        );
      })}
      {cuoi}
      {chan}
      {cumVe && !giauCum && <CumXong dx={cumVe} dong={dong} coTren={muc.length > 0} />}
      {dauPhai && !nhom.length && <div className="flex justify-end px-1">{dauPhai}</div>}
    </div></div>
  );
}

/**
 * TẦNG ① — ĐẦU MỤC (CV-1, mockup v30 `.ds-dau`): nền `--surface-2`, vạch trái 3 px nhấn (`trungTinh` xám), mũi tên gập / mở ĐẦU dải (˄ mở · ˅ gập), tên 16 / 700,
 * "n việc" (số đậm), "k quá hạn" đỏ. CẢ DẢI là một nút (lớp phủ `after:`); ⓘ và phần phụ nằm trên lớp phủ nên vẫn bấm riêng. Dùng chung cho Đang theo dõi,
 * PA đang chạy, Đã bỏ qua, Yêu cầu của tôi — mọi đầu mục cùng dáng. Không biểu tượng nhóm (mockup v30).
 */
/** Mockup v35 p1 / c3 (v30 `don`): đầu mục "n việc · m HV" khi có dòng nhiều HV (lô, cả lớp) — m = HV khác nhau (`demPhamVi`, cùng hàm dòng phạm vi).
 *  Không ghi ở mục đếm bài (Chấm điểm) và mục có việc không gắn HV (việc tay); mục xong một phần chỉ "n việc · x xong" (mockup a2). */
function soHvMuc(items: readonly WorkItem[]): number {
  if (items.some((x) => x.group === 'score' || x.soBai || x.key === KHOA_CHAM_SPEAKING || (x.studentId === null && !x.emIds?.length && !x.con?.length))) return 0;
  return demPhamVi(items, false).so;
}
export function DaiNhom({ nhan, so, kem, mo, onMo, luat, phu, phuPhai, trungTinh = false, dieuKhien, qua = false, gan }: {
  /** N337: mục Quá hạn — tên và số đỏ. */
  qua?: boolean;
  /** N349: mục Hôm nay tên vàng. N590: viên số không tô vàng. */
  gan?: boolean;
  /** Mã biểu tượng cũ — giữ chữ ký cho nơi gọi, mockup v30 không vẽ biểu tượng. */
  k?: string; nhan: string; /** N590: số cạnh tiêu đề, chỉ số. */ so?: number | string; /** Số loại khác đi kèm, có đơn vị ("12 HV", "3 xong"). */ kem?: string; mo: boolean; onMo: () => void; luat?: ReactNode; phu?: ReactNode; phuPhai?: ReactNode; trungTinh?: boolean;
  /** Giữ chữ ký cũ (vị trí mũi tên nay luôn ở đầu dải). */
  chevPhai?: boolean; chevSauTen?: boolean;
  /** `id` vùng được gập / mở (chỉ truyền khi vùng đang vẽ) → `aria-controls`. */
  dieuKhien?: string;
}) {
  return (
    <h2 className={`relative m-0 flex min-h-[46px] items-center gap-x-2 pl-1.5 pr-5 text-[13px] font-medium leading-snug bg-[color:var(--surface-2)] hover:bg-[color:var(--accent-soft)] has-[:focus-visible]:shadow-[inset_0_0_0_2px_var(--accent)] max-sm:flex-wrap max-sm:pr-3 max-sm:[&:has(select)]:pb-2 max-sm:[&:has(select)>.dai-luat]:order-[99] max-sm:[&:has(select)]:before:order-[97] max-sm:[&:has(select)]:before:basis-full max-sm:[&:has(select)]:before:content-[''] ${mo ? 'border-b' : ''}`}
      style={{ borderBottomColor: 'var(--line)' }} data-trung-tinh={trungTinh || undefined}>{/* N307 (mockup v45): đầu nhóm không vạch trái (cả nhóm trung tính) — vạch chỉ ở dòng đang mở. */}
      <button type="button" aria-expanded={mo} aria-controls={dieuKhien} onClick={onMo}
        className="group flex min-h-[44px] min-w-0 appearance-none items-center gap-2.5 border-0 bg-transparent py-2 text-left after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
        <MuiChev noi mo={mo} />
        <span className={`min-w-0 text-[16px] font-bold ${qua ? 'text-late' : gan ? 'text-soon' : 'text-[color:var(--text)]'}`}>{nhan}</span>
        {so != null && (qua ? <BadgeTabSo b={{ so: Number(so), n: Number(so), quaHan: Number(so), ganHan: 0 }} /> : <BadgeMo so={so} />)}
        {kem && <span className="shrink-0 whitespace-nowrap tabular-nums text-dim">{kem}</span>}
      </button>
      {luat && <span className="dai-luat relative z-[1] inline-flex">{luat}</span>}
      {/* Có ô chọn (Speaking CN khác — chủ SP 08/12): 375 tan khung: hàng tên = tên · số việc · chữ phụ; ::before ngắt hàng, hàng 2 = ô chọn (nơi gọi đặt `order-[98]`) rồi ⓘ (không đủ chỗ trên hàng tên). */}
      {phu && <span className="relative z-[1] flex shrink-0 items-center gap-x-2.5 whitespace-nowrap empty:hidden max-sm:has-[select]:contents">{phu}</span>}
      {phuPhai && <span className="relative z-[1] ml-auto shrink-0 whitespace-nowrap max-sm:basis-full max-sm:pb-2 max-sm:text-right">{phuPhai}</span>}
    </h2>
  );
}

export type DxMuc = { /** N337: việc đã xong đã nằm ở các mục theo tuần phía trên — cụm chỉ còn đang tải / lỗi / trống / Xem thêm / Lưu trữ. */ chiCuoi?: boolean; /** N457: mục phía trên còn dòng chưa hiện — chỉ chữ báo đang tải / lỗi, không nút. */ chiBao?: boolean; mo: boolean; doiMo: () => void; tai: DaXongTai; loc: (it: WorkItem) => boolean; so: number | null; tim?: string; /** L24: đường Lưu trữ › Công việc (việc xong cũ hơn 30 ngày). */ luuTru?: string };
/**
 * v35 L22 (mockup b2, a3; thay "Đã hoàn thành" gập của v34 N142): cụm "Hoàn thành hơn 1 tuần" — việc xong 8 – 30 ngày trước của nhóm, chia mục loại việc,
 * mới trước, cột cuối = ngày xong, "Xem thêm" theo lượt máy chủ. Việc xong ≤ 7 ngày đứng cuối đúng mục ở trên (trang ghép). Lỗi / đang tải chỉ ở cụm này.
 */
function CumXong({ dx, dong, coTren }: { dx: DxMuc; dong: ChungDong; /** Đợt 36c: các mục phía trên còn dòng (vừa làm xong) — không ghi "Không có việc nào khớp bộ lọc" ngay dưới. */ coTren: boolean }) {
  const hien = (dx.tai.ds ?? []).filter(dx.loc);
  const xong = new Set([...dong.xong, ...hien.map((x) => x.key)]);
  const daTai = !!dx.tai.ds;
  /* ponytail: số = dòng đã tải của cụm, cộng phần máy chủ còn (`so` − đã tải) khi còn lượt sau — đúng khi việc ≤ 7 ngày đã tải hết (máy chủ xếp mới trước). */
  const n = dx.tai.tiep && dx.so != null ? Math.max(hien.length, dx.so - (dx.tai.ds?.length ?? 0) + hien.length) : hien.length;
  const muc = dx.chiCuoi ? [] : chiaMucTab(hien);
  if (dx.chiCuoi && daTai && (hien.length > 0 || coTren) && !dx.tai.tiep && !dx.luuTru) return null;
  return (
    <section className="card cvA-sub overflow-clip p-0" aria-label={dx.chiCuoi ? t('Đã xong') : t('Hoàn thành hơn 1 tuần')}>
      {!dx.chiCuoi && <DaiNhom nhan={t('Hoàn thành hơn 1 tuần')} so={dx.mo && daTai ? n : undefined} mo={dx.mo} onMo={dx.doiMo} trungTinh dieuKhien={dx.mo ? 'muc-da-xong' : undefined}
        phu={<span className="font-normal text-dim">{t('8 – 30 ngày trước')}</span>} />}
      {(dx.mo || dx.chiCuoi) && <div id="muc-da-xong" className="cvA-sub">
        {dx.tai.loi && !hien.length ? (
          /* mockup v34 b8: dải lỗi ⚠ + Thử lại, nói rõ phần đang làm không ảnh hưởng. */
          <div className="px-4 py-3"><ErrorState message={t('Chưa tải được việc đã xong.')} hint={t('Việc đang làm ở trên vẫn dùng được.')} onRetry={dx.tai.reload} /></div>
        ) : !daTai ? <p className="m-0 px-5 py-3 text-dim" aria-busy>{t('Đang tải…')}</p>
          : !hien.length && !dx.tai.tiep ? !(dx.chiCuoi && coTren) && <p className="m-0 px-5 py-3 text-dim" role="status">{dx.chiCuoi ? t('Không có việc nào khớp bộ lọc') : dx.tim ? t('Không có việc hoàn thành 8 – 30 ngày trước khớp “{q}”.', { q: dx.tim }) : t('Không có việc hoàn thành 8 – 30 ngày trước.')}</p>
            : muc.map((m, i) => (
              <div key={m.key} className="cvA-sub">
                <div className="flex items-baseline justify-between gap-3 border-t px-5 pb-1 pt-3 text-[13px] font-semibold text-dim first:border-t-0" style={{ borderColor: 'var(--line)' }}>
                  <span>{m.label} <b className="ml-1.5 tabular-nums text-[color:var(--text)]">{m.items.length}</b></span>{i === 0 && <span aria-hidden className="text-xs text-faint">{t('Hoàn thành')}</span>}
                </div>
                <ul className="cvA-sub">
                  {m.items.map((x) => <li key={x.key} className="cvA-sub"><DongA it={x} muc={m.label} {...dong} xong={xong} gach /></li>)}
                </ul>
              </div>
            ))}
        {dx.tai.tiep ? (
          <div className="border-t px-5 py-2.5" style={{ borderColor: 'var(--line)' }}>
            {!dx.chiBao ? <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-[30px]" disabled={dx.tai.dangThem} onClick={dx.tai.xemThem}>{dx.tai.dangThem ? t('Đang tải…') : t('Xem thêm')}</button>
              : dx.tai.dangThem && <span role="status" className="text-dim">{t('Đang tải…')}</span>}
            {dx.tai.loiThem && <p role="alert" className="m-0 mt-1.5 text-[13px] text-bad">{t('Chưa tải được — bấm Xem thêm lại.')}</p>}
          </div>
        ) : daTai && dx.luuTru && (
          /* mockup v35 b2 (L24): hết lượt 30 ngày — việc cũ hơn ở Lưu trữ, không kèm số (không gọi thêm máy chủ). */
          <div className="border-t px-5 py-1.5" style={{ borderColor: 'var(--line)' }}>
            <Link to={dx.luuTru} className="inline-flex min-h-[44px] items-center text-[13px] font-semibold text-[color:var(--accent-strong)] di-trang no-underline sm:min-h-[32px]">{t('Việc cũ hơn 30 ngày ở Lưu trữ ›')}</Link>
          </div>
        )}
      </div>}
    </section>
  );
}

/**
 * L24 (XM-10, mockup v35 f0 – f4): Lưu trữ › Công việc — việc xong cũ hơn 30 ngày của nhóm đang chọn. Mục loại việc (cùng đầu mục Công việc) → N366
 * (mockup v58 #lt): xếp theo mã lớp (`gopLuuTru`), mã lớp chỉ ghi ở dòng đầu của lớp → dòng ✓ như cụm "Hoàn thành hơn 1 tuần"; bấm dòng = trang của việc.
 */
export function DanhSachLuuTru({ tai, tim, onOpen }: { tai: DaXongTai; tim: string; onOpen: (it: WorkItem) => void }) {
  const [gap, setGap] = useState<ReadonlySet<string>>(() => new Set());
  const ds = tai.ds ?? [], mucs = gopLuuTru(ds);
  const dong: ChungDong = { onOpen, chon: null, xong: new Set(ds.map((x) => x.key)), moTrang: () => true, moCaDong: () => false, theoDoi: () => false, gach: true };
  if (tai.loi && !ds.length) return <ErrorState message={t('Chưa tải được việc đã xong.')} onRetry={tai.reload} />;
  if (!tai.ds) return <p className="m-0 px-1 py-3 text-dim" aria-busy>{t('Đang tải…')}</p>;
  if (!ds.length) return <p className="card m-0 px-5 py-4 text-dim" role="status">{tim ? t('Không có việc trong Lưu trữ khớp “{q}”.', { q: tim }) : t('Chưa có việc nào trong Lưu trữ.')}</p>;
  return (
    <div className="cvA-cq"><div className="cvA">
      <div className="cv-cot-dau" aria-hidden><span>{t('Lớp')}</span><span>{t('HV')}</span><span>{t('Việc')}</span><span>{t('Hoàn thành')}</span></div>
      {mucs.map((m) => {
        const dongGap = gap.has(m.key), ma = `lt-${m.key.replace(':', '-')}`;
        const n = m.lop.reduce((k, g) => k + g.items.length, 0);
        return (
          <section key={m.key} className="card cvA-sub overflow-clip p-0" aria-label={m.label}>
            <DaiNhom nhan={m.label} so={n} mo={!dongGap} dieuKhien={dongGap ? undefined : ma}
              onMo={() => setGap((s) => { const x = new Set(s); if (dongGap) x.delete(m.key); else x.add(m.key); return x; })} />
            {!dongGap && <div id={ma} className="cvA-sub">
              {m.lop.map((g) => (
                <ul key={g.khoa} className={`cvA-sub ${g.khoa ? 'lt-lop' : ''}`} aria-label={g.khoa || undefined}>
                  {g.items.map((x) => <li key={x.key} className="cvA-sub"><DongA it={x} muc={m.label} {...dong} /></li>)}
                </ul>
              ))}
            </div>}
          </section>
        );
      })}
      {tai.tiep && !mucs.every((m) => gap.has(m.key)) && (
        <div className="flex flex-col items-center">
          <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-[30px]" disabled={tai.dangThem} onClick={tai.xemThem}>{tai.dangThem ? t('Đang tải…') : t('Xem thêm')}</button>
          {tai.loiThem && <p role="alert" className="m-0 mt-1.5 text-[13px] text-bad">{t('Chưa tải được — bấm Xem thêm lại.')}</p>}
        </div>
      )}
    </div></div>
  );
}

/*
 * v12 S12 — RANH GIỚI HAI BẬC bằng đường kẻ (không nền xen kẽ: nền đã mang nghĩa dải nhóm / đang chọn / đang rê): bậc 1 giữa hai em, hai dòng "Cả lớp",
 * vạch hạn — 1 px viền ô (`--o-nhap-vien`, tối 3,8 : 1) hết bề ngang; bậc 2 giữa hai việc của CÙNG em — 1 px `--line` bắt đầu từ chữ tên việc.
 */
export const BAC_1 = { borderColor: 'var(--o-nhap-vien)' };
/** Kẻ bậc 2 (v12 S12): giữa hai việc của cùng em, từ chữ tên việc (54 px; 375: 46 px) tới mép phải. `li` cha đã `relative` (`NET_CAY`). */
export const KeBac2 = () => <span aria-hidden className="absolute left-[46px] right-3 top-0 h-px sm:left-[54px] sm:right-4" style={{ background: 'var(--line)' }} />;

/** Chung của một dòng việc: dòng gộp (`con`), đã xong, đang chọn, người giữ việc. */
function useDong(it: WorkItem, { chon, xong, moCaDong, nguoiAn, anNguoi, gach, phien }: ChungDong) {
  const con = it.con?.length && !moCaDong(it) ? it.con : null;
  const caLop = viecCaLop(it);
  /* QL Tất cả: người giữ việc cuối ô chi tiết. v12 S3: không lặp điều đã biết — việc của tôi, việc của GV đang xem (`nguoiAn`),
     bài chấm chéo ("GV chấm chéo" = tên nhóm), Admin (người phụ trách ở panel lớp) không ghi người. */
  const cc = laViecChamCheo(it) || dich(it.statusLabel) === CHAM_CHEO;
  const nguoi = (anNguoi && !it.xong) || it.mine || cc || (nguoiAn != null && it.ownerId === nguoiAn) ? null : it.owner ?? (it.ownerId === null && !caLop ? t('Chưa có người') : null);
  /* CV-1 (mockup v30 a4): cột Phụ trách (Của GV / Tất cả) — tên người giữ việc ở MỌI dòng, cả việc của chính người xem. */
  const { session } = useSession();
  const pt = cc && !(it.xong && it.mine === false && it.owner) ? t('GV Speaking') :   // N274 (bấm thử PR-59): Speaking đã chấm của người khác — tên người chấm
    it.nguoiGop?.length ? it.nguoiGop.join(', ') :   // Đợt 39a-2: dòng Điểm của Admin gộp nhiều GV
    it.mine ? session?.user?.fullName ?? '' : it.owner ?? (it.ownerId === null && !caLop ? t('Chưa có người') : '');
  return { con, daXong: xong.has(it.key), dangChon: chon === it.key, nguoi, pt, oLai: !gach && (phien ?? xong).has(it.key) };
}

/** v12 S13: NGƯỜI = chữ thường mờ (S1: 400) + biểu tượng người — nhận ra không cần đọc, khác tên việc / chip / hạn. */
export function NguoiGiu({ ten, vai }: { ten: string; vai?: string | null }) {
  const nhanVai = vai ? dich(vai) : null;
  return (
    /* RA-GD-0711: tên người xuống dòng thay vì "Phạm Thu T…" (cột 150 px của Chờ duyệt) — tên cắt mất nghĩa. */
    <span className="inline-flex min-w-0 max-w-full items-start gap-[5px] pl-0.5 text-[13px] font-normal leading-snug text-dim" title={nhanVai ? `${ten} · ${nhanVai}` : ten}>
      <svg aria-hidden viewBox="0 0 12 12" className="mt-[3px] h-3 w-3 shrink-0 fill-none stroke-[color:var(--text-faint)]" strokeWidth={1.5}>
        <circle cx="6" cy="4" r="2.2" /><path d="M1.8 11c.5-2.3 2.1-3.5 4.2-3.5s3.7 1.2 4.2 3.5" />
      </svg>
      {/* [XM] #939: vai người gửi với em (máy chủ gắn) — chữ mờ hơn tên, không đậm, cùng hàng (M10). NHAN-MOT-DONG (audit C5): "tên · vai" một dòng
        * khi cột đủ chỗ; tên quá dài mới xuống dòng (không cắt "…"). */}
      <span className="min-w-0 [overflow-wrap:anywhere]">{ten}{nhanVai && <span className="whitespace-nowrap text-faint">{' · '}{nhanVai}</span>}</span>
    </span>
  );
}

/** Tên việc bỏ tên em (máy chủ ghép "Xác nhận Case R · {em}") — tên em đã ở tầng ②. */
/** XM-O-TAB-375: < 720 px cột Lớp của mục rộng theo mã lớp dài nhất trong mục (mã 13 ký tự không gãy hai dòng; mục mã ngắn giữ 84 px cho tên HV). */
export const lopCh = (ds: readonly { classCode: string | null; con?: readonly { classCode: string | null }[] | null }[]) => Math.max(0, ...ds.flatMap((x) => [x, ...(x.con ?? [])]).map((x) => x.classCode?.length ?? 0));
const tenBoEmGoc = (it: WorkItem) => {
  const vi = it.group === 'bao_ph_yt' && it.phu ? it.phu : it.tieuDe;
  return vi.split(' · ').filter((x) => !x.startsWith(it.studentName)).join(' · ') || vi;
};
export const tenBoEm = (it: WorkItem) => tenViec(tenBuocSos(it) ?? tenBoEmGoc(it));
/** GD-1b (chủ SP lời 24, `04-thiet-ke.md` mục 14; mockup ⑤ B): MỌI dòng việc một dạng "Lớp · tên việc ngắn" — kể cả việc của một em (tên em là thẻ phụ). */
/** U01 #15: tên việc máy chủ đã ghép "{thao tác} · {kỹ năng}" (`mywork.ts sauCham`) — web chỉ dịch. */
/* N126 ③: tên bậc trong tên việc dạng ngắn — "Trao đổi với PH · RP1", "WL1". */
export const tenViec = (vi: string) => bacDu(vi.split(' · ').map((x) => dich(x)).join(' · '));
/**
 * AUDIT-UI B4 (CV1, chủ SP 08/11): ở DANH SÁCH, tên dòng = đối tượng ("Nhập điểm Listening, Reading" → "Listening, Reading") — động từ đã ở tên mục và ở nút.
 * Chỉ loại việc mà tên mục nói đúng động từ đó (Chấm điểm › Mock Test…, Phương án › Thêm PA, Mô tả Case, Kết quả PA). Panel, "Tiếp: …" giữ tên đủ (`tenBoEm`).
 */
/* AUDIT-1611 A1-13: tab Case một khuôn "Lớp · Kỹ năng · Lượt" — bỏ cả động từ của Xác nhận Case / Xác nhận PA / Chọn PA (động từ ở nút). */
const DONG_TU: Partial<Record<string, RegExp>> = { score: /^Nhập điểm /, no_plan: /^Thêm (?=PA )/, ghi_nhan_xet: /^Mô tả Case · /, ghi_ket_qua_pa: /^Ghi kết quả PA · /,
  cause: /^Xác nhận Case · /, xem_nx_s: /^Xác nhận Case · /, xac_nhan_pa: /^(Xác nhận|Chọn) PA · / };
const boDongTu = (group: string, vi: string) => { const r = DONG_TU[group]; return (r && vi.replace(r, '')) || vi; };

/**
 * Tuần là MỘT thẻ riêng "W4 JUL" (AUDIT-UI B4 — mockup bỏ chữ "tuần" của U01 #3: thẻ tách riêng, có tháng, không lẫn W1 Writing).
 * Lượt Progress / Final đi liền tuần trong một thẻ: "Progress Test W3 AUG" → "Progress W3 AUG".
 */
const MA_TUAN = /\b(W[1-5] [A-Z]{3}(?: \d{4})?)\b/;
const LA_SO = /^\d+ (em|việc|bài|HV|lớp)$/;
const tachTuan = (x: string): string[] => {
  if (x.startsWith(t('Kỳ {ky}', { ky: '' }))) return [dich(x)];   // A1-10: thẻ kỳ ("{kỳ} W4 AUG – W1 SEP") một chip, không tách mã tuần
  const m = MA_TUAN.exec(x);
  if (!m) return [dich(x)];
  const truoc = x.slice(0, m.index).trim();
  const sau = x.slice(m.index + m[0].length).trim();
  const loai = /^(Progress|Final) Test$/.exec(truoc);
  return [loai ? `${loai[1]} ${m[1]}` : truoc ? dich(truoc) : '', loai ? '' : m[1], sau ? dich(sau) : ''].filter(Boolean);
};
/** Chuỗi phụ "a · b · c" của máy chủ → thẻ phụ (mockup `.the-phu .tag.nhat`): lượt · tuần · số bài / em / việc. */
export const thePhu = (ds: readonly (string | null | undefined)[]) => ds.filter((x): x is string => !!x).flatMap((x) => x.split(' · ')).flatMap(tachTuan);
/**
 * Thẻ phụ — v12 S2: MỘT hàng, thiếu chỗ thì cắt "…" (rê chuột thấy đủ, `title`); S1: chữ 500 mờ; S13: lượt / tuần / số = chip NỀN NHẠT góc 6,
 * loại việc (`vien`, Chờ bạn duyệt) = chip VIỀN — hai dáng, không ghép thành chuỗi "a · b · c".
 */
export function ThePhu({ ds, vien = [], xuong = false }: { ds: readonly string[]; vien?: readonly string[]; /** AU-GON A1-20: thẻ xuống dòng, không cắt "…" (dải việc hồ sơ HV). */ xuong?: boolean }) {
  if (!ds.length && !vien.length) return null;
  const the = `min-w-0 shrink rounded-md px-1.5 text-xs font-medium leading-5 text-dim ${xuong ? 'break-words' : 'h-5 truncate'}`;
  return (
    <span className={`mt-[3px] flex min-w-0 items-center gap-[3px] ${xuong ? 'flex-wrap' : 'flex-nowrap overflow-hidden'}`}>
      {vien.map((x, i) => <span key={`v${i}`} title={x} className={`${the} border leading-[18px]`} style={{ borderColor: 'var(--line-strong)' }}>{x}</span>)}
      {ds.map((x, i) => <span key={i} title={x} className={the} style={{ background: 'var(--surface-2)' }}>{x}</span>)}
    </span>
  );
}

/* ───────────────────────── KHUÔN A (v24 `cong-viec-gon`, chủ SP 24/11) ─────────────────────────
 * Mỗi dòng MỘT lớp: bốn ô lớp · ai (tên em / "n em") · chi tiết · hạn, không cột nút. Cả dòng bấm được; "n em" có mũi tên mở ra từng em ngay dưới (cùng bộ cột).
 * Hạn luôn là ngày dd/mm/yyyy, chỉ tô màu chữ. Chi tiết ở `index.css` (`.cvA*`). Thao tác phụ (Hoàn thành · Gia hạn · Bỏ qua · Không thi · Xuất) vẫn có — một hàng nút nhỏ
 * ngay dưới dòng, không thành cột ([XM] khop-khac.md). */
export function HanA({ it: goc, daXong, xanh = false }: { it: WorkItem; daXong: boolean; /** v35 b1: dòng xong trong mục — ✓ + ngày màu xanh. */ xanh?: boolean }) {
  const { homNay, gioNay } = useNgayNghiepVu();
  const ngayHan = useNgayHan();
  const it: WorkItem = { ...goc, ...hanHien(goc) } as WorkItem;
  if (daXong && xanh) return (
    <span className="cvA-hn text-ok"><span className="sr-only">{t('Xong')} </span>{ngayHan(it.xong ?? homNay)}</span>);   // K2-19: một nhãn "Xong" cho mọi dòng đã xong (cùng nhánh dưới)
  /* PTA 08/12 (mockup v34 b2, thay v30 b10): dòng xong — ✓ một lần đầu tên, tên không gạch; cột này chỉ NGÀY XONG (máy chủ `xong`; vừa lưu trong phiên = hôm nay). */
  if (daXong) return <span className="cvA-hn"><span className="sr-only">{t('Xong')} </span>{ngayHan(it.xong ?? homNay)}</span>;
  if (!it.due) {
    return <span className="cvA-hn">{laViecChamCheo(it) ? null : <span className="sr-only">{t('không hạn')}</span>}</span>;
  }
  /* GV-2 / TL-1: "Chờ GV sửa" — hạn tạm dừng, không tự so ngày ra "quá hạn" (viên "tạm dừng", ngày ở title). */
  /* KC-1 (chủ SP 02/12 "Khẩn PHẢI hiện rõ"): dòng tạm dừng vẫn mang nhãn "Khẩn" trước "tạm dừng". */
  if (it.choGvSua && it.urgency !== 'overdue') return <span className="cvA-hn">{laKhan(it) && <b className="cv-nhan-khan">{t('Khẩn')}</b>}<NhanChoGv title={t('hạn {ngay}', { ngay: kemGio(ngayHan(it.due), it.gio) })}>{t('tạm dừng')}</NhanChoGv></span>;
  const v = deadlineView({ kind: LOAI_HAN_CUA_VIEC[it.group] ?? 'viec-van-hanh', due: it.due, today: homNay, ky: it.ky });
  const muc = mucHanDong(it, homNay, gioNay);
  /* CV-1 (N102, N105, mockup v30): Khẩn cấp = nhãn chữ "Khẩn" ngay trước ngày; ngày GIỮ màu hạn (đỏ = quá hạn). */
  /* N307 (kế hoạch PR-85 mục 5 ⑤): "hạn sửa riêng" không còn dưới ngày trên dòng — vẫn ở panel theo dõi. */
  return <span title={v.text} className={`cvA-hn ${muc === 'xa' ? '' : muc}`}>{laKhan(it) && <b className="cv-nhan-khan">{t('Khẩn')}</b>}<DauHan muc={muc} /><span>{ngayHan(it.due)}<GioHan gio={it.gio} /></span></span>;
}

const MuiDi = () => <svg viewBox="0 0 16 16" aria-hidden className="cvA-di"><path d="M6 3.5 10.5 8 6 12.5" /></svg>;
const duyNhat = (ds: readonly (string | null | undefined | false)[]) => [...new Set(ds.filter((x): x is string => !!x))];

/** Kỹ năng gộp "L R W1 W2 S" của việc điểm (thứ tự cố định; dòng gộp Admin nối nhiều dòng). */
const MON_GON = CASE_CATEGORY_SHORT as Record<string, string>;
const THU_KN = ['listening', 'reading', 'writing', 'writing1', 'writing2', 'speaking', 'listening_speaking', 'reading_writing'];
const thuKn = (k: string) => { const i = THU_KN.indexOf(k); return i < 0 ? THU_KN.length : i; };
/** Tuần của dòng: mã tuần trong nhãn · không có thì từ `tuanThi`. Dòng gộp nhiều tuần → null (không ghi tuần của một con lên cả dòng). */
function tuanDong(it: WorkItem): string | null {
  const ds = it.con?.length ? it.con : [it];
  const tuan = new Set(ds.map((x) => MA_TUAN.exec(x.contextLabel ?? '')?.[1] ?? (x.tuanThi ? tuanLich(x.tuanThi) : null)));
  return tuan.size === 1 ? [...tuan][0] : null;
}
export function dongDiem(it: WorkItem): { n: number; /** Ô kỹ năng; Đợt 50a: môn tự đặt ghi tên môn ("Toán", "Văn/Sử & Địa"), không mã `m:`. */ mon: string[] } | null {
  if (it.group !== 'score' || !it.classCode) return null;
  const ds = laCham(it);
  const em = new Set(ds.flatMap((x) => x.emIds ?? (x.studentId !== null ? [x.studentId] : [])));
  const kns = [...new Set(ds.flatMap((x) => x.kns ?? (x.kn ? [x.kn] : [])))].sort((x, y) => thuKn(x) - thuKn(y));
  /* Đợt 81c: ô kỹ năng máy chủ ghi theo chương trình của lớp (FOU: G+V, P); dòng đã xong không có thì đọc `kns`. */
  return { n: em.size || it.count || 0, mon: ds.length && ds.every((x) => x.kyNang) ? sapKyHieu(ds.flatMap((x) => x.kyNang!)) : kns.filter((k) => k !== 'tong_hop').map((k) => MON_GON[k] ?? tenMonNgan(null, k)) };   // CV-M1: Tổng hợp (một môn duy nhất) không có ô
}

/**
 * Ô THÔNG TIN — MỘT thứ tự cho mọi dòng, cha lẫn con (chủ SP 25/11): `{tuần} - {loại test} · {chi tiết…} · {GV}`.
 * Loại test chỉ ghi khi đề mục chưa nói (`loaiDaNoi`: Chấm Speaking); không có tuần thì loại đứng đầu, không dấu "-" treo.
 */
const LOAI_THI = /^(?:(?:Progress|Final)(?: Test)?(?: \d+ ?%)?|Checkpoint|Test|Mock(?: Test)?|MT\d+(?:\.\d)?|Case)$/;
export function xepTin(mau: readonly string[], loaiDaNoi: boolean, tuan: string | null): string[] {
  let loai: string | null = null;
  let tuanTin = tuan;
  const rest: string[] = [];
  for (const m of mau) {
    for (const x of m.split(' · ').map((y) => y.trim()).filter(Boolean)) {
      if (x.startsWith(t('Kỳ {ky}', { ky: '' }))) { rest.push(dich(x)); continue; }   // thẻ kỳ ("{kỳ} W4 AUG – W1 SEP") giữ nguyên
      /* N126 ⑪: "vào W4 SEP" (Chuyển lớp) — tuần đã đứng đầu dòng ("W4 SEP - Chuyển lớp"): bỏ cả mẩu, không để "vào" cụt hay tuần lặp. */
      /* Đợt 25 c10: HV vào nhiều tuần ("vào W3 SEP, W4 SEP") — giữ đủ các tuần. Đợt 46: cả "từ W3 SEP" (Đổi GV) và chữ Anh "from …" — trước còn "từ" cụt, "from , W4 SEP". */
      const vao = /^(?:vào|từ|from) (W[1-5] [A-Z]{3}(?: \d{4})?(?:, W[1-5] [A-Z]{3}(?: \d{4})?)*)$/.exec(x);
      if (vao) { if (!tuanTin || vao[1].startsWith(tuanTin)) tuanTin = vao[1]; continue; }
      const w = MA_TUAN.exec(x);
      const y = w ?`${x.slice(0, w.index)}${x.slice(w.index + w[0].length)}`.trim() : x;
      if (w) tuanTin ??= w[1];
      if (!y) continue;
      if (LOAI_THI.test(y)) loai ??= y.replace(/^(Progress|Final) Test/, '$1');
      else rest.push(y);
    }
  }
  const phan = duyNhat([loaiDaNoi ? null : loai, ...rest]);
  /* K3-26 (PR-20a, kế hoạch N237 — thay luật " - " sau tuần của chủ SP 25/11): một dấu phân cách " · " cho cả dòng ("W3 AUG · Progress · R"). */
  return tuanTin ? (phan.length ? [`${tuanTin} · ${phan[0]}`, ...phan.slice(1)] : [tuanTin]) : phan;
}
/** Ghép các phần thông tin: `·` giữa các phần (K3-26: một dấu phân cách, kể cả sau tuần). */
export const ghepChu = (parts: readonly (string | null | undefined | false)[]): string => parts.filter((x): x is string => !!x).join(' · ');
/** Dấu đứng trước tên GV (phần cuối) cho ô thông tin `chu`. */

/** Việc TVV theo từng em (Trao đổi với PH · Sau thi). */
const laViecTvvTheoEm = (it: WorkItem) => it.studentId !== null && !it.con?.length
  && (it.group === 'bao_ph_yt' || it.group === 'thi_that' || it.group === 'buoc_tiep');
/** VAI-1 XM-2 (mockup v29 V4): việc về Lead TVV / Head vì em chưa có TVV / TVV đã nghỉ — chữ mờ cuối ô chi tiết. Dòng gộp nhiều em: chỉ khi mọi em cùng một lý do. */
function chuKhongTvv(it: WorkItem): string | null {
  if (it.thayCho && !it.con?.length) return t('làm thay {ten}', { ten: it.thayCho });   // N219 A2: Head làm thay kỳ cuối của người giữ đã mất vai
  /* Đợt 36c: dòng đã tên "Gán TVV" thì không lặp "chưa có TVV". */
  const ds = [...new Set((it.con?.length ? it.con : [it]).map((c) => (c.khongTvv === 'chua_co' && c.actionLabel === TEN_GAN_TVV ? null : c.khongTvv ?? null)))];
  return ds.length === 1 && ds[0] ? (ds[0] === 'chua_co' ? t('chưa có TVV') : t('TVV đã nghỉ')) : null;
}

/**
 * Đợt 39a-3 (N493, khung v75): ô VIỆC — việc · đầu việc chính (đậm) · một mẩu nhạt · ô kỹ năng. Chữ từ `tenViecDu`, cùng một tên với đầu panel, chuông, thư.
 * `muc` = tên đầu mục (null = mục theo hạn: ghi đủ) · `cha` = chữ dòng nhóm "n HV" đã ghi: dòng từng HV chỉ ghi phần khác. Bậc đã là nhãn cạnh tên HV thì không ghi lại.
 */
const LA_BAC = /^(?:RP|WL) ?[\d.]+$/;
/** G4-18: số đếm lúc còn việc ("1 chờ duyệt", "0/2") — dòng đã xong không ghi. */
const LA_DEM = /^\d+(?:\/\d+$| )/;
function chuO(it: WorkItem, muc: string | null, xong: ReadonlySet<string>, daXong: boolean, cha?: readonly string[]): TenViecDu {
  const x = tenViecDu(it.gopHien ? { ...it, con: it.con!.filter((c) => !xong.has(c.key)) } : it, { dauMuc: muc });   // N409: dòng nhóm chỉ tính HV chưa xong
  const giu = (chu: string | null) => (chu && !cha?.includes(chu) ? chu : null);
  const nhat = (daXong ? LA_DEM : it.bac ? LA_BAC : null)?.test(x.nhat ?? '') ? null : giu(x.nhat);
  const so = !daXong && laChaSos(it) ? donViDem([it]).length : 1;   // N607 ②: dòng Phối hợp SOS đếm cả việc con cùng người giữ (N583): ghi "2 việc"
  return { viec: giu(x.viec) ?? '', dau: giu(x.dau), nhat: ghepChu([nhat, it.phanBiet, so > 1 && t('{n} việc', { n: so })]) || null };   // Đợt 74: `phanBiet` = hai việc cùng nguồn của một HV khác nhau ở đâu
}
const TEN_KN: Record<string, string> = { L: 'Listening', R: 'Reading', W: 'Writing', S: 'Speaking', G: 'Grammar', W1: 'Writing Task 1', W2: 'Writing Task 2' };
/** N332: việc Case tách theo W1 / W2 thì ô kỹ năng ghi W1 / W2; Case Writing chung và dòng chấm giữ W. Dòng chấm đã xong không có `kyNang` → đọc từ `kns`. */
export function kyNangO(it: WorkItem, diem: ReturnType<typeof dongDiem>): readonly string[] {
  if (it.group !== 'score' && (it.kn === 'writing1' || it.kn === 'writing2')) return [it.kn === 'writing1' ? 'W1' : 'W2'];
  /* B3-10: bàn giao môn đã xong — môn chỉ có trong tên máy chủ ("Bàn giao môn R"); ba dòng cùng lớp không giống hệt nhau. */
  return it.kyNang ?? diem?.mon ?? /^Bàn giao môn ([^·]+)/.exec(it.tieuDe)?.[1].trim().split(', ') ?? [];
}
/** Cột Phụ trách. Đợt 39a-3: dòng gộp của Admin có 2, 3 GV thì ghi tên gọn, xuống dòng thay vì cắt; rê chuột thấy đủ họ tên. */
const OPt = ({ it, ten }: { it: WorkItem; ten: string }) => (it.nguoiGop && it.nguoiGop.length > 1
  ? <span className="cvA-pt cvA-pt-gop" title={ten}>{it.nguoiGop.map(tenGon).join(', ')}</span>
  : <span className="cvA-pt" title={ten || undefined}><TenGon ten={ten} /></span>);
const LA_TUAN = new RegExp(`^${MA_TUAN.source}$`);
/** `children`: phần thêm cuối ô (người chấm ▾ của dòng Chấm Test). Mã tuần chữ số mờ; dòng chỉ còn mã tuần (mục Chấm Test) thì danh sách hẹp vẫn giữ. */
export function OViec({ ten, kn, children }: { ten: TenViecDu; kn: readonly string[]; children?: ReactNode }) {
  const chiTuan = !ten.viec && !!ten.dau && LA_TUAN.test(ten.dau);
  return (
    <span className="cv-kt">
      {ten.viec && <span className="cv-ten-viec">{bacDu(ten.viec)}</span>}
      {ten.dau && (chiTuan ? <span className="cv-tuan" data-giu="">{ten.dau}</span> : <b className={`cv-luot${ten.dau.length > 14 ? ' cv-luot-dai' : ''}`} title={ten.dau.length > 14 ? ten.dau : undefined}>{bacDu(ten.dau)}</b>)}
      {ten.nhat && <span className={LA_TUAN.test(ten.nhat) ? 'cv-tuan' : 'cv-them'}>{bacDu(ten.nhat)}</span>}
      {kn.length > 0 && <span className="cv-kn-nhom">{kn.map((k) => <span key={k} className="cv-kn" title={TEN_KN[k] ?? dich(k)}>{dich(k)}</span>)}</span>}
      {children}
    </span>
  );
}
/** CV-1 (mockup v30): nhãn cạnh tên HV — mức SOS gọn "S1 / S2 / S3" (tên đọc màn đủ) · bậc vi phạm (RP2 · WL1…) · vòng vàng nét đứt = có nháp (N98). */
function NhanDong({ it, daXong, laCon = false }: { it: WorkItem; daXong: boolean; laCon?: boolean }) {
  if (daXong) return null;
  const sos = it.sos ?? (it.level ? mucSosTheoNhan(it.level.text) : null) ?? 0;
  return <>
    {it.demSos ? <DemMuc dem={it.demSos} /> : sos > 0 && !laCon && <NhanS muc={sos} />}
    {!sos && it.level && (it.level.tone as string) !== 'neutral' && !mucSosTheoNhan(it.level.text) && <Level tone={it.level.tone}>{dich(it.level.text)}</Level>}
    {/* N246 (PTA rà #3047): việc chờ GVCN quyết — bậc là bậc NẾU xử lý: viền đứt như "Dự kiến", bậc đang có viền liền. Dòng "n HV" (N409) hỏi các việc bên trong: chữ nút của nó là số HV. */}
    {it.bac && (it.group === 'yt_xu_ly' && (it.gopHien ? it.con! : [it]).every((x) => x.actionLabel === 'Ghi nhận / Xử lý')
      ? <span className="cv-nhan cv-nhan-dk" title={t('Bậc nếu xử lý')}><span className="sr-only">{t('Bậc nếu xử lý')} </span>{bacDu(it.bac)}</span>
      : <BacVp nho nhan={it.bac} title={t('Bậc vi phạm')} />)}
    {it.coNhap && <i className="cv-dau-nhap" role="img" aria-label={t('Có nháp')} title={t('Có nháp')} />}
  </>;
}

/** ✓ đầu dòng đã xong (ô lớp — mockup v34 b2; dòng việc con SOS không có ô lớp: đầu tên); dòng ở lại danh sách việc (L20) đọc thêm "Đã hoàn thành" cho trình đọc màn hình. */
/* v35 (L20 · L22): dòng xong ≤ 7 ngày trong mục — ✓ + ngày xanh ở cột hạn (`HanA`), không ✓ đầu dòng; cụm "Hoàn thành hơn 1 tuần" (`gach`) — ✓ đầu dòng. */
/* N307 (mockup v45): mọi dòng xong — ✓ xanh TRƯỚC đối tượng (một lần), ngày xanh ở cột hạn không ✓ thứ hai. */
const DauXong = ({ daXong }: { daXong: boolean; gach?: boolean }) => (daXong ? <span aria-hidden className="cvA-dx-dau">✓</span> : null);

/** Thứ dòng nhóm đã ghi (chữ, ô kỹ năng, người phụ trách): dòng bên trong trùng thì để trống (N409, N627). Hạn luôn ghi lại. */
type ChaDong = { chu: readonly string[]; kn: string; pt: string };

/** MỘT DÒNG (mọi loại việc, mọi vai) — CV-1 (mockup v30 `.v`): Lớp · HV · Chi tiết · (Phụ trách) · Hạn. */
function DongA({ it, muc, cha, ...dong }: ChungDong & { it: WorkItem; /** Tên đầu mục chứa dòng (null = mục theo hạn). */ muc: string | null; /** N409: dòng một HV trong nhóm "n HV". */ cha?: ChaDong }) {
  const { homNay, gioNay } = useNgayNghiepVu();
  /* YT-3 (N91, mockup v30 b4): việc chính "SOS · {HV}" — việc con của người xem LỒNG SẴN dưới dòng (không bung / gập); bấm dòng mở panel việc chính. */
  const laCha = it.key.startsWith('sos_cha:');
  const [moDong, setMo] = useState(laCha);
  const mo = it.gopHien ? !!dong.nhomXo?.mo(it.key) : moDong;
  const { con: conDong, daXong, dangChon: chonDong, nguoi, pt, oLai } = useDong(it, dong);
  const gop = !!it.con?.length;
  const cham = !daXong && !!dong.sangTest?.(it), con = cham ? null : conDong;
  const dangChon = chonDong || (cham && [...(it.con ?? []), ...laCham(it)].some((c) => c.key === dong.chon))   // việc của một lớp mở từ chuông: tô dòng tuần chứa nó
    || (dong.moCaDong(it) && !!it.con?.some((c) => c.key === dong.chon));   // N552: Case mở bằng chip kỹ năng nằm trong dòng "n HV" không xổ: tô dòng đó
  const maLopCham = cham ? duyNhat(laCham(it).map((x) => x.classCode)) : [], doiCham = cham ? nhomDoiCham(it) : [];
  const diem = dongDiem(it);
  const bam = () => (cham ? dong.onOpen(it) : it.gopHien ? dong.nhomXo?.dat(it.key, !mo) : con && !laCha ? setMo(!mo) : dong.onOpen(it));
  const maDs = `con-${it.key}`;
  const phan = (it.group === 'bao_ph_yt' && it.phu ? it.phu : it.tieuDe).split(' · ');
  const soTong = Number(phan.find((x) => LA_SO.test(x))?.split(' ')[0]) || 0;
  const emCon = gop ? new Set(it.con!.map((c) => c.studentId)).size : 0;
  /* L24 XM 9: Phối hợp SOS đã xong — máy chủ trả tên HV (sổ nghĩa vụ giữ `studentId` null, đơn vị lớp) → ô HV ghi tên. */
  const moiEm = !cham && (it.studentId !== null || (daXong && it.group === 'phoi_hop_sos' && !!it.studentName)) && !gop && !(it.emTen && it.emTen.length > 1);
  const motEm = moiEm || (gop && !it.gopHien && emCon === 1 && (!diem || it.con![0].studentId !== null));   // ý 79 Đợt 61: hai kỹ năng của một HV cũng ghi tên
  /* K2-11: dòng gộp của MỘT em (vd Mô tả Case 2 việc) — ô HV ghi tên em, không "Lớp …" của dòng gộp. */
  const tenEm = gop && emCon === 1 ? it.con![0].studentName : it.studentName;
  /* Chấm Speaking của GV S: MỘT dòng nhiều lớp — ô lớp "n lớp", ô em "n em" (cùng bốn ô với dòng lớp). */
  const chamS = it.key === KHOA_CHAM_SPEAKING;
  const boSung = it.group === 'bo_sung_ho_so';   // Bổ sung hồ sơ: không lớp — ô lớp trống, ô em "n HV", thông tin "Thiếu: …" (tên việc đã ở đề mục)
  /* [XM7] #2070 (SUA-GOP-2511): một em → ô lớp + ô em ghi đúng lớp · tên em (máy chủ trả `emBoSung`); nhiều em giữ "n HV", panel ghi tên + lớp từng em. */
  const motBs = boSung && it.emBoSung?.length === 1 ? it.emBoSung[0] : null;
  const soEm = diem ? diem.n : gop ? emCon : chamS ? it.count ?? 0 : it.emTen?.length ? it.count ?? it.emTen.length : soTong || it.count || 0;
  /* N590: tiến độ viết Báo cáo PH — đủ = xanh, quá hạn chưa đủ = đỏ. */
  const tiSoBc = it.hvBc ? t('{a}/{b} HV', { a: daXong ? it.hvBc.tong : it.hvBc.du, b: it.hvBc.tong }) : null;
  const aiChu = cham ? t('{n} bài', { n: it.soBai ?? 0 }) : it.gopHien ? it.actionLabel!.split(' · ').map((x) => dich(x)).join(' · ')   // "3 HV" · "1 HV · 2 việc" (`gopDeHien`), chỉ đếm HV chưa xong
    : motEm ? tenEm : it.gopLop && it.soBai ? t('{n} bài', { n: it.soBai }) : soEm === 1 && it.tenHv?.length === 1 ? it.tenHv[0] : tiSoBc ? tiSoBc : (it.group === 'bao_cao_ph' && !it.tenHv) || it.group === 'chot_len_ft' ? null /* việc của cả lớp, đếm 1: "n HV" là n việc (N409) */ : soEm ? it.group === 'score' && !daXong && (it.soBai || diem?.mon.length === 1) ? t('{n} bài', { n: it.soBai || soEm }) /* K2-L13: Chấm Test luôn đếm bài, một hay nhiều kỹ năng (khung v75) */ : t('{n} HV', { n: soEm }) : null;
  /* N551: dòng đợt Báo cáo PH — một lớp: Lớp = mã lớp, HV = "Thiếu báo cáo"; nhiều lớp: "Thiếu 8 / 12 lớp" chiếm cả ô Lớp và ô HV (`gomBc`), mã lớp thiếu ở title. */
  const nhomLop = !!it.gopHien && it.group === 'bao_cao_ph';   // N578: "n lớp" chiếm ô Lớp + ô HV, xổ ra dòng từng lớp có mã lớp
  const dotBc = it.group === 'bc_ph_dot', gomBc = nhomLop || (dotBc && !it.studentName);
  const tenViecKl = !it.classCode && !cham && !motEm && !chamS && !boSung && !dotBc && !nhomLop;   // việc không lớp (Task Vận hành được giao): tên việc chiếm ô lớp + ô em
  const lopChu = dotBc ? it.studentName : it.classCode ?? motBs?.lop ?? (chamS && it.contextLabel ? dich(it.contextLabel) : null);
  /* Chủ SP 16/12 (duyệt PR-38c): thẻ CN chỉ khi ô lớp chưa nói chi nhánh — mã lớp "CP FT 137" đã có "CP", thẻ lặp + rơi xuống dòng. */
  const theCn = dong.theCn?.(it) ?? null;
  const coTheCn = !!theCn && !lopChu?.startsWith(`${theCn} `);
  const ten = chuO(it, muc, dong.xong, daXong, cha?.chu), tenDu = tenViecDu(it).viec;
  const tvv = laViecTvvTheoEm(it) && !daXong && !it.choGvSua ? chuTvv(it) : null;
  const kt0 = daXong && !it.thayCho ? null : chuKhongTvv(it);   // N219 A2: Việc đã xong vẫn ghi "làm thay {tên}"
  const kt = ghepChu([tvv, kt0 && !cha?.chu.includes(kt0) && kt0]);
  const chu = cham ? laCham(it).map((x) => ghepChu([x.classCode, chuDuTen(tenViecDu(x)), t('{n} bài', { n: x.soBai ?? 0 })])).join('\n') : ghepChu([bacDu(chuDuTen(ten)), kt]);
  /* Việc Vận hành có lớp (vd Chuyển lớp): ô HV = HV liên quan, không có thì tên việc (trước: ô trống). */
  const tenNut = dotBc ? dich(it.statusLabel) : tenViecKl ? bacDu(tenDu) : motBs ? motBs.ten : aiChu ?? (it.group === 'mgmt' ? it.hocVienLienQuan ?? tenDu : t('Cả lớp'));   // không HV, không số HV = việc của cả lớp
  /* Đợt 25 c10: ô HV đang ghi TÊN VIỆC → hiện đủ chữ (chiếm cả cột Việc khi cột đó trống, dài nữa thì xuống dòng), không rút như tên người. */
  const laTenViec = tenViecKl || (it.group === 'mgmt' && !aiChu && !it.hocVienLienQuan);
  const mauTi = tiSoBc && aiChu === tiSoBc ? lopMuc(mucTienDo(daXong ? it.hvBc!.tong : it.hvBc!.du, it.hvBc!.tong, !daXong && mucHanDong({ ...it, ...hanHien(it) }, homNay, gioNay) === 'qua')) : '';
  const tenCha = chuO(it, null, dong.xong, daXong), aiGiu = dong.coPt ? pt : nguoi ?? '', knDong = cham ? (maLopCham.length === 1 && diem ? diem.mon : []) : kyNangO(it, diem);
  const chaCon: ChaDong = { chu: [tenCha.viec, tenCha.dau, tenCha.nhat, kt0, it.bac].filter((x): x is string => !!x), kn: `${knDong}`, pt: aiGiu };
  const ptO = aiGiu === cha?.pt ? '' : aiGiu;
  return (
    <div className="cvA-sub">
      <div data-hd="cv-dong" data-khoa={it.key} onClick={bam} title={bacDu(dich(it.reason))}
        className={`cvA-v ${tenViecKl || gomBc ? 'cvA-kl' : ''} ${gomBc ? 'cvA-gom' : ''} ${laTenViec || dotBc ? 'cvA-tv' : ''} ${dangChon ? 'dang-chon' : ''} ${daXong && dong.gach ? 'cvA-xong' : oLai ? 'cvA-o-lai' : ''} ${daXong ? 'cvA-dx' : ''}`}>
        <span className="cvA-lop" title={maLopCham.length > 1 ? maLopCham.join(', ') : lopChu ?? undefined}>{maLopCham.length > 2 ? t('{n} lớp', { n: maLopCham.length }) : maLopCham.length === 2 ? maLopCham.map((x) => <span key={x} className="block">{x}</span>) : lopChu}{coTheCn && <span className="ml-1.5 inline-flex h-[18px] items-center rounded-[5px] border px-1.5 align-[1px] text-xs font-semibold text-dim" style={{ borderColor: 'var(--line-strong)' }}>{theCn}</span>}</span>
        <span className="cvA-ai">
          <button type="button" className="cvA-ten" title={(gomBc && !nhomLop && it.contextLabel) || (motEm ? tenEm : tenNut) || undefined} aria-expanded={con && !laCha ? mo : undefined} aria-controls={con && mo ? maDs : undefined}
            aria-current={dangChon ? 'true' : undefined} onClick={(e) => { e.stopPropagation(); bam(); }}>
            <DauXong daXong={daXong} /><span className={mauTi || undefined}>{laTenViec || dotBc ? tenNut : <TenGon ten={(motEm ? tenEm : tenNut) ?? ''} />}</span>{con && !laCha && <MuiChev noi nho mo={mo} />}
          </button>
          <NhanDong it={it.bac && cha?.chu.includes(it.bac) ? { ...it, bac: undefined } : it} daXong={daXong} />
        </span>
        <span className="cvA-ct" title={chu || undefined}>
          {/* Ô HV đang ghi tên việc thì ô Việc chỉ còn đầu việc và mẩu nhạt. */}
          <OViec ten={laTenViec ? { ...ten, viec: '' } : ten} kn={`${knDong}` === cha?.kn ? [] : knDong}>
            {doiCham.length > 0 && <span className="cv-doi" title={pt} onClick={(e) => e.stopPropagation()}><ODoiCham key={doiCham.map((m) => `${m.classId}|${m.kn}|${m.tuan}`).join(',')} ds={doiCham} chu={it.mine ? t('Bạn') : pt} ghiLop={maLopCham.length > 1} /></span>}
          </OViec>
          {kt && <span className="cv-kt-them whitespace-nowrap text-faint">{kt}</span>}{it.choGvSua && !daXong && <span className="ml-2 inline-flex align-middle"><TheChoGv chu={it.statusLabel ?? undefined} /></span>}
          {!dong.coPt && ptO && !daXong && <span className="cv-kt-them text-faint"><TenGon ten={ptO} /></span>}
        </span>
        {dong.coPt && (it.doiNguoi && !daXong ? <OPtGhiDe it={it} ten={pt} /> : <OPt it={it} ten={ptO} />)}
        <HanA it={it} daXong={daXong} xanh={!dong.gach} />
        {dong.moTrang(it) && !con && !daXong && <MuiDi />}
      </div>
      {con && mo && !laCha && (
        <ul id={maDs} className={`cvA-sub cvA-con ${nhomLop ? 'con-lop' : ''}`} aria-label={dich(it.tieuDe)}>
          {/* N409: HV trong nhóm vẽ bằng chính dòng một HV (đủ nhãn, "Chờ GV sửa", đổi người, "›"). */}
          {con.map((x) => <li key={x.key} className="cvA-sub">{it.gopHien ? <DongA it={x} muc={muc} cha={chaCon} {...dong} />
            : <DongCon it={x as WorkItem & { conTen: string; conPhu: string }} cha={chaCon} {...dong} />}</li>)}
        </ul>
      )}
    </div>
  );
}

/** Một HV (hoặc một tuần / một nhóm) trong dòng gộp đã mở: ô lớp trống (thẳng cột) · tên HV hoặc "n HV" · chi tiết CÙNG dáng với dòng chính · hạn. */
function DongCon({ it, cha, ...dong }: ChungDong & { it: WorkItem & { conTen: string; conPhu: string }; cha: ChaDong }) {
  const { daXong, dangChon, nguoi, pt, oLai } = useDong(it, dong);
  const bam = () => dong.onOpen(it);
  const diem = dongDiem(it);
  const nEm = diem?.n || it.emIds?.length || it.count || 0;
  const ai = it.studentId !== null || !nEm ? dich(it.conTen) : t('{n} HV', { n: nEm });
  /* YT-3 (N91, mockup v30 b4): việc con SOS lồng dưới "SOS · {HV}" — "– tên việc" chữ thường (cấp con), ô chi tiết không lặp lại tên. */
  const conSos = it.key.startsWith('phoi_hop_viec:');
  const ten = conSos ? { viec: '', dau: null, nhat: null } : chuO(it, null, dong.xong, daXong, cha.chu), knDong = kyNangO(it, diem), kn = !conSos && `${knDong}` === cha.kn ? [] : knDong;
  const aiGiu = dong.coPt ? pt : nguoi ?? '', ptO = !conSos && aiGiu === cha.pt ? '' : aiGiu;
  const kt = chuKhongTvv(it);
  const chu = ghepChu([bacDu(chuDuTen(ten)), kt]);
  return (
    <div data-hd="cv-dong" data-khoa={it.key} onClick={bam} title={bacDu(dich(it.reason))} className={`cvA-v ${conSos ? 'cvA-1t' : ''} ${dangChon ? 'dang-chon' : ''} ${daXong && dong.gach ? 'cvA-xong' : oLai ? 'cvA-o-lai' : ''} ${daXong ? 'cvA-dx' : ''}`}>
      <span className="cvA-lop" aria-hidden />
      <span className="cvA-ai">
        <button type="button" className="cvA-ten" title={ai || undefined} aria-current={dangChon ? 'true' : undefined} onClick={(e) => { e.stopPropagation(); bam(); }}>
          <DauXong daXong={daXong} /><span className={conSos ? 'font-normal' : undefined}><TenGon ten={ai} /></span></button>
        <NhanDong it={it} daXong={daXong} />
      </span>
      {/* Chủ SP 03/12: việc con SOS không chữ chi tiết → không ô trống (dòng hẹp khỏi thừa một tầng; dòng rộng ô trống vẫn giữ cột). */}
      {(!conSos || chu || kt || (!dong.coPt && ptO && !daXong)) ? <span className="cvA-ct" title={chu || undefined}>
        <OViec ten={ten} kn={kn} />
        {kt && <span className="cv-kt-them whitespace-nowrap text-faint">{kt}</span>}
        {!dong.coPt && ptO && !daXong && <span className="cv-kt-them text-faint"><TenGon ten={ptO} /></span>}
      </span> : <span className="cvA-ct" aria-hidden data-trong="" />}
      {dong.coPt && (it.doiNguoi && !daXong ? <OPtGhiDe it={it} ten={pt} /> : <OPt it={it} ten={ptO} />)}
      <HanA it={it} daXong={daXong} xanh={!dong.gach} />
    </div>
  );
}

/** Trạng thái của việc TVV (mockup): "Chưa liên hệ được · lần n" (sắp hạn) · "Đã thi · chờ KQ" (lịch thi) — chữ cuối chi tiết, không chip (≤ 1 chip / dòng). SAU-THI-GON (A3-13): dòng Chọn bước tiếp
 *  KHÔNG nhãn tiến độ — tên việc + hạn đã nói còn việc. */
const chuTvv = (it: WorkItem): string | null => (it.group === 'bao_ph_yt' && it.soLanThu ? t('Chưa liên hệ được · lần {n}', { n: it.soLanThu }) : null);   // N126 ⑫: Thi thật không thêm "Đã thi · chờ KQ" (lặp "thi {ngày}")
