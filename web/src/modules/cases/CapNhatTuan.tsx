import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { KetQuaTutorChon } from '../../ui/PeoplePicker.tsx';
import { DongTutorO, TRAN_NOI_DUNG_TUTOR } from './BuoiTutorO.tsx';
import { api, invalidate, lamMoiHoSoEm } from '../../lib/api.ts';
import { quenBanXem, useApi } from '../../lib/useApi.ts';
import { ChonNguoi } from '../../ui/PeoplePicker.tsx';
import { DongQuyChe, Hang2, KhungPanel, KhungTrongThe, NhanTruongDam, Truong, traLaiO, useBaoDangSua, useBaoNhapGiu, useKheChan, useNhap, useNhapCho } from '../../ui/KhungPanel.tsx';
import { useLoiForm } from '../../ui/loiForm.tsx';
import { ChipHan } from '../../ui/Nhan.tsx';
import { baoNhapPa } from '../../lib/nhapPa.ts';
import { DongBai as NhapBai } from './DongBai.tsx';
import { CanLam, NutChu, NutDongPanel, NutVaTiep, TrangThaiLuu, dauViec, type TiepViec } from '../../ui/KhuonViec.tsx';
import { ChuNhe } from '../../ui/ChuDinhDang.tsx';
import { ONgay } from '../../ui/ONgay.tsx';
import { OMau } from '../../ui/OMau.tsx';
import { BoLocDoan, ErrorState, Skeleton } from '../../ui/ui.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { XungDotCase, xungDotCase, type BanCaseMoi } from './TaiCho.tsx';
import { FormPa, KhoaNho, ThemChiTiet, VachBuoi } from './FormPa.tsx';
import type { DaLuuPanel } from '../../ui/KhuonViec.tsx';
import { CHU_TOI_THIEU_CASE, CASE_OUTCOMES, CASE_OUTCOME_LABEL, nhanNguoiDay,
  FOLLOWUP_OUTCOMES, INTERVENTION_KIND_LABEL, MAU_KET_QUA_PA, MAU_MO_TA_CASE, MAU_NOI_DUNG_PA, PLAN_DECISION_NGAN, chuThat, quyetDinhChoPa,
  decisionBlockedReason, giongMau, guiHeadDuyet, interventionKindsFor, laKhac, loaiPaDoi, loiChonKetQua, moTaPa, hanKe, kyGhiKetQua, nhanTuanGhiKetQua, nhomQuyetDinh, nutLuuKetQua, outcomeLabelFor, thanGuiKetQua,
  type FormKetQua, type LuaChonKq, type NguoiChon, type PlanDecision, dsLoi,
  canBuoiTutor, TIEU_CHI_TUTOR, coNguoiDay, coSoBuoiKy, coTongBuoi, demSauKetQua, kiemSoBuoiKy, kiemSoBuoiTuan, soBuoiTu, type BuoiTutor, type DongBai, giaTriCuaPa, loiKetQuaTuan, nguoiCuaPa, paMoi, tenKhac, thanKetQuaTuan,
  type GiaTriPa, type NhapQd, docNhapQd, luaChonDaGhi, luaChonHien,
} from '@shared/domain/index.ts';
import { fmtDateGioVn, moGhiKqTu, nguongMiniTest, quyCheGhiKetQua, soNgayKyCuaHan, toiKyGhi, type PaKy } from '@shared/domain/index.ts';
import { dich, dichDu, t } from '@shared/i18n/index.ts';
import { chuPtMiniTest, tyLeMiniTest } from './miniTestCau.ts';

/**
 * GHI KẾT QUẢ CỦA MỘT PA — khuôn panel v3 (OV-12e, mockup `mockup-ov12-panel-v3-2026-10-14.html` §5): đầu "Kết quả PA · W1–W2 SEP" (EN-e: tên việc ở Công việc) + chip hạn / em (link) ·
 * lớp · PA; MỘT khối Cần làm, theo khung v75 (Đợt 39b, N494): Tiến triển · Nhận xét (Tutor: số buổi + n dòng Tutor) · Bài đã làm · Số buổi, Người dạy · Mini Test · Quyết định
 * (không chọn sẵn: Tiếp tục mở "Hướng cải thiện"; Điều chỉnh mở Thay PA · Xin hỗ trợ Head · Kết thúc PA; lần cuối: Chốt Case · Tiếp tục theo dõi) · Ngày ghi; chân trạng thái lưu. Bỏ ô
 * "Vấn đề còn tồn / Ghi chú" — chữ cũ không xoá: sửa lần ghi cũ gửi lại nguyên giá trị, lịch sử vẫn đọc. Luật giữ nguyên (máy chủ kiểm lại); nút chính
 * luôn bấm được, bấm khi thiếu mới hiện lỗi dưới ô; "Còn thiếu: …" đứng cạnh nút lưu.
 */

export type PaCanCapNhat = {
  id: number; kind: string; description: string | null; performer: string | null;
  actionDue: string | null; /** N469: kỳ của PA (máy chủ `paKyCua`). */ ky?: PaKy; cycleNo?: number | null;
  /** CV-LOI (CV-14): PA bổ trợ miễn phí còn chờ Mini Test — hạn của việc là hạn Mini Test (cùng dòng Công việc). */
  miniTestHan?: string | null;
  /** Bộ còn PA khác đang chạy: kết thúc sớm PA này không hỏi Mini Test (bài sang PA còn lại). */
  boConPaChay?: boolean;
  /** c2d [XM-c2d-2]: tổng câu Mini Test bạn cùng lớp + lượt Final + kỹ năng ghi gần nhất — điền sẵn ô tổng, sửa được (null = chưa có, để trống). */
  miniTestTong?: number | null;
  /** Tài khoản người làm hiện tại — giá trị đầu của ô người khi Điều chỉnh (Q15) và của "Người dạy tuần này". */
  performerUserId?: number | null;
  /** PR-SOS (T22, T63): PA theo quy chế · lần ghi này là "Kết quả cuối" · chữ mốc (`đến MT2 · W2 OCT`). */
  batBuoc?: boolean; lanCuoi?: boolean; mocChu?: string | null;
  /** N71: GV cũ ghi lần cuối PA tự tạo (em vừa chuyển lớp) — PA kết thúc; `gvCuDongCase` = Case hoàn thành theo (Case GV báo, PA cuối còn mở). */
  gvCuCuoi?: boolean; gvCuDongCase?: boolean;
  /** PR-PA (§8): Số buổi của PA (null = không đếm) · Đã dạy (tổng Số buổi tuần này các lần trước). */
  soBuoi?: number | null; daDay?: number;
  /** OV-13b: PA mặc định (quy chế · Bổ trợ) — Điều chỉnh có "Đề xuất PA khác"; `doiPaCho` = đã có đề xuất chờ QL (ẩn lựa chọn). */
  laMacDinh?: boolean; doiPaCho?: boolean;
  /** RKC-2b ③: PA quy chế còn chờ xác nhận — lưu lần ghi đầu = Xác nhận PA (máy chủ); dải "Đã lưu kết quả · đã xác nhận PA". */
  choXacNhan?: boolean;
  /** NHAP-KQ-PA (chủ SP 13/11): nháp kỳ đang chạy lưu trên máy chủ (`PUT /interventions/:id/nhap`) — mở form thì điền sẵn; chốt "Lưu" thì máy chủ xoá. */
  nhap?: NhapMayChu | null;
  /** TU11: mốc quy chế SOS (`coTongBuoi` — PA quy chế không đếm "Đã học x / tổng"). */
  mocQuyChe?: string | null;
  /** TU2 (PA Tutor): "b" điền sẵn — b của lần ghi gần nhất; chưa có thì Số buổi cũ của PA quy chế (nhập dưới nhãn "/ 2 tuần"). */
  buoiKy?: number | null;
};
/** NHAP-KQ-PA + TU7: nháp giữ cả phần Tutor — a (`soBuoi`), b (`buoiDuKien`), dòng Tutor (`buoi`). */
export type NhapMayChu = { outcome: string; note: string; luc: string; boi: string; soBuoi?: number | null; buoiDuKien?: number | null; buoi?: BuoiTutor[]; /** Đợt 39b */ bai?: DongBai[]; noiDung?: string; /** Đợt 39b-5: Quyết định và các ô đi kèm. */ quyetDinh?: NhapQd };
/** "13/11/26 14:05" giờ VN (mốc lưu là ISO UTC) — giờ để phân biệt nhiều lần lưu trong một ngày (U01). */
const lucNhap = (luc: string) => fmtDateGioVn(luc);
/** AUDIT-1454: 409 của máy chủ — `nhapMoi` (phiên khác vừa lưu nháp khác; null = đã xoá) · `daChot` (kỳ này đã chốt: chỉ báo, không Thử lại). */
const xungDotCua = (e: any): { moi: NhapMayChu | null } | null => (e?.status === 409 && e.details && 'nhapMoi' in e.details ? { moi: e.details.nhapMoi ?? null } : null);
const daChotCua = (e: any) => e?.status === 409 && !!e.details?.daChot;

/**
 * OV-7b: điền sẵn của `GET /followups/:id/sua` — PA như NGAY TRƯỚC lần ghi (`pa`), giá trị đã ghi (`giaTri`), `chan` = vì sao không đổi được lựa chọn
 * (PA thay thế đã chạy, Quản lý đã trả lời) — khi đó chỉ sửa chữ.
 */
export type SuaKetQua = {
  followupId: number; caseId: number; chan: string | null; /** Còn PA khác chạy, không kể PA lần ghi này mở. */ conPaChay: boolean; pa: PaCanCapNhat;
  giaTri: {
    outcome: string; note: string; /** Đợt 39b: dòng bài đã làm. */ bai?: DongBai[]; remainingIssue: string; decision: PlanDecision | null; decisionNote: string; observedOn: string;
    completedOn: string | null; soBuoi: number | null; buoiDuKien?: number | null; nguoiDay: { userId: number | null; ten: string } | null;
    /** OV-12h: dòng buổi Tutor đã ghi (lần ghi cũ: []). */
    buoi?: BuoiTutor[];
    miniTest: { tyLe: number | null; ngay: string; dung?: number | null; tong?: number | null; khongLam?: string | null } | null;
    /** Rà #2561: lần ghi đã kết thúc PA sớm (HV vắng không bù / Head kết thúc). */
    ketThucVang?: boolean;
    adjust: { description: string | null; soBuoi: number | null; performerUserId: number | null; performer: string | null } | null;
    newPlan: { kind: string; description: string | null; soBuoi: number | null; performerUserId: number | null; performer: string | null } | null;
    /** Đợt 39b: nội dung đợt tới đang chạy (null = không sửa được nữa) · lựa chọn ở lần cuối (null = lần thường, hoặc chỉ khép PA). */
    noiDung?: string | null;
    cuoi?: { ket: 'ket_thuc'; muc?: string | null } | { ket: 'theo_doi'; moTa: string;
      paMoi: { kind: string; description?: string | null; ghiRoKhac?: string | null; soBuoi?: number | null; performerUserId?: number | null; performerName?: string | null } } | null;
  };
};

/** Giá trị đầu của form (ghi mới: trống; sửa: điền sẵn) — tính MỘT lần; "giữ lựa chọn" so với chính các giá trị này. */
function giaTriDau(pa: PaCanCapNhat, sua: SuaKetQua | undefined, homNay: string) {
  const g = sua?.giaTri;
  const goc = giaTriCuaPa(pa);
  const theo = g?.cuoi?.ket === 'theo_doi' ? g.cuoi.paMoi : null;
  const thay = g?.newPlan ? giaTriCuaPa(g.newPlan) : theo ? { ...giaTriCuaPa({ ...theo, performer: theo.performerName }), description: theo.description ?? '', ghiRo: theo.ghiRoKhac ?? '' } : paMoi('');
  return {
    goc, thay,
    /* S2 mục 7 (TU11): mở lại từ `g.adjust` mang theo mốc quy chế của PA → `quyCheSos` → PA Tutor quy chế SOS không có ô "Tổng số buổi" (như `goc`). */
    dc: g?.adjust ? giaTriCuaPa({ kind: pa.kind, mocQuyChe: pa.mocQuyChe, ...g.adjust }) : goc,
    nguoiDay: g ? nguoiCuaPa({ performerUserId: g.nguoiDay?.userId, performer: g.nguoiDay?.ten }) : goc.nguoi,
    tuan: g ? (g.soBuoi != null ? String(g.soBuoi) : '') : pa.soBuoi != null ? '1' : '',   // N339: không bắt buộc — PA không có số buổi thì để trống
    /* N126 ㉓ / N131: Mini Test ở lần ghi cuối = số câu đúng / tổng (máy chủ tính %); sửa lần ghi cũ chỉ có % → ô câu trống. */
    mtDung: g?.miniTest?.dung != null ? String(g.miniTest.dung) : '', mtTong: g?.miniTest?.tong != null ? String(g.miniTest.tong) : pa.miniTestTong != null ? String(pa.miniTestTong) : '', mtNgay: g?.miniTest?.ngay ?? homNay ?? '',
  };
}

