import { TheChoGv } from '../yThuc/TraLai.tsx';
import { type CSSProperties, Fragment, type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ErrorState, Level } from '../../ui/ui.tsx';
import { DauHan, GioHan, NhanChoGv, lopSos } from '../../ui/Nhan.tsx';
import { useSession } from '../../lib/session.tsx';
import type { DaXongTai } from './useDaXong.ts';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { useNgayHan } from '../../ui/hanNgan.ts';
import { mucSosTheoNhan } from '../../lib/format.ts';
import { ChamSpeakingMuc } from './ChamSpeakingMuc.tsx';
import type { WorkItem } from '../worklist/WorkList.tsx';
import {
  CASE_CATEGORY_SHORT, CHAM_CHEO, chiaMucTab, mucCuaViec, gopLuuTru, KHOA_CHAM_SPEAKING, LOAI_HAN_CUA_VIEC, demPhamVi, donViDem, bacDu, nhanMucCv, deadlineView, laCham, laKhan, laViecChamCheo, mucHanDong, tuanLich, type MucTab,
  trungTenViec, tenMucCua, mauMuc, mauBaoCaoPh, tenViecTrongDong,
  TEN_GAN_TVV,
} from '@shared/domain/index.ts';
import { kemGio } from '@shared/domain/hienThiNgay.ts';
import { dich, t } from '@shared/i18n/index.ts';
import { OPtGhiDe } from './OPtGhiDe.tsx';
import { ODoiCham, nhomDoiCham } from './ODoiCham.tsx';
import { TenGon } from './TenGon.tsx';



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
type NhomHien = { key: string; mk: string; label: string; items: WorkItem[]; d: { n: number; quaHan: number; ganHan: number } };
const tachNhom = (muc: readonly MucTab<WorkItem>[], dem: ReadonlyMap<string, { n: number; quaHan: number; ganHan: number }>): NhomHien[] =>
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
  dem: ReadonlyMap<string, { n: number; quaHan: number; ganHan: number }>;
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
  const hienThem = (k: string) => setThem((s) => ({ ...s, [k]: (s[k] ?? 0) + soHien }));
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
        /* N337: mục theo hạn / theo tuần xong trộn mọi loại — dòng tự ghi tên mục của nó (`ghiMuc`), phần còn lại như trong mục loại việc. */
        const ghiMuc = /^(?:han|xong)-/.test(m.key);
        const mucCua = (x: WorkItem) => (ghiMuc ? mucCuaViec(x) : m.mk);
        const qua = m.key === 'han-qua';   // số = "n quá hạn" ở đầu trang (+ dòng theo dõi Báo cáo PH đã qua hạn: Đợt 25 c7)
        const loai = new Map<string, Set<string>>();
        for (const x of m.items) loai.set(mucCua(x), (loai.get(mucCua(x)) ?? new Set()).add(x.group));
        /* GD-1: mục Speaking là việc chung của nhóm GV Speaking — `ChamSpeakingMuc` (một lớp một dòng) khi là việc của MỘT người. CV-1: đếm việc như mục khác (N102). */
        const chung = m.mk === 'cham-cheo';
        const dongGap = dangGap(m.key), maMuc = `muc-${m.key.replace(':', '-')}`;
        const d = m.d;
        /* KHUÔN A (25/11): việc Chấm Speaking của MỘT người → mỗi lớp một dòng + ô tìm + Chi nhánh khác gập (`ChamSpeakingMuc`); nhiều người (QL "Tất cả") giữ dòng gộp cũ. */
        if (chung && dong.chamS && tatCa.length && tatCa.every((x) => x.key === KHOA_CHAM_SPEAKING)) {
          const cs = dong.chamS;
          return <Fragment key={m.key}>{tatCa.map((itCham, j) => (
            <ChamSpeakingMuc key={`${m.key}|${itCham.ownerId ?? ''}`} nguoi={itCham.mine ? null : itCham.ownerId ?? null} gv={tatCa.length > 1 ? itCham.owner ?? null : null} stt={j}
              moSan={dong.chon === itCham.key && (!cs.nguoi || cs.nguoi === itCham.ownerId)} lopChon={cs.lop} onMo={(id) => cs.mo(itCham, id)} con={cs.con} onTiep={cs.onTiep} timTren={cs.tim} maLop={cs.maLop} tieuDe={itCham.tieuDe}
              veDai={(o) => <DaiNhom k="cham-cheo" nhan={o.nhan} chip={o.chip} mo={o.mo} onMo={o.onMo} trungTinh chevSauTen dieuKhien={o.mo ? o.dk : undefined} phu={o.phu} luat={o.luat ?? (i === 0 && j === 0 && o.dk === 'muc-cham-cheo-0' ? luat : undefined)} />}
              han={(due) => (due ? <HanA it={{ due, group: 'score', key: itCham.key } as unknown as WorkItem} daXong={false} /> : <span className="cvA-hn" />)} />
          ))}</Fragment>;
        }
        return (
          <section key={m.key} data-muc={m.key} className="card cvA-sub overflow-clip p-0" aria-label={m.label}>
            {/* v35 (rà A a2 · a3): mục có việc xong — đầu mục đếm việc đang làm, ghi riêng "m xong"; mục chỉ còn việc xong (lọc Đã hoàn thành) chỉ "m xong", không quá hạn. */}
            <DaiNhom nhan={chung ? t('Speaking chung') : m.label} chip={chung ? t('{n} bài', { n: tatCa.reduce((a, x) => a + (x.soBai ?? 0), 0) }) : ghiMuc ? String(mucXong ? `${m.items.length}${cum?.tai.tiep && i === nhom.length - 1 ? '+' : ''}` : qua ? d.quaHan : d.n) : soXong ? (items.length && d.n ? t('{n} việc · {x} xong', { n: d.n, x: soXong }) : t('{x} xong', { x: soXong }))
              : soHvMuc(viecLe) > d.n ? t('{n} việc · {h} HV', { n: d.n, h: soHvMuc(viecLe) }) : t('{n} việc', { n: d.n })} mo={!dongGap} onMo={() => doiGap(m.key)} qua={qua} gan={mauMuc(d) !== 'vang' ? undefined : m.key === 'han-hom-nay' ? 'ca' : 'so'}
              phuPhai={i === 0 ? dauPhai : undefined} dieuKhien={dongGap ? undefined : maMuc} luat={i === 0 ? luat : undefined}
              phu={!ghiMuc && items.length && d.quaHan > 0 ? <span className="font-semibold text-late"><b className="tabular-nums">{d.quaHan}</b> {t('quá hạn')}</span> : null} />
            {!dongGap && <div id={maMuc} className="cvA-sub">
            <ul className="cvA-sub">
              {[...items.slice(0, n), ...oLaiCuoi].map((x) => (
                <li key={`${x.key}|${x.ownerId ?? ''}`} className="cvA-sub">
                  <DongA it={x} ghiLoai={loai.get(mucCua(x))!.size > 1} mk={mucCua(x)} ghiMuc={ghiMuc} {...dong} />
                </li>
              ))}
            </ul>
            {items.length > n && (
              <div className="border-t px-5 py-2.5" style={{ borderColor: 'var(--line)' }}>
                <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-[30px]" onClick={() => hienThem(m.key)}>
                  {t('Xem thêm {n} dòng', { n: Math.min(soHien, items.length - n) })}
                </button>
              </div>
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
export function DaiNhom({ nhan, chip, mo, onMo, luat, phu, phuPhai, trungTinh = false, dieuKhien, qua = false, gan }: {
  /** N337: mục Quá hạn — tên và số đỏ. */
  qua?: boolean;
  /** N349: vàng cả tên và số (mục Hôm nay) hay chỉ số việc (mục khác có việc hạn trong 3 ngày). */
  gan?: 'ca' | 'so';
  /** Mã biểu tượng cũ — giữ chữ ký cho nơi gọi, mockup v30 không vẽ biểu tượng. */
  k?: string; nhan: string; chip?: string; mo: boolean; onMo: () => void; luat?: ReactNode; phu?: ReactNode; phuPhai?: ReactNode; trungTinh?: boolean;
  /** Giữ chữ ký cũ (vị trí mũi tên nay luôn ở đầu dải). */
  chevPhai?: boolean; chevSauTen?: boolean;
  /** `id` vùng được gập / mở (chỉ truyền khi vùng đang vẽ) → `aria-controls`. */
  dieuKhien?: string;
}) {
  /* "3 việc" → số đậm, đơn vị thường (mockup `.don b`). */
  const so = chip ? chip.split(/(\d+)/) : null;
  return (
    <h2 className={`relative m-0 flex min-h-[46px] items-center gap-x-2 pl-1.5 pr-5 text-[13px] font-medium leading-snug bg-[color:var(--surface-2)] hover:bg-[color:var(--accent-soft)] has-[:focus-visible]:shadow-[inset_0_0_0_2px_var(--accent)] max-sm:flex-wrap max-sm:pr-3 max-sm:[&:has(select)]:pb-2 max-sm:[&:has(select)>.dai-luat]:order-[99] max-sm:[&:has(select)]:before:order-[97] max-sm:[&:has(select)]:before:basis-full max-sm:[&:has(select)]:before:content-[''] ${mo ? 'border-b' : ''}`}
      style={{ borderBottomColor: 'var(--line)' }} data-trung-tinh={trungTinh || undefined}>{/* N307 (mockup v45): đầu nhóm không vạch trái (cả nhóm trung tính) — vạch chỉ ở dòng đang mở. */}
      <button type="button" aria-expanded={mo} aria-controls={dieuKhien} onClick={onMo}
        className="group flex min-h-[44px] min-w-0 appearance-none items-center gap-2.5 border-0 bg-transparent py-2 text-left after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
        <span aria-hidden className="grid h-7 w-7 shrink-0 place-items-center">
          <svg viewBox="0 0 16 16" className={`h-4 w-4 fill-none stroke-[color:var(--text-dim)] group-hover:stroke-[color:var(--text)] ${mo ? '-rotate-90' : 'rotate-90'}`}
            strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round"><path d="M6 3.5 10.5 8 6 12.5" /></svg>
        </span>
        <span className={`min-w-0 text-[16px] font-bold ${qua ? 'text-late' : gan === 'ca' ? 'text-soon' : 'text-[color:var(--text)]'}`}>{nhan}</span>
        {chip && <span className="shrink-0 whitespace-nowrap text-dim">{so!.map((x, i) => (i % 2 ? <b key={i} className={`font-semibold tabular-nums ${qua ? 'text-late' : gan && i === 1 ? 'text-soon' : 'text-[color:var(--text)]'}`}>{x}</b> : x))}</span>}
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
      {!dx.chiCuoi && <DaiNhom nhan={t('Hoàn thành hơn 1 tuần')} chip={dx.mo && daTai ? t('{n} việc', { n }) : undefined} mo={dx.mo} onMo={dx.doiMo} trungTinh dieuKhien={dx.mo ? 'muc-da-xong' : undefined}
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
                  {m.items.map((x) => <li key={x.key} className="cvA-sub"><DongA it={x} ghiLoai={new Set(m.items.map((y) => y.group)).size > 1} mk={m.key} {...dong} xong={xong} gach /></li>)}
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
            <Link to={dx.luuTru} className="inline-flex min-h-[44px] items-center text-[13px] font-semibold text-[color:var(--accent-strong)] no-underline hover:underline hover:underline-offset-[3px] sm:min-h-[32px]">{t('Việc cũ hơn 30 ngày ở Lưu trữ ›')}</Link>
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
        const nhieuLoai = new Set(m.lop.flatMap((g) => g.items.map((x) => x.group))).size > 1;
        return (
          <section key={m.key} className="card cvA-sub overflow-clip p-0" aria-label={m.label}>
            <DaiNhom nhan={m.label} chip={t('{n} việc', { n })} mo={!dongGap} dieuKhien={dongGap ? undefined : ma}
              onMo={() => setGap((s) => { const x = new Set(s); if (dongGap) x.delete(m.key); else x.add(m.key); return x; })} />
            {!dongGap && <div id={ma} className="cvA-sub">
              {m.lop.map((g) => (
                <ul key={g.khoa} className={`cvA-sub ${g.khoa ? 'lt-lop' : ''}`} aria-label={g.khoa || undefined}>
                  {g.items.map((x) => <li key={x.key} className="cvA-sub"><DongA it={x} ghiLoai={nhieuLoai} mk={m.key} {...dong} /></li>)}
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
  const viecCaLop = it.group === 'chot_len_ft' || it.group === 'ky_vong_dau_ra';
  /* QL Tất cả: người giữ việc cuối ô chi tiết. v12 S3: không lặp điều đã biết — việc của tôi, việc của GV đang xem (`nguoiAn`),
     bài chấm chéo ("GV chấm chéo" = tên nhóm), Admin (người phụ trách ở panel lớp) không ghi người. */
  const cc = laViecChamCheo(it) || dich(it.statusLabel) === CHAM_CHEO;
  const nguoi = anNguoi || it.mine || cc || (nguoiAn != null && it.ownerId === nguoiAn) ? null : it.owner ?? (it.ownerId === null && !viecCaLop ? t('Chưa có người') : null);
  /* CV-1 (mockup v30 a4): cột Phụ trách (Của GV / Tất cả) — tên người giữ việc ở MỌI dòng, cả việc của chính người xem. */
  const { session } = useSession();
  const pt = cc && !(it.xong && it.mine === false && it.owner) ? t('GV Speaking') :   // N274 (bấm thử PR-59): Speaking đã chấm của người khác — tên người chấm
    it.nguoiGop?.length ? it.nguoiGop.join(', ') :   // Đợt 39a-2: dòng Điểm của Admin gộp nhiều GV
    it.mine ? session?.user?.fullName ?? '' : it.owner ?? (it.ownerId === null && !viecCaLop ? t('Chưa có người') : '');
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
export const tenBoEm = (it: WorkItem) => tenViec(tenBoEmGoc(it));
const tenTrongDong = (it: WorkItem) => tenViecTrongDong(tenBoEmGoc(it), [it.hocVienLienQuan, it.classCode]);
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
export function HanA({ it, daXong, xanh = false }: { it: WorkItem; daXong: boolean; /** v35 b1: dòng xong trong mục — ✓ + ngày màu xanh. */ xanh?: boolean }) {
  const { homNay, gioNay } = useNgayNghiepVu();
  const ngayHan = useNgayHan();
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

const MuiXo = () => <svg viewBox="0 0 16 16" aria-hidden className="cvA-xo"><path d="M6 3.5 10.5 8 6 12.5" /></svg>;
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
const LOAI_BAI: Record<string, string> = { mock: 'Mock', progress: 'Progress', final: 'Final', checkpoint: 'Checkpoint' };
function dongDiem(it: WorkItem): { n: number; tuan: string | null; loai: string | null; mon: string } | null {
  if (it.group !== 'score' || !it.classCode) return null;
  const ds = laCham(it);
  const em = new Set(ds.flatMap((x) => x.emIds ?? (x.studentId !== null ? [x.studentId] : [])));
  const kns = [...new Set(ds.flatMap((x) => x.kns ?? (x.kn ? [x.kn] : [])))].sort((x, y) => thuKn(x) - thuKn(y));
  return { n: em.size || it.count || 0, tuan: tuanDong(it), loai: LOAI_BAI[it.kind ?? 'mock'] ?? null, mon: kns.map((k) => MON_GON[k] ?? k).join(' ') };
}

/**
 * Ô THÔNG TIN — MỘT thứ tự cho mọi dòng, cha lẫn con (chủ SP 25/11): `{tuần} - {loại test} · {chi tiết…} · {GV}`.
 * Loại test chỉ ghi khi đề mục chưa nói (`loaiDaNoi`: Chấm Speaking); không có tuần thì loại đứng đầu, không dấu "-" treo.
 */
const LOAI_THI = /^(?:(?:Progress|Final)(?: Test)?(?: \d+ ?%)?|Checkpoint|Mock(?: Test)?|MT\d+|Case)$/;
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
/* Việc Ý thức & Phối hợp / TVV sau Meeting: tên việc ngắn thay chữ máy chủ (chữ qua `t` lúc vẽ — đổi ngôn ngữ không tải lại mô-đun). */
const LA_GON = new Set(['phoi_hop_sos', 'yt_xu_ly', 'yt_thuc_hien', 'khai_bac', 'yt_tra_lai', /* LPB-2a: chữ dòng từ máy chủ, không lặp tên nhóm */ 'nhan_tin']);

/** Đoạn đầu tên việc là ĐỘNG TỪ ("Thêm PA học thuật", "Xác nhận Case", "Nhập điểm …") — tên nhóm đã nói; ở nhóm gộp nhiều loại thì ghi lại bản ngắn ở đầu chi tiết. */
const DONG_TU_DAU = /^(Thêm PA(?: học thuật)?|Xác nhận PA|Chọn PA|Xác nhận Case|Mô tả Case|Ghi kết quả PA|Ghi Mini Test|Nhập điểm|Viết Báo cáo PH|Xử lý vi phạm|Bàn giao|Trao đổi với PH về kết quả Test|Trao đổi với PH|Chốt lộ trình|Bổ sung hồ sơ thiếu)(?: |$)/;
const tenLoaiNgan = (it: WorkItem) => {
  const tg = ({ yt_xu_ly: t('Xử lý vi phạm'), yt_thuc_hien: t('Thực hiện xử lý'), khai_bac: t('Xác nhận cấp bậc'), yt_tra_lai: t('Vi phạm bị trả lại') } as Record<string, string>)[it.group];
  return tg ?? dich(it.tieuDe.split(' · ')[0]).replace(t('Thêm PA học thuật'), t('Thêm PA')).replace(t('Ghi Mini Test'), 'Mini Test');
};

/** Việc có kỹ năng ở `phu` — dòng gộp ghi hợp các kỹ năng của em con ("Listening, Reading"). */
const CO_MON = new Set(['ghi_nhan_xet', 'cause', 'xem_nx_s', 'xac_nhan_pa', 'no_plan', 'ghi_ket_qua_pa']);
/** Chữ đề mục đã nói thì dòng không ghi lại: Chấm Speaking → "Speaking" / "S" ("Ý thức" bỏ ở mọi dòng — đề mục Ý thức & Phối hợp đã nói). */
const TU_DE_MUC: Record<string, readonly string[]> = { 'cham-cheo': ['Speaking', 'S'] };

/**
 * Các mẩu thông tin (chữ, không chip) của một dòng — trừ lớp, tên em, số em (đã ở ô riêng). Cha và con cùng hàm này → cùng thứ tự (`xepTin`).
 * `ghiLoai`: nhóm có nhiều loại việc → thêm tên loại · `mk`: mã mục (đề mục đã nói gì).
 */
function chiTiet(it: WorkItem, gop: boolean, diem: ReturnType<typeof dongDiem>, ghiLoai: boolean, daXong: boolean, mk: string): string[] {
  /* N353: "MT2, 3 · Thi 02/10/26" — đề mục / tên mục trên dòng đã nói "sau ngày thi"; việc không hạn nên cột Hạn trống. */
  if (it.key.startsWith('mt-thi:') && !daXong) return [it.tieuDe.replace(/ sau ngày thi · .*$/, ''), dich(it.statusLabel)];
  const cheo = mk === 'cham-cheo';
  if (diem) {
    /* Chấm Speaking: tuần · số bài (môn S đã ở đề mục); cha nhiều tuần: "n bài · m quá hạn". */
    if (cheo) return xepTin([gop && it.baiQuaHan ? `${it.baiQuaHan} ${t('quá hạn')}` : ''], true, diem.tuan);   // N102: không đếm bài trên dòng
    return xepTin([diem.loai ?? '', diem.mon], false, diem.tuan);   // Đợt 39a-1: mục Chấm Test gồm mọi loại bài → dòng ghi loại
  }
  /* N126 ⑫ (mockup v30 d20): mục đã là "Thi thật" — không tên việc, không "Đã thi" lặp: chưa có điểm "{ngày thi}", chờ bước tiếp "{ngày} · Overall 7.0". */
  if (it.group === 'thi_that' || it.group === 'buoc_tiep') {
    const ngayThi = /\d{2}\/\d{2}\/\d{2}(\d{2})?/.exec(it.group === 'thi_that' ? it.contextLabel ?? '' : it.reason ?? '')?.[0] ?? null;
    if (it.group === 'thi_that') return ngayThi ? [ngayThi] : [];
    const kq = /^OVR ([\d.]+)/.exec(it.contextLabel ?? '')?.[1];
    return [ngayThi, kq ? `Overall ${kq}` : it.contextLabel ? dich(it.contextLabel.split(' · ')[0]) : null].filter((x): x is string => !!x);
  }
  /* N223 (mockup 15/12 ⓪ C): em nhiều nội dung — "n nội dung · nguồn · nguồn…" (đủ nguồn, cắt "…" ở ô; chi tiết bài / bậc ở panel). */
  if (it.noiDung) return [t('{n} nội dung', { n: it.noiDung.so }), ...it.noiDung.nguon.map((x) => dich(x))];
  if (it.group === 'bo_sung_ho_so') return it.reason ? [it.reason.split(' · ').map((m) => dich(m.replace(/ \d+$/, ''))).join(' · ')] : [];   // d26: reason "Email 1 · Target 1" → "Email · Target"
  if (it.group === 'mgmt' && it.phu) return [it.phu];   // S9 PR 2 (mockup v30 b6): việc chính Chuyển lớp "→ lớp đích · từ tuần" — nguyên chữ máy chủ, không thêm tên loại (đầu nhóm đã có)
  if (it.group === 'mgmt' && it.classCode && it.hocVienLienQuan) return [tenViec(tenTrongDong(it))];   // ô HV đã ghi tên HV → tên việc ở đây, không "Việc con của: …"
  if (it.group === 'bao_cao_ph') return mauBaoCaoPh(it, ghiLoai).map((x) => dich(x));
  /* G4-18: dòng vừa xong không ghi tiến độ cũ (bàn giao, việc cả lớp). */
  const boNgucCanh = daXong && (it.group === 'ban_giao' || it.group === 'chot_len_ft' || it.group === 'ky_vong_dau_ra');
  const lead = ghiLoai && !it.ten ? tenLoaiNgan(it).replace(/^Trao đổi với PH\s*/, '').replace(/^./, (c) => c.toUpperCase()) : '';
  /* B3-10: bàn giao đã xong giữ phần tên việc ("Môn R", "Đổi GV" — máy chủ `viecDaXong`), chỉ bỏ tiến độ — ba dòng cùng lớp không còn giống hệt. */
  const bgXong = it.group === 'ban_giao' ? /^Bàn giao (?:môn (.+)|(đổi GV))$/.exec(it.tieuDe) : null;
  const tenBg = bgXong?.[1] ?? (bgXong?.[2] ? t('Đổi GV') : '');   // tên ngắn "Bàn giao" đã ở ô Chi tiết — chỉ thêm môn ("R") / "Đổi GV"
  if (boNgucCanh) return [lead, tenBg].filter(Boolean);
  /* B3-08: bàn giao đang chờ — "W1, W2" (ô kỹ năng chỉ có W) · tên em → lớp đích (dòng một em) hoặc "→ lớp đích"; trước bị tách theo " · " rồi cắt còn "môn L". */
  if (it.group === 'ban_giao' && !it.key.startsWith('ban_giao_gv:')) {
    const [dau, ...sauBg] = it.tieuDe.split(' · ');
    const mon = /^Bàn giao môn (.+)$/.exec(dau)?.[1];
    const em = [dau.replace(/^Bàn giao (?!môn )/, ''), ...sauBg].find((x) => x.includes(' → ')) ?? (it.contextLabel?.startsWith('→') ? it.contextLabel : null);
    return [[mon && /\d/.test(mon) ? mon : null, em].filter(Boolean).join(' · ')].filter(Boolean);
  }
  /* Xử lý vi phạm: số vi phạm của chính dòng (N126 ③: bậc ở nhãn cạnh tên, máy chủ không ghi "bậc kế tiếp"). */
  if (it.group === 'yt_xu_ly') return it.phu ? [dich(it.phu)] : daXong ? [t('Xử lý')] : [];   // v35 b2: dòng đã xong (máy chủ không ghi số vi phạm) vẫn ghi việc như mockup
  const laThe = (x: string) => LA_SO.test(x);
  /* N128 ④: việc Vận hành — tên việc (có thể chứa " · ") đã là tên dòng; tách mảnh sẽ lặp lại ở dòng phụ. */
  /* N374: dòng Trao đổi với PH nhiều HV chỉ còn Chuyển lớp — một HV báo kèm kết quả Final không đổi chữ của cả dòng. */
  const phan = it.group === 'mgmt' ? [] : (it.group === 'bao_ph_yt' && it.phu ? (gop ? `${it.phu.split(' · ')[0]} · ${t('Chuyển lớp')}` : it.phu) : it.tieuDe).split(' · ').map((x) => x.trim());
  const meet = it.group.startsWith('meeting_');
  const tenCon = LA_GON.has(it.group) && it.group !== 'phoi_hop_sos' ? [] : phan.map((x, i) => (i === 0 ? x.replace(DONG_TU_DAU, '').trim() : x)).filter((x) => x && x !== it.classCode && x !== t('Công việc quản lý') && !x.startsWith(it.studentName) && !laThe(x) && !MA_TUAN.test(x)).map((x) => tenViec(x))
    /* N126 ⑥ · K6-10: Meeting — "Kết quả meeting CX/GĐCN" (tên cũ) và "GĐCN/CX ghi kết quả họp" (tên bước N164) cùng ý "Kết quả họp" (chữ trùng tên việc bỏ ở `trungTenViec` dưới). */
    .map((x) => (meet ? x.replace(/^(?:Kết quả meeting CX\/GĐCN|GĐCN\/CX ghi kết quả họp)$/, t('Kết quả họp')) : x));
  const ctx = laViecTvvTheoEm(it) && it.group === 'bao_ph_yt' ? null : it.group === 'thi_that' ? it.contextLabel?.replace(/^Đã thi (?:T[2-7]|CN) /, t('Thi') + ' ') : meet ? it.phu : it.contextLabel ?? it.phu;
  const monCon = gop && CO_MON.has(it.group) ? [duyNhat(it.con!.map((c) => c.phu && dich(c.phu))).join(', ')] : [];
  const bo = (x: string) => { const y = x.replace(/^\d+ (?:em|HV) (?=\S)/, ''); return y === x ? y : y.charAt(0).toUpperCase() + y.slice(1); };   // "1 em chưa chọn" → "Chưa chọn" (số em đã ở ô ai)
  const deMuc = TU_DE_MUC[mk] ?? [];
  const hang = [lead, ...tenCon, ...monCon, ctx]
    .flatMap((x) => (x ? x.split(' · ').map((y) => bo(dich(y))) : []))
    /* N126 ⑪: mẩu trùng / là tiền tố của tên việc ngắn (ô Chi tiết đã hiện `ten`) — một luật cho mọi nhóm, mọi vai. */
    /* K2-11: "Quá hạn" (từ "n HV quá hạn" sau khi bỏ số em) — cột hạn đã nói; không lặp trên dòng. */
    .filter((x) => x.toLowerCase() !== t('quá hạn').toLowerCase())
    .filter((x) => !laThe(x) && !/^SOS \d/.test(x) && x !== it.studentName && x !== t('Công việc quản lý') && x !== t('Ý thức') && !deMuc.includes(x) && !trungTenViec(it.ten && dich(it.ten), x));
  /* LPB-2b (mockup v28 L2a / L2c): Trao đổi với PH · Chuyển lớp — dòng gộp ghi "vào {tuần}" (cả dòng cùng một tuần); dòng em ghi hướng · lớp mới ("Lên MB ELE 02"). */
  const sau: string[] = [];
  if (it.group === 'bao_ph_yt') {
    const vao = it.nhomChuyenLop?.vao;
    const them = gop ? vao && t('vào {tuan}', { tuan: vao }) : it.nhomChuyenLop?.chiTiet;
    if (them) sau.push(them);   // sau `xepTin`: mã tuần không bị đẩy lên đầu dòng
  }
  const xep = xepTin(hang, cheo, tuanDong(it));
  /* Dòng em của lô Chuyển lớp: chỉ "Lên MB ELE 02" (tên lô đã ở dòng cha — mockup L2c). */
  if (sau.length && !gop && 'conTen' in it) return [...xep.filter((x) => x !== t('Chuyển lớp')), ...sau].slice(0, 2);
  return (sau.length ? [...xep.slice(0, 1), ...sau] : xep).slice(0, 2);   // bốn ô, một dòng chữ: tuần - loại · kỹ năng / chi tiết — nhiều hơn thì ở panel
}

/** N409: dòng "n HV" chỉ ghi phần mọi HV đều giống; mẩu bắt đầu bằng số đếm ("2 vi phạm") là của từng HV, đứng cạnh "n HV" dễ đọc thành tổng. */
const chuChung = (ds: readonly string[][]): string[] => ds[0].filter((x) => !/^\d+ /.test(x) && ds.every((y) => y.includes(x)));

/** VAI-1 XM-2 (mockup v29 V4): việc về Lead TVV / Head vì em chưa có TVV / TVV đã nghỉ — chữ mờ cuối ô chi tiết. Dòng gộp nhiều em: chỉ khi mọi em cùng một lý do. */
function chuKhongTvv(it: WorkItem): string | null {
  if (it.thayCho && !it.con?.length) return t('làm thay {ten}', { ten: it.thayCho });   // N219 A2: Head làm thay kỳ cuối của người giữ đã mất vai
  /* Đợt 36c: dòng đã tên "Gán TVV" thì không lặp "chưa có TVV". */
  const ds = [...new Set((it.con?.length ? it.con : [it]).map((c) => (c.khongTvv === 'chua_co' && c.actionLabel === TEN_GAN_TVV ? null : c.khongTvv ?? null)))];
  return ds.length === 1 && ds[0] ? (ds[0] === 'chua_co' ? t('chưa có TVV') : t('TVV đã nghỉ')) : null;
}

/**
 * CV-1 (mockup v30 `.kt`, N109 ① ③): ô CHI TIẾT — tên ngắn của loại việc (`ten`, máy chủ) · lượt (đậm) · tuần (mờ, chữ số) · phần chữ còn lại · ô kỹ năng L R W S G.
 * Việc chấm + Case: lượt / tuần dựng từ trường của việc; việc khác giữ chữ `chiTiet` (bỏ phần trùng tên ngắn / tên kỹ năng — đã có ô).
 */
const LOAI_KT = new Set(['score', 'ghi_nhan_xet', 'cause', 'xem_nx_s', 'no_plan', 'xac_nhan_pa', 'ghi_ket_qua_pa']);
const TEN_KN: Record<string, string> = { L: 'Listening', R: 'Reading', W: 'Writing', S: 'Speaking', G: 'Grammar', W1: 'Writing Task 1', W2: 'Writing Task 2' };
const LA_TEN_KN = /^(?:(?:Listening|Reading|Writing|Speaking|Grammar|Writing [12]|W[12]|[LRWSG])(?:, | )?)+$/;
function luotCua(it: WorkItem): string | null {
  if (it.group === 'score' && (it.kind === 'progress' || it.kind === 'final')) return it.kind === 'progress' ? 'Progress' : 'Final';
  if (it.group === 'score' && it.kind === 'checkpoint') return 'Checkpoint';
  if (it.group === 'score' && it.kind === 'mt0') return 'MT0';   // MT0 ở lớp thường mang `luot` = 'thuong:mt0'
  const n = /^mt:(\d+)$/.exec(it.luot ?? '')?.[1] ?? /^MT(\d+)$/.exec(it.contextLabel ?? '')?.[1] ?? (it.group === 'score' && it.attemptNo ? String(it.attemptNo) : null);
  if (n) return `MT${n}`;
  return /^(Progress|Final|Checkpoint)\b/.exec(it.contextLabel ?? '')?.[1] ?? null;
}
function OChiTiet({ it, chu, diem, tenO, mk, ghiMuc = false }: { it: WorkItem; chu: string; diem: ReturnType<typeof dongDiem>; /** Tên việc đã đứng ở ô HV (việc không lớp) — không lặp. */ tenO: boolean; /** Mục chứa dòng — tên mục không lặp trên dòng. */ mk: string; ghiMuc?: boolean }) {
  const ds = it.con?.length ? it.con : [it];
  /* YT-3 (mockup v30 b4): việc chính "SOS · {HV}" — lượt đậm · tuần mờ · "· 1/4 việc con" (cùng ba dáng với việc chấm). */
  const cha = it.key.startsWith('sos_cha:');
  const luots = LOAI_KT.has(it.group) ? [...new Set(ds.map(luotCua))] : [];
  const mtThi = it.key.startsWith('mt-thi:') ? /^(MT\d+(?:, \d+)*)(?: · (.+))?$/.exec(chu) : null;   // N353: số MT đậm · ngày thi
  const luot = mtThi ? mtThi[1] : cha ? (it.attemptNo ? `MT${it.attemptNo}` : null) : luots.length === 1 ? luots[0] : it.group === 'score' && diem?.loai !== 'Mock' ? diem?.loai ?? null : null;   // dòng gộp nhiều lượt: loại bài (Final / Progress…)
  const tuan = cha ? MA_TUAN.exec(it.contextLabel ?? '')?.[1] ?? null : luot ? diem?.tuan ?? tuanDong(it) : null;
  const ten0 = !tenO && it.ten ? dich(it.ten) : null;
  const ten = ghiMuc && it.group === 'yt_xu_ly' && ten0 === t('Xử lý') ? t('Xử lý vi phạm') : ten0;
  const soNd = it.noiDung ? String(it.noiDung.so) : null;
  /* L24 (mockup v35 f0, `dongXong`): dòng chấm bài — chip kỹ năng (R / L / S…) từ `kns` sẵn có của dòng; mục Chấm Speaking đã nói S ở đề mục. */
  /* N332 (PTA chốt 23/12, chờ chủ SP xem; đụng N109 ①): việc Case tách theo W1 / W2 thì ô kỹ năng ghi W1 / W2; Case Writing chung và dòng chấm giữ W. */
  const wCase = it.group !== 'score' && (it.kn === 'writing1' ? ['W1'] : it.kn === 'writing2' ? ['W2'] : null);
  const kn = wCase || (it.kyNang ?? (diem && mk !== 'cham-cheo' ? diem.mon.split(' ').filter((k) => /^[LRWSG][12]?(?:\+[LRWSG])?$/.test(k)) : []));
  /* Góp ý GV 03/12 C3 (v33 c3): mục Phương án — dòng mở đầu bằng việc cần làm (đậm), GV mới tìm thấy ngay chỗ Xác nhận PA. */
  const viec = it.group === 'xac_nhan_pa' ? (/^Chọn PA/.test(it.tieuDe) ? t('Chọn PA') : t('Xác nhận PA')) : it.group === 'no_plan' ? t('Thêm PA') : it.chonBuoc && !tenO ? t('Chọn bước SOS') : null;
  /* N337: tên mục trên dòng khi đề mục là khoảng hạn — bỏ khi dòng đã tự nói (việc PA, tên ngắn, Progress / Final / Checkpoint, việc giao có tên riêng). */
  /* N427: việc giao tay cũng ghi tên mục nhỏ (chia theo loại thì đầu mục đã ghi); "Khác" đứng một mình ở dòng không nói gì nên bỏ. */
  const tenMuc = !ghiMuc || viec || (it.group === 'mgmt' && mk.startsWith('khac')) || (ten && it.group !== 'ghi_ket_qua_pa') || (luot && !/^MT/.test(luot)) ? null : mk === 'khac' ? tenLoaiNgan(it) : tenMucCua(it);
  const them = mtThi ? mtThi[2] ?? '' : cha ? (it.conTong && !it.chonBuoc ? `· ${it.conXong ?? 0}/${it.conTong}` : '') : luot ? '' : chu.split(' · ')
    .map((x) => (ten && /họp$/i.test(ten) ? x.replace(/^họp\s+/i, '') : x))   // chủ SP 03/12: "Kết quả họp · họp 26/11" → "Kết quả họp · 26/11"
    .filter((x) => x && x !== viec && !trungTenViec(ten, x) && !trungTenViec(tenMuc, x) && x !== (mk && nhanMucCv(mk)) && !(kn.length && LA_TEN_KN.test(x))).join(' · ');
  /* N428 (B2): lý do trao đổi và "Nhận thông tin" là chữ cần đọc — tên việc đứng trước mờ đi. */
  const chinh = (tenMuc ?? ten) === t('Trao đổi với PH') || (it.group === 'mgmt' && them.startsWith(t('Nhận thông tin')));
  return (
    <span className="cv-kt">
      {tenMuc && <span className="cv-ten-viec">{tenMuc}</span>}
      {viec && <b className="cv-viec">{viec}</b>}
      {ten && (it.group === 'ghi_ket_qua_pa' ? <b className="cv-ten-viec cv-viec">{ten}</b> : <span className="cv-ten-viec">{ten}</span>)}{/* v35 a3: loại PA đậm như mockup */}
      {luot && <b className="cv-luot">{luot}</b>}
      {tuan && <span className="cv-tuan">{tuan}</span>}
      {them && <span className="cv-them" data-giu={cha || soNd || chinh ? '' : undefined} data-chinh={chinh ? '' : undefined}>{/* danh sách gọn vẫn giữ: tiến độ việc con, số nội dung, lý do trao đổi (hai dòng cùng HV khỏi giống hệt nhau) */}{soNd && them.startsWith(`${soNd} `) ? <><b className="font-bold text-[var(--text)] tabular-nums">{soNd}</b>{them.slice(soNd.length)}</> : them}
        {it.noiDung?.moi && <span className="font-semibold text-accent"> · {t('mới')}</span>}</span>}{/* N223 (mockup ⓪): số nội dung đậm · "mới" = có nội dung cộng sau lần ghi kết quả gần nhất */}
      {kn.length > 0 && <span className="cv-kn-nhom">{kn.map((k) => <span key={k} className="cv-kn" title={TEN_KN[k] ?? dich(k)}>{dich(k)}</span>)}</span>}
    </span>
  );
}
/** Mức SOS cạnh tên HV — MỘT kiểu ở mọi danh sách Công việc (Mọi việc · Đang theo dõi). */
export function NhanSos({ muc }: { muc: number }) {
  return <span className={`cv-nhan ${lopSos(muc)}`} title={`SOS ${muc}`}><span className="sr-only">SOS {muc}</span><span aria-hidden>S{muc}</span></span>;
}
/** CV-1 (mockup v30): nhãn cạnh tên HV — mức SOS gọn "S1 / S2 / S3" (tên đọc màn đủ) · bậc vi phạm (RP2 · WL1…) · vòng vàng nét đứt = có nháp (N98). */
function NhanDong({ it, daXong, laCon = false }: { it: WorkItem; daXong: boolean; laCon?: boolean }) {
  if (daXong) return null;
  const sos = it.sos ?? (it.level ? mucSosTheoNhan(it.level.text) : null) ?? 0;
  return <>
    {sos > 0 && !laCon && <NhanSos muc={sos} />}
    {!sos && it.level && (it.level.tone as string) !== 'neutral' && !mucSosTheoNhan(it.level.text) && <Level tone={it.level.tone}>{dich(it.level.text)}</Level>}
    {/* N246 (PTA rà #3047): việc chờ GVCN quyết — bậc là bậc NẾU xử lý: viền đứt như "Dự kiến", bậc đang có viền liền. Dòng "n HV" (N409) hỏi các việc bên trong: chữ nút của nó là số HV. */}
    {it.bac && (it.group === 'yt_xu_ly' && (it.gopHien ? it.con! : [it]).every((x) => x.actionLabel === 'Ghi nhận / Xử lý')
      ? <span className="cv-nhan cv-nhan-dk" title={t('Bậc nếu xử lý')}><span className="sr-only">{t('Bậc nếu xử lý')} </span>{bacDu(it.bac)}</span>
      : <span className="cv-nhan cv-nhan-bac" title={t('Bậc vi phạm')}>{bacDu(it.bac)}</span>)}
    {it.coNhap && <i className="cv-dau-nhap" role="img" aria-label={t('Có nháp')} title={t('Có nháp')} />}
  </>;
}

/** ✓ đầu dòng đã xong (ô lớp — mockup v34 b2; dòng việc con SOS không có ô lớp: đầu tên); dòng ở lại danh sách việc (L20) đọc thêm "Đã hoàn thành" cho trình đọc màn hình. */
/* v35 (L20 · L22): dòng xong ≤ 7 ngày trong mục — ✓ + ngày xanh ở cột hạn (`HanA`), không ✓ đầu dòng; cụm "Hoàn thành hơn 1 tuần" (`gach`) — ✓ đầu dòng. */
/* N307 (mockup v45): mọi dòng xong — ✓ xanh TRƯỚC đối tượng (một lần), ngày xanh ở cột hạn không ✓ thứ hai. */
const DauXong = ({ daXong }: { daXong: boolean; gach?: boolean }) => (daXong ? <span aria-hidden className="cvA-dx-dau">✓</span> : null);

/** MỘT DÒNG (mọi loại việc, mọi vai) — CV-1 (mockup v30 `.v`): Lớp · HV · Chi tiết · (Phụ trách) · Hạn. */
function DongA({ it, ghiLoai, mk, ghiMuc = false, cha, ...dong }: ChungDong & { it: WorkItem; ghiLoai: boolean; /** N409: dòng một HV trong nhóm "n HV" — chữ dòng nhóm đã ghi (tên việc, lý do, bậc) thì dòng này không ghi lại. */ cha?: readonly string[]; /** Mã mục chứa dòng — đề mục đã nói gì thì dòng không ghi lại. */ mk: string; /** N337: đề mục là khoảng hạn — dòng tự ghi tên mục. */ ghiMuc?: boolean }) {
  /* YT-3 (N91, mockup v30 b4): việc chính "SOS · {HV}" — việc con của người xem LỒNG SẴN dưới dòng (không bung / gập); bấm dòng mở panel việc chính. */
  const laCha = it.key.startsWith('sos_cha:');
  const [moDong, setMo] = useState(laCha);
  const mo = it.gopHien ? !!dong.nhomXo?.mo(it.key) : moDong;
  const { con: conDong, daXong, dangChon: chonDong, nguoi, pt, oLai } = useDong(it, dong);
  const gop = !!it.con?.length;
  const cham = !daXong && !!dong.sangTest?.(it), con = cham ? null : conDong;
  const dangChon = chonDong || (cham && [...(it.con ?? []), ...laCham(it)].some((c) => c.key === dong.chon));   // việc của một lớp mở từ chuông: tô dòng tuần chứa nó
  const maLopCham = cham ? duyNhat(laCham(it).map((x) => x.classCode)) : [], doiCham = cham ? nhomDoiCham(it) : [];
  const diem = dongDiem(it);
  const bam = () => (cham ? dong.onOpen(it) : it.gopHien ? dong.nhomXo?.dat(it.key, !mo) : con && !laCha ? setMo(!mo) : dong.onOpen(it));
  const maDs = `con-${it.key}`;
  const phan = (it.group === 'bao_ph_yt' && it.phu ? it.phu : it.tieuDe).split(' · ');
  const soTong = Number(phan.find((x) => LA_SO.test(x))?.split(' ')[0]) || 0;
  const emCon = gop ? new Set(it.con!.map((c) => c.studentId)).size : 0;
  /* L24 XM 9: Phối hợp SOS đã xong — máy chủ trả tên HV (sổ nghĩa vụ giữ `studentId` null, đơn vị lớp) → ô HV ghi tên. */
  const moiEm = !cham && (it.studentId !== null || (daXong && it.group === 'phoi_hop_sos' && !!it.studentName)) && !gop && !(it.emTen && it.emTen.length > 1);
  const motEm = moiEm || (gop && !it.gopHien && emCon === 1 && !diem);
  /* K2-11: dòng gộp của MỘT em (vd Mô tả Case 2 việc) — ô HV ghi tên em, không "Lớp …" của dòng gộp. */
  const tenEm = gop && emCon === 1 ? it.con![0].studentName : it.studentName;
  /* Chấm Speaking của GV S: MỘT dòng nhiều lớp — ô lớp "n lớp", ô em "n em" (cùng bốn ô với dòng lớp). */
  const chamS = it.key === KHOA_CHAM_SPEAKING;
  const boSung = it.group === 'bo_sung_ho_so';   // Bổ sung hồ sơ: không lớp — ô lớp trống, ô em "n HV", thông tin "Thiếu: …" (tên việc đã ở đề mục)
  /* [XM7] #2070 (SUA-GOP-2511): một em → ô lớp + ô em ghi đúng lớp · tên em (máy chủ trả `emBoSung`); nhiều em giữ "n HV", panel ghi tên + lớp từng em. */
  const motBs = boSung && it.emBoSung?.length === 1 ? it.emBoSung[0] : null;
  const soEm = diem ? diem.n : gop ? emCon : chamS ? it.count ?? 0 : it.emTen?.length ? it.count ?? it.emTen.length : soTong || it.count || 0;
  const aiChu = cham ? t('{n} bài', { n: it.soBai ?? 0 }) : it.gopHien ? it.actionLabel!.split(' · ').map((x) => dich(x)).join(' · ')   // "3 HV" · "1 HV · 2 việc" (`gopDeHien`), chỉ đếm HV chưa xong
    : motEm ? tenEm : it.gopLop && it.soBai ? t('{n} bài', { n: it.soBai }) : soEm ? t('{n} HV', { n: soEm }) : null;
  /* N307 (mockup v45): dòng đợt theo dõi Báo cáo PH cùng khuôn — Lớp = mã lớp / "n lớp" (`studentName`) · HV = "Thiếu báo cáo" / "Thiếu n lớp" + ≤ 3 mã mờ · Việc = "Theo dõi {đợt}". */
  const dotBc = it.group === 'bc_ph_dot';
  const tenViecKl = !it.classCode && !cham && !motEm && !chamS && !boSung && !dotBc;   // việc không lớp (Task Vận hành được giao): tên việc chiếm ô lớp + ô em
  const lopChu = dotBc ? dich(it.studentName ?? '') : it.classCode ?? motBs?.lop ?? (chamS && it.contextLabel ? dich(it.contextLabel) : null);
  /* Chủ SP 16/12 (duyệt PR-38c): thẻ CN chỉ khi ô lớp chưa nói chi nhánh — mã lớp "CP FT 137" đã có "CP", thẻ lặp + rơi xuống dòng. */
  const theCn = dong.theCn?.(it) ?? null;
  const coTheCn = !!theCn && !lopChu?.startsWith(`${theCn} `);
  /* N102: không đếm bài trên dòng (chấm chéo chung chỉ còn quá hạn). */
  const ct0 = chamS ? xepTin([it.baiQuaHan ? `${it.baiQuaHan} ${t('quá hạn')}` : ''], true, null) : it.gopHien ? chuChung(it.con!.filter((c) => !dong.xong.has(c.key)).map((c) => chiTiet(c, false, null, ghiLoai, false, mk)))
    : chiTiet(it, gop, diem, ghiLoai, daXong, mk).filter((x) => !cha?.includes(x));
  /* YT-3 (mockup v30 b4): việc chính SOS — "MT2 · W2 OCT · 1/4 việc con". */
  const ct = laCha && it.conTong && !it.chonBuoc ? [...ct0.slice(0, 1), `${it.conXong ?? 0}/${it.conTong}`] : ct0;   // chủ SP 03/12: gọn — "MT1 · W4 AUG · 0/2"
  const tvv = laViecTvvTheoEm(it) && !daXong && !it.choGvSua ? chuTvv(it) : null;
  const kt0 = daXong && !it.thayCho ? null : chuKhongTvv(it);   // N219 A2: Việc đã xong vẫn ghi "làm thay {tên}"
  const kt = kt0 && cha?.includes(kt0) ? null : kt0;
  /* PTA rà #2326: có lý do TVV → ô chi tiết giữ cụm đầu để dòng một tầng; đủ chữ ở title + panel. CV-1: bỏ "{tên} giao" (N94), "Có nháp" / "việc chính khẩn" (N98 — dấu nhìn). */
  const chu = cham ? laCham(it).map((x) => [x.classCode, chiTiet(x, false, dongDiem(x), false, false, mk).join(' · '), t('{n} bài', { n: x.soBai ?? 0 })].filter(Boolean).join(' · ')).join('\n') : ghepChu([...(kt ? ct.slice(0, 1) : ct), tvv]);
  /* Việc Vận hành có lớp (vd Chuyển lớp): ô HV = HV liên quan, không có thì tên việc (trước: ô trống). */
  const tenNut = dotBc ? dich(it.statusLabel) : tenViecKl ? tenViec(tenBoEmGoc(it)) : motBs ? motBs.ten : aiChu ?? (it.group === 'mgmt' ? it.hocVienLienQuan ?? tenViec(tenTrongDong(it)) : t('Cả lớp'));   // không HV, không số HV = việc của cả lớp
  /* Đợt 25 c10: ô HV đang ghi TÊN VIỆC → hiện đủ chữ (chiếm cả cột Việc khi cột đó trống, dài nữa thì xuống dòng), không rút như tên người. */
  const laTenViec = tenViecKl || (it.group === 'mgmt' && !aiChu && !it.hocVienLienQuan);
  return (
    <div className="cvA-sub">
      <div data-hd="cv-dong" data-khoa={it.key} onClick={bam} title={bacDu(dich(it.reason))}
        className={`cvA-v ${tenViecKl ? 'cvA-kl' : ''} ${laTenViec ? 'cvA-tv' : ''} ${dangChon ? 'dang-chon' : ''} ${daXong && dong.gach ? 'cvA-xong' : oLai ? 'cvA-o-lai' : ''} ${daXong ? 'cvA-dx' : ''}`}>
        <span className="cvA-lop" title={maLopCham.length > 1 ? maLopCham.join(', ') : undefined}>{maLopCham.length > 2 ? t('{n} lớp', { n: maLopCham.length }) : maLopCham.length === 2 ? maLopCham.map((x) => <span key={x} className="block">{x}</span>) : lopChu}{coTheCn && <span className="ml-1.5 inline-flex h-[18px] items-center rounded-[5px] border px-1.5 align-[1px] text-xs font-semibold text-dim" style={{ borderColor: 'var(--line-strong)' }}>{theCn}</span>}</span>
        <span className="cvA-ai">
          <button type="button" className="cvA-ten" title={(motEm ? tenEm : tenNut) || undefined} aria-expanded={con && !laCha ? mo : undefined} aria-controls={con && mo ? maDs : undefined}
            aria-current={dangChon ? 'true' : undefined} onClick={(e) => { e.stopPropagation(); bam(); }}>
            <DauXong daXong={daXong} /><span>{laTenViec ? tenNut : <TenGon ten={(motEm ? tenEm : tenNut) ?? ''} />}</span>{con && !laCha && <MuiXo />}
          </button>
          {dotBc && it.contextLabel && <small className="cvA-ma">{it.contextLabel}</small>}
          <NhanDong it={it.bac && cha?.includes(it.bac) ? { ...it, bac: undefined } : it} daXong={daXong} />
        </span>
        {dotBc ? <span className="cvA-ct">{t('Theo dõi {ten}', { ten: dich(it.tieuDe) })}</span> : <span className="cvA-ct" title={kt ? ghepChu([...ct, kt]) : chu}>
          {cham ? <span className="cv-kt">
            {ghiMuc && <span className="cv-ten-viec">{tenMucCua(it)}</span>}<span className="cv-tuan" data-giu="">{tuanDong(it)}</span>
            {maLopCham.length === 1 && diem && <span className="cv-kn-nhom">{diem.mon.split(' ').filter(Boolean).map((k) => <span key={k} className="cv-kn" title={TEN_KN[k] ?? k}>{k}</span>)}</span>}
            {doiCham.length > 0 && <span onClick={(e) => e.stopPropagation()}><ODoiCham key={doiCham.map((m) => `${m.classId}|${m.kn}|${m.tuan}`).join(',')} ptId={it.ownerId} ds={doiCham} chu={pt} /></span>}
          </span> : <OChiTiet it={it} chu={chu} diem={diem} tenO={tenViecKl || !!cha} mk={mk} ghiMuc={ghiMuc && !cha} />}
          {kt && <span className="cv-kt-them whitespace-nowrap text-faint">{kt}</span>}{it.choGvSua && !daXong && <span className="ml-2 inline-flex align-middle"><TheChoGv chu={it.statusLabel ?? undefined} /></span>}
          {!dong.coPt && nguoi && !daXong && <span className="cv-kt-them text-faint"><TenGon ten={nguoi} /></span>}
        </span>}
        {dong.coPt && (it.doiNguoi && !daXong ? <OPtGhiDe it={it} ten={pt} /> : <span className="cvA-pt" title={pt || undefined}><TenGon ten={pt} /></span>)}
        <HanA it={it} daXong={daXong} xanh={!dong.gach} />
        {dong.moTrang(it) && !con && !daXong && <MuiDi />}
      </div>
      {con && mo && !laCha && (
        <ul id={maDs} className="cvA-sub cvA-con" aria-label={dich(it.tieuDe)}>
          {/* N409: HV trong nhóm vẽ bằng chính dòng một HV (đủ nhãn, "Chờ GV sửa", đổi người, "›"). */}
          {con.map((x) => <li key={x.key} className="cvA-sub">{it.gopHien ? <DongA it={x} mk={mk} ghiLoai={ghiLoai} ghiMuc={ghiMuc} cha={[...ct0, kt, it.bac].filter((c) => c != null)} {...dong} />
            : <DongCon it={x as WorkItem & { conTen: string; conPhu: string }} mk={mk} ghiLoai={ghiLoai} {...dong} />}</li>)}
        </ul>
      )}
    </div>
  );
}

/** Một HV (hoặc một tuần / một nhóm) trong dòng gộp đã mở: ô lớp trống (thẳng cột) · tên HV hoặc "n HV" · chi tiết CÙNG dáng với dòng chính · hạn. */
function DongCon({ it, mk, ghiLoai, ...dong }: ChungDong & { it: WorkItem & { conTen: string; conPhu: string }; mk: string; ghiLoai: boolean }) {
  const { daXong, dangChon, nguoi, pt, oLai } = useDong(it, dong);
  const bam = () => dong.onOpen(it);
  const diem = dongDiem(it);
  const nEm = diem?.n || it.emIds?.length || it.count || 0;
  const ai = it.studentId !== null || !nEm ? dich(it.conTen) : t('{n} HV', { n: nEm });
  /* YT-3 (N91, mockup v30 b4): việc con SOS lồng dưới "SOS · {HV}" — "– tên việc" chữ thường (cấp con), ô chi tiết không lặp lại tên. */
  const conSos = it.key.startsWith('phoi_hop_viec:');
  const ct = conSos ? [] : chiTiet(it, false, diem, ghiLoai, daXong, mk);
  const kt = chuKhongTvv(it);
  const chu = ghepChu(kt ? ct.slice(0, 1) : ct);
  return (
    <div data-hd="cv-dong" data-khoa={it.key} onClick={bam} title={bacDu(dich(it.reason))} className={`cvA-v ${conSos ? 'cvA-1t' : ''} ${dangChon ? 'dang-chon' : ''} ${daXong && dong.gach ? 'cvA-xong' : oLai ? 'cvA-o-lai' : ''} ${daXong ? 'cvA-dx' : ''}`}>
      <span className="cvA-lop" aria-hidden />
      <span className="cvA-ai">
        <button type="button" className="cvA-ten" title={ai || undefined} aria-current={dangChon ? 'true' : undefined} onClick={(e) => { e.stopPropagation(); bam(); }}>
          <DauXong daXong={daXong} /><span className={conSos ? 'font-normal' : undefined}><TenGon ten={ai} /></span></button>
        <NhanDong it={it} daXong={daXong} />
      </span>
      {/* Chủ SP 03/12: việc con SOS không chữ chi tiết → không ô trống (dòng hẹp khỏi thừa một tầng; dòng rộng ô trống vẫn giữ cột). */}
      {(!conSos || chu || kt || (!dong.coPt && nguoi && !daXong)) ? <span className="cvA-ct" title={kt ? ghepChu([...ct, kt]) : chu}>
        <OChiTiet it={it} chu={chu} diem={diem} tenO={conSos} mk={mk} />
        {kt && <span className="cv-kt-them whitespace-nowrap text-faint">{kt}</span>}
        {!dong.coPt && nguoi && !daXong && <span className="cv-kt-them text-faint"><TenGon ten={nguoi} /></span>}
      </span> : <span className="cvA-ct" aria-hidden data-trong="" />}
      {dong.coPt && (it.doiNguoi && !daXong ? <OPtGhiDe it={it} ten={pt} /> : <span className="cvA-pt" title={pt || undefined}><TenGon ten={pt} /></span>)}
      <HanA it={it} daXong={daXong} xanh={!dong.gach} />
    </div>
  );
}

/** Trạng thái của việc TVV (mockup): "Chưa liên hệ được · lần n" (sắp hạn) · "Đã thi · chờ KQ" (lịch thi) — chữ cuối chi tiết, không chip (≤ 1 chip / dòng). SAU-THI-GON (A3-13): dòng Chọn bước tiếp
 *  KHÔNG nhãn tiến độ — tên việc + hạn đã nói còn việc. */
const chuTvv = (it: WorkItem): string | null => (it.group === 'bao_ph_yt' && it.soLanThu ? t('Chưa liên hệ được · lần {n}', { n: it.soLanThu }) : null);   // N126 ⑫: Thi thật không thêm "Đã thi · chờ KQ" (lặp "thi {ngày}")
