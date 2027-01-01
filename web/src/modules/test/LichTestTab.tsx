import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { createPortal } from 'react-dom';
import { nhoBanXem, useApi, useGopTaiLai } from '../../lib/useApi.ts';
import { useSession } from '../../lib/session.tsx';
import { useTenTrang } from '../../lib/quayLai.ts';
import { Empty, ErrorState, Skeleton } from '../../ui/ui.tsx';
import { ConfirmDialog } from '../../ui/Drawer.tsx';
import { BranchFilter, OChiNhanh, WeekPicker, useChiNhanhMacDinh } from '../../ui/Filters.tsx';
import { IconGap, IconNguoi } from '../../ui/BieuTuong.tsx';
import { useDienThoai, useManHinh } from '../../ui/TheDong.tsx';
import { CongTacKhung, phamViCoHaiKhung } from '../../ui/CongTacKhung.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { useManHinhHep } from '../cham/LuoiChamLop.tsx';
import { ChiOTrongContext, useGiuHang } from '../cham/DongThi.tsx';
import { useChanRoiNhap } from '../../ui/chanRoiNhap.tsx';
import { CHAM_CHEO, DUONG_TAB_TEST, addDaysIso, chuOChuaLuu, mondayOfDate, conTrongLichTest, gopNoTheoLop, khungLichTestMacDinh, namHetTrongQuaHan, tenMucTuanTruoc, tuanLich } from '@shared/domain/index.ts';
import { khoaHang, type DongMo, type DongNoLop, type LichTest, type LopLichTest } from './lichTest/kieu.ts';
import { KhoiNo } from './lichTest/KhoiNo.tsx';
import { KhoiThieuDiem, type ThieuDiem } from './lichTest/KhoiThieuDiem.tsx';
import { HangLop } from './lichTest/HangLop.tsx';
import { NhomDau } from './lichTest/NhomDau.tsx';
import { TvvLocContext } from './lichTest/LuoiNhung.tsx';
import { dangMo, docMo, ghiMo } from './lichTest/moLop.ts';
import { NganXuatTest } from './NganXuatTest.tsx';
import { t } from '@shared/i18n/index.ts';
import { BadgeMo } from '../../ui/Nhan.tsx';

type Loai = 'ft' | 'thuong';
/* PR-MT0: MT0 chấm band nhưng ở lớp thường → khung Lớp thường (cùng luật `khungDong` máy chủ). */
const loaiCua = (l: { mode: LopLichTest['mode']; kind?: string | null }): Loai => (l.mode === 'ielts_band' && l.kind !== 'mt0' ? 'ft' : 'thuong');

/**
 * TEST › LỊCH TUẦN (UI-LICH-TUAN, `thiet-ke/v5/dieu-chinh-cuoi.html` khu a; C13 một tuần + ‹ ›; gốc PR-UX1 / PR-LT3) — MỘT thẻ:
 *
 *   thanh tuần   ‹ W3 SEP 14/09 – 20/09 › · chip Tất cả · Fast Track · n · Lớp thường · n · (Lớp tôi dạy | Tất cả · chi nhánh) · Lịch thi thật › (G1-08: Xuất Excel… ở hàng tiêu đề)
 *   dải số       n/m bài đã chấm · n bài quá hạn (B8) — tuần đang xem (quá hạn theo hôm nay); bấm mở đúng tập
 *   ▸ Quá hạn chấm   theo hôm nay, không đổi khi đổi tuần; thu sẵn; mở dòng → lưới tại chỗ chỉ các em còn nợ
 *   ▸ Test tuần này  hàng lớp gọn một dòng (lớp · HV theo lượt · kỹ năng · tiến độ · hạn dd/mm · trạng thái; mã lớp = link hồ sơ lớp); mở lớp → bảng
 *                    từng HV làm Test trong tuần (MT của em · L R W1 W2 W S · kỳ vọng · Overall · kết quả), sửa điểm tại chỗ theo quyền,
 *                    S Ex là dòng phụ của em (10 mục 6)
 *
 * Bỏ "ba khối" cũ (khối 2 "Test chấm tuần này" = tuần trước: xem bằng ‹). Mọi trạng thái trên đường dẫn (replace): `periodId`, `branchId`,
 * `phamVi`, `loai`, `classId`, `kn` — F5 và Back giữ đúng chỗ. Máy chủ trả đủ trong MỘT lời gọi.
 */
