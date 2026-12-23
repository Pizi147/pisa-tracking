import { Fragment, useEffect, useRef, useState } from 'react';
import { lazyHop } from '../../ui/lazyHop.tsx';
import { ChipSos } from '../../ui/ChipSos.tsx';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { taiTruoc, useApi } from '../../lib/useApi.ts';
import { api, invalidate } from '../../lib/api.ts';
import { ThanhTruocSau } from '../../ui/ThanhTruocSau.tsx';
import { Card, DaiChiXem, Empty, ErrorState, Info, Level, Outcome, Skeleton, TargetText, Th} from '../../ui/ui.tsx';
import { cuonOnDinh } from '../../lib/cuonOnDinh.ts';
import type { SkillBoardRow } from '../cases/SkillBoard.tsx';
import { KetLuanKhoa, MiniTestO } from './KetLuanKhoa.tsx';
import { OVERALL, thiThatCua, thiThatTruocCua, type ChonKn, type LoTrinhD, type ThiThatD } from './HanhTrinhKyNang.tsx';
import { NutGhiTienDo, TienDoTrenLop, khopKn } from './TienDoTrenLop.tsx';
import { CotCaseHv, type MoCot } from './CotCaseHv.tsx';
import { NutLuat } from '../../ui/NutLuat.tsx';
import { TenLoTrinh, type DongCacLoTrinh } from './CacLoTrinh.tsx';
import { BangHanhTrinh, LopDaHoc } from './hoSo/BangHanhTrinh.tsx';
import { CanChuY } from './hoSo/CanChuY.tsx';
import { DiemKyNang } from './hoSo/DiemKyNang.tsx';
import type { LoTrinhHs, LuotHs } from './hoSo/oDiem.tsx';
import type { MoKhung } from './hoSo/KhungThiThat.tsx';
import { DuongToiTarget } from './hoSo/DuongToiTarget.tsx';
import { LoTrinhCu, type LtCu } from './hoSo/loTrinhCu.tsx';
import { NhanXetCuoi } from './hoSo/NhanXetCuoi.tsx';
import { HangLoTrinh, loTrinhNay, tenLt, type LoTrinhCua } from './hoSo/HangLoTrinh.tsx';
import { PanelBuocTiep } from './PanelBuocTiep.tsx';
import { NhanSauThi } from './HopGiaHan.tsx';
import { Nhan, NhanLich, OKhongDiem, dangVangKn, maHuyKn } from '../../ui/Nhan.tsx';
import { CHU_DA_XONG, NHAN_VIEC_QUAN_LY, VAI_LEAD_TVV, chuSauThi, chuTuanHoc, khoangTuan, bacDu, diemW12, mucQuanLyHocVien, xemYThucTheoVai, soTenViet, oWDauVao, chuWDauVao, laMt0DauVao, tenMt0DauVao } from '@shared/domain/index.ts';
import { useSession } from '../../lib/session.tsx';
import { NutLienHe, baoPhGanNhat } from './hoSo/NutLienHe.tsx';
import { DaiChoDuyet, DaiTamDung, DongThongTin, viecSangPanel, type Viec } from './DauHoSo.tsx';
import { BinhLuanChiDoc } from '../congViec/BinhLuanViec.tsx';
import { NutTask } from '../congViec/NutTask.tsx';
import { PanelViec } from '../congViec/PanelViecLuoi.tsx';
import { DemViecPanel, PanelViec60, QuayLaiPanel } from '../../ui/KhungPanel.tsx';
import { tenBoEm } from '../congViec/DanhSachViec.tsx';
import { MoViecBuoc } from '../yThuc/KhoiTuyen.tsx';
import { moBuocChung, type EmTuyen } from '../yThuc/moBuocChung.ts';
import { khopBuoc } from '../congViec/lamTaiCho.ts';
import type { WorkItem } from '../worklist/WorkList.tsx';
import { NganCase } from './NganCaseLuoi.tsx';
import { MissingBadge } from './MissingBadge.tsx';
import { StudentPlanPanel } from './StudentPlanPanel.tsx';
import type { ViecQuanLy } from './StudentManagePanel.tsx';
import { thongTinEmCua } from './thongTinEm.ts';
import { TomTatLuuTru } from './TomTatLuuTru.tsx';
import { MenuDong, NUT_BA_CHAM, NUT_DAU_HO_SO, type MucMenu } from '../../ui/MenuDong.tsx';
import { NHAN_HOAN_TAC, hoanTacTrangThai, type LoaiHoanTac } from './hangLoatEm.ts';
import { duongYThucHv, type YThucHocVien } from '../yThuc/kieu.ts';
import { PhoiHopHocVien, StudentYThucSection } from '../yThuc/StudentYThucSection.tsx';
import { attemptHref, fmtBand, skillLabel, sosTone, studentStatusLabel } from '../../lib/format.ts';
import {
  HO_SO_TAB_LABEL, caseCategoriesFor, tenMonNgan, docThamSoHoSo, duongHoSoHocVien,
  nhanKetQuaThuong, tenBaiThuong, CHUONG_TRINH_KHONG_CHIA_MON, ngayNgan, tuanLich, trangCha, tuanLoTrinh, type HoSoTab, type LtTuan,
} from '@shared/domain/index.ts';
import { HangTab } from '../../ui/HangTab.tsx';
import { KetQuaDot } from '../../ui/KetQuaDot.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { DiemKq } from '../../ui/KhuonViec.tsx';
import { OTuanDay } from '../../ui/TuanDayGv.tsx';
import { TheDong, useDienThoai } from '../../ui/TheDong.tsx';
import { DaiHocVienChuyen } from '../classes/DaiChuyenLop.tsx';
import { useToast } from '../../ui/Toast.tsx';
import { NutDiemMt } from '../fasttrack/NutDiemMt.tsx';
import { dich, t } from '@shared/i18n/index.ts';
const StudentManagePanel = lazyHop(() => import('./StudentManagePanel.tsx').then((x) => x.StudentManagePanel), (p) => p.viec == null);
/* TD-NGUOI-2: hộp mở bằng thao tác — mảnh riêng, tải khi mở (`ui/lazyHop.tsx`). */
const BanGiaoPanel = lazyHop(() => import('../classes/BanGiaoPanel.tsx').then((x) => x.BanGiaoPanel));
const QuickReport = lazyHop(() => import('../cases/QuickReport.tsx').then((x) => x.QuickReport));
const NganTongKet = lazyHop(() => import('./NganTongKet.tsx').then((x) => x.NganTongKet));
const KhungThiThat = lazyHop(() => import('./hoSo/KhungThiThat.tsx').then((x) => x.KhungThiThat));

type OpenCase = { caseId: number; paId?: number; viec?: 'ghi-ket-qua' | 'them-pa' | 'xac-nhan' | 'xac-nhan-pa' | 'ghi-nhan-xet' } | null;

type Profile = any;

/**
 * HỒ SƠ HỌC VIÊN.
 *
 * Trang này phải trả lời được trong khoảng ba mươi giây: em bắt đầu ở đâu, đang ở đâu,
 * đích ở đâu, có đang theo kịp không, đang vướng gì, ai đã làm gì, và bước tiếp theo là gì.
 *
 * BỐ CỤC (chủ sản phẩm chốt 22/09/2026, spec PR-HV/PR-Qb — thay ba tầng của bản 13/09):
 *
 *   Đầu trang    EM NÀY LÀ AI          tên, {khoá đang học lớp thường | Target FT}, GVCN; nút + Case · ⋮
 *   Bốn ô số     LIẾC MỘT CÁI, BẤM ĐƯỢC  Kết quả Test gần nhất · Kỹ năng cần hỗ trợ · Case đang mở · Việc cần làm tiếp
 *   Ba tab       Học thuật (mặc định: bảng kỹ năng + Case, rồi Mock Test) · Ý thức & Phối hợp · Hành trình theo giai đoạn
 *
 * Tab nằm NGAY DƯỚI đầu trang, không dồn xuống cuối; tab nhớ qua địa chỉ `?tab=` — có `?dot=`/`?kn=` thì
 * luôn mở Học thuật (R7, Q10). Hành trình vẽ MỘT trục theo lịch thật cho MỖI giai đoạn (Lớp thường | Fast
 * Track), không gộp hai thang điểm khác nhau vào một trục.
 *
 * Bản trước là BẢY cái hộp xếp chồng, trong đó ba hộp — "Đang cần chú ý", "Đường đi từng kỹ
 * năng" và bảng "Vấn đề học vụ" — nói cùng một chuyện bằng ba cách khác nhau, nên đọc hết
 * trang vẫn phải tự ghép lại mới ra kết luận. Owner gọi đúng tên nó: "vừa rối mắt vừa sơ sài".
 *
 * Ai chỉ cần liếc nhanh thì dừng ở tầng 1–2 và không phải cuộn dòng nào.
 *
 * Toàn bộ dữ liệu thuộc về MỘT lộ trình. Đổi lộ trình ở đầu trang là đổi cả trang — không
 * bao giờ trộn hai lộ trình vào một khung nhìn, vì Target và thang điểm của chúng khác nhau.
 */
/** GD-7: em của hồ sơ — điền sẵn cho "+ Task" và panel việc (lớp đang học, Tạm dừng thì lớp giữ chỗ). */
const emCuaHoSo = (data: any) => ({ id: data.id as number, ten: data.fullName as string, lopId: (data.currentClass?.id ?? data.dauHoSo?.thongTin?.lopId ?? null) as number | null, lop: (data.currentClass?.code ?? data.dauHoSo?.thongTin?.lop ?? null) as string | null });

