import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { nhoBanXem, useApi } from '../../lib/useApi.ts';
import { api, invalidate } from '../../lib/api.ts';
import { useSession } from '../../lib/session.tsx';
import { danhDauVuaLam, useSoViecCuaToi } from '../../lib/viecCuaToi.ts';
import { useManHinh } from '../../ui/TheDong.tsx';
import { BoLocDoan, Card, Empty, ErrorState, Skeleton } from '../../ui/ui.tsx';
import { BranchFilter, OChiNhanh, useChiNhanhMacDinh } from '../../ui/Filters.tsx';
import { usePhamViDuyet } from '../../ui/chiNhanhMacDinh.ts';
import { COT_VIEC, DaiNhom, DanhSachViec, tenBoEm } from './DanhSachViec.tsx';
import { CotMuc, useThuCot, type MucCot } from './CotMuc.tsx';
import { KhanDongCtx, NutKhanDong, type KhanDong } from '../../ui/NutKhanDong.tsx';
import { KhungPanel } from '../../ui/KhungPanel.tsx';
import { LOP_DA_LUU, TheMuc, Trich, TruongDoc } from '../../ui/KhuonViec.tsx';
import { ChipHan } from '../../ui/Nhan.tsx';
import { ChipSos } from '../../ui/ChipSos.tsx';
import { mucSosTheoNhan } from '../../lib/format.ts';
import { ketQuaGanNhat } from '../yThuc/CaseSosControls.tsx';
import type { CaseDetail } from '../cases/CasePanel.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import type { WorkItem } from '../worklist/WorkList.tsx';
import { PanelViecNhap } from '../worklist/PanelViecNhap.tsx';
import { NutNhomViec } from '../worklist/NhomViec.tsx';
import { HopChoDuyet } from '../duyet/HopChoDuyet.tsx';
import { YeuCauCuaToi } from '../duyet/YeuCauCuaToi.tsx';
import { LopCuaToi, dungLopCuaToi, type LopKetThuc, type TestSapToi } from './LopCuaToi.tsx';
import { BaoCaoPhSapMo, type SapToiGv } from './SapToi.tsx';
import { PaDangChayKhoi, viecPdcTheoKhoa } from './PaDangChay.tsx';
import { NutTask } from './NutTask.tsx';
import { mucTaskCongViec } from './mucTask.ts';
import { HvCuaToi, type EmTvv } from './HvCuaToi.tsx';
import { phuHv } from '../classes/TenEm.tsx';
import type { ChiSoTvv } from '../worklist/TongQuanV5.tsx';
import { khungDaNho, nhoKhung, phamViCoHaiKhung, type KhungLoc } from '../../ui/CongTacKhung.tsx';
import { ViecCungHv } from './ViecKhacHv.tsx';
import { CaseKhacViec } from './CaseKhacViec.tsx';
import { DauViecCongViec, KhungTaiCho, NUT_DONG, NhanTruongDam, QuayLaiPanel, boChuRoi } from '../../ui/KhungPanel.tsx';
import { MenuDong } from '../../ui/MenuDong.tsx';
import { PanelViec } from './PanelViecLuoi.tsx';
import { lazyHop } from '../../ui/lazyHop.tsx';
import { BaoDoiKhoa } from './PanelTheoDoiBc.tsx';
import { BaoDaGiao, BaoDoiViec, lamMoiGiaoViec, type DoiViec } from './KhoiGiaoViec.tsx';
import type { DongTd } from './TabTheoDoi.tsx';
/* GV-2: tab "Đang theo dõi" — mảnh riêng, tải khi mở tab (cùng lúc gọi `/my-work/theo-doi`). */
const DsTheoDoi = lazyHop(() => import('./TabTheoDoi.tsx').then((x) => x.DsTheoDoi));
const MucViecLap = lazyHop(() => import('./MucViecLap.tsx').then((x) => x.MucViecLap));
const PanelViecLap = lazyHop(() => import('../worklist/PanelViecLap.tsx').then((x) => x.PanelViecLap));
const PanelTheoDoi = lazyHop(() => import('./TabTheoDoi.tsx').then((x) => x.PanelTheoDoi));
import { NHOM_CASE_LO, duongDoiTrang, khopBuoc, lamTaiCho, moCaDong, moSangTest } from './lamTaiCho.ts';
import { BaoSoBuoc, MoViecBuoc } from '../yThuc/KhoiTuyen.tsx';
import { BinhLuanViec, type LoaiBinhLuan } from './BinhLuanViec.tsx';
import { moBuocChung, type EmTuyen } from '../yThuc/moBuocChung.ts';
import { viecCuaBuoc } from '../yThuc/viecCuaBuoc.ts';
import { NganCase } from '../students/NganCaseLuoi.tsx';
import { BaoHoanTac, DaiVuaLuu, ViecVuaLuu, type DaLuuPanel } from '../../ui/KhuonViec.tsx';
import { useToast } from '../../ui/Toast.tsx';
import { NutLuat } from '../../ui/NutLuat.tsx';
import { useBamNgoai } from '../../ui/useBamNgoai.ts';
import { NoiTren } from '../../ui/NoiTren.tsx';
import { ChonLop } from '../../ui/ChonLop.tsx';
import { ChonNguoiXem, NutBoXem, type NguoiChon } from './ChonNguoiXem.tsx';
import { CotNhom } from './CotNhom.tsx';
import { useDaXong } from './useDaXong.ts';
import { congDemPhien, datNhomXo, dongCuaViec, dongCuaViecKhac, dongMoCase, ghepMucXong, gopVuaXong, matNgoaiPhien, nhomDangXo, trangThaiTu, trangThaiXem, xepDeHien } from './vuaXong.ts';
import { boDau } from '@shared/huongDan/kieu.ts';
import { O_TRONG,
  LOC_NHANH_LABEL, NHOM_VIEC_LABEL, demLocNhanh, donViDem, khoaGopCua, khopLocNhanh, nhomViecCua, nhomCuaViec, tabCuaLoai, tabTuThamSo, TAB_CV, tabCuaViec, nhanTabCv, dongTab, chiaMucTab, chiaMoiViec, chiaTuanXong, badgeTab,
  LOC_NHANH, viecTiepTheo, chenTheoViTri, choDaiVuaLuu, soMucPanel, type LocNhanh, type BadgeTab, type MauMuc, mauMuc, demDongViec, laViecChamCheo,
  LOC_NGUOI_VIEC, LOC_NGUOI_VIEC_LABEL, LOAI_HAN_CUA_VIEC, INTERVENTION_KIND_LABEL, khopNguoiViec, locNhieuNguoi, boViecLacKhoiUrl, dongCuaToi, laDuyetHanVh, type DemYeuCau, type LocNguoiViec,
  NHAN_LOAI_VIEC, giaoCuaDong, type PaDangChay, viecGapCuaGv, tabCuaAdmin, tabAdminCua, NHAN_TAB_ADMIN, gopDiemAdmin, nguoiCoViecCham, addDaysIso, coDichLienKetCongViec,
  khoaDongGiao, khopTimViec, lopCuaCacViec, viecCuaLop,
  quaHanMuc,
  bacDu, chuTenViec, tenViecDu,
} from '@shared/domain/index.ts';
import { dich, dichDu, t } from '@shared/i18n/index.ts';
import { useNgayHan } from '../../ui/hanNgan.ts';

type Work = {
  summary: { total: number; overdue: number; today: number; mine: number };
  /** PR-GOP (§5): `dong` = dòng hiển thị (một lớp × một loại việc). PR-VN3: route không còn trả `items`, `groups`. S11: số trên màn đếm DÒNG (`demDongViec`). */
  dong: (WorkItem & { lamThay?: boolean })[]; scopeEmpty: boolean; xemNguoiKhac?: boolean;
  /** V5 SV-SO1: xem việc của một GV khác = chế độ theo dõi. */
  chiXem?: boolean;
  /** BO-QUA-XEP-MT: việc QL đã bỏ qua (chỉ QL / Quản trị; không có = rỗng) — khu "Đã bỏ qua" cuối danh sách, khôi phục được. */
  daBoQua?: ViecDaBoQua[];
  /** CV-TAB b: chi nhánh của các việc khi > 1 (GV dạy liên chi nhánh) — dải chọn + thẻ CN. */
  chiNhanh?: { id: number; code: string; name: string }[];
  /** CV-TAB b: QL xem một GV — chi nhánh GV còn việc nhưng ngoài phạm vi người xem (việc ở đó không hiện). */
  cnAn?: string[];
  /** LG-8: "Test sắp tới" từng lớp GV đang dạy (chỉ vai GV) — cột Test của "Lớp của tôi". */
  testSapToi?: TestSapToi[];
  /** N71: lớp đã kết thúc GV còn phân công — "Lớp của tôi" giữ dòng mờ khi còn việc / trong hạn xem. */
  lopKetThuc?: LopKetThuc[];
  /** N550: lớp GV đã hết phân công — việc cũ ở đó nằm mục "Lớp từng dạy". */
  lopTungDay?: number[];
  /** GD-21 (LG-13 H7): việc CHƯA sinh trong 7 ngày (PA tới kỳ · đợt Báo cáo PH sắp mở) — dòng "Sắp tới"; không có thì không có khoá. */
  sapToi?: SapToiGv;
  /** TU2-4 (TU8, TU9): PA đang chạy chưa tới hạn người xem giữ — khối "PA đang chạy"; không phải việc (không vào số việc / badge / chuông). Không có thì không có khoá. */
  paDangChay?: PaDangChay[];
};
type ViecDaBoQua = { key: string; tieuDe: string; studentId: number; studentName: string; classCode: string | null; boi: string | null; luc: string };


/** CV-2 (N95): loại việc của bước Tuyến (`viec.loai`, giao-viec) → nhóm dòng Công việc mở được. */
/** OV-15d: `nguoi` = `toi` · `gv` · `tat-ca` · id một GV. */
const thamSoNguoi = (s: string | null): LocNguoiViec | number => {
  if (s === 'toi' || s === 'gv') return s;
  if (s && /^[1-9]\d*$/.test(s)) return Number(s);
  return 'tat-ca';
};
/** DON-HINH (chủ SP 30/10): QL không có `nguoi` trên URL → lựa chọn đã nhớ trong phiên, chưa có thì "Của tôi". Link cần tất cả tự ghi `nguoi=tat-ca`. */
const khoaNguoi = (uid: number | undefined) => `pisa.cong-viec.nguoi.u${uid ?? ''}`;
const nguoiDaNho = (uid: number | undefined) => { try { return sessionStorage.getItem(khoaNguoi(uid)); } catch { return null; } };
const nhoNguoi = (uid: number | undefined, k: string) => { try { sessionStorage.setItem(khoaNguoi(uid), k); } catch { /* không lưu được: lần sau về mặc định */ } };
const MAN_HEP = '(max-width: 1023px)';
/** Mục của cột không phải nhóm việc (N337): có danh sách và bộ lọc riêng. */
const KHONG_VIEC: ReadonlySet<string> = new Set(['theo-doi', 'duyet', 'yeu-cau', 'viec-lap']);

/** "?" ở mục Việc lặp. */
const GIUP_LAP: [string, string][] = [
  [t('Ở đây'), t('Việc lặp bạn tạo, mỗi việc một dòng, để sửa. Việc hiện ra nằm ở đúng hạng mục.')],
  [t('Lần tới'), t('Ngày giờ việc hiện ra, người nhận có tin lúc đó.')],
  [t('Sửa'), t('Áp dụng từ lần tới. Việc đang mở giữ nguyên.')],
  [t('Tạm dừng'), t('Không hiện việc mới. Tiếp tục thì chạy từ lần kế, không bù.')],
  [t('Lặp dày'), t('Từ hai lần mỗi tuần: lần này phải xong trước lần kế.')],
  [t('Xoá'), t('Việc đã tạo vẫn còn. Lấy lại được trong 30 ngày.')],
];

/** Vùng cuộn của trang là `<main id="noi-dung">` (App.tsx), không phải cửa sổ. */
const vungCuon = () => document.getElementById('noi-dung');
/** Mọi việc của danh sách — dòng và từng em trong dòng gộp. */
/** N637: tên vừa đổi ở khung áp vào dòng đang hiện (đuôi " · HV" giữ như máy chủ `apTen`); về tên hệ thống mà dòng vốn chưa có tên riêng thì giữ nguyên dòng. */
const tenVuaDoi = (x: WorkItem, ten: DoiViec['ten']): Partial<WorkItem> => {
  if (!ten || (!ten.rieng && !x.tenRieng && x.group !== 'mgmt')) return {};
  const hv = x.studentName ? ` · ${x.studentName}` : '';
  return { tieuDe: hv && x.tieuDe.endsWith(hv) ? ten.chu + hv : ten.chu, tenRieng: ten.rieng ? ten.chu : undefined };
};
const phang = (ds: readonly WorkItem[]) => ds.flatMap((x) => [x, ...(x.con ?? [])]);
/* Đợt 46: lớp đang lọc hết việc vẫn phải có tên (cả khi sang Lưu trữ rồi Quay lại) — nhớ mã các lớp đã thấy; tải lại trang thì lấy từ việc đã xong (đang tải sẵn khi lọc lớp). */
const maLopNho = new Map<number, string>();
/* VIEC-XONG-AN: dải "✓ Đã lưu" ở chỗ dòng vừa xong — 4 giây; panel có đường đảo thì bằng thời gian Hoàn tác (10 giây, `useHoanTac`). */
const DAI_XONG_MS = 4_000;
const DAI_HOAN_TAC_MS = 10_000;
type DaiXong = { het: number; hoanTac?: () => Promise<void>; hoan?: boolean };

/**
 * CÔNG VIỆC › HỖ TRỢ HỌC VIÊN — LÀM TẠI CHỖ (OV-5a, đặc tả OV mục 4, mockup M1 §1–§2).
 *
 * Lọc HAI TẦNG: hàng chính Của tôi / Của GV (QL, Quản trị) · hạn có số · Chi nhánh; "Lọc thêm" (Chương trình · Nhóm việc · Của một GV, số bộ lọc
 * đang bật). Dòng phạm vi luôn hiện ("Đang xem: … · n việc · m học viên") + Xoá lọc. Mọi bộ lọc + việc đang mở (`viec`) nằm trên URL.
 *
 * Danh sách trái (560 px) · panel phải xử lý việc đang chọn (`PanelViec`, panel sẵn có đặt tại chỗ qua `KhungTaiCho`); bấm việc khác → panel đổi.
 * Lưu xong: dải "✓ Đã lưu · Hoàn tác" phủ đúng chỗ dòng vài giây rồi dòng rời danh sách (VIEC-XONG-AN); panel giữ; chỉ "· việc tiếp ›" chuyển việc. Số đếm chỉ từ
 * `/my-work` (cùng badge). Điện thoại (< 1024 px): bấm việc → màn đầy đủ có "‹ Công việc", về đúng chỗ cuộn cũ. Chốt lộ trình / Kết quả đầu ra
 * và việc chưa có panel mở trang như cũ.
 */