/** Mã tuần "W2 OCT" không tách dòng. */
const lienTuan = (x: string) => x.replace(/\b(W\d) ([A-Z]{3})\b/g, '$1\u00a0$2');
/** Tên lựa chọn ở hộp "Bản nháp mới hơn". */
const TEN_QD: Record<LuaChonKq, string> = {
  tiep_tuc: dich(PLAN_DECISION_NGAN.keep), dieu_chinh: dich(PLAN_DECISION_NGAN.adjust), thay: dich(PLAN_DECISION_NGAN.replace), de_xuat: t('Đề xuất PA khác…'), xin_ho_tro: dich(PLAN_DECISION_NGAN.ask_manager),
  ket_thuc_pa: dich(PLAN_DECISION_NGAN.xin_ket_thuc), ket_thuc_case: t('Chốt Case'), theo_doi: t('Tiếp tục theo dõi'),
};
const LOP_NHAN = 'text-[14px] font-bold leading-snug text-[color:var(--text)]';

const DA_LUU: Partial<Record<LuaChonKq, string>> = {
  tiep_tuc: t('Đã lưu kết quả, PA vẫn đang chạy'), thay: t('Đã thay PA'), xin_ho_tro: t('Đã gửi Head — PA vẫn chạy'),
  ket_thuc_pa: t('Đã kết thúc PA'), ket_thuc_case: t('Đã chốt Case'), theo_doi: t('Đã lưu, chạy PA mới'),
};
/** Form Kết quả đang mở trong một Case (theo PA) → hàm lưu nháp phần đang ghi dở. Chốt Case gọi trước khi khép PA; false = chưa lưu được. */
export type NhapDo = Map<number, () => Promise<boolean>>;
export const NhapDoCuaCase = createContext<NhapDo | null>(null);

