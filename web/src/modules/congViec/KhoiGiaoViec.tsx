import { createContext, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { DauMuc } from '../../ui/DauMuc.tsx';
import { doiHopTuXong } from '../../ui/HopTuXong.tsx';
import { KhuonThan, type OKhuon } from './KhuonThan.tsx';
import { ApiError, api, invalidate } from '../../lib/api.ts';
import { lamMoiYThucTheo } from '../yThuc/kieu.ts';
import { useApi } from '../../lib/useApi.ts';
import { useSession } from '../../lib/session.tsx';
import { DongHan } from '../../ui/DongHan.tsx';
import { HanBam } from '../../ui/HanBam.tsx';
import { ONgay } from '../../ui/ONgay.tsx';
import { BaoDuongCha, BaoMucDau, KheTen, NUT_DONG, useBaoDangSua, useBaoXongViec, GacRoiPanel } from '../../ui/KhungPanel.tsx';
import { HtViecNay, MoViecBuoc } from '../yThuc/moViecBuoc.ts';
import { useBamNgoai } from '../../ui/useBamNgoai.ts';
import { NoiTren } from '../../ui/NoiTren.tsx';
import { AnhNguoi, NguoiAnh } from '../../ui/AnhNguoi.tsx';
import { ChonNguoi, type NguoiTrongDs, type TimXa } from '../../ui/PeoplePicker.tsx';
import { toastDaHuyQd } from '../../lib/huyQuyetDinh.ts';
import { useToast } from '../../ui/Toast.tsx';
import { hoanTacXoa } from '../../lib/thungRac.ts';
import { NutChon } from '../../ui/ui.tsx';
import { ChuNhe, OSoan } from '../../ui/ChuDinhDang.tsx';
import { HaiBan } from '../../ui/HaiBan.tsx';
import { useGocO } from '../../ui/useGocO.ts';
import { HangAnh, boAnhVuaDan, useAnhO, type AnhO, type TepO } from '../../ui/HangAnh.tsx';
import { TepXem } from '../../ui/BangChung.tsx';
import { MuiChev } from '../../ui/HangNhom.tsx';
import { ChuDich, type NguonDich } from '../../ui/ChuDich.tsx';
import { DauKhan, IconKhan } from '../../ui/BieuTuong.tsx';
import { GiuChoKhanDong, NutKhanDong } from '../../ui/NutKhanDong.tsx';
import { ROLE_LABEL, TRAN_CHU_DAI, bacDu, gacRoiViec, locNguoiChon, loiLyDoTuChoi, nenHoiHoanThanh, ngayGioHop, ngayNgan, vuotTran, type NguoiChon } from '@shared/domain/index.ts';
import { dich, dichDu, t } from '@shared/i18n/index.ts';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { kemGio } from '../../../../shared/domain/hienThiNgay.ts';
import { useNgayHan } from '../../ui/hanNgan.ts';
import { lucVn } from './gioVn.ts';
import { nguoiHien } from './nguoiHien.ts';
import type { Tuyen } from '../yThuc/kieu.ts';
import type { TuyenCha, ViecConBuoc } from './MucViecCon.tsx';
import { ViPhamCuaViec, type ViPhamCuaViecDong } from '../yThuc/TraLai.tsx';
import { TrangThaiViec } from '../../ui/TrangThaiViec.tsx';

/**
 * KHỐI PHỤ TRÁCH · HẠN · THEO DÕI (GV-2, N58; mockup `thiet-ke/v22/giao-viec.html` G1–G4, G7) — đầu thân MỌI panel việc giao được (Trao đổi với PH về vi phạm · tình hình ·
 * Meeting, Phối hợp SOS một việc, Trao đổi với PH về kết quả Test, Hỏi tình hình, phần Meeting). Một nguồn: `GET /giao-viec/:loai/:id`; nút theo cờ máy chủ
 * (`coTheDoiNguoi` · `coTheSuaHan` · `coTheSuaTheoDoi`), không tự suy. Hạn = `DongHan` (một chỗ sửa hạn). Mỗi thao tác máy chủ trả lại khối → vẽ ngay, không GET thêm.
 */
/* BAOPH-0 / TUYEN-1 (N72 ⑥): + Xử lý vi phạm (`xu_ly`, id = em) · Đã thực hiện (`da_thuc_hien`, id = lần xử lý). */
export type LoaiGiao = 'bao_ph' | 'phoi_hop' | 'tinh_hinh' | 'meeting' | 'tra_lai' | 'xu_ly' | 'da_thuc_hien' | 'nhan_tin' | LoaiKhung;
/** LPB-1 (N73 ⑤): việc có khung — cùng danh sách máy chủ (`khungViec.ts` `LOAI_KHUNG`). */
export type LoaiKhung = 'buoc_tiep' | 'thi_that' | 'bo_sung_ho_so' | 'ban_giao' | 'ban_giao_mon' | 'ban_giao_gv' | 'chot_lo_trinh' | 'xep_lich_mt';
type Nguoi = { id: number; ten: string | null };
export type KhoiGv = {
  /** N223 ⑤ (chỉ trong kết quả nút trạng thái): việc đã ở trạng thái vừa bấm — người khác vừa bấm / bấm đôi. */ daCo?: true;
  /** `van_hanh` (VH-2): việc Vận hành — thao tác đi `/mgmt-tasks` qua `thaoTac`, không qua `/giao-viec`. */
  loai: LoaiGiao | 'van_hanh'; id: number; tieuDe: string; /** N167: tên máy (không " · HV") · tên người dùng đặt (null = theo máy). */ tenMay?: string; tenRieng?: string | null; /** N637: bấm vào tên là sửa. */ coTheSuaTen?: boolean; studentId: number; mo: boolean; branchId: number | null;
  phuTrach: (Nguoi & { /** N369: dòng nhắc theo luật — `id` = 0, ảnh theo tài khoản này. */ anhId?: number | null })[]; macDinh: Nguoi[]; duocGiao: boolean; giaoBoi: Nguoi | null; giaoLuc: string | null;
  han: string | null; /** N326: giờ của hạn (trống = hết ngày). */ gio?: string | null; hanMacDinh: string | null; hanChon: string | null; coTheSuaHan: boolean;
  /** N119: người xem là người NHẬN qua giao tay — bấm Hạn mở hộp "Đề nghị hạn mới" (`coTheSuaHan` false). `hanDeNghi` = thẻ đang chờ Head (Rút khi `cuaToi`). */
  deNghiHan?: boolean; hanDeNghi?: { id: number; han: string; gio?: string | null; lyDo: string | null; nguoi: string | null; cuaToi: boolean; /** PR-03: người giao thẻ chờ — null = Head. */ choTen?: string | null } | null;
  /** PR-03 (K3-01, mockup v39 `.vt-dn`): người xem Duyệt / Từ chối đề nghị hạn ngay ở khối Hạn (việc tay: người giao · Head / QT chi nhánh). */ coTheDuyetHan?: boolean;
  /** Trao đổi với PH "Chờ GV sửa" (TL-1): hạn tạm dừng — không tô quá hạn. */ tamDung?: boolean;
  /** N362 mục 7: Đề nghị bỏ đang chờ Head, hạn đang lùi. */ choBo?: boolean;
  /** N434: việc "Chọn bước SOS" → lượt của nó. */ chonBuoc?: number;
  /** TL-2: hạn do máy tính lại sau khi GV gửi lại (không "đã chỉnh"). */ hanTinhLai?: boolean; /** khoá Hoàn tác của lần sửa hạn vừa lưu (Bàn giao cả lớp / môn) */ hanLan?: number;
  theoDoi: (Nguoi & { nguon: string; vai: string | null })[]; toiTheoDoi: boolean; coTheDoiNguoi: boolean; coTheSuaTheoDoi: boolean; hoanTacDuoc: boolean;
  /** Đợt 8 · Việc 2: người xem từng giữ việc, nay người khác giữ — dòng "Đã giao cho …" đầu panel. */ daGiaoCho?: string;
  /** GV-3 (N62): Mô tả tuỳ chọn — `noiDung` gửi lại làm `moTaCu` khi sửa (so-và-đổi); người theo dõi chỉ đọc (`coTheSuaMoTa` của máy chủ). */
  moTa: { noiDung: string; suaBoi: string | null; suaLuc: string } | null; coTheSuaMoTa: boolean; /** Việc giao tay: quyền tệp riêng (`canTep`); không có → theo quyền sửa ô. */ coTheSuaTep?: boolean; /** PR-C: Mô tả thuộc lần xử lý này (gửi lại khi sửa) · lý do ô chỉ đọc. */ lanMoTa?: number; khoaMoTa?: string;
  /** N632: người xem chỉ qua Tuyến (web điền, `loai:khoa` của tuyến) — gửi kèm khi Dịch. */ xemQua?: string;
  /** Chỉ đọc qua tuyến mà không được đọc nội dung: bỏ hẳn khối Mô tả / Kết quả (K8). */ khongDoc?: true;
  /** N174: Mô tả lập sẵn của việc vi phạm (máy chủ `moTaViPham`) — chữ điền sẵn khi chưa có mô tả, như `moTaMacDinh`. */ moTaTuDong?: string | null;
  /** N187: chữ GV ghi trong Mô tả lập sẵn — đoán ngôn ngữ cho nút Dịch. */ chuGv?: string[];
  /** L61: vi phạm của việc Ý thức (việc chính · Thực hiện · Trao đổi với PH · trả lại) + Trả lại từng dòng (máy chủ `viPhamCuaViec`); việc khác / không quyền xem: null. */
  viPham?: ViPhamCuaViecDong[] | null;
  /** KHAN (N84): cờ Khẩn cấp · người xem bật / tắt được (máy chủ: người giao · Head / Quản trị / CX / GĐCN). */ khan?: boolean; coTheKhan?: boolean;
  /** N153 ③: Xoá việc (Thùng rác + Hoàn tác) — Bàn giao chuyển lớp / đổi GV; máy chủ kiểm quyền. */ coTheXoa?: boolean;
  lichSu: { truong: string; cu: string | null; moi: string | null; cuTen: string | null; moiTen: string | null; nguoi: string | null; luc: string; thay?: string }[];
  /** BAOPH-0 (N72 ⑥): việc con (N59) gắn việc này — Vận hành không có (việc con ở `subtasks`). */
  viecCon?: ViecConBuoc[];
  /** LOI-4: máy chủ cho tạo / tick / sửa hạn việc con. */ quanViecCon?: boolean;
  /** TUYEN-0: tuyến đi cùng khối (Tình hình · Xử lý vi phạm · Đã thực hiện). */
  tuyen?: Tuyen | null;
  meeting?: { phan: 'xep_lich' | 'ket_qua'; ten: string; phoiHopId: number | null; /** N282 */ xuLyId?: number | null; hetHieuLuc?: boolean; coPh?: boolean; trangThai: 'mo' | 'xong' | 'bo'; ngayGio: string | null; gioHop?: string | null; ketQua: string | null;
    xongBoi: string | null; xongLuc: string | null; nhapHoBoi: string | null; coTheLam: boolean;
    /** Họp đã huỷ trong dữ liệu cũ · được Khôi phục họp (máy chủ `khoiPhucHop`). */ huy?: { lyDo: string | null; nguoi: string | null; luc: string } | null; coTheKhoiPhuc?: boolean };
  /** CV-M2 (N100, N105, N113): nút trạng thái — null = việc có luồng riêng (không nút). */
  hoanThanh?: { xong: boolean; coThe: boolean; /** N295 ⑱: GV đã rút vi phạm — chữ "Đã rút" mờ thay nút. */ daRut?: boolean; /** Đợt 42a: tuyến SOS hết bước, chỉ còn Case — chữ "Chỉ còn Case", không ô hạn, bấm = Mở lại. */ chiCase?: boolean } | null;
  /** CV-M2: khối Kết quả / ghi chú (chưa ghi ở khối → chữ của luồng cũ). */
  ketQua?: { noiDung: string; suaBoi: string | null; suaLuc: string | null } | null; coTheSuaKetQua?: boolean;
  /** N244: tệp `gv_<loai>` (ảnh Mô tả / Kết quả theo `khoi`) — cùng lượt đọc khối. Không có (việc vận hành) = hàng ảnh tự tải. */ tep?: TepO[];
  /** CV-M2 (N91): mô tả việc chính "SOS · {HV}" cho việc con. */
  /** PR-C: + việc con của Xử lý vi phạm (`xu_ly`, id = lần xử lý) — chữ GVCN; `khoa` = lý do chỉ đọc. */
  /** N296: `tinh_hinh` = chữ GV gửi (chỉ đọc). `sos` / `bac`: chip ngữ cảnh ở đầu panel (`chipNguon`). */
  viecChinh?: { loai: 'sos' | 'xu_ly' | 'tinh_hinh'; sos?: number | null; bac?: string | null; id: number; moTa: string | null; tuDong: boolean; coTheSua: boolean; khoa?: string | null; /** Đợt 72 (N571): tệp của việc chính, chỉ xem. */ tep?: TepO[] } | null;
  /** N573: việc con giao tay — chữ người gõ + tệp của việc chính, dòng gập sẵn, chỉ xem. */ moTaChinh?: { chu: string | null; tep: TepO[] } | null;
  /** N204 ④ (L16): việc chính Chuyển lớp (khung) chứa việc — Trao đổi với PH · Nhận thông tin · Bàn giao · Bàn giao môn. */
  khungChinh?: TuyenCha | null;   // N212: + tuyến của việc chính (panel việc con vẽ khối Tuyến của việc chính)
  /** CV-M2 (N112): số việc con còn mở. */
  conMo?: number;
};
export const duongGiaoViec = (loai: KhoiGv['loai'], id: number) => `/giao-viec/${loai}/${id}`;

/**
 * VH-2: thao tác của khối cho loại việc có đường riêng (việc Vận hành: `PATCH /mgmt-tasks/:id`). Không truyền → đường chung `/giao-viec` (GV-2).
 * Mỗi hàm trả lại khối mới (máy chủ trả bản ghi sau khi lưu → vẽ ngay).
 */
export type ThaoTacKhoi = {
  doiNguoi: (g: KhoiGv, userId: number | null) => Promise<KhoiGv>;
  hoanTacNguoi: (g: KhoiGv) => Promise<KhoiGv>;
  /** `gio` (N326): `HH:MM`, null = hết ngày. */ suaHan: (g: KhoiGv, han: string | null, gio: string | null, /** khoá Hoàn tác (`hanLan`) */ hoanTac?: number) => Promise<KhoiGv>;
  themTheoDoi: (g: KhoiGv, ids: number[]) => Promise<KhoiGv>;
  boTheoDoi: (g: KhoiGv, userId: number) => Promise<KhoiGv>;
  /** KHAN (N84): bật / tắt Khẩn cấp — `khanCu` = ngược lại (409 khi người khác vừa đổi). Không truyền → đường chung. */
  datKhan?: (g: KhoiGv, bat: boolean) => Promise<KhoiGv>;
  /** CV-2 (N113): nút trạng thái Đang làm ⇄ Hoàn thành. Không truyền → `POST /giao-viec/:loai/:id/hoan-thanh`. */
  hoanThanh?: (g: KhoiGv, xong: boolean, nhanh?: boolean) => Promise<KhoiGv>;   // PR-10: `nhanh` = Hoàn tác trên toast (máy chủ không dời hạn / chuông)
  /** PR-C: lưu ô Mô tả / Kết quả / Mô tả việc chính. Không truyền → `PUT …/chu`. */ suaChu?: (g: KhoiGv, khoi: KhoiChuKey, noiDung: string, noiDungCu: string) => Promise<KhoiGv>;
  /** Chủ của ảnh Mô tả / Kết quả (mặc định `gv_{loai}` · id việc). */ chuTep?: string;
  /** Chữ khi chưa có người phụ trách (mặc định "Head chi nhánh" — người theo luật). */ trong?: string;
  /** Loại việc không có người phụ trách theo luật → hộp Đổi người không có "Về mặc định". */ khongMacDinh?: boolean;
};
export const thaoTacChung: ThaoTacKhoi = {
  doiNguoi: (g, userId) => api.post<KhoiGv>(`${duongGiaoViec(g.loai, g.id)}/phu-trach`, { userId, phuTrachCu: g.duocGiao ? g.phuTrach[0]?.id ?? null : null }),
  hoanTacNguoi: async (g) => { const r = await api.post<KhoiGv | { ok: true }>(`${duongGiaoViec(g.loai, g.id)}/phu-trach/hoan-tac`); return r && 'loai' in r ? r : g; },   // AU-2111: đã đảo, không còn quyền xem
  suaHan: (g, han, gio, hoanTac) => api.post<KhoiGv>(`${duongGiaoViec(g.loai, g.id)}/han`, { han, hanCu: g.loai === 'tinh_hinh' ? g.han : g.hanChon, gio, gioCu: g.gio ?? null, hoanTac }),
  themTheoDoi: async (g, ids) => { const r = await api.post<KhoiGv | { ok: true }>(`${duongGiaoViec(g.loai, g.id)}/theo-doi`, { userIds: ids }); return r && 'loai' in r ? r : g; },   // tự thêm lại, không còn quyền xem
  boTheoDoi: async (g, userId) => { const r = await api.del<KhoiGv | { ok: true }>(`${duongGiaoViec(g.loai, g.id)}/theo-doi/${userId}`); return r && 'loai' in r ? r : g; },
  datKhan: (g, bat) => api.post<KhoiGv>(`${duongGiaoViec(g.loai, g.id)}/khan`, { khan: bat, khanCu: !bat }),
  /* CV-M2b: máy chủ trả phần đổi (trạng thái · Kết quả · còn n việc con · dòng Nhật ký mới) — ghép vào khối đang có. */
  hoanThanh: (g, xong, nhanh) => hoanThanhGv(g, xong, nhanh ? { nhanh } : {}),
  suaChu: (g, khoi, noiDung, noiDungCu) => api.put<KhoiGv>(`${duongGiaoViec(g.loai, g.id)}/chu`, { khoi, noiDung, noiDungCu, ...(khoi === 'mo_ta' && g.lanMoTa ? { lan: g.lanMoTa } : {}) }),
};
/** CV-M2b · N219 A5 Q4 (`them.cung`: việc Trao đổi với PH khác của cùng em xong / mở lại cùng lần bấm). */
export async function hoanThanhGv(g: KhoiGv, xong: boolean, them: { cung?: readonly number[]; nhanh?: true } = {}): Promise<KhoiGv> {
  const { lichSuMoi, ...d } = await api.post<Pick<KhoiGv, 'mo' | 'hoanThanh' | 'ketQua' | 'conMo'> & Partial<KhoiGv> & { lichSuMoi?: KhoiGv['lichSu'] }>(`${duongGiaoViec(g.loai, g.id)}/hoan-thanh`, { xong, ...them });
  /* N284 ①: ghép MỌI cờ máy chủ trả (quyền thêm việc con, xoá, khẩn… đổi theo trạng thái) — panel đúng ngay, không tải lại. Mở lại: hạn đã qua → máy chủ dời hôm nay + 3, trả hạn mới. */
  return { ...g, ...d, lichSu: [...g.lichSu, ...(lichSuMoi ?? [])] };
}
/**
 * Sau mọi thao tác giao việc: danh sách việc + tab Đang theo dõi + hồ sơ HV đọc lại. R3-T5 (rà 24/11): biết em (`sid`) → `/students` chỉ hồ sơ đúng em
 * (`lamMoiYThucTheo`), không tải lại hồ sơ em khác đang mở; `/classes` giữ rộng (không rõ lớp — trang Công việc không gắn đường lớp nào).
 */
/* #2606 lệch 7: + Tuyến (`/tuyen/…`, panel Meeting đọc tuyến cùng `/phoi-hop-sos/:id/meeting`) — sau Hoàn thành / đổi hạn, người, khối Tuyến trong panel vẽ lại (một GET mỗi tuyến đang mở). */
/** N252: nhiều HV (Hoàn thành {n} HV) → MỘT lượt làm mới cho cả nhóm, không n lượt. */
export const lamMoiGiaoViec = (sid?: number | null | readonly (number | null | undefined)[]) => lamMoiYThucTheo(['/my-work', '/tong-quan', '/students', '/y-thuc', '/classes', '/tuyen', '/phoi-hop-sos'], { studentIds: Array.isArray(sid) ? [...sid] : [sid as number | null | undefined] });
/** P1-02 (AUDIT-2111): Đổi người / Hoàn tác đổi người — báo danh sách Công việc giữ panel (việc rời "Của tôi") và đọc lại ngay để dòng ghi tên mới, KHÔNG qua `onDaDoi` (không tính "xong"). */
export const BaoDaGiao = createContext<(() => void) | null>(null);
/**
 * KC-1 (N126 ⑨): đổi THUỘC TÍNH việc (Khẩn · hạn · theo dõi · mô tả · kết quả) KHÔNG phải "đã làm xong" — danh sách Công việc (panel đang mở, chưa tải lại — T8)
 * áp ngay Khẩn / hạn vào dòng đang hiện (nhãn "Khẩn", lên đầu mục), không giấu dòng. `moLai` = vừa bấm lại Hoàn thành → dòng hiện lại.
 */
/** `khan` bỏ trống = không đổi cờ Khẩn của dòng (nơi báo không biết cờ, vd Bàn giao Mở lại). */
/** `taiLai` (PR-48): Hoàn tác đổi trạng thái việc ngoài khối (hoàn tác thu hồi / lần lưu xử lý) — danh sách tải lại MỘT lần (ngoại lệ T8), bỏ giữ chỗ "✓". */
export type DoiViec = { loai: string; id: number; khan?: boolean; han: string | null; gio?: string | null; moLai?: boolean; taiLai?: boolean; /** N637: tên vừa đổi (không đuôi " · HV"); `rieng` false = về tên hệ thống. */ ten?: { chu: string; rieng: boolean }; /** K2-L11: máy chủ báo việc đã giao người khác — không đổi gì ở việc, chỉ để danh sách so lại. */ daGiao?: true };
export const BaoDoiViec = createContext<((v: DoiViec) => void) | null>(null);

/** Đọc khối + bản máy chủ vừa trả sau thao tác (`dat`) — không GET lại. */
export function useGiaoViec(loai: LoaiGiao, id: number | null | undefined) {
  const { data, error, reload } = useApi<KhoiGv>(id ? duongGiaoViec(loai, id) : null, [loai, id]);
  const [ban, setBan] = useState<KhoiGv | null>(null);
  useEffect(() => setBan(null), [data]);
  return { g: ban ?? data, error, reload, dat: setBan };
}

/** GV-3 (PTA chốt): nhãn chip theo VAI máy chủ trả (`theoDoi[].vai`), không theo nguồn — dòng người dùng thêm cũng có nhãn. */
const NHAN_VAI: Record<string, string> = { gvcn: 'GVCN', tvv: 'TVV', gv_ghi: 'GV ghi', head: 'Head', gdcn: ROLE_LABEL.branch_director, cx: 'CX', lead_tvv: ROLE_LABEL.lead_consultant, admin: 'Admin', qt: 'Quản trị', gv: 'GV', bpxl: 'CVXL',
  giao: 'Người giao', viec_con: 'Việc con', nhac: 'được nhắc', tag: 'được nhắc' };   // N197: vào theo dõi vì được nhắc trong bình luận   // PR ① (L04a): người theo dõi mặc định
/** Lỗi thao tác: 409 = người khác vừa đổi → báo tại chỗ + tải lại khối (thao tác người dùng không mất: hộp giữ lựa chọn). */
type Loi = { chu: string; xungDot: boolean; /** Đợt 3 · Việc 12: máy chủ chặn theo luật (vd Xếp lịch tự xong theo Kết quả họp — N67), không phải lưu hỏng. */ tin?: boolean };
const loiCua = (e: any): Loi => ({ chu: e?.message ?? t('Không lưu được'), xungDot: e instanceof ApiError && e.status === 409, tin: e instanceof ApiError && !!e.details?.tuXong });

export function KhoiGiaoViec({ g: gGoc, mo = true, dat, reload, gon, chiHan, anTheoDoi, anDoi, onDaDoi, onXoa, tenHv, anChu, sauMoTa, sauKetQua, thanhThem, oHt, sauDau, sauHan, oHan, thaoTac = thaoTacChung, ...o }: Omit<OKhuon, 'dau' | 'moTaChinh' | 'moTa' | 'ketQua'> & {
  /** Đợt 3 · Việc 8: ô Hạn panel tự vẽ (Theo dõi BC đợt sửa hạn được — `OHanKhoi`) thay giá trị hạn của khối. */ oHan?: ReactNode;
  /** Đợt 41b: dòng trạng thái ngay dưới khối đầu, trên Mô tả (SOS chờ Head duyệt phần bỏ). */ sauDau?: ReactNode;
  /** N171 [XM-1]: chữ ngay sau ngày hạn (lô: "· n HV khác"). */ sauHan?: ReactNode;
  /** N171 (mockup v35): ô Trạng thái do panel vẽ — lô "n/N đã báo", việc lẻ dấu ○ / ✓ bấm được (thay nút Hoàn thành chung). */ oHt?: ReactNode;
  /** Dòng gọn ngay dưới Mô tả (vd Phụ huynh · ☎). */ sauMoTa?: ReactNode;
  /** Việc giao tay: chip tệp / link ngay dưới Kết quả · nút 📎 trên thanh định dạng của hai ô chữ. */ sauKetQua?: ReactNode; thanhThem?: ReactNode;
  /** CV-2: panel tự vẽ khối chữ (việc chính SOS — đường lưu riêng). */ anChu?: boolean;
  /** CV-2: tên HV — dòng gập "Mô tả việc chính · SOS · {HV}" khi khối không mang tuyến. */ tenHv?: string;
  g: KhoiGv;
  /** A1-03 (AUDIT-2111): panel biết việc đã đóng (vd vi phạm trả lại đã xử lý) trước khi khối tải lại — khối chỉ đọc. */ mo?: boolean; dat: (g: KhoiGv) => void; reload: () => void;
  /** VH-2: đường lưu riêng (việc Vận hành). */ thaoTac?: ThaoTacKhoi;
  /** Phần Meeting (G8): ô hẹp hơn, chỉ hai dòng Phụ trách · Hạn — Theo dõi gộp một dòng cho cả việc (`DongTheoDoiChung`). */
  gon?: boolean;
  /** Không vẽ dòng Phụ trách (phần Meeting của người khác — gọn một dòng). */ chiHan?: boolean;
  anTheoDoi?: boolean;
  /** TL-2 (mockup v22 T4a, ghi chú mục 3): việc "Vi phạm bị trả lại" về đúng người ghi — không nút "Đổi" trên web. */ anDoi?: boolean;
  /** Sửa hạn / mô tả / theo dõi xong — nơi gọi báo danh sách. Đổi người đi đường `BaoDaGiao` (không phải "xong"). */
  onDaDoi?: () => void;
  /** N153 ③: xoá xong — nơi gọi đóng panel. */ onXoa?: () => void;
}) {
  const ngayHan = useNgayHan();   // N176 ②: hạn dd/mm/yy trong Công việc
  const { session } = useSession();
  const toi = session?.user?.id;
  const toast = useToast();
  /* A1-03: panel biết việc vừa đóng mà khối chưa tải lại → chỉ đọc. Chủ SP 09/12 chiều: việc ĐÃ XONG sửa như lúc đang làm — Phụ trách · Hạn theo cờ máy chủ (việc đã bỏ: cờ tắt). */
  const g: KhoiGv = gGoc.mo && !mo ? { ...gGoc, mo: false, coTheDoiNguoi: false, coTheSuaHan: false } : gGoc;
  useBaoXongViec(gon ? null : !g.mo);   // PR-20b B5-02: việc đã xong → đầu panel thôi tô hạn (khối gọn = phần người khác: không báo)
  const [hop, setHop] = useState(false);
  const nutDoi = useRef<HTMLButtonElement>(null);
  /* Agent PR-38c · Cần thiết 3: đổi Phụ trách làm panel vẽ lại (người xem từ "theo dõi" thành người giữ việc) → dải "✓ Đã giao · Hoàn tác" giữ theo việc ở cấp module. */
  const khoaVua = `${gGoc.loai}:${gGoc.id}`;
  const [vuaGiao, datVua] = useState(() => { const v = VUA_GIAO.get(khoaVua); return v && v.het > Date.now() ? v : null; });
  const setVuaGiao = (v: { chu: string; het: number } | null) => { if (v) VUA_GIAO.set(khoaVua, v); else VUA_GIAO.delete(khoaVua); datVua(v); };
  const [loi, setLoi] = useState<Loi | null>(null);
  const baoDoi = useContext(BaoDoiViec);
  useEffect(() => { if (gGoc.daGiaoCho) baoDoi?.({ loai: gGoc.loai, id: gGoc.id, han: gGoc.han, daGiao: true }); }, [khoaVua, gGoc.daGiaoCho]);   // eslint-disable-line react-hooks/exhaustive-deps
  /* KC-1: `onDaDoi` (nơi gọi = "đã làm", panel tải lại phần của nó) CHỈ khi đổi TRẠNG THÁI (Hoàn thành / mở lại); đổi thuộc tính chỉ báo danh sách áp vào dòng.
     Báo danh sách SAU `onDaDoi`: mở lại → dòng vừa bị giấu như "đã xong" hiện lại (cập nhật trạng thái chạy theo thứ tự). */
  const daDoi = (moi: KhoiGv, doiTrangThai = false) => {
    dat(moi); lamMoiGiaoViec(moi.studentId);
    if (doiTrangThai) onDaDoi?.();
    baoDoi?.({ loai: moi.loai, id: moi.id, khan: !!moi.khan, han: moi.han, gio: moi.gio ?? null, moLai: doiTrangThai && !moi.hoanThanh?.xong });
  };
  /* PR-25 (bấm thử): hạn đổi từ ngoài khối (gửi / rút / Hoàn tác đề nghị bỏ → tải lại khối) → dòng danh sách theo ngay như đổi hạn tại ô (KC-1), không chờ đóng panel. */
  const hanTruoc = useRef<{ id: number; han: string | null; gio: string | null; khan: boolean } | null>(null);
  useEffect(() => {
    const t0 = hanTruoc.current;
    hanTruoc.current = { id: g.id, han: g.han, gio: g.gio ?? null, khan: !!g.khan };
    if (!gon && t0?.id === g.id && (t0.han !== g.han || t0.gio !== (g.gio ?? null) || t0.khan !== !!g.khan)) baoDoi?.({ loai: g.loai, id: g.id, khan: !!g.khan, han: g.han, gio: g.gio ?? null });
  }, [g.id, g.han, g.gio, g.khan]);   // eslint-disable-line react-hooks/exhaustive-deps
  const baoDaGiao = useContext(BaoDaGiao);
  const daGiao = (moi: KhoiGv) => { dat(moi); lamMoiGiaoViec(moi.studentId); baoDaGiao?.(); };

  const ten = (n: Nguoi) => n.ten ?? t('(đã xoá)');
  const nguoiPt = g.phuTrach.length ? g.phuTrach.map(ten).join(', ') : thaoTac.trong ?? t('Head chi nhánh');
  const anhPt = g.phuTrach.length ? <span className="ds-nguoi">{g.phuTrach.map((x, i) => <NguoiAnh key={i} id={x.anhId ?? x.id} ten={ten(x)} />)}</span> : <b>{nguoiPt}</b>;
  const laToi = toi != null && g.phuTrach.some((x) => x.id === toi);
  /* N63 ⑦ (A2-15): "Trao đổi với PH về kết quả Test" nằm ở "Của tôi" của Head (lời 11/11) — khối ghi "Phụ trách {GVCN} · Head làm được" để khỏi hiểu là việc người khác.
     `tieuDe` do máy chủ dựng (`tenViec('bao_ph_tvv')`), không dịch. */
  const headLam = !laToi && g.mo && g.loai === 'phoi_hop' && g.tieuDe.startsWith('Trao đổi với PH về kết quả Test') && !!session?.nav?.workOps;
  /* N628: ở dưới nút Trạng thái, không ở ô Hạn: chữ dài làm ô Hạn giãn, bóp tên người phụ trách. */
  const chuChoBo = g.choBo && gGoc.mo && <span className="kgv-con">{t('Chờ duyệt bỏ')}</span>;
  /* N147: DongHan gửi lần đổi kế ngay khi lần trước xong (chưa chắc đã vẽ lại) → lần kế so trên khối máy chủ vừa trả (`hanChon` mới), không khối cũ. */
  const gHan = useRef<KhoiGv | null>(null);
  useEffect(() => { gHan.current = null; }, [g]);
  const suaHan = async (han: string | null, _hanCu: string | null, _hoanTac: boolean, gio: string | null, _gioCu: string | null, dau?: number | null) => {
    const moi = await thaoTac.suaHan(gHan.current ?? g, han, gio, dau ?? undefined);
    gHan.current = moi;   // N147: "✓ Đã lưu · Hoàn tác" cạnh ngày (DongHan) — không toast trùng
    daDoi(moi);
    return moi.hanLan;
  };
  /* N119: người nhận giao tay — bấm Hạn = hộp "Đề nghị hạn mới"; đang chờ → "chờ Head duyệt · {ngày}" + Rút (Hoàn tác ngắn). */
  const [hopHan, setHopHan] = useState(false);
  const nutHan = useRef<HTMLButtonElement>(null);
  const dn = g.mo ? gGoc.hanDeNghi ?? null : null;
  const rutDeNghi = async () => {
    if (!dn) return;
    setLoi(null);
    try {
      await api.post(`/yeu-cau/${dn.id}/rut`);
      dat({ ...gGoc, hanDeNghi: null }); lamMoiGiaoViec(g.studentId); invalidate('/yeu-cau');
      toast.hoanTac(t('Đã rút đề nghị đổi hạn'), () => void api.post(`/yeu-cau/${dn.id}/rut/hoan-tac`).then(() => { invalidate('/yeu-cau'); reload(); }, (e) => setLoi(loiCua(e))), { key: `dn:${g.loai}:${g.id}` });
    } catch (e: any) { setLoi(loiCua(e)); reload(); }
  };
  /* PR-03 (K3-01, mockup v39 `.vt-dn`): người giao Duyệt / Từ chối ngay ở khối Hạn — cùng đường hộp `/yeu-cau/:id/duyet|tu-choi`; xong = MỘT GET chi tiết (hạn + bản mới)
     + danh sách Công việc (dòng "Duyệt hạn" rời). Hoàn tác = Huỷ quyết định (thẻ về chờ; Duyệt thì hạn về hạn cũ — máy chủ chặn khi hạn đã đổi sau). */
  /* PR-03 (K3-01): quyết / Hoàn tác đề nghị hạn = đổi trạng thái dòng "Duyệt hạn" → `onDaDoi` (danh sách giữ dòng mờ + gạch khi máy chủ không còn trả, hiện lại sau Hoàn tác). */
  const sauQuyet = () => { reload(); lamMoiGiaoViec(g.studentId); invalidate('/yeu-cau'); if (g.loai === 'van_hanh') invalidate('/mgmt-tasks'); onDaDoi?.(); };
  const quyetHan = async (duyet: boolean, lyDo?: string): Promise<boolean> => {
    if (!dn) return false;
    setLoi(null);
    try {
      const r = await api.post<{ coTheHuy?: boolean }>(`/yeu-cau/${dn.id}/${duyet ? 'duyet' : 'tu-choi'}`, duyet ? {} : { lyDo });
      sauQuyet();
      const chu = duyet ? t('Đã duyệt hạn {ngay}', { ngay: kemGio(ngayHan(dn.han), dn.gio) }) : t('Đã từ chối đề nghị hạn — {ten} nhận lý do', { ten: dn.nguoi ?? t('người đề nghị') });
      const huy = () => void api.post(`/yeu-cau/${dn.id}/huy-quyet-dinh`).then(() => { sauQuyet(); toastDaHuyQd(toast, dn.id, sauQuyet); }, (e) => setLoi(loiCua(e)));
      if (r?.coTheHuy) toast.hoanTac(chu, huy, { key: `dn:${g.loai}:${g.id}` }); else toast.push('ok', chu);
      return true;
    } catch (e: any) { setLoi(loiCua(e)); reload(); return false; }
  };
  const nguoiDuyet = dn?.choTen ?? t('Head');
  /* KHAN (N84): bật / tắt tại chỗ, Hoàn tác ngắn (toast) như bỏ theo dõi — Hoàn tác = đổi ngược lại một lần. */
  const [dangKhan, setDangKhan] = useState(false);
  const doiKhan = async (bat: boolean, choHoanTac = true) => {
    if (dangKhan) return;
    setDangKhan(true); setLoi(null);
    try {
      daDoi(await (thaoTac.datKhan ?? thaoTacChung.datKhan!)(g, bat));
      if (choHoanTac) toast.hoanTac(bat ? t('Đã bật Khẩn cấp') : t('Đã tắt Khẩn cấp'), () => void doiKhan(!bat, false), { key: `khan:${g.loai}:${g.id}` });
    } catch (e: any) { setLoi(loiCua(e)); if (loiCua(e).xungDot) reload(); } finally { setDangKhan(false); }
  };
  const hoanTac = async () => {
    setVuaGiao(null);
    try { daGiao(await thaoTac.hoanTacNguoi(g)); toast.push('ok', t('Đã hoàn tác')); }
    catch (e: any) { setLoi(loiCua(e)); if (loiCua(e).xungDot) reload(); }
  };

  /* CV-2 (N100, N105, N112, N113): nút trạng thái "Đang làm" ⇄ "Hoàn thành" — chỉ việc liên phòng ban (`hoanThanh` máy chủ); bấm lại = mở lại; Hoàn tác ngắn (toast). */
  const [dangHt, setDangHt] = useState(false);
  const [hanDoi, setHanDoi] = useState<{ truoc: string | null; gio: string | null; n: number } | null>(null);   // PR-36b (c): Mở lại dời hạn → DongHan báo tại ô
  /* N129 (chủ SP 02/12): Trao đổi với PH không Hoàn thành khi Kết quả trống — lý do ngay dưới nút + mở ô Kết quả (`moKq` đổi = ô Kết quả mở sẵn, con trỏ trong ô).
     Ô Kết quả đang có chữ chưa lưu (blur đang lưu) → để máy chủ quyết, không chặn nhầm. */
  const [chanHt, setChanHt] = useState(false);
  const [moKq, setMoKq] = useState(0);
  const goc = useRef<HTMLDivElement>(null);
  const idChan = useId();
  /* N272 a1: lần lưu ô Kết quả đang chạy (rời ô vì bấm Hoàn thành) — Hoàn thành chờ nó xong rồi xét theo chữ VỪA LƯU, không chặn nhầm / dựng lại ô rỗng. */
  const kqDang = useRef<Promise<string> | null>(null);
  /** Chữ Kết quả còn chưa lưu (lần lưu trước lỗi) — Hoàn thành lưu lại chữ đó trước (như `useEmBaoPh`). */
  const kqGhi = useRef<(() => void) | null>(null);
  useEffect(() => { if (g.ketQua?.noiDung?.trim()) setChanHt(false); }, [g.ketQua?.noiDung]);
  const kqHop = g.meeting?.phan === 'ket_qua';   // Đợt 3 · e (PTA 22/12): Kết quả họp theo mẫu Trao đổi với PH — chưa ghi Kết quả thì không xong
  /** Trả false = chưa đổi được (thiếu Kết quả, lỗi) — nơi gọi dừng tại chỗ. */
  const doiHoanThanh = async (xong: boolean, choHoanTac = true): Promise<boolean> => {
    if (dangHt) return false;
    let kq = g.ketQua?.noiDung ?? '';
    if (xong && !kqDang.current && kqGhi.current) { kqGhi.current(); if (!kqDang.current) return false; }   // không lưu được (quá dài): ô tự báo
    if (kqDang.current) { try { kq = await kqDang.current; } catch { return false; } }   // lưu lỗi: ô tự báo "Chưa lưu · Thử lại"
    const dangGo = !!goc.current?.querySelector('[data-o=ketQua] [contenteditable]')?.textContent?.trim();
    if (xong && (g.loai === 'bao_ph' || kqHop) && !kq.trim() && !dangGo) { setChanHt(true); if (g.coTheSuaKetQua) setMoKq((n) => n + 1); return false; }
    setChanHt(false);
    setDangHt(true); setLoi(null);
    try {
      const { daCo, ...moi } = await (thaoTac.hoanThanh ?? thaoTacChung.hoanThanh!)(g, xong, !choHoanTac);   // PR-10: lần gọi từ toast = Hoàn tác nhanh
      daDoi(moi, true);
      daGo.current = false;
      if (xong) setHanDoi(null);   // Hoàn tác Mở lại: máy chủ trả hạn cũ — ô hạn hết "Đã đổi hạn · Hoàn tác"
      if (!xong && (moi.han !== g.han || (moi.gio ?? null) !== (g.gio ?? null))) setHanDoi((x) => ({ truoc: g.loai === 'tinh_hinh' ? g.han : g.hanChon, gio: g.gio ?? null, n: (x?.n ?? 0) + 1 }));
      /* N223 ⑤: máy chủ không làm lại — báo trạng thái thật, đọc lại, không toast "Hoàn thành". */
      if (daCo) { toast.push('ok', xong ? t('Việc đã xong từ trước — đã tải lại') : t('Việc đã mở từ trước — đã tải lại')); reload(); return true; }
      const ten = g.tieuDe.split(' · ')[0];
      if (choHoanTac) toast.hoanTac(xong ? `${t('Hoàn thành')} · ${ten}` : `${t('Mở lại')} · ${ten}`,   /* v35 b1: "✓ Hoàn thành · {việc} · Hoàn tác" · N273 c16: "Bỏ hoàn thành" → "Mở lại" */
        () => void doiHoanThanh(!xong, false), { key: `ht:${g.loai}:${g.id}` });
      return true;
    } catch (e: any) {
      /* YT-3 (N129 cùng mẫu): việc con Phối hợp SOS — máy chủ đòi Nội dung (`toiThieuGhiChu` theo cấu hình mốc) mà Kết quả trống → lý do dưới nút + mở ô Kết quả. */
      if (xong && g.loai === 'phoi_hop' && e?.status === 400 && e?.details?.thieuNoiDung && !kq.trim() && !dangGo) { setChanHt(true); if (g.coTheSuaKetQua) setMoKq((n) => n + 1); }
      else { setLoi(loiCua(e)); if (loiCua(e).xungDot) reload(); }
      return false;
    } finally { setDangHt(false); }
  };
  const ht = gGoc.hoanThanh ?? null;
  /* N294 ①: vừa gõ Kết quả trong lần mở này mà bấm "Việc tiếp ›" / "Đóng" / ✕ → chờ ô lưu xong rồi hỏi "Hoàn thành luôn?" ngay trên nút vừa bấm. */
  const daGo = useRef(false);
  const [hoiHt, setHoiHt] = useState<{ nut: HTMLElement; tra: (x: 'ht' | 'luu' | null) => void } | null>(null);
  const gac = useRef<(nut: HTMLElement) => Promise<boolean>>(async () => true);
  gac.current = async (nut) => {
    if (kqDang.current) { try { await kqDang.current; } catch { return false; } await new Promise((r) => setTimeout(r, 60)); }   // một nhịp cho khối vẽ lại theo bản vừa lưu
    return hoiSau.current(nut);
  };
  const hoiSau = useRef<(nut: HTMLElement) => Promise<boolean>>(async () => true);
  hoiSau.current = async (nut) => {
    return gacRoiViec({
      nenHoi: nenHoiHoanThanh({ vuaGo: daGo.current, coThe: !!ht?.coThe, xong: !!ht?.xong, daRut: !!ht?.daRut, ketQua: g.ketQua?.noiDung }),
      hoi: async () => {
        const tra = await new Promise<'ht' | 'luu' | null>((r) => setHoiHt({ nut, tra: r }));
        setHoiHt(null);
        if (tra === null) nut.focus();
        return tra;
      },
      hoanThanh: () => htBam.current(true), doiViecChinh: doiHopTuXong,
    });
  };
  const htBam = useRef(doiHoanThanh); htBam.current = doiHoanThanh;
  const dkGac = useContext(GacRoiPanel);
  const coHt = !!ht?.coThe && !oHt && !anChu;
  useEffect(() => {
    if (!dkGac || !coHt) return undefined;
    dkGac((nut) => gac.current(nut));
    return () => dkGac(null);
  }, [dkGac, coHt]);
  /* CV-2 (mockup v30 d11): việc con của "SOS · {HV}" → dòng mờ "SOS · {HV} ›" trên tên panel; bấm = mở việc chính (khi có trong danh sách Công việc). */
  const baoCha = useContext(BaoDuongCha);
  const moViec = useContext(MoViecBuoc);
  const chinhId = gGoc.viecChinh?.loai === 'sos' ? gGoc.viecChinh.id : null;
  const khung = gGoc.khungChinh ?? null;
  useEffect(() => {
    if (!baoCha || chiHan) return undefined;   // L16: khối gọn (Meeting của SOS) cũng là việc con — có nút Quay lại việc chính
    if (chinhId != null) baoCha({ nhan: gGoc.tuyen?.cha?.ten ?? (tenHv ? `SOS · ${tenHv}` : 'SOS'), onClick: moViec?.({ loai: 'sos_cha', id: chinhId, ten: gGoc.tuyen?.cha?.ten ?? null }) ?? null, khoa: `sos_cha:${chinhId}` });
    /* N204 ④: việc con của khung Chuyển lớp — mở việc chính (panel Vận hành, tuyến khung). */
    else if (khung) baoCha({ nhan: khung.ten, onClick: moViec?.({ loai: 'mgmt', id: khung.id }) ?? null, khoa: `mgmt:${khung.id}` });
    else return undefined;
    return () => baoCha(null);
  }, [baoCha, chinhId, tenHv, khung?.id]);   // eslint-disable-line react-hooks/exhaustive-deps
  const nutKhan = !chiHan && g.coTheKhan && g.mo
    ? <button type="button" className="nut-khan" aria-pressed={!!g.khan} aria-disabled={dangKhan || undefined} onClick={() => void doiKhan(!g.khan)}
        title={g.khan ? t('Tắt Khẩn cấp') : t('Bật Khẩn cấp')}><span className={g.khan ? 'text-bad' : 'text-faint'}><IconKhan /></span>{t('Khẩn cấp')}</button>
    : g.khan && g.loai !== 'van_hanh' ? <span className="nut-khan tinh"><DauKhan chu /></span> : null;

  const dau = (
    <>
      {vuaGiao && <DaiVuaGiao chu={vuaGiao.chu} het={vuaGiao.het} onHet={() => setVuaGiao(null)} onHoanTac={() => void hoanTac()} />}
      {loi && (
        <p role={loi.tin ? 'status' : 'alert'} className={`m-0 flex flex-wrap items-center gap-2 rounded-lg border px-3 py-2 text-sm ${loi.tin ? '' : 'border-late-line bg-late-bg'}`}
          style={loi.tin ? { borderColor: 'var(--line-strong)', background: 'var(--surface-2)' } : undefined}>
          {!loi.tin && <b className="text-late">{t('Chưa lưu.')}</b>}<span className="min-w-0 flex-1">{loi.chu}</span>
          <button type="button" className="link min-h-[44px] appearance-none border-0 bg-transparent p-0 font-semibold sm:min-h-0" onClick={() => setLoi(null)}>{t('Đóng')}</button>
        </p>
      )}
      {/* CV-2 (N113, mockup v30 `.kgv3`): ô Trạng thái riêng bên trái (cao hai hàng) · bên phải hàng 1 Phụ trách · Hạn + Khẩn cấp ngay cạnh ngày, hàng 2 Theo dõi (N413).
          Việc có luồng riêng (không nút trạng thái — N105): chỉ phần bên phải. Nhãn cùng bề rộng → giá trị hai hàng thẳng cột. */}
      <div role="group" aria-label={t('Trạng thái, phụ trách, hạn, theo dõi')} className={`kgv ${ht || oHt ? 'co-ht' : ''} ${chiHan ? 'chi-han' : ''}`}>
        {oHt && <span className="kgv-ht">{oHt}{chuChoBo}</span>}
        {ht && !oHt && (
          <span className="kgv-ht">
            {/* PTA soi #2719 (N152): không quyền Hoàn thành → nhãn trạng thái tĩnh (như `.nut-khan.tinh`), không nút khoá trông như bấm được. */}
            {/* Đợt 3 (PTA 22/12, K8): việc Đã bỏ — nhãn tĩnh như Đã rút / Đã huỷ, không nút "Chưa hoàn thành". */}
            {(ht.daRut || g.meeting?.huy || (!gGoc.mo && !ht.xong && !ht.coThe)) && !ht.xong ? <span className="nut-ht tinh">{ht.daRut ? t('Đã rút') : g.meeting?.huy ? t('Đã huỷ') : g.choBo ? t('Tạm dừng') : g.loai === 'van_hanh' ? t('Đã dừng') : t('Đã bỏ')}</span>
              /* N292 ③ (thay N247 ②): một cặp nhãn "Chưa hoàn thành" / "Hoàn thành" (`TrangThaiViec`); bấm bật / tắt như cũ. */
              : ht.chiCase ? <TrangThaiViec xong={false} moLai dang={dangHt} chu={t('Chỉ còn Case')} onClick={ht.coThe ? () => void doiHoanThanh(false) : undefined} />
              : <TrangThaiViec xong={ht.xong} dang={dangHt} onClick={ht.coThe ? () => void doiHoanThanh(!ht.xong) : undefined}
                chu={!gGoc.mo && !ht.xong ? (g.choBo ? t('Tạm dừng') : t('Đã bỏ')) : undefined} />}
            {/* N112: việc chính đã Hoàn thành mà còn việc con mở → "còn n việc con" ngay dưới nút. */}
            {ht.xong && (gGoc.conMo ?? 0) > 0 && <span className="kgv-con">{t('còn {n} việc con', { n: gGoc.conMo })}</span>}
            {chuChoBo}
            {chanHt && !ht.xong && <span key={moKq} id={idChan} role="alert" className="kgv-con chan">{kqHop ? t('Còn thiếu Kết quả ↑') : g.coTheSuaKetQua ? t('Ghi Kết quả trước khi Hoàn thành.') : t('Chờ người phụ trách ghi Kết quả.')}</span>}
          </span>
        )}
        {!chiHan && (
          <span className="kgv-o kgv-pt">
            <span className="kgv-nhan">{t('Phụ trách')}</span>
            <span className="kgv-gt">
              {/* TUYEN-1 (C7): tên trong Ô BẤM — bấm thẳng là đổi (không nút "Đổi"); không quyền → chữ trơn. */}
              {g.coTheDoiNguoi && !anDoi
                ? <button ref={nutDoi} type="button" className="o-bam" aria-haspopup="dialog" aria-expanded={hop} aria-label={t('Đổi người phụ trách: {ten}', { ten: nguoiPt })}
                  onClick={() => setHop(true)}>{anhPt}<span aria-hidden className="mui">▾</span></button>
                : <span className="o-bam khoa">{anhPt}</span>}
              {headLam && <span className="text-[13px] text-faint">{t('Head làm được')}</span>}
            </span>
          </span>
        )}
        {!anTheoDoi && !chiHan && <span className="kgv-o kgv-theo"><DongTheoDoi ds={[g]} dat={(x) => daDoi(x[0])} reload={reload} thaoTac={thaoTac} /></span>}
        {/* PR-20b (N242): việc đã xong không có hạn → không vẽ ô "Hạn: Chưa có hạn" (khối vô nghĩa; Khẩn cũng không còn dùng). */}
        {(g.mo || g.han) && !ht?.chiCase && <span className="kgv-o kgv-han">
          <DongHan khoi={(giaTri, daLuu) => <><span className="kgv-nhan">{t('Hạn')}</span><span className="kgv-gt">
            {oHan || (g.deNghiHan && g.mo && !dn && !g.tamDung
              ? <HanBam ref={nutHan} nhan={t('Đề nghị hạn mới')} ten={g.han ? kemGio(ngayHan(g.han), g.gio) : t('Chưa có hạn')} onClick={() => setHopHan(true)}>{giaTri}</HanBam> : giaTri)}{sauHan}{!ht && !oHt && chuChoBo && <span className="w-0 min-w-full basis-full">{chuChoBo}</span>}
            {nutKhan ? <>{nutKhan}<GiuChoKhanDong /></> : <NutKhanDong />}
            {daLuu && <span className={`w-0 min-w-full basis-full ${g.coTheSuaHan ? 'pl-2' : ''}`}>{daLuu}</span>}</span></>}
            tamDung={g.tamDung} han={g.han} gio={g.gio ?? null} hanMacDinh={g.hanMacDinh} hanChon={g.hanChon} xong={!g.mo} suaDuoc={g.coTheSuaHan} onLuu={suaHan} onTaiLai={reload} doiNgoai={hanDoi} />
        </span>}
        {dn && <DongDeNghiHan dn={dn} han={g.han ? kemGio(ngayHan(g.han), g.gio) : null} ngay={kemGio(ngayHan(dn.han), dn.gio)} nguoiDuyet={nguoiDuyet} duyetDuoc={!!g.coTheDuyetHan && !dn.cuaToi}
          onRut={() => void rutDeNghi()} onQuyet={quyetHan} />}
      </div>
      {hop && (
        <HopNho nhan={t('Đổi người phụ trách')} nut={nutDoi} onDong={() => { setHop(false); nutDoi.current?.focus(); }}>
          <HopDoiNguoi g={g} thaoTac={thaoTac} onDong={() => { setHop(false); nutDoi.current?.focus(); }} onXong={(moi, tenMoi) => {
            setHop(false); daGiao(moi);
            /* B3-04 (AUDIT-2111): Về mặc định có cùng dải "✓ … · Hoàn tác" như Giao (máy chủ đã lưu bản đảo — `hoanTacDuoc`). */
            const chu = moi.duocGiao ? t('Đã giao cho {ten}', { ten: tenMoi }) : t('Đã về người phụ trách mặc định');
            if (moi.duocGiao || moi.hoanTacDuoc) setVuaGiao({ chu, het: Date.now() + 10_000 });
            else toast.push('ok', chu);
          }} onXungDot={() => { reload(); invalidate('/my-work'); }} />
        </HopNho>
      )}
      {hoiHt && (
        <HopNho nhan={t('Hoàn thành luôn?')} nut={{ current: hoiHt.nut }} onDong={() => hoiHt.tra(null)}>
          <div className="grid gap-3 p-4">
            <p className="m-0 text-sm font-semibold">{t('Hoàn thành luôn?')}</p>
            <div className="flex justify-end gap-2">
              <button type="button" className="btn min-h-[44px] sm:min-h-0" onClick={() => hoiHt.tra('luu')}>{t('Chỉ lưu')}</button>
              <button type="button" autoFocus className="btn btn-primary min-h-[44px] sm:min-h-0" onClick={() => hoiHt.tra('ht')}>{t('Hoàn thành')}</button>
            </div>
          </div>
        </HopNho>
      )}
      {hopHan && (
        <HopNho nhan={t('Đề nghị hạn mới')} nut={nutHan} onDong={() => { setHopHan(false); nutHan.current?.focus(); }}>
          <HopDeNghiHan g={g} onDong={() => { setHopHan(false); nutHan.current?.focus(); }} onXong={(moi) => {
            setHopHan(false); daDoi(moi); invalidate('/yeu-cau'); toast.push('ok', t('Đã gửi đề nghị — chờ {ten} duyệt', { ten: moi.hanDeNghi?.choTen ?? t('Head') }));
          }} />
        </HopNho>
      )}
    </>
  );
  const coChu = !gon && !chiHan && !anChu && (g.loai !== 'van_hanh' || !!thaoTac.suaChu);
  const luuChu = (khoi: KhoiChuKey, cu: string | null) => (noiDung: string) => {
    const p = (thaoTac.suaChu ?? thaoTacChung.suaChu!)(gGoc, khoi, noiDung, cu ?? '').then((moi) => { daDoi(moi); if (khoi === 'ket_qua') daGo.current = !!noiDung.trim(); return noiDung; });
    if (khoi === 'ket_qua') { kqDang.current = p; const bo = () => { if (kqDang.current === p) kqDang.current = null; }; p.then(bo, bo); }
    return p.then(() => {});
  };
  const chuTep = thaoTac.chuTep ?? (g.loai === 'van_hanh' ? 'task' : `gv_${g.loai}`);
  const vc = gGoc.viecChinh ?? null;
  const hn = useHn();
  const coVc = !!vc && (!!vc.moTa || vc.coTheSua || (vc.loai === 'xu_ly' && !!gGoc.viPham?.length));
  return (
    <HtViecNay.Provider value={coHt ? { xong: !!ht?.xong, dang: dangHt, bam: () => void doiHoanThanh(!ht?.xong) } : null}>
    <div ref={goc} className="relative">
      {gGoc.daGiaoCho && <HangDaGiao ten={gGoc.daGiaoCho} />}
      <KhuonThan {...o} dau={sauDau ? <>{dau}{sauDau}</> : dau} nhanXet={coVc && o.nhanXet} casePa={coVc && o.casePa}
        moTaChinh={coChu && g.moTaChinh ? <MoTaChinhGap key={g.id} m={g.moTaChinh} nguon={dichO(g, 'giao_viec_mo_ta_chinh')?.nguon} /> : coChu && coVc && <><OMoTaChinh g={gGoc} vc={vc!} luu={luuChu} reload={reload} />
          {vc!.loai !== 'sos' && !!gGoc.viPham?.length && <section aria-label={t('Vi phạm')} className="muc-pn">
            <DauMuc chu={t('Vi phạm')} phai={vc!.bac && <span className="vp-phai">{t('Xử lý')} <b>{bacDu(dich(vc!.bac))}</b></span>} />
            <ViPhamCuaViec ds={gGoc.viPham} hn={hn} onDoi={reload} moSan={gGoc.mo} /></section>}</>}
        moTa={coChu && <>{/* Đợt 72 (N571): nhắc nhở cũ không có lần xử lý nên không có Mô tả việc chính — vẫn đủ vi phạm + tệp. */!coVc && gGoc.loai === 'bao_ph' && !!gGoc.viPham?.length && <section aria-label={t('Vi phạm')} className="muc-pn"><DauMuc chu={t('Vi phạm')} /><ViPhamCuaViec ds={gGoc.viPham} hn={hn} onDoi={reload} moSan={gGoc.mo} /></section>}<OMoTa g={gGoc} nhan={coVc || g.moTaChinh ? t('Mô tả việc con') : t('Mô tả')} chuTep={chuTep} luu={luuChu} reload={reload} onXoa={onXoa} thanhThem={thanhThem} />{sauMoTa}{/* N293 ①, N323: việc chính thì Nhận xét GV, Case đứng sau Mô tả của nó */!coVc && <>{o.nhanXet}{o.casePa}</>}</>}
        ketQua={coChu && g.hoanThanh && !g.khongDoc && <><OKetQua key={moKq} g={gGoc} moSan={moKq > 0} loiTu={chanHt ? idChan : undefined} ghiNgoai={kqGhi} chuTep={chuTep} luu={luuChu} reload={reload} thanhThem={thanhThem} />{sauKetQua}</>} />
    </div>
    </HtViecNay.Provider>
  );
}

/** Đợt 8 · Việc 2 (K8 một dòng trạng thái): người từng giữ mở lại việc đã giao đi — cùng kiểu hàng "Hoàn thành" đầu panel. */
export function HangDaGiao({ ten }: { ten: string }) {
  return (
    <div className="flex items-center gap-2 border-b pb-2.5 pt-3 text-[14px]" style={{ borderColor: 'var(--line)' }}>
      <span className="text-[12px] font-semibold text-[color:var(--text-faint)]">{t('Đã giao cho')}</span><b className="font-semibold">{ten}</b>
    </div>
  );
}

/**
 * CV-2 (N100, N97, N102, N112): các ô chữ của khuôn — Mô tả việc chính (việc con của SOS / Xử lý vi phạm) · Mô tả / Mô tả việc con · Kết quả (chỉ việc có nút trạng thái).
 * Một đường lưu `PUT /giao-viec/:loai/:id/chu` (so-và-đổi, 409 khi người khác vừa sửa).
 */
type KhoiChuKey = 'mo_ta' | 'ket_qua' | 'mo_ta_chinh';
type PropO = { thanhThem?: ReactNode; g: KhoiGv; luu: (khoi: KhoiChuKey, cu: string | null) => (noiDung: string) => Promise<void>; reload: () => void };

/** N632: nguồn dịch một ô của khối. Việc chính SOS (tệp `gv_sos`) và dòng nhắc (`k:…`) có tên loại riêng ở máy chủ. */
const dichO = (g: KhoiGv, bang: string, chuTep?: string): { nguon: NguonDich } | undefined => (g.id
  ? { nguon: { bang, id: g.id, cot: chuTep === 'gv_sos' ? 'sos' : String(g.loai).startsWith('k:') ? 'khoa' : g.loai, tuyen: g.xemQua } } : undefined);

/** PR-C (N293 ②): chữ việc chính — cùng kiểu mục như mọi ô, bấm chữ là sửa khi đủ quyền. */
function OMoTaChinh({ g, vc, luu, reload }: PropO & { vc: NonNullable<KhoiGv['viecChinh']> }) {
  const sos = vc.loai === 'sos';
  const anh = useAnhO({ ownerType: 'gv_sos', ownerId: sos ? vc.id : 0, khoi: 'mo_ta', tenO: t('Mô tả việc chính'), tep: sos ? vc.tep : [], onDoi: reload });
  return (
    <OChu nhan={t('Mô tả việc chính')} chu={vc.tuDong ? null : vc.moTa} macDinh={vc.tuDong ? vc.moTa : null} suaDuoc={vc.coTheSua} tran={TRAN_CHU_DAI} placeholder={t('Cần làm gì, lưu ý gì')} onLuu={luu('mo_ta_chinh', vc.tuDong ? '' : vc.moTa)} onTaiLai={reload}
      anh={sos ? { o: anh, coTheGo: () => vc.coTheSua } : undefined} dich={g.loai === 'van_hanh' ? undefined : dichO(g, 'giao_viec_mo_ta_chinh')}
      duoi={(vc.khoa || (!sos && !!vc.tep?.length)) && <>{!sos && <TepXem tep={vc.tep} tenO={t('Mô tả việc chính')} />}{vc.khoa && <p className="m-0 text-[13px] text-dim">{vc.khoa}</p>}</>} />
  );
}

/** N573: Mô tả của việc chính ở việc con giao tay — thanh gập như Case & phương án, gập sẵn; mở ra chữ + tệp, chỉ xem. */
export function MoTaChinhGap({ m, nguon, than }: { m: NonNullable<KhoiGv['moTaChinh']>; nguon?: NguonDich; /** Chữ nhiều phần (Chuyển lớp): nơi gọi tự vẽ thay `m.chu`. */ than?: ReactNode }) {
  const [mo, setMo] = useState(false);
  return (
    <div className="cpa-bo"><section className={`cpa ${mo ? '' : 'gap'}`} aria-label={t('Mô tả việc chính')}>
      <button type="button" className="cpa-dau" aria-expanded={mo} onClick={() => setMo(!mo)}>
        <h4>{t('Mô tả việc chính')}</h4>{!mo && <span className="cpa-tom">{m.tep.length ? t('{n} tệp', { n: m.tep.length }) : ''}</span>}
        <MuiChev noi nho mo={mo} cl="chev" />
      </button>
      {mo && <div className="grid gap-2 px-3.5 py-2.5 text-sm">{than ?? (m.chu && <div><ChuNhe oDiem chu={m.chu} /> <ChuDich anGoc chu={m.chu} nguon={nguon} /></div>)}<TepXem tep={m.tep} tenO={t('Mô tả việc chính')} /></div>}
    </section></div>
  );
}

function OMoTa({ g, nhan, chuTep, luu, reload, onXoa, thanhThem }: PropO & { nhan: string; chuTep: string; onXoa?: () => void }) {
  const [themMoTa, setThemMoTa] = useState(false);
  const moTa = g.moTa?.noiDung ?? null;
  const macDinh = g.moTaTuDong ?? null;
  /* N244: hàng ảnh của Mô tả / Kết quả — tệp đi cùng khối (`g.tep`); việc vận hành: tệp của việc (`task`). */
  const anh = useAnhO({ ownerType: chuTep, ownerId: g.id, khoi: 'mo_ta', tenO: t('Mô tả'), tep: g.tep, onDoi: reload });
  /* N137 (PTA 03/12): việc chưa có mô tả thì "Sửa nội dung" nằm ở ⋯ đầu panel — chỉ mở ô Mô tả tại chỗ (L05). */
  const baoMucDau = useContext(BaoMucDau);
  const tay = g.loai === 'van_hanh';   // N637: việc giao tay chưa có mô tả thì thấy luôn ô trống (`khuonTrong`)
  const suaNd = !moTa && !macDinh && !themMoTa && !!g.coTheSuaMoTa && g.mo && !tay;
  useEffect(() => {
    if (!baoMucDau || !suaNd) return undefined;
    baoMucDau('sua-nd', { key: 'sua-nd', nhan: t('Sửa nội dung'), onChon: () => setThemMoTa(true) });
    return () => baoMucDau('sua-nd', null);
  }, [baoMucDau, suaNd]);
  /* N153 ③: Xoá ở ⋯ đầu panel (cùng chỗ Xoá việc giao tay) — Hoàn tác trên thông báo, khôi phục cả Thùng rác. */
  const toast = useToast();
  const xoaDuoc = !!g.coTheXoa && g.mo && g.loai !== 'van_hanh';
  useEffect(() => {
    if (!baoMucDau || !xoaDuoc) return undefined;
    /* N189: + `/classes` — xoá / Hoàn tác từ hồ sơ lớp: dải Bàn giao tắt / hiện lại ngay (panel đã đóng, chỉ trang lớp còn nghe). */
    const lamMoi = () => { invalidate('/my-work'); invalidate('/lenh-chuyen'); invalidate('/classes'); reload(); };
    baoMucDau('xoa', { key: 'xoa', nhan: t('Xoá việc'), nguyHiem: true, keTruoc: 'do', onChon: () => void (async () => {
      try {
        const r = await api.del<{ thungRacId?: number }>(duongGiaoViec(g.loai, g.id));
        hoanTacXoa(toast, r?.thungRacId, t('Đã xoá việc Bàn giao'), lamMoi);
        lamMoi();
        onXoa?.();
      } catch (e: any) { toast.push('error', e?.message ?? t('Không xoá được — thử lại.')); }
    })() });
    return () => baoMucDau('xoa', null);
  }, [baoMucDau, xoaDuoc, g.loai, g.id]);   // eslint-disable-line react-hooks/exhaustive-deps
  /* Đợt 8 · Việc 3: khuôn của dòng nhắc (Nhập điểm, 5 dòng nhắc MT… — loại `k:…`) không có câu mặc định, không có ⋯ "Sửa nội dung" → người sửa được thấy ô trống để gõ; người chỉ xem không thấy khối. */
  const khuonTrong = (tay || String(g.loai).startsWith('k:')) && !!g.coTheSuaMoTa;
  if (g.khongDoc || !(moTa || themMoTa || macDinh || anh.coAnh || khuonTrong)) return null;
  return <OChu nhan={nhan} chu={moTa} macDinh={macDinh} suaDuoc={g.coTheSuaMoTa} tran={TRAN_CHU_DAI} moSan={themMoTa && !moTa} anh={{ o: anh, coTheGo: () => !!(g.coTheSuaTep ?? g.coTheSuaMoTa) }} thanhThem={thanhThem}
    luc={g.moTa?.suaLuc} boi={g.moTa?.suaBoi} placeholder={t('Cần làm gì, lưu ý gì')} onLuu={luu('mo_ta', moTa)} onTaiLai={reload} onXong={() => setThemMoTa(false)}
    duoi={g.khoaMoTa && <p className="m-0 text-[13px] text-dim">{g.khoaMoTa}</p>}
    dich={moTa || !String(g.loai).startsWith('k:') ? { ...dichO(g, 'giao_viec_mo_ta', chuTep), doan: moTa ? undefined : g.chuGv } : undefined} />;
}

/** N293: gợi ý trong ô Kết quả theo người làm — chỉ chữ mờ, không lưu. */
const goiYKq = (g: KhoiGv) => (g.loai === 'bao_ph' ? t('Đã báo PH gì, PH nói gì, hẹn gì')
  : g.loai === 'meeting' ? (g.meeting?.phan === 'xep_lich' ? t('Meeting ngày nào, mấy giờ, phòng nào') : g.meeting?.coPh ? t('PH nói gì, thống nhất gì') : t('HV nói gì, thống nhất gì')) : t('Ghi kết quả, ghi chú'));
export function OKetQua({ g, chuTep, moSan, loiTu, ghiNgoai, luu, reload, thanhThem }: PropO & { chuTep: string; moSan: boolean; loiTu?: string; ghiNgoai: { current: (() => void) | null } }) {
  const anh = useAnhO({ ownerType: chuTep, ownerId: g.id, khoi: 'ket_qua', tenO: t('Kết quả'), tep: g.tep, onDoi: reload });
  const chu = g.ketQua?.noiDung ?? null;
  return <OChu data-hd={g.loai === 'bao_ph' ? 'p-bao-ph-kq' : undefined} xong={!!g.hoanThanh?.xong} moSan={moSan && !!g.coTheSuaKetQua} loiTu={loiTu} nhan={t('Kết quả / ghi chú')} chu={chu} suaDuoc={!!g.coTheSuaKetQua} tran={TRAN_CHU_DAI} luc={g.ketQua?.suaLuc ?? null} boi={g.ketQua?.suaBoi}
    placeholder={goiYKq(g)} onLuu={luu('ket_qua', chu)} ghiNgoai={ghiNgoai} onTaiLai={reload} anh={{ o: anh, coTheGo: () => !!(g.coTheSuaTep ?? g.coTheSuaKetQua) }} thanhThem={thanhThem} dich={dichO(g, 'giao_viec_ket_qua', chuTep)} />;
}

/**
 * Cơ chế MỘT ô tự lưu (N97, N637: ô Mô tả / Kết quả và ô tên việc dùng chung): nháp, lưu khi rời ô, "✓ Đã lưu · Hoàn tác", lỗi giữ chữ + Thử lại, hai người cùng sửa.
 * `trongVeMay`: để trống = về chữ máy (`macDinh`), nên trống khi chưa có chữ riêng là không đổi. `chan`: chữ không lưu được (ô giữ mở, nơi gọi báo tại ô).
 */
function useLuuO({ chu, macDinh, suaDuoc, tran, luc, boi, moSan, trongVeMay, chan, onLuu, onTaiLai, onXong, anh, veBan }: {
  chu: string | null; macDinh?: string | null; suaDuoc: boolean; tran: number; luc?: string | null; boi?: string | null; moSan?: boolean; trongVeMay?: boolean; chan?: (nhap: string) => boolean;
  onLuu: (noiDung: string) => Promise<void>; onTaiLai: () => void; onXong?: () => void; anh?: { o: AnhO }; /** Vẽ bản của người kia trong "hai bản". */ veBan: (chu: string) => ReactNode;
}) {
  const id = useId();
  const [sua, setSua] = useState(!!moSan);
  const [nhap, setNhap] = useState(chu ?? macDinh ?? '');
  /* N272 a1: chữ máy chủ đổi lúc ô đang mở mà nháp chưa động (vd lần lưu trước vừa về) → ô theo chữ mới; không bao giờ lưu "" đè chữ vừa lưu.
     K3-L04: nháp đã động mà người khác vừa sửa → `mocO.trung`: không tự lưu nữa, hiện cả hai bản cho chọn. */
  const [tt, setTt] = useState<{ k: 'dang' } | { k: 'da'; luc: string; cu: string; /** Ảnh dán trong lượt vừa lưu — Hoàn tác gỡ cùng (N244 ③). */ anh: number[] } | { k: 'loi'; chu: string; xungDot: boolean } | null>(null);
  const mocO = useGocO(chu, nhap, setNhap, macDinh, sua || tt?.k === 'dang' || tt?.k === 'loi');
  const doi = nhap.trim() !== (chu ?? macDinh ?? '').trim() && !(trongVeMay && !chu && !nhap.trim());
  useEffect(() => { if (!mocO.cuaToi()) setTt((x) => (x?.k === 'da' || (x?.k === 'loi' && x.xungDot && !mocO.trung) ? null : x)); }, [chu]);   // eslint-disable-line react-hooks/exhaustive-deps -- người khác vừa sửa: "Hoàn tác" cũ sẽ đè chữ họ; bản mới trùng chữ mình thì hết xung đột
  /** Máy chủ vừa báo 409 mà bản mới chưa về: chưa biết người kia viết gì thì chưa lưu đè. */
  const cho409 = tt?.k === 'loi' && tt.xungDot;
  const qua = vuotTran(nhap, tran, chu ?? macDinh);   // N171 ①: chữ cũ / chữ máy điền giữ nguyên không bao giờ báo "Quá" — chỉ chặn khi đã sửa mà vẫn dài
  useBaoDangSua((sua && doi) || !!anh?.o.conDo);   // còn chữ chưa lưu / ảnh đang tải → Đóng panel hỏi "Bỏ chữ đang gõ?"
  const mo = () => { if (!suaDuoc) return; setNhap(chu ?? macDinh ?? ''); setSua(true); };
  const ghi = async (daChon = false) => {
    if (!doi) { if (cho409) setTt(null); setSua(false); onXong?.(); anh?.o.chot(); return; }
    if (!daChon && (mocO.trung || cho409)) return;
    if (qua || chan?.(nhap.trim()) || tt?.k === 'dang') return;
    setTt({ k: 'dang' });
    const truoc = chu ?? '';
    try {
      mocO.luuRoi(nhap.trim());
      await onLuu(nhap.trim());
      setTt({ k: 'da', luc: lucVn(new Date().toISOString()).slice(-5), cu: truoc, anh: anh?.o.chot() ?? [] });
      setSua(false); onXong?.();
    } catch (e: any) { mocO.luuRoi(null); const l = loiCua(e); setTt({ k: 'loi', chu: l.chu, xungDot: l.xungDot }); if (l.xungDot) onTaiLai(); }
  };
  /* PR-25 (K5 "✓ Đã lưu · Hoàn tác" tại ô): trả chữ trước lần lưu vừa rồi (xoá hết chữ cũng lấy lại được) — cùng đường lưu, kiểm xung đột như lưu thường. */
  const hoanTac = async (cu: string, anhVua: number[]) => {
    setTt({ k: 'dang' });
    try { mocO.luuRoi(cu); await onLuu(cu); await boAnhVuaDan(anhVua); setNhap(cu || macDinh || ''); setTt(null); if (anhVua.length) onTaiLai(); }
    catch (e: any) { mocO.luuRoi(null); const l = loiCua(e); setTt({ k: 'loi', chu: l.chu, xungDot: l.xungDot }); if (l.xungDot) { setNhap(cu); setSua(true); onTaiLai(); } }
  };
  const nhanTt = tt?.k === 'dang' ? <span role="status" className="vb-tt">{t('Đang lưu…')}</span>
    : tt?.k === 'da' ? <><span role="status" className="vb-tt da">{t('✓ Đã lưu {gio}', { gio: tt.luc })}</span>
      <button type="button" className="link min-h-[44px] appearance-none border-0 bg-transparent p-0 text-[13px] font-semibold sm:min-h-0" onClick={() => void hoanTac(tt.cu, tt.anh)}>{t('Hoàn tác')}</button></>
      : sua && doi ? <span className="vb-tt nhap">{t('Nháp')}</span> : null;
  const bao = mocO.trung && suaDuoc && tt?.k !== 'dang' ? (
        <HaiBan bao={boi && luc ? t('{nguoi} vừa sửa lúc {luc}', { nguoi: boi, luc: lucVn(luc).slice(-5) }) : t('Người khác vừa sửa')} kia={chu && veBan(chu)}
          onGiu={() => { mocO.nhan(); void ghi(true); }} onDung={() => { setTt({ k: 'da', luc: lucVn(luc ?? new Date().toISOString()).slice(-5), cu: nhap.trim(), anh: [] }); setNhap(chu ?? macDinh ?? ''); mocO.nhan(); setSua(false); }} />
      ) : tt?.k === 'loi' && (doi || !cho409) && (
        <span role="alert" className="flex flex-wrap items-center gap-2 rounded-lg border border-late-line bg-late-bg px-3 py-2 text-sm">
          <b className="text-late">{t('Chưa lưu.')}</b>
          <span className="min-w-0 flex-1">{tt.xungDot ? t('Người khác vừa sửa') : tt.chu}</span>
          <button type="button" className="link min-h-[44px] appearance-none border-0 bg-transparent p-0 font-semibold sm:min-h-0" onClick={() => { setSua(true); void ghi(true); }}>{t('Thử lại')}</button>
        </span>
      );
  return { id, sua, setTt, nhap, setNhap, tt, doi, cho409, qua, mo, ghi, nhanTt, bao };
}

/** Tên việc (cùng trần máy chủ). */
const TRAN_TEN = 200;
/**
 * N637: TÊN VIỆC ở đầu khung, bấm vào chữ là sửa tại chỗ; đứng vào chỗ tên của khung đang chứa (`KheTen`). `chu` = tên người dùng đặt, null = tên của khung.
 * `batBuoc`: việc giao tay phải có tên; việc máy sinh để trống = về tên hệ thống.
 */
export function OTen({ chu, suaDuoc, batBuoc, onLuu, onTaiLai }: { chu: string | null; suaDuoc: boolean; batBuoc?: boolean; onLuu: (ten: string) => Promise<void>; onTaiLai: () => void }) {
  const khe = useContext(KheTen), may = khe?.ten ?? '';
  const { id, sua, setTt, nhap, setNhap, tt, cho409, qua, mo, ghi, nhanTt, bao } = useLuuO({ chu, macDinh: may, suaDuoc, tran: TRAN_TEN, trongVeMay: !batBuoc, chan: (s) => !!batBuoc && !s, onLuu, onTaiLai, veBan: (s) => s });
  const o = useRef<HTMLTextAreaElement>(null), xem = useRef<HTMLSpanElement>(null), phim = useRef(false);
  useEffect(() => {
    if (sua) { const x = o.current; x?.focus(); x?.setSelectionRange(x.value.length, x.value.length); }
    else if (phim.current) { phim.current = false; xem.current?.focus(); }   // lưu bằng phím: con trỏ ở lại tên, Esc kế tiếp vẫn đóng khung
  }, [sua]);
  useLayoutEffect(() => { const x = o.current; if (x) { x.style.height = 'auto'; x.style.height = `${x.scrollHeight}px`; } }, [sua, nhap]);
  if (!khe?.el) return null;
  const trong = !!batBuoc && !nhap.trim(), ten = bacDu(chu || may);
  return createPortal(
    <>
      {sua ? (
        <textarea ref={o} id={id} rows={1} className="o-ten" value={nhap} aria-label={t('Tên việc')} aria-invalid={qua || trong || undefined} readOnly={tt?.k === 'dang'}
          onChange={(e) => { setNhap(e.target.value.replace(/[\r\n]+/g, ' ')); if (tt?.k !== 'dang' && !cho409) setTt(null); }} onBlur={() => void ghi()}
          onKeyDown={(e) => { if ((e.key === 'Enter' && !e.nativeEvent.isComposing) || e.key === 'Escape') { e.preventDefault(); phim.current = true; void ghi(); } }} />
      ) : suaDuoc ? (
        <span ref={xem} role="button" tabIndex={0} className="o-ten" aria-label={t('Sửa tên việc: {ten}', { ten })} onClick={mo}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); mo(); } }}>{ten}</span>
      ) : <span>{ten}</span>}
      {khe.duoi}{nhanTt}
      {(qua || (sua && trong) || bao) && <div className="o-ten-bao">{qua && <span role="alert" className="text-late">{t('Quá {n} ký tự — bớt chữ để lưu', { n: nhap.trim().length - TRAN_TEN })}</span>}
        {sua && trong && <span role="alert" className="text-late">{t('Tên việc không để trống.')}</span>}{bao}</div>}
    </>, khe.el);
}
/** Tên việc máy sinh (`PUT …/ten`, so-và-đổi theo tên riêng đang thấy). */
export function OTenMay({ g, dat, reload }: { g: KhoiGv; dat: (g: KhoiGv) => void; reload: () => void }) {
  const baoDoi = useContext(BaoDoiViec);
  return <OTen key={`${g.loai}:${g.id}`} chu={g.tenRieng ?? null} suaDuoc={!!g.coTheSuaTen} onTaiLai={reload} onLuu={async (ten) => {
    const moi = await api.put<KhoiGv>(`${duongGiaoViec(g.loai, g.id)}/ten`, { ten, tenCu: g.tenRieng ?? null });
    dat(moi); lamMoiGiaoViec(moi.studentId);
    baoDoi?.({ loai: moi.loai, id: moi.id, khan: !!moi.khan, han: moi.han, gio: moi.gio ?? null, ten: { chu: moi.tenRieng ?? moi.tenMay ?? '', rieng: !!moi.tenRieng } });
  }} />;
}

