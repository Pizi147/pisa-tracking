import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { lazyHop } from '../../ui/lazyHop.tsx';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useApi } from '../../lib/useApi.ts';
import { useDuongViecCuaToi } from '../../lib/viecCuaToi.ts';
import { useSession } from '../../lib/session.tsx';
import { invalidate } from '../../lib/api.ts';
import { Empty, ErrorState, Skeleton } from '../../ui/ui.tsx';
import { HangTab } from '../../ui/HangTab.tsx';
import { useDienThoai } from '../../ui/TheDong.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { OChiNhanh, OMenuChon, docChiNhanhDaNho, nhoChiNhanh, type Branch } from '../../ui/Filters.tsx';
import { MenuDong, type MucMenu } from '../../ui/MenuDong.tsx';
import { CHIP_SOS, ChipBadgeLop, Nhan, lopSos } from '../../ui/Nhan.tsx';
import { PanelViec } from '../congViec/PanelViecLuoi.tsx';
import { lamTaiCho } from '../congViec/lamTaiCho.ts';
import { TenGiaoVien } from '../classes/TenGiaoVien.tsx';
import { GvcnLop } from '../../ui/GvcnLop.tsx';
import { chuDen } from '../classes/HvCu.tsx';
import { PhanTrang, usePhanTrang } from '../../ui/PhanTrang.tsx';
import { ChonLop, nhomLopToi, phuLop } from '../../ui/ChonLop.tsx';
import { ChonNguoi } from '../../ui/PeoplePicker.tsx';
import { ClassCreatePanel } from '../classes/ClassCreatePanel.tsx';
import { type TrangSos, type DongSos } from './BangSos.tsx';
import { PanelMotEm } from './PanelMotEm.tsx';
import type { WorkItem } from '../worklist/WorkList.tsx';
import { GocLichThi, khoangThang } from './GocLichThi.tsx';
import { CotLoc } from './CotLoc.tsx';
import { NganXuatDs } from './NganXuatDs.tsx';
import { GocPhanCongGv } from './GocPhanCongGv.tsx';
import { HopDoiNguoi } from '../platform/HopChuyenNguoi.tsx';
import { useThaoTacDongHocVien } from '../classes/thaoTacDongHocVien.tsx';
import { BangHvGon, BangSosGon, KHONG_QUYEN, TheHvGon, chuaCoPa, coPaQuaHan, type EmVai, type MoViec, type HvGon, type LopGon, type NhomLop, type NhomSos, type SosDong, type VaiBang, type ViecEm } from './DanhSachHvLop.tsx';
import { O_TRONG,
  NHAN_LOC_CASE, NHAN_LOC_KET_QUA, KIEU_KHOANG, TICH_SOS, THAM_SO_LOC_CU, badgeHienTheoVai, badgeLop, docLocThem, docTich, demTich, khopTich, nhomDangSos, nhomTatCa, catTheoNhom,
  khopLocThem, laViecCham, locThemBat, nhanKhoang, type BadgeLop, type KieuKhoang,
  PHAM_VI_NHAN, coDichLienKet, laVaiQuanLy, docGoc, docThamSoLoc, duongHocVienLop, khungCua, vaiXemHocVien, xemYThucTheoVai,
  type HangHv, type KhoaCotXuatDs, type LichThi, type LocHocVien, type NguCanhDs, type PhamVi, type ThemEm, type WorkScope, type VaiXemHocVien, type YThucDongHv,
  type ChipVai, XEM_TOI_KHI_XONG, laChiXepLich, soTenViet, tenGon, thangTrongKhoang, vaoLichThi, chuanHoaMaLop } from '@shared/domain/index.ts';
import { dich, t } from '@shared/i18n/index.ts';
/* TD-NGUOI-2: hộp mở bằng thao tác — mảnh riêng, tải khi mở (`ui/lazyHop.tsx`). */
const IntakePanel = lazyHop(() => import('./IntakePanel.tsx').then((x) => x.IntakePanel));
const PanelNhapDiemLop = lazyHop(() => import('../cham/PanelNhapDiemLop.tsx').then((x) => x.PanelNhapDiemLop));

/** Ô chọn gọn của dải lọc: cùng cao 32 px với chip (điện thoại 44 px). */
const SELECT_GON = 'field h-8 w-auto !py-0 text-sm max-sm:min-h-[44px] max-sm:w-full';

/** Một lớp của `GET /hoc-vien-lop` (server/src/classes/hocVienLop.ts → LopHocVienLop). */
export type LopTrenTrang = {
  id: number; code: string; programmeCode: string | null; programmeName: string | null; scoringMode: string | null;
  /** Lộ trình lớp Fast Track (LT1 / LT2 / RF); lớp thường không có (U14, PR-UXD). */
  route: string | null;
  branchId: number; branchName: string; studentCount: number; workScope: WorkScope;
  phase: string; phaseLabel?: string; currentWeek: number | null; totalWeeks: number | null; needsPlacement: boolean;
  missing: { key: string; label: string; who: string }[]; missingSkills: string[];
  gvcn: { id: number; name: string } | null; soCaseMo: number; tuanKetThuc: string | null;
  /** B4: yêu cầu chờ Quản lý duyệt (chỉ người duyệt được) và số em có việc đã quá hạn — badge `cho-duyet` / `qua-han`. */
  soChoDuyet: number; soEmQuaHan: number;
  viewer: { coTheSuaHocVien: boolean; coTheThemHocVien: boolean; coTheBaoCase: boolean; coTheGhiViPham: boolean; coTheNhapDiem: boolean; coTheChuyenTiep: boolean; coTheSuaThongTin?: boolean; coTheSuaThem?: boolean; /** N143 */ coTheChuyenLop?: boolean; coTheTamDung?: boolean };
  /** PR-LT: số em thật sự cần xếp lớp tiếp (Q9), số em lớp thường chưa có lộ trình tiếp theo (chỉ hai tuần cuối khoá, Q5). */
  canXepLop: number; soChuaLoTrinhTiep: number; nhacLoTrinh: boolean;
};
type TrangHocVienLop = {
  rows: LopTrenTrang[]; scopeEmpty: boolean;
  phamVi: { coThe: PhamVi[]; dangDung: PhamVi; chiNhanh: number | null; tvv: { dang: number | 'chua' | 'toi' | null; ds: { id: number; ten: string }[]; /** Đợt 77e: số HV của TVV đang lọc mà người xem đổi được TVV. */ doi: number } };
  dem: Record<LocHocVien, number>;
  hocVien: { id: number; classId: number; loc: LocHocVien[]; khung: 'ft' | 'thuong'; ten: string; ma: string; thieu?: string[]; them?: ThemEm; hang?: HangHv; tvv?: string | null; lich?: LichThi; choKq?: { cycleId: number; coTheNhap: boolean };
    ngaySinh?: string | null; dauVao?: number | null; target?: { so: number | null; kck: boolean }; yThuc?: YThucDongHv }[];
  /** Người xem có tạo được lớp MỚI ở chi nhánh nào không — không gắn với lớp đã tồn tại nào (điểm a rà soát cuối). */
  coTheTaoLop: boolean;
  /** HL-14: "+ Học viên" theo phạm vi, không theo kết quả ô tìm. */
  coTheThemHocVien: boolean;
  /** Số ở mục ⋯ "Lưu trữ" đầu trang (PR-LT, Q16). */
  demLuuTru: { lop: number; hv: number };
  /** N359 ③: lớp GV vừa bàn giao, còn xem được tới `den`. */
  lopChiXem: { id: number; code: string; den: string; conXem: boolean; soHv: number; gvcn: { id: number; name: string } | null }[];
  /** N368 ④: đang tìm — HV lớp khác cùng chi nhánh (GV), chỉ tên + lớp. */
  lopKhac?: { id: number; fullName: string; lop: string }[];
};

/** "Lưu trữ · {n} lớp · {m} HV" — bỏ phần số 0, cả hai 0 thì chỉ "Lưu trữ" (§3.6, G-12). */
function nhanLuuTru(dem: { lop: number; hv: number }): string {
  const phan = [dem.lop > 0 ? t('{n} lớp', { n: dem.lop }) : null, dem.hv > 0 ? t('{n} HV', { n: dem.hv }) : null].filter(Boolean);
  return phan.length ? `${t('Lưu trữ')} · ${phan.join(' · ')}` : t('Lưu trữ');
}


export default function StudentsPage() {
  const { session } = useSession();
  /* UI-HV-LOP-TVV (L1): mọi vai cùng bảng V5; TVV / CX thêm phạm vi theo vai, chip của vai, cột Phụ huynh, ⋯ theo vai. */
  return <TrangTheoLop vai={vaiXemHocVien(session?.roles)} />;
}

/** `GET /hoc-vien-lop/theo-vai` — phần trang TVV / CX dùng: tập chip (`chipHocVien`, cùng số Tổng quan) + một dòng mỗi em (kể cả Tạm dừng, chưa xếp lớp). */
type DongVai = EmVai & { id: number; ten: string; ma: string; tvv: string | null; lop: { id: number; code: string; ft: boolean; daRoi: boolean } | null };
type TrangVai = { ids: Record<Exclude<ChipVai, 'tat-ca'>, number[]>; rows: (Omit<DongVai, 'ft'>)[] };
/** Chip của vai (OV-10b) — "Đã thi · chờ kết quả" dùng chip chung của trang (cùng tập `loTrinhChoKetQuaThi`). Thiếu thông tin / Chờ chọn bước tiếp chỉ hiện khi có em. */
/* U04 (chủ SP 03/11): bỏ chip "Cần chú ý" với TVV (= mọi em). Link cũ `view=can-chu-y` → Tất cả. */
const CHIP_VAI_TRANG: Exclude<ChipVai, 'tat-ca' | 'da-thi' | 'can-chu-y'>[] = ['tam-dung', 'sap-thi', 'thieu_tt', 'cho-buoc-tiep'];
const CHIP_VAI_NHAN: Record<(typeof CHIP_VAI_TRANG)[number], { nhan: string; goiY: string }> = {
  'tam-dung': { nhan: t('Tạm dừng'), goiY: t('Đang Tạm dừng học.') },
  'sap-thi': { nhan: t('Sắp thi'), goiY: t('Dự kiến thi IELTS trong 6 tuần tới.') },
  thieu_tt: { nhan: t('Thiếu thông tin'), goiY: t('Hồ sơ còn thiếu thông tin cần để xếp lịch và theo dõi (không tính liên hệ).') },
  'cho-buoc-tiep': { nhan: t('Chờ bước tiếp'), goiY: t('Đã có kết quả thi thật, chờ chọn bước tiếp.') },
};
/** Phạm vi của vai: TVV "HV của tôi" (mặc định) · Chi nhánh; CX mọi chi nhánh (mặc định) · một chi nhánh. */
const PHAM_VI_VAI: Record<'tvv' | 'cx', PhamVi[]> = { tvv: ['cua-toi', 'chi-nhanh'], cx: ['tat-ca', 'chi-nhanh'] };


type Goc = 'tat-ca' | 'sos' | 'lich-thi' | 'phan-cong';
/** Việc gấp nhất trước: quá hạn → hạn sớm. */
const gapTruoc = (a: ViecEm, b: ViecEm) => Number(b.quaHan) - Number(a.quaHan) || (a.han ?? '9').localeCompare(b.han ?? '9');
const KN_NGAN: Record<string, string> = { listening: 'L', reading: 'R', writing: 'W', speaking: 'S' };
/** Việc Case ở Công việc → Panel một em (các việc khác giữ panel / hộp sẵn có). */
const VIEC_CASE = new Set(['xac_nhan_pa', 'ghi_ket_qua_pa', 'mini_test', 'no_plan', 'cause', 'ghi_nhan_xet']);
/** Lọc mức của chế độ Đang SOS (khu d): Tất cả · SOS 3 · SOS 2 · SOS 1 · PA quá hạn. */
/** Cột Xuất mặc định của chế độ Tất cả (khu d hộp Xuất): Tên · Email · Lớp · Target · Điểm · SOS · Ngày thi. */
const COT_XUAT_TAT_CA: KhoaCotXuatDs[] = ['ten', 'gmail', 'lop', 'target', 'diem', 'sos', 'lichThi'];