export default function StudentDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const homNay = useNgayNghiepVu().homNay || null;
  const [params, setParams] = useSearchParams();
  /* R7/R8c/Q9/Q10 (PR-Qb): MỘT hàm đọc mọi tham số của hồ sơ — không còn đọc lẻ từng khoá. */
  const p = docThamSoHoSo((k) => params.get(k));
  const q = p.loTrinh ? `?cycleId=${p.loTrinh}` : p.dot != null ? `?attemptId=${p.dot}` : '';
  const { data, loading, error, reload } = useApi<Profile>(id ? `/students/${id}${q}` : null, [p.loTrinh, p.dot]);
  const toast = useToast();
  /* GD-7 (③ K8a): 375 mở Case bằng Ngăn Case toàn màn, không bung trong cột. */
  const dienThoai = useDienThoai();
  const [viecQuanLy, setViecQuanLy] = useState<ViecQuanLy | null>(null);
  /* N224 ⑦ (bấm nhầm): Hoàn tác cố định — em Lưu trữ: nút cạnh "Quay lại học"; em đang học (vừa Quay lại học): mục ⋯. Làm ngay, đường lui = làm lại việc đó. */
  const [dangHoanTac, setDangHoanTac] = useState(false);
  const hoanTacNgay = async () => {
    const loai = data?.lopHoc?.quyen?.hoanTac;
    if (!data || !loai || dangHoanTac) return;
    setDangHoanTac(true);
    try {
      const canhBao = await hoanTacTrangThai(data.id, loai);
      toast.push(canhBao ? 'error' : 'ok', canhBao ? `${t('Đã hoàn tác')} · ${dich(canhBao)}` : t('Đã hoàn tác'));
    } catch (e: any) {
      toast.push('error', e?.message ? dich(e.message) : t('Không lưu được — thử lại.'));
    } finally { setDangHoanTac(false); reload(); }
  };
  /* OV-10b (mockup vai mục 3): TVV / CX / Admin — nút việc của vai hiện thẳng (không ⋯), khối Đang xử lý. QL / GV không đổi. */
  const [planOpen, setPlanOpen] = useState(false);
  const dongPlan = () => {
    setPlanOpen(false);
    if (p.mo) { const next = new URLSearchParams(params); next.delete('mo'); setParams(next, { replace: true }); }
  };
  const [reportOpen, setReportOpen] = useState(false);
  /* CV-LOI (X-74): "+ Case cho {kỹ năng}" mở form chọn sẵn kỹ năng đó (category); "+ Case" chung → null. */
  const [kyNangDau, setKyNangDau] = useState<string | null>(null);
  const baoCase = (cat: string | null) => { setKyNangDau(cat); setReportOpen(true); };
  /** Ngăn Case (Q9) mở do BẤM trong trang (khối PA, ⋮ …) — mở do URL (`?case=`) đọc thẳng từ `p`. */
  const [openCase, setOpenCase] = useState<OpenCase>(null);
  /* Ngăn Case và thẻ Case trong cột đọc cùng `/cases/:id`: lưu ở ngăn chỉ thay dữ liệu của ngăn → đóng thì thẻ đang mở tải lại (chỉ khi đã lưu). */
  const daLuuCase = useRef(false);
  /* UI-HO-SO-HV-2: Case mở NGAY TRONG cột Case & PA (Việc của tôi, chart) — không có trong cột thì Ngăn Case như cũ. Tuần đang rê ở Tiến độ → chart tô cột. */
  const [moCot, setMoCot] = useState<MoCot | null>(null);
  /*
   * HẠNG MỤC ĐANG LỌC — một state duy nhất nối bảng kỹ năng với khối Case bên dưới.
   * Bấm "Reading" ở bảng trên là khối dưới chỉ còn Case Reading; bấm lại thì bỏ lọc.
   */
  const [chonTay, setChonTay] = useState<ChonKn | null>(null);
  /*
   * BẢNG KỸ NĂNG NẠP Ở ĐÂY, KHÔNG NẠP TRONG KHỐI CON.
   *
   * Hai chỗ cần đúng bộ dữ liệu này: bảng "Tiến độ và hỗ trợ theo kỹ năng" và dòng thời gian
   * ở tab Hành trình. Để mỗi khối tự gọi lấy là hai lần gọi cho một lần mở trang, và tệ hơn:
   * hai khối có thể hiện hai trạng thái khác nhau của cùng một case.
   */
  /* R3-T1 (rà 24/11): bảng kỹ năng đi KÈM hồ sơ (`bangKyNang` — máy chủ đã dựng cho việc / ô đầu hồ sơ, cùng lộ trình đang xem); trước GET `/skill-board`
     riêng (+~28 câu, +1 GET mỗi lần mở và sau mỗi việc). Lỗi / tải lại đi cùng hồ sơ. */
  const skillRows = (data?.bangKyNang as { rows: SkillBoardRow[] } | undefined)?.rows ?? null;
  /*
   * TAB ĐANG XEM đọc từ địa chỉ (A6); có `dot`/`kn` thì LUÔN Học thuật (R7, Q10) — hai tham số đó
   * chỉ có nghĩa ở tab này. Đổi tab là `replace` để nút Quay lại của trình duyệt không phải bấm
   * nhiều lần, và xoá `dot`/`kn` vì người xem đã chủ động rời khỏi thứ hai tham số đó đang trỏ tới.
   */
  const tab: HoSoTab = p.dot != null || p.kn || p.muc ? 'hoc-thuat' : p.tab ?? 'hoc-thuat';
  const setTab = (t: HoSoTab) => {
    const next = new URLSearchParams(params);          // giữ nguyên 'lo-trinh'
    next.delete('dot'); next.delete('kn'); next.delete('muc');
    if (t === 'hoc-thuat') next.delete('tab'); else next.set('tab', t);
    setParams(next, { replace: true });
  };
  /* A5 (PR-YT4) · GD-7: đường Ý thức của em — CÙNG đường với tab bên trong; nay còn cho quyền "+ Task" (Vi phạm / Nhắc nhở · Báo / Hỏi tình hình), không thêm request. */
  /* TD-NGUOI: Tiến độ trên lớp (tab Học thuật, `TienDoTrenLop`) gọi CÙNG LÚC hồ sơ — trước: chờ hồ sơ về mới gọi, thêm một lượt mạng. */
  useEffect(() => { if (id && tab === 'hoc-thuat') taiTruoc(`/students/${id}/bai-tren-lop`); }, [id, tab]);
  /* TOC-DO-2511: dải Chờ bạn duyệt (`DaiChoDuyet`, vẽ khi `viewer.coTheDuyet`) — người có quyền duyệt gọi CÙNG LÚC hồ sơ, không chờ hồ sơ về. */
  // ponytail: cổng theo vai (`nav.workApprove`), không theo em (`viewer.coTheDuyet` chỉ có sau hồ sơ) — Head xem em chi nhánh khác nhận danh sách rỗng (một GET thừa); cờ theo em lên phiên nếu thừa nhiều.
  const phanCong = useSession().session?.assignments ?? [];
  const duyetVai = !!useSession().session?.nav?.workApprove;
  useEffect(() => { if (id && duyetVai) taiTruoc(`/yeu-cau?studentId=${id}`); }, [id, duyetVai]);
  /* N63 ⑤: BPXL không xem Ý thức (máy chủ 403) — không gọi; tab chỉ còn Phối hợp (việc Xếp lịch họp của BPXL mở ở đó). Cờ máy chủ `xemYThuc` (theo em) khi hồ sơ đã về;
     trước đó theo vai để vẫn gọi SONG SONG với hồ sơ (không thêm một lượt mạng cho mọi người). */
  const xemYtVai = xemYThucTheoVai(useSession().session?.roles);
  /* Việc Trao đổi với PH của người khác: chỉ phía TVV (TVV, Lead TVV, CX — N52). */
  const phiaTvv = !!useSession().session?.roles?.some((r: string) => r === 'consultant' || r === VAI_LEAD_TVV || r === 'cx');
  const yThuc = useApi<YThucHocVien>(id && (data?.xemYThuc ?? xemYtVai) ? duongYThucHv(id, p.loTrinh) : null   /* N126 ㉖b: cùng URL tab Ý thức (xem hết) — một request */, [id, data?.xemYThuc ?? xemYtVai]);
  /* N354: kết quả từng lộ trình cho hàng lộ trình — cùng đường `TomTatLuuTru` / tab Hành trình; chỉ gọi khi HV có lộ trình đã đóng hoặc đã thi. */
  const canLt = !!data && ((data.cycles ?? []).some((x: LoTrinhCua) => x.status !== 'active') || !!data.buocTiep || !!data.sauThi);
  const loTrinhs = useApi<DongCacLoTrinh[]>(id && canLt ? `/students/${id}/lo-trinh` : null, [id, canLt]);
  /* GD-7 (③ R3.2): việc đang mở ở panel việc tại chỗ + danh sách lúc mở (để "Việc tiếp ›" đi đúng thứ tự khi việc vừa xong rời danh sách). */
  const [viecMo, setViecMo] = useState<{ it: WorkItem; ds: Viec[] } | null>(null);
  /* KC-3 (critique P2-1, N95): mở bước từ trong panel → "‹" về việc trước (như Công việc). */
  const [truocHs, setTruocHs] = useState<WorkItem | null>(null);

  /*
   * MỞ ĐÚNG ĐỢT / ĐÚNG KỸ NĂNG (R7, R8c) — cuộn một lần khi dữ liệu vừa có cho ĐÚNG cặp `dot`/`kn`
   * đang xem (đổi tham số thì cuộn lại; tải lại nền cùng tham số thì không cuộn lần hai).
   */
  useEffect(() => {
    if (!data) return;
    if (p.dot != null) {
      return cuonOnDinh(() => document.getElementById(`dot-${p.dot}`), document.getElementById('bang-ky-nang'));
    } else if (p.muc === 'ket-luan-khoa') {
      return cuonOnDinh(() => document.getElementById('ket-luan-khoa'), null);   // PR-UXF-b (Q10): việc "Đánh dấu kỳ vọng đầu ra" mở thẳng hộp Kết luận khoá
    } else if (p.kn && data.cycle) {
      const boHop = caseCategoriesFor(data.cycle.ratio ? 'ratio' : 'ielts_band', data.cycle.programmeCode);
      const mapped = anhXaKyNang(p.kn, boHop);
      if (mapped) setChonTay(mapped);
      return cuonOnDinh(() => document.getElementById('hanh-trinh-kn'), null);
    }
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [!!data, p.dot, p.kn, p.muc]);

  /* `?tong-ket=` / `?buoc-tiep=` trỏ lộ trình khác lộ trình đang xem → cả trang sang lộ trình đó. */
  const cidMo = p.tongKet ?? p.buocTiep ?? null;
  useEffect(() => {
    if (cidMo == null || !data || data.cycle?.id === cidMo || !(data.cycles ?? []).some((x: any) => x.id === cidMo && x.route)) return;
    const next = new URLSearchParams(params); next.set('lo-trinh', String(cidMo)); setParams(next, { replace: true });
  }, [cidMo, data]);

  /* SUA-2211-B (chủ SP 22/11 ý 2 "vào trang HS HV từ trang công việc… lại phải bấm thêm mới hiện thông tin HV để sửa"): `?viec=bo-sung` (chip Bổ sung hồ sơ
     ở Công việc) mở SẴN panel của đúng việc trong "Việc cần làm" — một lần khi hồ sơ về, rồi bỏ tham số (Quay lại / F5 không mở lại). */
  useEffect(() => {
    if (!data || p.viec !== 'bo-sung' || p.caseId != null) return;
    const ds: Viec[] = data.dauHoSo?.viec?.cuaBan ?? [];
    const x = ds.find((v) => v.loai === p.viec);
    const w = x ? viecSangPanel(x, emCuaHoSo(data)) : null;
    if (w) setViecMo({ it: w, ds });
    const next = new URLSearchParams(params); next.delete('viec'); setParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [!!data, p.viec]);

  if (error) return <ErrorState trang message={error.message} hint={error.hint} status={error.status} onRetry={reload} />;
  if (loading || !data) return <Skeleton rows={10} />;

  const cy = data.cycle;
  /* HÀNG LỘ TRÌNH (N354): `cu` = đang xem lộ trình không phải lộ trình mở mặc định; đổi tab lộ trình = đổi cả trang, giữ tab đang xem. */
  const dsLt = (data.cycles ?? []) as (LoTrinhCua & LtTuan)[];
  const ltNay = loTrinhNay(dsLt);
  const laCu = !!cy && cy.id !== ltNay;
  const ltSau = cy ? dsLt[dsLt.findIndex((x) => x.id === cy.id) + 1] ?? null : null;
  const gLt = loTrinhs.data?.find((x) => x.id === cy?.id) ?? null;
  /** Lớp của lộ trình đang xem (lớp cuối của nó); lộ trình đang học thì lớp đang học. */
  const lopLt: number | null = (gLt?.lop ? (data.enrollments as { classCode: string; classId: number }[] | undefined)?.find((e) => e.classCode === gLt.lop)?.classId : null)
    ?? (laCu ? null : data.currentClass?.id ?? null);
  /* Bài trên lớp cắt theo tuần của lộ trình. Lộ trình đang học giữ cả bài không rơi vào lộ trình nào, để không bài nào mất khỏi hồ sơ. */
  const tuanCua = (x: LtTuan) => tuanLoTrinh(x, dsLt, homNay!), trong = (k: { tu: string; den: string }, w: string) => w >= k.tu && w <= k.den;
  const cuaLt = !cy || !homNay || dsLt.length < 2 ? undefined
    : laCu ? (w: string) => trong(tuanCua(cy), w) : (w: string) => !dsLt.some((x) => x.id !== cy.id && trong(tuanCua(x), w));
  const ltCu: LtCu | null = laCu && homNay ? { ten: tenLt(cy as LoTrinhCua, gLt ?? undefined), ...tuanCua(cy) } : null;
  const chonLt = (cid: number | null) => {
    const next = new URLSearchParams(params);
    ['dot', 'kn', 'muc'].forEach((k) => next.delete(k));
    if (cid == null || cid === ltNay) next.delete('lo-trinh'); else next.set('lo-trinh', String(cid));
    setChonTay(null); setParams(next, { replace: true });
  };
  /* Lớp cho Trước / Sau: lớp đang học, em Tạm dừng thì lớp em giữ chỗ (đầu hồ sơ đọc cùng ghi danh — `dauHoSo.thongTin`). */
  const tt = data.dauHoSo?.thongTin;
  const lopTruocSau: { id: number; code: string } | null = data.currentClass ? { id: data.currentClass.id, code: data.currentClass.code }
    : data.status === 'inactive' && tt?.lopId ? { id: tt.lopId, code: tt.lop } : null;
  /* Mở đúng đợt (`?dot=`) hoặc do bấm trong trang — ngăn Case dùng chung một chỗ (Q9). */
  const ngan: OpenCase = p.caseId != null ? { caseId: p.caseId, paId: p.paId, viec: p.viec === 'thi-that' || p.viec === 'bo-sung' ? undefined : p.viec } : openCase;
  /* PR-TK: `?tong-ket=<cycleId>` mở ngăn Tổng kết lộ trình (Lưu trữ, hồ sơ lớp, link chia sẻ); `?viec=thi-that` (việc nhắc GVCN) mở ngăn Kết quả thi thật. */
  const xoaThamSo = (...ks: string[]) => { const next = new URLSearchParams(params); ks.forEach((k) => next.delete(k)); setParams(next, { replace: true }); };
  const moTongKet = (cid: number) => { const next = new URLSearchParams(params); next.set('tong-ket', String(cid)); setParams(next, { replace: true }); };
  /* OV-13m: `?buoc-tiep=<cycleId>` mở panel Bước tiếp (việc Chọn bước tiếp, Các lộ trình, Quay lại học sau Tạm dừng sau thi). */
  const moBuocTiep = (cid: number) => { const next = new URLSearchParams(params); next.set('buoc-tiep', String(cid)); setParams(next, { replace: true }); };
  /* KHUNG THI THẬT (N373 phần 6): lộ trình Fast Track mở một khung cho cả nhập điểm, tổng kết, bước tiếp; lộ trình lớp thường, KET / PET giữ ngăn cũ.
     Mở của lộ trình khác lộ trình đang xem thì cả trang sang lộ trình đó. */
  const cidKhung = p.tongKet ?? p.buocTiep ?? (viecQuanLy === 'outcome' || p.viec === 'thi-that' ? cy?.id ?? null : null);
  const khung: MoKhung | null = cidKhung != null && !!(cy?.id === cidKhung ? cy : (dsLt as any[]).find((x) => x.id === cidKhung))?.route ? (p.tongKet != null ? 'tong-ket' : p.buocTiep != null ? 'buoc-tiep' : 'nhap') : null;
  /* Ai nhập được điểm thi: cờ máy chủ có sẵn (QL, TVV, CX, Admin · GVCN lớp cuối khi chờ kết quả); mở từ việc được giao (`?viec=thi-that`) thì cho nhập như trước, máy chủ xét. */
  const nhapThi = !!(data.viewer.coTheNhapThiThat || data.viewer.canEdit || data.viewer.coTheSuaThem || p.viec === 'thi-that' || (data.sauThi?.coTheNhap && data.sauThi.cycleId === cy?.id));
  const dongKhung = (giu?: number) => {
    const next = new URLSearchParams(params); ['tong-ket', 'buoc-tiep'].forEach((k) => next.delete(k)); if (p.viec === 'thi-that') next.delete('viec');
    if (giu != null) next.set('lo-trinh', String(giu));
    setViecQuanLy(null); setParams(next, { replace: true });
  };
  const bt = data.buocTiep as { chon: string | null; hen: string | null; coTheChon: boolean; cycleId: number } | null;
  const tamDungSauThi = bt?.chon === 'tam_dung' && bt.coTheChon;
  const dongNgan = () => {
    setOpenCase(null);
    if (daLuuCase.current) { daLuuCase.current = false; invalidate('/cases/'); }
    if (p.caseId != null) {
      const next = new URLSearchParams(params);
      next.delete('case'); next.delete('pa'); next.delete('viec');
      setParams(next, { replace: true });
    }
  };
  /*
   * Ô ĐIỂM ĐANG CHỌN (UI-HO-SO-HV, `10` mục 5): bấm ô ở đầu trang = đổi kỹ năng của Hành trình + Case & PA (về tab Học thuật nếu đang ở tab khác).
   * Chưa bấm: `?kn=` của liên kết, không thì kỹ năng có Case gấp nhất (`dauHoSo.o.hocThuat`), không thì Overall.
   */
  const rowsFt = (skillRows ?? []).filter((r) => !r.tuLopTruoc);
  /* Mặc định (N373): GV mở đúng môn mình dạy ở lớp này; vai khác mở kỹ năng thiếu nhiều nhất. `?dot=` (mở đúng lần đo) → Overall. */
  const mucThieu = (r: SkillBoardRow) => (r.ratio ? (r.score != null && r.total ? r.score / r.total : 9) : r.gap ?? 9);
  const macDinh = rowsFt.find((r) => phanCong.some((x) => x.classId === data.currentClass?.id && !!x.skill && khopKn(x.skill, r.category as ChonKn)))
    ?? [...rowsFt].sort((a, b) => mucThieu(a) - mucThieu(b)).find((r) => mucThieu(r) < (r.ratio ? 9 : 0));
  const chon: ChonKn = chonTay ?? (p.dot != null ? OVERALL : macDinh?.category ?? OVERALL);
  const hangChon = chon === OVERALL ? null : (skillRows ?? []).find((r) => r.category === chon && !r.tuLopTruoc) ?? null;
  const tenChon = chon === OVERALL ? 'Overall' : hangChon ? dich(hangChon.label) : chon;
  /** Bấm một mốc Mock Test ở đường tới Target = mở đúng lượt đó ở tab Học thuật (`?dot=`). */
  const moLuot = (id: number) => { const n = new URLSearchParams(params); ['tab', 'kn', 'muc'].forEach((k) => n.delete(k)); n.set('dot', String(id)); setChonTay(OVERALL); setParams(n, { replace: true }); };
  const chonKn = (k: ChonKn) => { setChonTay(k); if (tab !== 'hoc-thuat') setTab('hoc-thuat'); };
  /*
   * MỞ CASE TẠI CHỖ (UI-HO-SO-HV-2, mockup M5 "GV S sau buổi học"): Case có trong cột Case & PA → đổi sang kỹ năng của Case (Overall giữ — đã có mọi Case),
   * mở đúng view (Ghi kết quả / Thêm PA / …) hoặc cuộn tới PA ngay trong cột. Case không thuộc kỹ năng nào của lộ trình (Ý thức, bàn giao) → Ngăn Case như cũ.
   */
  const moCase = (caseId: number, o?: { paId?: number; viec?: MoCot['viec'] }) => {
    const hang = tab === 'hoc-thuat' && cy ? (skillRows ?? []).find((r) => r.cases.some((c) => c.id === caseId)) : null;
    if (!hang || dienThoai) { setOpenCase({ caseId, paId: o?.paId, viec: o?.viec }); return; }
    if (chon !== OVERALL && hang.category !== chon && !hang.tuLopTruoc) setChonTay(hang.category);
    else if (chon !== OVERALL && hang.tuLopTruoc) setChonTay(OVERALL);   // Case bàn giao chỉ nằm ở Overall
    setMoCot({ caseId, paId: o?.paId, viec: o?.viec, n: Date.now() });
    if (!o?.paId || o.viec) cuonOnDinh(() => document.getElementById(`case-${caseId}`), null);
  };

  /** N48: người xem vào hồ sơ CHỈ nhờ ngoại lệ lớp cũ (máy chủ `chiXemLopCu`) — nhãn + dải chỉ xem; quyền ghi máy chủ đã tắt. */
  const lopCu = data.viewer?.lopCu as { den: string | null; lopCu: string | null; tu: string | null; lopMoi: string | null; gvcn: string | null } | null | undefined;
  const emHs = emCuaHoSo(data);
  const dsViec: Viec[] = data.dauHoSo?.viec?.cuaBan ?? [];
  /**
   * Bấm một việc ở "Việc cần làm" (③ R3.2, [XM-3]): CÙNG panel việc của Công việc, nổi phải, tại hồ sơ (không nhảy tab). Việc không có panel (Trao đổi với PH → tab
   * Phối hợp, Bàn giao → trang lớp) mở như cũ.
   */
  const lamViec = (x: Viec, ds: Viec[] = dsViec) => {
    const w = viecSangPanel(x, emHs);
    if (w) { setViecMo({ it: w, ds }); return; }
    const m = x.mo;
    if (!m) return;
    if (m.loai === 'tab') navigate(duongHoSoHocVien(data.id, { tab: m.tab, sub: m.sub }));
    else if (m.loai === 'duong') navigate(m.href);
  };
  /* ĐB-1 (v31 b1): tên bước ở tab Ý thức (dòng Đang chờ, Phối hợp, khối Tuyến) mở CÙNG panel việc như "Việc cần làm" khi việc của người xem; không → null (nơi gọi tự mở panel theo quyền). */
  const moBuoc = (v: { loai: string; id: number }, em?: EmTuyen) => {
    const x = dsViec.find((y) => { const w = viecSangPanel(y, emHs); return !!w && khopBuoc(v, w); });
    if (x) return () => lamViec(x);
    /* KC-3 (N126 ①): bước không trong "Việc cần làm" của hồ sơ → CÙNG panel việc từ bước (quyền máy chủ). */
    /* Đợt 6 (K8): nơi gọi không kèm em (Tuyến trong panel, "Quay lại việc chính") → HV của trang. */
    const e = em ?? emHs;
    return moBuocChung(v, { ...e, ten: e.ten || data.fullName, lop: e.lop ?? data.currentClass?.code ?? null },
      (w) => { if (viecMo && viecMo.it.key !== w.key) setTruocHs(viecMo.it); setViecMo({ it: w, ds: [] }); }, (chu) => toast.push('error', chu));
  };
  /* "Việc tiếp ›": việc kế sau việc đang mở trong danh sách lúc mở, còn trong danh sách mới và mở được tại panel. */
  const keTiep = viecMo ? viecMo.ds.slice(viecMo.ds.findIndex((x) => x.key === viecMo.it.key) + 1)
    .find((x) => dsViec.some((y) => y.key === x.key) && viecSangPanel(x, emHs)) ?? null : null;
  /* A3-12 (③ K9d) · N354: ô "Ý thức" đầu hồ sơ — bậc đang có, đề xuất chờ duyệt, không có gì thì "Tốt"; đọc `/y-thuc` đã nạp, không thêm câu. */
  const yt = yThuc.data, duKien = yt?.deXuat?.status === 'cho_duyet' ? yt.deXuat.nhan : null, bacYt = yt?.bacNhan ? bacDu(dich(yt.bacNhan)) : null;
  const oYThuc = yt ? { bac: bacYt, wl: !!bacYt?.startsWith('WL'), duKien } : null;
  const xemYt = data.xemYThuc ?? xemYtVai;   // máy chủ quyết theo em (BPXL kiêm GV lớp khác)
  const nhanTab = (k: keyof typeof HO_SO_TAB_LABEL) => (k === 'y-thuc' && !xemYt ? (cy?.ratio ? t('Phối hợp') : t('Phối hợp SOS')) : HO_SO_TAB_LABEL[k]);   // N63 ⑤
  const daLamViec = () => { invalidate('/my-work'); invalidate(`/students/${data.id}/y-thuc`); reload(); yThuc.reload(); };
  /* "+ Task" (③ R3.1, K6): mục theo quyền máy chủ — Case `canReport` · Vi phạm `canRecord` · Tình hình `coTheBao` (GV báo TVV) / `coTheHoi` (TVV hỏi GVCN). */
  const mucTask = [
    ...(data.viewer.canReport ? ['case' as const] : []),
    ...(yThuc.data?.canRecord ? ['vi-pham' as const] : []),
    ...(yThuc.data?.coTheBao || yThuc.data?.coTheHoi ? ['tinh-hinh' as const] : []),
  ];
  /* "Đang học, tuần 14/16" · đang dừng: "tuần học 14 · đang dừng" · đã thi, chờ điểm: "Đã thi". */
  const th = tt?.tuanHoc as { tuan: number | null; tong: number | null; dangDung: boolean } | null | undefined;
  const chuNay = data.sauThi && data.sauThi.cycleId === ltNay ? t('Đã thi')
    : !th ? t('Đang học') : th.dangDung ? chuTuanHoc(th.tuan, th.tong, true)
      : t('Đang học, tuần {n}', { n: th.tong ? `${th.tuan}/${th.tong}` : String(th.tuan) });
  const caseMo = new Map<number, number>();
  for (const x of (data.cases ?? []) as { cycleId: number | null; status: string }[]) if (x.cycleId && x.status !== 'done') caseMo.set(x.cycleId, (caseMo.get(x.cycleId) ?? 0) + 1);
  const nutLienHe = <NutLienHe l={data.lienHe} ten={data.fullName} email={data.email} dob={data.dob} bao={yt ? baoPhGanNhat(yt) : undefined}
    onSua={data.viewer.coTheSuaThongTin ? () => setViecQuanLy('info') : undefined} />;
  const sauDoiLt = () => { reload(); loTrinhs.reload(); };
  const nutTask = (noi: 'dau' | 'noi') => mucTask.length > 0 && (
    <NutTask noi={noi} em={{ id: emHs.id, ten: emHs.ten, lopId: emHs.lopId ?? 0, lop: emHs.lop ?? '', tvv: data.tvv?.ten ?? data.consultantName ?? null }}
      muc={mucTask} hoi={!yThuc.data?.coTheBao && yThuc.data?.coTheHoi ? { gvcn: yThuc.data?.gvcn ?? null } : undefined}
      cycleId={cy?.id ?? null} phu={!!data.lopHoc?.chiXem} dauHoSo
      onMoCase={(cid, viec) => { reload(); setOpenCase({ caseId: cid, viec }); }}
      onXong={(cid) => { daLamViec(); if (cid) setOpenCase({ caseId: cid }); }} />
  );

  return (
    <BinhLuanChiDoc.Provider value={!!data.viewer.chiXemCaCn}><LoTrinhCu.Provider value={ltCu}><div className="page space-y-4">
      {/* ══════════════════════════════════════════ A — EM NÀY LÀ AI */}
      {/*
        ĐẦU HỒ SƠ CUỘN BÌNH THƯỜNG, KHÔNG DÍNH TRÊN ĐẦU (mục 6.1).
        Một dải ghim lại chiếm chỗ vĩnh viễn ở mọi màn hình; cuộn xuống đọc bảng điểm thì
        cái cần thấy là bảng điểm.

        BỐN Ô SỐ thay cho năm đoạn chữ của bản trước. Bốn ô trả lời đúng bốn câu người ta mở
        hồ sơ để hỏi — bài gần nhất ra sao, giờ đang yếu ở đâu, còn bao nhiêu việc đang mở,
        và việc tiếp theo là gì — mỗi câu một ô, đọc được trong một cái liếc.
      */}
      {/* N354 (mockup v57 `.hv`): một hàng — ‹ nguồn · tên + chip trạng thái, bên phải ‹ n/N › · "Ghi tiến độ" · "+ Task" · ⋯. */}
      <div className="hs-dau-trang flex flex-wrap items-center gap-x-3 gap-y-2 [&>:first-child]:mb-0 [&>:first-child]:min-w-0 [&>:first-child]:flex-1">
        <ThanhTruocSau loai="hoc-vien" id={data.id} cha={trangCha('hoc-vien')} ten={t('Hồ sơ {ten}', { ten: data.fullName })} chiTiet={lopTruocSau?.code} nguon={lopTruocSau?.id ?? null}
          duong={(sid) => duongHoSoHocVien(sid, { tab: p.tab })}
          /* Vào xem nhờ lớp cũ / lớp sắp vào: không có quyền lớp đang học — không gọi roster của lớp đó (403). */
          dsDuPhong={lopTruocSau && !lopCu && !data.viewer.lopDen && !data.viewer.chiXemCaCn ? async () => {
            const r = await api.get<{ id: number; fullName: string; archived: boolean }[]>(`/classes/${lopTruocSau.id}/roster?chiId=1`);   // PR-TD2-b
            const ds = r.filter((x) => !x.archived);
            /* OV-11d (HV-24): em đang Tạm dừng vẫn giữ lớp — mở thẳng hồ sơ em vẫn có Trước · n/N · Sau (danh sách lớp chỉ có em đang học). */
            if (!ds.some((x) => x.id === data.id)) ds.push({ id: data.id, fullName: data.fullName, archived: false });
            return { ids: ds.sort((a, b) => soTenViet(a.fullName, b.fullName)).map((x) => x.id), nhan: t('Lớp {lop}', { lop: lopTruocSau.code }) };
          } : undefined}
          giua={
            <h1 className="m-0 flex min-w-0 flex-wrap items-center gap-2 text-xl font-bold leading-tight text-slate-100">
              {data.fullName}
              <MissingBadge items={data.missing} />
              {/* P7 (k6): em Tạm dừng ở Lưu trữ — "Tạm dừng 14/09/26 · Có thể quay lại"; em Kết thúc học — "Kết thúc học 22/08/26" (dd/mm/yy — PTA rà #3047). */}
              {data.status === 'inactive' && data.archivedAt ? <Info>{t('Tạm dừng {ngay} · Có thể quay lại', { ngay: ngayNgan(data.archivedAt) })}</Info>
                : data.status === 'finished' && data.finishedAt ? <Info>{t('Kết thúc học {ngay}', { ngay: ngayNgan(data.finishedAt) })}</Info>
                  : data.status !== 'active' && <Info>{studentStatusLabel(data.status)}</Info>}
              {data.archivedAt && data.status === 'active' && <Info>{t('Đã lưu trữ')}</Info>}
              {/* N48 (③ K9f): GV / GVCN lớp cũ xem chỉ đọc 30 ngày từ ngày em rời lớp. */}
              {lopCu && <Info>{t('Lớp cũ · chỉ xem')}</Info>}
              {/* N295 ㉖: GVCN lớp sắp vào — tuần và người quyết định đã ở dải Sắp chuyển ngay dưới. */}
              {!lopCu && data.viewer?.lopDen && <Info>{t('Sắp vào {lop} · chỉ xem', { lop: data.viewer.lopDen })}</Info>}
              {/* N368 ④: GV xem HV lớp khác cùng chi nhánh. */}
              {data.viewer?.chiXemCaCn && <Info>{t('Chỉ xem')}</Info>}
              {/* OV-13q: "Đã thi · chờ kết quả · hạn …" / "Đã xong · chờ bước tiếp · hạn …" thay nhãn "Đã xong" khi còn việc sau thi. */}
              {/* N153 ① (chủ SP 07/12): đầu hồ sơ chỉ chip trạng thái — không ngày hạn, không gia hạn (hạn + gia hạn ở việc trong Công việc; chủ SP 08/12). */}
              {data.sauThi ? <NhanSauThi s={data.sauThi} /> : bt?.hen ? <Nhan tone="soon">{t('Hẹn {tuan}', { tuan: tuanLich(bt.hen, homNay) })}</Nhan>
                : bt && !bt.chon && <Nhan tone="ok">{CHU_DA_XONG}</Nhan>}
            </h1>
          } />
        {/* ml-auto: xuống dòng ở 375 thì nút vẫn bám phải — menu ⋯ (mở về bên trái) không tràn khỏi màn. */}
        <div className="ml-auto flex flex-wrap items-start gap-2">
          {/* GD-7 (③ R3.1, [XM-2]): "+ Task" (Case · Vi phạm / Nhắc nhở · Tình hình học tập) thay "+ Case" — em điền sẵn, không bước chọn em.
              RKC (mở Q-B1): em Lưu trữ vẫn có (nút thường — [XM-5]). 375: nút tròn nổi (K8). */}
          {homNay && <NutGhiTienDo key={cy?.id} studentId={data.id} lopNay={lopLt} kn={chon === OVERALL ? null : chon} ct={cy?.programmeCode ?? null} homNay={homNay} />}
          {nutTask('dau')}
          {/* ⋮ = MENU THẢ; mỗi mục mở THẲNG panel của việc đó (Q10). Không có quyền nào → MenuDong không vẽ gì. OV-10b: AU-GON P1-14: mọi vai một dáng "+ Task" + "⋯" (TVV / CX / Admin trước đây hàng nút rời), giữ đủ mục. */}
          {(() => {
            const muc = mucQuanLyHocVien({
              canEdit: data.viewer.canEdit, suaThongTin: !!data.viewer.coTheSuaThongTin, suaThem: !!data.viewer.coTheSuaThem, nhapThiThat: !!data.viewer.coTheNhapThiThat, lopHoc: data.lopHoc ?? null, cycle: cy, status: data.status, coTheXoa: !!data.viewer.coTheXoa,
              deXuatSua: !!data.viewer.coTheDeXuatSua, buocTiep: !!bt?.chon && bt.coTheChon,
            });
            /* #9 (G4-10): "Bước tiếp…" mở thẳng panel Bước tiếp đã chọn (xem / đổi / Hoàn tác) — cùng `?buoc-tiep=` của việc Chọn bước tiếp. */
            const mo = (k: typeof muc[number]['key']) => (k === 'lo-trinh' ? setPlanOpen(true) : k === 'buoc-tiep' ? moBuocTiep(bt!.cycleId) : setViecQuanLy(k));
            /* P7 (k6): hồ sơ lưu trữ — "Quay lại học" là nút chính đầu hồ sơ, không nằm trong ⋯. */
            const nutQuayLai = data.lopHoc?.chiXem && muc.some((m) => m.key === 'quay-lai')
              ? <button type="button" className={`${NUT_DAU_HO_SO} btn-primary`} onClick={() => mo('quay-lai')}>{t('Quay lại học')}</button> : null;
            /* N254 (PTA 16/12): Học tiếp đã áp — KQ vào lịch sử, "Kết quả thi thật" mở panel Bước tiếp → MỘT mục "Bước tiếp…" (tên khớp panel). */
            const hocTiepDaAp = bt?.chon === 'hoc_tiep' && !bt.hen;
            const muc1 = hocTiepDaAp ? (muc.some((m) => m.key === 'buoc-tiep') ? muc.filter((m) => m.key !== 'outcome')
              : muc.map((m) => (m.key === 'outcome' ? { ...m, nhan: NHAN_VIEC_QUAN_LY['buoc-tiep'] } : m))) : muc;
            const conLai = nutQuayLai ? muc1.filter((m) => m.key !== 'quay-lai') : muc1;
            const ht: LoaiHoanTac | null = data.lopHoc?.quyen?.hoanTac ?? null;
            /* N224 ⑦: em Lưu trữ → nút thường cạnh "Quay lại học"; em đang học → mục cuối nhóm việc trạng thái trong ⋯. */
            const nutHoanTac = ht && data.lopHoc?.chiXem
              ? <button type="button" className={NUT_DAU_HO_SO} disabled={dangHoanTac} onClick={() => void hoanTacNgay()}>{dangHoanTac ? t('Đang lưu…') : NHAN_HOAN_TAC[ht]}</button> : null;
            const mucMenu: MucMenu[] = conLai.map((m) => ({
              key: m.key, nhan: m.nhan, nguyHiem: m.nguyHiem, keTruoc: m.keTruoc, goi: m.phu, onChon: () => mo(m.key),
            }));
            if (ht && !nutHoanTac) {
              const i = mucMenu.findIndex((m) => m.key === 'tam-dung-ket-thuc');
              mucMenu.splice(i < 0 ? mucMenu.length : i + 1, 0, { key: 'hoan-tac', nhan: NHAN_HOAN_TAC[ht], onChon: () => void hoanTacNgay() });
            }
            return <>{nutHoanTac}{nutQuayLai}{mucMenu.length > 0 && (
              <MenuDong lopNut={NUT_BA_CHAM} muc={mucMenu} />
            )}</>;
          })()}
        </div>
      </div>
      {/* A3-21 (③ K9b): em Kết thúc học — ngày ở chip cạnh tên, không dải "đã lưu trữ" trùng ngày; "‹ Lưu trữ" / chip đã nói em ở lưu trữ. */}
      {data.lopHoc?.chiXem && !(data.status === 'finished' && data.finishedAt) && (
        <DaiChiXem>{data.status === 'inactive'
          ? t('Tạm dừng · ở Lưu trữ')
          : t('Học viên đã lưu trữ{ngay}', { ngay: data.archivedAt ? ` ${ngayNgan(data.archivedAt)}` : '' })}</DaiChiXem>
      )}
      {lopCu && <DaiChiXem>{(() => {
        const p = { lop: lopCu.lopMoi ?? '—', tu: lopCu.tu ? ngayNgan(lopCu.tu) : '—', den: ngayNgan(lopCu.den), gvcn: lopCu.gvcn ?? '' };
        if (!lopCu.den) return lopCu.gvcn ? t('Đã sang {lop} từ {tu} · GV lớp {lop}, GVCN {gvcn} làm việc', p) : t('Đã sang {lop} từ {tu} · GV lớp {lop} làm việc', p);
        return lopCu.gvcn ? t('Đã sang {lop} từ {tu} · bạn xem tới {den} · GV lớp {lop}, GVCN {gvcn} làm việc', p) : t('Đã sang {lop} từ {tu} · bạn xem tới {den} · GV lớp {lop} làm việc', p);
      })()}</DaiChiXem>}

      {/* PR-VAI-b (T65): dải vàng Tạm dừng — đọc TRƯỚC thẻ thông tin vì nó đổi nghĩa mọi con số bên dưới. */}
      <DaiTamDung tamDung={data.dauHoSo.thongTin.tamDung}
        /* N224 lệch 7 + ⑥: em Tạm dừng luôn ở Lưu trữ; mọi em một hộp Quay lại học (hai cách) — Tạm dừng sau thi: hộp chọn cách rồi panel Bước tiếp. */
        onQuayLai={data.status === 'inactive' && (tamDungSauThi || data.lopHoc?.quyen?.quayLai) ? () => setViecQuanLy('quay-lai') : undefined} />

      {/* PR-CT (mockup 20 — E): dải Sắp chuyển / Đã chuyển ngay dưới dòng thông tin đầu trang; nút theo vai do máy chủ quyết. */}
      <DaiHocVienChuyen dai={data.dai ?? null} homNay={homNay}
        onLam={(k) => {
          const d = data.dai;
          /* #8 (G4-08): huỷ thẳng tại dải + Hoàn tác — không mở lại panel, không hỏi lý do. */
          /* N273 c13: Hoàn tác lần "Chuyển ngay" tại dải Đã chuyển — HV về lớp cũ y như trước (cùng đường Hoàn tác của panel Chuyển lớp). */
          if (k === 'hoan-tac-chuyen') {
            api.post(`/students/${data.id}/hoan-tac-chuyen-ngay`, { dao: d.dao })
              .then(() => { invalidate('/classes'); invalidate('/hoc-vien-lop'); toast.push('ok', t('Đã hoàn tác — HV về lại {lop}', { lop: d.lopNguon.code })); reload(); })
              .catch((e: any) => toast.push('error', e?.message ?? t('Không lưu được — thử lại.')));
            return;
          }
          if (k === 'doi-ngay') { setViecQuanLy('chuyen-lop'); return; }
          if (k === 'huy-lenh') { import('./ChuyenLopPanel.tsx').then((x) => x.huyQuyetDinhNgay(toast, d.lenhId, data.id, reload)).catch((e: any) => toast.push('error', e?.message ?? t('Không lưu được — thử lại.'))); return; }
          /* BAN-GIAO-NHAN (chủ SP 05/11): đọc phiếu tại hồ sơ — trang lớp cũ 403 với GV lớp mới không dạy lớp cũ. */
          if (k === 'doc-ban-giao') { const n = new URLSearchParams(params); n.set('ban-giao', String(d.lenhId)); setParams(n, { replace: true }); return; }
          navigate(`/hoc-vien/lop/${d.lopNguon.id}?viec=ban-giao&lenh=${d.lenhId}${k === 'ban-giao-mon' && d.mon ? `&mon=${d.mon.ma}` : ''}`);
        }} />

      {/* PR-VAI-b (V1/K3-47): Quản lý duyệt ngay trong hồ sơ. */}
      {data.viewer.coTheDuyet && <DaiChoDuyet studentId={data.id} homNay={homNay} onDoi={reload} onThemPa={(caseId) => setOpenCase({ caseId, viec: 'them-pa' })} />}

      {/* P9a: dải vàng Xét lại lộ trình (QL quyết · GVCN lớp đang học xem) — panel một em tại trang. */}

      {/* N354 (mockup v57): hàng lộ trình liền khối thẻ thông tin chung — đổi tab là đổi cả trang. */}
      <div>
        {cy && dsLt.length > 0 && <HangLoTrinh ds={dsLt} dong={loTrinhs.data} caseMo={caseMo} chon={cy.id} nay={ltNay} chuNay={chuNay} panelId="hshv-vung" onChon={chonLt} />}
        <section className="card hs-dau" aria-label={t('Thông tin chung')}>
          {data.archivedAt && !laCu
            ? <div className="flex flex-wrap items-center gap-x-6 gap-y-1.5">
              <TomTatLuuTru coDuong={!!cy && !cy.ratio} studentId={data.id} target={cy?.target ?? null} kck={!!cy?.khongCamKet} ketThuc={data.status === 'finished' ? null : data.finishedAt ?? null} onDoi={sauDoiLt} />
              <span className="ml-auto text-sm">{nutLienHe}</span>
            </div>
            : <DongThongTin tt={tt} tvv={data.tvv?.ten ?? data.consultantName} mon={cy?.monHoc ?? null}
              ten={gLt?.suaLt ? <TenLoTrinh d={gLt} onDoi={sauDoiLt} /> : null}
              thoiGian={gLt?.thoiGian ?? (cy?.startedAt ? khoangTuan(cy.startedAt, cy.endedAt ?? null, homNay ?? cy.startedAt) : null)}
              cu={laCu ? { lop: gLt?.lop ?? null, lopId: lopLt, onVe: () => chonLt(null) } : null}
              coDuong={!!cy && !!homNay}
              yThuc={oYThuc} onYThuc={() => setTab('y-thuc')} phai={nutLienHe} />}
          <div className="hs-luoi">
            {cy && homNay && <DuongToiTarget cy={cy} attempts={data.attempts} rows={skillRows} homNay={homNay} cu={laCu} lichHien={tt?.thiDuKien} dotId={p.dot} onMoLuot={moLuot} onChonKn={chonKn}
              lichThi={data.viewer.coTheSuaThongTin ? { cycleId: cy.id, tenHv: data.fullName, onDaLuu: reload } : undefined}
              /* L6 / 2.3 (chủ SP 13/11): người không sửa thẳng Target (GV lớp) có "Đề xuất sửa" tại chỗ, không thành việc. */
              onDienTarget={laCu ? undefined : data.viewer.coTheSuaThongTin ? () => setViecQuanLy('info') : data.viewer.coTheDeXuatSua ? () => setViecQuanLy('de-xuat-sua') : undefined}
              chuDienTarget={data.viewer.coTheSuaThongTin ? t('Điền Target') : t('Đề xuất sửa')} />}
            <CanChuY viec={laCu ? null : data.dauHoSo?.viec} rows={skillRows} buocTiep={laCu && bt?.cycleId !== cy.id ? null : data.buocTiep} phiaTvv={phiaTvv} homNay={homNay} dangMo={viecMo?.it.key ?? null}
              thay={cy?.ratio && lopLt != null && (laCu || data.status === 'finished') ? <NhanXetCuoi key={lopLt} studentId={data.id} classId={lopLt} /> : null}
              onLam={lamViec} onMoCase={(id) => moCase(id)} onBuocTiep={cy ? () => moBuocTiep(bt?.cycleId ?? cy.id) : undefined} />
          </div>
        </section>
      </div>

      {/*
        BA TAB NGAY DƯỚI ĐẦU TRANG (D2, spec 2026-09-22): Học thuật (mặc định) · Ý thức & Phối hợp · Hành trình.
        Tab nhớ qua địa chỉ `?tab=` (A6) để Việc cần làm / hồ sơ lớp mở thẳng đúng tab — không nhớ bằng localStorage.
        Không có lộ trình thì chỉ tab Học thuật trống; tab Ý thức và Hành trình vẫn mở được (J8).
      */}
      <HangTab className="hs-tab max-sm:[&>[role=tab]]:!shrink max-sm:[&>[role=tab]]:flex-1 max-sm:[&>[role=tab]]:justify-center" panelId="hshv-vung" ariaLabel={t('Nội dung hồ sơ học viên')} value={tab} onChange={setTab}
        tabs={[
          { key: 'hoc-thuat', label: HO_SO_TAB_LABEL['hoc-thuat'] },
          /* GD-7 (③ K1 / K4, V22): bỏ chấm cảnh báo ở tab — việc Ý thức của người xem đã ở "Việc cần làm" (đỏ khi quá hạn). */
          { key: 'y-thuc', label: nhanTab('y-thuc'), ngan: xemYt ? t('Ý thức') : undefined },
          { key: 'hanh-trinh', label: t('Hành trình') },
        ]} />

      {/* DON-NHO-3 (TAB-A11Y): vùng tab cùng space-y-4 của trang → khoảng cách không đổi. */}
      <div id="hshv-vung" role="tabpanel" aria-label={nhanTab(tab)} className="space-y-4">
        {tab === 'hoc-thuat' && (!cy ? (
          <Empty title={t('Học viên chưa có lộ trình nào')} hint={t('Mở lộ trình để bắt đầu theo dõi Target và các mốc đánh giá.')} />
        ) : (
          <>
            {/*
              KHỐI CHÍNH CỦA HỒ SƠ (mục 4.2). Bấm một hàng thì nội dung mở ra NGAY DƯỚI hàng
              đó — biểu đồ của chính kỹ năng ấy, các Case đang mở, lịch sử đã kết thúc.

              Khối "Case và kết quả hỗ trợ" tách riêng ở dưới đã BỎ: nó kể lại đúng những Case
              mà bảng này vừa tóm tắt, nên cùng một Case hiện hai lần trên một trang, và bấm
              một hàng ở đây thì phải cuộn xuống chỗ khác mới thấy kết quả.
            */}
            {/* PR-LT2b (M-05): ô Mini Test ở đầu tab (lộ trình mới có bổ trợ miễn phí) · hộp Kết luận khoá (lớp thường đã có điểm Cuối khoá). */}
            {data.miniTest && <MiniTestO mt={data.miniTest} onGhi={(caseId, paId) => setOpenCase({ caseId, paId, viec: 'ghi-ket-qua' })} onMoCase={(caseId) => setOpenCase({ caseId })} />}
            {data.cuoiKhoa && (data.cuoiKhoa.scored > 0 || data.cuoiKhoa.lenFt) && (
              <KetLuanKhoa studentId={data.id} studentName={data.fullName} lop={data.cuoiKhoa.lop ?? data.currentClass?.code ?? null} classId={data.currentClass?.id ?? null} ct={data.cuoiKhoa.ct ?? cy.programmeCode ?? null}
                cuoiKhoa={data.cuoiKhoa} coTheKetLuan={!!data.viewer?.coTheKetLuan} onDoi={reload} />
            )}
            {/*
              HÀNH TRÌNH THEO KỸ NĂNG ĐANG CHỌN (UI-CHART-D, mockup M5): kỹ năng → chart D | Bảng (`HanhTrinhKn`); Overall (FT) → bảng Mock Test ĐẶT CHỖ CHART
              + hàng Thi thật cuối, nổi nhất (chủ SP 27/10). Tiến độ trên lớp vẫn dưới, thang riêng, không vào MT.
            */}
            <section id="hanh-trinh-kn" className="card overflow-hidden" aria-label={t('Điểm từng kỹ năng')}>
              {!skillRows || !homNay ? <div className="p-4"><Skeleton rows={6} /></div>
                : <DiemKyNang key={cy.id} studentId={data.id} ten={data.fullName} cy={cy as LoTrinhHs} attempts={data.attempts as LuotHs[]} rows={skillRows} lopQua={data.enrollments ?? []} loTrinhs={data.cycles ?? [cy]} chon={chon} onChon={chonKn}
                  homNay={homNay} dotId={p.dot} tamDung={data.dauHoSo?.thongTin?.khoangDung} ketThuc={data.status === 'finished' ? data.finishedAt ?? null : null}
                  onMoCase={(caseId, paId) => moCase(caseId, { paId })} ketQuaMt={(a) => <KetQuaMt a={a} />} ketQuaThi={(th) => <KetQuaThi th={th} />} />}
            </section>

            {/* CASE rồi TIẾN ĐỘ TRÊN LỚP của kỹ năng đang chọn (N373 phần 4, mockup v57 `ca` · `lop`): hai thẻ dưới khối điểm, việc trước. */}
            {!skillRows ? <div className="card p-4"><Skeleton rows={4} /></div>
              : <CotCaseHv rows={hangChon ? [hangChon] : skillRows} attempts={data.attempts} ratio={!!cy.ratio} tenKn={tenChon} mo={moCot} hocVien={data.fullName} lop={data.currentClass?.code}
                onReport={data.viewer.canReport ? baoCase : undefined} onMoNgan={(caseId) => setOpenCase({ caseId })}
                daThi={!!homNay && !cy.ratio && (thiThatCua(cy as LoTrinhD, homNay) as ThiThatD | null)?.loai === 'kq'}
                khongXem={!!(data.bangKyNang as { khongXemCase?: true } | undefined)?.khongXemCase}
                onChanged={reload} />}
            {homNay && <TienDoTrenLop key={cy.id} cuaLt={cuaLt} studentId={data.id} lopNay={lopLt} chon={chon} ct={cy.programmeCode ?? null} homNay={homNay} tenKn={tenChon} anKhiRong={!!data.archivedAt} />}

            {/*
              TÊN KHỐI GỌI ĐÚNG THEO CHƯƠNG TRÌNH (mục 7.11): lớp thường là "Kết quả Test" (cuối tab). FT: bảng Mock Test nay ở chỗ chart khi chọn Overall (UI-CHART-D).
            */}
            {cy.ratio && (
              <Card title={t('Kết quả Test')} bodyClass="p-0">
                {data.attempts.length === 0 ? (
                  <div className="p-4"><Empty title={t('Chưa có lượt đánh giá nào trong lộ trình này')} /></div>
                ) : <RatioAttempts attempts={data.attempts} dotId={p.dot} homNay={homNay} ct={cy.programmeCode ?? null} onOpen={(a) => navigate(attemptHref(a))} />}
                <GhiChuLoTrinh cy={cy} homNay={homNay} />
              </Card>
            )}
          </>
        ))}

        {tab === 'y-thuc' && (
          /* UI-Y-THUC-HV: các khối của tab tự là thẻ (mockup v7) — không bọc thêm một thẻ ngoài (thẻ lồng thẻ). */
          <PanelViec60.Provider value><MoViecBuoc.Provider value={moBuoc}>{xemYt ? <StudentYThucSection studentId={data.id} loTrinh={p.loTrinh} thuong={!!cy?.ratio} />
            : <PhoiHopHocVien studentId={data.id} thuong={!!cy?.ratio} />}</MoViecBuoc.Provider></PanelViec60.Provider>
        )}

        {/* HÀNH TRÌNH (N373 phần 5): bảng dựng từ hồ sơ đã nạp, mở tab không gọi máy chủ; "Lớp đã học" gập sẵn, mở ra mới gọi `/hanh-trinh`. */}
        {tab === 'hanh-trinh' && (
          <>
            {!cy ? <Empty title={t('HV chưa có lộ trình')} /> : !skillRows || !homNay ? <div className="card p-4"><Skeleton rows={6} /></div>
              : <BangHanhTrinh key={cy.id} hv={{ id: data.id, ten: data.fullName, lop: data.currentClass?.code }} tenLt={tenLt(cy as LoTrinhCua, gLt ?? undefined)} cy={cy as LoTrinhHs} attempts={data.attempts as LuotHs[]} rows={skillRows}
                lopQua={data.enrollments ?? []} loTrinhs={data.cycles ?? [cy]} homNay={homNay} ketThuc={data.status === 'finished' ? data.finishedAt ?? null : null} tamDung={data.dauHoSo?.thongTin?.khoangDung}
                yThuc={yThuc.data} xemYt={xemYt} khongXemCase={!!(data.bangKyNang as { khongXemCase?: true } | undefined)?.khongXemCase} dongLt={gLt} buocTiep={data.buocTiep}
                nhapDiem={nhapThi} onNhapDiem={() => setViecQuanLy('outcome')} onTongKet={cy.route || (gLt && !gLt.dangHoc) ? () => moTongKet(cy.id) : undefined} onBuocTiep={() => moBuocTiep(cy.id)}
                onMoCase={(caseId) => setOpenCase({ caseId })} onDoi={daLamViec} ketQuaMt={(a) => <KetQuaMt a={a} />} ketQuaThi={(th) => <KetQuaThi th={th} />} />}
            <LopDaHoc studentId={data.id} onChon={(c) => { const x = ((data.cycles ?? []) as LoTrinhHs[]).find((l) => (l.startedAt ?? '') <= (c.den ?? '9999') && (!l.endedAt || l.endedAt >= c.tu)); if (x) chonLt(x.id); }} />
          </>
        )}
      </div>

      {/* ============================================== hộp thoại */}
      {/* PR-DL: `?mo=lo-trinh` (bảng điểm theo lượt, em chưa có lịch MT) mở sẵn panel; đóng thì bỏ tham số. */}
      {(planOpen || p.mo === 'lo-trinh') && cy && (
        <StudentPlanPanel
          cycleId={cy.id}
          studentName={data.fullName}
          ratio={!!cy.ratio}
          onSuaThongTin={data.viewer.canEdit ? () => { dongPlan(); setViecQuanLy('info'); } : undefined}
          onClose={dongPlan}
          onDone={reload}
        />
      )}

      <QuickReport open={reportOpen} kyNangDau={kyNangDau} onClose={() => { setReportOpen(false); setKyNangDau(null); }}
        studentId={data.id} studentName={data.fullName} lop={data.currentClass?.code} cycleId={cy?.id ?? null}
        onDone={(cid) => { reload(); setOpenCase({ caseId: cid }); }}
        onMoCase={(cid, viec) => { reload(); setOpenCase({ caseId: cid, viec }); }} />

      {/* Ngăn Case (Q9) — không đổi tab; cuộn tới đúng PA khi mở kèm `paId`. Mở do `?case=` thì đóng cũng xoá URL. */}
      {ngan && (
        /* Case mở từ địa chỉ có thể thuộc lộ trình khác lộ trình đang xem: khi đó không có dòng "Ghi vào". */
        <LoTrinhCu.Provider value={((data.cases ?? []) as { id: number; cycleId: number | null }[]).find((x) => x.id === ngan.caseId)?.cycleId === cy?.id ? ltCu : null}>
          <NganCase caseId={ngan.caseId} paId={ngan.paId} viec={ngan.viec} hocVien={data.fullName} lop={data.currentClass?.code}
            onClose={dongNgan} onChanged={() => { daLuuCase.current = true; reload(); }} />
        </LoTrinhCu.Provider>
      )}

      {/* GD-7: panel việc của Công việc, tại hồ sơ — lưu xong tải lại hồ sơ + bảng kỹ năng (thanh việc, cột Case cùng nguồn).
          ĐB-1 (N101 + N115; chủ SP 02/12 "giữ như cũ ở trang học thuật, không thiên về công việc quá mức"): CHỈ việc mở từ "Việc cần làm" (và tab Ý thức, dưới)
          rộng 60 % như Công việc; Case mở từ tab Học thuật / Hành trình / `?case=`, Bàn giao, Bước tiếp, Lịch MT giữ bề rộng cũ. */}
      <PanelViec60.Provider value><MoViecBuoc.Provider value={moBuoc}><QuayLaiPanel.Provider value={truocHs && viecMo ? { nhan: tenBoEm(truocHs), khoa: truocHs.key, onClick: () => { setViecMo({ it: truocHs, ds: [] }); setTruocHs(null); } } : null}>{/* KC-3 (N126 ①): Tuyến trong panel cũng bấm được bước */}
      {/* v31 d2: đầu panel "i / n" như hồ sơ lớp — vị trí việc trong danh sách lúc mở. */}
      {viecMo && <DemViecPanel.Provider value={{ i: viecMo.ds.findIndex((x) => x.key === viecMo.it.key) + 1, n: viecMo.ds.length, nhan: t('Việc cần làm') }}>
        <PanelViec key={viecMo.it.key} it={viecMo.it} onDong={() => { setViecMo(null); setTruocHs(null); }} onDaLam={daLamViec}
          onTiep={keTiep ? () => lamViec(keTiep, viecMo.ds) : null} />
      </DemViecPanel.Provider>}
      </QuayLaiPanel.Provider></MoViecBuoc.Provider></PanelViec60.Provider>
      {!viecMo && !ngan && nutTask('noi')}

      {p.banGiao != null && <BanGiaoPanel docLenh={p.banGiao} onClose={() => xoaThamSo('ban-giao')} onDone={() => {}} />}
      {khung && cy && cy.id === cidKhung && skillRows && homNay && (
        <KhungThiThat key={cy.id} cy={cy as LoTrinhHs} mo={khung} hv={{ id: data.id, ten: data.fullName }} d={gLt ?? undefined} attempts={data.attempts as LuotHs[]} rows={skillRows}
          lopQua={data.enrollments ?? []} loTrinhs={data.cycles ?? [cy]} ketThuc={data.status === 'finished' ? data.finishedAt ?? null : null} tenLt={tenLt(cy as LoTrinhCua, gLt ?? undefined)}
          lop={lopTruocSau?.code ?? null} gvcn={tt?.gvcn ?? null} yThuc={xemYt ? bacYt ?? t('Tốt') : null} nhapDuoc={nhapThi}
          sau={ltSau ? tenLt(ltSau) : null} onSau={() => { dongKhung(); chonLt(ltSau!.id); }} onClose={() => dongKhung()} onDoi={daLamViec} onXong={() => dongKhung(cy.id)} />
      )}
      {!khung && p.tongKet != null && <NganTongKet cycleId={p.tongKet} onClose={() => xoaThamSo('tong-ket')} onDoi={reload} />}
      {!khung && p.buocTiep != null && (
        <PanelBuocTiep cycleId={p.buocTiep} hocVien={{ id: data.id, ten: data.fullName }} lop={lopTruocSau?.code ?? null}
          onDone={reload} onClose={() => xoaThamSo('buoc-tiep')} />
      )}

      <StudentManagePanel
        viec={khung ? null : viecQuanLy} onClose={() => { setViecQuanLy(null); if (p.viec === 'thi-that') xoaThamSo('viec'); }} lop={data.currentClass?.code}
        student={thongTinEmCua(data)} quyen={data.viewer} lopHoc={data.lopHoc ?? null}
        cycle={cy} onDone={reload} soViPhamMo={data.dauHoSo?.soViPhamMo}
        onDeXuatSua={data.viewer.coTheDeXuatSua ? () => setViecQuanLy('de-xuat-sua') : undefined} onDoiViec={setViecQuanLy}
      />
    </div></LoTrinhCu.Provider></BinhLuanChiDoc.Provider>
  );
}

// ==================================================================== khối nhỏ

/**
 * Chip lịch sử + nhãn nhỏ cạnh tên lượt (đã huỷ · huỷ phần · dời …) — tối đa hai, còn lại "+n" có tooltip. Dùng chung bảng Mock
 * Test và bảng lớp thường (PR-U12), cả bảng máy tính lẫn thẻ điện thoại.
 */
function NhanDot({ a, ct = null }: {
  a: { lichSu?: boolean; status?: string; huyPhan?: boolean; doiKyNang?: string[] };
  /** Mã chương trình lớp thường — tên môn trong nhãn "dời" (FOU G+V …); bỏ trống = kỹ năng IELTS. */
  ct?: string | null;
}) {
  const nhan = [
    ...(a.status === 'cancelled' ? [{ chu: t('đã huỷ'), title: t('Lượt này đã huỷ.') }] : []),
    /* HSL-GON (chủ SP 05/11): "huỷ phần" / "dời S" là ghi chú lịch — chỉ ở màn Test (hồ sơ MT, Lịch Test); hồ sơ HV giữ "đã huỷ" (trạng thái cả lượt). */
  ];
  const toiDa = a.lichSu ? 1 : 2;
  return (
    <>
      {nhan.slice(0, toiDa).map((x) => (
        <span key={x.chu} title={x.title}
          className="ml-1 inline-flex items-center whitespace-nowrap rounded border border-muted-line px-[5px] align-middle text-[12px] leading-4 text-muted">
          {x.chu}
        </span>
      ))}
      {nhan.length > toiDa && (
        <span className="ml-1 text-[12px] text-muted" title={nhan.slice(toiDa).map((x) => x.title).join(' ')}>
          +{nhan.length - toiDa}
        </span>
      )}
    </>
  );
}

/**
 * KHỐI MOCK TEST KHI CHỌN OVERALL (UI-CHART-D, chủ SP 27/10): bảng Mock Test như web đang có, đặt chỗ chart, + hàng Thi thật cuối, nổi nhất
 * (kết quả cuối của lộ trình, so Target). Ghi chú Target đã đổi / kết luận / đầu vào giữ dưới bảng.
 */
function KhoiMockTest({ cy, ten, attempts: tatCa, dotId, homNay, ketThuc, onOpen }: { cy: any; ten: string; attempts: any[]; dotId?: number; homNay: string | null; ketThuc: string | null; onOpen: (a: any) => void }) {
  const th = homNay ? thiThatCua(cy as LoTrinhD, homNay) : null;
  /* A3-21 (③ K9a / K9b): em đã thi thật / đã kết thúc học — lượt chưa có điểm từ ngày thi / ngày kết thúc trở đi không còn là Test sắp tới → không hiện (lọc dữ liệu đã nạp). */
  const moc = cy.thiThat?.ngay ?? ketThuc;
  const attempts = moc ? tatCa.filter((a) => a.scored || !a.weekStart || a.weekStart < moc) : tatCa;
  return (
    <>
      {attempts.length === 0 && !th && !cy.baseline?.dauVao ? <div className="p-4"><Empty title={t('Chưa có lượt đánh giá nào trong lộ trình này')} /></div> : <>
        {/* Tăng dần như mockup M5: đọc cùng chiều chart, Thi thật là hàng cuối (kết quả cuối của lộ trình). */}
        <IeltsAttempts attempts={[...attempts].sort((x, y) => (x.weekStart ?? '9999').localeCompare(y.weekStart ?? '9999') || x.attemptNo - y.attemptNo)} dotId={dotId} homNay={homNay} onOpen={onOpen} thi={th} truoc={homNay ? thiThatTruocCua(cy as LoTrinhD, homNay) : []} cycleId={cy.id} ten={ten} nhanLt={cy.nhanLt ?? null} dauVao={cy.baseline?.dauVao ?? null} dauVaoId={cy.baseline?.attemptId ?? null} />
      </>}
      <GhiChuLoTrinh cy={cy} homNay={homNay} />
    </>
  );
}

/** Dưới bảng Mock Test / Kết quả Test: Target đã đổi · kết luận lộ trình · chưa ghi điểm đầu vào (giữ nguyên chữ cũ). */
function GhiChuLoTrinh({ cy, homNay }: { cy: any; homNay: string | null }) {
  return (
    <div className="p-3">
      {cy.targetRevisions.length > 0 && (
        <p className="text-xs text-slate-500 mt-2 mb-0">
          {t('Target đã đổi {n} lần — lần gần nhất {tuan}:', { n: cy.targetRevisions.length, tuan: tuanLich(cy.targetRevisions[0].effectiveFrom, homNay) })}
          {' '}<TargetText band={cy.targetRevisions[0].oldTarget} kck={cy.targetRevisions[0].oldKck} kyThi={cy.kyThi} /> → <TargetText band={cy.targetRevisions[0].newTarget} kck={cy.targetRevisions[0].newKck} kyThi={cy.kyThi} />
          {cy.targetRevisions[0].reason && ` (${cy.targetRevisions[0].reason})`}.
          {' '}{t('Các lượt đã chốt vẫn giữ kỳ vọng tính theo Target lúc đó.')}
        </p>
      )}
      {cy.outcome && (
        <p className="text-sm text-slate-200 mt-2 mb-0">
          {t('Kết luận lộ trình:')} <strong>{dich(cy.outcome.label)}</strong>
          {cy.outcome.score !== null && ` · ${fmtBand(cy.outcome.score)}`}
          {cy.outcome.note && <span className="text-slate-400"> — {cy.outcome.note}</span>}
        </p>
      )}
      {!cy.baseline && !cy.ratio && (
        <p className="text-xs text-slate-500 mt-2 mb-0">{t('Chưa ghi điểm đầu vào.')}</p>
      )}
    </div>
  );
}

/**
 * Ô Kết quả một lượt ở bảng Mock Test hồ sơ (U02, UA-Q4 — bỏ nhãn "Đủ điểm"): đủ điểm + đạt → "✓ Đạt kỳ vọng"; đủ điểm + SOS → chip SOS kèm kỹ năng dưới
 * kỳ vọng ("SOS 3 · L, W, S"); còn lại (thiếu điểm, KCK…) giữ `KetQuaDot`.
 */
function KetQuaMt({ a, gon = false }: { a: any; /** 375: "✓ Đạt", chip SOS không kèm kỹ năng. */ gon?: boolean }) {
  const du = a.scored >= a.required && a.evaluable && !a.kckDuoi;
  if (du && a.sosLevel === 0) return gon ? <span className="inline-flex items-center whitespace-nowrap rounded border border-doing-line px-2 py-0.5 text-xs font-semibold text-kq-bang">✓ {t('Đạt')}</span>
    : <KetQuaDot phan="overall" coDiem={a.scored} yeuCau={a.required} dat sos={0} chot={a.chot} />;
  const sos = a.sosLevel > 0 && !a.kckDuoi && (du || a.chot);   // N314 (PTA 21/12): đã chốt thiếu kỹ năng huỷ cũng "SOS 1 · S" như hồ sơ lớp
  if (sos && gon) return <ChipSos muc={a.sosLevel} dot={`MT${a.attemptNo}`} hienKyNang={false} />;
  if (sos && a.expectation != null) {
    const duoi = (['listening', 'reading', 'writing', 'speaking'] as const).filter((k) => a.bands?.[k] != null && a.bands[k] < a.expectation).map((k) => CHU_KY_NANG[k === 'writing' ? 'writing1' : k].slice(0, 1));
    return <ChipSos muc={a.sosLevel} kyNang={duoi} dot={`MT${a.attemptNo}`} />;
  }
  const soHuy = Object.keys(a.huyKn ?? {}).length;   // N314: rê thấy số kỹ năng bị huỷ
  const kq = <KetQuaDot coDiem={a.scored} yeuCau={a.required} dat={a.evaluable ? a.sosLevel === 0 : null} sos={a.sosLevel ?? null} chot={a.chot} kckDuoi={a.kckDuoi} />;
  return soHuy && a.status !== 'cancelled' ? <span title={t('{n} kỹ năng bị huỷ', { n: soHuy })}>{kq}</span> : kq;
}

/** Kết quả của hàng Thi thật: Đạt Target / Chưa đạt Target · −0.5 (OVR so Target lúc nhập) · đã thi chờ KQ · chưa thi · không thi. */
function KetQuaThi({ th }: { th: ThiThatD | 'khong' }) {
  if (th === 'khong') return <span className="text-slate-300">{t('Không thi')}</span>;
  if (th.loai === 'cho') return <NhanLich loai="da-thi">{chuSauThi({ giaiDoan: 'da_thi_cho_kq' })}</NhanLich>;
  if (th.loai === 'du-kien') return <span className="text-slate-400">{t('chưa thi')}</span>;
  const { ovr } = th.diem, tg = th.target;
  if (ovr == null || tg == null) return null;
  return ovr >= tg ? <span className="font-bold text-kq-bang">✓ {t('Đạt Target')}</span>
    : <span className="font-bold text-kq-duoi">✗ {t('Chưa đạt Target')} · −{fmtBand(tg - ovr)}</span>;
}

/** Chữ cái kỹ năng ở dòng Điểm của thẻ điện thoại (cùng chữ với đầu cột bảng). */
const CHU_KY_NANG = { listening: 'L', reading: 'R', writing1: 'W1', writing2: 'W2', speaking: 'S' } as const;
/** UI-CHART-D (mockup M5): bảng Mock Test tách W1 | W2 cho khớp ô điểm đầu trang (điểm từng ô `diemKn`); thi thật W một số. */
const KN_MOCK = ['listening', 'reading', 'writing1', 'writing2', 'speaking'] as const;

/**
 * BẢNG MOCK TEST của hồ sơ HV (F8, K4-33). Nằm ở: Học viên & Lớp › hồ sơ học viên › tab Học thuật › khối "Mock Test".
 *
 * MỘT cột Kết quả (`KetQuaDot` — nói tiến độ lẫn kết luận một lần, không "Đã lên lịch" + "Chờ n kỹ năng" + "mới 2/4"). Số căn
 * phải. Ô MT{n} là liên kết (Tab vào được); cả hàng vẫn bấm được. Nhãn nhỏ cạnh MT: lịch sử · đã huỷ · huỷ phần · dời S —
 * tối đa hai, còn lại "+n" có tooltip.
 */
function IeltsAttempts({ attempts, dotId, homNay, onOpen, thi = null, truoc = [], cycleId, ten, nhanLt = null, dauVao = null, dauVaoId = null }: {
  attempts: any[]; dotId?: number; homNay: string | null; onOpen: (a: any) => void; cycleId: number; ten: string;
  /** N198: "LT1" / "RF 2" của lộ trình FT — link lượt đọc "LT1 · MT2 ›" (chỗ rộng, phân biệt MT cùng số của hai lộ trình); lớp thường null. */
  nhanLt?: string | null;
  /** N153 ④: điểm đầu vào của lộ trình (máy chủ `dauVaoCua`, cùng danh sách lớp) — hàng đầu bảng, trước MT1. */
  dauVao?: { overall: number | null; listening: number | null; reading: number | null; writing: number | null; speaking: number | null; writing1: number | null; writing2: number | null; grammar: string | null } | null;
  /** N264: lượt làm đầu vào (`baseline_attempt_id`) — là MT0 của lộ trình này thì dòng MT0 LÀ dòng Đầu vào. */
  dauVaoId?: number | null;
  /** UI-CHART-D: hàng Thi thật cuối bảng (null = chưa có kế hoạch thi). */
  thi?: ThiThatD | 'khong' | null;
  /** N254: các lần thi thật trước Học tiếp (`thiThatTruocCua`) — mỗi lần một hàng Thi thật, đặt trước lượt MT đầu tiên sau ngày thi. */
  truoc?: { ngay: string | null; th: ThiThatD | 'khong' }[];
}) {
  /* #2699 (chủ SP 08/12): có KQ hoặc đã nhập dở vài kỹ năng (`cho`) → hiện từng ô đã có; ô chưa có "–". */
  const kqCua = (th: ThiThatD | 'khong' | null) => (th && th !== 'khong' && (th.loai === 'kq' || Object.values(th.diem).some((v) => v != null)) ? th : null);
  const diemThi = (kq: ThiThatD | null, k: 'l' | 'r' | 'w' | 's' | 'ovr') => (kq?.diem[k] != null ? <DiemKq diem={kq.diem[k]!} kyVong={kq.target} /> : '—');
  /* TL-GV (v20): điểm kỹ năng thi thật = ô hộp → hộp Tuần dạy (GV · số tuần · %). OVR có đủ L R W S cạnh → chữ thường. */
  const oThi = (kq: ThiThatD | null, k: 'l' | 'r' | 'w' | 's') => (kq?.diem[k] != null
    ? <OTuanDay kn={k} cycleId={cycleId} ten={ten} diem={kq.diem} target={kq.target} nhan={`${k.toUpperCase()} ${fmtBand(kq.diem[k])}`}>{diemThi(kq, k)}</OTuanDay> : diemThi(kq, k));
  const ngayThiCua = (th: ThiThatD | 'khong') => (th === 'khong' ? '—' : th.loai === 'du-kien' ? t('dự kiến {thang}', { thang: th.nhan }) : th.nhan);
  /* N254: hàng Thi thật trước Học tiếp đứng trước lượt MT đầu tiên có tuần sau ngày thi (như dòng Thi thật ở hồ sơ lớp). */
  const viTri = (h: { ngay: string | null }) => { const i = attempts.findIndex((a) => !!a.weekStart && !!h.ngay && a.weekStart > h.ngay); return i < 0 ? attempts.length : i; };
  const truocTai = (i: number) => truoc.filter((h) => viTri(h) === i);
  const dienThoai = useDienThoai();
  /* Hàng Đầu vào — N195 (thay N183): ô W theo `oWDauVao` (W1 · W2 › W gộp › Grammar ở chỗ W khi không có W). */
  const oW = oWDauVao(dauVao);
  /* N264 (chủ SP 16/12): MT0 làm đầu vào → một dòng "Đầu vào · MT0" (bấm mở lượt như cũ), Kỳ vọng / Kết quả trống, không vẽ dòng Đầu vào riêng. */
  const laDv = (a: any) => laMt0DauVao(a, dauVaoId);
  const hienDauVao = !!dauVao && !attempts.some(laDv);
  const nhanMt = (a: any) => (laDv(a) ? tenMt0DauVao() : `${nhanLt ? `${nhanLt} · ` : ''}MT${a.attemptNo}`);
  const kyVongCua = (a: any) => (laDv(a) ? null : a.expectation);
  const dongDauVao = dauVao ? [
    ...(['listening', 'reading'] as const).map((k) => (dauVao[k] != null ? `${CHU_KY_NANG[k]} ${fmtBand(dauVao[k])}` : '')),
    chuWDauVao(oW),
    dauVao.speaking != null ? `S ${fmtBand(dauVao.speaking)}` : '', dauVao.overall != null ? `OVR ${fmtBand(dauVao.overall)}` : '',
  ].filter(Boolean) : [];
  /* U02 dòng 14 (rỗng ≠ thiếu ≠ chưa tới): lượt chưa tới tuần, chưa điểm nào → một ô "Chưa tới tuần" thay sáu "—". */
  const chuaToi = (a: any) => !a.scored && !!a.weekStart && !!homNay && a.weekStart > homNay;
  /* G12: số điểm tô ✓ / ✗ theo kỳ vọng của lượt (như lưới lớp), không màu link. G5: điểm một kỹ năng mở hồ sơ Mock cuộn tới đúng kỹ năng (Tab vào được; hàng bảng vẫn bấm mở đợt). */
  const diemKyNang = (a: any, k: typeof KN_MOCK[number]) => {
    /* PTA 12/11: W1 · W2 qua `diemW12` như Tổng kết lộ trình — lượt cũ chỉ có W gộp → W ở cả hai ô. */
    const w = k === 'writing1' || k === 'writing2', kd = w ? 'writing' : k;
    const b = w ? diemW12((x) => (x === 'writing' ? a.bands?.writing : a.diemKn?.[x]))[k === 'writing1' ? 'w1' : 'w2'] : a.bands?.[k] ?? null;
    /* N120 (chủ SP 02/12): ô số = mở tại chỗ — bấm điểm một kỹ năng mở CÙNG hộp chấm (sửa nếu có quyền, không thì chỉ xem + Dịch nhận xét); "MTn ›" vẫn đổi trang. */
    return b != null
      ? <NutDiemMt attemptId={a.id} skill={k} nhan={`${laDv(a) ? tenMt0DauVao() : `MT${a.attemptNo}`} · ${w ? CHU_KY_NANG[k] : skillLabel(kd)} ${fmtBand(b)}`}><DiemKq diem={b} kyVong={kyVongCua(a)} /></NutDiemMt>
      : oTrong(a, k);
  };
  /* N314: ô không điểm — huỷ / vắng / "–"; cả lượt đã huỷ giữ cách vẽ cũ. */
  const oTrong = (a: any, k: string) => (a.status === 'cancelled' ? fmtBand(null) : <OKhongDiem huyKn={a.huyKn} vangKn={a.vangKn} k={k} />);
  /*
   * ĐIỆN THOẠI (PR-UXD Q9): mỗi lượt MỘT thẻ — đầu thẻ `MT2 · W3 SEP` + Kết quả bên phải (tầng 1), rồi Điểm L R W S · Overall · Kỳ vọng ·
   * Lớp (tầng 3, cuối). Cùng trường `a.*` và cùng link `attemptHref` / `duongDotTest` với bảng — đổi bảng thì đổi thẻ.
   */
  /*
   * GD-7 (③ K8a `.mt-dong`): điện thoại mỗi lượt hai dòng — "MTn › · tuần" + Kết quả bên phải; dòng điểm từng kỹ năng đã có ("R ✓6.5 W1 ✓6.0 …") rồi
   * OVR (chưa có OVR → "kỳ vọng 6.0"). Lượt chưa tới tuần: chỉ "kỳ vọng" bên phải, không dòng điểm. Cùng ô điểm / link với bảng 1440.
   */
  const theThi = (th: ThiThatD | 'khong', khoa: string) => {
    const kq = kqCua(th);
    return (
      <TheDong key={khoa} className="hang-thi-that" dau={(
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0"><b>{t('Thi thật')}</b><div className="text-xs text-slate-400">{ngayThiCua(th)}</div></div>
          <div className="shrink-0 text-right"><KetQuaThi th={th} /></div>
        </div>
      )}
      dong={kq ? [
        { nhan: t('Điểm'), noiDung: <span className="inline-flex flex-wrap items-center gap-x-2.5 gap-y-1">{(['l', 'r', 'w', 's'] as const).map((k) => <span key={k} className="inline-flex items-center gap-1 whitespace-nowrap"><span className="text-[13px] text-slate-500">{k.toUpperCase()}</span>{oThi(kq, k)}</span>)}</span> },
        { nhan: 'Overall', noiDung: diemThi(kq, 'ovr') },
        { nhan: 'Target', noiDung: fmtBand(kq.target) },
      ] : []} />
    );
  };
  if (dienThoai) {
    const coDiem = (a: any, k: typeof KN_MOCK[number]) => (k === 'writing1' || k === 'writing2' ? a.bands?.writing != null || a.diemKn?.[k === 'writing1' ? 'w1' : 'w2'] != null : a.bands?.[k] != null)
      || (a.status !== 'cancelled' && (maHuyKn(a.huyKn, k) !== undefined || dangVangKn(a.vangKn, k)));   // N314
    return (
      <div>
        {hienDauVao && (
          <TheDong dau={<b>{t('Đầu vào')}</b>} dong={[{ nhan: t('Điểm'), noiDung: <span className="tabular-nums">{dongDauVao.join(' · ') || '—'}</span> }]} />
        )}
        {attempts.map((a, i) => (<Fragment key={a.id}>{truocTai(i).map((h, j) => theThi(h.th, `tt${i}-${j}`))}
          <div id={`dot-${a.id}`} className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2.5 border-t px-3 py-1.5 text-[14px] first:border-t-0 ${a.id === dotId ? 'bg-[color:var(--accent-soft)]' : ''}`}
            style={{ borderColor: 'var(--line)' }}>
            <span className="flex min-w-0 items-center gap-2 whitespace-nowrap"><Link to={attemptHref(a)} className="link inline-flex min-h-[44px] items-center font-semibold tabular-nums">{nhanMt(a)} ›</Link><NhanDot a={a} />
              <span className="text-[13px] font-medium tabular-nums text-slate-400">{a.weekStart ? tuanLich(a.weekStart, homNay) : t('Chưa có tuần')}</span></span>
            <span className="justify-self-end">{laDv(a) ? null : chuaToi(a)
              ? <span className="text-[13px] tabular-nums text-faint">{t('kỳ vọng {kv}', { kv: fmtBand(a.expectation) })}</span>
              : <KetQuaMt a={a} gon />}</span>
            {!chuaToi(a) && (
              <span className="col-span-2 flex flex-wrap items-center gap-x-3 gap-y-1 pb-1.5 text-[13px] tabular-nums text-slate-400">
                {KN_MOCK.filter((k) => coDiem(a, k)).map((k) => <span key={k} className="whitespace-nowrap">{CHU_KY_NANG[k]} {diemKyNang(a, k)}</span>)}
                {a.overall != null
                  ? <span className="whitespace-nowrap">OVR <DiemKq diem={a.overall} kyVong={kyVongCua(a)} /></span>
                  : laDv(a) ? null : <span className="whitespace-nowrap">{t('kỳ vọng {kv}', { kv: fmtBand(a.expectation) })}</span>}
              </span>
            )}
          </div></Fragment>
        ))}
        {truocTai(attempts.length).map((h, j) => theThi(h.th, `tt${j}`))}
        {thi && theThi(thi, 'thi')}
      </div>
    );
  }
  const so = 'td text-center tabular-nums';
  /* Cột toàn MỘT lớp là thừa (đã nói ở đầu hồ sơ) — chỉ hiện khi em đã đổi lớp giữa các lượt. */
  const coCotLop = new Set(attempts.map((a: any) => a.classCode ?? '—')).size > 1;
  const hangThi = (th: ThiThatD | 'khong', khoa: string) => {
    const kq = kqCua(th);
    return (
      <tr key={khoa} className="hang-thi-that">
        <td className="td whitespace-nowrap">{t('Thi thật')}{!coCotLop && <span className="text-slate-400"> · IELTS</span>}</td>
        {coCotLop && <td className="td">IELTS</td>}
        <td className="td whitespace-nowrap">{ngayThiCua(th)}</td>
        {kq ? (['l', 'r', 'w', 's', 'ovr'] as const).map((k) => <td key={k} colSpan={k === 'w' ? 2 : undefined} className={so}>{k === 'ovr' ? diemThi(kq, k) : k === 'w' ? <span className="flex justify-center">{oThi(kq, k)}</span> : oThi(kq, k)}</td>)
          /* #2699 (chủ SP 08/12): chưa có KQ → từng ô L · R · W · S · OVR "–" như lượt MT chưa điểm, không một ô gộp trống. */
          : (['l', 'r', 'w', 's', 'ovr'] as const).map((k) => <td key={k} colSpan={k === 'w' ? 2 : undefined} className={so}>{fmtBand(null)}</td>)}
        <td className={so}>{th !== 'khong' && th.target != null ? `Target ${fmtBand(th.target)}` : '—'}</td>
        <td className="td td-phai"><KetQuaThi th={th} /></td>
      </tr>
    );
  };
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm min-w-[640px]">
        <thead>
          <tr>
            <Th hint={t('Số thứ tự lượt Mock Test trong lộ trình này.')}>MT</Th>
            {coCotLop && <Th hint={t('Lớp HV học VÀO LÚC làm bài này — chuyển lớp không viết lại lịch sử.')}>{t('Lớp lúc đánh giá')}</Th>}
            <Th hint={t('Tuần kế hoạch của lượt này. Một lượt chỉ thuộc đúng một tuần — không có ngày thi cụ thể.')}>{t('Tuần')}</Th>
            <Th align="center" hint="Band Listening">L</Th><Th align="center" hint="Band Reading">R</Th>
            <Th align="center" hint="Band Writing Task 1">W1</Th><Th align="center" hint="Band Writing Task 2">W2</Th><Th align="center" hint="Band Speaking">S</Th>
            <Th align="center" hint={t('Band tổng của lượt, tính theo quy tắc IELTS. Thiếu một kỹ năng thì chưa có Overall.')}>OVR</Th>
            <Th align="center" hint={t('Mức mong đợi của chính đợt Test đó, tính theo Target tại thời điểm ấy. Đổi Target không chấm lại quá khứ.')}>{t('Kỳ vọng')}</Th>
            <Th align="right" className="th-phai" hint={t('Tiến độ chấm và kết luận của đợt: số kỹ năng dưới kỳ vọng — chính là mức SOS. Thiếu điểm thì chưa kết luận.')}>{t('Kết quả')}</Th>
          </tr>
        </thead>
        <tbody>
          {hienDauVao && (
            <tr>
              <td className="td whitespace-nowrap font-semibold text-slate-100" colSpan={coCotLop ? 3 : 2}>{t('Đầu vào')}</td>
              <td className={so}>{fmtBand(dauVao.listening)}</td><td className={so}>{fmtBand(dauVao.reading)}</td>
              {oW.kieu === 'w12' ? <><td className={so}>{fmtBand(oW.w1)}</td><td className={so}>{fmtBand(oW.w2)}</td></>
                : <td className={so} colSpan={2}>{chuWDauVao(oW) || fmtBand(null)}</td>}
              <td className={so}>{fmtBand(dauVao.speaking)}</td>
              <td className={`${so} text-slate-100`}>{fmtBand(dauVao.overall)}</td>
              <td className={so} />
              <td className="td td-phai" />
            </tr>
          )}
          {attempts.map((a, i) => {
            return (<Fragment key={a.id}>{truocTai(i).map((h, j) => hangThi(h.th, `tt${i}-${j}`))}
              <tr id={`dot-${a.id}`} className="bam cursor-pointer" onClick={() => onOpen(a)}
                style={a.id === dotId ? { background: 'var(--accent-soft)' } : undefined}>
                <td className="td whitespace-nowrap">
                  <Link to={attemptHref(a)} className="link tabular-nums" onClick={(e) => e.stopPropagation()}>{nhanMt(a)} ›</Link>
                  <NhanDot a={a} />
                </td>
                {coCotLop && <td className="td text-slate-300">{a.classCode ?? '—'}</td>}
                <td className="td whitespace-nowrap">
                  {a.weekStart ? tuanLich(a.weekStart, homNay) : <Info pending>{t('Chưa có tuần')}</Info>}
                </td>
                {/* HSL-GON (chủ SP 05/11): lượt chưa tới tuần → ô điểm "–" như mọi ô chưa điểm (cột Tuần đã nói), không ô gộp "Chưa tới tuần". */}
                {chuaToi(a) ? [...KN_MOCK, 'ovr'].map((k) => <td key={k} className={so}>{k !== 'ovr' && maHuyKn(a.huyKn, k) !== undefined ? oTrong(a, k) : fmtBand(null)}</td>) : <>
                  {KN_MOCK.map((k) => (
                    <td key={k} className={so}>{diemKyNang(a, k)}</td>
                  ))}
                  <td className={`${so} text-slate-100`}>{a.overall != null ? <DiemKq diem={a.overall} kyVong={kyVongCua(a)} /> : fmtBand(a.overall)}</td>
                </>}
                <td className={so}>{laDv(a) ? null : fmtBand(a.expectation)}</td>
                <td className="td td-phai">
                  {chuaToi(a) || laDv(a) ? null : <KetQuaMt a={a} />}
                  {a.scopeNote && <div className="text-xs text-slate-500">{dich(a.scopeNote)}</div>}
                </td>
              </tr></Fragment>
            );
          })}
          {truocTai(attempts.length).map((h, j) => hangThi(h.th, `tt${j}`))}
          {thi && hangThi(thi, 'thi')}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Lớp thường chấm theo ĐIỂM ĐẠT / TỔNG ĐIỂM — không có band, không có Overall, không có
 * kỳ vọng IELTS. Bấm một dòng ở đây mở đúng bảng điểm lớp thường, không phải màn Mock Test.
 *
 * PR-U12: đọc như bảng Mock Test (K4-33) — ô Bài là liên kết (Tab vào được) kèm `NhanDot`; cả hàng vẫn bấm được; MỘT ô Kết quả
 * nói một lần (`KetQuaThuongO`). Không có chữ SOS (Rulebook §20.6).
 */
function RatioAttempts({ attempts, dotId, homNay, onOpen, ct = null }: {
  attempts: any[]; dotId?: number; homNay: string | null; onOpen: (a: any) => void;
  /** Mã chương trình lộ trình — tên môn FOU G+V/P, Pre FOU Tổng hợp (MH2). */
  ct?: string | null;
}) {
  const dienThoai = useDienThoai();
  /* Chip điểm từng phần — dùng chung bảng và thẻ điện thoại. */
  const chipMon = (a: any) => (
    <span className="flex flex-wrap gap-1">
      {(a.skills ?? []).map((s: any) => (
        <Outcome key={s.skill} tone={s.outcome === 'missing' ? 'muted' : s.outcome === 'pass' ? 'dat' : 'danger'}
          title={dich(s.label)}>
          {tenMonNgan(ct, s.skill)} {s.score !== null ? `${s.score}/${s.total}` : '—'}
        </Outcome>
      ))}
    </span>
  );
  /* Ô Bài — liên kết tới bảng điểm đợt + nhãn; dùng chung bảng và thẻ điện thoại. */
  const oBai = (a: any, className: string) => (
    <>
      <Link to={attemptHref(a)} className={className} onClick={(e) => e.stopPropagation()}>{tenBaiThuong(attempts, a)}</Link>
      <NhanDot a={a} ct={ct} />
    </>
  );
  /* ĐIỆN THOẠI (PR-UXD Q9): mỗi lượt MỘT thẻ — `Giữa khoá · W3 SEP` + Kết quả bên phải, rồi Điểm từng phần · Lớp. */
  if (dienThoai) {
    return (
      <div>
        {attempts.map((a) => (
          <TheDong key={a.id} id={`dot-${a.id}`} className={a.id === dotId ? 'bg-[color:var(--accent-soft)]' : ''}
            dau={(
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 text-sm">
                  {oBai(a, 'link font-semibold')}
                  <div className="text-xs text-slate-500">{a.weekStart ? tuanLich(a.weekStart, homNay) : <Info pending>{t('Chưa có tuần')}</Info>}</div>
                </div>
                <div className="shrink-0 text-right">
                  <KetQuaThuongO a={a} ct={ct} />
                </div>
              </div>
            )}
            dong={[
              { nhan: t('Điểm từng phần'), noiDung: chipMon(a) },
              { nhan: t('Lớp'), noiDung: a.classCode ?? '—' },
            ]} />
        ))}
      </div>
    );
  }
  const coCotLop = new Set(attempts.map((a: any) => a.classCode ?? '—')).size > 1;   // như bảng Mock Test: cột toàn một lớp là thừa
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm min-w-[640px]">
        <thead>
          <tr>
            <Th hint={t('Progress Test hay Final Test của khoá học. Bấm để mở bảng điểm đợt.')}>{t('Bài')}</Th>
            {coCotLop && <Th hint={t('Lớp HV học VÀO LÚC làm bài này — chuyển lớp không viết lại lịch sử.')}>{t('Lớp')}</Th>}
            <Th hint={t('Tuần kế hoạch của lượt này. Một lượt chỉ thuộc đúng một tuần — không có ngày thi cụ thể.')}>{t('Tuần')}</Th>
            <Th hint={t('Số câu đúng / tổng số câu từng môn. Đạt khi từ 70% trở lên.')}>{t('Điểm từng phần')}</Th>
            <Th hint={t('Progress Test: số môn đạt trên tổng, kèm môn không đạt. Final Test: % tổng. Môn chưa có điểm không tính là chưa đạt.')}>{t('Kết quả')}</Th>
          </tr>
        </thead>
        <tbody>
          {attempts.map((a) => (
            <tr key={a.id} id={`dot-${a.id}`} className="bam cursor-pointer" onClick={() => onOpen(a)}
              style={a.id === dotId ? { background: 'var(--accent-soft)' } : undefined}>
              <td className="td whitespace-nowrap">{oBai(a, 'link')}</td>
              {coCotLop && <td className="td text-slate-300">{a.classCode ?? '—'}</td>}
              <td className="td whitespace-nowrap">
                {a.weekStart ? tuanLich(a.weekStart, homNay) : <Info pending>{t('Chưa có tuần')}</Info>}
              </td>
              <td className="td">{chipMon(a)}</td>
              <td className="td">
                <KetQuaThuongO a={a} ct={ct} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * PR-LT2a: kết quả một lượt lớp thường — `2/4 môn đạt · SOS 2` + `Không đạt: L R` (Progress Test; OV-12c: nhãn SOS theo số môn trượt), `64%` (Cuối khoá).
 * PR-U12: nói MỘT lần — chưa đủ môn thì `Chờ n môn` (như `KetQuaDot` "Chờ n kỹ năng"), không kèm "mới x/y môn" hay "(đã chấm)";
 * lượt đã huỷ mà chưa đủ môn không còn chờ gì → `—` (nhãn `đã huỷ` cạnh tên bài đã nói lý do). Pre FOU (không chia môn) giữ `%`.
 */
function KetQuaThuongO({ a, ct }: { a: any; ct: string | null }) {
  const khongChiaMon = !!ct && CHUONG_TRINH_KHONG_CHIA_MON.includes(ct);
  const kq = nhanKetQuaThuong({
    kind: a.kind === 'final' ? 'final' : 'progress', ct, scored: a.scored, required: a.required,
    failedSkills: (a.skills ?? []).filter((s: any) => s.outcome === 'fail').map((s: any) => s.skill as string),
    tyLeTong: a.tyLeTong ?? null, khongChiaMon, nguong: a.passThreshold,
  });
  /* Lượt đã xong (`done`) mà thiếu môn = môn bị huỷ phần, không còn chờ → nói kết quả các môn đã chấm. */
  if (!khongChiaMon ? a.scored < a.required && a.status !== 'done' : a.sosLevel === null && a.scored === 0) {
    if (a.status === 'cancelled') return <span className="text-muted">—</span>;
    return (
      <>
        <Level tone="muted">{t('Chờ {n} môn', { n: a.required - a.scored })}</Level>
        {kq.phu && <div className="text-xs font-semibold text-soon">{dich(kq.phu)}</div>}
      </>
    );
  }
  return (
    <>
      <span className="inline-flex flex-wrap items-center gap-1">
        <Level tone={a.sosLevel === null ? (kq.dat ? 'info' : 'muted') : sosTone(a.sosLevel)}>{dich(kq.chinh)}</Level>
        {a.kind !== 'final' && !khongChiaMon && a.sosLevel > 0 && <ChipSos muc={a.sosLevel} thuong dot="Progress Test" ten={null} kyNang={(a.skills ?? []).filter((s: any) => s.outcome === 'fail').map((s: any) => tenMonNgan(ct, s.skill))} />}
      </span>
      {kq.phu && <div className="text-xs text-slate-400">{dich(kq.phu)}</div>}
    </>
  );
}

export { skillLabel };

/**
 * `kn=` TRÊN URL ↔ HẠNG MỤC BẢNG KỸ NĂNG CỦA LỘ TRÌNH ĐANG XEM (R7, Task 5).
 *
 * `kn` là kỹ năng NĂM Ô (writing1/writing2 tách với writing) vì đó là bộ URL dùng chung của
 * `duongHoSo.ts`. Bảng kỹ năng của lớp thường chỉ có "writing" gộp; của FT có W1/W2 riêng —
 * ghép khi cần, không khớp thì bỏ (không đoán bừa Task 1 hay Task 2).
 */
function anhXaKyNang(kn: string, boHop: readonly string[]): string | null {
  if (boHop.includes(kn)) return kn;
  if ((kn === 'writing1' || kn === 'writing2') && boHop.includes('writing')) return 'writing';
  if (kn === 'writing' && boHop.includes('writing1')) return 'writing1';
  return null;
}