/** `OChu` có prop tên `dich` che hàm dịch. */
const dichCauMay = (s: string) => dich(s);
/**
 * MỘT Ô CHỮ bấm-là-sửa (N97): xem = khối chữ viền nhạt (giữ xuống dòng); bấm → ô gõ tại chỗ; rời ô hoặc Ctrl + Enter = lưu, Esc = thôi. Trạng thái cạnh nhãn:
 * trống → Nháp → Đang lưu… → ✓ Đã lưu hh:mm; lỗi giữ nguyên chữ + Thử lại (không báo xong khi chưa lưu). Không quyền → chữ trơn.
 */
export function OChu({ nhan, anNhan, duoi, chu, macDinh, suaDuoc, tran, placeholder, luc, boi, moSan, loiTu, thanhThem, onLuu, onTaiLai, onXong, dich, anh, xong, ghiNgoai, 'data-hd': hd }: {
  /** Đích "Chỉ cho tôi" của trang Hướng dẫn. */ 'data-hd'?: string;
  /** Nơi khác (nút Hoàn thành) lưu hộ chữ còn chưa lưu ở ô; null = không có gì chưa lưu. */ ghiNgoai?: { current: (() => void) | null };
  /** PR-36b (b): việc vừa Hoàn thành → bỏ "✓ Đã lưu · Hoàn tác" của ô (một thao tác một Hoàn tác — toast Hoàn thành), bấm nhầm không xoá chữ Kết quả. */ xong?: boolean;
  /** N244: hàng ảnh của ô (`useAnhO`) — trong khung ô khi soạn, dưới chữ khi xem; Huỷ bỏ cả ảnh mới dán trong lượt sửa (Hoàn tác). */ anh?: { o: AnhO; coTheGo: (r: TepO) => boolean };
  /** N187: nút Dịch dưới khối chữ (ngoài vùng bấm-là-sửa) — chỉ khi chữ đang thấy đúng là chữ máy chủ đọc để dịch. */ dich?: { nguon?: NguonDich; doan?: string[] };
  /** Nút thêm trên thanh định dạng khi soạn (📎 đính tệp — chủ SP 03/12). */ thanhThem?: ReactNode;
  /** N129: id câu báo lỗi ở nơi khác (câu chặn dưới nút Hoàn thành) — ô mang aria-invalid + aria-describedby. */ loiTu?: string;
  /** Chữ máy điền sẵn khi chưa có chữ (vẽ như chữ thường, sửa thì bắt đầu từ chữ này). */ macDinh?: string | null;
  /** PR-C: phần thuộc mục này, ngay dưới chữ (nút, dải tệp…). */ duoi?: ReactNode;
  nhan: string; anNhan?: boolean; chu: string | null; suaDuoc: boolean; tran: number; placeholder?: string; /** Lần sửa gần nhất (máy chủ) — "Đã lưu hh:mm". */ luc?: string | null; /** Người sửa gần nhất: câu báo khi hai người cùng sửa. */ boi?: string | null;
  moSan?: boolean; onLuu: (noiDung: string) => Promise<void>; onTaiLai: () => void; onXong?: () => void;
}) {
  const { id, sua, setTt, nhap, setNhap, tt, doi, cho409, qua, mo, ghi, nhanTt, bao } = useLuuO({ chu, macDinh, suaDuoc, tran, luc, boi, moSan, onLuu, onTaiLai, onXong, anh, veBan: (s) => <ChuNhe chu={s} /> });
  useEffect(() => { if (xong) setTt((x) => (x?.k === 'da' ? null : x)); }, [xong]);   // eslint-disable-line react-hooks/exhaustive-deps
  /* N129: mở sẵn (moSan) → kéo ô vào giữa màn (375: chân lưu che mép dưới). */
  useEffect(() => { if (!sua) return; const x = document.getElementById(id); x?.focus(); if (x) { const r = document.createRange(); r.selectNodeContents(x); r.collapse(false); const sl = window.getSelection(); sl?.removeAllRanges(); sl?.addRange(r); } if (moSan) x?.scrollIntoView({ block: 'center' }); }, [sua, id]);   // eslint-disable-line react-hooks/exhaustive-deps
  const hien = chu || (macDinh ? dichCauMay(macDinh) : null) || null;   // câu máy: dịch theo mẫu, tên người giữ nguyên; ô sửa vẫn mở bằng chữ gốc
  useEffect(() => { if (!ghiNgoai) return undefined; ghiNgoai.current = sua && doi ? () => void ghi() : null; return () => { ghiNgoai.current = null; }; });
  return (
    <div data-hd={hd} className={`vb${sua ? ' sua' : ''}${anNhan ? '' : ' muc-pn'}`} onBlur={(e) => { if (sua && (!e.currentTarget.contains(e.relatedTarget as Node | null) || !!(e.relatedTarget as HTMLElement).closest('[data-duoi]')) && !(e.relatedTarget as HTMLElement | null)?.closest?.('[data-bang-chung], .xem-to')) void ghi(); }}>   {/* chip tệp ngay dưới ô (✕ gỡ) không tính là rời ô — bấm không bị nuốt */}
      {!anNhan && <div className="vb-dau"><DauMuc chu={nhan} />{nhanTt}{luc && !tt && <span className="sr-only">{lucVn(luc)}</span>}</div>}
      {sua ? (
        <>
          {/* N126 ② (mockup v30 `vb()`): soạn trực quan — thanh B · I · U · • · link dưới ô; rời CẢ khối = lưu (bấm thanh / ô link không tính), Ctrl+Enter lưu ngay.
              PR-36b (e, K5): ô tự lưu → không "Huỷ · Lưu"; đổi ý sau khi lưu = "✓ Đã lưu · Hoàn tác". */}
          <OSoan id={id} thanhThem={thanhThem} anh={anh} value={nhap} placeholder={placeholder} ariaLabel={nhan} invalid={qua || (!!loiTu && !nhap.trim())} describedBy={loiTu} readOnly={tt?.k === 'dang'}
            onChange={(v) => { setNhap(v); if (tt?.k !== 'dang' && !cho409) setTt(null); }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') { e.preventDefault(); void ghi(); }   // PR-36b (e): Esc = rời ô = lưu (không mất chữ đang gõ)
              if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); void ghi(); }
            }}
            />
          {/* N129: ô cuộn vào giữa màn, câu chặn dưới nút có thể khuất → nhắc lại ngắn ngay dưới ô (không đọc lại: alert đã ở nút). */}
          {loiTu && !nhap.trim() && <span className="text-[13px] font-semibold text-late">{t('Ghi Kết quả trước khi Hoàn thành.')}</span>}
          {qua && <span role="alert" className="text-[13px] font-semibold text-late">{t('Quá {n} ký tự — bớt chữ để lưu', { n: nhap.trim().length - tran })}</span>}
        </>
      ) : suaDuoc ? (
        /* mockup v30: khối chữ bấm-là-sửa (div tabindex, không <button> — link trong chữ vẫn bấm được). */
        <div role="group" tabIndex={0} className={`vb-nd bam ${hien ? '' : 'trong'}`} aria-label={hien ? t('Sửa {nhan}', { nhan }) : nhan} onClick={mo}
          onKeyDown={(e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget) { e.preventDefault(); mo(); } }}>{hien ? <ChuNhe oDiem chu={hien} /> : placeholder}{anh && <HangAnh o={anh.o} coTheGo={anh.coTheGo} />}</div>
      ) : <div className={`vb-nd ${hien ? '' : 'trong'}`}>{hien ? <ChuNhe oDiem chu={hien} /> : !anh?.o.coAnh && t('Chưa có')}{anh && <HangAnh o={anh.o} coTheGo={anh.coTheGo} />}</div>}
      {!sua && hien && dich && <div className="pl-[15px] text-sm empty:hidden [&>span:only-child>button]:ml-0"><ChuDich chu={hien} chuGoc={chu || macDinh} nguon={dich.nguon} doan={dich.doan} anGoc /></div>}
      {bao}
      {duoi && <div data-duoi className="contents">{duoi}</div>}
    </div>
  );
}

