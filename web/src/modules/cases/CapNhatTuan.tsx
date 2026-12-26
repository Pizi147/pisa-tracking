import { useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { KetQuaTutorChon } from '../../ui/PeoplePicker.tsx';
import { DongTutorO, TRAN_NOI_DUNG_TUTOR } from './BuoiTutorO.tsx';
import { api, invalidate, lamMoiHoSoEm } from '../../lib/api.ts';
import { quenBanXem, useApi } from '../../lib/useApi.ts';
import { ChonNguoi } from '../../ui/PeoplePicker.tsx';
import { DongQuyChe, Hang2, KhungPanel, KhungTrongThe, Truong, traLaiO, useBaoDangSua, useBaoNhapGiu, useKheChan, useNhap, useNhapCho } from '../../ui/KhungPanel.tsx';
import { useLoiForm } from '../../ui/loiForm.tsx';
import { ChipHan } from '../../ui/Nhan.tsx';
import { baoNhapPa } from '../../lib/nhapPa.ts';
import { DongBai as NhapBai } from './DongBai.tsx';
import { BoiCanh, CanLam, NutChu, NutDongPanel, NutVaTiep, TrangThaiLuu, dauViec, type TiepViec } from '../../ui/KhuonViec.tsx';
import { ONgay } from '../../ui/ONgay.tsx';
import { BoLocDoan, ErrorState, NutChon, Skeleton } from '../../ui/ui.tsx';
import { useNgayNghiepVu } from '../../ui/ngayNghiepVu.ts';
import { FormPa, KhoaNho, ThemChiTiet, VachBuoi } from './FormPa.tsx';
import { FormDoiPa, useDoiPa } from './DoiPa.tsx';
import type { DaLuuPanel } from '../../ui/KhuonViec.tsx';
import { CHU_TOI_THIEU_CASE, CASE_OUTCOMES, CASE_OUTCOME_LABEL, nhanNguoiDay,
  FOLLOWUP_OUTCOMES, INTERVENTION_KIND_LABEL,
  GOI_Y_KET_QUA_PA, NUT_LUU_KET_QUA, PLAN_DECISION_NGAN, nhomQuyetDinh, quyetDinhChoPa,
  decisionBlockedReason, decisionNeedsReason, interventionKindsFor, nhanTuanGhiKetQua, outcomeLabelFor,
  type NguoiChon, type PlanDecision, dsLoi, type LuatTruong, TRAN_CHU,
  canBuoiTutor, TIEU_CHI_TUTOR, coNguoiDay, coSoBuoiKy, coTongBuoi, demSauKetQua, kiemSoBuoiKy, kiemSoBuoiTuan, soBuoiTu, type BuoiTutor, type DongBai, giaTriCuaPa, loiFormPa, loiKetQuaTuan, nguoiCuaPa, paMoi, paPayload, tenKhac, thanHoanTacSua, thanKetQuaTuan, thanSuaPa,
  type GiaTriPa,
} from '@shared/domain/index.ts';
import { fmtDateGioVn, hanDuyetNgay, hoanThanhCaseBatSan, moGhiKqTu, nguongMiniTest, quyCheGhiKetQua, soNgayKyCuaHan, toiKyGhi, type PaKy } from '@shared/domain/index.ts';
import { dich, dichDu, t } from '@shared/i18n/index.ts';
import { chuPtMiniTest, tyLeMiniTest } from './miniTestCau.ts';

/**
 * GHI KẾT QUẢ CỦA MỘT PA — khuôn panel v3 (OV-12e, mockup `mockup-ov12-panel-v3-2026-10-14.html` §5): đầu "Kết quả PA · W1–W2 SEP" (EN-e: tên việc ở Công việc) + chip hạn / em (link) ·
 * lớp · PA; MỘT khối Cần làm: Tiến triển (kỳ của PA) * (5 mức) · Nhận xét * (Tutor: n dòng Tutor · Nhận xét buổi, không ô chung) · Số buổi kỳ này +
 * Người dạy (+ vạch "Đã dạy 3/10 → sau khi lưu 5/10") · Quyết định 3 nút Giữ nguyên (mặc định) · Điều chỉnh · Kết thúc PA — "Thay PA", "Xin hỗ trợ QL"
 * mở BÊN TRONG Điều chỉnh (`nhomQuyetDinh`, chủ SP 14/10 tối) · Ngày ghi · một nút chính; Bối cảnh ≤ 3 dòng; chân trạng thái lưu. Bỏ ô
 * "Vấn đề còn tồn / Ghi chú" — chữ cũ không xoá: sửa lần ghi cũ gửi lại nguyên giá trị, lịch sử vẫn đọc. Luật giữ nguyên (máy chủ kiểm lại); nút chính
 * luôn bấm được, bấm khi thiếu mới hiện lỗi dưới ô + "Còn thiếu n ô" ở chân.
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
export type NhapMayChu = { outcome: string; note: string; luc: string; boi: string; soBuoi?: number | null; buoiDuKien?: number | null; buoi?: BuoiTutor[]; /** Đợt 39b */ bai?: DongBai[] };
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
  followupId: number; caseId: number; /** Trạng thái Case lúc mở form (Hoàn tác lần sửa: `thanHoanTacSua`). */ ttCase: string; chan: string | null; pa: PaCanCapNhat;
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
  };
};