export function GhiKetQuaPanel({ pa, caseId, sua, hocVien, lop, em, studentId, ngCanh, diem, kyDaGhi, quayLai, onClose, onSaved, onXepBu, onThemPa, tiep, chuTiep, vuotLuat, ketThucSom, ketThucNgay, caseCuoi, conPaChay, onTaiLai }: {
  /** Đợt 39b: Case của PA (gợi ý ô "Bài, dạng bài"); sửa lần ghi thì lấy ở `sua`. */
  caseId?: number;
  /** Đợt 39b (N494): PA này là PA cuối còn chạy của Case và người xem kết thúc được Case → lần cuối có Chốt Case · Tiếp tục theo dõi. Mô tả hiện có điền sẵn. */
  caseCuoi?: { moTa: string; luc: string | null; /** Đợt 62b: HV vắng MT kế, chưa có điểm mới → không chọn sẵn. */ vangMt?: boolean } | null;
  /** Đợt 54: Case còn PA khác đang chạy → Chốt Case là xin Head. */
  conPaChay?: boolean;
  /** N269 ④: "Tải lại" sau 409 kỳ đã có người lưu — nơi gọi mở lại form theo kỳ mới (CasePanel). */
  onTaiLai?: () => void;
  /** AUDIT-1611 P1-13: người xem là GVCN lớp em / QL (`viewer.coTheKetThucPa`) → dòng quy chế PA quy chế nói "kết thúc sớm ở thẻ PA". */
  ketThucSom?: boolean;
  /** N273 c18: mở từ "Kết thúc sớm…" ở thẻ PA Bổ trợ miễn phí — form ở lần cuối (Lý do kết thúc + Mini Test / "Không làm Mini Test"). */
  ketThucNgay?: boolean;
  /** RKC-2c: người xem là Quản lý trong phạm vi Case — hiện đủ lựa chọn (máy chủ hỏi xác nhận nêu luật bị vượt). */
  vuotLuat?: boolean;
  /** U03 (mockup A2 chân): "Lưu · kỹ năng tiếp ›" — lưu xong sang Case kỹ năng kế của em (nơi mở quyết việc kế). */
  tiep?: TiepViec; chuTiep?: string;
  pa: PaCanCapNhat; hocVien?: string | null; lop?: string | null;
  /** OV-12e: đầu panel v3 — em (link hồ sơ) · ngữ cảnh ("Tăng cường bài tập · L"). `diem` = điểm gần nhất của Case, cạnh kỳ ở đầu form (khung v75). */
  em?: { id: number; ten: string } | null; /** S5: em của Case (khi không truyền `em`) — làm mới đúng hồ sơ em. */ studentId?: number | null; ngCanh?: string | null; diem?: ReactNode; /** Sửa lần ghi: kỳ của lần đó. */ kyDaGhi?: string | null;
  /** OV-7b: sửa lần ghi gần nhất — form điền sẵn, lưu qua `POST /followups/:id/sua`. */
  sua?: SuaKetQua;
  /** PA theo quy chế cần thêm hỗ trợ → mở Thêm PA (T63, K3-12). */
  onThemPa?: () => void;
  quayLai?: { nhan: string; onClick: () => void };
  /** OV-13b: lưu xong — nơi gọi giữ panel, vẽ "✓ Đã lưu · …" (không Hoàn tác — chủ SP 13/11). */
  onClose: () => void; onSaved: (x?: DaLuuPanel) => void;
  /** N131 ② (PR-2): HV vắng — xếp bù tuần sau (nơi gọi gọi máy chủ + dải Hoàn tác). Không truyền = không có nút. */
  onXepBu?: () => Promise<void>;
}) {
  const { homNay, ngan } = useNgayNghiepVu();
  const g = sua?.giaTri;
  const [dau] = useState(() => giaTriDau(pa, sua, homNay));
  /* NHAP-KQ-PA: nháp máy chủ (Sửa lần ghi cũ không dùng). Chữ đang gõ chưa lưu vẫn nhớ trên trình duyệt (`useNhap`) như cũ. */
  const nhapMc = sua ? null : pa.nhap ?? null;
  const qdMc = nhapMc?.quyetDinh ?? null, khacMc = qdMc?.khac;
  /* Mở từ nháp thì không tự chọn Chốt Case: người đó chưa chọn. */
  const [tuNhap, setTuNhap] = useState(!!nhapMc);
  const [outcome, setOutcome] = useState(g?.outcome ?? nhapMc?.outcome ?? (ketThucNgay && !sua ? 'insufficient' : ''));   // N131 ②: kết thúc sớm → điền sẵn "Chưa đủ dữ liệu" (đổi được)
  /* N03: nháp / chốt ràng vào kỳ LÚC MỞ form (chụp một lần — Case tải lại sau khi phiên khác chốt không được đẩy form cũ sang kỳ mới). Sửa lần ghi cũ không gửi. */
  const [ky] = useState(pa.cycleNo ?? 1);
  /* U04: Sửa lần ghi cũ có khoá nháp trình duyệt riêng — không đọc, không xoá chữ đang gõ của kỳ đang chạy.
     PTA 11/11: nháp trình duyệt khoá theo PA + KỲ (như máy chủ) — chữ chưa lưu của kỳ trước không hiện lại ở kỳ sau; khoá cũ theo PA chuyển một lần. */
  const [progress, setProgress, daLuuO] = useNhap(sua ? `ket-qua-nx:sua-${sua.followupId}` : `ket-qua-nx:${pa.id}:k${ky}`, g?.note ?? nhapMc?.note ?? '',
    sua ? undefined : `ket-qua-nx:${pa.id}`);
  /* N269 ④ (PTA 18/12): Sửa lần ghi của một kỳ — form hiện TRỌN bản đã lưu; chữ chưa lưu của chính kỳ đó (phiên khác lưu trước, bấm "Tải lại")
     không trộn vào, giữ trong nháp và mời "Dùng" ngay dưới ô Nhận xét. Kỳ chưa ai lưu: form Ghi nạp nháp thẳng như cũ. */
  const [choDung, boCho] = useNhapCho<string>(`ket-qua-nx:${pa.id}:k${pa.cycleNo ?? 1}`);
  const moiDung = !!sua && !!choDung?.trim() && choDung.trim() !== progress.trim();
  /* Đợt 39b: dòng bài đã làm — giữ nháp trình duyệt theo PA + kỳ và "Dùng" lại sau "Tải lại" như ô Nhận xét. */
  const caseIdBai = sua?.caseId ?? caseId;
  const khoaBai = `ket-qua-bai:${pa.id}:k`;
  const [bai, setBai, daLuuBai] = useNhap<DongBai[]>(sua ? `ket-qua-bai:sua-${sua.followupId}` : `${khoaBai}${ky}`, g?.bai ?? nhapMc?.bai ?? []);
  const baiGui = bai.map((x) => ({ bai: x.bai.trim(), kq: x.kq.trim() })).filter((x) => x.bai || x.kq);
  const [choBai, boChoBai] = useNhapCho<DongBai[]>(`${khoaBai}${pa.cycleNo ?? 1}`);
  const moiDungBai = !!sua && !!choBai?.some((x) => x.bai.trim() || x.kq.trim()) && JSON.stringify(choBai) !== JSON.stringify(bai);
  /* `banNhap` = bản máy chủ đã xác nhận: so "Đã lưu nháp", `luc` của nó là bản gốc gửi kèm (N01). */
  const [banNhap, setBanNhap] = useState<NhapMayChu | null>(nhapMc);
  const [loiNhap, setLoiNhap] = useState<{ chu: string; thuLai: boolean } | null>(null);
  const [xungDot, setXungDot] = useState<{ moi: NhapMayChu | null; tu: 'nhap' | 'chot' } | null>(null);
  /* N03: MỘT trạng thái gửi cho cả form — đang lưu nháp thì không chốt, đang chốt thì không lưu nháp (ref chặn bấm đúp trước khi vẽ lại). */
  const [gui, setGui] = useState<'nhap' | 'chot' | null>(null);
  const dangGui = useRef<'nhap' | 'chot' | null>(null);
  const batDauGui = (x: 'nhap' | 'chot') => { if (dangGui.current) return false; dangGui.current = x; setGui(x); return true; };
  const xongGui = () => { dangGui.current = null; setGui(null); };
  const busy = gui === 'chot';
  /* Chủ SP 14/10 tối: bỏ ô "Vấn đề còn tồn / Ghi chú" — lần ghi cũ có chữ thì sửa vẫn gửi lại nguyên giá trị (không mất dữ liệu). */
  const remaining = g?.remainingIssue ?? '';
  /* Đợt 39b (N494): không chọn sẵn Quyết định; riêng lần cuối chọn sẵn Chốt Case (tính ở `luaChon`). */
  const [chon, setChon] = useState<LuaChonKq | ''>((g && luaChonDaGhi(g)) ?? qdMc?.chon ?? '');
  const [chanQd, setChanQd] = useState<string | null>(null);
  const [loiLuu, setLoiLuu] = useState<{ chu: string; thuLai: boolean } | null>(null);
  const [reason, setReason] = useState<string>(g?.decisionNote ?? qdMc?.lyDo ?? '');
  const [on, setOn] = useState<string>(g?.observedOn ?? khacMc?.ngay?.trim() ?? homNay);
  const [moNgay, setMoNgay] = useState(false);
  /* Hướng cải thiện = nội dung PA cho đợt tới; đổi khác nội dung đang chạy thì nằm trong nháp máy chủ. */
  const noiDungPa = moTaPa(pa);
  const huongDau = g ? g.adjust ? dau.dc.description : g.noiDung ?? noiDungPa : nhapMc?.noiDung ?? noiDungPa;
  const [huong, setHuong] = useState(huongDau);
  const [muc, setMuc] = useState<string>((g?.cuoi?.ket === 'ket_thuc' && g.cuoi.muc) || qdMc?.muc || '');
  const moTaDau = g?.cuoi?.ket === 'theo_doi' ? g.cuoi.moTa : caseCuoi?.moTa ?? '';
  /* Chưa gõ thì theo mô tả hiện có của Case; gõ rồi thì nhớ `luc` lúc bắt đầu gõ — Case bị người khác sửa sau đó thì máy chủ báo, không đè. */
  const [moTaGo, setMoTaGo] = useState<{ chu: string; luc: string | null } | null>(qdMc?.moTa ? { chu: qdMc.moTa, luc: qdMc.lucCase ?? caseCuoi?.luc ?? null } : null);
  const moTa = moTaGo?.chu ?? moTaDau, lucCase = moTaGo ? moTaGo.luc : caseCuoi?.luc ?? null;
  /* Case vừa bị người khác sửa (409): hiện bản của họ ngay dưới ô, người dùng chọn. Lưu đè = giữ chữ đang có, nhận mốc mới. */
  const [caseKhac, setCaseKhac] = useState<BanCaseMoi | null>(null);
  /* Hộp nằm giữa form dài, nút lưu ở chân panel: đưa hộp vào tầm nhìn và nhận tiêu điểm, không thì bấm Lưu như không có gì. */
  const hopCase = useRef<HTMLDivElement>(null), hopNhap = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!caseKhac) return;
    hopCase.current?.scrollIntoView({ block: 'center' });
    hopCase.current?.focus({ preventScroll: true });
  }, [caseKhac]);
  useEffect(() => {
    if (!xungDot) return;
    hopNhap.current?.scrollIntoView({ block: 'center' });
    hopNhap.current?.focus({ preventScroll: true });
  }, [xungDot]);
  const setMoTa = (chu: string) => setMoTaGo((x) => ({ chu, luc: x ? x.luc : caseCuoi?.luc ?? null }));
  /* PR-PA (§8): khối đếm "Đã dạy x / tổng" — TU11: chỉ PA có Tổng số buổi và KHÔNG có mốc quy chế SOS (`coTongBuoi`). */
  const coDem = coTongBuoi(pa);
  /* OV-12h: MỌI PA Tutor có ô Số buổi + dòng Tutor; chỉ sửa lần ghi cũ chưa có số buổi lẫn dòng Tutor (`cu`) là giữ như trước. */
  const paKq = { ...pa, cu: !!g && g.soBuoi == null && !g.buoi?.length };
  const coO = coSoBuoiKy(paKq);
  const coBuoi = canBuoiTutor(paKq);
  /* TU2 (PA Tutor): "a / b" — a kỳ đầu trống (GV gõ), b điền sẵn (nháp → kỳ trước). N339: cả hai trống được — Sửa để đúng như đã ghi. */
  const [tuan, setTuan] = useState<string>(() => (coBuoi && !g ? (nhapMc?.soBuoi != null ? String(nhapMc.soBuoi) : '') : khacMc?.tuan?.trim() ?? dau.tuan));
  const [duKien, setDuKien] = useState<string>(() => {
    const b0 = g ? g.buoiDuKien ?? null : nhapMc?.buoiDuKien ?? pa.buoiKy ?? null;
    return b0 == null ? '' : String(b0);
  });
  /*
   * TU3 (chủ SP 19/11): MỘT dòng Tutor gộp cả kỳ; "+ Tutor khác" thêm dòng (khác tutor / nội dung), mỗi dòng có ô số buổi nhỏ, tổng = a. a = 0 → không dòng.
   * Mảng giữ chữ khi a về 0 rồi gõ lại (chỉ gửi khi a ≥ 1). Nháp máy chủ / Sửa: điền đúng dữ liệu (lần ghi cũ mỗi buổi một dòng → n dòng, mỗi dòng 1 buổi).
   */
  const [buoi, setBuoi] = useState<BuoiTutor[]>(() => (g?.buoi?.length ? g.buoi : nhapMc?.buoi?.length ? nhapMc.buoi : [{ tutor: '', nhanXet: '' }]));
  /* PR-50b (N269 ④, PTA 17/12): PA Tutor ghi nhận xét ở dòng Tutor — "Tải lại" giữ các dòng đang gõ như ô Nhận xét; Sửa kỳ đó mời "Dùng". */
  const khoaBuoi = `ket-qua-buoi:${pa.id}:k`;
  const [choBuoi, boChoBuoi] = useNhapCho<BuoiTutor[]>(`${khoaBuoi}${pa.cycleNo ?? 1}`);
  const moiDungBuoi = !!sua && !!choBuoi?.some((x) => x.nhanXet.trim()) && JSON.stringify(choBuoi) !== JSON.stringify(buoi);
  const soA = kiemSoBuoiTuan(tuan) ? null : soBuoiTu(tuan);
  /* a = 0 ẩn Tutor, Nội dung, 3 nút, + Tutor khác (R1.3); a trống / đang gõ vẫn hiện (mockup A1). */
  const coDong = coBuoi && soA !== 0;
  const nhieuDong = buoi.length > 1;
  const datBuoi = (i: number, p: Partial<BuoiTutor>) => setBuoi((ds) => ds.map((x, j) => (j === i ? { ...x, ...p } : x)));
  /* "+ Tutor khác": dòng 1 lộ ô số buổi (a − 1, ít nhất 1), dòng mới 1 buổi. "Bỏ dòng" còn một dòng → ô số buổi ẩn (= a). */
  const themDong = () => setBuoi((ds) => [...(ds.length === 1 ? [{ ...ds[0], soBuoi: Math.max(1, (soA ?? 2) - 1) }] : ds), { tutor: '', nhanXet: '', soBuoi: 1 }]);
  const boDong = (i: number) => setBuoi((ds) => { const moi = ds.filter((_, j) => j !== i); return moi.length === 1 ? [{ ...moi[0], soBuoi: null }] : moi; });
  /* Thân gửi của các dòng: một dòng → số buổi = a; nhiều dòng → số buổi từng dòng. Bỏ khoảng trắng đầu / cuối. */
  const dongGui = (a: number | null) => buoi.map((x) => ({ ...x, tutor: x.tutor.trim(), nhanXet: x.nhanXet.trim(), soBuoi: nhieuDong && a !== null ? x.soBuoi ?? null : a }));
  const tongDong = buoi.reduce((n, x) => n + (x.soBuoi ?? 0), 0);
  /* TU4: kỳ sau điền sẵn tutor của lần ghi gần nhất (`dienSan`) vào dòng 1 còn trống (ghi mới, chưa có nháp dòng). */
  const dienSan = useApi<KetQuaTutorChon>(coBuoi && !sua && !nhapMc?.buoi?.length ? `/tutors/chon?paId=${pa.id}` : null).data?.dienSan ?? null;
  useEffect(() => {
    if (!dienSan) return;
    setBuoi((ds) => (ds[0]?.tutor.trim() ? ds : [{ ...ds[0], tutorId: dienSan.tutorId, gvId: null, tutor: dienSan.ten, hinhThuc: null }, ...ds.slice(1)]));
  }, [dienSan]);
  /* TU7: phần Tutor của nháp — a, b (số hợp lệ, không thì trống), các dòng có chữ (cùng dạng máy chủ lưu `phanTutorNhap` để so "Đã lưu nháp"). */
  const soHoacTrong = (v: string, tu: number) => { const n = soBuoiTu(v); return n !== null && Number.isInteger(n) && n >= tu && n <= 60 ? n : null; };
  const chuanDong = (x: BuoiTutor): BuoiTutor => ({
    tutorId: x.tutorId ?? null, gvId: x.gvId ?? null, soBuoi: x.soBuoi ?? null, tutor: x.tutor.trim(), nhanXet: x.nhanXet.trim(),
    hinhThuc: x.hinhThuc ?? null, chuanBi: x.chuanBi ?? null, taiLieu: x.taiLieu ?? null, feedbackGv: x.feedbackGv ?? null, danhGia: x.danhGia ?? null,
    nhanXetTutor: x.nhanXetTutor?.trim() || null,
  });
  const coChu = (x: BuoiTutor) => JSON.stringify(chuanDong({ ...x, soBuoi: null })) !== JSON.stringify(chuanDong({ tutor: '', nhanXet: '' }));
  const tutorNhap = (): Pick<NhapMayChu, 'soBuoi' | 'buoiDuKien' | 'buoi'> => (!coBuoi ? {} : {
    soBuoi: soHoacTrong(tuan, 0), buoiDuKien: soHoacTrong(duKien, 1),
    buoi: buoi.filter(coChu).map((x) => chuanDong({ ...x, soBuoi: nhieuDong ? x.soBuoi ?? null : null })),
  });
  const chupNhap = (n: Partial<NhapMayChu>) => JSON.stringify([n.outcome ?? '', (n.note ?? '').trim(), n.soBuoi ?? null, n.buoiDuKien ?? null, (n.buoi ?? []).map(chuanDong), n.bai ?? [], n.noiDung ?? '', docNhapQd(n.quyetDinh)]);
  const huongNhap = giongMau(huong, noiDungPa, MAU_NOI_DUNG_PA) ? '' : huong.trim();
  const [nguoiDay, setNguoiDay] = useState<NguoiChon | null>(khacMc?.nguoiDay !== undefined ? khacMc.nguoiDay : dau.nguoiDay);
  /* Thay PA: PA mới dùng một form PA (PR-PA §8) — không có Ngày bắt đầu (PA mới chạy từ Ngày ghi). */
  const [paThay, setPaThay] = useState<GiaTriPa>(qdMc?.paMoi ?? dau.thay);
  /* OV-7b: PA thay thế đã chạy / Quản lý đã trả lời → chỉ sửa chữ: khoá kết quả, quyết định, ngày. */
  const khoaLuaChon = !!sua?.chan;
  const lf = useLoiForm(`pa${pa.id}`);   // N273 (PR-60): khung nhóm giữ nhiều form Kết quả PA cùng lúc — id ô không trùng

  const pickOutcome = (o: string) => {
    if (khoaLuaChon) return;
    setOutcome(o);
    setChanQd(null);
    if (chon === 'xin_ho_tro' && !vuotLuat && decisionBlockedReason(o, 'ask_manager')) setChon('dieu_chinh');
  };
  /* PR-SOS: lần CUỐI của PA theo quy chế — không khối Quyết định; "Chưa đủ dữ liệu" được, kèm Lý do (K3-13). */
  /* N131 (PTA 02/12): Bổ trợ miễn phí có tổng buổi — lần CUỐI khi "Số buổi kỳ này" làm ĐỦ tổng (cùng `laLanGhiCuoi` máy chủ); còn buổi → form kỳ thường. */
  /* N131 ② (PR-2) → N273 c18 (chủ SP 18/12, Q5): kết thúc sớm chỉ ở thẻ PA — form vào chế độ này khi mở từ "Kết thúc sớm…" (Bổ trợ miễn phí) hoặc sửa lần ghi
     đã kết thúc sớm: lần ghi này là lần cuối (lý do bắt buộc; Bổ trợ miễn phí: Mini Test hoặc "Không làm Mini Test" + lý do). Dòng "HV vắng" chỉ còn Xếp bù. */
  const ketThucVang = !!g?.ketThucVang || (!!ketThucNgay && !sua);
  const [khongLamMt, setKhongLamMt] = useState(!!g?.miniTest?.khongLam || khacMc?.khongLam === '1');
  /* PTA 03/12 (ít thao tác): "Không làm Mini Test" dùng luôn Lý do kết thúc — `null` = cùng lý do; "Lý do khác" mới mở ô riêng. */
  const [lyDoKhongLam, setLyDoKhongLam] = useState<string | null>(g?.miniTest?.khongLam && g.miniTest.khongLam !== g.decisionNote ? g.miniTest.khongLam : khacMc?.lyDoKhongLam?.trim() ?? null);
  const lyDoMt = (lyDoKhongLam ?? reason).trim();
  const lanCuoiTuNhien = pa.kind === 'bo_tro_mien_phi' && !!pa.batBuoc && !!pa.soBuoi && !pa.gvCuCuoi && !sua
    ? (pa.daDay ?? 0) + Math.max(0, soBuoiTu(tuan) ?? 0) >= pa.soBuoi
    : !!pa.lanCuoi;
  const lanCuoi = lanCuoiTuNhien || ketThucVang;
  /* Hàng "HV vắng buổi": PA có buổi học (số buổi / Tutor), ghi mới, chưa phải lần cuối tự nhiên. */
  const coVang = !sua && !lanCuoiTuNhien && (!!pa.soBuoi || coBuoi);
  /* PR-LT2b (M-05): lần ghi cuối của PA Bổ trợ miễn phí GIỮ Mini Test (`miniTestHan`) bắt buộc kèm Mini Test; PA khác trong bộ chỉ ghi kết quả của mình (Đợt 11 · Việc 7). */
  const giuMiniTest = !!pa.miniTestHan && !(ketThucVang && pa.boConPaChay);
  const coMiniTest = lanCuoi && pa.kind === 'bo_tro_mien_phi' && (giuMiniTest || !!g?.miniTest);
  const [mtDung, setMtDung] = useState<string>(khacMc?.mtDung?.trim() ?? dau.mtDung);
  const [mtTong, setMtTong] = useState<string>(khacMc?.mtTong?.trim() ?? dau.mtTong);
  const mtTi = tyLeMiniTest(mtDung, mtTong);
  /* Rà #2542: sửa lần ghi cuối CŨ chỉ có % (không số câu) mà chưa đụng ô câu → giữ % cũ, không bắt nhập số câu (sửa chữ vẫn lưu được). */
  const mtGiuPt = !!sua && g?.miniTest?.tyLe != null && g.miniTest.dung == null && mtDung === '' && mtTong === '';
  const [mtNgay, setMtNgay] = useState<string>(khacMc?.mtNgay?.trim() ?? dau.mtNgay);
  /* Phần Quyết định của nháp: ô nào khác giá trị điền sẵn thì giữ; ô điền sẵn đã xoá trắng ghi một dấu cách. */
  const khacDau = (v: string, goc: string) => (v === goc ? undefined : v || ' ');
  const qdNhap = docNhapQd({
    chon, lyDo: reason, muc, moTa: moTa === moTaDau ? '' : moTa, lucCase, paMoi: paThay,
    khac: { ngay: khacDau(on, homNay), tuan: coBuoi ? undefined : khacDau(tuan, dau.tuan), mtDung: khacDau(mtDung, dau.mtDung), mtTong: khacDau(mtTong, dau.mtTong), mtNgay: khacDau(mtNgay, dau.mtNgay),
      khongLam: khongLamMt ? '1' : undefined, lyDoKhongLam: lyDoKhongLam === null ? undefined : lyDoKhongLam || ' ', nguoiDay: JSON.stringify(nguoiDay) === JSON.stringify(dau.nguoiDay) ? undefined : nguoiDay },
  });
  /* Mức + chữ + phần Tutor đúng bằng bản máy chủ đã xác nhận → "Đã lưu nháp" (N02: gõ tiếp lúc đang gửi thì không). */
  const trungNhap = !!banNhap && chupNhap({ outcome, note: coBuoi ? '' : progress, ...tutorNhap(), bai: baiGui, noiDung: huongNhap, quyetDinh: qdNhap ?? undefined }) === chupNhap(banNhap);
  /* Form đã bằng bản máy chủ (vừa lưu nháp, Dùng bản mới…) → bỏ nháp trình duyệt của ô Nhận xét (N02: gõ tiếp lúc đang gửi thì không bằng → giữ). */
  useEffect(() => { if (trungNhap) { daLuuO(progress); daLuuBai(bai); } }, [trungNhap]);   // eslint-disable-line react-hooks/exhaustive-deps
  /* Lần cuối của PA cuối còn chạy: Chốt Case · Tiếp tục theo dõi. Bổ trợ miễn phí theo Mini Test, GV cũ ghi nốt thì máy tự khép: không hỏi. */
  const coCuoi = lanCuoi && !ketThucVang && pa.kind !== 'bo_tro_mien_phi' && !pa.gvCuCuoi && (sua ? !!g?.cuoi : !!caseCuoi);
  const luaChon = luaChonHien({ chon, coCuoi, lanCuoi, tuNhap, vangMt: !!caseCuoi?.vangMt });
  /* PA quy chế: Thay PA là đề xuất, Head duyệt; người có quyền duyệt thay được ngay (RKC-2c) và còn cả hai cách. */
  const { dieuChinh } = nhomQuyetDinh(quyetDinhChoPa({ preset: !!pa.batBuoc && !vuotLuat, mienPhi: pa.kind === 'bo_tro_mien_phi' }, lanCuoi));
  const thayNgay = dieuChinh.includes('replace'), coDoi = !!pa.laMacDinh && !pa.doiPaCho && !sua;
  const dsCach: { k: LuaChonKq; nhan: string }[] = [
    ...(thayNgay || luaChon === 'thay' ? [{ k: 'thay' as const, nhan: dich(PLAN_DECISION_NGAN.replace) }] : []),
    ...(coDoi ? [{ k: 'de_xuat' as const, nhan: thayNgay ? t('Đề xuất PA khác…') : dich(PLAN_DECISION_NGAN.replace) }] : []),
    ...(dieuChinh.includes('ask_manager') ? [{ k: 'xin_ho_tro' as const, nhan: dich(PLAN_DECISION_NGAN.ask_manager) }] : []),
    ...(dieuChinh.includes('xin_ket_thuc') || luaChon === 'ket_thuc_pa' ? [{ k: 'ket_thuc_pa' as const, nhan: dich(PLAN_DECISION_NGAN.xin_ket_thuc) }] : []),
  ];
  const moDieuChinh = luaChon === 'dieu_chinh' || dsCach.some((x) => x.k === luaChon);
  /* Loại PA mới: Thay PA không bày loại đang chạy ("Khác" là phương án khác tên nên vẫn chọn được); đề xuất chỉ gồm loại GV tự làm. */
  const dsLoai = [...(luaChon === 'de_xuat' ? loaiPaDoi() : [...interventionKindsFor().selfServe, ...interventionKindsFor().proposals])].filter((k) => luaChon === 'theo_doi' || k !== pa.kind || laKhac(k));
  /* Theo dõi tiếp bằng đúng loại đang chạy = PA này chạy đợt mới: giữ người, nội dung trống thì lấy nội dung đang có. */
  const datPaThay = (p: Partial<GiaTriPa>) => setPaThay((x) => {
    const y = { ...x, ...p };
    return luaChon === 'theo_doi' && p.kind === pa.kind && !laKhac(pa.kind) ? { ...y, nguoi: dau.goc.nguoi, soBuoi: dau.goc.soBuoi, description: y.description.trim() ? y.description : noiDungPa } : y;
  });
  const daDay = pa.daDay ?? 0;
  /* PA Tutor: không ô Nhận xét chung — Nội dung ở từng dòng; ghi chú lưu máy chủ = Nội dung (nhiều dòng: "{tutor}: {nội dung}" nối " · "); a = 0 → trống (TU6). */
  const nhanXetTheoBuoi = coBuoi;
  const ghepBuoi = !coDong ? '' : nhieuDong ? buoi.map((x) => `${x.tutor.trim()}: ${x.nhanXet.trim()}`).join(' · ') : buoi[0].nhanXet.trim();
  const dem = coDem ? demSauKetQua(daDay, pa.soBuoi!, tuan) : null;

  /* N469: PA kỳ dài nói đúng kỳ của nó; PA 1–2 tuần giữ chữ như trước. */
  const soTuan = pa.ky && pa.actionDue ? Math.max(14, soNgayKyCuaHan(pa.ky, pa.actionDue)) / 7 : 2;

  /* Ô lỗi (YC-12.5.2): lý do dưới ô. Luật và thân gửi của phần chung ở `shared/domain/paDongBo.ts`. PA Tutor: nhận xét nằm ở từng dòng; kết thúc vì vắng: Nhận xét không bắt buộc. */
  const form: FormKetQua = {
    luaChon, outcome, nhanXet: nhanXetTheoBuoi || ketThucVang ? null : progress, noiDungPa, huong, lyDo: reason, muc, moTa, luc: lucCase ?? undefined, paMoi: paThay,
    cu: g && { luaChon: luaChonDaGhi(g), nhanXet: g.note, huong: huongDau, lyDo: g.decisionNote, moTa: moTaDau, paMoi: dau.thay, dc: g.adjust ? { v: dau.dc, goc: dau.goc } : null },
  };
  /* Đúng thứ tự ô trên form: Tiến triển, Nhận xét, các ô riêng của PA, rồi Quyết định — bấm Lưu thì tới ô thiếu đầu tiên. */
  const loiChung = loiChonKetQua(form), laDau = (x: { khoa: string }) => x.khoa === 'ket-qua' || x.khoa === 'tien-trien';
  const loi = loiChung.filter(laDau);
  if (lanCuoi && outcome === 'insufficient' && !ketThucVang) loi.push(...dsLoi([{ khoa: 'ly-do', nhan: t('Lý do chưa đủ dữ liệu'), toiThieu: 1 }], { 'ly-do': reason }));
  if (ketThucVang && !reason.trim()) loi.push({ khoa: 'ly-do-kt', nhan: t('Lý do kết thúc'), lyDo: t('Ghi lý do (vd HV vắng, không xếp bù)') });
  if (coMiniTest && khongLamMt && !lyDoMt) loi.push({ khoa: 'ly-do-khong-lam', nhan: t('Lý do không làm Mini Test'), lyDo: t('Ghi lý do ngắn') });
  if (coMiniTest && !mtGiuPt && !khongLamMt) {
    const tong = /^\d{1,3}$/.test(mtTong.trim()) ? Number(mtTong) : NaN;
    if (!(tong >= 1 && tong <= 500)) loi.push({ khoa: 'mt-tong', nhan: t('Tổng số câu'), lyDo: t('Tổng từ 1 đến 500 câu') });
    else if (mtTi === null) loi.push({ khoa: 'mt-dung', nhan: t('Số câu đúng'), lyDo: mtDung.trim() === '' ? t('Nhập số câu đúng') : t('Không quá tổng số câu') });
    if (!mtNgay) loi.push({ khoa: 'mt-ngay', nhan: t('Ngày làm'), lyDo: t('Chọn ngày làm Mini Test') });
  }
  loi.push(...loiKetQuaTuan(paKq, tuan, nguoiDay));
  if (coBuoi) {
    const lb = kiemSoBuoiKy('', duKien);
    if (lb) loi.push({ khoa: 'so-buoi-du-kien', nhan: t('Số buổi dự kiến'), lyDo: lb });
  }
  /* TU3, TU6: mỗi dòng — Tutor (tuỳ chọn, CRM 29/11) + Nội dung (≥ 8 ký tự); nhiều dòng và có a: số buổi từng dòng ≥ 1, tổng = a (câu ở ô đã học, viền đỏ ô dòng). 3 nút tuỳ chọn (TU5). */
  if (coDong) {
    buoi.forEach((x, i) => {
      if (nhieuDong && soA != null && !(x.soBuoi && x.soBuoi >= 1)) loi.push({ khoa: `buoi-${i}-so`, nhan: t('Số buổi dòng {n}', { n: i + 1 }), lyDo: t('Từ 1 buổi') });
    });
    /* S2 (từ rà #1875, cùng luật máy chủ `chuCu`): SỬA lần ghi cũ — Nội dung cũ giữ nguyên (trước luật ≥ 8 ký tự) không bị chặn; dòng mới / chữ đã sửa vẫn kiểm. */
    const chuCu = new Set(sua ? (g?.buoi ?? []).map((x) => x.nhanXet.trim()).filter(Boolean) : []);
    loi.push(...dsLoi(buoi.flatMap((x, i) => (chuCu.has(x.nhanXet.trim()) ? []
      : [{ khoa: `buoi-${i}-nx`, nhan: nhieuDong ? t('Nội dung dòng {n}', { n: i + 1 }) : t('Nội dung'), toiThieu: CHU_TOI_THIEU_CASE, toiDa: TRAN_NOI_DUNG_TUTOR }])),   // RA-2511 (N35): dán dài báo tại ô, không cắt lặng
      Object.fromEntries(buoi.map((x, i) => [`buoi-${i}-nx`, x.nhanXet]))));
    if (nhieuDong && soA != null && tongDong !== soA) {
      loi.push({ khoa: 'buoi-tong', nhan: t('Số buổi các dòng'), lyDo: t('Tổng {tong}, đã học {a}', { tong: tongDong, a: soA }) });
    }
  }
  loi.push(...loiChung.filter((x) => !laDau(x)));
  const huongGui = { luaChon, kindMoi: paThay.kind, duyetDuoc: !!vuotLuat, conPaChay };
  const thieu = loi.map((l) => l.nhan);
  const loiCua = (khoa: string) => lf.loiCua(loi, khoa);
  const o = (khoa: string) => lf.o(loi, khoa);

  const [bam, setBam] = useState<'luu' | 'tiep' | null>(null);
  /* N131 ② (PR-2): xếp bù tuần sau — lưu ngay (không cần Tiến triển), hạn kỳ dời +1 tuần; thẻ PA (nơi gọi) báo dải "✓ … · Hoàn tác" của lần xếp bù. */
  const xepBu = async () => {
    try { await onXepBu?.(); } catch (e: any) { setLoiLuu(e?.message ?? t('Không lưu được')); }
  };
  const luu = async (diTiep = false, coSo = banNhap?.luc ?? null, lucDe?: string) => {
    lf.bam();
    setBam(diTiep ? 'tiep' : 'luu');
    if (thieu.length > 0) return;
    if (!batDauGui('chot')) return;
    setLoiLuu(null); setXungDot(null); setCaseKhac(null);
    const noteGui = progress;
    try {
      const body: Record<string, unknown> = {
        outcome, note: nhanXetTheoBuoi ? ghepBuoi : progress, bai: baiGui, observedOn: on || undefined,
        remainingIssue: remaining.trim() || undefined,
        ...(ketThucVang || (lanCuoi && outcome === 'insufficient') ? { decisionNote: reason.trim() || undefined } : {}),
        ...thanGuiKetQua(form),
        ...(ketThucVang ? { ketThucVang: true } : {}),
        ...thanKetQuaTuan(paKq, tuan, nguoiDay),
        ...(coBuoi ? { buoiDuKien: soBuoiTu(duKien), buoi: coDong ? dongGui(soA) : [] } : {}),
      };
      if (lucDe && body.cuoi) body.cuoi = { ...body.cuoi, luc: lucDe };   // Lưu đè bản Case người khác vừa sửa
      /* OV-7b: sửa mà giữ lựa chọn + không đổi PA thay / Điều chỉnh / Mini Test → không gửi các khối đó: máy chủ chỉ sửa chữ, không đảo gì. */
      const giuLuaChon = !!g && outcome === g.outcome && luaChon === luaChonDaGhi(g) && on === g.observedOn
        && JSON.stringify([g.adjust ? huong : null, paThay, mtDung, mtTong, mtNgay, khongLamMt ? lyDoMt : null])
          === JSON.stringify([g.adjust ? huongDau : null, dau.thay, dau.mtDung, dau.mtTong, dau.mtNgay, g.miniTest?.khongLam ?? null]);
      if (giuLuaChon) { delete body.adjust; delete body.newPlan; }
      if (sua?.chan) delete body.noiDung;
      if (coMiniTest && khongLamMt && !giuLuaChon) body.miniTest = { khongLam: lyDoMt };
      else if (coMiniTest && !giuLuaChon) body.miniTest = mtGiuPt ? { tyLe: g!.miniTest!.tyLe ?? 0, ngay: mtNgay } : { dung: Number(mtDung), tong: Number(mtTong), ngay: mtNgay };
      if (!sua) { body.ky = ky; body.nhapCoSo = coSo; }
      const ct = await api.post<any>(sua ? `/followups/${sua.followupId}/sua` : `/interventions/${pa.id}/result`, body);
      /* S5: hồ sơ đúng em (+ thẻ kỹ năng); Case có thể đóng / PA kết thúc (kết quả cuối, Kết thúc PA) → mọi `/students` như cũ. */
      /* Đợt 20b (N387, phép kiểm D20B-7): Tiếp tục của kỳ thường, Case không còn thẻ chờ duyệt → hộp duyệt và số chờ duyệt không đổi, khỏi gọi lại. */
      const thuong = !sua && luaChon === 'tiep_tuc' && !pa.gvCuCuoi && pa.kind !== 'bo_tro_mien_phi'
        && !!ct?.interventions && !ct.yeuCauCase && !ct.interventions.some((x: any) => x.yeuCau);
      const lamMoi = (hoanTac = false) => { invalidate('/cases'); invalidate('/my-work'); if (daHt || lanCuoi || luaChon === 'ket_thuc_pa') invalidate('/students'); else lamMoiHoSoEm(em?.id ?? studentId); invalidate('/tong-quan'); invalidate('/followups');
        if (thuong && !hoanTac) quenBanXem('/yeu-cau', false); else invalidate('/yeu-cau'); };
      const daHt = ct?.status === 'done';
      lamMoi();
      daLuuO(noteGui); daLuuBai(bai);
      /* OV-13b: ở lại panel — "✓ Đã lưu · {quyết định}" + kết quả · hạn kế. N259 ② (16/12, thay lời 13/11): lần ghi MỚI có Hoàn tác (`/followups/:id/hoan-tac`,
         máy chủ kiểm quyền + chặn như Sửa; Case, PA mới lưu cùng lần này đảo theo). Kết quả đổi thành nháp — không mất chữ. */
      const lanCuoiGhi = (ct?.followups ?? []).filter((f: any) => f.interventionId === pa.id).reduce((m: any, f: any) => (!m || f.id > m.id ? f : m), null);
      /* Đợt 39b (K5): lần SỬA có đường hoàn tác riêng; `/followups/:id/hoan-tac` xoá hẳn lần ghi. */
      const fMoi = sua ? null : lanCuoiGhi;
      const hanKe = (ct?.interventions ?? []).find((x: any) => x.id === pa.id)?.actionDue ?? null;
      (diTiep && tiep ? tiep.lam : onSaved)({
        chu: sua ? t('Đã sửa kết quả') : guiHeadDuyet(huongGui) || (luaChon === 'ket_thuc_case' && !daHt) ? t('Đã lưu, đã gửi Head duyệt') : daHt ? (coCuoi ? DA_LUU.ket_thuc_case! : t('Đã lưu kết quả · đã chốt Case')) : pa.gvCuCuoi ? DA_LUU.ket_thuc_pa!
          : (luaChon && DA_LUU[luaChon]) || t('Đã lưu kết quả cuối — PA theo quy chế kết thúc'),
        phu: [dich(outcomeLabelFor(outcome)), hanKe && !lanCuoi ? t('hạn kế {ngay}', { ngay: ngan(hanKe) }) : null].filter(Boolean).join(' · '),
        hoanTac: fMoi ? async () => { await api.post(`/followups/${fMoi.id}/hoan-tac`, {}); lamMoi(true); }
          : sua ? async () => { await api.post(`/interventions/${pa.id}/hoan-tac-sua`, {}); lamMoi(true); } : undefined,
      });
    } catch (e: any) {
      /* Chân v3: lỗi một dòng + Thử lại; chữ đã gõ giữ nguyên. N03: phiên khác vừa lưu nháp khác → cho xem bản đó trước khi chốt (chưa ghi gì).
         Kỳ đã chốt (gửi lại, tab cũ): chỉ báo, không Thử lại. */
      const xd = xungDotCua(e), khac = xungDotCase(e);
      if (xd) setXungDot({ ...xd, tu: 'chot' }); else if (khac) setCaseKhac(khac); else setLoiLuu({ chu: e?.message ?? t('Không lưu được'), thuLai: !daChotCua(e) });
    } finally { xongGui(); }
  };

  /* K3-17 → OV-12a: kỳ đang ghi ("Kết quả PA · W3–W4 SEP"); trễ nhiều kỳ thì khoảng + "(ghi bù n kỳ)". Tên việc ở đầu panel: "Kết quả PA · W3–W4 SEP". */
  const tuanGhi = nhanTuanGhiKetQua(pa.actionDue ?? null, homNay, pa.ky).tieuDe;
  /* TU2-4 → N151 (chủ SP 07/12): PA chưa tới kỳ ghi kết quả (mở từ khối "PA đang chạy" / Nháp kỳ này) — chỉ Lưu nháp; Lưu kết quả mờ + "mở từ {ngày}"
     (máy chủ 409). HV vắng không bù / Head kết thúc sớm không theo kỳ. */
  const sapToiHan = !sua && !!pa.actionDue && !toiKyGhi(pa.actionDue, homNay, pa.ky);
  /* Miễn như máy chủ: GV cũ ghi lần cuối (N71) · HV vắng không bù · Head kết thúc Bổ trợ miễn phí (`updateResult` ketThucSom). */
  const chanKy = sapToiHan && !pa.gvCuCuoi && !ketThucVang && !(vuotLuat && pa.kind === 'bo_tro_mien_phi' && !pa.batBuoc && luaChon === 'ket_thuc_pa') ? ngan(moGhiKqTu(pa.actionDue!, pa.ky)) : null;
  const tenLoai = dich(INTERVENTION_KIND_LABEL[pa.kind as keyof typeof INTERVENTION_KIND_LABEL] ?? pa.kind);
  /* PR-PA (§7): PA có Số buổi → "Học Tutor · 10 buổi"; còn lại giữ nội dung PA. */
  const tenPa = coDem ? t('{tenLoai} · {soBuoi} buổi', { tenLoai, soBuoi: pa.soBuoi }) : tenKhac(pa) ?? (dichDu(pa.description) || tenLoai);

  /* Khối đếm (mockup §7): hai ô cùng hàng khi PA có Số buổi; PA không Số buổi chỉ có Người dạy (không bắt buộc). */
  const oBuoi = coO && (
    <Truong nhan={t('Số buổi kỳ này')} loi={loiCua('so-buoi-tuan')}>
      <input className="field w-24 tabular-nums" inputMode="numeric" maxLength={2} {...o('so-buoi-tuan')} value={tuan} onChange={(e) => setTuan(e.target.value)} />
    </Truong>
  );
  /* TU2 (mockup Ⓣ1 A1–A8): PA Tutor — "Số buổi" (N339: không bắt buộc) = hai ô [a] / [b] một hàng, nhãn nhỏ "đã học" / "dự kiến" dưới ô (XM-10); lỗi tổng dòng nói ở đây. */
  const loiAb = loiCua('so-buoi-tuan') ?? loiCua('so-buoi-du-kien') ?? loiCua('buoi-tong');
  const oSo = (khoa: string, v: string, dat: (x: string) => void, nhan: string, aria: string, loiThem = false) => (
    <label className="flex flex-col items-center gap-1">
      <input className={`field h-10 w-[84px] text-center text-[14px] font-semibold tabular-nums max-sm:w-[72px] ${loiThem || loiCua(khoa) ? '!border-late ring-1 ring-late/40' : ''}`}
        inputMode="numeric" autoComplete="off" maxLength={2} {...o(khoa)} aria-label={aria} value={v} readOnly={busy}
        onChange={(e) => dat(e.target.value.replace(/\D/g, ''))} />
      <span className="text-xs text-slate-400">{nhan}</span>
    </label>
  );
  const oAb = coBuoi && (
    <div role="group" aria-labelledby={`sb-${pa.id}`} className="flex flex-col gap-1.5">
      <span id={`sb-${pa.id}`} className={`block ${LOP_NHAN}`}>{t('Số buổi')}</span>
      <div className="flex flex-wrap items-start gap-x-2 gap-y-2">
        {oSo('so-buoi-tuan', tuan, setTuan, t('đã học'), t('Số buổi đã học'), !!loiCua('buoi-tong'))}
        <span aria-hidden className="mt-2 text-[16px] font-medium text-slate-500">/</span>
        {oSo('so-buoi-du-kien', duKien, setDuKien, t('dự kiến'), t('Số buổi dự kiến'))}
        {dem && <span className="ml-3 mt-2.5 whitespace-nowrap text-[13px] text-slate-300">{t('Đã học')} <b className="font-semibold text-slate-100 tabular-nums">{dem.da} / {dem.tong}</b>
          {dem.tt === 'vuot' && <span className="font-semibold text-late"> {t('· vượt {vuot} buổi', { vuot: dem.vuot })}</span>}</span>}
      </div>
      {loiAb && <span role="alert" className="block text-xs text-late">{loiAb}</span>}
    </div>
  );
  const dongTutor = coDong && (
    <div className="flex flex-col gap-2.5">
      <div {...o('buoi-tong')} tabIndex={-1} className="flex flex-col gap-2.5 outline-none">
        {buoi.map((x, i) => (
          <DongTutorO key={i} i={i} b={x} dat={(p) => datBuoi(i, p)} paId={pa.id} lf={lf} loi={loi} nhieu={nhieuDong} coSo={soA != null}
            onBo={nhieuDong && i > 0 ? () => boDong(i) : undefined} loiTong={!!loiCua('buoi-tong')} />
        ))}
        {moiDungBuoi && <p className="text-sm text-faint">{t('Chữ bạn gõ dở')} · <button type="button" className="link-nho min-h-[44px] sm:min-h-0" disabled={busy}
          onClick={() => { setBuoi(choBuoi!); boChoBuoi(); }}>{t('Dùng')}</button></p>}
      </div>
      <span><button type="button" className="btn btn-sm min-h-[44px] font-semibold sm:min-h-[32px]" onClick={themDong} disabled={busy || buoi.length >= 60}>{t('+ Tutor khác')}</button></span>
    </div>
  );
  /* PR-CT2: không bắt buộc ở mọi trường hợp (cùng `loiKetQuaTuan` và máy chủ). OV-12e: bỏ chữ "tuần" (kết quả ghi theo kỳ hai tuần). */
  const oNguoi = coNguoiDay(pa.kind) && (
    <Truong nhan={dich(nhanNguoiDay(pa.kind))} as="div" loi={loiCua('nguoi-day')}>
      {/* TU1: PA Tutor không còn ô này (`coNguoiDay`) — ai dạy ghi ở ô Tutor của dòng. */}
      <ChonNguoi nhom="nhan_vien" value={nguoiDay} choTrong={t('Để trống')} placeholder={t('Chưa chọn · gõ tên để tìm')}
        onChange={(v) => setNguoiDay(v)}
        ariaLabel={dich(nhanNguoiDay(pa.kind))} id={lf.oId('nguoi-day')} onBlur={lf.roi('nguoi-day')} invalid={!!loiCua('nguoi-day')} />
    </Truong>
  );

  /* Phương án mới (Thay PA · đề xuất · Tiếp tục theo dõi): chưa chọn loại thì chưa có ô Nội dung. */
  const formPaMoi = <FormPa phang chonLoai dsLoai={dsLoai} nhanLoai={t('Phương án mới')} tienTo="moi-" v={paThay} dat={datPaThay} lf={lf} loi={loi} goc={luaChon === 'theo_doi' && paThay.kind === pa.kind ? dau.goc : dau.thay} />;
  const oLyDo = (
    <Truong nhan={luaChon === 'xin_ho_tro' ? t('Cần Head giúp gì') : t('Lý do')} batBuoc loi={loiCua('ly-do')}>
      <textarea className="field w-full" {...o('ly-do')} rows={2} maxLength={1000} value={reason} readOnly={busy} onChange={(e) => setReason(e.target.value)} />
    </Truong>
  );
  /* Lựa chọn bị chặn (sửa lần ghi đã khoá, "Chưa đủ dữ liệu" thì chưa Xin hỗ trợ) — bấm thì nói lý do ngay dưới, không chọn. */
  const chanCua = (x: LuaChonKq) => (khoaLuaChon && luaChon !== x ? sua!.chan : x === 'xin_ho_tro' && outcome && !vuotLuat ? decisionBlockedReason(outcome, 'ask_manager') : null);
  const chonQd = (x: LuaChonKq) => {
    if (x === 'dieu_chinh' && moDieuChinh) return;
    const ly = chanCua(x);
    setChanQd(ly);
    if (!ly) setChon(x);
  };
  /* "Hướng cải thiện W1–W4 JAN": kỳ mà nội dung mới sẽ chạy = kỳ của hạn kế sau lần ghi này. */
  const hanSau = pa.actionDue && (pa.ky ? hanKe(pa.ky.batDau, pa.actionDue, on || homNay, pa.soBuoi ?? null, pa.ky.moc ?? null, pa.ky.ky4Tu ?? null) : null);
  const kyToi = hanSau && !sua ? kyGhiKetQua(hanSau, homNay, { ...pa.ky!, dauKy: on || homNay, hanTruoc: pa.actionDue }) : undefined;

  /*
   * NHAP-KQ-PA: lưu tạm — không kiểm đủ ô, không chốt; việc / hạn không đổi. Lỗi: chữ giữ nguyên, chân báo + Thử lại.
   * AUDIT-1454: gửi bản chụp + bản gốc + kỳ. Xong: bỏ nháp trình duyệt CHỈ khi ô vẫn đúng chữ đã gửi (N02); xung đột → giữ chữ, cho xem bản mới (N01).
   */
  const [vuaNhap, setVuaNhap] = useState(false);
  const luuNhap = async (coSo = banNhap?.luc ?? null): Promise<boolean> => {
    if (!batDauGui('nhap')) return false;
    setLoiNhap(null); setXungDot(null);
    const chup = { outcome, note: coBuoi ? '' : progress, ...tutorNhap(), bai: baiGui, noiDung: huongNhap, quyetDinh: qdNhap };
    try {
      const r = await api.put<{ nhap: NhapMayChu | null }>(`/interventions/${pa.id}/nhap`, { ...chup, ky, coSo });
      setBanNhap(r.nhap); setVuaNhap(true);   // trùng chữ đang có → effect trên bỏ nháp trình duyệt
      /* TU2-4: PA chưa tới hạn không có dòng việc — báo tại chỗ cho khối "PA đang chạy", không tải lại `/my-work` (dòng đọc GV sát trần). */
      baoNhapPa(pa.id, r.nhap);
      if (!sapToiHan) invalidate('/my-work');
      /* S5 (chỗ 5): Case đang mở (`ThanCase`) nhận nháp qua `baoNhapPa` — đặt vào PA tại chỗ + quên bản vừa xem, không tải lại `/cases`. */
      return true;
    } catch (e: any) {
      const xd = xungDotCua(e);
      if (xd) setXungDot({ ...xd, tu: 'nhap' }); else setLoiNhap({ chu: e?.message ?? t('Không lưu được'), thuLai: !daChotCua(e) });
      return false;
    } finally { xongGui(); }
  };
  /* Xung đột: "Dùng bản mới" thay chữ đang gõ bằng bản máy chủ; "Lưu bản của tôi" gửi lại với bản gốc = bản mới (đè có chủ ý). Không tự gộp. */
  const dungBanMoi = () => {
    if (!xungDot?.moi) return;
    const m = xungDot.moi;
    setOutcome(m.outcome); setProgress(m.note); setBai(m.bai ?? []); setHuong(m.noiDung ?? noiDungPa); setBanNhap(m); setXungDot(null);
    const q = m.quyetDinh, k = q?.khac;
    setTuNhap(true); setChon(q?.chon ?? ''); setReason(q?.lyDo ?? ''); setMuc(q?.muc ?? ''); setMoTaGo(q?.moTa ? { chu: q.moTa, luc: q.lucCase ?? caseCuoi?.luc ?? null } : null); setPaThay(q?.paMoi ?? dau.thay);
    setOn(k?.ngay?.trim() ?? homNay); setNguoiDay(k?.nguoiDay !== undefined ? k.nguoiDay : dau.nguoiDay); setMtDung(k?.mtDung?.trim() ?? dau.mtDung); setMtTong(k?.mtTong?.trim() ?? dau.mtTong); setMtNgay(k?.mtNgay?.trim() ?? dau.mtNgay);
    setKhongLamMt(k?.khongLam === '1'); setLyDoKhongLam(k?.lyDoKhongLam?.trim() ?? null); if (!coBuoi) setTuan(k?.tuan?.trim() ?? dau.tuan);
    if (coBuoi) {
      setTuan(m.soBuoi != null ? String(m.soBuoi) : ''); setDuKien(m.buoiDuKien != null ? String(m.buoiDuKien) : '');
      setBuoi(m.buoi?.length ? m.buoi : [{ tutor: '', nhanXet: '' }]);
    }
  };
  const giuBanToi = () => {
    if (!xungDot) return;
    const goc = xungDot.moi?.luc ?? null;
    setBanNhap(xungDot.moi);
    if (xungDot.tu === 'nhap') void luuNhap(goc); else void luu(bam === 'tiep', goc);
  };
  const nutNhap = !sua && (
    /* GD-3 (mockup v21 K4c): "Lưu nháp" là nút phụ đứng trước nút chính. */
    <button type="button" className="btn min-h-[40px] px-4" onClick={() => void luuNhap()} disabled={!!gui}>{gui === 'nhap' ? t('Đang lưu nháp…') : t('Lưu nháp')}</button>
  );
  /* N269 ④ (chủ SP 18/12): phiên khác đã lưu kỳ này (409 `daChot`) — câu ngắn + "Tải lại" ngay cạnh nút Lưu (chân không còn "chưa chốt"); chữ đang gõ giữ đến khi bấm. */
  const chotKhac = (!!loiLuu && !loiLuu.thuLai) || (!!loiNhap && !loiNhap.thuLai);
  const taiLaiChot = () => { setLoiLuu(null); setLoiNhap(null); invalidate('/cases'); invalidate('/followups'); invalidate('/my-work'); lamMoiHoSoEm(em?.id ?? studentId); if (!sua && progress.trim()) traLaiO(`ket-qua-nx:${pa.id}:k${ky}`, progress); if (!sua && baiGui.length) traLaiO(`${khoaBai}${ky}`, bai); if (!sua && coBuoi && buoi.some((x) => x.nhanXet.trim())) traLaiO(`${khoaBuoi}${ky}`, buoi); onTaiLai?.(); };   // giữ chữ cả khi Case không trong panel Công việc (không nháp phiên)
  const baoChot = chotKhac && (
    <span className="flex flex-wrap items-center gap-2"><span role="alert" className="text-[13px] font-semibold text-bad">{t('Kỳ này đã có người lưu')}</span>
      <button type="button" className="btn btn-sm min-h-[40px]" onClick={taiLaiChot}>{t('Tải lại')}</button></span>
  );
  const nhanNut = busy ? t('Đang lưu…') : sua && luaChon === luaChonDaGhi(sua.giaTri) ? t('Lưu') : nutLuuKetQua(huongGui);
  /* RC10 (PR-36): form trong thẻ PA của panel Case — Lưu nháp / Lưu ở chân panel ngoài (thấy ngay khi mở); không có chân ngoài → hàng nút dính đáy vùng cuộn. */
  const kheNut = useKheChan(useContext(KhungTrongThe));
  /* Khung v75: một dòng ngay cạnh nút lưu, "Còn thiếu: Nhận xét, Quyết định"; vừa lưu nháp thì "✓ Đã lưu nháp" tới khi gõ tiếp. Dài quá thì cắt, rê chuột thấy đủ. */
  const chuThieu = thieu.length > 0 && !chanKy ? t('Còn thiếu: {ds}', { ds: [...new Set(thieu)].map((x) => dich(x)).join(', ') }) : null;
  const daNhap = trungNhap && vuaNhap;
  /* Nút ở chân panel, dòng lỗi đủ chữ ở trong thẻ có thể ngoài tầm nhìn: chân nhắc lại một dòng. */
  const loiChan = !kheNut || gui || chotKhac ? null : xungDot ? t('Chưa lưu · có bản nháp mới hơn') : caseKhac ? t('Có người vừa sửa Case') : loiLuu?.chu ?? loiNhap?.chu ?? null;
  const dongChan = loiChan ? `⚠ ${loiChan}` : gui || xungDot || caseKhac || chotKhac ? null : daNhap ? `✓ ${t('Đã lưu nháp')}` : chuThieu;
  const conThieu = dongChan && <span role="status" data-con-thieu title={dongChan} className={`min-w-0 flex-1 truncate text-right text-[13px] max-sm:mb-2 max-sm:block max-sm:whitespace-normal ${loiChan ? 'font-semibold text-bad' : daNhap ? 'font-semibold text-ok' : 'text-slate-400'}`}>{dongChan}</span>;
  const nut = chanKy
    ? <span className="flex flex-wrap items-center gap-2"><span className="text-[13px] text-faint">{t('mở từ {ngay}', { ngay: chanKy })}</span>
      <button type="button" className="btn btn-primary min-h-[40px] px-4 font-bold" disabled>{nhanNut}</button></span>
    : tiep && !sua
    ? <NutVaTiep chu={nhanNut} chuTiep={chuTiep ?? t('Lưu · việc tiếp ›')} busy={busy} tat={!!gui} tiep={tiep} bam={bam} luu={(x) => void luu(x)} coDong={false} />
    : <button type="button" className="btn btn-primary min-h-[40px] px-4 font-bold" disabled={!!gui} onClick={() => void luu()}>{nhanNut}</button>;
  /* F06 (audit 13/11): Sửa lần ghi cũ — form điền sẵn nên "đang sửa" = khác giá trị LÚC MỞ (chụp lần vẽ đầu, mọi ô gửi đi), không phải "có chữ". */
  const chupSua = JSON.stringify([outcome, progress.trim(), baiGui, luaChon, reason.trim(), on, buoi, huong, muc, moTa, paThay, tuan, duKien, mtDung, mtTong, mtNgay, nguoiDay]);
  const [gocSua] = useState(chupSua);
  /* Tên tutor điền sẵn (kỳ trước) và b điền sẵn chưa phải "đang sửa". */
  const coTutorGo = coBuoi && !!(tuan.trim() || buoi.length > 1 || (duKien.trim() && duKien !== String(pa.buoiKy ?? ''))
    || buoi.some((x) => x.nhanXet.trim() || x.nhanXetTutor?.trim() || x.danhGia != null || TIEU_CHI_TUTOR.some(({ k }) => x[k] != null)));
  const daSua = sua ? chupSua !== gocSua : !trungNhap && !!(outcome || (!coBuoi && progress.trim()) || baiGui.length || huongNhap || coTutorGo || qdNhap);
  /* Form nằm trong panel việc / Ngăn Case: ✕ · Đóng · "‹ Công việc" là của panel ngoài — báo lên để panel hỏi trước khi bỏ chữ / Quyết định / Lý do (chỉ ở state). */
  useBaoDangSua(daSua);
  useBaoNhapGiu(!!banNhap);
  const nhapDo = useContext(NhapDoCuaCase);
  useEffect(() => {
    if (!nhapDo || sua) return undefined;
    nhapDo.set(pa.id, async () => !daSua || luuNhap());
    return () => { nhapDo.delete(pa.id); };
  });
  /* AUDIT-1611 A1-13: mở từ nút "Ghi Mini Test" → tên form cùng động từ của nút. */
  const tieuDe = sua ? (lanCuoi ? t('Sửa kết quả cuối') : t('Sửa kết quả')) : lanCuoi ? t('Kết quả cuối') : lienTuan(tuanGhi);
  /* Khung v75: đầu form là kỳ (hoặc "Kết quả cuối") và điểm trên một dòng; tên thẻ đã nói PA. */
  const dauForm = sua ? [tieuDe, kyDaGhi && lienTuan(kyDaGhi)].filter(Boolean).join(' · ') : lanCuoi ? tieuDe : lienTuan(tuanGhi.slice(t('Kết quả PA').length).replace(/^ · /, '') || tuanGhi);

  /* N126 ㉔: câu quy chế / hậu quả vào ⓘ — c2d-xm: cạnh nhãn nó giải thích, không đứng trơ đầu hàng nút (375: một mình một dòng). Sửa: không có câu.
     'mt' ô Mini Test (mockup v33 c2d) · 'qd' nhãn Quyết định · 'ngay' cuối dòng "Ghi ngày · Đổi" (lần cuối không Quyết định) · 'hang' đầu hàng nút (lần cuối Bổ trợ miễn phí không ô Mini Test — hiếm). */
  const viTriI: 'mt' | 'qd' | 'ngay' | 'hang' | null = sua ? null : coMiniTest && !khongLamMt && !pa.gvCuCuoi ? 'mt' : luaChon !== null ? 'qd' : !coMiniTest ? 'ngay' : 'hang';
  const qdQuyChe: PlanDecision | '' = luaChon === 'thay' ? 'replace' : luaChon === 'xin_ho_tro' ? 'ask_manager' : luaChon === 'ket_thuc_pa' ? (vuotLuat ? 'end' : 'xin_ket_thuc') : luaChon === 'tiep_tuc' ? 'keep' : '';
  const nutQc = !sua && <DongQuyChe kieu="i" nhanQuyChe={!pa.gvCuCuoi} qc={quyCheGhiKetQua({ han: pa.actionDue ? ngan(pa.actionDue) : null, soTuan, decision: qdQuyChe, deXuat: luaChon === 'de_xuat',
    lanCuoi, batBuoc: !!pa.batBuoc, ketThucSom, sapToi: chanKy ?? undefined, miniTest: coMiniTest || giuMiniTest,
    gvCu: !pa.gvCuCuoi ? undefined : pa.gvCuDongCase && outcome !== 'insufficient' ? 'case' : 'pa' })} />;
  const khoiQd = luaChon !== null && (
    <div className="flex flex-col gap-3">
      <div {...o('quyet-dinh')} tabIndex={-1} className="flex flex-col gap-2 outline-none">
        <span className={`flex items-center gap-1 ${LOP_NHAN}`}><span>{t('Quyết định')}<span aria-hidden className="text-bad"> *</span></span>{viTriI === 'qd' && nutQc}</span>
        <BoLocDoan ariaLabel={t('Quyết định')} value={(moDieuChinh ? 'dieu_chinh' : luaChon) as LuaChonKq} onChange={chonQd}
          muc={coCuoi ? [{ key: 'ket_thuc_case', nhan: t('Chốt Case') }, { key: 'theo_doi', nhan: t('Tiếp tục theo dõi') }]
            : [{ key: 'tiep_tuc', nhan: dich(PLAN_DECISION_NGAN.keep) }, { key: 'dieu_chinh', nhan: dich(PLAN_DECISION_NGAN.adjust) }]} />
        {loiCua('quyet-dinh') && <span className="block text-xs text-late">{loiCua('quyet-dinh')}</span>}
      </div>
      {moDieuChinh && (
        <div {...o('cach')} tabIndex={-1} className="hop-chon outline-none" role="group" aria-label={t('Cách điều chỉnh')}>
          {dsCach.map((x) => <button key={x.k} type="button" className="hop-chon-o" aria-pressed={luaChon === x.k} disabled={!!chanCua(x.k)} title={chanCua(x.k) ?? undefined} onClick={() => chonQd(x.k)}>{x.nhan}</button>)}
        </div>
      )}
      {loiCua('cach') && <span className="block text-xs text-late">{loiCua('cach')}</span>}
      {chanQd && <p className="m-0 text-xs text-late" role="alert">{chanQd}</p>}
      {luaChon === 'tiep_tuc' && !khoaLuaChon && (
        <Truong nhan={t('Hướng cải thiện')} phuNhan={kyToi && lienTuan(kyToi)} batBuoc as="div" loi={loiCua('huong')} dem={{ co: chuThat(huong, MAU_NOI_DUNG_PA).length, can: CHU_TOI_THIEU_CASE }}>
          <OMau mau={MAU_NOI_DUNG_PA} soan={t('Hướng cải thiện')} {...o('huong')} value={huong} readOnly={busy} onChange={setHuong} />
        </Truong>
      )}
      {luaChon === 'ket_thuc_case' && outcome === 'insufficient' && (
        <Truong nhan={t('Kết quả của Case')} batBuoc as="div" loi={loiCua('muc-case')}>
          <div {...o('muc-case')} tabIndex={-1} className="hop-chon outline-none" role="group" aria-label={t('Kết quả của Case')}>
            {CASE_OUTCOMES.map((x) => <button key={x} type="button" className="hop-chon-o" aria-pressed={muc === x} onClick={() => setMuc(x)}>{dich(CASE_OUTCOME_LABEL[x])}</button>)}
          </div>
        </Truong>
      )}
      {luaChon === 'theo_doi' && (
        <Truong nhan={t('Mô tả Case')} batBuoc as="div" loi={loiCua('mo-ta')} dem={{ co: chuThat(moTa, MAU_MO_TA_CASE).length, can: CHU_TOI_THIEU_CASE }}>
          <OMau mau={MAU_MO_TA_CASE} soan={t('Mô tả Case')} {...o('mo-ta')} value={moTa} readOnly={busy} onChange={setMoTa} />
        </Truong>
      )}
      {luaChon === 'theo_doi' && caseKhac && <div ref={hopCase} tabIndex={-1} className="rounded-lg border px-3 py-2.5 outline-none" style={{ borderColor: 'rgb(var(--bad-rgb))' }}><XungDotCase ban={caseKhac} onDe={() => { setMoTaGo({ chu: moTa, luc: caseKhac.luc }); void luu(bam === 'tiep', undefined, caseKhac.luc); }}
        onLay={() => { setMoTaGo({ chu: caseKhac.moTa ?? '', luc: caseKhac.luc }); setCaseKhac(null); }} /></div>}
      {/* Sửa lần Thay PA đã khoá: PA mới chỉ đọc ở thẻ của nó. */}
      {(luaChon === 'thay' || luaChon === 'de_xuat' || luaChon === 'theo_doi') && !khoaLuaChon && formPaMoi}
      {(luaChon === 'thay' || luaChon === 'de_xuat' || luaChon === 'xin_ho_tro' || luaChon === 'ket_thuc_pa') && oLyDo}
    </div>
  );

  return (
    <KhungPanel hd="ket-qua-pa" tieuDe={tieuDe} hocVien={hocVien} lop={lop} quayLai={quayLai} onDong={onClose} nhapGiu={!!banNhap}
      dau={dauViec({ han: null, em: em ?? null, lop, ngCanh: ngCanh ?? tenPa })}
      chan={{
        /* U01 — một bộ chữ: ● Chưa lưu → ⟳ Đang lưu nháp… → ✓ Đã lưu nháp · chưa chốt → (Lưu) ✓ Đã lưu kết quả · Sửa (dải sau lưu). */
        v3: true, chinh: <>{conThieu}{baoChot}{nutNhap}{nut}</>, daSua,
        dongTren: gui ? <TrangThaiLuu tt="dang" chuDang={gui === 'nhap' ? t('Đang lưu nháp…') : undefined} />
          : xungDot ? <span role="alert" className="font-semibold text-bad">⚠ {t('Chưa lưu · có bản nháp mới hơn')}</span>
          : caseKhac ? <span role="alert" className="font-semibold text-bad">⚠ {t('Có người vừa sửa Case')}</span>
          : chotKhac ? undefined
          : loiLuu ? <TrangThaiLuu tt="loi" loi={loiLuu.chu} onThuLai={loiLuu.thuLai ? () => void luu(bam === 'tiep') : undefined} />
          : loiNhap ? <TrangThaiLuu tt="loi" loi={loiNhap.chu} onThuLai={loiNhap.thuLai ? () => void luuNhap() : undefined} />
          : daSua && !kheNut ? <TrangThaiLuu tt="nhap" /> : undefined,   // chân panel đã nói "chưa chốt"
      }}>
      <NhanTruongDam.Provider value>
      <div className="mt-4 flex flex-col gap-4 border-t pt-4" style={{ borderColor: 'var(--line)' }}>
        <div className="ky-dau m-0">
          <b className="text-[16px] font-bold text-slate-100">{dauForm}</b>{diem && <span>{diem}</span>}
          {!sua && pa.miniTestHan && <span className="ml-auto text-[13px]"><ChipHan loai="mini-test" han={pa.miniTestHan} /></span>}
        </div>
        {sua?.chan && (
          <p className="m-0 flex items-start gap-1.5 text-[13px] text-slate-300">
            <span className="mt-0.5 text-slate-400"><KhoaNho /></span><span>{sua.chan}</span>
          </p>
        )}
        {/* TU2-3 (mockup Ⓣ1 A2, R1.9): dải "Nháp · {ai} · {lúc}" đầu form — nền vàng như "✓ Đã lưu nháp" (XM-6). */}
        {banNhap && !xungDot && (
          <p className="m-0 flex min-h-[40px] flex-wrap items-center gap-x-2.5 rounded-lg border px-3 py-1.5 text-[13px] text-slate-300"
            style={{ borderColor: 'rgb(var(--soon-line-rgb))', background: 'rgb(var(--soon-bg-rgb))' }}>
            <b className="font-bold text-soon">{t('Nháp')}</b><span className="tabular-nums">{banNhap.boi} · {lucNhap(banNhap.luc)}</span>
          </p>
        )}
        <CanLam>
          {xungDot && (
            /* N01 / N03: phiên khác vừa lưu nháp khác (hoặc xoá) — chữ của mình ở nguyên các ô dưới; xem bản mới rồi chọn, không tự gộp. */
            <div ref={hopNhap} tabIndex={-1} role="alert" className="flex flex-col gap-1.5 rounded-lg border px-3 py-2.5 text-[13px] outline-none" style={{ borderColor: 'var(--line-strong)' }}>
              <b className="font-semibold text-slate-100">
                {xungDot.moi ? t('Bản nháp mới hơn · {luc} · {ten}', { luc: lucNhap(xungDot.moi.luc), ten: xungDot.moi.boi }) : t('Nháp vừa bị xoá ở phiên khác')}
              </b>
              {xungDot.moi && (
                <p className="m-0 whitespace-pre-wrap break-words text-slate-300">
                  {xungDot.moi.outcome && <b className="font-semibold">{dich(outcomeLabelFor(xungDot.moi.outcome))}{xungDot.moi.note ? ' — ' : ''}</b>}<ChuNhe chu={xungDot.moi.note} />
                </p>
              )}
              {xungDot.moi?.quyetDinh?.chon && <p className="m-0 text-slate-300"><b className="font-semibold">{t('Quyết định')}: {TEN_QD[xungDot.moi.quyetDinh.chon]}</b>{xungDot.moi.quyetDinh.lyDo ? ` — ${xungDot.moi.quyetDinh.lyDo}` : ''}</p>}
              <span className="text-xs text-slate-400">{t('Bản của bạn chưa lưu, vẫn ở các ô dưới.')}</span>
              <div className="flex flex-wrap items-center gap-x-4">
                {xungDot.moi && <NutChu onClick={dungBanMoi} disabled={!!gui}>{t('Dùng bản mới')}</NutChu>}
                <NutChu onClick={giuBanToi} disabled={!!gui}>{xungDot.tu === 'chot' ? t('Vẫn lưu bản của tôi') : t('Lưu bản của tôi')}</NutChu>
              </div>
            </div>
          )}
          {/* Rà #2542 (bỏ chú thích): "Kỳ này chạm mốc quy chế — lưu là PA kết thúc" → ⓘ quy chế ở hàng nút (`quyCheGhiKetQua` lần cuối) + tiêu đề "Kết quả cuối". */}
          <div>
            <span id={`tt-${pa.id}`} className={`mb-2 block ${LOP_NHAN}`}>{t('Tiến triển')}<span aria-hidden className="text-bad"> *</span></span>
            {/* 5 mức một hàng chip (xuống dòng khi hẹp); "Chưa đủ dữ liệu" là mức thứ năm. */}
            {/* CV-3 (mockup v30 d5): MỘT hộp chọn 5 mức, mức chọn = viền nhấn + nền nhạt (không chỉ màu — `aria-pressed`, chữ đậm). */}
            <div {...o('ket-qua')} tabIndex={-1} className="hop-chon outline-none" role="group" aria-labelledby={`tt-${pa.id}`}>
              {FOLLOWUP_OUTCOMES.map((x) => (
                <button key={x} type="button" aria-pressed={outcome === x} disabled={khoaLuaChon && outcome !== x} onClick={() => pickOutcome(x)}
                  className="hop-chon-o">{dich(outcomeLabelFor(x))}
                </button>
              ))}
            </div>
            {loiCua('ket-qua') && <span className="mt-1 block text-xs text-late">{loiCua('ket-qua')}</span>}
          </div>
          {coBuoi && <>{oAb}{dongTutor}</>}
          {!nhanXetTheoBuoi && (
            <Truong nhan={t('Nhận xét')} batBuoc={!ketThucVang} as="div" loi={loiCua('tien-trien')} dem={{ co: chuThat(progress, MAU_KET_QUA_PA).length, can: ketThucVang ? 0 : CHU_TOI_THIEU_CASE }}>
              <OMau mau={MAU_KET_QUA_PA} soan={t('Nhận xét')} layLai {...o('tien-trien')} value={progress} readOnly={busy} onChange={setProgress} />
              {moiDung && <p className="text-sm text-faint">{t('Chữ bạn gõ dở')} · <button type="button" className="link-nho min-h-[44px] sm:min-h-0" disabled={busy}
                onClick={() => { setProgress(choDung!); boCho(); }}>{t('Dùng')}</button></p>}
            </Truong>
          )}
          {caseIdBai != null && (
            <Truong nhan={t('Bài đã làm')} as="div">
              <NhapBai ds={bai} dat={setBai} caseId={caseIdBai} khoa={busy} />
              {moiDungBai && <p className="text-sm text-faint">{t('Chữ bạn gõ dở')} · <button type="button" className="link-nho min-h-[44px] sm:min-h-0" disabled={busy}
                onClick={() => { setBai(choBai!); boChoBai(); }}>{t('Dùng')}</button></p>}
            </Truong>
          )}
          {!coBuoi && (coO || coNguoiDay(pa.kind)) && (
            <div className="flex flex-col gap-2.5">
              {/* Góp ý GV 03/12 c2d (v33): lần cuối Bổ trợ miễn phí — Người dạy (đã có từ PA) gập vào "Thêm chi tiết" dưới ô tick. */}
              {coMiniTest ? oBuoi : coO && coNguoiDay(pa.kind) ? <Hang2>{oBuoi}{oNguoi}</Hang2> : <>{oBuoi}{oNguoi}</>}
              {dem && (
                <div className="flex flex-wrap items-center gap-2.5 text-[13px] text-slate-300">
                  <VachBuoi da={dem.da} tong={dem.tong} tt={dem.tt} />
                  {/* Đuôi "· còn n" đi cùng "sau khi lưu x/y" (không rớt dòng một mình ở 375). */}
                  <span>{t('Đã dạy')}{' '}<b className="font-semibold text-slate-100 tabular-nums">{dem.truoc}/{dem.tong}</b> → <span className="whitespace-nowrap">{t('sau khi lưu')}{' '}<b className="font-semibold text-slate-100 tabular-nums">{dem.da}/{dem.tong}</b>{' '}
                    {dem.tt === 'du' ? <span className="font-semibold text-ok">{t('· đủ buổi')}</span>
                      : dem.tt === 'vuot' ? <span className="font-semibold text-late">{t('· vượt {vuot} buổi', { vuot: dem.vuot })}</span>
                      : <span>{t('· còn')}{' '}<b className="font-semibold text-slate-100 tabular-nums">{dem.con}</b></span>}</span></span>
                </div>
              )}
            </div>
          )}
          {coVang && !ketThucVang && onXepBu && (
            /* N131 ②: HV vắng buổi PA — bù tuần sau (PA chạy tiếp, kỳ dời 1 tuần). N273 c18: kết thúc sớm ở thẻ PA ("Kết thúc sớm…"), không ở đây. */
            <p className="m-0 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-slate-400">
              <span>{t('HV vắng buổi?')}</span>
              <NutChu onClick={() => void xepBu()} disabled={!!gui}>{t('Xếp bù tuần sau')}</NutChu>
            </p>
          )}
          {ketThucVang && (
            <Truong nhan={t('Lý do kết thúc')} batBuoc loi={loiCua('ly-do-kt')}>
              <input className="field w-full" {...o('ly-do-kt')} value={reason} maxLength={500} onChange={(e) => setReason(e.target.value)} placeholder={t('Ví dụ: HV vắng, không xếp bù được')} />
            </Truong>
          )}
          {coMiniTest && ketThucVang && (
            <p className="m-0 flex min-h-[44px] flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-200 sm:min-h-0">
              <label className="flex items-center gap-2">
                <input type="checkbox" className="h-4 w-4" checked={khongLamMt} onChange={(e) => setKhongLamMt(e.target.checked)} />{t('Không làm Mini Test')}
              </label>
              {khongLamMt && lyDoKhongLam === null && (
                <span className="inline-flex items-center gap-2 whitespace-nowrap text-[13px] text-slate-400">
                  <span aria-hidden className="hidden sm:inline">·</span>{t('cùng lý do kết thúc')}
                  <NutChu onClick={() => setLyDoKhongLam(reason)}>{t('Lý do khác')}</NutChu>
                </span>
              )}
            </p>
          )}
          {coMiniTest && khongLamMt && lyDoKhongLam !== null && (
            <Truong nhan={t('Lý do không làm Mini Test')} batBuoc loi={loiCua('ly-do-khong-lam')}>
              <span className="flex items-center gap-2">
                <input className="field w-full" {...o('ly-do-khong-lam')} value={lyDoKhongLam} maxLength={500} onChange={(e) => setLyDoKhongLam(e.target.value)} />
                <NutChu onClick={() => setLyDoKhongLam(null)}>{t('Cùng lý do kết thúc')}</NutChu>
              </span>
            </Truong>
          )}
          {coMiniTest && !khongLamMt && (
            <Hang2>
              <Truong nhan={t('Mini Test')} batBuoc as="div" nutI={viTriI === 'mt' ? nutQc : undefined} loi={loiCua('mt-dung') ?? loiCua('mt-tong')}>
                <span className="flex flex-wrap items-center gap-2 text-sm text-slate-300">
                  <input className="field w-16 text-center tabular-nums" inputMode="numeric" aria-label={t('Số câu đúng')} {...o('mt-dung')} value={mtDung} onChange={(e) => setMtDung(e.target.value)} />
                  <span aria-hidden>/</span>
                  <input className="field w-16 text-center tabular-nums" inputMode="numeric" aria-label={t('Tổng số câu')} {...o('mt-tong')} value={mtTong} onChange={(e) => setMtTong(e.target.value)} />
                  <span>{t('câu')}</span>
                  {/* c2d (v33): ô % luôn có chỗ — "– %" khi chưa đủ số, % tự tính khi gõ. */}
                  <span className={`ml-1 whitespace-nowrap font-bold tabular-nums ${mtTi === null ? 'text-slate-400' : mtTi >= nguongMiniTest(homNay) ? 'text-slate-100' : 'text-soon'}`} aria-live="polite">
                    {mtTi === null ? '– %' : <>{chuPtMiniTest(mtTi)} %{mtTi < nguongMiniTest(homNay) && <span className="font-semibold"> · {t('dưới {n} %', { n: Math.round(nguongMiniTest(homNay) * 100) })}</span>}</>}</span>
                </span>
              </Truong>
              <Truong nhan={t('Ngày làm')} batBuoc loi={loiCua('mt-ngay')}>
                <ONgay kieu="ngay" value={mtNgay} onChange={setMtNgay} toiDa={homNay} />
              </Truong>
            </Hang2>
          )}
          {lanCuoi && outcome === 'insufficient' && !ketThucVang && (
            <Truong nhan={t('Lý do chưa đủ dữ liệu')} batBuoc loi={loiCua('ly-do')}>
              <input className="field w-full" {...o('ly-do')} value={reason} onChange={(e) => setReason(e.target.value)}
                placeholder={t('Ví dụ: HV nghỉ ốm cả tuần cuối, chưa có bài để so')} />
            </Truong>
          )}
          {khoiQd}
          {/* c2d (v33): Người dạy + Ngày ghi (ghi muộn) gập vào "Thêm chi tiết" — dòng "Ghi ngày · Đổi" dễ lẫn với ô Ngày làm Mini Test. */}
          {coMiniTest && <ThemChiTiet tom={[oNguoi && `${dich(nhanNguoiDay(pa.kind))}${nguoiDay && 'ten' in nguoiDay && nguoiDay.ten ? ' · ' + nguoiDay.ten : ''}`,
            on !== homNay && t('Ghi ngày {ngay}', { ngay: ngan(on) })].filter(Boolean).join(' · ') || t('Ngày ghi')} mo={!!loiCua('nguoi-day')}>
            {oNguoi && <div className="min-w-[180px] flex-1">{oNguoi}</div>}
            <div className="min-w-[180px] flex-1"><Truong nhan={t('Ngày ghi')}><ONgay kieu="ngay" value={on} onChange={setOn} toiDa={homNay} disabled={khoaLuaChon} /></Truong></div>
          </ThemChiTiet>}
          {/* Chủ SP 14/11 (rà #1563): Ngày ghi gọn — một dòng "Ghi ngày dd/mm · Đổi"; bấm Đổi mới mở ô ngày (ghi muộn). */}
          {coMiniTest ? null : moNgay ? <Truong nhan={t('Ngày ghi')} nutI={viTriI === 'ngay' ? nutQc : undefined}><ONgay kieu="ngay" value={on} onChange={setOn} toiDa={homNay} disabled={khoaLuaChon} /></Truong> : (
            <p className="m-0 flex items-center gap-1.5 text-[13px] text-slate-400">
              <span>{t('Ghi ngày {ngay}', { ngay: ngan(on) })}</span>
              {!khoaLuaChon && <><span aria-hidden>·</span><NutChu onClick={() => setMoNgay(true)}>{t('Đổi')}</NutChu></>}
              {viTriI === 'ngay' && nutQc}
            </p>
          )}
          {/* c2d-xm: ⓘ đã về cạnh nhãn (`viTriI`) — hàng chỉ còn nút thì ẩn ở 375 (nút ở chân). */}
          {kheNut ? <>{viTriI === 'hang' && <div>{nutQc}</div>}{createPortal(<span className="contents max-sm:hidden sm:[&_.btn]:!min-h-0">{conThieu}{baoChot}{nutNhap}{nut}</span>, kheNut)}</>
            : <div className={`hang-luu-dinh flex flex-wrap items-center justify-end gap-2 pt-0.5 ${viTriI === 'hang' ? '' : 'max-sm:hidden'}`}>{viTriI === 'hang' && <span className="mr-auto">{nutQc}</span>}<span className="flex min-w-0 flex-1 items-center justify-end gap-2 max-sm:hidden">{conThieu}<NutDongPanel busy={busy} />{baoChot}{nutNhap}{nut}</span></div>}
        </CanLam>
      </div>
      </NhanTruongDam.Provider>
    </KhungPanel>
  );
}