/** Dải vừa giao còn hạn, theo `{loai}:{id}` — sống qua lần panel vẽ lại. ponytail: Map module không dọn mục hết hạn chưa ai mở lại (vài byte / lần giao). */
const VUA_GIAO = new Map<string, { chu: string; het: number }>();
/** Dải "✓ Đã giao cho … · Hoàn tác · n giây" (mockup G3b) — 10 giây, đếm lùi trên nút. */
function DaiVuaGiao({ chu, het, onHet, onHoanTac }: { chu: string; het: number; onHet: () => void; onHoanTac: () => void }) {
  const [con, setCon] = useState(Math.ceil((het - Date.now()) / 1000));
  useEffect(() => {
    const h = setInterval(() => { const s = Math.ceil((het - Date.now()) / 1000); if (s <= 0) onHet(); else setCon(s); }, 500);
    return () => clearInterval(h);
  }, [het]);   // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div role="status" className="flex min-h-[40px] items-center gap-2.5 rounded-lg border border-ok-line bg-ok-bg py-1.5 pl-3 pr-2 text-sm">
      <b className="font-bold text-ok" aria-hidden>✓</b><span className="min-w-0 flex-1">{chu}</span>
      <button type="button" className="btn btn-sm min-h-[44px] tabular-nums sm:min-h-[30px]" onClick={onHoanTac}>{t('Hoàn tác · {n} giây', { n: con })}</button>
    </div>
  );
}