export function HoTroHocVienTab() {
  const { session, branchCount } = useSession();
  const navigate = useNavigate();
  /* M6 6b-3: view Case trong panel việc là mục lịch sử `?panel=case` (`panelSau` = số mục đã push) — đóng / đổi việc tính cả các mục đó. */
  const { state: stLs } = useLocation();
  const [params, setParams] = useSearchParams();
  /* PR-61 ①: link trỏ một việc xét LÚC VÀO (như `duongHocVienLop`) — mở / đóng panel ghi `viec=` lên URL, không được đổi chi nhánh mặc định
     (từng làm danh sách tải lại mọi chi nhánh, số tab nhảy khi mở panel). */
  /* Đợt 8 · Việc 4: `?viec=` không bỏ chi nhánh mặc định nữa (Head từng thấy 18 việc vào thẳng ↔ 25 việc vào bằng link) — việc ngoài danh sách đã có
     đường mở theo khoá (`/my-work/mo`, N251 ①), danh sách + số giữ một phạm vi mọi lối vào. */
  const [tuLienKet] = useState(() => coDichLienKetCongViec(params));
  const macDinh = useChiNhanhMacDinh({ viec: true, boQuaDich: !tuLienKet });
  /* Đợt 8 (code-review): link `?viec=` tới việc ngoài chi nhánh mặc định mà đường theo khoá không dựng được (dòng gộp, dòng chấm điểm của Admin) → danh sách
     mở rộng mọi chi nhánh một lần (như trước Đợt 8) thay vì báo lỗi / im lặng; đóng panel thì về chi nhánh mặc định. */
  const [moRong, setMoRong] = useState(false);
  const coTheMoRong = !moRong && macDinh != null && !params.get('cn');
  /* AUDIT-UI B6: `cn=tat-ca` (link "n yêu cầu ở chi nhánh khác · Xem ›", đường cũ của Hộp duyệt) = mọi chi nhánh trong quyền. */
  const branchId = params.get('cn') === 'tat-ca' ? null : params.get('cn') ? Number(params.get('cn')) : moRong ? null : macDinh;
  /* PR-OV2a: Admin (`nav.workChamDiem`) xem việc Chấm điểm của GV như Quản lý, chỉ nhóm đó (OV-12h bỏ Nhắc). */
  const chiChamDiem = !!session?.nav?.workChamDiem;
  /* N52: CX xem mọi việc trong phạm vi như QL (Của tôi / Của GV / Tất cả). N63 ④: CX có việc riêng (Kết quả meeting, việc được giao) → mặc định "Của tôi";
     không có → "Tất cả". Số = `summary` badge App đã nạp (cùng đường "Của tôi" — chưa về thì mở "Của tôi", GET gộp với badge, không request thêm). */
  const laCx = !!session?.nav?.workCx && !session?.nav?.workOps;
  /* N118 (chủ SP 02/12): lead BPXL như Lead TVV — "Của tôi · Tất cả" (Tất cả = mọi việc của đội BPXL, máy chủ dựng — N560 ⑤). */
  const laLeadBpxl = !!session?.nav?.workLeadBpxl;
  const laQuanLy = !!session?.nav?.workOps || chiChamDiem || laCx || laLeadBpxl;
  const uid = session?.user?.id;
  const soCuaToi = useSoViecCuaToi();
  /* PR-36b (g): chốt mặc định lúc số "Của tôi" về LẦN ĐẦU — làm xong việc cuối (số về 0) không đổi danh sách sang "Tất cả" giữa chừng; mở lại trang thì theo số mới (K3-25). */
  const macDinhGhim = useRef<{ uid: number | undefined; v: 'tat-ca' | 'toi' } | null>(null);
  if (soCuaToi && macDinhGhim.current?.uid !== uid) macDinhGhim.current = { uid, v: soCuaToi.viec ? 'toi' : 'tat-ca' };   // đổi tài khoản demo → chốt lại
  const macDinhCx = macDinhGhim.current?.v ?? 'toi';
  /* VAI-1 (N75, mockup v29 V3c): GĐCN (chỉ nhận Kết quả meeting) mở như CX — có việc → "Của tôi", không → "Tất cả". Kiêm Head thật thì như Head. */
  const laGdcn = !!session?.grants?.some((g) => g.vaiThat === 'branch_director') && !session?.grants?.some((g) => g.role === 'manager' && !g.vaiThat);
  /* K3-25: phạm vi MẶC ĐỊNH theo vai (CX / GĐCN / Lead BPXL không việc → Tất cả) — so với đây mới tính là "lọc" (số trên nút Lọc). */
  /* Đợt 39a-2 (N487): Admin cũng có ba góc nhìn, mở mặc định Tất cả. */
  const nguoiMacDinh = chiChamDiem ? 'tat-ca' : laCx || laGdcn || laLeadBpxl ? macDinhCx : 'toi';
  const nguoi = laQuanLy ? thamSoNguoi(params.get('nguoi') ?? nguoiDaNho(uid) ?? nguoiMacDinh) : 'tat-ca';
  /* Ý 80 (Đợt 61): mở việc của một người bằng link (Tổng quan) cũng là đang chọn người đó — rời trang rồi quay lại vẫn còn, như chọn ở ô Chọn người. */
  useEffect(() => { if (typeof nguoi === 'number') nhoNguoi(uid, String(nguoi)); }, [nguoi, uid]);
  /* UI-CV-TVV (mockup `tvv.html`): TVV — chỉ việc của mình, chia nhóm theo việc TVV (Trao đổi với PH · Sau thi · Chốt ngày thi · Bổ sung hồ sơ). */
  const laTvv = !laQuanLy && !!session?.nav?.hvCuaToi;
  /* VAI-1 (N76b, mockup v29 V4): Lead TVV ở "Của tôi" giữ việc TVV của em chưa có TVV — chia tab như TVV (Trao đổi với PH · Sau thi · Chốt ngày thi · Bổ sung hồ sơ);
     "Của GV" / "Tất cả" vẫn tab như CX. Chỉ đổi cách chia tab, không đổi quyền / nút. */
  const laLeadTvv = !!session?.grants?.some((g) => g.vaiThat === 'lead_consultant');
  const tabTvv = laTvv || (nguoi === 'toi' && laLeadTvv);
  const hep = useManHinh('(max-width: 639px)');
  const loc: LocNhanh = (LOC_NHANH as readonly string[]).includes(params.get('loc') ?? '') ? (params.get('loc') as LocNhanh) : 'tat-ca';
  /* CV-TAB (chủ SP 06/11): tab hạng mục ở `nhom=` (tham số sẵn có — link Tổng quan / chuông / Quay lại cũ vẫn đúng); link `loai=` (một loại việc) → tab chứa loại đó. */
  /* Chuông giao việc / sửa việc (máy chủ `duong: /cong-viec?theo-doi=loai:id`) → tab Đang theo dõi, mở đúng dòng (như `theo=`). */
  const theoDoiUrl = params.get('theo-doi');
  const tabUrl = params.get('nhom') ? tabTuThamSo(params.get('nhom')!) : theoDoiUrl ? 'theo-doi' : params.get('loai') ? tabCuaLoai(params.get('loai')!) : null;   // CV-M1: link tab cũ → nhóm mới
  /* OV-11f (TQ-2): `loai=` (từ Tổng quan, vd "PA chưa có Kết quả") lọc ĐÚNG loại việc — số ở ô = số việc nơi mở; đổi nhóm / Xoá lọc thì bỏ. */
  const loai = !params.get('nhom') && params.get('loai') ? params.get('loai') : null;
  const viec = params.get('viec');
  /* AUDIT-1611 P1-07: `lop=` (từ ô "Quá hạn của lớp" / "Chờ chấm" ở hồ sơ lớp của QL) — chỉ việc của lớp đó (dòng gộp nhiều lớp giữ khi có lớp đó); chip ✕ bỏ. */
  const lopLoc = Number(params.get('lop')) || null;
  /* N142 (mockup v34 b4 · b5): MỘT ô tìm cho đang làm + Đã hoàn thành (tên HV · lớp · tên việc, không dấu; mã HV chỉ máy chủ khớp — dòng đang làm không mang mã) — `q=` trên URL. */
  const q = params.get('q') ?? '';
  const tim = boDau(q).toLowerCase().trim();
  const dangTim = !!tim || !!lopLoc;
  /* Chữ đang gõ giữ tại chỗ, ghi `q=` sau 300 ms — không đổi địa chỉ / gọi máy chủ mỗi phím. */
  const [go, setGo] = useState(q);
  const paramsMoi = useRef(params);   // K2-L04: hết giờ chờ thì ghi vào địa chỉ MỚI NHẤT — mục, bộ lọc, dòng vừa bấm trong lúc chờ còn nguyên
  paramsMoi.current = params;
  useEffect(() => { setGo(q); }, [q]);   // địa chỉ đổi (Quay lại, Bỏ tìm) → ô theo
  useEffect(() => {
    if (go.trim() === q.trim()) return undefined;
    const h = setTimeout(() => {
      const next = new URLSearchParams(paramsMoi.current);
      if (go.trim()) next.set('q', go); else next.delete('q');
      setParams(next, { replace: true });
    }, 300);
    return () => clearTimeout(h);
  }, [go]);   // eslint-disable-line react-hooks/exhaustive-deps
  /* N141 (mockup v34 a1 · a7 · a8 · a12): bộ chọn người theo vai — cùng luật máy chủ `luatChon` (QT · Head · GĐCN mọi nhân sự — A11 PR-20a · Lead TVV đội TVV · Lead BPXL đội BPXL). */
  const vaiGrant = (session?.grants ?? []).map((g) => ({ vai: g.vaiThat ?? g.role, cn: g.branchId }));
  const coVai = (v: string, cn?: 'co' | 'khong') => vaiGrant.some((g) => g.vai === v && (!cn || (cn === 'co') === (g.cn != null)));
  const nhanChon = !laQuanLy ? null : chiChamDiem || coVai('system_admin') || coVai('manager') || coVai('branch_director') ? t('Chọn người')
    : null;
  /* N585: Lead TVV, Lead BPXL chọn người ở cột phải (`CotNhom`), không có nút trên hàng lọc. */
  const tenDoi = !laQuanLy || nhanChon ? null : coVai('lead_consultant', 'co') ? t('TVV') : coVai('scheduler', 'khong') ? t('CVXL') : null;
  const [tenNguoi, setTenNguoi] = useState<{ id: number; ten: string } | null>(null);
  /* KHUÔN A (25/11): Chấm Speaking — `lc=` lớp đang mở ở panel (mỗi lớp một dòng). */
  const lopCham = Number(params.get('lc')) || null;
  /* QL xem nhiều GV Speaking: `ln=` GV (id) của lớp đang mở — cùng khoá việc, khác người. */
  const nguoiCham = Number(params.get('ln')) || null;

  const setParam = (k: string, v: string | null) => {
    const next = new URLSearchParams(params);
    if (v) next.set(k, v); else next.delete(k);
    setParams(next, { replace: true });
  };

  /*
   * CV-TAB b (chủ SP 06/11): GV (Của tôi) dạy nhiều chi nhánh — `/my-work` không lọc chi nhánh (một lần nạp), dải "Tất cả chi nhánh · {CN}…" lọc TẠI MÁY
   * (`cn=` trên địa chỉ), mặc định Tất cả. QL / Admin / QT giữ ô Chi nhánh gửi máy chủ như cũ.
   */
  const laGvThuong = !laQuanLy && !laTvv;
  const laGv = laGvThuong && !session?.nav?.trangDauTest;
  const cnUrl = laGvThuong && params.get('cn') ? Number(params.get('cn')) : null;
  const qs = new URLSearchParams();
  if (branchId && !laGvThuong) qs.set('branchId', String(branchId));
  /* GV không gửi `nguoi` — `/my-work` không tham số giữ NGUYÊN hành vi cũ (Q3). OV-15d: QL đọc "tất cả" MỘT lần, Của tôi / Của GV lọc tại máy (cùng danh sách, cùng số). */
  /* DEM-VIEC (chủ SP 18/11): "Của tôi" đọc đường "của tôi" của máy chủ — CÙNG đường badge / ô Tổng quan (`useDuongViecCuaToi`, cùng chi nhánh mặc định) nên số = số dòng,
     không GET thêm; "Của GV" / "Tất cả" đọc `nguoi=tat-ca` (lọc tại máy như OV-15d). */
  /* Admin luôn đọc "Tất cả" rồi lọc tại máy: đổi góc nhìn không gọi lại, và link chuông tới việc của GV vẫn tìm ra khi đang ở "Của tôi" (Admin không có đường tra một việc). */
  if (laQuanLy && (nguoi !== 'toi' || chiChamDiem)) qs.set('nguoi', !chiChamDiem && typeof nguoi === 'number' ? String(nguoi) : 'tat-ca');
  const url = `/my-work${qs.toString() ? `?${qs}` : ''}`;
  /* T8 (rà 24/11, chủ SP duyệt): panel việc đang mở → lưu xong không tải lại danh sách (chuỗi "Lưu · việc tiếp" nhanh hơn; số chip / tab lệch tạm);
     tải lại MỘT lần khi đóng panel, đổi tab, đổi bộ lọc. Dòng vừa làm ẩn ngay (`anCho`, dưới). */
  const hoanTaiLai = viec ? ['nhom', 'loc', 'khung', 'loai', 'nguoi', 'cn', 'lop'].map((k) => params.get(k) ?? '').join('|') : null;
  /* TOC-PUT #1b (chủ SP 30/11, giảm compute): QL đọc "Tất cả" — mỗi lần tải KÈM "Của tôi" (cùng đường badge / ô "Của tôi") trong MỘT GET: lưu xong đóng panel
     chỉ một GET cho danh sách + badge; đổi Của tôi ↔ Tất cả không gọi thêm. */
  const qsToi = new URLSearchParams(qs);
  qsToi.delete('nguoi');
  const kem = laQuanLy && qs.get('nguoi') === 'tat-ca' ? `/my-work${qsToi.toString() ? `?${qsToi}` : ''}` : null;
  const { data, loading, error, reload, cu, refreshing } = useApi<Work>(url, [url], { giuCu: true, hoanTaiLai, kem });

  const { homNay } = useNgayNghiepVu();
  /*
   * MH4, K1-30 (Q3): khung (nay là "Chương trình" ở Lọc thêm), mặc định Tất cả. Tham số `khung` trên đường dẫn thắng, rồi lựa chọn đã nhớ trên máy.
   * Việc không gắn lớp (`khung` null) hiện ở mọi khung. Lọc khung đứng TRƯỚC mọi bộ lọc khác, nên số trên chip hạn / nhóm đếm theo khung.
   */
  const khungUrl = params.get('khung');
  const khungChon: KhungLoc = khungUrl === 'ft' || khungUrl === 'thuong' || khungUrl === 'tat-ca' ? khungUrl : khungDaNho('cong-viec') ?? 'tat-ca';
  /* BO-QUA-XEP-MT: việc vừa bấm Bỏ qua ẩn NGAY (trước khi tải lại xong); Hoàn tác bỏ khoá khỏi tập. */
  const [anTam, setAnTam] = useState<ReadonlySet<string>>(new Set());
  /* T8: việc vừa lưu trên BẢN danh sách đang hiện (chưa tải lại) — ẩn như máy chủ đã bỏ (dải ✓ / "việc tiếp" bỏ qua nó); bản mới về thì máy chủ lại quyết. */
  const [anCho, setAnCho] = useState<ReadonlyMap<string, unknown>>(new Map());
  /* KC-1 (N126 ⑨): Khẩn / hạn vừa đổi ở panel — áp lên dòng của BẢN danh sách đang hiện (nhãn "Khẩn", lên đầu mục); bản mới về thì máy chủ quyết.
     Khoá = việc giao (`giaoCuaDong`, cùng hàm máy chủ) hoặc `dong:{khoá dòng}` khi dòng chưa mang id việc (dòng đang mở). */
  const [doiTam, setDoiTam] = useState<ReadonlyMap<string, DoiViec & { ban: unknown }>>(new Map());
  const dataNay = useRef(data); dataNay.current = data;   // PR-36b (f): bản danh sách mới nhất cho closure cũ (Hoàn tác ở toast)
  useEffect(() => { setDoiTam((m) => (m.size ? new Map([...m].filter(([, v]) => v.ban === data)) : m)); }, [data]);   // bản mới về → máy chủ quyết, bỏ phần áp tạm cũ
  /* N284 ①: "xong / tổng" của dòng SOS theo Tuyến của panel đang mở (`BaoSoBuoc`) — bản mới về thì máy chủ quyết. */
  const [soBuoc, setSoBuoc] = useState<ReadonlyMap<string, { conXong: number; conTong: number; ban: unknown }>>(new Map());
  const baoSoBuoc = useCallback((k: string, conXong: number, conTong: number) => {
    setSoBuoc((m) => new Map(m).set(k, { conXong, conTong, ban: dataNay.current }));
    setGiu((m) => { const x = m.get(k); return x && (x.conXong !== conXong || x.conTong !== conTong) ? new Map(m).set(k, { ...x, conXong, conTong }) : m; });
  }, []);
  const dsGoc = useMemo(() => {
    const ds = data?.dong ?? [];
    const an = (k: string) => anTam.has(k) || (anCho.has(k) && anCho.get(k) === data);
    const doi = <T extends WorkItem>(x: T): T => { const g = giaoCuaDong(x); const d = (g && doiTam.get(g.join(':'))) || doiTam.get(`dong:${x.key}`);
      const y = d && d.ban === data ? { ...x, khan: d.khan ?? x.khan, due: d.han ?? x.due, gio: d.han ? d.gio : x.gio, ...tenVuaDoi(x, d.ten) } : x, s = soBuoc.get(x.key);
      return s && s.ban === data && (s.conXong !== y.conXong || s.conTong !== y.conTong) ? { ...y, conXong: s.conXong, conTong: s.conTong } : y; };
    if (!anTam.size && !anCho.size && !doiTam.size && !soBuoc.size) return ds;
    return ds.flatMap((x): (typeof ds)[number][] => {
      if (an(x.key)) return [];
      if (!x.con) return [doi(x)];
      const con = x.con.filter((c) => !an(c.key)).map(doi);
      const dx = doi(x);
      if (dx === x && con.length === x.con.length && con.every((c, i) => c === x.con![i])) return [x];   // giữ tham chiếu → dòng không vẽ lại
      return con.length ? [{ ...dx, con }] : [];
    });
  }, [data, anTam, anCho, doiTam, soBuoc]);
  /* RA-LOI-0711d: `cn=` chỉ lọc khi chi nhánh đó còn trên dải — làm hết việc một CN (dải ẩn) hay mở địa chỉ cũ thì không giấu việc CN khác. */
  const cnLoc = cnUrl != null && (data?.chiNhanh ?? []).some((b) => b.id === cnUrl) ? cnUrl : null;
  /* Nguồn đang xem (người · chi nhánh) — một điều kiện cho danh sách và dòng giữ chỗ vừa xong. */
  /* NHẸ HƠN PR-2a (chủ SP 22/11, v23 ⑨ H1): "Của GV" chỉ việc quá hạn + sắp đến (`viecGapCuaGv`, cùng mốc tô vàng) — việc còn xa / không hạn xem ở "Tất cả". */
  /* N274 (PR-59): Lead TVV "Của TVV" — việc người phụ trách giữ vai TVV (`ownerVai`, máy chủ kèm cho Lead TVV). N561: "Của BPXL" của Lead BPXL = tổng từng người: không lọc theo hạn, không bỏ việc của người kiêm vai quản lý (`ownerQl`). */
  const khopNguoi = (it: WorkItem, ai: typeof nguoi) => (typeof ai === 'number' ? !chiChamDiem || it.ownerId === ai : ai === 'gv' && laLeadBpxl ? !it.mine : khopNguoiViec(it, ai)
    && (ai !== 'gv' || (viecGapCuaGv(it, homNay) && (!laLeadTvv || !!it.ownerVai?.includes('consultant')))));
  /* N583: xem việc của nhiều người thì lọc và đếm theo TỪNG VIỆC như Tổng quan (`locNhieuNguoi`). "Chưa có người" vẫn theo dòng, cùng số với tin chuông. */
  const locNguoi = (ds: readonly WorkItem[], ai: typeof nguoi): WorkItem[] => (laQuanLy && (ai === 'gv' || ai === 'tat-ca') && loc !== 'chua-nguoi'
    ? locNhieuNguoi(ds, (it) => khopNguoi(it, ai)) : ds.filter((it) => khopNguoi(it, ai)));
  /* Việc không gắn lớp (`cn` null) hiện ở mọi chi nhánh (như khung — không bao giờ giấu việc). */
  const trongCn = (it: WorkItem, cn: number | null) => cn == null || it.cn == null || it.cn === cn;
  const trongNguon = (it: WorkItem) => trongCn(it, cnLoc) && locNguoi([it], nguoi).length > 0;
  /* PTA rà #2001 (v23 ④ A1): Admin — dòng Điểm gộp một lớp · đợt; panel lớp đọc lại dòng gốc (`dsGoc`). */
  const tatCaViec = useMemo(() => { const ds = locNguoi(dsGoc.filter((it) => trongCn(it, cnLoc)), nguoi); return chiChamDiem && nguoi !== 'toi' ? gopDiemAdmin(ds) : ds; }, [dsGoc, nguoi, cnLoc, homNay, chiChamDiem, loc]);   // eslint-disable-line react-hooks/exhaustive-deps
  const dsCn = laGvThuong ? data?.chiNhanh ?? [] : [];
  const maCn = useMemo(() => new Map(dsCn.map((b) => [b.id, b.code])), [dsCn]);
  /* RA-LOI-0711i: số trên dải chi nhánh = cùng bộ lọc với số đầu trang (người · khung · loại việc), chỉ khác chi nhánh — "Tất cả" = số đầu trang. */
  const demCn = (id: number | null) => demDongViec(theoKhung(locNguoi(dsGoc.filter((it) => trongCn(it, id)), nguoi))).n;
  /* S11: số trên công tắc khung đếm DÒNG (`demDongViec`), cùng đơn vị đầu nhóm. */
  const demKhung = useMemo(() => ({
    ft: demDongViec(tatCaViec.filter((it) => it.khung === 'ft')).n,
    thuong: demDongViec(tatCaViec.filter((it) => it.khung === 'thuong')).n,
  }), [tatCaViec]);
  /* Phạm vi chỉ một khung (UX-2: theo lớp trong phạm vi, không theo việc đang có) thì công tắc ẩn — khi đó không lọc. */
  const haiKhung = (demKhung.ft > 0 && demKhung.thuong > 0) || phamViCoHaiKhung();
  const khung: KhungLoc = haiKhung ? khungChon : 'tat-ca';

  /*
   * OV-5a: DÒNG ĐÃ LÀM — panel báo "đã lưu" thì nhớ bản dòng lúc đó (`giu`: panel đứng nguyên, lọc "Xong hôm nay"). VIEC-XONG-AN (chủ SP 21/11): ở danh sách
   * việc cần làm, dòng máy chủ không còn trả chỉ đứng lại NGẮN dưới dạng dải "✓ Đã lưu · Hoàn tác" (`dai`, hết giờ thì ẩn) — không còn dòng gạch ở lại.
   * Chỉ để nhìn: mọi số đếm dưới đây đọc `tatCaViec` (máy chủ).
   */
  const [giu, setGiu] = useState<ReadonlyMap<string, WorkItem>>(new Map());
  /* P1-02 (AUDIT-2111): việc vừa giao cho người khác (rời "Của tôi") — panel đứng nguyên với dải "Đã giao cho … · Hoàn tác"; KHÔNG vào `giu` (không "✓ Đã lưu", không "xong hôm nay"). */
  const giaoDi = useRef(new Map<string, WorkItem>());
  const [dai, setDai] = useState<ReadonlyMap<string, DaiXong>>(new Map());
  /* L20 (chủ SP 07/12, N150): việc vừa xong ở lại danh sách — cuối mục của nó, nền xanh lá nhạt — tới khi đổi lọc / tab hoặc tải lại (xoá ở hiệu ứng `khoaLoc`).
     Chỉ state máy khách, không gọi thêm. Hết lúc ở lại thì dòng vào "Đã hoàn thành". */
  const [oLai, setOLai] = useState<ReadonlySet<string>>(new Set());
  useEffect(() => { setGiu(new Map()); setDai(new Map()); giaoDi.current.clear(); }, [url]);   // đổi người xem / chi nhánh = nguồn khác: bỏ giữ chỗ của nguồn cũ
  /* Dải hết giờ → bỏ (một hẹn cho dải hết sớm nhất). */
  useEffect(() => {
    if (!dai.size) return undefined;
    const som = Math.min(...[...dai.values()].map((v) => v.het));
    const h = setTimeout(() => setDai((m) => new Map([...m].filter(([, v]) => v.het > Date.now()))), Math.max(0, som - Date.now()) + 30);
    return () => clearTimeout(h);
  }, [dai]);
  const datDai = (k: string, v: Partial<DaiXong>, ms = DAI_XONG_MS) => setDai((m) => new Map(m).set(k, { ...m.get(k), het: Date.now() + ms, ...v }));
  /* Panel đang mở báo đường đảo (`BaoHoanTac`) — dải của việc đó có Hoàn tác, đứng bằng thời gian Hoàn tác; `null` = đã hoàn tác ở panel. */
  /* N272 a6 (K5, N251): `null` = việc vừa Hoàn tác → về CHƯA xong: bỏ dòng giữ chỗ ✓ / "n xong" và băng "✓ Đã lưu" sẽ mang sang việc kế. */
  const ghiHoanTac = (k: string, f: (() => Promise<void>) | null) => {
    if (f) { datDai(k, { hoanTac: f }, DAI_HOAN_TAC_MS); return; }
    boAnCho(k);
    const bo = <V,>(m: ReadonlyMap<string, V>) => { if (!m.has(k)) return m; const n = new Map(m); n.delete(k); return n; };
    setGiu(bo); setDai(bo);
    setOLai((s) => { if (!s.has(k)) return s; const n = new Set(s); n.delete(k); return n; });
    setVuaLuu((v) => (v?.tu.key === k ? null : v));
  };
  /* RA-LOI-0711d: "còn trên máy chủ" so CẢ danh sách đã nạp (không phải phần đang lọc) — đổi dải chi nhánh / Của tôi ↔ Của GV không biến việc
     chưa xong thành "đã xong"; dòng giữ chỗ chỉ hiện trong đúng nguồn của nó. VIEC-XONG-AN: dòng gộp "tan" (lưu một phần lưới — em còn lại
     thành dòng lẻ) KHÔNG phải xong: máy chủ còn trả việc thuộc khoá gộp đó. */
  const conTrenMayChu = useMemo(() => new Set(phang(dsGoc).flatMap((x) => [x.key, khoaGopCua(x as any) ?? x.key])), [dsGoc]);
  const xong = useMemo(() => new Set([...giu].filter(([k, x]) => !conTrenMayChu.has(k) && trongNguon(x)).map(([k]) => k)),
    [giu, conTrenMayChu, nguoi, cnLoc]);   // eslint-disable-line react-hooks/exhaustive-deps
  /* OV-11c (CV-7): em vừa xong của một dòng gộp (lớp × loại việc) đứng lại TRONG dòng gộp đó (dải), không rơi thành dòng riêng cuối nhóm. */
  const hienThi = useMemo(() => {
    const giuXong = [...giu.values()].filter((x) => xong.has(x.key) && (dai.has(x.key) || oLai.has(x.key)));
    const vaoDong = new Map<string, WorkItem[]>();
    const le: WorkItem[] = [];
    for (const x of giuXong) {
      const k = khoaGopCua(x as any);
      if (k && tatCaViec.some((d) => d.key === k && d.con)) vaoDong.set(k, [...(vaoDong.get(k) ?? []), x]);
      else le.push(x);
    }
    const ds = vaoDong.size ? tatCaViec.map((d) => (vaoDong.has(d.key)
      ? { ...d, con: [...d.con!, ...vaoDong.get(d.key)!.map((x) => ({ ...x, conTen: (x as any).conTen ?? x.studentName, conPhu: (x as any).conPhu ?? '' }))] } : d)) : tatCaViec;
    return [...ds, ...le];
  }, [tatCaViec, giu, xong, dai, oLai]);

  const cuaLopLoc = (it: WorkItem) => viecCuaLop(it, lopLoc);
  for (const l of useMemo(() => lopCuaCacViec(dsGoc), [dsGoc])) maLopNho.set(l.id, l.ma);
  const khopTim = (it: WorkItem) => !tim || khopTimViec(it, tim);
  const theoKhungGoc = (ds: WorkItem[]) => ds.filter((it) => (khung === 'tat-ca' || !it.khung || it.khung === khung) && (!loai || it.group === loai));
  const theoKhung = (ds: WorkItem[]) => theoKhungGoc(ds).filter((it) => cuaLopLoc(it) && khopTim(it));
  /* Đợt 65b: "Chưa có người" (link từ tin chuông) lọc ngay ở đây — số đầu trang, số trên cột = số trên tin. */
  const items = useMemo(() => theoKhung(tatCaViec).filter((it) => loc !== 'chua-nguoi' || khopLocNhanh(it, loc, homNay)), [tatCaViec, khung, loai, lopLoc, tim, loc, homNay]);   // eslint-disable-line react-hooks/exhaustive-deps
  /* N142 b4: đang tìm / lọc lớp — tab vẫn là các tab khi không tìm (không khớp thì mờ, ẩn số — PR-39 ⑦). */
  const itemsGoc = useMemo(() => (dangTim ? theoKhungGoc(tatCaViec) : items), [tatCaViec, khung, loai, dangTim, items]);   // eslint-disable-line react-hooks/exhaustive-deps
  const locItems = useMemo(() => items.filter((it) => khopLocNhanh(it, loc, homNay)), [items, loc, homNay]);
  /* N403: lọc Quá hạn — số đầu trang, số trên cột chỉ đếm việc quá hạn (dòng gộp có việc con chưa tới hạn thì không đếm việc con đó), như số đầu mục. */
  const soTheoHan = <T extends { n: number; quaHan: number }>(x: T): T => (loc === 'qua-han' ? { ...x, n: x.quaHan } : x);

  /*
   * CV-TAB — HÀNG TAB HẠNG MỤC (mockup `thiet-ke/v17-nhap/`): thứ tự cố định (`TAB_CV`; CV-M1: mọi vai cùng bốn nhóm), tab rỗng ẩn, "Chờ bạn duyệt" đứng đầu khi có thẻ.
   * Badge (AUDIT-UI B3) = dòng cần làm ngay của tab (quá hạn + hôm nay, như badge menu V13), đếm DÒNG máy chủ đã trả (`items`: khung · loại · người; chưa áp lọc hạn) — dữ liệu đã nạp, không gọi thêm.
   * Tab còn dòng giữ chỗ vừa xong (`giu`) vẫn hiện tới khi đổi nguồn. QL "Việc quản lý" luôn có (Giao việc · Vận hành ›).
   */
  const xemMotGv = typeof nguoi === 'number';
  /* N142 (mockup v34 b1–b13) → N274 (PR-59): "Đã hoàn thành" 30 ngày — mọi vai, mọi cách xem (Của tôi · một người · Của GV / TVV / BPXL · Tất cả: máy chủ trả theo phạm vi).
     Số khớp theo nhóm (`dem`, máy chủ đếm trước khi cắt nhóm) nhớ theo bộ tìm — đổi tab không mất số trên tab (`demDx`). */
  /* N234 PR-C (mockup v40-b b5): Admin cũng có Trạng thái — dòng theo dõi Báo cáo PH đã đủ ở Đã hoàn thành (tab Admin: `tabAdmin=1`). */
  /* v35 L21 (mockup a1 – a3): lọc Trạng thái `tt=` — Chưa xong (mặc định, N462) · Đã xong · Tất cả — luôn có (N274). */
  const ttChon = trangThaiTu(params.get('tt'));
  const tt = trangThaiXem(ttChon, loc);   // N403: Tất cả + Quá hạn / Khẩn cấp = như Chưa xong
  /* N377 + chủ SP 24/12: lọc hạn (Hôm nay, Tuần này…) hay một loại việc (link chuông, Tổng quan) cũng áp cho việc đã xong — máy chủ lọc (`qsDx`). */
  const xemXong = tt !== 'chua';
  const taiXong = xemXong || (dangTim && ttChon === 'chua');
  const khoaTim = `${tim}|${lopLoc ?? ''}|${nguoi}|${khung}|${loc}|${loai ?? ''}`;
  const [demTim, setDemTim] = useState<{ k: string; dem: Record<string, number>; demLoc: Record<string, number>; daCo: ReadonlySet<string> } | null>(null);
  /* PR-05 (B1-01, B1-02): số tab Chờ duyệt và danh sách cùng MỘT phạm vi (`usePhamViDuyet`) — Head nhiều chi nhánh: `cuaToi=1`, cùng đường với chuông (App đã tải → 0 request thêm). */
  const pvDuyet = usePhamViDuyet();
  const urlDemDuyet = `/yeu-cau/dem${pvDuyet.qs ? `?${pvDuyet.qs}` : ''}`;
  /* Bấm thử: App tải xong trước khi tab gắn → tab gọi lần hai. `dungBanLuu`: có bản App rồi thì dùng luôn; vô hiệu thì hai khối tải cùng lúc (GET đang bay được gộp). */
  const demDuyet = useApi<DemYeuCau>(session?.nav?.workApprove && !xemMotGv ? urlDemDuyet : null, [urlDemDuyet, xemMotGv], { dungBanLuu: true }).data;
  /* V8-CV: panel duyệt (`?the=`, mở từ tab Chờ bạn duyệt) đứng ở cột phải như panel việc — `HopChoDuyet` vẽ vào ô này. */
  const theId = session?.nav?.workApprove && !xemMotGv ? Number(params.get('the')) || null : null;
  const coVanHanh = (!!session?.nav?.workOps || !!session?.nav?.vanHanh) && !chiChamDiem;
  /* NHẸ HƠN PR-2a (v23 ④, XM-4; PTA chốt XM-B): Admin — tab vận hành Tất cả · Điểm · Báo cáo PH · Lịch thi · Hồ sơ · Vận hành; "Tất cả" xếp mọi loại (tab gộp, không là tab của việc nào). */
  /* N337: MỘT cách chia mục cho danh sách, số đầu mục và "việc tiếp" — Mọi việc theo hạn, một nhóm theo loại việc. */
  const chiaTab = (ds: readonly WorkItem[], k: string) => (k === 'tat-ca' ? chiaMoiViec(ds, homNay) : chiaMucTab(ds));
  const tabCua = (it: WorkItem) => (chiChamDiem ? tabAdminCua(it) : tabCuaViec(it));
  const trongTabK = (it: WorkItem, k: string | null) => k === 'tat-ca' || tabCua(it) === k;
  /* N274: lọc Đã hoàn thành / Tất cả — nhóm chỉ có việc xong vẫn hiện. N377: + việc vừa xong trong phiên (lưu xong không gọi lại máy chủ). */
  /* Số trên cột chưa áp lọc hạn (`demDx`, như việc đang làm); `demLocDx` = khớp cả hạn. */
  const [demDx, demLocDx] = useMemo(() => {
    if (!taiXong || demTim?.k !== khoaTim) return [null, null];
    const phien = theoKhung([...giu.values()].filter((x) => xong.has(x.key)));
    const cong = (dem: Record<string, number>, ds: WorkItem[]) => congDemPhien(dem, ds, demTim.daCo, tabCua, (x) => donViDem([x]).length);
    return [cong(demTim.dem, phien), cong(demTim.demLoc, phien.filter((x) => khopLocNhanh(x, loc, homNay)))];
  }, [taiXong, demTim, khoaTim, giu, xong]);   // eslint-disable-line react-hooks/exhaustive-deps
  const thuTuTab: readonly string[] = chiChamDiem ? tabCuaAdmin(data?.dong ?? [], demDx) : ['tat-ca', ...TAB_CV];   // N337: "Mọi việc" đứng đầu, mọi vai
  const tabThat = thuTuTab.filter((k) => k !== 'tat-ca');
  const dongCuaTab = (ds: readonly WorkItem[], k: string) => dongTab(ds.filter((x) => trongTabK(x, k)), moCaDong);
  /* AUDIT-1611 P1-03: số tab của GV, TVV đếm việc CỦA TÔI (như đầu trang, chuông); đầu mục đếm cả danh sách (PTA 30/11). */
  const cuaBan = (ds: readonly WorkItem[]) => (laQuanLy ? ds : dongCuaToi(ds));
  /* CV-1 (mockup v30): "Chờ duyệt" · nhóm "Vận hành" cho mọi vai (bỏ "Việc quản lý"). */
  const tenTab = (k: string) => (k === 'yeu-cau' ? t('Yêu cầu của tôi') : k === 'viec-lap' ? t('Việc lặp') : k === 'theo-doi' ? t('Đang theo dõi') : k === 'duyet' ? t('Chờ duyệt') : k === 'tat-ca' ? t('Mọi việc') : chiChamDiem ? NHAN_TAB_ADMIN[k] ?? nhanTabCv(k) : nhanTabCv(k));
  /* CV-2: việc chính dựng ngoài danh sách (TVV) — khai TRƯỚC `tabs` / `chon` (đọc ở đó; khai sau làm sập trang khi mở bằng `?viec=`). */
  const ngoai = useRef(new Map<string, WorkItem>());
  /* XM SVX (chủ SP 09/12): link thẳng `?viec=<khoá>&tt=da` tới việc đã xong — dòng tìm trong Đã hoàn thành đã tải đưa vào `ngoai`, đếm lại để `chon` tính lại. */
  const [ngoaiLan, setNgoaiLan] = useState(0);
  const tabs = useMemo(() => {
    const conGiu = new Set(theoKhung(hienThi).map(tabCua));
    conGiu.add('tat-ca');
    if (!data) for (const k of thuTuTab) conGiu.add(k);   // đang tải: cột đủ mục ngay, số hiện sau
    if (viec && xong.has(viec)) conGiu.add(tabCua(giu.get(viec)!));   // VIEC-XONG-AN: panel còn mở việc vừa xong (dải đã hết) — tab không biến mất dưới panel
    if (viec && giaoDi.current.has(viec)) conGiu.add(tabCua(giaoDi.current.get(viec)!));   // P1-02: panel còn mở việc vừa giao đi
    if (viec && ngoai.current.has(viec)) conGiu.add(tabCua(ngoai.current.get(viec)!));   // PR-38c (agent PR-40): việc mở bằng link thuộc tab người xem không có (TVV mở việc chính SOS) — tab giữ, panel không rơi về Đang theo dõi
    if (data?.paDangChay?.length) conGiu.add('case-hoc-thuat');   // TU2-4: GV chỉ có PA chưa tới hạn vẫn vào được khối "PA đang chạy"
    /* N142 b4: đang tìm — tab giữ như khi không tìm, cộng tab chỉ có kết quả ở Đã hoàn thành (`demDx`, máy chủ đếm theo nhóm).
       Đợt 12 mục 22: chỉ LỌC LỚP (không gõ tìm, đang xem Chưa hoàn thành) thì không thêm tab chỉ có việc đã xong — mục trống không tự hiện. */
    if (dangTim || tt !== 'chua') for (const k of thuTuTab) if (((tim || tt !== 'chua') && (demDx?.[k] ?? 0) > 0) || (dangTim && dongCuaTab(cuaBan(itemsGoc), k).length)) conGiu.add(k);
    if (xemXong && !demDx && tabUrl) conGiu.add(tabUrl);   // N377: F5 ở nhóm chỉ còn việc đã xong — chờ số về, không nhảy sang Mọi việc
    const ds = thuTuTab.map((k) => ({ key: k, nhan: tenTab(k), badge: soTheoHan(badgeTab(dongCuaTab(cuaBan(items), k), homNay)) as BadgeTab | null }))
      .filter((x) => (x.badge!.tong ?? x.badge!.n) > 0 || conGiu.has(x.key) || (x.key === 'van-hanh' && (coVanHanh || !!data?.daBoQua?.length)))
      .map((x) => (x.badge!.n > 0 ? x : { ...x, badge: null }));
    /* GV-2 (N58, mockup v22 G5): "Đang theo dõi" cuối hàng tab, MỌI vai, không số (danh sách chỉ tải khi mở tab). */
    if (!data?.scopeEmpty) ds.push({ key: 'theo-doi', nhan: tenTab('theo-doi'), badge: null });
    /* N337: Yêu cầu của tôi (GV) — một mục của cột, thay khối gập cuối trang. */
    if (laGv && session?.nav?.workRequests && !data?.scopeEmpty) ds.push({ key: 'yeu-cau', nhan: tenTab('yeu-cau'), badge: null });
    /* CV-1 (mockup v30 a3 · a4, N114): vai có duyệt luôn có ô "Chờ duyệt" (cả Của GV, cả khi 0 — ẩn số, PR-39 ⑦); xem một GV thì không (yêu cầu là của người xem). */
    const lap = data?.scopeEmpty ? [] : [{ key: 'viec-lap', nhan: tenTab('viec-lap'), badge: null }];   // N640: việc lặp mình tạo, mọi vai giao được việc; sau Chờ duyệt
    if (!session?.nav?.workApprove || xemMotGv) return [...ds, ...lap];
    const q = demDuyet?.quaHan ?? 0, cho = demDuyet?.cho ?? 0;
    /* AUDIT-UI B3: badge = yêu cầu cần làm ngay (quá hạn) — 0 thì không vẽ (`BadgeTabSo`); tổng ở đầu tab "n yêu cầu". */
    const bd: BadgeTab | null = cho ? { so: q, n: cho, quaHan: q, ganHan: demDuyet?.ganHan ?? 0, yeuCau: true } : null;
    return [...ds, { key: 'duyet', nhan: tenTab('duyet'), badge: bd }, ...lap];
  }, [items, loc, itemsGoc, hienThi, homNay, laTvv, demDuyet, coVanHanh, data, khung, loai, lopLoc, viec, xong, nguoi, dangTim, tt, demDx, ngoaiLan]);   // eslint-disable-line react-hooks/exhaustive-deps
  /* N337: mở trang ở Mọi việc, mọi vai (kể cả link `?viec=` không kèm `nhom`); panel duyệt đang mở → Chờ duyệt. */
  /* N280 ②: link tới nội dung thứ hai của một dòng gộp (`bao-ph:{id}`) → dòng đó (effect dưới đổi khoá): dòng được tô, hạn đầu panel = hạn ở danh sách. */
  const dongViec = viec ? phang(dsGoc).find((y) => y.key === viec) : undefined;
  const tab = theId ? 'duyet' : tabs.some((x) => x.key === tabUrl) ? tabUrl! : 'tat-ca';
  /* CV-1 (mockup v30 b9, N93) → N337: Khẩn cấp = MỘT danh sách xuyên nhóm, chia như Mọi việc; bấm một mục = thôi lọc. `tabVe` = mục mà danh sách đang vẽ. */
  const laViec = !KHONG_VIEC.has(tab);
  const khanXuyen = loc === 'khan' && laViec;
  const tabVe = khanXuyen ? 'tat-ca' : tab;
  /* KHUÔN A: tab Chấm Speaking hết bài → "Còn: {tab} · n việc" (số badge các tab khác, 0 request). */
  const conViecKhac = (() => { const x = tabs.find((y) => y.key !== 'tat-ca' && y.key !== 'cham-cheo' && !KHONG_VIEC.has(y.key) && (y.badge?.n ?? 0) > 0); return x ? `${x.nhan} · ${t('{n} việc', { n: x.badge!.n })}` : null; })();
  /* Ghi tab vào địa chỉ một lần (thay chỗ) — lưu việc làm đổi số quá hạn không làm trang nhảy tab; Quay lại về đúng tab. `loai=` đang lọc thì không ghi (ghi `nhom` = bỏ lọc loại).
     Đếm thẻ duyệt chưa về → chưa ghi (địa chỉ `nhom=duyet` không bị tab mặc định đè). */
  const choDemDuyet = !!session?.nav?.workApprove && !xemMotGv && demDuyet == null;   // DEM-VIEC: useApi trả null khi đang tải — `/my-work` đã nạp (badge) về trước đếm duyệt
  useEffect(() => {
    /* N142: đang tìm — chờ số khớp Đã hoàn thành về (tab chỉ có kết quả đã xong chưa hiện) rồi mới ghi, không đè `nhom` của địa chỉ. */
    if (data && tab && !choDemDuyet && !(coMucDx && taiXong && !demDx) && tab !== params.get('nhom') && !params.get('loai') && !theId) setParam('nhom', tab);
  }, [data, tab, choDemDuyet, demDx]);   // eslint-disable-line react-hooks/exhaustive-deps
  const trongTab = useMemo(() => items.filter((it) => trongTabK(it, tab)), [items, tab, tabTvv]);   // eslint-disable-line react-hooks/exhaustive-deps
  /* P1 rà 11/11 G5-04 / G1-05: bộ lọc hạn áp CẢ trang (mọi tab, `locItems`) → số trong ô đếm cùng tập với đầu trang "n việc · m quá hạn" (`items`), không riêng tab. */
  const demHan = useMemo(() => demLocNhanh(items, 'tat-ca', homNay), [items, homNay]);
  /* TU2-4: việc dựng từ PA chưa tới hạn (khối "PA đang chạy") đang / vừa mở — không nằm trong `/my-work`; nhớ để panel đứng nguyên khi dữ liệu tải lại (Lưu xong PA rời khối). */
  const pdcMo = useRef(new Map<string, WorkItem>());
  /* `viec` trỏ tới việc tìm thấy nhưng KHÔNG làm tại chỗ (Nhận Case… — link tin, Khẩn) → đổi sang trang của việc (`duongDoiTrang`, effect dưới);
     không thấy → như chưa chọn. PTA rà 14/12: trước đây cả hai bị báo "đã xong hoặc không còn". */
  const timThay = useMemo(() => {
    /* DON-HINH: việc mở từ chuông / link có thể không thuộc "Của tôi" — tìm cả danh sách QL đã nạp, không riêng dòng đang lọc. */
    /* PR-62: Đã hoàn thành — dòng "Kết quả PA · kỳ n · Xong" cùng khoá `action:{PA}` với kỳ đang mở của chính PA đó → dòng đã xong đi trước. */
    const daXongTruoc = viec && tt === 'da' ? ngoai.current.get(viec) : undefined;
    if (daXongTruoc?.xong) return daXongTruoc;
    return viec ? phang(hienThi).find((y) => y.key === viec && (!nguoiCham || y.ownerId === nguoiCham)) ?? phang(hienThi).find((y) => y.key === viec) ?? [...giu.values()].find((y) => y.key === viec) ?? phang(dsGoc).find((y) => y.key === viec) ?? pdcMo.current.get(viec) ?? giaoDi.current.get(viec) ?? ngoai.current.get(viec) ?? viecPdcTheoKhoa(data?.paDangChay ?? [], viec, uid ?? null) ?? null : null;
  }, [viec, hienThi, giu, dsGoc, data?.paDangChay, ngoaiLan, tt]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (dongViec && dongViec.key !== viec && (tabUrl || params.get('loai'))) setParam('viec', dongViec.key); }, [dongViec?.key, tabUrl]);   // eslint-disable-line react-hooks/exhaustive-deps
  const chon = timThay && lamTaiCho(timThay) ? timThay : null;
  const hTrang = timThay && !chon ? duongDoiTrang(timThay) : null;
  const doiTrang = hTrang && !hTrang.startsWith('/cong-viec?viec=') ? hTrang : null;   // href trỏ lại chính Công việc theo khoá → không vòng lặp
  useEffect(() => { if (doiTrang) navigate(doiTrang, { replace: true }); }, [doiTrang]);   // eslint-disable-line react-hooks/exhaustive-deps
  /*
   * Danh sách vẽ: cùng bộ lọc, cộng dải dòng vừa xong. VIEC-XONG-AN (chủ SP 21/11 "công việc nhảy liên tục vị trí"; thay OV-11c CV-3 "chỉ khi panel mở"):
   * trong CÙNG bộ lọc (nguồn · khung · hạn · tab · loại) mỗi dòng giữ vị trí lần đầu thấy — lưu xong / làm một phần (hạn đổi) / tải lại / đóng panel
   * không sắp lại; dòng mới chen ngay sau dòng đứng trước nó theo thứ tự hạn (`chiaMucTab`), em còn lại của dòng gộp vừa tan đứng chỗ dòng gộp.
   * N394: dòng vừa quá hạn (hạn không đổi, chỉ thời gian trôi) thì bỏ chỗ cũ, về đúng thứ tự hạn.
   * Đổi bộ lọc / tải lại trang thì sắp lại từ đầu. Số đầu nhóm (CV-15) chỉ từ máy chủ (`cuoiItems`) — dải chỉ để vẽ.
   */
  const thuTuCu = useRef<{ khoa: string; vt: Map<string, number>; /** N394: hạn các dòng còn kịp lần vẽ trước */ kip: Map<string, string> } | null>(null);
  const khoaLoc = `${url}|${khung}|${loc}|${tab ?? ''}|${loai ?? ''}|${khoaTim}|${tt}`;
  useEffect(() => setOLai((s) => (s.size ? new Set() : s)), [khoaLoc]);
  /* Đợt 39a-2: danh sách của chính người chấm → mỗi tuần một dòng Chấm Test, bấm là sang trang Test. Head / Admin xem việc của người khác giữ mỗi lớp một dòng, bấm mở panel. */
  const chamCuaMinh = !xemMotGv && (!laQuanLy || nguoi === 'toi');
  /* N409: HV cùng lớp, cùng loại việc dưới một dòng "n HV"; L20: dòng đã xong xuống cuối mục. Số đếm (`demMuc`, badge) vẫn tính từ việc chưa gộp. */
  const xepMuc = (ds: readonly WorkItem[]) => xepDeHien(ds as any[], homNay, xong, thuTuCu.current!.vt, chamCuaMinh) as WorkItem[];
  /* N337: ở Mọi việc "việc tiếp" đi hết danh sách theo hạn; ở một nhóm thì hết nhóm mới sang nhóm sau. Không trộn hai kiểu: vị trí nhớ (`thuTuCu`) theo khoá việc. */
  const tabThuTu = tabVe === 'tat-ca' ? ['tat-ca'] : tabThat;
  /* Mục của MỌI tab (thứ tự "việc tiếp" đi tiếp sang tab sau) — dòng vẽ = máy chủ + dòng giữ chỗ, cùng lọc hạn. */
  const mucTheoTab = useMemo(() => {
    const hien = theoKhung(hienThi).filter((it) => khopLocNhanh(it, loc, homNay));
    const out = new Map(tabThuTu.map((k) => [k, chiaTab(dongCuaTab(hien, k), k)]));
    const cu = thuTuCu.current;
    const dongVe = [...out.values()].flat().flatMap((m) => m.items), hanCua = (x: WorkItem) => `${x.due}|${x.gio ?? ''}`;
    const kip = new Map(dongVe.filter((x) => x.urgency !== 'overdue').map((x) => [x.key, hanCua(x)]));
    if (!cu || cu.khoa !== khoaLoc) {
      thuTuCu.current = { khoa: khoaLoc, vt: new Map(dongVe.map((x, i) => [x.key, i])), kip };
      return new Map([...out].map(([k, ds]) => [k, ds.map((m) => ({ ...m, items: xepMuc(m.items) }))]));
    }
    /* Dòng chưa thấy: chỗ của dòng gộp nó thuộc (plan mục 4: em cuối của dòng gộp vừa tan), không thì ngay sau dòng đứng trước nó. Ghi lại để lần sau đứng yên. */
    const vuaQua = new Set(dongVe.filter((x) => x.urgency === 'overdue' && cu.kip.get(x.key) === hanCua(x)).map((x) => x.key));
    vuaQua.forEach((k) => cu.vt.delete(k));
    cu.kip = kip;
    for (const m of [...out.values()].flat()) {
      let truoc = -1;
      for (const x of m.items) {
        const v = cu.vt.get(x.key) ?? (vuaQua.has(x.key) ? undefined : cu.vt.get(khoaGopCua(x as any) ?? '')) ?? truoc + 1e-6;
        cu.vt.set(x.key, v);
        truoc = v;
      }
    }
    const vt = (x: WorkItem) => cu.vt.get(x.key)!;
    return new Map([...out].map(([k, ds]) => [k, ds.map((m) => ({ ...m, items: xepMuc([...m.items].sort((a, b) => vt(a) - vt(b))) }))]));
  }, [hienThi, khung, loai, loc, homNay, khoaLoc, tabTvv, lopLoc, tim, xong]);   // eslint-disable-line react-hooks/exhaustive-deps
  const mucs = mucTheoTab.get(tabVe) ?? [];
  /* N409: nhóm "n HV" đang xổ — giữ ở đây để đổi tab, đóng panel, lưu một việc không gập lại; tải lại trang thì gập. */
  const [nhomXo, setNhomXo] = useState<ReadonlySet<string>>(new Set());
  /* v35 L21 · L22 (thay mục "Đã hoàn thành" gập của v34 N142): việc xong 30 ngày của nhóm đang xem chỉ tải khi lọc Đã hoàn thành / Tất cả, hoặc đang tìm
     (số "+ n việc đã hoàn thành khớp") — Chưa hoàn thành không gọi máy chủ. Cụm "Hoàn thành hơn 1 tuần" gập sẵn ở Tất cả, mở sẵn ở Đã hoàn thành / khi tìm. */
  const coMucDx = laViec && !!data;   // N274: cả khi chưa có phạm vi — việc đã xong của mình vẫn xem lại được
  const [cumMo, setCumMo] = useState(false);
  const moCum = tt === 'da' || cumMo || dangTim;
  const qsDx = new URLSearchParams();
  qsDx.set('nhom', tabVe);
  if (loai) qsDx.set('loai', loai);
  if (khung !== 'tat-ca') qsDx.set('khung', khung);
  if (loc !== 'tat-ca') qsDx.set('loc', loc);
  if (tim) qsDx.set('q', q.trim());
  if (lopLoc) qsDx.set('lop', String(lopLoc));
  if (xemMotGv) qsDx.set('nguoi', String(nguoi));
  else if (laQuanLy && nguoi !== 'toi') qsDx.set('nguoi', nguoi);   // N274: Của GV / TVV / BPXL (`gv`) · Tất cả — máy chủ trả theo phạm vi xem
  if (branchId && laQuanLy && nguoi !== 'toi') qsDx.set('branchId', String(branchId));
  if (chiChamDiem) qsDx.set('tabAdmin', '1');
  const taiDx = useDaXong(coMucDx && taiXong ? `/my-work/da-xong?${qsDx}` : null, { xong, moDaXong: !!chon?.xong });
  const maLopLoc = lopLoc ? maLopNho.get(lopLoc) ?? lopCuaCacViec(taiDx.ds ?? []).find((x) => x.id === lopLoc)?.ma ?? null : null;
  /* L24 (XM-10): Lưu trữ › Công việc — việc xong cũ hơn 30 ngày, cùng nhóm / chữ tìm / GV đang xem / lớp đang lọc (Đợt 12 mục 23). */
  const duongLuuTru = (() => {
    const s = new URLSearchParams({ tab: 'viec', nguon: 'cv' });
    if ((TAB_CV as readonly string[]).includes(tab) && !chiChamDiem) s.set('nhom', tab);   // tab Admin (Điểm, Báo cáo PH) không là nhóm của Lưu trữ
    if (tim) s.set('q', q.trim());
    if (xemMotGv && !chiChamDiem) s.set('nguoi', String(nguoi));
    if (lopLoc) {
      s.set('lopViec', String(lopLoc));   // không đặt `lop`: đó là tham số link trỏ tới lớp, Lưu trữ sẽ bỏ chi nhánh mặc định
      if (maLopLoc) s.set('maLop', maLopLoc);   // chỉ để ghi trên nút bỏ lọc ở Lưu trữ
    }
    return `/hoc-vien/luu-tru?${s}`;
  })();
  useEffect(() => { if (taiDx.dem && taiDx.demLoc) setDemTim({ k: khoaTim, dem: taiDx.dem, demLoc: taiDx.demLoc, daCo: taiDx.daCo }); }, [taiDx.dem]);   // eslint-disable-line react-hooks/exhaustive-deps
  const dxDangTai = coMucDx && tt !== 'chua' && !taiDx.ds && !taiDx.loi;
  const dxRong = tt === 'tat' && !dxDangTai && !taiDx.loi && !taiDx.ds?.length && !taiDx.tiep && !xong.size;   // Tất cả, không có việc đã xong nào
  /* N377: danh sách tải lại mà mất việc không do phiên này làm → Đã hoàn thành thiếu việc đó, tải lại; việc đã xong nay lại chưa xong (mở lại từ chỗ khác) cũng vậy. */
  const khoaCu = useRef<{ url: string; ds: ReadonlySet<string> } | null>(null);
  useEffect(() => {
    if (!data || cu) return;
    const nay = new Set(phang(data.dong ?? []).map((x) => x.key)), truoc = khoaCu.current;
    khoaCu.current = { url, ds: nay };
    if ((truoc?.url === url && matNgoaiPhien(truoc.ds, nay, new Set(phang([...giu.values()]).map((x) => x.key)))) || !!taiDx.ds?.some((x) => nay.has(x.key) && !truoc?.ds.has(x.key))) taiDx.reload();
  }, [data, cu]);   // eslint-disable-line react-hooks/exhaustive-deps
  /* N251 ① (PR-38a): `?viec=` (chuông, F5) không có trong việc đang mở / Đã hoàn thành đã tải → MỘT request mở việc theo khoá (`/my-work/mo`: việc đã xong mọi ngày,
     việc người khác mình được xem, việc chỉ thấy qua tuyến — quyền máy chủ). Không mở được → toast lý do + về danh sách, không màn chữ (thay XM SVX / A-5). */
  /* PR-38c (agent PR-40): Admin (trang chấm điểm) vẫn tra link việc chính SOS — trước đây không gửi request, không mở, không báo (N251 ①). Dòng chấm điểm giữ như cũ. */
  /* N287: Admin được giao việc bất kì → tra như mọi người; chỉ dòng CHẤM ĐIỂM giữ như cũ (Đợt 45: xét theo dòng chấm, danh sách loại trước đây sót vi phạm đã xong, Báo cáo PH). */
  const khoaViecGiao = !!viec && !viec.startsWith('score:');
  const canTra = !!viec && !chon && !doiTrang && !!data && !cu && !data.scopeEmpty && !theId && (!chiChamDiem || khoaViecGiao);   // `cu`: danh sách phạm vi cũ đang hiện (vừa mở rộng chi nhánh) → chờ bản mới
  /* PR-04 (K3-03 · B5-03): khoá việc tay `mgmt:<id>` ngoài danh sách (người giao không phụ trách, chi nhánh khác, đã xong / xoá) → MỘT GET chi tiết (quyền máy chủ). */
  const idMgmt = viec ? /^mgmt:(\d+)$/.exec(viec)?.[1] ?? null : null;
  const dxCho = coMucDx && tt === 'da' && !taiDx.ds && !taiDx.loi;   // Đã hoàn thành đang tải — có thể có sẵn dòng, chưa tra
  const traXong = canTra && !idMgmt && !dxCho && !taiDx.ds?.some((y) => y.key === viec);
  const traChiTiet = canTra && !!idMgmt && !dxCho;
  /* N220: chuông bình luận việc chính SOS (`bl=`) mà không mở được việc → chỉ khối Bình luận (khoá nhớ ở đây); mọi trường hợp khác: toast + đóng. */
  const [loiMo, setLoiMo] = useState<string | null>(null);
  const khongMo = (k: string, e: any) => {
    if (params.get('bl') && /^sos_cha:\d+$/.test(k)) { setLoiMo(k); return; }
    if (coTheMoRong && !idMgmt) { daTra.current = null; setMoRong(true); return; }   // thử lại trên danh sách mọi chi nhánh, hết mới báo
    toast.push('error', e?.status === 404 && idMgmt ? t('Việc đã xoá — xem ở Đã xoá.') : e?.message || t('Không mở được việc này.'),
      e?.status === 404 && idMgmt ? { hanhDong: { nhan: t('Đã xoá'), onBam: () => navigate('/hoc-vien/luu-tru?tab=xoa') } }
        : e?.details?.lopId ? { hanhDong: { nhan: t('Mở lớp'), onBam: () => navigate(`/hoc-vien/lop/${e.details.lopId}`) } } : undefined);   // Đợt 61 ý 62
    dong();
  };
  const moNgoai = (w: WorkItem) => {
    ngoai.current.set(w.key, w); setNgoaiLan((n) => n + 1);
    setParams((cu) => {   // params MỚI NHẤT — request về muộn không ghi đè nhóm / lọc vừa đổi
      const x = new URLSearchParams(cu);
      if (w.key !== x.get('viec')) x.set('viec', w.key);   // qua tuyến (N152): khoá chỉ đọc `xem_viec:`
      if (!trongTabK(w, x.get('nhom') ?? tab) && !x.get('loai') && !(w.group === 'xem_viec' && x.get('nhom'))) x.set('nhom', tabCua(w));   // danh sách sang đúng nhóm của việc
      return x;
    }, { replace: true });
  };
  useEffect(() => {
    if (!traChiTiet || !idMgmt || !viec) return;
    let huy = false;
    api.get<{ id: number; title: string; due: string | null }>(`/mgmt-tasks/${idMgmt}`).then((d) => {
      if (huy) return;
      const w = viecCuaBuoc<WorkItem>({ loai: 'mgmt', id: d.id, ten: d.title, han: d.due }, { em: null, lop: { id: null, code: null } });
      if (!w) return;
      nhoBanXem(`/mgmt-tasks/${idMgmt}`, d);   // panel dùng lại bản này — không GET thứ hai
      moNgoai(w);
    }, (e: any) => { if (!huy) khongMo(viec, e); });
    return () => { huy = true; };
  }, [traChiTiet, viec]);   // eslint-disable-line react-hooks/exhaustive-deps
  /* PR-89: panel theo dõi Báo cáo PH vừa sửa hạn cả dòng → khoá dòng đổi: địa chỉ + dòng được chọn theo khoá mới, panel KHÔNG dựng lại (`khoaGoc` giữ key lúc mở). */
  const khoaGoc = useRef(new Map<string, string>());
  const doiKhoa = (tu: string, den: string, due: string) => {
    const w = ngoai.current.get(tu) ?? chon;
    if (viecNay.current !== tu || !w) return;
    if (den !== tu) khoaGoc.current.set(den, khoaGoc.current.get(tu) ?? tu);
    ngoai.current.set(den, { ...w, key: den, due }); setNgoaiLan((n) => n + 1);
    setParams((cu) => { const x = new URLSearchParams(cu); x.set('viec', den); return x; }, { replace: true, state: soMucPanel(stLs) ? { panelSau: soMucPanel(stLs) } : undefined });
    reload();   // T8 hoãn tải lại khi panel mở — ở đây dòng phải đổi hạn / gộp dòng ngay
  };
  /* MỘT request mỗi lần mở khoá: `traXong` chập chờn khi danh sách / Đã hoàn thành tải lại (đổi nhóm) không gọi lại; kết quả chỉ dùng khi `viec` vẫn là khoá đó. */
  const daTra = useRef<string | null>(null);
  const viecNay = useRef(viec);
  viecNay.current = viec;
  useEffect(() => { if (!viec) { daTra.current = null; setMoRong(false); } }, [viec]);
  /* Admin (trang chấm điểm): dòng chấm điểm không tra theo khoá (`canTra`) — không thấy trong chi nhánh mặc định thì mở rộng mọi chi nhánh. */
  useEffect(() => {
    if (viec && chiChamDiem && !khoaViecGiao && data && !cu && !data.scopeEmpty && !timThay && coTheMoRong) setMoRong(true);
  }, [viec, chiChamDiem, khoaViecGiao, data, cu, timThay, coTheMoRong]);
  useEffect(() => {
    if (!traXong || !viec || daTra.current === viec) return;
    const k = viec;
    daTra.current = k;
    api.get<WorkItem>(`/my-work/mo?khoa=${encodeURIComponent(k)}`).then((w) => { if (viecNay.current === k) moNgoai(w); }, (e: any) => { if (viecNay.current === k) khongMo(k, e); });
  }, [traXong, viec]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const x = viec && (!timThay || (tt === 'da' && !timThay.xong)) && !ngoai.current.get(viec)?.xong ? taiDx.ds?.find((y) => y.key === viec) : undefined;
    if (x) moNgoai(x);
  }, [viec, chon, taiDx.ds, tt]);   // eslint-disable-line react-hooks/exhaustive-deps
  /* Số đầu mục chỉ từ máy chủ (`locItems`) — dòng giữ chỗ vừa xong chỉ để vẽ. Đợt 81b (N598, thay PTA 30/11): đếm như đầu trang, số tab và menu (`cuaBan`); dòng của người khác vẫn hiện, mục chỉ có dòng đó thì không ghi số (`khac`). */
  const demMuc = useMemo(() => {
    /* CV-M1 (PTA 02/12): đầu mục đếm cùng đơn vị badge (`donViDem`) — dòng gộp mới không đổi số. */
    return new Map(chiaTab(dongCuaTab(locItems, tabVe), tabVe).map((m) => { const cua = cuaBan(m.items), dv = donViDem(cua).filter((x) => !laDuyetHanVh(x)); return [m.key, { n: dv.length, quaHan: quaHanMuc(m.key, dv, homNay), ganHan: badgeTab(cua, homNay).ganHan, khac: cua.length < m.items.length }] as const; }));
  }, [locItems, tabVe, tabTvv, homNay, laQuanLy]);   // eslint-disable-line react-hooks/exhaustive-deps

  // ------------------------------------------------------------------ việc đang mở ở panel (URL `viec`)
  /* Thứ tự "việc tiếp": đúng thứ tự đang vẽ; dòng gộp thường đi vào từng em; bỏ việc mở trang. `nhom` = nhóm đang vẽ (CV-05: việc kế cùng nhóm). */
  /* VIEC-XONG-AN (PTA rà #1905): việc đang mở đã rời danh sách (dải hết giờ) vẫn đứng ở vị trí đã nhớ — "Việc tiếp ›" không mất. */
  const thuTu = useMemo(() => {
    const vt = (x: WorkItem) => thuTuCu.current?.vt.get(x.key) ?? thuTuCu.current?.vt.get(khoaGopCua(x as any) ?? '');
    return tabThuTu.flatMap((k) => chenTheoViTri((mucTheoTab.get(k) ?? []).flatMap((m) => m.items)
      .flatMap((x) => (x.con && !moCaDong(x) ? x.con : [x])), chon && trongTabK(chon, k) ? chon : null, vt, !!chon && xong.has(chon.key)).map((x) => ({ ...x, nhom: k })))
      .filter((x) => lamTaiCho(x) && (x.key === viec || !moSangTest(x, !chamCuaMinh)));   // dòng Chấm Test đổi sang trang Test nên "Việc tiếp" không dừng ở đó
  }, [mucTheoTab, tabVe, chon]);   // eslint-disable-line react-hooks/exhaustive-deps
  /* Địa chỉ (không `viec`) lúc mở panel bằng một bước lịch sử — đóng chỉ lùi khi bộ lọc chưa đổi, không thì mất lựa chọn lọc vừa bấm. */
  const daDay = useRef<string | null>(null);
  const khongViec = (p: URLSearchParams) => { const x = new URLSearchParams(p); x.delete('viec'); x.delete('panel'); x.delete('lc'); x.delete('ln'); return x.toString(); };
  const cuon = useRef(0);
  const mo = (it: WorkItem, lc?: number, ln?: number | null) => {
    const sang = moSangTest(it, !chamCuaMinh) ?? (lamTaiCho(it) ? null : duongDoiTrang(it));
    if (sang) { navigate(sang); return; }
    khoaGoc.current.clear();
    if (it.key.startsWith('pdc-lop:') || data?.paDangChay?.some((x) => `action:${x.paId}` === it.key && !phang(dsGoc).some((y) => y.key === it.key))) pdcMo.current.set(it.key, it);
    const next = new URLSearchParams(params);
    next.set('viec', it.key);
    if (!trongTabK(it, tabVe) && !params.get('loai') && it.group !== 'xem_viec') next.set('nhom', tabCua(it));   // N152: việc chỉ xem không thuộc tab nào — giữ tab đang đứng   // CV-TAB: việc của tab khác (Việc tiếp) → danh sách sang tab đó
    next.delete('panel');   // việc mới mở ở form, không ở view Case của việc trước
    next.delete('the');     // V8-CV: một panel một lúc — panel việc thay panel duyệt
    next.delete('theo-doi'); next.delete('theo');   // XM SVX: link chuông Đang theo dõi đã chuyển thành việc
    if (lc) next.set('lc', String(lc)); else next.delete('lc');
    if (lc && ln) next.set('ln', String(ln)); else next.delete('ln');
    /* Mở từ danh sách: một bước lịch sử (nút Lùi của điện thoại về danh sách); đổi việc khi panel đang mở: thay tại chỗ (giữ số mục view đã push để đóng lùi đủ). */
    if (viec) setParams(next, { replace: true, state: soMucPanel(stLs) ? { panelSau: soMucPanel(stLs) } : undefined });
    else {
      daDay.current = khongViec(params);
      const v = vungCuon();
      /* GD-20c ([XM-G1] PTA chốt): lưới Ghi kết quả PA ẩn danh sách cả ở máy tính — nhớ chỗ cuộn như điện thoại, Đóng về đúng dòng cũ. */
      if (v && (window.matchMedia(MAN_HEP).matches || (it.group === 'ghi_ket_qua_pa' && moCaDong(it)))) { cuon.current = v.scrollTop; v.scrollTo(0, 0); }
      setParams(next);
    }
  };
  /* 41c: "Việc khác với HV này" cuối panel, lấy từ danh sách đã nạp; bấm thì đổi việc tại chỗ, "Quay lại" về việc trước. */
  const [truocVk, setTruocVk] = useState<{ it: WorkItem; den: string } | null>(null);
  const viecCungHv = useMemo(() => ({ ds: phang(dsGoc), mo: (x: WorkItem) => { if (chon) setTruocVk({ it: chon, den: x.key }); mo(x); } }), [dsGoc, chon?.key, params]);   // eslint-disable-line react-hooks/exhaustive-deps
  /* KHUÔN A: bấm dòng lớp — panel đang mở đúng việc Chấm Speaking thì chỉ đổi lớp, không thì mở việc kèm lớp. */
  const moLopCham = (it: WorkItem, lc: number) => {
    const ln = it.mine ? null : it.ownerId ?? null;
    if (it.key === viec) { const next = new URLSearchParams(params); next.set('lc', String(lc)); if (ln) next.set('ln', String(ln)); else next.delete('ln'); setParams(next, { replace: true }); } else boChuRoi(() => mo(it, lc, ln));
  };
  const dong = () => {
    const lui = daDay.current !== null && daDay.current === khongViec(params);
    daDay.current = null;
    if (lui) navigate(-1 - soMucPanel(stLs));
    else setParams(new URLSearchParams(khongViec(params)), { replace: true });
  };
  /* A-4 (rà luồng 30/11): đổi người xem / tab mà việc đang mở không còn trong danh sách đích → đóng panel và bỏ `viec` khỏi URL (đổi lại không tự hiện lại).
     Nơi gọi bọc `boChuRoi` (còn nháp thì hỏi; nháp ô đã tự lưu khi rời ô). */
  const boViecLac = (next: URLSearchParams, conTrong: (x: WorkItem) => boolean) => {
    if (boViecLacKhoiUrl(next, !!viec, !!chon && conTrong(chon))) daDay.current = null;
  };
  /* Điện thoại: danh sách hiện lại (nút "‹ Công việc" hay nút Lùi) → về đúng chỗ cuộn cũ, SAU khi vẽ (trước đó cuộn neo theo nội dung panel). */
  const coChon = !!chon;
  const vuaCo = useRef(coChon);
  useLayoutEffect(() => {
    if (vuaCo.current && !coChon && window.matchMedia(MAN_HEP).matches) vungCuon()?.scrollTo(0, cuon.current);
    vuaCo.current = coChon;
  }, [coChon]);
  /* ponytail: "đang hiện" đọc từ DOM — nhóm gập, việc sau "Xem thêm", em của dòng gộp chưa mở không được vẽ; nâng lên state nếu DanhSachViec đổi cách vẽ. */
  const dongCua = useMemo(() => dongCuaViec(mucs.flatMap((m) => m.items) as any[]), [mucs]);
  const dangHien = (k: string) => !!document.querySelector(`[data-khoa="${CSS.escape(dongCua.get(k) ?? k)}"]`);
  /* CONG-VIEC-2: việc tiếp đi hết nhóm (`viecTiepTheo`). Hết nhóm → thẻ "Hết việc {nhóm}" + việc đầu nhóm sau (`xoay`: các nhóm sau trước, rồi vòng lên). */
  const viTri = thuTu.findIndex((x) => x.key === viec);
  const xoay = viTri < 0 ? thuTu : [...thuTu.slice(viTri), ...thuTu.slice(0, viTri)];
  /* Ưu tiên việc đang hiện; việc sau "Xem thêm" / vạch gập vẫn là việc còn — không báo "Hết việc" khi nhóm chưa hết (critique P1). */
  const keTiep = viecTiepTheo(thuTu, viec, (x) => !xong.has(x.key), (x) => dangHien(x.key));
  const hienTai = viTri < 0 ? null : thuTu[viTri];
  const keNhomKhac = !hienTai || keTiep ? null
    : xoay.find((x) => x.nhom !== hienTai.nhom && x.mine === hienTai.mine && !laViecChamCheo(x) && !xong.has(x.key)) ?? null;
  const [het, setHet] = useState<{ nhom: string; ke: (WorkItem & { nhom: string }) | null } | null>(null);
  /* CV-2 (N95): bấm tên bước Tuyến → mở việc của bước (có trong danh sách đã nạp — 0 request). L16 (chủ SP 07/12 ảnh 9): bỏ "‹ {việc trước}" theo lịch sử
     (còn sót khi chọn việc khác ở danh sách) — việc con có nút "Quay lại việc chính" tính từ chính việc đang mở (`BaoDuongCha`, KhungPanel). */
  /* CV-2 (PTA rà #2428): việc chính không có trong danh sách người xem (TVV) → dựng từ việc con đang mở (`ngoai` khai trên `chon`); panel tự đọc `GET /tuyen/phoi_hop/{lượt}`. */
  const chaNgoai = (id: number): WorkItem | null => chon && chon.studentId !== null ? {
    ...chon, key: `sos_cha:${id}`, group: 'phoi_hop_sos', attemptId: id, tieuDe: `SOS · ${chon.studentName}`, due: null, con: undefined, viecId: undefined, mine: false, ownerId: null, owner: null,   // ownerId null: không rơi vào tóm tắt "theo dõi việc người khác" — quyền do máy chủ (coTheSua)
  } : null;
  /* So với việc đang mở LÚC BẤM: Hoàn tác ở thông báo gọi hàm của lần vẽ trước (N639). */
  const moiNhat = useRef({ viec, dong }); moiNhat.current = { viec, dong };
  const moBuoc = (v: { loai: string; id: number; khoa?: string | null }, em?: EmTuyen) => {
    const x = v.loai === 'sos_cha' ? phang(dsGoc).find((y) => y.key === `sos_cha:${v.id}`) ?? chaNgoai(v.id)   // N91: việc chính "SOS · {HV}" (khoá = lượt)
      : phang(dsGoc).find((y) => khopBuoc(v, y) && lamTaiCho(y));
    const moX = (w: WorkItem) => boChuRoi(() => { if (!phang(dsGoc).some((y) => y.key === w.key)) ngoai.current.set(w.key, w); mo(w); });
    if (x) return x.key !== moiNhat.current.viec ? () => moX(x) : null;
    /* KC-3 (N126 ①): việc của bước không trong danh sách người xem (đã xong · người khác · ngoài phạm vi lọc) → dòng tối thiểu từ bước, CÙNG panel; quyền máy chủ. */
    return moBuocChung(v, em ?? null, (w) => { if (w.key !== moiNhat.current.viec) moX(w); }, (chu) => toast.push('error', chu));
  };
  /* NHẸ HƠN PR-2a ([XM-C] đề xuất): Admin bấm dòng Nhập điểm → panel lớp (em · thiếu · người phụ trách); "Nhập điểm ›" mở lưới cũ — nhớ theo việc đang mở. */
  useEffect(() => { setHet(null); }, [viec]);
  /* G1-13 / G4-18: giữ bản dòng lúc lưu LẦN ĐẦU — lưu tiếp (Lưu L rồi Vắng R) không đổi dòng vừa xong thành phần còn lại ("✓ Reading · 1 bài"). */
  /* T8: đã hoàn tác → dòng hiện lại ngay từ bản đang có (danh sách chưa tải lại khi panel còn mở). */
  const boAnCho = (k: string) => { danhDauVuaLam(k, false); setAnCho((m) => { if (!m.has(k)) return m; const n = new Map(m); n.delete(k); return n; }); };
  /* KC-1: panel báo đổi thuộc tính (`BaoDoiViec`) — không giấu dòng; mở lại sau Hoàn thành → dòng hiện lại (bỏ giữ chỗ "✓ Đã lưu"). */
  /* PR-36b (f): Hoàn tác ở toast chạy closure của lần bấm trước (có thể trước một lần tải lại) — so / ghi bản danh sách MỚI NHẤT, không bản cũ trong closure
     (bản cũ: dòng việc chính SOS vừa Hoàn thành lại không ẩn / biến khỏi danh sách). */
  const baoDoiViec = (v: DoiViec) => {
    const data = dataNay.current;
    const k = `${v.loai}:${v.id}`;
    if (v.daGiao) { if (phang(data?.dong ?? []).some((y) => y.mine && (y.key === chon?.key || giaoCuaDong(y)?.join(':') === k))) invalidate('/my-work'); return; }   // K2-L11: danh sách còn ghi của tôi → tải lại lúc đóng khung (T8)
    const khop = phang(dsGoc).filter((y) => giaoCuaDong(y)?.join(':') === k).map((y) => y.key);
    setDoiTam((m) => new Map(m).set(khop.length || !chon ? k : `dong:${chon.key}`, { ...v, ban: data }));
    if (!v.moLai && !v.taiLai) return;
    if (v.taiLai && chon && !ngoai.current.has(chon.key)) ngoai.current.set(chon.key, chon);   // N279 ⑥: việc vừa rời danh sách (chờ GVCN sửa) — panel đang mở giữ nguyên, còn "Đã trả lại · Hoàn tác"
    /* PR-48 ④: việc mở lại mà bản danh sách đang hiện không có dòng của nó (mở từ ngoài danh sách / máy chủ đã bỏ — vd Thu hồi lần xử lý sau khi tải lại),
       hoặc Hoàn tác đổi trạng thái (`taiLai`) → tải danh sách MỘT lần (ngoại lệ T8) để dòng + số lô đúng ngay. */
    if (v.taiLai || !phang(data?.dong ?? []).some((y) => y.key === chon?.key || giaoCuaDong(y)?.join(':') === k)) reload();
    /* Chủ SP 09/12 trưa: bỏ hoàn thành việc mở từ "Đã hoàn thành" — đầu panel thôi ghi "Hoàn thành {ngày}". */
    const n = v.moLai && chon && ngoai.current.get(chon.key); if (n && n.xong) ngoai.current.set(n.key, { ...n, xong: '' });
    /* N252: + dòng đang mở — panel nhóm báo id việc của HV đầu (khớp dòng con), dòng nhóm đang giữ "✓ đã xong" cũng phải hiện lại. */
    for (const r of new Set([...khop, ...(chon ? [chon.key] : [])])) {
      boAnCho(r);
      setGiu((m) => { if (!m.has(r)) return m; const n = new Map(m); n.delete(r); return n; });
      setDai((m) => { if (!m.has(r)) return m; const n = new Map(m); n.delete(r); return n; });
    }
  };
  const daLam = (it: WorkItem) => { if (pdcMo.current.has(it.key)) return; danhDauVuaLam(it.key, true); setAnCho((m) => new Map(m).set(it.key, dataNay.current)); setGiu((m) => (m.has(it.key) ? m : new Map(m).set(it.key, it))); setOLai((s) => new Set(s).add(it.key)); datDai(it.key, {}); };   // TU2-4: việc dựng từ PA chưa tới hạn không phải dòng giữ chỗ
  /*
   * M6 6b-3 (mockup panel-pilot ②b, ②d): việc vừa lưu bằng "· việc tiếp ›" — dải "✓ … · Hoàn tác" ở đầu việc kế (`den`) hoặc thẻ "Hết việc" (`den` = null);
   * Hoàn tác xong mở lại việc đó để làm lại (`lan` dựng lại panel đang mở, không giữ "✓ Đã lưu" cũ).
   */
  const [vuaLuu, setVuaLuu] = useState<{ x: DaLuuPanel; tu: WorkItem; /** N552: lưu ở việc khác trong khung của `tu`. */ khac?: number | string; den: string | null; lan: number } | null>(null);
  const [lan, setLan] = useState(0);
  const toast = useToast();
  const noiDai = choDaiVuaLuu(vuaLuu && { tu: vuaLuu.tu.key, den: vuaLuu.den }, chon?.key ?? null, !!het);
  const daiVuaLuu = vuaLuu && noiDai && (
    <DaiVuaLuu key={vuaLuu.lan} x={vuaLuu.x} ai={vuaLuu.tu.studentId !== null ? vuaLuu.tu.studentName : null}
      onHoanTac={() => { const tu = vuaLuu.tu; if (vuaLuu.khac != null) { setVuaLuu(null); lamViecKhac(vuaLuu.khac); toast.push('ok', t('Đã hoàn tác')); return; } boAnCho(tu.key); setVuaLuu(null); setHet(null); ghiHoanTac(tu.key, null); toast.push('ok', t('Đã hoàn tác')); if (tu.key === chon?.key) setLan((n) => n + 1); else boChuRoi(() => mo(tu)); }} />
  );
  const viecVuaLuu = {
    ten: keTiep ? (keTiep.studentId !== null ? keTiep.studentName : tenBoEm(keTiep)) : null,   // A1-08: "Tiếp: {tên em}" một dòng (loại việc đã ở nút chính)
    bao: (x: DaLuuPanel | null, oLai?: boolean) => {
      if (!chon) return;
      /* N272 a6: Hoàn tác trong panel (thẻ PA) — về chưa xong; danh sách "Đã hoàn thành" tải trước lúc Hoàn tác còn dòng này → tải lại MỘT lần. */
      /* N552: danh sách đã tải lại sau khi việc này xong (lưu ở Case khác trong khung) thì không còn dòng để hiện lại → tải lại. */
      if (!x && !phang(dataNay.current?.dong ?? []).some((y) => y.key === chon.key)) reload();
      if (!x) { ghiHoanTac(chon.key, null); invalidate('/my-work'); return; }
      setVuaLuu((v) => ({ x, tu: chon, den: oLai ? chon.key : keTiep?.key ?? null, lan: (v?.lan ?? 0) + 1 }));
      if (x.hoanTac) ghiHoanTac(chon.key, x.hoanTac);
    },
  };
  /*
   * N552: trong khung của một việc, người dùng làm sang việc khác (Case kỹ năng khác, việc chính SOS). Việc đó có dòng → bấm chip mở đúng dòng; làm tại chỗ thì
   * nhớ dòng của nó rồi tải lại MỘT lần: `xong` chỉ ghi ✓ dòng máy chủ không còn trả, Hoàn tác thì dòng về chưa xong. Dòng gốc giữ nguyên ✓ / chưa ✓.
   */
  const lamViecKhac = (cua: number | string) => {
    const ds = dongCuaViecKhac(phang(dataNay.current?.dong ?? []), cua);
    if (chon && !ngoai.current.has(chon.key)) ngoai.current.set(chon.key, chon);   // việc đang mở rời danh sách theo thì panel vẫn đứng
    if (ds.length) {
      setGiu((m) => new Map([...ds.map((x) => [x.key, x] as const), ...m]));
      setOLai((s) => new Set([...s, ...ds.map((x) => x.key)]));
    }
    reload();
  };
  const laCase = (x: WorkItem) => NHOM_CASE_LO.has(x.group);
  const caseKhacViec = {
    mo: (caseId: number, ve = false) => {
      const x = dongMoCase(phang(dsGoc).filter(laCase), [...giu.values()].filter(laCase), caseId);
      if (!x || x.key === viec) return false;
      (ve ? viecCungHv.mo : mo)(x);   // chữ đang gõ nằm trong nháp của việc cũ (`NhapViec`), mở lại thì còn
      return true;
    },
    lam: lamViecKhac, taiLai: reload,
    vua: (cua: number | string, x: DaLuuPanel) => { if (chon) setVuaLuu((v) => ({ x, tu: chon, khac: cua, den: keTiep?.key ?? null, lan: (v?.lan ?? 0) + 1 })); },
  };
  /* v35 b1 (L20): bỏ dải "✓ Đã lưu" trên dòng — dòng vừa xong hiện ngay nền xanh + ✓ ngày cuối mục; Hoàn tác ở thông báo của panel. */
  /* V5 (truy vết mục 3 BỎ): không tự mở việc đầu, không tự sang việc kế sau lưu — chỉ "Lưu · việc tiếp ›" / "Việc tiếp ›" trong panel chuyển việc. */

  // ------------------------------------------------------------------ lọc người + chip đang lọc (OV-15d, mockup 2 mục 3: 11 lựa chọn → 3)
  /* N128 ④: lối cũ "tạo việc từ báo cáo kỳ họp" (`/cong-viec/van-hanh?tao=1&nhom&baoCao&periodId` → CongViecPage chuyển về đây) — mở sẵn "Việc tuỳ chỉnh", điền nhóm / báo cáo. */
  const [taoSan] = useState(() => (params.get('tao') === '1' ? { nhom: params.get('nhomTao') ?? undefined, baoCao: params.get('baoCao') ? Number(params.get('baoCao')) : null, ky: params.get('periodId') } : null));
  const [giaoViec, setGiaoViec] = useState(!!taoSan);
  /** N640: nháp mở từ "Tạo việc lặp" chọn sẵn Hằng tuần. */
  const [lapSan, setLapSan] = useState(false);
  const [demLap, setDemLap] = useState<{ dang: number; dung: number } | null>(null);
  useEffect(() => { if (taoSan) setParams((q) => { const n = new URLSearchParams(q); for (const k of ['tao', 'nhomTao', 'baoCao', 'periodId']) n.delete(k); return n; }, { replace: true }); }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  /* BO-QUA-XEP-MT: Bỏ qua (ẩn ngay + toast Hoàn tác) · Khôi phục (khu "Đã bỏ qua"). Chỉ ẩn VIỆC — lịch, PA, Case giữ nguyên; máy chủ kiểm quyền. */
  const doiAnTam = (key: string, an: boolean) => setAnTam((s) => { const n = new Set(s); if (an) n.add(key); else n.delete(key); return n; });
  /*
   * KC-1b (N127): Khẩn cấp của việc THEO LUẬT đang mở (không giao được — chấm, Case, Báo cáo PH…; không phải dòng gộp): nút ở khối đầu panel (`NutKhanDong`)
   * hoặc đầu panel khi panel không có khối. Bật / tắt áp ngay lên dòng của bản đang hiện (`doiTam` khoá `dong:{khoá}`), Hoàn tác ngắn (toast).
   */
  const [khanDung, setKhanDung] = useState(0);   // số nút đặt trong khối đầu (0 → đầu panel vẽ nút)
  const [khanDang, setKhanDang] = useState(false);
  const [khanLoi, setKhanLoi] = useState<{ key: string; chu: string } | null>(null);   // lỗi theo việc — Hoàn tác lỗi sau khi đã đổi việc không hiện nhầm chỗ
  useEffect(() => setKhanLoi(null), [data]);   // bản mới về (sau 409 / đổi) → trạng thái đúng đã hiện, bỏ câu lỗi cũ
  const chonKhan = chon && !chon.con?.length && !giaoCuaDong(chon) && !chon.khungViec && (chon.khanDuoc || chon.khan) ? chon : null;
  const doiKhanDong = async (it: WorkItem, bat: boolean, choHoanTac = true) => {
    setKhanDang(true); setKhanLoi(null);
    try {
      await api.post('/viec-khan', { khoa: it.key, nhom: it.group, khan: bat, khanCu: !bat });
      setDoiTam((m) => new Map(m).set(`dong:${it.key}`, { loai: 'dong', id: 0, khan: bat, han: it.due, gio: it.gio, ban: data }));
      invalidate('/my-work');
      if (choHoanTac) toast.hoanTac(bat ? t('Đã bật Khẩn cấp') : t('Đã tắt Khẩn cấp'), () => void doiKhanDong(it, !bat, false), { key: `khan:${it.key}` });
    } catch (e: any) {
      const chu = e?.message ?? t('Không lưu được');
      if (choHoanTac) setKhanLoi({ key: it.key, chu }); else toast.push('error', chu);
      if (e?.status === 409) reload();
    } finally { setKhanDang(false); }
  };
  const khanDong: KhanDong | null = chonKhan ? { khan: !!chonKhan.khan, duoc: !!chonKhan.khanDuoc, dang: khanDang, loi: khanLoi?.key === chonKhan.key ? khanLoi.chu : null,
    doi: () => void doiKhanDong(chonKhan, !chonKhan.khan), dung: (d) => setKhanDung((n) => n + d) } : null;
  const guiBoQua = (key: string, boQua: boolean) => api.post('/my-work/bo-qua', { key, boQua }).then(() => invalidate('/my-work'));
  const khoiPhuc = (key: string) => guiBoQua(key, false)
    .then(() => { doiAnTam(key, false); toast.push('ok', t('Đã khôi phục'), { key: `bo-qua-${key}` }); })
    .catch((e: any) => toast.push('error', e?.message ?? t('Chưa hoàn tác được — thử lại.'), { key: `bo-qua-${key}` }));
  const boQua = (x: WorkItem) => {
    doiAnTam(x.key, true);
    if (x.key === viec) dong();
    guiBoQua(x.key, true)
      .then(() => toast.hoanTac(t('Đã bỏ qua: {viec}', { viec: dich(x.tieuDe) }), () => { void khoiPhuc(x.key); }, { key: `bo-qua-${x.key}` }))
      .catch((e: any) => { doiAnTam(x.key, false); toast.push('error', e?.message ?? t('Chưa bỏ qua được — thử lại.')); });
  };
  const coLoc = loc !== 'tat-ca' || !!loai || typeof nguoi === 'number' || khung !== 'tat-ca' || dangTim;
  const xoaLoc = () => {
    const next = new URLSearchParams(params);
    for (const k of ['loc', 'loai', 'q', 'lop']) next.delete(k);
    setGo('');
    if (typeof nguoi === 'number') next.delete('nguoi');
    if (khung !== 'tat-ca') { nhoKhung('cong-viec', 'tat-ca'); next.set('khung', 'tat-ca'); }
    setParams(next, { replace: true });
  };
  const nutXoaLoc = <button type="button" className="btn btn-sm" onClick={xoaLoc}>{dangTim ? t('Bỏ tìm và lọc') : t('Xoá lọc')}</button>;
  /* N141: tên người đang xem — bộ chọn báo khi chọn; mở bằng địa chỉ thì lấy từ dòng việc đã nạp. */
  const tenGvDong = typeof nguoi === 'number' ? ((tenNguoi?.id === nguoi ? tenNguoi.ten : null) ?? dsGoc.find((x) => x.ownerId === nguoi)?.owner ?? null) : null;
  /* Chip bộ lọc đến từ link (Tổng quan, chuông): mỗi chip có ✕ (C10). */
  const chipLoc: { k: string; nhan: string; bo: () => void }[] = [
    /* CV-1 (N93): bỏ "Lọc thêm" — lọc hạn chỉ còn đến từ link (chip ✕); Khẩn cấp là chip bật / tắt trên hàng phạm vi. */
    ...(loc !== 'tat-ca' && loc !== 'khan' ? [{ k: 'loc', nhan: LOC_NHANH_LABEL[loc], bo: () => setParam('loc', null) }] : []),
    ...(loai ? [{ k: 'nhom', nhan: NHAN_LOAI_VIEC[loai] ?? NHOM_VIEC_LABEL[nhomViecCua(loai)]   /* CHUONG-V2: cùng tên dòng loại ở chuông / Tổng quan (`loai=`) */, bo: () => {
      const next = new URLSearchParams(params); next.delete('nhom'); next.delete('loai'); setParams(next, { replace: true });
    } }] : []),
    /* DEM-VIEC (chủ SP 18/11: Công việc "3 việc" trong khi Tổng quan "85 việc" — khung Fast Track nhớ trên máy, nằm kín trong "Lọc thêm"): bộ lọc phụ đang bật
       luôn hiện thành chip ✕ (kể cả khi "Lọc thêm" đóng) — số đầu trang theo đúng bộ lọc đang thấy. */
    ...(khung !== 'tat-ca' ? [{ k: 'khung', nhan: khung === 'ft' ? 'Fast Track' : t('Lớp thường'), bo: () => { nhoKhung('cong-viec', 'tat-ca'); setParam('khung', 'tat-ca'); } }] : []),
    ...(typeof nguoi === 'number' && !nhanChon && !tenDoi ? [{ k: 'gv', nhan: tenGvDong ?? t('một GV'), bo: () => setParam('nguoi', null) }] : []),   // N141: có bộ chọn thì ✕ cạnh tên
  ];
  /* Chờ bạn duyệt — OV-15h1: đếm theo chi nhánh đang lọc (cùng `cn` hộp thẻ đọc); SUA-LOI-CV: đang xem việc MỘT GV thì không có (yêu cầu là của người xem). */
  const [khuDuyet, setKhuDuyet] = useState<HTMLDivElement | null>(null);
  /* AUDIT-UI B6 (mockup `.hang-loc`): hàng lọc Hộp duyệt hết bề ngang ngay dưới hàng tab — `HopChoDuyet` vẽ vào ô này. */
  const [khuLocDuyet, setKhuLocDuyet] = useState<HTMLDivElement | null>(null);
  /* 42c: số của đúng danh sách đang lọc ở trang Duyệt; chưa tải xong thì dùng số của cột mục. */
  const [demYc, setDemYc] = useState<{ n: number; quaHan: number; daXuLy: boolean } | null>(null);
  const [khuLocTheo, setKhuLocTheo] = useState<HTMLDivElement | null>(null);
  const [demTheo, setDemTheo] = useState<{ loc: number; tat: number; cn: number | null; bo: string } | null>(null);   // số của Đang theo dõi — danh sách tự nạp nên báo lên đầu trang và cột mục; chưa mở lần nào thì cột không số
  /* CV-1 (mockup v30 b10): "Vừa xong" — mục gập cuối nhóm (thay chip "✓ n xong hôm nay"); dòng còn dải "✓ Đã lưu" thì chưa vào.
     ponytail: việc đã lưu trong phiên này (`giu`), mất khi tải lại trang — đủ "7 ngày" cần máy chủ trả việc đã xong ([XM-2] khop-khac CV-1). */
  const vuaXong = useMemo(() => [...giu.values()].filter((x) => xong.has(x.key) && !dai.has(x.key) && !oLai.has(x.key) && trongTabK(x, tabVe)),
    [giu, xong, dai, oLai, tabVe]);   // eslint-disable-line react-hooks/exhaustive-deps
  /* v35 L20 · L22 (mockup a2, a3): lọc Tất cả / Đã hoàn thành — việc xong ≤ 7 ngày (máy chủ 30 ngày + việc vừa xong trong phiên) vào CUỐI đúng mục,
     8 – 30 ngày ở cụm cuối trang. Chỉ ghép dữ liệu đã tải, không gọi thêm. */
  const moc7 = addDaysIso(homNay, -7);
  const ganDay = useMemo(() => {
    if (tt === 'chua' || !coMucDx) return [];
    const coSan = new Set(mucs.flatMap((m) => phang(m.items).map((x) => x.key)));
    return gopVuaXong(vuaXong.filter((x) => theoKhung([x]).length > 0 && khopLocNhanh(x, loc, homNay)), (taiDx.ds ?? []).filter((x) => tabVe === 'tat-ca' || (x.xong ?? homNay) >= moc7),   // N337: Mọi việc chia theo tuần xong, không cắt 7 ngày
      (x) => trongTabK(x, tabVe) && !oLai.has(x.key) && !dai.has(x.key)).filter((x) => !coSan.has(x.key));
  }, [tt, coMucDx, mucs, vuaXong, taiDx.ds, moc7, tabVe, oLai, dai, tim, lopLoc, khung, loai, loc]);   // eslint-disable-line react-hooks/exhaustive-deps
  const mucHien = useMemo(() => ghepMucXong(mucs, ganDay, tt, tabVe, homNay, t('Đã xong')), [tt, mucs, ganDay, homNay, tabVe]);
  const xongHien = useMemo(() => (ganDay.length ? new Set([...xong, ...ganDay.map((x) => x.key)]) : xong), [xong, ganDay]);
  /* N128 ④: bảng giao việc riêng đã bỏ — đầu tab Vận hành có "Hạng mục…" (cùng hộp cũ) thay lối "Tất cả việc đã giao ›". */
  const cnGrant = [...new Set((session?.grants ?? []).map((g) => g.branchId))];
  const loiVanHanh = <NutNhomViec branchId={branchId} cnMot={cnGrant.length === 1 && cnGrant[0] != null ? cnGrant[0] : null} onDoi={() => invalidate('/my-work')} />;
  /* GV-2 (mockup v22 G8a): BPXL (`trangDauTest`, không dạy lớp) — không khối "Lớp của tôi" / "+ Task" của GV. */
  /* PR-05 (B1-06): số trên "Yêu cầu của tôi" — GV không có `/yeu-cau/dem` của khung App (chỉ người duyệt): MỘT GET nhẹ (một câu GROUP BY), không tải danh sách thẻ. */
  const demToi = useApi<DemYeuCau>(laGv && session?.nav?.workRequests ? '/yeu-cau/dem' : null, []).data;
  /* GD-1: "Lớp của tôi" — phân công trong phiên + việc đã nạp (`/my-work`), không request thêm. */
  const dongLop = useMemo(() => (laGv ? dungLopCuaToi(session?.assignments ?? [], dsGoc, data?.testSapToi, moCaDong, data?.lopKetThuc, data?.lopTungDay) : []),
    [laGv, session?.assignments, dsGoc, data?.testSapToi, data?.lopKetThuc, data?.lopTungDay]);
  const [xemLop, setXemLop] = useState(false);
  /* Phạm vi (Của tôi · Của TVV · Tất cả) đang xem trước khi mở một người: bấm lại người đó hay ✕ thì về đây. */
  const pvTruoc = useRef<string>(nguoiMacDinh);
  if (typeof nguoi !== 'number') pvTruoc.current = nguoi;
  /* GD-8 (mockup v21 ④, [XM-13]): trang đầu TVV — MỘT GET em + chỉ số (`/tong-quan/tvv/em`); việc từng em từ `/my-work` đã nạp. */
  const hvTvv = useApi<{ em: EmTvv[]; chiSo?: ChiSoTvv }>(laTvv ? '/tong-quan/tvv/em' : null, [laTvv]);
  /* N458 (chủ SP 25/12): MỘT nút "+ Task" cho mọi vai — khung có sẵn theo quyền trong phiên. TVV (GD-8 ④ R4.5): Hỏi tình hình chọn trong HV của tôi đã nạp. */
  const task = useMemo(() => mucTaskCongViec(session?.grants ?? [], laGv && dongLop.length > 0, laTvv), [session?.grants, laGv, dongLop, laTvv]);
  /* CV-TAB (mockup v17 `.tom`): đầu trang "n việc · m quá hạn" — đếm dòng (`demDongViec`), cùng phạm vi lọc người / khung với badge tab. */
  /* GD-9 ([XM-9a]): GV / TVV — "n việc" đếm DÒNG CỦA TÔI (`dongCuaToi`, cùng hàm chuông / Tổng quan); việc làm thay vẫn trong danh sách, ghi riêng "· n làm thay". */
  /* CV-1 (mockup b9): chip Khẩn cấp bật → đếm theo chip. */
  const tong = useMemo(() => { const ds = loc === 'khan' ? locItems : items; return soTheoHan(demDongViec(laQuanLy ? ds : dongCuaToi(ds))); }, [items, locItems, loc, laQuanLy]);   // eslint-disable-line react-hooks/exhaustive-deps
  /* NHẸ HƠN PR-2a: số trên nút "Của GV" = số quá hạn của GV (cùng lọc quá hạn + sắp đến) — chỉ khi danh sách "tất cả" đã nạp (đang ở Của GV / Tất cả), +0 request. */
  const soGvQuaHan = laQuanLy && data && nguoi !== 'toi' && typeof nguoi !== 'number' ? demDongViec(theoKhung(((ds) => (chiChamDiem ? gopDiemAdmin(ds) : ds))(locNguoi(dsGoc, 'gv')))).quaHan : null;
  const conViec = useMemo(() => demDongViec(tatCaViec).n > 0, [tatCaViec]);
  const chiCc = !conViec && tatCaViec.some(laViecChamCheo);
  /* brief 7: việc của người khác (QL xem GV / Tất cả) = theo dõi; `chiXem` = đang xem đúng một GV. Việc chưa có người (Phân công…) không phải của ai — làm được. */
  /* A3-05: CX gặp việc chấm "Chưa có người" — CX không sửa điểm (N52) → chỉ xem: dòng không nút "Nhập điểm", panel "Chỉ xem · …" tiêu đề "Điểm …".
     Chỉ nhóm chấm: việc chưa có người khác máy chủ không gửi cờ làm được (`lamThayCua` trả false khi chưa có người) — CX làm được nhiều việc phía TVV. */
  const chiXemCx = (it: WorkItem) => laCx && !it.mine && it.ownerId === null && it.group === 'score';
  const theoDoi = (it: WorkItem) => !!data?.chiXem || (!it.mine && it.ownerId !== null) || chiXemCx(it);
  /* N56 ① → N64 (chủ SP 22/11 "cứ làm luôn"): việc của người khác mà mình làm thay được (`lamThay` máy chủ) mở THẲNG form (bcph 30/11: không dải / nhãn "làm thay" — Phụ trách ở trường bình thường);
     không nút "Làm thay" / "Chỉ xem". Không có quyền → tóm tắt chỉ đọc. Quyền máy chủ không đổi. */
  /* GV-2 (N58): việc giao được (Trao đổi với PH · Meeting) có cờ quyền từ máy chủ ở chính panel — mở THẲNG panel như việc của mình (`theoDoiChon` false; nhãn đầu panel vẫn "Theo dõi") (khối Phụ trách: Head / CX "Đổi"; không quyền ghi thì form chỉ xem), không tóm tắt. */
  const coKhoiGiao = !!chon && /^(bao_ph_yt|phoi_hop_tvv|meeting_xep_lich|meeting_ket_qua)$/.test(chon.group) && !chon.con?.length;
  const theoDoiViec = !!chon && theoDoi(chon);
  const theoDoiChon = theoDoiViec && !coKhoiGiao;
  const coLamThay = !!(chon as { lamThay?: boolean } | null)?.lamThay;
  const nhanNhom = chon ? (laViecChamCheo(chon) ? t('Chấm Speaking') : /^(meeting_|phoi_hop_tvv$)/.test(chon.group) ? t('Meeting CX/GĐCN')   // GV-2 (mockup v22 G8): "Việc · Meeting CX/GĐCN"
    : dich(NHOM_VIEC_LABEL[nhomCuaViec(chon)])) : '';
  const dauPanel = chon ? {
    loai: `${theoDoiChon && coLamThay ? t('Việc') : chiXemCx(chon) ? t('Chỉ xem') : theoDoiViec ? t('Theo dõi') : t('Việc')} · ${nhanNhom}`, nguoiLam: theoDoiViec ? chon.owner : null, chiXem: chiXemCx(chon),
    dai: noiDai === 'viec' && daiVuaLuu ? daiVuaLuu : undefined,
    /* Khuôn A (24/11): "Bỏ qua" chuyển từ dòng vào ⋯ đầu panel (chỉ việc máy chủ báo bỏ qua được, không phải việc theo dõi). */
    khan: khanDong && khanDung <= 0 ? <NutKhanDong dauPanel /> : undefined,
    ghim: chon.boQuaDuoc && !chon.con?.length && !theoDoiViec ? <MenuDong giuMenu nhan={t('Thao tác phụ')} lopNut={NUT_DONG} muc={[{ key: 'bo-qua', nhan: t('Bỏ qua việc này'), onChon: () => boQua(chon) }]} /> : undefined,
  } : null;

  /* Tên nhóm cho thẻ "Hết việc" — cùng nhãn tab (QL: "Việc quản lý"). */
  const tenNhom = tenTab;
  /* GV-2: tab "Đang theo dõi" — việc đang mở ở panel chỉ đọc (`theo=loai:id`, cùng kiểu `viec=`); dòng chọn nhớ bản dòng (panel đứng khi tải lại). */
  const theo = tab === 'theo-doi' ? params.get('theo') ?? theoDoiUrl : null;
  const [theoDong, setTheoDong] = useState<DongTd | null>(null);
  /* TUYEN-3: dòng tuyến khoá `tuyen:{loai}:{khoa}` (như `khoaTd`, không import để TabTheoDoi tải khi cần). */
  const khoaTheo = (d: DongTd) => (d.tuyen ? `tuyen:${d.tuyen.loai}:${d.tuyen.khoa}` : `${d.loai}:${d.refId}`);
  /* N640: việc lặp đang mở ở khung phải (`lap=`). */
  const lapChon = tab === 'viec-lap' ? Number(params.get('lap')) || null : null;
  const theoChon = theo && theoDong && khoaTheo(theoDong) === theo ? theoDong : null;
  /* NHẸ HƠN: panel bám mép phải (KhungPanel tại chỗ, ≥ 1024) đang mở → đầu trang + danh sách bó về cột trái min(556 px, 42 % − 48 px); không mở → bố cục cũ. */
  /* N226, N458: "+ Task" › "Việc tuỳ chỉnh" = panel việc NHÁP tại chỗ (cột phải, như mọi panel việc). Mở việc khác → panel nháp nhường chỗ (đã hỏi "Bỏ chữ đang gõ?" ở `boChuRoi`). */
  useEffect(() => { if (chon || theId || theoChon || lapChon) setGiaoViec(false); }, [chon?.key, theId, theoChon, lapChon]);   // eslint-disable-line react-hooks/exhaustive-deps
  /* PR-03 (K3-21): giao xong → mở việc vừa giao bằng `?viec=mgmt:<id>` (dòng tối thiểu, panel đọc bản máy chủ vừa trả — 0 GET); Hoàn tác (toast của panel nháp
     đã đóng) đóng luôn panel việc đó. `moiNhat` (trên) = `viec` / `dong` của lần vẽ mới nhất cho callback chạy sau. */
  const vuaGiao = useRef<string | null>(null);
  const moViecVuaGiao = (id: number, ten: string) => {
    const w = viecCuaBuoc<WorkItem>({ loai: 'mgmt', id, ten }, { em: null, lop: { id: null, code: null } });
    if (!w) return;
    vuaGiao.current = w.key; ngoai.current.set(w.key, w); setGiaoViec(false); mo(w);
  };
  const dongGiaoViec = () => { setGiaoViec(false); const m = moiNhat.current; if (m.viec && m.viec === vuaGiao.current) { vuaGiao.current = null; m.dong(); } };
  const moGiaoViec = (lap = false) => boChuRoi(() => { if (chon) dong(); if (theId) setParam('the', null); if (theoChon) setParam('theo', null); if (lapChon) setParam('lap', null); setLapSan(lap); setGiaoViec(true); });
  const moLap = (id: number | null) => boChuRoi(() => { const x = new URLSearchParams(params); x.delete('viec'); if (id) x.set('lap', String(id)); else x.delete('lap'); setGiaoViec(false); setParams(x, { replace: true }); });
  const coPanel = !!(chon || theoChon || lapChon || giaoViec);   // thẻ duyệt (`the=`) mở tại dòng (v24 H1) — không cột phải, đầu trang không co
  /* KHUÔN A (24/11): chưa mở panel: danh sách rộng hết khung (GV / TVV: cạnh khối phải 420 px); mở panel 720 → danh sách min(680 px, 100vw − 784 px), không co thêm. */
  const coBen = (laGv || laTvv || !!tenDoi) && tab !== 'duyet' && tab !== 'theo-doi' && tab !== 'viec-lap' && !data?.scopeEmpty;
  const coNhom = coBen && !!tenDoi;
  /* N585: số của từng người trong nhóm (đường của hộp Chọn người). Chỉ tải khi cột đang hiện; cột ẩn (panel mở, Chờ duyệt, Đang theo dõi, màn hẹp đang xem Việc)
     thì giữ đường cũ, làm mới hoãn tới lúc cột hiện lại. */
  const manHep = useManHinh(MAN_HEP), duongNhom = useRef<string | null>(null);
  const hienNhom = coNhom && !coPanel && !(viec && !data) && (!manHep || xemLop);   // mở thẳng một việc: đang tải thì chờ, panel sắp che cột
  if (hienNhom) duongNhom.current = `/my-work/nguoi-chon${branchId ? `?branchId=${branchId}` : ''}`;
  const nhomLead = useApi<{ ds: NguoiChon[] }>(duongNhom.current, [], { giuCu: true, hoanTaiLai: hienNhom ? null : 'an' });
  const tenGvChon = tenGvDong ?? nhomLead.data?.ds.find((n) => n.id === nguoi)?.ten ?? null;
  const [thu, doiThu] = useThuCot(uid ?? null, coPanel);
  const moTheo = (d: DongTd) => { setTheoDong(d); const x = new URLSearchParams(params); x.delete('viec'); x.set('theo', khoaTheo(d)); setParams(x, { replace: true }); };   // bỏ `viec`: việc chỉ xem mở từ chuông không hiện lại khi đóng
  /* Mở từ link chuông: địa chỉ còn `theo-doi=` → bỏ cả hai, không thì panel tự mở lại. */
  const dongTheo = () => { const x = new URLSearchParams(params); x.delete('theo'); x.delete('theo-doi'); x.set('nhom', 'theo-doi'); setParams(x, { replace: true }); lamMoiGiaoViec(); };
  const [blRieng, setBlRieng] = useState<{ loai: LoaiBinhLuan; id: number } | null>(null);
  /* XM SVX: chuông `theo-doi=loai:id` mà tab Đang theo dõi không có dòng → mở việc tại chỗ (CÙNG panel bước tuyến, quyền máy chủ). */
  const moTheoDoiThieu = (k: string) => {
    const m = /^([a-z_]+):(\d+)$/.exec(k);
    if (!m) return;
    const loaiK = m[1], id = Number(m[2]);
    /* N287: bước `ban_giao_mon` lấy id = LỚP nguồn, tin lấy id = việc khung → mở nhầm lớp. Việc đã quá 7 ngày: báo, không mở nhầm. */
    if (loaiK === 'ban_giao_mon') { toast.push('error', t('Không mở được việc này.')); return; }
    /* Chủ SP 17/12 (TVV): CÙNG đường bước tuyến (`moBuoc`) — dòng có sẵn trong danh sách (việc tôi phụ trách: link chuông cũ `theo-doi=`) mở bằng dòng đó; trước: dòng
       tối thiểu không có HV → Trao đổi với PH không "làm tại chỗ" → đổi trang về Công việc trống. Việc Vận hành: bước `mgmt`. */
    /* `khoa`: không có dòng → máy chủ dựng theo khoá (đủ HV, lớp; người chỉ giữ việc con → khối chỉ đọc) — trước: Xử lý vi phạm / Đã thực hiện bấm chuông không mở gì. */
    const buoc = { loai: loaiK === 'van_hanh' ? 'mgmt' : loaiK, id, khoa: loaiK === 'van_hanh' ? null : khoaDongGiao(loaiK, id) };
    const moViec = () => moBuoc(buoc)?.();
    /* Dòng có trong danh sách = việc của tôi → mở luôn, không GET thử quyền bình luận. */
    if (!params.get('bl') || phang(dsGoc).some((y) => khopBuoc(buoc, y) && lamTaiCho(y))) { moViec(); return; }
    /* N220: chuông bình luận tới việc mình chỉ được bình luận (cùng hệ việc) → chỉ khối Bình luận. Một GET thử quyền, chỉ ở đường này. */
    void api.get(loaiK === 'van_hanh' ? `/mgmt-tasks/${id}` : `/giao-viec/${loaiK}/${id}`).then(moViec,
      (e: any) => (e?.status === 403 ? setBlRieng({ loai: loaiK as LoaiBinhLuan, id }) : moViec()));
  };
  /* N220: chỉ bình luận — chuông theo dõi (403 ở trên) hoặc chuông việc chính SOS mà không mở được việc. N251 ⑤: không câu chữ thay nội dung. */
  const blSos = params.get('bl') ? /^sos_cha:(\d+)$/.exec(viec ?? '') : null;
  const riengBl = !!blRieng && `${blRieng.loai}:${blRieng.id}` === theoDoiUrl;
  const chiBl = riengBl ? blRieng : blSos && loiMo === viec ? { loai: 'sos' as const, id: Number(blSos[1]) } : null;
  const boBlRieng = () => { setBlRieng(null); const x = new URLSearchParams(params); x.delete('theo-doi'); x.delete('bl'); x.set('nhom', 'theo-doi'); setParams(x, { replace: true }); };
  const baoViecMat = chiBl && (<>
    <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-[30px]" onClick={() => boChuRoi(riengBl ? boBlRieng : dong)}>{t('Về danh sách')}</button>
    <BinhLuanViec loai={chiBl.loai} id={chiBl.id} />
  </>);
  const coBaoMat = !!chiBl;
  const anTrenDienThoai = chon || theId || theoChon || lapChon || coBaoMat || giaoViec ? 'max-lg:hidden' : '';
  /* GD-1 (mockup v21 K8): < 1024 px không có khung phải — công tắc "Việc · Lớp của tôi" thay hai cột. */
  const xemLopHep = (laGv || laTvv || coNhom) && xemLop && !chon && !theId;
  /* CV-1 (mockup v30 a1 · a3 · b9): hàng điều khiển dưới bảng nhóm — phạm vi (QL) · chip Khẩn cấp · chi nhánh (vai > 1 chi nhánh). Bỏ "Lọc thêm" (N93). */
  const coPhamVi = laQuanLy;   // Luật V6: đang tải, mất mạng — đầu trang và hàng lọc giữ nguyên
  /* N322 (mockup v49): Đang theo dõi / Chờ duyệt không theo phạm vi "của ai" — hàng 3 ở đó là bộ lọc riêng của danh sách ("Tất cả | Đã giao", loại yêu cầu). */
  const soKhan = demHan.khan ?? 0;
  /* N142: ô tìm + "Mọi lớp" ở các nhóm việc (không ở Đang theo dõi / Chờ duyệt — hai tab có bộ lọc riêng). Lớp = các lớp của việc đã nạp (0 request). */
  const coTim = !data?.scopeEmpty && laViec;
  const dsLopLoc = useMemo(() => lopCuaCacViec(dsGoc.filter(trongNguon)), [dsGoc, nguoi, cnLoc]);   // eslint-disable-line react-hooks/exhaustive-deps
  /* N175 ① (chủ SP 08/12, thay mốc 1400 px / panel mở của v35 L19): hàng lọc gọn ("Lọc · n") CHỈ khi hàng đủ không vừa CHỖ THẬT của khung — đo bằng
     ResizeObserver: hàng đủ tràn (ô tìm đã co về min 200, máy tính 136, các lọc giữ đủ chữ) → gọn, nhớ bề rộng hàng đủ cần; gọn mà khung ≥ bề rộng đó → mở lại. 375 luôn gọn.
     `soLocKhac` = số bộ lọc khác mặc định (mockup `soLoc`; chữ tìm không tính). */
  const [gonDo, setGonDo] = useState(false);
  /* N338 (mockup v54): đang mở việc luôn là hàng gọn — ô tìm · Trạng thái (ô xổ) · Lọc. */
  const gonLoc = hep || coPanel || gonDo;
  const canDu = useRef(0);
  const xetHang = useRef<() => void>(() => undefined);
  const hangEl = useRef<HTMLDivElement | null>(null);
  xetHang.current = () => {
    const el = hangEl.current;
    if (!el || hep || coPanel) return;
    if (!gonDo) { if (el.scrollWidth > el.clientWidth + 1) { canDu.current = el.scrollWidth; setGonDo(true); } }
    else if (el.clientWidth >= canDu.current) setGonDo(false);   // hàng đủ thử lại; vẫn tràn thì lượt đo sau gọn lại trước khi vẽ
  };
  useLayoutEffect(() => xetHang.current());   // mỗi lượt vẽ: nội dung lọc đổi (số, tên GV) cũng đổi bề rộng cần
  const roHang = useRef<ResizeObserver | null>(null);
  const datHang = (el: HTMLDivElement | null) => {
    if (el === hangEl.current) return;
    roHang.current?.disconnect(); hangEl.current = el;
    if (el && typeof ResizeObserver !== 'undefined') { roHang.current = new ResizeObserver(() => xetHang.current()); roHang.current.observe(el); }
  };
  const [locMo, setLocMo] = useState(false);
  const hopLocRef = useRef<HTMLSpanElement>(null);
  const nutLocRef = useRef<HTMLButtonElement>(null);
  const hopLocDs = useRef<HTMLDivElement>(null);   // N285: thân hộp Lọc vẽ qua portal (`NoiTren`) — không nằm trong `hopLocRef` trên cây DOM
  /* N278 ②: `canDu` chỉ đúng cho nội dung lúc đo (vd Của GV có số quá hạn + chip Khẩn) — nội dung hàng đổi thì thử lại dạng đủ trước khi vẽ; vẫn tràn thì
     lượt đo `xetHang` ngay sau gọn lại, cùng khung hình (không nháy). Hộp Lọc đang mở thì chờ đóng mới thử (không rút hộp khỏi tay người đang chọn). */
  const noiDungHang = [nguoi, tenGvChon, soGvQuaHan, loc, tab, tt, lopLoc, cnLoc, branchId, coPanel, coTim, dsLopLoc.length > 0].join('|');
  useLayoutEffect(() => { if (gonDo && !locMo) { canDu.current = 0; setGonDo(false); } }, [noiDungHang, locMo]);   // eslint-disable-line react-hooks/exhaustive-deps
  /* N278 ②: "Chọn người" trong hộp Lọc vẽ qua portal (`HopNeo`) — bấm ô Tìm tên / một tên là "trong" hộp theo cây React (V3B-09), không đóng hộp Lọc. */
  const quaLoc = useBamNgoai(locMo, () => setLocMo(false), hopLocRef);
  useEffect(() => {
    if (!locMo) return undefined;
    /* S9 (audit S8): hộp Lọc mở → focus vào điều khiển đầu tiên; Esc đóng → focus về nút Lọc. */
    hopLocDs.current?.querySelector<HTMLElement>(':is(button, input, select, [tabindex]:not([tabindex="-1"])):not([disabled])')?.focus();
    const esc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      /* N278 ②: Esc từng lớp — focus ở hộp con ngoài hộp Lọc (Chọn người, danh sách nổi) thì hộp con tự đóng, lần Esc sau mới đóng hộp Lọc. */
      const f = document.activeElement;
      if (f && !hopLocRef.current?.contains(f) && !hopLocDs.current?.contains(f) && f.closest('[role="dialog"], [data-noi-tren]')) return;
      e.preventDefault(); e.stopPropagation(); setLocMo(false); nutLocRef.current?.focus();
    };
    document.addEventListener('keydown', esc, true);
    return () => document.removeEventListener('keydown', esc, true);
  }, [locMo]);
  const soLocKhac = [coPhamVi && nguoi !== nguoiMacDinh, !!lopLoc].filter(Boolean).length;
  /* N322: số đầu trang luôn "n việc · m quá hạn" của đúng những việc đang lọc = tổng số trên các nhóm (`soO`): Đã hoàn thành = việc xong khớp, Tất cả = đang làm + xong. */
  const xongCuaTab = (k: string, dem = demDx) => (!dem ? null : k === 'tat-ca' ? Object.values(dem).reduce((a, n) => a + n, 0) : dem[k] ?? 0);
  const xongKhop = !xemXong ? 0 : xongCuaTab('tat-ca', loc === 'khan' ? demLocDx : demDx);
  const soDau = tt === 'da' ? { n: xongKhop, quaHan: 0 } : { n: xongKhop === null ? null : tong.n + xongKhop, quaHan: tong.quaHan };
  /* N337 (mockup v54): số đầu trang nói rõ đang đếm gì; Đang theo dõi / Chờ duyệt đếm danh sách của nó. */
  const dem = tab === 'duyet' ? { n: demYc?.n ?? demDuyet?.cho ?? null, chu: demYc?.daXuLy ? t('đã xử lý · 30 ngày') : t('chờ duyệt'), quaHan: (demYc ?? demDuyet)?.quaHan ?? 0 }
    : tab === 'theo-doi' ? { n: demTheo?.loc ?? null, chu: t('việc đang theo dõi'), quaHan: 0 }
    : !laViec ? null
      : { n: soDau.n, chu: tt === 'da' ? t('việc đã xong · 30 ngày') : tt === 'tat' ? t('việc') : t('việc đang làm'), quaHan: soDau.quaHan };
  /* Đợt 34: số việc không đếm mục Speaking (luật cũ) — số 0 mà mục Speaking còn dòng khớp thì không vẽ số 0. */
  const elDem = dem && !(tt === 'chua' && !dem.n && !dangTim) && !(laViec && tt !== 'da' && dem.n === 0 && trongTab.some((x) => laViecChamCheo(x) && khopLocNhanh(x, loc, homNay))) && (
    <span className="cv-dem text-dim" data-hd="cv-tom" aria-live="polite">
      <b className="font-semibold tabular-nums text-[color:var(--text)]">{dem.n ?? '–'}</b> {dem.chu}
      {dem.quaHan > 0 && <> · <span className="font-semibold text-late"><b className="tabular-nums">{dem.quaHan}</b> {t('quá hạn')}</span></>}
    </span>
  );
  const elDemLap = tab === 'viec-lap' && demLap && demLap.dang + demLap.dung > 0 && <span className="cv-dem text-dim" aria-live="polite"><b className="font-semibold tabular-nums text-[color:var(--text)]">{demLap.dang}</b> {t('đang lặp')}{demLap.dung > 0 && ` · ${t('{n} tạm dừng', { n: demLap.dung })}`}</span>;
  const nutTask = <NutTask noi="dau" ca375 muc={task.muc} hoi={task.hoi ? { gvcn: null } : undefined} caChiNhanh={task.caChiNhanh} onViecRieng={() => moGiaoViec()}
    dsHoi={laTvv ? (hvTvv.data?.em ?? []).filter((e) => e.status === 'active').map((e) => ({ id: e.id, ten: e.ten, phu: phuHv(e.lop.map((l) => l.ma).join(', '), e.dob) })) : undefined} />;
  const elPhamVi = coPhamVi && laViec && (
    <span className="[&_button]:text-[14px] max-sm:w-full [&>div]:max-sm:flex [&>div>div]:max-sm:flex-1 [&_button]:max-sm:flex-1 [&_button]:max-sm:justify-center">
      <BoLocDoan ariaLabel={t('Việc của ai')} value={typeof nguoi === 'number' ? (nhanChon || tenDoi ? '' : 'gv') : nguoi}
        onChange={(k) => boChuRoi(() => {
          nhoNguoi(uid, k);
          /* AUDIT-1611 A2-12: rời "Của tôi" khi đang ở Chờ duyệt → bỏ `nhom` để chọn lại tab mặc định (tab việc của GV). */
          const next = new URLSearchParams(params); next.set('nguoi', k);
          if (k !== 'toi' && next.get('nhom') === 'duyet') next.delete('nhom');
          boViecLac(next, (x) => locNguoi([x], thamSoNguoi(k)).length > 0);
          setParams(next, { replace: true });
        })}
        /* N274 (PR-59, thay VAI-1): Lead TVV "Của TVV", Lead BPXL "Của CVXL". NHẸ HƠN PR-2a: "Của GV · n" = số quá hạn. */
        muc={LOC_NGUOI_VIEC.map((k) => ({ key: k, nhan: k === 'gv' && laLeadTvv ? t('Của TVV') : k === 'gv' && laLeadBpxl ? t('Của CVXL') : LOC_NGUOI_VIEC_LABEL[k], so: k === 'gv' ? soGvQuaHan || null : null, title: k === 'gv' && soGvQuaHan ? t('{n} quá hạn', { n: soGvQuaHan }) : undefined,
          doc: k === 'gv' && soGvQuaHan ? `${laLeadTvv ? t('Của TVV') : laLeadBpxl ? t('Của CVXL') : LOC_NGUOI_VIEC_LABEL[k]}, ${t('{n} quá hạn', { n: soGvQuaHan })}` : undefined }))} />
    </span>
  );
  const chonNguoi = (id: number | null, ten?: string) => boChuRoi(() => {
    const k = id == null ? (tenDoi ? pvTruoc.current : 'toi') : String(id);
    if (id != null && ten) setTenNguoi({ id, ten });
    nhoNguoi(uid, k);
    const next = new URLSearchParams(params); next.set('nguoi', k);
    if (next.get('nhom') === 'duyet') next.delete('nhom');   // a2: xem một người không có Chờ duyệt
    boViecLac(next, (x) => locNguoi([x], thamSoNguoi(k)).length > 0);
    setParams(next, { replace: true });
    setXemLop(false);
  });
  const elChonGv = coPhamVi && laViec && nhanChon && (
    <ChonNguoiXem nhan={nhanChon} san={chiChamDiem ? nguoiCoViecCham(dsGoc, uid ?? null) : undefined} chon={xemMotGv ? (nguoi as number) : null} tenChon={tenGvChon} branchId={branchId}
      onChon={chonNguoi} />
  );
  /* N328 (mockup v52): ô chi nhánh đứng cạnh tên trang. CV-TAB b: GV có việc ở > 1 chi nhánh — lọc tại máy, số việc từng chi nhánh trong menu.
     QL / Admin: gửi máy chủ (tự ẩn khi quyền chỉ một chi nhánh — N93). */
  const elCn = dsCn.length > 1 ? (
    <OChiNhanh branches={dsCn} branchId={cnLoc} dem={demCn} onBranch={(id) => setParam('cn', id ? String(id) : null)} />
  ) : !laGvThuong && branchCount > 1 ? (tab === 'duyet'
    /* PR-05 (B1-01): tab Chờ duyệt hiện đúng phạm vi đang đếm; chọn "Tất cả" = `cn=tat-ca` (bỏ `cn` thì về mặc định "chi nhánh mình làm Head"). */
    ? <BranchFilter trongQuyen branchId={pvDuyet.branchId} onBranch={(id) => setParam('cn', id ? String(id) : 'tat-ca')} />
    : <BranchFilter trongQuyen branchId={branchId} onBranch={(id) => setParam('cn', id ? String(id) : null)} />) : null;   /* N93: chỉ vai > 1 chi nhánh — không tải danh sách chi nhánh khi không cần */
  /* N142 (mockup v34 a2 · b1 · b4 · b5) → v35 L19: ô tìm + "Mọi lớp" — một bộ lọc cho đang làm + đã hoàn thành. */
  const elTim = (coTim || tab === 'theo-doi') && (
    /* Q6 (chủ SP 18/12 tối, "đơn giản thôi"): ô cố định ~200 px để bộ lọc dàn trải; focus / đang có chữ ~280 px (còn chỗ). Không kính lúp.
       N322 (mockup v49): hàng gọn — cùng hàng với Lọc, tối đa 280 (`.cv-tim-gon`), không thành hàng riêng. */
    <label className={`cv-tim relative ${gonLoc ? 'cv-tim-gon' : `grow-0 ${go ? 'basis-[280px]' : 'basis-[200px] focus-within:basis-[280px]'} min-w-[200px] lg:min-w-[136px]`}`}>
      <span className="sr-only">{t('Tìm HV, mã HV, lớp, tên việc')}</span>
      <svg aria-hidden viewBox="0 0 16 16" className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 fill-none stroke-current text-dim" strokeWidth={1.6} strokeLinecap="round"><circle cx="7" cy="7" r="4.5" /><path d="m10.5 10.5 3 3" /></svg>
      <input type="search" value={go} onChange={(e) => setGo(e.target.value)} placeholder={t('Tìm HV, lớp, việc')}
        onKeyDown={(e) => { if (e.key === 'Escape' && go) { e.preventDefault(); setGo(''); } }}
        className={`field h-9 w-full text-ellipsis pl-8 ${go ? 'pr-8' : 'pr-2'} text-[14px] max-sm:h-[46px] [&::-webkit-search-cancel-button]:hidden`} />
      {go && <button type="button" aria-label={t('Xoá chữ tìm')} onClick={() => setGo('')}
        className="absolute right-1 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded border-0 bg-transparent text-dim hover:text-[color:var(--text)] max-sm:h-11 max-sm:w-11">
        <svg aria-hidden viewBox="0 0 16 16" className="h-3.5 w-3.5 fill-none stroke-current" strokeWidth={1.75} strokeLinecap="round"><path d="M4 4l8 8M12 4l-8 8" /></svg>
      </button>}
    </label>
  );
  /* Không lớp nào trong việc đã nạp: ẩn ô (như trang Học viên) thay vì "Không có lớp để chọn" bị cắt — trừ khi đang lọc một lớp (còn ✕). */
  const elLop = coTim && (dsLopLoc.length > 0 || lopLoc) && <ChonLop className={gonLoc ? 'w-[160px] max-sm:w-auto max-sm:min-w-[94px]' : 'w-auto min-w-[94px] max-w-[160px] shrink-0'} gon ariaLabel={t('Lọc theo lớp')} macDinhTrong={t('Mọi lớp')} value={lopLoc} maCu={maLopLoc ?? t('Một lớp')}
    ds={dsLopLoc} onChange={(id) => boChuRoi(() => setParam('lop', id ? String(id) : null))} />;
  /* v35 L21 (mockup a1): Trạng thái — 375 trong hộp Lọc: cột nút cao 44 (g2). */
  /* N274: luôn có — mọi vai, mọi cách xem, cả khi trống / chưa có phạm vi. */
  const elTt = laViec && (
    <span className="[&_button]:text-[14px] sm:[&_button]:min-h-[34px] max-sm:w-full max-sm:[&>div]:w-full max-sm:[&_[role=group]]:w-full max-sm:[&_[role=group]]:flex-col max-sm:[&_button]:justify-start max-sm:[&_button]:!border-l-0 max-sm:[&_button]:px-3">
      <BoLocDoan ariaLabel={t('Trạng thái')} value={ttChon} onChange={(k) => boChuRoi(() => setParam('tt', k === 'chua' ? null : k))}
        muc={[{ key: 'chua' as const, nhan: t('Chưa xong') }, { key: 'da' as const, nhan: t('Đã xong') }, { key: 'tat' as const, nhan: t('Tất cả') }]} />
    </span>
  );
  /* N338 (mockup v54): hàng gọn — Trạng thái thành một ô xổ, vẫn hiện (N274). */
  const TT_MUC = [['chua', t('Chưa xong')], ['da', t('Đã xong')], ['tat', t('Tất cả')]] as const;
  const tenTt = TT_MUC.find(([k]) => k === ttChon)![1];
  const elTtGon = !!elTt && <MenuDong canhTrai luonHien nhan={`${t('Trạng thái')}: ${tenTt}`} lopNut={`o-cn ${ttChon !== 'chua' ? 'o-cn-loc' : ''}`}
    muc={TT_MUC.map(([k, nhan]) => ({ key: k, nhan, dangChon: k === ttChon, onChon: () => { if (k !== ttChon) boChuRoi(() => setParam('tt', k === 'chua' ? null : k)); } }))}
    mat={<><span className="min-w-0 truncate">{tenTt}</span><svg aria-hidden viewBox="0 0 16 16" className="h-3.5 w-3.5" strokeWidth={1.75}><path d="M4 6l4 4 4-4" /></svg></>} />;
  /* v35 L19 → N338: hàng gọn — phạm vi, người, lớp trong hộp Lọc (cùng nút, cùng hành vi). */
  const boLocGon = () => boChuRoi(() => {
    const next = new URLSearchParams(params);
    next.delete('lop');
    if (coPhamVi && nguoi !== nguoiMacDinh) { nhoNguoi(uid, nguoiMacDinh); next.set('nguoi', nguoiMacDinh); }
    setParams(next, { replace: true });
  });
  const hopLoc = (elPhamVi || elChonGv || elLop) && (
    <span ref={hopLocRef} {...quaLoc} className="relative inline-flex shrink-0 max-sm:static">
      <button ref={nutLocRef} type="button" aria-haspopup="dialog" aria-expanded={locMo} onClick={() => setLocMo(!locMo)}
        className={`btn h-9 gap-1.5 px-3 text-[14px] font-semibold max-sm:h-[46px] ${soLocKhac ? 'border-[color:var(--accent)] text-[color:var(--text)]' : ''}`}>
        {t('Lọc')}{soLocKhac > 0 && <> · <b className="tabular-nums">{soLocKhac}</b></>}
        <svg aria-hidden viewBox="0 0 16 16" className="h-3.5 w-3.5 fill-none stroke-current text-dim" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round"><path d="M4 6l4 4 4-4" /></svg>
      </button>
      {locMo && (
        /* N285 (chủ SP 19/12 "đừng để BẤT KÌ BOX nào bị clipped"): vẽ qua `NoiTren` (portal, fixed) — sát mép thì dời vào trong màn / lật lên, `<main>`
           cuộn không cắt. z 55: trên panel việc (z-50), dưới Chọn người (`HopNeo` z-60) mở từ trong hộp. Rộng theo nội dung (GV 3 chi nhánh: hàng Chi nhánh 451 px)
           — khoá 360 thì hàng nút lòi ra ngoài hộp. `overflow-x-hidden`: cuộn dọc ở màn thấp thì bề rộng lẻ 0,02 px sinh thanh cuộn ngang thừa. */
        <NoiTren ref={hopLocDs} neo={nutLocRef} z={55} role="dialog" aria-label={t('Lọc việc')} className="surface-2 grid w-max min-w-[360px] overflow-x-hidden gap-2.5 rounded-xl border px-3.5 py-3 shadow-xl"
          style={{ borderColor: 'var(--line-strong)' }}>
          {([[t('Trạng thái'), elTt]   /* N534: cùng giá trị với ô xổ `elTtGon` ngoài hộp */, [t('Phạm vi'), elPhamVi], [laLeadTvv ? t('Người trong đội') : t('Người phụ trách'), elChonGv]   /* Đợt 8 · Việc 1: lọc theo người đang giữ việc (GV, TVV, Head…), không chỉ GV */, [t('Lớp'), elLop]] as const)
            .filter(([, x]) => !!x).map(([nhan, x], i) => (
              <div key={i} className="grid gap-1.5">{nhan && <span className="text-[13px] font-semibold text-dim max-sm:sr-only">{nhan}</span>}<span className="flex flex-wrap gap-1.5">{x}</span></div>
            ))}
          {soLocKhac > 0 && <div className="flex justify-end border-t pt-2" style={{ borderColor: 'var(--line)' }}><button type="button" className="btn btn-sm min-h-[44px] sm:min-h-[30px]" onClick={boLocGon}>{t('Bỏ lọc')}</button></div>}
        </NoiTren>
      )}
    </span>
  );
  /* Số trên ô nhóm = số việc (dòng, cùng đơn vị đầu trang) trong phạm vi đang nhìn — chip Khẩn cấp bật thì theo chip; đỏ khi có quá hạn. */
  const locTheo = `${tim}|${lopLoc ?? ''}`;   // K2-L10: lọc lớp / tìm thì số Đang theo dõi theo đúng bộ lọc danh sách vừa đếm; chưa đếm theo bộ lọc này thì không số
  const soTheo = !demTheo || demTheo.cn !== (cnLoc ?? branchId) ? null : !dangTim ? demTheo.tat : demTheo.bo === locTheo ? demTheo.loc : null;
  const soO = (k: string, b: BadgeTab | null): { so: number | null; mau?: MauMuc; mo?: boolean } => {
    if (k === 'theo-doi') return { so: soTheo };
    if (k === 'viec-lap') return { so: demLap?.dang ?? null };   // như Đang theo dõi: biết số sau khi mở mục, không thêm request
    if (k === 'duyet') return { so: b?.n ?? 0, mau: mauMuc(b) };
    if (k === 'yeu-cau') return { so: (demToi?.cuaToiCho ?? 0) + (demToi?.cuaToiTuChoi ?? 0), mau: demToi?.cuaToiTuChoi ? 'do' : null };
    if (!data) return { so: null };
    const mau = k === 'tat-ca' ? null : mauMuc(b);   // N337, N349: màu ở Khẩn cấp và từng nhóm, Mọi việc luôn màu thường
    /* PR-61 ⑦ (K3): số trên ô theo lọc Trạng thái — Đã hoàn thành = việc xong khớp (máy chủ `dem`); Tất cả = đang làm + xong. Chưa có `dem` thì chưa vẽ số. */
    if (xemXong) {
      const xongK = xongCuaTab(k);
      if (tt === 'da') return { so: xongK };
      return { so: xongK === null ? null : (b?.n ?? 0) + xongK, mau };
    }
    /* v35 (rà A, thay N142 b4): số trên ô luôn là việc ĐANG LÀM khớp; ô mờ khi không khớp cả việc đã hoàn thành. */
    if (dangTim) return { so: b?.n ?? 0, mau, mo: !b?.n && !xongCuaTab(k) };
    return { so: b?.n ?? 0, mau };
  };
  const mucCot = (ds: typeof tabs): MucCot[] => ds.map((x) => ({ key: x.key, nhan: x.nhan, ...soO(x.key, x.badge) }));
  const cotMuc: MucCot[][] = [
    [...mucCot(tabs.filter((x) => x.key === 'tat-ca')), ...(soKhan > 0 || khanXuyen ? [{ key: 'khan', nhan: t('Khẩn cấp'), so: soKhan, mau: 'do' as const }] : [])],
    mucCot(tabs.filter((x) => x.key !== 'tat-ca' && !KHONG_VIEC.has(x.key))),
    /* N274: Lưu trữ — việc xong cũ hơn 30 ngày, mang nhóm / chữ tìm / người đang xem. */
    [...mucCot(tabs.filter((x) => KHONG_VIEC.has(x.key))), { key: 'luu-tru', nhan: t('Lưu trữ'), so: null, den: duongLuuTru }],
  ];
  /** `lop`: chip "Lớp của tôi" đặt / bỏ luôn ô lọc lớp; không truyền thì giữ lớp đang lọc. */
  const doiNhom = (k: string, lop?: number | null) => boChuRoi(() => {
    const khan = k === 'khan';   // N337: Khẩn cấp là một mục — danh sách xuyên nhóm (`loc=khan`)
    const next = new URLSearchParams(params); next.set('nhom', khan ? 'tat-ca' : k); next.delete('loai'); next.delete('the'); next.delete('lap');
    if (khan) next.set('loc', 'khan');
    else if (['khan', 'da-giao'].includes(next.get('loc') ?? '')) next.delete('loc');   // mockup b9: bấm một nhóm = thôi lọc Khẩn cấp, Đã giao
    if (lop) next.set('lop', String(lop)); else if (lop === null) next.delete('lop');
    boViecLac(next, (x) => (khan ? khopLocNhanh(x, 'khan', homNay) : trongTabK(x, k)) && viecCuaLop(x, lop ?? null));
    setParams(next, { replace: true });
  });
  /* N338 (mockup v54): đủ chỗ — tìm · của ai · Chọn người · Mọi lớp · Trạng thái ba nút sát phải; gọn — tìm · Trạng thái (ô xổ) · Lọc.
     N585: cạnh cột nhóm, màn dưới 1360 thì Trạng thái thu trước, "Của tôi · Của TVV · Tất cả" vẫn lộ. */
  const hangDk = gonLoc ? <>{elTim}{elTtGon}{hopLoc}</> : <>{elTim}{elPhamVi}{elChonGv}{elLop}{elTt && coNhom && <span className="ml-auto min-[1360px]:hidden">{elTtGon}</span>}{elTt && <span className={`ml-auto ${coNhom ? 'max-[1359px]:hidden' : ''}`}>{elTt}</span>}</>;
  /* v35 a4 (rà A): đang tìm, nhóm đang xem không còn việc đang làm khớp — các ô nhóm khác còn việc khớp (số ô, đã có). */
  const nhomKhop = dangTim ? tabs.filter((x) => x.key !== tab && x.key !== 'tat-ca' && !KHONG_VIEC.has(x.key)).map((x) => ({ key: x.key, nhan: x.nhan, so: soO(x.key, x.badge).so ?? 0 })).filter((x) => x.so > 0) : [];
  /* v35 (mockup a4): tìm ở Chưa xong mà có việc đã xong khớp (máy chủ đếm, 30 ngày) → "n việc đã xong khớp · Xem ›" sang Tất cả. */
  const soXongKhop = tt === 'chua' && dangTim && coMucDx ? xongCuaTab(tabVe, demLocDx) ?? 0 : 0;
  const goiXong = soXongKhop > 0 ? (
    <button type="button" className="min-h-[44px] appearance-none border-0 bg-transparent px-1 text-[13px] font-semibold tai-cho text-[color:var(--accent-strong)] sm:min-h-[32px]"
      onClick={() => boChuRoi(() => setParam('tt', trangThaiXem('tat', loc) === 'tat' ? 'tat' : 'da'))}>{t('{n} việc đã xong khớp · Xem ›', { n: soXongKhop })}</button>
  ) : tim && coMucDx && (tt === 'chua' ? demDx : dxRong) ? (
    /* v35 a4 · L24 (XM-10): tìm không khớp việc xong trong 30 ngày → sang Lưu trữ › Công việc, mang theo chữ tìm + nhóm (‹ Công việc quay lại đúng chỗ). */
    <Link to={duongLuuTru} className="inline-flex min-h-[44px] items-center px-1 text-[13px] font-semibold text-[color:var(--accent-strong)] di-trang no-underline sm:min-h-[32px]">{t('Tìm trong Lưu trữ ›')}</Link>
  ) : null;
  return (
    <div className={`cv-trang ${coPanel ? 'co-pn' : coBen ? 'co-ben' : ''}`} data-thu={thu || undefined}>
      {/* LUẬT V6 (N337, N338, mockup v54): ba cột — mục · danh sách · khung việc (bám mép phải, rộng `--pn-w`) hoặc Lớp của tôi / HV của tôi. */}
      {!data?.scopeEmpty && <CotMuc nhom={cotMuc} chon={khanXuyen ? 'khan' : tab} thu={thu} onThu={doiThu} onChon={doiNhom} />}
      <div className="cv-giua">
      <div className={`cv-cot space-y-3 ${anTrenDienThoai}`}>
        {/* N322 + N328 → N337: tên trang · ? · ô chi nhánh · số việc | nút tạo. Bậc bề rộng ở `.cv-dau` (index.css). */}
        <header className="cv-dau" data-hd="cv-loc-them">
          {/* N141 (mockup v34 a2): đang xem một người — tiêu đề ghi rõ là việc của ai; cột hẹp chỉ còn tên. */}
          <h1 className="m-0 min-w-0 truncate text-[20px] font-bold leading-9 text-slate-100" title={xemMotGv && tenGvChon ? t('Công việc của {ten}', { ten: tenGvChon }) : undefined}>
            {xemMotGv && tenGvChon ? <><span className="cv-ten-dai">{t('Công việc của {ten}', { ten: tenGvChon })}</span><span className="cv-ten-ngan">{tenGvChon}</span></> : t('Công việc')}</h1>
          {tenDoi && xemMotGv && <NutBoXem lop="h-7 w-7" nhan={t('Bỏ xem {ten}', { ten: tenGvChon ?? '' })} onBo={() => chonNguoi(null)} />}
          {/* L15 (mockup v35 a5): trợ giúp đầu trang — "?" ngay sau tiêu đề (thay ⓘ sau số đếm). */}
          {!data?.scopeEmpty && tab === 'viec-lap' && <NutLuat hoi label={t('Việc lặp')}><dl className="kl-giup">{GIUP_LAP.map(([a, b]) => <Fragment key={a}><dt>{a}</dt><dd>{b}</dd></Fragment>)}</dl></NutLuat>}
          {!data?.scopeEmpty && tab !== 'viec-lap' && <NutLuat hoi label={t('Đọc danh sách')}>
            {/* Chủ SP 09/12: hộp "?" chỉ 3 nhãn — bỏ mọi dòng luật bên dưới ở mọi tab. */}
            <ul className="m-0 list-none space-y-1.5 p-0">
              <li><b className="cv-nhan-khan">{t('Khẩn')}</b> {t('việc khẩn cấp')}</li>
              <li><span className="rounded px-1 font-semibold text-ok" style={{ background: 'rgb(var(--ok-bg-rgb))' }}>✓</span> {t('nền xanh: đã xong')}</li>
              <li><i className="cv-dau-nhap" aria-hidden /> {t('vòng vàng nét đứt: có nháp')}</li>
            </ul>
          </NutLuat>}
          {elCn}
          {data && !data.scopeEmpty && !coPanel && (elDemLap || elDem)}
          <span className="cv-dau-phai">{nutTask}</span>
        </header>
        {/* GD-1 (mockup v21 K8a/b): < 1024 px — công tắc hai đoạn "Việc · Lớp của tôi" thay khung phải. */}
        {(laGv || laTvv || coNhom) && data && !data.scopeEmpty && (
          <div role="group" aria-label={t('Xem')} className="flex h-[46px] overflow-hidden rounded-lg border lg:hidden" style={{ borderColor: 'var(--line-strong)' }}>
            {[[false, t('Việc')], [true, tenDoi ? t('{ten} của nhóm', { ten: tenDoi }) : laTvv ? t('HV của tôi') : t('Lớp của tôi')]].map(([k, nhan], i) => (
              /* HD-CHI: < 1024 px khung "Lớp của tôi" ẩn sau nút này — "Chỉ cho tôi" khoanh nút (cùng `data-hd` với khung). */
              <button key={String(k)} type="button" aria-pressed={xemLop === k} onClick={() => setXemLop(k as boolean)} data-hd={k && laGv ? 'cv-lop-cua-toi' : undefined}
                className={`flex-1 appearance-none border-0 text-[14px] ${i ? 'border-l' : ''} ${xemLop === k
                  ? 'bg-[color:var(--accent-soft)] font-bold text-[color:var(--text)] shadow-[inset_0_0_0_1px_var(--accent)]' : 'surface-2 font-medium text-dim'}`}
                style={{ borderColor: 'var(--line-strong)' }}>{nhan as string}</button>
            ))}
          </div>
        )}
        {laViec && (coPhamVi || coTim || !!elTt) && (
          <div className={`relative flex items-center gap-2 [&>*:not(.cv-tim)]:shrink-0 ${xemLopHep ? 'max-lg:hidden' : ''}`} data-hd="cv-pham-vi" ref={datHang}>{hangDk}</div>
        )}
        {chipLoc.length > 0 && (
          <div className="flex flex-wrap items-center gap-2" aria-live="polite">
            {/* AUDIT-1611 P1-07 → N142: lọc một lớp (từ hồ sơ lớp) nay ở ô "Mọi lớp" (mã lớp + ✕). */}
            {chipLoc.map((c) => (
              <button key={c.k} type="button" className="btn btn-sm min-h-[44px] sm:min-h-[28px]" title={t('Bỏ lọc')} onClick={c.bo}>{c.nhan} <span aria-hidden>✕</span></button>
            ))}
            {/* DEM-VIEC: một bấm bỏ hết bộ lọc (hạn · loại · khung · một GV) — về đúng danh sách badge / ô Tổng quan đếm. */}
            {chipLoc.length > 1 && <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-[28px]" onClick={xoaLoc}>{t('Bỏ lọc')}</button>}
          </div>
        )}
        {/* CV-TAB b (mockup a2): QL xem một GV dạy cả chi nhánh khác — việc ở đó do QL chi nhánh đó theo dõi, không hiện ở đây (máy chủ `cnAn`). */}
        {xemMotGv && !!data?.cnAn?.length && (
          <p className="m-0 text-[13px] text-faint" role="note">
            {t('{gv} dạy cả {cn} — việc ở đó Head {cn} theo dõi.', { gv: (tenGvChon ?? '').trim().split(/\s+/).pop() ?? '', cn: data.cnAn.join(', ') })}
          </p>
        )}
        {tab === 'duyet' && <div ref={setKhuLocDuyet} />}
        {tab === 'theo-doi' && <div className="flex items-center gap-2 [&>*:not(.cv-tim)]:shrink-0">{elTim}<div ref={setKhuLocTheo} className="contents" /></div>}
      </div>

        <div id="cv-tab-than" role="region" aria-label={khanXuyen ? t('Khẩn cấp') : tenTab(tab)} className={`cv-than lg:isolate ${coPanel || coBen ? 'lg:[container:cv-ds/inline-size]' : ''} ${anTrenDienThoai} ${xemLopHep ? 'max-lg:hidden' : ''} ${cu ? 'dang-tai-lai' : ''}`} aria-busy={cu || undefined} {...{ inert: cu && refreshing ? '' : undefined }}>
          {/* V5: lỗi tải chỉ ở vùng danh sách — đầu trang, bộ lọc giữ. */}
          {error && ((error.status === 403 || error.status === 404) && xemMotGv ? (
            /* N141 (mockup v34 a11): link người ngoài đội (403) hoặc không còn (404) — nói lý do + đường về, không trang lỗi. */
            <Card><Empty title={t('Bạn không xem được việc của người này')} hint={error.status === 404 ? t('Không tìm thấy người này.') : t('Người này không thuộc đội bạn quản lý.')}
              action={<button type="button" className="btn btn-sm" onClick={() => { nhoNguoi(uid, 'toi'); setParam('nguoi', 'toi'); }}>{t('Về việc của tôi')}</button>} /></Card>
          ) : <Card><ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} /></Card>)}
          {!error && loading && !data && <Card><Skeleton rows={8} /></Card>}
          {data && data.scopeEmpty && (tt === 'chua' || dxRong) && <Card><Empty title={t('Bạn chưa được cấp phạm vi nào')} /></Card>}
          {/* V8-CV → CV-TAB → AUDIT-UI B6: "Chờ bạn duyệt" là một tab VÀ là Hộp duyệt — hàng lọc (loại · Báo QL · Đã xử lý · Lớp) + thẻ chờ (bấm chữ dòng = panel duyệt bên phải). */}
          {tab === 'duyet' && <HopChoDuyet phamVi={pvDuyet.qs} khuPanel={khuDuyet} khuLoc={khuLocDuyet} onDem={setDemYc} />}
          {/* RA-LOI-0711i: tab đang hiện chính danh sách bài chấm chéo thì không ghi "không có việc" ngay trên danh sách đó. */}
          {chiCc && laViec && !trongTab.some(laViecChamCheo) && <p className="m-0 mb-3 text-sm text-slate-400">{t('Bạn không có việc đang mở.')}</p>}
          {tab === 'theo-doi' && <DsTheoDoi chon={theo} onMo={(d) => boChuRoi(() => moTheo(d))} onCo={(d) => { setTheoDong(d); if (khoaTheo(d) !== theo) setParam('theo', khoaTheo(d)); }} onThieu={moTheoDoiThieu} nho={uid != null ? `u${uid}:theo-doi` : undefined}
            cn={cnLoc ?? branchId} khuLoc={khuLocTheo} onDem={(n) => setDemTheo(n && { ...n, cn: cnLoc ?? branchId, bo: locTheo })} onXoaLoc={xoaLoc} theoLop={laQuanLy && !laLeadBpxl} />}
          {data && !data.scopeEmpty && laViec && mucHien.length === 0 && tt !== 'da' && !dxDangTai && (cu ? <Card><Skeleton rows={8} /></Card> :   // K2-L05: bản đang có là của phạm vi trước, bản mới đang tải
            /* Tab "Việc quản lý" rỗng: một dòng + "Hạng mục…" (N128 ④: bảng giao việc riêng đã bỏ); "+ Task" đã ở đầu trang. */
            /* PTA 08/12 (v34 b6): hộp rỗng không viền — mẫu a6 / b6. v35 a4 (rà A): đang tìm — chỉ thẳng ô nhóm còn việc khớp, rồi việc đã hoàn thành khớp. */
            <Empty title={tim ? t('Không có việc đang làm khớp “{q}”', { q: q.trim() }) : coLoc ? (vuaXong.some((x) => theoKhung([x]).length > 0 && khopLocNhanh(x, loc, homNay)) ? t('Không còn việc đang mở') : t('Không có việc nào khớp bộ lọc'))
              : xemMotGv && tenGvChon ? t('{ten} không còn việc đang làm', { ten: tenGvChon }) : tab === 'van-hanh' && coVanHanh ? (!laQuanLy || nguoi === 'toi' ? t('Không có việc quản lý nào của bạn') : t('Không có việc quản lý nào')) : t('Không còn việc đang mở')}
              action={nhomKhop.length || goiXong ? <div className="flex flex-col items-center gap-2">
                {nhomKhop.length > 0 && <div className="flex flex-wrap justify-center gap-2">{nhomKhop.map((x) => (
                  <button key={x.key} type="button" className="btn btn-sm min-h-[44px] sm:min-h-[32px]" onClick={() => doiNhom(x.key)}>{t('{n} việc ở {nhom}', { n: x.so, nhom: x.nhan })}<span aria-hidden> ›</span></button>
                ))}</div>}
                {goiXong}
                {coLoc && nutXoaLoc}
              </div> : coLoc ? nutXoaLoc : tab === 'van-hanh' && coVanHanh ? loiVanHanh : undefined} />
          )}
          {data && (!data.scopeEmpty || tt !== 'chua') && laViec && (mucHien.length > 0 || (coMucDx && tt !== 'chua') || (tab === 'case-hoc-thuat' && !dangTim && tt !== 'da' && !!data.paDangChay?.length)) && (
            /* Ý 78 (Đợt 61): panel đang mở thì danh sách hoãn tải (T8) — đổi người trên dòng hay trong panel đều phải thấy tên mới ở dòng ngay. */
            <BaoDaGiao.Provider value={viec ? reload : null}><DanhSachViec muc={mucHien} moHet={dangTim} nho={uid != null ? `u${uid}:${tabVe}` : undefined} dem={demMuc} soHien={10} coPt={nguoi !== 'toi' && !xemMotGv && laQuanLy}
              cotHan={tt === 'da' ? t('Hoàn thành') : undefined} chan={mucHien.length > 0 && goiXong ? <div className="flex justify-center px-1 pt-1">{goiXong}</div> : undefined}
              cum={coMucDx && tt !== 'chua' && !dxRong ? { chiCuoi: tabVe === 'tat-ca', mo: moCum, doiMo: () => setCumMo(!moCum), tai: taiDx, loc: (x) => trongTabK(x, tabVe) && (tabVe === 'tat-ca' || (x.xong ?? homNay) < moc7), tim: q.trim(), so: taiDx.demLoc?.[tabVe] ?? null, luuTru: duongLuuTru } : undefined} dauPhai={tab === 'van-hanh' && coVanHanh ? loiVanHanh : null} 
              /* VX-WEB: dòng "Vừa xong" máy chủ trả không có trong `/my-work` — nhớ như việc dựng ngoài danh sách (`ngoai`) để panel tìm được. */
              onOpen={(x) => { if (!phang(dsGoc).some((y) => y.key === x.key)) ngoai.current.set(x.key, x); if (x.key === viec) mo(x); else boChuRoi(() => mo(x)); }} chon={viec} xong={xongHien} phien={xong} nhomXo={{ mo: (k) => nhomDangXo(nhomXo, k, dangTim), dat: (k, mo) => setNhomXo((s) => datNhomXo(s, k, mo, dangTim)) }} chamS={{ tim, maLop: maLopLoc, lop: lopCham, nguoi: nguoiCham, mo: moLopCham, con: conViecKhac, onTiep: keTiep ? () => boChuRoi(() => mo(keTiep)) : null }} moTrang={(x) => !lamTaiCho(x) || !!moSangTest(x, !chamCuaMinh)} sangTest={(x) => !!moSangTest(x, !chamCuaMinh)} moCaDong={moCaDong}
              theoDoi={theoDoi} nguoiAn={xemMotGv ? nguoi : null} anNguoi={chiChamDiem} theCn={dsCn.length > 1 ? (x) => (x.cn != null ? maCn.get(x.cn) ?? null : null) : undefined}
              /* TU2-4 (mockup Ⓣ1 D1): "PA đang chạy" ngay dưới nhóm Kết quả PA (cuối tab Case học thuật) — không phải việc, không vào số việc / badge / chuông. Cùng lưới cột với các nhóm trên. */
              cuoi={tab === 'case-hoc-thuat' && !dangTim && tt !== 'da' && !!data.paDangChay?.length ? <PaDangChayKhoi ds={data.paDangChay} uid={uid ?? null} chon={viec} onMo={(x) => { if (x.key === viec) mo(x); else boChuRoi(() => mo(x)); }} /> : undefined}
            /></BaoDaGiao.Provider>
          )}
          {(tab === 'van-hanh' || tabVe === 'tat-ca') && !khanXuyen && !!data?.daBoQua?.length && <DaBoQua ds={data.daBoQua} homNay={homNay} onKhoiPhuc={khoiPhuc} />}
          {tab === 'yeu-cau' && <YeuCauCuaToi />}
          {tab === 'viec-lap' && <MucViecLap chon={lapChon} onMo={(id) => { if (id !== lapChon) moLap(id); }} onTao={() => moGiaoViec(true)} onDem={setDemLap} />}
        </div>
      </div>
        {/* Cột phải dính khi cuộn danh sách dài (mockup `.khu-panel` sticky). */}
        {/* PR-2a: cột trái `isolate` + cột phải z-20 — đầu nhóm dính (z-3) của danh sách không vẽ đè panel bám mép phải. */}
        <div className={`cv-phai ${chon || theId || theoChon || lapChon || coBaoMat || giaoViec ? 'space-y-2' : xemLopHep ? '' : 'max-lg:hidden'}`}>
          {giaoViec ? (
            <>
              <button type="button" className="link flex min-h-[44px] items-center gap-1.5 appearance-none border-0 bg-transparent p-0 text-[13px] lg:hidden" onClick={() => boChuRoi(() => setGiaoViec(false))}>{t('‹ Công việc')}</button>
              <KhungTaiCho.Provider value><PanelViecNhap onDong={dongGiaoViec} onGiao={moViecVuaGiao} onDone={() => invalidate('/my-work')}
                defaultGroup={taoSan?.nhom} unitReportId={taoSan?.baoCao ?? null} veKyHop={taoSan?.ky ?? null} lapSan={lapSan} /></KhungTaiCho.Provider>
            </>
          ) : lapChon ? (
            <>
              <button type="button" className="link flex min-h-[44px] items-center gap-1.5 appearance-none border-0 bg-transparent p-0 text-[13px] lg:hidden" onClick={() => moLap(null)}>{t('‹ Công việc')}</button>
              <KhungTaiCho.Provider value><PanelViecLap key={lapChon} id={lapChon} onDong={() => { const x = new URLSearchParams(params); x.delete('lap'); setParams(x, { replace: true }); }} /></KhungTaiCho.Provider>
            </>
          ) : tab === 'theo-doi' && (theoChon || !chon) /* PR-79: việc chỉ xem mở từ chuông giữ tab này (N152) → panel việc bên dưới */ ? (theoChon ? (
            <>
              {/* eslint-disable-next-line jsx-a11y/no-autofocus */}
              <button type="button" autoFocus className="link flex min-h-[44px] items-center gap-1.5 appearance-none border-0 bg-transparent p-0 text-[13px] lg:hidden" onClick={() => boChuRoi(dongTheo)}>{t('‹ Công việc')}</button>
              <KhungTaiCho.Provider value><PanelTheoDoi d={theoChon} onDong={dongTheo} /></KhungTaiCho.Provider>
            </>
          ) : coBaoMat ? baoViecMat : null   /* CV-1 (mockup v30 c1, c3): không khung "Chọn một việc" — danh sách rộng hết */
          ) : theId ? (
            <>
              {/* Điện thoại: danh sách vừa ẩn → focus về nút lùi (như panel việc). */}
              {/* eslint-disable-next-line jsx-a11y/no-autofocus */}
              <button type="button" autoFocus className="link flex min-h-[44px] items-center gap-1.5 appearance-none border-0 bg-transparent p-0 text-[13px] lg:hidden"
                onClick={() => boChuRoi(() => setParam('the', null))}>{t('‹ Công việc')}</button>
              <div ref={setKhuDuyet} />
            </>
          ) : chon ? (
            <>
              {/* Điện thoại: danh sách vừa ẩn → focus về nút lùi (máy tính nút ẩn, `autoFocus` không có tác dụng). */}
              {/* eslint-disable-next-line jsx-a11y/no-autofocus */}
              <button type="button" autoFocus className="link flex min-h-[44px] items-center gap-1.5 appearance-none border-0 bg-transparent p-0 text-[13px] lg:hidden" onClick={() => boChuRoi(dong)}>{t('‹ Công việc')}</button>
              <KhungTaiCho.Provider value><NhanTruongDam.Provider value><BaoSoBuoc.Provider value={baoSoBuoc}><MoViecBuoc.Provider value={moBuoc}>
                <ViecCungHv.Provider value={viecCungHv}>
                <QuayLaiPanel.Provider value={truocVk?.den === chon.key ? { nhan: bacDu(chuTenViec(tenViecDu(truocVk.it))), khoa: truocVk.it.key, onClick: () => { setTruocVk(null); mo(truocVk.it); } } : null}>
                {/* KC-2 (N88, N126 ⑧⑬): MỌI việc mở CÙNG panel thật (bỏ tóm tắt "Chỉ … hoặc Head làm được") — không quyền thì máy chủ chặn khi lưu, lý do tại nút. */}
                {/* CV-4 (XM-9): Admin mở thẳng lưới điểm như GV — HV thiếu lên trước, "Đã có điểm · n HV" gập (bỏ panel bảng `PanelLopAdmin`). */}
                <>
                <KhanDongCtx.Provider value={khanDong}><DauViecCongViec.Provider value={dauPanel}>
                  {het && (
                    <HetViecNhom nhom={het.nhom} ke={het.ke} con={het.ke ? thuTu.filter((x) => x.nhom === het.ke!.nhom && x.mine === het.ke!.mine && !xong.has(x.key)).length : 0}
                      daLuu={thuTu.filter((x) => x.nhom === het.nhom && xong.has(x.key)).length} dai={noiDai === 'het' ? daiVuaLuu : null}
                      tenNhom={tenNhom} onDong={dong} onTiep={() => het.ke && mo(het.ke)} onXemLai={() => setHet(null)} />
                  )}
                  {/* Panel vẫn gắn khi thẻ "Hết việc" hiện: "Xem lại việc vừa lưu" mở lại đúng panel đã lưu (sửa / hoàn tác của chính panel). */}
                  <div hidden={!!het}>
                    <CaseKhacViec.Provider value={caseKhacViec}><ViecVuaLuu.Provider value={viecVuaLuu}><BaoHoanTac.Provider value={(f) => ghiHoanTac(chon.key, f)}><BaoDaGiao.Provider value={() => { giaoDi.current.set(chon.key, chon); reload(); }}><BaoDoiViec.Provider value={baoDoiViec}>
                    <BaoDoiKhoa.Provider value={doiKhoa}><PanelViec key={`${khoaGoc.current.get(chon.key) ?? chon.key}:${lan}`} xemUrl it={chon} lopCham={lopCham} onLopCham={(id) => setParam('lc', String(id))} onDong={dong} onDaLam={() => daLam(chon)} onTaiLai={reload}
                      onTiep={keTiep ? () => mo(keTiep) : hienTai && !theoDoiChon ? () => setHet({ nhom: hienTai.nhom, ke: keNhomKhac }) : null}
                      onMo={(x) => boChuRoi(() => mo(x))} /></BaoDoiKhoa.Provider>
                    </BaoDoiViec.Provider></BaoDaGiao.Provider></BaoHoanTac.Provider></ViecVuaLuu.Provider></CaseKhacViec.Provider>
                  </div>
                </DauViecCongViec.Provider></KhanDongCtx.Provider>
                </>
                </QuayLaiPanel.Provider></ViecCungHv.Provider>
              </MoViecBuoc.Provider></BaoSoBuoc.Provider></NhanTruongDam.Provider></KhungTaiCho.Provider>
            </>
          ) : coBaoMat && !riengBl ? baoViecMat : laGv && tab !== 'duyet' && tab !== 'viec-lap' && !data?.scopeEmpty ? (
            /* GD-1 (mockup v21 ① K1, K7): GV chưa chọn việc → "Lớp của tôi" (thay ô "Chọn một việc"); cả khi tab hết việc, GV chưa có lớp, đang tải, lỗi. */
            <>
              {/* NHẸ HƠN (đặc tả mục 0 "bỏ dải số"): bỏ dòng "Sắp tới" — Test kế đã ở cột của Lớp của tôi. */}
              <LopCuaToi dong={dongLop} dangTai={!error && !data} dangLoc={{ tab, lop: lopLoc }} onLoc={(k, lop) => { doiNhom(k, lop); setXemLop(false); }}
                loi={error ? <ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} /> : null} />
              {/* BAO-PH-SAP-MO (chủ SP 24/11): "Báo cáo PH sắp mở" có lại chỗ — một dòng nhỏ dưới bảng, ô số mở hộp danh sách cũ (dữ liệu `sapToi` của `/my-work`). */}
              {!error && <BaoCaoPhSapMo sapToi={data?.sapToi} />}
            </>
          ) : laTvv && tab !== 'duyet' && tab !== 'viec-lap' && !data?.scopeEmpty ? (
            /* GD-8 (mockup v21 ④ K1, R4.3): TVV chưa chọn việc → "HV của tôi" (em · lớp · tình trạng · chip Việc cần làm) thay ô "Chọn một việc". */
            <HvCuaToi em={hvTvv.data?.em} viec={dsGoc} dangTai={!hvTvv.error && !hvTvv.data} onMo={(x) => boChuRoi(() => mo(x))}
              loi={hvTvv.error ? <ErrorState message={hvTvv.error.message} hint={hvTvv.error.hint} status={hvTvv.error.status} onRetry={hvTvv.reload} /> : null} />
          ) : coNhom ? (
            <CotNhom ten={tenDoi!} ds={nhomLead.data?.ds} chon={xemMotGv ? (nguoi as number) : null} onChon={(n) => (n.id === nguoi ? chonNguoi(null) : chonNguoi(n.id, n.ten))}
              loi={nhomLead.error ? <ErrorState message={nhomLead.error.message} hint={nhomLead.error.hint} status={nhomLead.error.status} onRetry={nhomLead.reload} /> : null} />
          ) : null}
        </div>
    </div>
  );
}