/**
 * HỌC VIÊN & LỚP (UI-HV-LOP, `thiet-ke/v5/dieu-chinh-cuoi.html` khu d + `10` mục 5) — danh sách GỌN nhiều lớp để lọc / tìm / hành động: mỗi em một dòng
 * (Học viên · Lộ trình · MT gần nhất · Xu hướng · Hỗ trợ · Ý thức · Lịch thi · Việc). Ba chế độ Tất cả · Đang SOS · Lịch thi (bỏ "Cần làm" — việc ở Công việc).
 * Không cột tick: "Xuất" lấy đúng phạm vi bộ lọc + chọn cột trong hộp. Mọi trạng thái nằm trên URL (tải lại / Back giữ chỗ đang đứng).
 * Việc của em lấy từ `/my-work` (cùng nguồn Công việc — một việc xong thì không nơi nào còn báo).
 */
function TrangTheoLop({ vai }: { vai: VaiXemHocVien | null }) {
  const admin = vai === 'admin';
  const laVai = vai === 'tvv' || vai === 'cx';
  const navigate = useNavigate();
  const { homNay } = useNgayNghiepVu();
  const { session } = useSession();
  const [params, setParams] = useSearchParams();
  const doc = docThamSoLoc(params.get('view'));
  /* Link cũ: `view=can-lam` / `qua-han` (Cần làm đã bỏ) → Tất cả + chip "Có việc quá hạn"; `cho-duyet` / `thieu_tt` → Tất cả. */
  const gocUrl = docGoc(params.get('view'), params.get('loc'));
  /* PC-GV-C: góc Phân công GV — QL, Quản trị, CX, Admin (N461; GV / TVV không thấy; máy chủ 403). */
  const coGocPc = laVaiQuanLy(session?.roles) || !!session?.roles?.some((r) => r === 'cx' || r === 'office_admin');
  /* N545: chỉ là BPXL thì như Admin, không có tab Đang SOS (mức SOS ở tab Tất cả, lọc ở cột bên trái); link `view=sos` mở Tất cả kèm đúng ô lọc SOS. */
  const chiBpxl = laChiXepLich(session?.roles), khongTabSos = admin || chiBpxl;
  const goc: Goc = gocUrl.goc === 'lich-thi' ? 'lich-thi' : gocUrl.goc === 'sos' && !khongTabSos ? 'sos' : gocUrl.goc === 'phan-cong' && coGocPc ? 'phan-cong' : 'tat-ca';
  /* Đợt 40c-1 (N493): các ô đang tích ở cột lọc. Link cũ (`qh`, `thi`, `loc`, `muc`, `view=` của Tổng quan, chuông) đọc ra đúng ô. */
  const tich = docTich(chiBpxl && gocUrl.goc === 'sos' ? 'sos' : goc, (k) => params.get(k));
  const sapXep = params.get('sx') === 'chu-y' ? 'chu-y' : 'lop';
  /* Link cũ có `lc` Case / PA · `lk` kỹ năng · `lq` kết quả · `ltu`–`lden` tuần thi vẫn lọc (máy chủ gắn nhãn khi có, `them=1`), hiện một chip để bỏ. */
  const locThem = docLocThem((k) => params.get(k));
  const kieuKhoang = (KIEU_KHOANG as readonly string[]).includes(params.get('lkieu') ?? '') ? params.get('lkieu') as KieuKhoang : 'tuy-chon';
  const q = params.get('q') ?? '';
  const cnUrl = params.get('cn') ?? params.get('branchId');
  const branchId = cnUrl ? Number(cnUrl) : null;
  /* Góc Phân công còn nháp có thể giữ việc đổi chi nhánh lại ("Ở lại") → chỉ nhớ khi URL đã đổi thật. */
  const lopLoc = useRef<{ id: number; code: string } | null>(null);   // lớp đang lọc rời danh sách (HV cuối vừa chuyển đi, chữ tìm không khớp) thì ô vẫn ghi mã lớp, không "—"
  const chiNhanhCho = useRef<number | null>(null);
  useEffect(() => {
    if (branchId === null || chiNhanhCho.current !== branchId) return;
    chiNhanhCho.current = null;
    nhoChiNhanh(session?.user?.id, branchId);
  }, [branchId, session?.user?.id]);
  const tuLienKet = useRef(coDichLienKet(params)).current;
  const daNho = tuLienKet ? null : docChiNhanhDaNho(session?.user?.id);
  const phamViUrl = params.get('phamVi');
  const chiLop = params.get('classId') ? Number(params.get('classId')) : null;
  /* HV-LOC-TVV (chủ SP 28/11): ô "TVV ▾" đầu trang — URL `tvv` (`toi` · id · `-` chưa có TVV · `tat-ca`; tên = link cũ), MÁY CHỦ lọc mọi tab (trang, SOS, theo vai, Lịch thi). */
  const tvvUrl = params.get('tvv');
  const lopToi = useMemo(() => new Set((session?.assignments ?? []).map((x) => x.classId)), [session?.assignments]);
  const khungUrl = params.get('khung');
  /* N493: ba lựa chọn, mặc định Tất cả — URL `khung`, không có thì lần chọn trong phiên. */
  const khungMuon = laKhung(khungUrl) ? khungUrl : docKhungDaNho();
  const [draftQ, setDraftQ] = useState(q);
  /* + Thêm học viên: false = đóng · null = không lớp mặc định · lớp = mở từ ⋯ hàng lớp / dải lớp (lớp điền sẵn). */
  const [them, setThem] = useState<false | { id: number; code: string } | null>(false);
  const [taoLop, setTaoLop] = useState(false);
  const [doiTvv, setDoiTvv] = useState<number | null>(null);
  const dienThoai = useDienThoai();
  /* 375 (B26): chip lọc gom vào nút "Lọc". */
  const [moLoc, setMoLoc] = useState(false);

  const setParam = useCallback((patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      if (v === null || v === '') next.delete(k); else next.set(k, v);
    }
    setParams(next, { replace: true });
  }, [params, setParams]);

  /* K4-L04 (cách của Lưu trữ): `q` đổi từ ngoài (menu, Back, link) → ô tìm theo; `q` do chính ô đẩy lên thì không đè chữ đang gõ tiếp. */
  const qDaGui = useRef(q);
  useEffect(() => { if (q !== qDaGui.current) { qDaGui.current = q; setDraftQ(q); } }, [q]);
  useEffect(() => {
    const h = setTimeout(() => { if (draftQ !== q) { qDaGui.current = draftQ; setParam({ q: draftQ || null }); } }, 300);
    return () => clearTimeout(h);
  }, [draftQ, q, setParam]);

  const canNhan = locThemBat(locThem);
  const qs = useMemo(() => duongHocVienLop(params, { tuLienKet, daNho }), [q, phamViUrl, branchId, daNho, tuLienKet, canNhan, tvvUrl]);   // eslint-disable-line react-hooks/exhaustive-deps
  /* giuCu (HV-LOC): gõ tìm / bật lọc đổi `qs` — giữ trang cũ tới khi bản mới về, không gỡ ô tìm đang gõ. */
  /* Đang SOS (Admin, BPXL không có chế độ này). Vào trang ĐÃ ở tab SOS (link Tổng quan / hồ sơ lớp): bảng đi CÙNG request trang (`kem=sos`, TURSO-1211 — máy chủ
     dùng lại lượt / điểm vừa nạp). Vào tab khác: chỉ SỐ trên tab (`kem=sos-dem` — em · lớp · FT · TVV, cùng tập dòng bảng); bảng tải riêng `goc=sos` khi
     chuyển sang tab (TD-QUET: trang không mở tab bớt QL ~1,3 K · CX ~2,7 K dòng). `null` = không xem được Case. */
  const vaoTabSos = useState(goc === 'sos')[0];
  type DongDem = Pick<DongSos, 'studentId' | 'classId' | 'ft' | 'tvv' | 'sosLevel' | 'kyNang' | 'tam'>;
  const trang = useApi<TrangHocVienLop & { sos?: TrangSos | null; sosDem?: { rows: DongDem[] } | null; /** Admin, BPXL: chỉ mức SOS từng HV, không xem bảng Đang SOS (ý 87 Đợt 61, N539 ⑮). */ sosMuc?: { rows: DongDem[] } }>(
    'chuyenDen' in doc ? null : `${qs}&kem=${vaoTabSos ? 'sos' : 'sos-dem'}`, [], { giuCu: true });
  const branches = useApi<Branch[]>('/ref/branches');
  const data = trang.data;
  const khongXemSos = data?.sos === null || data?.sosDem === null;
  const bangSos = useApi<TrangSos>(vaoTabSos || goc !== 'sos' || admin || 'chuyenDen' in doc || !data || khongXemSos ? null : `${qs}&goc=sos`, [], { giuCu: true });
  const sos = vaoTabSos ? { data: data?.sos ?? null, cu: trang.cu, khongXem: khongXemSos }
    : { data: bangSos.data ?? null, cu: bangSos.cu, khongXem: khongXemSos };   // lỗi tải trang: báo một lần ở đầu trang (`trang.error`)
  const demSos: readonly DongDem[] | null = data?.sos ? data.sos.rows : data?.sosDem ? data.sosDem.rows : null;
  /* Cột "Việc của tôi" + chip "Có việc quá hạn" (U04-5, chủ SP 03/11 khuya): CHỈ việc của người đang xem — cùng nguồn badge Công việc (`/my-work`). Chờ trang tải xong mới gọi. */
  const duongViec = useDuongViecCuaToi();   // DEM-VIEC: đúng đường badge (đã nạp — 0 request)
  const coViec = !!duongViec;   // AU-GON B2-08: cùng cờ badge Công việc — vai không có Công việc thì không gọi `/my-work` (trước: 403 + chip "!")
  const work = useApi<{ dong: WorkItem[] }>('chuyenDen' in doc || !data || !coViec ? null : duongViec, [duongViec]);
  /* TVV / CX: tập chip + dòng theo vai — CÙNG phạm vi trang: gửi đúng tham số phạm vi của `qs`, máy chủ chọn bằng cùng hàm (`theoTrang=1`), nên gọi SONG SONG
     với `/hoc-vien-lop` (TD-NGUOI; trước: chờ trang về). Không gửi `q` / `them`: gõ tìm không tải lại danh sách theo vai. */
  const thamSoTrang = new URLSearchParams(qs.slice(qs.indexOf('?') + 1));
  const duongVai = !laVai || 'chuyenDen' in doc ? null : `/hoc-vien-lop/theo-vai?${new URLSearchParams([['theoTrang', '1'],
    ...['phamVi', 'branchId', 'cnNho', 'tvv'].flatMap((k) => (thamSoTrang.get(k) ? [[k, thamSoTrang.get(k)!]] : []))])}`;
  const theoVai = useApi<TrangVai>(duongVai, [duongVai]);
  const [panelEm, setPanelEm] = useState<{ id: number; caseMo: number | null } | null>(null);
  const [viecMo, setViecMo] = useState<{ ds: WorkItem[]; i: number } | null>(null);
  /* Bấm chip việc = làm tại chỗ như góc Cần làm cũ: Case → Panel một em · việc làm được trong panel → PanelViec (GD-13a: "Việc tiếp" đi hết việc cùng loại
     làm được trong panel) · còn lại → trang của việc. */
  const moViec: MoViec = (it, ds) => {
    if (VIEC_CASE.has(it.group) && it.caseId && it.studentId) setPanelEm({ id: it.studentId, caseMo: it.caseId });
    else if (lamTaiCho(it)) { const tiep = (ds ?? [it]).filter(lamTaiCho); setViecMo({ ds: tiep, i: Math.max(0, tiep.indexOf(it)) }); }
    else navigate(it.href);
  };
  /* Tuyến SOS (dòng mở ở Đang SOS): panel việc chính của lượt, như dòng "SOS · Phối hợp" trong panel Case (`NganCase`). */
  const moTuyen = (r: DongSos) => setViecMo({ i: 0, ds: [{ key: `sos_cha:${r.attemptId}`, group: 'phoi_hop_sos', attemptId: r.attemptId, tieuDe: `SOS · ${r.ten}`, studentId: r.studentId, studentName: r.ten,
    classId: r.classId, classCode: r.classCode, due: null, mine: false, ownerId: null, owner: null, urgency: 'normal' } as unknown as WorkItem] });
  const lamMoi = () => { invalidate('/my-work'); invalidate('/hoc-vien-lop'); trang.reload(); work.reload(); theoVai.reload(); };
  /* Đợt 10 việc 8: ⋯ của mọi dòng dùng MỘT hook ở trang — danh sách tải lại, dòng mất (Chuyển lớp "Ngay hôm nay", Thôi học) thì panel vẫn còn. Lớp + quyền: từng dòng tự truyền. */
  const thaoTac = useThaoTacDongHocVien({ laLopThuong: false, quyen: KHONG_QUYEN, onDone: lamMoi });
  const [xuat, setXuat] = useState(false);
  const [idsLichThi, setIdsLichThi] = useState<number[]>([]);

  /*
   * TVV / CX: em trong tập chip mà danh sách lớp không có (Tạm dừng, chưa xếp lớp, lớp không còn em đang học của mình) thêm vào cuối — "Tất cả" = mọi em
   * chưa lưu trữ của vai, cùng số ô Tổng quan. Lớp của các em đó (ngoài `rows`) chỉ có mã để mở Hồ sơ lớp.
   */
  const vaiTrang = useMemo(() => {
    if (!theoVai.data) return null;
    const em = new Map<number, EmVai>(theoVai.data.rows.map((d) => [d.id, { ...d, ft: d.lop?.ft ?? true }]));
    const co = new Set((data?.hocVien ?? []).map((h) => h.id));
    const ql = q.trim().toLowerCase();
    const them = theoVai.data.rows.filter((d) => !co.has(d.id) && d.status !== 'finished'   // U04-3: em Kết thúc học không trong danh sách
      && (!ql || d.ten.toLowerCase().includes(ql) || d.ma.toLowerCase().includes(ql) || (d.lop?.code ?? '').toLowerCase().includes(ql)));
    const tap = Object.fromEntries(Object.entries(theoVai.data.ids).map(([k, v]) => [k, new Set(v)])) as Record<string, Set<number>>;
    return { em, them, tap };
  }, [theoVai.data, data, q]);
  const lop = useMemo(() => {
    const m = new Map<number, LopGon & Partial<LopTrenTrang>>((data?.rows ?? []).map((c) => [c.id, c]));
    for (const d of vaiTrang?.them ?? []) if (d.lop && !m.has(d.lop.id)) {
      m.set(d.lop.id, { id: d.lop.id, code: d.lop.code, programmeName: null, scoringMode: d.lop.ft ? null : 'ratio', viewer: { coTheSuaHocVien: false, coTheThemHocVien: false, coTheBaoCase: false, coTheGhiViPham: false, coTheNhapDiem: false, coTheChuyenTiep: false } });
    }
    return m;
  }, [data, vaiTrang]);
  const dsEm = useMemo((): TrangHocVienLop['hocVien'] => [...(data?.hocVien ?? []), ...(vaiTrang?.them ?? []).map((d) => ({
    id: d.id, classId: d.lop?.id ?? 0, loc: ['tat-ca'] as LocHocVien[], khung: d.lop && !d.lop.ft ? 'thuong' as const : 'ft' as const, ten: d.ten, ma: d.ma, tvv: d.tvv,
  }))], [data, vaiTrang]);
  const moEm = (id: number) => setPanelEm({ id, caseMo: null });
  const vaiBang: VaiBang | undefined = vaiTrang ? { em: vaiTrang.em, coViec, onMoEm: moEm } : undefined;
  /*
   * Việc theo em, gấp nhất trước (quá hạn → hạn sớm). Việc nhiều em (`emIds`) tính cho từng em.
   * U04-5: mọi vai chỉ việc CỦA MÌNH (`mine`) — ô Việc, dải dưới hàng, chip "Có việc quá hạn", "Cần chú ý trước" cùng nguồn này.
   */
  const viec = useMemo(() => {
    const m = new Map<number, ViecEm[]>();
    for (const it of (work.data?.dong ?? []).flatMap((x) => (x.con?.length ? x.con : [x]))) {
      if (!it.mine) continue;
      const v: ViecEm = { chu: it.tieuDe, han: it.due, quaHan: it.urgency === 'overdue', it };
      for (const id of it.studentId !== null ? [it.studentId] : it.emIds ?? []) m.set(id, [...(m.get(id) ?? []), v]);
    }
    for (const ds of m.values()) ds.sort(gapTruoc);
    return m;
  }, [work.data]);
  /* N550: lớp đã kết thúc quá hạn xem ở lại khi `/my-work` còn việc của tôi ở lớp đó (như "Lớp của tôi"); còn việc thì không ghi ngày. */
  const lopTungDay = useMemo(() => {
    const conViec = new Set((work.data?.dong ?? []).flatMap((x) => (x.con?.length ? x.con : [x])).filter((x) => x.mine).map((x) => x.classId));
    return (data?.lopChiXem ?? []).filter((l) => l.conXem || conViec.has(l.id)).map((l) => (conViec.has(l.id) ? { ...l, den: XEM_TOI_KHI_XONG } : l));
  }, [data?.lopChiXem, work.data]);
  /*
   * Ô Việc của em: chỉ việc gắn em (hoặc không gắn lớp). Việc CẤP LỚP (Nhập điểm cả lớp, Phối hợp SOS…) không hiện trên hàng lớp nữa (chủ SP 28/10) —
   * làm ở Công việc / Hồ sơ lớp; chip tình trạng của hàng lớp ("n bài chờ chấm"…) là lối vào. `viec` (trên) vẫn tính cho chip "Có việc quá hạn", "Cần chú ý trước".
   */
  const viecHien = useMemo(() => {
    const em = new Map<number, ViecEm[]>();
    for (const [id, ds] of viec) em.set(id, ds.filter((v) => v.it.studentId !== null || v.it.classId === null));
    return em;
  }, [viec]);

  /* N186 (chủ SP 10/12): bỏ chip "Case · n / Ý thức · n" ở hàng lớp — chỉ mở được việc đầu, không bao quát; việc của lớp ở Công việc + dải Việc cần làm trong hồ sơ lớp. */

  /* Chương trình (Fast Track · Lớp thường) chỉ có nghĩa khi phạm vi có cả hai loại lớp. */
  const soLopTheoKhung = { ft: 0, thuong: 0 };
  for (const c of data?.rows ?? []) soLopTheoKhung[khungCua(c.scoringMode)] += 1;
  const coHaiKhung = soLopTheoKhung.ft > 0 && soLopTheoKhung.thuong > 0;
  /* Chỉ một loại lớp thì không có đoạn chọn. */
  const khung = coHaiKhung ? khungMuon ?? 'tat-ca' : 'tat-ca';
  /* Mức SOS của dòng = cùng tập với tab Đang SOS (cả HV lớp thường); vai không xem Case thì theo bài gần nhất. */
  const mucSos = demSos ?? data?.sosMuc?.rows ?? null;
  const sosTheoEm = useMemo(() => mucSos && new Map(mucSos.map((r) => [r.studentId, { muc: r.sosLevel, kyNang: r.kyNang, tam: r.tam }])), [mucSos]);
  const oSos = (h: HvGon): SosDong | undefined => (sosTheoEm ? sosTheoEm.get(h.id) : h.hang?.hoTro.sos ? { muc: h.hang.hoTro.sos, kyNang: h.hang.hoTro.kyNang } : undefined);
  const sosCua = (h: HvGon) => oSos(h)?.muc ?? null;
  const thangNay = homNay.slice(0, 7);
  const thiThangNay = (h: HvGon) => !!h.lich?.ngay && h.lich.ngay.slice(0, 7) === thangNay;   // P4: thi thật trong tháng này (đã chốt / đã thi)
  /* Ô tích Có việc / Quá hạn đếm đúng việc hiện ở cột Việc của bạn (không kể việc chấm — chủ SP 29/11). */
  const viecCot = (h: { id: number }) => (viecHien.get(h.id) ?? []).filter((v) => !laViecCham(v.it));
  const coQuaHan = (h: { id: number }) => viecCot(h).some((v) => v.quaHan);
  const thuTuLop = new Map((data?.rows ?? []).map((c, i) => [c.id, i]));
  const thuTu = (classId: number) => thuTuLop.get(classId) ?? Number.MAX_SAFE_INTEGER;   // em ngoài danh sách lớp (TVV / CX) xếp cuối
  /* Danh sách gốc theo phạm vi + chương trình + lớp (chưa chip) — số trên chip đếm trên đây. */
  const batThem = locThemBat(locThem);
  /* "Cần chú ý trước" (giữ từ bảng cũ): việc quá hạn → SOS cao → còn lại; mặc định theo lớp rồi tên. */
  const chuY = (h: HvGon) => (coQuaHan(h) ? 10 : 0) + (sosCua(h) ?? 0);
  /* K4-L13: `truocKhung` = danh sách chưa lọc loại lớp — số ở Tất cả · Fast Track · Lớp thường đếm trên đó. */
  const truocKhung = useMemo(() => dsEm
    .filter((h) => (!chiLop || h.classId === chiLop) && (!batThem || khopLocThem(h.them, locThem)))
    .sort((a, b) => (sapXep === 'chu-y' ? chuY(b) - chuY(a) : 0) || thuTu(a.classId) - thuTu(b.classId)
      || soTenViet(a.ten, b.ten)),
  [dsEm, chiLop, batThem, params, sapXep, viecHien, sosTheoEm]);   // eslint-disable-line react-hooks/exhaustive-deps
  const goc0 = useMemo(() => (khung === 'tat-ca' ? truocKhung : truocKhung.filter((h) => h.khung === khung)), [truocKhung, khung]);
  const coChipVai = (h: { id: number }, k: string) => !!vaiTrang?.tap[k]?.has(h.id);
  /* Ô tích của Tất cả; TVV / CX thêm nhóm Hồ sơ (chip của vai, cùng tập ô Tổng quan). */
  const hoiViec = coViec ? { coViec: (h: { id: number }) => viecCot(h).length > 0, quaHan: coQuaHan } : null;
  const nhomLoc = nhomTatCa<HvGon & { loc: LocHocVien[] }>({
    sos: sosCua, yThuc: xemYThucTheoVai(session?.roles) ? (h) => !!h.yThuc : null, viec: hoiViec,
    thiThangNay, choKq: (h) => h.loc.includes('da-thi'), chuaLich: (h) => h.khung === 'ft' && h.lich?.trangThai === 'chua-co',
    hoSo: laVai ? CHIP_VAI_TRANG.map((k) => ({ k, ...CHIP_VAI_NHAN[k], co: (h) => coChipVai(h, k) })) : undefined,
  });
  const hvLoc = goc0.filter((h) => khopTich(h, nhomLoc, tich));

  const trongLoc = (classId: number, ft: boolean) => (!chiLop || classId === chiLop) && (khung === 'tat-ca' || (ft ? 'ft' : 'thuong') === khung);
  const sosTat = (sos.data?.rows ?? []).filter((r) => trongLoc(r.classId, r.ft));
  const soSos = mucSos ? soEm(mucSos.filter((r) => trongLoc(r.classId, r.ft)).map((r) => ({ id: r.studentId }))) : null;
  /* PR-18 (chủ SP 17/12): xếp theo lớp (cùng `thuTu` với tab Tất cả, em ngoài danh sách lớp cuối) → mức SOS cao trước → tên. Máy chủ chỉ xếp mức → tên. */
  const theoHv = (f: (h: { id: number }) => boolean) => (r: DongSos) => f({ id: r.studentId });
  const nhomLocSos = nhomDangSos<DongSos>({ sos: (r) => r.sosLevel, chuaPa: chuaCoPa, paQua: coPaQuaHan, viec: hoiViec && { coViec: theoHv(hoiViec.coViec), quaHan: theoHv(hoiViec.quaHan) } });
  const sosRows = sosTat.filter((r) => khopTich(r, nhomLocSos, tich))
    .sort((a, b) => thuTu(a.classId) - thuTu(b.classId) || (b.sosLevel ?? 0) - (a.sosLevel ?? 0) || soTenViet(a.ten, b.ten));
  const hangTheoEm = useMemo(() => new Map((data?.hocVien ?? []).map((h) => [h.id, h.hang])), [data]);

  /* Số trên tab Lịch thi = "Tất cả" của chính chế độ đó (luật cùng số liệu cùng nguồn; mockup v16: tab 11 = Tất cả 11): em có tháng thi trong khoảng đang xem + em Fast Track chưa có tháng thi (luôn ở danh sách Lịch thi). */
  const [tuThang, denThang] = khoangThang(params.get('thang'), homNay);
  const thangLich = thangTrongKhoang(tuThang, denThang);   // PR-18 (K4-13): cùng `vaoLichThi` với hàng GET /hoc-vien-lop/lich-thi (chip "Tất cả")
  const demLich = new Set(goc0.filter((h) => !!h.lich && vaoLichThi(h.lich, h.khung === 'ft', thangLich)).map((h) => h.id)).size;

  const khoaMo = [goc, q, khung, chiLop, tvvUrl, branchId, phamViUrl, ...['lc', 'lk', 'lq', 'ltu', 'lden'].map((k) => params.get(k))].join('|');
  const khoaLoc = [khoaMo, sapXep, ...tich].join('|');
  /*
   * HV-LOP-SUA (chủ SP 27/10, mockup `hoc-vien-lop.html`): Tất cả = danh sách THEO LỚP — hàng lớp rồi HV của lớp. Không lọc gì thì hiện cả lớp chưa có em
   * (để còn ⋯ + Học viên / Nhập điểm); có lọc thì chỉ lớp có em khớp. Lớp mở: `mo` trên URL; chưa có → MỌI lớp gập (chủ SP 28/10: không tự mở lớp đầu); đang lọc / tìm thì mở lớp có em khớp (kết quả lọc phải thấy được).
   */
  /* Ô đang lọc của trang con. Ba mức SOS tích đủ hay bỏ hết đều là xem mọi mức. */
  const oDangTich = (goc === 'sos' ? nhomLocSos : nhomLoc).flatMap((n) => n.muc.map((m) => ({ k: m.k, nhan: m.nhan }))).filter((m) => tich.has(m.k));
  const duMuc = goc === 'sos' && TICH_SOS.every((k) => tich.has(k));
  const oLoc = duMuc ? oDangTich.filter((m) => !(TICH_SOS as readonly string[]).includes(m.k)) : oDangTich;
  const dangLoc = !!(q.trim() || oLoc.length || batThem || chiLop);
  /* Ô TVV là góc nhìn (như ô Xem cũ), không phải bộ lọc "Bỏ lọc" xoá; đang chọn một TVV / Chưa có (hoặc "Tôi" trong một chi nhánh) thì vẫn ẩn lớp không có em khớp. */
  const tvvDang = data?.phamVi.tvv.dang ?? null;
  const locTvvBat = tvvDang !== null && data?.phamVi.dangDung !== 'cua-toi';
  const anLopRong = dangLoc || locTvvBat;
  /* K4-L05: đang tìm / chọn lớp (không tích lọc, không lọc TVV) thì lớp chưa có HV khớp mã vẫn hiện hàng "0 HV", sau các lớp có HV khớp. */
  const qMa = chuanHoaMaLop(q.trim());
  const lopRongKhop = !(oLoc.length || batThem || locTvvBat) && (q.trim() || chiLop)
    ? (data?.rows ?? []).filter((c) => c.studentCount === 0 && (!chiLop || c.id === chiLop) && (!q.trim() || (!!qMa && chuanHoaMaLop(c.code).includes(qMa)))) : [];
  const nhomLop = useMemo(() => {
    const m = new Map<number, HvGon[]>();
    if (!anLopRong) for (const c of data?.rows ?? []) if (khung === 'tat-ca' || khungCua(c.scoringMode) === khung) m.set(c.id, []);
    for (const h of hvLoc) m.set(h.classId, [...(m.get(h.classId) ?? []), h]);
    for (const c of lopRongKhop) if ((khung === 'tat-ca' || khungCua(c.scoringMode) === khung) && !m.has(c.id)) m.set(c.id, []);
    return [...m].map(([id, hv]) => ({ id, hv }));
  }, [hvLoc, anLopRong, data, khung]);   // eslint-disable-line react-hooks/exhaustive-deps
  const moUrl = params.get('mo');
  /* Chip lọc bật: lớp vẫn gập, hàng lớp ghi "3/7 HV khớp" (mockup A0); riêng ô tìm thì lớp có kết quả tự mở (khu C). */
  const moSet = new Set(moUrl !== null ? moUrl.split(',').map(Number) : q.trim() ? nhomLop.map((g) => g.id) : []);
  const doiMo = (id: number) => { const s2 = new Set(moSet); if (s2.has(id)) s2.delete(id); else s2.add(id); setParam({ mo: [...s2].join(',') || '-' }); };
  /* Đổi phạm vi, lớp, chữ tìm → về cách mở mặc định (không giữ lớp gập của bộ lọc trước làm "mất" em vừa lọc ra). Tích ô thì lớp đang mở vẫn mở. Lần đầu (Back / tải lại) giữ `mo` của URL. */
  const khoaTruoc = useRef(khoaMo), giuMo = useRef(false);
  useEffect(() => {
    if (khoaTruoc.current === khoaMo) return;
    khoaTruoc.current = khoaMo;
    if (giuMo.current) { giuMo.current = false; return; }   // vừa bấm số SOS ở dòng lớp: `mo` của lần bấm đó giữ
    if (['mo', 'gap', 'moThang'].some((k) => params.get(k) !== null)) setParam({ mo: null, gap: null, moThang: null });
  }, [khoaMo]);   // eslint-disable-line react-hooks/exhaustive-deps
  /* Đang SOS theo lớp (N493): lớp mở sẵn, lớp đang gập ghi ở `gap` trên URL. */
  const gapSet = new Set((params.get('gap') ?? '').split(',').filter(Boolean).map(Number));
  const lopSosDs = [...new Set(sosRows.map((r) => r.classId))].map((k) => ({ k, mo: !gapSet.has(k), ds: sosRows.filter((r) => r.classId === k) }));
  /* Phân trang theo LỚP ở Tất cả (việc / em của một lớp không bị tách trang), theo HV của lớp đang mở ở Đang SOS. */
  const pt = usePhanTrang(goc === 'tat-ca' ? nhomLop.length : goc === 'sos' ? sosRows.filter((r) => !gapSet.has(r.classId)).length : 0, khoaLoc, goc === 'tat-ca' ? t('lớp') : t('HV'), undefined, { co: [20, 50], macDinh: 20, khoa: 'hvl' });

  const pv = data?.phamVi;
  const lopDangLoc = chiLop ? lop.get(chiLop) : null;
  const tenCn = pv?.dangDung === 'chi-nhanh' ? (branches.data ?? []).find((b) => b.id === pv.chiNhanh)?.name ?? null : null;
  /* L2-L09: tìm trong "HV của tôi" không thấy ai → câu nói đúng phạm vi, có lối tìm rộng (chỉ có HV của tôi: không nút). */
  const timHetToi = tvvDang === 'toi' && !!q.trim() && dsEm.length === 0;
  const xemRongHon = !!pv && (pv.dangDung !== 'cua-toi' || pv.coThe.some((v) => v !== 'cua-toi'));
  const cnTim = tenCn ?? (branches.data?.length === 1 ? branches.data[0].name : null);
  const dsHocVien: NguCanhDs = { loai: 'hoc-vien', nhan: t('Danh sách học sinh'), ids: goc === 'sos' ? sosRows.map((r) => r.studentId) : hvLoc.map((h) => h.id) };
  /* L5 (PTA 24/10): số trên trang = dòng đang thấy — tab, dải, phân trang VÀ Xuất. */
  const idsXuat = goc === 'tat-ca' || goc === 'phan-cong' ? [...new Set(hvLoc.map((h) => h.id))]
    : goc === 'sos' ? [...new Set(sosRows.map((r) => r.studentId))] : idsLichThi;
  const chuLocThem = [...locThem.case.map((k) => t(NHAN_LOC_CASE[k])), ...locThem.kn.map((k) => KN_NGAN[k]), ...locThem.kq.map((k) => t(NHAN_LOC_KET_QUA[k])),
    locThem.tu && locThem.den ? nhanKhoang({ kieu: kieuKhoang, tu: locThem.tu, den: locThem.den }).chinh : null];
  const tenTvv = tvvDang === 'toi' ? t('HV của tôi') : tvvDang === 'chua' ? t('Chưa có TVV') : tvvDang !== null ? `${t('TVV')} ${data?.phamVi.tvv.ds.find((x) => x.id === tvvDang)?.ten ?? ''}`.trim() : null;
  const boLocXuat = [tenCn, khung === 'ft' ? 'Fast Track' : khung === 'thuong' ? t('Lớp thường') : null, lopDangLoc?.code ?? null, tenTvv, q.trim() ? `“${q.trim()}”` : null,
    goc === 'sos' ? t('Đang SOS') : goc === 'lich-thi' ? t('Lịch thi') : null,
    ...(goc === 'tat-ca' || goc === 'sos' ? oLoc.map((m) => m.nhan) : []), ...(goc === 'tat-ca' ? chuLocThem : [])].filter(Boolean).join(' · ') || t('Tất cả');
  const BO_LOC_THEM = { lt: null, lc: null, lk: null, lq: null, ltu: null, lden: null, lkieu: null };
  /* K4-L02: "Cả chi nhánh" / "Tất cả" = cả phạm vi đang xem, không theo ô tìm, ô TVV. Danh sách đang hiện đã bị hai ô đó thu hẹp → mở hộp Xuất mới đọc lại. */
  const locHep = !!q.trim() || (tvvDang !== null && pv?.dangDung !== 'cua-toi');
  const thamSoCa = !xuat || !locHep || !pv ? null : [['phamVi', pv.dangDung], ...(pv.chiNhanh ? [['branchId', String(pv.chiNhanh)]] : []), ...(pv.dangDung === 'cua-toi' ? [] : [['tvv', 'tat-ca']])];
  const duongCa = thamSoCa && `/hoc-vien-lop?${new URLSearchParams(thamSoCa)}`;
  const duongCaVai = thamSoCa && laVai ? `/hoc-vien-lop/theo-vai?${new URLSearchParams([['theoTrang', '1'], ...thamSoCa])}` : null;
  const caLai = useApi<TrangHocVienLop>(duongCa, [duongCa]);
  const caVai = useApi<TrangVai>(duongCaVai, [duongCaVai]);
  const idsCa = !locHep ? dsEm.map((h) => h.id)
    : caLai.data && (!laVai || caVai.data) ? [...caLai.data.hocVien.map((h) => h.id), ...(caVai.data?.rows ?? []).filter((d) => d.status !== 'finished').map((d) => d.id)] : null;
  const caXuat = { nhan: tenCn ? t('Cả chi nhánh') : t('Tất cả'), ids: idsCa && [...new Set(idsCa)], loi: (caLai.error ?? caVai.error)?.message, taiLai: () => { caLai.reload(); caVai.reload(); } };

  /* Mỗi trang con một bộ ô tích: đổi trang con là về mặc định của trang đó. */
  const BO_TICH: Record<string, null> = { tich: null, ...Object.fromEntries(THAM_SO_LOC_CU.map((k) => [k, null])) };
  const doiGoc = (g: Goc) => setParam({ view: g === 'tat-ca' ? null : g, ...BO_TICH });
  const datTich = (k: string) => {
    if (k in choTich && work.error) work.reload();
    const s2 = new Set(tich); if (s2.has(k)) s2.delete(k); else s2.add(k);
    setParam({ ...BO_TICH, view: goc === 'tat-ca' ? null : goc, tich: [...s2].join(',') || '-' });
  };
  const choTich: Record<string, string> = !coViec || work.data ? {} : Object.fromEntries(['co-viec', 'qua-han'].map((k) => [k, work.error ? '!' : '…']));

  /* GD-13c (⑥ K6b, R6.6): Phân công GV là MỘT chi nhánh — vai xem nhiều chi nhánh (Quản trị) mở tab thì vào thẳng chi nhánh gần nhất (nhớ ở `nhoChiNhanh`,
     chưa có thì chi nhánh đầu) thay màn "Chọn chi nhánh"; đổi ở ô Xem như các tab khác. */
  const canVaoCn = goc === 'phan-cong' && !!pv && pv.dangDung !== 'chi-nhanh' && pv.coThe.includes('chi-nhanh');
  const cnGanNhat = canVaoCn && branches.data?.length
    ? (() => { const nho = docChiNhanhDaNho(session?.user?.id); return branches.data.find((b) => b.id === nho)?.id ?? branches.data[0].id; })() : null;
  useEffect(() => { if (cnGanNhat !== null) setParam({ phamVi: 'chi-nhanh', cn: String(cnGanNhat), branchId: null }); }, [cnGanNhat]);   // eslint-disable-line react-hooks/exhaustive-deps

  if ('chuyenDen' in doc) return <Navigate to={`${doc.chuyenDen}${branchId ? `?cn=${branchId}` : ''}`} replace />;

  /* TVV / CX: chỉ phạm vi của vai (đang dùng phạm vi khác qua link cũ thì vẫn hiện để đổi được). */
  const coThePv = !pv ? [] : !laVai ? pv.coThe : pv.coThe.filter((v) => PHAM_VI_VAI[vai as 'tvv' | 'cx'].includes(v) || v === pv.dangDung);
  /* K4-L13: số của mỗi nút = số lớp hiện khi bấm nút đó (cùng bộ lọc). Lịch thi, Phân công GV có danh sách riêng ở trang con → không ghi số. */
  const lopHienSo = goc === 'tat-ca' ? (anLopRong ? [...truocKhung.filter((h) => khopTich(h, nhomLoc, tich)).map((h) => h.classId), ...lopRongKhop.map((c) => c.id)] : (data?.rows ?? []).map((c) => c.id))
    : goc === 'sos' && sos.data ? sos.data.rows.filter((r) => (!chiLop || r.classId === chiLop) && khopTich(r, nhomLocSos, tich)).map((r) => r.classId) : null;
  const soHien = lopHienSo && { ft: 0, thuong: 0 };
  if (soHien) { const co = new Set(lopHienSo); for (const c of data?.rows ?? []) if (co.has(c.id)) soHien[khungCua(c.scoringMode)] += 1; }
  const chonKhung = coHaiKhung && (
    <span role="group" aria-label={t('Loại lớp')} className="doan">
      {([['tat-ca', t('Tất cả')], ['ft', dienThoai ? 'FT' : 'Fast Track'], ['thuong', t('Lớp thường')]] as const).map(([k, nhan]) => (
        <button key={k} type="button" aria-pressed={khung === k} onClick={() => { if (khung !== k) { nhoKhung(k); setParam({ khung: k }); } }}>
          {nhan}{soHien && <b className="tabular-nums">{k === 'tat-ca' ? soHien.ft + soHien.thuong : soHien[k]}</b>}
        </button>
      ))}
    </span>
  );
  /*
   * G1 (N32 ①) → HV-LOC-TVV (chủ SP 28/11, PTA chốt [XM]): ô "Xem" cũ thành ô "Chi nhánh ▾" — từng chi nhánh · Mọi chi nhánh · Lớp tôi dạy (giữ đúng `PHAM_VI`
   * máy chủ, URL `phamVi` + `cn`, nhớ chi nhánh như cũ). "HV của tôi" sang ô TVV. Chỉ hiện khi vai có > 1 lựa chọn (TVV thuần, QL một chi nhánh, GV một phạm vi: không ô).
   */
  const cnDs = branches.data ?? [];
  const pvChon = coThePv.filter((v) => v !== 'cua-toi');
  const coCn = pvChon.includes('chi-nhanh');
  const mucPv = pvChon.filter((v) => v !== 'chi-nhanh');
  const giaTriXem = pv ? (pv.dangDung === 'chi-nhanh' ? `cn:${pv.chiNhanh ?? ''}` : `pv:${pv.dangDung}`) : '';
  /* v60 A15: cùng ô chi nhánh của Công việc và Test (menu), chi nhánh trước, phạm vi khác sau vạch — giữ URL `phamVi` / `cn`. */
  const mucXem = [
    ...coCn ? cnDs.map((b) => ({ gt: `cn:${b.id}`, ten: b.name })) : [],
    /* GD-13c: tab Phân công GV không có "Mọi chi nhánh" / phạm vi khác (một bảng = một chi nhánh). */
    ...(goc === 'phan-cong' && coCn ? [] : mucPv).map((v) => ({ gt: `pv:${v}`, ten: v === 'tat-ca' ? t('Mọi chi nhánh') : dich(PHAM_VI_NHAN[v]) })),
  ];
  /* Đổi chi nhánh: "Tôi" giữ (em của tôi trong phạm vi mới); một TVV cụ thể thì bỏ (danh sách TVV theo chi nhánh — như ô TVV Lịch Test). */
  const giuToi: Record<string, string | null> = tvvDang === 'toi' ? { tvv: 'toi' } : typeof tvvDang === 'number' ? { tvv: null } : {};
  const oXem = pv && (mucPv.length + (coCn ? Math.max(cnDs.length, 1) : 0) > 1) && (
    <OMenuChon nhan={t('Chi nhánh')} ten={mucXem.find((x) => x.gt === giaTriXem)?.ten ?? t('Chọn')} lop={`max-sm:w-full ${pv.dangDung === 'chi-nhanh' ? 'o-cn-loc' : ''}`}
      muc={mucXem.map((m, i) => ({ key: m.gt, nhan: m.ten, dangChon: m.gt === giaTriXem, keTruoc: i > 0 && m.gt.startsWith('pv:') && mucXem[i - 1].gt.startsWith('cn:'),
        onChon: () => {
          if (m.gt === giaTriXem) return;
          const [k, x] = m.gt.split(':');
          if (k === 'cn') { chiNhanhCho.current = Number(x); setParam({ phamVi: 'chi-nhanh', cn: x, branchId: null, ...giuToi }); }
          else setParam({ phamVi: x, cn: null, branchId: null, ...giuToi });
        } }))} />
  );
  /*
   * HV-LOC-TVV (chủ SP 28/11): ô "TVV ▾" — Tôi (người xem có em phụ trách; mặc định của TVV, = "HV của tôi" cũ) · từng TVV của chi nhánh · Chưa có TVV · Tất cả
   * (mặc định vai khác). Máy chủ lọc; danh sách TVV đi cùng trang (`phamVi.tvv.ds`, không request thêm). Thay "HV của tôi" của ô Xem + ô "Mọi TVV" cũ.
   */
  const coToi = !!pv?.coThe.includes('cua-toi');
  const toiId = session?.user?.id;
  const mucTvv = [
    ...(coToi ? [{ gt: 'toi', ten: t('{ten} (tôi)', { ten: session?.user?.fullName ?? '' }) }] : []),
    ...(pv?.tvv.ds ?? []).filter((x) => !coToi || x.id !== toiId).map((x) => ({ gt: String(x.id), ten: x.ten })),
    { gt: '-', ten: t('Chưa có TVV') },
    { gt: 'tat-ca', ten: t('Tất cả') },
  ];
  const giaTriTvv = tvvDang === 'toi' ? 'toi' : tvvDang === 'chua' ? '-' : tvvDang !== null ? String(tvvDang) : 'tat-ca';
  const iTvv = mucTvv.findIndex((x) => x.gt === giaTriTvv);
  const oTvv = pv && (
    <div className="w-max min-w-[200px] max-w-full max-sm:w-[calc(50%-4px)] max-sm:min-w-0" data-hd="hvl-tvv">
      <ChonNguoi nhan={t('TVV')} gon nhom="nhan_vien" choToi={false} choNgoai={false} ariaLabel={t('TVV')} placeholder={t('Gõ tên TVV…')}
        value={iTvv >= 0 ? { kieu: 'tai_khoan', id: iTvv + 1, ten: mucTvv[iTvv].ten } : null} macDinhTrong={t('Tất cả')}
        ds={mucTvv.map((x, k) => ({ id: k + 1, ten: x.ten }))}
        onChange={(v) => {
          const gt = v?.kieu === 'tai_khoan' ? mucTvv[v.id - 1]?.gt : 'tat-ca';
          if (!gt || gt === giaTriTvv) return;
          /* "Tôi" khi không có ô Chi nhánh = "HV của tôi" (bỏ phạm vi cũ trên URL); có ô thì em của tôi trong phạm vi đang xem. Chọn khác thì rời "HV của tôi". */
          const boCuaToi: Record<string, null> = pv.dangDung === 'cua-toi' || (gt === 'toi' && !oXem) ? { phamVi: null, cn: null, branchId: null } : {};
          setParam({ tvv: gt === 'tat-ca' && !coToi ? null : gt, ...boCuaToi });
        }} />
    </div>
  );
  /* Khung v75: TVV chọn phạm vi ở MỘT ô — "HV của tôi" hoặc "Mọi HV {chi nhánh}" (URL `tvv`, chi nhánh khi có từ hai). */
  const mucToi = !pv || vai !== 'tvv' ? [] : [
    { key: 'toi', nhan: t('HV của tôi'), dangChon: tvvDang === 'toi', onChon: () => setParam({ tvv: 'toi', phamVi: null, cn: null, branchId: null }) },
    ...cnDs.map((b, i) => ({ key: `cn:${b.id}`, nhan: t('Mọi HV {cn}', { cn: b.name }), dangChon: tvvDang !== 'toi' && (cnDs.length < 2 || pv.chiNhanh === b.id), keTruoc: i === 0,
      onChon: () => { if (cnDs.length > 1) chiNhanhCho.current = b.id; setParam({ tvv: 'tat-ca', branchId: null, ...(cnDs.length > 1 ? { phamVi: 'chi-nhanh', cn: String(b.id) } : { phamVi: null, cn: null }) }); } })),
  ];
  const oPhamVi = mucToi.length > 1 ? <OMenuChon nhan={t('Phạm vi')} ten={mucToi.find((m) => m.dangChon)?.nhan ?? t('Chọn')} lop="max-sm:w-full" muc={mucToi}
    bieuTuong={tvvDang === 'toi' ? <svg aria-hidden="true" viewBox="0 0 16 16" className="o-cn-ic h-[15px] w-[15px]" strokeWidth={1.6}><circle cx="8" cy="5.2" r="2.7"/><path d="M2.8 13.6c.6-2.8 2.6-4.2 5.2-4.2s4.6 1.4 5.2 4.2"/></svg> : undefined} /> : oXem;
  const locTim = (
    <span className="o-tim max-sm:flex-1">
      <svg aria-hidden width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
      <input className="field h-9 w-full text-sm sm:w-[260px] max-sm:min-h-[44px]" aria-label={t('Tìm')} placeholder={t('Tìm học viên, lớp')}
        value={draftQ} onChange={(e) => setDraftQ(e.target.value)} />
    </span>
  );
  /* GD-13a (⑥ R6.2): MỘT thứ tự hàng lọc mọi tab — Tìm · Mọi lớp · Mọi TVV · lọc riêng của tab (Mọi lớp nay có cả ở Tất cả). Lịch thi giữ ô TVV riêng (GD-13b).
     GD-5 (R5.2 #54): ô lọc có tìm — lớp của tôi lên trước, rồi các lớp khác của trang (dữ liệu đã nạp, không gọi thêm). */
  /* Tìm không ra lớp nào (máy chủ lọc theo chữ tìm): ẩn ô thay vì "Không có lớp để chọn" — trừ khi đang lọc một lớp (còn ✕ để bỏ). */
  lopLoc.current = data?.rows.find((c) => c.id === chiLop) ?? lopLoc.current;
  const locLop = ((data?.rows.length ?? 0) > 0 || !!chiLop) && (
      <ChonLop className="lt-o-loc w-[176px] max-sm:w-[calc(50%-4px)]" gon maCu={lopLoc.current?.id === chiLop ? lopLoc.current?.code : undefined} ariaLabel={t('Lớp')} macDinhTrong={t('Mọi lớp')} value={chiLop} onChange={(v) => setParam({ classId: v ? String(v) : null })}
        ds={nhomLopToi((data?.rows ?? []).filter((c) => khung === 'tat-ca' || khungCua(c.scoringMode) === khung).map((c) => ({ id: c.id, ma: c.code,
          phu: phuLop({ ct: c.route ? `${c.programmeCode ?? 'FT'} ${c.route}` : c.programmeCode, cn: branchId ? null : c.branchName, siSo: c.studentCount, tuan: c.currentWeek }) })), lopToi)} />
  );
  const cotBang = { sosCua: oSos, xemYThuc: xemYThucTheoVai(session?.roles), anTvv: oPhamVi !== oXem && tvvDang === 'toi' };
  /* Khung v75: "HV của tôi" của TVV thì không cần ô TVV, cột TVV. */
  /* Đợt 77e (N585 ý 10): đang lọc một TVV thì đổi TVV cho cả nhóm HV đó, chia được cho nhiều người. */
  const nutDoiTvv = !dienThoai && !!pv?.tvv.doi && <button type="button" className="btn h-9 whitespace-nowrap text-sm font-semibold" onClick={() => setDoiTvv(tvvDang as number)}>{t('Đổi TVV · {n} HV', { n: pv.tvv.doi })}</button>;
  const locGiua = <>{chonKhung}{locLop}{!cotBang.anTvv && oTvv}{nutDoiTvv}</>;
  const nutLoc = dienThoai && <button type="button" className={`btn btn-sm min-h-[44px] ${moLoc || dangLoc ? 'nut-loc-dang' : ''}`} aria-expanded={moLoc} onClick={() => setMoLoc(!moLoc)}>{t('Lọc')}</button>;
  /** Hàng lọc của Tất cả và Đang SOS: Tìm · Loại lớp · Lớp · TVV … Mở tất cả. */
  const hangLoc = (phai: ReactNode) => (
    <div className="loc-hvl flex flex-wrap items-center gap-2" data-hd="hvl-goc">
      {locTim}{nutLoc}{(!dienThoai || moLoc) && locGiua}
      {batThem && goc === 'tat-ca' && <button type="button" className="nut-loc nut-loc-dang" onClick={() => setParam(BO_LOC_THEM)} title={t('Bỏ lọc')}>{t('Đang lọc')}: {chuLocThem.filter(Boolean).join(' · ')} ✕</button>}
      <span className="ml-auto max-sm:w-full max-sm:text-right">{phai}</span>
    </div>
  );
  /* Không có tab Đang SOS (BPXL, Admin): về danh sách lớp, lớp vừa bấm mở sẵn. */
  const moSosLop = (id: number) => (m: number) => { giuMo.current = khongTabSos && chiLop !== id; setParam({ ...BO_TICH, view: khongTabSos ? null : 'sos', classId: String(id), tich: `sos${m}`, mo: khongTabSos ? String(id) : null, gap: null }); };
  const dsLopTrang: NguCanhDs = { loai: 'lop', nhan: t('Lớp'), ids: (data?.rows ?? []).map((c) => c.id) };
  const nhomHien: NhomLop[] = pt.cat(nhomLop).map((g) => {
    const l = lop.get(g.id);
    return {
      id: g.id, hv: g.hv, mo: moSet.has(g.id), onMo: () => doiMo(g.id), nhan: l?.code ?? t('Chưa xếp lớp'),
      dau: <DauLop lop={l} n={soEm(g.hv)} sos={[...new Map(g.hv.map((h) => [h.id, sosCua(h)])).values()]} vai={vai}
        onSos={moSosLop(g.id)} dsLop={dsLopTrang} onThemHocVien={(x) => setThem(x)} />,
    };
  });
  /* Ý 4: MỘT nút đổi chữ "Mở tất cả" ↔ "Thu gọn tất cả" — các lớp trên trang đang xem (không nạp thêm trang); lớp mở nhớ ở URL `mo`. */
  /* Hàng lớp ở Đang SOS: số HV và mức SOS là của cả lớp (không chỉ trang này); lớp bị cắt trang lặp hàng lớp, ghi "tiếp". */
  const doiGap = (id: number) => { const s2 = new Set(gapSet); if (s2.has(id)) s2.delete(id); else s2.add(id); setParam({ gap: [...s2].join(',') || null }); };
  const nhomSos: NhomSos[] = goc !== 'sos' ? [] : catTheoNhom(lopSosDs, pt.thanh).map((g) => {
    const l = lop.get(g.k), ma = l?.code ?? g.ds[0].classCode;
    return { id: g.k, nhan: ma, mo: g.mo, onMo: () => doiGap(g.k), rows: g.hien,
      dau: <DauLop lop={l} ten={ma} n={g.ds.length} sos={g.ds.map((r) => r.sosLevel)} tiep={g.tiep} vai={vai} dsLop={dsLopTrang} onThemHocVien={(x) => setThem(x)} onSos={moSosLop(g.k)} /> };
  });
  const gapHet = lopSosDs.length > 0 && lopSosDs.every((g) => !g.mo);
  const nutGapHet = lopSosDs.length > 0 && (
    <button type="button" className="btn h-9 whitespace-nowrap text-sm font-semibold" aria-expanded={!gapHet}
      onClick={() => setParam({ gap: gapHet ? null : lopSosDs.map((g) => g.k).join(',') })}>{gapHet ? t('Mở tất cả') : t('Thu gọn tất cả')}</button>
  );
  const moHet = nhomHien.length > 0 && nhomHien.every((g) => g.mo);
  const nutMoHet = nhomHien.length > 0 && (
    <button type="button" className="btn h-9 whitespace-nowrap text-sm font-semibold" aria-expanded={moHet}
      onClick={() => setParam({ mo: moHet ? '-' : nhomHien.map((g) => g.id).join(',') })}>{moHet ? t('Thu gọn tất cả') : t('Mở tất cả')}</button>
  );
  const boLoc = () => { setDraftQ(''); setParam({ q: null, ...BO_TICH, view: goc === 'tat-ca' ? null : goc, classId: null, ...BO_LOC_THEM }); };
  /* PR-18 (K4-09): chưa có phạm vi (GV chưa phân công lớp, người chưa cấp phạm vi) → chỉ câu báo; không Xuất Excel tắt, tab, chip không dùng được. */
  const khongPhamVi = !!data?.scopeEmpty;
  const menuTrang: MucMenu[] = [
    ...(dienThoai && !khongPhamVi ? [{ key: 'xuat', nhan: t('Xuất Excel'), tat: !idsXuat.length, onChon: () => setXuat(true) }] : []),
    ...(dienThoai && data?.coTheThemHocVien ? [{ key: 'hoc-vien-moi', nhan: t('+ Thêm học viên'), onChon: () => setThem(null) }] : []),
    /* AU-GON A2-18: máy tính — "+ Lớp" là nút cạnh "+ Thêm học viên" (⋯ một mục = bấm thêm một lần); điện thoại giữ trong ⋯ cùng Xuất / Thêm. */
    ...(dienThoai && data?.coTheTaoLop ? [{ key: 'lop-moi', nhan: t('+ Lớp mới'), keTruoc: dienThoai, onChon: () => setTaoLop(true) }] : []),
  ];
  /* GD-13a (⑥ R6.7): "Lưu trữ n ›" ra đầu trang (cả 375, cạnh ⋯); số = lớp + HV lưu trữ. N143 (chủ SP 06/12): mọi vai xem HV, cả TVV / CX, vào được —
     máy chủ lọc lớp / HV theo quyền xem (`luuTru.ts`), không ẩn lối theo tên vai. */
  const soLuuTru = (data?.demLuuTru.lop ?? 0) + (data?.demLuuTru.hv ?? 0);
  const lkLuuTru = data && (
    /* PR-18 (K4-02): số đếm theo chi nhánh đang xem (máy chủ) → link mang đúng chi nhánh đó, trang đích ra cùng số. */
    <Link to={`/hoc-vien/luu-tru${data.phamVi.dangDung === 'chi-nhanh' && data.phamVi.chiNhanh ? `?cn=${data.phamVi.chiNhanh}` : ''}`} className="btn h-9 hvl-luu-tru" aria-label={nhanLuuTru(data.demLuuTru)}>
      {t('Lưu trữ')}{soLuuTru > 0 && <b className="tabular-nums">{soLuuTru}</b>}<span aria-hidden>›</span>
    </Link>
  );

  const nutMenuTrang = <MenuDong nhan={t('Thao tác trang')} muc={menuTrang} lopNut="btn h-9 w-9 shrink-0 justify-center !px-0 font-bold max-sm:h-11 max-sm:w-11" />;

  /* XM-1 (PTA 03/11, mockup khu F): đường đi tiếp khi tìm / lọc không ra — chỉ đổi bộ lọc trên URL, cùng đường danh sách. "Mọi chi nhánh" chỉ khi vai có mục đó. */
  const nutTim = dangLoc ? (
    <span className="flex flex-wrap justify-center gap-2">
      {q.trim() && coThePv.includes('tat-ca') && pv?.dangDung !== 'tat-ca' && (
        <button type="button" className="btn btn-sm" onClick={() => setParam({ phamVi: 'tat-ca', cn: null, branchId: null })}>{t('Tìm ở mọi chi nhánh')}</button>
      )}
      {q.trim() && khung !== 'tat-ca' && (
        <button type="button" className="btn btn-sm" onClick={() => { const k = khung === 'ft' ? 'thuong' : 'ft'; nhoKhung(k); setParam({ khung: k }); }}>{khung === 'ft' ? t('Tìm ở Lớp thường') : t('Tìm ở Fast Track')}</button>
      )}
      <button type="button" className="btn btn-sm" onClick={boLoc}>{q.trim() ? t('Bỏ tìm') : t('Bỏ lọc')}</button>
    </span>
  ) : undefined;
  return (
    <div className="page space-y-3">
      {/* Đầu trang một hàng (khung v75): tên · phạm vi · phải: Lưu trữ · Xuất Excel · + Lớp · + Thêm học viên (nút chính, ngoài cùng). 375: Xuất + Thêm vào ⋯ (B26). */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <h1 className="m-0 mr-1 text-[20px] font-bold text-slate-100">{t('Danh sách học sinh')}</h1>
        {!dienThoai && oPhamVi}
        <div className="ml-auto flex items-center gap-2">
          {(!khongPhamVi || soLuuTru > 0) && lkLuuTru}
          {!dienThoai && !khongPhamVi && <button type="button" className="btn h-9 whitespace-nowrap text-sm font-semibold" data-hd="hvl-xuat" disabled={!idsXuat.length} aria-expanded={xuat} onClick={() => setXuat(true)}>{t('Xuất Excel')}</button>}
          {!dienThoai && data?.coTheTaoLop && <button type="button" className="btn h-9 whitespace-nowrap text-sm font-semibold" onClick={() => setTaoLop(true)}>{t('+ Lớp')}</button>}
          {!dienThoai && data?.coTheThemHocVien && <button type="button" className="btn btn-primary h-9 text-sm" onClick={() => setThem(null)}>{t('+ Thêm học viên')}</button>}
          {menuTrang.length > 0 && nutMenuTrang}
        </div>
      </div>
      {dienThoai && oPhamVi && <div className="flex items-center gap-2">{oPhamVi}</div>}

      {/* PTA rà #1690: 375 nhãn "Phân công" gọn. PTA rà #1704: "Đang SOS" một tên ở mọi cỡ màn (mockup K8b "Đang SOS 10"); hàng tab cuộn ngang khi chật. */}
      {!khongPhamVi && <HangTab className="hvl-tab max-sm:[&>[role=tab]]:flex-1 max-sm:[&>[role=tab]]:justify-center" panelId="hvl-vung" ariaLabel={t('Chế độ xem')} value={goc} onChange={doiGoc} tabs={[
        { key: 'tat-ca', label: t('Tất cả'), so: data && (!laVai || vaiTrang) ? soEm(goc0) : null },
        ...(khongTabSos ? [] : [{ key: 'sos' as const, label: t('Đang SOS'), so: soSos }]),
        { key: 'lich-thi', label: t('Lịch thi'), so: data ? demLich : null },
        ...(coGocPc ? [{ key: 'phan-cong' as const, label: dienThoai ? t('Phân công') : t('Phân công GV') }] : []),
      ]} />}

      {/* DON-NHO-3 (TAB-A11Y): vùng tab cùng space-y-3 của trang → khoảng cách không đổi. */}
      <div id="hvl-vung" role="tabpanel" aria-label={t('Chế độ xem')} className="space-y-3">
        {goc === 'lich-thi' && lopDangLoc && 'phase' in lopDangLoc && <DaiLop lop={lopDangLoc as LopTrenTrang} vai={vai} dsLop={dsLopTrang} soViecQuaHan={new Set(goc0.filter(coQuaHan).map((h) => h.id)).size}
          onThemHocVien={() => setThem(chiLop ? { id: chiLop, code: lopDangLoc.code } : null)} onBo={() => setParam({ classId: null })} />}

        {trang.error && <ErrorState message={trang.error.message} hint={trang.error.hint} status={trang.error.status} onRetry={trang.reload} />}
        {trang.loading && !data && <Skeleton rows={6} />}

        {goc === 'tat-ca' && data && (
          <>
            {!khongPhamVi && hangLoc(nutMoHet)}
            <div className={khongPhamVi ? '' : 'hvl-hai'}>
            {!khongPhamVi && (!dienThoai || moLoc) && (
              <CotLoc nhom={nhomLoc} tich={tich} dem={demTich(goc0, nhomLoc, tich, (h) => h.id)} cho={{ ...choTich, ...(laVai && !vaiTrang ? Object.fromEntries(CHIP_VAI_TRANG.map((k) => [k, theoVai.error ? '!' : '…'])) : {}) }}
                soHv={soEm(hvLoc)} soLoc={oLoc.length} dangLoc={dangLoc} onTich={datTich} onBoLoc={boLoc} duoi={
                  <fieldset>
                    <legend>{t('Xếp HV')}</legend>
                    {([['lop', t('Theo tên')], ['chu-y', t('Cần chú ý trước')]] as const).map(([k, nhan]) => (
                      <label key={k} className="hvl-tich"><input type="radio" name="hvl-xep" checked={sapXep === k} onChange={() => setParam({ sx: k === 'lop' ? null : k })} /><span>{nhan}</span></label>
                    ))}
                  </fieldset>} />
            )}
            <div className={`card hvl-bang ${trang.cu ? 'dang-tai-lai' : ''}`} aria-busy={trang.cu || undefined}>
            {theoVai.error && <div className="p-3"><ErrorState message={theoVai.error.message} hint={theoVai.error.hint} status={theoVai.error.status} onRetry={theoVai.reload} /></div>}
            {laVai && !vaiTrang && !theoVai.error ? <div className="p-3"><Skeleton rows={6} /></div>
            : laVai && tvvDang === 'toi' && dsEm.length === 0 && !q.trim() ? (
              <Empty title={t('Chưa có học viên nào của bạn')}
                action={<button type="button" className="btn btn-sm" onClick={() => setParam({ tvv: 'tat-ca', ...(pv?.dangDung === 'cua-toi' ? { phamVi: null } : {}) })}>{t('Xem tất cả')}</button>} />
            ) : !data.scopeEmpty && nhomLop.length === 0 && timHetToi ? (
              <Empty title={t('Không có trong HV của tôi')} action={<span className="flex flex-wrap justify-center gap-2">
                {xemRongHon && <button type="button" className="btn btn-sm btn-primary" onClick={() => setParam({ tvv: 'tat-ca', ...(pv?.dangDung === 'cua-toi' ? { phamVi: null } : {}) })}>{cnTim ? t('Tìm ở mọi HV {cn}', { cn: cnTim }) : t('Tìm ở mọi HV')}</button>}
                {nutTim}
              </span>} />
            ) : !data.scopeEmpty && nhomLop.length === 0 && data.lopKhac ? (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
                <span className="text-sm text-slate-300">{t('Không có trong lớp của bạn')}</span>
                {nutTim}
              </div>
            ) : data.scopeEmpty && session?.roles?.includes('teacher') ? (
              <Empty title={t('Chưa có lớp nào')} action={coViec && <Link className="btn btn-primary" to="/cong-viec">{t('Công việc')} ›</Link>} />
            ) : data.scopeEmpty || nhomLop.length === 0 ? (
              <Empty title={data.scopeEmpty ? t('Bạn chưa được cấp phạm vi nào') : q.trim() ? t('Không có học viên nào khớp “{q}”', { q: q.trim() }) : t('Không có học viên nào khớp')}
                action={nutTim} />
            ) : (
              <>
                {dienThoai ? <TheHvGon nhom={nhomHien} lop={lop} viec={viecHien} nguCanh={dsHocVien} onMoViec={moViec} moXuLy={thaoTac.moXuLy} mucCua={thaoTac.mucCua} vai={vaiBang} tim={q} {...cotBang} />
                  : <BangHvGon nhom={nhomHien} lop={lop} viec={viecHien} nguCanh={dsHocVien} onMoViec={moViec} moXuLy={thaoTac.moXuLy} mucCua={thaoTac.mucCua} vai={vaiBang} tim={q} {...cotBang} viecDaTai={work.data !== null || !!work.error} />}
                {/* Phân trang chỉ cuối bảng (B-04 cũ — bỏ bản lặp trên). */}
                <PhanTrang {...pt.thanh} duoi />
              </>
            )}
            {!dangLoc && pt.thanh.trang >= pt.thanh.soTrang && lopTungDay.length > 0 && <LopTungDay ds={lopTungDay} />}
            {data.lopKhac && <LopKhac ds={data.lopKhac} />}
            </div>
            </div>
          </>
        )}

        {goc === 'sos' && <>
          {!khongPhamVi && !sos.khongXem && hangLoc(nutGapHet)}
          {sos.khongXem ? <div className="card"><Empty title={t('Đang SOS dành cho người theo dõi Case.')} /></div> : (
          <div className="hvl-hai">
            {(!dienThoai || moLoc) && <CotLoc nhom={nhomLocSos} tich={tich} dem={demTich(sosTat, nhomLocSos, tich, (r) => r.studentId)} cho={choTich} luonHien="muc"
              soHv={new Set(sosRows.map((r) => r.studentId)).size} soLoc={oLoc.length} dangLoc={dangLoc} onTich={datTich} onBoLoc={boLoc} />}
            <div className={`card hvl-bang ${sos.cu ? 'dang-tai-lai' : ''}`} aria-busy={sos.cu || undefined}>
              {!sos.data ? <div className="p-3"><Skeleton rows={6} /></div>
                : sosRows.length === 0 ? <Empty title={t('Không có học viên SOS')} action={dangLoc ? <button type="button" className="btn btn-sm" onClick={boLoc}>{t('Bỏ lọc')}</button> : undefined} />
                : <>
                  {/* HVL-GON (M3): phân trang chỉ cuối bảng (B-04) — neo đầu bảng giữ để lật ở thanh dưới cuộn về đây. */}
                  <div ref={pt.thanh.dauBang} />
                  <BangSosGon nhom={nhomSos} hang={hangTheoEm} nguCanh={dsHocVien} viec={viecHien} onMoViec={moViec}
                    onTuyen={moTuyen} lop={lop} onDoi={lamMoi} onMo={(r: DongSos, caseId: number | null) => setPanelEm({ id: r.studentId, caseMo: caseId ?? r.cases.find((c) => !c.done)?.id ?? null })} />
                  <PhanTrang {...pt.thanh} duoi />
                </>}
            </div>
          </div>
          )}
        </>}

        {goc === 'lich-thi' && (
          <GocLichThi duongGoc={qs.slice(qs.indexOf('?'))} thangUrl={params.get('thang')} onDoiThang={(m) => setParam({ thang: m.join(','), moThang: null })}
            moUrl={params.get('moThang')} onMoThang={(moThang) => setParam({ moThang })} bpxl={!cotBang.xemYThuc}
            onIds={setIdsLichThi} ds={{ loai: 'hoc-vien', nhan: t('Lịch thi'), ids: idsLichThi }} locTren={locTim} locLop={locGiua} dangLocLop={!!chiLop} loc={trongLoc} tich={tich} onTich={datTich} dangLoc={!!(q.trim() || chiLop)} onBoLoc={boLoc}
            onMoCase={(id, caseId) => setPanelEm({ id, caseMo: caseId })} />
        )}

        {/* key: đổi chi nhánh (đã OK "rời đi sẽ mất") → góc dựng lại, nháp chi nhánh cũ không theo sang. */}
        {/* GD-13c (Turso): dựng góc khi đã biết phạm vi + không còn chờ vào chi nhánh gần nhất — bỏ lượt `/phan-cong` không chi nhánh đọc thừa lúc mở tab. */}
        {goc === 'phan-cong' && pv && cnGanNhat === null && !(canVaoCn && !branches.data) && (
          <GocPhanCongGv key={pv?.dangDung === 'chi-nhanh' ? pv.chiNhanh ?? 0 : 0} branchId={pv?.dangDung === 'chi-nhanh' ? pv.chiNhanh ?? null : null} khung={khung} chonKhung={chonKhung}
            q={params.get('tim') ?? ''} onQ={(v) => setParam({ tim: v || null })}
            coTheTaoLop={!!data?.coTheTaoLop} onTaoLop={() => setTaoLop(true)}
            chonCn={(branches.data?.length ?? 0) > 0 && (
              <OChiNhanh branches={branches.data ?? []} branchId={null} tatCa
                onBranch={(id) => { if (id === null) return; nhoChiNhanh(session?.user?.id, id); setParam({ phamVi: 'chi-nhanh', cn: String(id), branchId: null }); }} />
            )} />
        )}
      </div>

      {xuat && (
        <NganXuatDs ids={idsXuat} ca={caXuat} boLoc={boLocXuat} onDong={() => setXuat(false)}
          {...(goc === 'sos' ? { mauMacDinh: 'theo-doi-sos' as const }
            : goc === 'lich-thi' ? { macDinh: ['ten', 'gmail', 'lop', 'coSo', 'target', 'lichThi', 'ketLuan', 'ghiChuHop'] as KhoaCotXuatDs[] }
            : { mauMacDinh: 'ket-qua-thi' as const, macDinh: COT_XUAT_TAT_CA })} />
      )}
      {thaoTac.panels}
      {viecMo && viecMo.ds[viecMo.i] && (
        <PanelViec key={viecMo.ds[viecMo.i].key} it={viecMo.ds[viecMo.i]} onDong={() => setViecMo(null)} onDaLam={lamMoi}
          onTiep={viecMo.i + 1 < viecMo.ds.length ? () => setViecMo({ ...viecMo, i: viecMo.i + 1 }) : null} />
      )}
      {panelEm && (
        <PanelMotEm key={panelEm.id} studentId={panelEm.id} caseMo={panelEm.caseMo} viecTrang={viecHien.get(panelEm.id)?.map((x) => x.it)} onClose={() => setPanelEm(null)}
          onDoi={lamMoi} />
      )}
      {doiTvv !== null && <HopDoiNguoi userId={doiTvv} cua="tvv" onDong={() => setDoiTvv(null)} onXong={lamMoi} />}
      {taoLop && (
        <ClassCreatePanel onClose={() => setTaoLop(false)} cnDangXem={pv?.dangDung === 'chi-nhanh' ? pv.chiNhanh : null}
          onDone={() => { invalidate('/classes'); invalidate('/hoc-vien-lop'); trang.reload(); }} />
      )}
      {them !== false && (
        <IntakePanel defaultClass={them} onClose={() => setThem(false)}
          onDone={() => { invalidate('/classes'); invalidate('/hoc-vien-lop'); invalidate('/students'); trang.reload(); }} />
      )}
    </div>
  );
}

