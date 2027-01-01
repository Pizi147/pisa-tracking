import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { lazyHop } from '../../ui/lazyHop.tsx';
import { Link, useNavigate } from 'react-router-dom';
import { useApi } from '../../lib/useApi.ts';
import { useSession } from '../../lib/session.tsx';
import { useThamSoUrl } from '../../lib/quayLai.ts';
import { api, ApiError, invalidate } from '../../lib/api.ts';
import { useToast } from '../../ui/Toast.tsx';
import { Modal } from '../../ui/Drawer.tsx';
import { Empty, ErrorState, OKck, Skeleton } from '../../ui/ui.tsx';
import { BadgeMo, OTrong, DauQuaHan, LOP_MUC_HAN, Nhan } from '../../ui/Nhan.tsx';
import { IconKhoa } from '../../ui/BieuTuong.tsx';
import { HopNeo } from '../../ui/HopNeo.tsx';
import { lopMuc } from '../../ui/TyLe.tsx';
import { ChonLop } from '../../ui/ChonLop.tsx';
import { useDienThoai, useManHinh } from '../../ui/TheDong.tsx';
import { KhungPanel, NUT_DONG } from '../../ui/KhungPanel.tsx';
import { MenuDong } from '../../ui/MenuDong.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { chayHangLoat, hoanTacHangLoat } from '../students/hangLoatEm.ts';
import { ClassCreatePanel } from './ClassCreatePanel.tsx';
import { KHOI_VANG, NutHomNay, OResetBac, OTuan, guiTheoLo } from './chuyenLopChung.tsx';
import { useChanRoiNhap } from '../../ui/chanRoiNhap.tsx';
import { NgaySinh } from './BangHoSoLop.tsx';
import { ONhanXetKhoa } from './ONhanXetKhoa.tsx';
import { useViecVuaSinh } from '../congViec/khoVuaSinh.ts';
import { nhanXetKhac, thieuDeChot, type OThieu } from './dongKetQua.ts';
import { O_TRONG, chuPhanTram, tenLoaiPa,
  KY_VONG_DAU_RA, LO_CHUYEN_NGAY_THUONG, NGUONG_KY_VONG, NORMAL_LADDER, REGULAR_SKILLS, addDaysIso, boMonLich, canLopDich, datFinalMon, mucDiemThuong, type MucSo, datMt0Mon,
  boTroKhiLen, ghepMucTieu, huongChung, mucHan, ngay, khacGoiY, kiemDongLenh, locSeChot, laChuyenNgay, maHocLai, mocLoTrinh, mocThuong, tutorHvMacDinh, nhanKetQuaThuong, shortDate, suaApChung, tachMucTieu, tacDongChot, tuanVaoLopMacDinh, coBaoPhKhiChot, coPhieu, conTrongCuoiKhoa, tenMonNgan,
  quyCheChotLoTrinh, duongHoSoHocVien, thuNgay, tuanLich, vaiXemHocVien, type GoiYCuoiKhoa, type HuongLenh, type MucTieuLenh, type ProgrammeCode, type RegularSkill,
  khoaViecSinh, tinChotLop, viecChotLop, type NguonChotLop, type NhanTinLop, type ViecSinh,
  mucTienDo,
} from '@shared/domain/index.ts';
import { kemGiao, useHopGiaoViec } from '../../ui/HopGiaoViec.tsx';
import { dich, t } from '@shared/i18n/index.ts';
import { fmtBand } from '../../lib/format.ts';
/* TD-NGUOI-2: hộp mở bằng thao tác — mảnh riêng, tải khi mở (`ui/lazyHop.tsx`). */
const BanGiaoPanel = lazyHop(() => import('./BanGiaoPanel.tsx').then((x) => x.BanGiaoPanel));

type Lenh = {
  id: number; huong: HuongLenh; lopDichId: number | null; lopDichMa: string | null; tuan: string; mucTieu: MucTieuLenh | null; /** ngày chốt */ ngayRaLenh?: string | null;
  ngayXemLai: string | null; lyDo: string | null; loi: string | null;
  banGiao: { xacNhan: boolean; monXong: string[]; lamLai: boolean; hanGvbm: string | null; hanGvcn: string | null };
};
type Nhap = { huong: HuongLenh; lopDichId: number | null; tuan: string | null; mucTieu: MucTieuLenh | null; ngayXemLai: string | null; ghiChu: string | null };
type KetLuanKv = { dat: boolean; nguyenNhan: 'trung_tam' | 'hoc_sinh' | null; mon: string[]; ghiChu: string | null };
type Em = {
  id: number; fullName: string; dob?: string | null; target: number | null; kck: boolean;
  /** N36: bậc vi phạm hiện tại (0 = chưa bậc; chỉ Quản lý nhận). */ bacYThuc?: number;
  cuoiKhoa: { attemptId?: number | null; tenBai?: string; tyLe: number | null; scored: number; required: number; nguong: number | null; mocNguong?: string | null; mon: { skill: string; ratio: number | null; dung: number | null; tong: number | null }[]; goiY: GoiYCuoiKhoa | null } | null;
  progress: { tuan: string | null; scored: number; required: number; monTruot: string[]; tyLe: number | null; mon?: { skill: string; ratio: number | null; dung: number | null; tong: number | null }[]; nguong?: number; mocNguong?: string | null; tenBai?: string } | null;
  /** N355: lượt MT0 đang có — tuần hiện ở ô MT0 khi chưa có điểm. */ mt0?: { tuan: string | null } | null;
  lenh: Lenh | null; nhap?: Nhap | null; nhanXet: string | null; nhanXetLuc: string | null;
  kqdr: { goiY: { overall: number | null; dat: boolean; monTruot: RegularSkill[] } | null; mt0: { overall: number | null } | null; moTay: boolean;
    bands: Record<RegularSkill, number | null> | null; chot: KetLuanKv | null } | null;
};
type Lop = { id: number; code: string; ft: boolean; programmeCode: ProgrammeCode | null; studentCount: number; branchId: number; branchCode: string; nhanTin?: NhanTinLop | null; /** chỉ lớp chi nhánh khác: người đang xem chốt được HV sang lớp này không. */ chotDuoc?: boolean };
/** Lượt chốt vừa xong — MỘT nút Hoàn tác cho mọi bản ghi (Từ tuần · Ngay hôm nay · Kỳ vọng). `sua` = ô đang nhập của HV chưa có quyết định, trả lại khi hoàn tác. */
type LuotChot = { ok: number[]; dao: number[]; ngay: boolean; huyKv: number; sua: Record<number, Sua>; /** 43c: việc chính vừa giao, bỏ trùng. */ viecSinh?: ViecSinh[] };
type KeHoach = {
  from: { id: number; code: string; programmeCode: ProgrammeCode | null; branchId: number; branchCode: string; programmeName: string | null };
  candidates: Lop[]; tuanChon: string[]; tuanCuoiKhoa: string | null; students: Em[]; gvcn: string | null; goiYLopMoi: { startPeriodId: number } | null;
  coTheRaLenh: boolean; laGvcn: boolean; coTheChotKq: boolean;
  /** N295 ⑯ (Đợt 3): không chốt được → tên Head chi nhánh lớp (người sẽ chốt). */
  nguoiChot?: string | null;
  /** N367: ai nhận việc nếu chốt (chỉ người chốt được). */ nguonGiao?: NguonChotLop | null;
  /** Đợt 25b Q4: lượt chốt gần nhất của mình còn hoàn tác được. */ luotChot?: { dao: number[]; ngay: boolean; ok: number[] } | null;
  /** Đợt 25b b6: HV đã sang lớp mới theo quyết định Cuối khoá. */ daChuyen?: { id: number; ten: string; huong: HuongLenh; lopDichMa: string | null; tuan: string }[];
};

/** Một lựa chọn ở ô Hướng. `dung` = "Tạm dừng / Kết thúc học" (N11) — `bao_luu` khi tích "Có thể quay lại học", không thì `dung_hoc`. */
type ChonHuong = '' | 'len_lop' | 'fast_track' | 'hoc_lai' | 'dung';
type KySua = { dat: boolean; nn: 'trung_tam' | 'hoc_sinh' | null; mon: string[]; phuongAn: string };
/** Phần QL đã đổi trên dòng (chưa lưu). Khoá vắng = lấy theo lệnh / nháp / gợi ý máy. */
type Sua = { huong?: ChonHuong; quayLai?: boolean; lop?: number | null; tuan?: string; lyDo?: string; target?: string; kck?: boolean; xemLai?: string; kv?: KySua; mo?: boolean; /** N36, Hồ sơ Lớp: Reset bậc vi phạm của riêng HV này. */ reset?: boolean };
type Dong = { huong: ChonHuong; quayLai: boolean; lop: number | null; tuan: string; lyDo: string; target: string; kck: boolean; xemLai: string; kv: KySua | null };

const NGAN: Record<RegularSkill, string> = { listening: 'L', reading: 'R', writing: 'W', speaking: 'S' };
const huongLenh = (d: Pick<Dong, 'huong' | 'quayLai'>): HuongLenh | null => (d.huong === 'dung' ? (d.quayLai ? 'bao_luu' : 'dung_hoc') : d.huong || null);
const chonCua = (h: HuongLenh | null | undefined): ChonHuong => (h === 'bao_luu' || h === 'dung_hoc' ? 'dung' : h === 'chuyen_lop' || !h ? '' : h);
const b1 = (n: number | null) => (n === null ? O_TRONG : fmtBand(n));   // KY-VONG-MT0: có kỹ năng Đã huỷ → không Overall
/** Em có nhận xét đang gõ KHÁC bản máy chủ (so chữ đã cắt khoảng trắng) — một hàm cho số đổi chặn rời trang, chân và nút Lưu nhận xét. */
/* PTA rà #2144 ②: chữ VỪA GỬI lưu xong (`daGui`, chờ tải lại) không còn tính là đổi — nút Lưu không gửi lại với `luc` cũ (409 tự đụng), rời trang không hỏi thừa. */
const nxKhac = (ds: readonly Em[], nx: Record<number, string>, daGui?: ReadonlyMap<number, string>) =>
  ds.filter((e) => nx[e.id] !== undefined && daGui?.get(e.id) !== nx[e.id] && (nx[e.id].trim() || null) !== (e.nhanXet ?? null));
const AP_TRONG = { huong: '' as ChonHuong, quayLai: true, lop: null as number | null, tuan: '', kv: null as { dat: boolean; nn: 'trung_tam' | 'hoc_sinh' | null } | null };

/** Lớp chuyển đến hợp lệ cho hướng: FT → lớp FT; Lên → chương trình kế; Học lại → cùng hoặc thấp hơn (`maHocLai`). Ứng viên máy chủ đã lọc cùng chi nhánh (N17). */
function lopTheoHuong(ds: readonly Lop[], huong: ChonHuong, ma: ProgrammeCode | null, ke: ProgrammeCode | null): Lop[] {
  if (huong === 'fast_track') return ds.filter((c) => c.ft);
  if (huong === 'len_lop') return ds.filter((c) => !c.ft && c.programmeCode === ke);
  if (huong === 'hoc_lai') return ds.filter((c) => !c.ft && !!c.programmeCode && maHocLai(ma).includes(c.programmeCode));
  return [];
}

/**
 * CUỐI KHOÁ · LỚP THƯỜNG (P9b, N17 · N20 · N22) — cách xem Kết quả đầu ra của tab Học viên (Đợt 42b, khung v75 màn 8; `?xem=cuoi-khoa`),
 * thay tab "Lộ trình tiếp theo", tab "Đánh giá đầu ra", hộp Kết quả đầu ra và hộp "Lộ trình · em". MỘT lời gọi (`GET /classes/:id/transition`).
 * QL: chọn tất cả / nhóm → thanh "Áp cho n em" (Hướng · Lớp cùng chi nhánh + "+ Mở lớp mới…" · Tuần · Kỳ vọng FT) → sửa ngoại lệ trên dòng →
 * chân dính tóm tắt (`tacDongChot`, cùng luật máy chủ lúc thi hành) → "Chốt · n em" CHỈ các em được tích (Đợt 35d, `locSeChot`; một bước, theo lô; em lỗi giữ dòng + lý do, "Thử lại n em").
 * GVCN: xem + Nhận xét (không bắt buộc). Người khác: chỉ xem lộ trình đã chốt. 375: mỗi em một thẻ, thanh áp thành tấm dưới.
 *
 * CHOT-LO-TRINH-PANEL (mockup v25 `thiet-ke/v25/chot-lo-trinh-panel.html`, chủ SP duyệt 25/11): CÙNG thân này mở được làm PANEL trong khe 720 của Công việc (`panel`):
 * bấm dòng việc Chốt lộ trình → panel, không đổi trang; Bàn giao / Mở lớp mới THAY nội dung khe ("‹ Chốt lộ trình", phần đang sửa giữ nguyên). Bảng 5 cột (☐ · Học viên · Final % · Bước tiếp · Lớp mới · Tuần), MT0 + Kỳ vọng FT gập vào hộp dưới dòng của em Lên FT. Chốt "Ngay hôm nay" có Hoàn tác, không hộp hỏi (DUONG-LUI-2).
 */
/** Panel ở Công việc: giữ chỗ nháp khi đổi việc / đóng (cùng `viec` trên URL = vẫn ở đây). */
const conTrongPanel = (tu: { pathname: string; search: string }, den: { pathname: string; search: string }) =>
  tu.pathname === den.pathname && new URLSearchParams(tu.search).get('viec') === new URLSearchParams(den.search).get('viec');