/**
 * HẾT VIỆC TRONG NHÓM (CONG-VIEC-2, mockup M6 ②d / khung D8): "Lưu · việc tiếp ›" ở việc cuối nhóm → thẻ thay panel "Hết việc {nhóm} của bạn" ·
 * chân "Còn: {nhóm} · n việc" + Đóng / Việc tiếp › (việc đầu nhóm sau). Không còn nhóm nào: "Xong phần của bạn" + Đóng.
 */
function HetViecNhom({ nhom, ke, con, daLuu, dai, tenNhom, onDong, onTiep, onXemLai }: {
  nhom: string; ke: (WorkItem & { nhom: string }) | null; con: number; daLuu: number; tenNhom: (k: string) => string;
  /** M6 6b-3 (mockup ②d): dải việc vừa lưu ("✓ Đã xác nhận Case · Hoàn tác") thay dòng "✓ Đã lưu". */
  dai: ReactNode;
  onDong: () => void; onTiep: () => void; onXemLai: () => void;
}) {
  const het = nhom === 'tat-ca' ? t('Không còn việc đang mở') : t('Hết việc {nhom} của bạn', { nhom: tenNhom(nhom) });
  return (
    <section className="card flex flex-col p-0" aria-label={het}>
      <div className="grid justify-items-center gap-2.5 px-5 pb-6 pt-10 text-center" role="status">
        {dai ? <div className="w-full text-left">{dai}</div> : <span className={`text-[14px] font-semibold ${LOP_DA_LUU}`}>{t('✓ Đã lưu')}</span>}
        <span className="text-[16px] font-bold">{het}</span>
        {daLuu > 0 && nhom !== 'tat-ca' && <span className="text-sm text-dim">{t('Đã lưu {n} việc trong nhóm này hôm nay.', { n: daLuu })}</span>}
        <button type="button" className="link min-h-[44px] appearance-none border-0 bg-transparent p-0 text-[13px] sm:min-h-0" onClick={onXemLai}>{t('‹ Xem lại việc vừa lưu')}</button>
      </div>
      <div className="flex flex-wrap items-center gap-2.5 border-t px-5 py-2.5" style={{ borderColor: 'var(--line-strong)' }}>
        <span className="min-w-0 flex-1 text-[13px] text-dim max-sm:basis-full">
          {ke ? t('Còn: {nhom} · {n} việc', { nhom: tenNhom(ke.nhom), n: con }) : t('Xong phần của bạn')}
        </span>
        <button type="button" className="btn min-h-[44px] sm:min-h-[36px]" onClick={onDong}>{t('Đóng')}</button>
        {/* eslint-disable-next-line jsx-a11y/no-autofocus */}
        {ke && <button type="button" autoFocus className="btn btn-primary min-h-[44px] max-sm:flex-1 sm:min-h-[36px]" onClick={onTiep}>{t('Việc tiếp ›')}</button>}
      </div>
    </section>
  );
}