/** Badge việc của lớp (bài chờ chấm → Lịch Test, chờ duyệt, quá hạn, xếp lớp …, cùng `badgeLop`) — bấm = đích của badge. Giữ từ hàng lớp V4 (`10` mục 8). */
function NhanLop({ lop, vai, soViecQuaHan, bo }: { lop: LopTrenTrang; vai: VaiXemHocVien | null; soViecQuaHan: number; bo?: (key: string) => boolean }) {
  const navigate = useNavigate();
  const { session } = useSession();
  const bGoc = badgeLop({
    vai: laVaiQuanLy(session?.roles) ? 'ql' : 'gv', needsPlacement: lop.needsPlacement, canXepLop: lop.canXepLop, missingSkills: lop.missingSkills,
    phase: lop.phase, phaseLabel: lop.phaseLabel, soChoDuyet: lop.soChoDuyet, soViecQuaHan,
    thieuLop: lop.missing.map((m) => m.key), soChuaLoTrinhTiep: lop.soChuaLoTrinhTiep, chuongTrinh: lop.programmeCode,
  });
  const badge = [...bGoc.hien, ...bGoc.an].filter((x) => badgeHienTheoVai(vai, x.key) && !bo?.(x.key));
  const denBadge = (x: BadgeLop): string | null =>
    x.key === 'xep-lop' ? (lop.viewer.coTheChuyenTiep ? `/hoc-vien/lop/${lop.id}?viec=chuyen-tiep` : `/hoc-vien/lop/${lop.id}`)
      : x.key === 'cho-duyet' && session?.nav?.workApprove ? `/cong-viec?nhom=duyet&lop=${lop.id}`
      : x.key === 'qua-han' ? `/hoc-vien?view=qua-han&classId=${lop.id}`
      : null;
  if (!badge.length) return null;
  return (
    <span className="nhan-lop flex flex-wrap items-center gap-1.5 font-normal">
      {badge.map((x) => { const den = denBadge(x); return <ChipBadgeLop key={x.key} x={x} onClick={den ? () => navigate(den) : undefined} />; })}
    </span>
  );
}