export function CuoiKhoaLop({ classId, emMo, onDaMoEm, theoVai, cachXem, panel }: { classId: number; emMo: number | null; onDaMoEm: () => void; theoVai: boolean; /** Nút Cách xem của tab Học viên, ở đầu thẻ. */ cachXem?: ReactNode; panel?: { onDong: () => void; onDone?: () => void; maLop?: string | null } }) {
  const { homNay } = useNgayNghiepVu();
  const dt = useDienThoai();
  const bang = useManHinh(panel ? '(min-width: 768px)' : '(min-width: 1280px)');
  /* Đợt 57a (khung v75 màn 8): Hồ sơ Lớp từ 1280 = bảng phẳng, mỗi HV một dòng có nút Chốt. Panel Công việc và thẻ màn hẹp giữ bố cục cũ. */
  const bangMoi = bang && !panel;
  const toast = useToast(), moVuaSinh = useViecVuaSinh();
  const navigate = useNavigate();
  const kh = useApi<KeHoach>(`/classes/${classId}/transition`, [classId]);
  const [sua, setSua] = useState<Record<number, Sua>>({});
  const [chon, setChon] = useState<ReadonlySet<number>>(new Set());
  /* Chip lọc trên URL (`?loc=`) — sang hồ sơ em rồi Quay lại / F5 vẫn đúng lọc. "Lỗi" chỉ sống cùng lần lưu (F5 hết lỗi → về Tất cả). */
  const [locUrl, setLoc] = useThamSoUrl('loc', '');
  const [loi, setLoi] = useState<Record<number, string>>({});
  const loc = (['chua-chot', 'con-ban-giao'].includes(locUrl) || (locUrl === 'loi' && Object.keys(loi).length) ? locUrl : '') as '' | 'chua-chot' | 'con-ban-giao' | 'loi';
  const [ketQua, setKetQua] = useState<{ ok: number; loi: number; loai: 'chot' | 'nhap'; giao?: number; luot?: LuotChot } | null>(null);
  /** Lượt vừa hoàn tác — không hiện lại trong lúc chờ tải. */
  const [luotBo, setLuotBo] = useState('');
  /* Đợt 22b: nút chốt ở chân trang, hộp kết quả (có Hoàn tác) ở trên lưới — lớp đông thì cuộn tới hộp. */
  const hopKqRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (ketQua?.luot) hopKqRef.current?.scrollIntoView({ block: 'nearest' }); }, [ketQua]);
  const hop = useHopGiaoViec();
  /* N50 (7) (rà PTA ⑨): lớp chi nhánh khác — chỉ tải khi QL mở ô lớp của một em (một lần mỗi lần vào trang). */
  const [lopKhac, setLopKhac] = useState<Lop[]>([]);
  /* PTA rà #2144 ⑤: lớp vừa mở ở "+ Mở lớp mới…" — dùng ngay (kiểm dòng, nhãn Chốt, ô Lớp) trong lúc chờ tải lại; tải lại về thì danh sách máy chủ có lớp đó. */
  const [lopMoiTam, setLopMoiTam] = useState<Lop[]>([]);
  const daTaiKhac = useRef(false);
  const taiLopKhac = () => {
    if (daTaiKhac.current) return;
    daTaiKhac.current = true;
    api.get<Lop[]>(`/classes/${classId}/transition/lop-khac`).then(setLopKhac, () => { daTaiKhac.current = false; });
  };
  const [busy, setBusy] = useState(false);
  /* N36: một ô chung "Reset bậc vi phạm" cho lần chốt — mặc định tắt (giữ bậc, chuỗi đếm thang nối tiếp). */
  const [resetBac, setResetBac] = useState(false);
  const [tienDo, setTienDo] = useState<[number, number] | null>(null);
  const [tam, setTam] = useState(false);
  /* AUDIT-1611 B3-13: mở lớp mới từ ô nào điền vào ô đó — thanh áp chung · một em · ô "Lớp cho cả nhóm" (`nhom`). */
  const [moLop, setMoLop] = useState<{ huong: ChonHuong; ganCho: 'thanh' | number | { nhom: string } } | null>(null);
  const [huy, setHuy] = useState<{ em: Em; lyDo: string } | null>(null);
  const neoHuy = useRef<HTMLElement | null>(null);
  /* Đợt 57a: bấm Chốt ở dòng còn thiếu ô → nhắc ngay tại ô đó. */
  const [nhac, setNhac] = useState<({ id: number } & OThieu) | null>(null);
  /** Câu lỗi của ô tuần đang gõ sai, theo HV (`baoTuan`). */
  const loiTuan = useRef(new Map<number, string>());
  const [banGiao, setBanGiao] = useState<number | null>(null);
  const [nhanXet, setNhanXet] = useState<Record<number, string>>({});
  /* 375 (mockup k9): thẻ gọn "hướng · lớp"; "Sửa" mở ô của em đó tại thẻ. */
  const [moThe, setMoThe] = useState<ReadonlySet<number>>(new Set());
  /* NHẸ HƠN PR-5: bấm điểm Final / MT0 → hộp nổi đủ kỹ năng (neo vào nút vừa bấm). */
  const [hopDiem, setHopDiem] = useState<number | null>(null);
  const neoDiem = useRef<HTMLElement | null>(null);
  /* MOCKUP-1111 màn 3: lớp chọn ở dải nhóm (khoá nhóm gợi ý) · em đã bấm "Đổi lớp" riêng. */
  const [lopNhom, setLopNhom] = useState<Partial<Record<'len' | 'lai' | 'cn' | 'cho', number | null>>>({});
  const [doiLopRieng, setDoiLopRieng] = useState<ReadonlySet<number>>(new Set());
  /* GVCN: một nhận xét chung cho các em đã chọn (ghi vào ô Nhận xét từng em, lưu bằng "Lưu nhận xét · n em"). */
  const [nxChung, setNxChung] = useState('');
  const [ap, setAp] = useState(AP_TRONG);
  /* Bỏ hết lựa chọn (ô dòng, "Chọn tất cả", tick nhóm, sau Chốt / Lưu nháp) → thanh Áp về trống (như `duyet/HopChoDuyet.tsx`): lần chọn sau không mang giá trị cũ. */
  useEffect(() => { if (!chon.size) setAp(AP_TRONG); }, [chon.size]);
  /* Lỗi 4: chữ đã gửi lưu — chỉ bỏ khỏi `nhanXet` khi máy chủ đã trả đúng chữ đó VÀ ô vẫn là chữ đó (gõ thêm lúc đang lưu thì giữ). */
  const nxDaGui = useRef(new Map<number, string>());
  useEffect(() => {
    if (!kh.data || !nxDaGui.current.size) return;
    const may = new Map(kh.data.students.map((e) => [e.id, e.nhanXet ?? null]));
    const gui = nxDaGui.current;
    setNhanXet((m) => {
      const n = { ...m };
      for (const [id, v] of gui) if (may.get(id) === (v.trim() || null)) { if (n[id] === v) delete n[id]; gui.delete(id); }
      return n;
    });
  }, [kh.data]);
  /* Lỗi b (nâng cấp 25/11): bấm số "n em chờ chọn lớp / cần sửa / chưa có hướng" ở chân → lọc ĐÚNG các em lúc bấm (không nhảy khi sửa xong từng em) + con trỏ vào ô đầu. */
  /* Đợt 57a: mốc bản nhận xét vừa lưu ở trang này (lần lưu kế không tự đụng 409 khi trang chưa kịp vẽ lại). */
  const lucNx = useRef(new Map<number, string>());
  const [locTam, setLocTam] = useState<{ k: string; nhan: string; ids: ReadonlySet<number> } | null>(null);

  /* OV-10b: TVV / CX / Admin chỉ đọc lộ trình ĐÃ CHỐT — nháp của Quản lý không hiện. */
  const d = useMemo(() => (kh.data && theoVai ? { ...kh.data, students: kh.data.students.map((e) => ({ ...e, nhap: null })) } : kh.data), [kh.data, theoVai]);
  /* Lối vào từ hồ sơ HV: em chọn sẵn + cuộn tới dòng. */
  useEffect(() => {
    if (!d || emMo === null) return;
    if (d.coTheRaLenh && d.students.some((s) => s.id === emMo && !s.lenh)) setChon(new Set([emMo]));
    requestAnimationFrame(() => document.getElementById(`ck-em-${emMo}`)?.scrollIntoView({ block: 'center' }));
    onDaMoEm();
  }, [d, emMo]); // eslint-disable-line react-hooks/exhaustive-deps

  /* Không mất phần đang sửa: số em có thay đổi chưa lưu (hướng / lớp / Kỳ vọng / nhận xét) — ‹, link, Back, đổi tài khoản hỏi một lần (CHAN-ROI-NHAP-2). */
  const soDoi = new Set([...Object.keys(sua).filter((k) => Object.keys(sua[Number(k)]).some((x) => x !== 'mo')).map(Number), ...nxKhac(kh.data?.students ?? [], nhanXet, nxDaGui.current).map((e) => e.id)]).size;
  useChanRoiNhap(soDoi > 0, t('Thay đổi lộ trình của {n} HV chưa lưu — rời đi sẽ mất.', { n: soDoi }), panel ? conTrongPanel : conTrongCuoiKhoa);
  const dauThe = cachXem && <div data-khong-che="" className="border-b px-4 py-2.5" style={{ borderColor: 'var(--line)' }}>{cachXem}</div>;
  const trongKhung = (nd: ReactNode) => (panel ? <KhungPanel tieuDe={t('Chốt lộ trình')} onDong={panel.onDong}>{nd}</KhungPanel> : <section className="card overflow-clip">{dauThe}<div className="p-4">{nd}</div></section>);
  /* N287: việc Chốt lộ trình giao cho người không chốt được — nói ai chốt, không hộp lỗi. */
  if (panel && kh.error?.status === 403) return (
    <KhungPanel tieuDe={t('Chốt lộ trình')} dau={{ dong2: panel.maLop ? [panel.maLop] : [] }} onDong={panel.onDong}>
      <p className="text-sm text-dim" role="status">{t('Chỉ Head / Quản trị chốt lộ trình của lớp.')}</p>
    </KhungPanel>
  );
  if (kh.error) return trongKhung(<ErrorState message={kh.error.message} hint={kh.error.hint} status={kh.error.status} onRetry={kh.reload} />);
  if (kh.loading || !d) return trongKhung(<Skeleton rows={8} />);

  const h = homNay ?? '';
  const laQl = d.coTheRaLenh;
  const laGvcn = d.laGvcn;
  const ma = d.from.programmeCode;
  const ke = ma ? NORMAL_LADDER[ma] ?? null : null;
  const tenKe = ke === 'FT' ? 'FT' : ke;
  const moc = d.tuanCuoiKhoa ? mocLoTrinh(d.tuanCuoiKhoa) : null;
  /* N335: tuần điền sẵn theo hướng của dòng — Lên FT sau tuần MT0, hướng khác tuần sau Final. */
  const tuanMac = (huong: ChonHuong) => tuanVaoLopMacDinh({ ma, huong, tuanFinal: d.tuanCuoiKhoa, tuanChon: d.tuanChon });
  const ungVien = [...d.candidates, ...lopMoiTam.filter((m) => !d.candidates.some((c) => c.id === m.id))];
  const lopCua = new Map([...ungVien, ...lopKhac].map((c) => [c.id, c]));
  const kvTen = ma ? KY_VONG_DAU_RA[ma] : undefined;

  /** Gốc của dòng: lệnh đã chốt › nháp › gợi ý máy theo Final (mặc định hiển nhiên, chưa lưu). */
  const goc = (e: Em): Dong => {
    const l = e.lenh ?? e.nhap ?? null;
    const g = e.cuoiKhoa?.goiY;
    const huong: ChonHuong = l ? chonCua(l.huong) : g?.huong === 'hoc_lai' ? 'hoc_lai' : g?.huong === 'len' ? (ke && ke !== 'FT' ? 'len_lop' : 'fast_track') : '';
    const tg = l?.mucTieu != null ? tachMucTieu(l.mucTieu) : null;
    const c = e.kqdr?.chot;
    return {
      huong, quayLai: l ? l.huong !== 'dung_hoc' : true, lop: l?.lopDichId ?? null, tuan: l?.tuan ?? tuanMac(huong),
      lyDo: (e.lenh ? e.lenh.lyDo : e.nhap?.ghiChu) ?? '', target: tg?.target != null ? fmtBand(tg.target) : '', kck: !!tg?.kck, xemLai: l?.ngayXemLai ?? '',
      kv: c ? { dat: c.dat, nn: c.nguyenNhan, mon: c.mon, phuongAn: c.ghiChu ?? '' } : null,
    };
  };
  /** Đổi hướng mà chưa ai chọn tuần khác tuần điền sẵn → tuần theo hướng mới. */
  const dongCua = (e: Em): Dong => {
    const s = sua[e.id] ?? {}; const g = goc(e);
    const tuan = s.huong !== undefined && g.tuan === tuanMac(g.huong) ? tuanMac(s.huong) : g.tuan;
    return { ...g, tuan, ...s, kv: s.kv !== undefined ? s.kv : g.kv };
  };
  /** Dòng đã chốt đang khoá (không đang "Sửa"). */
  const khoa = (e: Em) => !!e.lenh && !sua[e.id]?.mo;
  const mucTieuCua = (e: Em, x: Dong): MucTieuLenh | null => (x.huong !== 'fast_track' ? null
    : x.target.trim() || x.kck ? ghepMucTieu(x.target.trim() ? Number(x.target.replace(',', '.')) : null, x.kck) : e.target != null || e.kck ? ghepMucTieu(e.target, e.kck) : null);
  const kiem = (e: Em, x: Dong): string | null => {
    const hl = huongLenh(x);
    if (!hl) return null;
    const dich = x.lop ? lopCua.get(x.lop) : null;
    /* Đợt 24 mục 9: cùng câu + cùng ngoại lệ (quyết định cũ giữ nguyên lớp đến) với máy chủ (`raLenh`) — báo ngay ở dòng, không tới hộp giao việc. */
    if (dich?.chotDuoc === false && e.lenh?.lopDichId !== x.lop) return t('Lớp {ma} ở chi nhánh khác — cần Head chi nhánh đó hoặc Quản trị chốt HV này.', { ma: dich.code });
    return kiemDongLenh({
      huong: hl, lopDichId: x.lop, lopDichFt: !!dich?.ft, nguonFt: false, tuan: x.tuan || null, homNay: h, lyDo: x.lyDo || null,
      khacGoiY: khacGoiY(hl, e.cuoiKhoa?.goiY), mucTieu: mucTieuCua(e, x), ngayXemLai: x.xemLai || null,
    });
  };
  /** Lệnh cần gửi: dòng không khoá, có hướng, khác bản đã lưu (lệnh) — dòng từ nháp / gợi ý luôn là chưa chốt. */
  const doiLenh = (e: Em, x: Dong) => {
    if (khoa(e) || !huongLenh(x)) return false;
    const l = e.lenh;
    if (!l) return true;
    return huongLenh(x) !== l.huong || x.lop !== (l.lopDichId ?? null) || x.tuan !== l.tuan || (x.lyDo || null) !== (l.lyDo || null)
      || (x.huong === 'fast_track' && JSON.stringify(mucTieuCua(e, x)) !== JSON.stringify(l.mucTieu)) || (x.xemLai || null) !== (l.ngayXemLai || null);
  };
  /** Kỳ vọng mở: em đã có lệnh Lên FT (máy chủ chỉ trả `kqdr` khi đó) + Hướng đang chọn vẫn là Lên FT + MT0 đủ band hoặc quá hạn (N22 ②). */
  const kvMo = (e: Em, x: Dong) => x.huong === 'fast_track' && !!e.kqdr && (!!e.kqdr.mt0 || e.kqdr.moTay) && d.coTheChotKq;
  const doiKv = (e: Em, x: Dong) => kvMo(e, x) && !!x.kv && JSON.stringify(x.kv) !== JSON.stringify(goc(e).kv);
  const kvLoi = (x: Dong): string | null => (!x.kv || x.kv.dat ? null : !x.kv.nn ? 'Chọn nguyên nhân' : x.kv.nn === 'trung_tam' && !x.kv.mon.length ? 'Chọn kỹ năng'
    : x.kv.nn === 'hoc_sinh' && !x.kv.phuongAn.trim() ? 'Ghi phương án' : null);

  const ds = d.students;
  const dongs = ds.map((e) => { const x = dongCua(e); return { e, x, sai: kiem(e, x) ?? (doiKv(e, x) ? kvLoi(x) : null), lenh: doiLenh(e, x), kv: doiKv(e, x) }; });
  const guiDuoc = dongs.filter((r) => (r.lenh || r.kv) && !r.sai);
  const seChot = locSeChot(guiDuoc, chon);
  const coBac = (e: Em, x: Dong) => (e.bacYThuc ?? 0) > 0 && ['len_lop', 'hoc_lai', 'fast_track'].includes(huongLenh(x) ?? '');
  /* Dòng QL đã sửa mà chưa gửi được: lý do hiện ngay dưới ô Hướng (trừ "chọn lớp" — đếm riêng "chờ chọn lớp"; "Ghi lý do ngắn" đã hiện ở ô Lý do). */
  const canSua = new Map(dongs.filter((r) => (r.lenh || r.kv) && r.sai && r.sai !== 'Chọn lớp chuyển đến' && sua[r.e.id]).map((r) => [r.e.id, r.sai!]));
  const laChoLop = (r: (typeof dongs)[number]) => !khoa(r.e) && !!r.x.huong && r.x.huong !== 'dung' && !r.x.lop;
  const daChot = ds.filter((e) => e.lenh).length;
  const conBanGiao = (e: Em) => !!e.lenh && coPhieu(e.lenh.huong) && !e.lenh.banGiao.xacNhan;
  const khop = (e: Em) => (locTam ? locTam.ids.has(e.id) : loc === 'chua-chot' ? !e.lenh : loc === 'con-ban-giao' ? conBanGiao(e) : loc === 'loi' ? !!loi[e.id] : true);
  const hien = dongs.filter((r) => khop(r.e));
  /* Dòng đã chốt Lên FT vẫn chọn được để áp Kỳ vọng FT (thanh Áp chỉ đổi Kỳ vọng ở dòng khoá). */
  /* N236 (thay "ô tick ở mọi vai" 11/11): ô tick chỉ khi có thao tác cho HV đã chọn — QL theo luật cũ (dòng đã chốt chỉ còn Kỳ vọng); GVCN ghi cùng nhận xét; vai khác (TVV…) không ô. */
  const chonDuoc = (e: Em) => (laQl ? !khoa(e) || kvMo(e, dongCua(e)) : laGvcn);
  const doi = (sid: number, p: Sua) => {
    if (p.huong !== undefined) loiTuan.current.delete(sid);
    /* Bỏ Lên FT → bỏ Kỳ vọng đang sửa (không gửi theo lô). */
    setSua((m) => { const n = { ...m[sid], ...p }; if (p.huong !== undefined && p.huong !== 'fast_track') delete n.kv; return { ...m, [sid]: n }; });
    setLoi((m) => { if (!(sid in m)) return m; const { [sid]: _, ...con } = m; return con; });
    setNhac((n) => (n?.id === sid ? null : n));
  };
  /* Panel ở Công việc: báo danh sách bên trái tải lại ngay (số "n em" của dòng việc) — một lần, qua đường `onDaLam` có sẵn. */
  const lamMoi = () => { invalidate('/classes'); invalidate('/my-work'); invalidate('/hoc-vien-lop'); kh.reload(); panel?.onDone?.(); };

  /* ------------------------------------------------------------------ nhóm chọn + thanh áp */
  const NHOM: { k: ChonHuong; nhan: string }[] = [
    ...(ke && ke !== 'FT' ? [{ k: 'len_lop' as const, nhan: t('Lên {ke}', { ke: tenKe ?? '' }) }] : []), { k: 'fast_track', nhan: t('Lên FT') },
    { k: 'hoc_lai', nhan: t('Học lại') }, { k: 'dung', nhan: t('Tạm dừng / Kết thúc học') }, { k: '', nhan: t('Chưa có hướng') },
  ];
  const demNhom = NHOM.map((n) => ({ ...n, so: dongs.filter((r) => r.x.huong === n.k && !khoa(r.e)).length })).filter((n) => n.so);
  const chonNhom = (k: ChonHuong) => setChon(new Set(dongs.filter((r) => r.x.huong === k && !khoa(r.e)).map((r) => r.e.id)));
  const dsChon = dongs.filter((r) => chon.has(r.e.id));
  const tatCaFt = dsChon.length > 0 && dsChon.every((r) => r.x.huong === 'fast_track');
  /* 43b: ô áp chung đọc giá trị CHUNG của các HV đã tích còn sửa được; khác Bước tiếp thì Lớp mới, Tuần khoá. */
  const dsAp = dsChon.filter((r) => !khoa(r.e));
  const huongAp = huongChung(dsAp.map((r) => r.x.huong));
  const chungAp = <T,>(lay: (x: Dong) => T): T | null => (dsAp.length && dsAp.every((r) => lay(r.x) === lay(dsAp[0].x)) ? lay(dsAp[0].x) : null);
  const lopChung = chungAp((x) => x.lop), tuanChung = chungAp((x) => x.tuan) ?? '';
  /* Lỗi 2: chỉ áp Ô VỪA ĐỔI (`p`) — đổi Tuần không ghi lại Hướng / Lớp các em đã sửa tay; đổi Hướng thì bỏ lớp không còn hợp (phụ thuộc thật). */
  const apCho = (a: typeof ap, p0: Partial<typeof ap>) => {
    for (const r of dsChon) {
      const p: Sua = {};
      if ('kv' in p0 && a.kv && tatCaFt && kvMo(r.e, r.x)) {
        const mon = a.kv.dat ? [] : r.e.kqdr?.goiY?.monTruot ?? r.x.kv?.mon ?? [];
        p.kv = { dat: a.kv.dat, nn: a.kv.dat ? null : a.kv.nn, mon, phuongAn: r.x.kv?.phuongAn ?? '' };
      }
      if (!khoa(r.e)) {   // dòng đã chốt: chỉ Kỳ vọng
        /* 43b: ô Lớp mới chỉ mở khi mọi HV đã tích cùng Bước tiếp → không còn phải gán kèm hướng (PTA rà #2144 ③). */
        Object.assign(p, suaApChung(p0, r.x, (id) => lopTheoHuong([...ungVien, ...lopKhac], r.x.huong, ma, ke).some((c) => c.id === id)), p0.huong ? { quayLai: a.quayLai } : {});
      }
      if (Object.keys(p).length) doi(r.e.id, p);
    }
    setTam(false);
  };
  /* N50 (7): ô áp chung / nhóm (cả lớp) chỉ lớp cùng chi nhánh; ô lớp của từng em có thêm chi nhánh khác (cuối danh sách). */
  const cungCn = ungVien.filter((c) => c.branchId === d.from.branchId);
  const lopAp = lopTheoHuong(cungCn, huongAp, ma, ke);

  /* ------------------------------------------------------------------ lưu */
  const ketThuc = (ok: number[], failed: { studentId: number; message: string }[], loai: 'chot' | 'nhap' = 'chot', giao = 0, luot?: LuotChot) => {
    setLoi(Object.fromEntries(failed.map((f) => [f.studentId, f.message])));
    setSua((m) => { const n = { ...m }; for (const id of ok) delete n[id]; return n; });
    if (loai === 'chot' || failed.length) setChon(new Set(failed.map((f) => f.studentId)));   // Lưu nháp xong giữ ô tích — bấm Chốt tiếp được ngay
    setLocTam(null);
    setKetQua({ ok: luot ? luot.ok.length : ok.length, loi: failed.length, loai, giao, luot });
    if (failed.length) setLoc('loi');
    lamMoi();
  };
  /* DUONG-LUI-2 (P1-09), Đợt 22b: chốt có Hoàn tác → không hỏi lại trước khi chốt. Rà PTA ③: mọi bản ghi của lần chốt hoàn tác MỘT lời gọi (tất cả hoặc không). */
  const khoaToast = `chot-${classId}`;
  const hoanTacLuot = async (l: LuotChot) => {
    setBusy(true);
    try {
      await api.post(`/classes/${classId}/hoan-tac-chuyen-ngay`, { dao: l.dao });
      setSua((m) => ({ ...l.sua, ...m }));
      setKetQua(null);
      setLuotBo(l.dao.join());
      invalidate('/cases');
      toast.push('ok', l.ngay ? t('Đã hoàn tác — HV về lại {lop}', { lop: d.from.code }) : t('Đã hoàn tác'), { key: khoaToast });
      return true;
    } catch (e: any) { toast.push('error', e.message); return false; } finally { setBusy(false); lamMoi(); }
  };
  /** 43c: khung việc vừa giao đè lên trang nên bảng ở dưới giữ nguyên. Trong panel Công việc khung thay chỗ panel: còn dòng khác đang sửa thì không rời đi, bấm "Xem việc" mới mở. */
  const moViec = (chu: string, so: number, l: LuotChot) => (!panel || !dongs.some((r) => (r.lenh || r.kv) && sua[r.e.id] && !l.ok.includes(r.e.id)))
    && moVuaSinh(l.viecSinh, { chu, so, hoan: () => hoanTacLuot(l), tai: !!panel, dong: panel?.onDong });
  /** Đợt 57a: chốt xong MỘT dòng — các dòng khác (ô tích, phần đang sửa, lỗi) giữ nguyên; Hoàn tác chỉ lượt này. */
  const xongMot = (id: number, hong: string | undefined, giao: number, luot: LuotChot) => {
    const bo = <T,>(m: Record<number, T>) => { const { [id]: _, ...con } = m; return con; };
    setLoi((m) => (hong ? { ...m, [id]: hong } : bo(m)));
    if (!hong) {
      setSua(bo); setChon((c) => new Set([...c].filter((x) => x !== id))); setKetQua(null);
      const chu = kemGiao(t('Đã chốt · {ten}', { ten: ds.find((e) => e.id === id)?.fullName ?? '' }), giao);
      if (!moViec(chu, giao, luot)) toast.hoanTac(chu, () => void hoanTacLuot(luot), { key: khoaToast, phu: luot.viecSinh?.length ? { nhan: t('Xem việc'), onBam: () => { moVuaSinh(luot.viecSinh, { chu, so: giao, tai: true }); } } : undefined });
    }
    lamMoi();
  };
  /** N367: `giao` = trả lời từ hộp báo giao việc ("Chỉ chốt" = false; cả lượt hỏng → ném lại cho hộp hiện). Trống = chưa hỏi. `mot` = nút Chốt ở dòng của HV (không phải "Thử lại"). */
  const chot = async (chiEm?: number[], giao?: boolean, mot?: boolean): Promise<void> => {
    const nhom = chiEm ? guiDuoc.filter((r) => chiEm.includes(r.e.id)) : seChot;
    if (!nhom.length) return;
    /* HV chưa có quyết định (sửa quyết định cũ giữ phiếu như trước, không qua hộp) — cùng thứ tự gửi: cả lô, rồi từng HV chuyển ngay / chi nhánh khác. */
    const rieng0 = (r: (typeof nhom)[number]) => { const c = r.x.lop ? lopCua.get(r.x.lop) : null; return laChuyenNgay(r.x.tuan, h) || (!!c && c.branchId !== d.from.branchId); };
    const moi = nhom.filter((r) => r.lenh && !r.e.lenh);
    const dongs = [...moi.filter((r) => !rieng0(r)), ...moi.filter(rieng0)].map((r) => ({ sid: r.e.id, huong: huongLenh(r.x)!, tuan: r.x.tuan, lop: r.x.lop ? lopCua.get(r.x.lop) ?? null : null }));
    const viec = d.nguonGiao ? viecChotLop(d.nguonGiao, dongs, h, giao !== false) : [];
    if (viec.length && giao === undefined) {
      hop.mo({ tieuDe: t('Chốt {n} HV và giao {k} việc', { n: nhom.length, k: viec.length }), viec, tin: d.nguonGiao ? tinChotLop(d.nguonGiao, dongs, h) : [], chi: t('Chỉ chốt'), chinh: t('Chốt và giao việc'), luu: (g) => chot(chiEm, g, mot) });
      return;
    }
    const laNgay = (r: (typeof nhom)[number]) => !!r.lenh && laChuyenNgay(r.x.tuan, h);
    /* N50 (7) (rà PTA ①): lớp chi nhánh khác chỉ ở ô lớp của một em — gửi riêng em đó, đánh dấu `khacChiNhanh` (máy chủ chặn lô). */
    const khacCn = (r: (typeof nhom)[number]) => { const c = r.x.lop ? lopCua.get(r.x.lop) : null; return !!c && c.branchId !== d.from.branchId; };
    const kvDong = (r: (typeof nhom)[number]) => ({ sid: r.e.id, dat: r.x.kv!.dat, nguyenNhan: r.x.kv!.nn, mon: r.x.kv!.mon, lyDo: r.x.kv!.phuongAn.trim() || null });
    setBusy(true);
    try {
      const dongLenh = (r: (typeof nhom)[number]) => ({
        studentId: r.e.id, huong: huongLenh(r.x), toClassId: canLopDich(huongLenh(r.x)!) ? r.x.lop : null, tuan: r.x.tuan || null,
        mucTieu: mucTieuCua(r.e, r.x), ngayXemLai: r.x.huong === 'dung' && r.x.quayLai ? r.x.xemLai || null : null, lyDo: r.x.lyDo.trim() || null,
        /* Không tích → không gửi: máy chủ giữ cờ của lệnh đang chờ (đặt ở Chuyển lớp một em). */
        ...((resetBac && soBac) || (sua[r.e.id]?.reset && coBac(r.e, r.x)) ? { resetBac: true } : {}),
        ...(khacCn(r) ? { khacChiNhanh: true } : {}),
        ...(giao === false && !r.e.lenh ? { banGiao: false } : {}),
      });
      const coLenh = nhom.filter((r) => r.lenh);
      /* "Ngay hôm nay" và em sang chi nhánh khác: mỗi em một lời gọi (Netlify 10 s); em chuyển ngay gửi KÈM Kỳ vọng — cùng giao dịch + ảnh chụp Hoàn tác (rà PTA ②). */
      const rieng = coLenh.filter((r) => laNgay(r) || khacCn(r));
      const lo = coLenh.filter((r) => !rieng.includes(r));
      const url = `/classes/${classId}/transition`;
      const kqLo = await guiTheoLo(url, null, Math.max(lo.length, 1), setTienDo, lo.map(dongLenh));
      const kqRieng = await guiTheoLo(url, null, LO_CHUYEN_NGAY_THUONG, setTienDo, rieng.map(dongLenh),
        (phan) => ({ kyVong: rieng.filter((r) => laNgay(r) && r.kv && phan.some((x) => x.studentId === r.e.id)).map(kvDong) }));
      const kq = { ok: [...kqLo.ok, ...kqRieng.ok], failed: [...kqLo.failed, ...kqRieng.failed], daChuyen: [...kqLo.daChuyen, ...kqRieng.daChuyen], dao: [...kqLo.dao, ...kqRieng.dao], viecSinh: [...kqLo.viecSinh, ...kqRieng.viecSinh] };
      const kv = nhom.filter((r) => r.kv && !laNgay(r) && !kq.failed.some((f) => f.studentId === r.e.id));
      const ok = [...kq.ok], failed = [...kq.failed];
      /* Kỳ vọng từng em (máy chủ chốt cả lô trong một tx — một em lỗi không được làm hỏng em khác). */
      /* VH3 #5: mỗi lần lưu trả bản ghi đảo `dao` — vào nút Hoàn tác chung của lượt; Case máy tạo chưa ghi nhận huỷ theo, Case đã ghi nhận giữ (báo). */
      const daoKv: number[] = [];
      let huyKv = 0;
      const luuYKv: string[] = [];
      for (const r of kv) {
        try {
          const x: { dao?: number; huyCase?: number; luuY?: string | null } = await api.put(`/classes/${classId}/ky-vong`, { dong: [kvDong(r)] });
          if (x?.dao) daoKv.push(x.dao);
          huyKv += x?.huyCase ?? 0;
          if (x?.luuY) luuYKv.push(x.luuY);
          if (!ok.includes(r.e.id)) ok.push(r.e.id);
        } catch (e: any) { failed.push({ studentId: r.e.id, message: e.message }); const i = ok.indexOf(r.e.id); if (i >= 0) ok.splice(i, 1); }
      }
      for (const c of luuYKv) toast.push('info', dich(c));
      if (kv.length || rieng.some((r) => r.kv)) invalidate('/cases');
      if (giao !== undefined && !ok.length && failed.length && !kq.dao.length) {   // hộp ở lại; lý do từng HV vẫn ghi ở dòng của HV
        setLoi((m) => ({ ...(mot ? m : {}), ...Object.fromEntries(failed.map((f) => [f.studentId, f.message])) }));
        throw new Error(failed[0].message);
      }
      /* "Thử lại n HV" là phần còn lại của cùng lượt → gộp vào lượt trước, vẫn một nút. */
      const cu = chiEm && !mot && ketQua?.luot;
      const luot: LuotChot = { ok: [...new Set([...(cu ? cu.ok : []), ...ok])], dao: [...(cu ? cu.dao : []), ...kq.dao, ...daoKv], ngay: !!(cu && cu.ngay) || kq.daChuyen.length > 0, huyKv: (cu ? cu.huyKv : 0) + huyKv,
        sua: { ...(cu ? cu.sua : {}), ...Object.fromEntries(moi.filter((r) => ok.includes(r.e.id) && sua[r.e.id]).map((r) => [r.e.id, sua[r.e.id]])) },
        viecSinh: [...new Map([...((cu && cu.viecSinh) || []), ...kq.viecSinh].map((v) => [khoaViecSinh(v), v])).values()] };
      if (mot) xongMot(nhom[0].e.id, failed[0]?.message, viec.length, luot);
      else {
        const so = failed.length ? 0 : viec.length;
        ketThuc(ok, failed, 'chot', so, luot);
        /* HV lỗi: dải kết quả và lý do ở dòng vẫn ở dưới khung. */
        moViec(kemGiao(t('Đã chốt {n} HV', { n: luot.ok.length }), so), cu ? 0 : so, luot);
      }
    } catch (e: any) { if (giao !== undefined) throw e; toast.push('error', e.message); } finally { setBusy(false); setTienDo(null); }
  };
  /** Đợt 61: gõ tuần đã qua hoặc không đọc được → nói đúng lý do ngay ở ô, giữ tới khi gõ lại; bấm Chốt cũng nhắc câu này, không nhắc "Chọn tuần". */
  const baoTuan = (id: number, l: string | null) => { if (l) { loiTuan.current.set(id, l); setNhac({ id, o: 'tuan', chu: l }); } else { loiTuan.current.delete(id); setNhac((n) => (n?.id === id && n.o === 'tuan' ? null : n)); } };
  /** Nút Chốt ở dòng (Đợt 57a): đủ ô thì chốt đúng HV đó, thiếu thì nhắc tại ô thiếu + con trỏ vào ô. */
  const chotDong = ({ e, x, sai, lenh, kv }: (typeof dongs)[number]) => {
    const thieu = thieuDeChot({ huong: x.huong, sai, doi: lenh || kv });
    setNhac(thieu && { id: e.id, ...thieu, ...(thieu.o === 'tuan' && loiTuan.current.has(e.id) ? { chu: loiTuan.current.get(e.id)! } : {}) });
    if (!thieu) { void chot([e.id], undefined, true); return; }
    requestAnimationFrame(() => document.querySelector<HTMLElement>(`#ck-em-${e.id} [data-o="${thieu.o}"] :is(select, input:not([type="checkbox"]))`)?.focus());
  };
  /** `chiEm`: "Thử lại n em" sau lần lưu nháp lỗi một phần — chỉ gửi lại em lỗi, em đã lưu không gửi lại. */
  const luuNhap = async (chiEm?: number[]) => {
    const trong = (r: (typeof dongs)[number]) => !chiEm || chiEm.includes(r.e.id);
    const nhap = dongs.filter((r) => trong(r) && !r.e.lenh && !khoa(r.e) && sua[r.e.id] && huongLenh(r.x));
    const xoa = dongs.filter((r) => trong(r) && !r.e.lenh && r.e.nhap && sua[r.e.id] && !r.x.huong);
    if (!nhap.length && !xoa.length) { toast.push('info', t('Chưa có thay đổi để lưu nháp')); return; }
    setBusy(true);
    try {
      const r: { ok: number[]; failed: { studentId: number; message: string }[] } = nhap.length ? await api.put(`/classes/${classId}/lo-trinh-nhap`, {
        items: nhap.map((x) => ({ studentId: x.e.id, huong: huongLenh(x.x), toClassId: canLopDich(huongLenh(x.x)!) ? x.x.lop : null, tuan: x.x.tuan || null,
          mucTieu: mucTieuCua(x.e, x.x), ngayXemLai: x.x.xemLai || null, ghiChu: x.x.lyDo.trim() || null })),
      }) : { ok: [], failed: [] };
      /* Lỗi 3: xoá nháp từng em có try riêng (như vòng Kỳ vọng ở `chot`) — một em lỗi không chặn `ketThuc` / tải lại của em khác. */
      for (const x of xoa) {
        try { await api.del(`/classes/${classId}/lo-trinh-nhap/${x.e.id}`); r.ok.push(x.e.id); }
        catch (e: any) { r.failed.push({ studentId: x.e.id, message: e instanceof ApiError ? e.message : t('Mất kết nối, chưa lưu. Kiểm tra mạng rồi bấm Thử lại.') }); }
      }
      toast.push(r.failed.length ? 'error' : 'ok', `${t('Đã lưu nháp')} ${t('{n} HV', { n: r.ok.length })}${r.failed.length ? ` · ${t('{n} HV chưa lưu — xem lý do ở dòng', { n: r.failed.length })}` : ''}`);
      ketThuc(r.ok, r.failed, 'nhap');
      if (!r.failed.length) setKetQua(null);
    } catch (e: any) { toast.push('error', e.message); } finally { setBusy(false); }
  };
  const huyQuyetDinh = async () => {
    if (!huy) return;
    const em = huy.em;
    setBusy(true);
    /* B2-02: lý do không bắt buộc (nhãn hộp nói vậy) → để trống vẫn huỷ; máy chủ nhận null. */
    const kq = await chayHangLoat('huy-lenh', [em.id], { lyDo: huy.lyDo.trim() });
    setBusy(false);
    if (kq.failed.length) { toast.push('error', kq.failed[0].message); return; }
    setHuy(null); doi(em.id, { mo: false }); setSua((m) => { const { [em.id]: _, ...con } = m; return con; }); lamMoi();
    toast.hoanTac(bangMoi ? t('Đã bỏ chốt · {ten}', { ten: em.fullName }) : t('Đã huỷ quyết định · {ten}', { ten: em.fullName }), async () => {
      const r = await hoanTacHangLoat('huy-lenh', [em.id]);
      lamMoi();
      toast.push(r.failed.length ? 'error' : 'ok', r.failed.length ? r.failed[0].message : t('Đã khôi phục quyết định'));
    }, { key: `huy-lenh-${em.id}` });
  };
  const luuNhanXet = async () => {
    /* Lỗi 4: chụp chữ gửi đi; lưu xong KHÔNG xoá cả `nhanXet` — effect `nxDaGui` bỏ từng khoá khi máy chủ trả đúng chữ đó (chữ gõ thêm lúc đang lưu còn nguyên). */
    const doiNx = nxKhac(ds, nhanXet, nxDaGui.current).map((e) => ({ e, v: nhanXet[e.id] }));
    setBusy(true);
    const hong: string[] = [];
    for (const { e, v } of doiNx) {
      try { await api.put(`/classes/${classId}/danh-gia-dau-ra/${e.id}`, { nhanXet: v, luc: e.nhanXetLuc }); nxDaGui.current.set(e.id, v); }
      catch (x: any) { hong.push(`${e.fullName}: ${x instanceof ApiError ? x.message : String(x?.message ?? x)}`); }
    }
    setBusy(false);
    if (hong.length) toast.push('error', hong.join(' · '));
    else toast.push('ok', t('Đã lưu nhận xét · {n} HV', { n: doiNx.length }));
    kh.reload();
  };
  /** Đợt 57a: lưu MỘT nhận xét (rời ô) — cùng đường và cùng kiểm `luc`; xong thay đúng dòng đó, không tải lại cả lớp. */
  const luuMotNhanXet = async (e: Em, v: string, luc?: string | null) => {
    const biet = [e.nhanXetLuc, lucNx.current.get(e.id)].filter((x) => !!x).sort().pop() ?? null;
    const r = await api.put<{ nhanXet: string | null; luc: string }>(`/classes/${classId}/danh-gia-dau-ra/${e.id}`, { nhanXet: v, luc: luc !== undefined ? luc : biet });
    lucNx.current.set(e.id, r.luc);
    kh.setData((c) => ({ ...c!, students: c!.students.map((s) => (s.id === e.id ? { ...s, nhanXet: r.nhanXet, nhanXetLuc: r.luc } : s)) }), true);
    setNhanXet((m) => { if (m[e.id] !== v) return m; const { [e.id]: _, ...con } = m; return con; });
  };
  /** Một nhận xét chung cho các HV đã tích: lưu ngay, một Hoàn tác; HV lỗi thì chữ còn trong ô. */
  const ghiNhanXetChung = async () => {
    const v = nxChung.trim(), em = ds.filter((e) => chon.has(e.id) && nhanXetKhac(e.nhanXet, v));
    const lo = async (viec: [Em, string][]) => {
      const xong: Em[] = [], hong: string[] = [];
      setBusy(true);
      for (const [e, x] of viec) { try { await luuMotNhanXet(e, x); xong.push(e); } catch (l: any) { hong.push(`${e.fullName}: ${l?.message ?? l}`); } }
      setBusy(false);
      if (hong.length) toast.push('error', hong.join(' · '));
      return xong;
    };
    setNhanXet((m) => ({ ...m, ...Object.fromEntries(em.map((e) => [e.id, v])) }));
    const xong = await lo(em.map((e) => [e, v]));
    setNxChung(''); setChon(new Set());
    if (xong.length) toast.hoanTac(t('Đã lưu nhận xét · {n} HV', { n: xong.length }), () => void lo(xong.map((e) => [e, e.nhanXet ?? ''])), { key: `nx-${classId}` });
  };

  /* ------------------------------------------------------------------ nhóm theo gợi ý Final (MOCKUP-1111 màn 3, chủ SP duyệt 11/11)
     Nhóm ≥ 2 em = dải (ô Lớp + Tuần cho cả nhóm); nhóm 1 em = nhãn nhỏ dưới tên. Nhóm theo GỢI Ý (cố định) — dòng không nhảy khi bấm chip. */
  type KhoaNhom = 'len' | 'lai' | 'cn' | 'cho';
  const THU_TU_NHOM: KhoaNhom[] = ['len', 'lai', 'cn', 'cho'];
  const nhomCua = (e: Em): KhoaNhom => { const g = e.cuoiKhoa?.goiY; return !g ? 'cho' : g.huong === 'len' ? 'len' : g.huong === 'hoc_lai' ? 'lai' : 'cn'; };
  const goiYHuong = (e: Em): ChonHuong => { const g = e.cuoiKhoa?.goiY; return g?.huong === 'hoc_lai' ? 'hoc_lai' : g?.huong === 'len' ? (ke && ke !== 'FT' ? 'len_lop' : 'fast_track') : ''; };
  const HUONG_NHOM: Record<KhoaNhom, ChonHuong> = { len: ke && ke !== 'FT' ? 'len_lop' : 'fast_track', lai: 'hoc_lai', cn: '', cho: '' };
  const TEN_NHOM: Record<KhoaNhom, string> = { len: ke && ke !== 'FT' ? t('Lên {ke}', { ke: tenKe ?? '' }) : t('Lên FT'), lai: t('Học lại {ct}', { ct: ma ?? '' }), cn: t('Head cân nhắc'), cho: t('Chờ Final') };
  const soNhom = (k: KhoaNhom) => dongs.filter((r) => nhomCua(r.e) === k).length;
  /* Chủ SP 11/11: dải chỉ khi nhóm có gợi ý bước tiếp thật (Lên … / Học lại …) — không dải "Chờ Final" / "Quản lý cân nhắc". */
  const coDai = (k: KhoaNhom) => soNhom(k) >= 2 && (k === 'len' || k === 'lai');
  /* AUDIT-1611 B3-14: ô của dải áp cho MỌI em đang chọn đúng bước của dải (cả em QL bấm tay ngoài nhóm gợi ý) — dòng không nhảy chỗ. */
  const dongNhomHuong = (k: KhoaNhom) => dongs.filter((r) => !khoa(r.e) && !!HUONG_NHOM[k] && r.x.huong === HUONG_NHOM[k]);
  const lopCuaNhom = (k: KhoaNhom): number | null => {
    if (lopNhom[k] !== undefined) return lopNhom[k] ?? null;
    const ds2 = dongNhomHuong(k); const l = ds2[0]?.x.lop ?? null;
    return l !== null && ds2.every((r) => r.x.lop === l) ? l : null;
  };
  const theoNhom = (e: Em, x: Dong) => { const k = nhomCua(e); return !bangMoi && coDai(k) && !!HUONG_NHOM[k] && x.huong === HUONG_NHOM[k] && x.lop !== null && x.lop === lopCuaNhom(k) && x.tuan === tuanNhom(k) && !doiLopRieng.has(e.id); };
  /* Lớp / tuần cho cả nhóm: áp cho mọi em trong nhóm đang chọn đúng bước của nhóm (trừ em đã "Đổi lớp" riêng). */
  const chonLopNhom = (k: KhoaNhom, id: number | null) => { setLopNhom((m) => ({ ...m, [k]: id })); for (const r of dongNhomHuong(k)) if (!doiLopRieng.has(r.e.id)) doi(r.e.id, { lop: id }); };
  const tuanNhom = (k: KhoaNhom) => { const ds2 = dongNhomHuong(k); const t0 = ds2[0]?.x.tuan ?? tuanMac(HUONG_NHOM[k]); return ds2.every((r) => r.x.tuan === t0) ? t0 : ''; };
  const chonTuanNhom = (k: KhoaNhom, v: string) => { for (const r of dongNhomHuong(k)) doi(r.e.id, { tuan: v }); };
  /* Làm điều hiển nhiên: em bấm chip trùng bước của một dải đã có lớp → ô lớp điền sẵn lớp đó (thấy ngay cạnh chip, sửa được). */
  const chonHuong = (e: Em, x: Dong, k: ChonHuong) => {
    const nhom = THU_TU_NHOM.find((g) => coDai(g) && HUONG_NHOM[g] === k && lopCuaNhom(g) !== null);
    doi(e.id, { huong: k, lop: k && nhom ? lopCuaNhom(nhom) : null });
  };
  /* ------------------------------------------------------------------ ô (khung v23 `cuoi-khoa` K1 / K3) */
  /** Điểm Cuối khoá của em: Final (thang lớp thường %) — chưa có Final thì Progress chỉ vào hộp; mốc = ngưỡng đạt của LỚP (`datFinalMon`, XM-14). */
  const diemCua = (e: Em) => {
    const c = e.cuoiKhoa;
    const coFinal = !!c?.goiY && c?.tyLe != null;
    const p = e.progress;
    const dangCham = !coFinal && !!c && c.scored > 0;
    const theoProgress = !coFinal && !dangCham && !!p && p.scored > 0;
    const monTrong = boMonLich(ma).map((skill) => ({ skill, ratio: null, dung: null, tong: null }));   // MON-CT-1311: bộ môn chương trình
    const dsMon = theoProgress ? (p!.mon?.length ? p!.mon : monTrong) : c?.mon.length ? c.mon : monTrong;
    return { coFinal, dangCham, theoProgress, dsMon, nguong: (theoProgress ? p!.nguong : c?.nguong) ?? null, mocNguong: theoProgress ? p!.mocNguong : c?.mocNguong, tyLe: coFinal ? c!.tyLe! : theoProgress ? p!.tyLe : null };
  };
  /** Kỳ vọng FT của dòng (một hàm cho ô + dòng tóm tắt): chỉ em Lên FT có `kqdr` (MT0 tạo khi chốt Lên FT). */
  const kvTrang = (e: Em, x: Dong): 'dat' | 'khong' | 'can' | 'cho' | null => {
    if (!e.kqdr || x.huong !== 'fast_track') return null;
    if (x.kv) return x.kv.dat ? 'dat' : 'khong';
    return e.kqdr.mt0 || e.kqdr.moTay ? 'can' : 'cho';
  };
  /** Vùng bấm ≥ 44 px ở 375 mà không đội chiều cao dòng (thẻ gọn như khung K3). */
  const HIT = "relative after:absolute after:inset-x-0 after:-inset-y-2.5 after:content-['']";
  const VIEN_DAT = !panel ? { color: 'rgb(var(--kq-bang-rgb))', borderColor: 'rgb(var(--kq-bang-rgb))' }   // Đợt 57a: khung v75 `text-kq-bang`, cùng màu Đạt của cả app
    : { color: 'rgb(var(--ok-rgb))', borderColor: 'rgb(var(--ok-line-rgb))' };   // DAT-XANH-LA (chủ SP 24/11): Đạt = xanh lá theo mockup v23 `.so-f.dat` (--ok / --ok-vien) — thay MK-6 xanh dương
  const NUT_DAT = panel ? 'border-ok-line text-ok' : 'border-kq-bang text-kq-bang';
  const VIEN_TRUOT = { color: 'rgb(var(--bad-rgb))', borderColor: 'rgb(var(--bad-line-rgb))' };
  /** `gon` (thẻ < 1280, khung K3): chữ màu không viền, vùng bấm vẫn ≥ 44 px ở 375. */
  const nutDiem = (e: Em, chu: ReactNode, dat: boolean | null, nhan: string, gon = false) => (
    <button type="button" aria-label={nhan} aria-expanded={hopDiem === e.id} aria-haspopup="dialog"
      className={`inline-flex items-center justify-center gap-1 rounded-md bg-transparent text-sm font-semibold tabular-nums border-0 tai-cho ${dat === null ? '[&>span]:hover:text-[color:var(--accent)]' : ''} ${gon ? `px-0.5 ${HIT}` : 'h-[30px] min-w-[72px] px-2'}`}
      style={dat === true ? { color: VIEN_DAT.color } : dat === false ? { color: VIEN_TRUOT.color } : undefined}
      onClick={(ev) => { neoDiem.current = ev.currentTarget; setHopDiem(hopDiem === e.id ? null : e.id); }}>{chu}</button>
  );
  /** Ô Final: nút "✓ 78 %" xanh / "✗ 46 %" đỏ (có dấu, không chỉ màu); chưa thi → chữ mờ, có Progress / đang chấm thì vẫn bấm xem được. */
  const oFinal = (e: Em, gon = false) => {
    const s = diemCua(e);
    const nhan = (chu: string) => t('Final {d} — xem điểm từng kỹ năng', { d: chu });
    if (s.coFinal) {
      const dat = datFinalMon(s.tyLe!, s.nguong);
      return nutDiem(e, <span className={lopMuc(mucDiemThuong(s.tyLe, s.nguong, s.mocNguong))}>{dat ? '✓' : '✗'} {chuPhanTram(s.tyLe! * 100)}</span>, dat, nhan(chuPhanTram(s.tyLe! * 100)), gon);
    }
    if (s.dangCham || s.theoProgress) return nutDiem(e, <span className="text-[13px] font-medium text-faint">{s.dangCham ? t('đang chấm') : t('chưa thi')}</span>, null, nhan(s.dangCham ? t('đang chấm') : t('chưa thi')), gon);
    return <span className="text-sm font-medium text-faint">{t('chưa thi')}</span>;   // NH9: cùng cỡ / độ đậm với "chưa thi" dạng nút
  };
  /** Ô MT0 (band): Overall đạt mốc chương trình (`goiYKyVong`, NGUONG_KY_VONG) → ✓ xanh, dưới → ✗ đỏ; chưa có điểm → tuần đang xếp (N355); không có MT0 → "—". */
  const oMt0 = (e: Em, gon = false) => {
    const k = e.kqdr;
    if (k?.mt0 && k.goiY) return nutDiem(e, `${k.goiY.dat ? '✓' : '✗'} ${b1(k.mt0.overall)}`, k.goiY.dat, t('MT0 {d} — xem điểm từng kỹ năng', { d: b1(k.mt0.overall) }), gon);
    if (k?.bands && REGULAR_SKILLS.some((s) => k.bands![s] != null)) return nutDiem(e, <span className="text-[13px] font-medium text-faint">{t('đang chấm')}</span>, null, t('MT0 đang chấm — xem điểm từng kỹ năng'), gon);
    if (e.mt0?.tuan) return <span className="text-[13px] tabular-nums text-dim">{tuanLich(e.mt0.tuan, h)}</span>;
    return <OTrong />;
  };
  const oKv = (e: Em, x: Dong) => {
    const k = kvTrang(e, x);
    return k === 'dat' ? <span className={`text-[13px] font-semibold ${panel ? 'text-ok' : 'text-kq-bang'}`}>✓ {t('Đạt')}</span>
      : k === 'khong' ? <span className="text-[13px] font-semibold text-late">✗ {t('Không đạt')}</span>
        : k === 'can' ? <span className="text-[13px] text-dim">{t('Head cân nhắc')}</span>
          : k === 'cho' ? <span className="text-[13px] text-faint">{t('Chờ MT0')}</span> : <OTrong />;
  };
  /** Hộp điểm từng kỹ năng (bậc 2, `HopNeo`): Final / Progress L R W S tô theo ngưỡng lớp · MT0 Overall + từng kỹ năng tô theo mốc chương trình. */
  const hopDiemCua = (e: Em) => {
    const s = diemCua(e);
    const k = e.kqdr;
    const mocMt0 = NGUONG_KY_VONG[ma ?? ''];
    const o = (key: string, ten: string, chu: string, dat: boolean | null, muc?: MucSo | null) => (
      <span key={key} className="grid justify-items-center gap-0.5 rounded-md border py-1.5 text-sm font-semibold tabular-nums"
        style={muc ? { color: `rgb(var(--${muc}-rgb))`, borderColor: `rgb(var(--${muc}-line-rgb))` } : dat === true ? VIEN_DAT : dat === false ? VIEN_TRUOT : { borderColor: 'var(--line)', color: 'var(--text-faint)' }}>
        <small className="text-xs font-semibold text-faint">{ten}</small>{dat === null ? O_TRONG : `${dat ? '✓' : '✗'} ${chu}`}</span>
    );
    const luot = s.theoProgress ? e.progress?.tenBai ?? 'Progress Test' : e.cuoiKhoa?.tenBai ?? 'Final';   // tên lượt tiếng Anh, giữ ở hai tiếng
    return (
      <>
        <b className="text-sm">{luot} · {e.fullName}{s.tyLe != null ? ` · ${Math.round(s.tyLe * 100)}\u00a0%` : ''}</b>
        <span className="grid grid-cols-4 gap-1.5">
          {s.dsMon.map((m) => o(m.skill, tenMonNgan(ma, m.skill), m.dung != null && m.tong != null ? `${m.dung}/${m.tong}` : `${Math.round((m.ratio ?? 0) * 100)}\u00a0%`,
            m.ratio == null ? null : datFinalMon(m.ratio, s.nguong), mucDiemThuong(m.ratio, s.nguong, s.mocNguong)))}
        </span>
        {k && (
          <>
            <span className="text-[13px] text-dim">MT0{k.mt0 ? <> · Overall <b className="tabular-nums text-[color:var(--text)]">{b1(k.mt0.overall)}</b></> : null}{mocMt0 !== undefined && <> — {t('mốc {n}', { n: fmtBand(mocMt0) })}</>}</span>
            <span className="grid grid-cols-4 gap-1.5">
              {REGULAR_SKILLS.map((sk) => { const b = k.bands?.[sk] ?? null; return o(sk, NGAN[sk], b === null ? '' : b1(b), b === null ? null : datMt0Mon(b, ma)); })}
            </span>
          </>
        )}
      </>
    );
  };
  /** Khối Kỳ vọng FT — chỉ dòng Hướng = Lên FT (N17); máy gợi ý từ MT0, chỉ QL bấm (N22 ②). Chưa mở (chờ MT0) → không khối (ô Kỳ vọng FT đã ghi "Chờ MT0"). */
  const oKyVong = (e: Em, x: Dong) => {
    if (x.huong !== 'fast_track' || !kvTen) return null;
    const k = e.kqdr;
    if (!kvMo(e, x)) return null;
    const ten = t('Kỳ vọng {kv}', { kv: kvTen });
    const nut = 'btn btn-sm min-h-[44px] !px-2.5 sm:min-h-0';
    const kv = x.kv;
    const goiDat = k!.goiY?.dat ?? null;
    const dat = (v: boolean) => doi(e.id, { kv: { dat: v, nn: v ? null : kv?.nn ?? 'trung_tam', mon: v ? [] : kv?.mon.length ? kv.mon : k!.goiY?.monTruot ?? [], phuongAn: kv?.phuongAn ?? '' } });
    const loiKv = doiKv(e, x) ? kvLoi(x) : null;
    return (
      <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px]">
        <b className="text-slate-200">{ten}</b>
        <span className="flex gap-1" role="group" aria-label={t('Kỳ vọng · {ten}', { ten: e.fullName })}>
          <button type="button" aria-pressed={kv?.dat === true} className={`${nut} ${kv?.dat === true ? NUT_DAT : ''}`} onClick={() => dat(true)}>{t('Đạt')}</button>
          {/* KY-VONG-MT0: MT0 đạt mốc → Đạt; "Không đạt" tắt có lý do (máy chủ cũng chặn). */}
          <button type="button" aria-pressed={kv?.dat === false} className={`${nut} ${kv?.dat === false ? 'border-late text-late' : ''}`} onClick={() => dat(false)}
            disabled={goiDat === true} title={goiDat === true ? t('MT0 đã đạt mốc {ct} — Kết quả đầu ra là Đạt.', { ct: ma ?? '' }) : undefined}>{t('Không đạt')}</button>
        </span>
        {!kv && goiDat !== null && <span className="text-slate-500">{t('hệ thống gợi ý: {kq}', { kq: goiDat ? t('Đạt') : t('Không đạt') })}</span>}
        {kv && !kv.dat && (
          <>
            <span className="flex flex-wrap items-center gap-1">{t('Nguyên nhân')}
              {(['trung_tam', 'hoc_sinh'] as const).map((n) => (
                <button key={n} type="button" aria-pressed={kv.nn === n} className={`${nut} ${kv.nn === n ? 'border-[color:var(--accent)] text-[color:var(--accent)]' : ''}`}
                  onClick={() => doi(e.id, { kv: { ...kv, nn: n } })}>{n === 'trung_tam' ? t('Trung tâm') : t('Học viên')}</button>
              ))}
            </span>
            {kv.nn === 'trung_tam' && (
              <>
                <span className="flex flex-wrap items-center gap-1">{t('Kỹ năng')}
                  {REGULAR_SKILLS.map((s) => (
                    <button key={s} type="button" aria-pressed={kv.mon.includes(s)} title={tenMonNgan(ma, s)}
                      className={`${nut} ${kv.mon.includes(s) ? 'border-[color:var(--accent)] text-[color:var(--accent)]' : ''}`}
                      onClick={() => doi(e.id, { kv: { ...kv, mon: kv.mon.includes(s) ? kv.mon.filter((m) => m !== s) : REGULAR_SKILLS.filter((m) => m === s || kv.mon.includes(m)) } })}>{NGAN[s]}</button>
                  ))}
                </span>
                <span className="text-slate-400">{t('→ Case + {pa} {n} buổi/kỹ năng', { pa: tenLoaiPa('tutor'), n: mocThuong().khongDatKyVong.tutor })}</span>
              </>
            )}
            {kv.nn === 'hoc_sinh' && (
              <input className={`field h-8 w-full text-[13px] ${loiKv ? 'border-late' : ''}`} placeholder={t('Phương án')} aria-label={t('Phương án · {ten}', { ten: e.fullName })}
                value={kv.phuongAn} maxLength={2000} onChange={(ev) => doi(e.id, { kv: { ...kv, phuongAn: ev.target.value } })} />
            )}
            {loiKv && <span role="alert" className="font-semibold text-late">⚠ {loiKv}</span>}
          </>
        )}
      </span>
    );
  };
  const chuHuongLenh = (l: HuongLenh) => (l === 'fast_track' ? t('Lên FT') : l === 'len_lop' ? t('Lên {ke}', { ke: tenKe ?? '' }) : l === 'hoc_lai' ? t('Học lại')
    : l === 'chuyen_lop' ? t('Chuyển lớp') : t('Tạm dừng / Kết thúc học'));
  const chuHuong = (e: Em) => chuHuongLenh(e.lenh!.huong);
  /** Bước tiếp: 4 chip một bấm, gợi ý theo Final viền đứt khi chưa chọn; bấm chip đang chọn = bỏ hướng. Đã chốt → khoá + "Sửa" (QL). */
  const oHuong = (e: Em, x: Dong) => {
    if (khoa(e)) {
      return (
        <span className="inline-flex flex-wrap items-center gap-x-2 text-sm font-semibold text-slate-100">
          <span className="-ml-0.5 inline-flex items-center gap-1"><IconKhoa />{chuHuong(e)}</span>
          {laQl && e.lenh!.huong !== 'chuyen_lop' && <button type="button" className="link min-h-[44px] border-0 bg-transparent p-0 text-[13px] sm:min-h-0" onClick={() => doi(e.id, { mo: true })}>{t('Sửa')}</button>}
          {e.lenh!.huong === 'chuyen_lop' && <span className="text-xs font-normal text-slate-500">{t('sửa ở ⋯ Chuyển lớp… của HV')}</span>}
        </span>
      );
    }
    /* NHẸ HƠN PR-5: Bước tiếp ▾ (thay 4 chip) — lựa chọn gợi ý theo Final ghi "· gợi ý"; chọn "Chưa có hướng" = bỏ hướng. */
    return oChonHuong({ value: x.huong, goi: goiYHuong(e), onChange: (k) => chonHuong(e, x, k), ariaLabel: t('Hướng · {ten}', { ten: e.fullName }), trong: bangMoi ? t('Chọn') : t('Chưa chọn') });
  };
  const oChonHuong = ({ value, goi, onChange, ariaLabel, trong }: { value: ChonHuong; goi?: ChonHuong; onChange: (k: ChonHuong) => void; ariaLabel: string; trong?: string }) => (
    <select className={`field h-9 w-full min-w-0 !py-0 text-[13px] max-sm:h-11 ${value ? '' : 'text-faint'}`} aria-label={ariaLabel} value={value} onChange={(ev) => onChange(ev.target.value as ChonHuong)}>
      <option value="">{trong ?? t('Chưa có hướng')}</option>
      {/* Ô hẹp (112 px): đang chọn thì chữ ngắn — "· gợi ý" chỉ ở lựa chọn chưa chọn, "Tạm dừng" thay "Tạm dừng / Kết thúc học" (menu vẫn đủ chữ). */}
      {NHOM.filter((n) => n.k).map((n) => <option key={n.k} value={n.k}>{n.k === value && n.k === 'dung' ? t('Tạm dừng') : n.nhan}{n.k === goi && (bangMoi || n.k !== value) ? ` · ${t('gợi ý')}` : ''}</option>)}
    </select>
  );
  /** Phần mở dưới hàng — chỉ khi cần: tạm dừng (quay lại · xem lại) · Target (Lên FT chưa có Target) · lý do / ghi chú · Kỳ vọng FT · Bỏ sửa / Huỷ quyết định. */
  const oQuayLai = (e: Em, x: Dong) => (
    <label className="inline-flex min-h-[44px] items-center gap-1.5 font-semibold text-dim sm:min-h-0"><input type="checkbox" checked={x.quayLai} onChange={(ev) => doi(e.id, { quayLai: ev.target.checked })} /> {t('Có thể quay lại học')}</label>
  );
  const oXemLai = (e: Em, x: Dong) => <OTuan tuanChon={d.tuanChon} value={x.xemLai} onChange={(v) => doi(e.id, { xemLai: v })} ariaLabel={t('Tuần xem lại · {ten}', { ten: e.fullName })} chuaChon={t('Xem lại…')} rong gon={bangMoi} baoLoi={bangMoi ? (l) => baoTuan(e.id, l) : undefined} />;
  const oDuoi = (e: Em, x: Dong) => {
    if (khoa(e) || !laQl) return null;
    const hl = huongLenh(x);
    const canLyDo = !!hl && (khacGoiY(hl, e.cuoiKhoa?.goiY) || hl === 'bao_luu' || hl === 'dung_hoc');
    const coLyDo = canLyDo || !!x.lyDo || sua[e.id]?.lyDo !== undefined;
    const canTarget = x.huong === 'fast_track' && e.target == null && !e.kck;
    const phan = [
      x.huong === 'dung' && !bangMoi && (
        <span key="dung" className="flex flex-wrap items-center gap-2 text-[13px]">
          {oQuayLai(e, x)}
          {x.quayLai && <span className="w-32">{oXemLai(e, x)}</span>}
        </span>
      ),
      canTarget && (
        <span key="target" className="flex flex-wrap items-center gap-2 text-[13px] font-semibold text-dim">Target
          <input className="field h-8 w-20 tabular-nums" inputMode="decimal" placeholder="Target" aria-label={t('Target · {ten}', { ten: e.fullName })} value={x.target} onChange={(ev) => doi(e.id, { target: ev.target.value })} />
          <OKck chon={x.kck} onChange={(v) => doi(e.id, { kck: v })} />
        </span>
      ),
      coLyDo && (
        <label key="ly-do" className="flex min-w-0 flex-[1_1_18rem] items-center gap-2 text-[13px] font-semibold text-dim">
          {canLyDo ? t('Lý do') : t('Ghi chú cho GV lớp mới')}
          <input className={`field h-8 min-w-0 flex-1 text-[13px] font-normal ${canLyDo && !x.lyDo.trim() ? 'border-late' : ''}`}
            aria-label={t('Lý do · {ten}', { ten: e.fullName })} value={x.lyDo} maxLength={2000} onChange={(ev) => doi(e.id, { lyDo: ev.target.value })} />
        </label>
      ),
      bangMoi && coBac(e, x) && <OResetBac key="bac" checked={!!sua[e.id]?.reset} onChange={(v) => doi(e.id, { reset: v })} disabled={busy} phu={t('{n} HV đang có bậc', { n: 1 })} />,
      e.lenh && !bangMoi && (
        <span key="sua" className="flex gap-3 text-[13px]">
          <button type="button" className="link min-h-[44px] border-0 bg-transparent p-0 sm:min-h-0" onClick={() => setSua((m) => { const { [e.id]: _, ...con } = m; return con; })}>{t('Bỏ sửa')}</button>
          <button type="button" className="link min-h-[44px] border-0 bg-transparent p-0 text-late sm:min-h-0" onClick={() => setHuy({ em: e, lyDo: '' })}>{t('Huỷ quyết định')}</button>
        </span>
      ),
    ].filter(Boolean);
    if (!phan.length) return null;
    return <span className="flex flex-wrap items-center gap-x-4 gap-y-2">{phan}</span>;
  };
  /** Chữ nhỏ dưới tên: GVCN · bổ trợ · khác gợi ý · nháp · ghi chú đã chốt · lỗi. NHẸ HƠN PR-5: bỏ nút thêm ghi chú (chủ SP); ghi chú cũ sửa tại dòng (XM-8). */
  const oPhu = (e: Em, x: Dong) => {
    const hl = huongLenh(x);
    const canLyDo = !!hl && (khacGoiY(hl, e.cuoiKhoa?.goiY) || hl === 'bao_luu' || hl === 'dung_hoc');
    const len = khoa(e) ? e.lenh?.huong : x.huong;
    const bo = boTroKhiLen(e.cuoiKhoa?.goiY, len === 'fast_track');
    const loiDong = loi[e.id] ?? (canSua.get(e.id) && canSua.get(e.id) !== 'Ghi lý do ngắn' ? dich(canSua.get(e.id)!) : null);
    const muc = [
      e.nhanXet && !laGvcn && !bangMoi && <span key="nx" className="min-w-0 truncate" title={`${t('GVCN')}: ${e.nhanXet}`}>{t('GVCN')}: {e.nhanXet}</span>,
      bo && (len === 'len_lop' || (len === 'fast_track' && bo.buoiMon)) && <span key="bo" className="whitespace-nowrap">{t('+ bổ trợ {n} buổi · {tuan} tuần', { n: bo.soBuoi, tuan: bo.soTuan })}</span>,
      !khoa(e) && canLyDo && !x.lyDo.trim() && !bangMoi && <span key="ly-do" className="whitespace-nowrap font-semibold text-soon">⚠ {t('Ghi lý do ngắn')}</span>,
      !e.lenh && e.nhap && laQl && <span key="nhap" className="whitespace-nowrap">{t('Nháp — chỉ Head thấy')}</span>,
      khoa(e) && e.lenh?.lyDo && <span key="gc" className="min-w-0 truncate text-faint" title={e.lenh.lyDo}>{e.lenh.lyDo}</span>,
    ].filter(Boolean);
    const loiChu = e.lenh?.loi ? t('Chưa chuyển được: {loi}', { loi: e.lenh.loi }) : null;
    if (!muc.length && !loiChu && !loiDong) return null;
    return (
      <>
        {muc.length > 0 && <span className="mt-0.5 flex min-w-0 items-center gap-2 overflow-hidden text-xs font-medium text-slate-400 max-xl:flex-wrap">{muc.flatMap((m, i) => (i ? [<span key={`c${i}`} aria-hidden className="text-faint">·</span>, m] : [m]))}</span>}
        {loiChu && <span className="mt-0.5 block text-xs font-semibold text-late">⚠ {loiChu}</span>}
        {loiDong && <span role="alert" className="mt-0.5 block text-xs font-semibold text-late">⚠ {loiDong}</span>}
      </>
    );
  };
  /** Lớp mới: em theo lớp của dải nhóm → không lặp ô lớp, rê dòng hiện "Đổi lớp" (375 luôn hiện); em ngoài dải / lệch nhóm → ô gõ tìm + tuần. */
  const oLop = (e: Em, x: Dong) => {
    const hl = huongLenh(x);
    if (!hl) return null;
    if (!canLopDich(hl)) return <span className="text-[13px] text-slate-500">{t('Không chuyển lớp')}</span>;
    if (khoa(e)) return <b className="text-[13px] font-semibold text-slate-100">{e.lenh!.lopDichMa ?? lopCua.get(e.lenh!.lopDichId ?? 0)?.code ?? O_TRONG}</b>;
    /* Em theo dải (v25): lớp / tuần thừa hưởng = chữ mờ cùng đường chữ với ô Bước tiếp, không khung; "Sửa" (hiện khi rê / tiêu điểm / cảm ứng) mở ô riêng cho em (ngoại lệ). */
    if (theoNhom(e, x)) {
      return (
        <span className="ck-ke">{lopCua.get(x.lop!)?.code}
          <button type="button" className="link min-h-[44px] border-0 bg-transparent p-0 text-[13px] invisible group-hover/hang:visible group-focus-within/hang:visible [@media(hover:none)]:visible sm:min-h-0"
            onClick={() => setDoiLopRieng((s) => new Set(s).add(e.id))}>{t('Sửa')}</button></span>
      );
    }
    const dsLop = lopTheoHuong([...ungVien, ...lopKhac], x.huong, ma, ke).map((c) => ({ id: c.id, ma: c.code, phu: `${c.programmeCode ?? 'FT'} · ${c.branchCode} · ${c.studentCount} HV` }));
    return (
      <span className="block" onFocusCapture={taiLopKhac}>
        <ChonLop ds={dsLop} value={x.lop} onChange={(id) => doi(e.id, { lop: id })} ariaLabel={t('Lớp · {ten}', { ten: e.fullName })}
          maCu={x.lop ? lopCua.get(x.lop)?.code : undefined} moLopMoi={() => setMoLop({ huong: x.huong, ganCho: e.id })} ghiChuDs={t('Chi nhánh {cn} trước, chi nhánh khác sau', { cn: d.from.branchCode })} placeholder={t('Chọn lớp')} gon />
      </span>
    );
  };
  /** Tuần bắt đầu ở lớp mới (cột riêng — khung v23): đã chốt → chữ; chưa → ô tuần của dòng ("Ngay hôm nay" đặt ở thanh áp, như cũ). */
  const oTuanDong = (e: Em, x: Dong) => {
    const hl = huongLenh(x);
    if (!hl || !canLopDich(hl)) return null;
    const ngayNay = laChuyenNgay(x.tuan, h);
    if (khoa(e)) return <span className="whitespace-nowrap text-[13px] tabular-nums text-dim">{ngayNay ? t('Ngay hôm nay · {ngay}', { ngay: ngay(x.tuan) }) : tuanLich(x.tuan, h)}</span>;
    if (laQl && theoNhom(e, x)) return <span className="ck-ke tabular-nums">{ngayNay ? t('Hôm nay') : tuanLich(x.tuan, h)}</span>;
    return <OTuan tuanChon={d.tuanChon} value={ngayNay ? '' : x.tuan} onChange={(v) => doi(e.id, { tuan: v })} ariaLabel={t('Tuần · {ten}', { ten: e.fullName })}
      chuaChon={ngayNay ? t('Hôm nay') : tuanLich(tuanMac(x.huong), h)} baoLoi={(l) => baoTuan(e.id, l)} gon />;   // ô 112 px: "Hôm nay" (tooltip / thanh Áp ghi đủ "Ngay hôm nay")
  };
  const oBanGiao = (e: Em) => {
    const l = e.lenh;
    if (!l || !coPhieu(l.huong)) return null;
    const xong = l.banGiao.xacNhan;
    const qua = !xong && !!l.banGiao.hanGvcn && h > l.banGiao.hanGvcn;
    return (
      <button type="button" className={`inline-flex items-center gap-1.5 border-0 bg-transparent p-0 text-left ${HIT}`} onClick={() => setBanGiao(l.id)}
        aria-label={t('Bàn giao · {ten}', { ten: e.fullName })}>
        <Nhan tone={xong ? 'ok' : qua ? 'late' : 'soon'}>{xong ? t('Đã bàn giao') : qua ? t('Quá hạn bàn giao') : t('Chờ bàn giao')}</Nhan>
        {/* v25: ngày hạn chỉ khi QUÁ hạn (chip đủ nghĩa, ngày chen vào ô Final ở panel 720). */}
        {qua && l.banGiao.hanGvcn && <span className="text-[12px] tabular-nums text-slate-500">{t('hạn {ngay}', { ngay: ngay(l.banGiao.hanGvcn) })}</span>}
      </button>
    );
  };
  /* N236 (chủ SP 16/12, thay S4-GD đề xuất 14): em không chọn được → không ô (chữ 🔒 đã chốt nói lý do); ô cột vẫn giữ chỗ cho tên thẳng hàng. */
  const oChon = (e: Em) => (!chonDuoc(e) ? null :
    <input type="checkbox" className="h-[18px] w-[18px] cursor-pointer" aria-label={t('Chọn {ten}', { ten: e.fullName })}
      checked={chon.has(e.id)} onChange={() => setChon((s) => { const n = new Set(s); if (n.has(e.id)) n.delete(e.id); else n.add(e.id); return n; })} />
  );
  const oChiDoc = (e: Em) => (e.lenh
    ? <span className="block"><span className="font-semibold text-slate-100">🔒 {chuHuong(e)}{e.lenh.lopDichMa ? ` · ${e.lenh.lopDichMa}` : ''}</span><span className="block text-[12px] tabular-nums text-slate-500">{tuanLich(e.lenh.tuan, h)}</span></span>
    : <span className="text-slate-500">{t('Head chưa chốt')}</span>);
  const oNhanXet = (e: Em) => (laGvcn
    ? <input className="field w-full" placeholder={t('Nhận xét')} aria-label={t('Nhận xét · {ten}', { ten: e.fullName })} maxLength={2000}
        value={nhanXet[e.id] ?? e.nhanXet ?? ''} onChange={(ev) => setNhanXet((m) => ({ ...m, [e.id]: ev.target.value }))} />
    : <span className="text-[13px] text-slate-300">{e.nhanXet ?? <OTrong />}</span>);

  /* ------------------------------------------------------------------ đầu, công cụ, chân */
  /* Luật hạn (NHẸ HƠN): "hạn chốt dd/mm/yyyy" trong dòng meta — thường / vàng ≤ 2 ngày / đỏ + dấu khi quá hạn; không "quá hạn n ngày" ở đây. */
  const mucChot = laQl && moc && daChot < ds.length && h ? mucHan(moc.hanChot, h) : null;
  const mauChot = lopMuc(mucTienDo(daChot, ds.length, mucChot === 'qua'));
  const chipHan = mucChot && moc && (
    <span title={t('hạn chốt {ngay}', { ngay: ngay(moc.hanChot) })} className={`whitespace-nowrap ${LOP_MUC_HAN[mucChot]}`}>{mucChot === 'qua' && <DauQuaHan />}{t('Hạn {ngay}', { ngay: ngay(moc.hanChot) })}</span>);
  const nxDoi = nxKhac(ds, nhanXet, nxDaGui.current).length;

  const tomTat = (() => {
    const lenh = seChot.filter((r) => r.lenh);
    const theoLop = new Map<string, number>();
    for (const r of lenh) {
      const hl = huongLenh(r.x)!;
      const k = canLopDich(hl) ? lopCua.get(r.x.lop!)?.code ?? O_TRONG : t('Tạm dừng / Kết thúc học');
      theoLop.set(k, (theoLop.get(k) ?? 0) + 1);
    }
    const tuan = [...new Set(lenh.map((r) => r.x.tuan))];
    /* Bổ trợ / Trao đổi với PH chỉ sinh khi có lệnh gửi đi; dòng chỉ đổi Kỳ vọng chỉ tính Case Tutor (goiY null). */
    const daBao = (e: Em) => !!d.nguonGiao?.hv[e.id]?.luotDaBao?.includes(e.cuoiKhoa?.attemptId ?? 0);
    const td = tacDongChot(seChot.map((r) => ({ huong: huongLenh(r.x), daBaoPh: daBao(r.e), goiY: r.lenh ? r.e.cuoiKhoa?.goiY ?? null : null, toFt: !!(r.x.lop && lopCua.get(r.x.lop)?.ft) || r.x.huong === 'fast_track',
      kyVong: r.kv && r.x.kv ? { dat: r.x.kv.dat, nguyenNhan: r.x.kv.nn, mon: r.x.kv.mon } : null })));
    const baoPh = lenh.filter((r) => !daBao(r.e) && coBaoPhKhiChot(huongLenh(r.x)!, r.e.cuoiKhoa?.goiY ?? null)).map((r) => r.e.fullName);
    const choFinal = lenh.some((r) => !r.e.cuoiKhoa?.goiY);
    /* HV đã đủ hướng / lớp mà chưa tích thì không gửi — nói ở chân để không tưởng đã chốt cả. */
    const chuaTich = guiDuoc.length === seChot.length ? [] : seChot.length ? [t('còn {n} HV chưa tích', { n: guiDuoc.length - seChot.length })] : [t('tích HV để chốt')];
    const dong1 = [t('{n} HV sẵn sàng', { n: seChot.length || guiDuoc.length }), ...chuaTich, ...[...theoLop].map(([lop, n]) => `${n} → ${lop}`),
      ...(tuan.length === 1 ? [t('bắt đầu {tuan}', { tuan: laChuyenNgay(tuan[0], h) ? t('ngay hôm nay') : tuanLich(tuan[0], h) })] : [])].join(' · ');
    /* Chuyển ngay (Hoàn tác, không hộp hỏi — chủ SP 25/11): tên em hiện ở chân để thấy ngay trước khi bấm Chốt. */
    const tenNgay = lenh.filter((r) => laChuyenNgay(r.x.tuan, h)).map((r) => r.e.fullName);
    const dong2 = [
      ...(tenNgay.length ? [`⚠ ${t('Chuyển ngay: {ten}', { ten: tenNgay.join(', ') })}`] : []),
      ...(choFinal ? [t('Bổ trợ Final và Xét lại lộ trình tự sinh khi có Final')] : []),
      ...(td.caseBoTro ? [t('Tạo {n} Case bổ trợ Final', { n: td.caseBoTro })] : []),
      ...(td.baoPh ? [`${t('{n} việc Trao đổi với PH về kết quả Test', { n: td.baoPh })}${baoPh.length ? ` (${baoPh.join(', ')})` : ''}`] : []),
      ...(td.caseTutor ? [t('{n} Case FT · {pa}', { n: td.caseTutor, pa: tenLoaiPa('tutor') })] : []),
    ];
    /* Nâng cấp (b): số còn thiếu bấm được — lọc đúng các em đó + con trỏ vào ô cần điền đầu tiên. */
    /* Bảng mới: chỉ nói HV đang tích (dòng khác có nút Chốt tự nhắc). */
    const xet = bangMoi ? dsChon : dongs, choLop = xet.filter(laChoLop), chuaHuong = xet.filter((r) => !r.e.lenh && !r.x.huong), sua1 = [...canSua.keys()].filter((id) => !bangMoi || chon.has(id));
    const thieu = [
      choLop.length ? { k: 'cho-lop', nhan: t('{n} HV chờ chọn lớp', { n: choLop.length }), ids: choLop.map((r) => r.e.id), o: 'lop' as const } : null,
      sua1.length ? { k: 'can-sua', nhan: t('{n} HV cần sửa', { n: sua1.length }), ids: sua1, o: 'huong' as const } : null,
      chuaHuong.length ? { k: 'chua-huong', nhan: t('{n} HV chưa có hướng', { n: chuaHuong.length }), ids: chuaHuong.map((r) => r.e.id), o: 'huong' as const } : null,
    ].filter((x) => !!x);
    return { dong1, dong2, thieu };
  })();
  /** Lọc tạm theo một số thiếu ở chân, rồi đưa con trỏ vào ô Lớp / Hướng của em đầu tiên (thẻ 375: mở ô của các em đó). */
  const locThieu = (m: { k: string; nhan: string; ids: number[]; o: 'lop' | 'huong' }) => {
    const ids = new Set(m.ids);
    if (!bangMoi) setLocTam({ k: m.k, nhan: m.nhan, ids });
    if (!bang) setMoThe((s) => new Set([...s, ...ids]));
    const dau = hien.find((r) => ids.has(r.e.id)) ?? dongs.find((r) => ids.has(r.e.id));
    if (!dau) return;
    const nhanO = m.o === 'lop' ? t('Lớp · {ten}', { ten: dau.e.fullName }) : t('Hướng · {ten}', { ten: dau.e.fullName });
    requestAnimationFrame(() => requestAnimationFrame(() => {
      const o = document.querySelector<HTMLElement>(`#ck-em-${dau.e.id} [aria-label="${CSS.escape(nhanO)}"]`);
      o?.scrollIntoView({ block: 'center' }); o?.focus();
    }));
  };
  /* Nâng cấp (a) (chủ SP 25/11): nút Chốt nói tác động — "Chốt 2 em → MB BE 05 · W4 SEP"; nhiều lớp / tuần viết gọn "2 lớp" / "2 tuần" (không cắt "…"). */
  const chuChot = (() => {
    const lenh = seChot.filter((r) => r.lenh);
    if (!lenh.length) return t('Chốt · {n} HV', { n: seChot.length });
    const coLop = lenh.filter((r) => canLopDich(huongLenh(r.x)!));
    const maLop = [...new Set(coLop.map((r) => lopCua.get(r.x.lop!)?.code ?? O_TRONG))];
    const tuan = [...new Set(coLop.map((r) => r.x.tuan))];
    const khongLop = lenh.length - coLop.length;
    if (!coLop.length) return t('Chốt {n} HV · {dich}', { n: seChot.length, dich: t('Không chuyển lớp') });
    const dich = [
      maLop.length === 1 ? maLop[0] : t('{n} lớp', { n: maLop.length }),
      tuan.length === 1 ? (laChuyenNgay(tuan[0], h) ? t('Hôm nay') : tuanLich(tuan[0], h)) : t('{n} tuần', { n: tuan.length }),
      ...(khongLop ? [t('{n} HV không chuyển lớp', { n: khongLop })] : []),
    ].join(' · ');
    return t('Chốt {n} HV → {dich}', { n: seChot.length, dich });
  })();
  const soLoi = Object.keys(loi).length;
  /* N36: em có bậc > 0 sẽ mở lộ trình mới (Lên lớp / Học lại / Lên FT) ở lần chốt này → hiện ô chung. */
  const soBac = seChot.filter((r) => r.lenh && coBac(r.e, r.x)).length;

  /* QC-GAN (Q74 / Q75 / Q77): câu quy chế theo lựa chọn đang sửa — NHẸ HƠN: bỏ hàng "Quy chế" ở chân, câu vào ⓘ đầu trang. */
  const qcChot = laQl && !(soLoi && ketQua) ? quyCheChotLoTrinh({
    trungTam: dongs.some((r) => r.kv && r.x.kv && !r.x.kv.dat && r.x.kv.nn === 'trung_tam'), tutor: mocThuong().khongDatKyVong.tutor,
    khacGoiY: dongs.some((r) => r.lenh && khacGoiY(huongLenh(r.x)!, r.e.cuoiKhoa?.goiY)), hanChot: moc?.hanChot ?? null, homNay: h,
  }) : null;
  const chanTrai = laQl ? (
    soLoi && ketQua ? (
      <><b className="text-late">{t('{n} HV chưa lưu', { n: soLoi })}</b> · {ds.filter((e) => loi[e.id]).map((e) => e.fullName).join(', ')} — {t('hướng, lớp đã chọn vẫn giữ')}</>
    ) : (
      <>
        <span className="block"><b className="text-slate-100">{t('Khi chốt:')}</b> {tomTat.dong1}</span>
        {(tomTat.dong2.length > 0 || tomTat.thieu.length > 0) && (
          <span className="block text-slate-400">{[
            ...tomTat.dong2,
            /* N126 ⑭ (v25 A1): thiếu đầu tiên có ⚠ + màu cảnh báo — chân "Khi chốt" đọc ngay chỗ còn chặn. */
            ...tomTat.thieu.map((m, i) => (
              <button key={m.k} type="button" className={`link border-0 bg-transparent p-0 text-[13px] ${i ? '' : 'font-semibold'} ${HIT}`} onClick={() => locThieu(m)}
                aria-pressed={locTam?.k === m.k}>{i ? m.nhan : <span className="text-soon"><span aria-hidden>⚠ </span>{m.nhan}</span>}</button>
            )),
          ].flatMap((m, i) => (i ? [' · ', m] : [m]))}</span>
        )}
        {soBac > 0 && <OResetBac checked={resetBac} onChange={setResetBac} disabled={busy} phu={t('{n} HV đang có bậc', { n: soBac })} />}
      </>
    )
  ) : laGvcn ? (
    <><b className="text-slate-100">{t('{n} nhận xét đã sửa', { n: nxDoi })}</b></>
  ) : null;
  const chanNut = laQl ? (
    soLoi && ketQua ? (
      <>
        <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" onClick={() => { setKetQua(null); setLoc(''); }}>{t('Đóng')}</button>
        <button type="button" className="btn btn-sm btn-primary min-h-[44px] sm:min-h-0" disabled={busy} onClick={() => (ketQua.loai === 'nhap' ? luuNhap : chot)(Object.keys(loi).map(Number))}>{t('Thử lại {n} HV', { n: soLoi })}</button>
      </>
    ) : (
      <>
        <button type="button" data-nut-luu className="btn btn-sm min-h-[44px] sm:min-h-0" disabled={busy} onClick={() => luuNhap()}>{t('Lưu nháp')}</button>
        <button type="button" className="btn btn-sm btn-primary min-h-[44px] sm:min-h-0" disabled={busy || !seChot.length} onClick={() => chot()}>
          {tienDo && busy ? t('Đang chuyển… {a}/{b} HV', { a: tienDo[0], b: tienDo[1] }) : chuChot}</button>
      </>
    )
  ) : laGvcn ? (
    <button type="button" className="btn btn-sm btn-primary min-h-[44px] sm:min-h-0" disabled={busy || !nxDoi} onClick={luuNhanXet}>{t('Lưu nhận xét · {n} HV', { n: nxDoi })}</button>
  ) : null;
  /* B2-11: chốt đủ cả lớp, không còn dòng đang sửa / lỗi → không chân "Khi chốt: 0 HV sẵn sàng". */
  const xongHet = laQl && ds.length > 0 && daChot >= ds.length && !guiDuoc.length && !(soLoi && ketQua);
  const chan = chanNut && !xongHet && ds.length > 0 && <><span className="min-w-0 flex-1 text-[13px] text-slate-300">{chanTrai}</span>{chanNut}</>;

  /* Thanh áp (có em được chọn): chọn bước tiếp / lớp / tuần / Kỳ vọng là ÁP NGAY cho các em đã chọn (MOCKUP-1111 K4; PTA 22/11 XM-A giữ áp ngay).
     NHẸ HƠN PR-5: một hàng theo thứ tự làm — n em đã chọn › Bước tiếp ▾ › Lớp ▾ › Tuần ▾. */
  const apNgay = (p: Partial<typeof ap>) => { const a = { ...ap, ...p }; setAp(a); apCho(a, p); };
  const oKhoaAp = (nhan: string, doc: string) => <select disabled aria-label={doc} className="field h-9 w-full min-w-0 !py-0 text-[13px] text-faint max-sm:h-11"><option>{nhan}</option></select>;
  /* Thanh Áp (mockup v25): MỘT thẻ — "n em đã chọn · Bỏ chọn", ba ô bằng nhau (Bước tiếp · Lớp · Tuần) + Ngay hôm nay; Kỳ vọng FT khi mọi em chọn đều Lên FT. */
  const apHuong = <span className="min-w-0">{oChonHuong({ value: huongAp, onChange: (k) => apNgay({ huong: k }), ariaLabel: t('Hướng cho các HV đã chọn'), trong: t('Bước tiếp') })}</span>;
  const apLop = huongAp && huongAp !== 'dung' ? (
    <span className="min-w-0"><ChonLop ds={lopAp.map((c) => ({ id: c.id, ma: c.code, phu: `${c.programmeCode ?? 'FT'} · ${d.from.branchCode} · ${c.studentCount} HV` }))} value={lopChung} maCu={lopCua.get(lopChung ?? 0)?.code}
      onChange={(id) => apNgay({ lop: id })} ariaLabel={t('Lớp cho các HV đã chọn')} placeholder={t('Chọn lớp')} gon
      moLopMoi={() => setMoLop({ huong: huongAp, ganCho: 'thanh' })} ghiChuDs={t('Chỉ lớp chi nhánh {cn}', { cn: d.from.branchCode })} /></span>
  ) : oKhoaAp(t('Lớp mới'), t('Lớp cho các HV đã chọn'));
  const ngayNayAp = laChuyenNgay(tuanChung, h), coLopAp = !!huongAp && huongAp !== 'dung';
  const apTuan = coLopAp ? <span className="min-w-0"><OTuan tuanChon={d.tuanChon} value={ngayNayAp ? '' : tuanChung} onChange={(v) => apNgay({ tuan: v })} ariaLabel={t('Tuần bắt đầu')} chuaChon={ngayNayAp ? t('Hôm nay') : t('Tuần')} gon /></span>
    : oKhoaAp(t('Tuần'), t('Tuần bắt đầu'));
  const apNgayNut = coLopAp && <span className="shrink-0 whitespace-nowrap"><NutHomNay nho homNay={homNay} chon={!!homNay && tuanChung === homNay} onClick={() => apNgay({ tuan: homNay ?? '' })} /></span>;
  const apKv = tatCaFt && d.coTheChotKq && (
    <span className="flex flex-wrap items-center gap-1.5 text-[13px] font-semibold text-slate-400">{t('Kỳ vọng FT')}
      {[true, false].map((v) => (
        <button key={String(v)} type="button" aria-pressed={ap.kv?.dat === v} className={`btn btn-sm min-h-[44px] sm:min-h-0 ${ap.kv?.dat === v ? (v ? NUT_DAT : 'border-late text-late') : ''}`}
          onClick={() => apNgay({ kv: { dat: v, nn: v ? null : ap.kv?.nn ?? 'trung_tam' } })}>{v ? t('Đạt') : t('Không đạt')}</button>
      ))}
      {ap.kv && !ap.kv.dat && (['trung_tam', 'hoc_sinh'] as const).map((n) => (
        <button key={n} type="button" aria-pressed={ap.kv?.nn === n} className={`btn btn-sm min-h-[44px] sm:min-h-0 ${ap.kv?.nn === n ? 'border-[color:var(--accent)] text-[color:var(--accent)]' : ''}`}
          onClick={() => apNgay({ kv: { dat: false, nn: n } })}>{n === 'trung_tam' ? t('Trung tâm') : t('Học viên')}</button>
      ))}
    </span>
  );
  const apVang = coLopAp && ngayNayAp && <span role="note" className="rounded-lg border px-2 py-1 text-[12px] font-semibold text-soon" style={KHOI_VANG}><span aria-hidden>⚠ </span>{t('Chuyển ngay khi chốt')} · {t('có Hoàn tác')}</span>;
  const nxChungO = laGvcn && (
    <span className="flex min-w-0 flex-[1_1_22rem] items-center gap-2 max-sm:col-span-2">
      <input className="field min-h-[44px] min-w-0 flex-1 text-[13px] sm:min-h-0" maxLength={2000} value={nxChung} onChange={(ev) => setNxChung(ev.target.value)}
        placeholder={t('Nhận xét chung')} aria-label={t('Nhận xét chung cho các HV đã chọn')} />
      <button type="button" className="btn btn-sm btn-primary min-h-[44px] sm:min-h-0" disabled={busy || !nxChung.trim()}
        onClick={() => { if (bangMoi) { void ghiNhanXetChung(); return; } setNhanXet((m) => { const n = { ...m }; for (const id of chon) n[id] = nxChung.trim(); return n; }); }}>{t('Ghi cho {n} HV', { n: chon.size })}</button>
    </span>
  );
  const boChon = <button type="button" className="btn btn-sm btn-ghost min-h-[44px] sm:min-h-0" onClick={() => setChon(new Set())}>{t('Bỏ chọn')}</button>;

  /* LƯỚI (mockup v25): ☐ · Học viên · Final % · [QL: Bước tiếp · Lớp mới · Tuần | vai xem: Hướng · Head chốt · Nhận xét]. MT0 + Kỳ vọng FT chỉ ở em Lên FT, trong hộp
     dưới dòng (`hopFt`). Bảng ≥ 1280 (trang) / ≥ 768 (panel); hẹp hơn: thẻ mỗi em, "Sửa" mở ô tại thẻ. Bàn giao (khung không vẽ — GIỮ) thành chip dưới tên. */
  /* QL: ba ô Bước tiếp · Lớp · Tuần LUÔN có (lưới đứng yên khi chọn hướng — trước: cột Lớp / Tuần chỉ hiện khi có em cần lớp, bảng giật). */
  const coCotLop = laQl;
  const chieuK = laQl ? '3' : 'doc';
  const chip = (nhan: ReactNode, bat: boolean, onClick: () => void, key?: string) => (
    <button key={key} type="button" aria-pressed={bat} onClick={onClick}
      className={`btn btn-sm min-h-[44px] rounded-full sm:min-h-0 ${bat ? 'border-[color:var(--accent)] bg-[color:var(--accent-soft)] font-semibold text-[color:var(--accent)]' : ''}`}>{nhan}</button>
  );
  const tenHuong = (x: Dong) => NHOM.find((n) => n.k === x.huong && n.k)?.nhan ?? null;
  /** Hộp MT0 + Kỳ vọng FT của em Lên FT: MT0 (bấm xem từng kỹ năng, mốc chương trình) · Kỳ vọng (QL chốt khi MT0 đủ / quá hạn, còn lại chỉ trạng thái). */
  const hopFt = (e: Em, x: Dong) => {
    if (kvTrang(e, x) === null) return null;
    return (
      <span className="grid gap-2">
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px]">
          <b className="text-slate-200">MT0</b>{oMt0(e)}
          {mocMt0 !== undefined && <span className="text-dim">{t('mốc {n}', { n: fmtBand(mocMt0) })}</span>}
        </span>
        {oKyVong(e, x) ?? <span className="flex flex-wrap items-center gap-x-3 text-[13px]"><b className="text-slate-200">{t('Kỳ vọng {kv}', { kv: kvTen ?? '' })}</b>{oKv(e, x)}</span>}
      </span>
    );
  };
  /** Tên em + nhãn nhóm / Trao đổi với PH / bàn giao + chữ nhỏ (`oPhu`) — dùng chung bảng và thẻ. */
  const oTenEm = (e: Em, x: Dong, anNhan = false) => {
    /* Bảng mới (khung v75): nhãn nhóm chỉ còn "Head cân nhắc", ngày sinh chỉ khi trùng tên. */
    const mot = bangMoi ? nhomCua(e) === 'cn' : !coDai(nhomCua(e));
    const hienNs = !bangMoi || ds.some((s) => s.id !== e.id && s.fullName === e.fullName);
    const bg = oBanGiao(e);
    return (
      <>
        <span className="flex flex-wrap items-center gap-x-1.5"><Link className="ten-ho-so" to={`/hoc-vien/${e.id}`}>{e.fullName}</Link>
          {sua[e.id] && Object.keys(sua[e.id]).some((k) => k !== 'mo') && !loi[e.id] && !(laQl && !khoa(e) && theoNhom(e, x)) && <Nhan tone="doing">{t('đã sửa')}</Nhan>}</span>
        {((e.dob && hienNs) || (mot && nhomCua(e) !== 'cho' && !anNhan) || e.cuoiKhoa?.goiY?.baoPhTvv || bg) && (
          <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs">
            {hienNs && <NgaySinh dob={e.dob} />}
            {mot && nhomCua(e) !== 'cho' && !anNhan && <span className="inline-flex items-center gap-1.5 whitespace-nowrap font-semibold text-dim">{/* N126 ⑭ (v25 A1): ngoại lệ = vạch màu + chữ nhỏ, không nền chip */}
              <span aria-hidden className="h-3 w-[3px] rounded-sm" style={{ background: nhomCua(e) === 'lai' ? 'rgb(var(--bad-rgb))' : nhomCua(e) === 'cn' ? 'rgb(var(--soon-rgb))' : 'var(--text-faint)' }} />{TEN_NHOM[nhomCua(e)]}</span>}
            {e.cuoiKhoa?.goiY?.baoPhTvv && !e.lenh && <span className="text-faint">{t('Trao đổi với PH về kết quả Test')}</span>}
            {laQl && bg}
          </span>
        )}
        {oPhu(e, x)}
      </>
    );
  };
  const trangThaiDong = (e: Em) => `${chon.has(e.id) && !loi[e.id] ? 'sel' : ''} ${loi[e.id] ? 'loi' : ''}`;
  const dongBang = ({ e, x }: (typeof hien)[number]) => {
    const duoi = oDuoi(e, x);
    const ft = hopFt(e, x);
    return (
      <div key={e.id} id={`ck-em-${e.id}`} className={`ck-g group/hang ${trangThaiDong(e)}`}>
        <div className="ck-r" role="row">
          <span className="ck-tick" role="cell">{laQl && khoa(e) && !kvMo(e, x) ? null : oChon(e)}</span>
          <span className="ck-ten" role="cell">{oTenEm(e, x)}</span>
          <span className="ck-fin" role="cell">{oFinal(e)}</span>
          {laQl ? (
            <>
              <span className="ck-bt" role="cell">{oHuong(e, x)}</span>
              {coCotLop && <span role="cell" className="ck-lop">{oLop(e, x) ?? <OTrong />}</span>}
              {coCotLop && <span role="cell" className="ck-tuan">{oTuanDong(e, x) ?? <OTrong />}</span>}
            </>
          ) : (
            <><span className="ck-hd" role="cell">{oChiDoc(e)}</span><span className="ck-nx" role="cell">{oNhanXet(e)}</span></>
          )}
        </div>
        {(ft || duoi) && <div className="ck-dtr" role="row"><div className="ck-hop" role="cell">{ft}{duoi}</div></div>}
      </div>
    );
  };
  /** Thẻ (màn hẹp, khung K3): tên + Final · hướng · lớp · tuần + "Sửa" mở ô tại thẻ; hộp MT0 / Kỳ vọng luôn thấy. */
  const dongThe = ({ e, x }: (typeof hien)[number]) => {
    const duoi = oDuoi(e, x);
    const ft = hopFt(e, x);
    const moO = moThe.has(e.id) || !!sua[e.id]?.mo;
    const lopChu = x.lop ? lopCua.get(x.lop)?.code ?? e.lenh?.lopDichMa : null;
    const tuanChu = x.lop && x.tuan ? (laChuyenNgay(x.tuan, h) ? t('Ngay hôm nay') : tuanLich(x.tuan, h)) : null;
    return (
      <div key={e.id} id={`ck-em-${e.id}`} className={`group/hang border-b ${chon.has(e.id) && !loi[e.id] ? 'bg-[color:var(--accent-soft)]' : ''}`}
        style={{ borderColor: 'var(--line)', ...(loi[e.id] ? { background: 'rgb(var(--bad-bg-rgb))' } : {}) }}>
        <div className="grid min-h-12 grid-cols-[28px_minmax(0,1fr)] items-start gap-x-3.5 gap-y-1.5 px-4 py-2">
          <span className="flex pt-0.5">{laQl && khoa(e) && !kvMo(e, x) ? null : oChon(e)}</span>
          <span className="min-w-0">
            <span className="flex items-start gap-x-2">
              <span className="min-w-0 flex-1">{oTenEm(e, x, true)}</span>
              <span className="mt-0.5 shrink-0 whitespace-nowrap">{oFinal(e, true)}</span>
            </span>
            <span className="flex items-center gap-x-1.5 text-[13px] leading-6 text-dim">
              <span className={`min-w-0 truncate ${x.huong ? 'font-semibold text-slate-100' : 'text-faint'}`}>
                {khoa(e) ? <span className="inline-flex items-center gap-1"><IconKhoa />{chuHuong(e)}</span> : tenHuong(x) ?? `${!coDai(nhomCua(e)) && nhomCua(e) !== 'cho' ? `${TEN_NHOM[nhomCua(e)]} · ` : ''}${t('Chưa có hướng')}`}
                {lopChu && <span className="font-normal text-dim"> · {lopChu}</span>}
                {tuanChu && <span className="font-normal text-dim"> · <span className="whitespace-nowrap">{tuanChu}</span></span>}
              </span>
              {laQl && !moO && (
                <button type="button" className={`link ml-auto shrink-0 border-0 bg-transparent p-0 text-[13px] ${HIT} min-w-[44px] justify-center`}
                  onClick={() => (khoa(e) ? doi(e.id, { mo: true }) : setMoThe((s) => new Set(s).add(e.id)))}>{t('Sửa')}</button>
              )}
              {laQl && moThe.has(e.id) && !sua[e.id]?.mo && (
                <button type="button" className={`link ml-auto shrink-0 border-0 bg-transparent p-0 text-[13px] ${HIT} min-w-[44px] justify-center`}
                  onClick={() => setMoThe((s) => { const n = new Set(s); n.delete(e.id); return n; })}>{t('Xong')}</button>
              )}
            </span>
          </span>
          {laQl ? (
            <>
              {moO && <span className="min-w-0 [grid-column:2/-1]">{oHuong(e, x)}</span>}
              {moO && coCotLop && <span className="min-w-0 [grid-column:2/-1]">{oLop(e, x)}</span>}
              {moO && coCotLop && <span className="min-w-0 [grid-column:2/-1]">{oTuanDong(e, x)}</span>}
            </>
          ) : (
            <>
              <span className="min-w-0 [grid-column:2/-1]">{oChiDoc(e)}</span>
              <span className="min-w-0 [grid-column:2/-1]">{oNhanXet(e)}</span>
            </>
          )}
        </div>
        {(ft || (duoi && (!laQl || moO))) && (
          <div className="px-4 pb-3 pl-[58px]">
            <span className="flex min-w-0 flex-col gap-2 rounded-lg border px-3 py-2.5" style={{ background: 'var(--surface-2)', borderColor: 'var(--line)' }}>{ft}{(!laQl || moO) && duoi}</span>
          </div>
        )}
      </div>
    );
  };
  const nutTickNhom = (k: KhoaNhom, rows: typeof hien) => {
    const idsChon = rows.filter((r) => chonDuoc(r.e)).map((r) => r.e.id);
    const tatCa = idsChon.length > 0 && idsChon.every((id) => chon.has(id));
    return idsChon.length > 0 ? (
      <input type="checkbox" className="h-[18px] w-[18px] cursor-pointer" aria-label={t('Chọn cả nhóm {nhom}', { nhom: TEN_NHOM[k] })} checked={tatCa}
        ref={(el) => { if (el) el.indeterminate = !tatCa && idsChon.some((id) => chon.has(id)); }}
        onChange={() => setChon((s) => { const n = new Set(s); for (const id of idsChon) { if (tatCa) n.delete(id); else n.add(id); } return n; })} />
    ) : null;
  };
  const mauNhom = (k: KhoaNhom) => (k === 'len' ? 'rgb(var(--ok-rgb))' : k === 'lai' ? 'rgb(var(--bad-rgb))' : k === 'cn' ? 'rgb(var(--soon-rgb))' : 'var(--text-faint)');
  const nhanNhom = (k: KhoaNhom, n: number) => (
    <>{TEN_NHOM[k]}<span className="font-medium text-dim tabular-nums">{t('{n} HV', { n })}</span></>
  );
  /** Ô Lớp + Tuần cho cả nhóm (đặt thẳng cột Lớp / Tuần của lưới). */
  const oLopTuanNhom = (k: KhoaNhom) => {
    const huong = HUONG_NHOM[k];
    const dsLop = lopTheoHuong(cungCn, huong, ma, ke).map((c) => ({ id: c.id, ma: c.code, phu: `${c.programmeCode ?? 'FT'} · ${d.from.branchCode} · ${c.studentCount} HV` }));
    return {
      lop: <ChonLop ds={dsLop} value={lopCuaNhom(k)} onChange={(id) => chonLopNhom(k, id)} ariaLabel={t('Lớp cho cả nhóm {nhom}', { nhom: TEN_NHOM[k] })}
        maCu={lopCua.get(lopCuaNhom(k) ?? 0)?.code} moLopMoi={() => setMoLop({ huong, ganCho: { nhom: k } })} ghiChuDs={t('Chỉ lớp chi nhánh {cn}', { cn: d.from.branchCode })} placeholder={t('Chọn lớp')} gon />,
      tuan: <OTuan tuanChon={d.tuanChon} value={tuanNhom(k)} onChange={(v) => chonTuanNhom(k, v)} ariaLabel={t('Tuần cho cả nhóm {nhom}', { nhom: TEN_NHOM[k] })} chuaChon={tuanLich(tuanMac(HUONG_NHOM[k]), h)} gon />,
    };
  };
  const daiBang = (k: KhoaNhom, rows: typeof hien) => {
    const coO = laQl && coCotLop && !!HUONG_NHOM[k] && dongNhomHuong(k).length > 0;
    const o = coO ? oLopTuanNhom(k) : null;
    return (
      <div className="ck-nh" role="row" style={{ '--m': mauNhom(k) } as CSSProperties}>
        <span className="ck-tick" role="cell">{nutTickNhom(k, rows)}</span>
        <span role="cell" className="ck-bl flex items-center gap-2 whitespace-nowrap text-[13px] font-semibold text-slate-100">{nhanNhom(k, rows.length)}</span>
        {o && <><span role="cell" className="min-w-0" title={t('Lớp cho cả nhóm')}>{o.lop}</span><span role="cell" className="min-w-0">{o.tuan}</span></>}
      </div>
    );
  };
  const daiThe = (k: KhoaNhom, rows: typeof hien) => {
    const coO = laQl && coCotLop && !!HUONG_NHOM[k] && dongNhomHuong(k).length > 0;
    const o = coO && !dt ? oLopTuanNhom(k) : null;
    return (
      <div className="grid min-h-10 grid-cols-[28px_minmax(0,1fr)] items-center gap-x-3.5 gap-y-2 border-b border-t px-4 py-1.5 pl-[13px]"
        style={{ background: 'var(--surface-2)', borderColor: 'var(--line)', borderTopColor: 'var(--line-strong)', borderLeft: `3px solid ${mauNhom(k)}` }}>
        <span className="flex">{nutTickNhom(k, rows)}</span>
        <span className="flex items-center gap-2 whitespace-nowrap text-[13px] font-semibold text-slate-100">{nhanNhom(k, rows.length)}</span>
        {o && <><span className="min-w-0 [grid-column:2/-1]" title={t('Lớp cho cả nhóm')}>{o.lop}</span><span className="min-w-0 [grid-column:2/-1]">{o.tuan}</span></>}
      </div>
    );
  };
  /* QL: em đã chốt (🔒) lên đầu, ngoài dải nhóm — dải chỉ gồm em còn sửa được (mockup v25); vai khác giữ nguyên nhóm theo gợi ý. */
  const daChotLen = laQl ? hien.filter((r) => khoa(r.e)) : [];
  const conLai = laQl ? hien.filter((r) => !khoa(r.e)) : hien;
  const nhomHien = THU_TU_NHOM.map((k) => ({ k, rows: conLai.filter((r) => nhomCua(r.e) === k) })).filter((n) => n.rows.length);
  const dsDai = nhomHien.filter((n) => coDai(n.k));
  const dsLe = nhomHien.filter((n) => !coDai(n.k)).flatMap((n) => n.rows);
  const tatCaQl = ds.filter(chonDuoc);
  const daChonHet = tatCaQl.length > 0 && tatCaQl.every((e) => chon.has(e.id));
  const mocMt0 = NGUONG_KY_VONG[ma ?? ''];
  /** Luật Kỳ vọng FT — gộp vào ⓘ (không còn dải đếm riêng). Chỉ khi lớp có em Lên FT. */
  const luatKvChu = kvTen && ds.some((e) => e.kqdr) ? t('{kv}: MT0 Overall ≥ {moc} = Đạt. Không đạt do Trung tâm → Case + {pa} {n} buổi / kỹ năng; do HV → ghi PA + Case {pa} {m} buổi / kỹ năng. Head chốt.',
    { pa: tenLoaiPa('tutor'), kv: kvTen, moc: mocMt0 !== undefined ? fmtBand(mocMt0) : O_TRONG, n: mocThuong().khongDatKyVong.tutor, m: tutorHvMacDinh() }) : null;

  /* ------------------------------------------------------------------ thân dùng chung (panel và trang) */
  const datLoc = (v: string) => { setLocTam(null); setLoc(v); };
  /* 43b (khung v75 `.c4-ap`): có bảng thì Chọn tất cả + ô áp chung là hàng đầu của bảng (`hangCt`), không phải thanh riêng. */
  const trongBang = bang && hien.length > 0;
  const tickHet = (
    <input id={`ck-het-${classId}`} type="checkbox" className="h-[18px] w-[18px]" checked={daChonHet} aria-label={t('Chọn tất cả')}
      ref={(el) => { if (el) el.indeterminate = !daChonHet && chon.size > 0; }}
      onChange={() => setChon(daChonHet ? new Set() : new Set(tatCaQl.map((e) => e.id)))} />
  );
  const chipLoc = (
    <span className="ck-bar-loc">
      <span className="text-[12px] text-slate-500">{t('Lọc')}</span>
      {locTam && chip(<>{locTam.nhan} <span aria-hidden>✕</span></>, true, () => setLocTam(null))}
      {soLoi > 0 && chip(<>{t('Lỗi')} <span className="tabular-nums">{soLoi}</span></>, !locTam && loc === 'loi', () => datLoc(loc === 'loi' && !locTam ? '' : 'loi'))}
      {chip(<>{t('Chưa chốt')} <span className="tabular-nums">{ds.length - daChot}</span></>, !locTam && loc === 'chua-chot', () => datLoc(loc === 'chua-chot' && !locTam ? '' : 'chua-chot'))}
      {ds.some(conBanGiao) && chip(<>{t('Còn bàn giao')} <span className="tabular-nums">{ds.filter(conBanGiao).length}</span></>, !locTam && loc === 'con-ban-giao', () => datLoc(loc === 'con-ban-giao' && !locTam ? '' : 'con-ban-giao'))}
    </span>
  );
  const thanhCt = ds.length > 0 && (
    <div role="toolbar" aria-label={t('Chọn HV')} className="ck-bar">
      {tatCaQl.length > 0 && !trongBang && (
        <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2.5 whitespace-nowrap text-sm font-semibold text-slate-100 sm:min-h-0">
          {tickHet}
          {t('Chọn tất cả')} <span className="font-medium text-dim">· <span className="tabular-nums">{tatCaQl.length}</span></span>
        </label>
      )}
      {chipLoc}
    </div>
  );
  /* Nâng cấp (c), Đợt 35d: tích = chọn để ÁP CHUNG và để CHỐT; HV đã chọn mà còn thiếu lớp / hướng không gửi — tách hai số ngay trên thanh. */
  const chonChot = laQl && <span className="font-medium text-dim"> · {t('{k} sẵn sàng chốt', { k: seChot.length })}</span>;
  const apBar = (
    <div role="toolbar" aria-label={t('Áp cho các HV đã chọn')} className="ck-ap">
      <div className="flex items-center gap-2.5 text-sm font-semibold"><span className="tabular-nums">{t('{n} HV đã chọn', { n: chon.size })}{chonChot}</span><span className="ml-auto">{boChon}</span></div>
      <div className="ck-ap-o">{apHuong}{apLop}{apTuan}{apNgayNut}</div>
      {apKv}{apVang}
    </div>
  );
  const hangCt = tatCaQl.length > 0 && (
    <div role="row" className={`ck-ct ${chon.size ? 'chon' : ''}`}>
      <span className="ck-tick" role="cell">{tickHet}</span>
      {!chon.size ? <span role="cell" className="ck-ct-chu"><label htmlFor={`ck-het-${classId}`} className="cursor-pointer font-semibold">{t('Chọn tất cả')} <span className="font-medium tabular-nums text-dim">· {tatCaQl.length}</span></label></span> : <>
        <span role="cell" className="ck-ct-chu"><span className="font-semibold tabular-nums">{t('{n} đã chọn', { n: chon.size })}{chonChot}</span>
          <button type="button" className="link-nho" onClick={() => setChon(new Set())}>{t('Bỏ chọn')}</button></span>
        {laQl ? <><span role="cell" className="ck-bt">{apHuong}</span><span role="cell" className="ck-lop">{apLop}</span>
          <span role="cell" className="ck-tuan">{apTuan}{coLopAp && !ngayNayAp && <button type="button" className="link-nho" onClick={() => apNgay({ tuan: homNay ?? '' })}>{t('Ngay hôm nay')}</button>}</span></>
          : <span role="cell" className="ck-nx">{nxChungO}</span>}
        {(apKv || apVang) && <span role="cell" className="ck-ct-duoi">{apKv}{apVang}</span>}
      </>}
    </div>
  );
  /* 375: tấm Áp dính đáy, trên chân (khung K3 ②). */
  const apSheet = (
    <div role="toolbar" aria-label={t('Áp cho các HV đã chọn')} className="grid grid-cols-2 items-center gap-2 border-b px-3 py-2.5" style={{ borderColor: 'var(--accent)', background: 'var(--accent-soft)' }}>
      <span className="col-span-2 flex items-center justify-between gap-2 text-sm font-semibold tabular-nums"><span>{t('{n} HV đã chọn', { n: chon.size })}{chonChot}</span>{boChon}</span>
      {apHuong}{apLop}{apTuan}{apNgayNut}
      {apKv && <span className="col-span-2">{apKv}</span>}{apVang && <span className="col-span-2">{apVang}</span>}
    </div>
  );
  const dsHien = hien.length > 0 && (bang ? (
    <div role="table" aria-label={t('Cuối khoá · {lop}', { lop: d.from.code })} className="ck-lg" data-m={panel ? 'pan' : 'trang'} data-k={chieuK}>
      {hangCt}
      {/* Tiêu đề cột (chữ, không điều khiển — G9). */}
      <div className="ck-th" role="row">
        <span role="columnheader">{t('Học viên')}</span><span role="columnheader" className="ck-fin">Final %</span>
        {laQl ? <><span role="columnheader">{t('Bước tiếp')}</span>{coCotLop && <><span role="columnheader">{t('Lớp mới')}</span><span role="columnheader">{t('Tuần')}</span></>}</> : <><span role="columnheader">{t('Hướng · Head chốt')}</span><span role="columnheader">{t('Nhận xét')}</span></>}
      </div>
      {daChotLen.map(dongBang)}
      {dsDai.map((n) => <div key={n.k} role="rowgroup" aria-label={TEN_NHOM[n.k]} className="ck-g">{daiBang(n.k, n.rows)}{n.rows.map(dongBang)}</div>)}
      {dsLe.map(dongBang)}
    </div>
  ) : (
    <div role="list" aria-label={t('Cuối khoá · {lop}', { lop: d.from.code })} className="overflow-clip rounded-khung border" style={{ borderColor: 'var(--line)' }}>
      {daChotLen.map(dongThe)}
      {dsDai.map((n) => <div key={n.k} role="group" aria-label={TEN_NHOM[n.k]}>{daiThe(n.k, n.rows)}{n.rows.map(dongThe)}</div>)}
      {dsLe.map(dongThe)}
    </div>
  ));
  /* ------------------------------------------------------------------ Đợt 57a: bảng phẳng của Hồ sơ Lớp (khung v75 `B.veCuoiKhoa`) */
  const trong = <span className="text-faint">–</span>;
  const dongTrang = (r: (typeof hien)[number]) => {
    const { e, x } = r;
    const dk = khoa(e), diem = diemCua(e), dat = diem.coFinal ? datFinalMon(diem.tyLe!, diem.nguong) : null, chuDiem = chuPhanTram(diem.coFinal ? diem.tyLe! * 100 : null);
    const nh = (o: OThieu['o']) => nhac?.id === e.id && nhac.o === o && <span role="alert" className="kqt-nhac">⚠ {dich(nhac.chu)}</span>;
    const hl = dk ? e.lenh!.huong : null, goi = NHOM.find((n) => n.k && n.k === goiYHuong(e));
    const ft = hopFt(e, x), duoi = oDuoi(e, x), nhDuoi = nh('duoi');
    return (
      <div key={e.id} id={`ck-em-${e.id}`} className={`kqt-g ${trangThaiDong(e)}`}>
        <div className="kqt-r" role="row">
          {coTick && <span role="cell">{laQl && dk && !kvMo(e, x) ? null : oChon(e)}</span>}
          <span role="cell">{oTenEm(e, x)}</span>
          <span className="kqt-fk">
            <span role="cell" className="kqt-fin">{diem.coFinal || diem.dangCham || diem.theoProgress
              ? nutDiem(e, <span className={(diem.coFinal && lopMuc(mucDiemThuong(diem.tyLe, diem.nguong, diem.mocNguong))) || 'text-dim'}>{chuDiem}</span>, null, t('Final {d} — xem điểm từng kỹ năng', { d: chuDiem }), true) : trong}</span>
            <span role="cell" className={`kqt-kq ${dat === null ? 'text-dim' : dat ? 'font-bold text-ok' : 'font-bold text-kq-duoi'}`}>{dat === null ? (diem.dangCham ? t('Đang chấm') : t('Chờ Final')) : dat ? `✓ ${t('Đạt')}` : t('Không đạt')}</span>
          </span>
          <span role="cell">{laGvcn ? <ONhanXetKhoa nhan={t('Nhận xét · {ten}', { ten: e.fullName })} daLuu={e.nhanXet} chu={nhanXet[e.id]} luu={(v, luc) => luuMotNhanXet(e, v, luc)} taiLai={kh.reload}
            onChu={(v) => setNhanXet((m) => { if (v !== undefined) return { ...m, [e.id]: v }; const { [e.id]: _, ...con } = m; return con; })} /> : e.nhanXet ? <span className="whitespace-pre-line break-words">{e.nhanXet}</span> : trong}</span>
          <span role="cell" data-o="huong">{hl ? (
            <><b className="font-semibold">{chuHuongLenh(hl)}</b>
              {laQl && hl !== 'chuyen_lop' && <button type="button" className="link-nho ml-2" aria-label={t('Sửa quyết định · {ten}', { ten: e.fullName })} onClick={() => doi(e.id, { mo: true })}>{t('Sửa')}</button>}
              {laQl && hl === 'chuyen_lop' && <small className="block text-faint">{t('sửa ở ⋯ Chuyển lớp… của HV')}</small>}</>
          ) : laQl ? oHuong(e, x) : goi ? <>{goi.nhan}<small className="block text-faint">{t('gợi ý')}</small></> : trong}{nh('huong')}</span>
          <span role="cell" data-o="lop">{hl ? (hl === 'bao_luu' ? t('Có thể quay lại học') : canLopDich(hl) ? e.lenh!.lopDichMa ?? O_TRONG : trong)
            : !laQl ? trong : x.huong === 'dung' ? oQuayLai(e, x) : x.huong ? oLop(e, x) : oKhoaAp(t('Chọn'), t('Lớp · {ten}', { ten: e.fullName }))}{nh('lop')}</span>
          <span role="cell" data-o="tuan" className="tabular-nums">{hl ? (hl === 'bao_luu' && e.lenh!.ngayXemLai ? tuanLich(e.lenh!.ngayXemLai, h) : canLopDich(hl) ? (laChuyenNgay(e.lenh!.tuan, h) ? t('Hôm nay') : tuanLich(e.lenh!.tuan, h)) : trong)
            : !laQl ? trong : x.huong === 'dung' ? (x.quayLai ? oXemLai(e, x) : trong) : x.huong ? oTuanDong(e, x) : oKhoaAp(t('Chọn'), t('Tuần · {ten}', { ten: e.fullName }))}{nh('tuan')}</span>
          <span role="cell" className="kqt-chot">
            {dk && <b className="whitespace-nowrap text-kq-bang">✓ {e.lenh!.ngayRaLenh ? ngay(e.lenh!.ngayRaLenh) : t('Đã chốt')}</b>}
            {laQl && (!dk || r.kv) && <button type="button" data-nut-luu className="btn btn-sm" disabled={busy} aria-label={t('Chốt · {ten}', { ten: e.fullName })} onClick={() => chotDong(r)}>{t('Chốt')}</button>}
            {laQl && e.lenh && (!dk ? <button type="button" className="link-nho" onClick={() => { setNhac(null); setSua((m) => { const { [e.id]: _, ...con } = m; return con; }); }}>{t('Bỏ sửa')}</button>
              : hl !== 'chuyen_lop' && <button type="button" className="link-nho" aria-label={t('Bỏ chốt · {ten}', { ten: e.fullName })} onClick={(ev) => { neoHuy.current = ev.currentTarget; setHuy({ em: e, lyDo: '' }); }}>{t('Bỏ chốt')}</button>)}
            {!laQl && !e.lenh && <span className="text-dim">{t('Head chưa chốt')}</span>}
          </span>
        </div>
        {(ft || duoi || nhDuoi) && <div className="kqt-duoi" role="row"><div role="cell" data-o="duoi" className="ck-hop">{ft}{duoi}{nhDuoi}</div></div>}
      </div>
    );
  };
  const coTick = tatCaQl.length > 0;
  const bangTrang = (
    <div className="kqt">
      <div role="table" aria-label={t('Cuối khoá · {lop}', { lop: d.from.code })} className="kqt-b" data-k={laQl ? 'ql' : 'xem'} data-tick={coTick ? '' : undefined}>
        <div className="kqt-th" role="row">
          {coTick && <span role="columnheader">{tickHet}</span>}
          <span role="columnheader">{t('Học viên')}</span>
          <span className="kqt-fk"><span role="columnheader" className="kqt-fin">Final</span><span role="columnheader" className="kqt-kq">{t('Kết quả')}</span></span>
          <span role="columnheader">{t('Nhận xét GVCN')}</span><span role="columnheader">{t('Bước tiếp')}</span><span role="columnheader">{t('Lớp mới')}</span><span role="columnheader">{t('Tuần')}</span>
          <span role="columnheader">{laQl ? <span className="sr-only">{t('Chốt')}</span> : t('Quyết định')}</span>
        </div>
        {hien.map(dongTrang)}
      </div>
    </div>
  );

  /* Đợt 25b Q4 (N407 ④): rời trang rồi mở lại — lượt chốt gần nhất vẫn còn dòng kết quả và nút Hoàn tác. */
  const luotCu: typeof ketQua = laQl && d.luotChot && d.luotChot.dao.join() !== luotBo
    ? { ok: d.luotChot.ok.length, loi: 0, loai: 'chot', luot: { ...d.luotChot, huyKv: 0, sua: {} } } : null;
  const kq = ketQua ?? luotCu;
  const hopKetQua = kq && (
    <div ref={hopKqRef} role="status" className="flex scroll-my-24 flex-wrap items-center gap-x-4 gap-y-1 rounded-lg border px-3 py-2 text-[13px] font-semibold" style={{ borderColor: 'var(--line)' }}>
      {kq.ok > 0 && <span className="text-ok">✓ {kq.loai === 'nhap' ? t('Đã lưu nháp {n} HV', { n: kq.ok }) : kemGiao(t('Đã chốt {n} HV', { n: kq.ok }), kq.giao ?? 0)}</span>}
      {kq.loi > 0 && <span className="text-late">⚠ {t('{n} HV chưa lưu — xem lý do ở dòng', { n: kq.loi })}</span>}
      {!!kq.luot?.huyKv && <span className="text-dim">{t('huỷ {c} Case chưa có ghi nhận', { c: kq.luot.huyKv })}</span>}
      {!!kq.luot?.dao.length && <button type="button" className="btn btn-sm ml-auto min-h-[44px] sm:min-h-0" disabled={busy} onClick={() => hoanTacLuot(kq.luot!)}>{t('Hoàn tác')}</button>}
      {panel && !!kq.luot?.viecSinh?.length && <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" onClick={() => moVuaSinh(kq.luot!.viecSinh, { chu: '', tai: true })}>{t('Xem việc')}</button>}
    </div>
  );
  /** Hàng đầu của bảng mới: chưa tích = tóm tắt + chọn nhóm + lọc; đang tích = ô áp chung và "Chốt n HV". Dòng dưới chỉ khi có gì để nói. */
  const conMo = dongs.filter((r) => !khoa(r.e)).length;
  const nutNhap = laQl && dongs.some((r) => !r.e.lenh && sua[r.e.id] && Object.keys(sua[r.e.id]).some((k) => k !== 'mo' && k !== 'reset')) && <button type="button" data-nut-luu className="btn" disabled={busy} onClick={() => luuNhap()}>{t('Lưu nháp')}</button>;
  const kqDong = kq && (kq.ok > 0 || !!kq.luot?.dao.length) && (
    <span role="status" className="flex flex-wrap items-baseline gap-x-2 text-[13px]">
      <span className="tt-luu da">✓ {kq.loai === 'nhap' ? t('Đã lưu nháp {n} HV', { n: kq.ok }) : kemGiao(t('Đã chốt {n} HV', { n: kq.ok }), kq.giao ?? 0)}</span>
      {!!kq.luot?.huyKv && <span className="text-dim">{t('huỷ {c} Case chưa có ghi nhận', { c: kq.luot.huyKv })}</span>}
      {!!kq.luot?.dao.length && <button type="button" className="link-nho" disabled={busy} onClick={() => hoanTacLuot(kq.luot!)}>{t('Hoàn tác')}</button>}
    </span>
  );
  const dsBac = dsChon.filter((r) => r.lenh && coBac(r.e, r.x));
  const dauDuoi = soLoi > 0 && ketQua ? <>{kqDong}<span className="min-w-0 flex-1">{chanTrai}</span>{chanNut}</> : chon.size > 0 && laQl ? (
    [kqDong, seChot.length ? tomTat.dong2.join(' · ') : '', ...tomTat.thieu, apVang, apKv, dsBac.length].some(Boolean) ? (
      <>
        {kqDong}
        {seChot.length > 0 && tomTat.dong2.length > 0 && <span className="text-dim">{tomTat.dong2.join(' · ')}</span>}
        {tomTat.thieu.map((m) => <button key={m.k} type="button" className="link-nho" onClick={() => locThieu(m)}><span className="text-soon">⚠ {m.nhan}</span></button>)}
        {apVang}{apKv}
        {dsBac.length > 0 && <OResetBac checked={dsBac.every((r) => sua[r.e.id]?.reset)} onChange={(v) => { for (const r of dsBac) doi(r.e.id, { reset: v }); }} disabled={busy} phu={t('{n} HV đang có bậc', { n: dsBac.length })} />}
      </>
    ) : null
  ) : null;
  const dauTrang = (
    <div role="toolbar" aria-label={chon.size ? t('Áp cho các HV đã chọn') : t('Chọn HV')} className={`kqt-dau ${chon.size ? 'dang' : ''}`}>
      {!chon.size ? (
        <>
          {d.tuanCuoiKhoa && <b className="text-slate-100">Final {tuanLich(d.tuanCuoiKhoa, h)}</b>}
          <span>{t('{n} HV', { n: ds.length })}</span>
          <span className={mauChot && `font-semibold ${mauChot}`}>{daChot === ds.length ? '✓ ' : ''}{t('{a}/{b} HV đã chốt', { a: daChot, b: ds.length })}</span>
          {chipHan}{!dauDuoi && kqDong}
          <span className="kqt-phai">
            {laQl && demNhom.some((n) => n.k && n.so > 1 && n.so < conMo) && <span className="ck-bar-loc"><span className="text-[12px] text-faint">{t('Chọn')}</span>
              {demNhom.filter((n) => n.k && n.so > 1 && n.so < conMo).map((n) => chip(<>{n.nhan} <span className="tabular-nums">{n.so}</span></>, false, () => chonNhom(n.k), n.k))}</span>}
            {chipLoc}{nutNhap}
          </span>
        </>
      ) : (
        <>
          <b className="tabular-nums text-slate-100">{t('{n} HV', { n: chon.size })}{seChot.length !== chon.size && chonChot}</b>
          {laQl ? <><span className="kqt-ap">{apHuong}{apLop}{apTuan}</span>{!ngayNayAp && apNgayNut}</> : nxChungO}
          <span className="kqt-phai"><button type="button" className="btn" onClick={() => setChon(new Set())}>{t('Bỏ chọn')}</button>{nutNhap}
            {laQl && <button type="button" className="btn btn-primary" disabled={busy || !seChot.length} onClick={() => chot()}>{tienDo && busy ? t('Đang chuyển… {a}/{b} HV', { a: tienDo[0], b: tienDo[1] }) : t('Chốt {n} HV', { n: seChot.length })}</button>}</span>
        </>
      )}
      {dauDuoi && <div className="kqt-dau2">{dauDuoi}</div>}
    </div>
  );
  /* Đợt 25b b6 (K8): HV đã sang lớp mới — chốt xong mở lại vẫn thấy ai đi đâu. */
  const dsDaChuyen = !!d.daChuyen?.length && (
    <section aria-label={t('Đã chuyển')} className="overflow-clip rounded-[10px] border" style={{ borderColor: 'var(--line)' }}>
      <h3 className="m-0 px-3.5 py-2 text-[13px] font-semibold text-dim" style={{ background: 'var(--surface-2)' }}>{t('Đã chuyển')} <BadgeMo so={d.daChuyen.length} chu={t('{n} HV', { n: d.daChuyen.length })} /></h3>
      <ul className="m-0 list-none p-0">{d.daChuyen.map((x) => (
        <li key={x.id} className="grid min-h-[44px] grid-cols-[minmax(0,1fr)_minmax(0,1fr)_max-content] items-center gap-x-4 border-t px-3.5 py-1.5 text-sm" style={{ borderColor: 'var(--line)' }}>
          <Link className="min-w-0 font-semibold text-slate-100 di-trang" to={duongHoSoHocVien(x.id)}>{x.ten}</Link>
          <span className="min-w-0">{[chuHuongLenh(x.huong), x.lopDichMa].filter(Boolean).join(' · ')}</span>
          <span className="tabular-nums text-dim">{tuanLich(x.tuan, h)}</span>
        </li>
      ))}</ul>
    </section>
  );
  const rong = !hien.length && <Empty title={locTam ? t('Đã xử lý hết các HV này') : loc === 'chua-chot' ? t('Mọi HV đã chốt') : loc === 'loi' ? t('Không còn HV lỗi') : t('Không còn HV chờ bàn giao')} />;
  const than = (
    <>
      {thanhCt}
      {chon.size > 0 && !dt && !trongBang && (laQl ? apBar : nxChungO)}
      {hopKetQua}
      {rong}
      {dsHien}
      {dsDaChuyen}
    </>
  );
  /** Hết HV đang học: chỉ còn kết quả lượt chốt và HV đã chuyển. */
  const thanHet = <>{hopKetQua}{dsDaChuyen || <Empty title={t('Lớp chưa có học viên đang học')} />}</>;
  const hopCon = (
    <>
      {hop.hop}
      {huy && bangMoi && (
        <HopNeo neo={neoHuy} nhan={t('Bỏ chốt · {ten}', { ten: huy.em.fullName })} rong={300} onNgoai={() => setHuy(null)} lop="grid gap-3 p-3">
          <label className="grid gap-1 text-[13px] font-semibold text-dim">{t('Lý do bỏ chốt')}
            <input className="field w-full font-normal" maxLength={2000} value={huy.lyDo} onChange={(e) => setHuy({ ...huy, lyDo: e.target.value })} />
          </label>
          <button type="button" className="btn btn-primary justify-self-end" disabled={busy} onClick={huyQuyetDinh}>{t('Bỏ chốt')}</button>
        </HopNeo>
      )}
      {huy && !bangMoi && (
        <Modal open onClose={() => setHuy(null)} width="max-w-md" title={t('Huỷ quyết định · {ten}', { ten: huy.em.fullName })}
          footer={<>
            <button type="button" className="btn btn-sm btn-ghost min-h-[44px] sm:min-h-0" onClick={() => setHuy(null)}>{t('Quay lại')}</button>
            <button type="button" className="btn btn-sm btn-danger min-h-[44px] sm:min-h-0" disabled={busy} onClick={huyQuyetDinh}>{t('Huỷ quyết định')}</button>
          </>}>
          <label className="block text-sm">
            <span className="text-[12px] font-semibold text-slate-300">{t('Lý do huỷ')} <span className="font-normal text-slate-500">{t('(không bắt buộc)')}</span></span>
            <input className="field mt-1 w-full" autoFocus maxLength={2000} aria-label={t('Lý do huỷ · {ten}', { ten: huy.em.fullName })} value={huy.lyDo} onChange={(e) => setHuy({ ...huy, lyDo: e.target.value })} />
          </label>
        </Modal>
      )}
      {hopDiem !== null && (() => {
        const em = ds.find((x) => x.id === hopDiem);
        return em ? <HopNeo neo={neoDiem} nhan={t('Điểm từng kỹ năng · {ten}', { ten: em.fullName })} rong={300} onNgoai={() => setHopDiem(null)} lop="grid gap-2 p-3">{hopDiemCua(em)}</HopNeo> : null;
      })()}
    </>
  );
  /* "+ Mở lớp mới…" đổ lớp mới vào ô đã mở nó, em đang chọn giữ nguyên (mockup k5). */
  const xongLopMoi = (lop: { id: number; code: string }) => {
    const g = moLop!.ganCho;
    /* Lỗi 1: lớp mở từ thanh Áp vào NGAY các em đang chọn (cùng đường chọn lớp có sẵn). ClassCreatePanel đã báo "Đã tạo lớp" — không toast thứ hai. */
    const h = moLop!.huong;
    const moi: Lop = { id: lop.id, code: lop.code, ft: h === 'fast_track', programmeCode: h === 'fast_track' ? null : h === 'hoc_lai' ? ma : ke, studentCount: 0, branchId: d.from.branchId, branchCode: d.from.branchCode };
    setLopMoiTam((m) => [...m, moi]);
    ungVien.push(moi); lopCua.set(moi.id, moi);   // cùng lượt vẽ này (apNgay → apCho đọc danh sách ngay)
    if (typeof g === 'object') chonLopNhom(g.nhom as KhoaNhom, lop.id); else if (g === 'thanh') apNgay({ lop: lop.id }); else doi(g, { lop: lop.id });
    setMoLop(null); kh.reload();
  };
  const lopMoiProps = moLop && {
    khoa: t('cho {n} HV · {lop}', { lop: d.from.code, n: typeof moLop.ganCho === 'object'
      ? dongNhomHuong(moLop.ganCho.nhom as KhoaNhom).filter((r) => !doiLopRieng.has(r.e.id)).length : moLop.ganCho === 'thanh' ? chon.size : 1 }),
    macDinh: { branchId: d.from.branchId, chuongTrinh: moLop.huong === 'fast_track' ? 'FT' : moLop.huong === 'hoc_lai' ? ma ?? undefined : ke ?? undefined,
      loTrinh: moLop.huong === 'fast_track' ? 'LT1' : null, startPeriodId: d.goiYLopMoi?.startPeriodId ?? null, previousClassId: d.from.id },
    onClose: () => setMoLop(null), onDone: xongLopMoi,
  };

  /* ------------------------------------------------------------------ PANEL (khe 720 ở Công việc): Bàn giao / Mở lớp mới THAY nội dung, "‹ Quay lại", phần đang sửa giữ nguyên */
  if (panel) {
    const veChot = { nhan: t('Chốt lộ trình'), onClick: () => { setBanGiao(null); setMoLop(null); } };
    if (banGiao !== null) return <BanGiaoPanel classId={classId} mon={null} lenhId={banGiao} onClose={panel.onDong} onDone={lamMoi} quayLai={veChot} />;
    if (lopMoiProps) return <ClassCreatePanel moHoSo={false} {...lopMoiProps} quayLai={veChot} />;
    const quyChe = qcChot || luatKvChu ? { chu: qcChot?.chu ?? luatKvChu ?? '', chiTiet: [qcChot?.chiTiet, qcChot && luatKvChu].filter(Boolean).join(' ') || undefined } : null;
    return (
      <KhungPanel tieuDe={t('Chốt lộ trình')} onDong={panel.onDong} quyChe={quyChe}
        /* N126 ⑭ (v25 A1 + v30 d19): dòng phụ CHỈ "a/b HV đã chốt" — hạn ở khối đầu (không lặp), "Mở ở trang riêng" vào ⋯. */
        dau={{ dong2: laQl && !ds.length ? [d.from.code] : laQl ? [d.from.code, <span key="dem" className={`tabular-nums ${mauChot}`}>{t('{a}/{b} HV đã chốt', { a: daChot, b: ds.length })}</span>]
          : [d.from.code, ...(d.nguoiChot ? [t('{ten} sẽ chốt', { ten: d.nguoiChot })] : [])],   /* N295 ⑯: việc giao cho người không chốt được — nói ai chốt */
          ghim: <MenuDong giuMenu nhan={t('Thao tác phụ')} lopNut={NUT_DONG} muc={[{ key: 'trang', nhan: t('Mở ở Hồ sơ Lớp'), onChon: () => navigate(`/hoc-vien/lop/${classId}?xem=cuoi-khoa`) }]} /> }}
        chan={chan ? { trai: <span className="min-w-0 text-[13px] text-slate-300">{chanTrai}</span>, chinh: <span className="flex items-center gap-2 max-sm:w-full max-sm:[&>button]:flex-1">{chanNut}</span>, dongTren: dt && chon.size > 0 ? apSheet : undefined } : {}}>
        <div className="mt-3 grid gap-2.5">{!ds.length ? thanHet : than}</div>
        {hopCon}
      </KhungPanel>
    );
  }

  return (
    <>
      {/* Lề dưới: nút tròn Nhắc việc không đè nút Chốt của dòng cuối. */}
      <section className="card mb-20 overflow-clip" aria-label={t('Cuối khoá · {lop}', { lop: d.from.code })}>
        {dauThe}
        {bangMoi && ds.length > 0 ? <>{dauTrang}{rong || bangTrang}{dsDaChuyen && <div className="p-4">{dsDaChuyen}</div>}{hopCon}</> : <>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3.5 text-sm tabular-nums text-dim">
          {d.tuanCuoiKhoa && <b className="text-slate-100">Final {tuanLich(d.tuanCuoiKhoa, h)}</b>}
          <span>{t('{n} HV', { n: ds.length })}</span>
          {laQl && ds.length > 0 && <span className={mauChot}>{t('{a}/{b} HV đã chốt', { a: daChot, b: ds.length })}</span>}
          {chipHan}
        </div>
        <div className="grid gap-2.5 px-4 pb-4 max-sm:px-3">{!ds.length ? thanHet : than}</div>
        {((chan && ds.length > 0) || (dt && chon.size > 0)) && (
          <div className="ck-chan sticky bottom-0 z-20 border-t shadow-xl" style={{ background: 'var(--surface)', borderColor: 'var(--line)' }}>
            {dt && chon.size > 0 && (laQl ? apSheet : <div className="grid grid-cols-2 items-center gap-2 border-b px-3 py-2.5" style={{ borderColor: 'var(--accent)', background: 'var(--accent-soft)' }}>
              <span className="col-span-2 flex items-center justify-between gap-2 text-sm font-semibold tabular-nums">{t('{n} HV đã chọn', { n: chon.size })}{boChon}</span>{nxChungO}</div>)}
            {chan && <div className="flex flex-wrap items-center gap-2.5 px-4 py-3 max-sm:[&>span:first-child]:basis-full max-sm:[&>button]:flex-1">{chan}</div>}
          </div>
        )}
        {hopCon}
        </>}
      </section>
      {moLop && lopMoiProps && <ClassCreatePanel moHoSo={false} {...lopMoiProps} />}
      {banGiao !== null && <BanGiaoPanel classId={classId} mon={null} lenhId={banGiao} onClose={() => setBanGiao(null)} onDone={lamMoi} />}
    </>
  );
}

/** Panel Chốt lộ trình ở Công việc (khe 720): vai xem như trang hồ sơ lớp. */
export function PanelChotLoTrinh({ classId, maLop, onDong, onDone }: { classId: number; maLop?: string | null; onDong: () => void; onDone?: () => void }) {
  const vai = vaiXemHocVien(useSession().session?.roles);
  return <CuoiKhoaLop classId={classId} emMo={null} onDaMoEm={() => undefined} theoVai={!!vai && vai !== 'cx'} panel={{ onDong, onDone, maLop }} />;
}