/** OV-7b: SỬA lần ghi Kết quả gần nhất — tải điền sẵn (`GET /followups/:id/sua`) rồi mở ĐÚNG form Kết quả; bị chặn thì nói lý do. */
export function SuaKetQuaPanel({ followupId, ...rest }: { followupId: number } & Omit<Parameters<typeof GhiKetQuaPanel>[0], 'pa' | 'sua' | 'conPaChay'>) {
  const { data, error, reload } = useApi<SuaKetQua>(`/followups/${followupId}/sua`);
  if (!data) {
    return (
      <KhungPanel hd="ket-qua-pa" tieuDe={t('Sửa kết quả')} hocVien={rest.hocVien} lop={rest.lop} quayLai={rest.quayLai} onDong={rest.onClose}>
        {error ? <ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} /> : <div className="pt-3"><Skeleton rows={6} /></div>}
      </KhungPanel>
    );
  }
  return <GhiKetQuaPanel {...rest} pa={data.pa} sua={data} conPaChay={data.conPaChay} />;
}

type MatPa = { description: string | null; performer: string | null; soBuoi?: number | null; startedDate?: string | null };
/** Một lần sửa PA (Điều chỉnh · sửa khi Xác nhận PA · Sửa PA), cùng hình với máy chủ (`server/src/cases/planRevisions.ts`). */
export type BanDieuChinh = {
  id: number; on: string; source: 'adjust' | 'confirm_edit' | 'sua_pa' | 'tiep_tuc'; by: string | null; reason: string;
  before: MatPa; after: MatPa;
};
