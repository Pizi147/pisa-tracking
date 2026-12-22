import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { createPortal } from 'react-dom';
import { useApi, useGopTaiLai } from '../../lib/useApi.ts';
import { useSession } from '../../lib/session.tsx';
import { useMoSoLieu, useTenTrang } from '../../lib/quayLai.ts';
import { Empty, ErrorState, Skeleton } from '../../ui/ui.tsx';
import { ConfirmDialog } from '../../ui/Drawer.tsx';
import { BranchFilter, OChiNhanh, WeekPicker, useChiNhanhMacDinh } from '../../ui/Filters.tsx';
import { IconGap, IconNguoi } from '../../ui/BieuTuong.tsx';
import { useDienThoai, useManHinh } from '../../ui/TheDong.tsx';
import { CongTacKhung, phamViCoHaiKhung } from '../../ui/CongTacKhung.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { useManHinhHep } from '../cham/LuoiChamLop.tsx';
import { ChiOTrongContext } from '../cham/DongThi.tsx';
import { useChanRoiNhap } from '../../ui/chanRoiNhap.tsx';
import { CHAM_CHEO, chuOChuaLuu, conTrongLichTest, gopNoTheoLop, khungLichTestMacDinh, tuanLich, thangKeTiep } from '@shared/domain/index.ts';
import { khoaHang, type DongNoLop, type LichTest, type LopLichTest } from './lichTest/kieu.ts';
import { DaiSo, type OSo } from './lichTest/DaiSo.tsx';
import { KhoiNo } from './lichTest/KhoiNo.tsx';
import { HangLop } from './lichTest/HangLop.tsx';
import { NhomDau } from './lichTest/NhomDau.tsx';
import { TvvLocContext } from './lichTest/LuoiNhung.tsx';
import { dangMo, docMo, ghiMo } from './lichTest/moLop.ts';
import { NganXuatTest } from './NganXuatTest.tsx';
import { MenuDong, NUT_BA_CHAM, type MucMenu } from '../../ui/MenuDong.tsx';
import { DanhSachNguon } from '../../ui/OSo.tsx';
import { t } from '@shared/i18n/index.ts';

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
  const periodParam = so('periodId');
  const macDinh = useChiNhanhMacDinh();
  /* VAI-1 (N77): BPXL xem lịch mọi chi nhánh — ô Chi nhánh luôn hiện, mặc định chi nhánh gán, "Tất cả" = `cn=all` (như Kế hoạch Test). */
  const bpxl = !!session?.nav?.trangDauTest;
  const tatCaCn = bpxl && params.get('cn') === 'all';
  const cnGan = bpxl ? session?.grants?.find((g) => g.role === 'scheduler' && g.branchId !== null)?.branchId ?? null : null;
  const branchId = tatCaCn ? null : so('cn') ?? so('branchId') ?? macDinh ?? cnGan;
  const urlClassId = so('classId');
  const urlKn = params.get('kn');
  const phamViParam = params.get('phamVi');
  const loaiParam = params.get('loai') as Loai | null;
  /* Chủ SP 26/11: bộ lọc "Còn trống" — chỉ hàng lớp / em có ô CỦA TUẦN ĐANG XEM chưa có điểm. Trên đường dẫn như `loai` (F5 / Back giữ). */
  const chiTrong = params.get('trong') === '1';
  /* LOC-TVV (chủ SP 28/11): `tvv` = id TVV / `all` (bỏ lọc); không có → máy chủ chọn mặc định (vai TVV: chính mình). Máy chủ lọc mọi khối + lưới. */
  const tvvParam = params.get('tvv');

  const qs = new URLSearchParams();
  if (periodParam) qs.set('periodId', String(periodParam));
  if (branchId) qs.set('branchId', String(branchId));
  else if (tatCaCn) qs.set('branchId', 'all');
  if (phamViParam === 'cua-toi' || phamViParam === 'tat-ca') qs.set('phamVi', phamViParam);
  if (urlClassId) qs.set('classId', String(urlClassId));
  if (tvvParam) qs.set('tvv', tvvParam);
  const { data, error, reload } = useApi<LichTest>(`/cham/lich-test?${qs}`);

  const datThamSo = (doi: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(doi)) { if (v) next.set(k, v); else next.delete(k); }
    setParams(next, { replace: true });
  };

  /* Hàng đang mở: nhớ theo tuần xem (localStorage, khoá `khoaHang`) + hàng bị "ép mở" bởi đường dẫn / dải số. */
  const tuanId = data?.tuan?.id ?? null;
  useTenTrang(null, data?.tuan ? tuanLich(data.tuan.weekStart, homNay) : null);   // PR-OV5b: "‹ Lịch Test · W2 OCT"
  const [nho, setNho] = useState<Record<string, boolean>>({});
  const [epMo, setEpMo] = useState<Set<string>>(new Set());
  const [conTro, setConTro] = useState<Set<string>>(new Set());
  const [moKhoi, setMoKhoi] = useState({ k1: false, k3: true });
  const [moXuat, setMoXuat] = useState(false);
  /* G1-08: "Xuất Excel…" ở hàng tiêu đề "Test" (cùng chỗ với Kế hoạch Test) — TestPage chừa chỗ `#test-nut-trang`. */
  const [choNut, setChoNut] = useState<HTMLElement | null>(null);
  useEffect(() => { setChoNut(document.getElementById('test-nut-trang')); }, []);
  /* RA-UI-3: hỏi bỏ ô chưa lưu bằng hộp chung (`ConfirmDialog`), không dùng hộp gốc `window.confirm` của trình duyệt. */
  const [hoiBo, setHoiBo] = useState<{ title: string; body: string; nut: string; tiep: () => void } | null>(null);
  const [dongMo, setDongMo] = useState<{ d: DongNoLop; viTri: number; conTro: boolean } | null>(null);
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
    const khoi = { k1: data.no.some((d) => !!d.phan && (d.phan.toi?.con ?? 0) > 0), k3: true };
    const khopKn = (k: string) => !!urlKn && (k === urlKn || (urlKn === 'writing' && k.startsWith('writing')));
    /* LT-GON: khối Quá hạn một hàng một lớp — tự mở theo đường dẫn mở hàng LỚP (đã gộp). */
    const noGop = gopNoTheoLop(data.no, CHAM_CHEO);
    const noCuaLop = urlClassId ? noGop.filter((d) => d.classId === urlClassId) : [];
    const hang3 = urlClassId ? data.lop.filter((l) => l.classId === urlClassId) : [];
    const noDau = noCuaLop.find((d) => d.kyNang.some(khopKn))
      ?? (urlKn && hang3.length ? undefined : noCuaLop.find((d) => d.cuaToi) ?? (hang3.length ? undefined : noCuaLop[0]));
    let ep: string[] = [];
    if (noDau) {
      setDongMo({ d: noDau, viTri: noGop.indexOf(noDau), conTro: true });
      khoi.k1 = true;
    } else {
      setDongMo(null);
      ep = hang3.map(khoaHang);
    }
    setMoKhoi(khoi);
    setEpMo(new Set(ep)); setConTro(new Set(ep));
  }, [data, urlClassId, urlKn, nguoiId]);

  /* Mockup khu a: chỉ lớp ĐẦU TIÊN còn bài (của người xem — `moSan` máy chủ) tự mở; lớp khác thu, người dùng mở thì nhớ theo tuần.
     R1-LUU-TIEP: lớp tự mở GIỮ mở khi vừa chấm xong (không tự nhảy lớp — hộp báo "Đã xong phần của bạn" + "Lớp tiếp: {mã} ›"). */
  const dauGiu = useRef<{ tuan: number | null; key: string } | null>(null);
  const moCua = (l: LopLichTest) => {
    let dau = dauGiu.current?.tuan === tuanId && lopTab.some((x) => khoaHang(x) === dauGiu.current!.key) ? dauGiu.current.key : null;
    if (dau === null) {
      const x = lopTab.find((y) => y.moSan);   // gọi lúc vẽ — `lopTab` (theo khung đang xem) đã có
      dau = x ? khoaHang(x) : null;
      dauGiu.current = dau ? { tuan: tuanId, key: dau } : null;
    }
    return dangMo({ key: khoaHang(l), moSan: khoaHang(l) === dau }, nho, epMo);
  };
  /* "Lớp tiếp: {mã} ›" (hộp nhập điểm hết phần của người xem): thu lớp vừa xong, mở lớp kế, con trỏ vào ô trống đầu. */
  const lopTiep = (cu: LopLichTest, ke: LopLichTest) => {
    const moi = { ...nho, [khoaHang(cu)]: false, [khoaHang(ke)]: true };
    setNho(moi);
    if (tuanId) ghiMo(nguoiId, tuanId, moi);
    setConTro((s) => new Set(s).add(khoaHang(ke)));
    if (epMo.has(khoaHang(cu))) setEpMo((s) => { const n = new Set(s); n.delete(khoaHang(cu)); return n; });
  };
  const doiMo = (l: LopLichTest) => {
    const k = khoaHang(l);
    const dangMoHang = moCua(l);
    if (!dangMoHang) setConTro((s) => new Set(s).add(k));
    const moi = { ...nho, [k]: !dangMoHang };
    setNho(moi);
    if (tuanId) ghiMo(nguoiId, tuanId, moi);
    if (epMo.has(k)) setEpMo((s) => { const n = new Set(s); n.delete(k); return n; });
  };

  /* Số lớp theo khung = lớp có ở BẤT KỲ khối nào (khung không có gì thì công tắc không mời chọn nó). */
  const tatCaHang = useMemo(() => [...(data?.no ?? []), ...(data?.lop ?? [])], [data]);
  const dem = useMemo(() => {
    const lop = (k: Loai) => new Set(tatCaHang.filter((x) => loaiCua(x) === k).map((x) => x.classId)).size;
    return { ft: lop('ft'), thuong: lop('thuong') };
  }, [tatCaHang]);
  /* OV-15b (C14): `null` = cả hai khung. Mặc định khung có bài của người xem; cả hai có bài → hiện cả hai (`khungLichTestMacDinh`). */
  const loai: Loai | null = useMemo(() => {
    if (!data) return null;
    const theoLop = tatCaHang.find((l) => l.classId === urlClassId);
    const coBai = { ft: 0, thuong: 0 };
    /* Bài của người xem: có phân công thì phần của mình (`phan`), Quản lý / Quản trị thì cả hàng — như badge khối. */
    for (const l of tatCaHang) coBai[loaiCua(l)] += 'conBaiCuaToi' in l ? (l.phan ? l.conBaiCuaToi : l.conBai) : (l.phan ? l.phan.toi?.con ?? 0 : l.conBai);
    return khungLichTestMacDinh({ param: loaiParam, theoLop: theoLop ? loaiCua(theoLop) : null, coBai, dem, phamViHai: phamViCoHaiKhung() });
  }, [data, dem, tatCaHang, loaiParam, urlClassId]);
  const theoKhung = <T extends { mode: LopLichTest['mode']; kind?: string | null }>(ds: T[]) => ds.filter((x) => !loai || loaiCua(x) === loai);
  /* LT-GON (chủ SP 05/11): khối "Quá hạn chấm" MỘT HÀNG MỘT LỚP — gộp mọi đợt / MT / bài của lớp từ dữ liệu đã nạp (không thêm request). */
  const noTab = gopNoTheoLop(theoKhung(data?.no ?? []), CHAM_CHEO);
  const lopKhung = theoKhung(data?.lop ?? []);
  /* "Còn trống": hàng lớp còn bài chưa chấm của tuần (`conBai` máy chủ: chưa điểm, chưa "-"; ô thi tuần khác không nằm trong hàng) — dùng dữ liệu đã tải. */
  const lopTrong = lopKhung.filter((l) => l.conBai > 0);
  const lopTab = chiTrong ? lopTrong : lopKhung;
  /* Thu một khối là bỏ lưới đang mở trong đó — còn ô chưa lưu thì hỏi trước (Q14). */
  const thuKhoi = (k: 'k1' | 'k3') => {
    if (!moKhoi[k]) { setMoKhoi((m) => ({ ...m, [k]: true })); return; }
    const khoa = k === 'k1' ? (dongMo ? [`no:${dongMo.d.key}`] : []) : lopTab.map(khoaHang);
    const n = khoa.reduce((s, x) => s + (chuaLuu[x] ?? 0), 0);
    const thu = () => setMoKhoi((m) => ({ ...m, [k]: false }));
    if (n > 0) { setHoiBo({ title: t('Thu khối này?'), body: t('Còn {chuOChuaLuu}. Thu khối này thì mất các giá trị đó — vẫn thu?', { chuOChuaLuu: chuOChuaLuu(n) }), nut: t('Bỏ, thu khối'), tiep: thu }); return; }
    thu();
  };
  /* MO-TAT-CA (2D, mockup v13 D2): "Mở tất cả lớp" ↔ "Thu gọn tất cả" — các lớp của khung đang xem, nhớ như mở tay (theo tuần); chỉ QL / QT.
     Thu khi còn ô chưa lưu thì hỏi trước như thu khối (Q14). */
  const moHetLop = lopTab.length > 0 && moKhoi.k3 && lopTab.every(moCua);
  const doiMoHet = () => {
    const ve = !moHetLop;
    const lam = () => {
      const moi = { ...nho, ...Object.fromEntries(lopTab.map((l) => [khoaHang(l), ve])) };
      setNho(moi);
      if (tuanId) ghiMo(nguoiId, tuanId, moi);
      setEpMo(new Set());
      if (ve) setMoKhoi((m) => ({ ...m, k3: true }));
    };
    const n = ve ? 0 : lopTab.reduce((s, l) => s + (chuaLuu[khoaHang(l)] ?? 0), 0);
    if (n > 0) { setHoiBo({ title: t('Thu gọn tất cả?'), body: t('Còn {chuOChuaLuu}. Thu gọn thì mất các giá trị đó — vẫn thu?', { chuOChuaLuu: chuOChuaLuu(n) }), nut: t('Bỏ, thu gọn'), tiep: lam }); return; }
    lam();
  };
  const nutMoHet = !!session?.nav?.testPlan && lopTab.length > 0 && (
    /* GD-11a (⑦ A3, G2 "nút là nút"): nút nhỏ chuẩn, không chữ link. */
    <button type="button" className="btn btn-sm max-sm:min-h-[44px]" aria-pressed={moHetLop}
      onClick={doiMoHet}>{moHetLop ? t('Thu gọn tất cả') : t('Mở tất cả lớp')}</button>
  );

  /*
   * UX-2 (1): ô "Quá hạn chấm" = Tổng quan "Bài quá hạn" (mọi ô có cờ quá hạn, cả ô tuần trước) — đường riêng, không theo tuần.
   * OV-14b: theo khung đang xem như hai ô kia và các khối (cùng hàm `oQuaHanCham`, lọc khung) — hết "58 · 4 lớp" trên khối "53 · 2 lớp".
   */
  const qsQuaHan = new URLSearchParams([...qs].filter(([k]) => k !== 'periodId'));
  if (loai) qsQuaHan.set('khung', loai);
  /* TD-CHAM (Turso): chờ `data` — khung (`loai`) chỉ biết sau khi Lịch Test về; gọi sớm là một lượt không khung bỏ đi (log 24 h: 121 lần, ~½ là lượt này). */
  const oQuaHan = useApi<{ n: number; lop: number; khac: number }>(data ? `/cham/lich-test/qua-han?${qsQuaHan}` : null);
  const quaHan = oQuaHan.data;
  /*
   * Q14 — lưu một ô: gộp 1,5 s sau lần lưu cuối rồi mới tải lại dải số + nhãn. GIAM-COMPUTE (PTA 11/11): + ô "bài quá hạn" cùng nhịp — trước đó chấm hết
   * bài quá hạn mà ô vẫn hiện số cũ tới khi tải lại trang (luật: việc đã xong không nơi nào còn báo quá hạn). Một GET mỗi đợt lưu, không mỗi ô; lưu điểm chỉ
   * làm GIẢM số quá hạn → ô đã 0 (của bạn và người khác) thì khỏi hỏi lại.
   */
  const baoDaLuu = useGopTaiLai(() => { reload(); if (quaHan && (quaHan.n > 0 || quaHan.khac > 0)) oQuaHan.reload(); });
  /* M6 6b-1 (bảng kê lỗi 7): panel lên URL như ô số — ‹ / Back / F5 theo ngăn xếp `?panel=` (Nhập điểm của dòng là view kế). */
  const [moQuaHan, setMoQuaHan] = useMoSoLieu('qua-han-cham');
  const cuon = (id: string) => requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }));
  /* Bật "Còn trống": mở sẵn các hàng lớp còn trống để thấy ngay phần nào (L R W S…) chưa có điểm — như ô "đã chấm" (`bamSo`); lưới nạp lười theo khung nhìn. */
  const doiChiTrong = () => {
    if (!chiTrong) setEpMo((s) => new Set([...s, ...lopTrong.map(khoaHang)]));
    datThamSo({ trong: chiTrong ? null : '1' });
  };
  const bamSo = (o: OSo) => {
    if (!data) return;
    /* UX-2 (1): "bài quá hạn" mở DANH SÁCH đúng các ô đã đếm. B8: "đã chấm" → nhóm Test tuần này + ép mở hàng còn bài (thao tác của ô "còn chấm" đã bỏ). */
    if (o === 'no') { setMoQuaHan(true); return; }
    setMoKhoi((m) => ({ ...m, k3: true }));
    setEpMo((s) => new Set([...s, ...lopTab.filter((l) => l.conBai > 0).map(khoaHang)]));
    cuon('lich-test-k3');
  };

  /* GD-11a (⑦ A5): lỗi = câu chuẩn trong thẻ, nói rõ chưa mất gì; chi tiết máy chủ ở dòng phụ. */
  if (error) return <div className="card p-3"><ErrorState message={t('Không tải được Lịch Test tuần.')} hint={`${t('Dữ liệu đã lưu không mất.')} ${error.hint ?? error.message}`} status={error.status} onRetry={reload} /></div>;
  if (!data) return <Skeleton rows={6} />;
  if (data.scopeEmpty) return <div className="card"><Empty title={t('Bạn chưa được cấp phạm vi nào')} /></div>;

  const maTuan = data.tuan ? tuanLich(data.tuan.weekStart, homNay) : t('Tuần này');
  const trong = data.lop.length === 0 && data.no.length === 0 && !dongMo;
  /* OV-14b (14): khung đang chọn (vd `loai=thuong`) không có lớp mà khung kia có → rỗng + nút chuyển khung (không tự nhảy). */
  const khungKhac: Loai | null = loai && dem[loai] === 0 ? (loai === 'ft' ? 'thuong' : 'ft') : null;
  const tenKhung = (k: Loai) => (k === 'ft' ? 'Fast Track' : t('Lớp thường'));
  /* "5 lớp · 2 đã chấm xong" — lớp xong đếm riêng (OV-11e TE-7: người có phân công tính phần của mình). */
  /* B21 (U06 #8, mockup V11): đơn vị khớp dòng — "4 lớp · 5 lượt" (một lớp có thể hai lượt / hai bài); bỏ "· n đã chấm xong" (PTA 03/11). */
  const tomTatTuan = lopTab.length ? t('{n} lớp · {m} lượt', { n: new Set(lopTab.map((l) => l.classId)).size, m: lopTab.length }) : undefined;
  /* B13: dải số có MỘT nhãn nhóm — người có phân công "Của bạn:", Quản lý / Quản trị "Cả chi nhánh:". */
  const coPhan = [...lopTab, ...noTab].some((l) => !!l.phan);

  const tuanPicker = (
    <WeekPicker gon periodId={periodParam ?? data.tuan?.id ?? null} onPeriod={(id) => datThamSo({ periodId: id ? String(id) : null })} />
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
        <button key={k} type="button" aria-pressed={data.phamVi === k} onClick={() => datThamSo({ phamVi: k })}>{nhan}</button>
      ))}
    </span>
  );
  const nutXuat = session?.nav?.xuatMt && (
    <button type="button" className="btn h-9 text-sm font-semibold max-sm:min-h-[44px]" aria-haspopup="dialog" data-hd="test-xuat" onClick={() => setMoXuat(true)}>{t('Xuất Excel…')}</button>
  );
  const duongLichThi = `/hoc-vien?view=lich-thi&thang=${thangKeTiep(homNay)}${branchId ? `&cn=${branchId}` : ''}`;
  /* OV-15f: lối vào Học viên & Lớp › Lịch thi (rà soát thi thật), tháng kế tiếp; mang theo chi nhánh đang lọc. */
  const nutLichThi = session?.nav?.students && (
    <Link className="link inline-flex min-h-[44px] items-center whitespace-nowrap text-[13px] sm:min-h-0" data-hd="test-lich-thi-that"
      to={duongLichThi}>{t('Lịch thi thật ›')}</Link>
  );
  /* GD-11a (⑦ A6): 375 — "Xuất Excel…" + "Lịch thi thật ›" gom vào MỘT nút ⋯ 44 px ở đầu trang. */
  const mucBaCham: MucMenu[] = [
    ...(session?.nav?.xuatMt ? [{ key: 'xuat', nhan: t('Xuất Excel…'), onChon: () => setMoXuat(true) }] : []),
    ...(session?.nav?.students ? [{ key: 'lich-thi', nhan: t('Lịch thi thật ›'), onChon: () => navigate(duongLichThi) }] : []),
  ];
  const nutBaCham = mucBaCham.length > 0 && <MenuDong muc={mucBaCham} nhan={t('Thao tác khác · Test')} lopNut={NUT_BA_CHAM} />;
  /* LOC-TVV: đổi chi nhánh thì bỏ TVV đã chọn (danh sách TVV theo chi nhánh). */
  const locChiNhanh = <BranchFilter luon={bpxl} branchId={branchId} onBranch={(id) => datThamSo({ cn: id ? String(id) : bpxl ? 'all' : null, branchId: null, ...(data.tvv?.ds ? { tvv: null } : {}) })} />;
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
    <div className="space-y-1 border-t border-[color:var(--line)] px-4 py-2.5">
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

  return (
    <div className="space-y-3">
      {/* U06 (mockup V11 khu A): thanh tuần ĐỨNG NGOÀI thẻ · dải số một thẻ · các nhóm một thẻ. Điện thoại: tuần + "Lọc". */}
        <div className="flex flex-wrap items-center gap-2">
          {tuanPicker}
          {/* ⑦ A6: 375 công tắc khung vẫn trên hàng tuần; phạm vi + chi nhánh trong "Lọc". */}
          <span className="ml-1 inline-flex flex-wrap items-center gap-2 max-sm:ml-0 max-sm:w-full">{congTacKhung}{nutChiTrong}{!dienThoai && nhomPhamVi}</span>
          {!dienThoai && locChiNhanh}
          {!dienThoai && locTvv}
          <span className="ml-auto inline-flex items-center gap-3">
            {nutMoHet}
            {!dienThoai && nutLichThi}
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
          {urlClassId && (
            <div className="w-full">
              {/* GD-11a (⑦ A4, R7.5): một tên "Lớp: X ✕" — cùng dáng chip bỏ lọc ở Kế hoạch Test. */}
              <button type="button" onClick={() => datThamSo({ classId: null, kn: null })} aria-label={t('Bỏ lọc lớp')}
                className="nut-loc nut-loc-dang">
                {/* K5-08: lớp ngoài phạm vi (máy chủ không trả mã) — nói thẳng, không lộ id thô "#86". */}
                {data.lopDangLoc ? t('Lớp: {ma}', { ma: data.lopDangLoc.code }) : t('Lớp ngoài phạm vi của bạn')} <span aria-hidden>✕</span>
              </button>
            </div>
          )}
        </div>

        {khungKhac && dem[khungKhac] > 0 && !trong ? (
          <div className="card"><Empty title={t('{khung} · {maTuan} không có Test nào', { khung: tenKhung(loai!), maTuan })}
            action={<button type="button" className="btn btn-sm" onClick={() => datThamSo({ loai: khungKhac })}>{tenKhung(khungKhac)} · {t('{n} lớp', { n: dem[khungKhac] })} ›</button>} /></div>
        ) : trong ? (
          /* GD-11a (⑦ A5): rỗng một dòng. */
          <div className="card px-4 py-5 text-sm text-dim">{data.tuan ? t('Tuần {maTuan} không có Test.', { maTuan }) : t('Tuần này không có Test.')}</div>
        ) : (
          <TvvLocContext.Provider value={data.tvv?.dang ?? null}>
            {/* UX-2 (1): ô "bài quá hạn" lấy từ `/cham/lich-test/qua-han`, theo khung đang xem (OV-14b) như hai ô đầu. */}
            <DaiSo tq={((tq) => ({ ...tq, no: { bai: quaHan?.n ?? 0, lop: quaHan?.lop ?? 0 }, khac: { ...tq.khac, no: quaHan?.khac ?? 0 } }))(loai ? data.tongQuanKhung[loai] : data.tongQuan)}
              onBam={bamSo} dangTaiNo={!quaHan && !oQuaHan.error} thuLaiNo={!quaHan && oQuaHan.error ? oQuaHan.reload : undefined} nhom={dienThoai ? undefined : coPhan ? t('Của bạn:')
                /* LOC-TVV: đang lọc theo TVV thì số là của em TVV đó, không phải cả chi nhánh. */
                : data.tvv?.dang ? t('HV của TVV:')
                /* K5-10: chưa chọn chi nhánh — vai toàn hệ thống (`branchCount` 99) "Toàn hệ thống:", nhiều chi nhánh "Mọi chi nhánh:". */
                : !branchId && branchCount === 99 ? t('Toàn hệ thống:') : !branchId && branchCount > 1 ? t('Mọi chi nhánh:') : t('Cả chi nhánh:')} />
            <DanhSachNguon nguon={`/cham/lich-test/qua-han?${qsQuaHan}&rows=1`} tieuDe={t('Quá hạn chấm')} open={moQuaHan} onClose={() => setMoQuaHan(false)} />
            <div className="card overflow-clip p-0">
            <KhoiNo no={noTab} mo={moKhoi.k1} onMo={() => thuKhoi('k1')}
              dongMo={dongMo && (!loai || loaiCua(dongMo.d) === loai) ? dongMo : null} chuaLuu={chuaLuu} baoChuaLuu={baoChuaLuu}
              onMoDong={(d, viTri) => {
                /* Dòng đang mở còn ô chưa lưu: đóng nó là mất giá trị đã gõ — hỏi trước. */
                const n = dongMo ? chuaLuu[`no:${dongMo.d.key}`] ?? 0 : 0;
                const doi = () => setDongMo(d ? { d, viTri, conTro: true } : null);
                if (n > 0) { setHoiBo({ title: t('Đóng lưới này?'), body: t('Lớp {classCode} còn {chuOChuaLuu}. Đóng lưới thì mất các giá trị đó — vẫn đóng?', { classCode: dongMo!.d.classCode, chuOChuaLuu: chuOChuaLuu(n) }), nut: t('Bỏ, đóng lưới'), tiep: doi }); return; }
                doi();
              }}
              hep={hep} homNay={homNay} onDaLuu={baoDaLuu} knUrl={dongMo?.d.classId === urlClassId ? urlKn : null} />
            <div id="lich-test-k3" data-hd="lich-test-tuan">
              <NhomDau id="lich-test-k3-than" rong={!lopTab.length} mo={moKhoi.k3 && lopTab.length > 0} onMo={() => thuKhoi('k3')}
                tieuDe={data.laTuanNay ? t('Tuần này') : maTuan} phu={tomTatTuan}>
                {/* shortcut: lượt S Ex của em ở lớp không có Test tuần đó không có hàng lớp để hiện (xem ở Kế hoạch Test) — thêm hàng riêng nếu chủ SP cần. */}
                <ChiOTrongContext.Provider value={chiTrong}>
                <HangLop lop={lopTab} moCua={moCua} onMo={doiMo} onLopTiep={lopTiep} coChiNhanh={branchCount > 1 && !branchId} gon={gon}
                  urlClassId={urlClassId} urlKn={urlKn} conTro={conTro} onDaLuu={baoDaLuu} chuaLuu={chuaLuu} baoChuaLuu={baoChuaLuu} sEx={data.sEx} />
                </ChiOTrongContext.Provider>
              </NhomDau>
              {/* GD-11a (⑦ A5): tuần không có Test — một dòng trong nhóm (Quá hạn chấm vẫn ở trên). */}
              {!lopTab.length && <div className="px-4 py-5 text-center text-sm text-dim">{chiTrong && lopKhung.length ? t('Tuần {maTuan} không còn ô trống.', { maTuan }) : data.tuan ? t('Tuần {maTuan} không có Test.', { maTuan }) : t('Tuần này không có Test.')}</div>}
            </div>
            {nhacMtCu}
            </div>
          </TvvLocContext.Provider>
        )}
      <ConfirmDialog open={!!hoiBo} onClose={() => setHoiBo(null)} title={hoiBo?.title ?? ''} body={hoiBo?.body} danger
        confirmLabel={hoiBo?.nut} closeLabel={t('Ở lại')} onConfirm={() => { hoiBo?.tiep(); setHoiBo(null); }} />
      {/* HD-CHI: 375 — "Lịch thi thật ›" nằm trong ⋯ này, "Chỉ cho tôi" khoanh nút ⋯ (cùng `data-hd`). */}
      {choNut && (dienThoai ? nutBaCham : nutXuat) && createPortal(dienThoai
        ? <span className="inline-flex shrink-0" data-hd={session?.nav?.students ? 'test-lich-thi-that' : undefined}>{nutBaCham}</span> : nutXuat, choNut)}
      {moXuat && data.tuan && (
        <NganXuatTest dau="diem" lich={{ branchId, classIds: [] }} onDong={() => setMoXuat(false)}
          diem={{ khung: loai ?? 'ft', chiNhanh: branchId, lop: data.lopDangLoc ? { id: data.lopDangLoc.id, ma: data.lopDangLoc.code } : null, tvv: data.tvv?.ds?.find((v) => v.id === data.tvv?.dang) ?? null,
            thoiGianMacDinh: { kieu: 'tuan', tu: data.tuan.weekStart, den: data.tuan.weekStart } }}   /* SL1 (V3B-07 #6): đúng tuần đang xem, không từ đầu tháng */ />
      )}
    </div>
  );
}