/** ⋯ của lớp: Hồ sơ lớp · Nhập điểm (panel) · + Học viên (lớp điền sẵn) — giữ từ hàng lớp V4. */
function MenuLop({ lop, dsLop, onThemHocVien }: { lop: LopTrenTrang; dsLop: NguCanhDs; onThemHocVien: () => void }) {
  const navigate = useNavigate();
  const [nhapDiem, setNhapDiem] = useState(false);
  const muc: MucMenu[] = [
    { key: 'ho-so', nhan: t('Hồ sơ lớp'), onChon: () => navigate(`/hoc-vien/lop/${lop.id}`, { state: { ds: dsLop } }) },
    ...(lop.viewer.coTheNhapDiem ? [{ key: 'nhap-diem', nhan: t('Nhập điểm'), onChon: () => setNhapDiem(true) }] : []),
    ...(lop.viewer.coTheThemHocVien ? [{ key: 'them', nhan: t('+ Học viên'), onChon: onThemHocVien }] : []),
  ];
  return (
    <>
      <MenuDong muc={muc} nhan={t('Thao tác khác')} lopNut="ba-cham" />
      {nhapDiem && <PanelNhapDiemLop classId={lop.id} classCode={lop.code} onDong={() => setNhapDiem(false)} />}
    </>
  );
}