/**
 * Nguồn ô chọn người (N45, mockup G3a): "Liên quan" (người theo luật · đang phụ trách · người giao · người theo dõi — đã có trong khối) trước, rồi người
 * cùng chi nhánh của việc, rồi cả trường (N287, `/ref/nguoi`, có LIMIT). Không request khi chỉ mở hộp ngoài lần tìm đầu (ô `ChonNguoi` trễ 250 ms).
 */
function nguonNguoi(g: KhoiGv[], tenCn: () => ReadonlyMap<string, string>, bo: ReadonlySet<number> = new Set()): (q: string) => Promise<NguoiTrongDs[]> {
  const lq = new Map<number, NguoiTrongDs>();
  const them = (n: Nguoi | null, phu: string) => { if (n?.ten && !lq.has(n.id) && !bo.has(n.id)) lq.set(n.id, { id: n.id, ten: n.ten, phu, nhom: t('Liên quan') }); };
  for (const x of g) {
    x.macDinh.forEach((n) => them(n, t('mặc định')));
    x.phuTrach.forEach((n) => them(n, t('đang phụ trách')));
    them(x.giaoBoi, t('người giao'));
    x.theoDoi.forEach((n) => them(n, NHAN_VAI[n.vai ?? n.nguon] ? dich(NHAN_VAI[n.vai ?? n.nguon]) : t('đang theo dõi')));
  }
  return timTuLienQuan(lq, g[0]?.branchId ?? null, tenCn, bo);
}
/** Lõi ô chọn người: `lq` (Liên quan) trước, rồi mọi tài khoản còn làm việc (`/ref/nguoi`, cùng chi nhánh `cn` lên trước — N287 ③). */
function timTuLienQuan(lq: ReadonlyMap<number, NguoiTrongDs>, cn: number | null, tenCn: () => ReadonlyMap<string, string>, bo: ReadonlySet<number> = new Set()): (q: string) => Promise<NguoiTrongDs[]> {
  return async (q) => {
    const qs = new URLSearchParams({ q: q.trim(), nhom: 'giao_viec' });
    if (cn) qs.set('chiNhanh', String(cn));
    const ds = await api.get<{ id: number; name: string; role: string | null; branches: string[]; toanHt?: true }[]>(`/ref/nguoi?${qs}`);
    const dau = locNguoiChon([...lq.values()], q);
    /* Lỗi cẩm nang 03/12: vai toàn hệ thống ghi "Toàn hệ thống" (không gắn mã chi nhánh của việc). */
    return [...dau, ...ds.filter((r) => !lq.has(r.id) && !bo.has(r.id)).map((r) => ({ id: r.id, ten: r.name, phu: [r.role, r.toanHt ? t('Toàn hệ thống') : r.branches.join('/')].filter(Boolean).join(' · '),
      nhom: r.toanHt ? t('Toàn hệ thống') : (r.branches[0] && tenCn().get(r.branches[0])) ?? r.branches[0] ?? t('Chi nhánh'), anSoNhom: true as const }))];
  };
}
/**
 * PR-83 (N287 ③): ô chọn người của việc KHÔNG có khối giao việc (đổi người việc tính lúc đọc, người phụ trách Case) — cùng nguồn với ô Phụ trách việc có bản ghi:
 * `lienQuan` (máy chủ gửi) lên đầu, rồi cùng chi nhánh `cn`, rồi chi nhánh khác. `bo` = người không hiện (đang phụ trách).
 */