/**
 * BO-QUA-XEP-MT: "Đã bỏ qua" — nhóm xám gập sẵn cuối danh sách (dáng `DaiNhom` như "Việc quản lý"): việc · em · lớp · ai bỏ qua, ngày · Khôi phục.
 * Không đếm vào số việc. Khôi phục = việc hiện lại ở nhóm cũ (cả phạm vi QL).
 */
function DaBoQua({ ds, homNay, onKhoiPhuc }: { ds: ViecDaBoQua[]; homNay: string; onKhoiPhuc: (key: string) => Promise<unknown> }) {
  const ngayHan = useNgayHan();
  const [mo, setMo] = useState(false);
  const [dang, setDang] = useState<string | null>(null);
  if (!ds.length) return null;
  return (
    <section className="card mt-3.5 overflow-clip p-0" aria-label={t('Đã bỏ qua')}>
      <DaiNhom k="bo-qua" nhan={t('Đã bỏ qua')} so={ds.length} mo={mo} onMo={() => setMo((x) => !x)} trungTinh />
      {mo && (
        <ul className="m-0 list-none p-0">
          {ds.map((x) => (
            <li key={x.key} className={`grid min-h-[56px] items-center gap-x-3 gap-y-1 border-t py-2 pl-4 pr-3 first:border-t-0 sm:min-h-[50px] sm:pr-4 ${COT_VIEC}`}
              style={{ borderColor: 'var(--line)' }}>
              <span className="grid min-w-0 gap-px">
                <span className="break-words text-[14px] font-medium leading-snug text-dim">{dich(x.tieuDe)}</span>
                <span className="break-words text-[13px] leading-snug text-faint">
                  {[x.classCode, t('Bỏ qua bởi {ai} · {ngay}', { ai: x.boi ?? O_TRONG, ngay: ngayHan(x.luc) })].filter(Boolean).join(' · ')}
                </span>
              </span>
              <span className="hidden sm:block" />
              <span className="flex">
                <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-[30px] sm:w-full" disabled={dang === x.key}
                  aria-label={t('Khôi phục: {viec}', { viec: dich(x.tieuDe) })}
                  onClick={() => { setDang(x.key); void onKhoiPhuc(x.key).finally(() => setDang(null)); }}>{t('Khôi phục')}</button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