/** Ô SOS của hàng lớp (khung v75 `.c-sosl`): mỗi mức có HV = chip "SOS n" + số HV, bấm → Đang SOS của lớp, đúng mức; không HV nào thì trống. */
function OSosLop({ sos, lop, onSos }: { sos: readonly (number | null)[]; lop: string; onSos: (muc: number) => void }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1">
      {[3, 2, 1].map((m) => [m, sos.filter((x) => x === m).length] as const).filter(([, n]) => n > 0).map(([m, n]) => (
        <button key={m} type="button" className="hvl-sosl" aria-label={`${t('SOS mức {m}: {n} HV', { m, n })} · ${lop}`} onClick={() => onSos(m)}><span className={`${CHIP_SOS} ${lopSos(m)}`}>SOS {m}</span><b>{n}</b></button>
      ))}
    </span>
  );
}

/** B09 (AUDIT 03/11): số HV = em đang học, mỗi em một lần (U04-3: em Kết thúc học không còn trong danh sách) — cùng `demLoc` máy chủ và sĩ số Tổng quan / Hồ sơ lớp. */
const soEm = (ds: readonly { id: number }[]) => new Set(ds.map((h) => h.id)).size;

/** Chương trình đã chọn trong phiên (tab trình duyệt) — mở lại Học viên & Lớp không phải chọn lại. sessionStorage bị chặn → mặc định. */
const KHOA_KHUNG = 'pisa-hvl-khung';
type Khung = 'tat-ca' | 'ft' | 'thuong';
const laKhung = (v: string | null): v is Khung => v === 'tat-ca' || v === 'ft' || v === 'thuong';
function docKhungDaNho(): Khung | null {
  try { const v = sessionStorage.getItem(KHOA_KHUNG); return laKhung(v) ? v : null; } catch { return null; }
}
function nhoKhung(k: Khung) { try { sessionStorage.setItem(KHOA_KHUNG, k); } catch { /* bỏ qua */ } }