export function LichTestTab() {
  const { session, branchCount } = useSession();
  const nguoiId = session?.user?.id ?? null;
  const { homNay } = useNgayNghiepVu();
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const hep = useManHinhHep();
  /* GD-11a (⑦ A6): < 1024 px hàng lớp thành thẻ (cùng ngưỡng hàng Quá hạn). */
  const gon = useManHinh('(max-width: 1023px)') || hep;
  /* Điện thoại (UX-D8, mockup 13 mục 4): hàng lọc gọn — tuần + công tắc khung ở trên, phần còn lại gom vào nút "Lọc". */
  const dienThoai = useDienThoai();
  const [moLoc, setMoLoc] = useState(false);
  const nutLoc = useRef<HTMLButtonElement>(null);
  /* Esc đóng khối Lọc và trả focus về nút — nghe ở tài liệu vì đổi chi nhánh làm trang tải lại, ô đang focus mất. Có hộp thoại mở thì nhường Esc. */
  useEffect(() => {
    if (!moLoc) return undefined;
    const phim = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || document.querySelector('[aria-modal="true"]')) return;
      setMoLoc(false); nutLoc.current?.focus();
    };
    document.addEventListener('keydown', phim);
    return () => document.removeEventListener('keydown', phim);
  }, [moLoc]);
  const [params, setParams] = useSearchParams();
  const so = (k: string) => (params.get(k) ? Number(params.get(k)) : null);
  /* 40a-1 (N478): vào không ghi tuần thì máy chủ chọn tuần. Lưu ô đầu tiên → ghim tuần đang xem lên đường dẫn: chấm nốt bài tuần trước thì trang không tự nhảy sang tuần này
     giữa lúc gõ. Còn ô lưu hỏng thì ghim tạm ở đây (đổi đường dẫn sẽ hỏi bỏ nháp). */
  const [ghim, setGhim] = useState<number | null>(null);
  const periodParam = so('periodId') ?? ghim;
  const macDinh = useChiNhanhMacDinh();
  /* VAI-1 (N77): BPXL xem lịch mọi chi nhánh — ô Chi nhánh luôn hiện, mặc định chi nhánh gán, "Tất cả" = `cn=all` (như Kế hoạch Test). */
  const bpxl = !!session?.nav?.trangDauTest;
  const tatCaCn = bpxl && params.get('cn') === 'all';
  const cnGan = bpxl ? session?.grants?.find((g) => g.role === 'scheduler' && g.branchId !== null)?.branchId ?? null : null;
  const branchId = tatCaCn ? null : so('cn') ?? so('branchId') ?? macDinh ?? cnGan;
  const urlClassId = so('classId');
  const urlKn = params.get('kn');
  const urlPeriodId = so('periodId');
  const phamViParam = params.get('phamVi');
  const loaiParam = params.get('loai') as Loai | null;
  /* Chủ SP 26/11: bộ lọc "Còn trống" — chỉ hàng lớp / em có ô CỦA TUẦN ĐANG XEM chưa có điểm. Trên đường dẫn như `loai` (F5 / Back giữ). */
  const chiTrong = params.get('trong') === '1';
  /* LOC-TVV (chủ SP 28/11): `tvv` = id TVV / `all` (bỏ lọc); không có → máy chủ chọn mặc định (vai TVV: chính mình). Máy chủ lọc mọi khối + lưới. */
  const tvvParam = params.get('tvv');

  const duongLich = (tuan: number | null) => {
    const qs = new URLSearchParams();
    if (tuan) qs.set('periodId', String(tuan));
    if (branchId) qs.set('branchId', String(branchId));
    else if (tatCaCn) qs.set('branchId', 'all');
    if (phamViParam === 'cua-toi' || phamViParam === 'tat-ca') qs.set('phamVi', phamViParam);
    /* 40a-1: `classId` trên đường dẫn = vào bằng lớp đó (`den`): trang vẫn đủ lớp, lớp đó mở sẵn, cuộn tới, sáng một nhịp. */
    if (urlClassId) qs.set('den', String(urlClassId));
    if (tvvParam) qs.set('tvv', tvvParam);
    return `/cham/lich-test?${qs}`;
  };
  const { data, error, reload } = useApi<LichTest>(duongLich(periodParam), [], { giuCu: ghim !== null && periodParam === ghim });

  const datThamSo = (doi: Record<string, string | null>, state?: { ghimTuan: true }) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(doi)) { if (v) next.set(k, v); else next.delete(k); }
    setParams(next, { replace: true, state });
  };
  /* Đổi tuần, chi nhánh, phạm vi: thôi bám lớp trên đường dẫn. */
  const doiLoc = (doi: Record<string, string | null>) => { setGhim(null); datThamSo({ classId: null, kn: null, ...doi }); };

  /* Hàng đang mở: nhớ theo tuần xem (localStorage, khoá `khoaHang`) + hàng bị "ép mở" bởi đường dẫn / dải số. */
  const tuanId = data?.tuan?.id ?? null;
  useTenTrang(null, data?.tuan ? tuanLich(data.tuan.weekStart, homNay) : null);   // PR-OV5b: "‹ Lịch Test · W2 OCT"
  const [nho, setNho] = useState<Record<string, boolean>>({});
  const [epMo, setEpMo] = useState<Set<string>>(new Set());
  const [conTro, setConTro] = useState<Set<string>>(new Set());
  const [moKhoi, setMoKhoi] = useState({ k1: false, k3: true, k2: true, chung: true });
  const [sang, setSang] = useState<string | null>(null);
  const [moXuat, setMoXuat] = useState(false);
  /* G1-08: "Xuất Excel…" ở hàng tiêu đề "Test" (cùng chỗ với Kế hoạch Test) — TestPage chừa chỗ `#test-nut-trang`. */
  const [choNut, setChoNut] = useState<HTMLElement | null>(null);
  useEffect(() => { setChoNut(document.getElementById('test-nut-trang')); }, []);
  /* RA-UI-3: hỏi bỏ ô chưa lưu bằng hộp chung (`ConfirmDialog`), không dùng hộp gốc `window.confirm` của trình duyệt. */
  const [hoiBo, setHoiBo] = useState<{ title: string; body: string; nut: string; tiep: () => void } | null>(null);
  const [dongMo, setDongMo] = useState<DongMo | null>(null);
  /* Số ô lưu hỏng theo hàng lớp / dòng khối 1 (PR-UX1) — badge của hàng nói "n ô chưa lưu" tới khi hết. */
  const [chuaLuu, setChuaLuu] = useState<Record<string, number>>({});
  const baoChuaLuu = useCallback((khoa: string, n: number) => setChuaLuu((x) => {
    if ((x[khoa] ?? 0) === n) return x;
    const moi = { ...x };
    if (n) moi[khoa] = n; else delete moi[khoa];
    return moi;
  }), []);
  /* CHAN-ROI-NHAP-2: ô lưu hỏng còn trên lưới — đổi tuần / chi nhánh / lớp, link, Back, đổi tài khoản hỏi một lần (ô vừa gõ tự lưu, không tính). */
  const soOChuaLuu = Object.values(chuaLuu).reduce((a, b) => a + b, 0);
  useChanRoiNhap(soOChuaLuu > 0, t('Còn {chuOChuaLuu} — rời đi sẽ mất.', { chuOChuaLuu: chuOChuaLuu(soOChuaLuu) }), conTrongLichTest);

  /* Khởi tạo MỘT LẦN cho mỗi (tuần, lớp đang lọc): Quá hạn chấm thu, Test tuần này mở; hàng đã nhớ; rồi lối vào từ đường dẫn (`classId`,
     `kn` — Việc cần làm, badge, chuông, `/nhap-diem/*` cũ): dòng Quá hạn khớp → mở nhóm đó + lưới dòng đó; không thì ép mở hàng lớp của tuần. */
  const daKhoiTao = useRef<string | null>(null);
  useEffect(() => {
    if (!data?.tuan) return;
    const khoa = `${nguoiId ?? 0}|${data.tuan.id}|${urlClassId ?? ''}`;
    if (daKhoiTao.current === khoa) return;
    daKhoiTao.current = khoa;
    setNho(docMo(nguoiId, data.tuan.id));
    /* GD-11a (⑦ A1 / A6 mở, A3 thu — PTA rà #1705): người có phân công thấy sẵn bài quá hạn của mình; Quản lý / Quản trị thu như cũ. */
    const khoi = { k1: data.no.some((d) => !!d.phan && (d.phan.toi?.con ?? 0) > 0), k3: true, k2: true, chung: true };
    const khopKn = (k: string) => !!urlKn && (k === urlKn || (urlKn === 'writing' && k.startsWith('writing')));
    /* LT-GON: khối Quá hạn một hàng một lớp — tự mở theo đường dẫn mở hàng LỚP (đã gộp). */
    const noGop = gopNoTheoLop(data.no, CHAM_CHEO);
    const noCuaLop = urlClassId ? noGop.filter((d) => d.classId === urlClassId) : [];
    const hangCua = (ds: readonly number[]) => [...data.lop, ...(data.chamTuanNay ?? [])].filter((l) => ds.includes(l.classId));
    /* N475: lớp trên đường dẫn không có hàng nào → hàng lớp cũ còn giữ bài của HV lớp đó. */
    const hangLop = urlClassId ? hangCua([urlClassId]) : [];
    const hang3 = hangLop.length || noCuaLop.length ? hangLop : hangCua(data.lopCuCua);
    /* Đường dẫn ghi rõ tuần (Thiếu điểm, Công việc) → mở đúng hàng tuần đó, không nhảy lên khối Quá hạn. */
    /* N602 ②: mọi hàng tuần của lớp đều nằm hết ở Quá hạn chấm → mở lưới ở đó. */
    const tuHang = hang3.every((l) => namHetTrongQuaHan(l, data.no)) ? hang3[0] : undefined;
    const noKn = noCuaLop.find((d) => d.kyNang.some(khopKn));
    const noDau = noKn ?? noGop.find((d) => d.classId === tuHang?.classId)
      ?? (hang3.length && (urlKn || urlPeriodId) ? undefined : noCuaLop.find((d) => d.cuaToi) ?? (hang3.length ? undefined : noCuaLop[0] ?? noGop.find((d) => data.lopCuCua.includes(d.classId))));
    let ep: string[] = [];
    if (noDau) {
      setDongMo({ d: noDau, viTri: noGop.indexOf(noDau), conTro: true, tuHang: noKn ? undefined : tuHang });
      khoi.k1 = true;
    } else {
      setDongMo(null);
      ep = hang3.map(khoaHang);
    }
    setMoKhoi(khoi);
    setEpMo(new Set(ep)); setConTro(new Set(ep));
    setSang(urlClassId ? (noDau ? `no:${noDau.key}` : ep[0] ?? null) : null);
  }, [data, urlClassId, urlKn, urlPeriodId, nguoiId]);
  /* Vừa vào bằng một lớp: cuộn tới hàng đó, sáng một nhịp. */
  useEffect(() => {
    if (!sang) return undefined;
    const ve = requestAnimationFrame(() => {
      const hang = document.querySelector(`[data-lt="${CSS.escape(sang)}"]`), o = document.activeElement;
      if (o && o !== document.body && hang?.contains(o)) o.scrollIntoView({ block: 'center' });   // con trỏ đã nằm trong lưới của hàng
      else hang?.scrollIntoView({ block: 'start', behavior: 'auto' });
    });
    const tat = setTimeout(() => setSang(null), 2600);
    return () => { cancelAnimationFrame(ve); clearTimeout(tat); };
  }, [sang]);

  /* Mockup khu a: chỉ lớp ĐẦU TIÊN còn bài (của người xem — `moSan` máy chủ) tự mở; lớp khác thu, người dùng mở thì nhớ theo tuần.
     R1-LUU-TIEP: lớp tự mở GIỮ mở khi vừa chấm xong (không tự nhảy lớp — hộp báo "Đã xong phần của bạn" + "Lớp tiếp: {mã} ›"). */
  /* N602 ②: một lớp một lưới. Hàng tuần có mọi bài chưa chấm đang nằm ở Quá hạn chấm thì không mở lưới ở đây, bấm là nhảy lên lưới ở đó.
     Quyết một lần cho mỗi hàng, tính lại khi bấm: lưới đang mở không tự đóng hay tự bật giữa lúc nhập. */
  const choCham = useRef({ khoa: '', tren: new Map<string, boolean>() });
  /* Vừa chấm hết mà lưới ở Quá hạn chấm còn giữ trên màn thì vẫn là chỗ của hàng này, tới khi thu. */
  const oQuaHan = (l: LopLichTest) => !chuaLuu[khoaHang(l)] && (namHetTrongQuaHan(l, data?.no ?? []) || (dongMo?.d.classId === l.classId && choCham.current.tren.get(khoaHang(l)) === true));
  const khoaCho = `${tuanId}|${branchId ?? ''}|${data?.phamVi ?? ''}|${tvvParam ?? ''}`;
  if (choCham.current.khoa !== khoaCho) choCham.current = { khoa: khoaCho, tren: new Map() };
  const chamOTren = (l: LopLichTest) => {
    const m = choCham.current.tren, k = khoaHang(l);
    if (!m.has(k)) m.set(k, oQuaHan(l));
    return m.get(k)!;
  };
  /* Đổi hàng Quá hạn chấm đang mở; hàng cũ còn ô chưa lưu thì đóng nó là mất giá trị đã gõ — hỏi trước. */
  const moNo = (d: DongNoLop | null, viTri: number, tuHang?: LopLichTest) => {
    const n = dongMo ? chuaLuu[`no:${dongMo.d.key}`] ?? 0 : 0;
    const doi = () => {
      setDongMo(d ? { d, viTri, conTro: true, tuHang } : null);
      if (tuHang) { setMoKhoi((m) => ({ ...m, k1: true })); setSang(`no:${d!.key}`); }
    };
    if (n > 0) { setHoiBo({ title: t('Đóng lưới này?'), body: t('Lớp {classCode} còn {chuOChuaLuu}. Đóng lưới thì mất các giá trị đó — vẫn đóng?', { classCode: dongMo!.d.classCode, chuOChuaLuu: chuOChuaLuu(n) }), nut: t('Bỏ, đóng lưới'), tiep: doi }); return; }
    doi();
  };
  const nhayLenNo = (l: LopLichTest) => {
    choCham.current.tren.set(khoaHang(l), true);
    if (dongMo?.d.classId === l.classId) {   // lưới của lớp đang mở sẵn: giữ nguyên, chỉ đưa con trỏ về
      setDongMo({ ...dongMo, conTro: true, tuHang: l, lan: (dongMo.lan ?? 0) + 1 });
      setMoKhoi((m) => ({ ...m, k1: true })); setSang(`no:${dongMo.d.key}`);
      return;
    }
    const i = noTab.findIndex((d) => d.classId === l.classId);
    moNo(noTab[i], i, l);
  };
  const dauGiu = useRef<{ tuan: number | null; key: string } | null>(null);
  const moCua = (l: LopLichTest) => {
    if (chamOTren(l)) return false;
    let dau = dauGiu.current?.tuan === tuanId && moiHang.some((x) => khoaHang(x) === dauGiu.current!.key) ? dauGiu.current.key : null;
    if (dau === null && !urlClassId) {   // vào bằng một lớp: chỉ mở lớp đó
      const x = moiHang.find((y) => y.moSan && !chamOTren(y));   // gọi lúc vẽ — `moiHang` (theo khung đang xem) đã có
      dau = x ? khoaHang(x) : null;
      dauGiu.current = dau ? { tuan: tuanId, key: dau } : null;
    }
    return dangMo({ key: khoaHang(l), moSan: khoaHang(l) === dau }, nho, epMo);
  };
  /* "Lớp tiếp: {mã} ›" (hộp nhập điểm hết phần của người xem): thu lớp vừa xong, mở lớp kế, con trỏ vào ô trống đầu. */
  const lopTiep = (cu: LopLichTest, ke: LopLichTest) => {
    const tren = !moCua(ke) && oQuaHan(ke);
    const moi = { ...nho, [khoaHang(cu)]: false, [khoaHang(ke)]: !tren };
    setNho(moi);
    if (tuanId) ghiMo(nguoiId, tuanId, moi);
    if (tren) nhayLenNo(ke);
    else { choCham.current.tren.set(khoaHang(ke), false); setConTro((s) => new Set(s).add(khoaHang(ke))); }
    if (epMo.has(khoaHang(cu))) setEpMo((s) => { const n = new Set(s); n.delete(khoaHang(cu)); return n; });
  };
  const doiMo = (l: LopLichTest) => {
    const k = khoaHang(l);
    const dangMoHang = moCua(l);
    if (!dangMoHang) {
      if (oQuaHan(l)) { nhayLenNo(l); return; }
      choCham.current.tren.set(k, false);
      setConTro((s) => new Set(s).add(k));
    }
    const moi = { ...nho, [k]: !dangMoHang };
    setNho(moi);
    if (tuanId) ghiMo(nguoiId, tuanId, moi);
    if (epMo.has(k)) setEpMo((s) => { const n = new Set(s); n.delete(k); return n; });
  };

  /* Số lớp theo khung = lớp có ở BẤT KỲ khối nào (khung không có gì thì công tắc không mời chọn nó). */
  const tatCaHang = useMemo(() => [...(data?.no ?? []), ...(data?.lop ?? []), ...(data?.coPhanCong ? data.chamTuanNay ?? [] : [])], [data]);
  const dem = useMemo(() => {
    const lop = (k: Loai) => new Set(tatCaHang.filter((x) => loaiCua(x) === k).map((x) => x.classId)).size;
    return { ft: lop('ft'), thuong: lop('thuong') };
  }, [tatCaHang]);
  /* N471: `null` = cả hai khung, mặc định của mọi vai (`khungLichTestMacDinh`). */
  const loai: Loai | null = useMemo(() => {
    if (!data) return null;
    return khungLichTestMacDinh({ param: loaiParam, theoLop: null, dem, phamViHai: phamViCoHaiKhung() });   // vào bằng lớp nào cũng thấy cả hai khung (N471)
  }, [data, dem, loaiParam]);
  const theoKhung = <T extends { mode: LopLichTest['mode']; kind?: string | null }>(ds: T[]) => ds.filter((x) => !loai || loaiCua(x) === loai);
  /* LT-GON (chủ SP 05/11): khối "Quá hạn chấm" MỘT HÀNG MỘT LỚP — gộp mọi đợt / MT / bài của lớp từ dữ liệu đã nạp (không thêm request). */
  const noTab = gopNoTheoLop(theoKhung(data?.no ?? []), CHAM_CHEO);
  const lopKhung = theoKhung(data?.lop ?? []);
  /* "Còn trống": hàng lớp còn bài chưa chấm của tuần (`conBai` máy chủ: chưa điểm, chưa "-"; ô thi tuần khác không nằm trong hàng) — dùng dữ liệu đã tải. */
  const lopTrong = lopKhung.filter((l) => l.conBai > 0);
  const giuLop = useGiuHang(chiTrong && tuanId ? `${tuanId}|${branchId ?? ''}|${data?.phamVi ?? ''}|${tvvParam ?? ''}` : null);
  const lopLoc = chiTrong ? lopKhung.filter((l) => giuLop(khoaHang(l), l.conBai > 0)).sort((a, b) => giuLop.thu(khoaHang(a)) - giuLop.thu(khoaHang(b))) : lopKhung;
  /* 40a-1: GV Speaking — hàng chỉ còn Speaking chưa ai nhận tách thành mục riêng; bài tuần trước của người xem còn phải chấm đứng dưới Tuần này. */
  const chuaNhan = (l: LopLichTest) => !!l.phan?.khac?.chamCheo && l.phan.khac.con > 0 && !(l.phan.toi?.con);
  const cu = theoKhung(data?.laTuanNay && data.coPhanCong ? data.chamTuanNay ?? [] : []);
  const lopTab = lopLoc.filter((l) => !chuaNhan(l)), lopTruoc = cu.filter((l) => l.conBaiCuaToi > 0), lopChung = [...lopLoc, ...cu].filter(chuaNhan);
  const moiHang = [...lopTab, ...lopTruoc, ...lopChung];
  /* Thu một khối là bỏ lưới đang mở trong đó — còn ô chưa lưu thì hỏi trước (Q14). */
  const thuKhoi = (k: keyof typeof moKhoi) => {
    if (!moKhoi[k]) { setMoKhoi((m) => ({ ...m, [k]: true })); return; }
    const khoa = k === 'k1' ? (dongMo ? [`no:${dongMo.d.key}`] : []) : (k === 'k3' ? lopTab : k === 'k2' ? lopTruoc : lopChung).map(khoaHang);
    const n = khoa.reduce((s, x) => s + (chuaLuu[x] ?? 0), 0);
    const thu = () => setMoKhoi((m) => ({ ...m, [k]: false }));
    if (n > 0) { setHoiBo({ title: t('Thu khối này?'), body: t('Còn {chuOChuaLuu}. Thu khối này thì mất các giá trị đó — vẫn thu?', { chuOChuaLuu: chuOChuaLuu(n) }), nut: t('Bỏ, thu khối'), tiep: thu }); return; }
    thu();
  };
  /* MO-TAT-CA (2D, mockup v13 D2): "Mở tất cả lớp" ↔ "Thu gọn tất cả" — các lớp của khung đang xem, nhớ như mở tay (theo tuần); chỉ QL / QT.
     Thu khi còn ô chưa lưu thì hỏi trước như thu khối (Q14). */
  const lopMo = lopTab.filter((l) => !chamOTren(l));
  const moHetLop = lopMo.length > 0 && moKhoi.k3 && lopMo.every(moCua);
  const doiMoHet = () => {
    const ve = !moHetLop;
    const lam = () => {
      const moi = { ...nho, ...Object.fromEntries(lopMo.map((l) => [khoaHang(l), ve])) };
      setNho(moi);
      if (tuanId) ghiMo(nguoiId, tuanId, moi);
      setEpMo(new Set());
      if (ve) setMoKhoi((m) => ({ ...m, k3: true }));
    };
    const n = ve ? 0 : lopMo.reduce((s, l) => s + (chuaLuu[khoaHang(l)] ?? 0), 0);
    if (n > 0) { setHoiBo({ title: t('Thu gọn tất cả?'), body: t('Còn {chuOChuaLuu}. Thu gọn thì mất các giá trị đó — vẫn thu?', { chuOChuaLuu: chuOChuaLuu(n) }), nut: t('Bỏ, thu gọn'), tiep: lam }); return; }
    lam();
  };
  const nutMoHet = !!session?.nav?.testPlan && lopMo.length > 0 && (
    /* GD-11a (⑦ A3, G2 "nút là nút"): nút nhỏ chuẩn, không chữ link. */
    <button type="button" className="btn btn-sm max-sm:min-h-[44px]" aria-pressed={moHetLop}
      onClick={doiMoHet}>{moHetLop ? t('Thu gọn tất cả') : t('Mở tất cả lớp')}</button>
  );

  /* 40a-1: khối Thiếu điểm (quản lý, GVCN) — theo chi nhánh và TVV đang lọc, không theo tuần. */
  const qsThieu = new URLSearchParams({ ...(branchId ? { branchId: String(branchId) } : {}), ...(tvvParam ? { tvv: tvvParam } : {}) });
  const thieu = useApi<ThieuDiem>(data?.coThieuDiem ? `/cham/thieu-diem?${qsThieu}` : null);
  /* Q14 — lưu một ô: gộp 1,5 s sau lần lưu cuối rồi mới tải lại hàng lớp và Thiếu điểm (kể cả khi đang "Đã chấm đủ": Hoàn tác, Huỷ điểm làm bài thiếu trở lại). Một nhịp mỗi đợt lưu, không mỗi ô. */
  const taiLaiSauLuu = useGopTaiLai(() => { reload(); if (thieu.data) thieu.reload(); });
  const baoDaLuu = () => {
    if (data?.tuan && !periodParam) { nhoBanXem(duongLich(data.tuan.id), data); setGhim(data.tuan.id); }   // bản đang xem chép sang đường mới: đổi đường không gọi máy chủ
    taiLaiSauLuu();
  };
  /* Đợt 71e (K8-L04): một lần cho mỗi lần ghim, không chạy lại sau mỗi lần vẽ; `ghimTuan` để ô đang gõ biết trang không đổi (`cungUrl`). */
  useEffect(() => { if (ghim && !urlPeriodId && !soOChuaLuu) datThamSo({ periodId: String(ghim) }, { ghimTuan: true }); }, [ghim, urlPeriodId, soOChuaLuu]);   // eslint-disable-line react-hooks/exhaustive-deps
  /* Bật "Còn trống": mở sẵn các hàng lớp còn trống để thấy ngay phần nào (L R W S…) chưa có điểm — như ô "đã chấm" (`bamSo`); lưới nạp lười theo khung nhìn. */
  const doiChiTrong = () => {
    if (!chiTrong) setEpMo((s) => new Set([...s, ...lopTrong.map(khoaHang)]));
    datThamSo({ trong: chiTrong ? null : '1' });
  };
  /* Bấm một lượt ở Thiếu điểm: sang đúng lớp, đúng tuần ngay trang này. Đang ở đúng đường đó rồi thì chỉ mở và sáng lại. */
  const toiLuot = (duong: string) => {
    const l = data?.lop.find((x) => x.classId === urlClassId);
    if (duong !== `${pathname}${search}` || !l) { navigate(duong); return; }
    if (!moCua(l) && oQuaHan(l)) { nhayLenNo(l); return; }
    setMoKhoi((m) => ({ ...m, k3: true }));
    setEpMo((x) => new Set(x).add(khoaHang(l)));
    setSang(khoaHang(l));
  };

  /* GD-11a (⑦ A5): lỗi = câu chuẩn trong thẻ, nói rõ chưa mất gì; chi tiết máy chủ ở dòng phụ. */
  if (error) return <div className="card p-3"><ErrorState message={t('Không tải được Lịch Test tuần.')} hint={`${t('Dữ liệu đã lưu không mất.')} ${error.hint ?? error.message}`} status={error.status} onRetry={reload} /></div>;
  if (!data) return <Skeleton rows={6} />;
  if (data.scopeEmpty) return <div className="card"><Empty title={t('Bạn chưa được cấp phạm vi nào')} /></div>;

  const maTuan = data.tuan ? tuanLich(data.tuan.weekStart, homNay) : t('Tuần này');
  const trong = data.lop.length === 0 && data.no.length === 0 && !dongMo && !cu.length;
  /* OV-14b (14): khung đang chọn (vd `loai=thuong`) không có lớp mà khung kia có → rỗng + nút chuyển khung (không tự nhảy). */
  const khungKhac: Loai | null = loai && dem[loai] === 0 ? (loai === 'ft' ? 'thuong' : 'ft') : null;
  const tenKhung = (k: Loai) => (k === 'ft' ? 'Fast Track' : t('Lớp thường'));
  /* "5 lớp · còn 15 bài": bài của người xem; quản lý: của cả lớp. */
  const tomTat = (ds: LopLichTest[]) => {
    const con = data.tuan && String(data.tuan.weekStart) > mondayOfDate(homNay) ? 0 : ds.reduce((n, l) => n + (l.phan ? l.conBaiCuaToi : l.conBai), 0);
    return [t('{n} lớp', { n: new Set(ds.map((l) => l.classId)).size }), ...(con ? [t('còn {n} bài', { n: con })] : [])].join(' · ');
  };

  const tuanPicker = (
    <WeekPicker gon periodId={periodParam ?? data.tuan?.id ?? null} onPeriod={(id) => doiLoc({ periodId: id ? String(id) : null })} />
  );
  const congTacKhung = (dem.ft > 0 || dem.thuong > 0) && (
    <CongTacKhung v8 giuSo trang="lich-test" value={loai ?? 'tat-ca'} coTatCa dem={dem}
      onChange={(k) => datThamSo({ loai: k })} />
  );
  /* Chủ SP 26/11: "Còn trống · n" — n lớp (lượt) của khung đang xem còn ô chưa điểm trong tuần; cùng kiểu chip lọc với Tuần / Khung (`nut-loc`). */
  const nutChiTrong = (
    <button type="button" className="nut-loc max-sm:min-h-[44px]" aria-pressed={chiTrong} data-hd="lich-test-con-trong" onClick={doiChiTrong}
      title={t('{n} lớp · {m} bài chưa có điểm trong tuần', { n: new Set(lopTrong.map((l) => l.classId)).size, m: lopTrong.reduce((a, l) => a + l.conBai, 0) })}>
      {t('Còn trống')} · {new Set(lopTrong.map((l) => l.classId)).size}
    </button>
  );
  const nhomPhamVi = data.coPhamViRong && (
    /* U06 (mockup V11 `.doan`): đoạn chọn liền như Fast Track / Lớp thường — mục chọn nền + vạch đáy + đậm. */
    <span className="doan" role="group" aria-label={t('Lớp')}>
      {([['cua-toi', t('Lớp tôi dạy')], ['tat-ca', t('Mọi lớp')]] as const).map(([k, nhan]) => (
        <button key={k} type="button" aria-pressed={data.phamVi === k} onClick={() => doiLoc({ phamVi: k, periodId: tuanId ? String(tuanId) : null })}>{nhan}</button>
      ))}
    </span>
  );
  const nutXuat = session?.nav?.xuatMt && (
    <button type="button" className="btn h-9 text-sm font-semibold max-sm:min-h-[44px]" aria-haspopup="dialog" data-hd="test-xuat" onClick={() => setMoXuat(true)}>{t('Xuất Excel…')}</button>
  );
  /* LOC-TVV: đổi chi nhánh thì bỏ TVV đã chọn (danh sách TVV theo chi nhánh). */
  const locChiNhanh = <BranchFilter luon={bpxl} trongQuyen={!bpxl} branchId={branchId} onBranch={(id) => doiLoc({ cn: id ? String(id) : bpxl ? 'all' : null, branchId: null, periodId: urlPeriodId ? String(urlPeriodId) : null, ...(data.tvv?.ds ? { tvv: null } : {}) })} />;
  /* LOC-TVV (chủ SP 28/11 "TVV (tôi) và tất cả HV, mặc định là tôi"): MỘT ô chọn "TVV" cho mọi vai (`OChiNhanh`) — Head / Quản trị / CX: các TVV của chi nhánh
     đang xem; vai TVV: chính mình (mặc định) · "Tất cả HV" (`tvv=all`; Head không lọc là mặc định nên bỏ tham số). */
  const locTvv = data.tvv && (
    <OChiNhanh nhan={t('TVV')} nhanTatCa={t('Tất cả HV')} bieuTuong={<IconNguoi size={14} />} hetHang={dienThoai} branchId={data.tvv.dang}
      branches={data.tvv.ds ? data.tvv.ds.map((x) => ({ id: x.id, name: x.ten })) : [{ id: nguoiId ?? 0, name: session?.user?.fullName ?? t('TVV') }]}
      onBranch={(id) => datThamSo({ tvv: id ? String(id) : data.tvv!.ds ? null : 'all' })} />
  );
  /* Số lựa chọn đang KHÁC mặc định: chi nhánh đã chọn, phạm vi "Tất cả" (máy chủ mặc định 'cua-toi' khi GV có lớp); LOC-TVV: đang lọc theo TVV (cả mặc định của vai TVV — lưới ẩn em khác). */
  const soLoc = (branchId && branchId !== cnGan ? 1 : 0) + (data.coPhamViRong && data.phamVi !== 'cua-toi' ? 1 : 0) + (data.tvv?.dang ? 1 : 0);
  const coGiTrongLoc = branchCount > 1 || bpxl || !!data.coPhamViRong || !!data.tvv;

  /* PR-MT (K2-32): nhắc — không số đỏ, không vào dải số hay Nợ, không hạn. Chỉ GVCN của lớp / Quản lý thấy. U06 (mockup V11): dòng cuối TRONG thẻ nhóm, chữ nhấn. */
  const nhacMtCu = data && data.nhacLichSu.length > 0 && (
    <div className="lt-mtcu space-y-1">
      {/* OV-11e (TE-8): mỗi lượt một link → Điểm theo lớp đúng lượt, "Chỉ ô còn trống"; số em = số hàng ở đó. */}
      {data.nhacLichSu.map((n) => (
        <p key={n.classId} className="m-0 text-[13px] font-semibold tabular-nums text-[color:var(--accent)]">
          {/* AUDIT-UI T6: "MT cũ chưa nhập · MB FT 101: MT1 (4 em) ›, MT3 (1 em) ›" — không chuỗi "·" dài lẫn số em với lượt. */}
          {/* GD-11a (PTA rà #1705): mỗi mục một khối liền (dấu phẩy đi theo mục), chỉ ngắt GIỮA các mục — không "," lẻ đầu dòng. */}
          <span className="whitespace-nowrap">{t('MT cũ chưa nhập · {classCode}', { classCode: n.classCode })}:</span>
          {n.luot.map((x, i) => (
            <Fragment key={x.so}>
              {' '}
              <span className="inline-flex whitespace-nowrap">
                <Link to={x.href} className="link inline-flex min-h-[44px] items-center sm:min-h-0" aria-label={t('Nhập MT{so} cũ lớp {classCode}', { so: x.so, classCode: n.classCode })}>
                  MT{x.so} ({t('{n} HV', { n: x.soEm })}) ›
                </Link>{i < n.luot.length - 1 && <span className="self-center">,</span>}
              </span>
            </Fragment>
          ))}
        </p>
      ))}
    </div>
  );

  /* N557: lớp liên tục chưa xếp Checkpoint nào; Head bấm mã lớp là tới chỗ xếp. */
  const chuaXepCp = loai === 'ft' ? [] : data.chuaXepCp;
  const nhacCp = chuaXepCp.length > 0 && (
    <p className="lt-mtcu m-0 flex first:!border-t-0 flex-wrap items-center gap-x-3 text-[13px] font-semibold">
      <span>{t('Chưa xếp Checkpoint')}</span>
      {chuaXepCp.map((l) => (l.xepDuoc
        ? <Link key={l.classId} to={`${DUONG_TAB_TEST['ke-hoach']}?loai=thuong&classId=${l.classId}`} className="link inline-flex min-h-[44px] items-center whitespace-nowrap sm:min-h-0">{l.code} ›</Link>
        : <span key={l.classId} className="whitespace-nowrap">{l.code}</span>))}
    </p>
  );

  const laTuanTruoc = !!data.tuan && data.tuan.weekStart === addDaysIso(mondayOfDate(homNay), -7);
  const hangLop = (ds: LopLichTest[]) => (
    <HangLop lop={ds} keTiep={moiHang} moCua={moCua} onMo={doiMo} onLopTiep={lopTiep} coChiNhanh={branchCount > 1 && !branchId} gon={gon}
      urlClassId={urlClassId} urlKn={urlKn} conTro={conTro} onDaLuu={baoDaLuu} chuaLuu={chuaLuu} baoChuaLuu={baoChuaLuu} sEx={data.sEx} sang={sang} />
  );

  return (
    <div className="space-y-4">
      {data.coThieuDiem && <KhoiThieuDiem api={thieu} khung={loai} qs={String(qsThieu)} tvv={data.tvv?.dang} onToi={toiLuot} />}
      {/* Hàng lọc đứng ngoài thẻ · mỗi mục một tiêu đề chữ + một thẻ (khung v75). Điện thoại: tuần + "Lọc". */}
        <div className="flex flex-wrap items-center gap-2">
          {tuanPicker}
          {/* ⑦ A6: 375 công tắc khung vẫn trên hàng tuần; phạm vi + chi nhánh trong "Lọc". */}
          <span className="ml-1 inline-flex flex-wrap items-center gap-2 max-sm:ml-0 max-sm:w-full">{congTacKhung}{nutChiTrong}{!dienThoai && nhomPhamVi}</span>
          {!dienThoai && locChiNhanh}
          {!dienThoai && locTvv}
          <span className="ml-auto inline-flex items-center gap-3">
            {nutMoHet}
            {dienThoai && coGiTrongLoc && (
              <button ref={nutLoc} type="button" className="btn btn-sm min-h-[44px] shrink-0" aria-expanded={moLoc}
                onClick={() => setMoLoc((v) => !v)}>
                {t('Lọc')}{soLoc ? ` · ${soLoc}` : ''} <IconGap mo={moLoc} />
              </button>
            )}
          </span>
          {/* Mockup 375: chip khung, phạm vi, chi nhánh gom vào "Lọc" (G1-08: Xuất Excel… lên hàng tiêu đề). */}
          {dienThoai && moLoc && (
            <div className="grid w-full gap-3 pt-1">
              {locChiNhanh}
              {locTvv}
              {nhomPhamVi}
            </div>
          )}
        </div>

        {khungKhac && dem[khungKhac] > 0 && !trong ? (
          <div className="card"><Empty title={t('{khung} · {maTuan} không có Test nào', { khung: tenKhung(loai!), maTuan })}
            action={<button type="button" className="btn btn-sm" onClick={() => datThamSo({ loai: khungKhac })}>{tenKhung(khungKhac)} · {t('{n} lớp', { n: dem[khungKhac] })} ›</button>} />{nhacCp && <div className="lt-muc">{nhacCp}</div>}</div>
        ) : trong ? (
          /* GD-11a (⑦ A5): rỗng một dòng. */
          nhacCp ? <div className="card lt-muc">{nhacCp}</div> :
          <div className="card px-4 py-5 text-sm text-dim">{data.tuan ? t('Tuần {maTuan} không có Test.', { maTuan }) : t('Tuần này không có Test.')}</div>
        ) : (
          <TvvLocContext.Provider value={data.tvv?.dang ?? null}>
            {(noTab.length > 0 || dongMo) && (
              <KhoiNo no={noTab} mo={moKhoi.k1} onMo={() => thuKhoi('k1')}
              dongMo={dongMo && (!loai || loaiCua(dongMo.d) === loai) ? dongMo : null} chuaLuu={chuaLuu} baoChuaLuu={baoChuaLuu}
              onMoDong={moNo} sEx={data.sEx}
              hep={hep} homNay={homNay} onDaLuu={baoDaLuu} knUrl={dongMo?.d.classId === urlClassId ? urlKn : null} sang={sang} />
            )}
            <div id="lich-test-k3" data-hd="lich-test-tuan">
              <NhomDau id="lich-test-k3-than" mo={moKhoi.k3} onMo={() => thuKhoi('k3')} tieuDe={data.laTuanNay ? `${t('Tuần này')} · ${maTuan}` : laTuanTruoc ? `${t('Tuần trước')} · ${maTuan}` : maTuan}
                phu={lopTab.length ? tomTat(lopTab) : undefined}>
                {lopTab.length ? <ChiOTrongContext.Provider value={chiTrong}>{hangLop(lopTab)}</ChiOTrongContext.Provider>
                  : nhacCp ? null : <p className="lt-rong">{chiTrong && lopKhung.length ? t('Tuần {maTuan} không còn ô trống.', { maTuan }) : t('Tuần {maTuan} không có Test.', { maTuan })}</p>}
                {nhacCp}
                {nhacMtCu}
              </NhomDau>
            </div>
            {lopTruoc.length > 0 && (
              <NhomDau id="lich-test-truoc" mo={moKhoi.k2} onMo={() => thuKhoi('k2')} tieuDe={tenMucTuanTruoc(lopTruoc.map((l) => l.weekStart), homNay)} phu={tomTat(lopTruoc)}>{hangLop(lopTruoc)}</NhomDau>
            )}
            {lopChung.length > 0 && (
              <NhomDau id="lich-test-chung" mo={moKhoi.chung} onMo={() => thuKhoi('chung')} tieuDe={t('Speaking chưa ai nhận')} phu={<BadgeMo so={lopChung.reduce((n, l) => n + (l.phan?.khac?.con ?? 0), 0)} />}>
                {hangLop(lopChung)}
              </NhomDau>
            )}
          </TvvLocContext.Provider>
        )}
      <ConfirmDialog open={!!hoiBo} onClose={() => setHoiBo(null)} title={hoiBo?.title ?? ''} body={hoiBo?.body} danger
        confirmLabel={hoiBo?.nut} closeLabel={t('Ở lại')} onConfirm={() => { hoiBo?.tiep(); setHoiBo(null); }} />
      {choNut && nutXuat && createPortal(nutXuat, choNut)}
      {moXuat && data.tuan && (
        <NganXuatTest dau="diem" lich={{ branchId, classIds: [] }} onDong={() => setMoXuat(false)}
          diem={{ khung: loai ?? (dem.thuong > 0 && !dem.ft ? 'thuong' : 'ft'), chiNhanh: branchId, lop: null, tvv: data.tvv?.ds?.find((v) => v.id === data.tvv?.dang) ?? null,
            thoiGianMacDinh: { kieu: 'tuan', tu: data.tuan.weekStart, den: data.tuan.weekStart } }}   /* SL1 (V3B-07 #6): đúng tuần đang xem, không từ đầu tháng */ />
      )}
    </div>
  );
}