export function useTimNguoi(lienQuan: readonly { id: number; ten: string | null; /** Không có = "Liên quan". */ nhom?: string; phu?: string }[] | undefined, cn: number | null | undefined, bo?: number | null): TimXa {
  const tenCn = useTenCn();
  const khoa = `${(lienQuan ?? []).map((n) => n.id).join(',')}|${cn ?? ''}|${bo ?? ''}`;
  return useMemo(() => {
    const lq = new Map<number, NguoiTrongDs>();
    for (const n of lienQuan ?? []) if (n.ten && n.id !== bo) lq.set(n.id, { id: n.id, ten: n.ten, phu: n.phu, nhom: n.nhom ? dich(n.nhom) : t('Liên quan') });
    return { goi: timTuLienQuan(lq, cn ?? null, tenCn, new Set(bo ? [bo] : [])), toiThieu: 0, nguoi: true };
  }, [khoa]);   // eslint-disable-line react-hooks/exhaustive-deps
}

/**
 * HỘP NHỎ nổi NGAY DƯỚI NÚT vừa bấm (N250, chủ SP 16/12 — thay "mép phải thẳng nút" của mockup G3a / G4a): mép trái thẳng nút, cách 4 px; nút sát mép phải
 * (hộp tràn) thì mép phải thẳng nút, rồi ép vào trong màn (`NoiTren`). Vẽ ra lớp trên cùng (SUA-2211-A) — thân panel cuộn không cắt hộp; thiếu chỗ dưới thì lật lên / thấp lại + cuộn trong.
 * Bấm ngoài / Esc (khi ô chọn người không tự xử lý Esc) → đóng, focus về nút mở. Rộng 420; < 640 px: hết bề ngang màn (cách mép 8 px).
 * Không có nút (mở từ menu ⋯) → mốc vô hình mép phải khối, dòng `tren`.
 */
