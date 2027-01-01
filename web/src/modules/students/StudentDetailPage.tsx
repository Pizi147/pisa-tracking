import { useMemo, useEffect, useRef, useState } from 'react';
import { lazyHop } from '../../ui/lazyHop.tsx';
import { ChipSos } from '../../ui/ChipSos.tsx';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { taiTruoc, useApi } from '../../lib/useApi.ts';
import { api, invalidate } from '../../lib/api.ts';
import { hoSoDoiViec } from '../../lib/viecCuaToi.ts';
import { ThanhTruocSau } from '../../ui/ThanhTruocSau.tsx';
import { DaiChiXem, Empty, ErrorState, Info, Outcome, Skeleton, TargetText, Th} from '../../ui/ui.tsx';
import { cuonOnDinh } from '../../lib/cuonOnDinh.ts';
import type { SkillBoardRow } from '../cases/SkillBoard.tsx';
import { KetLuanKhoa, MiniTestO } from './KetLuanKhoa.tsx';
import { OVERALL, thiThatCua, type ChonKn, type LoTrinhD, type ThiThatD } from './hoSo/duLieuKn.ts';
import { NutGhiTienDo, TienDoTrenLop, khopKn } from './TienDoTrenLop.tsx';
import { CotCaseHv, type MoCot } from './CotCaseHv.tsx';
import { TenLoTrinh, type DongCacLoTrinh } from './CacLoTrinh.tsx';
import { CanChuY } from './hoSo/CanChuY.tsx';
import { DiemKyNang } from './hoSo/DiemKyNang.tsx';
import { KhungGiuHop } from '../fasttrack/NutDiemMt.tsx';
import { LopDaHoc } from './hoSo/LopDaHoc.tsx';
import { HanhTrinhHv } from './hoSo/HanhTrinhHv.tsx';
import { rowsCuaLoTrinh, type LoTrinhHs, type LuotHs } from './hoSo/oDiem.tsx';
import type { MoKhung } from './hoSo/KhungThiThat.tsx';
import { DuongToiTarget } from './hoSo/DuongToiTarget.tsx';
import { NhomSosPa, NhomYThuc } from './hoSo/BaNhom.tsx';
import { LoTrinhCu, type LtCu } from './hoSo/loTrinhCu.tsx';
import { GhiChuHv } from './hoSo/GhiChuHv.tsx';
import { NhanXetCuoi } from './hoSo/NhanXetCuoi.tsx';
import { HangLoTrinh, loTrinhNay, tenLt, type LoTrinhCua } from './hoSo/HangLoTrinh.tsx';
import { PanelBuocTiep } from './PanelBuocTiep.tsx';
import { NhanSauThi } from './HopGiaHan.tsx';
import { OTrong, Nhan, NhanLich } from '../../ui/Nhan.tsx';
import { lopMuc } from '../../ui/TyLe.tsx';
import { O_TRONG, mucDiemThuong, type DaiHocVien, CHU_DA_XONG, boCaseLoTrinhKhac, NHAN_VIEC_QUAN_LY, chuSauThi, chuTuanHoc, khoangTuan, bacDu, mucQuanLyHocVien, xemYThucTheoVai, soTenViet, tangCuaDong } from '@shared/domain/index.ts';
import { useSession } from '../../lib/session.tsx';
import { NutLienHe, baoPhGanNhat } from './hoSo/NutLienHe.tsx';
import { DaiChoDuyet, DaiTamDung, DongThongTin, viecCoTen, viecSangPanel, type Viec } from './DauHoSo.tsx';
import { BinhLuanChiDoc } from '../congViec/BinhLuanViec.tsx';
import { NutTask } from '../congViec/NutTask.tsx';
import { PanelViec } from '../congViec/PanelViecLuoi.tsx';
import { ViecCungHv } from '../congViec/ViecKhacHv.tsx';
import { DemViecPanel, QuayLaiPanel, boChuRoi } from '../../ui/KhungPanel.tsx';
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
import { MenuDong, NUT_BA_CHAM, NUT_DAU_HO_SO, menuHvTheoTang, type MucMenu } from '../../ui/MenuDong.tsx';
import { NHAN_HOAN_TAC, hoanTacTrangThai, type LoaiHoanTac } from './hangLoatEm.ts';
import { duongYThucHv, type YThucHocVien } from '../yThuc/kieu.ts';
import { PhoiHopHocVien, StudentYThucSection, soTabYThuc } from '../yThuc/StudentYThucSection.tsx';
import { attemptHref, fmtBand, skillLabel, studentStatusLabel } from '../../lib/format.ts';
import {
  HO_SO_TAB_LABEL, caseCategoriesFor, tenMonNgan, docThamSoHoSo, duongHoSoHocVien,
  nhanKetQuaThuong, tenBaiThuong, khongChiaMon as laKhongChiaMon, ngayNgan, tuanLich, trangCha, tuanLoTrinh, ketQuaTestGanNhat, sosTruocCua, type HoSoTab, type LtTuan, type LuotTomTat, type PhieuChuyen,
} from '@shared/domain/index.ts';
import { HangTab } from '../../ui/HangTab.tsx';
import { KetQuaDot } from '../../ui/KetQuaDot.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { TheDong, useDienThoai } from '../../ui/TheDong.tsx';
import { DaiHocVienChuyen } from '../classes/DaiChuyenLop.tsx';
import { useToast } from '../../ui/Toast.tsx';
import { dich, t } from '@shared/i18n/index.ts';
const StudentManagePanel = lazyHop(() => import('./StudentManagePanel.tsx').then((x) => x.StudentManagePanel), (p) => p.viec == null);
/* TD-NGUOI-2: hộp mở bằng thao tác — mảnh riêng, tải khi mở (`ui/lazyHop.tsx`). */
const BanGiaoPanel = lazyHop(() => import('../classes/BanGiaoPanel.tsx').then((x) => x.BanGiaoPanel));
const BanGiaoGvPanel = lazyHop(() => import('../classes/BanGiaoGvPanel.tsx').then((x) => x.BanGiaoGvPanel));
const PhieuChuyenLop = lazyHop(() => import('./PhieuChuyenLop.tsx').then((x) => x.PhieuChuyenLop));
const QuickReport = lazyHop(() => import('../cases/QuickReport.tsx').then((x) => x.QuickReport));
const PanelPhieuMt = lazyHop(() => import('../fasttrack/PhieuMt.tsx').then((x) => x.PanelPhieuMt));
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
 *   Bốn tab      Học thuật (mặc định: điểm từng kỹ năng, Case) · Ý thức - Vi phạm · Tình hình học tập - SOS · Hành trình (mốc theo MT, Lớp đã học)
 *
 * Tab nằm NGAY DƯỚI đầu trang, không dồn xuống cuối; tab nhớ qua địa chỉ `?tab=` — có `?dot=`/`?kn=` thì
 * luôn mở Học thuật (R7, Q10).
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