/** "Nguyễn Hoàng Dũng" → "N. H. Dũng" (hàng lớp 375). */
const tenNgan = (ten: string) => { const w = ten.trim().split(/\s+/); return w.length < 2 ? ten : `${w.slice(0, -1).map((x) => `${x[0]}.`).join(' ')} ${w[w.length - 1]}`; };

/** Chủ SP 29/12: nhãn GVCN đậm, tên GV viết gọn, màu nhẹ (tên đủ khi rê chuột). */
const GvcnCoHoSo = ({ id, name }: { id: number | null; name: string }) => <GvcnLop name={name}><TenGiaoVien id={id} ten={tenGon(name)} /></GvcnLop>;

/**
 * HÀNG LỚP (khung v75, N494 mục 9 ②): chỉ thông tin căn bản — mã lớp (link Hồ sơ Lớp) · n HV (đang lọc: "3/7 HV") · GVCN · SOS · thiếu gì của lớp · Chờ duyệt (người duyệt) · ⋯.
 * Không số việc, quá hạn, Chấm Test. Lớp ngoài danh sách (HV của TVV Tạm dừng…) chỉ có mã. Dùng chung Tất cả và Đang SOS (`tiep`: lớp bị cắt sang trang này).
 */
function DauLop({ lop, ten, n, sos, tiep, vai, dsLop, onThemHocVien, onSos }: {
  lop: (LopGon & Partial<LopTrenTrang>) | undefined; /** Mã khi lớp không có trong danh sách. */ ten?: string; n: number; sos: readonly (number | null)[]; tiep?: boolean; vai: VaiXemHocVien | null;
  dsLop: NguCanhDs; onThemHocVien: (lop: { id: number; code: string }) => void; onSos: (muc: number) => void;
}) {
  const navigate = useNavigate();
  const { session } = useSession();
  const day = lop && 'phase' in lop ? (lop as LopTrenTrang) : null;
  return (
    <>
      <span className="hl-o">{lop ? <Link to={`/hoc-vien/lop/${lop.id}`} state={{ ds: dsLop }} className="ten-ho-so khong-mui hvl-ma">{lop.code}</Link>
        : <span className="hvl-ma">{ten ?? t('Chưa xếp lớp')}</span>}</span>
      <span className="hl-o whitespace-nowrap tabular-nums">{day && n < day.studentCount ? `${n}/${t('{n} HV', { n: day.studentCount })}` : t('{n} HV', { n })}{tiep && <i> {t('tiếp')}</i>}</span>
      <span className="hl-o">{day?.gvcn && <>
        <span className="hvl-gvcn max-sm:hidden"><GvcnCoHoSo {...day.gvcn} /></span>
        {/* 375 (mockup): "7 HV · N. H. Dũng" — họ, đệm viết tắt. */}
        <span className="sm:hidden [&_.ten-ho-so]:font-normal">· <TenGiaoVien id={day.gvcn.id} ten={tenNgan(day.gvcn.name)} /></span>
      </>}</span>
      <span className="hl-o"><OSosLop sos={sos} lop={lop?.code ?? ''} onSos={onSos} /></span>
      <span className="hl-o hvl-cuoi">
        {day && <NhanLop lop={day} vai={vai} soViecQuaHan={0} bo={(k) => k === 'qua-han' || k === 'cho-duyet'} />}
        {day && day.soChoDuyet > 0 && session?.nav?.workApprove && <button type="button" className="hvl-duyet" onClick={() => navigate(`/cong-viec?nhom=duyet&lop=${day.id}`)}>{t('Chờ duyệt {n}', { n: day.soChoDuyet })} ›</button>}
      </span>
      <span className="hl-o hl-nut">{day && <MenuLop lop={day} dsLop={dsLop} onThemHocVien={() => onThemHocVien({ id: day.id, code: day.code })} />}</span>
    </>
  );
}