/** N295 ㉒: xoá việc chính còn việc con — nói rõ số việc con xoá theo (Thùng rác + Hoàn tác như cũ). */
export function HopXoaViec({ ten, con, onXoa, onDong }: { ten: string; con: number; onXoa: () => void; onDong: () => void }) {
  const nutDe = useRef<HTMLButtonElement>(null);
  useEffect(() => { const h = setTimeout(() => nutDe.current?.focus()); return () => clearTimeout(h); }, []);
  return (
    <HopNho nhan={t('Xoá việc')} onDong={onDong}>
      <div className="grid gap-2 p-4">
        <p className="m-0 text-sm font-semibold">{t('Xoá việc “{ten}”?', { ten })}</p>
        <p className="m-0 text-[13px] text-dim">{t('Xoá cả {n} việc con', { n: con })}</p>
        <div className="mt-1 flex justify-end gap-2">
          <button ref={nutDe} type="button" className="btn btn-sm min-h-[44px] sm:min-h-0" onClick={onDong}>{t('Để nguyên')}</button>
          <button type="button" className="btn btn-sm btn-danger min-h-[44px] sm:min-h-0" onClick={onXoa}>{t('Xoá việc')}</button>
        </div>
      </div>
    </HopNho>
  );
}

export function HopNho({ nhan, nut, tren = 'top-4', onDong, children }: { nhan: string; nut?: RefObject<HTMLElement | null>; tren?: string; onDong: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const moc = useRef<HTMLSpanElement>(null);
  const bam = useBamNgoai(true, onDong, ref);
  /* PR-62 (K4): mở hộp mà con trỏ còn ở nút ngoài → Esc rơi xuống khung panel, đóng cả panel. Con trỏ vào khung hộp (không vào ✕ nào);
     con đã tự đặt con trỏ (ô tìm, `useConTroO`) thì để nguyên — hẹn một nhịp cho effect của con chạy trước. */
  useEffect(() => {
    const h = setTimeout(() => { if (!ref.current?.contains(document.activeElement)) ref.current?.focus({ preventScroll: true }); });
    return () => clearTimeout(h);
  }, []);
  return (
    <>
    {!nut && <span ref={moc} aria-hidden className={`pointer-events-none absolute right-0 h-0 w-[420px] max-w-full ${tren}`} />}
    <NoiTren ref={ref} neo={nut ?? moc} cach={4} {...bam} role="dialog" aria-label={nhan} aria-modal="false" tabIndex={-1}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && !e.defaultPrevented) { e.preventDefault(); e.stopPropagation(); onDong(); return; }
        /* Tab vòng trong hộp — focus không lọt ra panel phía sau (PTA rà #1930). */
        if (e.key !== 'Tab') return;
        const ds = [...(ref.current?.querySelectorAll<HTMLElement>('input, button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])') ?? [])].filter((x) => x.offsetParent !== null);
        if (!ds.length) return;
        const dau = ds[0], cuoi = ds[ds.length - 1];
        if (e.shiftKey && document.activeElement === dau) { e.preventDefault(); cuoi.focus(); }
        else if (!e.shiftKey && document.activeElement === cuoi) { e.preventDefault(); dau.focus(); }
      }}
      className="w-[420px] rounded-xl border outline-none"
      style={{ borderColor: 'var(--line-strong)', background: 'var(--surface)', boxShadow: 'var(--bong-noi)' }}>{children}</NoiTren>
    </>
  );
}

/** Hộp vừa mở: con trỏ vào ô tìm (danh sách mở theo focus — G3a / G4a). `HopNeo` focus nút đầu (✕) SAU effect của con → hẹn một nhịp. */
function useConTroO() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { const h = setTimeout(() => ref.current?.querySelector<HTMLInputElement>('input')?.focus()); return () => clearTimeout(h); }, []);
  return ref;
}

/** Mã → tên chi nhánh ("MB" → "Monbay", mockup G3a) — `/ref/branches` là đường tĩnh có bản nhớ (thường đã nạp: 0 request); chưa có thì giữ mã. */
function useTenCn(): () => ReadonlyMap<string, string> {
  const ds = useApi<{ code: string; name: string }[]>('/ref/branches').data;
  const ref = useRef<ReadonlyMap<string, string>>(new Map());
  ref.current = new Map((ds ?? []).map((b) => [b.code, b.name]));
  return () => ref.current;
}

/**
 * PR-03 (K3-01 · K3-04, mockup v39 `.vt-dn`): dòng đề nghị hạn — hết bề ngang khối đầu, ngay dưới Hạn. Người duyệt: "{người} đề nghị hạn {ngày} (đang {hạn}) “lý do”" ·
 * Từ chối (ô lý do tại chỗ — hộp duyệt bắt lý do) · Duyệt. Người khác: "… · chờ {người giao} duyệt" (+ Rút khi thẻ của mình).
 */