/** Mỗi HV một trang riêng: sang HV khác thì mở mới, lỗi (không có quyền, không tìm thấy) hiện ngay thay vì đứng ở khung chờ. */
export default function StudentDetailPage() {
  return <HoSoHv key={useParams().id} />;
}
function HoSoHv() {
  const { id } = useParams();
  const navigate = useNavigate();
  const homNay = useNgayNghiepVu().homNay || null;
  const [params, setParams] = useSearchParams();
  /* R7/R8c/Q9/Q10 (PR-Qb): MỘT hàm đọc mọi tham số của hồ sơ — không còn đọc lẻ từng khoá. */
  const p = docThamSoHoSo((k) => params.get(k));
  const q = p.loTrinh ? `?cycleId=${p.loTrinh}` : p.dot != null ? `?attemptId=${p.dot}` : '';
  /* K6-L07: đổi lộ trình, bấm mốc Test của cùng HV thì giữ trang đang xem tới khi có bản mới. */
  const { data, loading, error, reload } = useApi<Profile>(id ? `/students/${id}${q}` : null, [p.loTrinh, p.dot], { giuCu: true });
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
  const oNutDau = useRef<HTMLSpanElement>(null);
  const daLuuCase = useRef(false);
  /* UI-HO-SO-HV-2: Case mở NGAY TRONG cột Case & PA (Việc của tôi, chart) — không có trong cột thì Ngăn Case như cũ. Tuần đang rê ở Tiến độ → chart tô cột. */
  const [moCot, setMoCot] = useState<MoCot | null>(null);
  /*
   * HẠNG MỤC ĐANG LỌC — một state duy nhất nối bảng kỹ năng với khối Case bên dưới.
   * Bấm "Reading" ở bảng trên là khối dưới chỉ còn Case Reading; bấm lại thì bỏ lọc.
   */
  const [chonTay, setChonTay] = useState<ChonKn | null>(null);
  /** Phiếu MT mở tại chỗ từ tên lượt cạnh Overall. */
  const [phieuMt, setPhieuMt] = useState<{ hv: number; id: number; ten: string } | null>(null);
  /** Đợt 43a, tab Hành trình: phiếu bàn giao đổi GV · phiếu chuyển lớp không bàn giao. */
  const [bgGv, setBgGv] = useState<number | null>(null);
  const [phieuCl, setPhieuCl] = useState<PhieuChuyen | null>(null);
  /* Hồ sơ vừa tải lại sau một lần lưu → sự kiện cũng đọc lại. */
  const hsTruoc = useRef(data);
  /* Đợt 80a câu 4: việc của bạn ở hồ sơ vừa đổi (Hoàn thành, Hoàn tác) → số ở menu, Nhắc việc đổi theo ngay. Đổi HV, lộ trình, người hay góc nhìn thì không so với bản cũ. */
  const phien = useSession().session, nguoiXem = `${phien?.user?.id}|${phien?.gocNhin?.dangChon ?? ''}|${data?.id}|${data?.cycle?.id}`;
  const viecTruoc = useRef<{ nguoi: string; khoa: string[] } | null>(null);
  useEffect(() => {
    const ds = data?.dauHoSo?.viec?.cuaBan as Viec[] | undefined, cu = viecTruoc.current;
    viecTruoc.current = ds ? { nguoi: nguoiXem, khoa: ds.map((x) => x.key) } : null;
    if (ds && cu?.nguoi === nguoiXem) hoSoDoiViec(data.id, cu.khoa, viecTruoc.current!.khoa);
  }, [data]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (data && hsTruoc.current && hsTruoc.current !== data && hsTruoc.current.cycle?.id === data.cycle?.id) invalidate(`/students/${data.id}/su-kien`); hsTruoc.current = data; }, [data]);
  /*
   * BẢNG KỸ NĂNG NẠP Ở ĐÂY, KHÔNG NẠP TRONG KHỐI CON.
   *
   * Nhiều khối cần đúng bộ dữ liệu này (điểm từng kỹ năng, Case, Cần chú ý). Để mỗi khối tự gọi lấy là hai lần gọi cho một lần mở trang, và tệ hơn:
   * hai khối có thể hiện hai trạng thái khác nhau của cùng một case.
   */
  /* R3-T1 (rà 24/11): bảng kỹ năng đi KÈM hồ sơ (`bangKyNang` — máy chủ đã dựng cho việc / ô đầu hồ sơ, cùng lộ trình đang xem); trước GET `/skill-board`
     riêng (+~28 câu, +1 GET mỗi lần mở và sau mỗi việc). Lỗi / tải lại đi cùng hồ sơ. */
  const skillRows = useMemo(() => {
    const rows = (data?.bangKyNang as { rows: SkillBoardRow[] } | undefined)?.rows ?? null, cy = data?.cycle;
    if (!rows || !cy || cy.id === loTrinhNay((data.cycles ?? []) as LoTrinhCua[])) return rows;
    return boCaseLoTrinhKhac(rows, caseCategoriesFor(cy.ratio ? 'ratio' : 'ielts_band', cy.programmeCode, cy.monHoc));
  }, [data]);
  /*
   * TAB ĐANG XEM đọc từ địa chỉ (A6); có `dot`/`kn` thì LUÔN Học thuật (R7, Q10) — hai tham số đó
   * chỉ có nghĩa ở tab này. Đổi tab là `replace` để nút Quay lại của trình duyệt không phải bấm
   * nhiều lần, và xoá `dot`/`kn` vì người xem đã chủ động rời khỏi thứ hai tham số đó đang trỏ tới.
   */
  /* N63 ⑤: BPXL không xem Ý thức, link tới tab đó mở tab Phối hợp. Cờ máy chủ `xemYThuc` (theo em) khi hồ sơ đã về, trước đó theo vai. */
  const xemYtVai = xemYThucTheoVai(useSession().session?.roles);
  const xemYt = data?.xemYThuc ?? xemYtVai;   // máy chủ quyết theo em (BPXL kiêm GV lớp khác)
  const tab: HoSoTab = p.dot != null || p.kn || p.muc ? 'hoc-thuat' : p.tab === 'y-thuc' && !xemYt ? 'tinh-hinh' : p.tab ?? 'hoc-thuat';
  const setTab = (t: HoSoTab) => {
    const next = new URLSearchParams(params);          // giữ nguyên 'lo-trinh'
    next.delete('dot'); next.delete('kn'); next.delete('muc'); next.delete('sub');
    if (t === 'hoc-thuat') next.delete('tab'); else next.set('tab', t);
    setParams(next, { replace: true });
  };
  /* A5 (PR-YT4) · GD-7: đường Ý thức của em — CÙNG đường với tab bên trong; nay còn cho quyền "+ Task" (Vi phạm · Báo / Hỏi tình hình), không thêm request. */
  /* TD-NGUOI: Tiến độ trên lớp (tab Học thuật, `TienDoTrenLop`) gọi CÙNG LÚC hồ sơ — trước: chờ hồ sơ về mới gọi, thêm một lượt mạng. */
  useEffect(() => { if (id && tab === 'hoc-thuat') taiTruoc(`/students/${id}/bai-tren-lop`); }, [id, tab]);
  /* TOC-DO-2511: dải Chờ bạn duyệt (`DaiChoDuyet`, vẽ khi `viewer.coTheDuyet`) — người có quyền duyệt gọi CÙNG LÚC hồ sơ, không chờ hồ sơ về. */
  // ponytail: cổng theo vai (`nav.workApprove`), không theo em (`viewer.coTheDuyet` chỉ có sau hồ sơ) — Head xem em chi nhánh khác nhận danh sách rỗng (một GET thừa); cờ theo em lên phiên nếu thừa nhiều.
  const phanCong = useSession().session?.assignments ?? [];
  const duyetVai = !!useSession().session?.nav?.workApprove;
  useEffect(() => { if (id && duyetVai) taiTruoc(`/yeu-cau?studentId=${id}`); }, [id, duyetVai]);
  /* N63 ⑤: BPXL không xem Ý thức (máy chủ 403) — không gọi; tab chỉ còn Phối hợp (việc Xếp lịch họp của BPXL mở ở đó). Cờ máy chủ `xemYThuc` (theo em) khi hồ sơ đã về;
     trước đó theo vai để vẫn gọi SONG SONG với hồ sơ (không thêm một lượt mạng cho mọi người). */
  const yThuc = useApi<YThucHocVien>(id && xemYt ? duongYThucHv(id, p.loTrinh) : null   /* N126 ㉖b: cùng URL tab Ý thức (xem hết) — một request */, [id, xemYt]);
  /* N354: kết quả từng lộ trình cho hàng lộ trình — cùng đường `TomTatLuuTru`; chỉ gọi khi HV có lộ trình đã đóng hoặc đã thi. */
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
  /* N586: bấm vào Target là sửa (`viewer.doiTarget`). Đợt 80b: người chỉ được đề xuất cũng gửi tại chỗ; đang có đề xuất chờ thì bấm số mở panel như cũ. */
  const suaTarget = !laCu && cy && (data.viewer.doiTarget || data.viewer.coTheDeXuatSua) ? { deXuat: data.viewer.doiTarget ? undefined : { cho: data.deXuatTarget ?? null },
     cycleId: cy.id, studentId: data.id, target: cy.target ?? null, kck: !!cy.khongCamKet, kyThi: cy.kyThi ?? null, onDaLuu: reload } : undefined;
  const deXuatTarget = !laCu && !data.viewer.doiTarget && data.viewer.coTheDeXuatSua ? () => setViecQuanLy(data.viewer.coTheSuaThongTin ? 'info' : 'de-xuat-sua') : undefined;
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
   * Ô ĐIỂM ĐANG CHỌN (UI-HO-SO-HV, `10` mục 5): bấm ô ở đầu trang = đổi kỹ năng của Điểm từng kỹ năng + Case & PA (về tab Học thuật nếu đang ở tab khác).
   * Chưa bấm: `?kn=` của liên kết, không thì kỹ năng có Case gấp nhất (`dauHoSo.o.hocThuat`), không thì Overall.
   */
  const rowsFt = cy ? rowsCuaLoTrinh(skillRows ?? [], cy) : [];   // N450: không tự mở môn HV không đăng ký ở lộ trình này
  /* Mặc định (N373): GV mở đúng môn mình dạy ở lớp này; vai khác mở kỹ năng thiếu nhiều nhất. `?dot=` (mở đúng lần đo) → Overall. */
  const mucThieu = (r: SkillBoardRow) => (r.ratio ? (r.score != null && r.total ? r.score / r.total : 9) : r.gap ?? 9);
  const macDinh = rowsFt.find((r) => phanCong.some((x) => x.classId === data.currentClass?.id && !!x.skill && khopKn(x.skill, r.category as ChonKn)))
    ?? [...rowsFt].sort((a, b) => mucThieu(a) - mucThieu(b)).find((r) => mucThieu(r) < (r.ratio ? 9 : 0));
  /* Đợt 50a: chương trình không có Test, chưa có bài → ẩn khối điểm; Case và Tiến độ luôn hiện đủ mọi môn (bản vẽ v76: không có hàng Overall để quay lại "tất cả"). */
  const khongTest = !!cy?.khongCoTest, anDiem = khongTest && !data.attempts.length;
  const chonDiem: ChonKn = chonTay ?? (p.dot != null ? OVERALL : macDinh?.category ?? OVERALL);
  const chon: ChonKn = khongTest ? OVERALL : chonDiem;
  const hangChon = chon === OVERALL ? null : (skillRows ?? []).find((r) => r.category === chon && !r.tuLopTruoc) ?? null;
  const tenChon = khongTest ? '' : chon === OVERALL ? 'Overall' : hangChon ? dich(hangChon.label) : chon;
  /** Bấm một mốc Mock Test ở đường tới Target = mở đúng lượt đó ở tab Học thuật (`?dot=`). */
  const moLuot = (id: number) => { const n = new URLSearchParams(params); ['tab', 'kn', 'muc'].forEach((k) => n.delete(k)); n.set('dot', String(id)); setChonTay(OVERALL); setParams(n, { replace: true }); };
  const chonKn = (k: ChonKn) => { if (k === chon && tab === 'hoc-thuat') return; boChuRoi(() => { setChonTay(k); if (tab !== 'hoc-thuat') setTab('hoc-thuat'); }); };   // Case đang mở rời danh sách khi đổi kỹ năng: còn chữ thì hỏi
  /*
   * MỞ CASE TẠI CHỖ (UI-HO-SO-HV-2, mockup M5 "GV S sau buổi học"): Case có trong cột Case & PA → đổi sang kỹ năng của Case (Overall giữ — đã có mọi Case),
   * mở đúng view (Ghi kết quả / Thêm PA / …) hoặc cuộn tới PA ngay trong cột. Case không thuộc kỹ năng nào của lộ trình (Ý thức, bàn giao) → Ngăn Case như cũ.
   */
  const moCase = (caseId: number, o?: { paId?: number; viec?: MoCot['viec'] }) => boChuRoi(() => {
    const hang = tab === 'hoc-thuat' && cy ? (skillRows ?? []).find((r) => r.cases.some((c) => c.id === caseId)) : null;
    if (!hang || dienThoai) { setOpenCase({ caseId, paId: o?.paId, viec: o?.viec }); return; }
    if (chon !== OVERALL && hang.category !== chon && !hang.tuLopTruoc) setChonTay(hang.category);
    else if (chon !== OVERALL && hang.tuLopTruoc) setChonTay(OVERALL);   // Case bàn giao chỉ nằm ở Overall
    setMoCot({ caseId, paId: o?.paId, viec: o?.viec, n: Date.now() });
    if (!o?.paId || o.viec) cuonOnDinh(() => document.getElementById(`case-${caseId}`), null);
  });

  /** N48: người xem vào hồ sơ CHỈ nhờ ngoại lệ lớp cũ (máy chủ `chiXemLopCu`) — nhãn + dải chỉ xem; quyền ghi máy chủ đã tắt. */
  const lopCu = data.viewer?.lopCu as { den: string | null; lopCu: string | null; tu: string | null; lopMoi: string | null; gvcn: string | null } | null | undefined;
  const emHs = emCuaHoSo(data);
  const dsViec: Viec[] = data.dauHoSo?.viec?.cuaBan ?? [], dsKhac: Viec[] = data.dauHoSo?.viec?.nguoiKhac ?? [];
  /**
   * Bấm một việc ở "Việc cần làm" (③ R3.2, [XM-3]): CÙNG panel việc của Công việc, nổi phải, tại hồ sơ (không nhảy tab). Việc không có panel (Trao đổi với PH → tab
   * Phối hợp) mở như cũ.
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
  /* 41c: "Việc khác với HV này" cuối panel = các việc của khối Công việc (đã nạp). */
  const viecCungHv = { ds: [...dsViec, ...dsKhac].flatMap((x) => viecCoTen(x, emHs) ?? []), mo: (w: WorkItem) => {
    const x = [...dsViec, ...dsKhac].find((y) => y.key === w.key), it = x && viecSangPanel(x, emHs);
    if (it && viecMo) { setTruocHs(viecMo.it); setViecMo({ it, ds: [] }); }
  } };
  const docBanGiao = (lenhId: number) => { const n = new URLSearchParams(params); n.set('ban-giao', String(lenhId)); setParams(n, { replace: true }); };
  /** Nút ở dải chuyển lớp (Đổi ngày, Huỷ, Hoàn tác) và thẻ chuyển lớp đầu khối Công việc (ba lối mở phiếu bàn giao). */
  const lamDai = (k: DaiHocVien['nut'][number] | 'doi-ngay') => {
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
    if (k === 'doc-ban-giao') { docBanGiao(d.lenhId); return; }
    /* Đợt 81b (K4): phiếu đang viết mở trong khung việc ngay tại hồ sơ, đứng ở HV này. */
    const v = { loai: k === 'ban-giao-mon' ? 'ban_giao_mon' : 'ban_giao', id: d.lopNguon.id, lenh: d.lenhId, mon: d.mon?.ma };
    moBuoc(v)?.();
  };
  /* "Việc tiếp ›": việc kế sau việc đang mở trong danh sách lúc mở, còn trong danh sách mới và mở được tại panel. */
  const keTiep = viecMo ? viecMo.ds.slice(viecMo.ds.findIndex((x) => x.key === viecMo.it.key) + 1)
    .find((x) => [...dsViec, ...dsKhac].some((y) => y.key === x.key) && viecSangPanel(x, emHs)) ?? null : null;
  /* A3-12 (③ K9d) · N354: ô "Ý thức" đầu hồ sơ — bậc đang có, đề xuất chờ duyệt, không có gì thì "Tốt"; đọc `/y-thuc` đã nạp, không thêm câu. */
  const yt = yThuc.data, duKien = yt?.deXuat?.status === 'cho_duyet' ? yt.deXuat.nhan : null, bacYt = yt?.bacNhan ? bacDu(dich(yt.bacNhan)) : null;
  const choXl = yt?.dongThoiGian.filter((x) => tangCuaDong(x) === 'can').length ?? 0;
  /* Đợt 43a: hai nhóm sau dãy điểm. Lộ trình cũ chỉ có nhóm Điểm. */
  const khongXemCase = !!(data.bangKyNang as { khongXemCase?: true } | undefined)?.khongXemCase;
  const gNay = homNay && cy && !cy.ratio ? ketQuaTestGanNhat(data.attempts, homNay) : null;
  /* K6-L01: lượt chưa có tuyến Phối hợp thì chip SOS mở Case của lượt; không có cả Case thì chip chỉ để đọc. */
  const luotSos = (data.attempts as { id: number; coTuyen?: boolean; caseId?: number | null }[]).find((a) => a.id === gNay?.attemptId);
  const moSos = khongXemCase || !luotSos ? null : luotSos.coTuyen ? () => moBuoc({ loai: 'sos_cha', id: luotSos.id })?.() : luotSos.caseId ? () => moCase(luotSos.caseId!) : null;
  const nhomPhu = !laCu && homNay && <>
    {cy && <NhomSosPa attempts={data.attempts} homNay={homNay} ratio={!!cy.ratio} bang={khongXemCase ? null : skillRows} onCase={(caseId, paId) => moCase(caseId, { paId })}
      onSos={moSos} />}
    {yt && <NhomYThuc bac={bacYt} duKien={duKien} cho={choXl} onMo={() => setTab('y-thuc')} />}
  </>;
  const nhanTab = (k: HoSoTab) => (k === 'tinh-hinh' && !xemYt ? (cy?.ratio ? t('Phối hợp') : t('Phối hợp SOS')) : HO_SO_TAB_LABEL[k]);   // N63 ⑤
  const soCho = soTabYThuc(yt, homNay ?? '');
  /* Đợt 43a: SOS trước lượt mới nhất, đọc từ các lượt đã nạp; bấm mở tuyến của đợt đó. */
  const sosTruoc = gNay && homNay ? { cu: sosTruocCua(data.attempts, gNay.attemptId), khongSos: gNay.sos === 0, homNay, onTuyen: (x: { khoa: string }) => moBuoc({ loai: 'sos_cha', id: Number(x.khoa) })?.(),
    hv: { id: data.id, fullName: data.fullName, timeline: (data.attempts as LuotTomTat[]).map((a) => ({ id: a.id, kindLabel: `MT${a.attemptNo}`, weekStart: a.weekStart })) } } : undefined;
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
  /* N412: Ghi chú (chỉ TVV, Lead TVV của HV) đứng trái Liên hệ; hộp Ghi chú thẳng mép phải của cả khối. */
  const nutDau = <span ref={oNutDau} className="inline-flex items-center gap-4">
    {data.viewer.ghiChu && <GhiChuHv key={data.id} studentId={data.id} note={data.note ?? null} phai={oNutDau} />}
    <NutLienHe l={data.lienHe} ten={data.fullName} email={data.email} dob={data.dob} bao={yt ? baoPhGanNhat(yt) : undefined}
      onSua={data.viewer.coTheSuaThongTin ? () => setViecQuanLy('info') : undefined} />
  </span>;
  const sauDoiLt = () => { reload(); loTrinhs.reload(); };
  const nutTask = (noi: 'dau' | 'noi') => !data.viewer.chiXemCaCn && !(yThuc.loading && !yThuc.data) && (   // chờ đủ quyền mới vẽ: menu hay mở thẳng (N458) · Đợt 79c: hồ sơ Chỉ xem không có nút
    <NutTask noi={noi} em={{ id: emHs.id, ten: emHs.ten, lopId: emHs.lopId ?? 0, lop: emHs.lop ?? '', tvv: data.tvv?.ten ?? data.consultantName ?? null }}
      muc={mucTask} hoi={!yThuc.data?.coTheBao && yThuc.data?.coTheHoi ? { gvcn: yThuc.data?.gvcn ?? null } : undefined}
      cycleId={cy?.id ?? null} dauHoSo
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
      {/* Đợt 43a (khung v75 màn 6): nút đầu trang luôn về Hồ sơ Lớp (GV lớp cũ về lớp mình dạy) · tên · ‹ n/N › · chip trạng thái · các nút sát phải. */}
      <div className="hs-dau-trang [&>:first-child]:mb-0">
        <ThanhTruocSau loai="hoc-vien" id={data.id} luonVeCha ten={t('Hồ sơ {ten}', { ten: data.fullName })} chiTiet={lopTruocSau?.code} nguon={lopTruocSau?.id ?? null}
          cha={data.viewer.lopVe ? { url: `/hoc-vien/lop/${data.viewer.lopVe.id}`, ten: data.viewer.lopVe.code } : trangCha('hoc-vien')}
          duong={(sid) => duongHoSoHocVien(sid, { tab: p.tab })}
          /* Vào xem nhờ lớp cũ / lớp sắp vào: không có quyền lớp đang học — không gọi roster của lớp đó (403). */
          dsDuPhong={lopTruocSau && !lopCu && !data.viewer.lopDen && !data.viewer.chiXemCaCn ? async () => {
            const r = await api.get<{ id: number; fullName: string; archived: boolean }[]>(`/classes/${lopTruocSau.id}/roster?chiId=1`);   // PR-TD2-b
            const ds = r.filter((x) => !x.archived);
            /* OV-11d (HV-24): em đang Tạm dừng vẫn giữ lớp — mở thẳng hồ sơ em vẫn có Trước · n/N · Sau (danh sách lớp chỉ có em đang học). */
            if (!ds.some((x) => x.id === data.id)) ds.push({ id: data.id, fullName: data.fullName, archived: false });
            return { ids: ds.sort((a, b) => soTenViet(a.fullName, b.fullName)).map((x) => x.id), nhan: t('Lớp {lop}', { lop: lopTruocSau.code }) };
          } : undefined}
          giua={<h1 className="m-0 min-w-0 text-xl font-bold leading-tight text-slate-100">{data.fullName}</h1>}
          phai={<>
            <span className="flex min-w-0 flex-wrap items-center gap-2 empty:hidden">
              {/* N401 ⑨: đang xem lộ trình cũ — một nhãn ở đầu trang (thay "Đã xong" ở dòng thông tin). */}
              {laCu && <Info>{t('Lộ trình cũ')}</Info>}
              <MissingBadge items={data.missing} />
              {/* P7 (k6): em Tạm dừng ở Lưu trữ — "Tạm dừng 14/09/26 · Có thể quay lại"; em Kết thúc học — "Kết thúc học 22/08/26" (dd/mm/yy — PTA rà #3047). */}
              {data.status === 'inactive' && data.archivedAt ? <Info>{data.henQuayLai ? t('Tạm dừng {ngay} · Hẹn quay lại {tuan}', { ngay: ngayNgan(data.archivedAt), tuan: tuanLich(data.henQuayLai, homNay) }) : t('Tạm dừng {ngay} · Có thể quay lại', { ngay: ngayNgan(data.archivedAt) })}</Info>
                : data.status === 'finished' && data.finishedAt ? <Info>{data.henQuayLai ? t('Kết thúc học {ngay} · Hẹn quay lại {tuan}', { ngay: ngayNgan(data.finishedAt), tuan: tuanLich(data.henQuayLai, homNay) }) : t('Kết thúc học {ngay}', { ngay: ngayNgan(data.finishedAt) })}</Info>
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
            </span>
        {/* ml-auto: xuống dòng ở 375 thì nút vẫn bám phải — menu ⋯ (mở về bên trái) không tràn khỏi màn. */}
        <div className="ml-auto flex flex-wrap items-start gap-2">
          {/* GD-7 (③ R3.1, [XM-2]): "+ Task" (Case · Vi phạm · Tình hình học tập) thay "+ Case" — em điền sẵn, không bước chọn em.
              RKC (mở Q-B1): em Lưu trữ vẫn có (nút thường — [XM-5]). 375: nút tròn nổi (K8). */}
          {homNay && <NutGhiTienDo key={cy?.id} studentId={data.id} lopNay={lopLt} kn={chon === OVERALL ? null : chon} ct={cy?.programmeCode ?? null} homNay={homNay} />}
          {nutTask('dau')}
          {/* ⋮ = MENU THẢ; mỗi mục mở THẲNG panel của việc đó (Q10). Không có quyền nào → MenuDong không vẽ gì. OV-10b: AU-GON P1-14: mọi vai một dáng "+ Task" + "⋯" (TVV / CX / Admin trước đây hàng nút rời), giữ đủ mục. */}
          {(() => {
            const muc = mucQuanLyHocVien({
              canEdit: data.viewer.canEdit, suaThongTin: !!data.viewer.coTheSuaThongTin, suaThem: !!data.viewer.coTheSuaThem, nhapThiThat: !!data.viewer.coTheNhapThiThat || (!!data.sauThi?.coTheNhap && data.sauThi.cycleId === cy?.id), lopHoc: data.lopHoc ?? null, cycle: cy, status: data.status, coTheXoa: !!data.viewer.coTheXoa,
              deXuatSua: !!data.viewer.coTheDeXuatSua, buocTiep: !!bt?.chon && bt.coTheChon,
            });
            /* #9 (G4-10): "Bước tiếp…" mở thẳng panel Bước tiếp đã chọn (xem / đổi / Hoàn tác) — cùng `?buoc-tiep=` của việc Chọn bước tiếp. */
            const mo = (k: typeof muc[number]['key']) => (k === 'lo-trinh' ? setPlanOpen(true) : k === 'buoc-tiep' || (k === 'outcome' && hocTiepDaAp) ? moBuocTiep(bt!.cycleId) : setViecQuanLy(k));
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
              key: m.key, nhan: m.nhan, nguyHiem: m.nguyHiem, goi: m.phu, onChon: () => mo(m.key),
            }));
            if (ht && !nutHoanTac) mucMenu.push({ key: 'hoan-tac', nhan: NHAN_HOAN_TAC[ht], onChon: () => void hoanTacNgay() });   // chỗ đứng do `tangMenuHv`
            /* N454: Tổng kết — xem lộ trình đã đóng hoặc HV ở Lưu trữ thì nút thường; lộ trình đang học thì trong ⋯ (⋯ trống thì vẫn nút thường, K4). */
            const coTongKet = !!cy && (!!cy.route || (!!gLt && !gLt.dangHoc));
            const nutTongKet = coTongKet && (cy.status !== 'active' || laCu || !!data.archivedAt || !mucMenu.length)
              ? <button type="button" className={NUT_DAU_HO_SO} onClick={() => moTongKet(cy.id)}>{t('Tổng kết')}</button> : null;
            if (coTongKet && !nutTongKet) mucMenu.push({ key: 'tong-ket', nhan: t('Tổng kết'), onChon: () => moTongKet(cy.id) });
            return <>{nutTongKet}{nutHoanTac}{nutQuayLai}{mucMenu.length > 0 && (
              <MenuDong lopNut={NUT_BA_CHAM} muc={menuHvTheoTang(mucMenu)} />
            )}</>;
          })()}
        </div>
          </>} />
      </div>
      {/* A3-21 (③ K9b): em Kết thúc học — ngày ở chip cạnh tên, không dải "đã lưu trữ" trùng ngày; "‹ Lưu trữ" / chip đã nói em ở lưu trữ. */}
      {/* Đợt 61: HV Tạm dừng — dải vàng ngay dưới đã nói, không thêm dải thứ hai. */}
      {data.lopHoc?.chiXem && !(data.status === 'finished' && data.finishedAt) && !(data.status === 'inactive' && data.dauHoSo.thongTin.tamDung) && (
        <DaiChiXem>{data.status === 'inactive'
          ? t('Tạm dừng · ở Lưu trữ')
          : t('Học viên đã lưu trữ{ngay}', { ngay: data.archivedAt ? ` ${ngayNgan(data.archivedAt)}` : '' })}</DaiChiXem>
      )}
      {lopCu && <DaiChiXem>{(() => {
        const p = { lop: lopCu.lopMoi ?? O_TRONG, tu: lopCu.tu ? ngayNgan(lopCu.tu) : O_TRONG, den: ngayNgan(lopCu.den), gvcn: lopCu.gvcn ?? '' };
        if (!lopCu.den) return lopCu.gvcn ? t('Đã sang {lop} từ {tu} · GV lớp {lop}, GVCN {gvcn} làm việc', p) : t('Đã sang {lop} từ {tu} · GV lớp {lop} làm việc', p);
        return lopCu.gvcn ? t('Đã sang {lop} từ {tu} · bạn xem tới {den} · GV lớp {lop}, GVCN {gvcn} làm việc', p) : t('Đã sang {lop} từ {tu} · bạn xem tới {den} · GV lớp {lop} làm việc', p);
      })()}</DaiChiXem>}

      {/* PR-VAI-b (T65): dải vàng Tạm dừng — đọc TRƯỚC thẻ thông tin vì nó đổi nghĩa mọi con số bên dưới. */}
      <DaiTamDung tamDung={data.dauHoSo.thongTin.tamDung}
        /* N224 lệch 7 + ⑥: em Tạm dừng luôn ở Lưu trữ; mọi em một hộp Quay lại học (hai cách) — Tạm dừng sau thi: hộp chọn cách rồi panel Bước tiếp. */
        /* Đợt 61: đầu trang đã có nút Quay lại học thì dải không thêm nút thứ hai. */
        onQuayLai={data.status === 'inactive' && (data.lopHoc?.quyen?.quayLai ? !data.lopHoc.chiXem : tamDungSauThi) ? () => setViecQuanLy('quay-lai') : undefined} />

      {/* PR-CT (mockup 20 — E): dải Sắp chuyển / Đã chuyển ngay dưới dòng thông tin đầu trang; nút theo vai do máy chủ quyết. */}
      <DaiHocVienChuyen dai={data.dai ?? null} homNay={homNay} onLam={lamDai} />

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
              <span className="ml-auto text-sm">{nutDau}</span>
            </div>
            : <DongThongTin tt={tt} tvv={data.tvv?.ten ?? data.consultantName} mon={cy?.monHoc ?? null} khongTest={!!cy?.khongCoTest}
              ten={gLt?.suaLt ? <TenLoTrinh d={gLt} onDoi={sauDoiLt} /> : null}
              thoiGian={gLt?.thoiGian ?? (cy?.startedAt ? khoangTuan(cy.tuanDau ?? cy.startedAt, cy.endedAt ?? null, homNay ?? cy.startedAt) : null)}
              lopTruoc={data.dauHoSo.lopTruoc} moiVao={data.dauHoSo.moiVao} onBanGiao={docBanGiao} onPhieu={setPhieuCl}
              cu={laCu ? { lop: gLt?.lop ?? null, lopId: lopLt, gvcn: gLt?.gvcn ?? null, onVe: () => chonLt(null) } : null}
              coDuong={!!cy && !!homNay}
              key={data.id} suaTarget={suaTarget} onDeXuatTarget={deXuatTarget}
              phai={nutDau} />}
          <div className={`hs-luoi ${cy?.khongCoTest ? 'mot' : ''}`}>
            {(!cy || cy.khongCoTest) && nhomPhu && <div className="hs-nhom empty:hidden">{nhomPhu}</div>}
            {cy && homNay && !cy.khongCoTest && <DuongToiTarget key={cy.id} cy={cy} suaTarget={suaTarget} onDeXuatTarget={deXuatTarget} attempts={data.attempts} rows={skillRows} homNay={homNay} cu={laCu} lichHien={tt?.thiDuKien} dotId={p.dot} onMoLuot={moLuot} onChonKn={chonKn} phu={nhomPhu} onPhieu={cy.ratio ? undefined : (luot, ten) => setPhieuMt({ hv: data.id, id: luot, ten: `${data.fullName} · ${ten}` })}
              lichThi={data.viewer.coTheSuaThongTin ? { cycleId: cy.id, tenHv: data.fullName, onDaLuu: reload } : undefined}
              /* L6 / 2.3 (chủ SP 13/11): người không sửa thẳng Target (GV lớp) có "Đề xuất sửa" tại chỗ, không thành việc. */
              onDienTarget={laCu ? undefined : data.viewer.coTheSuaThongTin ? () => setViecQuanLy('info') : data.viewer.coTheDeXuatSua ? () => setViecQuanLy('de-xuat-sua') : undefined}
              chuDienTarget={data.viewer.coTheSuaThongTin ? t('Điền Target') : t('Đề xuất sửa')} />}
            <CanChuY viec={laCu ? null : data.dauHoSo?.viec} em={emHs} gvcn={phanCong.some((x) => x.isCore && x.classId === data.currentClass?.id)} dai={data.dai ?? null} onBanGiao={lamDai} buocTiep={laCu && bt?.cycleId !== cy.id ? null : data.buocTiep} homNay={homNay} dangMo={viecMo?.it.key ?? null}
              thay={cy?.ratio && lopLt != null && (laCu || data.status === 'finished') ? <NhanXetCuoi key={lopLt} studentId={data.id} classId={lopLt} /> : null}
              onLam={lamViec} onBuocTiep={cy ? () => moBuocTiep(bt?.cycleId ?? cy.id) : undefined} />
          </div>
        </section>
      </div>

      {/*
        BỐN TAB NGAY DƯỚI ĐẦU TRANG (D2, spec 2026-09-22; Đợt 43a): Học thuật (mặc định) · Ý thức - Vi phạm · Tình hình học tập - SOS · Hành trình. BPXL: Học thuật · Phối hợp SOS · Hành trình.
        Tab nhớ qua địa chỉ `?tab=` (A6) để Việc cần làm / hồ sơ lớp mở thẳng đúng tab — không nhớ bằng localStorage.
        Không có lộ trình thì chỉ tab Học thuật trống; tab Ý thức, Hành trình ("Lớp đã học") vẫn mở được (J8).
      */}
      <HangTab className="hs-tab max-sm:[&>[role=tab]]:!shrink max-sm:[&>[role=tab]]:flex-1 max-sm:[&>[role=tab]]:justify-center" panelId="hshv-vung" ariaLabel={t('Nội dung hồ sơ học viên')} value={tab} onChange={setTab}
        tabs={[
          { key: 'hoc-thuat', label: HO_SO_TAB_LABEL['hoc-thuat'] },
          /* Đợt 43a: số chờ của hai tab con cũ lên thẳng tab (`soTabYThuc`). */
          ...(xemYt ? [{ key: 'y-thuc' as const, label: nhanTab('y-thuc'), ngan: t('Ý thức'), ...soCho.yThuc }] : []),
          { key: 'tinh-hinh', label: nhanTab('tinh-hinh'), ngan: xemYt ? t('Tình hình') : undefined, ...soCho.tinhHinh },
          { key: 'hanh-trinh', label: HO_SO_TAB_LABEL['hanh-trinh'] },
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
            {/* Khoá của lộ trình khác: chỉ hiện ở lộ trình hiện tại (chờ quyết lên Fast Track), không hiện ở lộ trình cũ thứ ba. */}
            {data.cuoiKhoa && (!laCu || (data.attempts as { id: number }[]).some((a) => a.id === data.cuoiKhoa.attemptId)) && (data.cuoiKhoa.scored > 0 || data.cuoiKhoa.lenFt) && (
              <KetLuanKhoa studentId={data.id} studentName={data.fullName} lop={data.cuoiKhoa.lop ?? data.currentClass?.code ?? null} classId={data.currentClass?.id ?? null} ct={data.cuoiKhoa.ct ?? cy.programmeCode ?? null}
                cuoiKhoa={data.cuoiKhoa} coTheKetLuan={!!data.viewer?.coTheKetLuan} onDoi={reload} />
            )}
            {/*
              HÀNH TRÌNH THEO KỸ NĂNG ĐANG CHỌN (UI-CHART-D, mockup M5): kỹ năng → chart D | Bảng (`HanhTrinhKn`); Overall (FT) → bảng Mock Test ĐẶT CHỖ CHART
              + hàng Thi thật cuối, nổi nhất (chủ SP 27/10). Tiến độ trên lớp vẫn dưới, thang riêng, không vào MT.
            */}
            {!anDiem && <section id="hanh-trinh-kn" className="card overflow-hidden" aria-label={t('Điểm từng kỹ năng')}>
              {!skillRows || !homNay ? <div className="p-4"><Skeleton rows={6} /></div>
                : <KhungGiuHop key={cy.id}><DiemKyNang studentId={data.id} ten={data.fullName} cy={cy as LoTrinhHs} attempts={data.attempts as LuotHs[]} rows={skillRows} lopQua={data.enrollments ?? []} loTrinhs={data.cycles ?? [cy]} chon={chonDiem} onChon={chonKn}
                  homNay={homNay} dotId={p.dot} tamDung={data.dauHoSo?.thongTin?.khoangDung} ketThuc={data.status === 'finished' ? data.finishedAt ?? null : null}
                  onMoCase={(caseId, paId) => moCase(caseId, { paId })} ketQuaMt={(a) => <KetQuaMt a={a} />} ketQuaThi={(th) => <KetQuaThi th={th} />}
                  mtThem={data.mtThem} xepMt={data.viewer.xepMt} onDoi={reload} /></KhungGiuHop>}
            </section>}

            {/* CASE rồi TIẾN ĐỘ TRÊN LỚP của kỹ năng đang chọn (N373 phần 4, mockup v57 `ca` · `lop`): hai thẻ dưới khối điểm, việc trước. */}
            {!skillRows ? <div className="card p-4"><Skeleton rows={4} /></div> : khongXemCase ? null
              : <CotCaseHv rows={hangChon ? [hangChon] : skillRows} attempts={data.attempts} ratio={!!cy.ratio} tenKn={tenChon} mo={moCot} hocVien={data.fullName} lop={data.currentClass?.code}
                onReport={data.viewer.canReport ? baoCase : undefined} onMoNgan={(caseId) => setOpenCase({ caseId })}
                daThi={!!homNay && !cy.ratio && (thiThatCua(cy as LoTrinhD, homNay) as ThiThatD | null)?.loai === 'kq'}
                khongXem={khongXemCase}
                onChanged={reload} />}
            {homNay && <TienDoTrenLop key={cy.id} cuaLt={cuaLt} studentId={data.id} lopNay={lopLt} chon={chon} ct={cy.programmeCode ?? null} homNay={homNay} tenKn={tenChon} anKhiRong={!!data.archivedAt} />}

            {/*
              TÊN KHỐI GỌI ĐÚNG THEO CHƯƠNG TRÌNH (mục 7.11): lớp thường là "Kết quả Test" (cuối tab). FT: bảng Mock Test nay ở chỗ chart khi chọn Overall (UI-CHART-D).
            */}
            {cy.ratio && !anDiem && (
              <section className="card hs-the hs-test" aria-label={t('Kết quả Test')}>
                <div className="hs-the-dau"><h2>{t('Kết quả Test')}</h2></div>
                {data.attempts.length === 0 ? (
                  <Empty title={t('Chưa có lượt đánh giá nào trong lộ trình này')} />
                ) : <RatioAttempts attempts={data.attempts} dotId={p.dot} homNay={homNay} ct={cy.programmeCode ?? null} khongTest={!!cy.khongCoTest} onOpen={(a) => navigate(attemptHref(a))} />}
                <GhiChuLoTrinh cy={cy} homNay={homNay} />
              </section>
            )}
          </>
        ))}
        {tab === 'hanh-trinh' && (!cy ? <Empty title={t('Học viên chưa có lộ trình nào')} /> : homNay && <HanhTrinhHv key={cy.id} studentId={data.id} cy={cy} attempts={data.attempts} mtThem={data.mtThem} homNay={homNay} lichHien={laCu ? null : tt?.thiDuKien}
          mo={{ buoc: (v) => moBuoc(v), kase: (id) => moCase(id), yThuc: () => setTab('y-thuc'), luot: (m) => (cy.ratio ? moLuot(m.id!) : setPhieuMt({ hv: data.id, id: m.id!, ten: `${data.fullName} · ${m.ten}` })),
            banGiao: (loai, id) => (loai === 'hv' ? docBanGiao(id) : setBgGv(id)), phieu: setPhieuCl }} />)}
        {/* Đợt 43a: khối này ở cuối tab Hành trình, mọi loại lộ trình. */}
        {tab === 'hanh-trinh' && <LopDaHoc studentId={data.id} onChon={(c) => { const x = ((data.cycles ?? []) as LoTrinhHs[]).find((l) => (l.startedAt ?? '') <= (c.den ?? '9999') && (!l.endedAt || l.endedAt >= c.tu)); if (x) chonLt(x.id); }} />}

        {(tab === 'y-thuc' || tab === 'tinh-hinh') && (
          /* UI-Y-THUC-HV: các khối của tab tự là thẻ (mockup v7) — không bọc thêm một thẻ ngoài (thẻ lồng thẻ). */
          <MoViecBuoc.Provider value={moBuoc}>{xemYt ? <StudentYThucSection studentId={data.id} phan={tab === 'y-thuc' ? 'vi-pham' : 'tinh-hinh'} loTrinh={p.loTrinh} thuong={!!cy?.ratio} truoc={sosTruoc} />
            : <PhoiHopHocVien studentId={data.id} thuong={!!cy?.ratio} />}</MoViecBuoc.Provider>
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

      {/* GD-7: panel việc của Công việc, tại hồ sơ — lưu xong tải lại hồ sơ + bảng kỹ năng (thanh việc, cột Case cùng nguồn). */}
      <MoViecBuoc.Provider value={moBuoc}><QuayLaiPanel.Provider value={truocHs && viecMo ? { nhan: tenBoEm(truocHs), khoa: truocHs.key, onClick: () => { setViecMo({ it: truocHs, ds: [] }); setTruocHs(null); } } : null}>{/* KC-3 (N126 ①): Tuyến trong panel cũng bấm được bước */}
      {/* v31 d2: đầu panel "i / n" như hồ sơ lớp — vị trí việc trong danh sách lúc mở. */}
      {viecMo && <ViecCungHv.Provider value={viecCungHv}><DemViecPanel.Provider value={{ i: viecMo.ds.findIndex((x) => x.key === viecMo.it.key) + 1, n: viecMo.ds.length, nhan: t('Công việc') }}>
        <PanelViec key={viecMo.it.key} it={viecMo.it} onDong={() => { setViecMo(null); setTruocHs(null); }} onDaLam={daLamViec}
          onTiep={keTiep ? () => lamViec(keTiep, viecMo.ds) : null} />
      </DemViecPanel.Provider></ViecCungHv.Provider>}
      </QuayLaiPanel.Provider></MoViecBuoc.Provider>
      {!viecMo && !ngan && nutTask('noi')}

      {phieuMt && <PanelPhieuMt hv={phieuMt} ds={[phieuMt]} onDong={() => setPhieuMt(null)} onDoi={reload} />}
      {p.banGiao != null && <BanGiaoPanel docLenh={p.banGiao} onClose={() => { xoaThamSo('ban-giao'); invalidate(`/students/${data.id}/su-kien`); }} onDone={() => {}} />}
      {bgGv != null && <BanGiaoGvPanel id={bgGv} onClose={() => { setBgGv(null); invalidate(`/students/${data.id}/su-kien`); }} />}
      {phieuCl && homNay && <PhieuChuyenLop x={phieuCl} hocVien={data.fullName} homNay={homNay} onDong={() => setPhieuCl(null)} />}
      {khung && cy && cy.id === cidKhung && skillRows && homNay && (
        <KhungThiThat key={cy.id} cy={cy as LoTrinhHs} mo={khung} hv={{ id: data.id, ten: data.fullName }} d={gLt ?? undefined} attempts={data.attempts as LuotHs[]} rows={skillRows}
          lopQua={data.enrollments ?? []} loTrinhs={data.cycles ?? [cy]} ketThuc={data.status === 'finished' ? data.finishedAt ?? null : null} tenLt={tenLt(cy as LoTrinhCua, gLt ?? undefined)}
          lop={lopTruocSau?.code ?? null} gvcn={tt?.gvcn ?? null} yThuc={xemYt ? bacYt ?? t('Chưa có bậc') : null} nhapDuoc={nhapThi}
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

/** Dưới bảng Mock Test / Kết quả Test: Target đổi (lần gần nhất) · kết luận lộ trình · chưa ghi điểm đầu vào (giữ nguyên chữ cũ). */
function GhiChuLoTrinh({ cy, homNay }: { cy: any; homNay: string | null }) {
  return (
    <div>
      {cy.targetRevisions.length > 0 && (
        <p className="text-xs text-slate-500 mt-2 mb-0">
          {t('Target đổi {tuan}:', { tuan: tuanLich(cy.targetRevisions[0].effectiveFrom, homNay) })}
          {' '}<TargetText band={cy.targetRevisions[0].oldTarget} kck={cy.targetRevisions[0].oldKck} kyThi={cy.kyThi} /> → <TargetText band={cy.targetRevisions[0].newTarget} kck={cy.targetRevisions[0].newKck} kyThi={cy.kyThi} />
          {cy.targetRevisions[0].reason && ` (${cy.targetRevisions[0].reason})`}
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
function KetQuaMt({ a }: { a: any }) {
  const du = a.scored >= a.required && a.evaluable && !a.kckDuoi;
  if (du && a.sosLevel === 0) return <KetQuaDot phan="overall" coDiem={a.scored} yeuCau={a.required} dat sos={0} chot={a.chot} />;
  const sos = a.sosLevel > 0 && !a.kckDuoi && (du || a.chot);   // N314 (PTA 21/12): đã chốt thiếu kỹ năng huỷ cũng "SOS 1 · S" như hồ sơ lớp
  if (sos && a.expectation != null) {
    const duoi = (['listening', 'reading', 'writing', 'speaking'] as const).filter((k) => a.bands?.[k] != null && a.bands[k] < a.expectation).map((k) => CHU_KY_NANG[k === 'writing' ? 'writing1' : k].slice(0, 1));
    return <ChipSos muc={a.sosLevel} kyNang={duoi} dot={`MT${a.attemptNo}`} />;
  }
  const soHuy = Object.values(a.huyKn ?? {}).filter((ma) => ma !== 3).length;   // N314: rê thấy số kỹ năng bị huỷ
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

/**
 * Lớp thường chấm theo ĐIỂM ĐẠT / TỔNG ĐIỂM — không có band, không có Overall, không có
 * kỳ vọng IELTS. Bấm một dòng ở đây mở đúng bảng điểm lớp thường, không phải màn Mock Test.
 *
 * PR-U12: đọc như bảng Mock Test (K4-33) — ô Bài là liên kết (Tab vào được) kèm `NhanDot`; cả hàng vẫn bấm được; MỘT ô Kết quả
 * nói một lần (`KetQuaThuongO`). Không có chữ SOS (Rulebook §20.6).
 */
function RatioAttempts({ attempts, dotId, homNay, onOpen, ct = null, khongTest = false }: {
  attempts: any[]; dotId?: number; homNay: string | null; onOpen: (a: any) => void;
  /** Mã chương trình lộ trình — tên môn FOU G+V/P, Pre FOU Tổng hợp (MH2). */
  ct?: string | null;
  /** Đợt 50a: chương trình không xét đạt — trợ giúp cột không nói ngưỡng. */ khongTest?: boolean;
}) {
  const dienThoai = useDienThoai();
  /* Chip điểm từng phần — dùng chung bảng và thẻ điện thoại. */
  const chipMon = (a: any) => (
    <span className="flex flex-wrap gap-1">
      {(a.skills ?? []).map((s: any) => {
        const muc = mucDiemThuong(s.ratio, a.nguongDat, a.mocNguong);
        return (
          <Outcome key={s.skill} tone={muc === 'ok' ? 'ok' : muc === 'soon' ? 'muted' : muc ? 'danger' : 'muted'} title={dich(s.label)}>
            <span className={muc === 'soon' ? lopMuc(muc) : undefined}>{tenMonNgan(ct, s.skill)} {s.score !== null ? `${s.score}/${s.total}` : O_TRONG}</span>
          </Outcome>
        );
      })}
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
              { nhan: t('Lớp'), noiDung: a.classCode ?? O_TRONG },
            ]} />
        ))}
      </div>
    );
  }
  const coCotLop = new Set(attempts.map((a: any) => a.classCode ?? O_TRONG)).size > 1;   // như bảng Mock Test: cột toàn một lớp là thừa
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm min-w-[640px]">
        <thead>
          <tr>
            <Th hint={khongTest ? t('Bấm để mở bảng điểm.') : t('Progress Test hay Final Test của khoá học. Bấm để mở bảng điểm đợt.')}>{t('Bài')}</Th>
            {coCotLop && <Th hint={t('Lớp HV học VÀO LÚC làm bài này — chuyển lớp không viết lại lịch sử.')}>{t('Lớp')}</Th>}
            <Th hint={t('Tuần kế hoạch của lượt này. Một lượt chỉ thuộc đúng một tuần — không có ngày thi cụ thể.')}>{t('Tuần')}</Th>
            <Th hint={khongTest ? t('Số câu đúng / tổng số câu từng môn.') : t('Số câu đúng / tổng số câu từng môn. Đạt khi từ 70 % trở lên.')}>{t('Điểm từng phần')}</Th>
            <Th hint={khongTest ? t('Tổng điểm các môn / tổng số câu — khi đủ mọi môn.') : t('Progress Test: số môn đạt trên tổng, kèm môn không đạt. Final Test: % tổng. Môn chưa có điểm không tính là chưa đạt.')}>{t('Kết quả')}</Th>
          </tr>
        </thead>
        <tbody>
          {attempts.map((a) => (
            <tr key={a.id} id={`dot-${a.id}`} className="bam cursor-pointer" onClick={() => onOpen(a)}
              style={a.id === dotId ? { background: 'var(--accent-soft)' } : undefined}>
              <td className="td whitespace-nowrap">{oBai(a, 'link')}</td>
              {coCotLop && <td className="td text-slate-300">{a.classCode ?? O_TRONG}</td>}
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
  const khongChiaMon = laKhongChiaMon(ct, (a.skills ?? []).map((s: any) => s.skill as string));
  const tong = (o: 'score' | 'total') => (a.tyLeTong == null ? null : (a.skills ?? []).reduce((n: number, s: any) => n + (s.score === null ? 0 : s[o] ?? 0), 0));
  const kq = nhanKetQuaThuong({
    kind: a.kind === 'final' ? 'final' : 'progress', ct, scored: a.scored, required: a.required,
    failedSkills: (a.skills ?? []).filter((s: any) => s.outcome === 'fail').map((s: any) => s.skill as string),
    tyLeTong: a.tyLeTong ?? null, khongChiaMon, nguong: a.nguongDat, diem: tong('score'), tong: tong('total'),
  });
  /* Lượt đã xong (`done`) mà thiếu môn = môn bị huỷ phần, không còn chờ → nói kết quả các môn đã chấm. */
  if (!khongChiaMon ? a.scored < a.required && a.status !== 'done' : a.sosLevel === null && a.scored === 0) {
    if (a.status === 'cancelled') return <OTrong />;
    return (
      <>
        <span className="text-muted">{t('Chờ {n} môn', { n: a.required - a.scored })}</span>
        {kq.phu && <div className="text-xs font-semibold text-soon">{dich(kq.phu)}</div>}
      </>
    );
  }
  return (
    <>
      <span className="inline-flex flex-wrap items-center gap-1">
        <span className={`font-semibold ${(a.kind === 'final' || khongChiaMon) && a.tyLeTong != null ? lopMuc(mucDiemThuong(a.tyLeTong, a.nguongDat, a.mocNguong)) : kq.dat || a.sosLevel === 0 ? 'text-ok' : ''}`}>{dich(kq.chinh)}</span>
        {a.kind !== 'final' && !khongChiaMon && a.sosLevel > 0 && <ChipSos muc={a.sosLevel} thuong dot={a.tenBai ?? 'Progress Test'} ten={null} kyNang={(a.skills ?? []).filter((s: any) => s.outcome === 'fail').map((s: any) => tenMonNgan(ct, s.skill))} />}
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