/** N368 ④ (khung `cu`): tìm ra HV lớp khác cùng chi nhánh — mở hồ sơ chỉ xem; không vào số lớp, số HV, bộ lọc. */
function LopKhac({ ds }: { ds: NonNullable<TrangHocVienLop['lopKhac']> }) {
  return (
    <section aria-labelledby="lop-khac">
      <h3 id="lop-khac" className="nhan-cu m-0 border-t" style={{ borderColor: 'var(--line)' }}>{t('Lớp khác')}</h3>
      {ds.map((h) => (
        <div key={h.id} className="hang-lop-khac">
          <Link to={`/hoc-vien/${h.id}`} className="ten-ho-so khong-mui text-[14px] font-semibold">{h.fullName}</Link>
          <span className="whitespace-nowrap text-[13px] text-dim">{h.lop}</span>
        </div>
      ))}
    </section>
  );
}

/** N359 ③ (khung `cu`), N550: lớp từng dạy (đã đổi GV hoặc đã kết thúc) còn việc cũ hoặc còn hạn xem, sau lớp cuối — không ⋯, SOS, việc; không vào số lớp, số HV, bộ lọc. */
function LopTungDay({ ds }: { ds: TrangHocVienLop['lopChiXem'] }) {
  return (
    <section aria-labelledby="lop-tung-day">
      <h3 id="lop-tung-day" className="nhan-cu m-0 border-t" style={{ borderColor: 'var(--line)' }}>{t('Lớp từng dạy')}</h3>
      {ds.map((l) => (
        <div key={l.id} className="hl-lop hang-cu">
          <span className="hl-o" />
          <span className="hl-o"><Link to={`/hoc-vien/lop/${l.id}`} className="ten-ho-so khong-mui text-[14px]">{l.code}</Link></span>
          <span className="hl-o whitespace-nowrap text-[13px] tabular-nums">{t('{n} HV', { n: l.soHv })}</span>
          <span className="hl-o text-[13px]">{l.gvcn && <GvcnCoHoSo {...l.gvcn} />}</span>
          <span className="hl-o whitespace-nowrap text-[13px] tabular-nums">{chuDen(l.den)}</span>
        </div>
      ))}
    </section>
  );
}