function DongDeNghiHan({ dn, han, ngay, nguoiDuyet, duyetDuoc, onRut, onQuyet }: { dn: NonNullable<KhoiGv['hanDeNghi']>; /** null = việc chưa có hạn → bỏ "(đang …)". */ han: string | null; ngay: string; nguoiDuyet: string;
  duyetDuoc: boolean; onRut: () => void; onQuyet: (duyet: boolean, lyDo?: string) => Promise<boolean> }) {
  const [tuChoi, setTuChoi] = useState<string | null>(null);
  const [dang, setDang] = useState(false);
  const idLy = useId();
  const o = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { if (tuChoi === '') o.current?.focus(); }, [tuChoi === '']);   // eslint-disable-line react-hooks/exhaustive-deps
  const quyet = async (duyet: boolean) => {
    if (dang) return;
    setDang(true);
    try { if (await onQuyet(duyet, duyet ? undefined : (tuChoi ?? '').trim())) setTuChoi(null); } finally { setDang(false); }
  };
  const qua = (tuChoi?.length ?? 0) > TRAN_LY_DO_HAN;
  /* PR-05 (B1-09): cùng ngưỡng máy chủ (N50 (6)) — báo khi đã gõ mà chưa đủ, nút Gửi khoá tới khi đủ. */
  const ngan = tuChoi?.trim() ? loiLyDoTuChoi(tuChoi) : null;
  const icon = <svg aria-hidden viewBox="0 0 16 16" className="ic"><rect x="2.5" y="3.5" width="11" height="10" rx="1.5" /><path d="M2.5 6.5h11M5.5 2v3M10.5 2v3" /></svg>;
  if (!duyetDuoc) return (
    <div className="kgv-dnd cho" role="status">{icon}
      <span>{dn.cuaToi ? t('Đã đề nghị hạn') : <><b>{dn.nguoi}</b> {t('đề nghị hạn')}</>} <b className="so">{ngay}</b> · {t('chờ {ten} duyệt', { ten: nguoiDuyet })}</span>
      {dn.cuaToi && <button type="button" className="btn nut-nho" onClick={onRut}>{t('Rút')}</button>}
    </div>
  );
  return (
    <div className="kgv-dnd" role="group" aria-label={t('Đề nghị hạn mới')}>{icon}
      <span className="kgv-dnd-chu">
        <span><b>{dn.nguoi}</b> {t('đề nghị hạn')} <b className="so">{ngay}</b> {han && <span className="text-dim">{t('(đang {han})', { han })}</span>}</span>
        {dn.lyDo && <span className="kgv-dnd-ly">“{dn.lyDo}”</span>}
      </span>
      {tuChoi === null ? (
        <span className="kgv-dnd-nut">
          <button type="button" className="btn nut-nho" disabled={dang} onClick={() => setTuChoi('')}>{t('Từ chối')}</button>
          <button type="button" className="btn btn-primary nut-nho" disabled={dang} onClick={() => void quyet(true)}>{dang ? t('Đang lưu…') : t('Duyệt')}</button>
        </span>
      ) : (
        <span className="kgv-dnd-tc">
          <label htmlFor={idLy} className="sr-only">{t('Lý do từ chối')}</label>
          <textarea ref={o} id={idLy} className="field w-full" rows={2} value={tuChoi} onChange={(e) => setTuChoi(e.target.value)} aria-invalid={qua || undefined} aria-describedby={qua ? `${idLy}-qua` : undefined}
            placeholder={t('Lý do từ chối — {ten} nhận qua chuông', { ten: dn.nguoi ?? t('người đề nghị') })}
            onKeyDown={(e) => { if (e.key === 'Escape' && !dang) { e.stopPropagation(); setTuChoi(null); } }} />
          {qua && <span id={`${idLy}-qua`} className="text-[13px] text-bad">{t('Tối đa {n} ký tự', { n: TRAN_LY_DO_HAN })}</span>}
          {ngan && <span className="text-[13px] text-late">{ngan}</span>}
          <span className="kgv-dnd-nut">
            <button type="button" className="btn nut-nho" disabled={dang} onClick={() => setTuChoi(null)}>{t('Đóng')}</button>
            <button type="button" className="btn btn-primary nut-nho" disabled={dang || !!loiLyDoTuChoi(tuChoi) || qua} onClick={() => void quyet(false)}>{dang ? t('Đang gửi…') : t('Gửi từ chối')}</button>
          </span>
        </span>
      )}
    </div>
  );
}

/** HỘP NHỎ "Đổi người phụ trách" (mockup G3a / G3c): ô tìm + chọn, Liên quan trước, "Về mặc định · {tên}", không lý do. */
/**
 * N119 (chủ SP 02/12): hộp nhỏ "Đề nghị hạn mới" — ô ngày (`ONgay`, gõ + lịch) + lý do ngắn (≤ 200, bắt buộc) → `POST /giao-viec/:loai/:id/de-nghi-han` → thẻ Chờ duyệt cho Head.
 * Lỗi giữ chữ đang gõ trong hộp. Vận hành: máy chủ trả `{ hanDeNghi }` → ghép vào khối.
 */
const TRAN_LY_DO_HAN = 200;
function HopDeNghiHan({ g, onDong, onXong }: { g: KhoiGv; onDong: () => void; onXong: (g: KhoiGv) => void }) {
  const hn = useHn();
  const [han, setHan] = useState(g.han ?? hn);
  const [gio, setGio] = useState(g.gio ?? null);
  const [lyDo, setLyDo] = useState('');
  const [dang, setDang] = useState(false);
  const [loi, setLoi] = useState<Loi | null>(null);
  const idHan = useId(), idLy = useId();
  const qua = lyDo.length > TRAN_LY_DO_HAN;
  const gui = async () => {
    setDang(true); setLoi(null);
    try {
      const r = await api.post<KhoiGv | { ok: true; hanDeNghi: KhoiGv['hanDeNghi'] }>(`${duongGiaoViec(g.loai, g.id)}/de-nghi-han`, { han, gio, lyDo: lyDo.trim() });
      onXong('loai' in r ? r : { ...g, hanDeNghi: r.hanDeNghi });
    } catch (e: any) { setLoi(loiCua(e)); } finally { setDang(false); }
  };
  const o = useConTroO();
  return (
    <div ref={o} className="grid">
      <div className="flex items-start gap-3 border-b px-4 py-3" style={{ borderColor: 'var(--line)' }}>
        <div className="grid min-w-0 flex-1 gap-0.5">
          <b className="text-[14px] font-bold">{t('Đề nghị hạn mới')}</b>
          <span className="text-[13px] text-dim">{t('{ten} duyệt thì hạn đổi', { ten: g.loai === 'van_hanh' && g.giaoBoi?.ten ? g.giaoBoi.ten : t('Head') })}</span>
        </div>
        <button type="button" className={NUT_DONG} aria-label={t('Đóng')} onClick={onDong}>✕</button>
      </div>
      <div className="grid gap-3 px-4 py-3">
        <div className="grid gap-1">
          <label htmlFor={idHan} className="text-[13px] font-medium text-dim">{t('Hạn mới')}</label>
          <span className="w-[240px] max-sm:w-full"><ONgay kieu="ngay" id={idHan} value={han} onChange={setHan} gio={gio} onGio={setGio} ariaLabel={t('Hạn mới')} /></span>
        </div>
        <div className="grid gap-1">
          <label htmlFor={idLy} className="text-[13px] font-medium text-dim">{t('Lý do')}</label>
          <textarea id={idLy} className="field w-full" rows={2} value={lyDo} onChange={(e) => setLyDo(e.target.value)} aria-invalid={qua || undefined} aria-describedby={qua ? `${idLy}-qua` : undefined}
            placeholder={t('Vì sao cần dời hạn')} />
          {qua && <span id={`${idLy}-qua`} className="text-[13px] text-bad">{t('Tối đa {n} ký tự', { n: TRAN_LY_DO_HAN })}</span>}
        </div>
        {loi && <p role="alert" className="m-0 text-[13px] text-bad">⚠ {loi.chu}</p>}
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2 border-t px-4 py-2.5" style={{ borderColor: 'var(--line)' }}>
        <button type="button" className="btn min-h-[44px] sm:min-h-[36px] max-sm:flex-1" disabled={dang} onClick={onDong}>{t('Đóng')}</button>
        <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-[36px] max-sm:flex-1" disabled={dang || !han || (han === g.han && gio === (g.gio ?? null)) || !lyDo.trim() || qua}
          onClick={() => void gui()}>{dang ? t('Đang gửi…') : t('Gửi đề nghị')}</button>
      </div>
    </div>
  );
}

function HopDoiNguoi({ g, thaoTac, onDong, onXong, onXungDot }: { g: KhoiGv; thaoTac: ThaoTacKhoi; onDong: () => void; onXong: (g: KhoiGv, ten: string) => void; onXungDot: () => void }) {
  const [chon, setChon] = useState<NguoiChon | null>(null);
  const [dang, setDang] = useState(false);
  const [loi, setLoi] = useState<Loi | null>(null);
  const tenCn = useTenCn();
  const [tim] = useState<TimXa>(() => ({ goi: nguonNguoi([g], tenCn), toiThieu: 0, nguoi: true }));
  const lechMacDinh = g.duocGiao;
  const tenMd = g.macDinh.length ? g.macDinh.map((x) => x.ten).filter(Boolean).join(', ') : t('Head chi nhánh');   // dòng nhắc: người theo luật không tên → nhãn trơn
  const gui = async (userId: number | null, ten: string) => {
    setDang(true); setLoi(null);
    try {
      onXong(await thaoTac.doiNguoi(g, userId), ten);
    } catch (e: any) { const l = loiCua(e); setLoi(l); if (l.xungDot) onXungDot(); } finally { setDang(false); }
  };
  const id = chon?.kieu === 'tai_khoan' ? chon.id : null;
  const o = useConTroO();
  return (
    <div ref={o} className="grid">
      <div className="flex items-start gap-3 border-b px-4 py-3" style={{ borderColor: 'var(--line)' }}>
        <div className="grid min-w-0 flex-1 gap-0.5">
          <b className="text-[14px] font-bold">{t('Đổi người phụ trách')}</b>
          <span className="text-[13px] text-dim">{g.tieuDe}</span>
        </div>
        <button type="button" className={NUT_DONG} aria-label={t('Đóng')} onClick={onDong}>✕</button>
      </div>
      <div className="grid gap-2 px-4 py-3">
        <ChonNguoi value={chon} onChange={(v) => setChon(v)} nhom="nhan_vien" tim={tim} tinh tuMo choToi={false} choNgoai={false}
          placeholder={t('Gõ tên người')} ariaLabel={t('Người phụ trách mới')} tieuDe={t('Đổi người phụ trách')} />
        {loi && <p role="alert" className="m-0 text-[13px] text-bad">⚠ {loi.chu}{loi.xungDot && ` ${t('Đã tải lại — bấm Giao lần nữa.')}`}</p>}
      </div>
      {/* Nhấn nút chân không làm ô tìm mất focus — danh sách không co lại, nút không dời chỗ dưới con trỏ (cú bấm trượt). */}
      <div onMouseDown={(e) => e.preventDefault()} className="flex flex-wrap items-center gap-2 border-t px-4 py-2.5" style={{ borderColor: 'var(--line)' }}>
        {!thaoTac.khongMacDinh && <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-[32px]" disabled={!lechMacDinh || dang} onClick={() => void gui(null, tenMd)}>
          {lechMacDinh && tenMd ? t('Về mặc định · {ten}', { ten: tenMd }) : t('Về mặc định')}</button>}
        <span className="ml-auto flex gap-2">
          <button type="button" className="btn min-h-[44px] sm:min-h-[36px]" disabled={dang} onClick={onDong}>{t('Đóng')}</button>
          <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-[36px]" disabled={!id || dang || g.phuTrach.some((x) => x.id === id)}
            onClick={() => id && void gui(id, chon?.kieu === 'tai_khoan' ? chon.ten : '')}>{dang ? t('Đang lưu…') : t('Giao')}</button>
        </span>
      </div>
    </div>
  );
}

/**
 * Ô THEO DÕI ở khối đầu mọi panel. N570 ④ (chủ SP 30/12, sửa N413): hàng ngoài chỉ ảnh, rê chuột hiện tên và vai; bấm mở hộp đủ tên, vai, ✕, + Thêm người.
 * `ds` nhiều phần: thêm cho mọi phần, bỏ ở mọi phần có người đó. Bỏ → toast Hoàn tác (thêm lại).
 */
export function DongTheoDoi({ ds, dat, reload, thaoTac = thaoTacChung }: { ds: KhoiGv[]; dat: (ds: KhoiGv[]) => void; reload: () => void; thaoTac?: ThaoTacKhoi }) {
  const { session } = useSession();
  const toi = session?.user?.id;
  const toast = useToast();
  const [hop, setHop] = useState(false);
  const [moHet, setMoHet] = useState(false);
  const nut = useRef<HTMLButtonElement>(null);
  const nguoi = new Map<number, Nguoi & { nguon: string; vai: string | null }>();
  /* A3-10 (AUDIT-2111): dòng Theo dõi chung của nhiều phần (Meeting) bỏ người đang phụ trách một phần của chính việc đó (theo dõi = người chỉ xem). */
  const dangPt = new Set(ds.flatMap((g) => g.phuTrach.map((x) => x.id)));
  for (const g of ds) for (const n of g.theoDoi) if (!nguoi.has(n.id) && !dangPt.has(n.id)) nguoi.set(n.id, n);
  const suaDuoc = ds.some((g) => g.coTheSuaTheoDoi);
  const goi = async (f: (g: KhoiGv) => Promise<KhoiGv> | null) => {
    const moi = await Promise.all(ds.map(async (g) => (await f(g)) ?? g));
    dat(moi); lamMoiGiaoViec(ds.length === 1 ? ds[0].studentId : null);
  };
  /* SUA-LOI-B1 (rà ngoài 25/11): Hoàn tác chỉ thêm lại vào ĐÚNG các phần vừa bỏ thành công (trước: mọi phần mở, kể cả phần người đó chưa từng theo dõi).
     Mỗi phần lưu riêng: phần lưu được vào danh sách ngay; một phần lỗi → báo + tải lại trạng thái thật trước khi thử lại. Hoàn tác đọc danh sách mới nhất (`dsMoi`). */
  const dsMoi = useRef(ds);
  dsMoi.current = ds;
  const khoaPhan = (g: KhoiGv) => `${g.loai}:${g.id}`;
  const chayTung = async (chon: KhoiGv[], f: (g: KhoiGv) => Promise<KhoiGv>) => {
    const kq = await Promise.allSettled(chon.map(f));
    const moi = new Map<string, KhoiGv>();
    let loi: any = null;
    kq.forEach((r, i) => { if (r.status === 'fulfilled') moi.set(khoaPhan(chon[i]), r.value); else loi ??= r.reason; });
    /* PTA rà #2162: ghi ngay vào `dsMoi` — hai lượt về trước khi React vẽ lại không đè nhau. */
    if (moi.size) { dsMoi.current = dsMoi.current.map((g) => moi.get(khoaPhan(g)) ?? g); dat(dsMoi.current); lamMoiGiaoViec(ds.length === 1 ? ds[0].studentId : null); }
    if (loi) { toast.push('error', loi?.message ?? t('Không lưu được')); reload(); }
    return chon.filter((g) => moi.has(khoaPhan(g))).map(khoaPhan);
  };
  const bo = async (n: Nguoi) => {
    const daBo = await chayTung(dsMoi.current.filter((g) => g.theoDoi.some((x) => x.id === n.id)), (g) => thaoTac.boTheoDoi(g, n.id));
    if (!daBo.length) return;
    const chu = n.id === toi ? t('Đã bỏ theo dõi') : t('Đã bỏ {ten} khỏi theo dõi', { ten: n.ten ?? '' });
    /* Rà Hoàn tác 25/11: TỰ bỏ thì luôn thêm lại được chính mình vào đúng phần vừa bỏ (máy chủ cho trong cửa sổ Hoàn tác, kể cả không có quyền sửa theo dõi). */
    const themLai = () => dsMoi.current.filter((g) => daBo.includes(khoaPhan(g)) && (g.coTheSuaTheoDoi || n.id === toi));
    /* PTA rà #2162: không còn phần nào thêm lại được (bỏ người khác ở phần đã đóng / mất quyền) → không hiện Hoàn tác. */
    if (!themLai().length) { toast.push('ok', chu); return; }
    toast.hoanTac(chu, () => { void chayTung(themLai(), (g) => thaoTac.themTheoDoi(g, [n.id])); }, { key: `bo-theo-doi:${n.id}` });
  };
  const vaiCua = (n: Nguoi & { nguon: string; vai: string | null }) =>
    n.id === toi ? t('bạn') : NHAN_VAI[n.vai ?? n.nguon] ? dich(NHAN_VAI[n.vai ?? n.nguon]) : null;   /* đường không trả vai (Vận hành /mgmt-tasks) → nhãn theo nguồn như trước */
  /* N494 ①: người hiện nhờ việc chính (`viec_chinh`) chỉ có tên — bỏ theo dõi ở việc chính. */
  const boDuoc = (n: { id: number; nguon: string }) => n.nguon !== 'viec_chinh' && (suaDuoc || n.id === toi);
  const nutBo = (n: Nguoi & { nguon: string }) => boDuoc(n) && <button type="button"
    aria-label={n.id === toi ? t('Bỏ theo dõi') : t('Bỏ {ten} khỏi theo dõi', { ten: n.ten ?? '' })} onClick={() => void bo(n)}>✕</button>;
  const ds1 = [...nguoi.values()];
  const daCo = new Set(ds1.filter((n) => n.nguon !== 'viec_chinh').map((n) => n.id));   // người của việc chính vẫn thêm riêng vào việc này được
  const coThem = suaDuoc;   // chủ SP 09/12 trưa: việc đã xong vẫn thêm theo dõi
  const rong = nguoiHien(ds1, 10), hep = nguoiHien(ds1, 6);   // panel hẹp: index.css ẩn người thứ bảy trở đi
  const dong = () => { setHop(false); setMoHet(false); nut.current?.focus(); };
  return (
    <>
      <span className="kgv-nhan">{t('Theo dõi')}</span>
      <span className="kgv-gt">
        {coThem || ds1.length
          ? <button ref={nut} type="button" className="o-bam" aria-haspopup="dialog" aria-expanded={hop} aria-label={t('Người theo dõi: {ds}', { ds: ds1.map((n) => n.ten).join(', ') || t('Chưa có') })}
            onClick={() => { setHop(true); if (!ds1.length && coThem) setMoHet(true); }}>{ds1.length ? <span className="ds-anh">{rong.hien.map((n) => <span key={n.id} title={[n.ten ?? t('(đã xoá)'), vaiCua(n)].filter(Boolean).join(' · ')}><AnhNguoi id={n.id} ten={n.ten} co={24} /></span>)}{rong.du > 0 && <b className="du-rong">+{rong.du}</b>}{hep.du > 0 && <b className="du-hep">+{hep.du}</b>}</span>
              : <span className="text-faint">{t('Thêm người')}</span>}<span aria-hidden className="mui">▾</span></button>
          : <span className="text-sm text-faint">{t('Chưa có')}</span>}
        {hop && (
          <HopNho nhan={t('Theo dõi')} nut={nut} onDong={dong}>
            {moHet && coThem
              ? <HopThemTheoDoi ds={ds} da={daCo} onDong={() => setMoHet(false)}
                onThem={async (ids) => { await goi((g) => (g.coTheSuaTheoDoi ? thaoTac.themTheoDoi(g, ids) : null)); setMoHet(false); }} />
              : <>
                {/* N438 (mockup v71): mỗi người một hàng ảnh · tên · vai · ✕; không có quyền bỏ thì để trống cột ✕. */}
                {ds1.length ? <ul className="hang-nguoi">{ds1.map((n) => <li key={n.id}><AnhNguoi id={n.id} ten={n.ten} /><span className="t">{n.ten ?? t('(đã xoá)')}</span><small>{vaiCua(n)}</small>{nutBo(n)}</li>)}</ul>
                  : <p className="m-0 px-4 py-3 text-sm text-faint">{t('Chưa có người theo dõi')}</p>}
                <div className="flex justify-between gap-2 border-t px-4 py-2.5" style={{ borderColor: 'var(--line)' }}>
                  {coThem && <button type="button" className="btn btn-sm btn-primary min-h-[44px] sm:min-h-[32px]" onClick={() => setMoHet(true)}>{t('+ Thêm người')}</button>}
                  <button type="button" className="btn btn-sm ml-auto min-h-[44px] sm:min-h-[32px]" onClick={dong}>{t('Đóng')}</button>
                </div>
              </>}
          </HopNho>
        )}
      </span>
    </>
  );
}