/** Giá trị đầu của form (ghi mới: trống; sửa: điền sẵn) — tính MỘT lần; "giữ lựa chọn" so với chính các giá trị này. */
function giaTriDau(pa: PaCanCapNhat, sua: SuaKetQua | undefined, homNay: string) {
  const g = sua?.giaTri;
  const goc = giaTriCuaPa(pa);
  const thay = g?.newPlan ? giaTriCuaPa(g.newPlan) : paMoi(interventionKindsFor().selfServe[0]);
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

const DA_LUU: Record<PlanDecision, string> = {
  keep: t('Đã lưu kết quả, PA vẫn đang chạy'),
  adjust: t('Đã điều chỉnh PA, bản cũ giữ trong lịch sử'),
  replace: t('Đã thay PA'),
  end: t('Đã kết thúc PA'),
  ask_manager: t('Đã gửi Head — PA vẫn chạy'),
};

export function GhiKetQuaPanel({ pa, caseId, sua, hocVien, lop, em, studentId, ngCanh, boiCanh, quayLai, onClose, onSaved, onXepBu, onThemPa, tiep, chuTiep, vuotLuat, ketThucSom, ketThucNgay, hoanThanhCase, onCoOHt, onTaiLai }: {
  /** Đợt 39b: Case của PA (gợi ý ô "Bài, dạng bài"); sửa lần ghi thì lấy ở `sua`. */
  caseId?: number;
  /**
   * #3 bản rà 11/11 (G2-05, chủ SP "chỉ để 'Hoàn thành Case', không có dấu '?'"): PA này là PA CUỐI còn chạy của Case và người xem hoàn thành được Case → kết thúc PA
   * (Kết thúc PA / Kết quả cuối) có ô tick "Hoàn thành Case" ngay trong form: mức theo Tiến triển, kết luận điền sẵn Nhận xét (sửa được).
   */
  hoanThanhCase?: { caseId: number } | null;
  /** N116 (mockup v31): báo thân Case khi ô "Lưu xong thì hoàn thành Case" đang hiện — Kết luận thôi hiện nút Hoàn thành Case thứ hai. */
  onCoOHt?: (co: boolean) => void;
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
  /** OV-12e: đầu panel v3 — em (link hồ sơ) · ngữ cảnh ("Tăng cường bài tập · L"); Bối cảnh ≤ 3 dòng (Nguyên nhân · Kết quả kỳ trước). */
  em?: { id: number; ten: string } | null; /** S5: em của Case (khi không truyền `em`) — làm mới đúng hồ sơ em. */ studentId?: number | null; ngCanh?: string | null; boiCanh?: [string, ReactNode][];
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
  /* OV-13b (mockup §8): PA mặc định — Điều chỉnh › "Đề xuất PA khác": kết quả kỳ lưu như Giữ nguyên + đề xuất gửi QL, MỘT nút. */
  const [deXuat, setDeXuat] = useState(false);
  const doi = useDoiPa(pa.kind);
  const coDoi = !!pa.laMacDinh && !pa.doiPaCho && !sua;
  /* Chủ SP 14/10 tối: bỏ ô "Vấn đề còn tồn / Ghi chú" — lần ghi cũ có chữ thì sửa vẫn gửi lại nguyên giá trị (không mất dữ liệu). */
  const remaining = g?.remainingIssue ?? '';
  /* Mockup v3 §5: Giữ nguyên là mặc định (lần cuối PA quy chế không có Quyết định). */
  const [decision, setDecision] = useState<PlanDecision | ''>(g?.decision ?? (pa.lanCuoi ? '' : 'keep'));
  const [chanQd, setChanQd] = useState<string | null>(null);
  const [loiLuu, setLoiLuu] = useState<{ chu: string; thuLai: boolean } | null>(null);
  const [reason, setReason] = useState<string>(g?.decisionNote ?? '');
  const [on, setOn] = useState<string>(g?.observedOn ?? homNay);
  const [moNgay, setMoNgay] = useState(false);
  const [endOn, setEndOn] = useState<string>(g?.completedOn ?? homNay);
  /* #3: ô "Hoàn thành Case" · mức (null = theo Tiến triển) · kết luận (null = theo Nhận xét). GD-20d: `htTay` null = bật sẵn theo `hoanThanhCaseBatSan`; GV bấm thì theo GV. */
  const [htTay, setHtTay] = useState<boolean | null>(null);
  const [htMuc, setHtMuc] = useState<string | null>(null);
  const [htNote, setHtNote] = useState<string | null>(null);
  /* Điều chỉnh: cùng form PA (Nội dung · Số buổi · Người dạy), giá trị đầu = bản hiện tại (sửa: bản trước lần ghi); gửi ô đã đổi như Sửa PA (`thanSuaPa`). */
  const gocDc = dau.goc;
  const [dc, setDc] = useState<GiaTriPa>(dau.dc);
  /* PR-PA (§8): khối đếm "Đã dạy x / tổng" — TU11: chỉ PA có Tổng số buổi và KHÔNG có mốc quy chế SOS (`coTongBuoi`). */
  const coDem = coTongBuoi(pa);
  /* OV-12h: MỌI PA Tutor có ô Số buổi + dòng Tutor; chỉ sửa lần ghi cũ chưa có số buổi lẫn dòng Tutor (`cu`) là giữ như trước. */
  const paKq = { ...pa, cu: !!g && g.soBuoi == null && !g.buoi?.length };
  const coO = coSoBuoiKy(paKq);
  const coBuoi = canBuoiTutor(paKq);
  /* TU2 (PA Tutor): "a / b" — a kỳ đầu trống (GV gõ), b điền sẵn (nháp → kỳ trước). N339: cả hai trống được — Sửa để đúng như đã ghi. */
  const [tuan, setTuan] = useState<string>(() => (coBuoi && !g ? (nhapMc?.soBuoi != null ? String(nhapMc.soBuoi) : '') : dau.tuan));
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
  const chupNhap = (n: Partial<NhapMayChu>) => JSON.stringify([n.outcome ?? '', (n.note ?? '').trim(), n.soBuoi ?? null, n.buoiDuKien ?? null, (n.buoi ?? []).map(chuanDong), n.bai ?? []]);
  /* Mức + chữ + phần Tutor đúng bằng bản máy chủ đã xác nhận → "Đã lưu nháp" (N02: gõ tiếp lúc đang gửi thì không). */
  const trungNhap = !!banNhap && chupNhap({ outcome, note: coBuoi ? '' : progress, ...tutorNhap(), bai: baiGui }) === chupNhap(banNhap);
  /* Form đã bằng bản máy chủ (vừa lưu nháp, Dùng bản mới…) → bỏ nháp trình duyệt của ô Nhận xét (N02: gõ tiếp lúc đang gửi thì không bằng → giữ). */
  useEffect(() => { if (trungNhap) { daLuuO(progress); daLuuBai(bai); } }, [trungNhap]);   // eslint-disable-line react-hooks/exhaustive-deps
  const [nguoiDay, setNguoiDay] = useState<NguoiChon | null>(dau.nguoiDay);
  /* Thay PA: PA mới dùng một form PA (PR-PA §8) — không có Ngày bắt đầu (PA mới chạy từ Ngày ghi). */
  const [paThay, setPaThay] = useState<GiaTriPa>(dau.thay);
  /* OV-7b: PA thay thế đã chạy / Quản lý đã trả lời → chỉ sửa chữ: khoá kết quả, quyết định, ngày. */
  const khoaLuaChon = !!sua?.chan;
  const lf = useLoiForm(`pa${pa.id}`);   // N273 (PR-60): khung nhóm giữ nhiều form Kết quả PA cùng lúc — id ô không trùng

  const pickOutcome = (o: string) => {
    if (khoaLuaChon) return;
    setOutcome(o);
    setChanQd(null);
    if (decision && !vuotLuat && decisionBlockedReason(o, decision)) setDecision('');
  };
  /* PR-SOS: lần CUỐI của PA theo quy chế — không khối Quyết định; "Chưa đủ dữ liệu" được, kèm Lý do (K3-13). */
  /* N131 (PTA 02/12): Bổ trợ miễn phí có tổng buổi — lần CUỐI khi "Số buổi kỳ này" làm ĐỦ tổng (cùng `laLanGhiCuoi` máy chủ); còn buổi → form kỳ thường. */
  /* N131 ② (PR-2) → N273 c18 (chủ SP 18/12, Q5): kết thúc sớm chỉ ở thẻ PA — form vào chế độ này khi mở từ "Kết thúc sớm…" (Bổ trợ miễn phí) hoặc sửa lần ghi
     đã kết thúc sớm: lần ghi này là lần cuối (lý do bắt buộc; Bổ trợ miễn phí: Mini Test hoặc "Không làm Mini Test" + lý do). Dòng "HV vắng" chỉ còn Xếp bù. */
  const ketThucVang = !!g?.ketThucVang || (!!ketThucNgay && !sua);
  const [khongLamMt, setKhongLamMt] = useState(!!g?.miniTest?.khongLam);
  /* PTA 03/12 (ít thao tác): "Không làm Mini Test" dùng luôn Lý do kết thúc — `null` = cùng lý do; "Lý do khác" mới mở ô riêng. */
  const [lyDoKhongLam, setLyDoKhongLam] = useState<string | null>(g?.miniTest?.khongLam && g.miniTest.khongLam !== g.decisionNote ? g.miniTest.khongLam : null);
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
  const [mtDung, setMtDung] = useState<string>(dau.mtDung);
  const [mtTong, setMtTong] = useState<string>(dau.mtTong);
  const mtTi = tyLeMiniTest(mtDung, mtTong);
  /* Rà #2542: sửa lần ghi cuối CŨ chỉ có % (không số câu) mà chưa đụng ô câu → giữ % cũ, không bắt nhập số câu (sửa chữ vẫn lưu được). */
  const mtGiuPt = !!sua && g?.miniTest?.tyLe != null && g.miniTest.dung == null && mtDung === '' && mtTong === '';
  const [mtNgay, setMtNgay] = useState<string>(dau.mtNgay);
  /* T63, K3-12: PA theo quy chế chỉ có Giữ nguyên / Điều chỉnh / Xin hỗ trợ — Thay và Kết thúc ẨN (không mờ). */
  const dsQuyetDinh = quyetDinhChoPa({ preset: !!pa.batBuoc && !vuotLuat }, lanCuoi)   // RKC-2c: QL thấy cả Thay
    .filter((d) => !(pa.batBuoc && d === 'end'));   // N273 c18: PA quy chế kết thúc sớm ở thẻ PA — Head cũng không có "Kết thúc PA" ở đây
  /* Ba nút trên cùng; Điều chỉnh = Sửa PA này · Thay PA · Xin hỗ trợ QL (cái nào PA được phép) — chức năng giữ đủ. */
  const { tren: dsTren, dieuChinh: dsDc } = nhomQuyetDinh(dsQuyetDinh);
  const trongDc = deXuat || dsDc.includes(decision as PlanDecision);
  const needReason = !!decision && decisionNeedsReason(decision);
  const daDay = pa.daDay ?? 0;
  /* PA Tutor: không ô Nhận xét chung — Nội dung ở từng dòng; ghi chú lưu máy chủ = Nội dung (nhiều dòng: "{tutor}: {nội dung}" nối " · "); a = 0 → trống (TU6). */
  const nhanXetTheoBuoi = coBuoi;
  const ghepBuoi = !coDong ? '' : nhieuDong ? buoi.map((x) => `${x.tutor.trim()}: ${x.nhanXet.trim()}`).join(' · ') : buoi[0].nhanXet.trim();
  const dem = coDem ? demSauKetQua(daDay, pa.soBuoi!, tuan) : null;
  const thanDc = thanSuaPa(dc, gocDc, { moi: '', cu: null });

  /* N469: PA kỳ dài nói đúng kỳ của nó; PA 1–2 tuần giữ chữ như trước. */
  const soTuan = pa.ky && pa.actionDue ? Math.max(14, soNgayKyCuaHan(pa.ky, pa.actionDue)) / 7 : 2;

  /* Ô lỗi (YC-12.5.2): lý do dưới ô, chân chỉ đếm "n ô cần sửa ↑". Luật giữ như bản cũ. */
  const LUAT: LuatTruong[] = [
    { khoa: 'ket-qua', nhan: t('Tiến triển ({n} tuần)', { n: soTuan }), chon: true },
    /* Chủ SP 14/10 tối: PA Tutor có buổi — nhận xét nằm ở từng buổi, không ô Nhận xét chung (máy chủ nhận nhận xét buổi ghép làm ghi chú). */
    /* N35: nhận xét kết quả ≤ 200 khi chữ ĐÃ ĐỔI (sửa lần ghi cũ dài vẫn sửa được ô khác); PA Tutor ghép theo buổi — không áp. */
    /* PTA 03/12: Kết thúc vì vắng — Nhận xét không bắt buộc (Lý do kết thúc đã nói; trống thì máy chủ lưu bằng lý do đó). */
    ...(nhanXetTheoBuoi ? [] : [{ khoa: 'tien-trien', nhan: t('Nhận xét'), toiThieu: ketThucVang ? undefined : CHU_TOI_THIEU_CASE, toiDa: progress.trim() !== (sua?.giaTri.note ?? '').trim() ? TRAN_CHU.ketQuaPa : undefined }]),
    ...(lanCuoi ? [] : [{ khoa: 'quyet-dinh', nhan: t('Quyết định'), chon: true }]),
    ...(lanCuoi && outcome === 'insufficient' && !ketThucVang ? [{ khoa: 'ly-do', nhan: t('Lý do chưa đủ dữ liệu'), toiThieu: 1 }] : []),
    ...(needReason ? [{ khoa: 'ly-do', nhan: decision === 'adjust' ? t('Lý do điều chỉnh') : t('Lý do thay'), toiThieu: 1 }] : []),
    ...(decision === 'ask_manager' ? [{ khoa: 'ly-do', nhan: t('Cần Head giúp gì'), toiThieu: CHU_TOI_THIEU_CASE }] : []),
  ];
  const loi = dsLoi(LUAT, { 'ket-qua': outcome, 'tien-trien': progress, 'quyet-dinh': decision, 'ly-do': reason });
  if (decision === 'replace') loi.push(...loiFormPa(paThay, { tienTo: 'moi-', goc: sua?.giaTri.newPlan?.kind === paThay.kind ? dau.thay : undefined }));   // khoá riêng: không đụng ô Số buổi tuần này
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
  if (deXuat) loi.push(...doi.loi);
  if (decision === 'adjust') {
    /* Số buổi mới ≥ đã dạy SAU tuần này (máy chủ kiểm cùng luật). */
    loi.push(...loiFormPa(dc, { goc: gocDc, daDay: dem?.da ?? daDay, tienTo: 'dc-' }));
    if (!Object.keys(thanDc).length) loi.push({ khoa: 'dc-noi-dung', nhan: t('Nội dung'), lyDo: gocDc.soBuoi || gocDc.nguoi ? t('Đổi ít nhất một ô: nội dung, số buổi hoặc người') : t('Ghi nội dung mới') });
  }
  /* #3: hiện ô khi lần ghi này kết thúc PA (Kết thúc PA / Kết quả cuối của PA quy chế) — không ở Sửa kết quả. */
  const ketThucPa = !sua && (lanCuoi || decision === 'end');
  /* GD-20d: bật sẵn khi kết thúc PA cuối + kỳ này đạt (Tiến bộ rõ; Bổ trợ miễn phí: Mini Test ≥ ngưỡng chung). Tay GV thắng. */
  const batSan = !!hoanThanhCase && hoanThanhCaseBatSan({ ketThuc: ketThucPa,outcome, boTroMienPhi: coMiniTest, mtTyLe: mtGiuPt ? (g!.miniTest!.tyLe ?? 0) / 100 : mtTi, mtNgay: mtNgay || null });
  const htCase = htTay ?? batSan;
  const coHt = !!hoanThanhCase && ketThucPa && htCase;
  const coOHt = !!hoanThanhCase && ketThucPa;
  useEffect(() => { onCoOHt?.(coOHt); }, [coOHt]);   // eslint-disable-line react-hooks/exhaustive-deps
  const mucHt = htMuc ?? CASE_OUTCOMES.find((x) => CASE_OUTCOME_LABEL[x] === outcomeLabelFor(outcome)) ?? '';
  const noteHt = htNote ?? (nhanXetTheoBuoi ? ghepBuoi : progress);
  const htTienBoRo = mucHt === 'much_better';   // N56 ⑤: "Tiến bộ rõ" — kết luận để trống được (máy chủ cùng luật)
  if (coHt) loi.push(...dsLoi([{ khoa: 'ht-muc', nhan: t('HV tiến bộ đến đâu'), chon: true }, { khoa: 'ht-ket-luan', nhan: t('Kết luận'), toiThieu: htTienBoRo ? undefined : CHU_TOI_THIEU_CASE }],
    { 'ht-muc': mucHt, 'ht-ket-luan': noteHt }));
  const thieu = loi.map((l) => l.nhan);
  const loiCua = (khoa: string) => lf.loiCua(loi, khoa);
  const o = (khoa: string) => lf.o(loi, khoa);

  const [bam, setBam] = useState<'luu' | 'tiep' | null>(null);
  /* N131 ② (PR-2): xếp bù tuần sau — lưu ngay (không cần Tiến triển), hạn kỳ dời +1 tuần; thẻ PA (nơi gọi) báo dải "✓ … · Hoàn tác" của lần xếp bù. */
  const xepBu = async () => {
    try { await onXepBu?.(); } catch (e: any) { setLoiLuu(e?.message ?? t('Không lưu được')); }
  };
  const luu = async (diTiep = false, coSo = banNhap?.luc ?? null) => {
    lf.bam();
    setBam(diTiep ? 'tiep' : 'luu');
    if (thieu.length > 0 || (!decision && !lanCuoi)) return;
    if (!batDauGui('chot')) return;
    setLoiLuu(null); setXungDot(null);
    const noteGui = progress;
    try {
      const body: Record<string, unknown> = {
        decision: lanCuoi ? undefined : decision, outcome, note: nhanXetTheoBuoi ? ghepBuoi : progress, bai: baiGui, observedOn: on || undefined,
        remainingIssue: remaining.trim() || undefined,
        /* Lý do chỉ gửi khi có ô lý do thật — ô "Ghi chú" riêng đã gộp vào "Vấn đề còn tồn / Ghi chú" (PR-LUI-a2). */
        decisionNote: (needReason || decision === 'ask_manager' || ketThucVang || (lanCuoi && outcome === 'insufficient')) ? reason.trim() || undefined : undefined,
        ...(ketThucVang ? { ketThucVang: true } : {}),
        ...thanKetQuaTuan(paKq, tuan, nguoiDay),
        ...(coBuoi ? { buoiDuKien: soBuoiTu(duKien), buoi: coDong ? dongGui(soA) : [] } : {}),
      };
      if (decision === 'end') body.completedOn = endOn || undefined;
      /* OV-7b: sửa mà giữ lựa chọn + không đổi Điều chỉnh / PA thay / Mini Test → không gửi ba khối đó: máy chủ chỉ sửa chữ, không đảo gì. */
      const giuLuaChon = !!g && outcome === g.outcome && (decision || null) === g.decision && on === g.observedOn
        && (decision !== 'end' || endOn === g.completedOn) && JSON.stringify([dc, paThay, mtDung, mtTong, mtNgay, khongLamMt ? lyDoMt : null])
          === JSON.stringify([dau.dc, dau.thay, dau.mtDung, dau.mtTong, dau.mtNgay, g.miniTest?.khongLam ?? null]);
      if (coMiniTest && khongLamMt && !giuLuaChon) body.miniTest = { khongLam: lyDoMt };
      else if (coMiniTest && !giuLuaChon) body.miniTest = mtGiuPt ? { tyLe: g!.miniTest!.tyLe ?? 0, ngay: mtNgay } : { dung: Number(mtDung), tong: Number(mtTong), ngay: mtNgay };
      /* Chỉ ô đã đổi; đổi người gửi đủ ba khoá (cả ba trống = xoá người). */
      if (decision === 'adjust' && !giuLuaChon) body.adjust = thanDc;
      if (decision === 'replace' && !giuLuaChon) body.newPlan = paPayload(paThay);
      if (deXuat) { body.decision = 'keep'; body.deXuatPa = doi.payload(); }
      if (!sua) { body.ky = ky; body.nhapCoSo = coSo; }
      const ct = await api.post<any>(sua ? `/followups/${sua.followupId}/sua` : `/interventions/${pa.id}/result`, body);
      /* S5: hồ sơ đúng em (+ thẻ kỹ năng); Case có thể đóng / PA kết thúc (hoàn thành cùng lần bấm, kết quả cuối, Kết thúc PA) → mọi `/students` như cũ. */
      /* Đợt 20b (N387, phép kiểm D20B-7): Giữ nguyên / Điều chỉnh của kỳ thường, Case không còn thẻ chờ duyệt → hộp duyệt và số chờ duyệt không đổi, khỏi gọi lại. */
      const thuong = !sua && !deXuat && !lanCuoi && (decision === 'keep' || decision === 'adjust') && !pa.gvCuCuoi && pa.kind !== 'bo_tro_mien_phi'
        && !!ct?.interventions && !ct.yeuCauCase && !ct.interventions.some((x: any) => x.yeuCau);
      const lamMoi = (hoanTac = false) => { invalidate('/cases'); invalidate('/my-work'); if (daHt || lanCuoi || decision === 'end') invalidate('/students'); else lamMoiHoSoEm(em?.id ?? studentId); invalidate('/tong-quan'); invalidate('/followups');
        if (thuong && !hoanTac) quenBanXem('/yeu-cau', false); else invalidate('/yeu-cau'); };
      /* #3: kết quả đã lưu → hoàn thành Case cùng lần bấm. Lỗi ở bước này không mất kết quả: nói rõ "chưa hoàn thành Case", nút Hoàn thành Case vẫn ở Case. */
      let daHt = false;
      let loiHt: string | null = null;
      const mayXong = (coMiniTest && batSan) || ct?.status === 'done';   // GD-20d: Mini Test đạt → máy chủ đã hoàn thành Case khi lưu (PR-LT2b) — không gọi lần hai
      if (mayXong) daHt = true;
      else if (coHt && hoanThanhCase) {
        try { await api.post(`/cases/${hoanThanhCase.caseId}/outcome`, { outcome: mucHt, note: noteHt.trim(), closedOn: (decision === 'end' ? endOn : on) || undefined }); daHt = true; }
        catch (e: any) { loiHt = e?.message ?? t('Không lưu được'); }
      }
      lamMoi();
      daLuuO(noteGui); daLuuBai(bai);
      /* OV-13b: ở lại panel — "✓ Đã lưu · {quyết định}" + kết quả · hạn kế. N259 ② (16/12, thay lời 13/11): lần ghi MỚI có Hoàn tác (`/followups/:id/hoan-tac`,
         máy chủ kiểm quyền + chặn như Sửa). */
      /* PR-64 (K5): Case vừa hoàn thành cùng lần bấm cũng có Hoàn tác — mở lại Case (cửa sổ ngắn của người vừa hoàn thành) rồi đảo lần ghi; Case do Mini Test của
         lần này đóng: đảo lần ghi tự mở lại. Kết quả đổi thành nháp (máy chủ) — không mất chữ. */
      const lanCuoiGhi = (ct?.followups ?? []).filter((f: any) => f.interventionId === pa.id).reduce((m: any, f: any) => (!m || f.id > m.id ? f : m), null);
      /* Đợt 27 (K5): lần SỬA hoàn tác = gửi lại bản trước vào lần ghi mới nhất (đổi lựa chọn thì lần ghi mang id mới) — không gọi `/hoan-tac`, đường đó xoá hẳn lần ghi. */
      const fMoi = sua ? null : lanCuoiGhi;
      const thanCu = sua ? thanHoanTacSua(paKq, sua.giaTri, body, ct?.status !== sua.ttCase) : null;
      const moCase = daHt && !mayXong && hoanThanhCase ? hoanThanhCase.caseId : null;
      const hanKe = (ct?.interventions ?? []).find((x: any) => x.id === pa.id)?.actionDue ?? null;
      (diTiep && tiep ? tiep.lam : onSaved)({
        chu: daHt || (pa.gvCuCuoi && pa.gvCuDongCase && outcome !== 'insufficient' && !sua) ? t('Đã lưu kết quả · đã hoàn thành Case') : pa.gvCuCuoi && !sua ? DA_LUU.end : loiHt ? t('Đã lưu kết quả · chưa hoàn thành Case: {loi}', { loi: loiHt }) : sua ? t('Đã sửa kết quả') : lanCuoi ? t('Đã lưu kết quả cuối — PA theo quy chế kết thúc') : deXuat ? t('Đã lưu · gửi Head duyệt đổi PA') : DA_LUU[decision as PlanDecision],
        phu: [dich(outcomeLabelFor(outcome)), hanKe && !lanCuoi ? t('hạn kế {ngay}', { ngay: ngan(hanKe) }) : null].filter(Boolean).join(' · '),
        hoanTac: fMoi ? async () => { if (moCase) await api.post(`/cases/${moCase}/mo-lai`, { hoanTac: true }); await api.post(`/followups/${fMoi.id}/hoan-tac`, {}); lamMoi(true); }
          : lanCuoiGhi && thanCu ? async () => { await api.post(`/followups/${lanCuoiGhi.id}/sua`, thanCu); lamMoi(true); } : undefined,
      });
    } catch (e: any) {
      /* Chân v3: lỗi một dòng + Thử lại; chữ đã gõ giữ nguyên. N03: phiên khác vừa lưu nháp khác → cho xem bản đó trước khi chốt (chưa ghi gì).
         Kỳ đã chốt (gửi lại, tab cũ): chỉ báo, không Thử lại. */
      const xd = xungDotCua(e);
      if (xd) setXungDot({ ...xd, tu: 'chot' }); else setLoiLuu({ chu: e?.message ?? t('Không lưu được'), thuLai: !daChotCua(e) });
    } finally { xongGui(); }
  };

  /* K3-17 → OV-12a: kỳ đang ghi ("Kết quả PA · W3–W4 SEP"); trễ nhiều kỳ thì khoảng + "(ghi bù n kỳ)". Tên việc ở đầu panel: "Kết quả PA · W3–W4 SEP". */
  const tuanGhi = nhanTuanGhiKetQua(pa.actionDue ?? null, homNay, pa.ky).tieuDe;
  /* TU2-4 → N151 (chủ SP 07/12): PA chưa tới kỳ ghi kết quả (mở từ khối "PA đang chạy" / Nháp kỳ này) — chỉ Lưu nháp; Lưu kết quả mờ + "mở từ {ngày}"
     (máy chủ 409). HV vắng không bù / Head kết thúc sớm không theo kỳ. */
  const sapToiHan = !sua && !!pa.actionDue && !toiKyGhi(pa.actionDue, homNay, pa.ky);
  /* Miễn như máy chủ: GV cũ ghi lần cuối (N71) · HV vắng không bù · Head kết thúc Bổ trợ miễn phí (`updateResult` ketThucSom). */
  const chanKy = sapToiHan && !pa.gvCuCuoi && !ketThucVang && !(vuotLuat && pa.kind === 'bo_tro_mien_phi' && !pa.batBuoc && decision === 'end') ? ngan(moGhiKqTu(pa.actionDue!, pa.ky)) : null;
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
      <span id={`sb-${pa.id}`} className="block text-[13px] font-semibold text-slate-300">{t('Số buổi')}</span>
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

  /* Khối con mở NGAY DƯỚI Quyết định (thụt, vạch trái): Điều chỉnh (Sửa PA này · Thay PA · Xin hỗ trợ QL) / Kết thúc PA. */
  const khoiCon = (d: PlanDecision) => {
    if (d === 'adjust') {
      return (
        <div className="space-y-3">
          <FormPa phang tienTo="dc-" v={dc} dat={(p) => setDc((x) => ({ ...x, ...p }))} lf={lf} loi={loi} daDay={dem?.da ?? daDay} goc={gocDc} />
          <Truong nhan={t('Lý do điều chỉnh')} batBuoc loi={loiCua('ly-do')}>
            <input className="field w-full" {...o('ly-do')} value={reason} onChange={(e) => setReason(e.target.value)} />
          </Truong>
        </div>
      );
    }
    if (d === 'replace') {
      return (
        <div className="space-y-3">
          <FormPa phang chonLoai tienTo="moi-" v={paThay} dat={(p) => setPaThay((x) => ({ ...x, ...p }))} lf={lf} loi={loi} goc={dau.thay} />
          <Truong nhan={t('Lý do thay')} batBuoc loi={loiCua('ly-do')}>
            <input className="field w-full" {...o('ly-do')} value={reason} onChange={(e) => setReason(e.target.value)} />
          </Truong>
        </div>
      );
    }
    if (d === 'ask_manager') {
      return (
        <div className="space-y-2">
          <Truong nhan={t('Cần Head giúp gì')} batBuoc loi={loiCua('ly-do')}>
            <textarea className="field w-full" {...o('ly-do')} rows={2} value={reason} onChange={(e) => setReason(e.target.value)} />
          </Truong>
          <p className="m-0 text-xs text-slate-400">{t('Gửi Head · trả lời trong {n} ngày', { n: hanDuyetNgay() })}</p>
        </div>
      );
    }
    if (d === 'end') {
      return <Truong nhan={t('Ngày kết thúc')}><ONgay kieu="ngay" value={endOn} onChange={setEndOn} toiDa={homNay} /></Truong>;
    }
    return null;
  };
  const khoiDoi = deXuat ? (
    <div className="space-y-2">
      <FormDoiPa d={doi} lf={lf} />
    </div>
  ) : null;
  /* Quyết định bị chặn theo kết quả (vd "Chưa đủ dữ liệu" thì chưa Kết thúc) — bấm thì nói lý do ngay dưới, không chọn. */
  const chanCua = (x: PlanDecision) => (khoaLuaChon && decision !== x ? sua!.chan : outcome && !vuotLuat ? decisionBlockedReason(outcome, x) : null);
  const chonQd = (d: PlanDecision) => {
    setDeXuat(false);
    if (d === 'adjust') {
      if (trongDc) return;
      const dau = dsDc.find((x) => !chanCua(x));
      if (dau) { setDecision(dau); setChanQd(null); } else setChanQd(chanCua(dsDc[0]));
      return;
    }
    const ly = chanCua(d);
    if (ly) { setChanQd(ly); return; }
    setDecision(d); setChanQd(null);
  };

  /*
   * NHAP-KQ-PA: lưu tạm — không kiểm đủ ô, không chốt; việc / hạn không đổi. Lỗi: chữ giữ nguyên, chân báo + Thử lại.
   * AUDIT-1454: gửi bản chụp + bản gốc + kỳ. Xong: bỏ nháp trình duyệt CHỈ khi ô vẫn đúng chữ đã gửi (N02); xung đột → giữ chữ, cho xem bản mới (N01).
   */
  const luuNhap = async (coSo = banNhap?.luc ?? null) => {
    if (!batDauGui('nhap')) return;
    setLoiNhap(null); setXungDot(null);
    const chup = { outcome, note: coBuoi ? '' : progress, ...tutorNhap(), bai: baiGui };
    try {
      const r = await api.put<{ nhap: NhapMayChu | null }>(`/interventions/${pa.id}/nhap`, { ...chup, ky, coSo });
      setBanNhap(r.nhap);   // trùng chữ đang có → effect trên bỏ nháp trình duyệt
      /* TU2-4: PA chưa tới hạn không có dòng việc — báo tại chỗ cho khối "PA đang chạy", không tải lại `/my-work` (dòng đọc GV sát trần). */
      baoNhapPa(pa.id, r.nhap);
      if (!sapToiHan) invalidate('/my-work');
      /* S5 (chỗ 5): Case đang mở (`ThanCase`) nhận nháp qua `baoNhapPa` — đặt vào PA tại chỗ + quên bản vừa xem, không tải lại `/cases`. */
    } catch (e: any) {
      const xd = xungDotCua(e);
      if (xd) setXungDot({ ...xd, tu: 'nhap' }); else setLoiNhap({ chu: e?.message ?? t('Không lưu được'), thuLai: !daChotCua(e) });
    } finally { xongGui(); }
  };
  /* Xung đột: "Dùng bản mới" thay chữ đang gõ bằng bản máy chủ; "Lưu bản của tôi" gửi lại với bản gốc = bản mới (đè có chủ ý). Không tự gộp. */
  const dungBanMoi = () => {
    if (!xungDot?.moi) return;
    const m = xungDot.moi;
    setOutcome(m.outcome); setProgress(m.note); setBai(m.bai ?? []); setBanNhap(m); setXungDot(null);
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
  const nhanNut = busy ? t('Đang lưu…') : sua ? t('Lưu') : lanCuoi ? t('Lưu kết quả cuối') : deXuat ? t('Lưu kết quả · gửi Head duyệt') : dich(NUT_LUU_KET_QUA[decision || 'keep']);
  const nut = chanKy
    ? <span className="flex flex-wrap items-center gap-2"><span className="text-[13px] text-faint">{t('mở từ {ngay}', { ngay: chanKy })}</span>
      <button type="button" className="btn btn-primary min-h-[40px] px-4 font-bold" disabled>{nhanNut}</button></span>
    : tiep && !sua
    ? <NutVaTiep chu={nhanNut} chuTiep={chuTiep ?? t('Lưu · việc tiếp ›')} busy={busy} tat={!!gui} tiep={tiep} bam={bam} luu={(x) => void luu(x)} coDong={false} />
    : <button type="button" className="btn btn-primary min-h-[40px] px-4 font-bold" disabled={!!gui} onClick={() => void luu()}>{nhanNut}</button>;
  /* PTA rà 1454: nháp giữ Tiến triển + Nhận xét (+ TU7: phần Tutor) — ô khác (Quyết định, Lý do, Điều chỉnh, Hoàn thành Case) đổi thì vẫn "đang sửa" dù trùng nháp. */
  const ngoaiNhap = !!((decision && decision !== 'keep') || doi.daSua || reason.trim() || htCase
    || on !== homNay || (!coBuoi && tuan !== dau.tuan) || mtDung !== dau.mtDung || mtTong !== dau.mtTong || mtNgay !== dau.mtNgay || JSON.stringify(nguoiDay) !== JSON.stringify(dau.nguoiDay));
  /* F06 (audit 13/11): Sửa lần ghi cũ — form điền sẵn nên "đang sửa" = khác giá trị LÚC MỞ (chụp lần vẽ đầu, mọi ô gửi đi), không phải "có chữ". */
  const chupSua = JSON.stringify([outcome, progress.trim(), baiGui, decision, reason.trim(), on, endOn, buoi, dc, paThay, tuan, duKien, mtDung, mtTong, mtNgay, nguoiDay]);
  const [gocSua] = useState(chupSua);
  /* Tên tutor điền sẵn (kỳ trước) và b điền sẵn chưa phải "đang sửa". */
  const coTutorGo = coBuoi && !!(tuan.trim() || buoi.length > 1 || (duKien.trim() && duKien !== String(pa.buoiKy ?? ''))
    || buoi.some((x) => x.nhanXet.trim() || x.nhanXetTutor?.trim() || x.danhGia != null || TIEU_CHI_TUTOR.some(({ k }) => x[k] != null)));
  const daSua = sua ? chupSua !== gocSua : (!trungNhap && !!(outcome || (!coBuoi && progress.trim()) || baiGui.length || coTutorGo)) || ngoaiNhap;
  /* Form nằm trong panel việc / Ngăn Case: ✕ · Đóng · "‹ Công việc" là của panel ngoài — báo lên để panel hỏi trước khi bỏ chữ / Quyết định / Lý do (chỉ ở state). */
  useBaoDangSua(daSua);
  useBaoNhapGiu(!!banNhap);
  /* RC10 (PR-36): form trong thẻ PA của panel Case — Lưu nháp / Lưu ở chân panel ngoài (thấy ngay khi mở); không có chân ngoài → hàng nút dính đáy vùng cuộn. */
  const kheNut = useKheChan(useContext(KhungTrongThe));
  /* AUDIT-1611 A1-13: mở từ nút "Ghi Mini Test" → tên form cùng động từ của nút. */
  const tieuDe = sua ? (lanCuoi ? t('Sửa kết quả cuối') : t('Sửa kết quả')) : lanCuoi ? t('Kết quả cuối') : tuanGhi.replace(/\b(W\d) ([A-Z]{3})\b/g, '$1\u00a0$2');   // mã tuần không tách dòng

  /* Khối Quyết định — PA Tutor đứng ngay sau Tiến triển (mockup Ⓣ1 R1.1), PA khác giữ chỗ cũ. */
  /* N126 ㉔: câu quy chế / hậu quả vào ⓘ — c2d-xm: cạnh nhãn nó giải thích, không đứng trơ đầu hàng nút (375: một mình một dòng). Sửa: không có câu.
     'mt' ô Mini Test (mockup v33 c2d) · 'qd' nhãn Quyết định · 'ngay' cuối dòng "Ghi ngày · Đổi" (lần cuối không Quyết định) · 'hang' đầu hàng nút (lần cuối Bổ trợ miễn phí không ô Mini Test — hiếm). */
  const viTriI: 'mt' | 'qd' | 'ngay' | 'hang' | null = sua ? null : coMiniTest && !khongLamMt && !pa.gvCuCuoi ? 'mt' : !lanCuoi ? 'qd' : !coMiniTest ? 'ngay' : 'hang';
  const nutQc = !sua && <DongQuyChe kieu="i" nhanQuyChe={!pa.gvCuCuoi} qc={quyCheGhiKetQua({ han: pa.actionDue ? ngan(pa.actionDue) : null, soTuan, decision, deXuat,
    lanCuoi, batBuoc: !!pa.batBuoc, ketThucSom, sapToi: chanKy ?? undefined, miniTest: coMiniTest || giuMiniTest, htCase: hoanThanhCase && ketThucPa ? htCase : undefined,
    gvCu: !pa.gvCuCuoi ? undefined : pa.gvCuDongCase && outcome !== 'insufficient' ? 'case' : 'pa' })} />;
  const khoiQd = !lanCuoi && (
        <div {...o('quyet-dinh')} tabIndex={-1} className="flex flex-col gap-2 outline-none">
          <span className="flex items-center gap-1 text-[13px] font-semibold text-slate-300"><span>{t('Quyết định')}<span aria-hidden className="text-bad"> *</span></span>{viTriI === 'qd' && nutQc}</span>
          {/* Chủ SP 14/11 (rà #1563): Quyết định giữ dáng nút đoạn như cũ. */}
          <BoLocDoan ariaLabel={t('Quyết định')} value={(trongDc ? 'adjust' : decision || '') as PlanDecision}
            muc={dsTren.map((d) => ({ key: d, nhan: dich(PLAN_DECISION_NGAN[d]) }))} onChange={chonQd} />
          {chanQd && <p className="m-0 text-xs text-late" role="alert">{chanQd}</p>}
          {/* AUDIT-1611 P1-13: bỏ câu tĩnh trái dòng quy chế; giữ lối "+ Thêm PA" (T63, K3-12). */}
          {pa.batBuoc && onThemPa && <span><NutChu onClick={onThemPa}>{t('+ Thêm PA')}</NutChu></span>}
          {(deXuat || (decision && decision !== 'keep')) && (trongDc ? dsDc.length + Number(coDoi) > 1 || khoiCon(decision as PlanDecision) : khoiCon(decision as PlanDecision)) && (
            <div className="ml-1 space-y-3 border-l-2 pl-3" style={{ borderColor: 'var(--accent-line)' }}>
              {trongDc && dsDc.length + Number(coDoi) > 1 && (
                <div className="flex flex-wrap gap-1.5" role="group" aria-label={t('Cách điều chỉnh')}>
                  {dsDc.map((x) => (
                    <NutChon key={x} nho chon={!deXuat && decision === x} disabled={!!chanCua(x)} title={chanCua(x) ?? undefined} onClick={() => { setDeXuat(false); setDecision(x); setChanQd(null); }}>
                      {x === 'adjust' ? t('Sửa PA này') : dich(PLAN_DECISION_NGAN[x])}
                    </NutChon>
                  ))}
                  {coDoi && <NutChon nho chon={deXuat} onClick={() => { setDeXuat(true); setDecision('keep'); setChanQd(null); }}>{t('Đề xuất PA khác…')}</NutChon>}
                </div>
              )}
              {deXuat ? khoiDoi : khoiCon(decision as PlanDecision)}
            </div>
          )}
          {loiCua('quyet-dinh') && <span className="block text-xs text-late">{loiCua('quyet-dinh')}</span>}
        </div>
  );

  return (
    <KhungPanel hd="ket-qua-pa" tieuDe={tieuDe} hocVien={hocVien} lop={lop} quayLai={quayLai} onDong={onClose} nhapGiu={!!banNhap}
      /* Sửa: hạn của lần đã ghi không còn là việc phải làm — không chip hạn. */
      dau={dauViec({ han: sua ? null : pa.miniTestHan ? <ChipHan loai="mini-test" han={pa.miniTestHan} /> : pa.actionDue ? <ChipHan loai="cap-nhat-pa" han={pa.actionDue} ky={pa.ky} /> : null, em: em ?? null, lop, ngCanh: ngCanh ?? tenPa })}
      chan={{
        /* U01 — một bộ chữ: ● Chưa lưu → ⟳ Đang lưu nháp… → ✓ Đã lưu nháp · chưa chốt → (Lưu) ✓ Đã lưu kết quả · Sửa (dải sau lưu). */
        v3: true, chinh: <>{baoChot}{nutNhap}{nut}</>, daSua, conThieu: lf.conThieu(loi),
        dongTren: gui ? <TrangThaiLuu tt="dang" chuDang={gui === 'nhap' ? t('Đang lưu nháp…') : undefined} />
          : xungDot ? <span role="alert" className="font-semibold text-bad">⚠ {t('Chưa lưu · có bản nháp mới hơn')}</span>
          : chotKhac ? undefined
          : loiLuu ? <TrangThaiLuu tt="loi" loi={loiLuu.chu} onThuLai={loiLuu.thuLai ? () => void luu(bam === 'tiep') : undefined} />
          : loiNhap ? <TrangThaiLuu tt="loi" loi={loiNhap.chu} onThuLai={loiNhap.thuLai ? () => void luuNhap() : undefined} />
          : trungNhap && !ngoaiNhap ? <span role="status" className="font-semibold text-done">✓ {t('Đã lưu nháp · chưa chốt')}</span>
          : daSua ? <TrangThaiLuu tt="nhap" /> : undefined,
      }}>
      <div className="flex flex-col gap-5 pt-4">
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
        {/* GD-3 (mockup v21 K4c): bối cảnh (PA · người dạy · kỳ trước) ĐẦU form, trước Tiến triển. */}
        <BoiCanh dong={boiCanh ?? [[t('Phương án'), [tenPa, coNguoiDay(pa.kind) && pa.performer, pa.mocChu && dich(pa.mocChu)].filter(Boolean).join(' · ')]]} />
        <CanLam>
          {xungDot && (
            /* N01 / N03: phiên khác vừa lưu nháp khác (hoặc xoá) — chữ của mình ở nguyên các ô dưới; xem bản mới rồi chọn, không tự gộp. */
            <div role="alert" className="flex flex-col gap-1.5 rounded-lg border px-3 py-2.5 text-[13px]" style={{ borderColor: 'var(--line-strong)' }}>
              <b className="font-semibold text-slate-100">
                {xungDot.moi ? t('Bản nháp mới hơn · {luc} · {ten}', { luc: lucNhap(xungDot.moi.luc), ten: xungDot.moi.boi }) : t('Nháp vừa bị xoá ở phiên khác')}
              </b>
              {xungDot.moi && (
                <p className="m-0 whitespace-pre-wrap break-words text-slate-300">
                  {xungDot.moi.outcome && <b className="font-semibold">{dich(outcomeLabelFor(xungDot.moi.outcome))}{xungDot.moi.note ? ' — ' : ''}</b>}{xungDot.moi.note}
                </p>
              )}
              <span className="text-xs text-slate-400">{t('Bản của bạn chưa lưu, vẫn ở các ô dưới.')}</span>
              <div className="flex flex-wrap items-center gap-x-4">
                {xungDot.moi && <NutChu onClick={dungBanMoi} disabled={!!gui}>{t('Dùng bản mới')}</NutChu>}
                <NutChu onClick={giuBanToi} disabled={!!gui}>{xungDot.tu === 'chot' ? t('Vẫn lưu bản của tôi') : t('Lưu bản của tôi')}</NutChu>
              </div>
            </div>
          )}
          {/* Rà #2542 (bỏ chú thích): "Kỳ này chạm mốc quy chế — lưu là PA kết thúc" → ⓘ quy chế ở hàng nút (`quyCheGhiKetQua` lần cuối) + tiêu đề "Kết quả cuối". */}
          <div>
            <span id={`tt-${pa.id}`} className="mb-1.5 block text-[13px] font-semibold text-slate-300">{t('Tiến triển ({n} tuần)', { n: soTuan })}<span aria-hidden className="text-bad"> *</span></span>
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
          {/* TU2-3 (mockup Ⓣ1 R1.1): PA Tutor — Tiến triển → Quyết định → Số buổi a / b → dòng Tutor → + Tutor khác. PA khác giữ thứ tự cũ. */}
          {coBuoi && <>{khoiQd}{oAb}{dongTutor}</>}
          {!nhanXetTheoBuoi && (
            <Truong nhan={t('Nhận xét')} batBuoc={!ketThucVang} loi={loiCua('tien-trien')} dem={{ co: progress.trim().length, can: ketThucVang ? 0 : CHU_TOI_THIEU_CASE }}>
              <textarea className="field w-full" {...o('tien-trien')} rows={2} value={progress} readOnly={busy} onChange={(e) => setProgress(e.target.value)}
                placeholder={dich(GOI_Y_KET_QUA_PA)} />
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
          {!coBuoi && khoiQd}
          {hoanThanhCase && ketThucPa && (
            /* #3 (G2-05, G2-07): PA cuối của Case — tick là hoàn thành Case luôn; mức theo Tiến triển, kết luận = Nhận xét (sửa được). */
            /* GD-20d (mockup ⑫ `.ht-case`): thẻ có viền — bật viền đậm, tắt viền nhạt; phần con thụt 28 px ở 1440, sát lề ở 375. */
            <div className="flex flex-col gap-3 rounded-khung border px-3.5 py-3" style={{ borderColor: htCase ? 'var(--line-strong)' : 'var(--line)' }}>
              <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 text-sm font-bold text-slate-200 sm:min-h-0">
                <input type="checkbox" className="h-4 w-4" checked={htCase} disabled={busy} onChange={(e) => setHtTay(e.target.checked)} />
                {t('Lưu xong thì hoàn thành Case')}
              </label>
              {htCase && (
                <div className="space-y-3 sm:pl-7">
                  <Truong nhan={t('Sau cả đợt hỗ trợ, HV tiến bộ đến đâu?')} batBuoc as="div" loi={loiCua('ht-muc')}>
                    <div className="grid grid-cols-2 gap-2 outline-none sm:grid-cols-4" role="group" {...o('ht-muc')} tabIndex={-1}>
                      {CASE_OUTCOMES.map((x) => (
                        <NutChon key={x} nho chon={mucHt === x} className="justify-center" onClick={() => setHtMuc(x)}>{CASE_OUTCOME_LABEL[x]}</NutChon>
                      ))}
                    </div>
                  </Truong>
                  <Truong nhan={t('Kết luận')} batBuoc={!htTienBoRo} tuyChon={htTienBoRo} loi={loiCua('ht-ket-luan')} dem={{ co: noteHt.trim().length, can: htTienBoRo ? undefined : CHU_TOI_THIEU_CASE }}>
                    <textarea className="field w-full" rows={2} {...o('ht-ket-luan')} value={noteHt} readOnly={busy} onChange={(e) => setHtNote(e.target.value)} />
                  </Truong>
                </div>
              )}
            </div>
          )}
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
          {kheNut ? <>{viTriI === 'hang' && <div>{nutQc}</div>}{createPortal(<span className="flex flex-wrap items-center justify-end gap-2 max-sm:hidden">{baoChot}{nutNhap}{nut}</span>, kheNut)}</>
            : <div className={`hang-luu-dinh flex flex-wrap items-center justify-end gap-2 pt-0.5 ${viTriI === 'hang' ? '' : 'max-sm:hidden'}`}>{viTriI === 'hang' && <span className="mr-auto">{nutQc}</span>}<span className="flex flex-wrap items-center justify-end gap-2 max-sm:hidden"><NutDongPanel busy={busy} />{baoChot}{nutNhap}{nut}</span></div>}
        </CanLam>
      </div>
    </KhungPanel>
  );
}

/** OV-7b: SỬA lần ghi Kết quả gần nhất — tải điền sẵn (`GET /followups/:id/sua`) rồi mở ĐÚNG form Kết quả; bị chặn thì nói lý do. */
export function SuaKetQuaPanel({ followupId, ...rest }: { followupId: number } & Omit<Parameters<typeof GhiKetQuaPanel>[0], 'pa' | 'sua'>) {
  const { data, error, reload } = useApi<SuaKetQua>(`/followups/${followupId}/sua`);
  if (!data) {
    return (
      <KhungPanel hd="ket-qua-pa" tieuDe={t('Sửa kết quả')} hocVien={rest.hocVien} lop={rest.lop} quayLai={rest.quayLai} onDong={rest.onClose}>
        {error ? <ErrorState message={error.message} hint={error.hint} status={error.status} onRetry={reload} /> : <div className="pt-3"><Skeleton rows={6} /></div>}
      </KhungPanel>
    );
  }
  return <GhiKetQuaPanel {...rest} pa={data.pa} sua={data} />;
}

type MatPa = { description: string | null; performer: string | null; soBuoi?: number | null; startedDate?: string | null };
/** Một lần sửa PA (Điều chỉnh · sửa khi Xác nhận PA · Sửa PA), cùng hình với máy chủ (`server/src/cases/planRevisions.ts`). */
export type BanDieuChinh = {
  id: number; on: string; source: 'adjust' | 'confirm_edit' | 'sua_pa' | 'tiep_tuc'; by: string | null; reason: string;
  before: MatPa; after: MatPa;
};