/**
 * DẢI LỚP khi lọc một lớp ở Đang SOS / Lịch thi (Tất cả đã chia theo lớp): mã (mở Hồ sơ lớp) · chương trình · n HV · GVCN · badge việc của lớp · ⋯ · ✕ bỏ lọc.
 */
function DaiLop({ lop, vai, soViecQuaHan, dsLop, onThemHocVien, onBo }: {
  lop: LopTrenTrang; vai: VaiXemHocVien | null; soViecQuaHan: number; dsLop: NguCanhDs; onThemHocVien: () => void; onBo: () => void;
}) {
  const thuong = lop.scoringMode === 'ratio';
  const chuLop = [lop.programmeName ? dich(lop.programmeName) : O_TRONG, !thuong && lop.route ? lop.route : null, t('{n} HV', { n: lop.studentCount })].filter(Boolean).join(' · ');
  return (
    <div className="card flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2" aria-label={t('Lớp {lop}', { lop: lop.code })}>
      <Link to={`/hoc-vien/lop/${lop.id}`} state={{ ds: dsLop }} className="ten-ho-so khong-mui font-bold">{lop.code}</Link>
      <span className="min-w-0 text-xs text-slate-400">
        {chuLop}{lop.gvcn && <> · <GvcnCoHoSo {...lop.gvcn} /></>}
      </span>
      <NhanLop lop={lop} vai={vai} soViecQuaHan={soViecQuaHan} />
      <span className="ml-auto flex items-center gap-2">
        <MenuLop lop={lop} dsLop={dsLop} onThemHocVien={onThemHocVien} />
        <button type="button" className="btn btn-sm max-sm:min-h-[44px] max-sm:min-w-[44px]" onClick={onBo} aria-label={t('Bỏ lọc lớp')}>✕</button>
      </span>
    </div>
  );
}