/** Hộp "Thêm người theo dõi" (mockup G4a): chọn nhiều (chip trong ô), người đã theo dõi hiện mờ "đang theo dõi", "Thêm n người". */
function HopThemTheoDoi({ ds, da, onDong, onThem }: { ds: KhoiGv[]; da: ReadonlySet<number>; onDong: () => void; onThem: (ids: number[]) => Promise<void> }) {
  const [chon, setChon] = useState<NguoiTrongDs[]>([]);
  const [dang, setDang] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const tenCn = useTenCn();
  const [tim] = useState<TimXa>(() => {
    const goc = nguonNguoi(ds, tenCn);
    return { toiThieu: 0, nguoi: true, goi: async (q: string) => (await goc(q)).map((r) => (da.has(r.id) ? { ...r, tat: t('đang theo dõi') } : r)) };
  });
  const them = async () => {
    setDang(true); setLoi(null);
    try { await onThem(chon.map((x) => x.id)); } catch (e: any) { setLoi(e?.message ?? t('Không lưu được')); } finally { setDang(false); }
  };
  const o = useConTroO();
  return (
    <div ref={o} className="grid">
      <div className="flex items-start gap-3 border-b px-4 py-3" style={{ borderColor: 'var(--line)' }}>
        <div className="grid min-w-0 flex-1 gap-0.5"><b className="text-[14px] font-bold">{t('Thêm người theo dõi')}</b><span className="text-[13px] text-dim">{ds[0]?.tieuDe}</span></div>
        <button type="button" className={NUT_DONG} aria-label={t('Đóng')} onClick={onDong}>✕</button>
      </div>
      <div className="grid gap-2 px-4 py-3">
        <ChonNguoi value={null} onChange={() => {}} nhom="nhan_vien" tim={tim} tinh tuMo choToi={false} choNgoai={false} nhieu={{ chon, toiDa: 20, onDoi: setChon, donVi: t('người') }}
          placeholder={t('Gõ tên người')} ariaLabel={t('Người theo dõi')} tieuDe={t('Thêm người theo dõi')} />
        {loi && <p role="alert" className="m-0 text-[13px] text-bad">⚠ {loi}</p>}
      </div>
      <div onMouseDown={(e) => e.preventDefault()} className="flex justify-end gap-2 border-t px-4 py-2.5" style={{ borderColor: 'var(--line)' }}>
        <button type="button" className="btn min-h-[44px] sm:min-h-[36px]" disabled={dang} onClick={onDong}>{t('Đóng')}</button>
        <button type="button" className="btn btn-primary min-h-[44px] sm:min-h-[36px]" disabled={!chon.length || dang} onClick={() => void them()}>
          {chon.length ? t('Thêm {n} người', { n: chon.length }) : t('Thêm')}</button>
      </div>
    </div>
  );
}

/** Dải "Bạn đang theo dõi · chỉ xem · Bỏ theo dõi" (mockup G5) — panel mở từ tab Đang theo dõi. */
export function DaiChiXem({ g, onBo }: { g: KhoiGv; onBo: () => void }) {
  const { session } = useSession();
  const toast = useToast();
  const [dang, setDang] = useState(false);
  const bo = async () => {
    setDang(true);
    try { await api.del(`${duongGiaoViec(g.loai, g.id)}/theo-doi/${session?.user?.id}`); lamMoiGiaoViec(g.studentId); toast.push('ok', t('Đã bỏ theo dõi')); onBo(); }
    catch (e: any) { toast.push('error', e?.message ?? t('Không lưu được')); } finally { setDang(false); }
  };
  return (
    <div className="flex min-h-[40px] items-center gap-2.5 rounded-lg px-3 py-1.5 text-sm text-dim" style={{ background: 'var(--surface-2)' }}>
      <svg aria-hidden viewBox="0 0 16 16" className="h-4 w-4 shrink-0 fill-none stroke-current" strokeWidth={1.5}><path d="M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8z" /><circle cx="8" cy="8" r="2" /></svg>
      {/* N63 ⑨ (B1-06): TVV của em vẫn ghi Trao đổi với PH sau khi việc giao người khác (quyền vai) — không nói "chỉ xem".
          Agent PR-38c · Cần thiết 3 (PTA 16/12): người đổi được Phụ trách (quyền như luật hiện có) → không nói "chỉ xem". */}
      <span className="min-w-0 flex-1">{g.loai === 'bao_ph' && g.theoDoi.some((x) => x.id === session?.user?.id && x.vai === 'tvv')
        ? t('Bạn đang theo dõi · vẫn ghi Trao đổi với PH được') : g.coTheDoiNguoi ? t('Bạn đang theo dõi') : t('Bạn đang theo dõi · chỉ xem')}</span>
      {g.toiTheoDoi && <button type="button" className="btn btn-sm min-h-[44px] sm:min-h-[30px]" disabled={dang} onClick={() => void bo()}>{t('Bỏ theo dõi')}</button>}
    </div>
  );
}

/** N554: người ghi ở Nhật ký; Lead BPXL ghi thay người trong đội thì nói rõ thay ai. */
export const nguoiGhi = (ten: string | null, thay?: string) => (ten && thay ? t('Lead {ten} làm thay {nguoi}', { ten, nguoi: thay }) : ten);

/** Dòng lịch sử giao việc (đổi người · theo dõi · hạn · phần Meeting) cho `DsLichSu` — panel gộp cùng lịch sử sẵn có (một kiểu ⑤). */
export function dongLichSuGiao(g: KhoiGv | null | undefined, hn: string, ten?: string): { luc: string; tieu: ReactNode; nguoi: string | null; phu: string[] }[] {
  if (!g) return [];
  const md = t('mặc định');
  return g.lichSu.map((l0) => {
    const l = { ...l0, nguoi: nguoiGhi(l0.nguoi, l0.thay) };
    const dau = ten ? `${ten} · ` : '';
    const ngay = (s: string | null) => (s ? ngayGioHop(s) : t('không hạn'));
    if (l.truong === 'phu_trach') return { luc: l.luc, nguoi: l.nguoi, tieu: `${dau}${t('Đổi người phụ trách')}`, phu: [`${l.cuTen ?? md} → ${l.moiTen ?? md}`] };
    if (l.truong === 'theo_doi') return { luc: l.luc, nguoi: l.nguoi, tieu: `${dau}${l.moi ? t('Thêm theo dõi') : t('Bỏ theo dõi')}`, phu: [(l.moiTen ?? l.cuTen) ?? ''] };
    if (l.truong === 'han') return { luc: l.luc, nguoi: l.nguoi, tieu: `${dau}${t('Sửa hạn')}`, phu: [`${ngay(l.cu)} → ${ngay(l.moi)}`] };
    if (l.truong === 'khan') return { luc: l.luc, nguoi: l.nguoi, tieu: `${dau}${l.moi === '1' ? t('Bật Khẩn cấp') : t('Tắt Khẩn cấp')}`, phu: [] };   // KHAN (N84)
    /* TL-2: hạn do máy tính lại khi GV gửi lại / trả lời (`mac_dinh` 2) — người = GV thao tác. */
    if (l.truong === 'han_tinh_lai') return { luc: l.luc, nguoi: l.nguoi, tieu: `${dau}${t('Hạn tính lại sau khi GV gửi lại')}`, phu: [`${ngay(l.cu)} → ${ngay(l.moi)}`] };
    /* GV-3 (N62): mô tả — dòng phụ là chữ mới (cắt 160 ký tự); bỏ mô tả → chữ cũ. */
    if (l.truong === 'mo_ta') {
      const chu = (l.moi ?? l.cu ?? '').replace(/\s+/g, ' ');
      return { luc: l.luc, nguoi: l.nguoi, tieu: `${dau}${!l.cu ? t('Thêm mô tả việc') : l.moi ? t('Sửa mô tả việc') : t('Bỏ mô tả việc')}`, phu: [chu.length > 160 ? `${chu.slice(0, 160)}…` : chu] };
    }
    /* PR-25 (B5-12, K5): chữ Kết quả (`ghiKetQua`) — ghi / sửa / xoá hết; dòng phụ là chữ mới (xoá hết → chữ cũ), cắt 160 ký tự như mô tả. */
    if (l.truong === 'ket_qua') {
      const chu = (l.moi || l.cu || '').replace(/\s+/g, ' ');
      return { luc: l.luc, nguoi: l.nguoi, tieu: `${dau}${!l.cu ? t('Ghi kết quả') : l.moi ? t('Sửa kết quả') : t('Xoá kết quả')}`, phu: [chu.length > 160 ? `${chu.slice(0, 160)}…` : chu] };
    }
    /* N167 (L05): đổi tên việc — cũ → mới (null = tên máy đặt). */
    if (l.truong === 'ten') return { luc: l.luc, nguoi: l.nguoi, tieu: `${dau}${t('Đổi tên việc')}`, phu: [`${l.cu ?? md} → ${l.moi ?? md}`] };
    /* PTA 30/11: Huỷ họp (lý do) · Khôi phục họp · Báo lại PH theo lịch họp mới (+ Hoàn tác). */
    if (l.truong === 'huy_hop') return { luc: l.luc, nguoi: l.nguoi, tieu: `${dau}${t('Huỷ meeting')}`, phu: l.moi ? [l.moi] : [] };
    if (l.truong === 'khoi_phuc_hop') return { luc: l.luc, nguoi: l.nguoi, tieu: `${dau}${t('Khôi phục meeting')}`, phu: [] };
    if (l.truong === 'bao_lai' || l.truong === 'bao_lai_hoan_tac') return { luc: l.luc, nguoi: l.nguoi, tieu: `${dau}${l.truong === 'bao_lai' ? t('Báo lại PH') : t('Hoàn tác báo lại PH')}`, phu: l.moi ? [l.moi] : [] };
    /* N273 c2 · c9: việc chính SOS tự xong / mở lại theo việc con · thay bởi lượt SOS mới. */
    if (l.truong === 'tu_xong_con' || l.truong === 'tu_mo_lai_con') return { luc: l.luc, nguoi: l.nguoi, tieu: `${dau}${l.truong === 'tu_xong_con' ? t('Tự xong theo việc con') : t('Mở lại theo việc con')}`, phu: [] };
    /* N434: GVCN chọn bước rồi mở tuyến; quá hạn thì máy mở. `moi` = bước chạy, `cu` = bước bỏ. */
    if (l.truong === 'chon_buoc') return { luc: l.luc, nguoi: l.nguoi, tieu: `${dau}${l.nguoi ? t('Mở tuyến') : t('Hệ thống mở đủ bước')}`, phu: [l.moi && dich(l.moi), l.cu && t('Bỏ: {ds}', { ds: dich(l.cu) })].filter(Boolean) as string[] };
    if (l.truong === 've_tam' || l.truong === 'chot_lai') return { luc: l.luc, nguoi: l.nguoi, tieu: `${dau}${l.truong === 've_tam' ? t('SOS về tạm, chờ đủ điểm') : t('SOS chốt lại')}`, phu: [] };   // N541
    if (l.truong === 'thay') return { luc: l.luc, nguoi: l.nguoi, tieu: `${dau}${t('Thay bởi {mt}', { mt: l.moi ?? '' })}`, phu: [] };
    /* N67: Xếp lịch họp tự xong / về như trước theo Kết quả meeting. */
    if (l.truong === 'tu_xong' || l.truong === 'tu_mo_lai') return { luc: l.luc, nguoi: l.nguoi, tieu: `${dau}${l.truong === 'tu_xong' ? t('Tự xong theo Kết quả') : t('Mở lại theo Kết quả')}`, phu: l.moi ? [dich(l.moi)] : [] };
    /* N282: phần Meeting của lần xử lý vi phạm đóng / mở lại theo lần (thu hồi · từ chối · rút · huỷ thu hồi). */
    if (l.truong === 'he_thong_bo' || l.truong === 'he_thong_mo') return { luc: l.luc, nguoi: l.nguoi, tieu: `${dau}${l.truong === 'he_thong_bo' ? t('Đã bỏ theo lần xử lý') : t('Mở lại theo lần xử lý')}`, phu: l.moi ? [dich(l.moi)] : [] };
    const kq = (() => { try { const x = JSON.parse(l.moi ?? 'null'); return x ? [x.ngayGio ? t('meeting {ngay}', { ngay: ngayGioHop(x.ngayGio) }) : null, x.ketQua].filter(Boolean) as string[] : []; } catch { return []; } })();
    return { luc: l.luc, nguoi: l.nguoi, tieu: `${dau}${l.truong === 'xong' ? t('Hoàn thành') : l.truong === 'sua' ? t('Sửa kết quả') : t('Hoàn tác hoàn thành')}`, phu: kq };
  });
}

/** Ngày hôm nay nghiệp vụ (cho `dongLichSuGiao`). */
export const useHn = () => useNgayNghiepVu().homNay ?? '';
