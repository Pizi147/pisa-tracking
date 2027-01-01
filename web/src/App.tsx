import { Component, Suspense, useEffect, useLayoutEffect, useRef, useState, type ErrorInfo, type MouseEvent, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { Link, Navigate, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useSession } from './lib/session.tsx';
import { DemYeuCauCtx, ViecCuaToiCtx, useDuongViecCuaToi, useViecSauLam, type SoViecCuaToi } from './lib/viecCuaToi.ts';
import { MOI_MY_WORK_MS, dangGanDuong, henTaiLaiKhiCu, onHetPhien, onLoiTaiLai, taiTruocKem, thuLaiNen, useApi } from './lib/useApi.ts';
import { duongTongQuanV5, vaiTongQuan } from './modules/worklist/duongTongQuan.ts';
import { useChiNhanhMacDinh } from './ui/chiNhanhMacDinh.ts';
import { khungDaNho } from './ui/CongTacKhung.tsx';
import { datKhiGhiTre, invalidate, onInvalidate, sangTrang, xaGop } from './lib/api.ts';
import { ChanRoiNhapGoc } from './ui/chanRoiNhap.tsx';
import { boChuRoi, coPanelDangSua } from './ui/khungPanelChung.ts';
import { useBanPhim } from './ui/banPhim.ts';
import { LA_BAN_CHINH } from './lib/banChinh.ts';
import { tieuDeKhongSo, useGhiNguon, useTieuDeTab, useTenTrang } from './lib/quayLai.ts';
import { Header } from './modules/platform/Header.tsx';
import type { ViecChuong } from './modules/platform/HopChuong.tsx';
import type { TinMoi } from './modules/platform/NhacViec.tsx';
import { boVuaSinh, useMucVuaSinh } from './modules/congViec/khoVuaSinh.ts';
import { useNhacGioHan } from './modules/platform/nhacGioHan.ts';
import type { WorkItem } from './modules/worklist/WorkList.tsx';
import { Skeleton } from './ui/ui.tsx';
import { useToast } from './ui/Toast.tsx';
import { CHIP_TRON } from './ui/Nhan.tsx';
import { KhoanhPhanTu } from './modules/huongDan/chiChoToi.tsx';
import { MenuDong } from './ui/MenuDong.tsx';
import { fmtDateGioVn, NAV_RONG, chiaMucThanh, chiaThanhDuoi, duongMoi, duongNhapDiemCu, moDiemLopCu, khuVucCuaDuong, khuVucHienThi, cauChanTrang, docPhieu, VAI_MO_TRANG, type DemYeuCau, type KhuVuc, type KhuVucMuc } from '@shared/domain/index.ts';
import { NGON_NGU, t } from '@shared/i18n/index.ts';
/* Khoá 'Thêm' của từ điển là "Add" (thêm mới); nút gom menu là "More". */
const THEM = NGON_NGU === 'en' ? 'More' : 'Thêm';
import { lazyTai } from './lib/taiLaiManh.ts';
import { lazyHop, napHopSan } from './ui/lazyHop.tsx';
import { DuoiPhieu, TrenNen, useViTriThat } from './lib/phieuTest.tsx';
/* TOC-DO-2511: thanh demo (bản chính không vẽ) và trang đăng nhập (chỉ khi chưa đăng nhập) ra mảnh riêng — gói đầu của người đã đăng nhập nhẹ hơn. */
const DemoBar = lazyTai(() => import('./modules/platform/DemoBar.tsx').then((m) => ({ default: m.DemoBar })));
const WelcomePage = lazyTai(() => import('./modules/platform/WelcomePage.tsx'));
const HopDangNhapLai = lazyTai(() => import('./modules/platform/WelcomePage.tsx').then((m) => ({ default: m.HopDangNhapLai })));
/* PR-TB3: Nhắc việc (nút + hộp + pop-up) ra mảnh riêng, nạp khi mạng yên — trang đầu không chờ panel việc. */
/* Đợt 42e: khung việc vừa sinh, chỉ nạp khi một lần lưu sinh việc. */
const KhungVuaSinh = lazyTai(() => import('./modules/congViec/ViecVuaSinh.tsx'));
function ChoVuaSinh() {
  const { pathname } = useLocation(), { session } = useSession();
  useEffect(() => boVuaSinh, [pathname, session?.user?.id, session?.gocNhin?.dangChon]);   // đổi trang, người, góc nhìn hoặc đăng xuất (gỡ khối này): khung và Hoàn tác của người trước hết
  return useMucVuaSinh()?.w ? <Suspense fallback={null}><KhungVuaSinh /></Suspense> : null;
}
const NhacViec = lazyTai(() => import('./modules/platform/NhacViec.tsx').then((m) => ({ default: m.NhacViec })));

/**
 * Hotfix 15/10 (L4): lỗi render bất kỳ trong trang → câu lỗi + Tải lại thay vì màn tối; console ghi mã để đối chiếu khi chủ SP gửi ảnh.
 * Đổi đường dẫn (bấm menu, Quay lại) thì bỏ màn lỗi — không kẹt; không dùng `key` để đổi tab không dựng lại trang.
 */
class BatLoiTrang extends Component<{ duong: string; children: ReactNode }, { ma: string | null }> {
  state = { ma: null as string | null };
  static getDerivedStateFromError() { return { ma: `E-${Date.now().toString(36).toUpperCase()}` }; }
  componentDidUpdate(truoc: { duong: string }) { if (this.state.ma && truoc.duong !== this.props.duong) this.setState({ ma: null }); }
  componentDidCatch(error: Error, info: ErrorInfo) { console.error(`[PISA] lỗi giao diện ${this.state.ma ?? ''}`, error, info.componentStack); }
  render() {
    if (!this.state.ma) return this.props.children;
    return (
      <div role="alert" className="flex flex-col items-center justify-center gap-2 py-10 px-6 text-center">
        <div className="text-bad font-medium">{t('Trang gặp lỗi khi hiển thị.')}</div>
        <p className="m-0 text-slate-400 text-xs">{t('Mã lỗi: {ma}', { ma: this.state.ma })}</p>
        <button type="button" className="btn btn-sm mt-2 min-h-[44px] sm:min-h-0" onClick={() => window.location.reload()}>{t('Tải lại')}</button>
      </div>
    );
  }
}

/* Tách gói theo trang (PR-TOCDO): trang nào mở mới tải; sau khi mở xong, nạp ngầm các trang còn lại để chuyển trang không phải chờ. */
const OverviewPage = lazyTai(() => import('./modules/worklist/OverviewPage.tsx'));
const MockDetailPage = lazyTai(() => import('./modules/fasttrack/MockDetailPage.tsx'));
const LuotThuongPage = lazyTai(() => import('./modules/fasttrack/LuotThuongPage.tsx'));
const PhieuTaiCho = lazyHop(() => import('./modules/fasttrack/PhieuTaiCho.tsx').then((m) => m.PhieuTaiCho));
const StudentsPage = lazyTai(() => import('./modules/students/StudentsPage.tsx'));
const ClassOverviewPage = lazyTai(() => import('./modules/classes/ClassOverviewPage.tsx'));
const StudentDetailPage = lazyTai(() => import('./modules/students/StudentDetailPage.tsx'));
const LuuTruPage = lazyTai(() => import('./modules/students/LuuTruPage.tsx'));
const CaseRoutePage = lazyTai(() => import('./modules/cases/CaseBoardPage.tsx').then((m) => ({ default: m.CaseRoutePage })));
const TestPage = lazyTai(() => import('./modules/test/TestPage.tsx'));
const CongViecPage = lazyTai(() => import('./modules/congViec/CongViecPage.tsx'));
const AdminPage = lazyTai(() => import('./modules/platform/AdminPage.tsx'));
const ProfilePage = lazyTai(() => import('./modules/platform/ProfilePage.tsx'));
const HoSoGiaoVienPage = lazyTai(() => import('./modules/giaoVien/HoSoGiaoVienPage.tsx').then((m) => ({ default: m.HoSoGiaoVienPage })));
const HuongDanPage = lazyTai(() => import('./modules/huongDan/HuongDanPage.tsx'));
const PhanTichPage = lazyTai(() => import('./modules/phanTich/PhanTichPage.tsx'));
/*
 * U05 (SUA-RA-1311, đo 13/11 — `vite build` + manifest, gzip, chưa có cache): nạp sẵn mọi khu = 78 tệp / 702 KB. Trang có route chặn theo `nav` (Phân tích,
 * Test, Công việc, Quản trị — cùng điều kiện các `<Route>` dưới) chỉ nạp khi vai mở được: GV 619 KB, TVV 620, CX 602, Admin VP 655; QL / QT không đổi.
 * Đã có cache (tệp `/assets` immutable 1 năm) thì 0 byte cả trước lẫn sau. PDF / Excel vẫn nạp lười, không vào đây.
 */
/*
 * TD-NGUOI (đo 17/11, bản build, Fast 3G): mở link / tải lại trang thì mảnh JS của trang chỉ bắt đầu tải SAU khi `/demo/session` về — thêm trọn một lượt mạng
 * trước khi trang gọi được dữ liệu. Nay tải mảnh của trang đang mở (`re`, khớp như `<Routes>` dưới) ngay khi gói đầu chạy, song song với phiên (`lazy` dùng lại
 * cùng `import()`); đường không khớp thì thôi — như trước.
 */
const NAP_SAN: [() => Promise<unknown>, ((n: typeof NAV_RONG) => boolean) | null, RegExp?][] = [
  [() => import('./modules/worklist/OverviewPage.tsx'), null, /^\/$/],
  [() => import('./modules/fasttrack/MockDetailPage.tsx'), null, /^\/mock-test\/[^/]+$/],
  [() => import('./modules/students/StudentsPage.tsx'), null, /^\/hoc-vien$/],
  [() => import('./modules/classes/ClassOverviewPage.tsx'), null, /^\/hoc-vien\/lop\/[^/]+$/],
  [() => import('./modules/students/StudentDetailPage.tsx'), null, /^\/hoc-vien\/(?!luu-tru$)[^/]+$/],
  [() => import('./modules/students/LuuTruPage.tsx'), null, /^\/hoc-vien\/luu-tru$/],
  [() => import('./modules/cases/CaseBoardPage.tsx'), null, /^\/hoc-thuat\/case\/[^/]+$/],
  [() => import('./modules/test/TestPage.tsx'), (n) => n.test, /^\/test(\/[^/]+)?$/],
  [() => import('./modules/congViec/CongViecPage.tsx'), (n) => n.work, /^\/cong-viec(\/[^/]+)?$/],
  [() => import('./modules/platform/AdminPage.tsx'), (n) => n.admin || !!n.bangQuyDoi, /^\/quan-tri$/],
  [() => import('./modules/platform/ProfilePage.tsx'), null, /^\/ho-so-ca-nhan$/],
  [() => import('./modules/giaoVien/HoSoGiaoVienPage.tsx'), null, /^\/giao-vien\/[^/]+$/],
  [() => import('./modules/huongDan/HuongDanPage.tsx'), null, /^\/huong-dan$/],
  [() => import('./modules/phanTich/PhanTichPage.tsx'), (n) => n.analysis, /^\/phan-tich$/],
  [() => import('./modules/congViec/PanelViec.tsx'), null],
];
/* Lỗi tải mảnh (vừa deploy) để `lazyTai` của trang tự xử lý như cũ — ở đây bỏ qua. */
NAP_SAN.find(([, , re]) => re?.test(window.location.pathname))?.[0]().catch(() => {});
/*
 * TD-NGUOI: NẠP SẴN chờ MẠNG YÊN — 1,5 s liền không thêm tài nguyên nào tải xong (mảnh + dữ liệu của trang đang mở đã về), tối đa ~15 s. Trước: cố định 1,5 s
 * sau đăng nhập — mạng chậm (Fast 3G, chưa cache) ~700 KB nạp sẵn tranh băng thông với chính trang đang mở: API trang lớp bắt đầu 8,3 s thay vì ~6 s.
 */
function khiMangYen(lam: () => void): () => void {
  let n = -1, lan = 0;
  let hen: ReturnType<typeof setTimeout>;
  const xem = () => {
    const m = performance.getEntriesByType('resource').length;
    if (m === n || ++lan >= 10) { lam(); return; }
    n = m;
    hen = setTimeout(xem, 1500);
  };
  hen = setTimeout(xem, 1500);
  return () => clearTimeout(hen);
}

/**
 * Trang thử thành phần dùng chung (PR-E Step 9) — CHỈ có khi chạy `npm run dev`. Điều kiện đứng
 * ngay ở chỗ `import()`: bản dựng thật thay `import.meta.env.DEV` bằng `false` nên trang này
 * không lọt vào gói gửi cho người dùng.
 */
const ThanhPhanDemo = import.meta.env.DEV ? lazyTai(() => import('./modules/dev/ThanhPhanDemo.tsx')) : null;

/**
 * BỐN KHU VỰC (PR-O, spec §3.1, mockup 01 phương án A): Tổng quan · Học viên & Lớp · Test · Công việc.
 * Máy tính: thanh ngang trên cùng. Điện thoại: thanh dưới 4 nút (G-11). Khu nào không có quyền thì bỏ hẳn.
 * Mục đang sáng tính theo khu vực của đường dẫn (`khuVucCuaDuong`), nên màn nhập điểm vẫn sáng mục Test.
 */
/**
 * SỐ CẠNH MỤC "CÔNG VIỆC" — mọi vai (S11 chủ SP 05/11, thay DESIGN V13 #886; chủ SP 03/11 bỏ số thẻ chờ duyệt của Quản lý): số DÒNG việc của chính mình
 * CẦN LÀM NGAY — quá hạn + gần hạn (N148, `/my-work` → `summary.canLamNgay` = ô "Của tôi" = chuông); 0 → không số; đỏ khi có dòng quá hạn (`summary.viecQuaHan`), không thì vàng.
 * Thanh trên và thanh dưới cùng một số. Yêu cầu chờ duyệt có số ở nhóm "Chờ bạn duyệt" của trang.
 */
type SoBadge = { n: number; quaHan: boolean; sr: string } | null;
/** UI-LICH-TUAN: `/nhap-diem/:lop` · `/bang-diem-thuong/:lop` → Lịch tuần (lớp FT theo tuần) hoặc panel Nhập điểm lớp (lượt không theo tuần). */
function ChuyenNhapDiemCu() {
  const { classId = '' } = useParams();
  const [q] = useSearchParams();
  const { session } = useSession();
  return <Navigate to={duongNhapDiemCu(classId, q, moDiemLopCu(session?.nav ?? NAV_RONG))} replace />;
}

function SoCho({ so, className = 'ml-1.5' }: { so: SoBadge; className?: string }) {
  if (!so?.n) return null;
  return (
    <>
      <span aria-hidden title={so.sr} className={`${className} ${CHIP_TRON} min-w-[1.25rem] justify-center tabular-nums ${
        so.quaHan ? 'border-late-line bg-late-bg text-late' : 'border-soon-line bg-soon-bg text-soon'}`}>{so.n}</span>
      <span className="sr-only">, {so.sr}</span>
    </>
  );
}

/* NEN-V5 (`.dh` của mockup V5): mục thanh xanh cao bằng thanh, chữ 14 / 500; đang mở = chữ trắng đậm + vạch hồng 3 px ở đáy. */
const lopNav = (active: boolean) => `inline-flex h-14 shrink-0 items-center border-b-[3px] px-3 text-sm no-underline whitespace-nowrap transition-colors ${
  active
    ? 'border-[color:var(--hong)] font-bold text-[color:var(--dieu-huong-chu-mo)]'
    : 'border-transparent font-medium text-[color:var(--dieu-huong-chu)] hover:bg-[color:var(--dieu-huong-hover)] hover:text-[color:var(--dieu-huong-chu-mo)]'
}`;

/**
 * Đợt 83c (K5): đang gõ dở ở một việc mà bấm "Công việc" trên menu thì URL chỉ đổi trong trang, bộ chặn rời trang cho qua mà panel việc (mở theo URL) đóng → hỏi bằng hộp của panel.
 * Panel không theo URL ("+ Task") không đóng, chữ còn nguyên: không hỏi. Sang trang khác thì `ChanRoiNhapGoc` hỏi như cũ. Mở thẻ mới (Ctrl, Cmd, Shift) đi thẳng.
 */
function useDiMenu() {
  const navigate = useNavigate(), { pathname, search } = useLocation();
  return (to: string, e?: MouseEvent) => {
    const hoi = !(e?.ctrlKey || e?.metaKey || e?.shiftKey) && coPanelDangSua() && to.split('?')[0] === pathname && /[?&](viec|the|theo)=/.test(search);
    if (!hoi) { if (!e) navigate(to); return; }
    e?.preventDefault();
    boChuRoi(() => navigate(to));
  };
}

/** `bang`: bản đo (vô hình, không `data-hd`, không nhận focus). */
function NavItem({ muc, active, so, bang }: { muc: KhuVucMuc; active: boolean; so: SoBadge; bang?: boolean }) {
  const di = useDiMenu();
  return (
    <Link to={muc.to} onClick={(e) => di(muc.to, e)} aria-current={active ? 'page' : undefined} data-hd={bang ? undefined : `nav-${muc.key}`} tabIndex={bang ? -1 : undefined}
      className={lopNav(active)}>
      {muc.label}{muc.key === 'cong-viec' && <SoCho so={so} />}
    </Link>
  );
}

/** Số của nút "Thêm": số của mục Công việc khi bị gom. */
const soCuaThem = (them: readonly KhuVucMuc[], so: SoBadge): SoBadge =>
  (them.some((m) => m.key === 'cong-viec') && so) || null;
const mucThem = (them: readonly KhuVucMuc[], di: (to: string) => void, so: SoBadge) => them.map((m) => {
  const n = m.key === 'cong-viec' ? so?.n : 0;
  return { key: m.key, nhan: n ? `${m.label} · ${n}` : m.label, onChon: () => di(m.to) };
});

/**
 * THANH TRÊN KHÔNG BỊ CẮT (KHUNG-LOI, A1-05): đo chỗ thật của khung menu (ResizeObserver — đúng cả khi zoom 125 %) và rộng từng mục (bản đo
 * vô hình); mục không vừa dồn từ cuối vào "Thêm ▾" (`chiaMucThanh`). Trước đây khung cuộn ngang ẩn: 1 280 px mất "Tutor", 1 100 px mất số Công việc.
 */
function ThanhTren({ items, dangO, so }: { items: KhuVucMuc[]; dangO: KhuVuc | null; so: SoBadge }) {
  const di = useDiMenu();
  const khung = useRef<HTMLElement>(null);
  const bangDo = useRef<HTMLDivElement>(null);
  const [doDuoc, setDo] = useState<{ co: number; rong: number[]; them: number }>({ co: 0, rong: [], them: 0 });
  useLayoutEffect(() => {
    const el = khung.current;
    if (!el) return undefined;
    const doLai = () => {
      const con = [...(bangDo.current?.children ?? [])] as HTMLElement[];
      const r = con.map((c) => c.getBoundingClientRect().width + 4);   // + gap-1
      setDo({ co: el.clientWidth, rong: r.slice(0, -1), them: r.at(-1) ?? 0 });
    };
    doLai();
    const ro = new ResizeObserver(doLai);
    ro.observe(el);
    if (bangDo.current) ro.observe(bangDo.current);
    void document.fonts?.ready.then(doLai);   // phông tải xong → rộng chữ đổi
    return () => ro.disconnect();
  }, []);
  const { hien, them } = doDuoc.rong.length === items.length ? chiaMucThanh(items, doDuoc.rong, doDuoc.co, doDuoc.them) : { hien: items, them: [] };
  return (
    <nav ref={khung} aria-label={t('Điều hướng chính')} className="relative hidden md:flex flex-1 items-center gap-1 min-w-0 self-stretch">
      {hien.map((m) => <NavItem key={m.key} muc={m} active={dangO === m.key} so={so} />)}
      {them.length > 0 && (
        <MenuDong nhan={THEM} muc={mucThem(them, di, so)} lopNut={lopNav(them.some((m) => m.key === dangO))}
          mat={<>{THEM} ▾<SoCho so={soCuaThem(them, so)} /></>} />
      )}
      {/* Bản đo: khung 0 × 0 cắt tràn — không làm thanh "cuộn ngang"; con giữ rộng thật (`w-max`). */}
      <div aria-hidden {...{ inert: '' }} className="pointer-events-none invisible absolute left-0 top-0 h-0 w-0 overflow-hidden">
        <div ref={bangDo} className="flex w-max">
          {items.map((m) => <NavItem key={m.key} muc={m} active={false} so={so} bang />)}
          <span className={lopNav(false)}>{THEM} ▾<SoCho so={soCuaThem(items, so)} /></span>
        </div>
      </div>
    </nav>
  );
}

/** Biểu tượng nét mảnh 20 px của thanh dưới — đường vẽ chép từ mockup 23 màn C (`#i-home` … `#i-work`). */
const BIEU_TUONG: Record<KhuVuc, ReactNode> = {
  'tong-quan': <path d="M3.5 9.5 10 4l6.5 5.5M5 8.5V16h3.5v-4h3v4H15V8.5" />,
  'hoc-vien': <><circle cx="7.5" cy="7" r="2.6" /><path d="M2.8 16c.6-2.7 2.4-4.1 4.7-4.1s4.1 1.4 4.7 4.1" /><circle cx="14" cy="7.6" r="2" /><path d="M13.6 11.9c1.8 0 3.1 1.2 3.6 3.4" /></>,
  test: <><rect x="4.5" y="3.8" width="11" height="13" rx="1.6" /><path d="M8 3.8V3h4v.8M7.5 9h5M7.5 12.2h5" /></>,
  'cong-viec': <path d="m3.8 6.2 1.5 1.5L8 5M3.8 12.2l1.5 1.5L8 11M10.8 6.5h5.4M10.8 12.5h5.4" />,
  'phan-tich': <path d="M3.5 16.5h13M6 14v-4M10 14V6M14 14V8.5" />,
};

/* Chữ 12 px (KHUNG-LOI, 04 "Thanh dưới 375"; trước 11,5). */
const lopDay = (active: boolean) => `relative flex min-w-0 flex-1 flex-col items-center justify-center gap-[3px] text-xs no-underline ${
  active ? 'text-[color:var(--accent-strong)] font-semibold' : 'text-slate-400'
}`;

function NutDay({ muc, active, so }: { muc: KhuVucMuc; active: boolean; so: SoBadge }) {
  const di = useDiMenu();
  return (
    <Link to={muc.to} onClick={(e) => di(muc.to, e)} aria-current={active ? 'page' : undefined} title={muc.label} data-hd={`nav-${muc.key}`}
      className={`min-h-[56px] ${lopDay(active)}`}>
      {active && <span aria-hidden className="absolute top-0 left-1/2 h-[3px] w-8 -translate-x-1/2 rounded-b bg-[color:var(--accent)]" />}
      <svg aria-hidden width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        {BIEU_TUONG[muc.key]}
      </svg>
      <span className="max-w-full truncate">{muc.labelNgan}</span>
      {muc.key === 'cong-viec' && <SoCho so={so} className="absolute top-[5px] left-[calc(50%+5px)] ml-0" />}
    </Link>
  );
}

/**
 * AU-GON A3-07 (V11): đường lạ / vai không có quyền → MỘT màn nói rõ + "Về trang đầu ›" (trước: về trang đầu im lặng, người theo link cũ không biết vì sao).
 * `cau` = câu chặn (`cauChanTrang`, N269 ⑬); không truyền = đường không có trang nào. Cùng dáng dải trung tính của `ErrorState` 403 / 404.
 */
function KhongCoTrang({ cau }: { cau?: string }) {
  useTenTrang(null, null, cau ? t('Không có quyền') : t('Không thấy'));   // PR-24 K1-24: tiêu đề tab của trang chặn
  return (
    <div role="alert" className="surface-2 mx-auto flex max-w-3xl flex-wrap items-start gap-2.5 rounded-lg border px-3.5 py-3 text-sm text-slate-100" style={{ borderColor: 'var(--line-strong)' }}>
      <div className="min-w-0 flex-1 basis-48 break-words leading-5">
        <h1 className="m-0 mr-1.5 inline text-sm font-semibold">{cau ? t('Không có quyền') : t('Không thấy')}</h1>
        <span>{cau ?? t('Địa chỉ này không có trang nào.')}</span>
      </div>
      <Link to="/" replace className="btn btn-sm ml-auto shrink-0 max-sm:min-h-[44px] max-sm:basis-full max-sm:justify-center">{t('Về trang đầu ›')}</Link>
    </div>
  );
}

export default function App() {
  const { session, loading, reload, doiGocNhin } = useSession();
  const toast = useToast();
  const location = useLocation();   // trang nền khi phiếu Test đang mở (`NenPhieu`)
  const that = useViTriThat(), phieu = docPhieu(that);
  const di = useDiMenu();
  /* W1: đổi trang (rời trang nhập điểm…) → xả mọi vô hiệu đang gộp, badge / Công việc đúng ngay khi nhìn. */
  useEffect(() => { xaGop(); }, [location.pathname]);
  useEffect(() => { sangTrang(); }, [location.pathname]);   // Đợt 81b
  /*
   * GIAM-COMPUTE (log Netlify 09/11: `/my-work` tốn compute gấp 5 đường kế tiếp): badge từng tải lại `/my-work` sau MỌI lần ghi (mỗi ô điểm ~1,8 s
   * máy chủ) dù đang ở lưới điểm. Chủ SP duyệt 11/11 (#1320): vô hiệu chỉ đánh dấu cũ; tải lại khi đổi trang (SAU `xaGop` ở trên — vô hiệu đang gộp đã tới)
   * hoặc khi bản đang hiện đã ≥ 60 s và tab đang hiện (`henTaiLaiKhiCu`). Trang Công việc / Tổng quan đang mở tự tải lại như cũ và badge nhận luôn bản đó (`chiNghe`).
   */
  const [lanViec, setLanViec] = useState(0);
  /* AUDIT-1611 BADGE-NHE (PTA 17/11): + tải lại khi đổi trang / quay lại tab sau ≥ 5 phút (`MOI_MY_WORK_MS`, cùng hạn bản dùng lại của `/my-work`). */
  const [henViec] = useState(() => henTaiLaiKhiCu(() => setLanViec((n) => n + 1), 60_000, MOI_MY_WORK_MS));
  /* Vô hiệu TOÀN BỘ (đổi tài khoản / góc nhìn) → tải lại ngay: không giữ số của người trước dù vẫn đứng cùng trang. */
  /* TOC-PUT #1a (chủ SP 30/11, giảm compute): trang đang gắn đường của badge (Công việc — kể cả "Tất cả" kèm "Của tôi") tự tải lại / hoãn tới khi đóng panel (T8)
     → badge không tải riêng (trước: lưu một ô kéo thêm một GET `/my-work`); bản của trang tới thì badge nhận (`chiNghe`), rời trang thì tải nếu còn cũ. */
  const duongViecRef = useRef<string | null>(null);
  useEffect(() => onInvalidate((p) => {
    if (p === null) henViec.ngay();
    else if ('/my-work'.startsWith(p)) { if (duongViecRef.current && dangGanDuong(duongViecRef.current)) henViec.cuKhiRoi(); else henViec.cu(); }
  }), [henViec]);
  const [taiViecNgay] = useState(() => () => { invalidate('/my-work'); henViec.ngay(); });   // Đợt 80a câu 4
  useEffect(() => datKhiGhiTre(taiViecNgay), [taiViecNgay]);   // Đợt 81b
  useEffect(() => () => henViec.huy(), [henViec]);
  useEffect(() => { henViec.doiTrang(); }, [location.pathname, henViec]);
  useGhiNguon();   // PR-OV5b: nguồn của nút "‹ Quay lại" ở mọi hồ sơ
  useTieuDeTab(!!session?.authenticated);   // OV-11i (P1-3): tiêu đề tab theo màn
  useBanPhim();   // T21 · U03 (chủ SP 13/11): điện thoại + bàn phím mở → ẩn thanh tab dưới, panel / chân lưu lên trên bàn phím — mọi trang
  /* HOTFIX-3: đã có dữ liệu mà tải lại nền lỗi → giữ bảng, báo nhỏ (một toast cho mọi khối). */
  useEffect(() => onLoiTaiLai(() => toast.push('error', t('Chưa tải lại được'), {
    key: 'tai-lai-loi', ms: 10_000, hanhDong: { nhan: t('Thử lại'), onBam: thuLaiNen },
  })), [toast]);
  /* OV-14a (F09) + LUU-HET-PHIEN: tải / ghi gặp 401 → hỏi lại phiên MỘT lần (nhiều khối cùng 401 không gọi chồng); hết thật thì GIỮ trang + chữ đang gõ,
     hiện hộp đăng nhập lại (`session.hetPhien`). Đã biết hết phiên → 401 sau chỉ mở lại hộp (người dùng lỡ đóng), không hỏi máy chủ nữa. */
  const dangHoiPhien = useRef(false);
  const [anHopPhien, setAnHopPhien] = useState(false);
  const hetPhienRef = useRef(false);
  hetPhienRef.current = !!session?.hetPhien;
  useEffect(() => onHetPhien(() => {
    setAnHopPhien(false);
    if (dangHoiPhien.current || hetPhienRef.current) return;
    dangHoiPhien.current = true;
    void reload().finally(() => { dangHoiPhien.current = false; });
  }), [reload]);
  /* PR-PH / HK2: bấm "Thử lại" ở dải Mất kết nối → nút khoá, chữ "Đang thử…" tới khi tải xong. */
  const [dangThu, setDangThu] = useState(false);
  const thuLai = async () => { setDangThu(true); try { await reload(); } finally { setDangThu(false); } };
  /* UI-CON-LAI k6: trình duyệt báo mất mạng → cùng dải "Mất kết nối" (không đợi tới lần tải sau mới biết); có mạng lại thì tự hỏi lại phiên. */
  const [matMang, setMatMang] = useState(() => typeof navigator !== 'undefined' && navigator.onLine === false);
  useEffect(() => {
    const tat = () => setMatMang(true);
    const bat = () => { setMatMang(false); void reload(); };
    window.addEventListener('offline', tat);
    window.addEventListener('online', bat);
    return () => { window.removeEventListener('offline', tat); window.removeEventListener('online', bat); };
  }, [reload]);
  /* k7: in / chiếu luôn nền sáng (kể cả đang tối) + dòng đầu trang in "PISA · tên trang · in lúc · người in"; in xong trả giao diện cũ. */
  const [inLuc, setInLuc] = useState<string | null>(null);
  useEffect(() => {
    let cu: string | undefined;
    const truoc = () => {
      cu = document.documentElement.dataset.theme;
      document.documentElement.dataset.theme = 'light';
      /* Trình duyệt chụp trang ngay sau `beforeprint` — vẽ dòng đầu trang in đồng bộ. */
      flushSync(() => setInLuc(fmtDateGioVn(new Date().toISOString())));
    };
    const sau = () => { if (cu === undefined) delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = cu; };
    window.addEventListener('beforeprint', truoc);
    window.addEventListener('afterprint', sau);
    return () => { window.removeEventListener('beforeprint', truoc); window.removeEventListener('afterprint', sau); };
  }, []);
  /*
   * Chỉ người duyệt được (Q10). PR-TD2-c (chủ sản phẩm 07/10): đổi trang chỉ hỏi lại khi lần trước đã quá MOI_MY_WORK_MS — huy hiệu trễ tối đa 5 phút
   * khi NGƯỜI KHÁC gửi yêu cầu (TD-CHAM 17/11: cùng nhịp badge `/my-work` của BADGE-NHE, trước 60 s — log 24 h 104 lần); việc của chính mình gọi
   * `invalidate('/yeu-cau')` nên cập nhật ngay. Không hỏi lặp theo giờ.
   */
  const [lanDem, setLanDem] = useState(() => Date.now());
  useEffect(() => { if (Date.now() - lanDem > MOI_MY_WORK_MS) setLanDem(Date.now()); }, [location.pathname]); // eslint-disable-line react-hooks/exhaustive-deps
  const dem = useApi<DemYeuCau>(session?.authenticated && session.nav?.workApprove ? '/yeu-cau/dem?cuaToi=1' : null, [lanDem]).data;   // N210: "Chờ bạn duyệt" = chi nhánh mình là Head
  /*
   * Q16: giáo viên đọc MỘT lần — tải lại khi đổi trang sau một lần vô hiệu `/my-work` (`lanViec`, GIAM-COMPUTE ở trên). D14: chính `/my-work` (Tổng quan,
   * Công việc cũng đọc — `useApi` gộp GET đang bay, máy chủ tính `myWork` một lần; badge nhận bản của trang qua `chiNghe`).
   */
  const duongViec = useDuongViecCuaToi();   // DEM-VIEC: cùng đường Công việc "Của tôi" mặc định (chi nhánh mặc định với QL · Quản trị · Admin · TVV)
  duongViecRef.current = duongViec;
  /*
   * TQ-QT-NHE A2 (PTA 24/11): ở trang Tổng quan (`/`) của Head / Quản trị / Admin, GET Tổng quan đi TRƯỚC (layout effect chạy trước effect của badge dưới) và kèm
   * "Của tôi" của badge khi bản badge đã cũ — badge / chuông nhận phần kèm như lời gọi đang bay, khỏi GET `/my-work` riêng (QT toàn hệ thống −41 câu / lần mở).
   * URL cùng hàm với trang (`duongTongQuanV5`: `cn` trên URL hoặc chi nhánh mặc định, khung đã nhớ) — lệch thì chỉ thêm một GET như cũ, không dùng nhầm bản.
   * Trang khác: không đổi. Đổi vai / tài khoản: `invalidate(null)` xoá mọi bản, `duongViec` theo vai mới.
   */
  const cnTq = useChiNhanhMacDinh();
  /* CP-MO-APP: phụ thuộc CHUỖI URL (`gocTq`), không phải đối tượng `session` — tải lại phiên (Hướng dẫn, online…) không kéo thêm một lần tải Tổng quan. */
  const cnUrl = new URLSearchParams(location.search).get('cn');
  const gocTq = duongTongQuanV5(vaiTongQuan(session), cnUrl ? Number(cnUrl) : cnTq, khungDaNho('tong-quan') === 'thuong' ? 'thuong' : 'ft');
  useLayoutEffect(() => {
    if (location.pathname !== '/' || !duongViec) return;
    if (gocTq?.includes('kemViec=1')) taiTruocKem(gocTq, duongViec);
  }, [location.pathname, gocTq, duongViec]);
  const viecGv = useApi<{ summary: SoViecCuaToi; tinMoi?: TinMoi } & ViecChuong>(duongViec, [lanViec], { chiNghe: true }).data;
  /* Bản mới đã về (của badge hay của trang) → hết cũ, bỏ hẹn 60 s, mốc 60 s tính lại từ đây. */
  useEffect(() => { henViec.coBan(); }, [viecGv, henViec]);
  /* K2-14 (PR-20a): việc vừa làm trong panel trừ ngay tại máy (cùng `demDongViec` như máy chủ `demSo`) — badge · Nhắc việc · ô Việc của tôi một số, không GET lại. */
  const sauLam = useViecSauLam(viecGv as { summary: SoViecCuaToi; dong?: WorkItem[] } | undefined, taiViecNgay);
  useNhacGioHan(sauLam.dong, session);   // Đợt 23 (N397): việc của mình còn 1 giờ → tin "Sắp tới giờ hạn"
  const gv = viecGv ? { n: sauLam.summary?.canLamNgay ?? 0, quaHan: sauLam.summary?.viecQuaHan ?? 0 } : null;
  const so: SoBadge = gv?.n ? { n: gv.n, quaHan: gv.quaHan > 0, sr: t('{n} việc cần làm ngay', { n: gv.n }) + (gv.quaHan ? t(', {n} quá hạn', { n: gv.quaHan }) : '') } : null;

  const daDangNhap = !!session?.authenticated;
  const navNap = session?.nav ?? NAV_RONG;
  /* Đợt 40c-1: GV mở app ở `/` → Danh sách Học Viên; tải mảnh trang song song với mảnh Tổng quan (trang chuyển hướng). */
  useEffect(() => { if (navNap.trangDauDs && window.location.pathname === '/') import('./modules/students/StudentsPage.tsx').catch(() => {}); }, [navNap.trangDauDs]);
  const [mangYen, setMangYen] = useState(false);
  useEffect(() => {
    if (!daDangNhap) return;
    return khiMangYen(() => { NAP_SAN.forEach(([nap, duoc]) => { if (!duoc || duoc(navNap)) nap().catch(() => {}); }); napHopSan(); setMangYen(true); });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- chỉ 4 cờ quyết định trang được nạp
  }, [daDangNhap, navNap.analysis, navNap.test, navNap.work, navNap.admin, navNap.bangQuyDoi]);

  if (loading) return <div className="p-8 max-w-4xl mx-auto"><Skeleton rows={8} /></div>;
  if (!session?.authenticated) return <Suspense fallback={<div className="p-8 max-w-4xl mx-auto"><Skeleton rows={8} /></div>}><WelcomePage /></Suspense>;

  /* Đường dẫn cũ (link đã lưu, thông báo, link máy chủ sinh ra) → chỗ mới. Một bảng luật: shared/domain/dieuHuong.ts. */
  const moi = duongMoi(location.pathname, location.search);
  if (moi) return <Navigate to={moi} replace />;

  const nav = session.nav ?? NAV_RONG;
  const items = khuVucHienThi(nav, dem?.cho ?? 0);
  const dangO = khuVucCuaDuong(location.pathname);
  const duoi = chiaThanhDuoi(items);
  /* PR-TB3: có nút Nhắc việc → đáy vùng cuộn chừa mép nút + cao nút + 16 (88 px; < 768 tính từ mép thanh dưới 57 px) để dòng cuối không bị nút che. */
  const coNhacViec = !!nav.work && !!viecGv?.dong;
  const banChinh = LA_BAN_CHINH || !!session.banChinh;
  const gocNhin = session.gocNhin;

  return (
    /* XM 3 (rà 11/11): số Việc của tôi của badge — ô Tổng quan đọc chung (`useSoViecCuaToi`), không GET thêm. */
    <ViecCuaToiCtx.Provider value={sauLam.summary}><DemYeuCauCtx.Provider value={dem ?? null}>
    <div className="h-full flex flex-col">
      <a href="#noi-dung" onClick={(e) => { e.preventDefault(); document.getElementById('noi-dung')?.focus(); }}
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[110] btn btn-sm">{t('Bỏ qua tới nội dung')}</a>
      {!banChinh && <div className="contents print:hidden"><Suspense fallback={null}><DemoBar /></Suspense></div>}
      {/* CHAN-ROI-NHAP-2: bộ chặn rời trang DUY NHẤT (router chỉ giữ một) — trang / panel còn nháp ghi nguồn vào kho, hộp hỏi vẽ ở đây. */}
      <ChanRoiNhapGoc />
      {session.hetPhien && !anHopPhien && <Suspense fallback={null}><HopDangNhapLai onClose={() => setAnHopPhien(true)} /></Suspense>}
      {/* PR-PH: mất kết nối khi tải lại phiên KHÔNG phải đăng xuất — giữ nguyên màn, chỉ báo và cho thử lại. */}
      {(session.loiKetNoi || matMang) && (
        <div role="status" className="shrink-0 flex flex-wrap items-center gap-x-3 gap-y-1 border-b px-3 sm:px-4 py-2 text-xs"
          style={{ borderColor: 'rgb(var(--soon-line-rgb))', background: 'rgb(var(--soon-bg-rgb))', color: 'rgb(var(--soon-rgb))' }}>
          <span>{matMang ? t('⚠ Mất mạng — chữ chưa lưu vẫn giữ.') : t('Mất kết nối máy chủ — số trên màn có thể cũ.')}</span>
          <button type="button" className="btn btn-sm" disabled={dangThu} onClick={() => { void thuLai(); }}>{dangThu ? t('Đang thử…') : t('Thử lại')}</button>
        </div>
      )}
      {/* NEN-V5: thanh xanh màu logo (`.thanh-xanh`, token đổi tại chỗ); điện thoại cao 52 px. NEN-SUA (chủ SP 22/10): chữ "PISA" hồng đậm như mockup + "TRACKING" mảnh, nhỏ, giãn chữ,
          không ảnh logo trung tâm. TRACKING trắng cả khi sáng vì thanh sáng vẫn nền xanh (chữ đen chỉ 2,1 : 1). */}
      <header className="relative thanh-xanh shrink-0 print:hidden">
        <div className="flex items-center gap-3 px-3 sm:px-5 h-14 max-sm:h-[52px] max-sm:gap-0.5 max-sm:pl-4 max-sm:pr-1.5 min-w-0">
          <Link to="/" className="mr-3 flex shrink-0 items-center gap-2 no-underline max-sm:mr-1" aria-label={`PISA — ${items[0]?.label ?? t('Trang đầu')}`}>
            <span title="PISA Tracking" className="flex items-baseline gap-1.5 whitespace-nowrap leading-none">
              <span className="text-[20px] font-extrabold tracking-[.02em] text-[color:var(--hong)]">PISA</span>
              <span className="text-[14px] font-light tracking-[.14em] text-[color:var(--dieu-huong-chu-mo)]">TRACKING</span>
            </span>
            {!banChinh && <span className="hidden text-xs text-[color:var(--dieu-huong-chu)] lg:inline">{t('Bản demo nội bộ')}</span>}
          </Link>
          <ThanhTren items={items} dangO={dangO} so={so} />
          <div className="flex-1 min-w-0 md:hidden" />
          {/* N235: số chuông = tin mới từ lần mở chuông (`tinMoi.moi` của bản `/my-work` App đã tải — 0 request thêm). */}
          <Header viec={viecGv} soMoi={viecGv?.tinMoi?.moi} />
        </div>
      </header>
      {/* PR-OV2a (mockup overhaul-3 §2): đang ở một góc nhìn → dải mỏng luôn nói vai + phạm vi, có lối về vai gốc. */}
      {gocNhin?.dangChon && (() => {
        const vai = gocNhin.coThe.find((v) => v.role === gocNhin.dangChon);
        const goc = gocNhin.coThe.find((v) => v.role === gocNhin.vaiGoc);
        return (
          <div role="status" className="shrink-0 flex flex-wrap items-center gap-x-2.5 gap-y-1 border-b px-4 sm:px-5 py-1.5 text-[13px] text-slate-300 min-w-0"
            style={{ borderColor: 'rgb(var(--muted-line-rgb))', background: 'rgb(var(--muted-bg-rgb))' }}>
            <b className="shrink-0 font-semibold" style={{ color: 'rgb(var(--muted-rgb))' }}>{t('Góc nhìn: {vai}', { vai: vai?.nhan ?? gocNhin.dangChon })}</b>
            {/* Vai GV: phạm vi là danh sách phân công dài → chỉ hiện số, danh sách ở title. Vai khác: tên chi nhánh (ngắn). */}
            {vai?.phamVi && (
              <span className="min-w-0" title={vai.phamVi}>
                · {vai.soPhanCong ? t('{n} phân công', { n: vai.soPhanCong }) : vai.phamVi}
              </span>
            )}
            <span className="flex-1" />
            <button type="button" className="shrink-0 min-h-[32px] max-sm:min-h-[44px] border-0 bg-transparent p-0 text-[13px] cursor-pointer text-[color:var(--accent)] tai-cho"
              onClick={() => { doiGocNhin(null).catch((e) => toast.push('error', e instanceof Error ? e.message : t('Không đổi được góc nhìn.'))); }}>{t('Về {vai}', { vai: goc?.nhan ?? t('vai gốc') })}</button>
          </div>
        );
      })()}

      <main id="noi-dung" tabIndex={-1} className="relative flex-1 overflow-y-auto p-4 md:p-5 pb-20 md:pb-5 max-md:scroll-pb-20 outline-none print:overflow-visible print:p-0" data-nv={coNhacViec ? '' : undefined} key={location.pathname.split('/')[1]}>
        {inLuc && <p className="m-0 mb-2 hidden text-[12px] print:block">PISA · {tieuDeKhongSo().replace(/ · PISA Tracking$/, '')} · {t('in {luc}', { luc: inLuc })} · {session.user?.fullName}</p>}
        <BatLoiTrang duong={location.pathname}>
        <Suspense fallback={<div className="p-8 max-w-4xl mx-auto"><Skeleton rows={8} /></div>}>
        <DuoiPhieu.Provider value={!!phieu}><Routes>
          <Route path="/" element={<OverviewPage />} />
          {/* N472: trang Tutor đã bỏ — link cũ về trang đầu của vai. */}
          <Route path="/tutor/*" element={<Navigate to="/" replace />} />
          <Route path="/phan-tich" element={nav.analysis ? <PhanTichPage /> : <KhongCoTrang cau={cauChanTrang(VAI_MO_TRANG.phanTich)} />} />
          <Route path="/hoc-vien" element={<StudentsPage />} />
          <Route path="/hoc-vien/lop/:classId" element={<ClassOverviewPage />} />
          <Route path="/hoc-vien/luu-tru" element={<LuuTruPage />} />
          <Route path="/hoc-vien/:id" element={<StudentDetailPage />} />
          {/* Trang riêng của một Case — máy chủ sinh link này trong thông báo và Việc cần làm, nên phải giữ. */}
          <Route path="/hoc-thuat/case/:id" element={<CaseRoutePage />} />
          <Route path="/test/:tab?" element={nav.test ? <TestPage /> : <KhongCoTrang cau={cauChanTrang(VAI_MO_TRANG.test)} />} />
          {/* Một trang lưới cho cả hai loại lớp — máy chủ trả `mode`, trang chọn lưới đúng (đặc tả §3.5, §6). */}
          {/* OV-11i (TE-12): TVV / CX (không `nav.test`) mở thẳng lưới nhập điểm → Tổng quan, như `/test`. */}
          {/* UI-LICH-TUAN: lưới cũ thành chuyển hướng về Lịch tuần / panel Nhập điểm lớp (`duongNhapDiemCu`). */}
          <Route path="/nhap-diem/:classId" element={nav.test ? <ChuyenNhapDiemCu /> : <KhongCoTrang cau={cauChanTrang(VAI_MO_TRANG.test)} />} />
          <Route path="/bang-diem-thuong/:classId" element={nav.test ? <ChuyenNhapDiemCu /> : <KhongCoTrang cau={cauChanTrang(VAI_MO_TRANG.test)} />} />
          <Route path="/mock-test/:id" element={<MockDetailPage />} />
          <Route path="/luot-test/:id" element={<LuotThuongPage />} />
          <Route path="/cong-viec/:tab?" element={nav.work ? <CongViecPage /> : <KhongCoTrang cau={cauChanTrang(VAI_MO_TRANG.congViec)} />} />
          {/*
            MÀN QUẢN TRỊ CHỈ GẮN VÀO KHI NGƯỜI XEM CÓ QUYỀN. Máy chủ vẫn chặn API; không có quyền thì đưa thẳng về
            Tổng quan thay vì để trang tải rồi báo 403.
          */}
          <Route path="/quan-tri" element={nav.admin || nav.bangQuyDoi ? <AdminPage /> : <KhongCoTrang cau={cauChanTrang(VAI_MO_TRANG.quanTri)} />} />
          <Route path="/ho-so-ca-nhan" element={<ProfilePage />} />
          <Route path="/giao-vien/:id" element={<HoSoGiaoVienPage />} />
          <Route path="/huong-dan" element={<HuongDanPage />} />
          {ThanhPhanDemo && (
            <Route path="/dev/thanh-phan"
              element={<Suspense fallback={<Skeleton rows={6} />}><ThanhPhanDemo /></Suspense>} />
          )}
          <Route path="*" element={<KhongCoTrang />} />
        </Routes></DuoiPhieu.Provider>
        </Suspense>
        </BatLoiTrang>
      </main>

      {/* Điện thoại: thanh dưới 4 nút (G-11). z-30 — dưới menu tài khoản/thông báo ở đầu trang (z-40), Drawer/Modal (z-50),
          menu ⋯ của dòng (z-[60]) và Toast (z-[100]). */}
      <KhoanhPhanTu />
      {coNhacViec && mangYen && <Suspense fallback={null}><NhacViec dong={sauLam.dong as WorkItem[] | undefined} tinMoi={viecGv?.tinMoi} dem={dem} /></Suspense>}
      <ChoVuaSinh />
      {/* N603: phiếu Test trên trang đang đứng. */}
      {phieu && <BatLoiTrang duong={that.pathname}><TrenNen><PhieuTaiCho /></TrenNen></BatLoiTrang>}
      {/* KHUNG-LOI (A1-05): ≤ 5 nút — nhiều hơn → 4 + "Thêm". */}
      {duoi.hien.length > 0 && (
        <nav data-thanh-duoi aria-label={t('Điều hướng chính')} className="md:hidden fixed bottom-0 inset-x-0 z-30 flex border-t bg-[color:var(--surface)] print:hidden"
          style={{ borderColor: 'var(--line)', paddingBottom: 'env(safe-area-inset-bottom)' }}>
          {duoi.hien.map((m) => <NutDay key={m.key} muc={m} active={dangO === m.key} so={so} />)}
          {duoi.them.length > 0 && (
            <MenuDong nhan={THEM} muc={mucThem(duoi.them, di, so)}
              lopNut={`min-h-[56px] ${lopDay(duoi.them.some((m) => m.key === dangO))} border-0 bg-transparent cursor-pointer`}
              mat={<>
                <svg aria-hidden width="20" height="20" viewBox="0 0 20 20" fill="currentColor"><circle cx="4.5" cy="10" r="1.5" /><circle cx="10" cy="10" r="1.5" /><circle cx="15.5" cy="10" r="1.5" /></svg>
                <span className="max-w-full truncate">{THEM}</span>
                <SoCho so={soCuaThem(duoi.them, so)} className="absolute top-[5px] left-[calc(50%+5px)] ml-0" />
              </>} />
          )}
        </nav>
      )}
    </div>
    </DemYeuCauCtx.Provider></ViecCuaToiCtx.Provider>
  );
}
